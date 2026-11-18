import { useTypewriter } from "./hooks";

/** Paragraphs typed character by character; space is reserved so nothing jumps. Tap to finish. */
export function Typed({ lines, resetKey, className }: { lines: string[]; resetKey: unknown; className?: string }) {
  const { pos, skip } = useTypewriter(lines, true, resetKey);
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
            <p key={line}>
              {typed}
              {i === pos.line && !pos.done && <span className="caret" />}
              <span className="opacity-0">{rest}</span>
            </p>
          );
        })}
      </div>
    </div>
  );
}
