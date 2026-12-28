// Dr. Roro's eyes: blinking and short glances, done by swapping pre-painted head textures.
import * as T from 'three';

const loader = new T.TextureLoader();
const load = name => loader.loadAsync(new URL(`../assets/${name}.jpg`, import.meta.url).href);
const between = (low, high) => low + Math.random() * (high - low);

async function animate(material) {
  const original = material.map;
  // 'open' looks straight at the player; the texture built into the model looks slightly aside.
  const [open, left, right, closed] = await Promise.all(['head_look_center', 'head_look_left', 'head_look_right', 'head_blink'].map(load));
  for (const texture of [open, left, right, closed]) {
    Object.assign(texture, { flipY: original.flipY, colorSpace: original.colorSpace, wrapS: original.wrapS, wrapT: original.wrapT, anisotropy: original.anisotropy });
  }
  let gaze = open, gazeUntil = 0, nextGlance = 3000, nextBlink = 1500, blinkUntil = 0, heard = null;
  const frame = now => {
    if (now > nextBlink) { blinkUntil = now + 130; nextBlink = now + between(2200, 5200); }
    const talk = window.__speaking;
    if (talk && now < talk.until && talk !== heard) {
      // Turn her eyes to whoever has just started speaking (child on the left, parent on the right).
      heard = talk; gaze = talk.who === 'child' ? left : right; gazeUntil = now + 1400;
    } else if (now > nextGlance) {
      gaze = Math.random() < 0.5 ? left : right; gazeUntil = now + between(350, 700); nextGlance = now + between(8000, 14000);
    }
    const next = now < blinkUntil ? closed : now < gazeUntil ? gaze : open;
    if (material.map !== next) material.map = next;
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

const wait = setInterval(() => {
  let material = null;
  window.__clinicScene?.traverse(o => { if (o.isMesh && o.material?.name === 'roro_v6_head') material = o.material; });
  if (!material?.map) return;
  clearInterval(wait);
  animate(material).catch(error => console.error('Eye textures could not be loaded:', error));
}, 400);
