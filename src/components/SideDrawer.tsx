import React from 'react';
import {
  ChevronRight,
  Handshake,
  HelpCircle,
  History,
  Info,
  Languages,
  LogOut,
  Mail,
  MessageSquarePlus,
  Pencil,
  Settings,
  ShieldCheck,
  Smartphone,
  Star,
  UserPen,
  X,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { UserProfile } from '../types';
import { BrandMalaEmblem } from './BrandMark';
import { PWAInstallButton } from './PWAControls';

export type DrawerDialogType =
  | 'profile'
  | 'suggestions'
  | 'tutorial'
  | 'about'
  | 'partner'
  | 'privacy'
  | 'contact'
  | 'language'
  | 'rate'
  | 'logout';

interface SideDrawerProps {
  isOpen: boolean;
  profile: UserProfile;
  vibrationEnabled: boolean;
  onToggleVibration: () => void;
  onOpenHistory: () => void;
  onOpenSettings: () => void;
  onOpenPrivacy: () => void;
  onOpenAbout: () => void;
  onOpenLanguage: () => void;
  onOpenDialog: (dialog: DrawerDialogType) => void;
  onClose: () => void;
}

export const SideDrawer: React.FC<SideDrawerProps> = ({
  isOpen,
  profile,
  vibrationEnabled,
  onToggleVibration,
  onOpenHistory,
  onOpenSettings,
  onOpenPrivacy,
  onOpenAbout,
  onOpenLanguage,
  onOpenDialog,
  onClose,
}) => {
  const { t, languageOption } = useLanguage();

  if (!isOpen) return null;

  const menuItems: {
    id: string;
    label: string;
    icon: React.ReactNode;
    onClick: () => void;
    danger?: boolean;
  }[] = [
    {
      id: 'profile',
      label: t.drawerEditProfile,
      icon: <UserPen className="w-5 h-5" />,
      onClick: () => {
        onClose();
        onOpenDialog('profile');
      },
    },
    {
      id: 'language',
      label: `${t.drawerLanguage} (${languageOption.nativeName})`,
      icon: <Languages className="w-5 h-5" />,
      onClick: () => {
        onClose();
        onOpenLanguage();
      },
    },
    {
      id: 'history',
      label: t.drawerHistory,
      icon: <History className="w-5 h-5" />,
      onClick: () => {
        onClose();
        onOpenHistory();
      },
    },
    {
      id: 'settings',
      label: t.drawerSettings,
      icon: <Settings className="w-5 h-5" />,
      onClick: () => {
        onClose();
        onOpenSettings();
      },
    },
    {
      id: 'suggestions',
      label: t.drawerSuggestions,
      icon: <MessageSquarePlus className="w-5 h-5" />,
      onClick: () => {
        onClose();
        onOpenDialog('suggestions');
      },
    },
    {
      id: 'tutorial',
      label: t.drawerTutorial,
      icon: <HelpCircle className="w-5 h-5" />,
      onClick: () => {
        onClose();
        onOpenDialog('tutorial');
      },
    },
    {
      id: 'about',
      label: t.drawerAbout,
      icon: <Info className="w-5 h-5" />,
      onClick: () => {
        onClose();
        onOpenAbout();
      },
    },
    {
      id: 'partner',
      label: t.drawerPartner,
      icon: <Handshake className="w-5 h-5" />,
      onClick: () => {
        onClose();
        onOpenDialog('partner');
      },
    },
    {
      id: 'privacy',
      label: t.drawerPrivacy,
      icon: <ShieldCheck className="w-5 h-5" />,
      onClick: () => {
        onClose();
        onOpenPrivacy();
      },
    },
    {
      id: 'contact',
      label: t.drawerContact,
      icon: <Mail className="w-5 h-5" />,
      onClick: () => {
        onClose();
        onOpenDialog('contact');
      },
    },
    {
      id: 'rate',
      label: t.drawerRate,
      icon: <Star className="w-5 h-5" />,
      onClick: () => {
        onClose();
        onOpenDialog('rate');
      },
    },
    {
      id: 'logout',
      label: t.drawerLogout,
      icon: <LogOut className="w-5 h-5" />,
      onClick: () => {
        onClose();
        onOpenDialog('logout');
      },
      danger: true,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex bg-black/55 backdrop-blur-xs"
      onClick={onClose}
    >
      <aside
        className="w-[86%] max-w-sm h-full flex flex-col border-r overflow-hidden shadow-2xl"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-primary)',
        }}
        onClick={(e) => e.stopPropagation()}
        aria-label={t.openMenuAria}
      >
        {/* Top Greeting Header */}
        <div
          className="relative px-6 pt-6 pb-5 text-center border-b"
          style={{
            backgroundColor: 'var(--bg-surface-soft)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <button
            type="button"
            onClick={onClose}
            className="absolute right-3 top-3 w-10 h-10 rounded-full flex items-center justify-center"
            style={{ color: 'var(--text-secondary)' }}
            aria-label={t.closeMenuAria}
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex justify-center mb-2">
            <BrandMalaEmblem size={46} />
          </div>
          <h2 className="text-2xl font-bold font-serif" style={{ color: 'var(--text-primary)' }}>
            {t.appName}
          </h2>
          <p className="text-xs font-medium mt-0.5" style={{ color: 'var(--text-muted)' }}>
            {t.appSubtitle}
          </p>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenDialog('profile');
            }}
            className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs sm:text-sm font-semibold transition-opacity hover:opacity-85"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-strong)',
              color: 'var(--text-secondary)',
            }}
            title={t.editProfileShort}
          >
            <span className="truncate max-w-[220px]">
              {t.welcomeGreeting} {profile.name || t.devoteeFallback}
              {profile.city ? ` (${profile.city})` : ''}
            </span>
            <Pencil className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent-primary)' }} />
          </button>
        </div>

        {/* Scrollable Menu List */}
        <div className="flex-1 overflow-y-auto divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
          {/* In-App PWA Install Card */}
          <div className="px-4 py-3">
            <PWAInstallButton variant="card" />
          </div>

          {/* Vibration Toggle Row */}
          <div className="flex items-center justify-between px-5 py-4 min-h-[56px]">
            <div className="flex items-center gap-3.5">
              <Smartphone className="w-5 h-5" style={{ color: 'var(--text-primary)' }} />
              <span className="text-sm sm:text-base font-medium">{t.vibrationLabel}</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={vibrationEnabled}
              onClick={onToggleVibration}
              className="relative w-12 h-7 rounded-full transition-colors shrink-0"
              style={{
                backgroundColor: vibrationEnabled ? 'var(--accent-primary)' : 'var(--border-strong)',
              }}
            >
              <span
                className={`block w-5.5 h-5.5 rounded-full bg-white shadow transition-transform ${
                  vibrationEnabled ? 'translate-x-6' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>

          {menuItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              className="w-full flex items-center justify-between px-5 py-3.5 text-left transition-colors hover:opacity-85 min-h-[54px]"
              style={{
                borderColor: 'var(--border-subtle)',
                color: item.danger ? '#dc2626' : 'var(--text-primary)',
              }}
            >
              <span className="flex items-center gap-3.5 min-w-0">
                <span className="shrink-0 opacity-85">{item.icon}</span>
                <span className="text-sm sm:text-base font-medium truncate">{item.label}</span>
              </span>
              <ChevronRight className="w-4 h-4 shrink-0 opacity-55" />
            </button>
          ))}
        </div>
      </aside>
    </div>
  );
};
