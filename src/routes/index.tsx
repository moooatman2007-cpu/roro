import { createFileRoute } from "@tanstack/react-router";
import { Fragment, useEffect, useState } from "react";
import photo from "@/assets/her-photo.jpg.asset.json";
import { AnnoyingScene } from "@/components/gift/AnnoyingScene";
import { Ambient } from "@/components/gift/Ambient";
import { BirthdayScene } from "@/components/gift/BirthdayScene";
import { FinalLetter } from "@/components/gift/FinalLetter";
import { Invitation } from "@/components/gift/Invitation";
import { LetterScene } from "@/components/gift/LetterScene";
import { MusicToggle } from "@/components/gift/MusicToggle";
import { PhotoScene } from "@/components/gift/PhotoScene";
import { SceneDivider } from "@/components/gift/SceneDivider";
import { audio } from "@/lib/audio";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "مفاجأة صغيرة ليكي ❤️ | كل سنة وإنتِ طيبة" },
      { name: "description", content: "هدية صغيرة معمولة مخصوص لعيد ميلادك يوم 1 يناير." },
      { property: "og:title", content: "مفاجأة صغيرة ليكي ❤️" },
      { property: "og:description", content: "هدية صغيرة معمولة مخصوص لعيد ميلادك يوم 1 يناير." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
    links: [{ rel: "preload", as: "image", href: photo.url }],
  }),
  component: Index,
});

const SCENES = [PhotoScene, LetterScene, AnnoyingScene, BirthdayScene, FinalLetter];

function Index() {
  const [stage, setStage] = useState<"invite" | "opening" | "open">("invite");

  // Keep the page still while the invitation is showing.
  useEffect(() => {
    document.documentElement.style.overflow = stage === "open" ? "" : "hidden";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [stage]);

  const open = () => {
    if (stage !== "invite") return;
    audio.unlock(); // allows sounds later, plays nothing yet
    window.scrollTo(0, 0);
    setStage("opening");
    window.setTimeout(() => setStage("open"), 1400);
  };

  return (
    <div dir="rtl" className="relative min-h-svh overflow-x-clip">
      <Ambient active={stage !== "invite"} />

      {stage !== "invite" && (
        <main className="relative z-10">
          {SCENES.map((Scene, i) => (
            <Fragment key={i}>
              {i > 0 && <SceneDivider />}
              <Scene />
            </Fragment>
          ))}
        </main>
      )}

      {stage !== "open" && <Invitation leaving={stage === "opening"} onOpen={open} />}
      {stage === "open" && <MusicToggle />}
    </div>
  );
}
