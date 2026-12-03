import { describe, expect, it } from "vitest";
import { makeQuartzGeometry, quartzOutline } from "./quartzGeometry";

describe("opening quartz jewel", () => {
  it("is symmetrical and has real depth on both faces", () => {
    for (let i = 1; i < 40; i++) {
      const t = i / 40 * Math.PI;
      const [x, y] = quartzOutline(t);
      const [oppositeX, oppositeY] = quartzOutline(-t);
      expect(x).toBeCloseTo(-oppositeX, 8);
      expect(y).toBeCloseTo(oppositeY, 8);
    }
    const geometry = makeQuartzGeometry();
    geometry.computeBoundingBox();
    expect(geometry.boundingBox?.min.z).toBeCloseTo(-0.64, 5);
    expect(geometry.boundingBox?.max.z).toBeCloseTo(0.64, 5);
    const normals = geometry.getAttribute("normal");
    for (let i = 0; i < normals.count; i++) expect(Number.isFinite(normals.getZ(i))).toBe(true);
    geometry.dispose();
  });
});