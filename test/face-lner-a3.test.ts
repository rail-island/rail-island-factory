// What makes the LNER A3 recognisable (docs/models/recognisable-trains.md, "lner-a3"): the round smokebox door, the
// chimney and dome over a big boiler, the running board that sweeps up over the drivers with its splashers and the
// curved name plate, the short tall cab, the eight-wheeled corridor tender - and what each livery's state had.
import { describe, expect, it } from "vitest";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";
import { A3_AXLES, A3_BOARD, A3_TENDER_AXLES } from "../generator/lnerA3";
import { findCoplanarOverlaps } from "../generator/coplanar";
import type { ParamValues } from "../generator/design";
import { toGlb } from "../generator/generate";
import { lnerA3, lnerA3Lod, WORLD_STEAM_DESIGNS } from "../generator/worldSteamLocos";

type Model = ReturnType<typeof lnerA3>;
const LIVERIES = ["appleGreen", "brGreen", "usTour", "preserved", "wartimeBlack"] as const;
/** The drawn parts under the scope `id` (everything without one). */
function parts(m: Model, id?: string): LeafNode[] {
  const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
  const find = (n: TreeNode): LeafNode[] => (n.id.split("/").pop()!.replace(/-\d+$/, "") === id ? leaves(n) : isLeaf(n) ? [] : n.children.flatMap(find));
  const root = m.sourceTree("x", "x").root;
  return (id ? find(root) : leaves(root)).filter((n) => n.tri[1] > 0);
}
const box = (ps: LeafNode[]) => {
  expect(ps.length).toBeGreaterThan(0);
  return { min: [0, 1, 2].map((i) => Math.min(...ps.map((p) => p.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...ps.map((p) => p.max![i]!))) };
};
/** Metres behind the front buffer heads. */
const back = (x: number): number => 13.6 / 2 - x;

describe("the LNER A3", () => {
  it.each(LIVERIES)("%s: a round door as wide as the smokebox, a short chimney and a dome above the boiler", (livery) => {
    const m = lnerA3({ livery });
    const door = box(parts(m, "smokebox-door"));
    const smokebox = box(parts(m, "smokebox"));
    expect((door.max[2]! - door.min[2]!) / (smokebox.max[2]! - smokebox.min[2]!)).toBeGreaterThan(0.85);
    const chimney = box(parts(m, "chimney")), dome = box(parts(m, "domes"));
    for (const b of [chimney, dome]) {
      expect(b.max[1]! - smokebox.max[1]!).toBeGreaterThan(0.15);
      expect(b.max[1]).toBeLessThan(4.0);
    }
    expect(back(chimney.max[0]!)).toBeLessThan(2.6);
  });

  it("draws each livery's state: deflectors, double chimney and long dome only on 60103", () => {
    const len = (livery: string, id: string) => { const b = box(parts(lnerA3({ livery }), id)); return b.max[0]! - b.min[0]!; };
    expect(parts(lnerA3({ livery: "appleGreen" }), "smoke-deflectors")).toHaveLength(0);
    expect(parts(lnerA3({ livery: "brGreen" }), "smoke-deflectors").length).toBeGreaterThan(0);
    expect(len("brGreen", "chimney")).toBeGreaterThan(len("appleGreen", "chimney") + 0.3);
    expect(len("brGreen", "domes")).toBeGreaterThan(1.5);
    expect(len("appleGreen", "domes")).toBeLessThan(1);
  });

  it("sweeps the running board up over the drivers and down to the cab, a splasher over each driver", () => {
    const y = (x: number): number => { const i = A3_BOARD.findIndex((p) => p[0] >= x); const [a, b] = [A3_BOARD[i - 1]!, A3_BOARD[i]!]; return a[1] + ((x - a[0]) / (b[0] - a[0])) * (b[1] - a[1]); };
    expect(y(7)).toBeGreaterThan(y(2.4) + 0.15);
    expect(y(12)).toBeLessThan(y(7) - 0.55);
    const m = lnerA3({});
    const s = box(parts(m, "splasher"));
    expect(s.max[1]).toBeGreaterThan(y(7) + 0.15);
    expect(back(s.max[0]!)).toBeLessThan(A3_AXLES.coupled[0]);
    expect(back(s.min[0]!)).toBeGreaterThan(A3_AXLES.coupled[2]);
    const plate = box(parts(m, "name-plate"));
    expect(back((plate.min[0]! + plate.max[0]!) / 2)).toBeCloseTo(A3_AXLES.coupled[1], 1);
    expect(plate.max[1]).toBeGreaterThan(s.max[1]! - 0.01);
  });

  it.each(LIVERIES)("%s: a short tall cab, two windows a side in its upper half", (livery) => {
    const m = lnerA3({ livery });
    const cab = box(parts(m, "cab"));
    expect(cab.max[1]! - cab.min[1]!).toBeGreaterThan(cab.max[0]! - cab.min[0]!);
    const side = parts(m, "windows").filter((p) => p.material === "glass" && p.min![2]! > 0);
    expect(side).toHaveLength(2);
    expect(box(side).min[1]).toBeGreaterThan(2.4);
  });

  it.each(LIVERIES)("%s: stays in the British gauge, wheels, rods and valve gear in parts of their own", (livery) => {
    for (const unit of ["locomotive", "tender"]) {
      const b = box(parts(lnerA3({ livery, unit })));
      expect(b.max[1]).toBeLessThanOrEqual(4.0);
      expect(b.max[2]! - b.min[2]!).toBeLessThanOrEqual(2.82);
    }
    const root = lnerA3({ livery }).sourceTree("x", "x").root;
    const names = isLeaf(root) ? "" : root.children.map((n) => n.id).join(" ");
    for (const n of ["wheelset", "coupling-rod", "main-rod", "expansion-link", "radius-rod"]) expect(names).toContain(n);
  });

  it("couples an eight-wheeled corridor tender: LNER on apple green, the crest on BR green", () => {
    expect(A3_TENDER_AXLES).toHaveLength(4);
    const m = lnerA3({ unit: "tender" });
    const conn = box(parts(m, "corridor-connection"));
    expect(conn.max[1]! - conn.min[1]!).toBeGreaterThan(2);
    expect(parts(m, "sides").some((p) => p.material === "letter")).toBe(true);
    expect(parts(m, "crest")).toHaveLength(0);
    expect(parts(lnerA3({ unit: "tender", livery: "brGreen" }), "crest").length).toBeGreaterThan(0);
  });

  it("keeps the distant model's outline: the boiler above the board, the length", () => {
    for (const livery of LIVERIES) for (const unit of ["locomotive", "tender"]) {
      const [near, far] = [box(parts(lnerA3({ livery, unit }))), box(parts(lnerA3Lod({ livery, unit })))];
      expect(Math.abs(near.max[1]! - far.max[1]!)).toBeLessThan(0.12);
      expect(Math.abs(near.max[0]! - far.max[0]!)).toBeLessThan(0.6);
    }
  });

  it("draws the later states from their photographs: the tour's pilot, bell and arms, the deflectors of 2004 and 2012", () => {
    const has = (livery: string, id: string) => parts(lnerA3({ livery }), id).length > 0;
    for (const id of ["pilot", "bell", "arms"]) for (const livery of LIVERIES) expect(has(livery, id), `${livery} ${id}`).toBe(livery === "usTour");
    for (const livery of LIVERIES) expect(has(livery, "smoke-deflectors"), livery).toBe(["brGreen", "preserved", "wartimeBlack"].includes(livery));
    // the pilot clears the rail and stays ahead of the bogie's wheels
    const pilot = box(parts(lnerA3({ livery: "usTour" }), "pilot"));
    expect(pilot.min[1]).toBeGreaterThan(0.1);
    expect(back(pilot.min[0]!)).toBeLessThan(A3_AXLES.lead[0] - 0.965 / 2);
    // plain black is not lined
    expect(has("preserved", "lining")).toBe(true);
    expect(has("wartimeBlack", "lining")).toBe(false);
  });

  it("carries the train's headboard over the door's handrail, on the engine only when chosen", () => {
    expect(parts(lnerA3({}), "headboard")).toHaveLength(0);
    for (const livery of LIVERIES) {
      const m = lnerA3({ livery, headboard: "flyingScotsman" });
      const b = box(parts(m, "headboard"));
      expect(b.min[1]).toBeGreaterThan(3.3);
      expect(b.max[1]).toBeLessThan(3.9);
      expect(m.exteriorTriangleCount(), livery).toBeLessThanOrEqual(16_000);
    }
  });

  it("offers three tenders: the corridor one, coal rails without a corridor, a second one without coal", () => {
    const has = (tender: string, id: string) => parts(lnerA3({ unit: "tender", tender }), id).length > 0;
    expect(["coal", "coal-rails", "corridor-connection", "water-deck"].map((id) => has("corridor", id))).toEqual([true, false, true, false]);
    expect(["coal", "coal-rails", "corridor-connection", "water-deck"].map((id) => has("coalRails", id))).toEqual([true, true, false, false]);
    expect(["coal", "coal-rails", "corridor-connection", "water-deck"].map((id) => has("water", id))).toEqual([false, false, true, true]);
    for (const tender of ["coalRails", "water"]) for (const livery of LIVERIES) {
      const [near, far] = [box(parts(lnerA3({ livery, unit: "tender", tender }))), box(parts(lnerA3Lod({ livery, unit: "tender", tender })))];
      expect(near.max[1]).toBeLessThanOrEqual(4.0);
      expect(Math.abs(near.max[1]! - far.max[1]!), `${livery} ${tender}`).toBeLessThan(0.12);
    }
  });

  it("weighs every livery's every tender as a tender without power", () => {
    const d = WORLD_STEAM_DESIGNS.find((x) => x.id === "proc-vehicle-lner-a3")!;
    for (const livery of LIVERIES) for (const tender of ["corridor", "coalRails", "water"]) {
      const chosen = { unit: "tender", ...(livery === "appleGreen" ? {} : { livery }), ...(tender === "corridor" ? {} : { tender }) };
      const v = d.game!.variants!.find((x) => JSON.stringify(Object.entries(x.params).sort()) === JSON.stringify(Object.entries(chosen).sort()));
      expect(v?.power, JSON.stringify(chosen)).toBe(0);
    }
  });

  it("has no flickering faces in any livery, with the headboard or behind any tender", () => {
    for (const livery of LIVERIES) for (const v of [{ headboard: "flyingScotsman" }, { unit: "tender" }, { unit: "tender", tender: "coalRails" }, { unit: "tender", tender: "water" }] as ParamValues[])
      expect(findCoplanarOverlaps(toGlb("x", lnerA3({ livery, ...v }))), JSON.stringify({ livery, ...v })).toEqual([]);
  });
});
