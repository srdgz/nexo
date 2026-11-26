import { Injectable, inject, signal } from '@angular/core';
import {
  DEFAULT_REMINDERS,
  type PushPermission,
  type PushSupport,
  type ReminderKind,
  type ReminderPreferences,
} from '../domain/reminders';
import { PUSH_GATEWAY_LOADER, type PushGateway } from './push-gateway';

@Injectable()
export class NotificationSettings {
  private readonly load = inject(PUSH_GATEWAY_LOADER);
  private gateway: Promise<PushGateway> | null = null;

  readonly ready = signal(false);
  readonly support = signal<PushSupport>('unsupported');
  readonly permission = signal<PushPermission>('default');
  readonly subscribed = signal(false);
  readonly reminders = signal<ReminderPreferences>(DEFAULT_REMINDERS);

  async init(): Promise<void> {
    const gateway = await this.get();
    this.support.set(gateway.support());
    this.permission.set(gateway.permission());
    if (this.support() === 'supported') {
      const [subscribed, reminders] = await Promise.all([
        gateway.isSubscribed(),
        gateway.preferences(),
      ]);
      this.subscribed.set(subscribed);
      this.reminders.set(reminders);
    }
    this.ready.set(true);
  }

  async setDevice(enabled: boolean): Promise<void> {
    const gateway = await this.get();
    try {
      if (enabled) {
        await gateway.subscribe();
      } else {
        await gateway.unsubscribe();
      }
      this.subscribed.set(enabled);
    } finally {
      this.permission.set(gateway.permission());
    }
  }

  async setReminder(kind: ReminderKind, enabled: boolean): Promise<void> {
    const gateway = await this.get();
    const previous = this.reminders();
    const next = { ...previous, [kind]: enabled };
    this.reminders.set(next);
    try {
      await gateway.savePreferences(next);
    } catch (error) {
      this.reminders.set(previous);
      throw error;
    }
  }

  async sendTest(): Promise<void> {
    const gateway = await this.get();
    await gateway.sendTest();
  }

  private get(): Promise<PushGateway> {
    this.gateway ??= this.load();
    return this.gateway;
  }
}
