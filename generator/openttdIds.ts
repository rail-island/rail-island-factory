// The committed OpenTTD id table (generator/openttdIds.json; docs/site/openttd-export.md,
// "Ids"): the GRF id of every model's one-click download and the block of part ids
// of every preset and formation, unique across all models per OpenTTD vehicle
// type and id page, so a saved game keeps its vehicles whatever else changes. Ids are only
// ever appended (`pnpm openttd:ids`), never reused: a key no longer exported stays,
// retired, and a renamed one takes its old block through an alias.

import {
  blockSizeFor, FIRST_LOCAL_ID, LAST_ID_PAGE, LAST_TABLE_ID, MODEL_GRF_FIRST, MODEL_GRF_LAST, type OpenttdFeature,
} from "../src/openttd/properties.ts";
import type { OpenttdFormationCar, OpenttdIds, ParamValues, ProceduralDesign } from "./design.ts";
import TABLE_JSON from "./openttdIds.json";

/** One block of part ids: its first id and how many it holds. */
export interface IdBlock {
  id: number;
  size: number;
  /** Its id page, from 2 (absent: page 1): every page reuses FIRST_LOCAL_ID..LAST_TABLE_ID. */
  page?: number;
  /** Set on a key no longer exported: its ids stay taken. */
  retired?: true;
}

const pageOf = (b: IdBlock): number => b.page ?? 1;
/** The model a block's key belongs to ("proc-vehicle-cd-163?livery=cd362" -> "proc-vehicle-cd-163"). */
const modelOfKey = (key: string): string => key.slice(0, key.indexOf("?"));

export interface IdTable {
  version: 1;
  /** Model id -> its one-click GRF id's low 16 bits. */
  grf: Record<string, number>;
  /** Per vehicle type: item key -> its block. */
  vehicles: Record<OpenttdFeature, Record<string, IdBlock>>;
  /** A renamed item's new key -> the old key whose block it takes. */
  aliases: Record<string, string>;
}

export const OPENTTD_ID_TABLE = TABLE_JSON as IdTable;

/** A preset's key: its model and sorted non-default values ("proc-vehicle-cd-163?livery=cd362"). */
export function presetKey(model: string, params: ParamValues): string {
  return `${model}?${Object.keys(params).sort().map((k) => `${k}=${params[k]}`).join("&")}`;
}

/** A formation's key ("proc-vehicle-shinkansen-0?formation=8 cars"). */
export function formationKey(model: string, name: string): string {
  return `${model}?formation=${name}`;
}

/** One item a design exports: its key and the cars it is made of (a preset: one). */
export interface WantedItem {
  key: string;
  cars: OpenttdFormationCar[];
}

/** What one exported design needs of the table: its type and its items. */
export interface WantedIds {
  model: string;
  feature: OpenttdFeature;
  presets: WantedItem[];
  formations: WantedItem[];
}

export function wantedIds(design: ProceduralDesign, feature: OpenttdFeature): WantedIds {
  const o = design.openttd ?? {};
  return {
    model: design.id,
    feature,
    presets: (o.presets ?? [{}]).map((p) => ({ key: presetKey(design.id, p), cars: [{ params: p }] })),
    formations: (o.formations ?? []).map((f) => ({ key: formationKey(design.id, f.name), cars: f.cars })),
  };
}

/** How many OpenTTD parts an item is drawn as: measured on its built cars (writeOpenttdIds.ts). */
export type MeasureParts = (wanted: WantedIds, item: WantedItem) => number;

/**
 * The table with every wanted key given an id: a new model the next GRF id, a
 * new item the next free block, sized to its measured parts (blockSizeFor;
 * `measure` is asked only for new items), or the block of the old key an alias
 * names; keys no longer wanted are marked retired, never removed. Returns the
 * table unchanged (deep-equal) when nothing is missing.
 *
 * Blocks are appended on the last page in use; one that does not fit there opens
 * the next page. A block on a page never overlaps a block of its own model on
 * another page, so a model's one-click GRF, which holds all its pages, has
 * distinct ids (docs/site/openttd-export.md, "Id pages").
 */
export function updateIds(table: IdTable, wanted: readonly WantedIds[], measure: MeasureParts): IdTable {
  const out: IdTable = JSON.parse(JSON.stringify(table)) as IdTable;
  for (const f of ["train", "road", "ship", "aircraft"] as const) out.vehicles[f] ??= {};
  out.aliases ??= {};
  let nextGrf = Math.max(MODEL_GRF_FIRST - 1, ...Object.values(out.grf)) + 1;
  const live = new Set<string>();
  for (const w of wanted) {
    if (out.grf[w.model] === undefined) {
      if (nextGrf > MODEL_GRF_LAST) throw new Error("the model GRF ids are used up");
      out.grf[w.model] = nextGrf++;
    }
    const blocks = out.vehicles[w.feature];
    const place = (size: number): IdBlock => {
      const all = Object.entries(blocks);
      let page = Math.max(1, ...all.map(([, b]) => pageOf(b)));
      for (; page <= LAST_ID_PAGE; page++) {
        let next = Math.max(FIRST_LOCAL_ID, ...all.filter(([, b]) => pageOf(b) === page).map(([, b]) => b.id + b.size));
        // the model's own blocks on other pages share its one-click GRF: step past them
        const own = all.filter(([k, b]) => pageOf(b) !== page && modelOfKey(k) === w.model).map(([, b]) => b).sort((a, b) => a.id - b.id);
        for (const b of own) if (next < b.id + b.size && b.id < next + size) next = b.id + b.size;
        if (next + size - 1 <= LAST_TABLE_ID) return { id: next, size, ...(page > 1 ? { page } : {}) };
      }
      throw new Error(`the ${w.feature} table ids are used up on every page`);
    };
    const add = (item: WantedItem) => {
      const key = item.key;
      live.add(`${w.feature}:${key}`);
      if (blocks[key]) {
        delete blocks[key]!.retired;
        return;
      }
      const size = blockSizeFor(measure(w, item));
      const old = out.aliases[key];
      if (old && blocks[old] && blocks[old]!.size >= size) {
        const b = blocks[old]!;
        blocks[key] = { id: b.id, size: b.size, ...(b.page ? { page: b.page } : {}) };
        return;
      }
      blocks[key] = place(size);
    };
    for (const item of w.presets) add(item);
    for (const item of w.formations) add(item);
  }
  for (const f of ["train", "road", "ship", "aircraft"] as const) {
    for (const [key, block] of Object.entries(out.vehicles[f])) {
      // an aliased old key hands its block on: it stays retired
      if (!live.has(`${f}:${key}`)) block.retired = true;
    }
  }
  return sortTable(out);
}

/** Keys in sorted order, so the file is written deterministically. */
function sortTable(t: IdTable): IdTable {
  const sorted = <T,>(o: Record<string, T>): Record<string, T> => Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
  return {
    version: 1,
    grf: sorted(t.grf),
    vehicles: { train: sorted(t.vehicles.train), road: sorted(t.vehicles.road), ship: sorted(t.vehicles.ship), aircraft: sorted(t.vehicles.aircraft) },
    aliases: sorted(t.aliases),
  };
}

/** A design's ids from the table, or null when the table lacks any of them (run `pnpm openttd:ids`). */
export function idsOf(design: ProceduralDesign, feature: OpenttdFeature, table: IdTable = OPENTTD_ID_TABLE): OpenttdIds | null {
  const w = wantedIds(design, feature);
  const grf = table.grf[w.model];
  const blocks = table.vehicles[feature] ?? {};
  const presets = w.presets.map((i) => blocks[i.key]);
  const formations = w.formations.map((i) => blocks[i.key]);
  if (grf === undefined || presets.some((b) => !b || b.retired) || formations.some((b) => !b || b.retired)) return null;
  const ref = (b: IdBlock | undefined) => ({ id: b!.id, size: b!.size, ...(b!.page ? { page: b!.page } : {}) });
  return { grf, presets: presets.map(ref), formations: formations.map(ref) };
}
