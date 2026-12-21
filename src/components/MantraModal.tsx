import React, { useState } from 'react';
import { Check, Pencil, Plus, Star, Trash2, X } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { Mantra } from '../types';

interface MantraModalProps {
  isOpen: boolean;
  mantras: Mantra[];
  selectedMantraId: string;
  onSelect: (mantraId: string) => void;
  onAdd: (title: string, chantText: string) => void;
  onEdit: (id: string, title: string, chantText: string) => void;
  onDelete: (id: string) => void;
  onToggleFavourite: (id: string) => void;
  onClose: () => void;
}

export const MantraModal: React.FC<MantraModalProps> = ({
  isOpen,
  mantras,
  selectedMantraId,
  onSelect,
  onAdd,
  onEdit,
  onDelete,
  onToggleFavourite,
  onClose,
}) => {
  const { t } = useLanguage();
  const [filterTab, setFilterTab] = useState<'all' | 'fav'>('all');
  const [mode, setMode] = useState<'list' | 'add' | 'edit'>('list');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [titleInput, setTitleInput] = useState('');
  const [chantInput, setChantInput] = useState('');
  const [errorText, setErrorText] = useState('');

  if (!isOpen) return null;

  const filteredMantras =
    filterTab === 'fav' ? mantras.filter((m) => m.isFavourite) : mantras;

  const openAddForm = () => {
    setMode('add');
    setEditingId(null);
    setTitleInput('');
    setChantInput('');
    setErrorText('');
  };

  const openEditForm = (m: Mantra) => {
    setMode('edit');
    setEditingId(m.id);
    setTitleInput(m.title);
    setChantInput(m.chantText);
    setErrorText('');
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = titleInput.trim();
    const cleanChant = (chantInput.trim() || cleanTitle).trim();
    if (!cleanTitle) {
      setErrorText(t.mantraNameRequired);
      return;
    }

    if (mode === 'add') {
      onAdd(cleanTitle, cleanChant);
    } else if (mode === 'edit' && editingId) {
      onEdit(editingId, cleanTitle, cleanChant);
    }
    setMode('list');
    setEditingId(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl border overflow-hidden flex flex-col max-h-[88vh]"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-primary)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag handle */}
        <div className="w-10 h-1.5 rounded-full mx-auto mt-3 mb-1 opacity-40" style={{ backgroundColor: 'var(--text-muted)' }} />

        {/* Header */}
        <div
          className="flex items-center justify-between gap-3 px-5 py-3.5 border-b"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <h2 className="text-xl font-bold font-serif" style={{ color: 'var(--accent-soft-text)' }}>
            {mode === 'list'
              ? t.selectMantraTitle
              : mode === 'add'
                ? t.addNewMantraTitle
                : t.editMantraTitle}
          </h2>
          <div className="flex items-center gap-2">
            {mode === 'list' && (
              <button
                type="button"
                onClick={openAddForm}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-full text-sm font-semibold border transition-colors min-h-[40px] whitespace-nowrap"
                style={{
                  borderColor: 'var(--accent-primary)',
                  color: 'var(--accent-soft-text)',
                  backgroundColor: 'var(--accent-soft)',
                }}
              >
                <Plus className="w-4 h-4" />
                <span>{t.addNewMantraTitle}</span>
              </button>
            )}
            <button
              type="button"
              onClick={mode === 'list' ? onClose : () => setMode('list')}
              className="w-10 h-10 rounded-full flex items-center justify-center hover:opacity-80"
              style={{ backgroundColor: 'var(--bg-surface-soft)', color: 'var(--text-secondary)' }}
              aria-label={t.closeLabel}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {mode === 'list' ? (
          <>
            {/* Filter segmented control */}
            <div className="px-5 pt-3 pb-2">
              <div
                className="grid grid-cols-2 gap-1 p-1 rounded-xl"
                style={{ backgroundColor: 'var(--bg-surface-soft)' }}
              >
                <button
                  type="button"
                  onClick={() => setFilterTab('all')}
                  className="py-2 rounded-lg text-sm font-semibold transition-all min-h-[40px]"
                  style={
                    filterTab === 'all'
                      ? { backgroundColor: 'var(--accent-primary)', color: '#ffffff' }
                      : { color: 'var(--text-secondary)' }
                  }
                >
                  {t.allMantrasTab} ({mantras.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterTab('fav')}
                  className="py-2 rounded-lg text-sm font-semibold transition-all min-h-[40px]"
                  style={
                    filterTab === 'fav'
                      ? { backgroundColor: 'var(--accent-primary)', color: '#ffffff' }
                      : { color: 'var(--text-secondary)' }
                  }
                >
                  {t.favouritesTab} ({mantras.filter((m) => m.isFavourite).length})
                </button>
              </div>
            </div>

            {/* Scrollable Mantra List */}
            <div className="overflow-y-auto divide-y flex-1" style={{ borderColor: 'var(--border-subtle)' }}>
              {filteredMantras.length === 0 ? (
                <div className="px-6 py-10 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
                  {t.noFavouritesHint}
                </div>
              ) : (
                filteredMantras.map((mantra) => {
                  const isSelected = mantra.id === selectedMantraId;
                  return (
                    <div
                      key={mantra.id}
                      className="flex items-center justify-between gap-2 px-5 py-3.5 transition-colors"
                      style={{
                        backgroundColor: isSelected ? 'var(--accent-soft)' : 'transparent',
                        borderColor: 'var(--border-subtle)',
                      }}
                    >
                      {/* Main selectable row */}
                      <button
                        type="button"
                        onClick={() => {
                          onSelect(mantra.id);
                          onClose();
                        }}
                        className="flex-1 text-left min-h-[44px] flex flex-col justify-center pr-2"
                      >
                        <span
                          className="text-base font-semibold leading-snug"
                          style={{
                            color: isSelected ? 'var(--accent-soft-text)' : 'var(--text-primary)',
                          }}
                        >
                          {mantra.title}
                        </span>
                        {mantra.chantText.replace(/[-\s]+/g, ' ').trim() !==
                          mantra.title.replace(/[-\s]+/g, ' ').trim() && (
                          <span
                            className="text-xs mt-0.5 leading-relaxed"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            {mantra.chantText}
                          </span>
                        )}
                      </button>

                      {/* Action buttons: Favourite, Edit, Delete, Selected Check */}
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onToggleFavourite(mantra.id)}
                          className="w-10 h-10 rounded-full flex items-center justify-center transition-transform active:scale-90"
                          title={t.favouritesTab}
                          aria-label={t.favouritesTab}
                        >
                          <Star
                            className="w-4 h-4"
                            fill={mantra.isFavourite ? '#F59E0B' : 'none'}
                            stroke={mantra.isFavourite ? '#F59E0B' : 'var(--text-muted)'}
                          />
                        </button>

                        <button
                          type="button"
                          onClick={() => openEditForm(mantra)}
                          className="w-9 h-9 rounded-full flex items-center justify-center hover:opacity-80"
                          style={{ color: 'var(--text-secondary)' }}
                          title={t.editMantraTitle}
                          aria-label={t.editMantraTitle}
                        >
                          <Pencil className="w-4 h-4" />
                        </button>

                        {mantras.length > 1 && (
                          <button
                            type="button"
                            onClick={() => onDelete(mantra.id)}
                            className="w-9 h-9 rounded-full flex items-center justify-center text-rose-500 hover:bg-rose-500/10"
                            title={t.deleteLabel}
                            aria-label={t.deleteLabel}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}

                        {isSelected && (
                          <span
                            className="w-7 h-7 rounded-full flex items-center justify-center text-white ml-1"
                            style={{ backgroundColor: 'var(--accent-primary)' }}
                            aria-label={t.selectedBadge}
                          >
                            <Check className="w-4 h-4 stroke-[3]" />
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Bottom Close button */}
            <div className="p-4 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
              <button
                type="button"
                onClick={onClose}
                className="w-full py-3 rounded-2xl text-base font-semibold min-h-[48px] transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: 'var(--bg-surface-soft)',
                  color: 'var(--accent-soft-text)',
                }}
              >
                {t.closeLabel}
              </button>
            </div>
          </>
        ) : (
          /* Add / Edit Mantra Form */
          <form onSubmit={handleSaveForm} className="p-5 space-y-4">
            <div>
              <label className="block text-sm font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                {t.mantraNameInputLabel}
              </label>
              <input
                type="text"
                value={titleInput}
                onChange={(e) => setTitleInput(e.target.value)}
                placeholder={t.mantraNamePlaceholder}
                className="w-full px-4 py-3 rounded-xl border text-base focus:outline-none"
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
                {t.mantraChantInputLabel}
              </label>
              <textarea
                rows={3}
                value={chantInput}
                onChange={(e) => setChantInput(e.target.value)}
                placeholder={t.mantraChantPlaceholder}
                className="w-full px-4 py-3 rounded-xl border text-base focus:outline-none resize-none"
                style={{
                  backgroundColor: 'var(--bg-surface-soft)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>

            {errorText && <p className="text-sm text-rose-500 font-medium">{errorText}</p>}

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => setMode('list')}
                className="py-3 rounded-xl font-semibold min-h-[48px]"
                style={{
                  backgroundColor: 'var(--bg-surface-soft)',
                  color: 'var(--text-secondary)',
                }}
              >
                {t.cancelLabel}
              </button>
              <button
                type="submit"
                className="py-3 rounded-xl font-semibold text-white min-h-[48px]"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                {t.saveMantraBtn}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
