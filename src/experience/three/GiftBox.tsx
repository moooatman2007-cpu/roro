import { useMemo, useRef } from "react";
import * as THREE from "three";
import { RoundedBox } from "@react-three/drei";
import type { ThreeEvent } from "@react-three/fiber";
import { useFrame, useThree } from "@react-three/fiber";
import { ANCHORS } from "../chapters";
import { useStory, type Quality } from "../store";
import { Beam } from "./World";
import { C, easeInOut, easeOut, rng, seg } from "./lib";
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

export function GiftBox({ quality }: { quality: Quality }) {
  const near = useStory((s) => s.chapter >= 2 && s.chapter <= 4);
  const active = useStory((s) => s.chapter === 3);
  const openGift = useStory((s) => s.openGift);
  const spin = useDragSpin(active);

  const root = useRef<THREE.Group>(null);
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

  useFrame((st) => {
    const t = st.clock.elapsedTime;
    const { giftOpen, reduced } = useStory.getState();
    if (giftOpen && openedAt.current === null) openedAt.current = reduced ? t - 2.2 : t;
    if (!giftOpen) openedAt.current = null;
    const o = openedAt.current === null ? -1 : t - openedAt.current;
    const r = root.current;
    if (!r) return;

    // 0-1.3s spin up; 1.0-1.7 ribbon unties; 1.6-2.6 lid flies; 2.0+ light pours out
    const spinK = easeInOut(seg(o, 0, 1.4));
    const idle = o < 0;
    r.position.set(HERO[0], HERO[1] + (idle ? Math.sin(t * 1.1) * 0.06 : Math.sin(spinK * Math.PI) * 0.35), HERO[2]);
    r.rotation.y = (idle ? t * 0.35 : spinK * Math.PI * 4) + spin.current.yaw;
    r.rotation.x = spin.current.pitch * 0.6;
    r.rotation.z = idle ? Math.sin(t * 0.9) * 0.04 : Math.sin(o * 20) * 0.05 * (1 - seg(o, 0.8, 1.5));

    const untie = easeOut(seg(o, 1.0, 1.7));
    if (bow.current) {
      bow.current.scale.setScalar(Math.max(0.0001, 1 - untie));
      bow.current.rotation.y = untie * 3;
    }
    if (ribbons.current) {
      ribbons.current.scale.set(1, Math.max(0.0001, 1 - untie), 1);
      ribbons.current.position.y = -untie * 0.66;
    }
    const fly = easeOut(seg(o, 1.6, 2.7));
    if (lid.current) {
      lid.current.position.set(fly * 1.6, 0.81 + fly * 3.2, -fly * 1.5);
      lid.current.rotation.set(-fly * 1.1, fly * 0.6, fly * 0.9);
      lid.current.visible = fly < 0.99;
    }
    const light = seg(o, 1.9, 2.4);
    const settle = 1 - seg(o, 2.4, 4) * 0.45;
    if (inner.current) inner.current.intensity = light * 60 * settle;
    if (core.current) {
      core.current.visible = o > 1.8;
      (core.current.material as THREE.MeshBasicMaterial).opacity = light;
    }
    beam.current = light * 0.9 * settle;
    burstAge.current = o > 2.05 ? o - 2.05 : -1;
  });

  const satin = (
    <meshPhysicalMaterial color="#6d1634" roughness={0.42} sheen={1} sheenColor="#ff9fbd" sheenRoughness={0.35} clearcoat={0.3} />
  );
  const gold = <meshStandardMaterial color={C.champagne} metalness={0.85} roughness={0.28} envMapIntensity={1.5} />;

  return (
    <group visible={near}>
      <group ref={root}>
        <RoundedBox args={[1.6, 1.3, 1.6]} radius={0.05} smoothness={3} castShadow receiveShadow onClick={onTap}>
          {satin}
        </RoundedBox>
        <group ref={ribbons}>
          <mesh position={[0, 0, 0]}>
            <boxGeometry args={[0.24, 1.32, 1.62]} />
            {gold}
          </mesh>
          <mesh>
            <boxGeometry args={[1.62, 1.32, 0.24]} />
            {gold}
          </mesh>
        </group>
        {/* light core visible once the lid is off */}
        <mesh ref={core} position={[0, 0.66, 0]} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[1.5, 1.5]} />
          <meshBasicMaterial color={[2, 1.6, 1.2]} toneMapped={false} transparent opacity={0} />
        </mesh>
        <group ref={lid} position={[0, 0.81, 0]}>
          <RoundedBox args={[1.72, 0.32, 1.72]} radius={0.05} smoothness={3} castShadow onClick={onTap}>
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
        <mesh onClick={onTap} visible={false}>
          <boxGeometry args={[2.4, 2.4, 2.4]} />
        </mesh>
      </group>
    </group>
  );
}
