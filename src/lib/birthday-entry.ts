export const FRESH_BIRTHDAY_ENTRY_QUERY = "start=first";

/** Add a one-time reset marker only when the birthday gift is opened from its access code. */
export function withFreshBirthdayEntry(destination: string): string {
  return destination === "/birthday" ? `${destination}?${FRESH_BIRTHDAY_ENTRY_QUERY}` : destination;
}

/** Consume the one-time marker and remove any chapter override so entry always begins at stage one. */
export function consumeFreshBirthdayEntry(search: string): {
  startsFresh: boolean;
  cleanedSearch: string;
} {
  const params = new URLSearchParams(search);
  const startsFresh = params.get("start") === "first";

  if (startsFresh) {
    params.delete("start");
    params.delete("chapter");
  }

  const query = params.toString();
  return { startsFresh, cleanedSearch: query ? `?${query}` : "" };
}
