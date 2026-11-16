/**
 * Tiny Web Audio engine: a soft, self-generated music-box loop (no licensing issues)
 * plus gentle sound effects. Nothing plays until the visitor taps something.
 *
 * To use your own song instead, put an audio file URL in MUSIC_SRC.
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
let fileAudio: HTMLAudioElement | null = null;
const listeners = new Set<(on: boolean) => void>();

function ensure(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    if (!ctx) {
      const AC = window.AudioContext || (window as AnyWindow).webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      const comp = ctx.createDynamicsCompressor();
      master = ctx.createGain();
      master.gain.value = 0.85;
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
    }
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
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

export const audio = {
  /** Call from a tap so later sounds are allowed on mobile browsers. */
  unlock() {
    ensure();
  },

  isMusicOn: () => musicOn,

  subscribe(fn: (on: boolean) => void) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },

  startMusic() {
    if (musicOn) return;
    if (MUSIC_SRC) {
      fileAudio ??= Object.assign(new Audio(MUSIC_SRC), { loop: true, volume: 0.5 });
      void fileAudio.play().catch(() => undefined);
    } else {
      const c = ensure();
      if (!c) return;
      musicBus.gain.cancelScheduledValues(c.currentTime);
      musicBus.gain.setValueAtTime(musicBus.gain.value, c.currentTime);
      musicBus.gain.linearRampToValueAtTime(0.9, c.currentTime + 2);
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
      const t = ctx.currentTime;
      musicBus.gain.cancelScheduledValues(t);
      musicBus.gain.setValueAtTime(musicBus.gain.value, t);
      musicBus.gain.linearRampToValueAtTime(0, t + 0.8);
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

  /** Sparkly rising chime — gift opening. */
  chime() {
    const c = ensure();
    if (!c) return;
    const t = c.currentTime + 0.02;
    [79, 84, 88, 91, 96, 100].forEach((m, i) => bell(m, t + i * 0.07, 1.6, 0.12, sfxBus));
  },

  /** Soft breath "whoosh" — blowing out the candles. */
  whoosh() {
    const c = ensure();
    if (!c) return;
    const len = Math.floor(c.sampleRate * 0.6);
    const buffer = c.createBuffer(1, len, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buffer;
    const filter = c.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.value = 0.8;
    const t = c.currentTime;
    filter.frequency.setValueAtTime(700, t);
    filter.frequency.exponentialRampToValueAtTime(2400, t + 0.5);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.25, t + 0.06);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
    src.connect(filter);
    filter.connect(g);
    g.connect(sfxBus);
    src.start(t);
  },

  /** "Happy Birthday" (public-domain melody) on the music box; background music dips meanwhile. */
  happyBirthday() {
    const c = ensure();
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
      musicBus.gain.linearRampToValueAtTime(0.15, t + 0.4);
      musicBus.gain.setValueAtTime(0.15, t + total);
      musicBus.gain.linearRampToValueAtTime(0.9, t + total + 2);
    }
    for (const [m, d] of tune) {
      bell(m + 12, t, Math.max(1, d * beat * 2.2), 0.13, sfxBus);
      t += d * beat;
    }
  },
};
