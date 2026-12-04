/** Measure microphone input locally and recognise a sustained breath toward the candles. */
export function calculateRms(samples: ArrayLike<number>): number {
  if (samples.length === 0) return 0;
  let sum = 0;
  for (let i = 0; i < samples.length; i++) {
    const sample = samples[i] ?? 0;
    sum += sample * sample;
  }
  return Math.sqrt(sum / samples.length);
}

export function blowThreshold(noiseFloor: number): number {
  const safeFloor = Number.isFinite(noiseFloor) ? Math.max(0, noiseFloor) : 0.012;
  return Math.max(0.075, safeFloor * 2.8);
}

export function isBlowing(rms: number, noiseFloor: number): boolean {
  return Number.isFinite(rms) && rms >= blowThreshold(noiseFloor);
}
