import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { PRESET_TARGETS } from '../data/defaults';
import { useLanguage } from '../i18n/LanguageContext';

interface TargetModalProps {
  isOpen: boolean;
  currentTarget: number;
  warningMessage?: string | null;
  onConfirm: (newTarget: number) => void;
  onClose: () => void;
}

export const TargetModal: React.FC<TargetModalProps> = ({
  isOpen,
  currentTarget,
  warningMessage,
  onConfirm,
  onClose,
}) => {
  const { t } = useLanguage();
  const [selectedValue, setSelectedValue] = useState<string>(
    currentTarget > 0 ? String(currentTarget) : ''
  );
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setSelectedValue(currentTarget > 0 ? String(currentTarget) : '');
      setError('');
      if (warningMessage) {
        const id = window.setTimeout(() => {
          inputRef.current?.focus();
          inputRef.current?.select();
        }, 80);
        return () => window.clearTimeout(id);
      }
    }
  }, [isOpen, currentTarget, warningMessage]);

  if (!isOpen) return null;

  const parsedNumber = Number.parseInt(selectedValue, 10);

  const handleConfirm = () => {
    if (!Number.isFinite(parsedNumber) || parsedNumber < 1 || parsedNumber > 1000000) {
      setError(warningMessage || t.invalidTargetError);
      inputRef.current?.focus();
      inputRef.current?.select();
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

        {/* Polite Hindi reminder when user tried starting Mala without a target */}
        {warningMessage && (
          <div
            role="alert"
            className="rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm font-bold text-center border leading-snug"
            style={{
              backgroundColor: 'var(--accent-soft)',
              borderColor: 'var(--accent-primary)',
              color: 'var(--accent-soft-text)',
            }}
          >
            {warningMessage}
          </div>
        )}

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
            ref={inputRef}
            type="number"
            min={1}
            max={1000000}
            inputMode="numeric"
            placeholder="108"
            value={selectedValue}
            onChange={(e) => {
              setSelectedValue(e.target.value);
              setError('');
            }}
            className={`w-full text-center py-3.5 px-4 rounded-2xl border text-lg font-bold tabular-nums focus:outline-none transition-shadow ${
              warningMessage ? 'ring-4 ring-orange-500/25 border-2' : ''
            }`}
            style={{
              backgroundColor: 'var(--bg-surface-soft)',
              borderColor: warningMessage ? 'var(--accent-primary)' : 'var(--border-strong)',
              color: 'var(--text-primary)',
            }}
          />
          {parsedNumber > 0 && (
            <p className="text-center text-xs mt-1.5 tabular-nums" style={{ color: 'var(--text-muted)' }}>
              {t.approxMalasPrefix} {(parsedNumber / 108).toFixed(parsedNumber % 108 === 0 ? 0 : 1)}{' '}
              {t.malaWord} ({parsedNumber} {t.jaapWord})
            </p>
          )}
          {error && <p className="text-center text-xs text-rose-500 mt-1.5 font-semibold">{error}</p>}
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
