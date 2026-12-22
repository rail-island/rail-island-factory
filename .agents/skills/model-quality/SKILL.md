---
name: model-quality
description: Score how much the confirmed vehicle models look like their real vehicles, by comparing each with its reference photographs from the same angle, and rank the weakest ones for redrawing. Use when the user asks which models are weak, which to improve next, to score or rate models, or to check that a redrawn vehicle got better. Not for building or changing a model.
---

# Model quality

Scores every confirmed vehicle from 0 to 100 for likeness to its photographs. **Quality only**: how popular a model is never enters the score
or the order. Drafts and inbox models are not scored. Scores live in `quality/scores.json` (docs/models/quality-score.md).

Cost: about 10,000 tokens a vehicle for the triage and 7,500 for each of its two judgements. Tell the user the size of a large run first.

## Run

`W` is a folder in your scratchpad, never the repository. `S` is `.agents/skills/model-quality/scripts`.

1. **Prepare** (no AI): `pnpm exec tsx $S/prep.mts $W all 0/4` with shards 0 to 3 at once, or a list of ids in place of `all`.
   `all` skips a vehicle whose model has not changed since its score. Vehicles without a photograph are printed: report them as "needs photos".
2. **Triage**: one agent for about 20 vehicles, following [TRIAGE.md](TRIAGE.md), each writing `$W/triage/NN.json`. It picks up to four
   photographs a vehicle, their angle, the model's matching end and parameter values, and whether the paint really matches.
3. **Sheets**: `pnpm exec tsx $S/sheets.mts $W 0/4`, four shards at once. Fix every `BLANK` and `bad params` line. Then **look at a
   dozen sheets yourself**, and at an overview of all: a wrong end, a wrong livery flag or a tiny model is the sheet's fault, not the model's.
   A model drawn nose +Z (some aeroplanes and one ferry) must be in `NOSE_Z` in `sheets.mts`.
4. **Deal**: `node $S/batches.mjs $W 20 <anchors>`. Every vehicle goes to two judges. Anchors are three vehicles spread over the scale,
   put in every batch: `db-212` (42), `ge-es44ac` (69) and `vectron` (87), or others once those are redrawn. An anchor's own score is not
   rewritten.
5. **Judge**: one agent a batch, following the `RULES.md` in its folder ([JUDGE.md](JUDGE.md)), on the newest model available. A judge
   sees only its folder and is never told which models are new.
6. **Collect**: `node $S/collect.mjs $W <date> <anchors>`. Judge again what it lists as missing or far apart.
7. **Head to head**: the eight to twelve weakest, every pair, two judges: "which is the poorer likeness of its own photographs?" This sets
   the order at the bottom, where scores are too close to rank.
8. **Check the judges**: compare the weakest ones with their photographs yourself before you report.

## Reading the scores

- A difference under 10 points is a tie: two judges differ by about 4 on average and 18 at most, and so does the same sheet judged twice.
- In the pilot nine trains scored 53 on average before their redraw and 85 after it; the lowest new score was above the highest old one.
- Below about 60, redraw. Above about 75, leave alone.
- Recognising the model in plain grey was tried and dropped: judges named most old models too, so it did not separate good from bad.
- The judges share one AI model and may share a blind spot. When the user disagrees with a score, the user is right: note why in JUDGE.md.

## After a redraw

Score the changed vehicles again with their ids in place of `all`, with the anchors, and report before and after.
