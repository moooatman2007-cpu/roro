import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { Billboard, Environment, Lightformer, MeshReflectorMaterial } from "@react-three/drei";
import { ANCHORS, CHAPTERS } from "../chapters";
import { chapterId, flightSeconds, useStory, type Quality } from "../store";
import { responsiveDreamFrame } from "./framing";
import { C, damp, easeInOut, fx, glowTexture, petalGeometry, rng, roseGeometry, useDispose, useSceneFrame } from "./lib";

const COUNTS: Record<Quality, { stars: number; galaxy: number; dust: number; petals: number }> = {
  low: { stars: 600, galaxy: 1800, dust: 140, petals: 45 },
  mid: { stars: 1100, galaxy: 3500, dust: 260, petals: 80 },
  high: { stars: 1800, galaxy: 6000, dust: 420, petals: 130 },
};

/* ---------------- camera ---------------- */

function CameraRig({ focus }: { focus: THREE.Vector3 }) {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const tw = useRef({
    chapter: -1,
    aspect: 0,
    t: 1,
    dur: 3.2,
    from: new THREE.Vector3(),
    to: new THREE.Vector3(),
    fromLook: new THREE.Vector3(),
    toLook: new THREE.Vector3(),
    look: new THREE.Vector3(),
    pos: new THREE.Vector3(),
    px: 0,
    py: 0,
    side: 1,
  });
  const persp = camera as THREE.PerspectiveCamera;

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const { chapter, reduced } = useStory.getState();
    const w = tw.current;
    const aspect = size.width / Math.max(1, size.height);
    const frame = chapter === 0 ? responsiveDreamFrame(aspect) : null;
    const fit = frame?.fit ?? Math.max(1, 0.62 / aspect);
    const chapterChanged = chapter !== w.chapter;
    const aspectChanged = w.aspect > 0 && Math.abs(aspect - w.aspect) > 0.025;

    // Reframe smoothly both when changing chapters and when a phone rotates or resizes.
    if (chapterChanged || aspectChanged) {
      const a = ANCHORS[chapterId(chapter)];
      const firstFrame = w.chapter === -1;
      w.from.copy(firstFrame ? w.to : camera.position);
      w.fromLook.copy(w.look);
      w.to.set(a.hero[0] + a.camOffset[0], a.hero[1] + a.camOffset[1], a.hero[2] + a.camOffset[2] * fit);
      w.toLook.set(
        a.hero[0] + a.lookOffset[0],
        a.hero[1] + a.lookOffset[1] + (chapter === 0 ? (frame?.lookY ?? 0) : 0),
        a.hero[2] + a.lookOffset[2],
      );
      if (firstFrame) {
        w.from.copy(w.to).add(new THREE.Vector3(0, 1.5, 6));
        w.fromLook.copy(w.toLook).add(new THREE.Vector3(0, 2, 0));
      }
      w.t = 0;
      w.dur = firstFrame
        ? (reduced ? 1 : 4.5)
        : chapterChanged
          ? flightSeconds(chapter, reduced)
          : reduced ? 0.35 : 0.9;
      w.side = Math.sign(w.to.x - w.from.x) || 1;
      w.chapter = chapter;
      w.aspect = aspect;
      focus.set(a.hero[0], a.hero[1], a.hero[2]);
    }

    w.t = Math.min(1, w.t + dt / w.dur);
    const k = easeInOut(w.t);
    const travel = w.from.distanceTo(w.to);
    w.pos.lerpVectors(w.from, w.to, k);
    w.pos.y += Math.sin(Math.PI * k) * Math.min(3, travel * 0.12);
    w.look.lerpVectors(w.fromLook, w.toLook, k);

    // Idle breathing + soft parallax from the finger / mouse.
    const time = state.clock.elapsedTime;
    const idle = reduced ? 0 : 1;
    w.px = damp(w.px, state.pointer.x, 2, dt);
    w.py = damp(w.py, state.pointer.y, 2, dt);
    camera.position.set(
      w.pos.x + (Math.sin(time * 0.23) * 0.14 + w.px * 0.3) * idle,
      w.pos.y + (Math.sin(time * 0.31) * 0.09 + w.py * 0.15) * idle,
      w.pos.z,
    );
    camera.lookAt(w.look);
    // Cinematic flight: the lens widens a touch and the camera banks into the turn mid-way.
    const mid = Math.sin(Math.PI * k) * (reduced ? 0 : 1);
    camera.rotateZ(-w.side * mid * 0.045);
    const fov = 50 + mid * 5;
    if (Math.abs(persp.fov - fov) > 0.01) {
      persp.fov = fov;
      persp.updateProjectionMatrix();
    }
  });
  return null;
}

/** How bright the sky is: in the final chapter it starts dark and quiet, and brightens as the heart forms. */
const sky = { level: 1 };
function SkyLevel() {
  useFrame((_, d) => {
    const final = useStory.getState().chapter === 5;
    const target = final ? 0.14 + fx.cosmic * 0.18 : 1;
    sky.level = damp(sky.level, target, final ? 0.8 : 1.5, Math.min(d, 0.05));
  });
  return null;
}

/* ---------------- sky ---------------- */

const starVert = /* glsl */ `
  attribute float aSize; attribute float aSeed; attribute vec3 aColor;
  uniform float uTime; uniform float uPR;
  varying float vTw; varying vec3 vColor;
  void main(){
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    vTw = 0.55 + 0.45 * sin(uTime * (0.5 + aSeed * 2.0) + aSeed * 60.0);
    vColor = aColor;
    gl_PointSize = aSize * uPR * (0.75 + 0.35 * vTw);
  }`;
const starFrag = /* glsl */ `
  uniform float uLevel;
  varying float vTw; varying vec3 vColor;
  void main(){
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d); a *= a;
    gl_FragColor = vec4(vColor, a * vTw * uLevel);
  }`;

function Stars({ count }: { count: number }) {
  const mat = useRef<THREE.ShaderMaterial>(null);
  const gl = useThree((s) => s.gl);
  const geo = useMemo(() => {
    const r = rng(11);
    const pos = new Float32Array(count * 3);
    const size = new Float32Array(count);
    const seed = new Float32Array(count);
    const col = new Float32Array(count * 3);
    const palette = [new THREE.Color(C.warmWhite), new THREE.Color(C.champagne), new THREE.Color(C.softPink)];
    for (let i = 0; i < count; i++) {
      const u = r() * 2 - 1;
      const th = r() * Math.PI * 2;
      const rad = 140 + r() * 80;
      const s = Math.sqrt(1 - u * u);
      pos[i * 3] = Math.cos(th) * s * rad;
      pos[i * 3 + 1] = Math.abs(u) * rad * 0.8 + 4;
      pos[i * 3 + 2] = Math.sin(th) * s * rad - 40;
      size[i] = 1 + r() * r() * 3.2;
      seed[i] = r();
      const c = palette[Math.floor(r() * 3)]!;
      col.set([c.r, c.g, c.b], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    g.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
    return g;
  }, [count]);
  useDispose(geo);
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uLevel: { value: 1 }, uPR: { value: Math.min(gl.getPixelRatio(), 2) } }), [gl]);
  useFrame((s) => {
    if (!mat.current) return;
    mat.current.uniforms["uTime"]!.value = s.clock.elapsedTime;
    mat.current.uniforms["uLevel"]!.value = 0.5 + sky.level * 0.5;
  });
  return (
    <points geometry={geo} frustumCulled={false}>
      <shaderMaterial
        ref={mat}
        vertexShader={starVert}
        fragmentShader={starFrag}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

function Galaxy({ count }: { count: number }) {
  const ref = useRef<THREE.Points>(null);
  const gl = useThree((s) => s.gl);
  const geo = useMemo(() => {
    const r = rng(23);
    const R = 70;
    const pos = new Float32Array(count * 3);
    const size = new Float32Array(count);
    const seed = new Float32Array(count);
    const col = new Float32Array(count * 3);
    const inner = new THREE.Color("#fff1d6");
    const mid = new THREE.Color(C.rose);
    const outer = new THREE.Color("#7a3b9a");
    const c = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const rad = Math.pow(r(), 1.6) * R;
      const branch = ((i % 3) / 3) * Math.PI * 2;
      const spin = rad * 0.09;
      const rand = () => Math.pow(r(), 3) * (r() < 0.5 ? 1 : -1) * 0.35 * (rad + 4);
      pos[i * 3] = Math.cos(branch + spin) * rad + rand();
      pos[i * 3 + 1] = rand() * 0.35;
      pos[i * 3 + 2] = Math.sin(branch + spin) * rad + rand();
      const k = rad / R;
      c.copy(inner).lerp(mid, Math.min(1, k * 2)).lerp(outer, Math.max(0, k * 1.6 - 0.6));
      col.set([c.r, c.g, c.b], i * 3);
      size[i] = 1 + r() * 2.2 * (1 - k * 0.6);
      seed[i] = r();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    g.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
    return g;
  }, [count]);
  useDispose(geo);
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uLevel: { value: 1 }, uPR: { value: Math.min(gl.getPixelRatio(), 2) } }), [gl]);
  useFrame((s, d) => {
    if (!ref.current) return;
    ref.current.rotation.y += Math.min(d, 0.05) * 0.012;
    const u = (ref.current.material as THREE.ShaderMaterial).uniforms;
    u["uTime"]!.value = s.clock.elapsedTime;
    u["uLevel"]!.value = sky.level;
  });
  return (
    <group position={[-30, 70, -260]} rotation={[1.05, 0, 0.35]}>
      <points ref={ref} geometry={geo} frustumCulled={false}>
        <shaderMaterial
          vertexShader={starVert}
          fragmentShader={starFrag}
          uniforms={uniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
}

function Nebula() {
  const tex = glowTexture();
  const mats = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const clouds: { p: [number, number, number]; s: number; c: string; o: number }[] = [
    { p: [-60, 50, -220], s: 160, c: "#5a1f6b", o: 0.22 },
    { p: [70, 30, -200], s: 140, c: "#6b1d3a", o: 0.2 },
    { p: [-30, 70, -260], s: 90, c: "#f2a7bd", o: 0.12 },
    { p: [20, 15, -160], s: 120, c: "#2c1450", o: 0.25 },
  ];
  useFrame(() => {
    mats.current.forEach((m, i) => {
      if (m) m.opacity = clouds[i]!.o * sky.level;
    });
  });
  return (
    <>
      {clouds.map((n, i) => (
        <Billboard key={i} position={n.p}>
          <mesh scale={n.s}>
            <planeGeometry />
            <meshBasicMaterial
              ref={(m) => {
                mats.current[i] = m;
              }}
              map={tex}
              color={n.c}
              transparent
              opacity={n.o}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
              fog={false}
            />
          </mesh>
        </Billboard>
      ))}
    </>
  );
}

/* ---------------- air: dust + petals that follow the camera ---------------- */

const dustVert = /* glsl */ `
  attribute float aSeed;
  uniform float uTime; uniform vec3 uCam; uniform float uPR; uniform float uLevel; uniform float uSize;
  varying float vA;
  void main(){
    vec3 box = vec3(16.0, 9.0, 16.0);
    vec3 p = position + vec3(sin(uTime*0.2 + aSeed*20.0)*0.6, uTime*0.12*(0.3+aSeed), cos(uTime*0.17 + aSeed*30.0)*0.6);
    p = mod(p - uCam + box*0.5, box) - box*0.5 + uCam;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    vA = (0.35 + 0.65 * (0.5 + 0.5*sin(uTime*1.5 + aSeed*40.0))) * smoothstep(0.5, 2.5, -mv.z) * uLevel;
    gl_PointSize = (6.0 + aSeed*10.0) * uPR * uSize / -mv.z;
  }`;
const dustFrag = /* glsl */ `
  varying float vA;
  void main(){
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(1.0, 0.86, 0.66, a * a * vA * 0.9);
  }`;

function Dust({ count }: { count: number }) {
  const mat = useRef<THREE.ShaderMaterial>(null);
  const gl = useThree((s) => s.gl);
  const geo = useMemo(() => {
    const r = rng(5);
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos.set([r() * 16 - 8, r() * 9, r() * 16 - 8], i * 3);
      seed[i] = r();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    return g;
  }, [count]);
  const uniforms = useMemo(
    () => ({ uTime: { value: 0 }, uCam: { value: new THREE.Vector3() }, uLevel: { value: 1 }, uSize: { value: 1 }, uPR: { value: Math.min(gl.getPixelRatio(), 2) * 60 } }),
    [gl],
  );
  useDispose(geo);
  useFrame((s) => {
    if (!mat.current) return;
    const size = mat.current.uniforms["uSize"];
    if (size) size.value = useStory.getState().chapter === 0 ? 0.1 : 1;
    mat.current.uniforms["uTime"]!.value = s.clock.elapsedTime;
    mat.current.uniforms["uLevel"]!.value = useStory.getState().chapter === 5 ? 0 : Math.max(0, (sky.level - 0.2) / 0.8);
    (mat.current.uniforms["uCam"]!.value as THREE.Vector3).copy(s.camera.position).setY(4);
  });
  return (
    <points geometry={geo} frustumCulled={false}>
      <shaderMaterial
        ref={mat}
        vertexShader={dustVert}
        fragmentShader={dustFrag}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

function Petals({ count }: { count: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => petalGeometry(0.13, 0.15, 0.04, 0.03, 3), []);
  const data = useMemo(() => {
    const r = rng(17);
    return Array.from({ length: count }, () => ({
      x: r() * 14 - 7,
      y: r() * 8,
      z: r() * 14 - 7,
      fall: 0.25 + r() * 0.35,
      sway: r() * Math.PI * 2,
      rx: r() * 2 - 1,
      ry: r() * 2 - 1,
      s: 0.7 + r() * 0.8,
    }));
  }, [count]);
  const o = useMemo(() => new THREE.Object3D(), []);
  useDispose(geo);
  useFrame((st) => {
    const m = ref.current;
    if (!m) return;
    // the final chapter stays calm: no falling petals
    m.visible = useStory.getState().chapter !== 5 && sky.level > 0.6;
    if (!m.visible) return;
    const t = st.clock.elapsedTime;
    const cam = st.camera.position;
    const wrap = (v: number, size: number) => ((((v % size) + size) % size) - size / 2);
    data.forEach((p, i) => {
      const dream = useStory.getState().chapter === 0;
      const y = ((p.y - t * p.fall) % 8 + 8) % 8;
      o.position.set(
        cam.x + wrap(p.x + Math.sin(t * 0.4 + p.sway) * 0.8 - cam.x, 14),
        y + 0.1,
        cam.z + wrap(p.z + Math.cos(t * 0.3 + p.sway) * 0.6 - cam.z, 14),
      );
      o.rotation.set(t * p.rx + p.sway, t * p.ry, Math.sin(t + p.sway) * 0.8);
      o.scale.setScalar(dream ? (i < 8 ? p.s * 0.45 : 0) : p.s);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[geo, undefined, count]} frustumCulled={false}>
      <meshStandardMaterial
        color={C.rose}
        emissive={C.burgundy}
        emissiveIntensity={0.35}
        roughness={0.6}
        side={THREE.DoubleSide}
      />
    </instancedMesh>
  );
}

/* ---------------- ground, light pools, beams, roses ---------------- */

const beamVert = /* glsl */ `
  varying vec2 vUv; varying vec3 vN; varying vec3 vV;
  void main(){
    vUv = uv;
    vN = normalize(normalMatrix * normal);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vV = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }`;
const beamFrag = /* glsl */ `
  uniform vec3 uColor; uniform float uOpacity; uniform float uUp;
  varying vec2 vUv; varying vec3 vN; varying vec3 vV;
  void main(){
    float edge = pow(abs(dot(vN, vV)), 2.2);
    float along = mix(vUv.y, 1.0 - vUv.y, uUp);
    float fall = pow(along, 1.8);
    gl_FragColor = vec4(uColor, edge * fall * uOpacity);
  }`;

/** Fake volumetric light: a soft additive cone. */
export function Beam({
  position,
  height = 7,
  top = 0.15,
  bottom = 2,
  color = C.champagne,
  opacity = 0.35,
  up = false,
  opacityRef,
}: {
  position: [number, number, number];
  height?: number;
  top?: number;
  bottom?: number;
  color?: string;
  opacity?: number;
  up?: boolean;
  opacityRef?: { current: number };
}) {
  const mat = useRef<THREE.ShaderMaterial>(null);
  const uniforms = useMemo(
    () => ({ uColor: { value: new THREE.Color(color) }, uOpacity: { value: opacity }, uUp: { value: up ? 1 : 0 } }),
    [color, opacity, up],
  );
  useFrame(() => {
    if (opacityRef && mat.current) mat.current.uniforms["uOpacity"]!.value = opacityRef.current;
  });
  return (
    <mesh position={position} renderOrder={5}>
      <cylinderGeometry args={[top, bottom, height, 40, 1, true]} />
      <shaderMaterial
        ref={mat}
        vertexShader={beamVert}
        fragmentShader={beamFrag}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        side={THREE.DoubleSide}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  );
}

export function RoseCluster({ items, scene }: { items: { p: [number, number, number]; s: number; r: number }[]; scene: number }) {
  const heads = useRef<THREE.InstancedMesh>(null);
  const leaves = useRef<THREE.InstancedMesh>(null);
  const { head, leaves: leafGeo } = useMemo(() => roseGeometry(), []);
  const o = useMemo(() => new THREE.Object3D(), []);
  useSceneFrame(scene, (st) => {
    if (!heads.current || !leaves.current) return;
    const t = st.clock.elapsedTime;
    items.forEach((it, i) => {
      o.position.set(...it.p);
      o.rotation.set(Math.sin(t * 0.6 + i) * 0.04, it.r, Math.cos(t * 0.5 + i) * 0.04);
      o.scale.setScalar(it.s);
      o.updateMatrix();
      heads.current!.setMatrixAt(i, o.matrix);
      leaves.current!.setMatrixAt(i, o.matrix);
    });
    heads.current.instanceMatrix.needsUpdate = true;
    leaves.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <group>
      <instancedMesh ref={heads} args={[head, undefined, items.length]} castShadow>
        <meshPhysicalMaterial
          color="#b02a55"
          roughness={0.55}
          sheen={1}
          sheenColor="#ffc2d2"
          sheenRoughness={0.4}
          emissive="#3a0716"
          emissiveIntensity={0.5}
          side={THREE.DoubleSide}
        />
      </instancedMesh>
      <instancedMesh ref={leaves} args={[leafGeo, undefined, items.length]}>
        <meshStandardMaterial color="#21402e" roughness={0.6} side={THREE.DoubleSide} />
      </instancedMesh>
    </group>
  );
}

function Floor({ quality }: { quality: Quality }) {
  const glow = glowTexture();
  const final = useStory((s) => s.chapter === 5);
  const dream = useStory((s) => s.chapter === 0);
  return (
    <group visible={!final && !dream}>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, -40]} receiveShadow>
        <planeGeometry args={[260, 260]} />
        {quality === "high" ? (
          <MeshReflectorMaterial
            resolution={512}
            blur={[300, 90]}
            mixBlur={1}
            mixStrength={1.6}
            mirror={0.6}
            roughness={0.85}
            depthScale={1}
            minDepthThreshold={0.4}
            maxDepthThreshold={1.4}
            color="#0d060c"
            metalness={0.6}
          />
        ) : (
          <meshStandardMaterial color="#08030a" roughness={0.45} metalness={0.35} envMapIntensity={0.35} />
        )}
      </mesh>
      {CHAPTERS.slice(0, 5).map((id) => {
        const h = ANCHORS[id].hero;
        return (
          <mesh key={id} rotation-x={-Math.PI / 2} position={[h[0], 0.012, h[2]]} scale={9}>
            <planeGeometry />
            <meshBasicMaterial
              map={glow}
              color="#c25b7d"
              transparent
              opacity={0.22}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        );
      })}
    </group>
  );
}

/** One shadow-casting key light that glides to the current chapter. */
function KeyLight({ quality }: { quality: Quality }) {
  const light = useRef<THREE.SpotLight>(null);
  const target = useMemo(() => new THREE.Object3D(), []);
  useFrame((_, d) => {
    const dt = Math.min(d, 0.05);
    const h = ANCHORS[chapterId(useStory.getState().chapter)].hero;
    const l = light.current;
    if (!l) return;
    l.position.set(damp(l.position.x, h[0] + 2.5, 1.5, dt), h[1] + 7, damp(l.position.z, h[2] + 3.5, 1.5, dt));
    target.position.set(damp(target.position.x, h[0], 1.5, dt), h[1] - 0.5, damp(target.position.z, h[2], 1.5, dt));
    target.updateMatrixWorld();
  });
  return (
    <>
      <primitive object={target} />
      <spotLight
        ref={light}
        target={target}
        position={[2.5, 9, 3.5]}
        angle={0.55}
        penumbra={0.9}
        intensity={90}
        distance={30}
        decay={1.6}
        color="#ffe3cf"
        castShadow={quality !== "low"}
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
      />
    </>
  );
}

export function World({ quality, focus }: { quality: Quality; focus: THREE.Vector3 }) {
  const n = COUNTS[quality];

  return (
    <>
      <CameraRig focus={focus} />
      <SkyLevel />
      <hemisphereLight args={["#6b4a7a", "#2a0b16", 0.65]} />
      <ambientLight intensity={0.18} />
      <directionalLight position={[-6, 5, -8]} intensity={1.2} color={C.rose} />
      <KeyLight quality={quality} />
      <Environment resolution={128} frames={1}>
        <Lightformer form="ring" intensity={3} color={C.rose} position={[0, 4, -6]} scale={6} />
        <Lightformer intensity={2.2} color={C.champagne} position={[5, 3, 4]} rotation-y={-Math.PI / 3} scale={[8, 3, 1]} />
        <Lightformer intensity={1.4} color="#ffffff" position={[0, 8, 0]} rotation-x={Math.PI / 2} scale={[10, 10, 1]} />
        <Lightformer intensity={1.6} color="#7b3fa0" position={[-6, 1, 2]} rotation-y={Math.PI / 2} scale={[14, 2, 1]} />
      </Environment>

      <Stars count={n.stars} />
      <Galaxy count={n.galaxy} />
      <Nebula />
      <Dust count={n.dust} />
      <Petals count={n.petals} />
      <Floor quality={quality} />

      {(["envelope", "photo", "cake"] as const).map((id) => {
        const h = ANCHORS[id].hero;
        return <Beam key={id} position={[h[0], 3.5, h[2]]} opacity={0.32} />;
      })}
    </>
  );
}
