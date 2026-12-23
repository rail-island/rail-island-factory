// The Kenworth C500's cab, hood and front end (docs/models/world-trucks-detail.md); the frame's
// fittings, the wheels, the pole trailer and the logs are kenworthC500Log.ts.
//
// Metres, +X forward, +Y up, +Z right; `u` runs back from the bumper's face. Measured on the
// photographs in assets/kenworth-c500-log/:
// - the cameras of the C500 mixer and the Main Street Bridge C500 solved together from sixteen and
//   twenty-one points (the 1.12 m tyres and the 2.5 m bumper give the scale): radiator 0.56 m, front
//   axle 1.6 m, cowl 2.2 m, back of cab 3.2 to 3.3 m behind the bumper's face; the bumper 0.36 m
//   deep, its foot 0.7 to 0.8 m up; the shell's shoulders 2.07 m high, the windscreen's foot 2.25 to
//   2.4 m, its head 2.8 m, the roof 2.9 m; the door's window from 2.0 to 2.62 m; the fender's
//   top 1.4 m high from its lamp face at 0.88 m to 1.9 m, then down behind the wheel to 2.3 m;
// - the Alberta C500, head-on (349 px/m at its bumper): bumper 2.5 m wide, radiator shell 1.25 m,
//   air cleaners 2.3 m apart, the shell's crown 0.13 m over its shoulders;
// - the C500 cement mixer of the maker's photograph, front three-quarter: the fender's chamfers,
//   the dark lamp recess with its paired round lamps, the deep bumper running back to the wheel, the
//   short air cleaner with its lipped cap, the paint (a yellow cab, blue hood, fenders and bumper),
//   the KENWORTH C500 badge, the number, the roof's bullet lamps, the silencer and stack.

import { ngon, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { strokeText } from "./strokeFont.ts";
import { frontPanel, Kit, ord, shell, sidePanelOn, sweepR, type CabPlace, type CabResult, type CabSpec, type Level } from "./truckKit.ts";
import { archBand } from "./volvoFmxTipper.ts";

/** The bumper: its bottom and top, half width, and how far its ends run back towards the wheels. */
const BUMPER = { y0: 0.7, y1: 1.08, hw: 1.25, back: 0.955 };
/** The hood: the shell's face and the cowl, half widths and crown heights at both, the sides' foot over the wheels. */
const HOOD = { u0: 0.54, u1: 2.27, hw0: 0.645, hw1: 0.75, top0: 2.14, top1: 2.28, foot: 1.2 };
/** The radiator shell's half width and where its straight sides end. */
const SHELL = { hw: 0.675, arch: 1.92 };
/** The cab: front wall, back wall, half width, floor, belt, windscreen foot and head, roof. */
const CAB = { u0: 2.25, u1: 3.32, hw: 1.0, y0: 1.1, belt: 1.95, s0: 2.31, s1: 2.8, top: 2.96 };

const hoodHw = (u: number): number => HOOD.hw0 + ((HOOD.hw1 - HOOD.hw0) * (u - HOOD.u0)) / (HOOD.u1 - HOOD.u0);
const hoodTop = (u: number): number => HOOD.top0 + ((HOOD.top1 - HOOD.top0) * (u - HOOD.u0)) / (HOOD.u1 - HOOD.u0);

/** The cab with everything ahead of its back wall, and the stacks behind it. */
export function kenworthC500Cab(k: Kit, _c: CabSpec, p: CabPlace): CabResult {
  const X = (u: number): number => p.ox - u;
  const R = sweepR(p.r, p.w);
  if (X(BUMPER.back) < p.wheelX + R - 0.06) throw new Error("C500: the bumper's ends stand in the front wheels' sweep");
  bumper(k, X);
  hood(k, X, p);
  radiator(k, X);
  for (const s of [-1, 1]) {
    fender(k, X, s);
    cleaner(k, X, s);
  }
  const roof = cab(k, X);
  for (const s of [-1, 1]) {
    mirror(k, X, s);
    stack(k, X, s);
  }
  return { back: X(3.72), top: CAB.top, hw: CAB.hw, front: X(0), steps: X(3.2), roof };
}

/** The deep box bumper, its ends running back to the wheels, its top plate up to the radiator. */
function bumper(k: Kit, X: (u: number) => number): void {
  const { y0, y1, hw, back } = BUMPER;
  k.m.scope("bumper", () => {
    k.blk("cab2", X(0.14), X(0), y0, y1, -hw, hw);
    k.pair("cab2", X(back), X(0.13), y0 + 0.004, y1 - 0.004, hw - 0.07, hw - 0.003);
    k.blk("cab2", X(0.56), X(0.13), y1 - 0.05, y1 - 0.01, -hw + 0.06, hw - 0.06);
    // the tow pin's pocket with its bar, the number plate under it, the bolts of the end brackets
    k.endPanel("seam", 1, X(0), -0.2, 0.2, 0.86, 0.94, 0.006, 0.02);
    k.endPanel("steel", 1, X(0), -0.13, 0.15, 0.89, 0.915, 0.022, 0.03);
    k.endPanel("plate", 1, X(0), -0.6, -0.3, 0.76, 0.91, 0.01, 0.02);
    for (const s of [-1, 1]) {
      for (const y of [0.8, 0.96]) {
        const bolt = (a: number, b: number): Vec3[] => [[X(0.6 + a), y + b, s * (hw + 0.003)], [X(0), y + b, s * 0.92 + a]].map((v): Vec3 => [v[0]!, v[1]!, v[2]!]);
        const [p0, p1, p2] = [bolt(-0.026, 0), bolt(0, 0.026), bolt(0.026, 0)];
        const p3 = bolt(0, -0.026);
        k.m.facets("seam", [p0[0]!, p1[0]!, p2[0]!, p0[0]!, p2[0]!, p3[0]!], [0, 0, s]);
        k.m.facets("seam", [p0[1]!, p1[1]!, p2[1]!, p0[1]!, p2[1]!, p3[1]!].map((v): Vec3 => [v[0] + 0.006, v[1], v[2]]), [1, 0, 0]);
      }
      // the tow hooks below, the brackets back to the frame's ends
      k.blk("chassis", X(0.2), X(0.06), 0.56, 0.72, ...ord(s * 0.38, s * 0.45));
      k.rod("steel", [X(0.1), 0.57, s * 0.415], [X(-0.03), 0.62, s * 0.415], 0.026, 6);
      k.blk("chassis", X(1.1), X(0.12), 0.78, 1.0, ...ord(s * 0.35, s * 0.43));
    }
    k.keep("cab2", X(back), X(0), y0, y1, -hw, hw);
  });
}

/** One cross-section of the hood: its rounded shoulders and low crown. */
function hoodRing(u: number): Ring {
  const [hw, t] = [hoodHw(u), hoodTop(u)];
  return [[-hw, HOOD.foot], [hw, HOOD.foot], [hw, t - 0.17], [hw - 0.035, t - 0.085], [hw - 0.12, t - 0.03], [0, t], [-hw + 0.12, t - 0.03], [-hw + 0.035, t - 0.085], [-hw, t - 0.17]];
}

/** The sloping hood: blue to a slanting line ahead of the cowl, the cab's yellow behind it. */
function hood(k: Kit, X: (u: number) => number, p: CabPlace): void {
  k.m.scope("hood", () => {
    // where the paint changes, per point of the section: further back low down
    const line = [2.12, 2.12, 1.86, 1.76, 1.68, 1.64, 1.68, 1.76, 1.86];
    const at = (u: number, i: number): Vec3 => {
      const [z, y] = hoodRing(u)[i]!;
      return [X(u), y, z];
    };
    for (let i = 1; i < 9; i++) {
      const j = (i + 1) % 9;
      const [a, b] = [at(HOOD.u0, i), at(HOOD.u0, j)];
      const [c, d] = [at(line[j]!, j), at(line[i]!, i)];
      const [e, f] = [at(HOOD.u1, j), at(HOOD.u1, i)];
      const out: Vec3 = [0, i === 1 || i === 8 ? 0 : 1, (a[2] + b[2]) / 2];
      k.m.facets("cab2", [a, b, c, a, c, d], out);
      k.m.facets("cab", [d, c, e, d, e, f], out);
    }
    k.m.facets("cab2", hoodRing(HOOD.u0).slice(1, -1).flatMap(([z, y], i, all): Vec3[] => (i + 1 < all.length ? [[X(HOOD.u0), HOOD.foot, -HOOD.hw0], [X(HOOD.u0), y, z], [X(HOOD.u0), all[i + 1]![1], all[i + 1]![0]]] : [])), [1, 0, 0]);
    k.slab("chassis", [[X(HOOD.u1), HOOD.foot, -HOOD.hw1 + 0.01], [X(HOOD.u1), HOOD.foot, HOOD.hw1 - 0.01], [X(HOOD.u0 + 0.02), HOOD.foot, HOOD.hw0 - 0.01], [X(HOOD.u0 + 0.02), HOOD.foot, -HOOD.hw0 + 0.01]], [0, 0.02, 0]);
    // below it the radiator's sides ahead of the wheels, the engine between them inside the tyres' sweep
    k.blk("cab2", X(0.95), X(HOOD.u0 + 0.004), BUMPER.y1 - 0.03, HOOD.foot + 0.01, -HOOD.hw0 + 0.003, HOOD.hw0 - 0.003);
    k.blk("hub", X(HOOD.u1 - 0.02), X(0.94), p.frame - 0.12, HOOD.foot + 0.005, -0.4, 0.4);
    k.blk("trim", X(0.93), X(HOOD.u0 + 0.02), 0.6, BUMPER.y1 - 0.02, -0.33, 0.33);
    for (const s of [-1, 1]) {
      /** A point on the hood's flat side. */
      const side = (u: number, y: number, out: number): Vec3 => [X(u), y, s * (hoodHw(u) + out)];
      const quad = (mat: string, u0: number, u1: number, y0: number, y1: number, out: number): void =>
        k.slab(mat, [side(u0, y0, out), side(u1, y0, out), side(u1, y1, out), side(u0, y1, out)], [0, 0, -s * 0.02]);
      // the badge: KENWORTH in black over C500 in white, underlined; the number on its yellow plate
      const letters = (mat: string, text: string, u: number, y: number, h: number, w: number, gap: number, stroke: number): void => {
        const start = -u;
        k.m.facets(mat, strokeText(text, start, y, h, w, gap, s < 0, stroke).map(([a, b]): Vec3 => side(-a, b, 0.012)), [0, 0, s]);
      };
      const wide = 0.52;
      const from = s > 0 ? 0.82 + wide : 0.82;
      letters("seam", "KENWORTH", from, 1.845, 0.062, 0.055, 0.0114, 0.014);
      letters("plate", "C500", from, 1.7, 0.115, 0.112, 0.024, 0.026);
      quad("plate", 0.81, 0.83 + wide, 1.655, 1.68, 0.006);
      quad("cab", 1.44, 1.76, 1.655, 1.875, 0.006);
      letters("seam", "450", s > 0 ? 1.74 : 1.46, 1.69, 0.15, 0.07, 0.035, 0.02);
      // the hinge line under the shoulder
      k.slab("seam", [[X(0.62), hoodTop(0.62) - 0.185, s * (hoodHw(0.62) + 0.004)], [X(1.75), hoodTop(1.75) - 0.185, s * (hoodHw(1.75) + 0.004)], [X(1.75), hoodTop(1.75) - 0.173, s * (hoodHw(1.75) + 0.004)], [X(0.62), hoodTop(0.62) - 0.173, s * (hoodHw(0.62) + 0.004)]], [0, 0, -s * 0.02]);
    }
    k.keep("cab2", X(1.75), X(HOOD.u0), BUMPER.y1, (HOOD.top0 + HOOD.top1) / 2 - 0.03, -0.68, 0.68);
    k.keep("cab", X(HOOD.u1), X(1.75), HOOD.foot, HOOD.top1 - 0.02, -0.73, 0.73, 24);
  });
}

/** The tall square radiator: its bright shell with the crowned top, the dark core, the bars, the emblem. */
function radiator(k: Kit, X: (u: number) => number): void {
  const { hw, arch } = SHELL;
  const y0 = BUMPER.y1 - 0.02;
  const t = HOOD.top0 + 0.015;
  k.m.scope("radiator", () => {
    const xf = X(0.48);
    k.slab("chrome", [[xf, arch, -hw], [xf, arch, hw], [xf, t - 0.16, hw], [xf, t - 0.075, hw - 0.035], [xf, t - 0.025, hw - 0.12], [xf, t, 0], [xf, t - 0.025, -hw + 0.12], [xf, t - 0.075, -hw + 0.035], [xf, t - 0.16, -hw]], [-0.1, 0, 0]);
    for (const s of [-1, 1]) k.blk("chrome", X(0.575), X(0.482), y0, arch + 0.003, ...ord(s * (hw - 0.055), s * (hw - 0.002)));
    // the core behind the bars, its shutters' edges
    k.blk("grille", X(0.57), X(0.53), y0, arch + 0.01, -hw + 0.05, hw - 0.05);
    const xs = X(0.53) + 0.014;
    for (let i = 1; i < 13; i++) {
      const [a, b] = [y0 + i * 0.066 - 0.014, y0 + i * 0.066 + 0.014];
      k.m.facets("trim", [[xs, a, -hw + 0.06], [xs, a, hw - 0.06], [xs, b, hw - 0.06], [xs, a, -hw + 0.06], [xs, b, hw - 0.06], [xs, b, -hw + 0.06]], [1, 0, 0]);
    }
    for (let i = -2; i <= 2; i++) k.blk("chrome", X(0.52), X(0.486), y0 + 0.01, arch + 0.004, i * 0.2 - 0.013, i * 0.2 + 0.013);
    k.keep("grille", X(0.52), X(0.47), BUMPER.y1 + 0.01, arch, -hw + 0.06, hw - 0.06);
    // the oil cooler's guard low on the left
    k.blk("trim", X(0.5), X(0.455), 1.09, 1.4, -0.5, -0.1);
    k.endPanel("grille", 1, X(0.455), -0.465, -0.135, 1.125, 1.365, 0.008, 0.012);
    // the emblem over the crown: a tall shield, red in a bright frame
    k.slab("chrome", [[X(0.465), t - 0.2, -0.045], [X(0.465), t - 0.2, 0.045], [X(0.465), t + 0.02, 0.075], [X(0.465), t + 0.075, 0.05], [X(0.465), t + 0.075, -0.05], [X(0.465), t + 0.02, -0.075]], [-0.03, 0, 0]);
    k.slab("reflector", [[X(0.457), t - 0.17, -0.025], [X(0.457), t - 0.17, 0.025], [X(0.457), t + 0.015, 0.05], [X(0.457), t + 0.05, 0.035], [X(0.457), t + 0.05, -0.035], [X(0.457), t + 0.015, -0.05]], [-0.02, 0, 0]);
  });
}

/** A fender: a folded steel arch, flat over the wheel and sloping down behind it, the lamp box at its front. */
function fender(k: Kit, X: (u: number) => number, s: number): void {
  const [zi, zo] = [0.62, 1.265];
  const pt = (u: number, y: number): [number, number] => [X(u), y];
  k.m.scope("fenders", () => {
    // front to back: up the lamp box, over the wheel, down the slope and the rear edge
    const outer = [pt(0.9, 1.06), pt(0.9, 1.4), pt(0.96, 1.46), pt(1.88, 1.41), pt(2.3, 1.0), pt(2.36, 0.56)];
    const inner = [pt(0.965, 1.06), pt(0.99, 1.08), pt(1.26, 1.31), pt(1.84, 1.31), pt(2.225, 0.93), pt(2.28, 0.56)];
    archBand(k, "cab2", outer, inner, s, zi, zo);
    // the folded lip round the opening
    const lip = inner.slice(1).map(([x, y], i): [number, number] => (i < 1 ? [x, y + 0.045] : i < 3 ? [x, y + 0.04] : [x - 0.035, y]));
    archBand(k, "cab2", lip, inner.slice(1), s, zo - 0.03, zo + 0.014);
    // the lamp recess: a dark field behind the fender's front edge, its brow and sides standing round it
    const front = (mat: string, u: number, pts: ReadonlyArray<readonly [number, number]>, depth: number): void =>
      k.slab(mat, pts.map(([z, y]): Vec3 => [X(u), y, s * z]), [-depth, 0, 0]);
    front("grille", 0.892, [[0.7, 1.08], [1.235, 1.08], [1.235, 1.3], [1.1, 1.425], [0.84, 1.425], [0.7, 1.32]], 0.02);
    const edge: Array<[number, number]> = [[1.265, 1.06], [1.265, 1.315], [1.115, 1.465], [0.82, 1.465], [0.67, 1.35]];
    const field: Array<[number, number]> = [[1.23, 1.06], [1.23, 1.3], [1.1, 1.43], [0.835, 1.43], [0.67, 1.31]];
    const lipAt = 0.835;
    const P = (q: readonly [number, number], u: number): Vec3 => [X(u), q[1], s * q[0]];
    for (let i = 0; i + 1 < edge.length; i++) {
      const [a, b, c, d] = [edge[i]!, edge[i + 1]!, field[i + 1]!, field[i]!];
      const m: Vec3 = [0, a[1] + b[1] - c[1] - d[1], s * (a[0] + b[0] - c[0] - d[0])];
      k.m.facets("cab2", [P(a, lipAt), P(b, lipAt), P(c, lipAt), P(a, lipAt), P(c, lipAt), P(d, lipAt)], [1, 0, 0]);
      k.m.facets("cab2", [P(a, lipAt), P(b, lipAt), P(b, 0.97), P(a, lipAt), P(b, 0.97), P(a, 0.97)], m);
      k.m.facets("cab2", [P(d, lipAt), P(c, lipAt), P(c, 0.91), P(d, lipAt), P(c, 0.91), P(d, 0.91)], [0, -m[1], -m[2]]);
    }
    k.blk("cab2", X(0.92), X(0.84), 1.055, 1.082, ...ord(s * 0.68, s * 1.255));
    // the cheek slanting from the recess in to the radiator's shell
    k.slab("cab2", [[X(0.6), 1.085, s * 0.655], [X(0.87), 1.085, s * 0.76], [X(0.87), 1.4, s * 0.8], [X(0.84), 1.462, s * 0.8], [X(0.6), 1.52, s * 0.655]], [-0.03, 0, -s * 0.09]);
    // the paired round lamps in their bright oval bezel
    const zl = 0.985;
    const oval = (g: number): Array<[number, number]> => Array.from({ length: 10 }, (_, i): [number, number] => {
      const a = (i * Math.PI) / 5;
      const c = Math.cos(a);
      return [zl + Math.sign(c) * 0.085 + g * c, 1.235 + g * Math.sin(a)];
    });
    front("chrome", 0.845, oval(0.1), 0.06);
    for (const e of [-1, 1]) {
      const ring = ngon(10, 0.077, 0, s * (zl + e * 0.085), 1.235);
      k.m.sweep("lampHead", "x", ring, X(0.855), ring, X(0.812));
    }
    // the amber lamp standing on the fender
    k.blk("trim", X(1.04), X(0.98), 1.42, 1.47, ...ord(s * 0.94, s * 1.05));
    k.blk("lampAmber", X(1.05), X(0.96), 1.465, 1.565, ...ord(s * 0.92, s * 1.07));
    // the rubber flap behind the wheel
    k.blk("rubber", X(2.365), X(2.34), 0.3, 0.6, ...ord(s * 0.86, s * 1.24));
    k.keep("cab2", X(1.95), X(0.835), 1.2, 1.45, ...ord(s * zi, s * zo), 40);
    k.keep("cab2", X(2.36), X(1.99), 0.6, 1.2, ...ord(s * 0.8, s * zo), 28);
  });
}

/** Closes an upright drum from below, where a passer-by looks up at it. */
export function underside(k: Kit, mat: string, ring: Ring, y: number): void {
  for (let i = 1; i + 1 < ring.length; i++) k.m.facets(mat, [ring[0]!, ring[i]!, ring[i + 1]!].map(([x, z]): Vec3 => [x, y, z]), [0, -1, 0]);
}

/** The air cleaner on the cowl: a banded drum with a lipped cap, its elbow into the hood. */
function cleaner(k: Kit, X: (u: number) => number, s: number): void {
  k.m.scope("air cleaners", () => {
    const [x, z] = [X(2.04), s * 1.075];
    k.cylY("cab2", x, z, 1.5, 2.1, 0.19, 12);
    k.cylY("cab2", x, z, 2.08, 2.16, 0.225, 12);
    k.cylY("trim", x, z, 1.42, 1.505, 0.12, 8);
    underside(k, "trim", ngon(8, 0.12, Math.PI / 8, x, z), 1.42);
    underside(k, "cab2", ngon(12, 0.19, Math.PI / 12, x, z), 1.5);
    underside(k, "cab2", ngon(12, 0.225, Math.PI / 12, x, z), 2.08);
    k.cylY("steel", x, z, 1.93, 1.96, 0.197, 12);
    // the bracket on the cab's front wall and the black elbow
    k.blk("trim", X(2.26), x, 1.7, 1.76, ...ord(s * 0.92, s * 1.0));
    k.rod("rubber", [x + 0.02, 1.88, s * 0.93], [x + 0.06, 1.88, s * 0.7], 0.1, 8);
    k.keep("cab2", x - 0.19, x + 0.19, 1.43, 2.14, ...ord(z - 0.19, z + 0.19), 18);
  });
}

/** The low steel cab: the raked split windscreen, the small door windows with their vent panes, the roof's lamps. Returns the roof's front edge. */
function cab(k: Kit, X: (u: number) => number): number {
  const { hw, y0, belt, s0, s1, top } = CAB;
  const xr = X(CAB.u1);
  // the sides lean in evenly from the belt to the windscreen's head
  const lean = (y: number): number => hw - (0.08 * (y - belt)) / (s1 - belt);
  const L: Level[] = [
    { y: y0, xf: X(2.25), xr, hw, rf: 0.12, rr: 0.05 },
    { y: belt, xf: X(2.25), xr, hw, rf: 0.12, rr: 0.05 },
    { y: s0, xf: X(2.26), xr, hw: lean(s0), rf: 0.13, rr: 0.05 },
    { y: s1, xf: X(2.46), xr, hw: lean(s1), rf: 0.13, rr: 0.05 },
    { y: 2.885, xf: X(2.51), xr, hw: 0.89, rf: 0.13, rr: 0.06 },
    { y: 2.935, xf: X(2.58), xr: xr + 0.03, hw: 0.82, rf: 0.12, rr: 0.06 },
    { y: top, xf: X(2.72), xr: xr + 0.12, hw: 0.66, rf: 0.1, rr: 0.06 },
  ];
  k.m.scope("cab", () => {
    shell(k, L, ["cab"]);
    // the windscreen: two flat panes in a black rubber, rounded at the outer corners
    const pane = (s: number, g: number): Array<[number, number]> => [[s * (0.02 - g), s0 + 0.03 - g], [s * (0.72 + g), s0 + 0.03 - g], [s * (0.8 + g), s0 + 0.09], [s * (0.76 + g), s1 - 0.1], [s * (0.69 + g), s1 - 0.03 + g], [s * (0.02 - g), s1 - 0.03 + g]];
    for (const s of [-1, 1]) {
      frontPanel(k, "seam", L, pane(s, 0.018), 0.004, 0.02);
      frontPanel(k, "glass", L, pane(s, 0), 0.012);
      // the wiper hung from the header
      const wx = (y: number): number => X(2.26) - (0.2 * (y - s0)) / (s1 - s0) + 0.03;
      k.rod("trim", [wx(s0 + 0.02), s0 + 0.02, s * 0.2], [wx(s1 - 0.16), s1 - 0.16, s * 0.42], 0.011, 4);
    }
    k.pane("front", [X(2.46), X(2.26)], [s0, s1], [-0.78, 0.78]);
    // the blue swept over the cab's foot, up towards the cowl
    for (const s of [-1, 1]) {
      const wave: Array<[number, number]> = [[3.28, 1.115], [3.28, 1.16], [2.95, 1.21], [2.66, 1.34], [2.4, 1.52], [2.4, 1.115]];
      sidePanelOn(k, "cab2", L, s, wave.map(([u, y]): [number, number] => [X(u), y]), 0, 0.006, 0.02);
      // the door's window: the vent pane ahead of its post, the drop glass with its rounded rear corner
      const front = (y: number): number => 2.43 + (0.13 * (y - belt)) / (s1 - belt);
      const [w0, w1] = [belt + 0.03, 2.63];
      sidePanelOn(k, "seam", L, s, [[X(3.2), w0 - 0.02], [X(front(w0) - 0.02), w0 - 0.02], [X(front(w1) - 0.01), w1 + 0.02], [X(3.13), w1 + 0.02], [X(3.2), w1 - 0.06]], 0, 0.004, 0.02);
      sidePanelOn(k, "glass", L, s, [[X(2.62), w0], [X(front(w0)), w0], [X(front(w1)), w1], [X(2.65), w1]]);
      sidePanelOn(k, "glass", L, s, [[X(3.18), w0], [X(2.65), w0], [X(2.68), w1], [X(3.12), w1], [X(3.18), w1 - 0.07]]);
      if (s > 0) k.pane("side", [X(3.18), X(2.46)], [w0, w1], [-hw, hw], 34);
      // the door's edges, hinges, handle and grab rail
      const line = (u0: number, u1: number, a: number, b: number): void => sidePanelOn(k, "seam", L, s, [[X(u1), a], [X(u0), a], [X(u0), b], [X(u1), b]], 0, 0.01, 0.02);
      line(2.405, 2.417, 1.14, belt - 0.02);
      line(3.23, 3.242, 1.14, belt - 0.02);
      line(2.417, 3.23, 1.128, 1.14);
      for (const y of [1.3, 1.78]) k.blk("steel", X(2.45), X(2.37), y, y + 0.06, ...ord(s * (hw - 0.01), s * (hw + 0.022)));
      k.blk("chrome", X(3.2), X(3.05), 1.8, 1.84, ...ord(s * (hw - 0.01), s * (hw + 0.035)));
      k.rod("chrome", [X(3.29), 1.35, s * (hw + 0.05)], [X(3.29), 2.45, s * (hw + 0.04)], 0.016, 4);
      for (const y of [1.35, 2.45]) k.blk("chrome", X(3.305), X(3.275), y - 0.015, y + 0.015, ...ord(s * 0.95, s * (hw + 0.055)));
    }
    k.endPanel("seam", -1, xr, -0.5, 0.5, 2.1, 2.62, 0.006, 0.02);
    k.endPanel("glass", -1, xr, -0.47, 0.47, 2.13, 2.59, 0.014, 0.02);
    // the bullet lamps over the windscreen, one at each corner and three in the middle; the horn and the beacon
    for (const z of [-0.74, -0.2, 0, 0.2, 0.74]) {
      k.cylX("marker", X(2.66), X(2.52), 2.945, z, 0.045, 6);
    }
    k.cylX("chrome", X(3.18), X(2.74), 3.0, 0.42, 0.045, 8);
    k.blk("trim", X(3.05), X(2.95), 2.93, 2.98, 0.39, 0.45);
    k.cylY("trim", X(2.98), 0, 2.94, 3.0, 0.08, 8);
    k.cylY("marker", X(2.98), 0, 3.0, 3.12, 0.065, 8);
  });
  return X(2.51);
}

/** The West Coast mirror: a tall head in a tube loop braced to the door, a lamp and a round mirror below it. */
function mirror(k: Kit, X: (u: number) => number, s: number): void {
  k.m.scope("mirrors", () => {
    const x = X(2.45);
    const [za, zb] = [s * 0.93, s * 1.53];
    k.rod("chrome", [X(2.55), 2.78, za], [x, 2.84, zb], 0.014, 4);
    k.rod("chrome", [X(2.45), 2.0, s * 0.98], [x, 2.02, zb], 0.014, 4);
    k.rod("chrome", [x, 2.83, zb], [x, 2.03, zb], 0.014, 4);
    const [z0, z1] = ord(s * 1.42, s * 1.635);
    k.blk("cab2", x - 0.035, x + 0.045, 2.2, 2.72, z0, z1);
    k.endPanel("glass", -1, x - 0.035, z0 + 0.012, z1 - 0.012, 2.215, 2.705, 0.01, 0.015);
    k.cylX("chrome", x - 0.02, x + 0.03, 2.1, s * 1.53, 0.07, 8);
    k.cylX("marker", x + 0.0, x + 0.08, 2.0, s * 1.46, 0.035, 6);
  });
}

/** The silencer and its stack behind the cab, the pipe's tip bent back. */
function stack(k: Kit, X: (u: number) => number, s: number): void {
  k.m.scope("stacks", () => {
    const [x, z] = [X(3.5), s * 1.05];
    k.cylY("steel", x, z, 1.2, 2.55, 0.135, 10);
    underside(k, "steel", ngon(10, 0.135, Math.PI / 10, x, z), 1.2);
    k.cylY("chrome", x, z, 2.54, 2.61, 0.1, 8);
    for (const y of [1.5, 2.2]) k.cylY("chrome", x, z, y, y + 0.035, 0.143, 10);
    k.m.rod("chrome", [x, 2.6, z], [x, 3.62, z], 0.068, 8, false);
    k.m.rod("chrome", [x, 3.6, z], [x - 0.07, 3.81, z + s * 0.02], 0.067, 8, false);
    k.rod("chrome", [x - 0.065, 3.795, z + s * 0.02], [x - 0.23, 3.955, z + s * 0.06], 0.066, 8);
    // the brackets on the cab's back wall, the pipe down to the engine
    for (const y of [1.55, 2.32]) k.blk("trim", x - 0.03, X(3.31), y, y + 0.05, ...ord(s * 0.86, s * 0.94));
    k.rod("steel", [x, 1.22, z], [x + 0.12, 0.98, s * 0.4], 0.06, 6);
    k.keep("steel", x - 0.13, x + 0.13, 1.2, 2.55, ...ord(z - 0.12, z + 0.12), 22);
    k.keep("chrome", x - 0.07, x + 0.07, 2.55, 3.95, ...ord(z - 0.06, z + 0.06), 14);
  });
}
