import { useEffect, useState, useSyncExternalStore } from "react";
import { audio } from "@/lib/audio";
import { LAST, useStory } from "../store";

/** True once `on` has stayed true for `seconds` (instant with reduced motion). */
export function useDelayed(on: boolean, seconds: number) {
  const reduced = useStory((s) => s.reduced);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!on) {
      setReady(false);
      return;
    }
    const id = window.setTimeout(() => setReady(true), reduced ? 200 : seconds * 1000);
    return () => window.clearTimeout(id);
  }, [on, seconds, reduced]);
  return ready;
}

/** Types paragraphs one after another; `skip()` reveals everything. */
export function useTypewriter(lines: string[], start: boolean, resetKey: unknown, speed = 34) {
  const reduced = useStory((s) => s.reduced);
  const [pos, setPos] = useState({ line: 0, char: 0, done: false });

  useEffect(() => setPos({ line: 0, char: 0, done: false }), [resetKey]);

  useEffect(() => {
    if (!start || pos.done) return;
    if (reduced) {
      setPos({ line: lines.length - 1, char: Infinity, done: true });
      return;
    }
    const chars = Array.from(lines[pos.line] ?? "");
    let delay = speed;
    let next = pos;
    if (pos.char < chars.length) {
      if ("،,.؟".includes(chars[pos.char] ?? "")) delay += speed * 6.5;
      next = { ...pos, char: pos.char + 1 };
    } else if (pos.line < lines.length - 1) {
      delay = speed * 16;
      next = { line: pos.line + 1, char: 0, done: false };
    } else next = { ...pos, done: true };
    const id = window.setTimeout(() => setPos(next), delay);
    return () => window.clearTimeout(id);
  }, [start, pos, lines, reduced, speed]);

  return { pos, skip: () => setPos({ line: lines.length - 1, char: Infinity, done: true }) };
}

/**
 * Move to the next chapter after its content is ready and the reading pause has elapsed.
 * Navigation and secret-message dialogs pause/cancel the timer rather than interrupting them.
 */
export function useAutoAdvance(enabled: boolean, delayMs: number) {
  const chapter = useStory((s) => s.chapter);
  const activeSecret = useStory((s) => s.activeSecret);

  useEffect(() => {
    if (!enabled || chapter >= LAST || activeSecret !== null) return;
    const id = window.setTimeout(() => {
      const state = useStory.getState();
      if (state.chapter === chapter && state.activeSecret === null) state.next();
    }, delayMs);
    return () => window.clearTimeout(id);
  }, [enabled, delayMs, chapter, activeSecret]);
}

/** Live sound switches (music, effects, mute-all, birthday tune) from the audio engine. */
export function useAudio() {
  return useSyncExternalStore(audio.subscribe, audio.getSnapshot, audio.getSnapshot);
}
