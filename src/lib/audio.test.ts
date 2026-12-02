import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

class Param {
  value = 0;
  setValueAtTime(v: number) { this.value = v; }
  exponentialRampToValueAtTime(v: number) { this.value = v; }
  linearRampToValueAtTime(v: number) { this.value = v; }
  cancelScheduledValues() {}
}
class Node {
  gain = new Param(); frequency = new Param(); Q = new Param(); delayTime = new Param();
  onended?: () => void;
  connect() {}
  start() {}
  stop(time?: number) { if (time === undefined) this.onended?.(); }
}
class Context {
  currentTime = 0; sampleRate = 8000; state = "running"; destination = new Node();
  createGain = () => new Node(); createDelay = () => new Node();
  createBiquadFilter = () => new Node(); createOscillator = () => new Node();
  createDynamicsCompressor = () => new Node(); createBufferSource = () => new Node();
  createBuffer = (_channels: number, length: number) => ({ getChannelData: () => new Float32Array(length) });
  suspend() { this.state = "suspended"; return Promise.resolve(); }
  resume() { this.state = "running"; return Promise.resolve(); }
}

describe("independent sound controls", () => {
  beforeEach(() => { vi.resetModules(); vi.useFakeTimers(); vi.stubGlobal("AudioContext", Context); });
  afterEach(() => { vi.clearAllTimers(); vi.useRealTimers(); vi.unstubAllGlobals(); });

  it("does not create or play sound before a user gesture", async () => {
    const { audio } = await import("./audio");
    audio.transition(); audio.swell();
    expect(audio.debug()).toMatchObject({ ctx: "none", sfxNodes: 0, tuneNodes: 0, music: false, tune: false });
  });

  it("turning effects off stops effects but leaves music playing", async () => {
    const { audio } = await import("./audio");
    audio.startMusic(); vi.advanceTimersByTime(150); audio.chime();
    expect(audio.debug().sfxNodes).toBeGreaterThan(0);
    audio.setSfx(false); audio.chime();
    expect(audio.debug()).toMatchObject({ sfxNodes: 0, music: true, scheduler: true, muted: false });
    expect(audio.debug().musicNodes).toBeGreaterThan(0);
  });

  it("mute-all stops every source, including future birthday notes and music scheduling", async () => {
    const { audio } = await import("./audio");
    audio.startMusic(); vi.advanceTimersByTime(150); audio.playTune(); audio.chime();
    expect(audio.debug().tuneNodes).toBeGreaterThan(0);
    audio.setMuted(true); vi.advanceTimersByTime(1000);
    expect(audio.debug()).toMatchObject({ ctx: "suspended", musicNodes: 0, tuneNodes: 0, sfxNodes: 0, scheduler: false, tune: false, muted: true });
  });

  it("birthday tune can be stopped independently without turning off music", async () => {
    const { audio } = await import("./audio");
    audio.startMusic(); audio.setSfx(false); audio.playTune();
    expect(audio.debug().tuneNodes).toBeGreaterThan(0);
    audio.stopTune();
    expect(audio.debug()).toMatchObject({ tuneNodes: 0, tune: false, music: true, sfx: false, muted: false });
  });
});