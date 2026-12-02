import { describe, expect, it } from "vitest";
import { finalSequence } from "./finalSequence";

describe("final chapter order", () => {
  it("starts dark and quiet before any particles appear", () => {
    expect(finalSequence(0, false)).toEqual({ appear: 0, gather: 0, glow: 0, wave: 0, formed: false });
  });
  it("particles appear and gather before the heart glows or the letter appears", () => {
    const phase = finalSequence(8, false);
    expect(phase.appear).toBe(1);
    expect(phase.gather).toBeGreaterThan(0);
    expect(phase.gather).toBeLessThan(1);
    expect(phase.glow).toBe(0);
    expect(phase.wave).toBe(0);
    expect(phase.formed).toBe(false);
  });
  it("the wave only starts once gathering has finished", () => {
    expect(finalSequence(12, false).wave).toBe(0);
    expect(finalSequence(13.5, false)).toMatchObject({ gather: 1, formed: false });
    expect(finalSequence(13.5, false).wave).toBeGreaterThan(0);
  });
  it("both renderers reveal the final letter only after the heart forms", () => {
    expect(finalSequence(14.9, false).formed).toBe(false);
    expect(finalSequence(15, false).formed).toBe(true);
    expect(finalSequence(3.75, true).formed).toBe(true);
  });
});