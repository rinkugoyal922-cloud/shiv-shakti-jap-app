import React from 'react';
import { Check, Pin, X } from 'lucide-react';
import { getOrderedMalaTypes } from '../data/defaults';
import { useLanguage } from '../i18n/LanguageContext';
import { MalaType, ThemeId } from '../types';
import { BeadVisual } from './DigitalMala';

interface MalaSelectorModalProps {
  isOpen: boolean;
  selectedMala: MalaType;
  pinnedMalas: MalaType[];
  theme: ThemeId;
  onSelect: (mala: MalaType) => void;
  onTogglePinMala: (mala: MalaType) => void;
  onClose: () => void;
}

export const MalaSelectorModal: React.FC<MalaSelectorModalProps> = ({
  isOpen,
  selectedMala,
  pinnedMalas,
  theme,
  onSelect,
  onTogglePinMala,
  onClose,
}) => {
  const { lang, t } = useLanguage();
  const isEn = lang === 'en';

  if (!isOpen) return null;

  const orderedMalas = getOrderedMalaTypes(pinnedMalas);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl border p-5 space-y-4 max-h-[88vh] overflow-y-auto"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-primary)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold font-serif">{t.chooseMalaTitle}</h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              {t.chooseMalaSubtitle}
            </p>
          </div>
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

        <div className="space-y-3">
          {orderedMalas.map((id) => {
            const isSelected = selectedMala === id;
            const isPinned = pinnedMalas.includes(id);

            return (
              <div
                key={id}
                className="w-full flex items-center gap-2.5 p-3.5 sm:p-4 rounded-2xl border transition-all"
                style={{
                  backgroundColor: isSelected ? 'var(--accent-soft)' : 'var(--bg-surface-soft)',
                  borderColor: isSelected || isPinned ? 'var(--accent-primary)' : 'var(--border-subtle)',
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    onSelect(id);
                    onClose();
                  }}
                  className="flex-1 min-w-0 text-left flex items-center gap-3.5 active:scale-[0.99] transition-transform"
                >
                  <div className="shrink-0">
                    <BeadVisual malaType={id} size={62} isFocal={isSelected} theme={theme} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-base font-bold">{t.malaNames[id]}</span>
                      {isPinned && (
                        <span
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold"
                          style={{
                            backgroundColor: 'var(--accent-primary)',
                            color: '#ffffff',
                          }}
                        >
                          <Pin className="w-2.5 h-2.5 fill-current" />
                          {isEn ? 'Pinned' : 'पिन किया गया'}
                        </span>
                      )}
                    </div>
                    <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                      {t.malaSubtitles[id]}
                    </p>
                    <p className="text-[11px] mt-1 font-medium" style={{ color: 'var(--accent-soft-text)' }}>
                      {t.malaDeities[id]}
                    </p>
                  </div>
                </button>

                <div className="flex flex-col items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onTogglePinMala(id);
                    }}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold transition-all active:scale-95 min-h-[34px]"
                    style={
                      isPinned
                        ? {
                            backgroundColor: 'var(--accent-primary)',
                            borderColor: 'var(--accent-primary)',
                            color: '#ffffff',
                          }
                        : {
                            backgroundColor: 'var(--bg-surface)',
                            borderColor: 'var(--border-strong)',
                            color: 'var(--text-secondary)',
                          }
                    }
                    aria-pressed={isPinned}
                    aria-label={
                      isPinned
                        ? isEn
                          ? `Unpin ${t.malaNames[id]}`
                          : `${t.malaNames[id]} को अनपिन करें`
                        : isEn
                          ? `Pin ${t.malaNames[id]} to top`
                          : `${t.malaNames[id]} को ऊपर पिन करें`
                    }
                    title={
                      isPinned
                        ? isEn
                          ? 'Unpin from top'
                          : 'पिन हटाएं'
                        : isEn
                          ? 'Pin to top'
                          : 'ऊपर पिन करें'
                    }
                  >
                    <Pin className={`w-3.5 h-3.5 shrink-0 ${isPinned ? 'fill-current' : ''}`} />
                    <span className="whitespace-nowrap">
                      {isPinned ? (isEn ? 'Pinned' : 'पिन है') : isEn ? 'Pin' : 'पिन करें'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onSelect(id);
                      onClose();
                    }}
                    className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 border"
                    style={
                      isSelected
                        ? {
                            backgroundColor: 'var(--accent-primary)',
                            borderColor: 'var(--accent-primary)',
                            color: '#ffffff',
                          }
                        : {
                            borderColor: 'var(--border-strong)',
                            color: 'transparent',
                          }
                    }
                    aria-label={t.malaNames[id]}
                  >
                    <Check className="w-4 h-4 stroke-[3]" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
