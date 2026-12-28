import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const styles = readFileSync(new URL("../../styles.css", import.meta.url), "utf8");
const panels = readFileSync(new URL("./Panels.tsx", import.meta.url), "utf8");
const overlay = readFileSync(new URL("./Overlay.tsx", import.meta.url), "utf8");

describe("birthday mobile typography", () => {
  it("reduces story copy and headings only at mobile widths", () => {
    expect(styles).toContain("@media (max-width: 600px)");
    expect(styles).toContain(".story-panel .birthday-copy");
    expect(styles).toContain("font-size: clamp(14px, 3.8vw, 15.5px) !important");
    expect(styles).toContain(".birthday-cake-title .text-5xl");
    expect(styles).toContain(".birthday-secret-card .text-2xl");
  });

  it("marks the long birthday messages and final gift reveal for responsive sizing", () => {
    expect(panels).toContain("birthday-copy font-display text-[1.15rem]");
    expect(panels).toContain("birthday-copy font-letter text-[1.2rem]");
    expect(panels).toContain("birthday-clinic-gift-title");
    expect(overlay).toContain("birthday-cake-title");
    expect(overlay).toContain("birthday-secret-card");
  });
});
