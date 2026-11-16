import type { CSSProperties, ReactNode } from "react";
import { useInView } from "@/hooks/use-in-view";
import { cn } from "@/lib/utils";

type Props = {
  children: ReactNode;
  className?: string;
  delay?: number;
  /** Skip the default fade/rise — only set data-visible for custom reveal styles. */
  bare?: boolean;
  threshold?: number;
};

export function Reveal({ children, className, delay = 0, bare, threshold }: Props) {
  const [ref, visible] = useInView<HTMLDivElement>(threshold);
  return (
    <div
      ref={ref}
      data-visible={visible}
      className={cn(!bare && "reveal", className)}
      style={{ "--reveal-delay": `${delay}ms` } as CSSProperties}
    >
      {children}
    </div>
  );
}

export function SceneLabel({ children }: { children: ReactNode }) {
  return (
    <Reveal className="mb-8 flex items-center justify-center gap-3">
      <span className="gold-rule w-10" />
      <p dir="ltr" className="font-latin text-sm italic tracking-[0.28em] text-champagne/80 uppercase">
        {children}
      </p>
      <span className="gold-rule w-10" />
    </Reveal>
  );
}
