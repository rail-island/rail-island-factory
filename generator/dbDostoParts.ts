// Pieces of the DB double-deck coach (dbDoubleDeck.ts) laid on its curved side:
// painted outlines that follow the section, the framed windows with their light rim
// and hopper bar, the door leaves' long rounded lights, bicycle signs, and the
// Goerlitz VIII bogie. Measured on the photographs in assets/db-dosto
// (docs/models/german-coaches.md). Source coordinates as in csdCoachParts.ts.

import { ngon, type Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { Coach, halfWidth, lerp, sectionHalf, type Box, type Pt, type Volume } from "./csdCoachParts.ts";
import { coachWindow } from "./coachCabin.ts";

/** The convex polygon `poly` cut to lo <= p[axis] <= hi. */
function clip(poly: Pt[], axis: 0 | 1, lo: number, hi: number): Pt[] {
  const cut = (ring: Pt[], h: number, sign: number): Pt[] =>
    ring.flatMap((a, i) => {
      const b = ring[(i + 1) % ring.length]!;
      const [da, db] = [sign * (a[axis] - h), sign * (b[axis] - h)];
      const out: Pt[] = da >= -1e-9 ? [a] : [];
      if ((da > 1e-9 && db < -1e-9) || (da < -1e-9 && db > 1e-9)) {
        const t = da / (da - db);
        out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
      }
      return out;
    });
  return cut(cut(poly, lo, 1), hi, -1);
}

export const boxPoly = (b: Box): Pt[] => [[b.x0, b.y0], [b.x1, b.y0], [b.x1, b.y1], [b.x0, b.y1]];

/** A box's outline with corners of radius r (half the width: a light with round ends), `n` steps a corner. */
export function rounded(b: Box, r: number, n = 3): Pt[] {
  const rr = Math.min(r, (b.x1 - b.x0) / 2 - 1e-4, (b.y1 - b.y0) / 2 - 1e-4);
  const c: Array<[number, number, number]> = [[b.x1 - rr, b.y0 + rr, -Math.PI / 2], [b.x1 - rr, b.y1 - rr, 0], [b.x0 + rr, b.y1 - rr, Math.PI / 2], [b.x0 + rr, b.y0 + rr, Math.PI]];
  return c.flatMap(([x, y, a0]) => Array.from({ length: n + 1 }, (_, k): Pt => {
    const a = a0 + (k / n) * (Math.PI / 2);
    return [x + rr * Math.cos(a), y + rr * Math.sin(a)];
  }));
}

export const inset = (b: Box, d: number): Box => ({ x0: b.x0 + d, y0: b.y0 + d, x1: b.x1 - d, y1: b.y1 - d });

/** A convex outline (source x, y) painted on side s of v, bent with the section, `proud` off the skin. */
export function patch(c: Coach, v: Volume, mat: string, s: number, poly: Pt[], proud: number): void {
  const ys = v.section.map((p) => p[1]);
  const [lo, hi] = [Math.min(...ys), Math.max(...ys)];
  const at = ([x, y]: Pt): Vec3 => [c.X(x), y, s * ((sectionHalf(v.section, Math.min(hi - 1e-6, Math.max(lo + 1e-6, y))) * lerp(v.plan, x)) / halfWidth(v) + proud)];
  const own = poly.map((p) => p[1]);
  const [y0, y1] = [Math.min(...own), Math.max(...own)];
  const cuts = [y0, ...[...new Set(ys)].filter((y) => y > y0 + 1e-6 && y < y1 - 1e-6).sort((a, b) => a - b), y1];
  const tris: Vec3[] = [];
  for (let i = 0; i + 1 < cuts.length; i++) {
    const q = clip(poly, 1, cuts[i]!, cuts[i + 1]!).map(at);
    for (let k = 1; k + 1 < q.length; k++) tris.push(q[0]!, q[k]!, q[k + 1]!);
  }
  if (tris.length) c.m.facets(mat, tris, [0, 0, s]);
}

/** A window: a black rubber frame, the light metal rim in it, the glass, and the bar under an opening upper light. */
export function framedWindow(c: Coach, v: Volume, s: number, b: Box, bar: boolean): void {
  const m = c.m;
  m.scope("frame", () => patch(c, v, "rubber", s, rounded(b, 0.13, 2), 0.002));
  m.scope("rim", () => patch(c, v, "rim", s, rounded(inset(b, 0.045), 0.09, 2), 0.004));
  const g = inset(b, 0.07);
  m.scope("glass", () => patch(c, v, "glass", s, rounded(g, 0.07, 2), 0.006));
  coachWindow(c, s, g);
  if (bar) {
    const y = b.y0 + (b.y1 - b.y0) * 0.72;
    m.scope("hopper bar", () => patch(c, v, "rim", s, boxPoly({ x0: g.x0, x1: g.x1, y0: y, y1: y + 0.055 }), 0.008));
  }
}

/** A door leaf's light: a tall pane with round ends in a dark rubber. */
export function longLight(c: Coach, v: Volume, s: number, b: Box, proud: number): void {
  c.m.scope("frame", () => patch(c, v, "rubber", s, rounded(b, 1, 4), proud));
  c.m.scope("glass", () => patch(c, v, "glass", s, rounded(inset(b, 0.05), 1, 4), proud + 0.004));
}

/** A thin outline round a box: a locker's or hatch's seam. */
export function outline(c: Coach, v: Volume, mat: string, s: number, b: Box, t: number, proud: number): void {
  for (const q of [{ ...b, x1: b.x0 + t }, { ...b, x0: b.x1 - t }, { ...b, x0: b.x0 + t, x1: b.x1 - t, y0: b.y1 - t }, { ...b, x0: b.x0 + t, x1: b.x1 - t, y1: b.y0 + t }]) patch(c, v, mat, s, boxPoly(q), proud);
}

/** The white bicycle sign, `w` wide, centred at source x, its wheels standing on y. */
export function bicycle(c: Coach, v: Volume, s: number, x: number, y: number, w: number): void {
  const r = w * 0.26, t = w * 0.045;
  const line = (a: Pt, b: Pt): void => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n: Pt = [(-(b[1] - a[1]) / l) * (t / 2), ((b[0] - a[0]) / l) * (t / 2)];
    patch(c, v, "marking", s, [[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], [b[0] - n[0], b[1] - n[1]], [a[0] - n[0], a[1] - n[1]]], 0.006);
  };
  const P = (u: number, h: number): Pt => [x + s * u * w, y + h * w];
  for (const u of [-0.24, 0.24]) {
    const ring = Array.from({ length: 10 }, (_, k): Pt => [x + s * u * w + (r - t / 2) * Math.cos((k * Math.PI) / 5), y + r + (r - t / 2) * Math.sin((k * Math.PI) / 5)]);
    ring.forEach((p, k) => line(p, ring[(k + 1) % 10]!));
  }
  for (const [a, b] of [[[-0.24, 0.26], [-0.12, 0.62]], [[-0.12, 0.62], [0.14, 0.62]], [[0.24, 0.26], [0.12, 0.76]], [[0.14, 0.62], [-0.02, 0.26]], [[-0.24, 0.26], [-0.02, 0.26]], [[-0.02, 0.26], [-0.14, 0.7]], [[-0.22, 0.7], [-0.06, 0.7]], [[0.12, 0.76], [0.24, 0.76]]] as Array<[Pt, Pt]>) line(P(...a), P(...b));
}

/**
 * The Goerlitz VIII bogie (photo-bogie-goerlitz-viii-2015.jpg, 342 px/m): a frame
 * dropped between the axles, an air spring over it, trailing axle arms, an upright
 * damper at each corner, the long yaw damper on its bracket and the track brake.
 */
export function goerlitz8(c: Coach, xc: number): void {
  const m = c.m;
  const x = c.X(xc);
  const r = 0.46;
  const ay = r * Math.cos(Math.PI / 24);
  m.bogie(() => {
    for (const d of [-1.25, 1.25]) m.scope("wheelset", () => c.wheelset(x + d, r));
    m.scope("frame", () => {
      for (const s of [-1, 1]) {
        const [z0, z1] = side(s, 0.9, 1.04);
        const plate = (mat: string, pts: Pt[], a: number, b: number) => { const q = pts.map(([u, y]): Pt => [x + u, y]); const [p0, p1] = side(s, a, b); m.sweep(mat, "z", q, p0, q, p1); };
        for (const e of [-1, 1]) {
          const at = (u: number) => e * u;
          block(m, "bogie", x + Math.min(at(0.7), at(1.6)), x + Math.max(at(0.7), at(1.6)), 0.67, 0.77, z0, z1);
          plate("bogie", [[at(0.72), 0.769], [at(0.42), 0.6], [at(0.28), 0.34], [at(0.74), 0.671]], 0.905, 1.035);
          // the trailing arm from its bush to the axle box
          plate("bogieLight", [[at(1.3), 0.58], [at(0.62), 0.5], [at(0.62), 0.35], [at(1.25), 0.36]], 0.95, 1.08);
          const box = ngon(10, 0.165, 0, x + at(1.25), ay);
          m.sweep("bogieLight", "z", box, s * 0.86, box, s * 1.12);
          const cap = ngon(7, 0.1, 0, x + at(1.25), ay);
          m.sweep("bogie", "z", cap, s * 1.12, cap, s * 1.15);
          const bush = ngon(7, 0.1, 0, x + at(0.63), 0.42);
          m.sweep("bogie", "z", bush, s * 0.93, bush, s * 1.11);
          m.rod("bogieLight", [x + at(1.5), 0.36, s * 1.13], [x + at(1.5), 0.78, s * 1.13], 0.045, 5);
          m.prism("spring", ngon(6, 0.09, 0, x + at(1.42), s * 0.97), 0.56, 0.672, false);
        }
        block(m, "bogie", x - 0.43, x + 0.43, 0.34, 0.6, ...side(s, 0.91, 1.03));
        m.prism("rubber", ngon(10, 0.33, 0, x, s * 0.92), 0.6, 0.82);
        // the yaw damper and its bracket from the body
        plate("bogieLight", [[-0.56, 0.95], [-0.08, 0.95], [-0.4, 0.62], [-0.6, 0.52]], 1.12, 1.17);
        m.rod("bogieLight", [x - 0.52, 0.57, s * 1.21], [x + 0.02, 0.535, s * 1.21], 0.055, 6);
        m.rod("steel", [x + 0.02, 0.535, s * 1.21], [x + 0.45, 0.51, s * 1.21], 0.035, 5);
        block(m, "bogie", x + 0.42, x + 0.52, 0.42, 0.62, ...side(s, 1.02, 1.24));
        block(m, "bogieLight", x + 0.6, x + 0.94, 0.44, 0.72, ...side(s, 1.09, 1.2));
        // the magnetic track brake over the rail
        for (let k = 0; k < 4; k++) block(m, "bogieLight", x - 0.42 + k * 0.215, x - 0.225 + k * 0.215, 0.09, 0.22, ...side(s, 0.69, 0.81));
        block(m, "bogie", x - 0.62, x + 0.62, 0.11, 0.17, ...side(s, 0.7, 0.8));
      }
      block(m, "bogie", x - 0.3, x + 0.3, 0.4, 0.62, -0.92, 0.92);
    });
  });
}
