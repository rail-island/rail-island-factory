// The GG1's running gear (usGg1.ts; docs/models/us-carbodies.md): two articulated halves, each a cast frame
// over three driven axles with the four-wheel guiding truck before it, and at either end the deck with its
// steps, sockets and curved cast pilot.
//
// Traced from the square-on photograph of 4800 (assets/prr-gg1), scaled by the published wheelbases, and
// checked on 4935 and 4927: the production engines have the same castings. a is metres from the middle
// outward, along one half; `e` turns it to its end.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { gg1Boss } from "./usGg1Body.ts";
import { block, side } from "./vehicleParts.ts";

/** The driven axles and the guiding truck's, from the middle; their wheels' radii (57 and 36 in). */
export const GG1_DRIVERS: readonly number[] = [1.48, 3.56, 5.64];
export const GG1_GUIDES: readonly number[] = [8.05, 10.52];
const DRIVER_R = 0.724, GUIDE_R = 0.457;

/** The driving frame's lower edge from the middle outward: up between the wheels, down to a pedestal at every axle. */
const MAIN_FOOT: readonly Pt[] = [
  [0.21, 0.7], [0.82, 0.68], [1.02, 0.6], [1.1, 0.42], [1.82, 0.42], [2.14, 0.63], [2.36, 0.74], [2.72, 0.75], [2.98, 0.62], [3.16, 0.42],
  [3.96, 0.42], [4.08, 0.59], [4.38, 0.77], [4.74, 0.78], [5.06, 0.7], [5.24, 0.42], [5.93, 0.42], [6.16, 0.74], [6.6, 0.82], [7.08, 0.84], [7.26, 0.96], [7.42, 1.13],
];
const MAIN_TOP = 1.2;
/** The round holes through it. */
const MAIN_HOLES: ReadonlyArray<readonly [number, number]> = [[0.56, 0.05], [0.94, 0.075], [2.03, 0.075], [2.36, 0.05], [2.64, 0.075], [4.1, 0.075], [4.45, 0.05], [4.72, 0.05], [5.08, 0.075], [6.2, 0.075], [6.55, 0.06]];
/** The arched rib over a driver's axle box, from the axle: [along, height]. */
const BROW: readonly Pt[] = [[-0.52, 0.8], [-0.4, 0.96], [-0.26, 1.055], [0.26, 1.055], [0.4, 0.96], [0.52, 0.8]];

/** The guiding truck's frame from its middle: the arch over each box, the deep beam between; top and foot at the same stations. */
const GUIDE: ReadonlyArray<readonly [number, number, number]> = [
  [0, 0.77, 0.46], [0.5, 0.775, 0.46], [0.66, 0.8, 0.45], [0.8, 0.9, 0.3], [0.9, 0.93, 0.17], [0.985, 0.935, 0.6], [1.06, 0.935, 0.7], [1.41, 0.935, 0.7], [1.485, 0.93, 0.6], [1.56, 0.92, 0.17], [1.72, 0.87, 0.3], [1.78, 0.62, 0.45],
];

/** A round dark hole on an outside face at half width z. */
function hole(m: MeshBuilder, mat: string, s: number, a: number, y: number, r: number, z: number, n = 8): void {
  const q = ngon(n, r, Math.PI / n, a, y), tris: Vec3[] = [];
  for (let i = 1; i + 1 < n; i++) for (const k of [0, i, i + 1]) tris.push([q[k]![0], q[k]![1], s * z]);
  m.facets(mat, tris, [0, 0, s]);
}
/** A boss on an outside face: a convex outline from half width z0 out to z1. */
function boss(m: MeshBuilder, mat: string, s: number, q: readonly Pt[], z0: number, z1: number): void {
  gg1Boss(m, mat, q.map((p): Vec3 => [p[0], p[1], s * z1]), [0, 0, s], z1 - z0);
}
const rect = (x0: number, x1: number, y0: number, y1: number): Pt[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
/** A cast frame between two lines over the same stations: its outer face from z0 out to z1, the lower edge, and the upper one where `lid`. */
function cast(m: MeshBuilder, mat: string, s: number, top: readonly Pt[], foot: readonly Pt[], z0: number, z1: number, lid: boolean): void {
  const face: Vec3[] = [], under: Vec3[] = [], over: Vec3[] = [];
  const strip = (out: Vec3[], a: Pt, b: Pt, c: Pt, d: Pt, za: number, zc: number) => out.push([a[0], a[1], s * za], [b[0], b[1], s * za], [c[0], c[1], s * zc], [a[0], a[1], s * za], [c[0], c[1], s * zc], [d[0], d[1], s * zc]);
  for (let i = 0; i + 1 < top.length; i++) {
    const a = foot[i]!, b = foot[i + 1]!, c = top[i + 1]!, d = top[i]!;
    strip(face, a, b, c, d, z1, z1);
    strip(under, a, b, b, a, z1, z0);
    if (lid) strip(over, d, c, c, d, z1, z0);
  }
  m.facets(mat, face, [0, 0, s]);
  for (let i = 0; i < under.length; i += 6) m.facets(mat, under.slice(i, i + 6), out(foot[i / 6]!, foot[i / 6 + 1]!, -1));
  for (let i = 0; i < over.length; i += 6) m.facets(mat, over.slice(i, i + 6), out(top[i / 6]!, top[i / 6 + 1]!, 1));
}
/** The normal of an edge, up (1) or down (-1); a plumb one is told by nothing here and faces along the line. */
function out(a: Pt, b: Pt, up: number): Vec3 {
  const dx = b[0] - a[0], dy = b[1] - a[1], g = dx >= 0 ? up : -up;
  return [-dy * g, dx * g, 0];
}

/** An upright coil spring: its turns round a dark core. */
function coil(m: MeshBuilder, x: number, z: number, y0: number, y1: number, r: number, turns: number): void {
  m.prism("gg1Shade", ngon(5, r * 0.7, 0, x, z), y0, y1, false);
  const p = (y1 - y0) / turns;
  for (let i = 0; i < turns; i++) m.prism("gg1Spring", ngon(6, r, 0, x, z), y0 + p * (i + 0.2), y0 + p * (i + 0.75), false);
}

/** A wheelset: axle first, then the tyres with a dark dish, spokes and a hub on the outer face. */
function wheels(m: MeshBuilder, x: number, r: number, n: number, spokes: number): void {
  // a flat of the polygon lies on the rail
  const y = r * Math.cos(Math.PI / n);
  m.scope("wheelset", () => {
    const axle = ngon(6, 0.1, 0, x, y);
    m.sweep("steel", "z", axle, -1.0, axle, 1.0);
    for (const s of [-1, 1]) {
      boss(m, "gg1Tyre", s, ngon(n, r, 0, x, y), 0.69, 0.83);
      hole(m, "gg1Shade", s, x, y, r * 0.84, 0.834, n > 16 ? 12 : 10);
      hole(m, "gg1FrameLight", s, x, y, r * 0.3, 0.85, 6);
      const tris: Vec3[] = [];
      for (let k = 0; k < spokes; k++) {
        const t = (2 * Math.PI * k) / spokes, c = Math.cos(t), q = Math.sin(t), w0 = r * 0.09, w1 = r * 0.06;
        const at = (d: number, w: number): Vec3 => [x + c * d - q * w, y + q * d + c * w, s * 0.842];
        const a = at(r * 0.28, w0), b = at(r * 0.85, w1), g = at(r * 0.85, -w1), h = at(r * 0.28, -w0);
        tris.push(a, b, g, a, g, h);
      }
      if (spokes > 0) m.facets("gg1Frame", tris, [0, 0, s]);
    }
  });
}

/** The driving frame of the half on end e: a bogie of its own, for the two halves turn under the body. */
function driving(m: MeshBuilder, e: number): void {
  const E = (p: Pt): Pt => [e * p[0], p[1]];
  m.bogie(() => {
    for (const a of GG1_DRIVERS) wheels(m, e * a, DRIVER_R, 18, 8);
    m.scope("side frames", () => {
      for (const s of [-1, 1]) {
        cast(m, "gg1Frame", s, MAIN_FOOT.map((p): Pt => E([p[0], MAIN_TOP])), MAIN_FOOT.map(E), 1.03, 1.17, false);
        for (const [a, r] of MAIN_HOLES) hole(m, "gg1Shade", s, e * a, 0.995, r, 1.174, 6);
        for (const a of GG1_DRIVERS) cast(m, "gg1FrameLight", s, BROW.map((p) => E([a + p[0], p[1]])), BROW.map((p) => E([a + p[0] * 0.9, p[1] - 0.055])), 1.17, 1.215, true);
      }
    });
    m.scope("axle boxes", () => {
      for (const s of [-1, 1]) for (const a of GG1_DRIVERS) {
        boss(m, "gg1Shade", s, rect(e * a - 0.29, e * a + 0.29, 0.46, 0.94), 1.17, 1.18);
        for (const o of [-0.25, 0.25]) m.facets("gg1FrameLight", [[e * a + o - 0.045, 0.44, s * 1.2], [e * a + o + 0.045, 0.44, s * 1.2], [e * a + o + 0.045, 0.95, s * 1.2], [e * a + o - 0.045, 0.44, s * 1.2], [e * a + o + 0.045, 0.95, s * 1.2], [e * a + o - 0.045, 0.95, s * 1.2]], [0, 0, s]);
        boss(m, "gg1Frame", s, [[e * a - 0.17, 0.55], [e * a - 0.11, 0.49], [e * a + 0.11, 0.49], [e * a + 0.17, 0.55], [e * a + 0.17, 0.9], [e * a + 0.11, 0.96], [e * a - 0.11, 0.96], [e * a - 0.17, 0.9]], 1.17, 1.28);
        boss(m, "gg1FrameLight", s, ngon(8, 0.115, 0, e * a, 0.724), 1.28, 1.32);
        // the strap across the pedestal's foot
        m.facets("gg1FrameLight", [[e * a - 0.38, 0.38, s * 1.2], [e * a + 0.38, 0.38, s * 1.2], [e * a + 0.38, 0.43, s * 1.2], [e * a - 0.38, 0.38, s * 1.2], [e * a + 0.38, 0.43, s * 1.2], [e * a - 0.38, 0.43, s * 1.2]], [0, 0, s]);
      }
    });
    m.scope("rigging", () => {
      // the brake hangers between the wheels, the cross members that close the frame
      for (const s of [-1, 1]) for (const a of [2.52, 4.6]) {
        boss(m, "gg1Shade", s, rect(e * a - 0.12, e * a + 0.12, 0.3, 0.8), 0.72, 1.0);
      }
      const [f0, f1] = e > 0 ? [0.3, 6.95] : [-6.95, -0.3];
      block(m, "gg1Shade", f0, f1, 0.98, 1.19, -1.03, 1.03);
      // the motors and gear cases between the wheels: nothing is seen through
      block(m, "gg1Shade", f0, f1, 0.26, 0.98, -0.64, 0.64);
      // the drawbar end toward the middle, where the two halves are hinged
      block(m, "gg1Frame", e > 0 ? 0.03 : -0.4, e > 0 ? 0.4 : -0.03, 0.5, 1.0, -0.5, 0.5);
    });
  });
}

function guiding(m: MeshBuilder, e: number): void {
  const c = (GG1_GUIDES[0]! + GG1_GUIDES[1]!) / 2, x = e * c;
  m.bogie(() => {
    for (const a of GG1_GUIDES) wheels(m, e * a, GUIDE_R, 14, 0);
    m.scope("side frames", () => {
      for (const s of [-1, 1]) {
        for (const d of [-1, 1]) {
          cast(m, "gg1Frame", s, GUIDE.map(([a, t]): Pt => [x + d * a, t]), GUIDE.map(([a, , b]): Pt => [x + d * a, b]), 1.0, 1.14, true);
          // the raised flange round the arch
          const rib: readonly Pt[] = [[0.74, 0.36], [0.8, 0.74], [0.93, 0.83], [1.54, 0.83], [1.65, 0.74], [1.7, 0.4]];
          cast(m, "gg1FrameLight", s, rib.map((p): Pt => [x + d * p[0], p[1]]), rib.map((p): Pt => [x + d * (1.235 + (p[0] - 1.235) * 0.88), p[1] - 0.05]), 1.14, 1.18, false);
          // the pierced corner of the beam and its round holes
          const tri: readonly Pt[] = [[0.68, 0.7], [0.73, 0.56], [0.55, 0.62]];
          m.facets("gg1Shade", tri.map((p): Vec3 => [x + d * p[0], p[1], s * 1.144]), [0, 0, s]);
          for (const a of [0.37, 0.5]) hole(m, "gg1Shade", s, x + d * a, 0.62, 0.038, 1.144, 6);
          hole(m, "gg1Shade", s, x + d * 0.085, 0.655, 0.075, 1.194);
        }
        boss(m, "gg1Frame", s, rect(x - 0.2, x + 0.2, 0.53, 0.75), 1.14, 1.19);
        boss(m, "gg1FrameLight", s, rect(x - 0.24, x + 0.24, 0.5, 0.54), 1.14, 1.23);
      }
    });
    m.scope("axle boxes", () => {
      for (const s of [-1, 1]) for (const a of GG1_GUIDES) {
        const q = e * a;
        boss(m, "gg1Frame", s, [[q - 0.21, 0.28], [q - 0.15, 0.22], [q + 0.15, 0.22], [q + 0.21, 0.28], [q + 0.21, 0.6], [q + 0.15, 0.68], [q - 0.15, 0.68], [q - 0.21, 0.6]], 0.95, 1.2);
        boss(m, "gg1FrameLight", s, ngon(10, 0.165, 0, q, 0.448), 1.2, 1.245);
        hole(m, "gg1Shade", s, q, 0.448, 0.115, 1.25);
        boss(m, "gg1FrameLight", s, [[q - 0.09, 0.41], [q - 0.04, 0.36], [q + 0.09, 0.48], [q + 0.04, 0.53]], 1.245, 1.275);
        boss(m, "gg1Frame", s, rect(q - 0.36, q + 0.36, 0.15, 0.2), 1.02, 1.14);
      }
    });
    m.scope("springs", () => {
      for (const s of [-1, 1]) coil(m, x + e * 1.79, s * 1.06, 0.24, 0.56, 0.085, 3);
    });
    m.scope("brake cylinders", () => {
      for (const s of [-1, 1]) {
        // the cylinder toward the middle, its rod toward the outer wheel
        m.rod("gg1FrameLight", [x - e * 0.62, 0.3, s * 1.14], [x - e * 0.18, 0.3, s * 1.14], 0.115, 9);
        m.rod("gg1Frame", [x - e * 0.18, 0.3, s * 1.14], [x + e * 0.12, 0.3, s * 1.14], 0.075, 7);
        m.rod("gg1Frame", [x + e * 0.12, 0.3, s * 1.14], [x + e * 0.72, 0.29, s * 1.14], 0.034, 5);
        for (const o of [0.22, 0.52]) boss(m, "gg1Frame", s, rect(x - e * o - 0.03, x - e * o + 0.03, 0.3, 0.5), 1.02, 1.17);
      }
    });
    m.scope("transoms", () => {
      block(m, "gg1Shade", x - 1.74, x + 1.74, 0.62, 0.86, -1.0, 1.0);
      block(m, "gg1Shade", x - 1.7, x + 1.7, 0.2, 0.62, -0.64, 0.64);
    });
  });
}

/** The pilot's curved plate, [out from the middle, half width] at three heights. */
const PILOT: ReadonlyArray<readonly [number, readonly Pt[]]> = [
  [1.0, [[11.68, 0], [11.68, 0.34], [11.67, 0.6], [11.62, 0.98], [11.55, 1.3]]],
  [0.52, [[11.75, 0], [11.74, 0.32], [11.62, 0.53], [11.54, 0.92], [11.45, 1.28]]],
  [0.12, [[11.87, 0], [11.84, 0.29], [11.6, 0.47], [11.46, 0.86], [11.3, 1.25]]],
];
/** The curved strap of the corner step, its front edge, top to foot. */
const STRAP: readonly Pt[] = [[11.76, 1.24], [11.75, 0.95], [11.69, 0.65], [11.58, 0.45], [11.46, 0.33]];

const STRAP_Z = 1.506;

export function drawGg1End(m: MeshBuilder, e: number): void {
  const X = (a0: number, a1: number): [number, number] => (e > 0 ? [a0, a1] : [-a1, -a0]);
  m.scope("deck", () => {
    block(m, "gg1Frame", ...X(10.95, 11.72), 1.0, 1.2, -1.3, 1.3);
    block(m, "gg1Shade", ...X(10.8, 11.42), 0.72, 0.995, -0.9, 0.9);
    // the frame that carries the body over the guiding truck
    block(m, "gg1Shade", ...X(6.6, 10.95), 1.02, 1.26, -0.98, 0.98);
    for (const s of [-1, 1]) block(m, "gg1Frame", ...X(11.31, 11.74), 0.9, 1.2, ...side(s, 1.3, 1.5));
  });
  m.scope("pilot", () => {
    for (const s of [-1, 1]) for (let i = 0; i + 1 < PILOT.length; i++) {
      const [y0, p] = PILOT[i]!, [y1, q] = PILOT[i + 1]!;
      for (let k = 0; k + 1 < p.length; k++) {
        const v = (r: Pt, y: number, in_: number): Vec3 => [e * (r[0] - in_), y, s * r[1]];
        const a = v(p[k]!, y0, 0), b = v(p[k + 1]!, y0, 0), c = v(q[k + 1]!, y1, 0), d = v(q[k]!, y1, 0);
        m.facets("gg1Frame", [a, b, c, a, c, d], [e, 0, s * 0.4]);
      }
    }
    // its cheeks, drawn in behind the steps, and the plate that closes it toward the truck
    for (const s of [-1, 1]) for (let i = 0; i + 1 < PILOT.length; i++) {
      const [y0, p] = PILOT[i]!, [y1, q] = PILOT[i + 1]!, a = p[p.length - 1]!, b = q[q.length - 1]!;
      m.facets("gg1Frame", [[e * a[0], y0, s * a[1]], [e * b[0], y1, s * b[1]], [e * 11.0, y1, s * 1.05], [e * a[0], y0, s * a[1]], [e * 11.0, y1, s * 1.05], [e * 11.0, y0, s * 1.05]], [-e * 0.3, 0, s]);
    }
    m.facets("gg1Shade", [[e * 11.0, 0.12, -1.05], [e * 11.0, 0.12, 1.05], [e * 11.0, 1.0, 1.05], [e * 11.0, 0.12, -1.05], [e * 11.0, 1.0, 1.05], [e * 11.0, 1.0, -1.05]], [-e, 0, 0]);
    // the pocket round the coupler
    block(m, "gg1Shade", ...X(11.6, 11.76), 0.68, 1.04, -0.27, 0.27);
    for (const s of [-1, 1]) block(m, "gg1FrameLight", ...X(11.6, 11.8), 0.62, 1.1, ...side(s, 0.27, 0.32));
  });
  m.scope("steps", () => {
    for (const s of [-1, 1]) {
      for (const o of [0, 0.44]) for (let i = 0; i + 1 < STRAP.length; i++) {
        const p = STRAP[i]!, q = STRAP[i + 1]!, v = (r: Pt, d: number, z: number): Vec3 => [e * (r[0] - o - d), r[1] - d * 0.4, s * z];
        for (const [d, n] of [[0, 1], [0.03, -1]] as const) m.facets("gg1FrameLight", [v(p, d, 1.38), v(q, d, 1.38), v(q, d, STRAP_Z), v(p, d, 1.38), v(q, d, STRAP_Z), v(p, d, STRAP_Z)], [e * n, 0, 0]);
        m.facets("gg1FrameLight", [v(p, 0, STRAP_Z), v(q, 0, STRAP_Z), v(q, 0.03, STRAP_Z), v(p, 0, STRAP_Z), v(q, 0.03, STRAP_Z), v(p, 0.03, STRAP_Z)], [0, 0, s]);
      }
      block(m, "gg1Tread", ...X(11.02, 11.45), 0.315, 0.345, ...side(s, 1.08, 1.49));
      block(m, "gg1Frame", ...X(11.02, 11.45), 0.345, 0.5, ...side(s, 1.06, 1.09));
      // the hand rail over the corner
      const r = 0.018, z = s * 1.44;
      m.rod("gg1Rail", [e * 11.72, 1.18, z], [e * 11.72, 1.52, z], r, 5, false);
      m.rod("gg1Rail", [e * 11.33, 1.18, z], [e * 11.33, 1.52, z], r, 5, false);
      m.rod("gg1Rail", [e * 11.33, 1.52, z], [e * 11.72, 1.52, z], r, 5);
    }
  });
  m.scope("sockets", () => {
    for (const s of [-1, 1]) {
      for (const z of [0.62, 0.83, 1.04]) {
        gg1Boss(m, "gg1FrameLight", ngon(8, 0.082, 0, s * z, 1.07).map((p): Vec3 => [e * 11.79, p[1], p[0]]), [e, 0, 0], 0.075);
        const r = ngon(6, 0.052, 0, s * z, 1.07).map((p): Vec3 => [e * 11.794, p[1], p[0]]), t: Vec3[] = [];
        for (let i = 1; i + 1 < r.length; i++) t.push(r[0]!, r[i]!, r[i + 1]!);
        m.facets("gg1Frame", t, [e, 0, 0]);
      }
      // the air hoses hanging from the beam to their hooks
      const hose: readonly Vec3[] = [[11.72, 0.9, 0.44], [11.9, 0.86, 0.45], [12.0, 0.66, 0.42], [11.98, 0.4, 0.36]];
      for (let i = 0; i + 1 < hose.length; i++) { const a = hose[i]!, b = hose[i + 1]!; m.rod("gg1Hose", [e * a[0], a[1], s * a[2]], [e * b[0], b[1], s * b[2]], 0.034, 5, i === 2); }
      m.rod("gg1Rail", [e * 11.8, 1.19, s * 0.34], [e * 11.8, 1.19, s * 1.2], 0.014, 5);
    }
  });
}

/** The coupler on end e, its face at |x| = 12.116: the shank in its pocket, the head with its guard arm and the knuckle. */
export function drawGg1Coupler(m: MeshBuilder, e: number, face: number): void {
  const y0 = 0.72, y1 = 1.02, on = (mat: string, q: readonly Pt[], a: number, b: number): void => {
    const top = q.map((p): Vec3 => [e * (face - p[0]), b, p[1] * e]);
    gg1Boss(m, mat, top, [0, 1, 0], b - a);
    const t: Vec3[] = [];
    for (let i = 1; i + 1 < top.length; i++) for (const k of [0, i, i + 1]) t.push([top[k]![0], a, top[k]![2]]);
    m.facets(mat, t, [0, -1, 0]);
  };
  on("gg1Coupler", [[0.5, -0.1], [0.24, -0.1], [0.24, 0.1], [0.5, 0.1]], 0.78, 0.96);
  // the head, open toward the coupled one between the arm and the knuckle
  on("gg1Coupler", [[0.27, -0.16], [0.13, -0.2], [0.11, 0.12], [0.27, 0.15]], y0, y1);
  on("gg1Coupler", [[0.15, -0.2], [0.01, -0.25], [0.0, -0.2], [0.13, -0.1]], y0 + 0.03, y1 - 0.03);
  on("gg1CouplerDark", [[0.13, 0.03], [0.02, -0.02], [0.0, 0.03], [0.03, 0.12], [0.13, 0.13]], y0 - 0.02, y1 + 0.01);
}

/** Both halves' running gear. */
export function drawGg1Under(m: MeshBuilder): void {
  for (const e of [1, -1]) {
    m.scope(e > 0 ? "front driving frame" : "rear driving frame", () => driving(m, e));
    m.scope(e > 0 ? "front guiding truck" : "rear guiding truck", () => guiding(m, e));
    m.scope(e > 0 ? "front pipes" : "rear pipes", () => {
      // the air ducts looping from the body to the driving frame ahead of the truck
      for (const s of [-1, 1]) {
        const p: readonly Vec3[] = [[6.72, 1.2, 1.24], [6.86, 0.92, 1.26], [7.16, 0.92, 1.22], [7.3, 1.2, 1.16]];
        for (let i = 0; i + 1 < p.length; i++) { const a = p[i]!, b = p[i + 1]!; m.rod("gg1Hose", [e * a[0], a[1], s * a[2]], [e * b[0], b[1], s * b[2]], 0.045, 5, false); }
      }
    });
  }
}
