// The Volvo FMX tipper's cab: the 2013 to 2020 face (docs/models/world-trucks-detail.md), drawn
// through the truck spec's `ownCab` on painted skins (truckSkin.ts). Its body and running
// gear are in volvoFmxTipper.ts. Metres, +X forward; `u` is metres back from the bumper's front.
//
// Measured on the photographs in assets/volvo-fmx-tipper/ (SOURCES.md):
// - head-on (mittlere-baureihe, 435 px/m on a 4x crop, the cab 2.49 m wide): bumper 0.46 to 0.80 m,
//   its top edge falling to 0.70 beside the hoop; hoop top 0.88; grille block 0.88 to 1.34, 1.84 m
//   wide above and 1.36 m below; the gap under the VOLVO band at 1.36 to 1.40; band to 1.585, 1.8 m
//   wide; black panel from 1.635 (centre) and 1.95 (corner) to the screen; silver strip 1.93 to
//   1.985; windscreen 2.15 to 2.90, 2.28 m wide at its foot; roof 3.15;
// - lamps (20200507, 505 px/m): inner edge from z 0.97 at 1.17 m down to z 0.84 at 0.79, round the
//   corner to 1.22 m, the arm of their black housing going on along the side to u 0.45;
// - side (20200507, 2. Gen Kipper): cab back 0.36 m behind the front axle, door window 2.05 to
//   2.86 m, its front edge raked, the arch flare to 1.46 m, the door reaching down to 1.05 m ahead of it.

import type { Vec3 } from "./meshCore.ts";
import type { Ring } from "./meshBuilder.ts";
import { strokeText } from "./strokeFont.ts";
import { archBand } from "./volvoFmxTipper.ts";
import { axleY, ord, sweepR, type CabPlace, type CabResult, type CabSpec, type Kit } from "./truckKit.ts";
import { bothSides, disc, offsetSkin, paintedSkin, raisedPanel, stroke, type Field, type Pt, type Skin } from "./truckSkin.ts";

/** Half the flat front's width and the lateral length its rounded corner takes in `t`. */
const FLAT = 0.86;
const CORNER = 0.5;
const SIDE = FLAT + CORNER;

type Knots = ReadonlyArray<readonly [number, number]>;
/** The polyline through the knots, its ends carried on. */
function line(k: Knots, y: number): number {
  let i = 0;
  while (i + 2 < k.length && y > k[i + 1]![0]) i++;
  const [[a, p], [b, q]] = [k[i]!, k[i + 1]!];
  return p + ((q - p) * (y - a)) / (b - a);
}

interface Front {
  /** u of the centre line by height, the half width by height, how far the front bows back at z 0.86. */
  u: Knots;
  hw: Knots;
  bow: number;
  /** u where the corner has come round into the side, and the skin's end. */
  round: number;
  back: number;
  ys: number[];
}

/** A front bowed about its middle, its corners quarter ellipses into straight sides; then the rear corner and wall. */
function frontSkin(ox: number, f: Front): Skin {
  const end = SIDE + f.back - f.round;
  const right = [0.45, FLAT, ...[1, 2, 3, 4].map((i) => FLAT + (CORNER * i) / 4), ...(end > SIDE + 0.1 ? [end] : [])];
  return {
    ts: [...right.map((t) => -t).reverse(), 0, ...right],
    ys: f.ys,
    at: (t, y) => {
      const a = Math.abs(t);
      const [u0, hw] = [line(f.u, y), line(f.hw, y)];
      let [u, z] = [u0 + f.bow * (a / FLAT) ** 2, a];
      if (a > SIDE) [u, z] = [f.round + a - SIDE, hw];
      else if (a > FLAT) {
        const w = ((a - FLAT) / CORNER) * (Math.PI / 2);
        const uc = u0 + f.bow;
        [u, z] = [uc + (f.round - uc) * (1 - Math.cos(w)), FLAT + (hw - FLAT) * Math.sin(w)];
      }
      return [ox - u, y, Math.sign(t) * z];
    },
  };
}

/** Closes a skin behind and at an end row: a wall between its two rear edges, a cap over the ring at `y`. */
function closeRear(k: Kit, mat: string, s: Skin): void {
  const e = s.ts[s.ts.length - 1]!;
  for (let j = 0; j + 1 < s.ys.length; j++) k.m.quad(mat, s.at(-e, s.ys[j]!), s.at(e, s.ys[j]!), s.at(e, s.ys[j + 1]!), s.at(-e, s.ys[j + 1]!));
}
function cap(k: Kit, mat: string, s: Skin, y: number, up: boolean): void {
  k.m.cap(mat, s.ts.map((t): [number, number] => { const p = s.at(t, y); return [p[0], p[2]]; }).reverse(), y, up);
}

/** The upper cab: the face over the gap, the screen, the sides, the roof's edge. */
const UPPER: Front = {
  u: [[1.4, 0.13], [1.98, 0.17], [2.15, 0.21], [2.9, 0.46], [3.06, 0.56], [3.15, 0.8]],
  hw: [[1.4, 1.245], [2.15, 1.245], [2.9, 1.16], [3.06, 1.12], [3.15, 1.0]],
  bow: 0.09, round: 0.76, back: 1.81, ys: [1.4, 1.7, 1.98, 2.15, 2.9, 3.06, 3.15],
};
/** The lower face the lamps lie in, behind the bumper. */
const LOWER: Front = {
  u: [[0.5, 0.13], [0.7, 0.08], [0.9, 0.06], [1.2, 0.1], [1.3, 0.14], [1.36, 0.21]],
  hw: [[0.5, 1.22], [0.9, 1.25], [1.3, 1.25], [1.36, 1.2]],
  bow: 0.08, round: 0.56, back: 0.56, ys: [0.5, 0.7, 0.9, 1.2, 1.3, 1.36],
};
const BUMPER: Front = {
  u: [[0.44, 0.12], [0.54, 0.02], [0.8, 0], [0.88, 0.05]],
  hw: [[0.44, 1.2], [0.54, 1.25], [0.88, 1.25]],
  bow: 0.08, round: 0.56, back: 0.56, ys: [0.44, 0.54, 0.8, 0.88],
};
/** The sun visor over the screen's head, ahead of the roof. */
const VISOR: Front = {
  u: [[2.84, 0.32], [2.96, 0.33], [3.07, 0.41], [3.17, 0.62]],
  hw: [[2.84, 1.2], [2.96, 1.19], [3.07, 1.15], [3.17, 1.03]],
  bow: 0.09, round: 0.78, back: 0.78, ys: [2.84, 2.96, 3.07, 3.17],
};

/** Lettering on a skin, read from ahead: starting at t `t0` (the viewer's left is the truck's right). */
function word(k: Kit, mat: string, s: Skin, text: string, t0: number, y0: number, h: number, w: number, gap: number, by: number, bar = h * 0.17): void {
  const o = offsetSkin(s, by);
  k.m.facets(mat, strokeText(text, t0, y0, h, w, gap, true, bar).map(([t, y]) => o.at(t, y)), [1, 0, 0]);
}

/** The cab: the face, the lower front, the steps, the arch flares, doors, visor, mirrors and beacons. */
export function volvoFmxCab(k: Kit, c: CabSpec, p: CabPlace): CabResult {
  const ox = p.ox;
  const hw = c.width / 2;
  const back = 1.86;
  const x0 = ox - back;
  // --- the upper cab
  const up = frontSkin(ox, UPPER);
  /** A point of the side: `t` at u. */
  const S = (u: number): number => SIDE + u - UPPER.round;
  const glassEdge: Pt[] = [[-1.2, 2.13], [1.2, 2.13], [1.13, 2.92], [-1.13, 2.92]];
  const window: Pt[] = [[S(0.75), 2.055], [S(0.83), 2.02], [S(1.58), 2.08], [S(1.6), 2.12], [S(1.6), 2.8], [S(1.55), 2.86], [S(0.98), 2.86]];
  const grown = (pts: Pt[], by: number): Pt[] => {
    const [ct, cy] = [pts.reduce((a, q) => a + q[0], 0) / pts.length, pts.reduce((a, q) => a + q[1], 0) / pts.length];
    return pts.map(([t, y]) => [t + Math.sign(t - ct) * by, y + Math.sign(y - cy) * by] as const);
  };
  const upper: Field[] = [
    // the black panel, its lower edge a bow rising round the corners
    { mat: "cab2", pts: [[-1.13, 1.95], [-1.04, 1.82], [-0.93, 1.74], [-0.76, 1.685], [-0.45, 1.645], [0, 1.632], [0.45, 1.645], [0.76, 1.685], [0.93, 1.74], [1.04, 1.82], [1.13, 1.95], [1.19, 2.14], [-1.19, 2.14]] },
    { mat: "cab2", pts: glassEdge },
    { mat: "glass", pts: [[-1.1, 2.16], [1.1, 2.16], [1.135, 2.2], [1.075, 2.85], [1.03, 2.9], [-1.03, 2.9], [-1.075, 2.85], [-1.135, 2.2]] },
    // the strip as two convex halves, so its slight bow survives
    ...bothSides("alloy", [[0, 1.915], [1.0, 1.93], [1.02, 1.99], [0, 1.972]]),
    // the VOLVO band and its two honeycomb inlets
    { mat: "grille", pts: [[-0.9, 1.4], [0.9, 1.4], [0.9, 1.565], [0.88, 1.585], [-0.88, 1.585], [-0.9, 1.565]] },
    { mat: "seam", pts: [[-0.37, 1.465], [-0.02, 1.465], [-0.02, 1.555], [-0.4, 1.555]] },
    { mat: "seam", pts: [[0.02, 1.465], [0.37, 1.465], [0.4, 1.555], [0.02, 1.555]] },
    // the bonnet handles under the wipers
    ...[-0.52, 0.42].map((t): Field => ({ mat: "seam", pts: [[t - 0.21, 2.03], [t + 0.21, 2.03], [t + 0.21, 2.075], [t - 0.21, 2.085]] })),
    // the doors: window in its rubber, shut lines, the reflecting strips along the sill
    ...bothSides("seam", grown(window, 0.03)),
    ...bothSides("glass", window),
    ...bothSides("seam", [[S(0.735), 1.4], [S(0.75), 1.4], [S(0.75), 2.03], [S(0.735), 2.03]]),
    ...bothSides("seam", [[S(1.655), 1.4], [S(1.67), 1.4], [S(1.67), 2.9], [S(1.655), 2.9]]),
    ...bothSides("plate", [[S(1.22), 1.5], [S(1.62), 1.5], [S(1.62), 1.56], [S(1.22), 1.56]]),
    ...bothSides("plate", [[S(1.7), 1.5], [S(1.8), 1.5], [S(1.8), 1.56], [S(1.7), 1.56]]),
  ];
  k.m.scope("cab shell", () => {
    paintedSkin(k, up, "cab", upper);
    cap(k, "seam", up, 1.4, false);
    cap(k, "cab", up, 3.15, true);
    closeRear(k, "cab", up);
    // the rear wall's rounded edge and the sleeperless back, 5 cm behind the sides' end
    k.blk("cab", x0, ox - UPPER.back + 0.02, 1.46, 3.02, -hw + 0.11, hw - 0.11);
  });
  k.keep("cab", x0, ox - 0.2, 1.36, c.top, -hw, hw);
  k.lastShell = k.boxes.length - 1;
  k.pane("front", [ox - 0.46, ox - 0.21], [2.05, 2.88], [-1.1, 1.1]);
  k.pane("side", [ox - 1.6, ox - 0.8], [2.05, 2.86], [-hw, hw], 20);
  k.m.scope("front lettering", () => {
    word(k, "plate", up, "VOLVO", 0.85, 1.485, 0.062, 0.052, 0.014, 0.006);
    raisedPanel(k, up, "plate", [[-0.83, 1.475], [-0.64, 1.475], [-0.64, 1.555], [-0.83, 1.555]], 0.008, 0.02);
    word(k, "seam", up, "FM", -0.655, 1.49, 0.05, 0.04, 0.012, 0.014);
    word(k, "art", up, "X", -0.765, 1.49, 0.05, 0.045, 0.01, 0.014, 0.014);
  });
  k.m.scope("iron mark", () => {
    raisedPanel(k, up, "bumper", [[0.6, 1.665], [0.6, 1.685], [0.08, 1.83], [0.08, 1.75]], 0.016, 0.03);
    raisedPanel(k, up, "bumper", [[-0.08, 1.74], [-0.08, 1.82], [-0.55, 1.9], [-0.55, 1.885]], 0.016, 0.03);
    const ring = (r: number): Pt[] => disc("", 0, 1.785, r, 14).pts as Pt[];
    raisedPanel(k, up, "chrome", ring(0.105), 0.03, 0.04);
    raisedPanel(k, up, "seam", ring(0.074), 0.036, 0.02);
    raisedPanel(k, up, "chrome", [[-0.1, 1.765], [0.1, 1.765], [0.1, 1.805], [-0.1, 1.805]], 0.042, 0.02);
  });
  k.m.scope("wipers", () => {
    const o = offsetSkin(up, 0.03);
    const arms: ReadonlyArray<readonly [Pt, Pt, Pt]> = [[[0.36, 2.09], [0.62, 2.3], [1.0, 2.32]], [[-0.68, 2.09], [-0.42, 2.3], [0.1, 2.32]]];
    for (const [a, b, d] of arms) {
      k.rod("trim", o.at(...a), o.at(...b), 0.012, 4);
      k.rod("trim", o.at(...b), o.at(...d), 0.009, 4);
      k.rod("trim", o.at(...b), o.at(b[0] - 0.18, b[1] - 0.03), 0.009, 4);
    }
  });
  for (const s of [-1, 1]) {
    k.blk("trim", ox - 1.62, ox - 1.44, 1.74, 1.81, ...ord(s * (hw - 0.02), s * (hw + 0.02)));
    k.m.facets("alloy", strokeText("420", s > 0 ? ox - 1.8 : ox - 1.68, 1.75, 0.05, 0.03, 0.012, s < 0, 0.01).map(([x, y]): Vec3 => [x, y, s * (hw + 0.004)]), [0, 0, s]);
  }

  // --- the sun visor with its stripe, the roof's hatch and beacons
  k.m.scope("sun visor", () => {
    const v = frontSkin(ox, VISOR);
    raisedPanel(k, v, "cab2", [[-1.3, 2.84], [1.3, 2.84], [1.3, 3.17], [-1.3, 3.17]], 0, 0.12,
      stroke("art", [[-0.95, 3.085], [-0.72, 3.045], [-0.4, 3.025], [0, 3.02], [0.4, 3.025], [0.72, 3.045], [0.95, 3.085]], 0.028));
  });
  k.blk("trim", ox - 1.55, ox - 0.95, c.top - 0.02, c.top + 0.05, -0.4, 0.4);
  for (const s of [-1, 1]) {
    k.cylY("trim", ox - 1.02, s * 0.78, c.top - 0.01, c.top + 0.04, 0.08, 8);
    k.cylY("marker", ox - 1.02, s * 0.78, c.top + 0.03, c.top + 0.15, 0.065, 8);
  }

  lowerFront(k, ox);
  sideGear(k, p, hw);
  mirrors(k, ox, hw);
  k.keep("bumper", ox - 0.75, ox, 0.46, 1.34, -hw, hw, 30);
  return { back: x0, top: c.top, hw, front: ox - 0.13, steps: x0, roof: ox - 0.8 };
}

/** The lamps in their cab-coloured corners, the stepped grille running down into the bumper's hoop, the skid plate. */
function lowerFront(k: Kit, ox: number): void {
  const low = frontSkin(ox, LOWER);
  const lens: Pt[] = [[0.845, 0.805], [1.1, 0.865], [1.2, 1.215], [0.965, 1.165]];
  /** A quadrilateral of the lens: `a` across from the inner edge, `b` up from the bottom. */
  const L = (a: number, b: number): Pt => {
    const [p, q, r, s] = lens as [Pt, Pt, Pt, Pt];
    const mix = (m: Pt, n: Pt, f: number): Pt => [m[0] + (n[0] - m[0]) * f, m[1] + (n[1] - m[1]) * f];
    return mix(mix(p, q, a), mix(s, r, a), b);
  };
  const part = (a0: number, a1: number, b0: number, b1: number): Pt[] => [L(a0, b0), L(a1, b0), L(a1, b1), L(a0, b1)];
  k.m.scope("lamp corners", () => {
    paintedSkin(k, low, "cab", [
      { mat: "seam", pts: [[-0.6, 0.5], [0.6, 0.5], [0.94, 1.2], [0.96, 1.36], [-0.96, 1.36], [-0.94, 1.2]] },
      // the housing round the lamp, and its arm along the side with the indicator at its end
      ...bothSides("seam", [[0.8, 0.765], [1.12, 0.825], [1.17, 0.9], [1.25, 1.24], [1.2, 1.265], [0.945, 1.21]]),
      ...bothSides("seam", [[1.18, 1.12], [1.33, 1.14], [1.33, 1.25], [1.2, 1.26]]),
      ...bothSides("lampAmber", [[1.255, 1.16], [1.315, 1.165], [1.315, 1.225], [1.255, 1.225]]),
      // the lens: the lighting strip down its inner edge and along its foot, two lamps in the dark behind it
      ...bothSides("plate", part(0, 0.16, 0, 1)),
      ...bothSides("plate", part(0, 1, 0, 0.12)),
      ...bothSides("steel", part(0.24, 0.96, 0.2, 0.97)),
      ...bothSides("hub", part(0.24, 0.96, 0.56, 0.62)),
      ...bothSides("lampHead", part(0.34, 0.88, 0.25, 0.51)),
      ...bothSides("lampHead", part(0.36, 0.86, 0.67, 0.91)),
    ]);
    cap(k, "cab", low, 1.36, true);
    cap(k, "seam", low, 0.5, false);
    closeRear(k, "seam", low);
  });
  // the radiator seen through the gap under the VOLVO band
  k.blk("seam", ox - 0.7, ox - 0.3, 1.34, 1.42, -1.1, 1.1);

  k.m.scope("grille", () => {
    // the shelf under the gap with its trough and release handle, standing furthest out
    raisedPanel(k, low, "bumper", [[-0.9, 1.17], [0.9, 1.17], [0.93, 1.345], [-0.93, 1.345]], 0.075, 0.11, [
      { mat: "seam", pts: [[-0.66, 1.275], [0.66, 1.275], [0.7, 1.325], [-0.7, 1.325]] },
      { mat: "seam", pts: [[-0.1, 1.215], [0.1, 1.215], [0.1, 1.25], [-0.1, 1.25]] },
    ]);
    // the cheeks, narrowing down to the hoop: the V
    for (const s of [-1, 1]) raisedPanel(k, low, "grille", [[s * 0.58, 0.8], [s * 0.685, 0.8], [s * 0.9, 1.19], [s * 0.58, 1.19]], 0.035, 0.07);
    // the frame of the inlets: a slot over three openings
    raisedPanel(k, low, "bumper", [[-0.6, 1.075], [0.6, 1.075], [0.6, 1.115], [-0.6, 1.115]], 0.035, 0.06);
    raisedPanel(k, low, "grille", [[-0.6, 0.84], [0.6, 0.84], [0.6, 0.955], [-0.6, 0.955]], 0.03, 0.06);
    for (const t of [-0.55, -0.19, 0.19, 0.55]) raisedPanel(k, low, "grille", [[t - 0.045, 0.94], [t + 0.045, 0.94], [t + 0.045, 1.085], [t - 0.045, 1.085]], 0.025, 0.05);
  });

  const b = frontSkin(ox, BUMPER);
  k.m.scope("bumper", () => {
    const bolts = (by: number, pts: readonly Pt[]): void => pts.forEach(([t, y]) => {
      const [o, ring] = [offsetSkin(b, by + 0.004), disc("", t, y, 0.02).pts];
      k.m.facets("hub", [2, 3, 4, 5].flatMap((i) => [ring[0]!, ring[i - 1]!, ring[i]!].map(([a, c]) => o.at(a, c))), [1, 0, Math.sign(t)]);
    });
    // the corners, their upper edge falling towards the hoop: the cab colour runs down to a point there
    for (const s of [-1, 1]) {
      raisedPanel(k, b, "bumper", [[s * 0.7, 0.44], [s * 1.35, 0.44], [s * 1.35, 0.83], [s * 1.18, 0.825], [s * 0.7, 0.7]], 0, 0.1);
      bolts(0, [[s * 0.93, 0.63], [s * 1.31, 0.73], [s * 1.31, 0.56]]);
      raisedPanel(k, b, "bumper", [[s * 0.42, 0.75], [s * 0.67, 0.75], [s * 0.85, 0.44], [s * 0.55, 0.44]], 0.05, 0.12);
      bolts(0.05, [[s * 0.57, 0.7], [s * 0.7, 0.55]]);
    }
    raisedPanel(k, b, "bumper", [[-0.67, 0.75], [0.67, 0.75], [0.595, 0.885], [-0.595, 0.885]], 0.05, 0.12);
    // the closed ends beside the steps
    for (const s of [-1, 1]) k.blk("bumper", ox - 0.6, ox - 0.5, 0.45, 0.82, ...ord(s * (1.24), s * 0.86));
    // the honeycomb behind the opening
    for (const y of [0.64, 0.69]) k.blk("hub", ox - 0.12, ox - 0.06, y, y + 0.014, -0.5, 0.5);
    // the plate on the hoop: the maker's type as its number
    const xp = ox + 0.055;
    k.blk("plate", xp - 0.1, xp, 0.765, 0.875, -0.26, 0.26);
    k.m.facets("seam", strokeText("FMX-420", 0.215, 0.79, 0.062, 0.044, 0.018, true, 0.01).map(([z, y]): Vec3 => [xp + 0.003, y, z]), [1, 0, 0]);
  });
  // the skid plate with its tread
  const skid: Ring = [[ox + 0.02, 0.6], [ox + 0.035, 0.575], [ox - 0.07, 0.43], [ox - 0.14, 0.43], [ox - 0.14, 0.6]];
  k.m.sweep("alloy", "z", skid, -0.55, skid, 0.55);
  for (let i = -3; i <= 3; i++) k.blk("hub", ox - 0.1, ox + 0.005, 0.59, 0.606, i * 0.145 - 0.05, i * 0.145 + 0.05);
  // the cross beam and the front of the frame behind the bumper
  k.blk("chassis", ox - 0.5, ox - 0.16, 0.47, 0.72, -0.8, 0.8);
}

/** The door's foot, the steps in their well, the arch flare round the front wheel and its flap. */
function sideGear(k: Kit, p: CabPlace, hw: number): void {
  const { ox, wheelX: wx } = p;
  const ay = axleY(p.r);
  const R = sweepR(p.r, p.w) + 0.02;
  const X = (u: number): number => ox - u;
  for (const s of [-1, 1]) {
    const across = (mat: string, x0: number, x1: number, y0: number, y1: number, a: number, b: number): void => {
      const [z0, z1] = ord(s * a, s * b);
      k.blk(mat, x0, x1, y0, y1, z0, z1);
    };
    k.m.scope(s > 0 ? "right steps" : "left steps", () => {
      k.slab("cab", [[X(0.57), 1.43, s * (hw - 0.002)], [X(0.57), 1.05, s * (hw - 0.002)], [X(0.83), 1.05, s * (hw - 0.002)], [X(0.98), 1.43, s * (hw - 0.002)]], [0, 0, -s * 0.2]);
      k.sidePanel("plate", s, hw - 0.002, X(0.8), X(0.59), 1.09, 1.145, 0.006, 0.02);
      across("alloy", X(0.86), X(0.57), 0.985, 1.025, 1.0, hw - 0.01);
      across("seam", X(0.85), X(0.58), 0.46, 1.06, 0.88, 1.1);
      across("bumper", X(0.87), X(0.575), 0.62, 0.82, 0.9, 1.17);
      across("bumper", X(0.875), X(0.575), 0.45, 0.59, 0.9, hw - 0.005);
      across("alloy", X(0.86), X(0.585), 0.585, 0.61, 0.95, hw + 0.004);
    });
    // the flare: the photographs' outline, flat over the wheel, standing 3 cm off the cab
    const outer: Pt[] = [[0.76, 0.08], [0.7, 0.45], [0.55, 0.8], [0.36, 0.93], [-0.3, 0.93], [-0.53, 0.8], [-0.68, 0.45], [-0.705, 0.05]];
    const angle = [3, 32, 57, 76, 105, 127, 150, 176].map((d) => (d * Math.PI) / 180);
    const inner = angle.map((a): Pt => [R * 1.04 * Math.cos(a), R * 1.04 * Math.sin(a)]);
    k.m.scope(s > 0 ? "right arch" : "left arch", () => {
      // two steps: the broad flare, and its lip nearer the wheel standing further out
      const move = (pts: readonly Pt[], by = 1): Pt[] => pts.map(([x, y]) => [wx + x * by, ay + y * by] as const);
      const mid = outer.map(([x, y], j): Pt => [x * 0.45 + inner[j]![0] * 0.55, y * 0.45 + inner[j]![1] * 0.55]);
      archBand(k, "bumper", move(outer), move(inner), s, 0.86, hw + 0.022);
      archBand(k, "trim", move(mid), move(inner, 1.012), s, hw + 0.01, hw + 0.045);
      across("trim", wx - 0.7, wx - 0.668, 0.24, 1.0, 0.87, hw);
    });
  }
}

/** The C-shaped tubes with the main and the wide-angle mirror, the kerb and front mirrors. */
function mirrors(k: Kit, ox: number, hw: number): void {
  const x = ox - 0.6;
  for (const s of [-1, 1]) {
    const across = (mat: string, x0: number, x1: number, y0: number, y1: number, a: number, b: number): void => {
      const [z0, z1] = ord(s * a, s * b);
      k.blk(mat, x0, x1, y0, y1, z0, z1);
    };
    const zt = s * (hw + 0.2);
    k.m.scope(s > 0 ? "right mirrors" : "left mirrors", () => {
      const pts: Vec3[] = [[ox - 0.86, 2.93, s * (hw - 0.09)], [x, 2.95, s * (hw + 0.13)], [x + 0.03, 2.87, zt], [x + 0.03, 2.16, zt], [x, 2.08, s * (hw + 0.13)], [ox - 0.78, 2.09, s * (hw - 0.01)]];
      for (let i = 0; i + 1 < pts.length; i++) k.rod("trim", pts[i]!, pts[i + 1]!, 0.018, 4);
      across("trim", ox - 0.84, ox - 0.73, 2.02, 2.16, hw - 0.03, hw + 0.05);
      for (const [y0, y1, w] of [[2.44, 2.85, 0.125], [2.17, 2.38, 0.105]] as const) {
        // the housing: rounded ahead, its glass behind
        const zc = hw + 0.19;
        const shape = [[x - 0.05, zc - w], [x - 0.05, zc + w], [x + 0.02, zc + w], [x + 0.075, zc + w * 0.55], [x + 0.075, zc - w * 0.55], [x + 0.02, zc - w]] as const;
        const ring = shape.map(([a, b]): [number, number] => [a, s * b]);
        if (s < 0) ring.reverse();
        k.m.prism("trim", ring, y0, y1);
        k.m.cap("trim", ring, y0, false);
        k.endPanel("glass", -1, x - 0.05, ...ord(s * (zc - w + 0.02), s * (zc + w - 0.02)), y0 + 0.025, y1 - 0.025, 0.006, 0.02);
      }
    });
  }
  // the kerb mirror over the right door and the front mirror at the screen's upper corner
  k.blk("trim", ox - 1.06, ox - 0.86, 2.86, 2.95, hw + 0.0, hw + 0.2);
  k.rod("trim", [ox - 0.34, 2.95, 0.86], [ox - 0.16, 2.86, 0.8], 0.015, 4);
  k.blk("trim", ox - 0.24, ox - 0.12, 2.76, 2.9, 0.64, 0.92);
}
