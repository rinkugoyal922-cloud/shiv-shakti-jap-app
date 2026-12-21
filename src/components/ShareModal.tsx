import React, { useState } from 'react';
import { Check, Copy, MessageCircle, Share2, X } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { MeritCoinIcon } from './BrandMark';

interface ShareModalProps {
  isOpen: boolean;
  userName: string;
  totalJaap: number;
  totalMalas: number;
  mantraTitle: string;
  onShareRewarded: () => void;
  onClose: () => void;
}

export const ShareModal: React.FC<ShareModalProps> = ({
  isOpen,
  userName,
  totalJaap,
  totalMalas,
  mantraTitle,
  onShareRewarded,
  onClose,
}) => {
  const { t, lang } = useLanguage();
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const getPublicAppUrl = (): string => {
    if (typeof window === 'undefined') return '';
    const { origin, pathname } = window.location;
    const cleanPath = pathname === '/' ? '' : pathname.replace(/\/+$/, '');
    return `${origin}${cleanPath}`;
  };

  const shareUrl = getPublicAppUrl();
  const displayName = userName || t.devoteeFallback;
  const shareText =
    lang === 'en'
      ? `🙏 Namaste! I chant "${mantraTitle}" daily on "${t.appName} (Shiv Shakti Jap)".\n📿 Total Jaap: ${totalJaap} (${totalMalas} Malas)\n\nChant with digital Rudraksha, Tulsi & Moti malas for free:\n${shareUrl}\n— ${displayName}`
      : `🙏 नमस्कार! मैं "${t.appName} (Shiv Shakti Jap)" पर नित्य "${mantraTitle}" का डिजिटल माला जाप कर रहा/रही हूँ।\n📿 ${t.kpiTotalJaap}: ${totalJaap} (${totalMalas} ${t.malaWord})\n\n${shareUrl}\n— ${displayName}`;

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(shareText)}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      onShareRewarded();
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `${t.appName} (Shiv Shakti Jap)`,
          text: shareText,
          url: shareUrl,
        });
        onShareRewarded();
      } catch {
        // user cancelled share sheet
      }
    } else {
      handleCopy();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl border p-5 space-y-4"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-primary)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold font-serif">{t.shareModalTitle}</h2>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-full flex items-center justify-center"
            style={{ backgroundColor: 'var(--bg-surface-soft)', color: 'var(--text-secondary)' }}
            aria-label={t.closeLabel}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div
          className="rounded-2xl p-3.5 text-xs leading-relaxed whitespace-pre-line border"
          style={{
            backgroundColor: 'var(--bg-surface-soft)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-secondary)',
          }}
        >
          {shareText}
        </div>

        <div className="flex items-center justify-center gap-2 text-xs font-bold" style={{ color: 'var(--accent-soft-text)' }}>
          <MeritCoinIcon size={18} />
          <span>{t.shareMeritNote}</span>
        </div>

        <div className="space-y-2.5">
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => onShareRewarded()}
            className="w-full py-3.5 px-4 rounded-2xl font-bold text-white bg-[#25D366] hover:bg-[#1ebe5d] flex items-center justify-center gap-2 min-h-[50px] transition-transform active:scale-[0.98]"
          >
            <MessageCircle className="w-5 h-5" />
            <span>{t.shareWhatsappBtn}</span>
          </a>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleCopy}
              className="py-3 px-3 rounded-2xl font-bold text-sm border flex items-center justify-center gap-1.5 min-h-[48px]"
              style={{
                backgroundColor: 'var(--bg-surface-soft)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? t.copiedBtn : t.copyMessageBtn}</span>
            </button>

            <button
              type="button"
              onClick={handleNativeShare}
              className="py-3 px-3 rounded-2xl font-bold text-sm text-white flex items-center justify-center gap-1.5 min-h-[48px]"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              <Share2 className="w-4 h-4" />
              <span>{t.otherAppsShareBtn}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
