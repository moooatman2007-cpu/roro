import { useEffect, useRef, type CSSProperties } from "react";
import { Heart } from "lucide-react";
import { prefersReducedMotion } from "@/hooks/use-in-view";

// Fixed, deterministic layouts (no random values during render).
const PETALS = [
  { left: "6%", size: 14, dur: 16, delay: 0, drift: 60 },
  { left: "18%", size: 10, dur: 19, delay: 5, drift: -40 },
  { left: "31%", size: 16, dur: 15, delay: 9, drift: 50 },
  { left: "46%", size: 11, dur: 21, delay: 2, drift: -60 },
  { left: "58%", size: 15, dur: 17, delay: 12, drift: 40 },
  { left: "71%", size: 12, dur: 20, delay: 7, drift: -30 },
  { left: "84%", size: 14, dur: 16, delay: 3, drift: -50 },
  { left: "93%", size: 10, dur: 22, delay: 14, drift: -20 },
];
const HEARTS = [
  { left: "10%", size: 12, dur: 14, delay: 1, drift: 20 },
  { left: "28%", size: 9, dur: 17, delay: 8, drift: -16 },
  { left: "52%", size: 13, dur: 15, delay: 4, drift: 24 },
  { left: "74%", size: 10, dur: 18, delay: 11, drift: -20 },
  { left: "90%", size: 12, dur: 16, delay: 6, drift: 10 },
];

/** Background: parallax glow orbs, twinkling stars + gold dust (canvas), petals and small hearts. */
export function Ambient({ active }: { active: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const orbsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const reduced = prefersReducedMotion();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const styles = getComputedStyle(document.documentElement);
    const starColor = styles.getPropertyValue("--warm-white").trim() || "white";
    const dustColor = styles.getPropertyValue("--champagne").trim() || "white";
    let w = 0;
    let h = 0;
    type Star = { x: number; y: number; r: number; p: number; s: number };
    type Dust = { x: number; y: number; r: number; vx: number; vy: number; a: number };
    let stars: Star[] = [];
    let dust: Dust[] = [];

    const setup = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.min(90, (w * h) / 6000));
      stars = Array.from({ length: n }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: Math.random() * 1.2 + 0.3,
        p: Math.random() * Math.PI * 2,
        s: Math.random() * 0.02 + 0.006,
      }));
      dust = Array.from({ length: 18 }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: Math.random() * 1.6 + 0.6,
        vx: (Math.random() - 0.5) * 0.15,
        vy: -Math.random() * 0.25 - 0.05,
        a: Math.random() * 0.5 + 0.2,
      }));
    };

    let raf = 0;
    let last = 0;
    const draw = (t: number) => {
      raf = requestAnimationFrame(draw);
      if (t - last < 33) return; // ~30fps is plenty and saves battery
      last = t;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = starColor;
      for (const s of stars) {
        s.p += s.s;
        ctx.globalAlpha = 0.25 + (Math.sin(s.p) + 1) * 0.35;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = dustColor;
      for (const d of dust) {
        d.x += d.vx;
        d.y += d.vy;
        if (d.y < -10) {
          d.y = h + 10;
          d.x = Math.random() * w;
        }
        ctx.globalAlpha = d.a;
        ctx.shadowBlur = 8;
        ctx.shadowColor = dustColor;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }
      ctx.globalAlpha = 1;
    };

    setup();
    if (reduced) {
      draw(1000);
      cancelAnimationFrame(raf);
    } else raf = requestAnimationFrame(draw);

    const onVis = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden && !reduced) raf = requestAnimationFrame(draw);
    };
    const onResize = () => setup();
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  // Soft parallax on the glow orbs.
  useEffect(() => {
    if (prefersReducedMotion()) return;
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        if (orbsRef.current) orbsRef.current.style.transform = `translate3d(0, ${window.scrollY * -0.08}px, 0)`;
        ticking = false;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div ref={orbsRef} className="absolute inset-0 will-change-transform">
        <div className="orb orb-rose -top-24 -right-24 h-80 w-80" />
        <div className="orb orb-plum top-1/3 -left-32 h-96 w-96" />
        <div className="orb orb-gold bottom-[-6rem] right-[-4rem] h-72 w-72" />
      </div>
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      {active && (
        <>
          {PETALS.map((p, i) => (
            <span
              key={`p${i}`}
              className="petal"
              style={
                {
                  left: p.left,
                  "--size": `${p.size}px`,
                  "--dur": `${p.dur}s`,
                  "--delay": `${p.delay}s`,
                  "--drift": `${p.drift}px`,
                } as CSSProperties
              }
            />
          ))}
          {HEARTS.map((p, i) => (
            <span
              key={`h${i}`}
              className="heart-float"
              style={
                { left: p.left, "--dur": `${p.dur}s`, "--delay": `${p.delay}s`, "--drift": `${p.drift}px` } as CSSProperties
              }
            >
              <Heart size={p.size} fill="currentColor" strokeWidth={0} />
            </span>
          ))}
        </>
      )}
    </div>
  );
}
