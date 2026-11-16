/**
 * Tiny Web Audio engine: a soft, self-generated music-box loop (no licensing issues)
 * plus gentle sound effects. Nothing plays until the visitor taps something.
 *
 * Graph: sources -> music | sfx bus -> master (mute-all) -> compressor -> speakers.
 * To use your own song instead of the music box, put an audio file URL in MUSIC_SRC.
 */
export const MUSIC_SRC: string | null = null;

type AnyWindow = Window & { webkitAudioContext?: typeof AudioContext };

let ctx: AudioContext | null = null;
let master: GainNode;
let musicBus: GainNode;
let sfxBus: GainNode;
let wet: GainNode;
let scheduler: number | null = null;
let nextNoteTime = 0;
let step = 0;
let musicOn = false;
let muted = false;
let fileAudio: HTMLAudioElement | null = null;
const listeners = new Set<(on: boolean) => void>();

const MASTER_LEVEL = 0.85;
const MUSIC_LEVEL = 0.8;

function ensure(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    if (!ctx) {
      const AC = window.AudioContext || (window as AnyWindow).webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      const comp = ctx.createDynamicsCompressor();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : MASTER_LEVEL;
      master.connect(comp);
      comp.connect(ctx.destination);

      // Soft echo for a dreamy room feel.
      const delay = ctx.createDelay(1);
      delay.delayTime.value = 0.3;
      const feedback = ctx.createGain();
      feedback.gain.value = 0.32;
      const tone = ctx.createBiquadFilter();
      tone.type = "lowpass";
      tone.frequency.value = 2400;
      delay.connect(tone);
      tone.connect(feedback);
      feedback.connect(delay);
      tone.connect(master);
      wet = ctx.createGain();
      wet.gain.value = 0.4;
      wet.connect(delay);

      musicBus = ctx.createGain();
      musicBus.gain.value = 0;
      musicBus.connect(master);
      musicBus.connect(wet);

      sfxBus = ctx.createGain();
      sfxBus.gain.value = 0.8;
      sfxBus.connect(master);
      sfxBus.connect(wet);

      document.addEventListener("visibilitychange", () => {
        if (!ctx) return;
        if (document.hidden) void ctx.suspend();
        else void ctx.resume();
      });
    }
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

/** Context for sound effects, or null when muted / unavailable. */
function sfx(): AudioContext | null {
  if (muted) return null;
  return ensure();
}

const freq = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

function bell(midi: number, time: number, dur: number, vol: number, bus: GainNode) {
  if (!ctx) return;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, time);
  g.gain.exponentialRampToValueAtTime(vol, time + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
  g.connect(bus);

  const o = ctx.createOscillator();
  o.type = "sine";
  o.frequency.value = freq(midi);
  o.connect(g);

  const overtone = ctx.createOscillator();
  const og = ctx.createGain();
  overtone.type = "sine";
  overtone.frequency.value = freq(midi) * 3.01;
  og.gain.value = 0.12;
  overtone.connect(og);
  og.connect(g);

  o.start(time);
  overtone.start(time);
  o.stop(time + dur + 0.05);
  overtone.stop(time + dur + 0.05);
}

function noise(c: AudioContext, seconds: number) {
  const len = Math.floor(c.sampleRate * seconds);
  const buffer = c.createBuffer(1, len, c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buffer;
  return src;
}

/** Filtered noise burst: breaths, paper, air. */
function air(
  c: AudioContext,
  at: number,
  dur: number,
  vol: number,
  from: number,
  to: number,
  type: BiquadFilterType = "bandpass",
) {
  const src = noise(c, dur + 0.05);
  const filter = c.createBiquadFilter();
  filter.type = type;
  filter.Q.value = 0.9;
  filter.frequency.setValueAtTime(from, at);
  filter.frequency.exponentialRampToValueAtTime(to, at + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(vol, at + dur * 0.25);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  src.connect(filter);
  filter.connect(g);
  g.connect(sfxBus);
  src.start(at);
  src.stop(at + dur + 0.05);
}

// Gentle I – vi – IV – V progression as music-box arpeggios.
const CHORDS = [
  [48, 55, 60, 64, 67, 72],
  [45, 52, 57, 60, 64, 69],
  [41, 48, 53, 57, 60, 65],
  [43, 50, 55, 59, 62, 67],
];
const PATTERN = [0, 2, 3, 4, 5, 4, 3, 2];
const EIGHTH = 0.34;

function schedule() {
  if (!ctx) return;
  while (nextNoteTime < ctx.currentTime + 0.5) {
    const chord = CHORDS[Math.floor(step / 8) % CHORDS.length] ?? CHORDS[0]!;
    const idx = PATTERN[step % 8] ?? 0;
    const isBass = idx === 0;
    bell((chord[idx] ?? 60) + (isBass ? 0 : 12), nextNoteTime, isBass ? 2.4 : 1.4, isBass ? 0.16 : 0.09, musicBus);
    nextNoteTime += EIGHTH;
    step++;
  }
}

function emit() {
  listeners.forEach((fn) => fn(musicOn));
}

function rampMusic(to: number, seconds: number) {
  if (!ctx) return;
  const t = ctx.currentTime;
  musicBus.gain.cancelScheduledValues(t);
  musicBus.gain.setValueAtTime(musicBus.gain.value, t);
  musicBus.gain.linearRampToValueAtTime(to, t + seconds);
}

export const audio = {
  /** Call from a tap so later sounds are allowed on mobile browsers. */
  unlock() {
    ensure();
  },

  isMusicOn: () => musicOn,
  isMuted: () => muted,

  subscribe(fn: (on: boolean) => void) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },

  /** Mute-all switch: silences music and every effect. */
  setMuted(value: boolean) {
    muted = value;
    if (fileAudio) fileAudio.muted = value;
    const c = ensure();
    if (!c) return;
    const t = c.currentTime;
    master.gain.cancelScheduledValues(t);
    master.gain.setValueAtTime(master.gain.value, t);
    master.gain.linearRampToValueAtTime(value ? 0 : MASTER_LEVEL, t + 0.3);
  },

  startMusic() {
    if (musicOn) return;
    if (MUSIC_SRC) {
      fileAudio ??= Object.assign(new Audio(MUSIC_SRC), { loop: true, volume: 0.5 });
      fileAudio.muted = muted;
      void fileAudio.play().catch(() => undefined);
    } else {
      const c = ensure();
      if (!c) return;
      rampMusic(MUSIC_LEVEL, 2);
      nextNoteTime = c.currentTime + 0.1;
      if (scheduler === null) scheduler = window.setInterval(schedule, 120);
    }
    musicOn = true;
    emit();
  },

  stopMusic() {
    if (!musicOn) return;
    if (fileAudio) fileAudio.pause();
    if (ctx) {
      rampMusic(0, 0.8);
      window.setTimeout(() => {
        if (!musicOn && scheduler !== null) {
          window.clearInterval(scheduler);
          scheduler = null;
        }
      }, 900);
    }
    musicOn = false;
    emit();
  },

  toggleMusic() {
    if (musicOn) audio.stopMusic();
    else audio.startMusic();
  },

  /** Sparkly rising chime. */
  chime() {
    const c = sfx();
    if (!c) return;
    const t = c.currentTime + 0.02;
    [79, 84, 88, 91, 96, 100].forEach((m, i) => bell(m, t + i * 0.07, 1.6, 0.12, sfxBus));
  },

  /** Three tiny high bells — a secret found, a new message. */
  sparkle() {
    const c = sfx();
    if (!c) return;
    const t = c.currentTime + 0.02;
    [96, 100, 103].forEach((m, i) => bell(m, t + i * 0.09, 1.2, 0.08, sfxBus));
  },

  /** Soft airy movement between chapters. */
  transition() {
    const c = sfx();
    if (!c) return;
    air(c, c.currentTime, 1.4, 0.07, 300, 1800);
  },

  /** Paper slide + crinkles + a warm chime — opening the envelope. */
  envelope() {
    const c = sfx();
    if (!c) return;
    const t = c.currentTime;
    air(c, t, 0.35, 0.12, 2500, 5000, "highpass");
    air(c, t + 0.35, 0.25, 0.09, 3000, 6000, "highpass");
    air(c, t + 0.7, 0.9, 0.08, 800, 2600);
    [72, 76, 79, 84].forEach((m, i) => bell(m, t + 0.9 + i * 0.12, 2, 0.08, sfxBus));
  },

  /** Short paper flick — turning a letter page. */
  pageFlip() {
    const c = sfx();
    if (!c) return;
    air(c, c.currentTime, 0.22, 0.12, 1800, 6000, "highpass");
  },

  /** Rising swell, a bright burst and a shimmering cascade — the gift opening. */
  giftOpen() {
    const c = sfx();
    if (!c) return;
    const t = c.currentTime;
    // swell
    const o = c.createOscillator();
    const f = c.createBiquadFilter();
    const g = c.createGain();
    o.type = "sawtooth";
    o.frequency.setValueAtTime(110, t);
    o.frequency.exponentialRampToValueAtTime(220, t + 2.2);
    f.type = "lowpass";
    f.frequency.setValueAtTime(200, t);
    f.frequency.exponentialRampToValueAtTime(2200, t + 2.2);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.06, t + 1.8);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 3.2);
    o.connect(f);
    f.connect(g);
    g.connect(sfxBus);
    o.start(t);
    o.stop(t + 3.3);
    air(c, t + 0.2, 1.8, 0.05, 400, 4000);
    // burst + cascade
    const b = t + 2.1;
    [60, 64, 67, 72].forEach((m) => bell(m, b, 3, 0.07, sfxBus));
    [84, 88, 91, 96, 100, 103, 108].forEach((m, i) => bell(m, b + 0.1 + i * 0.08, 2, 0.08, sfxBus));
  },

  /** Two soft low thumps. */
  heartbeat() {
    const c = sfx();
    if (!c) return;
    const t = c.currentTime;
    [0, 0.22].forEach((d, i) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(90, t + d);
      o.frequency.exponentialRampToValueAtTime(45, t + d + 0.25);
      g.gain.setValueAtTime(0.0001, t + d);
      g.gain.exponentialRampToValueAtTime(i ? 0.25 : 0.35, t + d + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.3);
      o.connect(g);
      g.connect(sfxBus);
      o.start(t + d);
      o.stop(t + d + 0.35);
    });
    bell(96, t + 0.5, 1.5, 0.05, sfxBus);
  },

  /** Soft breath "whoosh" — blowing out the candles. */
  whoosh() {
    const c = sfx();
    if (!c) return;
    air(c, c.currentTime, 0.9, 0.25, 700, 2400);
  },

  /** "Happy Birthday" (public-domain melody) on the music box; background music dips meanwhile. */
  happyBirthday() {
    const c = sfx();
    if (!c) return;
    const beat = 0.42;
    const tune: [number, number][] = [
      [67, 0.75], [67, 0.25], [69, 1], [67, 1], [72, 1], [71, 2],
      [67, 0.75], [67, 0.25], [69, 1], [67, 1], [74, 1], [72, 2],
      [67, 0.75], [67, 0.25], [79, 1], [76, 1], [72, 1], [71, 1], [69, 2],
      [77, 0.75], [77, 0.25], [76, 1], [72, 1], [74, 1], [72, 3],
    ];
    let t = c.currentTime + 0.1;
    const total = tune.reduce((s, [, d]) => s + d, 0) * beat;
    if (musicOn && !MUSIC_SRC) {
      musicBus.gain.cancelScheduledValues(t);
      musicBus.gain.setValueAtTime(musicBus.gain.value, c.currentTime);
      musicBus.gain.linearRampToValueAtTime(0.12, t + 0.4);
      musicBus.gain.setValueAtTime(0.12, t + total);
      musicBus.gain.linearRampToValueAtTime(MUSIC_LEVEL, t + total + 2);
    }
    for (const [m, d] of tune) {
      bell(m + 12, t, Math.max(1, d * beat * 2.2), 0.13, sfxBus);
      t += d * beat;
    }
  },
};
