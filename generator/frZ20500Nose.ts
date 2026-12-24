// The cab of the SNCF Z 20500: a flat, slightly leaning front between two chamfers a side, a bevelled
// top edge and cut lower corners, all of them plane. Measured on photographs through cameras fitted to
// eight of them together (assets/sncf-z20500/SOURCES.md: 20668 head-on at Juvisy, 20760, 20652, 20834
// and 20559 from the front quarter, a leading car side-on at Cesson and at Corbeil), about 1 cm across
// the face:
//
// - the face leans back 0.195 m a metre from its foot (y 1.52, the nose's tip) to 3.72, 1.145 m to a
//   side; the inner chamfer, with its sunken upright handrail, runs out to 1.285, the outer one to the
//   side at 1.41; the bevel over it reaches the flat roof (3.98) 0.91 m behind the tip;
// - from the top: the destination box (3.30 - 3.72) in thick black rubber, three silver handrails
//   between the wipers' mounts (3.26), two square panes in rubber (2.155 - 3.18), the band with the
//   numbers (1.92 - 2.15), the lamp housings (1.53 - 1.92) with a large headlight outside and a small
//   tail lamp inside, the plate between them over its step;
// - under the lip the dark recess with the steps, the wide rubber side buffers (0.65 x 0.36 m) and the
//   coupler with its box and two hoses a side.
//
// d behind the tip, heights over the rail, u across the face toward the viewer's right.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { block } from "./vehicleParts.ts";
import { word, type Poly } from "./frRegiolisNose.ts";
import { disc, quad, turnedLeft } from "./frRegio2nNose.ts";

type At = (d: number) => number;

/** The body behind the cab: half width, the crease under the leaning shoulder, the roof's edge [half width, y], the flat roof over the cab. */
export const BODY = { W: 1.41, S: 3.543, edge: [1.297, 3.81] as Pt, low: 3.975, C: 4.32 } as const;
/** The body starts here; the coupling plane lies ahead of the tip. */
export const JOIN = 0.92;
export const REACH = 0.3;

/** The face's plane: its lean, foot and head, half width. */
const LEAN = 0.1955;
const FOOT = 1.522;
const HEAD = 3.722;
const HW = 1.145;
const faceD = (y: number): number => (y - FOOT) * LEAN;
const NL = Math.hypot(1, LEAN);

/** The corners, [d, y, z] on the +Z half: along the face's edge, the chamfers' crease, the side's crease; the lip and the hem. */
const F1: Vec3 = [faceD(HEAD), HEAD, HW], F2: Vec3 = [0.55, 3.648, 1.29], F3: Vec3 = [0.828, 3.543, 1.414];
const B1: Vec3 = [0, FOOT, HW], B2: Vec3 = [0.145, 1.52, 1.28], B3: Vec3 = [0.381, 1.225, 1.414];
const R1: Vec3 = [0.907, 3.979, 1.128], R2: Vec3 = [0.892, 3.812, 1.3005];
const LIP: Vec3 = [0.056, 1.424, 1.126], RED: Vec3 = [0.212, 1.123, 1.126], HEM: Vec3 = [0.279, 0.994, 1.126], HEM3: Vec3 = [0.427, 1.0, 1.414];
/** The side's front edge, [d, y] from the hem up to the roof's edge: where the side's paint starts. */
export const SIDE_EDGE: Pt[] = [[HEM3[0], HEM3[1]], [B3[0], B3[1]], [F3[0], F3[1]], [R2[0], R2[1]]];

/** What a scheme writes and paints on the face. */
export interface FacePaint {
  /** The unit's number and the set's: the unit's on the band beside the set's, or on the plate alone. */
  unit: string;
  set: string;
  transilien: boolean;
}
export type LayFn = (mat: string, polys: readonly Poly[], proud: number) => void;

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (u: Vec3, v: Vec3): Vec3 => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];

/** A plane outline in [d, y, z] on side s, facing away from the cab's middle. */
function plane(m: MeshBuilder, X: At, e: number, s: number, mat: string, p: readonly Vec3[]): void {
  const c = p.reduce((a: Vec3, q): Vec3 => [a[0] + q[0] / p.length, a[1] + q[1] / p.length, a[2] + q[2] / p.length], [0, 0, 0]);
  let n = cross(sub(p[1]!, p[0]!), sub(p[2]!, p[0]!));
  if (n[0] * (c[0] - 2) + n[1] * (c[1] - 2.4) + n[2] * c[2] < 0) n = [-n[0], -n[1], -n[2]];
  const pts: Vec3[] = [];
  for (let i = 1; i + 1 < p.length; i++) for (const q of [p[0]!, p[i]!, p[i + 1]!]) pts.push([X(q[0]), q[1], s * q[2]]);
  m.facets(mat, pts, [-e * n[0], n[1], s * n[2]]);
}

/** SNCF's rounded plate about (u, y), w wide: magenta running into red, its letters slanted; `flip` its round shoulder on the left. */
export function sncfLogo(lay: LayFn, u: number, y: number, w: number, h: number, proud: number, flip = false): void {
  const k = flip ? -1 : 1, at = (p: Pt): Pt => [u + k * p[0] * w, y + p[1] * h];
  lay("sncfPlum", [([[-0.5, 0], [-0.12, 0], [-0.12, 1], [-0.5, 1]] as Pt[]).map(at)], proud);
  lay("sncfRed", [([[-0.12, 0], [0.4, 0], [0.5, 0.6], [0.4, 0.84], [0.2, 0.96], [-0.12, 1]] as Pt[]).map(at)], proud);
  lay("white", word("SNCF", u - k * 0.03 * w, y + h * 0.2, h * 0.46, w * 0.17, w * 0.04, h * 0.085, 0.2), proud + 0.004);
}
/** Transilien's leaf as on the plates, about its middle. */
export const smallLeaf = (u: number, y: number, h: number): Poly[] => [
  ([[-0.24, 0.12], [-0.02, 0.08], [0.2, 0.3], [0.32, 0.66], [0.36, 1.0], [0.02, 0.84], [-0.2, 0.58], [-0.29, 0.32]] as Pt[]).map((p): Pt => [u + p[0] * h, y + p[1] * h]),
  ([[-0.32, -0.08], [-0.26, -0.08], [-0.14, 0.14], [-0.22, 0.14]] as Pt[]).map((p): Pt => [u + p[0] * h, y + p[1] * h]),
];

/** Tools on the face's plane, u toward the viewer's right. */
function onFace(m: MeshBuilder, X: At, e: number) {
  const at = (u: number, y: number, h: number): Vec3 => [X(faceD(y) - h / NL), y + (h * LEAN) / NL, -e * u];
  const n: Vec3 = [e / NL, LEAN / NL, 0];
  const lay: LayFn = (mat, polys, proud) => {
    const pts: Vec3[] = [];
    for (const p of polys) for (let i = 1; i + 1 < p.length; i++) for (const q of [p[0]!, p[i]!, p[i + 1]!]) pts.push(at(q[0], q[1], proud));
    m.facets(mat, pts, n);
  };
  /** A wall round an outline between two heights over the plane; `k` 1 facing out, -1 in. */
  const wall = (mat: string, raw: Poly, h0: number, h1: number, k: number): void => {
    const p = turnedLeft(raw);
    for (let i = 0; i < p.length; i++) {
      const a = p[i]!, b = p[(i + 1) % p.length]!, du = b[0] - a[0], dy = b[1] - a[1];
      quad(m, mat, at(a[0], a[1], h0), at(b[0], b[1], h0), at(b[0], b[1], h1), at(a[0], a[1], h1), [(-e * du * k * LEAN) * -1, -du * k, -e * dy * k]);
    }
  };
  const raised = (mat: string, p: Poly, h0: number, h1: number): void => { lay(mat, [p], h1); wall(mat, p, h0, h1, 1); };
  /** A frame w wide standing h off the plane round a sunken field. */
  const frame = (mat: string, u0: number, u1: number, y0: number, y1: number, w: number, h: number): void => {
    const o: Pt[] = [[u0, y0], [u1, y0], [u1, y1], [u0, y1]], q: Pt[] = [[u0 + w, y0 + w], [u1 - w, y0 + w], [u1 - w, y1 - w], [u0 + w, y1 - w]], b = 0.012;
    const top = o.map((p, i): Pt => [p[0] + (q[i]![0] > p[0] ? b : -b), p[1] + (q[i]![1] > p[1] ? b : -b)]);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      lay(mat, [[top[i]!, top[j]!, q[j]!, q[i]!]], h);
      const du = o[j]![0] - o[i]![0], dy = o[j]![1] - o[i]![1], l = Math.hypot(du, dy);
      quad(m, mat, at(o[i]![0], o[i]![1], 0), at(o[j]![0], o[j]![1], 0), at(top[j]![0], top[j]![1], h), at(top[i]![0], top[i]![1], h), [e * 0.4, -du / l, (-e * dy) / l]);
    }
    wall(mat, q, 0.004, h, -1);
  };
  return { at, lay, wall, raised, frame };
}

function windows(m: MeshBuilder, X: At, e: number): void {
  const f = onFace(m, X, e);
  m.scope("destination box", () => {
    f.frame("rubber", -1.13, 1.13, 3.305, 3.712, 0.065, 0.03);
    f.lay("blindGlass", [[[-1.065, 3.37], [1.065, 3.37], [1.065, 3.647], [-1.065, 3.647]]], 0.006);
    // the display behind it: a row of amber letters, unlit
    f.lay("display", word("BOVO", 0, 3.45, 0.13, 0.13, 0.05, 0.014), 0.01);
  });
  for (const k of [1, -1]) m.scope("windscreen", () => {
    const u0 = k > 0 ? 0.004 : -1.13, u1 = k > 0 ? 1.13 : -0.004;
    f.frame("rubber", u0, u1, 2.155, 3.18, 0.052, 0.028);
    f.lay("screenGlass", [[[u0 + 0.052, 2.207], [u1 - 0.052, 2.207], [u1 - 0.052, 3.128], [u0 + 0.052, 3.128]]], 0.006);
    // the desk's edge and the sun blind behind the pane
    f.lay("cabGrey", [[[u0 + 0.09, 2.215], [u1 - 0.09, 2.215], [u1 - 0.12, 2.31], [u0 + 0.09, 2.31]]], 0.01);
  });
  m.scope("handrails", () => {
    for (const r of [[-1.12, -0.6], [-0.45, 0.45], [0.6, 1.12]] as Pt[]) {
      f.lay("slot", [[[r[0] - 0.012, 3.2], [r[1] + 0.012, 3.2], [r[1] + 0.012, 3.292], [r[0] - 0.012, 3.292]]], 0.004);
      f.raised("handrail", [[r[0], 3.232], [r[1], 3.232], [r[1], 3.264], [r[0], 3.264]], 0.02, 0.05);
    }
  });
  m.scope("wipers", () => {
    for (const w of [[-0.525, -0.13, -0.15, -0.125], [0.525, 0.115, 0.075, 0.13]] as Array<[number, number, number, number]>) {
      f.raised("wiper", [[w[0] - 0.055, 3.195], [w[0] + 0.055, 3.195], [w[0] + 0.055, 3.3], [w[0] - 0.055, 3.3]], 0.004, 0.06);
      for (const k of [-0.022, 0.022]) m.rod("wiper", f.at(w[0] + k, 3.25, 0.07), f.at(w[1] + k * 0.3, 2.75, 0.07), 0.011, 5);
      f.raised("wiper", [[w[1] - 0.03, 2.72], [w[1] + 0.03, 2.72], [w[1] + 0.03, 2.78], [w[1] - 0.03, 2.78]], 0.045, 0.085);
      m.rod("wiper", f.at(w[2], 3.06, 0.052), f.at(w[3], 2.37, 0.052), 0.014, 5);
    }
  });
}

/** The round lamps in their square housings, the plate between them. */
function lamps(m: MeshBuilder, X: At, e: number, paint: FacePaint): void {
  const f = onFace(m, X, e);
  const lamp = (u: number, y: number, r: number, lens: string, bowl: string): void => {
    const n = 18;
    f.lay("lampRing", [disc(u, y, r, r, n)], 0.026);
    f.wall("lampRing", disc(u, y, r, r, n), 0.004, 0.026, 1);
    f.lay("lampSeal", [disc(u, y, r * 0.8, r * 0.8, n)], 0.03);
    f.lay(bowl, [disc(u, y, r * 0.72, r * 0.72, n)], 0.034);
    f.lay(lens, [disc(u, y, r * 0.5, r * 0.5, 14)], 0.038);
  };
  for (const k of [1, -1]) m.scope("lamps", () => {
    const a = k * 0.482, b = k * 1.13, box = (u0: number, u1: number, y0: number, y1: number): Pt[] => [[Math.min(u0, u1), y0], [Math.max(u0, u1), y0], [Math.max(u0, u1), y1], [Math.min(u0, u1), y1]];
    f.lay("lampHousing", [box(a, b, 1.53, 1.915)], 0.004);
    // the cover's bright foot and its clips
    f.lay("trim", [box(a, b, 1.53, 1.542), box(a, a + k * 0.09, 1.893, 1.915), box(a, a + k * 0.016, 1.8, 1.893), box(b, b - k * 0.016, 1.8, 1.9)], 0.008);
    lamp(k * 0.94, 1.737, 0.137, "lampHead", "lampBowl");
    lamp(k * 0.67, 1.742, 0.092, "lampRed", "lampDull");
  });
  m.scope("plate", () => {
    f.raised("plate", [[-0.468, 1.615], [0.468, 1.615], [0.468, 1.91], [-0.468, 1.91]], 0, 0.014);
    if (paint.transilien) {
      f.lay("leaf", smallLeaf(-0.36, 1.695, 0.16), 0.019);
      f.lay("white", word("T", -0.355, 1.735, 0.075, 0.055, 0.012, 0.013, 0.15), 0.024);
      f.lay("white", word("ransilien", -0.085, 1.735, 0.072, 0.038, 0.014, 0.012, 0.15), 0.019);
      sncfLogo(f.lay, 0.3, 1.705, 0.225, 0.12, 0.019);
    } else f.lay("white", word(paint.unit, 0, 1.69, 0.155, 0.1, 0.034, 0.024), 0.019);
    // the step under it
    f.raised("stepDark", [[-0.44, 1.565], [0.44, 1.565], [0.44, 1.6], [-0.44, 1.6]], 0, 0.11);
  });
  m.scope("numbers", () => {
    if (paint.transilien) f.lay("white", word(paint.unit, -0.79, 1.972, 0.122, 0.066, 0.02, 0.022), 0.008);
    f.lay("white", word(paint.set, 0.8, 1.972, 0.122, paint.transilien ? 0.066 : 0.078, 0.022, 0.022), 0.008);
  });
}

/** The cab's shell: the face, the chamfers with their upright rails, the bevel and the cut lower corners. */
function shell(m: MeshBuilder, X: At, e: number): void {
  const f = onFace(m, X, e);
  m.scope("face", () => {
    f.lay("mask", [[[-HW, 2.152], [HW, 2.152], [HW, HEAD], [-HW, HEAD]]], 0);
    f.lay("frame", [[[-HW, 1.918], [HW, 1.918], [HW, 2.152], [-HW, 2.152]]], 0);
    f.lay("mask", [[[-HW, FOOT], [HW, FOOT], [HW, 1.918], [-HW, 1.918]]], 0);
    // the lip under the lamps, the bevel over the destination box
    quad(m, "frame", [X(0), FOOT, HW], [X(0), FOOT, -HW], [X(LIP[0]), LIP[1], -LIP[2]], [X(LIP[0]), LIP[1], LIP[2]], [e, -0.5, 0]);
    quad(m, "bevel", [X(F1[0]), HEAD, HW], [X(F1[0]), HEAD, -HW], [X(R1[0]), R1[1], -R1[2]], [X(R1[0]), R1[1], R1[2]], [e * 0.5, 1, 0]);
  });
  const mix = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  for (const s of [1, -1]) m.scope("corner", () => {
    const put = (mat: string, ...p: Vec3[]): void => plane(m, X, e, s, mat, p);
    put("mask", B1, B2, F1); put("mask", B2, F2, F1);
    put("frame", B2, B3, F2); put("frame", B3, F3, F2);
    put("bevel", F1, F2, R2); put("bevel", F1, R2, R1); put("bevel", F2, F3, R2);
    put("frame", B1, B2, LIP); put("frame", LIP, B2, RED); put("frame", B2, B3, RED);
    put("foot", RED, B3, HEM3); put("foot", RED, HEM3, HEM);
    // the upright rail in its slot
    const inner = (y: number): Vec3 => mix(B1, F1, (y - B1[1]) / (F1[1] - B1[1])), outer = (y: number): Vec3 => mix(B2, F2, (y - B2[1]) / (F2[1] - B2[1]));
    const on = (y: number, t: number, h: number): Vec3 => { const p = mix(inner(y), outer(y), t); return [p[0] - h * 0.7, p[1] + h * 0.14, p[2] + h * 0.7]; };
    put("slot", on(1.55, 0.16, 0.004), on(1.55, 0.86, 0.004), on(3.33, 0.86, 0.004), on(3.33, 0.16, 0.004));
    const rail = (y: number, h: number): Vec3 => { const p = on(y, 0.5, h); return [X(p[0]), p[1], s * p[2]]; };
    m.rod("handrail", rail(1.57, 0.035), rail(3.3, 0.035), 0.021, 6);
    for (const y of [1.6, 3.27]) m.rod("slot", rail(y, 0.002), rail(y, 0.035), 0.016, 5);
  });
}

/** What stands under the lip: the dark recess, the steps, the side buffers, the coupler and its hoses. */
function lower(m: MeshBuilder, X: At, e: number): void {
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, Math.min(z0, z1), Math.max(z0, z1));
  const at = (d: number, y: number, z: number): Vec3 => [X(d), y, z];
  m.scope("recess", () => {
    quad(m, "recessDark", at(LIP[0], LIP[1], 1.126), at(LIP[0], LIP[1], -1.126), at(0.42, 1.4, -1.126), at(0.42, 1.4, 1.126), [0, -1, 0]);
    quad(m, "recessDark", at(0.42, 0.9, 1.126), at(0.42, 0.9, -1.126), at(0.42, 1.4, -1.126), at(0.42, 1.4, 1.126), [e, 0, 0]);
    for (const s of [1, -1]) m.facets("recessDark", [at(LIP[0], LIP[1], s * 1.122), at(HEM[0], HEM[1], s * 1.122), at(0.42, 1.4, s * 1.122), at(HEM[0], HEM[1], s * 1.122), at(0.42, 0.99, s * 1.122), at(0.42, 1.4, s * 1.122)], [0, 0, -s]);
    // the front beam and the plate hanging under it before the bogie
    cube("frontBeam", 0.3, 1.0, 0.72, 0.97, -1.15, 1.15);
    cube("under", 0.62, 0.78, 0.36, 0.74, -1.1, 1.1);
    for (const z of [-0.72, 0.72]) cube("caseDark", 0.5, 0.64, 0.42, 0.68, z - 0.3, z + 0.3);
  });
  m.scope("steps", () => { for (const s of [1, -1]) { cube("stepGrey", -0.06, 0.24, 1.335, 1.36, s * 0.53, s * 1.12); cube("stepGrey", 0.06, 0.42, 1.27, 1.335, s * 0.8, s * 0.86); } });
  m.scope("side buffers", () => {
    for (const s of [1, -1]) {
      // the wide rubber plate, round at its outer end
      const r = 0.18, cy = 1.1, ring: Pt[] = [[0.62, cy - r + 0.03], [0.65, cy - r], ...[0, 1, 2, 3, 4, 5, 6].map((i): Pt => { const a = -Math.PI / 2 + (i * Math.PI) / 6; return [1.09 + r * Math.cos(a), cy + r * Math.sin(a)]; }), [0.65, cy + r], [0.62, cy + r - 0.03]];
      const p = ring.map((q): [number, number] => [s * q[0], q[1]]), o = s > 0 ? p : p.map((_, i): [number, number] => p[p.length - 1 - i]!);
      const back = o.map((q): [number, number] => [s * 0.95 + (q[0] - s * 0.95) * 0.93, cy + (q[1] - cy) * 0.93]);
      const x = [X(-0.19), X(-0.13)];
      if (e > 0) m.sweep("bufferPad", "x", back, x[1]!, o, x[0]!); else m.sweep("bufferPad", "x", o, x[0]!, back, x[1]!);
      const stem = ngon(10, 0.115, 0, s * 0.92, cy), sx = [X(-0.13), X(0.42)];
      m.sweep("bufferStem", "x", stem, Math.min(sx[0]!, sx[1]!), stem, Math.max(sx[0]!, sx[1]!));
    }
  });
  m.scope("coupler", () => {
    const z = (u: number): number => -e * u, x0 = Math.min(X(-0.25), X(-0.06)), x1 = Math.max(X(-0.25), X(-0.06));
    const head: Array<[number, number]> = [[-0.235, 0.88], [-0.205, 0.85], [0.205, 0.85], [0.235, 0.88], [0.235, 1.12], [0.205, 1.15], [-0.205, 1.15], [-0.235, 1.12]];
    m.sweep("couplerSteel", "x", head, x0, head, x1);
    // the cone and the cup, side by side
    const cup = ngon(14, 0.092, 0, z(0.105), 0.985), cone = ngon(12, 0.09, 0, z(-0.095), 0.985), tip = ngon(12, 0.045, 0, z(-0.095), 0.985);
    m.sweep("couplerDark", "x", cup, Math.min(X(-0.256), X(-0.25)), cup, Math.max(X(-0.256), X(-0.25)));
    if (e > 0) m.sweep("couplerPale", "x", cone, X(-0.25), tip, X(-REACH)); else m.sweep("couplerPale", "x", tip, X(-REACH), cone, X(-0.25));
    // the box of its cables on top, the bracket round it, the shank
    const drum: Array<[number, number]> = [[-0.2, 1.17], [0.2, 1.17], [0.2, 1.24], [0.17, 1.285], [-0.17, 1.285], [-0.2, 1.24]];
    m.sweep("couplerBox", "x", drum, Math.min(X(-0.24), X(0.02)), drum, Math.max(X(-0.24), X(0.02)));
    cube("couplerDark", -0.2, 0.0, 1.145, 1.18, -0.24, 0.24);
    cube("couplerDark", -0.07, 0.5, 0.92, 1.08, -0.11, 0.11);
    m.rod("couplerPale", at(-0.2, 0.86, z(-0.02)), at(-0.26, 0.72, z(0.26)), 0.018, 6);
  });
  m.scope("hoses", () => {
    const run = (mat: string, r: number, p: readonly Vec3[]): void => { for (let i = 0; i + 1 < p.length; i++) m.rod(mat, p[i]!, p[i + 1]!, r, 6, false); };
    for (const s of [1, -1]) {
      run("hose", 0.03, [at(-0.02, 1.2, s * 0.22), at(-0.08, 1.12, s * 0.33), at(-0.09, 0.92, s * 0.37), at(-0.04, 0.6, s * 0.36), at(0.05, 0.45, s * 0.26), at(0.18, 0.5, s * 0.16), at(0.3, 0.75, s * 0.14)]);
      run("hose", 0.024, [at(-0.02, 1.2, s * 0.24), at(-0.05, 1.12, s * 0.45), at(-0.05, 0.86, s * 0.51), at(0.04, 0.66, s * 0.46), at(0.3, 0.78, s * 0.42)]);
    }
  });
}

/** The cab from the coupling plane to the body, X the place of d behind the tip; the side behind its crease is the body's own paint (frZ20500Car.ts). */
export function drawZ20500Nose(m: MeshBuilder, X: At, paint: FacePaint): void {
  const e = Math.sign(X(0) - X(1));
  m.scope("shell", () => shell(m, X, e));
  windows(m, X, e);
  lamps(m, X, e, paint);
  m.scope("lower front", () => lower(m, X, e));
}
