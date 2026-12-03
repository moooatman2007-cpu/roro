import { Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import { Bloom, DepthOfField, EffectComposer, Vignette } from "@react-three/postprocessing";
import { flightSeconds, useStory, type Quality } from "../store";
import { Cake3D } from "./Cake3D";
import { CosmicHeart } from "./CosmicHeart";
import { Envelope } from "./Envelope";
import { GiftBox } from "./GiftBox";
import { GlassHeart } from "./GlassHeart";
import { PhotoFrame } from "./PhotoFrame";
import { SecretStars } from "./SecretStars";
import { World } from "./World";
import { C } from "./lib";
import { ANCHORS, CHAPTERS, SECRET_OFFSETS } from "../chapters";

const DPR: Record<Quality, [number, number]> = { low: [1, 1], mid: [1, 1.5], high: [1, 1.75] };
const DOWN: Record<Quality, Quality> = { high: "mid", mid: "low", low: "low" };

function Effects({ quality, focus }: { quality: Quality; focus: THREE.Vector3 }) {
  const dream = useStory((s) => s.chapter === 0);
  if (quality === "low") return null;
  if (dream) return <EffectComposer multisampling={0}>
    <Bloom mipmapBlur intensity={0.22} luminanceThreshold={1.1} luminanceSmoothing={0.3} />
    <Vignette offset={0.3} darkness={0.45} />
  </EffectComposer>;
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

/** Small dev-only probe for actual renderer counts, without re-rendering React every frame. */
function RenderProbe() {
  const last = useRef(0);
  useFrame(({ gl, clock, scene, camera, size }, delta) => {
    if (!import.meta.env.DEV || document.hidden || clock.elapsedTime - last.current < 1) return;
    last.current = clock.elapsedTime;
    const mounted: number[] = [];
    scene.traverse((o) => { if (typeof o.userData["chapter"] === "number") mounted.push(o.userData["chapter"]); });
    const chapter = useStory.getState().chapter;
    const anchor = ANCHORS[CHAPTERS[chapter] ?? "dream"].hero;
    const project = (p: [number, number, number]) => {
      const v = new THREE.Vector3(...p).project(camera);
      return { x: (v.x + 1) * size.width / 2, y: (1 - v.y) * size.height / 2 };
    };
    const off = SECRET_OFFSETS[chapter];
    Object.assign(window, { __render: {
      calls: gl.info.render.calls, triangles: gl.info.render.triangles,
      geometries: gl.info.memory.geometries, textures: gl.info.memory.textures,
      fps: Math.round(1 / Math.max(delta, 0.001)), mounted,
      hero: project(anchor),
      star: off ? project([anchor[0] + off[0], anchor[1] + off[1], anchor[2] + off[2]]) : null,
    }});
  });
  return null;
}

/**
 * Each chapter's 3D object is mounted only while it is the current chapter or a neighbour
 * (seen during the camera flight). Further ones are unmounted, which frees their GPU memory.
 */
function Nearby({ id, children }: { id: number; children: ReactNode }) {
  const chapter = useStory((s) => s.chapter);
  const changed = useStory((s) => s.chapterChangedAt);
  const reduced = useStory((s) => s.reduced);
  const [settledAt, setSettledAt] = useState(-1);
  useEffect(() => {
    const timer = window.setTimeout(() => setSettledAt(changed), (flightSeconds(chapter, reduced) + 0.3) * 1000);
    return () => window.clearTimeout(timer);
  }, [chapter, changed, reduced]);
  const near = chapter === id || (settledAt !== changed && Math.abs(chapter - id) <= 1);
  return near ? <group userData={{ chapter: id }}>{children}</group> : null;
}

export default function Scene() {
  const quality = useStory((s) => s.quality);
  const dream = useStory((s) => s.chapter === 0);
  const setQuality = useStory((s) => s.setQuality);
  const focus = useMemo(() => new THREE.Vector3(), []);
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const change = () => setVisible(!document.hidden);
    document.addEventListener("visibilitychange", change);
    return () => document.removeEventListener("visibilitychange", change);
  }, []);

  return (
    // pan-y: a vertical swipe stays with the browser; only drags that start on an object spin it.
    <div data-scene className="fixed inset-0 touch-pan-y">
      <Canvas
        frameloop={visible ? "always" : "never"}
        dpr={DPR[quality]}
        shadows={quality !== "low"}
        gl={{ antialias: quality !== "low", powerPreference: "high-performance", alpha: false }}
        camera={{ fov: 50, near: 0.1, far: 600, position: [0, 3, 14] }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.05;
        }}
      >
        <color attach="background" args={[dream ? C.dreamNight : C.night]} />
        <fogExp2 attach="fog" args={[dream ? C.dreamNight : "#13070f", 0.028]} />
        <PerformanceMonitor flipflops={2} onDecline={() => setQuality(DOWN[useStory.getState().quality])} />
        <ContextGuard />
        <RenderProbe />
        <World quality={quality} focus={focus} />
        <Nearby id={0}>
          <GlassHeart quality={quality} />
        </Nearby>
        <Nearby id={1}>
          <Envelope />
        </Nearby>
        <Nearby id={2}>
          <Suspense fallback={null}>
            <PhotoFrame />
          </Suspense>
        </Nearby>
        <Nearby id={3}>
          <GiftBox quality={quality} />
        </Nearby>
        <Nearby id={4}>
          <Cake3D quality={quality} />
        </Nearby>
        <Nearby id={5}>
          <CosmicHeart quality={quality} />
        </Nearby>
        <SecretStars />
        <Ready />
        <Effects quality={quality} focus={focus} />
      </Canvas>
    </div>
  );
}
