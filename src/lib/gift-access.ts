const GIFT_DESTINATIONS: Record<string, string> = {
  RM1010: "/clinic/index.html",
  "01069MR": "/birthday",
};

/**
 * Resolves the two gift access codes to their destinations.
 * This is a lightweight navigation gate, not secure authentication:
 * the mappings are shipped to the browser.
 */
export function resolveGiftDestination(rawCode: string): string | null {
  return GIFT_DESTINATIONS[String(rawCode ?? "").trim().toUpperCase()] ?? null;
}
