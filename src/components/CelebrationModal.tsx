import React, { useEffect, useRef } from 'react';
import { Award, Bell, Timer } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { MeritCoinIcon } from './BrandMark';

interface CelebrationModalProps {
  event: {
    type: 'target' | 'mala';
    mantraTitle: string;
    count: number;
    target: number;
    malasCompleted: number;
    bonusMerit: number;
    durationSeconds: number;
  } | null;
  onContinue: () => void;
  onChangeTarget: () => void;
  onFinishReset: () => void;
}

const ACCIDENTAL_TAP_GUARD_MS = 550;

export const CelebrationModal: React.FC<CelebrationModalProps> = ({
  event,
  onContinue,
  onChangeTarget,
  onFinishReset,
}) => {
  const { lang, t, formatDuration } = useLanguage();
  const isEn = lang === 'en';
  const openedAtRef = useRef<number>(0);

  useEffect(() => {
    if (event) {
      openedAtRef.current = Date.now();
    }
  }, [event]);

  if (!event) return null;

  const isGuardActive = () => Date.now() - openedAtRef.current < ACCIDENTAL_TAP_GUARD_MS;

  const handleSafeContinue = () => {
    if (isGuardActive()) return;
    onContinue();
  };

  const handleSafeChangeTarget = () => {
    if (isGuardActive()) return;
    onChangeTarget();
  };

  const handleSafeFinishReset = () => {
    if (isGuardActive()) return;
    onFinishReset();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
      onClick={handleSafeContinue}
    >
      <div
        className="w-full max-w-md rounded-3xl border p-6 text-center space-y-4 shadow-2xl"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--accent-primary)',
          color: 'var(--text-primary)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="w-16 h-16 rounded-full mx-auto flex items-center justify-center"
          style={{ backgroundColor: 'var(--accent-soft)' }}
        >
          {event.type === 'target' ? (
            <Award className="w-9 h-9" style={{ color: 'var(--accent-primary)' }} />
          ) : (
            <Bell className="w-9 h-9" style={{ color: 'var(--accent-primary)' }} />
          )}
        </div>

        <div className="space-y-1.5">
          <h2 className="text-2xl font-bold font-serif" style={{ color: 'var(--accent-soft-text)' }}>
            {event.type === 'target' ? t.targetCompletedTitle : t.malaCompletedTitle}
          </h2>
          <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
            &ldquo;{event.mantraTitle}&rdquo;
          </p>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            {event.type === 'target'
              ? t.targetCompletedDesc(event.target)
              : t.malaCompletedDesc(event.malasCompleted)}
          </p>
        </div>

        {/* Total Time Taken for Mala / Target Completion */}
        <div
          className="rounded-2xl px-4 py-3 border flex items-center justify-center gap-2 text-sm font-bold"
          style={{
            backgroundColor: 'var(--bg-surface-soft)',
            borderColor: 'var(--border-strong)',
            color: 'var(--text-primary)',
          }}
        >
          <Timer className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-primary)' }} />
          <span>
            {t.totalTimeTakenLabel}{' '}
            <strong style={{ color: 'var(--accent-soft-text)' }}>
              {formatDuration(event.durationSeconds)}
            </strong>
          </span>
        </div>

        {event.bonusMerit > 0 && (
          <div
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold tabular-nums"
            style={{
              backgroundColor: 'var(--accent-soft)',
              color: 'var(--accent-soft-text)',
            }}
          >
            <MeritCoinIcon size={20} />
            <span>{t.bonusMeritEarned(event.bonusMerit)}</span>
          </div>
        )}

        <div className="flex flex-col gap-2.5 pt-2">
          <button
            type="button"
            onClick={handleSafeChangeTarget}
            className="w-full py-3 px-4 rounded-2xl font-bold text-sm border min-h-[48px] transition-transform active:scale-[0.98]"
            style={{
              backgroundColor: 'var(--bg-surface-soft)',
              borderColor: 'var(--border-strong)',
              color: 'var(--text-primary)',
            }}
          >
            {t.setNewTargetBtn}
          </button>
          <button
            type="button"
            onClick={handleSafeContinue}
            className="w-full py-3 px-4 rounded-2xl font-bold text-sm text-white min-h-[48px] transition-transform active:scale-[0.98]"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          >
            {t.continueJaapBtn}
          </button>
          {event.type === 'target' && (
            <button
              type="button"
              onClick={handleSafeFinishReset}
              className="w-full py-3 px-4 rounded-2xl font-bold text-sm border min-h-[48px] transition-transform active:scale-[0.98]"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--accent-primary)',
                color: 'var(--accent-soft-text)',
              }}
            >
              {isEn ? 'Finish Jaap (Reset to 0)' : 'जाप समाप्त करें (0 से शुरू)'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
