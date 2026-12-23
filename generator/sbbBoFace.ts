// The cab end and the outer fittings the SBB Re 4/4 II (sbbRe420.ts) shares with the
// Re 6/6, measured on photographs through fitted cameras (assets/sbb-re420/SOURCES.md):
// a face folded about its middle in a softly rounded vee, leaning back 7 degrees, with
// two chrome-framed windscreens and a curved pane wrapping each corner; a flat buffer
// beam standing out ahead of it at the corners; a deep plough; the shield, the lamps,
// the cab door, the drooping roof grilles and the coil-sprung bogies.
//
// Everything hangs on the `tip` (the face's foot on the centre line, |x|), so a longer
// body passes its own. A side is laid out in the reader's u: x on the right side (+z),
// -x on the left; the locomotives are point symmetric, so both sides read alike.
// Metres, +X forward, +Y up, +Z right.

import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { coil } from "./cd163.ts";
import { KIT_PALETTE, c, rect, roundRect, surfaceDecal, surfacePanel, sweepZ, type Place } from "./czElectricKit.ts";
import { drawCabFace, type SeriesCabFace } from "./seriesCab.ts";
import { inRoundRect, type CabNose, type NoseLayer, type NoseQuery, type Pt } from "./cabNose.ts";
import { letters, wordWidth } from "./letters.ts";

/** The body's half width, the sill's bottom and top (the white line's foot), the line's top, the paint's top, the crown. */
export const HALF = 1.485, SILL = 0.865, FOOT = 1.385, LINE = 1.456, EAVE = 3.405, CROWN = 3.88;
/** The half width by height: upright to the eave, then the roof's rounded edge. */
export const SECTION: Pt[] = [[FOOT, HALF], [EAVE, HALF], [3.56, 1.44], [3.7, 1.34], [3.8, 1.18], [3.86, 0.9], [CROWN, 0.6]];
/** How far back of the tip the face meets the straight body. */
export const JOIN = 1.6;
/** Fold of the face: how fast each half falls back from the middle, and the ridge's rounding. */
export const VEE = 0.267, RIDGE = 0.15;
const fold = (lat: number): number => VEE * (Math.sqrt(lat * lat + RIDGE * RIDGE) - RIDGE);
/** The centre line, [y, d behind the tip]. */
export const PROFILE: Pt[] = [
  [FOOT, 0], [1.97, 0.065], [2.33, 0.1], [3.33, 0.22], [EAVE, 0.232], [3.48, 0.262], [3.58, 0.33], [3.68, 0.47], [3.76, 0.67], [3.82, 0.94], [3.86, 1.25], [CROWN, JOIN],
];
/** The windscreens (|lat| and heights over the chrome) and the corner panes (front edge |lat|, rear edge d). */
export const SCREEN = { lat: [0.16, 1.143], y: [2.363, 3.332] } as const;
export const CORNER_PANE = { lat: 1.19, d: 0.84, y: [2.395, 3.333] } as const;
/** The buffer beam: how far its face stands ahead of the tip, its half width. */
export const BEAM = { out: 0.025, w: 1.2 } as const;
/** The lamps' centres and the top lamp's height. */
export const LAMPS = { z: 0.88, y: 1.588, top: 3.216 } as const;

/** Materials every livery has; a livery adds `paint`, `paintDark` (seams), `sill`, `roof`, `rib` and `ribGap` (the roof grilles), `trim`. */
export const SBB_PALETTE: Record<string, MaterialSpec> = {
  ...KIT_PALETTE,
  line: c("#ecebe4", 0.55), white: c("#efefea", 0.5), chrome: { color: "#d4d7d8", metallic: 0.35, roughness: 0.35 }, shield: c("#c3202b", 0.5),
  // one lamp shines white or red: a core of the white lens is the tail lamp, pale at rest (docs/models/lamps.md)
  lampTail: { ...KIT_PALETTE.lampHead!, lamp: { role: "tail" } },
  black: c("#1e1f21", 0.7), sillDark: c("#26282a", 0.8), steel: { color: "#7f8488", metallic: 0.3, roughness: 0.5 },
  tyre: { color: "#66696c", metallic: 0.25, roughness: 0.55 }, spoke: c("#55585b", 0.7), gap: c("#1b1c1e", 0.9), bogie: c("#3a3c3f", 0.75), bogieLight: c("#55585c", 0.7), spring: c("#4b4e52", 0.7),
  pantograph: { color: "#5d6165", metallic: 0.2, roughness: 0.6 }, insulator: c("#3b3330", 0.5),
};

export interface SbbFace {
  /** |x| of the face's foot on the centre line. */
  tip: number;
  /** The number under the shield: figures, foot, height, and how wide a figure is (of its height). */
  number: { text: string; y: number; h: number; width?: number };
  /** Round lamps in painted housings (as delivered), or from the 1980s rectangular ones in black boxes: a white and red pair, or `wide`, one white lens. */
  lamps: "round" | "rect" | "wide";
  /** The slanting handrail and the tread at the reader's left (later units). */
  handrail?: boolean;
  /** A coarser skin and rail, for the longer body's triangle budget. */
  lean?: boolean;
}

const onFace = (q: NoseQuery): boolean => Math.abs(q.u) <= 2;
/** Inside the corner pane grown by `g`: measured across the face at its front edge, along the car at its rear edge. */
function inCorner(q: NoseQuery, g: number, r: number): boolean {
  const front = Math.abs(q.lat) - CORNER_PANE.lat + g, rear = CORNER_PANE.d + g - q.d;
  if (front < 0 || rear < 0) return false;
  const near = Math.min(front, rear), [y0, y1] = [CORNER_PANE.y[0] - g, CORNER_PANE.y[1] + g];
  const dy = Math.max(y0 + r - q.y, q.y - y1 + r, 0), dx = Math.max(r - near, 0);
  return q.y >= y0 && q.y <= y1 && (dx === 0 || dy === 0 || dx * dx + dy * dy <= r * r);
}

const INK = { width: 0.6, weight: 0.17, gap: 0.16 };
const box = (w: number, h: number): Pt[] => rect(-w / 2, -h / 2, w / 2, h / 2) as Pt[];
/** The Swiss shield's outline, `k` of its full size (0.40 by 0.41 m). */
const shield = (k: number): Pt[] => ([[0, -0.205], [0.11, -0.15], [0.183, -0.03], [0.2, 0.17], [0.1, 0.197], [0, 0.205], [-0.1, 0.197], [-0.2, 0.17], [-0.183, -0.03], [-0.11, -0.15]] as Pt[]).map(([a, b]) => [a * k, b * k]);

function fittings(m: MeshBuilder, n: CabNose, f: SbbFace, e: number): void {
  const at = ([lat, y]: Pt, o: number): Vec3 => { const g = n.frameAt(lat, y); return [g.p[0] + g.n[0] * o, g.p[1] + g.n[1] * o, g.p[2] + g.n[2] * o]; };
  const bar = (mat: string, a: Pt, b: Pt, r: number, oa: number, ob = oa, k = 4): void => m.rod(mat, at(a, oa), at(b, ob), r, k);
  /** Rings about a fore-and-aft axis at (z, y), from x0 to x1 ahead of the tip. */
  const drum = (mat: string, z: number, y: number, r: number, x0: number, x1: number, k = 14): void => {
    const [a, b] = e > 0 ? [f.tip + x0, f.tip + x1] : [-f.tip - x1, -f.tip - x0], q = ngon(k, r, Math.PI / k, z, y);
    m.sweep(mat, "x", q, a, q, b);
  };
  const crate = (mat: string, z0: number, z1: number, y0: number, y1: number, x0: number, x1: number): void => {
    const [a, b] = e > 0 ? [f.tip + x0, f.tip + x1] : [-f.tip - x1, -f.tip - x0];
    block(m, mat, a, b, y0, y1, Math.min(z0, z1), Math.max(z0, z1));
  };
  m.scope("lamps", () => {
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right" : "left", () => {
        const { z, y } = LAMPS;
        if (f.lamps === "round") {
          const k = f.lean ? 10 : 14;
          drum("paint", s * z, y, 0.115, -0.32, -0.12, k);
          drum("black", s * z, y, 0.122, -0.12, -0.085, k);
          drum("lampHead", s * z, y, 0.078, -0.1, -0.07, Math.min(k, 12));
          m.scope("tail lamp", () => drum("lampTail", s * z, y, 0.045, -0.072, -0.066, f.lean ? 8 : 10));
        } else if (f.lamps === "wide") {
          crate("paint", s * (z - 0.19), s * (z + 0.19), y - 0.1, y + 0.1, -0.34, -0.17);
          crate("black", s * (z - 0.185), s * (z + 0.185), y - 0.098, y + 0.098, -0.175, -0.095);
          crate("lampHead", s * (z - 0.155), s * (z + 0.155), y - 0.07, y + 0.07, -0.11, -0.08);
          m.scope("tail lamp", () => crate("lampTail", s * (z + 0.05), s * (z + 0.145), y - 0.06, y + 0.06, -0.085, -0.076));
        } else {
          m.scope("housing", () => {
            crate("paint", s * (z - 0.17), s * (z + 0.17), y - 0.09, y + 0.09, -0.34, -0.15);
            crate("black", s * (z - 0.187), s * (z + 0.187), y - 0.102, y + 0.102, -0.16, -0.095);
          });
          m.scope("headlamp", () => crate("lampHead", s * (z - 0.155), s * (z + 0.05), y - 0.072, y + 0.072, -0.11, -0.082));
          m.scope("tail lamp", () => crate("lampRed", s * (z + 0.065), s * (z + 0.155), y - 0.072, y + 0.072, -0.11, -0.082));
        }
      });
    m.scope("top lamp", () => {
      drum("paint", 0, LAMPS.top, 0.12, -0.3, -0.155);
      drum(f.lamps === "wide" ? "paint" : "black", 0, LAMPS.top, 0.095, -0.17, -0.145);
      drum("lampHead", 0, LAMPS.top, 0.075, -0.16, -0.135, 12);
    });
  });
  m.scope("shield", () => {
    n.plate("chrome", 0, 1.974, shield(1), 0.035, 0.09);
    n.plate("shield", 0, 1.974, shield(0.83), 0.041, 0.02);
    for (const [a, b, w, h] of [[0, 0, 0.066, 0.21], [-0.069, 0, 0.072, 0.066], [0.069, 0, 0.072, 0.066]] as const) n.plate("white", a, 1.985 + b, box(w, h), 0.047, 0.02, { lat: 0, y: 1.974 });
  });
  m.scope("number", () => {
    const { text, y, h } = f.number, ink = { ...INK, width: f.number.width ?? INK.width };
    n.decal("trim", letters(text, -wordWidth(text, h, ink) / 2, y, h, false, ink) as Pt[], 0.012);
  });
  // the rail under the windows, round both corners to the corner panes' rear edges
  m.scope("belt rail", () => {
    const lats = f.lean ? [0, 0.2, 1.1, 1.32, 1.45, 1.484] : [0, 0.3, 0.75, 1.13, 1.28, 1.39, 1.455, 1.484];
    for (const s of [-1, 1]) {
      for (let i = 1; i < lats.length; i++) bar("paint", [s * lats[i - 1]!, 2.318], [s * lats[i]!, 2.318], 0.018, 0.018);
    }
  });
  // hinged over the screens, the blades reaching toward the middle
  m.scope("wipers", () => {
    for (const s of [-1, 1]) {
      n.plate("chrome", s * 0.77, 3.43, box(0.045, 0.06), 0.045, 0.08);
      bar("chrome", [s * 0.77, 3.42], [s * 0.27, 3.03], 0.013, 0.06, 0.045);
      bar("chrome", [s * 0.7, 3.42], [s * 0.25, 3.09], 0.008, 0.055, 0.045, 3);
      bar("black", [s * 0.29, 3.23], [s * 0.225, 2.74], 0.011, 0.03);
    }
  });
  if (f.handrail)
    m.scope("handrail", () => {
      const run: Pt[] = [[-0.67, 2.16], [-1.0, 1.86], [-1.17, 1.7], [-1.18, 1.44]];
      for (let i = 1; i < run.length; i++) bar(f.lean ? "paintDark" : "paint", run[i - 1]!, run[i]!, 0.016, 0.06);
      for (const p of [run[0]!, run[3]!]) bar("paint", p, [p[0], p[1] - 0.005], 0.015, 0.065, -0.02);
      n.plate("chrome", 0, 3.03, box(0.09, 0.075), 0.07, 0.1);
    });
}

/** The face's surface: the vee's fold is the `reshape`, the panes and their frames are its paint. */
export function sbbFace(f: SbbFace, e: number): SeriesCabFace {
  const [l0, l1] = SCREEN.lat, [y0, y1] = SCREEN.y;
  const screen = (s: number, g: number, r: number) => (q: NoseQuery): boolean => onFace(q) && inRoundRect(q.lat, q.y, (s * (l0 + l1)) / 2, (y0 + y1) / 2, (l1 - l0) / 2 - g, (y1 - y0) / 2 - g, r);
  const face = { face: true, y: [y0, y1] as const }, corner = { y: [2.36, 3.37] as const };
  const layers: NoseLayer[] = [
    ...[-1, 1].flatMap((s): NoseLayer[] => [
      { mat: "chrome", name: s < 0 ? "screen frame left" : "screen frame right", where: face, inside: screen(s, 0, 0.12) },
      { mat: "glass", name: s < 0 ? "windscreen left" : "windscreen right", where: face, inside: screen(s, 0.038, 0.09) },
    ]),
    ...[-1, 1].flatMap((s): NoseLayer[] => [
      { mat: "cornerRim", name: s < 0 ? "corner frame left" : "corner frame right", where: corner, inside: (q) => q.lat * s > 0 && inCorner(q, 0.024, 0.1) },
      { mat: "glass", name: s < 0 ? "corner pane left" : "corner pane right", where: corner, inside: (q) => q.lat * s > 0 && inCorner(q, 0, 0.08) },
    ]),
  ];
  return {
    dJoin: JOIN, dSide: 1.0, profile: PROFILE,
    corner: [[FOOT, 0.42], [EAVE, 0.42], [3.7, 0.5], [CROWN, 0.5]],
    cornerDepth: [[FOOT, 0.4], [2.36, 0.38], [EAVE, 0.33], [3.7, 0.4], [CROWN, 0.4]],
    reshape: (lat, _y, d) => d + fold(lat),
    // no bottom cap: the beam's top closes it
    wheelCut: { d: 99, y: 0 },
    cols: f.lean ? [3, 3, 1, 1] : [4, 4, 1, 1], tolerance: f.lean ? 0.034 : 0.024,
    rows: f.lean ? [FOOT, LINE, 2.33, 3.33, EAVE, 3.56, 3.7, 3.8, 3.86, CROWN] : [FOOT, LINE, 1.97, 2.33, 2.85, 3.33, EAVE, 3.48, 3.58, 3.68, 3.76, 3.82, 3.86, CROWN],
    roofFrom: EAVE, wrap: true, panes: [], layers,
    fittings: (m, n) => fittings(m, n, f, e),
  };
}

/** One cab end above the sill (e = +1 the +X end): the painted face with its panes, lamps, shield, number and wipers, to `JOIN` behind the tip. */
export function drawSbbFace(m: MeshBuilder, f: SbbFace, e: number): void {
  drawCabFace(m, sbbFace(f, e), e, f.tip, SECTION, { sides: [], face: [[FOOT, LINE, "line"], [LINE, EAVE, "paint"]], roof: "roof", skirt: "sill", S: EAVE, A: FOOT, number: "" });
}

/** The straight body between the faces: painted walls, the line along their foot, the roof's edge and crown. */
export function drawSbbWalls(m: MeshBuilder, tip: number): void {
  const X = tip - JOIN;
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right wall" : "left wall", () => {
      const quad = (y0: number, w0: number, y1: number, w1: number): Vec3[] => { const [a, b, c1, d]: Vec3[] = [[-X, y0, s * w0], [X, y0, s * w0], [X, y1, s * w1], [-X, y1, s * w1]]; return [a!, b!, c1!, a!, c1!, d!]; };
      m.scope("line", () => m.facets("line", quad(FOOT, HALF, LINE, HALF), [0, 0, s]));
      m.scope("paint", () => m.facets("paint", quad(LINE, HALF, EAVE, HALF), [0, 0, s]));
      m.scope("roof edge", () => m.facets("roof", SECTION.slice(2).flatMap(([y, w], i) => quad(SECTION[i + 1]![0], SECTION[i + 1]![1], y, w)), [0, 1, s]));
    });
  const w = SECTION[SECTION.length - 1]![1];
  m.scope("crown", () => m.cap("roof", [[-X, -w], [-X, w], [X, w], [X, -w]], CROWN));
}

/** The grey sill the body stands on, flush with its sides, ending in the flat buffer beams that stand out ahead of the faces' corners. */
export function drawSbbSill(m: MeshBuilder, tip: number): void {
  const f = tip + BEAM.out;
  const half: Array<[number, number]> = [[tip - 0.76, HALF], [tip - 0.42, 1.425], [f, BEAM.w]];
  const end: Ring = [...half, ...[...half].reverse().map(([x, z]): [number, number] => [x, -z])];
  const ring: Ring = [...end, ...end.map(([x, z]): [number, number] => [-x, -z])];
  m.scope("sill", () => { m.prism("sill", ring, SILL, FOOT); m.cap("sillDark", ring, SILL, false); });
  m.scope("beams", () => { for (const e of [-1, 1]) block(m, "sill", ...along(e, tip - 0.2, f + 0.004), 0.82, SILL + 0.01, -BEAM.w + 0.01, BEAM.w - 0.01); });
}
const along = (e: number, a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);

/** Buffers, coupling, hoses and the deep plough under one end; `buffers` is |x| of the buffer heads, round or, on the Re 6/6 (`wide`, with fewer facets), rectangular plates. */
export function drawSbbBeam(m: MeshBuilder, e: number, tip: number, buffers: number, tread = false, wide = false): void {
  const F = tip + BEAM.out, Y = 1.03;
  const bx = (mat: string, q: Ring, a: number, b: number): void => { const [u, v] = along(e, a, b); m.sweep(mat, "x", q, u, q, v); };
  m.scope("buffers", () => {
    for (const z of [-0.875, 0.875])
      m.scope(z > 0 ? "right" : "left", () => {
        bx("bogie", rect(z - 0.2, Y - 0.17, z + 0.2, Y + 0.17), F - 0.02, F + 0.03);
        if (wide) bx("bogie", ngon(8, 0.13, Math.PI / 8, z, Y), F + 0.02, buffers - 0.045);
        else {
          bx("bogie", ngon(12, 0.13, 0, z, Y), F + 0.02, F + 0.2);
          bx("bogie", ngon(12, 0.112, 0, z, Y), F + 0.2, buffers - 0.05);
        }
        m.scope("head", () => bx("bogie", wide ? roundRect(z - 0.32, z + 0.32, Y - 0.18, Y + 0.18, 0.07, 2) : ngon(16, 0.225, 0, z, Y), buffers - 0.05, buffers));
      });
  });
  m.scope("coupling", () => {
    bx("sillDark", rect(-0.38, 0.93, 0.38, 1.12), F - 0.02, F + 0.045);
    bx("black", rect(-0.045, 0.97, 0.045, 1.09), F + 0.03, F + 0.33);
    bx("black", rect(-0.04, 1.0, 0.04, 1.16), F + 0.28, F + 0.38);
    for (const z of [-0.06, 0.06]) m.rod("steel", [e * (F + 0.3), 1.05, z], [e * (F + 0.2), 0.62, z * 0.7], 0.018, 5);
    bx("steel", rect(-0.09, 0.59, 0.09, 0.65), F + 0.17, F + 0.23);
  });
  m.scope("hoses", () => {
    for (const s of [-1, 1]) for (const z of [0.3, 0.45, 0.58]) {
      const p: Vec3[] = (wide ? [[0.02, 0.88], [0.16, 0.7], [0.12, 0.44], [-0.2, 0.35]] : [[0.02, 0.86], [0.13, 0.76], [0.17, 0.58], [0.1, 0.42], [-0.05, 0.36]]).map(([x, y], i) => [e * (F + x!), y!, s * (z + 0.012 * i)]);
      for (let k = 1; k < p.length; k++) m.rod(z === 0.3 && k === 1 ? "shield" : "black", p[k - 1]!, p[k]!, 0.024, wide ? 4 : 5, !wide);
    }
  });
  if (tread) m.scope("tread", () => block(m, "sillDark", ...along(e, F - 0.05, F + 0.16), 1.33, 1.36, ...side(e, 0.1, 1.05)));
  // one sheet bent round: a flat front, its flanks cut up in a slant toward the first axle
  m.scope("plough", () => {
    const T = 0.84, t = 0.03;
    const plan: ReadonlyArray<readonly [number, number, number]> = [[-0.14, 0, 0.165], [-0.15, 0.95, 0.165], [-0.22, 1.19, 0.17], [-0.42, 1.3, 0.38], [-0.66, 1.355, 0.58], [-0.95, 1.38, 0.79]];
    for (const s of [-1, 1])
      for (let i = 1; i < plan.length; i++) {
        const [a, b] = [plan[i - 1]!, plan[i]!];
        const P = ([d, z]: readonly [number, number, number], y: number): Vec3 => [e * (tip + d - (T - y) * 0.03), y, s * z];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]), depth: Vec3 = [(-e * t * (b[1] - a[1])) / l, 0, (s * t * (b[0] - a[0])) / l];
        m.slab("sill", [P(a, a[2]), P(b, b[2]), P(b, T)], depth);
        m.slab("sill", [P(a, a[2]), P(b, T), P(a, T)], depth);
      }
  });
}

// --- the sides, laid out in the reader's u ---------------------------------------------

/** A place on a side wall, `half` its half width (the Ae 6/6's is its own). */
export const onWall = (s: number, half = HALF): Place => (u, y, d) => [s * u, y, s * (half + d)];
const out = (s: number): Vec3 => [0, 0, s];
/** A thin closed line round a rounded rectangle, w wide, inside it. */
export function outline(x0: number, x1: number, y0: number, y1: number, r: number, w: number): Ring[] {
  const [a, b] = [roundRect(x0, x1, y0, y1, r, 2), roundRect(x0 + w, x1 - w, y0 + w, y1 - w, Math.max(0.005, r - w), 2)];
  return a.map((p, i): Ring => { const j = (i + 1) % a.length; return [p, a[j]!, b[j]!, b[i]!]; });
}

/** A framed side window with rounded corners. */
export function sbbWindow(m: MeshBuilder, s: number, x: readonly [number, number], y: readonly [number, number], frame = "trim", w = 0.028, r = 0.1, half = HALF): void {
  m.scope("frame", () => surfacePanel(m, frame, onWall(s, half), out(s), roundRect(x[0], x[1], y[0], y[1], r, 2), -0.01, 0.012));
  m.scope("glass", () => surfacePanel(m, "glass", onWall(s, half), out(s), roundRect(x[0] + w, x[1] - w, y[0] + w, y[1] - w, r - w, 2), -0.005, 0.018));
}

/** The cab door at the reader's right, between its long handrails, the steps let into the sill and the stirrup under them. */
export function sbbCabDoor(m: MeshBuilder, s: number, tip: number): void {
  const at = onWall(s), n = out(s), [a, b] = [tip - 1.914, tip - 1.323];
  m.scope("joint", () => surfaceDecal(m, "paintDark", at, n, outline(a, b, 1.5, 3.33, 0.09, 0.016), 0.004));
  m.scope("window", () => { sbbWindow(m, s, [a + 0.11, b - 0.04], [2.49, 3.243], "cornerRim", 0.03, 0.09); surfacePanel(m, "chrome", at, n, rect(a + 0.32, 2.53, a + 0.345, 3.2), 0, 0.026); });
  m.scope("handle", () => surfacePanel(m, "chrome", at, n, rect(a + 0.05, 1.8, a + 0.18, 1.825), -0.005, 0.03));
  m.scope("handrails", () => {
    for (const u of [a - 0.075, b + 0.063]) {
      m.rod("rail", at(u, 1.08, 0.045), at(u, 2.82, 0.045), 0.017, 6);
      for (const y of [1.1, 2.8]) m.rod("rail", at(u, y, -0.01), at(u, y, 0.045), 0.013, 4, false);
    }
  });
  m.scope("steps", () => {
    for (const y of [0.93, 1.225]) {
      surfaceDecal(m, "black", at, n, [rect(a + 0.08, y, b - 0.07, y + 0.145)], 0.004);
      surfacePanel(m, "chrome", at, n, rect(a + 0.08, y - 0.012, b - 0.07, y + 0.012), -0.005, 0.02);
    }
    for (const u of [a + 0.09, b - 0.02]) m.rod("rail", at(u, SILL, -0.04), at(u, 0.61, -0.04), 0.02, 4);
    m.rod("rail", at(a + 0.07, 0.61, -0.04), at(b, 0.61, -0.04), 0.022, 4);
  });
}

/** The driver's side window at the reader's left, and on a rebuilt unit the cooling unit's panel beside it. */
export function sbbCabWindow(m: MeshBuilder, s: number, tip: number, panel: boolean): void {
  const at = onWall(s), n = out(s);
  m.scope("side window", () => {
    sbbWindow(m, s, [-tip + 1.175, -tip + 1.775], [2.396, 3.253], "cornerRim", 0.035, 0.09);
    surfacePanel(m, "chrome", at, n, rect(-tip + 1.21, 2.92, -tip + 1.74, 2.94), 0, 0.024);
  });
  if (!panel) return;
  const [a, b] = [-tip + 1.99, -tip + 2.77];
  m.scope("cooling unit", () => {
    surfaceDecal(m, "paintDark", at, n, outline(a, b, 1.56, 2.96, 0.02, 0.014), 0.004);
    surfaceDecal(m, "ribGap", at, n, [rect(a + 0.09, 1.71, b - 0.07, 2.28)], 0.004);
    surfaceDecal(m, "paintDark", at, n, [rect(a + 0.09, 2.436, b - 0.07, 2.685)], 0.004);
    for (let i = 0; i < 12; i++) { const u = a + 0.115 + i * 0.049; surfaceDecal(m, "paint", at, n, [rect(u, 2.45, u + 0.025, 2.67), ...(i > 7 ? [rect(u, 1.725, u + 0.025, 2.265)] : [])], 0.008); }
  });
}

/** A ribbed grille lying on the roof's rounded edge from u0 to u1, in `parts` lengths; its lower edge droops between its clamps. */
export function sbbRoofGrille(m: MeshBuilder, s: number, u0: number, u1: number, parts = 2, mats: readonly [string, string] = ["ribGap", "rib"], pitch = 0.11): void {
  const pts = SECTION.slice(1, 5).map(([y, w], i): Pt => [w, i ? y : y + 0.014]);
  // the normal at each point of the section
  const nor = pts.map((_, i): Pt => { const [p, q] = [pts[Math.max(0, i - 1)]!, pts[Math.min(pts.length - 1, i + 1)]!], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[1] - p[1]) / l, (p[0] - q[0]) / l]; });
  const at = (u: number, i: number, d: number): Vec3 => [s * u, pts[i]![1] + nor[i]![1] * d, s * (pts[i]![0] + nor[i]![0] * d)];
  const strip = (a: number, b: number, d: number): Vec3[] => pts.slice(1).flatMap((_, i) => [at(a, i, d), at(b, i, d), at(b, i + 1, d), at(a, i, d), at(b, i + 1, d), at(a, i + 1, d)]);
  const L = (u1 - u0) / parts;
  for (let k = 0; k < parts; k++) {
    const [a, b] = [u0 + k * L + 0.02, u0 + (k + 1) * L - 0.02];
    m.scope(`grille ${k + 1}`, () => {
      m.scope("base", () => {
        m.facets(mats[0], strip(a, b, 0.03), [0, 0.6, s]);
        // its rims down to the roof
        for (const [u, e] of [[a, -1], [b, 1]] as const) m.facets(mats[1], pts.slice(1).flatMap((_, i) => [at(u, i, -0.01), at(u, i + 1, -0.01), at(u, i + 1, 0.03), at(u, i, -0.01), at(u, i + 1, 0.03), at(u, i, 0.03)]), [s * e, 0, 0]);
        m.facets(mats[1], [at(a, 3, -0.01), at(b, 3, -0.01), at(b, 3, 0.03), at(a, 3, -0.01), at(b, 3, 0.03), at(a, 3, 0.03)], [0, 1, -s]);
        m.facets(mats[1], [at(a, 0, -0.01), at(b, 0, -0.01), at(b, 0, 0.03), at(a, 0, -0.01), at(b, 0, 0.03), at(a, 0, 0.03)], [0, -1, 0]);
      });
      m.scope("ribs", () => { const N = Math.round((b - a) / pitch), p = (b - a) / N; m.facets(mats[1], Array.from({ length: N }, (_, i) => strip(a + (i + 0.26) * p, a + (i + 0.74) * p, 0.036)).flat(), [0, 0.6, s]); });
      m.scope("clamp rail", () => m.rod("clamp", at(a, 0, 0.03), at(b, 0, 0.03), 0.02, 5));
    });
  }
}

/** SBB's wide metal letters, bars 0.03 thick on a glyph 0.38 by 0.19 m: [x0, y0, x1, y1] on a unit square. */
const GLYPH: Record<string, ReadonlyArray<readonly [number, number, number, number]>> = {
  S: [[0, 1, 1, 1], [0, 0.5, 1, 0.5], [0, 0, 1, 0], [0, 0.5, 0, 1], [1, 0, 1, 0.5]],
  B: [[0, 1, 1, 1], [0, 0.5, 1, 0.5], [0, 0, 1, 0], [0, 0, 0, 1], [1, 0, 1, 1]],
  C: [[0, 1, 1, 1], [0, 0, 1, 0], [0, 0, 0, 1]],
  F: [[0, 1, 1, 1], [0, 0.55, 0.8, 0.55], [0, 0, 0, 1]],
};
/** "SBB" or "CFF" from u0, the letters 0.70 m apart, their foot at y. */
export function sbbLetters(m: MeshBuilder, s: number, text: string, u0: number, y: number, half = HALF): void {
  const W = 0.38 - 0.03, H = 0.19 - 0.03, t = 0.015;
  [...text].forEach((ch, i) => m.scope(`${ch} ${i + 1}`, () => {
    const u = u0 + i * 0.7;
    for (const [a, b, c1, d] of GLYPH[ch]!) surfacePanel(m, "trim", onWall(s, half), out(s), a === c1 ? rect(u + a * W, y + b * H + 2 * t, u + a * W + 2 * t, y + d * H) : rect(u + a * W, y + b * H, u + c1 * W + 2 * t, y + d * H + 2 * t), -0.004, 0.016);
  }));
}
/** The running number in metal figures on the side, centred at u. */
export function sbbSideNumber(m: MeshBuilder, s: number, text: string, u: number, y: number, h = 0.19, half = HALF): void {
  const ink = { width: 0.48, weight: 0.14, gap: 0.1 };
  surfaceDecal(m, "trim", onWall(s, half), out(s), chunk(letters(text, u - wordWidth(text, h, ink) / 2, y, h, false, ink)), 0.008);
}
const chunk = (t: ReadonlyArray<[number, number]>): Ring[] => { const r: Ring[] = []; for (let i = 0; i + 2 < t.length; i += 3) r.push([t[i]!, t[i + 1]!, t[i + 2]!]); return r; };

// --- the bogie ---------------------------------------------------------------------------

export const WHEEL_R = 0.63;
/** A two-axle bogie: spoked wheels, round axle box caps between two coils each, and the body's coils in a low trough at the middle. */
export function sbbBogie(m: MeshBuilder, xc: number, halfBase = 1.4): void {
  const N = 22, ay = WHEEL_R * Math.cos(Math.PI / N);
  m.bogie(() => {
    for (const dx of [-halfBase, halfBase])
      m.scope("wheelset", () => {
        const x = xc + dx, axle = ngon(6, 0.09, 0, x, ay);
        m.sweep("steel", "z", axle, -0.9, axle, 0.9);
        for (const s of [-1, 1]) {
          sweepZ(m, "tyre", ngon(N, WHEEL_R, 0, x, ay), side(s, 0.665, 0.8));
          const at: Place = (u, v, d) => [x + u, ay + v, s * (0.8 + d)];
          m.scope("web", () => surfaceDecal(m, "gap", at, [0, 0, s], [ngon(16, 0.53, 0, 0, 0)], 0.004));
          m.scope("spokes", () => surfaceDecal(m, "spoke", at, [0, 0, s], Array.from({ length: 9 }, (_, i): Ring => {
            const a = (2 * Math.PI * i) / 9, [cx, cy] = [Math.cos(a), Math.sin(a)];
            return [[0.15 * cx + 0.045 * cy, 0.15 * cy - 0.045 * cx], [0.52 * cx + 0.035 * cy, 0.52 * cy - 0.035 * cx], [0.52 * cx - 0.035 * cy, 0.52 * cy + 0.035 * cx], [0.15 * cx - 0.045 * cy, 0.15 * cy + 0.045 * cx]];
          }), 0.012));
          m.scope("axle box", () => {
            sweepZ(m, "bogie", ngon(10, 0.21, 0, x, ay), side(s, 0.85, 1.17));
            sweepZ(m, "bogieLight", ngon(8, 0.14, 0, x, ay), side(s, 1.17, 1.25));
            sweepZ(m, "bogie", [[x - 0.48, ay - 0.17], [x + 0.48, ay - 0.17], [x + 0.44, ay - 0.09], [x - 0.44, ay - 0.09]], side(s, 0.9, 1.14));
          });
          m.scope("primary suspension", () => { for (const d of [-0.34, 0.34]) coil(m, "spring", x + d, s * 1.03, ay - 0.1, 0.83, 0.115, 2, 6); });
        }
        const motor = ngon(8, 0.34, 0, x - Math.sign(dx) * 0.55, ay + 0.02);
        m.sweep("sillDark", "z", motor, -0.6, motor, 0.6);
      });
    m.scope("frame", () => {
      const L = halfBase + 0.62;
      for (const s of [-1, 1]) block(m, "bogie", xc - L, xc + L, 0.8, 1.06, ...side(s, 0.88, 1.18));
      for (const e of [-1, 1]) block(m, "bogie", ...along(e, e * xc + L - 0.14, e * xc + L), 0.72, 1.05, -0.9, 0.9);
      block(m, "bogie", xc - 0.35, xc + 0.35, 0.55, 1.05, -0.89, 0.89);
    });
    m.scope("secondary suspension", () => {
      for (const s of [-1, 1]) {
        block(m, "bogieLight", xc - 0.53, xc + 0.53, 0.3, 0.45, ...side(s, 1.12, 1.4));
        block(m, "bogie", xc - 0.24, xc + 0.24, 0.45, 0.48, ...side(s, 1.14, 1.38));
        coil(m, "spring", xc, s * 1.26, 0.48, SILL - 0.01, 0.19, 2, 8);
        for (const k of [-1, 1]) block(m, "bogie", xc + k * 0.45 - 0.05, xc + k * 0.45 + 0.05, 0.42, SILL - 0.01, ...side(s, 1.16, 1.3));
        m.rod("bogieLight", [xc - 0.5, 0.52, s * 1.42], [xc - 0.38, 0.84, s * 1.42], 0.035, 6);
      }
    });
    m.scope("brake gear", () => { for (const e of [-1, 1]) for (const s of [-1, 1]) m.rod("bogie", [xc + e * (halfBase + 0.68), 0.3, s * 0.74], [xc + e * (halfBase + 0.62), 0.8, s * 0.74], 0.045, 5); });
  });
}
