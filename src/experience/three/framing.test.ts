import { describe, expect, it } from "vitest";
import { responsiveDreamFrame } from "./framing";

describe("responsive dream framing", () => {
  it("keeps a portrait phone's heart inside a consistent horizontal frame", () => {
    const narrow = responsiveDreamFrame(320 / 800);
    const regular = responsiveDreamFrame(390 / 844);
    expect(narrow.fit).toBeGreaterThan(regular.fit);
    expect(narrow.heartScale).toBe(1.08);
    expect(regular.heartScale).toBe(1.08);
  });

  it("uses a compact scale on unusually narrow screens", () => {
    expect(responsiveDreamFrame(280 / 850).heartScale).toBe(0.96);
  });

  it("does not apply portrait scaling on a wide desktop viewport", () => {
    expect(responsiveDreamFrame(1440 / 900)).toEqual({
      fit: 1,
      lookY: 0,
      heartScale: 1,
    });
  });

  it("handles invalid viewport ratios safely", () => {
    expect(responsiveDreamFrame(Number.NaN).fit).toBe(1);
    expect(responsiveDreamFrame(0).fit).toBeGreaterThan(1);
  });
});
