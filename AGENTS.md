<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- The clinic game is built on three.js with the `3d-game` skill; read that skill before any change to its game, rendering or performance. Why: flicker, freezes and lag have causes that obvious fixes miss.
- Gift copy lives only in `src/content/messages.ts`; components read from it so wording edits never touch layout code.
- The experience is a chapter story driven by one zustand store (`src/experience/store.ts`, with tests); 3D scene, HTML overlay and CSS fallback all read the same state so interactions behave identically in every mode.
- 3D lives in `src/experience/three/` (R3F, one persistent Canvas, camera flies between chapter anchors in `chapters.ts`); HTML text/buttons stay in `src/experience/ui/` so Arabic typography stays crisp and accessible.
- The index route is `ssr: false` and the 3D scene is lazy-loaded; no WebGL, a crash or context loss switches to the CSS fallback (`src/experience/fallback/`).
- Quality tiers (low/mid/high) set particle counts, shadows, transmission and post-processing; PerformanceMonitor steps down on slow devices. Avoid CSS backdrop blur over the canvas (use the `veil` utility).
- Audio is a self-contained Web Audio engine (`src/lib/audio.ts`) with separate music, tune and sfx buses, observable switches and tracked sources; mute stops sources and scheduling so future notes cannot escape it.
- Mount only the current 3D chapter after a camera flight; temporarily retain neighbours during travel and gate animation with `useSceneFrame`, so idle chapters do not render or consume GPU resources.
- Share final-scene timing through pure `finalSequence.ts` in both renderers so fallback users always reach the final letter and signature.
- Reveal the clinic CTA through CosmicPanel's existing `end` gate and use native same-origin links to the static clinic and back; both renderers share the reveal without requiring secret stars.
- Object drag handlers start only on object meshes and feed a spring; keep canvas vertical gestures available so HTML letters and panels scroll normally.
- Dev hooks: `window.__story` (store), `__audio.debug()` (live sources), `__spins` (drag refs), `__render` (renderer counts and mounted chapters), plus URL params `?chapter=N`, `?quality=low|mid|high`, `?css` for testing.
- The opening jewel uses its own closed quartz geometry and pure double-beat/reveal functions; never change the shared cosmic-heart geometry to restyle the opening, so other chapters keep their appearance.
- Dev-only `__quartz.view(angleRadians, timeSeconds)`, `.resume()`, `.reveal()` freeze jewel angles/beat or exercise reveal for reproducible visual inspection without changing story progression.
