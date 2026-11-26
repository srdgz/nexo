import { DOCUMENT, DestroyRef, Injectable, inject } from '@angular/core';
import { SwUpdate } from '@angular/service-worker';
import { TranslocoService } from '@jsverse/transloco';
import { ToastService } from '@shared/ui/toast/toast';

@Injectable({ providedIn: 'root' })
export class AppUpdates {
  private readonly updates = inject(SwUpdate);
  private readonly toast = inject(ToastService);
  private readonly transloco = inject(TranslocoService);
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  private notified = false;

  start(): void {
    if (!this.updates.isEnabled) {
      return;
    }
    const ready = this.updates.versionUpdates.subscribe((event) => {
      if (event.type === 'VERSION_READY') {
        this.offerReload('pwa.updateReady');
      }
    });
    const broken = this.updates.unrecoverable.subscribe(() => this.offerReload('pwa.updateBroken'));
    const onVisible = () => {
      if (this.document.visibilityState === 'visible') {
        this.updates.checkForUpdate().catch(() => undefined);
      }
    };
    this.document.addEventListener('visibilitychange', onVisible);
    this.destroyRef.onDestroy(() => {
      ready.unsubscribe();
      broken.unsubscribe();
      this.document.removeEventListener('visibilitychange', onVisible);
    });
  }

  private offerReload(key: string): void {
    if (this.notified) {
      return;
    }
    this.notified = true;
    this.toast.show(this.transloco.translate(key), 'info', 0, {
      label: this.transloco.translate('pwa.reload'),
      run: () => this.document.location.reload(),
    });
  }
}
