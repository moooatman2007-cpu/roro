import { useMemo, useRef } from "react";
import * as THREE from "three";
import { Billboard } from "@react-three/drei";
import type { ThreeEvent } from "@react-three/fiber";
import { ANCHORS, CHAPTERS, SECRET_OFFSETS } from "../chapters";
import { flightSeconds, sinceChapter, useStory } from "../store";
import { C, seg, useSceneFrame } from "./lib";

const vert = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
const frag = /* glsl */ `
  uniform float uTime; uniform float uFound; uniform float uSeed; uniform float uShow; uniform float uFlash;
  varying vec2 vUv;
  void main(){
    vec2 p = vUv - 0.5;
    float tw = 0.75 + 0.25 * sin(uTime * 2.6 + uSeed);
    float rays = max(0.0, 1.0 - abs(p.x) * 40.0) * max(0.0, 1.0 - abs(p.y) * 2.1)
               + max(0.0, 1.0 - abs(p.y) * 40.0) * max(0.0, 1.0 - abs(p.x) * 2.1);
    float d = length(p);
    float core = smoothstep(0.09, 0.0, d);
    float halo = smoothstep(0.5, 0.0, d) * 0.35;
    float a = clamp(rays * 0.9 + core + halo, 0.0, 1.0) * tw * mix(1.0, 0.35, uFound) * uShow;
    gl_FragColor = vec4(vec3(1.6, 1.3, 0.85) * (1.0 + uFlash * 1.5), a);
  }`;

/**
 * An optional golden star near each of the first five chapters. It appears only after the
 * camera has arrived (so it never competes with the main moment) and bursts when found.
 */
function SecretStar({ id }: { id: number }) {
  const chapter = CHAPTERS[id]!;
  const near = useStory((s) => Math.abs(s.chapter - id) <= 1);
  const found = useStory((s) => s.found.includes(id));
  const find = useStory((s) => s.findSecret);
  const mat = useRef<THREE.ShaderMaterial>(null);
  const group = useRef<THREE.Group>(null);
  const ring = useRef<THREE.Mesh>(null);
  const foundAt = useRef<number | null>(null);
  const h = ANCHORS[chapter].hero;
  const off = SECRET_OFFSETS[id]!;
  const uniforms = useMemo(
    () => ({ uTime: { value: 0 }, uFound: { value: 0 }, uSeed: { value: id * 2.3 }, uShow: { value: 0 }, uFlash: { value: 0 } }),
    [id],
  );

  useSceneFrame(id, (st) => {
    const t = st.clock.elapsedTime;
    const { chapter: cur, reduced, found: list } = useStory.getState();
    const isFound = list.includes(id);
    if (isFound && foundAt.current === null) foundAt.current = t;
    if (!isFound) foundAt.current = null;
    const since = foundAt.current === null ? -1 : t - foundAt.current;
    const f = flightSeconds(cur, reduced);
    const show = cur === id ? seg(sinceChapter(), f + 0.6, f + 2.4) : 0.35;
    const flash = since < 0 ? 0 : Math.max(0, 1 - since / 0.9);
    if (mat.current) {
      const u = mat.current.uniforms;
      u["uTime"]!.value = t;
      u["uFound"]!.value = isFound ? seg(since, 0.4, 1.4) : 0;
      u["uShow"]!.value = show;
      u["uFlash"]!.value = flash;
    }
    if (group.current) {
      group.current.position.set(h[0] + off[0], h[1] + off[1] + Math.sin(t * 0.9 + id) * 0.08, h[2] + off[2]);
      group.current.rotation.z = Math.sin(t * 0.4 + id) * 0.2 + flash * 1.2;
      const base = isFound ? 0.55 + (1 - seg(since, 0, 1.2)) * 0.6 : 0.8;
      group.current.scale.setScalar(base * (0.6 + show * 0.4) * (1 + Math.sin(t * 2.6 + id) * 0.08) + flash * 0.6);
    }
    if (ring.current) {
      const k = seg(since, 0, 1.1);
      ring.current.visible = since >= 0 && k < 1;
      ring.current.scale.setScalar(0.4 + (1 - Math.pow(1 - k, 3)) * 2.6);
      (ring.current.material as THREE.MeshBasicMaterial).opacity = (1 - k) * 0.8;
    }
  });

  const onTap = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 10) return;
    e.stopPropagation();
    if (useStory.getState().chapter === id) find(id);
  };

  return (
    <group ref={group} visible={near}>
      <Billboard>
        <mesh renderOrder={8}>
          <planeGeometry args={[0.9, 0.9]} />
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
        </mesh>
        <mesh ref={ring} visible={false} renderOrder={9}>
          <ringGeometry args={[0.3, 0.34, 48]} />
          <meshBasicMaterial color={C.champagne} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </mesh>
        <mesh onClick={onTap} visible={false}>
          <circleGeometry args={[0.55, 12]} />
        </mesh>
      </Billboard>
    </group>
  );
}

export function SecretStars() {
  return (
    <>
      {SECRET_OFFSETS.map((_, i) => (
        <SecretStar key={i} id={i} />
      ))}
    </>
  );
}
