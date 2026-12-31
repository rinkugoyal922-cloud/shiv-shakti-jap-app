import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BarChart3, BellRing, Home, Languages, Menu, Share2, X } from 'lucide-react';
import { AdMobBannerSlot } from './components/AdMobBannerSlot';
import { AlarmModal, AlarmRingingOverlay } from './components/AlarmModal';
import { MandalaBackground, MeritCoinIcon } from './components/BrandMark';
import { CelebrationModal } from './components/CelebrationModal';
import { HistoryScreen } from './components/HistoryScreen';
import { HomeScreen } from './components/HomeScreen';
import { InfoDialogs } from './components/InfoDialogs';
import { LeaderboardStatsScreen } from './components/LeaderboardStatsScreen';
import { LegalInfoPage } from './components/LegalInfoPage';
import { MalaCountModal } from './components/MalaCountModal';
import { MalaSelectorModal } from './components/MalaSelectorModal';
import { MantraModal } from './components/MantraModal';
import { OfflineIndicator, PWAInstallButton } from './components/PWAControls';
import { SettingsScreen } from './components/SettingsScreen';
import { ShareModal } from './components/ShareModal';
import { DrawerDialogType, SideDrawer } from './components/SideDrawer';
import { TargetModal } from './components/TargetModal';
import { WelcomeModal } from './components/WelcomeModal';
import { DEFAULT_ALARM_TONE_ID, getSpiritualToneById } from './data/alarmTones';
import {
  createInitialState,
  DEFAULT_MANTRAS,
  DEFAULT_REMINDERS,
  DEFAULT_USER_CITY,
  DEFAULT_USER_NAME,
  isValidMalaType,
  STORAGE_KEY,
} from './data/defaults';
import {
  getLanguageOption,
  getTranslations,
  LanguageProvider,
  LanguageSelectorModal,
} from './i18n/LanguageContext';
import {
  ActiveTab,
  AppLanguage,
  AppSettings,
  AppState,
  ChantMode,
  CustomAlarmTone,
  DayOfWeek,
  JaapHistoryItem,
  JaapReminder,
  MalaType,
  Mantra,
  UserProfile,
} from './types';
import {
  playAlarmTone,
  setBackgroundAlarmKeepAlive,
  stopAlarmTone,
  unlockAlarmAudioContext,
} from './utils/alarmAudioEngine';
import { deleteCustomAlarmAudio, getAllCustomAlarmToneMeta } from './utils/alarmAudioStore';
import {
  closeServiceWorkerAlarmNotification,
  getNextUpcomingAlarm,
  showServiceWorkerAlarmNotification,
  syncAlarmsToServiceWorker,
} from './utils/alarmBackgroundSync';
import { computeStreaks, formatTime24To12, getLocalDateKey } from './utils/dateStats';
import {
  playSoftOmTone,
  playSoftUndoTap,
  playTempleBell,
  triggerHaptic,
  unlockAudioContext,
} from './utils/soundEngine';
import {
  ActiveSpeechHandle,
  formatHindiMalaAnnouncement,
  isSpeechSynthesisSupported,
  isVoiceRecognitionSupported,
  MicChantStage,
  speakMalaCompletionVoice,
  speakSingleMantra,
  startVoiceRecognitionSession,
  VoiceChantController,
  warmUpSpeechSynthesis,
} from './utils/speechEngine';
import { setScreenWakeLock } from './utils/wakeLock';

const VALID_LANGUAGES: AppLanguage[] = ['hi', 'en', 'gu', 'mr', 'pa', 'bn', 'ta', 'te', 'kn'];

function migrateProfile(rawProfile?: Partial<UserProfile>): UserProfile {
  const rawName = (rawProfile?.name || '').trim();
  const rawCity = (rawProfile?.city || '').trim();
  const lowerName = rawName.toLowerCase();
  const lowerCity = rawCity.toLowerCase();

  // Upgrade legacy default 'योगेश (दिल्ली)' / 'Yogesh (Delhi)' or blank profile to 'योगेश कुमार गोयल (नई दिल्ली)'
  const isLegacyYogesh =
    rawName === 'योगेश' ||
    lowerName === 'yogesh' ||
    rawName === 'योगेश गोयल' ||
    lowerName === 'yogesh goyal';

  const isLegacyDelhi =
    rawCity === '' ||
    rawCity === 'दिल्ली' ||
    lowerCity === 'delhi' ||
    rawCity === 'भारत';

  if (!rawName || isLegacyYogesh) {
    return {
      name: DEFAULT_USER_NAME,
      city: isLegacyDelhi ? DEFAULT_USER_CITY : rawCity,
      onboarded: true,
    };
  }

  return {
    name: rawName,
    city: rawCity || DEFAULT_USER_CITY,
    onboarded: rawProfile?.onboarded ?? true,
  };
}

function loadSavedState(): AppState {
  const initial = createInitialState();
  if (typeof window === 'undefined') return initial;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return initial;
    const parsed = JSON.parse(raw) as Partial<AppState> | null;
    if (!parsed || typeof parsed !== 'object') return initial;

    const validParsedMantras = Array.isArray(parsed.mantras)
      ? parsed.mantras.filter(
          (m): m is Mantra =>
            Boolean(m && typeof m === 'object' && typeof m.id === 'string' && typeof m.title === 'string')
        )
      : [];

    const defaultById = new Map(DEFAULT_MANTRAS.map((dm) => [dm.id, dm]));
    const savedById = new Map(validParsedMantras.map((m) => [m.id, m]));

    // Preserve user-added custom mantras (fully editable & deletable)
    const customMantras: Mantra[] = validParsedMantras
      .filter((m) => !defaultById.has(m.id) && (m.isCustom === true || m.id.startsWith('m-custom-')))
      .map((m) => ({
        ...m,
        chantText: typeof m.chantText === 'string' && m.chantText.trim() ? m.chantText : m.title,
        matchKeywords: Array.isArray(m.matchKeywords) ? m.matchKeywords : [],
        isFavourite: Boolean(m.isFavourite),
        isDefault: false,
        isLocked: false,
        isCustom: true,
      }));

    // Merge all 61 built-in locked mantras, keeping user's saved Favourite status
    const lockedDefaults: Mantra[] = DEFAULT_MANTRAS.map((dm) => {
      const existing = savedById.get(dm.id);
      return {
        ...dm,
        isFavourite: existing ? Boolean(existing.isFavourite) : dm.isFavourite,
        isDefault: true,
        isLocked: true,
        isCustom: false,
      };
    });

    const savedMantras: Mantra[] = [...customMantras, ...lockedDefaults];

    const selectedMantraId = savedMantras.some((m) => m.id === parsed.selectedMantraId)
      ? (parsed.selectedMantraId as string)
      : savedMantras[0].id;

    const parsedLang = parsed.settings?.language;
    const safeLang: AppLanguage =
      parsedLang && VALID_LANGUAGES.includes(parsedLang) ? parsedLang : 'hi';

    // One-time migration to enforce Mute-by-Default for existing localStorage users
    const needsMuteDefaultMigration = !parsed.muteDefaultApplied;
    const needsCleanStatsReset = !parsed.cleanStatsResetV1;
    const mergedSettings: AppSettings = {
      ...initial.settings,
      ...(parsed.settings && typeof parsed.settings === 'object' ? parsed.settings : {}),
      language: safeLang,
      speakOnManualTap: false,
      ...(needsMuteDefaultMigration
        ? { soundEnabled: false, speakOnManualTap: false }
        : {}),
      ...(needsCleanStatsReset ? { repeatEnabled: false } : {}),
    };
    if (typeof mergedSettings.voiceVolume !== 'number' || Number.isNaN(mergedSettings.voiceVolume)) {
      mergedSettings.voiceVolume = initial.settings.voiceVolume;
    }
    if (typeof mergedSettings.voiceRate !== 'number' || Number.isNaN(mergedSettings.voiceRate)) {
      mergedSettings.voiceRate = initial.settings.voiceRate;
    }
    mergedSettings.manualMicEnabled = Boolean(mergedSettings.soundEnabled);

    const safeSelectedMala: MalaType = isValidMalaType(parsed.selectedMala)
      ? parsed.selectedMala
      : initial.selectedMala;
    const safePinnedMalas: MalaType[] = Array.isArray(parsed.pinnedMalas)
      ? Array.from(new Set(parsed.pinnedMalas.filter(isValidMalaType)))
      : [];
    const savedMantraIdSet = new Set(savedMantras.map((m) => m.id));
    const safePinnedMantras: string[] = Array.isArray(parsed.pinnedMantras)
      ? Array.from(
          new Set(
            parsed.pinnedMantras.filter(
              (id): id is string => typeof id === 'string' && savedMantraIdSet.has(id)
            )
          )
        )
      : [];
    const safeTargetCount =
      typeof parsed.targetCount === 'number' && !Number.isNaN(parsed.targetCount) && parsed.targetCount >= 0
        ? Math.floor(parsed.targetCount)
        : initial.targetCount;
    const safeCurrentCount =
      typeof parsed.currentCount === 'number' && !Number.isNaN(parsed.currentCount) && parsed.currentCount >= 0
        ? Math.floor(parsed.currentCount)
        : 0;
    const safeReminders = Array.isArray(parsed.reminders)
      ? parsed.reminders.filter(
          (r): r is JaapReminder =>
            Boolean(r && typeof r === 'object' && typeof r.id === 'string' && typeof r.time === 'string')
        )
      : DEFAULT_REMINDERS;

    return {
      ...initial,
      ...parsed,
      profile: migrateProfile(parsed.profile),
      settings: mergedSettings,
      mantras: savedMantras,
      selectedMantraId,
      selectedMala: safeSelectedMala,
      pinnedMalas: safePinnedMalas,
      pinnedMantras: safePinnedMantras,
      targetCount: safeTargetCount,
      ...(needsCleanStatsReset
        ? {
            currentCount: 0,
            activeHistoryId: null,
            totalJaap: 0,
            totalMalas: 0,
            totalMerit: 0,
            dailyActivity: {},
            mantraDailyCounts: {},
            history: [],
            shareBonusCount: 0,
          }
        : {
            currentCount: safeCurrentCount,
            totalJaap:
              typeof parsed.totalJaap === 'number' && !Number.isNaN(parsed.totalJaap)
                ? Math.max(0, Math.floor(parsed.totalJaap))
                : 0,
            totalMalas:
              typeof parsed.totalMalas === 'number' && !Number.isNaN(parsed.totalMalas)
                ? Math.max(0, Math.floor(parsed.totalMalas))
                : 0,
            totalMerit:
              typeof parsed.totalMerit === 'number' && !Number.isNaN(parsed.totalMerit)
                ? Math.max(0, Math.floor(parsed.totalMerit))
                : 0,
            dailyActivity:
              parsed.dailyActivity && typeof parsed.dailyActivity === 'object' ? parsed.dailyActivity : {},
            mantraDailyCounts:
              parsed.mantraDailyCounts && typeof parsed.mantraDailyCounts === 'object'
                ? parsed.mantraDailyCounts
                : {},
            history: Array.isArray(parsed.history) ? parsed.history : [],
          }),
      reminders: safeReminders,
      customAlarmTones: Array.isArray(parsed.customAlarmTones) ? parsed.customAlarmTones : [],
      muteDefaultApplied: true,
      cleanStatsResetV1: true,
    };
  } catch {
    return initial;
  }
}

function getInitialTabFromUrl(): ActiveTab {
  if (typeof window === 'undefined') return 'home';
  const params = new URLSearchParams(window.location.search);
  const page = params.get('page')?.toLowerCase();
  const hash = window.location.hash.toLowerCase();
  if (page === 'privacy' || hash === '#privacy' || hash === '#privacy-policy') return 'privacy';
  if (page === 'about' || hash === '#about' || hash === '#about-us') return 'about';
  return 'home';
}

function getNotificationPermissionState(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return window.Notification.permission;
}

export default function App() {
  const [state, setState] = useState<AppState>(() => loadSavedState());
  const [activeTab, setActiveTab] = useState<ActiveTab>(() => getInitialTabFromUrl());
  const [chantMode, setChantMode] = useState<ChantMode>('manual');

  // Modals & drawers
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeDialog, setActiveDialog] = useState<DrawerDialogType | null>(null);
  const [languageModalOpen, setLanguageModalOpen] = useState(false);
  const [mantraModalOpen, setMantraModalOpen] = useState(false);
  const [targetModalOpen, setTargetModalOpen] = useState(false);
  const [targetWarningPrompt, setTargetWarningPrompt] = useState<string | null>(null);
  const [malaCountModalOpen, setMalaCountModalOpen] = useState(false);
  const [malaModalOpen, setMalaModalOpen] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [alarmModalOpen, setAlarmModalOpen] = useState(false);
  const [celebrationEvent, setCelebrationEvent] = useState<{
    type: 'target' | 'mala';
    mantraTitle: string;
    count: number;
    target: number;
    malasCompleted: number;
    bonusMerit: number;
    durationSeconds: number;
  } | null>(null);

  // Reminder alert banner, active ringing alarm overlay & notification permission state
  const [notificationPermission, setNotificationPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() => getNotificationPermissionState());
  const [activeReminderBanner, setActiveReminderBanner] = useState<{
    label: string;
    timeDisplay: string;
  } | null>(null);
  const [ringingAlarm, setRingingAlarm] = useState<{
    id: string;
    label: string;
    timeDisplay: string;
    toneName: string;
    snoozeMinutes: number;
  } | null>(null);
  const ringingAlarmRef = useRef(ringingAlarm);
  ringingAlarmRef.current = ringingAlarm;
  const alarmVibrateIntervalRef = useRef<number | null>(null);
  const [alarmClockTick, setAlarmClockTick] = useState(0);

  // Mala Timer state (tracks seconds spent on active mala/session)
  const [malaElapsedSeconds, setMalaElapsedSeconds] = useState(0);
  const [isMalaTimerRunning, setIsMalaTimerRunning] = useState(false);
  const malaElapsedRef = useRef(0);
  malaElapsedRef.current = malaElapsedSeconds;
  const sessionTotalSecondsRef = useRef(0);

  // Voice & Mic playback state
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListeningPreview, setIsListeningPreview] = useState(false);
  const [isManualMicListening, setIsManualMicListening] = useState(false);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const [isAutoPaused, setIsAutoPaused] = useState(false);
  const [isMicListening, setIsMicListening] = useState(false);
  const [micStage, setMicStage] = useState<MicChantStage>('idle');
  const [micTranscript, setMicTranscript] = useState('');
  const [voiceStatusMessage, setVoiceStatusMessage] = useState<string | null>(null);

  // Refs for clean async audio/timer coordination
  const stateRef = useRef(state);
  stateRef.current = state;

  const chantModeRef = useRef<ChantMode>(chantMode);
  chantModeRef.current = chantMode;

  const isSpeakingRef = useRef(false);
  const isListeningPreviewRef = useRef(false);
  const autoPlayingRef = useRef(false);
  const autoPausedRef = useRef(false);
  const speechHandleRef = useRef<ActiveSpeechHandle | null>(null);
  const nextAutoTimerRef = useRef<number | null>(null);
  const autoMicControllerRef = useRef<VoiceChantController | null>(null);
  const manualMicControllerRef = useRef<VoiceChantController | null>(null);
  const micControllerRef = useRef<VoiceChantController | null>(null);
  const statusTimerRef = useRef<number | null>(null);
  const milestoneVoiceTimerRef = useRef<number | null>(null);

  const currentLang = state.settings.language;
  const t = useMemo(() => getTranslations(currentLang), [currentLang]);
  const currentLangOption = useMemo(() => getLanguageOption(currentLang), [currentLang]);

  const selectedMantra: Mantra = useMemo(
    () =>
      state.mantras.find((m) => m.id === state.selectedMantraId) ||
      state.mantras[0] ||
      DEFAULT_MANTRAS[0],
    [state.mantras, state.selectedMantraId]
  );

  // Persist entire state to localStorage automatically
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state]);

  // Permanently hydrate any custom phone alarm tones stored in IndexedDB across app restarts
  useEffect(() => {
    let cancelled = false;
    getAllCustomAlarmToneMeta().then((dbTones) => {
      if (cancelled || !dbTones.length) return;
      setState((prev) => {
        const existingIds = new Set((prev.customAlarmTones || []).map((t) => t.id));
        const missing = dbTones.filter((t) => !existingIds.has(t.id));
        if (missing.length === 0) return prev;
        return {
          ...prev,
          customAlarmTones: [...(prev.customAlarmTones || []), ...missing],
        };
      });
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Periodic tick every 15s to keep "Next Alarm" badge accurate as time passes
  useEffect(() => {
    const id = window.setInterval(() => {
      setAlarmClockTick((n) => n + 1);
    }, 15000);
    return () => window.clearInterval(id);
  }, []);

  // Sync alarms to PWA Service Worker & manage background audio keepalive whenever alarms change
  useEffect(() => {
    const hasArmedAlarms = state.reminders.some((r) => r.enabled || Boolean(r.snoozedUntil));
    syncAlarmsToServiceWorker(
      state.reminders,
      state.customAlarmTones || [],
      getTranslations(state.settings.language).appName
    );
    if (!hasArmedAlarms) {
      setBackgroundAlarmKeepAlive(false);
    }
  }, [state.reminders, state.customAlarmTones, state.settings.language]);

  // Apply active theme, dynamic PWA theme-color & language attributes to <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', state.settings.theme);
    const themeColors: Record<string, string> = {
      saffron: '#E66A2C',
      aqua: '#07202E',
      light: '#C95D1E',
      dark: '#13110F',
    };
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', themeColors[state.settings.theme] || '#E66A2C');
    }
  }, [state.settings.theme]);

  useEffect(() => {
    document.documentElement.lang = state.settings.language;
  }, [state.settings.language]);

  // Preload & pre-warm browser Hindi TTS voices cleanly on app open so first mala (108) speaks instantaneously
  useEffect(() => {
    warmUpSpeechSynthesis(true, false);
  }, []);

  // Active Mala Timer tick (runs automatically while user is chanting)
  useEffect(() => {
    if (!isMalaTimerRunning) return;
    const id = window.setInterval(() => {
      setMalaElapsedSeconds((prev) => {
        const next = prev + 1;
        malaElapsedRef.current = next;
        return next;
      });
      sessionTotalSecondsRef.current += 1;
    }, 1000);
    return () => window.clearInterval(id);
  }, [isMalaTimerRunning]);

  // Keep Screen Awake (Wake Lock API) during active Jaap sessions OR while an alarm is ringing
  const isChantingActiveForWakeLock =
    ringingAlarm !== null ||
    (activeTab === 'home' &&
      ((isAutoPlaying && !isAutoPaused) || isManualMicListening || isMicListening || isMalaTimerRunning));

  useEffect(() => {
    setScreenWakeLock(isChantingActiveForWakeLock);
    return () => {
      setScreenWakeLock(false);
    };
  }, [isChantingActiveForWakeLock]);

  const flashStatus = useCallback((msg: string, durationMs = 2600) => {
    setVoiceStatusMessage(msg);
    if (statusTimerRef.current !== null) {
      window.clearTimeout(statusTimerRef.current);
    }
    statusTimerRef.current = window.setTimeout(() => {
      setVoiceStatusMessage(null);
    }, durationMs);
  }, []);

  /**
   * Validation rule: user must set a valid target (> 0) before starting the Mala or counting.
   * When target is empty/0, show the polite Hindi message and auto-open/focus the target input box.
   */
  const ensureValidTargetOrPrompt = useCallback((): boolean => {
    const snap = stateRef.current;
    const isValid =
      typeof snap.targetCount === 'number' &&
      Number.isFinite(snap.targetCount) &&
      snap.targetCount > 0;
    if (isValid) return true;

    const msg = 'कृपया पहले लक्ष्य (Target) भरें, तभी माला चालू होगी।';
    flashStatus(msg, 4000);
    setTargetWarningPrompt(msg);
    setTargetModalOpen(true);
    return false;
  }, [flashStatus]);

  const stopRingingAlarm = useCallback(() => {
    if (alarmVibrateIntervalRef.current !== null) {
      window.clearInterval(alarmVibrateIntervalRef.current);
      alarmVibrateIntervalRef.current = null;
    }
    const activeId = ringingAlarmRef.current?.id;
    if (activeId) {
      closeServiceWorkerAlarmNotification(activeId);
    }
    stopAlarmTone();
    setRingingAlarm(null);
  }, []);

  useEffect(() => {
    return () => {
      if (alarmVibrateIntervalRef.current !== null) {
        window.clearInterval(alarmVibrateIntervalRef.current);
      }
      stopAlarmTone();
      setBackgroundAlarmKeepAlive(false);
    };
  }, []);

  // Trigger Full Devotional Alarm (100% Maximum Loudness Loop + Strong Vibration + SW Notification + Overlay)
  const triggerFullAlarm = useCallback(
    (alarm: JaapReminder) => {
      const snap = stateRef.current;
      const strings = getTranslations(snap.settings.language);
      const isEnLang = snap.settings.language === 'en';
      const timeDisplay = formatTime24To12(alarm.time);
      const chosenToneId = alarm.toneId || DEFAULT_ALARM_TONE_ID;

      const customFound = (snap.customAlarmTones || []).find((c) => c.id === chosenToneId);
      const toneName = customFound ? customFound.name : getSpiritualToneById(chosenToneId).name;

      // Clear any previous vibration interval
      if (alarmVibrateIntervalRef.current !== null) {
        window.clearInterval(alarmVibrateIntervalRef.current);
        alarmVibrateIntervalRef.current = null;
      }

      // Play selected devotional tone / mantra / custom phone audio at 100% Maximum Loudness continuous loop
      playAlarmTone({
        toneId: chosenToneId,
        mode: 'ring',
        volume: 1.0,
      });

      const shouldVibrate = alarm.vibrate !== false;
      if (shouldVibrate) {
        triggerHaptic(true, [400, 150, 400, 150, 600]);
        alarmVibrateIntervalRef.current = window.setInterval(() => {
          triggerHaptic(true, [400, 150, 400, 150, 600]);
        }, 2200);
      }

      const alarmLabel = alarm.label || strings.reminderDefaultLabel;
      setRingingAlarm({
        id: alarm.id,
        label: alarmLabel,
        timeDisplay,
        toneName,
        snoozeMinutes:
          typeof alarm.snoozeMinutes === 'number' && alarm.snoozeMinutes >= 1 && alarm.snoozeMinutes <= 30
            ? alarm.snoozeMinutes
            : 5,
      });

      showServiceWorkerAlarmNotification({
        id: alarm.id,
        title: `${strings.appName} — ${alarmLabel}`,
        body: `${timeDisplay} · ${toneName}`,
        vibrate: shouldVibrate,
        timeDisplay,
        label: alarmLabel,
        toneName,
        isEn: isEnLang,
      });
    },
    []
  );

  // Legacy-compatible quick reminder alert (also triggers full devotional sound)
  const fireReminderNotification = useCallback(
    (label: string, time24: string) => {
      triggerFullAlarm({
        id: `test-${Date.now()}`,
        time: time24,
        label,
        enabled: true,
        vibrate: stateRef.current.settings.vibrationEnabled,
        snoozeMinutes: 5,
        toneId: DEFAULT_ALARM_TONE_ID,
      });
    },
    [triggerFullAlarm]
  );

  // Background Precision Alarm Checker (1.5s interval + instant wake-from-sleep catch-up + SW message listener)
  useEffect(() => {
    const checkAlarms = () => {
      const now = new Date();
      const nowMs = now.getTime();
      const currentHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes()
      ).padStart(2, '0')}`;
      const todayKey = getLocalDateKey(now);
      const todayWeekday = now.getDay() as DayOfWeek;

      // Also check the previous 1 minute in case mobile browser throttled timers while sleeping
      const prev1Min = new Date(nowMs - 60000);
      const prev1HHMM = `${String(prev1Min.getHours()).padStart(2, '0')}:${String(
        prev1Min.getMinutes()
      ).padStart(2, '0')}`;
      const prev1DateKey = getLocalDateKey(prev1Min);

      const dueAlarms: { alarm: JaapReminder; fromSnooze: boolean; matchedHHMM: string; matchedDate: string }[] = [];

      stateRef.current.reminders.forEach((rem) => {
        // 1. Check active Snoozed alarm first
        if (rem.snoozedUntil) {
          const snoozeAt = new Date(rem.snoozedUntil).getTime();
          if (!Number.isNaN(snoozeAt) && nowMs >= snoozeAt) {
            dueAlarms.push({ alarm: rem, fromSnooze: true, matchedHHMM: currentHHMM, matchedDate: todayKey });
            return;
          }
        }

        // 2. Check regular scheduled alarm (exact minute OR 1-min background wake catch-up)
        if (!rem.enabled) return;

        let matchedHHMM: string | null = null;
        let matchedDate = todayKey;
        if (rem.time === currentHHMM) {
          matchedHHMM = currentHHMM;
          matchedDate = todayKey;
        } else if (rem.time === prev1HHMM && prev1DateKey === todayKey) {
          matchedHHMM = prev1HHMM;
          matchedDate = prev1DateKey;
        }
        if (!matchedHHMM) return;

        if (rem.lastTriggeredDate === matchedDate && rem.lastTriggeredMinute === matchedHHMM) {
          return;
        }

        const repeatMode =
          rem.repeatMode || (rem.repeatDays && rem.repeatDays.length > 0 ? 'days' : 'days');
        if (repeatMode === 'days' && Array.isArray(rem.repeatDays) && rem.repeatDays.length > 0) {
          if (!rem.repeatDays.includes(todayWeekday)) return;
        }

        dueAlarms.push({ alarm: rem, fromSnooze: false, matchedHHMM, matchedDate });
      });

      if (dueAlarms.length === 0) return;

      // Fire the first due alarm cleanly at 100% loudness
      const first = dueAlarms[0];
      triggerFullAlarm(first.alarm);

      const dueMap = new Map(dueAlarms.map((d) => [d.alarm.id, d]));
      setState((prev) => ({
        ...prev,
        reminders: prev.reminders.map((r) => {
          const hit = dueMap.get(r.id);
          if (!hit) return r;
          const isOnlyOnce = r.repeatMode === 'once';
          return {
            ...r,
            snoozedUntil: null,
            lastTriggeredDate: hit.fromSnooze ? r.lastTriggeredDate : hit.matchedDate,
            lastTriggeredMinute: hit.fromSnooze ? r.lastTriggeredMinute : hit.matchedHHMM,
            enabled: !hit.fromSnooze && isOnlyOnce ? false : r.enabled,
          };
        }),
      }));
    };

    const handleVisibilityWake = () => {
      if (document.visibilityState === 'visible') {
        checkAlarms();
        setAlarmClockTick((n) => n + 1);
      }
    };

    // Check URL params when app is opened directly from a background Service Worker notification
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const launchAlarmId = params.get('ringAlarmId');
      const launchAction = params.get('alarmAction');
      if (launchAlarmId) {
        const found = stateRef.current.reminders.find((r) => r.id === launchAlarmId);
        if (found) {
          if (launchAction === 'snooze') {
            const mins = found.snoozeMinutes || 5;
            const snoozeTargetIso = new Date(Date.now() + mins * 60000).toISOString();
            setState((prev) => ({
              ...prev,
              reminders: prev.reminders.map((r) =>
                r.id === found.id ? { ...r, snoozedUntil: snoozeTargetIso } : r
              ),
            }));
          } else if (launchAction !== 'dismiss') {
            triggerFullAlarm(found);
          }
        }
        try {
          window.history.replaceState({}, '', window.location.pathname);
        } catch {
          // ignore
        }
      }
    }

    checkAlarms();
    const intervalId = window.setInterval(checkAlarms, 1500);
    document.addEventListener('visibilitychange', handleVisibilityWake);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityWake);
    };
  }, [triggerFullAlarm]);

  const handleSnoozeRingingAlarm = useCallback(() => {
    const active = ringingAlarmRef.current;
    if (!active) return;
    const mins = active.snoozeMinutes || 5;
    const targetId = active.id;
    const snoozeTargetIso = new Date(Date.now() + mins * 60000).toISOString();
    stopRingingAlarm();

    setState((prev) => ({
      ...prev,
      reminders: prev.reminders.map((r) =>
        r.id === targetId ? { ...r, snoozedUntil: snoozeTargetIso } : r
      ),
    }));

    const isEnLang = stateRef.current.settings.language === 'en';
    flashStatus(
      isEnLang
        ? `Snoozed! Will remind again in ${mins} min`
        : `अलार्म ${mins} मिनट बाद फिर से याद दिलाएगा ✓`,
      3200
    );
  }, [flashStatus, stopRingingAlarm]);

  const handleDismissRingingAlarm = useCallback(() => {
    stopRingingAlarm();
  }, [stopRingingAlarm]);

  // Listen for Service Worker notification clicks / background due alarm messages
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

    const handleSwMessage = (event: MessageEvent) => {
      const data = event.data;
      if (!data || typeof data !== 'object') return;

      if (data.type === 'ALARM_ACTION_DISMISS') {
        handleDismissRingingAlarm();
      } else if (data.type === 'ALARM_ACTION_SNOOZE') {
        if (ringingAlarmRef.current) {
          handleSnoozeRingingAlarm();
        } else if (data.alarmId) {
          const found = stateRef.current.reminders.find((r) => r.id === data.alarmId);
          if (found) {
            const mins = found.snoozeMinutes || 5;
            const snoozeTargetIso = new Date(Date.now() + mins * 60000).toISOString();
            setState((prev) => ({
              ...prev,
              reminders: prev.reminders.map((r) =>
                r.id === found.id ? { ...r, snoozedUntil: snoozeTargetIso } : r
              ),
            }));
          }
        }
      } else if (
        (data.type === 'SW_ALARM_DUE' || data.type === 'ALARM_OPEN_RING') &&
        data.alarmId
      ) {
        const found = stateRef.current.reminders.find((r) => r.id === data.alarmId);
        if (found && ringingAlarmRef.current?.id !== found.id) {
          triggerFullAlarm(found);
        }
      }
    };

    navigator.serviceWorker.addEventListener('message', handleSwMessage);
    return () => {
      navigator.serviceWorker.removeEventListener('message', handleSwMessage);
    };
  }, [handleDismissRingingAlarm, handleSnoozeRingingAlarm, triggerFullAlarm]);

  const handleRequestNotificationPermission = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotificationPermission('unsupported');
      return;
    }
    try {
      const result = await window.Notification.requestPermission();
      setNotificationPermission(result);
      if (result === 'granted') {
        const strings = getTranslations(stateRef.current.settings.language);
        flashStatus(strings.statusNotifGranted, 2800);
      }
    } catch {
      setNotificationPermission(getNotificationPermissionState());
    }
  }, [flashStatus]);

  // Stop all active audio / auto continuous mic / manual mic / mic jaap cleanly
  const stopAllChanting = useCallback(() => {
    autoPlayingRef.current = false;
    autoPausedRef.current = false;
    setIsAutoPlaying(false);
    setIsAutoPaused(false);
    isListeningPreviewRef.current = false;
    setIsListeningPreview(false);

    if (nextAutoTimerRef.current !== null) {
      window.clearTimeout(nextAutoTimerRef.current);
      nextAutoTimerRef.current = null;
    }

    if (speechHandleRef.current) {
      const handle = speechHandleRef.current;
      speechHandleRef.current = null;
      handle.cancel();
    } else if (isSpeechSynthesisSupported()) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }

    isSpeakingRef.current = false;
    setIsSpeaking(false);

    if (autoMicControllerRef.current) {
      const ctrl = autoMicControllerRef.current;
      autoMicControllerRef.current = null;
      ctrl.stop();
    }

    if (manualMicControllerRef.current) {
      const ctrl = manualMicControllerRef.current;
      manualMicControllerRef.current = null;
      ctrl.stop();
    }
    setIsManualMicListening(false);

    if (micControllerRef.current) {
      const ctrl = micControllerRef.current;
      micControllerRef.current = null;
      ctrl.stop();
    }
    setIsMicListening(false);
    setMicStage('idle');
    setMicTranscript('');
  }, []);

  useEffect(() => {
    return () => {
      stopAllChanting();
    };
  }, [stopAllChanting]);

  /**
   * Core atomic +1 Jaap commit.
   * - Never stops or resets at 108 when user's target is higher (e.g. 110, 216, 1008).
   * - Records +1 mala every 108 beads automatically and continues smoothly until full target!
   * - Tracks per-mantra daily counts for Today / Week / Month / Year history.
   */
  const commitCompletedJaap = useCallback(
    (playClick: boolean): { nextCount: number; reachedTargetNow: boolean; completedMalaNow: boolean } => {
      const snap = stateRef.current;
      if (
        typeof snap.targetCount !== 'number' ||
        !Number.isFinite(snap.targetCount) ||
        snap.targetCount <= 0
      ) {
        return {
          nextCount: snap.currentCount,
          reachedTargetNow: false,
          completedMalaNow: false,
        };
      }
      const strings = getTranslations(snap.settings.language);
      const mantra =
        snap.mantras.find((m) => m.id === snap.selectedMantraId) || snap.mantras[0];
      const nextCount = snap.currentCount + 1;
      const completedMalaNow = nextCount > 0 && nextCount % 108 === 0;
      const reachedTargetNow =
        snap.targetCount > 0 &&
        (nextCount === snap.targetCount ||
          (snap.currentCount < snap.targetCount && nextCount >= snap.targetCount));

      // Auto-start Mala Timer on first bead
      setIsMalaTimerRunning(true);
      const currentMalaDuration = Math.max(1, malaElapsedRef.current);
      const currentSessionDuration = Math.max(1, sessionTotalSecondsRef.current);

      const { streakMultiplier } = computeStreaks(snap.dailyActivity);
      const baseMerit = Math.max(1, Math.round(1 * streakMultiplier));
      const malaBonus = completedMalaNow ? 11 : 0;
      const targetBonus = reachedTargetNow ? 15 : 0;
      const meritEarned = baseMerit + malaBonus + targetBonus;

      // Audio, Om tone, spoken milestone announcements & haptic feedback
      const anyAudioAllowed = snap.settings.soundEnabled || snap.settings.omSoundEnabled;
      const malasNow = Math.floor(nextCount / 108);

      if (reachedTargetNow) {
        if (anyAudioAllowed) {
          playTempleBell(snap.settings.voiceVolume);
          const announcement =
            completedMalaNow && malasNow >= 1
              ? `${formatHindiMalaAnnouncement(malasNow)}। आपका जाप लक्ष्य पूरा हो चुका है।`
              : 'आपका जाप लक्ष्य पूरा हो चुका है।';
          const speakVol = snap.settings.voiceVolume;
          if (milestoneVoiceTimerRef.current !== null) {
            window.clearTimeout(milestoneVoiceTimerRef.current);
          }
          milestoneVoiceTimerRef.current = window.setTimeout(() => {
            milestoneVoiceTimerRef.current = null;
            void speakMalaCompletionVoice(announcement, speakVol);
          }, 100);
        }
        triggerHaptic(snap.settings.vibrationEnabled, [100, 60, 140, 60, 220]);
      } else if (completedMalaNow) {
        if (anyAudioAllowed) {
          playTempleBell(snap.settings.voiceVolume);
          const announcement = formatHindiMalaAnnouncement(malasNow);
          const speakVol = snap.settings.voiceVolume;
          if (milestoneVoiceTimerRef.current !== null) {
            window.clearTimeout(milestoneVoiceTimerRef.current);
          }
          milestoneVoiceTimerRef.current = window.setTimeout(() => {
            milestoneVoiceTimerRef.current = null;
            void speakMalaCompletionVoice(announcement, speakVol);
          }, 100);
        }
        triggerHaptic(snap.settings.vibrationEnabled, [90, 60, 180]);
      } else {
        if (snap.settings.omSoundEnabled) {
          // Whenever 'ॐ ध्वनि: चालू' is ON -> 100% full-volume, crystal-clear 'ॐ' sound on every bead advance
          playSoftOmTone(1.0);
        }
        // When 'ॐ ध्वनि: बंद' is OFF -> zero bead sound (complete silence)
        // Subtle short vibration on every bead touch
        triggerHaptic(snap.settings.vibrationEnabled, 20);
      }

      const todayKey = getLocalDateKey();
      const nowIso = new Date().toISOString();

      setState((prev) => {
        const prevToday = prev.dailyActivity[todayKey] || { jaap: 0, malas: 0, merit: 0 };
        const updatedToday = {
          jaap: prevToday.jaap + 1,
          malas: prevToday.malas + (completedMalaNow ? 1 : 0),
          merit: prevToday.merit + meritEarned,
        };

        const prevMantraDates = prev.mantraDailyCounts?.[mantra.id] || {};
        const updatedMantraDates = {
          ...prevMantraDates,
          [todayKey]: (prevMantraDates[todayKey] || 0) + 1,
        };

        let nextHistoryId = prev.activeHistoryId;
        let nextHistory = [...prev.history];
        const existingIdx = nextHistoryId
          ? nextHistory.findIndex((h) => h.id === nextHistoryId)
          : -1;

        if (existingIdx >= 0 && nextHistory[existingIdx].mantraId === mantra.id) {
          const existingItem = nextHistory[existingIdx];
          nextHistory[existingIdx] = {
            ...existingItem,
            target: prev.targetCount,
            completed: nextCount,
            malasCompleted: Math.floor(nextCount / 108),
            durationSeconds: Math.max(
              existingItem.durationSeconds || 0,
              currentSessionDuration
            ),
            startedAt: existingItem.startedAt || existingItem.createdAt,
            endedAt: nowIso,
            isCompleted:
              reachedTargetNow ||
              existingItem.isCompleted ||
              (prev.targetCount > 0 && nextCount >= prev.targetCount),
            updatedAt: nowIso,
          };
        } else {
          nextHistoryId = `hist-${Date.now()}`;
          const newItem: JaapHistoryItem = {
            id: nextHistoryId,
            mantraId: mantra.id,
            mantraTitle: mantra.title,
            target: prev.targetCount,
            completed: nextCount,
            malasCompleted: Math.floor(nextCount / 108),
            durationSeconds: currentSessionDuration,
            startedAt: nowIso,
            endedAt: nowIso,
            isCompleted: reachedTargetNow,
            createdAt: nowIso,
            updatedAt: nowIso,
          };
          nextHistory = [newItem, ...nextHistory].slice(0, 250);
        }

        return {
          ...prev,
          currentCount: nextCount,
          activeHistoryId: nextHistoryId,
          totalJaap: prev.totalJaap + 1,
          totalMalas: prev.totalMalas + (completedMalaNow ? 1 : 0),
          totalMerit: prev.totalMerit + meritEarned,
          dailyActivity: {
            ...prev.dailyActivity,
            [todayKey]: updatedToday,
          },
          mantraDailyCounts: {
            ...(prev.mantraDailyCounts || {}),
            [mantra.id]: updatedMantraDates,
          },
          history: nextHistory,
        };
      });

      if (reachedTargetNow) {
        // User's exact target is reached (e.g. 108, 110, 216, 1008) -> show ONLY congratulations modal cleanly
        if (statusTimerRef.current !== null) {
          window.clearTimeout(statusTimerRef.current);
          statusTimerRef.current = null;
        }
        setVoiceStatusMessage(null);
        setTargetModalOpen(false);
        setMalaCountModalOpen(false);
        setCelebrationEvent({
          type: 'target',
          mantraTitle: mantra.title,
          count: nextCount,
          target: snap.targetCount,
          malasCompleted: Math.floor(nextCount / 108),
          bonusMerit: targetBonus + malaBonus,
          durationSeconds: Math.max(currentSessionDuration, currentMalaDuration),
        });
        setMalaElapsedSeconds(0);
        malaElapsedRef.current = 0;
        setIsMalaTimerRunning(false);
      } else if (completedMalaNow) {
        // Every 108 beads records 1 Mala WITHOUT stopping or resetting!
        // Chanting continues uninterrupted until the user's full target (e.g. 110, 216, 1008).
        setMalaElapsedSeconds(0);
        malaElapsedRef.current = 0;
        const malasNow = Math.floor(nextCount / 108);
        flashStatus(
          `${malasNow} ${strings.malaCompletedSuffix} (108) ✓ · +11 ${strings.meritWord} — ${nextCount}/${snap.targetCount}`,
          3200
        );
      }

      return { nextCount, reachedTargetNow, completedMalaNow };
    },
    [flashStatus]
  );

  /**
   * "-1 मंका पीछे" (Undo / Minus One Bead):
   * Cleanly steps back 1 bead if currentCount > 0, adjusting currentCount, today's total Jaap,
   * target progress, per-mantra daily count, and active history entry accurately.
   * Never plays forward Om/temple chime — gives only gentle vibration / soft low tap feedback.
   */
  const handleUndoOneBead = useCallback(() => {
    const snap = stateRef.current;
    if (snap.currentCount <= 0) return;

    const mantra =
      snap.mantras.find((m) => m.id === snap.selectedMantraId) || snap.mantras[0];
    const prevCount = snap.currentCount;
    const nextCount = Math.max(0, prevCount - 1);
    const steppedBackFromMala = prevCount > 0 && prevCount % 108 === 0;
    const steppedBackFromTarget = prevCount === snap.targetCount;
    const todayKey = getLocalDateKey();
    const nowIso = new Date().toISOString();

    const { streakMultiplier } = computeStreaks(snap.dailyActivity);
    const baseMerit = Math.max(1, Math.round(1 * streakMultiplier));
    const meritToRevert =
      baseMerit + (steppedBackFromMala ? 11 : 0) + (steppedBackFromTarget ? 15 : 0);

    // Subtle haptic + very soft muted tap only (NEVER forward Om chime or temple bell)
    triggerHaptic(snap.settings.vibrationEnabled, 14);
    if (snap.settings.soundEnabled || snap.settings.omSoundEnabled) {
      playSoftUndoTap();
    }

    if (nextCount === 0) {
      setIsMalaTimerRunning(false);
    }

    setState((prev) => {
      if (prev.currentCount <= 0) return prev;
      const actualNextCount = Math.max(0, prev.currentCount - 1);
      const prevToday = prev.dailyActivity[todayKey] || { jaap: 0, malas: 0, merit: 0 };
      const updatedToday = {
        jaap: Math.max(0, prevToday.jaap - 1),
        malas: Math.max(0, prevToday.malas - (steppedBackFromMala ? 1 : 0)),
        merit: Math.max(0, prevToday.merit - meritToRevert),
      };

      const prevMantraDates = prev.mantraDailyCounts?.[mantra.id] || {};
      const updatedMantraDates = {
        ...prevMantraDates,
        [todayKey]: Math.max(0, (prevMantraDates[todayKey] || 0) - 1),
      };

      const nextHistory = [...prev.history];
      const existingIdx = prev.activeHistoryId
        ? nextHistory.findIndex((h) => h.id === prev.activeHistoryId)
        : -1;

      if (existingIdx >= 0 && nextHistory[existingIdx].mantraId === mantra.id) {
        const existingItem = nextHistory[existingIdx];
        nextHistory[existingIdx] = {
          ...existingItem,
          completed: actualNextCount,
          malasCompleted: Math.floor(actualNextCount / 108),
          isCompleted: prev.targetCount > 0 && actualNextCount >= prev.targetCount,
          endedAt: nowIso,
          updatedAt: nowIso,
        };
      }

      return {
        ...prev,
        currentCount: actualNextCount,
        totalJaap: Math.max(0, prev.totalJaap - 1),
        totalMalas: Math.max(0, prev.totalMalas - (steppedBackFromMala ? 1 : 0)),
        totalMerit: Math.max(0, prev.totalMerit - meritToRevert),
        dailyActivity: {
          ...prev.dailyActivity,
          [todayKey]: updatedToday,
        },
        mantraDailyCounts: {
          ...(prev.mantraDailyCounts || {}),
          [mantra.id]: updatedMantraDates,
        },
        history: nextHistory,
      };
    });
  }, []);

  /**
   * Toggle "Pin to Top" for any sacred Mala (supports multiple pinned favorites,
   * persisted automatically via AppState localStorage).
   */
  const handleTogglePinMala = useCallback((mala: MalaType) => {
    triggerHaptic(stateRef.current.settings.vibrationEnabled, 12);
    setState((prev) => {
      const currentPinned = Array.isArray(prev.pinnedMalas) ? prev.pinnedMalas : [];
      const isAlreadyPinned = currentPinned.includes(mala);
      const nextPinned = isAlreadyPinned
        ? currentPinned.filter((id) => id !== mala)
        : [mala, ...currentPinned];
      return {
        ...prev,
        pinnedMalas: nextPinned,
      };
    });
  }, []);

  /**
   * Listen & Chant ('मंत्र सुनें' / 'Listen') button handler:
   * Plays pure pronunciation ONLY when explicitly pressed by user, without advancing count.
   */
  const handleToggleListenMantra = useCallback(() => {
    if (isListeningPreviewRef.current) {
      speechHandleRef.current?.cancel();
      speechHandleRef.current = null;
      isSpeakingRef.current = false;
      isListeningPreviewRef.current = false;
      setIsSpeaking(false);
      setIsListeningPreview(false);
      return;
    }

    stopAllChanting();
    const snap = stateRef.current;
    const strings = getTranslations(snap.settings.language);
    const mantra =
      snap.mantras.find((m) => m.id === snap.selectedMantraId) || snap.mantras[0];

    if (!isSpeechSynthesisSupported()) {
      flashStatus(strings.statusNoTts);
      return;
    }

    isListeningPreviewRef.current = true;
    setIsListeningPreview(true);
    isSpeakingRef.current = true;
    setIsSpeaking(true);

    const handle = speakSingleMantra({
      text: mantra.chantText,
      volume: Math.max(0.6, snap.settings.voiceVolume),
      rate: snap.settings.voiceRate,
      interruptPrevious: true,
      onStart: () => {
        isSpeakingRef.current = true;
        setIsSpeaking(true);
      },
      onComplete: () => {
        speechHandleRef.current = null;
        isSpeakingRef.current = false;
        isListeningPreviewRef.current = false;
        setIsSpeaking(false);
        setIsListeningPreview(false);
      },
      onAbort: () => {
        speechHandleRef.current = null;
        isSpeakingRef.current = false;
        isListeningPreviewRef.current = false;
        setIsSpeaking(false);
        setIsListeningPreview(false);
      },
    });

    speechHandleRef.current = handle;
  }, [flashStatus, stopAllChanting]);

  /**
   * Automatic Mode ('स्वचालित') — Hands-Free Continuous Auto-Restarting Mic Listening:
   * - Speaker NEVER chants the mantra automatically!
   * - Devotee does NOT need to touch the mala.
   * - Mic remains continuously awake via auto-restart + heartbeat watchdog even after 2+ minutes of meditation silence.
   * - Advances +1 bead ONLY after the devotee finishes speaking the full mantra written on screen.
   * - Runs until user presses Pause ('रोकें'), Stop ('बंद करें'), or reaches target (when Repeat is OFF).
   */
  const startAutoContinuousMic = useCallback(() => {
    const snap = stateRef.current;
    const mantra =
      snap.mantras.find((m) => m.id === snap.selectedMantraId) || snap.mantras[0];

    if (autoMicControllerRef.current) {
      autoMicControllerRef.current.stop();
      autoMicControllerRef.current = null;
    }

    const ctrl = startVoiceRecognitionSession({
      mantraText: mantra.chantText,
      singleShot: false,
      onInterimTranscript: (txt) => setMicTranscript(txt),
      onStageChange: (stage) => {
        setMicStage(stage);
      },
      onMantraRecognized: (matched) => {
        const strings = getTranslations(stateRef.current.settings.language);
        setMicTranscript(matched);
        const { reachedTargetNow, completedMalaNow } = commitCompletedJaap(true);

        if (completedMalaNow || reachedTargetNow) {
          // Suppress mic pickup while brief 108-mala / target milestone chime plays
          autoMicControllerRef.current?.ignoreAudioFor(2800);
        }

        if (reachedTargetNow && !stateRef.current.settings.repeatEnabled) {
          autoPlayingRef.current = false;
          autoPausedRef.current = false;
          setIsAutoPlaying(false);
          setIsAutoPaused(false);
          setIsMalaTimerRunning(false);
          if (autoMicControllerRef.current) {
            const c = autoMicControllerRef.current;
            autoMicControllerRef.current = null;
            c.stop();
          }
          setMicStage('idle');
          return;
        }

        if (!reachedTargetNow) {
          flashStatus(strings.statusMicOneComplete, 2200);
        }
      },
      onIncomplete: () => {
        const strings = getTranslations(stateRef.current.settings.language);
        flashStatus(strings.statusMicIncomplete, 2400);
      },
      onError: (msgHi) => {
        flashStatus(msgHi, 4200);
      },
      onStop: () => {
        if (!autoPlayingRef.current) {
          setIsAutoPlaying(false);
          setIsAutoPaused(false);
          setMicStage('idle');
        }
      },
    });

    if (ctrl) {
      autoMicControllerRef.current = ctrl;
      autoPlayingRef.current = true;
      autoPausedRef.current = false;
      setIsAutoPlaying(true);
      setIsAutoPaused(false);
      setMicStage('listening');
      setMicTranscript('');
      setIsMalaTimerRunning(true);
    } else {
      autoPlayingRef.current = false;
      autoPausedRef.current = false;
      setIsAutoPlaying(false);
      setIsAutoPaused(false);
    }
  }, [commitCompletedJaap, flashStatus]);

  /**
   * Manual Bead Tap Handler:
   * - Speaker NEVER speaks the mantra automatically!
   * - If Manual Mic is ON (default) and browser supports SpeechRecognition:
   *     Touching a bead activates the Mic to listen for the user's OWN spoken full mantra.
   *     ONLY when the full mantra finishes does +1 count increment and 1 bead advance!
   *     (Incomplete mantra never increments count.)
   * - If Manual Mic is OFF (or Mic unavailable):
   *     Touching a bead immediately commits +1 and advances 1 bead.
   */
  const handleManualBeadTap = useCallback(() => {
    if (!ensureValidTargetOrPrompt()) return;
    unlockAudioContext();
    const snap = stateRef.current;
    const upcomingCount = snap.currentCount + 1;
    const isUpcomingMilestone =
      (upcomingCount > 0 && upcomingCount % 108 === 0) ||
      upcomingCount === snap.targetCount;
    // Prime mobile/desktop TTS silently on non-milestone tap so bead 108 speaks instantly on first mala
    warmUpSpeechSynthesis(!isUpcomingMilestone, true);
    const strings = getTranslations(snap.settings.language);

    if (autoPlayingRef.current) {
      flashStatus(strings.statusAutoRunning);
      return;
    }

    if (micControllerRef.current) {
      flashStatus(strings.statusMicRunning);
      return;
    }

    // If Listen Mantra preview is playing and user taps a bead, stop preview cleanly first
    if (isListeningPreviewRef.current) {
      speechHandleRef.current?.cancel();
      speechHandleRef.current = null;
      isListeningPreviewRef.current = false;
      isSpeakingRef.current = false;
      setIsListeningPreview(false);
      setIsSpeaking(false);
    }

    // 'आवाज़ बंद' (soundEnabled === false) -> immediate +1 bead advance on tap
    // 'आवाज़ चालू' (soundEnabled === true)  -> tap activates single-shot Mic to verify user's full spoken mantra
    const useManualMic = snap.settings.soundEnabled && isVoiceRecognitionSupported();

    if (useManualMic) {
      // Already waiting for the user to finish speaking the current mantra
      if (manualMicControllerRef.current) {
        flashStatus(
          snap.settings.language === 'en'
            ? 'Mic is listening — please finish chanting the full mantra aloud.'
            : 'माइक सुन रहा है — कृपया स्क्रीन पर लिखा पूरा मंत्र बोलें।',
          2200
        );
        return;
      }

      const mantra =
        snap.mantras.find((m) => m.id === snap.selectedMantraId) || snap.mantras[0];
      setIsMalaTimerRunning(true);

      const ctrl = startVoiceRecognitionSession({
        mantraText: mantra.chantText,
        singleShot: true,
        onInterimTranscript: (txt) => setMicTranscript(txt),
        onStageChange: (stage) => {
          setMicStage(stage);
        },
        onMantraRecognized: (matched) => {
          manualMicControllerRef.current = null;
          setIsManualMicListening(false);
          setMicTranscript(matched);
          setMicStage('idle');
          // Full mantra spoken by user -> commit +1 and advance 1 bead now!
          commitCompletedJaap(true);
        },
        onIncomplete: () => {
          const latestStrings = getTranslations(stateRef.current.settings.language);
          flashStatus(latestStrings.statusMicIncomplete, 2400);
        },
        onError: (msgHi) => {
          manualMicControllerRef.current = null;
          setIsManualMicListening(false);
          setMicStage('idle');
          flashStatus(msgHi, 4000);
        },
        onStop: () => {
          manualMicControllerRef.current = null;
          setIsManualMicListening(false);
          setMicStage('idle');
        },
      });

      if (ctrl) {
        manualMicControllerRef.current = ctrl;
        setIsManualMicListening(true);
        setMicStage('listening');
        setMicTranscript('');
      }
      return;
    }

    // Manual Mic is OFF -> immediate +1 bead advance on touch (zero automatic speech)
    commitCompletedJaap(snap.settings.soundEnabled);
  }, [commitCompletedJaap, ensureValidTargetOrPrompt, flashStatus]);

  const handleCancelManualMic = useCallback(() => {
    if (manualMicControllerRef.current) {
      const ctrl = manualMicControllerRef.current;
      manualMicControllerRef.current = null;
      ctrl.stop();
    }
    setIsManualMicListening(false);
    setMicStage('idle');
    setMicTranscript('');
  }, []);

  // Auto Play / Resume Handler (Hands-free continuous listening — never speaks mantra)
  const handleAutoPlay = useCallback(() => {
    if (!ensureValidTargetOrPrompt()) return;
    unlockAudioContext();
    warmUpSpeechSynthesis(true, true);
    if (isListeningPreviewRef.current) {
      speechHandleRef.current?.cancel();
      speechHandleRef.current = null;
      isListeningPreviewRef.current = false;
      isSpeakingRef.current = false;
      setIsListeningPreview(false);
      setIsSpeaking(false);
    }

    if (manualMicControllerRef.current) {
      manualMicControllerRef.current.stop();
      manualMicControllerRef.current = null;
      setIsManualMicListening(false);
    }

    if (micControllerRef.current) {
      micControllerRef.current.stop();
      micControllerRef.current = null;
      setIsMicListening(false);
      setMicStage('idle');
    }

    if (autoPlayingRef.current && autoPausedRef.current) {
      autoPausedRef.current = false;
      setIsAutoPaused(false);
      setIsMalaTimerRunning(true);
      if (autoMicControllerRef.current) {
        autoMicControllerRef.current.resume();
      } else {
        startAutoContinuousMic();
      }
      return;
    }

    if (autoPlayingRef.current) return;

    startAutoContinuousMic();
  }, [ensureValidTargetOrPrompt, startAutoContinuousMic]);

  // Auto Pause Handler
  const handleAutoPause = useCallback(() => {
    if (!autoPlayingRef.current) return;
    autoPausedRef.current = true;
    setIsAutoPaused(true);
    setIsMalaTimerRunning(false);
    if (nextAutoTimerRef.current !== null) {
      window.clearTimeout(nextAutoTimerRef.current);
      nextAutoTimerRef.current = null;
    }
    autoMicControllerRef.current?.pause();
  }, []);

  // Stop Active Listening / Preview Handler
  const handleAutoStop = useCallback(() => {
    stopAllChanting();
    setIsMalaTimerRunning(false);
  }, [stopAllChanting]);

  // Mic Voice Recognition Toggle Handler (3rd Tab 'माइक जाप' — also uses upgraded continuous auto-restart)
  const handleToggleMic = useCallback(() => {
    unlockAudioContext();
    warmUpSpeechSynthesis(true, true);
    if (isMicListening) {
      micControllerRef.current?.stop();
      micControllerRef.current = null;
      setIsMicListening(false);
      setMicStage('idle');
      setMicTranscript('');
      setIsMalaTimerRunning(false);
      return;
    }

    if (!ensureValidTargetOrPrompt()) return;
    stopAllChanting();
    const snap = stateRef.current;
    const mantra =
      snap.mantras.find((m) => m.id === snap.selectedMantraId) || snap.mantras[0];

    const ctrl = startVoiceRecognitionSession({
      mantraText: mantra.chantText,
      singleShot: false,
      onInterimTranscript: (txt) => setMicTranscript(txt),
      onStageChange: (stage) => {
        setMicStage(stage);
      },
      onMantraRecognized: (matched) => {
        const strings = getTranslations(stateRef.current.settings.language);
        setMicTranscript(matched);
        const { reachedTargetNow, completedMalaNow } = commitCompletedJaap(true);
        if (completedMalaNow || reachedTargetNow) {
          micControllerRef.current?.ignoreAudioFor(2800);
        }
        if (reachedTargetNow) {
          micControllerRef.current?.stop();
          micControllerRef.current = null;
          setIsMicListening(false);
          setMicStage('idle');
        } else {
          flashStatus(strings.statusMicOneComplete, 2400);
        }
      },
      onIncomplete: () => {
        const strings = getTranslations(stateRef.current.settings.language);
        flashStatus(strings.statusMicIncomplete, 2400);
      },
      onError: (msgHi) => {
        flashStatus(msgHi, 4200);
      },
      onStop: () => {
        setIsMicListening(false);
        setMicStage('idle');
      },
    });

    if (ctrl) {
      micControllerRef.current = ctrl;
      setIsMicListening(true);
      setMicStage('listening');
      setMicTranscript('');
      setIsMalaTimerRunning(true);
    }
  }, [commitCompletedJaap, ensureValidTargetOrPrompt, flashStatus, isMicListening, stopAllChanting]);

  const handleChantModeChange = useCallback(
    (nextMode: ChantMode) => {
      if (nextMode === chantMode) return;
      stopAllChanting();
      setChantMode(nextMode);
    },
    [chantMode, stopAllChanting]
  );

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...patch,
      },
    }));
  }, []);

  // Voice / Manual Mic toggle ('आवाज़ बंद / आवाज़ चालू' — NEVER causes speaker to auto-chant mantras!)
  const handleToggleSound = useCallback(() => {
    unlockAudioContext();
    const currentlyOn = stateRef.current.settings.soundEnabled;
    if (currentlyOn) {
      handleCancelManualMic();
      updateSettings({ soundEnabled: false, manualMicEnabled: false, speakOnManualTap: false });
    } else {
      updateSettings({ soundEnabled: true, manualMicEnabled: true, speakOnManualTap: false });
    }
  }, [handleCancelManualMic, updateSettings]);

  // Dedicated Om Sound ('ॐ ध्वनि: चालू / बंद') toggle for eyes-closed chanting
  const handleToggleOmSound = useCallback(() => {
    unlockAudioContext();
    const currentlyOn = stateRef.current.settings.omSoundEnabled;
    const nextVal = !currentlyOn;
    updateSettings({ omSoundEnabled: nextVal });
    if (nextVal) {
      playSoftOmTone(1.0);
    }
  }, [updateSettings]);

  // Manual Mode Mic Switch — stays 100% synchronized with 'आवाज़ बंद / आवाज़ चालू'
  const handleToggleSpeakOnManualTap = useCallback(() => {
    unlockAudioContext();
    const currentlyEnabled = stateRef.current.settings.soundEnabled;
    if (currentlyEnabled) {
      handleCancelManualMic();
      updateSettings({ soundEnabled: false, manualMicEnabled: false, speakOnManualTap: false });
    } else {
      updateSettings({ soundEnabled: true, manualMicEnabled: true, speakOnManualTap: false });
    }
  }, [handleCancelManualMic, updateSettings]);

  // Reminder & Full Devotional Alarm Management Handlers
  const handleAddReminder = useCallback((time: string, label: string) => {
    unlockAlarmAudioContext();
    setBackgroundAlarmKeepAlive(true);
    const newRem: JaapReminder = {
      id: `rem-${Date.now()}`,
      time,
      label,
      enabled: true,
      repeatMode: 'days',
      repeatDays: [0, 1, 2, 3, 4, 5, 6],
      vibrate: true,
      snoozeMinutes: 5,
      toneId: DEFAULT_ALARM_TONE_ID,
    };
    setState((prev) => ({
      ...prev,
      reminders: [...prev.reminders, newRem].sort((a, b) => a.time.localeCompare(b.time)),
    }));
    setAlarmClockTick((n) => n + 1);
  }, []);

  const handleSaveFullAlarm = useCallback(
    (alarmData: Omit<JaapReminder, 'id'>, editingId?: string) => {
      unlockAlarmAudioContext();
      if (alarmData.enabled) {
        setBackgroundAlarmKeepAlive(true);
      }

      // Politely request Notification permission so background/locked-screen alarms alert reliably
      if (
        typeof window !== 'undefined' &&
        'Notification' in window &&
        window.Notification.permission === 'default'
      ) {
        window.Notification.requestPermission()
          .then((res) => setNotificationPermission(res))
          .catch(() => {});
      }

      setState((prev) => {
        let nextList: JaapReminder[];
        if (editingId) {
          nextList = prev.reminders.map((r) =>
            r.id === editingId ? { ...r, ...alarmData, id: editingId } : r
          );
        } else {
          const newAlarm: JaapReminder = {
            ...alarmData,
            id: `alarm-${Date.now()}`,
          };
          nextList = [...prev.reminders, newAlarm];
        }
        return {
          ...prev,
          reminders: nextList.sort((a, b) => a.time.localeCompare(b.time)),
        };
      });
      setAlarmClockTick((n) => n + 1);

      const isEnLang = stateRef.current.settings.language === 'en';
      flashStatus(
        isEnLang
          ? `Alarm saved for ${formatTime24To12(alarmData.time)} ✓`
          : `अलार्म ${formatTime24To12(alarmData.time)} पर सेव हो गया ✓`,
        3000
      );
    },
    [flashStatus]
  );

  const handleAddCustomAlarmTone = useCallback((tone: CustomAlarmTone) => {
    setState((prev) => ({
      ...prev,
      customAlarmTones: [tone, ...(prev.customAlarmTones || [])],
    }));
  }, []);

  const handleDeleteCustomAlarmTone = useCallback((id: string) => {
    deleteCustomAlarmAudio(id);
    setState((prev) => ({
      ...prev,
      customAlarmTones: (prev.customAlarmTones || []).filter((t) => t.id !== id),
      reminders: prev.reminders.map((r) =>
        r.toneId === id ? { ...r, toneId: DEFAULT_ALARM_TONE_ID } : r
      ),
    }));
  }, []);

  const handleToggleReminder = useCallback((id: string) => {
    unlockAlarmAudioContext();
    setState((prev) => {
      const nextReminders = prev.reminders.map((r) =>
        r.id === id
          ? {
              ...r,
              enabled: !r.enabled,
              snoozedUntil: !r.enabled ? r.snoozedUntil : null,
            }
          : r
      );
      if (nextReminders.some((r) => r.enabled)) {
        setBackgroundAlarmKeepAlive(true);
      }
      return {
        ...prev,
        reminders: nextReminders,
      };
    });
    setAlarmClockTick((n) => n + 1);
  }, []);

  const handleDeleteReminder = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      reminders: prev.reminders.filter((r) => r.id !== id),
    }));
  }, []);

  const handleTestReminder = useCallback(() => {
    const now = new Date();
    const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;
    const strings = getTranslations(stateRef.current.settings.language);
    fireReminderNotification(strings.reminderTestLabel, hhmm);
  }, [fireReminderNotification]);

  // Mantra Management
  const handleSelectMantra = useCallback(
    (mantraId: string) => {
      stopAllChanting();
      setIsMalaTimerRunning(false);
      setMalaElapsedSeconds(0);
      malaElapsedRef.current = 0;
      sessionTotalSecondsRef.current = 0;
      setState((prev) => ({
        ...prev,
        selectedMantraId: mantraId,
        currentCount: 0,
        activeHistoryId: null,
      }));
    },
    [stopAllChanting]
  );

  const handleAddMantra = useCallback((title: string, chantText: string) => {
    const keywords = chantText
      .split(/\s+/)
      .map((w) => w.trim())
      .filter((w) => w.length >= 2);
    const newMantra: Mantra = {
      id: `m-custom-${Date.now()}`,
      title,
      chantText,
      matchKeywords: keywords,
      isFavourite: false,
      isDefault: false,
      isLocked: false,
      isCustom: true,
    };
    setIsMalaTimerRunning(false);
    setMalaElapsedSeconds(0);
    malaElapsedRef.current = 0;
    sessionTotalSecondsRef.current = 0;
    setState((prev) => ({
      ...prev,
      mantras: [newMantra, ...prev.mantras],
      selectedMantraId: newMantra.id,
      currentCount: 0,
      activeHistoryId: null,
    }));
  }, []);

  const handleEditMantra = useCallback((id: string, title: string, chantText: string) => {
    const keywords = chantText
      .split(/\s+/)
      .map((w) => w.trim())
      .filter((w) => w.length >= 2);
    setState((prev) => ({
      ...prev,
      mantras: prev.mantras.map((m) =>
        m.id === id && !m.isDefault && !m.isLocked && m.isCustom
          ? { ...m, title, chantText, matchKeywords: keywords }
          : m
      ),
    }));
  }, []);

  const handleDeleteMantra = useCallback((id: string) => {
    setState((prev) => {
      if (prev.mantras.length <= 1) return prev;
      const target = prev.mantras.find((m) => m.id === id);
      if (!target || target.isDefault || target.isLocked || !target.isCustom) return prev;
      const nextMantras = prev.mantras.filter((m) => m.id !== id);
      const nextSelected =
        prev.selectedMantraId === id ? nextMantras[0].id : prev.selectedMantraId;
      return {
        ...prev,
        mantras: nextMantras,
        pinnedMantras: (prev.pinnedMantras || []).filter((pid) => pid !== id),
        selectedMantraId: nextSelected,
      };
    });
  }, []);

  const handleToggleFavourite = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      mantras: prev.mantras.map((m) =>
        m.id === id ? { ...m, isFavourite: !m.isFavourite } : m
      ),
    }));
  }, []);

  const handleTogglePinMantra = useCallback((id: string) => {
    triggerHaptic(stateRef.current.settings.vibrationEnabled, 12);
    setState((prev) => {
      const currentPinned = Array.isArray(prev.pinnedMantras) ? prev.pinnedMantras : [];
      const isAlreadyPinned = currentPinned.includes(id);
      const nextPinned = isAlreadyPinned
        ? currentPinned.filter((pid) => pid !== id)
        : [id, ...currentPinned];
      return {
        ...prev,
        pinnedMantras: nextPinned,
      };
    });
  }, []);

  // History actions
  const handleResumeHistory = useCallback(
    (item: JaapHistoryItem) => {
      stopAllChanting();
      setIsMalaTimerRunning(false);
      setMalaElapsedSeconds(0);
      malaElapsedRef.current = 0;
      sessionTotalSecondsRef.current = item.durationSeconds || 0;
      setState((prev) => {
        const mantraExists = prev.mantras.some((m) => m.id === item.mantraId);
        return {
          ...prev,
          selectedMantraId: mantraExists ? item.mantraId : prev.selectedMantraId,
          targetCount: item.target,
          currentCount: item.completed,
          activeHistoryId: item.id,
        };
      });
      setActiveTab('home');
    },
    [stopAllChanting]
  );

  const handleDeleteHistory = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      history: prev.history.filter((h) => h.id !== id),
      activeHistoryId: prev.activeHistoryId === id ? null : prev.activeHistoryId,
    }));
  }, []);

  const handleAddNewJaap = useCallback(
    (mantraId: string, target: number, initialCompleted: number) => {
      stopAllChanting();
      setIsMalaTimerRunning(false);
      setMalaElapsedSeconds(0);
      malaElapsedRef.current = 0;
      sessionTotalSecondsRef.current = 0;
      const nowIso = new Date().toISOString();
      const todayKeyLocal = getLocalDateKey();
      const newId = `hist-${Date.now()}`;
      setState((prev) => {
        const mantra = prev.mantras.find((m) => m.id === mantraId) || prev.mantras[0];
        const newItem: JaapHistoryItem = {
          id: newId,
          mantraId: mantra.id,
          mantraTitle: mantra.title,
          target,
          completed: initialCompleted,
          malasCompleted: Math.floor(initialCompleted / 108),
          durationSeconds: 0,
          startedAt: nowIso,
          endedAt: nowIso,
          isCompleted: initialCompleted >= target,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        const prevMantraDates = prev.mantraDailyCounts?.[mantra.id] || {};
        const nextMantraDailyCounts =
          initialCompleted > 0
            ? {
                ...(prev.mantraDailyCounts || {}),
                [mantra.id]: {
                  ...prevMantraDates,
                  [todayKeyLocal]: (prevMantraDates[todayKeyLocal] || 0) + initialCompleted,
                },
              }
            : prev.mantraDailyCounts || {};
        return {
          ...prev,
          selectedMantraId: mantra.id,
          targetCount: target,
          currentCount: initialCompleted,
          activeHistoryId: newId,
          mantraDailyCounts: nextMantraDailyCounts,
          history: [newItem, ...prev.history],
        };
      });
      setActiveTab('home');
    },
    [stopAllChanting]
  );

  // Clean Stats Reset (starts fresh from 0 while preserving profile, mantras & settings)
  const handleResetAllStats = useCallback(() => {
    stopAllChanting();
    setIsMalaTimerRunning(false);
    setMalaElapsedSeconds(0);
    malaElapsedRef.current = 0;
    sessionTotalSecondsRef.current = 0;
    setState((prev) => ({
      ...prev,
      currentCount: 0,
      activeHistoryId: null,
      totalJaap: 0,
      totalMalas: 0,
      totalMerit: 0,
      dailyActivity: {},
      mantraDailyCounts: {},
      history: [],
      shareBonusCount: 0,
    }));
  }, [stopAllChanting]);

  // Restore Backup from downloaded JSON file
  const handleRestoreBackup = useCallback(
    (restored: Partial<AppState>) => {
      stopAllChanting();
      setIsMalaTimerRunning(false);
      setMalaElapsedSeconds(0);
      malaElapsedRef.current = 0;
      sessionTotalSecondsRef.current = 0;

      setState((prev) => {
        const nextMantras =
          Array.isArray(restored.mantras) && restored.mantras.length > 0
            ? restored.mantras
            : prev.mantras;
        const nextSelectedMantraId =
          typeof restored.selectedMantraId === 'string' &&
          nextMantras.some((m) => m.id === restored.selectedMantraId)
            ? restored.selectedMantraId
            : prev.selectedMantraId;
        const nextMala: MalaType = isValidMalaType(restored.selectedMala)
          ? restored.selectedMala
          : prev.selectedMala;
        const nextPinnedMalas: MalaType[] = Array.isArray(restored.pinnedMalas)
          ? Array.from(new Set(restored.pinnedMalas.filter(isValidMalaType)))
          : prev.pinnedMalas || [];
        const nextPinnedMantras: string[] = Array.isArray(restored.pinnedMantras)
          ? Array.from(
              new Set(
                restored.pinnedMantras.filter(
                  (id): id is string => typeof id === 'string' && nextMantras.some((m) => m.id === id)
                )
              )
            )
          : prev.pinnedMantras || [];

        return {
          ...prev,
          profile:
            restored.profile && typeof restored.profile === 'object'
              ? migrateProfile(restored.profile)
              : prev.profile,
          mantras: nextMantras,
          selectedMantraId: nextSelectedMantraId,
          selectedMala: nextMala,
          pinnedMalas: nextPinnedMalas,
          pinnedMantras: nextPinnedMantras,
          targetCount:
            typeof restored.targetCount === 'number' && restored.targetCount >= 1
              ? Math.floor(restored.targetCount)
              : prev.targetCount,
          currentCount:
            typeof restored.currentCount === 'number' && restored.currentCount >= 0
              ? Math.floor(restored.currentCount)
              : prev.currentCount,
          totalJaap:
            typeof restored.totalJaap === 'number' && restored.totalJaap >= 0
              ? Math.floor(restored.totalJaap)
              : prev.totalJaap,
          totalMalas:
            typeof restored.totalMalas === 'number' && restored.totalMalas >= 0
              ? Math.floor(restored.totalMalas)
              : prev.totalMalas,
          totalMerit:
            typeof restored.totalMerit === 'number' && restored.totalMerit >= 0
              ? Math.floor(restored.totalMerit)
              : prev.totalMerit,
          dailyActivity:
            restored.dailyActivity && typeof restored.dailyActivity === 'object'
              ? restored.dailyActivity
              : prev.dailyActivity,
          mantraDailyCounts:
            restored.mantraDailyCounts && typeof restored.mantraDailyCounts === 'object'
              ? restored.mantraDailyCounts
              : prev.mantraDailyCounts,
          history: Array.isArray(restored.history) ? restored.history : prev.history,
          reminders: Array.isArray(restored.reminders) ? restored.reminders : prev.reminders,
          shareBonusCount:
            typeof restored.shareBonusCount === 'number' && restored.shareBonusCount >= 0
              ? Math.floor(restored.shareBonusCount)
              : prev.shareBonusCount,
        };
      });
    },
    [stopAllChanting]
  );

  // Share Bonus Reward (+21 Merit Coins)
  const handleShareRewarded = useCallback(() => {
    const todayKey = getLocalDateKey();
    setState((prev) => {
      const prevToday = prev.dailyActivity[todayKey] || { jaap: 0, malas: 0, merit: 0 };
      return {
        ...prev,
        totalMerit: prev.totalMerit + 21,
        shareBonusCount: prev.shareBonusCount + 1,
        dailyActivity: {
          ...prev.dailyActivity,
          [todayKey]: {
            ...prevToday,
            merit: prevToday.merit + 21,
          },
        },
      };
    });
  }, []);

  const todayKey = getLocalDateKey();
  const todayJaap = state.dailyActivity[todayKey]?.jaap || 0;

  const nextUpcomingAlarm = useMemo(() => {
    void alarmClockTick;
    return getNextUpcomingAlarm(state.reminders);
  }, [state.reminders, alarmClockTick]);

  return (
    <LanguageProvider
      lang={currentLang}
      onChangeLang={(language) => updateSettings({ language })}
      onOpenLanguageModal={() => setLanguageModalOpen(true)}
    >
      <div
        className="w-full flex flex-col relative"
        style={{
          display: 'flex',
          flexDirection: 'column',
          backgroundColor: 'var(--bg-canvas)',
          color: 'var(--text-primary)',
        }}
      >
        {/* Subtle Sacred Mandala Background */}
        <MandalaBackground />

        {/* Top Application Header Bar */}
        <header
          className="sticky top-0 shrink-0 z-30 border-b backdrop-blur-md"
          style={{
            flexShrink: 0,
            paddingTop: 'var(--status-bar-safe-top, env(safe-area-inset-top, 0px))',
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="max-w-5xl mx-auto px-2.5 sm:px-6 h-[40px] sm:h-14 flex items-center justify-between gap-1.5 sm:gap-2">
            {/* Left: Hamburger Menu Button */}
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="w-8 h-8 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center transition-colors hover:opacity-80 shrink-0"
              style={{ color: 'var(--text-primary)' }}
              aria-label={t.openMenuAria}
            >
              <Menu className="w-5 h-5 sm:w-6 sm:h-6" />
            </button>

            {/* Center: Spiritual Emblem + App Title */}
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className="flex items-center gap-1.5 sm:gap-2 min-w-0"
            >
              <img
                src="/pwa-192x192.png"
                alt={t.appName}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg object-cover shrink-0 shadow-xs border"
                style={{ borderColor: 'rgba(212, 160, 62, 0.55)' }}
              />
              <span className="font-serif text-base sm:text-xl font-bold tracking-tight whitespace-nowrap truncate">
                {t.appName}
              </span>
            </button>

            {/* Right: Language Selector Button + PWA Install + Merit Counter */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setLanguageModalOpen(true)}
                className="flex items-center gap-1 px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-full border text-xs font-bold min-h-[32px] sm:min-h-[38px] shrink-0 transition-transform active:scale-95 whitespace-nowrap"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--accent-soft-text)',
                }}
                aria-label={t.selectLanguageTitle}
                title={t.selectLanguageTitle}
              >
                <Languages className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent-primary)' }} />
                <span>{currentLangOption.shortLabel}</span>
              </button>

              <PWAInstallButton variant="header" />

              <button
                type="button"
                onClick={() => setActiveTab('leaderboard')}
                className="flex items-center gap-1 px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-full border font-bold text-xs sm:text-sm tabular-nums min-h-[32px] sm:min-h-[38px] shrink-0 transition-transform active:scale-95"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
                title={t.viewMeritTitle}
              >
                <MeritCoinIcon size={18} />
                <span>{state.totalMerit}</span>
              </button>
            </div>
          </div>
        </header>

        {/* Active Reminder Alarm Banner (when a reminder or Test triggers) */}
        {activeReminderBanner && (
          <div
            role="alert"
            className="relative z-40 px-4 py-3 text-white shadow-md"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          >
            <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <BellRing className="w-5 h-5 shrink-0" />
                <div className="text-xs sm:text-sm font-bold leading-snug">
                  {t.reminderBannerPrefix} ({activeReminderBanner.timeDisplay}):{' '}
                  {activeReminderBanner.label} — {t.reminderBannerSuffix}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveReminderBanner(null)}
                className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center shrink-0"
                aria-label={t.closeLabel}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Main Active Screen */}
        <main
          className="w-full"
          style={{
            width: '100%',
            paddingBottom: '0px',
          }}
        >
          {activeTab === 'home' && (
            <HomeScreen
              profile={state.profile}
              mantra={selectedMantra}
              malaType={state.selectedMala}
              targetCount={state.targetCount}
              currentCount={state.currentCount}
              todayJaap={todayJaap}
              malaElapsedSeconds={malaElapsedSeconds}
              settings={state.settings}
              chantMode={chantMode}
              isAutoPlaying={isAutoPlaying}
              isAutoPaused={isAutoPaused}
              isSpeaking={isSpeaking}
              isListeningPreview={isListeningPreview}
              isManualMicListening={isManualMicListening}
              isMicListening={isMicListening}
              micStage={micStage}
              micTranscript={micTranscript}
              voiceStatusMessage={voiceStatusMessage}
              onChantModeChange={handleChantModeChange}
              onManualBeadTap={handleManualBeadTap}
              onCancelManualMic={handleCancelManualMic}
              onToggleListenMantra={handleToggleListenMantra}
              onAutoPlay={handleAutoPlay}
              onAutoPause={handleAutoPause}
              onAutoStop={handleAutoStop}
              onToggleRepeat={() =>
                updateSettings({ repeatEnabled: !state.settings.repeatEnabled })
              }
              onToggleMic={handleToggleMic}
              onToggleSound={handleToggleSound}
              onToggleOmSound={handleToggleOmSound}
              onUpdateVolume={(voiceVolume) => updateSettings({ voiceVolume })}
              onUpdateRate={(voiceRate) => updateSettings({ voiceRate })}
              onToggleSpeakOnManualTap={handleToggleSpeakOnManualTap}
              onUndoOneBead={handleUndoOneBead}
              onResetCurrentCount={() => {
                stopAllChanting();
                setIsMalaTimerRunning(false);
                setMalaElapsedSeconds(0);
                malaElapsedRef.current = 0;
                sessionTotalSecondsRef.current = 0;
                setState((prev) => ({
                  ...prev,
                  currentCount: 0,
                  activeHistoryId: null,
                }));
              }}
              onOpenMantraModal={() => setMantraModalOpen(true)}
              onOpenTargetModal={() => setTargetModalOpen(true)}
              onOpenMalaCountModal={() => setMalaCountModalOpen(true)}
              onOpenMalaModal={() => setMalaModalOpen(true)}
              onOpenHistory={() => setActiveTab('history')}
              onOpenSettings={() => setActiveTab('settings')}
              onOpenEditProfile={() => setActiveDialog('profile')}
              activeAlarmsCount={state.reminders.filter((r) => r.enabled).length}
              nextAlarmTimeDisplay={nextUpcomingAlarm?.timeDisplay || null}
              nextAlarmTimestamp={nextUpcomingAlarm ? nextUpcomingAlarm.nextDate.getTime() : null}
              nextAlarmLabel={nextUpcomingAlarm?.reminder.label || null}
              onOpenAlarmModal={() => {
                unlockAlarmAudioContext();
                setAlarmModalOpen(true);
              }}
            />
          )}

          {activeTab === 'leaderboard' && (
            <LeaderboardStatsScreen
              state={state}
              onOpenShareModal={() => setShareModalOpen(true)}
              onOpenEditProfile={() => setActiveDialog('profile')}
              onResetStats={handleResetAllStats}
              onRestoreBackup={handleRestoreBackup}
            />
          )}

          {activeTab === 'history' && (
            <HistoryScreen
              history={state.history}
              mantras={state.mantras}
              mantraDailyCounts={state.mantraDailyCounts || {}}
              onResumeItem={handleResumeHistory}
              onDeleteItem={handleDeleteHistory}
              onAddNewJaap={handleAddNewJaap}
              onBack={() => setActiveTab('home')}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsScreen
              profile={state.profile}
              settings={state.settings}
              selectedMala={state.selectedMala}
              pinnedMalas={state.pinnedMalas || []}
              onSelectMala={(selectedMala: MalaType) =>
                setState((prev) => ({ ...prev, selectedMala }))
              }
              onTogglePinMala={handleTogglePinMala}
              reminders={state.reminders}
              notificationPermission={notificationPermission}
              onRequestNotificationPermission={handleRequestNotificationPermission}
              onAddReminder={handleAddReminder}
              onToggleReminder={handleToggleReminder}
              onDeleteReminder={handleDeleteReminder}
              onTestReminder={handleTestReminder}
              onUpdateSettings={updateSettings}
              onOpenEditProfile={() => setActiveDialog('profile')}
              onOpenTutorial={() => setActiveDialog('tutorial')}
              onOpenContact={() => setActiveDialog('contact')}
              onOpenShare={() => setShareModalOpen(true)}
              onOpenPrivacy={() => setActiveTab('privacy')}
              onOpenAbout={() => setActiveTab('about')}
              onOpenAlarmModal={() => setAlarmModalOpen(true)}
              onBack={() => setActiveTab('home')}
            />
          )}

          {(activeTab === 'privacy' || activeTab === 'about') && (
            <LegalInfoPage
              page={activeTab}
              userName={state.profile.name}
              onBack={() => setActiveTab('home')}
              onOpenPrivacy={() => setActiveTab('privacy')}
              onClearAllLocalData={() => {
                stopAllChanting();
                setIsMalaTimerRunning(false);
                setMalaElapsedSeconds(0);
                malaElapsedRef.current = 0;
                sessionTotalSecondsRef.current = 0;
                try {
                  window.localStorage.removeItem(STORAGE_KEY);
                } catch {
                  // ignore
                }
                setState(createInitialState());
                setActiveTab('home');
              }}
            />
          )}
        </main>

        {/* Offline Connectivity Toast */}
        <OfflineIndicator />

        {/* Bottom 3-Tab Navigation Bar — rendered directly after the main card in normal flow */}
        <nav
          data-testid="bottom-nav-bar"
          aria-label="Main Navigation"
          style={{
            position: 'relative',
            zIndex: 40,
            display: 'flex',
            justifyContent: 'space-around',
            alignItems: 'center',
            width: '100%',
            backgroundColor: 'var(--nav-solid-bg, #ffffff)',
            borderTop: '1px solid var(--nav-solid-border, #e5e7eb)',
            padding: '12px 8px calc(12px + var(--nav-safe-bottom, env(safe-area-inset-bottom, 0px)))',
            marginTop: '16px',
            boxShadow: '0 -4px 18px rgba(0, 0, 0, 0.06)',
          }}
        >
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="flex-1 flex flex-col items-center justify-center gap-1 transition-colors min-h-[44px]"
            style={{
              color:
                activeTab === 'home' || activeTab === 'history' || activeTab === 'settings'
                  ? 'var(--accent-primary, #e66a2c)'
                  : 'var(--text-secondary, #4b5563)',
            }}
          >
            <Home
              className="w-5 h-5"
              style={{ color: '#e66a2c' }}
            />
            <span className="text-[11px] sm:text-xs font-bold whitespace-nowrap leading-none">
              {t.navHome}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('leaderboard')}
            className="flex-1 flex flex-col items-center justify-center gap-1 transition-colors min-h-[44px]"
            style={{
              color:
                activeTab === 'leaderboard'
                  ? 'var(--accent-primary, #e66a2c)'
                  : 'var(--text-secondary, #4b5563)',
            }}
          >
            <BarChart3 className="w-5 h-5" />
            <span className="text-[11px] sm:text-xs font-bold whitespace-nowrap leading-none">
              {t.navLeaderboard}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setShareModalOpen(true)}
            className="flex-1 flex flex-col items-center justify-center gap-1 transition-colors min-h-[44px]"
            style={{ color: '#16a34a' }}
          >
            <Share2 className="w-5 h-5" style={{ color: '#16a34a' }} />
            <span className="text-[11px] sm:text-xs font-bold whitespace-nowrap leading-none">
              {t.navShare}
            </span>
          </button>
        </nav>

        {/* Reserved Bottom Google AdMob Banner Slot (0px on web preview, 50px on Android APK/AAB) */}
        <AdMobBannerSlot />

        {/* Side Drawer */}
        <SideDrawer
          isOpen={drawerOpen}
          profile={state.profile}
          vibrationEnabled={state.settings.vibrationEnabled}
          onToggleVibration={() =>
            updateSettings({ vibrationEnabled: !state.settings.vibrationEnabled })
          }
          onOpenHistory={() => setActiveTab('history')}
          onOpenSettings={() => setActiveTab('settings')}
          onOpenPrivacy={() => setActiveTab('privacy')}
          onOpenAbout={() => setActiveTab('about')}
          onOpenLanguage={() => setLanguageModalOpen(true)}
          onOpenDialog={(dialog) => setActiveDialog(dialog)}
          onClose={() => setDrawerOpen(false)}
        />

        {/* Dedicated 9-Language Selector Modal */}
        <LanguageSelectorModal
          isOpen={languageModalOpen}
          currentLang={currentLang}
          onSelect={(language) => updateSettings({ language })}
          onClose={() => setLanguageModalOpen(false)}
        />

        {/* Side Menu Action Dialogs (Profile Edit, Tutorial, Contact, etc.) */}
        <InfoDialogs
          activeDialog={activeDialog}
          profile={state.profile}
          language={currentLang}
          onUpdateProfile={(name, city) =>
            setState((prev) => ({
              ...prev,
              profile: { name, city, onboarded: true },
            }))
          }
          onChangeLanguage={(language: AppLanguage) => updateSettings({ language })}
          onConfirmLogout={() => {
            stopAllChanting();
            setIsMalaTimerRunning(false);
            setState((prev) => ({
              ...prev,
              profile: { name: '', city: '', onboarded: false },
            }));
          }}
          onClose={() => setActiveDialog(null)}
        />

        {/* Profile Onboarding Modal (shown when user explicitly switches/signs out) */}
        <WelcomeModal
          isOpen={!state.profile.onboarded && activeTab !== 'privacy' && activeTab !== 'about'}
          onComplete={(name, city) =>
            setState((prev) => ({
              ...prev,
              profile: { name, city, onboarded: true },
            }))
          }
        />

        {/* Mantra Selection & Management Modal */}
        <MantraModal
          isOpen={mantraModalOpen}
          mantras={state.mantras}
          pinnedMantraIds={state.pinnedMantras || []}
          selectedMantraId={state.selectedMantraId}
          onSelect={handleSelectMantra}
          onAdd={handleAddMantra}
          onEdit={handleEditMantra}
          onDelete={handleDeleteMantra}
          onToggleFavourite={handleToggleFavourite}
          onTogglePin={handleTogglePinMantra}
          onClose={() => setMantraModalOpen(false)}
        />

        {/* Target Selector Modal */}
        <TargetModal
          isOpen={targetModalOpen}
          currentTarget={state.targetCount}
          warningMessage={targetWarningPrompt}
          onConfirm={(newTarget) => {
            setTargetWarningPrompt(null);
            setState((prev) => ({ ...prev, targetCount: newTarget }));
          }}
          onClose={() => {
            setTargetWarningPrompt(null);
            setTargetModalOpen(false);
          }}
        />

        {/* Mala Count Selector Modal (1 Mala = 108 beads auto-multiplier) */}
        <MalaCountModal
          isOpen={malaCountModalOpen}
          currentTarget={state.targetCount}
          onConfirmMalas={(malasCount) => {
            const newTarget = malasCount * 108;
            setTargetWarningPrompt(null);
            setState((prev) => ({ ...prev, targetCount: newTarget }));
            flashStatus(
              `${malasCount} ${t.malaSingleSuffix} = ${newTarget} ${t.jaapWord} (${t.targetPrefix}) ✓`,
              2600
            );
          }}
          onClose={() => setMalaCountModalOpen(false)}
        />

        {/* Digital Malas Selector Modal */}
        <MalaSelectorModal
          isOpen={malaModalOpen}
          selectedMala={state.selectedMala}
          pinnedMalas={state.pinnedMalas || []}
          theme={state.settings.theme}
          onSelect={(selectedMala: MalaType) =>
            setState((prev) => ({ ...prev, selectedMala }))
          }
          onTogglePinMala={handleTogglePinMala}
          onClose={() => setMalaModalOpen(false)}
        />

        {/* Target / 108-Mala Completion Celebration Modal */}
        <CelebrationModal
          event={celebrationEvent}
          onChangeTarget={() => {
            setCelebrationEvent(null);
            setTargetModalOpen(true);
          }}
          onContinue={() => {
            setCelebrationEvent(null);
            setIsMalaTimerRunning(true);
          }}
          onFinishReset={() => {
            if (statusTimerRef.current !== null) {
              window.clearTimeout(statusTimerRef.current);
              statusTimerRef.current = null;
            }
            setVoiceStatusMessage(null);
            setState((prev) => ({
              ...prev,
              currentCount: 0,
              targetCount: 0,
              activeHistoryId: null,
            }));
            setMalaElapsedSeconds(0);
            malaElapsedRef.current = 0;
            sessionTotalSecondsRef.current = 0;
            setIsMalaTimerRunning(false);
            setCelebrationEvent(null);
          }}
        />

        {/* WhatsApp Share Modal */}
        <ShareModal
          isOpen={shareModalOpen}
          userName={state.profile.name}
          totalJaap={state.totalJaap}
          totalMalas={state.totalMalas}
          mantraTitle={selectedMantra.title}
          onShareRewarded={handleShareRewarded}
          onClose={() => setShareModalOpen(false)}
        />

        {/* Complete Religious Alarm Settings Modal (Clock Dial + Keyboard, Repeat, Vibrate, Snooze 1-30m, 32 Tones + Custom Upload) */}
        <AlarmModal
          isOpen={alarmModalOpen}
          reminders={state.reminders}
          customTones={state.customAlarmTones || []}
          volume={state.settings.voiceVolume}
          notificationPermission={notificationPermission}
          onRequestNotificationPermission={handleRequestNotificationPermission}
          onSaveAlarm={handleSaveFullAlarm}
          onToggleAlarm={handleToggleReminder}
          onDeleteAlarm={handleDeleteReminder}
          onTestAlarm={(alarm) => {
            setAlarmModalOpen(false);
            triggerFullAlarm(alarm);
          }}
          onAddCustomTone={handleAddCustomAlarmTone}
          onDeleteCustomTone={handleDeleteCustomAlarmTone}
          onClose={() => setAlarmModalOpen(false)}
        />

        {/* Active Ringing Alarm Full-Screen Overlay with Snooze & Stop */}
        <AlarmRingingOverlay
          alarm={ringingAlarm}
          onSnooze={handleSnoozeRingingAlarm}
          onDismiss={handleDismissRingingAlarm}
        />
      </div>
    </LanguageProvider>
  );
}
