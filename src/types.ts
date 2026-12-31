export type MalaType =
  | 'tulsi'
  | 'rudraksha'
  | 'moti'
  | 'peepal'
  | 'belpatra'
  | 'shamipatra'
  | 'neempatra'
  | 'badpatra'
  | 'tulsipatra'
  | 'amlapatra'
  | 'gulab'
  | 'genda'
  | 'kamalgatta'
  | 'laung'
  | 'elaichi'
  | 'supari'
  | 'sphatik'
  | 'lalchandan'
  | 'moonga'
  | 'kalihakik'
  | 'haldi'
  | 'vaijayanti'
  | 'navratna'
  | 'parad';

export type ThemeId = 'saffron' | 'aqua' | 'light' | 'dark';

export type ClickSoundId = 'bell' | 'drum' | 'tick' | 'silent';

export type ChantMode = 'manual' | 'auto' | 'mic';

export type ActiveTab = 'home' | 'leaderboard' | 'history' | 'settings' | 'privacy' | 'about';

export type AppLanguage = 'hi' | 'en' | 'gu' | 'mr' | 'pa' | 'bn' | 'ta' | 'te' | 'kn';

export interface Mantra {
  id: string;
  title: string;
  /** Full Devanagari chant spoken by TTS and matched by Mic */
  chantText: string;
  /** Helpful keywords used to verify a complete mantra utterance in Mic mode */
  matchKeywords: string[];
  isFavourite: boolean;
  isDefault?: boolean;
  isLocked?: boolean;
  isCustom?: boolean;
}

export interface UserProfile {
  name: string;
  city: string;
  onboarded: boolean;
}

export interface DailyActivity {
  jaap: number;
  malas: number;
  merit: number;
}

export interface JaapHistoryItem {
  id: string;
  mantraId: string;
  mantraTitle: string;
  target: number;
  completed: number;
  /** Number of 108-bead malas completed during this session */
  malasCompleted?: number;
  /** Total time spent in seconds for this session / mala */
  durationSeconds?: number;
  /** Exact ISO timestamp when chanting started for this session */
  startedAt?: string;
  /** Exact ISO timestamp when chanting ended / last bead advanced */
  endedAt?: string;
  /** True once the session target (or mala) was completed */
  isCompleted?: boolean;
  createdAt: string; // ISO date string
  updatedAt: string; // ISO date string
}

/** 0 = Sunday, 1 = Monday, ..., 6 = Saturday */
export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface CustomAlarmTone {
  id: string;
  name: string;
  fileSize?: number;
  createdAt: string;
}

export interface JaapReminder {
  id: string;
  /** 24-hour format "HH:MM", e.g. "06:30" */
  time: string;
  label: string;
  enabled: boolean;
  /** 'once' (Only once) or 'days' (selected days of week) */
  repeatMode?: 'once' | 'days';
  /** Selected weekdays 0..6 when repeatMode === 'days' */
  repeatDays?: DayOfWeek[];
  /** Vibrate phone when alarm rings */
  vibrate?: boolean;
  /** Remind me later / Snooze interval in minutes (1 to 30) */
  snoozeMinutes?: number;
  /** ID of built-in devotional tone or custom uploaded tone */
  toneId?: string;
  /** YYYY-MM-DD when last triggered to avoid duplicate alarms same minute/day */
  lastTriggeredDate?: string;
  /** HH:MM when last triggered to prevent duplicate triggers within same minute */
  lastTriggeredMinute?: string;
  /** ISO timestamp when snoozed alarm should ring again */
  snoozedUntil?: string | null;
}

export interface AppSettings {
  theme: ThemeId;
  soundEnabled: boolean;
  omSoundEnabled: boolean;
  clickSound: ClickSoundId;
  vibrationEnabled: boolean;
  language: AppLanguage;
  voiceVolume: number; // 0.0 to 1.0
  voiceRate: number; // 0.6 to 1.4
  repeatEnabled: boolean;
  speakOnManualTap: boolean;
  /** In Manual mode, listen via Mic for the user's complete spoken mantra after bead tap */
  manualMicEnabled?: boolean;
}

export interface AppState {
  profile: UserProfile;
  mantras: Mantra[];
  selectedMantraId: string;
  selectedMala: MalaType;
  pinnedMalas?: MalaType[];
  pinnedMantras?: string[];
  targetCount: number;
  currentCount: number;
  activeHistoryId: string | null;
  totalJaap: number;
  totalMalas: number;
  totalMerit: number;
  dailyActivity: Record<string, DailyActivity>;
  /** Per-mantra daily jaap counts: mantraDailyCounts[mantraId][YYYY-MM-DD] = count */
  mantraDailyCounts: Record<string, Record<string, number>>;
  history: JaapHistoryItem[];
  reminders: JaapReminder[];
  customAlarmTones?: CustomAlarmTone[];
  settings: AppSettings;
  shareBonusCount: number;
  muteDefaultApplied?: boolean;
  cleanStatsResetV1?: boolean;
}

export interface MalaMeta {
  id: MalaType;
  nameHi: string;
  nameEn: string;
  subtitleHi: string;
  deityHi: string;
  imageUrl?: string;
  imageZoom?: number;
  fallbackGradient: string;
  beadShadow: string;
  ringColor: string;
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  city: string;
  streak: number;
  meritToday: number;
  meritWeek: number;
  meritMonth: number;
  jaapToday: number;
  isCurrentUser?: boolean;
}
