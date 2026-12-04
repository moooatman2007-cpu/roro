/** Responsive camera and hero sizing for the first 3D scene. */
export function responsiveDreamFrame(aspect: number) {
  const safeAspect = Number.isFinite(aspect) ? Math.max(0.32, aspect) : 1;
  return {
    // Keep the crystal inside the horizontal safe area on narrow portrait screens.
    fit: Math.max(1, Math.min(2.2, 0.62 / safeAspect)),
    // Give narrow phones a little more breathing room beneath the top controls.
    lookY: safeAspect < 0.56 ? 0.18 : 0,
    // Slightly larger on normal portrait phones, smaller on unusually narrow screens.
    heartScale: safeAspect < 0.38 ? 0.96 : safeAspect < 0.68 ? 1.08 : 1,
  };
}
