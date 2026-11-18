import { createFileRoute } from "@tanstack/react-router";
import { Experience } from "@/experience/Experience";

export const Route = createFileRoute("/")({
  // The experience is WebGL + browser audio; render it only in the browser.
  ssr: false,
  head: () => ({
    meta: [
      { title: "مفاجأة صغيرة ليكي ❤️ | كل سنة وإنتِ طيبة" },
      { name: "description", content: "تجربة صغيرة معمولة مخصوص لعيد ميلادك يوم 1 يناير." },
      { property: "og:title", content: "مفاجأة صغيرة ليكي ❤️" },
      { property: "og:description", content: "تجربة صغيرة معمولة مخصوص لعيد ميلادك يوم 1 يناير." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: Experience,
});
