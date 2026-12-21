/**
 * Reliable Mantra Speech Synthesis (TTS) & Voice Recognition (Mic) Engine
 *
 * - Supports instant non-blocking speech for manual bead taps & "Listen Mantra" button
 * - Supports strict non-overlapping sequential speech for Automatic mode
 * - Supports silence-gated, accurate full-mantra Hindi/English Voice Recognition with Pause & Resume
 */

import { Capacitor } from '@capacitor/core';
import { QueueStrategy, TextToSpeech } from '@capacitor-community/text-to-speech';

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

function isCapacitorNative(): boolean {
  try {
    return typeof window !== 'undefined' && Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

let cachedHindiVoice: SpeechSynthesisVoice | null = null;
let mountPrimerAttempted = false;
let userGesturePrimed = false;
let lastPrimerAt = 0;
let voicesListenerAttached = false;

const TTS_REWARM_INTERVAL_MS = 120_000;

export function selectBestHindiVoice(): SpeechSynthesisVoice | null {
  if (!isSpeechSynthesisSupported()) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return cachedHindiVoice;

  const preferredNames = ['google हिन्दी', 'swara', 'lekha', 'heera', 'kalpana', 'madhur', 'hindi'];
  for (const name of preferredNames) {
    const match = voices.find(
      (v) => v.lang.toLowerCase().startsWith('hi') && v.name.toLowerCase().includes(name)
    );
    if (match) {
      cachedHindiVoice = match;
      return match;
    }
  }

  const hiIn = voices.find((v) => v.lang.toLowerCase() === 'hi-in');
  if (hiIn) {
    cachedHindiVoice = hiIn;
    return hiIn;
  }

  const hiAny = voices.find((v) => v.lang.toLowerCase().startsWith('hi'));
  if (hiAny) {
    cachedHindiVoice = hiAny;
    return hiAny;
  }

  const enIn = voices.find((v) => v.lang.toLowerCase() === 'en-in');
  if (enIn) {
    cachedHindiVoice = enIn;
    return enIn;
  }

  return cachedHindiVoice;
}

/**
 * Pre-initializes and warms up the Web Speech API on app open and on user taps
 * (and refreshes silently if idle > 2 min so mobile OS TTS never falls back asleep)
 * so the first mala completion announcement at bead 108 speaks instantly.
 */
export function warmUpSpeechSynthesis(
  withSilentPrimer = false,
  fromUserGesture = false
): void {
  if (isCapacitorNative()) {
    // Warm up native Android/iOS TTS engine via getSupportedLanguages() on app open
    // and on first user tap (plus refresh if idle > 2 min) so bead 108 speaks immediately.
    const now = Date.now();
    const shouldWarm = fromUserGesture
      ? !userGesturePrimed || now - lastPrimerAt >= TTS_REWARM_INTERVAL_MS
      : !mountPrimerAttempted;

    if (shouldWarm) {
      if (fromUserGesture) {
        userGesturePrimed = true;
      } else {
        mountPrimerAttempted = true;
      }
      lastPrimerAt = now;
      TextToSpeech.getSupportedLanguages()
        .then(() => {
          lastPrimerAt = Date.now();
        })
        .catch(() => {});
      if (withSilentPrimer && fromUserGesture) {
        // Gentle zero-volume flush primer inside user gesture to wake Android TTS audio pipeline
        TextToSpeech.speak({
          text: 'ॐ',
          lang: 'hi-IN',
          rate: 2.0,
          pitch: 1.0,
          volume: 0,
          category: 'ambient',
          queueStrategy: QueueStrategy.Flush,
        }).catch(() => {});
      }
    }
    return;
  }

  if (!isSpeechSynthesisSupported()) return;
  const synth = window.speechSynthesis;

  try {
    synth.getVoices();
    selectBestHindiVoice();
  } catch {
    // ignore
  }

  if (!voicesListenerAttached) {
    voicesListenerAttached = true;
    try {
      synth.addEventListener?.('voiceschanged', () => {
        cachedHindiVoice = null;
        selectBestHindiVoice();
      });
    } catch {
      // ignore
    }
  }

  if (!withSilentPrimer) return;
  if (synth.speaking || synth.pending) return;

  const now = Date.now();
  if (fromUserGesture) {
    if (userGesturePrimed && now - lastPrimerAt < TTS_REWARM_INTERVAL_MS) return;
  } else {
    if (mountPrimerAttempted) return;
    mountPrimerAttempted = true;
  }

  try {
    if (synth.paused) {
      synth.resume();
    }
    // Use a real Devanagari character (not whitespace, which mobile Chrome drops as a no-op)
    // at volume 0 so the Hindi TTS voice engine actually binds and wakes up silently.
    const primer = new SpeechSynthesisUtterance('ॐ');
    const bestVoice = selectBestHindiVoice();
    if (bestVoice) {
      primer.voice = bestVoice;
      primer.lang = bestVoice.lang || 'hi-IN';
    } else {
      primer.lang = 'hi-IN';
    }
    primer.volume = 0;
    primer.rate = 2;
    primer.pitch = 1;
    primer.onstart = () => {
      lastPrimerAt = Date.now();
      if (fromUserGesture) {
        userGesturePrimed = true;
      }
    };
    primer.onend = () => {
      lastPrimerAt = Date.now();
      if (fromUserGesture) {
        userGesturePrimed = true;
      }
    };
    lastPrimerAt = now;
    if (fromUserGesture) {
      userGesturePrimed = true;
    }
    synth.speak(primer);
  } catch {
    // ignore
  }
}

export interface SpeakMantraOptions {
  text: string;
  volume: number; // 0 to 1
  rate: number; // 0.6 to 1.4
  /** If true, cleanly interrupts any previous speech so manual taps / Listen button respond immediately */
  interruptPrevious?: boolean;
  onStart?: () => void;
  /** Called ONLY when the entire mantra completed naturally without interruption */
  onComplete: () => void;
  /** Called when interrupted/stopped/errored */
  onAbort?: (reason: 'cancelled' | 'error') => void;
}

export interface ActiveSpeechHandle {
  cancel: () => void;
  pause: () => void;
  resume: () => void;
}

/**
 * Speaks a single mantra cleanly.
 * Handles Chrome/Android speechSynthesis pause/queue quirks safely.
 */
export function speakSingleMantra(options: SpeakMantraOptions): ActiveSpeechHandle | null {
  if (!isSpeechSynthesisSupported()) {
    options.onAbort?.('error');
    return null;
  }

  const synth = window.speechSynthesis;

  if (options.interruptPrevious) {
    try {
      synth.cancel();
    } catch {
      // ignore
    }
  } else if (synth.speaking || synth.pending) {
    return null;
  }

  // Unstick paused Chrome/Android speechSynthesis engine if needed
  try {
    if (synth.paused) {
      synth.resume();
    }
  } catch {
    // ignore
  }

  let finished = false;
  let cancelled = false;
  let started = false;
  let watchdogId: number | null = null;
  let keepAliveId: number | null = null;

  const cleanSpeechText = options.text.replace(/-/g, ' ').replace(/\s+/g, ' ').trim();
  const utterance = new SpeechSynthesisUtterance(cleanSpeechText);
  const bestVoice = selectBestHindiVoice();
  if (bestVoice) {
    utterance.voice = bestVoice;
    utterance.lang = bestVoice.lang || 'hi-IN';
  } else {
    utterance.lang = 'hi-IN';
  }

  utterance.volume = Math.max(0.05, Math.min(1, options.volume));
  utterance.rate = Math.max(0.55, Math.min(1.5, options.rate));
  utterance.pitch = 0.96;

  const cleanup = () => {
    if (watchdogId !== null) {
      window.clearTimeout(watchdogId);
      watchdogId = null;
    }
    if (keepAliveId !== null) {
      window.clearInterval(keepAliveId);
      keepAliveId = null;
    }
  };

  utterance.onstart = () => {
    started = true;
    options.onStart?.();
  };

  utterance.onend = () => {
    if (finished) return;
    finished = true;
    cleanup();
    if (cancelled) {
      options.onAbort?.('cancelled');
    } else {
      options.onComplete();
    }
  };

  utterance.onerror = () => {
    if (finished) return;
    finished = true;
    cleanup();
    options.onAbort?.(cancelled ? 'cancelled' : 'error');
  };

  // Chrome long-utterance bug workaround: nudge resume every 8s while actively speaking
  keepAliveId = window.setInterval(() => {
    if (!finished && !cancelled && synth.speaking && !synth.paused) {
      try {
        synth.pause();
        synth.resume();
      } catch {
        // ignore
      }
    }
  }, 8500);

  // Watchdog so Auto mode NEVER permanently stalls if browser fails to fire onend
  const estimatedMs = Math.max(
    4500,
    (cleanSpeechText.length * 165) / Math.max(0.5, options.rate) + 3800
  );
  watchdogId = window.setTimeout(() => {
    if (!finished && !cancelled) {
      if (!synth.speaking && !synth.paused) {
        finished = true;
        cleanup();
        options.onComplete();
      } else if (!started) {
        // Browser speech engine blocked/stalled without starting
        finished = true;
        cleanup();
        try {
          synth.cancel();
        } catch {
          // ignore
        }
        options.onComplete();
      }
    }
  }, estimatedMs);

  // Small micro-delay after interrupt cancel prevents Chrome from swallowing the new utterance
  const startSpeaking = () => {
    if (cancelled || finished) return;
    try {
      synth.speak(utterance);
    } catch {
      finished = true;
      cleanup();
      options.onAbort?.('error');
    }
  };

  if (options.interruptPrevious) {
    window.setTimeout(startSpeaking, 30);
  } else {
    startSpeaking();
  }

  return {
    cancel: () => {
      if (finished) return;
      cancelled = true;
      finished = true;
      cleanup();
      try {
        synth.cancel();
      } catch {
        // ignore
      }
      options.onAbort?.('cancelled');
    },
    pause: () => {
      try {
        if (synth.speaking && !synth.paused) {
          synth.pause();
        }
      } catch {
        // ignore
      }
    },
    resume: () => {
      try {
        if (synth.paused) {
          synth.resume();
        }
      } catch {
        // ignore
      }
    },
  };
}

const HINDI_MALA_WORDS: Record<number, string> = {
  1: 'एक',
  2: 'दो',
  3: 'तीन',
  4: 'चार',
  5: 'पाँच',
  6: 'छह',
  7: 'सात',
  8: 'आठ',
  9: 'नौ',
  10: 'दस',
  11: 'ग्यारह',
  12: 'बारह',
  21: 'इक्कीस',
  51: 'इक्यावन',
  108: 'एक सौ आठ',
};

export function formatHindiMalaAnnouncement(malasCount: number): string {
  const numWord = HINDI_MALA_WORDS[malasCount] || String(malasCount);
  return `${numWord} माला पूरी हो गई है`;
}

/**
 * Internal web-browser fallback using window.speechSynthesis.
 */
function speakWithWebSpeechSynthesis(
  text: string,
  volume = 0.9,
  onFinished?: () => void
): void {
  if (!isSpeechSynthesisSupported()) {
    onFinished?.();
    return;
  }

  const synth = window.speechSynthesis;
  const wasBusy = synth.speaking || synth.pending;

  try {
    synth.cancel();
    if (synth.paused) {
      synth.resume();
    }
  } catch {
    // ignore
  }

  let done = false;
  const finishOnce = () => {
    if (done) return;
    done = true;
    onFinished?.();
  };

  const utterance = new SpeechSynthesisUtterance(text.trim());
  const bestVoice = selectBestHindiVoice();
  if (bestVoice) {
    utterance.voice = bestVoice;
    utterance.lang = bestVoice.lang || 'hi-IN';
  } else {
    utterance.lang = 'hi-IN';
  }

  utterance.volume = Math.max(0.25, Math.min(1, volume));
  utterance.rate = 0.95;
  utterance.pitch = 0.98;
  utterance.onend = finishOnce;
  utterance.onerror = finishOnce;

  const invokeSpeak = () => {
    try {
      synth.speak(utterance);
      userGesturePrimed = true;
      lastPrimerAt = Date.now();
    } catch {
      finishOnce();
    }
  };

  // Speak immediately on idle engine so the user-gesture stack stays warm with zero lag;
  // add a tiny micro-delay only if cancelling an actively speaking utterance.
  if (wasBusy) {
    window.setTimeout(invokeSpeak, 15);
  } else {
    invokeSpeak();
  }

  // Safety fallback in case browser doesn't fire onend
  window.setTimeout(finishOnce, 4500);
}

/**
 * Speaks a Hindi mala/target completion announcement reliably on BOTH platforms:
 * - Native Android/iOS Capacitor APK/AAB: uses @capacitor-community/text-to-speech
 *   (lang: 'hi-IN', rate: 0.95, QueueStrategy.Flush) because WebView's
 *   window.speechSynthesis is unreliable inside Android WebView.
 * - Web browsers: falls back seamlessly to window.speechSynthesis.
 */
export async function speakMalaCompletionVoice(
  text: string,
  volume = 0.9,
  onFinished?: () => void
): Promise<void> {
  const cleanText = text.trim();
  if (!cleanText) {
    onFinished?.();
    return;
  }

  if (isCapacitorNative()) {
    try {
      // Cancel any pending native speech so there is zero queue buildup or hang
      await TextToSpeech.stop().catch(() => {});
      await TextToSpeech.speak({
        text: cleanText,
        lang: 'hi-IN',
        rate: 0.95,
        pitch: 1.0,
        volume: Math.max(0.25, Math.min(1, volume)),
        category: 'ambient',
        queueStrategy: QueueStrategy.Flush,
      });
      userGesturePrimed = true;
      lastPrimerAt = Date.now();
      onFinished?.();
      return;
    } catch (err) {
      console.warn('Capacitor TextToSpeech failed, falling back to speechSynthesis:', err);
    }
  }

  speakWithWebSpeechSynthesis(cleanText, volume, onFinished);
}

/**
 * Speaks a clear, respectful Hindi voice milestone announcement
 * (e.g. "एक माला पूरी हुई" or "आपका जाप लक्ष्य पूरा हो चुका है").
 */
export function speakVoiceAnnouncement(
  text: string,
  volume = 0.9,
  onFinished?: () => void
): void {
  void speakMalaCompletionVoice(text, volume, onFinished);
}

/* =========================================================
   Browser Speech Recognition API (माइक से जाप)
   Accurate Silence-Gated Full Mantra Verification + Pause/Resume
   ========================================================= */

export type MicChantStage =
  | 'idle'
  | 'listening'
  | 'speaking'
  | 'completed_paused'
  | 'incomplete';

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [altIndex: number]: {
        transcript: string;
        confidence: number;
      };
    };
  };
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export function isVoiceRecognitionSupported(): boolean {
  return getSpeechRecognitionCtor() !== null;
}

function normalizeHindiSpeech(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[।.,!?;:'"()\-_]/g, ' ')
    .replace(/ॐ/g, 'ओम')
    .replace(/ओम्/g, 'ओम')
    .replace(/ः/g, '')
    .replace(/्/g, '')
    .replace(/ं/g, '')
    .replace(/ँ/g, '')
    .replace(/ी/g, 'ि')
    .replace(/ू/g, 'ु')
    .replace(/ै/g, 'े')
    .replace(/ौ/g, 'ो')
    .replace(/ण/g, 'न')
    .replace(/ष/g, 'श')
    .replace(/\s+/g, ' ')
    .trim();
}

function wordMatchesSoftly(spokenWords: string[], spokenFull: string, targetWord: string): boolean {
  if (!targetWord) return true;
  if (spokenFull.includes(targetWord)) return true;

  // Match even if Google STT joined adjacent words (e.g. "शिवशक्ति" for "शिव शक्ति")
  const compactSpoken = spokenFull.replace(/\s+/g, '');
  if (compactSpoken.includes(targetWord)) return true;

  if (targetWord.length >= 4) {
    const stem = targetWord.slice(0, Math.max(3, targetWord.length - 1));
    if (
      compactSpoken.includes(stem) ||
      spokenWords.some((sw) => sw.startsWith(stem) || sw.includes(stem))
    ) {
      return true;
    }
  }

  const aliases: Record<string, string[]> = {
    ओम: ['ओम', 'उम', 'ॐ', 'होम', 'हम', 'om', 'aum'],
    नम: ['नम', 'नमो', 'नमा', 'नमह', 'नाम', 'namah', 'namo', 'nama'],
    शिवाय: ['शिवाय', 'शिवाये', 'शिवा', 'शिवायै', 'सिवाय', 'shivay', 'shivaya', 'shiva'],
    नमस्तुभ्यम: ['नमस्तुभ्यम', 'नमस्तुभयम', 'नमस्तुभ्यं', 'नमस्तुभय', 'namastubhyam'],
    श्री: ['श्री', 'श्रि', 'सिरी', 'shri', 'sri'],
    सदा: ['सदा', 'सादा', 'sada'],
    राधे: ['राधे', 'राधा', 'radhe', 'radha'],
    राम: ['राम', 'रामा', 'ram', 'rama'],
    कृष्ण: ['कृष्ण', 'कृष्णा', 'किशन', 'क्रष्ण', 'krishna', 'kishan'],
    हरे: ['हरे', 'हरि', 'हारे', 'hare', 'hari'],
    शक्ति: ['शक्ति', 'शक्ती', 'सक्ति', 'शकित', 'shakti'],
    शिव: ['शिव', 'शिवा', 'सिव', 'shiv', 'shiva'],
    भगवते: ['भगवते', 'भगवत', 'bhagavate', 'bhagwate'],
    वासुदेवाय: ['वासुदेवाय', 'वासुदेव', 'बासुदेवाय', 'vasudevaya', 'vasudevay'],
    प्रचोदयात: ['प्रचोदयात', 'प्रचोदया', 'प्रचोद', 'prachodayat'],
    धिमहि: ['धिमहि', 'धीमहि', 'दिमहि', 'dhimahi'],
    देहि: ['देहि', 'देही', 'दे', 'dehi'],
    कालिकाये: ['कालिकाये', 'कालिका', 'काली', 'kalikayai', 'kalika'],
    गणपतये: ['गणपतये', 'गणपते', 'गणपति', 'ganpataye', 'ganpati'],
    चिंतामणि: ['चिंतामणि', 'चिंतामणी', 'चिंतामन', 'chintamani'],
    योगमाये: ['योगमाये', 'योगमाया', 'yogamaye', 'yogmaya'],
  };

  const group = aliases[targetWord];
  if (group) {
    return group.some((alt) => {
      const normAlt = normalizeHindiSpeech(alt);
      return spokenFull.includes(normAlt) || compactSpoken.includes(normAlt.replace(/\s+/g, ''));
    });
  }

  return false;
}

/**
 * Full-Mantra Verification:
 * Checks that the devotee spoke the complete mantra (including beginning & end)
 * while tolerating natural Hindi/English Speech-to-Text spelling variations.
 */
export function doesTranscriptMatchCompleteMantra(
  transcript: string,
  mantraText: string
): boolean {
  const spokenNorm = normalizeHindiSpeech(transcript);
  if (!spokenNorm || spokenNorm.length < 2) return false;

  const spokenWords = spokenNorm.split(' ').filter(Boolean);
  const targetNorm = normalizeHindiSpeech(mantraText);
  const allTargetWords = targetNorm.split(' ').filter(Boolean);
  if (allTargetWords.length === 0) return false;

  // Case 1: Repeated 2-word mantras like "राधे राधे" or "राम-राम"
  if (allTargetWords.length === 2 && allTargetWords[0] === allTargetWords[1]) {
    const core = allTargetWords[0];
    let occurrences = 0;
    for (const sw of spokenWords) {
      if (wordMatchesSoftly([sw], sw, core)) {
        occurrences += 1;
      }
    }
    return occurrences >= 2;
  }

  // Case 2: Hare Krishna Mahamantra (must include both Krishna & Rama parts)
  if (targetNorm.includes('कृष्ण') && targetNorm.includes('राम') && allTargetWords.length >= 10) {
    let krishnaCount = 0;
    let ramCount = 0;
    let hareCount = 0;
    for (const sw of spokenWords) {
      if (wordMatchesSoftly([sw], sw, 'कृष्ण')) krishnaCount++;
      if (wordMatchesSoftly([sw], sw, 'राम')) ramCount++;
      if (wordMatchesSoftly([sw], sw, 'हरे')) hareCount++;
    }
    return krishnaCount >= 2 && ramCount >= 2 && hareCount >= 2;
  }

  // Case 3: Gayatri Mantra (beginning + middle + ending)
  if (targetNorm.includes('प्रचोदयात') && targetNorm.includes('धिमहि')) {
    const hasStart =
      wordMatchesSoftly(spokenWords, spokenNorm, 'भुर्भुव') ||
      spokenNorm.includes('भुव') ||
      spokenNorm.includes('स्व') ||
      spokenNorm.includes('सवितु');
    const hasMid =
      wordMatchesSoftly(spokenWords, spokenNorm, 'धिमहि') ||
      spokenNorm.includes('भर्गो') ||
      spokenNorm.includes('देवस्य');
    const hasEnd = wordMatchesSoftly(spokenWords, spokenNorm, 'प्रचोदयात');
    return hasStart && hasMid && hasEnd && spokenWords.length >= 4;
  }

  // General Rule for standard & custom mantras (e.g. "ॐ नमः शिवाय", "शिव शक्ति नमः शिवाय")
  const coreWords = allTargetWords.filter(
    (w, idx) => !(idx === 0 && w === 'ओम' && allTargetWords.length >= 3)
  );

  let matchedCount = 0;
  for (const tw of coreWords) {
    if (wordMatchesSoftly(spokenWords, spokenNorm, tw)) {
      matchedCount += 1;
    }
  }

  const lastWord = coreWords[coreWords.length - 1];
  const firstWord = coreWords[0];
  const hasEndingWord = wordMatchesSoftly(spokenWords, spokenNorm, lastWord);
  const hasStartingWord = wordMatchesSoftly(spokenWords, spokenNorm, firstWord);

  const requiredMatches =
    coreWords.length <= 2 ? coreWords.length : Math.ceil(coreWords.length * 0.7);

  return hasStartingWord && hasEndingWord && matchedCount >= requiredMatches;
}

export interface VoiceChantController {
  stop: () => void;
  pause: () => void;
  resume: () => void;
  /** Temporarily ignore mic audio (e.g. while a 108-mala milestone chime/announcement plays) */
  ignoreAudioFor: (ms: number) => void;
}

const FINAL_MATCH_CONFIRM_MS = 300; // Browser finalized complete mantra -> instant +1 bead advance!
const COMPLETE_INTERIM_CONFIRM_MS = 550; // Complete mantra already heard in interim -> rapid +1 with zero lag!
const INCOMPLETE_SILENCE_MS = 1500; // Generous patience during 3-5s devotional chanting so slow speech isn't cut off early

export function startVoiceRecognitionSession(params: {
  mantraText: string;
  /** If true (Manual Mode tap), stops automatically once ONE complete mantra is verified */
  singleShot?: boolean;
  onInterimTranscript: (text: string) => void;
  onStageChange: (stage: MicChantStage, detail?: string) => void;
  onMantraRecognized: (matchedText: string) => void;
  onIncomplete: (heardText: string) => void;
  onError: (messageHi: string) => void;
  onStop: () => void;
}): VoiceChantController | null {
  const Ctor = getSpeechRecognitionCtor();
  if (!Ctor) {
    params.onError(
      'आपके ब्राउज़र में माइक पहचान (Speech Recognition) उपलब्ध नहीं है। कृपया Chrome या Edge का उपयोग करें।'
    );
    return null;
  }

  const isSingleShot = Boolean(params.singleShot);

  let active = true;
  let paused = false;
  let isEngineRunning = false;
  let isFastResetting = false;
  let recognition: SpeechRecognitionInstance | null = null;
  let silenceTimer: number | null = null;
  let restartTimer: number | null = null;
  let heartbeatTimer: number | null = null;
  let consecutiveStartFailures = 0;
  let ignoreAudioUntilTs = 0;

  let finalizedChunks: string[] = [];
  let currentInterim = '';
  let lastNormalizedLiveText = '';
  let lastFinalIndexConsumed = -1;
  let currentStage: MicChantStage = 'listening';

  const setStage = (next: MicChantStage, detail?: string) => {
    currentStage = next;
    params.onStageChange(next, detail);
  };

  const clearTimers = () => {
    if (silenceTimer !== null) {
      window.clearTimeout(silenceTimer);
      silenceTimer = null;
    }
    if (restartTimer !== null) {
      window.clearTimeout(restartTimer);
      restartTimer = null;
    }
  };

  const cleanupAll = () => {
    clearTimers();
    if (heartbeatTimer !== null) {
      window.clearInterval(heartbeatTimer);
      heartbeatTimer = null;
    }
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', handleVisibilityRecovery);
    }
  };

  const scheduleRestart = (delayMs?: number) => {
    if (!active || paused) return;
    if (restartTimer !== null) {
      window.clearTimeout(restartTimer);
    }
    const backoff =
      delayMs ??
      Math.min(1200, 220 + consecutiveStartFailures * 240);
    restartTimer = window.setTimeout(() => {
      restartTimer = null;
      if (active && !paused && !isEngineRunning) {
        createAndStart();
      }
    }, backoff);
  };

  /**
   * Immediately flush Chrome's continuous SpeechRecognition buffer after a counted mantra
   * so the next mantra is heard cleanly with ZERO 1-2 minute browser buffering lag!
   */
  const fastResetForNextMantra = () => {
    if (!active || paused) return;
    isFastResetting = true;
    finalizedChunks = [];
    currentInterim = '';
    lastNormalizedLiveText = '';
    lastFinalIndexConsumed = -1;

    const oldRec = recognition;
    recognition = null;
    isEngineRunning = false;

    if (oldRec) {
      try {
        oldRec.onresult = null;
        oldRec.onerror = null;
        oldRec.onend = null;
        oldRec.abort();
      } catch {
        // ignore
      }
    }

    isFastResetting = false;
    scheduleRestart(100);
  };

  const evaluateUtteranceAfterSilence = () => {
    if (silenceTimer !== null) {
      window.clearTimeout(silenceTimer);
      silenceTimer = null;
    }
    if (!active || paused) return;

    const fullPhrase = [...finalizedChunks, currentInterim].join(' ').trim();
    finalizedChunks = [];
    currentInterim = '';
    lastNormalizedLiveText = '';

    if (!fullPhrase) {
      if (currentStage !== 'completed_paused') {
        setStage('listening');
      }
      return;
    }

    // Ignore audio picked up during brief milestone bell/announcement playback
    if (Date.now() < ignoreAudioUntilTs) {
      setStage('listening');
      return;
    }

    const isComplete = doesTranscriptMatchCompleteMantra(fullPhrase, params.mantraText);

    if (isComplete) {
      if (isSingleShot) {
        // Manual Mode single-shot: 1 full mantra completed -> commit +1 & stop mic cleanly
        active = false;
        cleanupAll();
        try {
          if (recognition) {
            recognition.onresult = null;
            recognition.onerror = null;
            recognition.onend = null;
            recognition.abort();
          }
        } catch {
          // ignore
        }
        recognition = null;
        isEngineRunning = false;
        params.onMantraRecognized(fullPhrase);
        setStage('idle');
        params.onStop();
      } else {
        // Auto / Mic continuous mode: commit +1 IMMEDIATELY and flush buffer for next mantra!
        params.onMantraRecognized(fullPhrase);
        setStage('completed_paused', fullPhrase);
        fastResetForNextMantra();
      }
    } else {
      params.onIncomplete(fullPhrase);
      setStage('incomplete', fullPhrase);
      // Also flush stale incomplete buffer so the user's fresh full mantra is heard cleanly right away
      fastResetForNextMantra();
    }
  };

  const scheduleSilenceEvaluation = (delayMs = INCOMPLETE_SILENCE_MS) => {
    if (silenceTimer !== null) {
      window.clearTimeout(silenceTimer);
    }
    silenceTimer = window.setTimeout(evaluateUtteranceAfterSilence, delayMs);
  };

  const createAndStart = () => {
    if (!active || paused) return;
    if (isEngineRunning) return;

    lastFinalIndexConsumed = -1;
    finalizedChunks = [];
    currentInterim = '';
    lastNormalizedLiveText = '';

    // Cleanly detach any stale recognition instance first
    if (recognition) {
      try {
        recognition.onresult = null;
        recognition.onerror = null;
        recognition.onend = null;
        recognition.abort();
      } catch {
        // ignore
      }
      recognition = null;
    }

    const rec = new Ctor();
    recognition = rec;
    rec.lang = 'hi-IN';
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 3;

    (rec as unknown as { onstart?: (() => void) | null }).onstart = () => {
      isEngineRunning = true;
      consecutiveStartFailures = 0;
    };

    rec.onresult = (event) => {
      if (!active || paused || isFastResetting) return;
      isEngineRunning = true;
      consecutiveStartFailures = 0;

      if (Date.now() < ignoreAudioUntilTs) {
        return;
      }

      let interimJoined = '';
      let heardAnyNewSpeech = false;
      let gotNewFinal = false;

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        let bestTranscript = result[0]?.transcript?.trim() || '';
        for (let alt = 1; alt < 3; alt++) {
          const candidate = result[alt]?.transcript?.trim();
          if (candidate && doesTranscriptMatchCompleteMantra(candidate, params.mantraText)) {
            bestTranscript = candidate;
            break;
          }
        }
        if (!bestTranscript) continue;

        heardAnyNewSpeech = true;
        if (result.isFinal) {
          if (i > lastFinalIndexConsumed) {
            finalizedChunks.push(bestTranscript);
            lastFinalIndexConsumed = i;
            gotNewFinal = true;
          }
        } else {
          interimJoined += (interimJoined ? ' ' : '') + bestTranscript;
        }
      }

      if (!heardAnyNewSpeech) return;

      currentInterim = interimJoined;
      const liveText = [...finalizedChunks, currentInterim].join(' ').trim();
      const normLive = normalizeHindiSpeech(liveText);

      if (currentStage !== 'speaking') {
        setStage('speaking', liveText);
      }

      params.onInterimTranscript(liveText);

      // CRITICAL FIX: Do NOT reset silence timer when Chrome emits duplicate identical interim heartbeats!
      // When the FULL mantra has already been matched, advance +1 rapidly (300ms final / 550ms interim).
      // While the user is still mid-mantra (3-5s natural devotional pace), wait patiently (1500ms).
      const textActuallyChanged = normLive !== lastNormalizedLiveText;
      lastNormalizedLiveText = normLive;
      const isCompleteNow = doesTranscriptMatchCompleteMantra(liveText, params.mantraText);

      if (gotNewFinal && isCompleteNow) {
        scheduleSilenceEvaluation(FINAL_MATCH_CONFIRM_MS);
      } else if (isCompleteNow && (textActuallyChanged || silenceTimer === null)) {
        scheduleSilenceEvaluation(COMPLETE_INTERIM_CONFIRM_MS);
      } else if (textActuallyChanged || silenceTimer === null) {
        scheduleSilenceEvaluation(INCOMPLETE_SILENCE_MS);
      }
    };

    rec.onerror = (ev) => {
      if (!active || paused || isFastResetting) return;

      if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
        active = false;
        isEngineRunning = false;
        cleanupAll();
        params.onError('माइक की अनुमति नहीं मिली। कृपया ब्राउज़र में माइक्रोफ़ोन की अनुमति दें।');
        params.onStop();
      } else if (ev.error === 'audio-capture') {
        active = false;
        isEngineRunning = false;
        cleanupAll();
        params.onError('माइक्रोफ़ोन उपलब्ध नहीं है। कृपया अपने डिवाइस का माइक जांचें।');
        params.onStop();
      } else {
        // 'no-speech', 'aborted', 'network', etc. — benign during long meditation silence!
        // Silently restart on end without stopping Auto Mode.
      }
    };

    rec.onend = () => {
      isEngineRunning = false;

      if (!active || isFastResetting) {
        if (!active) cleanupAll();
        return;
      }

      if (paused) {
        clearTimers();
        return;
      }

      // Evaluate any buffered speech BEFORE restarting so zero spoken words are lost
      if (finalizedChunks.length > 0 || currentInterim.length > 0) {
        evaluateUtteranceAfterSilence();
      }

      if (!active || paused) return;

      // Seamless Auto-Restart so browser silence timeout NEVER stops Auto/Mic listening
      scheduleRestart(220);
    };

    try {
      rec.start();
      isEngineRunning = true;
    } catch {
      isEngineRunning = false;
      consecutiveStartFailures += 1;
      scheduleRestart();
    }
  };

  function handleVisibilityRecovery() {
    if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
      if (active && !paused && !isEngineRunning) {
        scheduleRestart(180);
      }
    }
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleVisibilityRecovery);
  }

  // Heartbeat Watchdog: keeps mic awake silently even across 2+ minutes (or hours) of meditation silence
  heartbeatTimer = window.setInterval(() => {
    if (active && !paused && !isEngineRunning && restartTimer === null) {
      createAndStart();
    }
  }, 6000);

  setStage('listening');
  createAndStart();

  return {
    pause: () => {
      if (!active || paused) return;
      paused = true;
      clearTimers();
      finalizedChunks = [];
      currentInterim = '';
      lastNormalizedLiveText = '';
      isEngineRunning = false;
      try {
        recognition?.abort();
      } catch {
        // ignore
      }
      setStage('idle');
    },
    resume: () => {
      if (!active || !paused) return;
      paused = false;
      consecutiveStartFailures = 0;
      setStage('listening');
      scheduleRestart(150);
    },
    ignoreAudioFor: (ms: number) => {
      ignoreAudioUntilTs = Math.max(ignoreAudioUntilTs, Date.now() + ms);
      finalizedChunks = [];
      currentInterim = '';
      lastNormalizedLiveText = '';
    },
    stop: () => {
      active = false;
      paused = false;
      isEngineRunning = false;
      cleanupAll();
      finalizedChunks = [];
      currentInterim = '';
      lastNormalizedLiveText = '';
      try {
        if (recognition) {
          recognition.onresult = null;
          recognition.onerror = null;
          recognition.onend = null;
          recognition.abort();
        }
      } catch {
        // ignore
      }
      recognition = null;
      setStage('idle');
      params.onStop();
    },
  };
}
