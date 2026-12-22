// What was done to each model (docs/site/model-history.md): when, by which AI model
// (with its version) and what was asked for, briefly. Keyed by the exported model id
// (`proc-...`), oldest entry first. The site shows it on the model page's History tab;
// it is not part of the game's meta. `pnpm models:older-than <version>` reads it.
//
// Recorded from 2026-12-22 on, never backfilled: a model without an entry was made
// before that. Every change of a model appends an entry in the same change.
//
// Kept apart from the designs on purpose, like linkTable.ts: it re-keys no model.
// No `node:` imports.

/**
 * - created: the model is new.
 * - rebuilt: its shape was made again as a whole; older work no longer shows.
 * - changed: a part was fixed or added; the rest is still the earlier entries' work.
 */
export type HistoryKind = "created" | "rebuilt" | "changed";

/** One modification of a model. */
export interface HistoryEntry {
  /** The day it was made, `YYYY-MM-DD`. */
  date: string;
  kind: HistoryKind;
  /** Who made it: the AI model's name and version ("Claude Opus 5.6"), or "manual" for a person's own edit. */
  by: string;
  /** What was asked for, reworded briefly by the agent. Public on the site: no names, addresses or secrets. */
  prompt: string;
}

/** The longest `prompt`, characters. */
export const HISTORY_PROMPT_MAX = 240;

export const MODEL_HISTORY: Readonly<Record<string, readonly HistoryEntry[]>> = {
  "proc-vehicle-bristol-lodekka": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Buses look too generic: rebuild it with its own front, side and rear shapes (half cab, bonnet, open rear platform)." },
  ],
  "proc-vehicle-cd-380": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Trains look too generic: rebuild it from photographs with its own front, side and rear shapes (split black mask, stepped cheeks, sloped roof edges)." },
  ],
  "proc-vehicle-cd-810": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Trains look too generic: rebuild it from photographs with its own front, side and rear shapes (flat riveted face, lamp boxes, folding doors, roof ventilators)." },
  ],
  "proc-vehicle-cd-y-coach": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Trains look too generic: rebuild it from photographs with its own front, side and rear shapes (rubber gangway rollers, high roof arch, framed windows, folding doors)." },
  ],
  "proc-vehicle-db-628": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Trains look too generic: rebuild it from photographs with its own front, side and rear shapes (raked one-piece windscreen, lamp band, low skirt, wide doors)." },
  ],
  "proc-vehicle-dr-vt1816": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Trains look too generic: rebuild it from photographs with its own front, side and rear shapes (round dome nose, tapered cockpit, winged emblem, portholes)." },
  ],
  "proc-vehicle-ikarus-260": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Buses look too generic: rebuild it with its own front, side and rear shapes (divided windscreen, black lamp panel, folding doors, full-width rear window)." },
  ],
  "proc-vehicle-ikarus-280": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Buses look too generic: rebuild it with its own front, side and rear shapes (divided windscreen, black lamp panel, four folding doors, black bellows)." },
  ],
  "proc-vehicle-leyland-national": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Buses look too generic: rebuild it with its own front, side and rear shapes (curved windscreen, three-pane dome, roof pod)." },
  ],
  "proc-vehicle-neoplan-skyliner": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Buses look too generic: rebuild it with its own front, side and rear shapes (raked upper windscreen, diagonal side ribbons)." },
  ],
  "proc-vehicle-new-routemaster": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Buses look too generic: rebuild it with its own front, side and rear shapes (diagonal glazing, domed tail)." },
  ],
  "proc-vehicle-rah-tank-wagon": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Trains look too generic: rebuild it from photographs with its own front, side and rear shapes (round vessel with sunshade, valve dome, cranked ladder, leaf-sprung bogies)." },
    { date: "2026-12-22", kind: "changed", by: "Claude Opus 5.6", prompt: "Match the real liquefied gas wagon: fuel first with oil still allowed, a 48 t load, a 33 t empty weight." },
  ],
  "proc-vehicle-skoda-706-rto": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Buses look too generic: rebuild it with its own front, side and rear shapes (rounded nose, split windscreen, chrome grille)." },
  ],
  "proc-vehicle-tatra-t3": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Trams look too generic: rebuild it with its own front, side and rear shapes (bowed windscreen, roof dome with the route plate, round lamps in the red belt)." },
  ],
  "proc-vehicle-tgv": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Trains look too generic: rebuild it from photographs with its own front, side and rear shapes (creased wedge nose, wrapped lamp panels, coupler cover, roof hood)." },
  ],
  "proc-vehicle-tgv-duplex": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Trains look too generic: rebuild it from photographs with its own front, side and rear shapes (blunt beak, slanted lamp glasses, two window decks, coloured door fields)." },
  ],
  "proc-vehicle-vectron": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Trains look too generic: rebuild it from photographs with its own front, side and rear shapes (faceted black front, slanted lamps, ribbed sides, four pantographs)." },
  ],
};

type HistoryTable = Readonly<Record<string, readonly HistoryEntry[]>>;

/** A model's history, oldest first; empty when none is recorded. */
export function historyOf(id: string, table: HistoryTable = MODEL_HISTORY): readonly HistoryEntry[] {
  return Object.prototype.hasOwnProperty.call(table, id) ? table[id]! : [];
}

/** The version a maker's name ends with ("Claude Opus 5.6" -> [5, 6]); null for a person or a name without one. */
export function makerVersion(by: string): [number, number] | null {
  const m = /^[A-Z][A-Za-z -]* (\d+)(?:\.(\d+))?$/.exec(by);
  return m ? [Number(m[1]), Number(m[2] ?? 0)] : null;
}

/** What is wrong with the table, one line per problem. */
export function historyTableProblems(ids: Iterable<string>, table: HistoryTable = MODEL_HISTORY): string[] {
  const known = new Set(ids);
  const out: string[] = [];
  for (const [id, entries] of Object.entries(table)) {
    if (!known.has(id)) out.push(`${id}: no such model`);
    if (!entries.length) out.push(`${id}: an empty history`);
    entries.forEach((e, i) => {
      const at = `${id} ${e.date}`;
      const day = new Date(`${e.date}T00:00:00Z`);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(e.date) || Number.isNaN(day.getTime()) || day.toISOString().slice(0, 10) !== e.date) out.push(`${at}: not a YYYY-MM-DD date`);
      if (i > 0 && e.date < entries[i - 1]!.date) out.push(`${at}: older than the entry before it`);
      if (i > 0 && e.kind === "created") out.push(`${at}: created after an earlier entry`);
      if (e.by !== "manual" && !makerVersion(e.by)) out.push(`${at}: "${e.by}" is not a model name with its version, nor "manual"`);
      if (!e.prompt.trim()) out.push(`${at}: no prompt`);
      if (e.prompt.length > HISTORY_PROMPT_MAX) out.push(`${at}: a prompt over ${HISTORY_PROMPT_MAX} characters`);
    });
  }
  return out;
}

/** Which of `ids` were last made as a whole by a model older than `version`. */
export interface OlderModels {
  /** Last created or rebuilt by an older version. */
  older: string[];
  /** No creation or rebuild recorded: made before the history was kept. */
  unrecorded: string[];
}

/** Compares version numbers alone, whatever the model's name; a `changed` entry does not make a model newer. */
export function modelsOlderThan(ids: Iterable<string>, version: readonly [number, number], table: HistoryTable = MODEL_HISTORY): OlderModels {
  const out: OlderModels = { older: [], unrecorded: [] };
  for (const id of ids) {
    const made = historyOf(id, table).filter((e) => e.kind !== "changed").at(-1);
    const v = made && makerVersion(made.by);
    if (!made) out.unrecorded.push(id);
    else if (v && (v[0] < version[0] || (v[0] === version[0] && v[1] < version[1]))) out.older.push(id);
  }
  return out;
}
