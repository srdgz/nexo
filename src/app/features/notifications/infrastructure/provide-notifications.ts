import {
  DOCUMENT,
  type EnvironmentProviders,
  inject,
  makeEnvironmentProviders,
} from '@angular/core';
import { SwPush } from '@angular/service-worker';
import { TranslocoService } from '@jsverse/transloco';
import { APP_MODE } from '@core/app-mode/app-mode';
import { SupabaseClientProvider, isSupabaseConfigured } from '@core/supabase/supabase-client';
import { PUSH_GATEWAY_LOADER, type PushGateway } from '../application/push-gateway';
import { PushError } from '../domain/reminders';

const UNSUPPORTED: PushGateway = {
  support: () => 'unsupported',
  permission: () => 'default',
  isSubscribed: () => Promise.resolve(false),
  subscribe: () => Promise.reject(new PushError('unavailable')),
  unsubscribe: () => Promise.resolve(),
  sendTest: () => Promise.reject(new PushError('unavailable')),
  preferences: () => Promise.resolve({ tasks: true, events: true, budgets: true }),
  savePreferences: () => Promise.reject(new PushError('unavailable')),
};

function pushGatewayLoader(): () => Promise<PushGateway> {
  const mode = inject(APP_MODE);
  const supabase = inject(SupabaseClientProvider);
  const transloco = inject(TranslocoService);
  const push = inject(SwPush);
  const window = inject(DOCUMENT).defaultView;

  return async () => {
    if (mode === 'demo') {
      const { DemoPushGateway } = await import('./demo/demo-push.gateway');
      return new DemoPushGateway({
        window,
        storage: window?.sessionStorage ?? null,
        message: () => ({
          title: transloco.translate('notifications.test.title'),
          body: transloco.translate('notifications.test.body'),
        }),
      });
    }
    if (!isSupabaseConfigured()) {
      return UNSUPPORTED;
    }
    const [{ SupabasePushGateway }, client] = await Promise.all([
      import('./supabase/supabase-push.gateway'),
      supabase.get(),
    ]);
    return new SupabasePushGateway(client, push, window);
  };
}

export function provideNotifications(): EnvironmentProviders {
  return makeEnvironmentProviders([
    { provide: PUSH_GATEWAY_LOADER, useFactory: pushGatewayLoader },
  ]);
}
