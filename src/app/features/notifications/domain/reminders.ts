export type ReminderKind = 'tasks' | 'events' | 'budgets';

export const REMINDER_KINDS: readonly ReminderKind[] = ['tasks', 'events', 'budgets'];

export type ReminderPreferences = Readonly<Record<ReminderKind, boolean>>;

export const DEFAULT_REMINDERS: ReminderPreferences = { tasks: true, events: true, budgets: true };

export type PushSupport = 'supported' | 'install' | 'unsupported';

export type PushPermission = 'default' | 'granted' | 'denied';

export type PushErrorCode = 'denied' | 'unavailable' | 'network' | 'unknown';

export class PushError extends Error {
  constructor(readonly code: PushErrorCode) {
    super(code);
    this.name = 'PushError';
  }
}

export function toPushError(error: unknown): PushError {
  return error instanceof PushError ? error : new PushError('unknown');
}

export function readReminders(value: unknown): ReminderPreferences {
  const source = (value ?? {}) as Partial<Record<ReminderKind, unknown>>;
  return {
    tasks: source.tasks !== false,
    events: source.events !== false,
    budgets: source.budgets !== false,
  };
}
