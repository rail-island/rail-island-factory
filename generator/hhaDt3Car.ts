// The Hamburg DT3's cars behind the cab face (hhaDt3Face.ts): the ribbed stainless sides, the door gear's
// covers, the pale collars at the inner ends, the low ventilators, the equipment boxes and the bogies.
// Measured on the photographs in assets/hha-dt3/SOURCES.md; an end car's d behind the face's tip, the middle
// car's behind its +X end. Side +1 is the car's right, -1 its left, both facing forward.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { extrude } from "./dieselParts.ts";
import { crownPane, crownPoint, halfSlice, sideAt, sideDecal, sidePanel, type SliceBody } from "./sliceBody.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { decalX } from "./usHoodKit.ts";
import { roundedOutline } from "./usTransit.ts";
import { block, side } from "./vehicleParts.ts";
import { BELLY, FOOT, HALF_W, SHOULDER } from "./hhaDt3Face.ts";

type At = (d: number) => number;

/** The windows' frames: sill and head; the doors' sill and head. */
export const WINDOW_Y = [1.937, 2.778] as const;
export const DOOR_Y = [1.0, 2.865] as const;
/** The ribs: their first and last height over the rail and the distance between two. */
export const RIBS = { y0: 1.095, y1: 1.83, pitch: 0.0459 };
/** One car's sides: its double doors, windows on both sides, windows on one side alone, and the fanlights' windows. */
export interface Dt3Sides {
  doors: readonly Pt[];
  windows: readonly Pt[];
  right: readonly Pt[];
  left: readonly Pt[];
}
export const END_SIDES: Dt3Sides = { doors: [[3.16, 4.84], [10.1, 11.78]], windows: [[5.23, 6.43], [6.78, 7.98], [8.33, 9.53], [12.23, 13.45]], right: [], left: [] };
/** The window behind the cab: whole, or on the LZB units' left side its rear half only (the control gear stands there). */
export const FIRST_WINDOW: Pt = [1.363, 2.543];
export const HALF_WINDOW: Pt = [1.89, 2.543];
export const CAB_WINDOW: Pt = [0.546, 0.982];
export const MID_SIDES: Dt3Sides = { doors: [[1.95, 3.63], [6.89, 8.57]], windows: [[0.3, 1.52], [3.88, 5.1], [5.42, 6.64], [9.0, 10.22]], right: [], left: [] };

/** What a car's fittings need to know. */
export interface Dt3Car {
  sides: Dt3Sides;
  /** The end car's join behind the tip (its body's d = 0); 0 on the middle car. */
  join: number;
  end: boolean;
  /** The car's side numbers' last figure; the unit's number. */
  unit: string;
  figure: string;
  /** The DT3-E: grey posts under the pale collars, figures in one line. */
  rebuilt: boolean;
  /** The windows with an opening light, one flag for each of `sides.windows`, alike on both sides (the DT2); the DT3's own rule without it. */
  lights?: readonly boolean[];
  /** No door indicators behind the cab: they came with the driver-only conversion of 1977 - 1982 (the original DT2). */
  noDoorLamps?: boolean;
  /** The number in one line on a plate about this d behind the tip, in place of the DT3's (the original DT2). */
  plateAt?: number;
}

const fan = (poly: readonly Pt[]): Pt[] => { const out: Pt[] = []; for (let i = 1; i + 1 < poly.length; i++) out.push(poly[0]!, poly[i]!, poly[i + 1]!); return out; };

/** The runs of a side between its doors, from a to e, `gap` clear of each door's jamb. */
const runs = (doors: readonly Pt[], a: number, e: number, gap: number): Pt[] => {
  const out: Pt[] = [];
  let from = a;
  for (const [p, q] of doors) { out.push([from, p - gap]); from = q + gap; }
  out.push([from, e]);
  return out.filter(([p, q]) => q - p > 0.05);
};

/** Everything on a car's two sides over the kit's shell, windows and doors. */
export function sides(m: MeshBuilder, b: SliceBody, X: At, car: Dt3Car): void {
  const L: At = (d) => d - car.join, len = b.length + car.join, dir = Math.sign(X(0) - X(1));
  const collar = 0.17;
  m.scope("ribs", () => {
    // pressed ribs: a bright crest and a shaded flank under it, between the doors
    const n = Math.round((RIBS.y1 - RIBS.y0) / RIBS.pitch);
    for (const s of [1, -1]) for (const [p, q] of runs(car.sides.doors, car.end ? car.join + 0.03 : collar, len - collar, 0.03)) {
      const [x0, x1] = [X(L(p)), X(L(q))], z = sideAt(b, 1, 1.5, s).z, crest: Vec3[] = [], flank: Vec3[] = [];
      const strip = (to: Vec3[], y0: number, h0: number, y1: number, h1: number): void => { to.push([x0, y0, z + s * h0], [x1, y0, z + s * h0], [x1, y1, z + s * h1], [x0, y0, z + s * h0], [x1, y1, z + s * h1], [x0, y1, z + s * h1]); };
      for (let i = 0; i <= n; i++) {
        const y = RIBS.y0 + i * RIBS.pitch;
        strip(crest, y, 0.013, y + 0.021, 0.008);
        strip(flank, y - 0.014, 0.002, y, 0.013);
      }
      m.facets("rib", crest, [0, 0.15, s * 0.99]);
      m.facets("ribShade", flank, [0, -0.53, s * 0.85]);
    }
  });
  m.scope("cantrail ribs", () => {
    // the ribbed stainless sheet runs on over the roof's edge
    const [a, e] = [car.end ? 0.02 : collar, b.length - collar];
    for (const s of [1, -1]) {
      crownPane(m, b, X, s, "steelDark", [a, e], [1.105, HALF_W], 0.004);
      for (const [z0, z1] of [[1.115, 1.135], [1.165, 1.183], [1.202, 1.216], [1.228, 1.238]] as const) crownPane(m, b, X, s, "rib", [a, e], [z0, z1], 0.008);
    }
  });
  m.scope("fanlights", () => {
    // the bar under the opening light: the outer two of the three windows on the left, the middle one on the right
    for (const s of [1, -1]) for (const w of [...car.sides.windows, ...(s > 0 ? car.sides.right : car.sides.left)]) {
      const i = car.sides.windows.indexOf(w), half = w[1] - w[0] < 0.8;
      const open = car.lights ? i < 0 || car.lights[i]! : car.end ? (i < 0 ? !half : i === 3 || (i === 1) === (s > 0)) : i === 0 || i === 3;
      if (!open) continue;
      sidePanel(m, b, X, s, "sash", L(w[0]) + 0.045, L(w[1]) - 0.045, 2.53, 2.56, 0.02, 0.012);
      sidePanel(m, b, X, s, "sash", L(w[0]) + 0.06, L(w[1]) - 0.06, 2.712, 2.732, 0.02, 0.012);
    }
  });
  m.scope("door covers", () => {
    // the sliding gear's box over each door, reaching 0.7 m past it on both sides
    for (const s of [1, -1]) for (const [p, q] of car.sides.doors) {
      const [a, e] = [Math.max(L(p) - 0.74, 0.1), Math.min(L(q) + 0.66, b.length - 0.2)];
      sidePanel(m, b, X, s, "cover", a, e, 2.872, 2.978, 0.05, 0.07);
      sidePanel(m, b, X, s, "steelDark", L(p) - 0.02, L(q) + 0.02, 0.975, 0.995, 0.03, 0.05);
    }
  });
  if (!car.noDoorLamps) m.scope("door lamps", () => {
    // the blue and the red indicator behind the cab's window (on a middle car behind its front collar)
    for (const s of [1, -1]) {
      const a = car.end ? L(1.09) : 0.19;
      sidePanel(m, b, X, s, "signBlue", a, a + 0.085, 2.725, 2.885, 0.05, 0.06);
      sidePanel(m, b, X, s, "indicator", a, a + 0.085, 2.53, 2.69, 0.05, 0.06);
    }
  });
  m.scope("figures", () => {
    // the pale plate over the pier between the first two windows behind the front door
    const c = car.plateAt !== undefined ? L(car.plateAt) : car.end ? L(6.605) : (car.sides.windows[1]![1] + car.sides.windows[2]![0]) / 2;
    const put = (t: string, y: number, h: number, w: number): void => {
      for (const s of [1, -1]) sideDecal(m, b, X, s, "ink", strokeText(t, -strokeWidth(t, w, w * 0.25) / 2, y, h, w, w * 0.25, false, h * 0.16).map(([u, v]): Pt => [c - dir * s * u, v]), 0.012);
    };
    if (car.plateAt !== undefined) { for (const s of [1, -1]) sidePanel(m, b, X, s, "plate", c - 0.13, c + 0.13, 2.66, 2.79, 0.006, 0.01); put(`${car.unit}${car.figure}`, 2.68, 0.09, 0.042); }
    else if (car.rebuilt) { for (const s of [1, -1]) sidePanel(m, b, X, s, "plate", c - 0.18, c + 0.18, 2.79, 2.9, 0.006, 0.01); put(`${car.unit}-${car.figure}`, 2.805, 0.08, 0.045); }
    else { for (const s of [1, -1]) sidePanel(m, b, X, s, "plate", c - 0.11, c + 0.11, 2.745, 2.93, 0.006, 0.01); put(car.unit, 2.842, 0.075, 0.044); put(car.figure, 2.758, 0.07, 0.044); }
  });
  if (car.end) cabSide(m, b, X, L, car.rebuilt);
  for (const e of car.end ? [-1] : [1, -1]) m.scope("end collar", () => endCollar(m, b, X, e, collar, car.rebuilt));
}

/** The cab's narrow window in its bright frame, its dropped sash. */
function cabSide(m: MeshBuilder, b: SliceBody, X: At, L: At, rebuilt: boolean): void {
  m.scope("cab window", () => {
    const [a, e] = CAB_WINDOW, [y0, y1] = WINDOW_Y;
    for (const s of [1, -1]) {
      const put = (mat: string, by: number, proud: number): void => sideDecal(m, b, X, s, mat, fan(roundedOutline(L(a) + by, L(e) - by, y0 + by, y1 - by, 0.1 - by * 0.6)), proud);
      put("rubber", 0, 0.006);
      put("sash", 0.03, 0.009);
      put("glass", 0.05, 0.012);
      sidePanel(m, b, X, s, "sash", L(a) + 0.05, L(e) - 0.05, 2.4, 2.425, 0.018, 0.01);
      if (rebuilt) sidePanel(m, b, X, s, "rubber", 0.004, 0.026, BELLY + 0.01, SHOULDER - 0.01, 0.009, 0.02);
    }
  });
}

/** The inner end: the pale collar round the body and the roof, the pale upper wall, the dark cabinet between the cars. */
function endCollar(m: MeshBuilder, b: SliceBody, X: At, e: number, w: number, rebuilt: boolean): void {
  // a hair short of the end wall, so that its edge does not lie on it
  const [a, z] = e > 0 ? [0.004, w] : [b.length - w, b.length - 0.004];
  for (const s of [1, -1]) {
    sidePanel(m, b, X, s, rebuilt ? "steel" : "cream", a, z, BELLY + 0.004, 1.95, 0.016, 0.02);
    sidePanel(m, b, X, s, "cream", a, z, 1.95, SHOULDER, 0.016, 0.02);
    crownPane(m, b, X, s, "cream", [a, z], [0, HALF_W], 0.008);
  }
  const x = X(e > 0 ? 0 : b.length), dir = Math.sign(X(0) - X(1)) * e;
  const half = halfSlice(b, e > 0 ? 0 : b.length).filter((p) => p[1] > 1.96);
  const cap: Pt[] = [[1.225, 1.95], ...half.map((p): Pt => [Math.max(0, p[0] - 0.012), p[1] - 0.008])];
  const face: Vec3[] = [];
  for (let i = 0; i + 1 < cap.length; i++) {
    const [p, q] = [cap[i]!, cap[i + 1]!], at = (z: number, y: number): Vec3 => [x + dir * 0.003, y, z];
    if (q[1] - p[1] < 1e-6) continue;
    face.push(at(-p[0], p[1]), at(p[0], p[1]), at(q[0], q[1]));
    if (q[0] > 0) face.push(at(-p[0], p[1]), at(q[0], q[1]), at(-q[0], q[1]));
  }
  m.facets("cream", face, [dir, 0, 0]);
  decalX(m, "recess", x + dir * 0.003, dir, -0.98, 0.98, FOOT + 0.06, 1.95);
  block(m, "recess", Math.min(x, x + dir * 0.07), Math.max(x, x + dir * 0.07), 1.0, 1.86, -0.9, 0.9);
}

/** The ventilators' places along the roof, alike on both sides unless `only` one is drawn (the DT2, whose cowls stand `h` higher); they stand on its shoulder, no higher than the crown. */
export const END_VENTS = [1.75, 3.0, 6.6, 9.9, 13.05];
export const MID_VENTS = [0.6, 3.7, 6.82, 9.92];
export function ventilators(m: MeshBuilder, b: SliceBody, X: At, places: readonly number[], join: number, only?: 1 | -1, h = 0.066): void {
  const z = 0.74, k = Math.sign(X(0) - X(1));
  for (const s of [1, -1]) if (only === undefined || only === s) places.forEach((d, i) => m.scope(`ventilator ${i + 1}`, () => {
    const c = X(d - join), y = crownPoint(b, d - join, z)[1];
    // a flat pale cowl; the ones behind it are round domes with a short snout to the car's middle
    const flat = only === undefined && i === 0 && join > 0;
    if (flat) {
      const lid = (hx: number, hz: number): Array<[number, number]> => [[c - hx, s * z - hz * 0.7], [c - hx, s * z + hz * 0.7], [c - hx * 0.8, s * z + hz], [c + hx * 0.8, s * z + hz], [c + hx, s * z + hz * 0.7], [c + hx, s * z - hz * 0.7], [c + hx * 0.8, s * z - hz], [c - hx * 0.8, s * z - hz]];
      m.loft("vent", lid(0.42, 0.18), y - 0.05, lid(0.36, 0.13), y + h * 0.75);
      m.loft("vent", lid(0.36, 0.13), y + h * 0.75, lid(0.26, 0.07), y + h);
      return;
    }
    const dome = (r: number): Array<[number, number]> => ngon(12, r, 0, c, s * z) as Array<[number, number]>;
    m.loft("vent", dome(0.2), y - 0.05, dome(0.175), y + h * 0.55);
    m.loft("vent", dome(0.175), y + h * 0.55, dome(0.1), y + h);
    m.rod("vent", [c - k * 0.1, y - 0.005, s * z], [c - k * 0.29, y - 0.005, s * z], 0.062, 8);
    m.rod("recess", [c - k * 0.28, y - 0.005, s * z], [c - k * 0.294, y - 0.005, s * z], 0.046, 8);
  }));
}

/** The equipment under the floor between two d, a long plain box with its covers' joints. */
export function underfloor(m: MeshBuilder, X: At, d0: number, d1: number): void {
  const [x0, x1] = [Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1))];
  const lo: Pt[] = [[x0 + 0.12, 0.27], [x1 - 0.12, 0.27], [x1, 0.4], [x1, FOOT + 0.01], [x0, FOOT + 0.01], [x0, 0.4]];
  m.sweep("underGrey", "z", lo, -1.06, lo, 1.06);
  const n = Math.max(2, Math.round((x1 - x0) / 1.25));
  for (const s of [1, -1]) {
    for (let i = 1; i < n; i++) { const x = x0 + ((x1 - x0) * i) / n; block(m, "recess", x - 0.008, x + 0.008, 0.34, 0.9, ...side(s, 1.05, 1.064)); }
    block(m, "recess", x0 + 0.05, x1 - 0.05, 0.36, 0.375, ...side(s, 1.05, 1.066));
    for (let i = 0; i < n; i++) if (i % 2 === 0) { const x = x0 + ((x1 - x0) * (i + 0.5)) / n; block(m, "warnYellow", x - 0.03, x + 0.03, 0.66, 0.72, ...side(s, 1.05, 1.065)); }
  }
}

// ---------------------------------------------------------------------------
// the bogies: motor bogies with a deep side frame standing high over each wheel and dropping between them

export const WHEEL_R = 0.41;
/** The axles' distance of the bogie under the cab and of the one under a joint. */
export const WHEELBASE = { cab: 2.1, joint: 2.55 };

function wheelset(m: MeshBuilder, x: number): void {
  m.scope("wheelset", () => {
    const axle = ngon(8, 0.08, 0, x, WHEEL_R);
    m.sweep("axle", "z", axle, -0.85, axle, 0.85);
    for (const s of [-1, 1]) {
      extrude(m, "tyre", "z", ngon(20, WHEEL_R, 0, x, WHEEL_R), side(s, 0.665, 0.8));
      extrude(m, "wheelDisc", "z", ngon(14, WHEEL_R * 0.82, 0, x, WHEEL_R), side(s, 0.8, 0.815));
    }
  });
}

/** One side of a bogie at x, half its wheelbase h, the part between u0 and u1 along it. */
function frameSide(m: MeshBuilder, x: number, s: number, h: number, u0: number, u1: number): void {
  const poly = (mat: string, pts: readonly Pt[], z0: number, z1: number): void => extrude(m, mat, "z", pts.map(([u, y]): Pt => [x + u, y]), side(s, z0, z1));
  const inside = (a: number, e: number): boolean => a >= u0 - 1e-9 && e <= u1 + 1e-9;
  for (const k of [-1, 1]) {
    const c = k * h, on = (pts: readonly Pt[]): Pt[] => { const p = pts.map(([u, y]): Pt => [c + k * u, y]); return k > 0 ? p : p.reverse(); };
    if (!inside(c - 0.1, c + 0.1)) continue;
    // the frame's hump over the wheel, its horn down to the headstock and its slope into the low middle
    poly("bogie", on([[-0.3, 0.6], [0.3, 0.6], [0.26, 0.86], [-0.24, 0.88]]), 0.9, 1.08);
    if (inside(Math.min(c, c + k * 0.55), Math.max(c, c + k * 0.55))) poly("bogie", on([[0.3, 0.6], [0.55, 0.46], [0.55, 0.64], [0.26, 0.86]]), 0.9, 1.08);
    const reach = h - 0.46;
    if (inside(Math.min(c, c - k * reach), Math.max(c, c - k * reach))) poly("bogie", on([[-reach, 0.27], [-0.3, 0.6], [-0.24, 0.88], [-reach, 0.62]]), 0.9, 1.08);
    m.scope("axle box", () => {
      poly("bogieLight", on([[-0.19, 0.24], [0.19, 0.24], [0.21, 0.6], [-0.21, 0.6]]), 0.93, 1.1);
      extrude(m, "bogieLight", "z", ngon(12, 0.135, 0, x + c, WHEEL_R), side(s, 1.1, 1.145));
      extrude(m, "bogie", "z", ngon(8, 0.06, 0, x + c, WHEEL_R), side(s, 1.145, 1.16));
      // the brake's cylinder and its bracket beside the box
      if (inside(Math.min(c, c - k * 0.45), Math.max(c, c - k * 0.45))) block(m, "underGrey", x + c - k * 0.36 - 0.1, x + c - k * 0.36 + 0.1, 0.3, 0.56, ...side(s, 0.82, 1.03));
      // the sandbox and the current collector's beam on the outer side
      if (inside(Math.min(c, c + k * 0.6), Math.max(c, c + k * 0.6))) {
        block(m, "underGrey", x + c + k * 0.42 - 0.1, x + c + k * 0.42 + 0.1, 0.22, 0.5, ...side(s, 0.88, 1.06));
        // the guard ahead of the wheel
        block(m, "bogie", x + c + k * 0.5 - 0.035, x + c + k * 0.5 + 0.035, 0.17, 0.6, ...side(s, 0.62, 1.03));
      }
    });
  }
  if (inside(-0.46, 0.46)) {
    poly("bogie", [[-0.46, 0.27], [0.46, 0.27], [0.46, 0.62], [-0.46, 0.62]], 0.9, 1.08);
    m.scope("spring", () => {
      // the air spring between the frame's low middle and the body, the damper beside it
      m.prism("rubber", ngon(14, 0.21, 0, x, s * 0.92), 0.62, 0.88);
      m.prism("bogieLight", ngon(14, 0.23, 0, x, s * 0.92), 0.72, 0.76);
      m.rod("bogieLight", [x - 0.38, 0.45, s * 1.12], [x + 0.36, 0.8, s * 1.12], 0.035, 6);
    });
    // the wooden beam that carries the shoe for the side conductor rail
    m.scope("shoe gear", () => {
      block(m, "shoeBeam", x - 0.42, x + 0.42, 0.33, 0.42, ...side(s, 1.08, 1.14));
      block(m, "bogieLight", x - 0.12, x + 0.12, 0.27, 0.33, ...side(s, 1.08, 1.21));
    });
  }
}

function bogieBetween(m: MeshBuilder, x: number, h: number, u0: number, u1: number): void {
  for (const k of [-1, 1]) if (k * h > u0 && k * h < u1) wheelset(m, x + k * h);
  m.scope("frame", () => {
    for (const s of [-1, 1]) frameSide(m, x, s, h, u0, u1);
    const [a, e] = [Math.max(-h + 0.5, u0), Math.min(h - 0.5, u1)];
    // motors and transoms: dark, filling the frame between the wheels
    if (e - a > 0.05) block(m, "under", x + a, x + e, 0.24, 0.84, -0.62, 0.62);
    if (-0.4 >= u0 && 0.4 <= u1) block(m, "under", x - 0.4, x + 0.4, 0.3, FOOT - 0.01, -0.9, 0.9);
    for (const k of [-1, 1]) if (k * (h + 0.5) > u0 && k * (h + 0.5) < u1) block(m, "bogie", x + k * (h + 0.51) - 0.04, x + k * (h + 0.51) + 0.04, 0.5, 0.62, -0.9, 0.9);
  });
}
export function cabBogie(m: MeshBuilder, x: number): void { bogieBetween(m, x, WHEELBASE.cab / 2, -3, 3); }
export function jointBogie(m: MeshBuilder, x: number, wheelbase = WHEELBASE.joint): void { bogieBetween(m, x, wheelbase / 2, -3, 3); }
/** A lone car's own half of a joint's bogie at its axle x, k the direction to the joint: nothing past the body's end. */
export function loneAxle(m: MeshBuilder, x: number, k: number, wheelbase = WHEELBASE.joint): void {
  const h = wheelbase / 2, c = x + k * h;
  if (k > 0) bogieBetween(m, c, h, -3, -0.26);
  else bogieBetween(m, c, h, 0.26, 3);
}
