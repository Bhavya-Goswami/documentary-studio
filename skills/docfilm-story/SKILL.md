---
name: docfilm-story
description: Story architecture and beat sheet for a 60–90 s documentary short. Use after docfilm-topic passes — builds the cold-open-first skeleton, narration budget, and a beats.json where every shot is ≤ 4 s. Emits docs/script.md, docs/beats.json, docs/storyboard.md.
---

# Story architecture

Structure is a rhythm of questions, not a list of chapters.

## 90 s skeleton (numbers are gates)
| Time | Beat | Rule |
|------|------|------|
| 0–3 s | **Cold open** | Strongest image + real motion. Hook line starts ≤ 0.8 s. No logo, no fade from black, no establishing shot. |
| 3–8 s | Promise | Stakes in one sentence: what the viewer will know by the end. |
| 8–30 s | Act 1 — the setup | How the thing came to exist. 3–5 shots per idea, never one long take. |
| 30–45 s | Turn | The complication or contradiction. The myth starts to crack. |
| 45–60 s | Act 2 — the evidence | What we actually know. Objects on screen *are* the evidence. |
| 60–75 s | Reveal | The answer to the spine question. Fastest cutting of the film. |
| 75–90 s | Meaning | Modern echo + title card. One calm shot is allowed here. End on an image, not a fade. |

Every 8–10 s must contain a payoff: new information, a new angle, or a type event. If you cannot name the beat's payoff, the beat is decoration.

## The visual-argument rule
For every narration sentence ask: *what on screen proves this?* The shot must show the claim (a dial, a diagram, a scroll), not generic scenery. Storyboards that say "atmosphere" where they should say "evidence" become boring films — beautiful wallpaper with a voiceover.

## Beat sheet — docs/beats.json
Single source of truth for shots, overlays and sfx:
```json
[
  { "t": 0.0, "dur": 2.4, "shot": "scroll-edge-ember", "verb": "push",
    "from": [0, 1.2, 1.6], "to": [0, 1.2, 0.4],
    "action": "papyrus edge curls into ember", "trans": "cut",
    "vo": "Imagine a stack of knowledge, alive with fire.", "type": null,
    "sfx": ["paper-crackle", "low-boom"] }
]
```
Rules: `dur` ≤ 4 s (median 2–3); every shot has exactly one `action`; `trans` defaults to `cut`; `vo` fragments must concatenate to the final script verbatim.

## Narration budget
130–150 words for 90 s. Sentence ≤ 18 words. One fact per sentence. Numbers are spoken as words and printed on screen. No sentence beginning "It is important to note".

## Script format (for AI narration)
One continuous block. Cues separated by visible gaps ("..." lines) so the take can be cut at sentence silences. Never a table of cue timings — timings are derived from the take, not the other way round.

## Deliverables
- `docs/script.md` — the block.
- `docs/beats.json` — shots, one action each.
- `docs/storyboard.md` — per beat: one line of visual, one line of VO.

## Anti-patterns
Saving the title for the last 14 s. One long take per idea. Narrating what is already visible. Two ideas in one sentence. A clip show of pretty renders with commentary attached.
