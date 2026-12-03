import { describe, expect, it } from "vitest";
import { heartbeat, HEART_PERIOD, revealPulse } from "./quartzMotion";

describe("quartz heartbeat and reveal", () => {
  it("has a distinct double beat and returns to a calm rest, with no random scale", () => {
    expect(heartbeat(0.22)).toBeGreaterThan(0.99);
    expect(heartbeat(0.43)).toBeGreaterThan(0.5);
    expect(heartbeat(1.2)).toBeLessThan(0.0001);
    expect(heartbeat(0.22 + HEART_PERIOD)).toBeCloseTo(heartbeat(0.22), 8);
  });
  it("reveals with one finite pulse then returns to its quiet glow", () => {
    expect(revealPulse(-1)).toBe(0);
    expect(revealPulse(0)).toBe(0);
    expect(revealPulse(0.1)).toBeGreaterThan(0.7);
    expect(revealPulse(2)).toBeLessThan(0.02);
    expect(revealPulse(3)).toBe(0);
  });
});