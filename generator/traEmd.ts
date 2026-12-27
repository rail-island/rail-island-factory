// What the Taiwan Railway's two EMD export diesels share: the R20 (G12, traR20.ts) and the R100 (G22U, traR100.ts).
// The paint, the striped end plates with their ploughs, the coupler, the rails and steps, the three-axle A1A truck with
// its smaller idler wheels, the TRA emblem and the fittings a hood carries. Each engine draws its own hoods, cab, nose
// and ends with the shell below; nothing here knows which of the two it serves.
// Metres, +X toward the cab end, +Z right, wheel contact at y = 0. See docs/models/tra-emd.md.

import { MeshBuilder, ngon } from "./meshBuilder.ts";
import type { MaterialSpec, Vec3 } from "./meshCore.ts";
import type { Band } from "./cd163.ts";
import { block, extrude, paint, plate, side } from "./dieselParts.ts";
import { polygon } from "./geEs44Parts.ts";
import { US_PALETTE, decalZ } from "./usHoodKit.ts";
import { boldText, flat, rounded } from "./usSd40Parts.ts";
import { matAt, type UV } from "./usGp9Parts.ts";

export const SIDES = [-1, 1] as const;

/** The paint both engines wear: TRA's orange with the white band, grey roof, black running gear. */
export const TRA_PALETTE: Record<string, MaterialSpec> = {
  ...US_PALETTE,
  orange: paint("#d34d20", 0.45),
  orangeSeam: paint("#8f3014", 0.6),
  whitePaint: paint("#eceae4", 0.45),
  roofGrey: paint("#777c82", 0.7),
  roofSeam: paint("#4b4f54", 0.8),
  frameBlack: paint("#202123", 0.8),
  truckBlack: paint("#2b2c2e", 0.85),
  hazardYellow: paint("#edb01c", 0.5),
  railWhite: paint("#e6e4dc", 0.5),
  boardBlack: paint("#191a1b", 0.45),
  labelYellow: paint("#f0bc18", 0.5),
  labelRed: paint("#c0301c", 0.5),
  ploughGrey: paint("#3b3e44", 0.75),
  louvre: paint("#3d1f15", 0.85),
  knuckle: paint("#303236", 0.8),
  recess: paint("#5e2110", 0.8),
  markerLens: { color: "#3a1512", metallic: 0.1, roughness: 0.25, lamp: { role: "tail" } },
};

/** a..b measured outward along end e, as an ascending x span. */
export const span = (e: number, a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);

const fan = (pts: readonly Vec3[]): Vec3[] => {
  const out: Vec3[] = [];
  for (let i = 1; i + 1 < pts.length; i++) out.push(pts[0]!, pts[i]!, pts[i + 1]!);
  return out;
};

/** The part of a convex outline where lo <= f(p) <= hi, f linear. */
export function between(poly: readonly UV[], f: (p: UV) => number, lo: number, hi: number): UV[] {
  let ring: UV[] = [...poly];
  for (const [limit, sign] of [[lo, 1], [hi, -1]] as const) {
    const out: UV[] = [];
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i]!, b = ring[(i + 1) % ring.length]!;
      const fa = sign * (f(a) - limit), fb = sign * (f(b) - limit);
      if (fa >= 0) out.push(a);
      if ((fa > 0 && fb < 0) || (fa < 0 && fb > 0)) {
        const t = fa / (fa - fb);
        out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
    }
    ring = out;
  }
  return ring;
}

/** A bent round rail through `pts`: its six-sided rings lie in the planes halving its bends, so it is closed all along. */
export function rail(m: MeshBuilder, mat: string, pts: readonly Vec3[], r = 0.02): void {
  const n = pts.length, N = 6, rings: Vec3[][] = [];
  const unit = (a: Vec3, b: Vec3): Vec3 => { const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l]; };
  const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const first = unit(pts[0]!, pts[1]!);
  const up: Vec3 = Math.abs(first[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
  const u0 = cross(first, up), l0 = Math.hypot(u0[0], u0[1], u0[2]), u: Vec3 = [u0[0] / l0, u0[1] / l0, u0[2] / l0], v = cross(first, u);
  let ring = Array.from({ length: N }, (_, i): Vec3 => {
    const a = (Math.PI * 2 * i) / N, c = r * Math.cos(a), s = r * Math.sin(a);
    return [pts[0]![0] + c * u[0] + s * v[0], pts[0]![1] + c * u[1] + s * v[1], pts[0]![2] + c * u[2] + s * v[2]];
  });
  rings.push(ring);
  for (let i = 1; i < n; i++) {
    // each corner of the last ring runs along its leg to the plane at the next point
    const d = unit(pts[i - 1]!, pts[i]!), next = i + 1 < n ? unit(pts[i]!, pts[i + 1]!) : d;
    const plane: Vec3 = [d[0] + next[0], d[1] + next[1], d[2] + next[2]], k = dot(d, plane), at = pts[i]!;
    ring = ring.map((p): Vec3 => {
      const t = dot([at[0] - p[0], at[1] - p[1], at[2] - p[2]], plane) / k;
      return [p[0] + d[0] * t, p[1] + d[1] * t, p[2] + d[2] * t];
    });
    rings.push(ring);
  }
  for (let i = 0; i + 1 < rings.length; i++)
    for (let j = 0; j < N; j++) {
      const a = rings[i]![j]!, b = rings[i]![(j + 1) % N]!, c = rings[i + 1]![(j + 1) % N]!, d = rings[i + 1]![j]!;
      m.tri(mat, a, b, c);
      m.tri(mat, a, c, d);
    }
  for (let j = 1; j + 1 < N; j++) {
    m.tri(mat, rings[0]![0]!, rings[0]![j + 1]!, rings[0]![j]!);
    m.tri(mat, rings[n - 1]![0]!, rings[n - 1]![j]!, rings[n - 1]![j + 1]!);
  }
}

// ---------------------------------------------------------------------------
// A hood: upright walls round a plan with rounded corners and a bowed or pointed end, a rolled roof edge, a roof

/** One level of an end's face: its foremost line at height y0 .. y1 stands `bow` ahead of its corners on the centre line. */
export interface HoodLevel { y0: number; y1: number; bow: number }

export interface HoodSpec {
  /** The end it faces, and the cab wall it starts from. */
  e: number;
  xa: number;
  /** |x| of the end's corners, half the width, the plan's corner radius. */
  xe: number;
  half: number;
  corner: number;
  /** The walls' levels, bottom first; the last one ends at the shoulder, where the roof edge begins. */
  levels: readonly HoodLevel[];
  /** The bow is a point on the centre line (a prow) instead of an arc. */
  prow?: boolean;
  /** The roof's edge over the shoulder: [inset of the side, inset of the end, height]. */
  edge: ReadonlyArray<readonly [number, number, number]>;
  /** The roof's highest line. */
  crown: number;
  /** The roof falls this much a metre toward the end. */
  fall?: number;
  sideBands: readonly Band[];
  /** The rounded corners' paint, and the end's own. */
  cornerBands: readonly Band[];
  endBands: readonly Band[];
  roof: string;
  /** The section over the shoulders closed at the cab, where it stands out of the cab's sloping roof. */
  closed?: boolean;
  /** Above these heights the walls and the edge wear the roof's paint. */
  roofFromSide: number;
  roofFromEnd: number;
}

interface PlanPoint { x: number; z: number }

const FACE_STEPS = 4;

/** The right half of the plan: along the side (0), round the corner (1 .. 5, in the side's paint), across the end to the centre line. */
function plan(h: HoodSpec, inSide: number, inEnd: number, bow: number): PlanPoint[] {
  const rx = Math.max(h.corner - inEnd, 0.004), rz = Math.max(h.corner - inSide, 0.004);
  const cx = h.xe - inEnd - rx, cz = h.half - inSide - rz, out: PlanPoint[] = [{ x: h.e * h.xa, z: h.half - inSide }];
  for (let i = 0; i <= 4; i++) {
    const t = (Math.PI / 2) * (i / 4);
    out.push({ x: h.e * (cx + rx * Math.sin(t)), z: cz + rz * Math.cos(t) });
  }
  const steps = h.prow ? 1 : bow > 0 ? FACE_STEPS : 1;
  for (let k = 1; k <= steps; k++) {
    const u = 1 - k / steps;
    out.push({ x: h.e * (h.xe - inEnd + bow * (h.prow ? 1 - u : 1 - u * u)), z: cz * u });
  }
  return out;
}

/** A band x0..x1 lying on the hood's shoulder and roof edge on side s, `off` proud, from height y0 up: a joint's cover, an opening. */
export function overEdge(m: MeshBuilder, mat: string, h: HoodSpec, s: number, x0: number, x1: number, y0: number, off: number, toCrown: boolean): void {
  const shoulder = h.levels[h.levels.length - 1]!.y1;
  const line: UV[] = [[h.half, y0], [h.half, shoulder], ...h.edge.map((p): UV => [h.half - p[0], p[2]])];
  if (toCrown) line.push([(h.half - h.edge[h.edge.length - 1]![0]) * 0.45, h.crown]);
  for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i]!, b = line[i + 1]!, up = i === 0 ? 0 : off;
    const at = (x: number, p: UV, y: number): Vec3 => [x, p[1] + y, s * (p[0] + off)];
    m.facets(mat, fan([at(x0, a, up), at(x1, a, up), at(x1, b, off), at(x0, b, off)]), [0, a[0] - b[0], s * (b[1] - a[1])]);
  }
}

/** x of an end's face at z on the level `bow`, and the z where its flat facets meet. */
export interface Face { e: number; at: (z: number) => number; cuts: readonly number[] }
export function hoodFace(h: HoodSpec, bow: number): Face {
  const pts = plan(h, 0, 0, bow).slice(5);
  const at = (z: number): number => {
    const a = Math.abs(z);
    for (let i = 0; i + 1 < pts.length; i++) {
      const p = pts[i]!, q = pts[i + 1]!;
      if (a >= q.z - 1e-9 && a <= p.z + 1e-9) return q.x + ((p.x - q.x) * (a - q.z)) / Math.max(1e-9, p.z - q.z);
    }
    return pts[0]!.x;
  };
  const cuts: number[] = [];
  for (const p of pts) if (p.z > 1e-6) cuts.push(-p.z, p.z);
  cuts.push(0);
  return { e: h.e, at, cuts: cuts.sort((a, b) => a - b) };
}
/** A flat end wall at x = e * xf. */
export const flatFace = (e: number, xf: number): Face => ({ e, at: () => e * xf, cuts: [] });

export function hoodShell(m: MeshBuilder, h: HoodSpec): void {
  const shoulder = h.levels[h.levels.length - 1]!.y1, bowTop = h.levels[h.levels.length - 1]!.bow;
  const lift = (p: PlanPoint, y: number): number => (y >= shoulder - 1e-9 ? y + (h.fall ?? 0) * (h.xe - Math.abs(p.x)) : y);
  // i counts the plan's stretches: the side, the corner's four, the face's
  const paintOf = (i: number, y: number): string => (y > (i >= 5 ? h.roofFromEnd : h.roofFromSide) ? h.roof : matAt(i >= 5 ? h.endBands : i > 0 ? h.cornerBands : h.sideBands, y));
  const strip = (lo: readonly PlanPoint[], y0: number, hi: readonly PlanPoint[], y1: number) => {
    for (const s of SIDES)
      for (let i = 0; i + 1 < lo.length; i++) {
        const a = lo[i]!, b = lo[i + 1]!, c = hi[i + 1]!, d = hi[i]!;
        const n: Vec3 = [Math.abs(b.z - a.z) * h.e, 0.02, s * Math.abs(b.x - a.x)];
        m.facets(paintOf(i, (y0 + y1) / 2), fan([[a.x, lift(a, y0), s * a.z], [b.x, lift(b, y0), s * b.z], [c.x, lift(c, y1), s * c.z], [d.x, lift(d, y1), s * d.z]]), n);
      }
  };
  m.scope("walls", () => {
    const paints = [h.roofFromSide, h.roofFromEnd, ...h.sideBands.map((b) => b[0]), ...h.cornerBands.map((b) => b[0]), ...h.endBands.map((b) => b[0])];
    h.levels.forEach((l, k) => {
      const ring = plan(h, 0, 0, l.bow);
      const ys = [l.y0, ...[...new Set(paints)].filter((y) => y > l.y0 + 1e-6 && y < l.y1 - 1e-6).sort((a, b) => a - b), l.y1];
      for (let i = 0; i + 1 < ys.length; i++) strip(ring, ys[i]!, ring, ys[i + 1]!);
      const next = h.levels[k + 1];
      if (!next || Math.abs(next.bow - l.bow) < 1e-6) return;
      // the ledge under the level that stands further out
      const up = plan(h, 0, 0, next.bow), out = next.bow > l.bow;
      for (const s of SIDES)
        for (let i = 5; i + 1 < ring.length; i++)
          m.facets(matAt(h.endBands, l.y1), fan([[ring[i]!.x, l.y1, s * ring[i]!.z], [ring[i + 1]!.x, l.y1, s * ring[i + 1]!.z], [up[i + 1]!.x, l.y1, s * up[i + 1]!.z], [up[i]!.x, l.y1, s * up[i]!.z]]), [0, out ? -1 : 1, 0]);
    });
  });
  m.scope("roof edge", () => {
    let lo = plan(h, 0, 0, bowTop), y0 = shoulder;
    for (const [a, b, y1] of h.edge) {
      const hi = plan(h, a, b, bowTop);
      strip(lo, y0, hi, y1);
      lo = hi;
      y0 = y1;
    }
  });
  if (h.closed)
    m.scope("cab end", () => {
      const pts: UV[] = [[h.half, shoulder - 0.35], [h.half, shoulder], ...h.edge.map((p): UV => [h.half - p[0], p[2]])];
      polygon(m, h.roof, [...pts, ...[...pts].reverse().map((p): UV => [-p[0], p[1]])].map(([z, y]): Vec3 => [h.e * h.xa, y, z]), [-h.e, 0, 0]);
    });
  m.scope("roof", () => {
    const last = h.edge[h.edge.length - 1]!, rim = plan(h, last[0], last[1], bowTop), n = rim.length - 1;
    const at = (q: PlanPoint, k: number): Vec3 => [q.x, lift(q, k < 0.9 ? h.crown : last[2]), k * q.z];
    for (const s of SIDES)
      for (let i = 0; i < n; i++) {
        const a = rim[i]!, b = rim[i + 1]!, mir = (p: Vec3): Vec3 => [p[0], p[1], s * p[2]];
        m.facets(h.roof, fan([at(a, 1), at(b, 1), at(b, 0.45), at(a, 0.45)].map(mir)), [0, 1, 0]);
        m.facets(h.roof, fan([at(a, 0.45), at(b, 0.45), at(b, 0), at(a, 0)].map(mir)), [0, 1, 0]);
      }
  });
}

/** Loose triangles (z, y) laid `off` proud of an end's face, cut where its facets meet. */
export function faceFacets(m: MeshBuilder, mat: string, f: Face, tris: readonly UV[], off = 0.004): void {
  const out: Vec3[] = [], levels = [-9, ...f.cuts, 9];
  for (let i = 0; i + 2 < tris.length; i += 3) {
    const tri = [tris[i]!, tris[i + 1]!, tris[i + 2]!];
    for (let k = 0; k + 1 < levels.length; k++) {
      const part = between(tri, (p) => p[0], levels[k]!, levels[k + 1]!);
      if (part.length > 2) out.push(...fan(part.map(([z, y]): Vec3 => [f.at(z) + f.e * off, y, z])));
    }
  }
  m.facets(mat, out, [f.e, 0, 0]);
}
/** A polygon in (z, y) on an end's face. */
export const facePoly = (m: MeshBuilder, mat: string, f: Face, pts: readonly UV[], off = 0.004): void => faceFacets(m, mat, f, flat(pts), off);
/** Text on an end's face, read from outside, centred at (zc, y0 + h / 2). */
export const faceText = (m: MeshBuilder, mat: string, f: Face, text: string, zc: number, y0: number, h: number, w: number, gap: number, pen: number, off: number): void =>
  faceFacets(m, mat, f, boldText(text, h, w, gap, pen).map(([u, v]): UV => [zc - f.e * u, y0 + v]), off);

/** The strip between two edges with the same number of points, as loose triangles. */
export function ribbon(top: readonly UV[], bottom: readonly UV[]): UV[] {
  const out: UV[] = [];
  for (let i = 0; i + 1 < top.length; i++) out.push(bottom[i]!, bottom[i + 1]!, top[i + 1]!, bottom[i]!, top[i + 1]!, top[i]!);
  return out;
}
/** Loose triangles in (x, y) on the side wall z = s * zw. */
export const wallFacets = (m: MeshBuilder, mat: string, s: number, zw: number, tris: readonly UV[]): void =>
  m.facets(mat, tris.map(([x, y]): Vec3 => [x, y, s * zw]), [0, 0, s]);

// ---------------------------------------------------------------------------
// The emblem and the number under it

/** Half of the rail's section in the emblem's middle, in its radius: head, web, foot. */
const RAIL: readonly UV[] = [[0, 0.71], [0.14, 0.7], [0.29, 0.65], [0.29, 0.45], [0.12, 0.35], [0.085, 0.28], [0.085, -0.35], [0.13, -0.41], [0.56, -0.54], [0.57, -0.61], [0, -0.61]];

/** The Taiwan Railway's emblem, a rail's section in a ring cut across its middle, as loose triangles round (0, 0). */
export function traEmblem(r: number): UV[] {
  const out: UV[] = [], inner = 0.795, n = 10;
  const arcs = (a0: number, a1: number) => {
    for (let i = 0; i < n; i++) {
      const p = a0 + ((a1 - a0) * i) / n, q = a0 + ((a1 - a0) * (i + 1)) / n;
      const at = (k: number, a: number): UV => [k * Math.cos(a), k * Math.sin(a)];
      out.push(at(1, p), at(1, q), at(inner, q), at(1, p), at(inner, q), at(inner, p));
    }
  };
  const rad = Math.PI / 180;
  arcs(4.5 * rad, 84.5 * rad);
  arcs(95.5 * rad, 175.5 * rad);
  arcs(-4.5 * rad, -90 * rad);
  arcs(-90 * rad, -175.5 * rad);
  // the two bars along the cut, either side of the web
  for (const s of SIDES)
    for (const [y0, y1] of [[0.079, 0.25], [-0.25, -0.079]] as const) out.push(...ribbon([[s * 0.085, y1], [s * 0.76, y1]], [[s * 0.085, y0], [s * 0.79, y0]]));
  out.push(...flat([...RAIL, ...[...RAIL].reverse().filter((p) => p[0] > 0).map((p): UV => [-p[0], p[1]])]));
  return out.map(([u, v]): UV => [u * r, v * r]);
}

/** The emblem and the running number on the cab's side. */
export function cabMarks(m: MeshBuilder, s: number, zw: number, x: number, yc: number, r: number, text: string, y0: number, h: number, w: number, gap: number): void {
  m.scope("emblem", () => wallFacets(m, "whitePaint", s, zw, traEmblem(r).map(([u, v]): UV => [x + s * u, yc + v])));
  m.scope("number", () => wallFacets(m, "whitePaint", s, zw, boldText(text, h, w, gap, h * 0.2).map(([u, v]): UV => [x + s * u, y0 + v])));
}

// ---------------------------------------------------------------------------
// Fittings

/** A number board on an end: the rubber round it, the black plate, the figures. */
export function numberBoard(m: MeshBuilder, f: Face, zc: number, yc: number, w: number, h: number, text: string, digit: number): void {
  facePoly(m, "rubber", f, rounded(zc - w / 2, zc + w / 2, yc - h / 2, yc + h / 2, h * 0.36, 3), 0.004);
  facePoly(m, "boardBlack", f, rounded(zc - w / 2 + 0.022, zc + w / 2 - 0.022, yc - h / 2 + 0.022, yc + h / 2 - 0.022, h * 0.28, 3), 0.008);
  faceText(m, "whitePaint", f, text, zc, yc - digit / 2, digit, digit * 0.6, digit * 0.16, digit * 0.2, 0.012);
}

/** Twin sealed headlights one over the other in their rounded housing. */
export function headlights(m: MeshBuilder, e: number, x: number, ys: readonly number[], r: number, half: number): void {
  const y0 = Math.min(...ys) - r - 0.045, y1 = Math.max(...ys) + r + 0.045;
  extrude(m, "orange", "x", rounded(-half, half, y0, y1, half * 0.7, 3).map(([z, y]): [number, number] => [z, y]), span(e, x - 0.12, x));
  for (const y of ys) {
    extrude(m, "orangeSeam", "x", ngon(14, r + 0.018, 0, 0, y), span(e, x - 0.01, x + 0.012));
    extrude(m, "steel", "x", ngon(14, r, 0, 0, y), span(e, x, x + 0.03));
    polygon(m, "lampHead", ngon(14, r * 0.84, 0, 0, y).map(([z, v]): Vec3 => [e * (x + 0.034), v, z]), [e, 0, 0]);
  }
}

/** A round lamp with a dark lens on an end's face. */
export function marker(m: MeshBuilder, e: number, x: number, z: number, y: number, r: number, proud: number, rim: string): void {
  extrude(m, rim, "x", ngon(12, r * 1.25, 0, z, y), span(e, x - 0.02, x + proud * 0.35));
  extrude(m, rim, "x", ngon(12, r, 0, z, y), span(e, x + proud * 0.35, x + proud));
  polygon(m, "markerLens", ngon(10, r * 0.72, 0, z, y).map(([w, v]): Vec3 => [e * (x + proud + 0.004), v, w]), [e, 0, 0]);
}

/** The R20's marker lamp: a barrel turned a little outward on a square foot, a dark lens at its mouth. */
export function cantedMarker(m: MeshBuilder, e: number, x: number, s: number, z: number, y: number): void {
  const a: Vec3 = [e * (x - 0.06), y, s * (z - 0.1)], b: Vec3 = [e * (x + 0.15), y, s * z];
  const l = Math.hypot(b[0] - a[0], b[2] - a[2]), n: Vec3 = [(b[0] - a[0]) / l, 0, (b[2] - a[2]) / l];
  const face = [...span(e, x - 0.06, x + 0.02)] as [number, number];
  block(m, "orange", face[0], face[1], y - 0.105, y + 0.105, ...side(s, z - 0.21, z + 0.1));
  m.rod("orange", a, b, 0.1, 12);
  const disc = (r: number, off: number): Vec3[] => ngon(12, r, 0, 0, 0).map(([u, v]): Vec3 => [b[0] + n[0] * off - n[2] * u, y + v, b[2] + n[2] * off + n[0] * u]);
  polygon(m, "orangeSeam", disc(0.09, 0.004), n);
  polygon(m, "markerLens", disc(0.074, 0.008), n);
}

/** The yellow high-voltage label the engines carry under the overhead line: the red bolt on it. */
export function label(m: MeshBuilder, f: Face, zc: number, y0: number, w: number, h: number, off = 0.004): void {
  facePoly(m, "labelYellow", f, [[zc - w / 2, y0], [zc + w / 2, y0], [zc + w / 2, y0 + h], [zc - w / 2, y0 + h]], off);
  const at = (u: number, v: number): UV => [zc - f.e * u * w, y0 + v * h];
  facePoly(m, "labelRed", f, [at(0.12, 0.82), at(-0.26, 0.48), at(0.04, 0.5), at(-0.18, 0.2), at(0.28, 0.58), at(-0.02, 0.56)], off + 0.004);
}

/** Door latches: a small dark box in the wall at each (x, y). */
export function latches(m: MeshBuilder, s: number, zw: number, at: ReadonlyArray<readonly [number, number]>): void {
  for (const [x, y] of at) {
    decalZ(m, "orangeSeam", s * (zw + 0.004), s, x - 0.035, x + 0.035, y - 0.055, y + 0.055);
    decalZ(m, "black", s * (zw + 0.008), s, x - 0.02, x + 0.02, y - 0.035, y + 0.03);
  }
}

/** Upright joints between a hood's doors, a hinge pair at each. */
export function doorSeams(m: MeshBuilder, s: number, zw: number, xs: readonly number[], y0: number, y1: number, mat = "orangeSeam"): void {
  for (const x of xs) decalZ(m, mat, s * (zw + 0.004), s, x - 0.006, x + 0.006, y0, y1);
}

/** A wire screen on a side wall: a dark opening, wires both ways, an upright post at each of `posts`. */
export function wireScreen(m: MeshBuilder, frame: string, s: number, zw: number, x0: number, x1: number, y0: number, y1: number, nx: number, ny: number, posts: readonly number[] = []): void {
  decalZ(m, frame, s * (zw + 0.004), s, x0 - 0.03, x1 + 0.03, y0 - 0.03, y1 + 0.03);
  decalZ(m, "louvre", s * (zw + 0.008), s, x0, x1, y0, y1);
  for (let i = 1; i < nx; i++) decalZ(m, frame, s * (zw + 0.012), s, x0 + ((x1 - x0) * i) / nx - 0.007, x0 + ((x1 - x0) * i) / nx + 0.007, y0, y1);
  for (let i = 1; i < ny; i++) decalZ(m, frame, s * (zw + 0.016), s, x0, x1, y0 + ((y1 - y0) * i) / ny - 0.006, y0 + ((y1 - y0) * i) / ny + 0.006);
  for (const x of posts) decalZ(m, frame, s * (zw + 0.02), s, x - 0.022, x + 0.022, y0 - 0.03, y1 + 0.03);
}

/** The handbrake in its tall recess: the back plate, the lever's case, the lever and the chain. */
export function handbrake(m: MeshBuilder, s: number, zw: number, x0: number, x1: number, y0: number, y1: number): void {
  const xm = (x0 + x1) / 2, h = y1 - y0;
  m.scope("handbrake", () => {
    decalZ(m, "recess", s * (zw + 0.016), s, x0, x1, y0, y1);
    block(m, "orange", xm - 0.02, xm + 0.09, y0 + h * 0.52, y0 + h * 0.8, ...side(s, zw - 0.02, zw + 0.1));
    extrude(m, "orange", "z", ngon(10, 0.085, 0, xm + 0.035, y0 + h * 0.8), side(s, zw - 0.02, zw + 0.1));
    block(m, "orange", xm - 0.1, xm - 0.06, y0 + h * 0.2, y0 + h * 0.62, ...side(s, zw, zw + 0.05));
    block(m, "black", xm - 0.005, xm + 0.03, y0 + 0.02, y0 + h * 0.52, ...side(s, zw, zw + 0.045));
  });
}

/** A trumpet horn along x from its mount at x0 to its mouth at x1. */
export function trumpet(m: MeshBuilder, mat: string, x0: number, x1: number, y: number, z: number, r: number, zFoot: number): void {
  const d = x1 - x0, at = (t: number): number => x0 + d * t;
  let last = 0;
  for (const [t, k] of [[0.45, 0.34], [0.72, 0.52], [0.9, 0.78], [1, 1]] as const) {
    const a = ngon(12, r * (last === 0 ? 0.2 : last === 0.45 ? 0.34 : last === 0.72 ? 0.52 : 0.78), 0, z, y), b = ngon(12, r * k, 0, z, y);
    m.sweep(mat, "x", d > 0 ? a : b, d > 0 ? at(last) : at(t), d > 0 ? b : a, d > 0 ? at(t) : at(last), false);
    last = t;
  }
  const dir = Math.sign(d);
  polygon(m, mat === "roofGrey" ? "black" : "orangeSeam", ngon(12, r, 0, z, y).map(([w, v]): Vec3 => [x1, v, w]), [dir, 0, 0]);
  polygon(m, mat, ngon(12, r * 0.2, 0, z, y).map(([w, v]): Vec3 => [x0, v, w]), [-dir, 0, 0]);
  m.rod(mat, [at(0.08), y, z], [at(0.08), y - 0.02, zFoot], 0.025, 6);
}

// ---------------------------------------------------------------------------
// The frame: deck, side sills, striped end plates, ploughs, couplers, steps

export interface FrameSpec {
  /** |x| of the end plates' faces and of the coupler faces. */
  end: number;
  coupler: number;
  couplerY: number;
  /** Half the end plates' width and their top. */
  plateHalf: number;
  plateTop: number;
  /** The plate's lower corners: [half width at the foot, foot, height where the cut begins]. */
  plateFoot: readonly [number, number, number];
  deck: number;
  sillHalf: number;
  /** The side sill's lower edge from the middle outward: [|x|, y], the last point at the steps. */
  sill: readonly UV[];
  /** Foot of the strip over the steps. */
  lip: number;
  /** The treads: their x span and heights, bottom first. */
  stepX: readonly [number, number];
  steps: readonly number[];
  /** The chevrons: rise a metre from the centre line, the height of a yellow and black pair, the first yellow's lower tip. */
  stripe: readonly [number, number, number];
  rearStripe: readonly [number, number, number];
  /** The plough's top and foot. */
  plough: readonly [number, number];
  ploughMat: string;
  rodY: number;
}

export function frame(m: MeshBuilder, f: FrameSpec): void {
  const black = "frameBlack", well = f.stepX[0] - 0.05, zi = f.sillHalf - 0.42;
  m.scope("deck", () => {
    block(m, black, -f.end + 0.003, f.end - 0.003, f.deck - 0.05, f.deck, -f.plateHalf + 0.003, f.plateHalf - 0.003);
    for (const s of SIDES) block(m, black, -f.end + 0.04, f.end - 0.04, f.deck - 0.05, f.deck, ...side(s, f.plateHalf - 0.003, f.sillHalf));
    // the centre sills the trucks and tanks hang from, dark between the side sills
    block(m, "underframe", -f.end + 0.03, f.end - 0.03, 1.16, f.deck - 0.05, -zi, zi);
    for (const e of SIDES) block(m, "underframe", ...span(e, f.end - 0.75, f.end - 0.04), 0.66, 1.17, -0.7, 0.7);
  });
  m.scope("side sills", () => {
    for (const s of SIDES) {
      const lower: UV[] = [...[...f.sill].reverse().map((p): UV => [-p[0], p[1]]), ...f.sill];
      const outline: UV[] = [...lower, [well, f.lip], [f.end - 0.04, f.lip], [f.end - 0.04, f.deck - 0.001], [-f.end + 0.04, f.deck - 0.001], [-f.end + 0.04, f.lip], [-well, f.lip]];
      const zo = s * (f.sillHalf + 0.004), zb = s * (f.sillHalf - 0.045);
      polygon(m, black, outline.map(([x, y]): Vec3 => [x, y, zo]), [0, 0, s]);
      polygon(m, black, outline.map(([x, y]): Vec3 => [x, y, zb]), [0, 0, -s]);
      for (let i = 0; i < outline.length; i++) {
        const a = outline[i]!, b = outline[(i + 1) % outline.length]!;
        m.facets(black, fan([[a[0], a[1], zo], [b[0], b[1], zo], [b[0], b[1], zb], [a[0], a[1], zb]]), [b[1] - a[1], a[0] - b[0], 0]);
      }
    }
  });
  for (const e of [1, -1])
    m.scope(e > 0 ? "front end" : "rear end", () => {
      const [hw, foot, cut] = f.plateFoot, x = f.end;
      const outline: UV[] = [[-hw, foot], [hw, foot], [f.plateHalf, cut], [f.plateHalf, f.plateTop], [-f.plateHalf, f.plateTop], [-f.plateHalf, cut]];
      m.scope("striped plate", () => {
        m.slab("boardBlack", outline.map(([z, y]): Vec3 => [e * x, y, z]), [-e * 0.04, 0, 0]);
        const [rise, pair, tip] = e > 0 ? f.stripe : f.rearStripe;
        for (const s of SIDES) {
          const g = 0.008; // short of the plate's edges, so that no view gets behind the paint
          const half: UV[] = [[0, foot + g], [hw - g, foot + g], [f.plateHalf - g, cut + g], [f.plateHalf - g, f.plateTop - g], [0, f.plateTop - g]];
          for (let k = -2; k < 10; k++) {
            const lo = tip - k * pair, band = between(half, (p) => p[1] - rise * p[0], lo, lo + pair / 2);
            if (band.length > 2) polygon(m, "hazardYellow", band.map(([z, y]): Vec3 => [e * (x + 0.004), y, s * z]), [e, 0, 0]);
          }
        }
      });
      m.scope("plough", () => {
        // a plate leaning out from the foot of the stripes, its ends cut back to the track
        const [y1, y0] = f.plough;
        const pts: Vec3[] = [[e * (x + 0.27), y0, -1.0], [e * (x + 0.27), y0, 1.0], [e * (x + 0.05), y1, 0.98], [e * (x + 0.05), y1, -0.98]];
        m.slab(f.ploughMat, pts, [-e * 0.03, -0.01, 0]);
        for (const s of SIDES) m.slab(f.ploughMat, [[e * (x + 0.27), y0, s * 1.0], [e * (x + 0.05), y1, s * 0.98], [e * (x - 0.02), y1, s * 1.0], [e * (x - 0.02), y0, s * 1.02]], [0, 0, -s * 0.03]);
      });
      m.scope("coupler", () => {
        const y = f.couplerY;
        block(m, "underframe", ...span(e, x, x + 0.13), y - 0.24, y + 0.18, -0.22, 0.22);
        block(m, "knuckle", ...span(e, x, x + 0.2), y + 0.18, y + 0.21, -0.2, 0.2);
        block(m, "knuckle", ...span(e, x + 0.13, f.coupler - 0.2), y - 0.09, y + 0.09, -0.1, 0.1);
        block(m, "knuckle", ...span(e, f.coupler - 0.27, f.coupler), y - 0.17, y + 0.15, -0.16, 0.05);
        block(m, "knuckle", ...span(e, f.coupler - 0.22, f.coupler - 0.02), y - 0.14, y + 0.12, 0.05, 0.19);
      });
      m.scope("uncoupling rod", () => {
        const xr = e * (x + 0.07), y = f.rodY;
        rail(m, "black", [[xr, y - 0.3, -1.02], [xr, y, -1.02], [xr, y, 1.02], [xr, y - 0.3, 1.02]], 0.017);
        rail(m, "black", [[xr, y, 0.16], [e * (f.coupler - 0.2), f.couplerY + 0.2, 0.1]], 0.014);
        for (const z of [-0.95, -0.42, 0.42, 0.95]) block(m, "black", ...span(e, x, x + 0.09), y - 0.03, y + 0.05, z - 0.03, z + 0.03);
      });
      m.scope("hoses", () => {
        // the brake hose hangs from its red cock across the plough, the main reservoir's from a white one beside it
        const at = (d: number, y: number, z: number): Vec3 => [e * (x + d), y, -e * z];
        rail(m, "rubber", [at(0.03, 0.93, 0.3), at(0.17, 0.9, 0.3), at(0.27, 0.62, 0.22), at(0.33, 0.43, 0.02), at(0.34, 0.36, -0.14)], 0.03);
        m.rod("hose", at(0.07, 0.93, 0.3), at(0.19, 0.89, 0.3), 0.045, 6);
        m.rod("hose", at(0.34, 0.36, -0.12), at(0.34, 0.33, -0.27), 0.034, 6);
        rail(m, "rubber", [at(0.03, 0.82, 0.41), at(0.15, 0.79, 0.41), at(0.27, 0.52, 0.46), at(0.33, 0.33, 0.62), at(0.33, 0.27, 0.82)], 0.026);
        m.rod("steel", at(0.07, 0.82, 0.41), at(0.17, 0.78, 0.41), 0.036, 6);
        for (const s of SIDES) {
          // lifting lugs and the jumper sockets either side
          extrude(m, "black", "x", ngon(10, 0.085, 0, s * 0.8, f.plateTop - 0.17), span(e, x, x + 0.08));
          m.slab("black", [[e * x, f.plateTop - 0.34, s * 0.32], [e * (x + 0.1), f.plateTop - 0.28, s * 0.32], [e * (x + 0.1), f.plateTop - 0.18, s * 0.32], [e * x, f.plateTop - 0.12, s * 0.32]], [0, 0, s * 0.04]);
        }
      });
      m.scope("steps", () => {
        for (const s of SIDES) {
          const [a, b] = f.stepX;
          m.slab(black, [[e * well, f.steps[0]! - 0.05, s * (f.sillHalf - 0.36)], [e * well, f.steps[0]! - 0.05, s * f.sillHalf], [e * well, f.lip + 0.02, s * f.sillHalf], [e * well, f.lip + 0.02, s * (f.sillHalf - 0.36)]], [e * 0.04, 0, 0]);
          block(m, "underframe", ...span(e, well, x - 0.04), f.steps[0]!, f.lip + 0.02, ...side(s, f.sillHalf - 0.42, f.sillHalf - 0.38));
          for (const y of f.steps) {
            block(m, black, ...span(e, well, x - 0.04), y, y + 0.035, ...side(s, f.sillHalf - 0.38, f.sillHalf - 0.02));
            block(m, "bogie", ...span(e, a, b), y - 0.03, y + 0.045, ...side(s, f.sillHalf - 0.03, f.sillHalf + 0.004));
          }
        }
      });
    });
}

// ---------------------------------------------------------------------------
// The A1A truck (R111's and R31's): a cast frame dipping between its axles to carry the bolster pads, arched over the
// idler, whose wheels are smaller than the driven ones; sand and battery boxes hang from both its ends.
// t runs outward along the truck.

export interface TruckSpec {
  /** |x| of the idler axle; t of the inner and outer driven axles. */
  centre: number;
  inner: number;
  outer: number;
  wheelR: number;
  idlerR: number;
  /** t spans of the boxes at the inner and outer ends, their foot and top. */
  boxIn: readonly [number, number] | null;
  boxOut: readonly [number, number] | null;
  boxY: readonly [number, number];
}

const Z0 = 0.95, Z1 = 1.08;

export function a1aTruck(m: MeshBuilder, e: number, k: TruckSpec): void {
  const X = (t: number): number => e * (k.centre + t);
  const sp = (a: number, b: number): [number, number] => (e > 0 ? [X(a), X(b)] : [X(b), X(a)]);
  const axles: ReadonlyArray<readonly [number, number]> = [[k.inner, k.wheelR], [0, k.idlerR], [k.outer, k.wheelR]];
  const mat = "truckBlack", n = 20;
  for (const [t, r] of axles)
    m.scope("wheelset", () => {
      const ay = r * Math.cos(Math.PI / n), x = X(t), axle = ngon(8, 0.08, 0, x, ay);
      m.sweep("steel", "z", axle, -0.95, axle, 0.95);
      for (const s of SIDES) {
        extrude(m, "wheel", "z", ngon(n, r, Math.PI / n, x, ay), side(s, 0.665, 0.8));
        polygon(m, "underframe", ngon(14, r * 0.86, 0, x, ay).map(([u, v]): Vec3 => [u, v, s * 0.808]), [0, 0, s]);
      }
    });
  const a = k.inner, b = k.outer;
  const table: ReadonlyArray<readonly [number, number, number]> = [
    // t, foot, top
    [a - 0.36, 0.76, 0.96], [a + 0.2, 0.76, 0.99], [a * 0.8, 0.78, 0.97], [a * 0.68, 0.66, 0.9], [a * 0.56, 0.56, 0.83], [a * 0.28, 0.55, 0.83], [a * 0.13, 0.69, 1.0],
    [b * 0.13, 0.69, 1.0], [b * 0.28, 0.55, 0.83], [b * 0.56, 0.56, 0.83], [b * 0.68, 0.66, 0.9], [b * 0.8, 0.78, 0.98], [b - 0.2, 0.76, 1.03], [b + 0.36, 0.76, 1.0],
  ];
  m.scope("side frames", () => {
    for (const s of SIDES) {
      plate(m, mat, table.map((p): [number, number] => [X(p[0]), p[2]]), table.map((p): [number, number] => [X(p[0]), p[1]]), ...side(s, Z0, Z1));
      // the holes cast in its dips
      for (const [t, y, r] of [[a * 0.42, 0.65, 0.06], [b * 0.42, 0.65, 0.06], [a * 0.66, 0.79, 0.035], [b * 0.66, 0.79, 0.035]] as const)
        polygon(m, "black", ngon(8, r, 0, 0, 0).map(([u, v]): Vec3 => [X(t) + u * 1.3, y + v * 0.8, s * (Z1 + 0.004)]), [0, 0, s]);
    }
  });
  m.scope("bolster pads", () => {
    for (const s of SIDES)
      for (const t of [a * 0.42, b * 0.42]) {
        m.prism("underframe", ngon(12, 0.22, 0, X(t), s * 0.98), 0.83, 0.93);
        m.cap("underframe", ngon(12, 0.22, 0, X(t), s * 0.98), 0.83, false);
        m.prism(mat, ngon(12, 0.2, 0, X(t), s * 0.98), 0.93, 1.12);
      }
  });
  m.scope("journal boxes", () => {
    for (const s of SIDES)
      for (const [t, r] of axles) {
        const y = r * Math.cos(Math.PI / n);
        // the pedestal's two legs, the box between them with its round cover, the tie bar under both
        for (const d of [-1, 1]) block(m, mat, ...sp(t + d * 0.25 - 0.06, t + d * 0.25 + 0.06), y - 0.25, t === 0 ? 0.7 : 0.78, ...side(s, Z0, Z1));
        block(m, "underframe", ...sp(t - 0.17, t + 0.17), y - 0.19, y + 0.2, ...side(s, Z0 + 0.01, Z1 + 0.01));
        extrude(m, "bogie", "z", ngon(12, 0.13, 0, X(t), y), side(s, Z1 + 0.01, Z1 + 0.05));
        extrude(m, "spring", "z", ngon(t === 0 ? 8 : 3, t === 0 ? 0.05 : 0.09, 0.4, X(t), y), side(s, Z1 + 0.05, Z1 + 0.07));
        block(m, "spring", ...sp(t - 0.31, t + 0.31), y - 0.3, y - 0.25, ...side(s, Z0 + 0.02, Z1));
      }
  });
  m.scope("boxes", () => {
    for (const s of SIDES)
      for (const q of [k.boxIn, k.boxOut]) {
        if (!q) continue;
        const [y0, y1] = k.boxY, [x0, x1] = sp(q[0], q[1]);
        extrude(m, mat, "z", rounded(x0, x1, y0, y1, 0.05, 1).map(([x, y]): [number, number] => [x, y]), side(s, 0.9, 1.16));
        block(m, "underframe", x0 + 0.02, x1 - 0.02, y1 - 0.12, y1 - 0.1, ...side(s, 1.15, 1.175));
      }
  });
  m.scope("brake cylinders", () => {
    // one a side, its rod toward the truck's middle: inner end on the engine's right, outer on its left at the front truck
    for (const s of SIDES) {
      const d = s * e > 0 ? -1 : 1, t = d < 0 ? a : b, q = ngon(12, 0.13, 0, s * 1.06, 1.05);
      const [x0, x1] = sp(t - 0.17 - d * 0.02, t + 0.17 - d * 0.02);
      m.sweep("bogie", "x", q, x0, q, x1);
      m.rod("spring", [X(t - d * 0.17), 1.05, s * 1.06], [X(t - d * 0.52), 1.02, s * 1.06], 0.028, 6);
    }
  });
  m.scope("motors", () => {
    for (const t of [a + 0.5, b - 0.5]) block(m, "underframe", ...sp(t - 0.36, t + 0.36), 0.22, 0.86, -0.62, 0.62);
    block(m, "underframe", ...sp(a * 0.42 - 0.18, b * 0.42 + 0.18), 0.86, 1.1, -0.84, 0.84);
  });
}
