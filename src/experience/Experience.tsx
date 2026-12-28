import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from "react";
import { CssStage } from "./fallback/CssStage";
import { detectQuality, hasWebGL } from "./quality";
import { useStory, type Quality } from "./store";
import { Loader, Overlay } from "./ui/Overlay";
import { audio } from "@/lib/audio";
import { consumeFreshBirthdayEntry } from "@/lib/birthday-entry";

const Scene = lazy(() => import("./three/Scene"));

class SceneBoundary extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override componentDidCatch(error: unknown) {
    console.error("3D scene failed, using CSS version", error);
    this.props.onError();
  }
  override render() {
    return this.state.failed ? null : this.props.children;
  }
}

export function Experience() {
  const mode = useStory((s) => s.mode);
  const setMode = useStory((s) => s.setMode);
  const [try3d, setTry3d] = useState<boolean | null>(null);

  useEffect(() => {
    const { setReduced, setQuality, goTo } = useStory.getState();
    const entry = consumeFreshBirthdayEntry(window.location.search);
    if (entry.startsFresh) {
      // A birthday-code visit is a brand-new gift reveal, not an automatic resume.
      useStory.getState().restart();
      const cleanUrl = `${window.location.pathname}${entry.cleanedSearch}${window.location.hash}`;
      window.history.replaceState(window.history.state, "", cleanUrl);
    } else {
      useStory.setState({ chapterChangedAt: performance.now() });
    }

    // Keep the experience in sync if the visitor changes their OS motion preference mid-session.
    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncReducedMotion = () => setReduced(motionPreference.matches);
    syncReducedMotion();
    motionPreference.addEventListener("change", syncReducedMotion);

    const params = new URLSearchParams(entry.cleanedSearch);
    const q = params.get("quality");
    setQuality(q === "low" || q === "mid" || q === "high" ? (q as Quality) : detectQuality());
    const ok = hasWebGL() && !params.has("css");
    setTry3d(ok);
    if (!ok) setMode("css");
    const ch = Number(params.get("chapter"));
    if (ch > 0) goTo(ch);
    if (import.meta.env.DEV) Object.assign(window, { __story: useStory, __audio: audio });
    // If 3D takes too long to start, show the CSS version instead of waiting forever.
    const id = window.setTimeout(() => {
      if (useStory.getState().mode === "loading") setMode("css");
    }, 30000);
    return () => {
      motionPreference.removeEventListener("change", syncReducedMotion);
      window.clearTimeout(id);
    };
  }, [setMode]);

  return (
    <div dir="rtl" className="fixed inset-0 overflow-hidden bg-background">
      {try3d && mode !== "css" && (
        <SceneBoundary onError={() => setMode("css")}>
          <Suspense fallback={null}>
            <Scene />
          </Suspense>
        </SceneBoundary>
      )}
      {mode === "css" && <CssStage />}
      {mode !== "loading" && <Overlay />}
      {mode === "loading" && <Loader />}
    </div>
  );
}
