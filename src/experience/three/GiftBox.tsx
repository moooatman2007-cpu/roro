import { useMemo, useRef } from "react";
import * as THREE from "three";
import { RoundedBox } from "@react-three/drei";
import type { ThreeEvent } from "@react-three/fiber";
import { useFrame, useThree } from "@react-three/fiber";
import { ANCHORS } from "../chapters";
import { useStory, wake, type Quality } from "../store";
import { Beam } from "./World";
import { C, easeInOut, easeOut, rng, seg, useDispose, useSceneFrame } from "./lib";
import { useDragSpin } from "./useDragSpin";

const HERO = ANCHORS.gift.hero;

const burstVert = /* glsl */ `
  attribute vec3 aVel; attribute float aSeed;
  uniform float uAge; uniform float uPR;
  varying float vA; varying float vSeed;
  void main(){
    float age = max(0.0, uAge - aSeed * 0.5);
    vec3 p = position + aVel * age + vec3(0.0, -0.9, 0.0) * age * age;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float life = 1.0 - clamp(age / (2.6 + aSeed * 1.5), 0.0, 1.0);
    vA = life * step(0.001, uAge - aSeed * 0.5);
    vSeed = aSeed;
    gl_PointSize = (10.0 + aSeed * 22.0) * uPR * life / -mv.z;
  }`;
const burstFrag = /* glsl */ `
  varying float vA; varying float vSeed;
  void main(){
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    float star = max(0.0, 1.0 - abs(c.x) * 14.0) * max(0.0, 1.0 - abs(c.y) * 3.0)
               + max(0.0, 1.0 - abs(c.y) * 14.0) * max(0.0, 1.0 - abs(c.x) * 3.0);
    float core = smoothstep(0.25, 0.0, d);
    float a = clamp(star * 0.8 + core, 0.0, 1.0) * vA;
    vec3 col = mix(vec3(1.0, 0.86, 0.62), vec3(1.0, 0.62, 0.78), vSeed);
    gl_FragColor = vec4(col * 1.6, a);
  }`;

function Burst({ count, age }: { count: number; age: { current: number } }) {
  const mat = useRef<THREE.ShaderMaterial>(null);
  const gl = useThree((s) => s.gl);
  const geo = useMemo(() => {
    const r = rng(77);
    const pos = new Float32Array(count * 3);
    const vel = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos.set([(r() - 0.5) * 1.2, 0.7, (r() - 0.5) * 1.2], i * 3);
      const a = r() * Math.PI * 2;
      const up = 2.2 + r() * 3.5;
      const out = 0.4 + r() * 1.8;
      vel.set([Math.cos(a) * out, up, Math.sin(a) * out], i * 3);
      seed[i] = r();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aVel", new THREE.BufferAttribute(vel, 3));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    return g;
  }, [count]);
  useDispose(geo);
  const uniforms = useMemo(() => ({ uAge: { value: -1 }, uPR: { value: Math.min(gl.getPixelRatio(), 2) * 60 } }), [gl]);
  useFrame(() => {
    if (mat.current) mat.current.uniforms["uAge"]!.value = age.current;
  });
  return (
    <points geometry={geo} frustumCulled={false}>
      <shaderMaterial
        ref={mat}
        vertexShader={burstVert}
        fragmentShader={burstFrag}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </points>
  );
}

/** Lid flight: thrown up and to the side, it lands on the floor beside the box. */
const LID_V = new THREE.Vector3(1.1, 3.4, -0.6);
const LID_G = 7.5;
const LID_Y0 = 0.81;
const LID_FLOOR = -HERO[1] + 0.17;
const LID_LAND = (LID_V.y + Math.sqrt(LID_V.y * LID_V.y + 2 * LID_G * (LID_Y0 - LID_FLOOR))) / LID_G;
const LID_SPIN = new THREE.Vector3(-2.4, 0.9, 1.8);
const POP = 1.5;

/**
 * Opening, in seconds after the tap:
 * 0–1.4 turns to face her and trembles more and more · 0.75–1.3 the bow loosens ·
 * 1.0–1.45 the ribbons slip down · 1.5 the lid pops (the box squashes and recoils),
 * flies in an arc and lands beside it · 1.5+ warm light and stars pour out.
 */
export function GiftBox({ quality }: { quality: Quality }) {
  const active = useStory((s) => s.chapter === 3 && !s.giftOpen);
  const openGift = useStory((s) => s.openGift);
  const { spin, bind, faceFront, drift } = useDragSpin(active, { mass: 1.6, name: "gift" });

  const root = useRef<THREE.Group>(null);
  const box = useRef<THREE.Group>(null);
  const lid = useRef<THREE.Group>(null);
  const bow = useRef<THREE.Group>(null);
  const ribbons = useRef<THREE.Group>(null);
  const inner = useRef<THREE.PointLight>(null);
  const core = useRef<THREE.Mesh>(null);
  const openedAt = useRef<number | null>(null);
  const burstAge = useRef(-1);
  const beam = useRef(0);

  const onTap = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 8 || useStory.getState().chapter !== 3) return;
    e.stopPropagation();
    openGift();
  };

  useSceneFrame(3, (st, d) => {
    const dt = Math.min(d, 0.05);
    const t = st.clock.elapsedTime;
    const { giftOpen, reduced } = useStory.getState();
    if (giftOpen && openedAt.current === null) {
      openedAt.current = reduced ? t - 3 : t;
      faceFront();
    }
    if (!giftOpen) openedAt.current = null;
    const o = openedAt.current === null ? -1 : t - openedAt.current;
    const r = root.current;
    if (!r) return;
    const s = spin.current;
    const w = wake(3);
    const idle = o < 0;
    if (idle) drift(0.35 * w, dt);

    // tension builds, then releases at the pop
    const shake = Math.pow(seg(o, 0.1, 1.4), 2) * (1 - seg(o, 1.45, 1.6));
    const rumbleZ = (Math.sin(t * 38) * 0.035 + Math.sin(t * 23) * 0.02) * shake;
    const rumbleX = Math.cos(t * 31) * 0.022 * shake;
    const bob = idle ? Math.sin(t * 1.1) * 0.06 * w : 0;
    r.position.set(HERO[0], HERO[1] + bob + s.grab * 0.1, HERO[2]);
    r.rotation.set(s.pitch * 0.6 + rumbleX, s.yaw, (idle ? Math.sin(t * 0.9) * 0.04 * w : 0) + s.roll + rumbleZ);

    // squash on the pop, then a little stretch and settle
    const p = seg(o, POP - 0.08, POP + 0.5);
    const squash = Math.sin(p * Math.PI * 2) * (1 - p) * 0.12;
    if (box.current) box.current.scale.set(1 + squash * 0.5, 1 - squash, 1 + squash * 0.5);

    const untie = easeOut(seg(o, 0.75, 1.3));
    if (bow.current) {
      bow.current.scale.setScalar(Math.max(0.0001, 1 - untie));
      bow.current.rotation.y = untie * 2.4;
      bow.current.position.y = 0.2 + untie * 0.15;
    }
    const slip = easeInOut(seg(o, 1.0, 1.45));
    if (ribbons.current) {
      ribbons.current.scale.set(1, Math.max(0.0001, 1 - slip), 1);
      ribbons.current.position.y = -slip * 0.66;
    }

    if (lid.current) {
      const tl = o - POP;
      if (tl < 0) {
        lid.current.position.set(0, LID_Y0, 0);
        lid.current.rotation.set(0, 0, 0);
      } else if (tl < LID_LAND) {
        lid.current.position.set(LID_V.x * tl, LID_Y0 + LID_V.y * tl - 0.5 * LID_G * tl * tl, LID_V.z * tl);
        lid.current.rotation.set(LID_SPIN.x * tl, LID_SPIN.y * tl, LID_SPIN.z * tl);
      } else {
        const tau = tl - LID_LAND;
        const bounce = Math.abs(Math.sin(tau * 9)) * 0.12 * Math.exp(-5 * tau);
        lid.current.position.set(LID_V.x * LID_LAND, LID_FLOOR + bounce, LID_V.z * LID_LAND);
        const k = 1 - Math.exp(-8 * tau);
        const rx = LID_SPIN.x * LID_LAND;
        const rz = LID_SPIN.z * LID_LAND;
        lid.current.rotation.set(
          rx + (Math.round(rx / Math.PI) * Math.PI - rx) * k,
          LID_SPIN.y * LID_LAND,
          rz + (Math.round(rz / Math.PI) * Math.PI - rz) * k,
        );
      }
    }

    const light = seg(o, POP, POP + 0.5);
    const settle = 1 - seg(o, POP + 0.5, POP + 2.2) * 0.45;
    const leak = seg(o, 0.6, POP) * 0.25; // light escaping from under the lid before it opens
    if (inner.current) inner.current.intensity = (light * 60 + leak * 14) * settle;
    if (core.current) {
      core.current.visible = o > POP - 0.6;
      (core.current.material as THREE.MeshBasicMaterial).opacity = Math.max(light, leak);
    }
    beam.current = light * 0.9 * settle;
    burstAge.current = o > POP + 0.1 ? o - POP - 0.1 : -1;
  });

  const satin = (
    <meshPhysicalMaterial color="#6d1634" roughness={0.42} sheen={1} sheenColor="#ff9fbd" sheenRoughness={0.35} clearcoat={0.3} />
  );
  const gold = <meshStandardMaterial color={C.champagne} metalness={0.85} roughness={0.28} envMapIntensity={1.5} />;

  return (
    <group>
      <group ref={root} position={HERO}>
        <group ref={box}>
          <RoundedBox args={[1.6, 1.3, 1.6]} radius={0.05} smoothness={3} castShadow receiveShadow onClick={onTap} {...bind}>
            {satin}
          </RoundedBox>
          <group ref={ribbons}>
            <mesh>
              <boxGeometry args={[0.24, 1.32, 1.62]} />
              {gold}
            </mesh>
            <mesh>
              <boxGeometry args={[1.62, 1.32, 0.24]} />
              {gold}
            </mesh>
          </group>
          {/* light core visible once the lid lifts */}
          <mesh ref={core} position={[0, 0.66, 0]} rotation-x={-Math.PI / 2}>
            <planeGeometry args={[1.5, 1.5]} />
            <meshBasicMaterial color={[2, 1.6, 1.2]} toneMapped={false} transparent opacity={0} />
          </mesh>
        </group>
        <group ref={lid} position={[0, LID_Y0, 0]}>
          <RoundedBox args={[1.72, 0.32, 1.72]} radius={0.05} smoothness={3} castShadow onClick={onTap} {...bind}>
            {satin}
          </RoundedBox>
          <mesh>
            <boxGeometry args={[0.25, 0.34, 1.74]} />
            {gold}
          </mesh>
          <mesh>
            <boxGeometry args={[1.74, 0.34, 0.25]} />
            {gold}
          </mesh>
          <group ref={bow} position={[0, 0.2, 0]}>
            <mesh position={[-0.26, 0.12, 0]} rotation={[0, 0, -0.5]} scale={[1, 0.7, 0.6]} castShadow>
              <torusGeometry args={[0.24, 0.07, 14, 36]} />
              {gold}
            </mesh>
            <mesh position={[0.26, 0.12, 0]} rotation={[0, 0, 0.5]} scale={[1, 0.7, 0.6]} castShadow>
              <torusGeometry args={[0.24, 0.07, 14, 36]} />
              {gold}
            </mesh>
            <mesh position={[0, 0.06, 0]}>
              <sphereGeometry args={[0.11, 20, 20]} />
              {gold}
            </mesh>
          </group>
        </group>
        <pointLight ref={inner} position={[0, 1.1, 0]} color="#ffd9a8" intensity={0} distance={9} decay={1.3} />
        <Burst count={quality === "low" ? 140 : quality === "mid" ? 260 : 420} age={burstAge} />
        <Beam position={[0, 3.6, 0]} height={6} top={1.4} bottom={0.75} color="#ffe2b8" opacity={0} up opacityRef={beam} />
        <mesh onClick={onTap} {...bind} visible={false}>
          <boxGeometry args={[2.4, 2.4, 2.4]} />
        </mesh>
      </group>
    </group>
  );
}
