// The Stanserhorn CabriO (docs/models/world-cabins.md): the double-deck aerial tram of
// Stans, Switzerland - a tall cabin of dark glass with an open upper deck, hung in a
// white yoke: a tapering beam along each side at mid-height and a deep cross beam ahead
// of the uphill end, on track ropes that run BESIDE the cabin.
//
// Axes as the cabin kit's: metres, the rope along x, the platform side +z, y up, the
// underside at y 0. The uphill end (the cross beam) is +x.
//
// Measured on the photographs in assets/stanserhorn-cabrio/:
// - photo-cabriobahn.jpg (the -z side, uphill left), 163 px/m in the 2.5 x enlargement:
//   5.6 m long; white floor band to 0.5 m; the pillars' feet at x 2.05..2.58 and
//   -1.32..-1.78, leaning in by 0.2 m a metre; the door joint at x 0.25; the CABRIO panel
//   at x -0.7..-2.1; the railing's kink at x 0.4, rising 0.45 m to the uphill corner; four
//   sheaves each side at the uphill end of the yoke, six at the downhill one; the rope
//   3.2 m over the underside, 0.64 of the height.
// - photo-stanserhorn-seilbahn-cabriogondel-2.jpg (the uphill end), 220 px/m in the 3.4 x
//   enlargement: 3.45 m wide, 5.0 m from the floor band to the railing, the dotted fascia
//   2.5..3.2 m up, the lettering's cap line at 0.9 m, the cross beam 0.55 m deep.
// - photo-stanserhorn-cabrio.jpg (from above, the +z side and the uphill end): the upper
//   deck, its stairwell, the uphill windscreen raked back, the yoke's plan.
// The rope stands at 3.45 m, 0.68 of the height, a hand higher than photographed: the
// game's portal pylon has its beam 1.65 m over the rope, and the railing passes under it.
// The real yoke turns about its middle to follow the slope; the game hangs every cabin
// from a level rope, so it is drawn level.

import { MeshBuilder, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block } from "./vehicleParts.ts";
import { bar, disc, roundRect } from "./cableCabins.ts";
import type { CabinSpec } from "./cabinKit.ts";
import { letters, wordWidth } from "./letters.ts";
import { lerp, lodPolygon, LOD_GLASS, LOD_PALETTE, type Table } from "./lodKit.ts";

const PALETTE: Record<string, MaterialSpec> = {
  glass: { color: "#161c21", metallic: 0.3, roughness: 0.08, glass: true },
  upperGlass: { color: "#222b31", metallic: 0.3, roughness: 0.08, glass: true },
  white: { color: "#e6e8ea", metallic: 0.2, roughness: 0.35 },
  fascia: { color: "#474d57", metallic: 0.35, roughness: 0.4 },
  dots: { color: "#c3cad0", metallic: 0.1, roughness: 0.6 },
  frame: { color: "#1b1e22", metallic: 0.25, roughness: 0.5 },
  steel: { color: "#c3c8cc", metallic: 0.4, roughness: 0.35 },
  inside: { color: "#59616a", metallic: 0.3, roughness: 0.5 },
  bench: { color: "#5b2c1f", metallic: 0.05, roughness: 0.7 },
  sheave: { color: "#a4aaae", metallic: 0.4, roughness: 0.4 },
  tread: { color: "#25282b", metallic: 0.1, roughness: 0.8 },
  dark: { color: "#33373d", metallic: 0.3, roughness: 0.5 },
  grey: { color: "#7e868d", metallic: 0.3, roughness: 0.45 },
  deck: { color: "#6d7378", metallic: 0.1, roughness: 0.8 },
  red: { color: "#c5202a", metallic: 0.1, roughness: 0.45 },
  gold: { color: "#e0b338", metallic: 0.15, roughness: 0.45 },
  lettering: { color: "#eef0f1", metallic: 0.1, roughness: 0.5 },
};

// --- the datums ---------------------------------------------------------------------------

/** The track ropes' height and their distance from the middle; the door sill; the uphill railing's top. */
const ROPE = 3.45;
const TRACK = 2.35;
const SILL = 0.45;
const TOP = 5.1;

/**
 * The cabin's envelope as a kit spec, for its datums and ropes alone (`cabinDatums`,
 * `cabinRopes`): the shape itself is drawn below, not by `buildCabin`.
 */
export function cabrioSpec(): CabinSpec {
  const roof = TOP - 1.13;
  return {
    hx: 2.8, hz: 1.75, corner: 0.5, sill: SILL,
    stations: [[0, 0.3, "white"], [0.55, 0, "glass"], [roof, 0.1, "white"], [roof, 0.1, "white"]],
    glass: { y0: 0.55, y1: 2.5 },
    posts: { xs: [], zs: [], mat: "frame" },
    doors: { x: [[-0.95, 2.05]], y1: 3.1, mat: "frame", both: true },
    deck: { rail: 1.1, pitch: 0.8, mat: "steel" },
    hanger: { kind: "side", rope: ROPE, track: TRACK, length: 7.8, sheaves: 10, attach: ROPE },
    palette: PALETTE,
  };
}

// --- the body's surface -------------------------------------------------------------------

/** The uphill end, the downhill end and the side by height: the ends curve in to the upper deck. */
const UPHILL: Table = [[0.55, 2.8], [2.5, 2.74], [3.25, 2.66], [5, 2.05], [5.1, 2.01]];
const DOWNHILL: Table = [[0.55, 2.8], [2.5, 2.76], [3.5, 2.64], [4.15, 2.44], [4.6, 2.2], [5, 2.04]];
const SIDE: Table = [[0.55, 1.75], [2.5, 1.69], [3.25, 1.65], [3.5, 1.63], [5, 1.5]];
const CORNER: Table = [[0.55, 0.42], [3.25, 0.5], [5, 0.42]];
/** The railing's kink: from here it rises to the uphill end. */
const KINK = 0.4;
/** The upper glazing's foot and its top at the downhill part and at the uphill end. */
const DECK_FOOT = 3.25;
const GLASS_TOP: readonly [number, number] = [4.5, 4.93];
const RAIL_TOP: readonly [number, number] = [4.8, TOP - 0.03];
const FLOOR = 3.72;

const SEG = 4;
/** Points of the plan between the corners on each side, uphill first; the uphill pillar and the downhill one hide the first and the third. */
const SIDE_X = [1.85, KINK, -0.7, -1.1] as const;

/** A height that rises from `v[0]` at the kink to `v[1]` at the uphill end. */
const rising = (v: readonly [number, number], x: number): number => v[0] + (v[1] - v[0]) * Math.max(0, Math.min(1, (x - KINK) / (2.05 - KINK)));

/** One plan point of the body: the height comes from the point's place along the cabin. */
type HeightAt = (x: number) => number;

/**
 * The body's outline at a height that may vary along the cabin, `inset` inside the
 * surface: from the +z side's downhill corner round the uphill end and back.
 */
function outline(yAt: HeightAt, inset = 0): Vec3[] {
  const [yu, yd] = [yAt(2), yAt(-2)];
  const out: Vec3[] = [];
  const corner = (end: 1 | -1, side: 1 | -1, back: boolean): void => {
    const y = end > 0 ? yu : yd;
    const hx = lerp(end > 0 ? UPHILL : DOWNHILL, y) - inset;
    const hz = lerp(SIDE, y) - inset;
    const r = Math.max(0.05, lerp(CORNER, y) - inset);
    for (let i = 0; i <= SEG; i++) {
      const a = ((back ? SEG - i : i) / SEG) * (Math.PI / 2); // 0 on the side, 90 degrees on the end
      out.push([end * (hx - r + r * Math.sin(a)), y, side * (hz - r + r * Math.cos(a))]);
    }
  };
  const flank = (side: 1 | -1, xs: readonly number[]): void => {
    for (const x of xs) out.push([x, yAt(x), side * (lerp(SIDE, yAt(x)) - inset)]);
  };
  flank(1, [...SIDE_X].reverse());
  corner(1, 1, false);
  corner(1, -1, true);
  flank(-1, SIDE_X);
  corner(-1, -1, false);
  corner(-1, 1, true);
  return out;
}
const COUNT = 2 * SIDE_X.length + 4 * (SEG + 1);

const mid = (pts: readonly Vec3[]): Vec3 => [0, 1, 2].map((k) => pts.reduce((s, p) => s + p[k]!, 0) / pts.length) as Vec3;

/** Walls between two outlines, facing out (or in), painted by the cell's index. */
function walls(m: MeshBuilder, a: readonly Vec3[], b: readonly Vec3[], mat: string | ((i: number) => string | null), sign = 1): void {
  for (let i = 0; i < COUNT; i++) {
    const j = (i + 1) % COUNT;
    const paint = typeof mat === "string" ? mat : mat(i);
    if (!paint) continue;
    const q = [a[i]!, a[j]!, b[j]!, b[i]!];
    const c = mid(q);
    lodPolygon(m, paint, q, [sign * c[0] * 0.4, 0, sign * c[2]]);
  }
}

/** A flat rim between two outlines at one height, facing up or down. */
function rim(m: MeshBuilder, mat: string, a: readonly Vec3[], b: readonly Vec3[], up: 1 | -1): void {
  for (let i = 0; i < COUNT; i++) {
    const j = (i + 1) % COUNT;
    lodPolygon(m, mat, [a[i]!, a[j]!, b[j]!, b[i]!], [0, up, 0]);
  }
}

const level = (y: number): HeightAt => () => y;

/** A point on the side (`s` +-1) or on an end, `off` proud of the surface. */
const onSide = (s: number, x: number, y: number, off: number): Vec3 => [x, y, s * (lerp(SIDE, y) + off)];
const onEnd = (e: number, z: number, y: number, off: number): Vec3 => [e * (lerp(e > 0 ? UPHILL : DOWNHILL, y) + off), y, z];

/** Flat paint on the side or an end: triangles in (u, y), u the model's x or z. */
type Place = (u: number, y: number, off: number) => Vec3;
const sidePlace = (s: number): Place => (u, y, off) => onSide(s, u, y, off);
const endPlace = (e: number): Place => (u, y, off) => onEnd(e, u, y, off);
const facing = (at: Place): Vec3 => {
  const [a, b] = [at(0, 2, 0), at(0, 2, 1)];
  return [b[0] - a[0], 0, b[2] - a[2]];
};
function strip(m: MeshBuilder, mat: string, at: Place, pts: ReadonlyArray<readonly [number, number]>, off: number): void {
  lodPolygon(m, mat, pts.map(([u, y]) => at(u, y, off)), facing(at));
}
const rect = (m: MeshBuilder, mat: string, at: Place, u0: number, u1: number, y0: number, y1: number, off: number): void =>
  strip(m, mat, at, [[u0, y0], [u1, y0], [u1, y1], [u0, y1]], off);

/** The printed dots: one of twice the photographed pitch stands for four. */
const PITCH = 0.158;
function dots(m: MeshBuilder, at: Place, u0: number, u1: number, y0: number, y1: number, off: number, keep: (u: number, y: number) => boolean = () => true): void {
  const nu = Math.max(1, Math.round((u1 - u0) / PITCH)), ny = Math.max(1, Math.round((y1 - y0) / PITCH));
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nu; i++) {
    const u = u0 + ((u1 - u0) * i) / nu, y = y0 + ((y1 - y0) * j) / ny, r = 0.03;
    if (keep(u, y)) strip(m, "dots", at, [[u - r, y], [u, y - r], [u + r, y], [u, y + r]], off);
  }
}

/** The STANSERHORN badge over the CABRIO wordmark, centred at u; `flip` when the reader's right is -u. */
function wordmark(m: MeshBuilder, at: Place, u: number, y: number, h: number, flip: boolean, off: number): void {
  const style = { width: 0.86, weight: 0.13, gap: 0.2 };
  // the C and the O stand taller than the letters between them
  const runs = [["C", h * 1.25], ["ABRI", h], ["O", h * 1.25]] as const;
  const gap = h * style.gap;
  let cu = -(runs.reduce((n, [t, k]) => n + wordWidth(t, k, style), 0) + 2 * gap) / 2;
  for (const [t, k] of runs) {
    const tri = letters(t, flip ? u - cu : u + cu, y + (t === "O" ? h * 0.1 : 0), k, flip, style);
    m.facets("lettering", tri.map(([a, b]) => at(a, b, off)), facing(at));
    cu += wordWidth(t, k, style) + gap;
  }
  const b0 = y + h * 1.45, b1 = b0 + h * 0.5, half = h * 1.3;
  rect(m, "red", at, u - half, u + half, b0, b1, off);
  rect(m, "lettering", at, u - half * 0.84, u + half * 0.84, b0 + h * 0.18, b1 - h * 0.16, off + 0.004);
  const arc: Array<[number, number]> = [];
  for (let i = 0; i <= 8; i++) arc.push([u + h * 0.72 * Math.cos((i / 8) * Math.PI), b1 + 0.004 + h * 0.52 * Math.sin((i / 8) * Math.PI)]);
  strip(m, "gold", at, arc, off);
}

// --- the cabin ----------------------------------------------------------------------------

/** The white pillars, [y, uphill edge, downhill edge] in x: feet on the floor band, leaning in to the yoke. */
const PILLARS: ReadonlyArray<ReadonlyArray<readonly [number, number, number]>> = [
  [[0.5, 2.56, 2.04], [1.4, 2.4, 1.92], [2.5, 2.18, 1.72], [3.25, 2.02, 1.52], [3.42, 1.98, 1.42]],
  [[0.5, -1.32, -1.8], [1.4, -1.17, -1.56], [2.5, -0.97, -1.31], [3.25, -0.8, -1.16], [3.42, -0.7, -1.12]],
];
const edge = (k: number, e: 1 | 2, y: number): number => lerp(PILLARS[k]!.map((r) => [r[0], r[e]] as const), y);

function shellBody(m: MeshBuilder): void {
  m.scope("underframe", () => {
    // the dark box under the floor, in from the edge all round
    const r = roundRect(1.95, 1.3, 0.3, 3);
    const lower: Ring = r.map(([x, z]) => [x * 0.94, z * 0.92]);
    m.cap("dark", lower, 0, false);
    m.loft("dark", lower, 0, r, 0.24, false);
  });
  m.scope("floor band", () => {
    const rows = ([[0.2, 0.3], [0.25, 0.14], [0.36, 0.03], [0.55, -0.02]] as const).map(([y, d]) => outline(level(y), d));
    lodPolygon(m, "white", rows[0]!, [0, -1, 0]);
    for (let i = 0; i + 1 < rows.length; i++) walls(m, rows[i]!, rows[i + 1]!, "white");
    rim(m, "white", rows[3]!, outline(level(0.55), 0.03), 1);
  });
  m.scope("lower deck", () => {
    const rows = [0.55, 2.5, DECK_FOOT].map((y) => outline(level(y), y < 0.6 ? 0.03 : 0));
    walls(m, rows[0]!, rows[1]!, "glass");
    // between the pillars the glass runs on up behind the yoke; outside them the fascia hides the upper floor
    const n = SIDE_X.length;
    const door = (i: number): boolean => i < n - 1 || (i >= n + 2 * (SEG + 1) && i < 2 * n - 1 + 2 * (SEG + 1));
    walls(m, rows[1]!, rows[2]!, (i) => (door(i) ? "glass" : "fascia"));
  });
  m.scope("fascia", () => {
    // the uphill end's fascia stands proud of the windscreen, with its lip over it, round to the pillars
    const n = SIDE_X.length, last = n + 2 * (SEG + 1);
    const ends = (i: number): boolean => i >= n - 1 && i < last;
    const [a, b] = [outline(level(2.47), -0.05), outline(level(DECK_FOOT - 0.02), -0.035)];
    const [a0, b0] = [outline(level(2.47), 0), outline(level(DECK_FOOT - 0.02), 0)];
    walls(m, a, b, (i) => (ends(i) ? "fascia" : null));
    for (let i = n - 1; i < last; i++) {
      lodPolygon(m, "fascia", [a[i]!, a[i + 1]!, a0[i + 1]!, a0[i]!], [0, -1, 0]);
      lodPolygon(m, "fascia", [b[i]!, b[i + 1]!, b0[i + 1]!, b0[i]!], [0, 1, 0]);
    }
  });
}

function pillars(m: MeshBuilder): void {
  for (const s of [1, -1]) m.scope(s > 0 ? "right frame" : "left frame", () => {
    const at = sidePlace(s);
    for (const rows of PILLARS) {
      for (let i = 0; i + 1 < rows.length; i++) {
        const [y0, u0, d0] = rows[i]!, [y1, u1, d1] = rows[i + 1]!;
        strip(m, "white", at, [[d0, y0], [u0, y0], [u1, y1], [d1, y1]], 0.055);
        for (const [x0, x1, n] of [[u0, u1, 1], [d0, d1, -1]] as const) {
          lodPolygon(m, "white", [at(x0, y0, 0.055), at(x1, y1, 0.055), at(x1, y1, -0.05), at(x0, y0, -0.05)], [n, 0, 0]);
        }
      }
      // the pillar's foot runs into the floor band, its head is closed over
      const [y1, u1, d1] = rows[rows.length - 1]!;
      lodPolygon(m, "white", [at(u1, y1, 0.055), at(d1, y1, 0.055), at(d1, y1, -0.05), at(u1, y1, -0.05)], [0, 1, 0]);
      const [y0, u0, d0] = rows[0]!;
      lodPolygon(m, "white", [at(u0, y0, 0.055), at(d0, y0, 0.055), at(d0, y0, -0.05), at(u0, y0, -0.05)], [0, -1, 0]);
    }
    // the head bar between the pillars, its corners filled as the photographed arch
    const [hu, hd] = [edge(0, 2, 3.2), edge(1, 1, 3.2)];
    const bar3 = (pts: ReadonlyArray<readonly [number, number]>): void => {
      const f = pts.map(([u, y]) => at(u, y, 0.045));
      lodPolygon(m, "white", f, [0, 0, s]);
      for (let i = 0; i < pts.length; i++) {
        const j = (i + 1) % pts.length;
        const c = mid(f), e = mid([f[i]!, f[j]!]);
        lodPolygon(m, "white", [f[i]!, f[j]!, at(...pts[j]!, -0.05), at(...pts[i]!, -0.05)], [e[0] - c[0], e[1] - c[1], 0]);
      }
    };
    bar3([[hd - 0.05, 3.24], [hu + 0.05, 3.24], [hu + 0.05, 3.4], [hd - 0.05, 3.4]]);
    bar3([[hu - 0.42, 3.235], [edge(0, 2, 2.82) + 0.04, 2.82], [hu + 0.04, 3.235]]);
    bar3([[hd + 0.36, 3.235], [hd - 0.04, 3.235], [edge(1, 1, 2.85) - 0.04, 2.85]]);
  });
}

function doors(m: MeshBuilder): void {
  for (const s of [1, -1]) m.scope(s > 0 ? "right doors" : "left doors", () => {
    const at = sidePlace(s);
    // the leaves' joint in the glass, the sliding leaf's gap up the uphill pillar and along the floor
    rect(m, "frame", at, 0.22, 0.28, 0.56, 2.5, 0.006);
    rect(m, "frame", at, 0.22, 0.28, 2.5, 3.24, 0.006);
    strip(m, "frame", at, [[2.31, 0.56], [2.335, 0.56], [2.2, 1.4], [2.175, 1.4]], 0.06);
    strip(m, "frame", at, [[2.175, 1.4], [2.2, 1.4], [1.985, 2.5], [1.96, 2.5]], 0.06);
    rect(m, "frame", at, 0.25, 2.33, 0.5, 0.535, 0.06);
    // the glazing's black border inside the pillars
    for (const [k, e, d] of [[0, 2, -0.06], [1, 1, 0.06], [0, 1, 0.05], [1, 2, -0.06]] as const) {
      strip(m, "frame", at, [[edge(k, e, 0.56), 0.56], [edge(k, e, 0.56) + d, 0.56], [edge(k, e, 2.5) + d, 2.5], [edge(k, e, 2.5), 2.5]], 0.004);
    }
    // the sill plate the passengers step over
    const z = s * (lerp(SIDE, 0.55) + 0.01);
    block(m, "steel", -0.95, 2.05, SILL - 0.035, SILL, Math.min(z, z + s * 0.09), Math.max(z, z + s * 0.09));
    // the handrails behind the glass
    for (const y of [1.72, 1.6, 1.12]) for (const [x0, x1] of [[edge(0, 2, y) - 0.08, 0.3], [0.2, edge(1, 1, y) + 0.08], [edge(1, 2, y) - 0.08, -2.3]] as const) {
      rect(m, "inside", at, x1, x0, y - 0.016, y + 0.016, 0.003);
    }
  });
}

function print(m: MeshBuilder): void {
  m.scope("printed dots", () => {
    for (const s of [1, -1]) {
      const at = sidePlace(s);
      const inDoor = (u: number, y: number): boolean => u < edge(0, 2, y) - 0.09 && u > edge(1, 1, y) + 0.09 && Math.abs(u - 0.25) > 0.06;
      dots(m, at, -1.15, 1.9, 0.64, 1.06, 0.008, inDoor);
      dots(m, at, -0.75, 1.55, 2.6, 3.02, 0.008, (u, y) => inDoor(u, y) && u < edge(0, 2, y) - 0.12 - Math.max(0, y - 2.75) && u > edge(1, 1, y) + 0.12 + Math.max(0, y - 2.8));
      const tail = (u: number, y: number): boolean => u < edge(1, 2, y) - 0.09;
      dots(m, at, -2.33, -1.5, 0.64, 1.06, 0.008, tail);
      dots(m, at, -2.2, -1.22, 2.58, 3.18, 0.008, tail);
      dots(m, at, -2.05, -0.8, 3.33, 3.47, 0.008);
    }
    for (const e of [1, -1]) {
      const at = endPlace(e), off = e > 0 ? 0.06 : 0.008;
      dots(m, at, -1.12, 1.12, 2.58, 3.14, off);
      dots(m, at, -1.26, 1.26, 0.62, 0.9, 0.008, (u, y) => e < 0 || Math.abs(u) > 0.75 || y < 0.64);
      dots(m, at, -1.12, 1.12, 2.2, 2.34, 0.008);
      if (e < 0) dots(m, at, -1.12, 1.12, 3.3, 3.44, 0.008);
    }
    // the fascia's rounded corners
    for (const s of [1, -1]) for (const k of [1, 2, 3]) {
      const a = (k / 4) * (Math.PI / 2);
      for (let j = 0; j < 5; j++) {
        const y = 2.58 + j * 0.14, r = lerp(CORNER, y) + 0.05, n: Vec3 = [Math.sin(a), 0, s * Math.cos(a)];
        const c: Vec3 = [lerp(UPHILL, y) - lerp(CORNER, y) + r * n[0], y, s * (lerp(SIDE, y) - lerp(CORNER, y)) + r * n[2]];
        const t: Vec3 = [s * Math.cos(a) * 0.024, 0, -Math.sin(a) * 0.024];
        lodPolygon(m, "dots", [[c[0] - t[0], y, c[2] - t[2]], [c[0], y - 0.024, c[2]], [c[0] + t[0], y, c[2] + t[2]], [c[0], y + 0.024, c[2]]], n);
      }
    }
  });
  m.scope("ends", () => {
    for (const e of [1, -1]) {
      const at = endPlace(e);
      // seen through the windscreen: the bench and the handrails; the windscreen's side joints
      rect(m, "bench", at, -1.2, 1.2, 1.0, 1.2, 0.003);
      for (const y of [1.72, 1.6, 1.26]) rect(m, "inside", at, -1.25, 1.25, y - 0.016, y + 0.016, 0.003);
      for (const z of [-1.27, 1.27]) rect(m, "frame", at, z - 0.02, z + 0.02, 0.56, 2.44, 0.006);
    }
    wordmark(m, endPlace(1), 0, 0.66, 0.22, true, 0.012);
  });
  m.scope("side wordmarks", () => {
    wordmark(m, sidePlace(1), -1.4, 3.97, 0.175, false, 0.012);
    wordmark(m, sidePlace(-1), -1.4, 3.97, 0.175, true, 0.012);
  });
}

function upperDeck(m: MeshBuilder): void {
  const between = (t: number): HeightAt => (x) => DECK_FOOT + t * (rising(GLASS_TOP, x) - DECK_FOOT);
  const outer = [0, 0.2, 0.72, 1].map((t) => outline(between(t)));
  m.scope("glazing", () => {
    for (let i = 0; i + 1 < outer.length; i++) walls(m, outer[i]!, outer[i + 1]!, i === 0 ? "frame" : "upperGlass");
    const top = outer[outer.length - 1]!, inTop = outline(between(1), 0.05);
    rim(m, "frame", top, inTop, 1);
    const knee = outline(between(0.72), 0.05), foot = outline(level(FLOOR), 0.05);
    walls(m, knee, inTop, "upperGlass", -1);
    walls(m, foot, knee, "upperGlass", -1);
  });
  m.scope("floor", () => {
    // the floor round the stairwell: each edge of the plan stitched to its quadrant's corner
    const foot = outline(level(FLOOR), 0.05);
    const [w0, w1, wz] = [-1.05, 0.75, 0.42];
    const quarter = (p: Vec3): number => (p[0] > (w0 + w1) / 2 ? (p[2] > 0 ? 0 : 1) : p[2] > 0 ? 3 : 2);
    const well = ([[w1, wz], [w1, -wz], [w0, -wz], [w0, wz]] as const).map(([x, z]): Vec3 => [x, FLOOR, z]);
    for (let i = 0; i < COUNT; i++) {
      const [p, q] = [foot[i]!, foot[(i + 1) % COUNT]!], [a, b] = [quarter(p), quarter(q)];
      lodPolygon(m, "deck", [p, q, well[a]!], [0, 1, 0]);
      if (a !== b) lodPolygon(m, "deck", [q, well[a]!, well[b]!], [0, 1, 0]);
    }
    const y1 = FLOOR - 0.85;
    well.forEach((p, i) => {
      const q = well[(i + 1) % 4]!;
      const c = mid([p, q]);
      lodPolygon(m, "frame", [p, q, [q[0], y1, q[2]], [p[0], y1, p[2]]], [(w0 + w1) / 2 - c[0], 0, -c[2]]);
    });
    lodPolygon(m, "frame", well.map((p): Vec3 => [p[0], y1, p[2]]), [0, 1, 0]);
    for (let i = 0; i < 4; i++) block(m, "inside", w0 + 0.05 + i * 0.4, w0 + 0.4 + i * 0.4, FLOOR - 0.24 - i * 0.18, FLOOR - 0.2 - i * 0.18, -wz + 0.03, wz - 0.03);
  });
  m.scope("stair railing", () => {
    // round the well's downhill end and along both sides, open uphill
    const pts: Array<[number, number]> = [[0.75, 0.52], [-0.85, 0.52], [-1.22, 0.36], [-1.38, 0], [-1.22, -0.36], [-0.85, -0.52], [0.75, -0.52]];
    for (const [y, r] of [[FLOOR + 0.92, 0.024], [FLOOR + 0.5, 0.016]] as const) {
      for (let i = 0; i + 1 < pts.length; i++) bar(m, "steel", [pts[i]![0], y, pts[i]![1]], [pts[i + 1]![0], y, pts[i + 1]![1]], r, 4);
    }
    for (const i of [0, 1, 3, 5, 6]) bar(m, "steel", [pts[i]![0], FLOOR - 0.01, pts[i]![1]], [pts[i]![0], FLOOR + 0.93, pts[i]![1]], 0.02, 4);
  });
  m.scope("railing", () => {
    const rail = (yAt: HeightAt, r: number, n: number, inset: number): void => {
      // one straight tube from the kink to each corner, the corner in two bends
      const kept = outline(yAt, inset).filter((p, i) => {
        const c = (i - SIDE_X.length + 2 * COUNT) % (SEG + 1 + SEG + 1 + SIDE_X.length);
        return c >= 2 * (SEG + 1) ? Math.abs(p[0] - KINK) < 1e-9 : c % 2 === (c > SEG ? 1 : 0);
      });
      kept.forEach((p, i) => bar(m, "steel", p, kept[(i + 1) % kept.length]!, r, n));
    };
    const topRail: HeightAt = (x) => rising(RAIL_TOP, x);
    rail(topRail, 0.03, 6, 0.02);
    rail((x) => rising([4.63, 4.98], x), 0.018, 3, 0.02);
    // the posts: at every panel joint, from the glazing's foot to the rail
    const post = (at: (y: number) => Vec3, y0: number, y1: number): void => bar(m, "frame", at(y0), at(y1), 0.03, 4);
    for (const s of [1, -1]) {
      for (const x of [1.45, KINK, -0.68]) {
        const [g, t] = [rising(GLASS_TOP, x), rising(RAIL_TOP, x)];
        post((y) => onSide(s, x, y, 0.004), DECK_FOOT + 0.05, g);
        bar(m, "steel", onSide(s, x, g - 0.02, -0.02), onSide(s, x, t, -0.02), 0.018, 4);
      }
      for (const e of [1, -1]) {
        const z = 0.98 * s, k = e > 0 ? 1 : 0;
        const brk = e > 0 ? [DECK_FOOT + 0.05, GLASS_TOP[1]] : [DECK_FOOT + 0.05, 3.5, 4.15, GLASS_TOP[0]];
        for (let i = 0; i + 1 < brk.length; i++) post((y) => onEnd(e, z, y, 0.004), brk[i]!, brk[i + 1]!);
        bar(m, "steel", onEnd(e, z, GLASS_TOP[k]! - 0.02, -0.02), onEnd(e, z, RAIL_TOP[k]!, -0.02), 0.018, 4);
      }
    }
    post((y) => onEnd(1, 0, y, 0.004), DECK_FOOT + 0.05, GLASS_TOP[1]);
    // the handrail inside, seen over the glass
    for (const s of [1, -1]) bar(m, "steel", [1.6, 4.3, s * 1.4], [-1.9, 4.3, s * 1.4], 0.016, 4);
  });
}

// --- the yoke -----------------------------------------------------------------------------

/** A closed run of white box girder through cross-sections (each a ring of points in one order). */
function girder(m: MeshBuilder, mat: string, rings: readonly (readonly Vec3[])[]): void {
  const n = rings[0]!.length;
  for (let k = 0; k + 1 < rings.length; k++) {
    const [a, b] = [rings[k]!, rings[k + 1]!];
    const axis = mid([...a, ...b]);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, q = [a[i]!, a[j]!, b[j]!, b[i]!], c = mid(q);
      lodPolygon(m, mat, q, [c[0] - axis[0], c[1] - axis[1], c[2] - axis[2]]);
    }
  }
  for (const [e, o] of [[0, 1], [rings.length - 1, rings.length - 2]] as const) {
    const [c, d] = [mid(rings[e]!), mid(rings[o]!)];
    lodPolygon(m, mat, rings[e]!, [c[0] - d[0], c[1] - d[1], c[2] - d[2]]);
  }
}

const BEAM = ROPE + 0.02;
/** The side beam, [x, underside, top, half thickness], downhill end first: deep uphill, tapering to the downhill sheaves. */
const SIDE_BEAM: ReadonlyArray<readonly [number, number, number, number]> = [
  [-2.35, BEAM + 0.1, BEAM + 0.26, 0.06], [-1.35, BEAM, BEAM + 0.32, 0.11], [-0.6, BEAM, BEAM + 0.42, 0.13], [0.5, BEAM, BEAM + 0.56, 0.14], [2.2, BEAM, BEAM + 0.7, 0.14], [3.62, BEAM, BEAM + 0.68, 0.14],
];
const BEAM_Z = 1.96;

/** A flat round face across the rope: a sheave's web, a lightening hole. */
function face(m: MeshBuilder, mat: string, x: number, y: number, r: number, z: number, n: number, sides: number): void {
  lodPolygon(m, mat, Array.from({ length: sides }, (_, i): Vec3 => [x + r * Math.cos((i / sides) * 2 * Math.PI), y + r * Math.sin((i / sides) * 2 * Math.PI), z]), [0, 0, n]);
}

function sheaves(m: MeshBuilder, s: number, xs: readonly number[], r: number): void {
  const y = ROPE + 0.035 + r - 0.02, z = s * TRACK;
  const span = (a: number, b: number): [number, number] => [Math.min(z + s * a, z + s * b), Math.max(z + s * a, z + s * b)];
  for (const x of xs) m.scope(`sheave ${x}`, () => {
    disc(m, "tread", "z", x, y, r, ...span(-0.05, 0.05), 14);
    // the web on each face, a dark groove round the boss, the axle's end
    for (const k of [1, -1]) face(m, "sheave", x, y, r - 0.03, s * (TRACK + k * 0.056), s * k, 14);
    face(m, "tread", x, y, r * 0.42, z + s * 0.061, s, 10);
    disc(m, "sheave", "z", x, y, 0.06, ...span(0.052, 0.115), 6);
  });
}

/** A silver rocker plate on the sheaves' outer face, its holes and pins dark: a convex outline in (x, y). */
function rocker(m: MeshBuilder, s: number, pts: ReadonlyArray<readonly [number, number]>, holes: ReadonlyArray<readonly [number, number, number]>, at: number): void {
  m.slab("steel", pts.map(([x, y]): Vec3 => [x, y, s * (TRACK + at + 0.015)]), [0, 0, -s * 0.03]);
  for (const [x, y, r] of holes) face(m, "tread", x, y, r, s * (TRACK + at + 0.019), s, 8);
}

/** The bolted flange of a pin: a ring of small dark bolts on a face. */
function bolts(m: MeshBuilder, at: (u: number, v: number) => Vec3, n: Vec3, r: number): void {
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * 2 * Math.PI, [u, v] = [r * Math.cos(a), r * Math.sin(a)], q = 0.018;
    lodPolygon(m, "tread", [at(u - q, v - q), at(u + q, v - q), at(u + q, v + q), at(u - q, v + q)], n);
  }
}

function yoke(m: MeshBuilder): void {
  for (const s of [1, -1]) m.scope(s > 0 ? "right beam" : "left beam", () => {
    const box = (z0: number, z1: number, x0: number, x1: number, y0: number, y1: number, mat: string): void => block(m, mat, x0, x1, y0, y1, Math.min(s * z0, s * z1), Math.max(s * z0, s * z1));
    m.scope("girder", () => {
      girder(m, "white", SIDE_BEAM.map(([x, y0, y1, h]): Vec3[] => [
        [x, y0, s * (BEAM_Z - h)], [x, y0, s * (BEAM_Z + h)], [x, y1 - 0.06, s * (BEAM_Z + h)], [x, y1, s * (BEAM_Z + h - 0.06)], [x, y1, s * (BEAM_Z - h)],
      ]));
      // the dark flange and the bright rope guide along its foot
      box(BEAM_Z - 0.12, BEAM_Z + 0.17, -1.45, 2.6, BEAM - 0.07, BEAM + 0.01, "dark");
      box(BEAM_Z - 0.02, BEAM_Z + 0.12, -0.9, 2.3, BEAM - 0.13, BEAM - 0.06, "steel");
    });
    m.scope("fittings", () => {
      const face = s * (BEAM_Z + 0.142);
      bolts(m, (u, v) => [-0.35 + u, BEAM + 0.22 + v, face], [0, 0, s], 0.1);
      box(BEAM_Z + 0.12, BEAM_Z + 0.21, 0.02, 0.32, BEAM + 0.16, BEAM + 0.34, "grey");
      box(BEAM_Z + 0.12, BEAM_Z + 0.18, 0.08, 0.2, BEAM + 0.34, BEAM + 0.42, "red");
      box(BEAM_Z + 0.12, BEAM_Z + 0.17, -0.14, -0.04, BEAM + 0.12, BEAM + 0.26, "tread");
      box(BEAM_Z + 0.13, BEAM_Z + 0.16, 1.9, 2.3, BEAM + 0.1, BEAM + 0.2, "grey");
    });
    m.scope("pivot", () => {
      // the bearing under the beam the cabin swings on, its bracket and the levelling cylinder over it
      disc(m, "dark", "z", 0.45, BEAM + 0.02, 0.3, Math.min(s * 1.6, s * (BEAM_Z - 0.1)), Math.max(s * 1.6, s * (BEAM_Z - 0.1)), 16);
      m.prism("dark", roundRect(0.17, 0.17, 0.12, 2).map(([x, z]): [number, number] => [x + 0.45, z + s * 1.93]), 2.86, BEAM - 0.05);
      m.cap("dark", roundRect(0.17, 0.17, 0.12, 2).map(([x, z]): [number, number] => [x + 0.45, z + s * 1.93]), 2.86, false);
      box(1.62, 1.84, 0.2, 0.7, 2.95, 3.38, "dark");
      disc(m, "grey", "x", s * 1.76, BEAM + 0.42, 0.09, -1.5, 0.35, 10);
      box(1.6, 1.84, -1.62, -1.36, BEAM + 0.3, BEAM + 0.52, "dark");
      box(1.6, 1.84, 0.2, 0.46, BEAM + 0.3, BEAM + 0.5, "dark");
    });
    m.scope("uphill rocker", () => {
      sheaves(m, s, [4.4, 3.95, 3.15, 2.7], 0.24);
      const y = ROPE + 0.25;
      for (const c of [4.175, 2.925]) rocker(m, s, [[c - 0.34, y - 0.06], [c - 0.26, y - 0.15], [c + 0.26, y - 0.15], [c + 0.34, y - 0.06], [c + 0.3, y + 0.05], [c - 0.3, y + 0.05]], [], 0.08);
      rocker(m, s, [[2.8, y - 0.03], [2.95, y - 0.14], [4.15, y - 0.14], [4.3, y - 0.03], [3.85, y + 0.17], [3.25, y + 0.17]], [[3.0, y - 0.02, 0.045], [3.32, y + 0.02, 0.055], [3.55, y + 0.03, 0.055], [3.8, y + 0.02, 0.055], [4.12, y - 0.02, 0.045]], 0.12);
      disc(m, "dark", "z", 3.55, y + 0.03, 0.09, Math.min(s * 2.08, s * 2.24), Math.max(s * 2.08, s * 2.24), 12);
    });
    m.scope("downhill rocker", () => {
      sheaves(m, s, [-1.52, -1.92, -2.32, -2.82, -3.22, -3.62], 0.19);
      const y = ROPE + 0.2;
      for (const c of [-1.92, -3.22]) rocker(m, s, [[c - 0.44, y - 0.03], [c - 0.36, y - 0.12], [c + 0.36, y - 0.12], [c + 0.44, y - 0.03], [c + 0.2, y + 0.1], [c - 0.2, y + 0.1]], [[c - 0.2, y - 0.02, 0.04], [c + 0.2, y - 0.02, 0.04]], 0.08);
      rocker(m, s, [[-3.3, y - 0.02], [-3.15, y - 0.13], [-2.0, y - 0.13], [-1.85, y - 0.02], [-2.3, y + 0.14], [-2.85, y + 0.14]], [[-3.0, y - 0.02, 0.05], [-2.57, y + 0.01, 0.075], [-2.15, y - 0.02, 0.05]], 0.12);
      disc(m, "dark", "z", -2.25, y + 0.02, 0.07, Math.min(s * 1.98, s * 2.24), Math.max(s * 1.98, s * 2.24), 10);
      // the guide box under the rope
      box(2.12, 2.42, -2.55, -2.0, ROPE - 0.36, ROPE - 0.12, "dark");
      box(1.92, 2.16, -2.45, -2.1, ROPE - 0.3, ROPE + 0.18, "dark");
    });
    m.scope("haul rope anchorage", () => {
      // the drum the haul rope's end is wound on, under the cross beam's end
      for (const [y0, y1, r, mat] of [[3.06, 3.14, 0.36, "steel"], [3.14, 3.3, 0.31, "grey"], [3.3, 3.38, 0.36, "steel"]] as const) {
        const ring = Array.from({ length: 16 }, (_, i): [number, number] => [3.3 + r * Math.cos((i / 8) * Math.PI), s * 1.72 - r * Math.sin((i / 8) * Math.PI)]);
        m.prism(mat, ring, y0, y1);
        m.cap(mat, ring, y0, false);
      }
      box(1.6, 1.84, 3.18, 3.42, 3.36, BEAM + 0.04, "dark");
      box(2.12, 2.42, 3.1, 3.9, ROPE - 0.42, ROPE - 0.1, "dark");
      box(1.95, 2.2, 3.3, 3.6, ROPE - 0.36, ROPE + 0.06, "dark");
    });
  });
  m.scope("cross beam", () => {
    // [z, underside, top]: deep at the ends, arched over the middle
    const [x0, x1] = [2.98, 3.62];
    const cut = ([z, y0, y1]: readonly [number, number, number]): Vec3[] => [[x0, y0, z], [x1, y0, z], [x1, y1 - 0.08, z], [x1 - 0.08, y1, z], [x0, y1, z]];
    const half: ReadonlyArray<readonly [number, number, number]> = [[2.02, BEAM + 0.03, BEAM + 0.62], [1.3, BEAM + 0.03, BEAM + 0.66], [0.6, BEAM + 0.14, BEAM + 0.72]];
    girder(m, "white", [...half.map(cut), ...[...half].reverse().map(([z, a, b]) => cut([-z, a, b]))]);
    const front = x1 + 0.004;
    bolts(m, (u, v) => [front, BEAM + 0.43 + v, u], [1, 0, 0], 0.13);
    lodPolygon(m, "tread", [0, 1, 2, 3, 4, 5].map((i): Vec3 => [front, BEAM + 0.43 + 0.035 * Math.sin((i * Math.PI) / 3), 0.035 * Math.cos((i * Math.PI) / 3)]), [1, 0, 0]);
    for (const s of [1, -1]) {
      const box = (z0: number, z1: number, xa: number, xb: number, y0: number, y1: number, mat: string): void => block(m, mat, xa, xb, y0, y1, Math.min(s * z0, s * z1), Math.max(s * z0, s * z1));
      // the end plate, peaked over the beam; the corner gusset into the side beam
      m.slab("white", ([[3.0, BEAM - 0.02], [3.74, BEAM - 0.02], [3.74, BEAM + 0.5], [3.62, BEAM + 0.76], [3.5, BEAM + 0.76], [3.0, BEAM + 0.6]] as const).map(([x, y]): Vec3 => [x, y, s * 2.16]), [0, 0, -s * 0.07]);
      m.slab("white", ([[2.35, 1.84], [2.99, 1.84], [2.99, 1.2]] as const).map(([x, z]): Vec3 => [x, BEAM + 0.58, s * z]), [0, -0.52, 0]);
      // on the face: the lamp boxes with their cables, a bump stop on the beam, a handle
      for (const y of [0.16, 0.38]) box(0.7, 0.98, 3.6, 3.71, BEAM + y, BEAM + y + 0.17, "grey");
      bar(m, "tread", [3.65, BEAM + 0.5, s * 0.72], [3.65, BEAM + 0.5, s * 0.6], 0.016, 4);
      bar(m, "tread", [3.65, BEAM + 0.51, s * 0.6], [3.65, BEAM + 0.16, s * 0.56], 0.016, 4);
      box(1.02, 1.32, 3.1, 3.5, BEAM + 0.76, BEAM + 0.88, "white");
      box(1.08, 1.26, 3.16, 3.44, BEAM + 0.62, BEAM + 0.77, "tread");
      box(1.16, 1.19, 3.6, 3.66, BEAM + 0.22, BEAM + 0.42, "tread");
      box(1.55, 1.95, 3.1, 3.4, BEAM + 0.62, BEAM + 0.68, "steel");
      // clamps of the rope pipe under it
      for (const z of [1.0, 1.55]) box(z - 0.04, z + 0.04, 3.4, 3.58, 3.28, BEAM + 0.05, "steel");
    }
    bar(m, "steel", [3.49, 3.36, -2.0], [3.49, 3.36, 2.0], 0.05, 6);
  });
}

/** The Stanserhorn CabriO at full detail. */
export function stanserhornCabrio(): MeshBuilder {
  const m = new MeshBuilder(PALETTE);
  m.scope("cabin", () => { shellBody(m); pillars(m); doors(m); print(m); });
  m.scope("upper deck", () => upperDeck(m));
  m.scope("yoke", () => yoke(m));
  return m;
}

/**
 * From afar (100 triangles): the glass body between the floor band and the open deck,
 * the white pillars, the yoke and its sheaves as one dark block an end.
 */
export function stanserhornCabrioLod(): MeshBuilder {
  const m = new MeshBuilder({ ...LOD_PALETTE, ...PALETTE });
  m.scope("body", () => {
    const at = (y: number, yu = y): Vec3[] => {
      const [u, d, zu, zd] = [lerp(UPHILL, yu), lerp(DOWNHILL, y), lerp(SIDE, yu), lerp(SIDE, y)];
      return [[u, yu, -zu], [u, yu, zu], [-d, y, zd], [-d, y, -zd]];
    };
    const rows: Array<[Vec3[], string]> = [[at(0).map(([x, y, z]): Vec3 => [x * 0.75, y, z * 0.8]), "white"], [at(0.55), LOD_GLASS], [at(2.5), "fascia"], [at(3.25), LOD_GLASS], [at(4.8, TOP), "deck"]];
    lodPolygon(m, "dark", rows[0]![0], [0, -1, 0]);
    for (let i = 0; i + 1 < rows.length; i++) for (let k = 0; k < 4; k++) {
      const [a, b] = [rows[i]![0], rows[i + 1]![0]], j = (k + 1) % 4, q = [a[k]!, a[j]!, b[j]!, b[k]!], c = mid(q);
      lodPolygon(m, rows[i]![1], q, k % 2 ? [0, 0, c[2]] : [c[0], 0, 0]);
    }
    lodPolygon(m, "deck", rows[4]![0], [0, 1, 0]);
    for (const s of [1, -1]) for (const p of PILLARS) {
      const [a, b] = [p[0]!, p[3]!];
      lodPolygon(m, "white", [onSide(s, a[1], 0.55, 0.05), onSide(s, a[2], 0.55, 0.05), onSide(s, b[2], b[0], 0.05), onSide(s, b[1], b[0], 0.05)], [0, 0, s]);
    }
  });
  m.scope("yoke", () => {
    for (const s of [1, -1]) {
      const [zi, zo] = [s * 1.84, s * 2.12];
      const sec: ReadonlyArray<readonly [number, number]> = [[-1.4, BEAM], [3.62, BEAM], [3.62, BEAM + 0.7], [-1.4, BEAM + 0.32]];
      lodPolygon(m, "white", sec.map(([x, y]): Vec3 => [x, y, zo]), [0, 0, s]);
      lodPolygon(m, "white", [[-1.4, BEAM + 0.32, zi], [-1.4, BEAM + 0.32, zo], [3.62, BEAM + 0.7, zo], [3.62, BEAM + 0.7, zi]], [0, 1, 0]);
      lodPolygon(m, "white", [[-1.4, BEAM, zi], [-1.4, BEAM, zo], [3.62, BEAM, zo], [3.62, BEAM, zi]], [0, -1, 0]);
      for (const [x0, x1, h] of [[2.5, 4.62, 0.46], [-3.8, -1.34, 0.38]] as const) {
        const [z0, z1] = [s * 2.22, s * 2.44], y0 = ROPE + 0.02, y1 = y0 + h;
        lodPolygon(m, "grey", [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, s]);
        lodPolygon(m, "grey", [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [0, 1, 0]);
        lodPolygon(m, "grey", [[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]], [1, 0, 0]);
      }
    }
    const [y0, y1, z] = [BEAM + 0.03, BEAM + 0.69, 1.84];
    lodPolygon(m, "white", [[3.62, y0, -2.12], [3.62, y0, 2.12], [3.62, y1, 2.12], [3.62, y1, -2.12]], [1, 0, 0]);
    lodPolygon(m, "white", [[2.98, y0, -z], [2.98, y0, z], [2.98, y1, z], [2.98, y1, -z]], [-1, 0, 0]);
    for (const [y, n] of [[y0, -1], [y1, 1]] as const) lodPolygon(m, "white", [[2.98, y, -z], [2.98, y, z], [3.62, y, z], [3.62, y, -z]], [0, n, 0]);
  });
  return m;
}
