import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlarmClock,
  BellRing,
  Check,
  Clock,
  Keyboard,
  Music,
  Pencil,
  Play,
  Plus,
  Search,
  Smartphone,
  Square,
  Timer,
  Trash2,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import {
  DEFAULT_ALARM_TONE_ID,
  getSpiritualToneById,
  SPIRITUAL_ALARM_TONES,
} from '../data/alarmTones';
import { useLanguage } from '../i18n/LanguageContext';
import { CustomAlarmTone, DayOfWeek, JaapReminder } from '../types';
import { playAlarmTone, stopAlarmTone, unlockAlarmAudioContext } from '../utils/alarmAudioEngine';
import { saveCustomAlarmFile } from '../utils/alarmAudioStore';
import { formatTime24To12 } from '../utils/dateStats';
import { triggerHaptic } from '../utils/soundEngine';

const WEEKDAYS: { day: DayOfWeek; shortEn: string; shortHi: string }[] = [
  { day: 0, shortEn: 'Sun', shortHi: 'रवि' },
  { day: 1, shortEn: 'Mon', shortHi: 'सोम' },
  { day: 2, shortEn: 'Tue', shortHi: 'मंगल' },
  { day: 3, shortEn: 'Wed', shortHi: 'बुध' },
  { day: 4, shortEn: 'Thu', shortHi: 'गुरु' },
  { day: 5, shortEn: 'Fri', shortHi: 'शुक्र' },
  { day: 6, shortEn: 'Sat', shortHi: 'शनि' },
];

const SNOOZE_OPTIONS = Array.from({ length: 30 }, (_, i) => i + 1);

const LABEL_SUGGESTIONS_HI = [
  'ब्रह्म मुहूर्त जाप',
  'प्रातःकालीन मंत्र जाप',
  'संध्या आरती',
  'रात्रि ध्यान व जाप',
];

const LABEL_SUGGESTIONS_EN = [
  'Brahma Muhurta Jaap',
  'Morning Mantra Jaap',
  'Sandhya Aarti',
  'Night Meditation',
];

export function formatRepeatSummary(reminder: JaapReminder, isEn: boolean): string {
  const mode = reminder.repeatMode || (reminder.repeatDays && reminder.repeatDays.length > 0 ? 'days' : 'once');
  const days = reminder.repeatDays || [];
  if (mode === 'once' || days.length === 0) {
    return isEn ? 'Only once' : 'केवल एक बार';
  }
  if (days.length === 7) {
    return isEn ? 'Every day' : 'प्रतिदिन';
  }
  const sorted = [...days].sort((a, b) => a - b);
  return sorted
    .map((d) => {
      const info = WEEKDAYS.find((w) => w.day === d);
      return info ? (isEn ? info.shortEn : info.shortHi) : '';
    })
    .filter(Boolean)
    .join(', ');
}

function parseTime24(time24: string): { hour12: number; minute: number; period: 'AM' | 'PM' } {
  const [hStr, mStr] = (time24 || '06:00').split(':');
  const h24 = Math.max(0, Math.min(23, Number.parseInt(hStr || '6', 10) || 0));
  const minute = Math.max(0, Math.min(59, Number.parseInt(mStr || '0', 10) || 0));
  const period: 'AM' | 'PM' = h24 >= 12 ? 'PM' : 'AM';
  const hour12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return { hour12, minute, period };
}

function toTime24(hour12: number, minute: number, period: 'AM' | 'PM'): string {
  let h24 = hour12 % 12;
  if (period === 'PM') h24 += 12;
  return `${String(h24).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

interface AlarmModalProps {
  isOpen: boolean;
  reminders: JaapReminder[];
  customTones: CustomAlarmTone[];
  volume: number;
  notificationPermission: NotificationPermission | 'unsupported';
  onRequestNotificationPermission: () => void;
  onSaveAlarm: (alarm: Omit<JaapReminder, 'id'>, editingId?: string) => void;
  onToggleAlarm: (id: string) => void;
  onDeleteAlarm: (id: string) => void;
  onTestAlarm: (alarm: JaapReminder) => void;
  onAddCustomTone: (tone: CustomAlarmTone) => void;
  onDeleteCustomTone: (id: string) => void;
  onClose: () => void;
}

export const AlarmModal: React.FC<AlarmModalProps> = ({
  isOpen,
  reminders,
  customTones,
  volume,
  notificationPermission,
  onRequestNotificationPermission,
  onSaveAlarm,
  onToggleAlarm,
  onDeleteAlarm,
  onTestAlarm,
  onAddCustomTone,
  onDeleteCustomTone,
  onClose,
}) => {
  const { lang } = useLanguage();
  const isEn = lang === 'en';

  const [viewMode, setViewMode] = useState<'editor' | 'list'>('editor');
  const [editingId, setEditingId] = useState<string | undefined>(undefined);

  // (क) Time Picker State (Clock Dial | Keyboard | After Duration)
  const [timeInputMode, setTimeInputMode] = useState<'dial' | 'keyboard' | 'after'>('dial');
  const [dialUnit, setDialUnit] = useState<'hour' | 'minute'>('hour');
  const [hour12, setHour12] = useState<number>(6);
  const [minute, setMinute] = useState<number>(0);
  const [period, setPeriod] = useState<'AM' | 'PM'>('AM');
  const [hourInputText, setHourInputText] = useState('06');
  const [minuteInputText, setMinuteInputText] = useState('00');
  const [afterHours, setAfterHours] = useState<number>(1);
  const [afterMinutes, setAfterMinutes] = useState<number>(0);

  // (ख) Repeat State
  const [repeatMode, setRepeatMode] = useState<'once' | 'days'>('once');
  const [repeatDays, setRepeatDays] = useState<DayOfWeek[]>([]);

  // (ग) Label State
  const [label, setLabel] = useState('');

  // (घ) Vibrate State
  const [vibrate, setVibrate] = useState(true);

  // (ङ) Snooze State (1..30 min)
  const [snoozeMinutes, setSnoozeMinutes] = useState<number>(5);

  // (च) Alarm Sound State
  const [toneId, setToneId] = useState<string>(DEFAULT_ALARM_TONE_ID);
  const [toneSearch, setToneSearch] = useState('');
  const [previewingToneId, setPreviewingToneId] = useState<string | null>(null);
  const [uploadFeedback, setUploadFeedback] = useState<string | null>(null);

  const dialRef = useRef<SVGSVGElement | null>(null);
  const isDraggingDialRef = useRef(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const resetFormForNew = () => {
    const now = new Date();
    const nextMin = new Date(now.getTime() + 5 * 60000);
    const parsed = parseTime24(
      `${String(nextMin.getHours()).padStart(2, '0')}:${String(nextMin.getMinutes()).padStart(2, '0')}`
    );
    setEditingId(undefined);
    setHour12(parsed.hour12);
    setMinute(parsed.minute);
    setPeriod(parsed.period);
    setHourInputText(String(parsed.hour12).padStart(2, '0'));
    setMinuteInputText(String(parsed.minute).padStart(2, '0'));
    setDialUnit('hour');
    setRepeatMode('once');
    setRepeatDays([]);
    setLabel('');
    setVibrate(true);
    setSnoozeMinutes(5);
    setToneId(DEFAULT_ALARM_TONE_ID);
    setUploadFeedback(null);
  };

  const loadAlarmForEdit = (rem: JaapReminder) => {
    const parsed = parseTime24(rem.time);
    setEditingId(rem.id);
    setHour12(parsed.hour12);
    setMinute(parsed.minute);
    setPeriod(parsed.period);
    setHourInputText(String(parsed.hour12).padStart(2, '0'));
    setMinuteInputText(String(parsed.minute).padStart(2, '0'));
    setDialUnit('hour');
    const rMode = rem.repeatMode || (rem.repeatDays && rem.repeatDays.length > 0 ? 'days' : 'once');
    setRepeatMode(rMode);
    setRepeatDays(rem.repeatDays ? [...rem.repeatDays] : []);
    setLabel(rem.label || '');
    setVibrate(rem.vibrate !== false);
    setSnoozeMinutes(
      typeof rem.snoozeMinutes === 'number' && rem.snoozeMinutes >= 1 && rem.snoozeMinutes <= 30
        ? rem.snoozeMinutes
        : 5
    );
    setToneId(rem.toneId || DEFAULT_ALARM_TONE_ID);
    setUploadFeedback(null);
    setViewMode('editor');
  };

  const applyAfterDuration = (hrs: number, mins: number) => {
    const safeH = Math.max(0, Math.min(23, Math.floor(hrs) || 0));
    const safeM = Math.max(0, Math.min(59, Math.floor(mins) || 0));
    const totalMins = Math.max(1, safeH * 60 + safeM);
    const target = new Date(Date.now() + totalMins * 60000);
    const parsed = parseTime24(
      `${String(target.getHours()).padStart(2, '0')}:${String(target.getMinutes()).padStart(2, '0')}`
    );
    setHour12(parsed.hour12);
    setMinute(parsed.minute);
    setPeriod(parsed.period);
    setHourInputText(String(parsed.hour12).padStart(2, '0'));
    setMinuteInputText(String(parsed.minute).padStart(2, '0'));
  };

  useEffect(() => {
    if (isOpen) {
      resetFormForNew();
      setAfterHours(1);
      setAfterMinutes(0);
      setViewMode('editor');
    } else {
      stopAlarmTone();
      setPreviewingToneId(null);
    }
  }, [isOpen]);

  // Keep target clock preview fresh while in "After (Hours : Minutes)" mode
  useEffect(() => {
    if (!isOpen || timeInputMode !== 'after') return;
    applyAfterDuration(afterHours, afterMinutes);
    const id = window.setInterval(() => {
      applyAfterDuration(afterHours, afterMinutes);
    }, 10000);
    return () => window.clearInterval(id);
  }, [isOpen, timeInputMode, afterHours, afterMinutes]);

  useEffect(() => {
    return () => {
      stopAlarmTone();
    };
  }, []);

  const filteredBuiltInTones = useMemo(() => {
    const q = toneSearch.trim().toLowerCase();
    if (!q) return SPIRITUAL_ALARM_TONES;
    return SPIRITUAL_ALARM_TONES.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.categoryHi.toLowerCase().includes(q) ||
        t.categoryEn.toLowerCase().includes(q) ||
        String(t.index) === q
    );
  }, [toneSearch]);

  if (!isOpen) return null;

  // Interactive Analog Clock Dial coordinate calculation
  const updateFromDialPointer = (clientX: number, clientY: number, isRelease = false) => {
    const svg = dialRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    let deg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
    if (deg < 0) deg += 360;

    if (dialUnit === 'hour') {
      const idx = Math.round(deg / 30) % 12;
      const nextH = idx === 0 ? 12 : idx;
      setHour12(nextH);
      setHourInputText(String(nextH).padStart(2, '0'));
      if (isRelease) {
        setDialUnit('minute');
      }
    } else {
      const nextM = Math.round(deg / 6) % 60;
      setMinute(nextM);
      setMinuteInputText(String(nextM).padStart(2, '0'));
    }
  };

  const handleDialPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    isDraggingDialRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromDialPointer(e.clientX, e.clientY, false);
  };

  const handleDialPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!isDraggingDialRef.current) return;
    updateFromDialPointer(e.clientX, e.clientY, false);
  };

  const handleDialPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!isDraggingDialRef.current) return;
    isDraggingDialRef.current = false;
    updateFromDialPointer(e.clientX, e.clientY, true);
  };

  const toggleDay = (day: DayOfWeek) => {
    setRepeatDays((prev) => {
      const exists = prev.includes(day);
      const next = exists ? prev.filter((d) => d !== day) : [...prev, day].sort((a, b) => a - b);
      if (next.length > 0) {
        setRepeatMode('days');
      } else {
        setRepeatMode('once');
      }
      return next;
    });
  };

  const handlePreviewTone = async (id: string) => {
    unlockAlarmAudioContext();
    if (previewingToneId === id) {
      stopAlarmTone();
      setPreviewingToneId(null);
      return;
    }
    setPreviewingToneId(id);
    await playAlarmTone({
      toneId: id,
      mode: 'preview',
      volume: Math.max(0.9, volume),
      onEnded: () => {
        setPreviewingToneId((curr) => (curr === id ? null : curr));
      },
    });
  };

  const handleCustomAudioUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    unlockAlarmAudioContext();
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    // Protect against extraordinarily huge files (>40 MB)
    if (file.size > 40 * 1024 * 1024) {
      setUploadFeedback(
        isEn
          ? 'Audio file is too large (max 40 MB).'
          : 'ऑडियो फाइल बहुत बड़ी है (अधिकतम 40 MB चुनें)।'
      );
      return;
    }

    try {
      const cleanName =
        file.name.replace(/\.[^.]+$/, '').trim() || (isEn ? 'My Phone Audio' : 'फोन से चुनी धुन');
      const newTone: CustomAlarmTone = {
        id: `custom-tone-${Date.now()}`,
        name: cleanName,
        fileSize: file.size,
        createdAt: new Date().toISOString(),
      };
      await saveCustomAlarmFile(newTone, file);
      onAddCustomTone(newTone);
      setToneId(newTone.id);
      setUploadFeedback(
        isEn
          ? `Saved "${cleanName}" permanently & selected ✓`
          : `"${cleanName}" स्थायी रूप से सेव होकर चुन ली गई ✓`
      );
      handlePreviewTone(newTone.id);
    } catch {
      setUploadFeedback(
        isEn
          ? 'Could not save audio file. Please pick another MP3/WAV/M4A file.'
          : 'ऑडियो फाइल सेव नहीं हो सकी। कृपया फोन से दूसरी MP3/WAV/M4A फाइल चुनें।'
      );
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    unlockAlarmAudioContext();
    stopAlarmTone();
    setPreviewingToneId(null);

    let time24: string;
    if (timeInputMode === 'after') {
      const totalMins = Math.max(1, afterHours * 60 + afterMinutes);
      const targetDate = new Date(Date.now() + totalMins * 60000);
      time24 = `${String(targetDate.getHours()).padStart(2, '0')}:${String(
        targetDate.getMinutes()
      ).padStart(2, '0')}`;
    } else {
      const safeHour = Math.max(1, Math.min(12, Number.parseInt(hourInputText, 10) || hour12));
      const safeMin = Math.max(0, Math.min(59, Number.parseInt(minuteInputText, 10) || 0));
      time24 = toTime24(safeHour, safeMin, period);
    }

    const effectiveRepeatMode: 'once' | 'days' =
      repeatMode === 'days' && repeatDays.length > 0 ? 'days' : 'once';

    onSaveAlarm(
      {
        time: time24,
        label: label.trim() || (isEn ? 'Spiritual Jaap Alarm' : 'ब्रह्म मुहूर्त / मंत्र जाप अलार्म'),
        enabled: true,
        repeatMode: effectiveRepeatMode,
        repeatDays: effectiveRepeatMode === 'days' ? repeatDays : [],
        vibrate,
        snoozeMinutes,
        toneId: toneId || DEFAULT_ALARM_TONE_ID,
        snoozedUntil: null,
        lastTriggeredDate: undefined,
        lastTriggeredMinute: undefined,
      },
      editingId
    );
    setViewMode('list');
    setEditingId(undefined);
  };

  const getToneDisplayName = (id?: string) => {
    if (id && id.startsWith('custom-tone-')) {
      const found = customTones.find((c) => c.id === id);
      if (found) return found.name;
    }
    return getSpiritualToneById(id).name;
  };

  const handAngleDeg = dialUnit === 'hour' ? (hour12 % 12) * 30 : minute * 6;
  const handRad = ((handAngleDeg - 90) * Math.PI) / 180;
  const handLength = 74;
  const handX = 112 + handLength * Math.cos(handRad);
  const handY = 112 + handLength * Math.sin(handRad);

  const dialNumbers =
    dialUnit === 'hour'
      ? [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
      : [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-xs p-0 sm:p-4"
      onClick={() => {
        stopAlarmTone();
        onClose();
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-xl max-h-[92vh] flex flex-col rounded-t-3xl sm:rounded-3xl border overflow-hidden shadow-2xl"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-strong)',
          color: 'var(--text-primary)',
        }}
      >
        {/* Top Modal Header */}
        <div
          className="px-4 sm:px-5 py-3.5 border-b flex items-center justify-between gap-2 shrink-0"
          style={{
            backgroundColor: 'var(--accent-banner)',
            color: 'var(--accent-banner-text)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <AlarmClock className="w-5 h-5 shrink-0" />
            <div className="min-w-0">
              <h2 className="font-serif text-base sm:text-lg font-bold leading-tight truncate">
                {isEn ? 'Devotional Jaap Alarm' : 'धार्मिक अलार्म व जाप समय'}
              </h2>
              <p className="text-[11px] opacity-90 truncate">
                {isEn
                  ? '32 Spiritual Mantras & Devotional Tunes'
                  : '32 धार्मिक मंत्र, बांसुरी व मंदिर आरती धुनें'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              stopAlarmTone();
              onClose();
            }}
            className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-transform active:scale-95"
            style={{ backgroundColor: 'rgba(255,255,255,0.2)' }}
            aria-label={isEn ? 'Close' : 'बंद करें'}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 2-Tab Segmented Switch: Set Alarm / Saved Alarms */}
        <div
          className="px-4 py-2.5 border-b shrink-0"
          style={{
            backgroundColor: 'var(--bg-surface-soft)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div
            className="grid grid-cols-2 gap-1.5 p-1 rounded-xl"
            style={{ backgroundColor: 'var(--bg-surface)' }}
          >
            <button
              type="button"
              onClick={() => setViewMode('editor')}
              className="py-2 px-3 rounded-lg text-xs sm:text-sm font-bold transition-colors min-h-[40px] whitespace-nowrap"
              style={
                viewMode === 'editor'
                  ? { backgroundColor: 'var(--accent-primary)', color: '#ffffff' }
                  : { color: 'var(--text-secondary)' }
              }
            >
              {editingId
                ? isEn
                  ? 'Edit Alarm'
                  : 'अलार्म बदलें'
                : isEn
                  ? '+ Set New Alarm'
                  : '+ नया अलार्म सेट करें'}
            </button>
            <button
              type="button"
              onClick={() => {
                stopAlarmTone();
                setPreviewingToneId(null);
                setViewMode('list');
              }}
              className="py-2 px-3 rounded-lg text-xs sm:text-sm font-bold transition-colors min-h-[40px] whitespace-nowrap tabular-nums"
              style={
                viewMode === 'list'
                  ? { backgroundColor: 'var(--accent-primary)', color: '#ffffff' }
                  : { color: 'var(--text-secondary)' }
              }
            >
              {isEn ? `Saved Alarms (${reminders.length})` : `सहेजे गए अलार्म (${reminders.length})`}
            </button>
          </div>
        </div>

        {/* ==================== VIEW 1: SAVED ALARMS LIST ==================== */}
        {viewMode === 'list' && (
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
            {notificationPermission !== 'granted' && notificationPermission !== 'unsupported' && (
              <div
                className="rounded-2xl p-3 border flex items-center justify-between gap-3"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  borderColor: 'var(--accent-primary)',
                }}
              >
                <div className="text-xs leading-snug">
                  <div className="font-bold">
                    {isEn ? 'Enable Alarm Notifications' : 'अलार्म नोटिफिकेशन चालू करें'}
                  </div>
                  <div style={{ color: 'var(--text-secondary)' }}>
                    {isEn
                      ? 'Allow alerts so alarms notify you clearly on time.'
                      : 'समय पर अलार्म सूचना पाने के लिए अनुमति दें।'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onRequestNotificationPermission}
                  className="px-3 py-2 rounded-xl text-xs font-bold text-white shrink-0 min-h-[38px]"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  {isEn ? 'Allow' : 'अनुमति दें'}
                </button>
              </div>
            )}

            {reminders.length === 0 ? (
              <div className="py-10 text-center space-y-3">
                <AlarmClock className="w-10 h-10 mx-auto opacity-60" style={{ color: 'var(--accent-primary)' }} />
                <p className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                  {isEn ? 'No alarms set yet.' : 'अभी कोई अलार्म सेट नहीं किया गया है।'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    resetFormForNew();
                    setViewMode('editor');
                  }}
                  className="px-5 py-2.5 rounded-xl text-sm font-bold text-white min-h-[44px]"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  {isEn ? '+ Create First Alarm' : '+ पहला अलार्म सेट करें'}
                </button>
              </div>
            ) : (
              reminders.map((rem) => (
                <div
                  key={rem.id}
                  className="rounded-2xl border p-3.5 sm:p-4 space-y-2.5"
                  style={{
                    backgroundColor: rem.enabled ? 'var(--accent-soft)' : 'var(--bg-surface-soft)',
                    borderColor: rem.enabled ? 'var(--accent-primary)' : 'var(--border-subtle)',
                  }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xl font-bold font-mono tabular-nums leading-tight">
                        {formatTime24To12(rem.time)}
                      </div>
                      <div className="text-sm font-bold mt-0.5 break-words">{rem.label}</div>
                      <div className="text-xs mt-1 space-y-0.5" style={{ color: 'var(--text-secondary)' }}>
                        <div>
                          {formatRepeatSummary(rem, isEn)} ·{' '}
                          {isEn
                            ? `Snooze ${rem.snoozeMinutes || 5} min`
                            : `फिर से याद: ${rem.snoozeMinutes || 5} मिनट`}
                          {rem.vibrate !== false ? (isEn ? ' · Vibrate' : ' · कंपन चालू') : ''}
                        </div>
                        <div className="truncate font-medium" style={{ color: 'var(--accent-soft-text)' }}>
                          {getToneDisplayName(rem.toneId)}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={rem.enabled}
                      onClick={() => onToggleAlarm(rem.id)}
                      className="relative w-12 h-7 rounded-full transition-colors shrink-0 mt-0.5"
                      style={{
                        backgroundColor: rem.enabled ? 'var(--accent-primary)' : 'var(--border-strong)',
                      }}
                    >
                      <span
                        className={`block w-5.5 h-5.5 rounded-full bg-white shadow transition-transform ${
                          rem.enabled ? 'translate-x-6' : 'translate-x-0.5'
                        }`}
                      />
                    </button>
                  </div>

                  <div
                    className="pt-2 border-t flex flex-wrap items-center justify-end gap-2"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    <button
                      type="button"
                      onClick={() => onTestAlarm(rem)}
                      className="px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1 min-h-[36px]"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-strong)',
                        color: 'var(--accent-soft-text)',
                      }}
                    >
                      <BellRing className="w-3.5 h-3.5" />
                      <span>{isEn ? 'Test Ring' : 'टेस्ट बजाएं'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => loadAlarmForEdit(rem)}
                      className="px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1 min-h-[36px]"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-strong)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>{isEn ? 'Edit' : 'बदलें'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteAlarm(rem.id)}
                      className="px-3 py-1.5 rounded-xl text-xs font-bold text-rose-600 border border-rose-500/30 bg-rose-500/10 flex items-center gap-1 min-h-[36px]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isEn ? 'Delete' : 'हटाएं'}</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* ==================== VIEW 2: COMPLETE ALARM EDITOR ==================== */}
        {viewMode === 'editor' && (
          <form onSubmit={handleSave} className="flex-1 flex flex-col min-h-0">
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
              {/* (क) TIME PICKER: ANALOG CLOCK DIAL + KEYBOARD INPUT */}
              <section
                className="rounded-2xl border p-4 space-y-3.5"
                style={{
                  backgroundColor: 'var(--bg-surface-soft)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs sm:text-sm font-bold flex items-center gap-1.5">
                    <Clock className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
                    <span>{isEn ? 'Select Time' : 'समय चुनें (Time Picker)'}</span>
                  </div>

                  {/* Toggle between Clock Dial, Keyboard Input, and After Duration (Hours:Minutes) */}
                  <div
                    className="flex flex-wrap items-center gap-1 p-0.5 rounded-xl border"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => setTimeInputMode('dial')}
                      className="px-2 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 whitespace-nowrap"
                      style={
                        timeInputMode === 'dial'
                          ? { backgroundColor: 'var(--accent-primary)', color: '#ffffff' }
                          : { color: 'var(--text-secondary)' }
                      }
                    >
                      <Clock className="w-3.5 h-3.5" />
                      <span>{isEn ? 'Clock Dial' : 'घड़ी डायल'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTimeInputMode('keyboard')}
                      className="px-2 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 whitespace-nowrap"
                      style={
                        timeInputMode === 'keyboard'
                          ? { backgroundColor: 'var(--accent-primary)', color: '#ffffff' }
                          : { color: 'var(--text-secondary)' }
                      }
                    >
                      <Keyboard className="w-3.5 h-3.5" />
                      <span>{isEn ? 'Keyboard' : 'कीबोर्ड'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTimeInputMode('after');
                        applyAfterDuration(afterHours, afterMinutes);
                      }}
                      className="px-2 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 whitespace-nowrap"
                      style={
                        timeInputMode === 'after'
                          ? { backgroundColor: 'var(--accent-primary)', color: '#ffffff' }
                          : { color: 'var(--text-secondary)' }
                      }
                    >
                      <Timer className="w-3.5 h-3.5" />
                      <span>{isEn ? 'After (H:M)' : 'कितनी देर बाद'}</span>
                    </button>
                  </div>
                </div>

                {/* Big Digital Time Display + AM/PM Selector */}
                <div className="flex items-center justify-center gap-2 sm:gap-3">
                  <button
                    type="button"
                    onClick={() => setDialUnit('hour')}
                    className="w-20 h-16 rounded-2xl border-2 text-3xl sm:text-4xl font-bold font-mono tabular-nums flex items-center justify-center transition-colors"
                    style={{
                      backgroundColor:
                        timeInputMode === 'dial' && dialUnit === 'hour'
                          ? 'var(--accent-soft)'
                          : 'var(--bg-surface)',
                      borderColor:
                        timeInputMode === 'dial' && dialUnit === 'hour'
                          ? 'var(--accent-primary)'
                          : 'var(--border-strong)',
                      color: 'var(--text-primary)',
                    }}
                    title={isEn ? 'Pick Hour' : 'घंटा चुनें'}
                  >
                    {String(hour12).padStart(2, '0')}
                  </button>

                  <span className="text-3xl font-bold font-mono">:</span>

                  <button
                    type="button"
                    onClick={() => setDialUnit('minute')}
                    className="w-20 h-16 rounded-2xl border-2 text-3xl sm:text-4xl font-bold font-mono tabular-nums flex items-center justify-center transition-colors"
                    style={{
                      backgroundColor:
                        timeInputMode === 'dial' && dialUnit === 'minute'
                          ? 'var(--accent-soft)'
                          : 'var(--bg-surface)',
                      borderColor:
                        timeInputMode === 'dial' && dialUnit === 'minute'
                          ? 'var(--accent-primary)'
                          : 'var(--border-strong)',
                      color: 'var(--text-primary)',
                    }}
                    title={isEn ? 'Pick Minute' : 'मिनट चुनें'}
                  >
                    {String(minute).padStart(2, '0')}
                  </button>

                  <div className="flex flex-col gap-1.5 ml-1">
                    {(['AM', 'PM'] as const).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setPeriod(p)}
                        className="px-3 py-1.5 rounded-xl text-xs font-bold border min-w-[50px] transition-colors"
                        style={
                          period === p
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
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Analog Clock Dial Mode */}
                {timeInputMode === 'dial' ? (
                  <div className="flex flex-col items-center gap-2 pt-1">
                    <div className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                      {dialUnit === 'hour'
                        ? isEn
                          ? 'Tap or drag on dial to select Hour'
                          : 'घंटा चुनने के लिए घड़ी के डायल पर टच करें'
                        : isEn
                          ? 'Tap or drag on dial to select Minute'
                          : 'मिनट चुनने के लिए घड़ी के डायल पर टच करें'}
                    </div>
                    <svg
                      ref={dialRef}
                      viewBox="0 0 224 224"
                      className="w-52 h-52 sm:w-56 sm:h-56 select-none touch-none cursor-pointer"
                      onPointerDown={handleDialPointerDown}
                      onPointerMove={handleDialPointerMove}
                      onPointerUp={handleDialPointerUp}
                      role="application"
                      aria-label={isEn ? 'Clock dial time picker' : 'घड़ी डायल समय चयनकर्ता'}
                    >
                      {/* Dial outer circle */}
                      <circle
                        cx="112"
                        cy="112"
                        r="104"
                        fill="var(--bg-surface)"
                        stroke="var(--border-strong)"
                        strokeWidth="2"
                      />
                      {/* Subtle inner decorative ring */}
                      <circle
                        cx="112"
                        cy="112"
                        r="96"
                        fill="none"
                        stroke="var(--border-subtle)"
                        strokeWidth="1"
                      />

                      {/* Clock Hand */}
                      <line
                        x1="112"
                        y1="112"
                        x2={handX}
                        y2={handY}
                        stroke="var(--accent-primary)"
                        strokeWidth="3"
                        strokeLinecap="round"
                      />
                      {/* Hand Tip Circle */}
                      <circle cx={handX} cy={handY} r="17" fill="var(--accent-primary)" />
                      {/* Center Pin */}
                      <circle cx="112" cy="112" r="5" fill="var(--accent-primary)" />

                      {/* 12 Hour or 5-Minute Numbers */}
                      {dialNumbers.map((num, idx) => {
                        const angle = ((idx * 30 - 90) * Math.PI) / 180;
                        const rx = 112 + 74 * Math.cos(angle);
                        const ry = 112 + 74 * Math.sin(angle);
                        const isSelected =
                          dialUnit === 'hour' ? hour12 === num : minute === num;
                        const displayNum =
                          dialUnit === 'minute' ? String(num).padStart(2, '0') : String(num);
                        return (
                          <text
                            key={num}
                            x={rx}
                            y={ry}
                            textAnchor="middle"
                            dominantBaseline="central"
                            fontSize="13"
                            fontWeight="700"
                            fill={isSelected ? '#ffffff' : 'var(--text-primary)'}
                            style={{ pointerEvents: 'none', fontVariantNumeric: 'tabular-nums' }}
                          >
                            {displayNum}
                          </text>
                        );
                      })}
                    </svg>
                  </div>
                ) : timeInputMode === 'keyboard' ? (
                  /* Keyboard / Numeric Input Mode */
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="block text-[11px] font-bold mb-1" style={{ color: 'var(--text-secondary)' }}>
                        {isEn ? 'Hour (1 - 12)' : 'घंटा (1 से 12)'}
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={12}
                        inputMode="numeric"
                        value={hourInputText}
                        onChange={(e) => {
                          const raw = e.target.value;
                          setHourInputText(raw);
                          const n = Number.parseInt(raw, 10);
                          if (!Number.isNaN(n) && n >= 1 && n <= 12) {
                            setHour12(n);
                          }
                        }}
                        onBlur={() => {
                          const n = Math.max(1, Math.min(12, Number.parseInt(hourInputText, 10) || hour12));
                          setHour12(n);
                          setHourInputText(String(n).padStart(2, '0'));
                        }}
                        className="w-full px-3.5 py-2.5 rounded-xl border text-lg font-mono font-bold text-center tabular-nums"
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          borderColor: 'var(--border-strong)',
                          color: 'var(--text-primary)',
                        }}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold mb-1" style={{ color: 'var(--text-secondary)' }}>
                        {isEn ? 'Minute (00 - 59)' : 'मिनट (00 से 59)'}
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={59}
                        inputMode="numeric"
                        value={minuteInputText}
                        onChange={(e) => {
                          const raw = e.target.value;
                          setMinuteInputText(raw);
                          const n = Number.parseInt(raw, 10);
                          if (!Number.isNaN(n) && n >= 0 && n <= 59) {
                            setMinute(n);
                          }
                        }}
                        onBlur={() => {
                          const n = Math.max(0, Math.min(59, Number.parseInt(minuteInputText, 10) || 0));
                          setMinute(n);
                          setMinuteInputText(String(n).padStart(2, '0'));
                        }}
                        className="w-full px-3.5 py-2.5 rounded-xl border text-lg font-mono font-bold text-center tabular-nums"
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          borderColor: 'var(--border-strong)',
                          color: 'var(--text-primary)',
                        }}
                      />
                    </div>
                  </div>
                ) : (
                  /* After Duration Mode: कितने घंटे और मिनट बाद अलार्म बजे */
                  <div className="space-y-3 pt-1">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold mb-1" style={{ color: 'var(--text-secondary)' }}>
                          {isEn ? 'Hours (0 - 23)' : 'घंटे (0 से 23)'}
                        </label>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              const nextH = Math.max(0, afterHours - 1);
                              const nextM = nextH === 0 && afterMinutes === 0 ? 5 : afterMinutes;
                              setAfterHours(nextH);
                              setAfterMinutes(nextM);
                              applyAfterDuration(nextH, nextM);
                            }}
                            className="w-10 h-11 rounded-xl border font-bold text-lg shrink-0"
                            style={{
                              backgroundColor: 'var(--bg-surface)',
                              borderColor: 'var(--border-strong)',
                              color: 'var(--text-primary)',
                            }}
                            aria-label="Decrease hours"
                          >
                            −
                          </button>
                          <input
                            type="number"
                            min={0}
                            max={23}
                            inputMode="numeric"
                            value={afterHours}
                            onChange={(e) => {
                              const n = Math.max(0, Math.min(23, Number.parseInt(e.target.value, 10) || 0));
                              setAfterHours(n);
                              applyAfterDuration(n, afterMinutes);
                            }}
                            className="w-full px-2 py-2 rounded-xl border text-lg font-mono font-bold text-center tabular-nums"
                            style={{
                              backgroundColor: 'var(--bg-surface)',
                              borderColor: 'var(--border-strong)',
                              color: 'var(--text-primary)',
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const nextH = Math.min(23, afterHours + 1);
                              setAfterHours(nextH);
                              applyAfterDuration(nextH, afterMinutes);
                            }}
                            className="w-10 h-11 rounded-xl border font-bold text-lg shrink-0"
                            style={{
                              backgroundColor: 'var(--bg-surface)',
                              borderColor: 'var(--border-strong)',
                              color: 'var(--text-primary)',
                            }}
                            aria-label="Increase hours"
                          >
                            +
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold mb-1" style={{ color: 'var(--text-secondary)' }}>
                          {isEn ? 'Minutes (0 - 59)' : 'मिनट (0 से 59)'}
                        </label>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              const nextM = Math.max(0, afterMinutes - 5);
                              const safeM = afterHours === 0 && nextM === 0 ? 1 : nextM;
                              setAfterMinutes(safeM);
                              applyAfterDuration(afterHours, safeM);
                            }}
                            className="w-10 h-11 rounded-xl border font-bold text-lg shrink-0"
                            style={{
                              backgroundColor: 'var(--bg-surface)',
                              borderColor: 'var(--border-strong)',
                              color: 'var(--text-primary)',
                            }}
                            aria-label="Decrease minutes"
                          >
                            −
                          </button>
                          <input
                            type="number"
                            min={0}
                            max={59}
                            inputMode="numeric"
                            value={afterMinutes}
                            onChange={(e) => {
                              const n = Math.max(0, Math.min(59, Number.parseInt(e.target.value, 10) || 0));
                              setAfterMinutes(n);
                              applyAfterDuration(afterHours, n);
                            }}
                            className="w-full px-2 py-2 rounded-xl border text-lg font-mono font-bold text-center tabular-nums"
                            style={{
                              backgroundColor: 'var(--bg-surface)',
                              borderColor: 'var(--border-strong)',
                              color: 'var(--text-primary)',
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const nextM = Math.min(59, afterMinutes + 5);
                              setAfterMinutes(nextM);
                              applyAfterDuration(afterHours, nextM);
                            }}
                            className="w-10 h-11 rounded-xl border font-bold text-lg shrink-0"
                            style={{
                              backgroundColor: 'var(--bg-surface)',
                              borderColor: 'var(--border-strong)',
                              color: 'var(--text-primary)',
                            }}
                            aria-label="Increase minutes"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Quick 1-Tap Duration Presets */}
                    <div className="flex flex-wrap gap-1.5 justify-center">
                      {[
                        { h: 0, m: 15, labelHi: '15 मिनट', labelEn: '15 min' },
                        { h: 0, m: 30, labelHi: '30 मिनट', labelEn: '30 min' },
                        { h: 1, m: 0, labelHi: '1 घंटा', labelEn: '1 hr' },
                        { h: 2, m: 0, labelHi: '2 घंटे', labelEn: '2 hr' },
                        { h: 4, m: 0, labelHi: '4 घंटे', labelEn: '4 hr' },
                        { h: 6, m: 0, labelHi: '6 घंटे', labelEn: '6 hr' },
                      ].map((preset) => {
                        const active = afterHours === preset.h && afterMinutes === preset.m;
                        return (
                          <button
                            key={`${preset.h}-${preset.m}`}
                            type="button"
                            onClick={() => {
                              setAfterHours(preset.h);
                              setAfterMinutes(preset.m);
                              applyAfterDuration(preset.h, preset.m);
                            }}
                            className="px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-colors"
                            style={
                              active
                                ? {
                                    backgroundColor: 'var(--accent-primary)',
                                    borderColor: 'var(--accent-primary)',
                                    color: '#ffffff',
                                  }
                                : {
                                    backgroundColor: 'var(--bg-surface)',
                                    borderColor: 'var(--border-subtle)',
                                    color: 'var(--text-secondary)',
                                  }
                            }
                          >
                            {isEn ? preset.labelEn : preset.labelHi}
                          </button>
                        );
                      })}
                    </div>

                    <div
                      className="text-center text-xs font-semibold px-3 py-2 rounded-xl border tabular-nums"
                      style={{
                        backgroundColor: 'var(--accent-soft)',
                        borderColor: 'var(--accent-primary)',
                        color: 'var(--accent-soft-text)',
                      }}
                    >
                      {isEn
                        ? `Alarm will ring at ${String(hour12).padStart(2, '0')}:${String(minute).padStart(2, '0')} ${period} (in ${afterHours > 0 ? `${afterHours} hr ` : ''}${afterMinutes > 0 || afterHours === 0 ? `${Math.max(afterHours === 0 ? 1 : 0, afterMinutes)} min` : ''})`
                        : `यह अलार्म ${String(hour12).padStart(2, '0')}:${String(minute).padStart(2, '0')} ${period} बजे बजेगा (${afterHours > 0 ? `${afterHours} ${afterHours === 1 ? 'घंटा' : 'घंटे'} ` : ''}${afterMinutes > 0 || afterHours === 0 ? `${Math.max(afterHours === 0 ? 1 : 0, afterMinutes)} मिनट ` : ''}बाद)`}
                    </div>
                  </div>
                )}
              </section>

              {/* (ख) REPEAT: ONLY ONCE OR WEEKDAYS CHECKBOXES */}
              <section className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs sm:text-sm font-bold">
                    {isEn ? 'Repeat' : 'दोहराएं (Repeat)'}
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setRepeatMode('once');
                        setRepeatDays([]);
                      }}
                      className="px-2.5 py-1 rounded-lg text-xs font-bold border"
                      style={
                        repeatMode === 'once'
                          ? {
                              backgroundColor: 'var(--accent-primary)',
                              borderColor: 'var(--accent-primary)',
                              color: '#ffffff',
                            }
                          : {
                              backgroundColor: 'var(--bg-surface-soft)',
                              borderColor: 'var(--border-subtle)',
                              color: 'var(--text-secondary)',
                            }
                      }
                    >
                      {isEn ? 'Only once' : 'केवल एक बार (Only once)'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRepeatMode('days');
                        setRepeatDays([0, 1, 2, 3, 4, 5, 6]);
                      }}
                      className="px-2.5 py-1 rounded-lg text-xs font-bold border"
                      style={
                        repeatMode === 'days' && repeatDays.length === 7
                          ? {
                              backgroundColor: 'var(--accent-primary)',
                              borderColor: 'var(--accent-primary)',
                              color: '#ffffff',
                            }
                          : {
                              backgroundColor: 'var(--bg-surface-soft)',
                              borderColor: 'var(--border-subtle)',
                              color: 'var(--text-secondary)',
                            }
                      }
                    >
                      {isEn ? 'Every day' : 'रोज़ाना'}
                    </button>
                  </div>
                </div>

                {/* 7 Weekday Checkboxes (Sun..Sat) */}
                <div className="grid grid-cols-7 gap-1.5">
                  {WEEKDAYS.map((w) => {
                    const checked = repeatMode === 'days' && repeatDays.includes(w.day);
                    return (
                      <label
                        key={w.day}
                        className="flex flex-col items-center justify-center py-2 px-1 rounded-xl border cursor-pointer select-none min-h-[54px] transition-colors"
                        style={
                          checked
                            ? {
                                backgroundColor: 'var(--accent-primary)',
                                borderColor: 'var(--accent-primary)',
                                color: '#ffffff',
                              }
                            : {
                                backgroundColor: 'var(--bg-surface-soft)',
                                borderColor: 'var(--border-subtle)',
                                color: 'var(--text-secondary)',
                              }
                        }
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleDay(w.day)}
                          className="sr-only"
                        />
                        <span className="text-[11px] font-bold leading-tight">{w.shortEn}</span>
                        <span className="text-[10px] opacity-90 leading-tight mt-0.5">{w.shortHi}</span>
                      </label>
                    );
                  })}
                </div>
              </section>

              {/* (ग) ALARM LABEL */}
              <section className="space-y-2">
                <label className="block text-xs sm:text-sm font-bold">
                  {isEn ? 'Alarm Label' : 'अलार्म का नाम (Label)'}
                </label>
                <input
                  type="text"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder={isEn ? 'e.g. Brahma Muhurta Jaap, Sandhya Aarti' : 'जैसे: ब्रह्म मुहूर्त जाप, संध्या आरती'}
                  className="w-full px-3.5 py-2.5 rounded-xl border text-sm font-medium"
                  style={{
                    backgroundColor: 'var(--bg-surface-soft)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                />
                <div className="flex flex-wrap gap-1.5">
                  {(isEn ? LABEL_SUGGESTIONS_EN : LABEL_SUGGESTIONS_HI).map((sug) => (
                    <button
                      key={sug}
                      type="button"
                      onClick={() => setLabel(sug)}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors"
                      style={{
                        backgroundColor: 'var(--bg-surface-soft)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      {sug}
                    </button>
                  ))}
                </div>
              </section>

              {/* (घ) VIBRATE & (ङ) SNOOZE / REMIND ME LATER (1..30 min) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Vibrate Toggle */}
                <div
                  className="rounded-2xl border px-3.5 py-3 flex items-center justify-between gap-3"
                  style={{
                    backgroundColor: 'var(--bg-surface-soft)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Smartphone className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-primary)' }} />
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-bold">
                        {isEn ? 'Vibrate' : 'कंपन (Vibrate)'}
                      </div>
                      <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        {vibrate ? (isEn ? 'On while ringing' : 'अलार्म पर चालू') : (isEn ? 'Off' : 'बंद')}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={vibrate}
                    onClick={() => {
                      const next = !vibrate;
                      setVibrate(next);
                      if (next) triggerHaptic(true, 28);
                    }}
                    className="relative w-12 h-7 rounded-full transition-colors shrink-0"
                    style={{
                      backgroundColor: vibrate ? 'var(--accent-primary)' : 'var(--border-strong)',
                    }}
                  >
                    <span
                      className={`block w-5.5 h-5.5 rounded-full bg-white shadow transition-transform ${
                        vibrate ? 'translate-x-6' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>

                {/* Remind Me Later / Snooze (1 to 30 minutes) */}
                <div
                  className="rounded-2xl border px-3.5 py-2.5 flex items-center justify-between gap-2"
                  style={{
                    backgroundColor: 'var(--bg-surface-soft)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <label htmlFor="alarm-snooze-select" className="text-xs sm:text-sm font-bold leading-tight">
                    {isEn ? 'Remind me later' : 'फिर से याद दिलाएं'}
                    <span className="block text-[10px] font-normal" style={{ color: 'var(--text-muted)' }}>
                      {isEn ? 'Snooze (1–30 min)' : 'स्नूज़ (1 से 30 मिनट)'}
                    </span>
                  </label>
                  <select
                    id="alarm-snooze-select"
                    value={snoozeMinutes}
                    onChange={(e) => setSnoozeMinutes(Number(e.target.value))}
                    className="px-2.5 py-2 rounded-xl border text-xs sm:text-sm font-bold tabular-nums min-h-[40px]"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    {SNOOZE_OPTIONS.map((m) => (
                      <option key={m} value={m}>
                        {isEn ? `${m} min` : `${m} मिनट (${m} min)`}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* (च) RELIGIOUS ALARM SOUNDS: + ADD NEW CUSTOM AUDIO & ALL 32 SPIRITUAL TONES */}
              <section
                className="rounded-2xl border p-3.5 space-y-3"
                style={{
                  backgroundColor: 'var(--bg-surface-soft)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Music className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-primary)' }} />
                    <div>
                      <h3 className="text-xs sm:text-sm font-bold">
                        {isEn ? 'Devotional Alarm Sound (32 Tones)' : 'धार्मिक अलार्म धुन व मंत्र (32 धुनें)'}
                      </h3>
                      <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        {isEn ? 'Tap Play to listen & tap name to select' : 'सुनने के लिए Play दबाएं व चुनने के लिए नाम पर टच करें'}
                      </p>
                    </div>
                  </div>

                  {/* + Add New Custom Audio File Native Picker (opens phone Music/Audio apps directly) */}
                  <label
                    htmlFor="custom-alarm-audio-input"
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-white min-h-[38px] whitespace-nowrap transition-transform active:scale-95 cursor-pointer select-none"
                    style={{ backgroundColor: 'var(--accent-primary)' }}
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{isEn ? '+ Add New (Phone)' : '+ Add New (फोन से)'}</span>
                  </label>
                  <input
                    id="custom-alarm-audio-input"
                    ref={fileInputRef}
                    type="file"
                    accept="audio/*"
                    onChange={handleCustomAudioUpload}
                    className="sr-only"
                  />
                </div>

                {uploadFeedback && (
                  <div
                    className="text-xs font-semibold px-3 py-2 rounded-xl border"
                    style={{
                      backgroundColor: 'var(--accent-soft)',
                      borderColor: 'var(--accent-primary)',
                      color: 'var(--accent-soft-text)',
                    }}
                  >
                    {uploadFeedback}
                  </div>
                )}

                {/* Currently Selected Tone Summary */}
                <div
                  className="px-3 py-2 rounded-xl border flex items-center justify-between gap-2 text-xs"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-strong)',
                  }}
                >
                  <div className="min-w-0">
                    <span className="font-semibold" style={{ color: 'var(--text-muted)' }}>
                      {isEn ? 'Selected Tone: ' : 'चुनी गई धुन: '}
                    </span>
                    <span className="font-bold" style={{ color: 'var(--accent-soft-text)' }}>
                      {getToneDisplayName(toneId)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handlePreviewTone(toneId)}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 shrink-0"
                    style={{
                      backgroundColor: 'var(--accent-soft)',
                      color: 'var(--accent-soft-text)',
                    }}
                  >
                    {previewingToneId === toneId ? (
                      <>
                        <Square className="w-3 h-3 fill-current" />
                        <span>{isEn ? 'Stop' : 'रोकें'}</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>{isEn ? 'Play' : 'सुनें'}</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Quick Search Filter for 32 Tones */}
                <div className="relative">
                  <Search
                    className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    style={{ color: 'var(--text-muted)' }}
                  />
                  <input
                    type="text"
                    value={toneSearch}
                    onChange={(e) => setToneSearch(e.target.value)}
                    placeholder={isEn ? 'Search 32 mantras & tunes...' : '32 मंत्र या धुन खोजें...'}
                    className="w-full pl-9 pr-3 py-2 rounded-xl border text-xs sm:text-sm"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>

                {/* Scrollable Tone List: Custom Uploaded Audio + All 32 Devotional Tones */}
                <div className="max-h-64 overflow-y-auto space-y-1.5 pr-1">
                  {/* User Uploaded Custom Tones */}
                  {customTones.map((ct) => {
                    const selected = toneId === ct.id;
                    const playing = previewingToneId === ct.id;
                    return (
                      <div
                        key={ct.id}
                        className="rounded-xl border px-3 py-2 flex items-center justify-between gap-2"
                        style={{
                          backgroundColor: selected ? 'var(--accent-soft)' : 'var(--bg-surface)',
                          borderColor: selected ? 'var(--accent-primary)' : 'var(--border-subtle)',
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => setToneId(ct.id)}
                          className="flex-1 min-w-0 text-left flex items-center gap-2"
                        >
                          <span
                            className="w-5 h-5 rounded-full border flex items-center justify-center shrink-0"
                            style={{
                              backgroundColor: selected ? 'var(--accent-primary)' : 'transparent',
                              borderColor: selected ? 'var(--accent-primary)' : 'var(--border-strong)',
                              color: '#ffffff',
                            }}
                          >
                            {selected && <Check className="w-3 h-3 stroke-[3]" />}
                          </span>
                          <div className="min-w-0">
                            <div className="text-xs sm:text-sm font-bold truncate">{ct.name}</div>
                            <div className="text-[10px]" style={{ color: 'var(--accent-soft-text)' }}>
                              {isEn ? 'My Phone Audio' : 'फोन से जोड़ी गई ऑडियो फाइल'}
                            </div>
                          </div>
                        </button>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handlePreviewTone(ct.id)}
                            className="w-9 h-9 rounded-lg flex items-center justify-center border"
                            style={{
                              backgroundColor: playing ? 'var(--accent-primary)' : 'var(--bg-surface-soft)',
                              borderColor: playing ? 'var(--accent-primary)' : 'var(--border-subtle)',
                              color: playing ? '#ffffff' : 'var(--accent-primary)',
                            }}
                            aria-label={playing ? 'Stop preview' : 'Play preview'}
                          >
                            {playing ? <Square className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (playing) {
                                stopAlarmTone();
                                setPreviewingToneId(null);
                              }
                              if (toneId === ct.id) setToneId(DEFAULT_ALARM_TONE_ID);
                              onDeleteCustomTone(ct.id);
                            }}
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-rose-500 hover:bg-rose-500/10"
                            aria-label={isEn ? 'Delete custom audio' : 'कस्टम ऑडियो हटाएं'}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  {/* All 32 Built-In Devotional Mantras & Tunes */}
                  {filteredBuiltInTones.map((tone) => {
                    const selected = toneId === tone.id;
                    const playing = previewingToneId === tone.id;
                    return (
                      <div
                        key={tone.id}
                        className="rounded-xl border px-3 py-2 flex items-center justify-between gap-2 transition-colors"
                        style={{
                          backgroundColor: selected ? 'var(--accent-soft)' : 'var(--bg-surface)',
                          borderColor: selected ? 'var(--accent-primary)' : 'var(--border-subtle)',
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => setToneId(tone.id)}
                          className="flex-1 min-w-0 text-left flex items-center gap-2.5"
                        >
                          <span
                            className="w-5 h-5 rounded-full border flex items-center justify-center shrink-0"
                            style={{
                              backgroundColor: selected ? 'var(--accent-primary)' : 'transparent',
                              borderColor: selected ? 'var(--accent-primary)' : 'var(--border-strong)',
                              color: '#ffffff',
                            }}
                          >
                            {selected && <Check className="w-3 h-3 stroke-[3]" />}
                          </span>
                          <div className="min-w-0">
                            <div className="text-xs sm:text-[13px] font-bold leading-snug break-words">
                              <span className="font-mono tabular-nums mr-1 opacity-75">
                                {tone.index}.
                              </span>
                              {tone.name}
                            </div>
                            <div className="text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
                              {isEn ? tone.categoryEn : tone.categoryHi}
                            </div>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => handlePreviewTone(tone.id)}
                          className="w-9 h-9 rounded-lg flex items-center justify-center border shrink-0 transition-transform active:scale-95"
                          style={{
                            backgroundColor: playing ? 'var(--accent-primary)' : 'var(--bg-surface-soft)',
                            borderColor: playing ? 'var(--accent-primary)' : 'var(--border-subtle)',
                            color: playing ? '#ffffff' : 'var(--accent-primary)',
                          }}
                          aria-label={playing ? 'Stop preview' : `Preview ${tone.name}`}
                          title={playing ? (isEn ? 'Stop' : 'रोकें') : (isEn ? 'Listen' : 'सुनें')}
                        >
                          {playing ? (
                            <Square className="w-3.5 h-3.5 fill-current" />
                          ) : (
                            <Play className="w-3.5 h-3.5 fill-current" />
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>

            {/* Sticky Bottom Action Bar */}
            <div
              className="px-4 sm:px-5 py-3 border-t flex items-center gap-2.5 shrink-0"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <button
                type="button"
                onClick={() => {
                  stopAlarmTone();
                  setPreviewingToneId(null);
                  onClose();
                }}
                className="flex-1 py-3 rounded-2xl text-sm font-bold border min-h-[48px]"
                style={{
                  backgroundColor: 'var(--bg-surface-soft)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-secondary)',
                }}
              >
                {isEn ? 'Cancel' : 'रद्द करें'}
              </button>
              <button
                type="submit"
                className="flex-[1.5] py-3 rounded-2xl text-sm font-bold text-white min-h-[48px] flex items-center justify-center gap-1.5 shadow-md transition-transform active:scale-[0.98]"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                <Plus className="w-4 h-4" />
                <span>
                  {editingId
                    ? isEn
                      ? 'Update Alarm'
                      : 'अलार्म अपडेट करें'
                    : isEn
                      ? 'Save Alarm'
                      : 'अलार्म सेव करें'}
                </span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

interface AlarmRingingOverlayProps {
  alarm: {
    id: string;
    label: string;
    timeDisplay: string;
    toneName: string;
    snoozeMinutes: number;
  } | null;
  onSnooze: () => void;
  onDismiss: () => void;
}

export const AlarmRingingOverlay: React.FC<AlarmRingingOverlayProps> = ({
  alarm,
  onSnooze,
  onDismiss,
}) => {
  const { lang } = useLanguage();
  const isEn = lang === 'en';

  if (!alarm) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div
        role="alertdialog"
        aria-modal="true"
        className="w-full max-w-md rounded-3xl border-2 p-6 text-center space-y-5 shadow-2xl"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--accent-primary)',
          color: 'var(--text-primary)',
        }}
      >
        <div
          className="w-18 h-18 mx-auto rounded-full flex items-center justify-center text-white shadow-lg"
          style={{ backgroundColor: 'var(--accent-primary)' }}
        >
          <BellRing className="w-9 h-9 animate-bounce" />
        </div>

        <div className="space-y-1">
          <div className="text-xs font-bold" style={{ color: 'var(--accent-soft-text)' }}>
            {isEn ? 'Shiv Shakti Jap — Spiritual Alarm' : 'शिव शक्ति जप — जाप समय अलार्म'}
          </div>
          <div className="text-4xl font-bold font-mono tabular-nums tracking-tight">
            {alarm.timeDisplay}
          </div>
          <h3 className="font-serif text-xl font-bold pt-1">{alarm.label}</h3>
          <p className="text-xs font-medium pt-0.5" style={{ color: 'var(--text-muted)' }}>
            {alarm.toneName}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2.5 pt-2">
          <button
            type="button"
            onClick={onSnooze}
            className="w-full py-3.5 px-4 rounded-2xl border font-bold text-sm min-h-[50px] transition-transform active:scale-[0.98]"
            style={{
              backgroundColor: 'var(--accent-soft)',
              borderColor: 'var(--accent-primary)',
              color: 'var(--accent-soft-text)',
            }}
          >
            {isEn
              ? `Remind me later (${alarm.snoozeMinutes} min)`
              : `फिर से याद दिलाएं (${alarm.snoozeMinutes} मिनट बाद)`}
          </button>

          <button
            type="button"
            onClick={onDismiss}
            className="w-full py-3.5 px-4 rounded-2xl font-bold text-sm text-white min-h-[52px] shadow-md transition-transform active:scale-[0.98]"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          >
            {isEn ? 'Stop Alarm' : 'अलार्म बंद करें'}
          </button>
        </div>
      </div>
    </div>
  );
};
