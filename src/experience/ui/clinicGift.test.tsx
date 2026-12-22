import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { finalLetter } from "@/content/messages";
import { useStory } from "../store";
import { CosmicPanel } from "./Panels";

const clinicLink = () => document.querySelector<HTMLAnchorElement>('a[href="/clinic/index.html"]');
const advance = (ms: number) => act(() => vi.advanceTimersByTime(ms));

describe("final clinic gift", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useStory.getState().restart();
    useStory.setState({ chapter: 5, heartFormed: false, reduced: false, found: [] });
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("waits for Typed completion, signature and the existing end delay", () => {
    render(<CosmicPanel />);
    advance(10_000);
    expect(clinicLink()).toBeNull();
    act(() => useStory.getState().setHeartFormed());
    advance(800);
    advance(500);
    expect(clinicLink()).toBeNull();
    expect(screen.queryByText(finalLetter.signature)).not.toBeInTheDocument();

    // Exercise the actual typewriter, not a mocked completion callback.
    for (let step = 0; step < 2_000 && !screen.queryByText(finalLetter.signature); step++) {
      expect(clinicLink()).toBeNull();
      act(() => vi.advanceTimersToNextTimer());
    }
    expect(screen.getByText(finalLetter.signature)).toBeInTheDocument();
    expect(clinicLink()).toBeNull();
    advance(1_799);
    expect(clinicLink()).toBeNull();
    advance(1);
    expect(clinicLink()).toHaveAttribute("href", "/clinic/index.html");
    expect(clinicLink()).not.toHaveAttribute("target");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText(/مكانك في هدية رُقيّة محفوظ تلقائيًا/)).toBeInTheDocument();
    expect(screen.queryByText(finalLetter.signature)).not.toBeInTheDocument();
    expect(useStory.getState().found).toEqual([]);
    fireEvent.click(screen.getByRole("button", { name: "ارجعي للرسالة الأخيرة" }));
    expect(useStory.getState().chapter).toBe(5);
    expect(clinicLink()).toBeNull();
    expect(screen.getByText(finalLetter.signature)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "افتحي شاشة هدية العيادة" }));
    expect(clinicLink()).toHaveAttribute("href", "/clinic/index.html");
  });

  it("keeps the gift after signature and end with reduced motion and no stars", () => {
    useStory.setState({ heartFormed: true, reduced: true, mode: "css" });
    render(<CosmicPanel />);
    advance(200);
    expect(clinicLink()).toBeNull();
    advance(200);
    expect(screen.getByText(finalLetter.signature)).toBeInTheDocument();
    expect(clinicLink()).toBeNull();
    advance(199);
    expect(clinicLink()).toBeNull();
    advance(1);
    expect(clinicLink()).toHaveAttribute("href", "/clinic/index.html");
    expect(useStory.getState().found).toEqual([]);
  });

  it("lets the static clinic return to the same site's birthday home", () => {
    const html = readFileSync("public/clinic/index.html", "utf8");
    const clinic = new DOMParser().parseFromString(html, "text/html");
    const back = clinic.querySelector("header a.birthday-return");
    expect(back?.getAttribute("href")).toBe("/");
    expect(back?.hasAttribute("target")).toBe(false);
  });
});