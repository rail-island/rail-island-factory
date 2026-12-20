// The Iveco Daily's own shell (sixth generation, 2014; docs/models/world-trucks.md):
// the panel van with its high roof and the chassis cab of the dropside, drawn on
// the world truck kit's `dailyShell` hook in place of the generic `vanCab`. The
// measurements come from the photographs in assets/iveco-daily/ (SOURCES.md):
// the 35S13 MWB van side and front, the Mk6 front three-quarter, the rear, the
// 35-150 chassis cab.
//
// Lengths below are `u`, metres back from the nose (the front bumper's face);
// heights metres above the road. The shell is lofted between levels of a plan
// rounded at the front (big corners: the Daily's face is narrower than its body)
// and square at the rear; the lamps, the grille and the glass are laid on that
// surface (`skin`), a centimetre proud, so nothing flickers.

import type { Vec3 } from "./meshCore.ts";
import type { Ring } from "./meshBuilder.ts";
import { axleY, fender, frontPanel, ord, sweepR, type CabPlace, type CabResult, type CabSpec, type Kit, type Level } from "./truckKit.ts";

/** The front corners' arc in segments. */
const SEG = 6;

/** The level at height y: the levels' fields linear between them (the loft's own surface). */
function levelAt(L: readonly Level[], y: number): Level {
  let i = 0;
  while (i + 2 < L.length && y > L[i + 1]!.y) i++;
  const a = L[i]!;
  const b = L[i + 1]!;
  const t = (y - a.y) / (b.y - a.y);
  const f = (g: (l: Level) => number): number => g(a) + (g(b) - g(a)) * t;
  return { y, xf: f((l) => l.xf), xr: f((l) => l.xr), hw: f((l) => l.hw), rf: f((l) => l.rf), rr: f((l) => l.rr) };
}

/**
 * The right half of a level's plan, (x, z), from the front's centre round the
 * front corner and along the side to the rear's centre: index 0 the nose's
 * centre, 1 where the front corner starts, 1 + SEG where the side starts,
 * 2 + SEG where the rear corner starts.
 */
function half(l: Level): Array<[number, number]> {
  const pts: Array<[number, number]> = [[l.xf, 0]];
  for (let i = 0; i <= SEG; i++) {
    const a = (i / SEG) * (Math.PI / 2);
    pts.push([l.xf - l.rf + l.rf * Math.cos(a), l.hw - l.rf + l.rf * Math.sin(a)]);
  }
  pts.push([l.xr + l.rr, l.hw], [l.xr, l.hw - l.rr], [l.xr, 0]);
  return pts;
}

/** The whole plan, wound as the kit's rings (front, the -z side, the rear, the +z side). */
function ring(l: Level): Ring {
  const h = half(l);
  const left = h.map(([x, z]): [number, number] => [x, -z]);
  const right = h.slice(1, -1).reverse();
  return [...left, ...right];
}

/** A lofted shell between the levels, closed below and above (no low-detail mass: the caller keeps its own). */
function loft(k: Kit, mat: string, L: readonly Level[]): void {
  k.m.cap(mat, ring(L[0]!), L[0]!.y, false);
  for (let i = 0; i + 1 < L.length; i++) k.m.loft(mat, ring(L[i]!), L[i]!.y, ring(L[i + 1]!), L[i + 1]!.y, i + 2 === L.length);
}

/** The surface point at height y and plan parameter p (along `half`), side s. */
function surf(L: readonly Level[], y: number, p: number, s: number): Vec3 {
  const h = half(levelAt(L, y));
  const i = Math.max(0, Math.min(h.length - 2, Math.floor(p)));
  const t = p - i;
  const a = h[i]!;
  const b = h[i + 1]!;
  return [a[0] + (b[0] - a[0]) * t, y, s * (a[1] + (b[1] - a[1]) * t)];
}

/**
 * A panel laid on the shell's surface, `proud` out of it: along the plan from
 * p0 to p1 on side s, from y0(t) to y1(t) (t 0..1 from p0 to p1), one slab a
 * facet of the plan, each sunk `depth` into the shell.
 */
function skin(k: Kit, mat: string, L: readonly Level[], s: number, p0: number, p1: number, y0: (t: number) => number, y1: (t: number) => number, proud = 0.012, depth = 0.03): void {
  const cuts = [p0];
  for (let i = Math.floor(p0) + 1; i < p1; i++) cuts.push(i);
  cuts.push(p1);
  for (let c = 0; c + 1 < cuts.length; c++) {
    const pa = cuts[c]!;
    const pb = cuts[c + 1]!;
    if (pb - pa < 1e-4) continue;
    const ta = (pa - p0) / (p1 - p0);
    const tb = (pb - p0) / (p1 - p0);
    const A0 = surf(L, y0(ta), pa, s);
    const B0 = surf(L, y0(tb), pb, s);
    const B1 = surf(L, y1(tb), pb, s);
    const A1 = surf(L, y1(ta), pa, s);
    const u: Vec3 = [B0[0] - A0[0], B0[1] - A0[1], B0[2] - A0[2]];
    const v: Vec3 = [A1[0] - A0[0], A1[1] - A0[1], A1[2] - A0[2]];
    let n: Vec3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    // outward: the plan's normal of the facet (its direction turned a right angle away from the centre)
    const out: Vec3 = [u[2] * s, 0, -u[0] * s];
    if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) n = [-n[0], -n[1], -n[2]];
    const len = Math.hypot(...n) || 1;
    n = [n[0] / len, n[1] / len, n[2] / len];
    const off = (q: Vec3): Vec3 => [q[0] + n[0] * proud, q[1] + n[1] * proud, q[2] + n[2] * proud];
    // the back face `depth` below the surface plus the panel's own proud: panels of different proud never share it
    const dd = 2 * proud + depth;
    k.slab(mat, [off(A0), off(B0), off(B1), off(A1)], [-n[0] * dd, -n[1] * dd, -n[2] * dd]);
  }
}

/** The plan parameter of a point z on the flat front (between the centre and the corner's start). */
const pz = (l: Level, z: number): number => Math.min(1, z / Math.max(0.01, l.hw - l.rf));

/** A constant height. */
const at = (y: number) => (): number => y;
/** A height from a at t = 0 to b at t = 1. */
const lerp = (a: number, b: number) => (t: number): number => a + (b - a) * t;

/**
 * The Iveco Daily: the van (its shell over both axles, the high roof) or the
 * chassis cab (a cab with its back wall, the frame behind it for the body).
 */
export function dailyShell(k: Kit, c: CabSpec, p: CabPlace, rearAxle: number | null): CabResult {
  const ox = p.ox;
  const X = (u: number): number => ox - u;
  const van = rearAxle !== null;
  const hw = c.width / 2 - 0.01;
  const back = c.length;
  const ay = axleY(p.r);
  const R = sweepR(p.r, p.w);
  const bottom = ay + R + 0.02;
  const uFront = ox - p.wheelX;
  const uRear = rearAxle === null ? null : ox - rearAxle;
  const [foot, head] = c.screen;
  const top = c.top;
  const xr = X(back);

  // --- the shell's levels: the face, the bonnet, the raked windscreen, the roof (high on the van)
  const lv = (y: number, uf: number, w: number, rf: number, rr = 0.06, ub = back): Level => ({ y, xf: X(uf), xr: X(ub), hw: w, rf, rr });
  const L: Level[] = [
    lv(bottom, 0.07, hw - 0.005, 0.36),
    lv(0.98, 0.08, hw, 0.35),
    lv(1.1, 0.12, hw, 0.34),
    lv(1.22, 0.2, hw, 0.33),
    lv(1.32, 0.34, hw, 0.31),
    lv(1.42, 0.62, hw, 0.28),
    lv(foot, 0.92, hw, 0.26),
    lv(head, 0.92 + c.rake, hw, 0.22),
  ];
  if (van) {
    L.push(lv(2.4, 1.72, hw, 0.26), lv(top - 0.07, 1.94, hw, 0.3), lv(top - 0.02, 2.12, hw - 0.04, 0.32, 0.08), lv(top, 2.32, hw - 0.1, 0.32, 0.08, back - 0.04));
  } else {
    L.push(lv(top - 0.1, 1.66, hw, 0.24), lv(top - 0.03, 1.85, hw - 0.04, 0.28, 0.08), lv(top, 2.05, hw - 0.12, 0.3, 0.08, back - 0.04));
  }
  loft(k, "cab", L);

  // --- the low detail: the lower band, the bonnet, the glasshouse (its windows), the bumper
  // (widths off the band's by an odd number of millimetres: the low detail insets its boxes in 4 mm steps)
  k.keep("cab", X(back), X(0.1), bottom, 1.32, -hw + 0.002, hw - 0.002);
  k.keep("cab", X(back), X(0.95), 1.32, top, -hw + 0.018, hw - 0.018);
  k.lastShell = k.boxes.length - 1;
  k.pane("front", [X(0.95), X(0.95 + c.rake)], [foot + 0.04, head - 0.04], [-hw + 0.25, hw - 0.25]);
  k.pane("side", [X(2.25), X(1.3)], [1.44, head - 0.03], [-hw, hw], 15);

  // --- below the shell: the white panel under the grille, the black bumper wrapping round to the arches
  const bumpU = Math.min(0.56, uFront - R - 0.03);
  const filler: Level[] = [lv(0.655, 0.085, hw - 0.012, 0.38, 0.06, bumpU - 0.01), lv(bottom + 0.015, 0.075, hw - 0.012, 0.37, 0.06, bumpU - 0.01)];
  loft(k, "cab", filler);
  const B: Level[] = [lv(0.22, 0.03, hw - 0.01, 0.42, 0.06, bumpU), lv(0.42, 0.0, hw + 0.004, 0.4, 0.06, bumpU), lv(0.66, 0.02, hw + 0.004, 0.39, 0.06, bumpU)];
  loft(k, "bumper", B);
  k.keep("bumper", X(bumpU), X(0), 0.22, 0.66, -hw, hw, 30);
  // the lower grille, the plate, the day-running lamps and fog lamps in their pods at the bumper's corners
  frontPanel(k, "grille", B.slice(1, 3), [[-0.46, 0.44], [0.46, 0.44], [0.5, 0.62], [-0.5, 0.62]], 0.012, 0.03);
  frontPanel(k, "plate", B.slice(0, 2), [[-0.26, 0.27], [0.26, 0.27], [0.26, 0.39], [-0.26, 0.39]], 0.012, 0.03);
  for (const s of [-1, 1]) {
    const b0 = levelAt(B, 0.5);
    skin(k, "grille", B, s, pz(b0, 0.56), 1 + SEG * 0.55, at(0.4), at(0.6), 0.01);
    skin(k, "lampHead", B, s, pz(b0, 0.6), 1 + SEG * 0.3, at(0.57), at(0.6), 0.02);
    skin(k, "chrome", B, s, 1 + SEG * 0.05, 1 + SEG * 0.35, at(0.44), at(0.53), 0.02);
  }

  // --- the face: the upper grille's smile between the lamps, the badge, the swept head lamps
  frontPanel(k, "grille", L.slice(0, 2), [[-0.64, 0.985], [0.64, 0.985], [0.64, 0.9], [0.4, 0.8], [-0.4, 0.8], [-0.64, 0.9]], 0.012, 0.03);
  for (let i = 0; i < 3; i++) {
    const y = 0.835 + i * 0.045;
    const w = 0.44 + i * 0.07;
    frontPanel(k, "trim", L.slice(0, 2), [[-w, y], [w, y], [w, y + 0.01], [-w, y + 0.01]], 0.02, 0.03);
  }
  frontPanel(k, "chrome", L.slice(1, 3), [[-0.24, 1.03], [0.24, 1.03], [0.24, 1.08], [-0.24, 1.08]], 0.012, 0.03);
  for (const s of [-1, 1]) {
    const l0 = levelAt(L, 1.1);
    // the grille's ends under the lamps, wrapping into the corners
    skin(k, "grille", L, s, pz(levelAt(L, 0.95), 0.64), 1 + SEG * 0.4, lerp(0.9, 0.93), at(0.985), 0.012);
    // the head lamp: from beside the grille round the corner, rising and narrowing back along the wing
    skin(k, "trim", L, s, pz(l0, 0.4), 1 + SEG + 0.02, lerp(0.995, 1.22), lerp(1.23, 1.34), 0.008);
    // its clear lens over the chrome reflectors, the two main lamps inboard, the indicator at the swept tip
    skin(k, "chrome", L, s, pz(l0, 0.43), 1 + SEG * 0.8, lerp(1.015, 1.18), lerp(1.21, 1.31), 0.016);
    skin(k, "lampHead", L, s, pz(l0, 0.46), 1 + SEG * 0.18, lerp(1.04, 1.08), lerp(1.17, 1.2), 0.022);
    skin(k, "lampHead", L, s, 1 + SEG * 0.25, 1 + SEG * 0.55, lerp(1.09, 1.13), lerp(1.2, 1.25), 0.022);
    skin(k, "lampAmber", L, s, 1 + SEG * 0.8, 1 + SEG + 0.012, lerp(1.19, 1.23), lerp(1.31, 1.33), 0.016);
  }

  // --- the windscreen wrapping into the corners in its black surround, the wipers
  for (const s of [-1, 1]) {
    skin(k, "trim", L, s, 0, 1 + SEG, at(foot - 0.03), at(head + 0.02), 0.008);
    skin(k, "glass", L, s, 0.005, 1 + SEG * 0.7, at(foot + 0.02), at(head - 0.03), 0.018);
  }
  const wy = foot + 0.05;
  for (const z of [-0.62, 0.08]) {
    const a = surf(L, wy, pz(levelAt(L, wy), Math.abs(z)), Math.sign(z) || 1);
    const b = surf(L, wy, pz(levelAt(L, wy), Math.abs(z + 0.62)), Math.sign(z + 0.62) || 1);
    k.rod("trim", [a[0] + 0.03, wy + 0.01, z], [b[0] + 0.03, wy + 0.01, z + 0.62], 0.012, 4);
  }

  // --- the sides: the cab door's window in its black frame, the front quarter, the mirror, seams, handles
  const zs = hw;
  const glassSide = (mat: string, s: number, pts: Array<[number, number]>, proud: number): void =>
    k.slab(mat, pts.map(([u, y]): Vec3 => [X(u), y, s * (zs + proud)]), [0, 0, -s * (2 * proud + 0.03)]);
  // where the side starts going back at height y (behind the front corner)
  const sideFrom = (y: number): number => { const l = levelAt(L, y); return ox - (l.xf - l.rf) + 0.03; };
  for (const s of [-1, 1]) {
    const yTop = head - 0.02;
    // the A-pillar's foot: where the side starts at the windscreen's foot (the bonnet's slope ends there)
    const uA = sideFrom(foot);
    glassSide("trim", s, [[2.26, 1.4], [2.26, yTop + 0.02], [sideFrom(yTop + 0.02), yTop + 0.02], [uA, foot], [uA, 1.4]], 0.008);
    glassSide("glass", s, [[2.22, 1.43], [2.22, yTop - 0.02], [sideFrom(yTop - 0.02) + 0.03, yTop - 0.02], [uA + 0.05, foot + 0.02], [uA + 0.05, 1.43]], 0.016);
    // the black quarter under the mirror and the door's front seam down to the sill
    glassSide("trim", s, [[uA - 0.15, 1.395], [uA + 0.3, 1.395], [uA + 0.18, 1.26], [uA - 0.08, 1.26]], 0.008);
    glassSide("seam", s, [[1.05, 0.88], [1.075, 0.88], [1.075, 1.2], [1.05, 1.2]], 0.006);
    glassSide("seam", s, [[2.28, 0.88], [2.305, 0.88], [2.305, van ? 2.325 : head + 0.04], [2.28, van ? 2.325 : head + 0.04]], 0.006);
    glassSide("trim", s, [[2.08, 1.27], [2.2, 1.27], [2.2, 1.31], [2.08, 1.31]], 0.016);
    // the mirror on its arm: a tall black housing, its glass facing back
    const mx = X(1.32);
    const mz = s * (zs + 0.06);
    const [z0, z1] = ord(s * (zs + 0.08), s * (zs + 0.25));
    k.rod("trim", [X(1.36), 1.5, s * (zs - 0.01)], [mx, 1.55, mz + s * 0.04], 0.02, 6);
    k.rod("trim", [X(1.36), 1.78, s * (zs - 0.01)], [mx, 1.78, mz + s * 0.04], 0.02, 6);
    k.blk("trim", mx - 0.05, mx + 0.07, 1.44, 1.86, z0, z1);
    k.endPanel("glass", -1, mx - 0.05, z0 + 0.015, z1 - 0.015, 1.48, 1.74, 0.01, 0.02);
    k.endPanel("lampAmber", 1, mx + 0.07, s > 0 ? z1 - 0.05 : z0 + 0.015, s > 0 ? z1 - 0.015 : z0 + 0.05, 1.64, 1.67, 0.01, 0.02);
  }

  // --- the lower band and the black arch flares
  const band = 0.86;
  const bz = hw + 0.012;
  const arches = [uFront, ...(uRear !== null ? [uRear] : [])];
  let u = bumpU;
  for (const a of arches) {
    if (u < a - R - 0.01 && u > 0.6) k.mass("cab2", X(a - R), X(u), c.floor, band, -bz, bz, 25);
    u = a + R;
  }
  if (!van && back > u + 0.05) k.mass("cab2", X(back + 0.01), X(u), c.floor, band, -bz, bz, 25);
  if (van) {
    // behind the rear arch the band drops to the bumper's height at the rear corners, white above it
    k.mass("cab2", X(back - 0.28), X(u), c.floor, band, -bz, bz, 25);
    k.mass("cab2", X(back + 0.01), X(back - 0.28), c.floor, 0.66, -bz, bz, 25);
    k.blk("cab", X(back - 0.004), X(back - 0.27), 0.655, bottom + 0.015, -hw + 0.008, hw - 0.008);
  }
  for (const a of arches) for (const s of [-1, 1]) fender(k, "cab2", X(a), ay, R, R + 0.13, 0, 180, ...ord(s * (hw - 0.06), s * (hw + 0.018)));
  // the amber side markers on the band
  for (const s of [-1, 1]) for (const m of van ? [2.9, back - 0.4] : []) k.sidePanel("marker", s, bz, X(m + 0.04), X(m), 0.72, 0.76, 0.01, 0.02);

  if (van) vanBody(k, X, hw, back, top);
  else cabBack(k, X, hw, back, top, p);
  return { back: xr, top, hw: hw + 0.012, front: ox, steps: xr, roof: X(2.32) };
}

/** The van's load space: the sliding doors, the rail, the pressings, the rear doors and their pillar lamps, the bumper. */
function vanBody(k: Kit, X: (u: number) => number, hw: number, back: number, top: number): void {
  const side = (mat: string, s: number, u0: number, u1: number, y0: number, y1: number, proud = 0.006): void =>
    k.slab(mat, [[X(u0), y0, s * (hw + proud)], [X(u1), y0, s * (hw + proud)], [X(u1), y1, s * (hw + proud)], [X(u0), y1, s * (hw + proud)]], [0, 0, -s * (proud + 0.02)]);
  const slideTo = 3.5;
  for (const s of [-1, 1]) {
    // the sliding door: its rear seam and top, its handle; the rail's cover behind it at mid height
    side("seam", s, slideTo, slideTo + 0.025, 0.88, 2.3);
    side("seam", s, 2.305, slideTo + 0.025, 2.3, 2.325);
    side("trim", s, 2.38, 2.5, 1.27, 1.31, 0.016);
    side("seam", s, slideTo + 0.04, back - 0.1, 1.39, 1.41, 0.008);
    // the pressed panels' edges: the roof's swage line and the panel beads
    side("body", s, 2.35, back - 0.06, 2.44, 2.46);
    for (const u of [4.55, back - 0.1]) side("body", s, u, u + 0.02, 1.5, 2.36);
    side("body", s, 2.45, slideTo - 0.08, 1.5, 1.52);
    side("body", s, slideTo + 0.06, back - 0.1, 1.5, 1.52);
  }
  // the rear doors: the centre seam, the hinge seams, the top, the handle, the pressed panels
  const xr = X(back);
  k.endPanel("seam", -1, xr, -0.012, 0.012, 0.68, 2.5, 0.006, 0.02);
  for (const s of [-1, 1]) {
    k.endPanel("seam", -1, xr, ...ord(s * 0.77, s * 0.795), 0.68, 2.5, 0.006, 0.02);
    for (const [a, b] of [[0.14, 0.15], [0.62, 0.63]] as const) k.endPanel("body", -1, xr, ...ord(s * a, s * b), 1.05, 2.3, 0.006, 0.02);
    k.endPanel("body", -1, xr, ...ord(s * 0.14, s * 0.63), 1.05, 1.06, 0.006, 0.02);
    k.endPanel("body", -1, xr, ...ord(s * 0.14, s * 0.63), 2.29, 2.3, 0.006, 0.02);
    // the tall lamp clusters in the rear pillars: tail, indicator, reversing lamp, wrapping round the corner
    const [z0, z1] = ord(s * 0.805, s * (hw - 0.04));
    k.endPanel("trim", -1, xr, z0, z1, 0.69, 1.48, 0.008, 0.02);
    k.endPanel("lampTail", -1, xr, z0 + 0.01, z1 - 0.01, 1.1, 1.46, 0.016, 0.02);
    k.endPanel("lampAmber", -1, xr, z0 + 0.01, z1 - 0.01, 0.97, 1.08, 0.016, 0.02);
    k.endPanel("chrome", -1, xr, z0 + 0.01, z1 - 0.01, 0.8, 0.95, 0.016, 0.02);
    k.endPanel("lampTail", -1, xr, z0 + 0.01, z1 - 0.01, 0.71, 0.78, 0.016, 0.02);
    k.sidePanel("lampTail", s, hw, X(back - 0.07), X(back - 0.15), 1.1, 1.46, 0.008, 0.02);
  }
  k.endPanel("trim", -1, xr, -0.36, -0.2, 1.22, 1.3, 0.016, 0.02);
  // the third brake lamp over the doors
  k.blk("trim", xr - 0.03, xr + 0.12, top - 0.06, top + 0.03, -0.22, 0.22);
  k.endPanel("lampTail", -1, xr - 0.03, -0.18, 0.18, top - 0.04, top + 0.01, 0.01, 0.02);
  // the rear bumper with its step, the plate
  k.mass("bumper", xr - 0.05, xr + 0.08, 0.26, 0.64, -hw + 0.02, hw - 0.02, 30);
  k.blk("bumper", xr - 0.12, xr + 0.02, 0.26, 0.32, -0.6, 0.6);
  k.endPanel("plate", -1, xr - 0.05, -0.26, 0.26, 0.42, 0.54, 0.012, 0.02);
  for (const s of [-1, 1]) k.endPanel("reflector", -1, xr - 0.05, ...ord(s * 0.7, s * 0.85), 0.5, 0.56, 0.012, 0.02);
}

/** The chassis cab's back wall with its small window, and the frame behind it to the chassis's end. */
function cabBack(k: Kit, X: (u: number) => number, hw: number, back: number, top: number, p: CabPlace): void {
  const xr = X(back);
  k.endPanel("glass", -1, xr, -0.42, 0.42, 1.55, Math.min(1.95, top - 0.2), 0.012, 0.03);
  k.endPanel("seam", -1, xr, -hw + 0.1, hw - 0.1, 0.9, 0.92, 0.006, 0.02);
  // the frame rails and their cross members from the cab to the frame's end
  const len = k.spec.chassis.length;
  const rail = 0.45;
  k.pair("chassis", X(len) + 0.03, X(1.6), p.frame - 0.2, p.frame, rail - 0.07, rail);
  k.keep("chassis", X(len), xr, p.frame - 0.2, p.frame, -rail, rail, 22);
  for (const u of [back + 0.3, (back + len) / 2, len - 0.1]) k.blk("chassis", X(u) - 0.04, X(u) + 0.04, p.frame - 0.14, p.frame - 0.02, -rail + 0.07, rail - 0.07);
  // the exhaust and the spare wheel's cradle under the frame
  k.cylX("trim", X(len - 0.6), X(back + 0.2), p.frame - 0.3, -0.62, 0.035, 6);
}
