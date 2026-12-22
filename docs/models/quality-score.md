# Quality scores

**Covers** - how much each confirmed vehicle looks like its real one: the score from 0 to 100 in `quality/scores.json`, how it is made and
how to read it.
**Code** - `quality/scores.json`, `.agents/skills/model-quality/`
**See also** - [vehicles.md](vehicles.md), [../site/workshop.md](../site/workshop.md), [../site/model-history.md](../site/model-history.md)

## What a score is

AI judges compare the model with up to four of its reference photographs, each beside a render from about the same angle, and give every
part 0 to 4 points. The score is the weighted mean, 0 to 100: front 35, proportions 20, windows and doors 15, paint 15, roof and running
gear 10, rear 5. A part no photograph shows is left out. Two judges score every vehicle on their own; the score is their mean.

It measures likeness only. It does not say how popular, detailed or cheap to draw a model is. A difference under 10 points is a tie.

Only confirmed vehicles with at least one usable photograph have a score. Drafts, inbox models, buildings, animals and trees have none.

## `quality/scores.json`

`vehicles` is keyed by model id:

| Field | Meaning |
|---|---|
| `score` | the mean of the judges, 0 to 100 |
| `each` | each judge's own score |
| `parts` | the mean points of every part, 0 to 4, or null when no photograph shows it |
| `faults` | the differences the judges named, each judge's worst first |
| `photos` | the photographs it was compared with |
| `paintSeen` | whether one of them shows the model's own paint |
| `model` | a hash of the model as it was scored; another hash means the score is out of date |
| `date` | when it was scored |

The file is written by the `model-quality` skill, never by hand. Nothing in the build, the site or the game reads it.
