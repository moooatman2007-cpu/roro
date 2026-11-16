import { useEffect, useState } from "react";
import { specialMessage } from "@/content/messages";
import { prefersReducedMotion, useInView } from "@/hooks/use-in-view";
import { SceneLabel } from "./Reveal";

const SPEED = 42;

/** Types the letter line by line once it is on screen; tap the letter to show it all. */
function useTypewriter(lines: string[], start: boolean) {
  const [pos, setPos] = useState({ line: 0, char: 0, done: false });

  useEffect(() => {
    if (!start || pos.done) return;
    if (prefersReducedMotion()) {
      setPos({ line: lines.length - 1, char: Infinity, done: true });
      return;
    }
    const chars = Array.from(lines[pos.line] ?? "");
    let delay = SPEED;
    let next = pos;
    if (pos.char < chars.length) {
      const ch = chars[pos.char] ?? "";
      if ("،,.".includes(ch)) delay += 260;
      next = { ...pos, char: pos.char + 1 };
    } else if (pos.line < lines.length - 1) {
      delay = 700;
      next = { line: pos.line + 1, char: 0, done: false };
    } else {
      next = { ...pos, done: true };
    }
    const t = window.setTimeout(() => setPos(next), pos.char === 0 && pos.line === 0 ? 500 : delay);
    return () => window.clearTimeout(t);
  }, [start, pos, lines]);

  const skip = () => setPos({ line: lines.length - 1, char: Infinity, done: true });
  return { pos, skip };
}

export function LetterScene() {
  const [ref, visible] = useInView<HTMLDivElement>(0.35);
  const { pos, skip } = useTypewriter(specialMessage, visible);

  return (
    <section aria-label="رسالة مخصوص" className="relative flex min-h-svh flex-col items-center justify-center px-5 py-24">
      <SceneLabel>A Special Message</SceneLabel>

      <div
        ref={ref}
        data-visible={visible}
        onClick={skip}
        className="reveal paper relative w-full max-w-md rounded-[1.25rem] px-7 pt-12 pb-10"
      >
        {/* wax seal */}
        <div
          aria-hidden
          className="bg-rose-gradient glow-rose absolute -top-6 left-1/2 flex h-12 w-12 -translate-x-1/2 items-center justify-center rounded-full font-latin text-xl text-warm-white italic"
        >
          ♡
        </div>

        <p className="sr-only">{specialMessage.join(" ")}</p>
        <div aria-hidden className="space-y-6 font-letter text-[1.35rem] leading-[2.1]">
          {specialMessage.map((line, i) => {
            const chars = Array.from(line);
            let typed = "";
            let rest = line;
            if (i < pos.line || pos.done) {
              typed = line;
              rest = "";
            } else if (i === pos.line) {
              typed = chars.slice(0, pos.char).join("");
              rest = chars.slice(pos.char).join("");
            }
            const active = i === pos.line && !pos.done && visible;
            return (
              <p key={line}>
                {typed}
                {active && <span className="caret" />}
                <span className="opacity-0">{rest}</span>
              </p>
            );
          })}
        </div>

        <div className="gold-rule mt-8 opacity-70" />
        {pos.done ? (
          <p dir="ltr" className="mt-4 text-center font-latin text-sm text-ink/60 italic">
            with love ♡
          </p>
        ) : (
          <p className="mt-4 text-center text-sm text-ink/60">اضغطي على الرسالة عشان تظهر كلها</p>
        )}
      </div>
    </section>
  );
}
