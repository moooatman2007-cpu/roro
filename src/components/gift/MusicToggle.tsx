import { useEffect, useState } from "react";
import { Music, VolumeX } from "lucide-react";
import { audio } from "@/lib/audio";

export function MusicToggle() {
  const [on, setOn] = useState(audio.isMusicOn());
  useEffect(() => {
    const unsub = audio.subscribe(setOn);
    return () => {
      unsub();
    };
  }, []);

  return (
    <button
      type="button"
      onClick={() => audio.toggleMusic()}
      aria-pressed={on}
      aria-label={on ? "إيقاف الموسيقى" : "تشغيل الموسيقى"}
      className="animate-fade-up glass fixed top-4 left-4 z-50 flex h-12 min-w-12 items-center justify-center gap-2 rounded-full px-3 text-champagne transition-transform active:scale-90"
    >
      {on ? <Music size={20} className="animate-bounce-soft" /> : <VolumeX size={20} />}
      <span className="text-xs font-medium">{on ? "شغالة" : "موسيقى"}</span>
    </button>
  );
}
