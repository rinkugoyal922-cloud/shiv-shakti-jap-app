import React, { useMemo, useState } from 'react';
import { Undo2 } from 'lucide-react';
import { MALA_CATALOG } from '../data/defaults';
import { useLanguage } from '../i18n/LanguageContext';
import { MalaType, ThemeId } from '../types';

interface CircularMalaFocusProps {
  malaType: MalaType;
  theme: ThemeId;
  currentCount: number;
  targetCount: number;
  todayJaap: number;
  isActive: boolean;
  onBeadAdvance: () => void;
  onUndoOneBead?: () => void;
}

const TOTAL_RING_BEADS = 108;
const VIEWBOX_SIZE = 320;
const CENTER = VIEWBOX_SIZE / 2;
const RING_RADIUS = 132;

export const CircularMalaFocus: React.FC<CircularMalaFocusProps> = ({
  malaType,
  theme,
  currentCount,
  targetCount,
  todayJaap,
  isActive,
  onBeadAdvance,
  onUndoOneBead,
}) => {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const [pulseKey, setPulseKey] = useState(0);

  const safeMalaType: MalaType = malaType && malaType in MALA_CATALOG ? malaType : 'tulsi';
  const malaMeta = MALA_CATALOG[safeMalaType];
  const ringColor = malaMeta?.ringColor || 'var(--accent-primary)';
  const isDark = theme === 'dark';

  const completedInCurrentMala =
    currentCount > 0 && currentCount % 108 === 0 ? 108 : Math.max(0, currentCount) % 108;
  const completedMalas = Math.floor(Math.max(0, currentCount) / 108);
  const currentMalaNumber = Math.max(
    1,
    completedMalas + (currentCount > 0 && currentCount % 108 === 0 ? 0 : 1)
  );
  const targetPercent =
    targetCount > 0
      ? Math.min(100, Math.round((Math.max(0, currentCount) / targetCount) * 100))
      : 0;

  const beadCoords = useMemo(() => {
    return Array.from({ length: TOTAL_RING_BEADS }, (_, index) => {
      // Start at 12 o'clock (-90°) and move clockwise
      const angle = ((index / TOTAL_RING_BEADS) * 360 - 90) * (Math.PI / 180);
      return {
        index,
        cx: CENTER + RING_RADIUS * Math.cos(angle),
        cy: CENTER + RING_RADIUS * Math.sin(angle),
      };
    });
  }, []);

  const handleTap = () => {
    setPulseKey((k) => k + 1);
    onBeadAdvance();
  };

  return (
    <div className="flex flex-col items-center justify-center w-full gap-1.5 sm:gap-2.5 py-0">
      {/* Glowing Circular 108-Bead Progress Ring */}
      <div className="relative w-[min(206px,28dvh)] h-[min(206px,28dvh)] sm:w-[252px] sm:h-[252px] flex items-center justify-center select-none shrink-0">
        <svg
          viewBox={`0 0 ${VIEWBOX_SIZE} ${VIEWBOX_SIZE}`}
          className="w-full h-full drop-shadow-sm"
          aria-label={
            isEn
              ? `108-bead circular mala progress ring: ${completedInCurrentMala} of 108`
              : `108 मनकों का गोलाकार माला चक्र: ${completedInCurrentMala} / 108`
          }
        >
          <defs>
            <filter id="circular-bead-glow" x="-60%" y="-60%" width="220%" height="220%">
              <feGaussianBlur stdDeviation="2.6" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Subtle golden thread track */}
          <circle
            cx={CENTER}
            cy={CENTER}
            r={RING_RADIUS}
            fill="none"
            stroke={isDark ? 'rgba(255,255,255,0.12)' : 'rgba(139, 90, 43, 0.2)'}
            strokeWidth={1.6}
          />

          {/* Soft inner halo behind progress */}
          <circle
            cx={CENTER}
            cy={CENTER}
            r={RING_RADIUS - 22}
            fill="none"
            stroke={ringColor}
            strokeOpacity={isActive ? 0.26 : 0.14}
            strokeWidth={1.2}
            strokeDasharray="4 5"
          />

          {/* 108 Individual Beads */}
          {beadCoords.map(({ index, cx, cy }) => {
            const isCompleted = index < completedInCurrentMala;
            const isCurrent =
              completedInCurrentMala > 0 && index === completedInCurrentMala - 1;
            const isFirstUpcoming = completedInCurrentMala === 0 && index === 0;
            const radius = isCurrent ? 5.2 : isCompleted ? 3.5 : 2.6;

            return (
              <g key={index}>
                {isCurrent && (
                  <circle
                    cx={cx}
                    cy={cy}
                    r={9}
                    fill={ringColor}
                    fillOpacity={0.28}
                  />
                )}
                <circle
                  cx={cx}
                  cy={cy}
                  r={radius}
                  fill={
                    isCompleted
                      ? ringColor
                      : isFirstUpcoming
                        ? 'var(--accent-primary)'
                        : isDark
                          ? 'rgba(255,255,255,0.22)'
                          : 'rgba(120, 90, 60, 0.24)'
                  }
                  fillOpacity={isCompleted ? 1 : isFirstUpcoming ? 0.65 : 0.85}
                  filter={isCompleted || isCurrent ? 'url(#circular-bead-glow)' : undefined}
                />
              </g>
            );
          })}

          {/* Sumeru crown marker at 12 o'clock */}
          <circle
            cx={CENTER}
            cy={CENTER - RING_RADIUS - 11}
            r={4.2}
            fill="var(--accent-primary)"
            stroke={isDark ? '#1a120d' : '#fff8ee'}
            strokeWidth={1.5}
          />
        </svg>

        {/* Centered Counter Details inside the Ring */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6 sm:px-9 pointer-events-none">
          <div
            className="text-[9.5px] sm:text-xs font-bold px-1.5 py-0.5 rounded-full mb-0.5 border leading-tight"
            style={{
              backgroundColor: 'var(--accent-soft)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--accent-soft-text)',
            }}
          >
            {isEn ? `Mala ${currentMalaNumber}` : `माला ${currentMalaNumber}`}
          </div>

          <div
            className="text-[28px] sm:text-[36px] leading-none font-extrabold tabular-nums tracking-tight"
            style={{ color: 'var(--text-primary)' }}
          >
            {completedInCurrentMala}
            <span
              className="text-xs sm:text-base font-bold ml-1"
              style={{ color: 'var(--text-muted)' }}
            >
              / 108
            </span>
          </div>

          <div
            className="mt-0.5 sm:mt-1 text-[10px] sm:text-xs font-bold tabular-nums leading-tight"
            style={{ color: 'var(--accent-soft-text)' }}
          >
            {isEn ? `Target: ${currentCount} / ${targetCount}` : `लक्ष्य: ${currentCount} / ${targetCount}`}
            <span className="ml-1 opacity-75">({targetPercent}%)</span>
          </div>

          <div
            className="mt-0.5 sm:mt-1 pt-0.5 sm:pt-1 border-t w-24 sm:w-32 text-[9.5px] sm:text-[10.5px] font-semibold tabular-nums leading-tight"
            style={{
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-secondary)',
            }}
          >
            {isEn ? "Today's Total: " : 'आज के कुल जाप: '}
            <strong style={{ color: 'var(--text-primary)' }}>{todayJaap}</strong>
          </div>
        </div>
      </div>

      {/* Large Round 'ॐ TAP TO CHANT' Button */}
      <div className="flex flex-col items-center gap-1.5 sm:gap-2 pb-2 shrink-0">
        <button
          key={pulseKey}
          type="button"
          onClick={handleTap}
          className="relative w-[clamp(104px,15dvh,126px)] h-[clamp(104px,15dvh,126px)] sm:w-32 sm:h-32 rounded-full flex flex-col items-center justify-center text-white border-4 transition-transform duration-100 active:scale-95 focus:outline-none focus-visible:ring-4 cursor-pointer select-none shadow-2xl"
          style={{
            background: `radial-gradient(circle at 32% 28%, ${ringColor} 0%, var(--accent-primary) 58%, #3a1a08 100%)`,
            borderColor: isActive ? '#ffe29e' : 'rgba(255, 240, 210, 0.72)',
            boxShadow: isActive
              ? `0 0 0 8px rgba(230, 106, 44, 0.2), 0 18px 34px -8px rgba(0,0,0,0.42)`
              : `0 16px 32px -10px rgba(0,0,0,0.38)`,
          }}
          aria-label={isEn ? 'Om Tap to Chant' : 'ॐ जाप के लिए टैप करें'}
        >
          <span
            className="text-3xl sm:text-4xl leading-none font-serif drop-shadow-md"
            style={{ color: '#fff8eb' }}
          >
            ॐ
          </span>
          <span className="mt-0.5 text-[9px] sm:text-[10.5px] font-extrabold tracking-wider uppercase text-amber-50/95">
            {isEn ? 'TAP TO CHANT' : 'TAP TO CHANT'}
          </span>
          <span className="text-[8.5px] sm:text-[10px] font-semibold text-amber-100/90 mt-0.5">
            {isEn ? 'Touch to count +1' : 'जाप के लिए टैप करें'}
          </span>
        </button>

        {onUndoOneBead && (
          <button
            type="button"
            onClick={onUndoOneBead}
            disabled={currentCount <= 0}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-1 sm:py-1.5 rounded-2xl border text-[11px] sm:text-xs font-bold transition-transform active:scale-95 disabled:opacity-45"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-strong)',
              color: 'var(--text-primary)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <Undo2 className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent-primary)' }} />
            <span>{isEn ? '-1 Bead Undo' : '-1 मंका पीछे'}</span>
          </button>
        )}
      </div>
    </div>
  );
};
