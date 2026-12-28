import { describe, expect, it } from "vitest";
import { consumeFreshBirthdayEntry, withFreshBirthdayEntry } from "./birthday-entry";

describe("birthday code entry", () => {
  it("marks only the birthday destination for a fresh start", () => {
    expect(withFreshBirthdayEntry("/birthday")).toBe("/birthday?start=first");
    expect(withFreshBirthdayEntry("/clinic/index.html")).toBe("/clinic/index.html");
  });

  it("consumes the marker and removes saved chapter overrides", () => {
    expect(consumeFreshBirthdayEntry("?start=first&chapter=4&quality=high")).toEqual({
      startsFresh: true,
      cleanedSearch: "?quality=high",
    });
  });

  it("does not reset normal visits or ordinary chapter links", () => {
    expect(consumeFreshBirthdayEntry("")).toEqual({ startsFresh: false, cleanedSearch: "" });
    expect(consumeFreshBirthdayEntry("?chapter=2&quality=low")).toEqual({
      startsFresh: false,
      cleanedSearch: "?chapter=2&quality=low",
    });
  });
});
