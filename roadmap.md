# Roadmap — final polish round

## Clinic educational game upgrade
- [x] Restore Roro's original same-domain photo with a non-fatal load fallback and four clearly labelled honorary wall certificates without changing the birthday experience
- [x] Add the sequential 18-stage «رحلة د. رورو» loop, saved case unlocks, replay, free play, reset confirmation and a separate «إنجازاتي» badge area
- [x] Add observation, touch/mouse toy-choice and three-step follow-up-plan activities while preserving the existing dialogue, repair, notes and reports
- [x] Connect toy choices to Raycaster selection, toy movement and the existing character response animation
- [x] Add learning XP and playful summary badges with explicit non-diagnostic, non-professional disclaimers
- [x] Add regression coverage for the original photo path, honorary certificates, game features, privacy wording, return route and module syntax
- [ ] Manually verify the photo texture and Rocketbox GLBs render in the Lovable preview, complete a full case, refresh/unlock/replay/free-play, touch/mouse toy interaction, and layouts at 360/390/1280px; the preview browser could not be reached by the remote checker
- [x] GitHub CI passed TypeScript, unit tests, ESLint and production build before the final syntax-guard/test-file commits; rerun CI on the latest commit and keep production unpublished

## Dr. Roro custom 3D character
- [x] Trace the active character path in both clinic pages; confirm both load `roro_head.js` and identify unused legacy face/hijab helpers
- [ ] Inspect the supplied character and hijab reference images and obtain a complete identity-matched GLB/FBX with a compatible humanoid rig if the images are references only
- [ ] Integrate one shared full 3D character/head/hijab implementation into both clinic pages, preserve existing dialogue and interactions, and add an all-angle preview
- [x] Refine the existing weighted hijab into a narrower, softer chest drape and add a standalone full-body 360-degree preview using the shared GLB and head module
- [ ] Obtain a complete identity-matched GLB/FBX; the preview still uses the current Rocketbox-derived body rig with the photo-derived head patch
- [ ] Verify front/side/rear silhouette, head/body motion, seated pose, hands/desk contact, face/scarf/neck intersections, both pages, tests and production build

## Clinic gift connection
- [x] Add warm gift copy and a primary same-origin clinic link only at the existing final `end` gate; preserve story, stars and secondary restart
- [x] Add a keyboard-accessible birthday return link without rebuilding the static clinic
- [x] Verify actual Typed completion and end timing, reduced motion, zero stars, 360/390px CSS and desktop 3D, keyboard round-trip navigation and restart; 37 tests passed, lint has no errors (7 existing warnings), automatic preview build OK; not published

- [x] Weighted object-local drag; heart drag verified, other objects use the same tested input path
- [x] Envelope seal/flap/slide and gift tremble/ribbon/lid arc/light
- [x] Cinematic camera flights and staggered scene motion
- [x] Independent music/effects/mute; explicit birthday tune; source-stop tests and browser checks
- [x] Optional stars, elegant progress, special reveal
- [x] Final sequence, typed letter, delayed signature; screenshots and full flow checked
- [x] Only current chapter remains mounted after travel; inactive animation paused; renderer counts checked
- [x] Exact new hints retained alongside original messages
- [x] CSS fallback final letter and restart with zero secret stars verified
- [x] 17 automated tests and browser walkthrough; honest device-test report
- [ ] Real mid-range Android: touch feel, glass/glow, sustained FPS, heat/battery and speaker balance — blocked: no physical Android device available in sandbox

## Rose quartz heart redesign
- [x] Replace only the first heart with a closed, faceted quartz jewel and metal rim
- [x] Internal light, double heartbeat, object drag and adaptive magic burst (700/1800/3200 points)
- [x] Restrain first-scene floor/petals and remove malformed roses; preserve all chapters/copy
- [x] Verify front, side, back, 45°, beat, mouse drag, simulated touch reveal, start-button navigation and CSS fallback; 19 tests passed
- [ ] Real Android GPU appearance, sustained performance and physical touch feel — blocked: no physical Android device in sandbox; inspect the opening heart, drag and tap it in the preview on Android
