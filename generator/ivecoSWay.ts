// The Iveco S-Way (2019-) on the world truck kit (docs/models/world-trucks.md):
// its own cab face, cab details and semi-trailers, drawn through the kit's
// design hooks (`CabSpec.caboverFace`, `TrailerSpec.trailerOwnBody`). The face:
// the wide inverted-trapezoid grille with its five silver chevron bars reaching
// down to the bumper, the slim LED head lamps wrapping round the lower corners,
// the black band under the windscreen and the black sun visor standing out over
// it; the high AS roof; the side wind deflectors behind the cab; the chassis
// skirts between the wheels; the door window's dip toward the mirror. The
// trailers: a European curtainsider (aluminium front wall, curtains with their
// tensioning straps and buckles, rails, rear doors with locking bars) and a
// European multi-compartment aluminium fuel tanker (a flattened elliptical
// section raised over the fifth wheel, bulkhead bands, walkway, manholes and
// folding rails, the loading cabinets and hose tubes underneath, the rear valve
// box and ladder). Measured on the photographs in assets/iveco-s-way/.

import { ngon, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import {
  at, frontPanel, ord, shell, sidePanelOn, span, type BodySpec, type CaboverFace, type Kit, type Level, type TrailerBodyPlace,
} from "./truckKit.ts";

// ---------------------------------------------------------------------------
// the face (heights above the road, half widths; Edeka photo at 107 px/m)

/** The lower face's bottom (the black lip), the lip's top. */
const LIP: [number, number] = [0.3, 0.4];
/** The grille: an inverted trapezoid from its bottom to its top, half widths there. */
const GRILLE = { y0: 0.44, y1: 1.66, w0: 0.6, w1: 0.88 };
/** The grille's half width at height y. */
const grilleW = (y: number): number => GRILLE.w0 + ((GRILLE.w1 - GRILLE.w0) * (y - GRILLE.y0)) / (GRILLE.y1 - GRILLE.y0);
/** The head lamps: the inner end's bottom and the rise to the outer end, their height. */
const LAMP = { zi: 0.7, zo: 1.15, yi: 0.66, rise: 0.12, h: 0.14 };
/** The lower face's corner radius in plan. */
const LOWER_R = 0.26;

/** The lower face's levels: the black lip, then the bumper and lamp band up into the cab shell. */
function lowerLevels(f: CaboverFace): Level[] {
  const { xF, hw, bottom } = f;
  const xr = Math.max(xF - 0.62, f.place.wheelX + f.R + 0.03);
  return [
    { y: LIP[0], xf: xF - 0.05, xr, hw: hw - 0.12, rf: LOWER_R + 0.06, rr: 0.03 },
    { y: LIP[1], xf: xF - 0.005, xr, hw: hw - 0.03, rf: LOWER_R, rr: 0.03 },
    { y: bottom - 0.05, xf: xF - 0.005, xr, hw: hw - 0.03, rf: LOWER_R, rr: 0.03 },
    { y: bottom + 0.01, xf: xF - 0.01, xr, hw: hw - 0.035, rf: LOWER_R, rr: 0.03 },
  ];
}

/**
 * The lower face's plan on the right side as a polyline from the centre line to
 * the side: the flat front, then the corner's facets (as truckKit's planRing
 * draws them, three facets a quarter circle).
 */
function lowerPlan(l: Level): Array<[number, number]> {
  const cx = l.xf - l.rf;
  const cz = l.hw - l.rf;
  const pts: Array<[number, number]> = [[l.xf, 0], [l.xf, cz]];
  for (let i = 1; i <= 3; i++) {
    const a = (i * Math.PI) / 6;
    pts.push([cx + l.rf * Math.cos(a), cz + l.rf * Math.sin(a)]);
  }
  return pts;
}

/**
 * A strip on the lower face between z = za and zb (right side, za < zb) and the
 * heights yLo(z)..yHi(z), split along the plan's facets: one slab a facet, each
 * `proud` out of its facet along the facet's normal, on side s.
 */
function faceStrip(k: Kit, mat: string, l: Level, s: number, za: number, zb: number, yLo: (z: number) => number, yHi: (z: number) => number, proud: number, depth = 0.03, joint = 0): void {
  const plan = lowerPlan(l);
  for (let i = 0; i + 1 < plan.length; i++) {
    const [xa, z0] = plan[i]!;
    const [xb, z1] = plan[i + 1]!;
    // `joint` leaves a gap either side of a facet's edge (a lamp's segments, clear of its housing's walls)
    const a = Math.max(za, z0 + (z0 > za ? joint : 0));
    const b = Math.min(zb, z1 - (z1 < zb ? joint : 0));
    if (b - a < 0.005) continue;
    // the facet's outward normal in plan (x, z) and the points on it
    const len = Math.hypot(xb - xa, z1 - z0);
    const nx = (z1 - z0) / len;
    const nz = -(xb - xa) / len;
    const xAt = (z: number): number => xa + ((xb - xa) * (z - z0)) / (z1 - z0);
    const p = (z: number, y: number): Vec3 => [xAt(z) + nx * proud, y, s * (z + nz * proud)];
    k.slab(mat, [p(a, yLo(a)), p(b, yLo(b)), p(b, yHi(b)), p(a, yHi(a))], [-nx * depth, 0, -s * nz * depth]);
  }
}

/** The S-Way's face and cab details (CabSpec.caboverFace). */
export function sWayFace(k: Kit, f: CaboverFace): void {
  const { L, xF, x0, hw, zc } = f;
  const s0 = L[1]!.y;
  const s1 = L[2]!.y;
  // the lower face: the black lip and the bumper band the lamps sit in, a shell of its own
  const LL = lowerLevels(f);
  const owner = k.lastShell;
  shell(k, LL, ["trim", "cab"], zc);
  k.lastShell = owner;
  // the plate on the lip
  const lipX = (y: number): number => LL[0]!.xf + ((LL[1]!.xf - LL[0]!.xf) * (y - LIP[0])) / (LIP[1] - LIP[0]);
  k.slab("plate", [[lipX(0.31) + 0.012, 0.31, -0.26], [lipX(0.31) + 0.012, 0.31, 0.26], [lipX(0.395) + 0.012, 0.395, 0.26], [lipX(0.395) + 0.012, 0.395, -0.26]], [-0.03, 0, 0]);
  // the grille: the black trapezoid from the bumper up to the badge
  const gx = xF + 0.014;
  const { y0, y1 } = GRILLE;
  k.slab("grille", [[gx, y0, -grilleW(y0)], [gx, y0, grilleW(y0)], [gx, y1, grilleW(y1)], [gx, y1, -grilleW(y1)]], [-0.05, 0, 0]);
  k.keep("grille", xF - 0.02, xF + 0.03, y0, y1, -0.8, 0.8, 18);
  // its five chevron bars: flat in the middle, rising to the trapezoid's sides
  const bx = xF + 0.034;
  for (let i = 0; i < 5; i++) {
    const yc = 1.45 - i * 0.235;
    const w = grilleW(yc) - 0.05;
    const zs = [-w, -0.42 * w, 0, 0.42 * w, w];
    const rise = [0.13, 0.015, 0, 0.015, 0.13];
    for (let j = 0; j + 1 < zs.length; j++) {
      const za = zs[j]!;
      const zb = zs[j + 1]!;
      k.slab("alloy", [[bx, yc - 0.06 + rise[j]!, za], [bx, yc - 0.06 + rise[j + 1]!, zb], [bx, yc + 0.06 + rise[j + 1]!, zb], [bx, yc + 0.06 + rise[j]!, za]], [-0.03, 0, 0]);
    }
  }
  // the head lamps: slim, rising outward from beside the grille round the lower corners
  const band = LL[1]!;
  const yLo = (z: number): number => LAMP.yi + (LAMP.rise * (z - LAMP.zi)) / (LAMP.zo - LAMP.zi);
  for (const s of [-1, 1]) {
    faceStrip(k, "trim", band, s, LAMP.zi - 0.03, LAMP.zo + 0.03, (z) => yLo(z) - 0.03, (z) => yLo(z) + LAMP.h + 0.03, 0.01);
    faceStrip(k, "lampHead", band, s, LAMP.zi, LAMP.zo - 0.12, yLo, (z) => yLo(z) + LAMP.h, 0.022, 0.03, 0.003);
    faceStrip(k, "lampAmber", band, s, LAMP.zo - 0.11, LAMP.zo, (z) => yLo(z) + 0.02, (z) => yLo(z) + LAMP.h - 0.02, 0.022, 0.03, 0.003);
  }
  // the black band under the windscreen and the frame up its sides
  const half = hw - 0.2 - 0.04;
  frontPanel(k, "trim", L, span(half + 0.05, s0 - 0.08, s0 + 0.025, zc), 0.006);
  for (const s of [-1, 1]) {
    const zi = zc + s * (half + 0.003);
    const zo = zc + s * (half + 0.05);
    frontPanel(k, "trim", L, [[Math.min(zi, zo), s0 + 0.025], [Math.max(zi, zo), s0 + 0.025], [Math.max(zi, zo), s1 - 0.02], [Math.min(zi, zo), s1 - 0.02]], 0.006);
  }
  // the sun visor: a black wedge standing out over the windscreen, its top leaning forward
  const ys = s1 - 0.02;
  const yt = s1 + 0.26;
  const fs = at(L, ys, (l) => l.xf);
  const ft = at(L, yt, (l) => l.xf);
  const visor: Ring = [[fs - 0.08, ys], [fs + 0.03, ys], [fs + 0.1, yt], [ft - 0.08, yt]];
  k.m.sweep("trim", "z", visor, zc - hw + 0.06, visor, zc + hw - 0.06);
  k.keep("trim", fs - 0.08, fs + 0.1, ys, yt, zc - hw + 0.06, zc + hw - 0.06, 16);
  // the door window's dip toward the mirror, below the kit's side window
  const pillar = (y: number): number => at(L, y, (l) => l.xf) - (l0(L).rf) - 0.06;
  const wy0 = s0 + 0.02;
  for (const s of [-1, 1]) {
    sidePanelOn(k, "glass", L, s, [[pillar(wy0) - 0.62, wy0 - 0.004], [pillar(wy0), wy0 - 0.004], [pillar(1.84), 1.84], [pillar(wy0) - 0.16, 1.84]], zc);
  }
  // the side wind deflectors behind the cab, from the chassis up to the roof
  const top = L[L.length - 1]!.y;
  for (const s of [-1, 1]) {
    const z = zc + s * (hw + 0.005);
    k.slab("cab", [[x0 + 0.03, f.bottom, z], [x0 - 0.3, f.bottom, z], [x0 - 0.3, top - 0.22, z], [x0 + 0.03, top - 0.1, z]], [0, 0, -s * 0.07]);
    k.keep("cab", x0 - 0.3, x0 + 0.02, f.bottom, top - 0.15, ...ord(s * (hw - 0.065), s * (hw + 0.005)), 14);
  }
  // the step fairing under the door and the deflectors, in the cab's colour, over the kit's steps
  // (truckKit caboverCab: from behind the front wheel's sweep back to 0.7 m or 0.3 m behind the cab)
  const sx1 = f.place.wheelX - f.R - 0.02;
  const sx0 = Math.max(x0 - 0.3, sx1 - 0.7);
  for (const s of [-1, 1]) {
    k.sidePanel("cab", s, hw - 0.04, sx0, sx1, 0.45, f.bottom - 0.01, 0.035, 0.035);
    for (const y of [0.52, 0.84]) k.sidePanel("trim", s, hw - 0.04, sx0 + 0.12, sx1 - 0.06, y, y + 0.1, 0.045, 0.02);
  }
  k.keep("cab", sx0, sx1, 0.45, f.bottom - 0.01, -hw + 0.005, hw - 0.005, 13);
  // the chassis skirts between the cab's steps and the drive wheels, over the fuel tanks
  const zones = f.place.zones ?? [];
  if (zones.length > 1) {
    const rearZone = zones[zones.length - 1]!;
    const xa = rearZone[1] + 0.06;
    const xEnd = sx0 - 0.03;
    if (xEnd - xa > 0.5) {
      for (const s of [-1, 1]) {
        k.sidePanel("cab", s, 1.15, xa, xEnd, 0.42, 1.06, 0.035, 0.035);
        k.sidePanel("trim", s, 1.15, xa + 0.02, xEnd - 0.02, 0.43, 0.5, 0.047, 0.02);
      }
      k.keep("cab", xa, xEnd, 0.42, 1.06, -1.185, 1.185, 12);
    }
  }
}

const l0 = (L: readonly Level[]): Level => L[0]!;

// ---------------------------------------------------------------------------
// the curtainsider

/** A European curtainsider body (TrailerSpec.trailerOwnBody). */
export function sWayCurtain(k: Kit, b: BodySpec, p: TrailerBodyPlace): void {
  const x0 = p.ox - b.to;
  const x1 = p.ox - b.from;
  const hw = b.hw ?? 1.27;
  const { floor, top } = b;
  // the body: roof and walls in the body colour, the curtains on the sides
  k.blk("body", x0, x1, floor, top, -hw, hw);
  k.keep("canvas", x0 + 0.08, x1 - 0.08, floor, top - 0.07, -hw, hw);
  k.keep("body", x0 + 0.08, x1 - 0.08, top - 0.07, top, -hw, hw, 26);
  k.keep("body", x1 - 0.08, x1, floor, top, -hw, hw, 24);
  for (const s of [-1, 1]) {
    // the bottom rail and the roof rail, the corner posts
    k.sidePanel("body2", s, hw, x0 + 0.005, x1 - 0.005, floor + 0.005, floor + 0.17, 0.02, 0.03);
    k.sidePanel("body2", s, hw, x0 + 0.005, x1 - 0.005, top - 0.12, top - 0.005, 0.02, 0.03);
    k.sidePanel("body2", s, hw, x1 - 0.09, x1 - 0.005, floor + 0.17, top - 0.12, 0.02, 0.03);
    k.sidePanel("body2", s, hw, x0 + 0.005, x0 + 0.09, floor + 0.17, top - 0.12, 0.02, 0.03);
    // the curtain
    k.sidePanel("canvas", s, hw, x0 + 0.09, x1 - 0.09, floor + 0.17, top - 0.12, 0.01, 0.02);
    // its tensioning straps down to their buckles on the bottom rail
    const n = Math.round((x1 - x0 - 0.3) / 0.6);
    for (let i = 0; i <= n; i++) {
      const x = x0 + 0.15 + ((x1 - x0 - 0.3) * i) / n;
      k.sidePanel("trim", s, hw, x - 0.02, x + 0.02, floor + 0.17, top - 0.13, 0.022, 0.02);
      k.sidePanel("steel", s, hw, x - 0.03, x + 0.03, floor + 0.05, floor + 0.2, 0.035, 0.03);
    }
    // the side marker lamps along the bottom rail
    for (let i = 1; i <= 4; i++) {
      const x = x0 + ((x1 - x0) * i) / 5 + 0.3;
      k.sidePanel("marker", s, hw, x - 0.04, x + 0.04, floor + 0.06, floor + 0.12, 0.03, 0.02);
    }
  }
  // the front wall: its corner posts and the clearance lamps at its top
  for (const s of [-1, 1]) {
    k.endPanel("body2", 1, x1, ...ord(s * (hw - 0.09), s * (hw - 0.005)), floor + 0.005, top - 0.005, 0.012);
    k.endPanel("marker", 1, x1, ...ord(s * (hw - 0.3), s * (hw - 0.18)), top - 0.1, top - 0.04, 0.02);
  }
  k.endPanel("body2", 1, x1, -hw + 0.09, hw - 0.09, top - 0.12, top - 0.005, 0.012);
  // the rear portal: posts, header and sill; the two doors' seam and their four locking bars
  for (const s of [-1, 1]) k.endPanel("body2", -1, x0, ...ord(s * (hw - 0.1), s * (hw - 0.005)), floor + 0.005, top - 0.005, 0.012);
  k.endPanel("body2", -1, x0, -hw + 0.1, hw - 0.1, top - 0.16, top - 0.005, 0.012);
  k.endPanel("body2", -1, x0, -hw + 0.1, hw - 0.1, floor + 0.005, floor + 0.14, 0.012);
  k.endPanel("seam", -1, x0, -0.012, 0.012, floor + 0.14, top - 0.16, 0.012, 0.02);
  for (const z of [-0.78, -0.3, 0.3, 0.78]) {
    k.blk("steel", x0 - 0.045, x0 - 0.015, floor + 0.08, top - 0.1, z - 0.02, z + 0.02);
    k.blk("trim", x0 - 0.06, x0 - 0.02, floor + 1.15, floor + 1.3, z - 0.03, z + 0.03);
  }
}

// ---------------------------------------------------------------------------
// the fuel tanker

/** The tank's section: a flattened ellipse (superellipse) between `bottom` and `top`, half width hw, scaled by f about its centre. */
function tankRing(hw: number, bottom: number, top: number, f = 1): Ring {
  const n = 20;
  const e = 2 / 3.4;
  const ry = (top - bottom) / 2;
  const yc = (top + bottom) / 2;
  const pow = (v: number): number => Math.sign(v) * Math.pow(Math.abs(v), e);
  return ngon(n, 1, Math.PI / n).map(([a, b]) => [pow(a) * hw * f, yc + pow(b) * ry * f]);
}

/** The tank's lower surface at |z|: its height above the road. */
function tankUnder(hw: number, bottom: number, top: number, z: number): number {
  const ry = (top - bottom) / 2;
  const u = Math.min(1, Math.abs(z) / hw);
  return (top + bottom) / 2 - ry * Math.pow(1 - Math.pow(u, 3.4), 1 / 3.4);
}

/** The tank's front section's bottom (raised over the fifth wheel) and where it drops to the main bottom, metres back of the trailer's front. */
const RAISED = { bottom: 1.52, to: 3.0, drop: 3.5 };

/** A European multi-compartment aluminium fuel tank semi-trailer body (TrailerSpec.trailerOwnBody). */
export function sWayTank(k: Kit, b: BodySpec, p: TrailerBodyPlace): void {
  const x0 = p.ox - b.to;
  const x1 = p.ox - b.from;
  const hw = b.hw ?? 1.235;
  const { floor, top } = b;
  const xRaise = p.ox - RAISED.to;
  const xDrop = p.ox - RAISED.drop;
  const main = (f = 1): Ring => tankRing(hw, floor, top, f);
  const front = (f = 1): Ring => tankRing(hw, RAISED.bottom, top, f);
  // the shell: the rear head, the main barrel, the step up, the raised front barrel, the front head
  const m = k.m;
  m.sweep("alloy", "x", main(0.82), x0, main(0.97), x0 + 0.12);
  m.sweep("alloy", "x", main(0.97), x0 + 0.12, main(1), x0 + 0.26, false);
  m.sweep("alloy", "x", main(1), x0 + 0.26, main(1), xDrop, false);
  m.sweep("alloy", "x", main(1), xDrop, front(1), xRaise, false);
  m.sweep("alloy", "x", front(1), xRaise, front(1), x1 - 0.26, false);
  m.sweep("alloy", "x", front(1), x1 - 0.26, front(0.97), x1 - 0.12, false);
  m.sweep("alloy", "x", front(0.97), x1 - 0.12, front(0.82), x1);
  k.keep("alloy", x0, xDrop, floor, top, -hw, hw);
  k.keep("alloy", xDrop, x1, RAISED.bottom, top, -hw, hw);
  // the bulkhead bands between the five compartments
  for (let i = 1; i < 5; i++) {
    const x = x1 - ((x1 - x0) * i) / 5;
    if (x > xDrop - 0.1 && x < xRaise + 0.1) continue;
    const r = x > xRaise ? tankRing(hw, RAISED.bottom, top, 1.01) : tankRing(hw, floor, top, 1.01);
    m.sweep("body2", "x", r, x - 0.04, r, x + 0.04);
  }
  // the saddle under the raised front, down to the underframe
  k.blk("chassis", xRaise + 0.1, x1 - 0.15, p.frame - 0.02, RAISED.bottom + 0.06, -0.55, 0.55);
  // the walkway along the top, the manhole domes, the folded rails on their posts
  k.blk("steel", x0 + 0.45, x1 - 0.45, top - 0.02, top + 0.05, -0.3, 0.3);
  for (let i = 0; i < 5; i++) {
    const x = x1 - ((x1 - x0) * (i + 0.5)) / 5;
    k.cylY("steel", x, 0, top - 0.02, top + 0.11, 0.27, 10);
    k.cylY("trim", x, 0, top + 0.11, top + 0.14, 0.12, 8);
  }
  const posts = 6;
  for (const z of [-0.6, 0.6]) {
    k.rod("alloy", [x0 + 0.55, top + 0.3, z], [x1 - 0.55, top + 0.3, z], 0.025, 6);
    for (let i = 0; i < posts; i++) {
      const x = x0 + 0.6 + ((x1 - x0 - 1.2) * i) / (posts - 1);
      k.rod("alloy", [x, top - 0.05, z], [x, top + 0.3, z], 0.022, 6);
    }
  }
  k.keep("steel", x0 + 0.45, x1 - 0.45, top - 0.02, top + 0.3, -0.62, 0.62, 10);
  // underneath: the loading cabinets ahead of the axles and the hose tubes over them
  const frontAxle = Math.max(...p.axles);
  const cab0 = frontAxle + p.wheel + 0.25;
  const cabEnd = Math.min(xDrop - 0.2, cab0 + 2.1);
  const tubeEnd = Math.min(xDrop - 0.1, p.ox - 4.25);
  for (const s of [-1, 1]) {
    const [za, zb] = ord(s * 0.68, s * 1.15);
    k.blk("body2", cab0, cabEnd, 0.55, 0.98, za, zb);
    k.sidePanel("seam", s, 1.15, (cab0 + cabEnd) / 2 - 0.01, (cab0 + cabEnd) / 2 + 0.01, 0.58, 0.95, 0.008, 0.02);
    k.sidePanel("trim", s, 1.15, cab0 + 0.15, cab0 + 0.35, 0.8, 0.86, 0.012, 0.02);
    k.sidePanel("trim", s, 1.15, cabEnd - 0.35, cabEnd - 0.15, 0.8, 0.86, 0.012, 0.02);
    for (const y of [1.12, 1.3]) {
      const zt = s * 0.95;
      const r = Math.min(0.085, tankUnder(hw, floor, top, 0.95 + 0.085) - y - 0.01);
      if (r > 0.04) k.cylX("alloy", frontAxle + p.wheel + 0.2, tubeEnd, y, zt, r, 10);
    }
  }
  k.keep("body2", cab0, cabEnd, 0.55, 0.98, -1.15, 1.15, 14);
  // the rear: the valve box over the underrun, the ADR plate on it, the ladder up the rear head
  const rx = p.rear;
  k.blk("chassis", rx + 0.06, x0 + 0.2, 0.84, tankUnder(hw, floor, top, 0.9) - 0.02, -0.9, 0.9);
  k.endPanel("art", -1, rx + 0.06, -0.2, 0.2, 0.9, 1.18, 0.012);
  for (const z of [-0.75, -0.45, 0.45, 0.75]) k.cylX("steel", rx + 0.02, rx + 0.07, 0.94, z, 0.05, 8);
  const lx = x0 - 0.06;
  for (const z of [-0.2, 0.2]) k.rod("steel", [lx, 1.32, z], [lx, top + 0.32, z], 0.02, 6);
  for (let i = 0; i < 8; i++) {
    const y = 1.45 + ((top + 0.2 - 1.45) * i) / 7;
    k.rod("steel", [lx, y, -0.2], [lx, y, 0.2], 0.016, 4);
  }
}
