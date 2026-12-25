// The Peterbilt 379's trailers' own detail and its flatbed's loads (docs/models/world-trucks.md), drawn on the
// world truck kit through `trailerExtras`. Its tractor: peterbilt379Cab.ts and peterbilt379Gear.ts.

import { fan } from "./americanTruckCab.ts";
import { cementItems, lumberItems, lumberLoad } from "./loadKit.ts";
import { ngon } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { flatCrates, flatTubes } from "./truckLoads.ts";
import { ord, type Kit, type TrailerSpec } from "./truckKit.ts";

/**
 * The flatbed's loads (docs/models/loads.md): the kit's lumber, tubes and crates, and its pallets of cement
 * and bunches of logs in the same places, sizes and steps but drawn lighter, so that the detailed tractor and
 * the largest load keep the budget together.
 */
function flatbedCargo(k: Kit, x0: number, x1: number, hw: number, floor: number): void {
  const mid = (x0 + x1) / 2;
  const len = x1 - x0;
  const lumber = { rows: Math.max(1, Math.round(len / 4.2)), across: 2, high: 2, h: 0.7 };
  k.itemLoad(["lumber"], mid, floor, lumberItems(lumber), (item) => k.m.scope("lumber", () => {
    lumberLoad(k.m, x0, x1, -hw, hw, floor, { ...lumber, item });
    k.keep("loadLumber", x0, x1, floor, floor + 1.6, -hw, hw);
  }));
  const cement = { rows: Math.max(1, Math.floor((len + 0.1) / 1.25)), across: 2 };
  const pitch = (len + 0.1) / cement.rows;
  k.itemLoad(["cement"], mid, floor, cementItems(cement), (item) => k.m.scope("cement", () => {
    /** A block's plan drawn in by `e`. */
    const plan = (a: number, b: number, c: number, d: number, e: number): Array<[number, number]> => [[a + e, c + e], [a + e, d - e], [b - e, d - e], [b - e, c + e]];
    for (let r = 0; r < cement.rows; r++) for (let i = 0; i < 2; i++) item(r * 2 + i, () => {
      const [a, b] = [x0 + r * pitch, x0 + (r + 1) * pitch - 0.1];
      const [c, d] = i === 0 ? [-hw, -0.05] : [0.05, hw];
      k.m.box("loadPallet", (a + b) / 2, (c + d) / 2, b - a, d - c, floor + 0.001, floor + 0.14);
      // six tiers, each leaning in to its top, so the grooves between them read from afar
      for (let t = 0; t < 6; t++) {
        const y = floor + 0.14 + t * 0.12;
        k.m.loft("loadCement", plan(a, b, c, d, 0.01), y, plan(a, b, c, d, 0.045), y + 0.12, t === 5);
      }
    });
    k.keep("loadCement", x0, x1, floor, floor + 0.86, -hw, hw);
  }));
  const R = 0.2;
  const layers = [5, 4, 5];
  k.itemLoad(["wood"], mid, floor, 28, (item) => k.m.scope("logs", () => {
    let n = 0;
    for (const [ba, bb] of [[mid + 0.15, x1], [x0, mid - 0.15]] as const) layers.forEach((across, row) => {
      for (let i = 0; i < across; i++) {
        const nth = n++;
        item(nth, () => {
          if (nth === 0) for (let j = 0; j < 6; j++) {
            const x = x0 + 0.25 + ((len - 0.5) * j) / 5;
            k.pair("loadDark", x - 0.05, x + 0.05, floor + 0.001, floor + 1.15, hw - 0.02, hw + 0.06);
          }
          const bark = ngon(8, R * 0.97, Math.PI / 8, (i - (across - 1) / 2) * 2 * R, floor + R + row * 2 * R * 0.88);
          const xa = ba + ((i + row) % 3) * 0.12;
          const xb = bb - ((i * 2 + row) % 3) * 0.1;
          k.m.sweep((i + row) % 2 ? "loadBark" : "loadBarkDark", "x", bark, xa, bark, xb, false);
          for (const [x, e] of [[xa, -1], [xb, 1]] as const) fan(k.m, "loadLogEnd", bark.map((q): Vec3 => [x, q[1], q[0]]), [e, 0, 0]);
        });
      }
    });
    k.keep("loadBark", x0, x1, floor, floor + 1.1, -hw, hw);
  }));
  flatTubes(k, x0, x1, hw, floor);
  flatCrates(k, x0, x1, hw, floor);
}

/**
 * The 379's trailers' own detail (TrailerSpec.trailerExtras): a US flatbed's two
 * tapered main beams under the deck, deepest between the landing gear and the
 * axles; a dry van's posts along its sides and the red and white reflective tape
 * on its bottom rail.
 */
export function peterbilt379Trailer(k: Kit, t: TrailerSpec, a: { ox: number; rear: number; frameTop: number }): void {
  const b = t.body;
  const X = (u: number): number => a.ox - u;
  if (b.kind === "flatbed") {
    const deck = b.floor - 0.14;
    const u0 = (t.legs ?? t.pin + 2.3) + 0.35;
    const u1 = t.axles[0]!.at - 1.0;
    const deep = deck - 0.5;
    // the beams' web in side view: deep in the middle, shallow at both ends
    const web: Array<[number, number]> = [[X(u0), deck + 0.004], [X(u0 + 2.0), deep], [X(u1 - 2.0), deep], [X(u1), deck + 0.004]];
    for (const s of [-1, 1]) {
      const [za, zb] = ord(s * 0.42, s * 0.47);
      k.m.sweep("chassis", "z", web, za, web, zb);
      // the bottom flange under the deep part
      k.blk("chassis", X(u1 - 2.0), X(u0 + 2.0), deep - 0.03, deep + 0.004, ...ord(s * 0.37, s * 0.52));
    }
    flatbedCargo(k, X(b.to) + 0.1, X(b.from) - 0.15, (b.hw ?? 1.25) - 0.04, b.floor);
    return;
  }
  if (b.kind === "box") {
    const hwb = b.hw ?? 1.27;
    const x0 = X(b.to);
    const x1 = X(b.from);
    const n = Math.round((x1 - x0) / 1.22);
    for (const s of [-1, 1]) {
      for (let i = 1; i < n; i++) {
        const x = x0 + ((x1 - x0) * i) / n;
        k.sidePanel("body2", s, hwb, x - 0.02, x + 0.02, b.floor + 0.14, b.top - 0.1, 0.008, 0.02);
      }
      // the reflective tape: red and white along the bottom rail, proud of it
      const m = Math.round((x1 - x0) / 0.6);
      for (let i = 0; i < m; i += 2) {
        const xa = x0 + 0.15 + ((x1 - x0 - 0.3) * i) / m;
        const xb2 = x0 + 0.15 + ((x1 - x0 - 0.3) * (i + 1)) / m;
        k.sidePanel(i % 4 === 0 ? "reflector" : "plate", s, hwb, xa, xb2, b.floor + 0.05, b.floor + 0.1, 0.022, 0.02);
      }
    }
  }
}

