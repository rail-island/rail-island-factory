// The Renfe Civia's cars behind the nose (esCiviaNose.ts): the grey roof with its louvred fairings and
// the air conditioning, what stands on the sides round the doors, the low-floor A3 car's low door, the
// skirt's panels and the running gear. See docs/models/spain-trains.md.
//
// Measured through the nose's cameras (d behind the tip, `tip`): door centres 9.72 and 17.85, the leaves
// 1.6 m over both, their foot y 1.23 on a white step box down to y 0.94; the display d 13.8 - 15.0 over the
// second window y 2.99 - 3.26; "076 M" d 4.5 - 3.9, "renfe" d 5.95 - 5.25; the fairing's hood d 2.83 y 3.73 to
// d 3.55 y 4.02, louvres from d 4.2 to 21.8 round the air conditioning d 11.8 - 15.6; leading bogie d 5.6 (axle boxes 4.4 and 6.8).
// An intermediate car, d behind the joint ahead (the side drawing): door centres 4.725 and 13.025. The A3
// (drawing, photo-s02-149): the low floor round the first door, its windows down to the red line d 1.95 - 8.65,
// the leaves down to y 0.8.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import type { SliceBody } from "./sliceBody.ts";
import { openable, plugMove } from "./doors.ts";
import { strokeText } from "./strokeFont.ts";
import { extrude } from "./dieselParts.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { singleArm } from "./czElectricKit.ts";
import { decal, outline, paint, plaque } from "./esS130Car.ts";
import { RENFE_WIDTH, renfeLetters } from "./esRenfeMark.ts";
import { BAND, BODY, emblem, JOIN, LINES, SKIRT_W } from "./esCiviaNose.ts";

type At = (d: number) => number;
/** d behind the nose's tip to d behind the end car's body front; d behind an intermediate car's joint to d behind its body front. */
export const tip = (d: number): number => Math.round((d - JOIN) * 1e4) / 1e4;
export const GAP = 0.25;
export const mid = (d: number): number => Math.round((d - GAP) * 1e4) / 1e4;
const span = (a: number, b: number): [number, number] => [Math.min(a, b), Math.max(a, b)];
const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];

/** The kit body's section from the skirt's foot to the crown, [y, half width]. */
const SECTION: Pt[] = (() => {
  const q = 2 / BODY.roofPower, out: Pt[] = [[BODY.B, BODY.W * SKIRT_W.wl], [BODY.A, BODY.W * SKIRT_W.wa], [BODY.Y, BODY.W], [BODY.S, BODY.W * BODY.lean]];
  for (let k = 1; k <= BODY.arc; k++) { const a = (k / BODY.arc) * (Math.PI / 2); out.push([BODY.S + (BODY.C - BODY.S) * Math.sin(a) ** q, BODY.W * BODY.lean * Math.max(0, Math.cos(a)) ** q]); }
  return out;
})();

/** The doors: centres, half the width of the two leaves, sill and head. */
export const DOORS = { end: [tip(9.72), tip(17.85)], middle: [mid(4.725), mid(13.025)], half: 0.8, y: [1.23, 3.27] } as const;
/** The low-floor car's low door: its foot; the low windows' sill and their reach round it. */
export const LOW = { foot: 0.8, sill: 1.645, from: mid(1.95), to: mid(8.65) } as const;
/** The pantographs over the A3's two ends, d behind its body's front end and ahead of its rear end. */
export const PANTO_D = 1.75;

// ---------------------------------------------------------------------------
// the roof

/** Half the fairings' section [y, z] over the roof, from its foot up the louvred side to the flat top. */
const HOOD: readonly Pt[] = [[3.71, 1.13], [4.0, 0.985], [4.07, 0.86], [4.09, 0]];

/** The fairing between d0 and d1: louvred sides (or smooth), closed ends; `nose` lays its front down over the cab roof like a bonnet. */
function fairing(m: MeshBuilder, X: At, d0: number, d1: number, nose: boolean): void {
  const e = Math.sign(X(0) - X(1));
  /** The stations: d, the share of the height, the share of the width. */
  const st: ReadonlyArray<readonly [number, number, number]> = nose
    ? [[tip(2.98), 0.1, 0.84], [tip(3.2), 0.52, 0.89], [tip(3.46), 0.84, 0.95], [tip(3.78), 0.97, 0.99], [d0, 1, 1]]
    : [[d0, 1, 1]];
  const at = (q: readonly [number, number, number], j: number, s: number): Vec3 => { const p = HOOD[j]!; return [X(q[0]), HOOD[0]![0] + (p[0] - HOOD[0]![0]) * q[1], s * p[1] * q[2]]; };
  const last: readonly [number, number, number] = [d1, 1, 1], first = st[0]!;
  m.scope("fairing", () => {
    for (const s of [1, -1]) {
      for (let i = 0; i + 1 < st.length; i++) for (let j = 0; j + 1 < HOOD.length; j++) {
        const a = at(st[i]!, j, s), b = at(st[i + 1]!, j, s), c = at(st[i + 1]!, j + 1, s), q = at(st[i]!, j + 1, s);
        m.facets("fairing", [a, b, c, a, c, q], [e * 0.4, 1, s * (j === 0 ? 1 : 0.2)]);
      }
      const from = st[st.length - 1]!;
      for (let j = 0; j + 1 < HOOD.length; j++) {
        const a = at(from, j, s), b = at(last, j, s), c = at(last, j + 1, s), q = at(from, j + 1, s);
        m.facets(j === 0 ? "slot" : "fairing", [a, b, c, a, c, q], [0, 1, s * (j === 0 ? 1 : 0.2)]);
      }
      // the light slats standing off the dark side
      const [f, g] = [HOOD[0]!, HOOD[1]!], n: Pt = [(f[1] - g[1]) / Math.hypot(g[0] - f[0], f[1] - g[1]), (g[0] - f[0]) / Math.hypot(g[0] - f[0], f[1] - g[1])];
      for (let k = 0; k < 6; k++) {
        const p = (t: number, out: number): Pt => [f[0] + (g[0] - f[0]) * t + n[0] * out, f[1] + (g[1] - f[1]) * t + n[1] * out];
        const lo = p((k + 0.32) / 6, 0.022), hi = p((k + 0.98) / 6, 0.006);
        m.facets("louvre", [[X(d0 + 0.03), lo[0], s * lo[1]], [X(d1 - 0.03), lo[0], s * lo[1]], [X(d1 - 0.03), hi[0], s * hi[1]], [X(d0 + 0.03), lo[0], s * lo[1]], [X(d1 - 0.03), hi[0], s * hi[1]], [X(d0 + 0.03), hi[0], s * hi[1]]], [0, 0.5, s]);
      }
    }
    // the ends down to the roof
    const wall = (q: readonly [number, number, number], n: number): void => {
      const foot: Vec3 = [X(q[0]), HOOD[0]![0], 0], fan: Vec3[] = [];
      for (const s of [1, -1]) for (let j = 0; j + 1 < HOOD.length; j++) fan.push(foot, at(q, j, s), at(q, j + 1, s));
      m.facets("fairing", fan, [n, 0, 0]);
    };
    if (!nose) wall(first, e);
    wall(last, -e);
    // the joints between the top's panels
    const run = d1 - d0, parts = Math.max(1, Math.round(run / 1.9));
    for (let i = 1; i < parts; i++) for (const s of [1, -1]) {
      const a = X(d0 + (run * i) / parts - 0.012), b = X(d0 + (run * i) / parts + 0.012), z = s * HOOD[2]![1];
      m.facets("slot", [[a, 4.073, z], [b, 4.073, z], [b, 4.093, 0], [a, 4.073, z], [b, 4.093, 0], [a, 4.093, 0]], [0, 1, 0]);
    }
  });
}

/** The air conditioning between two fairings: pale sloping sides with dark grilles, two fans on its top. */
function airConditioning(m: MeshBuilder, X: At, d0: number, d1: number): void {
  const e = Math.sign(X(0) - X(1)), sec: readonly Pt[] = [[3.71, 1.16], [4.13, 0.97], [4.2, 0.8], [4.215, 0]];
  const P = (d: number, j: number, s: number): Vec3 => [X(d), sec[j]![0], s * sec[j]![1]];
  m.scope("air conditioning", () => {
    for (const s of [1, -1]) {
      for (let j = 0; j + 1 < sec.length; j++) m.facets("acGrey", [P(d0, j, s), P(d1, j, s), P(d1, j + 1, s), P(d0, j, s), P(d1, j + 1, s), P(d0, j + 1, s)], [0, 1, s * (j === 0 ? 1 : 0.2)]);
      // its grilles: two wide ones and a small one
      const L = d1 - d0, on = (d: number, t: number, out: number): Vec3 => { const a = sec[0]!, b = sec[1]!, l = Math.hypot(b[0] - a[0], a[1] - b[1]); return [X(d), a[0] + (b[0] - a[0]) * t + ((a[1] - b[1]) / l) * out, s * (a[1] + (b[1] - a[1]) * t + ((b[0] - a[0]) / l) * out)]; };
      const quad = (mat: string, a: number, b: number, t0: number, t1: number, out: number): void => m.facets(mat, [on(a, t0, out), on(b, t0, out), on(b, t1, out), on(a, t0, out), on(b, t1, out), on(a, t1, out)], [0, 0.5, s]);
      for (const [a, b] of [[0.06, 0.3], [0.38, 0.62], [0.72, 0.94]] as const) {
        quad("slot", d0 + a * L, d0 + b * L, 0.2, 0.84, 0.003);
        for (let k = 1; k < 4; k++) quad("louvre", d0 + a * L, d0 + b * L, 0.2 + 0.16 * k - 0.03, 0.2 + 0.16 * k + 0.03, 0.008);
      }
    }
    for (const [d, n] of [[d0, e], [d1, -e]] as const) {
      const foot: Vec3 = [X(d), sec[0]![0], 0], fan: Vec3[] = [];
      for (const s of [1, -1]) for (let j = 0; j + 1 < sec.length; j++) fan.push(foot, P(d, j, s), P(d, j + 1, s));
      m.facets("acGrey", fan, [n, 0, 0]);
    }
    for (const t of [0.28, 0.72]) {
      const x = X(d0 + (d1 - d0) * t);
      m.prism("acGrey", ngon(14, 0.52, 0, x, 0), 4.19, 4.235);
      m.cap("slot", ngon(14, 0.44, 0, x, 0), 4.238, true);
    }
  });
}

/** The plinth under a pantograph and its gear: posts, the breaker, the cable. */
function plinth(m: MeshBuilder, x: number): void {
  m.scope("plinth", () => {
    block(m, "roofG", x - 1.55, x + 1.55, BODY.C - 0.12, BODY.C + 0.05, -0.85, 0.85);
    for (const s of [1, -1]) block(m, "gear", x - 1.2, x + 1.2, BODY.C - 0.1, BODY.C + 0.16, ...side(s, 0.86, 1.0));
  });
}
/** Under the raised pantograph (the kit's own arm at x): its plinth; the folded one over the car's other end. */
export function civiaPantographs(m: MeshBuilder, x: number, length: number): void {
  plinth(m, x);
  const x2 = x - (length - 2 * PANTO_D);
  m.scope("rear pantograph", () => {
    plinth(m, x2);
    singleArm(m, { xc: x2, roofY: BODY.C + 0.05, baseY: BODY.C + 0.3, h: -1, raised: false });
  });
}

// ---------------------------------------------------------------------------
// the sides

/** Letters or marks on side s, u along the reading direction over `w` metres from d. */
function mark(m: MeshBuilder, X: At, s: number, mat: string, tris: readonly Pt[], d: number, w: number, y: number, proud = 0.005): void {
  // the +Z side reads toward the front (+X)
  const back = s * Math.sign(X(0) - X(1)) < 0;
  decal(m, SECTION, X, s, mat, tris.map(([u, v]): Pt => [back ? d + u : d + w - u, y + v]), proud);
}

/** Round a door: the head's and the leaves' seams, the white step box between its dark brackets, the button, the stickers. */
function doorway(m: MeshBuilder, X: At, s: number, d: number, low: boolean): void {
  const { half, y } = DOORS, y0 = low ? LOW.foot : y[0];
  if (low) outline(m, SECTION, X, s, "slot", plaque(d - half - 0.02, d + half + 0.02, y0 - 0.012, y[1] + 0.03, 0.05), 0.016, 0.004);
  if (low) {
    block(m, "steel", ...span(X(d - half), X(d + half)), LOW.foot - 0.06, LOW.foot - 0.016, ...side(s, 1.36, 1.475));
    return;
  }
  block(m, "white", ...span(X(d - 0.66), X(d + 0.66)), 0.94, y[0] - 0.02, ...side(s, 1.36, 1.505));
  for (const k of [-1, 1]) block(m, "gear", ...span(X(d + k * 0.67), X(d + k * 0.8)), 0.8, 1.03, ...side(s, 1.36, 1.49));
}

/** The low door's two leaves down to the low floor, a tall pane in each: slides like the kit's own doors. */
export function lowDoor(m: MeshBuilder, _b: SliceBody, X: At, s: number, d0: number, d1: number, i: number): boolean {
  if (i > 1) return false;
  const slide = i === 0 ? -1 : 1, dx = X(d0 + slide * (d1 - d0)) - X(d0), a = d0 + 0.012, b = d1 - 0.012, y1 = DOORS.y[1] - 0.02;
  openable(m, (mm, o) => mm.moved(plugMove(o, s, dx), () => {
    mm.scope("leaf", () => {
      paint(mm, SECTION, X, s, "white", rect(a, b, LOW.foot, LOW.sill), 0.012);
      paint(mm, SECTION, X, s, "bandG", rect(a, b, LOW.sill, BAND[1]), 0.012);
      paint(mm, SECTION, X, s, "white", rect(a, b, BAND[1], y1), 0.012);
      // the meeting edge
      const e = slide > 0 ? d0 : d1 - 0.014;
      paint(mm, SECTION, X, s, "slot", rect(e, e + 0.014, LOW.foot, y1), 0.017);
    });
    mm.scope("glass", () => paint(mm, SECTION, X, s, "glass", plaque(d0 + 0.17, d1 - 0.17, 1.75, 2.76, 0.05), 0.017));
  }));
  return true;
}

export type CarKind = "end" | "low" | "high";

/** What is painted and fixed on one side of a car. */
function sideMarks(m: MeshBuilder, X: At, s: number, kind: CarKind, L: number, set: string): void {
  const doors = kind === "end" ? DOORS.end : DOORS.middle, at = kind === "end" ? tip : mid;
  doors.forEach((d, i) => m.scope(`doorway ${i + 1}`, () => {
    const low = kind === "low" && i === 0;
    doorway(m, X, s, d, low);
    // the red plate between the panes, the white strip beside the meeting edge
    paint(m, SECTION, X, s, "red", rect(d - 0.075, d + 0.075, low ? 1.67 : 2.02, low ? 1.87 : 2.24), 0.019);
    if (!low) paint(m, SECTION, X, s, "white", rect(d + 0.1, d + 0.145, 2.35, 2.75), 0.019);
    paint(m, SECTION, X, s, "slot", plaque(d - 0.035, d + 0.035, low ? 1.4 : 1.8, low ? 1.52 : 1.92, 0.015), 0.019);
    // the wheelchair sign and the grey pram sign of the low door
    if (low) for (const k of [-1, 1]) paint(m, SECTION, X, s, k < 0 ? "sign" : "recess", rect(d + k * 0.45 - 0.08, d + k * 0.45 + 0.08, 1.33, 1.49), 0.017);
  }));
  m.scope("side marks", () => {
    paint(m, SECTION, X, s, "gutter", rect(0, L, LINES.gutter - 0.03, LINES.gutter - 0.004), 0.005);
    // the slim dark joints between the panes of the band
    const seams = kind === "end" ? [5.35, 7.1, 12.1, 13.75, 15.4, 20.0].map(at) : kind === "high" ? [2.1, 7.2, 8.9, 10.6, 15.6].map(at) : [mid(10.4), mid(15.6)];
    for (const d of seams) paint(m, SECTION, X, s, "slot", rect(d - 0.012, d + 0.012, BAND[0] + 0.04, BAND[1] - 0.04), 0.014);
    if (kind === "low") for (const d of [mid(2.9), mid(7.1)]) paint(m, SECTION, X, s, "slot", rect(d - 0.012, d + 0.012, LOW.sill + 0.04, BAND[1] - 0.04), 0.014);
    // the set's number and the letter behind it
    const y = 3.06, d = kind === "end" ? at(3.92) : at(0.45);
    const w = 0.62, digits = strokeText(set, 0, 0, 0.15, 0.09, 0.045, false, 0.024), letter = strokeText(kind === "end" ? "M" : "R", 0.44, 0, 0.15, 0.12, 0, false, 0.024);
    mark(m, X, s, "numRed", digits, d, w, y);
    mark(m, X, s, "numYellow", letter, d, w, y);
    // the display over the windows, the emblems beside the doors
    const show = kind === "end" ? at(14.4) : at(9.9);
    paint(m, SECTION, X, s, "slot", rect(show - 0.56, show + 0.56, 2.985, 3.26), 0.005);
    paint(m, SECTION, X, s, "display", rect(show - 0.52, show + 0.52, 3.015, 3.23), 0.009);
    for (const q of kind === "end" ? [at(13.6), at(20.4)] : [at(9.0), at(3.0)]) mark(m, X, s, "red", emblem(0.095), q, 0, 3.12);
    if (kind === "end") { const k = 0.7 / RENFE_WIDTH; mark(m, X, s, "logo", renfeLetters(0.22, 0.9).map((p): Pt => [(p[0] + 0.18 * p[1]) * k, p[1] * k]), at(5.25), 0.7, 3.07); }
    // the hatch by the joint over its bogie
    for (const q of kind === "end" ? [L - 0.45] : [0.45, L - 0.45]) outline(m, SECTION, X, s, "seam", plaque(q - 0.11, q + 0.11, 1.08, 1.26, 0.03), 0.01, 0.004);
  });
  m.scope("skirt panels", () => {
    // louvres beside the doors, the slim joints between the skirt's plates
    const louvres = kind === "end" ? [at(8.1), at(16.4)] : [at(6.4), at(11.4)];
    for (const q of louvres) {
      paint(m, SECTION, X, s, "skirtLine", rect(q - 0.32, q + 0.32, 0.665, 0.925), 0.004);
      for (let k = 0; k < 4; k++) paint(m, SECTION, X, s, "slot", rect(q - 0.28, q + 0.28, 0.69 + 0.06 * k, 0.72 + 0.06 * k), 0.008);
    }
    for (const q of kind === "end" ? [10.8, 12.4, 14.2, 15.8, 19.0].map(at) : [3.2, 7.4, 8.9, 10.3, 14.4].map(at)) paint(m, SECTION, X, s, "skirtLine", rect(q - 0.006, q + 0.006, BODY.B + 0.02, BODY.A - 0.01), 0.004);
  });
}

/** The dark belly between the bogies' openings. */
function underfloor(m: MeshBuilder, X: At, from: number, to: number): void {
  m.scope("underfloor", () => {
    const w = 1.33, y = BODY.B + 0.002, lo = 0.33;
    m.slab("under", [[X(from), y, w], [X(to), y, w], [X(to - 0.25), lo, w - 0.02], [X(from + 0.25), lo, w - 0.02]], [0, 0, -2 * w + 0.02]);
  });
}

/** Everything the series kit leaves to the Civia on a car; `reach` half the skirt's opening over a bogie. */
export function civiaFittings(m: MeshBuilder, X: At, kind: CarKind, car: { length: number; trucks: readonly number[] }, reach: number, set: string): void {
  const L = car.length;
  m.scope("roof equipment", () => {
    if (kind === "end") {
      fairing(m, X, tip(4.2), tip(11.75), true);
      airConditioning(m, X, tip(11.8), tip(15.6));
      fairing(m, X, tip(15.65), L - 0.2, false);
    } else {
      const a = kind === "low" ? 3.45 : 0.2, c = L / 2;
      fairing(m, X, a, c - 1.55, false);
      airConditioning(m, X, c - 1.5, c + 1.5);
      fairing(m, X, c + 1.55, L - a, false);
    }
  });
  for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => sideMarks(m, X, s, kind, L, set));
  underfloor(m, X, car.trucks[0]! + reach + 0.004, car.trucks[1]! - reach - 0.004);
  // the A3's skirt hangs lower round its low floor
  if (kind === "low") m.scope("low skirt", () => m.slab("skirtG", [[X(mid(2.3)), BODY.B + 0.001, 1.388], [X(mid(8.9)), BODY.B + 0.001, 1.388], [X(mid(8.65)), 0.36, 1.37], [X(mid(2.55)), 0.36, 1.37]], [0, 0, -2.758]));
}

// ---------------------------------------------------------------------------
// the running gear

/** Half the 2.4 m between a bogie's axles, the 0.85 m wheels. */
export const BOGIE = { half: 1.2, r: 0.425 } as const;

/** A wheelset at x: the axle, the wheels with their brake discs. */
function wheelset(m: MeshBuilder, x: number): void {
  const { r } = BOGIE, N = 20, ay = r * Math.cos(Math.PI / N);
  m.scope("wheelset", () => {
    m.sweep("steel", "z", ngon(8, 0.09, 0, x, ay), -1.0, ngon(8, 0.09, 0, x, ay), 1.0);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, r, Math.PI / N, x, ay), side(s, 0.665, 0.8));
      extrude(m, "brakeDisc", "z", ngon(12, r * 0.78, 0, x, ay), side(s, 0.8, 0.82));
    }
  });
}
/** The axle box at x on side s, its arm toward the bogie's middle (`e` the way out), the coil spring over the arm, the upright damper. */
function axleBox(m: MeshBuilder, x: number, s: number, e: number): void {
  const ay = BOGIE.r;
  m.scope("axle box", () => {
    extrude(m, "axleBox", "z", ngon(8, 0.19, Math.PI / 8, x, ay), side(s, 0.9, 1.17));
    extrude(m, "steel", "z", ngon(10, 0.115, 0, x, ay), side(s, 1.17, 1.2));
    const arm: Ring = [[x - e * 0.62, 0.36], [x - e * 0.62, 0.5], [x - e * 0.1, 0.58], [x - e * 0.1, 0.31]];
    extrude(m, "axleBox", "z", e > 0 ? arm : [...arm].reverse(), side(s, 0.97, 1.12));
    for (const [y0, y1, r] of [[0.55, 0.62, 0.125], [0.62, 0.69, 0.105], [0.69, 0.78, 0.125]] as const) m.prism("coil", ngon(8, r, 0, x - e * 0.26, s * 1.05), y0, y1);
    m.rod("damper", [x - e * 0.0, 0.5, s * 1.23], [x, 0.93, s * 1.23], 0.045, 8);
    m.rod("axleBox", [x, 0.42, s * 1.23], [x, 0.52, s * 1.23], 0.055, 8);
  });
}
const FRAME_TOP: readonly Pt[] = [[0, 0.76], [0.5, 0.78], [0.78, 0.9], [BOGIE.half + 0.36, 0.88]], FRAME_LOW: readonly Pt[] = [[0, 0.4], [0.42, 0.42], [0.72, 0.68], [BOGIE.half + 0.36, 0.72]];
/** One side of the frame from its middle out over an axle. */
function frameSide(m: MeshBuilder, xc: number, s: number, e: number): void {
  const at = (p: readonly Pt[]): Ring => p.map(([x, y]): [number, number] => [xc + e * x, y]), t = at(FRAME_TOP), l = at(FRAME_LOW);
  if (e > 0) plate(m, "bogieFrame", t, l, ...side(s, 0.94, 1.12)); else plate(m, "bogieFrame", [...t].reverse(), [...l].reverse(), ...side(s, 0.94, 1.12));
}

/** A bogie: the frame dropping between the wheels, the coil springs and axle boxes outside them, the air spring, the pale upright dampers, the traction motors. */
export function drawBogie(m: MeshBuilder, xc: number): void {
  const { half } = BOGIE;
  for (const e of [-1, 1]) wheelset(m, xc + e * half);
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      for (const e of [-1, 1]) { frameSide(m, xc, s, e); axleBox(m, xc + e * half, s, e); }
      m.scope("suspension", () => {
        m.prism("rubberSpring", ngon(12, 0.27, 0, xc, s * 1.0), 0.76, 1.0);
        for (const q of [-0.42, 0.42]) { m.rod("damper", [xc + q, 0.46, s * 1.2], [xc + q, 0.97, s * 1.2], 0.05, 8); m.rod("steel", [xc + q, 0.8, s * 1.2], [xc + q, 1.02, s * 1.2], 0.028, 6); }
        m.rod("hose", [xc - 0.42, 0.6, s * 1.16], [xc - 0.75, 0.86, s * 1.17], 0.018, 4);
        m.rod("hose", [xc + 0.42, 0.6, s * 1.16], [xc + 0.75, 0.86, s * 1.17], 0.018, 4);
        block(m, "steel", xc - 0.12, xc + 0.12, 0.54, 0.64, ...side(s, 1.12, 1.135));
      });
    }
    for (const dx of [-0.3, 0.3]) block(m, "bogieFrame", xc + dx - 0.13, xc + dx + 0.13, 0.46, 0.74, -0.96, 0.96);
  });
  m.scope("motors", () => {
    for (const e of [-1, 1]) {
      const q = ngon(10, 0.22, 0, xc + e * (half - 0.5), 0.5), g = ngon(8, 0.26, 0, xc + e * half, BOGIE.r);
      m.sweep("axleBox", "z", q, -0.5, q, 0.36);
      m.sweep("bogieFrame", "z", g, 0.36, g, 0.52);
    }
  });
}

/** The one axle a lone car keeps at a joint: its half of the bogie, cut off clear of the car's end (`k` the way to the joint). */
export function drawLoneAxle(m: MeshBuilder, x: number, k: number): void {
  wheelset(m, x);
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      // from the axle back under the car
      const top: Ring = [[x - k * 0.62, 0.9], [x + k * 0.36, 0.9]], low: Ring = [[x - k * 0.62, 0.68], [x + k * 0.36, 0.72]];
      if (k > 0) plate(m, "bogieFrame", top, low, ...side(s, 0.94, 1.12)); else plate(m, "bogieFrame", [...top].reverse(), [...low].reverse(), ...side(s, 0.94, 1.12));
      axleBox(m, x, s, k);
      m.prism("rubberSpring", ngon(12, 0.2, 0, x - k * 0.42, s * 1.0), 0.9, 1.0);
    }
    block(m, "bogieFrame", ...span(x - k * 0.62, x - k * 0.5), 0.6, 0.88, -0.96, 0.96);
  });
}
