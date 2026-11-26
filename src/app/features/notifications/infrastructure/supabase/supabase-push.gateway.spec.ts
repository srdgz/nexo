import type { SwPush } from '@angular/service-worker';
import {
  FunctionsFetchError,
  FunctionsHttpError,
  type SupabaseClient,
} from '@supabase/supabase-js';
import { BehaviorSubject } from 'rxjs';
import { PushError } from '../../domain/reminders';
import type { BrowserWindow } from '../browser-push';
import { SupabasePushGateway, mapPushFunctionError } from './supabase-push.gateway';

const subscription = {
  endpoint: 'https://push.example.com/device',
  toJSON: () => ({ keys: { p256dh: 'public-key', auth: 'auth-secret' } }),
  unsubscribe: vi.fn(() => Promise.resolve(true)),
} as unknown as PushSubscription;

function setup(options: { current?: PushSubscription | null; permission?: string } = {}) {
  const current = new BehaviorSubject<PushSubscription | null>(options.current ?? null);
  const push = {
    isEnabled: true,
    subscription: current.asObservable(),
    requestSubscription: vi.fn(() => {
      if (options.permission === 'denied') {
        return Promise.reject(new Error('denied'));
      }
      current.next(subscription);
      return Promise.resolve(subscription);
    }),
    unsubscribe: vi.fn(() => Promise.resolve()),
  };
  const deleted: string[] = [];
  const client = {
    rpc: vi.fn(() => Promise.resolve({ error: null })),
    functions: {
      invoke: vi.fn((_name: string, request: { method?: string }) =>
        Promise.resolve(
          request.method === 'GET'
            ? { data: { publicKey: 'vapid-public' }, error: null }
            : { data: { sent: 1 }, error: null },
        ),
      ),
    },
    from: vi.fn(() => ({
      delete: () => ({
        eq: (_column: string, value: string) => {
          deleted.push(value);
          return Promise.resolve({ error: null });
        },
      }),
    })),
  };
  const window = {
    Notification: { permission: options.permission ?? 'default' },
    PushManager: {},
    navigator: { userAgent: 'Chrome', platform: 'Win32', maxTouchPoints: 0 },
  } as unknown as BrowserWindow;
  const gateway = new SupabasePushGateway(
    client as unknown as SupabaseClient,
    push as unknown as SwPush,
    window,
  );
  return { gateway, client, push, deleted };
}

describe('SupabasePushGateway', () => {
  it('subscribes with the server key and saves the device with its time zone', async () => {
    const { gateway, client, push } = setup();

    await gateway.subscribe();

    expect(push.requestSubscription).toHaveBeenCalledWith({ serverPublicKey: 'vapid-public' });
    expect(client.rpc).toHaveBeenCalledWith('register_push_subscription', {
      p_endpoint: 'https://push.example.com/device',
      p_p256dh: 'public-key',
      p_auth: 'auth-secret',
      p_timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    });
  });

  it('reuses the browser subscription that already exists', async () => {
    const { gateway, push, client } = setup({ current: subscription });

    await gateway.subscribe();

    expect(push.requestSubscription).not.toHaveBeenCalled();
    expect(client.rpc).toHaveBeenCalledOnce();
  });

  it('reports a denied permission', async () => {
    const { gateway } = setup({ permission: 'denied' });

    await expect(gateway.subscribe()).rejects.toEqual(new PushError('denied'));
  });

  it('forgets the device on the server and in the browser', async () => {
    const { gateway, push, deleted } = setup({ current: subscription });

    await gateway.unsubscribe();

    expect(deleted).toEqual(['https://push.example.com/device']);
    expect(push.unsubscribe).toHaveBeenCalled();
  });

  it('asks the server to send a test notification', async () => {
    const { gateway, client } = setup();

    await gateway.sendTest();

    expect(client.functions.invoke).toHaveBeenCalledWith('push', { body: { action: 'test' } });
  });

  it('maps function errors', () => {
    const missing = new FunctionsHttpError(new Response(null, { status: 503 }));

    expect(mapPushFunctionError(missing).code).toBe('unavailable');
    expect(mapPushFunctionError(new FunctionsFetchError({})).code).toBe('network');
    expect(mapPushFunctionError(new Error('x')).code).toBe('unknown');
  });
});
