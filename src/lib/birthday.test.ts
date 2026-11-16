import { describe, expect, it } from "vitest";
import { getBirthdayStatus } from "./birthday";

describe("getBirthdayStatus", () => {
  it("counts down to 1 January 2027 before the birthday", () => {
    const s = getBirthdayStatus(new Date(2026, 10, 16, 0, 0, 0));
    expect(s.kind).toBe("countdown");
    if (s.kind !== "countdown") return;
    expect(s.target).toEqual(new Date(2027, 0, 1));
    expect(s.days).toBe(46);
  });

  it("celebrates on 1 January itself, with no countdown", () => {
    const s = getBirthdayStatus(new Date(2027, 0, 1, 9, 30));
    expect(s).toEqual({ kind: "celebrate", year: 2027, isToday: true });
  });

  it("keeps celebrating shortly after the birthday instead of showing a negative timer", () => {
    const s = getBirthdayStatus(new Date(2027, 0, 15));
    expect(s.kind).toBe("celebrate");
  });

  it("rolls over to the following 1 January in later years", () => {
    const s = getBirthdayStatus(new Date(2027, 5, 1));
    expect(s.kind).toBe("countdown");
    if (s.kind !== "countdown") return;
    expect(s.target).toEqual(new Date(2028, 0, 1));
  });

  it("never returns negative values one second before midnight", () => {
    const s = getBirthdayStatus(new Date(2026, 11, 31, 23, 59, 59));
    expect(s).toMatchObject({ kind: "countdown", days: 0, hours: 0, minutes: 0, seconds: 1 });
  });
});
