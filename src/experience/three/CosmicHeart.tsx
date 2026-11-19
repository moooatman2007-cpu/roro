import { useMemo, useRef } from "react";
import * as THREE from "three";
import { Billboard } from "@react-three/drei";
import type { ThreeEvent } from "@react-three/fiber";
import { useFrame, useThree } from "@react-three/fiber";
import { MeshSurfaceSampler } from "three/examples/jsm/math/MeshSurfaceSampler.js";
import { ANCHORS } from "../chapters";
import { useStory, type Quality } from "../store";
import { C, damp, glowTexture, heartGeometry, rng } from "./lib";

const HERO = ANCHORS.cosmic.hero;
const COUNT: Record<Quality, number> = { low: 2200, mid: 4200, high: 7000 };
const SCALE = 1.4;

const vert = /* glsl */ `
  attribute vec3 aTarget; attribute float aSeed;
  uniform float uTime; uniform float uProgress; uniform float uBeat; uniform float uPR;
  varying float vA; varying vec3 vColor;
  void main(){
    float delay = aSeed * 0.4;
    float p = clamp((uProgress - delay) / 0.6, 0.0, 1.0);
    p = p * p * (3.0 - 2.0 * p);

    vec3 start = position;
    float ang = uTime * 0.12 * (0.4 + aSeed);
    float c = cos(ang), s = sin(ang);
    start.xz = mat2(c, -s, s, c) * start.xz;

    float pulse = 1.0 + 0.025 * sin(uTime * 2.2) + uBeat * 0.22;
    vec3 target = aTarget * pulse;
    // a gentle spiral as each particle flies home
    vec3 pos = mix(start, target, p);
    pos += (1.0 - p) * p * 3.0 * vec3(sin(aSeed * 40.0 + uTime), cos(aSeed * 30.0), sin(aSeed * 20.0 - uTime));
    pos += 0.025 * vec3(sin(uTime * 1.3 + aSeed * 40.0), cos(uTime * 1.7 + aSeed * 30.0), sin(uTime * 1.1 + aSeed * 20.0)) * p;

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;
    float tw = 0.6 + 0.4 * sin(uTime * 3.0 + aSeed * 80.0);
    vA = mix(0.35, 1.0, p) * tw;
    float h = clamp(aTarget.y / 3.6 + 0.5, 0.0, 1.0);
    vColor = mix(vec3(1.0, 0.32, 0.55), vec3(1.0, 0.8, 0.55), h * 0.8 + aSeed * 0.2);
    gl_PointSize = (2.4 + aSeed * 4.6) * uPR * (1.0 + uBeat * 0.5) / -mv.z;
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
  const near = useStory((s) => s.chapter >= 4);
  const active = useStory((s) => s.chapter === 5);
  const tap = useStory((s) => s.tapCosmicHeart);
  const mat = useRef<THREE.ShaderMaterial>(null);
  const core = useRef<THREE.Mesh>(null);
  const progress = useRef(0);
  const beat = useRef(0);
  const lastBeat = useRef(0);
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

  const uniforms = useMemo(
    () => ({ uTime: { value: 0 }, uProgress: { value: 0 }, uBeat: { value: 0 }, uPR: { value: Math.min(gl.getPixelRatio(), 2) * 60 } }),
    [gl],
  );

  useFrame((st, d) => {
    const dt = Math.min(d, 0.05);
    const { chapter, reduced, beat: beats, heartFormed, setHeartFormed } = useStory.getState();
    if (chapter === 5) {
      progress.current = Math.min(1, progress.current + dt / (reduced ? 1.5 : 7.5));
      if (progress.current >= 1 && !heartFormed) setHeartFormed();
    } else progress.current = 0;
    if (beats !== lastBeat.current) {
      lastBeat.current = beats;
      beat.current = 1;
    }
    beat.current = damp(beat.current, 0, 3, dt);
    const b = Math.sin(beat.current * Math.PI) * beat.current;
    if (mat.current) {
      mat.current.uniforms["uTime"]!.value = st.clock.elapsedTime;
      mat.current.uniforms["uProgress"]!.value = progress.current;
      mat.current.uniforms["uBeat"]!.value = b;
    }
    if (core.current) {
      const k = Math.max(0, progress.current - 0.75) * 4;
      (core.current.material as THREE.MeshBasicMaterial).opacity = Math.min(1, k) * (0.22 + b * 0.3);
      core.current.scale.setScalar(7.5 + b * 2);
    }
  });

  const onTap = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 8 || !active) return;
    e.stopPropagation();
    tap();
  };

  return (
    <group visible={near} position={HERO}>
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
      </Billboard>
      <mesh onClick={onTap} visible={false}>
        <sphereGeometry args={[3, 12, 12]} />
      </mesh>
    </group>
  );
}
