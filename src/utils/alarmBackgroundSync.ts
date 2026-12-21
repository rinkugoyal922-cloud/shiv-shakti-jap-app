import { getSpiritualToneById } from '../data/alarmTones';
import { CustomAlarmTone, DayOfWeek, JaapReminder } from '../types';
import { formatTime24To12 } from './dateStats';

export interface NextUpcomingAlarmInfo {
  reminder: JaapReminder;
  nextDate: Date;
  timeDisplay: string;
  isSnoozed: boolean;
}

/**
 * Format exact remaining time until the next alarm (e.g. "2 घंटे 20 मिनट बाकी" / "2 hr 20 min left").
 */
export function formatAlarmTimeRemaining(
  targetTimestampMs: number,
  nowMs: number = Date.now(),
  isEn: boolean = false
): string {
  const diffMs = targetTimestampMs - nowMs;
  if (diffMs <= 0) {
    return isEn ? 'Ringing soon' : 'अभी बजने वाला है';
  }

  const totalMinutes = Math.ceil(diffMs / 60000);
  if (totalMinutes < 1) {
    return isEn ? '< 1 min left' : '1 मिनट से कम बाकी';
  }

  const days = Math.floor(totalMinutes / (60 * 24));
  const remAfterDays = totalMinutes % (60 * 24);
  const hours = Math.floor(remAfterDays / 60);
  const minutes = remAfterDays % 60;

  if (isEn) {
    const parts: string[] = [];
    if (days > 0) parts.push(`${days} d`);
    if (hours > 0) parts.push(`${hours} hr`);
    if (minutes > 0 || parts.length === 0) parts.push(`${minutes} min`);
    return `${parts.join(' ')} left`;
  }

  const parts: string[] = [];
  if (days > 0) parts.push(`${days} दिन`);
  if (hours > 0) parts.push(`${hours} ${hours === 1 ? 'घंटा' : 'घंटे'}`);
  if (minutes > 0 || parts.length === 0) parts.push(`${minutes} मिनट`);
  return `${parts.join(' ')} बाकी`;
}

/**
 * Compute the exact next Date when a given alarm will fire (handling snooze, one-time, and weekday schedules).
 */
export function computeNextAlarmFireDate(
  rem: JaapReminder,
  now: Date = new Date()
): { date: Date; isSnoozed: boolean } | null {
  if (rem.snoozedUntil) {
    const snoozeDate = new Date(rem.snoozedUntil);
    if (!Number.isNaN(snoozeDate.getTime()) && snoozeDate.getTime() > now.getTime() - 10000) {
      return { date: snoozeDate, isSnoozed: true };
    }
  }

  if (!rem.enabled) return null;

  const [hStr, mStr] = (rem.time || '').split(':');
  const hour = Number.parseInt(hStr || '', 10);
  const minute = Number.parseInt(mStr || '', 10);
  if (Number.isNaN(hour) || Number.isNaN(minute)) return null;

  const repeatMode =
    rem.repeatMode || (Array.isArray(rem.repeatDays) && rem.repeatDays.length > 0 ? 'days' : 'once');
  const allowedDays: DayOfWeek[] =
    repeatMode === 'days' && Array.isArray(rem.repeatDays) && rem.repeatDays.length > 0
      ? rem.repeatDays
      : [0, 1, 2, 3, 4, 5, 6];

  for (let offsetDays = 0; offsetDays <= 7; offsetDays++) {
    const candidate = new Date(now);
    candidate.setDate(now.getDate() + offsetDays);
    candidate.setHours(hour, minute, 0, 0);

    if (candidate.getTime() <= now.getTime()) {
      continue;
    }

    const candDay = candidate.getDay() as DayOfWeek;
    if (repeatMode === 'once' || allowedDays.includes(candDay)) {
      return { date: candidate, isSnoozed: false };
    }
  }

  return null;
}

/**
 * Find the single soonest upcoming active (or snoozed) alarm across all reminders.
 */
export function getNextUpcomingAlarm(
  reminders: JaapReminder[],
  now: Date = new Date()
): NextUpcomingAlarmInfo | null {
  let best: NextUpcomingAlarmInfo | null = null;

  for (const rem of reminders) {
    const next = computeNextAlarmFireDate(rem, now);
    if (!next) continue;

    if (!best || next.date.getTime() < best.nextDate.getTime()) {
      const hh = String(next.date.getHours()).padStart(2, '0');
      const mm = String(next.date.getMinutes()).padStart(2, '0');
      best = {
        reminder: rem,
        nextDate: next.date,
        timeDisplay: formatTime24To12(`${hh}:${mm}`),
        isSnoozed: next.isSnoozed,
      };
    }
  }

  return best;
}

function resolveToneName(toneId: string | undefined, customTones: CustomAlarmTone[]): string {
  if (toneId && toneId.startsWith('custom-tone-')) {
    const found = customTones.find((c) => c.id === toneId);
    if (found) return found.name;
  }
  return getSpiritualToneById(toneId).name;
}

/**
 * Sync all active alarms to the PWA Service Worker (and register Periodic Sync / TimestampTrigger if available)
 * so notifications fire reliably even when the app is backgrounded or closed.
 */
export async function syncAlarmsToServiceWorker(
  reminders: JaapReminder[],
  customTones: CustomAlarmTone[],
  appName: string
): Promise<void> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

  try {
    const reg = await navigator.serviceWorker.ready;
    const worker = reg.active || navigator.serviceWorker.controller;
    if (!worker) return;

    const now = new Date();
    const enriched = reminders.map((rem) => ({
      ...rem,
      timeDisplay: formatTime24To12(rem.time),
      toneName: resolveToneName(rem.toneId, customTones),
    }));

    const scheduledTriggers = enriched
      .map((rem) => {
        const next = computeNextAlarmFireDate(rem, now);
        if (!next) return null;
        return {
          id: rem.id,
          title: `${appName} — ${rem.label || 'जाप समय अलार्म'}`,
          body: `${rem.timeDisplay} · ${rem.toneName}`,
          vibrate: rem.vibrate !== false,
          timeDisplay: rem.timeDisplay,
          label: rem.label || '',
          toneName: rem.toneName,
          triggerTimestamp: next.date.getTime(),
        };
      })
      .filter(Boolean);

    worker.postMessage({
      type: 'SYNC_ALARMS',
      alarms: enriched,
      scheduledTriggers,
    });

    // Register Periodic Background Sync if supported by installed PWA
    const periodicSync = (
      reg as unknown as {
        periodicSync?: { register: (tag: string, opts: { minInterval: number }) => Promise<void> };
      }
    ).periodicSync;
    if (periodicSync && reminders.some((r) => r.enabled || r.snoozedUntil)) {
      periodicSync.register('shiv-shakti-alarm-check', { minInterval: 60 * 1000 }).catch(() => {});
    }
  } catch {
    // Non-fatal in dev environments without SW
  }
}

/**
 * Ask the active Service Worker to show a persistent, interactive, vibrating system alarm notification.
 */
export async function showServiceWorkerAlarmNotification(payload: {
  id: string;
  title: string;
  body: string;
  vibrate: boolean;
  timeDisplay: string;
  label: string;
  toneName: string;
  isEn: boolean;
}): Promise<boolean> {
  if (
    typeof window === 'undefined' ||
    !('Notification' in window) ||
    window.Notification.permission !== 'granted'
  ) {
    return false;
  }

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.ready;
      const worker = reg.active || navigator.serviceWorker.controller;
      if (worker) {
        worker.postMessage({
          type: 'SHOW_ALARM_NOTIFICATION',
          payload: {
            ...payload,
            snoozeActionLabel: payload.isEn ? 'Snooze' : 'स्नूज़ (फिर याद दिलाएं)',
            dismissActionLabel: payload.isEn ? 'Stop Alarm' : 'बंद करें (Stop)',
          },
        });
        return true;
      }
    }
  } catch {
    // fallback below
  }

  try {
    new window.Notification(payload.title, {
      body: payload.body,
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      tag: `shiv-shakti-alarm-${payload.id}`,
      requireInteraction: true,
    });
    return true;
  } catch {
    return false;
  }
}

/**
 * Dismiss any open system notification for the given alarm ID when user stops or snoozes it.
 */
export async function closeServiceWorkerAlarmNotification(alarmId: string): Promise<void> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  try {
    const reg = await navigator.serviceWorker.ready;
    const worker = reg.active || navigator.serviceWorker.controller;
    if (worker) {
      worker.postMessage({ type: 'CLOSE_ALARM_NOTIFICATION', alarmId });
    }
  } catch {
    // ignore
  }
}
