import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import { Bloom, DepthOfField, EffectComposer, Vignette } from "@react-three/postprocessing";
import { useStory, type Quality } from "../store";
import { Cake3D } from "./Cake3D";
import { CosmicHeart } from "./CosmicHeart";
import { Envelope } from "./Envelope";
import { GiftBox } from "./GiftBox";
import { GlassHeart } from "./GlassHeart";
import { PhotoFrame } from "./PhotoFrame";
import { SecretStars } from "./SecretStars";
import { World } from "./World";
import { C } from "./lib";

const DPR: Record<Quality, [number, number]> = { low: [1, 1], mid: [1, 1.5], high: [1, 1.75] };
const DOWN: Record<Quality, Quality> = { high: "mid", mid: "low", low: "low" };

function Effects({ quality, focus }: { quality: Quality; focus: THREE.Vector3 }) {
  if (quality === "low") return null;
  return quality === "high" ? (
    <EffectComposer multisampling={0}>
      <DepthOfField target={focus} focalLength={0.03} bokehScale={2.4} height={480} />
      <Bloom mipmapBlur intensity={0.85} luminanceThreshold={0.62} luminanceSmoothing={0.25} radius={0.7} />
      <Vignette offset={0.28} darkness={0.78} />
    </EffectComposer>
  ) : (
    <EffectComposer multisampling={0}>
      <Bloom mipmapBlur intensity={0.8} luminanceThreshold={0.65} luminanceSmoothing={0.25} radius={0.65} />
      <Vignette offset={0.28} darkness={0.75} />
    </EffectComposer>
  );
}

/** Marks the scene ready once real frames are being drawn. */
function Ready() {
  const frames = useRef(0);
  const setMode = useStory((s) => s.setMode);
  useFrame(() => {
    frames.current++;
    if (frames.current === 3) {
      setMode("3d");
      document.querySelector("[data-scene]")?.setAttribute("data-scene-ready", "true");
    }
  });
  return null;
}

/** Losing the GPU context switches to the CSS version instead of a black screen. */
function ContextGuard() {
  const gl = useThree((s) => s.gl);
  const setMode = useStory((s) => s.setMode);
  useEffect(() => {
    const el = gl.domElement;
    const lost = (e: Event) => {
      e.preventDefault();
      setMode("css");
    };
    el.addEventListener("webglcontextlost", lost);
    return () => el.removeEventListener("webglcontextlost", lost);
  }, [gl, setMode]);
  return null;
}

export default function Scene() {
  const quality = useStory((s) => s.quality);
  const setQuality = useStory((s) => s.setQuality);
  const focus = useMemo(() => new THREE.Vector3(), []);

  return (
    <div data-scene className="fixed inset-0 touch-none">
      <Canvas
        dpr={DPR[quality]}
        shadows={quality !== "low"}
        gl={{ antialias: quality !== "low", powerPreference: "high-performance", alpha: false }}
        camera={{ fov: 50, near: 0.1, far: 600, position: [0, 3, 14] }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.05;
        }}
      >
        <color attach="background" args={[C.night]} />
        <fogExp2 attach="fog" args={["#13070f", 0.028]} />
        <PerformanceMonitor flipflops={2} onDecline={() => setQuality(DOWN[useStory.getState().quality])} />
        <ContextGuard />
        <World quality={quality} focus={focus} />
        <GlassHeart quality={quality} />
        <Envelope />
        <Suspense fallback={null}>
          <PhotoFrame />
        </Suspense>
        <GiftBox quality={quality} />
        <Cake3D quality={quality} />
        <CosmicHeart quality={quality} />
        <SecretStars />
        <Ready />
        <Effects quality={quality} focus={focus} />
      </Canvas>
    </div>
  );
}
