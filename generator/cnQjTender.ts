// The six-axle tender of the China Railways QJ (cnQj.ts), 13.04 m from the drawbar to its rear
// coupler: a plain tall box whose coal sides step down over the water tank behind, the sole bar,
// the two three-axle bogies with their coil springs in ribbed stacks beside every axle box.
//
// Lengths are metres from the tender's front head (the engine's drawbar ends there), y up from the
// rail top. The proportions are measured on the side view of the engines in Iowa (103.5 px/m on a
// 6x crop) and on QJ 6200's and the Datong engine's tenders (assets/cr-qj/SOURCES.md).

import { ngon } from "./meshBuilder.ts";
import type { LocoSpec } from "./steamLoco.ts";
import { mirrored, type Pt, type Steam } from "./steamParts.ts";
import { QJ_NUMBER, QJ_PALETTE, beam, coupler, emblem, figures, headlamp, onSide, pipe, qianjin, sidePlate, turned } from "./cnQjParts.ts";

export const T_END = 13.04;
/**
 * The body 3.12 m wide; the coal space's sides 3.95 m high over its front 62 %, sloping down in half a
 * metre to the water tank's deck at 3.3 m.
 */
const BODY = { x0: 0.65, x1: 12.0, half: 1.56, foot: 1.42, top: 3.95, step: 7.55, stepEnd: 8.0, deck: 3.3 };
/** The three-axle bogies, axles 1.55 m apart, centres 6.2 m apart. */
export const T_AXLES = [1.75, 3.3, 4.85, 7.95, 9.5, 11.05];
const bodyHalf = (top: number): Pt[] => [[BODY.half, BODY.foot], [BODY.half, top - 0.04], [BODY.half - 0.04, top]];

function body(t: Steam): void {
  const m = t.m;
  m.scope("coal space step", () => m.sweep("paint", "x", mirrored(bodyHalf(BODY.top)), t.X(BODY.step), mirrored(bodyHalf(BODY.deck)), t.X(BODY.stepEnd)));
  m.scope("sheet joints", () => {
    for (const s of [-1, 1]) {
      for (const x of [2.55, 4.45, 6.35]) t.sideBox("seam", s, x, x + 0.015, BODY.foot + 0.04, BODY.top - 0.08, BODY.half - 0.01, BODY.half + 0.004);
      for (const x of [8.25, 10.1]) t.sideBox("seam", s, x, x + 0.015, BODY.foot + 0.04, BODY.deck - 0.08, BODY.half - 0.01, BODY.half + 0.004);
      t.sideBox("seam", s, BODY.x0, BODY.x1 + 0.006, BODY.foot - 0.01, BODY.foot + 0.03, BODY.half - 0.01, BODY.half + 0.016);
    }
  });
  m.scope("sole bars", () => {
    for (const s of [-1, 1]) {
      t.sideBox("sole", s, 0.32, BODY.x1 + 0.12, 1.1, BODY.foot - 0.01, 1.44, BODY.half);
      t.sideBox("white", s, 0.32, BODY.x1 + 0.12, 1.095, 1.125, BODY.half - 0.01, BODY.half + 0.008);
    }
  });
  m.scope("coal", () => {
    const w = 1.42;
    const st: ReadonlyArray<readonly [number, number, number]> = [[0.95, 3.93, 0.12], [1.7, 3.97, 0.38], [3.0, 3.99, 0.46], [4.6, 3.96, 0.34], [6.2, 3.95, 0.22], [7.4, 3.93, 0.05]];
    const ring = (i: number): Pt[] => { const [, y, h] = st[i]!; const j = i % 2 ? 0.12 : -0.08; return [[-w, 3.9], [w, 3.9], [w, y], [w * 0.55, y + h * (0.8 + j)], [j, y + h], [-w * 0.55, y + h * (0.8 - j)], [-w, y]]; };
    for (let i = 0; i + 1 < st.length; i++) m.sweep("coal", "x", ring(i), t.X(st[i]![0]), ring(i + 1), t.X(st[i + 1]![0]), i === 0 || i + 2 === st.length);
  });
  m.scope("front bulkhead", () => {
    // the hood over the shovelling space as high as the cab's roof, the stoker's trough, the drawbar
    t.section("roof", BODY.x0 - 0.02, BODY.x0 + 0.3, mirrored([[1.5, 3.6], [1.5, 3.98], [1.36, 4.2], [1.0, 4.36], [0, 4.42]]));
    t.box("black", 0.25, BODY.x0 + 0.02, 1.9, 1.96, -1.25, 1.25);
    t.box("frame", 0.3, BODY.x0 + 0.02, 1.0, 1.9, -0.95, 0.95);
    t.box("dark", BODY.x0 - 0.03, BODY.x0, 2.0, 3.5, -0.6, 0.6);
    t.box("frame", 0.008, 0.6, 0.82, 0.98, -0.14, 0.14);
  });
  m.scope("water deck", () => {
    for (const x of [8.75, 10.6]) {
      t.box("fitting", x - 0.35, x + 0.35, BODY.deck - 0.01, BODY.deck + 0.14, -0.5, 0.5);
      t.box("seam", x - 0.3, x + 0.3, BODY.deck + 0.14, BODY.deck + 0.17, -0.45, 0.45);
    }
    for (const s of [-1, 1]) pipe(t, "white", [[BODY.x1 - 0.05, BODY.deck - 0.02, s * 1.2], [BODY.x1 - 0.05, BODY.deck + 0.42, s * 1.2], [BODY.x1 - 0.55, BODY.deck + 0.42, s * 1.2], [BODY.x1 - 0.55, BODY.deck - 0.02, s * 1.2]], 0.02, 5);
    t.box("black", BODY.x1 - 0.45, BODY.x1 - 0.2, BODY.deck - 0.01, BODY.deck + 0.12, -0.12, 0.12);
  });
  // the big round lamp for running tender first
  headlamp(t, -1, BODY.x1 - 0.08, BODY.deck + 0.34, 0.225, 0.42);
  m.scope("tender lettering", () => {
    for (const s of [-1, 1]) {
      onSide(t, "white", s, 6.3, 2.75, BODY.half + 0.004, emblem(0.26));
      onSide(t, "white", s, s > 0 ? 11.4 : 1.6, 1.62, BODY.half + 0.004, [...qianjin(-0.32, -0.05, 0.1), ...figures(QJ_NUMBER, 0.12, 0.1)]);
    }
  });
  m.scope("tender handrails", () => {
    for (const s of [-1, 1]) {
      const z = BODY.half + 0.035;
      pipe(t, "white", [[BODY.x1 - 0.06, 3.22, s * z], [BODY.x1 - 0.06, 1.5, s * z]], 0.024, 6);
      pipe(t, "white", [[0.78, 3.3, s * z], [0.78, 1.96, s * z], [0.62, 1.2, s * 1.54]], 0.022, 6);
      // the locker at the front corner
      t.sideBox("fitting", s, 0.98, 1.5, 1.5, 2.35, BODY.half - 0.01, BODY.half + 0.02);
    }
    for (const z of [0.55, 0.95]) t.box("fitting", BODY.x1, BODY.x1 + 0.08, 1.3, BODY.deck + 0.1, z - 0.02, z + 0.02);
    for (let y = 1.5; y < BODY.deck; y += 0.32) t.box("fitting", BODY.x1 + 0.03, BODY.x1 + 0.07, y, y + 0.03, 0.55, 0.95);
  });
  m.scope("underframe", () => {
    t.box("black", 0.34, BODY.x1 + 0.1, 1.1, BODY.foot, -1.44, 1.44);
    t.box("black", 5.7, 7.1, 0.7, 1.1, -0.5, 0.5);
    for (const s of [-1, 1]) turned(t, "fitting", [[5.62, 0.1], [5.7, 0.19], [7.1, 0.19], [7.18, 0.1]], s * 0.95, 0.86, 10);
  });
  m.scope("rear draw gear", () => {
    t.box("black", BODY.x1 + 0.08, BODY.x1 + 0.42, 0.98, 1.2, -1.2, 1.2);
    beam(t, -1, BODY.x1 + 0.46);
    coupler(t, -1, T_END, BODY.x1 + 0.46);
  });
}

/** A bogie: the side bar and equaliser, every axle box between two coil springs, the bolster. */
export function tenderTruck(t: Steam, b: { x0: number; x1: number }): void {
  const m = t.m;
  const axles = T_AXLES.filter((x) => x > b.x0 && x < b.x1);
  const [a, c] = [axles[0]!, axles[2]!];
  t.box("frame", a - 0.5, c + 0.5, 0.7, 1.02, -0.6, 0.6);
  for (const s of [-1, 1]) {
    // the bar over the springs, the lower one through the boxes
    t.sideBox("black", s, a - 0.6, c + 0.6, 0.94, 1.06, 0.9, 1.14);
    t.sideBox("fitting", s, a - 0.5, c + 0.5, 0.4, 0.48, 0.92, 1.02);
    for (const [i, x] of axles.entries()) {
      t.sideBox("fitting", s, x - 0.15, x + 0.15, 0.32, 0.8, 0.88, 1.16);
      t.cylZ("seam", x, 0.5, Math.min(s * 1.16, s * 1.2), Math.max(s * 1.16, s * 1.2), 0.13, 10);
      t.sideBox("black", s, x - 0.06, x + 0.06, 0.8, 0.96, 0.96, 1.1);
      for (const e of [-1, 1]) {
        // a spring's three visible turns
        const X = t.X(x + e * 0.29), z = s * 1.04;
        const ring = (r: number) => ngon(7, r, 0, X, z);
        for (let k = 0; k < 4; k++) {
          const y = 0.48 + k * 0.115;
          m.loft("seam", ring(0.1), y, ring(0.125), y + 0.045, false);
          m.loft("dark", ring(0.125), y + 0.045, ring(0.1), y + 0.115, false);
        }
      }
      // the brake shoe beside the wheel
      if (i < 2) t.sideBox("frame", s, x + 0.55, x + 0.63, 0.25, 0.85, 0.72, 0.82);
    }
    sidePlate(t, "black", s, [[axles[1]! - 0.42, 0.62], [axles[1]! + 0.42, 0.62], [axles[1]! + 0.3, 0.7], [axles[1]! - 0.3, 0.7]], 0.9, 0.98);
  }
}

export function tenderSpec(): LocoSpec {
  return {
    title: "CR QJ tender",
    palette: QJ_PALETTE,
    heads: [0, T_END],
    beams: { front: false, rear: false },
    prisms: [
      { name: "coal space", x0: BODY.x0, x1: BODY.step, half: bodyHalf(BODY.top) },
      { name: "water tank", x0: BODY.step - 0.02, x1: BODY.x1, half: bodyHalf(BODY.deck) },
    ],
    bogies: [{ x0: T_AXLES[0]! - 0.66, x1: T_AXLES[2]! + 0.66, y: 0.62 }, { x0: T_AXLES[3]! - 0.66, x1: T_AXLES[5]! + 0.66, y: 0.62 }],
    ownTruckFrames: true,
    drawOnTruckFrame: tenderTruck,
    gear: { wheels: T_AXLES.map((x) => ({ x, d: 1.0, spokes: 0 })), engines: [], cylinderZ: 1.1, reference: 0, wheelMaterial: "black", outerFacesOnly: true, wheelBacks: true, treadMat: "tread", hubCap: "seam" },
    extras: body,
  };
}

/** The tender as the distant model's adapter reads it. */
export function tenderLodSpec(): LocoSpec {
  const s = tenderSpec();
  return {
    ...s,
    frame: { x0: 0.3, x1: BODY.x1 + 0.3, top: 1.1 },
    coal: { x0: BODY.x0 + 0.3, x1: BODY.step - 0.1, y: BODY.top - 0.02, half: 1.35, rise: 0.4 },
    prisms: [...s.prisms!, { name: "sole bars", x0: 0.3, x1: BODY.x1 + 0.3, half: [[BODY.half + 0.02, 1.08], [BODY.half + 0.02, BODY.foot + 0.03]], mat: "sole" }],
  };
}
