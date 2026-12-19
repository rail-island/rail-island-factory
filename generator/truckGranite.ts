// The Mack Granite's own cab and its US dump body on the world truck kit
// (docs/models/world-trucks.md, "The Mack Granite"): the set-forward front axle
// under the long square hood, the tall chrome grille surround with its dipped
// top and the bulldog on the hood, the black fender flares round the front
// wheels, the polished steel bumper, the day cab with its split windscreen and
// West Coast mirrors, the step box, tank and exhaust stack under and behind the
// cab; and the US dump body: a smooth bin with a rounded lower edge, its cab
// protector reaching over the roof, the tall tailgate posts, the tarp arms and
// the bulk heaps (the kit's load parts) inside the bin. Drawn when a spec sets
// `CabSpec.granite` and `BodySpec.usDumpBin` (truckBodies.ts dispatches here).
// Measured on the photographs in assets/mack-granite-dump/ (SOURCES.md).
//
// Axes and units as the kit's: metres, +X forward, +Y up, +Z right. `u` is
// metres back from the truck's nose.

import type { Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { arc, plate } from "./vehicleParts.ts";
import { BULK_LOOKS } from "./loadKit.ts";
import {
  at, axleY, frontPanel, ord, shell, sidePanelOn, sweepR,
  type BodySpec, type CabPlace, type CabResult, type CabSpec, type Kit, type Level,
} from "./truckKit.ts";

/** A symmetric convex hood section (z, y): straight sides from `bottom` to `side`, rounded shoulders to the crown `top`. */
function hoodSection(hw: number, bottom: number, side: number, top: number): Ring {
  const right: Array<[number, number]> = [[hw, bottom], [hw, side], [hw - 0.1, side + (top - side) * 0.6], [hw * 0.62, top]];
  return [...right, ...right.map(([z, y]): [number, number] => [-z, y]).reverse()];
}

/**
 * The Granite's cab (CabSpec.granite): the hood and its face, the fender
 * flares, the bumper, the day cab, the steps, tank, DPF and battery box under
 * it, the exhaust stack behind it.
 */
export function graniteCab(k: Kit, c: CabSpec, p: CabPlace): CabResult {
  const h = c.hood!;
  const X = (u: number): number => p.ox - u;
  const ay = axleY(p.r);
  const R = sweepR(p.r, p.w);
  const ua = p.ox - p.wheelX;
  const hw = c.width / 2;
  // the nose: the bumper, the hood's face; the cowl, where the hood meets the cab
  const uFace = 0.3;
  const uCowl = uFace + h.length;
  const uBack = uCowl + c.length;
  if (ua - R < uFace + 0.1) throw new Error(`granite: the front wheel's sweep reaches the hood's face (${(ua - R).toFixed(2)})`);
  // the hood's bottom over the steered wheels and its side's half width
  const hb = Math.max(ay + R + 0.25, 1.38);
  const hhw = h.hw;
  const side = h.top - 0.25;
  const bumperTop = 0.96;

  // --- the hood: the face narrower than the hood, its cheeks chamfered back to the full width,
  // then straight to the cowl (into the cab)
  const fhw = hhw - 0.18;
  const uCheek = uFace + 0.15;
  const A = hoodSection(fhw, hb, side - 0.06, h.top - 0.1);
  const B = hoodSection(hhw, hb, side - 0.02, h.top - 0.06);
  const C = hoodSection(hhw, hb, side + 0.04, h.top);
  k.m.sweep("cab", "x", A, X(uFace), B, X(uCheek));
  k.m.sweep("cab", "x", B, X(uCheek), C, X(uCowl + 0.04));
  // at low detail the hood is one box from the bumper's top, the fascia's front at mid height
  k.keep("cab", X(uCowl), X(uFace + 0.05), bumperTop + 0.02, h.top, -hhw, hhw, 28);
  // the crest along the hood's top from the bulldog back to the cowl
  k.slab("cab", [[X(uCheek), h.top - 0.045, -0.07], [X(uCheek), h.top - 0.045, 0.07], [X(uCowl - 0.05), h.top + 0.012, 0.07], [X(uCowl - 0.05), h.top + 0.012, -0.07]], [0, -0.04, 0]);
  // the fascia under the face, its cheeks chamfered as the hood's: ahead of the steered wheels' sweep
  const uFas = Math.min(ua - R - 0.04, uFace + 0.1);
  const cheek = (u: number): number => fhw + ((hhw - fhw) * (u - uFace)) / (uCheek - uFace);
  const fy0 = bumperTop + 0.02;
  const fy1 = hb + 0.03;
  const fas = (u: number): Ring => [[-cheek(u), fy0], [cheek(u), fy0], [cheek(u), fy1], [-cheek(u), fy1]];
  k.m.sweep("cab", "x", fas(uFace + 0.01), X(uFace + 0.01), fas(uFas), X(uFas));
  // the core between the wheels down to the frame, the skirt behind the arch to the cab's step
  const core = Math.min(0.46, p.zo - p.w / 2 - R - 0.02);
  k.blk("chassis", X(uCowl + 0.07), X(uFas), 0.62, hb + 0.01, -core, core);
  const uSkirt = ua + 0.9;
  if (uSkirt < uCowl) k.pair("cab", X(uCowl + 0.04), X(uSkirt), 0.95, hb + 0.01, core + 0.4, hhw);

  // the grille: the chrome surround with its dipped top on a dark shadow line, the black insert,
  // its bars, the band with the four letters
  const xf = X(uFace);
  const gw = 0.62;
  const gy0 = bumperTop + 0.04;
  const gTop = h.top - 0.1 - 0.04;
  const dip = 0.1;
  const face = (mat: string, proud: number, depth: number, pts: Array<[number, number]>): void => k.slab(mat, pts.map(([z, y]): Vec3 => [xf + proud, y, z]), [-depth, 0, 0]);
  for (const s of [-1, 1]) {
    // each half reaches over the centre line into the other, so no two faces meet there
    face("seam", 0.008, 0.03, [[-s * 0.02, gy0 - 0.03], [s * (gw + 0.025), gy0 - 0.03], [s * (gw + 0.025), gTop + 0.025], [-s * 0.02, gTop - dip + 0.02]]);
    face("chrome", 0.018, 0.03, [[-s * 0.01, gy0], [s * gw, gy0], [s * gw, gTop], [-s * 0.01, gTop - dip]]);
  }
  face("grille", 0.03, 0.02, [[-gw + 0.08, gy0 + 0.07], [gw - 0.08, gy0 + 0.07], [gw - 0.08, gTop - dip - 0.06], [-gw + 0.08, gTop - dip - 0.06]]);
  const bars = 6;
  for (let i = 0; i < bars; i++) {
    const y = gy0 + 0.13 + ((gTop - dip - 0.22 - gy0) * i) / (bars - 1);
    face("chrome", 0.042, 0.02, [[-gw + 0.1, y], [gw - 0.1, y], [gw - 0.1, y + 0.035], [-gw + 0.1, y + 0.035]]);
  }
  const by = (gy0 + gTop - dip) / 2 + 0.02;
  face("grille", 0.052, 0.02, [[-0.43, by - 0.075], [0.43, by - 0.075], [0.43, by + 0.075], [-0.43, by + 0.075]]);
  // the four letters, chrome on the band
  for (let i = 0; i < 4; i++) {
    const z = -0.3 + i * 0.2;
    face("chrome", 0.062, 0.02, [[z - 0.075, by - 0.05], [z + 0.075, by - 0.05], [z + 0.075, by + 0.05], [z - 0.075, by + 0.05]]);
  }
  // the head lamps on the fascia's corners: a dark housing round the corner, two lenses ahead,
  // the indicator on the cheek
  const ly0 = gy0 + 0.04;
  const ly1 = gy0 + 0.26;
  const xl = X(uFace + 0.01);
  // a point on the cheek's chamfer, t from its front (0) to its back (1), `proud` out of it
  const nlen = Math.hypot(uFas - uFace - 0.01, cheek(uFas) - cheek(uFace + 0.01));
  const cn = [(cheek(uFas) - cheek(uFace + 0.01)) / nlen, (uFas - uFace - 0.01) / nlen];
  const onCheek = (s: number, t: number, y: number, proud: number): Vec3 => {
    const u = uFace + 0.01 + t * (uFas - uFace - 0.01);
    return [X(u) + cn[0]! * proud, y, s * (cheek(u) + cn[1]! * proud)];
  };
  for (const s of [-1, 1]) {
    const zf = (z: number): number => s * z;
    k.slab("trim", [[xl + 0.012, ly0, zf(gw + 0.04)], [xl + 0.012, ly0, zf(fhw - 0.005)], [xl + 0.012, ly1 + 0.03, zf(fhw - 0.005)], [xl + 0.012, ly1, zf(gw + 0.04)]], [-0.03, 0, 0]);
    k.slab("trim", [onCheek(s, 0.03, ly0, 0.012), onCheek(s, 0.85, ly0, 0.012), onCheek(s, 0.85, ly1 + 0.05, 0.012), onCheek(s, 0.03, ly1 + 0.03, 0.012)], [-cn[0]! * 0.03, 0, -s * cn[1]! * 0.03]);
    for (const [z0, z1] of [[gw + 0.07, gw + 0.19], [gw + 0.21, fhw - 0.04]] as const) {
      k.slab("lampHead", [[xl + 0.024, ly0 + 0.05, zf(z0)], [xl + 0.024, ly0 + 0.05, zf(z1)], [xl + 0.024, ly1 - 0.03, zf(z1)], [xl + 0.024, ly1 - 0.03, zf(z0)]], [-0.03, 0, 0]);
    }
    k.slab("lampAmber", [onCheek(s, 0.15, ly0 + 0.05, 0.024), onCheek(s, 0.75, ly0 + 0.05, 0.024), onCheek(s, 0.75, ly1 - 0.01, 0.024), onCheek(s, 0.15, ly1 - 0.02, 0.024)], [-cn[0]! * 0.03, 0, -s * cn[1]! * 0.03]);
  }
  // the bulldog on the hood's nose
  k.blk("chrome", X(uFace + 0.3), X(uFace + 0.12), h.top - 0.1, h.top + 0.05, -0.035, 0.035);
  k.blk("chrome", X(uFace + 0.22), X(uFace + 0.12), h.top + 0.02, h.top + 0.1, -0.04, 0.04);
  // the vents on the hood's sides, ahead of the cowl
  for (const s of [-1, 1]) {
    const v0 = uCowl - 0.55;
    const v1 = uCowl - 0.15;
    k.sidePanel("grille", s, hhw, X(v1), X(v0), side - 0.2, side - 0.02, 0.006, 0.02);
    for (const y of [side - 0.145, side - 0.085]) k.sidePanel("cab", s, hhw, X(v1) + 0.02, X(v0) - 0.02, y, y + 0.025, 0.014, 0.02);
  }

  // the black fender flares round the front wheels' arches, down to a mud flap behind
  const d = Math.PI / 180;
  const rIn = hb - ay + 0.01;
  for (const s of [-1, 1]) {
    const [z0, z1] = ord(s * (hhw - 0.14), s * (p.zo + 0.04));
    plate(k.m, "trim", arc(p.wheelX, ay, rIn + 0.17, 48 * d, 188 * d, 7), arc(p.wheelX, ay, rIn, 48 * d, 188 * d, 7), z0, z1);
    k.blk("rubber", p.wheelX - rIn - 0.15, p.wheelX - rIn - 0.13, 0.32, ay - 0.05, ...ord(s * (p.zo - p.w), s * (p.zo + 0.02)));
  }

  // at low detail one black band across the hood, its ends the flares
  k.keep("trim", p.wheelX - rIn * 0.7, p.wheelX + rIn * 0.7, hb - 0.12, hb + 0.17, -(p.zo + 0.04), p.zo + 0.04, 26);

  // the polished steel bumper, the plate on it, the tow eyes
  const bhw = Math.max(hw, p.zo + 0.02) - 0.02;
  k.mass("chrome", X(0.28), X(0), 0.55, bumperTop, -bhw, bhw, 30);
  k.endPanel("plate", 1, X(0), -0.16, 0.16, 0.6, 0.76);
  for (const s of [-1, 1]) k.endPanel("chassis", 1, X(0), ...ord(s * 0.55, s * 0.7), 0.62, 0.72, 0.012);

  // the cab: a day cab with a raked split windscreen and a rounded roof edge
  const xc = X(uCowl);
  const xr = X(uBack);
  const [s0, s1] = c.screen;
  const rf = c.corner ?? 0.1;
  const L: Level[] = [
    { y: c.floor, xf: xc, xr, hw, rf, rr: 0.05 },
    { y: s0, xf: xc - 0.01, xr, hw, rf, rr: 0.05 },
    { y: s1, xf: xc - c.rake, xr, hw, rf, rr: 0.05 },
    { y: c.top - 0.05, xf: xc - c.rake - 0.07, xr: xr + 0.01, hw: hw - 0.03, rf, rr: 0.06 },
    { y: c.top, xf: xc - c.rake - 0.2, xr: xr + 0.05, hw: hw - 0.12, rf: rf * 0.8, rr: 0.06 },
  ];
  shell(k, L, ["cab"], 0);
  // the windscreen, split by its centre post
  const half = hw - rf - 0.07;
  const wy0 = s0 + 0.03;
  const wy1 = s1 - 0.03;
  frontPanel(k, "glass", L, [[-half, wy0], [-0.035, wy0], [-0.035, wy1], [-half, wy1]]);
  frontPanel(k, "glass", L, [[0.035, wy0], [half, wy0], [half, wy1], [0.035, wy1]]);
  k.pane("front", [at(L, wy0, (l) => l.xf), at(L, wy1, (l) => l.xf)], [wy0, wy1], [-half, half]);
  // the doors: the window behind the A-pillar, the seams, the handle; the grab handle behind
  const pillar = (y: number): number => at(L, y, (l) => l.xf) - rf - 0.06;
  const dRear = X(uBack - 0.37);
  const dy0 = s0 + 0.02;
  const dy1 = s1 - 0.07;
  for (const s of [-1, 1]) {
    sidePanelOn(k, "glass", L, s, [[dRear + 0.06, dy0], [pillar(dy0), dy0], [pillar(dy1), dy1], [dRear + 0.06, dy1]]);
    for (const xs of [dRear, xc - 0.06]) sidePanelOn(k, "seam", L, s, [[xs - 0.008, c.floor + 0.06], [xs + 0.008, c.floor + 0.06], [xs + 0.008, s1 - 0.02], [xs - 0.008, s1 - 0.02]], 0, 0.005, 0.02);
    sidePanelOn(k, "seam", L, s, [[dRear + 0.06, s0 - 0.17], [dRear + 0.2, s0 - 0.17], [dRear + 0.2, s0 - 0.13], [dRear + 0.06, s0 - 0.13]], 0, 0.012, 0.02);
    k.rod("chrome", [dRear - 0.12, c.floor + 0.25, s * (hw + 0.05)], [dRear - 0.12, s1 - 0.1, s * (hw + 0.05)], 0.018, 6);
    for (const y of [c.floor + 0.25, s1 - 0.1]) k.blk("chrome", dRear - 0.14, dRear - 0.1, y - 0.02, y + 0.02, ...ord(s * (hw - 0.01), s * (hw + 0.06)));
  }
  k.pane("side", [dRear + 0.06, pillar(dy0)], [dy0, dy1], [-hw, hw], 20);
  // the back window
  k.endPanel("glass", -1, xr, -0.5, 0.5, s0 + 0.05, s1 - 0.12, 0.01, 0.02);
  // the roof: clearance lamps along its front edge, the air horns
  const roof = L[L.length - 1]!;
  for (const z of [-0.5, -0.25, 0, 0.25, 0.5]) k.blk("marker", roof.xf - 0.12, roof.xf - 0.03, c.top - 0.01, c.top + 0.045, z * hw - 0.045, z * hw + 0.045);
  for (const s of [-1, 1]) {
    k.blk("chassis", X(uCowl + 0.75), X(uCowl + 0.7), c.top - 0.01, c.top + 0.06, ...ord(s * 0.42, s * 0.5));
    k.cylX("chrome", X(uCowl + 0.95), X(uCowl + 0.45), c.top + 0.1, s * 0.46, 0.045, 8);
  }
  // the West Coast mirrors: two chrome arms off the A-pillar, the black head; the spot mirrors on the fenders
  const mx = at(L, s1, (l) => l.xf) - 0.12;
  for (const s of [-1, 1]) {
    const z0 = s * (hw - 0.02);
    for (const y of [s0 - 0.05, s1 - 0.08]) k.blk("chrome", mx - 0.02, mx + 0.02, y - 0.015, y + 0.015, ...ord(z0, s * (hw + 0.27)));
    k.blk("trim", mx - 0.05, mx + 0.04, s0 - 0.12, s1 - 0.02, ...ord(s * (hw + 0.2), s * (hw + 0.3)));
    k.blk("glass", mx - 0.065, mx - 0.045, s0 - 0.09, s1 - 0.05, ...ord(s * (hw + 0.21), s * (hw + 0.29)));
    const base: Vec3 = [X(uCowl - 0.25), h.top - 0.06, s * (hhw - 0.1)];
    const head: Vec3 = [X(uCowl - 0.4), h.top + 0.32, s * (hhw + 0.1)];
    k.rod("chrome", base, head, 0.012, 5);
    k.m.sweep("chrome", "x", [[head[2] - 0.09, head[1] - 0.09], [head[2] + 0.09, head[1] - 0.09], [head[2] + 0.09, head[1] + 0.09], [head[2] - 0.09, head[1] + 0.09]], head[0] - 0.02, [[head[2] - 0.07, head[1] - 0.07], [head[2] + 0.07, head[1] - 0.07], [head[2] + 0.07, head[1] + 0.07], [head[2] - 0.07, head[1] + 0.07]], head[0] - 0.08);
  }

  // under the cab: the step box under the door with its chrome treads and the hanging step;
  // behind it on the left the battery box and a round tank, on the right the fuel tank and the DPF
  const uStep0 = Math.max(uCowl + 0.05, ua + R + 0.1);
  const uStep1 = uBack - 0.02;
  const zOut = p.zo - 0.08;
  k.pair("trim", X(uStep1), X(uStep0), 0.62, Math.min(c.floor - 0.03, 1.15), 0.62, zOut);
  k.keep("trim", X(uStep1), X(uStep0), 0.62, c.floor - 0.03, -zOut, zOut, 12);
  for (const y of [0.74, 1.02]) k.pair("chrome", X(uStep1 - 0.06), X(uStep0 + 0.1), y, y + 0.04, zOut - 0.2, zOut + 0.04);
  k.pair("chrome", X(uStep1 - 0.12), X(uStep0 + 0.16), 0.45, 0.49, zOut - 0.3, zOut);
  for (const u of [uStep0 + 0.2, uStep1 - 0.2]) k.pair("trim", X(u) - 0.02, X(u) + 0.02, 0.48, 0.63, zOut - 0.06, zOut - 0.02);
  const behind = (p.zones ?? []).filter(([, b]) => b < X(uBack)).map(([, b]) => b);
  const nextWheel = behind.length ? Math.max(...behind) : X(uBack + 2.5);
  const room = p.ox - nextWheel - 0.06;
  const uTank0 = uBack + 0.06;
  const uTank1 = Math.min(uTank0 + 0.9, room - 0.65);
  const tr = 0.3;
  k.cylX("chrome", X(uTank1), X(uTank0), 0.86, zOut - tr, tr, 12);
  k.blk("trim", X(uTank0 + 0.72), X(uTank0), 0.62, 1.1, -zOut, -0.6);
  const uDpf0 = uTank1 + 0.1;
  const uDpf1 = Math.min(uDpf0 + 0.55, room);
  if (uDpf1 > uDpf0 + 0.2) {
    k.cylX("steel", X(uDpf1), X(uDpf0), 0.86, zOut - 0.25, 0.25, 10);
    k.cylX("alloy", X(uDpf1), X(uDpf0), 0.86, -(zOut - 0.27), 0.27, 10);
  }
  // the exhaust stack behind the cab's left corner, in its black heat shield
  const sx = X(uBack + 0.1);
  k.cylY("chrome", sx, -(hw - 0.16), 1.05, c.top + 0.6, 0.065, 8);
  k.cylY("trim", sx, -(hw - 0.16), c.top - 0.9, c.top - 0.1, 0.085, 8);

  // the mud flaps behind the last axle, on their hanger
  const last = Math.min(...(p.zones ?? [[X(uBack + 4), 0]]).map(([a]) => a));
  for (const s of [-1, 1]) {
    k.blk("trim", last - 0.06, last + 0.02, 0.92, 0.98, ...ord(s * 0.46, s * (p.zo - 0.02)));
    k.blk("rubber", last - 0.04, last - 0.02, 0.25, 0.93, ...ord(s * (p.zo - 0.6), s * (p.zo - 0.02)));
  }

  return { back: xr, top: c.top, hw, front: X(0), steps: X(uStep1), roof: roof.xf };
}

/**
 * The US dump body (BodySpec.usDumpBin) from x0 (rear) to x1 (front): the
 * longsills on the frame, the bin with its rounded lower edge, the top rails,
 * the headboard and the cab protector over the roof, the tailgate between its
 * tall posts, the hoist, the tarp arms and roll, the mud flaps; and the kit's
 * bulk heaps (coal, iron ore, grain, stone, sand) as load parts inside the bin.
 */
export function usDumpBin(k: Kit, b: BodySpec, x0: number, x1: number, frame: number): void {
  const o = b.usDumpBin!;
  const hw = b.hw ?? 1.22;
  const f = b.floor;
  const t = b.top;
  // the longsills between the frame and the floor
  k.blk("chassis", x0 + 0.1, x1 - 0.05, frame - 0.02, f + 0.02, -0.46, 0.46);
  // the bin: the floor and each side as bent sheet, the lower edge rounded in
  const wall = 0.045;
  const out: Array<[number, number]> = [[hw, t], [hw, f + 0.36], [hw - 0.05, f + 0.17], [hw - 0.2, f + 0.04], [hw - 0.42, f]];
  for (const s of [-1, 1]) for (let i = 0; i + 1 < out.length; i++) {
    const [za, ya] = out[i]!;
    const [zb, yb] = out[i + 1]!;
    // the sheet's inner face: offset inward along the segment's normal
    const nx = -(yb - ya);
    const ny = zb - za;
    const l = Math.hypot(nx, ny);
    const [iz, iy] = [(-nx / l) * wall, (-ny / l) * wall];
    const q: Ring = [[s * za, ya], [s * zb, yb], [s * (zb + iz), yb + iy], [s * (za + iz), ya + iy]];
    k.m.sweep("body", "x", q, x0 + 0.08, q, x1 - 0.06);
  }
  k.blk("body", x0 + 0.08, x1 - 0.06, f, f + wall, -(hw - 0.4), hw - 0.4);
  k.keep("body", x0, x1, f, t, -hw, hw);
  for (const s of [-1, 1]) {
    // the boxed top rail and the rub rail along the side
    k.blk("body2", x0 + 0.07, x1 - 0.05, t - 0.12, t + 0.02, ...ord(s * (hw - 0.03), s * (hw + 0.04)));
    k.blk("body2", x0 + 0.07, x1 - 0.05, f + 0.34, f + 0.4, ...ord(s * (hw - 0.02), s * (hw + 0.02)));
  }
  // the headboard and the cab protector reaching forward over the cab's roof
  const ys = o.shieldTop;
  k.blk("body", x1 - 0.06, x1, f, ys - 0.02, -hw, hw);
  const reach = o.shieldReach;
  const prof: Ring = [[x1, ys - 0.32], [x1, ys], [x1 + reach - 0.04, ys], [x1 + reach, ys - 0.1], [x1 + reach - 0.12, ys - 0.28]];
  k.m.sweep("body", "z", prof, -hw, prof, hw);
  k.keep("body", x1, x1 + reach, ys - 0.3, ys, -hw, hw, 24);
  for (const z of [-0.8, -0.27, 0.27, 0.8]) k.endPanel("body2", 1, x1, z - 0.05, z + 0.05, t + 0.02, ys - 0.33, 0.02, 0.03);
  // clearance lamps on the protector's front edge
  for (const z of [-hw + 0.1, hw - 0.1]) k.blk("marker", x1 + reach - 0.06, x1 + reach + 0.01, ys - 0.2, ys - 0.12, z - 0.04, z + 0.04);
  // the tailgate between the posts, its apron, the tail lamps on the posts
  const post = 0.2;
  k.blk("body", x0, x0 + 0.08, f - 0.04, t + 0.06, -(hw - 0.06), hw - 0.06);
  k.blk("body2", x0 - 0.02, x0 + 0.02, t - 0.06, t + 0.075, -(hw - 0.08), hw - 0.08);
  for (const s of [-1, 1]) {
    k.blk("body", x0 - 0.04, x0 + post, f - 0.04, t + 0.2, ...ord(s * (hw - 0.1), s * (hw + 0.055)));
    k.endPanel("lampTail", -1, x0 - 0.04, ...ord(s * (hw - 0.08), s * (hw + 0.02)), f + 0.32, f + 0.44, 0.012, 0.02);
    k.endPanel("reflector", -1, x0 - 0.04, ...ord(s * (hw - 0.08), s * (hw + 0.02)), f + 0.5, f + 0.56, 0.012, 0.02);
  }
  k.slab("body", [[x0 + 0.02, f - 0.02, -(hw - 0.2)], [x0 + 0.02, f - 0.02, hw - 0.2], [x0 - 0.22, f - 0.1, hw - 0.2], [x0 - 0.22, f - 0.1, -(hw - 0.2)]], [0, -0.04, 0]);
  // the hoist ahead of the bin
  k.cylY("steel", x1 + 0.13, 0, frame - 0.1, f + 0.55, 0.1, 8);
  k.cylY("chassis", x1 + 0.13, 0, frame - 0.15, frame + 0.25, 0.14, 8);
  if (o.tarp) {
    // the tarp roll on the protector, the arms from their pivots on the sides
    k.cylZ("trim", x1 + reach - 0.14, ys + 0.06, -hw + 0.04, hw - 0.04, 0.07, 8);
    const pivot = x1 - (x1 - x0) * 0.42;
    for (const s of [-1, 1]) {
      const z = s * (hw + 0.045);
      k.blk("steel", pivot - 0.1, pivot + 0.1, f + 0.02, f + 0.2, ...ord(s * (hw - 0.02), s * (hw + 0.07)));
      k.rod("chrome", [pivot, f + 0.12, z], [x1 + reach - 0.14, ys + 0.06, z], 0.022, 6);
    }
  }
  // the heaps: one load part per bulk look, inside the bin (docs/models/loads.md); the low detail
  // keeps none, its bin a solid box to the rim as the kit's tipper
  if (b.load === "gravel") {
    const fl = f + wall;
    const heap = (lo: number): Ring => {
      const right: Array<[number, number]> = [[hw - 0.48, fl + 0.01], [hw - 0.15, fl + 0.13], [hw - 0.07, fl + 0.36], [hw - 0.07, t - 0.25 - lo], [0.5, t + 0.08 - lo]];
      return [...right, ...right.map(([z, y]): [number, number] => [-z, y]).reverse()];
    };
    const low = heap(0.45);
    const full = heap(0);
    const xa = x0 + 0.1;
    const xb = x1 - 0.08;
    for (const look of BULK_LOOKS)
      k.load(look.commodities, (xa + xb) / 2, fl, () => k.m.scope("heap", () => {
        k.m.sweep(look.mat, "x", low, xa, full, xa + 0.6);
        k.m.sweep(look.mat, "x", full, xa + 0.6, full, xb - 0.6, false);
        k.m.sweep(look.mat, "x", full, xb - 0.6, low, xb);
      }));
  }
}
