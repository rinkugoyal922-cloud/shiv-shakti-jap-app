import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Mic, MicOff, Pencil, Pin, Plus, Star, Trash2, X } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { Mantra } from '../types';

type MicField = 'title' | 'chant';

interface LocalSpeechResultItem {
  transcript?: string;
}

interface LocalSpeechResult {
  isFinal?: boolean;
  length: number;
  [index: number]: LocalSpeechResultItem;
}

interface LocalSpeechEvent {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: LocalSpeechResult;
  };
}

interface LocalSpeechErrorEvent {
  error?: string;
}

interface LocalSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives?: number;
  onresult: ((ev: LocalSpeechEvent) => void) | null;
  onerror: ((ev: LocalSpeechErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type LocalSpeechRecognitionCtor = new () => LocalSpeechRecognition;

function getSpeechCtor(): LocalSpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: LocalSpeechRecognitionCtor;
    webkitSpeechRecognition?: LocalSpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

interface NativeAudioPermissionBridge {
  hasRecordAudioPermission?: () => boolean;
  requestRecordAudio?: () => void;
}

function getNativeAudioBridge(): NativeAudioPermissionBridge | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as { ShivShaktiAudioPermission?: NativeAudioPermissionBridge };
  return win.ShivShaktiAudioPermission || null;
}

interface MantraModalProps {
  isOpen: boolean;
  mantras: Mantra[];
  pinnedMantraIds?: string[];
  selectedMantraId: string;
  onSelect: (mantraId: string) => void;
  onAdd: (title: string, chantText: string) => void;
  onEdit: (id: string, title: string, chantText: string) => void;
  onDelete: (id: string) => void;
  onToggleFavourite: (id: string) => void;
  onTogglePin: (id: string) => void;
  onClose: () => void;
}

export const MantraModal: React.FC<MantraModalProps> = ({
  isOpen,
  mantras,
  pinnedMantraIds = [],
  selectedMantraId,
  onSelect,
  onAdd,
  onEdit,
  onDelete,
  onToggleFavourite,
  onTogglePin,
  onClose,
}) => {
  const { t, lang } = useLanguage();
  const isEn = lang === 'en';
  const [filterTab, setFilterTab] = useState<'all' | 'fav'>('all');
  const [mode, setMode] = useState<'list' | 'add' | 'edit'>('list');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [titleInput, setTitleInput] = useState('');
  const [chantInput, setChantInput] = useState('');
  const [errorText, setErrorText] = useState('');
  const [activeMicField, setActiveMicField] = useState<MicField | null>(null);
  const [micNotice, setMicNotice] = useState<string | null>(null);

  const recognitionRef = useRef<LocalSpeechRecognition | null>(null);
  const activeMicFieldRef = useRef<MicField | null>(null);
  const baseTextRef = useRef('');
  const finalAccumRef = useRef('');
  const restartTimerRef = useRef<number | null>(null);
  const titleInputRef = useRef('');
  const chantInputRef = useRef('');
  const pendingPermissionFieldRef = useRef<MicField | null>(null);

  useEffect(() => {
    titleInputRef.current = titleInput;
  }, [titleInput]);

  useEffect(() => {
    chantInputRef.current = chantInput;
  }, [chantInput]);

  const stopVoiceMic = useCallback(() => {
    activeMicFieldRef.current = null;
    setActiveMicField(null);
    if (restartTimerRef.current !== null) {
      window.clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    const rec = recognitionRef.current;
    recognitionRef.current = null;
    if (rec) {
      rec.onresult = null;
      rec.onerror = null;
      rec.onend = null;
      try {
        rec.stop();
      } catch {
        try {
          rec.abort();
        } catch {
          // ignore
        }
      }
    }
  }, []);

  useEffect(() => {
    if (!isOpen || mode === 'list') {
      stopVoiceMic();
    }
  }, [isOpen, mode, stopVoiceMic]);

  useEffect(() => {
    return () => {
      stopVoiceMic();
    };
  }, [stopVoiceMic]);

  const startRecognitionSession = useCallback((field: MicField) => {
    const Ctor = getSpeechCtor();
    if (!Ctor) {
      setMicNotice(
        isEn
          ? 'Voice typing is not supported in this browser.'
          : 'इस ब्राउज़र में आवाज़ से टाइपिंग उपलब्ध नहीं है।'
      );
      stopVoiceMic();
      return;
    }

    const rec = new Ctor();
    rec.lang = 'hi-IN';
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    rec.onresult = (event: LocalSpeechEvent) => {
      if (activeMicFieldRef.current !== field) return;
      let interimText = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const phrase = (res?.[0]?.transcript || '').trim();
        if (!phrase) continue;
        if (res.isFinal) {
          finalAccumRef.current = `${finalAccumRef.current} ${phrase}`.replace(/\s+/g, ' ').trim();
        } else {
          interimText = `${interimText} ${phrase}`.replace(/\s+/g, ' ').trim();
        }
      }

      const combined = [baseTextRef.current, finalAccumRef.current, interimText]
        .filter(Boolean)
        .join(' ')
        .replace(/\s+/g, ' ')
        .trimStart();

      if (field === 'title') {
        titleInputRef.current = combined;
        setTitleInput(combined);
      } else {
        chantInputRef.current = combined;
        setChantInput(combined);
      }
    };

    rec.onerror = (event: LocalSpeechErrorEvent) => {
      const err = event?.error;
      if (err === 'not-allowed' || err === 'service-not-allowed') {
        setMicNotice(
          isEn
            ? 'Microphone permission denied. Please allow mic access.'
            : 'माइक की अनुमति नहीं मिली। कृपया ब्राउज़र/फोन में माइक अनुमति दें।'
        );
        stopVoiceMic();
      } else if (err === 'audio-capture') {
        setMicNotice(
          isEn
            ? 'No microphone detected on this device.'
            : 'इस डिवाइस पर कोई माइक नहीं मिला।'
        );
        stopVoiceMic();
      }
      // Transient 'no-speech' / 'aborted' are ignored so continuous mode keeps listening via onend restart
    };

    rec.onend = () => {
      recognitionRef.current = null;
      if (activeMicFieldRef.current === field) {
        // Persist confirmed speech before restarting so pauses to breathe never lose text or stop listening
        baseTextRef.current = [baseTextRef.current, finalAccumRef.current]
          .filter(Boolean)
          .join(' ')
          .replace(/\s+/g, ' ')
          .trim();
        finalAccumRef.current = '';
        if (restartTimerRef.current !== null) {
          window.clearTimeout(restartTimerRef.current);
        }
        restartTimerRef.current = window.setTimeout(() => {
          restartTimerRef.current = null;
          if (activeMicFieldRef.current === field) {
            startRecognitionSession(field);
          }
        }, 180);
      }
    };

    recognitionRef.current = rec;
    try {
      rec.start();
    } catch {
      // Retry briefly if previous session is still releasing the mic hardware
      restartTimerRef.current = window.setTimeout(() => {
        restartTimerRef.current = null;
        if (activeMicFieldRef.current === field) {
          try {
            rec.start();
          } catch {
            stopVoiceMic();
          }
        }
      }, 250);
    }
  }, [isEn, stopVoiceMic]);

  useEffect(() => {
    const handleNativePerm = (ev: Event) => {
      const detail = (ev as CustomEvent<{ granted?: boolean }>).detail;
      const pendingField = pendingPermissionFieldRef.current;
      pendingPermissionFieldRef.current = null;
      if (!pendingField) return;
      if (detail?.granted) {
        setMicNotice(null);
        const currentValue = (pendingField === 'title' ? titleInputRef.current : chantInputRef.current).trim();
        baseTextRef.current = currentValue;
        finalAccumRef.current = '';
        activeMicFieldRef.current = pendingField;
        setActiveMicField(pendingField);
        startRecognitionSession(pendingField);
      } else {
        setMicNotice(
          isEn
            ? 'Microphone permission denied. Please allow mic access in Android App Info.'
            : 'माइक की अनुमति नहीं मिली। कृपया फोन की Settings → Apps → Shiv Shakti Jap → Permissions में Microphone चालू करें।'
        );
      }
    };
    window.addEventListener('ssj-audio-permission', handleNativePerm);
    return () => {
      window.removeEventListener('ssj-audio-permission', handleNativePerm);
    };
  }, [isEn, startRecognitionSession]);

  const toggleVoiceMic = (field: MicField) => {
    setMicNotice(null);
    if (activeMicFieldRef.current === field) {
      pendingPermissionFieldRef.current = null;
      stopVoiceMic();
      return;
    }

    stopVoiceMic();

    // On Android APK (Capacitor WebView), trigger native runtime RECORD_AUDIO dialog first if not yet granted
    const nativeBridge = getNativeAudioBridge();
    if (nativeBridge && typeof nativeBridge.hasRecordAudioPermission === 'function') {
      try {
        if (!nativeBridge.hasRecordAudioPermission()) {
          pendingPermissionFieldRef.current = field;
          nativeBridge.requestRecordAudio?.();
          return;
        }
      } catch {
        // Fall through to Web Speech API
      }
    }

    const currentValue = (field === 'title' ? titleInputRef.current : chantInputRef.current).trim();
    baseTextRef.current = currentValue;
    finalAccumRef.current = '';
    activeMicFieldRef.current = field;
    setActiveMicField(field);
    startRecognitionSession(field);
  };

  if (!isOpen) return null;

  const pinnedSet = new Set(pinnedMantraIds);
  const pinnedOrdered = pinnedMantraIds
    .map((pid) => mantras.find((m) => m.id === pid))
    .filter((m): m is Mantra => Boolean(m));
  const unpinnedMantras = mantras.filter((m) => !pinnedSet.has(m.id));
  const sortedMantras = [...pinnedOrdered, ...unpinnedMantras];

  const filteredMantras =
    filterTab === 'fav' ? sortedMantras.filter((m) => m.isFavourite) : sortedMantras;

  const openAddForm = () => {
    stopVoiceMic();
    setMicNotice(null);
    setMode('add');
    setEditingId(null);
    setTitleInput('');
    setChantInput('');
    setErrorText('');
  };

  const openEditForm = (m: Mantra) => {
    if (m.isDefault || m.isLocked || !m.isCustom) return;
    stopVoiceMic();
    setMicNotice(null);
    setMode('edit');
    setEditingId(m.id);
    setTitleInput(m.title);
    setChantInput(m.chantText);
    setErrorText('');
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    stopVoiceMic();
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
                  const isPinned = pinnedSet.has(mantra.id);
                  const isLockedDefault = Boolean(mantra.isDefault || mantra.isLocked || !mantra.isCustom);
                  return (
                    <div
                      key={mantra.id}
                      className="flex items-center justify-between gap-2 px-5 py-3.5 transition-colors"
                      style={{
                        backgroundColor: isSelected
                          ? 'var(--accent-soft)'
                          : isPinned
                            ? 'rgba(230, 106, 44, 0.06)'
                            : 'transparent',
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
                          className="text-[20px] sm:text-[21px] font-black leading-snug"
                          style={{
                            color: 'var(--mantra-title-color, #1a0d00)',
                            fontWeight: 900,
                          }}
                        >
                          {mantra.title}
                        </span>
                        {mantra.chantText.replace(/[-\s]+/g, ' ').trim() !==
                          mantra.title.replace(/[-\s]+/g, ' ').trim() && (
                          <span
                            className="text-[19px] sm:text-[20px] font-extrabold mt-1.5"
                            style={{
                              color: 'var(--mantra-text-color, #111111)',
                              lineHeight: 1.8,
                              fontWeight: 800,
                            }}
                          >
                            {mantra.chantText}
                          </span>
                        )}
                      </button>

                      {/* Action buttons: Pin, Favourite, Edit/Delete (custom mantras only), Selected Check */}
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onTogglePin(mantra.id)}
                          className="w-9 h-9 rounded-full flex items-center justify-center transition-transform active:scale-90"
                          style={{
                            backgroundColor: isPinned ? 'rgba(230, 106, 44, 0.16)' : 'transparent',
                          }}
                          title={isEn ? (isPinned ? 'Unpin Mantra' : 'Pin to Top') : isPinned ? 'पिन हटाएँ' : 'ऊपर पिन करें'}
                          aria-label={isEn ? (isPinned ? 'Unpin Mantra' : 'Pin to Top') : isPinned ? 'पिन हटाएँ' : 'ऊपर पिन करें'}
                          aria-pressed={isPinned}
                        >
                          <Pin
                            className="w-4 h-4"
                            fill={isPinned ? '#e66a2c' : 'none'}
                            stroke={isPinned ? '#e66a2c' : 'var(--text-muted)'}
                          />
                        </button>

                        <button
                          type="button"
                          onClick={() => onToggleFavourite(mantra.id)}
                          className="w-9 h-9 rounded-full flex items-center justify-center transition-transform active:scale-90"
                          title={t.favouritesTab}
                          aria-label={t.favouritesTab}
                        >
                          <Star
                            className="w-4 h-4"
                            fill={mantra.isFavourite ? '#F59E0B' : 'none'}
                            stroke={mantra.isFavourite ? '#F59E0B' : 'var(--text-muted)'}
                          />
                        </button>

                        {!isLockedDefault && (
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
                        )}

                        {!isLockedDefault && mantras.length > 1 && (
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
          /* Add / Edit Mantra Form with Continuous Hindi Voice Mic */
          <form onSubmit={handleSaveForm} className="p-5 space-y-4 overflow-y-auto">
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className="block text-sm font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  {t.mantraNameInputLabel}
                </label>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={titleInput}
                  onChange={(e) => {
                    setTitleInput(e.target.value);
                    if (activeMicFieldRef.current === 'title') {
                      baseTextRef.current = e.target.value.trim();
                      finalAccumRef.current = '';
                    }
                  }}
                  placeholder={t.mantraNamePlaceholder}
                  className="flex-1 min-w-0 px-4 py-3 rounded-xl border text-base font-semibold focus:outline-none"
                  style={{
                    backgroundColor: 'var(--bg-surface-soft)',
                    borderColor: activeMicField === 'title' ? '#dc2626' : 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => toggleVoiceMic('title')}
                  className={`w-12 h-12 rounded-xl border flex items-center justify-center shrink-0 transition-transform active:scale-95 ${
                    activeMicField === 'title' ? 'bg-rose-600 border-rose-600 text-white animate-pulse' : ''
                  }`}
                  style={
                    activeMicField === 'title'
                      ? undefined
                      : {
                          backgroundColor: 'var(--accent-soft)',
                          borderColor: 'var(--accent-primary)',
                          color: 'var(--accent-primary)',
                        }
                  }
                  aria-label={
                    activeMicField === 'title'
                      ? isEn
                        ? 'Stop voice typing'
                        : 'आवाज़ रिकॉर्डिंग बंद करें'
                      : isEn
                        ? 'Speak mantra name in Hindi'
                        : 'बोलकर मंत्र का नाम लिखें'
                  }
                  title={
                    activeMicField === 'title'
                      ? isEn
                        ? 'Tap to stop'
                        : 'बंद करने के लिए दबाएँ'
                      : isEn
                        ? 'Tap to speak in Hindi'
                        : 'हिंदी में बोलकर लिखें'
                  }
                >
                  {activeMicField === 'title' ? (
                    <MicOff className="w-5 h-5" />
                  ) : (
                    <Mic className="w-5 h-5" />
                  )}
                </button>
              </div>
              {activeMicField === 'title' && (
                <div className="mt-1.5 flex items-center gap-1.5 text-xs font-bold text-rose-600">
                  <span className="w-2 h-2 rounded-full bg-rose-600 animate-ping shrink-0" />
                  <span>
                    {isEn ? 'Listening... Tap mic to stop' : 'सुन रहा हूँ... बंद करने के लिए दबाएँ'}
                  </span>
                </div>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className="block text-sm font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  {t.mantraChantInputLabel}
                </label>
              </div>
              <div className="flex items-start gap-2">
                <textarea
                  rows={3}
                  value={chantInput}
                  onChange={(e) => {
                    setChantInput(e.target.value);
                    if (activeMicFieldRef.current === 'chant') {
                      baseTextRef.current = e.target.value.trim();
                      finalAccumRef.current = '';
                    }
                  }}
                  placeholder={t.mantraChantPlaceholder}
                  className="flex-1 min-w-0 px-4 py-3 rounded-xl border text-base font-semibold leading-relaxed focus:outline-none resize-none"
                  style={{
                    backgroundColor: 'var(--bg-surface-soft)',
                    borderColor: activeMicField === 'chant' ? '#dc2626' : 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                />
                <button
                  type="button"
                  onClick={() => toggleVoiceMic('chant')}
                  className={`w-12 h-12 rounded-xl border flex items-center justify-center shrink-0 transition-transform active:scale-95 ${
                    activeMicField === 'chant' ? 'bg-rose-600 border-rose-600 text-white animate-pulse' : ''
                  }`}
                  style={
                    activeMicField === 'chant'
                      ? undefined
                      : {
                          backgroundColor: 'var(--accent-soft)',
                          borderColor: 'var(--accent-primary)',
                          color: 'var(--accent-primary)',
                        }
                  }
                  aria-label={
                    activeMicField === 'chant'
                      ? isEn
                        ? 'Stop voice typing'
                        : 'आवाज़ रिकॉर्डिंग बंद करें'
                      : isEn
                        ? 'Speak full mantra text in Hindi'
                        : 'बोलकर पूरा मंत्र पाठ लिखें'
                  }
                  title={
                    activeMicField === 'chant'
                      ? isEn
                        ? 'Tap to stop'
                        : 'बंद करने के लिए दबाएँ'
                      : isEn
                        ? 'Tap to speak in Hindi'
                        : 'हिंदी में बोलकर लिखें'
                  }
                >
                  {activeMicField === 'chant' ? (
                    <MicOff className="w-5 h-5" />
                  ) : (
                    <Mic className="w-5 h-5" />
                  )}
                </button>
              </div>
              {activeMicField === 'chant' && (
                <div className="mt-1.5 flex items-center gap-1.5 text-xs font-bold text-rose-600">
                  <span className="w-2 h-2 rounded-full bg-rose-600 animate-ping shrink-0" />
                  <span>
                    {isEn ? 'Listening... Tap mic to stop' : 'सुन रहा हूँ... बंद करने के लिए दबाएँ'}
                  </span>
                </div>
              )}
            </div>

            {micNotice && (
              <p className="text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                {micNotice}
              </p>
            )}

            {errorText && <p className="text-sm text-rose-500 font-medium">{errorText}</p>}

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  stopVoiceMic();
                  setMode('list');
                }}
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
