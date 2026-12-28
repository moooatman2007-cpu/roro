import { createFileRoute } from "@tanstack/react-router";
import { Experience } from "@/experience/Experience";

export const Route = createFileRoute("/birthday")({
  // The experience is WebGL + browser audio; render it only in the browser.
  ssr: false,
  head: () => ({
    meta: [
      { title: "رُقيّة | حكاية معمولة مخصوص ليكي ❤️" },
      { name: "description", content: "عالم صغير وحكاية من ست مشاهد، كل تفصيلة فيها معمولة مخصوص عشان يوم رُقيّة يبقى أجمل." },
      { property: "og:title", content: "رُقيّة | حكاية معمولة مخصوص ليكي ❤️" },
      { property: "og:description", content: "هدية عيد ميلاد تفاعلية، من القلب لرُقيّة." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: Experience,
});
