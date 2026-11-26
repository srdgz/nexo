import { type EnvironmentProviders, makeEnvironmentProviders } from '@angular/core';
import {
  PUSH_GATEWAY_LOADER,
  type PushGateway,
} from '@features/notifications/application/push-gateway';
import {
  DEFAULT_REMINDERS,
  PushError,
  type PushErrorCode,
  type PushPermission,
  type PushSupport,
  type ReminderPreferences,
} from '@features/notifications/domain/reminders';

export class FakePushGateway implements PushGateway {
  supportValue: PushSupport = 'supported';
  permissionValue: PushPermission = 'default';
  subscribed = false;
  reminders: ReminderPreferences = DEFAULT_REMINDERS;
  tests = 0;
  failWith: PushErrorCode | null = null;

  support(): PushSupport {
    return this.supportValue;
  }

  permission(): PushPermission {
    return this.permissionValue;
  }

  isSubscribed(): Promise<boolean> {
    return Promise.resolve(this.subscribed);
  }

  subscribe(): Promise<void> {
    return this.act(() => {
      this.permissionValue = 'granted';
      this.subscribed = true;
    });
  }

  unsubscribe(): Promise<void> {
    return this.act(() => (this.subscribed = false));
  }

  sendTest(): Promise<void> {
    return this.act(() => (this.tests += 1));
  }

  preferences(): Promise<ReminderPreferences> {
    return Promise.resolve(this.reminders);
  }

  savePreferences(preferences: ReminderPreferences): Promise<void> {
    return this.act(() => (this.reminders = preferences));
  }

  private act(change: () => unknown): Promise<void> {
    const code = this.failWith;
    if (code) {
      if (code === 'denied') {
        this.permissionValue = 'denied';
      }
      return Promise.reject(new PushError(code));
    }
    change();
    return Promise.resolve();
  }
}

export function provideTestNotifications(
  gateway: FakePushGateway = new FakePushGateway(),
): EnvironmentProviders {
  return makeEnvironmentProviders([
    { provide: PUSH_GATEWAY_LOADER, useValue: () => Promise.resolve(gateway) },
  ]);
}
