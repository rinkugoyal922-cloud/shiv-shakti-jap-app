import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

interface MalaCountModalProps {
  isOpen: boolean;
  currentTarget: number;
  onConfirmMalas: (malasCount: number) => void;
  onClose: () => void;
}

const PRESET_MALAS = [1, 2, 3, 5, 7, 11, 21, 51, 108];

export const MalaCountModal: React.FC<MalaCountModalProps> = ({
  isOpen,
  currentTarget,
  onConfirmMalas,
  onClose,
}) => {
  const { lang, t } = useLanguage();
  const isEn = lang === 'en';
  const initialMalas = Math.max(1, Math.round(currentTarget / 108) || 1);
  const [malaInput, setMalaInput] = useState<string>(String(initialMalas));
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      const derived = currentTarget >= 108 ? Math.max(1, Math.round(currentTarget / 108)) : 1;
      setMalaInput(String(derived));
      setError('');
    }
  }, [isOpen, currentTarget]);

  if (!isOpen) return null;

  const parsedMalas = Number.parseInt(malaInput, 10);
  const calculatedTarget =
    Number.isFinite(parsedMalas) && parsedMalas > 0 ? parsedMalas * 108 : 0;

  const handleConfirm = () => {
    if (!Number.isFinite(parsedMalas) || parsedMalas < 1 || parsedMalas > 10000) {
      setError(
        isEn
          ? 'Please enter a valid number of malas between 1 and 10,000.'
          : 'कृपया 1 से 10,000 के बीच मालाओं की सही संख्या दर्ज करें।'
      );
      return;
    }
    onConfirmMalas(parsedMalas);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl border p-5 space-y-5 max-h-[90vh] overflow-y-auto"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-primary)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold font-serif">
              {isEn ? 'Select Number of Malas' : 'मालाओं की संख्या चुनें'}
            </h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              {isEn
                ? '1 Mala = 108 beads · Target updates automatically'
                : '1 माला = 108 मनके · लक्ष्य अपने आप 108 के अनुसार सेट होगा'}
            </p>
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

        {/* Preset Mala Count Buttons */}
        <div className="grid grid-cols-3 gap-2.5">
          {PRESET_MALAS.map((count) => {
            const active = parsedMalas === count;
            return (
              <button
                key={count}
                type="button"
                onClick={() => {
                  setMalaInput(String(count));
                  setError('');
                }}
                className="py-3 px-2 rounded-2xl border transition-all active:scale-95 min-h-[58px] flex flex-col items-center justify-center"
                style={
                  active
                    ? {
                        backgroundColor: 'var(--accent-counter-bg)',
                        color: 'var(--accent-counter-text)',
                        borderColor: 'var(--accent-counter-bg)',
                      }
                    : {
                        backgroundColor: 'var(--bg-surface-soft)',
                        color: 'var(--text-primary)',
                        borderColor: 'var(--border-subtle)',
                      }
                }
              >
                <span className="text-base font-bold tabular-nums leading-tight">
                  {count} {t.malaWord}
                </span>
                <span
                  className="text-[11px] font-mono tabular-nums mt-0.5"
                  style={{ opacity: active ? 0.9 : 0.7 }}
                >
                  {count * 108} {t.jaapWord}
                </span>
              </button>
            );
          })}
        </div>

        {/* Custom Mala Number Input */}
        <div>
          <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-muted)' }}>
            {isEn ? 'Or enter any custom number of Malas' : 'या अपनी पसंद की माला संख्या लिखें'}
          </label>
          <input
            type="number"
            min={1}
            max={10000}
            inputMode="numeric"
            value={malaInput}
            onChange={(e) => {
              setMalaInput(e.target.value);
              setError('');
            }}
            className="w-full text-center py-3.5 px-4 rounded-2xl border text-lg font-bold tabular-nums focus:outline-none"
            style={{
              backgroundColor: 'var(--bg-surface-soft)',
              borderColor: 'var(--border-strong)',
              color: 'var(--text-primary)',
            }}
          />

          {calculatedTarget > 0 && (
            <div
              className="mt-2.5 rounded-xl px-3.5 py-2.5 text-center text-xs sm:text-sm font-bold tabular-nums border"
              style={{
                backgroundColor: 'var(--accent-soft)',
                borderColor: 'var(--accent-primary)',
                color: 'var(--accent-soft-text)',
              }}
            >
              {parsedMalas} {t.malaWord} × 108 = {calculatedTarget} {t.jaapWord} ({t.targetPrefix})
            </div>
          )}

          {error && <p className="text-center text-xs text-rose-500 mt-1.5">{error}</p>}
        </div>

        {/* Confirm Button */}
        <button
          type="button"
          onClick={handleConfirm}
          className="w-full py-3.5 rounded-2xl text-base font-bold text-white shadow-md transition-transform active:scale-[0.98] min-h-[52px]"
          style={{ backgroundColor: 'var(--accent-counter-bg)' }}
        >
          {calculatedTarget > 0
            ? isEn
              ? `Set ${parsedMalas} Mala (${calculatedTarget} Jaap)`
              : `${parsedMalas} माला (${calculatedTarget} जाप) सेट करें`
            : t.confirmBtn}
        </button>
      </div>
    </div>
  );
};
