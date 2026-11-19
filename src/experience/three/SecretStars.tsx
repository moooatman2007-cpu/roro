import { useMemo, useRef } from "react";
import * as THREE from "three";
import { Billboard } from "@react-three/drei";
import type { ThreeEvent } from "@react-three/fiber";
import { useFrame } from "@react-three/fiber";
import { ANCHORS, CHAPTERS, SECRET_OFFSETS } from "../chapters";
import { useStory } from "../store";

const vert = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
const frag = /* glsl */ `
  uniform float uTime; uniform float uFound; uniform float uSeed;
  varying vec2 vUv;
  void main(){
    vec2 p = vUv - 0.5;
    float tw = 0.75 + 0.25 * sin(uTime * 2.6 + uSeed);
    float rays = max(0.0, 1.0 - abs(p.x) * 40.0) * max(0.0, 1.0 - abs(p.y) * 2.1)
               + max(0.0, 1.0 - abs(p.y) * 40.0) * max(0.0, 1.0 - abs(p.x) * 2.1);
    float d = length(p);
    float core = smoothstep(0.09, 0.0, d);
    float halo = smoothstep(0.5, 0.0, d) * 0.35;
    float a = clamp(rays * 0.9 + core + halo, 0.0, 1.0) * tw * mix(1.0, 0.35, uFound);
    gl_FragColor = vec4(vec3(1.6, 1.3, 0.85), a);
  }`;

function SecretStar({ id }: { id: number }) {
  const chapter = CHAPTERS[id]!;
  const near = useStory((s) => Math.abs(s.chapter - id) <= 1);
  const found = useStory((s) => s.found.includes(id));
  const find = useStory((s) => s.findSecret);
  const mat = useRef<THREE.ShaderMaterial>(null);
  const group = useRef<THREE.Group>(null);
  const h = ANCHORS[chapter].hero;
  const off = SECRET_OFFSETS[id]!;
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uFound: { value: 0 }, uSeed: { value: id * 2.3 } }), [id]);

  useFrame((st) => {
    const t = st.clock.elapsedTime;
    if (mat.current) {
      mat.current.uniforms["uTime"]!.value = t;
      mat.current.uniforms["uFound"]!.value = found ? 1 : 0;
    }
    if (group.current) {
      group.current.position.set(h[0] + off[0], h[1] + off[1] + Math.sin(t * 0.9 + id) * 0.08, h[2] + off[2]);
      group.current.rotation.z = Math.sin(t * 0.4 + id) * 0.2;
      group.current.scale.setScalar((found ? 0.55 : 0.8) * (1 + Math.sin(t * 2.6 + id) * 0.08));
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
