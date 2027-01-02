// The Big Boy's 14-wheel "centipede" tender (4-10-0: a four-wheel truck and five axles in one rigid cast bed) as
// 4014 has pulled it since 2019, its coal bunker closed over an oil tank. Drawn on the steam kit's running gear
// with a body of its own; the engine is upBigBoy.ts. See docs/models/us-steam.md.
//
// Source x in metres from the drawbar face behind the engine (26.0 m of it). Published: 132 ft 9.25 in over engine
// and tender, the last axle 117 ft 7 in behind the engine's first, 42 in wheels. Measured on 4014 side-on at Pine
// Bluffs (14.45 px/m) and in the Cajon and Montebello views (assets/up-big-boy/SOURCES.md, "Measurements"):
// - tank 0.75 to 13.85, its foot at 1.15 m; sides upright to 3.85 m and rounded over the bunker to 4.4 m, the water
//   space behind 7.6 lower (4.2 m) with a small radius; the oil bunker's lid 4.65 m from 0.95 to 7.4
// - the foot tucked in behind a full-depth front ending at 4.6; lettering 5.4 to 9.5, 0.37 m high, centre 2.68 m

import type { Vec3 } from "./meshCore.ts";
import type { MaterialSpec } from "./meshBuilder.ts";
import type { LocoSpec } from "./steamLoco.ts";
import { mirrored, type Pt, type Steam } from "./steamParts.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import { sidePlates, steamLocoLod, steamLodSpec } from "./lodSteam.ts";
import { fitLod } from "./lodKit.ts";
import { knuckleCoupler } from "./usHoodKit.ts";
import { BIG_BOY_PALETTE, bent, boss, endHeads, face, heads, onSideOf, ribbon, wheel } from "./upBigBoyParts.ts";

export const TENDER_LENGTH = 14.47;
/** The truck's 86 in, 66 in to the bed's first axle, then 60 in apart (measured); the last by the published total wheelbase. */
const AXLES = [1.978, 4.163, 5.839, 7.363, 8.887, 10.411, 11.935];
const WHEEL = 1.067;
/** The tank's ends, the end of its deep front, where the bunker's higher roof slopes to the water space's. */
const TANK: Pt = [0.75, 13.85];
const SKIRT = 4.6;
const STEP: Pt = [6.9, 7.7];
const HALF = 1.6;
const FOOT = 1.15;

/** The tank's upper half: upright sides, the bunker's broad curve or the water space's tight one. */
const BUNKER: Pt[] = [[HALF, 2.15], [HALF, 3.72], [1.55, 3.96], [1.42, 4.16], [1.22, 4.3], [0.95, 4.38], [0, 4.4]];
const WATER: Pt[] = [[HALF, 2.15], [HALF, 4.02], [1.585, 4.1], [1.54, 4.16], [1.47, 4.19], [1.3, 4.2], [0, 4.21]];
/** Below them, tucked in over the wheels. */
const TUCK: Pt[] = [[1.28, FOOT], [1.36, 1.3], [HALF, 2.15]];

/** A livery on the tank (the FEF-3's, upFef3Liveries.ts); without one it is the Big Boy's black. */
export interface TenderDress {
  palette: Record<string, MaterialSpec>;
  /** Stripes along the whole tank between its foot and the joint at 3.68 m: lower and upper edge, material. */
  stripes?: Array<[number, number, string]>;
  /** The material of UNION PACIFIC, or null for a name the livery draws itself. */
  lettering: string | null;
  draw?: (t: Steam) => void;
  /** What the distant model shows, where it is not the stripes. */
  lodStripes?: Array<[number, number, string]>;
}

function tank(t: Steam, shift: number, dress?: TenderDress): void {
  const m = t.m;
  const [a, b] = TANK;
  m.scope("tank", () => {
    const up = (h: Pt[]): Ring => mirrored(h);
    m.sweep("paint", "x", up(BUNKER), t.X(a), up(BUNKER), t.X(STEP[0]), false);
    m.sweep("paint", "x", up(BUNKER), t.X(STEP[0]), up(WATER), t.X(STEP[1]), false);
    m.sweep("paint", "x", up(WATER), t.X(STEP[1]), up(WATER), t.X(b), false);
    face(m, "paint", up(BUNKER).map((p): Vec3 => [t.X(a), p[1], p[0]]), [1, 0, 0]);
    face(m, "paint", up(WATER).map((p): Vec3 => [t.X(b), p[1], p[0]]), [-1, 0, 0]);
    // the tucked-in foot, a shade darker in the photographs than the side over it
    const foot = mirrored(TUCK);
    m.sweep("casting", "x", foot, t.X(SKIRT - 0.02), foot, t.X(b), true);
    for (const s of [-1, 1]) t.sideBox("paint", s, a, SKIRT, FOOT, 2.16, 1.3, HALF);
    t.box("black", a + 0.01, SKIRT - 0.01, FOOT + 0.012, 2.14, -1.31, 1.31);
    // the hood's rim over the footplate, the rear corners' angles
    m.sweep("band", "x", mirrored([[1.62, 2.4], [1.62, 3.73], [1.57, 3.97], [1.44, 4.17], [1.23, 4.32], [0.95, 4.4], [0, 4.42]]), t.X(a - 0.03), mirrored([[1.62, 2.4], [1.62, 3.73], [1.57, 3.97], [1.44, 4.17], [1.23, 4.32], [0.95, 4.4], [0, 4.42]]), t.X(a + 0.04));
  });
  m.scope("seams", () => {
    // the plates' joints and rivet rows, hairlines on the sides
    for (const s of [-1, 1]) {
      const strip = (x0: number, x1: number, y0: number, y1: number) => face(m, "band", [[t.X(x0), y0, s * 1.604], [t.X(x1), y0, s * 1.604], [t.X(x1), y1, s * 1.604], [t.X(x0), y1, s * 1.604]], [0, 0, s]);
      strip(a + 0.05, 6.9, 3.68, 3.695);
      // painted over where a livery has its stripes
      if (!dress) {
        strip(a + 0.05, 5.2, 2.92, 2.93);
        for (const x of [7.3, 10.7]) strip(x - 0.008, x + 0.008, 2.17, 3.68);
      }
      strip(a + 0.05, a + 0.1, dress ? 3.63 : 1.18, 3.68);
      const top: Pt[] = [];
      for (let k = 0; k < 24; k++) top.push([a + 0.35 + k * 0.265, 3.7 - 0.05]);
      for (let k = 0; k < 22; k++) top.push([7.9 + k * 0.27, 3.96]);
      heads(t, "band", s, top, 1.607, 0.012);
      // the handles and the red notice by the filler
      t.sideBox("band", s, 1.45, 1.8, 1.98, 2.02, HALF - 0.01, HALF + 0.02);
      for (const x of [2.15, 2.75]) t.sideBox("inside", s, x, x + 0.12, 2.1, 2.16, HALF - 0.01, HALF + 0.015);
      t.sideBox("notice", s, 1.05, 1.5, 1.72, 1.82, HALF - 0.01, HALF + 0.006);
      t.sideBox("notice", s, 1.15, 1.4, 1.58, 1.67, HALF - 0.01, HALF + 0.006);
    }
  });
  if (dress) m.scope("livery", () => {
    for (const s of [-1, 1]) for (const [y0, y1, mt] of dress.stripes ?? []) face(m, mt, [[t.X(a + 0.07), y0, s * 1.606], [t.X(b - 0.05), y0, s * 1.606], [t.X(b - 0.05), y1, s * 1.606], [t.X(a + 0.07), y1, s * 1.606]], [0, 0, s]);
    dress.draw?.(t);
  });
  const letters = dress ? dress.lettering : "plateText";
  if (letters) m.scope("lettering", () => {
    const h = 0.37, w = 0.215, gap = 0.1;
    // the two words with a narrower space than the font's own
    for (const s of [-1, 1]) for (const p of (s < 0 ? [["UNION", 6.24], ["PACIFIC", 8.42]] : [["PACIFIC", 6.6], ["UNION", 8.78]]) as Array<[string, number]>) {
      const width = strokeWidth(p[0], w, gap);
      const u0 = t.X(p[1] + shift) - (s * width) / 2;
      m.facets(letters, strokeText(p[0], u0, 2.495, h, w, gap, s < 0, 0.062).map((q): Vec3 => [q[0], q[1], s * (dress ? 1.611 : 1.606)]), [0, 0, s]);
    }
  });
}

function topside(t: Steam): void {
  const m = t.m;
  m.scope("oil bunker", () => {
    // the oil tank's lid in the coal space, its rear end sloping down
    const lid = (h: number, y: number): Ring => [[-h, 4.3], [h, 4.3], [h, y], [-h, y]];
    m.sweep("works", "x", lid(1.12, 4.64), t.X(0.95), lid(1.12, 4.64), t.X(6.7));
    m.sweep("works", "x", lid(1.115, 4.635), t.X(6.7), lid(1.115, 4.42), t.X(7.6));
    for (const x of [2.2, 4.9]) t.box("deck", x - 0.4, x + 0.4, 4.64, 4.74, -0.45, 0.45);
    t.cylY("deck", 3.5, 0, 4.64, 4.78, 0.28, 10);
    for (const x of [1.7, 2.9, 4.1, 5.3, 6.4]) for (const s of [-1, 1]) t.sideBox("black", s, x - 0.04, x + 0.04, 4.36, 4.64, 1.11, 1.17);
  });
  m.scope("top rails", () => {
    for (const s of [-1, 1]) {
      bent(t, "handrail", onSideOf(s, [[1.2, 4.78, 1.14], [6.5, 4.78, 1.14]]), 0.018);
      for (const x of [1.3, 2.6, 3.9, 5.2, 6.4]) t.sideBox("handrail", s, x - 0.02, x + 0.02, 4.6, 4.78, 1.12, 1.16);
      bent(t, "handrail", onSideOf(s, [[8.0, 4.38, 1.36], [13.2, 4.38, 1.36]]), 0.018);
      for (const x of [8.1, 9.3, 10.5, 11.7, 12.9]) t.sideBox("handrail", s, x - 0.02, x + 0.02, 4.18, 4.38, 1.34, 1.38);
    }
    // the water hatches and the steps between them
    for (const x of [9.0, 11.2]) {
      t.cylY("works", x, 0, 4.19, 4.34, 0.42, 12);
      t.box("deck", x - 0.5, x + 0.5, 4.33, 4.37, -0.1, 0.1);
    }
    t.box("deck", 7.8, 13.6, 4.2, 4.235, 0.6, 0.95);
  });
}

function rear(t: Steam): void {
  const m = t.m;
  const b = TANK[1];
  m.scope("tank rear", () => {
    const rows: Pt[] = [];
    for (let k = 0; k < 11; k++) for (const z of [-1.5, -0.9, -0.3, 0.3, 0.9, 1.5]) rows.push([z, 1.55 + k * 0.24]);
    endHeads(t, "bolt", -1, b + 0.004, rows, 0.016);
    for (const s of [-1, 1]) {
      t.sideBox("band", s, b - 0.03, b + 0.012, 2.2, 3.98, HALF - 0.08, HALF + 0.01);
      // the ladder up either corner, its rails looping over the top
      bent(t, "handrail", onSideOf(s, [[b + 0.14, 0.62, 1.52], [b + 0.14, 4.3, 1.52], [b - 0.1, 4.68, 1.4], [b - 0.7, 4.7, 1.36], [b - 0.95, 4.2, 1.36]]), 0.02);
      bent(t, "handrail", onSideOf(s, [[b + 0.14, 0.62, 1.12], [b + 0.14, 4.2, 1.12], [b, 4.3, 1.12]]), 0.02);
      for (let k = 0; k < 10; k++) t.sideBox("handrail", s, b + 0.125, b + 0.155, 0.66 + k * 0.37, 0.69 + k * 0.37, 1.12, 1.52);
      t.sideBox("handrail", s, b, b + 0.14, 2.7, 2.73, 1.3, 1.33);
    }
  });
  m.scope("backup lamp", () => {
    // on its bracket over the tank's rear edge, a red marker at either side
    t.box("works", b - 0.05, b + 0.1, 4.18, 4.42, -0.16, 0.16);
    t.cylX("works", b - 0.08, b + 0.12, 0, 4.56, 0.15, 10);
    face(m, "lampHead", ngon(10, 0.12, 0, 0, 4.56).map((p): Vec3 => [t.X(b + 0.126), p[1], p[0]]), [-1, 0, 0]);
    for (const s of [-1, 1]) {
      t.cylY("works", b + 0.08, s * 0.8, 3.7, 3.92, 0.08, 8);
      t.cylX("bolt", b + 0.08, b + 0.18, s * 0.8, 3.81, 0.06, 8);
      face(m, "lampTail", ngon(8, 0.048, 0, s * 0.8, 3.81).map((p): Vec3 => [t.X(b + 0.184), p[1], p[0]]), [-1, 0, 0]);
    }
  });
  m.scope("rear beam", () => {
    t.box("casting", b - 0.25, b + 0.22, 0.95, 1.3, -1.5, 1.5);
    knuckleCoupler(m, -1, TENDER_LENGTH / 2 - 0.6, TENDER_LENGTH / 2, 0.88);
    for (const s of [-1, 1]) {
      t.sideBox("works", s, b - 0.2, b + 0.2, 0.4, 0.44, 1.1, 1.5);
      t.sideBox("works", s, b - 0.02, b + 0.02, 0.44, 0.96, 1.1, 1.5);
      bent(t, "handrail", onSideOf(s, [[b + 0.24, 0.8, 1.45], [b + 0.3, 1.45, 1.45], [b + 0.24, 1.5, 1.2], [b + 0.24, 1.3, 1.1]]), 0.018);
    }
    bent(t, "black", [[b + 0.2, 0.98, 0.45], [b + 0.36, 0.8, 0.46], [b + 0.4, 0.4, 0.4]], 0.03);
    bent(t, "black", [[b + 0.2, 0.98, -0.5], [b + 0.34, 0.8, -0.5], [b + 0.38, 0.4, -0.44]], 0.03);
  });
}

function underframe(t: Steam): void {
  const m = t.m;
  m.scope("bed", () => {
    t.box("works", 0.5, 14.0, 0.98, FOOT + 0.02, -1.1, 1.1);
    for (const s of [-1, 1]) {
      // the ledge the foot stands on, its brackets
      t.sideBox("works", s, SKIRT, 13.8, 1.06, 1.156, 1.0, 1.42);
      for (const x of AXLES.slice(2)) t.sideBox("works", s, x + 0.72, x + 0.8, 1.156, 1.32, 1.2, 1.44);
      t.sideBox("works", s, 0.95, 4.5, 1.02, 1.16, 1.1, 1.5);
      // the ladder to the footplate at the front corner
      for (const x of [0.32, 0.66]) t.sideBox("works", s, x - 0.02, x + 0.02, 0.5, 3.0, 1.46, 1.52);
      for (let k = 0; k < 6; k++) t.sideBox("works", s, 0.34, 0.64, 0.54 + k * 0.4, 0.575 + k * 0.4, 1.42, 1.54);
      // the train pipe along the bed
      bent(t, "pipe", onSideOf(s, [[4.4, 1.0, 1.36], [12.9, 1.0, 1.36], [13.4, 0.8, 1.3]]), 0.03);
    }
  });
  m.scope("front plate", () => {
    t.box("black", 0.45, 0.74, 1.3, 2.1, -1.3, 1.3);
    t.box("black", 0, 0.5, 0.8, 1.0, -0.15, 0.15);
    face(m, "inside", [[t.X(0.708), 2.2, -0.8], [t.X(0.708), 2.2, 0.8], [t.X(0.708), 3.6, 0.8], [t.X(0.708), 3.6, -0.8]], [1, 0, 0]);
  });
}

/** The lead truck's cast sides, and the rigid bed's pedestals over the five axles behind it. */
function truck(t: Steam, b: { x0: number; x1: number; y: number }): void {
  const m = t.m;
  const y = 0.53;
  const box = (s: number, x: number) => {
    t.sideBox("works", s, x - 0.17, x + 0.17, 0.32, 0.78, 0.9, 1.16);
    // the roller bearing's bright cover
    boss(m, "bearing", s, t.X(x), y, 0.18, 1.15, 1.2, 10);
    boss(m, "bearing", s, t.X(x), y, 0.09, 1.19, 1.25, 6);
  };
  if (b.x0 < 2) {
    const [a, c] = [AXLES[0]!, AXLES[1]!];
    const mid = (a + c) / 2;
    for (const s of [-1, 1]) {
      box(s, a);
      box(s, c);
      ribbon(t, "works", s, [[a - 0.45, 0.78], [a - 0.2, 0.96], [a + 0.25, 0.96], [mid - 0.3, 0.86], [mid + 0.3, 0.86], [c - 0.25, 0.96], [c + 0.2, 0.96], [c + 0.45, 0.78]], [[a - 0.45, 0.6], [a - 0.2, 0.76], [a + 0.25, 0.76], [mid - 0.3, 0.36], [mid + 0.3, 0.36], [c - 0.25, 0.76], [c + 0.2, 0.76], [c + 0.45, 0.6]], 0.92, 1.1);
      t.cylX("cover", mid - 0.32, mid + 0.32, s * 1.14, 0.62, 0.13, 8);
    }
    t.box("works", mid - 0.25, mid + 0.25, 0.4, 0.98, -0.92, 0.92);
    return;
  }
  const last = AXLES[AXLES.length - 1]!;
  for (const s of [-1, 1]) {
    t.sideBox("works", s, b.x0 + 0.1, last + 0.6, 0.86, 1.04, 0.92, 1.1);
    for (let i = 2; i < AXLES.length; i++) {
      const x = AXLES[i]!;
      box(s, x);
      // the spring and its hanger over the box
      for (const dx of [-0.12, 0.12]) m.rod("band", [t.X(x + dx), 0.76, s * 1.14], [t.X(x + dx), 1.06, s * 1.14], 0.055, 6, false);
      // the pedestal casting between this axle and the next, narrow at its foot
      const next = i + 1 < AXLES.length ? AXLES[i + 1]! : last + 1.15;
      const c = (x + next) / 2, w = (next - x) / 2 - 0.2;
      m.slab("works", [[c - w, 0.9], [c + w, 0.9], [c + w, 0.62], [c + 0.16, 0.3], [c - 0.16, 0.3], [c - w, 0.62]].map((p): Vec3 => [t.X(p[0]!), p[1]!, s * 1.08]), [0, 0, -s * 0.16]);
      boss(m, "inside", s, t.X(c), 0.72, 0.07, 1.07, 1.084, 8);
    }
    const f = AXLES[2]!;
    m.slab("works", [[f - 0.75, 0.95], [f - 0.2, 0.95], [f - 0.2, 0.5], [f - 0.35, 0.34]].map((p): Vec3 => [t.X(p[0]!), p[1]!, s * 1.08]), [0, 0, -s * 0.16]);
  }
}

/** The tender; `shift` sets its lettering further back and `dress` paints it (the FEF-3's, upFef3.ts). */
export function bigBoyTenderSpec(shift = 0, dress?: TenderDress): LocoSpec {
  return {
    title: "UP Big Boy tender",
    palette: dress?.palette ?? BIG_BOY_PALETTE,
    heads: [0, TENDER_LENGTH],
    beams: { front: false, rear: false },
    frame: { x0: 0.5, x1: 13.9, top: 1.0 },
    bogies: [{ x0: 1.4, x1: 4.75, y: 0.62, own: true }, { x0: 5.0, x1: 12.6, y: 0.62, own: true }],
    drawOnTruckFrame: truck,
    gear: {
      wheels: AXLES.map((x) => ({ x, d: WHEEL, spokes: 0, sides: 22 })), engines: [], cylinderZ: 1.1, reference: 0,
      wheelMaterial: "wheel",
      ownWheel: (m, s, w, X, ay, phi) => wheel(m, s, w.d, X, ay, phi, w.sides),
    },
    extras: (t) => {
      tank(t, shift, dress);
      topside(t);
      rear(t);
      underframe(t);
    },
  };
}

/** Its distant model: the tank with its lower water space, the oil bunker's lid and the wheels by the kit's adapter. */
export function bigBoyTenderLod(budget: number, dress?: TenderDress): MeshBuilder {
  const spec = bigBoyTenderSpec(0, dress);
  const far: LocoSpec = {
    ...spec,
    prisms: [
      { name: "bunker", x0: TANK[0], x1: STEP[1] - 0.4, half: [[1.3, FOOT], [HALF, 2.0], [HALF, 3.8], [1.2, 4.32]] },
      { name: "water space", x0: STEP[1] - 0.4, x1: TANK[1], half: [[1.3, FOOT], [HALF, 2.0], [HALF, 4.05], [1.45, 4.2]] },
      { name: "oil bunker", x0: 0.95, x1: 7.2, half: [[1.12, 4.3], [1.12, 4.64]], mat: "works" },
    ],
  };
  const stripes = (dress?.lodStripes ?? dress?.stripes ?? []).filter((q) => q[1] - q[0] > 0.2);
  if (!stripes.length) return steamLocoLod(far, budget);
  const lod = steamLodSpec(far);
  const X = (x: number) => TENDER_LENGTH / 2 - x;
  lod.parts.push({ draw: (m) => m.scope("livery", () => {
    for (const [y0, y1, mt] of stripes) sidePlates(m, mt, [[X(TANK[1]), y0], [X(TANK[0]), y0], [X(TANK[0]), y1], [X(TANK[1]), y1]], HALF + 0.015);
  }) });
  return fitLod(lod, budget);
}
