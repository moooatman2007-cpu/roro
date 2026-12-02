/** Shared final-chapter choreography. Both renderers reveal the same letter at the same point. */
export const FINAL_TIMING = {
  appear: [2.5, 6.5],
  gather: [4.5, 13],
  glow: [12.5, 15.5],
  wave: 13,
  waveLength: 3.4,
  formed: 15,
} as const;

export function finalSequence(seconds: number, reduced: boolean) {
  const t = seconds / (reduced ? 0.25 : 1);
  const progress = (from: number, to: number) => Math.min(1, Math.max(0, (t - from) / (to - from)));
  return {
    appear: progress(...FINAL_TIMING.appear),
    gather: progress(...FINAL_TIMING.gather),
    glow: progress(...FINAL_TIMING.glow),
    wave: progress(FINAL_TIMING.wave, FINAL_TIMING.wave + FINAL_TIMING.waveLength),
    formed: t >= FINAL_TIMING.formed,
  };
}