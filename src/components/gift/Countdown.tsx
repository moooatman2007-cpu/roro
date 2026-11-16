import { useEffect, useState } from "react";
import { getBirthdayStatus, type BirthdayStatus } from "@/lib/birthday";

const UNITS = [
  ["days", "يوم"],
  ["hours", "ساعة"],
  ["minutes", "دقيقة"],
  ["seconds", "ثانية"],
] as const;

export function Countdown() {
  // Computed on the client only, so the server never renders a stale time.
  const [status, setStatus] = useState<BirthdayStatus | null>(null);

  useEffect(() => {
    const tick = () => setStatus(getBirthdayStatus(new Date()));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  if (!status) return <div className="h-28" aria-hidden />;

  if (status.kind === "celebrate") {
    return status.isToday ? (
      <p className="glass mx-auto w-fit rounded-full px-6 py-3 font-display text-lg text-champagne">
        النهارده عيد ميلادك 🎂
      </p>
    ) : null;
  }

  return (
    <div role="timer" aria-live="off" className="mx-auto w-full max-w-sm">
      <p className="mb-4 text-center text-base text-muted-foreground">باقي على عيد ميلادك</p>
      <div className="grid grid-cols-4 gap-2" dir="rtl">
        {UNITS.map(([key, label]) => (
          <div key={key} className="glass flex flex-col items-center rounded-2xl py-3">
            <span className="font-latin text-3xl leading-none font-semibold text-champagne tabular-nums lining-nums">
              {String(status[key]).padStart(2, "0")}
            </span>
            <span className="mt-1.5 text-xs text-muted-foreground">{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
