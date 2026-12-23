// The paint and the drawing helpers of the SNCF 241 P and its tender
// (fr241p.ts, fr241pTender.ts): panels, mitred lining, lettering, pipes, turned
// shapes, lamps, plates and the buffer beam, in source coordinates -- metres
// rearward from the unit's own front end, y up from the rail, z to the right.
// See docs/models/france-trains.md.

import { ngon, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt, Steam } from "./steamParts.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";

const mat = (hex: string, r: number): MaterialSpec => ({ color: hex, roughness: r });
const metal = (hex: string, r: number, k = 0.35): MaterialSpec => ({ color: hex, metallic: k, roughness: r });

export const GREEN = "#223c34";
export const WHEEL = "#1f2123";
export const FRAME = "#1c1d1f";
export const SMOKEBOX = "#2b2d31";

export const PALETTE: Record<string, MaterialSpec> = {
  paint: mat(GREEN, 0.4),
  // the green of the works above and below the board, a shade duller than the panels
  works: mat("#1c362e", 0.55),
  wheel: mat(WHEEL, 0.55),
  frame: mat(FRAME, 0.75),
  black: mat("#1e1f22", 0.65),
  smokebox: mat(SMOKEBOX, 0.55),
  door: mat("#232529", 0.45),
  strap: mat("#34363b", 0.5),
  // the blue-black gloss of the deflectors and the apron
  front: mat("#2a2c31", 0.4),
  roof: mat("#33353a", 0.7),
  inside: mat("#141517", 0.95),
  lining: mat("#c23a2c", 0.5),
  beam: mat("#b92326", 0.5),
  white: mat("#ecebe5", 0.5),
  plate: mat("#c22a2c", 0.45),
  gilt: metal("#c79a4a", 0.4, 0.4),
  silver: metal("#c3c6c8", 0.4, 0.3),
  crestBlue: mat("#2a72bd", 0.5),
  crestRed: mat("#a92230", 0.5),
  crestGold: mat("#e9c12f", 0.45),
  tyre: metal("#43474a", 0.45),
  // the tender bogies' cast steel, the rivets catching the light on its tank
  cast: mat("#2b2d30", 0.6),
  rivet: mat("#38594d", 0.45),
  rod: metal("#7f7e79", 0.4),
  steel: metal("#7d7f7e", 0.45),
  cap: metal("#6b665a", 0.45),
  headMetal: metal("#5f574f", 0.6, 0.2),
  chrome: metal("#979ea3", 0.25, 0.5),
  fitting: metal("#3d4146", 0.5),
  brass: metal("#b8893f", 0.4),
  ash: mat("#6b473c", 0.8),
  coal: mat("#17181a", 0.9),
  coalLump: { color: "#34353a", metallic: 0.1, roughness: 0.6 },
};

/** Maps a point of a painted outline to the model: a flat side, a leaning plate, an end. */
export type Place = (p: Pt) => Vec3;

/** Side s's vertical plane at |z| = z. */
export const onSide = (t: Steam, s: number, z: number): Place => ([x, y]) => [t.X(x), y, s * z];

/** A ring at source x0 lofted to one at x1 (both (z, y)). */
export function hoop(t: Steam, mt: string, x0: number, s0: Ring, x1: number, s1: Ring, caps = false): void {
  t.m.sweep(mt, "x", s0, t.X(x0), s1, t.X(x1), caps);
}

/** The convex (x, y) outline as a panel on side s, its face at |z| = z, `depth` thick. */
export function panel(t: Steam, mt: string, s: number, outline: readonly Pt[], z: number, depth = 0.015): void {
  t.m.slab(mt, outline.map(onSide(t, s, z)), [0, 0, -s * depth]);
}

/** The convex outline as one painted face through `at`, facing `normal`. */
export function sheet(t: Steam, mt: string, at: Place, outline: readonly Pt[], normal: Vec3): void {
  const p = outline.map(at);
  t.m.facets(mt, p.slice(2).flatMap((q, i) => [p[0]!, p[i + 1]!, q]), normal);
}

/** A painted line along the points through `at`, `w` wide, mitred at the corners. */
export function line(t: Steam, mt: string, at: Place, normal: Vec3, pts: readonly Pt[], w: number, o: { closed?: boolean; shift?: number } = {}): void {
  const n = pts.length;
  const { closed = false, shift = 0 } = o;
  const dir = (a: Pt, b: Pt): Pt => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const miter = pts.map((p, i): Pt => {
    const a = closed || i > 0 ? dir(pts[(i + n - 1) % n]!, p) : dir(p, pts[i + 1]!);
    const b = closed || i < n - 1 ? dir(p, pts[(i + 1) % n]!) : a;
    const v: Pt = [-(a[1] + b[1]), a[0] + b[0]];
    const l = Math.hypot(v[0], v[1]);
    const k = 1 / Math.max(0.4, (v[0] * -a[1] + v[1] * a[0]) / l);
    return [(v[0] / l) * k, (v[1] / l) * k];
  });
  const P = (i: number, e: number): Vec3 => { const d = shift + (e * w) / 2; return at([pts[i]![0] + d * miter[i]![0], pts[i]![1] + d * miter[i]![1]]); };
  const out: Vec3[] = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const j = (i + 1) % n;
    out.push(P(i, -1), P(j, -1), P(j, 1), P(i, -1), P(j, 1), P(i, 1));
  }
  t.m.facets(mt, out, normal);
}

/** A rectangle with its corners rounded to r, counter-clockwise. */
export function rounded(x0: number, x1: number, y0: number, y1: number, r: number, k = 2): Pt[] {
  const out: Pt[] = [];
  for (const [cx, cy, a0] of [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]] as const) {
    for (let i = 0; i <= k; i++) { const a = ((a0 + (90 * i) / k) * Math.PI) / 180; out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  }
  return out;
}

/** Lettering on side s centred at source x, its foot at y. */
export function sideText(t: Steam, mt: string, s: number, text: string, x: number, y: number, h: number, w: number, gap: number, z: number, stroke: number): void {
  const u0 = t.X(x) - (s * strokeWidth(text, w, gap)) / 2;
  t.m.facets(mt, strokeText(text, u0, y, h, w, gap, s < 0, stroke).map(([u, v]): Vec3 => [u, v, s * z]), [0, 0, s]);
}

/** Lettering on an end face looking along e, centred at z, its foot at y. */
export function endText(t: Steam, mt: string, e: number, text: string, x: number, zc: number, y: number, h: number, w: number, gap: number, stroke: number): void {
  t.m.facets(mt, strokeText(text, zc + (e * strokeWidth(text, w, gap)) / 2, y, h, w, gap, e > 0, stroke).map(([u, v]): Vec3 => [t.X(x), v, u]), [e, 0, 0]);
}

/** A round pipe through source points, its rings carried along the bends; `r` one radius or one a point. */
export function pipe(t: Steam, mt: string, path: ReadonlyArray<readonly [number, number, number]>, r: number | readonly number[], n = 6): void {
  const m = t.m;
  const pts = path.map(([x, y, z]): Vec3 => [t.X(x), y, z]);
  const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const unit = (a: Vec3): Vec3 => { const l = Math.hypot(a[0], a[1], a[2]); return [a[0] / l, a[1] / l, a[2] / l]; };
  const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  let u: Vec3 | null = null;
  const rings = pts.map((p, i) => {
    const a = i > 0 ? unit(sub(p, pts[i - 1]!)) : unit(sub(pts[1]!, p));
    const b = i < pts.length - 1 ? unit(sub(pts[i + 1]!, p)) : a;
    const d = unit([a[0] + b[0], a[1] + b[1], a[2] + b[2]]);
    const ref: Vec3 = u ?? (Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]);
    const k = ref[0] * d[0] + ref[1] * d[1] + ref[2] * d[2];
    const e = unit([ref[0] - k * d[0], ref[1] - k * d[1], ref[2] - k * d[2]]);
    u = e;
    const f = cross(d, e);
    const R = typeof r === "number" ? r : r[i]!;
    return Array.from({ length: n }, (_, j): Vec3 => {
      const q = (j / n) * Math.PI * 2;
      const [c, s] = [Math.cos(q) * R, Math.sin(q) * R];
      return [p[0] + c * e[0] + s * f[0], p[1] + c * e[1] + s * f[1], p[2] + c * e[2] + s * f[2]];
    });
  });
  for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < n; j++) {
    const k = (j + 1) % n;
    m.quad(mt, rings[i]![j]!, rings[i]![k]!, rings[i + 1]![k]!, rings[i + 1]![j]!);
  }
  const [a, b] = [rings[0]!, rings[rings.length - 1]!];
  for (let j = 1; j + 1 < n; j++) {
    m.tri(mt, a[0]!, a[j + 1]!, a[j]!);
    m.tri(mt, b[0]!, b[j]!, b[j + 1]!);
  }
}

/** A turned shape standing at source x, z: rings (radius, height) from the foot up, `len` longer along x, closed on top. */
export function turned(t: Steam, mt: string, x: number, z: number, rows: ReadonlyArray<Pt>, n = 16, len = 0): void {
  const ring = (r: number): Ring => ngon(n, r, Math.PI / n, 0, 0).map(([a, b]): [number, number] => [t.X(x) + a + (Math.sign(a) * len) / 2, z + b]);
  for (let i = 0; i + 1 < rows.length; i++) t.m.loft(mt, ring(rows[i]![0]), rows[i]![1], ring(rows[i + 1]![0]), rows[i + 1]![1], i + 2 === rows.length);
}

/** A turned shape lying along x: rings (radius, source x) from its front end rearward, closed at both ends. */
export function lying(t: Steam, mt: string, z: number, y: number, rows: ReadonlyArray<Pt>, n = 10): void {
  const last = rows.length - 1;
  const at = (i: number, a: number): Vec3 => [t.X(rows[i]![1]), y + rows[i]![0] * Math.sin(a), z + rows[i]![0] * Math.cos(a)];
  for (let j = 0; j < n; j++) {
    const [a, b] = [((j + 0.5) / n) * Math.PI * 2, ((j + 1.5) / n) * Math.PI * 2];
    const out = (a + b) / 2;
    for (let i = 0; i < last; i++) {
      const [p, q, r, s] = [at(i, a), at(i, b), at(i + 1, b), at(i + 1, a)];
      // the cone's lean along x is small against its roundness
      const k = (rows[i + 1]![0] - rows[i]![0]) / Math.max(1e-6, rows[i + 1]![1] - rows[i]![1]);
      t.m.facets(mt, [p, q, r, p, r, s], [k, Math.sin(out), Math.cos(out)]);
    }
    if (j > 0 && j < n - 1) {
      t.m.facets(mt, [at(0, Math.PI / n), at(0, a), at(0, b)], [1, 0, 0]);
      t.m.facets(mt, [at(last, Math.PI / n), at(last, a), at(last, b)], [-1, 0, 0]);
    }
  }
}

/** The SNCF's interlaced letters in strokes, u to the reader's right and v up, about 1 high and centred. */
const SNCF_LETTERS: Pt[][] = [
  [[0.02, 0.42], [-0.16, 0.55], [-0.4, 0.5], [-0.58, 0.28], [-0.64, 0], [-0.58, -0.28], [-0.4, -0.5], [-0.16, -0.55], [0.02, -0.42]],
  [[0.1, 0.22], [-0.04, 0.32], [-0.26, 0.24], [-0.22, 0.04], [0.02, -0.08], [0.06, -0.26], [-0.12, -0.36], [-0.3, -0.26]],
  [[0.02, -0.4], [0.02, 0.34], [0.28, 0.34]],
  [[0.02, 0.04], [0.22, 0.04]],
  [[0.3, -0.36], [0.3, 0.26], [0.6, -0.34], [0.6, 0.28]],
];

/** The SNCF ring emblem on an end face looking along e, centred at (z, y), radius r: a rim, a field, the letters. */
export function emblem(t: Steam, e: number, x: number, z: number, y: number, r: number, rim: string, field: string, letters: string): void {
  const at = (d: number): Place => ([u, v]) => [t.X(x) + e * d, y + v * r, z - e * u * r];
  const disc = (k: number): Pt[] => ngon(18, k, 0, 0, 0) as Pt[];
  sheet(t, rim, at(0), disc(1), [e, 0, 0]);
  sheet(t, field, at(0.004), disc(0.88), [e, 0, 0]);
  SNCF_LETTERS.forEach((l, i) => line(t, letters, at(0.008 + i * 0.0025), [e, 0, 0], l, 0.13));
}

/** A number plate on side s centred at source x, its foot at y: the framed red field with two rows of figures, the small maker's tab above. */
export function castPlate(t: Steam, s: number, x: number, y: number, over: string, number: string, frame: string, z: number): void {
  const [w, h] = [0.52, 0.27];
  t.m.scope("number plate", () => {
    t.sideBox(frame, s, x - w / 2, x + w / 2, y, y + h, z - 0.01, z + 0.012);
    t.sideBox(frame, s, x - 0.13, x + 0.13, y + h, y + h + 0.06, z - 0.01, z + 0.01);
    const at = onSide(t, s, z + 0.015);
    sheet(t, "plate", at, [[x - w / 2 + 0.018, y + 0.018], [x + w / 2 - 0.018, y + 0.018], [x + w / 2 - 0.018, y + h - 0.018], [x - w / 2 + 0.018, y + h - 0.018]], [0, 0, s]);
    sideText(t, "white", s, over, x, y + 0.172, 0.055, 0.036, 0.018, z + 0.019, 0.011);
    sideText(t, "white", s, number, x, y + 0.045, 0.1, 0.05, 0.012, z + 0.019, 0.017);
  });
}

/** A round chromed headlamp with its body behind, the lens facing end e. */
export function headlamp(t: Steam, e: number, x: number, y: number, z: number, r = 0.14): void {
  const m = t.m;
  m.scope("headlamp", () => {
    lying(t, "fitting", z, y, e > 0 ? [[r, x + 0.03], [r * 0.6, x + 0.14]] : [[r * 0.6, x - 0.14], [r, x - 0.03]], 10);
    const X = t.X(x);
    line(t, "chrome", ([u, v]) => [X, v, u], [e, 0, 0], ngon(12, r * 0.95, 0, z, y) as Pt[], r * 0.26, { closed: true });
    hoop(t, "chrome", x, ngon(12, r * 1.08, 0, z, y), x + e * 0.05, ngon(12, r, 0, z, y));
    sheet(t, "lampHead", ([u, v]) => [X + e * 0.003, v, u], ngon(12, r * 0.88, 0, z, y) as Pt[], [e, 0, 0]);
  });
}

/** The draw gear at end e, the beam's outer face at source x `face` and the heads at `head`: two buffers with broad oval heads, hook, screw coupling and hoses. */
export function drawGear(t: Steam, e: number, face: number, head: number): void {
  const m = t.m;
  const D = Math.abs(face - head);
  const out = (d: number) => face - e * d;
  m.scope("buffers", () => {
    const y = 1.05;
    for (const z of [-0.87, 0.87]) {
      t.box("black", face + e * 0.01, out(0.03), y - 0.16, y + 0.16, z - 0.17, z + 0.17);
      const k = [[0.14, 0.02], [0.115, D * 0.62], [0.085, D * 0.63], [0.085, D - 0.06]] as const;
      const rows = k.map(([r, d]): Pt => [r, out(d)]);
      lying(t, "black", z, y, e > 0 ? rows.reverse() : rows, 8);
      // the head: flat above and below, round at the sides
      const o = (a: number, b: number): Ring => ([[-0.2, -1], [0.2, -1], [0.25, -0.75], [0.27, 0], [0.25, 0.75], [0.2, 1], [-0.2, 1], [-0.25, 0.75], [-0.27, 0], [-0.25, -0.75]] as Pt[]).map(([u, v]) => [z + u * a, y + v * 0.2 * b]);
      hoop(t, "headMetal", out(D - 0.05), o(1, 1), head, o(0.95, 0.92), true);
    }
  });
  m.scope("coupling", () => {
    t.box("black", face + e * 0.01, out(0.03), 0.95, 1.15, -0.08, 0.08);
    pipe(t, "fitting", [[out(0), 1.06, 0], [out(0.14), 1.04, 0], [out(0.22), 1.1, 0], [out(0.19), 1.17, 0]], 0.04, 5);
    for (const z of [-0.06, 0.06]) m.rod("fitting", [t.X(out(0.17)), 1.08, z], [t.X(out(0.14)), 0.76, z], 0.02, 4);
    m.rod("fitting", [t.X(out(0.14)), 0.77, -0.11], [t.X(out(0.14)), 0.77, 0.11], 0.032, 6);
    m.rod("fitting", [t.X(out(0.14)), 0.78, 0], [t.X(out(0.12)), 0.42, 0], 0.03, 6);
  });
  m.scope("brake hose", () => {
    const z = -e * 0.17;
    pipe(t, "black", [[out(-0.01), 1.12, z], [out(0.07), 1.18, z], [out(0.13), 1.1, z], [out(0.14), 0.8, z - e * 0.02], [out(0.1), 0.58, z - e * 0.01]], 0.035, 6);
    t.box("crestGold", out(0.02), out(0.05), 1.16, 1.28, z + 0.045, z + 0.06);
  });
}
