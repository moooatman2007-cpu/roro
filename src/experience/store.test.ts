import { beforeEach, describe, expect, it } from "vitest";
import { useStory, LAST } from "./store";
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

  it("restart returns to the first chapter and resets every interaction", () => {
    s().openEnvelope();
    s().openGift();
    s().toggleCandles();
    s().goTo(3);
    s().restart();
    expect(s()).toMatchObject({ chapter: 0, envelopeOpen: false, giftOpen: false, candlesLit: true });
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
});
