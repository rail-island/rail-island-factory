// The cars behind the nose of the Talgo 350, Renfe classes 102 and 112 (esS102Nose.ts). The power car:
// the windowless crew door between its two long handrails, the ventilator's grille, the roof's joints
// and gear, the bolted skirt and the bogie with its long yaw dampers. The Talgo coaches, low and short
// on single axles at the joints: the plug door, the dark window band (Avlo: separate windows and
// ribbons of paint), the damper housings at the ends, and the raised roof of the coach beside a power
// car. See docs/models/spain-trains.md.
//
// Measured on the line scans (01: power car and end coach, 109.25 px/m; 04: a coach joint, 146.6 px/m)
// and, for Avlo's paint, through a camera fitted to photo-avlo-madrid-00-39-11 and the known places of
// the doors and windows on photo-avlo-barcelona-sants and photo-avlo-zaragoza (assets/renfe-s102/
// SOURCES.md). Tip d (`tip`) on the power car; a coach's d from its own end wall, 0.25 m behind the joint.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText } from "./strokeFont.ts";
import { extrude } from "./dieselParts.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { decal, drawCoachAxle as talgoAxle, outline, paint, plaque } from "./esS130Car.ts";
import { AVE_LETTERS, avloLetters, avloSmile, BODY, JOIN, type NosePaint, ORANGE, SLIVER, renfe, TURQUOISE } from "./esS102Nose.ts";
import { stroke } from "./esS106Nose.ts";
import { RENFE_WIDTH } from "./esRenfeMark.ts";

type At = (d: number) => number;

// ---------------------------------------------------------------------------
// the two sections and paint laid on them

/** The coach's shoulder and crown: 3.365 m high. */
export const COACH = { S: 2.97, C: 3.365 } as const;
/** A section from the skirt's foot to the crown, [y, half width]. */
const sectionOf = (S: number, C: number, A: number = BODY.A, wa: number = BODY.wa): Pt[] => {
  const q = 2 / BODY.roofPower, out: Pt[] = [[BODY.B, BODY.W * BODY.wl], [A, BODY.W * wa], [BODY.Y, BODY.W], [S, BODY.W * BODY.lean]];
  for (let k = 1; k <= BODY.arc; k++) { const a = (k / BODY.arc) * (Math.PI / 2); out.push([S + (C - S) * Math.sin(a) ** q, BODY.W * BODY.lean * Math.max(0, Math.cos(a)) ** q]); }
  return out;
};
const POWER = sectionOf(BODY.S, BODY.C), TRAILER = sectionOf(COACH.S, COACH.C);
/** A lone coach's axles stand under its doors: its skirt's top lies below their sill there. */
export const LONE_SKIRT = { A: 0.765, wa: edgeAt(TRAILER, 0.765) / BODY.W } as const;
const LONE = sectionOf(COACH.S, COACH.C, LONE_SKIRT.A, LONE_SKIRT.wa);
/** Where the roof's grey ends on every car: the third corner of the roof's arch, its half width. */
export const ROOF_Z = POWER[6]![1];
const ROOF_EDGE = POWER[6]![0];

const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
const span = (a: number, b: number): [number, number] => [Math.min(a, b), Math.max(a, b)];
/** Whether d runs from left to right on side s. */
const forward = (X: At, s: number): boolean => s * Math.sign(X(0) - X(1)) < 0;
/** Letters [u, v] on side s in the box from d0 to d1, read from left to right on both sides. */
function letters(m: MeshBuilder, sec: readonly Pt[], X: At, s: number, mat: string, tris: readonly Pt[], d0: number, d1: number, y: number, k: number, kv = k, proud = 0.009): void {
  const f = forward(X, s);
  decal(m, sec, X, s, mat, tris.map((q): Pt => [f ? d0 + q[0] * k : d1 - q[0] * k, y + q[1] * kv]), proud);
}
/** Avlo's ribbon between two lines [d, y] from d0 to d1, down to `floor`; not over the openings [d0, d1, y0, y1]. */
function ribbon(m: MeshBuilder, sec: readonly Pt[], X: At, s: number, mat: string, line: readonly [readonly Pt[], readonly Pt[]], d0: number, d1: number, floor: number, holes: ReadonlyArray<readonly [number, number, number, number]>, proud: number): void {
  const [top, low] = line, a = Math.max(d0, Math.min(top[0]![0], low[0]![0])), b = Math.min(d1, Math.max(top[top.length - 1]![0], low[low.length - 1]![0]));
  const all = [a, b, ...top.map((p) => p[0]), ...low.map((p) => p[0]), ...holes.flatMap((h) => [h[0], h[1]])].filter((d) => d >= a - 1e-9 && d <= b + 1e-9).sort((p, q) => p - q);
  const ds = all.filter((d, i) => i === 0 || d - all[i - 1]! > 1e-6);
  const piece = (p: number, q: number, lo: number, hi: number): void => {
    // the quad between the lines, kept between two heights
    let poly: Pt[] = [[p, edgeAt(low, p)], [q, edgeAt(low, q)], [q, edgeAt(top, q)], [p, edgeAt(top, p)]];
    for (const [lim, up] of [[lo, 1], [hi, -1]] as const) {
      const out: Pt[] = [];
      for (let i = 0; i < poly.length; i++) {
        const u = poly[i]!, v = poly[(i + 1) % poly.length]!, f = (u[1] - lim) * up, g = (v[1] - lim) * up;
        if (f >= 0) out.push(u);
        if ((f > 0 && g < 0) || (f < 0 && g > 0)) out.push([u[0] + ((v[0] - u[0]) * f) / (f - g), lim]);
      }
      poly = out;
      if (poly.length < 3) return;
    }
    paint(m, sec, X, s, mat, poly, proud);
  };
  for (let i = 0; i + 1 < ds.length; i++) {
    const [p, q] = [ds[i]!, ds[i + 1]!], h = holes.find((x) => x[0] <= p + 1e-6 && x[1] >= q - 1e-6);
    if (!h) piece(p, q, floor, 9);
    else { if (h[2] > floor) piece(p, q, floor, h[2]); piece(p, q, h[3], 9); }
  }
}
/** A panel on the roof's arch between two half widths. */
function onRoof(m: MeshBuilder, sec: readonly Pt[], X: At, s: number, mat: string, d0: number, d1: number, z0: number, z1: number, proud: number): void {
  const y = (z: number): number => { for (let i = 3; i + 1 < sec.length; i++) { const a = sec[i]!, b = sec[i + 1]!; if (z <= a[1] + 1e-9 && z >= b[1] - 1e-9) return a[0] + ((b[0] - a[0]) * (a[1] - z)) / (a[1] - b[1]); } return sec[sec.length - 1]![0]; };
  const zs = [z0, ...sec.slice(3).map((p) => p[1]).filter((z) => z > z0 + 1e-6 && z < z1 - 1e-6).reverse(), z1];
  for (let i = 0; i + 1 < zs.length; i++) {
    const at = (d: number, z: number): Vec3 => [X(d), y(z) + proud, s * z];
    m.facets(mat, [at(d0, zs[i]!), at(d1, zs[i]!), at(d1, zs[i + 1]!), at(d0, zs[i]!), at(d1, zs[i + 1]!), at(d0, zs[i + 1]!)], [0, 1, s * 0.2]);
  }
}
/** The running number as painted, its owner's part underlined. */
function runningNumber(m: MeshBuilder, sec: readonly Pt[], X: At, s: number, text: string, d0: number, y: number, h: number, under: Pt): void {
  const w = h * 0.52, g = h * 0.2, all = text.length * (w + g) - g;
  letters(m, sec, X, s, "lettering", strokeText(text, 0, 0, h, w, g, false, h * 0.14), d0, d0 + all, y, 1, 1, 0.007);
  const [a, b] = [under[0] * (w + g), under[1] * (w + g) - g], f = forward(X, s);
  paint(m, sec, X, s, "lettering", rect(...span(f ? d0 + a : d0 + all - a, f ? d0 + b : d0 + all - b), y - h * 0.32, y - h * 0.2), 0.007);
}

// ---------------------------------------------------------------------------
// the power car (d behind the body's front end; `tip` from a distance behind the nose's tip)

export const tip = (d: number): number => Math.round((d - JOIN) * 1e4) / 1e4;
/** The crew's door leaf, and the two handrails' channels either side of it. */
export const CAB_DOOR = { d: [tip(7.8), tip(8.44)], y: [1.41, 3.05], rails: [tip(7.675), tip(8.535)] } as const;
/** The ventilator's grille behind the name. */
export const GRILLE = { d: [tip(14.55), tip(15.95)], y: [2.2, 2.93] } as const;
/** The pantograph's centre, over the second bogie. */
export const PANTOGRAPH = tip(17.2);
/** The bolted skirt under the side ends here at the bogies' openings [behind the first, ahead of the second, behind it]. */
const SKIRT: readonly [number, number, number] = [tip(7.04), tip(15.27), tip(18.02)];

function crewDoor(m: MeshBuilder, X: At, s: number, p: NosePaint): void {
  const [d0, d1] = CAB_DOOR.d, [y0, y1] = CAB_DOOR.y, e = Math.sign(X(0) - X(1));
  m.scope("crew door", () => {
    // the leaf in the side's paint: only its joint shows
    outline(m, POWER, X, s, "seam", plaque(d0 - 0.012, d1 + 0.012, y0 - 0.012, y1 + 0.012, 0.06), 0.014, 0.008);
    // two half-round recesses with their handles at its front edge
    for (const y of [2.22, 1.675]) {
      const at = (r: number): Pt[] => Array.from({ length: 9 }, (_, k): Pt => { const a = -Math.PI / 2 + (Math.PI * k) / 8; return [d0 + 0.012 + r * 1.28 * Math.cos(a), y + r * Math.sin(a)]; });
      paint(m, POWER, X, s, "seam", at(0.2), 0.008);
      paint(m, POWER, X, s, "recess", at(0.186), 0.011);
      paint(m, POWER, X, s, "rail", plaque(d0 + 0.03, d0 + 0.085, y - 0.12, y + 0.08, 0.02), 0.015);
      block(m, "rail", ...span(X(d0 + 0.05), X(d0 + 0.22)), y - 0.012, y + 0.012, ...side(s, edgeAt(POWER, y) + 0.005, edgeAt(POWER, y) + 0.035));
    }
    // the long handrails in their channels, from the fold down to the grey line
    for (const d of CAB_DOOR.rails) {
      paint(m, POWER, X, s, "channel", rect(d - 0.075, d + 0.075, 1.256, BODY.S), 0.008);
      paint(m, POWER, X, s, "slot", rect(d - 0.075, d + 0.075, 3.08, BODY.S), 0.011);
      for (const q of [-0.069, 0.069]) paint(m, POWER, X, s, "seam", rect(d + q - 0.006, d + q + 0.006, 1.256, 3.08), 0.011);
      const z = (y: number): number => s * (edgeAt(POWER, y) + 0.02);
      m.rod("rail", [X(d), 1.28, z(1.28)], [X(d), 3.07, z(3.07)], 0.021, 6);
      for (const y of [1.3, 2.15, 3.04]) block(m, "rail", X(d) - 0.02, X(d) + 0.02, y - 0.025, y + 0.025, ...side(s, edgeAt(POWER, y) - 0.02, edgeAt(POWER, y) + 0.02));
    }
    // the rear-view camera's torpedo ahead of the door, open to the rear
    const y = 2.87, z = edgeAt(POWER, y);
    const ring = (d: number, r: number): Vec3[] => Array.from({ length: 6 }, (_, k): Vec3 => { const a = -Math.PI / 2 + (Math.PI * k) / 5; return [X(tip(d)), y + r * Math.sin(a), s * (z + 1.1 * r * Math.cos(a))]; });
    const rows = [ring(7.07, 0.012), ring(7.2, 0.042), ring(7.4, 0.055), ring(7.52, 0.055)];
    for (let i = 0; i + 1 < rows.length; i++) for (let k = 0; k < 5; k++) {
      const a = rows[i]!, b = rows[i + 1]!, t = -Math.PI / 2 + (Math.PI * (k + 0.5)) / 5;
      m.facets(p.body, [a[k]!, a[k + 1]!, b[k + 1]!, a[k]!, b[k + 1]!, b[k]!], [i === 0 ? e * 0.3 : 0, Math.sin(t), s * Math.cos(t)]);
    }
    const end = rows[3]!;
    m.facets("slot", [end[0]!, end[1]!, end[2]!, end[0]!, end[2]!, end[3]!, end[0]!, end[3]!, end[4]!, end[0]!, end[4]!, end[5]!], [-e, 0, 0]);
  });
  m.scope("steps", () => {
    // the oval foothold in the stripes, the ladder in the gap of the skirt under it
    paint(m, POWER, X, s, "slot", plaque(tip(7.85), tip(8.375), 1.074, 1.262, 0.085), 0.012);
    paint(m, POWER, X, s, "steel", rect(tip(7.96), tip(8.26), 1.085, 1.13), 0.016);
    paint(m, POWER, X, s, "slot", rect(tip(7.96), tip(8.28), BODY.B + 0.004, BODY.A), 0.006);
    const [a, b] = span(X(tip(7.96)), X(tip(8.28)));
    for (const y of [0.79, 0.5]) block(m, "steel", a + 0.004, b - 0.004, y, y + 0.03, ...side(s, 1.36, 1.49));
    for (const x of [a, b - 0.03]) block(m, "under", x, x + 0.03, 0.47, 0.74, ...side(s, 1.38, 1.45));
  });
}

function powerSide(m: MeshBuilder, X: At, s: number, L: number, p: NosePaint): void {
  const avlo = p.livery === "avlo";
  if (avlo) m.scope("ribbons", () => {
    const back = (t: readonly [readonly Pt[], readonly Pt[]]): readonly [readonly Pt[], readonly Pt[]] => [t[0].map((q): Pt => [tip(q[0]), q[1]]), t[1].map((q): Pt => [tip(q[0]), q[1]])];
    ribbon(m, POWER, X, s, "orange", back(ORANGE), 0, L, 0.95, [], 0.004);
    ribbon(m, POWER, X, s, "turquoise", back(TURQUOISE), 0, L, 0.95, [], 0.004);
    ribbon(m, POWER, X, s, "white", back(SLIVER), 0, L, 0.95, [], 0.004);
    ribbon(m, POWER, X, s, "orange", back([[[14.8, 0.95], [16.35, 1.03], [17.6, 1.13], [18.6, 1.36], [19.2, 1.58], [19.68, 1.8]], [[16.6, 0.95], [17.9, 0.97], [18.6, 1.02], [19.14, 1.12], [19.68, 1.35]]]), 0, L, 0.95, [], 0.004);
  });
  crewDoor(m, X, s, p);
  m.scope("names", () => {
    if (!avlo) {
      const [a, b] = [tip(10.82), tip(13.34)];
      letters(m, POWER, X, s, "purple", renfe(0.25, 0.85), a, b, 2.17, (b - a) / RENFE_WIDTH, 0.42);
      // "AVE" with its bird over the V, under the name's end
      const [c, d] = forward(X, s) ? [tip(12.66), tip(14.0)] : [tip(10.16), tip(11.5)], k = 1.34 / 3.6;
      letters(m, POWER, X, s, "aveBlue", AVE_LETTERS, c, d, 1.5, k, 0.31, 0.007);
      letters(m, POWER, X, s, "aveBird", [[1.0, 1.72], [1.95, 0.75], [1.85, 1.15], [1.85, 1.15], [1.95, 0.75], [2.02, 1.0], [2.02, 1.0], [1.95, 0.75], [2.1, 0.7], [2.02, 1.0], [2.1, 0.7], [2.6, 1.5], [2.02, 1.0], [2.6, 1.5], [2.62, 1.98]], c, d, 1.5, k, 0.31, 0.011);
      letters(m, POWER, X, s, "aveGold", [[1.55, 0.85], [1.95, 0.4], [1.95, 0.62], [1.95, 0.4], [2.32, 0.88], [1.95, 0.62]], c, d, 1.5, k, 0.31, 0.013);
    } else {
      const [a, b] = [tip(10.9), tip(13.4)], f = forward(X, s);
      letters(m, POWER, X, s, "white", renfe(0.25, 0.85), f ? a : b - 0.9, f ? a + 0.9 : b, 2.82, 0.9 / RENFE_WIDTH);
      letters(m, POWER, X, s, "turquoise", avloLetters(), a, b, 1.9, 0.89);
      letters(m, POWER, X, s, "white", avloSmile(), a, b, 1.9, 0.89);
      // the leaf of "transporte sostenible"
      const c = tip(18.95), leaf = (q: readonly Pt[]): void => paint(m, POWER, X, s, "white", q.map((w): Pt => [c + (f ? w[0] : -w[0]), w[1]]), 0.007);
      leaf([[-0.05, 2.62], [0.03, 2.66], [0.09, 2.8], [0.05, 2.98], [-0.05, 2.84], [-0.08, 2.72]]);
      leaf([[-0.14, 2.42], [0.0, 2.36], [0.15, 2.42], [0.12, 2.56], [0.02, 2.62], [-0.1, 2.54]]);
      leaf(rect(-0.2, 0.2, 2.2, 2.24));
      leaf(rect(-0.16, 0.16, 2.12, 2.16));
    }
  });
  m.scope("ventilator", () => {
    const [a, b] = GRILLE.d, [y0, y1] = GRILLE.y, n = 18;
    outline(m, POWER, X, s, "seam", plaque(a - 0.1, b + 0.08, y0 - 0.08, y1 + 0.05, 0.04), 0.01, 0.005);
    paint(m, POWER, X, s, "mesh", rect(a, b, y0, y1), 0.006);
    for (let k = 0; k < n; k++) { const d = a + ((b - a) * (k + 0.5)) / n; paint(m, POWER, X, s, "meshBar", rect(d - 0.022, d + 0.022, y0, y1), 0.011); }
  });
  m.scope("lines", () => {
    if (!avlo) paint(m, POWER, X, s, p.body, rect(0, L, 1.14, 1.207), 0.004);
    // the body's end frame, the roof's lower edge, the flap low behind the second bogie
    paint(m, POWER, X, s, "rubber", rect(L - 0.11, L - 0.08, BODY.B, ROOF_EDGE), 0.008);
    paint(m, POWER, X, s, "rubber", rect(0, L, ROOF_EDGE - 0.014, ROOF_EDGE), 0.006);
    paint(m, POWER, X, s, "seam", rect(0, L, BODY.A + 0.002, BODY.A + 0.012), 0.005);
    outline(m, POWER, X, s, "seam", plaque(tip(19.0), tip(19.23), 1.05, 1.27, 0.03), 0.008, 0.005);
    // the skirt's joints and bolts
    const [f, g] = [SKIRT[0], SKIRT[1]];
    for (const d of [7.72, 10.0, 12.3, 14.61]) paint(m, POWER, X, s, "slot", rect(tip(d) - 0.007, tip(d) + 0.007, BODY.B + 0.005, BODY.A), 0.006);
    for (const d of [f + 0.45, f + 1.42, 3.55, 5.0, 5.55, 7.15, g - 0.12]) for (const y of [0.76, 0.88]) paint(m, POWER, X, s, "slot", rect(d - 0.013, d + 0.013, y - 0.013, y + 0.013), 0.006);
  });
  m.scope("running number", () => runningNumber(m, POWER, X, s, avlo ? "96 71 9-112 058-3" : "9671 91-02 002-3", tip(avlo ? 13.02 : 13.56), 0.795, 0.09, avlo ? [8, 15] : [5, 14]));
}

/** A small ribbed insulator standing on the roof. */
function post(m: MeshBuilder, x: number, z: number, y0: number, y1: number): void {
  const h = y1 - y0;
  m.prism("pantograph", ngon(6, 0.035, 0, x, z), y0, y1);
  for (const k of [0.3, 0.68]) {
    m.loft("insulator", ngon(6, 0.045, 0, x, z), y0 + h * (k - 0.2), ngon(6, 0.1, 0, x, z), y0 + h * (k + 0.1), false);
    m.cap("insulator", ngon(6, 0.1, 0, x, z), y0 + h * (k + 0.1), true);
  }
}

function powerRoof(m: MeshBuilder, X: At): void {
  const C = BODY.C, at = (d: number): number => X(tip(d));
  m.scope("roof panels", () => {
    for (const s of [1, -1]) {
      for (const d of [8.25, 9.55, 10.85, 12.15, 13.44, 14.87, 16.05]) paint(m, POWER, X, s, "roofSeam", rect(tip(d) - 0.007, tip(d) + 0.007, ROOF_EDGE, 3.74), 0.009);
      paint(m, POWER, X, s, "roofSeam", rect(0, tip(19.6), 3.74, 3.75), 0.009);
      // the grille in the roof's shoulder, its slats across
      onRoof(m, POWER, X, s, "roofFrame", tip(12.85), tip(14.8), 0.4, 0.98, 0.008);
      onRoof(m, POWER, X, s, "mesh", tip(12.92), tip(14.73), 0.45, 0.93, 0.013);
      for (let k = 0; k < 11; k++) { const d = tip(12.92) + (1.81 * (k + 0.5)) / 11; onRoof(m, POWER, X, s, "roofFrame", d - 0.022, d + 0.022, 0.45, 0.93, 0.019); }
    }
  });
  m.scope("roof gear", () => {
    // two aerials like fins, the dome ahead of the grille
    for (const d of [7.1, 9.48]) m.slab("shark", [[at(d), C - 0.02, -0.02], [at(d + 0.24), C - 0.02, -0.02], [at(d + 0.27), C + 0.11, -0.02], [at(d + 0.2), C + 0.11, -0.02]], [0, 0, 0.04]);
    m.loft("lampBox", ngon(8, 0.075, 0, at(12.7), 0), C - 0.03, ngon(8, 0.06, 0, at(12.7), 0), C + 0.055, false);
    m.cap("lampBox", ngon(8, 0.06, 0, at(12.7), 0), C + 0.055, true);
    // the edge of the well the pantograph stands in, its frame, the breaker and the line to the coaches
    for (const s of [1, -1]) onRoof(m, POWER, X, s, "rubber", tip(16.03), tip(16.07), 0, 1.0, 0.012);
    for (const s of [1, -1]) block(m, "roofFrame", ...span(at(16.35), at(18.0)), C - 0.09, C + 0.045, ...side(s, 0.42, 0.54));
    for (const d of [18.35, 18.9]) { post(m, at(d), 0.32, C - 0.03, C + 0.3); post(m, at(d), -0.32, C - 0.03, C + 0.3); }
    for (const z of [0.32, -0.32]) m.rod("pantograph", [at(18.35), C + 0.29, z], [at(18.9), C + 0.29, z], 0.025, 6);
    m.rod("pantograph", [at(17.7), C + 0.2, 0.32], [at(18.35), C + 0.29, 0.32], 0.02, 6);
    post(m, at(19.4), 0, C - 0.03, C + 0.22);
    m.rod("pantograph", [at(18.9), C + 0.29, 0.32], [at(18.9), C + 0.29, -0.32], 0.02, 6);
    m.rod("pantograph", [at(18.9), C + 0.29, 0], [at(19.4), C + 0.21, 0], 0.022, 6);
    m.rod("insulatorBrown", [at(19.4), C + 0.2, 0], [at(19.9), C + 0.1, 0], 0.05, 6);
  });
}

/** The skirt filled in up to the bogies' real openings, the dark trough under it. */
function powerSkirts(m: MeshBuilder, X: At, L: number, trucks: readonly number[], reach: number, p: NosePaint): void {
  const cut: Pt[] = [[SKIRT[0], trucks[0]! + reach], [trucks[1]! - reach, SKIRT[1]], [SKIRT[2], trucks[1]! + reach]];
  const zA = BODY.W * BODY.wa, zB = BODY.W * BODY.wl;
  m.scope("skirt", () => {
    for (const s of [1, -1]) for (const [a, b] of cut) {
      m.slab(p.body, [[X(a), BODY.B, s * (zB - 0.035)], [X(b), BODY.B, s * (zB - 0.035)], [X(b), BODY.A - 0.001, s * (zA - 0.035)], [X(a), BODY.A - 0.001, s * (zA - 0.035)]], [0, 0, s * 0.035]);
    }
  });
  m.scope("underfloor", () => {
    // the dark shields under the white skirt, the trough between them, closed ends sloping to the bogies
    const lo = 0.33, y = BODY.B + 0.002, w = 1.415;
    for (const [a, b] of [[tip(8.36), tip(14.4)], [tip(18.75), L - 0.06]] as Pt[]) {
      m.slab("shield", [[X(a), y, w], [X(b), y, w], [X(b), 0.58, w], [X(a), 0.58, w]], [0, 0, -2 * w]);
      const k = b - a > 3 ? 0.3 : 0.08, v = w - 0.05;
      m.slab("under", [[X(a), 0.582, v], [X(b), 0.582, v], [X(b - k), lo, v], [X(a + k), lo, v]], [0, 0, -2 * v]);
      for (const s of [1, -1]) for (let j = 1; b - a > 3 && j < 6; j++) { const x = X(a + ((b - a) * j) / 6); block(m, "slot", x - 0.02, x + 0.02, lo + 0.04, 0.57, ...side(s, v - 0.01, v + 0.02)); }
    }
    // the sand boxes and cable trunks behind the skirt's ends beside the wheels
    for (const s of [1, -1]) for (const d of [7.45, 14.8, 18.35]) block(m, "axleBox", ...span(X(tip(d - 0.16)), X(tip(d + 0.16))), 0.46, 0.74, ...side(s, 1.2, 1.4));
  });
}

export function powerFittings(m: MeshBuilder, X: At, car: { length: number; trucks: readonly number[] }, reach: number, p: NosePaint): void {
  powerSkirts(m, X, car.length, car.trucks, reach, p);
  for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => powerSide(m, X, s, car.length, p));
  m.scope("roof", () => powerRoof(m, X));
}

// ---------------------------------------------------------------------------
// the coaches (d behind the end wall at +X)

export const COACH_LENGTH = 13.14 - 0.5;
/** A coach's plug door, sill and head, and its five windows; the coach beside a power car has its door nearer its end and four. */
export const DOOR: Pt = [0.64, 1.71];
export const DOOR_Y: Pt = [0.77, 2.916];
export const WINDOW_Y: Pt = [1.56, 2.31];
export const WINDOWS: readonly Pt[] = [[2.8, 4.26], [4.65, 6.11], [6.51, 7.97], [8.36, 9.82], [10.21, 11.68]];
export const END_DOOR: Pt = [0.41, 1.45];
export const END_WINDOWS: readonly Pt[] = [[4.44, 5.46], [6.6, 8.06], [8.41, 9.87], [10.22, 11.68]];
/** The axle of its own a coach beside a power car stands on, behind the end wall. */
export const END_AXLE = 3.25;
const BAND: Pt = [1.513, 2.343];
/** Which ends of a coach stand beside a power car. */
export type Beside = "front" | "rear" | "both" | "none";
/** Avlo's ribbons on a coach and on the one beside a power car, d from the joint ahead of it. */
const RIBBONS: ReadonlyArray<readonly [string, readonly [readonly Pt[], readonly Pt[]]]> = [
  ["orange", [[[0.25, 0.8], [0.51, 1.07], [0.96, 1.51], [1.5, 1.98], [2.01, 2.33], [2.43, 2.59], [2.92, 2.75], [3.44, 2.85], [4.02, 2.87], [4.66, 2.82], [5.36, 2.73], [5.93, 2.61], [6.47, 2.46], [7.2, 2.27], [8.24, 1.99], [8.62, 1.86], [9.68, 1.55], [10.67, 1.48], [11.7, 1.5]], [[0.54, 0.8], [0.96, 1.22], [1.5, 1.76], [2.01, 2.17], [2.43, 2.43], [2.92, 2.6], [3.45, 2.69], [4.02, 2.7], [4.66, 2.64], [5.36, 2.53], [5.93, 2.4], [6.4, 2.28], [7.2, 2.08], [8.24, 1.84], [8.62, 1.73], [9.68, 1.47], [10.67, 1.43], [11.7, 1.49]]]],
  ["turquoise", [[[4.02, 3.01], [5.0, 3.015], [5.73, 2.9], [6.55, 2.69], [7.47, 2.42], [8.23, 2.16], [8.62, 2.04], [9.9, 1.75], [10.4, 1.68]], [[4.02, 3.0], [4.66, 2.93], [5.36, 2.78], [6.13, 2.57], [7.0, 2.33], [8.24, 2.03], [8.62, 1.94], [9.9, 1.69], [10.4, 1.66]]]],
  ["white", [[[3.81, 2.35], [4.18, 2.41], [4.66, 2.42], [5.17, 2.39], [5.7, 2.32], [6.38, 2.19], [6.77, 2.08], [7.72, 1.6], [8.24, 1.41], [9.08, 1.26], [10.0, 1.215]], [[3.81, 2.345], [4.4, 2.35], [5.17, 2.3], [5.7, 2.22], [6.38, 2.07], [6.77, 1.94], [7.72, 1.5], [8.24, 1.32], [9.08, 1.19], [10.0, 1.21]]]],
];
const END_RIBBONS: ReadonlyArray<readonly [string, readonly [readonly Pt[], readonly Pt[]]]> = [
  ["orange", [[[1.6, 2.48], [1.84, 2.6], [2.24, 2.76], [2.73, 2.85], [3.37, 2.86], [4.05, 2.8], [4.81, 2.66], [5.63, 2.46], [6.75, 2.14], [8.38, 1.56], [9.37, 1.24], [10.76, 1.02], [11.99, 0.97], [12.8, 1.0]], [[1.6, 2.24], [1.82, 2.4], [2.23, 2.55], [2.71, 2.63], [3.35, 2.64], [4.04, 2.57], [4.8, 2.41], [5.63, 2.19], [6.75, 1.83], [8.04, 1.36], [9.39, 1.04], [10.76, 0.88], [11.99, 0.9], [12.8, 0.99]]]],
  ["white", [[[1.6, 2.02], [1.85, 2.11], [2.26, 2.21], [2.81, 2.26], [3.46, 2.19], [4.02, 2.06], [4.63, 1.85], [5.1, 1.62], [5.36, 1.45], [6.2, 0.78]], [[1.6, 1.8], [1.83, 1.91], [2.24, 2.02], [2.79, 2.04], [3.45, 1.94], [4.01, 1.8], [4.69, 1.5], [5.1, 1.24], [5.36, 1.12], [5.85, 0.78]]]],
  ["turquoise", [[[5.14, 2.955], [5.9, 2.85], [7.04, 2.65], [8.1, 2.51], [9.29, 2.42], [10.62, 2.38]], [[5.14, 2.945], [5.9, 2.78], [7.04, 2.54], [8.11, 2.37], [9.3, 2.33], [10.62, 2.37]]]],
];
const RAISED = 7.7;

/** The raised roof at a coach's end beside a power car: that car's own roof carried on 4.4 m, then running down onto the coach's. */
function raisedRoof(m: MeshBuilder, X: At, f: At, p: NosePaint): void {
  const C = BODY.C, W = BODY.W * BODY.lean;
  // [d, crown, half width at its foot]
  const rows: ReadonlyArray<readonly [number, number, number]> = [[0.02, C - 0.06, W - 0.03], [0.1, C, W + 0.004], [1.6, C, W + 0.004], [3.2, C, W + 0.004], [4.9, C, W + 0.004], [5.5, 3.865, W], [6.0, 3.81, W - 0.03], [6.5, 3.72, 1.36], [6.95, 3.6, 1.2], [7.35, 3.465, 0.92], [RAISED, 3.372, 0.5]];
  const roof = TRAILER.slice(3).map((q): Pt => [-q[1], q[0]]), foot = (z: number): number => (z >= W ? COACH.S : edgeAt(roof, -z));
  const n = 9, e = Math.sign(X(f(0)) - X(f(1))), q = 2 / BODY.roofPower;
  const at = (i: number, k: number, s: number): Vec3 => {
    const [d, h, w] = rows[i]!, a = (k / n) * (Math.PI / 2), y = foot(w) - 0.014;
    return [X(f(d)), y + (h - y) * Math.sin(a) ** q, s * w * Math.max(0, Math.cos(a)) ** q];
  };
  m.scope("raised roof", () => {
    for (const s of [1, -1]) {
      for (let i = 0; i + 1 < rows.length; i++) for (let k = 0; k < n; k++) {
        const ang = ((k + 0.5) / n) * (Math.PI / 2), a = at(i, k, s), b = at(i + 1, k, s), c = at(i + 1, k + 1, s), d = at(i, k + 1, s);
        // the side's paint up to the roof's edge, all the way down
        const mat = k < 3 ? p.body : "roofG";
        m.facets(mat, [a, b, d], [i === 0 ? e * 0.5 : 0, Math.sin(ang), s * Math.cos(ang)]);
        m.facets(mat, [b, c, d], [i === 0 ? e * 0.5 : 0, Math.sin(ang), s * Math.cos(ang)]);
      }
      const end: Vec3[] = [], mid: Vec3 = [X(f(rows[0]![0])), COACH.S, 0];
      for (let k = 0; k < n; k++) end.push(mid, at(0, k, s), at(0, k + 1, s));
      m.facets(p.body, end, [e, 0, 0]);
      // the hatch's joint in it and the seam along its foot
      const g = (d: number, k: number): Vec3 => { const i = Math.floor(k), t = k - i, a = (j: number): Vec3 => { const w = (j / n) * (Math.PI / 2), y = foot(W) - 0.014; return [X(f(d)), y + (C - y) * Math.sin(w) ** q + 0.006, s * ((W + 0.004) * Math.max(0, Math.cos(w)) ** q + 0.006)]; }, u = a(i), v = a(i + 1); return [u[0], u[1] + (v[1] - u[1]) * t, u[2] + (v[2] - u[2]) * t]; };
      const strip = (d0: number, d1: number, k0: number, k1: number): void => m.facets("roofSeam", [g(d0, k0), g(d1, k0), g(d1, k1), g(d0, k0), g(d1, k1), g(d0, k1)], [0, 1, s]);
      strip(0.12, 4.85, 0.06, 0.1);
      strip(1.4, 4.88, 3.02, 3.06);
      for (const d of [1.4, 4.86]) for (const k of [3, 4]) strip(d, d + 0.012, k + 0.02, k + 0.98);
    }
  });
}

/** The damper's housing in the stripes at a coach's end: a half-round box standing out over the joint. */
function housing(m: MeshBuilder, sec: readonly Pt[], X: At, f: At, s: number, mat: string, d0: number, d1: number): void {
  const y = 1.075, r = 0.105, z = edgeAt(sec, y) - 0.02, e = Math.sign(X(f(0)) - X(f(1)));
  const ring = (d: number, k: number): Vec3[] => Array.from({ length: 6 }, (_, i): Vec3 => { const a = -Math.PI / 2 + (Math.PI * i) / 5; return [X(f(d)), y + r * Math.sin(a), s * (z + 0.07 * k * Math.cos(a))]; });
  const rows = [ring(d0, 1), ring(d1 - 0.18, 1), ring(d1, 0.3)];
  m.scope("damper housing", () => {
    for (let i = 0; i < 2; i++) for (let k = 0; k < 5; k++) { const a = rows[i]!, b = rows[i + 1]!, t = -Math.PI / 2 + (Math.PI * (k + 0.5)) / 5; m.facets(mat, [a[k]!, a[k + 1]!, b[k + 1]!, a[k]!, b[k + 1]!, b[k]!], [i ? -e * 0.4 : 0, Math.sin(t), s * Math.cos(t)]); }
    const o = rows[0]!;
    m.facets("slot", [o[0]!, o[1]!, o[2]!, o[0]!, o[2]!, o[3]!, o[0]!, o[3]!, o[4]!, o[0]!, o[4]!, o[5]!], [e, 0, 0]);
  });
}

function coachSide(m: MeshBuilder, sec: readonly Pt[], X: At, s: number, beside: Beside, L: number, p: NosePaint): void {
  const avlo = p.livery === "avlo", f: At = beside === "rear" ? (d) => L - d : (d) => d, own = beside === "none";
  const door = own ? DOOR : END_DOOR, windows = own ? WINDOWS : END_WINDOWS;
  const R = (d0: number, d1: number, y0: number, y1: number): Pt[] => rect(...span(f(d0), f(d1)), y0, y1);
  if (avlo) m.scope("ribbons", () => {
    const openings: Array<[number, number, number, number]> = [...windows.map((w): [number, number, number, number] => [w[0] - 0.05, w[1] + 0.05, WINDOW_Y[0] - 0.05, WINDOW_Y[1] + 0.05]), [door[0] - 0.05, door[1] + 0.05, 0, 9]];
    (own ? RIBBONS : END_RIBBONS).forEach(([mat, line], i) => ribbon(m, sec, (d) => X(f(d)), s, mat, [line[0].map((q): Pt => [q[0] - 0.25, q[1]]), line[1].map((q): Pt => [q[0] - 0.25, q[1]])], 0, L, 0.78, openings, 0.004 + 0.002 * i));
  });
  else m.scope("window band", () => {
    // one dark band from the door to the far end, the windows' panes over it
    paint(m, sec, X, s, "bandDark", R(door[1] + 0.035, own ? 12.31 : L - 0.14, BAND[0], BAND[1]), 0.004);
    // the white line between the stripes, but over the door
    for (const w of [R(0, door[0] - 0.02, 1.14, 1.207), R(door[1] + 0.02, L, 1.14, 1.207)]) paint(m, sec, X, s, p.body, w, 0.004);
  });
  m.scope("door marks", () => {
    const [a, b] = span(f(door[0]), f(door[1]));
    outline(m, sec, X, s, "rubber", plaque(a - 0.03, b + 0.03, DOOR_Y[0] - 0.02, DOOR_Y[1] + 0.03, 0.09), 0.026, 0.016);
    paint(m, sec, X, s, "seam", R(Math.max(0.03, door[0] - 0.3), door[1] + 0.35, COACH.S + 0.03, COACH.S + 0.042), 0.004);
    paint(m, sec, X, s, "slot", R(door[0] + 0.09, door[0] + 0.115, 1.55, 1.75), 0.012);
    if (own) {
      // the destination display and the door's buttons ahead of it
      paint(m, sec, X, s, "slot", plaque(0.06, 0.52, 1.98, 2.26, 0.03), 0.01);
      paint(m, sec, X, s, "display", rect(0.1, 0.48, 2.12, 2.21), 0.014);
      paint(m, sec, X, s, "display", rect(0.1, 0.4, 2.03, 2.08), 0.014);
    }
    paint(m, sec, X, s, "recess", R(door[0] - 0.2, door[0] - 0.1, 1.5, 1.78), 0.01);
    paint(m, sec, X, s, "slot", R(door[0] - 0.18, door[0] - 0.12, 1.52, 1.58), 0.014);
  });
  m.scope("lines", () => {
    // the end frames' joints, the cantrail's gutter
    for (const d of [0.02, own ? L - 0.32 : L - 0.05]) paint(m, sec, X, s, "seam", R(d, d + 0.012, BODY.B + 0.01, COACH.S), 0.012);
    // the tall ventilation slot behind the last window, in the band's end
    const v = own ? L - 0.22 : L;
    outline(m, sec, X, s, "rubber", plaque(...span(f(v - 0.4), f(v - 0.17)), 1.56, 2.29, 0.06), 0.012, 0.012);
    for (let k = 0; k < 4; k++) paint(m, sec, X, s, "slot", R(v - 0.365 + k * 0.045, v - 0.343 + k * 0.045, 1.63, 2.22), 0.012);
    if (avlo) paint(m, sec, X, s, "white", ngon(8, 0.05, 0, f(0.25), 1.68).map((q): Pt => [q[0], q[1]]), 0.012);
  });
  m.scope("marks", () => {
    const at = span(f(L - 1.2), f(L - 0.4));
    if (!avlo) {
      letters(m, sec, X, s, "purple", renfe(0.27, 0.85), at[0], at[1], 2.6, 0.72 / RENFE_WIDTH);
      const c = forward(X, s) ? at[0] + 0.52 : at[1] - 0.52 - 0.4;
      letters(m, sec, X, s, "aveBlue", AVE_LETTERS, c, c + 0.4, 2.42, 0.4 / 3.6, 0.09);
    }
    {
      // the wireless mark ahead of the door, over the band behind it beside a power car
      const c = f(own ? 0.29 : 2.96), t: Pt[] = [[-0.022, -0.022], [0.022, -0.022], [0.022, 0.022], [-0.022, -0.022], [0.022, 0.022], [-0.022, 0.022]];
      for (const q of [0.07, 0.12, 0.17]) for (const v of stroke([-0.8, -0.27, 0.27, 0.8].map((a): Pt => [q * Math.sin(a), q * Math.cos(a)]), 0.028)) t.push(v);
      decal(m, sec, X, s, avlo ? "white" : "purple", t.map((v): Pt => [c + v[0], 2.75 + v[1]]), 0.009);
    }
    runningNumber(m, sec, X, s, avlo ? "9071 7-112 315-7" : own ? "9071 71-02 201-1" : "9071 71-02 101-3", Math.min(f(L - 1.42), f(L - 0.42)), 0.82, 0.085, avlo ? [7, 14] : [5, 14]);
  });
  if (own || beside === "rear") housing(m, sec, X, (d) => d, s, avlo ? p.body : "purple", -0.03, 0.55);
  if (own || beside === "front") housing(m, sec, X, (d) => L - d, s, avlo ? p.body : "purple", -0.08, 0.4);
}

export function coachFittings(m: MeshBuilder, X: At, car: { length: number; trucks: readonly number[] }, beside: Beside, reach: number, p: NosePaint): void {
  const L = car.length, C = COACH.C, own = beside === "none", lone = car.trucks[0]! < 1;
  for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => coachSide(m, lone ? LONE : TRAILER, X, s, beside, L, p));
  if (beside === "front" || beside === "both") m.scope("front equipment", () => raisedRoof(m, X, (d) => d, p));
  if (beside === "rear" || beside === "both") m.scope("rear equipment", () => raisedRoof(m, X, (d) => L - d, p));
  m.scope("underfloor", () => {
    // the dark skirt and the low floor's pan between the axles
    const front = beside === "front" || beside === "both" || lone ? car.trucks[0]! : -0.25, rear = beside === "rear" || beside === "both" || lone ? car.trucks[1]! : L + 0.25;
    const a = front + reach + 0.03, b = rear - reach - 0.03, w = 1.415, lo = 0.42, y = BODY.B + 0.002;
    m.slab("coachSkirt", [[X(a), y, w], [X(b), y, w], [X(b), lo, w], [X(a), lo, w]], [0, 0, -2 * w]);
    m.slab("under", [[X(a + 0.1), lo + 0.002, 1.3], [X(b - 0.1), lo + 0.002, 1.3], [X(b - 0.3), 0.3, 1.3], [X(a + 0.3), 0.3, 1.3]], [0, 0, -2.6]);
    const n = Math.max(3, Math.round((b - a) / 1.8));
    for (const s of [1, -1]) {
      const at = (d: number, y0: number, y1: number, k: number, mat: string): void => { const z = s * (w + 0.004); m.facets(mat, [[X(d - k), y0, z], [X(d + k), y0, z], [X(d + k), y1, z], [X(d - k), y0, z], [X(d + k), y1, z], [X(d - k), y1, z]], [0, 0, s]); };
      for (let k = 1; k < n; k++) at(a + ((b - a) * k) / n, lo + 0.01, 0.64, 0.008, "slot");
      at((a + b) / 2, 0.638, 0.65, (b - a) / 2 - 0.02, "slot");
      for (const d of [a + 1.1, b - 1.1]) at(d, lo + 0.02, 0.6, 0.11, "slot");
    }
    // the arch over an axle of its own is closed again close behind the wheel
    for (const [q, on] of [[front, beside === "front" || beside === "both"], [rear, beside === "rear" || beside === "both"]] as const) if (on) {
      const e = q < L / 2 ? 1 : -1, d0 = q + e * 0.42, d1 = q + e * reach, zA = BODY.W * BODY.wa, zB = BODY.W * BODY.wl;
      for (const s of [1, -1]) m.slab(p.body, [[X(d0), BODY.B, s * (zB - 0.035)], [X(d1), BODY.B, s * (zB - 0.035)], [X(d1), BODY.A - 0.001, s * (zA - 0.035)], [X(d0), BODY.A - 0.001, s * (zA - 0.035)]], [0, 0, s * 0.035]);
    }
    for (const [q0, q1] of [[0.04, front - reach - 0.03], [rear + reach + 0.03, L - 0.04]] as Pt[]) if (q1 - q0 > 0.3) m.slab("coachSkirt", [[X(q0), y, w], [X(q1), y, w], [X(q1), lo, w], [X(q0), lo, w]], [0, 0, -2 * w]);
  });
  m.scope("roof", () => {
    // the high-voltage cable along the crown, on bushings at the ends that couple to another coach
    const [c0, c1] = [beside === "front" || beside === "both" ? RAISED + 0.1 : 0.62, beside === "rear" || beside === "both" ? L - RAISED - 0.1 : L - 0.62];
    if (c1 - c0 > 0.5) m.rod("cable", [X(c0), C + 0.012, 0], [X(c1), C + 0.012, 0], 0.028, 6);
    const ends: Pt[] = [];
    if (own || beside === "rear") ends.push([0.02, 0.5]);
    if (own || beside === "front") ends.push([L - 0.02, L - 0.5]);
    for (const [q0, q1] of ends) {
      block(m, "roofFrame", ...span(X(q1 - 0.08), X(q1 + 0.08)), C - 0.03, C + 0.2, -0.1, 0.1);
      m.rod("insulatorBrown", [X(q1), C + 0.18, 0], [X(q0), C + 0.29, 0], 0.075, 8);
      m.rod("cable", [X(q0), C + 0.29, 0], [X(q0 - (q1 - q0) * 0.45), C + 0.2, 0], 0.03, 6);
      m.rod("cable", [X(q1 + (q1 - q0) * 0.15), C + 0.16, 0], [X(q1 + (q1 - q0) * 0.6), C + 0.012, 0], 0.028, 6);
    }
  });
}
/** Window spans turned end for end. */
export const turned = (p: readonly Pt[]): Pt[] => { const out: Pt[] = []; for (let i = p.length - 1; i >= 0; i--) out.push([COACH_LENGTH - p[i]![1], COACH_LENGTH - p[i]![0]]); return out; };

// ---------------------------------------------------------------------------
// the running gear

/** The power car's bogie: wheels 4.46, 7.07, 15.24 and 17.80 m behind the tip, 1.04 m across. */
export const BOGIE = { half: 1.3, r: 0.52 } as const;
export const AXLE_R = 0.44;

/** The power car's bogie: a welded frame outside the wheels, coil springs by the axle boxes, an upright damper in the middle and the two long yaw dampers under the body's edge that show most of all. */
export function drawPowerBogie(m: MeshBuilder, xc: number): void {
  const { half, r } = BOGIE, N = 18, ay = r * Math.cos(Math.PI / N);
  for (const dx of [-half, half]) m.scope("wheelset", () => {
    const x = xc + dx;
    m.sweep("steel", "z", ngon(8, 0.1, 0, x, ay), -0.95, ngon(8, 0.1, 0, x, ay), 0.95);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, r, Math.PI / N, x, ay), side(s, 0.665, 0.8));
      extrude(m, "brakeDisc", "z", ngon(12, r * 0.8, 0, x, ay), side(s, 0.8, 0.82));
      extrude(m, "wheel", "z", ngon(8, r * 0.42, 0, x, ay), side(s, 0.82, 0.87));
    }
  });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      // half the beam from its middle out: low between the axles, arched over the boxes
      const top: Pt[] = [[0, 0.62], [0.45, 0.64], [0.85, 0.86], [half + 0.42, 0.86]], low: Pt[] = [[0, 0.36], [0.5, 0.38], [0.9, 0.68], [half + 0.42, 0.72]];
      for (const e of [-1, 1]) {
        const at = (p: readonly Pt[]): Ring => p.map(([x, y]): [number, number] => [xc + e * x, y]);
        const t = at(top), l = at(low), x = xc + e * half;
        if (e > 0) plate(m, "bogieFrame", t, l, ...side(s, 0.94, 1.12)); else plate(m, "bogieFrame", [...t].reverse(), [...l].reverse(), ...side(s, 0.94, 1.12));
        m.scope("axle box", () => {
          extrude(m, "axleBox", "z", ngon(8, 0.2, Math.PI / 8, x, ay), side(s, 0.88, 1.17));
          extrude(m, "steel", "z", ngon(8, 0.12, 0, x, ay), side(s, 1.17, 1.21));
          // the box's arm back to the beam and the guard hung ahead of the wheel
          const arm: Ring = [[x - e * 0.14, 0.42], [x - e * 0.8, 0.36], [x - e * 0.8, 0.5], [x - e * 0.14, 0.64]];
          extrude(m, "axleBox", "z", arm, side(s, 0.96, 1.1));
          m.slab("bogieFrame", [[x + e * 0.32, 0.72, s * 0.96], [x + e * 0.44, 0.72, s * 0.96], [x + e * 0.62, 0.2, s * 0.86], [x + e * 0.52, 0.18, s * 0.86]], [0, 0, s * 0.1]);
          m.rod("hose", [x + e * 0.1, ay - 0.05, s * 1.18], [x + e * 0.42, 0.24, s * 1.1], 0.016, 4);
        });
        m.scope("primary suspension", () => {
          for (const q of [-0.3, 0.3]) {
            const ring = (rr: number): Ring => ngon(6, rr, 0, x + q, s * 1.03);
            m.prism("spring", ring(0.1), 0.48, 0.7);
          }
          m.rod("damper", [x + e * 0.17, 0.46, s * 1.24], [x + e * 0.17, 0.82, s * 1.2], 0.04, 6);
        });
        m.scope("yaw damper", () => {
          // from the body's bracket by the middle out over the axle, its pale label on the cylinder
          const z = s * 1.31, y = 0.86;
          m.rod("damper", [xc + e * 0.33, y, z], [xc + e * 0.98, y + 0.012, z], 0.052, 6);
          m.rod("steel", [xc + e * 0.98, y + 0.012, z], [xc + e * 1.12, y + 0.015, z], 0.032, 6);
          m.rod("lampBox", [xc + e * 0.78, y + 0.008, z], [xc + e * 0.86, y + 0.01, z], 0.0555, 6);
          block(m, "bogieFrame", ...span(xc + e * 0.18, xc + e * 0.34), 0.68, 0.925, ...side(s, 1.2, 1.37));
          block(m, "bogieFrame", ...span(xc + e * 1.1, xc + e * 1.24), 0.78, 0.94, ...side(s, 1.12, 1.37));
        });
      }
      m.scope("side bearing", () => {
        // the upright damper in the middle over the anchor's box, the air spring behind it
        m.rod("damper", [xc, 0.56, s * 1.28], [xc, 0.9, s * 1.28], 0.055, 8);
        m.rod("axleBox", [xc, 0.84, s * 1.28], [xc, 0.905, s * 1.28], 0.062, 8);
        block(m, "axleBox", xc - 0.22, xc + 0.22, 0.42, 0.57, ...side(s, 1.1, 1.36));
        m.prism("rubberSpring", ngon(10, 0.27, 0, xc, s * 0.98), 0.62, 0.8);
        m.prism("bogieFrame", ngon(10, 0.3, 0, xc, s * 0.98), 0.8, 1.17);
      });
    }
    for (const dx of [-0.3, 0.3]) block(m, "bogieFrame", xc + dx - 0.13, xc + dx + 0.13, 0.4, 0.66, -0.96, 0.96);
  });
  m.scope("motors", () => {
    for (const e of [-1, 1]) {
      const q = ngon(8, 0.27, 0, xc + e * (half - 0.58), 0.6);
      m.sweep("bogieFrame", "z", q, -0.55, q, 0.45);
    }
  });
}

/** A lone coach's axle at x: its guide rods reach in under the car alone. */
export function drawLoneAxle(m: MeshBuilder, xc: number): void { talgoAxle(m, xc); m.scope("guide rods", () => guideRods(m, xc, -Math.sign(xc))); }

/** A Talgo axle: two wheels turning each on its own in a yoke, and the guide rods that steer it from the cars either side. */
export function drawCoachAxle(m: MeshBuilder, xc: number): void {
  talgoAxle(m, xc);
  m.scope("guide rods", () => { guideRods(m, xc, -1); guideRods(m, xc, 1); });
}
/** The guide rods of an axle toward the car at its side e, low ahead and high behind. */
function guideRods(m: MeshBuilder, xc: number, e: number): void {
  for (const s of [-1, 1]) {
    m.rod("damper", [xc + e * 0.08, e > 0 ? 0.34 : 0.62, s * 1.17], [xc + e * 0.92, e > 0 ? 0.5 : 0.7, s * 1.2], 0.034, 6);
    block(m, "bogieFrame", ...span(xc + e * 0.86, xc + e * 1.0), e > 0 ? 0.43 : 0.62, 0.76, ...side(s, 1.1, 1.26));
  }
}
