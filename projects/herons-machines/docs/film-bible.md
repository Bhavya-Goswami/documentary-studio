# Film bible — The Temple That Opened Its Own Doors

## Palette (8)

| Role | Hex | Use |
|---|---|---|
| Soot | `#0D0A07` | void, vitrine shadows, letterbox blacks |
| Umber | `#1E150D` | timber, door shadow, workshop walls |
| Limestone | `#D8C8A8` | temple stone, ground, plaster |
| Marble | `#F2E8D5` | column highlights, papyrus, title type |
| Bronze | `#B87A3E` | mechanism, altar fittings, coin |
| Fire | `#E8641F` | flame core, rim heat, key accent |
| Patina | `#4F6B5A` | aged bronze, oxidation in crevices |
| Night blue | `#2E4658` | dusk sky, cool fill, cutaway background |

No orphan hues. Water may shift between patina and night blue; never cyan neon.

## Type pair

- **Display:** Didot / Bodoni 72 (macOS resident), wide letterspacing. Title, chapter labels.
- **Interface:** Avenir Next Condensed / Helvetica Neue, uppercase, 0.16–0.5 em tracking. Facts, captions, credits, mechanism labels.
- **Greek (if used):** Times New Roman serif only for decorative lettering on papyrus; no fabricated quotations.

## Motion language

Three verbs define the film:
1. **Push-in** — ease-out into stillness on an object (altar, pivot, coin slot).
2. **Lateral track** — glide across the mechanism (air → pipe → bucket → rope).
3. **Orbit** — read a 3D object (coin machine, theatre, aeolipile, museum model).

Hard cuts default. Two whips only: city → workshop, text → cutaway. One flash on the reveal doors. No dips except a single 0.25 s breath before the meaning block if needed.

## Camera feel

- 32–40° vertical FOV for architecture; 26–30° for macro.
- Camera always arrives: `easeOutCubic` on position, hold the last 20% of the shot.
- Macro shots: focus 0.7–1.4 m, aperture 0.7–0.95. Architecture: focus 8–30 m, aperture 0.2–0.45.
- 9:16 safe margins: subject in central 60% width; subtitles bottom 240 px; facts ~352 px; chapter top 25%.

## Grade recipe

- Post: half-float RT at 1.25×, 12-tap spiral DOF, CA 0.00055, vignette 0.20, hash grain 0.02, ACES + exposure inside the shader.
- Exposure calibrated by measured luminance percentiles per scene type, not by eye.
- Fog/haze: backgrounds 30–45% lighter than subject in temple/city; near zero in cutaway.
- Contrast: temple and workshop warm-shadowed; cutaway graphic and cool; museum single-source and black.

## Perceptual bar (checkable per scene)

| Scene | Light direction | Roughness range | DOF | Grain | Motion layers |
|---|---|---|---|---|---|
| Temple exterior | Fire key low-left, dusk fill from sky | marble 0.28–0.35, bronze 0.3–0.5, sand 0.9 | deep, f/8 feel | 0.02 | fire flicker, embers, dust, heat shimmer |
| Temple interior | Fire spill through door gap, cool rim from interior lamp | marble 0.3, timber 0.75 | medium | 0.02 | dust, lamp flicker, door light sweep |
| Workshop | Warm lamp key 1–2 m, cool window fill, bronze rim | bronze 0.32 + patina, timber 0.78, papyrus 0.9 | shallow, 2–4 m | 0.022 | dust, lamp flicker, paper curl, steam |
| Cutaway | Flat studio key + cool edge, fire practical | bronze 0.35, glass 0.1 | none | 0.018 | air shimmer, water flow, bucket sway, ember drift |
| City | Low gold sun, blue shadow fill | stone 0.6, water 0.08 | deep | 0.02 | haze drift, birds (distant), water sparkle |
| Museum | Hard warm spot from 45° above-left, black surround | bronze 0.3, glass 0.05, stone 0.5 | medium | 0.02 | dust in beam, glass sheen, faint reflection |

## Silhouette test

At 270 px wide: altar flame must read as a flame; bucket as a hanging vessel; door gap as a bright vertical seam; coin machine as a shrine box with a spout; theatre as a miniature stage on wheels; vitrine as a lit case.

## Sound identity

- Score BPM 100. Low drone on D, frame-drum pulse, bronze bells, a three-note motif (D–F–A) that returns at the reveal.
- Foley: fire crackle, air rush, water pour/drip, rope creak, pulley tick, coin clink, valve clack, millet hiss, metal-ball thunder, steam hiss.
- VO forward, sidechain-ducked score, −16 LUFS / TP ≤ −1.5.

## Non-negotiables

- Every shot carries ≥ 2 motion layers beyond camera.
- No people. Period. The film is about objects and belief, not invented worshippers.
- Every reconstruction is labelled on screen or in credits.
- The mechanism must be physically legible: one action per shot, and the part being discussed is the brightest thing in frame.
