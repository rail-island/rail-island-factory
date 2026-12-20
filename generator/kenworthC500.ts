// The Kenworth C500's own cab on the world truck kit (docs/models/world-trucks.md,
// assets/kenworth-c500-log): the square hood between flat-topped square steel
// fenders, the big recessed grille with its vertical bars over the full face, the
// twin round lamps in the fenders' front aprons, the deep box bumper, the tall air
// cleaners on the cowl over the fenders, the square upright cab with its split
// windscreen, the West Coast mirrors, the steps, and the twin exhaust stacks behind
// the cab in their perforated shields. Drawn through `CabSpec.cabDrawer` in place of
// the generic hood cab; returns the same CabResult.
//
// Axes as the kit's: metres, +X forward, +Y up, +Z right; `p.ox` is the nose (u 0),
// lengths below are metres back of it (u).

import { ngon } from "./meshBuilder.ts";
import {
  Kit, axleY, bumper, cabLevels, cabSides, freeOf, mirrors, ord, roofKit, shell, sweepR, windscreen,
  type CabPlace, type CabResult, type CabSpec, type Level,
} from "./truckKit.ts";

/** The C500's sizes (u back of the nose, y above the road, z half widths). */
const C = {
  /** The bumper: its depth, bottom and top, half width. */
  bumper: { u: 0.37, y0: 0.5, y1: 0.97, hw: 1.24 },
  /** The hood: its grille face, its top, its half width above the wheels, its bottom. */
  hood: { u: 0.28, top: 2.12, hw: 0.66, bottom: 1.1 },
  /** The fenders' flat tops and the aprons' faces. */
  fender: { top: 1.46, apron: 0.36, outer: 1.31 },
  /** The air cleaners on the cowl: centre u, z, radius, top. */
  cleaner: { u: 1.88, z: 0.96, r: 0.23, top: 2.66 },
} as const;

/** The C500's cab (see the file's head). */
export function kenworthC500Cab(k: Kit, c: CabSpec, p: CabPlace): CabResult {
  const hw = c.width / 2;
  const x = (u: number): number => p.ox - u;
  const ay = axleY(p.r);
  const R = sweepR(p.r, p.w);
  const archTop = ay + R;
  // the steered wheels' sweep: what stands low beside the hood stays ahead of or behind it
  const sweepF = p.wheelX + R + 0.01;
  const sweepB = p.wheelX - R - 0.01;
  const zcIn = p.zo - p.w / 2;
  const core = Math.min(C.hood.hw, zcIn - R - 0.02);
  const xH = x(C.hood.u);
  const xCab = x(c.hood!.length + C.hood.u);
  const x0 = xCab - c.length;
  const fTop = C.fender.top;
  if (fTop < archTop + 0.15) throw new Error(`C500: the fenders' top ${fTop} is too low over the wheels (${archTop.toFixed(2)})`);
  if (x(C.fender.apron) - 0.05 < sweepF) throw new Error("C500: the fenders' aprons stand in the front wheels' sweep");

  // the hood: a square box above the wheels; below it the radiator's face ahead of
  // the wheels, as wide as the hood, and the narrow core between them down to the frame
  const hb = Math.max(C.hood.bottom, p.frame - 0.05);
  const top = C.hood.top;
  const yH = archTop + 0.05;
  const HL: Level[] = [
    { y: yH, xf: xH, xr: xCab - 0.04, hw: C.hood.hw, rf: 0.05, rr: 0.03 },
    { y: top - 0.05, xf: xH, xr: xCab - 0.04, hw: C.hood.hw, rf: 0.05, rr: 0.03 },
    { y: top, xf: xH - 0.04, xr: xCab - 0.04, hw: C.hood.hw - 0.04, rf: 0.05, rr: 0.03 },
  ];
  k.m.scope("hood", () => {
    shell(k, HL, ["cab"], 0);
    k.mass("cab", sweepF + 0.01, xH, C.bumper.y1 - 0.02, yH + 0.01, -C.hood.hw, C.hood.hw, 28);
    k.blk("cab", xCab - 0.04, sweepF + 0.05, hb, yH + 0.01, -core, core);
  });

  // the grille: a dark recessed field over the whole face, its vertical bars, the surround's emblem
  k.m.scope("grille", () => {
    const gy0 = C.bumper.y1 + 0.04;
    const gy1 = top - 0.1;
    const gh = C.hood.hw - 0.13;
    // the lower face is the radiator box's (its front at xH), the upper the hood's
    k.endPanel("grille", 1, xH, -gh, gh, gy0, gy1, 0.008, 0.02);
    const n = 11;
    for (let i = 0; i < n; i++) {
      const z = -gh + 0.06 + (i * (2 * gh - 0.12)) / (n - 1);
      k.endPanel("chrome", 1, xH, z - 0.016, z + 0.016, gy0 + 0.03, gy1 - 0.03, 0.022, 0.02);
    }
    // the cross bar across the middle and the emblem on the surround above the grille
    k.endPanel("chrome", 1, xH, -gh + 0.03, gh - 0.03, (gy0 + gy1) / 2 - 0.025, (gy0 + gy1) / 2 + 0.025, 0.03, 0.02);
    k.endPanel("chrome", 1, xH, -0.2, 0.2, gy1 + 0.02, gy1 + 0.07, 0.01, 0.02);
    // the distant model's grille: a dark field on the hood's face
    k.keep("grille", xH - 0.03, xH + 0.012, gy0, gy1, -gh, gh, 24);
  });
  // the hood's side: its hinge seam and the badge
  for (const s of [-1, 1]) {
    const z = s * (C.hood.hw + 0.006);
    k.slab("seam", [[xH - 0.12, top - 0.2, z], [xCab + 0.1, top - 0.2, z], [xCab + 0.1, top - 0.18, z], [xH - 0.12, top - 0.18, z]], [0, 0, -s * 0.02]);
    k.slab("chrome", [[xH - 0.3, top - 0.42, z], [xH - 0.75, top - 0.42, z], [xH - 0.75, top - 0.33, z], [xH - 0.3, top - 0.33, z]], [0, 0, -s * 0.02]);
  }

  // the square fenders: flat tops from the aprons back to the cab, the aprons with the twin lamps, the lips
  const xA = x(C.fender.apron);
  const zi = C.hood.hw - 0.02;
  const zo = C.fender.outer;
  k.m.scope("fenders", () => {
    for (const s of [-1, 1]) {
      const [z0, z1] = ord(s * zi, s * zo);
      // the flat top, a centimetre over the apron's face
      k.blk("cab", xCab - 0.02, xA + 0.01, fTop - 0.05, fTop, z0, z1);
      k.keep("cab", xCab, xA, archTop + 0.05, fTop, z0, z1, 26);
      // the apron: down from the top to the bumper, ahead of the wheel's sweep
      k.blk("cab", xA - 0.05, xA, C.bumper.y1 - 0.02, fTop - 0.04, z0, z1);
      // the outer lip, above the tyre
      k.blk("cab", xCab - 0.02, xA - 0.06, archTop - 0.01, fTop - 0.03, ...ord(s * (zo - 0.04), s * (zo + 0.01)));
      // the side skirt ahead of the wheel's sweep, from the apron down to the bumper
      k.blk("cab", sweepF + 0.01, xA - 0.04, C.bumper.y1 - 0.02, archTop, ...ord(s * (zo - 0.04), s * (zo + 0.01)));
      // the rear splash plate behind the wheel's sweep, down to the steps
      if (sweepB - 0.06 > xCab) k.blk("cab", sweepB - 0.06, sweepB - 0.01, 0.72, fTop - 0.04, ...ord(s * zi, s * (zo - 0.05)));
      // the twin round lamps in a bezel on the apron, the outer one beside the indicator
      const lz = s * (zi + (zo - zi) * 0.55);
      k.endPanel("trim", 1, xA, ...ord(lz - 0.22, lz + 0.22), 1.09, 1.33, 0.008, 0.02);
      for (const dz of [-0.11, 0.11]) {
        const ring = ngon(10, 0.09, 0, lz + s * dz, 1.21);
        k.m.sweep("lampHead", "x", ring, xA - 0.01, ring, xA + 0.035);
      }
      k.endPanel("lampAmber", 1, xA, ...ord(s * (zo - 0.16), s * (zo - 0.04)), 0.99, 1.07, 0.012, 0.02);
      // a clearance lamp on the fender's top corner
      k.blk("marker", xA - 0.12, xA - 0.02, fTop - 0.01, fTop + 0.04, ...ord(s * (zo - 0.12), s * (zo - 0.04)));
    }
  });

  // the deep box bumper and its tow pin
  k.m.scope("bumper", () => {
    bumper(k, x(0), C.bumper.hw, C.bumper.y0, C.bumper.y1, C.bumper.u, true, "cab", p.wheelX + R + 0.02);
    k.blk("chassis", x(0) - 0.02, x(0) + 0.08, C.bumper.y0 + 0.1, C.bumper.y0 + 0.22, -0.09, 0.09);
    // the tow hooks either side
    for (const s of [-1, 1]) k.blk("chassis", x(0) - 0.03, x(0) + 0.1, C.bumper.y0 + 0.14, C.bumper.y0 + 0.3, ...ord(s * 0.55, s * 0.65));
  });

  // the cab: square and upright behind the hood
  const floor = c.floor;
  if (xCab > sweepB + 0.02 && floor < archTop) throw new Error("C500: the cab stands over the front wheels' sweep");
  const L = cabLevels(c, xCab, x0, floor, 0.02);
  k.m.scope("cab", () => {
    shell(k, L, ["cab"], 0);
    windscreen(k, c, L, hw - (c.corner ?? 0.1) - 0.06, 0);
    cabSides(k, c, L, x0, 0);
    // the cowl: the hood's top running into the cab's front below the windscreen
    k.blk("cab", xCab - 0.02, xCab + 0.12, top - 0.12, c.screen[0] - 0.02, -C.hood.hw + 0.06, C.hood.hw - 0.06);
    // the back wall's window
    k.endPanel("glass", -1, x0, -0.45, 0.45, c.screen[0] + 0.08, c.screen[1] - 0.12, 0.008, 0.02);
    // the steps under the door, two treads, clear of every wheel
    for (const [a, b] of freeOf(x0 + 0.05, Math.min(xCab - 0.05, sweepB - 0.07), p.zones ?? [])) for (const s of [-1, 1]) {
      k.blk("trim", a, b, floor - 0.08, floor - 0.01, ...ord(s * (hw - 0.32), s * (hw - 0.04)));
      k.blk("steel", a + 0.03, b - 0.03, floor - 0.58, floor - 0.52, ...ord(s * (hw - 0.3), s * (hw - 0.02)));
      k.blk("trim", a, a + 0.04, floor - 0.6, floor - 0.08, ...ord(s * (hw - 0.3), s * (hw - 0.04)));
      k.blk("trim", b - 0.04, b, floor - 0.6, floor - 0.08, ...ord(s * (hw - 0.3), s * (hw - 0.04)));
    }
    // the door handles and the grab rails beside the doors
    for (const s of [-1, 1]) {
      const z = s * (hw + 0.006);
      k.slab("chrome", [[x0 + 0.25, c.screen[0] - 0.12, z], [x0 + 0.45, c.screen[0] - 0.12, z], [x0 + 0.45, c.screen[0] - 0.08, z], [x0 + 0.25, c.screen[0] - 0.08, z]], [0, 0, -s * 0.02]);
      k.rod("chrome", [x0 + 0.08, floor + 0.15, s * (hw + 0.05)], [x0 + 0.08, c.screen[1] - 0.1, s * (hw + 0.05)], 0.018, 6);
      for (const y of [floor + 0.15, c.screen[1] - 0.1]) k.blk("chrome", x0 + 0.06, x0 + 0.1, y - 0.02, y + 0.02, ...ord(s * (hw - 0.01), s * (hw + 0.05)));
    }
  });

  // the air cleaners on the cowl, standing on the fenders: drums with their caps and the intake to the hood
  k.m.scope("air cleaners", () => {
    for (const s of [-1, 1]) {
      const xc = x(C.cleaner.u);
      const z = s * C.cleaner.z;
      k.cylY("cab", xc, z, fTop - 0.01, C.cleaner.top - 0.12, C.cleaner.r, 12);
      k.cylY("steel", xc, z, C.cleaner.top - 0.12, C.cleaner.top, C.cleaner.r + 0.02, 12);
      k.cylY("cab2", xc, z, C.cleaner.top, C.cleaner.top + 0.05, C.cleaner.r * 0.55, 8);
      for (const y of [fTop + 0.25, C.cleaner.top - 0.4]) k.cylY("steel", xc, z, y, y + 0.04, C.cleaner.r + 0.015, 12);
      // the elbow into the hood's side
      k.rod("trim", [xc + 0.05, fTop + 0.45, s * (C.cleaner.z - 0.1)], [xc + 0.05, fTop + 0.45, s * (C.hood.hw - 0.02)], 0.08, 8);
      k.keep("cab", xc - C.cleaner.r, xc + C.cleaner.r, fTop, C.cleaner.top, ...ord(s * (C.cleaner.z - C.cleaner.r), s * (C.cleaner.z + C.cleaner.r)), 14);
    }
  });

  // the West Coast mirrors on their posts at the A-pillars, the roof's clearance lamps
  mirrors(k, c.mirrors, xCab - 0.15, (c.screen[0] + c.screen[1]) / 2, hw, 0);
  roofKit(k, c, L, 0);
  const cabTop = L[L.length - 1]!.y;

  // the twin exhaust stacks behind the cab, in perforated shields, the curved tips
  const sx = x0 - 0.16;
  k.m.scope("stacks", () => {
    for (const s of [-1, 1]) {
      const z = s * (hw - 0.22);
      k.cylY("chrome", sx, z, 1.22, 4.0, 0.075, 10);
      k.cylY("steel", sx, z, cabTop - 0.75, cabTop + 0.05, 0.1, 10);
      k.cylY("trim", sx, z, 1.25, floor + 0.35, 0.13, 10);
      // the brackets to the cab's back wall
      for (const y of [floor + 0.5, cabTop - 0.3]) k.blk("trim", sx, x0 + 0.02, y - 0.02, y + 0.02, ...ord(z - 0.03, z + 0.03));
      k.keep("chrome", sx - 0.08, sx + 0.08, floor, 4.0, z - 0.08, z + 0.08, 10);
    }
  });
  return { back: sx - 0.18, top: cabTop, hw, front: x(0), steps: x0 + 0.05, roof: L[L.length - 1]!.xf };
}
