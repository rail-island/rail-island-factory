// The Kenworth W900L's own shapes on the world truck kit (docs/models/world-trucks.md,
// "Kenworth W900"): the long hood with its narrow chrome grille and the emblem on its
// crown, the swept fenders with the twin rectangular lamps in chrome pods, the
// wrap-round chrome bumper, the cowl-mounted air cleaners, the cab with its split flat
// windscreen and drop visor, the raised-roof sleeper, the twin stacks with their heat
// shields at the cab's back corners, the chrome step boxes; and its two trailers, a
// US 53 ft dry van (sheet and post, skirts) and a petroleum tank (elliptical
// aluminium barrel, walkway, rollover rails, side rails, hose tubes, valve cabinet).
// Drawn through the kit's bespoke hooks (CabSpec.bespokeCab, BodySpec.bespokeBody),
// modelled on the photographs in assets/kenworth-w900/ (SOURCES.md gives each one's
// use and the figures). Metres; u back from the nose, x = ox - u.

import { ngon, type Ring } from "./meshBuilder.ts";
import { plate } from "./vehicleParts.ts";
import {
  axleY, frontPanel, ord, shell, sidePanelOn, sweepR,
  type BodySpec, type CabPlace, type CabResult, type CabSpec, type Kit, type Level,
} from "./truckKit.ts";
import type { BodyPlace } from "./truckBodies.ts";

// ---------------------------------------------------------------------------
// the tractor's figures (u back of the nose, y above the road)

/** The bumper's face, depth, bottom and top. */
const BUMPER = { u: 0.02, d: 0.21, y0: 0.38, y1: 0.92, hw: 1.22 };
/**
 * The hood: its front (the grille's plane) and rear (the cowl, the windscreen's foot), its half
 * width at the grille and at the cowl (it widens back from the grille), its top at the front and
 * at the cowl, its sides' foot. 2.1 m of hood to 0.95 m of cab inside the 130 in BBC.
 */
const HOOD = { u0: 0.28, u1: 2.38, hw0: 0.57, hw1: 0.72, top0: 1.9, top1: 2.03, foot: 1.12 };
/** The grille: outer half width, bottom and top of the chrome surround (standing over the hood's crown). */
const GRILLE = { hw: 0.6, y0: 0.8, y1: 2.04, frame: 0.065, bars: 13 };
/** The cab: its front and back, half width, bottom and roof; the windscreen's foot, head and rake. */
const CAB = { u0: 2.38, u1: 3.33, hw: 1.04, y0: 1.24, top: 2.96, s0: 2.04, s1: 2.62, rake: 0.2 };
/** The raised-roof sleeper: its back and its roof, where the roof's slope from the cab ends. */
const SLEEPER = { u1: 5.15, top: 3.45, slope: 0.4 };

/** Superellipse radius in direction a (radians from forward) of half axes front `af`, rear `ar`, up `b`. */
function superR(a: number, af: number, ar: number, b: number, e = 4): number {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return 1 / Math.pow(Math.pow(Math.abs(c) / (c >= 0 ? af : ar), e) + Math.pow(Math.abs(s) / b, e), 1 / e);
}

/**
 * The W900L's cab, hood and sleeper in place of the kit's US hood cab: what the
 * kit's chassis needs back (the back wall, the steps' end for the fuel tanks, the
 * width the tanks may reach).
 */
export function w900Cab(k: Kit, c: CabSpec, p: CabPlace): CabResult {
  void c;
  const X = (u: number): number => p.ox - u;
  const ay = axleY(p.r);
  const R = sweepR(p.r, p.w);
  const ax = p.wheelX;

  // --- the bumper: a chrome face across, its ends wrapped back round the corners
  {
    const { y0, y1, hw, d } = BUMPER;
    const xf = X(BUMPER.u);
    const xr = Math.min(xf - d, ax + R + 0.03);
    k.mass("chrome", xr, xf, y0, y1, -hw + 0.24, hw - 0.24, 30);
    for (const s of [-1, 1]) {
      const z0 = s * (hw - 0.24);
      const z1 = s * hw;
      k.slab("chrome", [[xr, y0 + 0.02, z0], [xf, y0 + 0.02, z0], [xf - 0.09, y0 + 0.02, z1], [xr, y0 + 0.02, z1]], [0, y1 - y0 - 0.04, 0]);
      // the indicator and the fog lamp in the bumper's face near its ends
      k.endPanel("lampAmber", 1, xf, ...ord(s * (hw - 0.42), s * (hw - 0.3)), y1 - 0.16, y1 - 0.08, 0.008, 0.02);
      k.endPanel("trim", 1, xf, ...ord(s * (hw - 0.62), s * (hw - 0.5)), y0 + 0.1, y0 + 0.2, 0.008, 0.02);
      // the tow slots
      k.endPanel("seam", 1, xf, ...ord(s * 0.42, s * 0.5), y1 - 0.2, y1 - 0.13, 0.006, 0.02);
    }
    k.endPanel("plate", 1, xf, -0.27, 0.27, y0 + 0.08, y0 + 0.24, 0.01);
    // the bumper's brackets back to the frame
    k.pair("chassis", xr - 0.25, xr + 0.01, 0.62, 0.78, 0.3, 0.42);
  }

  // --- the hood: a crowned top over straight sides, widening back from the grille to the cowl
  const hoodHw = (u: number): number => HOOD.hw0 + ((HOOD.hw1 - HOOD.hw0) * (u - HOOD.u0)) / (HOOD.u1 - HOOD.u0);
  const hood = (hw: number, top: number): Ring => {
    const { foot } = HOOD;
    return [[-hw, foot], [hw, foot], [hw, top - 0.13], [hw - 0.03, top - 0.05], [hw - 0.1, top - 0.01], [hw - 0.2, top], [-hw + 0.2, top], [-hw + 0.1, top - 0.01], [-hw + 0.03, top - 0.05], [-hw, top - 0.13]];
  };
  k.m.sweep("cab", "x", hood(HOOD.hw1, HOOD.top1), X(HOOD.u1), hood(HOOD.hw0, HOOD.top0), X(HOOD.u0));
  k.keep("cab", X(HOOD.u1), X(HOOD.u0), HOOD.foot, HOOD.top1, -(HOOD.hw0 + HOOD.hw1) / 2, (HOOD.hw0 + HOOD.hw1) / 2, 40);
  // the radiator and the engine's sides below the hood, inside the steered tyres' sweep
  const core = Math.min(0.44, p.zo - p.w / 2 - R - 0.02);
  k.blk("grille", X(HOOD.u1 - 0.4), X(HOOD.u0 + 0.035), 0.66, HOOD.foot + 0.02, -core, core);
  // the hood's chrome nameplate on its sides, following their taper
  for (const s of [-1, 1]) {
    const z = (u: number): number => s * (hoodHw(u) + 0.006);
    k.slab("chrome", [[X(1.5), 1.66, z(1.5)], [X(0.95), 1.66, z(0.95)], [X(0.95), 1.71, z(0.95)], [X(1.5), 1.71, z(1.5)]], [0, 0, -s * 0.02]);
  }

  // --- the grille: the chrome surround over the hood's crown, the dark core, the vertical bars, the emblem on top
  {
    const xg = X(HOOD.u0);
    const { hw, y0, y1, frame } = GRILLE;
    k.endPanel("chrome", 1, xg, -hw, -hw + frame, y0, y1, 0.035, 0.07);
    k.endPanel("chrome", 1, xg, hw - frame, hw, y0, y1, 0.035, 0.07);
    k.endPanel("chrome", 1, xg, -hw + frame, hw - frame, y1 - 0.07, y1, 0.035, 0.07);
    k.endPanel("chrome", 1, xg, -hw + frame, hw - frame, y0, y0 + 0.05, 0.035, 0.07);
    // the surround's top standing over the hood's crown, a chrome cap running back onto it
    k.blk("chrome", xg - 0.16, xg - 0.02, HOOD.top0 - 0.03, y1 - 0.01, -hw + 0.04, hw - 0.04);
    k.endPanel("grille", 1, xg, -hw + frame, hw - frame, y0 + 0.05, y1 - 0.07, 0.012, 0.03);
    k.keep("chrome", xg, xg + 0.035, y0, y1, -hw, hw, 50);
    for (let i = 0; i < GRILLE.bars; i++) {
      const z = -hw + frame + ((2 * (hw - frame)) * (i + 0.5)) / GRILLE.bars;
      k.endPanel("chrome", 1, xg, z - 0.014, z + 0.014, y0 + 0.05, y1 - 0.07, 0.028, 0.02);
    }
    // the emblem: a chrome shield rising over the crown, its red centre
    k.slab("chrome", [[xg + 0.03, y1 - 0.03, -0.075], [xg + 0.03, y1 - 0.03, 0.075], [xg + 0.03, y1 + 0.1, 0.06], [xg + 0.03, y1 + 0.13, 0], [xg + 0.03, y1 + 0.1, -0.06]], [-0.05, 0, 0]);
    k.endPanel("reflector", 1, xg + 0.03, -0.04, 0.04, y1 + 0.0, y1 + 0.09, 0.01, 0.02);
  }

  // --- the fenders: full swept shells round the steered wheels, from the bumper's top well ahead
  // of the wheel over it and back in a long tail to the step box; their inner arch stays outside
  // the tyre's sweep at full lock (rIn), so they come down low without touching it
  const fz0 = HOOD.hw0 - 0.02;
  const fz1 = BUMPER.hw;
  const rIn = R + 0.05;
  const n = 12;
  const a0 = 40;
  const a1 = 172;
  const angles = Array.from({ length: n + 1 }, (_, i) => ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180);
  // over the top the tyre's sweep at lock is only its tread's half width: the arch closes down there
  const rAt = (a: number): number => R + 0.005 + (rIn - R - 0.005) * Math.abs(Math.cos(a));
  const inner: Ring = angles.map((a) => [ax + rAt(a) * Math.cos(a), ay + rAt(a) * Math.sin(a)]);
  const outer: Ring = angles.map((a) => {
    const r = Math.max(rAt(a) + 0.07, superR(a, 0.57, 1.15, 0.8, 3));
    return [ax + r * Math.cos(a), ay + r * Math.sin(a)];
  });
  const lip: Ring = angles.map((a) => {
    const r = Math.max(rAt(a) + 0.05, superR(a, 0.55, 1.1, 0.76, 3));
    return [ax + r * Math.cos(a), ay + r * Math.sin(a)];
  });
  for (const s of [-1, 1]) {
    plate(k.m, "cab", outer, inner, ...ord(s * fz0, s * (fz1 - 0.06)));
    // the rolled outer edge, a little lower and shorter
    plate(k.m, "cab", lip, inner, ...ord(s * (fz1 - 0.06), s * fz1));
    k.keep("cab", ax - 1.0, ax + 0.55, ay + R * 0.55, ay + 0.8, ...ord(s * fz0, s * fz1), 26);
    // the twin rectangular head lamps in a chrome pod on the fender's front, an amber marker on top
    const xp = X(0.32);
    const zc = s * 0.9;
    k.blk("chrome", xp - 0.14, xp, 1.01, 1.22, zc - 0.22, zc + 0.22);
    for (const dz of [-0.1, 0.1]) k.endPanel("lampHead", 1, xp, zc + dz - 0.085, zc + dz + 0.085, 1.05, 1.18, 0.01, 0.02);
    k.endPanel("lampAmber", 1, xp, zc - 0.2, zc + 0.2, 0.97, 1.0, 0.006, 0.02);
    k.blk("marker", X(0.66), X(0.56), 1.26, 1.33, zc - 0.04, zc + 0.04);
    // the air cleaner at the cab's front corner, by the cowl: a tall chrome canister, its cap and the pipe into the hood
    const zf = s * 1.12;
    const xc = X(2.3);
    k.cylY("chrome", xc, zf, 1.3, 2.05, 0.19, 12);
    k.cylY("steel", xc, zf, 2.05, 2.11, 0.16, 12);
    k.cylY("trim", xc, zf, 1.22, 1.3, 0.15, 10);
    for (const y of [1.5, 1.88]) k.cylY("steel", xc, zf, y, y + 0.035, 0.195, 12);
    k.rod("chrome", [X(2.2), 1.75, s * (hoodHw(2.2) - 0.02)], [X(2.2), 1.75, zf - s * 0.15], 0.08, 8);
    k.keep("chrome", xc - 0.19, xc + 0.19, 1.3, 2.08, ...ord(zf - 0.19, zf + 0.19), 18);
  }

  // --- the cab: upright sides, the split flat windscreen raked a little, the roof's edge rounded in
  const xF = X(CAB.u0);
  const x0 = X(CAB.u1);
  const hw = CAB.hw;
  const L: Level[] = [
    { y: CAB.y0, xf: xF, xr: x0, hw, rf: 0.06, rr: 0.05 },
    { y: CAB.s0, xf: xF, xr: x0, hw, rf: 0.06, rr: 0.05 },
    { y: CAB.s1, xf: xF - CAB.rake, xr: x0, hw: hw - 0.01, rf: 0.06, rr: 0.05 },
    { y: CAB.top - 0.06, xf: xF - CAB.rake - 0.03, xr: x0, hw: hw - 0.03, rf: 0.06, rr: 0.05 },
    { y: CAB.top, xf: xF - CAB.rake - 0.1, xr: x0 + 0.02, hw: hw - 0.12, rf: 0.05, rr: 0.05 },
  ];
  shell(k, L, ["cab"], 0, 45);
  const half = hw - 0.1;
  frontPanel(k, "glass", L, [[-half, CAB.s0 + 0.04], [-0.04, CAB.s0 + 0.04], [-0.04, CAB.s1 - 0.03], [-half + 0.02, CAB.s1 - 0.03]]);
  frontPanel(k, "glass", L, [[0.04, CAB.s0 + 0.04], [half, CAB.s0 + 0.04], [half - 0.02, CAB.s1 - 0.03], [0.04, CAB.s1 - 0.03]]);
  k.pane("front", [xF, xF - CAB.rake], [CAB.s0 + 0.04, CAB.s1 - 0.03], [-half, half]);
  // the drop visor over the windscreen, its cab lamps on top
  {
    const xv = xF - CAB.rake - 0.02;
    k.slab("cab", [[xv, CAB.top - 0.03, -hw + 0.03], [xv, CAB.top - 0.03, hw - 0.03], [xv + 0.3, CAB.top - 0.16, hw - 0.03], [xv + 0.3, CAB.top - 0.16, -hw + 0.03]], [0, -0.04, 0]);
    k.keep("cab", xv, xv + 0.3, CAB.top - 0.2, CAB.top - 0.03, -hw + 0.03, hw - 0.03, 15);
    for (const z of [-0.84, -0.42, 0, 0.42, 0.84]) k.blk("marker", xv + 0.12, xv + 0.2, CAB.top - 0.1, CAB.top - 0.03, z - 0.05, z + 0.05);
    // the air horns on the roof
    for (const s of [-1, 1]) k.cylX("chrome", x0 + 0.35, x0 + 0.85, CAB.top + 0.05, s * 0.35, 0.04, 8);
  }
  // the doors and their windows, the steps' chrome boxes below them
  for (const s of [-1, 1]) {
    const pil = (y: number): number => L[1]!.xf + ((L[2]!.xf - L[1]!.xf) * (y - CAB.s0)) / (CAB.s1 - CAB.s0) - 0.1;
    const wy0 = CAB.s0 + 0.03;
    const wy1 = CAB.s1 - 0.04;
    const xb = X(3.1);
    sidePanelOn(k, "glass", L, s, [[xb, wy0], [pil(wy0), wy0], [pil(wy1), wy1], [xb, wy1]]);
    if (s > 0) k.pane("side", [xb, pil(wy0)], [wy0, wy1], [-hw, hw], 20);
    // the door's seams and its handle
    const xd = X(3.2);
    sidePanelOn(k, "seam", L, s, [[xd - 0.015, CAB.y0 + 0.08], [xd, CAB.y0 + 0.08], [xd, wy1 + 0.03], [xd - 0.015, wy1 + 0.03]], 0, 0.006, 0.02);
    sidePanelOn(k, "seam", L, s, [[xd, wy1 + 0.02], [pil(wy1 + 0.03), wy1 + 0.02], [pil(wy1 + 0.03), wy1 + 0.035], [xd, wy1 + 0.035]], 0, 0.006, 0.02);
    sidePanelOn(k, "seam", L, s, [[X(2.56), CAB.y0 + 0.08], [X(2.545), CAB.y0 + 0.08], [X(2.545), wy0 - 0.02], [X(2.56), wy0 - 0.02]], 0, 0.006, 0.02);
    sidePanelOn(k, "chrome", L, s, [[xd + 0.06, 1.86], [xd + 0.24, 1.86], [xd + 0.24, 1.9], [xd + 0.06, 1.9]], 0, 0.012, 0.02);
    // the chrome strip along the cab's bottom
    sidePanelOn(k, "chrome", L, s, [[x0 + 0.03, CAB.y0 + 0.02], [xF - 0.08, CAB.y0 + 0.02], [xF - 0.08, CAB.y0 + 0.07], [x0 + 0.03, CAB.y0 + 0.07]], 0, 0.008, 0.02);
    // the step box: chrome tread plate, two steps, under the door
    const [z0, z1] = ord(s * 0.72, s * 1.16);
    const sx0 = X(3.3);
    const sx1 = Math.min(X(2.04), ax - R - 0.05);
    k.mass("alloy", sx0, sx1, 0.62, CAB.y0 - 0.01, z0, z1, 24);
    k.blk("alloy", sx0 + 0.05, sx1 - 0.05, 0.4, 0.45, ...ord(s * 0.86, s * 1.2));
    k.blk("trim", sx0 + 0.08, sx1 - 0.08, 0.45, 0.62, ...ord(s * 0.86, s * 0.9));
    k.blk("trim", sx0 + 0.1, sx1 - 0.1, 0.86, 0.9, ...ord(s * 1.16, s * 1.17));
    // the West Coast mirror: its arms from the door and its tall head, the spot mirror below
    const xm = X(2.62);
    const zm = s * (hw + 0.27);
    k.rod("chrome", [xm, 1.95, s * (hw - 0.01)], [xm, 1.95, zm], 0.015, 6);
    k.rod("chrome", [xm, 2.5, s * (hw - 0.01)], [xm, 2.5, zm], 0.015, 6);
    k.blk("chrome", xm - 0.04, xm + 0.04, 1.9, 2.55, ...ord(zm - s * 0.05, zm + s * 0.05));
    k.blk("glass", xm - 0.062, xm - 0.04, 1.93, 2.52, ...ord(zm - s * 0.04, zm + s * 0.04));
    k.cylZ("chrome", xm + 0.02, 1.82, ...ord(zm, zm + s * 0.04), 0.08, 10);
  }

  // --- the raised-roof sleeper: its roof rising from the cab's, its side window and luggage door
  const xs1 = X(SLEEPER.u1);
  const SL: Level[] = [
    { y: CAB.y0, xf: x0 + 0.04, xr: xs1, hw, rf: 0.04, rr: 0.1 },
    { y: CAB.top - 0.04, xf: x0 + 0.04, xr: xs1, hw, rf: 0.04, rr: 0.1 },
    { y: SLEEPER.top - 0.1, xf: x0 - SLEEPER.slope, xr: xs1, hw: hw - 0.01, rf: 0.08, rr: 0.1 },
    { y: SLEEPER.top, xf: x0 - SLEEPER.slope - 0.12, xr: xs1 + 0.06, hw: hw - 0.1, rf: 0.08, rr: 0.1 },
  ];
  shell(k, SL, ["cab"], 0, 44);
  for (const s of [-1, 1]) {
    // the tall window with its rounded ends (a pair of facets either end), the luggage door below
    const xw = X(4.25);
    sidePanelOn(k, "glass", SL, s, [[xw - 0.13, 2.38], [xw - 0.06, 2.3], [xw + 0.06, 2.3], [xw + 0.13, 2.38], [xw + 0.13, 3.12], [xw + 0.06, 3.2], [xw - 0.06, 3.2], [xw - 0.13, 3.12]]);
    sidePanelOn(k, "seam", SL, s, [[xw - 0.2, 1.42], [xw + 0.2, 1.42], [xw + 0.2, 1.45], [xw - 0.2, 1.45]], 0, 0.006, 0.02);
    sidePanelOn(k, "seam", SL, s, [[xw - 0.2, 1.42], [xw - 0.17, 1.42], [xw - 0.17, 2.02], [xw - 0.2, 2.02]], 0, 0.006, 0.02);
    sidePanelOn(k, "seam", SL, s, [[xw + 0.17, 1.42], [xw + 0.2, 1.42], [xw + 0.2, 2.02], [xw + 0.17, 2.02]], 0, 0.006, 0.02);
    sidePanelOn(k, "seam", SL, s, [[xw - 0.2, 1.99], [xw + 0.2, 1.99], [xw + 0.2, 2.02], [xw - 0.2, 2.02]], 0, 0.006, 0.02);
    sidePanelOn(k, "chrome", SL, s, [[xs1 + 0.06, CAB.y0 + 0.02], [x0 + 0.02, CAB.y0 + 0.02], [x0 + 0.02, CAB.y0 + 0.07], [xs1 + 0.06, CAB.y0 + 0.07]], 0, 0.008, 0.02);
    // the sleeper's clearance lamps along its roof's back corners
    k.blk("marker", xs1 + 0.1, xs1 + 0.2, SLEEPER.top - 0.2, SLEEPER.top - 0.12, ...ord(s * (hw - 0.02), s * (hw + 0.02)));
  }

  // --- the twin stacks at the cab's back corners: chrome pipes, perforated heat shields, the tops cut back
  for (const s of [-1, 1]) {
    const xs = x0 - 0.12;
    const z = s * (hw + 0.1);
    k.cylY("chrome", xs, z, 0.95, 3.92, 0.065, 10);
    k.cylY("steel", xs, z, 1.55, 2.85, 0.085, 10);
    k.rod("chrome", [xs, 3.9, z], [xs - 0.08, 4.07, z], 0.065, 10);
    k.blk("chrome", xs + 0.06, x0 + 0.01, 2.5, 2.56, ...ord(z - s * 0.02, s * (hw - 0.02)));
    k.blk("chrome", xs + 0.06, x0 + 0.01, 1.65, 1.71, ...ord(z - s * 0.02, s * (hw - 0.02)));
    k.keep("chrome", xs - 0.07, xs + 0.07, 1.0, 4.0, z - 0.07, z + 0.07, 16);
    // the elbow into the exhaust below the cab
    k.rod("chrome", [xs, 0.95, z], [xs + 0.2, 0.8, s * 0.7], 0.06, 8);
  }

  // the deck plate behind the sleeper, between the rails
  k.blk("alloy", xs1 - 0.5, xs1 - 0.02, p.frame - 0.005, p.frame + 0.02, -0.55, 0.55);

  return { back: xs1, top: SLEEPER.top, hw: BUMPER.hw, front: X(BUMPER.u), steps: X(3.3) - 0.05, roof: L[L.length - 1]!.xf };
}

// ---------------------------------------------------------------------------
// the trailers

const bodyX = (b: BodySpec, p: BodyPlace): [number, number] => [p.ox - b.to, p.ox - b.from];

/** The 53 ft dry van: aluminium sheet and post sides, rails, the front wall, the rear doors, the skirts, the lamps. */
export function w900DryVan(k: Kit, b: BodySpec, p: BodyPlace): void {
  const [x0, x1] = bodyX(b, p);
  const hw = b.hw ?? 1.29;
  const { floor, top } = b;
  k.mass("body", x0, x1, floor, top, -hw, hw);
  for (const s of [-1, 1]) {
    // the bottom rail with its DOT tape, the top rail, the logistic posts
    k.sidePanel("body2", s, hw, x0 + 0.004, x1 - 0.004, floor + 0.004, floor + 0.22, 0.014);
    k.sidePanel("body2", s, hw, x0 + 0.004, x1 - 0.004, top - 0.09, top - 0.004, 0.014);
    const n = Math.round((x1 - x0) / 0.61);
    for (let i = 1; i < n; i++) {
      const x = x0 + ((x1 - x0) * i) / n;
      k.sidePanel("body2", s, hw, x - 0.022, x + 0.022, floor + 0.22, top - 0.09, 0.008, 0.02);
      if (i % 2 === 0) k.sidePanel(i % 4 === 0 ? "reflector" : "plate", s, hw, x - 0.2, x + 0.2, floor + 0.07, floor + 0.13, 0.026, 0.02);
    }
    for (const [a, c] of [[x0 + 0.004, x0 + 0.1], [x1 - 0.1, x1 - 0.004]] as const) k.sidePanel("body2", s, hw, a, c, floor + 0.22, top - 0.09, 0.016);
    // the amber side markers along the bottom rail, the red one at the rear
    for (const f of [0.02, 0.5, 0.98]) {
      const x = x0 + 0.15 + (x1 - x0 - 0.3) * f;
      k.sidePanel(f < 0.1 ? "lampTail" : "marker", s, hw, x - 0.05, x + 0.05, floor + 0.14, floor + 0.2, 0.03, 0.02);
    }
    // the aero skirt from behind the landing gear to the axles
    const legs = p.ox - 3.2;
    const ax0 = p.ox - (b.to - 2.6) + 0.6;
    if (legs - ax0 > 2) k.sidePanel("body2", s, hw - 0.06, ax0, legs - 0.3, 0.42, floor - 0.02, 0.0, 0.025);
  }
  // the front wall's corner caps and its rail, the clearance lamps on top
  k.endPanel("body2", 1, x1, -hw + 0.004, hw - 0.004, top - 0.12, top - 0.004, 0.012);
  k.endPanel("body2", 1, x1, -hw + 0.004, hw - 0.004, floor + 0.004, floor + 0.16, 0.012);
  for (const s of [-1, 1]) k.endPanel("body2", 1, x1, ...ord(s * (hw - 0.1), s * (hw - 0.004)), floor + 0.16, top - 0.12, 0.012);
  for (const z of [-1.1, 1.1]) k.endPanel("marker", 1, x1, z - 0.05, z + 0.05, top - 0.1, top - 0.03, 0.02);
  // the rear frame, the two doors with their hinges and four locking bars, the lamps
  k.endPanel("body2", -1, x0, -hw + 0.004, hw - 0.004, top - 0.16, top - 0.004, 0.012);
  for (const s of [-1, 1]) k.endPanel("body2", -1, x0, ...ord(s * (hw - 0.09), s * (hw - 0.004)), floor + 0.004, top - 0.16, 0.012);
  k.endPanel("seam", -1, x0, -0.012, 0.012, floor + 0.05, top - 0.18, 0.01, 0.02);
  for (const z of [-0.85, -0.3, 0.3, 0.85]) k.endPanel("steel", -1, x0, z - 0.02, z + 0.02, floor + 0.1, top - 0.2, 0.016, 0.02);
  for (const s of [-1, 1]) for (const y of [floor + 0.4, (floor + top) / 2, top - 0.45]) k.endPanel("steel", -1, x0, ...ord(s * (hw - 0.2), s * (hw - 0.09)), y, y + 0.08, 0.018, 0.02);
  for (const z of [-0.9, -0.45, 0, 0.45, 0.9]) k.endPanel("lampTail", -1, x0, z - 0.04, z + 0.04, top - 0.12, top - 0.05, 0.022, 0.02);
  // the rear underride guard's posts from the kit's bar up to the floor
  for (const s of [-1, 1]) k.blk("chassis", x0 + 0.03, x0 + 0.13, 0.6, floor - 0.004, ...ord(s * 0.4, s * 0.5));
}

/** The petroleum tank: an elliptical aluminium barrel with dished heads, the walkway, rails, hose tubes and the valve cabinet. */
export function w900Tank(k: Kit, b: BodySpec, p: BodyPlace): void {
  const [x0, x1] = bodyX(b, p);
  const ry = (b.top - b.floor) / 2;
  const rz = Math.min(b.hw ?? 1.22, 1.22);
  const yc = b.floor + ry;
  const N = 20;
  const ring = (f: number, g = f): Ring => ngon(N, 1, Math.PI / N).map(([a, c]) => [a * rz * f, yc + c * ry * g]);
  const head = 0.32;
  k.m.sweep("body", "x", ring(1), x0 + head, ring(1), x1 - head, false);
  k.m.sweep("body", "x", ring(0.97), x0 + head * 0.35, ring(1), x0 + head, false);
  k.m.sweep("body", "x", ring(0.8), x0 + 0.03, ring(0.97), x0 + head * 0.35, false);
  k.m.sweep("body", "x", ring(0.5), x0, ring(0.8), x0 + 0.03);
  k.m.sweep("body", "x", ring(1), x1 - head, ring(0.97), x1 - head * 0.35, false);
  k.m.sweep("body", "x", ring(0.97), x1 - head * 0.35, ring(0.8), x1 - 0.03, false);
  k.m.sweep("body", "x", ring(0.8), x1 - 0.03, ring(0.5), x1);
  // the low detail: the barrel as a full-width middle and narrower bands above and below it
  k.keep("body", x0, x1, yc - ry * 0.6, yc + ry * 0.6, -rz, rz);
  k.keep("body", x0 + 0.1, x1 - 0.1, b.floor, yc - ry * 0.6 + 0.02, -rz * 0.72, rz * 0.72);
  k.keep("body", x0 + 0.1, x1 - 0.1, yc + ry * 0.6 - 0.02, b.top, -rz * 0.72, rz * 0.72);
  // the girth seams between the compartments
  const comps = 4;
  for (let i = 1; i < comps; i++) {
    const x = x0 + head + ((x1 - x0 - 2 * head) * i) / comps;
    k.m.sweep("alloy", "x", ring(1.008), x - 0.03, ring(1.008), x + 0.03);
  }
  // on top: the walkway's grating, a manhole per compartment, the rollover rails either side
  const yt = b.top;
  k.blk("steel", x0 + 0.6, x1 - 0.6, yt - 0.03, yt + 0.03, -0.24, 0.24);
  for (let i = 0; i < comps; i++) {
    const x = x0 + head + ((x1 - x0 - 2 * head) * (i + 0.5)) / comps;
    k.cylY("alloy", x, 0, yt - 0.02, yt + 0.1, 0.27, 10);
    k.cylY("steel", x, 0, yt + 0.1, yt + 0.13, 0.2, 10);
  }
  for (const s of [-1, 1]) {
    const z = s * 0.42;
    const y = yt - ry * (1 - Math.sqrt(Math.max(0, 1 - (0.42 / rz) ** 2)));
    k.blk("alloy", x0 + 0.5, x1 - 0.5, y - 0.03, yt + 0.13, ...ord(z - s * 0.02, z + s * 0.02));
    for (const f of [0.0, 0.5, 1.0]) {
      const x = x0 + 0.5 + (x1 - x0 - 1.0) * f;
      k.blk("alloy", x - 0.05, x + 0.05, y - 0.03, yt + 0.13, ...ord(z - s * 0.045, z + s * 0.045));
    }
  }
  // the fold-down hand rail at the front ladder, the ladder on the rear head
  for (const s of [-1, 1]) k.rod("steel", [x1 - 0.8, yt + 0.02, s * 0.2], [x1 - 0.8, yt + 0.8, s * 0.2], 0.02, 4);
  k.rod("steel", [x1 - 0.8, yt + 0.8, -0.2], [x1 - 0.8, yt + 0.8, 0.2], 0.02, 4);
  for (const s of [-1, 1]) k.rod("steel", [x0 - 0.06, b.floor + 0.2, s * 0.2], [x0 + 0.12, yt - 0.1, s * 0.2], 0.022, 4);
  for (let i = 1; i < 6; i++) {
    const f = i / 6;
    const x = x0 - 0.06 + 0.18 * f;
    const y = b.floor + 0.2 + (yt - 0.3 - b.floor) * f;
    k.rod("steel", [x, y, -0.2], [x, y, 0.2], 0.015, 4);
  }
  // the side rails along the barrel's lower edge, their red and white tape
  const yr = yc - ry * 0.62;
  const zr = rz * Math.sqrt(1 - 0.62 * 0.62) + 0.03;
  for (const s of [-1, 1]) {
    k.blk("steel", x0 + 0.4, x1 - 0.3, yr - 0.06, yr + 0.06, ...ord(s * (zr - 0.12), s * zr));
    k.keep("steel", x0 + 0.4, x1 - 0.3, yr - 0.06, yr + 0.06, ...ord(s * (zr - 0.12), s * zr), 10);
    const nn = Math.floor((x1 - x0 - 0.8) / 0.6);
    for (let i = 0; i < nn; i++) {
      const x = x0 + 0.45 + i * 0.6;
      k.sidePanel(i % 2 ? "reflector" : "plate", s, zr, x, x + 0.3, yr - 0.035, yr + 0.035, 0.008, 0.02);
    }
    // the brackets from the rail up into the barrel
    for (const f of [0.15, 0.5, 0.85]) {
      const x = x0 + (x1 - x0) * f;
      k.blk("steel", x - 0.05, x + 0.05, yr, yr + 0.22, ...ord(s * (zr - 0.3), s * (zr - 0.05)));
    }
  }
  // the belly: the product lines' manifold and its valves between the saddle and the axles
  k.blk("steel", x0 + 2.9, x1 - 3.2, b.floor - 0.2, b.floor + 0.12, -0.3, 0.3);
  for (let i = 0; i < comps; i++) {
    const x = x0 + head + ((x1 - x0 - 2 * head) * (i + 0.5)) / comps;
    if (x > x0 + 2.9 && x < x1 - 3.2) k.cylY("trim", x, 0, b.floor - 0.35, b.floor - 0.18, 0.1, 8);
  }
  // the hose tubes under the rail, the valve cabinet on the left between them and the axles
  const legs = p.ox - 3.2;
  const tx1 = legs - 0.25;
  const tx0 = x0 + 3.0;
  for (const s of [-1, 1]) {
    k.cylX("alloy", tx0, tx1, 1.05, s * 1.02, 0.1, 10);
    k.cylX("steel", tx1 - 0.02, tx1 + 0.02, 1.05, s * 1.02, 0.115, 10);
    for (const f of [0.2, 0.8]) {
      const x = tx0 + (tx1 - tx0) * f;
      k.blk("chassis", x - 0.04, x + 0.04, 1.05, yr - 0.05, ...ord(s * 0.92, s * 1.1));
    }
  }
  k.mass("body2", tx0 - 0.95, tx0 - 0.1, 0.7, yr - 0.06, -1.15, -0.75, 12);
  k.endPanel("seam", 1, tx0 - 0.1, -1.1, -0.8, 0.75, yr - 0.12, 0.006, 0.02);
  // the saddles: the upper coupler under the front, the subframe under the rear over the axles
  k.blk("chassis", x1 - 1.6, x1 - 0.3, p.under ?? b.floor - 0.06, yc - ry * 0.7, -0.5, 0.5);
  k.blk("chassis", x0 + 0.1, x0 + 3.0, 0.98, yc - ry * 0.72, -0.5, 0.5);
  k.blk("chassis", x0 - 0.12, x0 + 0.6, 0.55, 1.0, -0.5, 0.5);
}
