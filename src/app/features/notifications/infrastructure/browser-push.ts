import type { PushPermission, PushSupport } from '../domain/reminders';

export type BrowserWindow = Window & typeof globalThis;

export function pushSupport(window: BrowserWindow | null, canPush: boolean): PushSupport {
  if (!window) {
    return 'unsupported';
  }
  if (canPush && 'Notification' in window) {
    return 'supported';
  }
  const navigator = window.navigator as Navigator & { standalone?: boolean };
  const apple =
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return apple && !navigator.standalone ? 'install' : 'unsupported';
}

export function pushPermission(window: BrowserWindow | null): PushPermission {
  const api = window?.Notification as typeof Notification | undefined;
  return api ? api.permission : 'denied';
}
