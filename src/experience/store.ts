import { create } from "zustand";
import { audio } from "@/lib/audio";
import { CHAPTERS } from "./chapters";
import { letterPages, photoMessages, secrets } from "@/content/messages";

export type Quality = "low" | "mid" | "high";
export type Mode = "loading" | "3d" | "css";

type Interaction = {
  heartTouched: boolean;
  envelopeOpen: boolean;
  letterPage: number;
  photoMsg: number;
  giftOpen: boolean;
  candlesLit: boolean;
  blownCount: number;
  heartFormed: boolean;
  /** Increments on each tap of the cosmic heart (drives the heartbeat). */
  beat: number;
};

type State = Interaction & {
  chapter: number;
  /** performance.now() of the last chapter change, for transitions. */
  chapterChangedAt: number;
  maxVisited: number;
  found: number[];
  activeSecret: number | null;
  mode: Mode;
  quality: Quality;
  soundOn: boolean;
  reduced: boolean;
  setReduced: (r: boolean) => void;

  goTo: (i: number) => void;
  next: () => void;
  prev: () => void;
  restart: () => void;
  touchHeart: () => void;
  openEnvelope: () => void;
  setLetterPage: (p: number) => void;
  nextPhotoMsg: () => void;
  openGift: () => void;
  resetGift: () => void;
  toggleCandles: () => void;
  setHeartFormed: () => void;
  tapCosmicHeart: () => void;
  findSecret: (id: number) => void;
  closeSecret: () => void;
  setMode: (m: Mode) => void;
  setQuality: (q: Quality) => void;
  toggleSound: () => void;
};

const initialInteraction: Interaction = {
  heartTouched: false,
  envelopeOpen: false,
  letterPage: 0,
  photoMsg: 0,
  giftOpen: false,
  candlesLit: true,
  blownCount: 0,
  heartFormed: false,
  beat: 0,
};

const now = () => (typeof performance === "undefined" ? 0 : performance.now());
export const LAST = CHAPTERS.length - 1;

export const useStory = create<State>()((set, get) => ({
  ...initialInteraction,
  chapter: 0,
  chapterChangedAt: 0,
  maxVisited: 0,
  found: [],
  activeSecret: null,
  mode: "loading",
  quality: "mid",
  soundOn: true,
  reduced: false,
  setReduced: (reduced) => set({ reduced }),

  goTo: (i) => {
    const target = Math.max(0, Math.min(LAST, i));
    if (target === get().chapter) return;
    audio.transition();
    const patch: Partial<State> = {
      chapter: target,
      chapterChangedAt: now(),
      activeSecret: null,
      maxVisited: Math.max(get().maxVisited, target),
    };
    // Re-entering the final chapter replays the heart forming.
    if (CHAPTERS[target] === "cosmic") patch.heartFormed = false;
    set(patch);
    if (CHAPTERS[target] === "cake") window.setTimeout(() => audio.happyBirthday(), 1600);
  },
  next: () => get().goTo(get().chapter + 1),
  prev: () => get().goTo(get().chapter - 1),
  restart: () => {
    audio.transition();
    set({ ...initialInteraction, chapter: 0, chapterChangedAt: now(), activeSecret: null });
  },

  touchHeart: () => {
    audio.unlock();
    audio.chime();
    set({ heartTouched: true });
  },
  openEnvelope: () => {
    if (get().envelopeOpen) return;
    audio.envelope();
    set({ envelopeOpen: true, letterPage: 0 });
  },
  setLetterPage: (p) => {
    const page = Math.max(0, Math.min(letterPages.length - 1, p));
    if (page === get().letterPage) return;
    audio.pageFlip();
    set({ letterPage: page });
  },
  nextPhotoMsg: () => {
    audio.sparkle();
    set({ photoMsg: (get().photoMsg + 1) % photoMessages.length });
  },
  openGift: () => {
    if (get().giftOpen) return;
    audio.giftOpen();
    set({ giftOpen: true });
  },
  resetGift: () => set({ giftOpen: false }),
  toggleCandles: () => {
    const lit = !get().candlesLit;
    if (lit) audio.chime();
    else audio.whoosh();
    set({ candlesLit: lit, blownCount: lit ? get().blownCount : get().blownCount + 1 });
  },
  setHeartFormed: () => {
    if (!get().heartFormed) set({ heartFormed: true });
  },
  tapCosmicHeart: () => {
    audio.heartbeat();
    set({ beat: get().beat + 1 });
  },

  findSecret: (id) => {
    if (id < 0 || id >= secrets.length) return;
    audio.sparkle();
    const found = get().found.includes(id) ? get().found : [...get().found, id];
    set({ found, activeSecret: id });
  },
  closeSecret: () => set({ activeSecret: null }),

  setMode: (mode) => set({ mode }),
  setQuality: (quality) => set({ quality }),
  toggleSound: () => {
    const soundOn = !get().soundOn;
    audio.setMuted(!soundOn);
    set({ soundOn });
  },
}));

export const chapterId = (i: number) => CHAPTERS[Math.max(0, Math.min(LAST, i))]!;
