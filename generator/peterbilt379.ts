// The Peterbilt 379's own cab and trailer detail (docs/models/world-trucks.md), drawn
// on the world truck kit through its `cabDrawer` and `trailerExtras` hooks: the
// shapes the kit's generic hood cab cannot give it, measured on the photographs in
// assets/peterbilt-379/ and the published 127 in (3.23 m) bumper-to-back-of-cab
// length of the extended-hood 379.
//
// The face: the tall chrome radiator shell with the red oval emblem on its top
// band and the vertical bars in a dark mesh, a long square hood as tall as the
// shell, the fenders sweeping out of the hood's sides over the set-forward axle,
// the rectangular twin head lamps in chrome housings on the fenders' fronts with
// the turn signals at their outer ends (standard on the 379), the deep chrome
// bumper. Behind it the split flat windscreen under a drop visor, the air
// cleaners on the cowl, the West Coast mirrors, the narrow cab (2.15 m), the 63 in
// sleeper raised over the cab's roof with its rounded front, its window and
// baggage door, the chrome stacks between the cab and the sleeper, the step box
// under the door and the round chrome tanks (truckBodies.ts) behind it.
//
// Axes as the kit's: metres, +X forward, u metres back from the nose.

import { plate } from "./vehicleParts.ts";
import { ngon } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import {
  at, axleY, cabLevels, freeOf, mirrors, ord, shell, sidePanelOn, sweepR,
  type CabPlace, type CabResult, type CabSpec, type Kit, type Level, type TrailerSpec,
} from "./truckKit.ts";

/** The 379's sizes, metres back from the nose (u) and above the road (y). */
export const P379 = {
  /** The bumper: front, depth, bottom, top, half width. */
  bumper: { u: 0.02, depth: 0.22, y0: 0.42, y1: 0.84, hw: 1.22 },
  /** The radiator shell: its face, depth, bottom, top, half width; the mesh's inset. */
  shellU: 0.3, shellDepth: 0.14, shellY0: 0.74, shellY1: 1.99, shellHw: 0.57, border: 0.085,
  /** The hood: half width, its top at the shell and at the cowl, its bottom. */
  hoodHw: 0.555, hoodTop0: 1.975, hoodTop1: 2.05, hoodY0: 1.12,
  /** The fenders' front face and their top over the wheel; outer half width. */
  fenderU: 0.37, fenderTop: 1.3, fenderZ: 1.27,
  /** The air cleaners: centre u, radius, z, bottom, top. */
  cleaner: { u: 1.8, r: 0.2, z: 0.84, y0: 1.32, y1: 2.1 },
  /** The step box under the door. */
  steps: { u0: 2.1, u1: 2.97 },
  /** The stacks: radius, z out of the sleeper's side, top (13 ft 6 in). */
  stack: { r: 0.085, top: 4.1 },
};

const D = Math.PI / 180;

/** An upright ellipse's points (z, y) about (zc, yc): the emblem. */
const oval = (zc: number, yc: number, a: number, b: number, n = 12): Array<[number, number]> =>
  Array.from({ length: n }, (_, i): [number, number] => [zc + a * Math.cos((2 * Math.PI * i) / n), yc + b * Math.sin((2 * Math.PI * i) / n)]);

/**
 * The Peterbilt 379's cab (CabSpec.cabDrawer): bumper, radiator shell and grille,
 * hood, fenders and lamps, cowl and air cleaners, the cab box and its glass, visor,
 * mirrors and roof lamps, the sleeper, stacks and steps. Returns what the chassis
 * needs: the sleeper's back, the tanks' outer half width, where the steps end.
 */
export function peterbilt379Cab(k: Kit, c: CabSpec, p: CabPlace): CabResult {
  const P = P379;
  const X = (u: number): number => p.ox - u;
  const hw = c.width / 2;
  const ay = axleY(p.r);
  const R = sweepR(p.r, p.w);
  const xw = p.wheelX;

  // --- the bumper: a deep chrome channel, its ends turned back; the plate; the mounts to the frame
  const b = P.bumper;
  const xb0 = X(b.u);
  const xb1 = X(b.u + b.depth);
  k.m.prism("chrome", [[xb0, -b.hw + 0.12], [xb0, b.hw - 0.12], [xb0 - 0.1, b.hw], [xb1, b.hw], [xb1, -b.hw], [xb0 - 0.1, -b.hw]], b.y0, b.y1);
  k.keep("chrome", xb1, xb0, b.y0, b.y1, -b.hw, b.hw, 30);
  k.endPanel("plate", 1, xb0, -0.26, 0.26, b.y0 + 0.08, b.y0 + 0.24, 0.012);
  for (const s of [-1, 1]) k.blk("chassis", X(0.68), xb1 + 0.02, 0.56, 0.78, ...ord(s * 0.35, s * 0.44));

  // --- the radiator shell: chrome, the dark mesh inside its border, the vertical bars, the emblem on its top band
  const xs = X(P.shellU);
  k.mass("chrome", X(P.shellU + P.shellDepth), xs, P.shellY0, P.shellY1, -P.shellHw, P.shellHw, 28);
  // its top band rounded over: a narrower crown
  k.blk("chrome", X(P.shellU + P.shellDepth) + 0.01, xs - 0.015, P.shellY1 - 0.01, P.shellY1 + 0.025, -P.shellHw + 0.04, P.shellHw - 0.04);
  const mz = P.shellHw - P.border;
  const my0 = P.shellY0 + P.border;
  const my1 = P.shellY1 - 0.15;
  k.endPanel("grille", 1, xs, -mz, mz, my0, my1, 0.01, 0.03);
  const bars = 6;
  for (let i = 0; i < bars; i++) {
    const z = -mz + ((2 * mz) * (i + 0.5)) / bars;
    k.endPanel("chrome", 1, xs + 0.01, z - 0.013, z + 0.013, my0 + 0.01, my1 - 0.01, 0.012, 0.02);
  }
  // a horizontal bar across the middle of the mesh
  k.endPanel("chrome", 1, xs + 0.01, -mz + 0.01, mz - 0.01, (my0 + my1) / 2 - 0.012, (my0 + my1) / 2 + 0.012, 0.016, 0.02);
  // the oval emblem: red, in a chrome ring, on the shell's top band
  const ey = (my1 + P.shellY1) / 2;
  k.slab("chrome", oval(0, ey, 0.17, 0.062, 8).map(([z, y]): Vec3 => [xs + 0.01, y, z]), [-0.03, 0, 0]);
  k.slab("reflector", oval(0, ey, 0.145, 0.045, 8).map(([z, y]): Vec3 => [xs + 0.022, y, z]), [-0.03, 0, 0]);

  // --- the hood: a square section as tall as the shell, rising a little to the cowl
  const xCab = X(0.18 + c.hood!.length);
  const hood = (top: number): Array<[number, number]> => [[-P.hoodHw, P.hoodY0], [P.hoodHw, P.hoodY0], [P.hoodHw, top - 0.07], [P.hoodHw - 0.05, top], [-P.hoodHw + 0.05, top], [-P.hoodHw, top - 0.07]];
  k.m.sweep("cab", "x", hood(P.hoodTop1), xCab - 0.04, hood(P.hoodTop0), X(P.shellU + P.shellDepth) + 0.02);
  k.keep("cab", xCab, X(P.shellU + P.shellDepth), P.hoodY0, P.hoodTop0, -P.hoodHw, P.hoodHw, 27);
  // the oval emblems on the hood's sides, ahead of the axle
  for (const s of [-1, 1]) k.slab("reflector", oval(X(0.78), 1.74, 0.1, 0.04, 8).map(([x, y]): Vec3 => [x, y, s * (P.hoodHw + 0.01)]), [0, 0, -s * 0.03]);
  // the radiator and engine between the front wheels, under the hood: clear of their sweep
  const core = Math.min(0.44, p.zo - p.w / 2 - R - 0.02);
  k.blk("chassis", xCab - 0.02, X(P.shellU + P.shellDepth) + 0.01, 0.8, P.hoodY0 + 0.02, -core, core);

  // --- the fenders: out of the hood's sides over the wheel, a flat front face under the lamps
  const dF = X(P.fenderU) - xw;
  const dT = P.fenderTop - ay;
  const rIn = R + 0.055;
  const corner = Math.atan2(dT, dF) / D;
  const fenderLine = (angles: number[], inset: number): { outer: Array<[number, number]>; inner: Array<[number, number]> } => {
    const outer: Array<[number, number]> = [];
    const inner: Array<[number, number]> = [];
    for (const a of angles) {
      const ca = Math.cos(a * D);
      const sa = Math.sin(a * D);
      const d = (a <= 90 ? Math.min(ca > 1e-6 ? dF / ca : 1e9, dT / sa) : dT) - inset;
      outer.push([xw + d * ca, ay + d * sa]);
      inner.push([xw + (rIn + inset * 0.35) * ca, ay + (rIn + inset * 0.35) * sa]);
    }
    return { outer, inner };
  };
  const main = fenderLine([15, corner, 65, 90, 115, 140, 162, 180], 0);
  for (const s of [-1, 1]) {
    plate(k.m, "cab", main.outer, main.inner, ...ord(s * (P.hoodHw - 0.015), s * P.fenderZ));
    k.keep("cab", xw - dT, X(P.fenderU), ay, P.fenderTop, ...ord(s * P.hoodHw, s * P.fenderZ), 26);
    // the mud flap behind the wheel
    k.blk("rubber", xw - R - 0.17, xw - R - 0.14, 0.22, 0.86, ...ord(s * 0.9, s * 1.24));
  }
  // the head lamps: rectangular twins in a chrome housing on each fender's face, the turn signal outboard
  const xl = X(P.fenderU);
  for (const s of [-1, 1]) {
    k.blk("chrome", xl - 0.02, xl + 0.025, 1.0, 1.22, ...ord(s * 0.6, s * 1.17));
    for (const [z0, z1] of [[0.63, 0.82], [0.84, 1.03]] as const) k.endPanel("lampHead", 1, xl + 0.025, ...ord(s * z0, s * z1), 1.04, 1.18, 0.012, 0.02);
    k.endPanel("lampAmber", 1, xl + 0.025, ...ord(s * 1.05, s * 1.145), 1.04, 1.18, 0.012, 0.02);
    // the marker on the fender's side
    k.blk("marker", X(0.62), X(0.52), 1.12, 1.18, ...ord(s * (P.fenderZ - 0.02), s * (P.fenderZ + 0.012)));
  }

  // --- the cab box: the kit's levels, narrow (2.15 m), its floor over the steps
  const x0 = xCab - c.length;
  const L = cabLevels(c, xCab, x0, c.floor, 0.02);
  shell(k, L, ["cab"], 0);
  // the split flat windscreen
  const [s0, s1] = c.screen;
  const half = hw - (c.corner ?? 0.1) - 0.07;
  const wy0 = s0 + 0.03;
  const wy1 = s1 - 0.03;
  const front = (y: number): number => at(L, y, (l) => l.xf);
  for (const [za, zb] of [[-half, -0.045], [0.045, half]] as const) {
    k.slab("glass", [[front(wy0) + 0.012, wy0, za], [front(wy0) + 0.012, wy0, zb], [front(wy1) + 0.012, wy1, zb], [front(wy1) + 0.012, wy1, za]], [-0.03, 0, 0]);
  }
  k.pane("front", [front(wy0), front(wy1)], [wy0, wy1], [-half, half]);
  // the drop visor over it, chrome
  const xv = front(s1);
  const visor: Array<[number, number]> = [[xv - 0.03, s1 + 0.13], [xv + 0.3, s1 + 0.03], [xv + 0.3, s1 + 0.005], [xv - 0.03, s1 + 0.1]];
  k.m.sweep("chrome", "z", visor, -hw + 0.06, visor, hw - 0.06);
  // the door: its window under the roof, its seams, the handle
  const pillar = (y: number): number => front(y) - (c.corner ?? 0.1) - 0.05;
  const dx1 = pillar(wy0);
  const dx0 = x0 + 0.2;
  for (const s of [-1, 1]) {
    sidePanelOn(k, "glass", L, s, [[dx0 + 0.18, wy0], [dx1, wy0], [pillar(wy1), wy1 - 0.02], [dx0 + 0.18, wy1 - 0.02]]);
    if (s > 0) k.pane("side", [dx0 + 0.18, dx1], [wy0, wy1], [-hw, hw], 20);
    for (const xe of [dx0, xCab - 0.12]) sidePanelOn(k, "seam", L, s, [[xe - 0.012, c.floor + 0.06], [xe + 0.012, c.floor + 0.06], [xe + 0.012, wy1 + 0.04], [xe - 0.012, wy1 + 0.04]], 0, 0.006, 0.02);
    sidePanelOn(k, "chrome", L, s, [[dx0 + 0.08, 1.78], [dx0 + 0.26, 1.78], [dx0 + 0.26, 1.82], [dx0 + 0.08, 1.82]], 0, 0.012, 0.02);
    // the cab's bottom edge: a chrome strip with amber markers
    sidePanelOn(k, "chrome", L, s, [[x0 + 0.02, c.floor + 0.01], [xCab - 0.02, c.floor + 0.01], [xCab - 0.02, c.floor + 0.06], [x0 + 0.02, c.floor + 0.06]], 0, 0.01, 0.02);
  }
  // the roof: five amber clearance lamps along its front edge
  const roof = L[L.length - 1]!;
  for (const z of [-0.8, -0.18, 0, 0.18, 0.8]) k.blk("marker", roof.xf - 0.1, roof.xf - 0.02, roof.y - 0.01, roof.y + 0.05, z - 0.045, z + 0.045);
  mirrors(k, "post", xCab - 0.15, (s0 + s1) / 2, hw);

  // --- the air cleaners on the cowl: chrome drums, a dark band, a domed cap, on a bracket
  const ac = P.cleaner;
  for (const s of [-1, 1]) {
    const z = s * ac.z;
    const x = X(ac.u);
    k.m.prism("chrome", ngon(10, ac.r, Math.PI / 10, x, z), ac.y0, ac.y1 - 0.06);
    k.m.loft("chrome", ngon(10, ac.r, Math.PI / 10, x, z), ac.y1 - 0.06, ngon(10, ac.r * 0.7, Math.PI / 10, x, z), ac.y1);
    k.keep("chrome", x - ac.r, x + ac.r, ac.y0, ac.y1, z - ac.r, z + ac.r, 10);
    // the cowl's lamp strip behind the hood: amber markers in a chrome bar
    k.blk("chrome", xCab + 0.01, xCab + 0.05, 1.38, 1.98, ...ord(s * (P.hoodHw - 0.01), s * (P.hoodHw + 0.06)));
    k.blk("marker", xCab + 0.05, xCab + 0.065, 1.44, 1.92, ...ord(s * (P.hoodHw + 0.008), s * (P.hoodHw + 0.052)));
  }

  // --- the sleeper: 63 in, raised over the cab's roof, its front rounded into the roof
  const sl = c.sleeper!;
  const xs0 = x0 - sl.length;
  const shw = hw - 0.01;
  const SL: Level[] = [
    { y: c.floor + 0.02, xf: x0 + 0.06, xr: xs0, hw: shw, rf: 0.05, rr: 0.1 },
    { y: sl.top - 0.16, xf: x0 + 0.06, xr: xs0, hw: shw, rf: 0.05, rr: 0.1 },
    { y: sl.top, xf: x0 - 0.04, xr: xs0 + 0.08, hw: shw - 0.09, rf: 0.08, rr: 0.1 },
  ];
  shell(k, SL, ["cab"], 0);
  const ct = roof.y;
  const fair: Array<[number, number]> = [[x0 + 0.55, ct - 0.02], [x0 + 0.3, ct + 0.24], [x0 + 0.03, sl.top - 0.2], [x0 - 0.06, sl.top - 0.17], [x0 - 0.06, ct - 0.02]];
  k.m.sweep("cab", "z", fair, -shw + 0.1, fair, shw - 0.1);
  k.keep("cab", x0, x0 + 0.4, ct, sl.top - 0.17, -shw + 0.1, shw - 0.1, 12);
  for (const s of [-1, 1]) {
    // the upper window, the baggage door's outline and handle, the joint to the cab
    sidePanelOn(k, "glass", SL, s, [[xs0 + 0.72, 2.6], [xs0 + 1.12, 2.6], [xs0 + 1.15, 2.64], [xs0 + 1.15, 2.92], [xs0 + 1.12, 2.96], [xs0 + 0.72, 2.96], [xs0 + 0.69, 2.92], [xs0 + 0.69, 2.64]]);
    sidePanelOn(k, "seam", SL, s, [[xs0 + 0.32, 1.42], [xs0 + 0.92, 1.42], [xs0 + 0.92, 2.03], [xs0 + 0.32, 2.03]], 0, 0.006, 0.02);
    sidePanelOn(k, "cab", SL, s, [[xs0 + 0.345, 1.445], [xs0 + 0.895, 1.445], [xs0 + 0.895, 2.005], [xs0 + 0.345, 2.005]], 0, 0.016, 0.02);
    sidePanelOn(k, "chrome", SL, s, [[xs0 + 0.8, 1.7], [xs0 + 0.86, 1.7], [xs0 + 0.86, 1.78], [xs0 + 0.8, 1.78]], 0, 0.028, 0.02);
    sidePanelOn(k, "seam", SL, s, [[x0 + 0.02, c.floor + 0.08], [x0 + 0.05, c.floor + 0.08], [x0 + 0.05, sl.top - 0.2], [x0 + 0.02, sl.top - 0.2]], 0, 0.006, 0.02);
    // the bottom edge's chrome strip and its row of amber markers
    sidePanelOn(k, "chrome", SL, s, [[xs0 + 0.04, c.floor + 0.03], [x0 - 0.02, c.floor + 0.03], [x0 - 0.02, c.floor + 0.08], [xs0 + 0.04, c.floor + 0.08]], 0, 0.01, 0.02);
    for (let i = 0; i < 3; i++) {
      const x = xs0 + 0.2 + i * 0.6;
      sidePanelOn(k, "marker", SL, s, [[x - 0.03, c.floor + 0.035], [x + 0.03, c.floor + 0.035], [x + 0.03, c.floor + 0.075], [x - 0.03, c.floor + 0.075]], 0, 0.022, 0.02);
    }
  }
  // the sleeper's top: two chrome spot lamps on the cab's roof, ahead of the fairing
  for (const s of [-1, 1]) k.m.sweep("chrome", "x", ngon(8, 0.07, 0, s * 0.62, ct + 0.06), roof.xf - 0.35, ngon(8, 0.07, 0, s * 0.62, ct + 0.06), roof.xf - 0.27);

  // --- the stacks: chrome, between the cab and the sleeper, out of the sleeper's sides, a heat shield on each
  const st = P.stack;
  const sx = x0 - 0.12;
  for (const s of [-1, 1]) {
    const z = s * (shw + 0.035 + st.r);
    k.cylY("chrome", sx, z, 1.12, st.top, st.r, 10);
    k.cylY("steel", sx, z, 1.75, 2.75, st.r + 0.025, 10);
    k.blk("chrome", sx - 0.03, sx + 0.03, 2.95, 3.0, ...ord(s * (shw - 0.02), z));
    k.keep("chrome", sx - st.r, sx + st.r, 1.12, st.top, z - st.r, z + st.r, 8);
  }

  // --- the step box under the door: aluminium, two treads, behind the front wheel's sweep
  const free = freeOf(X(P.steps.u1), X(P.steps.u0), p.zones ?? []);
  for (const [a, bb] of free) for (const s of [-1, 1]) {
    k.blk("alloy", a, bb, 0.55, c.floor - 0.02, ...ord(s * 0.62, s * 1.14));
    k.blk("steel", a + 0.03, bb - 0.03, 0.38, 0.44, ...ord(s * 0.68, s * 1.18));
    k.blk("trim", a + 0.08, bb - 0.08, 0.8, 0.86, ...ord(s * 1.1, s * 1.155));
    k.keep("alloy", a, bb, 0.42, c.floor - 0.02, ...ord(s * 0.62, s * 1.14), 14);
  }

  return { back: xs0, top: sl.top, hw: 1.2, front: xb0, steps: X(P.steps.u1), roof: roof.xf };
}

/**
 * The 379's trailers' own detail (TrailerSpec.trailerExtras): a US flatbed's two
 * tapered main beams under the deck, deepest between the landing gear and the
 * axles; a dry van's posts along its sides and the red and white reflective tape
 * on its bottom rail.
 */
export function peterbilt379Trailer(k: Kit, t: TrailerSpec, a: { ox: number; rear: number; frameTop: number }): void {
  const b = t.body;
  const X = (u: number): number => a.ox - u;
  if (b.kind === "flatbed") {
    const deck = b.floor - 0.14;
    const u0 = (t.legs ?? t.pin + 2.3) + 0.35;
    const u1 = t.axles[0]!.at - 1.0;
    const deep = deck - 0.5;
    // the beams' web in side view: deep in the middle, shallow at both ends
    const web: Array<[number, number]> = [[X(u0), deck + 0.004], [X(u0 + 2.0), deep], [X(u1 - 2.0), deep], [X(u1), deck + 0.004]];
    for (const s of [-1, 1]) {
      const [za, zb] = ord(s * 0.42, s * 0.47);
      k.m.sweep("chassis", "z", web, za, web, zb);
      // the bottom flange under the deep part
      k.blk("chassis", X(u1 - 2.0), X(u0 + 2.0), deep - 0.03, deep + 0.004, ...ord(s * 0.37, s * 0.52));
    }
    return;
  }
  if (b.kind === "box") {
    const hwb = b.hw ?? 1.27;
    const x0 = X(b.to);
    const x1 = X(b.from);
    const n = Math.round((x1 - x0) / 1.22);
    for (const s of [-1, 1]) {
      for (let i = 1; i < n; i++) {
        const x = x0 + ((x1 - x0) * i) / n;
        k.sidePanel("body2", s, hwb, x - 0.02, x + 0.02, b.floor + 0.14, b.top - 0.1, 0.008, 0.02);
      }
      // the reflective tape: red and white along the bottom rail, proud of it
      const m = Math.round((x1 - x0) / 0.6);
      for (let i = 0; i < m; i += 2) {
        const xa = x0 + 0.15 + ((x1 - x0 - 0.3) * i) / m;
        const xb2 = x0 + 0.15 + ((x1 - x0 - 0.3) * (i + 1)) / m;
        k.sidePanel(i % 4 === 0 ? "reflector" : "plate", s, hwb, xa, xb2, b.floor + 0.05, b.floor + 0.1, 0.022, 0.02);
      }
    }
  }
}

