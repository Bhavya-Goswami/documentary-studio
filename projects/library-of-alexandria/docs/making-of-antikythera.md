# The Antikythera Mechanism — Making Of & Postmortem

A 90-second, 1080×1920 vertical documentary film, rendered entirely from code:
no stock footage, no downloaded models, no image assets. Every frame is a
real-time three.js scene; every sound is synthesized or spoken on the machine.

Final deliverable: `out/antikythera.mp4`
90.000 s · 1080×1920 · 24 fps (2160 frames) · H.264 + AAC 48 kHz stereo
−16.5 LUFS integrated · −1.5 dBTP true peak · faststart

`out/antikythera-daniel-v1.mp4` is the earlier cut with the macOS `say` narrator;
the final uses a generated voiceover (see §5).

---

## 1. Overall pipeline

```
research / script / storyboard (docs/)
        ↓
three.js scenes + deterministic timeline       (src/)
        ↓
post-processing (DOF, CA, vignette, grain, ACES)
        ↓
still frames → exposure calibration → segmented render   (scripts/)
        ↓
synthesized music bed + voiceover → mix w/ ducking        (scripts/)
        ↓
concat segments + mux audio → QC by pixel measurement
```

The key architectural decision: **the film is a pure function of time.**
`window.renderAt(t, exposure)` sets the whole world state for time `t` and
renders one frame. Nothing animates on its own clock. That made every frame
reproducible, resumable, and previewable as a still grid before committing to
a 2160-frame render.

## 2. Look development

- Renderer: three.js r0.180 via importmap, WebGL, pixelRatio 1, sRGB output,
  PCF soft shadows.
- Post chain: HalfFloat render target at 1.3× with a depth texture →
  fullscreen quad shader doing a 12-tap spiral depth-of-field
  (`perspectiveDepthToViewZ`), subtle chromatic aberration, vignette,
  hash-based grain, and manual ACES filmic tone mapping.

**Mistake #1 (the big one).** three.js skips tone mapping when rendering into a
render target, so the entire film rendered to an RT was linear and far too
dark — and `toneMappingExposure` was a no-op. This was invisible in the browser
preview (which applies different handling), so I only caught it by decoding
actual PNG pixels and measuring luminance percentiles with a custom
dependency-free PNG reader (`scripts/lum.py`). Fix: implement ACES + an
`uExposure` uniform inside the quad shader, and expose exposure through
`renderAt(t, exposure)`.

**Lesson:** when a custom post pipeline sits on top of a renderer, verify
tone mapping / color space *before* any art direction. Measure pixels; do not
trust previews.

Second look pass: per-scene exposure calibration (`scripts/expo.mjs`) — for
each scene type I rendered a still at several exposures and picked by measured
midtones, not by eye. Final per-type exposures ranged from 2.4 (macro) to 7.2
(mechanism) — a 3× spread that would never have been guessed.

## 3. Scene construction (src/world.js, src/lib.js)

All geometry and textures are procedural:

- **Bronze material set** — seeded CanvasTextures (patina, patina noise, bump).
- **Gear geometry** — involute-ish tooth profile with module-scaled addendum
  and dedendum (`add ≈ 0.85·m`, `ded ≈ 1.0·m`, clamped). Extruded with bevel,
  hub, and spokes.
- **Greek arc text** — drawn along arcs on the main dial discs (front: zodiac,
  solar; back: Metonic, Saros) on canvas textures.
- **Corroded fragment** — a subdivided box with corner rounding (clamp inner
  core, then project to sphere), then fBm displacement in three frequency
  bands and vertex-color palette (bronze, ochre, patina, pale, dark). Two
  rusted gears and encrustations attached; sediment dome beneath it on a
  fBm seabed.
- **Moon** — rewritten texture with maria basins (7 large soft blobs of 26
  ellipses each), 640 craters (dark bowls + rim arcs + bump pits), and 7 ray
  craters. Gray albedo, high roughness, bumpScale 0.9.
- **Earth/sun/eclipse rig** — textured earth sphere, sun sphere + two glow
  sprites, moon disc, soft umbra cone, rim/ambient balance.
- **Macro rig** — separate scaled assembly (0.3×) with plain polished bronze,
  one warm key spotlight and a cold rim, plus floating dust motes.

**Mistakes here** (all found by reviewing stills, not by code inspection):

- The fragment's corner-rounding radius exceeded the box half-depth, making
  `clamp(min > max)` corrupt the vertices — the slab collapsed. Fix: shrink
  the radius, deepen the box, and sanity-check clamp ranges.
- An oversized inscription plate read as a "wooden box" because the canvas
  inscription texture tiled like a lattice. Shrank it, then removed glyphs
  entirely (`text: false`) — clean engraved bronze read better at 1080p
  anyway.
- Glyph orientation on plates appeared mirrored/upside-down; texture repeat
  and rotation had no effect, and it turned out to be partly a low-resolution
  false alarm. Resolved by dropping text from plates and restricting Greek
  lettering to the dial arcs, where it is legible and correctly oriented.
- Gear teeth looked scalloped: tooth height was a constant while pitch scaled
  with module. Fixed by scaling addendum/dedendum with module.
- The macro scene rendered near-black: a SpotLight with intensity ~8 and
  decay 1.4 at museum distances is effectively zero light. Lights are physical
  in three.js — scene scale, distance, and decay must be tuned together.
  Raised intensities to the hundreds/thousands and rescaled the rig.
- The moon looked like bubble wrap (uniform bumpy plaster). Rewrote the map
  with realistic albedo structure (maria darker, craters brighter rims) and
  rotated the sphere so the UV seam sits out of frame.
- The eclipse sun was cropped by the frame with a banded glow. Rewrote the
  glow sprite with a smooth 9-stop falloff, added a core sprite, and reframed.

**Lesson:** for generative/look work, review a contact sheet of stills per
scene before animating. Every one of these was a 10-second fix caught on a
still and a 10-minute mistake if caught after a full render.

## 4. Music and sound (scripts/audio.mjs, scripts/mix.mjs)

- Music bed synthesized from noise and oscillators in Float32 (no samples):
  brown-noise sea, low drone, slow chord pads, gear ticks, bells, sub booms,
  shimmer, and a Schroeder reverb.
- Voiceover: six cue lines, originally macOS `say -v Daniel -r 152`; the final
  cut uses a generated read, sliced at sentence silences and re-laid onto the
  original cue times (1.5, 11, 24.5, 39.5, 58.5, 74 s).
- Mix: ffmpeg filter graph — voice bus compressed and EQ'd, **sidechain
  ducking** of the bed from the voice, then `loudnorm` to −16 LUFS and a
  true-peak limiter.

**Mistakes:**

- `sidechaincompress` ends with its sidechain input, which truncated the mix
  at 86.4 s. Fix: `apad=whole_dur=90` before the split.
- `alimiter`'s `level` option (default on) auto-normalizes to the limit, which
  fought `loudnorm`'s true-peak target and left the master at −0.7 dBTP.
  Fixed by disabling auto-level and letting loudnorm's TP guard set the
  ceiling (−1.5 dBTP measured).

## 5. Overlay typography (src/index.html, src/overlay.js, src/style.css)

HTML/CSS overlay on top of the WebGL canvas: chapter titles, captions, a scale
panel ("actual size" hand outline), and end credits. All timed from the same
`t` as the 3D world.

**Mistake:** the scale panel never appeared in the film. It inherits
`visibility: hidden` from `.panel`, and the overlay only animated opacity.
Caught in final QC by extracting a frame from the *muxed MP4* at 71 s — not
from a preview. Fix: toggle `visibility` explicitly when the panel's alpha
crosses zero.

**Lesson:** QC frames from the actual deliverable file, at every beat, not
from the dev server.

## 6. Rendering (scripts/render.mjs)

- Headless Chromium (puppeteer) at 1080×1920, calling `renderAt(t)` per frame
  and piping JPEG/PNG frames into ffmpeg (`image2pipe`, libx264 CRF 16,
  `keyint 48`) — resumable in 7.5-second segments, skipping finished segments.
- Full render ≈ 2.7 GB of intermediates; segments were then concat-demuxed and
  muxed with the mixed audio track.

**Mistake:** segment files were named from the wall clock and the script
skipped existing outputs, so a re-render of a range silently wrote to the
wrong segment and left a stale one in the concat list. Fix: name segments by
index (`segNN`), delete stale ones before re-rendering a range.

**Lesson:** in resumable renderers, make segment identity a pure function of
time range; never derive it from anything ambient.

## 7. Delivery QC checklist (what actually caught bugs)

1. `ffprobe`: duration exactly 90.000, 2160 frames, 1080×1920, 24/1, AAC 48k/stereo.
2. `ebur128`: integrated loudness and true peak on the *encoded* audio.
3. Extract frames at every narrative beat from the final MP4 and inspect
   (this is what found the missing scale panel).
4. Spot-check the end card and credits for text wrapping.
5. Confirm video stream is byte-copied when only audio changes — audio edits
   never require re-rendering the picture.

## 8. What I'd do differently / efficiency notes

- **Measure before you art-direct.** A pixel-luminance tool (percentiles,
  not previews) belongs in the repo from minute one. The tone-mapping bug
  cost a full recalibration pass.
- **Validate the whole chain on 1 frame first**: tone mapping, color space,
  grain, exposure, overlay text — one still end-to-end, before building any
  scene. The RT tone-mapping bug would have surfaced in that first frame.
- **Lock the timeline early.** Deterministic `renderAt(t)` was the single
  best decision; it made stills, calibration, segmentation, and re-renders
  all cheap. Do it the same way every time.
- **Separate tracks from the start.** Render video and audio as independent
  artifacts and mux at the end. The new voiceover took one audio pass + a
  copy-mux — no video re-render, seconds instead of an hour.
- **Per-scene still review beats per-frame debugging.** Contact sheets at
  each beat catch framing/lighting/texture problems in one pass.
- **Test ffmpeg graphs on 2-second samples.** The sidechain truncation and
  limiter overshoot would have been caught in seconds.
- **Prefer Node scripts to shell loops for parameterized jobs.** (A zsh
  quirk — `$2:end` parsed as a history modifier — silently produced a series
  of ffmpeg failures that took longer to spot than to write the loop in JS.)
- **Define the perceptual bar up front.** "Museum-grade photorealism" needed
  to be decomposed into checkable criteria per scene (light direction,
  material roughness range, focal length/DOF feel, grain amount). Once
  those were explicit, iterations converged in 1–2 passes each instead of 5–6.
- **Fix root causes, not symptoms**: several rounds were spent reframing
  cameras around symptoms of bad lighting; tuning the light exposed the real
  geometry problems.
- **Stop at acceptance.** The film was done after the bounded QC pass; the
  temptation to keep polishing grain and gradients would have burned hours
  for invisible gains at 1080p.

## 9. Timing (rough)

- Research, script, storyboard: ~1 h
- Scene construction + look dev: the majority of the time (iterative)
- Post pipeline + calibration: ~1 h after the tone-mapping fix
- Audio bed, TTS, mix: ~40 min
- Full render + QC + re-renders: ~1 h

---

### Note on this cleanup

Per the project brief, all production source (`src/`, `scripts/`,
`node_modules/`, intermediates in `out/`) was removed after delivery, keeping
only `docs/` (research, script, storyboard), the final videos, and this file.
The removed files were moved to the macOS Trash rather than destroyed, so the
renderer can be restored if a re-edit is ever needed — but new renders are not
possible without them.
