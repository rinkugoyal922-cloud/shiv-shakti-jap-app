import React, { useEffect, useState } from 'react';
import {
  AlarmClock,
  CircleDot,
  Clock,
  History,
  List,
  Mic,
  MicOff,
  Pause,
  Pencil,
  Play,
  Repeat,
  RotateCcw,
  Settings,
  SlidersHorizontal,
  Square,
  Timer,
  Undo2,
  UserPen,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { MALA_CATALOG } from '../data/defaults';
import { useLanguage } from '../i18n/LanguageContext';
import { AppSettings, ChantMode, MalaType, Mantra, UserProfile } from '../types';
import { formatAlarmTimeRemaining } from '../utils/alarmBackgroundSync';
import { formatTimerMMSS } from '../utils/dateStats';
import { MicChantStage } from '../utils/speechEngine';
import { CircularMalaFocus } from './CircularMalaFocus';
import { BeadVisual, DigitalMala } from './DigitalMala';

interface HomeScreenProps {
  profile: UserProfile;
  mantra: Mantra;
  malaType: MalaType;
  targetCount: number;
  currentCount: number;
  todayJaap: number;
  malaElapsedSeconds: number;
  settings: AppSettings;
  chantMode: ChantMode;
  isAutoPlaying: boolean;
  isAutoPaused: boolean;
  isSpeaking: boolean;
  isListeningPreview: boolean;
  isManualMicListening: boolean;
  isMicListening: boolean;
  micStage: MicChantStage;
  micTranscript: string;
  voiceStatusMessage: string | null;
  onChantModeChange: (mode: ChantMode) => void;
  onManualBeadTap: () => void;
  onCancelManualMic: () => void;
  onToggleListenMantra: () => void;
  onAutoPlay: () => void;
  onAutoPause: () => void;
  onAutoStop: () => void;
  onToggleRepeat: () => void;
  onToggleMic: () => void;
  onToggleSound: () => void;
  onToggleOmSound: () => void;
  onUpdateVolume: (val: number) => void;
  onUpdateRate: (val: number) => void;
  onToggleSpeakOnManualTap: () => void;
  onUndoOneBead: () => void;
  onResetCurrentCount: () => void;
  onOpenMantraModal: () => void;
  onOpenTargetModal: () => void;
  onOpenMalaCountModal: () => void;
  onOpenMalaModal: () => void;
  onOpenHistory: () => void;
  onOpenSettings: () => void;
  onOpenEditProfile: () => void;
  activeAlarmsCount: number;
  nextAlarmTimeDisplay?: string | null;
  nextAlarmTimestamp?: number | null;
  nextAlarmLabel?: string | null;
  onOpenAlarmModal: () => void;
}

function formatLiveClock(date: Date): { time: string; period: string } {
  const h24 = date.getHours();
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  const m = String(date.getMinutes()).padStart(2, '0');
  const s = String(date.getSeconds()).padStart(2, '0');
  return {
    time: `${String(h12).padStart(2, '0')}:${m}:${s}`,
    period,
  };
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  profile,
  mantra,
  malaType,
  targetCount,
  currentCount,
  todayJaap,
  malaElapsedSeconds,
  settings,
  chantMode,
  isAutoPlaying,
  isAutoPaused,
  isSpeaking,
  isListeningPreview,
  isManualMicListening,
  isMicListening,
  micStage,
  micTranscript,
  voiceStatusMessage,
  onChantModeChange,
  onManualBeadTap,
  onCancelManualMic,
  onToggleListenMantra,
  onAutoPlay,
  onAutoPause,
  onAutoStop,
  onToggleRepeat,
  onToggleMic,
  onToggleSound,
  onToggleOmSound,
  onUpdateVolume,
  onUpdateRate,
  onToggleSpeakOnManualTap,
  onUndoOneBead,
  onResetCurrentCount,
  onOpenMantraModal,
  onOpenTargetModal,
  onOpenMalaCountModal,
  onOpenMalaModal,
  onOpenHistory,
  onOpenSettings,
  onOpenEditProfile,
  activeAlarmsCount,
  nextAlarmTimeDisplay,
  nextAlarmTimestamp,
  nextAlarmLabel,
  onOpenAlarmModal,
}) => {
  const { lang, t } = useLanguage();
  const isEn = lang === 'en';
  const [confirmReset, setConfirmReset] = useState(false);
  const [showAudioSliders, setShowAudioSliders] = useState(false);
  const [malaViewMode, setMalaViewMode] = useState<'vertical' | 'circular'>('vertical');
  const [nowClock, setNowClock] = useState(() => formatLiveClock(new Date()));
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => {
      const now = new Date();
      setNowClock(formatLiveClock(now));
      setNowMs(now.getTime());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const nextAlarmRemainingText =
    nextAlarmTimestamp && nextAlarmTimeDisplay
      ? formatAlarmTimeRemaining(nextAlarmTimestamp, nowMs, isEn)
      : null;

  const completedSessionMalas = Math.floor(currentCount / 108);
  const targetMalasExact = targetCount >= 108 && targetCount % 108 === 0 ? targetCount / 108 : null;
  const displayMalaCount = Math.max(
    1,
    completedSessionMalas + (currentCount > 0 && currentCount % 108 === 0 ? 0 : 1)
  );
  const targetPercent =
    targetCount > 0
      ? Math.min(100, Math.round((currentCount / targetCount) * 100))
      : 0;
  const safeMalaType: MalaType = malaType && malaType in MALA_CATALOG ? malaType : 'tulsi';
  const malaName = t.malaNames?.[safeMalaType] || MALA_CATALOG[safeMalaType].nameHi;
  const beadInCurrentMala = Math.max(0, currentCount) % 108;
  const safeVoiceVolume =
    typeof settings.voiceVolume === 'number' && !Number.isNaN(settings.voiceVolume)
      ? settings.voiceVolume
      : 0.9;
  const safeVoiceRate =
    typeof settings.voiceRate === 'number' && !Number.isNaN(settings.voiceRate)
      ? settings.voiceRate
      : 0.85;
  const safeMantraTitle = mantra?.title || '';
  const safeMantraChantText = mantra?.chantText || safeMantraTitle;

  const handleResetClick = () => {
    if (currentCount === 0 && malaElapsedSeconds === 0) return;
    if (!confirmReset) {
      setConfirmReset(true);
      window.setTimeout(() => setConfirmReset(false), 3500);
      return;
    }
    setConfirmReset(false);
    onResetCurrentCount();
  };

  return (
    <div className="relative z-10 w-full">
      {/* Saffron / Theme Full-Width Mantra Banner with Listen & Edit */}
      <div
        className="w-full px-3 sm:px-6 py-2.5 sm:py-3 border-b"
        style={{
          height: 'auto',
          backgroundColor: 'var(--accent-banner)',
          color: 'var(--accent-banner-text)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="max-w-5xl mx-auto flex items-start justify-between gap-2 sm:gap-3">
          <button
            type="button"
            onClick={onOpenMantraModal}
            className="flex-1 text-left min-w-0 group"
            style={{
              height: 'auto',
              whiteSpace: 'normal',
              wordWrap: 'break-word',
              overflowWrap: 'break-word',
            }}
            title={t.changeMantraTooltip}
          >
            <h1
              className="font-serif text-xl sm:text-2xl font-extrabold leading-snug tracking-normal break-words"
              style={{
                fontWeight: 800,
                whiteSpace: 'normal',
                wordWrap: 'break-word',
                overflowWrap: 'break-word',
              }}
            >
              {safeMantraTitle}
            </h1>
            {safeMantraChantText.replace(/[-\s]+/g, ' ').trim() !==
              safeMantraTitle.replace(/[-\s]+/g, ' ').trim() && (
              <p
                className="text-[18px] sm:text-[19px] font-extrabold mt-1.5"
                style={{
                  fontWeight: 800,
                  lineHeight: 1.7,
                  whiteSpace: 'normal',
                  wordWrap: 'break-word',
                  overflowWrap: 'break-word',
                  wordBreak: 'break-word',
                }}
              >
                {safeMantraChantText}
              </p>
            )}
          </button>

          {/* Compact 'मंत्र सुनें' (Listen) Button + Edit Mantra Button */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleListenMantra}
              className="flex items-center gap-1 px-2 sm:px-3 py-1 sm:py-2 rounded-full text-[11px] sm:text-xs font-bold border transition-transform active:scale-95 min-h-[32px] sm:min-h-[38px] whitespace-nowrap"
              style={{
                backgroundColor: isListeningPreview
                  ? 'rgba(255,255,255,0.34)'
                  : 'rgba(255,255,255,0.2)',
                borderColor: 'rgba(255,255,255,0.32)',
                color: 'var(--accent-banner-text)',
              }}
              aria-label={isListeningPreview ? t.stopLabel : t.listenMantra}
              title={t.listenMantra}
            >
              {isListeningPreview ? (
                <Square className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-current shrink-0" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              )}
              <span>{isListeningPreview ? t.stopLabel : t.listenMantra}</span>
            </button>

            <button
              type="button"
              onClick={onOpenMantraModal}
              className="w-8 h-8 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center shrink-0 transition-transform active:scale-95"
              style={{
                backgroundColor: 'rgba(255,255,255,0.18)',
                color: 'var(--accent-banner-text)',
              }}
              aria-label={t.changeMantraTooltip}
              title={t.changeMantraTooltip}
            >
              <Pencil className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Top Info Strip: Devotee Name/City (Quick Edit Profile) + Live Digital Clock & Mala Timer */}
      <div className="max-w-5xl mx-auto px-2.5 sm:px-6 pt-1.5 sm:pt-2">
        <div
          className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-2 sm:py-2.5 rounded-2xl border"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          {/* Devotee Name & City with 1-tap Edit Profile */}
          <button
            type="button"
            onClick={onOpenEditProfile}
            className="flex items-center gap-1.5 sm:gap-2 min-w-0 text-left group transition-opacity hover:opacity-85"
            title={t.editProfileShort}
          >
            <UserPen className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" style={{ color: 'var(--accent-primary)' }} />
            <span className="text-[11px] sm:text-sm font-bold truncate" style={{ color: 'var(--text-primary)' }}>
              {profile.name || t.devoteeFallback}
              {profile.city ? ` (${profile.city})` : ''}
            </span>
            <span
              className="text-[10px] sm:text-[11px] font-semibold underline shrink-0"
              style={{ color: 'var(--accent-soft-text)' }}
            >
              {t.editLabel}
            </span>
          </button>

          {/* Live Clock, Alarm Button (+ Next Alarm Time) & Mala Timer */}
          <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2.5 ml-auto">
            <div className="flex items-center gap-1">
              <Clock className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" style={{ color: 'var(--accent-primary)' }} />
              <span
                className="font-mono text-[11px] sm:text-sm font-bold tabular-nums tracking-tight whitespace-nowrap"
                style={{ color: 'var(--text-primary)' }}
              >
                {nowClock.time}{' '}
                <span className="text-[10px] sm:text-[11px] font-semibold" style={{ color: 'var(--accent-soft-text)' }}>
                  {nowClock.period}
                </span>
              </span>
            </div>

            {/* Dedicated Devotional Alarm Button + Next Alarm Time & Live Remaining Duration */}
            <button
              type="button"
              onClick={onOpenAlarmModal}
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl border text-[11px] sm:text-xs font-bold transition-transform active:scale-95 min-h-[36px] sm:min-h-[38px] text-left"
              style={{
                backgroundColor: activeAlarmsCount > 0 ? 'var(--accent-soft)' : 'var(--bg-surface-soft)',
                borderColor: activeAlarmsCount > 0 ? 'var(--accent-primary)' : 'var(--border-strong)',
                color: activeAlarmsCount > 0 ? 'var(--accent-soft-text)' : 'var(--text-primary)',
              }}
              aria-label={isEn ? 'Set Devotional Alarm' : 'धार्मिक अलार्म सेट करें'}
              title={
                nextAlarmTimeDisplay
                  ? `${isEn ? 'Next Alarm' : 'अगला अलार्म'}: ${nextAlarmTimeDisplay}${nextAlarmRemainingText ? ` • ${nextAlarmRemainingText}` : ''}${nextAlarmLabel ? ` — ${nextAlarmLabel}` : ''}`
                  : isEn
                    ? 'Set Devotional Alarm'
                    : 'धार्मिक अलार्म सेट करें'
              }
            >
              <AlarmClock
                className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0"
                style={{ color: 'var(--accent-primary)' }}
              />
              {nextAlarmTimeDisplay ? (
                <span className="tabular-nums leading-snug">
                  {isEn ? 'Next Alarm: ' : 'अगला अलार्म: '}
                  <strong className="font-mono">{nextAlarmTimeDisplay}</strong>
                  {nextAlarmRemainingText && (
                    <span className="font-semibold opacity-90">
                      {' '}• {nextAlarmRemainingText}
                    </span>
                  )}
                </span>
              ) : (
                <>
                  <span>{isEn ? 'Alarm' : 'अलार्म'}</span>
                  {activeAlarmsCount > 0 && (
                    <span className="font-mono tabular-nums text-[11px] font-extrabold">
                      ({activeAlarmsCount})
                    </span>
                  )}
                </>
              )}
            </button>

            <div
              className="flex items-center gap-1 text-xs sm:text-sm font-bold font-mono tabular-nums whitespace-nowrap pl-2 border-l"
              style={{ color: 'var(--accent-soft-text)', borderColor: 'var(--border-subtle)' }}
              title={t.malaTimerLabel}
            >
              <Timer className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent-primary)' }} />
              <span className="font-sans text-[11px] font-medium hidden sm:inline" style={{ color: 'var(--text-muted)' }}>
                {t.malaTimerLabel}
              </span>
              <span>{formatTimerMMSS(malaElapsedSeconds)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Area: Responsive 2-column grid (default) or Optional Circular 108-Bead Focus Mode */}
      <div className="max-w-5xl mx-auto px-2.5 sm:px-6 pt-1.5 sm:pt-2 pb-1">
        {malaViewMode === 'circular' ? (
          <div className="flex flex-col items-center gap-1 sm:gap-2.5">
            {/* Compact Focus Mode Top Bar */}
            <div className="w-full max-w-md flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setMalaViewMode('vertical')}
                className="inline-flex items-center gap-1 px-2.5 py-1 sm:py-1.5 rounded-xl border text-[11px] sm:text-xs font-bold transition-transform active:scale-95 shrink-0"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <List className="w-3.5 h-3.5" style={{ color: 'var(--accent-primary)' }} />
                <span>{isEn ? 'Mala View' : 'माला व्यू'}</span>
              </button>

              <button
                type="button"
                onClick={onOpenMalaModal}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 sm:py-1.5 rounded-xl border text-[11px] sm:text-xs font-bold min-w-0 max-w-[56%] transition-transform active:scale-95"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                  boxShadow: 'var(--shadow-card)',
                }}
                title={t.chooseMalaTitle}
              >
                <BeadVisual malaType={malaType} size={16} theme={settings.theme} />
                <span className="truncate">{malaName}</span>
              </button>

              <button
                type="button"
                onClick={onOpenTargetModal}
                className="inline-flex items-center gap-1 px-2.5 py-1 sm:py-1.5 rounded-xl border text-[11px] sm:text-xs font-bold tabular-nums shrink-0 transition-transform active:scale-95"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                  boxShadow: 'var(--shadow-card)',
                }}
                title={t.setTargetTitle}
              >
                <span>{t.targetPrefix} {targetCount}</span>
              </button>
            </div>

            <CircularMalaFocus
              malaType={malaType}
              theme={settings.theme}
              currentCount={currentCount}
              targetCount={targetCount}
              todayJaap={todayJaap}
              isActive={isSpeaking || isManualMicListening || (isAutoPlaying && !isAutoPaused)}
              onBeadAdvance={() => {
                if (chantMode === 'auto') {
                  if (!isAutoPlaying) {
                    onAutoPlay();
                  }
                } else {
                  onManualBeadTap();
                }
              }}
              onUndoOneBead={onUndoOneBead}
            />
          </div>
        ) : (
        <>
        <div className="grid grid-cols-12 gap-2.5 sm:gap-6 items-start pb-0">
          {/* LEFT ZONE: Controls, Digital Counter & Audio/Voice Deck */}
          <div className="col-span-7 sm:col-span-7 lg:col-span-7 flex flex-col gap-2 sm:gap-2.5">
            {/* Row 1: Target Button + Mala Button */}
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={onOpenTargetModal}
                className="flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-2 rounded-2xl border font-bold text-xs sm:text-sm tabular-nums transition-transform active:scale-95 min-h-[44px] sm:min-h-[48px]"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                  boxShadow: 'var(--shadow-card)',
                }}
                title={t.setTargetTitle}
              >
                <span
                  className="w-2.5 h-2.5 sm:w-4 sm:h-4 rounded-full border-2 border-dotted shrink-0"
                  style={{ borderColor: 'var(--accent-primary)' }}
                  aria-hidden="true"
                />
                <span className="whitespace-nowrap">
                  {t.targetPrefix} {targetCount}
                </span>
              </button>

              <button
                type="button"
                onClick={onOpenMalaCountModal}
                className="flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-2xl border font-bold text-xs sm:text-sm tabular-nums transition-transform active:scale-95 min-h-[44px] sm:min-h-[48px]"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                  boxShadow: 'var(--shadow-card)',
                }}
                title={isEn ? 'Select number of Malas (1 Mala = 108)' : 'मालाओं की संख्या चुनें (1 माला = 108)'}
              >
                <span className="whitespace-nowrap">
                  {targetMalasExact && targetMalasExact > 1
                    ? completedSessionMalas > 0
                      ? `${completedSessionMalas}/${targetMalasExact} ${t.malaSingleSuffix}`
                      : `${targetMalasExact} ${t.malaSingleSuffix}`
                    : completedSessionMalas > 0
                      ? `${completedSessionMalas} ${t.malaCompletedSuffix}`
                      : `${displayMalaCount} ${t.malaSingleSuffix}`}
                </span>
              </button>
            </div>

            {/* Compact Mala Selector Pill — placed right below Target & Mala buttons */}
            <button
              type="button"
              onClick={onOpenMalaModal}
              className="w-full flex items-center justify-between gap-2 px-3 sm:px-3.5 py-2 rounded-2xl border transition-transform active:scale-[0.985] min-h-[48px] sm:min-h-[52px]"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-strong)',
                boxShadow: 'var(--shadow-card)',
              }}
              title={t.chooseMalaTitle}
            >
              <div className="flex items-center gap-2 min-w-0">
                <BeadVisual malaType={malaType} size={22} theme={settings.theme} />
                <div className="text-left leading-tight min-w-0">
                  <div
                    className="text-xs sm:text-sm font-bold truncate"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {malaName}
                  </div>
                  <div
                    className="text-[10.5px] sm:text-[11px] tabular-nums truncate"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {t.beadLabel} {beadInCurrentMala} / 108
                  </div>
                </div>
              </div>
              <span
                className="text-[11px] font-bold px-2 py-0.5 rounded-lg shrink-0 whitespace-nowrap"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  color: 'var(--accent-primary)',
                }}
              >
                {t.changeLabel}
              </span>
            </button>

            {/* Big Digital Counter Box */}
            <div
              role="button"
              tabIndex={0}
              onClick={() => {
                if (chantMode === 'manual') onManualBeadTap();
              }}
              onKeyDown={(e) => {
                if ((e.key === ' ' || e.key === 'Enter') && chantMode === 'manual') {
                  e.preventDefault();
                  onManualBeadTap();
                }
              }}
              className="relative rounded-2xl sm:rounded-3xl px-3 sm:px-5 py-4 sm:py-5 text-center select-none cursor-pointer transition-transform active:scale-[0.985]"
              style={{
                backgroundColor: 'var(--accent-counter-bg)',
                color: 'var(--accent-counter-text)',
                boxShadow: 'var(--shadow-counter)',
              }}
              aria-label={`${t.currentJaapLabel} ${currentCount}`}
            >
              <div className="text-[11px] sm:text-xs font-medium opacity-85 mb-1 truncate leading-tight">
                {t.currentJaapLabel} ({malaName})
              </div>
              <div className="text-[40px] sm:text-6xl md:text-7xl font-bold font-mono tabular-nums leading-none tracking-tight my-1">
                {currentCount}
              </div>

              {/* Target Progress Bar */}
              <div className="mt-2.5 sm:mt-3 max-w-[240px] mx-auto">
                <div className="flex items-center justify-between text-[10.5px] sm:text-[11px] opacity-85 mb-1 tabular-nums leading-none">
                  <span>
                    {t.targetProgressLabel}: {targetPercent}%
                  </span>
                  <span>
                    {currentCount} / {targetCount}
                  </span>
                </div>
                <div className="h-1.5 sm:h-2 w-full rounded-full bg-black/25 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${targetPercent}%`,
                      backgroundColor: settings.theme === 'aqua' ? '#22e5f6' : '#fbbf24',
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Quick Undo Button: -1 मंका पीछे (-1 Bead Undo) */}
            <button
              type="button"
              onClick={onUndoOneBead}
              disabled={currentCount <= 0}
              className="w-full flex items-center justify-center gap-1.5 sm:gap-2 px-3 py-2.5 rounded-2xl border font-bold text-xs sm:text-sm transition-all active:scale-[0.98] min-h-[44px] sm:min-h-[48px] disabled:opacity-45 disabled:cursor-not-allowed"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
                boxShadow: 'var(--shadow-card)',
              }}
              aria-label={isEn ? 'Undo 1 bead (-1)' : '1 मंका कम करें (-1 मंका पीछे)'}
              title={
                isEn
                  ? 'Accidentally tapped? Go 1 bead back (-1)'
                  : 'गलती से मनका दब गया हो तो 1 मंका कम करें'
              }
            >
              <Undo2 className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-primary)' }} />
              <span className="whitespace-nowrap">
                {isEn ? '-1 Bead Undo' : '-1 मंका पीछे'}
              </span>
              <span
                className="text-[10.5px] font-medium whitespace-nowrap opacity-75"
                style={{ color: 'var(--text-muted)' }}
              >
                {isEn ? '(1 bead back)' : '(1 कम करें)'}
              </span>
            </button>

          </div>

          {/* RIGHT ZONE: Photorealistic Interactive Digital Mala */}
          <div className="col-span-5 sm:col-span-5 lg:col-span-5 flex flex-col items-center justify-start pt-0 gap-1">
            <button
              type="button"
              onClick={() => setMalaViewMode('circular')}
              className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-xl border text-[11px] sm:text-xs font-bold transition-transform active:scale-95 min-h-[30px]"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-strong)',
                color: 'var(--accent-soft-text)',
                boxShadow: 'var(--shadow-card)',
              }}
              title={isEn ? 'Switch to Circular 108-Bead Focus Mode' : 'गोलाकार 108-मनका फोकस व्यू खोलें'}
            >
              <CircleDot className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent-primary)' }} />
              <span className="whitespace-nowrap">{isEn ? 'Ring View' : 'सर्कुलर रिंग'}</span>
            </button>
            <div className="w-[120px] h-[282px] sm:w-[172px] sm:h-[364px] overflow-hidden flex justify-center shrink-0">
              <div className="origin-top scale-[0.51] sm:scale-[0.66] shrink-0">
                <DigitalMala
                  malaType={malaType}
                  theme={settings.theme}
                  count={currentCount}
                  isSpeaking={isSpeaking || isManualMicListening || (isAutoPlaying && !isAutoPaused)}
                  isDisabledByVoice={false}
                  onBeadAdvance={() => {
                    if (chantMode === 'auto') {
                      if (!isAutoPlaying) {
                        onAutoPlay();
                      }
                    } else {
                      onManualBeadTap();
                    }
                  }}
                  onOpenMalaSelector={onOpenMalaModal}
                />
              </div>
            </div>
          </div>
        </div>

        {/* FULL-WIDTH LOWER CONTROLS: 2x3 Action Buttons + Manual/Auto/Mic Deck */}
        <div className="w-full mt-2 sm:mt-2.5 flex flex-col gap-2 sm:gap-2.5 pb-1">
          <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={onToggleSound}
              className="flex flex-col items-center justify-center gap-1 py-2 sm:py-2.5 px-1.5 sm:px-2 rounded-2xl border transition-transform active:scale-95 min-h-[58px] sm:min-h-[64px]"
              style={{
                backgroundColor: settings.soundEnabled ? 'var(--accent-soft)' : 'var(--bg-surface)',
                borderColor: settings.soundEnabled ? 'var(--accent-primary)' : 'var(--border-strong)',
                color: settings.soundEnabled ? 'var(--accent-counter-bg)' : 'var(--text-muted)',
                boxShadow: 'var(--shadow-card)',
              }}
              aria-label={settings.soundEnabled ? t.voiceOff : t.voiceOn}
            >
              {settings.soundEnabled ? (
                <Volume2 className="w-4.5 h-4.5 sm:w-5 sm:h-5 shrink-0" style={{ color: 'var(--accent-primary)' }} />
              ) : (
                <VolumeX className="w-4.5 h-4.5 sm:w-5 sm:h-5 shrink-0" />
              )}
              <span className="text-[11px] sm:text-xs font-semibold text-center leading-tight" style={{ color: 'var(--text-secondary)' }}>
                {settings.soundEnabled ? t.voiceOn : t.voiceOff}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleOmSound}
              className="flex flex-col items-center justify-center gap-1 py-2 sm:py-2.5 px-1.5 sm:px-2 rounded-2xl border transition-transform active:scale-95 min-h-[58px] sm:min-h-[64px]"
              style={{
                backgroundColor: settings.omSoundEnabled ? 'var(--accent-soft)' : 'var(--bg-surface)',
                borderColor: settings.omSoundEnabled ? 'var(--accent-primary)' : 'var(--border-strong)',
                color: settings.omSoundEnabled ? 'var(--accent-primary)' : 'var(--text-muted)',
                boxShadow: 'var(--shadow-card)',
              }}
              aria-pressed={settings.omSoundEnabled}
              title={isEn ? 'Gentle Om sound on bead tap for eyes-closed chanting' : 'आँखें बंद करके जाप के लिए हल्की ॐ ध्वनि'}
            >
              <span className="text-base sm:text-lg font-serif font-bold leading-none">ॐ</span>
              <span className="text-[11px] sm:text-xs font-semibold text-center leading-tight" style={{ color: 'var(--text-secondary)' }}>
                {isEn
                  ? settings.omSoundEnabled
                    ? 'Om Sound: On'
                    : 'Om Sound: Off'
                  : settings.omSoundEnabled
                    ? 'ॐ ध्वनि: चालू'
                    : 'ॐ ध्वनि: बंद'}
              </span>
            </button>

            <div
              className="flex flex-col items-center justify-center gap-0.5 py-2 sm:py-2.5 px-1.5 sm:px-2 rounded-2xl border min-h-[58px] sm:min-h-[64px]"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-strong)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <span className="text-[10.5px] sm:text-xs font-medium text-center leading-tight" style={{ color: 'var(--text-muted)' }}>
                {t.todayTotalJaap}
              </span>
              <span
                className="text-lg sm:text-2xl font-bold font-mono tabular-nums leading-tight"
                style={{ color: 'var(--accent-soft-text)' }}
              >
                {todayJaap}
              </span>
            </div>

            <button
              type="button"
              onClick={handleResetClick}
                className="flex flex-col items-center justify-center gap-1 py-2 sm:py-2.5 px-1 sm:px-2 rounded-2xl border transition-all active:scale-95 min-h-[56px] sm:min-h-[62px]"
                style={{
                  backgroundColor: confirmReset ? '#dc2626' : 'var(--bg-surface)',
                  borderColor: confirmReset ? '#dc2626' : 'var(--border-strong)',
                  color: confirmReset ? '#ffffff' : 'var(--text-primary)',
                  boxShadow: 'var(--shadow-card)',
                }}
                title={t.resetLabel}
              >
                <RotateCcw
                  className="w-4 h-4 sm:w-5 sm:h-5 shrink-0"
                  style={confirmReset ? undefined : { color: 'var(--accent-primary)' }}
                />
                <span className="text-[10px] sm:text-[11.5px] font-semibold text-center leading-tight">
                  {confirmReset ? t.confirmResetLabel : t.resetLabel}
                </span>
              </button>

              <button
                type="button"
                onClick={onOpenHistory}
                className="flex flex-col items-center justify-center gap-1 py-2 sm:py-2.5 px-1 sm:px-2 rounded-2xl border transition-transform active:scale-95 min-h-[56px] sm:min-h-[62px]"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <History className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" style={{ color: 'var(--accent-primary)' }} />
                <span className="text-[10px] sm:text-[11.5px] font-semibold text-center leading-tight">{t.jaapHistoryLabel}</span>
              </button>

              <button
                type="button"
                onClick={onOpenSettings}
                className="flex flex-col items-center justify-center gap-1 py-2 sm:py-2.5 px-1 sm:px-2 rounded-2xl border transition-transform active:scale-95 min-h-[56px] sm:min-h-[62px]"
                style={{
                  backgroundColor: 'var(--accent-counter-bg)',
                  borderColor: 'var(--accent-counter-bg)',
                  color: 'var(--accent-counter-text)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <Settings className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                <span className="text-[10px] sm:text-[11.5px] font-semibold text-center leading-tight">{t.settingsThemeLabel}</span>
              </button>
            </div>

            {/* MANTRA VOICE & MODE CONTROL DECK */}
            <div
              className="rounded-2xl sm:rounded-3xl border px-3 sm:px-4 py-3 sm:py-3.5 space-y-2.5 sm:space-y-3"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              {/* 3-Tab Mode Switcher: Manual / Automatic / Mic Jaap */}
              <div
                className="grid grid-cols-3 gap-1.5 p-1 rounded-xl"
                style={{ backgroundColor: 'var(--bg-surface-soft)' }}
              >
                <button
                  type="button"
                  onClick={() => onChantModeChange('manual')}
                  className="py-2 px-1.5 rounded-lg text-[11px] sm:text-xs font-bold transition-all min-h-[40px] sm:min-h-[44px] whitespace-nowrap"
                  style={
                    chantMode === 'manual'
                      ? { backgroundColor: 'var(--accent-primary)', color: '#ffffff' }
                      : { color: 'var(--text-secondary)' }
                  }
                >
                  {t.modeManual}
                </button>
                <button
                  type="button"
                  onClick={() => onChantModeChange('auto')}
                  className="py-2 px-1.5 rounded-lg text-[11px] sm:text-xs font-bold transition-all min-h-[40px] sm:min-h-[44px] whitespace-nowrap"
                  style={
                    chantMode === 'auto'
                      ? { backgroundColor: 'var(--accent-primary)', color: '#ffffff' }
                      : { color: 'var(--text-secondary)' }
                  }
                >
                  {t.modeAuto}
                </button>
                <button
                  type="button"
                  onClick={() => onChantModeChange('mic')}
                  className="py-2 px-1.5 rounded-lg text-[11px] sm:text-xs font-bold transition-all min-h-[40px] sm:min-h-[44px] whitespace-nowrap"
                  style={
                    chantMode === 'mic'
                      ? { backgroundColor: 'var(--accent-primary)', color: '#ffffff' }
                      : { color: 'var(--text-secondary)' }
                  }
                >
                  {t.modeMic}
                </button>
              </div>

              {/* Auto Mode Controls: Play, Pause, Stop, Repeat */}
              {chantMode === 'auto' && (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
                    <button
                      type="button"
                      onClick={onAutoPlay}
                      disabled={isAutoPlaying && !isAutoPaused}
                      className="flex flex-col items-center justify-center gap-1 py-2 rounded-xl text-[11px] font-bold transition-all min-h-[48px] disabled:opacity-50"
                      style={{
                        backgroundColor: 'var(--accent-primary)',
                        color: '#ffffff',
                      }}
                    >
                      <Play className="w-4 h-4 fill-current" />
                      <span>{t.playLabel}</span>
                    </button>

                    <button
                      type="button"
                      onClick={onAutoPause}
                      disabled={!isAutoPlaying || isAutoPaused}
                      className="flex flex-col items-center justify-center gap-1 py-2 rounded-xl text-[11px] font-bold border transition-all min-h-[48px] disabled:opacity-45"
                      style={{
                        backgroundColor: 'var(--bg-surface-soft)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      <Pause className="w-4 h-4" />
                      <span>{t.pauseLabel}</span>
                    </button>

                    <button
                      type="button"
                      onClick={onAutoStop}
                      disabled={!isAutoPlaying && !isSpeaking}
                      className="flex flex-col items-center justify-center gap-1 py-2 rounded-xl text-[11px] font-bold border transition-all min-h-[48px] disabled:opacity-45"
                      style={{
                        backgroundColor: 'var(--bg-surface-soft)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      <Square className="w-4 h-4 fill-current" />
                      <span>{t.stopBtnLabel}</span>
                    </button>

                    <button
                      type="button"
                      onClick={onToggleRepeat}
                      className="flex flex-col items-center justify-center gap-1 py-2 rounded-xl text-[11px] font-bold border transition-all min-h-[48px]"
                      style={
                        settings.repeatEnabled
                          ? {
                              backgroundColor: 'var(--accent-soft)',
                              borderColor: 'var(--accent-primary)',
                              color: 'var(--accent-soft-text)',
                            }
                          : {
                              backgroundColor: 'var(--bg-surface-soft)',
                              borderColor: 'var(--border-subtle)',
                              color: 'var(--text-muted)',
                            }
                      }
                    >
                      <Repeat className="w-4 h-4" />
                      <span>{t.repeatLabel}</span>
                    </button>
                  </div>

                  {/* Live Hands-Free Continuous Mic Status inside Auto Mode */}
                  {isAutoPlaying && (
                    <div
                      className="px-3.5 py-2.5 rounded-xl text-xs border space-y-1 transition-colors"
                      style={{
                        backgroundColor: isAutoPaused
                          ? 'var(--bg-surface-soft)'
                          : micStage === 'completed_paused'
                            ? 'rgba(22, 163, 74, 0.12)'
                            : 'var(--accent-soft)',
                        borderColor: isAutoPaused
                          ? 'var(--border-strong)'
                          : micStage === 'completed_paused'
                            ? '#16a34a'
                            : 'var(--accent-primary)',
                        color: isAutoPaused
                          ? 'var(--text-secondary)'
                          : micStage === 'completed_paused'
                            ? '#15803d'
                            : 'var(--accent-soft-text)',
                      }}
                    >
                      <div className="font-bold text-xs sm:text-[13px] flex items-center gap-1.5">
                        <Mic className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {isAutoPaused
                            ? isEn
                              ? 'Paused — Tap Play to resume listening'
                              : 'रुका हुआ है — पुनः सुनने के लिए "चलाएं" दबाएं'
                            : micStage === 'completed_paused'
                              ? t.micCompletedPausedTitle
                              : micStage === 'incomplete'
                                ? t.micIncompleteTitle
                                : isEn
                                  ? 'Listening continuously... chant full mantra aloud'
                                  : 'माइक लगातार सुन रहा है... पूरा मंत्र बोलें'}
                        </span>
                      </div>
                      <div className="opacity-90 leading-snug" style={{ color: 'var(--text-secondary)' }}>
                        {isAutoPaused
                          ? `${t.micMantraPrefix} "${mantra.chantText}"`
                          : micStage === 'speaking' && micTranscript
                            ? `${t.micHearingPrefix} "${micTranscript}"`
                            : micStage === 'completed_paused'
                              ? isEn
                                ? 'Waiting calmly for your next full mantra (stays active even after 2+ min silence).'
                                : 'अगले मंत्र की प्रतीक्षा में — ध्यान में 2+ मिनट मौन रहने पर भी माइक चालू रहेगा।'
                              : `${t.micMantraPrefix} "${mantra.chantText}"`}
                      </div>
                    </div>
                  )}

                  <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                    {t.autoModeHint}
                  </p>
                </div>
              )}

              {chantMode === 'manual' && (
                <div className="space-y-2 pt-0.5">
                  <div className="flex items-center justify-between gap-2 min-h-[36px] sm:min-h-[40px]">
                    <span className="text-xs sm:text-[13px] font-medium leading-snug" style={{ color: 'var(--text-secondary)' }}>
                      {t.speakOnTapToggle}
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={settings.soundEnabled}
                      onClick={onToggleSpeakOnManualTap}
                      className="relative w-9 h-5 sm:w-11 sm:h-6 rounded-full transition-colors shrink-0"
                      style={{
                        backgroundColor: settings.soundEnabled
                          ? 'var(--accent-primary)'
                          : 'var(--border-strong)',
                      }}
                    >
                      <span
                        className={`block w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-white shadow transition-transform ${
                          settings.soundEnabled ? 'translate-x-4.5 sm:translate-x-5.5' : 'translate-x-0.5'
                        }`}
                      />
                    </button>
                  </div>

                  {/* Live Single-Bead Touch-and-Speak Mic Status */}
                  {isManualMicListening && (
                    <div
                      className="px-3.5 py-2.5 rounded-xl text-xs border space-y-1.5"
                      style={{
                        backgroundColor: 'var(--accent-soft)',
                        borderColor: 'var(--accent-primary)',
                        color: 'var(--accent-soft-text)',
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="font-bold text-xs sm:text-[13px] flex items-center gap-1.5">
                          <Mic className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            {micStage === 'incomplete'
                              ? t.micIncompleteTitle
                              : isEn
                                ? 'Bead touched — Chant full mantra aloud...'
                                : 'मनका टच हुआ — पूरा मंत्र बोलें...'}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={onCancelManualMic}
                          className="text-[11px] font-bold underline shrink-0"
                        >
                          {t.stopLabel}
                        </button>
                      </div>
                      <div className="opacity-90 leading-snug" style={{ color: 'var(--text-secondary)' }}>
                        {micStage === 'speaking' && micTranscript
                          ? `${t.micHearingPrefix} "${micTranscript}"`
                          : `${t.micMantraPrefix} "${mantra.chantText}"`}
                      </div>
                    </div>
                  )}

                  <p className="text-[11px] leading-snug" style={{ color: 'var(--text-muted)' }}>
                    {settings.soundEnabled ? t.manualVoiceOnHint : t.manualSilentHint}
                  </p>
                </div>
              )}

              {chantMode === 'mic' && (
                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={onToggleMic}
                    className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-2xl font-bold text-sm transition-transform active:scale-[0.98] min-h-[48px]"
                    style={{
                      backgroundColor: isMicListening ? '#dc2626' : 'var(--accent-primary)',
                      color: '#ffffff',
                    }}
                  >
                    {isMicListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                    <span>{isMicListening ? t.stopMicBtn : t.startMicBtn}</span>
                  </button>

                  {isMicListening && (
                    <div
                      className="px-3.5 py-2.5 rounded-xl text-xs border space-y-1 transition-colors"
                      style={{
                        backgroundColor:
                          micStage === 'completed_paused'
                            ? 'rgba(22, 163, 74, 0.12)'
                            : 'var(--accent-soft)',
                        borderColor:
                          micStage === 'completed_paused' ? '#16a34a' : 'var(--border-subtle)',
                        color:
                          micStage === 'completed_paused' ? '#15803d' : 'var(--accent-soft-text)',
                      }}
                    >
                      <div className="font-bold text-xs sm:text-[13px]">
                        {micStage === 'completed_paused'
                          ? t.micCompletedPausedTitle
                          : micStage === 'incomplete'
                            ? t.micIncompleteTitle
                            : t.micListeningTitle}
                      </div>
                      <div className="opacity-90 leading-snug" style={{ color: 'var(--text-secondary)' }}>
                        {micStage === 'speaking' && micTranscript
                          ? `${t.micHearingPrefix} "${micTranscript}"`
                          : micStage === 'completed_paused'
                            ? t.micCompletedPausedSub
                            : `${t.micMantraPrefix} "${mantra.chantText}"`}
                      </div>
                    </div>
                  )}

                  <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                    {t.statusMicRunning}
                  </p>
                </div>
              )}

              {/* Live Speaking / Status Feedback */}
              {(isSpeaking || voiceStatusMessage) && (
                <div
                  className="px-3 py-2 rounded-xl text-xs font-medium border flex items-center justify-between gap-2"
                  style={{
                    backgroundColor: 'var(--accent-soft)',
                    borderColor: 'var(--accent-primary)',
                    color: 'var(--accent-soft-text)',
                  }}
                >
                  <span>
                    {voiceStatusMessage ||
                      (isListeningPreview ? t.speakingPreviewStatus : t.speakingChantStatus)}
                  </span>
                  {isSpeaking && (
                    <button
                      type="button"
                      onClick={onAutoStop}
                      className="text-[11px] font-bold underline shrink-0"
                    >
                      {t.stopLabel}
                    </button>
                  )}
                </div>
              )}

              {/* Expandable Volume & Speed Sliders */}
              <div className="pt-2 pb-0.5 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                <button
                  type="button"
                  onClick={() => setShowAudioSliders((v) => !v)}
                  className="w-full flex items-center justify-between gap-2 text-xs sm:text-[13px] font-semibold py-1.5 min-h-[36px] whitespace-nowrap"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  <span className="flex items-center gap-1.5 min-w-0 truncate">
                    <SlidersHorizontal className="w-4 h-4 shrink-0" />
                    <span className="truncate">
                      {t.voiceControlsLabel} ({Math.round(safeVoiceVolume * 100)}% ·{' '}
                      {safeVoiceRate.toFixed(2)}x)
                    </span>
                  </span>
                  <span className="shrink-0">{showAudioSliders ? t.hideLabel : t.showLabel}</span>
                </button>

                {showAudioSliders && (
                  <div className="mt-2.5 space-y-3">
                    <div>
                      <div className="flex justify-between text-[11px] mb-1" style={{ color: 'var(--text-muted)' }}>
                        <span>{t.volumeLabel}</span>
                        <span className="tabular-nums font-semibold">
                          {Math.round(safeVoiceVolume * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.1}
                        max={1}
                        step={0.05}
                        value={safeVoiceVolume}
                        onChange={(e) => onUpdateVolume(Number(e.target.value))}
                        className="w-full jap-slider"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-[11px] mb-1" style={{ color: 'var(--text-muted)' }}>
                        <span>{t.speedLabel}</span>
                        <span className="tabular-nums font-semibold">
                          {safeVoiceRate.toFixed(2)}x
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.6}
                        max={1.35}
                        step={0.05}
                        value={safeVoiceRate}
                        onChange={(e) => onUpdateRate(Number(e.target.value))}
                        className="w-full jap-slider"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
        </div>
        </>
        )}
      </div>
    </div>
  );
};
