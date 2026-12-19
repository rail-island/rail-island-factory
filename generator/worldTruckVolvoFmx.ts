// The Volvo FMX 8x4 tipper's own cab and bin (docs/models/world-trucks.md, "Detail
// passes"), drawn with the world truck kit's primitives (truckKit.ts) through the
// spec's `ownCab` and `ownBody`: the current FMX (2013 on) face - the black upper
// panel with the diagonal iron mark and the logo, the VOLVO grille, the lamps in
// the cab-coloured corners behind their guards, the three-piece steel bumper with
// its skid plate, the steps ahead of the front wheel, the black arch flares, the
// black sun visor with its stripe and the mirrors - and the box bin with its
// bevelled lower edges, its rails, the headboard's cab protector and the tailgate,
// its bulk heaps (the kit tipper's load parts) shaped to the bin. Measured on the
// photographs in assets/volvo-fmx-tipper/ (SOURCES.md). Metres, +X forward; `u`
// back from the nose.

import { ngon, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { BULK_LOOKS } from "./loadKit.ts";
import {
  at, axleY, fender, frontPanel, ord, shell, sidePanelOn, span, sweepR,
  type BodySpec, type CabPlace, type CabResult, type CabSpec, type Kit, type Level, type OwnBodyPlace,
} from "./truckKit.ts";

// the cab's levels, u back from the nose: the face stands 12 cm behind the bumper's front
const FACE = 0.12;
/** The shell's bottom (above the front wheels' sweep and the arch flares). */
const BOTTOM = 1.3;
/** The windscreen's foot and head. */
const SCREEN: [number, number] = [2.17, 2.93];
/** The plan's front corner radius. */
const CORNER = 0.25;

/** The FMX day cab's levels from the nose x `ox`, its back at u `back`. */
function fmxLevels(c: CabSpec, ox: number, back: number): Level[] {
  const hw = c.width / 2;
  const xr = ox - back;
  const xf = (u: number): number => ox - u;
  return [
    { y: BOTTOM, xf: xf(FACE), xr, hw, rf: CORNER, rr: 0.05 },
    { y: SCREEN[0], xf: xf(FACE + 0.05), xr, hw, rf: CORNER, rr: 0.05 },
    { y: SCREEN[1], xf: xf(FACE + 0.3), xr, hw, rf: CORNER, rr: 0.05 },
    { y: c.top - 0.08, xf: xf(FACE + 0.36), xr, hw: hw - 0.03, rf: CORNER, rr: 0.05 },
    { y: c.top, xf: xf(FACE + 0.6), xr: xr + 0.04, hw: hw - 0.12, rf: CORNER * 0.8, rr: 0.06 },
  ];
}

/** A plan polygon (x, z) as a prism from y0 to y1. */
function prismXZ(k: Kit, mat: string, pts: ReadonlyArray<readonly [number, number]>, y0: number, y1: number): void {
  k.m.prism(mat, pts.map(([x, z]) => [x, z]) as Ring, y0, y1);
}

/** Both sides' copies of a plan polygon given for the right side (z > 0). */
function prismPair(k: Kit, mat: string, pts: ReadonlyArray<readonly [number, number]>, y0: number, y1: number): void {
  prismXZ(k, mat, pts, y0, y1);
  prismXZ(k, mat, pts.map(([x, z]) => [x, -z] as const).reverse(), y0, y1);
}

/**
 * The FMX cab: the shell (an upright face leaning back to the raked windscreen),
 * the face's paint and grilles, the lower front of lamp corners, grille and bumper,
 * the steps ahead of the front wheel, the arch flares, the side glass and doors,
 * the sun visor, mirrors and beacons.
 */
export function volvoFmxCab(k: Kit, c: CabSpec, p: CabPlace): CabResult {
  const ox = p.ox;
  const hw = c.width / 2;
  const back = FACE + c.length;
  const L = fmxLevels(c, ox, back);
  const x0 = ox - back;
  const xF = ox - FACE;
  shell(k, L, ["cab"], 0);
  const face = (mat: string, outline: ReadonlyArray<readonly [number, number]>, proud = 0.012, depth = 0.03): void => frontPanel(k, mat, L, outline, proud, depth);

  // --- the face above the lower front
  // the VOLVO grille: a black band, its mesh, the lettering (the truck's right) and the FMX badge
  face("grille", span(0.92, 1.4, 1.66));
  face("seam", span(0.42, 1.46, 1.6), 0.022, 0.02);
  for (let i = -3; i <= 3; i++) face("grille", span(0.012, 1.465, 1.595, i * 0.12), 0.03, 0.02);
  face("chrome", [[0.5, 1.51], [0.82, 1.51], [0.82, 1.56], [0.5, 1.56]], 0.022, 0.02);
  face("chrome", [[-0.84, 1.5], [-0.66, 1.5], [-0.66, 1.57], [-0.84, 1.57]], 0.022, 0.02);
  // the upper black panel from the windscreen's foot: wiper cowl, the chrome strip, the iron mark
  face("cab2", [[-0.86, 1.74], [0.86, 1.74], [1.0, 1.84], [1.04, SCREEN[0] - 0.01], [-1.04, SCREEN[0] - 0.01], [-1.0, 1.84]]);
  face("chrome", span(1.03, 2.045, 2.075), 0.022, 0.02);
  face("seam", span(0.9, 2.1, 2.15), 0.02, 0.02);
  face("chrome", [[0.66, 1.79], [0.66, 1.825], [-0.66, 2.0], [-0.66, 1.965]], 0.02, 0.02);
  face("chrome", ngon(12, 0.085, 0, 0, 1.895) as Array<[number, number]>, 0.028, 0.03);
  face("hub", ngon(12, 0.058, 0, 0, 1.895) as Array<[number, number]>, 0.034, 0.03);

  // --- the windscreen, its wipers; the side windows, doors, handles and the sill strip
  const half = hw - CORNER + 0.02;
  face("glass", span(half, SCREEN[0] + 0.03, SCREEN[1] - 0.03));
  k.pane("front", [at(L, SCREEN[0] + 0.03, (l) => l.xf), at(L, SCREEN[1] - 0.03, (l) => l.xf)], [SCREEN[0] + 0.03, SCREEN[1] - 0.03], [-half, half]);
  for (const z of [0.62, -0.28]) face("trim", [[z, SCREEN[0] + 0.05], [z + 0.03, SCREEN[0] + 0.05], [z - 0.52, SCREEN[0] + 0.2], [z - 0.55, SCREEN[0] + 0.2]], 0.026, 0.02);
  const pillar = (y: number): number => at(L, y, (l) => l.xf) - CORNER - 0.03;
  const wy: [number, number] = [SCREEN[0] + 0.03, SCREEN[1] - 0.06];
  for (const s of [-1, 1]) {
    const xb = x0 + 0.42;
    sidePanelOn(k, "glass", L, s, [[xb, wy[0]], [pillar(wy[0]), wy[0]], [pillar(wy[1]), wy[1]], [xb, wy[1]]]);
    if (s > 0) k.pane("side", [xb, pillar(wy[0])], wy, [-hw, hw], 20);
    // the door's seams (its rear edge, its bottom) and the handle
    sidePanelOn(k, "seam", L, s, [[x0 + 0.3, BOTTOM + 0.12], [x0 + 0.315, BOTTOM + 0.12], [x0 + 0.315, wy[1]], [x0 + 0.3, wy[1]]], 0, 0.006, 0.02);
    sidePanelOn(k, "seam", L, s, [[pillar(SCREEN[0]) - 0.02, BOTTOM + 0.12], [pillar(SCREEN[0]), BOTTOM + 0.12], [pillar(wy[0]), wy[0] - 0.02], [pillar(wy[0]) - 0.02, wy[0] - 0.02]], 0, 0.006, 0.02);
    sidePanelOn(k, "trim", L, s, [[x0 + 0.36, 1.84], [x0 + 0.5, 1.84], [x0 + 0.5, 1.89], [x0 + 0.36, 1.89]], 0, 0.014, 0.02);
    sidePanelOn(k, "alloy", L, s, [[x0 + 0.08, BOTTOM + 0.06], [pillar(BOTTOM + 0.06) + 0.08, BOTTOM + 0.06], [pillar(BOTTOM + 0.1) + 0.08, BOTTOM + 0.1], [x0 + 0.08, BOTTOM + 0.1]], 0, 0.008, 0.02);
  }

  // --- the black sun visor over the windscreen with its stripe, the roof's beacons
  const xh = at(L, SCREEN[1], (l) => l.xf);
  const visor: Ring = [[xh + 0.12, SCREEN[1] + 0.01], [xh + 0.14, SCREEN[1] + 0.06], [xh - 0.08, c.top + 0.02], [xh - 0.22, c.top + 0.02], [xh - 0.1, SCREEN[1] - 0.01]];
  k.m.sweep("cab2", "z", visor, -(hw - 0.08), visor, hw - 0.08);
  {
    const B: [number, number] = [xh + 0.14, SCREEN[1] + 0.06];
    const C: [number, number] = [xh - 0.08, c.top + 0.02];
    const len = Math.hypot(C[0] - B[0], C[1] - B[1]);
    const n: [number, number] = [(C[1] - B[1]) / len, -(C[0] - B[0]) / len];
    const pt = (t: number, z: number): Vec3 => [B[0] + (C[0] - B[0]) * t + n[0] * 0.008, B[1] + (C[1] - B[1]) * t + n[1] * 0.008, z];
    k.slab("art", [pt(0.12, -(hw - 0.2)), pt(0.12, hw - 0.2), pt(0.2, hw - 0.22), pt(0.2, -(hw - 0.22))], [-n[0] * 0.02, -n[1] * 0.02, 0]);
  }
  const roof = L[L.length - 1]!;
  for (const s of [-1, 1]) k.cylY("marker", roof.xf - 0.2, s * 0.8, c.top - 0.01, c.top + 0.13, 0.075, 8);
  // the kerb mirror over the windscreen, on the right
  k.blk("trim", xh + 0.06, xh + 0.16, SCREEN[1] - 0.2, SCREEN[1] - 0.04, 0.5, 0.74);
  k.endPanel("glass", -1, xh + 0.06, 0.52, 0.72, SCREEN[1] - 0.18, SCREEN[1] - 0.06, 0.01, 0.02);
  k.rod("trim", [xh + 0.11, SCREEN[1] - 0.05, 0.62], [xh + 0.11, SCREEN[1] + 0.04, 0.62], 0.015, 4);

  // --- the mirrors on their arms: the main and the wide-angle mirror
  const xm = pillar(SCREEN[0] + 0.45) + 0.04;
  for (const s of [-1, 1]) {
    const z = (a: number, b: number): [number, number] => ord(s * a, s * b);
    k.rod("trim", [xm, SCREEN[1] - 0.06, s * (hw - 0.02)], [xm, SCREEN[1] - 0.12, s * (hw + 0.2)], 0.02, 4);
    k.rod("trim", [xm, 2.2, s * (hw - 0.02)], [xm, 2.14, s * (hw + 0.18)], 0.02, 4);
    k.blk("trim", xm - 0.05, xm + 0.05, 2.36, 2.8, ...z(hw + 0.08, hw + 0.32));
    k.blk("trim", xm - 0.05, xm + 0.05, 2.08, 2.32, ...z(hw + 0.1, hw + 0.3));
    k.endPanel("glass", -1, xm - 0.05, ...z(hw + 0.1, hw + 0.3), 2.38, 2.78, 0.008, 0.02);
    k.endPanel("glass", -1, xm - 0.05, ...z(hw + 0.12, hw + 0.28), 2.1, 2.3, 0.008, 0.02);
  }

  // --- the lower front: the cab-coloured lamp corners, the lower grille between them, the lamps and their guards
  const yl: [number, number] = [0.84, BOTTOM + 0.04];
  prismPair(k, "cab", [[ox - 0.08, 0.8], [ox - 0.08, hw - 0.13], [ox - 0.17, hw - 0.02], [ox - 0.52, hw - 0.02], [ox - 0.52, 0.8]], ...yl);
  k.keep("cab", ox - 0.52, ox - 0.08, yl[0], yl[1], -hw, hw, 24);
  k.blk("grille", ox - 0.6, ox - 0.11, yl[0], BOTTOM + 0.02, -0.81, 0.81);
  for (const y of [[0.96, 1.06], [1.12, 1.23]] as const) for (const [z0, z1] of [[-0.62, -0.22], [-0.18, 0.18], [0.22, 0.62]] as const) k.endPanel("seam", 1, ox - 0.11, z0, z1, y[0], y[1], 0.008, 0.02);
  k.endPanel("plate", 1, ox - 0.11, -0.26, 0.26, 0.88, 0.95, 0.012, 0.02);
  for (const s of [-1, 1]) {
    const zz = (z: number): number => s * z;
    // the head lamp: a tall unit with its top inner corner cut, the indicator strip below it
    const xl = ox - 0.08 + 0.012;
    k.slab("lampHead", [[xl, 0.95, zz(0.88)], [xl, 0.95, zz(1.1)], [xl, 1.2, zz(1.1)], [xl, 1.26, zz(1.0)], [xl, 1.2, zz(0.88)]], [-0.03, 0, 0]);
    k.endPanel("lampAmber", 1, ox - 0.08, ...ord(zz(0.88), zz(1.1)), 0.89, 0.93, 0.012, 0.03);
    // the guard: a frame of bars standing 6 cm ahead of the lamp on two brackets
    const xg = ox - 0.035;
    for (const z of [0.86, 0.95, 1.03, 1.12]) k.blk("steel", xg - 0.012, xg + 0.012, 0.9, 1.28, ...ord(zz(z - 0.012), zz(z + 0.012)));
    for (const y of [0.9, 1.08, 1.26]) k.blk("steel", xg - 0.014, xg + 0.014, y - 0.012, y + 0.012, ...ord(zz(0.85), zz(1.13)));
    for (const y of [0.95, 1.2]) k.blk("steel", xg - 0.012, ox - 0.07, y - 0.015, y + 0.015, ...ord(zz(1.11), zz(1.14)));
    // a side marker on the corner
    k.sidePanel("lampAmber", s, hw - 0.02, ox - 0.34, ox - 0.22, 1.05, 1.12, 0.008, 0.02);
  }

  // --- the three-piece steel bumper, its skid plate, tow eye and lamps
  k.blk("bumper", ox - 0.26, ox, 0.56, 0.86, -0.62, 0.62);
  prismPair(k, "bumper", [[ox - 0.02, 0.6], [ox - 0.12, hw - 0.04], [ox - 0.56, hw - 0.04], [ox - 0.56, 0.6]], 0.53, 0.88);
  k.keep("bumper", ox - 0.3, ox, 0.53, 0.88, -hw + 0.04, hw - 0.04, 30);
  for (const s of [-1, 1]) k.endPanel("seam", 1, ox, ...ord(s * 0.61, s * 0.625), 0.58, 0.84, 0.01, 0.02);
  k.endPanel("seam", 1, ox, -0.1, 0.1, 0.64, 0.74, 0.01, 0.02);
  k.blk("steel", ox - 0.02, ox + 0.04, 0.67, 0.71, -0.03, 0.03);
  const skid: Ring = [[ox + 0.01, 0.63], [ox + 0.03, 0.59], [ox - 0.2, 0.44], [ox - 0.24, 0.47]];
  k.m.sweep("alloy", "z", skid, -0.74, skid, 0.74);
  for (const s of [-1, 1]) {
    // the fog lamp and the indicator in the corner pieces' faces
    const a = ox - 0.02 + (ox - 0.12 - (ox - 0.02)) * ((0.8 - 0.6) / (hw - 0.04 - 0.6));
    k.cylX("lampHead", a - 0.02, a + 0.012, 0.74, s * 0.8, 0.045, 8);
    k.cylX("lampAmber", a - 0.03, a + 0.004, 0.74, s * 0.93, 0.035, 8);
  }

  // --- the steps ahead of the front wheel, under the door; the black arch flares
  const R = sweepR(p.r, p.w);
  const ay = axleY(p.r);
  const sx1 = Math.min(p.wheelX + R - 0.02, ox - 0.62);
  for (const s of [-1, 1]) {
    const z = (a: number, b: number): [number, number] => ord(s * a, s * b);
    // the cab-coloured lower door corner over the step well, the well and its two treads
    k.blk("cab", ox - 0.56, sx1, 0.92, BOTTOM + 0.02, ...z(hw - 0.3, hw - 0.012));
    k.blk("trim", ox - 0.56, sx1, 0.42, 0.92, ...z(hw - 0.34, hw - 0.1));
    for (const y of [0.46, 0.84]) k.blk("alloy", ox - 0.54, sx1 - 0.01, y, y + 0.04, ...z(hw - 0.34, hw - 0.03));
    fender(k, "trim", p.wheelX, ay, R, R + 0.07, 28, 165, ...z(hw - 0.42, hw + 0.004));
  }
  return { back: x0, top: c.top, hw, front: xF, steps: x0, roof: roof.xf };
}

/**
 * The FMX's bin: a box with bevelled lower edges on its subframe, the rails along
 * its top, middle and bevel (a reflective strip on the bevel), the headboard
 * rising into a cab protector, the tailgate hinged at the top, the bulk heaps (the
 * kit tipper's load parts) fitted to the bin, the ram; and on the chassis the
 * fuel and AdBlue tanks (left) and the battery box (right), the exhaust stack.
 */
export function volvoFmxBin(k: Kit, b: BodySpec, p: OwnBodyPlace): void {
  const x0 = p.ox - b.to;
  const x1 = p.ox - b.from;
  const hw = b.hw ?? 1.27;
  const F = b.floor;
  const T = b.top;
  const bev = 0.3;
  const hwb = hw - 0.18;
  // the subframe and its rear hinge
  k.blk("chassis", x0 + 0.05, x1 - 0.05, p.frame - 0.02, F - 0.004, -0.46, 0.46);
  k.blk("steel", x0 + 0.1, x0 + 0.3, p.frame - 0.06, F - 0.002, -0.52, 0.52);
  // the floor, the walls (the bevel and the upright wall), headboard and tailgate
  k.blk("body", x0, x1, F, F + 0.08, -hwb + 0.02, hwb - 0.02);
  for (const s of [-1, 1]) {
    const bevel: Ring = [[s * hwb, F], [s * hw, F + bev], [s * (hw - 0.06), F + bev], [s * (hwb - 0.06), F]];
    k.m.sweep("body", "x", bevel, x0, bevel, x1);
    k.blk("body", x0, x1, F + bev, T, ...ord(s * (hw - 0.06), s * hw));
  }
  const end = (top: number): Ring => [[-hwb, F], [hwb, F], [hw, F + bev], [hw, top], [-hw, top], [-hw, F + bev]];
  k.m.sweep("body", "x", end(T + 0.5), x1 - 0.08, end(T + 0.5), x1);
  k.m.sweep("body", "x", end(T - 0.02), x0, end(T - 0.02), x0 + 0.08);
  k.keep("body", x0, x1, F, T, -hw, hw);
  // the cab protector: the headboard's top bent forward
  k.slab("body", [[x1 - 0.06, T + 0.46, -hw + 0.04], [x1 - 0.06, T + 0.46, hw - 0.04], [x1 + 0.14, T + 0.56, hw - 0.04], [x1 + 0.14, T + 0.56, -hw + 0.04]], [0, -0.05, 0]);
  // the rails: the top rail, a middle stiffener, the bevel rail with its reflective strip, the corner posts
  for (const s of [-1, 1]) {
    k.sidePanel("body2", s, hw, x0 + 0.005, x1 - 0.005, T - 0.12, T - 0.005, 0.035, 0.04);
    k.sidePanel("body2", s, hw, x0 + 0.02, x1 - 0.02, F + 0.72, F + 0.78, 0.02, 0.03);
    k.sidePanel("body2", s, hw, x0 + 0.02, x1 - 0.02, F + bev - 0.02, F + bev + 0.07, 0.025, 0.03);
    k.sidePanel("plate", s, hw, x0 + 0.1, x1 - 0.1, F + bev + 0.005, F + bev + 0.045, 0.035, 0.02);
    for (const [a, c] of [[x0 + 0.005, x0 + 0.1], [x1 - 0.1, x1 - 0.005]] as const) k.sidePanel("body2", s, hw, a, c, F + bev + 0.07, T - 0.12, 0.02, 0.03);
  }
  // the tailgate: its frame, two stiffeners, the hinges over it, the lamps' bar under the bin is the chassis'
  k.endPanel("body2", -1, x0, -hw + 0.02, hw - 0.02, T - 0.14, T - 0.03, 0.02, 0.03);
  for (const z of [-0.55, 0.55]) k.endPanel("body2", -1, x0, z - 0.04, z + 0.04, F + 0.1, T - 0.14, 0.02, 0.03);
  for (const s of [-1, 1]) k.blk("steel", x0 - 0.06, x0 + 0.04, T - 0.06, T + 0.04, ...ord(s * (hw - 0.3), s * (hw - 0.08)));
  // the headboard's front: two uprights and a cross member
  for (const z of [-0.7, 0.7]) k.endPanel("body2", 1, x1, z - 0.05, z + 0.05, F + 0.1, T + 0.46, 0.02, 0.03);
  k.endPanel("body2", 1, x1, -hw + 0.04, hw - 0.04, F + 0.7, F + 0.8, 0.02, 0.03);
  // the bulk heaps, one per bulk look, on the bin's floor and inside its bevels (docs/models/loads.md)
  const fl = F + 0.08;
  if (b.load === "gravel") {
    const sec = (crown: number): Ring => [
      [-(hw - 0.23), fl + 0.005], [hw - 0.23, fl + 0.005], [hw - 0.085, F + bev + 0.02], [hw - 0.085, T - 0.16],
      [0.45, crown], [-0.45, crown], [-(hw - 0.085), T - 0.16], [-(hw - 0.085), F + bev + 0.02],
    ];
    for (const look of BULK_LOOKS)
      k.load(look.commodities, (x0 + x1) / 2, fl, () => k.m.scope("heap", () => {
        k.m.sweep(look.mat, "x", sec(T - 0.12), x0 + 0.1, sec(T - 0.03), x0 + 0.7);
        k.m.sweep(look.mat, "x", sec(T - 0.03), x0 + 0.7, sec(T - 0.03), x1 - 0.7, false);
        k.m.sweep(look.mat, "x", sec(T - 0.03), x1 - 0.7, sec(T - 0.12), x1 - 0.1);
      }));
  }
  // the ram: a telescopic cylinder ahead of the headboard
  k.cylY("steel", x1 + 0.13, 0, p.frame - 0.05, F + 0.25, 0.11, 10);
  k.cylY("chrome", x1 + 0.13, 0, F + 0.25, F + 0.75, 0.08, 10);
  // the exhaust stack behind the cab's right corner, its heat shield
  const xs = p.cabBack - 0.085;
  k.cylY("steel", xs, 0.98, p.frame - 0.2, p.cabTop + 0.35, 0.065, 10);
  k.blk("trim", xs - 0.06, xs + 0.06, p.frame + 0.9, p.frame + 1.6, 1.06, 1.1);
  k.keep("steel", xs - 0.065, xs + 0.065, p.frame, p.cabTop + 0.35, 0.915, 1.045, 10);
}

/**
 * The FMX's tanks and battery box between the second steered axle and the drive
 * axles (u0..u1), clear of the wheels: an aluminium fuel tank and the
 * AdBlue tank on the left, the battery box under its chequer-plate cover on the right.
 */
export function volvoFmxTanks(k: Kit, ox: number, u0: number, u1: number, frame: number, zo: number): void {
  const xa = ox - u1;
  const xb = ox - u0;
  const zt = zo - 0.06;
  const r = 0.3;
  const yt = frame - 0.02 - r;
  // the fuel tank and its straps
  k.cylX("alloy", xb - 1.2, xb, yt, -(zt - r), r, 12);
  for (const x of [xb - 1.05, xb - 0.2]) k.cylX("trim", x - 0.03, x + 0.03, yt, -(zt - r), r + 0.012, 12);
  k.keep("alloy", xb - 1.2, xb, yt - r, yt + r, -zt, -(zt - 2 * r), 14);
  k.cylX("plate", xa + 0.05, xb - 1.26, yt + 0.05, -(zt - 0.22), 0.22, 10);
  // the battery box
  k.blk("alloy", xb - 0.95, xb - 0.05, yt - 0.3, frame - 0.04, 0.55, zt);
  k.blk("steel", xb - 0.93, xb - 0.07, frame - 0.05, frame - 0.01, 0.56, zt - 0.01);
  k.endPanel("trim", 1, xb - 0.05, 0.62, zt - 0.06, yt - 0.25, yt - 0.18, 0.01, 0.02);
  k.keep("alloy", xb - 0.95, xb - 0.05, yt - 0.3, frame - 0.04, 0.55, zt, 14);
}
