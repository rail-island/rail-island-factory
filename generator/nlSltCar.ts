// The NS SLT's cars behind the cab (nlSltFace.ts): the cab door, the blue arc along the roof's edge with
// its grilles, the paint and signs, the stepped skirts, the pantograph wells and the bogies, from the
// photographs in assets/ns-slt/SOURCES.md. End cars are measured by d behind the tip, intermediate cars
// from their front joint.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import { singleArm } from "./czElectricKit.ts";
import { extrude } from "./dieselParts.ts";
import { bodyHalf } from "./seriesCab.ts";
import { sideDecal, sidePanel, type SliceBody } from "./sliceBody.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";
import { emblem } from "./nlSngFace.ts";
import { BAND, BOTTOM, CROWN, JOIN, LINE, SHOULDER } from "./nlSltFace.ts";

type At = (d: number) => number;
/** The gap between a car's body and its joint. */
export const GAP = 0.25;
/** An end car's joint behind the tip, and an intermediate car's length. */
export const END_JOINT = 18.89;
export const MIDDLE_LENGTH = 15.59;
const C = MIDDLE_LENGTH / 2;

/** The double doors' middles (1.5 m over the leaves), the windows, the ends of the blue band's fields. */
export const DOOR_W = 1.5;
export const END_DOOR = 10.09;
export const END_WINDOWS: Pt[] = [[4.35, 6.14], [6.7, 8.48], [11.67, 12.87], [13.34, 14.54], [15.02, 16.17], [16.61, 17.82]];
export const MIDDLE_DOORS: readonly number[] = [C - 3.0, C + 3.0];
const MIDDLE_HALF: Pt[] = [[C - 7.22, C - 6.05], [C - 5.63, C - 4.22], [C - 1.74, C - 0.28]];
export const MIDDLE_WINDOWS: Pt[] = [...MIDDLE_HALF, ...[...MIDDLE_HALF].reverse().map(([a, e]): Pt => [MIDDLE_LENGTH - e, MIDDLE_LENGTH - a])];
export const WINDOW_Y = [1.71, 2.76] as const;

const fan = (poly: readonly Pt[]): Pt[] => { const out: Pt[] = []; for (let i = 1; i + 1 < poly.length; i++) out.push(poly[0]!, poly[i]!, poly[i + 1]!); return out; };
const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];

// ---------------------------------------------------------------------------
// the sides

/** Signs centred at d on side s. */
function letters(m: MeshBuilder, b: SliceBody, Xb: At, s: number, mat: string, text: string, d: number, y: number, h: number, w: number, stroke: number): void {
  const gap = h * 0.14, dir = Math.sign(Xb(0) - Xb(1));
  sideDecal(m, b, Xb, s, mat, strokeText(text, -strokeWidth(text, w, gap) / 2, y, h, w, gap, false, stroke).map(([u, v]): Pt => [d - dir * s * u, v]), 0.007);
}
/** The first class's 1: a stem with its flag, no foot. */
function one(m: MeshBuilder, b: SliceBody, Xb: At, s: number, d: number): void {
  const dir = Math.sign(Xb(0) - Xb(1)), stem: Pt[] = [[0, 2.42], [0.075, 2.42], [0.075, 2.77], [0, 2.77]], flag: Pt[] = [[0, 2.77], [-0.085, 2.715], [-0.085, 2.655], [0, 2.69]];
  sideDecal(m, b, Xb, s, "signWhite", [...fan(stem), ...fan(flag)].map(([u, v]): Pt => [d - dir * s * u, v]), 0.007);
}
/** The NS double arrow, 1 m wide. */
function mark(m: MeshBuilder, b: SliceBody, Xb: At, s: number, d: number): void {
  const dir = Math.sign(Xb(0) - Xb(1));
  sideDecal(m, b, Xb, s, "logoBlue", emblem(1.0).map(([u, v]): Pt => [d - dir * s * u, v + 1.27]), 0.006);
}

function cabDoor(m: MeshBuilder, b: SliceBody, Xb: At, s: number): void {
  const panel = (mat: string, d0: number, d1: number, y0: number, y1: number, proud: number, depth: number): void => sidePanel(m, b, Xb, s, mat, d0 - JOIN, d1 - JOIN, y0, y1, proud, depth);
  m.scope("cab door", () => {
    // the leaf's seam: over the band's head and down into the white
    for (const [d0, d1, y0, y1] of [[2.3, 2.314, 1.36, 3.33], [2.9, 2.914, 1.36, 3.33], [2.314, 2.9, 3.316, 3.33], [2.314, 2.9, 1.36, 1.374]] as const) panel("seamGrey", d0, d1, y0, y1, 0.006, 0.01);
    // two long rails in dark slots, the two handle wells, the sill's dark line
    for (const d of [2.16, 3.06]) {
      panel("black", d - 0.035, d + 0.035, 1.4, 2.9, 0.008, 0.02);
      m.rod("handrail", [Xb(d - JOIN), 1.44, s * (b.w(0) * 0.99 + 0.012)], [Xb(d - JOIN), 2.86, s * (b.w(0) * 0.972 + 0.012)], 0.02, 6);
    }
    for (const [y0, y1] of [[2.22, 2.47], [1.6, 1.78]] as const) { panel("black", 2.4, 2.56, y0, y1, 0.009, 0.02); panel("handrail", 2.38, 2.58, y1 - 0.075, y1 - 0.04, 0.02, 0.01); }
    panel("black", 2.12, 3.32, 1.292, 1.312, 0.009, 0.02);
    // the socket under the door
    panel("black", 2.47, 2.88, 1.0, 1.15, 0.009, 0.02);
    panel("recess", 2.51, 2.8, 1.02, 1.13, 0.012, 0.01);
  });
  m.scope("cab seam", () => {
    panel("seamGrey", JOIN + 0.002, JOIN + 0.016, LINE.foot + 0.005, 1.292, 0.008, 0.01);
    panel("seamGrey", 3.32, 3.336, 1.292, SHOULDER - 0.05, 0.008, 0.01);
  });
}

/** The paint and the signs of one side; `first` an intermediate car with first class between its doors. */
export function sidePaint(m: MeshBuilder, b: SliceBody, X: At, end: boolean, s: number, first = false): void {
  const from = end ? JOIN : GAP, L = (d: number): number => d - from;
  const doors = end ? [END_DOOR] : MIDDLE_DOORS, h = DOOR_W / 2;
  m.scope("door posts", () => {
    // white between the blue fields and the yellow doors
    for (const d of doors) {
      const wide = end ? [0.36, 0.55] : d < C ? [0.32, 0.4] : [0.4, 0.32];
      sideDecal(m, b, X, s, "white", [...fan(rect(L(d - h - wide[0]!), L(d - h), BAND.foot - 0.004, BAND.top + 0.004)), ...fan(rect(L(d + h), L(d + h + wide[1]!), BAND.foot - 0.004, BAND.top + 0.004))], 0.003);
    }
  });
  m.scope("figures", () => {
    if (end) { one(m, b, X, s, L(6.42)); letters(m, b, X, s, "signWhite", "2", L(13.1), 2.42, 0.35, 0.2, 0.055); sideDecal(m, b, X, s, "signWhite", fan(rect(L(4.31), L(8.48), 2.83, 2.892)), 0.007); }
    else for (const d of [C - 5.84, C, C + 5.84]) if (first && d === C) { one(m, b, X, s, L(C)); sideDecal(m, b, X, s, "signWhite", fan(rect(L(C - 1.74), L(C + 1.74), 2.83, 2.892)), 0.007); }
    else letters(m, b, X, s, "signWhite", "2", L(d), 2.42, 0.35, 0.2, 0.055);
  });
  m.scope("emblem", () => mark(m, b, X, s, L(end ? 6.45 : C)));
  m.scope("gutter", () => sidePanel(m, b, X, s, "seamGrey", end ? 3.34 - JOIN : 0.02, b.length - 0.02, SHOULDER - 0.03, SHOULDER - 0.012, 0.006, 0.01));
  if (end) cabDoor(m, b, X, s);
}

// ---------------------------------------------------------------------------
// the roof

/**
 * Paint on the roof's side between two heights on the shell's own flat facets, from d0 to d1 (each by
 * height): the shell's arc is cut at its corners, so nothing sinks in or stands off.
 */
function roofField(m: MeshBuilder, b: SliceBody, X: At, s: number, mat: string, d0: At, d1: At, y0: number, y1: number, proud: number, cuts: readonly number[] = []): void {
  const half = bodyHalf(b, 5), up = half.filter((p) => p[0] > SHOULDER - 1e-6);
  const zAt = (y: number): number => { for (let i = 1; i < up.length; i++) { const [p, q] = [up[i - 1]!, up[i]!]; if (y <= q[0] + 1e-9) return p[1] + ((q[1] - p[1]) * (y - p[0])) / Math.max(1e-9, q[0] - p[0]); } return 0; };
  const ys = [...new Set([y0, y1, ...cuts.filter((y) => y > y0 && y < y1), ...up.map((p) => p[0]).filter((y) => y > y0 + 1e-6 && y < y1 - 1e-6)])].sort((p, q) => p - q);
  for (let i = 0; i + 1 < ys.length; i++) {
    const [ya, yb] = [ys[i]!, ys[i + 1]!], [za, zb] = [zAt(ya), zAt(yb)], l = Math.hypot(yb - ya, za - zb);
    const n: Vec3 = [0, (za - zb) / l, (s * (yb - ya)) / l];
    // neighbouring strips meet: each edge stands off along the curve's own normal there
    const P = (d: number, y: number, z: number): Vec3 => {
      const [zu, zd] = [zAt(Math.min(CROWN, y + 0.004)), zAt(y - 0.004)], q = Math.hypot(0.008, zd - zu);
      return [X(d), y + ((zd - zu) / q) * proud, s * (z + (0.008 / q) * proud)];
    };
    const [a, e, f, g] = [P(d0(ya), ya, za), P(d1(ya), ya, za), P(d1(yb), yb, zb), P(d0(yb), yb, zb)];
    m.facets(mat, Math.abs(d1(yb) - d0(yb)) < 1e-6 ? [a, e, f] : [a, e, f, a, f, g], n);
  }
}

/** The blue arc's rear end by height: it narrows along the roof's edge to a point 8.4 m behind the tip. */
const ARC_END: Pt[] = [[SHOULDER, 8.4], [3.909, 7.3], [4.028, 6.5], [4.099, 5.3], [4.154, 4.5], [4.17, JOIN]];
const lerp = (t: readonly Pt[], y: number): number => { for (let i = 1; i < t.length; i++) if (y <= t[i]![0]) { const [p, q] = [t[i - 1]!, t[i]!]; return p[1] + ((q[1] - p[1]) * (y - p[0])) / (q[0] - p[0]); } return t[t.length - 1]![1]; };

/** The dark wells at an intermediate car's ends (nlSlt.ts `reshape`): their span from the joint and their floor. */
export const WELL = { d: [0.5, 2.6] as const, floor: 3.84 };
/** The shell of the pantograph car: its crown lowered over the wells at both ends. */
export function wells(b: SliceBody): SliceBody {
  const [a, e] = [WELL.d[0] - GAP, WELL.d[1] - GAP], L = b.length, r = 0.02;
  const spans: Pt[] = [[a, e], [L - e, L - a]];
  const crown = (d: number): number => {
    for (const [p, q] of spans) if (d > p && d < q) { const k = Math.min(1, (d - p) / r, (q - d) / r); return b.C(d) + (WELL.floor - b.C(d)) * k; }
    return b.C(d);
  };
  const stations = [...new Set([...b.stations.filter((d) => !spans.some(([p, q]) => d > p - 0.05 && d < q + 0.05)), ...spans.flatMap(([p, q]) => [p, p + r, q - r, q])])].sort((p, q) => p - q);
  return { ...b, C: crown, stations };
}

export function roof(m: MeshBuilder, b: SliceBody, X: At, end: boolean): void {
  const L = b.length;
  m.scope("blue arc", () => {
    if (end) for (const s of [1, -1]) roofField(m, b, X, s, "blue", () => -0.06, (y) => lerp(ARC_END, y) - JOIN, SHOULDER, 4.17, 0.004, ARC_END.map((p) => p[0]));
  });
  m.scope("roof grilles", () => {
    if (!end) return;
    for (const s of [1, -1]) {
      // four long slats behind the cap
      for (let i = 0; i < 4; i++) { const y = 4.067 + i * 0.024; roofField(m, b, X, s, "grille", () => 3.22 - JOIN, () => 3.92 - JOIN, y, y + 0.013, 0.009); }
      // four columns of three slots over the roof's edge, a single row above
      for (let k = 0; k < 4; k++) {
        const d = 4.72 + k * 0.58 - JOIN;
        for (const y of [3.798, 3.849, 3.901]) roofField(m, b, X, s, "grille", (q) => d + (q - 3.798) * 0.63, (q) => d + 0.42 + (q - 3.798) * 0.63, y, y + 0.029, 0.009);
        roofField(m, b, X, s, "grille", () => d + 0.18, () => d + 0.56, 4.008, 4.028, 0.009);
      }
    }
  });
  m.scope("roof seams", () => {
    // the panels' joints across the roof
    for (const s of [1, -1]) for (const d of end ? [3.1 - JOIN, 4.02 - JOIN, 9.0 - JOIN, 13.6 - JOIN] : [4.4, L / 2, L - 4.4]) roofField(m, b, X, s, "seamGrey", () => d, () => d + 0.016, SHOULDER, 4.186, 0.012);
  });
  if (!end && b.C((WELL.d[0] + WELL.d[1]) / 2 - GAP) < 4) m.scope("pantograph wells", () => {
    for (const [p, q] of [[WELL.d[0] - GAP, WELL.d[1] - GAP], [L - WELL.d[1] + GAP, L - WELL.d[0] + GAP]] as const) {
      const [x0, x1] = [Math.min(X(p), X(q)) + 0.03, Math.max(X(p), X(q)) - 0.03];
      block(m, "wellDark", x0, x1, SHOULDER + 0.02, WELL.floor + 0.012, -1.345, 1.345);
      // the walls to the roof beyond, black
      for (const [x, k] of [[x0, 1], [x1, -1]] as const) {
        const ring = bodyHalf(b, 5).filter((v) => v[0] > WELL.floor + 0.02), poly: Pt[] = [...ring.map(([y, z]): Pt => [z - 0.012, y - 0.008]), ...[...ring].reverse().slice(1).map(([y, z]): Pt => [-(z - 0.012), y - 0.008])];
        const tris: Vec3[] = [];
        for (let i = 1; i + 1 < poly.length; i++) for (const t of [poly[0]!, poly[i]!, poly[i + 1]!]) tris.push([x, t[1], t[0]]);
        m.facets("wellDark", tris, [k, 0, 0]);
      }
      for (const z of [0.95, -0.95]) block(m, "equipDark", x0 + 0.15, x1 - 0.15, WELL.floor - 0.02, WELL.floor + 0.14, z - 0.12, z + 0.12);
    }
  });
}

/** The pantograph car's pair over its wells: the front one raised, the rear one folded, the knees toward the car's middle. */
export function pantographs(m: MeshBuilder, x: number, raised: boolean): void {
  const roofY = WELL.floor + 0.01, baseY = roofY + 0.3;
  m.scope("front pantograph", () => singleArm(m, { xc: x, roofY, baseY, h: 1, raised }));
  m.scope("rear pantograph", () => singleArm(m, { xc: x - (MIDDLE_LENGTH - 2 * PANTOGRAPH_D), roofY, baseY, h: -1, raised: false }));
}
/** The front pantograph's base behind the car's joint. */
export const PANTOGRAPH_D = 1.55;

// ---------------------------------------------------------------------------
// under the floor

/** The grey skirt under the yellow line, stepped between the bogies (outline [d, y]), and the equipment behind it. */
const END_SKIRT: Pt[] = [[5.85, 0.765], [5.85, 0.62], [7.95, 0.62], [8.15, 0.5], [11.7, 0.5], [11.95, 0.61], [16.75, 0.61], [16.95, 0.765]];
const MIDDLE_SKIRT: Pt[] = [[1.75, 0.765], [1.75, 0.68], [2.1, 0.68], [2.3, 0.54], [6.55, 0.54], [6.75, 0.66], [MIDDLE_LENGTH - 6.75, 0.66], [MIDDLE_LENGTH - 6.55, 0.54], [MIDDLE_LENGTH - 2.3, 0.54], [MIDDLE_LENGTH - 2.1, 0.68], [MIDDLE_LENGTH - 1.75, 0.68], [MIDDLE_LENGTH - 1.75, 0.765]];

export function underfloor(m: MeshBuilder, X: At, end: boolean): void {
  const from = end ? JOIN : GAP, Xt: At = (d) => X(d - from);
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, hw: number): void => block(m, mat, Math.min(Xt(d0), Xt(d1)), Math.max(Xt(d0), Xt(d1)), y0, y1, -hw, hw);
  m.scope("skirts", () => {
    const pts = (end ? END_SKIRT : MIDDLE_SKIRT).map(([d, y]): [number, number] => [Xt(d), y]);
    // counter-clockwise in (x, y) whichever way d runs
    const area = pts.reduce((q, p, i) => { const n = pts[(i + 1) % pts.length]!; return q + p[0] * n[1] - n[0] * p[1]; }, 0);
    const ring: Array<[number, number]> = area > 0 ? pts : pts.map((_, i): [number, number] => pts[pts.length - 1 - i]!);
    for (const s of [1, -1]) extrude(m, "skirtG", "z", ring, side(s, 1.3, 1.392));
  });
  m.scope("equipment", () => {
    const boxes: ReadonlyArray<readonly [number, number, number]> = end ? [[6.05, 7.7, 0.36], [8.3, 9.9, 0.28], [10.15, 11.5, 0.31], [12.1, 14.2, 0.27], [14.45, 16.6, 0.33]] : [[2.2, 4.0, 0.33], [4.25, 6.4, 0.27], [6.9, 8.6, 0.36], [8.95, 11.1, 0.27], [11.35, 13.3, 0.32]];
    for (const [d0, d1, y] of boxes) cube("under", d0, d1, y, 0.76, 1.24);
  });
}

// ---------------------------------------------------------------------------
// the bogies: 2.3 m between the axles, 850 mm wheels

export const WHEELBASE = 2.3;
export const WHEEL_R = 0.425;
const HALF = WHEELBASE / 2;
const AY = WHEEL_R; // the sixteen-sided wheels stand on a flat edge at the rail head
const TOP = 0.7;

function wheelset(m: MeshBuilder, x: number, discs: boolean): void {
  m.scope("wheelset", () => {
    const axle = ngon(8, 0.08, 0, x, AY);
    m.sweep("steel", "z", axle, -0.92, axle, 0.92);
    for (const s of [-1, 1]) {
      extrude(m, "steel", "z", ngon(16, WHEEL_R / Math.cos(Math.PI / 16), Math.PI / 16, x, AY), side(s, 0.665, 0.8));
      extrude(m, "wheel", "z", ngon(12, WHEEL_R * 0.8, 0, x, AY), side(s, 0.8, 0.818));
      if (discs) extrude(m, "spring", "z", ngon(12, 0.29, 0, x, AY), side(s, 0.3, 0.4));
    }
  });
}
/** The frame's side beam from its middle to its end: over the axle box, dropped between the axles. */
const BEAM: ReadonlyArray<readonly [number, number]> = [[0, 0.54], [0.36, 0.54], [0.62, TOP], [HALF + 0.36, TOP], [HALF + 0.36, TOP - 0.13], [HALF - 0.22, TOP - 0.16], [0.5, 0.26], [0, 0.26]];
function beam(m: MeshBuilder, xc: number, s: number, k: number, from = 0): void {
  const p = BEAM.map((q): [number, number] => [xc + k * Math.max(from, q[0]), q[1]]);
  extrude(m, "bogie", "z", k < 0 ? p : p.map((_, i): [number, number] => p[p.length - 1 - i]!), side(s, 0.9, 1.12));
}
/** One axle's side gear: the box in its arm toward `k`, the coil, the damper, the calliper, the sand pipe with its bright foot. */
function halfGear(m: MeshBuilder, x: number, s: number, k: number): void {
  m.scope("axle box", () => {
    extrude(m, "bogieLight", "z", ngon(8, 0.18, 0, x, AY), side(s, 0.862, 1.13));
    extrude(m, "bogie", "z", ngon(8, 0.115, 0, x, AY), side(s, 1.13, 1.19));
    const arm: Array<[number, number]> = [[x + k * 0.1, AY - 0.12], [x + k * 0.1, AY + 0.09], [x + k * 0.62, 0.47], [x + k * 0.62, 0.33]];
    extrude(m, "bogieLight", "z", k < 0 ? arm : arm.map((_, i): [number, number] => arm[3 - i]!), side(s, 0.93, 1.09));
    m.prism("spring", ngon(8, 0.13, 0, x, s * 1.01), AY + 0.14, TOP - 0.05, false);
    const xd = x - k * 0.27;
    m.rod("damper", [xd, 0.3, s * 1.17], [xd, 0.68, s * 1.17], 0.042, 6);
    block(m, "bogieLight", Math.min(x, xd - k * 0.05), Math.max(x, xd - k * 0.05), 0.26, 0.34, ...side(s, 1.0, 1.22));
  });
  block(m, "equipDark", x + k * 0.55 - 0.07, x + k * 0.55 + 0.07, 0.28, 0.58, ...side(s, 0.5, 0.89));
  m.rod("cable", [x - k * 0.1, TOP - 0.03, s * 1.14], [x - k * 0.2, 0.5, s * 1.2], 0.016, 5, false);
  m.rod("cable", [x - k * 0.2, 0.5, s * 1.2], [x - k * 0.06, 0.4, s * 1.2], 0.016, 5, false);
  block(m, "bogie", x - k * 0.42 - 0.04, x - k * 0.42 + 0.04, 0.16, TOP - 0.06, ...side(s, 0.7, 0.92));
}
function airSpring(m: MeshBuilder, x: number, s: number): void {
  m.scope("air spring", () => {
    const at = (q: number): Ring => ngon(12, q, 0, x, s * 0.98);
    m.loft("rubber", at(0.22), 0.53, at(0.27), 0.6, false);
    m.loft("rubber", at(0.27), 0.6, at(0.23), 0.67, false);
    m.prism("spring", at(0.26), 0.67, BOTTOM + 0.02);
  });
}

function bogie(m: MeshBuilder, xc: number, motors: boolean): void {
  for (const k of [-1, 1]) wheelset(m, xc + k * HALF, !motors);
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      for (const k of [-1, 1]) { beam(m, xc, s, k); halfGear(m, xc + k * HALF, s, -k); }
      // the magnetic rail brake between the wheels on its hangers
      block(m, "equipDark", xc - 0.5, xc + 0.5, 0.07, 0.18, ...side(s, 0.68, 0.8));
      for (const x of [-0.4, 0.34]) block(m, "bogie", xc + x, xc + x + 0.06, 0.18, 0.29, ...side(s, 0.7, 0.93));
      // the thick yaw damper leaning over the frame (2463, 2632)
      m.rod("damper", [xc - 0.66, 0.4, s * 1.23], [xc + 0.12, 0.56, s * 1.23], 0.06, 8);
      m.rod("steel", [xc + 0.12, 0.56, s * 1.23], [xc + 0.52, 0.64, s * 1.23], 0.032, 8);
      block(m, "bogieLight", xc - 0.74, xc - 0.62, 0.32, 0.5, ...side(s, 1.1, 1.28));
      block(m, "bogieLight", xc + 0.46, xc + 0.58, 0.56, BOTTOM + 0.015, ...side(s, 1.1, 1.28));
      for (const x of motors ? [-0.05] : [-0.4, 0.4]) airSpring(m, xc + x, s);
    }
    // the bolster and the motors fill the frame: no daylight under the floor
    block(m, "equipDark", xc - 0.7, xc + 0.7, 0.42, BOTTOM + 0.01, -0.62, 0.62);
    for (const x of [-0.28, 0.28]) block(m, "bogie", xc + x - 0.12, xc + x + 0.12, 0.29, 0.52, -0.905, 0.905);
    for (const k of [-1, 1]) block(m, "bogie", xc + k * (HALF + 0.3) - 0.05, xc + k * (HALF + 0.3) + 0.05, TOP - 0.12, TOP - 0.02, -0.905, 0.905);
  });
  if (motors) m.scope("motors", () => { for (const k of [-1, 1]) { const c = ngon(10, 0.22, 0, xc + k * (HALF - 0.4), 0.47); m.sweep("equipDark", "z", c, -0.5, c, 0.5); } });
}
/** The end car's motor bogie behind the cab. */
export function motorBogie(m: MeshBuilder, xc: number): void { bogie(m, xc, true); }
/** The Jacobs bogie under a joint, two air springs a side. */
export function jointBogie(m: MeshBuilder, xc: number): void { bogie(m, xc, false); }
/** A lone car's half of the joint's bogie: one axle at x, `k` the direction to the joint, the frame ending under the car's own end. */
export function loneAxle(m: MeshBuilder, x: number, k: number): void {
  const xc = x + k * HALF, end = GAP + 0.02;
  wheelset(m, x, true);
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      beam(m, xc, s, -k, end);
      halfGear(m, x, s, k);
      airSpring(m, xc - k * (end + 0.27), s);
      block(m, "equipDark", Math.min(xc - k * end, xc - k * 0.55), Math.max(xc - k * end, xc - k * 0.55), 0.07, 0.18, ...side(s, 0.68, 0.8));
      block(m, "bogie", xc - k * 0.42 - 0.03, xc - k * 0.42 + 0.03, 0.18, 0.29, ...side(s, 0.7, 0.93));
    }
    block(m, "equipDark", Math.min(xc - k * (end + 0.01), xc - k * 0.7), Math.max(xc - k * (end + 0.01), xc - k * 0.7), 0.42, BOTTOM + 0.01, -0.62, 0.62);
    block(m, "bogie", Math.min(xc - k * (end + 0.02), xc - k * 0.5), Math.max(xc - k * (end + 0.02), xc - k * 0.5), 0.29, 0.52, -0.905, 0.905);
    block(m, "bogie", x - k * 0.3 - 0.05, x - k * 0.3 + 0.05, TOP - 0.12, TOP - 0.02, -0.905, 0.905);
  });
}
