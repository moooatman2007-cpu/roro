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
function box(color, x, y, z, w, h, d, extra) {
  const mesh = new T.Mesh(cube, paint(color, extra));
  mesh.position.set(x, y, z);
  mesh.scale.set(w, h, d);
  mesh.castShadow = mesh.receiveShadow = true;
  outside.add(mesh);
  return mesh;
}
function sign(text, x, y, z, w, h) {
  const canvas = Object.assign(document.createElement('canvas'), { width: 1024, height: Math.round((1024 * h) / w) });
  const g = canvas.getContext('2d');
  g.fillStyle = '#2b2420'; g.fillRect(0, 0, canvas.width, canvas.height);
  g.fillStyle = '#f3e7cf'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl';
  g.font = `bold ${Math.round(canvas.height * 0.5)}px sans-serif`;
  g.fillText(text, canvas.width / 2, canvas.height / 2);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map }));
  mesh.position.set(x, y, z);
  outside.add(mesh);
}
const glass = { roughness: 0.08, metalness: 0.6 };
const lit = { emissive: '#ffd9a0', emissiveIntensity: 0.55 };
function windowAt(x, y, light) {
  box('#3a322c', x, y, 4.02, 2.0, 1.7, 0.12);
  box(light ? '#e8c995' : '#56707f', x, y, 4.09, 1.78, 1.48, 0.06, light ? lit : glass);
  box('#3a322c', x, y, 4.13, 0.07, 1.5, 0.04);
  box('#cfc6b6', x, y - 0.94, 4.12, 2.2, 0.12, 0.34);
}

// Main block: ground floor, two upper floors, stone base and roof parapet.
const left = -14, right = 23.4, width = right - left, centre = (left + right) / 2, door = -9.2;
box('#b9ad9b', (left + door - 1.7) / 2, 2.1, 3.8, door - 1.7 - left, 4.2, 0.36);
box('#b9ad9b', (door + 1.7 + right) / 2, 2.1, 3.8, right - door - 1.7, 4.2, 0.36);
box('#b9ad9b', door, 3.9, 3.8, 3.4, 0.6, 0.36);
box('#d8cfbf', centre, 7.5, 0.6, width, 6.6, 6.7);
for (const y of [4.3, 7.5]) box('#8d7c68', centre, y, 4.05, width + 0.3, 0.22, 0.4);
box('#8d7c68', centre, 11, 0.6, width + 0.5, 0.45, 7.2);
for (const x of [left, -6, 4.6, 13.8, right]) box('#a1907b', x, 5.5, 4.05, 0.5, 11, 0.3);
for (let i = 0, x = -12; x < 22; x += 3.1, i++) {
  if (Math.abs(x - door) > 2.6) windowAt(x, 2.1, i % 3 !== 1);
  windowAt(x, 5.9, i % 4 === 0);
  windowAt(x, 9.1, i % 3 === 2);
}

// Entrance: glass doors, canopy, steps and name.
for (const side of [-1, 1]) {
  box('#3a322c', door + side * 1.6, 1.8, 4.05, 0.18, 3.6, 0.3);
  box('#8fb0b8', door + side * 0.77, 1.75, 3.9, 1.45, 3.4, 0.05, { ...glass, transparent: true, opacity: 0.55 });
  box('#c9a66b', door + side * 0.16, 1.6, 3.98, 0.05, 0.7, 0.07, { metalness: 0.8, roughness: 0.3 });
}
box('#4a3b30', door, 3.72, 5.0, 5.2, 0.18, 2.3);
for (const side of [-2.3, 2.3]) box('#4a3b30', door + side, 1.82, 5.9, 0.14, 3.64, 0.14);
box('#bcb5aa', door, 0.06, 5.4, 5.4, 0.12, 2.8);
sign('مركز رورو للتخاطب والعلاج النفسي', door, 4.95, 4.3, 6.4, 0.8);
sign('د. رورو', door, 3.2, 4.0, 1.8, 0.42);

// Pavement, road, trees and street lamps.
box('#a9a398', centre, -0.14, 7.4, width + 16, 0.2, 7);
box('#3f4044', centre, -0.2, 15.4, width + 16, 0.2, 9);
for (let x = left - 6; x < right + 6; x += 3) box('#d9d4c4', x, -0.09, 15.4, 1.3, 0.02, 0.14);
const leaves = new T.IcosahedronGeometry(1, 2);
for (const x of [-15.5, -3, 4.6, 13.8, 24.8]) {
  box('#5d4533', x, 1.1, 8.6, 0.24, 2.3, 0.24);
  [[0, 2.8, 0, 1.15], [-0.6, 2.4, 0.2, 0.8], [0.65, 2.5, -0.1, 0.85], [0.1, 3.55, 0, 0.8]].forEach(([dx, y, dz, r], i) => {
    const crown = new T.Mesh(leaves, paint(i % 2 ? '#4f6b3c' : '#5d7a45', { flatShading: true }));
    crown.position.set(x + dx, y, 8.6 + dz);
    crown.scale.setScalar(r);
    crown.castShadow = true;
    outside.add(crown);
  });
}
for (const x of [-12.6, 0.5, 18.4]) {
  box('#2c2c30', x, 1.6, 10.4, 0.1, 3.3, 0.1);
  box('#ffe6b8', x, 3.3, 10.4, 0.34, 0.24, 0.34, lit);
}

const css = document.createElement('style');
css.textContent = `
body.street header,body.street #roomBar#roomBar,body.street #camBar#camBar,body.street #v #camBar.cam-bar,body.street #walkHint,body.street #ui,body.street #stageBubbles,body.street #assessStart,body.street #povStart,body.street #streetStart{display:none!important}
body.street #v{position:fixed!important;inset:0!important;width:100vw!important;height:100dvh!important;max-width:none!important;max-height:none!important;z-index:20}
#streetStart{position:fixed;z-index:31;top:236px;left:12px;width:auto;min-height:40px;padding:8px 14px;border:0;border-radius:12px;background:#f4ede2;color:#1f2a44;font:700 14px inherit;box-shadow:0 4px 14px #0004;cursor:pointer}
#enterClinic{position:fixed;z-index:50;left:50%;transform:translateX(-50%);bottom:calc(24px + env(safe-area-inset-bottom));width:auto;padding:14px 28px;border:0;border-radius:16px;background:#2c3a57;color:#fff;font:700 18px inherit;box-shadow:0 6px 20px #0007;cursor:pointer}`;
document.head.append(css);

let started = null, walking = null, saved;
function camera(C) {
  const now = performance.now(), narrow = C.aspect < 1;
  // Slow drift in front of the building, then a walk up to the door.
  const drift = Math.sin((now - started) / 4000) * 1.5;
  const from = new T.Vector3(door + (narrow ? 0 : 6) + drift, narrow ? 5 : 6, narrow ? 24 : 21);
  const look = new T.Vector3(door + (narrow ? 0 : 4), narrow ? 3.6 : 3.8, 3.8);
  if (walking !== null) {
    const t = Math.min((now - walking) / 2600, 1), ease = t * t * (3 - 2 * t);
    from.lerp(new T.Vector3(door, 1.7, 6.2), ease);
    look.lerp(new T.Vector3(door, 1.6, 0), ease);
    if (t === 1) queueMicrotask(leave);
  }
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
  S.background = new T.Color('#b7cde0');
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
document.body.append(open);
