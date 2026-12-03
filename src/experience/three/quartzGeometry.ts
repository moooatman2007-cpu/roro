import * as THREE from "three";

export function quartzOutline(t: number): [number, number] {
  return [16 * Math.pow(Math.sin(t), 3) / 14, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 2.5) / 14];
}

/** Closed, domed gemstone: both faces have real depth, not an extruded icon. */
export function makeQuartzGeometry() {
  const segments = 80;
  const rings = 10;
  const positions: number[] = [];
  const indices: number[] = [];
  for (const side of [1, -1]) {
    const base = positions.length / 3;
    positions.push(0, 0.05, side * 0.64);
    for (let ring = 1; ring <= rings; ring++) {
      const radius = Math.sin(ring / rings * Math.PI / 2);
      const depth = Math.cos(ring / rings * Math.PI / 2) * 0.64;
      for (let i = 0; i < segments; i++) {
        const [x, y] = quartzOutline(i / segments * Math.PI * 2);
        positions.push(x * radius, 0.05 + (y - 0.05) * radius, side * depth);
      }
    }
    const triangle = (a: number, b: number, c: number) => indices.push(...(side === 1 ? [a, c, b] : [a, b, c]));
    for (let i = 0; i < segments; i++) triangle(base, base + 1 + i, base + 1 + (i + 1) % segments);
    for (let ring = 1; ring < rings; ring++) {
      const inner = base + 1 + (ring - 1) * segments;
      const outer = inner + segments;
      for (let i = 0; i < segments; i++) {
        const next = (i + 1) % segments;
        triangle(inner + i, outer + i, outer + next);
        triangle(inner + i, outer + next, inner + next);
      }
    }
  }
  const smooth = new THREE.BufferGeometry();
  smooth.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  smooth.setIndex(indices);
  smooth.computeVertexNormals();
  const faceted = smooth.toNonIndexed();
  const p = faceted.getAttribute("position");
  const n = faceted.getAttribute("normal");
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), face = new THREE.Vector3(), normal = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
    face.subVectors(b, a).cross(c.sub(a)).normalize();
    for (let j = 0; j < 3; j++) {
      normal.fromBufferAttribute(n, i + j).lerp(face, 0.28).normalize();
      n.setXYZ(i + j, normal.x, normal.y, normal.z);
    }
  }
  smooth.dispose();
  return faceted;
}

export function makeQuartzRim() {
  const points = Array.from({ length: 161 }, (_, i) => {
    const [x, y] = quartzOutline(i / 160 * Math.PI * 2);
    return new THREE.Vector3(x, y, 0);
  });
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, true), 160, 0.026, 6, true);
}