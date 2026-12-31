// The ICE 4's cars behind the nose (deIce4Nose.ts): the end car, the unpowered car with the pantograph
// (Mittelwagen 812), the powered car and the restaurant car (Bordrestaurant). Doors, windows, bogies and roof
// gear stand where the DB data sheet's side drawings have them (50 px/m), their sizes and paint after the
// photographs (assets/db-ice4/SOURCES.md). Body d runs from the coach body's front end: the end car's JOIN
// behind its tip, an intermediate car's 0.25 m behind its coupling plane.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import type { SliceBody } from "./sliceBody.ts";
import type { SeriesLayout } from "./shinkansen.ts";
import { edgeAt } from "./seriesCab.ts";
import { extrude } from "./dieselParts.ts";
import { singleArm } from "./czElectricKit.ts";
import { block, side } from "./vehicleParts.ts";
import { strokeText } from "./strokeFont.ts";
import { BODY, HEM, JOIN, NOSE_BOGIE, roofOf } from "./deIce4Shape.ts";
import { ARCH, BAND, fairing, rounded, STRIPE } from "./deIce4Nose.ts";

type At = (d: number) => number;

/** An intermediate car's body starts this far behind its coupling plane. */
const GAP = 0.25;
export const END_LENGTH = 29.106, MID_LENGTH = 28.75;
const D = (d: number): number => Math.round((d - JOIN) * 1e4) / 1e4;
const G = (d: number): number => Math.round((d - GAP) * 1e4) / 1e4;

// ---------------------------------------------------------------------------
// the roof's height along the cars

/** The end car's roof behind the join: low from the cab back, rising over its rear third. */
export const END_CROWN: Pt[] = [[0, BODY.FRONT_C], [D(17.2), BODY.FRONT_C], [D(17.7), 3.925], [D(18.4), 4.05], [D(18.9), BODY.C]];
/** The lowered roof carrying the pantograph and its switchgear (body d), its floor. */
export const WELL = { d: [G(18.95), G(26.15)] as Pt, ramp: 0.28, floor: 3.74 } as const;
const wellAt = (d: number): number => edgeAt([[WELL.d[0], BODY.C], [WELL.d[0] + WELL.ramp, WELL.floor], [WELL.d[1] - WELL.ramp, WELL.floor], [WELL.d[1], BODY.C]], d);
/** The kit's body with the unit's own roof section: under the end car's rising crown, over the pantograph's well. */
export function reshape(b: SliceBody, end: boolean, well: boolean): SliceBody {
  if (end || !well) return { ...b, arcProfile: (d) => roofOf(b.C(d)) };
  return { ...b, C: wellAt, arcProfile: (d) => roofOf(wellAt(d)), stations: [...new Set([...b.stations, WELL.d[0], WELL.d[0] + WELL.ramp, WELL.d[1] - WELL.ramp, WELL.d[1]])].sort((p, q) => p - q) };
}

// ---------------------------------------------------------------------------
// paint on the side

/** The side by height under a crown C: the skirt from its edge up, the body over it, the roof. */
const sideOf = (C: number): Pt[] => [...[...HEM].reverse().map((p): Pt => [p[0], p[1]]), [BODY.A, BODY.W * BODY.wa], [BODY.Y, BODY.W], [BODY.S, BODY.W * BODY.lean], ...roofOf(C).slice(0, 5).map((p): Pt => [p[1], p[0]])];
const SIDE: readonly Pt[] = sideOf(BODY.C);
/** The outward normal [y, z] of facet i, and at fold i the offset that keeps paint on both its facets joined. */
const facing = (t: readonly Pt[], i: number): Pt => { const a = t[i]!, b = t[i + 1]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(a[1] - b[1]) / l, (b[0] - a[0]) / l]; };
const foldAt = (t: readonly Pt[], i: number): Pt => {
  const a = facing(t, Math.max(0, i - 1)), b = facing(t, Math.min(t.length - 2, i)), k = 1 + a[0] * b[0] + a[1] * b[1];
  return [(a[0] + b[0]) / k, (a[1] + b[1]) / k];
};
/** A convex polygon [d, y] painted on side s, `proud` off it, cut where the side folds; `C` the crown over it. */
function paint(m: MeshBuilder, X: At, s: number, mat: string, poly: readonly Pt[], proud = 0.004, C: number = BODY.C): void {
  const t = C === BODY.C ? SIDE : sideOf(C);
  for (let i = 0; i + 1 < t.length; i++) {
    const [y0, z0] = t[i]!, [y1, z1] = t[i + 1]!;
    let p: Pt[] = [...poly];
    for (const [lim, up] of [[y0, 1], [y1, -1]] as const) {
      const q: Pt[] = [];
      p.forEach((a, k) => {
        const b = p[(k + 1) % p.length]!, f = (a[1] - lim) * up, g = (b[1] - lim) * up;
        if (f >= -1e-9) q.push(a);
        if ((f > 1e-9 && g < -1e-9) || (f < -1e-9 && g > 1e-9)) q.push([a[0] + ((b[0] - a[0]) * f) / (f - g), lim]);
      });
      p = q;
    }
    if (p.length < 3) continue;
    const n = facing(t, i), n0 = foldAt(t, i), n1 = foldAt(t, i + 1);
    const at = (q: Pt): Vec3 => {
      const k = (q[1] - y0) / (y1 - y0);
      return [X(q[0]), q[1] + (n0[0] + (n1[0] - n0[0]) * k) * proud, s * (z0 + (z1 - z0) * k + (n0[1] + (n1[1] - n0[1]) * k) * proud)];
    };
    const pts: Vec3[] = [];
    for (let k = 1; k + 1 < p.length; k++) if (Math.abs((p[k]![0] - p[0]![0]) * (p[k + 1]![1] - p[0]![1]) - (p[k + 1]![0] - p[0]![0]) * (p[k]![1] - p[0]![1])) > 1e-7) pts.push(at(p[0]!), at(p[k]!), at(p[k + 1]!));
    if (pts.length) m.facets(mat, pts, [0, n[0], s * n[1]]);
  }
}
const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
const zAt = (y: number): number => edgeAt(SIDE, y);
/** A flat drawing on side s about d0: a to the reader's right, b the height. */
const page = (X: At, s: number, d0: number, proud = 0.007) => (a: number, b: number): Vec3 => [X(d0 - s * a), b, s * (zAt(b) + proud)];
/** A line of letters about d0, w wide in all, h high from the foot y. */
function letters(m: MeshBuilder, X: At, s: number, mat: string, what: string, d0: number, w: number, y: number, h: number, bold = 0.15, proud = 0.007): void {
  const one = w / (what.length * 1.3 - 0.3), on = page(X, s, d0, proud);
  m.facets(mat, strokeText(what, -w / 2, y, h, one, one * 0.3, false, h * bold).map((p) => on(p[0], p[1])), [0, 0, s]);
}
/** A closed outline as a line w wide drawn inside it. */
function outline(m: MeshBuilder, X: At, s: number, mat: string, ring: readonly Pt[], w: number, proud: number, C: number = BODY.C): void {
  const inner = ring.map((p, i): Pt => { const a = ring[(i + ring.length - 1) % ring.length]!, b = ring[(i + 1) % ring.length]!, x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [p[0] - (y / l) * w, p[1] + (x / l) * w]; });
  ring.forEach((p, i) => { const j = (i + 1) % ring.length; paint(m, X, s, mat, [p, ring[j]!, inner[j]!, inner[i]!], proud, C); });
}

// ---------------------------------------------------------------------------
// layout (body d)

export const WINDOW_W = 1.76;
export const WINDOW_Y: Pt = [2.03, 2.77];
export const DOOR_Y: Pt = [0.95, 3.24];
export const DOOR_W = 1.05;
export const DOOR_GLASS = { y: [1.96, 2.98] as Pt, w: 0.62 } as const;
const span = (c: number, w: number): Pt => [Math.round((c - w / 2) * 1e4) / 1e4, Math.round((c + w / 2) * 1e4) / 1e4];
const row = (first: number, n: number): Pt[] => Array.from({ length: n }, (_, i) => span(first + i * 2.5, WINDOW_W));

/** One kind of car: its doors, its windows, the anthracite band behind them, the class sign (its middle), the DB sign in the stripe. */
export interface CarIce4 {
  kind: "end" | "pantograph" | "powered" | "restaurant";
  doors: readonly Pt[];
  windows: readonly Pt[];
  band: Pt;
  signs: readonly number[];
  emblem: number;
  /** The roof's plates with their two louvres (spans), and the short louvres near the ends. */
  hatches: readonly Pt[];
  louvres: readonly Pt[];
}
export const END_CAR: CarIce4 = {
  kind: "end", doors: [span(D(8.525), DOOR_W), span(D(27.8), DOOR_W)], windows: row(D(11.3), 6), band: [D(9.76), D(25.4)], signs: [D(10.06), D(25.03)], emblem: D(15.08),
  hatches: [[D(21.1), D(25.2)]], louvres: [[D(26.36), D(27.0)]],
};
const MIDDLE: CarIce4 = {
  kind: "powered", doors: [span(G(1.33), DOOR_W), span(G(27.42), DOOR_W)], windows: row(G(3.42), 9), band: [G(2.44), G(25.0)], signs: [G(24.67)], emblem: G(14.75),
  hatches: [[G(11.85), G(15.3)]], louvres: [[G(2.5), G(3.1)], [G(25.7), G(26.3)]],
};
export const PANTOGRAPH_CAR: CarIce4 = { ...MIDDLE, kind: "pantograph", louvres: [[G(2.5), G(3.1)], [G(26.4), G(26.95)]] };
export const POWERED_CAR: CarIce4 = MIDDLE;
/** The restaurant car: no passenger doors, a narrow service door amidships between two blank panels, three windows ahead of it and five behind. */
export const RESTAURANT_CAR: CarIce4 = {
  kind: "restaurant", doors: [], windows: [...row(G(3.7), 3), ...row(G(15.85), 5)], band: [G(2.75), G(26.85)], signs: [], emblem: G(22.3),
  hatches: [[G(12.1), G(17.4)]], louvres: [[G(2.65), G(3.25)], [G(26.4), G(26.95)]],
};
const SERVICE_DOOR: Pt = [G(11.7), G(12.8)];
export const layoutOf = (c: CarIce4): SeriesLayout => ({ doors: c.doors.map((d, i): readonly [number, number, number] => [d[0], d[1], i === 0 ? 1 : -1]), windows: c.windows.map((w): readonly [number, number] => [w[0], w[1]]) });
/** Bogie centres 19.5 m apart (d behind the tip, behind the coupling plane). */
export const END_BOGIES: Pt = [NOSE_BOGIE - JOIN, D(24.48)];
export const MID_BOGIES: Pt = [G(4.625), G(24.125)];

// ---------------------------------------------------------------------------
// skirts

const FOOT = HEM[HEM.length - 1]![0], WHITE_FOOT = HEM[1]![0], TOP = HEM[0]![0];
/** Under an intermediate car a bogie stands free this far each way of its middle, under a white hem. */
const FREE = 2.0;

function skirts(m: MeshBuilder, X: At, car: CarIce4, length: number, bogies: readonly number[]): void {
  const e = Math.sign(X(0) - X(1)), T = 0.03, end = car.kind === "end", rear = bogies[1]!;
  /** A cross wall between two heights. */
  const wall = (d: number, y0: number, y1: number, w: number): void => {
    const ys = [y0, ...HEM.map((p) => p[0]).filter((y) => y > y0 + 1e-6 && y < y1 - 1e-6).sort((a, b) => a - b), y1];
    for (let i = 0; i + 1 < ys.length; i++) { const a = ys[i]!, b = ys[i + 1]!, p = zAt(a), q = zAt(b); m.facets("under", [[X(d), a, p], [X(d), a, -p], [X(d), b, -q], [X(d), a, p], [X(d), b, -q], [X(d), b, q]], [w * e, 0, 0]); }
  };
  const doorAt = (d: number): boolean => car.doors.some(([p, q]) => d > p - 0.35 && d < q + 0.35);
  const floor = (a: number, b: number): void => { const z = zAt(FOOT); m.facets("under", [[X(a), FOOT, z], [X(b), FOOT, z], [X(b), FOOT, -z], [X(a), FOOT, z], [X(b), FOOT, -z], [X(a), FOOT, -z]], [0, -1, 0]); };
  /** The white hem over the grey; at a door the grey goes up to its step. */
  const hem = (a: number, b: number, s: number, mat = "skirtG"): void => {
    const cuts = [a, ...car.doors.flatMap(([p, q]) => [p - 0.35, q + 0.35]).filter((d) => d > a + 1e-6 && d < b - 1e-6), b];
    for (let i = 0; i + 1 < cuts.length; i++) paint(m, X, s, doorAt((cuts[i]! + cuts[i + 1]!) / 2) ? mat : "body", rect(cuts[i]!, cuts[i + 1]!, WHITE_FOOT, TOP), 0);
  };
  const closed = (a: number, b: number, mat = "skirtG"): void => {
    for (const s of [1, -1]) { paint(m, X, s, mat, rect(a, b, FOOT, WHITE_FOOT), 0); hem(a, b, s, mat); }
    floor(a, b);
  };
  /** The inside of a hem left open below, from y up. */
  const lining = (a: number, b: number, y: number, s: number): void => m.facets("under", [[X(a), y, s * (zAt(y) - T)], [X(b), y, s * (zAt(y) - T)], [X(b), TOP, s * (zAt(TOP) - T)], [X(a), y, s * (zAt(y) - T)], [X(b), TOP, s * (zAt(TOP) - T)], [X(a), TOP, s * (zAt(TOP) - T)]], [0, 0, -s]);
  /** The narrow underside between a hem and its lining. */
  const rim = (a: number, b: number, y: number, s: number): void => m.facets("skirtG", [[X(a), y, s * zAt(y)], [X(b), y, s * zAt(y)], [X(b), y, s * (zAt(y) - T)], [X(a), y, s * zAt(y)], [X(b), y, s * (zAt(y) - T)], [X(a), y, s * (zAt(y) - T)]], [0, -1, 0]);
  m.scope("skirts", () => {
    if (end) {
      // whole from the nose back, the rear bogie under an arched edge and its fairing like the leading one's
      const arch = ARCH.map(([q, y]): Pt => [rear + q, y]), a = arch[0]![0], b = arch[arch.length - 1]![0];
      closed(0, a);
      closed(b, length);
      wall(a, FOOT, TOP, -1);
      wall(b, FOOT, TOP, 1);
      for (const s of [1, -1]) {
        hem(a, b, s);
        for (let i = 0; i + 1 < arch.length; i++) {
          const p = arch[i]!, q = arch[i + 1]!;
          paint(m, X, s, "skirtG", [p, q, [q[0], WHITE_FOOT], [p[0], WHITE_FOOT]], 0);
          const at = (d: number, y: number): Vec3 => [X(d), y, s * (zAt(y) - T)];
          m.facets("under", [at(p[0], p[1] + 0.016), at(q[0], q[1] + 0.016), at(q[0], TOP), at(p[0], p[1] + 0.016), at(q[0], TOP), at(p[0], TOP)], [0, 0, -s]);
        }
      }
      fairing(m, X, rear, (_d, y) => zAt(y));
    } else {
      let from = 0;
      for (const c of bogies) {
        const a = c - FREE, b = c + FREE;
        // (the ends between the bogies and the joints are darker)
        closed(from, a, from === 0 ? "skirtEnd" : "skirtG");
        wall(a, FOOT, TOP, -1);
        wall(b, FOOT, TOP, 1);
        for (const s of [1, -1]) { hem(a, b, s); lining(a, b, WHITE_FOOT, s); rim(a, b, WHITE_FOOT, s); }
        from = b;
      }
      closed(from, length, "skirtEnd");
      wall(0, FOOT, TOP, 1);
    }
    wall(length, FOOT, TOP, -1);
  });
}

function skirtMarks(m: MeshBuilder, X: At, s: number, length: number, bogies: readonly number[], car: CarIce4): void {
  const end = car.kind === "end", open = (d: number, r: number): boolean => bogies.some((c) => Math.abs(d - c) < r);
  // the joint over the hem, broken at the doors
  const breaks: Pt[] = [...car.doors.map(([a, b]): Pt => [a - 0.05, b + 0.05]), [length, length]];
  let from = 0;
  for (const [a, b] of breaks) { if (a > from + 0.2) paint(m, X, s, "seam", rect(from + 0.03, a - 0.03, 1.0, 1.011), 0.003); from = b; }
  // the traction and cooling gear's grilles between the bogies
  const grilles: readonly Pt[] = end ? [[D(12.15), D(13.36)], [D(13.64), D(14.8)]] : car.kind === "powered" ? [[G(9.9), G(10.9)], [G(11.2), G(12.1)], [G(12.4), G(13.3)], [G(13.6), G(15.2)], [G(18.4), G(19.6)]] : car.kind === "restaurant" ? [[G(8.75), G(9.95)]] : [[G(11.9), G(12.35)]];
  // the covers' joints
  for (let d = end ? 1.9 : 1.05; d < length - 0.6; d += 1.72) if (!open(d, end ? 1.85 : FREE + 0.05) && ![...car.doors, ...grilles].some(([a, b]) => d > a - 0.1 && d < b + 0.1)) paint(m, X, s, "seamDark", rect(d, d + 0.013, FOOT + 0.01, WHITE_FOOT + 0.08), 0.003);
  for (const [a, b] of grilles) {
    paint(m, X, s, "slot", rect(a, b, 0.52, 0.83), 0.003);
    for (let k = 1; k < 5; k++) paint(m, X, s, "slatDark", rect(a, b, 0.52 + k * 0.062 - 0.008, 0.52 + k * 0.062 + 0.008), 0.006);
  }
  for (let d = 0.6; d < length - 0.4; d += 1.72) if (!open(d, end ? 1.9 : FREE + 0.1)) paint(m, X, s, "bolt", rect(d - 0.014, d + 0.014, 0.76, 0.788), 0.004);
}

// ---------------------------------------------------------------------------
// the sides' fittings

const corner = (cd: number, cy: number, r: number, from: number, n = 4): Pt[] => Array.from({ length: n + 1 }, (_, i): Pt => { const t = (from + i / n) * (Math.PI / 2); return [cd + r * Math.cos(t), cy + r * Math.sin(t)]; });
const doorRing = (a: number, b: number, y0: number, y1: number, r: number): Pt[] => [...corner(b - r, y1 - r, r, 0), ...corner(a + r, y1 - r, r, 1), [a, y0], [b, y0]];

function doors(m: MeshBuilder, X: At, s: number, end: boolean, car: CarIce4): void {
  const [y0, y1] = DOOR_Y;
  car.doors.forEach(([a, b], i) => m.scope("door frame", () => {
    const C = end ? edgeAt(END_CROWN, (a + b) / 2) : BODY.C, k = 0.045, r = 0.15, o = 0.036, out = !end && i === 0 ? -1 : 1;
    // the leaf's broad black rubber, rounded at its top; the body's paint over the kit's square corners outside it
    outline(m, X, s, "rubberN", doorRing(a - k, b + k, y0 - 0.01, y1 + k, r), 0.062, o, C);
    for (const [cd, q] of [[b + k - r, 0], [a - k + r, 1]] as const) {
      const arc = corner(cd, y1 + k - r, r, q), tip: Pt = [q === 0 ? b + k : a - k, y1 + k];
      for (let i = 0; i + 1 < arc.length; i++) paint(m, X, s, "body", [tip, arc[i]!, arc[i + 1]!], o - 0.004, C);
    }
    // the rain gutter over it, the step drawn in under it
    const g = (d0: number, d1: number, y: number): void => { const z = edgeAt(sideOf(C), y); block(m, "seamDark", Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y, y + 0.022, ...side(s, z - 0.02, z + 0.035)); };
    g(a - 0.2, b + 0.2, y1 + 0.1);
    block(m, "stepG", Math.min(X(a + 0.06), X(b - 0.06)), Math.max(X(a + 0.06), X(b - 0.06)), 0.8, 0.85, ...side(s, 1.36, 1.462));
    // the destination display at the foot of the leaf's window, the seats' line under it
    const mid = (a + b) / 2, w = DOOR_GLASS.w / 2;
    paint(m, X, s, "displayG", rect(mid - w + 0.03, mid + w - 0.03, 2.0, 2.2), 0.035, C);
    for (const [y, l] of [[2.15, 0.36], [2.1, 0.3], [2.04, 0.44]] as const) { const p = mid + s * (w - 0.07); paint(m, X, s, "displayLit", rect(Math.min(p, p - s * l), Math.max(p, p - s * l), y, y + 0.018), 0.038, C); }
    paint(m, X, s, "darkText", rect(mid - 0.13, mid + 0.13, 1.885, 1.91), 0.034, C);
    // the opening button and the red handle beside it toward the joint (at the cab's door away from the nose), the lock at the leaf's other edge
    const lock = out > 0 ? a + 0.14 : b - 0.14, post = out > 0 ? b + 0.24 : a - 0.24;
    paint(m, X, s, "handleRed", rect(lock - 0.045, lock + 0.045, 1.57, 1.71), 0.034, C);
    paint(m, X, s, "signPlate", rect(post - 0.045, post + 0.045, 1.62, 1.8), 0.006, C);
    paint(m, X, s, "buttonG", Array.from({ length: 8 }, (_, i): Pt => [post + 0.032 * Math.cos((i * Math.PI) / 4), 1.755 + 0.032 * Math.sin((i * Math.PI) / 4)]), 0.01, C);
    paint(m, X, s, "handleRed", rect(post - 0.04, post + 0.04, 1.26, 1.6), 0.008, C);
  }));
}

/** The small DB sign in a gap of the stripe. */
function emblem(m: MeshBuilder, X: At, s: number, d: number): void {
  const y = (STRIPE[0] + STRIPE[1]) / 2;
  paint(m, X, s, "body", rect(d - 0.27, d + 0.27, STRIPE[0] - 0.004, STRIPE[1] + 0.004), 0.004);
  outline(m, X, s, "logoRed", rounded(d - 0.17, d + 0.17, y - 0.118, y + 0.118, 0.035), 0.024, 0.007);
  letters(m, X, s, "logoRed", "DB", d, 0.22, y - 0.065, 0.13, 0.24);
}

/** The white figures on the dark band: the class, the car and its seats in two short lines. */
function sign(m: MeshBuilder, X: At, s: number, what: string, d: number): void {
  letters(m, X, s, "signWhite", what, d, 0.17, 2.46, 0.27, 0.16, 0.009);
  paint(m, X, s, "signWhite", rect(d - 0.13, d + 0.03, 2.27, 2.34), 0.007);
  paint(m, X, s, "signWhite", rect(d + 0.06, d + 0.12, 2.27, 2.34), 0.007);
  paint(m, X, s, "signWhite", rect(d - 0.12, d + 0.12, 2.13, 2.17), 0.007);
}

/** A line through points [a, b] on a page, w wide. */
function ribbon(m: MeshBuilder, mat: string, on: (a: number, b: number) => Vec3, pts: readonly Pt[], w: number, s: number): void {
  const tris: Vec3[] = [];
  const edge = (i: number, k: number): Vec3 => { const p = pts[Math.max(0, i - 1)]!, q = pts[Math.min(pts.length - 1, i + 1)]!, l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return on(pts[i]![0] - ((q[1] - p[1]) / l) * w * k, pts[i]![1] + ((q[0] - p[0]) / l) * w * k); };
  for (let i = 0; i + 1 < pts.length; i++) tris.push(edge(i, 0.5), edge(i, -0.5), edge(i + 1, -0.5), edge(i, 0.5), edge(i + 1, -0.5), edge(i + 1, 0.5));
  m.facets(mat, tris, [0, 0, s]);
}
const circle = (a: number, b: number, r: number, n = 12): Pt[] => Array.from({ length: n + 1 }, (_, i): Pt => [a + r * Math.cos((i / n) * 2 * Math.PI), b + r * Math.sin((i / n) * 2 * Math.PI)]);
/** The bicycle over the band behind the end car's front door. */
function bicycle(m: MeshBuilder, X: At, s: number, d: number): void {
  const on = page(X, s, d);
  for (const run of [circle(-0.17, 2.99, 0.125), circle(0.17, 2.99, 0.125), [[-0.17, 2.99], [-0.09, 3.13], [0.11, 3.13], [-0.01, 2.99], [-0.17, 2.99]], [[-0.01, 2.99], [-0.1, 3.145], [-0.15, 3.145]], [[0.17, 2.99], [0.1, 3.145], [0.16, 3.145]]] as Pt[][]) ribbon(m, "darkText", on, run, 0.016, s);
}

/** The end car's green stripe after its emblem: the slogan's line, the plug's outline, red from there back. */
function greenEnd(m: MeshBuilder, X: At, s: number, length: number): void {
  const y0 = STRIPE[0], y1 = STRIPE[1], plug = D(19.2);
  paint(m, X, s, "stripe", rect(plug + 0.4, length - 0.045, y0, y1), 0.003);
  paint(m, X, s, "body", rect(plug - 0.24, plug + 0.4, y0 - 0.004, y1 + 0.004), 0.003);
  outline(m, X, s, "green", rounded(plug - 0.24, plug + 0.16, y0 - 0.1, y1 + 0.1, 0.15, 4), 0.07, 0.006);
  for (const y of [y0 + 0.02, y1 - 0.09]) paint(m, X, s, "green", rect(plug + 0.17, plug + 0.33, y, y + 0.07), 0.006);
  const words = page(X, s, D(17.05)), w = 0.052, text = "DEUTSCHLANDS SCHNELLSTER KLIMASCHUETZER";
  m.facets("signWhite", strokeText(text, -(text.length * w * 1.35) / 2, y0 + 0.08, 0.09, w, w * 0.35, false, 0.017).map((p) => words(p[0], p[1])), [0, 0, s]);
}

function sideFittings(m: MeshBuilder, X: At, s: number, length: number, car: CarIce4, green: boolean, bogies: readonly number[]): void {
  const end = car.kind === "end";
  doors(m, X, s, end, car);
  m.scope("window band", () => {
    // between the windows' frames and round them, so that no pane lies on it
    paint(m, X, s, "band", rect(car.band[0], car.band[1], BAND[0], BAND[1]), 0.003);
    if (car.kind === "restaurant") paint(m, X, s, "sideGlass", rect(SERVICE_DOOR[0] + 0.27, SERVICE_DOOR[1] - 0.27, 2.05, 2.75), 0.007);
    if (car.signs.length > 0) for (const d of car.signs) sign(m, X, s, end ? "2" : car.kind === "pantograph" ? "1" : "2", d);
  });
  m.scope("signs", () => {
    emblem(m, X, s, car.emblem);
    if (end) bicycle(m, X, s, D(10.05));
    if (end && green) greenEnd(m, X, s, length);
    if (car.kind === "pantograph") {
      // the first class's yellow bars at the doors
      for (const d of [0.32, length - 0.32]) paint(m, X, s, "yellow", rect(d - 0.055, d + 0.055, 2.78, 3.3), 0.005);
    }
    if (car.kind === "restaurant") {
      outline(m, X, s, "seamDark", [[SERVICE_DOOR[1], 3.22], [SERVICE_DOOR[0], 3.22], [SERVICE_DOOR[0], 1.02], [SERVICE_DOOR[1], 1.02]], 0.02, 0.009);
      const d = G(16.2);
      paint(m, X, s, "body", rect(d - 1.45, d + 1.45, STRIPE[0] - 0.004, STRIPE[1] + 0.004), 0.004);
      letters(m, X, s, "logoRed", "Bordrestaurant", d, 2.6, STRIPE[0] + 0.02, 0.2, 0.17);
    }
    // the car's number low on the side
    letters(m, X, s, "darkText", end ? "812" : car.kind === "powered" ? "412" : "812", (end ? D(16.4) : length / 2), 0.3, 1.13, 0.07, 0.15, 0.005);
  });
  m.scope("skirt marks", () => skirtMarks(m, X, s, length, bogies, car));
}

// ---------------------------------------------------------------------------
// roof and joints

function roof(m: MeshBuilder, X: At, car: CarIce4, length: number): void {
  const C = BODY.C;
  /** The roof's height and half width s side by its own section, `t` from the shoulder (0) in to the crown (1). */
  const line: readonly Pt[] = [[BODY.W * BODY.lean, BODY.S], ...roofOf(C), [0, C]];
  const plate = (mat: string, d0: number, d1: number, z0: number, z1: number, proud: number, slant = 0): void => {
    for (const s of [1, -1]) {
      const zs = [z1, ...line.map((p) => p[0]).filter((z) => z < z1 - 1e-6 && z > z0 + 1e-6), z0], y = (z: number): number => edgeAt([...line].reverse(), z);
      for (let i = 0; i + 1 < zs.length; i++) {
        const a = zs[i]!, b = zs[i + 1]!, ya = y(a), yb = y(b), l = Math.hypot(a - b, yb - ya), n: Pt = [(a - b) / l, (yb - ya) / l], k = (z: number): number => (slant * (z - z0)) / (z1 - z0);
        const P = (d: number, z: number, yy: number): Vec3 => [X(d), yy + n[0] * proud, s * (z + n[1] * proud)];
        const q = [P(d0 + k(a), a, ya), P(d1 - k(a), a, ya), P(d1 - k(b), b, yb), P(d0 + k(b), b, yb)] as const;
        m.facets(mat, [q[0], q[1], q[2], q[0], q[2], q[3]], [0, n[0], s * n[1]]);
      }
    }
  };
  m.scope("roof plates", () => {
    for (const [a, b] of car.hatches) {
      plate("seam", a, b, 0.5, 1.255, 0.003, 0.18);
      plate("roofPlate", a + 0.03, b - 0.03, 0.52, 1.24, 0.006, 0.18);
      const w = b - a;
      plate("slatDark", a + w * 0.14, a + w * 0.46, 1.05, 1.09, 0.01);
      plate("slatDark", a + w * 0.56, a + w * 0.92, 0.93, 1.09, 0.01);
      for (let k = 1; k < 4; k++) { const z = 0.93 + k * 0.04; plate("roofPlate", a + w * 0.56, a + w * 0.92, z - 0.009, z + 0.009, 0.014); }
    }
    for (const [a, b] of car.louvres) {
      plate("slatDark", a, b, 0.78, 1.12, 0.006);
      for (let k = 1; k < 5; k++) { const z = 0.78 + k * 0.068; plate("roofPlate", a, b, z - 0.012, z + 0.012, 0.01); }
    }
  });
  if (car.kind === "pantograph") switchgear(m, X);
  if (car.kind === "end") m.scope("aerials", () => { for (const d of [D(12.4), D(16.3)]) m.rod("roofPlate", [X(d), BODY.FRONT_C - 0.02, 0], [X(d), BODY.FRONT_C + 0.09, 0], 0.07, 8); });
  m.scope("cable covers", () => { for (const d of car.kind === "end" ? [length - 0.7] : [0.7, length - 0.7]) block(m, "roofPlate", Math.min(X(d - 0.4), X(d + 0.4)), Math.max(X(d - 0.4), X(d + 0.4)), C - 0.04, C + 0.035, -0.45, 0.45); });
}

/** The breaker, the arresters and the line in the lowered roof ahead of the pantograph. */
function switchgear(m: MeshBuilder, X: At): void {
  const y = WELL.floor, x = (d: number): number => X(G(d));
  const post = (d: number, z: number, h: number, r = 0.075): void => {
    m.rod("insulator", [x(d), y - 0.02, z], [x(d), y + h, z], r * 0.62, 8);
    for (let k = 0; k < 3; k++) m.rod("insulator", [x(d), y + h * (0.2 + k * 0.27), z], [x(d), y + h * (0.2 + k * 0.27) + 0.035, z], r, 8);
  };
  m.scope("switchgear", () => {
    post(19.55, 0.25, 0.4, 0.1);
    post(20.2, 0.25, 0.4, 0.1);
    m.rod("pantograph", [x(19.45), y + 0.44, 0.25], [x(20.3), y + 0.44, 0.25], 0.055, 8);
    post(20.8, -0.3, 0.3);
    post(21.25, 0.25, 0.3);
    post(21.75, 0.25, 0.42);
    block(m, "roofPlate", x(20.7), x(19.35), y - 0.03, y + 0.12, -0.75, -0.1);
    m.rod("pantograph", [x(20.25), y + 0.43, 0.25], [x(20.8), y + 0.32, -0.3], 0.02, 5);
    m.rod("pantograph", [x(20.25), y + 0.43, 0.25], [x(21.75), y + 0.44, 0.25], 0.022, 5);
    m.rod("pantograph", [x(21.75), y + 0.44, 0.25], [x(PANTOGRAPH_D + GAP - 0.55), y + 0.26, 0.3], 0.022, 5);
  });
}
/** The pantograph's middle on its car (body d), and its drawing on the lowered roof. */
export const PANTOGRAPH_D = G(24.0);
export function drawPantographIce4(m: MeshBuilder, x: number, _roofY: number, raised: boolean): void {
  singleArm(m, { xc: x, roofY: WELL.floor, baseY: WELL.floor + 0.26, h: 1, raised, lower: 1.75, upper: 1.95 });
}

/** The car's half of the joints at its inner ends: the coupler's dark gap, the bellows' frame, the cable's loop. */
function joints(m: MeshBuilder, X: At, end: boolean, length: number): void {
  m.scope("joints", () => {
    for (const [d, w] of [[0, -1], [length, 1]] as Pt[]) {
      if (end && w < 0) continue;
      block(m, "under", Math.min(X(d - w * 0.004), X(d + w * 0.2)), Math.max(X(d - w * 0.004), X(d + w * 0.2)), 0.45, 0.85, -0.9, 0.9);
      for (const s of [1, -1]) paint(m, X, s, "rubberN", rect(Math.min(d - w * 0.004, d - w * 0.04), Math.max(d - w * 0.004, d - w * 0.04), 0.96, 3.14), 0.003);
    }
  });
}

/** Everything a body carries besides the kit's own. */
export function carFittings(m: MeshBuilder, X: At, length: number, trucks: readonly number[], car: CarIce4, green: boolean): void {
  skirts(m, X, car, length, trucks);
  for (const s of [1, -1]) m.scope(s > 0 ? "right fittings" : "left fittings", () => sideFittings(m, X, s, length, car, green, trucks));
  joints(m, X, car.kind === "end", length);
  m.scope("roof", () => roof(m, X, car, length));
}
/** The bellows closing the whole section [z, y]. */
export const BELLOWS: ReadonlyArray<readonly [number, number]> = [[-1.3, 0.5], [1.3, 0.5], [1.34, 1.35], [1.28, 3.1], [1.12, 3.5], [0.75, 3.72], [-0.75, 3.72], [-1.12, 3.5], [-1.28, 3.1], [-1.34, 1.35]];

// ---------------------------------------------------------------------------
// the bogies

/** The trailer bogie with its small wheels, the frame inside them; the powered one's larger wheels and longer base. */
export const TRAILER_BOGIE = { half: 1.15, r: 0.4125 } as const;
export const POWER_BOGIE = { half: 1.3, r: 0.46 } as const;

export function drawBogieIce4(m: MeshBuilder, xc: number, powered: boolean): void {
  const N = 20, { half, r } = powered ? POWER_BOGIE : TRAILER_BOGIE, ay = r;
  for (const e of [-1, 1]) {
    const x = xc + e * half;
    m.scope("wheelset", () => {
      m.rod("steel", [x, ay, -0.78], [x, ay, 0.78], 0.085, 8);
      for (const s of [-1, 1]) {
        extrude(m, "tread", "z", ngon(N, r, 0, x, ay), side(s, 0.665, 0.795));
        extrude(m, "wheelDisc", "z", ngon(12, r * 0.78, 0, x, ay), side(s, 0.795, 0.812));
        extrude(m, "steel", "z", ngon(8, r * 0.3, 0, x, ay), side(s, 0.812, 0.85));
      }
    });
    m.scope("axle boxes", () => {
      for (const s of [-1, 1]) {
        if (powered) {
          // the frame outside the wheels: the axle's arm and its stout coil spring
          block(m, "bogieFrame", x - 0.2, x + 0.2, ay - 0.17, ay + 0.17, ...side(s, 0.93, 1.16));
          m.rod("springG", [x - e * 0.02, ay + 0.16, s * 1.04], [x - e * 0.02, 0.86, s * 1.04], 0.13, 10);
          m.rod("damperG", [x + e * 0.25, 0.4, s * 1.18], [x + e * 0.25, 0.84, s * 1.18], 0.045, 6);
        } else block(m, "bogieFrame", x - 0.16, x + 0.16, ay - 0.14, ay + 0.15, ...side(s, 0.44, 0.62));
        // the sand pipe or the wheel's scraper at the outer end
        m.rod("damperG", [x + e * (r + 0.09), 0.16, s * 0.73], [x + e * (r + 0.13), 0.66, s * 0.78], 0.02, 5);
      }
    });
    if (powered) m.scope("motor", () => block(m, "bogieFrame", x - e * 0.85, x - e * 0.3, 0.27, 0.74, -0.48, 0.46));
    else m.scope("brake discs", () => { for (const z of [-0.3, 0, 0.3]) extrude(m, "brakeDisc", "z", ngon(10, 0.31, 0, x, ay), [z - 0.04, z + 0.04]); });
  }
  m.scope("frame", () => {
    const [z0, z1] = powered ? [0.94, 1.1] : [0.45, 0.6], low = powered ? 0.36 : 0.32;
    for (const s of [-1, 1]) {
      const a = half + (powered ? 0.55 : 0.18), ring: Ring = [[xc - a, 0.58], [xc - half * 0.62, 0.55], [xc - half * 0.36, low], [xc + half * 0.36, low], [xc + half * 0.62, 0.55], [xc + a, 0.58], [xc + a, 0.7], [xc - a, 0.7]];
      extrude(m, "bogieFrame", "z", ring, side(s, z0, z1));
      // the air spring on the bolster, the yaw damper along the side
      m.rod("rubberSpring", [xc, 0.69, s * 0.98], [xc, 0.94, s * 0.98], 0.25, 12);
      block(m, "bogieFrame", xc - 0.3, xc + 0.3, 0.42, 0.695, ...side(s, 0.6, 1.17));
      const yd = powered ? 0.6 : 0.5;
      m.rod("yawD", [xc - 0.72, yd, s * 1.24], [xc + 0.06, yd, s * 1.24], 0.05, 8);
      m.rod("steel", [xc + 0.06, yd, s * 1.24], [xc + 0.62, yd, s * 1.24], 0.028, 6);
      block(m, "bogieFrame", xc + 0.56, xc + 0.68, yd - 0.07, 0.72, ...side(s, 1.14, 1.29));
      block(m, "bogieFrame", xc - 0.8, xc - 0.68, yd - 0.07, 0.72, ...side(s, 1.14, 1.29));
    }
    block(m, "bogieFrame", xc - 0.26, xc + 0.26, 0.44, 0.68, -0.6, 0.6);
  });
}
