// The Ford Transit Mk1 panel van's own shell (docs/models/world-trucks.md), drawn
// for the world truck kit in place of its generic `vanCab` (CabSpec.transitShell):
// the short bonnet and its upright face - the headlamps in pods at the very
// corners, the dark band with the FORD letters, the wide silver grille with its
// slots wrapping round under the lamps, the indicators below the lamps, the
// chrome bumper - the raked windscreen wrapping round its corners, the cab doors
// with their quarter lights, the blank panel sides with the nearside load door,
// the belt crease and the drip rails, the round wheel arches with their lips,
// the twin rear doors with their windows, the tall tail lamps on the rear
// corners and the split chrome rear bumper. Measured on the photographs in
// assets/ford-transit-mk1/ (SOURCES.md).
//
// Axes as every road vehicle's: metres, +X forward, +Y up, +Z right; the kit's
// place gives the nose's x (`ox`, the bumper's face) and the front axle.

import type { Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { Kit, at, axleY, fender, frontPanel, ord, sidePanelOn, sweepR, type CabPlace, type CabResult, type CabSpec, type Level } from "./truckKit.ts";

/** Points on each front corner of the plan (the rear corners are a chamfer). */
const FRONT_N = 4;

/** A level's plan, wound like the kit's shells: the left front corner from the face to the side, the rear corners, the right front corner back to the face. */
function plan(l: Level): Ring {
  const pts: Ring = [];
  const corner = (cx: number, cz: number, r: number, a0: number, n: number): void => {
    for (let i = 0; i <= n; i++) {
      const a = a0 + (i / n) * (Math.PI / 2);
      pts.push([cx + r * Math.cos(a), cz - r * Math.sin(a)]);
    }
  };
  corner(l.xf - l.rf, -(l.hw - l.rf), l.rf, 0, FRONT_N);
  corner(l.xr + l.rr, -(l.hw - l.rr), l.rr, Math.PI / 2, 1);
  corner(l.xr + l.rr, l.hw - l.rr, l.rr, Math.PI, 1);
  corner(l.xf - l.rf, l.hw - l.rf, l.rf, 1.5 * Math.PI, FRONT_N);
  return pts;
}

/** Index pairs of the front corners' segments, k-th from the face (0) to the side (FRONT_N - 1), per side (-1 left, +1 right). */
const frontSeg = (s: number, k: number): [number, number] => (s < 0 ? [k, k + 1] : [2 * FRONT_N + 5 - k, 2 * FRONT_N + 4 - k]);
/** The rear corner's chamfer, per side. */
const rearSeg = (s: number): [number, number] => (s < 0 ? [FRONT_N + 1, FRONT_N + 2] : [FRONT_N + 3, FRONT_N + 4]);

/** A closed loft through the levels, bottom to top. */
function loftShell(k: Kit, mat: string, L: readonly Level[]): void {
  k.m.cap(mat, plan(L[0]!), L[0]!.y, false);
  for (let i = 0; i + 1 < L.length; i++) k.m.loft(mat, plan(L[i]!), L[i]!.y, plan(L[i + 1]!), L[i + 1]!.y, i + 2 === L.length);
}

/** The plan at height y: the levels' rings interpolated point by point, as the loft draws them. */
function ringAt(L: readonly Level[], y: number): Ring {
  let i = 0;
  while (i + 2 < L.length && y > L[i + 1]!.y) i++;
  const a = plan(L[i]!);
  const b = plan(L[i + 1]!);
  const t = (y - L[i]!.y) / (L[i + 1]!.y - L[i]!.y);
  return a.map(([x, z], j) => [x + (b[j]![0] - x) * t, z + (b[j]![1] - z) * t]);
}

/** A panel on the segment i-j of the plan between heights y0 and y1, `proud` out of the surface, `depth` into it. */
function facet(k: Kit, mat: string, L: readonly Level[], [i, j]: [number, number], y0: number, y1: number, proud = 0.01, depth = 0.025): void {
  const r0 = ringAt(L, y0);
  const r1 = ringAt(L, y1);
  const a = r0[i]!;
  const b = r0[j]!;
  // the outward normal in plan, away from the plan's middle
  const mx = (a[0] + b[0]) / 2;
  const mz = (a[1] + b[1]) / 2;
  let nx = b[1] - a[1];
  let nz = -(b[0] - a[0]);
  const len = Math.hypot(nx, nz);
  nx /= len;
  nz /= len;
  const cx = r0.reduce((s, p) => s + p[0], 0) / r0.length;
  if (nx * (mx - cx) + nz * mz < 0) {
    nx = -nx;
    nz = -nz;
  }
  const p = (q: readonly [number, number], y: number): Vec3 => [q[0] + nx * proud, y, q[1] + nz * proud];
  k.slab(mat, [p(a, y0), p(b, y0), p(r1[j]!, y1), p(r1[i]!, y1)], [-nx * depth, 0, -nz * depth]);
}

/** A strip on the side s between x0..x1 and y0..y1, cut at the levels so it follows the shell's lean. */
function sideStrip(k: Kit, mat: string, L: readonly Level[], s: number, x0: number, x1: number, y0: number, y1: number, proud = 0.008, depth = 0.025): void {
  const ys = [y0, ...L.map((l) => l.y).filter((y) => y > y0 + 0.005 && y < y1 - 0.005), y1];
  for (let i = 0; i + 1 < ys.length; i++) sidePanelOn(k, mat, L, s, [[x0, ys[i]!], [x1, ys[i]!], [x1, ys[i + 1]!], [x0, ys[i + 1]!]], 0, proud, depth);
}

/**
 * The letters F, O, R, D in strokes on the face (a plane facing +x at fx(y)), between y0 and y1,
 * centred at `us`: across the face as one reads it from ahead, left to right (u = -z).
 */
function fordLetters(k: Kit, fx: (y: number) => number, us: readonly number[], y0: number, y1: number): void {
  const w = 0.07;
  const t = 0.015;
  const ym = (y0 + y1) / 2;
  const P = 0.024;
  const bar = (u0: number, u1: number, a: number, b: number): void => frontPanel(k, "chrome", [{ y: a, xf: fx(a), xr: 0, hw: 1, rf: 0, rr: 0 }, { y: b, xf: fx(b), xr: 0, hw: 1, rf: 0, rr: 0 }], [[-u1, a], [-u0, a], [-u0, b], [-u1, b]], P, 0.02);
  const [f, o, r, d] = us as [number, number, number, number];
  // F
  bar(f - w / 2, f - w / 2 + t, y0, y1);
  bar(f - w / 2 + t, f + w / 2, y1 - t, y1);
  bar(f - w / 2 + t, f + w / 2 - 0.015, ym - t / 2, ym + t / 2);
  // O
  bar(o - w / 2, o - w / 2 + t, y0, y1);
  bar(o + w / 2 - t, o + w / 2, y0, y1);
  bar(o - w / 2 + t, o + w / 2 - t, y0, y0 + t);
  bar(o - w / 2 + t, o + w / 2 - t, y1 - t, y1);
  // R: the stem, the bowl, the leg
  bar(r - w / 2, r - w / 2 + t, y0, y1);
  bar(r - w / 2 + t, r + w / 2 - t, y1 - t, y1);
  bar(r - w / 2 + t, r + w / 2 - t, ym - t / 2, ym + t / 2);
  bar(r + w / 2 - t, r + w / 2, ym - t / 2, y1);
  k.slab("chrome", [[fx(y0) + P, y0, -(r + w / 2 - t)], [fx(y0) + P, y0, -(r + w / 2)], [fx(ym) + P, ym, -r], [fx(ym) + P, ym, -(r - t)]], [-0.02, 0, 0]);
  // D
  bar(d - w / 2, d - w / 2 + t, y0, y1);
  bar(d - w / 2 + t, d + w / 2 - 0.02, y0, y0 + t);
  bar(d - w / 2 + t, d + w / 2 - 0.02, y1 - t, y1);
  bar(d + w / 2 - t, d + w / 2, y0 + 0.015, y1 - 0.015);
}

/**
 * The Transit Mk1's whole body from its bumper to its rear doors, for the kit's
 * van cab slot. `c` gives its width, floor, roof, windscreen and rake, `length`
 * the shell from the face to the rear wall.
 */
export function transitMk1Shell(k: Kit, c: CabSpec, p: CabPlace, rearAxle: number | null): CabResult {
  const m = k.m;
  const ox = p.ox;
  const hw = c.width / 2;
  const xN = ox - 0.06;
  const x0 = xN - c.length;
  const fl = c.floor;
  const ay = axleY(p.r);
  const Ra = sweepR(p.r, p.w) + 0.01;
  const yb = ay + Ra + 0.025;
  const yt = yb + 0.005;
  const [s0, s1] = c.screen;
  const bonnet = c.bonnet?.length ?? 0.67;
  const xS0 = xN - bonnet;
  const xS1 = xS0 - c.rake;
  const arches = [p.wheelX, ...(rearAxle !== null ? [rearAxle] : [])];
  // where an arch meets the body's bottom (the angle off the horizontal)
  const as = Math.asin(Math.max(0, Math.min(1, (fl - ay) / Ra)));
  const archEnd = (ax: number, s: number): number => ax + s * Ra * Math.cos(as);

  // ---- the upper shell: the face, the bonnet, the windscreen, the roof
  const L: Level[] = [
    { y: yb, xf: xN, xr: x0, hw, rf: 0.2, rr: 0.07 },
    { y: 1.03, xf: xN - 0.012, xr: x0, hw, rf: 0.2, rr: 0.07 },
    { y: 1.1, xf: xN - 0.075, xr: x0, hw: hw - 0.004, rf: 0.2, rr: 0.07 },
    { y: s0, xf: xS0, xr: x0, hw: hw - 0.012, rf: 0.14, rr: 0.07 },
    { y: s1, xf: xS1, xr: x0, hw: hw - 0.05, rf: 0.07, rr: 0.07 },
    { y: c.top - 0.045, xf: xS1 - 0.14, xr: x0 + 0.02, hw: hw - 0.085, rf: 0.07, rr: 0.06 },
    { y: c.top, xf: xS1 - 0.3, xr: x0 + 0.08, hw: hw - 0.17, rf: 0.06, rr: 0.05 },
  ];
  // the lower front and rear, cut round the arches
  const F: Level[] = [
    { y: fl, xf: xN - 0.03, xr: archEnd(p.wheelX, 1), hw, rf: 0.2, rr: 0.02 },
    { y: yt, xf: xN, xr: archEnd(p.wheelX, 1), hw, rf: 0.2, rr: 0.02 },
  ];
  const lastArch = arches[arches.length - 1]!;
  const R: Level[] = [
    { y: fl, xf: archEnd(lastArch, -1), xr: x0 + 0.02, hw, rf: 0.02, rr: 0.07 },
    { y: yt, xf: archEnd(lastArch, -1), xr: x0, hw, rf: 0.02, rr: 0.07 },
  ];
  // the face from the bottom up (the front piece below the shell)
  const Lf: Level[] = [F[0]!, ...L];
  const fx = (y: number): number => at(Lf, y, (l) => l.xf);
  m.scope("body", () => {
    loftShell(k, "cab", L);
    loftShell(k, "cab", F);
    loftShell(k, "cab", R);
    // between the arches, and the arches' crowns over the wheels
    for (let i = 0; i + 1 < arches.length; i++) k.blk("cab", archEnd(arches[i + 1]!, 1), archEnd(arches[i]!, -1), fl, yt, -hw, hw);
    const n = 9;
    for (const ax of arches) {
      for (let i = 0; i < n; i++) {
        const a = as + ((Math.PI - 2 * as) * i) / n;
        const b = as + ((Math.PI - 2 * as) * (i + 1)) / n;
        const q: Ring = [[ax + Ra * Math.cos(a), ay + Ra * Math.sin(a)], [ax + Ra * Math.cos(b), ay + Ra * Math.sin(b)], [ax + Ra * Math.cos(b), yt], [ax + Ra * Math.cos(a), yt]];
        m.sweep("cab", "z", q, -hw, q, hw);
      }
      // the arch's lip, standing out of the side
      const d = (as * 180) / Math.PI;
      for (const s of [-1, 1]) fender(k, "cab", ax, ay, Ra, Ra + 0.045, d, 180 - d, ...ord(s * (hw - 0.03), s * (hw + 0.016)));
    }
  });

  // ---- the face
  m.scope("face", () => {
    // the dark band with the FORD letters under the bonnet's edge
    frontPanel(k, "grille", Lf, [[-0.7, 0.8], [0.7, 0.8], [0.7, 0.935], [-0.7, 0.935]], 0.012);
    fordLetters(k, fx, [-0.42, -0.14, 0.14, 0.42], 0.835, 0.9);
    // the silver grille, wrapping round the corners under the lamps, and its slots
    const g0 = 0.5;
    const g1 = 0.8;
    const h0 = at(Lf, g0, (l) => l.hw - l.rf);
    const h1 = at(Lf, g1, (l) => l.hw - l.rf);
    frontPanel(k, "alloy", Lf, [[-h0, g0], [h0, g0], [h1, g1], [-h1, g1]], 0.012);
    for (const s of [-1, 1]) for (let j = 0; j < FRONT_N; j++) facet(k, "alloy", Lf, frontSeg(s, j), g0, g1, 0.012);
    for (let i = 0; i < 5; i++) {
      const y = g0 + 0.035 + i * 0.05;
      frontPanel(k, "grille", Lf, [[-0.64, y], [0.64, y], [0.64, y + 0.028], [-0.64, y + 0.028]], 0.022, 0.02);
      // the slots go on round the corner, behind the indicator
      for (const s of [-1, 1]) for (let j = 2; j < FRONT_N; j++) facet(k, "grille", Lf, frontSeg(s, j), y, y + 0.028, 0.022, 0.02);
    }
    // the slots' upright dividers
    for (let i = -5; i <= 5; i++) frontPanel(k, "alloy", Lf, [[i * 0.116 - 0.008, g0 + 0.03], [i * 0.116 + 0.008, g0 + 0.03], [i * 0.116 + 0.008, g1 - 0.03], [i * 0.116 - 0.008, g1 - 0.03]], 0.03, 0.02);
    // the head lamps in their pods at the corners, the indicators under them
    for (const s of [-1, 1]) {
      const z = s * 0.835;
      const ly = 0.94;
      const x = fx(ly) - 0.01;
      k.cylX("cab", x - 0.14, x + 0.06, ly, z, 0.125, 16);
      k.cylX("trim", x + 0.044, x + 0.066, ly, z, 0.117, 16);
      k.cylX("chrome", x + 0.05, x + 0.075, ly, z, 0.108, 16);
      k.cylX("lampHead", x + 0.06, x + 0.085, ly, z, 0.09, 14);
      const iy = 0.645;
      k.cylX("lampAmber", fx(iy) - 0.02, fx(iy) + 0.035, iy, s * 0.8, 0.045, 10);
    }
    // the chrome bumper, round the corners
    const b0 = 0.38;
    const b1 = 0.5;
    k.blk("chrome", xN - 0.03, ox - 0.005, b0, b1, -(hw - 0.2), hw - 0.2);
    for (const s of [-1, 1]) for (let j = 0; j < FRONT_N; j++) facet(k, "chrome", F, frontSeg(s, j), b0, b1, 0.055 - j * 0.008, 0.09);
    k.endPanel("plate", 1, ox - 0.005, -0.25, 0.25, b0 + 0.015, b1 - 0.015, 0.008);
  });
  k.keep("alloy", xN - 0.03, xN + 0.012, 0.5, 0.8, -hw + 0.12, hw - 0.12);
  k.keep("chrome", xN - 0.03, ox, 0.38, 0.5, -hw + 0.02, hw - 0.02, 30);

  // ---- the windscreen, wrapping round its corners, and the wipers
  m.scope("windscreen", () => {
    const w0 = s0 + 0.03;
    const w1 = s1 - 0.03;
    const h0 = at(L, w0, (l) => l.hw - l.rf);
    const h1 = at(L, w1, (l) => l.hw - l.rf);
    frontPanel(k, "glass", L, [[-h0, w0], [h0, w0], [h1, w1], [-h1, w1]], 0.01);
    for (const s of [-1, 1]) for (let j = 0; j < FRONT_N - 1; j++) facet(k, "glass", L, frontSeg(s, j), w0, w1, 0.01);
    const wy = w0 + 0.03;
    for (const [za, zb] of [[-0.7, -0.12], [0.06, 0.64]] as const) k.rod("trim", [fx(wy) + 0.018, wy, za], [fx(wy + 0.02) + 0.018, wy + 0.02, zb], 0.011, 4);
  });

  // ---- the sides: cab doors and their windows, the load door, creases, drip rails
  const pillar = (y: number): number => at(L, y, (l) => l.xf - l.rf);
  const wy0 = s0 + 0.03;
  const wy1 = s1 - 0.06;
  const doorRear = ox - 1.86;
  m.scope("sides", () => {
    for (const s of [-1, 1]) {
      // the cab door's window, its quarter light's post
      const f0 = pillar(wy0) - 0.045;
      const f1 = pillar(wy1) - 0.03;
      sidePanelOn(k, "glass", L, s, [[doorRear + 0.08, wy0], [f0, wy0], [f1, wy1], [doorRear + 0.08, wy1]], 0, 0.008);
      sidePanelOn(k, "trim", L, s, [[f0 - 0.26, wy0], [f0 - 0.23, wy0], [f1 - 0.23, wy1], [f1 - 0.26, wy1]], 0, 0.014, 0.02);
      // the door's seams: the front edge rising from the arch, the rear edge to the drip rail
      const df = pillar(wy0) + 0.0;
      const archTop = (x: number): number => ay + Math.sqrt(Math.max(0, Ra * Ra - (x - p.wheelX) ** 2));
      sideStrip(k, "seam", L, s, df - 0.012, df, Math.max(fl + 0.05, archTop(df) + 0.05), wy0 - 0.01, 0.005, 0.02);
      sideStrip(k, "seam", L, s, doorRear - 0.006, doorRear + 0.006, fl + 0.06, s1 + 0.02, 0.005, 0.02);
      sideStrip(k, "chrome", L, s, doorRear + 0.12, doorRear + 0.26, 1.1, 1.135, 0.02, 0.03);
      // the belt crease the whole length, the swage between the arches
      sideStrip(k, "cab", L, s, x0 + 0.07, xN - 0.21, 1.035, 1.06, 0.012, 0.03);
      if (arches.length > 1) sideStrip(k, "cab", L, s, archEnd(lastArch, 1) + 0.06, archEnd(p.wheelX, -1) - 0.06, 0.645, 0.665, 0.01, 0.03);
      // the drip rail over the doors and along the roof
      const dy = s1 + 0.05;
      sideStrip(k, "cab", L, s, x0 + 0.1, pillar(dy) + 0.02, dy, dy + 0.025, 0.02, 0.035);
    }
    // the nearside (left) load door: its seams and handle
    const l0 = ox - 2.92;
    const l1 = ox - 1.98;
    sideStrip(k, "seam", L, -1, l1 - 0.012, l1, fl + 0.06, s1 + 0.02, 0.005, 0.02);
    sideStrip(k, "seam", L, -1, l0, l0 + 0.012, fl + 0.06, s1 + 0.02, 0.005, 0.02);
    sideStrip(k, "seam", L, -1, l0, l1, s1 + 0.005, s1 + 0.02, 0.005, 0.02);
    sideStrip(k, "chrome", L, -1, l1 - 0.2, l1 - 0.06, 1.1, 1.135, 0.02, 0.03);
  });

  // ---- the rear: twin doors and their windows, tail lamps on the corners, the split bumper
  m.scope("rear", () => {
    const ds = 0.79;
    k.endPanel("seam", -1, x0, -0.007, 0.007, fl + 0.05, s1, 0.005, 0.02);
    for (const s of [-1, 1]) {
      k.endPanel("seam", -1, x0, ...ord(s * ds, s * (ds + 0.014)), fl + 0.05, s1, 0.005, 0.02);
      k.endPanel("glass", -1, x0, ...ord(s * 0.07, s * 0.72), 1.24, 1.78, 0.008);
      // the tail lamp: the indicator over the tail lamp, the reflector by the bumper
      k.endPanel("trim", -1, x0, ...ord(s * 0.802, s * 0.912), 0.645, 1.085, 0.012, 0.03);
      k.endPanel("lampAmber", -1, x0, ...ord(s * 0.815, s * 0.9), 0.95, 1.07, 0.026, 0.03);
      k.endPanel("lampTail", -1, x0, ...ord(s * 0.815, s * 0.9), 0.66, 0.94, 0.026, 0.03);
      k.endPanel("reflector", -1, x0, ...ord(s * 0.8, s * 0.9), 0.53, 0.59, 0.012);
      // the bumper's half, round the corner
      k.blk("chrome", x0 - 0.06, x0 + 0.02, 0.37, 0.48, ...ord(s * 0.3, s * (hw - 0.07)));
      facet(k, "chrome", R, rearSeg(s), 0.37, 0.48, 0.055, 0.08);
      k.blk("chrome", x0 + 0.06, x0 + 0.24, 0.37, 0.48, ...ord(s * (hw - 0.02), s * (hw + 0.04)));
    }
    k.endPanel("seam", -1, x0, -ds, ds, s1 - 0.015, s1, 0.005, 0.02);
    k.endPanel("chrome", -1, x0, 0.03, 0.15, 1.1, 1.135, 0.02, 0.03);
    k.endPanel("plate", -1, x0, -0.25, 0.25, 0.36, 0.47, 0.012);
    // the exhaust's tail pipe under the offside
    k.cylX("chassis", x0 - 0.04, x0 + 0.6, 0.27, 0.5, 0.025, 6);
  });
  k.keep("chrome", x0 - 0.06, x0, 0.37, 0.48, -hw + 0.05, hw - 0.05, 30);

  // ---- the wing mirrors on their stalks
  m.scope("mirrors", () => {
    for (const s of [-1, 1]) {
      const x = ox - 0.72;
      k.rod("chrome", [x, 1.25, s * 0.86], [x + 0.03, 1.42, s * 1.05], 0.012, 5);
      k.blk("trim", x + 0.01, x + 0.05, 1.37, 1.47, ...ord(s * 1.01, s * 1.12));
      k.blk("glass", x - 0.005, x + 0.012, 1.38, 1.46, ...ord(s * 1.02, s * 1.11));
    }
  });

  // ---- what the low detail keeps: the lower body round the arches, the body to the belt, the bonnet, the cab and van box
  k.keep("cab", archEnd(p.wheelX, 1), xN, fl, yt, -hw, hw, 25);
  for (let i = 0; i + 1 < arches.length; i++) k.keep("cab", archEnd(arches[i + 1]!, 1), archEnd(arches[i]!, -1), fl, yt, -hw, hw, 25);
  k.keep("cab", x0, archEnd(lastArch, -1), fl, yt, -hw, hw, 25);
  k.keep("cab", x0, xN, yb, 1.08, -hw, hw);
  k.keep("cab", x0, xN - 0.35, 1.08, s0 - 0.02, -hw + 0.01, hw - 0.01, 15);
  k.keep("cab", x0, (xS0 + xS1) / 2, 1.08, c.top, -hw + 0.03, hw - 0.03);
  k.lastShell = k.boxes.length - 1;
  // the windows on that box at low detail
  const hs = at(L, s0 + 0.03, (l) => l.hw - l.rf);
  k.pane("front", [at(L, s0 + 0.03, (l) => l.xf), at(L, s1 - 0.03, (l) => l.xf)], [s0 + 0.03, s1 - 0.03], [-hs, hs]);
  k.pane("side", [doorRear + 0.08, pillar(wy0) - 0.045], [wy0, wy1], [-hw, hw], 20);
  return { back: x0, top: c.top, hw, front: ox, steps: x0, roof: L[L.length - 1]!.xf, drewOwnBody: true };
}
