import { describe, expect, it } from "vitest";
import { blowThreshold, calculateRms, isBlowing } from "./blow-detection";

describe("local candle-blow detection", () => {
  it("measures silence and average signal energy", () => {
    expect(calculateRms(new Float32Array([0, 0, 0]))).toBe(0);
    expect(calculateRms(new Float32Array([1, -1, 1, -1]))).toBe(1);
  });

  it("uses a minimum threshold in a quiet room", () => {
    expect(blowThreshold(0.01)).toBe(0.075);
    expect(isBlowing(0.08, 0.01)).toBe(true);
    expect(isBlowing(0.04, 0.01)).toBe(false);
  });

  it("adapts the threshold to a louder room", () => {
    expect(blowThreshold(0.05)).toBeCloseTo(0.14);
    expect(isBlowing(0.12, 0.05)).toBe(false);
    expect(isBlowing(0.16, 0.05)).toBe(true);
  });

  it("ignores invalid input", () => {
    expect(isBlowing(Number.NaN, 0.02)).toBe(false);
    expect(isBlowing(0.2, Number.NaN)).toBe(true);
  });
});
