# A model's history

**Covers** - the record of what was done to each model: when, by which AI model and version, and what was asked for; the History tab, the rules for a new entry, and finding the models an older AI model made.
**Code** - `generator/historyTable.ts` (`MODEL_HISTORY`, `historyTableProblems`, `modelsOlderThan`), `generator/olderModels.ts` (`pnpm models:older-than`), `generator/catalog.ts` (`catalogRecord`: `history`), `generator/generate.ts` (the check), `src/ModelDetail.tsx`, `test/modelHistory.test.ts`
**See also** - [workshop.md](workshop.md) (web links, the model's other site-only table), [catalog-site.md](catalog-site.md) (the model page), [../guide/build-cache.md](../guide/build-cache.md)

## The table

`MODEL_HISTORY` holds a list of entries per model id, oldest first:

| Field | What |
|---|---|
| `date` | the day, `YYYY-MM-DD` |
| `kind` | `created` a new model; `rebuilt` its shape made again as a whole; `changed` a part fixed or added |
| `by` | the AI model with its version, `Claude Opus 5.6`; `manual` for a person's own edit |
| `prompt` | what the user asked for, reworded by the agent in a sentence or two (at most 240 characters) |
| `budget` | the full-detail triangle budget the model was made to: the cap its default build had to keep, not the count it came out at (`12_000`) |

The history starts on 2026-12-22 and is **not backfilled**: a model without an entry was
made before that. The build fails on an unknown model, a bad or out-of-order date, a name
without a version, a missing or overlong prompt, or a missing or invalid budget.

`budget` is required on a `created` or `rebuilt` entry dated 2027-01-03 or later
(`HISTORY_BUDGET_FROM`); older entries do not have it. A `changed` entry states it only when the
change was made to another budget than the model had. For a bus, truck or tram it is what
`streetBudgetOf` gives ([../models/vehicles.md](../models/vehicles.md#budget)); for a train of
several cars, the default build's.

It is a table of its own, not a field of the design, so adding an entry re-keys and
rebuilds no model. No game meta file carries it.

## Adding an entry

Every change that alters a model appends an entry in the same change, for each model it is
meant to alter. `by` is the AI model that did the work (a subagent's own, when one
did). The texts are public on the site: no names, addresses or secrets. A shared kit
change that only moves another model's bytes needs no entry. Old entries are never edited.

## The History tab

The model page shows a **History** tab for a model that has entries, newest first: date,
kind, AI model, the triangle budget where the entry states one, and the prompt under them (`#tab=history`).

## Finding older models

`pnpm models:older-than 5.6 [text]` lists the models (whose id contains the text) whose last
`created` or `rebuilt` entry is by a version older than 5.6, and separately those with no such
entry, which are older than the history itself. Version numbers alone are compared, whatever
the model's name. A `changed` entry does not count: a model with one repaired detail is still
the older model's work.
