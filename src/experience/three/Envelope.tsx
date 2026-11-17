import { useMemo, useRef } from "react";
import * as THREE from "three";
import { Billboard, type ThreeEvent } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { ANCHORS } from "../chapters";
import { useStory } from "../store";
import { C, easeInOut, easeOut, glowTexture, letterTexture, paperTexture, seg } from "./lib";
import { useDragSpin } from "./useDragSpin";

const HERO = ANCHORS.envelope.hero;
const W = 2.6;
const H = 1.7;

/** Seconds into the opening sequence when the letter is fully out (UI waits for this). */
export const ENVELOPE_REVEAL_S = 3.9;

export function Envelope() {
  const near = useStory((s) => s.chapter >= 0 && s.chapter <= 2);
  const active = useStory((s) => s.chapter === 1);
  const openEnvelope = useStory((s) => s.openEnvelope);
  const spin = useDragSpin(active);
  const root = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const flap = useRef<THREE.Group>(null);
  const letter = useRef<THREE.Group>(null);
  const glow = useRef<THREE.Mesh>(null);
  const openedAt = useRef<number | null>(null);

  const paper = paperTexture("#efd9c3");
  const inner = paperTexture("#d9a99b");
  const letterTex = letterTexture();
  const glowTex = glowTexture();

  const { pocket, flapGeo } = useMemo(() => {
    const p = new THREE.Shape();
    p.moveTo(-W / 2, -H / 2);
    p.lineTo(W / 2, -H / 2);
    p.lineTo(W / 2, H / 2);
    p.lineTo(0, -0.08);
    p.lineTo(-W / 2, H / 2);
    p.closePath();
    const f = new THREE.Shape();
    f.moveTo(-W / 2, 0);
    f.lineTo(W / 2, 0);
    f.quadraticCurveTo(0.25, -0.9, 0, -1.02);
    f.quadraticCurveTo(-0.25, -0.9, -W / 2, 0);
    const ext = { depth: 0.012, bevelEnabled: false };
    const pocket = new THREE.ExtrudeGeometry(p, ext);
    const flapGeo = new THREE.ExtrudeGeometry(f, ext);
    // map uvs from shape space to 0..1
    for (const g of [pocket, flapGeo]) {
      const uv = g.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / W + 0.5, uv.getY(i) / H + 0.5);
    }
    return { pocket, flapGeo };
  }, []);

  const onTap = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 8) return;
    e.stopPropagation();
    openEnvelope();
  };

  useFrame((st) => {
    const t = st.clock.elapsedTime;
    const { envelopeOpen, reduced } = useStory.getState();
    if (envelopeOpen && openedAt.current === null) openedAt.current = reduced ? t - 10 : t;
    if (!envelopeOpen) openedAt.current = null;
    const o = openedAt.current === null ? -1 : t - openedAt.current;

    const r = root.current;
    if (!r) return;
    const spinIn = easeInOut(seg(o, 0, 1.1));
    r.position.set(HERO[0], HERO[1] + Math.sin(t * 0.9) * 0.08 + spinIn * 0.15, HERO[2]);
    r.rotation.y = (o < 0 ? Math.sin(t * 0.5) * 0.25 : spinIn * Math.PI * 2) + spin.current.yaw;
    r.rotation.x = spin.current.pitch - 0.08;
    r.rotation.z = o < 0 ? Math.sin(t * 0.7) * 0.03 : 0;

    if (flap.current) flap.current.rotation.x = -Math.PI * 0.96 * easeOut(seg(o, 1.0, 2.0));
    const rise = easeInOut(seg(o, 1.9, 3.1));
    const forward = easeInOut(seg(o, 2.9, 3.9));
    if (letter.current) {
      letter.current.position.set(0, -0.05 + rise * 1.35 - forward * 0.55, 0.01 + forward * 1.1);
      letter.current.scale.setScalar(1 + forward * 0.18);
      letter.current.rotation.x = -forward * 0.08;
    }
    if (body.current) body.current.position.y = -forward * 0.35;
    if (glow.current) {
      const m = glow.current.material as THREE.MeshBasicMaterial;
      m.opacity = seg(o, 1.8, 3.4) * (0.75 + Math.sin(t * 2) * 0.1);
    }
  });

  return (
    <group visible={near}>
      <group ref={root}>
        <group ref={body}>
          {/* back + inner lining */}
          <mesh castShadow onClick={onTap}>
            <boxGeometry args={[W, H, 0.03]} />
            <meshStandardMaterial map={paper} roughness={0.85} />
          </mesh>
          <mesh position={[0, 0, 0.016]}>
            <planeGeometry args={[W * 0.98, H * 0.98]} />
            <meshStandardMaterial map={inner} roughness={0.9} />
          </mesh>
          {/* front pocket */}
          <mesh geometry={pocket} position={[0, 0, 0.05]} onClick={onTap} castShadow>
            <meshStandardMaterial map={paper} roughness={0.8} />
          </mesh>
          {/* flap hinged on the top edge */}
          <group ref={flap} position={[0, H / 2, 0.064]}>
            <mesh geometry={flapGeo} onClick={onTap} castShadow>
              <meshStandardMaterial map={paper} roughness={0.78} side={THREE.DoubleSide} color="#f7e6d4" />
            </mesh>
            <mesh position={[0, -0.92, 0.025]} rotation-x={Math.PI / 2}>
              <cylinderGeometry args={[0.2, 0.21, 0.05, 32]} />
              <meshPhysicalMaterial color="#8d1f3c" roughness={0.35} clearcoat={0.8} />
            </mesh>
            <mesh position={[0, -0.92, 0.052]}>
              <circleGeometry args={[0.12, 32]} />
              <meshStandardMaterial color={C.roseGold} metalness={0.9} roughness={0.3} />
            </mesh>
          </group>
        </group>

        {/* the letter */}
        <group ref={letter} position={[0, -0.05, 0.01]}>
          <mesh>
            <boxGeometry args={[W * 0.9, H * 0.86, 0.008]} />
            <meshStandardMaterial map={letterTex} roughness={0.9} emissive="#fff2e0" emissiveIntensity={0.25} emissiveMap={letterTex} />
          </mesh>
          <Billboard position={[0, 0, -0.05]}>
            <mesh ref={glow} scale={[5, 4, 1]}>
              <planeGeometry />
              <meshBasicMaterial map={glowTex} color={C.champagne} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} />
            </mesh>
          </Billboard>
        </group>

        <mesh onClick={onTap} visible={false}>
          <boxGeometry args={[W + 0.6, H + 0.8, 0.8]} />
        </mesh>
      </group>
    </group>
  );
}
