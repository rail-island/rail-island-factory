// The Western Star 4900 drawn from its photographs (docs/models/world-trucks.md,
// assets/western-star-4900/): the cab the world truck kit's `photoDraw.cab` hook
// draws instead of the kit's square hood - the set-back front axle under deep
// fenders with the twin rectangular head lamps in their noses, the tall chrome
// grille with its centre bar, the hood tapering to the grille, the wrap-round
// chrome bumper, the round air cleaners on the cowl, the split flat windscreen
// under its chrome visor, the West Coast and hood mirrors, the high-roof
// (Stratosphere) sleeper rising behind the cab and the stacks beside it - and its
// trailers' own detail (`photoDraw.trailer`): a US flatbed's deep main beams and
// strap winches, a dry van's slider and side markers.
//
// Metres, `u` back from the nose (the bumper's face); x = ox - u.

import type { Vec3 } from "./meshCore.ts";
import { axleY, freeOf, ord, shell, sidePanelOn, frontPanel, sweepR, type CabPlace, type CabResult, type CabSpec, type Kit, type Level, type PhotoTrailerPlace, type TrailerSpec } from "./truckKit.ts";

/** The 4900's figures (u back from the bumper's face; heights over the road). */
export const WS4900 = {
  /** The front of the hood (the grille's plane), the cowl, the cab's back wall, the sleeper's back. */
  hoodFront: 0.3,
  cowl: 1.92,
  cabBack: 3.1,
  back: 5.1,
  /** Half width of the cab and sleeper. */
  hw: 1.14,
  /** The cab's floor, roof; the windscreen's foot and head; the high roof. */
  floor: 1.22,
  roof: 2.97,
  screen: [2.12, 2.8] as [number, number],
  sleeperTop: 3.9,
  /** The fenders' outer face, their top at the nose. */
  fenderZ: 1.29,
  fenderInner: 0.7,
  /** The bumper: its depth, bottom, top, half width. */
  bumper: { depth: 0.26, y0: 0.42, y1: 0.88, hw: 1.25 },
} as const;

/** The cab spec the 4900 states for the kit's layout (cabLength = hood + 0.18 + cab + sleeper = the sleeper's back). */
export function ws4900CabSpec(): CabSpec {
  const W = WS4900;
  return {
    kind: "hood", length: W.cabBack - W.cowl, width: 2 * W.hw, floor: W.floor, top: W.roof, screen: W.screen, rake: 0.26, corner: 0.1,
    hood: { length: W.cowl - 0.18, top: 2.08, hw: 1.0, style: "square" },
    sleeper: { length: W.back - W.cabBack, top: W.sleeperTop },
    grille: "chrome", lamps: "rect", mirrors: "post", stacks: false, cleaners: true,
  };
}

// ---------------------------------------------------------------------------
// drawing helpers

/** A flat polygon (convex, in order) facing `n`. */
function face(k: Kit, mat: string, pts: Vec3[], n: Vec3): void {
  const t: Vec3[] = [];
  for (let i = 1; i + 1 < pts.length; i++) t.push(pts[0]!, pts[i]!, pts[i + 1]!);
  k.m.facets(mat, t, n);
}

/** A solid swept along x through stations (x, section in (z, y)), every section convex and of one count; both ends capped. */
function loftX(k: Kit, mat: string, st: ReadonlyArray<{ x: number; s: Array<[number, number]> }>): void {
  for (let i = 0; i + 1 < st.length; i++) k.m.sweep(mat, "x", st[i]!.s, st[i]!.x, st[i + 1]!.s, st[i + 1]!.x, false);
  const a = st[0]!;
  const b = st[st.length - 1]!;
  const dir = Math.sign(a.x - b.x);
  face(k, mat, a.s.map(([z, y]): Vec3 => [a.x, y, z]), [dir, 0, 0]);
  face(k, mat, b.s.map(([z, y]): Vec3 => [b.x, y, z]), [-dir, 0, 0]);
}

/**
 * A fender over a wheel: the region between an outline (x, y) and the arch of
 * radius ra about the axle (xw, ay), from z0 to z1 (both > 0, mirrored by s).
 * Each outline point is matched with the arch's point on its ray from the axle.
 */
function archedFender(k: Kit, mat: string, outline: ReadonlyArray<[number, number]>, xw: number, ay: number, ra: number, z0: number, z1: number, s: number): void {
  const o = outline;
  const c = o.map(([x, y]): [number, number] => {
    const a = Math.atan2(y - ay, x - xw);
    return [xw + ra * Math.cos(a), ay + ra * Math.sin(a)];
  });
  const za = s * z0;
  const zb = s * z1;
  const P = (p: [number, number], z: number): Vec3 => [p[0], p[1], z];
  for (let i = 0; i + 1 < o.length; i++) {
    const [o0, o1, c0, c1] = [o[i]!, o[i + 1]!, c[i]!, c[i + 1]!];
    face(k, mat, [P(o0, zb), P(o1, zb), P(c1, zb), P(c0, zb)], [0, 0, s]);
    face(k, mat, [P(o0, za), P(o1, za), P(c1, za), P(c0, za)], [0, 0, -s]);
    // the outer wall faces away from the axle, the arch's toward it
    const mo: [number, number] = [(o0[0] + o1[0]) / 2 - xw, (o0[1] + o1[1]) / 2 - ay];
    const no = wallNormal(o0, o1, mo);
    face(k, mat, [P(o0, za), P(o1, za), P(o1, zb), P(o0, zb)], [no[0], no[1], 0]);
    const nc = wallNormal(c0, c1, [-mo[0], -mo[1]]);
    face(k, mat, [P(c0, za), P(c1, za), P(c1, zb), P(c0, zb)], [nc[0], nc[1], 0]);
  }
  for (const [i, j] of [[0, 1], [o.length - 1, o.length - 2]] as const) {
    const n = wallNormal(o[i]!, c[i]!, [o[i]![0] - o[j]![0] + c[i]![0] - c[j]![0], o[i]![1] - o[j]![1] + c[i]![1] - c[j]![1]]);
    face(k, mat, [P(o[i]!, za), P(c[i]!, za), P(c[i]!, zb), P(o[i]!, zb)], [n[0], n[1], 0]);
  }
}

/** The normal of the edge a-b in (x, y) on the side of `toward`. */
function wallNormal(a: [number, number], b: [number, number], toward: [number, number]): [number, number] {
  const n: [number, number] = [b[1] - a[1], -(b[0] - a[0])];
  return n[0] * toward[0] + n[1] * toward[1] >= 0 ? n : [-n[0], -n[1]];
}

/** A polyline resampled so no segment is longer than `step`. */
function densify(pts: ReadonlyArray<[number, number]>, step: number): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b] = [pts[i]!, pts[i + 1]!];
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let j = 0; j < n; j++) out.push([a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n]);
  }
  out.push(pts[pts.length - 1]!);
  return out;
}

/** The hood's section at a station: the side upright from its bottom to the fenders' top, the shoulder in to the top. */
function hoodSection(wB: number, wT: number, yt: number, yb = 1.12, ys = 1.5): Array<[number, number]> {
  const r: Array<[number, number]> = [[wB, yb], [wB, ys], [wT + 0.12, yt - 0.06], [wT + 0.04, yt - 0.012], [wT, yt]];
  return [...r, ...[...r].reverse().map(([z, y]): [number, number] => [-z, y])];
}

// ---------------------------------------------------------------------------
// the cab

/**
 * The 4900's cab (photoDraw.cab): hood, grille, fenders, bumper, lamps, the cab
 * and sleeper shell, glass, visor, mirrors, air cleaners, stacks, steps.
 */
export function ws4900Cab(k: Kit, c: CabSpec, p: CabPlace): CabResult {
  const W = WS4900;
  const X = (u: number): number => p.ox - u;
  const ay = axleY(p.r);
  const R = sweepR(p.r, p.w);
  const ra = R + 0.04;
  const xw = p.wheelX;
  const hw = W.hw;

  // --- the hood: tapering to the grille, its top falling gently to the front
  k.m.scope("hood", () => {
    const st: Array<{ x: number; s: Array<[number, number]> }> = [
      { x: X(W.hoodFront), s: hoodSection(0.8, 0.6, 1.93) },
      { x: X(W.hoodFront + 0.06), s: hoodSection(0.81, 0.62, 1.97) },
      { x: X(0.75), s: hoodSection(0.86, 0.68, 2.0) },
      { x: X(1.35), s: hoodSection(0.94, 0.74, 2.05) },
      { x: X(W.cowl + 0.03), s: hoodSection(1.02, 0.8, 2.09) },
    ];
    loftX(k, "cab", st);
    k.keep("cab", X(W.cowl), X(W.hoodFront), 1.12, 2.06, -0.92, 0.92);
    // the radiator's box below the hood, between the fenders, and the frame horns to the bumper
    k.blk("grille", X(0.5), X(W.hoodFront), 0.86, 1.11, -0.64, 0.64);
    k.blk("trim", X(1.9), X(0.5), 0.7, 1.13, -0.42, 0.42);
    for (const s of [-1, 1]) k.blk("chassis", X(0.5), X(W.bumper.depth - 0.02), 0.55, 0.8, ...ord(s * 0.35, s * 0.44));
  });

  // --- the grille: the chrome surround, the dark insert, fine vertical bars and the centre bar, the emblem
  k.m.scope("grille", () => {
    const xf = X(W.hoodFront);
    const [g0, g1, gw] = [0.88, 1.92, 0.66];
    k.slab("grille", [[xf + 0.01, g0 + 0.07, -gw + 0.07], [xf + 0.01, g0 + 0.07, gw - 0.07], [xf + 0.01, g1 - 0.09, gw - 0.07], [xf + 0.01, g1 - 0.09, -gw + 0.07]], [-0.03, 0, 0]);
    // the surround: four strips standing 3.5 cm proud
    const sx = xf + 0.035;
    const strip = (z0: number, z1: number, y0: number, y1: number): void => k.slab("chrome", [[sx, y0, z0], [sx, y0, z1], [sx, y1, z1], [sx, y1, z0]], [-0.06, 0, 0]);
    strip(-gw, -gw + 0.08, g0, g1);
    strip(gw - 0.08, gw, g0, g1);
    strip(-gw + 0.08, gw - 0.08, g1 - 0.1, g1);
    strip(-gw + 0.08, gw - 0.08, g0, g0 + 0.08);
    // the bars, the centre bar
    const n = 12;
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
      const z = s * (0.06 + ((gw - 0.16) * (i + 0.5)) / n);
      face(k, "chrome", [[xf + 0.022, g0 + 0.08, z - 0.011], [xf + 0.022, g0 + 0.08, z + 0.011], [xf + 0.022, g1 - 0.1, z + 0.011], [xf + 0.022, g1 - 0.1, z - 0.011]], [1, 0, 0]);
    }
    strip(-0.035, 0.035, g0 + 0.08, g1 - 0.1);
    // the emblem on the surround's top
    k.slab("chrome", [[sx + 0.02, g1 - 0.08, -0.09], [sx + 0.02, g1 - 0.08, 0.09], [sx + 0.02, g1 + 0.06, 0.12], [sx + 0.02, g1 + 0.06, -0.12]], [-0.05, 0, 0]);
    k.slab("reflector", [[sx + 0.03, g1 - 0.04, -0.035], [sx + 0.03, g1 - 0.04, 0.035], [sx + 0.03, g1 + 0.03, 0.05], [sx + 0.03, g1 + 0.03, -0.05]], [-0.02, 0, 0]);
    k.keep("chrome", sx - 0.06, sx, g0, g1, -gw, gw, 18);
  });

  // --- the fenders: deep, over the set-back front wheel, the head lamps in their noses
  const fOut = densify([[0.4, 0.9], [0.4, 1.3], [0.43, 1.38], [0.52, 1.44], [0.75, 1.47], [1.05, 1.49], [1.3, 1.5], [1.52, 1.47], [1.68, 1.34], [1.77, 1.12], [1.81, 0.88]], 0.32).map(([u, y]): [number, number] => [X(u), y]);
  for (const s of [-1, 1]) k.m.scope("fender", () => {
    archedFender(k, "cab", fOut, xw, ay, ra, W.fenderInner, W.fenderZ, s);
    k.keep("cab", X(1.8), X(0.4), 0.95, 1.48, ...ord(s * W.fenderInner, s * W.fenderZ), 26);
    // the fender's lip round the arch
    const lip: Array<[number, number]> = [];
    const a0 = Math.atan2(0.9 - ay, X(0.4) - xw);
    const a1 = Math.atan2(0.88 - ay, X(1.81) - xw);
    for (let i = 0; i <= 8; i++) { const a = a0 + ((a1 - a0) * i) / 8; lip.push([xw + ra * Math.cos(a), ay + ra * Math.sin(a)]); }
    for (let i = 0; i + 1 < lip.length; i++) {
      const [q0, q1] = [lip[i]!, lip[i + 1]!];
      const e = (q: [number, number]): [number, number] => { const d = Math.hypot(q[0] - xw, q[1] - ay); return [xw + ((q[0] - xw) * (d + 0.05)) / d, ay + ((q[1] - ay) * (d + 0.05)) / d]; };
      const z = s * (W.fenderZ + 0.012);
      face(k, "trim", [[q0[0], q0[1], z], [q1[0], q1[1], z], [e(q1)[0], e(q1)[1], z], [e(q0)[0], e(q0)[1], z]], [0, 0, s]);
    }
    // the twin rectangular head lamps in a chrome bezel, the indicator above them
    const xl = X(0.4);
    const zs = (a: number, b: number): [number, number] => ord(s * a, s * b);
    k.endPanel("chrome", 1, xl, ...zs(0.84, 1.24), 0.97, 1.19, 0.014, 0.03);
    k.endPanel("lampHead", 1, xl, ...zs(0.87, 1.04), 1.0, 1.16, 0.026, 0.03);
    k.endPanel("lampHead", 1, xl, ...zs(1.06, 1.21), 1.0, 1.16, 0.026, 0.03);
    k.endPanel("lampAmber", 1, xl, ...zs(1.08, 1.22), 1.22, 1.29, 0.022, 0.03);
    // a marker on the fender's top, by the hood
    k.blk("marker", X(0.66), X(0.58), 1.45, 1.51, ...zs(1.0, 1.1));
  });

  // --- the wrap-round chrome bumper
  k.m.scope("bumper", () => {
    const B = W.bumper;
    const ring: Array<[number, number]> = [[X(0), -0.98], [X(0), 0.98], [X(0.18), B.hw], [X(B.depth), B.hw], [X(B.depth), -B.hw], [X(0.18), -B.hw]];
    k.m.prism("chrome", ring.map(([x, z]): [number, number] => [x, z]), B.y0, B.y1);
    k.keep("chrome", X(B.depth), X(0), B.y0, B.y1, -B.hw, B.hw, 30);
    // the slot, the plate, the tow hooks' openings
    k.endPanel("trim", 1, X(0), -0.3, 0.3, 0.7, 0.78, 0.01, 0.03);
    k.endPanel("plate", 1, X(0), -0.26, 0.26, B.y0 + 0.06, B.y0 + 0.2, 0.012, 0.03);
    for (const s of [-1, 1]) k.endPanel("lampAmber", 1, X(0), ...ord(s * 0.86, s * 0.96), 0.76, 0.84, 0.012, 0.03);
  });

  // --- the cab and the high-roof sleeper: one shell, the roof rising over a faired crown
  const xr = X(W.back);
  const lv = (y: number, u: number, h: number, rf: number, rr = 0.1, back = 0): Level => ({ y, xf: X(u), xr: xr + back, hw: h, rf, rr });
  const L: Level[] = [
    lv(W.floor, W.cowl, hw, 0.1),
    lv(W.screen[0] - 0.02, W.cowl + 0.02, hw, 0.1),
    lv(W.screen[1], W.cowl + 0.28, hw - 0.01, 0.1),
    lv(2.92, W.cowl + 0.36, hw - 0.03, 0.14, 0.1, 0.01),
    lv(W.roof, W.cowl + 0.45, hw - 0.07, 0.16, 0.1, 0.01),
    lv(W.roof + 0.0001, 2.66, hw - 0.07, 0.16, 0.1, 0.01),
    lv(3.32, 2.92, hw - 0.02, 0.2, 0.1, 0.01),
    lv(3.62, 3.22, hw - 0.03, 0.25, 0.1, 0.02),
    lv(3.82, 3.58, hw - 0.07, 0.3, 0.12, 0.04),
    lv(W.sleeperTop, 4.0, hw - 0.16, 0.3, 0.12, 0.09),
  ];
  shell(k, L, ["cab"]);
  // the low detail: the cab to its roof, the sleeper's box, the crown between them
  const cabBox = k.lastShell;
  k.boxes[cabBox] = { ...k.boxes[cabBox]!, x0: xr, x1: X(W.cowl + 0.12), y0: W.floor, y1: W.roof, z0: -hw, z1: hw };
  k.keep("cab", xr, X(3.05), W.roof - 0.05, W.sleeperTop, -hw + 0.03, hw - 0.03, 40);
  k.keep("cab", X(3.3), X(2.75), W.roof - 0.05, 3.5, -hw + 0.06, hw - 0.06, 14);

  // the split windscreen, the side glass, the doors
  const [s0, s1] = W.screen;
  const half = hw - 0.16;
  frontPanel(k, "glass", L, [[-half, s0 + 0.04], [-0.04, s0 + 0.04], [-0.04, s1 - 0.04], [-half, s1 - 0.04]]);
  frontPanel(k, "glass", L, [[0.04, s0 + 0.04], [half, s0 + 0.04], [half, s1 - 0.04], [0.04, s1 - 0.04]]);
  k.pane("front", [at2(L, s0 + 0.04), at2(L, s1 - 0.04)], [s0 + 0.04, s1 - 0.04], [-half, half]);
  const pill = (y: number): number => at2(L, y) - 0.2;
  const door1 = X(W.cabBack - 0.12);
  for (const s of [-1, 1]) {
    const wy0 = s0 - 0.02;
    const wy1 = s1 - 0.06;
    sidePanelOn(k, "glass", L, s, [[door1 + 0.1, wy0], [pill(wy0), wy0], [pill(wy1), wy1], [door1 + 0.1, wy1]]);
    if (s > 0) k.pane("side", [door1 + 0.1, pill(wy0)], [wy0, wy1], [-hw, hw], 20);
    // the door's seams, its handle; the grab handle at the A-pillar
    sidePanelOn(k, "seam", L, s, [[door1, W.floor + 0.08], [door1 + 0.025, W.floor + 0.08], [door1 + 0.025, wy1 + 0.04], [door1, wy1 + 0.04]], 0, 0.006, 0.02);
    sidePanelOn(k, "seam", L, s, [[pill(W.floor + 0.1) + 0.12, W.floor + 0.08], [pill(W.floor + 0.1) + 0.145, W.floor + 0.08], [pill(wy0) + 0.145, wy0 - 0.02], [pill(wy0) + 0.12, wy0 - 0.02]], 0, 0.006, 0.02);
    sidePanelOn(k, "chrome", L, s, [[door1 + 0.08, 1.88], [door1 + 0.3, 1.88], [door1 + 0.3, 1.93], [door1 + 0.08, 1.93]], 0, 0.014, 0.02);
    k.blk("chrome", X(W.cowl + 0.12), X(W.cowl + 0.08), 1.35, 2.05, ...ord(s * (hw - 0.01), s * (hw + 0.04)));
  }
  // the chrome visor over the windscreen and its five clearance lamps
  const vx0 = at2(L, 2.9) + 0.01;
  k.slab("chrome", [[vx0, 2.9, -hw + 0.05], [vx0, 2.9, hw - 0.05], [vx0 + 0.26, 2.83, hw - 0.08], [vx0 + 0.26, 2.83, -hw + 0.08]], [0, -0.03, 0]);
  for (const z of [-0.5, -0.25, 0, 0.25, 0.5]) k.blk("marker", vx0 + 0.04, vx0 + 0.12, 2.86, 2.93, z * hw - 0.05, z * hw + 0.05);

  // --- the air cleaners on the cowl, their lamps; the mirrors
  for (const s of [-1, 1]) {
    const cx = X(1.68);
    const cz = s * 1.12;
    k.cylY("chrome", cx, cz, 1.56, 2.36, 0.17, 10);
    k.keep("chrome", cx - 0.17, cx + 0.17, 1.56, 2.36, ...ord(cz - 0.17, cz + 0.17), 16);
    k.blk("marker", cx + 0.15, cx + 0.185, 1.68, 2.16, cz - 0.03, cz + 0.03);
    // the West Coast mirror on the door: two arms and the tall head, its glass facing back
    const mx = X(W.cowl + 0.2);
    const z0 = s * hw;
    k.blk("chrome", mx - 0.02, mx + 0.02, 2.2, 2.23, ...ord(z0, z0 + s * 0.3));
    k.blk("chrome", mx - 0.02, mx + 0.02, 2.72, 2.75, ...ord(z0, z0 + s * 0.3));
    k.blk("chrome", mx - 0.04, mx + 0.04, 2.15, 2.8, ...ord(z0 + s * 0.28, z0 + s * 0.37));
    k.blk("glass", mx - 0.062, mx - 0.042, 2.18, 2.77, ...ord(z0 + s * 0.29, z0 + s * 0.36));
    k.cylX("chrome", mx - 0.03, mx + 0.04, 2.02, z0 + s * 0.3, 0.09, 8);
    // the convex mirror on its stalk from the fender
    const hx = X(0.62);
    k.rod("chrome", [hx, 1.46, s * 1.12], [hx + 0.05, 2.02, s * 1.36], 0.015, 5);
    k.cylX("chrome", hx + 0.02, hx + 0.08, 2.08, s * 1.38, 0.1, 8);
  }

  // --- the stacks beside the sleeper's front, their heat shields
  for (const s of [-1, 1]) {
    const x = X(W.cabBack + 0.22);
    const z = s * 1.22;
    k.cylY("chrome", x, z, 1.0, 4.08, 0.065, 8);
    k.cylY("alloy", x, z, 1.75, 3.15, 0.08, 8);
  }

  // --- the steps and the battery box under the door, the deck plate's treads
  const zones = p.zones ?? [];
  let steps = X(W.cabBack - 0.05);
  for (const [a, b] of freeOf(X(W.cabBack - 0.05), X(W.cowl + 0.02), zones)) {
    steps = Math.min(steps, a);
    for (const s of [-1, 1]) {
      k.blk("alloy", a, b, 0.42, W.floor - 0.01, ...ord(s * 0.86, s * (hw - 0.04)));
      for (const y of [0.8]) k.blk("steel", a + 0.05, b - 0.05, y, y + 0.045, ...ord(s * (hw - 0.06), s * (hw - 0.02)));
    }
  }
  void c;
  return { back: xr, top: W.sleeperTop, hw, front: X(0), steps, roof: X(W.cowl + 0.45) };
}

/** The shell's front x at height y (between its levels). */
function at2(L: readonly Level[], y: number): number {
  for (let i = 0; i + 1 < L.length; i++) {
    const a = L[i]!;
    const b = L[i + 1]!;
    if (y <= b.y || i + 2 === L.length) return a.xf + ((b.xf - a.xf) * (y - a.y)) / (b.y - a.y);
  }
  return L[0]!.xf;
}

// ---------------------------------------------------------------------------
// the trailers

/**
 * The 4900's trailers' own detail (photoDraw.trailer): under a flatbed's deck its
 * two deep main beams, dropping behind the tractor and rising over the tandem,
 * the cross members and the strap winches along the side; on a dry van the
 * slider's rails over the tandem and the side marker lamps.
 */
export function ws4900Trailer(k: Kit, t: TrailerSpec, at: PhotoTrailerPlace): void {
  const b = t.body;
  const front = at.ox;
  const pin = at.pivot[0];
  const axF = front - t.axles[0]!.at;
  const axR = front - t.axles[t.axles.length - 1]!.at;
  const r = t.wheel ?? 0.5;
  if (b.kind === "flatbed") {
    const deckY = Math.max(b.floor - 0.14, at.frameTop + 0.004);
    // the beams: shallow over the fifth wheel, deep from 2.7 m behind the king pin, rising over the axles
    const top = deckY - 0.005;
    const prof: Array<[number, number]> = [[front - 0.1, top - 0.17], [pin - 2.7, top - 0.17], [pin - 3.4, top - 0.52], [axF + 1.6, top - 0.52], [axF + 0.7, top - 0.3], [at.rear + 0.1, top - 0.3]];
    for (const s of [-1, 1]) {
      const z = s * 0.42;
      k.m.scope("beam", () => {
        for (let i = 0; i + 1 < prof.length; i++) {
          const [a, c] = [prof[i]!, prof[i + 1]!];
          k.m.sweep("chassis", "z", [[a[0], a[1]], [a[0], top], [c[0], top], [c[0], c[1]]], z - 0.05, [[a[0], a[1]], [a[0], top], [c[0], top], [c[0], c[1]]], z + 0.05);
        }
      });
      // the strap winches under the deck's edge, between the landing gear and the axles
      const legs = front - (t.legs ?? t.pin + 2.3);
      for (let x = legs - 0.6; x > axF + 0.9; x -= 2.1) k.blk("steel", x - 0.07, x + 0.07, deckY - 0.17, deckY - 0.005, ...ord(s * 1.02, s * 1.2));
    }
  } else if (b.kind === "box") {
    // the slider's rails and box over the tandem, the side markers along the bottom rail
    const y1 = b.floor - 0.005;
    const y0 = Math.max(axleY(r) + r + 0.12, y1 - 0.3);
    k.pair("chassis", axR - 0.8, axF + 1.0, y0, y1, 0.44, 0.5);
    for (const x of [axF + 0.8, axF - 0.6, axR - 0.6]) k.blk("chassis", x - 0.05, x + 0.05, y0, y1, -0.5, 0.5);
    for (const s of [-1, 1]) for (const [x, mat] of [[front - 0.25, "marker"], [(front + at.rear) / 2, "marker"], [at.rear + 0.25, "lampTail"]] as const) {
      k.sidePanel(mat, s, b.hw ?? 1.27, x - 0.04, x + 0.04, b.floor + 0.05, b.floor + 0.12, 0.03, 0.02);
    }
  }
}
