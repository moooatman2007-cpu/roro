import { afterEach, describe, expect, it, vi } from "vitest";
import { haptic } from "./haptics";

afterEach(() => vi.unstubAllGlobals());

describe("haptic feedback", () => {
  it("uses the requested subtle pattern when the device supports vibration", () => {
    const vibrate = vi.fn((_pattern: number | number[]) => true);
    vi.stubGlobal("navigator", { vibrate });

    expect(haptic([12, 30, 12])).toBe(true);
    expect(vibrate).toHaveBeenCalledWith([12, 30, 12]);
  });

  it("safely does nothing when vibration is unavailable", () => {
    vi.stubGlobal("navigator", {});

    expect(haptic()).toBe(false);
  });

  it("does not break the experience if the browser rejects vibration", () => {
    vi.stubGlobal("navigator", {
      vibrate: () => {
        throw new Error("Vibration unavailable");
      },
    });

    expect(haptic(12)).toBe(false);
  });
});
