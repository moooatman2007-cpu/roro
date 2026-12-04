/** Optional, subtle device vibration to make touch interactions feel tactile. */
export function haptic(pattern: number | number[] = 10): boolean {
  if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return false;
  try {
    return navigator.vibrate(pattern);
  } catch {
    // Browsers can expose the API but still reject vibration in the current context.
    return false;
  }
}
