import { useRef, useState, type CSSProperties } from "react";
import { birthday } from "@/content/messages";
import { audio } from "@/lib/audio";
import { fireConfetti } from "@/lib/confetti";
import { Cake } from "./Cake";
import { Countdown } from "./Countdown";
import { Reveal, SceneLabel } from "./Reveal";

const SPARKS = [
  "top-[12%] right-[10%]",
  "top-[22%] left-[8%] [animation-delay:0.8s]",
  "top-[48%] right-[6%] [animation-delay:1.6s]",
  "top-[64%] left-[12%] [animation-delay:0.4s]",
  "bottom-[10%] right-[18%] [animation-delay:1.2s]",
];

function centerOf(el: HTMLElement | null) {
  const r = el?.getBoundingClientRect();
  return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : undefined;
}

export function BirthdayScene() {
  const [stage, setStage] = useState<"closed" | "opening" | "open">("closed");
  const [lit, setLit] = useState(true);
  const giftRef = useRef<HTMLButtonElement>(null);
  const cakeRef = useRef<HTMLDivElement>(null);

  const openGift = () => {
    if (stage !== "closed") return;
    setStage("opening");
    audio.chime();
    window.setTimeout(() => fireConfetti(centerOf(giftRef.current), 130), 450);
    window.setTimeout(() => {
      setStage("open");
      audio.happyBirthday();
    }, 1000);
  };

  const toggleCandles = () => {
    if (lit) {
      audio.whoosh();
      setLit(false);
      const c = centerOf(cakeRef.current);
      fireConfetti(c, 90);
      window.setTimeout(() => fireConfetti({ x: window.innerWidth * 0.2, y: window.innerHeight * 0.4 }, 60), 250);
      window.setTimeout(() => fireConfetti({ x: window.innerWidth * 0.8, y: window.innerHeight * 0.4 }, 60), 450);
    } else {
      audio.chime();
      setLit(true);
    }
  };

  return (
    <section aria-label="عيد ميلادها" className="relative flex min-h-svh flex-col items-center justify-center px-5 py-24">
      {SPARKS.map((c) => (
        <span key={c} aria-hidden className={`animate-twinkle absolute text-champagne ${c}`}>
          ✦
        </span>
      ))}

      <SceneLabel>Her Birthday</SceneLabel>

      <Reveal className="w-full">
        <Countdown />
      </Reveal>

      <Reveal delay={150} className="mt-10 text-center">
        <p dir="ltr" className="text-gold font-latin text-7xl leading-none font-semibold tracking-[0.12em] lining-nums">
          {birthday.date}
        </p>
      </Reveal>
      <Reveal delay={350} className="text-center">
        <h2 dir="ltr" className="text-gold mt-3 font-latin text-5xl italic">
          {birthday.heading}
        </h2>
      </Reveal>
      <Reveal delay={550} className="mt-6 max-w-sm text-center">
        <p className="font-display text-2xl leading-relaxed text-balance text-warm-white">{birthday.greeting}</p>
      </Reveal>

      <div className="mt-12 flex min-h-[300px] w-full max-w-sm flex-col items-center justify-center">
        {stage !== "open" ? (
          <Reveal delay={300} className="flex flex-col items-center">
            <button
              ref={giftRef}
              type="button"
              onClick={openGift}
              data-open={stage === "opening"}
              aria-label="افتحي الهدية"
              className="gift relative h-44 w-44 transition-transform active:scale-95"
            >
              <span className="bg-rose-gradient absolute inset-4 rounded-full opacity-40 blur-2xl" />
              <span className="gift-box absolute inset-x-5 top-16 bottom-2 rounded-xl bg-burgundy shadow-2xl">
                <span className="absolute inset-y-0 left-1/2 w-5 -translate-x-1/2 bg-champagne" />
              </span>
              <span className="gift-lid absolute inset-x-2 top-10 h-9 rounded-lg bg-burgundy ring-1 ring-champagne/30">
                <span className="absolute inset-y-0 left-1/2 w-5 -translate-x-1/2 bg-champagne" />
                <span className="absolute -top-7 left-1/2 flex -translate-x-1/2 gap-0.5">
                  <span className="h-8 w-10 rotate-[-25deg] rounded-[50%_50%_10%_50%] border-[5px] border-champagne" />
                  <span className="h-8 w-10 rotate-[25deg] rounded-[50%_50%_50%_10%] border-[5px] border-champagne" />
                </span>
              </span>
            </button>
            <p className="animate-bounce-soft mt-6 font-display text-lg text-champagne">اضغطي على الهدية 🎁</p>
          </Reveal>
        ) : (
          <div className="flex w-full flex-col items-center">
            <div ref={cakeRef} className="w-full">
              <Cake lit={lit} />
            </div>
            <button
              type="button"
              onClick={toggleCandles}
              className="glass animate-fade-up mt-6 min-h-12 rounded-full px-6 py-3 font-display text-base text-champagne active:scale-95"
              style={{ "--delay": "900ms" } as CSSProperties}
            >
              {lit ? "اتمني أمنية واطفي الشمع 🕯️" : "ولّعي الشمع تاني ✨"}
            </button>
          </div>
        )}
      </div>

      {stage === "open" && (
        <div className="mt-12 max-w-sm space-y-5 text-center">
          {birthday.wishes.map((w, i) => (
            <p
              key={w}
              className="animate-fade-up text-lg leading-loose text-warm-white/90 text-pretty"
              style={{ "--delay": `${1200 + i * 700}ms` } as CSSProperties}
            >
              {w}
            </p>
          ))}
        </div>
      )}
    </section>
  );
}
