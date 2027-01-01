// The three cars of the OBB class 4020 behind their faces (atObb4020.ts, atObb4020Nose.ts): flat
// sides whose lower edge steps down round every door and runs level over the bogies, doors reaching
// down to that step, half-drop windows in bright rounded frames, the motor car's crew door with its
// long handrails and ladder, its roof with the resistors in open mesh cages, the louvred panels and
// the pantograph at the inner end, the trailers' low ventilators, and both kinds of bogie.
//
// Measured with the solved cameras of atObb4020Nose.ts (d behind the face's tip, heights over the
// rail): both doors 1.75 m between their jambs from 6.226 and 15.28 m, the lower edge 0.81 m, at the
// doors 0.563 m between slanted ends (5.74 - 6.06, 8.09 - 8.46 m), the windows 1.93 - 2.82 m with the
// sash bar at 2.40, the roof's cages 3.52 - 4.05 m at 1.24 - 0.98 m from the centre line.

import type { MeshBuilder } from "./meshBuilder.ts";
import { ngon } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import type { SliceBody } from "./sliceBody.ts";
import { sideLettering, sidePanel } from "./sliceBody.ts";
import type { SeriesLayout } from "./shinkansen.ts";
import { roundedOutline } from "./usTransit.ts";
import { openable, plugMove } from "./doors.ts";
import { singleArm } from "./czElectricKit.ts";
import { block, side } from "./vehicleParts.ts";
import { BAND, CROWN, disc, FOOT, GUTTER, JOIN, STRIPE, W } from "./atObb4020Nose.ts";

/** The end car's body from the face's tip to its inner end; the intermediate car's body. */
export const TIP_TO_END = 22.65;
export const MID_BODY = 22.3;
const at = (d: number): number => d - JOIN;

/** The floor: the lofted body ends here, the skirt below it is hung plates. */
export const FLOOR = 1.02;
const LIP = 1.04;
/** The passenger windows, the sash bar; the doors' sill (the floor), their leaves' foot and head, their glass. */
export const WIN: Pt = [1.93, 2.82];
const SASH = 2.4;
export const DOOR: Pt = [LIP, 3.0];
export const DOOR_GLASS: Pt = [1.93, 2.84];
const STEP = 0.563;
const DOOR_W = 1.754;

const DOORS_END = [6.226, 15.28];
/** Windows behind the first door, on both end cars. */
const SALOON: Pt[] = [[8.68, 9.8], [10.32, 11.44], [11.92, 13.04], [13.54, 14.66], [17.73, 18.85], [19.33, 20.45], [20.92, 22.04]];
const leaves = (d: number): Array<readonly [number, number, number]> => [[d, d + DOOR_W / 2, -1], [d + DOOR_W / 2, d + DOOR_W, 1]];
const endLayout = (first: readonly Pt[]): SeriesLayout => ({
  doors: DOORS_END.flatMap((d) => leaves(at(d))),
  windows: [...first, ...SALOON].map(([a, b]): Pt => [at(a), at(b)]),
});
/** The driving trailer 6020: two windows between its cab and the first door. */
export const DRIVING: SeriesLayout = endLayout([[2.826, 3.946], [4.45, 5.57]]);
/** The motor car 4020: one, behind the crew door. */
export const MOTOR: SeriesLayout = endLayout([[4.53, 5.65]]);
/** The intermediate trailer 7020: its doors as far from its ends as the end cars' second from theirs. */
const MID_DOORS = [TIP_TO_END - DOORS_END[1]! - DOOR_W, MID_BODY - (TIP_TO_END - DOORS_END[1]!)];
export const MIDDLE: SeriesLayout = (() => {
  const tail = SALOON.slice(4).map(([a, b]): Pt => [MID_BODY - TIP_TO_END + a, MID_BODY - TIP_TO_END + b]);
  const mid = [0, 1, 2, 3].map((i): Pt => [MID_BODY / 2 - 2.99 + i * 1.62, MID_BODY / 2 - 1.87 + i * 1.62]);
  const head = [2, 1, 0].map((i): Pt => [MID_BODY - tail[i]![1], MID_BODY - tail[i]![0]]);
  return { doors: MID_DOORS.flatMap((d) => leaves(d)), windows: [...head, ...mid, ...tail] };
})();

export interface CarPlace { end: boolean; length: number; trucks: readonly number[]; rearEndCar?: boolean }
export type At = (d: number) => number;
/** What a scheme paints: `red` the red and grey one. */
export interface CarScheme { red: boolean; numbers: { motor: string; driving: string; middle: string } }

/** The lofted body raised to the floor: its skirt is hung plates (`skirts`). */
export function raised(b: SliceBody): SliceBody {
  return { ...b, B: () => FLOOR, A: () => FLOOR + 0.01, Y: () => LIP, wl: () => W, wa: () => W };
}

const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
const fan = (p: readonly Pt[]): Pt[] => {
  const out: Pt[] = [];
  for (let i = 1; i + 1 < p.length; i++) out.push(p[0]!, p[i]!, p[i + 1]!);
  return out;
};
/** A flat field on side s, `proud` off the sides' plane (which the hung skirt shares). */
function flat(m: MeshBuilder, X: At, s: number, mat: string, p: readonly Pt[], proud: number): void {
  m.facets(mat, fan(p).map(([d, y]): Vec3 => [X(d), y, s * (W + proud)]), [0, 0, s]);
}
/** A hung plate 3 cm thick, its outside in the sides' plane. */
function hung(m: MeshBuilder, X: At, s: number, mat: string, p: readonly Pt[]): void {
  m.slab(mat, p.map(([d, y]): Vec3 => [X(d), y, s * W]), [0, 0, -s * 0.03]);
}

/** A round plan ring wound for a prism standing up. */
const round = (k: number, r: number, x: number, z: number): Pt[] => Array.from({ length: k }, (_, i): Pt => [x + r * Math.sin((2 * Math.PI * i) / k), z + r * Math.cos((2 * Math.PI * i) / k)]);

const doorsOf = (car: CarPlace): number[] => (car.end ? DOORS_END.map(at) : MID_DOORS);

/** The skirt below the floor: level at 0.81 m, down to 0.563 m round every door. */
function skirts(m: MeshBuilder, X: At, s: number, car: CarPlace, red: boolean): void {
  const main = red ? "grey" : "ivory", low = red ? "grey" : "blue";
  const jamb = 0.02, ds = doorsOf(car);
  let from = 0;
  for (const d of [...ds, car.length]) {
    const to = d === car.length ? d : d + jamb;
    hung(m, X, s, main, rect(from, to, FOOT, LIP));
    from = d + DOOR_W - jamb;
  }
  ds.forEach((d) => {
    const [a, b] = [d + jamb, d + DOOR_W - jamb];
    hung(m, X, s, low, [[d - 0.486, FOOT], [d - 0.166, STEP], [a, STEP], [a, FOOT]]);
    hung(m, X, s, low, [[b, FOOT], [b, STEP], [d + DOOR_W + 0.11, STEP], [d + DOOR_W + 0.48, FOOT]]);
    // the step well behind the leaves
    block(m, "under", Math.min(X(a - 0.03), X(b + 0.03)), Math.max(X(a - 0.03), X(b + 0.03)), STEP + 0.02, FLOOR + 0.03, ...side(s, 1.02, W - 0.035));
  });
}

/** The red scheme's edges lean the same way seen from either side: d at the gutter and at the foot, for side +1 and side -1. */
const RED_CAB: ReadonlyArray<Pt> = [[4.25, 5.59], [5.75, 4.53]];
/** The inner ends' edges, measured from the car's end. */
const RED_END: ReadonlyArray<Pt> = [[4.85, 4.0], [4.0, 4.85]];

function paint(m: MeshBuilder, X: At, s: number, car: CarPlace, red: boolean): void {
  const L = car.length, k = s > 0 ? 0 : 1, ds = doorsOf(car);
  // the paint laps over the joint with the face
  const LAP = car.end ? 0.01 : 0;
  if (red) {
    const rear = RED_END[k]!, front = RED_END[1 - k]!;
    const edge: Pt = car.end ? [at(RED_CAB[k]![0]), at(RED_CAB[k]![1])] : [front[0], front[1]];
    flat(m, X, s, "red", [[-LAP, FOOT + 0.001], [edge[1], FOOT + 0.001], [edge[0], GUTTER - 0.03], [-LAP, GUTTER - 0.03]], 0.003);
    flat(m, X, s, "red", [[L - rear[1], FOOT + 0.001], [L, FOOT + 0.001], [L, GUTTER - 0.03], [L - rear[0], GUTTER - 0.03]], 0.003);
  } else {
    let from = -LAP;
    for (const d of [...ds, L]) { flat(m, X, s, "blue", rect(from, d, STRIPE[0], STRIPE[1]), 0.003); from = d + DOOR_W; }
  }
  // the door's panel up to the gutter, its joints and the drip ledge over the head
  for (const d of ds) {
    if (red) flat(m, X, s, "doorWhite", rect(d, d + DOOR_W, DOOR[1], GUTTER - 0.03), 0.004);
    for (const j of [d - 0.006, d + DOOR_W - 0.006]) flat(m, X, s, "seam", rect(j, j + 0.012, DOOR[1], GUTTER - 0.03), 0.005);
    sidePanel(m, RAIL, X, s, red ? "doorWhite" : "blue", d + 0.02, d + DOOR_W - 0.02, 3.035, 3.055, 0.016, 0.02);
  }
}

/** A flat side for the kit's side panels, where the lofted body is not at hand. */
const RAIL: SliceBody = {
  length: 30, B: () => FLOOR, wl: () => W, A: () => FLOOR, wa: () => W, Y: () => 0, w: () => W, S: () => GUTTER + 0.2, C: () => CROWN,
  edges: () => [], lean: 1, arc: 2, stations: [0, 30],
};

/** The gutter along the roof's edge, the windows' sash bars and the small fittings of the sides. */
function fittings(m: MeshBuilder, X: At, s: number, car: CarPlace, scheme: CarScheme, motor: boolean): void {
  const { red } = scheme, L = car.length;
  const wins = (car.end ? (motor ? MOTOR : DRIVING) : MIDDLE).windows;
  const g0 = X(car.end ? at(0.9) : 0.004), g1 = X(L - 0.004);
  m.scope("gutter", () => block(m, "gutter", Math.min(g0, g1), Math.max(g0, g1), GUTTER - 0.025, GUTTER + 0.03, ...side(s, W - 0.03, W + 0.011)));
  m.scope("sashes", () => { for (const [a, b] of wins) flat(m, X, s, "sashBright", rect(a + 0.03, b - 0.03, SASH - 0.018, SASH + 0.018), 0.017); });
  m.scope("marks", () => {
    for (const d of doorsOf(car)) {
      // the ventilators' grids and the door lamp over the band, the pictograms beside the leaves
      flat(m, X, s, "grid", rect(d - 1.36, d - 1.08, 3.12, 3.25), 0.008);
      flat(m, X, s, "grid", rect(d + DOOR_W + 1.08, d + DOOR_W + 1.36, 3.12, 3.25), 0.008);
      sidePanel(m, RAIL, X, s, "doorLamp", d - 0.48, d - 0.38, 3.09, 3.25, 0.035, 0.05);
      for (const p of [d - 0.33, d + DOOR_W + 0.24]) flat(m, X, s, "pictogram", rect(p, p + 0.09, 2.0, 2.2), 0.006);
      for (const p of [d - 0.22, d + DOOR_W + 0.18]) sidePanel(m, RAIL, X, s, "seam", p, p + 0.03, 1.62, 1.74, 0.02, 0.025);
    }
  });
  const text = (t: string, d: number, y: number, h: number, mat: string) => sideLettering(m, RAIL, X, s, t, d, y, h, mat, 0.0055);
  m.scope("number", () => text(car.end ? (motor ? scheme.numbers.motor : scheme.numbers.driving) : scheme.numbers.middle, L - (red ? 1.6 : 1.9), red ? 0.93 : 0.995, 0.085, "sideNo"));
  if (!car.end) return;
  // the maker's plate behind the cab
  m.scope("maker's plate", () => {
    flat(m, X, s, "plateBlack", rect(at(2.12), at(2.9), 0.965, 1.095), 0.0065);
    text("SGP", at(2.51), 1.0, 0.06, "plateText");
  });
  m.scope("cab side", () => {
    // the cab window, high behind the face, and the mirror's flap ahead of it (on the face's own side)
    const pane = (mat: string, a: number, b: number, y0: number, y1: number, r: number, proud: number) => flat(m, X, s, mat, roundedOutline(a, b, y0, y1, r), proud);
    pane("rubber", at(1.3), at(1.82), 2.245, 2.96, 0.1, 0.006);
    pane("glass", at(1.335), at(1.785), 2.28, 2.925, 0.075, 0.01);
    const o = roundedOutline(at(0.86), at(1.16), 2.2, 2.87, 0.11), i = roundedOutline(at(0.872), at(1.148), 2.212, 2.858, 0.1);
    for (let k = 0; k < o.length; k++) { const j = (k + 1) % o.length; flat(m, X, s, "seam", [o[k]!, o[j]!, i[j]!, i[k]!], 0.004); }
  });
  if (motor) crewDoor(m, X, s, red);
}

/** The motor car's crew door: its joint, the narrow window, two long handrails and the ladder under it. */
function crewDoor(m: MeshBuilder, X: At, s: number, red: boolean): void {
  const [a, b] = [at(2.96), at(3.6)], t = 0.012, top = 2.93;
  m.scope("crew door", () => {
    for (const d of [a, b - t]) flat(m, X, s, "seam", rect(d, d + t, FOOT + 0.02, top), 0.0065);
    flat(m, X, s, "seam", rect(a + t, b - t, top - t, top), 0.0065);
    flat(m, X, s, "sashBright", roundedOutline(at(3.0), at(3.34), 2.12, 2.84, 0.06), 0.007);
    flat(m, X, s, "glass", roundedOutline(at(3.035), at(3.305), 2.155, 2.805, 0.04), 0.011);
    m.rod("handrail", [X(b - 0.12), 1.78, s * (W + 0.02)], [X(b - 0.12), 1.92, s * (W + 0.02)], 0.014, 5);
    for (const d of [at(2.85), at(3.68)]) {
      const z = s * (W + 0.03), x = X(d);
      m.rod("handrail", [x, 1.04, z], [x, 2.4, z], 0.016, 6);
      for (const y of [1.05, 2.39]) m.rod("handrail", [x, y, z], [x, y, s * (W - 0.01)], 0.014, 5);
    }
  });
  m.scope("ladder", () => {
    for (const d of [at(3.05), at(3.55)]) hung(m, X, s, red ? "red" : "blue", d < at(3.3) ? [[d - 0.2, FOOT], [d, 0.4], [d + 0.03, 0.4], [d + 0.03, FOOT]] : [[d, FOOT], [d, 0.4], [d + 0.03, 0.4], [d + 0.03, FOOT]]);
    for (const y of [0.42, 0.6]) block(m, "tread", Math.min(X(at(3.08)), X(at(3.55))), Math.max(X(at(3.08)), X(at(3.55))), y, y + 0.03, ...side(s, W - 0.2, W - 0.004));
  });
}

/** A door leaf reaching down over the skirt's step (the kit calls it for each leaf of a pair), moving with the kit's clips. */
export const drawDoor = (red: boolean) => (m: MeshBuilder, _b: SliceBody, X: At, s: number, d0: number, d1: number, i: number): boolean => {
  const slide = i % 2 ? 1 : -1, dx = X(d0 + slide * (d1 - d0)) - X(d0);
  // the meeting edge and the jamb
  const [meet, jamb] = slide > 0 ? [d0, d1] : [d1, d0];
  const bands: ReadonlyArray<readonly [number, number, string]> = red
    ? [[STEP + 0.012, DOOR[1] - 0.012, "doorWhite"]]
    : [[STEP + 0.012, FOOT, "blue"], [FOOT, STRIPE[0], "ivory"], [STRIPE[0], STRIPE[1], "blue"], [STRIPE[1], BAND[0], "ivory"], [BAND[0], DOOR[1] - 0.012, "blue"]];
  const lo = (w: number): number => Math.min(jamb, jamb - slide * w), hi = (w: number): number => Math.max(jamb, jamb - slide * w);
  m.scope("outline", () => {
    sidePanel(m, RAIL, X, s, "seam", lo(0.022), hi(0.022), LIP, DOOR[1], 0.004, 0.03);
    sidePanel(m, RAIL, X, s, "seam", Math.min(jamb - slide * 0.022, meet), Math.max(jamb - slide * 0.022, meet), DOOR[1] - 0.022, DOOR[1], 0.004, 0.03);
  });
  openable(m, (mm, o) =>
    mm.moved(plugMove(o, s, dx), () => {
      const [a, e] = [Math.min(jamb - slide * 0.014, meet), Math.max(jamb - slide * 0.014, meet)];
      mm.scope("leaf", () => {
        for (const [y0, y1, mat] of bands) sidePanel(mm, RAIL, X, s, mat, a, e, y0, y1, 0.009, 0.012);
        // the rubber down the meeting edge, the grip on it
        const [r0, r1] = [Math.min(meet + slide * 0.002, meet + slide * 0.017), Math.max(meet + slide * 0.002, meet + slide * 0.017)];
        sidePanel(mm, RAIL, X, s, "rubber", r0, r1, STEP + 0.02, DOOR[1] - 0.02, 0.0115, 0.006);
        const [g0, g1] = [Math.min(meet + slide * 0.03, meet + slide * 0.085), Math.max(meet + slide * 0.03, meet + slide * 0.085)];
        sidePanel(mm, RAIL, X, s, "grip", g0, g1, 1.63, 1.86, 0.035, 0.025);
      });
      mm.scope("glass", () => {
        const c = (meet + jamb) / 2 - slide * 0.06, w = 0.155;
        const ring = (g: number, up: number, mat: string) => mm.facets(mat, fan(roundedOutline(c - w - g, c + w + g, DOOR_GLASS[0] - g, DOOR_GLASS[1] + g, 0.05 + g)).map(([d, y]): Vec3 => [X(d), y, s * (W + up)]), [0, 0, s]);
        ring(0.022, 0.012, "rubber");
        ring(0, 0.0155, "glass");
      });
    }),
  );
  return true;
};

// ---------------------------------------------------------------------------
// roofs

/** The motor car's roof: sloping panels along both edges - open mesh cages over the resistors, louvres between them - the hoods, the bus bar. */
function motorRoof(m: MeshBuilder, X: At): void {
  const P = (d: number, y: number, z: number): Vec3 => [X(at(d)), y, z];
  /** A bar of the light frames. */
  const bar = (mat: string, a: Vec3, b: Vec3, r: number) => m.rod(mat, a, b, r, 4, r > 0.015);
  const LOW: Pt = [1.235, 3.525], HIGH: Pt = [0.985, 4.05], PEAK = 4.13;
  /** The point of a sloping side at t from its foot. */
  const on = (d: number, t: number, s: number): Vec3 => P(d, LOW[1] + (HIGH[1] - LOW[1]) * t, s * (LOW[0] + (HIGH[0] - LOW[0]) * t));
  const cage = (d0: number, d1: number, fields: number, rake: number): void => {
    const w = (d1 - d0) / fields;
    /** d of post i at t: the leading post leans back. */
    const post = (i: number, t: number): number => d0 + i * w + (i === 0 ? rake * t : i === fields ? -rake * 0.4 * t : 0);
    for (const s of [-1, 1]) {
      m.scope("frame", () => {
        for (let i = 0; i <= fields; i++) bar("cageFrame", on(post(i, 0), 0, s), on(post(i, 1), 1, s), 0.024);
        for (const t of [0, 1]) bar("cageFrame", on(post(0, t), t, s), on(post(fields, t), t, s), 0.026);
      });
      // the mesh: wires each way, the resistors visible between them
      m.scope("mesh", () => {
        for (const t of [0.13, 0.26, 0.39, 0.52, 0.65, 0.78, 0.9]) bar("mesh", on(post(0, t), t, s), on(post(fields, t), t, s), 0.009);
        for (let i = 0; i < fields; i++) for (let k = 1; k < 6; k++) {
          const d = (t: number): number => post(i, t) + ((post(i + 1, t) - post(i, t)) * k) / 6;
          bar("mesh", on(d(0), 0, s), on(d(1), 1, s), 0.009);
        }
      });
    }
    m.scope("top", () => {
      // light bows across, slightly peaked, a post under the first
      for (let i = 0; i <= fields; i++) for (const s of [-1, 1]) bar("cageFrame", on(post(i, 1), 1, s), P(post(i, 1), PEAK, 0), 0.02);
      bar("cageFrame", P(post(0, 1), PEAK, 0), P(post(fields, 1), PEAK, 0), 0.02);
      block(m, "cageFrame", Math.min(X(at(post(0, 1) - 0.05)), X(at(post(0, 1) + 0.05))), Math.max(X(at(post(0, 1) - 0.05)), X(at(post(0, 1) + 0.05))), CROWN - 0.03, PEAK, -0.05, 0.05);
    });
    m.scope("resistors", () => {
      // ribbed coils across the car on their insulators, dark
      const n = Math.round((d1 - d0 - 0.8) / 0.42);
      for (let i = 0; i < n; i++) {
        const d = d0 + 0.62 + (i * (d1 - d0 - 1.0)) / Math.max(1, n - 1);
        for (const s of [-1, 1]) m.rod("resistor", P(d, 3.92, s * 0.1), P(d, 3.92, s * 0.9), 0.085, 6);
      }
      for (const s of [-1, 1]) for (const z of [0.2, 0.8]) block(m, "resistorRack", Math.min(X(at(d0 + 0.45)), X(at(d1 - 0.3))), Math.max(X(at(d0 + 0.45)), X(at(d1 - 0.3))), 3.62, 3.84, ...side(s, z - 0.025, z + 0.025));
    });
  };
  m.scope("resistor cages", () => { cage(1.75, 5.45, 4, 0.36); cage(11.25, 14.55, 4, 0); });
  m.scope("louvres", () => {
    // solid sloping panels, their upper edge lower than the cages'
    for (const [d0, d1, n] of [[5.55, 11.15, 5], [14.65, 18.9, 4]] as const) for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
      const w = (d1 - d0) / n, [a, b] = [d0 + i * w + 0.03, d0 + (i + 1) * w - 0.03];
      const q = (d: number, t: number): Vec3 => P(d, 3.52 + 0.37 * t, s * (1.225 - 0.25 * t));
      m.slab("louvre", [q(a, 0), q(b, 0), q(b, 1), q(a, 1)], [0, -0.028, -s * 0.042]);
      // the pressed slats
      for (let k = 1; k < 5; k++) {
        const z0 = (k - 0.28) / 5, z1 = (k + 0.08) / 5, lift = (p: Vec3): Vec3 => [p[0], p[1] + 0.004, p[2] + s * 0.0055];
        const [e, f, g, h] = [lift(q(a + 0.07, z0)), lift(q(b - 0.07, z0)), lift(q(b - 0.07, z1)), lift(q(a + 0.07, z1))];
        m.facets("louvreGap", [e, f, g, e, g, h], [0, 0.5, s]);
      }
    }
  });
  m.scope("hoods", () => {
    for (const [d0, d1, y] of [[5.75, 7.75, 4.2], [8.3, 10.6, 4.2], [15.0, 16.7, 4.12], [17.1, 18.4, 4.0]] as const) {
      const ring = (g: number): Pt[] => { const [x0, x1] = [Math.min(X(at(d0 + g)), X(at(d1 - g))), Math.max(X(at(d0 + g)), X(at(d1 - g)))]; const w = 0.72 - g; return [[x0, -w], [x0, w], [x1, w], [x1, -w]]; };
      m.loft("hood", ring(0), CROWN - 0.09, ring(0), y - 0.13);
      m.loft("hood", ring(0), y - 0.13, ring(0.14), y);
    }
  });
  m.scope("bus bar", () => {
    // from the pantograph forward over its insulators
    bar("busBar", P(17.6, 4.12, 0.28), P(20.1, 4.12, 0.28), 0.018);
    for (const d of [18.75, 19.55]) m.prism("insulator", round(8, 0.055, X(at(d)), 0.28), CROWN - 0.06, 4.11);
  });
}

/** Where the pantograph's base stands (d behind the face's tip). */
export const PANTOGRAPH = 20.75;
export function pantograph(m: MeshBuilder, x: number, _roofY: number, up: boolean): void {
  singleArm(m, { xc: x, roofY: CROWN - 0.06, baseY: 4.0, h: 1, raised: up, armMat: "armRed", upperMat: "pantograph" });
}

/** The trailers' roofs: low ventilators over the saloons, on a driving trailer the horns behind the lamp. */
function trailerRoof(m: MeshBuilder, X: At, car: CarPlace): void {
  const spots = car.end ? [3.3, 7.85, 11.4, 14.95, 19.4].map(at) : [2.9, 6.5, 11.15, 15.8, 19.4];
  for (const d of spots) m.scope("ventilator", () => {
    const ring = (l: number, w: number): Pt[] => [[X(d) - l, -w], [X(d) - l, w], [X(d) + l, w], [X(d) + l, -w]];
    m.loft("roof", ring(0.42, 0.34), CROWN - 0.05, ring(0.42, 0.34), CROWN + 0.03);
    m.loft("roof", ring(0.42, 0.34), CROWN + 0.03, ring(0.3, 0.2), CROWN + 0.09);
  });
}

/** The horns on the roof behind the face's lamp, both end cars. */
function horns(m: MeshBuilder, X: At): void {
  for (const z of [-0.2, 0.2]) {
    m.rod("hornGrey", [X(at(1.56)), CROWN + 0.055, z], [X(at(1.3)), CROWN + 0.055, z], 0.028, 6);
    m.rod("hornGrey", [X(at(1.3)), CROWN + 0.055, z], [X(at(1.18)), CROWN + 0.06, z], 0.045, 6);
    block(m, "hornGrey", Math.min(X(at(1.4)), X(at(1.48))), Math.max(X(at(1.4)), X(at(1.48))), CROWN - 0.05, CROWN + 0.04, z - 0.03, z + 0.03);
  }
}

// ---------------------------------------------------------------------------
// underneath

/** The equipment cases between the bogies, hung under the floor inside the skirt. */
function underfloor(m: MeshBuilder, X: At, car: CarPlace, motor: boolean): void {
  const d0 = car.trucks[0]! + 2.5;
  const cases: ReadonlyArray<readonly [number, number, number, string]> = motor
    ? [[0.2, 1.7, 0.42, "caseDark"], [1.95, 3.4, 0.34, "caseGrey"], [3.55, 6.9, 0.3, "caseDark"], [7.1, 8.5, 0.38, "caseGrey"], [8.7, 10.8, 0.42, "caseDark"]]
    : [[0.3, 1.9, 0.44, "caseDark"], [2.5, 4.4, 0.38, "caseGrey"], [4.9, 6.1, 0.5, "caseDark"], [7.0, 8.3, 0.4, "caseGrey"], [8.8, 10.6, 0.46, "caseDark"]];
  m.scope("underfloor", () => {
    const b = (mat: string, a: number, e: number, y0: number, y1: number, z0: number, z1: number) => block(m, mat, Math.min(X(d0 + a), X(d0 + e)), Math.max(X(d0 + a), X(d0 + e)), y0, y1, z0, z1);
    for (const [a, e, y, mat] of cases) for (const s of [-1, 1]) {
      b(mat, a, e, y, FLOOR + 0.005, ...side(s, 0.35, 0.98));
      // lids and louvres on their faces
      b("under", a + 0.08, a + (e - a) * 0.46, y + 0.06, 0.78, ...side(s, 0.98, 0.995));
      b("under", a + (e - a) * 0.54, e - 0.08, y + 0.06, 0.78, ...side(s, 0.98, 0.995));
    }
    // the brake's air reservoirs and the pipes between the cases
    for (const s of [-1, 1]) {
      const p = ngon(8, 0.05, 0, 0.87, s * 1.02);
      m.sweep("steel", "x", p.map(([y, z]): Pt => [z, y]), Math.min(X(d0), X(d0 + 10.9)), p.map(([y, z]): Pt => [z, y]), Math.max(X(d0), X(d0 + 10.9)));
    }
  });
}

interface Gear { half: number; r: number; motor: boolean }
/** The motor car's bogie: 2.5 m, 950 mm wheels; the trailers': 2.3 m, 850 mm. */
export const MOTOR_GEAR: Gear = { half: 1.25, r: 0.475, motor: true };
export const TRAILER_GEAR: Gear = { half: 1.15, r: 0.425, motor: false };

/** A bogie: a welded frame outside the wheels dipping between its axles, coil springs over the boxes, an air spring and dampers at the middle. */
export const drawBogie = (g: Gear) => (m: MeshBuilder, xc: number): void => {
  const N = 14, { half, r } = g, ay = r * Math.cos(Math.PI / N);
  for (const dx of [-half, half]) m.scope("wheelset", () => {
    const x = xc + dx, axle = ngon(6, 0.08, 0, x, ay);
    m.sweep("steel", "z", axle, -0.98, axle, 0.98);
    for (const s of [-1, 1]) {
      disc(m, "tread", N, r, x, ay, side(s, 0.665, 0.8));
      disc(m, "brakeDisc", 10, r * 0.78, x, ay, side(s, 0.8, 0.82));
    }
  });
  const b = (mat: string, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => block(m, mat, xc + Math.min(x0, x1), xc + Math.max(x0, x1), y0, y1, z0, z1);
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const [z0, z1] = side(s, 0.9, 1.08), h = half, top = 0.86;
      const beam = (q: readonly Pt[]): void => { const p = q.map(([x, y]): Pt => [xc + x, y]); m.sweep("bogieFrame", "z", p, z0, p, z1); };
      // the side beam: level over the boxes, necked down to the middle
      beam([[-0.62, 0.42], [0.62, 0.42], [0.62, 0.62], [-0.62, 0.62]]);
      for (const k of [-1, 1]) {
        const q: Pt[] = [[k * 0.62, 0.42], [k * (h - 0.32), 0.7], [k * (h - 0.32), top], [k * 0.62, 0.62]];
        beam(k > 0 ? q : [q[3]!, q[2]!, q[1]!, q[0]!]);
        b("bogieFrame", k * (h - 0.32), k * (h + 0.36), 0.72, top, z0, z1);
        m.scope("axle box", () => {
          const x = xc + k * h;
          disc(m, "bogieFrame", 8, 0.17, x, ay, side(s, 0.87, 1.13));
          disc(m, "boxLid", 8, 0.11, x, ay, side(s, 1.13, 1.16));
          for (const o of [-0.23, 0.23]) {
            m.rod("spring", [x + o, ay - 0.06, s * 0.99], [x + o, 0.73, s * 0.99], 0.085, 6, false);
            b("bogieFrame", k * h + o - 0.1, k * h + o + 0.1, ay - 0.1, ay - 0.05, ...side(s, 0.9, 1.08));
          }
          // the damper beside the box, the guard's bracket at the wheel
          m.rod("damper", [x + k * 0.32, ay - 0.02, s * 1.12], [x + k * 0.32, 0.82, s * 1.12], 0.034, 6);
          b("bogieFrame", k * (h + 0.32), k * (h + 0.4), 0.2, 0.74, ...side(s, 0.68, 0.76));
          b("brakeDisc", k * (h - r - 0.14), k * (h - r - 0.03), ay - 0.16, ay + 0.14, ...side(s, 0.67, 0.8));
        });
      }
      m.scope("suspension", () => {
        b("bogieFrame", -0.27, 0.27, 0.575, 0.625, ...side(s, 0.71, 1.25));
        m.prism("rubberSpring", round(10, 0.24, xc, s * 0.98), 0.62, FLOOR - 0.12);
        b("bogieFrame", -0.34, 0.34, FLOOR - 0.12, FLOOR + 0.005, ...side(s, 0.72, 1.2));
        // the long yaw damper and the upright one
        m.rod("damper", [xc - 0.62, 0.66, s * 1.17], [xc + 0.3, 0.72, s * 1.17], 0.042, 6);
        m.rod("steel", [xc + 0.3, 0.72, s * 1.17], [xc + 0.74, 0.75, s * 1.17], 0.022, 5);
        m.rod("damper", [xc + 0.42, 0.42, s * 1.14], [xc + 0.42, 0.94, s * 1.14], 0.036, 6);
      });
    }
    b("bogieFrame", -0.36, 0.36, 0.34, 0.6, -0.9, 0.9);
    for (const k of [-1, 1]) {
      b("bogieFrame", k * (half + 0.24), k * (half + 0.36), 0.74, 0.84, -0.9, 0.9);
      if (g.motor) {
        const c = ngon(8, 0.27, Math.PI / 8, xc + k * (half - 0.55), 0.5);
        m.sweep("motorCase", "z", c, -0.42, c, 0.3);
        b("bogieFrame", k * (half - 0.7), k * (half + 0.2), 0.22, 0.7, 0.34, 0.56);
      } else {
        // the disc brakes on the axle
        for (const z of [-0.3, 0.3]) disc(m, "brakeDisc", 12, 0.3, xc + k * half, ay, [z - 0.05, z + 0.05]);
      }
    }
  });
};

/** All a car carries over the kit's body. */
export const drawFittings = (scheme: CarScheme, motor: boolean) => (m: MeshBuilder, _b: SliceBody, X: At, car: CarPlace): void => {
  for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => {
    m.scope("skirt", () => skirts(m, X, s, car, scheme.red));
    m.scope("paint", () => paint(m, X, s, car, scheme.red));
    fittings(m, X, s, car, scheme, motor && car.end);
  });
  m.scope("roof equipment", () => {
    if (motor && car.end) motorRoof(m, X);
    else trailerRoof(m, X, car);
    if (car.end) horns(m, X);
  });
  underfloor(m, X, car, motor && car.end);
  // the hung skirts' cross walls at the inner ends
  m.scope("end walls", () => { for (const d of car.end ? [car.length - 0.02] : [0.02, car.length - 0.02]) block(m, "under", X(d) - 0.012, X(d) + 0.012, FOOT + 0.005, FLOOR + 0.005, -W + 0.035, W - 0.035); });
};

