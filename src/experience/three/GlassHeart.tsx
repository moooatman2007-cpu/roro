import { useRef } from "react";
import * as THREE from "three";
import { Billboard } from "@react-three/drei";
import type { ThreeEvent } from "@react-three/fiber";
import { ANCHORS } from "../chapters";
import { useStory, wake, type Quality } from "../store";
import { C, damp, glowTexture, heartGeometry, useSceneFrame } from "./lib";
import { useDragSpin } from "./useDragSpin";

const HERO = ANCHORS.dream.hero;

export function GlassMaterial({ quality, color = C.softPink }: { quality: Quality; color?: string }) {
  return quality === "low" ? (
    <meshPhysicalMaterial
      color={color}
      roughness={0.05}
      metalness={0.2}
      clearcoat={1}
      transparent
      opacity={0.42}
      emissive="#7a1d43"
      emissiveIntensity={0.35}
      envMapIntensity={2.6}
      iridescence={0.6}
      depthWrite={false}
    />
  ) : (
    <meshPhysicalMaterial
      color={color}
      transmission={1}
      thickness={1.4}
      roughness={0.06}
      ior={1.45}
      attenuationColor="#ff6f9b"
      attenuationDistance={1.6}
      clearcoat={1}
      clearcoatRoughness={0.05}
      iridescence={0.35}
      iridescenceIOR={1.3}
      envMapIntensity={1.8}
      specularIntensity={1}
    />
  );
}

export function GlassHeart({ quality }: { quality: Quality }) {
  const active = useStory((s) => s.chapter === 0);
  const touchHeart = useStory((s) => s.touchHeart);
  const { spin, bind, drift } = useDragSpin(active, { mass: 0.8, name: "heart" });
  const group = useRef<THREE.Group>(null);
  const light = useRef<THREE.PointLight>(null);
  const ring = useRef<THREE.Mesh>(null);
  const halo = useRef<THREE.Mesh>(null);
  const pulse = useRef(0);
  const glow = glowTexture();
  const geo = heartGeometry();

  const onTap = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 8 || useStory.getState().chapter !== 0) return;
    e.stopPropagation();
    pulse.current = 1;
    touchHeart();
  };

  useSceneFrame(0, (st, d) => {
    const dt = Math.min(d, 0.05);
    const t = st.clock.elapsedTime;
    const g = group.current;
    if (!g) return;
    const w = wake(0);
    drift(0.3 * w, dt);
    const s = spin.current;
    pulse.current = damp(pulse.current, 0, 1.6, dt);
    const touched = useStory.getState().heartTouched;
    g.position.set(HERO[0], HERO[1] + Math.sin(t * 0.8) * 0.12 * w + s.grab * 0.12, HERO[2]);
    g.rotation.set(s.pitch + Math.sin(t * 0.5) * 0.06 * w, s.yaw, s.roll);
    const beat = Math.pow(Math.max(0, Math.sin(t * 2.4)), 12) * 0.04 * w;
    g.scale.setScalar(1 + pulse.current * 0.2 + beat + s.grab * 0.04);
    if (light.current) light.current.intensity = 6 + (touched ? 6 : 0) + pulse.current * 40;
    if (ring.current) {
      const p = 1 - pulse.current;
      ring.current.scale.setScalar(1.5 + p * 9);
      (ring.current.material as THREE.MeshBasicMaterial).opacity = pulse.current * 0.9;
    }
    if (halo.current) (halo.current.material as THREE.MeshBasicMaterial).opacity = 0.35 + (touched ? 0.2 : 0) + pulse.current * 0.4;
  });

  return (
    <group>
      <group ref={group} position={HERO}>
        <mesh geometry={geo} onClick={onTap} {...bind} castShadow>
          <GlassMaterial quality={quality} />
        </mesh>
        <mesh geometry={geo} scale={0.42}>
          <meshBasicMaterial color={[1.6, 0.55, 0.85]} toneMapped={false} />
        </mesh>
        <pointLight ref={light} color={C.rose} intensity={6} distance={8} decay={1.5} />
        {/* slightly larger invisible hit area so the heart is easy to tap and drag on a phone */}
        <mesh onClick={onTap} {...bind} visible={false}>
          <sphereGeometry args={[1.5, 12, 12]} />
        </mesh>
      </group>
      <Billboard position={HERO}>
        <mesh ref={halo} scale={5.5} renderOrder={6}>
          <planeGeometry />
          <meshBasicMaterial map={glow} color={C.rose} transparent opacity={0.35} depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
        <mesh ref={ring} renderOrder={7}>
          <ringGeometry args={[0.45, 0.5, 64]} />
          <meshBasicMaterial color={C.champagne} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
      </Billboard>
    </group>
  );
}
