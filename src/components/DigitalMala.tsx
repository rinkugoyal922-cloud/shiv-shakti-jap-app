import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MALA_CATALOG } from '../data/defaults';
import { useLanguage } from '../i18n/LanguageContext';
import { MalaType, ThemeId } from '../types';
import { MalaBeadArt } from './MalaBeadArt';

interface DigitalMalaProps {
  malaType: MalaType;
  theme: ThemeId;
  count: number;
  isSpeaking: boolean;
  isDisabledByVoice: boolean;
  onBeadAdvance: () => void;
  onOpenMalaSelector?: () => void;
}

// 7 visible bead slots curving naturally down the right-hand mala arc (like the reference screenshot)
const BEAD_SLOTS = [
  { offset: -3, x: 54, y: 24, size: 70, opacity: 0.78, zIndex: 1 },
  { offset: -2, x: 28, y: 88, size: 80, opacity: 0.92, zIndex: 2 },
  { offset: -1, x: 10, y: 162, size: 90, opacity: 0.98, zIndex: 3 },
  { offset: 0, x: 0, y: 248, size: 108, opacity: 1, zIndex: 5 }, // Main active focal bead
  { offset: 1, x: 14, y: 340, size: 90, opacity: 0.98, zIndex: 3 },
  { offset: 2, x: 34, y: 416, size: 80, opacity: 0.92, zIndex: 2 },
  { offset: 3, x: 60, y: 478, size: 68, opacity: 0.72, zIndex: 1 },
];

export const BeadVisual: React.FC<{
  malaType: MalaType;
  size: number;
  isFocal?: boolean;
  isSumeru?: boolean;
  theme?: ThemeId;
}> = ({ malaType, size, isFocal = false, isSumeru = false, theme = 'saffron' }) => {
  const safeMalaType: MalaType = malaType && malaType in MALA_CATALOG ? malaType : 'tulsi';
  const meta = MALA_CATALOG[safeMalaType];
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [safeMalaType]);

  return (
    <div
      className="relative rounded-full overflow-hidden select-none flex items-center justify-center"
      style={{
        width: size,
        height: size,
        background: meta.fallbackGradient,
        boxShadow: isFocal
          ? theme === 'aqua'
            ? '0 0 26px rgba(34, 229, 246, 0.55), inset 0 -10px 18px rgba(0,0,0,0.45)'
            : `${meta.beadShadow}, 0 0 0 3px rgba(230, 106, 44, 0.28)`
          : meta.beadShadow,
      }}
    >
      {meta.imageUrl && !imgError ? (
        <img
          key={safeMalaType}
          src={meta.imageUrl}
          alt={meta.nameHi}
          referrerPolicy="no-referrer"
          draggable={false}
          onError={() => setImgError(true)}
          className="w-full h-full object-cover pointer-events-none"
          style={{
            transform: `scale(${meta.imageZoom ?? 1.4})`,
          }}
        />
      ) : (
        <MalaBeadArt malaType={safeMalaType} />
      )}

      {/* Subtle 3D spherical lighting vignette so bead feels physically round */}
      <div
        className="pointer-events-none absolute inset-0 rounded-full"
        style={{
          background:
            'radial-gradient(circle at 30% 26%, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0) 42%, rgba(0,0,0,0.34) 100%)',
        }}
      />

      {/* Golden Sumeru band marker on the 108th bead */}
      {isSumeru && (
        <div
          className="pointer-events-none absolute inset-0 rounded-full flex items-center justify-center"
          style={{
            boxShadow: 'inset 0 0 0 4px #F5B427',
          }}
        >
          <span className="px-1.5 py-0.5 rounded-full bg-amber-500/90 text-[10px] font-bold text-amber-950 shadow">
            108
          </span>
        </div>
      )}
    </div>
  );
};

export const DigitalMala: React.FC<DigitalMalaProps> = ({
  malaType,
  theme,
  count,
  isSpeaking,
  isDisabledByVoice,
  onBeadAdvance,
}) => {
  const { t } = useLanguage();
  const safeMalaType: MalaType = malaType && malaType in MALA_CATALOG ? malaType : 'tulsi';
  const meta = MALA_CATALOG[safeMalaType];
  const malaName = t.malaNames?.[safeMalaType] || meta.nameHi;
  const touchStartY = useRef<number | null>(null);
  const [tapPulse, setTapPulse] = useState(false);
  const prevCountRef = useRef<number>(count);
  const directionRef = useRef<1 | -1>(1);

  if (count !== prevCountRef.current) {
    directionRef.current = count < prevCountRef.current ? -1 : 1;
    prevCountRef.current = count;
  }
  const direction = directionRef.current;

  const handleTrigger = () => {
    setTapPulse(true);
    window.setTimeout(() => setTapPulse(false), 180);
    onBeadAdvance();
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    touchStartY.current = e.clientY;
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (touchStartY.current === null) return;
    const deltaY = e.clientY - touchStartY.current;
    touchStartY.current = null;
    // Allow any quick tap or downward pull gesture to advance one bead immediately
    if (deltaY > -24) {
      handleTrigger();
    }
  };

  return (
    <div className="relative flex flex-col items-center justify-between select-none w-full">
      {/* Interactive curved Mala strand */}
      <div
        role="button"
        tabIndex={0}
        aria-label={`${malaName} (${meta.nameEn})`}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onKeyDown={(e) => {
          if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault();
            handleTrigger();
          }
        }}
        className={`relative w-[176px] sm:w-[210px] h-[500px] sm:h-[520px] flex items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-4 cursor-pointer touch-pan-x ${
          isDisabledByVoice ? 'opacity-95' : ''
        }`}
        style={{ outlineColor: 'var(--accent-primary)' }}
      >
        {/* Sacred connecting thread curving behind the beads */}
        <svg
          viewBox="0 0 180 520"
          className="pointer-events-none absolute inset-0 w-full h-full"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M 148 0 Q 32 250 152 520"
            stroke="var(--bead-thread)"
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeOpacity="0.65"
          />
        </svg>

        {/* Animated rolling beads */}
        <div className="relative w-full h-full overflow-visible">
          <AnimatePresence initial={false} mode="popLayout" custom={direction}>
            {BEAD_SLOTS.map((slot) => {
              const beadIndex = count - slot.offset;
              const isSumeru = beadIndex > 0 && beadIndex % 108 === 0;
              const isFocal = slot.offset === 0;

              return (
                <motion.div
                  key={`bead-${beadIndex}`}
                  custom={direction}
                  variants={{
                    enter: (dir: 1 | -1) => ({
                      x: slot.x + (dir === 1 ? 22 : 28),
                      y: slot.y + (dir === 1 ? -78 : 82),
                      scale: 0.82,
                      opacity: 0,
                    }),
                    center: {
                      x: slot.x,
                      y: slot.y,
                      scale: isFocal && tapPulse ? 0.94 : 1,
                      opacity: slot.opacity,
                    },
                    exit: (dir: 1 | -1) => ({
                      x: slot.x + (dir === 1 ? 28 : 22),
                      y: slot.y + (dir === 1 ? 82 : -78),
                      scale: 0.78,
                      opacity: 0,
                    }),
                  }}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{
                    type: 'spring',
                    stiffness: 340,
                    damping: 28,
                    mass: 0.75,
                  }}
                  style={{
                    position: 'absolute',
                    left: '36%',
                    top: 0,
                    marginLeft: -slot.size / 2,
                    zIndex: slot.zIndex,
                  }}
                >
                  <BeadVisual
                    malaType={malaType}
                    size={slot.size}
                    isFocal={isFocal}
                    isSumeru={isSumeru}
                    theme={theme}
                  />
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>

        {/* Gentle subtle aura ring when mantra voice is chanting */}
        {isSpeaking && (
          <div
            className="pointer-events-none absolute left-[36%] top-[248px] -translate-x-1/2 w-[124px] h-[124px] rounded-full border-2 animate-ping opacity-35"
            style={{ borderColor: 'var(--accent-primary)' }}
          />
        )}
      </div>
    </div>
  );
};
