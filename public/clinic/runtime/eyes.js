// Dr. Roro's eyes: preserve the original open-eye texture and use only a brief, full blink.
// The separate glance atlases also remap the whole face and can make one eyelid look half-closed.
import * as T from 'three';

const loader = new T.TextureLoader();
const load = name => loader.loadAsync(new URL(`../assets/${name}.jpg`, import.meta.url).href);
const between = (low, high) => low + Math.random() * (high - low);

async function animate(material) {
  const open = material.map;
  const closed = await load('head_blink');
  Object.assign(closed, {
    flipY: open.flipY,
    colorSpace: open.colorSpace,
    wrapS: open.wrapS,
    wrapT: open.wrapT,
    anisotropy: open.anisotropy
  });

  // Start fully open; the first blink is delayed so the opening view is stable.
  let nextBlink = between(4200, 6200);
  let blinkUntil = 0;
  const frame = now => {
    if (now > nextBlink) {
      blinkUntil = now + 90;
      nextBlink = now + between(4200, 6500);
    }
    const next = now < blinkUntil ? closed : open;
    if (material.map !== next) material.map = next;
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

const wait = setInterval(() => {
  let material = null;
  window.__clinicScene?.traverse(o => {
    if (o.isMesh && o.material?.name === 'roro_v6_head') material = o.material;
  });
  if (!material?.map) return;
  clearInterval(wait);
  animate(material).catch(error => console.error('Eye texture could not be loaded:', error));
}, 400);
