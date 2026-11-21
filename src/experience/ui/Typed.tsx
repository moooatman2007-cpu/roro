import { useEffect, useRef } from "react";
import { useTypewriter } from "./hooks";

/**
 * Paragraphs typed character by character; space is reserved so nothing jumps.
 * Tap to finish. Keeps the caret in view inside a scrolling box.
 */
export function Typed({
  lines,
  resetKey,
  className,
  speed,
  onDone,
  lineClassName,
}: {
  lines: string[];
  resetKey: unknown;
  className?: string;
  /** Milliseconds per character. */
  speed?: number;
  onDone?: () => void;
  lineClassName?: (i: number) => string | undefined;
}) {
  const { pos, skip } = useTypewriter(lines, true, resetKey, speed);
  const caret = useRef<HTMLSpanElement>(null);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    if (pos.done) doneRef.current?.();
  }, [pos.done]);

  useEffect(() => {
    const c = caret.current;
    const box = c?.closest(".scroll-soft") as HTMLElement | null;
    if (!c || !box) return;
    const delta = c.getBoundingClientRect().bottom - box.getBoundingClientRect().bottom + 28;
    if (delta > 0) box.scrollTop += delta;
  }, [pos]);

  return (
    <div onClick={skip} className={className}>
      <p className="sr-only">{lines.join(" ")}</p>
      <div aria-hidden className="space-y-3">
        {lines.map((line, i) => {
          const chars = Array.from(line);
          let typed = "";
          let rest = line;
          if (pos.done || i < pos.line) {
            typed = line;
            rest = "";
          } else if (i === pos.line) {
            typed = chars.slice(0, pos.char).join("");
            rest = chars.slice(pos.char).join("");
          }
          return (
            <p key={line} className={lineClassName?.(i)}>
              {typed}
              {i === pos.line && !pos.done && <span ref={caret} className="caret" />}
              <span className="opacity-0">{rest}</span>
            </p>
          );
        })}
      </div>
    </div>
  );
}
