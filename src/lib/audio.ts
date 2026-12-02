/**
 * Tiny Web Audio engine: a soft, self-generated music-box loop (no licensing issues),
 * a "Happy Birthday" tune played only on request, and gentle sound effects.
 * Nothing plays until the visitor taps something.
 *
 * Graph: sources -> music | tune | sfx bus -> master (mute-all) -> compressor -> speakers.
 * Music, effects and mute-all are independent switches. Mute-all stops every playing
 * sound (not just turns it down) and suspends the audio engine.
 * To use your own song instead of the music box, put an audio file URL in MUSIC_SRC.
 */
export const MUSIC_SRC: string | null = null;

type AnyWindow = Window & { webkitAudioContext?: typeof AudioContext };
export type AudioSnapshot = { music: boolean; sfx: boolean; muted: boolean; tune: boolean };

let ctx: AudioContext | null = null;
let master: GainNode;
let musicBus: GainNode;
let tuneBus: GainNode;
let sfxBus: GainNode;
let wet: GainNode;
let scheduler: number | null = null;
let nextNoteTime = 0;
let step = 0;
let musicOn = false;
let unlocked = false;
let sfxOn = true;
let muted = false;
let tunePlaying = false;
let tuneTimer: number | null = null;
let fileAudio: HTMLAudioElement | null = null;
let snap: AudioSnapshot = { music: false, sfx: true, muted: false, tune: false };
const listeners = new Set<() => void>();
/** Every sound effect currently playing, so it can be stopped at once. */
const liveSfx = new Set<AudioScheduledSourceNode>();
const liveTune = new Set<AudioScheduledSourceNode>();
const liveMusic = new Set<AudioScheduledSourceNode>();

const MASTER_LEVEL = 0.85;
const MUSIC_LEVEL = 0.8;
const MUSIC_DUCKED = 0.12;

function track(node: AudioScheduledSourceNode, bag: Set<AudioScheduledSourceNode>) {
  bag.add(node);
  node.onended = () => bag.delete(node);
}

function stopAll(bag: Set<AudioScheduledSourceNode>) {
  bag.forEach((n) => {
    try {
      n.stop();
    } catch {
      /* already stopped */
    }
  });
  bag.clear();
}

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

      tuneBus = ctx.createGain();
      tuneBus.gain.value = 1;
      tuneBus.connect(master);
      tuneBus.connect(wet);

      sfxBus = ctx.createGain();
      sfxBus.gain.value = 0.8;
      sfxBus.connect(master);
      sfxBus.connect(wet);

      document.addEventListener("visibilitychange", () => {
        if (!ctx) return;
        if (document.hidden) void ctx.suspend();
        else if (!muted) void ctx.resume();
      });
    }
    if (ctx.state === "suspended" && !muted) void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

/** Context for sound effects, or null when effects are off / muted / unavailable. */
function sfx(): AudioContext | null {
  if (!unlocked || muted || !sfxOn) return null;
  return ensure();
}

const freq = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

function bell(midi: number, time: number, dur: number, vol: number, bus: GainNode, bag: Set<AudioScheduledSourceNode> = liveSfx) {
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
  track(o, bag);
  track(overtone, bag);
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
function air(c: AudioContext, at: number, dur: number, vol: number, from: number, to: number, type: BiquadFilterType = "bandpass") {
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
  track(src, liveSfx);
}

function osc(c: AudioContext, type: OscillatorType) {
  const o = c.createOscillator();
  o.type = type;
  track(o, liveSfx);
  return o;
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
  if (!ctx || muted || !musicOn || document.hidden) return;
  while (nextNoteTime < ctx.currentTime + 0.5) {
    const chord = CHORDS[Math.floor(step / 8) % CHORDS.length] ?? [48, 55, 60, 64, 67, 72];
    const idx = PATTERN[step % 8] ?? 0;
    const isBass = idx === 0;
    bell((chord[idx] ?? 60) + (isBass ? 0 : 12), nextNoteTime, isBass ? 2.4 : 1.4, isBass ? 0.16 : 0.09, musicBus, liveMusic);
    nextNoteTime += EIGHTH;
    step++;
  }
}

function emit() {
  snap = { music: musicOn, sfx: sfxOn, muted, tune: tunePlaying };
  listeners.forEach((fn) => fn());
}

function rampMusic(to: number, seconds: number) {
  if (!ctx) return;
  const t = ctx.currentTime;
  musicBus.gain.cancelScheduledValues(t);
  musicBus.gain.setValueAtTime(musicBus.gain.value, t);
  musicBus.gain.linearRampToValueAtTime(to, t + seconds);
}

/** Actually produce the background music (only when it is on and nothing is muted). */
function playMusicNow() {
  if (!musicOn || muted) return;
  if (MUSIC_SRC) {
    fileAudio ??= Object.assign(new Audio(MUSIC_SRC), { loop: true, volume: 0.5 });
    void fileAudio.play().catch(() => undefined);
    return;
  }
  const c = ensure();
  if (!c) return;
  rampMusic(tunePlaying ? MUSIC_DUCKED : MUSIC_LEVEL, 2);
  if (scheduler === null) {
    nextNoteTime = c.currentTime + 0.1;
    scheduler = window.setInterval(schedule, 120);
  }
}

function haltMusicNow(fade: number) {
  fileAudio?.pause();
  if (!ctx) return;
  rampMusic(0, fade);
  window.setTimeout(() => {
    if ((!musicOn || muted) && scheduler !== null) {
      window.clearInterval(scheduler);
      scheduler = null;
    }
  }, fade * 1000 + 100);
}

function endTune() {
  if (tuneTimer !== null) window.clearTimeout(tuneTimer);
  tuneTimer = null;
  stopAll(liveTune);
  if (tunePlaying && musicOn && !muted && !MUSIC_SRC) rampMusic(MUSIC_LEVEL, 1.5);
  tunePlaying = false;
}

export const audio = {
  /** Call from a tap so later sounds are allowed on mobile browsers. */
  unlock() {
    unlocked = true;
    ensure();
  },

  isMusicOn: () => musicOn,
  isMuted: () => muted,
  isSfxOn: () => sfxOn,
  getSnapshot: () => snap,

  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },

  /** Mute-all switch: stops music, the birthday tune and every effect, and pauses the engine. */
  setMuted(value: boolean) {
    if (value === muted) return;
    muted = value;
    if (value) {
      stopAll(liveSfx);
      endTune();
      haltMusicNow(0.05);
      stopAll(liveMusic);
      if (scheduler !== null) window.clearInterval(scheduler);
      scheduler = null;
      if (ctx) {
        const t = ctx.currentTime;
        master.gain.cancelScheduledValues(t);
        master.gain.setValueAtTime(0, t);
        void ctx.suspend();
      }
    } else {
      const c = ensure();
      if (c) {
        void c.resume();
        const t = c.currentTime;
        master.gain.cancelScheduledValues(t);
        master.gain.setValueAtTime(0, t);
        master.gain.linearRampToValueAtTime(MASTER_LEVEL, t + 0.3);
      }
      playMusicNow();
    }
    emit();
  },

  /** Sound-effects switch, independent of the music. */
  setSfx(on: boolean) {
    if (on === sfxOn) return;
    sfxOn = on;
    if (!on) stopAll(liveSfx);
    emit();
  },

  startMusic() {
    if (musicOn) return;
    audio.unlock();
    musicOn = true;
    playMusicNow();
    emit();
  },

  stopMusic() {
    if (!musicOn) return;
    musicOn = false;
    haltMusicNow(0.8);
    emit();
  },

  toggleMusic() {
    if (musicOn) audio.stopMusic();
    else audio.startMusic();
  },

  /** "Happy Birthday" (public-domain melody) on the music box — only when she asks for it. */
  playTune() {
    if (muted) return;
    audio.unlock();
    const c = ensure();
    if (!c) return;
    endTune();
    const beat = 0.42;
    const tune: [number, number][] = [
      [67, 0.75], [67, 0.25], [69, 1], [67, 1], [72, 1], [71, 2],
      [67, 0.75], [67, 0.25], [69, 1], [67, 1], [74, 1], [72, 2],
      [67, 0.75], [67, 0.25], [79, 1], [76, 1], [72, 1], [71, 1], [69, 2],
      [77, 0.75], [77, 0.25], [76, 1], [72, 1], [74, 1], [72, 3],
    ];
    let t = c.currentTime + 0.1;
    const total = tune.reduce((s, [, d]) => s + d, 0) * beat;
    if (musicOn && !MUSIC_SRC) rampMusic(MUSIC_DUCKED, 0.4);
    for (const [m, d] of tune) {
      bell(m + 12, t, Math.max(1, d * beat * 2.2), 0.13, tuneBus, liveTune);
      t += d * beat;
    }
    tunePlaying = true;
    tuneTimer = window.setTimeout(() => {
      tuneTimer = null;
      endTune();
      emit();
    }, (total + 1.2) * 1000);
    emit();
  },

  stopTune() {
    if (!tunePlaying) return;
    endTune();
    emit();
  },

  /** Dev/test probe: what is really running right now. */
  debug: () => ({ ctx: ctx?.state ?? "none", sfxNodes: liveSfx.size, tuneNodes: liveTune.size, musicNodes: liveMusic.size, scheduler: scheduler !== null, ...snap }),

  /** Sparkly rising chime. */
  chime() {
    const c = sfx();
    if (!c) return;
    const t = c.currentTime + 0.02;
    [79, 84, 88, 91, 96, 100].forEach((m, i) => bell(m, t + i * 0.07, 1.6, 0.12, sfxBus));
  },

  /** Three tiny high bells — a new message. */
  sparkle() {
    const c = sfx();
    if (!c) return;
    const t = c.currentTime + 0.02;
    [96, 100, 103].forEach((m, i) => bell(m, t + i * 0.09, 1.2, 0.08, sfxBus));
  },

  /** A secret star found: a soft shimmer that rises and blooms. */
  secret() {
    const c = sfx();
    if (!c) return;
    const t = c.currentTime + 0.02;
    air(c, t, 0.9, 0.04, 2000, 9000, "highpass");
    [84, 88, 91, 96, 100, 103, 108].forEach((m, i) => bell(m, t + i * 0.06, 1.8, 0.07, sfxBus));
    [72, 79].forEach((m) => bell(m, t + 0.45, 2.6, 0.06, sfxBus));
  },

  /** Soft airy movement between chapters. */
  transition() {
    const c = sfx();
    if (!c) return;
    air(c, c.currentTime, 1.8, 0.06, 260, 1600);
  },

  /** Seal crack, flap, paper slide and a warm chime — opening the envelope (matches the 3D timing). */
  envelope() {
    const c = sfx();
    if (!c) return;
    const t = c.currentTime;
    air(c, t + 0.9, 0.08, 0.16, 1500, 3000, "highpass"); // seal snap
    air(c, t + 1.25, 0.45, 0.08, 2500, 5000, "highpass"); // flap
    air(c, t + 2.2, 1.1, 0.08, 900, 3400); // letter sliding out
    [72, 76, 79, 84].forEach((m, i) => bell(m, t + 3.2 + i * 0.12, 2, 0.07, sfxBus));
  },

  /** Short paper flick — turning a letter page. */
  pageFlip() {
    const c = sfx();
    if (!c) return;
    air(c, c.currentTime, 0.22, 0.12, 1800, 6000, "highpass");
  },

  /** Rumble, a pop, then a shimmering cascade — the gift opening (matches the 3D timing). */
  giftOpen() {
    const c = sfx();
    if (!c) return;
    const t = c.currentTime;
    // rising tension while the box trembles
    const o = osc(c, "sawtooth");
    const f = c.createBiquadFilter();
    const g = c.createGain();
    o.frequency.setValueAtTime(90, t);
    o.frequency.exponentialRampToValueAtTime(200, t + 1.5);
    f.type = "lowpass";
    f.frequency.setValueAtTime(180, t);
    f.frequency.exponentialRampToValueAtTime(1600, t + 1.5);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.05, t + 1.3);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);
    o.connect(f);
    f.connect(g);
    g.connect(sfxBus);
    o.start(t);
    o.stop(t + 1.9);
    air(c, t + 0.8, 0.6, 0.05, 2000, 5000, "highpass"); // ribbon sliding
    air(c, t + 1.45, 0.25, 0.14, 300, 1200); // lid pop
    const b = t + 1.6;
    [60, 64, 67, 72].forEach((m) => bell(m, b, 3, 0.07, sfxBus));
    [84, 88, 91, 96, 100, 103, 108].forEach((m, i) => bell(m, b + 0.1 + i * 0.08, 2, 0.08, sfxBus));
  },

  /** Two soft low thumps. */
  heartbeat() {
    const c = sfx();
    if (!c) return;
    const t = c.currentTime;
    [0, 0.22].forEach((d, i) => {
      const o = osc(c, "sine");
      const g = c.createGain();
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

  /** A deep, slow swell — the cosmic heart's light wave. */
  swell() {
    const c = sfx();
    if (!c) return;
    const t = c.currentTime;
    [48, 55, 60, 64].forEach((m, i) => bell(m, t + i * 0.15, 4, 0.05, sfxBus));
    air(c, t, 2.6, 0.04, 200, 900);
  },

  /** Soft breath "whoosh" — blowing out the candles. */
  whoosh() {
    const c = sfx();
    if (!c) return;
    air(c, c.currentTime, 0.9, 0.25, 700, 2400);
  },
};
