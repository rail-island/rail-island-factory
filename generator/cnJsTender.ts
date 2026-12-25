// The eight-wheeled tender of the China Railways JS (cnJs.ts), 9.37 m from the drawbar to its rear
// coupler: a plain tall tank whose sides stand higher round the coal and curve down behind it, the red
// sole bar, two two-axle bogies with a coil spring either side of every axle box.
//
// Lengths are metres from the tender's front head (the engine's drawbar ends there), y up from the
// rail top, read off JS 8010's side view and JS 6500's (assets/cr-js/SOURCES.md): the sole bar's top at
// 1.3 m, the coal sides at 3.7 m, the water tank's deck at 3.38 m.

import { ngon } from "./meshBuilder.ts";
import type { LocoSpec } from "./steamLoco.ts";
import { mirrored, type Pt, type Steam } from "./steamParts.ts";
import { coupler, headlamp, onSide } from "./cnQjParts.ts";
import { BUREAU, DEPOT, END, JS_PALETTE, hanzi, jsBeam, jsEmblem, pipe, sideField, sidePlate, turned } from "./cnJsParts.ts";

export const T_END = 23.37 - END;
const BODY = { x0: 0.47, x1: 8.8, half: 1.5, foot: 1.3, top: 3.7, deck: 3.38 };
/** The coal sides' curve down to the tank's deck (x, y). */
const HUMP: readonly Pt[] = [[5.6, 3.7], [5.85, 3.67], [6.2, 3.5], [6.45, 3.41], [6.7, 3.38]];
/** Two bogies of 1.85 m wheelbase, 4.75 m apart. */
export const T_AXLES = [1.437, 3.287, 6.187, 8.037];
const BEAM_X = 8.94;
const bodyHalf = (top: number): Pt[] => [[BODY.half, BODY.foot], [BODY.half, top - 0.03], [BODY.half - 0.03, top]];

function body(t: Steam): void {
  const m = t.m;
  m.scope("coal space step", () => {
    for (let i = 0; i + 1 < HUMP.length; i++) m.sweep("paint", "x", mirrored(bodyHalf(HUMP[i]![1])), t.X(HUMP[i]![0]), mirrored(bodyHalf(HUMP[i + 1]![1])), t.X(HUMP[i + 1]![0]), false);
  });
  m.scope("sheet joints", () => {
    for (const s of [-1, 1]) {
      for (const x of [2.2, 4.3]) t.sideBox("seam", s, x, x + 0.015, BODY.foot + 0.04, BODY.top - 0.08, BODY.half - 0.01, BODY.half + 0.004);
      t.sideBox("seam", s, 6.75, 6.765, BODY.foot + 0.04, BODY.deck - 0.08, BODY.half - 0.01, BODY.half + 0.004);
      t.sideBox("seam", s, BODY.x0, BODY.x1 + 0.006, BODY.foot + 0.004, BODY.foot + 0.035, BODY.half - 0.01, BODY.half + 0.014);
    }
  });
  m.scope("sole bars", () => {
    for (const s of [-1, 1]) {
      t.sideBox("red", s, 0.45, BEAM_X - 0.03, 1.03, BODY.foot - 0.004, 1.4, BODY.half + 0.02);
      for (const y of [1.03, 1.27]) t.sideBox("red", s, 0.45, BEAM_X - 0.03, y - 0.004, y + 0.022, BODY.half, BODY.half + 0.045);
    }
  });
  m.scope("coal", () => {
    const w = 1.36;
    const st: ReadonlyArray<readonly [number, number, number]> = [[0.85, 3.64, 0.1], [1.5, 3.69, 0.34], [2.7, 3.7, 0.42], [3.9, 3.69, 0.3], [5.0, 3.67, 0.16], [5.7, 3.6, 0.04]];
    const ring = (i: number): Pt[] => { const [, y, h] = st[i]!; const j = i % 2 ? 0.12 : -0.08; return [[-w, 3.55], [w, 3.55], [w, y], [w * 0.55, y + h * (0.8 + j)], [j, y + h], [-w * 0.55, y + h * (0.8 - j)], [-w, y]]; };
    for (let i = 0; i + 1 < st.length; i++) m.sweep("coal", "x", ring(i), t.X(st[i]![0]), ring(i + 1), t.X(st[i + 1]![0]), i === 0 || i + 2 === st.length);
  });
  m.scope("front bulkhead", () => {
    // the hood closing the gap behind the cab, as round as its roof; the fall plate, the drawbar
    t.section("black", 0.12, BODY.x0 + 0.02, mirrored([[1.42, 1.36], [1.42, 3.5], [1.3, 3.8], [1.0, 4.0], [0.55, 4.14], [0, 4.19]]));
    t.box("dark", 0.1, 0.125, 1.95, 3.4, -0.6, 0.6);
    t.box("black", 0.06, BODY.x0 + 0.02, 1.8, 1.86, -1.2, 1.2);
    t.box("frame", 0.2, BODY.x0 + 0.012, 0.98, 1.4, -0.95, 0.95);
    t.box("frame", 0.008, 0.5, 0.82, 0.98, -0.14, 0.14);
  });
  m.scope("water deck", () => {
    t.box("fitting", 7.2, 7.85, BODY.deck - 0.01, BODY.deck + 0.11, -0.42, 0.42);
    t.box("seam", 7.25, 7.8, BODY.deck + 0.11, BODY.deck + 0.14, -0.37, 0.37);
    t.box("black", BODY.x1 - 0.42, BODY.x1 - 0.12, BODY.deck - 0.01, BODY.deck + 0.12, -0.13, 0.13);
  });
  // the lamp for running tender first
  headlamp(t, -1, BODY.x1 + 0.02, BODY.deck + 0.32, 0.205, 0.48);
  m.scope("tender lettering", () => {
    for (const s of [-1, 1]) {
      const z = BODY.half + 0.004;
      onSide(t, "white", s, 4.25, 1.92, z, jsEmblem(0.16));
      onSide(t, "white", s, 4.25, 1.72, z, hanzi(BUREAU, -0.56, 0, 0.14));
      onSide(t, "white", s, 4.25, 1.72, z, hanzi(DEPOT, 0.26, 0, 0.14));
      // the two small lines giving its load of water and coal, too small to read
      for (const y of [1.72, 1.83]) sideField(t, "white", s, [[1.0, y], [1.42, y], [1.42, y + 0.04], [1.0, y + 0.04]], z);
    }
  });
  m.scope("tender handrails", () => {
    for (const s of [-1, 1]) {
      const z = BODY.half + 0.04;
      pipe(t, "white", [[BODY.x1 - 0.03, 3.1, s * z], [BODY.x1 - 0.03, 1.42, s * z]], 0.022, 6);
      pipe(t, "white", [[0.55, 3.1, s * z], [0.55, 1.42, s * z]], 0.02, 5);
    }
    // the ladder up the rear wall, its rails hooked over the deck
    for (const z of [0.6, 1.0]) pipe(t, "fitting", [[BODY.x1 + 0.09, 1.25, z], [BODY.x1 + 0.09, BODY.deck + 0.28, z], [BODY.x1 - 0.02, BODY.deck + 0.36, z], [BODY.x1 - 0.18, BODY.deck + 0.28, z], [BODY.x1 - 0.18, BODY.deck - 0.02, z]], 0.02, 5);
    for (let y = 1.45; y < BODY.deck; y += 0.32) t.box("fitting", BODY.x1 + 0.07, BODY.x1 + 0.11, y, y + 0.03, 0.6, 1.0);
  });
  m.scope("underframe", () => {
    t.box("black", 0.44, BEAM_X - 0.02, 1.05, BODY.foot, -1.4, 1.4);
    t.box("black", 4.35, 5.15, 0.55, 1.05, -0.5, 0.5);
    for (const s of [-1, 1]) {
      turned(t, "fitting", [[4.32, 0.09], [4.4, 0.18], [5.1, 0.18], [5.18, 0.09]], s * 0.98, 0.82, 10);
      pipe(t, "pipe", [[0.9, 0.9, s * 1.3], [1.35, 1.18, s * 1.545], [2.3, 1.2, s * 1.545]], 0.026, 5);
    }
  });
  m.scope("rear draw gear", () => {
    jsBeam(t, -1, BEAM_X);
    coupler(t, -1, T_END, BEAM_X);
  });
}

/** A bogie: the side bar over its springs, every axle box between two coil springs, the bolster. */
function tenderTruck(t: Steam, b: { x0: number; x1: number }): void {
  const m = t.m;
  const [a, c] = T_AXLES.filter((x) => x > b.x0 && x < b.x1) as [number, number];
  const mid = (a + c) / 2;
  t.box("frame", a - 0.45, c + 0.45, 0.68, 0.98, -0.6, 0.6);
  t.box("black", mid - 0.24, mid + 0.24, 0.62, 1.04, -1.08, 1.08);
  for (const s of [-1, 1]) {
    t.sideBox("black", s, a - 0.52, c + 0.52, 0.88, 1.02, 0.9, 1.16);
    sidePlate(t, "fitting", s, [[mid - 0.62, 0.36], [mid + 0.62, 0.36], [mid + 0.36, 0.62], [mid - 0.36, 0.62]], 0.92, 1.04);
    t.sideBox("fitting", s, a - 0.46, c + 0.46, 0.34, 0.41, 0.92, 1.04);
    for (const x of [a, c]) {
      t.sideBox("fitting", s, x - 0.14, x + 0.14, 0.32, 0.76, 0.88, 1.16);
      t.cylZ("seam", x, 0.52, Math.min(s * 1.16, s * 1.2), Math.max(s * 1.16, s * 1.2), 0.13, 10);
      t.sideBox("black", s, x - 0.06, x + 0.06, 0.76, 0.9, 0.96, 1.1);
      for (const e of [-1, 1]) {
        // a spring's visible turns
        const ring = (r: number) => ngon(8, r, 0, t.X(x + e * 0.28), s * 1.04);
        for (let k = 0; k < 4; k++) {
          const y = 0.41 + k * 0.117;
          m.loft("seam", ring(0.1), y, ring(0.125), y + 0.045, false);
          m.loft("dark", ring(0.125), y + 0.045, ring(0.1), y + 0.117, false);
        }
      }
      // the red brake shoes beside the wheel
      t.sideBox("red", s, x + (x < mid ? 0.54 : -0.62), x + (x < mid ? 0.62 : -0.54), 0.28, 0.72, 0.74, 0.84);
    }
  }
}

export function tenderSpec(): LocoSpec {
  return {
    title: "CR JS tender",
    palette: JS_PALETTE,
    heads: [0, T_END],
    beams: { front: false, rear: false },
    prisms: [
      { name: "coal space", x0: BODY.x0, x1: HUMP[0]![0], half: bodyHalf(BODY.top) },
      { name: "water tank", x0: HUMP[HUMP.length - 1]![0], x1: BODY.x1, half: bodyHalf(BODY.deck) },
    ],
    bogies: [{ x0: T_AXLES[0]! - 0.65, x1: T_AXLES[1]! + 0.65, y: 0.62 }, { x0: T_AXLES[2]! - 0.65, x1: T_AXLES[3]! + 0.65, y: 0.62 }],
    ownTruckFrames: true,
    drawOnTruckFrame: tenderTruck,
    gear: { wheels: T_AXLES.map((x) => ({ x, d: 1.0, spokes: 0 })), engines: [], cylinderZ: 1.1, reference: 0, wheelMaterial: "disc", outerFacesOnly: true, wheelBacks: true, treadMat: "tread", hubCap: "seam" },
    extras: body,
  };
}

/** The tender as the distant model's adapter reads it. */
export function tenderLodSpec(): LocoSpec {
  const s = tenderSpec();
  const mid = (HUMP[0]![0] + HUMP[HUMP.length - 1]![0]) / 2;
  return {
    ...s,
    coal: { x0: BODY.x0 + 0.3, x1: 5.4, y: BODY.top - 0.02, half: 1.3, rise: 0.36 },
    prisms: [
      { name: "coal space", x0: BODY.x0, x1: mid, half: [[BODY.half, BODY.foot], [BODY.half, BODY.top]] },
      { name: "water tank", x0: mid, x1: BODY.x1, half: [[BODY.half, BODY.foot], [BODY.half, BODY.deck]] },
      { name: "sole bars", x0: 0.3, x1: BEAM_X - 0.02, half: [[BODY.half + 0.03, 1.02], [BODY.half + 0.03, BODY.foot - 0.01]], mat: "red" },
    ],
  };
}
