// The Volvo FH16's own drawing on the world truck kit (docs/models/world-trucks.md,
// veh-volvo-fh16): the face of the current FH (2021 on) as `CabSpec.ownFace` - the
// lower front with its dark air dam, the tall grille (the upper grille's vertical
// slats, the lower grille's chrome frame round two dark insets), the V-shaped head
// lamps, the iron mark with its diagonal on the panel under the windscreen, the wiper
// cowl, the sign band and the sun visor over the windscreen, the big mirrors on their
// arms - and as `TruckSpec.ownFittings` the cab's step casings, rear side deflectors
// and the side skirts between the wheels, and on the trailers a semi-low-loader's
// wooden decks, warning boards and lashing points or a curtainsider's straps.
// Modelled on the photographs in assets/volvo-fh16/.

import { ngon } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { at, axleY, frontPanel, ord, shell, span, sweepR, tyreWidth, type Kit, type Level, type OwnFaceAt, type OwnFittingsAt } from "./truckKit.ts";

/** The face's heights above the road (m), read off the photographs at the published 3.98 m roof. */
const AIR_DAM: [number, number] = [0.3, 0.5];
const LAMP: [number, number] = [0.58, 1.14];
const LOWER_GRILLE: [number, number] = [0.5, 1.14];
const UPPER_GRILLE: [number, number] = [1.2, 1.52];
const MARK_Y = 1.78;
const COWL: [number, number] = [1.98, 2.2];

/** A panel on the face (outline z, y) on the lower front or the shell above it. */
function face(k: Kit, FL: readonly Level[], mat: string, outline: ReadonlyArray<readonly [number, number]>, proud: number, depth = 0.03): void {
  frontPanel(k, mat, FL, outline, proud, depth);
}

/** A strip of width w from (za, ya) to (zb, yb) on the face. */
function strip(k: Kit, FL: readonly Level[], mat: string, za: number, ya: number, zb: number, yb: number, w: number, proud: number): void {
  const d = Math.hypot(zb - za, yb - ya);
  const nz = (-(yb - ya) / d) * (w / 2);
  const ny = ((zb - za) / d) * (w / 2);
  face(k, FL, mat, [[za + nz, ya + ny], [zb + nz, yb + ny], [zb - nz, yb - ny], [za - nz, ya - ny]], proud, 0.02);
}

/** The FH's face on its cab-over shell (CabSpec.ownFace). */
export function fh16Face(k: Kit, f: OwnFaceAt): void {
  const { levels: L, xF, bottom, hw, zc } = f;
  const m = k.m;
  const rf = L[0]!.rf;
  // the lower front under the cab's shell: the dark air dam, then the bumper in the cab's colour
  const lower: Level[] = [
    { y: AIR_DAM[0], xf: xF - 0.07, xr: xF - 0.6, hw: hw - 0.07, rf, rr: 0.05 },
    { y: AIR_DAM[1], xf: xF, xr: xF - 0.6, hw: hw - 0.01, rf, rr: 0.05 },
    { y: bottom + 0.03, xf: xF, xr: xF - 0.6, hw, rf, rr: 0.05 },
  ];
  m.scope("lower front", () => shell(k, lower, ["trim", "cab"], zc));
  // the face's surface by height: the lower front, then the shell's front
  const FL: Level[] = [lower[0]!, lower[1]!, { ...L[0]!, y: bottom }, ...L.slice(1)];
  const flat = hw - rf - 0.02;
  m.scope("plate", () => face(k, FL, "plate", span(0.26, 0.34, 0.46, zc), 0.012));
  // the lower grille: a chrome frame narrowing at its foot, two dark insets with their bars
  m.scope("lower grille", () => {
    const [g0, g1] = LOWER_GRILLE;
    face(k, FL, "chrome", [[zc - 0.68, g0], [zc + 0.68, g0], [zc + 0.8, g0 + 0.12], [zc + 0.8, g1], [zc - 0.8, g1], [zc - 0.8, g0 + 0.12]], 0.012);
    for (const [y0, y1, w] of [[0.57, 0.77, 0.63], [0.84, 1.06, 0.7]] as const) {
      face(k, FL, "grille", [[zc - w + 0.06, y0], [zc + w - 0.06, y0], [zc + w, y0 + 0.06], [zc + w, y1], [zc - w, y1], [zc - w, y0 + 0.06]], 0.022, 0.02);
      for (const t of [0.33, 0.66]) face(k, FL, "trim", span(w - 0.04, y0 + (y1 - y0) * t - 0.012, y0 + (y1 - y0) * t + 0.012, zc), 0.03, 0.02);
    }
    // the frame's comb between and round the insets
    for (let i = 0; i < 16; i++) {
      const z = zc - 0.74 + (i * 1.48) / 15;
      face(k, FL, "grille", span(0.008, 0.775, 0.835, z), 0.02, 0.02);
      face(k, FL, "grille", span(0.008, 1.065, 1.125, z), 0.02, 0.02);
    }
  });
  // the upper grille: vertical chrome slats in a dark surround
  m.scope("upper grille", () => {
    const [g0, g1] = UPPER_GRILLE;
    face(k, FL, "trim", span(0.86, g0 - 0.04, g1 + 0.06, zc), 0.008);
    face(k, FL, "chrome", span(0.8, g0, g1, zc), 0.016, 0.02);
    for (let i = 0; i < 24; i++) face(k, FL, "grille", span(0.011, g0 + 0.02, g1 - 0.02, zc - 0.77 + (i * 1.54) / 23), 0.024, 0.02);
  });
  // the head lamps: a tall dark housing at each corner, the lens in its top, the V of the running light
  m.scope("head lamps", () => {
    const [l0, l1] = LAMP;
    for (const s of [-1, 1]) {
      const o = (z: number, y: number): [number, number] => [zc + s * z, y];
      face(k, FL, "trim", [o(0.83, l1), o(flat, l1 + 0.02), o(flat, l0), o(0.9, l0)], 0.012);
      face(k, FL, "lampHead", [o(0.88, l1 - 0.04), o(flat - 0.025, l1 - 0.03), o(flat - 0.025, l1 - 0.3), o(0.91, l1 - 0.3)], 0.02, 0.02);
      // the running light: down the inner edge and out along the foot
      strip(k, FL, "lampHead", zc + s * 0.85, l1 - 0.02, zc + s * 0.92, l0 + 0.05, 0.035, 0.022);
      strip(k, FL, "lampHead", zc + s * 0.92, l0 + 0.04, zc + s * (flat - 0.02), l0 + 0.11, 0.035, 0.022);
      // the housing wraps round the corner onto the side, an indicator in it
      k.sidePanel("trim", s, hw - 0.01, xF - rf - 0.16, xF - rf - 0.005, l0 + 0.06, l1 - 0.04, 0.02, 0.03);
      k.sidePanel("lampAmber", s, hw - 0.01, xF - rf - 0.13, xF - rf - 0.03, l1 - 0.22, l1 - 0.12, 0.028, 0.02);
      // the fog lamp below and the indicator outboard
      face(k, FL, "lampHead", [o(0.88, 0.5), o(1.0, 0.5), o(1.0, 0.555), o(0.88, 0.555)], 0.012, 0.02);
    }
  });
  // the iron mark: a ring with a dark centre, its diagonal across the panel
  m.scope("iron mark", () => {
    const x = (y: number): number => at(FL, y, (l) => l.xf);
    const disc = (mat: string, r: number, proud: number): void => {
      const ring = ngon(14, r, 0, zc, MARK_Y);
      k.slab(mat, ring.map(([z, y]): Vec3 => [x(y) + proud, y, z]), [-0.03, 0, 0]);
    };
    strip(k, FL, "chrome", zc - 0.46, MARK_Y - 0.15, zc + 0.62, MARK_Y + 0.17, 0.035, 0.012);
    disc("chrome", 0.11, 0.02);
    disc("trim", 0.085, 0.028);
    // the arrow at the ring's upper right
    face(k, FL, "chrome", [[zc + 0.07, MARK_Y + 0.08], [zc + 0.16, MARK_Y + 0.16], [zc + 0.1, MARK_Y + 0.06]], 0.022, 0.02);
  });
  // the wiper cowl under the windscreen and its vents; the windscreen's black frame and wipers
  const [s0, s1] = k.spec.cab.screen;
  const half = hw - rf - 0.04;
  m.scope("cowl", () => {
    face(k, FL, "trim", span(flat, COWL[0], COWL[1], zc), 0.008);
    for (const s of [-1, 1]) face(k, FL, "grille", span(0.17, 2.06, 2.11, zc + s * 0.38), 0.016, 0.02);
    face(k, FL, "trim", span(half + 0.035, s0, s1 + 0.01, zc), 0.005, 0.02);
    for (const z of [-0.75, 0.05]) strip(k, FL, "trim", zc + z, s0 + 0.06, zc + z + 0.6, s0 + 0.12, 0.025, 0.02);
  });
  // the sign band over the windscreen, its light, the sun visor's lip
  m.scope("visor", () => {
    const top = Math.min(s1 + 0.38, L[3]!.y + 0.15);
    face(k, FL, "trim", span(half - 0.02, s1 + 0.02, top, zc), 0.008);
    face(k, FL, "chrome", span(0.32, s1 + 0.14, s1 + 0.26, zc), 0.016, 0.02);
    const xs = at(L, s1, (l) => l.xf);
    const lip: Array<[number, number]> = [[xs - 0.04, s1 + 0.07], [xs + 0.17, s1 + 0.03], [xs + 0.18, s1 + 0.0], [xs - 0.04, s1 - 0.0]];
    m.sweep("cab", "z", lip, zc - half - 0.02, lip, zc + half + 0.02);
    for (const s of [-1, 1]) face(k, FL, "marker", span(0.05, s1 + 0.29, s1 + 0.34, zc + s * (half - 0.15)), 0.016, 0.02);
  });
  // the mirrors: an arm from the door's front top, the main glass and the wide-angle glass under it
  m.scope("mirrors", () => {
    const xa = at(L, s1, (l) => l.xf) - rf - 0.08;
    const xm = xa + 0.12;
    for (const s of [-1, 1]) {
      const z = (a: number, b: number): [number, number] => ord(zc + s * a, zc + s * b);
      k.blk("trim", xa - 0.04, xm + 0.02, s1 - 0.06, s1 - 0.01, ...z(hw - 0.04, hw + 0.24));
      k.blk("trim", xm - 0.03, xm + 0.01, 2.12, s1 - 0.04, ...z(hw + 0.2, hw + 0.24));
      k.blk("cab", xm - 0.04, xm + 0.06, 2.42, s1 - 0.08, ...z(hw + 0.16, hw + 0.36));
      k.blk("glass", xm - 0.062, xm - 0.04, 2.45, s1 - 0.11, ...z(hw + 0.18, hw + 0.34));
      k.blk("cab", xm - 0.04, xm + 0.05, 2.14, 2.38, ...z(hw + 0.18, hw + 0.34));
      k.blk("glass", xm - 0.062, xm - 0.04, 2.16, 2.36, ...z(hw + 0.2, hw + 0.32));
    }
  });
}

/** The FH's own fittings on the tractor (TruckSpec.ownFittings.truck): step casings, side deflectors, side skirts. */
export function fh16Tractor(k: Kit, f: OwnFittingsAt): void {
  const s = k.spec;
  const c = s.cab;
  const hw = c.width / 2;
  const cab = f.cab;
  const r = f.r;
  const w = s.chassis.tyre ?? tyreWidth(r);
  const R = sweepR(r, w);
  const front = f.ox - s.chassis.axles[0]!.at;
  const drive = f.ox - s.chassis.axles[1]!.at;
  const m = k.m;
  // the step casings behind the front wheels: panels in the cab's colour over the kit's steps, two treads
  const sx1 = front - R - 0.04;
  const sx0 = cab.steps + 0.02;
  m.scope("step casings", () => {
    for (const sd of [-1, 1]) {
      const z = (a: number, b: number): [number, number] => ord(sd * a, sd * b);
      k.blk("cab", sx0, sx1, 0.46, c.floor - 0.005, ...z(hw - 0.035, hw - 0.012));
      for (const y of [0.62, 0.95]) k.blk("trim", sx0 + 0.08, sx1 - 0.08, y, y + 0.05, ...z(hw - 0.015, hw - 0.002));
    }
  });
  // the side deflectors standing back of the cab's rear corners, to the roof
  m.scope("side deflectors", () => {
    for (const sd of [-1, 1]) {
      const z = sd * (hw - 0.04);
      k.slab("cab", [[cab.back + 0.03, 1.45, z], [cab.back + 0.03, cab.top - 0.12, z], [cab.back - 0.26, cab.top - 0.2, z], [cab.back - 0.26, 1.75, z]], [0, 0, sd * 0.025]);
    }
  });
  // the side skirts over the tanks, from the steps to the drive axles' sweep
  m.scope("side skirts", () => {
    const x0 = drive + R + 0.06;
    const x1 = sx0 - 0.02;
    if (x1 - x0 < 0.3) return;
    for (const sd of [-1, 1]) {
      const z = ord(sd * 1.16, sd * 1.2);
      k.blk("cab", x0, x1, 0.47, 1.1, z[0], z[1]);
      k.blk("trim", x0, x1, 0.44, 0.47, ...ord(sd * 1.15, sd * 1.21));
    }
    k.keep("cab", x0, x1, 0.47, 1.1, -1.2, 1.2, 14);
  });
}

/** The trailer's own fittings (TruckSpec.ownFittings.trailer): a low loader's decks and boards, a curtainsider's straps. */
export function fh16Trailer(k: Kit, f: OwnFittingsAt): void {
  const t = f.trailer;
  if (!t) return;
  const b = t.body;
  const x1 = f.ox;
  const x0 = f.rear;
  const m = k.m;
  if (b.kind === "lowLoader") {
    const r = t.wheel ?? 0.4;
    const hw = b.hw ?? 1.27;
    // the kit's shapes (truckBodies.ts lowLoaderBody): neck, well and the deck over the axles
    const neck = t.pin + 2.3;
    const neckTop = b.floor + 0.45;
    const well0 = x1 - (t.axles[0]?.at ?? b.to - 2) + r + 0.4;
    const well1 = x1 - neck - 0.6;
    const rearTop = axleY(r) + r + 0.38;
    m.scope("king pin", () => k.blk("steel", f.pivot[0] - 0.05, f.pivot[0] + 0.05, f.pivot[1] - 0.07, b.floor + 0.02, -0.05, 0.05));
    // the wooden decks on the gooseneck and over the axles
    m.scope("wooden decks", () => {
      k.blk("deck", x1 - neck + 0.25, x1 - 0.12, neckTop - 0.01, neckTop + 0.012, -0.95, 0.95);
      k.blk("deck", x0 + 0.25, well0 - 0.15, rearTop - 0.01, rearTop + 0.012, -0.95, 0.95);
      for (const sd of [-1, 1]) k.blk("steel", x0 + 0.2, well0 - 0.1, rearTop - 0.012, rearTop + 0.02, ...ord(sd * 1.0, sd * 1.1));
    });
    // the well's outer beams: lashing points and side marker lamps along them
    m.scope("well fittings", () => {
      const n = Math.max(2, Math.round((well1 - well0) / 1.0));
      for (const sd of [-1, 1]) for (let i = 0; i <= n; i++) {
        const x = well0 + 0.15 + ((well1 - well0 - 0.3) * i) / n;
        k.sidePanel("chassis", sd, hw, x - 0.05, x + 0.05, 0.66, 0.9, 0.02, 0.03);
        if (i % 2 === 1) k.sidePanel("marker", sd, hw, x + 0.15, x + 0.23, 0.635, 0.685, 0.016, 0.02);
      }
      // the cross-members under the well
      for (let i = 0; i <= n; i++) {
        const x = well0 + 0.2 + ((well1 - well0 - 0.4) * i) / n;
        k.blk("chassis", x - 0.06, x + 0.06, 0.5, 0.625, -hw + 0.1, hw - 0.1);
      }
    });
    // the warning boards on the rear corners and the outrigger stubs
    m.scope("warning boards", () => {
      for (const sd of [-1, 1]) {
        const z = ord(sd * (hw - 0.4), sd * (hw - 0.02));
        k.blk("plate", x0 + 0.03, x0 + 0.06, rearTop - 0.02, rearTop + 0.28, z[0], z[1]);
        for (const q of [0.08, 0.2]) k.endPanel("reflector", -1, x0 + 0.03, z[0] + 0.02, z[1] - 0.02, rearTop + q - 0.04, rearTop + q + 0.03, 0.008, 0.01);
      }
    });
  } else if (b.kind === "curtain") {
    const hw = b.hw ?? 1.27;
    // the curtain's straps and buckles along its foot, the top rail
    m.scope("curtain straps", () => {
      const xa = x1 - b.to;
      const xb = x1 - b.from;
      const n = Math.round((xb - xa) / 0.62);
      for (const sd of [-1, 1]) for (let i = 1; i < n; i++) {
        const x = xa + ((xb - xa) * i) / n;
        k.sidePanel("seam", sd, hw, x - 0.02, x + 0.02, b.floor + 0.08, b.floor + 0.55, 0.02, 0.025);
        k.sidePanel("steel", sd, hw, x - 0.03, x + 0.03, b.floor + 0.12, b.floor + 0.2, 0.03, 0.02);
      }
    });
  }
}
