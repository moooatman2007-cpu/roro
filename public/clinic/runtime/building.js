// Street view of the whole clinic. Shown only from outside, so it never blocks the indoor cameras.
import * as T from 'three';

const outside = new T.Group();
outside.visible = false;
const materials = new Map();
const paint = (color, extra = {}) => {
  const key = color + JSON.stringify(extra);
  if (!materials.has(key)) materials.set(key, new T.MeshStandardMaterial({ color, roughness: 0.85, ...extra }));
  return materials.get(key);
};
const cube = new T.BoxGeometry(1, 1, 1);
function mesh(geometry, material, x, y, z, parent = outside) {
  const m = new T.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}
function box(color, x, y, z, w, h, d, extra) {
  const m = mesh(cube, paint(color, extra), x, y, z);
  m.scale.set(w, h, d);
  return m;
}
const rod = (color, x, y, z, top, bottom, h, extra) =>
  mesh(new T.CylinderGeometry(top, bottom, h, 14), paint(color, extra), x, y, z);

// Seeded random numbers, so the street looks the same on every visit.
let seed = 7;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function canvasTexture(w, h, draw) {
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
  draw(canvas.getContext('2d'), w, h);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}
function speckle(g, w, h, count, size, strength) {
  for (let i = 0; i < count; i++) {
    g.fillStyle = random() > 0.5 ? `rgba(255,255,255,${random() * strength})` : `rgba(40,30,20,${random() * strength})`;
    g.fillRect(random() * w, random() * h, 1 + random() * size, 1 + random() * size);
  }
}
// Staggered blocks with mortar joints; used for stone cladding, paving and rooftop brick.
const courses = (base, joint, columns, rows, shade) => canvasTexture(512, 512, (g, w, h) => {
  g.fillStyle = joint; g.fillRect(0, 0, w, h);
  const bw = w / columns, bh = h / rows;
  for (let r = 0; r < rows; r++) for (let c = -1; c < columns; c++) {
    const x = c * bw + (r % 2 ? bw / 2 : 0);
    const tone = 1 + (((c + columns) % columns) * 13 + r * 7) % 9 / 9 * shade - shade / 2;
    const color = new T.Color(base).multiplyScalar(tone);
    g.fillStyle = '#' + color.getHexString();
    g.fillRect(x + 2, r * bh + 2, bw - 4, bh - 4);
  }
  speckle(g, w, h, 9000, 3, 0.11);
});
const grain = (base, strength) => canvasTexture(512, 512, (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  speckle(g, w, h, 16000, 2.5, strength);
});
// A box whose texture keeps the same real size whatever the box dimensions are.
function slab(map, metres, x, y, z, w, h, d) {
  const geometry = new T.BoxGeometry(w, h, d), uv = geometry.attributes.uv;
  const spans = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let i = 0; i < uv.count; i++) {
    const [u, v] = spans[Math.floor(i / 4)];
    uv.setXY(i, uv.getX(i) * u / metres, uv.getY(i) * v / metres);
  }
  map.wrapS = map.wrapT = T.RepeatWrapping;
  if (!map.userData.material) map.userData.material = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 0.6, roughness: 0.9 });
  return mesh(geometry, map.userData.material, x, y, z);
}
const stone = courses('#b9a78e', '#8d7f6c', 4, 8, 0.16);
const paving = courses('#aaa397', '#77726a', 6, 6, 0.14);
const plaster = grain('#dccfb8', 0.09);
const asphalt = grain('#45464a', 0.2);

function sign(text, x, y, z, w, h) {
  const map = canvasTexture(1024, Math.round((1024 * h) / w), (g, cw, ch) => {
    g.fillStyle = '#33241a'; g.fillRect(0, 0, cw, ch);
    g.strokeStyle = '#c9a66b'; g.lineWidth = 8; g.strokeRect(10, 10, cw - 20, ch - 20);
    g.fillStyle = '#f6e9cd'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl';
    g.font = `700 ${Math.round(ch * 0.5)}px Tajawal, sans-serif`;
    g.fillText(text, cw / 2, ch / 2, cw - 60);
  });
  box('#8a6b3f', x, y, z - 0.05, w + 0.1, h + 0.1, 0.08, { metalness: 0.7, roughness: 0.35 });
  mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, toneMapped: false }), x, y, z);
}

// What is seen through a window: a dim or warmly lit room with curtains.
const interiors = [false, false, false, true, true].map((lit, index) => canvasTexture(256, 220, (g, w, h) => {
  const fill = g.createLinearGradient(0, 0, w * 0.3, h);
  fill.addColorStop(0, lit ? '#ffe2ae' : '#8fa6b4');
  fill.addColorStop(1, lit ? '#b9854c' : '#26343e');
  g.fillStyle = fill; g.fillRect(0, 0, w, h);
  const curtain = lit ? ['#e9cfa4', '#c9a577'] : ['#aab0b2', '#6e767a'];
  const left = 30 + ((index * 37) % 60), right = 25 + ((index * 53) % 70);
  for (let x = 0; x < w; x += 9) {
    if (x > left && x < w - right) continue;
    g.fillStyle = curtain[(x / 9) % 2]; g.fillRect(x, 0, 9, h);
  }
  if (!lit) {
    g.fillStyle = 'rgba(225,238,248,.2)';
    g.beginPath(); g.moveTo(20, h); g.lineTo(120, 0); g.lineTo(175, 0); g.lineTo(75, h); g.fill();
  }
}));
const panes = interiors.map((map, i) => new T.MeshStandardMaterial({
  map, roughness: 0.06, metalness: 0.25, envMapIntensity: 1.6,
  emissive: '#ffffff', emissiveMap: map, emissiveIntensity: i > 2 ? 0.5 : 0.08,
}));
const frameColor = '#4a3a2e', trim = '#cdbfa6', iron = { metalness: 0.6, roughness: 0.45 };
function windowAt(x, y, z = 3.95) {
  const pane = panes[Math.floor(random() * panes.length)];
  mesh(new T.PlaneGeometry(1.7, 1.5), pane, x, y, z + 0.02);
  for (const dx of [-0.9, 0.9]) box(trim, x + dx, y, z + 0.09, 0.14, 1.78, 0.18);
  box(trim, x, y + 0.86, z + 0.11, 2.08, 0.16, 0.22);
  box(trim, x, y - 0.84, z + 0.17, 2.14, 0.11, 0.34);
  for (const dx of [-0.81, 0, 0.81]) box(frameColor, x + dx, y, z + 0.05, 0.07, 1.54, 0.05);
  for (const dy of [-0.73, 0.27, 0.73]) box(frameColor, x, y + dy, z + 0.05, 1.68, 0.06, 0.05);
}
function balcony(x, y) {
  slab(plaster, 3, x, y - 1.12, 4.42, 2.4, 0.16, 0.95);
  box('#2f2a27', x, y - 0.2, 4.86, 2.4, 0.07, 0.07, iron);
  for (let dx = -1.17; dx <= 1.18; dx += 0.13) box('#2f2a27', x + dx, y - 0.62, 4.86, 0.025, 0.86, 0.025, iron);
  for (const dx of [-1.17, 1.17]) box('#2f2a27', x + dx, y - 0.2, 4.45, 0.06, 0.06, 0.82, iron);
  for (const dx of [-0.75, 0.75]) {
    rod('#a8613f', x + dx, y - 0.88, 4.65, 0.16, 0.11, 0.3);
    mesh(new T.IcosahedronGeometry(0.2, 1), paint('#55743c', { flatShading: true }), x + dx, y - 0.63, 4.65);
  }
}
function airConditioner(x, y) {
  box('#e4e2dc', x, y, 4.14, 0.72, 0.44, 0.34, { roughness: 0.5 });
  rod('#3c3e40', x - 0.13, y, 4.32, 0.17, 0.17, 0.02).rotation.x = Math.PI / 2;
  box('#6b6b6b', x + 0.3, y - 0.45, 4.02, 0.03, 0.6, 0.03);
}

// Main block: stone ground floor, two plastered upper floors and a roof parapet.
const left = -14, right = 23.4, width = right - left, centre = (left + right) / 2, door = -9.2;
slab(stone, 2.4, (left + door - 1.7) / 2, 2.1, 3.8, door - 1.7 - left, 4.2, 0.36);
slab(stone, 2.4, (door + 1.7 + right) / 2, 2.1, 3.8, right - door - 1.7, 4.2, 0.36);
slab(stone, 2.4, door, 3.9, 3.8, 3.4, 0.6, 0.36);
slab(plaster, 4, centre, 7.5, 0.6, width, 6.6, 6.7);
for (const y of [4.3, 7.5]) {
  box('#8d7c68', centre, y, 4.05, width + 0.3, 0.18, 0.4);
  box(trim, centre, y + 0.13, 4.07, width + 0.4, 0.08, 0.48);
}
box('#8d7c68', centre, 10.9, 0.6, width + 0.5, 0.25, 7.1);
box(trim, centre, 11.1, 0.6, width + 0.8, 0.16, 7.4);
slab(plaster, 4, centre, 11.55, 3.85, width + 0.3, 0.75, 0.24);
box('#8d7c68', centre, 11.97, 3.85, width + 0.4, 0.1, 0.34);
for (const x of [left, -6, 4.6, 13.8, right]) slab(stone, 2.4, x, 5.5, 4.05, 0.5, 11, 0.3);
for (const x of [-11, 3, 16]) {
  rod('#d9d6cf', x, 12.45, 1.5, 0.7, 0.7, 1.3, { roughness: 0.55 });
  rod('#9a9a98', x + 2.2, 12.1, 2.6, 0.04, 0.04, 1.2, iron);
  const dish = rod('#e9e7e2', x + 2.2, 12.75, 2.75, 0.5, 0.38, 0.07);
  dish.rotation.x = 1.15;
}
for (let i = 0, x = -12; x < 22; x += 3.1, i++) {
  if (Math.abs(x - door) > 2.6) windowAt(x, 2.1, 3.99);
  windowAt(x, 5.9);
  windowAt(x, 9.1);
  if (i % 3 === 1) balcony(x, 5.9);
  else if (i % 3 === 2) airConditioner(x + 0.55, 4.82);
  if (i % 4 === 0) airConditioner(x - 0.5, 8.02);
}

// Neighbouring buildings, so the clinic sits in a street.
const neighbour = (x, w, h, color) => {
  const map = grain(color, 0.1);
  slab(map, 4, x, h / 2, 0.2, w, h, 6.6);
  box('#77695a', x, h + 0.15, 0.2, w + 0.3, 0.3, 6.9);
  for (let y = 2.2; y < h - 1; y += 3) for (let dx = -w / 2 + 1.7; dx < w / 2 - 1; dx += 2.9) windowAt(x + dx, y, 3.5);
};
neighbour(left - 6, 11, 8.4, '#b98a6b');
neighbour(right + 6, 11, 13.6, '#aeb0ab');

// Entrance: glass doors, canopy with downlights, steps and name.
for (const side of [-1, 1]) {
  box(frameColor, door + side * 1.6, 1.8, 4.05, 0.18, 3.6, 0.3);
  box('#9dbcc4', door + side * 0.77, 1.75, 3.9, 1.45, 3.4, 0.05, { roughness: 0.05, metalness: 0.5, transparent: true, opacity: 0.45 });
  for (const dx of [0.04, 1.5]) box(frameColor, door + side * dx, 1.75, 3.93, 0.07, 3.4, 0.06, iron);
  box('#d0ab6a', door + side * 0.18, 1.6, 4.02, 0.045, 0.8, 0.07, { metalness: 0.85, roughness: 0.25 });
  box('#ffe6b8', door + side * 2.1, 2.55, 4.1, 0.16, 0.36, 0.16, { emissive: '#ffd9a0', emissiveIntensity: 1.2 });
  box('#2c2c30', door + side * 2.1, 2.77, 4.12, 0.24, 0.07, 0.22, iron);
}
box('#4a3628', door, 3.7, 4.85, 4.7, 0.2, 2.0);
box('#c9a66b', door, 3.62, 5.87, 4.74, 0.06, 0.05, { metalness: 0.8, roughness: 0.3 });
for (const side of [-2.15, 2.15]) rod('#3a2c22', door + side, 1.8, 5.65, 0.07, 0.07, 3.6, iron);
slab(paving, 2, door, 0.05, 5.5, 5.4, 0.1, 3.0);
slab(paving, 2, door, 0.12, 4.9, 4.4, 0.1, 1.8);
sign('مركز رورو للتخاطب والعلاج النفسي', door, 4.43, 4.4, 6.2, 0.62);
sign('د. رورو', door + 2.02, 1.7, 4.07, 0.52, 0.26);

// Pavement, kerb, road and lane markings.
slab(paving, 2.4, centre, -0.14, 7.4, width + 30, 0.2, 7);
box('#c9c4b8', centre, -0.1, 11.0, width + 30, 0.22, 0.24);
slab(asphalt, 6, centre, -0.22, 17, width + 30, 0.2, 12);
for (let x = left - 14; x < right + 14; x += 3) box('#e3dccb', x, -0.11, 16.4, 1.5, 0.02, 0.14);

// Parked cars, drawn from a side profile.
function car(x, z, color) {
  const group = new T.Group();
  group.position.set(x, 0, z);
  outside.add(group);
  const extrude = (points, depth, material) => {
    const shape = new T.Shape();
    shape.moveTo(...points[0]);
    for (const point of points.slice(1)) shape.quadraticCurveTo(...point);
    const geometry = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: 0.09, bevelThickness: 0.09, bevelSegments: 4 });
    geometry.translate(0, 0, -depth / 2);
    mesh(geometry, material, 0, 0, 0, group);
  };
  const body = new T.MeshPhysicalMaterial({ color, roughness: 0.3, metalness: 0.4, clearcoat: 1, clearcoatRoughness: 0.08 });
  extrude([[-1.9, 0.3], [-2.02, 0.55, -1.9, 0.82], [-1.3, 0.95, 0.5, 0.92], [1.6, 0.88, 1.9, 0.66], [2.02, 0.45, 1.85, 0.3], [0, 0.24, -1.9, 0.3]], 1.5, body);
  extrude([[-1.35, 0.9], [-0.95, 1.5, -0.45, 1.52], [0.25, 1.56, 0.55, 1.45], [0.9, 1.2, 1.15, 0.9], [0, 0.9, -1.35, 0.9]], 1.34,
    new T.MeshStandardMaterial({ color: '#1f2a33', roughness: 0.05, metalness: 0.7 }));
  const roof = mesh(cube, body, -0.2, 1.52, 0, group);
  roof.scale.set(0.95, 0.07, 1.3);
  for (const wx of [-1.25, 1.25]) for (const wz of [-0.76, 0.76]) {
    mesh(new T.CylinderGeometry(0.36, 0.36, 0.24, 24), paint('#17181a', { roughness: 0.9 }), wx, 0.33, wz, group).rotation.x = Math.PI / 2;
    mesh(new T.CylinderGeometry(0.2, 0.2, 0.26, 18), paint('#c4c7ca', { metalness: 0.8, roughness: 0.3 }), wx, 0.33, wz, group).rotation.x = Math.PI / 2;
  }
  for (const wz of [-0.48, 0.48]) {
    mesh(cube, paint('#fff6d8', { emissive: '#fff0c0', emissiveIntensity: 0.35 }), 1.98, 0.62, wz, group).scale.set(0.05, 0.13, 0.3);
    mesh(cube, paint('#a3201c', { roughness: 0.3 }), -1.99, 0.68, wz, group).scale.set(0.05, 0.13, 0.3);
  }
}
car(3.4, 12.6, '#8e2a2a');
car(-17.5, 12.4, '#2f4a68');

// Trees with thousands of single leaves, and street lamps.
const leafShape = new T.Shape();
leafShape.moveTo(0, -0.5); leafShape.quadraticCurveTo(0.38, 0, 0, 0.5); leafShape.quadraticCurveTo(-0.38, 0, 0, -0.5);
const leafGeometry = new T.ShapeGeometry(leafShape, 4);
const leafMaterial = new T.MeshStandardMaterial({ roughness: 0.7, side: T.DoubleSide });
function tree(x, z) {
  rod('#5a4332', x, 1.15, z, 0.1, 0.17, 2.3);
  for (const [dx, dz] of [[-0.5, 0.2], [0.55, -0.1], [0.05, -0.4]]) {
    const branch = rod('#5a4332', x + dx / 2, 2.55, z + dz / 2, 0.035, 0.07, 1.0);
    branch.rotation.set(dz * 0.9, 0, -dx * 0.9);
  }
  const clumps = [[0, 3.1, 0, 0.95], [-0.75, 2.8, 0.2, 0.65], [0.75, 2.9, -0.1, 0.7], [0.1, 3.8, 0, 0.65], [-0.3, 3.3, 0.5, 0.6]];
  const perClump = 420, leaves = new T.InstancedMesh(leafGeometry, leafMaterial, clumps.length * perClump);
  const dummy = new T.Object3D(), color = new T.Color();
  let n = 0;
  for (const [cx, cy, cz, r] of clumps) for (let i = 0; i < perClump; i++, n++) {
    const u = random() * 2 - 1, angle = random() * Math.PI * 2, reach = r * (0.55 + 0.55 * random()), flat = Math.sqrt(1 - u * u);
    dummy.position.set(x + cx + flat * Math.cos(angle) * reach, cy + u * reach * 0.85, z + cz + flat * Math.sin(angle) * reach);
    dummy.rotation.set(random() * 2 - 1, random() * 6.3, random() * 6.3);
    dummy.scale.setScalar(0.17 + random() * 0.12);
    dummy.updateMatrix();
    leaves.setMatrixAt(n, dummy.matrix);
    leaves.setColorAt(n, color.setHSL(0.24 + random() * 0.05, 0.38 + random() * 0.15, 0.2 + random() * 0.17));
  }
  leaves.castShadow = leaves.receiveShadow = true;
  outside.add(leaves);
  box('#6a5c4e', x, 0.0, z, 0.9, 0.1, 0.9);
}
for (const x of [-15.5, -3, 7.5, 15.5, 24.8]) tree(x, 9.3);
for (const x of [-12.9, 1.6, 18.4]) {
  rod('#2c2c30', x, 1.9, 10.5, 0.05, 0.08, 3.9, iron);
  rod('#2c2c30', x, 0.18, 10.5, 0.16, 0.2, 0.36, iron);
  box('#ffe6b8', x, 4.0, 10.5, 0.3, 0.34, 0.3, { emissive: '#ffd9a0', emissiveIntensity: 0.9 });
  rod('#2c2c30', x, 4.24, 10.5, 0.03, 0.3, 0.16, iron);
}

// Draw all the plain boxes that share a material in one call each.
const batches = new Map();
for (const m of outside.children.filter(child => child.isMesh && child.geometry === cube)) {
  if (!batches.has(m.material)) batches.set(m.material, []);
  batches.get(m.material).push(m);
}
for (const [material, meshes] of batches) {
  const batch = new T.InstancedMesh(cube, material, meshes.length);
  meshes.forEach((m, i) => { m.updateMatrix(); batch.setMatrixAt(i, m.matrix); outside.remove(m); });
  batch.castShadow = batch.receiveShadow = true;
  outside.add(batch);
}

const sky = canvasTexture(1024, 768, (g, w, h) => {
  const fill = g.createLinearGradient(0, 0, 0, h);
  fill.addColorStop(0, '#5f8fc4'); fill.addColorStop(0.55, '#a9c8e4'); fill.addColorStop(1, '#e8e4d8');
  g.fillStyle = fill; g.fillRect(0, 0, w, h);
  for (let c = 0; c < 9; c++) {
    const cx = random() * w, cy = 40 + random() * 280;
    for (let i = 0; i < 26; i++) {
      const x = cx + (random() - 0.5) * 220, y = cy + (random() - 0.5) * 46, r = 18 + random() * 42;
      const puff = g.createRadialGradient(x, y, 0, x, y, r);
      puff.addColorStop(0, 'rgba(255,255,255,.3)'); puff.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = puff; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }
});

const css = document.createElement('style');
css.textContent = `
body.street header,body.street #roomBar#roomBar,body.street #camBar#camBar,body.street #v #camBar.cam-bar,body.street #walkHint,body.street #ui,body.street #stageBubbles,body.street #assessStart,body.street #povStart,body.street #streetStart{display:none!important}
body.street #v{position:fixed!important;inset:0!important;width:100vw!important;height:100dvh!important;max-width:none!important;max-height:none!important;z-index:20}
#v #streetStart#streetStart{position:absolute!important;z-index:30;top:64px!important;left:10px!important;right:auto!important;bottom:auto!important;width:auto!important;min-height:40px;margin:0!important;padding:8px 14px;border:2px solid #c9a66b;border-radius:12px;background:#f4ede2;color:#1f2a44;font:700 14px inherit;box-shadow:0 4px 14px #0006;cursor:pointer}
#enterClinic{position:fixed;z-index:50;left:50%;transform:translateX(-50%);bottom:calc(24px + env(safe-area-inset-bottom));width:auto;padding:14px 28px;border:0;border-radius:16px;background:#2c3a57;color:#fff;font:700 18px inherit;box-shadow:0 6px 20px #0007;cursor:pointer}`;
document.head.append(css);

let started = null, walking = null, saved;
function camera(C) {
  const now = performance.now(), narrow = C.aspect < 1;
  // Slow drift in front of the building, then a walk up to the door.
  const drift = Math.sin((now - started) / 4000) * 1.5;
  const from = new T.Vector3(door + (narrow ? 0 : 9) + drift, narrow ? 6 : 7.5, narrow ? 27 : 28);
  const look = new T.Vector3(door + (narrow ? 0 : 4.5), narrow ? 4.8 : 4.9, 3.8);
  if (walking !== null) {
    const t = Math.min((now - walking) / 2600, 1), ease = t * t * (3 - 2 * t);
    from.lerp(new T.Vector3(door, 1.7, 6.2), ease);
    look.lerp(new T.Vector3(door, 1.6, 0), ease);
    if (t === 1) queueMicrotask(leave);
  }
  // Crop the sky instead of squeezing it on tall screens.
  sky.repeat.x = Math.min(1, C.aspect / (4 / 3));
  sky.offset.x = (1 - sky.repeat.x) / 2;
  C.position.copy(from);
  C.lookAt(look);
  const fov = narrow ? 58 : 44;
  if (C.fov !== fov || C.far !== 200) { C.fov = fov; C.far = 200; C.updateProjectionMatrix(); }
}
function leave() {
  if (!window.__exterior) return;
  const S = window.__clinicScene;
  window.__exterior = null;
  outside.visible = false;
  S.background = saved.background;
  S.fog = saved.fog;
  document.body.classList.remove('street');
  document.getElementById('enterClinic')?.remove();
  window.dispatchEvent(new Event('resize'));
  document.querySelector('[data-room="lobby3d"]')?.click();
}
function show() {
  const S = window.__clinicScene;
  if (!S || window.__exterior) return;
  if (!outside.parent) S.add(outside);
  saved = { background: S.background, fog: S.fog };
  S.background = sky;
  S.fog = null;
  outside.visible = true;
  started = performance.now();
  walking = null;
  window.__exterior = camera;
  document.body.classList.add('street');
  const enter = Object.assign(document.createElement('button'), { id: 'enterClinic', type: 'button', textContent: '🚪 ادخلي العيادة' });
  enter.onclick = () => { walking ??= performance.now(); enter.hidden = true; };
  document.body.append(enter);
  window.dispatchEvent(new Event('resize'));
}
const open = Object.assign(document.createElement('button'), { id: 'streetStart', type: 'button', textContent: '🏥 شوفي المبنى', onclick: show });
// Sits over the 3D view so it is visible without scrolling, on phones too.
document.getElementById('v').append(open);
