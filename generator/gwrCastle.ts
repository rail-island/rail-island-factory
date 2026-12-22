// The GWR Castle (4073 class, 2'C h4, Collett 1923) as the preserved 4079
// Pendennis Castle runs today, with its 4000 gallon tender lettered GREAT
// WESTERN, drawn on the steam kit's running gear (steamLoco.ts, steamGear.ts)
// with a body of its own. Matched to photographs of 4079 (assets/gwr-castle)
// through a camera fitted to the nearly side-on one, and to the published
// figures (19.86 m over the buffers of engine and tender, bogie wheels 3 ft 2 in,
// drivers 6 ft 8 1/2 in, tender wheels 4 ft 1 1/2 in, engine wheelbase 7 ft 0 in +
// 5 ft 6 in + 7 ft 0 in + 7 ft 9 in, tender 7 ft 6 in + 7 ft 6 in):
// the black smokebox with its ringed door and the handrail arched over it, the
// chimney with its copper cap, the taper boiler that grows from 0.81 to 0.95 m
// in radius and rises to the square-shouldered Belpaire firebox, the brass
// safety valve bonnet on the barrel between the top feed casings (there is no
// dome), the outside steam pipes bent down to the running board, three
// brass-beaded splashers with the curved nameplate over the middle one, the
// board that sweeps down in a concave curve to the front platform and the inside
// cylinders' casing, the black boxed outside cylinders with rods and crosshead
// only (the Walschaerts gear is inside the frames), the side-window cab with its
// brass number plate, open at the rear. See docs/models/world-steam.md.
//
// Every length is in metres along the locomotive from its front buffer heads
// (the tender: from its own front end), y up from the rail top.

import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { LocoSpec } from "./steamLoco.ts";
import { mirrored, type Pt, type Steam } from "./steamParts.ts";
import type { WorldSteam } from "./steamWorld.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { side } from "./vehicleParts.ts";

const mat = (hex: string, r: number): MaterialSpec => ({ color: hex, roughness: r });

/** Brunswick green as 4079 carries it, the black works, the red beams. */
const GREEN = "#38512a";
const BLACK = "#1d1f22";
const RED = "#b8251d";

const PALETTE: Record<string, MaterialSpec> = {
  paint: mat(GREEN, 0.4),
  wheel: mat("#24262a", 0.55),
  frame: mat("#1a1b1d", 0.7),
  beam: mat(RED, 0.5),
  smokebox: mat("#1e2024", 0.55),
  black: mat(BLACK, 0.65),
  platform: mat("#2b2e32", 0.6),
  roof: mat("#3a3c40", 0.75),
  // the orange lining and the black band between its lines
  lining: mat("#d08a35", 0.5),
  bandBlack: mat("#15171a", 0.5),
  brass: { color: "#dcb552", metallic: 0.55, roughness: 0.25 },
  copper: { color: "#c8733a", metallic: 0.5, roughness: 0.3 },
  plate: mat("#17181a", 0.5),
  gold: mat("#eeb83a", 0.45),
  shadow: mat("#a5281c", 0.5),
  numberShadow: mat("#1b1213", 0.6),
  cream: mat("#efe9d8", 0.5),
  // the kit's axles and crossheads, and the polished steel of straps, handles and buffer heads
  steel: { color: "#44484d", metallic: 0.35, roughness: 0.45 },
  bright: { color: "#8d9298", metallic: 0.4, roughness: 0.35 },
  darkSteel: { color: "#4a4e54", metallic: 0.35, roughness: 0.45 },
  tyre: { color: "#474b50", metallic: 0.35, roughness: 0.45 },
  rod: { color: "#92989e", metallic: 0.4, roughness: 0.4 },
  lampRed: mat("#c5231c", 0.4),
  coal: mat("#1b1b1d", 0.9),
  coalLump: { color: "#38393d", metallic: 0.1, roughness: 0.6 },
  inside: mat("#20231f", 0.85),
};

const NUMBER = "4079";
const NAME = "PENDENNIS CASTLE";

/** The design's entry in WORLD_STEAM (worldSteamLocos.ts): its title and the measures the table lists. */
export const GWR_CASTLE_WORLD: { base: WorldSteam } = {
  base: { top: 3.98, coupler: "buffers", half: 1.37, title: "GWR Castle", lead: 2, coupled: 3, trail: 0, leadD: 0.965, coupledD: 2.045, trailD: 0, boilerR: 0.93, deflectors: "none", domes: 0, belpaire: true, noValveGear: true, palette: { paint: GREEN, wheel: BLACK, frame: BLACK, smokebox: BLACK }, tender: { length: 7.44, axles: 3, d: 1.257 }, number: `${NUMBER} ${NAME}` },
};

// --- the engine ---------------------------------------------------------------------------

const LEAD_D = 0.965;
const DRIVER_D = 2.045;
/** 7 ft 0 in, 5 ft 6 in, 7 ft 0 in, 7 ft 9 in behind one another. */
const LEAD = [1.48, 3.614];
const COUPLED = [5.29, 7.424, 9.786];
/** Where the engine ends and its tender begins; both together are 19.86 m. */
const END = 12.42;
const TOTAL = 19.86;

/** The running board's top, the front platform's, and the board's half width. */
const RB = 1.69;
const FP = 1.21;
const HALF = 1.32;
/** The beam's outer face behind the buffer heads. */
const BEAM = 0.48;
/** The board from the front platform up the concave curve to the straight. */
const BOARD: Pt[] = [[BEAM + 0.02, FP], [1.18, FP], [1.35, 1.235], [1.47, 1.31], [1.56, 1.43], [1.61, 1.56], [1.64, RB], [10.49, RB]];
/** The valance's lower edge: up from the beam's foot, along the platform, up to the straight, down to the cab. */
const VALANCE: Pt[] = [[BEAM + 0.02, 0.8], [0.62, 0.86], [0.78, 0.99], [0.95, 1.07], [1.28, 1.09], [1.45, 1.17], [1.58, 1.33], [1.67, 1.49], [1.77, 1.545], [9.95, 1.545], [10.18, 1.51], [10.34, 1.42], [10.4, 1.29], [10.468, 1.285]];

/** The boiler: its centre height and radius along x -- the smokebox, then the taper up to the firebox. */
const SMOKEBOX = [1.42, 3.38] as const;
const BOILER: Array<{ x: number; y: number; r: number }> = [
  { x: SMOKEBOX[1], y: 2.65, r: 0.815 },
  { x: 5.0, y: 2.7, r: 0.855 },
  { x: 6.6, y: 2.78, r: 0.91 },
  { x: 7.98, y: 2.83, r: 0.945 },
];
const FIREBOX = [8.26, 10.49] as const;
/** The Belpaire firebox's right half: between the wheels below, square-shouldered on top. */
const FIREBOX_HALF: Pt[] = [[0.55, 1.6], [0.57, 2.05], [0.92, 2.52], [0.95, 2.83], [0.925, 3.5], [0.885, 3.7], [0.72, 3.8], [0, 3.835]];
const FIREBOX_Y = 2.83;
/** Facets round the boiler: one corner at each 11.25 degrees, so the shoulders' 45 degrees are met. */
const N = 32;

const CAB = [10.47, 12.09] as const;
const CAB_W = 1.31;
const EAVE = 3.41;
/** The cab roof's right half, outer face, eave to crown. */
const ROOF: Pt[] = [[1.37, EAVE], [1.31, 3.52], [1.09, 3.7], [0.74, 3.85], [0.38, 3.925], [0, 3.95]];
/** The waist where the side sheet is cut away behind the window, and the window's panel's rear edge. */
const WAIST = 2.61;
const PANEL_END = 11.62;

/** The boiler's centre height and radius at x. */
function boilerAt(x: number): { y: number; r: number } {
  if (x <= BOILER[0]!.x) return BOILER[0]!;
  for (let i = 1; i < BOILER.length; i++) {
    const [a, b] = [BOILER[i - 1]!, BOILER[i]!];
    if (x > b.x) continue;
    const k = (x - a.x) / (b.x - a.x);
    return { y: a.y + k * (b.y - a.y), r: a.r + k * (b.r - a.r) };
  }
  return BOILER[BOILER.length - 1]!;
}

const angleAt = (i: number): number => (i / N) * Math.PI * 2;
const round = (y: number, r: number): Ring => Array.from({ length: N }, (_, i) => [r * Math.cos(angleAt(i)), y + r * Math.sin(angleAt(i))]);

/** The firebox's section `grow` larger, sampled at the barrel's angles so the two loft into each other. */
function belpaire(grow = 0): Ring {
  const sec = mirrored(FIREBOX_HALF);
  return Array.from({ length: N }, (_, i) => {
    const [c, s] = [Math.cos(angleAt(i)), Math.sin(angleAt(i))];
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

const mix = (a: Ring, b: Ring, k: number): Ring => a.map(([z, y], i) => [z + k * (b[i]![0] - z), y + k * (b[i]![1] - y)]);

// --- shared drawing helpers ------------------------------------------------------------------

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

/** A thin line along a polyline (x, y) on side s, `w` wide: one quad a stretch, mitred. */
function line(t: Steam, mt: string, s: number, pts: readonly Pt[], z: number, w = 0.02, closed = false): void {
  const n = pts.length;
  const dir = (a: Pt, b: Pt): Pt => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const off = pts.map((p, i): Pt => {
    const a = closed || i > 0 ? dir(pts[(i + n - 1) % n]!, p) : dir(p, pts[i + 1]!);
    const b = closed || i < n - 1 ? dir(p, pts[(i + 1) % n]!) : a;
    const m: Pt = [-(a[1] + b[1]), a[0] + b[0]];
    const l = Math.hypot(m[0], m[1]);
    const k = w / 2 / Math.max(0.4, (m[0] * -a[1] + m[1] * a[0]) / l);
    return [(m[0] / l) * k, (m[1] / l) * k];
  });
  const P = (i: number, e: number): Vec3 => [t.X(pts[i]![0] + e * off[i]![0]), pts[i]![1] + e * off[i]![1], s * z];
  const out: Vec3[] = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const j = (i + 1) % n;
    out.push(P(i, -1), P(j, -1), P(j, 1), P(i, -1), P(j, 1), P(i, 1));
  }
  t.m.facets(mt, out, [0, 0, s]);
}

/** A rectangle in (x, y) with its corners cut by c. */
const cut = (x0: number, x1: number, y0: number, y1: number, c: number): Pt[] => [[x0 + c, y0], [x1 - c, y0], [x1, y0 + c], [x1, y1 - c], [x1 - c, y1], [x0 + c, y1], [x0, y1 - c], [x0, y0 + c]];

/** Where the tender's lettering has its serifs: the free stroke ends of each capital, in its unit cell. */
const SERIFS: Record<string, Pt[]> = {
  R: [[0.15, 0], [0.88, 0]], A: [[0.1, 0], [0.9, 0]], T: [[0.5, 0]], N: [[0.15, 0], [0.15, 1], [0.85, 1]], W: [[0.05, 1], [0.95, 1]],
};

/** Lettering on side s centred at source x, its foot at y; `shadow` a second colour dropped behind it. */
function sideText(t: Steam, mt: string, s: number, text: string, x: number, y: number, h: number, w: number, gap: number, z: number, stroke: number, shadow?: string, serifs = false): void {
  const width = strokeWidth(text, w, gap);
  const draw = (m: string, dx: number, dy: number, at: number) => {
    const u0 = t.X(x) + s * (-width / 2 + dx);
    t.m.facets(m, strokeText(text, u0, y + dy, h, w, gap, s < 0, stroke).map(([u, v]): Vec3 => [u, v, s * at]), [0, 0, s]);
    if (!serifs) return;
    // slab serifs: short feet across the strokes' free ends, 2 mm proud of them
    [...text].forEach((c, i) => {
      for (const [cu, cv] of SERIFS[c] ?? []) {
        const u = u0 + s * (i * (w + gap) + cu * w);
        const v = y + dy + cv * h - (cv - 0.5) * 0.014;
        const [a, b] = [0.034, 0.012];
        const p = ([[u - a, v - b], [u + a, v - b], [u + a, v + b], [u - a, v + b]] as const).map(([q, r]): Vec3 => [q, r, s * (at + 0.0015)]);
        t.m.facets(m, [p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!], [0, 0, s]);
      }
    });
  };
  if (shadow) draw(shadow, 0.016, -0.016, z);
  draw(mt, 0, 0, z + 0.004);
}

/** Lettering on an end face looking along e, centred at z, its foot at y. */
function endText(t: Steam, mt: string, e: number, text: string, x: number, zc: number, y: number, h: number, w: number, gap: number, stroke: number): void {
  const width = strokeWidth(text, w, gap);
  t.m.facets(mt, strokeText(text, zc + (e * width) / 2, y, h, w, gap, e > 0, stroke).map(([u, v]): Vec3 => [t.X(x), v, u]), [e, 0, 0]);
}

/** A round pipe through model points, its rings carried along the bends; `r` one radius or one a point. */
function pipe(m: MeshBuilder, mt: string, pts: readonly Vec3[], r: number | readonly number[], n = 8, caps = true): void {
  const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const unit = (a: Vec3): Vec3 => { const l = Math.hypot(a[0], a[1], a[2]); return [a[0] / l, a[1] / l, a[2] / l]; };
  const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const rad = (i: number) => (typeof r === "number" ? r : r[i]!);
  let u: Vec3 | null = null;
  const rings = pts.map((p, i) => {
    const a = i > 0 ? unit(sub(p, pts[i - 1]!)) : unit(sub(pts[1]!, p));
    const b = i < pts.length - 1 ? unit(sub(pts[i + 1]!, p)) : a;
    const d = unit([a[0] + b[0], a[1] + b[1], a[2] + b[2]]);
    const ref: Vec3 = u ?? (Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]);
    const k = dot(ref, d);
    const e = unit([ref[0] - k * d[0], ref[1] - k * d[1], ref[2] - k * d[2]]);
    u = e;
    const f = cross(d, e);
    return Array.from({ length: n }, (_, j): Vec3 => {
      const q = (j / n) * Math.PI * 2;
      const [c, s] = [Math.cos(q) * rad(i), Math.sin(q) * rad(i)];
      return [p[0] + c * e[0] + s * f[0], p[1] + c * e[1] + s * f[1], p[2] + c * e[2] + s * f[2]];
    });
  });
  for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < n; j++) {
    const k = (j + 1) % n;
    m.quad(mt, rings[i]![j]!, rings[i]![k]!, rings[i + 1]![k]!, rings[i + 1]![j]!);
  }
  if (!caps) return;
  const [a, b] = [rings[0]!, rings[rings.length - 1]!];
  for (let j = 1; j + 1 < n; j++) {
    m.tri(mt, a[0]!, a[j + 1]!, a[j]!);
    m.tri(mt, b[0]!, b[j]!, b[j + 1]!);
  }
}

/** A turned shape standing at source x, z: rings (radius, height) from the foot up, closed on top. */
function turned(t: Steam, mt: string, x: number, z: number, rows: ReadonlyArray<Pt>, n = 16, top = true): void {
  const ring = (r: number) => ngon(n, r, Math.PI / n, t.X(x), z);
  for (let i = 0; i + 1 < rows.length; i++) t.m.loft(mt, ring(rows[i]![0]), rows[i]![1], ring(rows[i + 1]![0]), rows[i + 1]![1], top && i + 2 === rows.length);
}

const interp = (pts: readonly Pt[], x: number): number => {
  if (x <= pts[0]![0]) return pts[0]![1];
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1]!, pts[i]!];
    if (x <= b[0]) return a[1] + ((x - a[0]) / (b[0] - a[0])) * (b[1] - a[1]);
  }
  return pts[pts.length - 1]![1];
};

/** The buffer beam at end e with its face at source x `face`: the plate, the parallel-shank buffers, the hook and screw link. */
function beam(t: Steam, e: number, face: number, head: number, heads: string): void {
  const m = t.m;
  const at = (d: number) => face + e * d; // d inward from the face
  m.scope("buffer beam", () => t.box("beam", face, at(0.13), 0.78, FP - 0.004, -1.29, 1.29));
  m.scope("buffers", () => {
    for (const z of [-0.87, 0.87]) {
      const out = (d: number) => face - e * d;
      t.box("beam", at(0.01), out(0.02), 0.84, 1.17, z - 0.17, z + 0.17);
      const [a, b] = [ngon(12, 0.145, 0, z, 1.02), ngon(12, 0.115, 0, z, 1.02)];
      hoop(t, "beam", out(0.015), a, out(0.3), b, true);
      t.cylX("darkSteel", out(0.29), out(0.44), z, 1.02, 0.075, 10);
      const [h0, h1, h2] = [ngon(16, 0.17, 0, z, 1.02), ngon(16, 0.23, 0, z, 1.02), ngon(16, 0.15, 0, z, 1.02)];
      const D = Math.abs(face - head);
      hoop(t, heads, out(D - 0.07), h0, out(D - 0.045), h1, true);
      hoop(t, heads, out(D - 0.046), h1, out(D - 0.02), h1);
      hoop(t, heads, out(D - 0.02), h1, head, h2, true);
    }
  });
  m.scope("coupling", () => {
    const X = (d: number) => t.X(face - e * d);
    t.box("beam", at(0.01), face - e * 0.03, 0.93, 1.11, -0.09, 0.09);
    pipe(m, "bright", [[X(0), 1.03, 0], [X(0.14), 1.02, 0], [X(0.2), 1.07, 0], [X(0.18), 1.13, 0]], 0.035, 6);
    // the screw coupling hanging from the hook
    for (const z of [-0.055, 0.055]) m.rod("bright", [X(0.17), 1.06, z], [X(0.15), 0.8, z], 0.016, 6);
    m.rod("bright", [X(0.15), 0.8, -0.1], [X(0.15), 0.8, 0.1], 0.026, 6);
    m.rod("bright", [X(0.15), 0.8, 0], [X(0.14), 0.56, 0], 0.024, 6);
  });
}

/** A GWR lamp, red-cased, standing at source x, y, z, its lens facing end e. */
function lamp(t: Steam, e: number, x: number, y: number, z: number): void {
  const m = t.m;
  m.scope("lamp", () => {
    t.box("lampRed", x, x + e * 0.17, y, y + 0.22, z - 0.09, z + 0.09);
    t.cylY("lampRed", x + e * 0.085, z, y + 0.2, y + 0.28, 0.055, 8);
    const X = t.X(x);
    const lens = ngon(10, 0.062, 0, z, y + 0.12);
    m.sweep("darkSteel", "x", ngon(10, 0.075, 0, z, y + 0.12), X - e * 0.01, ngon(10, 0.075, 0, z, y + 0.12), X + e * 0.01);
    m.sweep("lampHead", "x", lens, X, lens, X + e * 0.018);
    // the bail over it
    pipe(m, "lampRed", [[X - e * 0.085, y + 0.2, z - 0.085], [X - e * 0.085, y + 0.34, z - 0.06], [X - e * 0.085, y + 0.37, z], [X - e * 0.085, y + 0.34, z + 0.06], [X - e * 0.085, y + 0.2, z + 0.085]], 0.01, 4);
  });
}

// --- the engine's body ---------------------------------------------------------------------------

/** A lined boiler band: black between two orange edges that slope down into the cladding; none under the boiler, where the board hides it. */
function band(t: Steam, x: number, sec: (x: number, grow: number) => Ring): void {
  const rows = ([[-0.045, -0.004], [-0.024, 0.007], [0.024, 0.007], [0.045, -0.004]] as const).map(([d, g]) => ({ X: t.X(x + d), ring: sec(x + d, g) }));
  for (let k = 0; k < 3; k++) for (let i = 0; i < N; i++) {
    const a = angleAt(i + 0.5);
    if (Math.sin(a) < -0.8) continue;
    const j = (i + 1) % N;
    const P = (r: (typeof rows)[number], q: number): Vec3 => [r.X, r.ring[q]![1], r.ring[q]![0]];
    const [p, q] = [rows[k]!, rows[k + 1]!];
    t.m.facets(k === 1 ? "bandBlack" : "lining", [P(p, i), P(p, j), P(q, j), P(p, i), P(q, j), P(q, i)], [0, Math.sin(a), Math.cos(a)]);
  }
}

function boiler(t: Steam): void {
  const m = t.m;
  const { y, r } = BOILER[0]!;
  const X0 = t.X(SMOKEBOX[0]);
  m.scope("smokebox", () => {
    hoop(t, "smokebox", SMOKEBOX[0] + 0.03, round(y, r), SMOKEBOX[1], round(y, r), true);
    // the saddle on the frames, waisted under the drum
    t.box("smokebox", 1.62, 3.3, RB - 0.02, 1.77, -0.62, 0.62);
    t.box("smokebox", 1.7, 3.2, 1.76, 2.2, -0.44, 0.44);
  });
  m.scope("smokebox door", () => {
    // the front ring, the dished door, its two straps on the engine's left, the dart and its two handles
    const ring = 0.86;
    hoop(t, "black", SMOKEBOX[0] + 0.07, round(y, ring), SMOKEBOX[0], round(y, ring), true);
    hoop(t, "darkSteel", SMOKEBOX[0] + 0.001, round(y, ring - 0.02), SMOKEBOX[0] - 0.02, round(y, ring - 0.07));
    // the seat between the ring and the door, facing forward
    const [o, i] = [round(y, ring - 0.07), round(y, 0.73)];
    m.facets("black", o.flatMap((p, k): Vec3[] => {
      const j = (k + 1) % N;
      const P = (q: [number, number], d: number): Vec3 => [X0 + d, q[1], q[0]];
      return [P(p, 0.02), P(o[j]!, 0.02), P(i[j]!, 0.004), P(p, 0.02), P(i[j]!, 0.004), P(i[k]!, 0.004)];
    }), [1, 0, 0]);
    const D: Pt[] = [[0.735, 0], [0.71, 0.04], [0.5, 0.095], [0.15, 0.125]];
    for (let i = 0; i + 1 < D.length; i++) hoop(t, "door", SMOKEBOX[0] - D[i]![1], round(y, D[i]![0]), SMOKEBOX[0] - D[i + 1]![1], round(y, D[i + 1]![0]), i + 2 === D.length);
    for (const dy of [0.29, -0.26]) {
      // a strap laid on the dish from the hinge toward the middle
      const at = (z: number) => X0 + interp(D.map(([a, b]): Pt => [a, b]).reverse(), Math.hypot(z, dy)) + 0.022;
      const zs = [-0.78, -0.62, -0.42, -0.13];
      for (let i = 0; i + 1 < zs.length; i++) {
        const [z0, z1] = [zs[i]!, zs[i + 1]!];
        const w = i === 0 ? 0.035 : 0.028;
        m.slab("bright", [[at(z0), y + dy - w, z0], [at(z1), y + dy - w, z1], [at(z1), y + dy + w, z1], [at(z0), y + dy + w, z0]], [-0.03, 0, 0]);
      }
      t.box("darkSteel", SMOKEBOX[0] - 0.055, SMOKEBOX[0] + 0.02, y + dy - 0.06, y + dy + 0.06, -0.8, -0.735);
    }
    m.rod("darkSteel", [X0 + 0.03, y - 0.34, -0.77], [X0 + 0.03, y + 0.37, -0.77], 0.014, 6);
    hoop(t, "bright", SMOKEBOX[0] - 0.12, ngon(14, 0.1, 0, 0, y), SMOKEBOX[0] - 0.145, ngon(14, 0.09, 0, 0, y), true);
    m.rod("bright", [X0 + 0.14, y, 0], [X0 + 0.21, y, 0], 0.03, 8);
    m.rod("bright", [X0 + 0.19, y, 0], [X0 + 0.19, y - 0.33, 0.01], 0.014, 6);
    m.rod("bright", [X0 + 0.165, y, 0], [X0 + 0.165, y + 0.29, -0.06], 0.014, 6);
    // the lamp iron on the smokebox's crown and the brass blower cock
    t.box("black", SMOKEBOX[0] + 0.1, SMOKEBOX[0] + 0.13, y + r - 0.02, y + r + 0.15, -0.03, 0.03);
    m.rod("brass", [X0 - 0.06, y - 0.17, 0.78], [X0 + 0.03, y - 0.17, 0.86], 0.03, 6);
  });
  m.scope("boiler", () => {
    for (let i = 0; i + 1 < BOILER.length; i++) {
      const [a, b] = [BOILER[i]!, BOILER[i + 1]!];
      hoop(t, "paint", a.x, round(a.y, a.r), b.x, round(b.y, b.r));
    }
  });
  m.scope("firebox", () => {
    // the barrel's last ring squared up into the shoulders, then the straight firebox
    const [a, b] = [round(BOILER[3]!.y, BOILER[3]!.r), belpaire()];
    const steps = [[0, 0], [0.25, 0.42], [0.6, 0.8], [1, 1]] as const;
    for (let i = 0; i + 1 < steps.length; i++) {
      const at = (k: number) => BOILER[3]!.x + k * (FIREBOX[0] - BOILER[3]!.x);
      hoop(t, "paint", at(steps[i]![0]), mix(a, b, steps[i]![1]), at(steps[i + 1]![0]), mix(a, b, steps[i + 1]![1]));
    }
    hoop(t, "paint", FIREBOX[0], b, FIREBOX[1], b);
    // washout plugs along the shoulder
    for (const s of [-1, 1]) for (const x of [8.75, 9.85]) t.box("brass", x - 0.025, x + 0.025, 3.42, 3.47, ...side(s, 0.88, 0.94));
  });
  m.scope("boiler bands", () => {
    const barrel = (x: number, g: number): Ring => { const b = boilerAt(x); return round(b.y, b.r + g); };
    for (const x of [SMOKEBOX[1] + 0.045, 4.65, 5.91, 6.94, 7.89]) band(t, x, barrel);
    for (const x of [8.44, 9.49]) band(t, x, (_, g) => belpaire(g));
  });
}

/** The chimney's axis and its published height kept under the loading gauge. */
const CHIMNEY = { x: 2.63, top: 3.995, r: 0.28 };
/** The brass safety valve bonnet on the barrel's second ring, and the top feed beside it. */
const BONNET = { x: 6.42, top: 3.955 };

function mountings(t: Steam): void {
  const m = t.m;
  m.scope("chimney", () => {
    const c = CHIMNEY;
    const crown = BOILER[0]!.y + BOILER[0]!.r;
    m.emit("smoke", [t.X(c.x), c.top, 0], 0.2);
    // the skirt flared onto the drum, the barrel, the copper cap and the rim over it
    turned(t, "smokebox", c.x, 0, [[0.44, crown - 0.12], [0.36, crown + 0.02], [0.3, crown + 0.08], [c.r, crown + 0.15], [c.r, 3.745]], 16);
    turned(t, "copper", c.x, 0, [[c.r - 0.005, 3.73], [c.r + 0.012, 3.745], [0.3, 3.84], [0.365, 3.893], [0.365, 3.912]], 16);
    turned(t, "black", c.x, 0, [[0.31, 3.895], [0.31, 3.955], [0.27, c.top]], 16);
    t.cylY("coal", c.x, 0, c.top - 0.02, c.top + 0.003, 0.2, 10);
  });
  m.scope("safety valve bonnet", () => {
    const { x, top } = BONNET;
    const b = boilerAt(x);
    const crown = b.y + b.r;
    turned(t, "brass", x, 0, [[0.33, crown - 0.075], [0.265, crown + 0.02], [0.205, crown + 0.09], [0.17, crown + 0.17], [0.165, top - 0.05], [0.225, top - 0.015], [0.225, top]], 16);
    t.cylY("coal", x, 0, top - 0.02, top + 0.003, 0.14, 12);
  });
  m.scope("top feed", () => {
    // the casings behind the bonnet and the clad pipes down the barrel's flanks to the copper elbows
    const x = BONNET.x + 0.2;
    const b = boilerAt(x);
    for (const s of [-1, 1]) {
      const on = (deg: number, off: number): Vec3 => { const a = (deg * Math.PI) / 180; return [t.X(x), b.y + (b.r + off) * Math.sin(a), s * (b.r + off) * Math.cos(a)]; };
      pipe(m, "paint", [on(80, 0.02), on(79, 0.15), on(72, 0.13), on(62, 0.05), on(42, 0.02), on(12, 0.02), on(-15, 0.02)], [0.09, 0.1, 0.1, 0.075, 0.055, 0.05, 0.05], 6);
      const e = on(-14, 0.03);
      pipe(m, "copper", [e, [e[0], e[1] - 0.13, e[2] - s * 0.02], [e[0] + 0.05, e[1] - 0.18, e[2] - s * 0.05], [e[0] + 0.14, e[1] - 0.2, e[2] - s * 0.09], [e[0] + 0.17, e[1] - 0.2, e[2] - s * 0.16]], 0.032, 6);
    }
  });
  m.scope("whistles", () => {
    for (const z of [0.1, 0.32]) turned(t, "brass", 10.25, z, [[0.04, 3.79], [0.04, 3.84], [0.055, 3.85], [0.055, 3.95], [0.02, 3.97]], 6);
  });
  m.scope("handrails", () => {
    // one rail: back along the left side, over the door's ring and back along the right
    const y = 2.92;
    const zOf = (x: number) => Math.sqrt(boilerAt(x).r ** 2 - (y - boilerAt(x).y) ** 2) + 0.09;
    const X = SMOKEBOX[0] - 0.045;
    const arch: Vec3[] = Array.from({ length: 11 }, (_, i) => { const a = ((24 + (132 * i) / 10) * Math.PI) / 180; return [t.X(X), BOILER[0]!.y + 0.83 * Math.sin(a), 0.83 * Math.cos(a)]; });
    const flank = (s: number): Vec3[] => [[t.X(X), y + 0.01, s * 0.86], [t.X(X + 0.03), y, s * 0.93], [t.X(X + 0.16), y, s * 0.94]];
    pipe(m, "darkSteel", [...flank(1).reverse(), ...arch, ...flank(-1)], 0.02, 5);
    for (const s of [-1, 1]) {
      const stops = [X + 0.15, 3.4, 5.0, 6.6, 8.0, 10.42];
      pipe(m, "darkSteel", stops.map((x): Vec3 => [t.X(x), y, s * Math.max(0.94, zOf(x))]), 0.02, 5);
      for (const x of [1.9, 3.05, 4.3, 5.4, 7.5, 9.0]) m.rod("darkSteel", [t.X(x), y, s * Math.max(0.94, zOf(x))], [t.X(x), y - 0.01, s * 0.72], 0.014, 5);
      // the anti-vacuum valve's casing beside the chimney
      t.box("smokebox", 3.0, 3.5, 3.16, 3.24, ...side(s, 0.55, 0.72));
    }
    // the ejector's exhaust pipe under the rail on the driver's side, into the smokebox
    pipe(m, "black", [9.95, 8.0, 6.6, 5.0, 3.4, 2.75].map((x): Vec3 => [t.X(x), y - 0.075, zOf(x) - 0.02]), 0.042, 6);
    t.box("black", 2.55, 2.95, y - 0.13, y + 0.03, 0.76, 0.93);
  });
  m.scope("steam pipes", () => {
    // out of the smokebox's lower flank, back and down to the outside cylinders
    for (const s of [-1, 1]) {
      const P = (x: number, h: number, z: number): Vec3 => [t.X(x), h, s * z];
      pipe(m, "smokebox", [P(2.95, 2.36, 0.62), P(3.05, 2.26, 0.78), P(3.18, 2.13, 0.92), P(3.36, 2.05, 1.0), P(3.6, 2.03, 1.03), P(3.72, 1.98, 1.04), P(3.79, 1.86, 1.04), P(3.8, RB - 0.02, 1.04)], 0.13, 10);
      pipe(m, "black", [P(3.02, 2.29, 0.73), P(3.07, 2.24, 0.8)], 0.155, 10);
      t.cylY("black", 3.8, s * 1.04, RB - 0.01, RB + 0.03, 0.17, 12);
    }
  });
  m.scope("reversing rod", () => m.rod("black", [t.X(10.4), 2.5, 1.0], [t.X(8.35), 2.1, 1.0], 0.03, 4));
  // the motion plates and frames between the platform and the barrel: no daylight under the boiler
  t.box("black", 3.35, 8.3, RB - 0.06, 1.95, -0.42, 0.42);
}

/** Splashers over the drivers: a black cover, a green face lined orange and beaded in brass; the nameplate over the middle one. */
function splashers(t: Steam): void {
  const m = t.m;
  const cy = DRIVER_D / 2;
  const R = 1.085;
  const Zf = 1.0;
  const n = 12;
  const arc = (x: number, r: number, foot: number, lo = -Infinity, hi = Infinity): Pt[] => {
    const a0 = Math.asin((foot - cy) / r);
    return Array.from({ length: n + 1 }, (_, i): Pt => {
      const a = a0 + ((Math.PI - 2 * a0) * i) / n;
      return [Math.min(hi, Math.max(lo, x + r * Math.cos(a))), cy + r * Math.sin(a)];
    });
  };
  m.scope("splashers", () => {
    for (const x of COUPLED) {
      const sec: Ring = arc(x, R, RB - 0.02).map(([a, b]) => [t.X(a), b]);
      for (const s of [-1, 1]) {
        m.sweep("black", "z", sec, side(s, 0.6, Zf)[0], sec, side(s, 0.6, Zf)[1]);
        sheet(t, "paint", s, arc(x, R - 0.02, RB + 0.004), Zf + 0.004);
        line(t, "lining", s, arc(x, R - 0.075, RB + 0.03), Zf + 0.008, 0.016, true);
        // the beading round the face's edge
        const [o, i] = [arc(x, R + 0.014, RB + 0.004), arc(x, R - 0.022, RB + 0.004)];
        for (let k = 0; k < n; k++) {
          sheet(t, "brass", s, [o[k]!, o[k + 1]!, i[k + 1]!, i[k]!], Zf + 0.02);
          const [p, q] = [o[k]!, o[k + 1]!];
          // its rim back to the cover
          const P = (e: Pt, z: number): Vec3 => [t.X(e[0]), e[1], s * z];
          m.facets("brass", [P(p, Zf - 0.01), P(q, Zf - 0.01), P(q, Zf + 0.02), P(p, Zf - 0.01), P(q, Zf + 0.02), P(p, Zf + 0.02)], [x - (p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - cy, 0]);
        }
      }
    }
  });
  m.scope("nameplate", () => {
    // an arc of 1.21 m radius: brass rim, black field, brass letters, on a green backing down to the splasher
    const x = COUPLED[1]!;
    const [y0, r0, r1] = [1.21, 1.05, 1.215];
    const half = (46 * Math.PI) / 180;
    const at = (a: number, r: number): Pt => [x - r * Math.sin(a), y0 + r * Math.cos(a)];
    const seg = (mt: string, s: number, a: number, ra: number, rb: number, z: number, k: number, depth = 0) => {
      for (let i = 0; i < k; i++) {
        const [p, q] = [-a + (2 * a * i) / k, -a + (2 * a * (i + 1)) / k];
        const quad = [at(p, ra), at(q, ra), at(q, rb), at(p, rb)];
        if (depth) panel(t, mt, s, quad, z, depth);
        else sheet(t, mt, s, quad, z);
      }
    };
    for (const s of [-1, 1]) {
      seg("paint", s, half * 0.72, 0.86, r0 + 0.02, Zf - 0.004, 6, 0.02);
      seg("brass", s, half, r0, r1, Zf + 0.03, 12, 0.03);
      seg("plate", s, half - 0.016, r0 + 0.016, r1 - 0.016, Zf + 0.034, 12);
      const [h, w, gap] = [0.092, 0.066, 0.03];
      const W = strokeWidth(NAME, w, gap);
      const rm = (r0 + r1) / 2;
      const pts = strokeText(NAME, -W / 2, -h / 2, h, w, gap, false, 0.017).map(([u, v]): Vec3 => {
        // text runs toward +X seen from the right side and toward -X from the left
        const a = u / rm;
        return [t.X(x) + s * (rm + v) * Math.sin(a), y0 + (rm + v) * Math.cos(a), s * (Zf + 0.038)];
      });
      m.facets("brass", pts, [0, 0, s]);
    }
  });
}

/** The front platform, the inside cylinders' casing, the valances and their lining, the guard irons. */
function platform(t: Steam): void {
  const m = t.m;
  m.scope("valance", () => {
    const xs = [...new Set([...BOARD, ...VALANCE].map((p) => p[0]))].filter((x) => x >= VALANCE[0]![0] && x <= VALANCE[VALANCE.length - 1]![0]).sort((a, b) => a - b);
    for (const s of [-1, 1]) {
      const z = s * (HALF - 0.01);
      for (let i = 0; i + 1 < xs.length; i++) {
        const [a, b] = [xs[i]!, xs[i + 1]!];
        const P = (x: number, y: number): Vec3 => [t.X(x), y, z];
        const q = [P(a, interp(VALANCE, a)), P(b, interp(VALANCE, b)), P(b, interp(BOARD, b) - 0.01), P(a, interp(BOARD, a) - 0.01)];
        // a plate without thickness: its two faces, back to back
        for (const e of [-1, 1]) m.facets("black", [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [0, 0, e]);
      }
      line(t, "lining", s, VALANCE.slice(0, -1).map(([x, y]): Pt => [x, y + 0.03]), HALF - 0.004, 0.016);
    }
  });
  m.scope("inside cylinders", () => {
    // the casing under the smokebox's front with the two round valve covers, stepped down to the platform
    t.box("platform", 1.0, 1.72, FP - 0.02, 1.74, -0.42, 0.42);
    t.box("platform", 0.985, 1.5, 1.735, 1.755, -0.44, 0.44);
    for (const z of [-0.185, 0.185]) {
      hoop(t, "darkSteel", 1.01, ngon(18, 0.17, 0, z, 1.42), 0.955, ngon(18, 0.17, 0, z, 1.42), true);
      hoop(t, "platform", 0.96, ngon(14, 0.14, 0, z, 1.42), 0.94, ngon(14, 0.13, 0, z, 1.42), true);
      m.rod("bright", [t.X(0.95), 1.42, z], [t.X(0.89), 1.42, z], 0.03, 8);
    }
    // the cheeks curving out of its sides
    for (const s of [-1, 1]) m.slab("platform", ([[0.41, FP - 0.01], [0.62, FP - 0.01], [0.5, 1.33], [0.44, 1.5], [0.41, 1.66]] as const).map(([z, h]): Vec3 => [t.X(1.06), h, s * z]), [-0.55, 0, 0]);
    // the slotted steps in the curved sheet
    for (const s of [-1, 1]) {
      const p = (x: number, z: number): Vec3 => [t.X(x) + 0.006, interp(BOARD, x) + 0.008, s * z];
      m.slab("coal", [p(1.36, 0.72), p(1.36, 1.12), p(1.46, 1.12), p(1.46, 0.72)], [-0.01, -0.012, 0]);
    }
  });
  // the frames under the platform, ahead of the kit's
  m.scope("front frames", () => { for (const s of [-1, 1]) t.sideFrame("frame", s, 0.62, 1.7, 0.6, FP - 0.05, 0.521, 0.599); });
  m.scope("guard irons", () => {
    for (const s of [-1, 1]) {
      const z = s * 0.74;
      for (const [a, b] of [[[0.72, 0.8], [0.74, 0.42]], [[0.74, 0.44], [0.84, 0.27]], [[0.84, 0.29], [0.84, 0.1]]] as const) {
        const q: Ring = [[t.X(a[0] - 0.03), a[1]], [t.X(a[0] + 0.03), a[1]], [t.X(b[0] + 0.03), b[1]], [t.X(b[0] - 0.03), b[1]]];
        m.sweep("black", "z", q, z - 0.035, q, z + 0.035);
      }
    }
    m.rod("darkSteel", [t.X(0.8), 0.33, -0.74], [t.X(0.8), 0.33, 0.74], 0.022, 6);
  });
  m.scope("front draw gear", () => {
    beam(t, 1, BEAM, 0, "bright");
    line2(t, BEAM - 0.004, 1.25, 0.82, FP - 0.045);
    // the vacuum standpipe and its hose at the engine's right of the hook
    pipe(m, "beam", [[t.X(BEAM - 0.05), 0.74, 0.32], [t.X(BEAM - 0.05), 1.33, 0.32], [t.X(BEAM - 0.07), 1.4, 0.35], [t.X(BEAM - 0.09), 1.42, 0.41]], 0.032, 8);
    pipe(m, "black", [[t.X(BEAM - 0.08), 1.42, 0.39], [t.X(BEAM - 0.13), 1.36, 0.52], [t.X(BEAM - 0.15), 1.2, 0.62], [t.X(BEAM - 0.12), 1.02, 0.66], [t.X(BEAM - 0.03), 0.96, 0.66]], 0.042, 8);
    // 4079 in shaded yellow figures on the engine's left of the hook
    endText(t, "numberShadow", 1, NUMBER, BEAM - 0.006, -0.386, 0.915, 0.175, 0.118, 0.026, 0.038);
    endText(t, "gold", 1, NUMBER, BEAM - 0.01, -0.373, 0.928, 0.175, 0.118, 0.026, 0.034);
  });
  m.scope("lamps", () => { for (const s of [-1, 1]) lamp(t, 1, BEAM + 0.05, FP - 0.005, s * 1.1); });
}

/** The orange edge line of a red beam, facing forward at source x: |z| <= half, y0..y1. */
function line2(t: Steam, x: number, half: number, y0: number, y1: number): void {
  const w = 0.012;
  const q = (a: number, b: number, c: number, d: number) => t.m.facets("lining", [[t.X(x), c, a], [t.X(x), c, b], [t.X(x), d, b], [t.X(x), c, a], [t.X(x), d, b], [t.X(x), d, a]], [1, 0, 0]);
  q(-half, half, y0, y0 + w);
  q(-half, half, y1 - w, y1);
  q(-half, -half + w, y0, y1);
  q(half - w, half, y0, y1);
}

/** The side-window cab, open at the rear: thin sheets round a dark footplate, the backhead in front. */
function cab(t: Steam): void {
  const m = t.m;
  const [x0, x1] = CAB;
  const T = 0.03;
  m.scope("cab", () => {
    m.scope("sheets", () => {
      for (const s of [-1, 1]) {
        // the lower side to the rear edge, the window's panel over it, the sweep between the two
        const quad = (a: number, b: number, c: number, d: number): Pt[] => [[a, c], [b, c], [b, d], [a, d]];
        panel(t, "paint", s, quad(x0, x1, 1.28, WAIST), CAB_W, T);
        panel(t, "paint", s, quad(x0, PANEL_END, WAIST, EAVE + 0.07), CAB_W, T);
        panel(t, "paint", s, [[PANEL_END, WAIST], [PANEL_END + 0.1, WAIST], [PANEL_END + 0.03, WAIST + 0.04], [PANEL_END, WAIST + 0.12]], CAB_W, T);
        // the rear pillar's handrail and the bright beading of the cut-away
        line(t, "brass", s, [[PANEL_END, EAVE - 0.02], [PANEL_END, WAIST + 0.12], [PANEL_END + 0.03, WAIST + 0.04], [PANEL_END + 0.1, WAIST], [x1, WAIST]].map(([a, b]): Pt => [a! - 0.013, b! - 0.013]), CAB_W + 0.004, 0.024);
        m.rod("bright", [t.X(x1 + 0.06), 1.34, s * (CAB_W - 0.05)], [t.X(x1 + 0.06), EAVE + 0.06, s * (CAB_W - 0.05)], 0.016, 6);
      }
      // the front sheet round the firebox, up to the roof
      const front = mirrored([[CAB_W - T - 0.002, 1.3], [CAB_W - T - 0.002, EAVE + 0.05], ...ROOF.slice(2).map(([z, y]): Pt => [z, y - 0.045])]);
      t.section("paint", x0 + 0.004, x0 + T, front);
      t.box("black", x0 + 0.05, END - 0.05, 1.29, 1.35, -(CAB_W - T - 0.004), CAB_W - T - 0.004);
    });
    m.scope("backhead", () => {
      const wall = mirrored([[CAB_W - T - 0.006, 1.34], [CAB_W - T - 0.006, EAVE + 0.045], ...ROOF.slice(2).map(([z, y]): Pt => [z, y - 0.05])]);
      t.section("inside", x0 + T - 0.01, x0 + T + 0.006, wall);
      t.section("inside", x0 + T - 0.01, x0 + 0.42, mirrored([[0.66, 1.34], [0.8, 2.3], [0.8, 3.3], [0.62, 3.5], [0, 3.54]]));
      const x = x0 + 0.42;
      t.box("bright", x - 0.01, x + 0.03, 1.85, 2.2, -0.26, 0.26);
      // the regulator across the middle, the steam gauge over it, the water gauge and the brass pipes and valves
      t.cylX("bright", x - 0.01, x + 0.05, 0, 2.62, 0.09, 8);
      m.rod("bright", [t.X(x + 0.07), 2.52, 0.42], [t.X(x + 0.07), 2.72, -0.42], 0.018, 6);
      t.cylX("brass", x - 0.01, x + 0.05, 0.42, 3.28, 0.09, 10);
      t.cylX("cream", x + 0.04, x + 0.055, 0.42, 3.28, 0.07, 10);
      m.rod("brass", [t.X(x + 0.05), 2.7, 0.2], [t.X(x + 0.05), 3.1, 0.2], 0.025, 6);
      m.rod("copper", [t.X(x + 0.03), 1.5, 0.6], [t.X(x + 0.03), 3.15, 0.6], 0.022, 6);
      m.rod("copper", [t.X(x + 0.03), 1.5, -0.6], [t.X(x + 0.03), 3.0, -0.52], 0.022, 6);
      t.box("brass", x - 0.01, x + 0.06, 3.05, 3.13, -0.34, -0.16);
      for (const s of [-1, 1]) t.sideBox("inside", s, 11.2, 11.95, 1.34, 1.95, 0.85, CAB_W - T - 0.01);
    });
    m.scope("roof", () => {
      const skin = 0.035;
      const [f, r] = [x0 - 0.06, 12.39];
      for (const s of [-1, 1]) for (let i = 0; i + 1 < ROOF.length; i++) {
        const [a, b] = [ROOF[i]!, ROOF[i + 1]!];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const out: Pt = [(b[1] - a[1]) / l, (a[0] - b[0]) / l];
        m.slab("roof", [[t.X(f), a[1], s * a[0]], [t.X(r), a[1], s * a[0]], [t.X(r), b[1], s * b[0]], [t.X(f), b[1], s * b[0]]], [0, -out[1] * skin, -s * out[0] * skin]);
      }
      t.box("roof", 11.15, 11.65, ROOF[5]![1] - 0.01, ROOF[5]![1] + 0.025, -0.28, 0.28);
    });
    m.scope("windows", () => {
      for (const s of [-1, 1]) {
        const w = [10.77, 11.38, 2.62, 3.34] as const;
        panel(t, "brass", s, cut(w[0] - 0.035, w[1] + 0.035, w[2] - 0.035, w[3] + 0.035, 0.09), CAB_W + 0.006);
        panel(t, "glass", s, cut(...w, 0.07), CAB_W + 0.01);
        // seen from the footplate
        t.m.slab("glass", cut(...w, 0.07).map(([x, y]): Vec3 => [t.X(x), y, s * (CAB_W - T - 0.006)]), [0, 0, s * 0.012]);
        // the front lights beside the firebox
        const g: Pt[] = [[0.99, 2.76], [1.22, 2.76], [1.22, 3.4], [1.13, 3.52], [0.99, 3.6]];
        const mid = [1.105, 3.18];
        m.slab("bandBlack", g.map(([z, y]): Vec3 => [t.X(x0) + 0.004, mid[1]! + (y - mid[1]!) * 1.09, s * (mid[0]! + (z - mid[0]!) * 1.18)]), [-0.02, 0, 0]);
        m.slab("glass", g.map(([z, y]): Vec3 => [t.X(x0) + 0.01, y, s * z]), [-0.02, 0, 0]);
      }
    });
    m.scope("lining", () => {
      for (const s of [-1, 1]) {
        const p: Pt[] = [[10.6, 1.38], [11.97, 1.38], [11.97, 2.5], [11.66, 2.5], [11.56, 2.54], [11.51, 2.64], [11.51, 3.4], [10.6, 3.4]];
        line(t, "bandBlack", s, p, CAB_W + 0.003, 0.05, true);
        line(t, "lining", s, p.map(([x, y]): Pt => [x + (x > 11.4 ? -0.03 : 0.03), y + (y < 2 ? 0.03 : -0.03)]), CAB_W + 0.005, 0.014, true);
      }
    });
    m.scope("number plates", () => {
      for (const s of [-1, 1]) {
        const [x, y] = [11.2, 2.1];
        panel(t, "brass", s, cut(x - 0.31, x + 0.31, y - 0.145, y + 0.145, 0.035), CAB_W + 0.016, 0.025);
        panel(t, "plate", s, cut(x - 0.285, x + 0.285, y - 0.12, y + 0.12, 0.028), CAB_W + 0.02, 0.012);
        sideText(t, "brass", s, NUMBER, x, y - 0.08, 0.16, 0.1, 0.026, CAB_W + 0.02, 0.03);
        // the red route disc over it
        panel(t, "lampRed", s, ngon(10, 0.045, 0, x, 2.42) as Pt[], CAB_W + 0.005, 0.01);
      }
    });
    m.scope("cab steps", () => {
      for (const s of [-1, 1]) {
        t.sideBox("black", s, 11.38, 11.95, 0.33, 1.3, 1.12, 1.15);
        for (const y of [0.36, 0.83]) t.sideBox("black", s, 11.38, 11.97, y - 0.03, y, 1.13, HALF);
      }
      t.box("frame", 11.6, 12.05, 0.75, 1.295, -1.1, 1.1);
    });
    // the driver's side tall casing against the cab's front
    m.scope("casing", () => {
      t.sideBox("paint", 1, 10.1, x0 + 0.01, RB - 0.01, 2.58, 0.96, 1.2);
      t.sideBox("paint", 1, 10.15, x0 + 0.01, 2.57, 2.63, 1.0, 1.17);
    });
  });
  m.scope("drawbar", () => t.box("frame", 12.04, END, 0.85, 1.05, -0.15, 0.15));
}

/** The outside cylinders over the bogie's rear wheels. */
const CYL = [3.27, 4.27] as const;
const CYL_Y = 1.0;

function engine(): LocoSpec {
  return {
    title: "GWR Castle",
    palette: { ...PALETTE, door: { color: "#2a2d33", metallic: 0.25, roughness: 0.25 } },
    heads: [0, END],
    beams: { front: false, rear: false },
    runningBoard: { profile: BOARD, half: HALF, valance: 0, mat: "platform" },
    frame: { x0: 1.68, x1: 12.0, top: RB - 0.05 },
    gear: {
      wheels: [
        ...LEAD.map((x) => ({ x, d: LEAD_D, spokes: 10 })),
        ...COUPLED.map((x) => ({ x, d: DRIVER_D, spokes: 20 })),
      ],
      // the outside pair of the four cylinders drives the middle axle; their valve gear is inside the frames
      engines: [{ coupled: [2, 3, 4], main: 3, cylinder: { x0: CYL[0], x1: CYL[1], y: CYL_Y, r: 0.29 }, crank: 0.33, phase: (5 / 4) * Math.PI, valveGear: false }],
      leanWheels: true,
      cylinderZ: 1.02, reference: 3, wheelMaterial: "wheel", cylinderMat: "black", cylinderCoverMat: "platform",
      // the flat-sided lagging box round cylinder and valve chest, lined out
      cylinderDressing: (m, s, c) => {
        const [a, b] = [c.x0 + 0.08, c.x1 - 0.06];
        const z = (d: number) => s * d;
        const sec: Ring = [[z(0.72), 0.76], [z(1.18), 0.68], [z(1.28), 0.78], [z(1.31), 0.94], [z(1.31), 1.5], [z(1.26), 1.56], [z(0.72), 1.56]];
        m.sweep("black", "x", sec, a, sec, b);
        const frame = (mt: string, d: number, w: number, off: number) => {
          const [xa, xb, y0, y1] = [a + d, b - d, 0.95 + d * 0.4, 1.5 - d * 0.6];
          const Z = s * (1.31 + off);
          for (const [p, q, u, v] of [[xa, xb, y0, y0 + w], [xa, xb, y1 - w, y1], [xa, xa + w, y0, y1], [xb - w, xb, y0, y1]] as const) m.facets(mt, [[p, u, Z], [q, u, Z], [q, v, Z], [p, u, Z], [q, v, Z], [p, v, Z]], [0, 0, s]);
        };
        frame("lining", 0.05, 0.014, 0.004);
        frame("lining", 0.12, 0.014, 0.004);
      },
    },
    extras: (t) => {
      boiler(t);
      mountings(t);
      splashers(t);
      platform(t);
      cab(t);
    },
  };
}

// --- the 4000 gallon tender: 7 ft 6 in + 7 ft 6 in, wheels 4 ft 1 1/2 in ------------------------------

const T_END = TOTAL - END;
const T_AXLES = [13.528 - END, 15.814 - END, 18.1 - END];
const TENDER_D = 1.257;
const T_BEAM = T_END - BEAM;
const TANK = [0.2, T_BEAM - 0.13] as const;
const T_FOOT = 1.3;
const T_W = 1.29;
/** The fender: where the tank's sides start to flare, where they stand upright again, its low and high tops. */
const FLARE = [2.73, 2.9, 3.16, 3.34] as const;
const F_W = 1.385;
/** The high part's rear end, where the fender steps down in a curve. */
const STEP = 5.95;

function tenderExtras(t: Steam): void {
  const m = t.m;
  /** A rectangle about the tank grown by g to the sides and the rear, its rear corners cut. */
  const plan = (g: number, c = 0.05): Ring => {
    const [a, b, w] = [t.X(TANK[1] + g), t.X(TANK[0]), T_W + g];
    return [[a, -w + c], [a + c, -w], [b, -w], [b, w], [a + c, w], [a, w - c]];
  };
  const G = F_W - T_W;
  m.scope("tank", () => {
    const wind = (r: Ring): Ring => [...r].reverse();
    m.prism("paint", wind(plan(0)), T_FOOT, FLARE[0], false);
    m.loft("paint", wind(plan(0)), FLARE[0], wind(plan(0.035)), FLARE[0] + 0.07, false);
    m.loft("paint", wind(plan(0.035)), FLARE[0] + 0.07, wind(plan(G)), FLARE[1], true);
    // the angle along the tank's foot
    t.box("paint", TANK[0] + 0.02, TANK[1] + 0.02, T_FOOT - 0.005, T_FOOT + 0.045, -(T_W + 0.02), T_W + 0.02);
  });
  m.scope("fender", () => {
    const rear = TANK[1] + G;
    for (const s of [-1, 1]) {
      // the side: its front edge swept back, its top stepped down behind the coal
      const zb = F_W;
      const lo: Pt[] = [[TANK[0] + 0.12, FLARE[1] - 0.01], [rear - 0.05, FLARE[1] - 0.01], [rear - 0.05, FLARE[2]], [TANK[0] + 0.3, FLARE[2]], [TANK[0] + 0.24, 3.02]];
      panel(t, "paint", s, lo, zb, 0.03);
      const hi: Pt[] = [[TANK[0] + 0.3, FLARE[2]], [STEP + 0.24, FLARE[2]], [STEP + 0.14, FLARE[2] + 0.035], [STEP + 0.06, FLARE[2] + 0.12], [STEP - 0.04, FLARE[3] - 0.02], [STEP - 0.12, FLARE[3]], [TANK[0] + 0.5, FLARE[3]], [TANK[0] + 0.4, FLARE[3] - 0.03]];
      panel(t, "paint", s, hi, zb, 0.03);
      // the bright bead along the flare's foot
      t.sideBox("paint", s, TANK[0] + 0.1, rear, FLARE[1] - 0.012, FLARE[1] + 0.012, F_W - 0.01, F_W + 0.012);
      // the cut rear corner
      m.slab("paint", [[t.X(rear - 0.05), FLARE[1] - 0.01, s * zb], [t.X(rear), FLARE[1] - 0.01, s * (zb - 0.05)], [t.X(rear), FLARE[2], s * (zb - 0.05)], [t.X(rear - 0.05), FLARE[2], s * zb]], [0.021, 0, -s * 0.021]);
    }
    t.box("paint", rear - 0.03, rear, FLARE[1] - 0.01, FLARE[2], -(F_W - 0.05), F_W - 0.05);
    t.box("paint", rear, rear + 0.012, FLARE[1] - 0.012, FLARE[1] + 0.012, -(F_W - 0.05), F_W - 0.05);
    // the coal space's front and rear plates
    t.box("black", STEP - 0.35, STEP - 0.31, FLARE[1] - 0.02, FLARE[3] + 0.02, -(F_W - 0.03), F_W - 0.03);
    t.box("black", 0.75, 0.79, FLARE[1] - 0.02, 3.2, -(F_W - 0.03), F_W - 0.03);
  });
  m.scope("tank top", () => {
    // the pick-up dome, the filler and the fire-iron tunnel behind the coal
    turned(t, "darkSteel", 6.35, 0.1, [[0.4, FLARE[1] - 0.01], [0.38, 3.08], [0.28, 3.2], [0.12, 3.25]], 14);
    t.cylY("black", 6.35, -0.75, FLARE[1] - 0.01, 3.1, 0.2, 12);
  });
  m.scope("coal lumps", () => {
    for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) {
      const x = 1.1 + i * 0.49 + (j % 2) * 0.14;
      const z = (j - 2) * 0.46 + (((i * 7 + j * 3) % 5) - 2) * 0.03;
      const a = Math.abs(z) / COAL.half;
      const h = COAL.y + (a <= 0.3 ? COAL.rise : a <= 0.75 ? COAL.rise * (1 - ((a - 0.3) / 0.45) * 0.4) : COAL.rise * 0.6 * (1 - (a - 0.75) / 0.25));
      const r = 0.1 + ((i * 3 + j * 5) % 4) * 0.022;
      m.spire("coalLump", ngon(5, r, (i + j) * 0.7, t.X(x), z), h - 0.05, h + r * 0.3);
    }
  });
  m.scope("lining", () => {
    // the tank's panel, orange lines either side of a black one
    const rect: Pt[] = cut(TANK[0] + 0.28, TANK[1] - 0.12, T_FOOT + 0.2, FLARE[0] - 0.03, 0.05);
    for (const s of [-1, 1]) {
      line(t, "bandBlack", s, rect, T_W + 0.003, 0.05, true);
      line(t, "lining", s, cut(TANK[0] + 0.31, TANK[1] - 0.15, T_FOOT + 0.23, FLARE[0] - 0.06, 0.045), T_W + 0.005, 0.014, true);
    }
    const x = TANK[1] + 0.004;
    const back = (g: number, w: number, d: number, mt: string) => {
      const [h, y0, y1] = [1.12 - g, T_FOOT + 0.24 + g, FLARE[0] - 0.07 - g];
      for (const [a, b, c, e] of [[-h, h, y0, y0 + w], [-h, h, y1 - w, y1], [-h, -h + w, y0, y1], [h - w, h, y0, y1]] as const) {
        const X = t.X(x + d);
        m.facets(mt, [[X, c, a], [X, c, b], [X, e, b], [X, c, a], [X, e, b], [X, e, a]], [-1, 0, 0]);
      }
    };
    back(0, 0.05, 0, "bandBlack");
    back(0.045, 0.014, 0.002, "lining");
  });
  m.scope("lettering", () => {
    // GREAT and WESTERN either side of the company's twin shields
    for (const s of [-1, 1]) {
      // GREAT stands toward the left as each side is read
      const mid = 16.225 - END;
      const at = (d: number) => mid - s * d;
      const Z = T_W + 0.004;
      sideText(t, "gold", s, "GREAT", at(-1.27), 1.985, 0.165, 0.145, 0.095, Z, 0.04, "shadow", true);
      sideText(t, "gold", s, "WESTERN", at(1.55), 1.985, 0.165, 0.145, 0.095, Z, 0.04, "shadow", true);
      for (const e of [-1, 1]) {
        const c = mid + e * 0.075;
        const shield = (g: number): Pt[] => [[c - 0.068 + g, 2.2 - g], [c + 0.068 - g, 2.2 - g], [c + 0.068 - g, 2.05], [c, 1.94 + g * 1.4], [c - 0.068 + g, 2.05]];
        panel(t, "cream", s, shield(0), Z + 0.002, 0.004);
        // London's cross to the left, Bristol's red field to the right
        if (e * s > 0) {
          panel(t, "shadow", s, [[c - 0.016, 1.98], [c + 0.016, 1.98], [c + 0.016, 2.2], [c - 0.016, 2.2]], Z + 0.005, 0.003);
          panel(t, "shadow", s, [[c - 0.066, 2.09], [c + 0.066, 2.09], [c + 0.066, 2.12], [c - 0.066, 2.12]], Z + 0.006, 0.003);
        } else panel(t, "shadow", s, shield(0.018), Z + 0.005, 0.003);
        panel(t, "cream", s, [[c - 0.035, 2.2], [c + 0.035, 2.2], [c + 0.02, 2.27], [c - 0.02, 2.27]], Z + 0.002, 0.004);
      }
    }
  });
  m.scope("outside frames", () => {
    t.box("black", 0.24, T_BEAM - 0.02, 1.205, T_FOOT + 0.01, -0.91, 0.91);
    for (const s of [-1, 1]) {
      t.sideBox("black", s, 0.06, T_BEAM - 0.03, 1.212, T_FOOT - 0.002, 0.9, 1.32);
      t.sideBox("frame", s, 0.1, T_BEAM - 0.13, 0.84, 1.21, 1.02, 1.05);
      for (const x of T_AXLES) {
        // the horn plates down to the axle box, the gusset, the spring hangers and the box itself
        panel(t, "frame", s, [[x - 0.6, 0.86], [x + 0.6, 0.86], [x + 0.32, 0.4], [x - 0.32, 0.4]], 1.05, 0.03);
        panel(t, "black", s, [[x - 0.3, 1.21], [x + 0.3, 1.21], [x, 0.93]], 1.24, 0.19);
        for (const d of [-0.33, 0.33]) t.sideBox("black", s, x + d - 0.05, x + d + 0.05, 0.68, 1.06, 1.045, 1.2);
        t.sideBox("steel", s, x - 0.33, x + 0.33, 0.86, 0.93, 1.05, 1.17);
        t.sideBox("black", s, x - 0.17, x + 0.17, 0.44, 0.84, 1.045, 1.2);
        t.sideBox("bright", s, x - 0.085, x + 0.085, 0.55, 0.74, 1.19, 1.235);
      }
      // the footsteps ahead of the leading axle
      t.sideBox("black", s, 0.03, 0.5, 0.33, 1.22, 1.12, 1.15);
      for (const y of [0.36, 0.83]) t.sideBox("black", s, 0.02, 0.52, y - 0.03, y, 1.13, 1.32);
    }
  });
  m.scope("front", () => {
    // the shovelling plate and the coal door, lockers either side, the handrails
    t.box("inside", TANK[0] - 0.02, TANK[0] + 0.03, 1.5, 2.6, -0.5, 0.5);
    for (const s of [-1, 1]) {
      t.sideBox("inside", s, TANK[0] - 0.12, TANK[0] + 0.01, 1.4, 2.4, 0.62, 1.2);
      m.rod("bright", [t.X(TANK[0] - 0.05), 1.35, s * 1.27], [t.X(TANK[0] - 0.05), 2.75, s * 1.27], 0.018, 6);
    }
    t.box("black", 0.06, 0.24, 0.9, 1.21, -1.0, 1.0);
    t.box("frame", 0, 0.08, 0.86, 1.04, -0.14, 0.14);
  });
  m.scope("rear", () => {
    beam(t, -1, T_BEAM, T_END, "darkSteel");
    const X = (d: number) => t.X(TANK[1] + d);
    // the four lamp irons' brackets, the works plate, the corner rails, the vacuum hose
    for (const [z, y] of [[-0.42, 2.52], [0.42, 2.52], [-0.72, 1.98], [0.72, 1.98]] as const) pipe(m, "black", [[X(0), y, z - 0.14], [X(0.06), y - 0.02, z - 0.12], [X(0.06), y - 0.02, z + 0.12], [X(0), y, z + 0.14]], 0.014, 5);
    const disc = ngon(14, 1, 0, 0, 0);
    m.slab("darkSteel", disc.map(([u, v]): Vec3 => [X(0.012), 2.23 + v * 0.085, u * 0.115]), [0.014, 0, 0]);
    m.slab("bright", disc.map(([u, v]): Vec3 => [X(0.016), 2.23 + v * 0.07, u * 0.1]), [0.01, 0, 0]);
    for (const z of [-0.65, 0.65]) m.rod("black", [X(G + 0.03), 3.03, z - 0.35], [X(G + 0.03), 3.03, z + 0.35], 0.013, 5);
    for (const s of [-1, 1]) {
      m.rod("black", [X(0.05), 1.4, s * 1.25], [X(0.05), 2.66, s * 1.25], 0.017, 6);
      for (const y of [1.42, 2.64]) m.rod("black", [X(-0.02), y, s * 1.25], [X(0.05), y, s * 1.25], 0.014, 5);
    }
    pipe(m, "black", [[X(0.19), 1.0, 0.33], [X(0.19), 1.72, 0.33], [X(0.16), 1.82, 0.33], [X(0.1), 1.8, 0.34]], 0.04, 8);
    for (const s of [-1, 1]) lamp(t, -1, T_BEAM - 0.01, FP - 0.01, s * 1.1);
  });
}

/** The heap in the coal space: its foot, half width and rise. */
const COAL = { x0: 0.77, x1: STEP - 0.33, y: 3.08, half: 1.33, rise: 0.36 };

function tender(): LocoSpec {
  return {
    title: "GWR Castle tender",
    palette: PALETTE,
    heads: [0, T_END],
    beams: { front: false, rear: false },
    coal: COAL,
    gear: { wheels: T_AXLES.map((x) => ({ x, d: TENDER_D, spokes: 12 })), engines: [], cylinderZ: 1.1, reference: 0, wheelMaterial: "wheel" },
    extras: tenderExtras,
  };
}

/** The Castle's engine or tender spec, by the `unit` parameter's value. */
export function gwrCastleSpec(unit: string): LocoSpec {
  return unit === "tender" ? tender() : engine();
}

/** The spec its distant model is drawn from: the same outline in the kit's own shapes. */
export function gwrCastleLodSpec(unit: string): LocoSpec {
  const s = gwrCastleSpec(unit);
  if (unit === "tender") {
    return {
      ...s,
      beams: { front: false, y0: 0.78, y1: FP, length: [0.3, BEAM], half: 1.29 },
      frame: { x0: 0.1, x1: T_BEAM - 0.13, top: T_FOOT - 0.01 },
      prisms: [{ name: "tank", x0: TANK[0], x1: TANK[1], half: [[T_W, T_FOOT], [T_W, FLARE[0]], [F_W, FLARE[1]], [F_W, FLARE[2]]] }],
      coal: { ...COAL, y: FLARE[2] + 0.02, rise: 0.26 },
    };
  }
  const mid = boilerAt(6.4);
  return {
    ...s,
    beams: { rear: false, y0: 0.78, y1: FP, length: [BEAM, 0.3], half: 1.29 },
    boiler: { x0: SMOKEBOX[0], x1: CAB[0], y: mid.y, r: 0.88, smokebox: SMOKEBOX[1] - SMOKEBOX[0] },
    chimney: { x: CHIMNEY.x, top: CHIMNEY.top, r: CHIMNEY.r, mat: "copper" },
    domes: [{ x: BONNET.x, top: BONNET.top, r: 0.22, mat: "brass" }],
    runningBoard: { profile: [[BEAM, FP], [1.3, FP], [1.64, RB], [CAB[0], RB]], half: HALF, valance: 0.1 },
    frame: { x0: 0.62, x1: 12.0, top: 1.12 },
    cab: { x0: CAB[0], x1: CAB[1], half: [[CAB_W, 1.28], [CAB_W, EAVE], [0.95, 3.85]], roofY: EAVE, windows: [{ x0: 10.77, x1: 11.38, y0: 2.62, y1: 3.34 }] },
    gear: { ...s.gear, engines: [] },
  };
}
