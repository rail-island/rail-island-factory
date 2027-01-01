// The Union Pacific Big Boy 4-8-8-4 (ALCO, 1941) as 4014 has run since its restoration in 2019 (oil firing, bolted
// black cylinder covers, no light edge along the running board), drawn on the steam kit's running gear
// (steamLoco.ts, steamGear.ts) with a body of its own. The tender is upBigBoyTender.ts. See docs/models/us-steam.md.
//
// Source x in metres from the front of the pilot, y up from the rail top, z across, +z the engine's right. Published:
// 85 ft 3.4 in over the engine, 68 in drivers 73 in apart, 16 ft 2.5 in high, 11 ft 2 in wide (3.29 m here, the US
// gauge), boiler 107 in. Measured on 4014 side-on at Pine Bluffs (14.45 px/m between the first and the last axle) and
// in the three-quarter views (assets/up-big-boy/SOURCES.md, "Measurements"); the axles and cylinders from the dimensioned
// elevation in Railway Age, 4 October 1941 (inches from the pilot's toe: 45.5, 37, 88 lead truck, 54.5, three of 73, 129,
// three of 73, 96, 64 trailing truck, 71.4 to the drawbar face; the cylinders' centres at 126.5 and 512):
// - pilot 0 to 1.1, its beam 1.22 to 1.52 m high; pump shield at 1.05, 1.6 to 2.6 m; upper deck 2.6 m
// - smokebox 3.85 to 8.0, its front standing over the front cylinders' rear end; stack casing 4.5 to 6.95, 4.93 m
// - boiler axis 3.3 m, top 4.66 m; sand domes 8.65 to 11.1 and 15.1 to 17.7; steam dome 12.45; turret 19.5 to 20.2
// - running board 2.95 m; cylinder blocks 1.6 m long over their covers, 0.66 to 2.06 m; steam pipes falling from 2.6 to 2.25 m
// - firebox sheet 17.6 to 22.9, 1.95 to 2.85 m; cab 23.45 to 25.7, over the rear trailing axle; its roof 4.7 m

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { LocoSpec } from "./steamLoco.ts";
import { mirrored, type Pt, Steam } from "./steamParts.ts";
import { bar, type RodName } from "./steamGear.ts";
import { lying, pipe, turned } from "./fr241pParts.ts";
import { steamLodSpec } from "./lodSteam.ts";
import { LOD_GLASS, fitLod, lodPolygon, lodSideBox } from "./lodKit.ts";
import { BIG_BOY_PALETTE, around, bent, boss, clip, endHeads, face, flange, heads, legend, onSideOf, ribbon, wheel, type Path3 } from "./upBigBoyParts.ts";
import { bigBoyTenderLod, bigBoyTenderSpec } from "./upBigBoyTender.ts";

const ft = (feet: number, inches = 0) => Math.round((feet * 0.3048 + inches * 0.0254) * 1000) / 1000;
export const BIG_BOY_NUMBER = "4014";

const LENGTH = 26.0;
/** Inches from the pilot's toe in the 1941 elevation, as source x. */
const inches = (v: number) => Math.round(v * 25.4) / 1000;
const LEAD: Pt = [inches(82.5), inches(170.5)];
const DRIVERS = [225, 298, 371, 444, 573, 646, 719, 792].map(inches);
const TRAIL: Pt = [inches(888), inches(952)];
/** The front engine's cylinder and valve chest castings, between the lead truck's wheels. */
export const BIG_BOY_CYLINDER = { x0: 2.543, x1: 3.883, y: 1.12, valve: 1.78, half: 1.635, foot: 0.66, top: 2.06 };
/** The rear engine's stand 385.5 in further back: 37.5 in nearer to its first driver than the front engine's. */
const REAR_CYLINDER = BIG_BOY_CYLINDER.x0 + inches(385.5);
/** The main rods are 138 in long on both engines. */
const MAIN_ROD = inches(138);
const CRANK = 0.41;
/** From an engine's first driver back to its expansion link. */
const LINK = 1.77;

/** The boiler's axis and its rings' radii: smokebox, the jacket's first ring, its widest, at the cab. */
const BY = 3.3;
const R = { smokebox: 1.27, first: 1.31, full: 1.36, rear: 1.33 };
export const BIG_BOY_SMOKEBOX: Pt = [3.85, 8.0];
const N = 24;
const BOARD = 2.95;
const BOARD_HALF = 1.6;
/** The deck on the pilot beam, and the one over the pumps before the smokebox. */
const DECK = 1.52;
const UPPER = 2.6;
const CAB: Pt = [23.45, 25.7];
const CAB_HALF: Pt[] = [[1.63, 1.98], [1.63, 3.92], [1.56, 4.14], [1.34, 4.38], [0.9, 4.58], [0.4, 4.66], [0, 4.67]];
/** The sand domes' ends; the steam dome. */
const SAND: Pt[] = [[8.65, 11.1], [15.1, 17.7]];
const STEAM_DOME = 12.45;
const TOP = 4.92;

const ring = (r: number): Ring => ngon(N, r, Math.PI / N, 0, BY);
/** The boiler's half width at height y for a ring of radius r. */
const skin = (r: number, y: number): number => Math.sqrt(Math.max(0, r * r - (y - BY) * (y - BY)));

// --- boiler ---------------------------------------------------------------------------------------

function hoop(t: Steam, mt: string, x0: number, r0: number, x1: number, r1: number): void {
  t.m.sweep(mt, "x", ring(r0), t.X(x0), ring(r1), t.X(x1), false);
}

/** A long sand dome: a broad flat-topped hump with rounded ends, its sides running out over the boiler. */
function sandDome(t: Steam, x0: number, x1: number): void {
  const sec = (k: number, top: number): Ring => mirrored([[0.72 * k, 4.3], [0.66 * k, 4.6], [0.6 * k, top - 0.13], [0.48 * k, top - 0.03], [0.3 * k, top]]);
  const rows: Array<[number, number, number]> = [[0, 0.5, 4.66], [0.07, 0.74, 4.82], [0.24, 0.93, TOP - 0.02], [0.5, 1, TOP], [x1 - x0 - 0.5, 1, TOP], [x1 - x0 - 0.24, 0.93, TOP - 0.02], [x1 - x0 - 0.07, 0.74, 4.82], [x1 - x0, 0.5, 4.66]];
  t.m.scope("sand dome", () => {
    for (let i = 0; i + 1 < rows.length; i++) {
      const [a, b] = [rows[i]!, rows[i + 1]!];
      t.m.sweep("paint", "x", sec(a[1], a[2]), t.X(x0 + a[0]), sec(b[1], b[2]), t.X(x0 + b[0]), i === 0 || i === rows.length - 2);
    }
  });
}

/** The casing round the two stacks in tandem, its rear end falling steeply to the smokebox. */
function stackCasing(t: Steam): void {
  const m = t.m;
  const sec = (h: number, top: number): Ring => mirrored([[h, 4.3], [h, top - 0.03], [h - 0.03, top]]);
  const rows: Array<[number, number, number]> = [[4.5, 0.36, 4.9], [4.62, 0.5, 4.93], [6.6, 0.52, 4.93], [6.76, 0.5, 4.89], [6.95, 0.46, 4.6]];
  // the exhaust leaves between the two mouths
  m.emit("smoke", [t.X(5.55), 4.93, 0], 0.3);
  m.scope("stack casing", () => {
    for (let i = 0; i + 1 < rows.length; i++) {
      const [a, b] = [rows[i]!, rows[i + 1]!];
      m.sweep("smokebox", "x", sec(a[1], a[2]), t.X(a[0]), sec(b[1], b[2]), t.X(b[0]), i === 0 || i === rows.length - 2);
    }
    for (const x of [5.12, 6.0]) face(m, "inside", ngon(12, 0.34, 0, t.X(x), 0).map((p): Vec3 => [p[0], 4.936, p[1]]), [0, 1, 0]);
  });
}

function boiler(t: Steam): void {
  const m = t.m;
  const [x0, x1] = BIG_BOY_SMOKEBOX;
  m.scope("smokebox", () => {
    hoop(t, "smokebox", x0 + 0.1, R.smokebox, x1, R.smokebox);
    // the front ring the door plate is bolted to
    hoop(t, "smokebox", x0, R.smokebox + 0.04, x0 + 0.1, R.smokebox + 0.04);
    m.sweep("smokebox", "x", ring(R.smokebox + 0.04), t.X(x0 + 0.1), ring(R.smokebox - 0.01), t.X(x0 + 0.101), false);
    // the lagged ring's edge behind it, full of bolts
    hoop(t, "band", x1 - 0.02, R.first + 0.025, x1 + 0.08, R.first + 0.025);
    m.sweep("band", "x", ring(R.smokebox - 0.01), t.X(x1 - 0.021), ring(R.first + 0.025), t.X(x1 - 0.02), false);
    t.box("black", 4.3, 7.3, 1.7, 2.3, -0.85, 0.85);
  });
  m.scope("smokebox front", () => {
    // a shallow dished plate filling the whole front
    const rows: Array<[number, number]> = [[R.smokebox + 0.04, x0], [R.smokebox - 0.06, x0 - 0.02], [1.0, x0 - 0.075], [0.55, x0 - 0.115]];
    for (let i = 0; i + 1 < rows.length; i++) m.sweep("door", "x", ring(rows[i]![0]), t.X(rows[i]![1]), ring(rows[i + 1]![0]), t.X(rows[i + 1]![1]), i === rows.length - 2);
    // the clamps round its rim
    for (const p of around(16, R.smokebox - 0.02, 0, BY)) {
      const X = t.X(x0);
      m.sweep("bolt", "x", ngon(3, 0.055, 0, p[0], p[1]), X, ngon(3, 0.035, 0, p[0], p[1]), X + 0.075);
    }
    // the grab iron across it
    bent(t, "handrail", [[x0 - 0.05, 3.62, 0.86], [x0 - 0.2, 3.62, 0.8], [x0 - 0.22, 3.64, 0], [x0 - 0.2, 3.62, -0.8], [x0 - 0.05, 3.62, -0.86]], 0.02);
  });
  m.scope("jacket", () => {
    hoop(t, "paint", x1 + 0.08, R.first, 9.6, R.full);
    hoop(t, "paint", 9.6, R.full, 21.2, R.full);
    m.sweep("paint", "x", ring(R.full), t.X(21.2), ring(R.rear), t.X(CAB[0] + 0.2), false);
    for (const x of [11.6, 14.4, 18.15]) hoop(t, "band", x - 0.03, R.full + 0.007, x + 0.03, R.full + 0.007);
  });
  stackCasing(t);
  for (const d of SAND) sandDome(t, d[0], d[1]);
  m.scope("steam dome", () => turned(t, "paint", STEAM_DOME, 0, [[0.62, 4.45], [0.56, 4.66], [0.5, TOP - 0.07], [0.42, TOP - 0.01], [0.3, TOP]], 12));
  m.scope("smokebox fittings", () => {
    for (const s of [-1, 1]) {
      // the hatch, the makers' plates, the pipe round the front ring
      const z = skin(R.smokebox, 3.5);
      t.sideBox("inside", s, 4.62, 5.0, 3.42, 3.62, z - 0.2, z + 0.03);
      t.sideBox("bolt", s, 4.58, 5.04, 3.6, 3.65, z - 0.15, z + 0.05);
      t.sideBox("board", s, 6.05, 6.4, 3.3, 3.48, R.smokebox - 0.1, R.smokebox + 0.02);
      const arc: Path3 = [2.98, 3.4, 3.85, 4.25].map((y): [number, number, number] => [4.32, y, s * (skin(R.smokebox, y) + 0.03)]);
      bent(t, "smokebox", arc, 0.03, 3);
    }
  });
  m.scope("safety valves", () => {
    for (const p of [[13.95, 0.16], [14.1, -0.16], [14.3, 0.1]] as Pt[]) t.cylY("band", p[0], p[1], 4.55, 4.84, 0.07, 5);
  });
  m.scope("steam turret", () => {
    // the turret's valves in a row across the firebox's top, the whistle's shield standing before the cab
    t.cylX("works", 19.35, 20.35, 0, 4.74, 0.14, 6);
    for (const x of [19.5, 19.85, 20.2]) t.cylZ("works", x, 4.76, -0.44, 0.44, 0.085, 6);
    for (const s of [-1, 1]) bent(t, "pipe", onSideOf(s, [[20.2, 4.72, 0.42], [21.0, 4.58, 0.62], [22.6, 4.5, 0.7], [23.3, 4.4, 0.8]]), 0.03);
    const n: Vec3 = [0.44, 0.9, 0];
    m.slab("black", [[t.X(22.75), 4.7, -0.34], [t.X(22.75), 4.7, 0.34], [t.X(23.2), 4.92, 0.34], [t.X(23.2), 4.92, -0.34]], [-n[0] * 0.03, -n[1] * 0.03, 0]);
    t.box("black", 23.0, 23.06, 4.55, 4.82, -0.05, 0.05);
  });
}

// --- the front end --------------------------------------------------------------------------------

/** The pilot's face in plan at the rail and under the beam: source x at each half width, the cast corner turning back. */
const PLAN_Z = [0, 0.36, 0.8, 1.02];
const FOOT = [0.0, 0.02, 0.12, 0.3];
const HEAD = [0.4, 0.41, 0.45, 0.54];
const PILOT_Y: Pt = [0.12, 1.22];

/** A point of the pilot's sloping face at height y, z across. */
function pilotAt(y: number, z: number): Pt {
  const k = (y - PILOT_Y[0]) / (PILOT_Y[1] - PILOT_Y[0]);
  const a = Math.abs(z);
  let i = 0;
  while (i < PLAN_Z.length - 2 && a > PLAN_Z[i + 1]!) i++;
  const f = (a - PLAN_Z[i]!) / (PLAN_Z[i + 1]! - PLAN_Z[i]!);
  const x0 = FOOT[i]! + (FOOT[i + 1]! - FOOT[i]!) * f;
  const x1 = HEAD[i]! + (HEAD[i + 1]! - HEAD[i]!) * f;
  return [x0 + (x1 - x0) * k, z];
}

function pilot(t: Steam): void {
  const m = t.m;
  const at = (y: number, z: number, off = 0): Vec3 => [t.X(pilotAt(y, z)[0]) + off, y, z];
  m.scope("front pilot", () => {
    const zs = [-1.02, -0.8, -0.36, 0, 0.36, 0.8, 1.02];
    const [y0, y1] = PILOT_Y;
    for (let i = 0; i + 1 < zs.length; i++) {
      const [a, b] = [zs[i]!, zs[i + 1]!];
      const lean: Vec3 = [1, 0.3, (a + b) * 0.3];
      for (const [p, q] of [[y0, 0.6], [0.6, y1]] as Pt[]) face(m, "casting", [at(p, a), at(p, b), at(q, b), at(q, a)], lean);
      face(m, "black", [at(y0, a), at(y0, b), [t.X(1.1), y0, b], [t.X(1.1), y0, a]], [0, -1, 0]);
    }
    for (const s of [-1, 1]) {
      // the cheek behind the corner, narrower above
      face(m, "casting", [at(y0, s * 1.02), at(y1, s * 1.02), [t.X(1.1), y1, s * 0.98], [t.X(1.1), y0, s * 0.98]], [0, 0, s]);
      // the raised rib down the corner and the foot step standing off it
      m.rod("band", at(y0 + 0.01, s * 1.02, 0.004), at(y1, s * 1.02, 0.004), 0.022, 4);
      t.sideBox("works", s, 0.5, 1.0, 0.36, 0.4, 0.98, 1.42);
      t.sideBox("works", s, 0.5, 0.54, 0.4, 0.5, 0.98, 1.42);
      bent(t, "handrail", onSideOf(s, [[0.75, 1.22, 1.4], [0.75, 0.98, 1.4], [0.75, 0.98, 1.0]]), 0.014, 4);
    }
    // the slots: a row right across the foot, three more in each upper corner
    const slots: Vec3[] = [];
    const slot = (z: number, a: number, b: number) => {
      // the corner planes are slightly twisted: their slots stand off them more
      const w = 0.045, r = 0.035, off = Math.abs(z) > 0.45 ? 0.022 : 0.008;
      const o: Vec3[] = [at(a, z, off), at(a + r, z + w, off), at(b - r, z + w, off), at(b, z, off), at(b - r, z - w, off), at(a + r, z - w, off)];
      for (let k = 1; k + 1 < o.length; k++) slots.push(o[0]!, o[k]!, o[k + 1]!);
    };
    for (const z of [0.09, 0.26, 0.44, 0.6, 0.73, 0.9]) for (const s of [-1, 1]) slot(s * z, 0.25, 0.56);
    for (const z of [0.55, 0.7, 0.9]) slot(z, 0.72, 1.12);
    for (const z of [0.72, 0.9]) slot(-z, 0.72, 1.12);
    m.facets("inside", slots, [1, 0, 0]);
    // the drop coupler folded away behind its rounded cover, the flat door beside it
    m.scope("coupler cover", () => {
      const hump = (x: number, a: number, b: number): Vec3[] => [[t.X(x), 0.66, a], [t.X(x), 0.66, b], [t.X(x + 0.05), 1.18, b], [t.X(x + 0.05), 1.18, a]];
      const back: Vec3[] = [at(0.64, -0.34), at(0.64, 0.42), at(1.2, 0.42), at(1.2, -0.34)];
      const mid = hump(0.13, -0.3, 0.38), front = hump(0.045, -0.2, 0.28);
      const n: Vec3[] = [[0.2, -1, 0], [0.2, 0, 1], [0.2, 1, 0], [0.2, 0, -1]];
      for (let k = 0; k < 4; k++) {
        const j = (k + 1) % 4;
        face(m, "cover", [back[k]!, back[j]!, mid[j]!, mid[k]!], n[k]!);
        face(m, "cover", [mid[k]!, mid[j]!, front[j]!, front[k]!], [1, n[k]![1], n[k]![2]]);
      }
      face(m, "cover", front, [1, 0, 0]);
      const door = (y: number, z: number): Vec3 => at(y, z, 0.03);
      m.slab("cover", [door(0.66, -0.4), door(0.66, -0.66), door(1.16, -0.66), door(1.16, -0.4)], [-0.03, 0, 0]);
      face(m, "inside", [at(0.86, -0.48, 0.036), at(0.86, -0.58, 0.036), at(0.98, -0.58, 0.036), at(0.98, -0.48, 0.036)], [1, 0, 0]);
    });
    // the air hose hanging at the engine's right of the cover
    bent(t, "black", [[0.36, 1.2, 0.52], [0.2, 0.98, 0.5], [0.1, 0.6, 0.4], [0.02, 0.34, 0.3]], 0.03);
  });
  m.scope("pilot beam", () => {
    // a deep beam, its face drawn to a shallow point in the middle
    const plan: Pt[] = [[0.28, 0], [0.3, 0.32], [0.46, 1.5], [0.82, 1.5], [0.82, -1.5], [0.46, -1.5], [0.3, -0.32]];
    m.slab("casting", plan.map((p): Vec3 => [t.X(p[0]), DECK, p[1]]), [0, -0.3, 0]);
    for (const s of [-1, 1]) {
      // the poling pocket at its end
      face(m, "inside", ngon(8, 0.075, 0, s * 1.36, 1.37).map((p): Vec3 => [t.X(0.46 - (0.16 / 1.18) * (1.5 - Math.abs(p[0]))) + 0.006, p[1], p[0]]), [1, 0, 0]);
      // the gusset from the beam's end up to the pumps' deck
      m.slab("casting", [[0.72, 1.18], [0.9, 1.95], [1.62, 1.95], [1.62, 1.62], [1.05, 0.98], [0.78, 0.98]].map((p): Vec3 => [t.X(p[0]!), p[1]!, s * 1.28]), [0, 0, -s * 0.04]);
      heads(t, "bolt", s, [[0.98, 1.86], [1.24, 1.86], [1.5, 1.86], [0.86, 1.56], [0.8, 1.28], [0.92, 1.08], [1.12, 1.24], [1.32, 1.44]], 1.284);
    }
    bent(t, "handrail", [[0.42, 1.12, 1.5], [0.42, 1.64, 1.47], [0.34, 1.66, 1.3], [0.24, 1.66, 0], [0.34, 1.66, -1.3], [0.42, 1.64, -1.47], [0.42, 1.12, -1.5]], 0.018);
    t.box("deck", 0.8, 2.5, DECK - 0.07, DECK - 0.004, -1.2, 1.2);
  });
}

/** The shield over the pumps and what stands on it: louvred doors, headlight, emblem, handrails. */
function shield(t: Steam): void {
  const m = t.m;
  const X = t.X(1.05);
  m.scope("air pump shield", () => {
    const outline: Pt[] = [[-1.06, 1.6], [1.06, 1.6], [1.06, 2.42], [0.66, 2.6], [-0.66, 2.6], [-1.06, 2.42]];
    m.slab("casting", outline.map((p): Vec3 => [X, p[1], p[0]]), [-0.05, 0, 0]);
    for (const s of [-1, 1]) {
      // the corners bend back above the shield's shoulder
      const ear: Vec3[] = [[X, 2.42, s * 1.06], [X, 2.6, s * 0.66], [X - 0.1, 2.8, s * 0.7], [X - 0.1, 2.8, s * 0.94], [X - 0.06, 2.66, s * 1.06]];
      face(m, "band", ear, [1, 0.5, 0]);
      face(m, "band", ear.map((p): Vec3 => [p[0] - 0.012, p[1], p[2]]), [-1, -0.5, 0]);
      t.sideBox("casting", s, 1.1, 1.3, 1.6, 2.42, 1.0, 1.06);
      // one door: its frame, the dark recess, the slats
      const z = s * 0.3;
      m.slab("casting", [[X + 0.018, 1.76, z - 0.25], [X + 0.018, 1.76, z + 0.25], [X + 0.018, 2.5, z + 0.25], [X + 0.018, 2.5, z - 0.25]], [-0.03, 0, 0]);
      face(m, "inside", [[X + 0.022, 1.85, z - 0.19], [X + 0.022, 1.85, z + 0.19], [X + 0.022, 2.4, z + 0.19], [X + 0.022, 2.4, z - 0.19]], [1, 0, 0]);
      for (let k = 0; k < 9; k++) {
        const y = 1.875 + k * 0.057;
        face(m, "band", [[X + 0.045, y, z - 0.18], [X + 0.045, y, z + 0.18], [X + 0.026, y + 0.034, z + 0.18], [X + 0.026, y + 0.034, z - 0.18]], [1, 0.5, 0]);
      }
      for (const y of [1.88, 2.36]) t.box("bolt", 1.0, 1.03, y - 0.03, y + 0.03, s * 0.55 - 0.03, s * 0.55 + 0.03);
      endHeads(t, "bolt", 1, 1.045, [[s * 0.98, 1.68], [s * 0.98, 1.95], [s * 0.98, 2.2], [s * 0.7, 1.66], [s * 0.45, 1.66], [s * 0.2, 1.66], [s * 0.6, 2.54], [s * 0.2, 2.55]]);
    }
    // the dark space behind it
    t.box("black", 1.1, 4.35, DECK, UPPER - 0.05, -0.5, 0.5);
  });
  m.scope("air pumps", () => {
    // two cross-compound pumps on either side, steam cylinder over air cylinder
    for (const s of [-1, 1]) for (const x of [1.52, 2.05]) {
      turned(t, "works", x, s * 0.82, [[0.2, 1.52], [0.2, 1.88], [0.1, 1.92], [0.22, 2.02], [0.22, 2.44]], 8);
      if (x > 2) bent(t, "copper", [[x - 0.26, 1.9, s], [x - 0.26, 2.2, s]], 0.035);
    }
  });
  m.scope("upper deck", () => {
    t.box("deck", 1.1, 2.86, UPPER - 0.05, UPPER, -0.94, 0.94);
    // the platform before the smokebox, on its brackets
    t.box("deck", 2.86, 3.95, UPPER - 0.04, UPPER + 0.03, -1.56, 1.56);
    for (const s of [-1, 1]) {
      t.sideBox("casting", s, 2.8, 3.95, UPPER - 0.14, UPPER - 0.03, 1.54, 1.58);
      t.sideBox("casting", s, 2.95, 3.25, 2.12, UPPER - 0.04, 0.9, 1.4);
      m.slab("casting", [[3.72, UPPER - 0.1], [3.95, UPPER - 0.1], [4.35, 2.05], [4.25, 2.0]].map((p): Vec3 => [t.X(p[0]!), p[1]!, s * 1.5]), [0, 0, -s * 0.05]);
      t.sideBox("casting", s, 3.88, 3.95, UPPER + 0.03, BOARD, 1.0, 1.56);
    }
  });
  m.scope("headlight", () => {
    lying(t, "works", 0, 3.04, [[0.215, 1.86], [0.235, 1.9], [0.235, 1.96], [0.2, 2.06], [0.13, 2.32]], 12);
    face(m, "lampHead", ngon(12, 0.185, 0, 0, 3.04).map((p): Vec3 => [t.X(1.855), p[1], p[0]]), [1, 0, 0]);
    t.box("works", 1.95, 2.3, UPPER, 2.84, -0.14, 0.14);
    for (const s of [-1, 1]) {
      // the number box leaning back from the lamp on either side
      const [a, b]: Pt[] = [[1.98, 0.2], [2.16, 0.62]];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const n: Vec3 = [(b[1] - a[1]) / L, 0, (s * (b[0] - a[0])) / L];
      const P = (p: Pt, y: number): Vec3 => [t.X(p[0]), y, s * p[1]];
      m.slab("board", [P(a, 2.93), P(b, 2.93), P(b, 3.15), P(a, 3.15)], [-n[0] * 0.1, 0, -n[2] * 0.1]);
      const c: Vec3 = [t.X((a[0] + b[0]) / 2), 3.04, (s * (a[1] + b[1])) / 2];
      legend(m, "plateText", BIG_BOY_NUMBER, c, [n[2], 0, -n[0]], [0, 1, 0], n, 0.13);
    }
  });
  m.scope("shield emblem", () => {
    // the railroad's shield on the edge of the pump shield, the number under its name
    const shape: Pt[] = [[0, -0.23], [0.12, -0.18], [0.2, -0.09], [0.17, 0.03], [0.2, 0.17], [0.13, 0.23], [0, 0.2], [-0.13, 0.23], [-0.2, 0.17], [-0.17, 0.03], [-0.2, -0.09], [-0.12, -0.18]];
    const fan = (k: number, dx: number, mt: string) => {
      const o = shape.map((p): Vec3 => [X + dx, 2.68 + p[1] * k, p[0] * k]);
      const pts: Vec3[] = [];
      o.forEach((p, i) => pts.push([X + dx, 2.68, 0], p, o[(i + 1) % o.length]!));
      m.facets(mt, pts, [1, 0, 0]);
    };
    t.box("black", 0.98, 1.05, 2.5, 2.8, -0.08, 0.08);
    fan(1, 0.075, "white");
    fan(0.88, 0.079, "board");
    legend(m, "plateText", BIG_BOY_NUMBER, [X + 0.078, 2.62, 0], [0, 0, -1], [0, 1, 0], [1, 0, 0], 0.095);
    for (const p of [[2.79, 0.24], [2.74, 0.22]] as Pt[]) face(m, "plateText", [[X + 0.083, p[0], -p[1] / 2], [X + 0.083, p[0], p[1] / 2], [X + 0.083, p[0] + 0.026, p[1] / 2], [X + 0.083, p[0] + 0.026, -p[1] / 2]], [1, 0, 0]);
  });
  m.scope("handrails", () => {
    for (const s of [-1, 1]) {
      // up the shield's side, sloping back to the platform, a post and a brace under it
      bent(t, "handrail", onSideOf(s, [[1.0, DECK, 1.14], [1.05, 2.5, 1.14], [2.3, 3.42, 1.2], [3.15, 3.42, 1.3], [3.25, 3.3, 1.3], [3.25, UPPER, 1.3]]), 0.025);
      bent(t, "handrail", onSideOf(s, [[2.45, 3.42, 1.21], [2.45, UPPER, 1.21]]), 0.022);
      bent(t, "handrail", onSideOf(s, [[2.45, 3.02, 1.21], [2.95, UPPER, 1.25]]), 0.02);
      // the tall rail beside the smokebox front, bent over into the boiler's handrail
      bent(t, "handrail", onSideOf(s, [[3.6, UPPER, 1.42], [3.6, 3.78, 1.42], [4.25, 4.18, skin(R.smokebox, 4.18) + 0.1]]), 0.025);
    }
    bent(t, "handrail", [[2.5, UPPER, 0.5], [2.45, 3.3, 0.5], [2.42, 3.4, 0.4], [2.42, 3.4, -0.4], [2.45, 3.3, -0.5], [2.5, UPPER, -0.5]], 0.024);
  });
}

/** On the smokebox's front ring: the bell between the two number boards, a marker lamp under each. */
function crown(t: Steam): void {
  const m = t.m;
  const x0 = BIG_BOY_SMOKEBOX[0];
  m.scope("bell", () => {
    turned(t, "brass", x0 - 0.28, 0, [[0.06, 4.34], [0.205, 4.35], [0.165, 4.45], [0.12, 4.58], [0.1, 4.7], [0.05, 4.76]], 10);
    for (const s of [-1, 1]) {
      bent(t, "works", [[x0 - 0.28, 4.68, s * 0.1], [x0 - 0.28, 4.66, s * 0.24], [x0 - 0.02, 4.44, s * 0.24]], 0.032);
      bent(t, "works", [[x0 - 0.28, 4.66, s * 0.24], [x0 - 0.28, 4.86, s * 0.08], [x0 - 0.28, 4.86, 0]], 0.014, 4);
    }
    t.box("works", x0 - 0.05, x0 + 0.35, 4.42, 4.56, -0.28, 0.28);
  });
  m.scope("number boards", () => {
    for (const s of [-1, 1]) {
      // turned 52 degrees outward, the rear end over the smokebox's shoulder
      const a = (52 * Math.PI) / 180;
      const u: Vec3 = [s * Math.sin(a), 0, -Math.cos(a)];
      const n: Vec3 = [Math.cos(a), 0, s * Math.sin(a)];
      const c: Vec3 = [t.X(x0 + 0.24), 4.74, s * 0.68];
      const P = (p: number, q: number): Vec3 => [c[0] + u[0] * p, c[1] + q, c[2] + u[2] * p];
      m.slab("board", [P(-0.47, -0.165), P(0.47, -0.165), P(0.47, 0.165), P(-0.47, 0.165)], [-n[0] * 0.14, 0, -n[2] * 0.14]);
      legend(m, "plateText", `X${BIG_BOY_NUMBER}`, c, u, [0, 1, 0], n, 0.215, 0.044);
      t.box("works", x0 + 0.1, x0 + 0.5, 4.3, 4.6, s * 0.52 - 0.05, s * 0.52 + 0.05);
    }
  });
  m.scope("marker lamps", () => {
    for (const s of [-1, 1]) {
      const [z, y] = [s * 0.95, 4.34];
      t.box("works", x0 - 0.12, x0 + 0.08, y - 0.21, y - 0.1, z - 0.05, z + 0.05);
      t.cylY("works", x0 - 0.06, z, y - 0.12, y + 0.11, 0.09, 6);
      t.cylX("bolt", x0 - 0.17, x0 - 0.06, z, y, 0.07, 6);
      face(m, "lampTail", ngon(6, 0.058, 0, z, y).map((p): Vec3 => [t.X(x0 - 0.174), p[1], p[0]]), [1, 0, 0]);
    }
  });
}

// --- the sides ------------------------------------------------------------------------------------

function sides(t: Steam): void {
  const m = t.m;
  m.scope("running board", () => {
    for (const s of [-1, 1]) {
      t.sideBox("deck", s, 3.95, CAB[0], BOARD - 0.04, BOARD, 1.2, BOARD_HALF);
      t.sideBox("band", s, 3.95, CAB[0], BOARD - 0.12, BOARD - 0.002, BOARD_HALF - 0.012, BOARD_HALF + 0.012);
    }
  });
  m.scope("steam pipes", () => {
    for (const s of [-1, 1]) {
      // from the smokebox down to the rear engine: a bare elbow, then lagged pipe along the front engine to the
      // rear cylinders' chest
      pipe(t, "pale", onSideOf(s, [[7.25, 2.95, 0.9], [7.35, 2.72, 1.2], [7.75, 2.6, 1.36], [8.1, 2.58, 1.38]]), 0.18, 7);
      pipe(t, "pipe", onSideOf(s, [[8.1, 2.58, 1.38], [8.6, 2.56, 1.38], [9.5, 2.24, 1.4], [12.8, 2.24, 1.4], [13.05, 2.14, 1.36], [13.12, 1.95, 1.3]]), 0.19, 7);
      for (const x of [8.14, 10.6, 12.55]) clip(t, "band", x - 0.04, x + 0.04, s * (x < 9 ? 1.38 : 1.4), x < 9 ? 2.58 : 2.24, 0.205, 8);
      // the front engine's pipe, ahead to its own cylinders
      pipe(t, "pipe", onSideOf(s, [[7.3, 2.4, 0.95], [7.1, 2.34, 1.16], [6.7, 2.34, 1.2]]), 0.17, 7);
      pipe(t, "pipe", onSideOf(s, [[6.7, 2.34, 1.2], [3.95, 2.34, 1.22], [3.55, 2.26, 1.24], [3.45, 1.95, 1.24]]), 0.19, 7);
    }
    // the left side's smaller pipes under the board, the right side's heater pipe
    bent(t, "pipe", [[4.6, 2.78, -1.46], [6.9, 2.74, -1.48], [7.3, 2.72, -1.48], [7.45, 2.86, -1.4]], 0.045);
    bent(t, "pipe", [[5.3, 2.66, -1.5], [5.6, 2.58, -1.5], [8.0, 2.55, -1.58], [8.2, 2.42, -1.5]], 0.05);
    bent(t, "copper", [[4.3, 2.8, -1.4], [5.3, 2.8, -1.44]], 0.07);
    bent(t, "pipe", [[4.4, 2.76, 1.46], [8.9, 2.78, 1.5]], 0.05);
  });
  m.scope("reservoirs", () => {
    const drum = (z: number, y: number, x0: number, x1: number, r: number) => {
      lying(t, "pipe", z, y, [[r * 0.55, x0], [r, x0 + 0.1], [r, x1 - 0.1], [r * 0.55, x1]], 8);
      for (const x of [x0 + 0.55, x1 - 0.55]) clip(t, "band", x - 0.03, x + 0.03, z, y, r + 0.014, 8);
    };
    for (const s of [-1, 1]) drum(s * 1.38, 2.67, 9.5, 13.0, 0.205);
    drum(-1.36, 2.55, 13.75, 16.3, 0.22);
    // the right side: the feedwater pump and its piping over the rear engine's cylinders
    for (const x of [14.0, 14.5]) turned(t, "works", x, 1.33, [[0.18, 2.14], [0.18, 2.42], [0.1, 2.48], [0.19, 2.54], [0.19, 2.88]], 8);
    bent(t, "pipe", [[14.6, 2.36, 1.42], [15.6, 2.36, 1.42], [16.1, 2.62, 1.42], [17.6, 2.7, 1.42]], 0.06);
    bent(t, "pipe", [[13.2, 2.4, 1.44], [15.0, 2.62, 1.46], [16.8, 2.8, 1.46]], 0.04);
  });
  m.scope("firebox", () => {
    for (const s of [-1, 1]) {
      const at = (x: number, y: number): Vec3 => [t.X(x), y, s * (1.42 - (y - 1.92) * 0.06)];
      m.slab("sheet", [at(17.75, 1.92), at(22.9, 1.92), at(22.65, 2.86), at(18.15, 2.86), at(17.82, 2.5)], [0, 0, -s * 0.6]);
      // the staybolts of its front corner, the seams, the washout plugs
      const bolts: Pt[] = [];
      for (let i = 0; i < 4; i++) for (let k = 0; k < 6; k++) bolts.push([17.98 + i * 0.15 + k * 0.04, 2.02 + k * 0.135]);
      heads(t, "staybolt", s, bolts, 1.427, 0.02);
      for (const x of [19.4, 20.9, 22.2]) t.sideBox("staybolt", s, x - 0.012, x + 0.012, 1.94, 2.84, 1.3, 1.428);
      t.sideBox("works", s, 17.7, 23.1, 1.84, 1.93, 1.0, 1.46);
      // the pipes over its rear part and the blowdown pipe under it
      bent(t, "pipe", onSideOf(s, [[21.3, 2.86, 1.46], [21.45, 2.4, 1.48], [21.8, 2.2, 1.48], [23.3, 2.12, 1.48]]), 0.035);
      bent(t, "pipe", onSideOf(s, [[17.9, 1.66, 1.46], [22.6, 1.6, 1.46], [23.5, 1.56, 1.42], [24.6, 1.5, 1.3]]), 0.07);
    }
    // the ash pan between the trailing wheels
    t.box("black", 21.0, 24.0, 1.12, 1.95, -0.8, 0.8);
    t.box("black", 17.7, 21.0, 1.7, 2.2, -0.9, 0.9);
  });
  m.scope("handrails", () => {
    const y = 4.18;
    const z = (x: number) => (x < 8 ? skin(R.smokebox, y) : skin(R.full, y)) + 0.1;
    for (const s of [-1, 1]) {
      bent(t, "handrail", onSideOf(s, [[4.25, y, z(4)], [8.0, y, z(4)], [9.6, y, z(9)], [23.3, y, z(9)]]), 0.021);
      for (const x of [5.3, 6.6, 7.8, 9.6, 11.9, 14.2, 16.5, 18.8, 21.2]) bent(t, "handrail", [[x, y, s * (z(x) - 0.13)], [x, y, s * z(x)]], 0.025, 3);
      // the sand pipes down from the domes to the board, over the jacket
      for (const x of [9.1, 9.9, 15.6, 16.8]) {
        const p: Path3 = [4.5, 4.1, 3.5, BOARD].map((h): [number, number, number] => [x, h, skin(R.full, h) + 0.015]);
        bent(t, "band", onSideOf(s, p), 0.024, 3);
      }
    }
  });
}

// --- the cab --------------------------------------------------------------------------------------

function cab(t: Steam): void {
  const m = t.m;
  const [x0, x1] = CAB;
  m.scope("cab", () => {
    t.section("paint", x0, x1, mirrored(CAB_HALF));
    m.scope("roof", () => t.section("roof", x0 - 0.4, x1 + 0.2, mirrored([[1.645, 3.9], [1.6, 4.17], [1.37, 4.42], [0.92, 4.62], [0.4, 4.7], [0, 4.71]])));
    t.box("roof", 24.3, 25.0, 4.68, 4.77, -0.4, 0.4);
    for (const s of [-1, 1]) {
      // one wide opening toward the rear, its sliding window half back
      const z = 1.625;
      t.sideBox("band", s, 24.0, 25.55, 2.9, 3.84, z - 0.02, z + 0.012);
      t.sideBox("inside", s, 24.06, 25.49, 2.96, 3.78, z - 0.018, z + 0.016);
      t.sideBox("glass", s, 24.1, 24.68, 3.0, 3.74, z - 0.006, z + 0.02);
      t.sideBox("band", s, 24.7, 24.75, 2.97, 3.77, z - 0.004, z + 0.022);
      t.sideBox("deck", s, 24.75, 25.5, 2.91, 2.98, z, z + 0.015);
      t.endPanel("glass", 1, x0, s * 1.36 - 0.12, s * 1.36 + 0.12, 3.15, 3.8);
      legend(m, "plateText", BIG_BOY_NUMBER, [t.X(24.8), 2.66, s * 1.634], [s, 0, 0], [0, 1, 0], [0, 0, s], 0.3, 0.055);
      heads(t, "band", s, [[23.55, 2.1], [23.55, 2.6], [23.55, 3.1], [23.55, 3.6], [25.62, 2.1], [25.62, 2.6]], 1.636);
      // the apron narrowing under the floor
      m.slab("paint", [[24.0, 2.0], [25.6, 2.0], [25.6, 1.72], [25.15, 1.42]].map((p): Vec3 => [t.X(p[0]!), p[1]!, s * 1.6]), [0, 0, -s * 0.05]);
      // the ladder and its handrail at the rear corner
      for (const x of [25.42, 25.74]) t.sideBox("works", s, x - 0.02, x + 0.02, 0.5, 2.0, 1.44, 1.5);
      for (const y of [0.52, 0.86, 1.2, 1.54]) t.sideBox("works", s, 25.44, 25.72, y, y + 0.035, 1.4, 1.54);
      bent(t, "handrail", onSideOf(s, [[25.8, 1.2, 1.56], [25.8, 3.6, 1.56], [25.7, 3.7, 1.56]]), 0.02);
    }
    // the open rear: a dark doorway framed by the walls
    t.endPanel("inside", -1, x1, -0.95, 0.95, 2.05, 4.1);
  });
  m.scope("cab floor", () => {
    t.box("black", 23.3, 25.7, 1.86, 1.98, -1.4, 1.4);
    // the injector and its pipes under the floor on either side
    for (const s of [-1, 1]) {
      t.cylX("works", 23.9, 24.6, s * 1.28, 1.7, 0.11, 6);
      bent(t, "pipe", onSideOf(s, [[24.6, 1.7, 1.28], [25.0, 1.6, 1.24], [25.2, 1.1, 1.2]]), 0.05);
    }
  });
  m.scope("drawbar", () => t.box("black", 24.8, LENGTH, 0.79, 1.01, -0.15, 0.15));
}

// --- running gear ---------------------------------------------------------------------------------

/** A box standing on something: its top and four sides. */
export function boxTop(t: Steam, x0: number, x1: number, y0: number, y1: number, s: number, z0: number, z1: number): void {
  const [a, b] = [t.X(x0), t.X(x1)];
  t.m.sweep("works", "x", [[s * z0, y0], [s * z1, y0], [s * z1, y1], [s * z0, y1]], a, [[s * z0, y0], [s * z1, y0], [s * z1, y1], [s * z0, y1]], b);
}

/** One side's cylinder and valve casting with its heads, the crosshead guide, the yoke and the link's bearing. */
function cylinderBlock(m: MeshBuilder, s: number, front: number): void {
  const t = new Steam({}, LENGTH / 2, m);
  const C = BIG_BOY_CYLINDER;
  const first = front < DRIVERS[0]! ? 0 : 4;
  const [a, b] = [front, front + C.x1 - C.x0];
  // the motion stands by the engine's own first driver, the cylinders by the drawing
  const g = (v: number) => DRIVERS[first]! + v;
  const h = C.half;
  // one block round the cylinder below and the piston valve above it
  const sec: Ring = ([[0.66, C.foot], [1.3, C.foot], [1.49, 0.73], [1.61, 0.93], [h, 1.2], [h, 1.6], [1.58, 1.85], [1.44, 2.01], [1.22, C.top], [0.66, C.top]] as Pt[]).map((p): [number, number] => [s * p[0], p[1]]);
  m.sweep("casting", "x", sec, t.X(a + 0.08), sec, t.X(b - 0.08));
  heads(t, "bolt", s, [1.24, 1.38, 1.52].flatMap((y): Pt[] => [[a + 0.16, y], [b - 0.16, y]]), h + 0.004);
  const [zc, zv] = [s * 1.18, s * 1.24];
  // the front heads: a flanged, bolted cover with its boss
  flange(t, "cover", 1, zc, C.y, [[0.15, a - 0.19], [0.33, a - 0.07], [0.35, a + 0.01]]);
  flange(t, "casting", 1, zc, C.y, [[0.45, a], [0.45, a + 0.09]], 12);
  endHeads(t, "bolt", 1, a - 0.006, around(12, 0.4, zc, C.y));
  flange(t, "cover", 1, zv, C.valve, [[0.085, a - 0.22], [0.2, a - 0.13], [0.21, a - 0.04]], 10);
  flange(t, "casting", 1, zv, C.valve, [[0.27, a - 0.04], [0.27, a + 0.09]], 12);
  endHeads(t, "bolt", 1, a - 0.046, around(8, 0.24, zv, C.valve));
  // the rear heads with the piston rod's gland
  flange(t, "cover", -1, s * 1.12, C.y, [[0.13, b + 0.12], [0.4, b], [0.4, b - 0.09]], 10);
  flange(t, "cover", -1, s * 1.12, C.valve, [[0.08, b + 0.08], [0.22, b - 0.09]], 8);
  // the relief valve and lubricator on top
  boxTop(t, a + 0.33, a + 0.63, C.top, C.top + 0.2, s, 1.18, 1.42);
  boxTop(t, a + 0.76, a + 1.22, C.top, C.top + 0.08, s, 0.9, 1.2);
  // the multiple-bearing guide over the crosshead, its bolts in a row
  t.sideBox("guide", s, g(-0.79), g(1.45), 1.37, 1.55, 0.95, 1.13);
  heads(t, "inside", s, [-0.55, -0.25, 0.05, 0.35, 0.65, 0.95, 1.25].map((v): Pt => [g(v), 1.46]), 1.134, 0.02);
  t.sideBox("works", s, g(-0.89), g(-0.55), 1.55, 1.68, 0.95, 1.13);
  // the frame the valve spindle's crosshead slides in
  boxTop(t, g(-0.85), g(0.05), 1.64, 1.94, s, 0.86, 1.045);
  if (first === 0) {
    // the front cylinders stand further ahead: a bearer carries the guide's end, the spindle runs in a tube
    t.sideBox("works", s, g(-0.86), g(-0.8), 1.0, 2.0, 0.6, 0.94);
    t.cylX("cover", b - 0.05, g(-0.84), s * 0.96, C.valve, 0.085, 8);
  }
  // the guide yoke across the frames, the valve gear's bearer behind it
  t.sideBox("works", s, g(1.45), g(1.53), 0.72, 2.1, 0.6, 0.93);
  t.sideBox("works", s, g(1.37), g(1.525), 1.38, 2.09, 0.63, 1.12);
  t.sideBox("works", s, g(1.53), g(3.0), 1.96, 2.12, 0.62, 1.06);
  m.slab("works", [[0.05, 1.5], [0.05, 2.04], [1.3, 2.04], [1.3, 1.88], [0.4, 1.5]].map((p): Vec3 => [t.X(g(LINK + p[0]!)), p[1]!, s * 1.07]), [0, 0, -s * 0.1]);
  for (const p of [[0.72, 1.93, 0.05], [0.36, 1.88, 0.07]]) face(m, "inside", ngon(6, p[2]!, 0, t.X(g(LINK + p[0]!)), p[1]!).map((q): Vec3 => [q[0], q[1], s * 1.074]), [0, 0, s]);
  boss(m, "steel", s, t.X(g(LINK + 0.18)), 1.68, 0.1, 1.05, 1.08, 8);
  // the reverse shaft's arm and the lifting link outside the radius rod
  boss(m, "steel", s, t.X(g(LINK + 0.48)), 2.14, 0.09, 1.0, 1.3, 6);
  bar(m, "guide", s, [t.X(g(LINK + 0.48)), 2.14], [t.X(g(LINK - 0.27)), 1.98], 0.07, 0.045, 1.24, 1.28, false, true);
  bar(m, "guide", s, [t.X(g(LINK - 0.27)), 2.02], [t.X(g(LINK - 0.27)), 1.7], 0.03, 0.03, 1.2, 1.235, false, true);
  // sand pipes to the wheels
  for (const v of DRIVERS.slice(first, first + 4)) {
    bent(t, "pipe", onSideOf(s, [[v - 0.93, 1.9, 0.86], [v - 0.95, 0.8, 0.78], [v - 0.78, 0.2, 0.75]]), 0.02, 3);
  }
}

/** The motion as 4014 has it: deep fluted rods, a big alligator crosshead hung from its guide, a tall slotted link. */
export function rodShape(m: MeshBuilder, s: number, name: RodName, at: ReadonlyArray<readonly [number, number]>, z0: number, z1: number): void {
  const P = (i: number): [number, number] => [at[i]![0], at[i]![1]];
  /** The dark flute milled into a rod's face. */
  const flute = (a: [number, number], b: [number, number], ends: number, half: number, z: number) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [ux, uy] = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
    const c = (k: number, w: number): Vec3 => [a[0] + ux * k - uy * w, a[1] + uy * k + ux * w, s * z];
    face(m, "flute", [c(ends, -half), c(L - ends, -half), c(L - ends, half), c(ends, half)], [0, 0, s]);
  };
  if (name === "coupling-rod") {
    for (let i = 0; i + 1 < at.length; i++) {
      bar(m, "rod", s, P(i), P(i + 1), 0.085, 0.085, z0, z1 - 0.01, false, true);
      flute(P(i), P(i + 1), 0.22, 0.045, z1 - 0.007);
    }
    for (let i = 0; i < at.length; i++) boss(m, "rod", s, at[i]![0], at[i]![1], 0.165, z0, z1 + 0.003, 8);
  } else if (name === "main-rod") {
    bar(m, "rod", s, P(0), P(1), 0.1, 0.13, z0, z1 - 0.006, false, true);
    flute(P(0), P(1), 0.28, 0.06, z1 - 0.003);
    boss(m, "rod", s, at[0]![0], at[0]![1], 0.14, z0, z1);
    boss(m, "rod", s, at[1]![0], at[1]![1], 0.205, z0, z1 + 0.003, 12);
  } else if (name === "crosshead") {
    // the body round the pin, spreading upward to the shoe under the guide
    const [cx, cy] = P(0);
    m.slab("guide", [[-0.19, -0.15], [0.19, -0.15], [0.23, 0.05], [0.36, 0.17], [0.36, 0.245], [-0.36, 0.245], [-0.36, 0.17], [-0.23, 0.05]].map((p): Vec3 => [cx + p[0]!, cy + p[1]!, s * 1.13]), [0, 0, -s * 0.11]);
    boss(m, "steel", s, cx, cy, 0.09, 1.12, 1.148, 8);
  } else if (name === "expansion-link") {
    // from above the die block to the foot, a dark slot down its middle
    const [T, F] = [P(0), P(1)];
    const [ux, uy] = [(F[0] - T[0]) / 0.5, (F[1] - T[1]) / 0.5];
    const q = (k: number): [number, number] => [T[0] + ux * k, T[1] + uy * k];
    bar(m, "guide", s, q(-0.36), q(0.32), 0.085, 0.085, z0, z1, true, true);
    bar(m, "guide", s, q(0.3), F, 0.075, 0.045, z0, z1, false, true);
    boss(m, "steel", s, F[0], F[1], 0.06, z0 - 0.004, z1 + 0.004, 8);
    const c = (k: number, w: number): Vec3 => [T[0] + ux * k - uy * w, T[1] + uy * k + ux * w, s * (z1 + 0.007)];
    face(m, "inside", [c(-0.36, -0.035), c(0.3, -0.035), c(0.3, 0.035), c(-0.36, 0.035)], [0, 0, s]);
  } else {
    const w = name === "radius-rod" ? 0.055 : name === "eccentric-rod" ? 0.05 : 0.036;
    bar(m, "rod", s, P(0), P(1), w, w * 0.85, z0, z1, false, true);
    for (const p of [P(0), P(1)]) boss(m, "rod", s, p[0], p[1], w * 1.3, z0 - 0.003, z1 + 0.004, 6);
  }
}

/** The lead truck's frame, inside its wheels, and the trailing truck's heavy casting outside them. */
function truckFrame(t: Steam, b: { x0: number; x1: number; y: number }): void {
  const m = t.m;
  if (b.x0 < 5) {
    for (const s of [-1, 1]) {
      t.sideBox("works", s, b.x0, b.x1, 0.42, 0.66, 0.5, 0.62);
      for (const x of LEAD) t.sideBox("works", s, x - 0.2, x + 0.2, 0.28, 0.86, 0.44, 0.63);
    }
    t.box("works", (LEAD[0] + LEAD[1]) / 2 - 0.3, (LEAD[0] + LEAD[1]) / 2 + 0.3, 0.6, 1.2, -0.45, 0.45);
    return;
  }
  const [a, c] = TRAIL;
  for (const s of [-1, 1]) {
    // the side casting: low at its front pivot, arched over either axle box, deep at its rear
    const outer: Pt[] = [[21.35, 1.2], [21.85, 1.24], [a - 0.42, 1.34], [a - 0.2, 1.46], [a + 0.2, 1.46], [(a + c) / 2, 1.34], [c - 0.2, 1.46], [c + 0.2, 1.46], [c + 0.5, 1.3], [25.0, 1.2]];
    const inner: Pt[] = [[21.35, 0.98], [21.85, 0.88], [a - 0.42, 0.62], [a - 0.24, 1.16], [a + 0.24, 1.16], [(a + c) / 2, 0.56], [c - 0.24, 1.16], [c + 0.24, 1.16], [c + 0.5, 0.6], [25.0, 0.8]];
    ribbon(t, "works", s, outer, inner, 0.94, 1.16);
    for (const x of [a, c]) {
      t.sideBox("works", s, x - 0.19, x + 0.19, 0.3, 0.92, 0.9, 1.2);
      boss(m, "cover", s, t.X(x), 0.56, 0.12, 1.19, 1.25, 10);
      // the coil spring over the box
      m.rod("band", [t.X(x), 0.9, s * 1.05], [t.X(x), 1.2, s * 1.05], 0.09, 8, false);
    }
    // the equalizer in relief between the boxes, the booster's pipe curling over
    ribbon(t, "cover", s, [[a + 0.26, 0.74], [(a + c) / 2, 0.92], [c - 0.26, 0.74]], [[a + 0.26, 0.6], [(a + c) / 2, 0.74], [c - 0.26, 0.6]], 1.15, 1.19);
    bent(t, "pipe", onSideOf(s, [[a - 0.8, 0.8, 1.2], [a - 0.65, 1.42, 1.22], [a - 0.3, 1.52, 1.22], [c + 0.27, 1.5, 1.22], [c + 0.62, 1.3, 1.22], [c + 0.67, 0.7, 1.2]]), 0.032);
  }
  t.box("works", 21.35, 21.6, 0.95, 1.2, -1.0, 1.0);
  t.box("works", 24.85, 25.0, 0.8, 1.2, -1.0, 1.0);
}

/** The engine. */
export function bigBoySpec(): LocoSpec {
  const C = BIG_BOY_CYLINDER;
  const engine = (name: string, first: number, x0: number, phase: number) => {
    const x1 = x0 + C.x1 - C.x0;
    const driver = DRIVERS[first - 2]!;
    return {
      coupled: [first, first + 1, first + 2, first + 3], main: first + 2, crank: CRANK, phase, valveGear: true, name,
      cylinder: { x0, x1, y: C.y, r: 0.42 }, gap: DRIVERS[first]! - MAIN_ROD - CRANK - x1,
      trunnion: { x: driver + LINK, y: 1.68, foot: 0.5 }, valve: { x: driver - 0.45, y: C.valve },
    };
  };
  return {
    title: "UP Big Boy",
    palette: BIG_BOY_PALETTE,
    heads: [0, LENGTH],
    beams: { front: false, rear: false },
    frame: { x0: 1.0, x1: 24.8, top: 2.0 },
    bogies: [{ x0: 1.75, x1: 4.68, y: 0.55, own: true }, { x0: 22.0, x1: 24.75, y: 0.7, own: true }],
    drawOnTruckFrame: truckFrame,
    gear: {
      wheels: [
        ...LEAD.map((x) => ({ x, d: ft(0, 36), spokes: 0 })),
        ...DRIVERS.map((x) => ({ x, d: ft(0, 68), spokes: 0 })),
        // the published 72 ft 5.5 in engine wheelbase
        ...TRAIL.map((x) => ({ x, d: ft(0, 42), spokes: 0 })),
      ],
      engines: [engine("front", 2, C.x0, 0.3), engine("rear", 6, REAR_CYLINDER, -0.5)],
      cylinderZ: 1.1, reference: 4, wheelMaterial: "wheel", outerFacesOnly: true, mainWeightSpan: 1.05,
      ownWheel: (m, s, w, X, ay, phi) => wheel(m, s, w.d, X, ay, phi),
      ownCylinders: true, ownGuides: true, ownSlideBars: true, rodShape,
      cylinderDressing: (m, s, c) => cylinderBlock(m, s, LENGTH / 2 - c.x1),
    },
    extras: (t) => {
      boiler(t);
      pilot(t);
      shield(t);
      crown(t);
      sides(t);
      cab(t);
    },
  };
}

/** The Big Boy's engine or tender, by the `unit` parameter's value. */
export function bigBoyUnit(unit: string): LocoSpec {
  return unit === "tender" ? bigBoyTenderSpec() : bigBoySpec();
}

/**
 * The distant model: the boiler, the three domes, the cab and the wheels by the kit's adapter from a plain spec;
 * the stack casing, the pumps' shield, the sloping pilot, the cylinder blocks and the headlight added.
 */
export function bigBoyLod(unit: string, budget: number): MeshBuilder {
  if (unit === "tender") return bigBoyTenderLod(budget);
  const full = bigBoySpec();
  const spec: LocoSpec = {
    ...full,
    gear: { ...full.gear, engines: [] },
    boiler: { x0: BIG_BOY_SMOKEBOX[0], x1: CAB[0] + 0.1, y: BY, r: 1.32, smokebox: BIG_BOY_SMOKEBOX[1] - BIG_BOY_SMOKEBOX[0] },
    domes: [...SAND.map((d) => ({ x: (d[0] + d[1]) / 2, top: TOP, r: 0.6, len: d[1] - d[0] - 0.2 })), { x: STEAM_DOME, top: TOP, r: 0.45 }],
    runningBoard: { profile: [[3.9, BOARD], [CAB[0], BOARD]], half: BOARD_HALF, valance: 0.06, valanceMat: "band" },
    cab: { x0: CAB[0], x1: CAB[1], half: CAB_HALF, roofY: 4.14, windows: [{ x0: 24.06, x1: 25.49, y0: 2.96, y1: 3.78 }] },
    prisms: [{ name: "firebox", x0: 17.8, x1: 22.9, half: [[1.42, 1.9], [1.38, 2.88]], mat: "sheet" }],
  };
  const X = (x: number) => LENGTH / 2 - x;
  const lod = steamLodSpec(spec);
  const side = (m: MeshBuilder, mt: string, pts: Pt[], half: number) => lodSideBox(m, mt, pts.map((p): [number, number] => [X(p[0]), p[1]]), -half, half);
  lod.parts.push({ draw: (m) => m.scope("stack casing", () => side(m, "smokebox", [[7.0, 4.55], [4.5, 4.55], [4.5, 4.92], [6.75, 4.92]], 0.5)) });
  lod.parts.push({ draw: (m) => m.scope("air pump shield", () => side(m, "casting", [[2.9, DECK], [1.05, DECK], [1.05, UPPER], [2.9, UPPER]], 1.05)) });
  lod.parts.push({ draw: (m) => m.scope("pilot", () => side(m, "casting", [[1.1, 0.12], [0.05, 0.12], [0.35, DECK], [1.1, DECK]], 1.1)) });
  for (const c of [BIG_BOY_CYLINDER.x0, REAR_CYLINDER]) lod.parts.push({ draw: (m) => m.scope("cylinders", () => side(m, "casting", [[c + 1.34, 0.66], [c, 0.66], [c, 2.06], [c + 1.34, 2.06]], 1.62)) });
  lod.parts.push({ optional: 30, draw: (m) => m.scope("headlight", () => lodPolygon(m, LOD_GLASS, [[X(1.04), 2.62, -0.2], [X(1.04), 2.62, 0.2], [X(1.04), 2.98, 0.2], [X(1.04), 2.98, -0.2]], [1, 0, 0])) });
  return fitLod(lod, budget);
}
