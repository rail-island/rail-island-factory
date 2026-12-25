// The NS Mat '46's two cars behind the cab face (nlMat46Face.ts): the ABDk (luggage room, first class,
// toilet) leads, the Bk (second class) follows. The sides' fittings, the silver skirt between the bogies,
// the diamond pantograph on its two streamlined humps, and the running gear. Measured on the photographs in
// assets/ns-mat46/SOURCES.md, d behind the face's tip. Side +1 is the car's right, -1 its left, both of a
// car facing forward; the rear car is one turned round.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { coil, extrude } from "./dieselParts.ts";
import { crownPoint, halfSlice, sideAt, sideDecal, sidePanel, type SliceBody } from "./sliceBody.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";
import { FOOT, HEM, JOIN, lerp, LINE, rounded, SHOULDER, skin } from "./nlMat46Face.ts";
import { emblem } from "./nlSngFace.ts";

type At = (d: number) => number;
export type Mat46Car = "ABDk" | "Bk";

/** The windows' frames: sill and head; the transom under their opening light. */
export const WINDOW_Y = [2.15, 3.12] as const;
export const TRANSOM = 2.735;
export const CAR_WINDOWS: Record<Mat46Car, Pt[]> = {
  ABDk: [[3.37, 3.945], [7.715, 8.27], [8.77, 10.19], [10.73, 12.14], [15.0, 16.42], [16.95, 18.375], [19.08, 19.62], [20.1, 21.32]],
  Bk: [[3.01, 4.29], [4.69, 5.95], [8.69, 9.93], [10.27, 11.49], [11.8, 13.0], [13.32, 14.54], [14.85, 16.08], [18.62, 19.8], [20.13, 21.33]],
};
/** The ABDk's frosted toilet window. */
export const TOILET: Pt = [19.08, 19.62];
/** The double doors, all of one width on the model. */
export const DOOR_W = 1.48;
const doorAt = (mid: number): Pt => [mid - DOOR_W / 2, mid + DOOR_W / 2];
export const LUGGAGE = doorAt(5.56);
export const CAR_DOORS: Record<Mat46Car, Pt[]> = { ABDk: [LUGGAGE, doorAt(13.54)], Bk: [doorAt(7.265), doorAt(17.28)] };
/** The doors' leaves: they end over a sunk step. */
export const DOOR_Y = [1.17, 3.16] as const;
/** The cab's door, right behind the face. */
export const CAB_DOOR: Pt = [JOIN, 2.32];
/** The bogies' centres behind the tip, the wheels, the axles' distance (the Jacobs bogie's photograph). */
export const BOGIE = 3.9;
export const WHEEL_R = 0.46;
export const WHEELBASE = 3.1;
const HALF = WHEELBASE / 2;
/** The joint behind the tip, half the way through the unit. */
export const JOINT = 21.95;
/** The skirt between the bogies' arches: its ends at its foot. */
export const SKIRT: Pt = [BOGIE + 2.6, JOINT - 2.6];

const fan = (poly: readonly Pt[]): Pt[] => { const out: Pt[] = []; for (let i = 1; i + 1 < poly.length; i++) out.push(poly[0]!, poly[i]!, poly[i + 1]!); return out; };
const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
const round = (d0: number, d1: number, y0: number, y1: number, r: number): Pt[] => rounded(rect(d0, d1, y0, y1), r);

// ---------------------------------------------------------------------------
// the sides

/** One side of a car: the cab's door, the louvres, the windows' transoms, the steps at the doors, figures and signs. */
export function sideFittings(m: MeshBuilder, b: SliceBody, X: At, s: 1 | -1, car: Mat46Car, museum: boolean): void {
  const L: At = (d) => d - JOIN;
  const put = (mat: string, poly: readonly Pt[], proud: number): void => sideDecal(m, b, X, s, mat, fan(poly.map(([d, y]): Pt => [L(d), y])), proud);
  const panel = (mat: string, d0: number, d1: number, y0: number, y1: number, proud: number, depth: number): void => sidePanel(m, b, X, s, mat, L(d0), L(d1), y0, y1, proud, depth);
  const dir = Math.sign(X(0) - X(1));
  const text = (t: string, mat: string, d: number, y: number, h: number, w: number, stroke: number): void =>
    sideDecal(m, b, X, s, mat, strokeText(t, -strokeWidth(t, w, w * 0.3) / 2, y, h, w, w * 0.3, false, stroke).map(([u, v]): Pt => [L(d) - dir * s * u, v]), 0.007);
  /** A sunk step at a door's foot: the dark recess over the silver sill that breaks the red line. */
  const step = (a: number, e: number): void => {
    panel("recess", a, e, HEM + 0.005, DOOR_Y[0] + 0.005, 0.0065, 0.03);
    panel("frameLight", a, e, HEM - 0.035, HEM + 0.005, 0.016, 0.03);
  };

  m.scope("cab door", () => {
    const [a, e] = CAB_DOOR, top = 3.2, r = 0.2;
    // the red of the cab's upper band fills the corner outside the door's round head
    if (museum) put("red", [[a, 2.99], [a + 0.012, 3.06], [a + 0.05, 3.135], [a + 0.115, 3.185], [a + 0.2, 3.2], [a + 0.2, 3.222], [a, 3.222]], 0.003);
    for (const q of [rect(a + 0.004, a + 0.014, 1.2, top - r), rect(e, e + 0.012, HEM + 0.005, top), rect(a + r, e, top, top + 0.01)]) put("seam", q, 0.005);
    const c: Pt = [a + r + 0.004, top - r];
    for (let i = 0; i < 3; i++) {
      const at = (k: number, q: number): Pt => [c[0] - q * Math.cos((k * Math.PI) / 6), c[1] + q * Math.sin((k * Math.PI) / 6)];
      put("seam", [at(i, r), at(i + 1, r), at(i + 1, r + 0.01), at(i, r + 0.01)], 0.005);
    }
    put("frameLight", round(1.6, 2.225, 2.145, 3.11, 0.17), 0.0065);
    put("glass", round(1.628, 2.197, 2.173, 3.082, 0.145), 0.012);
    put("lettering", rect(1.8, 2.02, 3.13, 3.155), 0.006);
    step(a + 0.014, e);
    // the lock and its handle, the long grab rail behind the door
    panel("frameLight", 2.225, 2.265, 1.9, 2.1, 0.02, 0.03);
    panel("frameLight", 2.14, 2.26, 2.06, 2.085, 0.045, 0.022);
    const x = X(L(2.5)), z = (y: number): number => sideAt(b, 0, y, s).z;
    m.rod("frameLight", [x, 1.8, z(1.8) + s * 0.06], [x, 2.46, z(2.46) + s * 0.06], 0.014, 6);
    for (const y of [1.81, 2.45]) m.rod("frameLight", [x, y, z(y) + s * 0.06], [x, y, z(y) - s * 0.01], 0.013, 5);
    for (const y of [1.32, 2.95]) panel("seam", a, a + 0.05, y - 0.05, y + 0.05, 0.018, 0.02);
  });
  m.scope("louvres", () => {
    // the equipment locker's air: two groups of silver slats high behind the cab's door
    if (car === "ABDk") return;
    for (const [y0, y1, n] of [[3.115, 3.2, 2], [2.9, 3.09, 4]] as const) {
      put("recess", rect(2.41, 2.79, y0, y1), 0.005);
      for (let i = 0; i < n; i++) { const h = (y1 - y0) / n; panel(museum ? "frameLight" : "yellow", 2.42, 2.78, y0 + (i + 0.2) * h, y0 + (i + 0.72) * h, 0.02, 0.016); }
    }
  });
  m.scope("opening lights", () => {
    // each window's drop light: the bar across it, its darker glass over the bar
    for (const [a, e] of CAR_WINDOWS[car]) {
      const toilet = car === "ABDk" && a === TOILET[0];
      if (toilet) {
        put("frosted", round(a + 0.05, e - 0.05, WINDOW_Y[0] + 0.05, TRANSOM, 0.09), 0.014);
        put("frameLight", rect(a + 0.03, e - 0.03, TRANSOM, TRANSOM + 0.035), 0.016);
      } else if (e - a > 0.8 || a > 4) put("frameLight", rect(a + 0.03, e - 0.03, TRANSOM, TRANSOM + 0.04), 0.016);
    }
  });
  m.scope("door steps", () => {
    for (const [a, e] of CAR_DOORS[car]) {
      const luggage = a === LUGGAGE[0] && car === "ABDk";
      if (luggage) { panel("seam", a, e, DOOR_Y[0] - 0.012, DOOR_Y[0], 0.005, 0.02); continue; }
      step(a + 0.01, e - 0.01);
      // the pale guard strip down the opening's rear edge (the Bk's photographs)
      if (car === "Bk") panel("silverDark", e + 0.004, e + 0.055, LINE + 0.01, DOOR_Y[1], 0.012, 0.02);
      // the leaves' rubber lip and rain strip
      panel("frameLight", a - 0.03, e + 0.03, 3.175, 3.195, 0.024, 0.03);
      // under the sill an upright ribbed plate and the tread standing out of the skirt
      const [x0, x1] = [Math.min(X(L(a)), X(L(e))), Math.max(X(L(a)), X(L(e)))];
      block(m, "silver", x0, x1, 0.7, FOOT - 0.004, ...side(s, 1.3, 1.45));
      for (let i = 1; i < 8; i++) { const x = x0 + ((x1 - x0) * i) / 8; block(m, "silverDark", x - 0.008, x + 0.008, 0.72, 0.9, ...side(s, 1.448, 1.457)); }
      block(m, "stepLight", x0 - 0.06, x1 + 0.06, 0.66, 0.7, ...side(s, 1.25, 1.53));
    }
  });
  m.scope("figures", () => {
    if (museum) {
      if (car === "Bk") for (const d of [6.24, 8.35, 16.31, 18.33]) text("3", "lettering", d, 2.69, 0.27, 0.13, 0.05);
      else for (const [d, t] of [[8.52, "1"], [12.5, "1"], [14.62, "2"], [18.72, "2"]] as const) text(t, "lettering", d, 2.69, 0.27, 0.13, 0.05);
      // the works plate and signs by the joint
      for (const d of [21.5]) { put("lettering", round(d - 0.05, d + 0.05, 1.25, 1.42, 0.03), 0.006); put("green", rect(d - 0.03, d + 0.03, 1.32, 1.335), 0.008); }
    } else sideDecal(m, b, X, s, "logo", emblem(0.95).map(([u, v]): Pt => [L(car === "ABDk" ? 3.62 : 20.75) - dir * s * u, v * 0.95 + 1.62]), 0.006);
  });
}

// ---------------------------------------------------------------------------
// the silver skirt between the bogies

/** The skirt's section, [y, z]: upright under the body's hem, then round and in under the floor. */
export const SKIRT_SECTION: Pt[] = [[FOOT - 0.002, 1.462], [0.8, 1.452], [0.68, 1.42], [0.56, 1.35], [0.46, 1.24], [0.385, 1.09], [0.345, 0.9]];
/** The arches' upper corners: how far the skirt's end runs back over the bogie at height y. */
const archBack = (y: number): number => { const r = 0.36, y0 = FOOT - r; return y <= y0 ? 0 : r - Math.sqrt(Math.max(0, r * r - (y - y0) ** 2)); };

export function skirt(m: MeshBuilder, X: At): void {
  const L: At = (d) => X(d - JOIN);
  const ends = (y: number): Pt => [SKIRT[0] - archBack(y), SKIRT[1] + archBack(y)];
  // the corner's roundness needs two more heights than the section
  const rows: Pt[] = [...SKIRT_SECTION.slice(0, 1), [0.905, 1.46], [0.87, 1.458], ...SKIRT_SECTION.slice(1)];
  const from = (p: Vec3): Vec3 => [p[0], 0.95, 0];
  for (const s of [1, -1]) m.scope(s > 0 ? "right" : "left", () => {
    m.scope("side", () => skin(m, "silver", rows.map(([y, z]) => ends(y).map((d): Vec3 => [L(d), y, s * z])), from));
    // the arches' rolled edges, a shade darker
    for (const k of [0, 1]) m.scope("arch edge", () => skin(m, "silverDark", rows.map(([y, z]) => [0, 0.05].map((t): Vec3 => [L(ends(y)[k]!), y, s * (z - t)])), (p) => [p[0] + (L(1) - L(0)) * (k ? -1 : 1), p[1], p[2]]));
    m.scope("panel joints", () => {
      // hairline joints down the skirt between its sheets, and the hinges along them
      const strip = (mat: string, d0: number, d1: number, y0: number, y1: number, proud: number): void => {
        const ys = [y1, ...rows.map(([y]) => y).filter((y) => y > y0 + 0.004 && y < y1 - 0.004), y0];
        const sec = [...rows].reverse();
        skin(m, mat, ys.map((y) => [d0, d1].map((d): Vec3 => [L(d), y - (y < 0.6 ? proud * 0.6 : 0), s * (lerp(sec, y) + proud)])), from);
      };
      for (const d of [9.2, 10.75, 12.3, 13.85, 15.4]) strip("silverDark", d, d + 0.012, 0.36, 0.92, 0.003);
      for (const d of [9.75, 11.3, 12.85, 14.4, 15.9]) strip("silverDark", d, d + 0.03, 0.79, 0.9, 0.012);
    });
  });
  const [y, z] = rows[rows.length - 1]!, [a, e] = ends(y);
  m.scope("floor", () => skin(m, "silverDark", [[[L(a), y, -z], [L(a), y, z]], [[L(e), y, -z], [L(e), y, z]]], (p) => [p[0], y + 1, p[2]]));
  m.scope("bulkheads", () => {
    // the dark walls closing the skirt toward the bogies
    for (const k of [0, 1]) skin(m, "recess", rows.map(([yy, zz]) => [-1, 1].map((s): Vec3 => [L(ends(yy)[k]!), yy, s * (zz - 0.05)])), (p) => [p[0] + (L(1) - L(0)) * (k ? -1 : 1), p[1], p[2]]);
  });
}
/** The dark grilles in the skirt behind each step. */
export function skirtGrilles(m: MeshBuilder, X: At, car: Mat46Car): void {
  const L: At = (d) => X(d - JOIN), sec = [...SKIRT_SECTION].reverse();
  const at = (d: number, y: number, s: number, proud: number): Vec3 => [L(d), y - proud * 0.4, s * (lerp(sec, y) + proud)];
  for (const [, e] of CAR_DOORS[car]) {
    if (e < SKIRT[0] || e + 1 > SKIRT[1]) continue;
    for (const s of [1, -1]) {
      const from = (p: Vec3): Vec3 => [p[0], 0.95, 0];
      skin(m, "recess", [0.86, 0.8, 0.68, 0.56].map((y) => [e + 0.1, e + 0.75].map((d) => at(d, y, s, 0.004))), from);
      for (const y of [0.83, 0.72, 0.61]) skin(m, "silverDark", [y + 0.012, y - 0.012].map((q) => [e + 0.1, e + 0.75].map((d) => at(d, q, s, 0.014))), from);
    }
  }
}

// ---------------------------------------------------------------------------
// the roof

/** The pantograph's centre behind the tip, its base frame's height. */
export const PANTO = 4.6;
export const PANTO_BASE = 4.27;
/** The humps under the pantograph's frame, one on each side of the roof: [d, half width, height over the roof]. */
const HUMP: ReadonlyArray<readonly [number, number, number]> = [
  [2.98, 0.08, 0], [3.0, 0.2, 0.08], [3.07, 0.29, 0.155], [3.2, 0.36, 0.22], [3.4, 0.4, 0.262], [3.8, 0.42, 0.27], [4.8, 0.41, 0.25], [5.6, 0.4, 0.235], [5.95, 0.39, 0.2], [6.25, 0.37, 0.11], [6.45, 0.35, 0],
];
export const HUMP_Z = 0.75;

export function roof(m: MeshBuilder, b: SliceBody, X: At): void {
  const L: At = (d) => d - JOIN;
  /** The roof's height at z. */
  const over = (d: number, z: number): number => crownPoint(b, L(d), Math.abs(z))[1];
  for (const s of [1, -1]) m.scope(s > 0 ? "right hump" : "left hump", () => {
    const k = 8;
    const rows = HUMP.map(([d, w, h]) => Array.from({ length: k + 1 }, (_, j): Vec3 => {
      const v = (2 * j) / k - 1, z = HUMP_Z + w * v;
      return [X(L(d)), over(d, z) - 0.012 + (h + 0.012) * (1 - v * v) ** 0.55, s * z];
    }));
    skin(m, "roofG", rows, (p) => [p[0], p[1] - 0.6, s * HUMP_Z]);
  });
  m.scope("roof line", () => {
    // the pipe along the dome's shoulder, the sealing posts and black cables up to the frame
    for (const s of [1, -1]) {
      const pipe: Vec3[] = [[1.95, 0.94, 0.0], [1.95, 0.94, 0.06], [2.25, 0.86, 0.075], [2.95, 0.5, 0.07]].map(([d, z, h]): Vec3 => [X(L(d!)), over(d!, z!) + h!, s * z!]);
      for (let i = 0; i + 1 < pipe.length; i++) m.rod("roofPipe", pipe[i]!, pipe[i + 1]!, 0.014, 5);
    }
    for (const [d, z] of [[2.95, 0.4], [2.95, -0.4]] as const) {
      const y = over(d, z);
      m.prism("insulatorPale", ngon(8, 0.055, 0, X(L(d)), z), y - 0.01, y + 0.1);
      m.prism("insulatorPale", ngon(8, 0.035, 0, X(L(d)), z), y + 0.1, y + 0.2);
      const loop: Vec3[] = [[d, y + 0.19], [d + 0.1, y + 0.32], [d + 0.32, y + 0.33], [d + 0.62, y + 0.25]].map(([q, yy], i): Vec3 => [X(L(q!)), yy!, z * (1 + i * 0.12)]);
      for (let i = 0; i + 1 < loop.length; i++) m.rod("hose", loop[i]!, loop[i + 1]!, 0.02, 5);
    }
  });
  m.scope("bellows frame", () => {
    // the black bellows close the whole section to the next car
    const e = Math.sign(X(0) - X(1)), x = X(b.length), h = halfSlice(b, b.length), ring: Pt[] = [...h.slice(1), ...h.slice(1, -1).reverse().map(([z, y]): Pt => [-z, y])];
    m.slab("shroud", ring.map(([z, y]): Vec3 => [x - e * 0.05, y + (y > 2 ? 0.004 : -0.004), z * 1.004]), [e * 0.07, 0, 0]);
  });
  m.scope("vents", () => {
    // behind the humps the round ventilator and the lightning gear, then small caps along the crown
    const y = over(7.2, 0);
    m.prism("roofPipe", ngon(10, 0.15, 0, X(L(7.1)), 0.32), y - 0.05, y + 0.1);
    m.loft("roofPipe", ngon(10, 0.18, 0, X(L(7.1)), 0.32), y + 0.1, ngon(10, 0.11, 0, X(L(7.1)), 0.32), y + 0.15);
    for (const d of [7.75, 8.2]) { m.prism("insulatorPale", ngon(8, 0.05, 0, X(L(d)), 0.1), y - 0.01, y + 0.15); }
    m.rod("roofPipe", [X(L(7.75)), y + 0.14, 0.1], [X(L(8.2)), y + 0.14, 0.1], 0.018, 5);
    m.rod("hose", [X(L(7.75)), y + 0.13, 0.1], [X(L(7.5)), y + 0.02, 0.1], 0.016, 5);
    for (const d of [10.0, 12.1, 14.2, 16.3, 18.4, 20.5]) {
      m.prism("roofPipe", ngon(8, 0.055, 0, X(L(d)), 0), y - 0.01, y + 0.045);
      m.loft("roofPipe", ngon(8, 0.1, 0, X(L(d)), 0), y + 0.045, ngon(8, 0.045, 0, X(L(d)), 0), y + 0.08);
    }
  });
  m.scope("gutter", () => { for (const s of [1, -1]) sidePanel(m, b, X, s, "silverDark", 0.02, b.length - 0.02, SHOULDER - 0.012, SHOULDER - 0.002, 0.01, 0.02); });
}

/** Under and round the diamond at x: the long beams on the humps, the ribbed insulators at their ends, the spring case between them. */
export function pantographFittings(m: MeshBuilder, x: number, _C: number): void {
  m.scope("frame", () => {
    const z = HUMP_Z - 0.06, y = PANTO_BASE - 0.13;
    for (const s of [1, -1]) {
      block(m, "pantographFrame", x - 1.12, x + 1.12, y, y + 0.1, ...side(s, z - 0.05, z + 0.05));
      for (const k of [-1, 1]) {
        const px = x + k * 1.17;
        m.prism("insulatorPale", ngon(8, 0.05, 0, px, s * z), k > 0 ? 4.0 : 3.98, y + 0.01);
        for (const [q, r] of [[0, 0.055], [0.05, 0.035], [0.08, 0.055], [0.13, 0.035], [0.16, 0.055]] as const) {
          const ring = ngon(8, r, 0, s * z, y + 0.05);
          m.sweep("insulator", "x", ring, px + k * q, ring, px + k * (q + (r > 0.05 ? 0.05 : 0.03)));
        }
      }
    }
    for (const k of [-1, 1]) block(m, "pantographFrame", x + k * 0.72 - 0.04, x + k * 0.72 + 0.04, y + 0.02, y + 0.07, -z + 0.05, z - 0.05);
  });
  m.scope("spring case", () => {
    const r = (h: number, w: number): Pt[] => rounded([[-w, 4.05], [w, 4.05], [w, 4.05 + h], [-w, 4.05 + h]], 0.03);
    m.sweep("roofG", "x", r(0.13, 0.2), x - 0.5, r(0.16, 0.24), x + 0.1);
    m.sweep("roofG", "x", r(0.16, 0.24), x + 0.1, r(0.1, 0.1), x + 0.5);
  });
}

// ---------------------------------------------------------------------------
// the bogies: 3.1 m between the axles, a low beam slung between round axle boxes, a coil inside each axle and
// two sets of swing links in the middle

function wheelset(m: MeshBuilder, x: number): void {
  m.scope("wheelset", () => {
    const axle = ngon(8, 0.08, 0, x, WHEEL_R);
    m.sweep("steel", "z", axle, -0.95, axle, 0.95);
    for (const s of [-1, 1]) {
      extrude(m, "steel", "z", ngon(20, WHEEL_R, 0, x, WHEEL_R), side(s, 0.665, 0.8));
      extrude(m, "wheel", "z", ngon(14, WHEEL_R * 0.84, 0, x, WHEEL_R), side(s, 0.8, 0.818));
    }
  });
}

/** One side of the frame of a bogie at x between u0 and u1 along it. */
function frameSide(m: MeshBuilder, x: number, s: number, u0: number, u1: number): void {
  const poly = (mat: string, pts: readonly Pt[], z0: number, z1: number): void => extrude(m, mat, "z", pts.map(([u, y]): Pt => [x + u, y]), side(s, z0, z1));
  const [a, e] = [Math.max(-1.75, u0), Math.min(1.75, u1)];
  // the upper beam under the body, its ends bent down over the wheels
  if (e > a) poly("bogie", [[a, 0.68], [e, 0.68], [e, 0.83], [a, 0.83]], 0.98, 1.14);
  if (u0 < -2.2) poly("bogie", [[-2.18, 0.56], [-2.05, 0.56], [-1.75, 0.68], [-1.75, 0.83], [-1.95, 0.78], [-2.18, 0.68]], 0.98, 1.14);
  if (u1 > 2.2) poly("bogie", [[1.75, 0.68], [2.05, 0.56], [2.18, 0.56], [2.18, 0.68], [1.95, 0.78], [1.75, 0.83]], 0.98, 1.14);
  // the low beam between the axle boxes
  const [p, q] = [Math.max(-HALF + 0.02, u0), Math.min(HALF - 0.02, u1)];
  if (q > p) poly("bogieLight", [[p, 0.13], [q, 0.13], [q, 0.31], [p, 0.31]], 1.06, 1.17);
  for (const k of [-1, 1]) {
    const c = k * HALF;
    if (c < u0 || c > u1) continue;
    m.scope("axle box", () => {
      const ax = x + c;
      for (const w of [-0.26, 0.26]) block(m, "bogie", ax + w - 0.05, ax + w + 0.05, 0.24, 0.68, ...side(s, 0.98, 1.12));
      extrude(m, "bogieLight", "z", ngon(12, 0.2, 0, ax, WHEEL_R), side(s, 0.86, 1.17));
      extrude(m, "bogieLight", "z", ngon(10, 0.09, 0, ax, WHEEL_R), side(s, 1.17, 1.2));
      for (let i = 0; i < 6; i++) { const t = (Math.PI * (i + 0.5)) / 3; extrude(m, "bolt", "z", ngon(5, 0.022, 0, ax + 0.15 * Math.cos(t), WHEEL_R + 0.15 * Math.sin(t)), side(s, 1.17, 1.185)); }
      poly("bogieLight", [[c - 0.09, 0.09], [c + 0.09, 0.09], [c + 0.13, 0.27], [c - 0.13, 0.27]], 0.98, 1.14);
      const sx = ax - k * 0.55;
      coil(m, "spring", sx, s * 1.1, 0.31, 0.68, 0.125, 4);
      // the guard bar bent round the wheel's outer side
      const g = [[0.56, 0.68], [0.6, 0.42], [0.5, 0.18]].map(([w, y]): Vec3 => [ax + k * w!, y!, s * 0.92]);
      for (let i = 0; i + 1 < g.length; i++) m.rod("bogie", g[i]!, g[i + 1]!, 0.035, 5);
    });
  }
  m.scope("swing links", () => {
    for (const c of [-0.27, 0.27]) {
      if (c - 0.2 < u0 || c + 0.2 > u1) continue;
      for (const w of [-0.11, 0, 0.11]) block(m, "bogieLight", x + c + w - 0.022, x + c + w + 0.022, 0.31, 0.85, ...side(s, 1.13, 1.19));
      for (const y of [0.36, 0.79]) m.rod("bogie", [x + c - 0.16, y, s * 1.16], [x + c + 0.16, y, s * 1.16], 0.04, 6);
    }
  });
}

function bogieBetween(m: MeshBuilder, x: number, u0: number, u1: number): void {
  for (const k of [-1, 1]) if (k * HALF > u0 && k * HALF < u1) wheelset(m, x + k * HALF);
  m.scope("frame", () => {
    for (const s of [-1, 1]) frameSide(m, x, s, u0, u1);
    const [a, e] = [Math.max(-0.95, u0), Math.min(0.95, u1)];
    if (e > a) block(m, "under", x + a, x + e, 0.3, 0.84, -0.6, 0.6);
    for (const u of [-0.45, 0.45]) if (u > u0 && u < u1) block(m, "bogie", x + u - 0.1, x + u + 0.1, 0.42, 0.7, -0.98, 0.98);
  });
}

/** The motor bogie under a cab, the footstep under the cab's door hung on its frame. */
export function motorBogie(m: MeshBuilder, x: number): void {
  bogieBetween(m, x, -3, 3);
}
/** The footstep under the cab's door, on two hangers over the bogie's side. */
export function cabStep(m: MeshBuilder, X: At): void {
  const L: At = (d) => X(d - JOIN);
  const [a, e] = [Math.min(L(1.62), L(2.72)), Math.max(L(1.62), L(2.72))];
  for (const s of [1, -1]) {
    block(m, "stepLight", a, e, 0.62, 0.655, ...side(s, 1.24, 1.5));
    for (const x of [a + 0.08, e - 0.13]) block(m, "bogieLight", x, x + 0.05, 0.655, FOOT + 0.01, ...side(s, 1.28, 1.34));
  }
}
/** The Jacobs bogie under the joint. */
export function jacobsBogie(m: MeshBuilder, x: number): void { bogieBetween(m, x, -3, 3); }
/** A lone car's own half of it at its axle x, k the direction to the joint: nothing of it past the body's end. */
export function loneAxle(m: MeshBuilder, x: number, k: number): void {
  const c = x + k * HALF;
  if (k > 0) bogieBetween(m, c, -3, -0.36);
  else bogieBetween(m, c, 0.36, 3);
}
