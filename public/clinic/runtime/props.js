// Everyday clutter: paper, pens, mugs, wall sockets, and the speech room's whiteboard and posters.
import * as T from 'three';

const mat = (color, roughness = 0.6, metalness = 0) => new T.MeshStandardMaterial({ color, roughness, metalness });
const paper = mat('#f3f0e8', 0.95), ink = mat('#8c929a', 0.9), plastic = mat('#e9e6de', 0.45);
const dark = mat('#2b2d31', 0.5), coffee = mat('#3a2216', 0.25), steel = mat('#b9bcc0', 0.3, 0.8);

function mesh(parent, geometry, material, x, y, z) {
  const m = new T.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}
const box = (p, w, h, d, material, x, y, z) => mesh(p, new T.BoxGeometry(w, h, d), material, x, y, z);
const cylinder = (p, r, h, material, x, y, z) => mesh(p, new T.CylinderGeometry(r, r, h, 24), material, x, y, z);

function sheets(scene, x, y, z, turn) {
  const group = new T.Group();
  for (let i = 0; i < 4; i++) box(group, 0.22, 0.003, 0.3, paper, i * 0.006, 0.002 + i * 0.0035, -i * 0.004).rotation.y = i * 0.05;
  for (let line = 0; line < 8; line++) box(group, line % 3 ? 0.17 : 0.11, 0.001, 0.006, ink, 0.018, 0.0145, -0.11 + line * 0.03);
  group.position.set(x, y, z);
  group.rotation.y = turn;
  scene.add(group);
}

function pen(scene, x, y, z, turn, color) {
  const group = new T.Group();
  cylinder(group, 0.009, 0.19, mat(color, 0.3), 0, 0.009, 0).rotation.z = Math.PI / 2;
  cylinder(group, 0.0095, 0.045, steel, 0.11, 0.009, 0).rotation.z = Math.PI / 2;
  group.position.set(x, y, z);
  group.rotation.y = turn;
  scene.add(group);
}

function mug(scene, x, y, z, color) {
  const group = new T.Group(), body = mat(color, 0.25);
  mesh(group, new T.CylinderGeometry(0.055, 0.048, 0.12, 32, 1, true), new T.MeshStandardMaterial({ color, roughness: 0.25, side: T.DoubleSide }), 0, 0.06, 0);
  cylinder(group, 0.048, 0.006, body, 0, 0.003, 0);
  cylinder(group, 0.051, 0.004, coffee, 0, 0.095, 0);
  mesh(group, new T.TorusGeometry(0.033, 0.009, 10, 24), body, 0.065, 0.062, 0);
  group.position.set(x, y, z);
  scene.add(group);
}

function socket(scene, x, y, z) {
  box(scene, 0.19, 0.12, 0.014, plastic, x, y, z);
  for (const side of [-0.045, 0.045]) for (const pin of [-0.014, 0.014]) {
    cylinder(scene, 0.006, 0.004, dark, x + side + pin, y, z + 0.008).rotation.x = Math.PI / 2;
  }
}

function board(scene, x, y, z, w, h, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = Math.round(512 * h / w);
  const g = canvas.getContext('2d');
  g.fillStyle = '#fbfaf6';
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.direction = 'rtl';
  g.textAlign = 'center';
  draw(g, canvas.width, canvas.height);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  box(scene, w + 0.06, h + 0.06, 0.03, steel, x, y, z);
  mesh(scene, new T.PlaneGeometry(w, h), mat('#ffffff', 0.55), x, y, z + 0.017).material.map = map;
}

function furnishProps() {
  const scene = window.__clinicScene;
  // Desks: centre x, top height, centre z (measured from the scene).
  for (const [x, y, z] of [[-10.1, 1.035, 1.25], [0.92, 1.095, -0.28], [9.3, 1.035, -0.35], [19.32, 1.035, -0.35]]) {
    sheets(scene, x - 0.42, y, z + 0.12, 0.18);
    pen(scene, x - 0.2, y, z + 0.2, 1.1, '#1f4f9a');
    pen(scene, x - 0.55, y, z + 0.29, 0.25, '#a32b2b');
    mug(scene, x + 0.66, y, z + 0.14, '#d8d2c6');
  }
  // Sockets just in front of the back wall, one pair per room.
  for (const room of [-9.2, 0, 9.3, 18.4]) for (const side of [-1.75, 1.75]) socket(scene, room + side, 0.5, -3.27);

  board(scene, 18.4 - 2.3, 2.35, -3.3, 1.7, 1.1, (g, w, h) => {
    g.fillStyle = '#1f4f9a';
    g.font = '700 44px Tajawal, sans-serif';
    g.fillText('أصوات النهارده', w / 2, 62);
    g.font = '700 70px Tajawal, sans-serif';
    ['ر', 'س', 'ش', 'ك'].forEach((letter, i) => g.fillText(letter, w - 80 - i * 118, 170));
    g.strokeStyle = '#a32b2b';
    g.lineWidth = 4;
    g.beginPath();
    g.ellipse(w - 80, 148, 48, 48, 0, 0, Math.PI * 2);
    g.stroke();
    g.font = '500 32px Tajawal, sans-serif';
    g.fillText('رمانة · سمكة · شمس · كورة', w / 2, h - 55);
  });
  board(scene, 18.4 - 0.55, 2.35, -3.3, 0.7, 0.95, (g, w) => {
    g.fillStyle = '#333';
    g.font = '700 54px Tajawal, sans-serif';
    g.fillText('الألوان', w / 2, 80);
    ['#c9443c', '#e2a82b', '#3f8f5b', '#2f6fb0', '#7a55a3', '#d97a9b'].forEach((color, i) => {
      g.fillStyle = color;
      g.beginPath();
      g.arc(150 + (i % 2) * 212, 190 + Math.floor(i / 2) * 170, 68, 0, Math.PI * 2);
      g.fill();
    });
  });
}

const wait = setInterval(() => {
  if (!window.__clinicScene) return;
  clearInterval(wait);
  furnishProps();
}, 300);
