// The cab end of the GE 2-C+C-2 "V8" (geV8.ts; docs/models/ge-v8.md): the long
// rounded nose, its crown rising to the two-pane windscreen that wraps round the cab's
// front, and the upright fairing on the centre line with the door and the headlights.
//
// The surface is a depth map seen from the front, `v8Depth(z, y)`, as the F7's nose is
// (emdF7Nose.ts, whose painting and outline helpers it uses): the nose's bulb and the
// cab behind it blended into each other and closed onto the body's section at V8_JOIN.
//
// d is metres back from the nose tip, z the model's (+z right), y the height.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { add, cross, lerp, sub, unit, type Pt } from "./sliceLoft.ts";
import { block, side } from "./vehicleParts.ts";
import { box, frontText, line, paintNose, type F7Nose, type F7Section } from "./emdF7Nose.ts";

/** Where the lofted body takes over, behind the tip. */
export const V8_JOIN = 2.6;
/** The nose's foot. */
export const V8_FOOT = 1.5;

/** The bulb's face on the centre line, [y, d]: raked a little, rounding over into a long rising crown. */
const FACE: Pt[] = [
  [V8_FOOT, 0], [2.0, 0.04], [2.5, 0.1], [2.8, 0.17], [3.0, 0.26], [3.12, 0.36], [3.22, 0.5], [3.3, 0.7], [3.36, 0.94],
  [3.41, 1.22], [3.45, 1.5], [3.48, 1.75], [3.51, 2.3], [4.6, 14],
];
/** The bulb's half width where it is widest, [y, z]. */
const BULB: Pt[] = [[V8_FOOT, 1.5], [2.7, 1.5], [2.88, 1.475], [3.02, 1.42], [3.14, 1.32], [3.24, 1.18], [3.32, 1.0], [3.39, 0.78], [3.44, 0.55], [3.48, 0.3], [3.51, 0]];
/** The bulb's plan: a superellipse this long behind the face. */
const PLAN = { reach: 2.0, power: 2.25 };
/** The windscreen on the centre line: its depth at y 3.5, its rake, and how it sweeps back from the post. */
const SCREEN = { y: 3.5, d: 1.62, rake: 0.6, sweep: 0.3, curve: 0.13 };
const FILLET = 0.3;
const BROW: Pt[] = [[2.8, 0.02], [3.3, 0.16], [4.4, 0.18]];

const smin = (a: number, b: number, k: number): number => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};

/** Distance from (z, y) inside the section to its outline. */
function toOutline(s: F7Section, z: number, y: number): number {
  let best = y <= s.arc[0]![1] ? s.sideZ(y) - z : Infinity;
  for (let i = 0; i + 1 < s.arc.length; i++) {
    const [a, b] = [s.arc[i]!, s.arc[i + 1]!];
    const [vz, vy] = [b[0] - a[0], b[1] - a[1]];
    const t = Math.min(1, Math.max(0, ((z - a[0]) * vz + (y - a[1]) * vy) / (vz * vz + vy * vy)));
    best = Math.min(best, Math.hypot(z - a[0] - t * vz, y - a[1] - t * vy));
  }
  return Math.max(0, best);
}

/** The nose's surface: how far behind the tip it lies at (z, y) as seen from the front. */
export function v8Depth(s: F7Section, z0: number, y: number): number {
  const z = Math.abs(z0);
  const face = lerp(FACE, y), wide = lerp(BULB, y);
  const reach = Math.max(0, Math.min(PLAN.reach, V8_JOIN - face));
  const bulb = z < wide ? face + reach * (1 - Math.pow(1 - Math.pow(z / wide, PLAN.power), 1 / PLAN.power)) : face + reach + (z - wide) * 5;
  const c = SCREEN;
  const cab = c.d + c.rake * Math.max(-0.2, y - c.y) + c.sweep * z + c.curve * z * z;
  const d = Math.min(V8_JOIN - 0.02, smin(bulb, cab, FILLET));
  const r = Math.max(0, 1 - toOutline(s, z, y) / lerp(BROW, y));
  return d + (V8_JOIN - d) * (1 - Math.sqrt(1 - Math.min(1, r) ** 2));
}

/** The half width of the nose at height y, d behind the tip. */
export function v8Half(s: F7Section, d: number, y: number): number {
  let [lo, hi] = [0, s.sideZ(y)];
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2;
    if (v8Depth(s, mid, y) < d) lo = mid;
    else hi = mid;
  }
  return lo;
}

/** Row heights up to the shoulders; above the last the rows bend into the roof's arc and cross the centre line at CROWNS. */
const ROWS = [V8_FOOT, 1.9, 2.3, 2.65, 2.88];
const CROWNS = [3.02, 3.14, 3.23, 3.3, 3.36, 3.41, 3.45, 3.49, 3.54, 3.64, 3.8, 3.98, 4.12, 4.2, 4.25, 4.28];

/** The drawn grid, in the F7 nose's form so `paintNose` cuts paint along it. */
export function v8Nose(s: F7Section, X: (d: number) => number): F7Nose {
  const S = s.arc[0]!, crown = s.arc[s.arc.length - 1]![1], bend = ROWS[ROWS.length - 1]!;
  const arcUp = [...s.arc].reverse().map((p): Pt => [p[0], p[1]]);
  const cols = [...s.arc.map((p): Pt => [p[0] / S[0], p[1]]), ...[0.985, 0.997].map((k): Pt => [k, lerp(arcUp, k * S[0])])].sort((a, b) => a[0] - b[0]);
  const heights = [...ROWS.map((y) => ({ y, t: 0 })), ...[...CROWNS, crown].map((y) => ({ y: bend, t: (y - bend) / (crown - bend) }))];
  const half = heights.map(({ y, t }) => cols.map(([k, top]): Vec3 => {
    const yy = y + (top - y) * t;
    const z = k * s.sideZ(y + (S[1] - y) * t);
    return [k > 1 - 1e-9 || t > 1 - 1e-9 ? V8_JOIN : v8Depth(s, z, yy), yy, z];
  }));
  const rows = half.map((r) => [...[...r].reverse().filter((p) => p[2] > 1e-9).map((p): Vec3 => [X(p[0]), p[1], -p[2]]), ...r.map((p): Vec3 => [X(p[0]), p[1], p[2]])]);
  const normals = rows.map((r) => r.map((): Vec3 => [0, 0, 0]));
  const raw: Array<[[number, number], [number, number], [number, number]]> = [];
  const mid = (rows[0]!.length - 1) / 2;
  for (let j = 0; j + 1 < rows.length; j++)
    for (let i = 0; i < 2 * mid; i++) {
      // the diagonal that lies closer to the surface, mirrored about the centre line
      const [a, b, c, e] = [rows[j]![i]!, rows[j + 1]![i + 1]!, rows[j + 1]![i]!, rows[j]![i + 1]!];
      const off = (p: Vec3, q: Vec3) => Math.abs((p[0] + q[0]) / 2 - X(v8Depth(s, (p[2] + q[2]) / 2, (p[1] + q[1]) / 2)));
      const [o1, o2] = [off(a, b), off(c, e)];
      if (Math.abs(o1 - o2) < 1e-6 ? i >= mid : o1 < o2) raw.push([[j, i], [j + 1, i], [j + 1, i + 1]], [[j, i], [j + 1, i + 1], [j, i + 1]]);
      else raw.push([[j, i], [j + 1, i], [j, i + 1]], [[j + 1, i], [j + 1, i + 1], [j, i + 1]]);
    }
  const at = ([j, i]: [number, number]) => rows[j]![i]!;
  for (const t of raw) {
    const n = cross(sub(at(t[1]), at(t[0])), sub(at(t[2]), at(t[0])));
    for (const [j, i] of t) normals[j]![i] = add(normals[j]![i]!, n);
  }
  const tris = raw.map((t) => {
    const p = t.map(at) as [Vec3, Vec3, Vec3];
    const q = p.map((v): Pt => [v[2], v[1]]) as [Pt, Pt, Pt];
    const zs = q.map((v) => v[0]), ys = q.map((v) => v[1]);
    return { p, n: t.map(([j, i]) => unit(normals[j]![i]!)) as [Vec3, Vec3, Vec3], q, box: [Math.min(...zs), Math.max(...zs), Math.min(...ys), Math.max(...ys)] as [number, number, number, number] };
  });
  return { s, X, tris, rows, ys: heights.map((h) => h.y) };
}

/** One windscreen pane (z > 0), from its foot at the post round to the outer corner. */
const PANE: Pt[] = [[0.16, 3.61], [0.45, 3.59], [0.8, 3.55], [1.08, 3.49], [1.19, 3.5], [1.24, 3.57], [1.22, 3.68], [1.13, 3.81], [0.98, 3.9], [0.75, 3.98], [0.45, 4.04], [0.2, 4.06], [0.12, 4.03], [0.1, 3.95], [0.1, 3.68]];
const grow = (p: readonly Pt[], w: number): Pt[] => p.map((q, i): Pt => {
  const [a, b] = [p[(i + p.length - 1) % p.length]!, p[(i + 1) % p.length]!];
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [q[0] + ((b[1] - a[1]) / l) * w, q[1] - ((b[0] - a[0]) / l) * w];
});

/** The fairing on the centre line: its half width, the height of its arch's spring and top, the lamps' height. */
export const V8_FAIRING = { half: 0.37, spring: 2.86, top: 3.39, lamps: 3.05, back: 1.25 };
/** The fairing's face: d at height y (raked back with the nose). */
export const fairingD = (y: number): number => -0.06 + 0.115 * (y - V8_FOOT);
export interface V8Bands { y0: number; y1: number; mat: string }

/** A stripe round the nose whose edges change with |z|: [z, y0, y1] from the centre line outward, a knot at the fairing's edge. */
export interface V8Sweep { mat: string; knots: ReadonlyArray<readonly [number, number, number]> }

export interface V8NoseStyle {
  body: string;
  /** Paint round the nose, and across the fairing, by height. */
  bands: readonly V8Bands[];
  /** The hairline round the door and the louvres' shade. */
  shade: string;
  rail: string;
  sweeps?: readonly V8Sweep[];
  /** The fairing's own paint, where it is not the body's; the sweeps then start beside it. */
  fairing?: string;
  /** One large headlight for the pair. */
  singleLamp?: boolean;
  /** The number on the door, or large across the door and the nose. */
  number?: { text: string; mat: string; large: boolean };
}

/** The sweep's quads (z, y) between |z| z0 and z1, both sides of the centre line. */
const sweepQuads = (w: V8Sweep, z0: number, z1: number): Pt[][] => w.knots.slice(1).flatMap((b, i) => {
  const a = w.knots[i]!;
  return a[0] < z0 - 1e-9 || b[0] > z1 + 1e-9 ? [] : [1, -1].map((s): Pt[] => [[s * a[0], a[1]], [s * b[0], b[1]], [s * b[0], b[2]], [s * a[0], a[2]]]);
});

/** A flat polygon (z, y) on the fairing's raked face, `proud` off it. */
export function onFairing(m: MeshBuilder, X: (d: number) => number, mat: string, polys: readonly (readonly Pt[])[], proud: number): void {
  const pts: Vec3[] = [];
  for (const p of polys) for (let i = 1; i + 1 < p.length; i++) for (const [z, y] of [p[0]!, p[i]!, p[i + 1]!]) pts.push([X(fairingD(y) - proud), y, z]);
  if (pts.length) m.facets(mat, pts, [1, 0, 0]);
}

/** Everything ahead of the join over the foot, drawn on the +x end. */
export function drawV8Nose(m: MeshBuilder, n: F7Nose, st: V8NoseStyle): void {
  const X = n.X, F = V8_FAIRING;
  m.scope("surface", () => {
    for (const t of n.tris) m.tri(st.body, ...t.p);
    const foot = n.rows[0]!, pts: Vec3[] = [];
    for (let i = 0; i + 1 < foot.length; i++) pts.push([X(V8_JOIN), V8_FOOT, 0], foot[i]!, foot[i + 1]!);
    m.facets("underframe", pts, [0, -1, 0]);
  });
  m.scope("paint", () => { for (const b of st.bands) paintNose(m, n, b.mat, [box(-1.6, 1.6, b.y0, b.y1)], 0.004);
    for (const w of st.sweeps ?? []) paintNose(m, n, w.mat, sweepQuads(w, F.half, 1.6), 0.004);
  });
  m.scope("windscreen", () => {
    for (const s of [1, -1]) {
      const at = (p: readonly Pt[]): Pt[] => p.map(([z, y]): Pt => [s * z, y]);
      paintNose(m, n, "rubber", [at(grow(PANE, 0.035))], 0.006);
      paintNose(m, n, "cabGlass", [at(PANE)], 0.012);
      const P = (z: number, y: number, o: number): Vec3 => [X(v8Depth(n.s, z, y) - o), y, s * z];
      m.scope("wiper", () => m.rod("black", P(0.72, 4.04, 0.03), P(0.52, 3.68, 0.05), 0.012, 4));
      // the drip rail over the pane
      m.rod(st.body, P(0.3, 4.13, 0.02), P(0.85, 4.03, 0.02), 0.014, 4);
    }
  });
  m.scope("fairing", () => {
    const ring: Pt[] = [[-F.half, V8_FOOT], [F.half, V8_FOOT]];
    for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI; ring.push([F.half * Math.cos(a), F.spring + (F.top - F.spring) * Math.sin(a)]); }
    m.slab(st.fairing ?? st.body, ring.map(([z, y]): Vec3 => [X(fairingD(y)), y, z]), [-F.back, 0.02, 0]);
    const edges: V8Bands[] = [];
    if (!st.fairing) for (const w of st.sweeps ?? []) {
      onFairing(m, X, w.mat, sweepQuads(w, 0, F.half), 0.004);
      const edge = w.knots.find((k) => k[0] === F.half);
      if (edge) edges.push({ y0: edge[1], y1: edge[2], mat: w.mat });
    }
    for (const b of [...st.bands, ...edges]) {
      if (st.bands.includes(b)) onFairing(m, X, b.mat, [box(-F.half, F.half, b.y0, b.y1)], 0.004);
      // the band round the fairing's cheeks to where it meets the nose
      for (const s of [1, -1]) {
        const z = s * (F.half + 0.004);
        const q: Vec3[] = [[X(fairingD(b.y0) - 0.004), b.y0, z], [X(fairingD(b.y0) + 0.3), b.y0, z], [X(fairingD(b.y1) + 0.3), b.y1, z], [X(fairingD(b.y1) - 0.004), b.y1, z]];
        m.facets(b.mat, [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [0, 0, s]);
      }
    }
    m.scope("door", () => {
      const [h, y0, y1, r] = [0.29, V8_FOOT + 0.06, 2.83, 0.1];
      onFairing(m, X, st.shade, line([[-h, y0], [h, y0], [h, y1 - r], [h - r * 0.3, y1 - r * 0.3], [h - r, y1], [-h + r, y1], [-h + r * 0.3, y1 - r * 0.3], [-h, y1 - r]], 0.016, true), 0.012);
      onFairing(m, X, st.shade, [0, 1, 2, 3].map((k) => box(-0.1, 0.1, 1.64 + k * 0.06, 1.665 + k * 0.06)), 0.012);
      const x = X(fairingD(2.2));
      block(m, st.rail, x - 0.01, x + 0.05, 2.18, 2.22, 0.18, 0.24);
    });
    m.scope("headlights", () => {
      const k = st.singleLamp ? 1.6 : 1;
      for (const z of st.singleLamp ? [0] : [-0.15, 0.15]) {
        const x = X(fairingD(F.lamps));
        const c = (r: number) => ngon(16, r * k, 0, z, F.lamps);
        m.sweep("steel", "x", c(0.135), x - 0.06, c(0.13), x + 0.035);
        m.sweep("lampHead", "x", c(0.105), x + 0.035, c(0.1), x + 0.045);
      }
    });
  });
  if (st.number) m.scope("nose number", () => {
    const { text, mat, large } = st.number!;
    if (!large) { onFairing(m, X, mat, frontText(text, 0, 2.6, 0.17, 0.1, 0.025, 0.026), 0.016); return; }
    // the two middle digits on the door, the outer two on the nose beside the fairing
    const digit = (i: number, z: number): Pt[][] => frontText(text[i]!, z, 2.3, 0.32, 0.23, 0, 0.065).map((t) => t.map(([u, y]): Pt => [u - 0.2 * (y - 2.46), y]));
    onFairing(m, X, mat, [...digit(1, 0.15), ...digit(2, -0.15)], 0.016);
    paintNose(m, n, mat, [...digit(0, 0.6), ...digit(3, -0.6)], 0.006);
  });
  m.scope("handrails", () => {
    // from the fairing's cheeks beside the door's head down round the nose to its lower corners
    for (const s of [1, -1]) {
      const P = (z: number, y: number, o: number): Vec3 => [X(v8Depth(n.s, z, y) - o), y, s * z];
      const q: [Vec3, Vec3] = [P(0.42, 2.8, 0.19), P(1.14, 1.72, 0.13)];
      m.rod(st.rail, q[0], q[1], 0.018, 5);
      m.rod(st.rail, P(0.42, 2.8, -0.03), q[0], 0.018, 5);
      m.rod(st.rail, P(1.14, 1.72, -0.03), q[1], 0.018, 5);
    }
  });
  m.scope("tail lamps", () => {
    for (const s of [1, -1]) {
      const P = (z: number, y: number): Vec3 => [X(v8Depth(n.s, z, y)), y, s * z];
      const p = P(1.12, 2.78);
      m.sweep(st.body, "x", ngon(8, 0.075, 0, p[2], p[1]), p[0] - 0.12, ngon(8, 0.065, 0, p[2], p[1]), p[0] + 0.09);
      m.sweep("lampRed", "x", ngon(8, 0.048, 0, p[2], p[1]), p[0] + 0.09, ngon(8, 0.046, 0, p[2], p[1]), p[0] + 0.1);
    }
  });
}

/** The buffer beam with its warning stripes, the deck over it, the pilot of flat bars over its `gap` paint and the hose: `X` maps d, the beam's face at `beam`. */
export function drawV8Beam(m: MeshBuilder, X: (d: number) => number, beam: number, stripe: string, base: string, gap: string): void {
  m.scope("deck", () => {
    // the deck plate round the nose's foot, cut back at its corners
    const pts: Pt[] = [[-0.62, 0.55], [-0.62, -0.55], [0.0, -1.3], [0.85, -1.36], [0.85, 1.36], [0.0, 1.3]];
    m.slab("underframe", pts.map(([d, z]): Vec3 => [X(d), V8_FOOT - 0.03, z]), [0, -0.11, 0]);
  });
  m.scope("buffer beam", () => {
    block(m, "underframe", beam - 0.55, beam, 0.78, 1.3, -1.36, 1.36);
    const pane = (mat: string, poly: readonly Pt[], o: number) => m.slab(mat, poly.map(([z, y]): Vec3 => [beam + o, y, z]), [-0.02, 0, 0]);
    for (const s of [1, -1]) {
      pane(base, box(s * 0.42, s * 1.35, 0.8, 1.28), 0.012);
      for (let k = 0; k < 4; k++) { const z = 0.5 + k * 0.22; pane(stripe, [[s * z, 0.8], [s * (z + 0.08), 0.8], [s * (z + 0.2), 1.28], [s * (z + 0.12), 1.28]], 0.018); }
      // the rubber pad where the buffer stood
      block(m, "rubber", beam + 0.012, beam + 0.12, 0.92, 1.18, ...side(s, 0.84, 1.14));
      m.rod("handrail", [beam - 0.04, 1.3, s * 1.28], [beam - 0.04, 1.44, s * 1.28], 0.018, 5);
      m.rod("handrail", [beam - 0.04, 1.44, s * 1.28], [beam - 0.04, 1.44, s * 0.55], 0.018, 5);
    }
  });
  m.scope("pilot", () => {
    // a bowed frame of flat bars under the beam
    const zs = [0, 0.45, 0.85, 1.1];
    const xAt = (z: number) => beam + 0.05 - 0.22 * (z / 1.1) ** 2;
    const bar = (mat: string, y0: number, y1: number, o: number) => {
      for (const s of [1, -1]) for (let i = 0; i + 1 < zs.length; i++) {
        const [a, b] = [zs[i]!, zs[i + 1]!];
        m.slab(mat, [[xAt(a) + o, y0, s * a], [xAt(b) + o, y0, s * b], [xAt(b) + o, y1, s * b], [xAt(a) + o, y1, s * a]], [-0.04, 0, 0]);
      }
    };
    bar(gap, 0.2, 0.74, -0.05);
    for (const y of [0.18, 0.33, 0.48, 0.63]) bar(base, y, y + 0.09, 0);
  });
  m.scope("hose", () => {
    const q: Vec3[] = [[beam, 0.88, 0.36], [beam + 0.16, 0.72, 0.36], [beam + 0.2, 0.52, 0.3], [beam + 0.2, 0.42, 0.14]];
    for (let i = 0; i + 1 < q.length; i++) m.rod("hose", q[i]!, q[i + 1]!, 0.028, 6);
  });
}

