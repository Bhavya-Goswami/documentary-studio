---
name: docfilm-delivery
description: Render pipeline and delivery QC for code-built documentary shorts — deterministic renderAt, segmented renders, encode ladder, and the deliverable QC checklist. Use when setting up a project, resuming renders, and before shipping any MP4.
---

# Delivery pipeline

## Architecture (do not deviate)
- `renderAt(t)` is pure; puppeteer headless at 1080×1920; frames piped to ffmpeg; segments of 450 frames.
- Segment names derive from frame index (`segNNNN.mp4`). Delete stale segments before a re-render; rebuild the concat list from disk.
- Picture and audio are separate artifacts; mux last. Audio-only changes use copy-mux (`-c:v copy`) — never a re-render.

## Encode ladder
1. Master: segments concat `-c copy` (CRF 16 intermediates).
2. Delivery: CRF 20 preset slow + AAC 192 kbps, faststart.
3. Share: CRF 24 + `hqdn3d=1.5:1.5:4:4` + AAC 160 kbps.

## QC — from the deliverable file, every time
1. `ffprobe`: exact duration, fps, resolution, both streams present.
2. Extract a frame at EVERY narrative beat (not just scene starts) and look at it. This catches overlay and visibility bugs previews hide.
3. End card: check text wrapping at 1080 width.
4. `ebur128` on the encoded audio: −16 LUFS, TP ≤ −1.5.
5. Contact sheet: `ffmpeg -i film.mp4 -vf "fps=1,scale=270:-1,tile=6x15" -frames:v 1 sheet.png`.
6. `measure.mjs` pass (gate 5 in docfilm).

## Resume & failure rules
- A dead render re-renders only its own segment.
- Never derive file identity from wall-clock or ambient state.
- Shell loops for parameterized jobs are a trap in zsh — write a small Node script instead.
- After fixing a QC bug, re-render only affected segments and verify one frame from the new final.

## Bounded verification
One QC pass, fix what fails, verify the fixes, stop. Polishing past acceptance is a bug.

## Ship checklist
- [ ] Gates 0–7 passed
- [ ] Final MP4 probed, beat frames inspected
- [ ] Share encode plays on a phone
- [ ] Sources/credits card accurate
- [ ] Deliverables revealed in Finder for the user
