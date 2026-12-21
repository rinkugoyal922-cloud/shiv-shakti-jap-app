import React, { useState } from 'react';
import { Languages } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { BrandMalaEmblem } from './BrandMark';

interface WelcomeModalProps {
  isOpen: boolean;
  onComplete: (name: string, city: string) => void;
}

export const WelcomeModal: React.FC<WelcomeModalProps> = ({ isOpen, onComplete }) => {
  const { t, languageOption, openLanguageModal } = useLanguage();
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanCity = city.trim() || t.indiaFallback;
    if (!cleanName) {
      setError(t.nameRequiredError);
      return;
    }
    onComplete(cleanName, cleanCity);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
      <div
        className="w-full max-w-md rounded-3xl border p-6 sm:p-7 space-y-5 shadow-2xl"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-strong)',
          color: 'var(--text-primary)',
        }}
      >
        <div className="flex justify-end">
          <button
            type="button"
            onClick={openLanguageModal}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-bold"
            style={{
              backgroundColor: 'var(--bg-surface-soft)',
              borderColor: 'var(--border-strong)',
              color: 'var(--accent-soft-text)',
            }}
          >
            <Languages className="w-3.5 h-3.5" />
            <span>{languageOption.nativeName}</span>
          </button>
        </div>

        <div className="text-center space-y-2">
          <div className="flex justify-center">
            <BrandMalaEmblem size={56} />
          </div>
          <h2 className="text-2xl font-bold font-serif" style={{ color: 'var(--accent-soft-text)' }}>
            {t.welcomeTitle}
          </h2>
          <p className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
            {t.appSubtitle}
          </p>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            {t.welcomeDesc}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              {t.yourNameLabel}
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError('');
              }}
              placeholder={t.namePlaceholder}
              className="w-full px-4 py-3.5 rounded-2xl border text-base focus:outline-none"
              style={{
                backgroundColor: 'var(--bg-surface-soft)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
              autoFocus
            />
          </div>

          <div>
            <label className="block text-sm font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              {t.yourCityLabel}
            </label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder={t.cityPlaceholder}
              className="w-full px-4 py-3.5 rounded-2xl border text-base focus:outline-none"
              style={{
                backgroundColor: 'var(--bg-surface-soft)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          {error && <p className="text-xs font-semibold text-rose-500">{error}</p>}

          <button
            type="submit"
            className="w-full py-4 rounded-2xl font-bold text-base text-white shadow-lg transition-transform active:scale-[0.98] min-h-[54px]"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          >
            {t.startChantingBtn}
          </button>
        </form>
      </div>
    </div>
  );
};
