// The NS Plan V's two cars behind the cab face (nlPlanVFace.ts): the ABk (first and second class, the
// single-arm pantograph over its inner end), the Bk (second class) and the museum unit's BDk (a luggage
// door behind the cab). Doors, windows and running gear are measured on the photographs in
// assets/ns-plan-v/SOURCES.md, d behind the face's tip. Side +1 is the car's right, -1 its left, both of
// a car facing forward; the rear car is one turned round.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import { coil, extrude } from "./dieselParts.ts";
import { crownPane, halfSlice, sideAt, sideDecal, sidePanel, type SliceBody } from "./sliceBody.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";
import { CROWN, FOOT, HALF_W, JOIN, PLINTH } from "./nlPlanVFace.ts";
import { emblem } from "./nlSngFace.ts";

type At = (d: number) => number;
/** The cars: the ABk leads, a Bk or the museum unit's BDk follows. */
export type PlanVCar = "ABk" | "Bk" | "BDk";

/** The windows' frames: sill and head; the narrow toilet window's. */
export const WINDOW_Y = [2.075, 3.02] as const;
export const NARROW_Y = [2.09, 2.92] as const;
const CAB_PAIR: Pt[] = [[3.0, 4.28], [4.74, 6.0]];
/** The five windows and the narrow one between the doors of the second class car, the three behind the rear door of both. */
const SECOND: Pt[] = [[8.54, 9.765], [10.25, 11.47], [11.92, 13.16], [13.62, 14.835], [15.31, 16.53]];
const REAR: Pt[] = [[20.47, 21.69], [22.16, 23.38], [23.82, 25.04]];
export const CAR_WINDOWS: Record<PlanVCar, Pt[]> = {
  ABk: [CAB_PAIR[0]!, [5.0, 6.25], [9.46, 10.69], [11.45, 12.69], [14.87, 16.09], [16.58, 17.82], ...REAR],
  Bk: [...CAB_PAIR, ...SECOND, ...REAR],
  BDk: [...SECOND, ...REAR],
};
/** The narrow window by the rear door of the Bk and BDk; the ABk's frosted one is on its left side alone. */
export const NARROW: Pt = [17.17, 17.68];
export const FROSTED: Pt = [13.83, 14.31];
export const CAR_DOORS: Record<PlanVCar, Pt[]> = {
  ABk: [[7.45, 8.6], [18.65, 19.8]], Bk: [[6.67, 7.83], [18.65, 19.8]], BDk: [[6.67, 7.83], [18.65, 19.8]],
};
export const DOOR_Y = [FOOT + 0.02, 3.13] as const;
/** The crew's door right behind the face. */
const CAB_DOOR: Pt = [2.215, 2.74];
/**
 * The three slanted stripes by side, [front foot, back foot, front head, back head]: 1.45 m wide, 1.82 m
 * apart, their heads 1.0 m toward the viewer's right - on the right side near the first door, on the left
 * near the rear one.
 */
export const STRIPE_Y = [1.085, 3.37] as const;
export const STRIPES: Record<1 | -1, ReadonlyArray<readonly [number, number, number, number]>> = {
  1: [0, 1, 2].map((i) => [9.54 + i * 1.82, 10.99 + i * 1.82, 8.49 + i * 1.82, 9.95 + i * 1.82] as const),
  [-1]: [0, 1, 2].map((i) => [12.19 + i * 1.82, 13.64 + i * 1.82, 13.2 + i * 1.82, 14.61 + i * 1.82] as const),
};

const fan = (poly: readonly Pt[]): Pt[] => { const out: Pt[] = []; for (let i = 1; i + 1 < poly.length; i++) out.push(poly[0]!, poly[i]!, poly[i + 1]!); return out; };
const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
function round(d0: number, d1: number, y0: number, y1: number, r: number, k = 3): Pt[] {
  const out: Pt[] = [];
  for (const [cx, cy, a0] of [[d1 - r, y1 - r, 0], [d0 + r, y1 - r, 90], [d0 + r, y0 + r, 180], [d1 - r, y0 + r, 270]] as const)
    for (let j = 0; j <= k; j++) { const a = ((a0 + (90 * j) / k) * Math.PI) / 180; out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  return out;
}

// ---------------------------------------------------------------------------
// the sides

/** One side of a car: the stripes, the opening lights, the cab's (and luggage) door, the emblem, figures and steps. */
export function sideFittings(m: MeshBuilder, b: SliceBody, X: At, s: 1 | -1, car: PlanVCar, museum: boolean): void {
  const L: At = (d) => d - JOIN;
  const put = (mat: string, poly: readonly Pt[], proud: number): void => sideDecal(m, b, X, s, mat, fan(poly.map(([d, y]): Pt => [L(d), y])), proud);
  const panel = (mat: string, d0: number, d1: number, y0: number, y1: number, proud: number, depth: number): void => sidePanel(m, b, X, s, mat, L(d0), L(d1), y0, y1, proud, depth);
  const dir = Math.sign(X(0) - X(1));
  const text = (t: string, mat: string, d: number, y: number, h: number, w: number, stroke: number): void =>
    sideDecal(m, b, X, s, mat, strokeText(t, -strokeWidth(t, w, w * 0.3) / 2, y, h, w, w * 0.3, false, stroke).map(([u, v]): Pt => [L(d) - dir * s * u, v]), 0.007);

  m.scope("stripes", () => { for (const [a, e, c, f] of STRIPES[s]) put("stripe", [[a, STRIPE_Y[0]], [e, STRIPE_Y[0]], [f, STRIPE_Y[1]], [c, STRIPE_Y[1]]], 0.004); });
  if (car === "ABk") m.scope("class dashes", () => {
    // the first class's row of small blue fields under the gutter: to the stripes on the left, to the first door on the right
    const n = s < 0 ? 37 : 15;
    for (let i = 0; i < n; i++) put("stripe", rect(3.12 + i * 0.275, 3.305 + i * 0.275, 3.285, 3.352), 0.004);
  });
  m.scope("opening lights", () => {
    // the hopper light in the upper third, on the half toward the viewer's right
    for (const [a, e] of CAR_WINDOWS[car]) {
      const q = 0.05, mid = (a + e) / 2 + 0.03 * s, [u, v] = s < 0 ? [mid, e - q] : [a + q, mid], y = [2.7, WINDOW_Y[1] - 0.05] as const, w = 0.032;
      put("lightFrame", rect(a + q, e - q, y[0] - w, y[0]), 0.014);
      put("lightFrame", rect(u, v, y[1] - w, y[1]), 0.014);
      for (const d of [u, v - w]) put("lightFrame", rect(d, d + w, y[0], y[1] - w), 0.014);
    }
  });
  if (car === "ABk" && s < 0) m.scope("frosted window", () => {
    put("rubber", round(FROSTED[0], FROSTED[1], NARROW_Y[0], NARROW_Y[1], 0.13), 0.0075);
    put("frosted", round(FROSTED[0] + 0.05, FROSTED[1] - 0.05, NARROW_Y[0] + 0.05, NARROW_Y[1] - 0.05, 0.09), 0.012);
  });
  m.scope("crew door", () => {
    const [a, e] = CAB_DOOR;
    for (const q of [rect(a - 0.012, a, FOOT + 0.01, 3.0), rect(e, e + 0.012, FOOT + 0.01, 3.0), rect(a + 0.11, e - 0.11, 3.11, 3.122), rect(a, e, 1.27, 1.282)]) put("seam", q, 0.005);
    // its head's round corners
    const [c0, c1] = [0.033, 0.077];
    put("seam", [[a - 0.012, 3.0], [a, 3.0], [a + c0, 3.0 + c1], [a + c0 - 0.009, 3.0 + c1 + 0.009]], 0.005);
    put("seam", [[a + c0, 3.0 + c1], [a + 0.11, 3.11], [a + 0.11, 3.122], [a + c0 - 0.009, 3.0 + c1 + 0.009]], 0.005);
    put("seam", [[e, 3.0], [e + 0.012, 3.0], [e - c0 + 0.009, 3.0 + c1 + 0.009], [e - c0, 3.0 + c1]], 0.005);
    put("seam", [[e - 0.11, 3.11], [e - c0, 3.0 + c1], [e - c0 + 0.009, 3.0 + c1 + 0.009], [e - 0.11, 3.122]], 0.005);
    put("rubber", round(2.325, 2.63, 2.39, 2.965, 0.13), 0.007);
    put("glass", round(2.36, 2.595, 2.425, 2.93, 0.1), 0.012);
    // the sunk step under the leaf (the museum unit's painted over), the rain strip over it, the lock
    if (!museum) panel("grey", a + 0.03, e - 0.02, FOOT + 0.02, 1.26, 0.006, 0.03);
    panel("seam", a - 0.03, e + 0.05, 3.165, 3.185, 0.028, 0.03);
    put("grille", rect(a + 0.04, a + 0.1, 2.2, 2.225), 0.009);
    for (const [d, y0, y1] of [[2.125, 1.33, 2.5], [2.83, 1.33, 2.5]] as const) {
      const z = (y: number): number => sideAt(b, 0, y, s).z + s * 0.055, x = X(L(d));
      m.rod("rail", [x, y0, z(y0)], [x, y1, z(y1)], 0.016, 6);
      for (const y of [y0 + 0.02, y1 - 0.02]) m.rod("rail", [x, y, z(y)], [x, y, z(y) - s * 0.075], 0.016, 5);
    }
  });
  m.scope("ladder", () => {
    const [x0, x1] = [Math.min(X(L(2.27)), X(L(2.72))), Math.max(X(L(2.27)), X(L(2.72)))];
    for (const x of [x0, x1 - 0.045]) block(m, "underLight", x, x + 0.045, 0.45, PLINTH - 0.002, ...side(s, 1.3, 1.36));
    for (const y of [0.45, 0.7]) block(m, "underLight", x0 + 0.045, x1 - 0.045, y, y + 0.035, ...side(s, 1.2, 1.4));
  });
  if (car === "BDk") m.scope("luggage door", () => {
    // the museum unit's two yellow leaves, a narrow window in each, over a dark step
    const [a, e] = [3.83, 5.21], c = (a + e) / 2;
    for (const q of [rect(a - 0.014, a, FOOT + 0.01, 3.12), rect(e, e + 0.014, FOOT + 0.01, 3.12), rect(a - 0.014, e + 0.014, 3.12, 3.134), rect(c - 0.008, c + 0.008, 1.26, 3.12)]) put("seam", q, 0.005);
    for (const d of [c - 0.36, c + 0.36]) { put("rubber", round(d - 0.165, d + 0.165, 2.08, 2.99, 0.14), 0.007); put("glass", round(d - 0.125, d + 0.125, 2.12, 2.95, 0.105), 0.012); }
    panel("grey", a, e, FOOT + 0.02, 1.25, 0.006, 0.03);
    panel("seam", a - 0.06, e + 0.06, 3.17, 3.19, 0.028, 0.03);
  });
  m.scope("emblem", () => {
    const at = car === "ABk" ? [3.67, 22.77] : car === "Bk" ? [3.67] : [s > 0 ? 17.35 : 22.77];
    for (const d of at) sideDecal(m, b, X, s, "logo", emblem(1.0).map(([u, v]): Pt => [L(d) - dir * s * u, v * 0.89 + 1.555]), 0.006);
  });
  m.scope("figures", () => {
    const first = [4.64, 6.87, 9.03, 11.07], second = [10.01, 16.85, 21.93];
    if (car === "ABk") for (const d of s < 0 ? first : [first[0]!, first[3]!]) text("1", "logo", d, 2.69, 0.29, 0.12, 0.05);
    else if (car === "Bk") for (const d of [4.51, ...second]) text("2", "logo", d, 2.69, 0.29, 0.17, 0.045);
    // a small sign under each of the first figures
    if (car !== "BDk") put("signGrey", rect(car === "ABk" ? 4.6 : 4.47, car === "ABk" ? 4.68 : 4.55, 2.5, 2.6), 0.006);
  });
  if (car !== "ABk") m.scope("destination panel", () => {
    const [a, e, y0, y1] = car === "Bk" ? [20.6, 21.42, 3.105, 3.29] : [17.2, 17.98, 3.0, 3.18];
    put("rubber", rect(a, e, y0, y1), 0.0065); put("signWhite", rect(a + 0.03, e - 0.03, y0 + 0.03, y1 - 0.03), 0.009);
  });
  m.scope("door steps", () => {
    for (const [a, e] of CAR_DOORS[car]) {
      const x = (d: number): number => X(L(d)), z = s * (HALF_W - 0.004);
      // the plinth drops round the door, its ends sloped; the two treads under it on their hangers
      const q: Pt[] = [[a - 0.42, PLINTH], [a - 0.06, 0.8], [e + 0.06, 0.8], [e + 0.42, PLINTH]];
      m.slab("skirtG", q.map(([d, y]): [number, number, number] => [x(d), y, z]), [0, 0, -s * 0.05]);
      const [x0, x1] = [Math.min(x(a), x(e)), Math.max(x(a), x(e))];
      block(m, "underLight", x0, x1, 0.81, 0.84, ...side(s, HALF_W - 0.003, HALF_W + 0.05));
      block(m, "underLight", x0 - 0.05, x1 + 0.05, 0.56, 0.595, ...side(s, 1.24, HALF_W + 0.03));
      for (const t of [x0 + 0.04, x1 - 0.09]) block(m, "underLight", t, t + 0.05, 0.595, PLINTH - 0.002, ...side(s, 1.3, 1.345));
    }
  });
}

// ---------------------------------------------------------------------------
// the roof

export function roof(m: MeshBuilder, b: SliceBody, X: At): void {
  const L: At = (d) => d - JOIN;
  m.scope("louvres", () => {
    // two louvred panels on each roof edge over the first door, two over the rear one
    for (const s of [1, -1]) for (const [d0, d1] of [[6.05, 6.7], [6.95, 8.22], [19.16, 20.08], [21.06, 22.2]] as const) {
      // a dark rim, the slats lying along the car
      crownPane(m, b, X, s, "grille", [L(d0), L(d1)], [1.17, 1.395], 0.01);
      for (let i = 0; i < 5; i++) crownPane(m, b, X, s, "louvreFrame", [L(d0 + 0.045), L(d1 - 0.045)], [1.186 + i * 0.041, 1.212 + i * 0.041], 0.02);
    }
  });
  m.scope("roof joints", () => {
    for (const s of [1, -1]) {
      for (const d of [2.9, 10.4, 18.0]) crownPane(m, b, X, s, "seam", [L(d), L(d + 0.02)], [0, 1.4], 0.006);
      // the gutter along the edge
      sidePanel(m, b, X, s, "roofG", L(2.95), L(25.45), 3.405, 3.432, 0.02, 0.03);
    }
  });
  m.scope("gangway shroud", () => {
    // the dark bellows' frame round the whole end wall: a black gap between the cars
    const e = Math.sign(X(0) - X(1)), x = X(b.length), h = halfSlice(b, b.length), ring: Pt[] = [...h.slice(1), ...h.slice(1, -1).reverse().map(([z, y]): Pt => [-z, y])];
    m.slab("shroud", ring.map(([z, y]): Vec3 => [x - e * 0.03, y + (y > 2 ? 0.004 : -0.004), z * 1.004]), [e * 0.05, 0, 0]);
  });
  m.scope("aerial", () => {
    const x = X(L(3.45));
    m.prism("grille", ngon(8, 0.05, 0, x, 0), CROWN - 0.08, CROWN + 0.03);
    m.rod("grille", [x, CROWN + 0.03, 0], [x, CROWN + 0.16, 0], 0.014, 5);
  });
}

/** The gear round the ABk's pantograph at x: its long base rails and insulators toward the cab, the switch box and the lead-in behind it. */
export function pantographFittings(m: MeshBuilder, x: number, C: number): void {
  m.scope("base rails", () => {
    for (const s of [1, -1]) {
      block(m, "pantograph", x - 0.6, x + 2.35, C + 0.235, C + 0.285, ...side(s, 0.5, 0.55));
      for (const k of [1.15, 2.2]) m.prism("insulator", ngon(8, 0.06, 0, x + k, s * 0.525), C - 0.05, C + 0.235);
    }
    for (const k of [1.12, 2.25]) block(m, "pantograph", x + k, x + k + 0.06, C + 0.23, C + 0.28, -0.5, 0.5);
    block(m, "equipDark", x + 1.45, x + 2.0, C - 0.07, C + 0.21, -0.28, 0.28);
  });
  m.scope("switch box", () => {
    block(m, "equipDark", x - 1.95, x - 1.4, C - 0.08, C + 0.26, -0.35, 0.35);
    for (const s of [1, -1]) m.rod("insulator", [x - 1.55, C + 0.26, s * 0.2], [x - 1.55, C + 0.36, s * 0.2], 0.05, 6);
    m.rod("pantograph", [x - 1.55, C + 0.35, 0.2], [x - 0.6, C + 0.28, 0.5], 0.018, 5);
    block(m, "louvreFrame", x - 2.75, x - 2.1, C - 0.08, C + 0.08, -0.55, 0.55);
  });
}

// ---------------------------------------------------------------------------
// under the floor

/** The equipment between the bogies: resistor and air boxes with sloped ends on a continuous dark frame. */
export function underfloor(m: MeshBuilder, X: At): void {
  const L: At = (d) => X(d - JOIN);
  const box = (mat: string, d0: number, d1: number, y0: number, hw: number, k0 = 0, k1 = 0, top = PLINTH + 0.005): void => {
    const q: Ring = [[L(d0), top], [L(d1), top], [L(d1 - k1), y0], [L(d0 + k0), y0]];
    let a = 0; for (let i = 0; i < 4; i++) { const p = q[i]!, r = q[(i + 1) % 4]!; a += p[0] * r[1] - r[0] * p[1]; }
    extrude(m, mat, "z", a > 0 ? q : [q[3]!, q[2]!, q[1]!, q[0]!], [-hw, hw]);
  };
  m.scope("frame", () => {
    box("under", 6.75, 18.6, 0.66, 0.92, 0, 0, PLINTH + 0.02);
    // the sole bars behind the plinth, over the bogies too
    for (const s of [1, -1]) { const [a, e] = [Math.min(L(2.3), L(25.4)), Math.max(L(2.3), L(25.4))]; block(m, "under", a, e, 0.86, PLINTH + 0.03, ...side(s, 1.22, 1.4)); }
  });
  m.scope("boxes", () => {
    box("equipBrown", 8.75, 9.35, 0.52, 1.24);
    box("equipBrown", 9.75, 10.95, 0.31, 1.27, 0.0, 0.12);
    box("equipBrown", 11.1, 12.4, 0.29, 1.3, 0.05, 0.05);
    box("equipBrown", 12.6, 14.35, 0.36, 1.27, 0.75, 0);
    box("equipBrown", 14.5, 15.15, 0.42, 1.2);
    box("underLight", 15.3, 16.5, 0.34, 1.28, 0, 0.25);
  });
  m.scope("box doors", () => {
    const at = (mat: string, s: number, z: number, d0: number, d1: number, y0: number, y1: number): void => block(m, mat, Math.min(L(d0), L(d1)), Math.max(L(d0), L(d1)), y0, y1, ...side(s, z - 0.01, z + 0.014));
    for (const s of [1, -1]) {
      for (const [d0, d1] of [[11.24, 11.68], [11.78, 12.24]] as const) { at("equipDark", s, 1.3, d0, d1, 0.36, 0.84); for (let i = 0; i < 4; i++) at("equipBrown", s, 1.309, d0 + 0.05, d1 - 0.05, 0.43 + i * 0.1, 0.48 + i * 0.1); }
      for (const [d0, d1] of [[9.82, 10.3], [10.36, 10.8]] as const) at("equipDark", s, 1.27, d0, d1, 0.4, 0.84);
      at("equipDark", s, 1.27, 13.5, 14.26, 0.44, 0.84); at("under", s, 1.28, 15.42, 16.18, 0.42, 0.82);
    }
  });
}

// ---------------------------------------------------------------------------
// the bogies: 2.75 m between the axles, 1.0 m wheels, a coil outside each axle on the frame's arched beam

export const WHEELBASE = 2.75;
export const WHEEL_R = 0.5;
/** Bogie centres behind the tip. */
export const BOGIES = [4.2, 23.3] as const;
const HALF = WHEELBASE / 2;

function wheelset(m: MeshBuilder, x: number): void {
  m.scope("wheelset", () => {
    const axle = ngon(8, 0.085, 0, x, WHEEL_R);
    m.sweep("steel", "z", axle, -0.95, axle, 0.95);
    for (const s of [-1, 1]) {
      extrude(m, "steel", "z", ngon(18, WHEEL_R, Math.PI / 18, x, WHEEL_R), side(s, 0.665, 0.8));
      extrude(m, "wheel", "z", ngon(12, WHEEL_R * 0.84, 0, x, WHEEL_R), side(s, 0.8, 0.818));
      extrude(m, "bogie", "z", ngon(10, 0.2, 0, x, WHEEL_R), side(s, 0.818, 0.88));
    }
  });
}

/** A car's middle in the model: a lone car's, a train's two cars'. */
const CAR_MIDDLES = [0, 26.05 / 2, -26.05 / 2];
/** The front bogie ahead of its car's middle (the tip 0.3 m inside the coupling plane). */
const FRONT = 26.05 / 2 - 0.3 - BOGIES[0];
/** `xc` the bogie's centre in the model; the coils stand on each axle's side toward its own end of the car. */
export function planVBogie(m: MeshBuilder, xc: number): void {
  const e = CAR_MIDDLES.some((c) => Math.abs(xc - c - FRONT) < 0.01) ? 1 : -1;
  for (const k of [-1, 1]) wheelset(m, xc + k * HALF);
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const poly = (mat: string, pts: readonly Pt[], z0: number, z1: number): void => {
        const q = pts.map(([u, y]): [number, number] => [xc + e * u, y]);
        extrude(m, mat, "z", e > 0 ? q : [...q].reverse(), side(s, z0, z1));
      };
      // the deep beam over the boxes, bent down to the coils at its outer ends
      poly("bogie", [[-1.95, 0.72], [1.7, 0.72], [1.7, 0.88], [-1.95, 0.88]], 0.96, 1.18);
      poly("bogie", [[1.7, 0.72], [2.2, 0.6], [2.2, 0.72], [1.7, 0.88]], 0.96, 1.18);
      poly("bogieLight", [[-0.62, 0.45], [0.25, 0.45], [0.45, 0.72], [-0.8, 0.72]], 0.98, 1.1);
      for (const k of [-1, 1]) {
        const ax = xc + k * HALF, sx = ax + e * 0.5;
        m.scope("axle box", () => {
          extrude(m, "bogieLight", "z", ngon(10, 0.19, 0, ax, WHEEL_R), side(s, 0.88, 1.16));
          extrude(m, "steel", "z", ngon(8, 0.1, 0, ax, WHEEL_R), side(s, 1.16, 1.2));
          // the box's arm carrying the coil's seat
          const [x0, x1] = [Math.min(ax, sx + e * 0.2), Math.max(ax, sx + e * 0.2)];
          block(m, "bogieLight", x0, x1, 0.27, 0.35, ...side(s, 0.9, 1.16));
          coil(m, "spring", sx, s * 1.05, 0.35, k * e > 0 ? 0.665 : 0.725, 0.17, 3);
          m.prism("under", ngon(8, 0.1, 0, sx, s * 1.05), 0.35, k * e > 0 ? 0.65 : 0.71, false);
          // the guide on the box's other side, the damper before the wheel
          block(m, "bogie", ax - e * 0.3 - 0.05, ax - e * 0.3 + 0.05, 0.36, 0.72, ...side(s, 0.98, 1.14));
          m.rod("bogieLight", [ax - e * 0.3, 0.42, s * 1.17], [ax - e * 0.3, 0.8, s * 1.21], 0.035, 5);
          // brake blocks
          for (const q of [-1, 1]) block(m, "equipDark", ax + q * 0.575 - 0.045, ax + q * 0.575 + 0.045, 0.32, 0.66, ...side(s, 0.66, 0.86));
        });
      }
      m.scope("bolster spring", () => { coil(m, "spring", xc - e * 0.17, s * 1.04, 0.45, 0.725, 0.13, 3); });
      block(m, "bogieLight", xc - 0.5, xc + 0.5, 0.88, PLINTH, ...side(s, 0.7, 1.2));
    }
    block(m, "equipDark", xc - 0.8, xc + 0.8, 0.36, 0.84, -0.62, 0.62);
    block(m, "bogie", xc - 0.24, xc + 0.24, 0.42, 0.7, -0.98, 0.98);
    for (const k of [-1, 1]) block(m, "bogie", xc + k * (HALF + 0.62) - 0.06, xc + k * (HALF + 0.62) + 0.06, 0.62, 0.74, -0.96, 0.96);
  });
}
