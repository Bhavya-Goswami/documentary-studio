---
name: docfilm-shots
description: Cinematography grammar for 9:16 documentary shorts — shot verb library with durations, composition and safe margins, cut and transition rules, motion-energy targets. Use when converting a beat sheet into camera work.
---

# Shots & camera grammar

## 9:16 composition
- One subject per frame. It may break the frame edge, but the eye must land on it instantly.
- Keep the central 60% of width clear of clutter that competes with the subject.
- Reserve the overlay lanes: subtitles bottom 180–240 px, facts ~350 px, chapter labels ~top 25%. Design shots so those lanes sit over quiet, dark areas.
- Lead room goes to horizon or movement direction.

## Verb library (defaults; hard ceiling 4 s)
| Verb | Dur | Job |
|------|-----|-----|
| whip | 0.4 | turn between worlds |
| cut-in | 0.8 | land on a new detail in the same space |
| macro insert | 1.2–1.6 | texture/evidence; needs 2 motion layers |
| push-in | 2.0–2.8 | arrive at a detail; ease-out, land held |
| pull-back reveal | 2.5–3.5 | new context enters frame |
| orbit | 2.5–3.5 | read a 3D object; ≤ 40° arc |
| crane | 3.0–4.0 | scale reveal (city, roof, hall) |
| flythrough-cut | 1.5–2.5 | travel compressed; speed ramp 1.3–2× |
| rack focus | 1.8–2.4 | foreground object ↔ background context |
| time-lapse | 2.0–3.0 | light/shadow sweep across a surface |

Rules: the camera **arrives** (ease-out into stillness); no symmetric slow drift longer than 3 s. One action per shot. Cut on the action's peak, not after it settles. If two shots show the same thing, delete one.

## Transitions
Hard cut is the default. Whip (≤ 3 per film) for world changes. Flash (≤ 1) for a revelation. Dip-to-black only at a chapter turn, max 1 per film. Type events (date slam, counter) count as transitions and can replace a camera move.

## Depth & atmosphere
Shallow DOF on macro, deep on architecture. Dust/heat visible in sun shafts. Fog tuned so backgrounds sit 30–50% lighter than the subject.

## Motion-energy targets (measure.mjs scale)
Healthy film: median 4.5–7 per second. Inserts 2–4. Reveals 8+. Cuts spike ≥ 10. A planned shot that can only produce < 2 is a still — add motion or cut it.

## Review protocol
Contact-sheet the first and last frame of every shot before rendering the film. Bad silhouettes, dead frames and duplicate shots are 10-second fixes on stills and 10-minute mistakes after a render.
