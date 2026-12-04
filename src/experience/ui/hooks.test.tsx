import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, renderHook } from "@testing-library/react";
import { useStory } from "../store";
import { useAutoAdvance } from "./hooks";

describe("chapter auto-advance", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useStory.getState().restart();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("waits until the content is enabled and the reading pause has elapsed", () => {
    const { rerender } = renderHook(
      ({ enabled }) => useAutoAdvance(enabled, 1_000),
      { initialProps: { enabled: false } },
    );

    act(() => rerender({ enabled: true }));
    act(() => vi.advanceTimersByTime(999));
    expect(useStory.getState().chapter).toBe(0);

    act(() => vi.advanceTimersByTime(1));
    expect(useStory.getState().chapter).toBe(1);
  });

  it("cancels the old timer when the visitor chooses another chapter", () => {
    renderHook(() => useAutoAdvance(true, 1_000));

    act(() => vi.advanceTimersByTime(900));
    act(() => useStory.getState().goTo(3));
    act(() => vi.advanceTimersByTime(100));
    expect(useStory.getState().chapter).toBe(3);

    act(() => vi.advanceTimersByTime(899));
    expect(useStory.getState().chapter).toBe(3);
    act(() => vi.advanceTimersByTime(1));
    expect(useStory.getState().chapter).toBe(4);
  });

  it("pauses while a secret message is open and resumes after it closes", () => {
    renderHook(() => useAutoAdvance(true, 1_000));

    act(() => vi.advanceTimersByTime(900));
    act(() => useStory.getState().findSecret(0));
    act(() => vi.advanceTimersByTime(2_000));
    expect(useStory.getState().chapter).toBe(0);

    act(() => useStory.getState().closeSecret());
    act(() => vi.advanceTimersByTime(999));
    expect(useStory.getState().chapter).toBe(0);
    act(() => vi.advanceTimersByTime(1));
    expect(useStory.getState().chapter).toBe(1);
  });
});
