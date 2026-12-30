---
name: docfilm-edit
description: Pacing, rhythm and cut-level QC for documentary shorts. Use after the base render — enforces cut cadence, runs scripts/measure.mjs as a boredom gate, couples sound and type events to the edit, and drives the recut loop.
---

# Edit & rhythm

## Rhythm map
- Median shot 1.5–3.5 s. Attention dies at ~3 s of no change.
- Every chapter is **burst → breath → burst**: 4–6 quick shots (1.5–2.5 s), one hold (3.5–4 s, only if earned), quicker again.
- The reveal block is the fastest section; the meaning block is the calmest — it has earned the stillness.
- No two consecutive shots share a verb unless it is a deliberate motif.

## Boredom gate — scripts/measure.mjs
```
node ~/.qoder/skills/docfilm/scripts/measure.mjs film.mp4
```
Prints per-second visual-change energy, median, p90, dead windows and detected cuts. Pass criteria:
- median energy ≥ 4.0 (short mode) / ≥ 3.0 (essay mode)
- no 3-second window below floor 3.0
- median cut interval ≤ 3.5 s; nothing over 6 s except the meaning beat
Fix failures by re-cutting beats, adding motion layers, or adding type events — never by merely speeding up the camera.

## Dead-air rule
No VO gap > 1.5 s over a static image. Something moves (picture, score event) or the silence is deliberate — max one per film, placed before the reveal.

## Sound coupling
Cuts land on the score's beat grid (lock BPM first, e.g. 100–110). Transitions get a whoosh/impact unless the beat is meant quiet. Macro shots get foley. Music ducks under VO (sidechain), never fights it.

## Typography cadence
A type event every 8–12 s: date slam, label, counter running, map stroke drawing. Type replaces or accents cuts and must carry information, not vibes.

## Recut loop
1. Render the base cut at planned lengths.
2. measure.mjs → fix the worst 3 windows first (usually dead holds).
3. Cut the first 15 s twice at different densities; watch both; keep the faster one.
4. Max 2 recut passes, then move on.

## Anti-patterns
Uniform 4 s shots throughout (no contrast → no speed). Speeding the camera while keeping long shots. Adding grain or shake to "fix" boredom. Frequent dips to black. Holding a shot 10 s because the render is pretty.
