import { useEffect, useRef, type CSSProperties } from "react";
import photo from "@/assets/her-photo.jpg.asset.json";
import { Ambient } from "@/components/gift/Ambient";
import { Cake } from "@/components/gift/Cake";
import { fireConfetti } from "@/lib/confetti";
import { CHAPTERS } from "../chapters";
import { useStory } from "../store";
import { FINAL_TIMING } from "../finalSequence";
import { cn } from "@/lib/utils";

/** Positions of the secret stars in the CSS version (percent of the stage). */
const STAR_POS: CSSProperties[] = [
  { top: "6%", right: "12%" },
  { top: "4%", left: "10%" },
  { top: "8%", left: "8%" },
  { top: "2%", right: "10%" },
  { top: "0%", left: "12%" },
];

function HeartSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 90" className={className} aria-hidden>
      <defs>
        <linearGradient id="glass-heart" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--warm-white)" stopOpacity="0.85" />
          <stop offset="0.45" stopColor="var(--rose)" stopOpacity="0.75" />
          <stop offset="1" stopColor="var(--burgundy)" stopOpacity="0.9" />
        </linearGradient>
      </defs>
      <path
        d="M50 86 C20 64 4 46 4 27 C4 13 15 4 28 4 C38 4 45 10 50 18 C55 10 62 4 72 4 C85 4 96 13 96 27 C96 46 80 64 50 86 Z"
        fill="url(#glass-heart)"
        stroke="var(--champagne)"
        strokeOpacity="0.6"
        strokeWidth="1.2"
      />
      <ellipse cx="32" cy="22" rx="10" ry="6" fill="var(--warm-white)" opacity="0.5" transform="rotate(-30 32 22)" />
    </svg>
  );
}

function Visual() {
  const s = useStory();
  const id = CHAPTERS[s.chapter]!;

  if (id === "dream" || id === "cosmic")
    return (
      <button
        type="button"
        aria-label="المسي القلب"
        onClick={() => (id === "dream" ? s.touchHeart() : s.tapCosmicHeart())}
        className={cn(
          "animate-float relative h-[clamp(9rem,38vw,12rem)] w-[clamp(10rem,42vw,13rem)] transition-transform active:scale-95",
          (id === "dream" ? s.heartTouched : s.heartFormed) && "drop-shadow-[0_0_40px_var(--rose)]",
        )}
      >
        <span className="bg-rose-gradient absolute inset-4 rounded-full opacity-40 blur-3xl" />
        <HeartSvg className="relative h-full w-full animate-glow-pulse rounded-full" />
      </button>
    );

  if (id === "envelope")
    return (
      <button type="button" aria-label="افتحي الظرف" data-open={s.envelopeOpen} onClick={s.openEnvelope} className="css-env relative mt-16 h-36 w-56">
        <span className="css-env-letter paper absolute inset-x-4 top-3 bottom-3 rounded-md" />
        <span className="absolute inset-0 rounded-lg bg-paper" style={{ clipPath: "polygon(0 0, 50% 55%, 100% 0, 100% 100%, 0 100%)" }} />
        <span className="css-env-flap absolute inset-x-0 top-0 h-[60%] bg-champagne" />
        <span className="bg-rose-gradient absolute top-[48%] left-1/2 h-9 w-9 -translate-x-1/2 rounded-full glow-rose" />
      </button>
    );

  if (id === "photo")
    return (
      <figure className="tilt-3d photo-frame relative w-44 rounded-[1.4rem] p-[5px]">
        <img src={photo.url} alt="صورتها" width={719} height={953} className="block aspect-[719/953] w-full rounded-[1.2rem] object-cover" />
      </figure>
    );

  if (id === "gift")
    return (
      <button type="button" onClick={s.openGift} data-open={s.giftOpen} aria-label="افتحي الهدية" className="gift relative h-44 w-44">
        <span className="bg-rose-gradient absolute inset-4 rounded-full opacity-40 blur-2xl" />
        <span className="gift-box absolute inset-x-5 top-16 bottom-2 rounded-xl bg-burgundy">
          <span className="absolute inset-y-0 left-1/2 w-5 -translate-x-1/2 bg-champagne" />
        </span>
        <span className="gift-lid absolute inset-x-2 top-10 h-9 rounded-lg bg-burgundy ring-1 ring-champagne/30">
          <span className="absolute inset-y-0 left-1/2 w-5 -translate-x-1/2 bg-champagne" />
        </span>
      </button>
    );

  return (
    <div className="w-60">
      <Cake lit={s.candlesLit} />
    </div>
  );
}

/** Used when 3D is unavailable: the same story and interactions, drawn with CSS and SVG. */
export function CssStage() {
  const chapter = useStory((s) => s.chapter);
  const found = useStory((s) => s.found);
  const find = useStory((s) => s.findSecret);
  const blown = useStory((s) => s.blownCount);
  const giftOpen = useStory((s) => s.giftOpen);
  const formed = useStory((s) => s.heartFormed);
  const reduced = useStory((s) => s.reduced);
  const prevBlown = useRef(blown);
  const prevGift = useRef(giftOpen);
  const visualRef = useRef<HTMLDivElement>(null);

  // Keep the lightweight CSS heart responsive to mouse and touch as well.
  useEffect(() => {
    const node = visualRef.current;
    if (!node || chapter !== 0 || reduced) return;
    const move = (event: PointerEvent) => {
      const x = ((event.clientX / Math.max(1, window.innerWidth)) - 0.5) * 28;
      const y = ((event.clientY / Math.max(1, window.innerHeight)) - 0.5) * 20;
      node.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    };
    const release = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") node.style.transform = "translate3d(0, 0, 0)";
    };
    const reset = () => { node.style.transform = "translate3d(0, 0, 0)"; };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", move, { passive: true });
    window.addEventListener("pointerup", release, { passive: true });
    window.addEventListener("pointercancel", release, { passive: true });
    window.addEventListener("blur", reset);
    document.addEventListener("mouseleave", reset);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", move);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
      window.removeEventListener("blur", reset);
      document.removeEventListener("mouseleave", reset);
      node.style.transform = "translate3d(0, 0, 0)";
    };
  }, [chapter, reduced]);

  useEffect(() => {
    if (chapter !== 5 || formed) return;
    const id = window.setTimeout(() => useStory.getState().setHeartFormed(), FINAL_TIMING.formed * (reduced ? 250 : 1000));
    return () => window.clearTimeout(id);
  }, [chapter, formed, reduced]);

  // Celebrate only on real changes (not on mount / remount).
  useEffect(() => {
    if (blown > prevBlown.current) fireConfetti(undefined, 120);
    prevBlown.current = blown;
  }, [blown]);
  useEffect(() => {
    const id = giftOpen && !prevGift.current ? window.setTimeout(() => fireConfetti(undefined, 140), 700) : undefined;
    prevGift.current = giftOpen;
    return () => window.clearTimeout(id);
  }, [giftOpen]);

  return (
    <div className="fixed inset-0 z-10">
      <Ambient active={chapter !== 5} />
      <div key={chapter} className={cn("animate-fade-up absolute inset-x-0 flex h-[36%] items-center justify-center", CHAPTERS[chapter] === "cake" ? "top-[24%]" : "top-[13%]")}>
        <div ref={visualRef} className="will-change-transform transition-transform duration-300 ease-out motion-reduce:transition-none">
          <Visual />
        </div>
        {chapter < 5 && (
          <button
            type="button"
            aria-label="نجمة سرية"
            onClick={() => find(chapter)}
            style={STAR_POS[chapter]}
            className={cn("animate-twinkle absolute flex h-12 w-12 items-center justify-center text-2xl text-champagne", found.includes(chapter) && "opacity-40")}
          >
            ✦
          </button>
        )}
      </div>
    </div>
  );
}
