// The paint and the drawing helpers of the Union Pacific Big Boy and its tender (upBigBoy.ts, upBigBoyTender.ts):
// ribbons, painted sheets, lettering on any plane, flanged covers and rows of rivets, in source coordinates --
// metres rearward from the unit's own front end, y up from the rail, z to the right. See docs/models/us-steam.md.

import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt, Steam } from "./steamParts.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";

const mat = (hex: string, r: number): MaterialSpec => ({ color: hex, roughness: r });
const metal = (hex: string, r: number, k = 0.3): MaterialSpec => ({ color: hex, metallic: k, roughness: r });

/**
 * 4014 as restored to steam in 2019, seen in daylight: the jacket, cab and cylinders gloss black, the smokebox
 * and its front graphite, the works below satin black, the rods bare steel. No light edge, rim or cover on it.
 */
export const BIG_BOY_PALETTE: Record<string, MaterialSpec> = {
  paint: mat("#26282c", 0.35),
  // the jacket's bands and seams, the edge of the running board
  band: mat("#3a3d42", 0.45),
  black: mat("#1e2022", 0.65),
  // plates that take the sky: the decks, the cab roof
  deck: mat("#2f3135", 0.6),
  roof: mat("#2d2f33", 0.6),
  inside: mat("#0d0e0f", 0.95),
  smokebox: metal("#5e6062", 0.55, 0.2),
  door: metal("#484b4f", 0.55, 0.2),
  bolt: metal("#5f6266", 0.5, 0.25),
  casting: mat("#2a2c30", 0.35),
  cover: mat("#34373b", 0.45),
  works: mat("#2b2d30", 0.6),
  pipe: mat("#33363a", 0.4),
  // unlagged pipe and flexible joints, burnt to a dull grey brown
  pale: mat("#5d5a53", 0.8),
  // the firebox's bare side sheets under the running board
  sheet: mat("#585753", 0.7),
  staybolt: mat("#363532", 0.7),
  wheel: mat("#2b2d30", 0.5),
  frame: mat("#191a1c", 0.75),
  tyre: metal("#4a4d50", 0.45),
  tread: metal("#5b5f62", 0.4),
  rod: metal("#7b7f80", 0.4, 0.35),
  flute: metal("#5b5f61", 0.5),
  guide: metal("#62686b", 0.45),
  steel: metal("#6b6f73", 0.45),
  handrail: mat("#3b3e42", 0.45),
  knuckle: mat("#3a3835", 0.7),
  brass: metal("#a08655", 0.4, 0.4),
  copper: mat("#6d5444", 0.7),
  board: mat("#141516", 0.5),
  plate: mat("#141516", 0.5),
  plateText: mat("#e6e5df", 0.5),
  white: mat("#e6e5df", 0.5),
  bearing: metal("#b9b9b3", 0.5, 0.2),
  notice: mat("#a8322c", 0.6),
  lampTail: { color: "#7d181b", roughness: 0.3, lamp: { role: "tail" } },
};

/** Coordinates of a run of points: source x, y, z. */
export type Path3 = Array<[number, number, number]>;

/** The same path on side s: its z mirrored on the left. */
export const onSideOf = (s: number, path: Path3): Path3 => path.map((p): [number, number, number] => [p[0], p[1], s * p[2]]);

/** A convex polygon as one painted face, turned to look along `n`. */
export function face(m: MeshBuilder, mt: string, pts: Vec3[], n: Vec3): void {
  const out: Vec3[] = [];
  for (let i = 1; i + 1 < pts.length; i++) out.push(pts[0]!, pts[i]!, pts[i + 1]!);
  m.facets(mt, out, n);
}

/** A bent plate on side s between two (x, y) polylines, its faces at |z| = a and b. */
export function ribbon(t: Steam, mt: string, s: number, outer: Pt[], inner: Pt[], a: number, b: number): void {
  const P = (p: Pt, z: number): Vec3 => [t.X(p[0]), p[1], s * z];
  const last = outer.length - 1;
  for (let i = 0; i < last; i++) {
    const [o0, o1, i0, i1] = [outer[i]!, outer[i + 1]!, inner[i]!, inner[i + 1]!];
    face(t.m, mt, [P(o0, b), P(o1, b), P(i1, b), P(i0, b)], [0, 0, s]);
    face(t.m, mt, [P(o0, a), P(o1, a), P(o1, b), P(o0, b)], [o1[1] - o0[1], o1[0] - o0[0], 0]);
    face(t.m, mt, [P(i0, a), P(i1, a), P(i1, b), P(i0, b)], [i0[1] - i1[1], i0[0] - i1[0], 0]);
  }
  for (const k of [0, last]) face(t.m, mt, [P(outer[k]!, a), P(outer[k]!, b), P(inner[k]!, b), P(inner[k]!, a)], [k > 0 ? -1 : 1, 0, 0]);
}

/** Lettering centred at `o` on any plane: `u` the reading direction, `v` up, `n` outward. */
export function legend(m: MeshBuilder, mt: string, text: string, o: Vec3, u: Vec3, v: Vec3, n: Vec3, h: number, stroke = h * 0.17): void {
  const w = h * 0.6, gap = h * 0.22;
  const width = strokeWidth(text, w, gap);
  const pts = strokeText(text, -width / 2, -h / 2, h, w, gap, false, stroke);
  m.facets(mt, pts.map((p): Vec3 => [o[0] + u[0] * p[0] + v[0] * p[1] + n[0] * 0.005, o[1] + u[1] * p[0] + v[1] * p[1] + n[1] * 0.005, o[2] + u[2] * p[0] + v[2] * p[1] + n[2] * 0.005]), n);
}

/** Small square heads (rivets, bolts, staybolts) on side s at |z| = z. */
export function heads(t: Steam, mt: string, s: number, at: Pt[], z: number, r = 0.014): void {
  const out: Vec3[] = [];
  for (const p of at) {
    const X = t.X(p[0]);
    const q: Vec3[] = [[X - r, p[1] - r, s * z], [X + r, p[1] - r, s * z], [X + r, p[1] + r, s * z], [X - r, p[1] + r, s * z]];
    out.push(q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!);
  }
  t.m.facets(mt, out, [0, 0, s]);
}

/** The same on a plane across the vehicle at source x, looking along e; points (z, y). */
export function endHeads(t: Steam, mt: string, e: number, x: number, at: Pt[], r = 0.016): void {
  const out: Vec3[] = [];
  const X = t.X(x);
  for (const p of at) {
    const q: Vec3[] = [[X, p[1] - r, p[0] - r], [X, p[1] - r, p[0] + r], [X, p[1] + r, p[0] + r], [X, p[1] + r, p[0] - r]];
    out.push(q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!);
  }
  t.m.facets(mt, out, [e, 0, 0]);
}

/** `n` points evenly on a circle about (cx, cy). */
export const around = (n: number, r: number, cx: number, cy: number): Pt[] => (ngon(n, r, Math.PI / n, cx, cy) as Pt[]);

/** A round boss on side s: its rim and its outer face. */
export function boss(m: MeshBuilder, mt: string, s: number, X: number, y: number, r: number, z0: number, z1: number, n = 10): void {
  const ring = ngon(n, r, Math.PI / n, X, y);
  for (let k = 0; k < n; k++) {
    const [a, b] = [ring[k]!, ring[(k + 1) % n]!];
    face(m, mt, [[a[0], a[1], s * z0], [b[0], b[1], s * z0], [b[0], b[1], s * z1], [a[0], a[1], s * z1]], [(a[0] + b[0]) / 2 - X, (a[1] + b[1]) / 2 - y, 0]);
  }
  face(m, mt, ring.map((p): Vec3 => [p[0], p[1], s * z1]), [0, 0, s]);
}

/** A round nose standing off an end face: rings (radius, source x) from the outermost disc back to the face it stands on, looking along e. */
export function flange(t: Steam, mt: string, e: number, z: number, y: number, rows: Pt[], n = 12): void {
  const ring = (r: number): Ring => ngon(n, r, Math.PI / n, z, y);
  for (let i = 0; i + 1 < rows.length; i++) t.m.sweep(mt, "x", ring(rows[i]![0]), t.X(rows[i]![1]), ring(rows[i + 1]![0]), t.X(rows[i + 1]![1]), false);
  face(t.m, mt, ring(rows[0]![0]).map((p): Vec3 => [t.X(rows[0]![1]), p[1], p[0]]), [e, 0, 0]);
}

/** A rod bent through the points, each length its own. */
export function bent(t: Steam, mt: string, path: Path3, r: number, n = 4): void {
  for (let i = 0; i + 1 < path.length; i++) {
    const [a, b] = [path[i]!, path[i + 1]!];
    t.m.rod(mt, [t.X(a[0]), a[1], a[2]], [t.X(b[0]), b[1], b[2]], r, n, false);
  }
}

/** A band round a pipe or drum along x: its outside alone, the ends' lips lost against the pipe. */
export function clip(t: Steam, mt: string, x0: number, x1: number, z: number, y: number, r: number, n = 8): void {
  const q = ngon(n, r, Math.PI / n, z, y);
  t.m.sweep(mt, "x", q, t.X(x0), q, t.X(x1), false);
}

/**
 * One wheel on side s, every face of it that can be seen from either side of the track: the bright tread, the dark
 * tyre, a disc centre flush with it, its flat back, a round hub. A driver (`driver`) has the eight openings of a
 * Boxpok centre round its hub, pentagons wider toward the rim, turned with the crank.
 */
export function wheel(m: MeshBuilder, s: number, d: number, X: number, y: number, phi: number | null, sides = 18): void {
  const R = d / 2;
  const n = phi !== null ? 22 : sides;
  const ri = R - (phi !== null ? 0.075 : 0.06);
  const [zi, zo] = [0.68, 0.805];
  const a = ngon(n, R, -Math.PI / 2 + Math.PI / n, X, y), b = ngon(n, ri, -Math.PI / 2 + Math.PI / n, X, y);
  m.scope("tyre", () => {
    for (let k = 0; k < n; k++) {
      const [p, q, u, v] = [a[k]!, a[(k + 1) % n]!, b[(k + 1) % n]!, b[k]!];
      face(m, "tread", [[p[0], p[1], s * zi], [q[0], q[1], s * zi], [q[0], q[1], s * zo], [p[0], p[1], s * zo]], [(p[0] + q[0]) / 2 - X, (p[1] + q[1]) / 2 - y, 0]);
      face(m, "tyre", [[p[0], p[1], s * zo], [q[0], q[1], s * zo], [u[0], u[1], s * zo], [v[0], v[1], s * zo]], [0, 0, s]);
    }
  });
  m.scope("disc", () => {
    face(m, "wheel", b.map((p): Vec3 => [p[0], p[1], s * zo]), [0, 0, s]);
    face(m, "wheel", a.map((p): Vec3 => [p[0], p[1], s * zi]), [0, 0, -s]);
  });
  m.scope("hub", () => {
    if (phi === null) {
      boss(m, "tyre", s, X, y, 0.13, zo, 0.86, 8);
      face(m, "cover", ngon(8, 0.24, 0, X, y).map((p): Vec3 => [p[0], p[1], s * (zo + 0.004)]), [0, 0, s]);
    } else boss(m, "cover", s, X, y, 0.15, zo, 0.86, 7);
  });
  if (phi === null) return;
  m.scope("openings", () => {
    const pts: Vec3[] = [];
    const [r0, r1] = [0.37, ri - 0.1];
    for (let k = 0; k < 8; k++) {
      const c = phi + Math.PI / 8 + (k * Math.PI) / 4;
      const at = (r: number, da: number): Vec3 => [X + r * Math.cos(c + da), y + r * Math.sin(c + da), s * (zo + 0.003)];
      const q: Vec3[] = [at(r0, 0), at(0.47, -0.19), at(r1, -0.12), at(r1, 0.12), at(0.47, 0.19)];
      for (let j = 1; j + 1 < q.length; j++) pts.push(q[0]!, q[j]!, q[j + 1]!);
    }
    m.facets("inside", pts, [0, 0, s]);
  });
}
