import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Crown,
  Download,
  Flame,
  RefreshCw,
  RotateCcw,
  Share2,
  Target,
  Trophy,
  Upload,
  UserPen,
  X,
  Zap,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { AppState, LeaderboardEntry } from '../types';
import {
  computeStreaks,
  formatMeritCompact,
  getAggregatedProgress,
  getCurrentWeekStatus,
  getLocalDateKey,
} from '../utils/dateStats';
import { MeritCoinIcon } from './BrandMark';

interface LeaderboardStatsScreenProps {
  state: AppState;
  onOpenShareModal: () => void;
  onOpenEditProfile: () => void;
  onResetStats: () => void;
  onRestoreBackup: (restored: Partial<AppState>) => void;
}

type SubTab = 'leaderboard' | 'stats';
type TimeFilter = 'today' | 'week' | 'month';

export const LeaderboardStatsScreen: React.FC<LeaderboardStatsScreenProps> = ({
  state,
  onOpenShareModal,
  onOpenEditProfile,
  onResetStats,
  onRestoreBackup,
}) => {
  const { lang, t, formatFullDate } = useLanguage();
  const isEn = lang === 'en';
  const [subTab, setSubTab] = useState<SubTab>('leaderboard');
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('today');
  const [calendarOpen, setCalendarOpen] = useState(true);
  const [refreshTick, setRefreshTick] = useState(0);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [backupFeedback, setBackupFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const restoreInputRef = useRef<HTMLInputElement | null>(null);

  // Interactive Activity Calendar State (Month, Year & Selected Date)
  const todayObj = useMemo(() => new Date(), []);
  const todayKey = useMemo(() => getLocalDateKey(todayObj), [todayObj]);
  const [calYear, setCalYear] = useState<number>(() => todayObj.getFullYear());
  const [calMonth, setCalMonth] = useState<number>(() => todayObj.getMonth());
  const [selectedDateKey, setSelectedDateKey] = useState<string>(() => todayKey);

  const yearOptions = useMemo(() => {
    const baseYear = todayObj.getFullYear();
    const years: number[] = [];
    for (let y = baseYear - 3; y <= baseYear + 3; y++) {
      years.push(y);
    }
    return years;
  }, [todayObj]);

  const { currentStreak, bestStreak, streakMultiplier } = useMemo(
    () => computeStreaks(state.dailyActivity),
    [state.dailyActivity]
  );

  const weekStatus = useMemo(
    () => getCurrentWeekStatus(state.dailyActivity),
    [state.dailyActivity]
  );

  const progress = useMemo(
    () => getAggregatedProgress(state.dailyActivity),
    [state.dailyActivity]
  );

  // Real users ONLY — zero dummy / prefilled devotees!
  const rankedList = useMemo(() => {
    const hasActivity = state.totalJaap > 0 || state.totalMerit > 0;
    if (!hasActivity) {
      return [];
    }

    const userEntry: LeaderboardEntry = {
      id: 'current-user',
      name: state.profile.name || t.devoteeFallback,
      city: state.profile.city || t.indiaFallback,
      streak: currentStreak,
      meritToday: progress.today.merit,
      meritWeek: progress.week.merit,
      meritMonth: Math.max(progress.month.merit, state.totalMerit),
      jaapToday: progress.today.jaap,
      isCurrentUser: true,
    };

    const score =
      timeFilter === 'today'
        ? userEntry.meritToday
        : timeFilter === 'week'
          ? userEntry.meritWeek
          : userEntry.meritMonth;

    if (score === 0 && state.totalJaap === 0) {
      return [];
    }

    return [
      {
        ...userEntry,
        rank: 1,
        score,
      },
    ];
  }, [
    state.profile,
    state.totalJaap,
    state.totalMerit,
    currentStreak,
    progress,
    timeFilter,
    refreshTick,
    t.devoteeFallback,
    t.indiaFallback,
  ]);

  const todayRankInfo = progress.today.jaap > 0 || progress.today.merit > 0 ? '#1' : '—';
  const overallRankInfo = state.totalJaap > 0 || state.totalMerit > 0 ? '#1' : '—';

  // Interactive Monthly Calendar cells for selected calYear & calMonth
  const calendarDays = useMemo(() => {
    const firstDay = new Date(calYear, calMonth, 1);
    const totalDays = new Date(calYear, calMonth + 1, 0).getDate();
    const startOffset = firstDay.getDay() === 0 ? 6 : firstDay.getDay() - 1; // Monday start

    const cells: {
      day: number | null;
      key?: string;
      jaap?: number;
      isToday?: boolean;
      isSelected?: boolean;
    }[] = [];

    for (let i = 0; i < startOffset; i++) cells.push({ day: null });
    for (let d = 1; d <= totalDays; d++) {
      const dateObj = new Date(calYear, calMonth, d);
      const key = getLocalDateKey(dateObj);
      cells.push({
        day: d,
        key,
        jaap: state.dailyActivity[key]?.jaap || 0,
        isToday: key === todayKey,
        isSelected: key === selectedDateKey,
      });
    }
    return cells;
  }, [calYear, calMonth, state.dailyActivity, todayKey, selectedDateKey]);

  const selectedDayRecord = state.dailyActivity[selectedDateKey] || {
    jaap: 0,
    malas: 0,
    merit: 0,
  };

  const handlePrevMonth = () => {
    if (calMonth === 0) {
      setCalMonth(11);
      setCalYear((y) => y - 1);
    } else {
      setCalMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (calMonth === 11) {
      setCalMonth(0);
      setCalYear((y) => y + 1);
    } else {
      setCalMonth((m) => m + 1);
    }
  };

  const handleJumpToday = () => {
    setCalYear(todayObj.getFullYear());
    setCalMonth(todayObj.getMonth());
    setSelectedDateKey(todayKey);
  };

  const handleDownloadBackup = () => {
    try {
      const payload = {
        backupApp: 'shiv-shakti-jap',
        backupVersion: 1,
        exportedAt: new Date().toISOString(),
        data: {
          profile: state.profile,
          mantras: state.mantras,
          selectedMantraId: state.selectedMantraId,
          selectedMala: state.selectedMala,
          targetCount: state.targetCount,
          currentCount: state.currentCount,
          totalJaap: state.totalJaap,
          totalMalas: state.totalMalas,
          totalMerit: state.totalMerit,
          dailyActivity: state.dailyActivity,
          mantraDailyCounts: state.mantraDailyCounts,
          history: state.history,
          reminders: state.reminders,
          settings: state.settings,
          shareBonusCount: state.shareBonusCount,
        },
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `shiv-shakti-jap-backup-${todayKey}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setBackupFeedback({
        type: 'success',
        text: isEn
          ? 'Backup downloaded safely to your device!'
          : 'आपका संपूर्ण जाप डेटा बैकअप फ़ाइल के रूप में फोन में सेव हो गया है ✓',
      });
    } catch {
      setBackupFeedback({
        type: 'error',
        text: isEn
          ? 'Could not download backup file. Please try again.'
          : 'बैकअप डाउनलोड नहीं हो सका। कृपया पुनः प्रयास करें।',
      });
    }
  };

  const handleRestoreFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ''));
        const data = parsed?.backupApp === 'shiv-shakti-jap' && parsed?.data ? parsed.data : parsed;
        if (
          !data ||
          typeof data !== 'object' ||
          (typeof data.totalJaap !== 'number' && typeof data.dailyActivity !== 'object')
        ) {
          throw new Error('Invalid backup format');
        }
        onRestoreBackup(data as Partial<AppState>);
        setBackupFeedback({
          type: 'success',
          text: isEn
            ? 'Backup restored successfully! All your Jaap, Malas & Merit are back.'
            : 'बैकअप सफलतापूर्वक वापस आ गया है! आपके सभी जाप, माला और पुण्य अंक पुनः जुड़ गए हैं ✓',
        });
      } catch {
        setBackupFeedback({
          type: 'error',
          text: isEn
            ? 'Invalid backup file. Please choose a valid Shiv Shakti Jap backup (.json).'
            : 'अमान्य बैकअप फ़ाइल। कृपया शिव शक्ति जप की सही बैकअप (.json) फ़ाइल चुनें।',
        });
      }
    };
    reader.onerror = () => {
      setBackupFeedback({
        type: 'error',
        text: isEn
          ? 'Unable to read the selected file.'
          : 'चुनी गई फ़ाइल पढ़ी नहीं जा सकी।',
      });
    };
    reader.readAsText(file);
  };

  return (
    <div className="relative z-10 max-w-4xl mx-auto px-4 pt-4 pb-24 space-y-5">
      {/* Top Segmented Toggle */}
      <div
        className="grid grid-cols-2 p-1.5 rounded-full border max-w-md mx-auto"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <button
          type="button"
          onClick={() => setSubTab('leaderboard')}
          className="py-2.5 px-4 rounded-full text-sm sm:text-base font-bold transition-all min-h-[44px]"
          style={
            subTab === 'leaderboard'
              ? { backgroundColor: 'var(--accent-primary)', color: '#ffffff' }
              : { color: 'var(--accent-soft-text)' }
          }
        >
          {t.topDevoteesTab}
        </button>
        <button
          type="button"
          onClick={() => setSubTab('stats')}
          className="py-2.5 px-4 rounded-full text-sm sm:text-base font-bold transition-all min-h-[44px]"
          style={
            subTab === 'stats'
              ? { backgroundColor: 'var(--accent-primary)', color: '#ffffff' }
              : { color: 'var(--accent-soft-text)' }
          }
        >
          {t.myStatsTab}
        </button>
      </div>

      {subTab === 'leaderboard' ? (
        /* ==================== LEADERBOARD VIEW (Real Users Only — Zero Dummy Data) ==================== */
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Trophy className="w-6 h-6 text-amber-500" />
              <h2 className="text-xl font-bold font-serif" style={{ color: 'var(--accent-soft-text)' }}>
                {t.leaderboardTitle}
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setRefreshTick((tVal) => tVal + 1)}
                className="w-10 h-10 rounded-full border flex items-center justify-center transition-transform active:rotate-180"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-secondary)',
                }}
                aria-label="Refresh"
              >
                <RefreshCw className="w-4 h-4" />
              </button>

              <div
                className="flex items-center p-1 rounded-full border"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                {(
                  [
                    { id: 'today', label: t.filterToday },
                    { id: 'week', label: t.filterWeek },
                    { id: 'month', label: t.filterMonth },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTimeFilter(item.id)}
                    className="px-3 py-1.5 rounded-full text-xs font-bold transition-colors whitespace-nowrap"
                    style={
                      timeFilter === item.id
                        ? { backgroundColor: 'var(--accent-primary)', color: '#ffffff' }
                        : { color: 'var(--text-secondary)' }
                    }
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {rankedList.length === 0 ? (
            <div
              className="rounded-3xl border p-8 text-center space-y-3"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <Trophy className="w-11 h-11 mx-auto text-amber-500 opacity-85" />
              <h3 className="text-lg font-bold font-serif">{t.emptyLeaderboardTitle}</h3>
              <p className="text-sm max-w-md mx-auto leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {t.emptyLeaderboardDesc}
              </p>
              <button
                type="button"
                onClick={onOpenEditProfile}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border text-xs font-bold"
                style={{
                  backgroundColor: 'var(--bg-surface-soft)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--accent-soft-text)',
                }}
              >
                <UserPen className="w-3.5 h-3.5" />
                <span>
                  {state.profile.name || t.devoteeFallback} ({state.profile.city || t.indiaFallback}) ·{' '}
                  {t.editLabel}
                </span>
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {rankedList.map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between gap-3 px-3.5 sm:px-4 py-3.5 rounded-2xl border transition-all"
                  style={{
                    backgroundColor: 'var(--accent-soft)',
                    borderColor: 'var(--accent-primary)',
                    boxShadow: 'var(--shadow-card)',
                  }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-11 h-11 rounded-full flex flex-col items-center justify-center font-bold text-sm font-mono tabular-nums shrink-0 border"
                      style={{
                        backgroundColor: '#FEF3C7',
                        color: '#B45309',
                        borderColor: '#F59E0B',
                      }}
                    >
                      <Crown className="w-3 h-3 text-amber-600 -mb-0.5" />
                      <span className="leading-none">#{entry.rank}</span>
                    </div>

                    <div className="min-w-0">
                      <div className="font-bold text-sm sm:text-base truncate flex items-center gap-1.5">
                        <span className="truncate">{entry.name}</span>
                        <span className="text-xs font-semibold shrink-0" style={{ color: 'var(--accent-primary)' }}>
                          {t.youTag}
                        </span>
                      </div>
                      <div className="text-xs truncate flex items-center gap-2" style={{ color: 'var(--text-muted)' }}>
                        <span>{entry.city}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{t.todayJaapInline(entry.jaapToday)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={onOpenEditProfile}
                      className="w-8 h-8 rounded-full flex items-center justify-center border"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--accent-soft-text)',
                      }}
                      title={t.editProfileShort}
                      aria-label={t.editProfileShort}
                    >
                      <UserPen className="w-3.5 h-3.5" />
                    </button>

                    <div
                      className="flex items-center gap-1 text-xs font-bold tabular-nums"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      <Flame className="w-4 h-4 text-orange-500" />
                      <span>{entry.streak}</span>
                    </div>

                    <div
                      className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs sm:text-sm font-bold tabular-nums"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        color: 'var(--accent-soft-text)',
                      }}
                    >
                      <MeritCoinIcon size={18} />
                      <span>{formatMeritCompact(entry.score)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* ==================== MY STATS VIEW ==================== */
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              className="text-2xl sm:text-[26px] font-black font-serif"
              style={{ color: 'var(--mantra-title-color, #1a0d00)', fontWeight: 900 }}
            >
              {t.myPerformanceTitle}
            </h2>
            <button
              type="button"
              onClick={onOpenEditProfile}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-sm sm:text-[15px] font-extrabold"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-strong)',
                color: 'var(--mantra-text-color, #111111)',
                fontWeight: 800,
              }}
              title={t.editProfileShort}
            >
              <UserPen className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
              <span>
                {state.profile.name || t.devoteeFallback} · {state.profile.city || t.indiaFallback}
              </span>
              <span className="underline font-black" style={{ color: 'var(--accent-soft-text)', fontWeight: 900 }}>
                {t.editLabel}
              </span>
            </button>
          </div>

          {/* Data Backup, Restore & Safe Reset Controls */}
          <div
            className="rounded-2xl border p-3.5 space-y-2.5"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <input
              ref={restoreInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleRestoreFileChange}
              className="hidden"
            />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={handleDownloadBackup}
                className="flex items-center justify-center gap-1.5 px-3 py-3 rounded-xl border text-[15px] font-black transition-transform active:scale-[0.98] min-h-[48px]"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  borderColor: 'var(--accent-primary)',
                  color: 'var(--mantra-title-color, #1a0d00)',
                  fontWeight: 900,
                }}
              >
                <Download className="w-4.5 h-4.5 shrink-0" style={{ color: 'var(--accent-primary)' }} />
                <span>{isEn ? 'Download Backup' : 'डेटा बैकअप (Download)'}</span>
              </button>

              <button
                type="button"
                onClick={() => restoreInputRef.current?.click()}
                className="flex items-center justify-center gap-1.5 px-3 py-3 rounded-xl border text-[15px] font-black transition-transform active:scale-[0.98] min-h-[48px]"
                style={{
                  backgroundColor: 'var(--bg-surface-soft)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--mantra-text-color, #111111)',
                  fontWeight: 900,
                }}
              >
                <Upload className="w-4.5 h-4.5 shrink-0" style={{ color: 'var(--accent-primary)' }} />
                <span>{isEn ? 'Restore Backup' : 'बैकअप वापस लाएं (Restore)'}</span>
              </button>

              <button
                type="button"
                onClick={() => setResetModalOpen(true)}
                className="flex items-center justify-center gap-1.5 px-3 py-3 rounded-xl border text-[15px] font-black transition-transform active:scale-[0.98] min-h-[48px]"
                style={{
                  backgroundColor: 'var(--bg-surface-soft)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--mantra-text-color, #111111)',
                  fontWeight: 900,
                }}
              >
                <RotateCcw className="w-4.5 h-4.5 shrink-0" style={{ color: 'var(--accent-primary)' }} />
                <span>{isEn ? 'Reset Stats' : 'आंकड़े रीसेट'}</span>
              </button>
            </div>

            {backupFeedback && (
              <div
                className="px-3 py-2.5 rounded-xl text-sm font-extrabold border flex items-center justify-between gap-2"
                style={{
                  backgroundColor:
                    backupFeedback.type === 'error'
                      ? 'rgba(220, 38, 38, 0.08)'
                      : 'var(--bg-surface-soft)',
                  borderColor:
                    backupFeedback.type === 'error'
                      ? 'rgba(220, 38, 38, 0.35)'
                      : 'var(--border-subtle)',
                  color:
                    backupFeedback.type === 'error' ? '#dc2626' : 'var(--mantra-text-color, #111111)',
                  fontWeight: 800,
                }}
              >
                <span>{backupFeedback.text}</span>
                <button
                  type="button"
                  onClick={() => setBackupFeedback(null)}
                  className="p-0.5 shrink-0 opacity-70 hover:opacity-100"
                  aria-label={t.closeLabel}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {/* 2-Column (Mobile) / 3-Column (Desktop) Clean KPI Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3">
            {[
              { label: t.kpiOverallRank, value: overallRankInfo, icon: <Trophy className="w-5 h-5" style={{ color: 'var(--accent-primary)' }} /> },
              { label: t.kpiTodayRank, value: todayRankInfo, icon: <Crown className="w-5 h-5" style={{ color: 'var(--accent-primary)' }} /> },
              { label: t.kpiTotalMerit, value: String(state.totalMerit), icon: <MeritCoinIcon size={22} /> },
              { label: t.kpiTotalMalas, value: String(state.totalMalas), icon: <span className="text-base font-serif font-black" style={{ color: 'var(--accent-primary)' }}>108</span> },
              { label: t.kpiTotalJaap, value: String(state.totalJaap), icon: <span className="text-lg font-serif font-black" style={{ color: 'var(--accent-primary)' }}>ॐ</span> },
              { label: t.kpiTodayJaap, value: String(progress.today.jaap), icon: <Target className="w-5 h-5" style={{ color: 'var(--accent-primary)' }} /> },
              { label: t.kpiCurrentStreak, value: `${currentStreak} ${t.daysUnit}`, icon: <Flame className="w-5 h-5" style={{ color: 'var(--accent-primary)' }} /> },
              { label: t.kpiBestStreak, value: `${bestStreak} ${t.daysUnit}`, icon: <Trophy className="w-5 h-5" style={{ color: 'var(--accent-primary)' }} /> },
              { label: t.kpiStreakBonus, value: `${streakMultiplier.toFixed(2)}x`, icon: <Zap className="w-5 h-5" style={{ color: 'var(--accent-primary)' }} /> },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="flex items-center gap-2.5 sm:gap-3 p-3.5 sm:p-4 rounded-2xl border"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border"
                  style={{
                    backgroundColor: 'var(--bg-surface-soft)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  {kpi.icon}
                </div>
                <div className="min-w-0 flex-1">
                  <div
                    className="text-[14px] sm:text-[15px] font-extrabold leading-snug"
                    style={{ color: 'var(--mantra-title-color, #1a0d00)', fontWeight: 800 }}
                  >
                    {kpi.label}
                  </div>
                  <div
                    className="text-[26px] sm:text-[28px] font-black font-mono tabular-nums mt-0.5 leading-tight"
                    style={{ color: 'var(--mantra-text-color, #111111)', fontWeight: 900 }}
                  >
                    {kpi.value}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* This Week Card — Bold, High-Contrast */}
          <div
            className="rounded-3xl border p-5 space-y-4"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5" style={{ color: 'var(--accent-primary)' }} />
              <h3
                className="text-xl sm:text-[22px] font-black"
                style={{ color: 'var(--mantra-title-color, #1a0d00)', fontWeight: 900 }}
              >
                {t.thisWeekTitle}
              </h3>
            </div>

            <div className="grid grid-cols-7 gap-1.5 sm:gap-2 text-center">
              {weekStatus.map((day, idx) => {
                const dayLabel = t.weekdaysShort[idx] || day.labelHi;
                const hasJaap = day.jaap > 0;
                return (
                  <div key={day.dateKey} className="flex flex-col items-center gap-1.5">
                    <span
                      className="text-[13px] sm:text-[15px] font-black"
                      style={{ color: 'var(--mantra-title-color, #1a0d00)', fontWeight: 900 }}
                    >
                      {dayLabel}
                    </span>
                    <div
                      className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl border-2 flex items-center justify-center text-[15px] font-black font-mono tabular-nums"
                      style={
                        hasJaap
                          ? {
                              backgroundColor: 'var(--accent-soft)',
                              borderColor: 'var(--accent-primary)',
                              color: 'var(--accent-soft-text)',
                              fontWeight: 900,
                            }
                          : {
                              backgroundColor: 'var(--bg-surface-soft)',
                              borderColor: 'var(--border-strong)',
                              color: 'var(--mantra-text-color, #111111)',
                              fontWeight: 900,
                            }
                      }
                      title={`${dayLabel}: ${day.jaap} ${t.jaapWord}`}
                    >
                      {hasJaap ? <Check className="w-5 h-5 stroke-[3.5]" /> : <span>0</span>}
                    </div>
                    <span
                      className="text-[13px] sm:text-[15px] font-black font-mono tabular-nums"
                      style={{ color: 'var(--mantra-text-color, #111111)', fontWeight: 900 }}
                    >
                      {day.jaap > 0 ? day.jaap : '0'}
                    </span>
                  </div>
                );
              })}
            </div>

            <div
              className="rounded-2xl px-4 py-3.5 text-[15px] sm:text-base font-extrabold leading-relaxed border"
              style={{
                backgroundColor: 'var(--bg-surface-soft)',
                borderColor: 'var(--border-strong)',
                color: 'var(--mantra-text-color, #111111)',
                fontWeight: 800,
              }}
            >
              {currentStreak > 0 ? t.streakActiveMsg(currentStreak) : t.streakEmptyMsg}
            </div>
          </div>

          {/* Fully Interactive Activity Calendar */}
          <div
            className="rounded-3xl border overflow-hidden"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <button
              type="button"
              onClick={() => setCalendarOpen((v) => !v)}
              className="w-full flex items-center justify-between px-5 py-4 text-left min-h-[56px]"
            >
              <span
                className="flex items-center gap-2.5 text-lg sm:text-xl font-black"
                style={{ color: 'var(--mantra-title-color, #1a0d00)', fontWeight: 900 }}
              >
                <Calendar className="w-5 h-5" style={{ color: 'var(--accent-primary)' }} />
                {t.activityCalendarTitle} ({t.months[calMonth]} {calYear})
              </span>
              {calendarOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
            </button>

            {calendarOpen && (
              <div className="px-4 sm:px-5 pb-5 border-t pt-4 space-y-4" style={{ borderColor: 'var(--border-subtle)' }}>
                {/* Month / Year Controls */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handlePrevMonth}
                      className="w-10 h-10 rounded-xl border flex items-center justify-center"
                      style={{
                        backgroundColor: 'var(--bg-surface-soft)',
                        borderColor: 'var(--border-strong)',
                        color: 'var(--mantra-text-color, #111111)',
                      }}
                      aria-label="Previous Month"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>

                    <select
                      aria-label="Month"
                      value={calMonth}
                      onChange={(e) => setCalMonth(Number(e.target.value))}
                      className="px-3 py-2 rounded-xl border text-[15px] sm:text-base font-black min-h-[42px]"
                      style={{
                        backgroundColor: 'var(--bg-surface-soft)',
                        borderColor: 'var(--border-strong)',
                        color: 'var(--mantra-text-color, #111111)',
                        fontWeight: 900,
                      }}
                    >
                      {t.months.map((mName, idx) => (
                        <option key={mName} value={idx}>
                          {mName}
                        </option>
                      ))}
                    </select>

                    <select
                      aria-label="Year"
                      value={calYear}
                      onChange={(e) => setCalYear(Number(e.target.value))}
                      className="px-3 py-2 rounded-xl border text-[15px] sm:text-base font-black font-mono tabular-nums min-h-[42px]"
                      style={{
                        backgroundColor: 'var(--bg-surface-soft)',
                        borderColor: 'var(--border-strong)',
                        color: 'var(--mantra-text-color, #111111)',
                        fontWeight: 900,
                      }}
                    >
                      {yearOptions.map((y) => (
                        <option key={y} value={y}>
                          {y}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={handleNextMonth}
                      className="w-10 h-10 rounded-xl border flex items-center justify-center"
                      style={{
                        backgroundColor: 'var(--bg-surface-soft)',
                        borderColor: 'var(--border-strong)',
                        color: 'var(--mantra-text-color, #111111)',
                      }}
                      aria-label="Next Month"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleJumpToday}
                    className="px-4 py-2 rounded-xl text-[15px] font-black border min-h-[40px]"
                    style={{
                      backgroundColor: 'var(--accent-soft)',
                      borderColor: 'var(--accent-primary)',
                      color: 'var(--mantra-title-color, #1a0d00)',
                      fontWeight: 900,
                    }}
                  >
                    {t.todayLabel}
                  </button>
                </div>

                {/* Weekday Headers */}
                <div
                  className="grid grid-cols-7 gap-1.5 text-center text-[13px] sm:text-[15px] font-black"
                  style={{ color: 'var(--mantra-title-color, #1a0d00)', fontWeight: 900 }}
                >
                  {t.weekdaysShort.map((d) => (
                    <div key={d}>{d}</div>
                  ))}
                </div>

                {/* Clickable Date Cells */}
                <div className="grid grid-cols-7 gap-1.5 text-center">
                  {calendarDays.map((cell, idx) =>
                    cell.day === null || !cell.key ? (
                      <div key={`empty-${idx}`} />
                    ) : (
                      <button
                        key={cell.key}
                        type="button"
                        onClick={() => setSelectedDateKey(cell.key!)}
                        className="aspect-square rounded-xl flex flex-col items-center justify-center text-[15px] sm:text-[17px] font-black tabular-nums border-2 transition-transform active:scale-95"
                        style={{
                          backgroundColor:
                            (cell.jaap || 0) > 0
                              ? 'var(--accent-primary)'
                              : cell.isToday
                                ? 'var(--accent-soft)'
                                : 'var(--bg-surface-soft)',
                          color: (cell.jaap || 0) > 0 ? '#ffffff' : 'var(--mantra-text-color, #111111)',
                          borderColor: cell.isSelected
                            ? 'var(--mantra-title-color, #1a0d00)'
                            : cell.isToday
                              ? 'var(--accent-primary)'
                              : 'transparent',
                          fontWeight: 900,
                        }}
                        title={`${formatFullDate(cell.key)}: ${cell.jaap || 0} ${t.jaapWord}`}
                      >
                        <span className="font-black leading-none">{cell.day}</span>
                        {(cell.jaap || 0) > 0 && (
                          <span className="text-[11px] sm:text-xs font-black mt-0.5 leading-none">{cell.jaap}</span>
                        )}
                      </button>
                    )
                  )}
                </div>

                {/* Selected Date Record Detail Panel */}
                <div
                  className="rounded-2xl border p-4 space-y-2.5"
                  style={{
                    backgroundColor: 'var(--bg-surface-soft)',
                    borderColor: 'var(--border-strong)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-[15px] sm:text-base font-black"
                      style={{ color: 'var(--mantra-title-color, #1a0d00)', fontWeight: 900 }}
                    >
                      {t.selectedDatePrefix} {formatFullDate(selectedDateKey)}
                    </span>
                    {selectedDateKey === todayKey && (
                      <span
                        className="text-sm font-black"
                        style={{ color: 'var(--accent-soft-text)', fontWeight: 900 }}
                      >
                        {t.todayLabel}
                      </span>
                    )}
                  </div>

                  {selectedDayRecord.jaap > 0 || selectedDayRecord.merit > 0 ? (
                    <div className="grid grid-cols-3 gap-2 text-center pt-1">
                      <div className="rounded-xl p-2.5" style={{ backgroundColor: 'var(--bg-surface)' }}>
                        <div
                          className="text-[13px] sm:text-sm font-extrabold"
                          style={{ color: 'var(--mantra-title-color, #1a0d00)', fontWeight: 800 }}
                        >
                          {t.jaapWord}
                        </div>
                        <div
                          className="text-xl sm:text-2xl font-black font-mono tabular-nums"
                          style={{ color: 'var(--mantra-text-color, #111111)', fontWeight: 900 }}
                        >
                          {selectedDayRecord.jaap}
                        </div>
                      </div>
                      <div className="rounded-xl p-2.5" style={{ backgroundColor: 'var(--bg-surface)' }}>
                        <div
                          className="text-[13px] sm:text-sm font-extrabold"
                          style={{ color: 'var(--mantra-title-color, #1a0d00)', fontWeight: 800 }}
                        >
                          {t.malaWord}
                        </div>
                        <div
                          className="text-xl sm:text-2xl font-black font-mono tabular-nums"
                          style={{ color: 'var(--mantra-text-color, #111111)', fontWeight: 900 }}
                        >
                          {selectedDayRecord.malas}
                        </div>
                      </div>
                      <div className="rounded-xl p-2.5" style={{ backgroundColor: 'var(--bg-surface)' }}>
                        <div
                          className="text-[13px] sm:text-sm font-extrabold"
                          style={{ color: 'var(--mantra-title-color, #1a0d00)', fontWeight: 800 }}
                        >
                          {t.meritWord}
                        </div>
                        <div
                          className="text-xl sm:text-2xl font-black font-mono tabular-nums"
                          style={{ color: 'var(--mantra-text-color, #111111)', fontWeight: 900 }}
                        >
                          {selectedDayRecord.merit}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p
                      className="text-[15px] font-extrabold"
                      style={{ color: 'var(--mantra-text-color, #111111)', fontWeight: 800 }}
                    >
                      {t.noDateRecordMsg}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Share App CTA with +21 Merit Bonus */}
          <div className="relative pt-2">
            <button
              type="button"
              onClick={onOpenShareModal}
              className="w-full py-4 px-5 rounded-full font-black text-base text-white flex items-center justify-center gap-2 shadow-md transition-transform active:scale-[0.98] min-h-[54px]"
              style={{ backgroundColor: 'var(--accent-primary)', fontWeight: 900 }}
            >
              <Share2 className="w-5 h-5" />
              <span>{t.shareCtaBtn}</span>
            </button>
          </div>

          {/* Recent Progress Table */}
          <div
            className="rounded-3xl border p-5"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <h3
              className="text-xl sm:text-[22px] font-black mb-4"
              style={{ color: 'var(--mantra-title-color, #1a0d00)', fontWeight: 900 }}
            >
              {t.recentProgressTitle}
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-[15px] sm:text-base">
                <thead>
                  <tr
                    className="border-b"
                    style={{
                      borderColor: 'var(--border-strong)',
                      color: 'var(--mantra-title-color, #1a0d00)',
                    }}
                  >
                    <th className="text-left py-2.5 font-black" style={{ fontWeight: 900 }}>{t.periodCol}</th>
                    <th className="text-center py-2.5 font-black" style={{ fontWeight: 900 }}>{t.malaWord}</th>
                    <th className="text-center py-2.5 font-black" style={{ fontWeight: 900 }}>{t.jaapWord}</th>
                    <th className="text-right py-2.5 font-black" style={{ fontWeight: 900 }}>{t.meritWord}</th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                  {[
                    { label: t.todayLabel, data: progress.today },
                    { label: t.thisWeekRow, data: progress.week },
                    { label: t.thisMonthRow, data: progress.month },
                  ].map((row) => (
                    <tr key={row.label}>
                      <td
                        className="py-3 font-extrabold"
                        style={{ color: 'var(--mantra-title-color, #1a0d00)', fontWeight: 800 }}
                      >
                        {row.label}
                      </td>
                      <td
                        className="py-3 text-center font-black font-mono tabular-nums"
                        style={{ color: 'var(--mantra-text-color, #111111)', fontWeight: 900 }}
                      >
                        {row.data.malas}
                      </td>
                      <td
                        className="py-3 text-center font-black font-mono tabular-nums"
                        style={{ color: 'var(--mantra-text-color, #111111)', fontWeight: 900 }}
                      >
                        {row.data.jaap}
                      </td>
                      <td
                        className="py-3 text-right font-black font-mono tabular-nums"
                        style={{ color: 'var(--mantra-text-color, #111111)', fontWeight: 900 }}
                      >
                        {row.data.merit}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Inspirational Footer Card */}
          <div
            className="rounded-3xl border p-6 text-center space-y-2"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <Target className="w-8 h-8 mx-auto" style={{ color: 'var(--accent-primary)' }} />
            <h4
              className="text-xl sm:text-[22px] font-black font-serif"
              style={{ color: 'var(--mantra-title-color, #1a0d00)', fontWeight: 900 }}
            >
              {t.keepGoingTitle}
            </h4>
            <p
              className="text-[15px] sm:text-base font-extrabold"
              style={{ color: 'var(--mantra-text-color, #111111)', fontWeight: 800 }}
            >
              {t.keepGoingDesc}
            </p>
          </div>
        </div>
      )}

      {/* Safety Warning Confirmation Modal before Resetting Stats */}
      {resetModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
          onClick={() => setResetModalOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-3xl border p-5 sm:p-6 space-y-4 shadow-2xl"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-strong)',
              color: 'var(--text-primary)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-2xl bg-rose-500/12 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base sm:text-lg font-bold font-serif">
                  {isEn ? 'Confirm Data Reset' : 'आंकड़े रीसेट करने की पुष्टि'}
                </h3>
                <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {isEn
                    ? 'Are you sure you want to delete all your Jaap data? (Download a backup first if you want to keep your records.)'
                    : 'क्या आप वाकई अपना सारा जाप डेटा डिलीट करना चाहते हैं? (यदि आप रिकॉर्ड सुरक्षित रखना चाहते हैं, तो पहले डेटा बैकअप डाउनलोड कर लें।)'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setResetModalOpen(false)}
                className="py-3 px-4 rounded-2xl text-sm font-bold border min-h-[46px]"
                style={{
                  backgroundColor: 'var(--bg-surface-soft)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              >
                {isEn ? 'No, Cancel' : 'नहीं, रद्द करें'}
              </button>

              <button
                type="button"
                onClick={() => {
                  onResetStats();
                  setResetModalOpen(false);
                  setBackupFeedback({
                    type: 'success',
                    text: isEn
                      ? 'All Jaap stats have been reset to 0.'
                      : 'सभी जाप आंकड़े सुरक्षित रूप से 0 कर दिए गए हैं।',
                  });
                }}
                className="py-3 px-4 rounded-2xl text-sm font-bold text-white bg-rose-600 hover:bg-rose-700 min-h-[46px]"
              >
                {isEn ? 'Yes, Delete' : 'हाँ, डिलीट करें'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
