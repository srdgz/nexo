import type { SwPush } from '@angular/service-worker';
import {
  FunctionsFetchError,
  FunctionsHttpError,
  type SupabaseClient,
} from '@supabase/supabase-js';
import { firstValueFrom } from 'rxjs';
import {
  PushError,
  type PushPermission,
  type PushSupport,
  type ReminderPreferences,
  readReminders,
} from '../../domain/reminders';
import type { PushGateway } from '../../application/push-gateway';
import { type BrowserWindow, pushPermission, pushSupport } from '../browser-push';

export function mapPushFunctionError(error: unknown): PushError {
  if (error instanceof FunctionsHttpError) {
    const status = (error.context as Response | undefined)?.status ?? 0;
    return new PushError(status === 404 || status === 503 ? 'unavailable' : 'unknown');
  }
  if (error instanceof FunctionsFetchError) {
    return new PushError('network');
  }
  return error instanceof PushError ? error : new PushError('unknown');
}

export class SupabasePushGateway implements PushGateway {
  constructor(
    private readonly client: SupabaseClient,
    private readonly push: SwPush,
    private readonly window: BrowserWindow | null,
  ) {}

  support(): PushSupport {
    return pushSupport(this.window, this.push.isEnabled && 'PushManager' in (this.window ?? {}));
  }

  permission(): PushPermission {
    return pushPermission(this.window);
  }

  async isSubscribed(): Promise<boolean> {
    const subscription = await this.current();
    if (!subscription) {
      return false;
    }
    const { count, error } = await this.client
      .from('push_subscriptions')
      .select('endpoint', { count: 'exact', head: true })
      .eq('endpoint', subscription.endpoint);
    return !error && (count ?? 0) > 0;
  }

  async subscribe(): Promise<void> {
    const subscription = (await this.current()) ?? (await this.request());
    const keys = subscription.toJSON().keys ?? {};
    const { error } = await this.client.rpc('register_push_subscription', {
      p_endpoint: subscription.endpoint,
      p_p256dh: keys['p256dh'] ?? '',
      p_auth: keys['auth'] ?? '',
      p_timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    });
    if (error) {
      throw new PushError('unknown');
    }
  }

  async unsubscribe(): Promise<void> {
    const subscription = await this.current();
    if (!subscription) {
      return;
    }
    const { error } = await this.client
      .from('push_subscriptions')
      .delete()
      .eq('endpoint', subscription.endpoint);
    if (error) {
      throw new PushError('unknown');
    }
    await this.push.unsubscribe().catch(() => subscription.unsubscribe());
  }

  async sendTest(): Promise<void> {
    const { data, error } = await this.client.functions.invoke<{ sent?: number }>('push', {
      body: { action: 'test' },
    });
    if (error) {
      throw mapPushFunctionError(error);
    }
    if (!data?.sent) {
      throw new PushError('unavailable');
    }
  }

  async preferences(): Promise<ReminderPreferences> {
    const { data, error } = await this.client
      .from('profiles')
      .select('notify_tasks, notify_events, notify_budgets')
      .maybeSingle();
    if (error || !data) {
      return readReminders(null);
    }
    return readReminders({
      tasks: data['notify_tasks'],
      events: data['notify_events'],
      budgets: data['notify_budgets'],
    });
  }

  async savePreferences(preferences: ReminderPreferences): Promise<void> {
    const { data } = await this.client.auth.getSession();
    const id = data.session?.user.id;
    if (!id) {
      throw new PushError('unknown');
    }
    const { error } = await this.client
      .from('profiles')
      .update({
        notify_tasks: preferences.tasks,
        notify_events: preferences.events,
        notify_budgets: preferences.budgets,
      })
      .eq('id', id);
    if (error) {
      throw new PushError('unknown');
    }
  }

  private current(): Promise<PushSubscription | null> {
    if (!this.push.isEnabled) {
      return Promise.resolve(null);
    }
    return firstValueFrom(this.push.subscription);
  }

  private async request(): Promise<PushSubscription> {
    const { data, error } = await this.client.functions.invoke<{ publicKey?: string }>('push', {
      method: 'GET',
    });
    if (error) {
      throw mapPushFunctionError(error);
    }
    if (!data?.publicKey) {
      throw new PushError('unavailable');
    }
    try {
      return await this.push.requestSubscription({ serverPublicKey: data.publicKey });
    } catch {
      throw new PushError(this.permission() === 'granted' ? 'unknown' : 'denied');
    }
  }
}
