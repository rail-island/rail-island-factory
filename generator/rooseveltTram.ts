// The Roosevelt Island Tramway's 2010 Poma cabin, New York (docs/models/world-cabins.md), drawn
// in its own shape on the cabin kit's datums (cabinKit.ts `own`): the rope at 7.40, the door
// sill at 0.48, the underside at 0, the top at 7.945.
//
// Measured on assets/roosevelt-island-tram (axes as the kit's: rope along x, platform side +z):
// - New Roosevelt tram fr QBB jeh.jpg, the side, 76.6 px/m on the near face: the outline (EX), the
//   windows, the door leaves, every letter's place, the A-frame's legs (1.6 m half base, 0.3 m
//   legs) and the wheels (0.6, 1.09, 1.73 and 2.22 m either side of the pin);
// - Those guys on top of the Tram.jpg, end-on, 183 px/m: the body 3.35 m wide, the three panes
//   (1.22 m and 0.75 m), the frames 1.52 m and the track ropes 1.8 m either side of the middle,
//   the curved arm's outline (ARM);
// - a camera fitted to the side photo and Roosevelt Island tramcar 2010.jpg together: half
//   lengths 2.63 (roof), 3.46 (waist), half width 1.68, roof 2.87.
// The cabin is a little deeper under the sill than the real one: the game's sill height is kept.

import type { CabinSpec } from "./cabinKit.ts";
import { bar, disc } from "./cableCabins.ts";
import { lodBar } from "./lodAir.ts";
import { LOD_GLASS, LOD_PALETTE, lodBlock, lodPolygon } from "./lodKit.ts";
import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block } from "./vehicleParts.ts";

type Pt = readonly [number, number];

const ROPE = 7.4;
const SILL = 0.48;
const TOP = 7.945;
const ROOF = 2.85;
/** Half the track ropes' spacing. */
const TRACK = 1.8;
/** The sides' plane, and the inner edge of the red rim round each end. */
const ZS = 1.66;
const ZR = 1.565;
/** How far the ends stand back inside the red rims. */
const BACK = 0.04;

const PALETTE: Record<string, MaterialSpec> = {
  body: { color: "#cb1b1f", metallic: 0.3, roughness: 0.3 },
  belly: { color: "#9d1418", metallic: 0.2, roughness: 0.45 },
  silver: { color: "#aeb5ba", metallic: 0.4, roughness: 0.38 },
  fascia: { color: "#92969a", metallic: 0.3, roughness: 0.5 },
  hanger: { color: "#9ea3a5", metallic: 0.35, roughness: 0.48 },
  wheel: { color: "#c8cac7", metallic: 0.2, roughness: 0.55 },
  white: { color: "#f1f1ee", metallic: 0.02, roughness: 0.55 },
  glass: { color: "#2b3a42", metallic: 0.3, roughness: 0.06, glass: true },
  /** The lettering's average over its red ground, for the distant model. */
  letterband: { color: "#dc8d88", metallic: 0.1, roughness: 0.5 },
  shadeband: { color: "#12181c", metallic: 0.3, roughness: 0.1, glass: true },
};

/** The body's half length by height: the ends lean in under the waist (0.95) and curve in over it. */
const EX: readonly Pt[] = [[0, 2.7], [0.95, 3.43], [1.3, 3.385], [1.65, 3.29], [2.0, 3.16], [2.3, 3.01], [2.6, 2.82], [ROOF, 2.6]];

export function halfLengthAt(y: number): number {
  for (let i = 0; i + 1 < EX.length; i++) {
    const [a, b] = [EX[i]!, EX[i + 1]!];
    if (y <= b[0]) return a[1] + ((b[1] - a[1]) * (y - a[0])) / (b[0] - a[0]);
  }
  return EX[EX.length - 1]![1];
}

/** The whole outline seen from the side. */
const outline = (): Pt[] => {
  const right = EX.map(([y, x]): Pt => [x, y]);
  return [...right, ...[...right].reverse().map(([x, y]): Pt => [-x, y])];
};

/** A point on side `s`: u to the right as one reads it from outside, `d` proud of the red. */
const onSide = (s: number, u: number, y: number, d: number): Vec3 => [s * u, y, s * (ZS + d)];

/** A convex field [u, y] laid on side `s`. */
function field(m: MeshBuilder, mat: string, s: number, pts: readonly Pt[], d: number): void {
  const p = pts.map(([u, y]) => onSide(s, u, y, d));
  m.facets(mat, p.slice(2).flatMap((q, i) => [p[0]!, p[i + 1]!, q]), [0, 0, s]);
}

/** A raised plate on side `s`. */
const plate = (m: MeshBuilder, mat: string, s: number, u0: number, u1: number, y0: number, y1: number, d0: number, d1: number): void =>
  block(m, mat, Math.min(s * u0, s * u1), Math.max(s * u0, s * u1), y0, y1, Math.min(s * (ZS + d0), s * (ZS + d1)), Math.max(s * (ZS + d0), s * (ZS + d1)));

/** Paint on the end `e` between two heights, following its curve. */
function onEnd(m: MeshBuilder, mat: string, e: number, y0: number, y1: number, z0: number, z1: number, d: number): void {
  const ys = [y0, ...EX.map(([y]) => y).filter((y) => y > y0 + 1e-6 && y < y1 - 1e-6), y1];
  const x = (y: number): number => e * (halfLengthAt(y) - BACK + d);
  for (let i = 0; i + 1 < ys.length; i++) {
    const [a, b] = [ys[i]!, ys[i + 1]!];
    const q: Vec3[] = [[x(a), a, z0], [x(a), a, z1], [x(b), b, z1], [x(b), b, z0]];
    m.facets(mat, [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [e, 0, 0]);
    // a raised strip's flanks
    if (d >= 0.02) for (const [z, n] of [[z0, -1], [z1, 1]] as const) {
      const f: Vec3[] = [[x(a), a, z], [x(b), b, z], [x(b) - e * d, b, z], [x(a) - e * d, a, z]];
      m.facets(mat, [f[0]!, f[1]!, f[2]!, f[0]!, f[2]!, f[3]!], [0, 0, n]);
    }
  }
  if (d >= 0.02) for (const [y, n] of [[y0, -1], [y1, 1]] as const) {
    const q: Vec3[] = [[x(y), y, z0], [x(y), y, z1], [x(y) - e * d, y, z1], [x(y) - e * d, y, z0]];
    m.facets(mat, [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [0, n, 0]);
  }
}

// ---------------------------------------------------------------------------
// the lettering: each letter where the side photograph has it, 0.58 m tall

const STROKE = 0.125;
const TEXT_Y = [0.65, 1.23] as const;
/** The door leaves' outer edge, where the lettering steps from the leaves to the fixed panels. */
const LEAF = 1.36;
const LEAF_PROUD = 0.03;

const arc = (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, n: number): Pt[] =>
  Array.from({ length: n + 1 }, (_, i): Pt => { const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });

type Stroke = { pts: Pt[]; closed?: boolean } | { poly: Pt[] };

/** Each letter in a cell w wide and h tall: strokes as centre lines, and the slanting ones as whole pieces with flat tips. */
function glyph(c: string, w: number, h: number): Stroke[] {
  const t = STROKE / 2;
  const [l, r, b, u] = [t, w - t, t, h - t];
  const my = h / 2;
  switch (c) {
    case "O": return [{ pts: arc(w / 2, my, w / 2 - t, my - t, 0, 337.5, 15), closed: true }];
    case "R": return [{ pts: [[l, 0], [l, u], ...arc(w * 0.5, h * 0.7, w * 0.5 - t - 0.015, u - h * 0.7, 90, -90, 6), [l + t, h * 0.7 - (u - h * 0.7)]] }, { pts: [[w * 0.48, h * 0.4], [w - t, 0]] }];
    case "S": return [{ pts: [...arc(w * 0.52, h * 0.715, w * 0.5 - t, h * 0.285 - t, 35, 250, 8), ...arc(w * 0.48, h * 0.285, w * 0.5 - t, h * 0.285 - t, 70, -145, 8)] }];
    case "E": return [{ pts: [[w, u], [l, u], [l, b], [w, b]] }, { pts: [[l + t, my], [w * 0.92, my]] }];
    case "V": return [1, -1].map((k): Stroke => ({ poly: ([[w / 2, h], [w / 2 - STROKE, h], [0, h * 0.3], [0, 0], [t, 0]] as Pt[]).map(([x, y]): Pt => [w / 2 + k * x, y]) }));
    case "L": return [{ pts: [[l, h], [l, b], [w, b]] }];
    case "T": return [{ pts: [[0, u], [w, u]] }, { pts: [[w / 2, h - 2 * t], [w / 2, 0]] }];
    case "I": return [{ pts: [[w / 2, 0], [w / 2, h]] }, ...[[0, w / 2 - t], [w / 2 + t, w]].flatMap(([p, q]) => [b * 0.8, h - t * 0.8].map((y) => ({ pts: [[p!, y], [q!, y]] as Pt[] })))];
    case "A": return [...[1, -1].map((k): Stroke => ({ poly: ([[w / 2, 0], [w / 2 - STROKE, 0], [0, h * 0.7], [0, h], [t, h]] as Pt[]).map(([x, y]): Pt => [w / 2 + k * x, y]) })), { pts: [[w * 0.3, h * 0.26], [w * 0.7, h * 0.26]] }];
    case "N": return [{ pts: [[l, 0], [l, h]] }, { pts: [[r, 0], [r, h]] }, { poly: [[t, h], [STROKE, h], [w - t, 0], [w - STROKE, 0]] }];
    case "D": return [{ pts: [[l, b], [l, u], ...arc(w * 0.42, my, w * 0.58 - t, my - t, 90, -90, 8)], closed: true }];
    default: throw new Error(`no letter ${c}`);
  }
}

/** A mitred ribbon along a line, as quads. */
function ribbon(p: readonly Pt[], closed = false): Pt[][] {
  const n = p.length;
  const dir = (a: Pt, b: Pt): Pt => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const edge = p.map((q, i): [Pt, Pt] => {
    const prev = i > 0 ? p[i - 1] : closed ? p[n - 1] : undefined;
    const next = i + 1 < n ? p[i + 1] : closed ? p[0] : undefined;
    const a = prev ? dir(prev, q) : dir(q, next!);
    const b = next ? dir(q, next) : a;
    const [nx, ny] = [-(a[1] + b[1]), a[0] + b[0]];
    const l = Math.hypot(nx, ny);
    const k = STROKE / 2 / Math.max(0.4, (nx * -a[1] + ny * a[0]) / l) / l;
    return [[q[0] + nx * k, q[1] + ny * k], [q[0] - nx * k, q[1] - ny * k]];
  });
  return Array.from({ length: closed ? n : n - 1 }, (_, i) => { const [a, b] = [edge[i]!, edge[(i + 1) % n]!]; return [a[0], b[0], b[1], a[1]]; });
}

/** The part of a convex polygon at u >= at (k 1) or u <= at (k -1). */
const cut = (poly: readonly Pt[], at: number, k: 1 | -1): Pt[] => poly.flatMap((p, i): Pt[] => {
  const q = poly[(i + 1) % poly.length]!;
  const [a, b] = [k * (p[0] - at), k * (q[0] - at)];
  const x: Pt[] = a * b < 0 ? [[at, p[1] + ((q[1] - p[1]) * a) / (a - b)]] : [];
  return a >= 0 ? [p, ...x] : x;
});

/** Letter, left and right edge, metres from the side's middle. */
export const LETTERS: ReadonlyArray<readonly [string, number, number]> = [
  ["R", -3.02, -2.62], ["O", -2.61, -2.25], ["O", -2.17, -1.8], ["S", -1.74, -1.41], ["E", -1.32, -1.06], ["V", -1.04, -0.69], ["E", -0.6, -0.33], ["L", -0.24, 0.035], ["T", 0.105, 0.44],
  ["I", 0.88, 1.09], ["S", 1.14, 1.45], ["L", 1.5, 1.76], ["A", 1.91, 2.21], ["N", 2.27, 2.6], ["D", 2.7, 3.04],
];

function lettering(m: MeshBuilder, s: number): void {
  const spans = [[-9, -LEAF, 0], [-LEAF, LEAF, LEAF_PROUD], [LEAF, 9, 0]] as const;
  for (const [c, u0, u1] of LETTERS) for (const g of glyph(c, u1 - u0, TEXT_Y[1] - TEXT_Y[0])) for (const q of "poly" in g ? [g.poly] : ribbon(g.pts, g.closed)) {
    const p = q.map(([u, v]): Pt => [u0 + u, TEXT_Y[0] + v]);
    for (const [a, b, d] of spans) {
      const f = cut(cut(p, a, 1), b, -1);
      if (f.length > 2) field(m, "white", s, f, d + 0.006);
    }
  }
}

// ---------------------------------------------------------------------------
// the cabin

const PANES = [[-1.5, -0.76], [-0.61, 0.61], [0.76, 1.5]] as const;

function cabinSide(m: MeshBuilder, s: number): void {
  m.scope("fixed windows", () => {
    for (const k of [-1, 1]) {
      const inset = (y: number, by: number): number => halfLengthAt(y) - by;
      const shape = (by: number, y0: number, y1: number, inner: number): Pt[] => {
        const ys = [y0, 1.3, 1.65, 2.0, 2.3, y1];
        return [[k * inner, y1], [k * inner, y0], ...ys.map((y): Pt => [k * inset(y, by), y])];
      };
      field(m, "frame", s, shape(0.1, 1.24, 2.66, 1.5), 0.003);
      field(m, "glass", s, shape(0.125, 1.265, 2.635, 1.525), 0.006);
      // the handrail behind the pane, as it shows through it
      field(m, "silver", s, [[k * 1.525, 1.6], [k * 1.525, 1.635], [k * 3.14, 1.635], [k * 3.15, 1.6]], 0.009);
      field(m, "white", s, [[k * 1.42, 0.5], [k * 1.42, 0.53], [k * 3.02, 0.53], [k * 3.0, 0.5]], 0.004);
      field(m, "frame", s, [[k * (LEAF + 0.005), SILL], [k * (LEAF + 0.005), 2.72], [k * (LEAF + 0.04), 2.72], [k * (LEAF + 0.04), SILL]], 0.003);
    }
  });
  m.scope("doors", () => {
    for (const k of [-1, 1]) {
      // a leaf stands proud of the side: two stiles, a head and the lower panel round its pane
      const [a, b] = [0.012, LEAF];
      plate(m, "body", s, k * a, k * 0.1, 1.3, 2.7, -0.01, LEAF_PROUD);
      plate(m, "body", s, k * 1.24, k * b, 1.3, 2.7, -0.01, LEAF_PROUD);
      plate(m, "body", s, k * 0.1, k * 1.24, 2.58, 2.7, -0.01, LEAF_PROUD);
      plate(m, "body", s, k * a, k * b, SILL + 0.01, 1.3, -0.01, LEAF_PROUD);
      field(m, "glass", s, [[k * 0.1, 1.3], [k * 1.24, 1.3], [k * 1.24, 2.58], [k * 0.1, 2.58]], 0.006);
    }
    field(m, "frame", s, [[-0.012, SILL], [0.012, SILL], [0.012, 2.7], [-0.012, 2.7]], 0.004);
    // the running rail over the leaves
    plate(m, "body", s, -2.5, 2.5, 2.74, 2.8, -0.01, 0.04);
  });
  m.scope("sill", () => {
    plate(m, "steel", s, -LEAF, LEAF, SILL - 0.04, SILL, -0.01, 0.075);
    plate(m, "rubber", s, -2.95, 2.95, 0.25, SILL - 0.045, -0.01, 0.055);
    for (const y of [0.3, 0.375]) field(m, "dark", s, [[-2.93, y], [2.93, y], [2.93, y + 0.018], [-2.93, y + 0.018]], 0.058);
  });
  // the skirt under the rail turns in to the floor, in its shade
  field(m, "belly", s, [[-2.68, 0.008], [2.68, 0.008], [2.77, 0.14], [-2.77, 0.14]], 0.003);
  m.scope("lettering", () => lettering(m, s));
}

function cabinEnd(m: MeshBuilder, e: number): void {
  m.scope("fascia", () => {
    // three bays of two louvres, a tube between them
    for (const [z0, z1] of PANES) {
      onEnd(m, "frame", e, 0.38, 0.66, z0 + 0.03, z1 - 0.03, 0.008);
      onEnd(m, "fascia", e, 0.49, 0.55, z0 + 0.03, z1 - 0.03, 0.03);
    }
    for (const z of [-0.685, 0.685]) onEnd(m, "fascia", e, 0.34, 0.7, z - 0.06, z + 0.06, 0.03);
    // the cabin's name, at the same side on both ends
    const w = 0.075;
    const t = strokeText("SOUTH", -strokeWidth("SOUTH", w, 0.025) / 2, 0.75, 0.11, w, 0.025, false, 0.02);
    m.facets("body", t.map(([u, y]): Vec3 => [e * (halfLengthAt(y!) - BACK + 0.009), y!, -1.18 - e * u!]), [e, 0, 0]);
  });
  m.scope("windscreen", () => {
    for (const [z0, z1] of PANES) {
      onEnd(m, "frame", e, 1.1, 2.63, z0, z1, 0.009);
      onEnd(m, "glass", e, 1.12, 2.26, z0 + 0.02, z1 - 0.02, 0.013);
      onEnd(m, "shadeband", e, 2.3, 2.61, z0 + 0.02, z1 - 0.02, 0.013);
      onEnd(m, "silver", e, 1.6, 1.625, z0 + 0.02, z1 - 0.02, 0.016);
    }
    for (const z of [-0.685, 0.685]) onEnd(m, "silver", e, 1.0, 2.75, z - 0.055, z + 0.055, 0.03);
    // the wiper, hung from the middle pane's head
    const p = (y: number, z: number): Vec3 => [e * (halfLengthAt(y) - BACK + 0.035), y, z];
    bar(m, "frame", p(2.56, 0), p(2.1, 0.04), 0.014);
    bar(m, "frame", p(2.1, 0.04), p(1.45, -0.22), 0.016);
  });
}

function cabin(m: MeshBuilder): void {
  m.scope("shell", () => {
    // the body between the sides: floor, roof and both ends in their own paint, let into the sides' plates
    const z = ZR + 0.015;
    const [b, t] = [halfLengthAt(0.004) - BACK, halfLengthAt(ROOF) - BACK];
    lodPolygon(m, "belly", [[-b, 0.004, -z], [b, 0.004, -z], [b, 0.004, z], [-b, 0.004, z]], [0, -1, 0]);
    lodPolygon(m, "silver", [[-t, ROOF, -ZR], [t, ROOF, -ZR], [t, ROOF, ZR], [-t, ROOF, ZR]], [0, 1, 0]);
    for (const e of [-1, 1]) {
      onEnd(m, "fascia", e, 0.004, 0.93, -z, z, 0);
      onEnd(m, "silver", e, 0.93, ROOF, -z, z, 0);
    }
    for (const s of [-1, 1]) m.slab("body", outline().map(([x, y]): Vec3 => [x, y, s * ZS]), [0, 0, s * (ZR - ZS)]);
  });
  for (const s of [1, -1]) m.scope(s > 0 ? "platform side" : "far side", () => cabinSide(m, s));
  for (const e of [1, -1]) m.scope(e > 0 ? "front end" : "rear end", () => cabinEnd(m, e));
  m.scope("underside", () => {
    // the seams of the floor's plates and its lifting eyes
    for (const z of [-0.55, 0.55]) lodPolygon(m, "frame", [[-2.62, 0.002, z - 0.01], [2.62, 0.002, z - 0.01], [2.62, 0.002, z + 0.01], [-2.62, 0.002, z + 0.01]], [0, -1, 0]);
    // the boarding step folded up under each door
    for (const s of [-1, 1]) lodPolygon(m, "silver", [[-1.2, 0.002, s * 1.3], [1.2, 0.002, s * 1.3], [1.2, 0.002, s * 1.46], [-1.2, 0.002, s * 1.46]], [0, -1, 0]);
  });
}

function roof(m: MeshBuilder): void {
  for (const x of [-2.0, 2.0]) for (const z of [-1.45, 1.45]) m.prism("body", Array.from({ length: 8 }, (_, i): [number, number] => [x + 0.09 * Math.cos((i * Math.PI) / 4), z - 0.09 * Math.sin((i * Math.PI) / 4)]), ROOF, ROOF + 0.07);
  // the cross beams the frames stand on, on rubber mounts, with the machinery between them
  for (const x of [-1.38, 1.38]) {
    block(m, "hanger", x - 0.13, x + 0.13, 2.95, 3.17, -1.5, 1.5);
    for (const z of [-1.3, -0.45, 0.45, 1.3]) block(m, "rubber", x - 0.1, x + 0.1, ROOF, 2.96, z - 0.1, z + 0.1);
  }
  for (const z of [-1.28, 1.28]) disc(m, "dark", "x", z, 3.0, 0.085, -1.7, 1.7, 8);
  block(m, "dark", -0.95, 0.95, ROOF, 3.12, -0.75, 0.2);
  block(m, "hanger", -0.6, 0.35, ROOF, 3.22, 0.35, 0.95);
}

// ---------------------------------------------------------------------------
// the hanger: two A-frames, the carriage's two curved arms, the wheels on the track ropes

/** A plate between two lines of points, extruded: both faces, the walls along both lines and at both ends. */
function band(m: MeshBuilder, mat: string, outer: readonly Pt[], inner: readonly Pt[], at: (p: Pt, side: 0 | 1) => Vec3, n: Vec3): void {
  const minus: Vec3 = [-n[0], -n[1], -n[2]];
  const face = (q: readonly Vec3[], d: Vec3): void => { m.facets(mat, [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], d); };
  const wall = (a: Pt, b: Pt, from: Pt): void => {
    const q = [at(a, 0), at(b, 0), at(b, 1), at(a, 1)];
    const f = at(from, 0);
    const [u, v] = [q[1]!.map((c, i) => c - q[0]![i]!), q[3]!.map((c, i) => c - q[0]![i]!)];
    const w: Vec3 = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
    const away = w.reduce((t, c, i) => t + c * (q[0]![i]! - f[i]!), 0);
    face(q, away >= 0 ? w : [-w[0], -w[1], -w[2]]);
  };
  for (let i = 0; i + 1 < outer.length; i++) {
    const [a, b, c, d] = [outer[i]!, outer[i + 1]!, inner[i + 1]!, inner[i]!];
    face([a, b, c, d].map((p) => at(p, 0)), minus);
    face([a, b, c, d].map((p) => at(p, 1)), n);
    wall(a, b, [(c[0] + d[0]) / 2, (c[1] + d[1]) / 2]);
    wall(d, c, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
  }
  const l = outer.length - 1;
  wall(outer[0]!, inner[0]!, outer[1]!);
  wall(outer[l]!, inner[l]!, outer[l - 1]!);
}

/** An A-frame's right half, [x, y]: from its head down the leg, round the foot and along the base to the middle. */
const FRAME_OUT: readonly Pt[] = [[0, 6.95], [0.2, 6.95], [0.3, 6.62], [1.46, 3.68], [1.55, 3.45], [1.6, 3.27], [1.6, 3.03], [0.9, 3.03], [0, 3.06]];
const FRAME_IN: readonly Pt[] = [[0, 6.42], [0.06, 6.39], [0.115, 6.28], [1.13, 3.76], [1.15, 3.6], [1.1, 3.46], [0.98, 3.36], [0.76, 3.3], [0, 3.27]];

/** The carriage's arm end-on, [z, y], from the platform side's beam under the haul rope to the far one. */
const ARM_OUT: readonly Pt[] = [[1.44, 7.42], [1.42, 6.88], [1.26, 6.58], [0.86, 6.15], [0.55, 5.95], [0.2, 5.9], [-0.2, 5.9], [-0.5, 5.96], [-0.8, 6.13], [-1.08, 6.42], [-1.3, 6.74], [-1.42, 7.1], [-1.42, 7.42], [-0.58, 7.42], [-0.14, 7.42]];
const ARM_IN: readonly Pt[] = [[1.2, 7.42], [1.2, 6.95], [1.08, 6.8], [0.5, 6.25], [0.3, 6.21], [0.1, 6.21], [-0.18, 6.21], [-0.42, 6.27], [-0.62, 6.42], [-0.74, 6.62], [-0.775, 6.82], [-0.74, 6.98], [-0.64, 7.1], [-0.47, 7.19], [-0.14, 7.25]];
/** The arms' places along the rope and their thickness. */
const ARM_X = 0.98;
const ARM_T = 0.34;
export const WHEELS = [0.6, 1.09, 1.73, 2.22] as const;
const WHEEL_R = 0.2;

function frame(m: MeshBuilder, s: number): void {
  for (const k of [-1, 1]) band(m, "hanger", FRAME_OUT, FRAME_IN, ([x, y], side) => [k * x, y, s * (side ? 1.61 : 1.43)], [0, 0, s]);
  const out = (d: number): [number, number] => [Math.min(s * 1.6, s * (1.61 + d)), Math.max(s * 1.6, s * (1.61 + d))];
  for (const k of [-1, 1]) {
    // the bolted foot, the sight holes down each leg
    for (const [dx, dy] of [[-0.06, -0.06], [0.06, -0.06], [-0.06, 0.06], [0.06, 0.06]] as const) disc(m, "dark", "z", k * 1.44 + dx, 3.2 + dy, 0.022, ...out(0.012), 6);
    for (const y of [6.0, 4.2]) disc(m, "frame", "z", k * (0.21 + (6.62 - y) * 0.398), y, 0.045, ...out(0.004), 8);
  }
  // the leg-to-leg tie, and the pin the frame hangs from
  block(m, "hanger", -0.76, 0.76, 5.2, 5.29, Math.min(s * 1.47, s * 1.57), Math.max(s * 1.47, s * 1.57));
  block(m, "hanger", -0.15, 0.15, 6.9, 7.42, Math.min(s * 1.45, s * 1.59), Math.max(s * 1.45, s * 1.59));
  disc(m, "hanger", "z", 0, 7.2, 0.19, Math.min(s * 1.44, s * 1.62), Math.max(s * 1.44, s * 1.62), 14);
  disc(m, "dark", "z", 0, 7.2, 0.08, Math.min(s * 1.6, s * 1.68), Math.max(s * 1.6, s * 1.68), 8);
}

function ladder(m: MeshBuilder, s: number): void {
  const z = s * 1.33;
  for (const x of [-0.19, 0.19]) bar(m, "silver", [x, ROOF, z], [x, 6.9, z], 0.026);
  for (let y = 3.15; y < 6.85; y += 0.3) bar(m, "silver", [-0.19, y, z], [0.19, y, z], 0.016);
}

/** The running gear on the track rope of side `s`: the beam, two rockers of four wheels. */
function runningGear(m: MeshBuilder, s: number): void {
  const z = (a: number, b: number): [number, number] => [Math.min(s * a, s * b), Math.max(s * a, s * b)];
  const yc = ROPE + 0.035 + WHEEL_R;
  m.scope("beam", () => {
    const p: Pt[] = [[-1.5, 7.46], [-1.2, 7.37], [1.2, 7.37], [1.5, 7.46], [1.5, 7.66], [1.2, 7.76], [-1.2, 7.76], [-1.5, 7.66]];
    m.slab("hanger", p.map(([x, y]): Vec3 => [x, y, s * 1.6]), [0, 0, -s * 0.22]);
    // the rope detector on its mast: the model's highest point
    block(m, "frame", -0.03, 0.03, 7.75, 7.88, ...z(1.47, 1.53));
    block(m, "frame", -0.09, 0.09, 7.87, TOP, ...z(1.43, 1.57));
  });
  for (const k of [-1, 1]) m.scope(k > 0 ? "front rocker" : "rear rocker", () => {
    for (const x of WHEELS) {
      disc(m, "wheel", "z", k * x, yc, WHEEL_R, ...z(TRACK - 0.045, TRACK + 0.045), 16);
      disc(m, "dark", "z", k * x, yc, 0.05, ...z(TRACK - 0.13, TRACK + 0.15), 8);
    }
    const cheek: Pt[] = [[0.72, 7.6], [0.78, 7.5], [0.98, 7.44], [2.44, 7.42], [2.44, 7.58], [1.82, 7.69], [1.1, 7.69]];
    for (const [a, t] of [[TRACK + 0.12, -0.03], [TRACK - 0.09, -0.03]] as const) m.slab("hanger", cheek.map(([x, y]): Vec3 => [k * x, y, s * a]), [0, 0, s * t]);
    // the guard along the cheek's foot, the end's catch and the rocker's pivot
    block(m, "frame", Math.min(k * 0.96, k * 2.48), Math.max(k * 0.96, k * 2.48), 7.375, 7.42, ...z(TRACK + 0.085, TRACK + 0.135));
    block(m, "frame", Math.min(k * 2.43, k * 2.49), Math.max(k * 2.43, k * 2.49), 7.47, 7.56, ...z(TRACK - 0.13, TRACK + 0.13));
    disc(m, "dark", "z", k * 1.41, 7.56, 0.075, ...z(1.58, TRACK + 0.16), 10);
  });
}

function hanger(m: MeshBuilder): void {
  for (const s of [1, -1]) m.scope(s > 0 ? "platform side" : "far side", () => {
    m.scope("A-frame", () => frame(m, s));
    m.scope("ladder", () => ladder(m, s));
    runningGear(m, s);
  });
  m.scope("control boxes", () => { for (const x of [-0.42, 0.42]) block(m, "silver", x - 0.14, x + 0.14, 4.98, 5.32, -1.48, -1.22); });
  for (const k of [-1, 1]) m.scope(k > 0 ? "front arm" : "rear arm", () => {
    const x0 = k * ARM_X - ARM_T / 2;
    band(m, "hanger", ARM_OUT, ARM_IN, ([z, y], side) => [x0 + side * ARM_T, y, z], [1, 0, 0]);
    disc(m, "frame", "x", -1.03, 7.0, 0.12, x0 - 0.004, x0 + ARM_T + 0.004, 14);
    for (const [z, y] of [[0.9, 6.42], [-0.9, 6.42]] as const) disc(m, "frame", "x", z, y, 0.04, x0 - 0.004, x0 + ARM_T + 0.004, 8);
  });
  m.scope("ties", () => {
    block(m, "hanger", -0.85, 0.85, 5.98, 6.16, 0.42, 0.72);
    block(m, "hanger", -1.5, 1.5, 6.36, 6.52, -0.95, -0.8);
  });
  m.scope("haul rope beam", () => {
    const p: Pt[] = [[-1.75, 7.2], [1.75, 7.2], [1.75, 7.4], [1.2, 7.52], [-1.2, 7.52], [-1.75, 7.4]];
    m.slab("hanger", p.map(([x, y]): Vec3 => [x, y, 0.21]), [0, 0, -0.42]);
    for (const k of [-1, 1]) block(m, "dark", Math.min(k * 1.25, k * 1.8), Math.max(k * 1.25, k * 1.8), 7.02, 7.22, -0.1, 0.1);
    block(m, "wheel", -0.55, 0.55, 7.5, 7.7, -0.17, 0.17);
  });
}

export function drawRooseveltTram(m: MeshBuilder): void {
  m.scope("body", () => cabin(m));
  m.scope("roof", () => roof(m));
  m.scope("hanger", () => hanger(m));
}

/** The distant model: the leaning ends, the glass, the two A-frames, the arms and the wheels' beams. */
export function rooseveltTramLod(palette: Record<string, MaterialSpec>): MeshBuilder {
  const m = new MeshBuilder({ ...LOD_PALETTE, ...palette });
  const W = 3.43, B = 2.7, R = 2.6, Y = 0.95, Z = ZS;
  m.scope("body", () => {
    for (const s of [-1, 1]) {
      lodPolygon(m, "body", [[-B, 0, s * Z], [B, 0, s * Z], [W, Y, s * Z], [R, ROOF, s * Z], [-R, ROOF, s * Z], [-W, Y, s * Z]], [0, 0, s]);
      lodPolygon(m, LOD_GLASS, [[-3.12, 1.25, s * (Z + 0.02)], [3.12, 1.25, s * (Z + 0.02)], [2.57, 2.62, s * (Z + 0.02)], [-2.57, 2.62, s * (Z + 0.02)]], [0, 0, s]);
      lodPolygon(m, "letterband", [[-3.0, 0.68, s * (Z + 0.02)], [3.0, 0.68, s * (Z + 0.02)], [3.0, 1.2, s * (Z + 0.02)], [-3.0, 1.2, s * (Z + 0.02)]], [0, 0, s]);
      lodPolygon(m, "fascia", [[s * B, 0, -Z], [s * B, 0, Z], [s * W, Y, Z], [s * W, Y, -Z]], [s, 0, 0]);
      lodPolygon(m, LOD_GLASS, [[s * W, Y, -Z], [s * W, Y, Z], [s * R, ROOF, Z], [s * R, ROOF, -Z]], [s, 0, 0]);
    }
    lodPolygon(m, "silver", [[-R, ROOF, -Z], [R, ROOF, -Z], [R, ROOF, Z], [-R, ROOF, Z]], [0, 1, 0]);
    lodPolygon(m, "body", [[-B, 0, -Z], [B, 0, -Z], [B, 0, Z], [-B, 0, Z]], [0, -1, 0]);
  });
  m.scope("hanger", () => {
    for (const s of [-1, 1]) {
      for (const k of [-1, 1]) lodBar(m, "hanger", [k * 1.42, ROOF - 0.05, s * 1.52], [k * 0.08, 7.3, s * 1.52], 0.17, 3);
      lodBlock(m, -2.45, 2.45, 7.38, TOP - 0.12, s * TRACK - 0.12, s * TRACK + 0.12, { side: "hanger" });
    }
    // each arm as its flat outline, seen from both ends, and the mast at full height
    const [out, inner]: [Pt[], Pt[]] = [[[-1.7, 7.4], [-0.6, 5.92], [0.6, 5.92], [1.7, 7.4]], [[-0.9, 7.4], [-0.4, 6.4], [0.45, 6.3], [1.3, 7.4]]];
    for (const x of [-ARM_X, ARM_X]) for (const n of [-1, 1]) for (let i = 0; i < 3; i++) {
      lodPolygon(m, "hanger", [out[i]!, out[i + 1]!, inner[i + 1]!, inner[i]!].map(([z, y]): Vec3 => [x, y, z]), [n, 0, 0]);
    }
    for (const k of [-1, 1]) lodPolygon(m, "hanger", [[-0.09, 7.82, 1.5], [0.09, 7.82, 1.5], [0, TOP, 1.5]], [0, 0, k]);
  });
  return m;
}

/** The cabin's spec: its datums and ropes as every kit cabin states them, its drawing this module's own. */
export function rooseveltTramSpec(): CabinSpec {
  return {
    hx: 3.43, hz: ZS, corner: 0.05, sill: SILL,
    stations: [[0, 0, "body"], [ROOF, 0, "silver"]],
    glass: { y0: 1.2, y1: 2.66 },
    posts: { xs: [], zs: [], mat: "body" },
    doors: { x: [[-LEAF, LEAF]], y1: 2.7, mat: "body", both: true },
    hanger: { kind: "carriage", rope: ROPE, track: TRACK, length: 4.9, sheaves: 8, arm: { w: 0.3, d: 0.2, top: 0.3 } },
    palette: PALETTE,
    own: { draw: drawRooseveltTram, lod: rooseveltTramLod },
  };
}
