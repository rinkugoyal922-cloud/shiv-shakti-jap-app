import React, { useEffect, useState } from 'react';
import { Check, CheckCircle2, Star, X } from 'lucide-react';
import { LANGUAGE_OPTIONS, useLanguage } from '../i18n/LanguageContext';
import { AppLanguage, UserProfile } from '../types';
import { DrawerDialogType } from './SideDrawer';

interface InfoDialogsProps {
  activeDialog: DrawerDialogType | null;
  profile: UserProfile;
  language: AppLanguage;
  onUpdateProfile: (name: string, city: string) => void;
  onChangeLanguage: (lang: AppLanguage) => void;
  onConfirmLogout: () => void;
  onClose: () => void;
}

export const InfoDialogs: React.FC<InfoDialogsProps> = ({
  activeDialog,
  profile,
  language,
  onUpdateProfile,
  onChangeLanguage,
  onConfirmLogout,
  onClose,
}) => {
  const { t } = useLanguage();
  const [nameInput, setNameInput] = useState(profile.name);
  const [cityInput, setCityInput] = useState(profile.city);
  const [messageText, setMessageText] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [rating, setRating] = useState(5);
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);

  useEffect(() => {
    setNameInput(profile.name);
    setCityInput(profile.city);
    setMessageText('');
    setContactEmail('');
    setSubmittedNotice(null);
  }, [activeDialog, profile]);

  if (!activeDialog) return null;

  const titles: Record<DrawerDialogType, string> = {
    profile: t.editProfileTitle,
    suggestions: t.suggestionsTitle,
    tutorial: t.drawerTutorial,
    about: t.aboutPageTitle,
    partner: t.partnerTitle,
    privacy: t.privacyPageTitle,
    contact: t.contactRowTitle,
    language: t.selectLanguageTitle,
    rate: t.rateTitle,
    logout: t.logoutConfirmTitle,
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim()) return;
    onUpdateProfile(nameInput.trim(), cityInput.trim() || t.indiaFallback);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl border overflow-hidden max-h-[88vh] flex flex-col"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-primary)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-5 py-4 border-b"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <h2 className="text-lg sm:text-xl font-bold font-serif">{titles[activeDialog]}</h2>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-full flex items-center justify-center"
            style={{ backgroundColor: 'var(--bg-surface-soft)', color: 'var(--text-secondary)' }}
            aria-label={t.closeLabel}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4 text-sm leading-relaxed">
          {submittedNotice ? (
            <div className="py-6 text-center space-y-3">
              <CheckCircle2 className="w-12 h-12 mx-auto text-emerald-500" />
              <p className="text-base font-bold">{submittedNotice}</p>
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2.5 rounded-xl font-bold text-white"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                {t.okLabel}
              </button>
            </div>
          ) : (
            <>
              {activeDialog === 'profile' && (
                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                      {t.yourNameLabel}
                    </label>
                    <input
                      type="text"
                      required
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      placeholder={t.namePlaceholder}
                      className="w-full px-4 py-3 rounded-xl border text-base"
                      style={{
                        backgroundColor: 'var(--bg-surface-soft)',
                        borderColor: 'var(--border-strong)',
                        color: 'var(--text-primary)',
                      }}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                      {t.yourCityLabel}
                    </label>
                    <input
                      type="text"
                      value={cityInput}
                      onChange={(e) => setCityInput(e.target.value)}
                      placeholder={t.cityPlaceholder}
                      className="w-full px-4 py-3 rounded-xl border text-base"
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
                    {t.saveProfileBtn}
                  </button>
                </form>
              )}

              {activeDialog === 'tutorial' && (
                <div className="space-y-3">
                  {t.tutorialSteps.map((item) => (
                    <div
                      key={item.step}
                      className="p-3.5 rounded-2xl border"
                      style={{
                        backgroundColor: 'var(--bg-surface-soft)',
                        borderColor: 'var(--border-subtle)',
                      }}
                    >
                      <div className="font-bold text-sm" style={{ color: 'var(--accent-soft-text)' }}>
                        {item.step}
                      </div>
                      <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                        {item.desc}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {(activeDialog === 'suggestions' || activeDialog === 'contact' || activeDialog === 'partner') && (
                <div className="space-y-3.5">
                  <div
                    className="p-3 rounded-xl border text-xs space-y-1"
                    style={{
                      backgroundColor: 'var(--bg-surface-soft)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <div>
                      <strong>Email:</strong>{' '}
                      <a href="mailto:rinkugoyal922@gmail.com" className="underline" style={{ color: 'var(--accent-soft-text)' }}>
                        rinkugoyal922@gmail.com
                      </a>
                    </div>
                    <div>
                      <strong>Phone / WhatsApp:</strong>{' '}
                      <a href="tel:+919802844309" className="underline" style={{ color: 'var(--accent-soft-text)' }}>
                        9802844309
                      </a>
                    </div>
                  </div>
                  <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    {activeDialog === 'partner'
                      ? t.partnerHint
                      : activeDialog === 'contact'
                        ? t.contactHint
                        : t.suggestionsHint}
                  </p>
                  <input
                    type="text"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder={t.contactOptionalPlaceholder}
                    className="w-full px-4 py-3 rounded-xl border text-sm"
                    style={{
                      backgroundColor: 'var(--bg-surface-soft)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--text-primary)',
                    }}
                  />
                  <textarea
                    rows={4}
                    required
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    placeholder={t.messagePlaceholder}
                    className="w-full px-4 py-3 rounded-xl border text-sm resize-none"
                    style={{
                      backgroundColor: 'var(--bg-surface-soft)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--text-primary)',
                    }}
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <a
                      href={
                        messageText.trim()
                          ? `https://wa.me/919802844309?text=${encodeURIComponent(
                              `शिव शक्ति जप (${titles[activeDialog]})\nनाम: ${profile.name || 'भक्त'}${
                                contactEmail.trim() ? `\nसंपर्क: ${contactEmail.trim()}` : ''
                              }\nसंदेश:\n${messageText.trim()}`
                            )}`
                          : '#'
                      }
                      target={messageText.trim() ? '_blank' : undefined}
                      rel={messageText.trim() ? 'noopener noreferrer' : undefined}
                      onClick={(e) => {
                        if (!messageText.trim()) {
                          e.preventDefault();
                          return;
                        }
                        setSubmittedNotice(
                          activeDialog === 'suggestions'
                            ? t.suggestionsSuccess
                            : activeDialog === 'partner'
                              ? t.partnerSuccess
                              : t.contactSuccess
                        );
                      }}
                      className="py-3 px-4 rounded-2xl font-bold text-xs sm:text-sm text-white bg-[#25D366] hover:bg-[#1ebe5d] flex items-center justify-center min-h-[46px]"
                    >
                      WhatsApp · {t.sendMessageBtn}
                    </a>
                    <a
                      href={
                        messageText.trim()
                          ? `mailto:rinkugoyal922@gmail.com?subject=${encodeURIComponent(
                              `शिव शक्ति जप - ${titles[activeDialog]}`
                            )}&body=${encodeURIComponent(
                              `नाम: ${profile.name || 'भक्त'}${
                                contactEmail.trim() ? `\nसंपर्क: ${contactEmail.trim()}` : ''
                              }\n\nसंदेश:\n${messageText.trim()}`
                            )}`
                          : '#'
                      }
                      onClick={(e) => {
                        if (!messageText.trim()) {
                          e.preventDefault();
                          return;
                        }
                        setSubmittedNotice(
                          activeDialog === 'suggestions'
                            ? t.suggestionsSuccess
                            : activeDialog === 'partner'
                              ? t.partnerSuccess
                              : t.contactSuccess
                        );
                      }}
                      className="py-3 px-4 rounded-2xl font-bold text-xs sm:text-sm text-white flex items-center justify-center min-h-[46px]"
                      style={{ backgroundColor: 'var(--accent-primary)' }}
                    >
                      Email · {t.sendMessageBtn}
                    </a>
                  </div>
                </div>
              )}

              {activeDialog === 'language' && (
                <div className="space-y-3">
                  <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    {t.selectLanguageSubtitle}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {LANGUAGE_OPTIONS.map((opt) => {
                      const active = language === opt.code;
                      return (
                        <button
                          key={opt.code}
                          type="button"
                          onClick={() => {
                            onChangeLanguage(opt.code);
                            onClose();
                          }}
                          className="p-3.5 rounded-2xl border text-left font-bold flex items-center justify-between"
                          style={{
                            backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-surface-soft)',
                            borderColor: active ? 'var(--accent-primary)' : 'var(--border-subtle)',
                          }}
                        >
                          <div>
                            <div className="text-sm font-bold">{opt.nativeName}</div>
                            <div className="text-[11px] font-normal" style={{ color: 'var(--text-muted)' }}>
                              {opt.englishName}
                            </div>
                          </div>
                          {active && <Check className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {activeDialog === 'rate' && (
                <div className="text-center space-y-4 py-2">
                  <p style={{ color: 'var(--text-secondary)' }}>{t.rateDesc}</p>
                  <div className="flex items-center justify-center gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        className="w-12 h-12 rounded-full flex items-center justify-center transition-transform active:scale-90"
                        aria-label={`${star} stars`}
                      >
                        <Star
                          className="w-9 h-9"
                          fill={star <= rating ? '#F59E0B' : 'none'}
                          stroke={star <= rating ? '#F59E0B' : 'var(--text-muted)'}
                        />
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setSubmittedNotice(t.ratingSuccess(rating))}
                    className="w-full py-3.5 rounded-2xl font-bold text-white min-h-[48px]"
                    style={{ backgroundColor: 'var(--accent-primary)' }}
                  >
                    {t.submitRatingBtn}
                  </button>
                </div>
              )}

              {activeDialog === 'logout' && (
                <div className="space-y-4">
                  <p style={{ color: 'var(--text-secondary)' }}>
                    {t.logoutConfirmDesc(profile.name || t.devoteeFallback)}
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={onClose}
                      className="py-3 rounded-xl font-bold min-h-[48px]"
                      style={{
                        backgroundColor: 'var(--bg-surface-soft)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      {t.cancelLabel}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onConfirmLogout();
                        onClose();
                      }}
                      className="py-3 rounded-xl font-bold text-white bg-rose-600 min-h-[48px]"
                    >
                      {t.confirmLogoutBtn}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
