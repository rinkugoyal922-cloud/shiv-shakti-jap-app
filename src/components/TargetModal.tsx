import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { PRESET_TARGETS } from '../data/defaults';
import { useLanguage } from '../i18n/LanguageContext';

interface TargetModalProps {
  isOpen: boolean;
  currentTarget: number;
  onConfirm: (newTarget: number) => void;
  onClose: () => void;
}

export const TargetModal: React.FC<TargetModalProps> = ({
  isOpen,
  currentTarget,
  onConfirm,
  onClose,
}) => {
  const { t } = useLanguage();
  const [selectedValue, setSelectedValue] = useState<string>(String(currentTarget));
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setSelectedValue(String(currentTarget));
      setError('');
    }
  }, [isOpen, currentTarget]);

  if (!isOpen) return null;

  const parsedNumber = Number.parseInt(selectedValue, 10);

  const handleConfirm = () => {
    if (!Number.isFinite(parsedNumber) || parsedNumber < 1 || parsedNumber > 1000000) {
      setError(t.invalidTargetError);
      return;
    }
    onConfirm(parsedNumber);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl border p-5 space-y-5"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-primary)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold font-serif">{t.setTargetTitle}</h2>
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

        {/* 6 Preset buttons */}
        <div className="grid grid-cols-3 gap-3">
          {PRESET_TARGETS.map((num) => {
            const active = parsedNumber === num;
            return (
              <button
                key={num}
                type="button"
                onClick={() => {
                  setSelectedValue(String(num));
                  setError('');
                }}
                className="py-3.5 rounded-2xl text-base font-bold tabular-nums border transition-all active:scale-95 min-h-[52px]"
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
                {num}
              </button>
            );
          })}
        </div>

        {/* Custom numeric target input */}
        <div>
          <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-muted)' }}>
            {t.customTargetLabel}
          </label>
          <input
            type="number"
            min={1}
            max={1000000}
            inputMode="numeric"
            value={selectedValue}
            onChange={(e) => {
              setSelectedValue(e.target.value);
              setError('');
            }}
            className="w-full text-center py-3.5 px-4 rounded-2xl border text-lg font-bold tabular-nums focus:outline-none"
            style={{
              backgroundColor: 'var(--bg-surface-soft)',
              borderColor: 'var(--border-strong)',
              color: 'var(--text-primary)',
            }}
          />
          {parsedNumber > 0 && (
            <p className="text-center text-xs mt-1.5 tabular-nums" style={{ color: 'var(--text-muted)' }}>
              {t.approxMalasPrefix} {(parsedNumber / 108).toFixed(parsedNumber % 108 === 0 ? 0 : 1)}{' '}
              {t.malaWord} ({parsedNumber} {t.jaapWord})
            </p>
          )}
          {error && <p className="text-center text-xs text-rose-500 mt-1.5">{error}</p>}
        </div>

        {/* Full-width Confirm CTA */}
        <button
          type="button"
          onClick={handleConfirm}
          className="w-full py-3.5 rounded-2xl text-base font-bold text-white shadow-md transition-transform active:scale-[0.98] min-h-[52px]"
          style={{ backgroundColor: 'var(--accent-counter-bg)' }}
        >
          {t.confirmBtn}
        </button>
      </div>
    </div>
  );
};
