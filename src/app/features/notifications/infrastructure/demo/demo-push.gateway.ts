import { DEMO_STORAGE_PREFIX } from '@core/app-mode/app-mode';
import {
  PushError,
  type PushPermission,
  type PushSupport,
  type ReminderPreferences,
  readReminders,
} from '../../domain/reminders';
import type { PushGateway } from '../../application/push-gateway';
import { type BrowserWindow, pushPermission, pushSupport } from '../browser-push';

const DEVICE_KEY = `${DEMO_STORAGE_PREFIX}push`;
const REMINDERS_KEY = `${DEMO_STORAGE_PREFIX}reminders`;

export interface DemoPushOptions {
  readonly window: BrowserWindow | null;
  readonly storage: Storage | null;
  readonly message: () => { readonly title: string; readonly body: string };
}

export class DemoPushGateway implements PushGateway {
  constructor(private readonly options: DemoPushOptions) {}

  support(): PushSupport {
    return pushSupport(this.options.window, true);
  }

  permission(): PushPermission {
    return pushPermission(this.options.window);
  }

  isSubscribed(): Promise<boolean> {
    const on = this.options.storage?.getItem(DEVICE_KEY) === 'on';
    return Promise.resolve(on && this.permission() === 'granted');
  }

  async subscribe(): Promise<void> {
    const api = this.options.window?.Notification;
    const permission = api ? await api.requestPermission() : 'denied';
    if (permission !== 'granted') {
      throw new PushError('denied');
    }
    this.options.storage?.setItem(DEVICE_KEY, 'on');
  }

  unsubscribe(): Promise<void> {
    this.options.storage?.removeItem(DEVICE_KEY);
    return Promise.resolve();
  }

  async sendTest(): Promise<void> {
    const window = this.options.window;
    if (!window || this.permission() !== 'granted') {
      throw new PushError('denied');
    }
    const { title, body } = this.options.message();
    const options: NotificationOptions = {
      body,
      icon: '/icons/icon-192.png',
      badge: '/icons/badge-96.png',
      tag: 'nexo-test',
    };
    const registration = await window.navigator.serviceWorker?.getRegistration();
    if (registration) {
      await registration.showNotification(title, options);
      return;
    }
    new window.Notification(title, options);
  }

  preferences(): Promise<ReminderPreferences> {
    const saved = this.options.storage?.getItem(REMINDERS_KEY);
    return Promise.resolve(readReminders(saved ? (JSON.parse(saved) as unknown) : null));
  }

  savePreferences(preferences: ReminderPreferences): Promise<void> {
    this.options.storage?.setItem(REMINDERS_KEY, JSON.stringify(preferences));
    return Promise.resolve();
  }
}
