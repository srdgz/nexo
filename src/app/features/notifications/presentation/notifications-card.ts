import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { APP_MODE } from '@core/app-mode/app-mode';
import { NxAlert } from '@shared/ui/alert/alert';
import { NxButton } from '@shared/ui/button/button';
import { NxCard, NxCardHeader } from '@shared/ui/card/card';
import { NxSwitch } from '@shared/ui/choice/choice';
import { ToastService } from '@shared/ui/toast/toast';
import { NotificationSettings } from '../application/notification-settings';
import { REMINDER_KINDS, type ReminderKind, toPushError } from '../domain/reminders';

@Component({
  selector: 'nx-notifications-card',
  imports: [NxAlert, NxButton, NxCard, NxCardHeader, NxSwitch, TranslocoPipe],
  providers: [NotificationSettings],
  template: `
    <nx-card>
      <nx-card-header [heading]="'notifications.title' | transloco" />
      @if (!settings.ready()) {
        <p class="muted">{{ 'notifications.loading' | transloco }}</p>
      } @else {
        @switch (settings.support()) {
          @case ('unsupported') {
            <p class="muted">{{ 'notifications.unsupported' | transloco }}</p>
          }
          @case ('install') {
            <p class="muted">{{ 'notifications.installFirst' | transloco }}</p>
          }
          @default {
            @if (settings.permission() === 'denied') {
              <nx-alert>{{ 'notifications.blocked' | transloco }}</nx-alert>
            }
            <label class="nx-choice row device">
              <span class="text">
                <b>{{ 'notifications.device' | transloco }}</b>
                <span class="muted">{{ 'notifications.deviceHint' | transloco }}</span>
              </span>
              <input
                type="checkbox"
                nxSwitch
                [checked]="settings.subscribed()"
                [disabled]="busy()"
                (change)="toggleDevice($event)"
              />
            </label>
            <fieldset [disabled]="busy()">
              <legend>{{ 'notifications.which' | transloco }}</legend>
              @for (kind of kinds; track kind) {
                <label class="nx-choice row">
                  <span class="text">
                    <span>{{ 'notifications.kinds.' + kind | transloco }}</span>
                    <span class="muted">{{
                      'notifications.kinds.' + kind + 'Hint' | transloco
                    }}</span>
                  </span>
                  <input
                    type="checkbox"
                    nxSwitch
                    [checked]="settings.reminders()[kind]"
                    (change)="toggleReminder(kind, $event)"
                  />
                </label>
              }
            </fieldset>
            @if (settings.subscribed()) {
              <button
                type="button"
                nx-button
                variant="secondary"
                [disabled]="busy()"
                (click)="sendTest()"
              >
                {{ 'notifications.test.send' | transloco }}
              </button>
            }
            @if (demo) {
              <p class="muted">{{ 'notifications.demoHint' | transloco }}</p>
            }
          }
        }
      }
    </nx-card>
  `,
  styles: `
    nx-card {
      display: grid;
      gap: var(--nx-space-4);
      justify-items: start;
    }
    nx-alert,
    .row,
    fieldset {
      justify-self: stretch;
    }
    .row {
      justify-content: space-between;
      gap: var(--nx-space-4);
    }
    .text {
      display: grid;
      gap: 2px;
      min-width: 0;
    }
    fieldset {
      display: grid;
      gap: var(--nx-space-3);
      min-width: 0;
      margin: 0;
      padding: var(--nx-space-4) 0 0;
      border: 0;
      border-top: 1px solid var(--nx-border);
    }
    legend {
      float: left;
      width: 100%;
      margin-bottom: var(--nx-space-1);
      font-size: var(--nx-text-sm);
      font-weight: 600;
    }
    .muted {
      color: var(--nx-text-muted);
      font-size: var(--nx-text-sm);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotificationsCard {
  protected readonly settings = inject(NotificationSettings);
  private readonly toast = inject(ToastService);
  private readonly transloco = inject(TranslocoService);

  protected readonly demo = inject(APP_MODE) === 'demo';
  protected readonly kinds = REMINDER_KINDS;
  protected readonly busy = signal(true);

  constructor() {
    void this.run(() => this.settings.init());
  }

  protected toggleDevice(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const enabled = input.checked;
    return this.run(
      async () => {
        await this.settings.setDevice(enabled);
        this.toast.success(
          this.transloco.translate(enabled ? 'notifications.enabled' : 'notifications.disabled'),
        );
      },
      () => (input.checked = this.settings.subscribed()),
    );
  }

  protected toggleReminder(kind: ReminderKind, event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    return this.run(
      () => this.settings.setReminder(kind, input.checked),
      () => (input.checked = this.settings.reminders()[kind]),
    );
  }

  protected sendTest(): Promise<void> {
    return this.run(async () => {
      await this.settings.sendTest();
      this.toast.info(this.transloco.translate('notifications.test.sent'));
    });
  }

  private async run(task: () => Promise<void>, restore?: () => void): Promise<void> {
    this.busy.set(true);
    try {
      await task();
    } catch (error) {
      restore?.();
      this.toast.error(this.transloco.translate(`notifications.errors.${toPushError(error).code}`));
    } finally {
      this.busy.set(false);
    }
  }
}
