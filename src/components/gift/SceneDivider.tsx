import { ChevronDown } from "lucide-react";

export function SceneDivider() {
  return (
    <div aria-hidden className="relative z-10 flex flex-col items-center gap-2 text-champagne/60">
      <span className="h-14 w-px bg-gradient-to-b from-transparent to-champagne/50" />
      <ChevronDown size={20} className="animate-bounce-soft" />
    </div>
  );
}
