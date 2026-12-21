import { AppLanguage, ClickSoundId, MalaType, ThemeId } from '../types';

export interface LanguageOption {
  code: AppLanguage;
  nativeName: string;
  englishName: string;
  shortLabel: string;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: 'hi', nativeName: 'हिन्दी', englishName: 'Hindi', shortLabel: 'हिं' },
  { code: 'en', nativeName: 'English', englishName: 'English', shortLabel: 'EN' },
  { code: 'gu', nativeName: 'ગુજરાતી', englishName: 'Gujarati', shortLabel: 'ગુ' },
  { code: 'mr', nativeName: 'मराठी', englishName: 'Marathi', shortLabel: 'मरा' },
  { code: 'pa', nativeName: 'ਪੰਜਾਬੀ', englishName: 'Punjabi', shortLabel: 'ਪੰ' },
  { code: 'bn', nativeName: 'বাংলা', englishName: 'Bengali', shortLabel: 'বাং' },
  { code: 'ta', nativeName: 'தமிழ்', englishName: 'Tamil', shortLabel: 'த' },
  { code: 'te', nativeName: 'తెలుగు', englishName: 'Telugu', shortLabel: 'తె' },
  { code: 'kn', nativeName: 'ಕನ್ನಡ', englishName: 'Kannada', shortLabel: 'ಕ' },
];

export interface TranslationStrings {
  // Brand & Core App
  appName: string;
  appSubtitle: string;
  languageLabel: string;
  selectLanguageTitle: string;
  selectLanguageSubtitle: string;
  selectedBadge: string;

  // Navigation & Header
  navHome: string;
  navLeaderboard: string;
  navShare: string;
  openMenuAria: string;
  closeMenuAria: string;
  viewMeritTitle: string;
  backLabel: string;
  closeLabel: string;
  cancelLabel: string;
  saveLabel: string;
  okLabel: string;
  editLabel: string;
  deleteLabel: string;
  todayLabel: string;
  installShort: string;

  // Home Screen
  listenMantra: string;
  stopLabel: string;
  changeMantraTooltip: string;
  currentTimeLabel: string;
  malaTimerLabel: string;
  targetPrefix: string;
  malaCompletedSuffix: string;
  malaSingleSuffix: string;
  currentJaapLabel: string;
  targetProgressLabel: string;
  voiceOn: string;
  voiceOff: string;
  todayTotalJaap: string;
  resetLabel: string;
  confirmResetLabel: string;
  jaapHistoryLabel: string;
  settingsThemeLabel: string;
  modeManual: string;
  modeAuto: string;
  modeMic: string;
  playLabel: string;
  pauseLabel: string;
  stopBtnLabel: string;
  repeatLabel: string;
  autoModeHint: string;
  speakOnTapToggle: string;
  manualVoiceOnHint: string;
  manualSilentHint: string;
  startMicBtn: string;
  stopMicBtn: string;
  micCompletedPausedTitle: string;
  micCompletedPausedSub: string;
  micIncompleteTitle: string;
  micListeningTitle: string;
  micHearingPrefix: string;
  micMantraPrefix: string;
  speakingPreviewStatus: string;
  speakingChantStatus: string;
  voiceControlsLabel: string;
  showLabel: string;
  hideLabel: string;
  volumeLabel: string;
  speedLabel: string;
  beadLabel: string;
  changeLabel: string;
  editProfileShort: string;
  devoteeFallback: string;
  indiaFallback: string;

  // Status Flash Messages
  statusNoTts: string;
  statusAutoNoTts: string;
  statusAutoRunning: string;
  statusMicRunning: string;
  statusMicOneComplete: string;
  statusMicIncomplete: string;
  statusNotifGranted: string;
  reminderBannerPrefix: string;
  reminderBannerSuffix: string;
  reminderTestLabel: string;

  // Profile & Welcome
  welcomeTitle: string;
  welcomeDesc: string;
  yourNameLabel: string;
  yourCityLabel: string;
  namePlaceholder: string;
  cityPlaceholder: string;
  nameRequiredError: string;
  startChantingBtn: string;
  editProfileTitle: string;
  saveProfileBtn: string;
  welcomeGreeting: string;

  // Side Drawer
  drawerEditProfile: string;
  drawerHistory: string;
  drawerSettings: string;
  drawerSuggestions: string;
  drawerTutorial: string;
  drawerAbout: string;
  drawerPartner: string;
  drawerPrivacy: string;
  drawerContact: string;
  drawerLanguage: string;
  drawerRate: string;
  drawerLogout: string;
  vibrationLabel: string;
  vibrationDesc: string;

  // Mantra Modal
  selectMantraTitle: string;
  addNewMantraTitle: string;
  editMantraTitle: string;
  allMantrasTab: string;
  favouritesTab: string;
  noFavouritesHint: string;
  mantraNameInputLabel: string;
  mantraNamePlaceholder: string;
  mantraChantInputLabel: string;
  mantraChantPlaceholder: string;
  mantraNameRequired: string;
  saveMantraBtn: string;

  // Target Modal
  setTargetTitle: string;
  customTargetLabel: string;
  approxMalasPrefix: string;
  jaapWord: string;
  malaWord: string;
  meritWord: string;
  confirmBtn: string;
  invalidTargetError: string;

  // Mala Selector Modal
  chooseMalaTitle: string;
  chooseMalaSubtitle: string;
  malaNames: Record<MalaType, string>;
  malaSubtitles: Record<MalaType, string>;
  malaDeities: Record<MalaType, string>;

  // Celebration Modal
  targetCompletedTitle: string;
  malaCompletedTitle: string;
  targetCompletedDesc: (target: number) => string;
  malaCompletedDesc: (malas: number) => string;
  totalTimeTakenLabel: string;
  bonusMeritEarned: (bonus: number) => string;
  setNewTargetBtn: string;
  continueJaapBtn: string;

  // Leaderboard & Stats
  topDevoteesTab: string;
  myStatsTab: string;
  leaderboardTitle: string;
  filterToday: string;
  filterWeek: string;
  filterMonth: string;
  emptyLeaderboardTitle: string;
  emptyLeaderboardDesc: string;
  youTag: string;
  todayJaapInline: (count: number) => string;
  myPerformanceTitle: string;
  kpiOverallRank: string;
  kpiTodayRank: string;
  kpiTotalMerit: string;
  kpiTotalMalas: string;
  kpiTotalJaap: string;
  kpiTodayJaap: string;
  kpiCurrentStreak: string;
  kpiBestStreak: string;
  kpiStreakBonus: string;
  daysUnit: string;
  thisWeekTitle: string;
  streakActiveMsg: (days: number) => string;
  streakEmptyMsg: string;
  activityCalendarTitle: string;
  selectedDatePrefix: string;
  noDateRecordMsg: string;
  shareCtaBtn: string;
  recentProgressTitle: string;
  periodCol: string;
  thisWeekRow: string;
  thisMonthRow: string;
  keepGoingTitle: string;
  keepGoingDesc: string;

  // History Screen
  historyTitle: string;
  historySubtitle: string;
  addNewJaapBtn: string;
  emptyHistoryTitle: string;
  emptyHistoryDesc: string;
  completedJaapLabel: string;
  totalTimeLabel: string;
  resumeBtn: string;
  addNewJaapModalTitle: string;
  chooseMantraLabel: string;
  jaapTargetFieldLabel: string;
  alreadyDoneLabel: string;
  addAndStartBtn: string;

  // Settings Screen
  settingsTitle: string;
  settingsSubtitle: string;
  languageSectionTitle: string;
  languageSectionDesc: string;
  profileCardSubtitle: string;
  remindersTitle: string;
  remindersSubtitle: string;
  testAlarmBtn: string;
  addReminderBtn: string;
  notifGrantedTitle: string;
  notifDeniedTitle: string;
  notifUnsupportedTitle: string;
  notifPromptTitle: string;
  notifGrantedDesc: string;
  notifPromptDesc: string;
  allowAlarmBtn: string;
  pickTimeLabel: string;
  reminderLabelField: string;
  reminderDefaultLabel: string;
  reminderPlaceholder: string;
  saveReminderBtn: string;
  noRemindersMsg: string;
  dailyRepeatSuffix: string;
  themeSectionTitle: string;
  themeSectionSubtitle: string;
  themeNames: Record<ThemeId, string>;
  themeDescs: Record<ThemeId, string>;
  clickSoundTitle: string;
  clickSoundSubtitle: string;
  clickSoundLabels: Record<ClickSoundId, string>;
  clickSoundDescs: Record<ClickSoundId, string>;
  tutorialRowTitle: string;
  tutorialRowSub: string;
  contactRowTitle: string;
  shareRowTitle: string;
  shareRowSub: string;
  privacyRowTitle: string;
  privacyRowSub: string;
  aboutRowTitle: string;
  aboutRowSub: string;

  // Info Dialogs
  suggestionsTitle: string;
  partnerTitle: string;
  rateTitle: string;
  logoutConfirmTitle: string;
  logoutConfirmDesc: (name: string) => string;
  confirmLogoutBtn: string;
  sendMessageBtn: string;
  messagePlaceholder: string;
  contactOptionalPlaceholder: string;
  suggestionsHint: string;
  partnerHint: string;
  contactHint: string;
  suggestionsSuccess: string;
  partnerSuccess: string;
  contactSuccess: string;
  rateDesc: string;
  submitRatingBtn: string;
  ratingSuccess: (stars: number) => string;
  tutorialSteps: { step: string; desc: string }[];

  // Share Modal
  shareModalTitle: string;
  shareMeritNote: string;
  shareWhatsappBtn: string;
  copyMessageBtn: string;
  copiedBtn: string;
  otherAppsShareBtn: string;

  // Legal Pages & PWA
  privacyPageTitle: string;
  aboutPageTitle: string;
  legalSubtitle: string;
  copyPrivacyLink: string;
  linkCopied: string;
  deleteAllLocalDataBtn: string;
  confirmDeleteAllDataBtn: string;
  installCardTitle: string;
  installCardSub: string;
  installGuideTitle: string;
  understoodBtn: string;
  offlineToastMsg: string;

  // Calendar & Duration units
  months: string[];
  weekdaysShort: string[];
  hrUnit: string;
  minUnit: string;
  secUnit: string;
}
