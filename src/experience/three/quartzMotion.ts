/** A measured double beat, followed by a long quiet recovery. */
export const HEART_PERIOD = 1.55;
export const HEART_DRIFT = 0.12;
export function heartbeat(time: number) {
  const phase = ((time % HEART_PERIOD) + HEART_PERIOD) % HEART_PERIOD;
  const pulse = (center: number, width: number) => Math.exp(-Math.pow((phase - center) / width, 2));
  return pulse(0.22, 0.075) + pulse(0.43, 0.095) * 0.52;
}
export function revealPulse(seconds: number) {
  if (seconds < 0 || seconds > 2.8) return 0;
  return (1 - Math.exp(-seconds * 24)) * Math.exp(-seconds * 2.2);
}