import { useEffect, useState } from "react";
import { useStory } from "../store";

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
export function useTypewriter(lines: string[], start: boolean, resetKey: unknown) {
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
    let delay = 34;
    let next = pos;
    if (pos.char < chars.length) {
      if ("،,.؟".includes(chars[pos.char] ?? "")) delay += 220;
      next = { ...pos, char: pos.char + 1 };
    } else if (pos.line < lines.length - 1) {
      delay = 550;
      next = { line: pos.line + 1, char: 0, done: false };
    } else next = { ...pos, done: true };
    const id = window.setTimeout(() => setPos(next), delay);
    return () => window.clearTimeout(id);
  }, [start, pos, lines, reduced]);

  return { pos, skip: () => setPos({ line: lines.length - 1, char: Infinity, done: true }) };
}
