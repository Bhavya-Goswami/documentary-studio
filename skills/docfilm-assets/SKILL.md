---
name: docfilm-assets
description: Look development and procedural asset standards for code-built documentary scenes. Use before scene work (one-still gate) and while authoring geometry, materials, lights and atmospheric detail. Encodes the trap list that previously cost full render passes.
---

# Look development & assets

## Gate: one still, end to end
Before any scene build, render ONE hero still through the full chain: geometry → materials → lights → post (tone map, DOF, grain) → overlay type. Approve it against the film bible. This catches most look bugs while they are still cheap.

## The three reads
Every asset must read at 1080p in under a second:
1. **Silhouette** — recognizable as a filled shape at phone size. If it needs texture to read, remodel it.
2. **Scale cue** — a human-scale or known object in frame (column drum, hand, bird, step).
3. **Material truth** — albedo, roughness and bump must disagree somewhere; uniform means plastic.

## Materials
- Seeded canvas textures: albedo, roughness, bump from the same seed so features co-locate.
- Imperfection stack, always: edge wear, dust in crevices, streak/grime gradient, AO darkening. Minimum 3 layers.
- Roughness ranges: polished marble 0.15–0.35 · limestone 0.6–0.85 · bronze 0.3–0.55 with patina patches · papyrus 0.85–0.95 · timber 0.7–0.9 · water 0.05–0.2.
- Color only from the film bible palette; no orphan hues.

## Light rig
- Every scene: warm key (sun/fire), cool ambient fill, one rim/back light to separate silhouettes.
- Lights are physical: tune intensity × distance × decay together. Room-scale spotlights need intensities in the hundreds.
- After build: calibrate exposure per scene type using measured luminance percentiles (decode actual pixels), never by eye.

## Motion-at-frequency (anti-diorama rule)
Every shot carries ≥ 2 independent motion layers beyond the camera: dust motes, flame flicker, water sparkle, cloth flutter, paper curl, bird drift, torch guttering, heat shimmer. Static worlds photograph as dead dioramas no matter how good the geometry is.

## Budgets
- Instancing for anything repeated > 10 (columns, scrolls, shelves).
- Shared materials. Textures ≤ 1k per asset at 1080p unless it is a macro.
- Shadow-casting lights ≤ 2 per scene; 2k shadow maps.
- Target headless render ≤ 0.12 s/frame at 1080×1920.

## Trap list (each shipped a bad frame once)
- three.js skips tone mapping when rendering into a render target → implement ACES + exposure in the post shader; verify by decoding pixels.
- `clamp(min > max)` silently corrupts geometry — assert procedural ranges.
- Canvas text on small plates reads as lattice — drop text below legible size.
- Rotate spheres so UV seams sit out of frame.
- Macro and wide scenes need different exposure and light scales — never share rigs.
- Glow sprites need smooth multi-stop falloff or they band.

## Per-film asset inventory
List every required object before building: architecture, props, instruments, environment. Mark each modeled / procedural / texture-only. Unmarked assets are the ones that go missing at storyboard time.
