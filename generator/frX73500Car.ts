// The body of the X 73500 between its two cabs (frX73500Nose.ts), from the same fitted cameras
// (assets/sncf-x73500/SOURCES.md): the dark glazing joined into bands, the silver running up to the
// roof's blue edge, the louvres under it, the rounded fairings over the bogies, the roof. Every
// place along the car is d behind the front tip; the rear half mirrors the front (27.9 m tip to tip).

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { ngon } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import type { SliceBody } from "./sliceBody.ts";
import { sideDecal, sidePanel } from "./sliceBody.ts";
import { block } from "./vehicleParts.ts";
import { BAND, CREASE, HALF, JOIN, ROOF } from "./frX73500Nose.ts";

type At = (d: number) => number;
/** Tip to tip. */
export const TIP = 27.9;
/**
 * The body: half width, the crease at the floor, the side's lean up to the shoulder, the crown. The
 * low floor's foot tucks in under the crease; over the bogies the body ends just under it.
 */
export const BODY = { W: HALF, Y: CREASE, S: 2.95, C: 3.73, lean: 0.969, over: [0.862, 0.845] as Pt, low: [0.6, 0.38] as Pt } as const;
/** The body's low stretch between the bogies. */
const LOW: Pt = [6.92, TIP - 6.92];
/** The leaves: their span at the front end, sill and head, their glass. */
export const DOOR = { d: [8.81, 10.33] as Pt, y: [0.5, 2.92] as Pt, glass: [1.15, 2.86] as Pt } as const;
/** The panes over the bogie, and those of the low floor, meeting on thin joints. */
export const HIGH_PANES: Pt[] = [[3.78, 5.335], [5.355, 6.945]];
export const LOW_PANES: Pt[] = [[10.44, 12.29], [12.31, 13.94], [13.96, 15.59], [15.61, 17.46]];
export const LOW_BAND: Pt = [1.12, 2.905];
const mirrored = (p: Pt): Pt => [TIP - p[1], TIP - p[0]];
export const HIGH_ALL: Pt[] = [...HIGH_PANES, ...HIGH_PANES.map(mirrored).reverse()];
/** The dark bands the panes lie in: from the cab's joint to the second pane, from door to door. */
export const DARK: ReadonlyArray<readonly [Pt, Pt]> = [
  [[JOIN, 6.985], BAND], [[TIP - 6.985, TIP - JOIN], BAND], [[DOOR.d[1], TIP - DOOR.d[1]], LOW_BAND],
];
/** The underside by d behind the body's front end. */
export function undersideTable(i: 0 | 1): Pt[] {
  const [a, b] = [LOW[0] - JOIN, LOW[1] - JOIN], [h, l] = [BODY.over[i], BODY.low[i]];
  return [[0, h], [a, h], [a + 0.08, l], [b - 0.08, l], [b, h], [TIP - 2 * JOIN, h]];
}

/** The slices the body is lofted from: its section is the same along each stretch. */
export function plainStations(b: SliceBody): SliceBody {
  const [a, e] = [LOW[0] - JOIN, LOW[1] - JOIN];
  return { ...b, stations: [0, a, a + 0.08, b.length / 2, e - 0.08, e, b.length] };
}

const quad = (m: MeshBuilder, mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);

/** The fairing's outline over a bogie, [d, y]: tapered to the cab, rounded at its rear end. */
const FAIRING: Pt[] = [[3.52, 0.99], [3.56, 0.9], [3.74, 0.79], [4.05, 0.735], [6.45, 0.72], [6.66, 0.755], [6.78, 0.84], [6.79, 0.93], [6.7, 1.005], [6.5, 1.035], [3.75, 1.03]];
function fairing(m: MeshBuilder, X: At, s: number): void {
  const mid: Pt = [5.2, 0.88];
  const ring = (z: number, inset: number): Vec3[] => FAIRING.map((p): Vec3 => {
    const u = p[0] - mid[0], v = p[1] - mid[1], l = Math.hypot(u, v * 6);
    return [X(p[0] - (u / l) * inset * 1.4), p[1] - ((v * 6) / l) * inset, s * z];
  });
  const rings = [ring(1.3, 0), ring(1.465, 0), ring(1.492, 0.02), ring(1.505, 0.06)], n = FAIRING.length;
  for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < n; k++) {
    const j = (k + 1) % n, a = FAIRING[k]!, b = FAIRING[j]!, up = (a[1] + b[1]) / 2 - mid[1], back = (a[0] + b[0]) / 2 - mid[0];
    const out: Vec3 = [Math.sign(X(1) - X(0)) * (b[1] - a[1]) * Math.sign(back) * Math.sign(b[1] - a[1]), Math.sign(up) * Math.abs(b[0] - a[0]), s * [0, 0.6, 2.5][i]! * Math.hypot(b[0] - a[0], b[1] - a[1])];
    quad(m, "fairing", rings[i]![k]!, rings[i]![j]!, rings[i + 1]![j]!, rings[i + 1]![k]!, out);
  }
  const f = rings[3]!, pts: Vec3[] = [];
  for (let k = 1; k + 1 < n; k++) pts.push(f[0]!, f[k]!, f[k + 1]!);
  m.facets("fairing", pts, [0, 0, s]);
  // its inner face and the brackets on the body
  const g = rings[0]!, back: Vec3[] = [];
  for (let k = 1; k + 1 < n; k++) back.push(g[0]!, g[k]!, g[k + 1]!);
  m.facets("under", back, [0, 0, -s]);
}

/** A strip along the roof's section between two of its points, `proud` off it. */
function roofStrip(m: MeshBuilder, X: At, mat: string, s: number, d0: number, d1: number, a: Pt, b: Pt, proud: number): void {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), ny = (a[0] - b[0]) / l, nz = (b[1] - a[1]) / l;
  const v = (d: number, p: Pt): Vec3 => [X(d), p[1] + ny * proud, s * (p[0] + nz * proud)];
  quad(m, mat, v(d0, a), v(d1, a), v(d1, b), v(d0, b), [0, ny, s * nz]);
}

/** The livery's own parts of the body. */
export interface CarPaint {
  /** Fields on the silver, d behind the front tip; drawn at both ends. */
  fields: ReadonlyArray<{ mat: string; d: Pt; y: Pt }>;
  /** Fields on the slope between the glazing and the roof's edge. */
  slope: ReadonlyArray<{ mat: string; d: Pt }>;
  /** The box on the cab's crown, or the fin aerial in its place. */
  crownBox: boolean;
  marks: (m: MeshBuilder, sb: SliceBody, X: At, s: number) => void;
}

/** The body's fittings, X the place of d behind the body's front end. */
export function carFittings(m: MeshBuilder, sb: SliceBody, XB: At, paint: CarPaint): void {
  const X: At = (d) => XB(d - JOIN);
  const slopeFoot: Pt = [BODY.W * BODY.lean, BODY.S];
  for (const s of [1, -1]) m.scope(s > 0 ? "right fittings" : "left fittings", () => {
    m.scope("glazing bands", () => {
      for (const [d, y] of DARK) sideDecal(m, sb, XB, s, "bandDark", tris(d[0] - JOIN, d[1] - JOIN, y[0], y[1]), 0.003);
    });
    m.scope("paint", () => {
      for (const f of paint.fields) for (const d of [f.d, mirrored(f.d)]) sideDecal(m, sb, XB, s, f.mat, tris(d[0] - JOIN, d[1] - JOIN, f.y[0], f.y[1]), 0.003);
      for (const f of paint.slope) for (const d of [f.d, mirrored(f.d)]) { roofStrip(m, X, f.mat, s, d[0], d[1], slopeFoot, ROOF[0]!, 0.006); roofStrip(m, X, f.mat, s, d[0], d[1], ROOF[0]!, ROOF[1]!, 0.006); }
    });
    m.scope("roof edge", () => {
      // the side's silver runs on up the slope, the blue along the roof's round
      const rear = TIP - JOIN;
      roofStrip(m, X, "silver", s, JOIN, rear, slopeFoot, ROOF[0]!, 0.003);
      roofStrip(m, X, "silver", s, JOIN, rear, ROOF[0]!, ROOF[1]!, 0.003);
      roofStrip(m, X, "blue", s, JOIN, rear, ROOF[1]!, ROOF[2]!, 0.003);
      roofStrip(m, X, "blue", s, JOIN, rear, ROOF[2]!, ROOF[3]!, 0.003);
      roofStrip(m, X, "blue", s, JOIN, rear, ROOF[3]!, ROOF[4]!, 0.003);
    });
    m.scope("cantrail louvres", () => {
      const at = (y: number): Pt => { const t = (y - 3.1) / 0.34; return [1.385 - 0.062 * t, y]; }, [a, b] = [7.55, TIP - 7.55];
      roofStrip(m, X, "grille", s, a, b, at(3.105), at(3.39), 0.008);
      for (let i = 0; i < 6; i++) roofStrip(m, X, "louvre", s, a, b, at(3.108 + i * 0.049), at(3.134 + i * 0.049), 0.02);
    });
    m.scope("beside the doors", () => {
      for (const front of [true, false]) {
        const at = (d: Pt): Pt => { const p = front ? d : mirrored(d); return [p[0] - JOIN, p[1] - JOIN]; };
        const dd = at([7.53, 8.55]);
        sidePanel(m, sb, XB, s, "seamDark", dd[0], dd[1], 2.5, 2.65, 0.004, 0.004);
        sidePanel(m, sb, XB, s, "display", dd[0] + 0.02, dd[1] - 0.02, 2.52, 2.63, 0.009, 0.004);
        // the door button's post
        const b = at([8.66, 8.72]);
        sidePanel(m, sb, XB, s, "maskBlack", b[0], b[1], 1.62, 1.84, 0.006, 0.004);
        if (s < 0 && front) continue;
        const g = at([7.5, 8.45]);
        sidePanel(m, sb, XB, s, "slotGrey", g[0], g[1], 1.29, 1.61, 0.004, 0.004);
        for (let i = 0; i < 6; i++) sidePanel(m, sb, XB, s, "silver", g[0] + 0.03, g[1] - 0.03, 1.305 + i * 0.05, 1.337 + i * 0.05, 0.012, 0.006);
      }
    });
    m.scope("seams", () => {
      // the door's joints run on down through the foot; a hatch behind each cab
      for (const d of [...DOOR.d, ...DOOR.d.map((q) => TIP - q)]) sideDecal(m, sb, XB, s, "seamDark", tris(d - JOIN - 0.008, d - JOIN + 0.008, 2.925, 2.94), 0.004);
      for (const d of [3.72, TIP - 3.96]) for (const r of [[d, d + 0.24, 1.33, 1.342], [d, d + 0.24, 1.568, 1.58], [d, d + 0.012, 1.342, 1.568], [d + 0.228, d + 0.24, 1.342, 1.568]] as const) sideDecal(m, sb, XB, s, "seamDark", tris(r[0] - JOIN, r[1] - JOIN, r[2], r[3]), 0.004);
    });
    m.scope("door edges", () => {
      // the bright edge where each door meets the panes between the two
      for (const d of [DOOR.d[1] + 0.022, TIP - DOOR.d[1] - 0.05]) sideDecal(m, sb, XB, s, "paneEdge", tris(d - JOIN, d - JOIN + 0.028, LOW_BAND[0] + 0.01, 2.9), 0.012);
    });
    m.scope("door steps", () => {
      for (const d of [DOOR.d, mirrored(DOOR.d)]) block(m, "stepLight", X(d[1] - 0.05), X(d[0] + 0.05), 0.462, 0.492, Math.min(s * 1.2, s * 1.37), Math.max(s * 1.2, s * 1.37));
    });
    m.scope("bogie fairings", () => { fairing(m, X, s); fairing(m, (d) => X(TIP - d), s); });
    m.scope("marks", () => paint.marks(m, sb, XB, s));
  });
  m.scope("roof", () => roof(m, X, paint));
}
/** A rectangle's two triangles. */
export const tris = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y0], [d1, y1], [d0, y1]];

/** The roof: flush covers over the engine cooling and the air conditioning, the exhaust and the box on each cab. */
function roof(m: MeshBuilder, X: At, paint: CarPaint): void {
  for (const e of [1, -1]) {
    const x = (d: number): number => X(e > 0 ? d : TIP - d);
    const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(x(d0), x(d1)), Math.max(x(d0), x(d1)), y0, y1, Math.min(e * z0, e * z1), Math.max(e * z0, e * z1));
    m.scope("exhaust", () => {
      // the pipe stands on the cab's roof on the driver's right
      const at = (r: number): Array<[number, number]> => ngon(12, r, 0, x(3.32), e * 1.0);
      m.prism("exhaustPipe", at(0.08), 3.56, 3.8);
      m.prism("recessDark", at(0.06), 3.8, 3.803);
      m.emit("smoke", [x(3.32), 3.8, e * 1.0], 0.06);
    });
    m.scope("crown", () => {
      if (paint.crownBox) { cube("roofBrown", 3.12, 3.38, 3.7, 3.77, -0.2, 0.05); cube("roofBrown", 3.16, 3.34, 3.77, 3.82, -0.15, 0.0); }
      else m.loft("roofG", [[x(3.05), 0.012], [x(3.25), 0.012], [x(3.25), -0.012], [x(3.05), -0.012]], 3.71, [[x(3.16), 0.006], [x(3.22), 0.006], [x(3.22), -0.006], [x(3.16), -0.006]], 3.86);
    });
    m.scope("engine cooling", () => {
      // over the raised floor: the radiators' frame with its two fans
      cube("roofCase", 4.3, 6.9, 3.6, 3.765, -0.62, 0.62);
      for (const d of [4.95, 6.25]) {
        const ring = (r: number): Array<[number, number]> => ngon(12, r, 0, x(d), 0);
        m.prism("grille", ring(0.46), 3.765, 3.772);
        m.prism("roofCase", ring(0.14), 3.772, 3.782);
        for (let k = 0; k < 3; k++) { const a = (k * Math.PI) / 3; m.rod("roofCase", [x(d) - 0.45 * Math.cos(a), 3.775, -0.45 * Math.sin(a)], [x(d) + 0.45 * Math.cos(a), 3.775, 0.45 * Math.sin(a)], 0.012, 4); }
      }
      cube("blue", 7.15, 8.05, 3.6, 3.748, -0.5, 0.5);
    });
  }
  m.scope("air conditioning", () => {
    for (const [d0, d1] of [[8.6, 11.4], [16.5, 19.3]] as const) {
      block(m, "roofCase", X(d1), X(d0), 3.6, 3.765, -0.6, 0.6);
      for (let i = 0; i < 4; i++) { const a = d0 + 0.2 + i * 0.62; block(m, "grille", X(a + 0.5), X(a), 3.764, 3.77, -0.45, 0.45); }
    }
    block(m, "blue", X(15.6), X(12.3), 3.6, 3.75, -0.42, 0.42);
    // cross ribs where the roof's panels meet
    for (const d of [7.1, 8.3, 11.8, TIP - 11.8, TIP - 8.3, TIP - 7.1]) block(m, "roofRib", X(d + 0.03), X(d - 0.03), 3.6, 3.742, -0.68, 0.68);
  });
}
