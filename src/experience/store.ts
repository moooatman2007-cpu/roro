import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { audio } from "@/lib/audio";
import { haptic } from "@/lib/haptics";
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

export const useStory = create<State>()(persist((set, get) => ({
  ...initialInteraction,
  chapter: 0,
  chapterChangedAt: 0,
  maxVisited: 0,
  found: [],
  activeSecret: null,
  mode: "loading",
  quality: "mid",
  reduced: false,
  setReduced: (reduced) => set({ reduced }),

  goTo: (i) => {
    const target = Math.max(0, Math.min(LAST, i));
    if (target === get().chapter) return;
    // The birthday tune belongs to the cake scene; leaving it stops the tune.
    if (CHAPTERS[get().chapter] === "cake") audio.stopTune();
    audio.transition();
    const patch: Partial<State> = {
      chapter: target,
      chapterChangedAt: now(),
      activeSecret: null,
      maxVisited: Math.max(get().maxVisited, target),
    };
    // Re-entering the final chapter replays the heart forming.
    if (CHAPTERS[target] === "cosmic") patch.heartFormed = false;
    // Nothing plays by itself here: the birthday tune only starts from its button.
    set(patch);
  },
  next: () => get().goTo(get().chapter + 1),
  prev: () => get().goTo(get().chapter - 1),
  restart: () => {
    audio.stopTune();
    audio.transition();
    set({
      ...initialInteraction,
      chapter: 0,
      chapterChangedAt: now(),
      maxVisited: 0,
      found: [],
      activeSecret: null,
    });
  },

  touchHeart: () => {
    audio.unlock();
    audio.chime();
    haptic(18);
    set({ heartTouched: true });
  },
  openEnvelope: () => {
    if (get().envelopeOpen) return;
    audio.envelope();
    haptic(12);
    set({ envelopeOpen: true, letterPage: 0 });
  },
  setLetterPage: (p) => {
    const page = Math.max(0, Math.min(letterPages.length - 1, p));
    if (page === get().letterPage) return;
    audio.pageFlip();
    haptic(8);
    set({ letterPage: page });
  },
  nextPhotoMsg: () => {
    audio.sparkle();
    haptic(8);
    set({ photoMsg: (get().photoMsg + 1) % photoMessages.length });
  },
  openGift: () => {
    if (get().giftOpen) return;
    audio.giftOpen();
    haptic([12, 32, 14]);
    set({ giftOpen: true });
  },
  resetGift: () => set({ giftOpen: false }),
  toggleCandles: () => {
    const lit = !get().candlesLit;
    if (lit) audio.chime();
    else audio.whoosh();
    haptic(lit ? 10 : [18, 35, 10]);
    set({ candlesLit: lit, blownCount: lit ? get().blownCount : get().blownCount + 1 });
  },
  setHeartFormed: () => {
    if (!get().heartFormed) set({ heartFormed: true });
  },
  tapCosmicHeart: () => {
    audio.heartbeat();
    haptic(14);
    set({ beat: get().beat + 1 });
  },

  findSecret: (id) => {
    if (id < 0 || id >= secrets.length) return;
    audio.secret();
    haptic([8, 24, 8]);
    const found = get().found.includes(id) ? get().found : [...get().found, id];
    set({ found, activeSecret: id });
  },
  closeSecret: () => set({ activeSecret: null }),

  setMode: (mode) => set({ mode }),
  setQuality: (quality) => set({ quality }),
}), {
  name: "roqaya-birthday-progress-v1",
  version: 1,
  storage: createJSONStorage(() => localStorage),
  // Keep the visitor's place and completed interactions, not transient UI/audio state.
  partialize: (state) => ({
    chapter: state.chapter,
    maxVisited: state.maxVisited,
    found: state.found,
    heartTouched: state.heartTouched,
    envelopeOpen: state.envelopeOpen,
    letterPage: state.letterPage,
    photoMsg: state.photoMsg,
    giftOpen: state.giftOpen,
    candlesLit: state.candlesLit,
    blownCount: state.blownCount,
    heartFormed: state.heartFormed,
  }),
}));

/** Seconds since the current chapter began (camera flights and reveals are timed from it). */
export const sinceChapter = () => (now() - useStory.getState().chapterChangedAt) / 1000;
/** How long the camera takes to fly into a chapter. */
export const flightSeconds = (chapter: number, reduced: boolean) => (reduced ? 1 : CHAPTERS[chapter] === "cosmic" ? 5 : 3.6);
/**
 * Whether a chapter's 3D object should animate this frame: only the current one,
 * plus its neighbours while the camera is flying past them. Everything else holds still.
 */
export function isLive(id: number) {
  const { chapter, reduced } = useStory.getState();
  if (chapter === id) return true;
  return Math.abs(chapter - id) <= 1 && sinceChapter() < flightSeconds(chapter, reduced) + 0.3;
}

export const chapterId = (i: number) => CHAPTERS[Math.max(0, Math.min(LAST, i))]!;

/** 0..1: a chapter's object "wakes up" (idle motion fades in) just as the camera arrives, not all at once. */
export function wake(id: number) {
  const { chapter, reduced } = useStory.getState();
  if (chapter !== id) return isLive(id) ? 0.4 : 0;
  if (reduced) return 1;
  const f = flightSeconds(chapter, reduced);
  const x = Math.min(1, Math.max(0, (sinceChapter() - (f - 0.8)) / 2));
  return x * x * (3 - 2 * x);
}
