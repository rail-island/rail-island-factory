// The body of the British Rail Class 66 (brClass66.ts), measured through the solved cameras of the
// photographs (assets/br-class-66/SOURCES.md, "Measured on photographs"). What makes it: the faceted
// roof run forward as a visor over a face set back under its arch, the hexagonal horn mesh on the
// visor's peak, two big raked screens over a waist with a handrail, lamp units standing out on boxes;
// a corrugated side between tall filter and radiator screens, each cab's door carried up into the roof
// under a curled gutter; the brown silencer drum on one half of the roof, the radiator mesh on the other.
//
// Metres, +X forward (the No. 1 end, beside the air filters), +Y up, +Z right, rail top at y = 0.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { lerpTable, rect, surfaceDecal, type Place } from "./czElectricKit.ts";
import { letters, wordWidth, type LetterStyle } from "./letters.ts";
import { strokeText } from "./strokeFont.ts";

type Pt = [number, number];

/** The body's foot, half its width, and where the corner's chamfer to the face starts, |x|. */
export const FOOT = 1.64, HALF = 1.315, CORNER = 9.97;
/** Half the width at the face, and of the lower face at its foot. */
export const FACE_HALF = 1.24;
/** The roof's facets: height and half width, the eaves first. */
export const ROOF: ReadonlyArray<readonly [number, number]> = [[3.07, HALF], [3.323, 1.175], [3.567, 0.884], [3.87, 0.1], [3.89, 0]];
export const EAVES = 3.07, CROWN = 3.89;
/** The face on the centre line by height, |x|. */
export const FACE: ReadonlyArray<readonly [number, number]> = [[0.2, 10.07], [1.38, 10.13], [1.6, 10.2], [1.64, 10.27], [2.2, 10.28], [2.32, 10.255], [3.125, 10.13], [3.5, 10.072]];
export const face = (y: number): number => lerpTable(FACE, y);
/** The visor's front plane, and the arch cut in it: its height at |z|. */
export const visor = (y: number): number => 10.18 + 0.07 * ((y - EAVES) / (CROWN - EAVES));
const ARCH: Pt[] = [[0, 3.485], [0.3, 3.462], [0.58, 3.4], [0.84, 3.305], [1.06, 3.19], [FACE_HALF, 3.08]];
/** A windscreen's corners, |z| and y. */
export const SCREEN: Pt[] = [[0.1, 2.36], [1.115, 2.36], [1.06, 3.125], [0.1, 3.125]];
/** The top of the yellow lower face. */
export const WAIST = 2.32;
/** The cab doors by end (+1, -1): |x| from and to. The -X one stands beside the radiators, nearer the cab. */
export const doorAt = (s: number): readonly [number, number] => (s > 0 ? [6.95, 7.47] : [7.68, 8.28]);
/** The cab's side window: the sliding part, then the raked quarter light. */
export const WINDOW = { x: [8.7, 9.64, 9.93], y: [2.34, 3.03] } as const;
/** The filter screen (left side only) and the two radiator screens (both sides). */
export const FILTER = { x: [4.2, 6.73], y: [1.96, 3.0] } as const;
export const RADIATOR = { x: [[-6.1, -4.82], [-7.5, -6.2]], y: [1.88, 2.8] } as const;
/** The corrugated wall: from x to x by side, and its height; the plain panel behind it. */
export const RIBS = { y: [1.85, 3.0], n: 16 } as const;
const ribsAt = (s: number): readonly [number, number] => (s > 0 ? [-3.65, 6.88] : [-3.65, 4.12]);
/** The bolted joints of the body's sections. */
export const JOINTS = [1.47, -4.62] as const;
/** The silencer's hood, x. */
export const SILENCER = [2.93, 5.11] as const;

/** A band of paint y0 .. y1: the edges between its colours, each x at y0 and at y1, from -X to +X. */
export interface Row { y: [number, number]; cuts: Pt[]; mats: string[] }

export interface Class66Paint {
  number: string;
  /** The wall, the eaves to the crown, and its shades for grooves and seams. */
  wall: Row[];
  roof: Row[];
  /** The face above and below the waist, the visor, the soffit under it. */
  upper: string; lower: string; visor: string; soffit: string;
  /** The colour below the lower face's foot: its edge, |z| and y from the centre out. */
  chin: Pt[];
  /** The shade of a base colour, for seams, grooves and door outlines. */
  shade: (mat: string) => string;
  rail: string;
  /** Where the overhead line warnings sit: under the waist or on the lamp boxes. */
  flash: "waist" | "box";
  numberMat: string;
  /** The paint of the cab doors' heads on the roof. */
  doorHead: string;
}

/** Cuts a convex polygon to u0 <= u <= u1. */
export function clip(poly: Ring, u0: number, u1: number): Ring {
  const half = (q: Ring, u: number, k: number): Ring => {
    const out: Ring = [];
    q.forEach((a, i) => {
      const b = q[(i + 1) % q.length]!, da = k * (a[0] - u), db = k * (b[0] - u);
      if (da >= 0) out.push(a);
      if (da * db < 0) out.push([u, a[1] + ((u - a[0]) * (b[1] - a[1])) / (b[0] - a[0])]);
    });
    return out;
  };
  const q = half(half(poly, u0, 1), u1, -1);
  return q.length < 3 ? [] : q;
}

/** A polygon with rounded corners, `n` steps each. */
export function rounded(q: readonly Pt[], r: number, n = 3): Ring {
  const out: Ring = [];
  q.forEach((p, i) => {
    const a = q[(i + q.length - 1) % q.length]!, b = q[(i + 1) % q.length]!;
    const to = (o: Pt): Pt => { const l = Math.hypot(o[0] - p[0], o[1] - p[1]); return [p[0] + ((o[0] - p[0]) * r) / l, p[1] + ((o[1] - p[1]) * r) / l]; };
    const [s, t] = [to(a), to(b)];
    for (let k = 0; k <= n; k++) { const f = k / n; out.push([(1 - f) ** 2 * s[0] + 2 * f * (1 - f) * p[0] + f * f * t[0], (1 - f) ** 2 * s[1] + 2 * f * (1 - f) * p[1] + f * f * t[1]]); }
  });
  return out;
}
/** `q` grown outward by d (a convex polygon). */
const grown = (q: readonly Pt[], d: number): Pt[] => {
  const area = q.reduce((a, p, i) => { const b = q[(i + 1) % q.length]!; return a + p[0] * b[1] - b[0] * p[1]; }, 0), k = area > 0 ? 1 : -1;
  const edge = (a: Pt, b: Pt): [Pt, Pt] => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n: Pt = [(k * (b[1] - a[1]) * d) / l, (-k * (b[0] - a[0]) * d) / l]; return [[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]]]; };
  return q.map((p, i): Pt => {
    const [a, b] = edge(q[(i + q.length - 1) % q.length]!, p), [c, e] = edge(p, q[(i + 1) % q.length]!);
    const [ux, uy, vx, vy] = [b[0] - a[0], b[1] - a[1], e[0] - c[0], e[1] - c[1]], t = ((c[0] - a[0]) * vy - (c[1] - a[1]) * vx) / (ux * vy - uy * vx);
    return [a[0] + ux * t, a[1] + uy * t];
  });
};

/** The colours of a row between y0 and y1: each cell a trapezoid in (x, y). */
function cells(row: Row, y0: number, y1: number, x0: number, x1: number): Array<{ mat: string; poly: Ring }> {
  const at = (c: Pt, y: number) => c[0] + ((c[1] - c[0]) * (y - row.y[0])) / (row.y[1] - row.y[0]);
  const out: Array<{ mat: string; poly: Ring }> = [];
  row.mats.forEach((mat, i) => {
    const a = i ? row.cuts[i - 1]! : null, b = i < row.cuts.length ? row.cuts[i]! : null;
    const poly = clip([[a ? at(a, y0) : -99, y0], [b ? at(b, y0) : 99, y0], [b ? at(b, y1) : 99, y1], [a ? at(a, y1) : -99, y1]], x0, x1);
    if (poly.length) out.push({ mat, poly });
  });
  return out;
}

/** The wall on side s: a point at x, height y, d off it; the corner chamfer runs in to the face. */
export const onWall = (s: number): Place => (x, y, d) => {
  const a = Math.abs(x), z = a <= CORNER ? HALF : HALF - ((HALF - FACE_HALF) * (a - CORNER)) / (face(y) - CORNER);
  return [x, y, s * (z + d)];
};

/** Draws x0 .. x1, y0 .. y1 of the wall in its paint, sunk by d0 at y0 and d1 at y1. */
function wallStrip(m: MeshBuilder, p: Class66Paint, s: number, y0: number, y1: number, x0: number, x1: number, d0 = 0, d1 = 0, shade = false): void {
  const at = onWall(s), n: Vec3 = [0, d1 > d0 ? -0.5 : d1 < d0 ? 0.5 : 0, s];
  for (const row of p.wall) {
    const [a, b] = [Math.max(y0, row.y[0]), Math.min(y1, row.y[1])];
    if (b - a < 1e-6) continue;
    const d = (y: number) => (d0 === d1 ? d0 : d0 + ((d1 - d0) * (y - y0)) / (y1 - y0));
    for (const { mat, poly } of cells(row, a, b, x0, x1)) {
      const q = poly.map(([x, y]) => at(x, y, d(y))), pts: Vec3[] = [];
      for (let i = 1; i + 1 < q.length; i++) pts.push(q[0]!, q[i]!, q[i + 1]!);
      m.facets(shade ? p.shade(mat) : mat, pts, n);
    }
  }
}

/** Where the grooves of the corrugated wall run: the middle of each, and half its width. */
export const GROOVE = { half: 0.013, depth: 0.016 } as const;
export const grooves = (): number[] => Array.from({ length: RIBS.n }, (_, i) => RIBS.y[0] + ((RIBS.y[1] - RIBS.y[0]) * (i + 0.5)) / RIBS.n);

function walls(m: MeshBuilder, p: Class66Paint): void {
  for (const s of [-1, 1] as const) {
    const [r0, r1] = ribsAt(s);
    m.scope("side walls", () => {
      wallStrip(m, p, s, FOOT, EAVES, -CORNER, r0);
      wallStrip(m, p, s, FOOT, EAVES, r1, CORNER);
      wallStrip(m, p, s, FOOT, RIBS.y[0], r0, r1);
      wallStrip(m, p, s, RIBS.y[1], EAVES, r0, r1);
      for (const e of [-1, 1]) {
        // the chamfer meets the raked face, so it is cut at the face's kinks
        const ys = [FOOT, 2.2, WAIST, EAVES];
        for (let i = 1; i < ys.length; i++) {
          for (const row of p.wall) {
            const [a, b] = [Math.max(ys[i - 1]!, row.y[0]), Math.min(ys[i]!, row.y[1])];
            if (b - a < 1e-6) continue;
            const mat = e > 0 ? row.mats[row.mats.length - 1]! : row.mats[0]!;
            const q = [[CORNER, a], [face(a), a], [face(b), b], [CORNER, b]].map(([x, y]) => onWall(s)(e * x!, y!, 0));
            m.facets(mat, [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [e * 0.3, 0, s]);
          }
        }
      }
    });
    m.scope("corrugation", () => {
      const { half: h, depth: d } = GROOVE;
      let y: number = RIBS.y[0];
      for (const g of grooves()) {
        wallStrip(m, p, s, y, g - h, r0, r1);
        wallStrip(m, p, s, g - h, g, r0, r1, 0, -d);
        wallStrip(m, p, s, g, g + h, r0, r1, -d, 0, true);
        y = g + h;
      }
      wallStrip(m, p, s, y, RIBS.y[1], r0, r1);
    });
  }
}

const roofHalf = (y: number): number => lerpTable(ROOF, y);
/** The roof on side s at x, height y, d off its facet; toward the visor it narrows with the face. */
export const onRoof = (s: number): Place => (x, y, d) => {
  const a = Math.abs(x), w = roofHalf(y), k = a <= CORNER ? 1 : 1 - (0.057 * (a - CORNER)) / (visor(y) - CORNER);
  let n: Pt = [0, 1];
  for (let i = 1; i < ROOF.length; i++) if (y <= ROOF[i]![0] + 1e-9) { const [dy, dz] = [ROOF[i]![0] - ROOF[i - 1]![0], ROOF[i - 1]![1] - ROOF[i]![1]], l = Math.hypot(dy, dz); n = [dy / l, dz / l]; break; }
  return [x, y + n[1] * d, s * (w * k + n[0] * d)];
};
/** A convex (x, y) polygon laid on the roof, cut at its folds. */
export function onRoofDecal(m: MeshBuilder, mat: string, s: number, poly: Ring, d: number): void {
  for (let i = 1; i < ROOF.length; i++) {
    const [y0, y1] = [ROOF[i - 1]![0], ROOF[i]![0]];
    // clip() cuts along the first coordinate, so the polygon is turned for it
    const q = clip(poly.map(([x, y]): Pt => [y, x]), y0, y1).map(([y, x]): Pt => [x, y]);
    if (!q.length) continue;
    const at = onRoof(s), up = (y1 - y0) / (ROOF[i - 1]![1] - ROOF[i]![1]);
    surfaceDecal(m, mat, (x, y, o) => { const v = at(x, Math.min(Math.max(y, y0 + 1e-6), y1 - 1e-6), o); return v; }, [0, 1, s * up], [q], d);
  }
}

function roof(m: MeshBuilder, p: Class66Paint): void {
  m.scope("roof", () => {
    for (const s of [-1, 1])
      for (const row of p.roof)
        for (let i = 1; i < ROOF.length; i++) {
          const [a, b] = [Math.max(ROOF[i - 1]![0], row.y[0]), Math.min(ROOF[i]![0], row.y[1])];
          if (b - a < 1e-6) continue;
          const at = onRoof(s), n: Vec3 = [0, 1, s * 0.6];
          for (const { mat, poly } of cells(row, a, b, -CORNER, CORNER)) {
            const q = poly.map(([x, y]) => at(x, y, 0)), pts: Vec3[] = [];
            for (let k = 1; k + 1 < q.length; k++) pts.push(q[0]!, q[k]!, q[k + 1]!);
            m.facets(mat, pts, n);
          }
          for (const e of [-1, 1]) {
            const mat = e > 0 ? row.mats[row.mats.length - 1]! : row.mats[0]!;
            const q = [[CORNER, a], [visor(a), a], [visor(b), b], [CORNER, b]].map(([x, y]) => at(e * x!, y!, 0));
            m.facets(mat, [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], n);
          }
        }
  });
  m.scope("floor", () => { m.facets("under", [[-CORNER, FOOT, -HALF], [CORNER, FOOT, -HALF], [CORNER, FOOT, HALF], [-CORNER, FOOT, -HALF], [CORNER, FOOT, HALF], [-CORNER, FOOT, HALF]], [0, -1, 0]); });
}

// --- the ends ------------------------------------------------------------------------

/** The arch's |z| at height y. */
const archZ = (y: number): number => {
  for (let i = 1; i < ARCH.length; i++) if (y >= ARCH[i]![1]) return ARCH[i - 1]![0] + ((ARCH[i]![0] - ARCH[i - 1]![0]) * (ARCH[i - 1]![1] - y)) / (ARCH[i - 1]![1] - ARCH[i]![1]);
  return FACE_HALF;
};
/** The visor's outer outline: |z| and y from the crown down to the tip. */
const OUTLINE: Pt[] = [...ROOF].reverse().map(([y, w]): Pt => [w * 0.943, y]);
const outlineY = (z: number): number => lerpTable(OUTLINE, z);

export function cabEnd(m: MeshBuilder, p: Class66Paint, e: number): void {
  const onFace: Place = (z, y, d) => [e * (face(y) + d), y, z], onVisor: Place = (z, y, d) => [e * (visor(y) + d), y, z];
  const N: Vec3 = [e, 0, 0];
  /** |z| rises toward the viewer's right on the number side. */
  const right = -e;
  const both = (q: readonly Pt[]): Ring[] => [-1, 1].map((s) => q.map(([z, y]): Pt => [s * z, y]));
  m.scope("face", () => {
    const sheet = (mat: string, y0: number, w0: number, y1: number, w1: number) => surfaceDecal(m, mat, onFace, N, [[[-w0, y0], [w0, y0], [w1, y1], [-w1, y1]]], 0);
    sheet(p.lower, 1.38, 1.19, 1.6, 1.225);
    sheet(p.lower, 1.6, 1.225, FOOT, FACE_HALF);
    sheet(p.lower, FOOT, FACE_HALF, 2.2, FACE_HALF);
    sheet(p.lower, 2.2, FACE_HALF, WAIST, FACE_HALF);
    sheet(p.upper, WAIST, FACE_HALF, EAVES, FACE_HALF);
    const ys = [EAVES, 3.08, 3.19, 3.305, 3.4, 3.462, 3.485];
    for (let i = 1; i < ys.length; i++) sheet(p.upper, ys[i - 1]!, archZ(ys[i - 1]!), ys[i]!, archZ(ys[i]!));
    // the lower face's returns behind the corner, and its foot
    for (const s of [-1, 1]) {
const back = (y: number): Vec3 => [e * 9.86, y, s * (y > 1.61 ? FACE_HALF : y > 1.5 ? 1.225 : 1.19)], front = (y: number): Vec3 => [e * face(y), y, back(y)[2]];
      for (const [a, b] of [[1.38, 1.6], [1.6, FOOT]] as const) m.slab(p.lower, [back(a), front(a), front(b), back(b)], [0, 0, -s * 0.02]);
    }
    // the ledge between the wall's foot and the narrower lower face
    m.facets("under", [[e * CORNER, FOOT, -HALF], [e * face(FOOT), FOOT, -FACE_HALF], [e * face(FOOT), FOOT, FACE_HALF], [e * CORNER, FOOT, -HALF], [e * face(FOOT), FOOT, FACE_HALF], [e * CORNER, FOOT, HALF]], [0, -1, 0]);
  });
  m.scope("visor", () => {
    const zs = [...new Set([...ARCH.map((a) => a[0]), ...OUTLINE.map((a) => a[0])])].filter((z) => z <= FACE_HALF).sort((a, b) => a - b);
    const low = (z: number) => lerpTable(ARCH, z);
    for (const s of [-1, 1])
      for (let i = 1; i < zs.length; i++) {
        const [a, b] = [zs[i - 1]!, zs[i]!];
        surfaceDecal(m, p.visor, onVisor, N, [[[s * a, low(a)], [s * b, low(b)], [s * b, Math.max(low(b), outlineY(b))], [s * a, outlineY(a)]]], 0);
        const q: Vec3[] = [onVisor(s * a, low(a), 0), onVisor(s * b, low(b), 0), onFace(s * b, low(b), 0), onFace(s * a, low(a), 0)];
        m.facets(p.soffit, [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [0, -1, 0]);
      }
  });
  // the orange line runs on across the visor's tips and the face
  m.scope("face line", () => {
    const row = p.roof.find((r) => r.mats[0] === "roofLine")!, [y0, y1] = row.y;
    surfaceDecal(m, "roofLine", onVisor, N, both([[archZ(y0) + 0.004, y0], [roofHalf(y0) * 0.943, y0], [roofHalf(y1) * 0.943, y1], [archZ(y1) + 0.004, y1]]), 0.004);
    surfaceDecal(m, "roofLine", onFace, N, [[[-archZ(y0), y0], [archZ(y0), y0], [archZ(y1), y1], [-archZ(y1), y1]]], 0.004);
  });
  m.scope("horn mesh", () => {
    const hex: Pt[] = [[-0.36, 3.5], [0.36, 3.5], [0.47, 3.59], [0.455, 3.69], [0.09, 3.845], [-0.09, 3.845], [-0.455, 3.69], [-0.47, 3.59]];
    surfaceDecal(m, p.shade(p.visor), onVisor, N, [grown(hex, 0.012)], 0.008);
    const inner = grown(hex, -0.035);
    surfaceDecal(m, "mesh", onVisor, N, [inner], 0.013);
    surfaceDecal(m, "horn", onVisor, N, [ngon(8, 0.075, 0, -0.14, 3.65), ngon(8, 0.075, 0, 0.14, 3.65)], 0.017);
    // the expanded metal: two sets of slanting wires
    for (const k of [-1, 1])
      for (let i = -5; i <= 5; i++) {
        const c = i * 0.085, q = clipTo([[c - k * 0.35 - 0.005, 3.45], [c - k * 0.35 + 0.005, 3.45], [c + k * 0.35 + 0.005, 3.9], [c + k * 0.35 - 0.005, 3.9]], inner);
        if (q.length > 2) surfaceDecal(m, "wire", onVisor, N, [q], 0.021);
      }
  });
  for (const s of [-1, 1])
    m.scope(s === right ? "right windscreen" : "left windscreen", () => {
      const q = (d: number, r: number): Ring => rounded(grown(SCREEN, d).map(([z, y]): Pt => [s * z, y]), r, 4);
      surfaceDecal(m, "rubber", onFace, N, [q(0, 0.13)], 0.006);
      surfaceDecal(m, "glass", onFace, N, [q(-0.03, 0.11)], 0.011);
    });
  m.scope("wipers", () => {
    for (const s of [-1, 1]) {
      const P = (z: number, y: number, o: number): Vec3 => onFace(s * z, y, o);
      m.rod("black", P(0.86, 3.215, 0), P(0.86, 3.215, 0.06), 0.022, 5);
      m.rod("black", P(0.86, 3.215, 0.05), P(0.955, 2.7, 0.032), 0.009, 3);
      m.rod("black", P(0.95, 3.0, 0.024), P(0.975, 2.44, 0.024), 0.009, 3);
    }
  });
  m.scope("headlight", () => {
    const q: Ring = [[-0.13, 3.16], [0.13, 3.16], [0.15, 3.29], [0.13, 3.42], [-0.13, 3.42], [-0.15, 3.29]], y = 3.29;
    m.sweep(p.upper, "x", q, e * 10.06, q, e * 10.2, true);
    m.sweep("black", "x", ngon(12, 0.095, 0, 0, y), e * 10.195, ngon(12, 0.095, 0, 0, y), e * 10.225, true);
    surfaceDecal(m, "lampHead", (z, v, d) => [e * (10.225 + d), v, z], N, [ngon(12, 0.074, 0, 0, y)], 0.004);
  });
  for (const s of [-1, 1])
    m.scope("lamp unit", () => {
      const X = 10.36, U = 10.41, c = 0.867, at = (x: number): Place => (z, y, d) => [e * (x + d), y, s * (c + z)];
      const box = (mat: string, w: number, y0: number, y1: number, a: number, b: number, r = 0) => { const q: Ring = r ? rounded([[s * c - w, y0], [s * c + w, y0], [s * c + w, y1], [s * c - w, y1]], r, 1) : rect(s * c - w, y0, s * c + w, y1); m.sweep(mat, "x", q, e * a, q, e * b); };
      box(p.lower, 0.263, 1.44, 2.0, 10.1, X);
      box("lampCase", 0.25, 1.455, 1.715, X - 0.01, U, 0.04);
      surfaceDecal(m, "lampRim", at(U), N, [ngon(12, 0.09, 0, 0.02, 1.585), ngon(12, 0.08, 0, -0.145, 1.585)], 0.003);
      surfaceDecal(m, "lampHead", at(U), N, [ngon(12, 0.077, 0, 0.02, 1.585)], 0.006);
      surfaceDecal(m, "lampRed", at(U), N, [ngon(12, 0.068, 0, -0.145, 1.585)], 0.006);
      surfaceDecal(m, "marker", at(U), N, [rect(0.155, 1.52, 0.205, 1.65)], 0.006);
      // the footstep under it, and a lamp iron on the viewer's left
      block(m, p.lower, ...order(e, 10.12, 10.4), 1.335, 1.355, ...side(s, 0.6, 1.1));
      for (const z of [0.6, 1.08]) block(m, p.lower, ...order(e, 10.12, 10.38), 1.355, 1.4, ...side(s, z, z + 0.02));
      if (s !== right) { block(m, "white", ...order(e, X, X + 0.02), 1.76, 1.93, ...side(s, 0.8, 0.83)); block(m, "white", ...order(e, X, X + 0.05), 1.74, 1.76, ...side(s, 0.72, 0.84)); }
      else {
        const h = 0.108, st: LetterStyle = { width: 0.7, weight: 0.16, gap: 0.16 };
        surfaceText(m, p.numberMat, (z, y, d) => [e * (X + d), y, z], N, letters(p.number, s * (c + (p.flash === "box" ? 0.07 : 0.01)) + (e * wordWidth(p.number, h, st)) / 2, 1.8, h, e > 0, st), 0.004);
      }
      // the overhead line warning: a yellow triangle on white
      const [w, y, on]: [number, number, Place] = p.flash === "box" ? [s === right ? 0.662 : 1.05, 1.76, (z, v, d) => [e * (X + d), v, z]] : [1.12, 2.08, onFace];
      surfaceDecal(m, "white", on, N, [rect(s * w - 0.05, y, s * w + 0.05, y + 0.19)], 0.004);
      surfaceDecal(m, "warning", on, N, [[[s * w - 0.04, y + 0.09], [s * w + 0.04, y + 0.09], [s * w, y + 0.17]], rect(s * w - 0.04, y + 0.015, s * w + 0.04, y + 0.06)], 0.007);
    });
  m.scope("cab handrail", () => {
    const P = (z: number, y: number, x: number): Vec3 => [e * x, y, z], y = 2.3, x = 10.4;
    const run: Vec3[] = [P(-1.27, 1.78, 10.36), P(-1.3, 2.23, x), P(-1.23, y, x), P(1.23, y, x), P(1.3, 2.23, x), P(1.27, 1.78, 10.36)];
    for (let i = 1; i < run.length; i++) m.rod(p.rail, run[i - 1]!, run[i]!, 0.019, 5);
    for (const s of [-1, 1]) {
      m.rod(p.rail, P(s * 1.27, 1.785, 10.36), P(s * 1.22, 1.74, face(1.74)), 0.019, 5);
      m.rod(p.rail, P(s * 0.45, y, x), P(s * 0.45, 2.24, face(2.24)), 0.014, 4, false);
    }
  });
  m.scope("jumper socket", () => {
    block(m, p.lower, ...order(e, 10.24, 10.35), 1.76, 1.95, -0.09, 0.09);
    m.sweep("socket", "x", ngon(9, 0.082, 0, 0.0, 1.85), e * 10.34, ngon(9, 0.075, 0, 0, 1.85), e * 10.4);
  });
  m.scope("lifting eyes", () => {
    for (const s of [-1, 1]) block(m, p.lower, ...order(e, 10.13, 10.27), 1.44, 1.53, ...side(s, 0.24, 0.265));
  });
}

/** Ordered x bounds at end e. */
export const order = (e: number, a: number, b: number): Pt => (e > 0 ? [a, b] : [-b, -a]);

/** Clips a convex polygon to a convex counter-clockwise one. */
function clipTo(q: Ring, by: readonly Pt[]): Ring {
  let out = q;
  by.forEach((a, i) => {
    const b = by[(i + 1) % by.length]!, f = (p: readonly [number, number]) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]), next: Ring = [];
    out.forEach((p, k) => {
      const r = out[(k + 1) % out.length]!, [fp, fr] = [f(p), f(r)];
      if (fp >= 0) next.push(p);
      if (fp * fr < 0) next.push([p[0] + ((r[0] - p[0]) * fp) / (fp - fr), p[1] + ((r[1] - p[1]) * fp) / (fp - fr)]);
    });
    out = next;
  });
  return out;
}

// --- the sides -----------------------------------------------------------------------

/** Loose (u, v) triangles laid on a surface. */
export function surfaceText(m: MeshBuilder, mat: string, at: Place, n: Vec3, tris: ReadonlyArray<readonly [number, number]>, d: number): void {
  m.facets(mat, tris.map(([u, v]) => at(u, v, d)), n);
}


/** The colour under a point of the wall. */
const paintAt = (p: Class66Paint, x: number, y: number): string => {
  const row = p.wall.find((r) => y >= r.y[0] && y <= r.y[1])!;
  const i = row.cuts.findIndex((c) => x < c[0] + ((c[1] - c[0]) * (y - row.y[0])) / (row.y[1] - row.y[0]));
  return row.mats[i < 0 ? row.mats.length - 1 : i]!;
};

/** A screen of upright slats in a frame standing off the wall. */
function screen(m: MeshBuilder, s: number, x0: number, x1: number, y0: number, y1: number, frame: string, slats: number): void {
  const at = onWall(s), n: Vec3 = [0, 0, s], f = 0.045;
  for (const q of [rect(x0, y0, x0 + f, y1), rect(x1 - f, y0, x1, y1), rect(x0 + f, y0, x1 - f, y0 + f), rect(x0 + f, y1 - f, x1 - f, y1)]) m.sweep(frame, "z", q, s * (HALF - 0.004), q, s * (HALF + 0.028));
  surfaceDecal(m, "mesh", at, n, [rect(x0 + f, y0 + f, x1 - f, y1 - f)], 0.006);
  const w = (x1 - x0 - 2 * f) / slats;
  surfaceDecal(m, "slat", at, n, Array.from({ length: slats }, (_, i) => rect(x0 + f + w * (i + 0.3), y0 + f, x0 + f + w * (i + 0.7), y1 - f)), 0.014);
}

function sideDetails(m: MeshBuilder, p: Class66Paint, s: -1 | 1): void {
  const at = onWall(s), n: Vec3 = [0, 0, s];
  const dec = (mat: string, polys: readonly Ring[], d: number) => surfaceDecal(m, mat, at, n, polys, d);
  if (s < 0) m.scope("filter screen", () => screen(m, s, FILTER.x[0], FILTER.x[1], FILTER.y[0], FILTER.y[1], "screenFrame", 44));
  m.scope("radiator screens", () => { for (const [a, b] of RADIATOR.x) screen(m, s, a, b, RADIATOR.y[0], RADIATOR.y[1], "screenFrame", 20); });
  m.scope("equipment panel", () => {
    const [a, b] = [-4.55, -3.7];
    for (const [y0, y1] of [[1.86, 2.3], [2.3, 3.0]] as const) dec(p.shade(paintAt(p, -4, (y0 + y1) / 2)), [rect(a, y0, a + 0.014, y1), rect((a + b) / 2 - 0.006, y0, (a + b) / 2 + 0.006, y1), rect(b - 0.014, y0, b, y1)], 0.005);
    dec(p.shade(paintAt(p, -4, 2.9)), [rect(a, 2.986, b, 3.0)], 0.005);
    dec(p.shade(paintAt(p, -4, 1.9)), [rect(a, 1.86, b, 1.874)], 0.005);
  });
  m.scope("section joints", () => {
    for (const x of JOINTS) for (const row of p.wall) dec(p.shade(paintAt(p, x, (row.y[0] + row.y[1]) / 2)), [rect(x - 0.014, row.y[0], x + 0.014, row.y[1])], 0.008);
  });
  for (const e of [1, -1] as const) {
    const [a, b] = order(e, doorAt(e)[0], doorAt(e)[1]);
    m.scope("cab door", () => {
      for (const row of p.wall) for (const x of [a, b]) dec(p.shade(paintAt(p, (a + b) / 2, (row.y[0] + row.y[1]) / 2)), [rect(x - 0.009, row.y[0], x + 0.009, row.y[1])], 0.005);
      // two sunk handles at the inner edge
      const h = e > 0 ? a + 0.05 : b - 0.05;
      for (const y of [2.05, 2.52]) { dec("mesh", [rect(Math.min(h, h + e * 0.13), y, Math.max(h, h + e * 0.13), y + 0.17)], 0.006); m.rod("steel", at(h + e * 0.02, y + 0.09, 0.02), at(h + e * 0.12, y + 0.09, 0.02), 0.012, 4); }
      // its head rolls over into the roof under a curled gutter, upright on the cab's side
      const [c, i] = e > 0 ? [b, a] : [a, b], T = 3.42;
      const top: Pt[] = [[c, T - 0.03], [c - e * 0.05, T], [c - e * 0.17, T - 0.01], [c - e * 0.29, T - 0.08], [i + e * 0.05, 3.2], [i, 3.14]];
      const poly: Ring = [[i, EAVES], [c, EAVES], ...top];
      onRoofDecal(m, p.doorHead, s, poly, 0.004);
      const roofAt = onRoof(s), edge: Pt[] = [[c + e * 0.012, EAVES + 0.03], ...top, [i - e * 0.04, 3.1]];
      for (let k = 1; k < edge.length; k++) m.rod("gutter", roofAt(edge[k - 1]![0], edge[k - 1]![1], 0.014), roofAt(edge[k]![0], edge[k]![1], 0.014), 0.022, 4, k === 1 || k === edge.length - 1);
    });
    m.scope("door handrails", () => {
      for (const x of [a - 0.075, b + 0.075]) {
        const P = (y: number, d: number) => at(x, y, d);
        m.rod("steel", P(2.02, 0.075), P(2.93, 0.075), 0.016, 6);
        for (const y of [2.02, 2.93]) { m.rod("steel", P(y, 0.075), P(y + (y < 2.5 ? -0.05 : 0.05), 0), 0.016, 6); }
      }
    });
    cabWindow(m, p, s, e);
  }
}

function cabWindow(m: MeshBuilder, p: Class66Paint, s: number, e: number): void {
  const at = onWall(s), n: Vec3 = [0, 0, s], [x0, x1, x2] = WINDOW.x, [y0, y1] = WINDOW.y;
  const M = (q: readonly Pt[]): Ring => q.map(([x, y]): Pt => [e * x, y]);
  m.scope("cab window", () => {
    // the raked quarter light, its front corner cut below
    const light: Pt[] = [[x1, y0], [x2 - 0.07, y0], [x2, y0 + 0.1], [x2 - 0.03, y0 + 0.35], [x2 - 0.09, y1], [x1, y1]];
    const slab = (mat: string, q: Ring, a: number, b: number) => m.sweep(mat, "z", q, s * (HALF + a), q, s * (HALF + b));
    slab("rubber", M(grown(light, 0.022)), -0.006, 0.007);
    slab("sideGlass", M(grown(light, -0.012)), 0.003, 0.012);
    const xm = (x0 + x1) / 2;
    for (const q of [rect(x0, y0, x1, y0 + 0.03), rect(x0, y1 - 0.03, x1, y1), rect(x0, y0 + 0.03, x0 + 0.03, y1 - 0.03), rect(xm - 0.018, y0 + 0.03, xm + 0.018, y1 - 0.03), rect(x1 - 0.03, y0 + 0.03, x1, y1 - 0.03)]) { const r = M(q as Pt[]); m.sweep("steel", "z", r, s * (HALF - 0.004), r, s * (HALF + 0.024)); }
    surfaceDecal(m, "sideGlass", at, n, [M([[x0 + 0.03, y0 + 0.03], [xm - 0.018, y0 + 0.03], [xm - 0.018, y1 - 0.03], [x0 + 0.03, y1 - 0.03]]), M([[xm + 0.018, y0 + 0.03], [x1 - 0.03, y0 + 0.03], [x1 - 0.03, y1 - 0.03], [xm + 0.018, y1 - 0.03]])], 0.01);
  });
  m.scope("cab side fittings", () => {
    surfaceDecal(m, "mesh", at, n, [rounded(M([[8.46, 2.64], [8.54, 2.64], [8.54, 2.95], [8.46, 2.95]]) as Pt[], 0.035, 2)], 0.006);
    // the vent plate under the quarter light, on the corner's chamfer
    surfaceDecal(m, "steel", at, n, [M(rect(10.03, 2.08, 10.13, 2.26) as Pt[])], 0.006);
    surfaceDecal(m, "white", at, n, [M(rect(8.33, 2.42, 8.42, 2.62) as Pt[])], 0.004);
    surfaceDecal(m, "warning", at, n, [M([[8.34, 2.53], [8.41, 2.53], [8.375, 2.6]]), M(rect(8.34, 2.44, 8.41, 2.5) as Pt[])], 0.007);
  });
  // the mirror on its red post, on the +X cab as on the photographed EWS
  if (p.lower !== p.upper) m.scope("mirror", () => {
    m.rod("mirrorRed", at(e * 9.68, 2.28, 0.0), at(e * 9.7, 2.33, 0.07), 0.014, 4);
    m.rod("mirrorRed", at(e * 9.7, 2.32, 0.07), at(e * 9.7, 3.02, 0.07), 0.014, 4);
    block(m, "mirrorRed", ...order(e, 9.71, 9.78), 2.62, 3.02, ...side(s, HALF + 0.04, HALF + 0.07));
  });
}

// --- on the roof ---------------------------------------------------------------------

function roofGear(m: MeshBuilder, p: Class66Paint): void {
  const drum = (r: number, w: number, y0: number, top: number): Ring => {
    const q: Ring = [[-w, y0]];
    for (let i = 0; i <= 8; i++) { const a = Math.PI * (1 - i / 8); q.push([w * Math.cos(a), y0 + 0.06 + (top - y0 - 0.06) * Math.sin(a) ** r]); }
    q.push([w, y0]);
    return q;
  };
  m.scope("silencer", () => {
    // the drum in its trough, then the smaller casing over the turbocharger
    const [a, b] = SILENCER, q = drum(0.8, 0.8, 3.5, 3.955);
    for (const s of [-1, 1]) onRoofDecal(m, "trough", s, [[a - 0.12, 3.44], [b + 0.12, 3.44], [b + 0.12, 3.8], [a - 0.12, 3.8]], 0.005);
    m.sweep("exhaust", "x", q, a, q, 4.1);
    m.sweep("exhaustSoot", "x", q, 4.1, q, b);
    const c = drum(0.7, 0.55, 3.62, 3.93);
    m.sweep("exhaustSoot", "x", c, 0.86, c, a);
    for (const s of [-1, 1]) for (const x of [3.05, 4.95]) for (const k of [0, 0.17]) block(m, "under", x - 0.03 + k * (x < 4 ? 1 : -1), x + 0.03 + k * (x < 4 ? 1 : -1), 3.46, 3.6, ...side(s, 0.78, 0.94));
  });
  m.scope("exhaust stack", () => {
    // the oval mouth lies in the drum's shoulder, right of the middle
    const x = 4.78, z = 0.36, oval = (r: number): Ring => ngon(12, r, 0, 0, 0).map(([a, b]): Pt => [x + 0.2 * a, z + 0.3 * b]);
    m.prism("under", oval(1.08), 3.8, 3.968, false);
    m.cap("under", oval(1.08), 3.968);
    m.cap("black", oval(0.94), 3.974);
    m.emit("smoke", [x, 3.98, z], 0.22);
  });
  m.scope("roof vents", () => {
    const g = (x0: number, x1: number, w: number, k: number) => {
      block(m, p.shade(p.roof[p.roof.length - 1]!.mats[0]!), x0, x1, 3.8, 3.905, -w, w);
      const d = (x1 - x0) / k;
      m.scope("louvres", () => { for (let i = 0; i < k; i++) m.facets("mesh", [[x0 + d * (i + 0.2), 3.911, -w * 0.86], [x0 + d * (i + 0.8), 3.911, -w * 0.86], [x0 + d * (i + 0.8), 3.911, w * 0.86], [x0 + d * (i + 0.2), 3.911, -w * 0.86], [x0 + d * (i + 0.8), 3.911, w * 0.86], [x0 + d * (i + 0.2), 3.911, w * 0.86]], [0, 1, 0]); });
    };
    g(5.28, 5.62, 0.22, 5);
    g(7.35, 7.85, 0.24, 4);
    m.sweep("under", "x", drum(1, 0.24, 3.84, 3.95), 7.87, drum(1, 0.2, 3.84, 3.9), 8.05);
    m.prism("under", ngon(6, 0.05, 0, 6.65, 0), 3.88, 3.96);
  });
  m.scope("roof hatches", () => {
    const mat = p.roof[p.roof.length - 1]!.mats[0]!;
    for (const [a, b] of [[-1.12, 0.29], [-2.47, -1.14]] as const) {
      const q: Ring = [[-0.72, 3.6], [0.72, 3.6], [0.72, 3.67], [0.12, 3.915], [-0.12, 3.915], [-0.72, 3.67]];
      m.sweep(p.shade(mat), "x", q, a, q, b, true);
      for (const s of [-1, 1]) for (const x of [a + 0.3, b - 0.3]) block(m, "under", x - 0.04, x + 0.04, 3.87, 3.93, ...side(s, 0.1, 0.17));
    }
  });
  m.scope("radiator mesh", () => {
    const [a, b] = [-7.83, -4.72], lo = 3.44;
    for (const s of [-1, 1]) {
      onRoofDecal(m, "mesh", s, rect(a, lo, b, CROWN), 0.003);
      const n = 13;
      for (let i = 0; i <= n; i++) { const x = a + ((b - a) * i) / n; onRoofDecal(m, "wire", s, rect(x - 0.012, lo, x + 0.012, CROWN), 0.005); }
      for (const y of [lo, 3.52, 3.6, 3.68, 3.76, 3.84]) onRoofDecal(m, "wire", s, rect(a, y, b, y + (y > 3.56 ? 0.007 : 0.012)), 0.007);
    }
  });
  m.scope("section joints", () => {
    const top = p.shade(p.roof[p.roof.length - 1]!.mats[0]!);
    for (const s of [-1, 1]) {
      for (const x of JOINTS) onRoofDecal(m, top, s, rect(x - 0.022, EAVES, x + 0.022, CROWN), 0.012);
      for (const x of [6.88, 5.95]) onRoofDecal(m, top, s, rect(x - 0.009, x > 6.5 ? 3.45 : EAVES, x + 0.009, CROWN), 0.008);
    }
  });
}

/** A lower-case glyph's advance over the character width. */
const NARROW: Record<string, number> = { i: 0.42, l: 0.42, t: 0.62, r: 0.72, f: 0.62, " ": 0.5, v: 0.6, F: 1.02, G: 1.08, B: 1.02, R: 1.05, W: 1.2 };
/** How far a glyph `w` wide moves the pen. */
export const advance = (c: string, w: number, weight: number): number => (NARROW[c] ?? 0.88) * w + weight * 0.55;
/** The character width at which `word` spans `span`. */
export const wordFit = (text: string, span: number, weight: number): number => (span - text.length * weight * 0.55) / [...text].reduce((a, c) => a + (NARROW[c] ?? 0.88), 0);
/** Lower-case lettering of heavy strokes: each glyph with its own advance, `h` high, leaning by `slant`. */
export function word(text: string, u: number, v: number, h: number, w: number, weight: number, slant: number, flip: boolean, align = 0.5): Pt[] {
  // the stroke font has no w: two joined v
  text = text.replace(/w/g, "vv");
  const adv = (c: string) => advance(c, w, weight), total = [...text].reduce((a, c) => a + adv(c), 0);
  let cu = -total * align;
  const out: Pt[] = [];
  for (const c of text) {
    // a narrow glyph stands in the middle of its cell, so it is drawn about its advance's middle
    const k = NARROW[c] ?? 0.88, cw = k > 1 ? w * k : w, x = cu + (adv(c) - cw) / 2;
    for (const [a, b] of strokeText(c, 0, 0, h, cw, 0, false, weight)) { const q = x + a + slant * b; out.push([u + (flip ? -q : q), v + b]); }
    cu += adv(c);
  }
  return out;
}

export function class66Body(m: MeshBuilder, p: Class66Paint, lettering: (m: MeshBuilder, s: -1 | 1) => void): void {
  walls(m, p);
  roof(m, p);
  for (const e of [1, -1]) m.scope(e > 0 ? "front end" : "rear end", () => cabEnd(m, p, e));
  for (const s of [-1, 1] as const) m.scope(s > 0 ? "right side" : "left side", () => { sideDetails(m, p, s); m.scope("lettering", () => lettering(m, s)); });
  roofGear(m, p);
}
