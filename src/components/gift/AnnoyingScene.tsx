import { useRef, useState, type CSSProperties } from "react";
import { annoyingSide } from "@/content/messages";
import { Reveal, SceneLabel } from "./Reveal";

const POPS = ["😂", "❤️", "✨", "😅", "🌸"];

export function AnnoyingScene() {
  const [pops, setPops] = useState<{ id: number; e: string; dx: number; rot: number }[]>([]);
  const idRef = useRef(0);

  const burst = () => {
    const batch = Array.from({ length: 5 }, (_, i) => ({
      id: ++idRef.current,
      e: POPS[(idRef.current + i) % POPS.length] ?? "❤️",
      dx: (i - 2) * 34,
      rot: (i - 2) * 14,
    }));
    setPops((p) => [...p, ...batch]);
    window.setTimeout(() => setPops((p) => p.filter((x) => !batch.includes(x))), 1400);
  };

  return (
    <section aria-label="جانبي الرخم" className="relative flex min-h-svh flex-col items-center justify-center px-5 py-24">
      <SceneLabel>My Annoying Side</SceneLabel>

      <Reveal className="relative mb-6">
        <button
          type="button"
          onClick={burst}
          aria-label="اضغطي على الوش الضاحك"
          className="animate-wiggle relative flex h-24 w-24 items-center justify-center rounded-full text-6xl transition-transform active:scale-90"
        >
          <span aria-hidden>😂</span>
          {pops.map((p) => (
            <span
              key={p.id}
              aria-hidden
              className="mini-pop top-6 text-2xl"
              style={{ "--dx": `${p.dx}px`, "--rot": `${p.rot}deg` } as CSSProperties}
            >
              {p.e}
            </span>
          ))}
        </button>
      </Reveal>

      <div className="glass w-full max-w-md -rotate-1 rounded-[1.5rem] px-6 py-9">
        <div className="space-y-6 text-center">
          {annoyingSide.map((line, i) => {
            const last = i === annoyingSide.length - 1;
            return (
              <Reveal key={line} delay={i * 220}>
                <p
                  className={
                    last
                      ? "font-display text-2xl leading-relaxed text-rose"
                      : i === 0
                        ? "font-display text-2xl leading-relaxed text-warm-white"
                        : "text-lg leading-loose text-muted-foreground"
                  }
                >
                  {line}
                </p>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
