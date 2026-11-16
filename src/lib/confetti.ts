/** Lightweight canvas confetti burst in the site's palette. No dependencies. */

type Piece = {
  x: number; y: number; vx: number; vy: number;
  w: number; h: number; rot: number; vr: number;
  color: string; shape: 0 | 1; life: number;
};

let canvas: HTMLCanvasElement | null = null;
let pieces: Piece[] = [];
let raf = 0;

function palette(): string[] {
  const s = getComputedStyle(document.documentElement);
  const names = ["--champagne", "--rose", "--warm-white", "--burgundy", "--flame"];
  return names.map((n) => s.getPropertyValue(n).trim()).filter(Boolean);
}

function loop() {
  if (!canvas) return;
  const c = canvas.getContext("2d");
  if (!c) return;
  const dpr = canvas.width / window.innerWidth;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, window.innerWidth, window.innerHeight);
  pieces = pieces.filter((p) => p.life > 0 && p.y < window.innerHeight + 40);
  for (const p of pieces) {
    p.vy += 0.16;
    p.vx *= 0.985;
    p.vy *= 0.985;
    p.x += p.vx;
    p.y += p.vy;
    p.rot += p.vr;
    p.life -= 1;
    c.save();
    c.globalAlpha = Math.min(1, p.life / 40);
    c.translate(p.x, p.y);
    c.rotate(p.rot);
    c.scale(1, Math.cos(p.rot * 1.7));
    c.fillStyle = p.color;
    if (p.shape === 0) c.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    else {
      c.beginPath();
      c.arc(0, 0, p.w / 2.4, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  }
  if (pieces.length) raf = requestAnimationFrame(loop);
  else {
    canvas.remove();
    canvas = null;
  }
}

export function fireConfetti(origin?: { x: number; y: number }, count = 110) {
  if (typeof window === "undefined") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) count = Math.min(count, 24);
  if (!canvas) {
    canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    Object.assign(canvas.style, {
      position: "fixed", inset: "0", width: "100%", height: "100%",
      pointerEvents: "none", zIndex: "60",
    });
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    document.body.appendChild(canvas);
  }
  const colors = palette();
  const ox = origin?.x ?? window.innerWidth / 2;
  const oy = origin?.y ?? window.innerHeight / 2;
  for (let i = 0; i < count; i++) {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.1;
    const speed = 6 + Math.random() * 9;
    pieces.push({
      x: ox, y: oy,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      w: 6 + Math.random() * 6, h: 4 + Math.random() * 5,
      rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.3,
      color: colors[i % colors.length] || "white",
      shape: Math.random() > 0.7 ? 1 : 0,
      life: 150 + Math.random() * 60,
    });
  }
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(loop);
}
