import React, { useState } from 'react';
import {
  ArrowLeft,
  Bell,
  BellRing,
  BookOpen,
  Check,
  Info,
  Languages,
  Mail,
  Palette,
  Pin,
  Plus,
  Share2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trash2,
  UserPen,
  Volume2,
} from 'lucide-react';
import { ALL_MALA_TYPES, getOrderedMalaTypes, THEME_OPTIONS } from '../data/defaults';
import { LANGUAGE_OPTIONS, useLanguage } from '../i18n/LanguageContext';
import { AppSettings, ClickSoundId, JaapReminder, MalaType, ThemeId, UserProfile } from '../types';
import { formatTime24To12 } from '../utils/dateStats';
import { playBeadClickSound, triggerHaptic } from '../utils/soundEngine';
import { BeadVisual } from './DigitalMala';
import { PWAInstallButton } from './PWAControls';

interface SettingsScreenProps {
  profile: UserProfile;
  settings: AppSettings;
  selectedMala: MalaType;
  pinnedMalas: MalaType[];
  onSelectMala: (mala: MalaType) => void;
  onTogglePinMala: (mala: MalaType) => void;
  reminders: JaapReminder[];
  notificationPermission: NotificationPermission | 'unsupported';
  onRequestNotificationPermission: () => void;
  onAddReminder: (time: string, label: string) => void;
  onToggleReminder: (id: string) => void;
  onDeleteReminder: (id: string) => void;
  onTestReminder: () => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onOpenEditProfile: () => void;
  onOpenTutorial: () => void;
  onOpenContact: () => void;
  onOpenShare: () => void;
  onOpenPrivacy: () => void;
  onOpenAbout: () => void;
  onOpenAlarmModal?: () => void;
  onBack: () => void;
}

const CLICK_SOUND_IDS: ClickSoundId[] = ['bell', 'drum', 'tick', 'silent'];

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  profile,
  settings,
  selectedMala,
  pinnedMalas,
  onSelectMala,
  onTogglePinMala,
  reminders,
  notificationPermission,
  onRequestNotificationPermission,
  onAddReminder,
  onToggleReminder,
  onDeleteReminder,
  onTestReminder,
  onUpdateSettings,
  onOpenEditProfile,
  onOpenTutorial,
  onOpenContact,
  onOpenShare,
  onOpenPrivacy,
  onOpenAbout,
  onOpenAlarmModal,
  onBack,
}) => {
  const { t, lang, setLang } = useLanguage();
  const [showAddReminder, setShowAddReminder] = useState(false);
  const [newTime, setNewTime] = useState('06:30');
  const [newLabel, setNewLabel] = useState('');

  const handleSaveReminder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTime) return;
    onAddReminder(newTime, newLabel.trim() || t.reminderDefaultLabel);
    setShowAddReminder(false);
    setNewLabel('');
  };

  return (
    <div className="relative z-10 max-w-3xl mx-auto px-4 pt-4 pb-24 space-y-5">
      {/* Header */}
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
          <h2 className="text-xl font-bold font-serif">{t.settingsTitle}</h2>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            {t.settingsSubtitle}
          </p>
        </div>
      </div>

      {/* Quick Profile Edit Card */}
      <section
        className="rounded-2xl border px-4 sm:px-5 py-4 flex items-center justify-between gap-3"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-strong)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
            style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-primary)' }}
          >
            <UserPen className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-sm sm:text-base font-bold truncate">
              {profile.name || t.devoteeFallback}
              {profile.city ? ` (${profile.city})` : ''}
            </div>
            <div className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
              {t.profileCardSubtitle}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenEditProfile}
          className="px-3.5 py-2 rounded-xl text-xs font-bold text-white shrink-0 min-h-[38px]"
          style={{ backgroundColor: 'var(--accent-primary)' }}
        >
          {t.editLabel}
        </button>
      </section>

      {/* ==================== 9-LANGUAGE SELECTOR SECTION ==================== */}
      <section
        className="rounded-3xl border p-4 sm:p-5 space-y-3.5"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-strong)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <div className="flex items-center gap-2.5">
          <Languages className="w-5 h-5" style={{ color: 'var(--accent-primary)' }} />
          <div>
            <h3 className="text-base font-bold">{t.languageSectionTitle}</h3>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {t.languageSectionDesc}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {LANGUAGE_OPTIONS.map((opt) => {
            const active = lang === opt.code;
            return (
              <button
                key={opt.code}
                type="button"
                onClick={() => setLang(opt.code)}
                className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-2xl border text-left transition-all active:scale-[0.98] min-h-[50px]"
                style={{
                  backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-surface-soft)',
                  borderColor: active ? 'var(--accent-primary)' : 'var(--border-subtle)',
                }}
              >
                <div className="min-w-0">
                  <div className="text-sm font-bold truncate">{opt.nativeName}</div>
                  <div className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                    {opt.englishName}
                  </div>
                </div>
                {active && (
                  <Check className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-primary)' }} />
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* In-App PWA Install Card */}
      <PWAInstallButton variant="card" />

      {/* ==================== JAAP REMINDERS & ALARMS SECTION ==================== */}
      <section
        className="rounded-3xl border p-4 sm:p-5 space-y-4"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-strong)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <BellRing className="w-5 h-5" style={{ color: 'var(--accent-primary)' }} />
            <div>
              <h3 className="text-base font-bold">{t.remindersTitle}</h3>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {t.remindersSubtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onTestReminder}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold min-h-[38px] whitespace-nowrap transition-transform active:scale-95"
              style={{
                backgroundColor: 'var(--bg-surface-soft)',
                borderColor: 'var(--border-strong)',
                color: 'var(--accent-soft-text)',
              }}
            >
              <Bell className="w-3.5 h-3.5" />
              <span>{t.testAlarmBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (onOpenAlarmModal) {
                  onOpenAlarmModal();
                } else {
                  setShowAddReminder((v) => !v);
                }
              }}
              className="flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold text-white min-h-[38px] whitespace-nowrap transition-transform active:scale-95"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t.addReminderBtn}</span>
            </button>
          </div>
        </div>

        {/* Browser Notification / Alarm Permission Row */}
        <div
          className="rounded-2xl p-3.5 border flex flex-wrap items-center justify-between gap-3"
          style={{
            backgroundColor: 'var(--bg-surface-soft)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="text-xs leading-snug flex-1 min-w-[180px]">
            <div className="font-bold" style={{ color: 'var(--text-primary)' }}>
              {notificationPermission === 'granted'
                ? t.notifGrantedTitle
                : notificationPermission === 'denied'
                  ? t.notifDeniedTitle
                  : notificationPermission === 'unsupported'
                    ? t.notifUnsupportedTitle
                    : t.notifPromptTitle}
            </div>
            <div className="mt-0.5" style={{ color: 'var(--text-muted)' }}>
              {notificationPermission === 'granted' ? t.notifGrantedDesc : t.notifPromptDesc}
            </div>
          </div>

          {notificationPermission !== 'granted' && notificationPermission !== 'unsupported' && (
            <button
              type="button"
              onClick={onRequestNotificationPermission}
              className="px-3.5 py-2 rounded-xl text-xs font-bold text-white min-h-[38px] whitespace-nowrap"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              {t.allowAlarmBtn}
            </button>
          )}
        </div>

        {/* Inline Add Reminder Form */}
        {showAddReminder && (
          <form
            onSubmit={handleSaveReminder}
            className="rounded-2xl border p-4 space-y-3"
            style={{
              backgroundColor: 'var(--accent-soft)',
              borderColor: 'var(--accent-primary)',
            }}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1" style={{ color: 'var(--text-secondary)' }}>
                  {t.pickTimeLabel}
                </label>
                <input
                  type="time"
                  required
                  value={newTime}
                  onChange={(e) => setNewTime(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border text-base font-mono font-bold"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1" style={{ color: 'var(--text-secondary)' }}>
                  {t.reminderLabelField}
                </label>
                <input
                  type="text"
                  value={newLabel}
                  onChange={(e) => setNewLabel(e.target.value)}
                  placeholder={t.reminderPlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddReminder(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold border min-h-[38px]"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-secondary)',
                }}
              >
                {t.cancelLabel}
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-xs font-bold text-white min-h-[38px]"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                {t.saveReminderBtn}
              </button>
            </div>
          </form>
        )}

        {/* Saved Reminders List */}
        {reminders.length === 0 ? (
          <p className="text-xs text-center py-3" style={{ color: 'var(--text-muted)' }}>
            {t.noRemindersMsg}
          </p>
        ) : (
          <div className="space-y-2.5">
            {reminders.map((rem) => (
              <div
                key={rem.id}
                className="rounded-2xl border px-4 py-3 flex items-center justify-between gap-3"
                style={{
                  backgroundColor: rem.enabled ? 'var(--accent-soft)' : 'var(--bg-surface-soft)',
                  borderColor: rem.enabled ? 'var(--accent-primary)' : 'var(--border-subtle)',
                }}
              >
                <div className="min-w-0">
                  <div className="text-base font-bold font-mono tabular-nums">
                    {formatTime24To12(rem.time)}
                  </div>
                  <div className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>
                    {rem.label} · {t.dailyRepeatSuffix}
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={rem.enabled}
                    onClick={() => onToggleReminder(rem.id)}
                    className="relative w-12 h-7 rounded-full transition-colors shrink-0"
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

                  <button
                    type="button"
                    onClick={() => onDeleteReminder(rem.id)}
                    className="w-9 h-9 rounded-xl flex items-center justify-center text-rose-500 hover:bg-rose-500/10"
                    aria-label={t.deleteLabel}
                    title={t.deleteLabel}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ==================== DIGITAL MALA SELECTOR (21 SACRED MALAS + PIN TO TOP) ==================== */}
      <section
        className="rounded-3xl border p-4 sm:p-5 space-y-3.5"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-strong)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-5 h-5 shrink-0" style={{ color: 'var(--accent-primary)' }} />
            <div>
              <h3 className="text-base font-bold">{t.chooseMalaTitle}</h3>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {lang === 'en'
                  ? `${ALL_MALA_TYPES.length} Sacred Malas · Active: ${t.malaNames[selectedMala]}`
                  : `${ALL_MALA_TYPES.length} पवित्र मालाएँ · वर्तमान: ${t.malaNames[selectedMala]}`}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {getOrderedMalaTypes(pinnedMalas).map((id) => {
            const active = selectedMala === id;
            const isPinned = pinnedMalas.includes(id);
            return (
              <div
                key={id}
                className="flex items-center gap-2 p-3 rounded-2xl border transition-all"
                style={{
                  backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-surface-soft)',
                  borderColor: active || isPinned ? 'var(--accent-primary)' : 'var(--border-subtle)',
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    onSelectMala(id);
                    triggerHaptic(settings.vibrationEnabled, 14);
                  }}
                  className="flex-1 min-w-0 flex items-center gap-3 text-left active:scale-[0.98] transition-transform"
                >
                  <div className="shrink-0">
                    <BeadVisual malaType={id} size={46} isFocal={active} theme={settings.theme} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-bold truncate">{t.malaNames[id]}</span>
                      {active && (
                        <span
                          className="w-4.5 h-4.5 rounded-full flex items-center justify-center text-white shrink-0"
                          style={{ backgroundColor: 'var(--accent-primary)' }}
                        >
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] leading-snug line-clamp-2 mt-0.5" style={{ color: 'var(--text-muted)' }}>
                      {t.malaDeities[id]}
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onTogglePinMala(id);
                  }}
                  className="flex flex-col items-center justify-center gap-0.5 px-2 py-1.5 rounded-xl border text-[10px] font-bold shrink-0 transition-all active:scale-95 min-w-[54px] min-h-[42px]"
                  style={
                    isPinned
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
                  aria-pressed={isPinned}
                  aria-label={
                    isPinned
                      ? lang === 'en'
                        ? `Unpin ${t.malaNames[id]}`
                        : `${t.malaNames[id]} को अनपिन करें`
                      : lang === 'en'
                        ? `Pin ${t.malaNames[id]} to top`
                        : `${t.malaNames[id]} को ऊपर पिन करें`
                  }
                  title={
                    isPinned
                      ? lang === 'en'
                        ? 'Unpin from top'
                        : 'पिन हटाएं'
                      : lang === 'en'
                        ? 'Pin to top'
                        : 'ऊपर पिन करें'
                  }
                >
                  <Pin className={`w-3.5 h-3.5 ${isPinned ? 'fill-current' : ''}`} />
                  <span className="whitespace-nowrap">
                    {isPinned
                      ? lang === 'en'
                        ? 'Pinned'
                        : 'पिन है'
                      : lang === 'en'
                        ? 'Pin'
                        : 'पिन करें'}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* 1. App Theme Selector (4 Themes) */}
      <section
        className="rounded-3xl border p-4 sm:p-5 space-y-3.5"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-strong)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <div className="flex items-center gap-2.5">
          <Palette className="w-5 h-5" style={{ color: 'var(--accent-primary)' }} />
          <div>
            <h3 className="text-base font-bold">{t.themeSectionTitle}</h3>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {t.themeSectionSubtitle}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {THEME_OPTIONS.map((opt) => {
            const active = settings.theme === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onUpdateSettings({ theme: opt.id as ThemeId })}
                className="flex items-center gap-3.5 p-3.5 rounded-2xl border text-left transition-all active:scale-[0.98]"
                style={{
                  backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-surface-soft)',
                  borderColor: active ? 'var(--accent-primary)' : 'var(--border-subtle)',
                }}
              >
                <div
                  className="w-11 h-11 rounded-xl border-2 flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: opt.previewBg,
                    borderColor: opt.previewBorder,
                  }}
                >
                  <span
                    className="w-5 h-5 rounded-full"
                    style={{ backgroundColor: opt.previewAccent }}
                  />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="text-sm font-bold truncate">{t.themeNames[opt.id]}</div>
                  <div className="text-[11px] leading-snug mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    {t.themeDescs[opt.id]}
                  </div>
                </div>

                {active && (
                  <span
                    className="w-6 h-6 rounded-full flex items-center justify-center text-white shrink-0"
                    style={{ backgroundColor: 'var(--accent-primary)' }}
                  >
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Button Click Sound Selector */}
      <section
        className="rounded-3xl border p-4 sm:p-5 space-y-3"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-strong)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <div className="flex items-center gap-2.5">
          <Volume2 className="w-5 h-5" style={{ color: 'var(--accent-primary)' }} />
          <div>
            <h3 className="text-base font-bold">{t.clickSoundTitle}</h3>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {t.clickSoundSubtitle}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {CLICK_SOUND_IDS.map((id) => {
            const active = settings.clickSound === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  onUpdateSettings({ clickSound: id });
                  playBeadClickSound(id, settings.voiceVolume);
                }}
                className="flex items-center justify-between gap-2 p-3.5 rounded-2xl border text-left transition-all"
                style={{
                  backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-surface-soft)',
                  borderColor: active ? 'var(--accent-primary)' : 'var(--border-subtle)',
                }}
              >
                <div className="min-w-0">
                  <div className="text-sm font-bold">{t.clickSoundLabels[id]}</div>
                  <div className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    {t.clickSoundDescs[id]}
                  </div>
                </div>
                {active && (
                  <Check className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-primary)' }} />
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Vibration Toggle */}
      <section
        className="rounded-2xl border px-5 py-4 flex items-center justify-between gap-4"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-strong)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <div className="flex items-center gap-3">
          <Smartphone className="w-5 h-5 shrink-0" style={{ color: 'var(--accent-primary)' }} />
          <div>
            <div className="text-sm sm:text-base font-bold">{t.vibrationLabel}</div>
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {t.vibrationDesc}
            </div>
          </div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={settings.vibrationEnabled}
          onClick={() => {
            const nextVal = !settings.vibrationEnabled;
            onUpdateSettings({ vibrationEnabled: nextVal });
            if (nextVal) {
              triggerHaptic(true, 22);
            }
          }}
          className="relative w-12 h-7 rounded-full transition-colors shrink-0"
          style={{
            backgroundColor: settings.vibrationEnabled ? 'var(--accent-primary)' : 'var(--border-strong)',
          }}
        >
          <span
            className={`block w-5.5 h-5.5 rounded-full bg-white shadow transition-transform ${
              settings.vibrationEnabled ? 'translate-x-6' : 'translate-x-0.5'
            }`}
          />
        </button>
      </section>

      {/* 4. Tutorial, Contact Us, Share, Legal Pages */}
      <div className="space-y-2.5">
        {[
          {
            label: t.tutorialRowTitle,
            sub: t.tutorialRowSub,
            icon: <BookOpen className="w-5 h-5" style={{ color: 'var(--accent-primary)' }} />,
            onClick: onOpenTutorial,
          },
          {
            label: t.contactRowTitle,
            sub: 'rinkugoyal922@gmail.com · WhatsApp: 9802844309',
            icon: <Mail className="w-5 h-5" style={{ color: 'var(--accent-primary)' }} />,
            onClick: onOpenContact,
          },
          {
            label: t.shareRowTitle,
            sub: t.shareRowSub,
            icon: <Share2 className="w-5 h-5" style={{ color: 'var(--accent-primary)' }} />,
            onClick: onOpenShare,
          },
          {
            label: t.privacyRowTitle,
            sub: t.privacyRowSub,
            icon: <ShieldCheck className="w-5 h-5" style={{ color: 'var(--accent-primary)' }} />,
            onClick: onOpenPrivacy,
          },
          {
            label: t.aboutRowTitle,
            sub: t.aboutRowSub,
            icon: <Info className="w-5 h-5" style={{ color: 'var(--accent-primary)' }} />,
            onClick: onOpenAbout,
          },
        ].map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={item.onClick}
            className="w-full rounded-2xl border px-5 py-4 flex items-center justify-between gap-3 text-left transition-transform active:scale-[0.99] min-h-[60px]"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-strong)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <div className="flex items-center gap-3.5 min-w-0">
              {item.icon}
              <div className="min-w-0">
                <div className="text-sm sm:text-base font-bold">{item.label}</div>
                <div className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                  {item.sub}
                </div>
              </div>
            </div>
            <span className="text-lg font-bold" style={{ color: 'var(--text-muted)' }}>
              ›
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};
