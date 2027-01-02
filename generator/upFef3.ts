// The Union Pacific FEF-3 4-8-4 (ALCO, 1944) as 844 runs in excursion service (photographed in October 2016): smoke
// deflectors, graphite smokebox, polished cylinder covers, white tyres and running-board edge; its other liveries and
// numbers are upFef3Liveries.ts. Drawn on the steam
// kit's running gear (steamLoco.ts, steamGear.ts) with a body of its own; the fourteen-wheel tender is the Big Boy's
// pattern (upBigBoyTender.ts). See docs/models/us-steam.md.
//
// Source x in metres from the front of the pilot, y up from the rail top, z across, +z the engine's right. Published:
// 80 in drivers, 22 ft coupled and 50 ft 10 in engine wheelbase, 98 ft 5 in with the tender, 114 ft 2 5/8 in over both
// with the front coupler out (drawn folded away, half a metre less), cylinders 25 by 32 in, boiler 86 3/16 to 100 in.
// Measured with the camera solved on the drivers at Denver (assets/up-fef-3/SOURCES.md, "Measurements"):
// - 42 in truck wheels at 1.78, 4.14 and 15.43, 17.27; drivers 5.91 to 12.615
// - deflectors 0.85 to 6.87, 4.28 m high, their foot sweeping forward to 1.02 m; running board 2.64 m
// - stack casing 1.9 to 3.7; the one long dome 6.2 to 10.0; turret 12.7 to 14.0; cab 17.6 to 19.7

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { LocoSpec } from "./steamLoco.ts";
import { mirrored, type Pt, Steam } from "./steamParts.ts";
import { bar } from "./steamGear.ts";
import { lying, pipe, turned } from "./fr241pParts.ts";
import { sidePlates, steamLodSpec } from "./lodSteam.ts";
import { LOD_GLASS, fitLod, lodPolygon, lodSideBox } from "./lodKit.ts";
import { FEF3_DEFAULT, fef3Livery, panel, type Fef3Livery } from "./upFef3Liveries.ts";
import { around, bent, boss, clip, endHeads, face, flange, heads, legend, onSideOf, ribbon, wheel } from "./upBigBoyParts.ts";
import { boxTop, rodShape } from "./upBigBoy.ts";
import { bigBoyTenderLod, bigBoyTenderSpec } from "./upBigBoyTender.ts";

const inches = (v: number) => Math.round(v * 25.4) / 1000;
const LENGTH = 19.84;
const LEAD: Pt = [1.78, 4.14];
const DRIVERS = [5.91, 8.145, 10.38, 12.615];
const TRAIL: Pt = [15.43, 17.27];
/** The cylinder and valve casting between the lead truck's wheels. */
export const FEF3_CYLINDER = { x0: 2.42, x1: 3.78, y: 1.07, valve: 1.72, half: 1.6, foot: 0.62, top: 2.04 };
const CRANK = inches(16);
const MAIN_ROD = 2.93;
/** The expansion link's trunnion, between the first and the second driver. */
const LINK = 6.55;

/** The boiler's axis and its radii: smokebox, the first ring's front, the widest course. */
const BY = 3.3;
const R = { smokebox: 1.1, first: 1.13, full: 1.27 };
export const FEF3_SMOKEBOX: Pt = [1.1, 4.6];
const N = 24;
const BOARD = 2.64;
const BOARD_HALF = 1.58;
const DECK = 1.42;
const CAB: Pt = [17.6, 19.66];
const CAB_HALF: Pt[] = [[1.6, 2.2], [1.6, 3.95], [1.53, 4.16], [1.32, 4.4], [0.9, 4.6], [0.4, 4.68], [0, 4.69]];
/** The stack casing's ends, the dome's. */
const STACK: Pt = [1.9, 3.7];
export const FEF3_DOME: Pt = [6.2, 10.0];
const TOP = 4.9;
/** The smoke deflectors: their ends, and the plate's section curling in over the smokebox. */
const WING: Pt = [0.85, 6.87];
const WING_TOP: Pt[] = [[1.6, 3.86], [1.57, 4.02], [1.48, 4.16], [1.33, 4.25], [1.14, 4.28]];

const ring = (r: number): Ring => ngon(N, r, Math.PI / N, 0, BY);
const skin = (r: number, y: number): number => Math.sqrt(Math.max(0, r * r - (y - BY) * (y - BY)));
/** The jacket's radius at source x: coned up from the smokebox to the widest course. */
const jacket = (x: number): number => (x <= 4.68 ? R.first : x >= 10.4 ? R.full : R.first + ((R.full - R.first) * (x - 4.68)) / (10.4 - 4.68));

function hoop(t: Steam, mt: string, x0: number, r0: number, x1: number, r1: number): void {
  t.m.sweep(mt, "x", ring(r0), t.X(x0), ring(r1), t.X(x1), false);
}

// --- boiler ---------------------------------------------------------------------------------------

/** A flat-topped casing with rounded ends along the boiler's crown: rows of (x, width share, top). */
function hump(t: Steam, name: string, mt: string, half: number, foot: number, rows: Array<[number, number, number]>): void {
  const sec = (k: number, top: number): Ring => mirrored([[half * 1.06 * k, foot], [half * k, top - 0.14], [half * 0.84 * k, top - 0.035], [half * 0.55 * k, top]]);
  t.m.scope(name, () => {
    for (let i = 0; i + 1 < rows.length; i++) {
      const [a, b] = [rows[i]!, rows[i + 1]!];
      t.m.sweep(mt, "x", sec(a[1], a[2]), t.X(a[0]), sec(b[1], b[2]), t.X(b[0]), i === 0 || i === rows.length - 2);
    }
  });
}

/** The jacket between two stations, its facets painted by their height where the livery bands it. */
function jacketCourse(t: Steam, x0: number, r0: number, x1: number, r1: number, l: Fef3Livery): void {
  if (!l.jacket) return hoop(t, "jacket", x0, r0, x1, r1);
  const [a, b, c] = [ring(r0), ring(r1), ring(R.full)];
  for (let k = 0; k < N; k++) {
    const e = (k + 1) % N;
    // by the widest course, so that a stripe keeps its facet along the whole cone
    const y = (c[k]![1] + c[e]![1]) / 2;
    const mt = l.jacket.find((q) => y > q[0] && y < q[1])?.[2] ?? "jacket";
    face(t.m, mt, [[t.X(x0), a[k]![1], a[k]![0]], [t.X(x0), a[e]![1], a[e]![0]], [t.X(x1), b[e]![1], b[e]![0]], [t.X(x1), b[k]![1], b[k]![0]]], [0, y - BY, (c[k]![0] + c[e]![0]) / 2]);
  }
}

function boiler(t: Steam, l: Fef3Livery): void {
  const m = t.m;
  const [x0, x1] = FEF3_SMOKEBOX;
  m.scope("smokebox", () => {
    hoop(t, "smokebox", x0 + 0.09, R.smokebox, x1, R.smokebox);
    hoop(t, "smokebox", x0, R.smokebox + 0.035, x0 + 0.09, R.smokebox + 0.035);
    m.sweep("smokebox", "x", ring(R.smokebox + 0.035), t.X(x0 + 0.09), ring(R.smokebox - 0.01), t.X(x0 + 0.091), false);
    hoop(t, "band", x1 - 0.02, R.first + 0.02, x1 + 0.08, R.first + 0.02);
    m.sweep("band", "x", ring(R.smokebox - 0.01), t.X(x1 - 0.021), ring(R.first + 0.02), t.X(x1 - 0.02), false);
    // the saddle down to the cylinders
    t.box("black", 2.3, 3.9, 1.5, 2.45, -0.8, 0.8);
  });
  m.scope("smokebox front", () => {
    // the bolted ring, then the big dished door on its clamps
    const rows: Array<[number, number, string]> = [[R.smokebox + 0.035, x0, "smokebox"], [0.79, x0 - 0.015, "smokebox"], [0.775, x0 - 0.05, "door"], [0.6, x0 - 0.085, "door"], [0.3, x0 - 0.11, "door"]];
    for (let i = 0; i + 1 < rows.length; i++) m.sweep(rows[i + 1]![2], "x", ring(rows[i]![0]), t.X(rows[i]![1]), ring(rows[i + 1]![0]), t.X(rows[i + 1]![1]), i === rows.length - 2);
    for (const p of around(20, 0.8, 0, BY)) m.sweep("bolt", "x", ngon(3, 0.045, 0, p[0], p[1]), t.X(x0 - 0.01), ngon(3, 0.028, 0, p[0], p[1]), t.X(x0 - 0.075));
    endHeads(t, "bolt", 1, x0 - 0.014, around(22, 1.03, 0, BY), 0.02);
    // the door's seam over the lamp and the conduit curving round to it
    bent(t, "band", [[x0 - 0.06, 3.62, -0.68], [x0 - 0.1, 3.62, -0.3], [x0 - 0.1, 3.62, 0.3], [x0 - 0.06, 3.62, 0.68]], 0.014, 3);
    bent(t, "black", [[x0 - 0.1, 3.2, -0.22], [x0 - 0.1, 3.02, -0.42], [x0 - 0.05, 3.1, -0.74]], 0.014, 3);
  });
  m.scope("jacket", () => {
    jacketCourse(t, x1 + 0.08, R.first, 10.4, R.full, l);
    jacketCourse(t, 10.4, R.full, CAB[0] + 0.2, R.full, l);
    if (l.jacket) return;
    for (const x of [7.4, 8.9, 10.4, 11.9, 13.3]) hoop(t, "hoop", x - 0.025, jacket(x) + 0.008, x + 0.025, jacket(x) + 0.008);
    for (const x of [15.2, 16.5]) hoop(t, "hoop", x - 0.015, R.full + 0.006, x + 0.015, R.full + 0.006);
  });
  // the double stack in one casing, its rear falling to the smokebox
  m.emit("smoke", [t.X(2.75), 4.94, 0], 0.28);
  hump(t, "stack casing", "stackCasing", 0.5, 4.2, [[STACK[0], 0.72, 4.84], [STACK[0] + 0.1, 0.94, 4.93], [STACK[1] - 0.35, 1, 4.93], [STACK[1] - 0.15, 0.94, 4.86], [STACK[1], 0.84, 4.5]]);
  m.scope("stack mouths", () => {
    for (const x of [2.38, 3.02]) face(m, "inside", ngon(12, 0.25, 0, t.X(x), 0).map((p): Vec3 => [p[0], 4.936, p[1]]), [0, 1, 0]);
  });
  const [d0, d1] = FEF3_DOME;
  hump(t, "sand and steam dome", "dome", 0.62, 4.2, [[d0, 0.5, 4.64], [d0 + 0.07, 0.76, 4.8], [d0 + 0.24, 0.94, TOP - 0.015], [d0 + 0.5, 1, TOP], [d1 - 0.5, 1, TOP], [d1 - 0.24, 0.94, TOP - 0.015], [d1 - 0.07, 0.76, 4.8], [d1, 0.5, 4.64]]);
  m.scope("dome hatches", () => {
    for (const x of [7.0, 8.0]) t.cylY("band", x, 0, TOP - 0.01, TOP + 0.035, 0.2, 10);
  });
  m.scope("safety valves", () => {
    for (const p of [[11.2, 0.2], [11.35, -0.2], [11.55, 0.16]] as Pt[]) t.cylY("band", p[0], p[1], 4.48, 4.78, 0.07, 6);
  });
  m.scope("steam turret", () => {
    t.cylX("works", 12.75, 13.95, 0, 4.66, 0.13, 6);
    for (const x of [12.9, 13.3, 13.7]) t.cylZ("works", x, 4.68, -0.46, 0.46, 0.085, 6);
    for (const s of [-1, 1]) bent(t, "pipe", onSideOf(s, [[13.8, 4.66, 0.42], [14.6, 4.52, 0.62], [16.6, 4.44, 0.7], [17.5, 4.38, 0.8]]), 0.028);
    // the whistle's inclined shield before the cab
    t.cylY("brass", 14.3, 0.32, 4.45, 4.8, 0.05, 6);
  });
}

// --- the front end --------------------------------------------------------------------------------

/** The pilot's face in plan at the rail and under the beam, as the Big Boy's: source x at each half width. */
const PLAN_Z = [0, 0.36, 0.8, 1.04];
const FOOT = [0, 0.02, 0.1, 0.26];
const HEAD = [0.3, 0.31, 0.35, 0.44];
const PILOT_Y: Pt = [0.13, 1.14];

function pilotX(y: number, z: number): number {
  const k = (y - PILOT_Y[0]) / (PILOT_Y[1] - PILOT_Y[0]);
  const a = Math.abs(z);
  let i = 0;
  while (i < PLAN_Z.length - 2 && a > PLAN_Z[i + 1]!) i++;
  const f = (a - PLAN_Z[i]!) / (PLAN_Z[i + 1]! - PLAN_Z[i]!);
  const x0 = FOOT[i]! + (FOOT[i + 1]! - FOOT[i]!) * f;
  const x1 = HEAD[i]! + (HEAD[i + 1]! - HEAD[i]!) * f;
  return x0 + (x1 - x0) * k;
}

function pilot(t: Steam): void {
  const m = t.m;
  const at = (y: number, z: number, off = 0): Vec3 => [t.X(pilotX(y, z)) + off, y, z];
  m.scope("front pilot", () => {
    const zs = [-1.04, -0.8, -0.36, 0, 0.36, 0.8, 1.04];
    const [y0, y1] = PILOT_Y;
    for (let i = 0; i + 1 < zs.length; i++) {
      const [a, b] = [zs[i]!, zs[i + 1]!];
      for (const [p, q] of [[y0, 0.6], [0.6, y1]] as Pt[]) face(m, "casting", [at(p, a), at(p, b), at(q, b), at(q, a)], [1, 0.3, (a + b) * 0.3]);
      face(m, "black", [at(y0, a), at(y0, b), [t.X(0.95), y0, b], [t.X(0.95), y0, a]], [0, -1, 0]);
    }
    for (const s of [-1, 1]) {
      face(m, "casting", [at(y0, s * 1.04), at(y1, s * 1.04), [t.X(0.95), y1, s], [t.X(0.95), y0, s]], [0, 0, s]);
      m.rod("band", at(y0 + 0.01, s * 1.04, 0.004), at(y1, s * 1.04, 0.004), 0.02, 4);
      // the step board beside it and its iron
      t.sideBox("works", s, 0.5, 0.95, 0.38, 0.42, 1.0, 1.46);
      bent(t, "handrail", onSideOf(s, [[0.72, 1.14, 1.44], [0.72, 0.92, 1.44], [0.72, 0.92, 1.02]]), 0.014, 4);
    }
    const slots: Vec3[] = [];
    const slot = (z: number, a: number, b: number) => {
      const w = 0.042, r = 0.033, off = Math.abs(z) > 0.45 ? 0.022 : 0.008;
      const o: Vec3[] = [at(a, z, off), at(a + r, z + w, off), at(b - r, z + w, off), at(b, z, off), at(b - r, z - w, off), at(a + r, z - w, off)];
      for (let k = 1; k + 1 < o.length; k++) slots.push(o[0]!, o[k]!, o[k + 1]!);
    };
    // twelve slots right across the foot, two tall ones in each upper corner
    for (const z of [0.07, 0.215, 0.36, 0.505, 0.65, 0.92]) for (const s of [-1, 1]) slot(s * z, 0.22, 0.52);
    for (const z of [0.68, 0.92]) for (const s of [-1, 1]) slot(s * z, 0.62, 0.98);
    m.facets("inside", slots, [1, 0, 0]);
    m.scope("coupler cover", () => {
      // the drop coupler folded away behind its bulging cover
      const back: Vec3[] = [at(0.6, -0.36), at(0.6, 0.36), at(1.03, 0.36), at(1.03, -0.36)];
      const quad = (x: number, h: number): Vec3[] => [[t.X(x), 0.63, -h], [t.X(x), 0.63, h], [t.X(x + 0.05), 1.01, h], [t.X(x + 0.05), 1.01, -h]];
      const front = quad(0.07, 0.25);
      const n: Vec3[] = [[0.2, -1, 0], [0.2, 0, 1], [0.2, 1, 0], [0.2, 0, -1]];
      for (let k = 0; k < 4; k++) face(m, "cover", [back[k]!, back[(k + 1) % 4]!, front[(k + 1) % 4]!, front[k]!], n[k]!);
      face(m, "cover", front, [1, 0, 0]);
    });
    bent(t, "black", [[0.24, 1.08, 0.56], [0.12, 0.86, 0.5], [0.03, 0.5, 0.3], [-0.0, 0.3, 0.12]], 0.03);
  });
  m.scope("pilot beam", () => {
    const plan: Pt[] = [[0.3, 0], [0.34, 0.5], [0.5, 1.6], [0.84, 1.6], [0.84, -1.6], [0.5, -1.6], [0.34, -0.5]];
    m.slab("casting", plan.map((p): Vec3 => [t.X(p[0]), DECK, p[1]]), [0, -0.3, 0]);
    for (const s of [-1, 1]) {
      // the round pocket at either end
      face(m, "inside", ngon(8, 0.085, 0, s * 1.45, 1.28).map((p): Vec3 => [t.X(0.34 + (0.16 / 1.1) * (Math.abs(p[0]) - 0.5)) + 0.006, p[1], p[0]]), [1, 0, 0]);
      // the irons rising from the beam to the smokebox front
      bent(t, "handrail", onSideOf(s, [[0.62, DECK, 1.14], [0.64, 2.5, 1.14], [1.02, 3.72, 1.04]]), 0.024);
    }
    bent(t, "handrail", [[0.5, DECK, 1.42], [0.46, 1.54, 1.4], [0.3, 1.55, 0], [0.46, 1.54, -1.4], [0.5, DECK, -1.42]], 0.018);
  });
  m.scope("pump casing", () => {
    // the flat casing before the pumps under the smokebox, its cheeks leaning up either side
    t.box("casting", 0.72, 1.5, DECK, 2.44, -1.0, 1.0);
    for (const s of [-1, 1]) {
      m.slab("casting", [[0.72, 2.44, 1.0], [0.72, 2.44, 0.62], [0.78, 2.72, 0.8], [0.78, 2.72, 1.0]].map((p): Vec3 => [t.X(p[0]!), p[1]!, s * p[2]!]), [-0.3, 0, 0]);
      // the three louvre lines of each door, the doors' outline and hinges
      for (const y of [1.93, 1.975, 2.02]) m.slab("polished", [[t.X(0.708), y - 0.011, s * 0.14], [t.X(0.708), y - 0.011, s * 0.5], [t.X(0.708), y + 0.011, s * 0.5], [t.X(0.708), y + 0.011, s * 0.14]], [-0.02, 0, 0]);
      for (const z of [0.05, 0.58]) face(m, "band", [[t.X(0.716), 1.5, s * z], [t.X(0.716), 1.5, s * (z + 0.02)], [t.X(0.716), 2.4, s * (z + 0.02)], [t.X(0.716), 2.4, s * z]], [1, 0, 0]);
      for (const y of [1.62, 2.24]) for (const z of [0.62, 0.94]) t.box("band", 0.69, 0.73, y - 0.03, y + 0.03, s * z - 0.025, s * z + 0.025);
      // a pump glimpsed between the casing and the deflector
      turned(t, "works", 1.25, s * 1.2, [[0.17, 1.44], [0.17, 1.85], [0.09, 1.9], [0.18, 1.98], [0.18, 2.5]], 8);
    }
    bent(t, "handrail", [[0.74, 2.44, 0.5], [0.68, 2.54, 0.5], [0.68, 2.54, -0.5], [0.74, 2.44, -0.5]], 0.018);
    t.box("deck", 0.84, 1.5, DECK - 0.06, DECK - 0.004, -1.5, 1.5);
  });
}

/** What stands on the smokebox front: headlight with its number plate, shield, marker lamps, bell and number boards. */
function crown(t: Steam, l: Fef3Livery): void {
  const m = t.m;
  const x0 = FEF3_SMOKEBOX[0];
  m.scope("headlight", () => {
    const y = 3.4;
    lying(t, "works", 0, y, [[0.18, x0 - 0.42], [0.2, x0 - 0.38], [0.2, x0 - 0.3], [0.13, x0 - 0.1]], 12);
    face(m, "lampHead", ngon(12, 0.16, 0, 0, y).map((p): Vec3 => [t.X(x0 - 0.425), p[1], p[0]]), [1, 0, 0]);
    // the small number plate at the engine's right of the lamp
    m.slab("board", [[t.X(x0 - 0.36), y - 0.1, 0.22], [t.X(x0 - 0.36), y - 0.1, 0.5], [t.X(x0 - 0.36), y + 0.07, 0.5], [t.X(x0 - 0.36), y + 0.07, 0.22]], [-0.06, 0, 0]);
    legend(m, "plateText", l.number, [t.X(x0 - 0.36), y - 0.015, 0.36], [0, 0, -1], [0, 1, 0], [1, 0, 0], l.number.length > 3 ? 0.075 : 0.085);
    t.box("works", x0 - 0.32, x0 - 0.1, y - 0.06, y + 0.02, 0.1, 0.4);
  });
  m.scope("shield emblem", () => {
    const X = t.X(x0 - 0.3), yc = 3.03;
    const shape: Pt[] = [[0, -0.2], [0.1, -0.16], [0.17, -0.08], [0.145, 0.03], [0.17, 0.14], [0.11, 0.19], [0, 0.17], [-0.11, 0.19], [-0.17, 0.14], [-0.145, 0.03], [-0.17, -0.08], [-0.1, -0.16]];
    const fan = (k: number, dx: number, mt: string, n = 1) => {
      const o = shape.map((p): Vec3 => [X + dx, yc + p[1] * k, p[0] * k]);
      m.facets(mt, o.flatMap((p, i): Vec3[] => [[X + dx, yc, 0], p, o[(i + 1) % o.length]!]), [n, 0, 0]);
    };
    fan(1, 0, "white");
    fan(1, -0.012, "band", -1);
    fan(0.9, 0.004, "board");
    legend(m, "plateText", l.number, [X + 0.004, yc - 0.065, 0], [0, 0, -1], [0, 1, 0], [1, 0, 0], l.number.length > 3 ? 0.08 : 0.11);
    for (const y of [3.1, 3.05]) face(m, "plateText", [[X + 0.009, y, -0.09], [X + 0.009, y, 0.09], [X + 0.009, y + 0.026, 0.09], [X + 0.009, y + 0.026, -0.09]], [1, 0, 0]);
    t.box("works", x0 - 0.29, x0 - 0.08, 3.0, 3.1, -0.04, 0.04);
  });
  m.scope("marker lamps", () => {
    for (const s of [-1, 1]) {
      const [z, y] = [s * 0.88, 3.98];
      t.box("works", x0 - 0.1, x0 + 0.02, y - 0.17, y - 0.07, z - 0.05, z + 0.05);
      t.cylX("works", x0 - 0.14, x0, z, y, 0.085, 8);
      face(m, "lampTail", ngon(8, 0.06, 0, z, y).map((p): Vec3 => [t.X(x0 - 0.146), p[1], p[0]]), [1, 0, 0]);
    }
  });
  m.scope("bell", () => {
    // in its yoke before the stack, over the smokebox front
    const x = x0 - 0.06;
    turned(t, "brass", x, 0, [[0.06, 4.4], [0.19, 4.41], [0.15, 4.5], [0.115, 4.62], [0.1, 4.72], [0.045, 4.77]], 12);
    t.box("works", x0 - 0.1, x0 + 0.5, 4.3, 4.39, -0.26, 0.26);
    for (const s of [-1, 1]) bent(t, "works", [[x, 4.38, s * 0.24], [x, 4.7, s * 0.22], [x, 4.83, s * 0.06], [x, 4.83, 0]], 0.022, 4);
  });
  m.scope("number boards", () => {
    for (const s of [-1, 1]) {
      const a = (35 * Math.PI) / 180;
      const u: Vec3 = [s * Math.sin(a), 0, -Math.cos(a)];
      const n: Vec3 = [Math.cos(a), 0, s * Math.sin(a)];
      const c: Vec3 = [t.X(x0 + 0.12), 4.55, s * 0.72];
      const P = (p: number, q: number): Vec3 => [c[0] + u[0] * p, c[1] + q, c[2] + u[2] * p];
      m.slab("board", [P(-0.37, -0.135), P(0.37, -0.135), P(0.37, 0.135), P(-0.37, 0.135)], [-n[0] * 0.13, 0, -n[2] * 0.13]);
      legend(m, "plateText", l.boards, c, u, [0, 1, 0], n, 0.17, 0.034);
      t.box("works", x0 + 0.12, x0 + 0.3, 4.12, 4.44, s * 0.66 - 0.04, s * 0.66 + 0.04);
    }
  });
}

/** The deflector's foot moved in by `d`, the distance shrinking to under half at the toe. */
function sweptLine(foot: Pt[], d: number): Pt[] {
  const n = (i: number): Pt => {
    const [p, q] = [foot[i]!, foot[i + 1]!];
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]);
    return [(q[1] - p[1]) / L, -(q[0] - p[0]) / L];
  };
  return foot.map((p, i): Pt => {
    const [u, v] = [n(Math.max(0, i - 1)), n(Math.min(foot.length - 2, i))];
    const L = Math.hypot(u[0] + v[0], u[1] + v[1]);
    const k = (d * (1 - 0.6 * Math.max(0, (i - 1) / (foot.length - 2)))) / L;
    return [p[0] + (u[0] + v[0]) * k, p[1] + (u[1] + v[1]) * k];
  });
}

/** The railroad's shield on a deflector: a blue chief over red and white bars. */
function shield(t: Steam, s: number, x: number, y: number): void {
  const at = (pts: Pt[]): Pt[] => pts.map((p): Pt => [x + p[0], y + p[1]]);
  panel(t, "white", s, at([[0, -0.36], [0.2, -0.25], [0.3, -0.05], [0.3, 0.3], [-0.3, 0.3], [-0.3, -0.05], [-0.2, -0.25]]), 1.612);
  panel(t, "shieldBlue", s, at([[-0.26, 0.08], [0.26, 0.08], [0.26, 0.26], [-0.26, 0.26]]), 1.617);
  for (const z of [-0.2, 0, 0.2]) panel(t, "panelRed", s, at([[z - 0.04, z === 0 ? -0.3 : -0.17], [z + 0.04, z === 0 ? -0.3 : -0.17], [z + 0.04, 0.04], [z - 0.04, 0.04]]), 1.617);
}

/** The big smoke deflectors: a flat plate over the cylinders curling in at the top, its foot sweeping down ahead of them. */
function deflectors(t: Steam, l: Fef3Livery): void {
  const m = t.m;
  const [a, b] = WING;
  const D = 0.025;
  m.scope("smoke deflectors", () => {
    for (const s of [-1, 1]) {
      // the curled top: outer skin and lining, its front corner cut back in an arc
      const front = [0.85, 0.87, 0.94, 1.05, 1.2];
      for (let i = 0; i + 1 < WING_TOP.length; i++) {
        const [p, q] = [WING_TOP[i]!, WING_TOP[i + 1]!];
        const n: Vec3 = [0, q[0] < p[0] ? p[0] - q[0] : 0, s * (q[1] - p[1])];
        const quad = (off: number): Vec3[] => {
          const L = Math.hypot(n[1], n[2]);
          const o = (v: Pt, x: number): Vec3 => [t.X(x), v[1] - (n[1] / L) * off, s * v[0] - (n[2] / L) * off];
          return [o(p, front[i]!), o(p, b), o(q, b), o(q, front[i + 1]!)];
        };
        face(m, "paint", quad(0), n);
        face(m, "black", quad(D), [0, -n[1], -n[2]]);
      }
      // the flat plate down to the board, and the sweep of its foot in front
      const foot: Pt[] = [[b, BOARD], [2.55, BOARD], [2.15, 2.52], [1.85, 2.26], [1.6, 1.84], [1.32, 1.3], [1.14, 1.02]];
      const head: Pt[] = [[b, 3.86], [2.55, 3.86], [2.15, 3.86], [1.85, 3.86], [1.6, 3.86], [1.32, 3.86], [1.14, 3.86]];
      for (let i = 0; i + 1 < foot.length; i++) {
        const q = [head[i]!, head[i + 1]!, foot[i + 1]!, foot[i]!];
        face(m, "paint", q.map((p): Vec3 => [t.X(p[0]), p[1], s * 1.6]), [0, 0, s]);
        face(m, "black", q.map((p): Vec3 => [t.X(p[0]), p[1], s * (1.6 - D)]), [0, 0, -s]);
      }
      const nose: Pt[] = [[1.14, 3.86], [a, 3.86], [a, 1.02], [1.14, 1.02]];
      face(m, "paint", nose.map((p): Vec3 => [t.X(p[0]), p[1], s * 1.6]), [0, 0, s]);
      face(m, "black", nose.map((p): Vec3 => [t.X(p[0]), p[1], s * (1.6 - D)]), [0, 0, -s]);
      // the plate's front edge and the bead along the sweep
      t.sideBox("band", s, a - 0.02, a + 0.015, 1.02, 3.86, 1.56, 1.612);
      bent(t, "line", onSideOf(s, foot.slice(1).map((p): [number, number, number] => [p[0], p[1], 1.6])), 0.018, 4);
      // a livery's stripes follow the foot, closer together toward its toe
      for (const [d0, d1, mt] of l.deflector ?? []) {
        const [p, q] = [sweptLine(foot, d0), sweptLine(foot, d1)];
        for (let i = 0; i + 1 < foot.length; i++) panel(t, mt, s, [p[i]!, p[i + 1]!, q[i + 1]!, q[i]!], 1.607);
      }
      for (const [y0, y1, mt] of l.deflectorLines ?? []) panel(t, mt, s, [[2.9, y0], [b, y0], [b, y1], [2.9 + (y1 - y0), y1]], 1.607);
      if (l.shield) shield(t, s, 1.72, 3.28);
      heads(t, "band", s, [...(l.deflector ? [] : Array.from({ length: 26 }, (_, k): Pt => [1.0 + k * 0.225, 2.78])), ...Array.from({ length: 12 }, (_, k): Pt => [0.93, 1.15 + k * 0.22])], 1.604, 0.014);
      // the irons holding it off the smokebox
      for (const [x, y] of [[1.5, 3.1], [1.5, 3.8], [3.6, 3.8], [5.8, 3.8]] as Pt[]) m.rod("works", [t.X(x), y, s * (skin(x < 4.6 ? R.smokebox : jacket(x), y) - 0.02)], [t.X(x), y, s * 1.58], 0.03, 4, false);
      bent(t, "handrail", onSideOf(s, [[1.35, 4.1, 0.72], [1.35, 4.36, 0.9], [1.35, 4.3, 1.16]]), 0.022);
    }
  });
}

// --- the sides ------------------------------------------------------------------------------------

function sides(t: Steam): void {
  const m = t.m;
  m.scope("running board", () => {
    for (const s of [-1, 1]) {
      t.sideBox("deck", s, 2.7, CAB[0], BOARD - 0.05, BOARD - 0.01, 1.05, BOARD_HALF);
      // its white edge from the deflector to the cab
      t.sideBox("edge", s, WING[1], CAB[0], BOARD - 0.06, BOARD, BOARD_HALF - 0.012, BOARD_HALF + 0.014);
      t.sideBox("band", s, 2.7, WING[1], BOARD - 0.1, BOARD - 0.012, BOARD_HALF - 0.03, BOARD_HALF - 0.006);
    }
  });
  m.scope("steam pipes", () => {
    for (const s of [-1, 1]) {
      // from the smokebox into the valve chest's back
      pipe(t, "pipe", onSideOf(s, [[3.35, 2.75, 0.85], [3.3, 2.45, 1.12], [3.25, 2.02, 1.16]]), 0.2, 8);
      // two rails of pipe over the board, stepping down through it
      for (const k of [0, 1]) bent(t, "pipe", onSideOf(s, [[6.9, 2.9 - k * 0.14, 1.42], [10.1 - k * 0.15, 2.9 - k * 0.14, 1.42], [10.45 - k * 0.15, 2.68, 1.42]]), 0.032, 5);
      // along the firebox under the board, down to the trailing truck
      for (const k of [0, 1]) bent(t, "pipe", onSideOf(s, [[10.5, 2.5, 1.44], [11.0, 2.34 - k * 0.14, 1.46], [16.5, 2.34 - k * 0.14, 1.46], [17.3, 1.7 - k * 0.14, 1.44], [18.1, 1.4 - k * 0.14, 1.36]]), 0.036, 5);
      // the exhaust pipe crossing under the board from the valve chest
      pipe(t, "works", onSideOf(s, [[5.5, 2.36, 1.1], [6.9, 2.32, 1.15], [7.7, 2.2, 1.1], [8.3, 2.0, 0.95]]), 0.11, 6);
    }
  });
  m.scope("reservoirs", () => {
    // the lubricators with their rows of lines, the drum and the box hung under the board
    for (const s of [-1, 1]) {
      t.sideBox("works", s, 4.2, 4.62, 2.18, 2.5, 1.1, 1.42);
      for (let k = 0; k < 5; k++) t.sideBox("steel", s, 3.0 + k * 0.17, 3.05 + k * 0.17, 2.12, 2.42, 1.3, 1.36);
      t.sideBox("works", s, 9.0, 9.42, 2.1, 2.52, 1.12, 1.42);
      lying(t, "pipe", s * 1.26, 2.36, [[0.1, 11.3], [0.17, 11.4], [0.17, 13.4], [0.1, 13.5]], 8);
      for (const x of [11.8, 13.0]) clip(t, "band", x - 0.03, x + 0.03, s * 1.26, 2.36, 0.184, 8);
    }
  });
  m.scope("firebox", () => {
    for (const s of [-1, 1]) {
      // the bare side sheet with its staybolts, behind the last driver
      const at = (x: number, y: number): Vec3 => [t.X(x), y, s * (1.34 - (y - 1.7) * 0.06)];
      m.slab("sheet", [at(13.95, 1.62), at(17.4, 1.62), at(17.4, 2.55), at(13.75, 2.55)], [0, 0, -s * 0.5]);
      const bolts: Pt[] = [];
      for (let i = 0; i < 6; i++) for (let k = 0; k < 6; k++) bolts.push([14.06 + i * 0.13, 1.72 + k * 0.145]);
      heads(t, "staybolt", s, bolts, 1.345, 0.022);
      for (const x of [15.1, 16.3]) t.sideBox("staybolt", s, x - 0.012, x + 0.012, 1.64, 2.54, 1.2, 1.346);
      t.sideBox("works", s, 13.9, 17.5, 1.52, 1.62, 0.95, 1.38);
    }
    t.box("black", 14.0, 17.9, 1.08, 1.72, -0.78, 0.78);
    t.box("black", 13.8, 17.6, 1.66, 2.5, -0.85, 0.85);
  });
  m.scope("handrails", () => {
    const y = 4.1;
    for (const s of [-1, 1]) {
      const z = (x: number) => skin(jacket(x), y) + 0.11;
      bent(t, "handrail", onSideOf(s, [[6.95, y, z(6.95)], [10.4, y, z(10.4)], [17.5, y, z(12)]]), 0.021);
      for (const x of [7.4, 8.9, 10.4, 11.9, 13.4, 14.9, 16.4]) bent(t, "handrail", [[x, y, s * (z(x) - 0.14)], [x, y, s * z(x)]], 0.025, 3);
      // a second rail standing over it between the irons, the ladder rails of the dome
      bent(t, "handrail", onSideOf(s, [[7.2, 4.28, 0.98], [7.4, 4.44, 0.94], [9.6, 4.48, 0.96], [9.8, 4.34, 1.0]]), 0.018, 4);
      // the sand pipes from the dome over the jacket
      for (const x of [7.9, 9.5]) bent(t, "band", onSideOf(s, [4.42, 4.1, 3.6, 3.1, BOARD].map((h): [number, number, number] => [x, h, skin(jacket(x), h) + 0.015])), 0.022, 3);
      // the washout plugs over the firebox
      heads(t, "band", s, [[14.4, 3.3], [15.0, 3.3], [15.6, 3.3], [16.2, 3.3], [16.8, 3.3]], R.full + 0.006, 0.035);
    }
  });
}

// --- the cab --------------------------------------------------------------------------------------

function cab(t: Steam, l: Fef3Livery): void {
  const m = t.m;
  const [x0, x1] = CAB;
  m.scope("cab", () => {
    t.section("cabSide", x0, x1, mirrored(CAB_HALF));
    m.scope("roof", () => {
      // its front edge reaches forward toward the crown
      const sec = mirrored([[1.615, 3.93], [1.56, 4.18], [1.35, 4.43], [0.92, 4.63], [0.4, 4.71], [0, 4.72]]);
      t.section("roof", x0 - 0.25, x1 + 0.12, sec);
      t.box("roof", 18.3, 19.0, 4.7, 4.77, -0.4, 0.4);
    });
    for (const s of [-1, 1]) {
      const z = 1.595;
      t.sideBox("band", s, 17.95, 19.42, 2.94, 3.86, z - 0.02, z + 0.012);
      t.sideBox("inside", s, 18.01, 19.36, 3.0, 3.8, z - 0.018, z + 0.016);
      t.sideBox("glass", s, 18.05, 18.6, 3.04, 3.76, z - 0.006, z + 0.02);
      t.sideBox("band", s, 18.62, 18.67, 3.01, 3.79, z - 0.004, z + 0.022);
      t.sideBox("deck", s, 18.67, 19.38, 2.95, 3.02, z, z + 0.015);
      t.endPanel("glass", 1, x0, s * 1.4 - 0.1, s * 1.4 + 0.1, 3.15, 3.8);
      for (const [y0, y1, mt] of l.cab ?? []) panel(t, mt, s, [[x0 + 0.02, y0], [x1 - 0.02, y0], [x1 - 0.02, y1], [x0 + 0.02, y1]], 1.607);
      if (l.plaque) {
        panel(t, "gold", s, [[18.06, 2.38], [19.18, 2.38], [19.18, 2.86], [18.06, 2.86]], 1.607);
        panel(t, "panelRed", s, [[18.1, 2.42], [19.14, 2.42], [19.14, 2.82], [18.1, 2.82]], 1.612);
      }
      const banded = Boolean(l.cab ?? l.plaque);
      legend(m, "cabText", l.number, [t.X(18.62), l.cab ? 2.6 : 2.62, s * (banded ? 1.613 : 1.604)], [s, 0, 0], [0, 1, 0], [0, 0, s], 0.33, 0.06);
      const low: Pt[] = l.cab ? [] : [[17.7, 2.35], [17.7, 2.75], [19.58, 2.35], [19.58, 2.75]];
      heads(t, "band", s, [...low, [17.7, 3.15], [17.7, 3.55]], 1.606);
      // the white lower edge, the apron and the ladder
      t.sideBox("edge", s, x0, x1, 2.206, 2.246, z, z + 0.018);
      m.slab("cabSide", [[18.0, 2.2], [19.55, 2.2], [19.55, 1.8], [19.1, 1.5]].map((p): Vec3 => [t.X(p[0]!), p[1]!, s * 1.56]), [0, 0, -s * 0.05]);
      for (const x of [19.3, 19.62]) t.sideBox("works", s, x - 0.02, x + 0.02, 0.5, 2.18, 1.42, 1.48);
      for (const y of [0.52, 0.86, 1.2, 1.54]) t.sideBox("works", s, 19.32, 19.6, y, y + 0.035, 1.38, 1.52);
      bent(t, "handrail", onSideOf(s, [[19.74, 1.3, 1.54], [19.74, 3.7, 1.54], [19.66, 3.78, 1.54]]), 0.02);
    }
    t.endPanel("inside", -1, x1, -0.95, 0.95, 2.25, 4.1);
  });
  m.scope("cab floor", () => {
    t.box("black", 17.7, 19.62, 2.02, 2.19, -1.4, 1.4);
    for (const s of [-1, 1]) {
      t.cylX("works", 18.1, 18.8, s * 1.28, 1.86, 0.11, 6);
      bent(t, "pipe", onSideOf(s, [[18.8, 1.86, 1.28], [19.1, 1.7, 1.24], [19.2, 1.1, 1.2]]), 0.045);
    }
  });
  m.scope("drawbar", () => t.box("black", 18.3, LENGTH, 0.79, 1.01, -0.15, 0.15));
}

// --- running gear ---------------------------------------------------------------------------------

/** One side's cylinder and valve casting with its heads, the crosshead guide, the link's frame and the sand pipes. */
function cylinderBlock(m: MeshBuilder, s: number): void {
  const t = new Steam({}, LENGTH / 2, m);
  const C = FEF3_CYLINDER;
  const [a, b, h] = [C.x0, C.x1, C.half];
  const sec: Ring = ([[0.66, C.foot], [1.28, C.foot], [1.47, 0.7], [1.57, 0.9], [h, 1.16], [h, 1.56], [1.54, 1.82], [1.4, 1.98], [1.18, C.top], [0.66, C.top]] as Pt[]).map((p): [number, number] => [s * p[0], p[1]]);
  m.sweep("casting", "x", sec, t.X(a + 0.08), sec, t.X(b - 0.08));
  const [zc, zv] = [s * 1.14, s * 1.2];
  // the polished domed cover of the cylinder, the valve's flatter one over it
  flange(t, "polished", 1, zc, C.y, [[0.1, a - 0.2], [0.24, a - 0.16], [0.35, a - 0.08], [0.41, a + 0.02]], 16);
  flange(t, "casting", 1, zc, C.y, [[0.44, a + 0.01], [0.44, a + 0.09]], 16);
  flange(t, "polished", 1, zv, C.valve, [[0.17, a - 0.1], [0.2, a - 0.07]], 12);
  flange(t, "casting", 1, zv, C.valve, [[0.25, a - 0.06], [0.25, a + 0.09]], 12);
  endHeads(t, "bolt", 1, a - 0.066, around(8, 0.225, zv, C.valve));
  flange(t, "cover", -1, s * 1.1, C.y, [[0.13, b + 0.12], [0.4, b], [0.4, b - 0.09]], 10);
  flange(t, "cover", -1, s * 1.12, C.valve, [[0.08, b + 0.08], [0.22, b - 0.09]], 8);
  boxTop(t, a + 0.35, a + 0.62, C.top, C.top + 0.16, s, 1.14, 1.38);
  // the deep guide over the crosshead
  t.sideBox("guide", s, 4.12, 6.05, 1.32, 1.5, 0.95, 1.13);
  heads(t, "inside", s, [4.35, 4.65, 4.95, 5.25, 5.55, 5.85].map((v): Pt => [v, 1.41]), 1.134, 0.02);
  t.sideBox("works", s, 3.72, 4.14, 1.34, 1.48, 0.956, 1.1);
  boxTop(t, 4.5, 5.55, 1.6, 1.88, s, 0.86, 1.045);
  // the yoke, and the cast frame the link hangs in, pierced, over the first drivers
  t.sideBox("works", s, 6.05, 6.14, 1.2, 2.2, 0.6, 1.1);
  m.slab("works", [[6.14, 1.94], [7.75, 1.94], [7.75, 2.2], [6.14, 2.2]].map((p): Vec3 => [t.X(p[0]!), p[1]!, s * 1.12]), [0, 0, -s * 0.12]);
  m.slab("works", [[6.62, 1.5], [6.78, 1.5], [7.5, 1.94], [6.62, 1.94]].map((p): Vec3 => [t.X(p[0]!), p[1]!, s * 1.12]), [0, 0, -s * 0.06]);
  for (const p of [[7.0, 2.07, 0.07], [7.4, 2.07, 0.07], [6.82, 1.8, 0.07]] as const) face(m, "inside", ngon(6, p[2], 0, t.X(p[0]), p[1]).map((q): Vec3 => [q[0], q[1], s * 1.124]), [0, 0, s]);
  boss(m, "steel", s, t.X(LINK + 0.18), 1.7, 0.09, 1.1, 1.13, 8);
  // the reverse shaft's arm and the lifting link
  boss(m, "steel", s, t.X(7.0), 2.3, 0.09, 1.0, 1.3, 6);
  bar(m, "guide", s, [t.X(7.0), 2.3], [t.X(6.28), 2.1], 0.07, 0.045, 1.24, 1.28, false, true);
  bar(m, "guide", s, [t.X(6.28), 2.14], [t.X(6.28), 1.74], 0.03, 0.03, 1.2, 1.235, false, true);
  for (const v of DRIVERS) bent(t, "pipe", onSideOf(s, [[v - 1.09, 1.9, 0.86], [v - 1.1, 0.85, 0.78], [v - 0.92, 0.22, 0.75]]), 0.02, 3);
}

/** The lead truck's frame inside its wheels; the trailing truck's outside casting, arched over its boxes. */
function truckFrame(t: Steam, b: { x0: number; x1: number; y: number }): void {
  const m = t.m;
  if (b.x0 < 5) {
    for (const s of [-1, 1]) {
      t.sideBox("truck", s, b.x0, b.x1, 0.46, 0.7, 0.5, 0.62);
      for (const x of LEAD) t.sideBox("truck", s, x - 0.2, x + 0.2, 0.32, 0.9, 0.44, 0.63);
    }
    return;
  }
  const [a, c] = TRAIL;
  for (const s of [-1, 1]) {
    const outer: Pt[] = [[14.2, 1.16], [14.75, 1.2], [a - 0.42, 1.3], [a - 0.2, 1.42], [a + 0.2, 1.42], [(a + c) / 2, 1.28], [c - 0.2, 1.42], [c + 0.2, 1.42], [c + 0.5, 1.26], [18.1, 1.16]];
    const inner: Pt[] = [[14.2, 0.96], [14.75, 0.88], [a - 0.42, 0.62], [a - 0.24, 1.14], [a + 0.24, 1.14], [(a + c) / 2, 0.54], [c - 0.24, 1.14], [c + 0.24, 1.14], [c + 0.5, 0.6], [18.1, 0.8]];
    ribbon(t, "truck", s, outer, inner, 0.94, 1.16);
    for (const x of [a, c]) {
      t.sideBox("truck", s, x - 0.19, x + 0.19, 0.3, 0.92, 0.9, 1.2);
      boss(m, "bearing", s, t.X(x), 0.53, 0.14, 1.19, 1.25, 10);
      m.rod("band", [t.X(x), 0.9, s * 1.05], [t.X(x), 1.18, s * 1.05], 0.09, 8, false);
    }
    bent(t, "pipe", onSideOf(s, [[a - 0.72, 0.8, 1.2], [a - 0.58, 1.4, 1.22], [a - 0.25, 1.49, 1.22], [c + 0.25, 1.49, 1.22], [c + 0.6, 1.26, 1.22], [c + 0.75, 0.7, 1.2]]), 0.032);
  }
  t.box("truck", 14.2, 14.45, 0.94, 1.16, -1.0, 1.0);
  t.box("truck", 17.95, 18.1, 0.8, 1.16, -1.0, 1.0);
}

/** The engine. */
export function fef3Spec(livery = FEF3_DEFAULT): LocoSpec {
  const l = fef3Livery(livery);
  const C = FEF3_CYLINDER;
  return {
    title: "UP FEF-3",
    palette: l.palette,
    heads: [0, LENGTH],
    beams: { front: false, rear: false },
    frame: { x0: 0.95, x1: 18.0, top: 1.7 },
    bogies: [{ x0: 1.35, x1: 4.55, y: 0.58, own: true }, { x0: 14.9, x1: 17.85, y: 0.7, own: true }],
    drawOnTruckFrame: truckFrame,
    gear: {
      wheels: [
        ...LEAD.map((x) => ({ x, d: inches(42), spokes: 0 })),
        ...DRIVERS.map((x) => ({ x, d: inches(80), spokes: 0 })),
        ...TRAIL.map((x) => ({ x, d: inches(42), spokes: 0 })),
      ],
      engines: [{
        coupled: [2, 3, 4, 5], main: 3, crank: CRANK, phase: 0.3, valveGear: true,
        cylinder: { x0: C.x0, x1: C.x1, y: C.y, r: 0.42 }, gap: DRIVERS[1]! - MAIN_ROD - CRANK - C.x1,
        trunnion: { x: LINK, y: 1.7, foot: 0.5 }, valve: { x: 4.75, y: C.valve },
      }],
      cylinderZ: 1.1, reference: 3, wheelMaterial: "wheel", outerFacesOnly: true, mainWeightSpan: 1.05,
      ownWheel: (m, s, w, X, ay, phi) => wheel(m, s, w.d, X, ay, phi),
      ownCylinders: true, ownGuides: true, ownSlideBars: true, rodShape,
      cylinderDressing: (m, s) => cylinderBlock(m, s),
    },
    extras: (t) => {
      boiler(t, l);
      pilot(t);
      crown(t, l);
      deflectors(t, l);
      sides(t);
      cab(t, l);
    },
  };
}

/** The engine, or its tender: the Big Boy's fourteen-wheeler, its name set further back. */
export function fef3Unit(unit: string, livery = FEF3_DEFAULT): LocoSpec {
  if (unit !== "tender") return fef3Spec(livery);
  const big = bigBoyTenderSpec(1.2, fef3Livery(livery).tender);
  return { ...big, title: "UP FEF-3 tender" };
}

/** The distant model: boiler, domes, cab and wheels by the kit's adapter; the deflectors, pump casing, pilot and cylinders added. */
export function fef3Lod(unit: string, budget: number, livery = FEF3_DEFAULT): MeshBuilder {
  const l = fef3Livery(livery);
  if (unit === "tender") return bigBoyTenderLod(budget, l.tender);
  const full = fef3Spec(livery);
  const spec: LocoSpec = {
    ...full,
    gear: { ...full.gear, engines: [] },
    boiler: { x0: FEF3_SMOKEBOX[0], x1: CAB[0] + 0.1, y: BY, r: 1.22, smokebox: FEF3_SMOKEBOX[1] - FEF3_SMOKEBOX[0], paint: "jacket" },
    domes: [{ x: (FEF3_DOME[0] + FEF3_DOME[1]) / 2, top: TOP, r: 0.6, len: FEF3_DOME[1] - FEF3_DOME[0] - 0.2, mat: "dome" }],
    runningBoard: { profile: [[2.4, BOARD], [CAB[0], BOARD]], half: BOARD_HALF, valance: 0.06, valanceMat: "edge" },
    cab: { x0: CAB[0], x1: CAB[1], half: CAB_HALF, mat: "cabSide", roofY: 4.16, windows: [{ x0: 18.01, x1: 19.36, y0: 3.0, y1: 3.8 }] },
    prisms: [{ name: "firebox", x0: 13.9, x1: 17.4, half: [[1.34, 1.62], [1.3, 2.55]], mat: "sheet" }],
  };
  const X = (x: number) => LENGTH / 2 - x;
  const lod = steamLodSpec(spec);
  const side = (m: MeshBuilder, mt: string, pts: Pt[], half: number) => lodSideBox(m, mt, pts.map((p): [number, number] => [X(p[0]), p[1]]), -half, half);
  lod.parts.push({ draw: (m) => m.scope("smoke deflectors", () => {
    // both faces of each plate: the near one's outside, the far one's inside
    for (const s of [-1, 1]) for (const e of [1, -1]) {
      // the lining 3 cm in: in one plane with the paint the two would flicker
      const at = (p: Pt): Vec3 => [X(p[0]), p[1], s * (e > 0 ? 1.6 : 1.57)];
      lodPolygon(m, e > 0 ? "paint" : "black", ([[1.05, 4.2], [0.85, 3.9], [0.85, 1.05], [1.15, 1.05], [2.1, 2.55], [6.87, 2.64], [6.87, 4.2]] as Pt[]).slice(0, 4).map(at), [0, 0, s * e]);
      lodPolygon(m, e > 0 ? "paint" : "black", ([[1.05, 4.2], [1.15, 1.05], [2.1, 2.55]] as Pt[]).map(at), [0, 0, s * e]);
      lodPolygon(m, e > 0 ? "paint" : "black", ([[1.05, 4.2], [2.1, 2.55], [6.87, 2.64], [6.87, 4.2]] as Pt[]).map(at), [0, 0, s * e]);
    }
  }) });
  lod.parts.push({ draw: (m) => m.scope("stack casing", () => side(m, "stackCasing", [[3.7, 4.35], [1.9, 4.35], [1.9, 4.92], [3.5, 4.92]], 0.48)) });
  lod.parts.push({ draw: (m) => m.scope("pump casing", () => side(m, "casting", [[1.6, DECK], [0.72, DECK], [0.72, 2.5], [1.6, 2.5]], 1.0)) });
  lod.parts.push({ draw: (m) => m.scope("pilot", () => side(m, "casting", [[0.95, 0.13], [0.03, 0.13], [0.35, DECK], [0.95, DECK]], 1.04)) });
  lod.parts.push({ draw: (m) => m.scope("cylinders", () => side(m, "casting", [[3.75, 0.62], [2.42, 0.62], [2.42, 2.04], [3.75, 2.04]], 1.56)) });
  // the broad stripes along the deflectors, the cab and the boiler's upright facet
  const wide = (q: [number, number, string]) => q[1] - q[0] > 0.25;
  const stripes: Array<[number, number, number, number, string, number?]> = [
    ...(l.jacket ?? []).map((q): [number, number, number, number, string, number] => [WING[1], CAB[0], Math.max(2.86, q[0]), Math.min(3.74, q[1]), q[2], 1.14]).filter((q) => q[3] > q[2]),
    ...(l.deflector ?? []).filter(wide).map((q): [number, number, number, number, string] => [2.3, WING[1], BOARD + q[0], BOARD + q[1], q[2]]),
    ...(l.cab ?? []).filter(wide).map((q): [number, number, number, number, string] => [CAB[0], CAB[1], q[0], q[1], q[2]]),
  ];
  if (stripes.length) lod.parts.push({ optional: 48, draw: (m) => m.scope("livery", () => {
    for (const [x0, x1, y0, y1, mt, half] of stripes) sidePlates(m, mt, [[X(x1), y0], [X(x0), y0], [X(x0), y1], [X(x1), y1]], half ?? 1.615);
  }) });
  lod.parts.push({ optional: 30, draw: (m) => m.scope("headlight", () => lodPolygon(m, LOD_GLASS, [[X(0.7), 3.22, -0.18], [X(0.7), 3.22, 0.18], [X(0.7), 3.58, 0.18], [X(0.7), 3.58, -0.18]], [1, 0, 0])) });
  return fitLod(lod, budget);
}
