import { useCallback, useEffect, useRef, useState } from "react";
import { blowThreshold, calculateRms, isBlowing } from "@/lib/blow-detection";

export type BlowStatus = "idle" | "requesting" | "listening" | "detected" | "unsupported" | "denied" | "error";

/**
 * Optional microphone breath detection for the birthday candles.
 * Audio stays in memory on this device: no recording, upload, or server request.
 */
export function useBlowDetector(onBlow: () => void) {
  const [status, setStatus] = useState<BlowStatus>("idle");
  const [level, setLevel] = useState(0);
  const cleanupRef = useRef<(() => void) | null>(null);
  const requestRef = useRef(0);
  const onBlowRef = useRef(onBlow);

  useEffect(() => {
    onBlowRef.current = onBlow;
  }, [onBlow]);

  const stop = useCallback((nextStatus: BlowStatus = "idle") => {
    requestRef.current += 1;
    cleanupRef.current?.();
    cleanupRef.current = null;
    setLevel(0);
    setStatus(nextStatus);
  }, []);

  const start = useCallback(async () => {
    stop();
    const requestId = ++requestRef.current;
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof window === "undefined" ||
      !window.isSecureContext
    ) {
      setStatus("unsupported");
      return;
    }

    setStatus("requesting");
    let stream: MediaStream | null = null;
    let context: AudioContext | null = null;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });
      if (requestId !== requestRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      context = new AudioContext();
      await context.resume();
      if (requestId !== requestRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        if (context.state !== "closed") void context.close().catch(() => undefined);
        return;
      }
      const source = context.createMediaStreamSource(stream);
      const analyser = context.createAnalyser();
      analyser.fftSize = 1024;
      analyser.smoothingTimeConstant = 0.15;
      source.connect(analyser);
      const samples = new Float32Array(analyser.fftSize);
      let running = true;
      let frame = 0;
      let baseline = 0.012;
      let blowingSince = 0;
      let lastUiUpdate = 0;
      const calibrationEnds = performance.now() + 650;

      const cleanup = () => {
        running = false;
        if (frame) cancelAnimationFrame(frame);
        source.disconnect();
        analyser.disconnect();
        stream?.getTracks().forEach((track) => track.stop());
        if (context && context.state !== "closed") void context.close().catch(() => undefined);
      };
      cleanupRef.current = cleanup;
      setStatus("listening");

      const listen = (now: number) => {
        if (!running) return;
        analyser.getFloatTimeDomainData(samples);
        const rms = calculateRms(samples);

        if (now < calibrationEnds) {
          baseline += (rms - baseline) * 0.08;
        } else if (isBlowing(rms, baseline)) {
          if (blowingSince === 0) blowingSince = now;
          if (now - blowingSince >= 320) {
            cleanup();
            cleanupRef.current = null;
            setLevel(1);
            setStatus("detected");
            onBlowRef.current();
            return;
          }
        } else {
          blowingSince = 0;
          if (rms < blowThreshold(baseline) * 0.72) baseline += (rms - baseline) * 0.02;
        }

        if (now - lastUiUpdate >= 90) {
          lastUiUpdate = now;
          setLevel(Math.min(1, rms * 3.2));
        }
        frame = requestAnimationFrame(listen);
      };
      frame = requestAnimationFrame(listen);
    } catch (error) {
      stream?.getTracks().forEach((track) => track.stop());
      if (context && context.state !== "closed") void context.close().catch(() => undefined);
      if (requestId !== requestRef.current) return;
      const name = error instanceof DOMException ? error.name : "";
      setStatus(name === "NotAllowedError" || name === "SecurityError" ? "denied" : "error");
    }
  }, [stop]);

  useEffect(() => () => {
    requestRef.current += 1;
    cleanupRef.current?.();
    cleanupRef.current = null;
  }, []);

  return { start, stop, status, level };
}
