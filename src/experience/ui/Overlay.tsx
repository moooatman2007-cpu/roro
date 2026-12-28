import { Button } from "@/components/ui/button";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { AudioLines, ChevronLeft, ChevronRight, HeartPulse, Music, Music2, Play, Volume2, VolumeX, X } from "lucide-react";
import { secrets, ui } from "@/content/messages";
import { audio } from "@/lib/audio";
import { CHAPTER_LABELS, CHAPTERS, REVEAL_DELAY } from "../chapters";
import { useStory } from "../store";
import { CakePanel, CakeTitle, CosmicPanel, DreamPanel, EnvelopePanel, GiftPanel, PhotoPanel, StarProgress } from "./Panels";
import { useAudio } from "./hooks";
import { cn } from "@/lib/utils";

const ROMAN = ["I", "II", "III", "IV", "V", "VI"];
const DIALOG_FOCUSABLE = 'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function SoundControls() {
  const { music, sfx, muted } = useAudio();
  const btn = "veil flex h-11 w-11 items-center justify-center rounded-full text-champagne transition-transform active:scale-90";
  return (
    <div className="flex gap-1">
      <Button variant="ghost"
        type="button"
        className={cn(btn, muted && "opacity-50")}
        aria-pressed={music}
        aria-label={music ? ui.music.on : ui.music.off}
        title={music ? ui.music.on : ui.music.off}
        onClick={() => {
          audio.unlock();
          audio.toggleMusic();
        }}
      >
        {music ? <Music size={19} className="animate-bounce-soft" /> : <Music2 size={19} className="opacity-60" />}
      </Button>
      <Button variant="ghost" type="button" className={cn(btn, !sfx && "opacity-40")} aria-pressed={sfx} aria-label={sfx ? ui.sfx.on : ui.sfx.off} title={sfx ? ui.sfx.on : ui.sfx.off} onClick={() => audio.setSfx(!sfx)}>
        <AudioLines size={19} />
      </Button>
      <Button variant="ghost" type="button" className={btn} aria-pressed={muted} aria-label={muted ? ui.mute.on : ui.mute.off} title={muted ? ui.mute.on : ui.mute.off} onClick={() => audio.setMuted(!muted)}>
        {muted ? <VolumeX size={19} /> : <Volume2 size={19} />}
      </Button>
    </div>
  );
}

function SecretChip() {
  const found = useStory((s) => s.found.length);
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <Button variant="ghost"
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={`الرسائل السرية: ${found} من ${secrets.length}`}
        aria-expanded={open}
        aria-controls="secret-help"
        className="veil flex h-11 items-center gap-1.5 rounded-full px-3 text-sm text-champagne"
      >
        <span className="animate-twinkle">✦</span>
        <span className="font-latin text-base lining-nums">
          {found}/{secrets.length}
        </span>
      </Button>
      {open && (
        <div id="secret-help" className="veil animate-fade-up absolute top-13 left-0 w-56 rounded-lg p-3 text-center text-xs leading-6 text-warm-white">
          <p className="mb-2 font-display text-sm text-champagne">{ui.secretsQuestion}</p>
          <StarProgress />
          <p className="mt-2">{ui.secretsHow}</p>
        </div>
      )}
    </div>
  );
}

function SecretCard() {
  const id = useStory((s) => s.activeSecret);
  const found = useStory((s) => s.found.length);
  const close = useStory((s) => s.closeSecret);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (id === null) return;

    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const dialog = dialogRef.current;
    const initialFocus = dialog?.querySelector<HTMLElement>("[data-secret-close]") ?? dialog;
    initialFocus?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
        return;
      }
      if (event.key !== "Tab" || !dialog) return;

      const items = Array.from(dialog.querySelectorAll<HTMLElement>(DIALOG_FOCUSABLE))
        .filter((item) => item.getClientRects().length > 0);
      if (items.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }

      const first = items[0]!;
      const last = items[items.length - 1]!;
      if (!dialog.contains(document.activeElement)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      } else if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || document.activeElement === dialog)) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      if (previouslyFocused?.isConnected) previouslyFocused.focus();
    };
  }, [id, close]);

  if (id === null) return null;
  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-background/55 px-6" onClick={close}>
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="secret-dialog-title"
        aria-describedby="secret-dialog-message"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        key={id}
        className="birthday-secret-card luxe-card secret-reveal relative w-full max-w-sm rounded-[1.6rem] px-6 pt-8 pb-6 text-center"
      >
        <Button variant="ghost" type="button" data-secret-close onClick={close} aria-label="قفلي" className="absolute top-3 left-3 flex h-10 w-10 items-center justify-center rounded-full text-champagne/70">
          <X size={18} />
        </Button>
        <p className="animate-twinkle text-3xl text-champagne">✦</p>
        <h2 id="secret-dialog-title" className="mt-2 text-xs tracking-wide text-muted-foreground">
          {ui.secretLabel} · <span className="lining-nums">{found}</span> من {secrets.length}
        </h2>
        <p id="secret-dialog-message" className="mt-4 font-display text-2xl leading-relaxed text-warm-white">{secrets[id]}</p>
        <Button variant="ghost" type="button" onClick={close} className="mt-6 min-h-11 rounded-full border border-champagne/30 px-6 text-sm text-champagne">
          {ui.secretClose}
        </Button>
      </div>
    </div>
  );
}

function Nav() {
  const chapter = useStory((s) => s.chapter);
  const maxVisited = useStory((s) => s.maxVisited);
  const { prev, goTo } = useStory.getState();
  return (
    <nav
      aria-label="اختاري أي مشهد من الهدية"
      className="flex flex-col items-center justify-center gap-2 px-3 pt-2 pb-[max(env(safe-area-inset-bottom),14px)]"
    >
      <div className="flex items-center justify-center gap-3">
        <Button
          variant="ghost"
          type="button"
          onClick={prev}
          disabled={chapter === 0}
          aria-label="المشهد اللي فات"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-champagne/80 transition-opacity disabled:opacity-0"
        >
          <ChevronRight size={22} />
        </Button>
        <div className="flex items-center justify-center gap-1.5 rounded-full border border-champagne/15 bg-background/35 px-2 py-1.5">
          {CHAPTERS.map((id, i) => (
            <Button
              variant="ghost"
              key={id}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`افتحي المشهد ${i + 1}: ${CHAPTER_LABELS[id]}`}
              title={CHAPTER_LABELS[id]}
              aria-current={i === chapter ? "step" : undefined}
              className={cn(
                "flex h-8 min-w-8 items-center justify-center rounded-full px-2 font-latin text-xs transition-all duration-300",
                i === chapter
                  ? "bg-champagne text-background shadow-[0_0_18px_oklch(0.88_0.055_80_/_0.3)]"
                  : "text-champagne/65 hover:bg-champagne/10 hover:text-champagne",
              )}
            >
              {ROMAN[i]}
            </Button>
          ))}
        </div>
      </div>
      {maxVisited > chapter && (
        <Button
          variant="ghost"
          type="button"
          onClick={() => goTo(maxVisited)}
          className="veil flex min-h-9 items-center gap-2 rounded-full border border-champagne/25 px-4 py-1 text-xs text-champagne shadow-[0_0_18px_rgba(242,208,144,0.08)]"
        >
          <Play size={14} fill="currentColor" /> استكمال من آخر مكان
        </Button>
      )}
    </nav>
  );
}
const PANELS = [DreamPanel, EnvelopePanel, PhotoPanel, GiftPanel, CakePanel, CosmicPanel];

export function Overlay() {
  const chapter = useStory((s) => s.chapter);
  const mode = useStory((s) => s.mode);
  const reduced = useStory((s) => s.reduced);
  const Panel = PANELS[chapter]!;
  const arrive = reduced || mode === "css" ? 300 : REVEAL_DELAY.chapterArrive * 1000;
  // Skip the arrival delay on the very first chapter.
  const delay = chapter === 0 ? 1200 : arrive;

  return (
    <div data-story-chapter={chapter} className="pointer-events-none fixed inset-0 z-20 flex flex-col">
      <header className="pointer-events-auto flex flex-wrap items-start justify-between gap-x-2 px-4 pt-[max(env(safe-area-inset-top),14px)]">
        <div className="flex flex-wrap items-center gap-2">
          <SoundControls />
          <Button
            asChild
            variant="ghost"
            className="veil flex h-11 items-center gap-2 rounded-full border border-champagne/30 bg-background/55 px-3 text-xs font-semibold text-champagne shadow-[0_5px_22px_#0004] transition-all hover:border-champagne/65 hover:bg-champagne/10 sm:px-4 sm:text-sm"
          >
            <a href="/clinic/index.html" aria-label="ادخلي عيادة د. رورو مباشرة">
              <HeartPulse size={17} />
              <span>عيادة د. رورو</span>
            </a>
          </Button>
        </div>
        <p key={chapter} dir="ltr" className="chapter-label animate-fade-up mt-3.5 font-latin text-[0.62rem] text-champagne/75 uppercase italic">
          {ROMAN[chapter]} · {CHAPTER_LABELS[CHAPTERS[chapter]!]}
        </p>
        <SecretChip />
      </header>

      {CHAPTERS[chapter] === "cake" && (
        <div key="cake-title" className="birthday-cake-title mt-3 px-4">
          <CakeTitle />
        </div>
      )}

      <div className="min-h-8 flex-1" />

      <section
        key={chapter}
        aria-live="polite"
        className="story-panel animate-fade-up pointer-events-auto mx-auto w-full max-w-md overflow-y-auto px-4"
        style={{ "--delay": `${delay}ms` } as CSSProperties}
      >
        <Panel />
      </section>

      <div className="pointer-events-auto mx-auto w-full max-w-md">
        <Nav />
      </div>

      <SecretCard />
    </div>
  );
}

export function Loader() {
  return (
    <div className="fixed inset-0 z-30 flex flex-col items-center justify-center gap-5 bg-background">
      <div className="flex items-center gap-3">
        <span className="gold-rule w-12" />
        <span className="animate-twinkle text-2xl text-champagne">✦</span>
        <span className="gold-rule w-12" />
      </div>
      <p className="animate-fade-up font-display text-lg text-champagne/90">لحظة واحدة...</p>
    </div>
  );
}
