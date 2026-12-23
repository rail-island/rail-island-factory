// The SBB Ae 8/14 No. 11852 "Landilok" of 1939 by SLM and MFO, the streamlined third of the three
// Ae 8/14 double locomotives, drawn from SBB's own type sheet (drawing 43.381, 1:50, 1939) and
// photographs (assets/sbb-ae814/SOURCES.md, docs/models/recognisable-locos.md), as it stood in the
// Swiss Museum of Transport in Lucerne.
//
// Two halves, each one body with one cab, coupled back to back and hinged at x = 0. A half is drawn in
// its own frame - the joint at x = 0, the cab at +x - and the rear one turned about. The halves
// differ only on the roof: the front one carries the main switch and the isolators.
// Metres, +X forward, +Y up, +Z right; the front of a face is described as its viewer sees it.

import { MeshBuilder, ngon, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { KIT_PALETTE, c, lerpTable, rect, roundRect, surfaceDecal, surfacePanel, sweepZ, type Place } from "./czElectricKit.ts";
import { drawCabFace, type SeriesCabFace } from "./seriesCab.ts";
import { inRoundRect, type CabNose, type NoseLayer, type NoseQuery, type Pt } from "./cabNose.ts";
import { liftable } from "./liftable.ts";
import { RAIL_COLLECTOR_TOP } from "./collector.ts";
import { articulate, knee } from "./tramKit.ts";
import { fitUnit, turnBody, type UnitBody } from "./lodUnits.ts";
import { LOD_GLASS, lodBogie, type LodPart } from "./lodKit.ts";

/** |x| of the buffer heads: 34.01 m over them. */
export const BUFFERS = 17.005;
/** A half's axles from the joint, as the type sheet dimensions them, and which are driven. */
export const AXLES = [[14.505, false], [12.005, true], [10.005, true], [8.255, false], [6.505, true], [4.505, true], [2.005, false]] as const;
/** The driven and the carrying wheels' radii. */
export const DRIVER = 0.675, CARRIER = 0.475;
/** Heights: the cab's foot, the skirt's edge between the cabs, the two mouldings, the eave, the crown. */
export const Y = { foot: 0.53, skirt: 0.89, line: 1.42, belt: 2.375, eave: 3.36, crown: 4.06 } as const;
/** The body's half width, narrowed toward the joint; where the end wall stands. */
export const HALF = 1.49, NECK = 1.43, WALL = 0.225;
/** The face's tip (at the chin) and where the face meets the straight body: under the first roof band. */
export const TIP = 16.44, JOIN = 13.81;
/** The bands round body and roof, over the panels' joints. */
export const BANDS = [13.81, 9.52, 6.99, 2.71, 0.265] as const;
/** Each half's openings from the cab back: [x0, x1], louvres or a window; they mirror about the middle axle. */
const FIRST = [[13.42, 13.74, "louvre"], [12.21, 13.33, "window"], [11.04, 12.04, "louvre"], [9.75, 10.87, "window"]] as const;
export const OPENINGS: ReadonlyArray<readonly [number, number, "louvre" | "window"]> = [...FIRST, ...FIRST.map(([a, b, k]) => [16.51 - b, 16.51 - a, k] as const)];
const OPEN_Y = [2.44, 3.23] as const;
/** The windscreens as seen from ahead: the narrow middle one and the outer ones, |lat| and heights. */
export const SCREENS = { mid: 0.21, outer: [0.445, 1.165], y: [2.44, 3.24] } as const;
/** The pantograph: its middle, pivots, knees and head. */
export const PAN = { x: 4.06, pivot: 0.5, base: 4.17, lower: 1.245, head: 0.07, folded: 4.42 } as const;
export const AE814_NUMBER = "11852";


const PALETTE: Record<string, MaterialSpec> = {
  ...KIT_PALETTE,
  paint: c("#2e775f", 0.42), seam: c("#1b4a3a", 0.7), roof: c("#aaa59f", 0.75), roofSeam: c("#7f7a75", 0.8),
  rim: c("#6b9685", 0.5), slat: c("#3a8168", 0.55), slatGap: c("#15211c", 0.9),
  digit: { color: "#b2b7b5", metallic: 0.3, roughness: 0.45 }, metal: { color: "#c9ccca", metallic: 0.3, roughness: 0.4 }, brass: { color: "#a9843f", metallic: 0.3, roughness: 0.45 },
  bufferGrey: c("#3d4246", 0.6), tread: c("#8b9190", 0.6), black: c("#1e1f21", 0.7), under: c("#232527", 0.85), bellows: c("#33383a", 0.9),
  cooler: c("#4d5150", 0.75), coolerRib: c("#626765", 0.75), wheel: c("#3c3f42", 0.6), spoke: c("#4a4d50", 0.7), gap: c("#17181a", 0.9), bogie: c("#2f3234", 0.8),
  pantograph: { color: "#6a6e71", metallic: 0.2, roughness: 0.6 }, fairing: c("#a9abaa", 0.6), carbon: c("#2a2b2d", 0.7),
  bus: c("#a04a36", 0.5), insulator: c("#4d3830", 0.45), insulatorGreen: c("#587567", 0.45), cock: c("#c3202b", 0.5), white: c("#e9e9e2", 0.55),
};

// --- the lettering --------------------------------------------------------------------------------

/** A stroke of width `t` along a line of points, mitred at the bends. */
function stroke(line: Pt[], t: number, closed = false): Pt[] {
  const n = line.length, dir = (a: Pt, b: Pt): Pt => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const edge = line.map((p, i): [Pt, Pt] => {
    const a = i > 0 || closed ? dir(line[(i + n - 1) % n]!, p) : dir(p, line[i + 1]!), b = i < n - 1 || closed ? dir(p, line[(i + 1) % n]!) : a;
    const k = t / 2 / (1 + a[0] * b[0] + a[1] * b[1]), d: Pt = [-(a[1] + b[1]) * k, (a[0] + b[0]) * k];
    return [[p[0] + d[0], p[1] + d[1]], [p[0] - d[0], p[1] - d[1]]];
  });
  const out: Pt[] = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) { const [a, b] = edge[i]!, [e, d] = edge[(i + 1) % n]!; out.push(a, b, d, a, d, e); }
  return out;
}
/** The plate digits and the small class lettering, one unit high: width and strokes (a `true` closes one). */
const GLYPHS: Record<string, { w: number; lines: ReadonlyArray<readonly [Pt[], boolean?]> }> = {
  "1": { w: 0.18, lines: [[[[0.09, 0], [0.09, 1]]]] },
  "2": { w: 0.6, lines: [[[[0.09, 0.68], [0.09, 0.78], [0.2, 0.91], [0.4, 0.91], [0.51, 0.78], [0.51, 0.62], [0.13, 0.09], [0.6, 0.09]]]] },
  "4": { w: 0.62, lines: [[[[0.62, 0.29], [0.11, 0.29], [0.42, 1]]], [[[0.45, 0], [0.45, 0.2]]]] },
  "5": { w: 0.6, lines: [[[[0.56, 0.91], [0.13, 0.91], [0.1, 0.52], [0.24, 0.6], [0.4, 0.6], [0.51, 0.48], [0.51, 0.22], [0.4, 0.09], [0.2, 0.09], [0.09, 0.22]]]] },
  "8": { w: 0.6, lines: [[[[0.2, 0.09], [0.4, 0.09], [0.51, 0.2], [0.51, 0.4], [0.4, 0.52], [0.2, 0.52], [0.09, 0.4], [0.09, 0.2]], true], [[[0.12, 0.6], [0.12, 0.8], [0.22, 0.91], [0.38, 0.91], [0.48, 0.8], [0.48, 0.6]]]] },
  A: { w: 0.7, lines: [[[[0.08, 0], [0.35, 0.86], [0.62, 0]]], [[[0.24, 0.24], [0.46, 0.24]]]] },
  e: { w: 0.52, lines: [[[[0.16, 0.35], [0.44, 0.35], [0.44, 0.5], [0.34, 0.6], [0.18, 0.6], [0.08, 0.5], [0.08, 0.18], [0.18, 0.08], [0.46, 0.08]]]] },
  "/": { w: 0.4, lines: [[[[0.05, 0], [0.35, 1]]]] },
  " ": { w: 0.3, lines: [] },
};
/** `text` centred on u = 0, its foot at v, h high, as triangles. */
function word(text: string, v: number, h: number, gap = 0.17, t = 0.18): Pt[] {
  const width = [...text].reduce((w, ch) => w + GLYPHS[ch]!.w + gap, -gap), out: Pt[] = [];
  let u = -width / 2;
  for (const ch of text) {
    for (const [line, closed] of GLYPHS[ch]!.lines) for (const [a, b] of stroke(line, t, closed)) out.push([(u + a) * h, v + b * h]);
    u += GLYPHS[ch]!.w + gap;
  }
  return out;
}

// --- the body's section -----------------------------------------------------------------------

/** The roof from the eave to the crown, as [y, half width]: the type sheet's arc, its shoulders filled out as photographed. */
const ARC: Pt[] = [[3.5, 1.42], [3.66, 1.3], [3.8, 1.1], [3.94, 0.8], [4.03, 0.42], [Y.crown, 0.15]];
const SECTION: Pt[] = [[Y.foot, 1.4], [0.62, 1.45], [0.73, 1.478], [Y.skirt, HALF], [Y.eave, HALF], ...ARC];
const half = (y: number): number => lerpTable(SECTION, y);
/** How much the body narrows toward the joint. */
const neck = (x: number): number => (x >= BANDS[3] ? 1 : (NECK + ((HALF - NECK) * Math.max(0, x - WALL)) / (BANDS[3] - WALL)) / HALF);
/** The body's lower edge: deep at the cab, swept up over the first driving wheel. */
const LOWER: ReadonlyArray<readonly [number, number]> = [[12.45, Y.skirt], [12.75, 0.862], [13.0, 0.78], [13.22, 0.65], [13.43, Y.foot]];
const lower = (x: number): number => lerpTable(LOWER, x);
/** Points on side s's wall: x, height, off it. */
const onWall = (s: number): Place => (x, y, d) => [x, y, s * (half(y) * neck(x) + d)];
/** The same laid out for a reader before it: u to the reader's right of `cx`. */
const facing = (s: number, cx: number): Place => (u, y, d) => onWall(s)(cx + s * u, y, d);
const tris = (t: ReadonlyArray<readonly [number, number]>): Ring[] => { const r: Ring[] = []; for (let i = 0; i + 2 < t.length; i += 3) r.push([[...t[i]!], [...t[i + 1]!], [...t[i + 2]!]]); return r; };
const quad = (a: Vec3, b: Vec3, d: Vec3, e: Vec3): Vec3[] => [a, b, d, a, d, e];
/** Hairlines round a rectangle, `t` wide. */
const frameOf = (x0: number, y0: number, x1: number, y1: number, t: number): Ring[] => [rect(x0, y0, x0 + t, y1), rect(x1 - t, y0, x1, y1), rect(x0 + t, y0, x1 - t, y0 + t), rect(x0 + t, y1 - t, x1 - t, y1)];

function shell(m: MeshBuilder): void {
  const xs = [WALL, BANDS[3], ...LOWER.map(([x]) => x), JOIN];
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right wall" : "left wall", () => {
      const at = onWall(s);
      m.scope("paint", () => {
        for (let i = 1; i < xs.length; i++) {
          const [a, b] = [xs[i - 1]!, xs[i]!], [la, lb] = [lower(a), lower(b)];
          // under the skirt's line in three rows, following the turned-in foot
          if (la < Y.skirt - 1e-6 || lb < Y.skirt - 1e-6)
            for (let k = 0; k < 3; k++) {
              const y = (l: number, j: number): number => l + ((Y.skirt - l) * j) / 3;
              m.facets("paint", quad(at(a, y(la, k), 0), at(b, y(lb, k), 0), at(b, y(lb, k + 1), 0), at(a, y(la, k + 1), 0)), [0, 0, s]);
            }
          m.facets("paint", quad(at(a, Y.skirt, 0), at(b, Y.skirt, 0), at(b, Y.eave, 0), at(a, Y.eave, 0)), [0, 0, s]);
        }
      });
      m.scope("roof", () => {
        const rows = [[Y.eave, HALF] as Pt, ...ARC];
        for (const [a, b] of [[WALL, BANDS[3]], [BANDS[3], JOIN]] as const)
          for (let k = 1; k < rows.length; k++) m.facets("roof", quad(at(a, rows[k - 1]![0], 0), at(b, rows[k - 1]![0], 0), at(b, rows[k]![0], 0), at(a, rows[k]![0], 0)), [0, 1, s]);
      });
    });
  const top = ARC[ARC.length - 1]!;
  m.scope("crown", () => m.cap("roof", [[WALL, -top[1] * neck(WALL)], [WALL, top[1] * neck(WALL)], [BANDS[3], top[1]], [JOIN, top[1]], [JOIN, -top[1]], [BANDS[3], -top[1]]], top[0]));
  m.scope("floor", () => {
    for (let i = 1; i < xs.length; i++) {
      const [a, b] = [xs[i - 1]!, xs[i]!], p = (x: number, s: number): Vec3 => onWall(s)(x, lower(x), 0);
      m.facets("under", quad(p(a, -1), p(b, -1), p(b, 1), p(a, 1)), [0, -1, 0]);
    }
  });
  // the end wall at the joint
  m.scope("end wall", () => {
    const ring = [[Y.skirt, HALF] as Pt, [Y.eave, HALF] as Pt, ...ARC], p = (s: number) => ring.map(([y]) => onWall(s)(WALL, y, 0));
    const pts = [...p(1), ...p(-1).reverse()];
    m.facets("seam", pts.slice(2).flatMap((q, k) => [pts[0]!, pts[k + 1]!, q]), [-1, 0, 0]);
  });
}

/** The bands over the panel joints, up both sides and over the roof. */
function bands(m: MeshBuilder): void {
  const w = 0.034, d = 0.016;
  for (const x of BANDS)
    m.scope(`band ${x}`, () => {
      for (const s of [-1, 1]) {
        const at = onWall(s), y0 = Math.max(lower(x), Y.foot) + 0.002;
        const rows = [...(y0 < Y.skirt ? [y0, 0.62, 0.73] : []), Y.skirt + (y0 >= Y.skirt ? 0.002 : 0), Y.eave];
        surfacePanel(m, "paint", at, [0, 0, s], rect(x - w, rows[0]!, x + w, Y.eave), -0.004, d, [], rows.slice(1, -1));
        const arc = [[Y.eave, HALF] as Pt, ...ARC].map(([y, z]): [Vec3, Vec3] => {
          const n: Vec3 = [0, (y - Y.crown + 1.936) / 1.936, (s * z) / 1.936], k = neck(x);
          return [[x, y, s * z * k], [x, y + n[1] * d, s * z * k + n[2] * d]];
        });
        for (let i = 1; i < arc.length; i++) {
          const [[p0, q0], [p1, q1]] = [arc[i - 1]!, arc[i]!], X = (p: Vec3, dx: number): Vec3 => [p[0] + dx, p[1], p[2]];
          m.facets("roof", quad(X(q0, -w), X(q0, w), X(q1, w), X(q1, -w)), [0, 1, s]);
          for (const e of [-1, 1]) m.facets("roofSeam", quad(X(p0, e * w), X(q0, e * w), X(q1, e * w), X(p1, e * w)), [e, 0, 0]);
        }
      }
      const q = ARC[ARC.length - 1]!;
      m.cap("roof", rect(x - w, -q[1] * neck(x), x + w, q[1] * neck(x)), q[0] + d - 0.0003);
    });
}

function louvre(m: MeshBuilder, s: number, a: number, b: number): void {
  const at = onWall(s), [y0, y1] = OPEN_Y, r = 0.075, n = b - a > 0.5 ? 20 : 18, p = (y1 - y0 - 0.03) / n;
  surfaceDecal(m, "slatGap", at, [0, 0, s], [roundRect(a, b, y0, y1, r, 2)], 0.004);
  for (let i = 0; i < n; i++) {
    const y = y0 + 0.015 + i * p, near = Math.min(y - y0, y1 - y - p), cut = near < r ? 0.055 * (1 - near / r) + 0.012 : 0.012;
    m.facets("slat", quad(at(a + cut, y, 0.02), at(b - cut, y, 0.02), at(b - cut, y + p * 0.55, 0.008), at(a + cut, y + p * 0.55, 0.008)), [0, 0.3, s]);
    m.facets("slat", quad(at(a + cut, y, 0.005), at(b - cut, y, 0.005), at(b - cut, y, 0.02), at(a + cut, y, 0.02)), [0, -1, 0]);
  }
}

/** A window: the thin bright edge of its frame and the pane. */
function pane(m: MeshBuilder, s: number, a: number, b: number, y0: number, y1: number, r = 0.085): void {
  const at = onWall(s), n: Vec3 = [0, 0, s];
  m.scope("frame", () => surfacePanel(m, "rim", at, n, roundRect(a, b, y0, y1, r, 2), -0.004, 0.01));
  m.scope("pane", () => surfaceDecal(m, "glass", at, n, [roundRect(a + 0.022, b - 0.022, y0 + 0.022, y1 - 0.022, r - 0.02, 2)], 0.014));
}

function bodySide(m: MeshBuilder, s: number): void {
  const at = onWall(s), n: Vec3 = [0, 0, s];
  m.scope("machine room", () => OPENINGS.forEach(([a, b, kind], i) => m.scope(`${kind} ${i + 1}`, () => (kind === "louvre" ? louvre(m, s, a, b) : pane(m, s, a, b, OPEN_Y[0], OPEN_Y[1])))));
  m.scope("cab door", () => {
    m.scope("joint", () => surfaceDecal(m, "seam", at, n, frameOf(13.95, 1.5, 14.55, 3.31, 0.016), 0.004));
    m.scope("sill", () => surfacePanel(m, "metal", at, n, rect(13.97, 1.52, 14.53, 1.56), -0.004, 0.02));
    pane(m, s, 14.05, 14.45, 2.44, 3.23, 0.07);
    m.scope("handle", () => m.rod("metal", at(14.47, 2.3, 0.03), at(14.36, 2.3, 0.03), 0.013, 4));
  });
  m.scope("door rails", () => {
    for (const x of [13.88, 14.62]) {
      m.rod("rim", at(x, 0.98, 0.04), at(x, 2.88, 0.04), 0.0145, 6);
      for (const y of [1.0, 2.86]) m.rod("rim", at(x, y, -0.01), at(x, y, 0.04), 0.012, 4, false);
    }
  });
  // three steps let into the side under the door, each arched at the top
  m.scope("steps", () => {
    for (const [y0, y1] of [[1.1, 1.29], [0.8, 0.99], [0.55, 0.71]] as const) {
      const q: Ring = [[14.02, y0], [14.48, y0], [14.48, y1 - 0.09], [14.45, y1 - 0.03], [14.39, y1], [14.11, y1], [14.05, y1 - 0.03], [14.02, y1 - 0.09]];
      surfacePanel(m, "gap", at, n, q, -0.006, 0.006, [], [0.62, 0.73, Y.skirt]);
      m.facets("seam", quad(at(14.03, y0 + 0.005, 0.011), at(14.47, y0 + 0.005, 0.011), at(14.47, y0 + 0.03, 0.008), at(14.03, y0 + 0.03, 0.008)), [0, 1, s]);
    }
  });
  m.scope("mouldings", () => {
    for (const [y, h] of [[Y.line, 0.017], [Y.belt, 0.017]] as const)
      for (const [a, b] of [[WALL + 0.08, BANDS[3]], [BANDS[3], JOIN]] as const) surfacePanel(m, "paint", at, n, rect(a, y - h, b, y + h), -0.004, 0.011);
    // each line's shadow edge, and the gutter
    for (const y of [Y.line, Y.belt]) surfaceDecal(m, "seam", at, n, [rect(WALL + 0.08, y - 0.029, BANDS[3], y - 0.017), rect(BANDS[3], y - 0.029, JOIN, y - 0.017)], 0.004);
    for (const [a, b] of [[WALL + 0.08, BANDS[3]], [BANDS[3], JOIN]] as const) surfacePanel(m, "paint", at, n, rect(a, 3.335, b, 3.365), -0.004, 0.026);
  });
  m.scope("panel joints", () => surfaceDecal(m, "seam", at, n, [
    ...frameOf(13.45, 2.16, 13.71, 2.33, 0.01), ...frameOf(2.8, 2.16, 3.06, 2.33, 0.01),
    // the flap by the joint
    ...frameOf(1.25, 1.5, 2.52, 1.95, 0.014),
    ...[[12.07, 13.67], [10.1, 10.99], [5.52, 6.41], [2.84, 4.44]].map(([a, b]) => rect(a!, 1.135, b!, 1.143) as Ring),
  ], 0.004));
  m.scope("bolts", () => surfaceDecal(m, "seam", at, n, Array.from({ length: 38 }, (_, i) => rect(0.55 + i * 0.32, 0.945, 0.575 + i * 0.32, 0.97) as Ring), 0.004));
  m.scope("number", () => {
    const p = facing(s, 8.255);
    surfaceDecal(m, "digit", p, n, tris(word(AE814_NUMBER, 1.84, 0.175)), 0.016);
    surfaceDecal(m, "white", p, n, tris(word("Ae 8/14", 1.6, 0.075, 0.15, 0.15)), 0.006);
  });
  m.scope("makers' plates", () => {
    for (const x of [7.29, 9.23]) {
      surfacePanel(m, "metal", at, n, rect(x - 0.2, 1.85, x + 0.2, 1.99), -0.004, 0.01);
      surfaceDecal(m, "bufferGrey", at, n, [1.875, 1.91, 1.945].map((y) => rect(x - 0.16, y, x + 0.16, y + 0.016) as Ring), 0.014);
    }
  });
  // the oil coolers: two long rounded troughs hung over the wheels, parted at the middle axle
  m.scope("oil coolers", () => {
    const q: Ring = ([[1.15, 0.885], [1.15, 0.53], [1.34, 0.52], [1.45, 0.6], [1.495, 0.74], [1.49, 0.885]] as Ring).map(([z, y]) => [s * z, y]);
    const r: Ring = ([[1.2, 0.884], [1.2, 0.515], [1.345, 0.505], [1.462, 0.592], [1.508, 0.738], [1.502, 0.884]] as Ring).map(([z, y]) => [s * z, y]);
    for (const [a, b] of [[8.43, 11.71], [4.8, 8.08]] as const) {
      m.sweep("cooler", "x", q, a, q, b);
      for (const x of [a, (a + b) / 2, b]) m.sweep("coolerRib", "x", r, x - 0.022, r, x + 0.022);
    }
  });
}

// --- the cab end --------------------------------------------------------------------------------

/** The middle line, [y, d behind the tip], from the type sheet's side view; the roof's brow from the photographs, where it stands fuller. */
const PROFILE: Pt[] = [
  [Y.foot, 0.34], [0.62, 0.15], [0.73, 0.05], [Y.skirt, 0], [1.25, 0.09], [Y.line, 0.13], [Y.belt, 0.37], [Y.eave, 0.62], [3.45, 0.645], [3.54, 0.675], [3.66, 0.74], [3.8, 0.88], [3.94, 1.25], [4.03, 1.8], [ARC[ARC.length - 1]![0], TIP - JOIN],
];
const onFace = (q: NoseQuery): boolean => Math.abs(q.u) <= 2;
const screen = (cx: number, hw: number, g: number, r: number) => (q: NoseQuery): boolean => onFace(q) && inRoundRect(q.lat, q.y, cx, (SCREENS.y[0] + SCREENS.y[1]) / 2, hw + g, (SCREENS.y[1] - SCREENS.y[0]) / 2 + g, r);
/** The cab's side window: its front edge leans with the face, its rear edge stands upright; `g` its frame. */
function cabPane(q: NoseQuery, g: number): boolean {
  if (q.y < 2.45 - g || q.y > 3.22 + g) return false;
  const lean = TIP - 15.34 + ((q.y - 2.45) * 0.2) / 0.77;
  const near = Math.min(q.d - lean + g, TIP - 14.7 + g - q.d), r = 0.08, dy = Math.max(2.45 - g + r - q.y, q.y - 3.22 - g + r, 0);
  return near >= 0 && (near >= r || dy === 0 || (r - near) ** 2 + dy * dy <= r * r);
}
const HEADLAMP = { lat: 0.9, y: 1.77 } as const;

function face(): SeriesCabFace {
  const [o0, o1] = SCREENS.outer, ys = { face: true, y: [2.35, 3.3] as const }, sideY = { y: [2.35, 3.3] as const };
  const layers: NoseLayer[] = [];
  for (const [name, cx, hw, r] of [["left", -(o0 + o1) / 2, (o1 - o0) / 2, 0.11], ["middle", 0, SCREENS.mid, 0.11], ["right", (o0 + o1) / 2, (o1 - o0) / 2, 0.11]] as const)
    layers.push({ mat: "seam", name: `screen edge ${name}`, where: ys, inside: screen(cx, hw, 0.02, r + 0.02) }, { mat: "glass", name: `windscreen ${name}`, where: ys, inside: screen(cx, hw, 0, r) });
  for (const s of [-1, 1])
    layers.push({ mat: "rim", name: s < 0 ? "side pane edge left" : "side pane edge right", where: sideY, inside: (q) => q.lat * s > 0 && cabPane(q, 0.02) }, { mat: "glass", name: s < 0 ? "side pane left" : "side pane right", where: sideY, inside: (q) => q.lat * s > 0 && cabPane(q, 0) });
  return {
    dJoin: TIP - JOIN, dSide: 1.02, profile: PROFILE,
    corner: [[Y.foot, 0.36], [ARC[2]![0], 0.36], [Y.crown, 0.1]], cornerDepth: [[Y.foot, 0.6], [Y.eave, 0.6], [3.8, 0.42], [Y.crown, 0.25]],
    bulge: [[Y.foot, 0.31], [Y.eave, 0.31], [Y.crown, 0.1]],
    cols: [4, 5, 1, 1], tolerance: 0.018,
    rows: [Y.foot, 0.62, 0.73, Y.skirt, Y.line, Y.belt, 2.85, Y.eave, 3.45, 3.54, ...ARC.map(([y]) => y)],
    roofFrom: Y.eave, wrap: true, panes: [], layers, fittings: noseFittings,
  };
}

function noseFittings(m: MeshBuilder, n: CabNose): void {
  const at = (lat: number, y: number, o: number): Vec3 => { const g = n.frameAt(lat, y); return [g.p[0] + g.n[0] * o, g.p[1] + g.n[1] * o, g.p[2] + g.n[2] * o]; };
  /** Rings about a fore-and-aft axis at the viewer's (lat, y), from x0 to x1. */
  const drum = (mat: string, lat: number, y: number, r: number, x0: number, x1: number, k = 14, r1 = r): void => m.sweep(mat, "x", ngon(k, r, Math.PI / k, -lat, y), x0, ngon(k, r1, Math.PI / k, -lat, y), x1);
  // the mouldings and the gutter, on round both corners to the straight body
  m.scope("mouldings", () => {
    const us = [0, 0.25, 0.5, 0.75, 1, 1.2, 1.4, 1.6, 1.8, 2, 3, 4], all = [...us.slice(1).reverse().map((u) => -u), ...us];
    for (const [y, h, o] of [[Y.line, 0.017, 0.011], [Y.belt, 0.017, 0.011], [3.35, 0.015, 0.012]] as const) {
      const run = all.map((u) => { const g = n.at(u, y).p, k = n.normal(u, y), l = Math.hypot(k[0], k[2]); return { o: y > 3 && Math.abs(u) > 1.5 ? 0.026 : o, p: g, k: [k[0] / l, 0, k[2] / l] as Vec3 }; });
      const pt = (i: number, dy: number, d: number): Vec3 => [run[i]!.p[0] + run[i]!.k[0] * d - (dy * 0.25) * Math.abs(run[i]!.k[0]), y + dy, run[i]!.p[2] + run[i]!.k[2] * d];
      for (let i = 1; i < run.length; i++) {
        const k: Vec3 = [run[i]!.k[0] + run[i - 1]!.k[0], 0, run[i]!.k[2] + run[i - 1]!.k[2]];
        m.facets("paint", quad(pt(i - 1, -h, run[i - 1]!.o), pt(i, -h, run[i]!.o), pt(i, h, run[i]!.o), pt(i - 1, h, run[i - 1]!.o)), k);
        m.facets("paint", quad(pt(i - 1, h, -0.01), pt(i, h, -0.01), pt(i, h, run[i]!.o), pt(i - 1, h, run[i - 1]!.o)), [0, 1, 0]);
        if (y < 3) m.facets("seam", quad(pt(i - 1, -h - 0.012, 0.004), pt(i, -h - 0.012, 0.004), pt(i, -h, 0.004), pt(i - 1, -h, 0.004)), k);
        m.facets("seam", quad(pt(i - 1, -h, -0.01), pt(i, -h, -0.01), pt(i, -h, run[i]!.o), pt(i - 1, -h, run[i - 1]!.o)), [0, -1, 0]);
      }
    }
  });
  // two hinged doors in the lower front, each with its headlamp
  m.scope("front doors", () => {
    const line = (a: Pt, b: Pt): Pt[] => {
      const k = Math.max(1, Math.round(Math.abs(b[0] - a[0]) / 0.14)), out: Pt[] = [], t = 0.006;
      for (let i = 0; i < k; i++) {
        const p = (j: number): Pt => [a[0] + ((b[0] - a[0]) * j) / k, a[1] + ((b[1] - a[1]) * j) / k], [q, r] = [p(i), p(i + 1)];
        if (a[1] === b[1]) out.push([q[0], q[1] - t], [r[0], r[1] - t], [r[0], r[1] + t], [q[0], q[1] - t], [r[0], r[1] + t], [q[0], q[1] + t]);
        else out.push([q[0] - t, q[1]], [q[0] + t, q[1]], [r[0] + t, r[1]], [q[0] - t, q[1]], [r[0] + t, r[1]], [r[0] - t, r[1]]);
      }
      return out;
    };
    for (const s of [-1, 1]) {
      const [a, b, y0, y1] = [s * 0.375, s * 1.16, 1.465, 2.28];
      n.decal("seam", [...line([a, y0], [b, y0]), ...line([a, y1], [b, y1])], 0.004);
      for (const x of [a, b]) n.decal("seam", line([x, y0], [x, y1]), 0.0045);
      for (const y of [1.6, 1.89, 2.18]) n.plate("paint", b, y, rect(-0.013, -0.04, 0.013, 0.04) as Pt[], 0.018, 0.03);
    }
  });
  m.scope("headlamps", () => {
    for (const s of [-1, 1]) {
      const { lat, y } = HEADLAMP;
      drum("paint", s * lat, y, 0.135, 15.8, 16.18);
      drum("seam", s * lat, y, 0.143, 16.145, 16.2);
      drum("metal", s * lat, y, 0.122, 16.17, 16.212);
      drum("lampHead", s * lat, y, 0.103, 16.2, 16.218, 12);
    }
  });
  // the lamp housing on the brow: the big lamp over the red one, the box run out into the roof
  m.scope("roof lamps", () => {
    sweepZ(m, "roof", [[15.8, 3.37], [15.89, 3.8], [14.9, 3.945], [15.0, 3.6]], [-0.125, 0.125]);
    drum("roof", 0, 3.745, 0.128, 15.8, 15.95);
    drum("metal", 0, 3.745, 0.122, 15.91, 15.965);
    drum("lampHead", 0, 3.745, 0.1, 15.94, 15.972, 12);
    drum("roof", 0, 3.5, 0.112, 15.78, 15.95);
    drum("black", 0, 3.5, 0.1, 15.91, 15.962);
    m.scope("red lamp", () => drum("lampRed", 0, 3.5, 0.08, 15.94, 15.969, 12));
  });
  m.scope("number", () => {
    n.decal("digit", word(AE814_NUMBER, 1.795, 0.183, 0.19), 0.01);
  });
  m.scope("screen rails", () => {
    for (const s of [-1, 1]) {
      const run = [0.4, 0.68, 0.96, 1.22].map((l) => at(s * l, 2.39, 0.06));
      for (let i = 1; i < run.length; i++) m.rod("paint", run[i - 1]!, run[i]!, 0.013, 5);
      for (const [l, k] of [[0.4, 0], [1.22, 3]] as const) m.rod("paint", at(s * l, 2.39, -0.01), run[k]!, 0.012, 4, false);
    }
  });
  // hung over the outer screens; both blades lean the same way
  m.scope("wipers", () => {
    for (const [a, b, d, y1] of [[-0.78, -0.62, -0.49, 2.83], [0.8, 0.86, 0.9, 2.68]] as const) {
      n.plate("paint", a, 3.3, rect(-0.05, -0.02, 0.05, 0.02) as Pt[], 0.06, 0.08);
      m.rod("paint", at(a, 3.29, 0.05), at(b, 3.05, 0.04), 0.011, 4);
      m.rod("black", at(a + (b - a) * 0.6, 3.17, 0.028), at(d, y1, 0.028), 0.01, 4);
    }
  });
}

/** Buffers with wide plates in green boxes, treads, the coupling with its hose, the rail guards. */
function beam(m: MeshBuilder): void {
  const Y0 = 1.05;
  m.scope("buffers", () => {
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right" : "left", () => {
        const z = s * 0.875, back = roundRect(z - 0.26, z + 0.26, 0.86, 1.26, 0.03, 1), front = roundRect(z - 0.225, z + 0.225, 0.87, 1.235, 0.03, 1);
        m.sweep("paint", "x", back, 15.75, front, 16.6);
        m.facets("tread", quad([16.05, 1.2549, z - 0.21], [16.58, 1.2392, z - 0.19], [16.58, 1.2392, z + 0.19], [16.05, 1.2549, z + 0.21]), [0, 1, 0]);
        m.sweep("bufferGrey", "x", rect(z - 0.18, 0.9, z + 0.18, 1.2), 16.58, rect(z - 0.18, 0.9, z + 0.18, 1.2), 16.625);
        m.sweep("bufferGrey", "x", ngon(12, 0.115, 0, z, Y0), 16.6, ngon(12, 0.1, 0, z, Y0), 16.97);
        m.scope("head", () => { const q = roundRect(z - 0.3, z + 0.3, Y0 - 0.165, Y0 + 0.165, 0.055, 2); m.sweep("bufferGrey", "x", q, BUFFERS - 0.045, q, BUFFERS); });
        // the shunter's grip under the box and the two treads on the skirt
        m.rod("bufferGrey", [16.55, 0.88, z - 0.1], [16.55, 0.8, z], 0.012, 4); m.rod("bufferGrey", [16.55, 0.8, z], [16.55, 0.88, z + 0.1], 0.012, 4);
        m.scope("treads", () => {
          block(m, "tread", 15.86, 16.14, 0.79, 0.81, ...side(s, 1.04, 1.24));
          block(m, "tread", 15.72, 15.98, 0.39, 0.41, ...side(s, 1.06, 1.28));
          for (const x of [15.76, 15.94]) m.rod("paint", [x, 0.4, s * 1.16], [x, 0.62, s * 1.16], 0.014, 4);
        });
      });
  });
  m.scope("coupling", () => {
    block(m, "bufferGrey", 16.3, 16.47, 0.9, 1.21, -0.16, 0.16);
    block(m, "black", 16.46, 16.68, 1.0, 1.1, -0.035, 0.035);
    block(m, "black", 16.63, 16.71, 1.05, 1.17, -0.034, 0.034);
    for (const z of [-0.07, 0.07]) m.rod("bufferGrey", [16.64, 1.06, z], [16.54, 0.68, z], 0.02, 5);
    block(m, "bufferGrey", 16.49, 16.56, 0.63, 0.7, -0.11, 0.11);
    m.rod("bufferGrey", [16.54, 0.64, 0], [16.6, 0.45, -0.05], 0.016, 5);
  });
  m.scope("brake hose", () => {
    const p: Vec3[] = [[16.38, 0.92, -0.3], [16.52, 0.88, -0.3], [16.62, 0.7, -0.3], [16.58, 0.5, -0.29], [16.45, 0.42, -0.28]];
    for (let i = 1; i < p.length; i++) m.rod(i === 1 ? "bufferGrey" : "black", p[i - 1]!, p[i]!, i === 1 ? 0.035 : 0.026, 6);
    m.rod("cock", [16.48, 0.92, -0.32], [16.48, 1.03, -0.39], 0.011, 4);
  });
  m.scope("rail guards", () => {
    for (const s of [-1, 1]) sweepZ(m, "under", [[15.12, 0.54], [15.12, 0.22], [15.22, 0.13], [15.5, 0.12], [15.55, 0.2], [15.47, 0.54]], side(s, 0.56, 1.08));
    block(m, "under", 15.3, 15.4, 0.3, 0.5, -0.57, 0.57);
  });
}

// --- the running gear ------------------------------------------------------------------------------

function wheelset(m: MeshBuilder, x: number, driven: boolean): void {
  const r = driven ? DRIVER : CARRIER, N = driven ? 24 : 18, ay = r * Math.cos(Math.PI / N), spokes = driven ? 12 : 9, turn = N % 4 ? 0 : Math.PI / N; // stands on a flat
  m.scope("wheelset", () => {
    const axle = ngon(6, 0.09, 0, x, ay);
    m.sweep("under", "z", axle, -0.67, axle, 0.67, false);
    for (const s of [-1, 1]) {
      const at: Place = (u, v, d) => [x + u, ay + v, s * (0.8 + d)], n: Vec3 = [0, 0, s];
      sweepZ(m, "wheel", ngon(N, r, turn, x, ay), side(s, 0.665, 0.8));
      m.scope("web", () => surfaceDecal(m, "gap", at, n, [ngon(N, r - 0.105, turn, 0, 0)], 0.004));
      m.scope("spokes", () => surfaceDecal(m, "spoke", at, n, Array.from({ length: spokes }, (_, i): Ring => {
        const a = (2 * Math.PI * i) / spokes, [p, q] = [Math.cos(a), Math.sin(a)], o = r - 0.1;
        return [[0.1 * p + 0.045 * q, 0.1 * q - 0.045 * p], [o * p + 0.028 * q, o * q - 0.028 * p], [o * p - 0.028 * q, o * q + 0.028 * p], [0.1 * p - 0.045 * q, 0.1 * q + 0.045 * p]];
      }), 0.012));
      m.scope("hub", () => { sweepZ(m, "spoke", ngon(10, 0.16, 0, x, ay), side(s, 0.79, 0.835)); if (driven) sweepZ(m, "gap", ngon(8, 0.07, 0, x, ay), side(s, 0.83, 0.842)); });
    }
  });
}

/**
 * The seven axles in three turning groups: at either end a carrying axle with the driven one beside it (the
 * prototype's SLM bogies), between them the middle carrying axle with a driven one on each side (on the
 * prototype in the main frame, with side play), so that every wheel stays on the rails on the game's curves.
 */
export const GROUPS: ReadonlyArray<readonly [string, readonly number[]]> = [["cab bogie", [0, 1]], ["middle group", [2, 3, 4]], ["joint bogie", [5, 6]]];
function runningGear(m: MeshBuilder): void {
  for (const [name, axles] of GROUPS)
    m.scope(name, () => m.bogie(() => {
      const xs = axles.map((i) => AXLES[i]![0]), [a, b] = [Math.min(...xs), Math.max(...xs)];
      for (const i of axles) wheelset(m, AXLES[i]![0], AXLES[i]![1]);
      m.scope("frame", () => {
        for (const s of [-1, 1]) sweepZ(m, "bogie", [[a - 0.45, 0.42], [a - 0.3, 0.3], [b + 0.3, 0.3], [b + 0.45, 0.42], [b + 0.45, 0.8], [a - 0.45, 0.8]], side(s, 0.5, 0.62));
        for (const x of [a - 0.4, b + 0.34]) block(m, "bogie", x, x + 0.06, 0.45, 0.78, -0.505, 0.505);
        for (let i = 1; i < axles.length; i++) { const x = (xs[i - 1]! + xs[i]!) / 2; block(m, "under", x - 0.16, x + 0.16, 0.25, 0.79, -0.505, 0.505); }
      });
      // brake blocks and their hangers ahead of and behind the driven wheels
      m.scope("brakes", () => {
        for (const i of axles) if (AXLES[i]![1]) for (const e of [-1, 1]) for (const s of [-1, 1]) {
          const x = AXLES[i]![0] + e * (DRIVER + 0.06);
          m.rod("bogie", [x, 0.42, s * 0.73], [x - e * 0.03, 0.9, s * 0.73], 0.035, 4);
          sweepZ(m, "bogie", [[x - e * 0.05, 0.5], [x + e * 0.03, 0.46], [x + e * 0.03, 0.82], [x - e * 0.04, 0.8]], side(s, 0.67, 0.79));
        }
      });
    }));
}

/** What hangs under the body by the joint: air pipes and hoses with their round cocks. */
function jointGear(m: MeshBuilder): void {
  block(m, "under", 0.75, 1.42, 0.76, 0.895, -1.05, 1.05);
  for (const s of [-1, 1]) for (const [x, z] of [[0.36, 1.16], [0.55, 1.1], [0.74, 1.16]] as const) {
    m.rod("bogie", [x, 0.9, s * z], [x, 0.6, s * z], 0.022, 5, false);
    m.scope("cock", () => m.prism("bogie", ngon(8, 0.07, 0, x, s * z), 0.42, 0.61));
    m.cap("bogie", ngon(8, 0.07, 0, x, s * z), 0.42, false);
  }
}

// --- the roof ---------------------------------------------------------------------------------------

const roofAt = (z: number): number => { for (let i = 1; i < SECTION.length; i++) { const [a, b] = [SECTION[i - 1]!, SECTION[i]!]; if (a[0] >= Y.eave && Math.abs(z) <= a[1] && Math.abs(z) >= b[1]) return a[0] + ((b[0] - a[0]) * (a[1] - Math.abs(z))) / (a[1] - b[1]); } return ARC[ARC.length - 1]![0]; };

/** A bell insulator standing on the roof (or on `y0`), its cap at `top`. */
function stand(m: MeshBuilder, x: number, z: number, top: number, o: { y0?: number; n?: number; r?: number; mat?: string } = {}): void {
  const y0 = (o.y0 ?? roofAt(z)) - 0.02, n = o.n ?? 2, r = o.r ?? 0.085, h = Math.min(0.095, (top - y0 - 0.04) / (n + 0.4)), b = top - 0.04 - n * h, ring = (k: number): Ring => ngon(7, k, 0, x, z);
  m.prism("bufferGrey", ring(r * 0.6), y0, b + 0.01, false);
  for (let i = 0; i < n; i++) { m.loft(o.mat ?? "insulator", ring(r), b + i * h, ring(r * 0.45), b + (i + 0.95) * h); m.cap(o.mat ?? "insulator", ring(r), b + i * h, false); }
  m.prism("bus", ring(0.028), top - 0.05, top + 0.012);
}
const wire = (m: MeshBuilder, pts: Vec3[], r = 0.014): void => { for (let i = 1; i < pts.length; i++) m.rod("bus", pts[i - 1]!, pts[i]!, r, 5); };

/** One diamond pantograph at a lift from 0 (folded) to 1 (its strip at the game's wire). */
function mechanismAt(m: MeshBuilder, lift: number): void {
  const { x: xc, pivot, base, lower: L, head } = PAN, K0: Pt = [pivot + Math.sqrt(L * L - 0.13 * 0.13), base + 0.13];
  const U = Math.hypot(K0[0] - head, PAN.folded - K0[1]), top = PAN.folded + (RAIL_COLLECTOR_TOP - 0.05 - PAN.folded) * lift;
  const [kx, ky] = knee([pivot, base], L, [head, top], U, -1);
  m.scope("arms", () => {
    for (const e of [-1, 1]) {
      const X = (x: number): number => xc + e * x;
      for (const s of [-1, 1]) {
        m.rod("pantograph", [X(pivot), base, s * 0.55], [X(kx), ky, s * 0.55], 0.032, 6);
        m.rod("pantograph", [X(kx), ky, s * 0.52], [X(head), top, s * 0.47], 0.02, 5);
      }
      m.rod("pantograph", [X(kx), ky, -0.57], [X(kx), ky, 0.57], 0.018, 5);
      // the brace across the upper arms
      m.rod("pantograph", [X(kx), ky, e * 0.5], [X(head), top, -e * 0.44], 0.014, 4);
    }
  });
  m.scope("head", () => {
    m.rod("pantograph", [xc, top, -0.5], [xc, top, 0.5], 0.022, 6);
    for (const d of [-0.13, 0.13]) {
      block(m, "carbon", xc + d - 0.025, xc + d + 0.025, top + 0.015, top + 0.05, -0.5, 0.5);
      for (const s of [-1, 1]) {
        const horn: Vec3[] = [[xc + d, top + 0.03, s * 0.5], [xc + d, top - 0.03, s * 0.66], [xc + d, top - 0.15, s * 0.745], [xc + d, top - 0.27, s * 0.76]];
        for (let i = 1; i < horn.length; i++) m.rod("pantograph", horn[i - 1]!, horn[i]!, 0.013, 4);
      }
    }
    for (const s of [-1, 1]) block(m, "pantograph", xc - 0.13, xc + 0.13, top, top + 0.02, s * 0.42 - 0.02, s * 0.42 + 0.02);
  });
}

function pantograph(m: MeshBuilder, raised: boolean): void {
  const { x: xc, base } = PAN;
  // pads on the roof's slope, on each a rail between two pairs of ribbed insulators, two beams across
  m.scope("base", () => {
    for (const s of [-1, 1]) {
      const [a, b] = [roofAt(0.93), roofAt(0.65)];
      m.slab("roofSeam", ([[2.8, a + 0.03, s * 0.93], [5.45, a + 0.03, s * 0.93], [5.45, b + 0.03, s * 0.65], [2.8, b + 0.03, s * 0.65]] as Vec3[]), [0, -0.05, 0]);
      for (const e of [-1, 1]) {
        block(m, "pantograph", xc + e * 0.82 - 0.03, xc + e * 0.82 + 0.03, roofAt(0.8) + 0.01, 4.07, s * 0.8 - 0.03, s * 0.8 + 0.03);
        for (const d of [0.7, 0.94]) for (const k of [-1, 1]) { const q = (r: number): Ring => ngon(8, r, 0, s * 0.8, 4.1), x = xc + e * d + k * 0.04; m.sweep("insulator", "x", q(0.075), x - 0.026, q(0.075), x + 0.026); }
      }
      const q = ngon(6, 0.032, 0, s * 0.8, 4.1);
      m.sweep("pantograph", "x", q, xc - 1.05, q, xc + 1.05);
    }
    for (const e of [-1, 1]) {
      block(m, "pantograph", xc + e * 0.5 - 0.035, xc + e * 0.5 + 0.035, 4.085, 4.15, -0.8, 0.8);
      m.rod("pantograph", [xc + e * 0.5, base, -0.6], [xc + e * 0.5, base, 0.6], 0.03, 6);
    }
  });
  // the pale spindle-shaped cover of the drive between the arms
  m.scope("drive cover", () => {
    const rs = [[-0.86, 0.03], [-0.72, 0.1], [-0.4, 0.145], [0.4, 0.145], [0.72, 0.1], [0.86, 0.03]] as const;
    for (let i = 1; i < rs.length; i++) m.sweep("fairing", "x", ngon(10, rs[i - 1]![1], 0, 0, 4.235), xc + rs[i - 1]![0], ngon(10, rs[i]![1], 0, 0, 4.235), xc + rs[i]![0], false);
    for (const e of [-1, 1]) m.rod("fairing", [xc + e * 0.84, 4.235, 0], [xc + e * 0.88, 4.235, 0], 0.03, 6);
  });
  if (raised) liftable(m, "pantograph", mechanismAt);
  else mechanismAt(m, 0);
}

function roof(m: MeshBuilder, front: boolean): void {
  // the reader of the type sheet finds the bus along -z on both halves
  const Z = -1.05, low = 4.0;
  m.scope(front ? "front pantograph" : "rear pantograph", () => pantograph(m, !front));
  m.scope("high voltage line", () => {
    stand(m, 7.44, -0.565, 4.34, { n: 4, r: 0.12, mat: "insulatorGreen" });
    for (const x of [5.89, 3.86, 1.82]) stand(m, x, Z, low);
    wire(m, [[7.44, 4.35, -0.565], [7.2, 4.33, -0.62], [5.89, low + 0.01, Z], [1.82, low + 0.01, Z]]);
    // the air pipe's insulator beside the pantograph
    stand(m, 2.91, 0.15, 4.2, { r: 0.1 });
    m.rod("black", [2.91, 4.2, 0.15], [3.22, 4.22, 0.02], 0.02, 5);
    if (!front) {
      for (const [x, z, y] of [[0.45, -0.72, 4.1], [0.45, 0, 4.24], [1.63, 0, 4.2], [2.45, -0.36, 4.19]] as const) stand(m, x, z, y);
      wire(m, [[1.82, low + 0.01, Z], [0.55, 4.08, -0.86], [0.45, 4.11, -0.72], [0.45, 4.25, 0]]);
      wire(m, [[3.56, 4.17, -0.4], [2.45, 4.2, -0.36], [1.9, 4.21, 0], [1.63, 4.21, 0], [0.45, 4.25, 0]]);
    } else {
      for (const [x, z, y] of [[0.41, 0, 4.24], [0.41, -0.77, 4.12], [1.87, -0.76, 4.12], [1.87, 0, 4.22], [2.42, -0.385, 4.19], [0.6, 0.23, 4.2]] as const) stand(m, x, z, y);
      wire(m, [[1.82, low + 0.01, Z], [0.62, 4.1, -0.86], [0.41, 4.13, -0.77]]);
      wire(m, [[0.41, 4.25, 0], [0.6, 4.21, 0.23], [1.7, 4.23, 0.04], [1.87, 4.23, 0]]);
      wire(m, [[1.87, 4.13, -0.76], [2.1, 4.14, -0.74], [2.42, 4.2, -0.385], [3.56, 4.17, -0.4]]);
    }
    // the flexible lead to the other half meets it over the hinge
    const x0 = front ? 0.41 : 0.45, lead: Vec3[] = [[x0, 4.25, 0], [0.22, 4.17, 0], [0, 4.14, 0]];
    for (let i = 1; i < lead.length; i++) m.rod("black", lead[i - 1]!, lead[i]!, 0.018, 5);
  });
  if (front) {
    // the isolators' frame with its three blades, and the main switch's round tank beside it
    m.scope("isolators", () => {
      block(m, "bufferGrey", 0.36, 1.96, roofAt(0.38) + 0.01, 4.06, -0.52, -0.24);
      for (const x of [0.41, 0.78, 1.13, 1.49, 1.87]) stand(m, x, -0.38, 4.27, { y0: 4.05, r: 0.075 });
      for (const x of [0.41, 1.87]) wire(m, [[x, 4.13, -0.77], [x, 4.29, -0.38], [x, 4.23, 0]], 0.018);
      m.rod("pantograph", [0.78, 4.29, -0.38], [0.44, 4.3, -0.38], 0.018, 4); m.rod("pantograph", [1.49, 4.29, -0.38], [1.84, 4.3, -0.38], 0.018, 4);
      m.rod("pantograph", [1.13, 4.28, -0.62], [1.13, 4.46, -0.16], 0.018, 4);
    });
    m.scope("main switch", () => {
      const [a, b] = [roofAt(0.27), roofAt(1.06)];
      m.slab("roofSeam", ([[0.38, b + 0.06, 1.06], [1.93, b + 0.06, 1.06], [1.93, a + 0.03, 0.27], [0.38, a + 0.03, 0.27]] as Vec3[]), [0, -0.09, 0]);
      m.prism("roof", ngon(16, 0.4, 0, 1.33, 0.7), 3.8, 4.04);
      for (const [x, z] of [[1.44, 0.57], [1.21, 0.82]] as const) stand(m, x, z, 4.27, { y0: 4.04 });
      m.prism("bufferGrey", ngon(8, 0.06, 0, 1.45, 0.83), 4.03, 4.12);
      wire(m, [[1.44, 4.28, 0.57], [1.49, 4.28, -0.38]]); wire(m, [[1.21, 4.28, 0.82], [0.79, 4.28, 0.74], [0.78, 4.28, -0.38]]);
    });
  }
  m.scope("hatch", () => {
    const z0 = 0.05, z1 = 0.72, y = (z: number): number => roofAt(z) + 0.028;
    m.slab("roof", ([[6.2, y(z1), z1], [6.8, y(z1), z1], [6.8, y(z0), z0], [6.2, y(z0), z0]] as Vec3[]), [0, -0.04, 0]);
  });
  m.scope("vents", () => { for (const [x, z, h] of [[9.2, 0, 0.12], [9.06, 0.62, 0.2], [7.52, 0.62, 0.14]] as const) { m.prism("bufferGrey", ngon(8, 0.05, 0, x, z), roofAt(z) - 0.02, roofAt(z) + h); m.prism("bufferGrey", ngon(8, 0.075, 0, x, z), roofAt(z) + h - 0.03, roofAt(z) + h + 0.02); m.cap("bufferGrey", ngon(8, 0.075, 0, x, z), roofAt(z) + h - 0.03, false); } });
  // lifting eyes beside the bands, the whistle behind the cab's brow
  m.scope("lifting eyes", () => {
    for (const x of [13.62, 9.33, 6.8]) for (const s of [-1, 1]) {
      const p = (a: number): Vec3 => [x + 0.055 * Math.cos(a), roofAt(0.6) + 0.06 + 0.055 * Math.sin(a), s * 0.6];
      for (let i = 0; i < 6; i++) m.rod("roofSeam", p((i * Math.PI) / 3), p(((i + 1) * Math.PI) / 3), 0.015, 4, false);
    }
  });
  m.scope("whistle", () => { const q = (r: number): Ring => ngon(8, r, 0, 15.1, 0.76), y = 3.84; m.prism("brass", q(0.035), y - 0.1, y + 0.08); m.prism("brass", q(0.055), y + 0.06, y + 0.13); m.prism("brass", q(0.025), y + 0.12, y + 0.21); });
}

/** One half in its own frame: the joint at x = 0, the cab at +x. */
function drawHalf(m: MeshBuilder, front: boolean): void {
  m.scope("body", () => {
    m.scope("shell", () => shell(m));
    m.scope("bands", () => bands(m));
    m.scope("cab end", () => { drawCabFace(m, face(), 1, TIP, SECTION, { sides: [], face: [[Y.foot, Y.eave, "paint"]], roof: "roof", skirt: "under", S: Y.eave, A: Y.foot, number: "" }); beam(m); });
    for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => bodySide(m, s));
    m.scope("joint gear", () => jointGear(m));
  });
  m.scope("roof equipment", () => roof(m, front));
  m.scope("running gear", () => runningGear(m));
}

/** The dark gangway between the halves, set in from the body all round: [z, y]. */
const BELLOWS: Array<[number, number]> = [[-1.33, 1.0], [1.33, 1.0], [1.33, 3.3], [0.85, 3.7], [-0.85, 3.7], [-1.33, 3.3]];
const MAX_BEND_DEG = 14, HINGE_Y = 1.05;

export function sbbAe814(): MeshBuilder {
  const m = new MeshBuilder(PALETTE);
  articulate({ m }, [
    { x0: WALL, x1: BUFFERS, draw: () => m.scope("front half", () => drawHalf(m, true)) },
    { x0: -BUFFERS, x1: -WALL, draw: () => m.scope("rear half", () => m.turned(0, () => drawHalf(m, false))) },
  ], HINGE_Y, { profile: BELLOWS, folds: 3, depth: 0.03 }, MAX_BEND_DEG, [0]);
  return m;
}

/** For distant views (docs/models/lod.md): the leaning bowed end with its glass, pale roof, window bands, the coolers, the joint. */
export function sbbAe814Lod(): MeshBuilder {
  const win = (a: number, b: number) => ({ u: [a, b] as const, y: OPEN_Y, mat: LOD_GLASS });
  const body: UnitBody = {
    y0: Y.skirt, hw: [[Y.skirt, HALF], [Y.eave, HALF], [3.76, 1.17], [Y.crown, 0.3]], side: [[Y.skirt, Y.eave, "paint"], [Y.eave, Y.crown, "roof"]], roof: "roof",
    front: { tip: [[Y.skirt, TIP], [Y.eave, TIP - 0.62], [3.76, TIP - 0.85], [Y.crown, TIP - 1.9]], setback: [[Y.skirt, 0.7], [Y.eave, 0.7], [Y.crown, 0.3]], windows: [{ u: [-1.16, 1.16], y: SCREENS.y, mat: LOD_GLASS }] },
    rear: { tip: [[Y.skirt, WALL]] },
    windows: [win(14.05, 15.2), win(9.75, 13.33), win(3.18, 6.76)],
  };
  const parts = (section: number, e: number): LodPart[] => GROUPS.map(([, axles]): LodPart => {
    const xs = axles.map((i) => AXLES[i]![0]), [a, b] = [Math.min(...xs) - 0.6, Math.max(...xs) + 0.6];
    return { section, draw: (m) => m.scope("running gear", () => lodBogie(m, (e * (a + b)) / 2, (b - a) / 2, Y.skirt)) };
  });
  return fitUnit({
    palette: PALETTE, bodies: [{ ...body, section: 0 }, { ...turnBody(body, 0), section: 1 }], parts: [...parts(0, 1), ...parts(1, -1)],
    sections: { pivots: [[0, 0, 0], [0, HINGE_Y, 0]], joints: [{ sections: [0, 1], front: WALL, rear: -WALL, profile: BELLOWS }], maxBendDeg: MAX_BEND_DEG },
  }, 200);
}
