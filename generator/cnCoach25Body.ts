// The drawing of the China Railway 25T coach (cnCoach25.ts says which cars and liveries it shows): the
// domestic works' body - smooth roof, exposed air-conditioning units, a skirt in the side's own plane -
// with its roof, end walls, underframe and bogies.
//
// Measured with cameras solved over the photographs in assets/cr-25t-coach (RW25T 554021 and 554056
// together, 27 shared points, about 1 px; YZ25T 350662 and 350424 against them), scaled by the body's
// 25.5 m and the bogies' 18 m (d = metres from the +X end, y over the rail, z off the centre line):
//   side: the eaves 3.60; the skirt's foot 0.45 between the bogies, 0.955 over them, 0.70 under the doors;
//     its slants 1.07 - 1.33 beside each door and 6.15 - 6.65 inside each bogie
//   roof: an arch from 3.60 at the side over 3.96 at z 1.37 and 4.235 at 0.88 to the crown, 4.43 (published
//     4.433); cut down to a deck at 3.88 under an air-conditioning unit, rising again by d 2.2 - 2.42
//   unit: d 0.05 - 2.09, its sides upright to 4.31, a low arch over them to 4.56, a tapered hood to 2.42
//   bogie: 2.5 m wheelbase, 0.915 m wheels, a coil over each axle box, the frame dropped between them under
//     an air spring, a long damper along its outside

import type { MeshBuilder } from "./meshBuilder.ts";
import { ngon } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { sideDecal, type SliceBody } from "./sliceBody.ts";
import { roundedOutline } from "./usTransit.ts";
import type { Pt } from "./sliceLoft.ts";

type Along = (d: number) => number;

/** Body length between the end walls, its half width at the foot and how far the side leans in to the eaves. */
export const L = 25.5;
export const HALF = 1.5525;
export const LEAN = 0.985;
/** The skirt's foot between the bogies, over them and under the doors; the eaves and the crown. */
export const SKIRT = 0.45;
export const ARCH = 0.955;
export const SILL = 0.7;
export const EAVES = 3.6;
export const CROWN = 4.433;
/** The foot's slants (d from each end): beside the door and inside the bogie. */
const FOOT: readonly Pt[] = [[0, SILL], [1.07, SILL], [1.33, ARCH], [6.15, ARCH], [6.65, SKIRT], [L / 2, SKIRT]];
/** The roof between the eaves and the crown: [z, y]. */
const ROOF: readonly Pt[] = [[1.5, 3.72], [1.455, 3.84], [1.37, 3.96], [1.24, 4.055], [1.08, 4.15], [0.88, 4.24], [0.65, 4.33], [0.4, 4.4], [0.2, 4.425]];
/** The deck under an air-conditioning unit, and where the full roof falls to it. */
const DECK = 3.88;
const FALL: Pt = [2.2, 2.42];
/** The roof's rounding over an end without a unit: how far the crown lies lower at d. */
const HOOD: readonly Pt[] = [[0, 0.1], [0.05, 0.05], [0.14, 0.018], [0.3, 0]];
/** The body's corners in plan. */
const CORNER = { len: 0.09, in: 0.06 };

const table = (t: readonly Pt[], d: number): number => {
  if (d <= t[0]![0]) return t[0]![1];
  for (let i = 0; i + 1 < t.length; i++) {
    const [p, q] = [t[i]!, t[i + 1]!];
    if (d <= q[0]) return p[1] + ((q[1] - p[1]) * (d - p[0])) / (q[0] - p[0]);
  }
  return t[t.length - 1]![1];
};

/** The foot of the side at d. */
export const footAt = (d: number): number => table(FOOT, Math.min(d, L - d));

/** The body: the kit's lofted shell with this coach's foot, roof and corners; `ac` the ends with a unit (+1 the +X end). */
export function reshape25(b: SliceBody, ac: readonly number[]): SliceBody {
  const near = (d: number): { e: number; k: number } => (d <= L / 2 ? { e: 1, k: d } : { e: -1, k: L - d });
  /** How much of the arch over the deck stands at d (1 the full roof). */
  const full: Along = (d) => {
    const { e, k } = near(d);
    if (!ac.includes(e)) return 1;
    return Math.min(1, Math.max(0, (k - FALL[0]) / (FALL[1] - FALL[0])));
  };
  const roofY = (d: number, y: number): number => {
    const { e, k } = near(d);
    const drop = ac.includes(e) ? 0 : table(HOOD, k);
    const high = EAVES + (y - EAVES) * (1 - drop / (CROWN - EAVES));
    const low = Math.min(high, DECK);
    return low + (high - low) * full(d);
  };
  const w: Along = (d) => {
    const t = Math.min(1, near(d).k / CORNER.len);
    return HALF - CORNER.in * (1 - Math.sqrt(Math.max(0, 1 - (1 - t) * (1 - t))));
  };
  const own: number[] = [0, 0.02, 0.05, CORNER.len, 0.14, 0.3, 1.03, 1.07, 1.33, FALL[0], FALL[1], 6.15, 6.65];
  const mid = Array.from({ length: 6 }, (_, i) => 6.65 + ((L - 13.3) * (i + 1)) / 7);
  const stations = [...own, 3.75, 4.95, ...mid, ...own.map((d) => L - d), L - 3.75, L - 4.95].map((d) => Math.round(d * 1000) / 1000).sort((p, q) => p - q);
  return {
    ...b, w, stations: [...new Set(stations)],
    B: footAt, wl: (d) => w(d) - 0.012, A: (d) => footAt(d) + 0.006, wa: (d) => w(d) - 0.004, Y: (d) => footAt(d) + 0.012,
    S: () => EAVES, C: (d) => roofY(d, CROWN),
    arcProfile: (d) => ROOF.map(([z, y]): Pt => [(z * w(d)) / HALF, roofY(d, y)]),
  };
}

/** A flat polygon as a fan facing n. */
function fan(m: MeshBuilder, mat: string, pts: readonly Vec3[], n: Vec3): void {
  const out: Vec3[] = [];
  for (let k = 1; k + 1 < pts.length; k++) out.push(pts[0]!, pts[k]!, pts[k + 1]!);
  m.facets(mat, out, n);
}

/** A block between two d stations. */
const slabX = (m: MeshBuilder, mat: string, X: Along, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void =>
  block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, Math.min(z0, z1), Math.max(z0, z1));

/** A flat convex patch on side s, its corners in (d, y). */
export function patch(m: MeshBuilder, b: SliceBody, X: Along, s: number, mat: string, pts: readonly Pt[], proud: number): void {
  const tris: Pt[] = [];
  for (let k = 1; k + 1 < pts.length; k++) tris.push(pts[0]!, pts[k]!, pts[k + 1]!);
  sideDecal(m, b, X, s, mat, tris, proud);
}
export const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];

/** A panel with its corners rounded by r at the ends it closes (`from`, `to`). */
export function bandPanel(d0: number, d1: number, y0: number, y1: number, r: number, from: boolean, to: boolean): Pt[] {
  const all = roundedOutline(d0, d1, y0, y1, r);
  // the outline runs from the (d1, y0) corner over (d1, y1) and (d0, y1) to (d0, y0), three points each
  return [...(to ? all.slice(0, 6) : [[d1, y0] as Pt, [d1, y1] as Pt]), ...(from ? all.slice(6, 12) : [[d0, y1] as Pt, [d0, y0] as Pt])];
}

// --- the roof -------------------------------------------------------------------------------------

/** The unit's section, half of it: [z, y] from its foot over its arch. */
const UNIT: readonly Pt[] = [[1.3, 3.97], [1.3, 4.31], [1.18, 4.37], [0.95, 4.44], [0.65, 4.505], [0.33, 4.545], [0, 4.56]];
const UNIT_D: Pt = [0.05, 2.09];
const both = (half: readonly Pt[]): Pt[] => [...half, ...half.slice(0, -1).reverse().map(([z, y]): Pt => [-z, y])];

/** An exposed air-conditioning unit over the end e: the casing with its grilles, the domed end plate, the hood down to the roof. */
export function airUnit(m: MeshBuilder, X0: Along, e: number): void {
  const X: Along = (d) => X0(e > 0 ? d : L - d);
  const [d0, d1] = UNIT_D;
  const ring = both(UNIT);
  m.scope("casing", () => m.sweep("acGrey", "x", ring, X(d0 + 0.03), ring, X(d1)));
  m.scope("end plate", () => {
    const lip = both(UNIT.map(([z, y]): Pt => [z * 1.012, y > 4 ? y + 0.012 : y - 0.006]));
    m.sweep("acEnd", "x", lip, X(d0), lip, X(d0 + 0.035));
    fan(m, "louvre", ([[-0.35, 4.05], [0.35, 4.05], [0.35, 4.2], [-0.35, 4.2]] as Pt[]).map(([z, y]): Vec3 => [X(d0) + e * 0.004, y, z]), [e, 0, 0]);
  });
  // the frame the unit stands on, and the hood that closes the roof's cut behind it
  m.scope("frame", () => slabX(m, "acFrame", X, 0.1, 2.25, DECK - 0.03, 3.975, -1.2, 1.2));
  m.scope("hood", () => {
    const back = both(UNIT.map(([z, y]): Pt => [z * 0.985, 3.97 + (y - 3.97) * 0.97]));
    const low = both([[1.16, 3.95], [1.14, 4.09], [1.0, 4.17], [0.8, 4.255], [0.55, 4.345], [0.28, 4.4], [0, 4.415]]);
    m.sweep("acHood", "x", back, X(d1), low, X(2.42));
  });
  const at = (d: number, i: number, t: number, s: number, proud: number): Vec3 => {
    const [p, q] = [UNIT[i]!, UNIT[i + 1]!];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const [nz, ny] = [(q[1] - p[1]) / len, (p[0] - q[0]) / len];
    return [X(d), p[1] + (q[1] - p[1]) * t + ny * proud, s * (p[0] + (q[0] - p[0]) * t + nz * proud)];
  };
  const plate = (mat: string, a: number, c: number, i: number, t0: number, t1: number, s: number, proud: number): void => {
    const [p, q] = [UNIT[i]!, UNIT[i + 1]!];
    fan(m, mat, [at(a, i, t0, s, proud), at(c, i, t0, s, proud), at(c, i, t1, s, proud), at(a, i, t1, s, proud)], [0, p[0] - q[0], s * (q[1] - p[1])]);
  };
  m.scope("grilles", () => {
    for (const s of [1, -1]) {
      // the louvre along each side, and the maker's plate behind it
      plate("louvre", 0.12, 1.05, 0, 0.5, 0.84, s, 0.005);
      for (let k = 0; k < 3; k++) plate("acGrey", 0.12, 1.05, 0, 0.56 + k * 0.1, 0.59 + k * 0.1, s, 0.009);
      plate("acPlate", 1.35, 1.75, 0, 0.3, 0.66, s, 0.005);
      // the fans' openings on the arch, three beside each other, and the narrow row over them
      for (let k = 0; k < 3; k++) {
        const a = 0.13 + k * 0.32;
        plate("louvre", a, a + 0.28, 2, 0.06, 1, s, 0.006);
        plate("louvre", a, a + 0.28, 3, 0, 0.3, s, 0.006);
        for (const t of [0.35, 0.7]) plate("acGrey", a, a + 0.28, 2, t, t + 0.07, s, 0.01);
        plate("louvre", a + 0.03, a + 0.25, 4, 0.35, 0.85, s, 0.006);
      }
      // the seams round the smooth lid
      plate("acFrame", 1.1, 1.115, 1, 0.1, 1, s, 0.005);
      for (const i of [2, 3, 4]) plate("acFrame", 1.1, 1.115, i, 0, 1, s, 0.005);
      plate("acFrame", 0.1, 2.06, 0, 0.955, 0.985, s, 0.005);
    }
  });
}

/** The roof's height at z on the full arch. */
const archY = (z: number): number => table([[0, CROWN], ...[...ROOF].reverse(), [HALF * LEAN, EAVES]], Math.abs(z));

/** The roof's small fittings (d from the end e): the pots and pipes by a unit, the bolted hatch over an end without one, the weld seams. */
export function roofFittings(m: MeshBuilder, X: Along, ac: readonly number[], seams: boolean, potAt: number): void {
  const pot = (d: number, z: number, r: number, h: number) => {
    const y = archY(z);
    m.prism("roofPot", ngon(8, r * 0.7, 0, X(d), z), y - 0.05, y + h * 0.5);
    const lid = ngon(8, r, 0, X(d), z);
    m.prism("roofPot", lid, y + h * 0.5, y + h);
    // the lid's underside, seen from beside the track
    fan(m, "roofPot", lid.map(([px, pz]): Vec3 => [px, y + h * 0.5, pz]), [0, -1, 0]);
  };
  m.scope("vents", () => {
    for (const e of [1, -1]) {
      const at: Along = (d) => (e > 0 ? d : L - d);
      if (ac.includes(e)) {
        pot(at(potAt), 0.95, 0.11, 0.13);
        if (seams) pot(at(potAt + 0.7), 0.6, 0.05, 0.2);
      } else {
        pot(at(1.85), 0.95, 0.12, 0.13);
        // the larger air outlet on its stalk, over the corridor
        const y = archY(0.8);
        m.prism("roofPot", ngon(8, 0.11, 0, X(at(2.55)), -0.8), y - 0.08, y + 0.1);
        slabX(m, "roofPot", X, at(2.3), at(2.8), y + 0.1, y + 0.2, -0.98, -0.62);
      }
    }
  });
  for (const e of [1, -1]) {
    if (ac.includes(e)) continue;
    const at: Along = (d) => (e > 0 ? d : L - d);
    m.scope("roof hatch", () => {
      // the hatch over the end without a unit: its joint and the clamps along its edges
      const zs = [-0.88, -0.65, -0.4, 0, 0.4, 0.65, 0.88];
      for (const d of [0.42, 2.2])
        for (let i = 0; i + 1 < zs.length; i++) {
          const [za, zb] = [zs[i]!, zs[i + 1]!];
          const [xa, xb] = [X(at(d)), X(at(d + 0.02))];
          fan(m, "roofPot", [[xa, archY(za) + 0.006, za], [xb, archY(za) + 0.006, za], [xb, archY(zb) + 0.006, zb], [xa, archY(zb) + 0.006, zb]], [0, 1, 0]);
          slabX(m, "roofPot", X, at(d - 0.03), at(d + 0.05), archY((za + zb) / 2) - 0.05, archY((za + zb) / 2) + 0.035, (za + zb) / 2 - 0.03, (za + zb) / 2 + 0.03);
        }
      for (const s of [1, -1])
        for (let k = 0; k < 7; k++) slabX(m, "roofPot", X, at(0.55 + k * 0.25), at(0.61 + k * 0.25), archY(0.88) - 0.06, archY(0.88) + 0.035, s * 0.85, s * 0.91);
    });
  }
  if (seams)
    m.scope("weld seams", () => {
      const z: Pt[] = [...ROOF.filter(([, y]) => y > 3.9), [0, CROWN]];
      for (let d = 4.2; d < L - 2.6; d += 1.75)
        for (const s of [1, -1])
          for (let i = 0; i + 1 < z.length; i++) {
            const [p, q] = [z[i]!, z[i + 1]!];
            fan(m, "roofSeam", [[X(d), p[1] + 0.005, s * p[0]], [X(d + 0.022), p[1] + 0.005, s * p[0]], [X(d + 0.022), q[1] + 0.005, s * q[0]], [X(d), q[1] + 0.005, s * q[0]]], [0, 1, s * 0.5]);
          }
    });
}

// --- the ends -------------------------------------------------------------------------------------

/** One end wall: the folded gangway round the end door with its tall window, the cable box, the sockets with their looped cable, the rungs. */
export function endWall(m: MeshBuilder, X0: Along, e: number, reach: number, mark: string): void {
  const wall = X0(e > 0 ? 0 : L);
  const x = (out: number): number => wall + e * out;
  const box = (mat: string, a: number, c: number, y0: number, y1: number, z0: number, z1: number) => block(m, mat, Math.min(x(a), x(c)), Math.max(x(a), x(c)), y0, y1, Math.min(z0, z1), Math.max(z0, z1));
  const [y0, y1] = [0.98, 3.72];
  m.scope("gangway", () => {
    // four folds: a wide lip and a narrow waist, one behind the other
    const n = 4, step = (reach - 0.03) / n;
    for (let k = 0; k < n; k++)
      for (const [a, c, w, mat] of [[k * step, (k + 0.45) * step, 0.62, "gangwayDark"], [(k + 0.45) * step, (k + 1) * step, 0.74, "bellows"]] as const) {
        const top = y1 - (0.74 - w);
        for (const s of [1, -1]) box(mat, a, c, y0, top, s * 0.5, s * w);
        box(mat, a, c, y1 - 0.26, top, -0.5, 0.5);
      }
    // the frame's face and the foot plate
    for (const s of [1, -1]) box("steelDark", reach - 0.03, reach, y0 + 0.02, y1 - 0.02, s * 0.5, s * 0.64);
    box("steelDark", reach - 0.03, reach, y1 - 0.16, y1 - 0.02, -0.5, 0.5);
    box("steelDark", 0, reach - 0.06, y0 - 0.05, y0 - 0.008, -0.62, 0.62);
  });
  m.scope("end door", () => {
    const face = (mat: string, pts: readonly Pt[], out: number) => fan(m, mat, pts.map(([z, y]): Vec3 => [x(out), y, z]), [e, 0, 0]);
    face("endDoor", [[-0.5, y0], [0.5, y0], [0.5, y1 - 0.26], [-0.5, y1 - 0.26]], 0.004);
    m.scope("window", () => {
      m.scope("frame", () => face("frameSilver", roundedOutline(-0.23, 0.23, 2.04, 3.02, 0.08), 0.008));
      m.scope("glass", () => face("glass", roundedOutline(-0.195, 0.195, 2.075, 2.985, 0.055), 0.012));
    });
    box("steelDark", 0.004, 0.05, 1.86, 1.89, 0.28, 0.42);
  });
  m.scope("cable box", () => {
    box("endBox", 0, 0.13, 3.08, 3.62, e * 1.0, e * 1.36);
    box("steelDark", 0.02, 0.1, 3.0, 3.08, e * 1.04, e * 1.32);
  });
  m.scope("rungs", () => {
    for (const y of [1.32, 1.95, 2.35, 2.72]) {
      m.rod("steelDark", [x(0.07), y, e * 1.06], [x(0.07), y, e * 1.36], 0.012, 5);
      for (const z of [1.07, 1.35]) m.rod("steelDark", [x(-0.01), y + 0.05, e * z], [x(0.07), y, e * z], 0.012, 5);
    }
  });
  m.scope("cables", () => {
    for (const s of [1, -1]) {
      for (const z of [0.88, 1.2]) {
        m.sweep("steelDark", "x", ngon(8, 0.075, Math.PI / 8, s * z, 1.78), x(0), ngon(8, 0.06, Math.PI / 8, s * z, 1.76), x(0.14));
      }
      const loop = Array.from({ length: 7 }, (_, k): Vec3 => { const t = k / 6; return [x(0.14 + 0.1 * Math.sin(Math.PI * t)), 1.76 - 0.62 * Math.sin(Math.PI * t), s * (0.88 + 0.32 * t)]; });
      for (let k = 0; k + 1 < loop.length; k++) m.rod("rubber", loop[k]!, loop[k + 1]!, 0.028, 5, k === 0 || k === 5);
    }
    for (const z of [-0.42, 0.42]) {
      m.rod("rubber", [x(0.05), 0.86, z], [x(0.2), 0.55, z * 1.05], 0.026, 5);
      m.rod("rubber", [x(0.2), 0.55, z * 1.05], [x(0.36), 0.5, z], 0.026, 5);
    }
  });
  m.scope("headstock", () => {
    for (const s of [1, -1]) {
      box("steelDark", -0.02, 0.1, 0.36, 0.7, s * 1.2, s * 1.44);
      box("steelDark", -0.02, 0.2, 0.34, 0.4, s * 1.14, s * 1.46);
    }
    box("under", -0.35, 0.06, 0.66, 1.0, -0.46, 0.46);
  });
  // the car's data on the wall beside the gangway, as lines of paint
  m.scope("data", () => {
    const line = (a: number, c: number, yy: number, h: number) => fan(m, mark, [[x(0.004), yy, -e * a], [x(0.004), yy, -e * c], [x(0.004), yy + h, -e * c], [x(0.004), yy + h, -e * a]], [e, 0, 0]);
    for (let k = 0; k < 5; k++) { line(0.94, 1.06, 2.2 + k * 0.08, 0.045); line(1.1, 1.24, 2.2 + k * 0.08, 0.045); }
  });
}

// --- under the body ---------------------------------------------------------------------------------

/** What hangs under the body: the steps below the doors, the boxes beside the bogies, the tanks showing under the skirt. */
export function underframe(m: MeshBuilder, X: Along, tanks: ReadonlyArray<Pt>): void {
  for (const e of [1, -1])
    m.scope(e > 0 ? "front steps" : "rear steps", () => {
      const at: Along = (d) => (e > 0 ? d : L - d);
      for (const s of [1, -1]) {
        const deck = (mat: string, a: number, c: number, y0: number, y1: number, z0: number, z1: number) => slabX(m, mat, X, at(a), at(c), y0, y1, s * z0, s * z1);
        // the folded step: a tray on two hangers, its riser a dark grating
        deck("steelDark", 0.14, 1.02, 0.4, 0.44, 1.12, 1.47);
        deck("under", 0.17, 0.99, 0.44, 0.69, 1.14, 1.17);
        for (const d of [0.12, 1.0]) deck("steelDark", d, d + 0.04, 0.4, 0.71, 1.14, 1.42);
        deck("steelDark", 0.14, 1.02, 0.6, 0.63, 1.2, 1.45);
      }
    });
  for (const e of [1, -1])
    m.scope(e > 0 ? "front boxes" : "rear boxes", () => {
      const at: Along = (d) => (e > 0 ? d : L - d);
      for (const s of [1, -1]) {
        const deck = (mat: string, a: number, c: number, y0: number, y1: number, z0: number, z1: number) => slabX(m, mat, X, at(a), at(c), y0, y1, s * z0, s * z1);
        // the brake gear's rusty box between the step and the bogie
        deck("rustBox", 1.42, 1.96, 0.36, 0.8, 0.95, 1.36);
        deck("steelDark", 1.5, 1.88, 0.8, 0.96, 1.0, 1.3);
        m.sweep("steelDark", "z", ngon(8, 0.1, Math.PI / 8, X(at(1.72)), 0.6), Math.min(s * 1.36, s * 1.46), ngon(8, 0.1, Math.PI / 8, X(at(1.72)), 0.6), Math.max(s * 1.36, s * 1.46));
      }
    });
  m.scope("tanks", () => {
    for (const [a, c] of tanks) slabX(m, "under", X, a, c, 0.3, SKIRT + 0.004, -1.05, 1.05);
  });
}

/** The box between a bogie and the skirt (the hard-seat car's). */
export function innerBox(m: MeshBuilder, X: Along, d: number, s: number): void {
  m.scope("control box", () => {
    slabX(m, "boxGrey", X, d, d + 0.42, 0.38, 0.96, s * 1.1, s * 1.44);
    slabX(m, "steelDark", X, d + 0.12, d + 0.3, 0.55, 0.62, s * 1.44, s * 1.45);
  });
}

// --- the bogie --------------------------------------------------------------------------------------

export const WHEEL = 0.4575;
export const WHEELBASE = 2.5;

/** A bogie at x = xc: coil springs over the axle boxes on arms, the frame dropped between them, the air spring on it, the long damper outside. */
export function bogie25(m: MeshBuilder, xc: number): void {
  const N = 20, ay = WHEEL * Math.cos(Math.PI / N), h = WHEELBASE / 2;
  const across = (mat: string, ring: Pt[], s: number, z0: number, z1: number, end = ring) => { const [a, c] = side(s, z0, z1); m.sweep(mat, "z", s > 0 ? ring : end, a, s > 0 ? end : ring, c); };
  for (const q of [-1, 1])
    m.scope("wheelset", () => {
      const x = xc + q * h;
      const axle = ngon(8, 0.085, 0, x, ay);
      m.sweep("steel", "z", axle, -0.9, axle, 0.9);
      for (const s of [-1, 1]) {
        across("wheelRim", ngon(N, WHEEL, Math.PI / N, x, ay), s, 0.665, 0.8);
        across("wheelDisc", ngon(16, WHEEL * 0.84, 0, x, ay), s, 0.8, 0.815);
        across("wheelDisc", ngon(12, 0.17, 0, x, ay), s, 0.815, 0.88);
        // the brake discs on the axle
        across("wheelRim", ngon(12, 0.32, 0, x, ay), s, 0.26, 0.36);
        m.scope("axle box", () => {
          across("bogie", ngon(10, 0.19, 0, x, ay), s, 0.9, 1.14);
          across("boxGrey", ngon(8, 0.115, Math.PI / 8, x, ay), s, 1.14, 1.165);
        });
      }
    });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      // the side beam: over the boxes, down to the low middle; cut in five convex pieces
      const pieces: Pt[][] = [
        [[h + 0.42, 0.84], [h + 0.42, 0.92], [0.72, 0.92], [0.78, 0.8]],
        [[0.78, 0.8], [0.72, 0.92], [0.42, 0.78], [0.5, 0.5]],
      ];
      for (const p of pieces) for (const q of [-1, 1]) {
        const ring = p.map(([u, y]): Pt => [xc + q * u, y]);
        across("bogie", ring, s, 0.92, 1.1);
      }
      across("bogie", [[xc - 0.5, 0.5], [xc + 0.5, 0.5], [xc + 0.42, 0.78], [xc - 0.42, 0.78]], s, 0.92, 1.1);
      // the round ends of the low middle
      for (const q of [-1, 1]) across("boxGrey", ngon(10, 0.105, 0, xc + q * 0.42, 0.64), s, 1.1, 1.135);
      // the arms from the axle boxes to the frame
      for (const q of [-1, 1]) {
        const x = xc + q * h;
        across("bogie", [[x - q * 0.1, 0.36], [x - q * 0.1, 0.6], [xc + q * 0.64, 0.56], [xc + q * 0.64, 0.38]], s, 0.96, 1.09);
        across("steelDark", ngon(8, 0.1, Math.PI / 8, xc + q * 0.66, 0.46), s, 0.94, 1.12);
      }
    }
    for (const q of [-1, 1]) block(m, "bogie", xc + q * 0.32 - 0.1, xc + q * 0.32 + 0.1, 0.56, 0.76, -0.92, 0.92);
    for (const q of [-1, 1]) block(m, "bogie", xc + q * (h + 0.37) - 0.05, xc + q * (h + 0.37) + 0.05, 0.85, 0.91, -0.92, 0.92);
  });
  m.scope("springs", () => {
    for (const s of [-1, 1]) {
      for (const q of [-1, 1]) {
        const x = xc + q * h, z = s * 1.02;
        const seat = ngon(8, 0.17, Math.PI / 8, x, z);
        m.prism("steelDark", seat, 0.625, 0.65);
        fan(m, "steelDark", seat.map(([px, pz]): Vec3 => [px, 0.625, pz]), [0, -1, 0]);
        for (let t = 0; t < 3; t++) {
          const y = 0.65 + t * 0.09;
          m.loft("spring", ngon(8, 0.105, Math.PI / 8, x, z), y, ngon(8, 0.15, Math.PI / 8, x, z), y + 0.045, false);
          m.loft("spring", ngon(8, 0.15, Math.PI / 8, x, z), y + 0.045, ngon(8, 0.105, Math.PI / 8, x, z), y + 0.09, false);
        }
        // the upright damper on the box's outer side
        m.rod("boxGrey", [x + q * 0.3, 0.42, s * 1.17], [x + q * 0.3, 0.72, s * 1.17], 0.045, 7);
        m.rod("steel", [x + q * 0.3, 0.72, s * 1.17], [x + q * 0.3, 0.9, s * 1.17], 0.025, 5);
        block(m, "bogie", Math.min(x + q * 0.12, x + q * 0.35), Math.max(x + q * 0.12, x + q * 0.35), 0.37, 0.43, ...side(s, 1.08, 1.22));
      }
      // the air spring between the low middle and the body
      m.loft("rubber", ngon(14, 0.24, 0, xc, s * 1.04), 0.785, ngon(14, 0.33, 0, xc, s * 1.04), 0.85, false);
      m.loft("rubber", ngon(14, 0.33, 0, xc, s * 1.04), 0.85, ngon(14, 0.27, 0, xc, s * 1.04), 0.95, false);
    }
  });
  m.scope("dampers", () => {
    for (const s of [-1, 1]) {
      // from the frame's bracket to the one hanging off the body (turned end for end on the other side)
      const at = (u: number): number => xc + s * u;
      const z = 1.27;
      m.rod("boxGrey", [at(-0.02), 0.47, s * z], [at(0.5), 0.48, s * z], 0.075, 8);
      m.rod("steelDark", [at(0.5), 0.48, s * z], [at(0.8), 0.485, s * z], 0.058, 8);
      block(m, "bogie", Math.min(at(-0.2), at(-0.06)), Math.max(at(-0.2), at(-0.06)), 0.4, 0.74, ...side(s, 1.1, 1.33));
      const hang: Pt[] = [[at(0.66), 0.953], [at(1.0), 0.953], [at(0.9), 0.42], [at(0.77), 0.42]];
      m.sweep("bogie", "z", hang, ...swept(s, 1.2, hang, 1.24));
    }
  });
}

/** The last arguments of a sweep across from z0 to z1 on side s. */
function swept(s: number, z0: number, ring: Pt[], z1: number): [number, Pt[], number] {
  const [a, c] = side(s, z0, z1);
  return [a, ring, c];
}
