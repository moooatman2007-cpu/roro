// Realism layer: procedural surface textures, a studio-style reflection environment,
// a sun whose shadows follow the room in view, and desktop ambient occlusion.
import * as T from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

// Small seeded value noise. It wraps every `size` pixels so repeated textures show no seams.
function noise(seed, size) {
  const hash = (x, y) => {
    const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
    return n - Math.floor(n);
  };
  const smooth = v => v * v * (3 - 2 * v);
  return (px, py, scaleX, scaleY) => {
    const cellsX = Math.round(size / scaleX), cellsY = Math.round(size / scaleY);
    const x = px / size * cellsX, y = py / size * cellsY;
    const xi = Math.floor(x), yi = Math.floor(y), u = smooth(x - xi), v = smooth(y - yi);
    const at = (i, j) => hash(((i % cellsX) + cellsX) % cellsX, ((j % cellsY) + cellsY) % cellsY);
    return T.MathUtils.lerp(
      T.MathUtils.lerp(at(xi, yi), at(xi + 1, yi), u),
      T.MathUtils.lerp(at(xi, yi + 1), at(xi + 1, yi + 1), u), v);
  };
}

export function surfaceTexture(kind, renderer, seed = 1) {
  const size = 512, canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const g = canvas.getContext('2d'), image = g.createImageData(size, size), n = noise(seed, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let rgb;
    if (kind === 'wood') {
      // Long grain: noise stretched along x, bent by a slow wave, with fine pores.
      const bend = n(x, y, 128, 85) * 26;
      const ring = Math.sin((y + bend) * (Math.PI * 26 / size) + n(x, y, 256, 32) * 5);
      const fibre = n(x, y + bend, 32, 2);
      const pore = n(x, y, 4, 1) > 0.78 ? -13 : 0;
      const tone = ring * 9 + (fibre - 0.5) * 34 + pore + (n(x, y, 128, 128) - 0.5) * 22;
      rgb = [198 + tone, 169 + tone * 0.92, 135 + tone * 0.8];
    } else if (kind === 'fabric') {
      const weave = ((x >> 2) + (y >> 2)) % 2 ? 9 : -9;
      const tone = weave + (n(x, y, 2, 2) - 0.5) * 36 + (n(x, y, 64, 64) - 0.5) * 12;
      rgb = [198 + tone, 196 + tone, 195 + tone];
    } else {
      const tone = (n(x, y, 128, 128) - 0.5) * 10 + (n(x, y, 32, 32) - 0.5) * 5 + (n(x, y, 2, 2) - 0.5) * 9;
      rgb = [237 + tone, 231 + tone, 220 + tone];
    }
    image.data.set([rgb[0], rgb[1], rgb[2], 255], (y * size + x) * 4);
  }
  g.putImageData(image, 0, 0);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return texture;
}

// A room with bright windows and ceiling panels, baked once for soft, directional reflections.
export function studioEnvironment(renderer) {
  const env = new T.Scene();
  const panel = (color, strength, w, h, x, y, z) => {
    const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(strength), side: T.DoubleSide }));
    mesh.position.set(x, y, z);
    mesh.lookAt(0, 0, 0);
    env.add(mesh);
  };
  env.add(new T.Mesh(new T.BoxGeometry(12, 8, 12), new T.MeshBasicMaterial({ color: '#8d857a', side: T.BackSide })));
  panel('#dbe8ff', 4.5, 4, 3, -5.5, 1, 1);
  panel('#fff1dc', 3, 3, 2, 3, 3.6, 2);
  panel('#fff1dc', 2, 3, 2, -2, 3.6, -3);
  panel('#ffe2c2', 1.2, 5, 2, 5.5, 0, -1);
  panel('#6b543f', 1, 11, 11, 0, -3.8, 0);
  const pmrem = new T.PMREMGenerator(renderer);
  const texture = pmrem.fromScene(env, 0.04).texture;
  pmrem.dispose();
  return texture;
}

export function createPipeline(renderer, scene, camera, sun, { lowPower }) {
  // The building is much wider than one shadow map, so the sun moves with the room being viewed.
  scene.add(sun.target);
  // Redrawing every shadow caster costs as much as drawing the scene again, and people here
  // move slowly, so the shadow map is refreshed every third frame (and at once on a room change).
  renderer.shadowMap.autoUpdate = false;
  let shadowFrame = 0, shadowView = '';
  const offset = new T.Vector3(-2.6, 7.5, 3.4), streetOffset = new T.Vector3(-11, 17, 15);
  let street = false;
  const followRoom = () => {
    // Outside, one shadow map has to cover the whole facade and pavement.
    if (Boolean(window.__exterior) !== street) {
      street = !street;
      const reach = street ? 24 : 7;
      Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, far: street ? 70 : 500 });
      sun.shadow.camera.updateProjectionMatrix();
    }
    if (street) {
      sun.target.position.set(-2, 2, 6);
      sun.position.copy(sun.target.position).add(streetOffset);
      return;
    }
    const x = T.MathUtils.clamp(Math.round(camera.position.x / 9.2), -1, 2) * 9.2;
    sun.target.position.set(x, 0, 0);
    sun.position.copy(sun.target.position).add(offset);
  };

  const forced = new URLSearchParams(location.search).get('ao');
  let composer = null, occlusion = null;
  if (forced !== '0' && (!lowPower || forced === '1')) {
    try {
      const target = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, samples: 4 });
      composer = new EffectComposer(renderer, target);
      composer.addPass(new RenderPass(scene, camera));
      occlusion = new GTAOPass(scene, camera, 1, 1);
      occlusion.updateGtaoMaterial({ radius: 0.32, distanceExponent: 1.4, thickness: 0.6, scale: 1.25, samples: 16 });
      occlusion.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, rings: 2, samples: 16 });
      occlusion.blendIntensity = 0.95;
      composer.addPass(occlusion);
      composer.addPass(new OutputPass());
    } catch (error) {
      console.warn('Ambient occlusion unavailable:', error);
      composer = null;
    }
  }

  const size = new T.Vector2(), applied = new T.Vector2();
  let last = 0, slow = 0, measured = 0;
  return {
    render() {
      followRoom();
      const view = `${street}:${sun.target.position.x}`;
      if (shadowFrame++ % 3 === 0 || view !== shadowView) renderer.shadowMap.needsUpdate = true;
      shadowView = view;
      if (!composer) { renderer.render(scene, camera); return; }
      renderer.getSize(size);
      if (!size.equals(applied)) {
        applied.copy(size);
        composer.setPixelRatio(renderer.getPixelRatio());
        composer.setSize(size.x, size.y);
        // Occlusion is soft shading, so half resolution looks the same for a quarter of the pixels.
        const half = renderer.getPixelRatio() / 2;
        occlusion.setSize(Math.ceil(size.x * half), Math.ceil(size.y * half));
      }
      composer.render();
      // Drop the extra passes for good if the device cannot keep up (ignores tab switches).
      const now = performance.now(), frame = now - last;
      last = now;
      if (forced === '1' || measured >= 240 || frame > 1000) return;
      measured++;
      if (frame > 24) slow++;
      if (measured >= 60 && slow > measured * 0.6) composer = null;
    },
  };
}
