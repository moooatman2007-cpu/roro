import { useMemo, useRef } from "react";
import * as THREE from "three";
import { Billboard } from "@react-three/drei";
import type { ThreeEvent } from "@react-three/fiber";
import { ANCHORS } from "../chapters";
import { useStory, wake } from "../store";
import { C, easeInOut, glowTexture, letterTexture, paperTexture, seg, springy, useDispose, useSceneFrame } from "./lib";
import { useDragSpin } from "./useDragSpin";

const HERO = ANCHORS.envelope.hero;
const W = 2.6;
const H = 1.7;
const SEAL_Y = H / 2 - 0.92;

/**
 * Opening, in seconds after the tap:
 * 0–0.35 a small press · 0.2–1.2 turns to face her and lifts · 0.9 the wax seal cracks and falls ·
 * 1.15–2.3 the flap swings open on its hinge · 2.1–3.3 the letter slides out · 3.2–4.2 it comes forward.
 */
export function Envelope() {
  const open = useStory((s) => s.envelopeOpen);
  const active = useStory((s) => s.chapter === 1 && !s.envelopeOpen);
  const openEnvelope = useStory((s) => s.openEnvelope);
  const { spin, bind, faceFront } = useDragSpin(active, { mass: 1.1, name: "envelope" });
  const root = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const flap = useRef<THREE.Group>(null);
  const letter = useRef<THREE.Group>(null);
  const sealL = useRef<THREE.Group>(null);
  const sealR = useRef<THREE.Group>(null);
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
    for (const g of [pocket, flapGeo]) {
      const uv = g.attributes["uv"] as THREE.BufferAttribute;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / W + 0.5, uv.getY(i) / H + 0.5);
    }
    return { pocket, flapGeo };
  }, []);
  useDispose(pocket);
  useDispose(flapGeo);

  const onTap = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 8 || useStory.getState().chapter !== 1) return;
    e.stopPropagation();
    openEnvelope();
  };

  useSceneFrame(1, (st) => {
    const t = st.clock.elapsedTime;
    const { envelopeOpen, reduced } = useStory.getState();
    if (envelopeOpen && openedAt.current === null) {
      openedAt.current = reduced ? t - 10 : t;
      faceFront();
    }
    if (!envelopeOpen) openedAt.current = null;
    const o = openedAt.current === null ? -1 : t - openedAt.current;
    const s = spin.current;
    const w = wake(1);

    const r = root.current;
    if (!r) return;
    const press = o < 0 ? 0 : Math.sin(Math.PI * seg(o, 0, 0.35));
    const lift = easeInOut(seg(o, 0.2, 1.2));
    const idle = 1 - lift;
    r.position.set(HERO[0], HERO[1] + Math.sin(t * 0.9) * 0.08 * w * idle + lift * 0.18 - press * 0.05 + s.grab * 0.1, HERO[2]);
    r.rotation.set(s.pitch - 0.08 * idle, Math.sin(t * 0.5) * 0.25 * w * idle + s.yaw, Math.sin(t * 0.7) * 0.03 * w * idle + s.roll);
    r.scale.set(1 + press * 0.02, 1 - press * 0.04, 1);

    // wax seal cracks in two and the halves fall away
    const crack = seg(o, 0.9, 2.3);
    const fade = Math.max(0.0001, 1 - seg(o, 1.8, 2.3));
    if (sealL.current && sealR.current) {
      sealL.current.position.set(-crack * 0.22, SEAL_Y - crack * crack * 1.3, 0.09 + crack * 0.25);
      sealL.current.rotation.set(crack * 0.8, 0, crack * 1.3);
      sealR.current.position.set(crack * 0.26, SEAL_Y - crack * crack * 1.5, 0.09 + crack * 0.2);
      sealR.current.rotation.set(crack * 0.6, 0, -crack * 1.6);
      sealL.current.scale.setScalar(fade);
      sealR.current.scale.setScalar(fade);
    }

    if (flap.current) flap.current.rotation.x = -Math.PI * 1.05 * springy(seg(o, 1.15, 2.3));
    const rise = easeInOut(seg(o, 2.1, 3.3));
    const forward = easeInOut(seg(o, 3.2, 4.2));
    if (letter.current) {
      letter.current.position.set(Math.sin(rise * Math.PI) * 0.03, -0.05 + rise * 1.35 - forward * 0.55, 0.03 + forward * 1.1);
      letter.current.scale.setScalar(1 + forward * 0.18);
      letter.current.rotation.set(-forward * 0.08, 0, Math.sin(rise * Math.PI * 2) * 0.025 * (1 - forward));
    }
    if (body.current) body.current.position.y = -forward * 0.35;
    if (glow.current) {
      const m = glow.current.material as THREE.MeshBasicMaterial;
      m.opacity = seg(o, 2.0, 3.6) * (0.75 + Math.sin(t * 2) * 0.1);
    }
  });

  const wax = <meshPhysicalMaterial color="#8d1f3c" roughness={0.35} clearcoat={0.8} />;
  const gold = <meshStandardMaterial color={C.roseGold} metalness={0.9} roughness={0.3} />;

  return (
    <group>
      <group ref={root} position={HERO}>
        <group ref={body}>
          {/* back + inner lining */}
          <mesh castShadow onClick={onTap} {...bind}>
            <boxGeometry args={[W, H, 0.03]} />
            <meshStandardMaterial map={paper} roughness={0.85} />
          </mesh>
          <mesh position={[0, 0, 0.016]}>
            <planeGeometry args={[W * 0.98, H * 0.98]} />
            <meshStandardMaterial map={inner} roughness={0.9} />
          </mesh>
          {/* front pocket */}
          <mesh geometry={pocket} position={[0, 0, 0.05]} onClick={onTap} {...bind} castShadow>
            <meshStandardMaterial map={paper} roughness={0.8} />
          </mesh>
          {/* flap hinged on the top edge */}
          <group ref={flap} position={[0, H / 2, 0.064]}>
            <mesh geometry={flapGeo} onClick={onTap} {...bind} castShadow>
              <meshStandardMaterial map={paper} roughness={0.78} side={THREE.DoubleSide} color="#f7e6d4" />
            </mesh>
          </group>
          {/* wax seal in two halves, so it can crack open */}
          <group ref={sealL} position={[0, SEAL_Y, 0.09]}>
            <mesh rotation-x={Math.PI / 2}>
              <cylinderGeometry args={[0.2, 0.21, 0.05, 24, 1, false, Math.PI, Math.PI]} />
              {wax}
            </mesh>
            <mesh position={[0, 0, 0.027]}>
              <circleGeometry args={[0.12, 24, Math.PI / 2, Math.PI]} />
              {gold}
            </mesh>
          </group>
          <group ref={sealR} position={[0, SEAL_Y, 0.09]}>
            <mesh rotation-x={Math.PI / 2}>
              <cylinderGeometry args={[0.2, 0.21, 0.05, 24, 1, false, 0, Math.PI]} />
              {wax}
            </mesh>
            <mesh position={[0, 0, 0.027]}>
              <circleGeometry args={[0.12, 24, -Math.PI / 2, Math.PI]} />
              {gold}
            </mesh>
          </group>
        </group>

        {/* the letter */}
        <group ref={letter} position={[0, -0.05, 0.03]} visible={open}>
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

        <mesh onClick={onTap} {...bind} visible={false}>
          <boxGeometry args={[W + 0.6, H + 0.8, 0.8]} />
        </mesh>
      </group>
    </group>
  );
}
