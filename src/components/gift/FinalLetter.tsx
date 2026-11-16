import { RotateCcw } from "lucide-react";
import { finalLetter } from "@/content/messages";
import { Reveal, SceneLabel } from "./Reveal";

export function FinalLetter() {
  return (
    <section aria-label="الرسالة الأخيرة" className="relative flex min-h-svh flex-col items-center justify-center px-5 py-24">
      <SceneLabel>The Final Letter</SceneLabel>

      <Reveal className="luxe-card w-full max-w-md rounded-[1.75rem] px-7 py-12">
        <div aria-hidden className="mb-8 flex items-center justify-center gap-3 text-champagne">
          <span className="gold-rule w-16" />
          <span className="animate-twinkle">❦</span>
          <span className="gold-rule w-16" />
        </div>

        <div className="space-y-6 text-center font-letter text-[1.3rem] leading-[2.05] text-warm-white/95">
          {finalLetter.paragraphs.map((p, i) => (
            <Reveal key={p} delay={i * 180}>
              <p className="text-pretty">{p}</p>
            </Reveal>
          ))}
        </div>

        <Reveal delay={200} className="mt-10 text-center">
          <p className="text-gold font-display text-3xl leading-relaxed">{finalLetter.closing}</p>
        </Reveal>

        <div className="gold-rule my-8 opacity-60" />

        <Reveal delay={300} className="text-center">
          <p className="font-letter text-lg text-rose italic">{finalLetter.signature}</p>
        </Reveal>
      </Reveal>

      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        className="mt-14 flex min-h-12 items-center gap-2 rounded-full px-5 text-sm text-muted-foreground transition-colors hover:text-champagne"
      >
        <RotateCcw size={16} />
        <span>من الأول</span>
      </button>
    </section>
  );
}
