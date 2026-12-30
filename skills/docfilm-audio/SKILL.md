---
name: docfilm-audio
description: Narration, score, foley and mix standards for documentary shorts, including the AI-TTS workflow (single take with gaps → cut at sentence silences → retime mix and subtitles). Use when writing VO, integrating a generated narration take, and mixing audio.
---

# Audio

## Narration writing
- 130–150 words / 90 s. Sentences ≤ 18 words. One fact per sentence.
- The hook lives in the first 8 words.
- Numbers spoken as words; exact figures appear on screen.
- Pronunciation guide for every proper noun (e.g. Ptolemaic = tol-uh-MAY-ik, Eratosthenes = eh-RAT-uh-THEE-neez).

## TTS workflow (the one that works)
1. Script is one continuous block with "..." gap lines. A cue table is wrong — the take decides timing.
2. User generates the take with AI TTS (lands in ~/Downloads). Take the latest audio file; probe it first.
3. Map the take with word-level timestamps (mlx-whisper via uvx, model mlx-community/whisper-small.en-mlx). Silence detection alone is not enough — TTS engines collapse most marked gaps.
4. Cut 6 cues at sentence boundaries, ±0.1 s into silence. Trim tails.
5. Back up previous takes before overwriting (`out/audio/vo-old/`).
6. Update cue starts/durations in the mix script AND subtitle segments from transcribed word times. Never reuse old timings with new audio.
7. Rebuild mix; remux with `-c:v copy`. QC loudness on the encoded file.

## Score architecture (synthesized, no samples)
Layers: low drone (root), pulse/ostinato (pace), pads (emotion), bells/shimmer (wonder), sub-boom (impacts), Schroeder reverb send. Lock a BPM; place hit points on the beat grid at chapter turns and the reveal. The score needs a motif — pure texture reads as stock ambient.

## Mix chain (ffmpeg)
- VO bus: high-pass ~80 Hz, gentle compression. Music sidechain-ducked from VO.
- `apad` before the `asplit`/sidechain — sidechain ends with its input and truncates the mix otherwise.
- `loudnorm I=-16 TP=-1.5`, then `alimiter level=false` (auto-level fights loudnorm's true-peak guard).
- Target on the encoded AAC: −16 LUFS integrated, TP ≤ −1.5 dBTP.

## Foley map
Plan per film: paper/scroll handling, stone steps, fire crackle, water, wood creak, mechanism ticks. Place on cuts and macro inserts; 6–10 dB under VO.

## QC
`ebur128` + `astats` on the final MP4's audio, never the WAV. Phone-speaker test: if words vanish at low volume, duck harder or raise the VO bus.

## Anti-patterns
Narrating over a static wide because no shot existed for the line. Music swelling on every sentence. Normalizing loudness without checking true peak. Reusing old VO timings after a new take.
