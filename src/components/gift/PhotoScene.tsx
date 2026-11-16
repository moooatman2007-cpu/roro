import { useState } from "react";
import { Heart } from "lucide-react";
import photo from "@/assets/her-photo.jpg.asset.json";
import { herPhoto } from "@/content/messages";
import { Reveal, SceneLabel } from "./Reveal";

const AROUND = [
  "top-[8%] -right-5 h-4 w-5 [animation-delay:0s]",
  "top-[38%] -left-6 h-3 w-4 [animation-delay:1.2s]",
  "bottom-[14%] -right-6 h-3.5 w-4 [animation-delay:2.4s]",
  "-bottom-4 left-[22%] h-3 w-4 [animation-delay:0.6s]",
  "-top-4 left-[30%] h-3 w-3.5 [animation-delay:1.8s]",
];

export function PhotoScene() {
  const [failed, setFailed] = useState(false);
  const [title1, title2] = herPhoto.title.split("\n");

  return (
    <section aria-label="صورتها" className="relative flex min-h-svh flex-col items-center justify-center px-6 py-24">
      <SceneLabel>Her Photo</SceneLabel>

      <Reveal bare threshold={0.3} className="relative w-full max-w-[290px]">
        <div className="animate-float relative">
          <div className="bg-rose-gradient absolute -inset-8 rounded-[2.5rem] opacity-35 blur-3xl" />
          <figure className="photo-frame relative rounded-[1.75rem] p-[5px]">
            <div className="overflow-hidden rounded-[1.5rem] bg-plum">
              {failed ? (
                <div className="flex aspect-[719/953] items-center justify-center text-rose">
                  <Heart size={40} fill="currentColor" strokeWidth={0} />
                </div>
              ) : (
                <img
                  src={photo.url}
                  alt="صورتها"
                  width={719}
                  height={953}
                  decoding="async"
                  fetchPriority="high"
                  onError={() => setFailed(true)}
                  className="photo-reveal block aspect-[719/953] w-full object-cover"
                />
              )}
            </div>
            <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-background px-2 text-champagne">✦</span>
          </figure>
          {AROUND.map((c) => (
            <span key={c} aria-hidden className={`petal animate-float !static-none absolute !top-auto ${c}`} style={{ position: "absolute", animationName: "float", animationDuration: "5s", animationIterationCount: "infinite" }} />
          ))}
        </div>
      </Reveal>

      <div className="mt-14 max-w-sm space-y-6 text-center">
        <Reveal delay={200}>
          <p className="font-display text-2xl text-champagne">{title1}</p>
          <p className="mt-2 font-display text-2xl leading-relaxed text-balance text-warm-white">{title2}</p>
        </Reveal>
        <Reveal delay={500}>
          <p className="text-lg leading-loose text-muted-foreground text-pretty">{herPhoto.body}</p>
        </Reveal>
      </div>
    </section>
  );
}
