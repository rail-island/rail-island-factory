// The Blue Arrow's cars behind the noses (cnBlueArrowNose.ts): the power car's crew door, the
// Guangshen Railway's logo and name, the louvres along the roof's edges, the pantographs' line on its
// tall insulators; the coaches' window band and end air-conditioning; the deep skirts between the
// bogies, cut slanting at their rear, and the bogies. Places measured with the cameras fitted to the
// photographs in assets/cr-blue-arrow/ (docs/models/china-units-3.md, "The DJJ1 Blue Arrow's body").
// Body d runs from the body's front end: the nose's joint, or a coach's end 0.25 m behind its coupling plane.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText } from "./strokeFont.ts";
import { extrude } from "./dieselParts.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { insulator, singleArm } from "./czElectricKit.ts";
import { JOIN, LINE, SECTION } from "./cnBlueArrowNose.ts";
import { COMPANY, HAN, LOGO, stroke } from "./cnBlueArrowMarks.ts";

/** The body's foot over the bogies. */
const FOOT = SECTION.B;

type At = (d: number) => number;
/** A car's side by height, from the foot over the shoulder to the crown, [y, half width]; the body's length. */
interface Wall { X: At; knots: Pt[]; C: number; end: number }

function wallOf(X: At, C: number, end: number): Wall {
  const b = SECTION, q = 2 / b.roofPower, knots: Pt[] = [[b.B, b.wl], [b.A, b.wa], [b.Y, b.W], [b.S, b.W * b.lean]];
  for (let k = 1; k <= b.arc; k++) { const a = (k / b.arc) * (Math.PI / 2); knots.push([b.S + (C - b.S) * Math.sin(a) ** q, b.W * b.lean * Math.max(0, Math.cos(a)) ** q]); }
  return { X, knots, C, end };
}
/** The outward normal [y, z] of the wall's facet i, and at fold i the offset that keeps paint on both its facets joined. */
const facing = (w: Wall, i: number): Pt => { const a = w.knots[i]!, b = w.knots[i + 1]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(a[1] - b[1]) / l, (b[0] - a[0]) / l]; };
const foldAt = (w: Wall, i: number): Pt => {
  const a = facing(w, Math.max(0, i - 1)), b = facing(w, Math.min(w.knots.length - 2, i)), k = 1 + a[0] * b[0] + a[1] * b[1];
  return [(a[0] + b[0]) / k, (a[1] + b[1]) / k];
};
const zAt = (w: Wall, y: number): number => edgeAt(w.knots, y);
/** The height at which the roof is z wide (half). */
const heightAt = (w: Wall, z: number): number => { for (let i = 4; i < w.knots.length; i++) { const a = w.knots[i - 1]!, b = w.knots[i]!; if (b[1] <= z) return a[0] + ((b[0] - a[0]) * (a[1] - z)) / (a[1] - b[1]); } return w.C; };

/** The part of a convex polygon on one side of a line across axis k: over `lim` (up 1) or under it (up -1). */
function clip(p: readonly Pt[], k: 0 | 1, lim: number, up: number): Pt[] {
  const q: Pt[] = [], o: 0 | 1 = k === 0 ? 1 : 0;
  for (let i = 0; i < p.length; i++) {
    const a = p[i]!, b = p[(i + 1) % p.length]!, f = (a[k] - lim) * up, g = (b[k] - lim) * up;
    if (f >= -1e-9) q.push(a);
    if ((f > 1e-9 && g < -1e-9) || (f < -1e-9 && g > 1e-9)) { const at = a[o] + ((b[o] - a[o]) * f) / (f - g); q.push(k === 0 ? [lim, at] : [at, lim]); }
  }
  return q;
}
/** A convex polygon [d, y] painted on side s, `proud` off it, cut where the section folds; y runs up the side and on over the roof to the crown. */
function paint(m: MeshBuilder, w: Wall, s: number, mat: string, poly: readonly Pt[], proud = 0.004): void {
  for (let i = 0; i + 1 < w.knots.length; i++) {
    const lo = w.knots[i]!, hi = w.knots[i + 1]!, p = clip(clip(poly, 1, lo[0], 1), 1, hi[0], -1);
    if (p.length < 3) continue;
    const n = facing(w, i), n0 = foldAt(w, i), n1 = foldAt(w, i + 1);
    const at = (q: Pt): Vec3 => {
      const k = (q[1] - lo[0]) / (hi[0] - lo[0]);
      return [w.X(q[0]), q[1] + (n0[0] + (n1[0] - n0[0]) * k) * proud, s * Math.max(0, lo[1] + (hi[1] - lo[1]) * k + (n0[1] + (n1[1] - n0[1]) * k) * proud)];
    };
    const pts: Vec3[] = [], o = p[0]!;
    for (let k = 1; k + 1 < p.length; k++) { const a = p[k]!, b = p[k + 1]!; if (Math.abs((a[0] - o[0]) * (b[1] - o[1]) - (b[0] - o[0]) * (a[1] - o[1])) > 1e-7) pts.push(at(o), at(a), at(b)); }
    if (pts.length) m.facets(mat, pts, [0, n[0], s * n[1]]);
  }
}
const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
/** A rectangle with its corners cut. */
const plaque = (d0: number, d1: number, y0: number, y1: number, r: number): Pt[] => [[d0 + r, y0], [d1 - r, y0], [d1, y0 + r], [d1, y1 - r], [d1 - r, y1], [d0 + r, y1], [d0, y1 - r], [d0, y0 + r]];
/** Loose painted triangles [d, y]. */
function decal(m: MeshBuilder, w: Wall, s: number, mat: string, tris: readonly Pt[], proud: number): void {
  m.facets(mat, tris.map((q): Vec3 => [w.X(q[0]), q[1], s * (zAt(w, q[1]) + proud)]), [0, 0, s]);
}
/** A rectangle on the roof between two d, `hw` to either side. */
const plan = (X: At, d0: number, d1: number, hw: number): Ring => { const r: Ring = [[X(d0), -hw], [X(d0), hw], [X(d1), hw], [X(d1), -hw]]; return X(0) > X(1) ? [...r].reverse() : r; };
const span = (a: number, b: number): [number, number] => [Math.min(a, b), Math.max(a, b)];

// ---------------------------------------------------------------------------
// layout (body d)

const tip = (d: number): number => Math.round((d - JOIN) * 1e4) / 1e4;
/** n windows, `w` wide and `pitch` apart, the first from d0. */
const row = (d0: number, n: number, w: number, pitch: number): Pt[] => Array.from({ length: n }, (_, i): Pt => { const d = Math.round((d0 + i * pitch) * 1e4) / 1e4; return [d, Math.round((d + w) * 1e4) / 1e4]; });
export const DOOR_W = 0.9;
/** A coach between its end walls. */
export const COACH = 25;
/** A coach: a door at each end, one long dark band with a window before the saloon, nine wide ones and two small ones. */
export const COACH_DOORS: readonly Pt[] = [[0.3, 1.2], [23.8, 24.7]];
export const COACH_BANDS: readonly Pt[] = [[1.9, 23.15]];
export const COACH_WINDOWS: readonly Pt[] = [[2.05, 3.05], ...row(4.25, 9, 1.33, 1.845), [21.35, 21.8], [22.45, 22.95]];
/** The driving trailer: the crew's door, a short band of two windows, the passenger door, the long band, the rear door. */
export const TRAILER_DOORS: readonly Pt[] = [[tip(5.68), tip(6.46)], [tip(10.72), tip(11.62)], [tip(23.95), tip(24.85)]];
export const TRAILER_BANDS: readonly Pt[] = [[tip(6.85), tip(9.85)], [tip(12.35), tip(22.45)]];
export const TRAILER_WINDOWS: readonly Pt[] = [[tip(7.02), tip(8.22)], [tip(8.48), tip(9.68)], ...row(tip(12.52), 5, 1.33, 1.845), [tip(21.72), tip(22.2)]];
export const WINDOW_Y: Pt = [2.15, 2.86];
export const BAND: Pt = [2.03, 2.96];
/** The power car's crew door. */
export const CREW_DOOR: Pt = [tip(6.07), tip(6.82)];
/** The bogies, d behind the tip: the power car's fitted to its bays (3.2 to 8.55 m, 13.8 to 18.85 m). */
export const POWER_BOGIES: Pt = [5.95, 16.7];
export const TRAILER_BOGIES: Pt = [5.1, 22.0];
/** The raised pantograph behind, the folded one ahead over the cab's rear. */
export const PANTOGRAPH = tip(16.3);
const FOLDED = tip(5.75);

/** Drawing [u, v] placed on a side between d0 and d1, so that it reads from the left there (the +Z side reads toward the nose). */
const reading = (w: Wall, s: number, d0: number, d1: number): ((u: number) => number) => (s * Math.sign(w.X(0) - w.X(1)) < 0 ? (u) => d0 + u : (u) => d1 - u);

function text(m: MeshBuilder, w: Wall, s: number, mat: string, what: string, d0: number, y: number, h: number, cw: number): void {
  const n = [...what].length, gap = cw * 0.25, at = reading(w, s, d0, d0 + n * cw + (n - 1) * gap);
  decal(m, w, s, mat, strokeText(what, 0, 0, h, cw, gap, false, h * 0.13).map((p): Pt => [at(p[0]!), y + p[1]!]), 0.006);
}

// ---------------------------------------------------------------------------
// what every car shares

/** A deep box between two bogies, flush with the sides: upright at its front, slanting in to the bottom at its rear. */
function skirtBox(m: MeshBuilder, X: At, d0: number, d1: number, y0: number, cut: number, seams: readonly number[]): void {
  m.scope("underframe", () => {
    const hw = SECTION.wl - 0.004, zl = hw - 0.06, a = X(d0), b = X(d1), f = X(d0 + 0.08), r = X(d1 - cut);
    m.slab("lower", [[a, FOOT, hw], [b, FOOT, hw], [r, y0, zl], [f, y0, zl]], [0, 0, -2 * hw + 0.06]);
    // the panels' joints, lying on the inclined sides
    const z = (y: number): number => hw + ((zl - hw) * (FOOT - y)) / (FOOT - y0) + 0.004, [t, u] = [FOOT - 0.03, y0 + 0.03];
    for (const s of [1, -1]) for (const d of seams) m.facets("seam", [[X(d - 0.007), t, s * z(t)], [X(d + 0.007), t, s * z(t)], [X(d + 0.007), u, s * z(u)], [X(d - 0.007), t, s * z(t)], [X(d + 0.007), u, s * z(u)], [X(d - 0.007), u, s * z(u)]], [0, -0.05, s]);
  });
}
/** The skirt at a car's end beside the coupling, both sides and the wall toward the bogie. */
function endSkirt(m: MeshBuilder, X: At, d0: number, d1: number, y0: number): void {
  const hw = SECTION.wl - 0.004;
  m.scope("end skirt", () => m.slab("lower", [[X(d0), FOOT, hw], [X(d1), FOOT, hw], [X(d1), y0, hw - 0.05], [X(d0), y0, hw - 0.05]], [0, 0, -2 * hw + 0.05]));
}
/** A car's end wall: the black bellows round the whole section and the gangway's door between the kit's posts. */
function endWall(m: MeshBuilder, X: At, d: number, out: number): void {
  const e = Math.sign(X(d + out) - X(d)), x = X(d), hw: readonly Pt[] = [[1.02, 1.4], [3.36, 1.42], [3.68, 1.2], [3.8, 0.78]], T = 0.16;
  m.scope("end wall", () => {
    // an arch of strips [y, z] and its inner line, mirrored
    const line = [...hw.map(([y, z]): Pt => [y, -z]), ...[...hw].reverse()], inner = line.map(([y, z], i): Pt => [i === 0 || i === line.length - 1 ? y : y - T, z - Math.sign(z) * T]);
    for (let i = 0; i + 1 < line.length; i++) {
      const [a, b, c, f] = [line[i]!, line[i + 1]!, inner[i + 1]!, inner[i]!], x1 = x + e * 0.1;
      const at = (q: Pt, w: number): Vec3 => [w, q[0], q[1]];
      m.facets("bellows", [at(a, x1), at(b, x1), at(c, x1), at(a, x1), at(c, x1), at(f, x1)], [e, 0, 0]);
      const mid: Vec3 = [0, (a[0] + b[0]) / 2 - 2.4, (a[1] + b[1]) / 2];
      m.facets("bellows", [at(a, x), at(b, x), at(b, x1), at(a, x), at(b, x1), at(a, x1)], mid);
      m.facets("bellows", [at(f, x), at(c, x), at(c, x1), at(f, x), at(c, x1), at(f, x1)], [0, -mid[1], -mid[2]]);
    }
    const panel = (mat: string, z: number, y0: number, y1: number, proud: number): void => { const q = x + e * proud; m.facets(mat, [[q, y0, -z], [q, y0, z], [q, y1, z], [q, y0, -z], [q, y1, z], [q, y1, -z]], [e, 0, 0]); };
    panel("dark", 0.49, 1.04, 3.5, 0.008);
    panel("rubber", 0.22, 2.1, 2.95, 0.014);
    panel("clearPane", 0.18, 2.14, 2.91, 0.02);
  });
}
/** A character's strokes as triangles in a unit square. */
const glyphs = (g: string, t: number): Pt[] => HAN[g]!.flatMap((q) => stroke(q, t));

// ---------------------------------------------------------------------------
// the power car

function crewDoor(m: MeshBuilder, w: Wall, s: number): void {
  const [d0, d1] = CREW_DOOR, [y0, y1] = [1.4, 3.23];
  m.scope("crew door", () => {
    for (const d of [d0, d1]) paint(m, w, s, "seam", rect(d - 0.009, d + 0.009, y0, y1), 0.008);
    paint(m, w, s, "seam", rect(d0, d1, y1, y1 + 0.018), 0.008);
    paint(m, w, s, "steel", rect(d0 - 0.12, d1 + 0.12, y1 + 0.06, y1 + 0.085), 0.02);
    // its narrow window, the handle, the oval hatch under it
    paint(m, w, s, "rubber", plaque(d0 + 0.15, d1 - 0.14, 2.45, 3.04, 0.09), 0.01);
    paint(m, w, s, "clearPane", plaque(d0 + 0.2, d1 - 0.19, 2.5, 2.99, 0.07), 0.018);
    paint(m, w, s, "slot", plaque(d1 - 0.17, d1 - 0.06, 2.08, 2.2, 0.03), 0.01);
    paint(m, w, s, "slot", plaque(d0 + 0.24, d1 - 0.24, 1.07, 1.24, 0.06), 0.008);
    for (const d of [d0 - 0.09, d1 + 0.09]) m.rod("steel", [w.X(d), 1.75, s * (zAt(w, 1.75) + 0.02)], [w.X(d), 2.75, s * (zAt(w, 2.75) + 0.02)], 0.014, 6);
  });
}

/** The logo nearest the nose, behind it the name in Chinese, its first character beside the logo on either side, and the English under it. */
function company(m: MeshBuilder, w: Wall, s: number): void {
  m.scope("company name", () => {
    const logo = reading(w, s, tip(8.75), tip(9.77));
    for (const l of LOGO) for (let i = 0; i + 1 < l.pts.length; i++) {
      const [a, b] = [l.pts[i]!, l.pts[i + 1]!];
      decal(m, w, s, l.mat, stroke([a[0], a[1], b[0], b[1]], l.w).map((p): Pt => [logo(p[0] * 1.02), 1.92 + p[1] * 0.84]), 0.006);
    }
    [...COMPANY].forEach((g, i) => {
      const d0 = tip(10.02) + i * 0.6, at = reading(w, s, d0, d0 + 0.46);
      decal(m, w, s, "navy", glyphs(g, 0.055).map((p): Pt => [at(p[0] * 0.46), 2.22 + p[1] * 0.48]), 0.006);
    });
    text(m, w, s, "navy", "GUANGSHEN RAILWAY COMPANY LIMITED", tip(10.05), 1.88, 0.22, 0.146);
  });
}

function powerRoof(m: MeshBuilder, w: Wall): void {
  const { X, C } = w;
  m.scope("louvres", () => {
    // twelve panels of upright slits along either edge, a joint after every fourth
    const [a, b] = [tip(5.02), tip(17.95)], n = 12, p = (b - a) / n;
    for (const s of [1, -1]) {
      paint(m, w, s, "roofG", rect(0, w.end, 3.42, 3.44), 0.004);
      for (let k = 0; k < n; k++) {
        const d = a + k * p;
        paint(m, w, s, "louvreDark", rect(d + 0.05, d + p - 0.05, 3.5, 3.79), 0.006);
        for (let j = 1; j < 6; j++) { const x = d + 0.05 + ((p - 0.1) * j) / 6; paint(m, w, s, "louvreBar", rect(x - 0.03, x + 0.03, 3.5, 3.79), 0.012); }
        paint(m, w, s, "slot", rect(d + p / 2 - 0.05, d + p / 2 + 0.05, 3.445, 3.475), 0.01);
      }
      for (const k of [0, 4, 8, 12]) paint(m, w, s, "seam", rect(a + k * p - 0.012, a + k * p + 0.012, 3.44, heightAt(w, 0.35)), 0.007);
    }
  });
  m.scope("folded pantograph", () => {
    const x = X(FOLDED);
    singleArm(m, { xc: x, roofY: C, baseY: C + 0.4, h: 1, raised: false });
  });
  m.scope("roof line", () => {
    // the red busbar from one pantograph to the other on tall insulators, the breaker in its middle
    const y = C + 0.42, a = tip(6.95), b = tip(15.1);
    for (const d of [7.4, 8.7, 9.6, 12.7, 13.5, 14.8]) insulator(m, X(tip(d)), 0, C - 0.03, y);
    m.rod("busbar", [X(a), y + 0.015, 0], [X(b), y + 0.015, 0], 0.024, 6);
    m.rod("busbar", [X(tip(12.1)), y + 0.01, 0], [X(tip(12.1)), C - 0.02, 0], 0.018, 6);
    block(m, "roofG", ...span(X(tip(10.1)), X(tip(11.7))), C - 0.06, C + 0.06, -0.55, 0.55);
    block(m, "equipment", ...span(X(tip(10.35)), X(tip(11.35))), C + 0.055, C + 0.2, -0.32, 0.32);
  });
}

// ---------------------------------------------------------------------------
// the coaches and the driving trailer

function coachSide(m: MeshBuilder, w: Wall, s: number, end: boolean): void {
  const doors = end ? TRAILER_DOORS : COACH_DOORS, bands = end ? TRAILER_BANDS : COACH_BANDS;
  m.scope("window band", () => { for (const q of bands) paint(m, w, s, "dark", plaque(q[0], q[1], BAND[0], BAND[1], 0.07), 0.003); });
  m.scope("door frames", () => {
    for (const q of doors) {
      for (const d of [q[0] - 0.022, q[1]]) paint(m, w, s, "seam", rect(d, d + 0.022, 1.02, 3.32), 0.008);
      paint(m, w, s, "seam", rect(q[0], q[1], 3.3, 3.32), 0.008);
    }
  });
  // the train's number display and the loudspeaker's hood beside the doors, under the gutter
  m.scope("hoods", () => { for (const q of doors) { const front = q[0] < w.end / 2, d = front ? q[1] + 0.3 : q[0] - 0.3; paint(m, w, s, "slot", [[d - 0.1, 3.1], [d + 0.1, 3.1], [d, 3.22]], 0.008); } });
}

/** The roof of a coach: slits along both edges over the ends, the air-conditioning under a raised cover at the rear end, tapering forward (none on the driving trailer). */
function coachRoof(m: MeshBuilder, w: Wall, end: boolean): void {
  const { X, C } = w, L = w.end;
  m.scope("intakes", () => {
    for (const s of [1, -1]) for (const d0 of end ? [L - 2.8] : [0.6, L - 2.8]) {
      paint(m, w, s, "louvreDark", rect(d0, d0 + 2.2, 3.6, 3.7), 0.006);
      for (let k = 1; k < 8; k++) paint(m, w, s, "roofG", rect(d0 + 0.275 * k - 0.025, d0 + 0.275 * k + 0.025, 3.6, 3.7), 0.012);
    }
  });
  if (!end) m.scope("air conditioning", () => {
    const z = 0.98, y = heightAt(w, z) - 0.03, at = (d: number): number => L - d;
    m.loft("roofG", plan(X, at(8.2), at(0.35), z), y, plan(X, at(4.45), at(0.45), 0.82), C + 0.12);
    m.scope("fans", () => { for (const d of [1.3, 2.4, 3.5]) { const x = X(at(d)); m.cap("louvreDark", ngon(14, 0.36, 0, x, 0), C + 0.125, true); block(m, "roofG", x - 0.34, x + 0.34, C + 0.124, C + 0.14, -0.025, 0.025); block(m, "roofG", x - 0.025, x + 0.025, C + 0.124, C + 0.14, -0.34, 0.34); } });
  });
  m.scope("roof seams", () => { for (let d = 3.4; d < L - (end ? 3 : 8.4); d += 3.1) for (const s of [1, -1]) paint(m, w, s, "roofSeam", rect(d, d + 0.014, 3.5, C - 0.002), 0.005); });
}

// ---------------------------------------------------------------------------

/** Everything the bodies carry besides the kit's own. */
export function carFittings(m: MeshBuilder, X: At, kind: "power" | "coach", C: number, car: { end: boolean; length: number; trucks: readonly number[] }): void {
  const L = car.length, w = wallOf(X, C, L), power = kind === "power";
  for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => {
    m.scope("gutter", () => paint(m, w, s, "seam", rect(0, L, 3.4, 3.416), 0.009));
    if (power) { crewDoor(m, w, s); company(m, w, s); } else coachSide(m, w, s, car.end);
  });
  if (power) {
    m.scope("roof", () => powerRoof(m, w));
    skirtBox(m, X, tip(8.55), tip(13.8), 0.28, 1.6, [tip(9.9), tip(11.2)]);
    endSkirt(m, X, tip(18.85), L - 0.02, 0.47);
    endWall(m, X, L, 1);
    return;
  }
  m.scope("roof", () => coachRoof(m, w, car.end));
  if (car.end) skirtBox(m, X, tip(7.05), tip(19.85), 0.3, 1, [tip(9.2), tip(11.4), tip(13.6), tip(15.8), tip(18)]);
  else { skirtBox(m, X, 5.95, 18.75, 0.3, 1, [7.8, 9.9, 12, 14.1, 16.2]); endSkirt(m, X, 0.02, 1.5, 0.5); endWall(m, X, 0, -1); }
  endSkirt(m, X, L - 1.55, L - 0.02, 0.5);
  endWall(m, X, L, 1);
}

// ---------------------------------------------------------------------------
// the bogies: a welded frame dropping between the axles outside the wheels, coil springs over the
// axle boxes, dampers; the power car's motored on 1.05 m wheels, the coaches' on 915 mm wheels with
// disc brakes and air springs

export const POWER_BOGIE = { half: 1.46, r: 0.525 } as const;
export const COACH_BOGIE = { half: 1.25, r: 0.4575 } as const;

function bogie(m: MeshBuilder, xc: number, half: number, r: number, motored: boolean): void {
  const N = 20, ay = r, out = motored ? 1.12 : 1.08;
  for (const dx of [-half, half]) m.scope("wheelset", () => {
    const x = xc + dx, axle = ngon(8, 0.09, 0, x, ay);
    m.sweep("steel", "z", axle, -0.92, axle, 0.92);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, r, 0, x, ay), side(s, 0.665, 0.8));
      extrude(m, "wheel", "z", ngon(N / 2, r * 0.82, 0, x, ay), side(s, 0.8, 0.82));
      extrude(m, "tread", "z", ngon(8, r * 0.4, 0, x, ay), side(s, 0.82, 0.86));
      if (!motored) extrude(m, "wheel", "z", ngon(12, 0.32, 0, x, ay), side(s, 0.24, 0.34));
    }
  });
  const low = motored ? 0.38 : 0.36, over = r + (motored ? 0.17 : 0.24);
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      // half the beam from its middle out: top and bottom lines, up over the axle boxes
      const top: Pt[] = [[0, low + 0.26], [half - 0.78, low + 0.27], [half - 0.42, over + 0.2], [half + 0.24, over + 0.22], [half + 0.4, over + 0.12]];
      const foot: Pt[] = [[0, low], [half - 0.72, low + 0.02], [half - 0.36, over], [half + 0.24, over + 0.03], [half + 0.4, over + 0.02]];
      for (const e of [-1, 1]) {
        const at = (p: readonly Pt[]): Ring => p.map((q): [number, number] => [xc + e * q[0], q[1]]);
        const t = at(top), l = at(foot), x = xc + e * half;
        if (e > 0) plate(m, "bogieFrame", t, l, ...side(s, 0.9, out)); else plate(m, "bogieFrame", [...t].reverse(), [...l].reverse(), ...side(s, 0.9, out));
        m.scope("axle box", () => {
          extrude(m, "axleBox", "z", ngon(8, 0.2, Math.PI / 8, x, ay), side(s, 0.88, out + 0.02));
          extrude(m, "steel", "z", ngon(10, 0.12, 0, x, ay), side(s, out + 0.02, out + 0.05));
          const arm: Ring = [[x - e * 0.05, ay - 0.13], [x - e * 0.05, ay + 0.13], [xc + e * (half - 0.74), low + 0.22], [xc + e * (half - 0.74), low + 0.04]];
          extrude(m, "axleBox", "z", e > 0 ? arm : [...arm].reverse(), side(s, 0.93, out - 0.03));
        });
        m.scope("primary suspension", () => {
          for (const dx of motored ? [-0.15, 0.15] : [0]) m.prism("spring", ngon(8, 0.09, Math.PI / 8, x + dx, s * (out - 0.12)), ay + 0.13, over + 0.05);
          m.rod("damper", [x + e * 0.32, ay - 0.02, s * (out + 0.03)], [x + e * 0.32, over + 0.16, s * (out + 0.03)], 0.04, 6);
        });
        // the brake's cylinder between the wheel and the middle
        block(m, "axleBox", ...span(x - e * (r + 0.17), x - e * (r + 0.02)), ay - 0.12, ay + 0.14, ...side(s, 0.68, 0.88));
      }
      m.scope("yaw damper", () => {
        const y = low + 0.36, z = out + 0.04;
        m.rod("damper", [xc - 0.6, y, s * z], [xc + 0.05, y, s * z], 0.05, 8);
        m.rod("steel", [xc + 0.05, y, s * z], [xc + 0.6, y, s * z], 0.03, 6);
        for (const dx of [-0.6, 0.6]) block(m, "bogieFrame", xc + dx - 0.05, xc + dx + 0.05, low + 0.2, y + 0.07, ...side(s, out - 0.02, out + 0.09));
      });
    }
    for (const dx of [-0.3, 0.3]) block(m, "bogieFrame", xc + dx - 0.12, xc + dx + 0.12, low, low + 0.25, -0.95, 0.95);
  });
  m.scope("secondary suspension", () => {
    for (const s of [-1, 1]) {
      if (motored) for (const dx of [-0.17, 0.17]) {
        m.prism("spring", ngon(10, 0.11, 0, xc + dx, s * 0.99), low + 0.25, FOOT - 0.012);
        for (const y of [0.78]) m.prism("bogieFrame", ngon(10, 0.125, 0, xc + dx, s * 0.99), y, y + 0.025);
      } else {
        const ring = (q: number): Ring => ngon(12, q, 0, xc, s * 0.92);
        m.prism("spring", ring(0.26), low + 0.25, 0.7);
        m.cap("spring", ring(0.26), low + 0.25, false);
        m.loft("rubberSpring", ring(0.26), 0.7, ring(0.3), 0.9, false);
        m.prism("spring", ring(0.3), 0.9, FOOT - 0.012);
      }
    }
  });
  if (motored) m.scope("motors", () => {
    for (const e of [-1, 1]) {
      const q = ngon(10, 0.3, 0, xc + e * (half - 0.62), 0.55);
      m.sweep("bogieFrame", "z", q, -0.5, q, 0.45);
      extrude(m, "axleBox", "z", ngon(10, 0.36, 0, xc + e * half, ay), [0.36, 0.5]);
    }
  });
}
export const drawPowerBogie = (m: MeshBuilder, xc: number): void => bogie(m, xc, POWER_BOGIE.half, POWER_BOGIE.r, true);
export const drawCoachBogie = (m: MeshBuilder, xc: number): void => bogie(m, xc, COACH_BOGIE.half, COACH_BOGIE.r, false);

/** The bands of a car's whole side and its door leaves. */
export const SIDE_BANDS: Array<[number, number, string]> = [[0, LINE[0], "lower"], [LINE[0], LINE[1], "navy"], [LINE[1], 9, "body"]];
