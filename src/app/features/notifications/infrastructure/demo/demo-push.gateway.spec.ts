import type { BrowserWindow } from '../browser-push';
import { DemoPushGateway } from './demo-push.gateway';

function setup(answer: NotificationPermission) {
  const shown: { title: string; options: NotificationOptions }[] = [];
  const api = Object.assign(
    function (this: unknown, title: string, options: NotificationOptions) {
      shown.push({ title, options });
    },
    {
      permission: 'default' as NotificationPermission,
      requestPermission: vi.fn(() => {
        api.permission = answer;
        return Promise.resolve(answer);
      }),
    },
  );
  const window = {
    Notification: api,
    navigator: { userAgent: 'Chrome', platform: 'Win32', maxTouchPoints: 0 },
  } as unknown as BrowserWindow;
  const storage = new Map<string, string>();
  const gateway = new DemoPushGateway({
    window,
    storage: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key),
    } as unknown as Storage,
    message: () => ({ title: 'NEXO', body: 'Funciona' }),
  });
  return { gateway, shown };
}

describe('DemoPushGateway', () => {
  it('asks for permission and shows the test notification in this browser', async () => {
    const { gateway, shown } = setup('granted');

    await gateway.subscribe();
    await gateway.sendTest();

    expect(await gateway.isSubscribed()).toBe(true);
    expect(shown[0]?.title).toBe('NEXO');
    expect(shown[0]?.options.body).toBe('Funciona');
  });

  it('fails when the permission is denied', async () => {
    const { gateway } = setup('denied');

    await expect(gateway.subscribe()).rejects.toMatchObject({ code: 'denied' });
    expect(await gateway.isSubscribed()).toBe(false);
  });

  it('keeps the reminder choices for the session', async () => {
    const { gateway } = setup('granted');

    await gateway.savePreferences({ tasks: false, events: true, budgets: true });

    expect(await gateway.preferences()).toEqual({ tasks: false, events: true, budgets: true });
  });
});
