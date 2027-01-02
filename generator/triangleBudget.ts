// The full-detail triangle budget of the street vehicles - buses, trucks, vans and trams -
// by their length (docs/models/vehicles.md, "Triangle budget"). Rail vehicles have 16,000 a
// car, animal-drawn ones their own rule (docs/models/animal-drawn-vehicles.md).
//
// A module of its own on purpose: rig.ts and worldTramKit.ts are part of the designs' build
// keys (docs/guide/build-cache.md), so a rule kept there would rebuild models it does not
// change. No design imports this.

import type { MeshBuilder } from "./meshBuilder.ts";

/** What the two ends and the running gear cost at any length. */
const BASE = 6_000;
/** The sides, the roof and the underframe, a metre. */
const PER_METRE = 500;
/** A bellows and the two section ends at it. */
const PER_JOINT = 1_500;
/** No vehicle has less: a short van has as much of a face as a bus. */
const LEAST = 10_000;
const STEP = 500;

/** The budget of a street vehicle `length` metres long with `joints` bellows, to the nearest 500. */
export function streetTriangleBudget(length: number, joints = 0): number {
  return Math.max(LEAST, Math.round((BASE + PER_METRE * length + PER_JOINT * joints) / STEP) * STEP);
}

/**
 * The budget of a built bus, truck or tram: its length over everything drawn (a semi-truck's
 * with its trailer) and its rig's joints (a semi-trailer's hitch has none). It counts the
 * exterior, with a truck's largest load; the interior has its own budget.
 */
export function streetBudgetOf(model: MeshBuilder): number {
  // the builder's own triangles, read past `protected` as superlod.ts does: an accessor in
  // meshCore.ts would rewrite every model's JS module
  const groups = (model as unknown as { groups: ReadonlyMap<string, { pos: readonly number[] }> }).groups;
  let [x0, x1] = [Infinity, -Infinity];
  for (const { pos } of groups.values()) {
    for (let i = 0; i < pos.length; i += 3) {
      x0 = Math.min(x0, pos[i]!);
      x1 = Math.max(x1, pos[i]!);
    }
  }
  if (x1 < x0) throw new Error("streetBudgetOf: an empty model");
  return streetTriangleBudget(x1 - x0, model.rig?.joints?.length ?? 0);
}
