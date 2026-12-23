// The Western Star 4900EX drawn from two photographs of one truck
// (docs/models/world-trucks.md, assets/western-star-4900/): Bashore's maroon no. 102 with
// the Stratosphere sleeper, seen from the front left and the front right. The two cameras were
// solved together (43 points of the truck, symmetrical about its centre line, the tandem's
// 1.32 m for the scale), so nearly every figure below is a triangulated point, good to 1 to 3 cm.
// The parts any American conventional could wear are in usTruckParts.ts; the hooks used are the
// kit's `photoDraw` (cab, trailer), `ownFittings.truck` and `ownWheel`.
//
// Metres, `u` back from the bumper's face (x = ox - u), y over the road, z out of the centre line.

import { bearers, lumberBundle } from "./loadKit.ts";
import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { rollWheels } from "./rolling.ts";
import { strokeText } from "./strokeFont.ts";
import { axleY, ord, shell, type CabPlace, type CabResult, type CabSpec, type Kit, type Level, type OwnFittingsAt, type PhotoTrailerPlace, type TrailerSpec } from "./truckKit.ts";
import { airCleaner, roundLamp, shieldedStack, sideLightBar, strappedTank, tubePath, twinRectLamps, usSpinName, westCoastMirror, wound } from "./usTruckParts.ts";
import { flatCrates, flatTubes } from "./truckLoads.ts";
import { archPlate } from "./volvoFh16Cab.ts";

type Pt = readonly [number, number];

/** The measured figures. */
export const WS4900 = {
  /** The front axle behind the bumper's face, the outer tyre faces' half track. */
  axle: 0.81, track: 1.19,
  /** The cab and sleeper: half width, bottom, the height its side ends under the roof, the door's edges, the back wall. */
  hw: 1.055, floor: 1.1, belt: 2.64, door: [2.03, 3.035] as Pt, cabBack: 3.1, back: 4.93,
  /** The windscreen on the centre line: foot and head. */
  screen: { u0: 1.945, y0: 2.04, u1: 2.1, y1: 2.6 },
  /** The grille's shell: face, half width, foot, top; the bars' field. */
  grille: { u: 0.035, hw: 0.633, y0: 0.84, y1: 1.845, bars: { hw: 0.526, y0: 0.942, y1: 1.761 } },
  bumper: { y0: 0.37, y1: 0.805, hw: 1.2 },
  /** The head lamps' bezel in the lamp box's front face. */
  lamps: { u: 0.11, z0: 0.715, z1: 1.1, y0: 0.985, y1: 1.145 },
  cleaner: { u: 1.755, z: 1.04, r: 0.186, y0: 1.29, clamp: 1.865, y1: 2.06 },
  stack: { u: 3.32, z: 1.06, pipe: 0.063, top: 3.85, tipBack: 0.13, shield: { r: 0.182, y0: 1.15, y1: 2.725, z: 1.12 } },
  tank: { u0: 3.4, u1: 4.67, y: 0.715, z: 0.8, r: 0.302 },
  /** The black band along the side and the red and gold lines under it. */
  band: [1.6, 1.74] as Pt,
} as const;

/** What the kit's layout needs: hood + 0.18 + cab + sleeper is 5.1 m, the trailer's clearance is measured from there. */
export function ws4900CabSpec(): CabSpec {
  const W = WS4900;
  return {
    kind: "hood", length: W.cabBack - W.screen.u0, width: 2 * W.hw, floor: W.floor, top: 2.87, screen: [W.screen.y0, W.screen.y1], rake: 0.16, corner: 0.1,
    hood: { length: W.screen.u0 - 0.18, top: 2.05, hw: 0.63, style: "square" },
    sleeper: { length: 2, top: 3.5 },
    grille: "chrome", lamps: "rect", mirrors: "post", stacks: false, cleaners: true,
  };
}

// ---------------------------------------------------------------------------
// drawing helpers

/** A flat convex polygon facing `n`, one-sided. */
function face(k: Kit, mat: string, pts: readonly Vec3[], n: Vec3): void {
  const t: Vec3[] = [];
  for (let i = 1; i + 1 < pts.length; i++) t.push(pts[0]!, pts[i]!, pts[i + 1]!);
  k.m.facets(mat, t, n);
}

/** A thin plate's front only, looking ahead (e = 1) or back at x. */
function plateFace(k: Kit, mat: string, x: number, e: number, z0: number, z1: number, y0: number, y1: number): void {
  face(k, mat, [[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0]], [e, 0, 0]);
}

/** A strip of quads between two lines of as many points; every quad faces the side `out` gives. */
function strip(k: Kit, mat: string, a: readonly Vec3[], b: readonly Vec3[], out: Vec3): void {
  for (let i = 0; i + 1 < a.length; i++) k.m.facets(mat, [a[i]!, a[i + 1]!, b[i + 1]!, a[i]!, b[i + 1]!, b[i]!], out);
}

/** A cross section's right half, [z, y] from its foot at the side up to the centre line, at u. */
interface Station { u: number; pts: ReadonlyArray<Pt> }

/** A skin over stations front to back, mirrored about the centre line, its ends open. */
function loftSkin(k: Kit, mat: string, X: (u: number) => number, st: readonly Station[]): void {
  for (let i = 0; i + 1 < st.length; i++) {
    const [f, b] = [st[i]!, st[i + 1]!];
    for (let j = 0; j + 1 < f.pts.length; j++) for (const s of [-1, 1]) {
      const at = (q: Station, n: number): Vec3 => [X(q.u), q.pts[n]![1], s * q.pts[n]![0]];
      const [p0, p1, p2, p3] = [at(f, j), at(b, j), at(b, j + 1), at(f, j + 1)];
      if (s > 0) k.m.quad(mat, p0, p3, p2, p1);
      else k.m.quad(mat, p0, p1, p2, p3);
    }
  }
}

/** Closes a skin's end: the polygon of a station down to height y0, looking along dir. */
function endWall(k: Kit, mat: string, X: (u: number) => number, q: Station, y0: number, dir: number): void {
  for (let j = 0; j + 1 < q.pts.length; j++) for (const s of [-1, 1]) {
    const [a, b] = [q.pts[j]!, q.pts[j + 1]!];
    face(k, mat, [[X(q.u), y0, s * a[0]], [X(q.u), a[1], s * a[0]], [X(q.u), b[1], s * b[0]], [X(q.u), y0, s * b[0]]], [dir, 0, 0]);
  }
}

// ---------------------------------------------------------------------------
// the hood, its face and the fenders

/** The hood's half width at its flat sides, by u: it widens slowly, then runs out to the cab. */
const HOOD_Z: readonly Pt[] = [[0.1, 0.625], [0.6, 0.655], [1.15, 0.7], [1.5, 0.765], [1.8, 0.89], [2.02, 1.03]];
/** The top of those flat sides, and the hood's height on the centre line. */
const HOOD_SHOULDER: readonly Pt[] = [[0.1, 1.8], [0.6, 1.82], [1.15, 1.85], [1.5, 1.89], [1.8, 1.94], [2.02, 1.98]];
const HOOD_TOP: readonly Pt[] = [[0.1, 1.915], [0.6, 1.945], [1.15, 1.98], [1.5, 2.005], [1.8, 2.028], [2.02, 2.045]];

/** Linear between knots [u, value]. */
function along(q: readonly Pt[], u: number): number {
  let i = 0;
  while (i + 2 < q.length && u > q[i + 1]![0]) i++;
  const [a, b] = [q[i]!, q[i + 1]!];
  return a[1] + ((b[1] - a[1]) * (u - a[0])) / (b[0] - a[0]);
}

/** The fender's crease, where the flare round the wheel meets its top and side, front to back [u, y]. */
const CREASE: readonly Pt[] = [[0.174, 0.965], [0.245, 1.04], [0.321, 1.1], [0.42, 1.165], [0.522, 1.212], [0.64, 1.247], [0.761, 1.262], [0.93, 1.232], [1.094, 1.147], [1.21, 1.06], [1.298, 0.97], [1.37, 0.87], [1.427, 0.762], [1.48, 0.6]];
const CREASE_Z = 1.19;
const FLARE_Z = 1.235;
/** The outline the crease's front part meets: the lamp box's front edge, then the fender top's outer edge. */
const BOX_EDGE: readonly Pt[] = [[0.11, 0.955], [0.11, 1.07], [0.11, 1.172], [0.25, 1.198], [0.4, 1.222], [0.64, 1.247]];
/** Where the fender's top meets the hood's side, front to back. */
const FENDER_ROOT: readonly Pt[] = [[0.11, 1.208], [0.26, 1.25], [0.42, 1.28], [0.65, 1.311], [0.8, 1.316], [0.95, 1.307], [1.175, 1.25], [1.309, 1.175], [1.425, 1.1], [1.5, 0.98], [1.53, 0.82], [1.54, 0.6]];

function hoodAndFace(k: Kit, X: (u: number) => number): void {
  const W = WS4900;
  const G = W.grille;
  k.m.scope("hood", () => {
    const st = HOOD_Z.map((q, i): Station => {
      const [u, z] = q;
      const [sh, top] = [HOOD_SHOULDER[i]![1], HOOD_TOP[i]![1]];
      const d = top - sh;
      // its foot stands higher over the wheel, which swings in under it at full lock
      return { u, pts: [[z, i === 1 || i === 2 ? 1.0 : 0.86], [z, sh], [z - 0.03, sh + 0.42 * d], [z - 0.1, sh + 0.72 * d], [z * 0.45, top - 0.012], [0, top]] };
    });
    loftSkin(k, "cab", X, st);
    endWall(k, "seam", X, st[0]!, 0.86, 1);
    // the engine bay's floor, the frame's horns and the springs behind the bumper
    k.blk("trim", X(1.95), X(0.12), 0.84, 0.9, -0.585, 0.585);
    for (const s of [-1, 1]) k.blk("chassis", X(0.7), X(0.11), 0.56, 0.8, ...ord(s * 0.33, s * 0.42));
    k.keep("cab", X(1.98), X(0.12), 0.9, 1.96, -0.72, 0.72);
  });

  k.m.scope("grille", () => {
    const B = G.bars;
    const [xf, xb] = [X(G.u), X(0.12)];
    const bar = (z0: number, z1: number, y0: number, y1: number): void => k.blk("chrome", xb, xf, y0, y1, z0, z1);
    bar(-G.hw, -B.hw, G.y0, B.y1);
    bar(B.hw, G.hw, G.y0, B.y1);
    bar(-B.hw, B.hw, G.y0, B.y0);
    // the head of the shell with its rounded corners, and the polished cap raked back over the hood's front
    const head: Vec3[] = ([[-G.hw, B.y1], [-G.hw, 1.795], [-0.612, 1.827], [-0.575, G.y1], [0.575, G.y1], [0.612, 1.827], [G.hw, 1.795], [G.hw, B.y1]] as Pt[]).map((q): Vec3 => [xf, q[1], q[0]]);
    k.slab("chrome", head, [xb - xf, 0, 0]);
    const cap = (z: number): Vec3[] => ([[G.u + 0.004, 1.84], [0.06, 1.872], [0.125, 1.946], [0.145, 1.946], [0.145, 1.73], [0.119, 1.73]] as Pt[]).map((q): Vec3 => [X(q[0]), q[1], z]);
    const [l, r] = [cap(-0.6), cap(0.6)];
    strip(k, "chrome", l.slice(0, 3), r.slice(0, 3), [1, 1, 0]);
    face(k, "chrome", [l[2]!, l[3]!, r[3]!, r[2]!], [0, 1, 0]);
    face(k, "chrome", [l[3]!, l[4]!, r[4]!, r[3]!], [-1, 0, 0]);
    for (const s of [-1, 1]) {
      // the cap's cheeks lean out to the shell's width
      const c = cap(s * 0.6);
      const d = cap(s * 0.638);
      face(k, "chrome", [d[0]!, d[1]!, [d[2]![0], d[2]![1] - 0.05, d[2]![2]], d[4]!, d[5]!], [0, 0, s]);
      face(k, "chrome", [c[0]!, c[1]!, d[1]!, d[0]!], [1, 1, s]);
      face(k, "chrome", [c[1]!, c[2]!, [d[2]![0], d[2]![1] - 0.05, d[2]![2]], d[1]!], [0.5, 1, s]);
      face(k, "chrome", [c[2]!, c[3]!, [d[3]![0], d[3]![1] - 0.05, d[3]![2]], [d[2]![0], d[2]![1] - 0.05, d[2]![2]]], [0, 1, s]);
      face(k, "chrome", [c[3]!, c[4]!, d[4]!, [d[3]![0], d[3]![1] - 0.05, d[3]![2]]], [-1, 0, 0]);
      face(k, "chrome", [d[2]!, d[3]!, d[4]!].map((q, i): Vec3 => i < 2 ? [q[0], q[1] - 0.05, q[2]] : q), [0, 0, s]);
    }
    // the dark core, twenty-six upright polished bars as ridges and the wide one in the middle
    face(k, "grille", [[X(0.085), B.y0, -B.hw], [X(0.085), B.y0, B.hw], [X(0.085), B.y1, B.hw], [X(0.085), B.y1, -B.hw]], [1, 0, 0]);
    const n = 13;
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
      const z = s * (0.034 + ((B.hw - 0.036) * (i + 0.5)) / n);
      for (const e of [-1, 1]) face(k, "alloy", [[X(0.082), B.y0, z + e * 0.0065], [X(0.082), B.y1, z + e * 0.0065], [X(0.071), B.y1, z], [X(0.071), B.y0, z]], [1, 0, e]);
    }
    k.blk("chrome", X(0.08), X(0.042), B.y0 - 0.01, B.y1 + 0.01, -0.022, 0.022);
    // the emblem: the W on its dark shield, the red star in it
    const shield: Vec3[] = ([[-0.115, 1.868], [0.115, 1.868], [0.06, 1.752], [-0.06, 1.752]] as Pt[]).map((q): Vec3 => [X(0.012), q[1], q[0]]);
    k.slab("seam", shield, [-0.045, 0, 0]);
    const w: Pt[] = [[-0.095, 1.858], [-0.045, 1.768], [0, 1.835], [0.045, 1.768], [0.095, 1.858]];
    for (let i = 0; i < 4; i++) {
      const [a, b] = [w[i]!, w[i + 1]!];
      face(k, "chrome", [[X(0.007), a[1], a[0] - 0.011], [X(0.007), a[1], a[0] + 0.011], [X(0.007), b[1], b[0] + 0.011], [X(0.007), b[1], b[0] - 0.011]], [1, 0, 0]);
    }
    const star: Vec3[] = [];
    for (let i = 0; i < 5; i++) {
      const g = Math.PI / 2 + (i * 2 * Math.PI) / 5;
      const at = (h: number, q: number): Vec3 => [X(0.002), 1.832 + q * Math.sin(h), q * Math.cos(h)];
      star.push(at(0, 0), at(g - 0.63, 0.011), at(g, 0.028), at(0, 0), at(g, 0.028), at(g + 0.63, 0.011));
    }
    k.m.facets("reflector", star, [1, 0, 0]);
    k.keep("chrome", xb, xf, G.y0, 1.93, -G.hw, G.hw, 30);
  });

  k.m.scope("bumper", () => {
    const B = W.bumper;
    const plan: Array<[number, number]> = [[X(0), -1.12], [X(0), 1.12], [X(0.014), 1.17], [X(0.045), B.hw], [X(0.12), B.hw], [X(0.12), -B.hw], [X(0.045), -B.hw], [X(0.014), -1.17]];
    const ring = wound(plan);
    k.m.prism("chrome", ring, B.y0, B.y1 - 0.015, false);
    k.m.cap("chrome", ring, B.y0, false);
    k.m.loft("chrome", ring, B.y1 - 0.015, ring.map((q): [number, number] => [Math.min(q[0], X(0.018)), q[1] * 0.99]), B.y1, true);
    k.keep("chrome", X(0.12), X(0), B.y0, B.y1, -B.hw, B.hw, 40);
    // the tow pin's slot, the bolts, the lamps hanging from the lower corners
    plateFace(k, "steel", X(-0.004), 1, -0.185, 0.185, 0.563, 0.647);
    plateFace(k, "seam", X(-0.008), 1, -0.172, 0.172, 0.575, 0.635);
    for (const z of [-0.42, 0.42]) for (const y of [0.45, 0.745]) plateFace(k, "steel", X(-0.004), 1, z - 0.012, z + 0.012, y - 0.012, y + 0.012);
    for (const s of [-1, 1]) {
      k.rod("chrome", [X(0.07), 0.385, s * 1.16], [X(0.07), 0.345, s * 1.235], 0.012, 5);
      k.cylX("chrome", X(0.09), X(0.045), 0.345, s * 1.255, 0.047, 6);
      roundLamp(k, "marker", [X(0.045), 0.345, s * 1.255], [1, 0, 0], 0.043, 0.02);
    }
  });
}

function fenders(k: Kit, X: (u: number) => number, p: CabPlace): void {
  const W = WS4900;
  const ay = axleY(p.r);
  const a0 = Math.atan2(0.832 - ay, W.axle - 0.311);
  const a1 = Math.atan2(0.6 - ay, W.axle - 1.391);
  // the arch the wheel stands in, matched with the crease point by point: 0.6 m round the axle, 0.64 m over it
  const arch = CREASE.map((_, i): Pt => {
    const g = a0 + ((a1 - a0) * i) / (CREASE.length - 1);
    const r = 0.602 + 0.04 * Math.sin(g) ** 4;
    return [W.axle - r * Math.cos(g), ay + r * Math.sin(g)];
  });
  for (const s of [-1, 1]) k.m.scope("fender", () => {
    const at = (q: Pt, z: number): Vec3 => [X(q[0]), q[1], s * z];
    const crease = CREASE.map((q) => at(q, CREASE_Z));
    // the flare
    for (let i = 0; i + 1 < arch.length; i++) {
      const [a, b] = [arch[i]!, arch[i + 1]!];
      const m: Pt = [(a[0] + b[0]) / 2 - W.axle, (a[1] + b[1]) / 2 - ay];
      face(k, "cab", [crease[i]!, crease[i + 1]!, at(b, FLARE_Z), at(a, FLARE_Z)], [-m[0], m[1], s * 1.5]);
    }
    // the lining, dark, from the hood out to the flare's edge
    const off = (q: Pt, d: number): [number, number] => { const h = Math.hypot(q[0] - W.axle, q[1] - ay); return [X(W.axle + ((q[0] - W.axle) * (h + d)) / h), ay + ((q[1] - ay) * (h + d)) / h]; };
    for (const [d, e] of [[0.003, -1], [0.02, 1]] as const) {
      const q = arch.map((p) => off(p, d));
      for (let i = 0; i + 1 < q.length; i++) {
        const [a, b] = [q[i]!, q[i + 1]!];
        face(k, "seam", [[a[0], a[1], s * 0.6], [b[0], b[1], s * 0.6], [b[0], b[1], s * 1.234], [a[0], a[1], s * 1.234]], [e * ((a[0] + b[0]) / 2 - X(W.axle)), e * ((a[1] + b[1]) / 2 - ay), 0]);
      }
    }
    // the lamp box's side out to the crease
    strip(k, "cab", BOX_EDGE.map((q) => at(q, CREASE_Z)), crease.slice(0, BOX_EDGE.length), [0, 0, s]);
    // the top, crowned a little between its outer edge and the hood, and the lamp box's front under it
    const outer = [...BOX_EDGE.slice(2), ...CREASE.slice(6)].map((q) => at(q, CREASE_Z));
    const root = FENDER_ROOT.map((q) => at(q, along(HOOD_Z, q[0]) - 0.02));
    const mid = outer.map((q, i): Vec3 => [(q[0] + root[i]![0]) / 2, (q[1] + root[i]![1]) / 2 + 0.018, (q[2] + root[i]![2]) / 2]);
    face(k, "cab", [at([0.11, 0.95], 0.6), at([0.11, 0.95], CREASE_Z), outer[0]!, mid[0]!, root[0]!], [1, 0, 0]);
    // its rear end, closed underneath
    const e = CREASE.length - 1;
    face(k, "cab", [at(arch[e]!, 0.7), at(arch[e]!, FLARE_Z), crease[e]!, root[root.length - 1]!], [0, -1, 0]);
    face(k, "cab", [at(arch[e]!, 0.7), at(arch[e - 2]!, 0.7), root[root.length - 3]!, root[root.length - 1]!], [0, 0, -s]);
    strip(k, "cab", outer, mid, [-0.12, 1, 0]);
    strip(k, "cab", mid, root, [-0.12, 1, 0]);
    // the ledge under the lamps, its corner rounded back into the flare
    const plan: Array<[number, number]> = [[X(0.32), s * 0.6], [X(0.045), s * 0.6], [X(0.045), s * 1.13], [X(0.062), s * 1.19], [X(0.11), s * 1.232], [X(0.32), s * 1.232]];
    const ring = wound(plan);
    k.m.cap("cab", ring, 0.845, false);
    k.m.loft("cab", ring, 0.845, ring, 0.955, true);
    twinRectLamps(k, s, X(W.lamps.u), W.lamps.z0, W.lamps.z1, W.lamps.y0, W.lamps.y1, 0.05);
    // the turn signal on its foot on the fender's top
    k.blk("chrome", X(0.47), X(0.42), 1.23, 1.262, ...ord(s * 1.02, s * 1.08));
    k.blk("lampAmber", X(0.485), X(0.405), 1.26, 1.342, ...ord(s * 1.005, s * 1.095));
    // the mud flap behind the wheel, the polished splash panel over the frame
    k.blk("rubber", X(1.575), X(1.55), 0.24, 0.72, ...ord(s * 0.76, s * 1.13));
    k.blk("chrome", X(1.83), X(1.56), 0.62, 1.0, ...ord(s * 0.7, s * 0.74));
    k.keep("cab", X(1.45), X(0.05), 0.95, 1.25, ...ord(s * 0.66, s * FLARE_Z), 26);
  });
}

// ---------------------------------------------------------------------------
// the roof over the cab and the sleeper

/** Half sections front to back: the cab's roof under the visor, the crown rising from it, the sleeper's rear fairing standing proud of its sides. */
const ROOF: readonly Station[] = [
  { u: 2.13, pts: [[0.93, 2.64], [0.92, 2.7], [0.85, 2.77], [0.6, 2.805], [0.3, 2.815], [0, 2.82]] },
  { u: 2.3, pts: [[1.055, 2.64], [1.035, 2.72], [0.92, 2.81], [0.6, 2.86], [0.3, 2.88], [0, 2.885]] },
  { u: 2.5, pts: [[1.055, 2.64], [1.035, 2.73], [0.91, 2.83], [0.6, 2.9], [0.3, 2.96], [0, 2.98]] },
  { u: 2.72, pts: [[1.055, 2.64], [1.03, 2.75], [0.89, 2.87], [0.58, 2.99], [0.3, 3.1], [0, 3.14]] },
  { u: 3.02, pts: [[1.055, 2.64], [1.0, 2.79], [0.86, 2.97], [0.6, 3.14], [0.33, 3.24], [0, 3.275]] },
  { u: 3.36, pts: [[1.055, 2.64], [0.975, 2.8], [0.87, 3.07], [0.66, 3.27], [0.36, 3.355], [0, 3.38]] },
  { u: 3.76, pts: [[1.055, 2.64], [0.955, 2.67], [0.875, 3.13], [0.7, 3.35], [0.38, 3.41], [0, 3.43]] },
  { u: 4.42, pts: [[1.055, 2.64], [0.95, 2.67], [0.88, 3.17], [0.72, 3.39], [0.4, 3.46], [0, 3.475]] },
  { u: 4.455, pts: [[1.055, 2.64], [1.05, 2.95], [1.015, 3.24], [0.86, 3.42], [0.45, 3.49], [0, 3.505]] },
  { u: 4.84, pts: [[1.055, 2.64], [1.05, 2.95], [1.015, 3.24], [0.86, 3.42], [0.45, 3.49], [0, 3.505]] },
  { u: 4.93, pts: [[1.03, 2.64], [1.03, 2.96], [0.99, 3.21], [0.845, 3.38], [0.44, 3.455], [0, 3.47]] },
];

function roof(k: Kit, X: (u: number) => number): void {
  k.m.scope("roof", () => {
    loftSkin(k, "cab", X, ROOF);
    endWall(k, "cab", X, ROOF[0]!, 2.6, 1);
    endWall(k, "cab", X, ROOF[ROOF.length - 1]!, 2.6, -1);
    k.keep("cab", X(4.93), X(3.0), 2.62, 3.46, -0.98, 0.98, 40);
    k.keep("cab", X(3.05), X(2.5), 2.62, 3.05, -0.92, 0.92, 14);
  });
  k.m.scope("visor", () => {
    // the polished drop visor: its lip straight across 0.2 m ahead of the glass, cheeks running back along the roof
    const lip: Vec3[] = [[X(1.92), 2.627, 0.95], [X(1.94), 2.627, 0.5], [X(1.95), 2.627, 0]];
    const top: Vec3[] = [[X(2.3), 2.81, 0.82], [X(2.26), 2.832, 0.55], [X(2.23), 2.84, 0]];
    for (const s of [-1, 1]) {
      const side = (q: Vec3, d = 0): Vec3 => [q[0], q[1] - d, s * q[2]];
      strip(k, "chrome", lip.map((q) => side(q)), top.map((q) => side(q)), [1, 1, 0]);
      strip(k, "chrome", lip.map((q) => side(q, 0.012)), top.map((q) => side(q, 0.012)), [-1, -1, 0]);
      strip(k, "chrome", lip.map((q) => side(q)), lip.map((q) => side(q, 0.012)), [1, 0, 0]);
      const tail: Vec3 = [X(2.28), 2.72, 1.05];
      for (const d of [0, 0.012]) face(k, "chrome", [side(lip[0]!, d), side(tail, d), side(top[0]!, d)], d ? [0, -1, -s * 0.6] : [0, 1, s * 0.6]);
      face(k, "chrome", [side(lip[0]!), side(tail), side(tail, 0.012), side(lip[0]!, 0.012)], [0, 0, s]);
    }
    // the clearance lamps, three together and one at each end; the two spot lamps on their arms
    for (const z of [-0.74, -0.13, 0, 0.13, 0.74]) {
      const y = Math.abs(z) > 0.5 ? 2.82 : 2.875;
      const b: Array<[number, number]> = [[X(2.36), z - 0.05], [X(2.36), z + 0.05], [X(2.22), z + 0.045], [X(2.22), z - 0.045]];
      k.m.prism("marker", b, y - 0.05, y + 0.055);
    }
    for (const s of [-1, 1]) {
      const z = s * 0.52;
      k.rod("chrome", [X(2.84), 3.075, s * 0.6], [X(2.33), 2.93, z], 0.014, 5);
      k.blk("chrome", X(2.88), X(2.79), 2.97, 3.1, ...ord(s * 0.56, s * 0.64));
      k.blk("chrome", X(2.32), X(2.24), 2.88, 2.99, z - 0.085, z + 0.085);
      plateFace(k, "plate", X(2.236), 1, z - 0.068, z + 0.068, 2.895, 2.975);
      plateFace(k, "seam", X(2.232), 1, z - 0.025, z + 0.025, 2.92, 2.952);
    }
  });
}

// ---------------------------------------------------------------------------
// the painted sides

/** Paint, glass and lettering on both flanks: `mat` over the outline [u, y] at the cab's side or the hood's. */
function flank(k: Kit, X: (u: number) => number, mat: string, s: number, pts: readonly Pt[], z: number | null, proud: number): void {
  face(k, mat, pts.map((q): Vec3 => [X(q[0]), q[1], s * ((z ?? along(HOOD_Z, q[0])) + proud)]), [0, 0, s]);
}

function livery(k: Kit, X: (u: number) => number): void {
  const W = WS4900;
  const [b0, b1] = W.band;
  /** The lines: gold over the band, then red, gold, red, gold under it. */
  const lines: ReadonlyArray<readonly [string, number, number]> = [["art2", b1, b1 + 0.012], ["art", b0 - 0.052, b0 - 0.012], ["art2", b0 - 0.07, b0 - 0.056], ["art", b0 - 0.1, b0 - 0.076], ["art2", b0 - 0.122, b0 - 0.112]];
  k.m.scope("livery", () => {
    const [f, r] = [2.02, W.back - 0.03];
    // the diagonal the band starts on, and the curve its tail comes back up
    const tip: Pt = [0.453, 1.463];
    const diag = (y: number): number => 0.075 + ((b1 - y) / (b1 - tip[1])) * (tip[0] - 0.075);
    const curve: Pt[] = [[0.56, b0], [0.475, 1.588], [0.425, 1.553], [0.41, 1.51], tip];
    for (const s of [-1, 1]) {
      const cab = (mat: string, u0: number, u1: number, y0: number, y1: number, proud = 0.004): void => flank(k, X, mat, s, [[u0, y0], [u1, y0], [u1, y1], [u0, y1]], W.hw, proud);
      /** Along the hood, cut where its side bends. */
      const hood = (mat: string, u0: number, u1: number, y0: number, y1: number, proud = 0.004): void => {
        const cuts = [u0, ...HOOD_Z.map((q) => q[0]).filter((u) => u > u0 + 0.01 && u < u1 - 0.01), u1];
        for (let i = 0; i + 1 < cuts.length; i++) flank(k, X, mat, s, [[cuts[i]!, y0], [cuts[i + 1]!, y0], [cuts[i + 1]!, y1], [cuts[i]!, y1]], null, proud);
      };
      cab("cab2", f, r, b0, b1);
      hood("cab2", 0.6, 2.0, b0, b1);
      for (const [mat, y0, y1] of lines) {
        cab(mat, f, r, y0, y1);
        hood(mat, y0 > b0 ? 0.075 : 0.5, 2.0, y0, y1);
        // ahead of the diagonal the lines run on to the grille
        if (y0 < b0) flank(k, X, mat, s, [[0.15, y0], [diag(y0) - 0.012, y0], [diag(y1) - 0.012, y1], [0.15, y1]], null, 0.004);
      }
      // the band's pointed front, over the lines, with its gold edge
      const fan: Pt[] = [[0.6, b1], [0.6, b0], ...curve];
      for (let i = 0; i + 1 < fan.length; i++) flank(k, X, "cab2", s, [[0.075, b1], fan[i]!, fan[i + 1]!], null, i < 2 ? 0.004 : 0.007);
      flank(k, X, "art2", s, [[0.075, b1 + 0.005], [0.095, b1], [tip[0] + 0.004, tip[1] - 0.004], [tip[0] - 0.012, tip[1]]], null, 0.01);
      for (let i = 0; i + 1 < curve.length; i++) flank(k, X, "art2", s, [curve[i]!, curve[i + 1]!, [curve[i + 1]![0] + 0.01, curve[i + 1]![1] - 0.006], [curve[i]![0] + (i ? 0.008 : 0), curve[i]![1] - 0.01]], null, 0.01);
      // three more lines on the sleeper above the band, cut on the slant
      for (const [mat, y0, y1, u] of [["art", 1.765, 1.795, 3.86], ["art2", 1.803, 1.813, 3.82], ["art", 1.822, 1.842, 3.8], ["art2", 1.856, 1.864, 3.76]] as const) {
        flank(k, X, mat, s, [[u, y0], [r, y0], [r, y1], [u - (y1 - y0), y1]], W.hw, 0.004);
      }
      // the name in chrome on the band, the fleet number behind the wheel
      const word = (text: string, mat: string, uFront: number, uRear: number, y: number, h: number, stroke: number): void => {
        const n = [...text].length;
        const gap = 0.1;
        const w = (uRear - uFront) / (n + (n - 1) * gap);
        // each side reads from its own left: rear to front on the right, front to rear on the left
        const t = strokeText(text, 0, 0, h, w, gap * w, false, stroke);
        k.m.facets(mat, t.map((q): Vec3 => {
          const u = s > 0 ? uRear - q[0] : uFront + q[0];
          return [X(u), y + q[1], s * (along(HOOD_Z, u) + 0.012)];
        }), [0, 0, s]);
      };
      word("WESTERN STAR", "chrome", 0.58, 1.14, 1.618, 0.068, 0.015);
      word("102", "art2", 1.465, 1.6, 1.15, 0.045, 0.012);
    }
  });
}

// ---------------------------------------------------------------------------
// the cab

/** The 4900EX's cab (photoDraw.cab): hood, face, fenders, cab, sleeper, glass, stacks, cleaners, mirrors, steps and tanks. */
export function ws4900Cab(k: Kit, _c: CabSpec, p: CabPlace): CabResult {
  const W = WS4900;
  const X = (u: number): number => p.ox - u;
  const hw = W.hw;
  hoodAndFace(k, X);
  fenders(k, X, p);

  // the cab's and the sleeper's upright walls, one box to the roof's rail
  const S = W.screen;
  const slope = (S.u1 - S.u0) / (S.y1 - S.y0);
  const uf = (y: number): number => S.u0 + (y - S.y0) * slope;
  const L: Level[] = [
    { y: W.floor, xf: X(1.99), xr: X(W.back), hw: hw - 0.02, rf: 0.08, rr: 0.05 },
    { y: W.floor + 0.05, xf: X(1.975), xr: X(W.back), hw, rf: 0.1, rr: 0.05 },
    { y: S.y0, xf: X(uf(S.y0)), xr: X(W.back), hw, rf: 0.16, rr: 0.05 },
    { y: W.belt, xf: X(uf(W.belt)), xr: X(W.back), hw, rf: 0.16, rr: 0.05 },
  ];
  k.m.scope("cab", () => shell(k, L, ["cab"]));
  const box = k.lastShell;
  k.boxes[box] = { ...k.boxes[box]!, x0: X(W.back), x1: X(2.05), y0: W.floor, y1: 2.8, z0: -hw, z1: hw };
  roof(k, X);
  livery(k, X);

  k.m.scope("glass", () => {
    // two panes either side of a slim post, in a black seal
    const at = (z: number, y: number, d: number): Vec3 => [X(uf(y)) + d, y, z];
    const [y0, y1] = [S.y0 + 0.025, S.y1 + 0.02];
    face(k, "seam", [at(-0.895, y0 - 0.02, 0.005), at(0.895, y0 - 0.02, 0.005), at(0.895, y1, 0.005), at(-0.895, y1, 0.005)], [1, 0, 0]);
    for (const s of [-1, 1]) {
      face(k, "glass", [at(s * 0.02, y0, 0.01), at(s * 0.85, y0, 0.01), at(s * 0.88, y0 + 0.05, 0.01), at(s * 0.88, y1, 0.01), at(s * 0.02, y1, 0.01)], [1, 0, 0]);
      // the wiper
      k.rod("trim", at(s * 0.52, y0 - 0.01, 0.03), at(s * 0.08, y0 + 0.075, 0.03), 0.009, 4);
    }
    k.pane("front", [X(S.u0), X(S.u1)], [S.y0 + 0.02, S.y1], [-0.88, 0.88]);
    for (const s of [-1, 1]) {
      // the door's window, its front edge raked with the pillar, in its black seal
      const w: Pt[] = [[2.2, 2.05], [2.22, 2.03], [2.89, 2.055], [2.925, 2.09], [2.9, 2.53], [2.87, 2.565], [2.27, 2.58], [2.235, 2.55]];
      const seal = w.map((q): Pt => [2.56 + (q[0] - 2.56) * 1.05, 2.31 + (q[1] - 2.31) * 1.07]);
      flank(k, X, "seam", s, seal, hw, 0.005);
      flank(k, X, "glass", s, w, hw, 0.01);
    }
    k.pane("side", [X(2.92), X(2.2)], [2.05, 2.58], [-hw, hw], 20);
    // the sleeper: a tall dark window on the right, a slim vent door on the left
    const pane: Pt[] = [[3.695, 2.6], [4.325, 2.6], [4.383, 1.88], [3.765, 1.88]];
    flank(k, X, "seam", 1, pane.map((q): Pt => [4.04 + (q[0] - 4.04) * 1.05, 2.24 + (q[1] - 2.24) * 1.04]), hw, 0.0055);
    flank(k, X, "glass", 1, pane, hw, 0.01);
    k.slab("chrome", ([[4.03, 2.03], [4.13, 2.03], [4.1, 2.38], [4.0, 2.38]] as Pt[]).map((q): Vec3 => [X(q[0]), q[1], -hw - 0.012]), [0, 0, 0.03]);
  });

  k.m.scope("doors", () => {
    for (const s of [-1, 1]) {
      const line = (a: Pt, b: Pt, w = 0.014): void => {
        const v = Math.abs(b[1] - a[1]) > Math.abs(b[0] - a[0]);
        flank(k, X, "seam", s, v ? [a, b, [b[0] + w, b[1]], [a[0] + w, a[1]]] : [a, b, [b[0], b[1] + w], [a[0], a[1] + w]], hw, 0.008);
      };
      const [d0, d1] = W.door;
      line([d0 + 0.04, 1.26], [d0 + 0.045, 2.02]);
      line([d1, 1.26], [d1 - 0.04, 2.6]);
      line([d0 + 0.04, 1.25], [d1 + 0.014, 1.25]);
      // the sleeper's front edge, its fairing's slanting seam, the baggage door
      line([W.cabBack, 1.12], [W.cabBack, 2.62]);
      line([4.555, 1.12], [4.475, 2.63]);
      line([3.76, 1.25], [3.76, 1.86]);
      line([4.385, 1.25], [4.385, 1.86]);
      line([3.76, 1.24], [4.399, 1.24]);
      // the handles
      flank(k, X, "chrome", s, [[2.84, 1.345], [2.925, 1.345], [2.925, 1.445], [2.84, 1.445]], hw, 0.012);
      flank(k, X, "seam", s, [[2.857, 1.36], [2.905, 1.36], [2.905, 1.43], [2.857, 1.43]], hw, 0.016);
      flank(k, X, "chrome", s, [[4.0, 1.33], [4.18, 1.33], [4.18, 1.365], [4.0, 1.365]], hw, 0.012);
      // the grab rail along the door's rear edge, the hood's rubber latch
      tubePath(k, "chrome", [[X(2.99), 2.43, s * (hw - 0.01)], [X(3.0), 2.42, s * (hw + 0.05)], [X(3.1), 1.45, s * (hw + 0.05)], [X(3.1), 1.43, s * (hw - 0.01)]], 0.014, 5);
      k.rod("trim", [X(1.58), 1.3, s * 0.835], [X(1.72), 1.12, s * 0.9], 0.02, 5);
      // the lamp bars along the cab's and the sleeper's sills
      sideLightBar(k, s, hw, X(3.1), X(2.05), 1.14, 1.225, 6);
      sideLightBar(k, s, hw, X(4.5), X(3.52), 1.14, 1.225, 5);
    }
  });

  const [A, T] = [W.cleaner, W.stack];
  for (const s of [-1, 1]) {
    airCleaner(k, s, { x: X(A.u), z: A.z, r: A.r, y0: A.y0, clamp: A.clamp, y1: A.y1 }, 4);
    k.keep("chrome", X(A.u + 0.17), X(A.u - 0.17), A.y0, A.y1, ...ord(s * (A.z - 0.15), s * (A.z + 0.17)), 16);
    // its intake pipe into the cowl
    k.rod("trim", [X(A.u - 0.02), 1.68, s * (A.z - 0.1)], [X(A.u - 0.05), 1.68, s * 0.8], 0.1, 8);
    shieldedStack(k, s, { x: X(T.u), z: T.z, pipe: T.pipe, top: T.top, tipBack: T.tipBack, shield: T.shield });
    k.keep("chrome", X(T.u + 0.17), X(T.u - 0.17), T.shield.y0, T.shield.y1, ...ord(s * 0.98, s * 1.29), 24);
    k.keep("chrome", X(T.u + 0.06), X(T.u - 0.06), T.shield.y1 - 0.02, T.top, ...ord(s * 1.0, s * 1.12), 18);
    // the elbow under the shield
    tubePath(k, "chrome", [[X(T.u), 1.17, s * 1.08], [X(T.u - 0.02), 1.09, s * 1.02], [X(T.u - 0.1), 1.05, s * 0.8]], 0.065, 8);
    westCoastMirror(k, s, X(2.475), 2.35, 0.42, 1.21, 1.395, hw, 0.34);
  }
  steps(k, X);
  return { back: X(W.back), top: 3.53, hw, front: X(0), steps: X(3.42), roof: X(2.3) };
}

/** The battery and tool boxes with their treads under the door, the round tank behind them. */
function steps(k: Kit, X: (u: number) => number): void {
  const T = WS4900.tank;
  for (const s of [-1, 1]) {
    k.m.scope("step boxes", () => {
      const prof = (e: number): Array<[number, number]> => ([[0.55 - e / 2, 0.38 - e], [1.02 + e, 0.38 - e], [1.02 + e, 0.86 + e], [0.8, 1.01 + e], [0.55 - e / 2, 1.01 + e]] as Pt[]).map((q): [number, number] => [s * q[0], q[1]]);
      for (const [a, b] of [[1.89, 2.39], [2.46, 3.42]] as const) {
        k.m.sweep("alloy", "x", prof(0), X(b), prof(0), X(a));
        // two treads on brackets, the shut lines of the lids
        k.blk("chrome", X(b), X(a), 0.905, 0.945, ...ord(s * 0.95, s * 1.1));
        k.blk("chrome", X(b), X(a), 0.45, 0.49, ...ord(s * 1.0, s * 1.115));
        for (const y of [0.545, 0.8]) flank(k, X, "hub", s, [[a + 0.03, y], [b - 0.03, y], [b - 0.03, y + 0.01], [a + 0.03, y + 0.01]], 1.02, 0.004);
      }
      // the black end plate and the dark wall the boxes hang on
      k.m.sweep("trim", "x", prof(0.012), X(1.892), prof(0.012), X(1.86));
      k.blk("trim", X(3.4), X(1.88), 0.42, 0.98, ...ord(s * 0.5, s * 0.57));
      // the tread plate under the sill
      k.m.sweep("alloy", "x", [[s * 0.7, 1.04], [s * 0.98, 1.04], [s * 1.045, 1.12], [s * 0.7, 1.12]], X(3.08), [[s * 0.7, 1.04], [s * 0.98, 1.04], [s * 1.045, 1.12], [s * 0.7, 1.12]], X(2.02));
      k.keep("alloy", X(3.42), X(1.86), 0.38, 1.0, ...ord(s * 0.55, s * 1.05), 15);
    });
    strappedTank(k, s, X(T.u1), X(T.u0), T.y, T.z, T.r, [X(3.6), X(3.72), X(4.28), X(4.4)]);
    k.keep("chrome", X(T.u1), X(3.43), T.y - T.r, T.y + T.r, ...ord(s * 0.52, s * 1.09), 13);
  }
}

// ---------------------------------------------------------------------------
// the tractor behind the cab

/** What stands on the frame (TruckSpec.ownFittings.truck): the auxiliary unit, quarter fenders, deck plate, flaps and tail. */
export function ws4900Tractor(k: Kit, f: OwnFittingsAt): void {
  const c = k.spec.chassis;
  const X = (u: number): number => f.ox - u;
  const [d1, d2] = [c.axles[1]!.at, c.axles[2]!.at];
  const zi = f.zo - 2 * 0.322 - 0.05;
  k.m.scope("auxiliary unit", () => {
    // the black cooling unit behind the right tank, its lid of tread plate slanting out
    const prof: Array<[number, number]> = [[0.62, 0.36], [1.05, 0.36], [1.09, 0.42], [1.09, 0.72], [0.95, 1.04], [0.62, 1.04]];
    k.m.sweep("trim", "x", prof, X(5.36), prof, X(4.84));
    k.slab("alloy", ([[5.33, 0.735], [4.97, 0.735], [4.97, 1.025], [5.33, 1.025]] as Pt[]).map((q): Vec3 => [X(q[0]), q[1], 1.09 - ((q[1] - 0.72) * 0.14) / 0.32 + 0.01]), [0, -0.012, -0.02]);
    for (let i = 0; i < 3; i++) plateFace(k, "seam", X(4.836), 1, 0.72 + i * 0.1, 0.77 + i * 0.1, 0.55, 0.95);
  });
  k.m.scope("quarter fenders", () => {
    const w = d1 - 0.62;
    const out: Array<[number, number]> = [[X(w), 0.54], [X(w), 1.0], [X(w + 0.05), 1.075], [X(w + 0.32), 1.095]];
    const inn: Array<[number, number]> = [[X(w + 0.022), 0.54], [X(w + 0.022), 0.99], [X(w + 0.065), 1.053], [X(w + 0.32), 1.073]];
    for (const s of [-1, 1]) {
      archPlate(k, "chrome", out, inn, s, zi, f.zo - 0.01);
      // the flaps behind the second axle on their spring bar
      k.blk("rubber", X(d2 + 0.645), X(d2 + 0.62), 0.2, 0.86, ...ord(s * zi, s * (f.zo - 0.01)));
      k.blk("chrome", X(d2 + 0.655), X(d2 + 0.61), 0.86, 0.9, ...ord(s * 0.4, s * (f.zo - 0.01)));
    }
  });
  k.m.scope("frame", () => {
    // the deck plate behind the sleeper, the cross members, the tail with its lamps
    k.blk("alloy", X(5.9), X(4.98), 1.052, 1.075, -0.4, 0.4);
    for (const u of [5.3, d2 + 0.45]) k.blk("chassis", X(u + 0.05), X(u - 0.05), 0.8, 1.02, -0.36, 0.36);
    k.blk("chassis", X(c.length + 0.02), X(c.length - 0.06), 0.72, 1.03, -0.45, 0.45);
    for (const s of [-1, 1]) {
      roundLamp(k, "lampTail", [X(c.length + 0.02), 0.88, s * 0.33], [-1, 0, 0], 0.055, 0.02);
      roundLamp(k, "lampAmber", [X(c.length + 0.02), 0.88, s * 0.19], [-1, 0, 0], 0.055, 0.02);
    }
    plateFace(k, "plate", X(c.length + 0.026), -1, -0.13, 0.13, 0.735, 0.81);
    // the propeller shaft to both axles
    const ay = axleY(f.r);
    k.rod("steel", [X(3.2), 0.72, 0], [X(d1), ay + 0.05, 0], 0.055, 8);
    k.rod("steel", [X(d1), ay + 0.05, 0], [X(d2), ay + 0.05, 0], 0.05, 8);
    k.pair("chassis", X(d2) - 0.1, X(d1) + 0.1, ay + 0.1, ay + 0.2, 0.28, 0.4);
  });
}

/** Adds the rolling clip to a built tractor whose wheels tenHoleWheel drew. */
export function rollWs4900(m: MeshBuilder, r: number): MeshBuilder {
  rollWheels(m, [usSpinName(true, 1, -1), usSpinName(true, 1, 1), usSpinName(false, 1, -1), usSpinName(false, 1, 1), usSpinName(false, 2, -1), usSpinName(false, 2, 1)], 2 * r);
  return m;
}

// ---------------------------------------------------------------------------
// the trailers

/**
 * The flatbed's loads (docs/models/loads.md), in the kit's shapes and steps but
 * drawn lighter, so that the detailed tractor and the largest load keep the budget
 * together: bundles of lumber, spaced pallets of cement bags, logs between stakes.
 * Steel tubes and crates are the kit's own.
 */
function flatbedCargo(k: Kit, x0: number, x1: number, hw: number, floor: number): void {
  const mid = (x0 + x1) / 2;
  const L = { rows: 3, high: 2, h: 0.7, bear: 0.1, gap: 0.15 };
  const len = (x1 - x0 - L.gap * (L.rows - 1)) / L.rows;
  const wid = hw - 0.04;
  k.itemLoad(["lumber"], mid, floor, L.rows * L.high * 2, (item) => k.m.scope("lumber", () => {
    for (let h = 0; h < L.high; h++) for (let r = 0; r < L.rows; r++) for (let i = 0; i < 2; i++) item((h * L.rows + r) * 2 + i, () => {
      const a = x0 + r * (len + L.gap);
      const d = ((r + i + h) % 3) * 0.04;
      const y = floor + h * (L.bear + L.h);
      const z = i === 0 ? -hw : 0.04;
      if (i === 0) bearers(k.m, [a + len * 0.2, a + len * 0.8], -hw + 0.04, hw - 0.04, y + 0.001, y + L.bear);
      lumberBundle(k.m, a + d, a + len - 0.08 + d, z, z + wid, y + L.bear, y + L.bear + L.h, { layers: 3, planks: 4, straps: 2 });
    });
    k.keep("loadLumber", x0, x1, floor, floor + L.high * (L.bear + L.h), -hw, hw);
  }));
  const rows = 8;
  const pitch = (x1 - x0) / rows;
  k.itemLoad(["cement"], mid, floor, rows * 2, (item) => k.m.scope("cement", () => {
    const box = (mat: string, xa: number, xb: number, ya: number, yb: number, za: number, zb: number): void => k.m.box(mat, (xa + xb) / 2, (za + zb) / 2, xb - xa, zb - za, ya, yb);
    for (let r = 0; r < rows; r++) for (let i = 0; i < 2; i++) item(r * 2 + i, () => {
      const [a, b] = [x0 + r * pitch + 0.2, x0 + (r + 1) * pitch - 0.2];
      const [c, d] = i === 0 ? [-hw + 0.02, -0.05] : [0.05, hw - 0.02];
      box("loadPallet", a, b, floor + 0.001, floor + 0.14, c, d);
      // the tiers step in and out a little, so their lines read from afar
      for (let t = 0; t < 4; t++) {
        const e = t % 2 ? 0.045 : 0.01;
        box("loadCement", a + e, b - e, floor + 0.14 + t * 0.18, floor + 0.14 + (t + 1) * 0.18, c + e, d - e);
      }
    });
    k.keep("loadCement", x0, x1, floor, floor + 0.86, -hw, hw);
  }));
  // logs in two bunches of three layers between pairs of stakes
  const [R, up] = [0.2, 0.352];
  const layers = [5, 4, 5];
  k.itemLoad(["wood"], mid, floor, 28, (item) => k.m.scope("logs", () => {
    let n = 0;
    for (const [ba, bb] of [[mid + 0.15, x1], [x0, mid - 0.15]] as const) layers.forEach((across, row) => {
      for (let i = 0; i < across; i++) {
        const nth = n++;
        item(nth, () => {
          if (nth === 0) for (let j = 0; j < 6; j++) {
            const x = x0 + 0.25 + ((x1 - x0 - 0.5) * j) / 5;
            k.pair("loadDark", x - 0.05, x + 0.05, floor + 0.001, floor + 1.15, hw - 0.02, hw + 0.06);
          }
          const [z, y] = [(i - (across - 1) / 2) * 2 * R, floor + R + row * up];
          const bark = ngon(7, R * 0.97, Math.PI / 14, z, y);
          const xa = ba + ((i + row) % 3) * 0.12;
          const xb = bb - ((i * 2 + row) % 3) * 0.1;
          k.m.sweep((i + row) % 2 ? "loadBark" : "loadBarkDark", "x", bark, xa, bark, xb, false);
          for (const [x, e] of [[xa, -1], [xb, 1]] as const) face(k, "loadLogEnd", bark.map((q): Vec3 => [x, q[1], q[0]]), [e, 0, 0]);
        });
      }
    });
    k.keep("loadBark", x0, x1, floor, floor + 1.1, -hw, hw);
  }));
  flatTubes(k, x0, x1, hw, floor);
  flatCrates(k, x0, x1, hw, floor);
}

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
      for (let x = legs - 0.9; x > axF + 0.9; x -= 3) k.blk("steel", x - 0.07, x + 0.07, deckY - 0.17, deckY - 0.005, ...ord(s * 1.02, s * 1.2));
    }
    flatbedCargo(k, front - b.to + 0.1, front - b.from - 0.15, (b.hw ?? 1.25) - 0.04, b.floor);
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
