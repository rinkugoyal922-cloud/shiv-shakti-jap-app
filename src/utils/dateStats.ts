import { DailyActivity } from '../types';

export function getLocalDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatHindiDateTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const monthsHi = [
    'जनवरी',
    'फरवरी',
    'मार्च',
    'अप्रैल',
    'मई',
    'जून',
    'जुलाई',
    'अगस्त',
    'सितंबर',
    'अक्टूबर',
    'नवंबर',
    'दिसंबर',
  ];
  const day = date.getDate();
  const month = monthsHi[date.getMonth()];
  const year = date.getFullYear();
  const hours = String(date.getHours()).padStart(2, '0');
  const mins = String(date.getMinutes()).padStart(2, '0');
  return `${day} ${month} ${year} · ${hours}:${mins}`;
}

export function formatHindiFullDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map((n) => Number.parseInt(n, 10));
  if (!y || !m || !d) return dateKey;
  const monthsHi = [
    'जनवरी',
    'फरवरी',
    'मार्च',
    'अप्रैल',
    'मई',
    'जून',
    'जुलाई',
    'अगस्त',
    'सितंबर',
    'अक्टूबर',
    'नवंबर',
    'दिसंबर',
  ];
  return `${d} ${monthsHi[m - 1] || ''} ${y}`;
}

export function formatHindiDuration(totalSeconds: number): string {
  const sec = Math.max(0, Math.round(totalSeconds));
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const remSec = sec % 60;
  if (hrs > 0) {
    return `${hrs} घंटे ${mins} मिनट ${remSec} सेकंड`;
  }
  if (mins > 0) {
    return `${mins} मिनट ${remSec} सेकंड`;
  }
  return `${remSec} सेकंड`;
}

export function formatTimerMMSS(totalSeconds: number): string {
  const sec = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(sec / 60);
  const remSec = sec % 60;
  return `${String(mins).padStart(2, '0')}:${String(remSec).padStart(2, '0')}`;
}

export function formatTime24To12(time24: string): string {
  const [hRaw, mRaw] = time24.split(':');
  const h = Number.parseInt(hRaw || '0', 10);
  const m = Number.parseInt(mRaw || '0', 10);
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${period}`;
}

export function formatIsoTime12(isoString?: string): string {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  const h24 = date.getHours();
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  const m = String(date.getMinutes()).padStart(2, '0');
  const s = String(date.getSeconds()).padStart(2, '0');
  return `${String(h12).padStart(2, '0')}:${m}:${s} ${period}`;
}

export function formatIsoDateReadable(isoString?: string, isEn = false): string {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  if (isEn) {
    const monthsEn = [
      'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
      'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
    ];
    return `${date.getDate()} ${monthsEn[date.getMonth()]} ${date.getFullYear()}`;
  }
  const key = getLocalDateKey(date);
  return formatHindiFullDate(key);
}

export function computeStreaks(dailyActivity: Record<string, DailyActivity>): {
  currentStreak: number;
  bestStreak: number;
  streakMultiplier: number;
} {
  const activeDates = Object.keys(dailyActivity)
    .filter((k) => (dailyActivity[k]?.jaap || 0) > 0)
    .sort();

  if (activeDates.length === 0) {
    return { currentStreak: 0, bestStreak: 0, streakMultiplier: 1.0 };
  }

  // Calculate best streak across all sorted active dates
  let bestStreak = 1;
  let run = 1;
  for (let i = 1; i < activeDates.length; i++) {
    const prev = new Date(`${activeDates[i - 1]}T00:00:00`);
    const curr = new Date(`${activeDates[i]}T00:00:00`);
    const diffDays = Math.round((curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays === 1) {
      run += 1;
      if (run > bestStreak) bestStreak = run;
    } else if (diffDays > 1) {
      run = 1;
    }
  }

  // Calculate current streak ending today or yesterday
  const today = new Date();
  const todayKey = getLocalDateKey(today);
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = getLocalDateKey(yesterday);

  let currentStreak = 0;
  let cursor: Date | null = null;
  if ((dailyActivity[todayKey]?.jaap || 0) > 0) {
    cursor = new Date(today);
  } else if ((dailyActivity[yesterdayKey]?.jaap || 0) > 0) {
    cursor = new Date(yesterday);
  }

  while (cursor) {
    const key = getLocalDateKey(cursor);
    if ((dailyActivity[key]?.jaap || 0) > 0) {
      currentStreak += 1;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }

  // Multiplier grows gently from 1.00x up to 2.00x with consistent practice
  const streakMultiplier = Number(Math.min(2.0, 1 + Math.max(0, currentStreak - 1) * 0.05).toFixed(2));

  return { currentStreak, bestStreak: Math.max(bestStreak, currentStreak), streakMultiplier };
}

export interface WeekDayStatus {
  labelHi: string;
  labelEn: string;
  dateKey: string;
  dayNumber: number;
  jaap: number;
  status: 'done' | 'today-pending' | 'missed' | 'upcoming';
}

export function getCurrentWeekStatus(dailyActivity: Record<string, DailyActivity>): WeekDayStatus[] {
  const today = new Date();
  const todayKey = getLocalDateKey(today);
  // Monday-based week (0 = Mon ... 6 = Sun)
  const jsDay = today.getDay();
  const offsetToMonday = jsDay === 0 ? -6 : 1 - jsDay;
  const monday = new Date(today);
  monday.setDate(today.getDate() + offsetToMonday);

  const labelsHi = ['सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि', 'रवि'];
  const labelsEn = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  const result: WeekDayStatus[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const key = getLocalDateKey(d);
    const jaap = dailyActivity[key]?.jaap || 0;

    let status: WeekDayStatus['status'];
    if (jaap > 0) {
      status = 'done';
    } else if (key === todayKey) {
      status = 'today-pending';
    } else if (key < todayKey) {
      status = 'missed';
    } else {
      status = 'upcoming';
    }

    result.push({
      labelHi: labelsHi[i],
      labelEn: labelsEn[i],
      dateKey: key,
      dayNumber: d.getDate(),
      jaap,
      status,
    });
  }
  return result;
}

export function getAggregatedProgress(dailyActivity: Record<string, DailyActivity>): {
  today: DailyActivity;
  week: DailyActivity;
  month: DailyActivity;
} {
  const today = new Date();
  const todayKey = getLocalDateKey(today);
  const currentMonthPrefix = todayKey.slice(0, 7); // YYYY-MM

  const weekDays = new Set(getCurrentWeekStatus(dailyActivity).map((w) => w.dateKey));

  const todayStats: DailyActivity = dailyActivity[todayKey] || { jaap: 0, malas: 0, merit: 0 };
  const weekStats: DailyActivity = { jaap: 0, malas: 0, merit: 0 };
  const monthStats: DailyActivity = { jaap: 0, malas: 0, merit: 0 };

  Object.entries(dailyActivity).forEach(([key, val]) => {
    if (weekDays.has(key)) {
      weekStats.jaap += val.jaap;
      weekStats.malas += val.malas;
      weekStats.merit += val.merit;
    }
    if (key.startsWith(currentMonthPrefix)) {
      monthStats.jaap += val.jaap;
      monthStats.malas += val.malas;
      monthStats.merit += val.merit;
    }
  });

  return { today: todayStats, week: weekStats, month: monthStats };
}

export interface MantraPeriodStats {
  today: number;
  week: number;
  month: number;
  year: number;
  total: number;
}

export function getMantraPeriodStats(
  dateMap: Record<string, number> | undefined
): MantraPeriodStats {
  if (!dateMap) {
    return { today: 0, week: 0, month: 0, year: 0, total: 0 };
  }

  const now = new Date();
  const todayKey = getLocalDateKey(now);
  const currentMonthPrefix = todayKey.slice(0, 7); // YYYY-MM
  const currentYearPrefix = todayKey.slice(0, 4); // YYYY

  // Monday-based current week keys
  const jsDay = now.getDay();
  const offsetToMonday = jsDay === 0 ? -6 : 1 - jsDay;
  const monday = new Date(now);
  monday.setDate(now.getDate() + offsetToMonday);
  const weekKeys = new Set<string>();
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    weekKeys.add(getLocalDateKey(d));
  }

  let today = 0;
  let week = 0;
  let month = 0;
  let year = 0;
  let total = 0;

  Object.entries(dateMap).forEach(([dateKey, count]) => {
    const safeCount = Number(count) || 0;
    if (safeCount <= 0) return;
    total += safeCount;
    if (dateKey === todayKey) today += safeCount;
    if (weekKeys.has(dateKey)) week += safeCount;
    if (dateKey.startsWith(currentMonthPrefix)) month += safeCount;
    if (dateKey.startsWith(currentYearPrefix)) year += safeCount;
  });

  return { today, week, month, year, total };
}

export function formatMeritCompact(value: number): string {
  if (value >= 100000) return `${(value / 1000).toFixed(0)}K`;
  if (value >= 1000) return `${(value / 1000).toFixed(1)}K`;
  return String(value);
}
