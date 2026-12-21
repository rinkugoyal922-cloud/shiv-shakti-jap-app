import { registerSW } from 'virtual:pwa-register';

export const APP_VERSION = '1.2.0';

let swRegistration: ServiceWorkerRegistration | null = null;
let triggerUpdateSW: ((reloadPage?: boolean) => Promise<void>) | null = null;
let updateListeners: Array<() => void> = [];
let hasPendingUpdate = false;

export function subscribeToAppUpdateAvailable(listener: () => void): () => void {
  updateListeners.push(listener);
  if (hasPendingUpdate) {
    listener();
  }
  return () => {
    updateListeners = updateListeners.filter((fn) => fn !== listener);
  };
}

function notifyUpdateListeners() {
  hasPendingUpdate = true;
  updateListeners.forEach((fn) => fn());
}

/**
 * Registers the PWA Service Worker with autoUpdate + periodic update checks
 * so Play Store (TWA / AAB / APK) and mobile PWA users always receive fresh updates.
 */
export function initPWAUpdater(): void {
  if (typeof window === 'undefined') return;

  // In dev/preview mode, ensure no stale dev Service Worker hijacks module loading or caches old index.html
  if (import.meta.env.DEV) {
    try {
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker
          .getRegistrations()
          .then((regs) => {
            regs.forEach((reg) => {
              const scriptUrl = reg.active?.scriptURL || reg.waiting?.scriptURL || reg.installing?.scriptURL || '';
              if (scriptUrl.includes('dev-sw') || scriptUrl.includes('/sw.js')) {
                reg.unregister().catch(() => {});
              }
            });
          })
          .catch(() => {});
      }
      if ('caches' in window) {
        window.caches
          .keys()
          .then((names) => {
            names
              .filter((n) => n.includes('workbox'))
              .forEach((n) => {
                window.caches.delete(n).catch(() => {});
              });
          })
          .catch(() => {});
      }
    } catch {
      // ignore in restricted preview iframes
    }
    return;
  }

  try {
    triggerUpdateSW = registerSW({
      immediate: true,
      onRegisteredSW(_swUrl, registration) {
        if (!registration) return;
        swRegistration = registration;

        // Automatically check for updates periodically (every 30 mins) when online
        window.setInterval(() => {
          if (navigator.onLine) {
            registration.update().catch(() => {});
          }
        }, 30 * 60 * 1000);

        // Check for updates whenever the user returns to the app
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible' && navigator.onLine) {
            registration.update().catch(() => {});
          }
        });
      },
      onNeedRefresh() {
        notifyUpdateListeners();
      },
      onOfflineReady() {
        // Offline cache is ready for seamless devotional use
      },
      onRegisterError() {
        // Non-fatal in sandboxed iframes or private browsing
      },
    });
  } catch {
    // Never block app startup if Service Worker registration fails
  }
}

export type AppUpdateCheckResult = 'offline' | 'updating' | 'refreshed';

/**
 * Manually checks the network & Service Worker for the latest app version
 * and refreshes the application cleanly.
 */
export async function checkForAppUpdate(): Promise<AppUpdateCheckResult> {
  if (typeof window === 'undefined') return 'refreshed';

  if (!navigator.onLine) {
    return 'offline';
  }

  let foundWaitingWorker = hasPendingUpdate;

  try {
    if ('serviceWorker' in navigator) {
      const registrations = [...(await navigator.serviceWorker.getRegistrations())];
      if (swRegistration && !registrations.includes(swRegistration)) {
        registrations.push(swRegistration);
      }

      for (const reg of registrations) {
        try {
          await reg.update();
          if (reg.waiting || reg.installing) {
            foundWaitingWorker = true;
          }
        } catch {
          // ignore individual SW update failure
        }
      }
    }

    // Ping manifest with no-store to verify fresh network response
    try {
      await fetch(`/manifest.json?v=${Date.now()}`, { cache: 'no-store' });
    } catch {
      // ignore if manifest URL differs in dev
    }

    if (foundWaitingWorker && triggerUpdateSW) {
      await triggerUpdateSW(true);
      return 'updating';
    }

    // Clear stale runtime caches (keep localStorage jaap data 100% safe!) and reload cleanly
    if ('caches' in window) {
      try {
        const cacheNames = await window.caches.keys();
        await Promise.all(
          cacheNames
            .filter((name) => !name.includes('google-fonts') && !name.includes('gstatic-fonts'))
            .map((name) => window.caches.delete(name))
        );
      } catch {
        // ignore cache clear failure
      }
    }

    window.setTimeout(() => {
      window.location.reload();
    }, 650);

    return foundWaitingWorker ? 'updating' : 'refreshed';
  } catch {
    window.setTimeout(() => {
      window.location.reload();
    }, 650);
    return 'refreshed';
  }
}
