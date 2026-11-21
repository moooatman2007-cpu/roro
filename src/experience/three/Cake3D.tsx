import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Billboard } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { ANCHORS } from "../chapters";
import { useStory, wake, type Quality } from "../store";
import { RoseCluster } from "./World";
import { C, damp, glowTexture, rng, stripeTexture, useDispose, useSceneFrame } from "./lib";
import { useDragSpin } from "./useDragSpin";

const HERO = ANCHORS.cake.hero;
const T1 = { r: 1.25, h: 0.78 };
const T2 = { r: 0.86, h: 0.62 };
const PLATE = 0.07;
const TOP = PLATE + T1.h + T2.h;
const CANDLES: [number, number][] = [
  [0, 0.36],
  [-0.33, -0.18],
  [0.33, -0.18],
];

const flameVert = /* glsl */ `
  varying vec2 vUv;
  void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const flameFrag = /* glsl */ `
  uniform float uTime; uniform float uLevel; uniform float uSeed;
  varying vec2 vUv;
  void main(){
    vec2 p = vUv - vec2(0.5, 0.18);
    float flick = sin(uTime * 13.0 + uSeed * 7.0) * 0.04 + sin(uTime * 23.0 + uSeed) * 0.02;
    p.x += flick * p.y * 2.0;
    float w = mix(0.2, 0.02, clamp(p.y / 0.78, 0.0, 1.0));
    float body = smoothstep(w, w * 0.2, abs(p.x)) * smoothstep(-0.12, 0.02, p.y) * smoothstep(0.8, 0.3, p.y);
    float core = smoothstep(0.08, 0.0, length(p * vec2(1.6, 0.9) - vec2(0.0, 0.05)));
    vec3 col = mix(vec3(1.6, 0.55, 0.18), vec3(2.0, 1.6, 0.9), clamp(core + (1.0 - p.y) * 0.4, 0.0, 1.0));
    float a = clamp(body + core, 0.0, 1.0) * uLevel;
    gl_FragColor = vec4(col, a);
  }`;

const smokeVert = /* glsl */ `
  attribute float aCandle; attribute float aSeed;
  uniform float uTime; uniform vec3 uOut; uniform float uPR;
  varying float vA;
  void main(){
    float outAt = aCandle < 0.5 ? uOut.x : (aCandle < 1.5 ? uOut.y : uOut.z);
    float age = uTime - outAt - aSeed * 1.2;
    float alive = step(0.0, outAt) * step(0.0, age) * step(age, 3.2);
    vec3 p = position + vec3(sin(age * 2.2 + aSeed * 9.0) * 0.06 * age, age * 0.42, cos(age * 1.7 + aSeed * 5.0) * 0.05 * age);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    vA = alive * (1.0 - age / 3.2) * 0.32;
    gl_PointSize = (18.0 + age * 40.0) * uPR * alive / -mv.z;
  }`;
const smokeFrag = /* glsl */ `
  varying float vA;
  void main(){
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d) * vA;
    gl_FragColor = vec4(0.85, 0.8, 0.82, a);
  }`;

function Candle({ x, z, i, level }: { x: number; z: number; i: number; level: { current: number[] } }) {
  const mat = useRef<THREE.ShaderMaterial>(null);
  const glow = useRef<THREE.Mesh>(null);
  const stripes = stripeTexture();
  const glowTex = glowTexture();
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uLevel: { value: 1 }, uSeed: { value: i * 3.1 } }), [i]);
  useSceneFrame(4, (st) => {
    const l = level.current[i] ?? 0;
    if (mat.current) {
      mat.current.uniforms["uTime"]!.value = st.clock.elapsedTime;
      mat.current.uniforms["uLevel"]!.value = l;
    }
    if (glow.current) {
      glow.current.scale.setScalar(0.8 * l + 0.0001);
      (glow.current.material as THREE.MeshBasicMaterial).opacity = 0.8 * l;
    }
  });
  return (
    <group position={[x, TOP, z]}>
      <mesh position={[0, 0.25, 0]} castShadow>
        <cylinderGeometry args={[0.045, 0.045, 0.5, 16]} />
        <meshStandardMaterial map={stripes} roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.53, 0]}>
        <cylinderGeometry args={[0.006, 0.006, 0.06, 6]} />
        <meshBasicMaterial color="#2a1a14" />
      </mesh>
      <Billboard position={[0, 0.66, 0]}>
        <mesh scale={[0.26, 0.44, 1]}>
          <planeGeometry />
          <shaderMaterial
            ref={mat}
            vertexShader={flameVert}
            fragmentShader={flameFrag}
            uniforms={uniforms}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </mesh>
        <mesh ref={glow}>
          <planeGeometry />
          <meshBasicMaterial map={glowTex} color={C.flame} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
      </Billboard>
    </group>
  );
}

/** Instanced capsules hanging from a tier's top edge. */
function Drips({ r, y, n, color, seed }: { r: number; y: number; n: number; color: string; seed: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    const m = ref.current;
    if (!m) return;
    const rand = rng(seed);
    const o = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rand() * 0.08;
      const len = 0.6 + rand() * 1.6;
      o.position.set(Math.cos(a) * (r + 0.012), y - 0.06 * len, Math.sin(a) * (r + 0.012));
      o.scale.set(1, len, 1);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  }, [n, r, y, seed]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, n]} castShadow>
      <capsuleGeometry args={[0.045, 0.08, 4, 8]} />
      <meshPhysicalMaterial color={color} roughness={0.3} clearcoat={0.6} sheen={0.5} sheenColor="#ffffff" />
    </instancedMesh>
  );
}

function Pearls({ r, y, n }: { r: number; y: number; n: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    const m = ref.current;
    if (!m) return;
    const o = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      o.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  }, [n, r, y]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, n]}>
      <sphereGeometry args={[0.05, 12, 12]} />
      <meshStandardMaterial color={C.champagne} metalness={0.9} roughness={0.2} />
    </instancedMesh>
  );
}

/** 3D confetti that bursts from the cake every time the candles are blown out. */
function Confetti({ count, trigger }: { count: number; trigger: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const parts = useMemo(
    () => Array.from({ length: count }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), w: new THREE.Vector3(), life: 0 })),
    [count],
  );
  const colors = useMemo(() => [C.champagne, C.rose, C.warmWhite, C.roseGold, "#c14d7a"].map((c) => new THREE.Color(c)), []);
  const o = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    const m = ref.current;
    if (!m || trigger === 0) return;
    const r = rng(trigger * 97);
    parts.forEach((p, i) => {
      p.p.set(HERO[0] + (r() - 0.5) * 0.6, HERO[1] + TOP + 0.6, HERO[2] + (r() - 0.5) * 0.6);
      const a = r() * Math.PI * 2;
      const out = 1 + r() * 3.2;
      p.v.set(Math.cos(a) * out, 3.5 + r() * 4, Math.sin(a) * out);
      p.w.set(r() * 10 - 5, r() * 10 - 5, r() * 10 - 5);
      p.life = 4 + r() * 2;
      m.setColorAt(i, colors[i % colors.length]!);
    });
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [trigger, parts, colors]);

  useSceneFrame(4, (_, d) => {
    const m = ref.current;
    if (!m) return;
    const dt = Math.min(d, 0.05);
    parts.forEach((p, i) => {
      if (p.life > 0) {
        p.life -= dt;
        p.v.y -= 4.5 * dt;
        p.v.multiplyScalar(Math.exp(-1.4 * dt));
        p.p.addScaledVector(p.v, dt);
        if (p.p.y < 0.02) {
          p.p.y = 0.02;
          p.v.set(0, 0, 0);
        }
        p.r.x += p.w.x * dt;
        p.r.y += p.w.y * dt;
        p.r.z += p.w.z * dt;
      }
      o.position.copy(p.p);
      o.rotation.copy(p.r);
      o.scale.setScalar(p.life > 0 ? Math.min(1, p.life) : 0.0001);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]} frustumCulled={false}>
      <planeGeometry args={[0.07, 0.12]} />
      <meshStandardMaterial side={THREE.DoubleSide} metalness={0.5} roughness={0.4} emissive="#3a1020" />
    </instancedMesh>
  );
}

function Smoke({ count, outTimes }: { count: number; outTimes: { current: THREE.Vector3 } }) {
  const mat = useRef<THREE.ShaderMaterial>(null);
  const gl = useThree((s) => s.gl);
  const geo = useMemo(() => {
    const r = rng(9);
    const total = count * 3;
    const pos = new Float32Array(total * 3);
    const cand = new Float32Array(total);
    const seed = new Float32Array(total);
    for (let i = 0; i < total; i++) {
      const c = i % 3;
      const [x, z] = CANDLES[c]!;
      pos.set([x, TOP + 0.62, z], i * 3);
      cand[i] = c;
      seed[i] = r();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aCandle", new THREE.BufferAttribute(cand, 1));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    return g;
  }, [count]);
  useDispose(geo);
  const uniforms = useMemo(
    () => ({ uTime: { value: 0 }, uOut: { value: new THREE.Vector3(-1, -1, -1) }, uPR: { value: Math.min(gl.getPixelRatio(), 2) * 60 } }),
    [gl],
  );
  useSceneFrame(4, (st) => {
    if (!mat.current) return;
    mat.current.uniforms["uTime"]!.value = st.clock.elapsedTime;
    (mat.current.uniforms["uOut"]!.value as THREE.Vector3).copy(outTimes.current);
  });
  return (
    <points geometry={geo} frustumCulled={false}>
      <shaderMaterial ref={mat} vertexShader={smokeVert} fragmentShader={smokeFrag} uniforms={uniforms} transparent depthWrite={false} />
    </points>
  );
}

export function Cake3D({ quality }: { quality: Quality }) {
  const active = useStory((s) => s.chapter === 4);
  const blownCount = useStory((s) => s.blownCount);
  const { spin, bind } = useDragSpin(active, { mass: 2.2, name: "cake" });
  const group = useRef<THREE.Group>(null);
  const warm = useRef<THREE.PointLight>(null);
  const party = useRef<THREE.PointLight>(null);
  const level = useRef([1, 1, 1]);
  const outTimes = useRef(new THREE.Vector3(-1, -1, -1));
  const toggledAt = useRef(0);
  const lastLit = useRef(true);
  const celebrate = useRef(0);

  const roses = useMemo(() => {
    const items: { p: [number, number, number]; s: number; r: number }[] = [];
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + 0.3;
      items.push({ p: [Math.cos(a) * 1.05, PLATE + T1.h + 0.05, Math.sin(a) * 1.05], s: 0.42, r: a });
    }
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      items.push({ p: [Math.cos(a) * 1.5, PLATE + 0.06, Math.sin(a) * 1.5], s: 0.5, r: a * 2 });
    }
    return items;
  }, []);

  useSceneFrame(4, (st, d) => {
    const dt = Math.min(d, 0.05);
    const t = st.clock.elapsedTime;
    const { candlesLit } = useStory.getState();
    if (candlesLit !== lastLit.current) {
      lastLit.current = candlesLit;
      toggledAt.current = t;
      if (candlesLit) outTimes.current.set(-1, -1, -1);
    }
    // candles go out (or light) one after another
    for (let i = 0; i < 3; i++) {
      const ready = t - toggledAt.current > i * 0.45;
      const target = candlesLit ? 1 : ready ? 0 : 1;
      const before = level.current[i]!;
      level.current[i] = damp(before, target, candlesLit ? 4 : 9, dt);
      if (!candlesLit && before > 0.5 && level.current[i]! <= 0.5) outTimes.current.setComponent(i, t);
    }
    const lit = (level.current[0]! + level.current[1]! + level.current[2]!) / 3;
    if (warm.current) warm.current.intensity = 2 + lit * 10 * (0.92 + Math.sin(t * 17) * 0.08);
    celebrate.current = damp(celebrate.current, candlesLit ? 0 : 1, 1.5, dt);
    if (party.current) {
      party.current.intensity = celebrate.current * (14 + Math.sin(t * 3) * 6);
      party.current.color.setHSL(0.9 + Math.sin(t * 0.8) * 0.08, 0.7, 0.7);
      party.current.position.set(Math.cos(t * 1.2) * 3, 3, Math.sin(t * 1.2) * 3);
    }
    if (group.current) {
      const s = spin.current;
      group.current.rotation.set(s.pitch * 0.4, s.yaw + Math.sin(t * 0.25) * 0.15 * wake(4), s.roll * 0.5);
      group.current.position.y = HERO[1] + s.grab * 0.06;
    }
  });

  return (
    <group>
      <group ref={group} position={HERO}>
        {/* drag area: the whole cake (heavy, so it turns slowly) */}
        <mesh visible={false} position={[0, 1, 0]} {...bind}>
          <cylinderGeometry args={[1.8, 1.8, 2.4, 16]} />
        </mesh>
        <mesh position={[0, PLATE / 2, 0]} receiveShadow castShadow>
          <cylinderGeometry args={[1.75, 1.6, PLATE, 64]} />
          <meshPhysicalMaterial color="#f6ece4" roughness={0.15} clearcoat={1} metalness={0.1} />
        </mesh>
        <mesh position={[0, PLATE + 0.004, 0]} rotation-x={Math.PI / 2}>
          <torusGeometry args={[1.72, 0.02, 8, 96]} />
          <meshStandardMaterial color={C.roseGold} metalness={1} roughness={0.25} />
        </mesh>
        {/* bottom tier: blush cream */}
        <mesh position={[0, PLATE + T1.h / 2, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[T1.r, T1.r, T1.h, 72]} />
          <meshPhysicalMaterial color="#f4c3cf" roughness={0.5} sheen={1} sheenColor="#ffffff" />
        </mesh>
        <mesh position={[0, PLATE + T1.h, 0]}>
          <cylinderGeometry args={[T1.r + 0.02, T1.r + 0.02, 0.05, 72]} />
          <meshPhysicalMaterial color="#6e1a33" roughness={0.25} clearcoat={0.8} />
        </mesh>
        <Drips r={T1.r} y={PLATE + T1.h} n={30} color="#6e1a33" seed={3} />
        <Pearls r={T1.r + 0.02} y={PLATE + 0.06} n={44} />
        {/* top tier: burgundy ganache */}
        <mesh position={[0, PLATE + T1.h + T2.h / 2, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[T2.r, T2.r, T2.h, 64]} />
          <meshPhysicalMaterial color="#5a1229" roughness={0.3} clearcoat={0.9} clearcoatRoughness={0.2} />
        </mesh>
        <mesh position={[0, TOP, 0]}>
          <cylinderGeometry args={[T2.r + 0.02, T2.r + 0.02, 0.05, 64]} />
          <meshPhysicalMaterial color="#fbe3e8" roughness={0.45} sheen={1} sheenColor="#ffffff" />
        </mesh>
        <Drips r={T2.r} y={TOP} n={22} color="#fbe3e8" seed={8} />
        <Pearls r={T2.r + 0.02} y={PLATE + T1.h + 0.07} n={32} />
        <RoseCluster items={roses} scene={4} />
        {CANDLES.map(([x, z], i) => (
          <Candle key={i} x={x} z={z} i={i} level={level} />
        ))}
        <pointLight ref={warm} position={[0, TOP + 0.9, 0]} color="#ffb768" intensity={10} distance={8} decay={1.5} />
        <pointLight ref={party} position={[2, 3, 2]} intensity={0} distance={12} decay={1.4} />
        <Smoke count={quality === "low" ? 18 : 34} outTimes={outTimes} />
      </group>
      <Confetti count={quality === "low" ? 120 : quality === "mid" ? 220 : 340} trigger={blownCount} />
    </group>
  );
}
