// The CR200J's cars behind the noses (cnCr200jNose.ts): the paint running back from the cab, the
// machine room's crew door between its tall handrails, the louvres along the roof's edges, the
// pantographs' gear, the coaches' door frames, displays and end air-conditioning, the panels and
// steps under the floor and the bogies. Places measured with the cameras fitted to the photographs
// in assets/cr-cr200j/ (docs/models/china-units.md, "The CR200J's body"). Body d runs from the
// body's front end: the nose's joint, or a coach's end 0.25 m behind its coupling plane.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText } from "./strokeFont.ts";
import { extrude } from "./dieselParts.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { insulator, singleArm } from "./czElectricKit.ts";
import { BAND, FOOT, JOIN, LINE, SECTION, SIDE_PAINT, type SidePaint, type Version } from "./cnCr200jNose.ts";

type At = (d: number) => number;
/** A car's side by height, from the foot over the shoulder to the crown: [y, half width]. */
interface Wall { X: At; knots: Pt[]; C: number }

function wallOf(X: At, v: Version, C: number): Wall {
  const b = SECTION[v], q = 2 / b.roofPower, knots: Pt[] = [[b.B, b.wl], [b.A, b.wa], [b.Y, b.W], [b.S, b.W * b.lean]];
  for (let k = 1; k <= b.arc; k++) { const a = (k / b.arc) * (Math.PI / 2); knots.push([b.S + (C - b.S) * Math.sin(a) ** q, b.W * b.lean * Math.max(0, Math.cos(a)) ** q]); }
  return { X, knots, C };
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
/** A rectangular frame's four bars, `t` wide, outside the opening. */
function frame(m: MeshBuilder, w: Wall, s: number, mat: string, d0: number, d1: number, y0: number, y1: number, t: number, proud: number): void {
  for (const r of [rect(d0 - t, d0, y0 - t, y1 + t), rect(d1, d1 + t, y0 - t, y1 + t), rect(d0, d1, y1, y1 + t), rect(d0, d1, y0 - t, y0)]) paint(m, w, s, mat, r, proud);
}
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
/** A coach between its end walls. */
export const COACH = 25;
export const DOOR_W = 0.85;
/** The plain strip at a body's end, beside the gangway. */
const PILLAR = 0.2;
/** A seat coach: a door at each end, a small window beside each vestibule, nine wide ones between them, the first and the last with a tilting pane. */
export const COACH_DOORS: readonly Pt[] = [[0.25, 1.1], [23.9, 24.75]];
export const COACH_WINDOWS: readonly Pt[] = [[3.2, 3.62], ...Array.from({ length: 9 }, (_, i): Pt => { const d = Math.round((4.25 + i * 1.757) * 1e4) / 1e4; return [d, d + 1.08]; }), [20.15, 20.57]];
/** The control car: its front door 10.3 m behind the tip, seven wide windows, a small one before the rear vestibule. */
export const CONTROL_DOORS: readonly Pt[] = [[tip(10.3), tip(11.15)], [tip(26.6), tip(27.45)]];
export const CONTROL_WINDOWS: readonly Pt[] = [...Array.from({ length: 7 }, (_, i): Pt => { const d = Math.round((tip(12.3) + i * 1.72) * 1e4) / 1e4; return [d, d + 1.08]; }), [tip(25), tip(25.42)]];
export const WINDOW_Y: Pt = [2.13, 2.93];
/** The power car's crew door between its handrails, by version. */
export const CREW_DOOR: Record<Version, Pt> = { A: [tip(8.41), tip(9.29)], C: [tip(7.9), tip(8.77)] };
/** The power car's bogies (d behind the tip): 8.9 m apart on the green sets' FXD1, farther on the white sets' FXD3. */
export const POWER_BOGIES: Record<Version, Pt> = { A: [7.4, 16.3], C: [6.75, 16.5] };
/** The bays round the bogies end here: the nose's own edge ahead of the leading one, then the middle panel, the rear end's panel. */
const POWER_BAYS: Record<Version, { panel: Pt; tail: number }> = { A: { panel: [tip(10), tip(13.75)], tail: tip(18.4) }, C: { panel: [tip(10.2), tip(13.5)], tail: tip(18.9) } };
/** The raised pantograph behind, the folded one ahead. */
export const PANTOGRAPH = tip(16.5);
const FOLDED = tip(7.9);

// ---------------------------------------------------------------------------
// names

/** The name's three characters as strokes [u0, v0, u1, v1] in a unit square. */
const NAME: ReadonlyArray<ReadonlyArray<readonly [number, number, number, number]>> = [
  [[0.3, 1, 0.12, 0.78], [0.24, 0.9, 0.9, 0.9], [0.27, 0.76, 0.27, 0.42], [0.76, 0.76, 0.76, 0.42], [0.27, 0.76, 0.76, 0.76], [0.27, 0.59, 0.76, 0.59], [0.27, 0.42, 0.76, 0.42], [0.36, 0.42, 0.14, 0.18], [0.32, 0.32, 0.76, 0.32], [0.76, 0.32, 0.1, 0], [0.32, 0.26, 0.92, 0]],
  [[0.16, 0.94, 0.26, 0.68], [0.45, 1, 0.52, 0.72], [0.86, 0.96, 0.66, 0.6], [0.02, 0.48, 0.98, 0.48], [0.34, 0.34, 0.08, 0.02], [0.64, 0.34, 0.92, 0.02]],
  [[0.26, 0.96, 0.26, 0.66], [0.74, 0.96, 0.74, 0.66], [0.26, 0.96, 0.74, 0.96], [0.26, 0.66, 0.74, 0.66], [0.04, 0.5, 0.96, 0.5], [0.36, 0.5, 0.28, 0.28], [0.28, 0.28, 0.76, 0.28], [0.76, 0.28, 0.68, 0.02], [0.68, 0.02, 0.48, 0.06]],
];
/** CR as the railway draws it, the letters slanting into each other; unit: their height, 3.2 wide, drawn wider. */
const CR: ReadonlyArray<readonly [number, number, number, number]> = [[0.45, 0.88, 1.75, 0.88], [0.45, 0.88, 0.12, 0.12], [0.12, 0.12, 1.4, 0.12], [1.5, 0.12, 1.85, 0.88], [1.85, 0.88, 3.05, 0.88], [3.05, 0.88, 2.85, 0.48], [2.85, 0.48, 1.85, 0.48], [2.3, 0.48, 2.85, 0.12]];
const stroke = (q: readonly [number, number, number, number], t: number): Pt[] => {
  const dx = q[2] - q[0], dy = q[3] - q[1], l = Math.hypot(dx, dy) || 1, nx = (-dy / l) * t, ny = (dx / l) * t;
  const a: Pt = [q[0] - nx, q[1] - ny], b: Pt = [q[2] - nx, q[3] - ny], c: Pt = [q[2] + nx, q[3] + ny], d: Pt = [q[0] + nx, q[1] + ny];
  return [a, b, c, a, c, d];
};
/** Drawing [u, v] placed on a side between d0 and d1, so that it reads from the left there (the +Z side reads toward the nose). */
const reading = (w: Wall, s: number, d0: number, d1: number): ((u: number) => number) => (s * Math.sign(w.X(0) - w.X(1)) < 0 ? (u) => d0 + u : (u) => d1 - u);

function wordmark(m: MeshBuilder, w: Wall, s: number, d0: number, y: number, h: number): void {
  const wide = 1.7 * h, at = reading(w, s, d0, d0 + 3.2 * wide);
  m.scope("wordmark", () => decal(m, w, s, "crWhite", CR.flatMap((q) => stroke(q, 0.11)).map((p): Pt => [at(p[0] * wide), y + p[1] * h]), 0.009));
}
function trainName(m: MeshBuilder, w: Wall, s: number, d0: number, d1: number, y: number, h: number): void {
  const at = reading(w, s, d0, d1), step = (d1 - d0 - h) / 2;
  m.scope("name", () => NAME.forEach((glyph, i) => decal(m, w, s, "nameInk", glyph.flatMap((q) => stroke(q, 0.05)).map((p): Pt => [at(i * step + p[0] * h), y + p[1] * h]), 0.006)));
}
function text(m: MeshBuilder, w: Wall, s: number, mat: string, what: string, d0: number, y: number, h: number, cw: number): void {
  const n = [...what].length, gap = cw * 0.25, at = reading(w, s, d0, d0 + n * cw + (n - 1) * gap);
  decal(m, w, s, mat, strokeText(what, 0, 0, h, cw, gap, false, h * 0.13).map((p): Pt => [at(p[0]!), y + p[1]!]), 0.006);
}

// ---------------------------------------------------------------------------
// what every car shares

/** The nose's paint running on over the body, the body's colour up over the roof's edge, the gutter. */
function sideRuns(m: MeshBuilder, w: Wall, v: Version, s: number, end: boolean, length: number, doors: readonly Pt[]): void {
  const fields: SidePaint[] = end ? SIDE_PAINT[v] : [{ mat: v === "A" ? "yellow" : "red", pieces: [rect(JOIN + PILLAR, 40, LINE[0], LINE[1])] }, { mat: "dark", pieces: [rect(JOIN + PILLAR, 40, BAND[0], BAND[1])] }];
  m.scope("side paint", () => {
    // (the ends of the body beside the gangways keep its plain colour)
    for (const f of fields) for (const q of f.pieces) {
      // round the door leaves, which carry their own bands
      let from = end ? -0.012 : 0;
      for (const stop of [...doors, [length - PILLAR, length] as Pt]) {
        const p = clip(clip(q.map((c): Pt => [tip(c[0]), c[1]]), 0, from, 1), 0, stop[0], -1);
        if (p.length > 2 && stop[0] > from) paint(m, w, s, f.mat, p, 0.003);
        from = stop[1];
      }
    }
    // the low green line still falling behind the nose
    if (end && v === "C") paint(m, w, s, "green", [[0, 1.26], [1.85, 1.26], [0.92, 1.285], [0.38, 1.32], [0, 1.37]], 0.003);
  });
  m.scope("roof edge", () => paint(m, w, s, "body", rect(0, length, SECTION[v].S, heightAt(w, v === "A" ? 1.26 : 1.3)), 0.003));
  m.scope("gutter", () => paint(m, w, s, "seam", rect(0, length, 3.712, 3.728), 0.007));
}

/** A closed box between two bogies: its long sides under the body's own, the ends slanting in to the bottom. */
function trough(m: MeshBuilder, X: At, d0: number, d1: number, hw: number, y0: number, cut: number): void {
  m.scope("underframe", () => {
    const a = X(d0), b = X(d1), e = Math.sign(a - b);
    m.slab("skirtG", [[a, FOOT, hw], [b, FOOT, hw], [b + e * cut, y0, hw - 0.04], [a - e * cut, y0, hw - 0.04]], [0, 0, -2 * hw + 0.04]);
    const n = Math.max(3, Math.round((d1 - d0) / 3.2));
    for (const s of [1, -1]) for (let k = 1; k < n; k++) { const x = X(d0 + ((d1 - d0) * k) / n); if (Math.abs(x - a) > cut + 0.1 && Math.abs(x - b) > cut + 0.1) block(m, "skirtSeam", x - 0.01, x + 0.01, y0 + 0.05, FOOT - 0.04, ...side(s, hw - 0.05, hw + 0.006)); }
  });
}

/** Steps hanging under a door on two stringers. */
function steps(m: MeshBuilder, X: At, s: number, d0: number, d1: number, foot: number, z: number): void {
  const [a, b] = span(X(d0), X(d1)), n = 3;
  for (const x of [a, b - 0.035]) block(m, "steel", x, x + 0.035, foot, FOOT + 0.02, ...side(s, z - 0.13, z - 0.06));
  for (let k = 0; k < n; k++) { const y = foot + ((FOOT - foot) * k) / n; block(m, "steel", a, b, y, y + 0.035, ...side(s, z - 0.19, z)); }
}

/** A louvred panel on the roof's edge: dark, slats of the body's paint along it. */
function louvre(m: MeshBuilder, w: Wall, s: number, d0: number, d1: number, y0: number, y1: number, slats: number, bar: string): void {
  paint(m, w, s, "louvreDark", rect(d0, d1, y0, y1), 0.006);
  for (let k = 0; k < slats; k++) { const t = (k + 0.3) / slats, u = (k + 0.72) / slats; paint(m, w, s, bar, rect(d0, d1, y0 + (y1 - y0) * t, y0 + (y1 - y0) * u), 0.012); }
}

// ---------------------------------------------------------------------------
// the power car

function crewDoor(m: MeshBuilder, w: Wall, v: Version, s: number): void {
  const [r0, r1] = CREW_DOOR[v], d0 = r0 + 0.09, d1 = r1 - 0.09, c = (d0 + d1) / 2;
  m.scope("crew door", () => {
    for (const d of [d0, d1]) paint(m, w, s, "seam", rect(d - 0.008, d + 0.008, 1.14, 3.38), 0.008);
    paint(m, w, s, "seam", rect(d0, d1, 3.38, 3.396), 0.008);
    // the drip rail over it
    paint(m, w, s, "steel", rect(c - 0.65, c + 0.65, 3.47, 3.495), 0.02);
    // two recessed handles over each other, the sill's step and the lock's hatch
    for (const y of [2.24, 2.68]) { paint(m, w, s, "slot", plaque(c - 0.11, c + 0.11, y, y + 0.3, 0.03), 0.01); paint(m, w, s, "steel", rect(c - 0.07, c + 0.07, y + 0.12, y + 0.15), 0.016); }
    paint(m, w, s, "steel", rect(c - 0.2, c + 0.2, 1.7, 1.75), 0.012);
    paint(m, w, s, "slot", plaque(c - 0.17, c + 0.17, 1.22, 1.36, 0.03), 0.01);
    for (const d of [r0, r1]) {
      m.rod("steel", [w.X(d), 1.36, s * (zAt(w, 1.36) + 0.008)], [w.X(d), 2.35, s * (zAt(w, 2.35) + 0.008)], 0.015, 6);
      m.rod("steel", [w.X(d), 2.35, s * (zAt(w, 2.35) + 0.008)], [w.X(d), 3.35, s * (zAt(w, 3.35) + 0.008)], 0.015, 6);
    }
  });
  // the third version's ladder behind the leading bogie's rear wheel (none is seen on the first)
  if (v === "C") m.scope("steps", () => steps(m, w.X, s, r1 - 0.27, r1 + 0.09, 0.42, 1.38));
}

function powerRoof(m: MeshBuilder, w: Wall, v: Version, length: number): void {
  const { X, C } = w, slab = v === "A";
  m.scope("louvres", () => {
    for (const s of [1, -1]) {
      if (slab) for (const g of [[6.76, 7.66], [7.77, 8.66], [8.8, 9.69], [15.55, 16.35], [16.42, 17.2], [18.05, 18.8]] as const) {
        const n = 3, p = (g[1] - g[0]) / n;
        for (let k = 0; k < n; k++) louvre(m, w, s, tip(g[0]) + k * p + 0.03, tip(g[0]) + (k + 1) * p - 0.03, 3.85, 4.09, 5, "body");
      } else for (const g of [[5.98, 6.83], [7.05, 7.97], [8.18, 9.05]] as const) {
        const d0 = Math.max(0.03, tip(g[0]));
        louvre(m, w, s, d0, tip(g[1]), 3.82, 4.04, 4, "louvreBar");
        frame(m, w, s, "seam", d0, tip(g[1]), 3.82, 4.04, 0.014, 0.008);
      }
      // the hatches' joints and the row of catches under them
      for (const d of slab ? [0.03, 10.35, 15.2, 17.6] : [0.03, 9.4, 14.7]) paint(m, w, s, "seam", rect(d < 1 ? d - 0.01 : tip(d), (d < 1 ? d - 0.01 : tip(d)) + 0.016, 3.73, heightAt(w, 1.22)), 0.007);
      const n = 16;
      for (let k = 0; k < n; k++) { const d = 0.35 + ((length - 0.7) * k) / (n - 1); paint(m, w, s, "slot", rect(d - 0.05, d + 0.05, 3.745, 3.785), 0.008); }
    }
  });
  m.scope("folded pantograph", () => {
    const x = X(FOLDED);
    block(m, "roofG", x - 1.15, x + 1.15, C - 0.06, C + 0.04, -0.75, 0.75);
    singleArm(m, { xc: x, roofY: C + 0.04, baseY: C + 0.3, h: 1, raised: false });
  });
  m.scope("roof line", () => {
    // the busbar from one pantograph to the other, by the voltage transformer and the main breaker
    const a = tip(9.4), b = tip(14.9);
    for (const k of [0, 1, 2, 3]) insulator(m, X(a + ((b - a) * k) / 3), 0.5, C - 0.06, C + 0.27);
    m.rod("busbar", [X(a), C + 0.28, 0.5], [X(b), C + 0.28, 0.5], 0.02, 6);
    block(m, "roofG", ...span(X(tip(11.2)), X(tip(13.5))), C - 0.06, C + 0.035, -0.8, 0.8);
    block(m, "equipment", ...span(X(tip(11.4)), X(tip(12.2))), C + 0.03, C + 0.24, -0.62, 0.05);
    insulator(m, X(tip(12.65)), -0.3, C + 0.03, C + 0.3);
    insulator(m, X(tip(13.15)), -0.3, C + 0.03, C + 0.3);
    m.rod("busbar", [X(tip(12.65)), C + 0.3, -0.3], [X(tip(13.15)), C + 0.3, -0.3], 0.02, 6);
  });
  m.scope("rear fairing", () => {
    // the roof swells over the coaches' height toward its rear end
    const z = 1.18, y = heightAt(w, z) - 0.015;
    m.loft("fairing", plan(X, tip(17.2), length - 0.12, z), y, plan(X, tip(17.9), length - 0.35, 0.95), C + 0.07, false);
    m.loft("fairing", plan(X, tip(17.9), length - 0.35, 0.95), C + 0.07, plan(X, tip(18.4), length - 0.7, 0.62), C + 0.14);
  });
}

function powerUnderfloor(m: MeshBuilder, X: At, v: Version, length: number): void {
  const b = POWER_BAYS[v], hw = SECTION[v].wl - 0.03;
  trough(m, X, b.panel[0], b.panel[1], hw, 0.44, 0.62);
  m.scope("tail panel", () => m.slab("skirtG", [[X(b.tail), FOOT, hw], [X(length - 0.02), FOOT, hw], [X(length - 0.02), 0.72, hw - 0.03], [X(b.tail + 0.32), 0.72, hw - 0.03]], [0, 0, -2 * hw + 0.03]));
}

// ---------------------------------------------------------------------------
// the coaches and the control car

/** A double-glazed window's tilting upper pane: the bar across it. */
const transom = (m: MeshBuilder, w: Wall, s: number, q: Pt): void => paint(m, w, s, "rubber", rect(q[0] + 0.02, q[1] - 0.02, 2.62, 2.665), 0.024);

function coachSide(m: MeshBuilder, w: Wall, v: Version, s: number, end: boolean, length: number): void {
  const doors = end ? CONTROL_DOORS : COACH_DOORS, windows = end ? CONTROL_WINDOWS : COACH_WINDOWS;
  m.scope("door frames", () => {
    for (const q of doors) {
      const y0 = SECTION[v].A + 0.02;
      for (const d of [q[0] - 0.03, q[1]]) paint(m, w, s, "slot", rect(d, d + 0.03, FOOT + 0.02, 3.45), 0.009);
      paint(m, w, s, "slot", rect(q[0], q[1], 3.42, 3.45), 0.009);
      paint(m, w, s, "slot", rect(q[0], q[1], y0 - 0.03, y0), 0.009);
      paint(m, w, s, "seam", rect(q[0] - 0.15, q[1] + 0.15, 3.52, 3.54), 0.012);
      // the opening button and the display on the side toward the car's middle
      const front = (q[0] + q[1]) / 2 < length / 2, d = front ? q[1] + 0.12 : q[0] - 0.12, f = front ? 1 : -1;
      paint(m, w, s, "slot", rect(d - 0.03, d + 0.03, 1.5, 1.66), 0.006);
      const a = d + f * 0.12, b = d + f * 0.72;
      paint(m, w, s, "display", rect(Math.min(a, b), Math.max(a, b), 2.83, 2.99), 0.007);
      for (const y of [2.93, 2.865]) paint(m, w, s, "displayText", rect(Math.min(a, b) + 0.06, Math.max(a, b) - 0.06, y - 0.014, y + 0.014), 0.011);
    }
  });
  m.scope("tilting panes", () => { for (const q of end ? [windows[0]!, windows[6]!, windows[7]!] : [windows[0]!, windows[1]!, windows[9]!, windows[10]!]) transom(m, w, s, q); });
  m.scope("notices", () => {
    // the class beside the number, the socket flap and the jacking marks along the foot
    text(m, w, s, "lettering", "ZE", length - 5.3, 1.45, 0.13, 0.075);
    for (const d of [2.6, length - (end ? 3.6 : 2.6)]) paint(m, w, s, "slot", plaque(d - 0.09, d + 0.09, 1.34, 1.5, 0.03), 0.006);
    for (const d of [length * 0.3, length * 0.5, length * 0.7]) paint(m, w, s, "seam", rect(d - 0.05, d + 0.05, 1.3, 1.33), 0.006);
  });
  // the low platforms' steps under the first version's doors
  if (v === "A") m.scope("steps", () => { for (const q of doors) if (!end || q[0] > 1) steps(m, w.X, s, q[0] + 0.08, q[1] - 0.08, 0.62, 1.5); });
}

/** The air-conditioning at the car's end toward the power car (the control car's inner end) under a cover raised between sloping side panels, their dark intakes toward the ridge; a ventilator behind it. */
function coachRoof(m: MeshBuilder, w: Wall, end: boolean, length: number): void {
  const { X, C } = w, at = (d: number): number => (end ? length - d : d), run = (a: number, b: number): Pt => (end ? [length - b, length - a] : [a, b]);
  m.scope("air conditioning", () => {
    const z = 1.02, y = heightAt(w, z) - 0.02, base = run(0.1, 3.3), top = run(0.14, 2.75);
    for (const s of [1, -1]) {
      paint(m, w, s, "body", ([[0.06, 3.95], [3.45, 3.95], [3.05, 4.27], [0.12, 4.27]] as Pt[]).map((p): Pt => [at(p[0]), p[1]]), 0.014);
      for (const g of [[0.3, 1.5], [1.62, 2.8]] as const) { const q = run(g[0], g[1]); louvre(m, w, s, q[0], q[1], 4.1, 4.24, 3, "louvreBar"); }
      for (let k = 0; k < 5; k++) { const d = at(0.3 + 0.62 * k); paint(m, w, s, "slot", rect(d - 0.035, d + 0.035, 4.0, 4.03), 0.018); }
    }
    m.loft("fairing", plan(X, base[0], base[1], z), y, plan(X, top[0], top[1], 0.86), C + 0.11);
    // dark at its end over the gangway
    const q = run(0.02, 0.1);
    m.loft("louvreDark", plan(X, q[0], q[1], z), y, plan(X, q[0], q[1], 0.88), C + 0.08);
    for (const d of [0.95, 1.95]) { const x = X(at(d)); m.cap("louvreDark", ngon(12, 0.32, 0, x, 0), C + 0.114, true); block(m, "roofG", x - 0.3, x + 0.3, C + 0.112, C + 0.125, -0.03, 0.03); block(m, "roofG", x - 0.03, x + 0.03, C + 0.112, C + 0.125, -0.3, 0.3); }
  });
  m.scope("ventilator", () => {
    const x = X(at(3.75));
    m.prism("equipment", ngon(10, 0.1, 0, x, 0), C - 0.03, C + 0.1);
    m.prism("louvreDark", ngon(10, 0.2, 0, x, 0), C + 0.1, C + 0.15);
    m.cap("louvreDark", ngon(10, 0.2, 0, x, 0), C + 0.1, false);
  });
  m.scope("roof seams", () => { for (const d of [4.6, 8.3, 12, 15.7, 19.4]) for (const s of [1, -1]) paint(m, w, s, "roofSeam", rect(at(d), at(d) + 0.014, heightAt(w, 1.22), C - 0.002), 0.005); });
}

// ---------------------------------------------------------------------------

/** Everything the bodies carry besides the kit's own. */
export function carFittings(m: MeshBuilder, X: At, v: Version, kind: "power" | "coach", C: number, car: { end: boolean; length: number; trucks: readonly number[] }): void {
  const w = wallOf(X, v, C), L = car.length, power = kind === "power", hw = SECTION[v].wl - 0.03;
  for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => {
    sideRuns(m, w, v, s, car.end, L, power ? [] : car.end ? CONTROL_DOORS : COACH_DOORS);
    if (power) {
      crewDoor(m, w, v, s);
      wordmark(m, w, s, tip(17.3), 2.2, 0.24);
      trainName(m, w, s, tip(12.05), tip(13.98), 3.2, 0.36);
      m.scope("notices", () => {
        for (const d of [10.6, 12.2, 14.4, 17.9]) paint(m, w, s, "seam", rect(tip(d), tip(d) + 0.12, 1.3, 1.33), 0.006);
        paint(m, w, s, "slot", rect(tip(18.8), tip(19.05), 1.42, 1.58), 0.006);
      });
    } else {
      coachSide(m, w, v, s, car.end, L);
      if (car.end) wordmark(m, w, s, tip(8.2), 2.3, 0.25);
    }
  });
  if (power) { m.scope("roof", () => powerRoof(m, w, v, L)); powerUnderfloor(m, X, v, L); return; }
  m.scope("roof", () => coachRoof(m, w, car.end, L));
  const reach = 2.2;
  trough(m, X, car.trucks[0]! + reach, car.trucks[1]! - reach, hw, 0.44, 0.3);
  // the boxes under the doors at the car's ends, behind the steps
  m.scope("end boxes", () => {
    for (const q of car.end ? [[L - 1.3, L - 0.1]] : [[0.1, 1.3], [L - 1.3, L - 0.1]]) for (const s of [1, -1]) block(m, "skirtG", ...span(X(q[0]!), X(q[1]!)), 0.6, FOOT - 0.008, ...side(s, 0.75, hw - 0.2));
  });
}

// ---------------------------------------------------------------------------
// the bogies: a welded frame dropping between the axles outside the wheels, coil springs over the
// axle boxes, dampers; the power car's motored on 1.25 m wheels with tall coil springs under the
// body, the coaches' on 915 mm wheels with disc brakes and air springs

export const POWER_BOGIE = { half: 1.4, r: 0.625 } as const;
export const COACH_BOGIE = { half: 1.25, r: 0.4575 } as const;

function bogie(m: MeshBuilder, xc: number, half: number, r: number, motored: boolean): void {
  const N = motored ? 24 : 20, ay = r, out = motored ? 1.14 : 1.08;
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
  const low = motored ? 0.46 : 0.36, over = r + (motored ? 0.14 : 0.24);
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
      if (motored) for (const dx of [-0.34, 0, 0.34]) {
        m.prism("spring", ngon(10, 0.11, 0, xc + dx, s * 0.99), low + 0.25, FOOT - 0.012);
        for (const y of [0.8, 0.9, 1.0]) m.prism("bogieFrame", ngon(10, 0.125, 0, xc + dx, s * 0.99), y, y + 0.03);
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
      const q = ngon(10, 0.3, 0, xc + e * (half - 0.62), 0.6);
      m.sweep("bogieFrame", "z", q, -0.5, q, 0.45);
      extrude(m, "axleBox", "z", ngon(10, 0.36, 0, xc + e * half, ay), [0.36, 0.5]);
    }
  });
}
export const drawPowerBogie = (m: MeshBuilder, xc: number): void => bogie(m, xc, POWER_BOGIE.half, POWER_BOGIE.r, true);
export const drawCoachBogie = (m: MeshBuilder, xc: number): void => bogie(m, xc, COACH_BOGIE.half, COACH_BOGIE.r, false);

/** The bands of a coach's whole side or its door leaves, by the paint of its line and its foot. */
export const carBands = (line: string, foot: string | false): Array<[number, number, string]> => [
  ...(foot ? [[0, SECTION.C.A, foot], [SECTION.C.A, LINE[0], "body"]] as Array<[number, number, string]> : [[0, LINE[0], "body"]] as Array<[number, number, string]>),
  [LINE[0], LINE[1], line], [LINE[1], BAND[0], "body"], [BAND[0], BAND[1], "dark"], [BAND[1], 9, "body"],
];
