// The NS DE-I "Blauwe Engel" behind its cab faces (nlDe1Face.ts): the sides' doors, transoms and signs, the
// skirt bulging out between the bogies with its corner curved down beside each, the roof's ventilators and
// exhausts, and the open bogies. Measured on the photographs in assets/ns-de1/SOURCES.md, d behind the tip
// of the leading cab (the one with no second door behind its cab door); both sides are alike.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { coil, extrude } from "./dieselParts.ts";
import { crownPoint, sideAt, sideDecal, sidePanel, type SliceBody } from "./sliceBody.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";
import { lerp, rounded, skin } from "./nlMat46Face.ts";
import { FOOT, HALF_W, JOIN } from "./nlDe1Face.ts";

type At = (d: number) => number;

/** From tip to tip: 27.05 m over the couplers (published) less their reach. */
export const TIPS = 26.35;
/** The windows' white frames: sill and head, and each one's span; six ahead of the double door, four behind it, a narrow one at the trailing cab. */
export const WINDOW_Y = [1.994, 2.853] as const;
export const WINDOWS: Pt[] = [
  [2.623, 3.872], [4.211, 5.456], [5.777, 7.026], [7.365, 8.62], [8.931, 10.168], [10.527, 11.783],
  [14.601, 15.865], [16.179, 17.431], [17.796, 19.024], [19.349, 20.586], [22.41, 22.955],
];
/** The double door, its leaves' windows. */
export const DOOR: Pt = [12.6, 13.93];
export const DOOR_Y = [0.95, 2.98, 2.05, 2.9] as const;
/** The narrow single door between the fourth window and the trailing cab. */
export const SINGLE_DOOR: Pt = [20.64, 21.57];
/** The red sole line's head. */
export const LINE = 0.985;
/** The bogies' centres behind the tip (18.35 m apart, published), the wheels, the axles' distance. */
export const BOGIE = (TIPS - 18.35) / 2;
export const WHEEL_R = 0.5;
export const WHEELBASE = 3.0;
const HALF = WHEELBASE / 2;

const fan = (poly: readonly Pt[]): Pt[] => { const out: Pt[] = []; for (let i = 1; i + 1 < poly.length; i++) out.push(poly[0]!, poly[i]!, poly[i + 1]!); return out; };
const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
const round = (d0: number, d1: number, y0: number, y1: number, r: number): Pt[] => rounded(rect(d0, d1, y0, y1), r);

// ---------------------------------------------------------------------------
// the sides

/** One side of the car, s = +1 its right, -1 its left. */
export function sideFittings(m: MeshBuilder, b: SliceBody, X: At, s: 1 | -1): void {
  const L: At = (d) => d - JOIN;
  const put = (mat: string, poly: readonly Pt[], proud: number): void => sideDecal(m, b, X, s, mat, fan(poly.map(([d, y]): Pt => [L(d), y])), proud);
  const panel = (mat: string, d0: number, d1: number, y0: number, y1: number, proud: number, depth: number): void => sidePanel(m, b, X, s, mat, L(d0), L(d1), y0, y1, proud, depth);
  const dir = Math.sign(X(0) - X(1));
  const text = (t: string, mat: string, d: number, y: number, h: number, w: number, stroke: number): void =>
    sideDecal(m, b, X, s, mat, strokeText(t, -strokeWidth(t, w, w * 0.3) / 2, y, h, w, w * 0.3, false, stroke).map(([u, v]): Pt => [L(d) - dir * s * u, v]), 0.005);
  /** A rod standing off the side between two heights, with its two feet: a grab rail. */
  const rail = (mat: string, d: number, y0: number, y1: number, off = 0.05): void => {
    const x = X(L(d)), z = (y: number, k: number): number => sideAt(b, 0, y, s).z + s * k;
    m.rod(mat, [x, y0, z(y0, off)], [x, y1, z(y1, off)], 0.013, 5, false);
    for (const y of [y0 + 0.01, y1 - 0.01]) m.rod("white", [x, y, z(y, off)], [x, y, z(y, -0.01)], 0.017, 4, false);
  };

  m.scope("transoms", () => {
    // the drop light's bars: one across the middle, one under the frame's head
    for (const [i, [a, e]] of WINDOWS.entries()) {
      if (e - a < 1) continue;
      const low = i === 0;
      put("white", rect(a + 0.05, e - 0.05, low ? 2.18 : 2.43, low ? 2.2 : 2.45), 0.016);
      put("white", rect(a + 0.05, e - 0.05, low ? 2.53 : 2.755, low ? 2.55 : 2.775), 0.016);
    }
  });
  m.scope("single door", () => {
    const [a, e] = SINGLE_DOOR, top = 3.03;
    for (const q of [rect(a, a + 0.012, LINE + 0.02, top - 0.12), rect(e - 0.012, e, LINE + 0.02, top - 0.12), rect(a + 0.12, e - 0.12, top - 0.012, top)]) put("seam", q, 0.004);
    for (const [k, d] of [[1, a], [-1, e]] as const) put("seam", [[d, top - 0.12], [d + k * 0.012, top - 0.12], [d + k * 0.125, top - 0.012], [d + k * 0.12, top]], 0.004);
    put("glass", round(TIPS - 5.3, TIPS - 4.85, 2.05, 2.91, 0.12), 0.006);
    // the step sunk in at its foot over a white sill
    put("blueDark", rect(TIPS - 5.4, TIPS - 4.9, LINE + 0.004, 1.13), 0.0045);
    panel("white", TIPS - 5.4, TIPS - 4.9, FOOT + 0.01, LINE, 0.02, 0.03);
    rail("frameLight", e + 0.12, 1.75, 2.42);
    panel("frameLight", e - 0.16, e - 0.13, 1.85, 2.0, 0.03, 0.03);
  });
  m.scope("trailing cab's rear leaf", () => {
    const [a, e] = [TIPS - 2.82, TIPS - 2.2];
    for (const q of [rect(a, a + 0.01, LINE + 0.01, 3.03), rect(a, e, 3.03, 3.04)]) put("seam", q, 0.004);
    put("glass", round(TIPS - 2.6, TIPS - 2.36, 2.05, 2.88, 0.1), 0.006);
    for (const y of [1.25, 2.8]) panel("blue", a - 0.02, a + 0.03, y - 0.055, y + 0.055, 0.03, 0.03);
  });
  m.scope("grab rails", () => {
    for (const d of [2.36, TIPS - 2.3]) rail("frameLight", d, 1.72, 2.36);
    for (const d of [DOOR[0] - 0.1, DOOR[1] + 0.1]) rail("frameLight", d, 1.75, 2.3);
  });
  m.scope("door sill", () => {
    // the red line runs lower beside the double door: a leaf of the side hanging below its foot, the line along its edge
    const mid = (DOOR[0] + DOOR[1]) / 2, w = (DOOR[1] - DOOR[0]) / 2 + 0.02, low = 0.095;
    const slab = (mat: string, p: readonly Pt[]): void => {
      m.slab(mat, p.map(([d, y]): Vec3 => [X(L(d)), y, s * (HALF_W + 0.006)]), [0, 0, -s * 0.03]);
    };
    for (const k of [1, -1]) {
      const at = (u: number): number => mid + k * u;
      const q = (mat: string, p: readonly Pt[]): void => slab(mat, p.map(([u, y]): Pt => [at(u), y]));
      q("blue", [[1.35, LINE], [1.35, LINE - low], [2.0, LINE]]);
      q("red", [[1.35, LINE - low], [1.35, FOOT - low], [2.0, FOOT], [2.0, LINE]]);
      q("blue", [[w, LINE], [w, LINE - low], [1.35, LINE - low], [1.35, LINE]]);
      q("red", [[w, LINE - low], [w, FOOT - low], [1.35, FOOT - low], [1.35, LINE - low]]);
    }
    slab("blueDark", rect(mid - w, mid + w, FOOT - low + 0.03, 0.945));
    m.slab("white", rect(mid - w, mid + w, FOOT - low, FOOT - low + 0.03).map(([d, y]): Vec3 => [X(L(d)), y, s * (HALF_W + 0.02)]), [0, 0, -s * 0.05]);
    // the head's rain strip
    panel("blue", DOOR[0] - 0.04, DOOR[1] + 0.04, 3.0, 3.02, 0.02, 0.03);
  });
  m.scope("lettering", () => {
    for (const d of [DOOR[0] - 0.42, DOOR[1] + 0.32]) text("3", "white", d, 2.63, 0.2, 0.09, 0.034);
    text("BCD 41", "white", 2.72, 1.03, 0.075, 0.045, 0.012);
    // the destination strips over the trailing windows and the grey data panel
    for (const [a, e] of WINDOWS.slice(6, 10)) put("white", rect((a + e) / 2 - 0.2, (a + e) / 2 + 0.2, 2.935, 2.965), 0.004);
    for (const [y, h] of [[1.06, 0.05], [1.125, 0.03]] as const) put("silver", rect(23.02, 23.32, y, y + h), 0.004);
  });
}

// ---------------------------------------------------------------------------
// the skirt between the bogies

/** The skirt's section, [y, z]: bulging out under the side, upright to its knee, from there slanting in under the floor. */
export const SKIRT_SECTION: Pt[] = [[FOOT - 0.002, 1.355], [0.89, 1.375], [0.83, 1.384], [0.76, 1.384], [0.69, 1.372], [0.63, 1.342], [0.5, 1.25], [0.38, 1.16], [0.295, 1.085]];
/** Its end beside a bogie by height, behind the nearer tip: the upper edge curves down over a rounded corner, the slanted part rakes away from the wheels. */
export const SKIRT_END: Pt[] = [[0.295, 6.72], [0.38, 6.6], [0.5, 6.45], [0.63, 6.32], [0.69, 6.29], [0.76, 6.29], [0.83, 6.33], [0.89, 6.43], [FOOT - 0.002, 6.62]];

export function skirt(m: MeshBuilder, X: At): void {
  const L: At = (d) => X(d - JOIN);
  const sec = [...SKIRT_SECTION].reverse();
  const ends = (y: number): Pt => [lerp(SKIRT_END, y), TIPS - lerp(SKIRT_END, y)];
  const from = (p: Vec3): Vec3 => [p[0], 0.72, 0];
  for (const s of [1, -1]) m.scope(s > 0 ? "right" : "left", () => {
    m.scope("side", () => skin(m, "silver", SKIRT_SECTION.map(([y, z]) => ends(y).map((d): Vec3 => [L(d), y, s * z])), from));
    /** A strip on the skirt from (d0, y0) up to (d1, y1), w long. */
    const strip = (mat: string, d0: number, y0: number, d1: number, y1: number, w: number, proud: number): void => {
      const ys = [y0, ...sec.map(([y]) => y).filter((y) => y > y0 + 0.004 && y < y1 - 0.004), y1];
      skin(m, mat, ys.map((y) => [0, w].map((t): Vec3 => [L(d0 + ((d1 - d0) * (y - y0)) / (y1 - y0) + t), y - (y < 0.63 ? proud * 0.6 : 0), s * (lerp(sec, y) + proud)])), from);
    };
    m.scope("straps", () => {
      // the latches hanging from the upper edge
      for (let d = 7.0; d < TIPS - 6.9; d += 1.23) if (Math.abs(d - 13.265) > 0.9) strip("silverDark", d, 0.72, d, 0.9, 0.02, 0.008);
    });
    m.scope("louvres", () => {
      // the slanted part's panels of slanting slats, a clear strip between two of them
      for (const [a, n] of [[7.15, 5], [14.6, 3]] as const) for (let i = 0; i < n; i++) {
        const d = a + i * 0.94;
        strip("recess", d, 0.36, d + 0.3, 0.6, 0.62, 0.003);
        for (let k = 0; k < 3; k++) strip("silverDark", d + 0.03 + k * 0.2, 0.36, d + 0.33 + k * 0.2, 0.6, 0.115, 0.012);
      }
    });
    m.scope("steps", () => {
      // the treads at the double door
      const [a, e] = [Math.min(L(DOOR[0]), L(DOOR[1])), Math.max(L(DOOR[0]), L(DOOR[1]))];
      block(m, "white", a, e, 0.65, 0.69, ...side(s, 1.3, 1.45));
    });
  });
  const [y, z] = SKIRT_SECTION[SKIRT_SECTION.length - 1]!, [a, e] = ends(y);
  m.scope("floor", () => skin(m, "silverDark", [[[L(a), y, -z], [L(a), y, z]], [[L(e), y, -z], [L(e), y, z]]], (p) => [p[0], y + 1, p[2]]));
  m.scope("bulkheads", () => {
    for (const k of [0, 1]) skin(m, "recess", SKIRT_SECTION.map(([yy, zz]) => [-1, 1].map((s): Vec3 => [L(ends(yy)[k]!), yy, s * (zz - 0.004)])), (p) => [p[0] + (L(1) - L(0)) * (k ? -1 : 1), p[1], p[2]]);
  });
}

// ---------------------------------------------------------------------------
// the roof

/** The small hooded ventilators along the crown, and the round exhausts beside it: [d, side]. */
export const VENTS = [4.85, 7.95, 11.2, 13.3, 15.35, 20.05, 22.5];
export const EXHAUSTS: ReadonlyArray<readonly [number, number]> = [[12.07, 1], [14.47, 1], [12.07, -1]];

export function roof(m: MeshBuilder, b: SliceBody, X: At): void {
  const L: At = (d) => d - JOIN;
  const over = (d: number, z: number): number => crownPoint(b, L(d), Math.abs(z))[1];
  for (const d of VENTS) m.scope("ventilator", () => {
    const y = over(d, 0), x = X(L(d));
    m.loft("roofG", ngon(8, 0.26, 0, x, 0), y - 0.03, ngon(8, 0.1, 0, x, 0), y + 0.07);
    m.loft("roofG", ngon(8, 0.1, 0, x, 0), y + 0.07, ngon(8, 0.065, 0, x, 0), y + 0.145);
  });
  for (const [d, s] of EXHAUSTS) m.scope("exhaust", () => {
    const z = s * 0.98, y = over(d, z), x = X(L(d));
    m.prism("roofG", ngon(10, 0.24, 0, x, z), y - 0.1, y + 0.03);
    m.prism("exhaustPipe", ngon(10, 0.2, 0, x, z), y + 0.03, y + 0.06);
    m.loft("roofShade", ngon(10, 0.29, 0, x, z), y + 0.06, ngon(10, 0.2, 0, x, z), y + 0.095);
    if (s > 0) m.emit("smoke", [x, y + 0.095, z], 0.08);
  });
  m.scope("whistles", () => {
    for (const d of [2.95, TIPS - 2.95]) { const y = over(d, 0); m.prism("roofG", ngon(8, 0.04, 0, X(L(d)), 0), y - 0.02, y + 0.09); m.loft("roofG", ngon(8, 0.055, 0, X(L(d)), 0), y + 0.09, ngon(8, 0.02, 0, X(L(d)), 0), y + 0.14); }
  });
}

// ---------------------------------------------------------------------------
// the bogies: outside frames open to view, an upper beam with round holes under the body, a low cradle round
// each axle box with a coil and a slanting damper outboard of it, two swing links in the middle

function wheelset(m: MeshBuilder, x: number): void {
  m.scope("wheelset", () => {
    const axle = ngon(8, 0.08, 0, x, WHEEL_R);
    m.sweep("steel", "z", axle, -0.9, axle, 0.9);
    for (const s of [-1, 1]) {
      extrude(m, "steel", "z", ngon(16, WHEEL_R, 0, x, WHEEL_R), side(s, 0.665, 0.8));
      spot(m, "wheel", x, WHEEL_R, WHEEL_R * 0.84, 12, s, 0.803);
    }
  });
}

/** A flat round mark at (x, y) facing out on side s, z out from the middle. */
function spot(m: MeshBuilder, mat: string, x: number, y: number, r: number, k: number, s: number, z: number): void {
  const q = ngon(k, r, 0, x, y), tris: Vec3[] = [];
  for (let i = 1; i + 1 < k; i++) for (const p of [q[0]!, q[i]!, q[i + 1]!]) tris.push([p[0], p[1], s * z]);
  m.facets(mat, tris, [0, 0, s]);
}

/** One side of the bogie at x. */
function frameSide(m: MeshBuilder, x: number, s: number): void {
  // the bogie's end toward its cab
  const cab = Math.sign(x);
  const poly = (mat: string, pts: readonly Pt[], z0: number, z1: number): void => extrude(m, mat, "z", pts.map(([u, y]): Pt => [x + u, y]), side(s, z0, z1));
  m.scope("upper beam", () => {
    poly("frame", [[-2.42, 0.66], [2.42, 0.66], [2.42, 0.88], [-2.42, 0.88]], 1.06, 1.16);
    poly("frameEdge", [[-2.42, 0.64], [2.42, 0.64], [2.42, 0.66], [-2.42, 0.66]], 1.04, 1.21);
    for (const k of [-1, 1]) for (const u of [0.75, 1.02, 1.29, 1.56, 1.83, 2.1]) spot(m, "recess", x + k * u, 0.775, 0.075, 8, s, 1.163);
    for (const k of [-1, 1]) poly("frameEdge", [[k * 2.42 - 0.03, 0.5], [k * 2.42 + 0.03, 0.5], [k * 2.42 + 0.03, 0.9], [k * 2.42 - 0.03, 0.9]], 1.05, 1.24);
  });
  for (const k of [-1, 1]) m.scope("cradle", () => {
    const c = k * HALF, at = (u: number): number => c + k * u;
    // u outward from the axle: the low arm from the swing link down under the axle box, its flanged lower edge, the outer end up to the damper's foot
    const web = (pts: readonly Pt[]): void => { for (const z of [1.15, 1.08]) m.facets("frame", fan(pts).map(([u, y]): Vec3 => [x + u, y, s * z]), [0, 0, z > 1.1 ? s : -s]); };
    web([[at(-0.98), 0.46], [at(-0.3), 0.2], [at(-0.3), 0.36], [at(-0.98), 0.62]]);
    web([[at(-0.3), 0.2], [at(0.36), 0.2], [at(0.36), 0.33], [at(-0.3), 0.36]]);
    web([[at(0.36), 0.2], [at(0.72), 0.31], [at(0.72), 0.4], [at(0.36), 0.33]]);
    poly("frameEdge", [[at(-1.0), 0.44], [at(-0.3), 0.172], [at(-0.3), 0.2], [at(-1.0), 0.47]], 1.02, 1.2);
    poly("frameEdge", [[at(-0.3), 0.172], [at(0.36), 0.172], [at(0.36), 0.2], [at(-0.3), 0.2]], 1.02, 1.2);
    poly("frameEdge", [[at(0.36), 0.172], [at(0.74), 0.285], [at(0.74), 0.31], [at(0.36), 0.2]], 1.02, 1.2);
    m.scope("axle box", () => {
      const ax = x + c;
      extrude(m, "frame", "z", ngon(10, 0.2, 0, ax, WHEEL_R), side(s, 0.86, 1.19));
      extrude(m, "frameEdge", "z", ngon(8, 0.1, 0, ax, WHEEL_R), side(s, 1.19, 1.215));
      for (let i = 0; i < 6; i++) { const t = (Math.PI * (i + 0.5)) / 3; spot(m, "bolt", ax + 0.155 * Math.cos(t), WHEEL_R + 0.155 * Math.sin(t), 0.022, 4, s, 1.193); }
      poly("frame", [[c - 0.12, 0.2], [c + 0.12, 0.2], [c + 0.15, 0.34], [c - 0.15, 0.34]], 1.0, 1.16);
    });
    coil(m, "spring", x + at(0.4), s * 1.13, 0.33, 0.655, 0.135, 2, 7);
    // both of a bogie's dampers slant the same way: the top toward the cab
    m.scope("damper", () => {
      const [t, f] = cab === k ? [1.16, 0.74] : [0.4, 0.8], p: Vec3 = [x + at(t), 0.67, s * 1.2], q: Vec3 = [x + at(f), 0.27, s * 1.2];
      m.rod("damper", p, q, 0.058, 7);
      m.rod("frame", [q[0], q[1], s * 1.1], [q[0], q[1], s * 1.27], 0.05, 5);
    });
  });
  m.scope("swing links", () => {
    for (const k of [-1, 1]) {
      const u = k * 0.46;
      poly("frameEdge", [[u - 0.05, 0.33], [u + 0.05, 0.33], [u + 0.05, 0.83], [u - 0.05, 0.83]], 1.17, 1.23);
      for (const y of [0.33, 0.83]) extrude(m, "frame", "z", ngon(8, 0.09, 0, x + u, y), side(s, 1.05, 1.25));
    }
    // the brake cylinder and its bracket between them
    poly("frame", [[-0.3, 0.66], [0.3, 0.66], [0.3, 0.86], [-0.3, 0.86]], 1.16, 1.26);
    poly("frameEdge", [[-0.26, 0.44], [0.26, 0.44], [0.3, 0.52], [-0.3, 0.52]], 1.02, 1.22);
    poly("frame", [[-0.42, 0.36], [0.42, 0.36], [0.42, 0.44], [-0.42, 0.44]], 1.0, 1.12);
  });
}

export function bogie(m: MeshBuilder, x: number): void {
  for (const k of [-1, 1]) wheelset(m, x + k * HALF);
  m.scope("frame", () => {
    for (const s of [-1, 1]) m.scope(s > 0 ? "right" : "left", () => frameSide(m, x, s));
    block(m, "under", x - 0.85, x + 0.85, 0.3, 0.86, -0.6, 0.6);
    for (const u of [-0.55, 0.55]) block(m, "frame", x + u - 0.1, x + u + 0.1, 0.42, 0.7, -1.06, 1.06);
  });
}

/** Under a cab, X the map from d behind its tip: the footstep below the cab door on its hangers, the guard irons ahead of the wheels. */
export function cabStep(m: MeshBuilder, X: At): void {
  const box = (mat: string, d0: number, d1: number, y0: number, y1: number, s: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, ...side(s, z0, z1));
  for (const s of [1, -1]) {
    box("silverDark", 1.5, 2.85, 0.585, 0.61, s, 1.17, 1.4);
    box("white", 1.5, 2.85, 0.585, 0.615, s, 1.4, 1.42);
    for (const d of [1.62, 2.74]) box("frameEdge", d, d + 0.06, 0.61, FOOT + 0.004, s, 1.24, 1.32);
    m.rod("frameEdge", [X(1.5), 0.68, s * 0.95], [X(1.33), 0.24, s * 0.95], 0.04, 5);
    box("guard", 1.04, 1.34, 0.21, 0.25, s, 0.74, 1.0);
  }
}
