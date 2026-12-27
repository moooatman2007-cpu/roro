// Real scanned-product furniture (see assets/furniture/CREDITS.txt). The drawn furniture stays as a fallback.
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const loader = new GLTFLoader();
const load = name => loader.loadAsync(new URL(`../assets/furniture/${name}.glb`, import.meta.url).href).then(gltf => {
  gltf.scene.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  return gltf.scene;
});
const bounds = object => { object.updateWorldMatrix(true, true); return new T.Box3().setFromObject(object); };

async function furnish() {
  const scene = window.__clinicScene, chairs = window.__visitorChairs;
  const chair = await load('chair');
  chair.traverse(o => {
    if (!o.isMesh || !o.material.name.startsWith('fabric')) return;
    o.material.color.set('#9b8f82');
    o.material.sheenColor?.set('#cfc4b6');
  });
  // Height of the cushion, measured straight down through the middle of the seat.
  const middle = bounds(chair).getCenter(new T.Vector3());
  const ray = new T.Raycaster(new T.Vector3(middle.x, 0.62, middle.z + 0.05), new T.Vector3(0, -1, 0));
  const cushion = ray.intersectObject(chair, true)[0]?.point.y ?? 0.45;
  chairs.forEach((anchor, index) => {
    const child = index % 2 === 0;
    const seatTop = child ? 0.39 : 0.48;
    const model = chair.clone(true);
    model.scale.setScalar(seatTop / cushion * (child ? 1 : 1.08));
    model.position.set(0, seatTop - cushion * model.scale.y, 0);
    anchor.pivot.add(model);
    anchor.parts.forEach(part => { part.visible = false; });
  });
  const sofa = await load('sofa');
  const size = bounds(sofa).getSize(new T.Vector3());
  sofa.scale.setScalar(2.1 / size.x);
  sofa.position.set(-6.4, 0.05, -2.35);
  scene.add(sofa);
  // Reading corner in the reception: one mid-century lounge chair facing the sofa.
  const lounge = await load('lounge');
  lounge.scale.setScalar(1.15 / bounds(lounge).getSize(new T.Vector3()).y);
  lounge.position.set(-8.25, 0.05, -1.9);
  lounge.rotation.y = 0.55;
  scene.add(lounge);
  const note = document.createElement('small');
  note.textContent = 'الأثاث: Sheen Chair (CC0) و Glam Velvet Sofa © Wayfair, Eric Chadwick (CC BY 4.0).';
  document.querySelector('#sessionInfo .info-content')?.append(note);
}
const wait = setInterval(() => {
  if (!window.__clinicReady || !window.__visitorChairs) return;
  clearInterval(wait);
  furnish().catch(error => console.error('Furniture models could not be loaded:', error));
}, 300);
