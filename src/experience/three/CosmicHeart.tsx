import { useMemo, useRef } from "react";
import * as THREE from "three";
import { Billboard } from "@react-three/drei";
import type { ThreeEvent } from "@react-three/fiber";
import { useThree } from "@react-three/fiber";
import { MeshSurfaceSampler } from "three/examples/jsm/math/MeshSurfaceSampler.js";
import { audio } from "@/lib/audio";
import { ANCHORS } from "../chapters";
import { sinceChapter, useStory, type Quality } from "../store";
import { C, damp, fx, glowTexture, heartGeometry, rng, seg, useDispose, useSceneFrame } from "./lib";

const HERO = ANCHORS.cosmic.hero;
const COUNT: Record<Quality, number> = { low: 2200, mid: 4200, high: 7000 };
const SCALE = 1.4;

/**
 * The final scene, in seconds after it begins (all times x0.25 with reduced motion).
 * It is deliberately slow and spare: one thing happens at a time.
 */
export const COSMIC_TIMING = {
  appear: [2.5, 6.5], // dark, quiet space; the particles fade in one by one
  gather: [4.5, 13], // they drift together into the heart
  glow: [12.5, 15.5], // the heart warms up and the particles calm down
  wave: 13, // one soft wave of light rolls out
  waveLength: 3.4,
  formed: 15, // the final letter starts after this
} as const;

const vert = /* glsl */ `
  attribute vec3 aTarget; attribute float aSeed;
  uniform float uTime; uniform float uProgress; uniform float uAppear; uniform float uCalm;
  uniform float uGlow; uniform float uBeat; uniform float uPR;
  varying float vA; varying vec3 vColor;
  void main(){
    float delay = aSeed * 0.4;
    float p = clamp((uProgress - delay) / 0.6, 0.0, 1.0);
    p = p * p * (3.0 - 2.0 * p);

    vec3 start = position;
    float ang = uTime * 0.05 * (0.4 + aSeed);
    float c = cos(ang), s = sin(ang);
    start.xz = mat2(c, -s, s, c) * start.xz;

    float pulse = 1.0 + 0.025 * sin(uTime * 2.2) * (1.0 - uCalm * 0.7) + uBeat * 0.22;
    vec3 pos = mix(start, aTarget * pulse, p);
    // a gentle spiral as each particle flies home
    pos += (1.0 - p) * p * 3.0 * vec3(sin(aSeed * 40.0 + uTime * 0.6), cos(aSeed * 30.0), sin(aSeed * 20.0 - uTime * 0.6));
    float jitter = mix(0.03, 0.006, uCalm);
    pos += jitter * vec3(sin(uTime * 1.3 + aSeed * 40.0), cos(uTime * 1.7 + aSeed * 30.0), sin(uTime * 1.1 + aSeed * 20.0)) * p;

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;
    float appear = smoothstep(aSeed * 0.7, aSeed * 0.7 + 0.3, uAppear);
    float tw = mix(0.6 + 0.4 * sin(uTime * 3.0 + aSeed * 80.0), 0.85 + 0.15 * sin(uTime * 1.2 + aSeed * 80.0), uCalm);
    vA = mix(0.35, 1.0, p) * tw * appear * (1.0 + uGlow * 0.35);
    float h = clamp(aTarget.y / 3.6 + 0.5, 0.0, 1.0);
    vColor = mix(vec3(1.0, 0.32, 0.55), vec3(1.0, 0.8, 0.55), h * 0.8 + aSeed * 0.2) * (1.0 + uGlow * 0.2);
    gl_PointSize = (2.4 + aSeed * 4.6) * uPR * (1.0 + uBeat * 0.5) * mix(0.5, 1.0, appear) / -mv.z;
  }`;
const frag = /* glsl */ `
  varying float vA; varying vec3 vColor;
  void main(){
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d); a *= a;
    gl_FragColor = vec4(vColor * 0.9, a * vA * 0.42);
  }`;

/** Final chapter: thousands of light particles drift in and gather into a glowing heart. */
export function CosmicHeart({ quality }: { quality: Quality }) {
  const tap = useStory((s) => s.tapCosmicHeart);
  const mat = useRef<THREE.ShaderMaterial>(null);
  const core = useRef<THREE.Mesh>(null);
  const wave = useRef<THREE.Mesh>(null);
  const waveSoft = useRef<THREE.Mesh>(null);
  const beat = useRef(0);
  const lastBeat = useRef(0);
  const swelled = useRef(false);
  const gl = useThree((s) => s.gl);
  const glow = glowTexture();
  const count = COUNT[quality];

  const geo = useMemo(() => {
    const sampler = new MeshSurfaceSampler(new THREE.Mesh(heartGeometry())).build();
    const r = rng(101);
    const v = new THREE.Vector3();
    const pos = new Float32Array(count * 3);
    const tgt = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      sampler.sample(v);
      tgt.set([v.x * SCALE, v.y * SCALE, v.z * SCALE * 0.8], i * 3);
      const rad = 6 + Math.pow(r(), 0.7) * 16;
      const th = r() * Math.PI * 2;
      pos.set([Math.cos(th) * rad, (r() - 0.5) * 10, Math.sin(th) * rad * 0.7 - 2], i * 3);
      seed[i] = r();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aTarget", new THREE.BufferAttribute(tgt, 3));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    return g;
  }, [count]);
  useDispose(geo);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uProgress: { value: 0 },
      uAppear: { value: 0 },
      uCalm: { value: 0 },
      uGlow: { value: 0 },
      uBeat: { value: 0 },
      uPR: { value: Math.min(gl.getPixelRatio(), 2) * 60 },
    }),
    [gl],
  );

  useSceneFrame(5, (st, d) => {
    const dt = Math.min(d, 0.05);
    const { chapter, reduced, beat: beats, heartFormed, setHeartFormed } = useStory.getState();
    const T = COSMIC_TIMING;
    const k = reduced ? 0.25 : 1;
    const s = chapter === 5 ? sinceChapter() / k : 0;
    const progress = chapter === 5 ? seg(s, T.gather[0], T.gather[1]) : 0;
    const appear = chapter === 5 ? seg(s, T.appear[0], T.appear[1]) : 0;
    const glowK = chapter === 5 ? seg(s, T.glow[0], T.glow[1]) : 0;
    fx.cosmic = progress;
    if (chapter === 5 && s >= T.formed && !heartFormed) setHeartFormed();
    if (chapter !== 5) swelled.current = false;
    if (chapter === 5 && s >= T.wave && !swelled.current) {
      swelled.current = true;
      audio.swell();
    }

    if (beats !== lastBeat.current) {
      lastBeat.current = beats;
      beat.current = 1;
    }
    beat.current = damp(beat.current, 0, 3, dt);
    const b = Math.sin(beat.current * Math.PI) * beat.current;
    if (mat.current) {
      const u = mat.current.uniforms;
      u["uTime"]!.value = st.clock.elapsedTime;
      u["uProgress"]!.value = progress;
      u["uAppear"]!.value = appear;
      u["uCalm"]!.value = glowK;
      u["uGlow"]!.value = glowK;
      u["uBeat"]!.value = b;
    }
    if (core.current) {
      (core.current.material as THREE.MeshBasicMaterial).opacity = glowK * 0.28 + b * 0.3 * glowK;
      core.current.scale.setScalar(7 + glowK * 1.5 + b * 2);
    }
    const w = chapter === 5 ? seg(s, T.wave, T.wave + T.waveLength) : 0;
    const live = w > 0 && w < 1;
    const ease = 1 - Math.pow(1 - w, 2.4);
    if (wave.current) {
      wave.current.visible = live;
      wave.current.scale.setScalar(1.6 + ease * 9);
      (wave.current.material as THREE.MeshBasicMaterial).opacity = Math.pow(1 - w, 1.6) * 0.5;
    }
    if (waveSoft.current) {
      waveSoft.current.visible = live;
      waveSoft.current.scale.setScalar(4 + ease * 20);
      (waveSoft.current.material as THREE.MeshBasicMaterial).opacity = Math.pow(1 - w, 2) * 0.22;
    }
  });

  const onTap = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 8 || useStory.getState().chapter !== 5 || !useStory.getState().heartFormed) return;
    e.stopPropagation();
    tap();
  };

  return (
    <group position={HERO}>
      <points geometry={geo} frustumCulled={false}>
        <shaderMaterial
          ref={mat}
          vertexShader={vert}
          fragmentShader={frag}
          uniforms={uniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </points>
      <Billboard>
        <mesh ref={core} renderOrder={-1}>
          <planeGeometry />
          <meshBasicMaterial map={glow} color={C.rose} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
        <mesh ref={wave} visible={false} renderOrder={2}>
          <ringGeometry args={[0.9, 1, 128]} />
          <meshBasicMaterial color={C.champagne} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </mesh>
        <mesh ref={waveSoft} visible={false} renderOrder={1}>
          <planeGeometry />
          <meshBasicMaterial map={glow} color={C.softPink} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
      </Billboard>
      <mesh onClick={onTap} visible={false}>
        <sphereGeometry args={[3, 12, 12]} />
      </mesh>
    </group>
  );
}
