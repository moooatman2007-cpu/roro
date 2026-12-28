import { describe, expect, it } from "vitest";
import { resolveGiftDestination } from "./gift-access";

describe("gift access routing", () => {
  it("opens the clinic for the clinic code", () => {
    expect(resolveGiftDestination("rm1010")).toBe("/clinic/index.html");
    expect(resolveGiftDestination(" RM1010 ")).toBe("/clinic/index.html");
  });

  it("opens the birthday story for the birthday code", () => {
    expect(resolveGiftDestination("01069MR")).toBe("/birthday");
    expect(resolveGiftDestination("01069mr")).toBe("/birthday");
  });

  it("rejects unknown or empty codes", () => {
    expect(resolveGiftDestination("")).toBeNull();
    expect(resolveGiftDestination("wrong-code")).toBeNull();
  });
});
