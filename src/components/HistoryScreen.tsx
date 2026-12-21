import React, { useMemo, useState } from 'react';
import { ArrowLeft, CalendarDays, Check, Clock, Play, Plus, Share2, Trash2, X } from 'lucide-react';
import { PRESET_TARGETS } from '../data/defaults';
import { useLanguage } from '../i18n/LanguageContext';
import { JaapHistoryItem, Mantra } from '../types';
import {
  formatIsoDateReadable,
  formatIsoTime12,
  getMantraPeriodStats,
} from '../utils/dateStats';

interface HistoryScreenProps {
  history: JaapHistoryItem[];
  mantras: Mantra[];
  mantraDailyCounts: Record<string, Record<string, number>>;
  onResumeItem: (item: JaapHistoryItem) => void;
  onDeleteItem: (id: string) => void;
  onAddNewJaap: (mantraId: string, target: number, initialCompleted: number) => void;
  onBack: () => void;
}

export const HistoryScreen: React.FC<HistoryScreenProps> = ({
  history,
  mantras,
  mantraDailyCounts,
  onResumeItem,
  onDeleteItem,
  onAddNewJaap,
  onBack,
}) => {
  const { lang, t, formatDuration } = useLanguage();
  const [showAddForm, setShowAddForm] = useState(false);
  const [showAllMantrasBreakdown, setShowAllMantrasBreakdown] = useState(false);
  const [sessionViewMode, setSessionViewMode] = useState<'byMantra' | 'timeline'>('byMantra');
  const [selectedMantraId, setSelectedMantraId] = useState(mantras[0]?.id || '');
  const [targetInput, setTargetInput] = useState('108');
  const [completedInput, setCompletedInput] = useState('0');
  const [sharedItemId, setSharedItemId] = useState<string | null>(null);
  const [shareToast, setShareToast] = useState<string | null>(null);

  const isEn = lang === 'en';

  const handleShareSession = async (item: JaapHistoryItem) => {
    const startIso = item.startedAt || item.createdAt;
    const endIso = item.endedAt || item.updatedAt;
    const itemMalas =
      typeof item.malasCompleted === 'number'
        ? item.malasCompleted
        : Math.floor(item.completed / 108);
    const readableDate = formatIsoDateReadable(startIso, isEn);
    const startTimeStr = formatIsoTime12(startIso);
    const endTimeStr = formatIsoTime12(endIso);
    const durationLine =
      typeof item.durationSeconds === 'number' && item.durationSeconds > 0
        ? isEn
          ? `\n⏱️ Duration: ${formatDuration(item.durationSeconds)}`
          : `\n⏱️ कुल समय: ${formatDuration(item.durationSeconds)}`
        : '';

    const shareTitle = isEn
      ? `Shiv Shakti Jap — ${item.mantraTitle}`
      : `शिव शक्ति जप — ${item.mantraTitle}`;

    const shareText = isEn
      ? `🙏 Shiv Shakti Jap — Mala Session Log 🙏\n\n🕉️ Mantra: ${item.mantraTitle}\n📅 Date: ${readableDate}\n⏰ Start Time: ${startTimeStr}\n🏁 End Time: ${endTimeStr}${durationLine}\n📿 Total Jaap: ${item.completed} / ${item.target}\n🌸 Total Malas: ${itemMalas} Mala\n\nOm Namah Shivaya 🕉️`
      : `🙏 शिव शक्ति जप — माला सत्र विवरण 🙏\n\n🕉️ मंत्र: ${item.mantraTitle}\n📅 तारीख: ${readableDate}\n⏰ शुरू होने का समय: ${startTimeStr}\n🏁 समाप्त होने का समय: ${endTimeStr}${durationLine}\n📿 कुल जाप: ${item.completed} / ${item.target}\n🌸 कुल माला: ${itemMalas} माला\n\nॐ नमः शिवाय 🕉️`;

    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({
          title: shareTitle,
          text: shareText,
        });
        setSharedItemId(item.id);
        setShareToast(isEn ? 'Session shared successfully ✓' : 'जाप सत्र सफलतापूर्वक शेयर किया गया ✓');
        window.setTimeout(() => {
          setSharedItemId((curr) => (curr === item.id ? null : curr));
          setShareToast(null);
        }, 2800);
        return;
      }
    } catch (err) {
      // If user simply cancelled the native share sheet, exit quietly
      if (err instanceof Error && err.name === 'AbortError') {
        return;
      }
    }

    // Clean clipboard fallback when Web Share API is unavailable (e.g. desktop browser)
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareText);
        setSharedItemId(item.id);
        setShareToast(
          isEn
            ? 'Session summary copied! Paste in WhatsApp, Gmail or SMS ✓'
            : 'जाप सत्र विवरण कॉपी हो गया! अब WhatsApp, Gmail या SMS में पेस्ट करें ✓'
        );
        window.setTimeout(() => {
          setSharedItemId((curr) => (curr === item.id ? null : curr));
          setShareToast(null);
        }, 3200);
      }
    } catch {
      // ignore
    }
  };

  // Group all recorded mala sessions separately under each Mantra (preserving most recent order)
  const groupedMantraSessions = useMemo(() => {
    const map = new Map<
      string,
      {
        mantraId: string;
        mantraTitle: string;
        totalJaap: number;
        totalMalas: number;
        sessions: JaapHistoryItem[];
      }
    >();

    history.forEach((item) => {
      const key = item.mantraId || item.mantraTitle;
      const existing = map.get(key);
      const itemMalas =
        typeof item.malasCompleted === 'number'
          ? item.malasCompleted
          : Math.floor(item.completed / 108);

      if (existing) {
        existing.sessions.push(item);
        existing.totalJaap += item.completed;
        existing.totalMalas += itemMalas;
      } else {
        map.set(key, {
          mantraId: item.mantraId,
          mantraTitle: item.mantraTitle,
          totalJaap: item.completed,
          totalMalas: itemMalas,
          sessions: [item],
        });
      }
    });

    return Array.from(map.values());
  }, [history]);

  const mantraBreakdown = useMemo(() => {
    const items = mantras.map((m) => ({
      mantra: m,
      stats: getMantraPeriodStats(mantraDailyCounts?.[m.id]),
    }));

    // Sort active mantras (with counts > 0) to the top, preserving order among zero-count mantras
    return items.sort((a, b) => {
      if (b.stats.today !== a.stats.today) return b.stats.today - a.stats.today;
      if (b.stats.year !== a.stats.year) return b.stats.year - a.stats.year;
      return b.stats.total - a.stats.total;
    });
  }, [mantras, mantraDailyCounts]);

  const visibleBreakdown = useMemo(() => {
    if (showAllMantrasBreakdown) return mantraBreakdown;
    const active = mantraBreakdown.filter((item) => item.stats.year > 0 || item.stats.total > 0);
    if (active.length > 0) {
      return active;
    }
    return mantraBreakdown.slice(0, 3);
  }, [mantraBreakdown, showAllMantrasBreakdown]);

  const handleSubmitNew = (e: React.FormEvent) => {
    e.preventDefault();
    const target = Math.max(1, Number.parseInt(targetInput, 10) || 108);
    const completed = Math.max(0, Number.parseInt(completedInput, 10) || 0);
    onAddNewJaap(selectedMantraId || mantras[0].id, target, completed);
    setShowAddForm(false);
    setCompletedInput('0');
  };

  return (
    <div className="relative z-10 max-w-3xl mx-auto px-4 pt-4 pb-28 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="w-11 h-11 rounded-full border flex items-center justify-center transition-transform active:scale-95"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-strong)',
              color: 'var(--text-primary)',
            }}
            aria-label={t.backLabel}
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="text-xl font-bold font-serif">{t.historyTitle}</h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {t.historySubtitle}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowAddForm(true)}
          className="flex items-center gap-1.5 px-4 py-2.5 rounded-full font-bold text-sm text-white shadow-md transition-transform active:scale-95 min-h-[44px] whitespace-nowrap"
          style={{ backgroundColor: 'var(--accent-primary)' }}
        >
          <Plus className="w-4 h-4" />
          <span>{t.addNewJaapBtn}</span>
        </button>
      </div>

      {/* Share Feedback Banner */}
      {shareToast && (
        <div
          role="status"
          className="px-4 py-2.5 rounded-2xl border text-xs sm:text-sm font-bold flex items-center gap-2"
          style={{
            backgroundColor: 'var(--accent-soft)',
            borderColor: 'var(--accent-primary)',
            color: 'var(--accent-soft-text)',
          }}
        >
          <Check className="w-4 h-4 shrink-0" />
          <span>{shareToast}</span>
        </div>
      )}

      {/* Mantra-Wise Breakdown: Today / This Week / This Month / This Year */}
      <section
        className="rounded-3xl border p-4 sm:p-5 space-y-3.5"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CalendarDays className="w-5 h-5 shrink-0" style={{ color: 'var(--accent-primary)' }} />
            <div>
              <h3 className="text-base sm:text-lg font-bold font-serif leading-tight">
                {isEn ? 'Mantra-Wise Jaap Count' : 'मंत्र-वार जाप हिसाब'}
              </h3>
              <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                {isEn
                  ? 'Exact chant count per mantra (Today · Week · Month · Year)'
                  : 'प्रत्येक मंत्र के आज, इस हफ्ते, इस महीने और इस साल के कुल जाप'}
              </p>
            </div>
          </div>

          {mantraBreakdown.length > visibleBreakdown.length || showAllMantrasBreakdown ? (
            <button
              type="button"
              onClick={() => setShowAllMantrasBreakdown((v) => !v)}
              className="text-xs font-bold px-3 py-1.5 rounded-xl border"
              style={{
                backgroundColor: 'var(--bg-surface-soft)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--accent-soft-text)',
              }}
            >
              {showAllMantrasBreakdown
                ? isEn
                  ? 'Show Less'
                  : 'कम देखें'
                : isEn
                  ? `All Mantras (${mantraBreakdown.length})`
                  : `सभी मंत्र (${mantraBreakdown.length})`}
            </button>
          ) : null}
        </div>

        <div className="space-y-2.5">
          {visibleBreakdown.map(({ mantra, stats }) => (
            <div
              key={mantra.id}
              className="rounded-2xl border p-3.5 space-y-2.5"
              style={{
                backgroundColor: 'var(--bg-surface-soft)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-serif font-bold text-sm sm:text-base break-words leading-snug">
                  {mantra.title}
                </h4>
                {stats.year > 0 && (
                  <span
                    className="text-[11px] font-bold font-mono tabular-nums px-2 py-0.5 rounded-lg shrink-0"
                    style={{
                      backgroundColor: 'var(--accent-soft)',
                      color: 'var(--accent-soft-text)',
                    }}
                  >
                    {Math.floor(stats.year / 108)} {t.malaWord}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-4 gap-1.5 sm:gap-2 text-center">
                {[
                  { label: t.todayLabel, value: stats.today },
                  { label: isEn ? 'This Week' : 'इस हफ्ते', value: stats.week },
                  { label: isEn ? 'This Month' : 'इस महीने', value: stats.month },
                  { label: isEn ? 'This Year' : 'इस साल', value: stats.year },
                ].map((col) => (
                  <div
                    key={col.label}
                    className="rounded-xl py-2 px-1 border"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    <div className="text-[10px] sm:text-[11px] font-medium truncate" style={{ color: 'var(--text-muted)' }}>
                      {col.label}
                    </div>
                    <div
                      className="text-sm sm:text-base font-bold font-mono tabular-nums mt-0.5"
                      style={{
                        color: col.value > 0 ? 'var(--accent-soft-text)' : 'var(--text-secondary)',
                      }}
                    >
                      {col.value}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Session History List Heading + View Switcher (Mantra-Wise Log vs Chronological) */}
      <div className="pt-2 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold font-serif" style={{ color: 'var(--text-primary)' }}>
            {isEn
              ? 'Mantra-Wise Mala Session Log'
              : 'मंत्र-वार माला सत्र लॉग (शुरू व समाप्त समय)'}
          </h3>
          <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
            {isEn
              ? 'Separate Start Time, End Time, Date & Duration recorded for each mantra'
              : 'हर मंत्र के जाप शुरू होने, माला समाप्त होने का समय, तारीख और कुल जाप का अलग-अलग रिकॉर्ड'}
          </p>
        </div>

        {history.length > 0 && (
          <div
            className="flex items-center gap-1 p-1 rounded-xl border"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <button
              type="button"
              onClick={() => setSessionViewMode('byMantra')}
              className="px-2.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors"
              style={
                sessionViewMode === 'byMantra'
                  ? { backgroundColor: 'var(--accent-primary)', color: '#ffffff' }
                  : { color: 'var(--text-secondary)' }
              }
            >
              {isEn ? 'By Mantra' : 'मंत्र अनुसार'}
            </button>
            <button
              type="button"
              onClick={() => setSessionViewMode('timeline')}
              className="px-2.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors"
              style={
                sessionViewMode === 'timeline'
                  ? { backgroundColor: 'var(--accent-primary)', color: '#ffffff' }
                  : { color: 'var(--text-secondary)' }
              }
            >
              {isEn ? 'All Sessions' : 'क्रमवार सत्र'}
            </button>
          </div>
        )}
      </div>

      {/* History List Cards */}
      {history.length === 0 ? (
        <div
          className="rounded-3xl border p-8 text-center space-y-3"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div className="text-3xl font-serif" style={{ color: 'var(--accent-primary)' }}>
            ॐ
          </div>
          <h3 className="text-lg font-bold">{t.emptyHistoryTitle}</h3>
          <p className="text-sm max-w-sm mx-auto" style={{ color: 'var(--text-secondary)' }}>
            {t.emptyHistoryDesc}
          </p>
        </div>
      ) : sessionViewMode === 'byMantra' ? (
        /* ==================== MANTRA-WISE SEPARATE SESSION LOG ==================== */
        <div className="space-y-4">
          {groupedMantraSessions.map((group) => (
            <section
              key={group.mantraId || group.mantraTitle}
              className="rounded-3xl border overflow-hidden"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-strong)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              {/* Mantra Group Header */}
              <div
                className="px-4 py-3 border-b flex flex-wrap items-center justify-between gap-2"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <div className="min-w-0">
                  <h4
                    className="font-serif text-base sm:text-lg font-bold leading-snug break-words"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {group.mantraTitle}
                  </h4>
                  <div
                    className="text-[11px] font-semibold tabular-nums mt-0.5"
                    style={{ color: 'var(--accent-soft-text)' }}
                  >
                    {isEn
                      ? `${group.sessions.length} Session(s) · ${group.totalJaap} Jaap · ${group.totalMalas} Mala`
                      : `${group.sessions.length} सत्र · कुल ${group.totalJaap} जाप · ${group.totalMalas} माला`}
                  </div>
                </div>
              </div>

              {/* Individual Sessions for this Mantra */}
              <div className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                {group.sessions.map((item) => {
                  const pct = Math.min(100, Math.round((item.completed / Math.max(1, item.target)) * 100));
                  const startIso = item.startedAt || item.createdAt;
                  const endIso = item.endedAt || item.updatedAt;
                  const itemMalas =
                    typeof item.malasCompleted === 'number'
                      ? item.malasCompleted
                      : Math.floor(item.completed / 108);

                  return (
                    <div
                      key={item.id}
                      className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      style={{ borderColor: 'var(--border-subtle)' }}
                    >
                      <div className="flex items-start gap-3 flex-1 min-w-0">
                        {/* Completion % Circle */}
                        <div
                          className="w-12 h-12 rounded-full flex items-center justify-center font-bold text-xs font-mono tabular-nums shrink-0 mt-0.5"
                          style={{
                            backgroundColor: pct >= 100 ? '#16a34a' : 'var(--accent-primary)',
                            color: '#ffffff',
                          }}
                        >
                          {pct}%
                        </div>

                        <div className="flex-1 min-w-0 space-y-1.5">
                          {/* Date & Completion Line */}
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-bold">
                            <span style={{ color: 'var(--text-primary)' }}>
                              {formatIsoDateReadable(startIso, isEn)}
                            </span>
                            <span aria-hidden="true" style={{ color: 'var(--text-muted)' }}>·</span>
                            <span className="tabular-nums" style={{ color: 'var(--accent-soft-text)' }}>
                              {item.completed} / {item.target} {t.jaapWord}
                            </span>
                            <span aria-hidden="true" style={{ color: 'var(--text-muted)' }}>·</span>
                            <span className="tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                              {itemMalas} {t.malaWord}
                            </span>
                          </div>

                          {/* Clear Start Time & End Time Grid */}
                          <div
                            className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono tabular-nums"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent-primary)' }} />
                              <span className="font-sans font-semibold" style={{ color: 'var(--text-muted)' }}>
                                {isEn ? 'Start:' : 'शुरू:'}
                              </span>
                              <strong style={{ color: 'var(--text-primary)' }}>
                                {formatIsoTime12(startIso)}
                              </strong>
                            </span>

                            <span className="inline-flex items-center gap-1">
                              <span className="font-sans font-semibold" style={{ color: 'var(--text-muted)' }}>
                                {isEn ? 'End:' : 'समाप्त:'}
                              </span>
                              <strong style={{ color: 'var(--text-primary)' }}>
                                {formatIsoTime12(endIso)}
                              </strong>
                            </span>
                          </div>

                          {/* Total Duration Line */}
                          {typeof item.durationSeconds === 'number' && item.durationSeconds > 0 && (
                            <div className="text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                              {t.totalTimeLabel}{' '}
                              <strong style={{ color: 'var(--text-primary)' }}>
                                {formatDuration(item.durationSeconds)}
                              </strong>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Actions: Resume + Share + Delete */}
                      <div className="flex flex-wrap items-center justify-end gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onResumeItem(item)}
                          className="px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1 min-h-[38px] whitespace-nowrap transition-transform active:scale-95"
                          style={{
                            backgroundColor: 'var(--accent-soft)',
                            color: 'var(--accent-soft-text)',
                          }}
                          title={t.resumeBtn}
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>{t.resumeBtn}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleShareSession(item)}
                          className="px-3 py-2 rounded-xl text-xs font-bold border flex items-center gap-1 min-h-[38px] whitespace-nowrap transition-transform active:scale-95"
                          style={{
                            backgroundColor:
                              sharedItemId === item.id
                                ? 'var(--accent-primary)'
                                : 'var(--bg-surface-soft)',
                            borderColor:
                              sharedItemId === item.id
                                ? 'var(--accent-primary)'
                                : 'var(--border-strong)',
                            color:
                              sharedItemId === item.id ? '#ffffff' : 'var(--text-primary)',
                          }}
                          aria-label={isEn ? 'Share session' : 'सत्र शेयर करें'}
                          title={isEn ? 'Share session' : 'सत्र शेयर करें'}
                        >
                          {sharedItemId === item.id ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : (
                            <Share2 className="w-3.5 h-3.5" style={{ color: 'var(--accent-primary)' }} />
                          )}
                          <span>{isEn ? 'Share' : 'शेयर'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onDeleteItem(item.id)}
                          className="w-9 h-9 rounded-xl flex items-center justify-center text-rose-500 hover:bg-rose-500/10"
                          aria-label={t.deleteLabel}
                          title={t.deleteLabel}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      ) : (
        /* ==================== CHRONOLOGICAL ALL SESSIONS VIEW ==================== */
        <div className="space-y-3">
          {history.map((item) => {
            const pct = Math.min(100, Math.round((item.completed / Math.max(1, item.target)) * 100));
            const startIso = item.startedAt || item.createdAt;
            const endIso = item.endedAt || item.updatedAt;
            const itemMalas =
              typeof item.malasCompleted === 'number'
                ? item.malasCompleted
                : Math.floor(item.completed / 108);

            return (
              <div
                key={item.id}
                className="rounded-2xl border p-4 flex items-center gap-4 transition-all"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-strong)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                {/* Circular Percentage Badge */}
                <div
                  className="w-14 h-14 rounded-full flex items-center justify-center font-bold text-sm font-mono tabular-nums shrink-0"
                  style={{
                    backgroundColor: pct >= 100 ? '#16a34a' : 'var(--accent-primary)',
                    color: '#ffffff',
                  }}
                >
                  {pct}%
                </div>

                {/* Middle Info */}
                <div className="flex-1 min-w-0">
                  <h3 className="font-serif font-bold text-base leading-snug break-words">
                    {item.mantraTitle}
                  </h3>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm mt-1 tabular-nums">
                    <span style={{ color: 'var(--text-secondary)' }}>
                      {t.targetPrefix}:{' '}
                      <strong style={{ color: 'var(--text-primary)' }}>{item.target}</strong>
                    </span>
                    <span style={{ color: 'var(--text-secondary)' }}>
                      {t.completedJaapLabel}{' '}
                      <strong style={{ color: 'var(--accent-soft-text)' }}>{item.completed}</strong>
                    </span>
                    <span style={{ color: 'var(--text-secondary)' }}>
                      <strong style={{ color: 'var(--text-primary)' }}>{itemMalas}</strong> {t.malaWord}
                    </span>
                  </div>

                  {/* Start & End Time + Date */}
                  <div
                    className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] mt-1.5 font-mono tabular-nums"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <span className="font-sans font-semibold" style={{ color: 'var(--text-secondary)' }}>
                      {formatIsoDateReadable(startIso, isEn)}
                    </span>
                    <span>
                      {isEn ? 'Start:' : 'शुरू:'}{' '}
                      <strong style={{ color: 'var(--text-primary)' }}>{formatIsoTime12(startIso)}</strong>
                    </span>
                    <span>
                      {isEn ? 'End:' : 'समाप्त:'}{' '}
                      <strong style={{ color: 'var(--text-primary)' }}>{formatIsoTime12(endIso)}</strong>
                    </span>
                  </div>

                  {typeof item.durationSeconds === 'number' && item.durationSeconds > 0 && (
                    <div className="text-[11px] mt-1 tabular-nums" style={{ color: 'var(--text-muted)' }}>
                      {t.totalTimeLabel}{' '}
                      <strong style={{ color: 'var(--text-primary)' }}>
                        {formatDuration(item.durationSeconds)}
                      </strong>
                    </div>
                  )}
                </div>

                {/* Actions: Resume + Share + Delete */}
                <div className="flex flex-wrap items-center justify-end gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onResumeItem(item)}
                    className="px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1 min-h-[38px] whitespace-nowrap transition-transform active:scale-95"
                    style={{
                      backgroundColor: 'var(--accent-soft)',
                      color: 'var(--accent-soft-text)',
                    }}
                    title={t.resumeBtn}
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>{t.resumeBtn}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleShareSession(item)}
                    className="px-3 py-2 rounded-xl text-xs font-bold border flex items-center gap-1 min-h-[38px] whitespace-nowrap transition-transform active:scale-95"
                    style={{
                      backgroundColor:
                        sharedItemId === item.id
                          ? 'var(--accent-primary)'
                          : 'var(--bg-surface-soft)',
                      borderColor:
                        sharedItemId === item.id
                          ? 'var(--accent-primary)'
                          : 'var(--border-strong)',
                      color:
                        sharedItemId === item.id ? '#ffffff' : 'var(--text-primary)',
                    }}
                    aria-label={isEn ? 'Share session' : 'सत्र शेयर करें'}
                    title={isEn ? 'Share session' : 'सत्र शेयर करें'}
                  >
                    {sharedItemId === item.id ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Share2 className="w-3.5 h-3.5" style={{ color: 'var(--accent-primary)' }} />
                    )}
                    <span>{isEn ? 'Share' : 'शेयर'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteItem(item.id)}
                    className="w-9 h-9 rounded-xl flex items-center justify-center text-rose-500 hover:bg-rose-500/10"
                    aria-label={t.deleteLabel}
                    title={t.deleteLabel}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add New Jaap Modal */}
      {showAddForm && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs p-0 sm:p-4"
          onClick={() => setShowAddForm(false)}
        >
          <form
            onSubmit={handleSubmitNew}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl border p-5 space-y-4"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold font-serif">{t.addNewJaapModalTitle}</h3>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="w-9 h-9 rounded-full flex items-center justify-center"
                style={{ backgroundColor: 'var(--bg-surface-soft)' }}
                aria-label={t.closeLabel}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                {t.chooseMantraLabel}
              </label>
              <select
                value={selectedMantraId}
                onChange={(e) => setSelectedMantraId(e.target.value)}
                className="w-full px-3.5 py-3 rounded-xl border text-sm font-medium focus:outline-none"
                style={{
                  backgroundColor: 'var(--bg-surface-soft)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              >
                {mantras.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                {t.jaapTargetFieldLabel}
              </label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {PRESET_TARGETS.map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setTargetInput(String(n))}
                    className="px-2.5 py-1 rounded-lg text-xs font-bold tabular-nums border"
                    style={
                      targetInput === String(n)
                        ? {
                            backgroundColor: 'var(--accent-primary)',
                            color: '#ffffff',
                            borderColor: 'var(--accent-primary)',
                          }
                        : {
                            backgroundColor: 'var(--bg-surface-soft)',
                            borderColor: 'var(--border-subtle)',
                            color: 'var(--text-secondary)',
                          }
                    }
                  >
                    {n}
                  </button>
                ))}
              </div>
              <input
                type="number"
                min={1}
                value={targetInput}
                onChange={(e) => setTargetInput(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border text-base font-bold tabular-nums"
                style={{
                  backgroundColor: 'var(--bg-surface-soft)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                {t.alreadyDoneLabel}
              </label>
              <input
                type="number"
                min={0}
                value={completedInput}
                onChange={(e) => setCompletedInput(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border text-base font-bold tabular-nums"
                style={{
                  backgroundColor: 'var(--bg-surface-soft)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>

            <button
              type="submit"
              className="w-full py-3.5 rounded-2xl font-bold text-white min-h-[48px]"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              {t.addAndStartBtn}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
