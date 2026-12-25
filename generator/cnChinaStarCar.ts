// The China Star's cars behind the nose (cnChinaStarNose.ts): the power car's crew door between its
// grab rails, the emblem, the ribbed louvres along the roof's edges and the line to the pantograph;
// the trailers' long black window ribbon, plug doors with a tall oval window, green lettering and the
// intake in the blue; the deep teal skirts open over the bogies, the black rubber round the ends and
// the bogies. Places measured with the cameras fitted to the photographs in assets/cr-china-star/ and
// on the two side drawings there (docs/models/china-units-3.md). Body d runs from the body's front
// end: the power car's JOIN behind its tip, a trailer's 0.25 m behind its coupling plane.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText } from "./strokeFont.ts";
import { extrude } from "./dieselParts.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { insulator } from "./czElectricKit.ts";
import { BAY_ROOF, BAY_Y, BLUE_Y, BODY, HEM, JOIN, TEAL_Y } from "./cnChinaStarNose.ts";
import { classText, EMBLEM, EMBLEM_AT } from "./cnChinaStarMarks.ts";

type At = (d: number) => number;

/** The side by height, from the skirt's edge over the body's foot and the shoulder to the crown: [y, half width]. */
const FOLDS: readonly Pt[] = ((): Pt[] => {
  const b = BODY, q = 2 / b.roofPower, out: Pt[] = [HEM[5]!, HEM[4]!, HEM[3]!, HEM[2]!, HEM[1]!, HEM[0]!, [b.A, b.W * b.wa], [b.Y, b.W], [b.S, b.W * b.lean]];
  for (let k = 1; k <= b.arc; k++) { const a = (k / b.arc) * (Math.PI / 2); out.push([b.S + (b.C - b.S) * Math.sin(a) ** q, b.W * b.lean * Math.max(0, Math.cos(a)) ** q]); }
  return out;
})();
/** The outward normal [y, z] of facet i, and at fold i the offset that keeps paint on both its facets joined. */
const facing = (i: number): Pt => { const a = FOLDS[i]!, b = FOLDS[i + 1]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(a[1] - b[1]) / l, (b[0] - a[0]) / l]; };
const foldAt = (i: number): Pt => {
  const a = facing(Math.max(0, i - 1)), b = facing(Math.min(FOLDS.length - 2, i)), k = 1 + a[0] * b[0] + a[1] * b[1];
  return [(a[0] + b[0]) / k, (a[1] + b[1]) / k];
};
const zAt = (y: number): number => edgeAt(FOLDS, y);

/** The part of a convex polygon over (up 1) or under (up -1) a height. */
function clip(p: readonly Pt[], lim: number, up: number): Pt[] {
  const q: Pt[] = [];
  for (let i = 0; i < p.length; i++) {
    const a = p[i]!, b = p[(i + 1) % p.length]!, f = (a[1] - lim) * up, g = (b[1] - lim) * up;
    if (f >= -1e-9) q.push(a);
    if ((f > 1e-9 && g < -1e-9) || (f < -1e-9 && g > 1e-9)) q.push([a[0] + ((b[0] - a[0]) * f) / (f - g), lim]);
  }
  return q;
}
/** A convex polygon [d, y] painted on side s, `proud` off it, cut where the section folds; y runs up the side and on over the roof to the crown. */
function paint(m: MeshBuilder, X: At, s: number, mat: string, poly: readonly Pt[], proud = 0.004): void {
  for (let i = 0; i + 1 < FOLDS.length; i++) {
    const lo = FOLDS[i]!, hi = FOLDS[i + 1]!, p = clip(clip(poly, lo[0], 1), hi[0], -1);
    if (p.length < 3) continue;
    const n = facing(i), n0 = foldAt(i), n1 = foldAt(i + 1);
    const at = (q: Pt): Vec3 => {
      const k = (q[1] - lo[0]) / (hi[0] - lo[0]);
      return [X(q[0]), q[1] + (n0[0] + (n1[0] - n0[0]) * k) * proud, s * Math.max(0, lo[1] + (hi[1] - lo[1]) * k + (n0[1] + (n1[1] - n0[1]) * k) * proud)];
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
function decal(m: MeshBuilder, X: At, s: number, mat: string, tris: readonly Pt[], proud: number): void {
  m.facets(mat, tris.map((q): Vec3 => [X(q[0]), q[1], s * (zAt(q[1]) + proud)]), [0, 0, s]);
}
/** Lettering u placed on side s between d0 and d1, so that it reads from the left there. */
const reading = (X: At, s: number, d0: number, d1: number): ((u: number) => number) => (s * Math.sign(X(0) - X(1)) < 0 ? (u) => d0 + u : (u) => d1 - u);

// ---------------------------------------------------------------------------
// layout (body d)

const tip = (d: number): number => Math.round((d - JOIN) * 1e4) / 1e4;
/** A trailer between its end walls. */
export const COACH = 26.1;
export const DOOR_Y: Pt = [1.13, 3.19];
/** The trailers: a plug door at each end, its tall oval window, the ribbon between them (ten windows and the blank panel of the toilets). */
export const COACH_DOORS: readonly Pt[] = [[0.5, 1.68], [24.42, 25.6]];
export const DOOR_GLASS: Pt = [1.98, 3.06];
export const DOOR_GLASS_W = 0.66;
export const RIBBON: Pt = [1.98, 24.12];
export const RIBBON_Y: Pt = [2.09, 2.87];
export const COACH_WINDOWS: readonly Pt[] = Array.from({ length: 10 }, (_, i): Pt => [Math.round((2.12 + i * 1.98) * 1e4) / 1e4, Math.round((3.96 + i * 1.98) * 1e4) / 1e4]);
/** The bogies: the power car's behind its tip, their wheels; a trailer's 18 m apart. */
export const POWER_BOGIES: Pt = [6.35, 17.65];
export const POWER_BOGIE = { half: 1.5, r: 0.525 } as const;
export const COACH_BOGIE = { half: 1.25, r: 0.4575 } as const;
export const PANTOGRAPH = tip(17.6);

/** A bay in the skirts: its front and its rear edge, each [at the top, at the skirt's foot]. */
interface Bay { front: Pt; rear: Pt }
const POWER_BAYS: readonly Bay[] = [{ front: [-1, -1], rear: [tip(8.52), tip(8.85)] }, { front: [tip(15.66), tip(14.75)], rear: [tip(19.6), tip(19.95)] }];
const COACH_BAYS: readonly Bay[] = [{ front: [2.12, 2.02], rear: [5.95, 6.15] }, { front: [20.15, 19.95], rear: [23.98, 24.08] }];

// ---------------------------------------------------------------------------
// what every car shares

/** The skirts under the body's foot, open over the bogies, with their floor, end walls and the bays' ceilings. */
function skirts(m: MeshBuilder, X: At, length: number, bays: readonly Bay[]): void {
  const e = Math.sign(X(0) - X(1)), T = 0.05, low = HEM[5]![0], zf = HEM[5]![1];
  const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);
  const edge = (p: Pt, y: number): number => p[0] + (p[1] - p[0]) * Math.min(1, Math.max(0, (BAY_Y - y) / (BAY_Y - low))) ** 1.4;
  const ys = HEM.slice(1).map((p) => p[0]);
  m.scope("skirts", () => {
    for (const s of [1, -1]) {
      quad("teal", [X(0), HEM[0]![0], s * HEM[0]![1]], [X(length), HEM[0]![0], s * HEM[0]![1]], [X(length), BAY_Y, s * HEM[1]![1]], [X(0), BAY_Y, s * HEM[1]![1]], [0, 0, s]);
      for (let i = 0; i + 1 < ys.length; i++) {
        const [y0, y1] = [ys[i + 1]!, ys[i]!];
        let from: Pt = [0, 0];
        for (let k = 0; k <= bays.length; k++) {
          const b = bays[k], to: Pt = b ? b.front : [length, length], [a0, a1, b0, b1] = [edge(from, y0), edge(from, y1), edge(to, y0), edge(to, y1)];
          if (b0 > a0) quad("teal", [X(a0), y0, s * zAt(y0)], [X(b0), y0, s * zAt(y0)], [X(b1), y1, s * zAt(y1)], [X(a1), y1, s * zAt(y1)], [0, -0.4, s]);
          if (b) from = b.rear;
        }
      }
    }
    for (const b of bays) {
      const [a, z] = [Math.max(0, b.front[0]), b.rear[0]], zt = zAt(BAY_Y);
      for (const [p, w] of [[b.front, -1], [b.rear, 1]] as const) {
        if (p[0] < 0) continue;
        quad("under", [X(p[0]), BAY_ROOF, zt - 0.002], [X(p[0]), BAY_ROOF, 0.002 - zt], [X(p[0]), BAY_Y, 0.002 - zt], [X(p[0]), BAY_Y, zt - 0.002], [w * e, 0, 0]);
        for (let i = 0; i + 1 < ys.length; i++) { const [y0, y1] = [ys[i]!, ys[i + 1]!]; quad("under", [X(edge(p, y0)), y0, zAt(y0)], [X(edge(p, y0)), y0, -zAt(y0)], [X(edge(p, y1)), y1, -zAt(y1)], [X(edge(p, y1)), y1, zAt(y1)], [w * e, -0.2, 0]); }
      }
      quad("under", [X(a), BAY_ROOF, zt - T], [X(z), BAY_ROOF, zt - T], [X(z), BAY_ROOF, T - zt], [X(a), BAY_ROOF, T - zt], [0, -1, 0]);
      for (const s of [1, -1]) {
        quad("under", [X(a), BAY_ROOF, s * (zt - T)], [X(z), BAY_ROOF, s * (zt - T)], [X(z), BAY_Y, s * (zt - T)], [X(a), BAY_Y, s * (zt - T)], [0, 0, -s]);
        quad("teal", [X(a), BAY_Y, s * zt], [X(z), BAY_Y, s * zt], [X(z), BAY_Y, s * (zt - T)], [X(a), BAY_Y, s * (zt - T)], [0, -1, 0]);
      }
    }
    // the floor between the bays, and the ends
    let from = 0;
    for (let k = 0; k <= bays.length; k++) {
      const b = bays[k], to = b ? b.front[1] : length;
      if (to > from) quad("under", [X(from), low, zf], [X(to), low, zf], [X(to), low, -zf], [X(from), low, -zf], [0, -1, 0]);
      if (b) from = b.rear[1];
    }
    for (const [d, w] of [[0, 1], [length, -1]] as const) if (d > 0 || bays[0]!.front[0] > 0) for (let i = 0; i + 1 < HEM.length; i++) {
      const [p, q] = [HEM[i]!, HEM[i + 1]!];
      quad("under", [X(d), p[0], p[1]], [X(d), p[0], -p[1]], [X(d), q[0], -q[1]], [X(d), q[0], q[1]], [w * e, 0, 0]);
    }
  });
}

/** A car's end wall: the black rubber round the whole section, down to the skirts' foot, and the gangway's door between the kit's posts. */
function endWall(m: MeshBuilder, X: At, d: number, out: number): void {
  const e = Math.sign(X(d + out) - X(d)), x = X(d), T = 0.17, D = 0.11;
  const half: readonly Pt[] = [[0.3, 1.3], [0.62, 1.46], [1.1, 1.5], [3.12, 1.47], [3.42, 1.38], [3.7, 1.1], [3.84, 0.7], [3.88, 0]];
  m.scope("end wall", () => {
    for (const s of [1, -1]) for (let i = 0; i + 1 < half.length; i++) {
      const [a, b] = [half[i]!, half[i + 1]!], inner = (p: Pt): Pt => (p[1] === 0 ? [p[0] - T, 0] : [p[0] > 3.2 ? p[0] - T * Math.min(1, (p[0] - 3.2) / 0.5) : p[0], Math.max(0, p[1] - T * (p[0] > 3.6 ? 0.6 : 1))]);
      const [f, c] = [inner(a), inner(b)], at = (q: Pt, w: number): Vec3 => [w, q[0], s * q[1]], x1 = x + e * D;
      m.facets("bellows", [at(a, x1), at(b, x1), at(c, x1), at(a, x1), at(c, x1), at(f, x1)], [e, 0, 0]);
      const mid: Vec3 = [0, i < 3 ? 0 : (a[0] + b[0]) / 2 - 2.6, s * (a[1] + b[1]) / 2];
      m.facets("bellows", [at(a, x), at(b, x), at(b, x1), at(a, x), at(b, x1), at(a, x1)], mid);
      m.facets("bellows", [at(f, x), at(c, x), at(c, x1), at(f, x), at(c, x1), at(f, x1)], [0, -mid[1], -mid[2]]);
      if (i === 0) m.facets("bellows", [at(a, x), at(a, x1), at(f, x1), at(a, x), at(f, x1), at(f, x)], [0, -1, 0]);
    }
    const panel = (mat: string, z: number, y0: number, y1: number, proud: number): void => { const q = x + e * proud; m.facets(mat, [[q, y0, -z], [q, y0, z], [q, y1, z], [q, y0, -z], [q, y1, z], [q, y1, -z]], [e, 0, 0]); };
    panel("endDoor", 0.49, 1.14, 3.2, 0.008);
    panel("rubber", 0.24, 2.0, 2.95, 0.014);
    panel("clearPane", 0.2, 2.04, 2.91, 0.02);
  });
}

/** The blue where it comes down over the white toward a car's end: its lower edge [d, y] from the car's middle outward. */
function blueSweep(m: MeshBuilder, X: At, s: number, edge: readonly Pt[]): void {
  for (let i = 0; i + 1 < edge.length; i++) { const [a, b] = [edge[i]!, edge[i + 1]!]; paint(m, X, s, "blue", [a, b, [b[0], BLUE_Y], [a[0], BLUE_Y]], 0.0025); }
}

// ---------------------------------------------------------------------------
// the power car

function powerSide(m: MeshBuilder, X: At, s: number, length: number): void {
  m.scope("blue sweep", () => blueSweep(m, X, s, [[tip(16.6), BLUE_Y], [tip(17.4), 3.17], [tip(18.2), 3.12], [tip(19), 3.045], [tip(19.8), 2.96], [tip(20.6), 2.89], [length, 2.86]]));
  m.scope("gutter", () => paint(m, X, s, "seam", rect(0, length, BLUE_Y + 0.045, BLUE_Y + 0.06), 0.008));
  m.scope("crew door", () => {
    const [d0, d1] = [tip(7.12), tip(7.9)];
    for (const d of [d0, d1]) paint(m, X, s, "seamSoft", rect(d - 0.006, d + 0.006, 1.42, 3.13), 0.005);
    for (const y of [1.42, 3.13]) paint(m, X, s, "seamSoft", rect(d0 - 0.006, d1 + 0.006, y - 0.006, y + 0.006), 0.0055);
    paint(m, X, s, "blue", rect(d0 - 0.2, d1 + 0.2, 3.16, 3.19), 0.03);
    // the grab rails in their slots, the handle's hatch, the oval step under the door
    for (const d of [tip(7.05), tip(7.97)]) {
      paint(m, X, s, "slot", plaque(d - 0.035, d + 0.035, 1.62, 2.78, 0.02), 0.007);
      m.rod("steel", [X(d), 1.66, s * (zAt(1.66) + 0.008)], [X(d), 2.74, s * (zAt(2.74) + 0.008)], 0.011, 6);
    }
    paint(m, X, s, "slot", plaque(d1 - 0.19, d1 - 0.08, 1.54, 1.67, 0.02), 0.007);
    paint(m, X, s, "slot", plaque(tip(7.36), tip(7.66), 1.1, 1.23, 0.05), 0.007);
  });
  m.scope("emblem", () => {
    const at = reading(X, s, tip(EMBLEM_AT.d[0]), tip(EMBLEM_AT.d[1]));
    EMBLEM.forEach((l, i) => decal(m, X, s, l.mat, l.tris.map((p): Pt => [at(p[0]), EMBLEM_AT.y + p[1]]), 0.005 + i * 0.003));
  });
  m.scope("small marks", () => {
    paint(m, X, s, "plate", rect(tip(12.06), tip(12.47), 1.1, 1.23), 0.006);
    // the fold over the skirts and their panels' joints
    paint(m, X, s, "seamSoft", rect(0, length, 0.944, 0.956), 0.004);
    for (const d of [9.9, 11.4, 12.9]) paint(m, X, s, "seamSoft", rect(tip(d) - 0.005, tip(d) + 0.005, 0.3, 0.944), 0.004);
  });
}

function powerRoof(m: MeshBuilder, X: At): void {
  const C = BODY.C;
  m.scope("louvres", () => {
    // ten ribbed panels along either edge, a joint after every second
    const [a, p] = [tip(5.75), 1.3];
    for (const s of [1, -1]) {
      for (let k = 0; k < 10; k++) {
        const d0 = Math.max(0.02, a + k * p + 0.06), d1 = a + (k + 1) * p - 0.06, n = k ? 8 : 4, w = (d1 - d0) / n;
        paint(m, X, s, "louvreDark", rect(d0, d1, 3.33, 3.79), 0.005);
        for (let j = 0; j < n; j++) paint(m, X, s, "louvreRib", rect(d0 + j * w + w * 0.22, d0 + (j + 1) * w - w * 0.06, 3.335, 3.785), 0.014);
      }
      for (const k of [2, 4, 6, 8, 10]) paint(m, X, s, "seam", rect(a + k * p - 0.008, a + k * p + 0.008, 3.27, 3.93), 0.009);
    }
  });
  m.scope("roof line", () => {
    // the red busbar from the breaker to the pantograph on its insulators, the black jumpers and the line to the next car
    const y = C + 0.4, L = tip(21.15);
    for (const d of [13.55, 14.35, 15.5, 18.7]) insulator(m, X(tip(d)), 0, C - 0.03, y);
    m.rod("busbar", [X(tip(14.35)), y + 0.012, 0], [X(tip(16.3)), y + 0.012, 0], 0.022, 6);
    block(m, "equipment", X(tip(15.45)), X(tip(14.45)), C - 0.05, C + 0.13, -0.3, 0.3);
    jumper(m, X, [tip(13.55), y], [tip(14.35), y], 0.16);
    jumper(m, X, [tip(18.7), y], [tip(19.45), C + 0.38], 0.14);
    jumper(m, X, [tip(19.45), C + 0.38], [L, C + 0.36], 0.26);
    for (const d of [tip(19.45), L]) bushing(m, X(d), C);
  });
}
/** A cable hanging between two places [d, y] on the centre line. */
function jumper(m: MeshBuilder, X: At, a: Pt, b: Pt, sag: number): void {
  const at = (k: number): Vec3 => [X(a[0] + (b[0] - a[0]) * k), a[1] + (b[1] - a[1]) * k - 4 * sag * k * (1 - k), 0];
  for (let i = 0; i < 5; i++) m.rod("cable", at(i / 5), at((i + 1) / 5), 0.022, 5);
}
/** The black bushing a car's roof line ends in. */
function bushing(m: MeshBuilder, x: number, C: number): void {
  for (const [r, y0, y1] of [[0.085, C - 0.03, C + 0.1], [0.06, C + 0.1, C + 0.33], [0.045, C + 0.33, C + 0.4]] as const) m.prism("cable", ngon(8, r, Math.PI / 8, x, 0), y0, y1);
}

// ---------------------------------------------------------------------------
// the trailers

function coachSide(m: MeshBuilder, X: At, s: number, L: number): void {
  // the blue comes down over the doors at both ends
  m.scope("blue sweep", () => {
    const dip: Pt[] = [[5.6, BLUE_Y], [4.7, 3.15], [3.9, 3.085], [3.1, 3.005], [2.4, 2.955], [1.6, 2.945], [0, 2.96]];
    blueSweep(m, X, s, [...dip].reverse());
    blueSweep(m, X, s, dip.map(([d, y]): Pt => [L - d, y]));
  });
  m.scope("window ribbon", () => paint(m, X, s, "ribbon", plaque(RIBBON[0], RIBBON[1], RIBBON_Y[0], RIBBON_Y[1], 0.03), 0.004));
  m.scope("door frames", () => {
    for (let i = 0; i < COACH_DOORS.length; i++) {
      const a = COACH_DOORS[i]![0], b = COACH_DOORS[i]![1];
      // the jambs run from the gutter down through the skirt to the step's slot
      for (const d of [a - 0.02, b]) { paint(m, X, s, "seam", rect(d, d + 0.02, 0.66, DOOR_Y[0]), 0.008); paint(m, X, s, "seam", rect(d, d + 0.02, DOOR_Y[0], 3.4), 0.0085); }
      paint(m, X, s, "slot", rect(a, b, 0.635, 0.69), 0.008);
      // the oval window's rubber over the leaf's glass
      const n = 24, mid = (a + b) / 2, at = (k: number, w: number, h: number): Pt => { const t = (k / n) * 2 * Math.PI, u = Math.cos(t), v = Math.sin(t); return [mid + w * Math.sign(u) * Math.abs(u) ** 0.88, 2.52 + h * Math.sign(v) * Math.abs(v) ** 0.88]; };
      for (let k = 0; k < n; k++) paint(m, X, s, "rubber", [at(k, 0.36, 0.565), at(k + 1, 0.36, 0.565), at(k + 1, 0.31, 0.51), at(k, 0.31, 0.51)], 0.02);
      paint(m, X, s, "blue", rect(a - 0.32, b + 0.06, 3.4, 3.44), 0.03);
      paint(m, X, s, "seam", rect(a - 0.32, b + 0.06, 3.385, 3.4), 0.03);
      // the red emergency tap in its white label and the handle toward the car's end
      const o = i ? 1 : -1, h = i ? b : a;
      paint(m, X, s, "label", rect(h + o * 0.12 - 0.045, h + o * 0.12 + 0.045, 1.42, 1.8), 0.006);
      paint(m, X, s, "tapRed", rect(h + o * 0.12 - 0.035, h + o * 0.12 + 0.035, 1.44, 1.62), 0.01);
      paint(m, X, s, "slot", rect(h - o * 0.13 - 0.02, h - o * 0.13 + 0.02, 1.42, 1.66), 0.032);
    }
  });
  m.scope("intake", () => {
    // the dark slits in the blue over the ribbon's end, on the car's left
    const d0 = s * Math.sign(X(0) - X(1)) > 0 ? L - 3.35 : 2.4, d1 = d0 + 0.95;
    paint(m, X, s, "louvreDark", rect(d0, d1, 3.25, 3.47), 0.004);
    for (let k = 0; k < 5; k++) paint(m, X, s, "louvreRib", rect(d0 + 0.02, d1 - 0.02, 3.265 + k * 0.042, 3.282 + k * 0.042), 0.012);
  });
  m.scope("lettering", () => {
    for (const rear of [false, true]) {
      const [a, b] = rear ? [L - 4.65, L - 2.62] : [2.62, 4.65], at = reading(X, s, a, b), run = s * Math.sign(X(0) - X(1)) < 0;
      // the class toward the car's end, the number beside it
      const flip = rear === run, un = flip ? 0 : 0.72, uc = flip ? 1.5 : 0;
      const put = (t: string, u: number, y: number, h: number, cw: number, w: number): void => decal(m, X, s, "green", strokeText(t, 0, 0, h, cw, cw * 0.28, false, w).map((p): Pt => [at(u + p[0]!), y + p[1]!]), 0.005);
      put("RZ1", un, 1.46, 0.15, 0.085, 0.026);
      put("25DT", un + 0.335, 1.46, 0.07, 0.042, 0.011);
      put("110978", un + 0.57, 1.46, 0.15, 0.085, 0.026);
      decal(m, X, s, "green", classText(0.115).map((p): Pt => [at(uc + p[0]), 1.5 + p[1]]), 0.005);
      const k = reading(X, s, rear ? L - 3.3 : 2.75, rear ? L - 2.75 : 3.3);
      decal(m, X, s, "label", [...strokeText("270Km", 0, 0, 0.14, 0.06, 0.02, false, 0.013), [0.39, 0], [0.403, 0], [0.445, 0.14], [0.39, 0], [0.445, 0.14], [0.432, 0.14], ...strokeText("h", 0.46, 0, 0.14, 0.06, 0, false, 0.013)].map((p): Pt => [k(p[0]!), 1.0 + p[1]!]), 0.005);
    }
  });
  m.scope("small marks", () => {
    paint(m, X, s, "seamSoft", rect(0, L, 0.944, 0.956), 0.004);
    for (const d of [8.3, 10.6, 13.05, 15.5, 17.8]) paint(m, X, s, "seamSoft", rect(d - 0.005, d + 0.005, 0.3, 0.944), 0.004);
  });
}

function coachRoof(m: MeshBuilder, X: At, L: number): void {
  const C = BODY.C;
  m.scope("roof line", () => {
    // the line runs the train's length along the middle of the roofs, on low clamps, between bushings at the cars' ends
    m.rod("cable", [X(0.45), C + 0.07, 0], [X(L - 0.45), C + 0.07, 0], 0.028, 6);
    for (let k = 0; k <= 14; k++) { const d = 0.9 + ((L - 1.8) * k) / 14; block(m, "cable", X(d) - 0.05, X(d) + 0.05, C - 0.02, C + 0.085, -0.05, 0.05); }
    for (const d of [0.45, L - 0.45]) bushing(m, X(d), C);
  });
  m.scope("roof seams", () => { for (let d = 3; d < L - 2; d += 3.35) for (const s of [1, -1]) paint(m, X, s, "seamSoft", rect(d, d + 0.012, 3.5, C - 0.002), 0.008); });
}

/** Everything the bodies carry besides the kit's own. */
export function carFittings(m: MeshBuilder, X: At, car: { end: boolean; length: number }): void {
  const L = car.length;
  for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => { if (car.end) powerSide(m, X, s, L); else coachSide(m, X, s, L); });
  m.scope("roof", () => {
    // the crown between the blue shoulders is grey
    for (const s of [1, -1]) paint(m, X, s, "roofG", rect(0, L, 3.835, BODY.C), 0.004);
    if (car.end) powerRoof(m, X); else coachRoof(m, X, L);
  });
  skirts(m, X, L, car.end ? POWER_BAYS : COACH_BAYS);
  if (!car.end) endWall(m, X, 0, -1);
  endWall(m, X, L, 1);
}

// ---------------------------------------------------------------------------
// the bogies: a welded frame cranked down between the axles, outside the wheels; coil springs over the
// axle boxes, dampers; the power car's motored on 1.05 m wheels, the trailers' on 915 mm wheels with
// disc brakes and air springs

function bogie(m: MeshBuilder, xc: number, half: number, r: number, motored: boolean): void {
  const N = 20, ay = r * Math.cos(Math.PI / N), out = 1.14, low = motored ? 0.4 : 0.36, over = r + (motored ? 0.17 : 0.2), roofY = BAY_ROOF - 0.006;
  for (const dx of [-half, half]) m.scope("wheelset", () => {
    const x = xc + dx, axle = ngon(8, 0.09, 0, x, ay);
    m.sweep("steel", "z", axle, -0.92, axle, 0.92);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, r, -Math.PI / 2 + Math.PI / N, x, ay), side(s, 0.665, 0.8));
      extrude(m, "wheel", "z", ngon(12, r * 0.82, 0, x, ay), side(s, 0.8, 0.82));
      extrude(m, "tread", "z", ngon(8, r * 0.4, 0, x, ay), side(s, 0.82, 0.86));
      if (!motored) for (const z of [0.22, 0.44]) extrude(m, "wheel", "z", ngon(12, 0.31, 0, x, ay), side(s, z, z + 0.08));
    }
  });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      // half the beam from its middle out: top and foot, up over the axle boxes
      const top: Pt[] = [[0, low + 0.3], [half - 0.78, low + 0.31], [half - 0.42, over + 0.2], [half + 0.26, over + 0.22], [half + 0.44, over + 0.1]];
      const foot: Pt[] = [[0, low], [half - 0.72, low + 0.02], [half - 0.36, over], [half + 0.26, over + 0.03], [half + 0.44, over + 0.01]];
      for (const e of [-1, 1]) {
        const at = (p: readonly Pt[]): Ring => p.map((q): [number, number] => [xc + e * q[0], q[1]]), t = at(top), l = at(foot), x = xc + e * half;
        if (e > 0) plate(m, "bogieFrame", t, l, ...side(s, 0.88, out)); else plate(m, "bogieFrame", [...t].reverse(), [...l].reverse(), ...side(s, 0.88, out));
        m.scope("axle box", () => {
          extrude(m, "axleBox", "z", ngon(8, 0.21, Math.PI / 8, x, ay), side(s, 0.87, out + 0.02));
          extrude(m, "steel", "z", ngon(10, 0.12, 0, x, ay), side(s, out + 0.02, out + 0.05));
          const arm: Ring = [[x - e * 0.05, ay - 0.13], [x - e * 0.05, ay + 0.13], [xc + e * (half - 0.74), low + 0.24], [xc + e * (half - 0.74), low + 0.04]];
          extrude(m, "axleBox", "z", e > 0 ? arm : [...arm].reverse(), side(s, 0.93, out - 0.03));
        });
        m.scope("primary suspension", () => {
          for (const dx of motored ? [-0.15, 0.15] : [0]) m.prism("spring", ngon(8, 0.095, Math.PI / 8, x + dx, s * (out - 0.12)), ay + 0.13, over + 0.05);
          m.rod("damper", [x + e * 0.34, ay - 0.04, s * (out + 0.03)], [x + e * 0.34, over + 0.18, s * (out + 0.03)], 0.042, 6);
          block(m, "axleBox", x + e * 0.24 - 0.13, x + e * 0.24 + 0.13, ay - 0.08, ay + 0.02, ...side(s, out - 0.06, out + 0.05));
        });
        // the brake's cylinder between the wheel and the middle
        const [b0, b1] = [x - e * (r + 0.2), x - e * (r + 0.02)];
        block(m, "axleBox", Math.min(b0, b1), Math.max(b0, b1), ay - 0.14, ay + 0.16, ...side(s, 0.68, 0.89));
      }
      m.scope("yaw damper", () => {
        const y = low + 0.4, z = out + 0.05;
        m.rod("damper", [xc - 0.62, y, s * z], [xc + 0.05, y, s * z], 0.055, 8);
        m.rod("steel", [xc + 0.05, y, s * z], [xc + 0.62, y, s * z], 0.032, 6);
        for (const dx of [-0.62, 0.62]) block(m, "bogieFrame", xc + dx - 0.05, xc + dx + 0.05, low + 0.22, y + 0.07, ...side(s, out - 0.02, out + 0.1));
        // the bolster's bracket from the body
        block(m, "bogieFrame", xc - 0.14, xc + 0.14, low + 0.28, roofY, ...side(s, 0.9, out + 0.01));
      });
    }
    for (const dx of [-0.32, 0.32]) block(m, "bogieFrame", xc + dx - 0.14, xc + dx + 0.14, low, low + 0.28, -0.9, 0.9);
  });
  m.scope("secondary suspension", () => {
    for (const s of [-1, 1]) for (const dx of motored ? [-0.36, 0.36] : [0]) {
      const q = motored ? 0.15 : 0.27, ring: Ring = ngon(12, q, 0, xc + dx, s * (motored ? 1.0 : 0.6));
      if (motored) { m.prism("spring", ring, low + 0.29, roofY); for (const y of [0.78, 0.9]) m.prism("bogieFrame", ngon(12, q + 0.018, 0, xc + dx, s * 1.0), y, y + 0.03); }
      else { m.prism("spring", ring, low + 0.28, 0.72, true); m.prism("rubber", ngon(12, 0.31, 0, xc, s * 0.6), 0.72, 0.93); m.prism("spring", ring, 0.93, roofY); }
    }
  });
  if (motored) m.scope("motors", () => {
    for (const e of [-1, 1]) {
      const q = ngon(10, 0.3, 0, xc + e * (half - 0.66), 0.58);
      m.sweep("bogieFrame", "z", q, -0.5, q, 0.45);
      extrude(m, "axleBox", "z", ngon(10, 0.38, 0, xc + e * half, ay), [0.36, 0.52]);
    }
  });
}
export const drawPowerBogie = (m: MeshBuilder, xc: number): void => bogie(m, xc, POWER_BOGIE.half, POWER_BOGIE.r, true);
export const drawCoachBogie = (m: MeshBuilder, xc: number): void => bogie(m, xc, COACH_BOGIE.half, COACH_BOGIE.r, false);

/** The bands of a car's whole side and its door leaves. */
export const SIDE_BANDS: Array<[number, number, string]> = [[0, TEAL_Y, "teal"], [TEAL_Y, BLUE_Y, "body"], [BLUE_Y, 9, "blue"]];
/** A trailer's door leaf stands where the blue comes down toward the car's end. */
export const DOOR_BANDS: Array<[number, number, string]> = [[0, TEAL_Y, "teal"], [TEAL_Y, 2.95, "body"], [2.95, 9, "blue"]];
