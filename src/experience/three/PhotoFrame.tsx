import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useTexture } from "@react-three/drei";
import photo from "@/assets/her-photo.jpg.asset.json";
import { ANCHORS } from "../chapters";
import { useStory, wake } from "../store";
import { C, petalGeometry, rng, useDispose, useSceneFrame } from "./lib";
import { useDragSpin } from "./useDragSpin";

const HERO = ANCHORS.photo.hero;
const PW = 2.24;
const PH = PW * (953 / 719); // keep the original photo's proportions

function roundedRect(w: number, h: number, r: number, path: THREE.Shape | THREE.Path) {
  const x = -w / 2;
  const y = -h / 2;
  path.moveTo(x + r, y);
  path.lineTo(x + w - r, y);
  path.quadraticCurveTo(x + w, y, x + w, y + r);
  path.lineTo(x + w, y + h - r);
  path.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  path.lineTo(x + r, y + h);
  path.quadraticCurveTo(x, y + h, x, y + h - r);
  path.lineTo(x, y + r);
  path.quadraticCurveTo(x, y, x + r, y);
  return path;
}

function OrbitPetals({ count = 22 }: { count?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => petalGeometry(0.16, 0.19, 0.05, 0.04, 4), []);
  useDispose(geo);
  const data = useMemo(() => {
    const r = rng(29);
    return Array.from({ length: count }, () => ({
      a: r() * Math.PI * 2,
      rad: 1.8 + r() * 0.7,
      y: (r() - 0.5) * 3.4,
      speed: 0.12 + r() * 0.18,
      spin: r() * 2,
      s: 0.7 + r() * 0.7,
    }));
  }, [count]);
  const o = useMemo(() => new THREE.Object3D(), []);
  useSceneFrame(2, (st) => {
    const m = ref.current;
    if (!m) return;
    const t = st.clock.elapsedTime;
    data.forEach((p, i) => {
      const a = p.a + t * p.speed;
      o.position.set(Math.cos(a) * p.rad, p.y + Math.sin(t * 0.7 + p.a) * 0.15, Math.sin(a) * p.rad * 0.6);
      o.rotation.set(t * p.spin, a, Math.sin(t + p.a));
      o.scale.setScalar(p.s);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[geo, undefined, count]} castShadow>
      <meshPhysicalMaterial color={C.rose} sheen={1} sheenColor="#ffd6e0" roughness={0.5} emissive="#4a0c20" emissiveIntensity={0.4} side={THREE.DoubleSide} />
    </instancedMesh>
  );
}

export function PhotoFrame() {
  const active = useStory((s) => s.chapter === 2);
  const { spin, bind } = useDragSpin(active, { mass: 1.3, name: "photo" });
  const tex = useTexture(photo.url);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const group = useRef<THREE.Group>(null);
  const orbit = useRef<THREE.PointLight>(null);
  const reveal = useRef(0);

  const frameGeo = useMemo(() => {
    const outer = roundedRect(PW + 0.4, PH + 0.4, 0.18, new THREE.Shape()) as THREE.Shape;
    outer.holes.push(roundedRect(PW, PH, 0.1, new THREE.Path()) as THREE.Path);
    const g = new THREE.ExtrudeGeometry(outer, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 4, curveSegments: 10 });
    g.center();
    return g;
  }, []);
  useDispose(frameGeo);
  const innerGeo = useMemo(() => {
    const outer = roundedRect(PW + 0.06, PH + 0.06, 0.12, new THREE.Shape()) as THREE.Shape;
    outer.holes.push(roundedRect(PW - 0.02, PH - 0.02, 0.1, new THREE.Path()) as THREE.Path);
    return new THREE.ExtrudeGeometry(outer, { depth: 0.03, bevelEnabled: false, curveSegments: 10 });
  }, []);
  useDispose(innerGeo);

  useSceneFrame(2, (st, d) => {
    const t = st.clock.elapsedTime;
    const g = group.current;
    if (!g) return;
    const s = spin.current;
    const w = wake(2);
    reveal.current = active ? Math.min(1, reveal.current + Math.min(d, 0.05) / 2.2) : 0;
    const k = 1 - Math.pow(1 - reveal.current, 3);
    g.position.set(HERO[0], HERO[1] + Math.sin(t * 0.7) * 0.1 * w - (1 - k) * 0.6 + s.grab * 0.08, HERO[2]);
    g.rotation.set(Math.sin(t * 0.3) * 0.04 * w + s.pitch, Math.sin(t * 0.4) * 0.16 * w + s.yaw + (1 - k) * -0.9, s.roll);
    g.scale.setScalar(0.75 + k * 0.25);
    if (orbit.current) orbit.current.position.set(Math.cos(t * 0.8) * 2.2, 1.4 + Math.sin(t * 0.5) * 0.6, 1.6 + Math.sin(t * 0.8) * 0.8);
  });

  return (
    <group>
      <group ref={group} position={HERO}>
        {/* drag area: the frame and photo */}
        <mesh visible={false} {...bind}>
          <boxGeometry args={[PW + 0.6, PH + 0.6, 0.4]} />
        </mesh>
        {/* frosted back glass layer */}
        <mesh position={[0, 0, -0.18]}>
          <planeGeometry args={[PW + 0.9, PH + 0.9]} />
          <meshPhysicalMaterial color={C.softPink} roughness={0.35} transparent opacity={0.22} clearcoat={1} envMapIntensity={1.5} />
        </mesh>
        {/* the original photo, untouched by lighting */}
        <mesh position={[0, 0, -0.02]}>
          <planeGeometry args={[PW, PH]} />
          <meshBasicMaterial map={tex} toneMapped={false} />
        </mesh>
        {/* rose-gold frame */}
        <mesh geometry={frameGeo} castShadow>
          <meshStandardMaterial color={C.roseGold} metalness={1} roughness={0.22} envMapIntensity={1.6} />
        </mesh>
        <mesh geometry={innerGeo} position={[0, 0, 0.02]}>
          <meshStandardMaterial color={C.champagne} metalness={1} roughness={0.15} />
        </mesh>
        {/* front glass with reflections */}
        <mesh position={[0, 0, 0.1]}>
          <planeGeometry args={[PW, PH]} />
          <meshPhysicalMaterial color="#ffffff" roughness={0.12} metalness={0} transparent opacity={0.035} clearcoat={0.45} envMapIntensity={0.75} />
        </mesh>
        <pointLight ref={orbit} color={C.champagne} intensity={5} distance={7} decay={1.4} />
        <OrbitPetals />
      </group>
    </group>
  );
}
