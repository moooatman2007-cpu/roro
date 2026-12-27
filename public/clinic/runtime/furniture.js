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
  // Poly Haven pieces. Their units are metres; the clinic is built at about 1.35 units per metre.
  const place = async (name, spots) => {
    const source = await load(name);
    for (const [x, y, z, turn = 0, scale = 1.35] of spots) {
      const piece = source.clone(true);
      piece.scale.setScalar(scale);
      piece.rotation.y = turn;
      piece.position.set(x, y, z);
      if (name === 'lamp') {
        // The lamp's origin is not at its base, so seat it by its measured bounds.
        const box = bounds(piece), centre = box.getCenter(new T.Vector3());
        piece.position.add(new T.Vector3(x - centre.x, y - box.min.y, z - centre.z));
      }
      scene.add(piece);
    }
  };
  await Promise.all([
    place('shelves', [[7.25, 0.05, -2.55, Math.PI / 2]]),
    place('greenchair', [[-10.75, 0.05, -1.7, 0.6]]),
    place('lamp', [[0.22, 1.085, -0.32, 0.5]]),
    place('fan', [[0.4, 3.05, -0.3], [-9.2, 3.05, -0.3]]),
  ]);
  const blades = [];
  scene.traverse(o => { if (o.name === 'ceiling_fan_blades') blades.push(o); });
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const spin = time => { for (const blade of blades) blade.rotation.y = time * 0.004; requestAnimationFrame(spin); };
    requestAnimationFrame(spin);
  }
  // Dr. Roro's own photos: two framed on the office wall and one standing on her desk.
  const textures = new T.TextureLoader();
  const frame = async (file, height) => {
    const map = await textures.loadAsync(new URL(`../assets/photos/${file}.jpg`, import.meta.url).href);
    map.colorSpace = T.SRGBColorSpace;
    const width = height * map.image.width / map.image.height;
    const group = new T.Group();
    const wood = new T.Mesh(new T.BoxGeometry(width + 0.09, height + 0.09, 0.04), new T.MeshStandardMaterial({ color: '#6b4a2f', roughness: 0.5 }));
    const picture = new T.Mesh(new T.PlaneGeometry(width, height), new T.MeshBasicMaterial({ map, toneMapped: false }));
    picture.position.z = 0.022;
    group.add(wood, picture);
    return group;
  };
  const down = new T.Raycaster();
  const hang = async (file, height, x, y) => {
    const group = await frame(file, height);
    down.set(new T.Vector3(x, y, 0.5), new T.Vector3(0, 0, -1));
    const wall = down.intersectObjects(scene.children, true).find(hit => hit.object.visible && hit.point.z < -1.8);
    group.position.set(x, y, (wall ? wall.point.z : -2.8) + 0.04);
    scene.add(group);
  };
  await hang('1', 0.95, 10.45, 1.95);
  await hang('2', 0.7, 11.25, 1.85);
  const standing = await frame('3', 0.36);
  standing.position.set(8.55, 1.22, -0.28);
  standing.rotation.set(-0.08, 0.2, 0);
  scene.add(standing);
  const note = document.createElement('small');
  note.textContent = 'الأثاث: Sheen Chair (CC0) و Glam Velvet Sofa © Wayfair, Eric Chadwick (CC BY 4.0).';
  document.querySelector('#sessionInfo .info-content')?.append(note);
}
const wait = setInterval(() => {
  if (!window.__clinicReady || !window.__visitorChairs) return;
  clearInterval(wait);
  furnish().catch(error => console.error('Furniture models could not be loaded:', error));
}, 300);
