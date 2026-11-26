import { DOCUMENT, DestroyRef, Injectable, inject, signal } from '@angular/core';

interface InstallPromptEvent extends Event {
  prompt(): Promise<void>;
  readonly userChoice: Promise<{ readonly outcome: 'accepted' | 'dismissed' }>;
}

function runsStandalone(window: Window | null): boolean {
  if (!window) {
    return false;
  }
  const navigator = window.navigator as Navigator & { standalone?: boolean };
  return Boolean(window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone);
}

@Injectable({ providedIn: 'root' })
export class InstallPrompt {
  private readonly window = inject(DOCUMENT).defaultView;
  private readonly destroyRef = inject(DestroyRef);
  private event: InstallPromptEvent | null = null;
  private readonly available = signal(false);
  private readonly standalone = signal(runsStandalone(this.window));

  readonly canInstall = this.available.asReadonly();
  readonly installed = this.standalone.asReadonly();

  start(): void {
    const window = this.window;
    if (!window) {
      return;
    }
    const onPrompt = (event: Event) => {
      event.preventDefault();
      this.event = event as InstallPromptEvent;
      this.available.set(true);
    };
    const onInstalled = () => {
      this.event = null;
      this.available.set(false);
      this.standalone.set(true);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    this.destroyRef.onDestroy(() => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    });
  }

  async install(): Promise<boolean> {
    const event = this.event;
    if (!event) {
      return false;
    }
    this.event = null;
    this.available.set(false);
    await event.prompt();
    const { outcome } = await event.userChoice;
    return outcome === 'accepted';
  }
}
