import React, { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import { useLanguage } from '../i18n/LanguageContext';

interface PWAInstallButtonProps {
  variant?: 'header' | 'card';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'header' }) => {
  const { t } = useLanguage();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      {variant === 'header' ? (
        <button
          type="button"
          onClick={handleClick}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-bold text-white transition-transform active:scale-95 min-h-[38px] whitespace-nowrap shrink-0"
          style={{ backgroundColor: 'var(--accent-primary)' }}
          title={t.installCardTitle}
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden sm:inline">{t.installShort}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className="w-full rounded-2xl border px-4 py-3.5 flex items-center justify-between gap-3 text-left transition-transform active:scale-[0.99] min-h-[60px]"
          style={{
            backgroundColor: 'var(--accent-soft)',
            borderColor: 'var(--accent-primary)',
            color: 'var(--text-primary)',
          }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              <Download className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold" style={{ color: 'var(--accent-soft-text)' }}>
                {t.installCardTitle}
              </div>
              <div className="text-xs leading-snug" style={{ color: 'var(--text-secondary)' }}>
                {t.installCardSub}
              </div>
            </div>
          </div>
          <span className="text-base font-bold shrink-0" style={{ color: 'var(--accent-primary)' }}>
            ›
          </span>
        </button>
      )}

      {/* Guided Install Modal */}
      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs p-0 sm:p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl border p-5 space-y-4 shadow-2xl"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-strong)',
              color: 'var(--text-primary)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <img
                  src="/pwa-192x192.png"
                  alt={t.appName}
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 rounded-xl border"
                  style={{ borderColor: 'var(--border-subtle)' }}
                />
                <div>
                  <h3 className="text-lg font-bold font-serif">{t.installGuideTitle}</h3>
                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {isIOS ? 'iPhone / iPad (Safari)' : 'Android / Chrome / Edge'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-9 h-9 rounded-full flex items-center justify-center"
                style={{ backgroundColor: 'var(--bg-surface-soft)', color: 'var(--text-secondary)' }}
                aria-label={t.closeLabel}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-2.5 text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                <li className="p-3 rounded-xl" style={{ backgroundColor: 'var(--bg-surface-soft)' }}>
                  <strong style={{ color: 'var(--text-primary)' }}>1.</strong> Safari →{' '}
                  <strong style={{ color: 'var(--accent-soft-text)' }}>Share (↑)</strong>
                </li>
                <li className="p-3 rounded-xl" style={{ backgroundColor: 'var(--bg-surface-soft)' }}>
                  <strong style={{ color: 'var(--text-primary)' }}>2.</strong>{' '}
                  <strong style={{ color: 'var(--accent-soft-text)' }}>&ldquo;Add to Home Screen&rdquo;</strong>
                </li>
                <li className="p-3 rounded-xl" style={{ backgroundColor: 'var(--bg-surface-soft)' }}>
                  <strong style={{ color: 'var(--text-primary)' }}>3.</strong>{' '}
                  <strong style={{ color: 'var(--accent-soft-text)' }}>&ldquo;Add&rdquo;</strong> — {t.appName}
                </li>
              </ol>
            ) : (
              <ol className="space-y-2.5 text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                <li className="p-3 rounded-xl" style={{ backgroundColor: 'var(--bg-surface-soft)' }}>
                  <strong style={{ color: 'var(--text-primary)' }}>1.</strong>{' '}
                  <strong style={{ color: 'var(--accent-soft-text)' }}>Google Chrome</strong>
                </li>
                <li className="p-3 rounded-xl" style={{ backgroundColor: 'var(--bg-surface-soft)' }}>
                  <strong style={{ color: 'var(--text-primary)' }}>2.</strong>{' '}
                  <strong style={{ color: 'var(--accent-soft-text)' }}>Menu (⋮) → &ldquo;Install App&rdquo; / &ldquo;Add to Home Screen&rdquo;</strong>
                </li>
                <li className="p-3 rounded-xl flex items-start gap-2" style={{ backgroundColor: 'var(--bg-surface-soft)' }}>
                  <Smartphone className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--accent-primary)' }} />
                  <span>{t.installCardSub}</span>
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full py-3 rounded-2xl font-bold text-white min-h-[46px]"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              {t.understoodBtn}
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const { t } = useLanguage();
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-18 left-3 right-3 sm:left-auto sm:right-4 sm:max-w-sm z-40 flex items-center gap-2.5 rounded-2xl px-4 py-2.5 text-xs font-semibold text-white shadow-lg"
      style={{ backgroundColor: '#b45309' }}
    >
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>{t.offlineToastMsg}</span>
    </div>
  );
};
