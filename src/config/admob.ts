/**
 * Google AdMob Configuration for Shiv Shakti Jap (Android APK / AAB)
 * ------------------------------------------------------------------
 * Package ID (applicationId): com.yogeshgoyal.shivshaktijap
 * AdMob App ID:               ca-app-pub-5670287570976823~6109863648
 * Banner Ad Unit ID (Prod):   ca-app-pub-5670287570976823/9648461437
 * Banner Ad Unit ID (Test):   ca-app-pub-3940256099942544/6300978111
 *
 * ------------------------------------------------------------------
 * Android Studio / Capacitor Packaging Reference:
 * 1) capacitor.config.json:
 *    {
 *      "appId": "com.yogeshgoyal.shivshaktijap",
 *      "appName": "Shiv Shakti Jap",
 *      "webDir": "dist"
 *    }
 *
 * 2) android/app/src/main/AndroidManifest.xml (inside <application>):
 *    <meta-data
 *      android:name="com.google.android.gms.ads.APPLICATION_ID"
 *      android:value="ca-app-pub-5670287570976823~6109863648" />
 *
 * 3) Capacitor AdMob Plugin (@capacitor-community/admob) initialization:
 *    import { AdMob, BannerAdPosition, BannerAdSize } from '@capacitor-community/admob';
 *    await AdMob.initialize({ testingDevices: [], initializeForTesting: false });
 *    await AdMob.showBanner({
 *      adId: getActiveBannerAdUnitId(),
 *      adSize: BannerAdSize.ADAPTIVE_BANNER,
 *      position: BannerAdPosition.BOTTOM_CENTER,
 *      margin: 0,
 *      isTesting: isAdMobTestMode(),
 *    });
 *
 * 4) Native Android WebView (Kotlin/Java):
 *    If placing a native AdView directly below/over the WebView, call:
 *    webView.evaluateJavascript("window.__SSJ_SET_ADMOB_BANNER_HEIGHT__?.(50)", null)
 *    so the bottom navigation bar and scroll clearance automatically shift above the banner.
 */

export const ADMOB_CONFIG = {
  packageId: 'com.yogeshgoyal.shivshaktijap',
  appId: 'ca-app-pub-5670287570976823~6109863648',
  bannerAdUnitId: 'ca-app-pub-5670287570976823/9648461437',
  /** Official Google AdMob Android Banner Test ID (always use while testing/debugging) */
  testBannerAdUnitId: 'ca-app-pub-3940256099942544/6300978111',
  /** Standard AdMob bottom banner height in dp/px */
  bannerHeightPx: 50,
} as const;

export interface CapacitorAdMobPlugin {
  initialize?: (options?: Record<string, unknown>) => Promise<void>;
  showBanner?: (options: {
    adId: string;
    adSize?: string;
    position?: string;
    margin?: number;
    isTesting?: boolean;
  }) => Promise<void>;
  hideBanner?: () => Promise<void>;
  removeBanner?: () => Promise<void>;
}

export interface NativeAdMobBridge {
  showBanner?: (config: {
    appId: string;
    adUnitId: string;
    isTesting: boolean;
    position: 'bottom';
  }) => void;
  hideBanner?: () => void;
}

declare global {
  interface Window {
    Capacitor?: {
      isNativePlatform?: () => boolean;
      getPlatform?: () => string;
      Plugins?: {
        AdMob?: CapacitorAdMobPlugin;
      };
    };
    ShivShaktiAdMob?: NativeAdMobBridge;
    __SSJ_SET_ADMOB_BANNER_HEIGHT__?: (heightPx: number) => void;
  }
}

/** Returns true during development/testing builds so Google's official Test Banner ID is used. */
export function isAdMobTestMode(): boolean {
  try {
    if (typeof import.meta !== 'undefined' && import.meta.env?.DEV) {
      return true;
    }
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('admobTest') === '1') return true;
    }
  } catch {
    // ignore
  }
  return false;
}

/** Returns Google's official Test Banner ID while testing, and the production Banner ID otherwise. */
export function getActiveBannerAdUnitId(): string {
  return isAdMobTestMode()
    ? ADMOB_CONFIG.testBannerAdUnitId
    : ADMOB_CONFIG.bannerAdUnitId;
}

/** Detects whether the app is running inside a packaged Android Capacitor/WebView shell. */
export function isNativeAndroidShell(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const cap = window.Capacitor;
    if (cap?.isNativePlatform?.()) return true;
    if (window.ShivShaktiAdMob) return true;
    const params = new URLSearchParams(window.location.search);
    if (params.get('admob') === '1') return true;
    if (document.documentElement.dataset.admobActive === 'true') return true;
  } catch {
    // ignore
  }
  return false;
}
