import { type BrowserWindow, pushSupport } from './browser-push';

function browser(userAgent: string, extra: Record<string, unknown> = {}): BrowserWindow {
  return {
    navigator: { userAgent, platform: 'iPhone', maxTouchPoints: 5, ...extra },
  } as unknown as BrowserWindow;
}

describe('pushSupport', () => {
  it('asks iPhone users to install the app first', () => {
    expect(pushSupport(browser('iPhone OS 18'), false)).toBe('install');
  });

  it('is unsupported in an installed app without push', () => {
    expect(pushSupport(browser('iPhone OS 15', { standalone: true }), false)).toBe('unsupported');
  });

  it('is supported when the browser can push and notify', () => {
    const window = { ...browser('Chrome'), Notification: {} } as unknown as BrowserWindow;

    expect(pushSupport(window, true)).toBe('supported');
  });
});
