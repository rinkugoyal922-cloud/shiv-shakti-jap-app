import React, { useEffect, useState } from 'react';
import {
  ADMOB_CONFIG,
  getActiveBannerAdUnitId,
  isAdMobTestMode,
  isNativeAndroidShell,
} from '../config/admob';

/**
 * Fixed bottom AdMob Banner Ad slot positioned at the very bottom edge,
 * strictly BELOW the 3-tab navigation bar so it never overlaps mala beads,
 * counters, undo/reset controls, or bottom navigation tabs.
 *
 * - On Web preview: reserves 0px so the UI stays clean and uncluttered.
 * - On Android APK/AAB (Capacitor or native WebView): reserves 50px + safe-area
 *   and coordinates automatically via the CSS variable `--admob-banner-height`.
 */
export const AdMobBannerSlot: React.FC = () => {
  const [bannerHeight, setBannerHeight] = useState<number>(() =>
    isNativeAndroidShell() ? ADMOB_CONFIG.bannerHeightPx : 0
  );

  useEffect(() => {
    const applyHeight = (px: number) => {
      const safePx = Number.isFinite(px) && px >= 0 ? Math.round(px) : 0;
      setBannerHeight(safePx);
      document.documentElement.style.setProperty(
        '--admob-banner-height',
        safePx > 0 ? `calc(${safePx}px + env(safe-area-inset-bottom, 0px))` : '0px'
      );
      document.documentElement.style.setProperty(
        '--nav-safe-bottom',
        safePx > 0 ? '0px' : 'env(safe-area-inset-bottom, 0px)'
      );
    };

    // Expose hook so native Kotlin/Java WebView hosts can pass exact AdView dp height
    window.__SSJ_SET_ADMOB_BANNER_HEIGHT__ = applyHeight;
    applyHeight(isNativeAndroidShell() ? ADMOB_CONFIG.bannerHeightPx : 0);

    const adUnitId = getActiveBannerAdUnitId();
    const isTesting = isAdMobTestMode();

    // Initialize Capacitor AdMob plugin if present inside packaged Android AAB/APK
    const capAdMob = window.Capacitor?.Plugins?.AdMob;
    if (window.Capacitor?.isNativePlatform?.() && capAdMob?.showBanner) {
      Promise.resolve(
        capAdMob.initialize?.({
          testingDevices: [],
          initializeForTesting: isTesting,
        })
      )
        .then(() =>
          capAdMob.showBanner?.({
            adId: adUnitId,
            adSize: 'ADAPTIVE_BANNER',
            position: 'BOTTOM_CENTER',
            margin: 0,
            isTesting,
          })
        )
        .catch(() => {
          // Keep slot calm if ad fails to fill offline
        });
    } else if (window.ShivShaktiAdMob?.showBanner) {
      // Optional custom Android WebView JavaScript bridge
      try {
        window.ShivShaktiAdMob.showBanner({
          appId: ADMOB_CONFIG.appId,
          adUnitId,
          isTesting,
          position: 'bottom',
        });
      } catch {
        // ignore
      }
    }

    return () => {
      if (window.__SSJ_SET_ADMOB_BANNER_HEIGHT__ === applyHeight) {
        delete window.__SSJ_SET_ADMOB_BANNER_HEIGHT__;
      }
      document.documentElement.style.setProperty('--admob-banner-height', '0px');
      document.documentElement.style.setProperty(
        '--nav-safe-bottom',
        'env(safe-area-inset-bottom, 0px)'
      );
    };
  }, []);

  if (bannerHeight <= 0) {
    return (
      <div
        id="admob-bottom-banner-slot"
        data-package-id={ADMOB_CONFIG.packageId}
        data-admob-app-id={ADMOB_CONFIG.appId}
        data-admob-unit-id={getActiveBannerAdUnitId()}
        data-admob-test={String(isAdMobTestMode())}
        aria-hidden="true"
        className="hidden"
      />
    );
  }

  return (
    <div
      id="admob-bottom-banner-slot"
      data-package-id={ADMOB_CONFIG.packageId}
      data-admob-app-id={ADMOB_CONFIG.appId}
      data-admob-unit-id={getActiveBannerAdUnitId()}
      data-admob-test={String(isAdMobTestMode())}
      className="fixed bottom-0 left-0 right-0 w-full z-50 flex items-center justify-center border-t"
      style={{
        height: `calc(${bannerHeight}px + env(safe-area-inset-bottom, 0px))`,
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-subtle)',
      }}
      aria-label="Advertisement"
    >
      {/* Native Android AdMob Banner Ad renders cleanly inside this reserved bottom strip */}
    </div>
  );
};
