// The Eurostar e300's cars behind the nose (eurostar373Nose.ts). The power car: the crew door between its
// tall handrails, the long ribbed grilles, the ribbed roof with its dark intakes and the pantographs' well.
// The trailers: the ribbed roof, the door's handle, the joints; the one beside a power car with its grille.
// The deep skirts between the bogies.
//
// Measured on 3211 (cameras of the nose), 3104 at Wandsworth Road, 3204 at Etaples and the roofs at Paris
// Nord; assets/eurostar-373/SOURCES.md. Body d runs from the body's front end: a power car's JOIN behind
// its tip (`tip`), a trailer's 0.25 m behind its joint.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";
import { insulator, singleArm } from "./czElectricKit.ts";
import type { At } from "./eurostar373Skin.ts";
import { BODY, CROWN, JOIN } from "./eurostar373Shape.ts";
import { cabSide, isBlue, LINE_BLUE } from "./eurostar373Nose.ts";
import { REACH } from "./eurostar373Bogie.ts";

export const TRAILER_SECTION = { S: 2.95, C: 3.45 } as const;
const ARC = 8;

// ---------------------------------------------------------------------------
// a car's side as a section, and paint laid on it

/** The body's section up the side and over the roof to the crown, [y, half width], as the series kit draws it. */
const sectionOf = (S: number, C: number): Pt[] => [
  [BODY.B, BODY.W * 0.9], [BODY.A, BODY.W * 0.97], [BODY.Y, BODY.W], [S, BODY.W * BODY.lean],
  ...Array.from({ length: ARC }, (_, k): Pt => { const a = ((k + 1) / ARC) * (Math.PI / 2); return [S + (C - S) * Math.sin(a), Math.max(0, BODY.W * BODY.lean * Math.cos(a))]; }),
];
/** A car's flank: its places along x, its section, and on a power car the crown still rising behind the cap. */
interface Flank { m: MeshBuilder; X: At; section: readonly Pt[]; S: number; C: number; rising: boolean }
const RISE = CROWN[1]![0];
const lift = (f: Flank, d: number, y: number): number => {
  if (!f.rising || y <= f.S || d >= RISE) return y;
  const top = CROWN[0]![1] + (f.C - CROWN[0]![1]) * Math.max(0, d / RISE);
  return f.S + ((y - f.S) * (top - f.S)) / (f.C - f.S);
};
const facing = (sec: readonly Pt[], i: number): Pt => { const [y0, z0] = sec[i]!, [y1, z1] = sec[i + 1]!, l = Math.hypot(y1 - y0, z1 - z0); return [(z0 - z1) / l, (y1 - y0) / l]; };
/** At fold i the offset that keeps paint on both its facets joined. */
const foldAt = (sec: readonly Pt[], i: number): Pt => {
  if (i === sec.length - 1) return [1, 0];
  const a = facing(sec, Math.max(0, i - 1)), b = facing(sec, i), k = 1 + a[0] * b[0] + a[1] * b[1];
  return [(a[0] + b[0]) / k, (a[1] + b[1]) / k];
};
/** The part of an outline on one side of a level of its axis. */
const clip = (p: readonly Pt[], axis: 0 | 1, lim: number, up: number): Pt[] => {
  const q: Pt[] = [], o = axis === 0 ? 1 : 0;
  for (let k = 0; k < p.length; k++) {
    const a = p[k]!, b = p[(k + 1) % p.length]!, f = (a[axis] - lim) * up, g = (b[axis] - lim) * up;
    if (f >= -1e-9) q.push(a);
    if ((f > 1e-9 && g < -1e-9) || (f < -1e-9 && g > 1e-9)) { const v = a[o] + ((b[o] - a[o]) * f) / (f - g); q.push(axis === 0 ? [lim, v] : [v, lim]); }
  }
  return q;
};
/** A convex outline [d, y] painted on side s, `proud` off it, cut where the section folds; y runs up the side and on over the roof. */
function paint(f: Flank, s: number, mat: string, poly: readonly Pt[], proud = 0.004): void {
  const ds = poly.map((q) => q[0]);
  if (f.rising && Math.min(...ds) < RISE - 1e-6 && Math.max(...ds) > RISE + 1e-6) {
    paint(f, s, mat, clip(poly, 0, RISE, -1), proud);
    paint(f, s, mat, clip(poly, 0, RISE, 1), proud);
    return;
  }
  const sec = f.section;
  for (let i = 0; i + 1 < sec.length; i++) {
    const [y0, z0] = sec[i]!, [y1, z1] = sec[i + 1]!, p = clip(clip(poly, 1, y0, 1), 1, y1, -1);
    if (p.length < 3) continue;
    const n = facing(sec, i), n0 = foldAt(sec, i), n1 = foldAt(sec, i + 1);
    const at = (q: Pt): Vec3 => {
      const k = (q[1] - y0) / (y1 - y0);
      return [f.X(q[0]), lift(f, q[0], q[1]) + (n0[0] + (n1[0] - n0[0]) * k) * proud, s * Math.max(0, z0 + (z1 - z0) * k + (n0[1] + (n1[1] - n0[1]) * k) * proud)];
    };
    const pts: Vec3[] = [];
    for (let k = 1; k + 1 < p.length; k++) if (Math.abs((p[k]![0] - p[0]![0]) * (p[k + 1]![1] - p[0]![1]) - (p[k + 1]![0] - p[0]![0]) * (p[k]![1] - p[0]![1])) > 1e-7) pts.push(at(p[0]!), at(p[k]!), at(p[k + 1]!));
    if (pts.length) f.m.facets(mat, pts, [0, n[0], s * n[1]]);
  }
}
const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
/** A rectangle's outline, w wide. */
function outline(f: Flank, s: number, mat: string, d0: number, d1: number, y0: number, y1: number, w: number, proud = 0.005): void {
  for (const r of [rect(d0, d1, y0, y0 + w), rect(d0, d1, y1 - w, y1), rect(d0, d0 + w, y0 + w, y1 - w), rect(d1 - w, d1, y0 + w, y1 - w)]) paint(f, s, mat, r, proud);
}
/** A line over the whole section at d. */
const hoop = (f: Flank, mat: string, d: number, w: number, y0: number): void => { for (const s of [1, -1]) paint(f, s, mat, rect(d - w / 2, d + w / 2, y0, f.C), 0.008); };
const span = (a: number, b: number): [number, number] => [Math.min(a, b), Math.max(a, b)];
/** The roof's height at half width z. */
const roofAt = (f: Flank, z: number): number => edgeAt(f.section.slice(3).map((q): Pt => [-q[1], q[0]]), -z);

// ---------------------------------------------------------------------------
// the operator's name

/** Loose triangles of a pen stroke through points, w wide in its middle and `tip` of that at its ends, its corners rounded off. */
function stroke(p: readonly Pt[], w: number, tip: number): Pt[] {
  const q: Pt[] = [p[0]!, ...p.slice(1).flatMap((b, i): Pt[] => { const a = p[i]!; return [[a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]]; }), p[p.length - 1]!];
  const n = q.length - 1, edge = q.map((c, i): [Pt, Pt] => {
    const a = q[Math.max(0, i - 1)]!, b = q[Math.min(n, i + 1)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, h = (w / 2) * (tip + (1 - tip) * Math.sin((Math.PI * i) / n));
    return [[c[0] - ((b[1] - a[1]) / l) * h, c[1] + ((b[0] - a[0]) / l) * h], [c[0] + ((b[1] - a[1]) / l) * h, c[1] - ((b[0] - a[0]) / l) * h]];
  });
  return edge.slice(1).flatMap((b, i): Pt[] => { const a = edge[i]!; return [a[1], b[1], b[0], a[1], b[0], a[0]]; });
}
/** The name on the cab's side, read from r = 0: [paint, triangles in (r, y)], and how far it runs. */
function nameOf(blue: boolean): { from: number; to: number; ink: Array<{ mat: string; tris: Pt[] }> } {
  if (blue) return { from: 3.78, to: 6.02, ink: [
    // the white "e" of the 2011 brand and the ribbon that runs out of it, the name in yellow under them
    { mat: "white", tris: [...stroke([[0.12, 2.1], [0.5, 2.18], [0.72, 2.36], [0.64, 2.56], [0.4, 2.57], [0.24, 2.46], [0.12, 2.27], [0.04, 2.0], [0.16, 1.74], [0.36, 1.76]], 0.095, 0.4), ...stroke([[0.3, 2.13], [0.74, 2.28], [1.05, 2.26], [1.4, 2.09], [1.74, 2.07], [2.22, 2.33]], 0.11, 0.15)] },
    { mat: "noseYellow", tris: strokeText("EUROSTAR", 0.86, 1.82, 0.16, 0.105, 0.042, false, 0.032) },
  ] };
  const wave = (r: number, y: number, l: number): Pt[] => stroke([[r, y - 0.05], [r + l * 0.16, y + 0.025], [r + l * 0.42, y + 0.035], [r + l * 0.62, y - 0.012], [r + l * 0.85, y - 0.015], [r + l, y + 0.05]], 0.08, 0.12);
  const star: Pt[] = Array.from({ length: 10 }, (_, i): Pt => { const t = Math.PI / 2 + (Math.PI * i) / 5, q = i % 2 ? 0.026 : 0.062; return [1.3 + q * Math.cos(t), 2.44 + q * Math.sin(t)]; });
  return { from: 3.08, to: 6.02, ink: [
    { mat: "navy", tris: [...wave(0.27, 2.34, 0.66), ...wave(0.16, 2.15, 0.76), ...wave(0.05, 1.96, 0.86)] },
    { mat: "wordmark", tris: [...star.flatMap((a, i): Pt[] => [[1.3, 2.44], a, star[(i + 1) % 10]!]), ...strokeText("eurostar", 0.06, 1.62, 0.29, 0.21, 0.16, false, 0.05)] },
  ] };
}

// ---------------------------------------------------------------------------
// the power car

const tip = (d: number): number => Math.round((d - JOIN) * 1e4) / 1e4;
/** The crew's door behind the cab, d behind the body's front end, and its sill and head. */
export const CREW_DOOR = { d: [tip(6.36), tip(6.94)], y: [1.36, 3.05] } as const;
/** The machine room's grilles: the long one, the narrow one, a plain panel, the two at the rear; d behind the tip. */
const GRILLES: Pt[] = [[7.2, 15.82], [15.92, 16.98], [19.0, 20.17], [20.25, 21.42]];
const GRILLE_Y: Pt = [1.63, 3.08];
export const PANTOGRAPH = tip(20.0);
/** The bare roof the pantographs stand on in their well. */
export const SEAT = 3.89;
const WELL: Pt = [tip(14.7), tip(21.5)];

/** A ribbed grille in its thin frame. */
function grille(f: Flank, s: number, d0: number, d1: number, y0: number, y1: number): void {
  paint(f, s, "grille", rect(d0, d1, y0, y1), 0.004);
  const n = Math.round((d1 - d0) / 0.135);
  for (let k = 0; k < n; k++) { const d = d0 + ((d1 - d0) * (k + 0.5)) / n; paint(f, s, "grilleRib", rect(d - 0.02, d + 0.02, y0 + 0.03, y1 - 0.03), 0.012); }
  outline(f, s, "grilleFrame", d0 - 0.03, d1 + 0.03, y0 - 0.03, y1 + 0.03, 0.03, 0.014);
}

/** The deep skirt between two bogies' openings from the body's foot nearly to the rails, its rear end slanting. */
function deepSkirt(f: Flank, d0: number, d1: number, slant: Pt, louvre: number | null): void {
  const { m, X } = f, zt = BODY.W * 0.9, lo = 0.36, zl = 1.2, a = d0 + slant[0], b = d1 - slant[1], e = Math.sign(X(0) - X(1));
  const at = (d: number, y: number, s: number, off = 0): Vec3 => [X(d), y, s * (zl + ((zt - zl) * (y - lo)) / (BODY.B - lo) + off)];
  const quad = (mat: string, p: readonly Vec3[], n: Vec3): void => m.facets(mat, [p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!], n);
  m.scope("deep skirt", () => {
    for (const s of [1, -1]) {
      quad("skirtE", [at(d0, BODY.B, s), at(d1, BODY.B, s), at(b, lo, s), at(a, lo, s)], [0, -0.1, s]);
      const n = Math.max(3, Math.round((d1 - d0) / 1.45));
      for (let k = 1; k < n; k++) { const d = a + ((b - a) * k) / n; quad("skirtSeam", [at(d, BODY.B, s, 0.004), at(d + 0.02, BODY.B, s, 0.004), at(d + 0.02, lo, s, 0.004), at(d, lo, s, 0.004)], [0, 0, s]); }
      if (louvre !== null) for (let k = 0; k < 3; k++) { const d = louvre + k * 0.2; quad("under", [at(d - 0.1, BODY.B - 0.03, s, 0.005), at(d + 0.02, BODY.B - 0.03, s, 0.005), at(d + 0.12, lo + 0.04, s, 0.005), at(d, lo + 0.04, s, 0.005)], [0, 0, s]); }
    }
    quad("under", [at(a, lo, 1), at(b, lo, 1), at(b, lo, -1), at(a, lo, -1)], [0, -1, 0]);
    quad("under", [at(d0, BODY.B, 1), at(d0, BODY.B, -1), at(a, lo, -1), at(a, lo, 1)], [e, -0.1, 0]);
    quad("under", [at(d1, BODY.B, 1), at(d1, BODY.B, -1), at(b, lo, -1), at(b, lo, 1)], [-e, -0.1, 0]);
  });
}

/** The ribbed roof between its smooth edges: fine lines along it. */
function ribs(f: Flank, d0: number, d1: number, step: number): void {
  const n = 7, y0 = f.S + (f.C - f.S) * 0.36;
  for (const s of [1, -1]) {
    paint(f, s, "roofGrey", rect(d0, d1, y0, f.C), 0.003);
    paint(f, s, "seam", rect(d0, d1, y0 - 0.012, y0 + 0.004), 0.006);
    // even across the roof
    for (let k = 1; k <= n; k++) { const z = 1.02 - k * step, y = roofAt(f, z), y1 = roofAt(f, z - 0.02); if (z > 0.02) paint(f, s, "roofRib", rect(d0 + 0.05, d1 - 0.05, y, y1), 0.007); }
  }
}

function powerRoof(f: Flank, length: number): void {
  const { m, X } = f, C = f.C, a = X(WELL[0]), b = X(WELL[1]);
  m.scope("ribbed roof", () => {
    ribs(f, tip(7.4), WELL[0] - 0.1, 0.14);
    for (const s of [1, -1]) paint(f, s, "roofGrey", rect(tip(5.1), tip(7.38), 3.6, C), 0.003);
    hoop(f, "seam", tip(5.075), 0.03, 3.3);
    hoop(f, "seam", tip(7.39), 0.03, 3.6);
    hoop(f, "seam", tip(10.9), 0.02, 3.6);
  });
  m.scope("intakes", () => {
    // the dark pair behind the cap's cover, the small one ahead of the well on one side
    for (const [s, a, b, z0, z1] of [[1, 7.55, 8.95, 0.24, 0.92], [-1, 7.55, 8.95, 0.24, 0.92], [1, 13.5, 14.2, 0.35, 0.8]] as const) {
      const y0 = roofAt(f, z1), y1 = roofAt(f, z0);
      paint(f, s, "intake", rect(tip(a), tip(b), y0, y1), 0.009);
      for (let k = 1; k < 5; k++) { const d = tip(a + ((b - a) * k) / 5); paint(f, s, "roofRib", rect(d - 0.012, d + 0.012, y0, y1), 0.013); }
    }
  });
  // the open well: its dark floor along the roof's curve, the coaming round it, the covers at its sides
  m.scope("pantograph well", () => {
    const hw = 1.0, y0 = roofAt(f, hw), top = C + 0.03;
    for (const s of [1, -1]) {
      paint(f, s, "intake", rect(WELL[0], WELL[1], y0, C), 0.006);
      paint(f, s, "roofGrey", rect(WELL[0] - 0.1, WELL[1] + 0.1, 3.56, y0), 0.006);
      const y = y0 - 0.02;
      m.slab("roofGrey", [[a, y, s * hw], [b, y, s * hw], [b, y + 0.09, s * (hw - 0.03)], [a, y + 0.09, s * (hw - 0.03)]], [0, 0.02, -s * 0.04]);
      // the covers beside the pantographs, sloping with the roof
      for (const d of [15.4, 18.2]) { const [xa, xb] = span(X(tip(d)), X(tip(d + 1.1))); m.slab("roofGrey", [[xa, y + 0.04, s * 0.95], [xb, y + 0.04, s * 0.95], [xb, C + 0.0, s * 0.66], [xa, C + 0.0, s * 0.66]], [0, 0.035, 0]); }
    }
    for (const d of WELL) block(m, "roofGrey", X(d) - 0.03, X(d) + 0.03, C - 0.12, top, -0.62, 0.62);
    // the machinery between the arms
    for (const [d, z, h] of [[18.6, -0.3, 0.16], [18.6, 0.05, 0.2], [15.3, -0.35, 0.14]] as const) block(m, "bogieFrame", X(tip(d)) - 0.22, X(tip(d)) + 0.22, C - 0.09, C - 0.09 + h, z - 0.12, z + 0.12);
  });
  // the second pantograph (the other current), folded ahead of the raised one, and the line between them
  m.scope("folded pantograph", () => {
    singleArm(m, { xc: X(tip(16.9)), roofY: SEAT, baseY: C + 0.22, h: 1, raised: false });
    for (const d of [15.2, 18.45]) insulator(m, X(tip(d)), 0.5, C - 0.06, C + 0.22);
    m.rod("pantograph", [X(tip(15.2)), C + 0.23, 0.5], [X(tip(18.45)), C + 0.23, 0.5], 0.02, 4);
  });
  // the smooth end behind the well
  m.scope("rear end", () => { for (const s of [1, -1]) paint(f, s, "roofGrey", rect(WELL[1] + 0.1, length - 0.02, 3.6, C), 0.003); });
}

/** A power car behind its nose. */
export function powerFittings(m: MeshBuilder, X: At, car: { length: number; trucks: readonly number[] }): void {
  const f: Flank = { m, X, section: sectionOf(BODY.S, BODY.C), S: BODY.S, C: BODY.C, rising: true }, blue = isBlue(m), e = Math.sign(X(0) - X(1));
  const [n0, n1] = [car.trucks[0]!, car.trucks[1]!];
  m.scope("underframe", () => {
    deepSkirt(f, n0 + REACH + 0.02, n1 - REACH - 0.02, [0.04, 0.5], null);
    // the low corner behind the rear bogie
    for (const s of [1, -1]) m.slab("skirtE", [[X(n1 + REACH + 0.02), BODY.B + 0.02, s * 1.2], [X(car.length), BODY.B + 0.02, s * 1.2], [X(car.length), 0.5, s * 1.17], [X(car.length - 0.35), 0.5, s * 1.17]], [0, 0, -s * 0.05]);
  });
  const on = cabSide(X), name = nameOf(blue);
  for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => {
    m.scope("grilles", () => { for (const [a, b] of GRILLES) grille(f, s, tip(a), tip(b), ...GRILLE_Y); });
    m.scope("crew door", () => {
      const [d0, d1] = CREW_DOOR.d;
      for (const d of [d0 - 0.08, d1 + 0.09]) {
        // inside the W6a gauge (2.82 m): the rail's foot lies close to the widest part of the side
        const z = (y: number): number => s * Math.min(edgeAt(f.section, y) + 0.035, 1.391);
        m.rod("handrail", [X(d), 1.3, z(1.3)], [X(d), 2.58, z(2.58)], 0.018, 6);
        for (const y of [1.36, 1.95, 2.52]) block(m, "handrail", X(d) - 0.018, X(d) + 0.018, y - 0.018, y + 0.018, ...side(s, edgeAt(f.section, y) - 0.005, Math.min(edgeAt(f.section, y) + 0.035, 1.4)));
      }
      // the footholds under it, the ladder down past the bogie
      paint(f, s, "intake", rect(d0 + 0.14, d1 - 0.14, 1.1, 1.26), 0.006);
      for (const y of [0.46, 0.76]) block(m, "steel", ...span(X(d0 + 0.1), X(d1 - 0.1)), y, y + 0.03, ...side(s, 1.22, 1.4));
      for (const d of [d0 + 0.1, d1 - 0.1]) block(m, "steel", X(d) - 0.015, X(d) + 0.015, 0.46, 1.06, ...side(s, 1.24, 1.28));
      outline(f, s, "seam", tip(5.72), tip(6.2), 1.62, 3.12, 0.012, 0.004);
    });
    m.scope("name", () => {
      for (const { mat, tris } of name.ink) m.facets(mat, tris.map((q): Vec3 => {
        const d = s * e > 0 ? name.to - q[0] : name.from + q[0];
        return d < JOIN ? on("side", [d, q[1]], s, 0.012) : [X(tip(d)), q[1], s * (edgeAt(f.section, q[1]) + 0.012)];
      }), [0, 0, s]);
    });
    m.scope("paint", () => {
      if (blue) {
        for (const d of [8.3, 11.6, 14.4]) paint(f, s, "seam", rect(tip(d), tip(d) + 0.2, 1.2, 1.24), 0.005);
      } else {
        // the yellow over the cab running out along the cantrail
        paint(f, s, "noseYellow", [[0, 3.25], [0.35, 3.262], [0.85, 3.285], [0.85, 3.3], [0.35, 3.42], [0, 3.455]], 0.005);
      }
      paint(f, s, "seam", rect(0, car.length, 1.055, 1.067), 0.005);
    });
  });
  m.scope("roof", () => powerRoof(f, car.length));
}

// ---------------------------------------------------------------------------
// the trailers

/** Which end of a trailer stands beside a power car, with the grille: the front, the rear, neither. */
export type GrilleEnd = "front" | "rear" | "none";
/** A trailer's length between its end walls. */
export const TRAILER = 18.7 - 0.5;
/** Three wide windows and the door in line with them near the rear end. */
export const WINDOWS: Pt[] = [[2.15, 6.0], [6.42, 10.27], [10.69, 14.54]];
export const DOOR: Pt = [14.98, 15.78];
/** The trailer beside a power car: the grille, the door, a wider first window. */
export const END_WINDOWS: Pt[] = [[4.78, 8.88], [9.3, 12.95], [13.37, 17.02]];
export const END_DOOR: Pt = [3.6, 4.4];
const END_GRILLE: Pt = [0.55, 3.25];
export const WINDOW_Y: Pt = [1.95, 2.64];
/** The 2011 scheme's yellow line under the windows. */
export const LINE_TRAILER: Pt = [1.79, 1.87];

function trailerSide(f: Flank, s: number, end: GrilleEnd, length: number, blue: boolean): void {
  const { m, X } = f, at = (d: number): number => (end === "rear" ? length - d : d);
  const R = (d0: number, d1: number, y0: number, y1: number): Pt[] => { const [a, b] = span(at(d0), at(d1)); return rect(a, b, y0, y1); };
  const beside = end !== "none", door = beside ? END_DOOR : DOOR;
  m.scope("window posts", () => {
    for (const [a, b] of beside ? END_WINDOWS : WINDOWS) { const c = (a + b) / 2; paint(f, s, "rubber", R(c - 0.022, c + 0.022, WINDOW_Y[0] + 0.05, WINDOW_Y[1] - 0.05), 0.02); }
  });
  m.scope("door fittings", () => {
    // the bent grab handle, the button, the destination panel over the door
    const h = door[0] + (beside ? 1.15 : -0.42), out = 0.008, z = (y: number): number => s * (edgeAt(f.section, y) + out), k = beside ? 1 : -1;
    m.rod("handrail", [X(at(h)), 1.72, z(1.72)], [X(at(h)), 1.5, z(1.5)], 0.016, 5);
    m.rod("handrail", [X(at(h)), 1.5, z(1.5)], [X(at(h + k * 0.2)), 1.48, z(1.48)], 0.016, 5);
    paint(f, s, "seam", R(door[0] - 0.17, door[0] - 0.09, 1.9, 2.05), 0.006);
    paint(f, s, "seam", R(door[0] - 0.04, door[1] + 0.04, 2.875, 2.89), 0.006);
    block(m, "steel", ...span(X(at(door[0] + 0.04)), X(at(door[1] - 0.04))), 1.14, 1.18, ...side(s, 1.33, 1.4));
  });
  if (beside) m.scope("grille", () => {
    const [a, b] = span(at(END_GRILLE[0]), at(END_GRILLE[1])), post = at(END_GRILLE[0] + 0.52);
    const y: Pt = [1.52, 2.74];
    grille(f, s, ...(end === "front" ? [a, post - 0.045] as const : [post + 0.045, b] as const), ...y);
    grille(f, s, ...(end === "front" ? [post + 0.045, b] as const : [a, post - 0.045] as const), ...y);
    paint(f, s, "seam", R(END_GRILLE[1] + 0.13, END_GRILLE[1] + 0.22, 2.35, 2.5), 0.006);
  });
  m.scope("paint", () => {
    paint(f, s, "seam", rect(0, length, 1.055, 1.067), 0.005);
    if (blue && beside) {
      // the blue and its line drop to the power car's level round the door
      for (const [a, b] of [[0, END_DOOR[0] - 0.005], [END_DOOR[1] + 0.005, 4.95]] as const) {
        paint(f, s, "blue", R(a, b, LINE_BLUE[1], LINE_TRAILER[1] + 0.005), 0.0045);
        paint(f, s, "noseYellow", R(a, b, LINE_BLUE[0], LINE_BLUE[1]), 0.0045);
        paint(f, s, "faceBase", R(a, b, BODY.Y, LINE_BLUE[0]), 0.0045);
      }
      const drop: Pt[] = [[4.95, 1.412], [5.08, 1.45], [5.2, 1.54], [5.32, 1.68], [5.45, 1.79], [5.62, 1.83]];
      drop.slice(1).forEach((q, i) => {
        const p = drop[i]!, w = 0.052;
        paint(f, s, "blue", [[at(p[0]), p[1] + w], [at(q[0]), q[1] + w], [at(q[0]), 1.875], [at(p[0]), 1.875]], 0.0045);
        paint(f, s, "noseYellow", [[at(p[0]), p[1] - w], [at(q[0]), q[1] - w], [at(q[0]), q[1] + w], [at(p[0]), p[1] + w]], 0.006);
      });
    }
  });
}

/** A trailer: `end` where it stands beside a power car. */
export function trailerFittings(m: MeshBuilder, X: At, car: { length: number; trucks: readonly number[] }, end: GrilleEnd): void {
  const f: Flank = { m, X, section: sectionOf(TRAILER_SECTION.S, TRAILER_SECTION.C), S: TRAILER_SECTION.S, C: TRAILER_SECTION.C, rising: false }, blue = isBlue(m), L = car.length;
  for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => trailerSide(f, s, end, L, blue));
  m.scope("underframe", () => {
    const a = car.trucks[0]! + REACH + 0.02, b = car.trucks[1]! - REACH - 0.02;
    deepSkirt(f, a, b, [0.3, 0.3], end === "rear" ? b - 2.2 : a + 1.7);
  });
  m.scope("roof", () => {
    ribs(f, 0.12, L - 0.12, 0.14);
    for (const d of [L / 3, (2 * L) / 3]) hoop(f, "seam", d, 0.02, 3.14);
    for (const s of [1, -1]) {
      const y0 = roofAt(f, 0.72), y1 = roofAt(f, 0.3);
      for (const d of [1.2, L - 1.9]) paint(f, s, "intake", rect(d, d + 0.7, y0, y1), 0.01);
    }
  });
}
