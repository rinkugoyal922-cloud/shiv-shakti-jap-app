/* eslint-disable no-restricted-globals */
/**
 * Shiv Shakti Jap — Background Alarm & Notification Service Worker Module
 * Loaded automatically by the PWA Service Worker via Workbox importScripts.
 */

const ALARM_SW_DB = 'shiv_shakti_jap_sw_alarms_v1';
const ALARM_SW_STORE = 'alarms_state';

let cachedSwAlarms = [];
let swCheckTimer = null;

function openSwAlarmDb() {
  return new Promise((resolve) => {
    try {
      const req = self.indexedDB.open(ALARM_SW_DB, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(ALARM_SW_STORE)) {
          db.createObjectStore(ALARM_SW_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function saveSwAlarms(alarms) {
  cachedSwAlarms = Array.isArray(alarms) ? alarms : [];
  const db = await openSwAlarmDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(ALARM_SW_STORE, 'readwrite');
      tx.objectStore(ALARM_SW_STORE).put(cachedSwAlarms, 'list');
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function loadSwAlarms() {
  if (cachedSwAlarms.length > 0) return cachedSwAlarms;
  const db = await openSwAlarmDb();
  if (!db) return [];
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(ALARM_SW_STORE, 'readonly');
      const req = tx.objectStore(ALARM_SW_STORE).get('list');
      req.onsuccess = () => {
        cachedSwAlarms = Array.isArray(req.result) ? req.result : [];
        resolve(cachedSwAlarms);
      };
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}

function getLocalDateStr(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

async function showDevotionalAlarmNotification(payload) {
  if (!self.registration || !self.registration.showNotification) return;
  const alarmId = payload.id || `alarm-${Date.now()}`;
  const title = payload.title || 'शिव शक्ति जप — धार्मिक अलार्म';
  const body = payload.body || 'जाप का समय हो गया है।';
  const vibrate = payload.vibrate !== false ? [500, 150, 500, 150, 700, 200, 500] : undefined;

  const options = {
    body,
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    tag: `shiv-shakti-alarm-${alarmId}`,
    renotify: true,
    requireInteraction: true,
    silent: false,
    vibrate,
    data: {
      alarmId,
      timeDisplay: payload.timeDisplay || '',
      label: payload.label || '',
      toneName: payload.toneName || '',
    },
    actions: [
      { action: 'snooze', title: payload.snoozeActionLabel || 'स्नूज़ (Snooze)' },
      { action: 'dismiss', title: payload.dismissActionLabel || 'बंद करें (Stop)' },
    ],
  };

  // Use Notification Triggers API if available on the device browser for closed-app wakeups
  if (
    typeof payload.triggerTimestamp === 'number' &&
    payload.triggerTimestamp > Date.now() + 2000 &&
    'TimestampTrigger' in self
  ) {
    try {
      options.showTrigger = new self.TimestampTrigger(payload.triggerTimestamp);
    } catch {
      // Ignore if unsupported
    }
  }

  try {
    await self.registration.showNotification(title, options);
  } catch {
    // Fallback without actions/triggers if browser restricts options
    try {
      await self.registration.showNotification(title, {
        body,
        icon: '/pwa-192x192.png',
        tag: `shiv-shakti-alarm-${alarmId}`,
        renotify: true,
        requireInteraction: true,
      });
    } catch {
      // ignore
    }
  }
}

async function checkSwDueAlarms() {
  const list = await loadSwAlarms();
  if (!list.length) return;

  const now = new Date();
  const nowMs = now.getTime();
  const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const todayKey = getLocalDateStr(now);
  const todayDay = now.getDay();

  let changed = false;

  for (const rem of list) {
    let isDue = false;
    let fromSnooze = false;

    if (rem.snoozedUntil) {
      const snoozeMs = new Date(rem.snoozedUntil).getTime();
      if (!Number.isNaN(snoozeMs) && nowMs >= snoozeMs && nowMs - snoozeMs < 180000) {
        isDue = true;
        fromSnooze = true;
      }
    }

    if (!isDue && rem.enabled && rem.time === hhmm) {
      const alreadyFired =
        rem.lastTriggeredDate === todayKey && rem.lastTriggeredMinute === hhmm;
      if (!alreadyFired) {
        const repeatMode =
          rem.repeatMode || (Array.isArray(rem.repeatDays) && rem.repeatDays.length > 0 ? 'days' : 'once');
        const dayOk =
          repeatMode !== 'days' ||
          !Array.isArray(rem.repeatDays) ||
          rem.repeatDays.length === 0 ||
          rem.repeatDays.includes(todayDay);
        if (dayOk) {
          isDue = true;
        }
      }
    }

    if (isDue) {
      rem.snoozedUntil = null;
      if (!fromSnooze) {
        rem.lastTriggeredDate = todayKey;
        rem.lastTriggeredMinute = hhmm;
        if (rem.repeatMode === 'once') {
          rem.enabled = false;
        }
      }
      changed = true;

      // Notify all open app windows first so audio loops at 100% loudness
      const windowClients = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      });

      let anyVisible = false;
      for (const client of windowClients) {
        if (client.visibilityState === 'visible') {
          anyVisible = true;
        }
        client.postMessage({
          type: 'SW_ALARM_DUE',
          alarmId: rem.id,
        });
      }

      // Always show high-priority system notification when app is backgrounded/closed
      if (!anyVisible || windowClients.length === 0) {
        await showDevotionalAlarmNotification({
          id: rem.id,
          title: `शिव शक्ति जप — ${rem.label || 'जाप समय अलार्म'}`,
          body: `${rem.timeDisplay || rem.time} · ${rem.toneName || 'धार्मिक अलार्म'}`,
          vibrate: rem.vibrate !== false,
          timeDisplay: rem.timeDisplay || rem.time,
          label: rem.label || '',
          toneName: rem.toneName || '',
        });
      }
    }
  }

  if (changed) {
    await saveSwAlarms(list);
  }
}

function ensureSwAlarmTicker() {
  if (swCheckTimer !== null) return;
  swCheckTimer = self.setInterval(() => {
    checkSwDueAlarms().catch(() => {});
  }, 15000);
}

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      await loadSwAlarms();
      ensureSwAlarmTicker();
    })()
  );
});

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || typeof data !== 'object') return;

  if (data.type === 'SYNC_ALARMS') {
    event.waitUntil(
      (async () => {
        await saveSwAlarms(data.alarms || []);
        ensureSwAlarmTicker();

        // Schedule TimestampTrigger notifications if browser supports Notification Triggers
        if ('TimestampTrigger' in self && Array.isArray(data.scheduledTriggers)) {
          for (const trig of data.scheduledTriggers) {
            await showDevotionalAlarmNotification(trig);
          }
        }
      })()
    );
  } else if (data.type === 'SHOW_ALARM_NOTIFICATION' && data.payload) {
    event.waitUntil(showDevotionalAlarmNotification(data.payload));
  } else if (data.type === 'CLOSE_ALARM_NOTIFICATION' && data.alarmId) {
    event.waitUntil(
      (async () => {
        try {
          const notes = await self.registration.getNotifications({
            tag: `shiv-shakti-alarm-${data.alarmId}`,
          });
          notes.forEach((n) => n.close());
        } catch {
          // ignore
        }
      })()
    );
  } else if (data.type === 'CHECK_DUE_ALARMS') {
    event.waitUntil(checkSwDueAlarms());
  }
});

self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'shiv-shakti-alarm-check') {
    event.waitUntil(checkSwDueAlarms());
  }
});

self.addEventListener('notificationclick', (event) => {
  const notification = event.notification;
  const action = event.action || 'open';
  const alarmId = notification?.data?.alarmId || '';
  notification.close();

  event.waitUntil(
    (async () => {
      const allClients = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      });

      const msgType =
        action === 'snooze'
          ? 'ALARM_ACTION_SNOOZE'
          : action === 'dismiss'
            ? 'ALARM_ACTION_DISMISS'
            : 'ALARM_OPEN_RING';

      if (allClients.length > 0) {
        const target = allClients[0];
        if (action !== 'dismiss' && 'focus' in target) {
          await target.focus();
        }
        for (const client of allClients) {
          client.postMessage({ type: msgType, alarmId });
        }
        return;
      }

      if (action !== 'dismiss' && self.clients.openWindow) {
        const query = alarmId
          ? `/?ringAlarmId=${encodeURIComponent(alarmId)}&alarmAction=${encodeURIComponent(action)}`
          : '/';
        await self.clients.openWindow(query);
      }
    })()
  );
});
