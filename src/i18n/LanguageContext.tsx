import React, { createContext, useContext, useMemo } from 'react';
import { Check, Languages, X } from 'lucide-react';
import { AppLanguage } from '../types';
import { bn, kn, ta, te } from './locales/east_south';
import { en, hi } from './locales/hi_en';
import { gu, mr, pa } from './locales/west_north';
import { LANGUAGE_OPTIONS, LanguageOption, TranslationStrings } from './types';

export { LANGUAGE_OPTIONS };
export type { LanguageOption, TranslationStrings };

export const TRANSLATIONS: Record<AppLanguage, TranslationStrings> = {
  hi,
  en,
  gu,
  mr,
  pa,
  bn,
  ta,
  te,
  kn,
};

export function getTranslations(lang: AppLanguage): TranslationStrings {
  return TRANSLATIONS[lang] || hi;
}

export function getLanguageOption(lang: AppLanguage): LanguageOption {
  return LANGUAGE_OPTIONS.find((opt) => opt.code === lang) || LANGUAGE_OPTIONS[0];
}

interface LanguageContextValue {
  lang: AppLanguage;
  t: TranslationStrings;
  languageOption: LanguageOption;
  setLang: (lang: AppLanguage) => void;
  openLanguageModal: () => void;
  formatFullDate: (dateKey: string) => string;
  formatDateTime: (isoString: string) => string;
  formatDuration: (totalSeconds: number) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

interface LanguageProviderProps {
  lang: AppLanguage;
  onChangeLang: (lang: AppLanguage) => void;
  onOpenLanguageModal: () => void;
  children: React.ReactNode;
}

export const LanguageProvider: React.FC<LanguageProviderProps> = ({
  lang,
  onChangeLang,
  onOpenLanguageModal,
  children,
}) => {
  const value = useMemo<LanguageContextValue>(() => {
    const t = getTranslations(lang);
    const languageOption = getLanguageOption(lang);

    const formatFullDate = (dateKey: string): string => {
      const [y, m, d] = dateKey.split('-').map((n) => Number.parseInt(n, 10));
      if (!y || !m || !d) return dateKey;
      return `${d} ${t.months[m - 1] || ''} ${y}`;
    };

    const formatDateTime = (isoString: string): string => {
      const date = new Date(isoString);
      if (Number.isNaN(date.getTime())) return '';
      const day = date.getDate();
      const month = t.months[date.getMonth()] || '';
      const year = date.getFullYear();
      const hours = String(date.getHours()).padStart(2, '0');
      const mins = String(date.getMinutes()).padStart(2, '0');
      return `${day} ${month} ${year} · ${hours}:${mins}`;
    };

    const formatDuration = (totalSeconds: number): string => {
      const sec = Math.max(0, Math.round(totalSeconds));
      const hrs = Math.floor(sec / 3600);
      const mins = Math.floor((sec % 3600) / 60);
      const remSec = sec % 60;
      if (hrs > 0) {
        return `${hrs} ${t.hrUnit} ${mins} ${t.minUnit} ${remSec} ${t.secUnit}`;
      }
      if (mins > 0) {
        return `${mins} ${t.minUnit} ${remSec} ${t.secUnit}`;
      }
      return `${remSec} ${t.secUnit}`;
    };

    return {
      lang,
      t,
      languageOption,
      setLang: onChangeLang,
      openLanguageModal: onOpenLanguageModal,
      formatFullDate,
      formatDateTime,
      formatDuration,
    };
  }, [lang, onChangeLang, onOpenLanguageModal]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within LanguageProvider');
  }
  return ctx;
}

interface LanguageSelectorModalProps {
  isOpen: boolean;
  currentLang: AppLanguage;
  onSelect: (lang: AppLanguage) => void;
  onClose: () => void;
}

export const LanguageSelectorModal: React.FC<LanguageSelectorModalProps> = ({
  isOpen,
  currentLang,
  onSelect,
  onClose,
}) => {
  const { t } = useLanguage();

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl border overflow-hidden max-h-[88vh] flex flex-col shadow-2xl"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-strong)',
          color: 'var(--text-primary)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center justify-between gap-3 px-5 py-4 border-b"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Languages className="w-5 h-5 shrink-0" style={{ color: 'var(--accent-primary)' }} />
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-bold font-serif truncate">
                {t.selectLanguageTitle}
              </h2>
              <p className="text-xs leading-snug" style={{ color: 'var(--text-muted)' }}>
                {t.selectLanguageSubtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
            style={{ backgroundColor: 'var(--bg-surface-soft)', color: 'var(--text-secondary)' }}
            aria-label={t.closeLabel}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {LANGUAGE_OPTIONS.map((opt) => {
            const active = currentLang === opt.code;
            return (
              <button
                key={opt.code}
                type="button"
                onClick={() => {
                  onSelect(opt.code);
                  onClose();
                }}
                className="flex items-center justify-between gap-3 px-4 py-3.5 rounded-2xl border text-left transition-all active:scale-[0.98] min-h-[58px]"
                style={{
                  backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-surface-soft)',
                  borderColor: active ? 'var(--accent-primary)' : 'var(--border-subtle)',
                }}
              >
                <div className="min-w-0">
                  <div className="text-base font-bold leading-snug">{opt.nativeName}</div>
                  <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    {opt.englishName}
                  </div>
                </div>
                {active ? (
                  <span
                    className="w-7 h-7 rounded-full flex items-center justify-center text-white shrink-0"
                    style={{ backgroundColor: 'var(--accent-primary)' }}
                    aria-label={t.selectedBadge}
                  >
                    <Check className="w-4 h-4 stroke-[3]" />
                  </span>
                ) : (
                  <span
                    className="text-xs font-bold px-2 py-1 rounded-lg shrink-0"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      color: 'var(--text-muted)',
                    }}
                  >
                    {opt.shortLabel}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
