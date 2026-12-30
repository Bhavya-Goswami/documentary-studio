# Documentary Studio

The code-built documentary work: three 90-second films, the skill system that builds them, and the raw narration takes.

```
documentary-studio/                          ~1.6 GB
├── projects/
│   ├── antikythera-mechanism/               docs + final render (source not preserved)
│   ├── library-of-alexandria/               full source + final render
│   └── herons-machines/                     full source + final render
├── skills/                                  8 docfilm* skills (snapshot)
├── audio-takes/                             raw AI-TTS narration masters
└── README.md
```

## Deliverables

| Film | File | Spec | Size |
|---|---|---|---|
| Library of Alexandria | `projects/library-of-alexandria/out/library-of-alexandria.mp4` | 1080×1920, 30 fps, 90 s, H.264 + AAC | 628 MB |
| Hero's Machines | `projects/herons-machines/out/heron-temple-delivery.mp4` | 1080×1920, 30 fps, 90 s, H.264 + AAC | 212 MB |
| Antikythera Mechanism | `projects/antikythera-mechanism/out/antikythera.mp4` | 1080×1920, 24 fps, 90 s, H.264 + AAC | 766 MB |

## projects/

All three are pure three.js + headless Chrome renders driven by `window.renderAt(t)`, encoded per segment with ffmpeg.

**library-of-alexandria** and **herons-machines** keep full source:

- `src/` — three.js world, scenes/sets, deterministic clock, HTML overlay (subtitles + fact lane), styles
- `scripts/` — `serve.mjs`, `shoot.mjs` (stills), `render.mjs` (segments + concat + mux), probe/debug helpers
- `docs/` — brief (accuracy contract), research, script, storyboard; Heron also has `beats.json` + `film-bible.md`
- `out/audio/film.wav` — the final mixed soundtrack the renderer muxes

Alexandria also has `scripts/score.mjs` + `scripts/mix.mjs` (VO cues are in `mix.mjs`). Heron's score is `scripts/audio.py` (writes `out/audio/film-raw.wav`; the VO mix was done by hand and the kept `film.wav` is its result).

Re-render (either full project):

```bash
cd projects/<name>
npm install
node scripts/render.mjs
```

Segmented (resumable) — each writes `out/segments/seg{N}.mp4`:

```bash
FROM=0    TO=450  SEGSTART=0    node scripts/render.mjs
FROM=450  TO=900  SEGSTART=450  node scripts/render.mjs
FROM=900  TO=1350 SEGSTART=900  node scripts/render.mjs
FROM=1350 TO=1800 SEGSTART=1350 node scripts/render.mjs
FROM=1800 TO=2250 SEGSTART=1800 node scripts/render.mjs
FROM=2250 TO=2700 SEGSTART=2250 node scripts/render.mjs
```

**antikythera-mechanism** is postmortem-only: `MAKING-OF.md` (the source of the rules encoded in the skills), research/script/storyboard docs, and the final render. Its source code was never preserved.

## What was pruned

Removed to reclaim ~5.6 GB: `node_modules/`, segment renders, `master.mp4` / `base-cut.mp4`, share encodes, QC frames, stills, contact/audit sheets, debug renders, logs, duplicate exports, and intermediate audio stems. Everything removed is regenerable:

```bash
npm install                                            # deps
node scripts/render.mjs                                # segments → film (auto-muxes out/audio/film.wav)
ffmpeg -i film.mp4 -c:v libx264 -crf 24 -preset slow \
  -vf hqdn3d -c:a aac -b:a 128k -movflags +faststart film-share.mp4   # share encode
node scripts/shoot.mjs                                 # stills / contact sheet
```

Only the per-project MP4s + `audio-takes/` are not cheaply regenerable — that's why they're kept.

## skills/

Snapshot of the eight `docfilm*` skills. The **live copies** are in `~/.qoder/skills/`. Edit there, then re-sync:

```bash
rsync -a ~/.qoder/skills/docfilm* documentary-studio/skills/
```

Pacing gate:

```bash
node ~/.qoder/skills/docfilm/scripts/measure.mjs path/to/film.mp4
```

| Film | Cuts / 90 s | Dead 3 s windows | Result |
|---|---|---|---|
| Alexandria (built before the system) | 9 | 24 | FAIL (mean 5.73, median 3.78) |
| Hero's Machines (built with it) | 44 | 0 | PASS |

## audio-takes/

| File | Length | What it is |
|---|---|---|
| `alexandria-take-final.wav` | 60.2 s | narration used in the shipped Alexandria film |
| `alexandria-take-a/b/c.wav` | 27.5 / 42.6 / 22.6 s | earlier partial reads |
| `antikythera-take-2026-11-21.wav` | 59.4 s | Antikythera narration |
| `herons-machines-take.wav` | ~70 s | Heron narration |

Alexandria take → film cut map (sentence-boundary cuts, mix cues in `scripts/mix.mjs`):

| Cue | Cut from take | Length | Lands in film at |
|---|---|---|---|
| vo1 | 0.00 s | 7.02 s | 1.3 s |
| vo2 | 8.10 s | 9.62 s | 11.3 s |
| vo3 | 18.78 s | 8.92 s | 24.3 s |
| vo4 | 28.55 s | 12.12 s | 39.2 s |
| vo5 | 41.65 s | 7.09 s | 57.2 s |
| vo6 | 49.95 s | 9.82 s | 73.0 s |

Subtitle timings in `src/overlay.js` (`SUBS`) were derived from the same word times.
