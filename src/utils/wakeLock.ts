/**
 * Screen Wake Lock Manager (Wake Lock API)
 * Keeps the phone/tablet screen awake smoothly during active Jaap sessions
 * (Auto, Mic, or active Manual chanting) and releases automatically when idle.
 */

interface WakeLockSentinelLike {
  released: boolean;
  release: () => Promise<void>;
  addEventListener?: (type: string, listener: () => void) => void;
}

interface NavigatorWithWakeLock {
  wakeLock?: {
    request: (type: 'screen') => Promise<WakeLockSentinelLike>;
  };
}

let activeSentinel: WakeLockSentinelLike | null = null;
let shouldStayAwake = false;
let visibilityListenerAttached = false;

async function requestSentinel(): Promise<void> {
  if (typeof navigator === 'undefined') return;
  const nav = navigator as unknown as NavigatorWithWakeLock;
  if (!nav.wakeLock || typeof nav.wakeLock.request !== 'function') return;
  if (document.visibilityState !== 'visible') return;
  if (activeSentinel && !activeSentinel.released) return;

  try {
    const sentinel = await nav.wakeLock.request('screen');
    activeSentinel = sentinel;
    sentinel.addEventListener?.('release', () => {
      if (activeSentinel === sentinel) {
        activeSentinel = null;
      }
    });
  } catch {
    // Gracefully ignore when battery saver / browser policy declines wake lock
  }
}

async function releaseSentinel(): Promise<void> {
  if (!activeSentinel) return;
  const sentinel = activeSentinel;
  activeSentinel = null;
  try {
    if (!sentinel.released) {
      await sentinel.release();
    }
  } catch {
    // ignore release errors
  }
}

function handleVisibilityChange(): void {
  if (document.visibilityState === 'visible' && shouldStayAwake) {
    void requestSentinel();
  }
}

export function setScreenWakeLock(enabled: boolean): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  shouldStayAwake = enabled;

  if (!visibilityListenerAttached) {
    document.addEventListener('visibilitychange', handleVisibilityChange);
    visibilityListenerAttached = true;
  }

  if (enabled) {
    void requestSentinel();
  } else {
    void releaseSentinel();
  }
}
