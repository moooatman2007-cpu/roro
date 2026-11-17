import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";

/**
 * Drag anywhere on the 3D view to spin the active object; it keeps a little
 * momentum and settles. Returns a ref whose `.yaw` / `.pitch` the object adds.
 */
export function useDragSpin(active: boolean) {
  const gl = useThree((s) => s.gl);
  const state = useRef({ yaw: 0, pitch: 0, vel: 0, down: false, lastX: 0, lastY: 0 });

  useEffect(() => {
    if (!active) return;
    const el = gl.domElement;
    const s = state.current;
    const onDown = (e: PointerEvent) => {
      s.down = true;
      s.lastX = e.clientX;
      s.lastY = e.clientY;
      s.vel = 0;
    };
    const onMove = (e: PointerEvent) => {
      if (!s.down) return;
      const dx = e.clientX - s.lastX;
      const dy = e.clientY - s.lastY;
      s.lastX = e.clientX;
      s.lastY = e.clientY;
      s.yaw += dx * 0.012;
      s.pitch = Math.max(-0.5, Math.min(0.5, s.pitch + dy * 0.006));
      s.vel = dx * 0.012;
    };
    const onUp = () => (s.down = false);
    el.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      el.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [active, gl]);

  useFrame((_, delta) => {
    const s = state.current;
    const dt = Math.min(delta, 0.05);
    if (!s.down) {
      s.yaw += s.vel;
      s.vel *= Math.exp(-4 * dt);
      s.pitch *= Math.exp(-3 * dt);
    }
  });

  return state;
}
