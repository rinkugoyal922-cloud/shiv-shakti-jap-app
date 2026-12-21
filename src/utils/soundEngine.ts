import { ClickSoundId } from '../types';

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

/**
 * Call synchronously inside user tap handlers (Bead tap, Play, Mic, Om Toggle)
 * so Android/iOS browsers allow loud Web Audio playback inside async voice callbacks.
 */
export function unlockAudioContext(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    // Silent 1-sample warm-up unlocks Safari / Android Chrome Web Audio pipeline reliably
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
 * Play authentic resonant brass Temple Bell chime on 108-bead Mala or Target completion.
 */
export function playTempleBell(volume = 0.8): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.setValueAtTime(Math.max(0.05, Math.min(1, volume)) * 0.42, now);
  master.connect(ctx.destination);

  // Brass temple bell harmonic partials
  const partials = [
    { freq: 528, gain: 0.7, decay: 2.8 },
    { freq: 1056, gain: 0.42, decay: 2.1 },
    { freq: 1588, gain: 0.25, decay: 1.5 },
    { freq: 2116, gain: 0.14, decay: 1.1 },
    { freq: 2645, gain: 0.08, decay: 0.75 },
  ];

  partials.forEach(({ freq, gain, decay }) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gain, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + decay);

    osc.connect(g);
    g.connect(master);
    osc.start(now);
    osc.stop(now + decay + 0.05);
  });
}

let activeOmGain: GainNode | null = null;

/**
 * High-Clarity, 100% Full-Volume Sacred 'ॐ' Naad + Temple Bell Resonance.
 * Tuned with mobile-speaker-audible vocal harmonics (272Hz, 408Hz, 544Hz, 680Hz)
 * layered with a crisp brass temple bell chime (528Hz, 1056Hz, 1584Hz) and a
 * gentle dynamics limiter so every bead touch is clearly heard even when the phone
 * is resting nearby on the floor.
 */
export function playSoftOmTone(volume = 1.0): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  // Cleanly taper any overlapping previous Om tone so rapid taps stay crisp and distortion-free
  if (activeOmGain) {
    try {
      activeOmGain.gain.cancelScheduledValues(now);
      activeOmGain.gain.setTargetAtTime(0.0001, now, 0.025);
    } catch {
      // ignore
    }
  }

  // Gentle output limiter at -1.5 dB lets us drive full 100% loudness with crystal clarity & zero clipping
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.setValueAtTime(-1.5, now);
  compressor.knee.setValueAtTime(6, now);
  compressor.ratio.setValueAtTime(3.5, now);
  compressor.attack.setValueAtTime(0.002, now);
  compressor.release.setValueAtTime(0.09, now);
  compressor.connect(ctx.destination);

  // True 100% full-volume output for unmistakable clarity on phone speakers
  const effectiveVol = Math.max(0.96, Math.min(1.0, volume > 0 ? Math.max(1.0, volume) : 1.0));

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, now);
  master.gain.linearRampToValueAtTime(effectiveVol, now + 0.012);
  master.gain.exponentialRampToValueAtTime(effectiveVol * 0.8, now + 0.26);
  master.gain.exponentialRampToValueAtTime(0.0001, now + 0.86);
  master.connect(compressor);
  activeOmGain = master;

  // --- Layer 1: Rich Full-Volume Harmonic 'ॐ' Vocal Formant Naad ---
  const omFormant = ctx.createBiquadFilter();
  omFormant.type = 'peaking';
  omFormant.frequency.setValueAtTime(580, now); // Strong human 'Omm' vocal resonance for mobile speakers
  omFormant.Q.setValueAtTime(1.2, now);
  omFormant.gain.setValueAtTime(8, now);
  omFormant.connect(master);

  const omPartials: { freq: number; type: OscillatorType; gain: number; decay: number }[] = [
    { freq: 136.1, type: 'sine', gain: 0.45, decay: 0.84 },      // Sacred Om fundamental
    { freq: 272.2, type: 'triangle', gain: 0.72, decay: 0.8 },   // Bold 2nd harmonic (projects strongly on phones)
    { freq: 408.3, type: 'triangle', gain: 0.58, decay: 0.74 },  // 3rd harmonic ('Oo' resonance)
    { freq: 544.4, type: 'sine', gain: 0.48, decay: 0.66 },      // 4th harmonic (high-clarity mid projection)
    { freq: 680.5, type: 'sine', gain: 0.3, decay: 0.5 },        // 5th harmonic (warm vocal presence)
  ];

  omPartials.forEach(({ freq, type, gain, decay }) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    // Subtle meditative glide into 'Mmm' resonance
    osc.frequency.exponentialRampToValueAtTime(freq * 0.994, now + decay);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gain, now + 0.018);
    g.gain.exponentialRampToValueAtTime(0.0001, now + decay);

    osc.connect(g);
    g.connect(omFormant);
    osc.start(now);
    osc.stop(now + decay + 0.04);
  });

  // --- Layer 2: Bright Sacred Temple Bell Resonance (instant ear clarity) ---
  const bellPartials = [
    { freq: 528, gain: 0.58, decay: 0.82 },
    { freq: 1056, gain: 0.44, decay: 0.62 },
    { freq: 1588, gain: 0.28, decay: 0.44 },
    { freq: 2116, gain: 0.16, decay: 0.3 },
  ];

  bellPartials.forEach(({ freq, gain, decay }) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gain, now + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, now + decay);

    osc.connect(g);
    g.connect(master);
    osc.start(now);
    osc.stop(now + decay + 0.04);
  });
}

/**
 * Play subtle tactile feedback sound for button clicks & bead movement.
 */
export function playBeadClickSound(soundId: ClickSoundId, volume = 0.7): void {
  if (soundId === 'silent') return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const vol = Math.max(0.05, Math.min(1, volume));

  if (soundId === 'bell') {
    // Gentle soft temple chime ping
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(872, now + 0.35);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol * 0.18, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);

    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.38);
    return;
  }

  if (soundId === 'drum') {
    // Warm Mridangam / Tabla tap
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(195, now);
    osc.frequency.exponentialRampToValueAtTime(82, now + 0.14);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol * 0.32, now + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);
    return;
  }

  // 'tick' — Authentic wooden bead click
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(640, now);
  osc.frequency.exponentialRampToValueAtTime(220, now + 0.045);

  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(vol * 0.22, now + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.06);
}

/**
 * Gentle, very soft reverse wood tap for "-1 Manka Peeche" undo action.
 * Intentionally quiet and low-pitched so it never resembles the forward Om/bell chime.
 */
export function playSoftUndoTap(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(125, now + 0.045);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.09, now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  } catch {
    // ignore audio errors
  }
}

/**
 * Trigger haptic vibration if supported & enabled.
 */
export function triggerHaptic(enabled: boolean, pattern: number | number[] = 25): void {
  if (!enabled) return;
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore unsupported environments
    }
  }
}
