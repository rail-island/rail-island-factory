// The Prague Metro M1's cars behind the cab (pragueMetroM1Nose.ts): the layout of the sides, the doors, the marks on
// the sides, the roof's covers, the cases under the floor and the bogies.
//
// Measured with the nose's cameras (d behind the emblem's plane): the end car's door centres 2.705 and every 4.59 m,
// the two leaves 1.58 m over both (they slide outside the body over the 1.3 m opening), y 1.085 - 3.265; windows
// 3.84 - 4.94 and 5.04 - 6.15, 8.44 - 9.50 and 9.65 - 10.78, 17.69 - 18.5; the body's end 18.9. The intermediate car
// (Strasnice side-on, 63 px/m; Letnany): doors 2.45 m from the body's ends, every 4.6 m. On the leaf (4174, 4195):
// a dark strip 0.05 m wide at the meeting edge, a red one of 0.065 m beside it over the glass's height. Covers on the
// roof (test track) 1.9 - 3.15, 6.3 - 7.7, 10.8 - 12.2, 15.0 - 16.35. The leading axle d 1.89. A pale case flush with
// the side d 10.4 - 14.1, its foot y 0.28 (Strasnice), another from 6.5 (test track).

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { roundedOutline } from "./usTransit.ts";
import type { SliceBody } from "./sliceBody.ts";
import type { SeriesLayout } from "./shinkansen.ts";
import { openable, plugMove } from "./doors.ts";
import { extrude } from "./dieselParts.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";
import { BAND, emblem, JOIN, M1_BODY, REACH, sideW, STRIPE, type At } from "./pragueMetroM1Nose.ts";

/** The car lengths over the couplers (cs.wikipedia, metroweb.cz) and the kit's coupling gap at an inner end. */
export const END_LENGTH = 19.521;
export const MID_LENGTH = 19.206;
const GAP = 0.25;
/** The bodies: the end car's behind the cab's joint. */
export const END_BODY = END_LENGTH - REACH - JOIN - GAP;
export const MID_BODY = MID_LENGTH - 2 * GAP;

/** The door opening (its sill the 1.15 m floor), and the leaves over it: one leaf's width, foot and head. */
export const OPENING = { w: 1.3, y: [1.15, 3.1] as const };
export const LEAF = { w: 0.79, y: [1.085, 3.265] as const };
const PITCH = 4.6;
export const END_DOORS: readonly number[] = [0, 1, 2, 3].map((i) => 2.705 + i * PITCH);
export const MID_DOORS: readonly number[] = [0, 1, 2, 3].map((i) => (MID_BODY - 3 * PITCH) / 2 + i * PITCH);
export const WINDOW_Y: Pt = [1.955, 3.025];

const door = (d: number): Array<readonly [number, number, number]> => [[d - OPENING.w / 2, d, -1], [d, d + OPENING.w / 2, 1]];
/** Two windows between a pair of doors, nearly touching. */
const bays = (doors: readonly number[]): Array<readonly [number, number]> => doors.slice(1).flatMap((e, i): Array<readonly [number, number]> => {
  const a = doors[i]! + LEAF.w + 0.33, b = e - LEAF.w - 0.33, c = (a + b) / 2;
  return [[a, c - 0.025], [c + 0.025, b]];
});
const endWindow = (d: number, k: number): readonly [number, number] => (k > 0 ? [d + LEAF.w + 0.34, d + LEAF.w + 1.21] : [d - LEAF.w - 1.21, d - LEAF.w - 0.34]);
const tip = (d: number): number => d - JOIN;
const END_AT = END_DOORS.map(tip);
export const M1_LAYOUT: { end: SeriesLayout; middle: SeriesLayout } = {
  end: { doors: END_AT.flatMap(door), windows: [...bays(END_AT), endWindow(END_AT[3]!, 1)] },
  middle: { doors: MID_DOORS.flatMap(door), windows: [endWindow(MID_DOORS[0]!, -1), ...bays(MID_DOORS), endWindow(MID_DOORS[3]!, 1)] },
};
/** The bogies' centres, d behind each body's front end: 12.6 m apart (metroweb.cz). */
export const CENTRES = 12.6;
export const END_BOGIES: readonly [number, number] = [tip(2.94), tip(2.94 + CENTRES)];
export const MID_BOGIES: readonly [number, number] = [(MID_BODY - CENTRES) / 2, (MID_BODY + CENTRES) / 2];

// ---------------------------------------------------------------------------
// The sides

const box = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y0], [d1, y1], [d0, y1]];
const fan = (pts: readonly Pt[]): Pt[] => {
  const out: Pt[] = [];
  for (let i = 1; i + 1 < pts.length; i++) out.push(pts[0]!, pts[i]!, pts[i + 1]!);
  return out;
};
/** Flat paint on side s, `proud` off the skin. */
function lay(m: MeshBuilder, X: At, s: number, mat: string, tris: readonly Pt[], proud: number): void {
  m.facets(mat, tris.map((t): Vec3 => [X(t[0]), t[1], s * (sideW(t[1]) + proud)]), [0, 0, s]);
}

/** A leaf sliding outside the body, wider than its half of the opening (the kit's `drawDoor`). */
export function drawDoor(m: MeshBuilder, _b: SliceBody, X: At, s: number, d0: number, d1: number, i: number): boolean {
  const k = i % 2 === 0 ? -1 : 1, meet = k > 0 ? d0 : d1, dx = X(d0 + k * 0.66) - X(d0);
  const y0 = LEAF.y[0], y1 = LEAF.y[1];
  const at = (a: number, b: number, lo: number, hi: number): Pt[] => box(Math.min(meet + k * a, meet + k * b), Math.max(meet + k * a, meet + k * b), lo, hi);
  openable(m, (mm, o) => mm.moved(plugMove(o, s, dx), () => {
    mm.scope("leaf", () => {
      const p = (a: number, y: number): Vec3 => [X(meet + k * a), y, s * (sideW(y) + 0.022)];
      mm.slab("doorG", [p(0.001, y0), p(LEAF.w, y0), p(LEAF.w, y1), p(0.001, y1)], [0, 0, -s * 0.016]);
      const paint = (mat: string, tris: readonly Pt[], proud: number): void => lay(mm, X, s, mat, tris, 0.022 + proud);
      // the dark seal down the meeting edge, the red strip beside it over the glass's height
      paint("seal", at(0.001, 0.05, y0, y1), 0.003);
      paint("red", at(0.05, 0.115, BAND[0], BAND[1]), 0.003);
      // the stripe carried across, its pressed grille
      paint("red", at(0.05, LEAF.w, STRIPE[0], STRIPE[1]), 0.003);
      const dashes: Pt[] = [];
      for (let r = 0; r < 4; r++) for (let q = 0; q < 3; q++) dashes.push(...at(0.17 + q * 0.14 + (r % 2) * 0.05, 0.27 + q * 0.14 + (r % 2) * 0.05, 1.59 + r * 0.042, 1.6 + r * 0.042));
      paint("grilleMark", dashes, 0.006);
      paint("sticker", at(0.25, 0.36, 2.74, 2.88), 0.012);
    });
    mm.scope("glass", () => {
      // black glass over the leaf's whole width, the clear pane in it
      lay(mm, X, s, "doorGlass", at(0.115, LEAF.w, BAND[0], BAND[1]), 0.025);
      const a = meet + k * 0.15, b = meet + k * 0.6;
      lay(mm, X, s, "glass", fan(roundedOutline(Math.min(a, b), Math.max(a, b), BAND[0] + 0.035, BAND[1] - 0.035, 0.05)), 0.029);
    });
  }));
  return true;
}

/** Round every door: the dark joint over and beside the leaves, the bright strip under them. */
function doorways(m: MeshBuilder, X: At, s: number, doors: readonly number[]): void {
  const w = LEAF.w, y0 = LEAF.y[0], y1 = LEAF.y[1];
  for (const d of doors) {
    lay(m, X, s, "gap", [...box(d - w - 0.012, d + w + 0.012, y1, y1 + 0.014), ...box(d - w - 0.012, d - w + 0.002, y0, y1), ...box(d + w - 0.002, d + w + 0.012, y0, y1)], 0.004);
    const z = side(s, sideW(1.05) - 0.01, sideW(1.05) + 0.03);
    block(m, "sill", Math.min(X(d - w), X(d + w)), Math.max(X(d - w), X(d + w)), y0 - 0.03, y0 - 0.006, z[0], z[1]);
  }
}

const word = (text: string, dc: number, k: number, y: number, h: number): Pt[] => {
  const w = h * 0.6, gap = h * 0.24;
  return strokeText(text, -strokeWidth(text, w, gap) / 2, y, h, w, gap, false, h * 0.2).map((t): Pt => [dc - k * t[0], t[1]]);
};

/** The number and the white emblem on the black panel behind the cab, the driver's grab rail; an intermediate car's number by its last door. */
function marks(m: MeshBuilder, X: At, s: number, end: boolean): void {
  const e = Math.sign(X(0) - X(1)), k = s * e;
  if (!end) {
    // at the end to the viewer's right, between the last door and the window (4456 at Letnany)
    const d = k > 0 ? MID_DOORS[0]! - LEAF.w - 0.19 : MID_DOORS[3]! + LEAF.w + 0.19;
    lay(m, X, s, "markGrey", word("4456", d, k, 2.86, 0.09), 0.004);
    return;
  }
  const c = tip(1.735);
  lay(m, X, s, "white", word("4176", c, k, 2.825, 0.088), 0.004);
  lay(m, X, s, "white", emblem(2.755, 0.166).map((t): Pt => [c - k * t[0], t[1]]), 0.004);
  m.scope("side line", () => {
    // the band's and the stripe's edges still rising behind the cab's joint
    lay(m, X, s, "band", [[0, 1.88], [0.3, BAND[0]], [0, BAND[0]]], 0.003);
    lay(m, X, s, "b0", [[0, 1.722], [0.42, STRIPE[1]], [0, STRIPE[1]]], 0.003);
  });
  m.scope("grab rail", () => {
    const d = tip(1.47);
    lay(m, X, s, "gap", box(d - 0.05, d + 0.05, 1.86, 2.52), 0.005);
    lay(m, X, s, "silverDark", box(d - 0.05, d + 0.05, 1.24, 1.86), 0.005);
    const z = s * (sideW(1.9) + 0.03);
    m.rod("sill", [X(d), 1.27, z], [X(d), 2.5, z], 0.02, 6);
    for (const y of [1.27, 2.5]) block(m, "sill", Math.min(X(d - 0.02), X(d + 0.02)), Math.max(X(d - 0.02), X(d + 0.02)), y - 0.015, y + 0.015, ...side(s, sideW(1.9) - 0.01, sideW(1.9) + 0.035));
  });
}

// ---------------------------------------------------------------------------
// Roof and underfloor

/** Four low covers over the ventilators, each a little ahead of a door. */
const COVERS: readonly number[] = [2.53, 6.95, 11.5, 15.9];

/** All a car carries besides the kit's own body, its cab apart. */
export function carFittings(m: MeshBuilder, X: At, end: boolean): void {
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  const C = M1_BODY.C, B = M1_BODY.B, off = end ? JOIN : 0.13;
  const doors = end ? END_AT : MID_DOORS;
  for (const s of [1, -1]) m.scope(s > 0 ? "right side marks" : "left side marks", () => { doorways(m, X, s, doors); marks(m, X, s, end); });
  m.scope("roof equipment", () => {
    for (const q of COVERS) {
      const c = q - off;
      cube("coverDark", c - 0.7, c + 0.7, C - 0.06, C + 0.045, -0.62, 0.62);
      cube("roofG", c - 0.63, c + 0.63, C + 0.03, C + 0.075, -0.55, 0.55);
      for (const j of [-0.3, 0.3]) cube("coverDark", c + j - 0.2, c + j + 0.2, C + 0.07, C + 0.079, -0.46, 0.46);
    }
  });
  m.scope("underfloor", () => {
    const o = end ? 0 : -0.1;
    // the pale cases flush with the sides, their lids; dark apparatus set back between them
    const cases: ReadonlyArray<readonly [number, number, number]> = [[6.45, 8.5, 0.4], [10.4, 13.6, 0.29]];
    for (const q of cases) {
      const a = q[0] - off + o, b = q[1] - off + o, n = Math.round((b - a) / 0.8), w = (b - a) / n;
      cube("caseG", a, b, q[2], B - 0.004, -1.27, 1.27);
      for (const s of [1, -1]) for (let i = 0; i < n; i++) cube("caseLid", a + i * w + 0.03, a + (i + 1) * w - 0.03, q[2] + 0.05, B - 0.06, ...side(s, 1.26, 1.284));
    }
    const dark: ReadonlyArray<readonly [number, number, number, number]> = [[4.75, 5.5, 0.42, 1.1], [5.6, 6.4, 0.52, 1.18], [8.6, 9.3, 0.46, 1.15], [9.42, 10.3, 0.38, 1.08]];
    for (const q of dark) for (const s of [1, -1]) cube("under", q[0] - off + o, q[1] - off + o, q[2], B - 0.004, ...side(s, 0.3, q[3]));
    // the air reservoir lying along the car
    for (const s of [1, -1]) { const r = ngon(10, 0.15, 0, s * 0.95, 0.6), x0 = X(9.45 - off + o), x1 = X(8.55 - off + o); if (s > 0) m.sweep("caseLid", "x", r, Math.min(x0, x1) - 0.02, r, Math.max(x0, x1) + 0.02); }
    cube("under", 4.4 - off + o, 13.9 - off + o, 0.6, B - 0.002, -0.3, 0.3);
  });
}

// ---------------------------------------------------------------------------
// The bogies (4174 and the row at Kacerov): a frame outside the wheels hidden behind its apparatus, rubber springs over
// the axle boxes, the round end of a motor's gear between them, the collector on its cream insulators

export const HALF = 1.05;
export const WHEEL_R = 0.425;

export function bogie(m: MeshBuilder, xc: number): void {
  const N = 18, r = WHEEL_R, ay = r * Math.cos(Math.PI / N), B = M1_BODY.B;
  for (const k of [-1, 1]) {
    const x = xc + k * HALF;
    m.scope("wheelset", () => {
      const axle = ngon(8, 0.08, 0, x, ay);
      m.sweep("steel", "z", axle, -0.95, axle, 0.95);
      for (const s of [-1, 1]) {
        extrude(m, "tread", "z", ngon(N, r, 0, x, ay), side(s, 0.665, 0.795));
        extrude(m, "wheelPlate", "z", ngon(12, r * 0.8, 0, x, ay), side(s, 0.795, 0.812));
      }
    });
  }
  m.scope("frame", () => {
    const hi: readonly Pt[] = [[0, 0.58], [0.38, 0.6], [0.6, 0.755], [HALF + 0.42, 0.765]], lo: readonly Pt[] = [[HALF + 0.42, 0.5], [HALF + 0.27, 0.5], [HALF + 0.2, 0.61], [HALF - 0.22, 0.61], [0.5, 0.26], [0, 0.24]];
    for (const s of [-1, 1]) {
      for (const k of [-1, 1]) {
        const p = [...hi, ...lo].map((q): [number, number] => [xc + k * q[0], q[1]]);
        extrude(m, "bogieFrame", "z", k < 0 ? p : p.map((_, i): [number, number] => p[p.length - 1 - i]!), side(s, 0.88, 1.08));
        const x = xc + k * HALF;
        extrude(m, "bogieLight", "z", ngon(10, 0.15, 0, x, ay), side(s, 0.86, 1.15));
        extrude(m, "steel", "z", ngon(8, 0.08, 0, x, ay), side(s, 1.15, 1.17));
        block(m, "bogieLight", x - 0.3, x + 0.3, ay - 0.12, ay - 0.03, ...side(s, 0.9, 1.1));
        // stacked rubber springs either side of the box
        for (const j of [-0.22, 0.22]) {
          m.prism("rubberSpring", ngon(8, 0.09, 0, x + j, s * 1.0), ay - 0.03, 0.61, false);
        }
      }
      // the secondary spring under its plate, the damper beside it, the round cover of the drive
      const at = (q: number): Ring => ngon(12, q, 0, xc, s * 0.98);
      m.loft("rubberSpring", at(0.27), 0.58, at(0.23), 0.69, false);
      m.loft("rubberSpring", at(0.23), 0.69, at(0.27), B - 0.035, false);
      block(m, "bogieLight", xc - 0.3, xc + 0.3, 0.545, 0.585, ...side(s, 0.69, 1.26));
      block(m, "bogieLight", xc - 0.33, xc + 0.33, B - 0.035, B - 0.004, ...side(s, 0.66, 1.2));
      m.rod("damper", [xc + 0.44, 0.4, s * 1.14], [xc + 0.44, B - 0.01, s * 1.14], 0.04, 8);
      extrude(m, "bogieLight", "z", ngon(12, 0.17, 0, xc + 0.22, 0.42), side(s, 1.0, 1.13));
      m.scope("collector", () => {
        // the beam between the axle boxes, the cream insulators, the shoe on its arm
        block(m, "bogieFrame", xc - 0.66, xc + 0.66, 0.25, 0.33, ...side(s, 1.09, 1.15));
        for (const j of [-0.42, -0.24]) m.prism("insulator", ngon(8, 0.05, 0, xc + j, s * 1.19), 0.29, 0.56);
        block(m, "bogieLight", xc - 0.52, xc - 0.14, 0.255, 0.29, ...side(s, 1.1, 1.25));
        block(m, "shoeYellow", xc - 0.62, xc - 0.12, 0.2, 0.25, ...side(s, 1.15, 1.29));
      });
    }
    // the headstocks with their guard irons, the bolster and the motors across between the axles
    for (const k of [-1, 1]) {
      block(m, "bogieFrame", xc + k * (HALF + 0.36) - 0.05, xc + k * (HALF + 0.36) + 0.05, 0.56, 0.75, -0.88, 0.88);
      for (const s of [-1, 1]) block(m, "bogieLight", xc + k * (HALF + 0.52) - 0.05, xc + k * (HALF + 0.52) + 0.05, 0.16, 0.74, ...side(s, 0.7, 0.8));
      const c = ngon(10, 0.2, 0, xc + k * (HALF - 0.6), 0.44);
      m.sweep("under", "z", c, -0.6, c, 0.6);
    }
    block(m, "bogieFrame", xc - 0.26, xc + 0.26, 0.28, 0.57, -0.88, 0.88);
  });
}
