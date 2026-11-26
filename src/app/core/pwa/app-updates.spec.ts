import { TestBed } from '@angular/core/testing';
import { SwUpdate, type VersionEvent } from '@angular/service-worker';
import { Subject } from 'rxjs';
import { ToastService } from '@shared/ui/toast/toast';
import { provideTestI18n } from '../../../testing/i18n';
import { AppUpdates } from './app-updates';

describe('AppUpdates', () => {
  it('offers to reload once a new version is ready', () => {
    const versions = new Subject<VersionEvent>();
    TestBed.configureTestingModule({
      imports: [provideTestI18n()],
      providers: [
        {
          provide: SwUpdate,
          useValue: {
            isEnabled: true,
            versionUpdates: versions,
            unrecoverable: new Subject(),
            checkForUpdate: () => Promise.resolve(false),
          },
        },
      ],
    });
    TestBed.inject(AppUpdates).start();

    versions.next({
      type: 'VERSION_READY',
      currentVersion: { hash: 'a' },
      latestVersion: { hash: 'b' },
    });
    versions.next({
      type: 'VERSION_READY',
      currentVersion: { hash: 'b' },
      latestVersion: { hash: 'c' },
    });

    const toasts = TestBed.inject(ToastService).toasts();
    expect(toasts).toHaveLength(1);
    expect(toasts[0]?.message).toBe('Hay una versión nueva de NEXO.');
    expect(toasts[0]?.action?.label).toBe('Recargar');
  });

  it('does nothing when the service worker is off', () => {
    TestBed.configureTestingModule({
      imports: [provideTestI18n()],
      providers: [{ provide: SwUpdate, useValue: { isEnabled: false } }],
    });

    TestBed.inject(AppUpdates).start();

    expect(TestBed.inject(ToastService).toasts()).toEqual([]);
  });
});
