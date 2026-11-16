import type { CSSProperties } from "react";
import { invitation } from "@/content/messages";
import { cn } from "@/lib/utils";

export function Invitation({ leaving, onOpen }: { leaving: boolean; onOpen: () => void }) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="invite-text"
      className={cn(
        "fixed inset-0 z-40 flex flex-col items-center justify-center overflow-hidden bg-background/70 px-6 text-center backdrop-blur-[2px]",
        leaving && "curtain-exit pointer-events-none",
      )}
    >
      <div className="animate-fade-up mb-10 flex items-center gap-3" style={{ "--delay": "200ms" } as CSSProperties}>
        <span className="gold-rule w-12" />
        <span className="animate-twinkle text-champagne">✦</span>
        <span className="gold-rule w-12" />
      </div>

      <div id="invite-text" className="max-w-sm space-y-5">
        {invitation.lines.map((line, i) => (
          <p
            key={line}
            className={cn(
              "animate-fade-up font-display leading-relaxed text-balance",
              i === 0 ? "text-2xl text-warm-white sm:text-3xl" : "text-lg text-muted-foreground sm:text-xl",
            )}
            style={{ "--delay": `${600 + i * 1100}ms` } as CSSProperties}
          >
            {line}
          </p>
        ))}
      </div>

      <button
        type="button"
        onClick={onOpen}
        className="animate-fade-up animate-glow-pulse bg-rose-gradient mt-14 min-h-14 rounded-full px-9 py-4 font-display text-lg font-semibold text-primary-foreground transition-transform duration-300 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-champagne"
        style={{ "--delay": "2800ms" } as CSSProperties}
      >
        {invitation.button}
      </button>
    </div>
  );
}
