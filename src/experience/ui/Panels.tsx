import { Button } from "@/components/ui/button";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, Gift, Mic, MicOff, Pause, RotateCcw, Sparkles } from "lucide-react";
import { birthday, clinicGift, finalLetter, giftMessage, letterPages, opening, photoMessages, secrets, ui } from "@/content/messages";
import { audio } from "@/lib/audio";
import { fireConfetti } from "@/lib/confetti";
import { REVEAL_DELAY } from "../chapters";
import { useStory } from "../store";
import { useAudio, useAutoAdvance, useDelayed } from "./hooks";
import { useBlowDetector } from "./useBlowDetector";
import { Typed } from "./Typed";
import { cn } from "@/lib/utils";

const fade = (ms: number) => ({ "--delay": `${ms}ms` }) as CSSProperties;

export function Hint({ children }: { children: ReactNode }) {
  return (
    <p className="hint-pulse mx-auto w-fit max-w-full rounded-full border border-champagne/25 bg-background/40 px-5 py-2.5 text-center font-display text-base text-champagne">
      {children}
    </p>
  );
}

function Card({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  return (
    <div className={cn("veil animate-fade-up rounded-[1.6rem] px-5 py-5", className)} style={fade(delay)}>
      {children}
    </div>
  );
}

function AutoAdvanceNote() {
  return <p className="text-center text-xs text-champagne/60">هنكمل تلقائيًا للمشهد اللي بعده ✨</p>;
}

export function PrimaryButton({ children, onClick, className }: { children: ReactNode; onClick: () => void; className?: string }) {
  return (
    <Button variant="ghost"
      type="button"
      onClick={onClick}
      className={cn(
        "animate-glow-pulse bg-rose-gradient h-auto min-h-13 whitespace-normal rounded-full px-8 py-3.5 font-display text-lg font-semibold text-primary-foreground transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-champagne",
        className,
      )}
    >
      {children}
    </Button>
  );
}

function GhostButton({ children, onClick, className, pressed, disabled }: { children: ReactNode; onClick: () => void; className?: string; pressed?: boolean; disabled?: boolean }) {
  return (
    <Button variant="ghost"
      type="button"
      onClick={onClick}
      aria-pressed={pressed}
      disabled={disabled}
      className={cn(
        "flex h-auto min-h-12 whitespace-normal items-center gap-2 rounded-full border border-champagne/30 bg-background/40 px-5 py-2.5 font-display text-base text-champagne transition-transform active:scale-95 disabled:pointer-events-none disabled:opacity-50",
        className,
      )}
    >
      {children}
    </Button>
  );
}

/** Five little stars: found ones glow gold. */
export function StarProgress({ size = "md" }: { size?: "sm" | "md" }) {
  const found = useStory((s) => s.found);
  return (
    <span className={cn("inline-flex items-center", size === "sm" ? "gap-0.5" : "gap-1.5")} dir="ltr">
      {secrets.map((_, i) => {
        const on = found.includes(i);
        return (
          <span
            key={i}
            className={cn(
              "leading-none transition-all duration-700",
              size === "sm" ? "text-[0.8rem]" : "text-xl",
              on ? "star-on text-champagne" : "text-warm-white/20",
            )}
          >
            ✦
          </span>
        );
      })}
    </span>
  );
}

/* ---------- chapter 1: dream world ---------- */
export function DreamPanel() {
  const touched = useStory((s) => s.heartTouched);
  const next = useStory((s) => s.next);
  const show = useDelayed(touched, REVEAL_DELAY.heart);
  useAutoAdvance(show, 17_000);
  if (!show)
    return (
      <div className="space-y-3 text-center">
        <div className="animate-fade-up space-y-1" dir="rtl">
          <p dir="ltr" className="font-latin text-[0.62rem] uppercase tracking-[0.42em] text-champagne/75">
            A LITTLE UNIVERSE, JUST FOR
          </p>
          <h1 className="text-gold font-display text-4xl font-semibold leading-tight drop-shadow-[0_0_24px_rgba(242,167,189,0.28)] sm:text-5xl">
            رُقيّة
          </h1>
          <div className="mx-auto flex w-36 items-center gap-3 pt-1" aria-hidden="true">
            <span className="gold-rule flex-1" />
            <span className="animate-twinkle text-xs text-champagne">✦</span>
            <span className="gold-rule flex-1" />
          </div>
        </div>
        <Hint>{opening.hint}</Hint>
        <p className="text-center text-xs text-muted-foreground">{ui.dragHeart}</p>
      </div>
    );
  return (
    <div className="space-y-4 text-center">
      <Card>
        <div className="birthday-copy space-y-3 font-display text-[1.15rem] leading-[1.9] text-warm-white">
          {opening.paragraphs.map((p, i) => (
            <p key={p} className="animate-fade-up" style={fade(200 + i * 900)}>
              {p}
            </p>
          ))}
        </div>
        <p className="animate-fade-up mt-4 text-xs text-champagne/80" style={fade(2200)}>
          {ui.secretsIntro}
        </p>
      </Card>
      <div className="animate-fade-up" style={fade(2000)}>
        <PrimaryButton onClick={next}>{opening.enter}</PrimaryButton>
      </div>
    </div>
  );
}

/* ---------- chapter 2: envelope + letter pages ---------- */
export function EnvelopePanel() {
  const open = useStory((s) => s.envelopeOpen);
  const page = useStory((s) => s.letterPage);
  const setPage = useStory((s) => s.setLetterPage);
  const mode = useStory((s) => s.mode);
  const [typedPage, setTypedPage] = useState<number | null>(null);
  const show = useDelayed(open, mode === "css" ? 2 : REVEAL_DELAY.envelope);
  useEffect(() => setTypedPage(null), [page]);
  useAutoAdvance(show && page === letterPages.length - 1 && typedPage === page, 10_000);
  if (!open) return <Hint>{ui.envelopeHint}</Hint>;
  if (!show) return null;
  const current = letterPages[page]!;
  return (
    <div className="space-y-2">
      <p className="animate-fade-up text-center font-display text-sm text-champagne/85">{ui.letterHint}</p>
      <div className="paper animate-fade-up relative rounded-[1.4rem] px-5 pt-5 pb-4">
        <div key={page} className="page-in">
          <p className={cn("mb-3 text-center font-display text-lg text-burgundy", current.playful && "animate-wiggle")}>{current.title}</p>
          <div className="scroll-soft max-h-[32svh] overflow-y-auto">
            <Typed
              lines={current.paragraphs}
              resetKey={page}
              onDone={() => setTypedPage(page)}
              className="birthday-copy font-letter text-[1.15rem] leading-[1.95] text-ink"
            />
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between border-t border-ink/10 pt-3">
          <Button variant="ghost"
            type="button"
            onClick={() => setPage(page - 1)}
            disabled={page === 0}
            aria-label="الصفحة اللي فاتت"
            className="flex h-11 w-11 items-center justify-center rounded-full text-ink transition-opacity disabled:opacity-25"
          >
            <ChevronRight size={22} />
          </Button>
          <span className="font-latin text-sm text-ink/70 lining-nums">
            {page + 1} / {letterPages.length}
          </span>
          <Button variant="ghost"
            type="button"
            onClick={() => setPage(page + 1)}
            disabled={page === letterPages.length - 1}
            aria-label="قلّبي الصفحة"
            className="flex h-11 items-center gap-1 rounded-full bg-burgundy/90 px-4 text-sm text-warm-white transition-opacity disabled:opacity-25"
          >
            {ui.flip} <ChevronLeft size={18} />
          </Button>
        </div>
      </div>
      {page === letterPages.length - 1 && typedPage === page && <AutoAdvanceNote />}
    </div>
  );
}

/* ---------- chapter 3: photo ---------- */
export function PhotoPanel() {
  const idx = useStory((s) => s.photoMsg);
  const nextMsg = useStory((s) => s.nextPhotoMsg);
  const advanceToSecond = useDelayed(idx === 0, 9_000);
  const msg = photoMessages[idx]!;
  useEffect(() => {
    if (advanceToSecond && idx === 0) nextMsg();
  }, [advanceToSecond, idx, nextMsg]);
  useAutoAdvance(idx === photoMessages.length - 1, 14_000);
  return (
    <div className="space-y-3 text-center">
      <Card className="py-4">
        <div key={idx} className="space-y-2">
          {msg.paragraphs.map((p, i) => (
            <p
              key={p}
              className={cn("animate-fade-up leading-[1.85]", i === 0 ? "birthday-copy-title font-display text-xl text-champagne" : "birthday-copy text-[1.05rem] text-warm-white/90")}
              style={fade(i * 500)}
            >
              {p}
            </p>
          ))}
        </div>
      </Card>
      <div className="flex justify-center">
        <GhostButton onClick={() => (idx === 0 ? nextMsg() : useStory.getState().next())}>
          <Sparkles size={18} /> {idx === 0 ? ui.photoNext : "انتقلي للهدية"}
        </GhostButton>
      </div>
      {idx === photoMessages.length - 1 && <AutoAdvanceNote />}
    </div>
  );
}

/* ---------- chapter 4: gift ---------- */
export function GiftPanel() {
  const open = useStory((s) => s.giftOpen);
  const reset = useStory((s) => s.resetGift);
  const mode = useStory((s) => s.mode);
  const show = useDelayed(open, mode === "css" ? 1.4 : REVEAL_DELAY.gift);
  useAutoAdvance(show, 15_000);
  if (!open) return <Hint>{ui.giftHint}</Hint>;
  if (!show) return null;
  return (
    <div className="space-y-3 text-center">
      <div className="luxe-card animate-fade-up rounded-[1.6rem] px-5 py-6">
        <p className="mb-3 text-champagne">✦</p>
        <div className="birthday-copy space-y-3 font-letter text-[1.2rem] leading-[1.95] text-warm-white">
          {giftMessage.paragraphs.map((p, i) => (
            <p key={p} className="animate-fade-up" style={fade(300 + i * 1200)}>
              {p}
            </p>
          ))}
        </div>
      </div>
      <div className="animate-fade-up flex justify-center" style={fade(2400)}>
        <GhostButton onClick={reset}>
          <RotateCcw size={16} /> {ui.giftAgain}
        </GhostButton>
      </div>
      <AutoAdvanceNote />
    </div>
  );
}

/* ---------- chapter 5: cake ---------- */
export function CakeTitle() {
  return (
    <div className="text-center">
      <p dir="ltr" className="text-gold animate-fade-up font-latin text-5xl leading-none font-semibold tracking-[0.12em] lining-nums" style={fade(600)}>
        {birthday.date}
      </p>
      <p dir="ltr" className="text-gold animate-fade-up mt-1 font-latin text-4xl italic" style={fade(1100)}>
        {birthday.heading}
      </p>
      <p className="animate-fade-up mt-1 font-display text-lg text-warm-white" style={fade(1600)}>
        {birthday.greeting}
      </p>
    </div>
  );
}

/** Plays the birthday tune only when she asks for it. */
function TuneButton() {
  const { tune, muted } = useAudio();
  return (
    <GhostButton
      pressed={tune}
      className={cn("min-h-11 px-4 py-2 text-sm", tune && "border-champagne/60")}
      onClick={() => {
        audio.unlock();
        if (tune) return audio.stopTune();
        if (muted) audio.setMuted(false);
        audio.playTune();
      }}
    >
      {tune ? (
        <>
          <Pause size={15} /> {ui.tuneStop}
          <span className="eq" aria-hidden>
            <i />
            <i />
            <i />
          </span>
        </>
      ) : (
        ui.tunePlay
      )}
    </GhostButton>
  );
}

export function CakePanel() {
  const lit = useStory((s) => s.candlesLit);
  const blown = useStory((s) => s.blownCount);
  const toggle = useStory((s) => s.toggleCandles);
  const extinguish = useCallback(() => toggle(), [toggle]);
  const mic = useBlowDetector(extinguish);
  const showWishes = useDelayed(!lit && blown > 0, 1.6);
  useAutoAdvance(showWishes, 18_000);

  const manualToggle = () => {
    mic.stop();
    toggle();
  };

  return (
    <div className="space-y-3 text-center">
      {showWishes && (
        <Card className="py-4">
          <div className="birthday-copy scroll-soft max-h-[28svh] space-y-2 overflow-y-auto text-[1.05rem] leading-[1.85] text-warm-white">
            {birthday.wishes.map((w, i) => (
              <p key={w} className="animate-fade-up" style={fade(i * 900)}>
                {w}
              </p>
            ))}
          </div>
        </Card>
      )}
      <div className="flex justify-center">
        <TuneButton />
      </div>
      {lit && (
        <div className="space-y-2">
          <div className="flex justify-center">
            <GhostButton
              onClick={() => (mic.status === "listening" ? mic.stop() : void mic.start())}
              disabled={mic.status === "requesting"}
              pressed={mic.status === "listening"}
              className="px-5 text-sm"
            >
              {mic.status === "listening" ? <><MicOff size={16} /> إيقاف الميكروفون</> : <><Mic size={16} /> انفخي لإطفاء الشموع</>}
            </GhostButton>
          </div>
          {mic.status === "listening" && (
            <div className="mx-auto max-w-40 space-y-1" role="status" aria-live="polite">
              <div className="h-1.5 overflow-hidden rounded-full bg-champagne/15">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-rose to-champagne transition-[width] duration-100"
                  style={{ width: `${Math.round(mic.level * 100)}%` }}
                />
              </div>
              <p className="text-xs text-champagne/75">الميكروفون شغال… انفخي ناحية الجهاز</p>
            </div>
          )}
          {mic.status === "denied" && (
            <p className="text-xs text-rose-200/80" role="status">اسمحي للمتصفح باستخدام الميكروفون، أو استخدمي زر إطفاء الشموع باللمس.</p>
          )}
          {(mic.status === "unsupported" || mic.status === "error") && (
            <p className="text-xs text-muted-foreground" role="status">النفخ بالميكروفون مش متاح على المتصفح ده؛ زر اللمس شغال عادي.</p>
          )}
          <p className="text-[0.68rem] text-muted-foreground">الصوت بيتحلل على جهازك فقط، ومش بيتسجل أو بيتبعت.</p>
        </div>
      )}
      {mic.status === "detected" && !lit && (
        <p className="animate-fade-up text-sm text-champagne" role="status">وصلت النفخة… والشموع انطفت! ✨</p>
      )}
      <div className="flex justify-center">
        {lit ? (
          <PrimaryButton onClick={manualToggle} className="px-6 text-base leading-snug">
            {birthday.blow}
          </PrimaryButton>
        ) : (
          <GhostButton onClick={manualToggle}>{birthday.relight}</GhostButton>
        )}
      </div>
      {showWishes && <AutoAdvanceNote />}
    </div>
  );
}

/* ---------- chapter 6: cosmic heart + final letter ---------- */
export function CosmicPanel() {
  const formed = useStory((s) => s.heartFormed);
  const found = useStory((s) => s.found.length);
  const start = useDelayed(formed, 0.8);
  const [typed, setTyped] = useState(false);
  const [showClinicScreen, setShowClinicScreen] = useState(false);
  const signature = useDelayed(typed, 0.9);
  const end = useDelayed(signature, 1.8);
  const celebrated = useRef(false);

  useEffect(() => {
    if (!formed) {
      setTyped(false);
      setShowClinicScreen(false);
    }
  }, [formed]);

  useEffect(() => {
    if (!start || found !== secrets.length || celebrated.current) return;
    celebrated.current = true;
    fireConfetti(undefined, 170);
  }, [found, start]);

  useEffect(() => {
    if (end) setShowClinicScreen(true);
  }, [end]);

  const lines = [...finalLetter.paragraphs, finalLetter.closing];

  if (showClinicScreen) {
    return createPortal(
      <main
        role="dialog"
        aria-modal="true"
        aria-labelledby="clinic-gift-title"
        className="birthday-clinic-gift pointer-events-auto fixed inset-0 z-[60] flex min-h-[100dvh] items-center justify-center overflow-y-auto bg-[radial-gradient(ellipse_at_50%_0%,#293d56_0%,#111b2d_48%,#080e19_100%)] px-5 py-[max(env(safe-area-inset-top),24px)] text-center"
      >
        <div className="birthday-clinic-gift-card relative mx-auto w-full max-w-lg space-y-5 rounded-[2rem] border border-champagne/30 bg-[linear-gradient(145deg,#17263beF,#111b2df5)] px-6 py-8 shadow-[0_24px_90px_#0009] sm:px-9">
          <div aria-hidden="true" className="mx-auto flex items-center justify-center gap-3 text-champagne">
            <span className="h-px w-12 bg-gradient-to-l from-transparent to-champagne/80" />
            <Gift className="size-7" />
            <span className="h-px w-12 bg-gradient-to-r from-transparent to-champagne/80" />
          </div>
          <p className="font-latin text-[0.65rem] tracking-[0.38em] text-champagne/75" dir="ltr">
            ONE MORE LITTLE SURPRISE
          </p>
          <h1 id="clinic-gift-title" className="birthday-clinic-gift-title font-display text-3xl leading-relaxed text-gold sm:text-4xl">
            {clinicGift.title}
          </h1>
          <div className="birthday-copy space-y-3 font-letter text-lg leading-[1.95] text-warm-white/95">
            {clinicGift.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          </div>
          <div className="mx-auto h-px w-24 bg-gradient-to-r from-transparent via-champagne/70 to-transparent" />
          <Button asChild className="bg-rose-gradient h-auto min-h-14 w-full whitespace-normal rounded-full px-6 py-4 font-display text-base font-semibold text-primary-foreground shadow-[0_8px_30px_#d16b8a40] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-champagne">
            <a href={clinicGift.href}><Gift aria-hidden="true" />{clinicGift.open}</a>
          </Button>
          <p className="text-xs leading-relaxed text-champagne/65">
            مكانك في هدية رُقيّة محفوظ تلقائيًا، ولما ترجعي هتلاقي آخر مشهد وصلتي له.
          </p>
          <Button
            variant="ghost"
            type="button"
            onClick={() => setShowClinicScreen(false)}
            className="mx-auto min-h-10 rounded-full border border-champagne/25 px-5 text-xs text-champagne/80"
          >
            ارجعي للرسالة الأخيرة
          </Button>
          <div className="flex items-center justify-center gap-2 pt-1 text-xs text-champagne/75">
            <StarProgress size="sm" />
            <span className="font-latin lining-nums" dir="ltr">{found} / {secrets.length}</span>
          </div>
        </div>
      </main>,
      document.body,
    );
  }

  if (!start) return <p className="hint-pulse text-center font-latin text-sm tracking-[0.3em] text-champagne/80 italic" dir="ltr">· · ·</p>;

  return (
    <div className="space-y-3 text-center">
      <div className="luxe-card animate-fade-up rounded-[1.6rem] px-5 py-5">
        <div className="scroll-soft max-h-[26svh] overflow-y-auto">
          <Typed
            lines={lines}
            resetKey="final"
            speed={48}
            onDone={() => setTyped(true)}
            className="birthday-copy font-letter text-[1.1rem] leading-[1.9] text-warm-white"
            lineClassName={(i) => (i === lines.length - 1 ? "birthday-copy-title text-gold pt-2 font-display text-2xl" : undefined)}
          />
          {signature && <p className="signature-in mt-3 font-letter text-base text-rose italic">{finalLetter.signature}</p>}
        </div>
      </div>
      {end && (
        <div className="animate-fade-up space-y-2">
          <p className="font-display text-sm text-champagne">{ui.secretsQuestion}</p>
          <p className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
            <StarProgress size="sm" />
            <span className="font-latin lining-nums" dir="ltr">{found} / {secrets.length}</span>
          </p>
          <p className="text-xs text-muted-foreground">{found < secrets.length ? ui.secretsLeft : ui.secretsAll}</p>
          <GhostButton onClick={() => setShowClinicScreen(true)} className="min-h-11 px-5 py-2 text-sm">
            <Gift size={16} /> افتحي شاشة هدية العيادة
          </GhostButton>
        </div>
      )}
    </div>
  );
}
