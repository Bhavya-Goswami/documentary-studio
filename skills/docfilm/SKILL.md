---
name: docfilm
description: Master system for making 60–90 s programmatic cinematic documentaries (three.js + headless Chromium + ffmpeg pipeline). Load at project start and at every stage gate; routes to the docfilm-topic, docfilm-story, docfilm-assets, docfilm-shots, docfilm-edit, docfilm-audio and docfilm-delivery skills.
---

# DOCFILM — the film craft system

Every film we make uses this pack. One spine, seven gates, hard numbers. A gate that fails does not get "noted" — it gets fixed before the next stage starts.

## The contract
1. The film is a pure function of time: `renderAt(t)` sets and renders the whole world state. Nothing animates on its own clock. This keeps stills, review, resume and re-edit cheap — never break it.
2. Two independent tracks: picture and audio render separately, mux last. Audio changes never re-render video.
3. Verify pixels, never previews. The browser preview lies about tone mapping, exposure and overlay visibility. Decode frames from the deliverable MP4.
4. Bounded polish: 2 passes per gate max. Stop at acceptance.
5. The audience is a thumb on a phone: the first 2 seconds decide whether anything else matters.

## Stage gates
| # | Stage | Skill | Gate (all must pass) |
|---|-------|-------|----------------------|
| 0 | Topic | docfilm-topic | CURATE ≥ 9/12; buildable ≥ 80% of shots; one-question spine |
| 1 | Story | docfilm-story | cold open ≤ 3 s; 130–150 VO words; every shot in beats.json ≤ 4 s |
| 2 | Look dev | docfilm-assets | one full still end-to-end (tone map + exposure + grain + overlay) approved |
| 3 | Assets | docfilm-assets | contact sheet per scene: silhouette, materials, 2+ motion layers, no trap regressions |
| 4 | Shots | docfilm-shots | every shot has a verb, an arrival, one action; energy targets met |
| 5 | Edit | docfilm-edit | measure.mjs PASS: median energy ≥ floor, no dead windows, cuts ≤ 3.5 s median |
| 6 | Audio | docfilm-audio | −16 LUFS, TP ≤ −1.5 dBTP on encoded file; VO clear over score |
| 7 | Delivery | docfilm-delivery | frames from final MP4 at every beat; ffprobe exact; text wrap checked |

## Non-negotiables (learned the expensive way)
- Implement ACES + exposure inside the render-target post shader, and calibrate by measured luminance percentiles. Preview ≠ output.
- Physical lights: tune intensity × distance × decay together. Spotlights at room distance need intensities in the hundreds or more.
- Segment files named by time index; delete stale segments before re-render. Segment identity is a pure function of range.
- Overlays: toggle `visibility` explicitly when alpha crosses zero, not just opacity.
- `apad` before `asplit`/sidechain; `alimiter level=false` under `loudnorm`.
- Prefer small Node scripts over shell loops for parameterized jobs (zsh word-splitting and history modifiers eat loops silently).
- QC from the muxed deliverable at every narrative beat, every time.
- Fix root causes, not symptoms. Reframing around a bad light hides the geometry bug.

## Film bible — `docs/film-bible.md` (written at gate 0)
Palette (6–8 colors), type pair, motion language (the 2–3 camera verbs that define this film), grain/grade recipe, and the perceptual bar as checkable criteria per scene type: light direction, roughness range, DOF feel, grain amount, contrast. Define the bar before art-directing; otherwise every iteration is a guess.

## Workflow
0. Research → `docs/brief.md`.
1. Spine + script → `docs/script.md` (single block with gaps) + `docs/beats.json` + `docs/storyboard.md`.
2. Look dev: one hero still end-to-end. Iterate here while it is cheap.
3. Build scenes; contact-sheet review per scene before animating.
4. Render base cut at planned beat lengths; run `scripts/measure.mjs`; recut to gates.
5. Audio independent; mix; loudness QC.
6. Deliverable QC; encode ladder; ship.

Start any new documentary with `docfilm-topic`. Do not write scene code before gate 0 passes.
