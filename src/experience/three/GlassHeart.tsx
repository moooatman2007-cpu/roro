import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Billboard } from "@react-three/drei";
import { useThree, type ThreeEvent } from "@react-three/fiber";
import { ANCHORS } from "../chapters";
import { responsiveDreamFrame } from "./framing";
import { useStory, wake, type Quality } from "../store";
import { C, damp, glowTexture, rng, useDispose, useSceneFrame } from "./lib";
import { useDragSpin } from "./useDragSpin";
import { makeQuartzGeometry, makeQuartzRim, quartzOutline } from "./quartzGeometry";
import { heartbeat, HEART_DRIFT, revealPulse } from "./quartzMotion";

const HERO = ANCHORS.dream.hero;
const COUNTS = { low: { inside: 55, burst: 700 }, mid: { inside: 100, burst: 1800 }, high: { inside: 160, burst: 3200 } };

function makeSparkles(count: number, burst: boolean) {
  const random = rng(burst ? 934 : 411);
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const angle = random() * Math.PI * 2;
    const [x, y] = quartzOutline(angle);
    const radius = burst ? 0.6 + random() * 2.5 : Math.sqrt(random()) * 0.8;
    positions.set([x * radius, y * radius, (random() - 0.5) * 0.65 * Math.sqrt(Math.max(0, 1 - radius * radius))], i * 3);
    if (burst) positions[i * 3 + 2] = (random() - 0.5) * 3;
    seeds[i] = random();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));
  return geo;
}
const sparkVertex = `
attribute float aSeed;
uniform float uTime; uniform float uReveal; uniform float uBurst; uniform float uBeat;
varying float vAlpha; varying float vSeed;
void main() {
  vec3 p = position;
  if (uBurst > 0.5) {
    p *= 0.3 + max(0.0, uReveal) * 1.25;
    p.y -= max(0.0, uReveal) * max(0.0, uReveal) * 0.24;
    vAlpha = uReveal < 0.0 ? 0.0 : exp(-uReveal * 1.35) * smoothstep(0.0, 0.07, uReveal);
  } else {
    p += vec3(sin(uTime * 0.45 + aSeed * 30.0), cos(uTime * 0.5 + aSeed * 22.0), sin(uTime * 0.3 + aSeed * 17.0)) * 0.025;
    vAlpha = (0.3 + 0.4 * pow(0.5 + 0.5 * sin(uTime + aSeed * 45.0), 3.0)) * (1.0 + uBeat * 0.5);
  }
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp((uBurst > 0.5 ? 34.0 : 22.0) / -mv.z, 1.5, 5.0);
  vSeed = aSeed;
}`;
const sparkFragment = `
uniform vec3 uPink; uniform vec3 uGold;
varying float vAlpha; varying float vSeed;
void main() {
  float radius = length(gl_PointCoord - 0.5);
  float alpha = smoothstep(0.5, 0.05, radius);
  gl_FragColor = vec4(mix(uPink, uGold, step(0.48, vSeed)) * 1.6, alpha * alpha * vAlpha);
}`;

export function GlassHeart({ quality }: { quality: Quality }) {
  const active = useStory((s) => s.chapter === 0);
  const reducedMotion = useStory((s) => s.reduced);
  const aspect = useThree((s) => s.size.width / Math.max(1, s.size.height));
  const responsiveScale = responsiveDreamFrame(aspect).heartScale;
  const { spin, bind, drift } = useDragSpin(active, { mass: 0.8, name: "heart" });
  const group = useRef<THREE.Group>(null);
  const light = useRef<THREE.PointLight>(null);
  const highlight = useRef<THREE.PointLight>(null);
  const crystal = useRef<THREE.MeshPhysicalMaterial>(null);
  const ring = useRef<THREE.Mesh>(null);
  const halo = useRef<THREE.Mesh>(null);
  const thread = useRef<THREE.MeshBasicMaterial>(null);
  const burstMaterial = useRef<THREE.ShaderMaterial>(null);
  const time = useRef(0);
  const revealAt = useRef(-100);
  const rotationRate = useRef(HEART_DRIFT);
  const inspection = useRef<{ time: number; angle: number } | null>(null);
  const pointer = useRef({ x: 0, y: 0, targetX: 0, targetY: 0, active: false });
  const geometry = useMemo(makeQuartzGeometry, []);
  const rim = useMemo(makeQuartzRim, []);
  const inside = useMemo(() => makeSparkles(COUNTS[quality].inside, false), [quality]);
  const burst = useMemo(() => makeSparkles(COUNTS[quality].burst, true), [quality]);
  const veins = useMemo(() => Array.from({ length: 3 }, (_, i) => {
    const points = Array.from({ length: 25 }, (_, j) => {
      const t = j / 24;
      return new THREE.Vector3(Math.sin(t * 4 + i * 2) * 0.24, -0.65 + t * 1.3, Math.cos(t * 5 + i * 2) * 0.22);
    });
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 24, 0.006, 4, false);
  }), []);
  useDispose(geometry); useDispose(rim); useDispose(inside); useDispose(burst);
  useEffect(() => () => veins.forEach((g) => g.dispose()), [veins]);

  // Let the crystal lean toward the mouse or a finger anywhere on the screen.
  // Touch input eases back to center on release; mouse input keeps following hover.
  useEffect(() => {
    const pointerState = pointer.current;
    if (reducedMotion) {
      pointerState.active = false;
      return;
    }
    const move = (event: PointerEvent) => {
      const p = pointerState;
      p.targetX = THREE.MathUtils.clamp((event.clientX / Math.max(1, window.innerWidth)) * 2 - 1, -1, 1);
      p.targetY = THREE.MathUtils.clamp(1 - (event.clientY / Math.max(1, window.innerHeight)) * 2, -1, 1);
      p.active = true;
    };
    const release = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") pointerState.active = false;
    };
    const reset = () => { pointerState.active = false; };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", move, { passive: true });
    window.addEventListener("pointerup", release, { passive: true });
    window.addEventListener("pointercancel", release, { passive: true });
    window.addEventListener("blur", reset);
    document.addEventListener("mouseleave", reset);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", move);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
      window.removeEventListener("blur", reset);
      document.removeEventListener("mouseleave", reset);
      pointerState.active = false;
    };
  }, [reducedMotion]);

  const uniforms = useMemo(() => ({
    uTime: { value: 0 }, uReveal: { value: -1 }, uBeat: { value: 0 }, uBurst: { value: 0 },
    uPink: { value: new THREE.Color(C.rose) }, uGold: { value: new THREE.Color(C.champagne) },
  }), []);
  const burstUniforms = useMemo(() => ({ ...uniforms, uBurst: { value: 1 } }), [uniforms]);
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const probe = {
      view: (angle: number, at = 1.2) => { inspection.current = { time: at, angle }; },
      resume: () => { inspection.current = null; },
      reveal: () => { revealAt.current = time.current; useStory.getState().touchHeart(); },
      get time() { return time.current; },
    };
    Object.assign(window, { __quartz: probe });
    return () => { Reflect.deleteProperty(window, "__quartz"); };
  }, []);
  const onTap = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 8 || useStory.getState().chapter !== 0) return;
    e.stopPropagation();
    revealAt.current = time.current;
    spin.current.down = false;
    spin.current.fling = 0;
    spin.current.target = spin.current.yaw;
    useStory.getState().touchHeart();
  };

  useSceneFrame(0, (_, delta) => {
    const dt = Math.min(delta, 0.05);
    time.current = inspection.current?.time ?? time.current + dt;
    const t = time.current;
    const g = group.current;
    if (!g) return;
    const { reduced, heartTouched } = useStory.getState();
    const follow = pointer.current;
    const targetX = !reduced && follow.active ? follow.targetX : 0;
    const targetY = !reduced && follow.active ? follow.targetY : 0;
    follow.x = damp(follow.x, targetX, 3.8, dt);
    follow.y = damp(follow.y, targetY, 3.8, dt);
    const w = wake(0);
    rotationRate.current = damp(rotationRate.current, heartTouched ? 0 : HEART_DRIFT, 3, dt);
    drift(reduced ? 0 : rotationRate.current * Math.cos(t * 0.25) * w, dt);
    const age = t - revealAt.current;
    const magic = revealPulse(age);
    const beat = reduced ? 0 : heartbeat(t);
    const s = spin.current;
    g.position.set(
      HERO[0] + follow.x * 0.38,
      HERO[1] + (reduced ? 0 : Math.sin(t * 0.7) * 0.085 * w) + follow.y * 0.22 + s.grab * 0.06,
      HERO[2],
    );
    g.rotation.set(
      inspection.current ? 0 : s.pitch - follow.y * 0.1,
      (inspection.current?.angle ?? s.yaw) + follow.x * 0.16,
      inspection.current ? 0 : s.roll * 0.5 - follow.x * 0.045,
    );
    g.scale.setScalar(responsiveScale * (1 + beat * 0.035 + magic * 0.09));
    uniforms.uTime.value = reduced ? 0 : t;
    uniforms.uBeat.value = beat;
    uniforms.uReveal.value = age > 4 ? -1 : age;
    if (burstMaterial.current) {
      const reveal = burstMaterial.current.uniforms["uReveal"];
      if (reveal) reveal.value = age > 4 ? -1 : age;
    }
    if (crystal.current) crystal.current.emissiveIntensity = 0.19 + beat * 0.06 + magic * 0.35;
    if (light.current) light.current.intensity = 0.65 + beat * 0.35 + magic * 1.8;
    if (highlight.current) {
      const sweep = reduced ? 0 : Math.sin(t * 0.42);
      highlight.current.position.set(-0.86 + sweep * 0.48, 0.82 + Math.cos(t * 0.31) * 0.16, 1.14);
      highlight.current.intensity = 1.1 + (reduced ? 0 : beat * 0.18);
    }
    if (thread.current) thread.current.opacity = 0.16 + beat * 0.07 + magic * 0.2;
    if (ring.current) {
      ring.current.scale.setScalar(1.2 + Math.max(0, age) * 3);
      (ring.current.material as THREE.MeshBasicMaterial).opacity = age >= 0 ? Math.exp(-age * 2.4) * Math.min(1, age * 12) * 0.6 : 0;
    }
    if (halo.current) (halo.current.material as THREE.MeshBasicMaterial).opacity = 0.065 + beat * 0.015 + magic * 0.14;
  });

  return <group>
    <group ref={group} position={HERO}>
      <mesh geometry={geometry} onClick={onTap} {...bind} castShadow>
        <meshPhysicalMaterial ref={crystal} color={C.rose} metalness={0.04} roughness={0.12}
          transmission={quality === "low" ? 0 : 0.62} transparent opacity={quality === "low" ? 0.82 : 0.96}
          thickness={1.3} ior={1.51} attenuationColor={C.rose} attenuationDistance={2.2}
          clearcoat={1} clearcoatRoughness={0.07} envMapIntensity={1.8}
          emissive={C.burgundy} emissiveIntensity={0.19} depthWrite={false} />
      </mesh>
      <mesh geometry={rim} onClick={onTap} {...bind}>
        <meshStandardMaterial color={C.roseGold} metalness={0.86} roughness={0.22} envMapIntensity={2} />
      </mesh>
      <points geometry={inside} renderOrder={2}>
        <shaderMaterial uniforms={uniforms} vertexShader={sparkVertex} fragmentShader={sparkFragment} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>
      {veins.map((geo, i) => <mesh key={i} geometry={geo}>
        <meshBasicMaterial ref={i === 0 ? thread : null} color={i === 1 ? C.rose : C.champagne} transparent opacity={0.17} depthWrite={false} />
      </mesh>)}
      <pointLight ref={light} color={C.rose} intensity={0.65} distance={3} decay={2} />
      <pointLight ref={highlight} position={[-0.86, 0.82, 1.14]} color="#fff2e8" intensity={1.1} distance={3.4} decay={2} />
      <points geometry={burst} renderOrder={3} frustumCulled={false}>
        <shaderMaterial ref={burstMaterial} uniforms={burstUniforms} vertexShader={sparkVertex} fragmentShader={sparkFragment} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>
    </group>
    <Billboard position={HERO}>
      <mesh ref={halo} scale={4.5}>
        <planeGeometry />
        <meshBasicMaterial map={glowTexture()} color={C.rose} transparent opacity={0.065} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      <mesh ref={ring}>
        <ringGeometry args={[0.8, 0.825, 80]} />
        <meshBasicMaterial color={C.champagne} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
    </Billboard>
    <spotLight position={[HERO[0] - 3, HERO[1] + 3, HERO[2] + 4]} intensity={12} color={C.warmWhite} angle={0.6} penumbra={1} distance={12} />
    <pointLight position={[HERO[0] + 2, HERO[1] + 1, HERO[2] - 2]} color={C.champagne} intensity={5} distance={6} />
  </group>;
}
