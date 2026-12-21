import { getSpiritualToneById, SpiritualAlarmTone } from '../data/alarmTones';
import { getCustomAlarmAudio } from './alarmAudioStore';
import { isSpeechSynthesisSupported } from './speechEngine';

interface ActiveAlarmPlayback {
  stop: () => void;
}

let activePlayback: ActiveAlarmPlayback | null = null;
let alarmAudioCtx: AudioContext | null = null;
let keepAliveAudioEl: HTMLAudioElement | null = null;
let keepAliveBlobUrl: string | null = null;

function getAlarmAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!alarmAudioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      alarmAudioCtx = new AudioContextClass();
    }
  }
  if (alarmAudioCtx && alarmAudioCtx.state === 'suspended') {
    alarmAudioCtx.resume().catch(() => {});
  }
  return alarmAudioCtx;
}

/**
 * Synchronously unlock/resume the Alarm AudioContext inside any user tap gesture
 * so scheduled alarms can ring at 100% loudness even from background timers.
 */
export function unlockAlarmAudioContext(): void {
  try {
    const ctx = getAlarmAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const buf = ctx.createBuffer(1, 1, 22050);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(ctx.destination);
    src.start(0);
  } catch {
    // ignore
  }
}

/**
 * Generates a tiny 1-second silent PCM WAV Blob URL to keep mobile browser audio pipelines
 * active in the background while an alarm is armed.
 */
function getSilentKeepAliveWavUrl(): string | null {
  if (keepAliveBlobUrl) return keepAliveBlobUrl;
  try {
    const sampleRate = 8000;
    const numSamples = sampleRate; // 1 second
    const buffer = new ArrayBuffer(44 + numSamples * 2);
    const view = new DataView(buffer);

    const writeStr = (offset: number, s: string) => {
      for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
    };

    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + numSamples * 2, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, numSamples * 2, true);

    const blob = new Blob([buffer], { type: 'audio/wav' });
    keepAliveBlobUrl = URL.createObjectURL(blob);
    return keepAliveBlobUrl;
  } catch {
    return null;
  }
}

/**
 * Keeps the browser audio session lightly primed in the background while at least one alarm is armed,
 * dramatically improving background alarm reliability on mobile Chrome / Android PWA.
 */
export function setBackgroundAlarmKeepAlive(shouldKeepAlive: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (!shouldKeepAlive) {
      if (keepAliveAudioEl) {
        keepAliveAudioEl.pause();
      }
      return;
    }

    if (!keepAliveAudioEl) {
      const url = getSilentKeepAliveWavUrl();
      if (!url) return;
      const el = new Audio(url);
      el.loop = true;
      el.volume = 0.001;
      el.setAttribute('playsinline', 'true');
      keepAliveAudioEl = el;
    }

    if (keepAliveAudioEl.paused) {
      keepAliveAudioEl.play().catch(() => {
        // Will succeed on next user interaction automatically
      });
    }
  } catch {
    // ignore
  }
}

function pickBestHindiVoice(): SpeechSynthesisVoice | null {
  if (!isSpeechSynthesisSupported()) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;
  return (
    voices.find((v) => v.lang.toLowerCase().startsWith('hi')) ||
    voices.find((v) => v.lang.toLowerCase().includes('in')) ||
    voices[0] ||
    null
  );
}

/**
 * Play a high-clarity wake-up Temple Bell / Brass Gong strike (used in Ring mode so even a deeply sleeping user wakes up).
 */
function triggerWakeupTempleBell(ctx: AudioContext, dest: AudioNode) {
  const now = ctx.currentTime;
  const partials = [
    { freq: 528, amp: 0.42, decay: 1.65 },
    { freq: 1056, amp: 0.34, decay: 1.35 },
    { freq: 1588, amp: 0.28, decay: 1.05 },
    { freq: 2116, amp: 0.22, decay: 0.85 },
    { freq: 3172, amp: 0.14, decay: 0.55 },
  ];

  partials.forEach((p) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(p.freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(p.amp, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + p.decay);
    osc.connect(g);
    g.connect(dest);
    osc.start(now);
    osc.stop(now + p.decay + 0.05);
  });
}

/**
 * Play a single musical note shaped like Indian devotional instruments:
 * Bansuri Flute, Sitar/Veena, Santoor, Temple Bells & Shankh, Violin, or Piano.
 */
function triggerInstrumentNote(
  ctx: AudioContext,
  dest: AudioNode,
  freq: number,
  durationSec: number,
  style: SpiritualAlarmTone['style']
) {
  const now = ctx.currentTime;

  if (style === 'bells_shankh') {
    // Rich brass Temple Bell + deep Shankh resonance
    const bellPartials = [1, 2, 3, 4.02];
    bellPartials.forEach((mult, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * mult, now);
      const peak = 0.36 / (idx + 1);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(peak, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.6, durationSec * 1.6));
      osc.connect(g);
      g.connect(dest);
      osc.start(now);
      osc.stop(now + Math.max(0.65, durationSec * 1.7));
    });

    // Conch Shell (Shankh) breathy resonant brass swell on low notes
    if (freq <= 540) {
      const shankh = ctx.createOscillator();
      const shankhFilter = ctx.createBiquadFilter();
      const shankhGain = ctx.createGain();
      shankh.type = 'sawtooth';
      shankh.frequency.setValueAtTime(220, now);
      shankh.frequency.linearRampToValueAtTime(248, now + 0.35);
      shankh.frequency.linearRampToValueAtTime(244, now + 1.1);

      shankhFilter.type = 'bandpass';
      shankhFilter.frequency.setValueAtTime(680, now);
      shankhFilter.Q.setValueAtTime(2.4, now);

      shankhGain.gain.setValueAtTime(0.0001, now);
      shankhGain.gain.linearRampToValueAtTime(0.32, now + 0.28);
      shankhGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.25);

      shankh.connect(shankhFilter);
      shankhFilter.connect(shankhGain);
      shankhGain.connect(dest);
      shankh.start(now);
      shankh.stop(now + 1.3);
    }
    return;
  }

  if (style === 'flute') {
    // Expressive Bansuri Flute: warm sine + crisp 2nd harmonic + gentle breath vibrato
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const g = ctx.createGain();
    const g2 = ctx.createGain();

    osc.type = 'sine';
    osc2.type = 'triangle';
    osc.frequency.setValueAtTime(freq * 0.992, now);
    osc.frequency.exponentialRampToValueAtTime(freq, now + 0.075);
    osc2.frequency.setValueAtTime(freq * 2, now);

    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(5.2, now);
    lfoGain.gain.setValueAtTime(freq * 0.009, now);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.5, now + 0.07);
    g.gain.setValueAtTime(0.44, now + Math.max(0.12, durationSec * 0.72));
    g.gain.exponentialRampToValueAtTime(0.0001, now + durationSec * 1.05);

    g2.gain.setValueAtTime(0.1, now);

    osc.connect(g);
    osc2.connect(g2);
    g2.connect(g);
    g.connect(dest);

    osc.start(now);
    osc2.start(now);
    lfo.start(now);
    const stopAt = now + durationSec * 1.1;
    osc.stop(stopAt);
    osc2.stop(stopAt);
    lfo.stop(stopAt);
    return;
  }

  if (style === 'sitar' || style === 'veena') {
    // Plucked resonant Indian string with metallic jawari shimmer
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq * 1.015, now);
    osc.frequency.exponentialRampToValueAtTime(freq, now + 0.055);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freq * 2.4, now);
    filter.frequency.exponentialRampToValueAtTime(freq * 1.3, now + durationSec);
    filter.Q.setValueAtTime(2.6, now);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.54, now + 0.009);
    g.gain.exponentialRampToValueAtTime(0.0001, now + durationSec * 1.35);

    osc.connect(filter);
    filter.connect(g);
    g.connect(dest);
    osc.start(now);
    osc.stop(now + durationSec * 1.4);
    return;
  }

  if (style === 'santoor' || style === 'aarti') {
    // Crisp hammered Santoor shimmer + bright temple bell accent
    [1, 2, 3].forEach((mult, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq * mult, now);

      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.4 / (idx + 1), now + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, now + durationSec * 1.4);

      osc.connect(g);
      g.connect(dest);
      osc.start(now);
      osc.stop(now + durationSec * 1.45);
    });
    return;
  }

  if (style === 'violin') {
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, now);

    lfo.frequency.setValueAtTime(5.6, now);
    lfoGain.gain.setValueAtTime(freq * 0.011, now);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1950, now);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.36, now + 0.09);
    g.gain.exponentialRampToValueAtTime(0.0001, now + durationSec * 1.15);

    osc.connect(filter);
    filter.connect(g);
    g.connect(dest);
    osc.start(now);
    lfo.start(now);
    osc.stop(now + durationSec * 1.2);
    lfo.stop(now + durationSec * 1.2);
    return;
  }

  // Warm devotional chime / piano / mantra accompaniment
  const osc = ctx.createOscillator();
  const oscOver = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sine';
  oscOver.type = 'triangle';
  osc.frequency.setValueAtTime(freq, now);
  oscOver.frequency.setValueAtTime(freq * 2, now);

  const gOver = ctx.createGain();
  gOver.gain.setValueAtTime(0.24, now);

  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(style === 'mantra' || style === 'kirtan' ? 0.34 : 0.46, now + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, now + durationSec * 1.35);

  osc.connect(g);
  oscOver.connect(gOver);
  gOver.connect(g);
  g.connect(dest);
  osc.start(now);
  oscOver.start(now);
  osc.stop(now + durationSec * 1.4);
  oscOver.stop(now + durationSec * 1.4);
}

/**
 * Stop any currently playing alarm preview or active ringing alarm immediately.
 */
export function stopAlarmTone(): void {
  if (activePlayback) {
    const current = activePlayback;
    activePlayback = null;
    try {
      current.stop();
    } catch {
      // ignore
    }
  }
}

/**
 * Play a devotional alarm tone (one of the 32 built-in spiritual tones or a custom uploaded phone audio file).
 * - mode === 'preview': plays a clear preview and calls onEnded when finished.
 * - mode === 'ring': 100% Maximum Loudness (Web Audio GainNode boost + DynamicsCompressor limiter)
 *   in a continuous loop until stopAlarmTone() is explicitly called by Stop or Snooze!
 */
export async function playAlarmTone(options: {
  toneId?: string;
  mode: 'preview' | 'ring';
  volume?: number;
  onEnded?: () => void;
}): Promise<void> {
  stopAlarmTone();

  const { toneId, mode, volume = 1.0, onEnded } = options;
  const isRing = mode === 'ring';
  const safeVol = isRing ? 1.0 : Math.max(0.85, Math.min(1.0, volume));

  // 1. Check if toneId belongs to a custom uploaded phone audio file in IndexedDB
  if (toneId && toneId.startsWith('custom-tone-')) {
    const playableUrl = await getCustomAlarmAudio(toneId);
    if (playableUrl) {
      let stopped = false;
      const audio = new Audio(playableUrl);
      audio.volume = 1.0;
      audio.loop = isRing;
      audio.setAttribute('playsinline', 'true');

      // Boost custom phone audio via Web Audio GainNode + DynamicsCompressor for Maximum Loudness
      let boostSource: MediaElementAudioSourceNode | null = null;
      let boostGain: GainNode | null = null;
      let boostCompressor: DynamicsCompressorNode | null = null;
      const ctx = getAlarmAudioContext();
      if (ctx) {
        try {
          if (ctx.state === 'suspended') {
            await ctx.resume().catch(() => {});
          }
          boostSource = ctx.createMediaElementSource(audio);
          boostGain = ctx.createGain();
          boostGain.gain.setValueAtTime(isRing ? 2.6 : 1.45, ctx.currentTime);

          boostCompressor = ctx.createDynamicsCompressor();
          boostCompressor.threshold.setValueAtTime(-2, ctx.currentTime);
          boostCompressor.knee.setValueAtTime(6, ctx.currentTime);
          boostCompressor.ratio.setValueAtTime(8, ctx.currentTime);
          boostCompressor.attack.setValueAtTime(0.003, ctx.currentTime);
          boostCompressor.release.setValueAtTime(0.12, ctx.currentTime);

          boostSource.connect(boostGain);
          boostGain.connect(boostCompressor);
          boostCompressor.connect(ctx.destination);
        } catch {
          // Safe fallback: plays directly through HTMLAudioElement at volume 1.0
          boostSource = null;
        }
      }

      let previewTimeout: number | null = null;
      const cleanup = () => {
        if (stopped) return;
        stopped = true;
        if (previewTimeout !== null) window.clearTimeout(previewTimeout);
        try {
          audio.pause();
          audio.currentTime = 0;
        } catch {
          // ignore
        }
        try {
          boostSource?.disconnect();
          boostGain?.disconnect();
          boostCompressor?.disconnect();
        } catch {
          // ignore
        }
      };

      activePlayback = { stop: cleanup };

      audio.onended = () => {
        if (!stopped && !isRing) {
          cleanup();
          activePlayback = null;
          onEnded?.();
        }
      };

      if (!isRing) {
        previewTimeout = window.setTimeout(() => {
          if (!stopped) {
            cleanup();
            activePlayback = null;
            onEnded?.();
          }
        }, 12000);
      }

      try {
        await audio.play();
        return;
      } catch {
        cleanup();
        // Fall through to loud built-in devotional tone if audio fails
      }
    }
  }

  // 2. Built-in 32 Devotional Spiritual Tones & Mantras (with Maximum Loudness GainNode + Limiter)
  const tone = getSpiritualToneById(toneId);
  const ctx = getAlarmAudioContext();

  let stopped = false;
  let stepInterval: number | null = null;
  let wakeBellInterval: number | null = null;
  let previewStopTimer: number | null = null;
  let speechLoopTimer: number | null = null;
  const droneOscs: OscillatorNode[] = [];
  let masterGain: GainNode | null = null;

  const stopEverything = () => {
    if (stopped) return;
    stopped = true;
    if (stepInterval !== null) window.clearInterval(stepInterval);
    if (wakeBellInterval !== null) window.clearInterval(wakeBellInterval);
    if (previewStopTimer !== null) window.clearTimeout(previewStopTimer);
    if (speechLoopTimer !== null) window.clearTimeout(speechLoopTimer);

    if (masterGain && ctx) {
      try {
        masterGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.04);
      } catch {
        // ignore
      }
    }
    droneOscs.forEach((osc) => {
      try {
        osc.stop();
      } catch {
        // ignore
      }
    });

    if (tone.chantText && isSpeechSynthesisSupported()) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  };

  activePlayback = { stop: stopEverything };

  if (ctx) {
    if (ctx.state === 'suspended') {
      await ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;

    // Presence shelf filter boosts phone-speaker clarity (1.8 kHz – 4 kHz)
    const presenceFilter = ctx.createBiquadFilter();
    presenceFilter.type = 'highshelf';
    presenceFilter.frequency.setValueAtTime(1900, now);
    presenceFilter.gain.setValueAtTime(isRing ? 5.0 : 2.5, now);

    // Aggressive loudness maximizer / soft-clipping limiter
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(isRing ? -2.0 : -6.0, now);
    compressor.knee.setValueAtTime(6, now);
    compressor.ratio.setValueAtTime(isRing ? 8.5 : 5, now);
    compressor.attack.setValueAtTime(0.003, now);
    compressor.release.setValueAtTime(0.12, now);

    presenceFilter.connect(compressor);
    compressor.connect(ctx.destination);

    // Web Audio GainNode Maximum Loudness Boost (2.45x in Ring mode -> 100% loud without harsh distortion)
    masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.001, now);
    masterGain.gain.linearRampToValueAtTime(isRing ? 2.45 : safeVol * 1.35, now + 0.08);
    masterGain.connect(presenceFilter);

    // Sacred Tanpura drone underneath every devotional tone
    const droneFreqs = [tone.droneHz, tone.droneHz * 1.5, tone.droneHz * 2];
    droneFreqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f, now);
      g.gain.setValueAtTime(idx === 0 ? 0.16 : 0.07, now);
      osc.connect(g);
      g.connect(masterGain!);
      osc.start(now);
      droneOscs.push(osc);
    });

    // Trigger melody notes continuously in a loop
    let noteIdx = 0;
    const playStep = () => {
      if (stopped || !masterGain) return;
      const freq = tone.melodyHz[noteIdx % tone.melodyHz.length];
      noteIdx += 1;
      triggerInstrumentNote(ctx, masterGain, freq, tone.stepMs / 1000, tone.style);
    };

    playStep();
    stepInterval = window.setInterval(playStep, tone.stepMs);

    // In Ring mode, strike an unmistakable bright wake-up temple bell right away & every 3.2 seconds
    if (isRing) {
      triggerWakeupTempleBell(ctx, masterGain);
      wakeBellInterval = window.setInterval(() => {
        if (!stopped && masterGain) {
          triggerWakeupTempleBell(ctx, masterGain);
        }
      }, 3200);
    }
  }

  // If this devotional tone includes a Mantra / Shloka / Kirtan chant, voice it clearly in Hindi at 100% volume
  if (tone.chantText && isSpeechSynthesisSupported()) {
    const speakChant = () => {
      if (stopped) return;
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(tone.chantText!);
        utter.lang = 'hi-IN';
        utter.volume = 1.0;
        utter.rate = 0.86;
        utter.pitch = 1.0;
        const voice = pickBestHindiVoice();
        if (voice) utter.voice = voice;

        utter.onend = () => {
          if (stopped) return;
          if (isRing) {
            speechLoopTimer = window.setTimeout(speakChant, 900);
          } else {
            previewStopTimer = window.setTimeout(() => {
              if (!stopped) {
                stopEverything();
                activePlayback = null;
                onEnded?.();
              }
            }, 900);
          }
        };

        utter.onerror = () => {
          // Loud musical raga, wake-up bell & drone continue continuously even if browser TTS is unavailable
        };

        window.speechSynthesis.speak(utter);
      } catch {
        // Musical backdrop still plays loudly
      }
    };
    speakChant();
  }

  // Auto-stop preview cleanly (ring mode NEVER auto-stops — runs continuously until Stop/Snooze!)
  if (!isRing) {
    const maxPreviewMs = tone.chantText ? 11000 : 6800;
    previewStopTimer = window.setTimeout(() => {
      if (!stopped) {
        stopEverything();
        activePlayback = null;
        onEnded?.();
      }
    }, maxPreviewMs);
  }
}
