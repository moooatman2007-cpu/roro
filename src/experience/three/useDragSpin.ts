import { useEffect, useMemo, useRef } from "react";
import type { ThreeEvent } from "@react-three/fiber";
import { useFrame } from "@react-three/fiber";
import { damp } from "./lib";

const TAU = Math.PI * 2;
/** Feel of the drag. Higher STIFF = follows the finger more tightly; DAMP < 2*sqrt(STIFF) = slight overshoot. */
const STIFF = 42;
const DAMP = 10;
const FRICTION = 2.3; // how fast a flick slows down
const YAW_PER_PX = 0.011;
const PITCH_PER_PX = 0.005;
const MAX_FLING = 9; // rad/s
const MAX_PITCH = 0.45;

export type SpinState = {
  /** Rotation the object should add, already smoothed by the spring. */
  yaw: number;
  pitch: number;
  /** Small lean in the direction of the spin, for a sense of weight. */
  roll: number;
  /** 0..1 eased "being held" amount (use it for a tiny lift). */
  grab: number;
  target: number;
  targetPitch: number;
  vel: number;
  pvel: number;
  fling: number;
  down: boolean;
  id: number;
  lastX: number;
  lastY: number;
  lastT: number;
};

/**
 * Drag a 3D object to spin it. The drag only starts on the object itself (spread `bind`
 * on its meshes), so the rest of the screen keeps working normally. The object follows the
 * finger through a spring, so it lags a little, overshoots softly and coasts after a flick.
 * `mass` > 1 feels heavier.
 */
export function useDragSpin(active: boolean, { mass = 1, name }: { mass?: number; name?: string } = {}) {
  const state = useRef<SpinState>({
    yaw: 0,
    pitch: 0,
    roll: 0,
    grab: 0,
    target: 0,
    targetPitch: 0,
    vel: 0,
    pvel: 0,
    fling: 0,
    down: false,
    id: -1,
    lastX: 0,
    lastY: 0,
    lastT: 0,
  });
  const activeRef = useRef(active);
  activeRef.current = active;

  useEffect(() => {
    const s = state.current;
    if (import.meta.env.DEV && name) {
      const w = window as unknown as { __spins?: Record<string, SpinState> };
      (w.__spins ??= {})[name] = s;
    }
    const onMove = (e: PointerEvent) => {
      if (!s.down || e.pointerId !== s.id) return;
      const now = performance.now();
      const dx = e.clientX - s.lastX;
      const dy = e.clientY - s.lastY;
      const dts = Math.max(0.008, (now - s.lastT) / 1000);
      s.lastX = e.clientX;
      s.lastY = e.clientY;
      s.lastT = now;
      s.target += dx * YAW_PER_PX;
      s.targetPitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, s.targetPitch + dy * PITCH_PER_PX));
      s.fling = s.fling * 0.5 + ((dx * YAW_PER_PX) / dts) * 0.5;
    };
    const onUp = (e: PointerEvent) => {
      if (!s.down || e.pointerId !== s.id) return;
      s.down = false;
      if (performance.now() - s.lastT > 90) s.fling = 0;
      s.fling = Math.max(-MAX_FLING, Math.min(MAX_FLING, s.fling));
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      if (import.meta.env.DEV && name) {
        const w = window as unknown as { __spins?: Record<string, SpinState> };
        if (w.__spins?.[name] === s) delete w.__spins[name];
      }
    };
  }, [name]);

  useEffect(() => {
    if (!active) state.current.down = false;
  }, [active]);

  useFrame((_, delta) => {
    if (!activeRef.current) return;
    const s = state.current;
    const dt = Math.min(delta, 0.05);
    const k = STIFF / mass;
    const c = DAMP / Math.sqrt(mass);
    if (!s.down) {
      s.target += s.fling * dt;
      s.fling *= Math.exp(-(FRICTION / Math.sqrt(mass)) * dt);
      s.targetPitch *= Math.exp(-2.5 * dt);
    }
    s.vel += (k * (s.target - s.yaw) - c * s.vel) * dt;
    s.yaw += s.vel * dt;
    s.pvel += (k * (s.targetPitch - s.pitch) - c * s.pvel) * dt;
    s.pitch += s.pvel * dt;
    s.roll = damp(s.roll, Math.max(-0.16, Math.min(0.16, -s.vel * 0.035)), 5, dt);
    s.grab = damp(s.grab, s.down ? 1 : 0, 9, dt);
  });

  return useMemo(
    () => ({
      spin: state,
      /** Spread on the object's meshes: starts a drag only when the finger lands on it. */
      bind: {
        onPointerDown: (e: ThreeEvent<PointerEvent>) => {
          if (!activeRef.current) return;
          const s = state.current;
          s.down = true;
          s.id = e.pointerId;
          s.lastX = e.nativeEvent.clientX;
          s.lastY = e.nativeEvent.clientY;
          s.lastT = performance.now();
          s.fling = 0;
        },
      },
      /** Turn back to face the camera by the shortest way (before an opening animation). */
      faceFront: () => {
        const s = state.current;
        s.down = false;
        s.fling = 0;
        s.target = Math.round(s.yaw / TAU) * TAU;
        s.targetPitch = 0;
      },
      /** Gentle self-rotation that the spring smooths (paused while she holds it). */
      drift: (radPerSec: number, dt: number) => {
        const s = state.current;
        if (!s.down) s.target += radPerSec * dt * (1 - s.grab);
      },
    }),
    [],
  );
}
