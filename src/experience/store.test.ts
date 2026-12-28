import { beforeEach, describe, expect, it, vi } from "vitest";
import { useStory, LAST, isLive } from "./store";
import { audio } from "@/lib/audio";
import { secrets } from "@/content/messages";

const s = () => useStory.getState();

describe("story flow", () => {
  beforeEach(() => s().restart());

  it("has six chapters and never goes outside them", () => {
    expect(LAST).toBe(5);
    s().prev();
    expect(s().chapter).toBe(0);
    s().goTo(99);
    expect(s().chapter).toBe(5);
  });

  it("restart returns to the first chapter and resets every interaction and secret star", () => {
    s().openEnvelope();
    s().openGift();
    s().toggleCandles();
    s().findSecret(2);
    s().goTo(4);
    s().restart();
    expect(s()).toMatchObject({
      chapter: 0,
      maxVisited: 0,
      found: [],
      activeSecret: null,
      envelopeOpen: false,
      giftOpen: false,
      candlesLit: true,
    });
  });

  it("persists a full reset so the next birthday-code entry starts at the first stage", () => {
    s().goTo(5);
    s().openEnvelope();
    s().openGift();
    s().findSecret(3);
    s().restart();

    const payload = JSON.parse(localStorage.getItem("roqaya-birthday-progress-v1") || "{}");
    expect(payload.state).toMatchObject({
      chapter: 0,
      maxVisited: 0,
      found: [],
      heartTouched: false,
      envelopeOpen: false,
      letterPage: 0,
      photoMsg: 0,
      giftOpen: false,
      candlesLit: true,
      blownCount: 0,
      heartFormed: false,
    });
  });

  it("persists the last visited chapter and interactions for automatic resume", async () => {
    s().goTo(3);
    s().openGift();
    s().findSecret(2);

    const key = "roqaya-birthday-progress-v1";
    const stored = localStorage.getItem(key);
    expect(stored).not.toBeNull();
    const payload = JSON.parse(stored || "{}");
    expect(payload.state).toMatchObject({
      chapter: 3,
      maxVisited: 3,
      giftOpen: true,
      found: [2],
    });

    useStory.setState({ chapter: 0, maxVisited: 0, giftOpen: false, found: [] });
    localStorage.setItem(key, stored || "");
    await useStory.persist.rehydrate();

    expect(s()).toMatchObject({
      chapter: 3,
      maxVisited: 3,
      giftOpen: true,
      found: [2],
    });
  });

  it("candles can be blown out and lit again", () => {
    s().toggleCandles();
    expect(s().candlesLit).toBe(false);
    s().toggleCandles();
    expect(s().candlesLit).toBe(true);
  });

  it("there are exactly five secret messages and each counts once", () => {
    expect(secrets).toHaveLength(5);
    s().findSecret(2);
    s().findSecret(2);
    s().findSecret(4);
    expect(s().found).toEqual([2, 4]);
    expect(s().activeSecret).toBe(4);
  });

  it("the photo's new-message button cycles through the photo messages", () => {
    s().nextPhotoMsg();
    expect(s().photoMsg).toBe(1);
    s().nextPhotoMsg();
    expect(s().photoMsg).toBe(0);
  });

  it("all main messages are reachable with zero secret stars", () => {
    useStory.setState({ found: [] });
    s().touchHeart();
    s().next(); s().openEnvelope();
    s().next(); s().nextPhotoMsg();
    s().next(); s().openGift();
    s().next(); s().toggleCandles();
    s().next(); s().setHeartFormed();
    expect(s()).toMatchObject({ chapter: 5, heartFormed: true, found: [], envelopeOpen: true, giftOpen: true });
  });

  it("entering the birthday chapter never starts its tune", () => {
    const tune = vi.spyOn(audio, "playTune");
    s().goTo(4);
    expect(tune).not.toHaveBeenCalled();
    tune.mockRestore();
  });

  it("an inactive chapter stops animating after the camera flight", () => {
    s().goTo(3);
    useStory.setState({ chapterChangedAt: performance.now() - 6000 });
    expect(isLive(3)).toBe(true);
    expect(isLive(2)).toBe(false);
    expect(isLive(4)).toBe(false);
    expect(isLive(0)).toBe(false);
  });
});
