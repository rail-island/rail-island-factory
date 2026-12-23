// The BR Standard Class 9F (1'E h2, 1954) as two of its preserved engines run:
// 92203 Black Prince in plain black and 92220 Evening Star in lined Brunswick
// green with a copper-capped chimney, both with the double chimney and the
// 5000 gallon BR1G tender. Drawn on the steam kit's running gear
// (steamLoco.ts, steamGear.ts) with a body of its own.
//
// Measured on photographs (assets/br-9f) through three cameras fitted together to
// the known axles: 92203's right side and front right, 92220 with its tender from
// the right, most points within 2 px of 1280. Published: 20.17 m over the buffers,
// wheels 3 ft 0 in, 5 ft 0 in and 3 ft 3 1/2 in, engine wheelbase 8 ft 6 in +
// 4 x 5 ft 5 in, tender 2 x 7 ft 0 in, stroke 28 in, 3.99 m high.
//   smokebox 1.42 - 3.85 m, its axis 2.84; barrel crown 3.73 rising to 3.79; the
//   firebox's shoulder at 8.5, crown 3.85; chimney 2.68, top feed 4.5, dome 6.3;
//   board 2.32 m high, down from 1.46 to the front platform at 1.31; plates 0.64 -
//   2.93, up to 3.42; frames' top 1.66, the boiler's underside 1.9; cab 10.76 -
//   12.72, its front sheets angled in plan, sill 1.65; tank 13.48 - 19.42.
// See docs/models/recognisable-steam.md.
//
// Every length is in metres along the locomotive from its front buffer heads
// (the tender: from its own front end), y up from the rail top.

import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { LocoSpec } from "./steamLoco.ts";
import { mirrored, type Pt, type Steam } from "./steamParts.ts";
import type { WorldSteam } from "./steamWorld.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";

const mat = (hex: string, r: number): MaterialSpec => ({ color: hex, roughness: r });
const metal = (hex: string, r: number): MaterialSpec => ({ color: hex, metallic: 0.35, roughness: r });

const COMMON: Record<string, MaterialSpec> = {
  smokebox: mat("#2d2f33", 0.6),
  door: mat("#26282b", 0.5),
  shield: mat("#2a2c30", 0.4),
  black: mat("#1e2023", 0.65),
  frame: mat("#1b1c1f", 0.75),
  wheel: mat("#24262a", 0.55),
  platform: mat("#33363a", 0.6),
  roof: mat("#34373b", 0.7),
  inside: mat("#141517", 0.95),
  casing: mat("#2c2e32", 0.4),
  fitting: metal("#3f4348", 0.5),
  beam: mat("#cf2a20", 0.5),
  figure: mat("#ece2bd", 0.5),
  white: mat("#e9e8e2", 0.5),
  crestGold: mat("#d9b659", 0.5),
  crestRed: mat("#a3202b", 0.5),
  copper: metal("#a9633c", 0.4),
  brass: metal("#b8923f", 0.4),
  lampCase: mat("#e6e5dd", 0.5),
  headMetal: metal("#5a5d60", 0.5),
  bearing: mat("#d8b21e", 0.5),
  coal: mat("#17181a", 0.9),
  coalLump: { color: "#34353a", metallic: 0.1, roughness: 0.6 },
};

/** One of the two engines: its number, name and paint. */
interface Look {
  number: string;
  name: string;
  shed: string;
  /** Where the lamps stand on the front platform. */
  lamps: readonly number[];
  /** Lined orange and black, on every band and panel. */
  lined: boolean;
  /** The chimney, the feed pipes and the front number. */
  chimney: string;
  pipes: string;
  frontFigures: string;
  palette: Record<string, MaterialSpec>;
}

const LOOKS: Record<string, Look> = {
  brBlack: {
    number: "92203", name: "BLACK PRINCE", shed: "83B", lamps: [-0.3], lined: false, chimney: "smokebox", pipes: "fitting", frontFigures: "white",
    palette: { ...COMMON, paint: mat("#26282c", 0.35), sheen: mat("#34373c", 0.4), seam: mat("#393c41", 0.5), steel: metal("#6d7278", 0.45), rod: metal("#868b90", 0.4), tyre: metal("#45484c", 0.45) },
  },
  eveningStar: {
    number: "92220", name: "EVENING STAR", shed: "82F", lamps: [-0.88, 0.88], lined: true, chimney: "copper", pipes: "copper", frontFigures: "brass",
    // the green and the orange of the A3 and A4 in BR green
    palette: { ...COMMON, paint: mat("#25492f", 0.4), sheen: mat("#2f5735", 0.45), seam: mat("#17181a", 0.5), line: mat("#d98a35", 0.5), redLine: mat("#b32a22", 0.5), steel: metal("#a9aeb2", 0.35), rod: metal("#c3c7ca", 0.35), tyre: metal("#45484c", 0.45), headMetal: metal("#8d9093", 0.4), bearing: mat("#3a3d42", 0.5) },
  },
};
const lookOf = (livery: string): Look => LOOKS[livery] ?? LOOKS.brBlack!;

const worldPalette = (l: Look): WorldSteam["palette"] => ({ paint: l.palette.paint!.color, wheel: COMMON.wheel!.color, frame: COMMON.frame!.color, smokebox: COMMON.smokebox!.color });

/** The design's entry in WORLD_STEAM (worldSteamLocos.ts): its title, the measures the table lists and the livery keys. */
export const BR9F_WORLD: { base: WorldSteam; liveries: Record<string, { title: string; palette: WorldSteam["palette"]; number: string }> } = {
  base: { top: 3.95, coupler: "buffers", half: 1.35, title: "BR 9F", lead: 1, coupled: 5, trail: 0, leadD: 0.914, coupledD: 1.524, trailD: 0, boilerR: 0.95, deflectors: "wagner", domes: 1, belpaire: true, palette: worldPalette(LOOKS.brBlack!), tender: { length: 7.07, axles: 3, d: 1.003 }, number: "92203" },
  liveries: {
    brBlack: { title: "BR black", palette: worldPalette(LOOKS.brBlack!), number: "92203" },
    eveningStar: { title: "Evening Star", palette: worldPalette(LOOKS.eveningStar!), number: "92220 EVENING STAR" },
  },
};

// --- the engine's measures ---------------------------------------------------------------------

export const BR9F_PONY = 1.43;
export const BR9F_COUPLED = [4.021, 5.672, 7.323, 8.974, 10.625];
/** Where the engine ends and its tender begins; both together are 20.17 m. */
const END = 13.1;
const TOTAL = 20.168;

/** The board's top, the front platform's and the half width over the valance. */
const RB = 2.32;
const FP = 1.31;
const HALF = 1.35;
/** The beam's outer face behind the buffer heads. */
const BEAM = 0.45;
/** The valance's two edges, point by point: along the platform, up the straight slope, along the board to the cab. */
const VALANCE: Array<[Pt, Pt]> = [
  [[BEAM + 0.01, FP], [BEAM + 0.02, 1.235]], [[1.02, FP], [1.2, 1.235]], [[1.46, RB], [1.63, 2.11]], [[11.23, RB], [11.23, 2.11]],
];

const SMOKEBOX = { x0: 1.42, x1: 3.85, y: 2.84, r: 0.885 };
const BARREL: Array<{ x: number; y: number; r: number }> = [
  { x: SMOKEBOX.x1, y: 2.84, r: 0.9 },
  { x: 5.87, y: 2.838, r: 0.915 },
  { x: 8.3, y: 2.835, r: 0.955 },
];
const FIREBOX_Y = 2.835;
/** The firebox's right half: spread over the wheels below, square-shouldered above. */
const FIREBOX_HALF: Pt[] = [[0.6, 1.95], [1.06, 2.12], [1.1, 2.4], [1.09, 2.75], [1.04, 3.2], [0.985, 3.5], [0.86, 3.72], [0.55, 3.825], [0, 3.85]];
/** Its front edge stands back below the shoulder: the slanting throat seen from the side. */
const throat = (y: number): number => (y >= 3.25 ? 8.52 : 8.52 + (3.25 - y) * 0.98);
/** The boiler rings' angles, degrees; the firebox's shoulders among them. */
const RIGHT = [-72, -54, -36, -20, -5, 10, 21, 34, 46, 61, 76];
const ANGLES = [...RIGHT.slice(4), 90, ...RIGHT.map((a) => 180 - a).reverse(), 270, ...RIGHT.slice(0, 4).map((a) => a + 360)].map((a) => (a * Math.PI) / 180);
const N = ANGLES.length;

/** The cab: its centre front, where the angled front sheet meets the side, its rear. */
const CAB = { x0: 10.76, side: 11.33, x1: 12.72, foot: 1.65, floor: 1.72 };
const INNER = 0.93;
/** The cab roof's right half: the eave, the flat slope over it, the arch. */
const ROOF: Pt[] = [[1.35, 3.32], [1.02, 3.56], [0.75, 3.72], [0.4, 3.835], [0, 3.88]];
/** Along the angled front sheet at half width z. */
const frontX = (z: number): number => (z <= INNER ? CAB.x0 : CAB.x0 + ((z - INNER) / (HALF - INNER)) * (CAB.side - CAB.x0));
const PANES = [[11.38, 11.93], [12.0, 12.53]] as const;
const SILL = 2.57;
const HEAD = 3.24;

const CHIMNEY = { x: 2.68, top: 3.95 };
const DOME = { x: 6.3, top: 3.9 };
const FEED = 4.5;
/** The smoke deflectors: half width, front and rear edge, top. */
const PLATE = { z: 1.2, x0: 0.64, x1: 2.93, top: 3.42 };

const round = (y: number, r: number): Ring => Array.from({ length: N }, (_, i) => [r * Math.cos(ANGLES[i]!), y + r * Math.sin(ANGLES[i]!)]);

/** The barrel's centre height and radius at x. */
function barrelAt(x: number): { y: number; r: number } {
  if (x <= BARREL[0]!.x) return BARREL[0]!;
  for (let i = 1; i < BARREL.length; i++) {
    const [a, b] = [BARREL[i - 1]!, BARREL[i]!];
    if (x > b.x) continue;
    const k = (x - a.x) / (b.x - a.x);
    return { y: a.y + k * (b.y - a.y), r: a.r + k * (b.r - a.r) };
  }
  return BARREL[BARREL.length - 1]!;
}

/** The firebox's section `grow` larger, sampled at the barrel's angles so the two loft into each other. */
function belpaire(grow = 0): Ring {
  const sec = mirrored(FIREBOX_HALF);
  return Array.from({ length: N }, (_, i) => {
    const [c, s] = [Math.cos(ANGLES[i]!), Math.sin(ANGLES[i]!)];
    let best = 0;
    for (let k = 0; k < sec.length; k++) {
      const [a, b] = [sec[k]!, sec[(k + 1) % sec.length]!];
      const [ax, ay, bx, by] = [a[0], a[1] - FIREBOX_Y, b[0], b[1] - FIREBOX_Y];
      const den = c * (by - ay) - s * (bx - ax);
      if (Math.abs(den) < 1e-12) continue;
      const t = (ax * (by - ay) - ay * (bx - ax)) / den;
      const u = (ax * s - ay * c) / den;
      if (t > 0 && u >= -1e-9 && u <= 1 + 1e-9) best = Math.max(best, t);
    }
    return [(best + grow) * c, FIREBOX_Y + (best + grow) * s];
  });
}

// --- drawing helpers ------------------------------------------------------------------------------

/** A ring at source x lofted to one at x2 (both (z, y)). */
function hoop(t: Steam, mt: string, x0: number, s0: Ring, x1: number, s1: Ring, caps = false): void {
  t.m.sweep(mt, "x", s0, t.X(x0), s1, t.X(x1), caps);
}

/** The convex (x, y) outline as a panel on side s, its face at |z| = z, `depth` thick. */
function panel(t: Steam, mt: string, s: number, outline: readonly Pt[], z: number, depth = 0.015): void {
  t.m.slab(mt, outline.map(([x, y]): Vec3 => [t.X(x), y, s * z]), [0, 0, -s * depth]);
}

/** The convex (x, y) outline as one painted face on side s at |z| = z. */
function sheet(t: Steam, mt: string, s: number, outline: readonly Pt[], z: number): void {
  const p = outline.map(([x, y]): Vec3 => [t.X(x), y, s * z]);
  t.m.facets(mt, p.slice(2).flatMap((q, i) => [p[0]!, p[i + 1]!, q]), [0, 0, s]);
}

/** A painted line along (x, y) points on side s, `w` wide, `shift` to the left of the way it runs; mitred. */
function line(t: Steam, mt: string, s: number, pts: readonly Pt[], z: number, w: number, o: { closed?: boolean; shift?: number } = {}): void {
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
  const P = (i: number, e: number): Vec3 => { const d = shift + (e * w) / 2; return [t.X(pts[i]![0] + d * miter[i]![0]), pts[i]![1] + d * miter[i]![1], s * z]; };
  const out: Vec3[] = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const j = (i + 1) % n;
    out.push(P(i, -1), P(j, -1), P(j, 1), P(i, -1), P(j, 1), P(i, 1));
  }
  t.m.facets(mt, out, [0, 0, s]);
}

/** A rectangle in (x, y) with its corners rounded to r, counter-clockwise. */
function rounded(x0: number, x1: number, y0: number, y1: number, r: number, k = 2): Pt[] {
  const out: Pt[] = [];
  for (const [cx, cy, a0] of [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]] as const) {
    for (let i = 0; i <= k; i++) { const a = ((a0 + (90 * i) / k) * Math.PI) / 180; out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  }
  return out;
}

/** Lettering on side s centred at source x, its foot at y. */
function sideText(t: Steam, mt: string, s: number, text: string, x: number, y: number, h: number, w: number, gap: number, z: number, stroke: number): void {
  const u0 = t.X(x) - (s * strokeWidth(text, w, gap)) / 2;
  t.m.facets(mt, strokeText(text, u0, y, h, w, gap, s < 0, stroke).map(([u, v]): Vec3 => [u, v, s * z]), [0, 0, s]);
}

/** Lettering on an end face looking along e, centred at z, its foot at y. */
function endText(t: Steam, mt: string, e: number, text: string, x: number, zc: number, y: number, h: number, w: number, gap: number, stroke: number): void {
  t.m.facets(mt, strokeText(text, zc + (e * strokeWidth(text, w, gap)) / 2, y, h, w, gap, e > 0, stroke).map(([u, v]): Vec3 => [t.X(x), v, u]), [e, 0, 0]);
}

/** A round pipe through model points, its rings carried along the bends; `r` one radius or one a point. */
function pipe(m: MeshBuilder, mt: string, pts: readonly Vec3[], r: number | readonly number[], n = 8): void {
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
function turned(t: Steam, mt: string, x: number, z: number, rows: ReadonlyArray<Pt>, n = 16, len = 0): void {
  const ring = (r: number): Ring => ngon(n, r, Math.PI / n, 0, 0).map(([a, b]): [number, number] => [t.X(x) + a + (Math.sign(a) * len) / 2, z + b]);
  for (let i = 0; i + 1 < rows.length; i++) t.m.loft(mt, ring(rows[i]![0]), rows[i]![1], ring(rows[i + 1]![0]), rows[i + 1]![1], i + 2 === rows.length);
}

const interp = (pts: readonly Pt[], x: number): number => {
  if (x <= pts[0]![0]) return pts[0]![1];
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1]!, pts[i]!];
    if (x <= b[0]) return a[1] + ((x - a[0]) / (b[0] - a[0])) * (b[1] - a[1]);
  }
  return pts[pts.length - 1]![1];
};

/** A buffer beam at end e with its outer face at source x `face`: the red plate with cut lower corners and its rivets, buffers, hook and screw coupling. */
function beam(t: Steam, e: number, face: number, head: number): void {
  const m = t.m;
  const out = (d: number) => face - e * d;
  const D = Math.abs(face - head);
  m.scope("buffer beam", () => {
    const sec = mirrored([[1.06, 0.85], [1.08, 0.98], [1.16, 1.08], [1.24, 1.12], [1.24, FP - 0.004]]);
    t.section("beam", face, face + e * 0.05, sec);
    t.box("black", face + e * 0.045, face + e * 0.16, 0.92, FP - 0.006, -1.1, 1.1);
    // rivets: flat four-sided heads in two rows and over the buffers' bases
    const rivet = (z: number, y: number) => {
      const [X, X1] = [t.X(face), t.X(out(0.02))];
      const r = 0.024;
      const q: Vec3[] = [[X, y - r, z - r], [X, y - r, z + r], [X, y + r, z + r], [X, y + r, z - r]];
      m.facets("beam", q.flatMap((p, i): Vec3[] => [p, q[(i + 1) % 4]!, [X1, y, z]]), [e, 0, 0]);
    };
    for (const z of [-1.17, -1.0, -0.8, -0.6, -0.4, -0.2, 0.2, 0.4, 0.6, 0.8, 1.0, 1.17]) rivet(z, 1.262);
    for (const z of [-0.6, -0.4, 0.4, 0.6]) for (const y of [1.15, 1.03, 0.91]) rivet(z, y);
  });
  m.scope("buffers", () => {
    const y = 1.054;
    for (const z of [-0.87, 0.87]) {
      t.box("beam", face + e * 0.01, out(0.03), y - 0.17, y + 0.17, z - 0.17, z + 0.17);
      hoop(t, "beam", out(0.025), ngon(10, 0.145, 0, z, y), out(0.3), ngon(10, 0.088, 0, z, y), false);
      t.cylX("fitting", out(0.29), out(0.44), z, y, 0.085, 6);
      const [h1, h2] = [ngon(16, 0.225, 0, z, y), ngon(16, 0.13, 0, z, y)];
      hoop(t, "headMetal", out(D - 0.045), h1, out(D - 0.018), h1, true);
      hoop(t, "headMetal", out(D - 0.018), h1, head, h2, true);
    }
  });
  m.scope("coupling", () => {
    const X = (d: number) => t.X(out(d));
    t.box("black", face + e * 0.01, out(0.03), 0.95, 1.15, -0.08, 0.08);
    pipe(m, "black", [[X(0), 1.06, 0], [X(0.13), 1.04, 0], [X(0.2), 1.09, 0], [X(0.17), 1.16, 0]], 0.04, 5);
    for (const z of [-0.06, 0.06]) m.rod("black", [X(0.16), 1.08, z], [X(0.13), 0.78, z], 0.02, 4);
    m.rod("black", [X(0.13), 0.78, -0.11], [X(0.13), 0.78, 0.11], 0.03, 6);
    m.rod("black", [X(0.13), 0.8, 0], [X(0.11), 0.5, 0], 0.03, 6);
    m.rod("black", [X(0.11), 0.52, -0.13], [X(0.11), 0.52, 0.13], 0.026, 6);
  });
}

/** The vacuum brake's hose and the steam heating's at end e, both hanging from the beam beside the coupling. */
function hoses(t: Steam, e: number, face: number): void {
  const X = (d: number) => t.X(face - e * d);
  const S = (d: number, y: number, z: number): Vec3 => [X(d), y, e * z];
  t.m.scope("hoses", () => {
    pipe(t.m, "black", [S(-0.02, 1.0, 0.2), S(0.12, 0.98, 0.24), S(0.17, 0.88, 0.36), S(0.16, 0.7, 0.41), S(0.08, 0.6, 0.33)], 0.048, 6);
    pipe(t.m, "black", [S(0.02, 0.93, -0.3), S(0.09, 0.86, -0.32), S(0.1, 0.64, -0.38), S(0.07, 0.48, -0.5), S(0.0, 0.46, -0.6)], 0.042, 6);
  });
}

/** An oil-pattern lamp in its white case on a lamp iron, its lens facing end e. */
function lamp(t: Steam, e: number, x: number, y: number, z: number): void {
  const m = t.m;
  m.scope("lamp", () => {
    t.box("lampCase", x, x + e * 0.16, y, y + 0.22, z - 0.085, z + 0.085);
    t.cylY("lampCase", x + e * 0.08, z, y + 0.21, y + 0.31, 0.055, 8);
    const X = t.X(x);
    // the lens in its black rim, both flat on the case
    for (const [mt, r, d] of [["fitting", 0.076, 0.004], ["lampHead", 0.056, 0.009]] as const) {
      const q = ngon(10, r, 0, z, y + 0.12).map(([a, b]): Vec3 => [X + e * d, b, a]);
      m.facets(mt, q.slice(2).flatMap((p, i) => [q[0]!, q[i + 1]!, p]), [e, 0, 0]);
    }
    pipe(m, "fitting", [[X - e * 0.08, y + 0.28, z - 0.05], [X - e * 0.08, y + 0.4, z - 0.03], [X - e * 0.08, y + 0.4, z + 0.03], [X - e * 0.08, y + 0.28, z + 0.05]], 0.01, 3);
    t.box("fitting", x + e * 0.162, x + e * 0.178, y - 0.005, y + 0.27, z - 0.03, z + 0.03);
  });
}

/** The mirrored point of a right-side one. */
const at3 = (t: Steam, s: number, x: number, y: number, z: number): Vec3 => [t.X(x), y, s * z];

/** Two rings of points joined by facets turned away from the boiler's axis and `ahead`; `skip` leaves out the ones pointing below it. */
function wrap(t: Steam, mt: string, a: readonly Vec3[], b: readonly Vec3[], skip = -2, ahead = 0): void {
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    const ang = (ANGLES[i]! + (j ? ANGLES[j]! : Math.PI * 2)) / 2;
    if (Math.sin(ang) < skip) continue;
    t.m.facets(mt, [a[i]!, a[j]!, b[j]!, a[i]!, b[j]!, b[i]!], [ahead, Math.sin(ang), Math.cos(ang)]);
  }
}

/** A panel's lining on side s: orange, black, orange. */
function lining(t: Steam, s: number, p: readonly Pt[], z: number, closed = true): void {
  line(t, "seam", s, p, z, 0.034, { closed });
  for (const shift of [-0.022, 0.022]) line(t, "line", s, p, z + 0.002, 0.012, { closed, shift });
}

// --- the engine's body ---------------------------------------------------------------------------

function smokebox(t: Steam, look: Look): void {
  const m = t.m;
  const { x0, x1, y, r } = SMOKEBOX;
  const X0 = t.X(x0);
  m.scope("smokebox", () => {
    hoop(t, "smokebox", x0 + 0.05, round(y, r), x1, round(y, r), true);
    // the joint ring to the barrel, its rivets
    hoop(t, "smokebox", x1 - 0.06, round(y, r + 0.028), x1 + 0.06, round(y, r + 0.028), true);
    for (let i = 0; i < 17; i++) {
      const [x, g] = [x1, 0.028];
      const a = ((-22 + (224 * i) / 16) * Math.PI) / 180;
      const at = (d: number, w: number, h: number): Vec3 => [t.X(x) + d, y + (r + g + h) * Math.sin(a) + w * Math.cos(a), (r + g + h) * Math.cos(a) - w * Math.sin(a)];
      const q = [at(-0.016, 0, -0.012), at(0, -0.016, -0.012), at(0.016, 0, -0.012), at(0, 0.016, -0.012)];
      m.facets("smokebox", q.flatMap((p, k): Vec3[] => [p, q[(k + 1) % 4]!, at(0, 0, 0.012)]), [0, Math.sin(a), Math.cos(a)]);
    }
    // the saddle on the frames
    hoop(t, "black", 1.626, [[-0.62, 1.6], [0.62, 1.6], [0.55, 2.12], [-0.55, 2.12]], 3.5, [[-0.62, 1.6], [0.62, 1.6], [0.55, 2.12], [-0.55, 2.12]], true);
  });
  m.scope("smokebox door", () => {
    // the rounded front ring, its seat, the shallow dished door filling nearly all of it
    const R: Pt[] = [[r, -0.05], [r - 0.045, 0], [0.752, 0.001]];
    for (let i = 0; i + 1 < R.length; i++) hoop(t, "smokebox", x0 - R[i]![1], round(y, R[i]![0]), x0 - R[i + 1]![1], round(y, R[i + 1]![0]));
    const D: Pt[] = [[0.752, 0.03], [0.715, 0.055], [0.38, 0.11]];
    hoop(t, "door", x0 + 0.03, round(y, 0.752), x0 - 0.03, round(y, 0.752));
    for (let i = 0; i + 1 < D.length; i++) hoop(t, "door", x0 - D[i]![1], round(y, D[i]![0]), x0 - D[i + 1]![1], round(y, D[i + 1]![0]), i + 2 === D.length);
    const dish = [...D].reverse();
    const at = (z: number, dy: number, off = 0.02) => X0 + interp(dish, Math.hypot(z, dy)) + off;
    // the two short hinge straps on the engine's left and the vertical pin they turn on
    for (const [dy, end] of [[0.27, -0.33], [-0.23, -0.2]] as const) {
      const zs = [-0.7, -0.5, end];
      for (let i = 0; i + 1 < zs.length; i++) {
        const [a, b] = [zs[i]!, zs[i + 1]!];
        const [ha, hb] = [0.04 - i * 0.006, 0.034 - i * 0.012];
        m.slab("fitting", [[at(a, dy), y + dy - ha, a], [at(b, dy), y + dy - hb, b], [at(b, dy), y + dy + hb, b], [at(a, dy), y + dy + ha, a]], [-0.03, 0, 0]);
      }
      t.box("fitting", x0 - 0.052, x0 + 0.01, y + dy - 0.055, y + dy + 0.055, -0.775, -0.692);
    }
    m.rod("fitting", [X0 + 0.035, y - 0.34, -0.74], [X0 + 0.035, y + 0.38, -0.74], 0.018, 5);
    // the dart and its two handles, one across to the engine's left and one down
    m.sweep("fitting", "x", ngon(12, 0.085, 0, 0, y + 0.06), X0 + 0.11, ngon(12, 0.075, 0, 0, y + 0.06), X0 + 0.14);
    m.rod("fitting", [X0 + 0.13, y + 0.06, 0], [X0 + 0.23, y + 0.06, 0], 0.028, 6);
    m.rod("headMetal", [X0 + 0.215, y + 0.06, 0.02], [X0 + 0.215, y + 0.06, -0.34], 0.016, 6);
    m.rod("headMetal", [X0 + 0.185, y + 0.08, 0], [X0 + 0.185, y - 0.32, 0.03], 0.016, 6);
    // the handrail over the number plate, the lamp iron at the top
    const rail = y + 0.47;
    m.rod("fitting", [X0 + 0.155, rail, -0.54], [X0 + 0.155, rail, 0.54], 0.02, 6);
    for (const z of [-0.48, 0.48]) m.rod("fitting", [X0 + 0.02, rail, z], [X0 + 0.17, rail, z], 0.024, 6);
    t.box("fitting", x0 - 0.13, x0 - 0.145, y + 0.62, y + 0.82, -0.03, 0.03);
    t.box("fitting", x0 - 0.01, x0 - 0.145, y + 0.6, y + 0.622, -0.03, 0.03);
  });
  m.scope("number plate", () => {
    const f = x0 - 0.115;
    const yc = y + 0.325;
    t.box("door", f + 0.07, f - 0.012, yc - 0.092, yc + 0.092, -0.315, 0.315);
    endText(t, look.frontFigures, 1, look.number, f - 0.017, 0, yc - 0.065, 0.13, 0.078, 0.028, 0.026);
    // the shed plate
    const p = x0 - 0.112;
    const oval = (a: number, b: number): Ring => ngon(12, 1, 0, 0, 0).map(([u, v]) => [u * a, y - 0.44 + v * b]);
    hoop(t, "white", p + 0.055, oval(0.105, 0.078), p, oval(0.105, 0.078), true);
    hoop(t, "door", p + 0.02, oval(0.092, 0.066), p - 0.004, oval(0.092, 0.066), true);
    endText(t, "white", 1, look.shed.slice(0, 2), p - 0.008, 0, y - 0.435, 0.05, 0.036, 0.016, 0.012);
    endText(t, "white", 1, look.shed.slice(2), p - 0.008, 0, y - 0.497, 0.045, 0.034, 0.016, 0.012);
  });
}

function boiler(t: Steam, look: Look): void {
  const m = t.m;
  const ring3 = (x: number, r: Ring): Vec3[] => r.map(([z, y]): Vec3 => [t.X(x), y, z]);
  const last = BARREL[BARREL.length - 1]!;
  const front = belpaire();
  const face3: Vec3[] = front.map(([z, y]): Vec3 => [t.X(throat(y)), y, z]);
  m.scope("boiler", () => {
    for (let i = 0; i + 1 < BARREL.length; i++) {
      const [a, b] = [BARREL[i]!, BARREL[i + 1]!];
      hoop(t, "paint", a.x, round(a.y, a.r), b.x, round(b.y, b.r));
    }
  });
  m.scope("firebox", () => {
    // the barrel runs on to the slanting throat, whose edge spreads out into the firebox's flanks
    const br = round(last.y, last.r);
    const body: Vec3[] = br.map(([z, y]): Vec3 => [t.X(Math.max(last.x + 0.01, throat(y) - 0.04)), y, z]);
    wrap(t, "paint", ring3(last.x, br), body);
    wrap(t, "sheen", body, face3, -2, 3);
    // it ends inside the cab, behind the angled front sheets
    const end = ring3(CAB.x0 + 0.26, front);
    wrap(t, "paint", face3, end);
    m.facets("black", end.slice(2).flatMap((p, i) => [end[0]!, end[i + 1]!, p]), [-1, 0, 0]);
    // washout plugs along the shoulder, two inspection doors over it, the seam before the cab
    for (const s of [-1, 1]) {
      for (const x of [8.95, 9.3, 9.65, 10.0]) sheet(t, "inside", s, ngon(6, 0.035, 0, x, 3.36) as Pt[], 1.03);
      for (const x of [8.95, 10.05]) turned(t, "black", x, s * 0.68, [[0.075, 3.74], [0.06, 3.815]], 6, 0.06);
    }
  });
  m.scope("boiler bands", () => {
    const strip = (x: number, w: number, mt: string, g: number, sec: (x: number) => Ring, at = (_y: number) => 0) => {
      const [p, q] = [sec(x - w / 2), sec(x + w / 2)];
      const lift = (r: Ring, X: number): Vec3[] => r.map(([z, y], i): Vec3 => [t.X(X + at(y)), y + g * Math.sin(ANGLES[i]!), z + g * Math.cos(ANGLES[i]!)]);
      wrap(t, mt, lift(p, x - w / 2), lift(q, x + w / 2), -0.55);
    };
    const barrel = (x: number): Ring => { const b = barrelAt(x); return round(b.y, b.r); };
    for (const x of [4.0, 4.86, 5.9, 7.18, 7.98]) {
      if (look.lined) strip(x, 0.072, "line", 0.004, barrel);
      strip(x, look.lined ? 0.046 : 0.035, "seam", 0.006, barrel);
    }
    if (look.lined) strip(9.75, 0.072, "line", 0.004, () => front);
    strip(9.75, look.lined ? 0.046 : 0.035, "seam", 0.006, () => front);
  });
}

function mountings(t: Steam, look: Look): void {
  const m = t.m;
  m.scope("chimney", () => {
    // the double chimney: a black foot, a long low casing (copper on 92220) under a broad flat rim,
    // two blast pipes in it
    const { x, top } = CHIMNEY;
    const crown = SMOKEBOX.y + SMOKEBOX.r;
    m.emit("smoke", [t.X(x), top, 0], 0.26);
    turned(t, "smokebox", x, 0, [[0.36, crown - 0.13], [0.265, crown + 0.03]], 16, 0.32);
    turned(t, look.chimney, x, 0, [[0.265, crown + 0.03], [0.25, crown + 0.1], [0.27, crown + 0.15], [0.335, top - 0.055], [0.31, top]], 16, 0.32);
    for (const d of [-0.2, 0.2]) t.cylY("coal", x + d, 0, top - 0.02, top + 0.003, 0.17, 12);
  });
  m.scope("dome", () => turned(t, "paint", DOME.x, 0, [[0.4, 3.64], [0.34, 3.785], [0.21, 3.88], [0.09, DOME.top]], 16, 0.12));
  m.scope("top feed", () => {
    // the clack box on each flank of the crown, its delivery pipe down to the board
    const b = barrelAt(FEED);
    for (const s of [-1, 1]) {
      const on = (deg: number, off: number, dx = 0): Vec3 => { const a = (deg * Math.PI) / 180; return at3(t, s, FEED + dx, b.y + (b.r + off) * Math.sin(a), (b.r + off) * Math.cos(a)); };
      m.rod("fitting", on(66, -0.03), on(66, 0.15), 0.075, 8);
      m.rod("fitting", on(66, 0.09, -0.12), on(66, 0.09, 0.12), 0.05, 6);
      pipe(m, look.pipes, [on(60, 0.09), on(48, 0.045), on(28, 0.035), on(6, 0.035), on(-14, 0.04), on(-33, 0.05)], 0.036, 5);
    }
  });
  m.scope("safety valves", () => {
    for (const s of [-1, 1]) turned(t, "fitting", 7.5, s * 0.17, [[0.1, 3.7], [0.1, 3.805], [0.07, 3.815], [0.075, 3.92]], 8);
  });
  m.scope("steam manifold", () => {
    // on the firebox before the cab, its pipes down the flank and through the board to the injectors
    t.box("fitting", 10.3, 10.42, 3.83, 3.9, -0.42, 0.42);
    for (const s of [-1, 1]) {
      const P = (x: number, y: number, z: number): Vec3 => at3(t, s, x, y, z);
      const runs = [0, 0.12];
      runs.forEach((d, k) => {
        const g = 0.035 + (k % 2) * 0.012;
        pipe(m, look.pipes, [P(10.36, 3.875, 0.3 + k * 0.05), P(10.36 + d, 3.86 + g, 0.56), P(10.38 + d, 3.74 + g, 0.86 + g), P(10.44 + d, 3.3, 1.04 + g), P(10.42 + d, 2.75, 1.115 + g), P(10.4 + d, RB, 1.14 + g)], 0.026, 4);
      });
      m.slab("fitting", [P(10.36, 2.86, 1.18), P(10.7, 2.86, 1.18), P(10.7, 2.82, 1.18), P(10.36, 2.82, 1.18)], [0, 0, -s * 0.1]);
    }
  });
  m.scope("handrails", () => {
    const y = 3.25;
    for (const s of [-1, 1]) {
      m.rod("fitting", [t.X(3.02), y, s * 1.0], [t.X(8.5), y, s * 1.0], 0.02, 6);
      m.rod("fitting", [t.X(8.5), y, s * 1.0], [t.X(10.5), y, s * 1.12], 0.02, 6);
      for (const x of [3.1, 4.25, 5.75, 7.4]) {
        const b = x < SMOKEBOX.x1 ? SMOKEBOX : barrelAt(x);
        const z = Math.sqrt(b.r ** 2 - (y - 0.03 - b.y) ** 2) - 0.03;
        m.rod("fitting", [t.X(x), y - 0.03, s * z], [t.X(x), y, s * 1.0], 0.02, 4);
      }
      m.rod("fitting", [t.X(9.6), y, s * 1.0], [t.X(9.6), y, s * 1.065], 0.02, 5);
    }
  });
  m.scope("ejector and regulator", () => {
    // on the driver's side: the ejector's exhaust pipe into the smokebox, the valves at its front, the reversing shaft
    const P = (x: number, y: number, z: number): Vec3 => [t.X(x), y, -z];
    pipe(m, "fitting", [P(3.55, 2.72, 0.8), P(3.6, 2.72, 0.98), P(3.8, 2.72, 1.03), P(10.7, 2.66, 1.16)], [0.05, 0.05, 0.045, 0.045], 6);
    m.rod("steel", P(3.4, 2.98, 0.98), P(10.7, 2.98, 1.16), 0.018, 5);
    t.box("fitting", 3.98, 4.22, 2.86, 3.1, -1.07, -0.86);
    m.rod("fitting", P(3.62, 2.98, 0.8), P(4.0, 2.98, 0.96), 0.06, 8);
    m.rod("fitting", P(4.1, 3.06, 0.97), P(4.1, 3.2, 0.97), 0.05, 6);
  });
  m.scope("board fittings", () => {
    for (const s of [-1, 1]) {
      // the sand boxes' fillers leaning out over the board
      for (const x of [3.32, 6.23, 8.43]) {
        t.sideBox("black", s, x - 0.17, x + 0.17, RB - 0.01, RB + 0.06, 1.0, 1.2);
        m.rod("black", at3(t, s, x, RB + 0.03, 1.02), at3(t, s, x, RB + 0.1, 1.17), 0.075, 6);
      }
      // the lubricator in its opening of the valance, its rod down to the link
      t.sideBox("inside", s, 4.12, 4.42, 2.13, RB - 0.02, HALF - 0.012, HALF + 0.004);
      t.cylZ("fitting", 4.24, 2.24, s > 0 ? HALF : -(HALF + 0.03), s > 0 ? HALF + 0.03 : -HALF, 0.06, 8);
      m.rod("steel", at3(t, s, 4.27, 2.24, HALF - 0.03), at3(t, s, 4.29, 1.42, 1.28), 0.014, 5);
      m.rod("steel", at3(t, s, 4.29, 1.42, 1.28), at3(t, s, 5.72, 1.42, 1.22), 0.016, 5);
      // the cylindrical oil reservoir and the pipes slung under the board
      t.cylX("fitting", 6.15, 6.72, s * 1.1, 1.99, 0.09, 8);
      m.rod("fitting", at3(t, s, 6.9, 2.07, 1.0), at3(t, s, 9.3, 2.02, 1.0), 0.02, 4);
    }
  });
}

/** The board on its brackets clear of the wheels, the valance, the front slope with its steps. */
function board(t: Steam, look: Look): void {
  const m = t.m;
  m.scope("board", () => {
    for (const s of [-1, 1]) {
      t.sideBox("platform", s, 1.46, 10.9, RB - 0.04, RB, 0.7, HALF - 0.022);
      // brackets out from the frames, the only thing between the wheels and the boiler
      for (const x of [4.85, 6.95, 8.6]) m.slab("black", [at3(t, s, x, RB - 0.042, HALF - 0.03), at3(t, s, x, RB - 0.13, HALF - 0.03), at3(t, s, x, 1.62, 0.6), at3(t, s, x, 1.62, 0.5), at3(t, s, x, RB - 0.042, 0.72)], [-0.03, 0, 0]);
    }
    t.box("platform", BEAM + 0.012, 1.52, FP - 0.04, FP, -(HALF - 0.022), HALF - 0.022);
  });
  m.scope("valance", () => {
    for (const s of [-1, 1]) {
      const z = HALF;
      for (let i = 0; i + 1 < VALANCE.length; i++) {
        const [[a, b], [c, d]] = [VALANCE[i]!, VALANCE[i + 1]!];
        m.slab("paint", [a, c, d, b].map(([x, y]) => at3(t, s, x, y, z)), [0, 0, -s * 0.02]);
      }
      if (!look.lined) continue;
      const edge = (k: number): Pt[] => VALANCE.map(([a, b]): Pt => [b[0] + k * (a[0] - b[0]), b[1] + k * (a[1] - b[1])]);
      line(t, "seam", s, edge(0.21), z + 0.002, 0.03);
      line(t, "line", s, edge(0.37), z + 0.003, 0.012);
    }
  });
  m.scope("front steps", () => {
    for (const s of [-1, 1]) {
      // the slope behind the valance and its two treads
      const P = (x: number, y: number, z: number) => at3(t, s, x, y, z);
      m.slab("black", [P(1.05, FP, HALF - 0.022), P(1.48, RB - 0.02, HALF - 0.022), P(1.48, RB - 0.02, PLATE.z), P(1.05, FP, PLATE.z)], [-0.02, 0, 0]);
      for (const [x, y] of [[1.35, 2.02], [1.2, 1.66]] as const) t.sideBox("fitting", s, x - 0.23, x, y - 0.02, y, PLATE.z + 0.012, HALF - 0.022);
    }
  });
  m.scope("front plates", () => {
    // the curved sheet from under the smokebox to the platform, the two gussets before it, the box between them
    const C: Pt[] = [[1.5, 2.06], [1.4, 1.92], [1.3, 1.7], [1.25, 1.5], [1.24, FP - 0.02]];
    for (let i = 0; i + 1 < C.length; i++) {
      const [a, b] = [C[i]!, C[i + 1]!];
      m.slab("shield", [[t.X(a[0]), a[1], -1.185], [t.X(b[0]), b[1], -1.185], [t.X(b[0]), b[1], 1.185], [t.X(a[0]), a[1], 1.185]], [-0.02, 0, 0]);
    }
    for (const s of [-1, 1]) {
      // closed up to the board beside the smokebox
      t.sideBox("shield", s, 1.485, 1.505, 2.045, RB - 0.042, 0.5, 1.185);
      m.slab("shield", ([[1.4, 2.03], [1.27, 2.0], [0.62, 1.42], [0.58, FP - 0.01], [1.4, FP - 0.01]] as Pt[]).map(([x, y]) => at3(t, s, x, y, 0.5)), [0, 0, -s * 0.022]);
      line(t, "fitting", s, [[1.27, 2.0], [0.62, 1.42], [0.58, FP + 0.01]], 0.502, 0.014, { shift: 0.008 });
      // the works plate
      const oval = (k: number): Pt[] => ngon(12, 1, 0, 0, 0).map(([u, v]): Pt => [1.05 + u * 0.115 * k, 1.57 + v * 0.085 * k]);
      sheet(t, "white", s, oval(1), 0.504);
      sheet(t, "door", s, oval(0.88), 0.506);
      for (const [y, w] of [[1.61, 0.05], [1.572, 0.035], [1.534, 0.065]] as const) line(t, "white", s, [[1.05 - w, y], [1.05 + w, y]], 0.508, 0.015);
      for (const z of [0.98, 0.3]) t.sideBox("fitting", s, 0.56, 0.575, FP - 0.01, FP + 0.2, z - 0.03, z + 0.03);
    }
    t.box("shield", 0.98, 1.3, FP - 0.01, 1.78, -0.24, 0.0);
  });
}

/** The big deflectors standing on the front platform, well ahead of the smokebox door. */
function deflectors(t: Steam, look: Look): void {
  const m = t.m;
  const { z, x0, x1, top } = PLATE;
  const arc = (cx: number, cy: number, r: number, a0: number, a1: number, k: number): Pt[] => Array.from({ length: k + 1 }, (_, i) => { const a = ((a0 + ((a1 - a0) * i) / k) * Math.PI) / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
  const upper: Pt[] = [[x0, RB], [x1, RB], ...arc(x1 - 0.1, top - 0.1, 0.1, 0, 90, 2), ...arc(x0 + 0.34, top - 0.34, 0.34, 90, 180, 6)];
  const lower: Pt[] = [[x0, RB], [x0, 1.78], [x0 + 0.03, 1.62], [x0 + 0.13, 1.45], [x0 + 0.16, FP - 0.01], [1.5, FP - 0.01], [1.5, RB]];
  m.scope("smoke deflectors", () => {
    for (const s of [-1, 1]) {
      panel(t, "shield", s, upper, z, 0.014);
      panel(t, "shield", s, lower, z, 0.014);
      // the rounded edge's bright rim
      line(t, "fitting", s, upper.slice(2), z + 0.002, 0.018, { shift: 0.0095 });
      // stays to the smokebox
      m.rod("fitting", at3(t, s, 1.7, 3.25, z - 0.01), at3(t, s, 1.7, 3.25, 0.76), 0.014, 4);
      for (const y of [2.95, 2.33]) t.sideBox("fitting", s, 0.72, 0.76, y - 0.02, y + 0.02, 0.86, z - 0.014);
      // the handrail along the top and down the front edge, the grab below
      const h = z + 0.07;
      pipe(m, "fitting", [at3(t, s, 2.72, 3.27, h), at3(t, s, 1.12, 3.27, h), at3(t, s, 0.95, 3.2, h), at3(t, s, 0.86, 3.04, h), at3(t, s, 0.85, 2.42, h)], 0.017, 4);
      for (const [x, y] of [[2.7, 3.27], [1.95, 3.27], [1.15, 3.27], [0.85, 2.44]] as const) m.rod("fitting", at3(t, s, x, y, z - 0.005), at3(t, s, x, y, h + 0.02), 0.02, 4);
      m.rod("fitting", at3(t, s, 0.8, 1.98, h - 0.01), at3(t, s, 0.8, 1.62, h - 0.01), 0.014, 5);
      for (const y of [1.965, 1.635]) m.rod("fitting", at3(t, s, 0.8, y, z - 0.005), at3(t, s, 0.8, y, h - 0.01), 0.013, 4);
      // the steam pipe's rounded cover at the foot
      const cover: Pt[] = [[2.72, RB + 0.004], [2.4, RB + 0.004], [2.43, 2.56], [2.5, 2.62], [2.6, 2.62], [2.69, 2.56]];
      m.slab("casing", cover.map(([x, y]) => at3(t, s, x, y, z + 0.06 - (y - RB) * 0.15)), [0, 0, -s * 0.05]);
      // the name plate, on 92220 the commemorative plate under it
      const [nx, ny] = [1.8, 2.93];
      t.sideBox("brass", s, nx - 0.64, nx + 0.64, ny - 0.08, ny + 0.08, z - 0.002, z + 0.016);
      sheet(t, "door", s, [[nx - 0.622, ny - 0.062], [nx + 0.622, ny - 0.062], [nx + 0.622, ny + 0.062], [nx - 0.622, ny + 0.062]], z + 0.02);
      sideText(t, "crestGold", s, look.name, nx, ny - 0.042, 0.084, 0.066, 0.031, z + 0.024, 0.02);
      if (look.lined) {
        t.sideBox("brass", s, nx - 0.23, nx + 0.23, 2.7, 2.81, z - 0.002, z + 0.012);
        sheet(t, "door", s, [[nx - 0.218, 2.712], [nx + 0.218, 2.712], [nx + 0.218, 2.798], [nx - 0.218, 2.798]], z + 0.015);
        for (const y of [2.735, 2.755, 2.775]) line(t, "brass", s, [[nx - 0.17, y], [nx + 0.17, y]], z + 0.018, 0.007);
      }
    }
  });
}

/** Beam, buffers and what hangs under the front platform. */
function front(t: Steam, look: Look): void {
  const m = t.m;
  m.scope("front draw gear", () => {
    beam(t, 1, BEAM, 0);
    hoses(t, 1, BEAM);
  });
  m.scope("beam steps", () => {
    // the hanging step plates either side, pierced by an oval, each with two treads
    for (const s of [-1, 1]) {
      const z = 1.15;
      for (const [y0, y1] of [[0.44, 0.52], [0.8, FP - 0.04]] as const) t.sideBox("black", s, 0.62, 0.86, y0, y1, z, z + 0.02);
      for (const [a, b] of [[0.62, 0.67], [0.81, 0.86]] as const) t.sideBox("black", s, a, b, 0.519, 0.801, z, z + 0.02);
      for (const y of [0.45, 0.85]) t.sideBox("fitting", s, 0.6, 0.88, y - 0.025, y, z - 0.06, z + 0.2);
      m.rod("black", at3(t, s, 0.74, 0.78, z), at3(t, s, 0.74, FP - 0.06, 0.6), 0.018, 5);
    }
  });
  m.scope("front frames", () => {
    for (const s of [-1, 1]) t.sideBox("frame", s, BEAM + 0.05, 1.62, 0.98, FP - 0.045, 0.522, 0.598);
    t.box("frame", 0.72, 0.9, 0.98, 1.24, -0.52, 0.52);
    // guard irons ahead of the pony truck
    for (const s of [-1, 1]) for (const [a, b] of [[[0.72, 1.0], [0.74, 0.45]], [[0.74, 0.47], [0.84, 0.1]]] as const) {
      const q: Ring = [[t.X(a[0] - 0.035), a[1]], [t.X(a[0] + 0.035), a[1]], [t.X(b[0] + 0.035), b[1]], [t.X(b[0] - 0.035), b[1]]];
      m.sweep("black", "z", q, s * 0.74 - 0.03, q, s * 0.74 + 0.03);
    }
  });
  m.scope("lamps", () => { for (const z of look.lamps) lamp(t, 1, BEAM + 0.09, FP - 0.004, z); });
}

/** The BR standard cab: angled front sheets with their big lights, two sliding panes a side, open to the tender. */
function cab(t: Steam, look: Look): void {
  const m = t.m;
  const T = 0.028;
  const { x0, side, x1, foot, floor } = CAB;
  const eave = ROOF[0]![1];
  m.scope("cab", () => {
    m.scope("sheets", () => {
      for (const s of [-1, 1]) {
        panel(t, "paint", s, [[side, foot], [x1, foot], [x1, eave + 0.01], [side, eave + 0.01]], HALF, T);
        // the foot swept up to the board ahead of the side
        panel(t, "paint", s, [[side, foot], [side, RB], [11.231, RB], [11.231, 2.11], [11.27, 1.8]], HALF, T);
        // the angled front sheet, its head following the roof
        const P = (z: number, y: number) => at3(t, s, frontX(z), y, z);
        const roofAt = (z: number) => interp([...ROOF].reverse(), z);
        const nx = (HALF - INNER) / Math.hypot(side - x0, HALF - INNER);
        const nz = (side - x0) / Math.hypot(side - x0, HALF - INNER);
        m.slab("paint", [P(INNER, 2.1), P(HALF, 2.1), P(HALF, eave), P(1.02, 3.56), P(INNER, roofAt(INNER))], [-nx * T, 0, -s * nz * T]);
        // its light: tall, the head sloping with the roof, in a bright rim
        const light = (g: number, off: number): Vec3[] => ([[0.985 - g, 2.8 - g], [1.235 + g, 2.8 - g], [1.235 + g, 3.27 + g], [1.17 + g / 2, 3.36 + g], [1.0 - g, 3.43 + g]] as Pt[]).map(([z, y]) => { const q = P(z, y); return [q[0] + nx * off, q[1], q[2] + s * nz * off]; });
        m.slab("fitting", light(0.025, 0.01), [-nx * 0.02, 0, -s * nz * 0.02]);
        m.slab("glass", light(0, 0.015), [-nx * 0.02, 0, -s * nz * 0.02]);
        m.slab("glass", light(0, -T - 0.008), [nx * 0.004, 0, s * nz * 0.004]);
        // the grab rails at the doorway
        m.rod("fitting", at3(t, s, x1 + 0.06, 1.72, HALF - 0.04), at3(t, s, x1 + 0.06, 2.9, HALF - 0.04), 0.017, 6);
        for (const y of [1.74, 2.88]) m.rod("fitting", at3(t, s, x1 - 0.02, y, HALF - 0.04), at3(t, s, x1 + 0.065, y, HALF - 0.04), 0.014, 5);
      }
      t.section("paint", x0 + 0.004, x0 + T, mirrored([[INNER, 1.72], [INNER, 3.6], ...ROOF.slice(2).map(([z, y]): Pt => [z, y - 0.01])]));
      t.box("black", 11.24, END - 0.063, foot + 0.01, floor, -(HALF - T - 0.004), HALF - T - 0.004);
    });
    m.scope("backhead", () => {
      const f = x0 + T;
      t.section("black", f, 11.42, mirrored([[1.0, 1.73], [1.02, 2.9], [0.95, 3.3], [0.66, 3.52], [0, 3.6]]));
      const x = 11.42;
      t.box("fitting", x - 0.01, x + 0.04, 1.95, 2.28, -0.26, 0.26);
      t.box("steel", x + 0.05, x + 0.08, 2.78, 2.83, -0.5, 0.2);
      for (const z of [0.4, 0.12, -0.3]) t.box("brass", x - 0.01, x + 0.05, 2.92, 3.14, z - 0.03, z + 0.03);
      for (const z of [-0.7, 0.7]) t.box("copper", x - 0.01, x + 0.03, 1.8, 3.1, z - 0.02, z + 0.02);
      for (const s of [-1, 1]) t.sideBox("inside", s, 11.75, 12.45, floor - 0.006, 2.3, 0.88, HALF - T - 0.013);
    });
    m.scope("roof", () => {
      const skin = 0.03;
      for (const s of [-1, 1]) for (let i = 0; i + 1 < ROOF.length; i++) {
        const [a, b] = [ROOF[i]!, ROOF[i + 1]!];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const n: Pt = [(b[1] - a[1]) / l, (a[0] - b[0]) / l];
        // the slope over the eave starts above the angled sheets and ends short of the doorway
        const fx = (z: number) => frontX(z) - 0.05;
        const [ra, rb] = i === 0 ? [x1 + 0.03, x1 + 0.1] : [12.9, 12.9];
        const kink: Vec3[] = a[0] > INNER && b[0] < INNER ? [at3(t, s, fx(INNER), a[1] + ((a[0] - INNER) / (a[0] - b[0])) * (b[1] - a[1]), INNER)] : [];
        m.slab(i === 0 ? "sheen" : "roof", [at3(t, s, fx(a[0]), a[1], a[0]), at3(t, s, ra, a[1], a[0]), at3(t, s, rb, b[1], b[0]), at3(t, s, fx(b[0]), b[1], b[0]), ...kink], [0, -n[1] * skin, -s * n[0] * skin]);
      }
      // the rain strip over the slope, the sliding ventilator
      for (const s of [-1, 1]) m.slab("fitting", [at3(t, s, 10.86, 3.585, 1.04), at3(t, s, 12.89, 3.585, 1.04), at3(t, s, 12.89, 3.62, 1.01), at3(t, s, 10.86, 3.62, 1.01)], [0, -0.03, -s * 0.03]);
      t.box("fitting", 11.5, 12.25, 3.86, 3.905, -0.32, 0.32);
    });
    m.scope("windows", () => {
      for (const s of [-1, 1]) {
        for (const [a, b] of PANES) {
          panel(t, "fitting", s, rounded(a - 0.03, b + 0.03, SILL - 0.03, HEAD + 0.03, 0.05, 1), HALF + 0.007);
          panel(t, "glass", s, [[a, SILL], [b, SILL], [b, HEAD], [a, HEAD]], HALF + 0.011);
          m.slab("glass", ([[a, SILL], [b, SILL], [b, HEAD], [a, HEAD]] as Pt[]).map(([x, y]) => at3(t, s, x, y, HALF - T - 0.006)), [0, 0, s * 0.012]);
        }
        t.sideBox("fitting", s, PANES[0][0] - 0.05, PANES[1][1] + 0.05, SILL - 0.05, SILL - 0.03, HALF - 0.002, HALF + 0.03);
      }
    });
    m.scope("lining and number", () => {
      for (const s of [-1, 1]) {
        const z = HALF + 0.003;
        if (look.lined) lining(t, s, rounded(11.4, 12.64, 1.74, 2.46, 0.08), z);
        sideText(t, "figure", s, look.number, 11.98, 2.03, 0.21, 0.135, 0.056, z + 0.004, 0.036);
        // the power class over it, the route restriction's blue spot under it
        sideText(t, "figure", s, "9F", 11.98, 2.33, 0.05, 0.034, 0.014, z + 0.004, 0.01);
        sheet(t, "spot", s, ngon(8, 0.035, 0, 11.98, 1.92) as Pt[], z + 0.004);
      }
    });
  });
  m.scope("under the cab", () => {
    // the pipes from the manifold down to the injectors, the most tangled spot of the engine
    for (const s of [-1, 1]) {
      const P = (x: number, y: number, z: number) => at3(t, s, x, y, z);
      const n = s > 0 ? 4 : 2;
      for (let k = 0; k < n; k++) {
        const d = k * 0.09;
        pipe(m, look.pipes, [P(10.98 + d * 0.6, 2.1, 1.16), P(11.08 + d, 1.8, 1.22), P(11.3 + d, 1.05 - k * 0.03, 1.2), P(11.42 + d, 0.82 - k * 0.07, 1.16), P(11.95, 0.78 - k * 0.09, 1.1)], 0.03, 4);
      }
      m.rod("fitting", P(11.6, 0.62, 1.05), P(12.25, 0.62, 1.05), 0.095, 8);
      pipe(m, look.pipes, [P(12.0, 0.66, 1.1), P(12.18, 0.95, 1.12), P(12.1, 1.7, 1.08)], 0.034, 4);
      pipe(m, "black", [P(12.2, 0.6, 1.02), P(12.55, 0.52, 1.0), P(END - 0.12, 0.85, 0.9)], 0.05, 5);
      // the steps up to the footplate
      t.sideBox("black", s, 12.5, 12.8, 0.42, foot + 0.02, 1.12, 1.145);
      for (const y of [0.45, 0.85, 1.25]) t.sideBox("fitting", s, 12.48, 12.82, y - 0.028, y, 1.08, 1.3);
    }
    t.box("frame", 10.95, END - 0.05, 0.72, 1.66, -0.7, 0.7);
  });
  m.scope("ashpan", () => {
    // the wide grate's ashpan spread over the last two axles
    for (const s of [-1, 1]) {
      const o: Pt[] = [[9.32, 2.1], [9.62, 1.62], [9.85, 1.6], [10.65, 1.78], [11.05, 1.78], [11.22, 2.1]];
      m.slab("casing", o.map(([x, y]) => at3(t, s, x, y, 1.08 - (2.1 - y) * 0.12)), [0, 0, -s * 0.03]);
    }
    t.box("frame", 9.75, 11.1, 1.0, 1.95, -0.5, 0.5);
    t.box("frame", 9.4, 11.2, 1.9, 2.12, -0.98, 0.98);
  });
  m.scope("drawbar", () => t.box("frame", END - 0.06, END, 0.85, 1.05, -0.15, 0.15));
}

/** The outside cylinders ahead of the first coupled wheels, sloping a little down to the rear. */
const CYL = [1.85, 3.32] as const;
const CASING = [1.9, 2.92] as const;
const TRUNNION = { x: 5.65, y: 1.45 };
const VALVE = { x: 3.74, y: 1.73 };

/** The slab-sided cylinders with their chests, the slide bars, the link's girder and the brake gear, on the engine's own turning unit. */
function dressing(look: Look) {
  return (m: MeshBuilder, s: number, c: { x0: number; x1: number; y: number; z: number; r: number }): void => {
    const X = (x: number) => c.x1 + CYL[0] - x;
    const B = (x: number, y: number, z = 1.24): Vec3 => [X(x), y, s * z];
    const plate = (mt: string, o: Pt[], z = 1.24, d = 0.03) => m.slab(mt, o.map(([x, y]) => B(x, y, z)), [0, 0, -s * d]);
    const [a, b] = CASING;
    const half: Pt[] = [[0.6, 1.02], [0.98, 0.99], [1.18, 1.03], [1.32, 1.17], [1.385, 1.36], [1.385, 1.82], [1.34, 1.94], [1.2, 2.02], [0.6, 2.02]];
    const drop = 0.1;
    const sec = (dy: number, g = 0): Ring => half.map(([z, y], i): [number, number] => [s * (z + (i > 0 && i < 8 ? g : 0)), y - dy + (i < 3 ? -g : i > 5 ? g : 0)]);
    m.sweep("casing", "x", sec(drop), X(b), sec(0), X(a));
    // the lagging's edge strips, on 92220 its fine red lines
    const strip = (mt: string, k: number, w: number, g: number) => {
      const [p, q] = [sec(drop * k, g), sec(drop * (k + w / (b - a)), g)];
      const [x, x2] = [a + k * (b - a), a + k * (b - a) + w];
      for (let i = 1; i < 7; i++) {
        const n: Vec3 = [0, i < 3 ? -0.5 : i > 4 ? 0.5 : 0, s];
        const V = (r: Ring, j: number, xx: number): Vec3 => [X(xx), r[j]![1], r[j]![0]];
        m.facets(mt, [V(p, i, x), V(p, i + 1, x), V(q, i + 1, x2), V(p, i, x), V(q, i + 1, x2), V(q, i, x2)], n);
      }
    };
    const edges = look.lined ? [["redLine", 0.03, 0.012], ["redLine", 0.075, 0.012], ["redLine", 0.9, 0.012], ["redLine", 0.945, 0.012]] as const : [["fitting", 0.02, 0.03], ["fitting", 0.94, 0.03]] as const;
    for (const [mt, k, w] of edges) strip(mt, k, w, 0.004);
    // the round cover on the slab side
    const cover = ngon(10, 0.12, 0, X((a + b) / 2), 1.55).map(([x, y]): Vec3 => [x, y, s * 1.389]);
    m.facets("fitting", cover.slice(2).flatMap((q, i) => [cover[0]!, cover[i + 1]!, q]), [0, 0, s]);
    const drum = (mt: string, x: number, x2: number, y: number, y2: number, r: number, r2 = r, n = 10, z = 1.04) => m.sweep(mt, "x", ngon(n, r, 0, s * z, y), X(x), ngon(n, r2, 0, s * z, y2), X(x2));
    // the cylinder's drum ahead of the lagging with its cover, the gland behind
    drum("smokebox", 1.74, 1.93, 1.32, 1.32, 0.3, 0.3, 16);
    drum("fitting", 1.7, 1.745, 1.32, 1.32, 0.17, 0.2, 10);
    drum("fitting", 2.9, 3.05, 1.12, 1.1, 0.2, 0.16, 10);
    drum("steel", 3.04, 3.34, 1.1, c.y, 0.08, 0.07, 8);
    // the piston valve's long chest through the top, front and rear
    drum("smokebox", 1.6, 1.93, 1.82, 1.82, 0.175);
    drum("fitting", 1.52, 1.605, 1.82, 1.82, 0.06, 0.07, 8);
    drum("smokebox", 2.88, 3.3, 1.75, VALVE.y, 0.16, 0.15);
    // the drain cocks and their pipes forward
    for (const k of [0, 1]) pipe(m, look.pipes === "copper" ? "copper" : "fitting", [B(2.8 - k * 0.7, 0.9, 1.1), B(2.75 - k * 0.7, 0.84 - k * 0.012, 1.12), B(1.8, 0.8 - k * 0.03, 1.12), B(1.62, 0.76 - k * 0.03, 1.14)], 0.014, 4);
    // the heavy upper slide bar over the crosshead
    plate("rod", [[3.01, 1.39], [4.6, 1.35], [4.6, 1.29], [3.01, 1.31]], 1.1, 0.13);
    plate("steel", [[3.0, 1.42], [3.14, 1.42], [3.14, 1.27], [3.0, 1.27]], 1.105, 0.14);
    // the link's girder: a cranked bracket out from the frames, the trunnion's round boss
    const T = TRUNNION;
    plate("frame", [[5.74, 1.74], [6.05, 1.76], [6.3, 1.66], [6.3, 1.38], [5.9, 1.34], [5.74, 1.38]], 1.2, 0.05);
    m.slab("frame", [B(6.125, 1.76, 1.19), B(6.125, 1.6, 1.19), B(6.125, 1.58, 0.6), B(6.125, 1.74, 0.6)], [-0.1, 0, 0]);
    plate("steel", [[5.52, 1.5], [5.86, 1.5], [5.86, 1.4], [5.52, 1.4]], 1.215, 0.045);
    m.sweep("steel", "z", ngon(10, 0.09, 0, X(T.x), T.y), s * 1.212, ngon(10, 0.08, 0, X(T.x), T.y), s * 1.245);
    // the reversing arm over the link and the lifting link down to the radius rod
    plate("steel", [[6.02, 1.98], [6.12, 1.9], [6.04, 1.8], [5.5, 1.92], [5.46, 1.97], [5.5, 2.01]], 1.235, 0.035);
    plate("steel", [[5.47, 1.99], [5.52, 1.99], [5.5, 1.62], [5.45, 1.62]], 1.2, 0.025);
    m.sweep("frame", "z", ngon(8, 0.055, 0, X(6.05), 1.89), s * 0.6, ngon(8, 0.055, 0, X(6.05), 1.89), s * 1.21);
    // the brake: a hanger with its block ahead of every driver, the pull rod low down
    for (const x of BR9F_COUPLED) {
      const h = x - 0.845;
      m.slab("black", [B(h - 0.03, 1.15, 0.77), B(h + 0.03, 1.1, 0.77), B(h + 0.09, 0.8, 0.77), B(h + 0.11, 0.55, 0.77), B(h - 0.03, 0.34, 0.77)], [0, 0, -s * 0.07]);
    }
    m.rod("black", B(BR9F_COUPLED[0]! - 0.845, 0.34, 0.62), B(BR9F_COUPLED[4]! - 0.845, 0.34, 0.62), 0.022, 6);
  };
}

const PONY_D = 0.914;
const DRIVER_D = 1.524;

function engine(look: Look): LocoSpec {
  return {
    title: "BR 9F",
    palette: { ...look.palette, spot: mat("#3f7fc4", 0.5) },
    heads: [0, END],
    beams: { front: false, rear: false },
    frame: { x0: 1.6, x1: END - 0.1, top: 1.66 },
    gear: {
      wheels: [{ x: BR9F_PONY, d: PONY_D, spokes: 10 }, ...BR9F_COUPLED.map((x) => ({ x, d: DRIVER_D, spokes: 16 }))],
      engines: [{ coupled: [1, 2, 3, 4, 5], main: 3, cylinder: { x0: CYL[0], x1: CYL[1], y: 1.06, r: 0.3 }, crank: 0.3556, phase: 2.2, valveGear: true, trunnion: TRUNNION, valve: VALVE }],
      leanWheels: true, noBuriedFaces: true, ownCylinders: true,
      cylinderZ: 1.04, reference: 3, wheelMaterial: "wheel", cylinderMat: "smokebox", cylinderCoverMat: "smokebox",
      cylinderDressing: dressing(look),
    },
    extras: (t) => {
      smokebox(t, look);
      boiler(t, look);
      mountings(t, look);
      board(t, look);
      deflectors(t, look);
      front(t, look);
      cab(t, look);
    },
  };
}

// --- the BR1G tender ---------------------------------------------------------------------------------

const T_END = TOTAL - END;
export const BR9F_TENDER_AXLES = [14.206, 16.34, 18.474].map((x) => x - END);
const TENDER_D = 1.003;
const T_BEAM = T_END - BEAM;
/** The tank: front, where the rounded shoulders end, rear. */
const TANK = [0.38, 5.72, 6.32] as const;
const T_FOOT = 1.24;
/** Its right half: the foot curved under, the upright side, the rounded shoulder. */
const TANK_HALF: Pt[] = [[1.2, T_FOOT], [1.3, 1.275], [1.35, 1.38], [1.35, 2.82], [1.325, 2.92], [1.25, 2.99], [1.12, 3.02]];
/** The coal space's upright plates and the arched ones that close it. */
const COAL_PLATE = { z: 1.0, top: 3.46, x0: 0.42, x1: 4.6 };
const ARCH: Pt[] = [[1.0, 2.99], [1.0, 3.46], [0.78, 3.62], [0.42, 3.75], [0, 3.79]];
/** The front plate, high behind the cab. */
const FRONT_ARCH: Pt[] = [[1.3, 1.5], [1.3, 2.95], [1.22, 3.22], [1.06, 3.46], [0.73, 3.65], [0.4, 3.78], [0, 3.83]];
const COAL = { x0: 0.5, x1: 4.5, y: 3.3, half: 0.98, rise: 0.38 };

/** The British Railways crest of 1956: the crowned lion holding a wheel, in a ring between the lettered bars. */
function crest(t: Steam, s: number, x: number, z: number): void {
  // drawn facing forward: u forward from the ring's centre, v up
  const Y = 2.12;
  const at = (o: readonly Pt[]): Pt[] => o.map(([u, v]) => [x - u, Y + v]);
  const put = (mt: string, o: readonly Pt[], k: number) => sheet(t, mt, s, at(o), z + k * 0.002);
  const oval = (k: number): Pt[] => ngon(18, 1, 0, 0, 0).map(([u, v]): Pt => [u * 0.215 * k, v * 0.27 * k]);
  put("crestGold", [[-0.5, -0.062], [0.5, -0.062], [0.5, 0.062], [-0.5, 0.062]], 0);
  put("door", [[-0.488, -0.05], [0.488, -0.05], [0.488, 0.05], [-0.488, 0.05]], 1);
  // the words read left to right on both sides
  sideText(t, "crestGold", s, "BRITISH", x + s * 0.355, Y - 0.024, 0.048, 0.024, 0.011, z + 0.004, 0.0075);
  sideText(t, "crestGold", s, "RAILWAYS", x - s * 0.355, Y - 0.024, 0.048, 0.022, 0.009, z + 0.004, 0.0075);
  put("crestGold", oval(1), 3);
  put("door", oval(0.93), 4);
  // the crown, the lion rampant in red, the wheel in its paws
  put("crestGold", [[-0.1, -0.19], [0.1, -0.19], [0.135, -0.07], [-0.135, -0.07]], 5);
  put("crestRed", [[-0.1, -0.07], [0.07, -0.07], [0.06, 0.09], [-0.03, 0.16], [-0.09, 0.05]], 6);
  put("crestRed", [[-0.03, 0.1], [0.06, 0.09], [0.075, 0.17], [0.03, 0.215], [-0.045, 0.19]], 6.5);
  put("crestRed", [[0.05, 0.03], [0.12, 0.05], [0.12, 0.085], [0.045, 0.085]], 7);
  put("crestRed", [[-0.09, 0.0], [-0.155, 0.1], [-0.125, 0.115], [-0.07, 0.04]], 7);
  put("white", ngon(10, 0.045, 0, 0.115, 0.09) as Pt[], 8);
  put("door", ngon(8, 0.018, 0, 0.115, 0.09) as Pt[], 9);
}

function tenderBody(t: Steam, look: Look): void {
  const m = t.m;
  m.scope("tank", () => {
    t.section("paint", TANK[0], TANK[1], mirrored(TANK_HALF));
    // the rear end without the rounded shoulders: a step in, its upright corners pierced for the lifting gear
    t.section("paint", TANK[1] - 0.001, TANK[2], mirrored([[1.2, T_FOOT], [1.3, 1.275], [1.35, 1.38], [1.35, 2.8], [1.27, 2.9]]));
    for (const s of [-1, 1]) {
      t.sideBox("paint", s, TANK[1], TANK[2] - 0.012, 2.89, 3.08, 1.02, 1.262);
      t.sideBox("inside", s, TANK[1] + 0.1, TANK[2] - 0.1, 2.94, 3.03, 1.2, 1.267);
      // the riveted seams
      if (!look.lined) for (const x of [1.55, 2.75, 3.95, 5.15]) line(t, "seam", s, [[x, 1.42], [x, 2.8]], HALF + 0.002, 0.012);
      line(t, look.lined ? "sheen" : "seam", s, [[TANK[0] + 0.02, 1.98], [TANK[2] - 0.02, 1.98]], HALF + 0.0015, 0.01);
    }
  });
  m.scope("coal space", () => {
    const { z, top, x0, x1 } = COAL_PLATE;
    for (const s of [-1, 1]) {
      panel(t, "paint", s, [[x0, 2.99], [x1, 2.99], [x1, top], [x0, top]], z + 0.02, 0.025);
      m.rod("fitting", at3(t, s, x0, top, z + 0.01), at3(t, s, x1, top, z + 0.01), 0.018, 6);
    }
    t.section("paint", x1, x1 + 0.03, mirrored(ARCH.map(([a, b]): Pt => [a * 1.02, b])));
    t.section("paint", TANK[0] - 0.13, TANK[0] - 0.1, mirrored(FRONT_ARCH));
    for (const s of [-1, 1]) {
      // the front plate's lights, the closed-in corners and the handrail plate at the doorway
      const light: Pt[] = [[1.02, 2.98], [1.22, 2.96], [1.17, 3.18], [1.04, 3.36], [1.0, 3.36]];
      for (const [e, X] of [[1, TANK[0] - 0.137], [-1, TANK[0] - 0.093]] as const) m.slab("glass", light.map(([a, b]): Vec3 => [t.X(X), b, s * (a - 0.02)]), [-e * 0.02, 0, 0]);
      panel(t, "paint", s, [[TANK[0] - 0.099, 1.5], [TANK[0], 1.5], [TANK[0], 2.93], [TANK[0] - 0.099, 2.93]], 1.31, 0.03);
      panel(t, "black", s, [[0.1, 1.6], [0.27, 1.6], [0.27, 2.69], [0.1, 2.69]], HALF - 0.012, 0.024);
      m.rod("fitting", at3(t, s, 0.12, 1.62, HALF + 0.03), at3(t, s, 0.12, 2.66, HALF + 0.03), 0.017, 6);
      for (const y of [1.64, 2.64]) m.rod("fitting", at3(t, s, 0.12, y, HALF - 0.03), at3(t, s, 0.12, y, HALF + 0.035), 0.014, 5);
    }
    t.box("inside", TANK[0] - 0.155, TANK[0] - 0.128, 1.7, 2.7, -0.48, 0.48);
    t.box("black", 0.02, TANK[0], 1.45, 1.55, -1.28, 1.28);
  });
  m.scope("coal lumps", () => {
    for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) {
      const x = 0.8 + i * 0.47 + (j % 2) * 0.14;
      const z = (j - 2) * 0.36 + (((i * 7 + j * 3) % 5) - 2) * 0.03;
      const a = Math.abs(z) / COAL.half;
      const h = COAL.y + (a <= 0.3 ? COAL.rise : a <= 0.75 ? COAL.rise * (1 - ((a - 0.3) / 0.45) * 0.4) : COAL.rise * 0.6 * (1 - (a - 0.75) / 0.25));
      const r = 0.1 + ((i * 3 + j * 5) % 4) * 0.022;
      m.spire("coalLump", ngon(5, r, (i + j) * 0.7, t.X(x), z), h - 0.05, h + r * 0.3);
    }
  });
  m.scope("tank top", () => {
    // behind the coal: the pick-up dome, the two fillers, the handrails, the lifting eyes
    turned(t, "paint", 5.0, 0.35, [[0.32, 3.0], [0.32, 3.22], [0.26, 3.3], [0.1, 3.33]], 14, 0.1);
    for (const s of [-1, 1]) {
      turned(t, "black", 5.85, s * 0.5, [[0.24, 2.88], [0.24, 3.12], [0.25, 3.13], [0.12, 3.18]], 14);
      m.rod("fitting", at3(t, s, 4.62, 3.18, 1.08), at3(t, s, 6.2, 3.18, 1.08), 0.016, 5);
      for (const x of [4.7, 6.18]) m.rod("fitting", at3(t, s, x, 2.98, 1.08), at3(t, s, x, 3.19, 1.08), 0.014, 5);
      t.sideBox("fitting", s, TANK[2] - 0.006, TANK[2] + 0.016, 2.75, 3.16, 0.72, 0.86);
    }
    t.box("paint", TANK[1], TANK[2] - 0.01, 2.89, 2.99, -1.03, 1.03);
  });
  m.scope("lining and crest", () => {
    for (const s of [-1, 1]) {
      if (look.lined) lining(t, s, rounded(0.52, 6.2, 1.46, 2.78, 0.08), HALF + 0.0025);
      crest(t, s, 3.1, HALF + 0.007);
    }
  });
}

/** The BR standard tender underframe: plate frames pierced between the axles, roller bearing boxes hung under wedge-shaped spring brackets. */
function tenderFrame(t: Steam): void {
  const m = t.m;
  m.scope("outside frames", () => {
    t.box("frame", 0.3, T_BEAM - 0.05, 0.6, T_FOOT - 0.01, -0.62, 0.62);
    t.box("frame", 0.1, T_BEAM - 0.02, 1.16, T_FOOT + 0.024, -1.12, 1.12);
    for (const s of [-1, 1]) {
      const z = 1.06;
      const plate = (o: Pt[]) => panel(t, "frame", s, o, z, 0.03);
      const [y0, y1] = [0.42, 1.17];
      const mids = [0, 1].map((i) => (BR9F_TENDER_AXLES[i]! + BR9F_TENDER_AXLES[i + 1]!) / 2);
      const [w, lo, hi] = [0.4, 0.55, 0.95];
      const edges = [0.12, mids[0]! - w, mids[0]! + w, mids[1]! - w, mids[1]! + w, 6.2];
      for (let i = 0; i < 6; i += 2) plate([[edges[i]!, y0], [edges[i + 1]!, y0], [edges[i + 1]!, y1], [edges[i]!, y1]]);
      for (const c of mids) {
        plate([[c - w, y0], [c + w, y0], [c + w, lo], [c - w, lo]]);
        plate([[c - w, hi], [c + w, hi], [c + w, y1], [c - w, y1]]);
        for (const e of [-1, 1]) {
          plate([[c + e * w, hi], [c + e * (w - 0.22), hi], [c + e * (w - 0.06), 0.86], [c + e * w, 0.75]]);
          plate([[c + e * w, lo], [c + e * (w - 0.18), lo], [c + e * (w - 0.05), 0.62], [c + e * w, 0.72]]);
        }
      }
      plate([[6.2, 0.95], [T_BEAM - 0.02, 0.95], [T_BEAM - 0.02, y1], [6.2, y1]]);
      for (const x of BR9F_TENDER_AXLES) {
        // the spring's two wedges with the rib between, the hangers at its ends
        for (const e of [-1, 1]) {
          m.slab("fitting", [at3(t, s, x + e * 0.02, 1.0, 1.21), at3(t, s, x + e * 0.46, 1.0, 1.21), at3(t, s, x + e * 0.1, 0.76, 1.21), at3(t, s, x + e * 0.02, 0.76, 1.21)], [0, 0, -s * 0.14]);
          t.sideBox("black", s, x + e * 0.44 - 0.03, x + e * 0.44 + 0.03, 0.94, 1.15, z - 0.01, 1.19);
        }
        t.sideBox("fitting", s, x - 0.026, x + 0.026, 0.72, 1.02, z - 0.01, 1.225);
        // the box in its guides, the bearing's yellow cap
        for (const e of [-1, 1]) {
          t.sideBox("black", s, x + e * 0.27 - 0.09, x + e * 0.27 + 0.09, 0.32, 0.76, z - 0.01, 1.13);
          for (const y of [0.42, 0.56, 0.68]) t.sideBox("fitting", s, x + e * 0.27 - 0.07, x + e * 0.27 + 0.07, y, y + 0.03, 1.12, 1.15);
        }
        t.sideBox("fitting", s, x - 0.17, x + 0.17, 0.34, 0.73, z - 0.01, 1.2);
        t.cylZ("black", x, 0.5, s > 0 ? 1.19 : -1.25, s > 0 ? 1.25 : -1.19, 0.15, 12);
        t.cylZ("bearing", x, 0.5, s > 0 ? 1.245 : -1.262, s > 0 ? 1.262 : -1.245, 0.105, 12);
      }
      // the water gear's box before the middle axle, the footsteps at the two ends
      if (s > 0) t.sideBox("black", s, 1.98, 2.44, 0.6, T_FOOT + 0.01, 1.05, 1.31);
      for (const [a, b] of [[0.04, 0.32], [6.24, 6.5]] as const) {
        t.sideBox("black", s, a, b, 0.4, T_FOOT + 0.02, 1.14, 1.165);
        for (const y of [0.43, 0.85]) t.sideBox("fitting", s, a - 0.02, b + 0.02, y - 0.028, y, 1.1, 1.32);
      }
    }
    t.box("frame", 0.02, 0.31, 0.9, 1.44, -1.0, 1.0);
    t.box("frame", 0, 0.06, 0.86, 1.04, -0.14, 0.14);
  });
}

function tenderRear(t: Steam): void {
  const m = t.m;
  m.scope("rear", () => {
    beam(t, -1, T_BEAM, T_END);
    hoses(t, -1, T_BEAM);
    t.box("black", TANK[2] - 0.03, T_BEAM - 0.012, T_FOOT - 0.006, FP - 0.01, -1.2, 1.2);
    const x = TANK[2];
    // the ladder on the left with its two hooped tops over the tank
    const [z0, z1] = [-0.72, -0.36];
    for (const z of [z0, z1]) pipe(m, "black", [[t.X(x + 0.09), 1.34, z], [t.X(x + 0.09), 3.3, z], [t.X(x + 0.04), 3.41, z], [t.X(x - 0.07), 3.43, z], [t.X(x - 0.17), 3.36, z], [t.X(x - 0.2), 3.0, z]], 0.02, 5);
    for (let k = 0; k < 6; k++) m.rod("black", [t.X(x + 0.09), 1.5 + k * 0.29, z0], [t.X(x + 0.09), 1.5 + k * 0.29, z1], 0.013, 5);
    for (const y of [1.4, 2.7]) for (const z of [z0, z1]) m.rod("black", [t.X(x - 0.01), y, z], [t.X(x + 0.09), y, z], 0.014, 5);
    // the grab rails at the corners, the lamp irons, the bracket, the plates
    for (const s of [-1, 1]) {
      m.rod("fitting", at3(t, s, x + 0.06, 1.62, 1.22), at3(t, s, x + 0.06, 2.6, 1.22), 0.017, 6);
      for (const y of [1.64, 2.58]) m.rod("fitting", at3(t, s, x - 0.01, y, 1.22), at3(t, s, x + 0.065, y, 1.22), 0.015, 5);
    }
    for (const [y, z] of [[2.45, 0], [1.5, 0.7]] as const) t.box("fitting", x + 0.03, x + 0.045, y, y + 0.17, z - 0.03, z + 0.03);
    t.box("fitting", x - 0.01, x + 0.09, 2.3, 2.325, -0.22, 0.18);
    m.sweep("white", "x", ngon(12, 0.1, 0, 0.1, 1.98), t.X(x + 0.008), ngon(12, 0.1, 0, 0.1, 1.98), t.X(x - 0.02));
    m.sweep("door", "x", ngon(12, 0.088, 0, 0.1, 1.98), t.X(x + 0.011), ngon(12, 0.088, 0, 0.1, 1.98), t.X(x - 0.01));
    endText(t, "white", -1, "5000", x + 0.014, 0.1, 1.965, 0.04, 0.024, 0.01, 0.008);
    lamp(t, -1, x + 0.2, FP - 0.014, 0.1);
    for (const s of [-1, 1]) {
      for (const [a, b] of [[[6.55, 0.95], [6.52, 0.45]], [[6.52, 0.47], [6.42, 0.1]]] as const) {
        const q: Ring = [[t.X(a[0] - 0.035), a[1]], [t.X(a[0] + 0.035), a[1]], [t.X(b[0] + 0.035), b[1]], [t.X(b[0] - 0.035), b[1]]];
        m.sweep("black", "z", q, s * 0.74 - 0.03, q, s * 0.74 + 0.03);
      }
    }
  });
}

function tender(look: Look): LocoSpec {
  return {
    title: "BR 9F tender",
    palette: look.palette,
    heads: [0, T_END],
    beams: { front: false, rear: false },
    coal: COAL,
    gear: { wheels: BR9F_TENDER_AXLES.map((x) => ({ x, d: TENDER_D, spokes: 0 })), engines: [], cylinderZ: 1.1, reference: 0, wheelMaterial: "wheel" },
    extras: (t) => {
      tenderBody(t, look);
      tenderFrame(t);
      tenderRear(t);
    },
  };
}

/** The 9F's engine or tender spec, by the `unit` and `livery` parameters' values. */
export function br9fSpec(unit: string, livery: string): LocoSpec {
  const look = lookOf(livery);
  return unit === "tender" ? tender(look) : engine(look);
}

/** The spec its distant model is drawn from: the same outline in the kit's own shapes. */
export function br9fLodSpec(unit: string, livery: string): LocoSpec {
  const s = br9fSpec(unit, livery);
  if (unit === "tender") {
    return {
      ...s,
      beams: { front: false, y0: 0.86, y1: FP, length: [0.3, BEAM], half: 1.24 },
      frame: { x0: 0.1, x1: T_BEAM - 0.1, top: T_FOOT - 0.01 },
      prisms: [
        { name: "tank", x0: TANK[0], x1: TANK[2], half: [[HALF, T_FOOT], [HALF, 2.82], [1.12, 3.02]] },
        { name: "coal plates", x0: COAL_PLATE.x0, x1: COAL_PLATE.x1, half: [[1.0, 3.0], [1.0, 3.46]] },
      ],
      coal: { ...COAL, y: 3.46, half: 0.95, rise: 0.25 },
    };
  }
  return {
    ...s,
    palette: { ...s.palette, black: s.palette.shield! },
    beams: { rear: false, y0: 0.86, y1: FP, length: [BEAM, 0.3], half: 1.24 },
    boiler: { x0: SMOKEBOX.x0, x1: 8.5, y: 2.84, r: 0.9, smokebox: SMOKEBOX.x1 - SMOKEBOX.x0 },
    chimney: { x: CHIMNEY.x, top: CHIMNEY.top, r: 0.3, mat: lookOf(livery).chimney },
    domes: [{ x: DOME.x, top: DOME.top, r: 0.3 }],
    deflectors: { outlines: [[[PLATE.x0, FP], [PLATE.x1, RB], [PLATE.x1, PLATE.top], [PLATE.x0 + 0.2, PLATE.top], [PLATE.x0, PLATE.top - 0.25]]], z: PLATE.z, lodMat: "smokebox" },
    runningBoard: { profile: [[BEAM, FP], [1.1, FP], [1.46, RB], [CAB.x0, RB]], half: HALF, valance: 0.18, mat: "platform", valanceMat: "paint" },
    frame: { x0: 0.6, x1: END - 0.1, top: 1.66 },
    prisms: [{ name: "firebox", x0: 8.6, x1: CAB.x0, half: [[1.08, 1.95], [1.03, 3.3], [0.6, 3.82]] }],
    cab: { x0: 10.95, x1: CAB.x1, half: [[HALF, CAB.foot], [HALF, 3.32], [0.85, 3.8]], roofY: 3.32, windows: [{ x0: PANES[0][0], x1: PANES[1][1], y0: SILL, y1: HEAD }] },
    gear: { ...s.gear, engines: [] },
  };
}
