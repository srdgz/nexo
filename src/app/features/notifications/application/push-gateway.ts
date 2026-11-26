import { InjectionToken } from '@angular/core';
import type { PushPermission, PushSupport, ReminderPreferences } from '../domain/reminders';

export interface PushGateway {
  support(): PushSupport;
  permission(): PushPermission;
  isSubscribed(): Promise<boolean>;
  subscribe(): Promise<void>;
  unsubscribe(): Promise<void>;
  sendTest(): Promise<void>;
  preferences(): Promise<ReminderPreferences>;
  savePreferences(preferences: ReminderPreferences): Promise<void>;
}

export const PUSH_GATEWAY_LOADER = new InjectionToken<() => Promise<PushGateway>>(
  'PUSH_GATEWAY_LOADER',
);
