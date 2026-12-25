// The SNCF CC 6500 between its noses (frCc6500.ts, frCc6500Nose.ts): the sides, the roof
// and the running gear, measured with the same four cameras (assets/sncf-cc6500/SOURCES.md):
//
// - side: the cab door 7.42 - 8.02 m, its own window the cab's only side window; the long rails either
//   side of it from 1.22 to 2.93 m; the livery's fields; the grilles as each series had them, turned
//   about the middle (each side's panels toward the reader's right);
// - roof: a flat crown at 3.84 m with bevelled edges; behind each cab a wide fairing sloping up to
//   4.15 m with a square box on it, the louvred rheostat housing in the middle, single arms between;
// - the monomotor C bogies: at every axle a cast box with a small coil inboard of it and one tall
//   coil on its +x side, both hung from a deep frame; dampers between the axles; the cab ladder
//   between two curved cheeks; the wedge-shaped equipment box and the air reservoir between the bogies.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { insulator, rect, roundRect, singleArm, surfaceDecal, surfacePanel, sweepZ, type Place } from "./czElectricKit.ts";
import { coil, tubeX } from "./cd163.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { letters, wordWidth } from "./letters.ts";
import { CROWN, LEDGE, SILL, W, WALL_TOP, wallEnd } from "./frCc6500Nose.ts";

export type Scheme = "arzens" | "maurienne" | "beton";
export interface SidePaint {
  scheme: Scheme;
  /** The grilles of the series the photographed unit belongs to. */
  series: 1 | 2 | 3;
  number: string;
}

/** The bogies' centres (11.99 m apart), the axles' offsets (3.216 m wheelbase), the wheels' radius (1.14 m). */
export const BOGIE_X = 5.995;
export const AXLES = [-1.608, 0, 1.608] as const;
export const WHEEL_R = 0.57;
/** The cab door and its window. */
export const DOOR = { x: [7.42, 8.02], y: [1.56, 3.42], win: [2.77, 3.36] } as const;
/** The fields' corners on the side (6530, both its ends averaged): see `fields`. */
const LOW = [1.95, 2.05] as const;

/** The x range a..b at end e, low end first. */
const span = (e: number, a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
const wall = (s: number): Place => (x, y, d) => [x, y, s * (W + d)];

/** The livery's fields on one half of a side (x >= 0), convex pieces [material, layer, outline]. */
function fields(k: Scheme): Array<readonly [string, number, Ring]> {
  const cab: Ring = [[6.9, 2.78], [wallEnd(2.78), 2.78], [wallEnd(WALL_TOP), WALL_TOP], [7.43, WALL_TOP]];
  if (k === "arzens")
    return [
      // the orange outline: the arrow toward the nose, then the big field rising behind the door
      ["orange", 0, [[0, LOW[0]], [9.11, LOW[0]], [9.32, 2.26], [9.29, 2.375], [6.9, 2.78], [0, 2.78]]],
      ["orange", 0, [[0, 2.78], [6.9, 2.78], [7.43, WALL_TOP], [0, WALL_TOP]]],
      ["red", 1, [[0, LOW[1]], [9.06, LOW[1]], [9.22, 2.275], [6.47, 2.61], [0, 2.61]]],
      ["red", 1, [[0, 2.61], [6.47, 2.61], [7.02, 3.33], [0, 3.33]]],
      ["cabGrey", 0, cab],
    ];
  if (k === "beton")
    return [
      ["orange", 0, [[0, 1.96], [wallEnd(1.96), 1.96], [wallEnd(2.14), 2.14], [0, 2.14]]],
      // over the panels' edge, which reaches past it at the end they are set off to
      ["orange", 4, [[6.27, 2.14], [6.47, 2.14], [7.43, 3.33], [7.21, 3.33]]],
      ["orange", 0, [[0, 3.33], [7.43, 3.33], [7.52, WALL_TOP], [0, WALL_TOP]]],
      ["cabGrey", 0, cab.map(([x, y]): [number, number] => [x === 7.43 ? 7.52 : x === 6.9 ? 6.99 : x, y])],
    ];
  return [];
}

function door(m: MeshBuilder, s: number, e: number): void {
  const at = wall(s), n: Vec3 = [0, 0, s];
  const r = (x0: number, x1: number, y0: number, y1: number): Ring => (e > 0 ? rect(x0, y0, x1, y1) : rect(-x1, y0, -x0, y1));
  const rr = (x0: number, x1: number, y0: number, y1: number, q: number): Ring => (e > 0 ? roundRect(x0, x1, y0, y1, q) : roundRect(-x1, -x0, y0, y1, q));
  const [a, b] = DOOR.x, [y0, y1] = DOOR.y, [w0, w1] = DOOR.win;
  m.scope("seams", () => surfaceDecal(m, "groove", at, n, [r(a, a + 0.018, y0, y1), r(b - 0.018, b, y0, y1), r(a, b, y1, y1 + 0.016), r(a, b, y0 - 0.016, y0)], 0.012));
  m.scope("window", () => {
    surfacePanel(m, "rubber", at, n, rr(a + 0.08, b - 0.08, w0, w1, 0.06), -0.005, 0.016);
    surfacePanel(m, "glass", at, n, rr(a + 0.11, b - 0.11, w0 + 0.03, w1 - 0.03, 0.04), 0, 0.022);
  });
  m.scope("step pocket", () => {
    surfacePanel(m, "rail", at, n, r(a + 0.13, b - 0.13, 1.24, 1.44), -0.005, 0.012);
    surfaceDecal(m, "groove", at, n, [r(a + 0.155, b - 0.155, 1.265, 1.415)], 0.016);
  });
  m.scope("handle", () => {
    block(m, "steel", ...span(e, b - 0.2, b - 0.05), 1.75, 1.775, ...side(s, W, W + 0.035));
    block(m, "steel", ...span(e, a + 0.08, b - 0.08), 1.62, 1.64, ...side(s, W, W + 0.025));
  });
  m.scope("handrails", () => {
    const Z = 1.53;
    for (const x of [a - 0.07, b + 0.05]) {
      m.rod("rail", [e * x, 1.27, s * Z], [e * x, 2.88, s * Z], 0.016, 6);
      m.rod("rail", [e * x, 2.88, s * Z], [e * x, 2.95, s * (W - 0.01)], 0.015, 4);
      m.rod("rail", [e * x, 1.27, s * Z], [e * x, 1.2, s * (W - 0.01)], 0.015, 4);
    }
    m.rod("rail", [e * 8.12, 2.69, s * Z], [e * 8.66, 2.69, s * Z], 0.014, 6);
    for (const x of [8.14, 8.64]) m.rod("rail", [e * x, 2.69, s * Z], [e * x, 2.69, s * (W - 0.01)], 0.012, 5, false);
  });
  m.scope("side ledge", () => block(m, "ledge", ...span(e, 8.24, 8.76), LEDGE - 0.03, LEDGE, ...side(s, W - 0.01, 1.545)));
}

/** The side's grilles, by series: the right side as given, the left turned about the middle. */
function grilles(m: MeshBuilder, s: number, p: SidePaint): void {
  const at = wall(s), n: Vec3 = [0, 0, s];
  const r = (x0: number, x1: number, y0: number, y1: number): Ring => (s > 0 ? rect(x0, y0, x1, y1) : rect(-x1, y0, -x0, y1));
  const pitch = 1.46;
  if (p.series === 1) {
    // the long horizontal louvres, their ends parallel to the diagonals (6530)
    const yb = 2.41, yt = 3.32, xe = (y: number) => 5.3 + (y - yb) * 0.86;
    m.scope("louvres", () => surfacePanel(m, "louvreRed", at, n, [[-xe(yb), yb], [xe(yb), yb], [xe(yt), yt], [-xe(yt), yt]], -0.006, 0.012));
    const slats: Ring[] = [];
    for (let i = 0; i < 12; i++) {
      const y = yb + 0.02 + i * 0.0755, a = xe(y) - 0.03, b = xe(y + 0.05) - 0.03;
      slats.push([[-a, y], [a, y], [b, y + 0.05], [-b, y + 0.05]]);
    }
    m.scope("slats", () => surfaceDecal(m, "red", at, n, slats, 0.017));
    // five open slots through both paint fields
    m.scope("vent", () => surfaceDecal(m, "groove", at, n, [0, 1, 2, 3, 4].map((i) => r(4.62 + i * 0.23, 4.62 + i * 0.23 + 0.11, 1.57, 2.16)), 0.012));
    return;
  }
  const x0 = -3.1;
  if (p.series === 2) {
    // seven plastic panels ribbed upright, a row of low vents under the last two (6558)
    m.scope("panels", () => { for (let i = 0; i < 7; i++) surfacePanel(m, "panelDark", at, n, r(x0 + i * pitch + 0.015, x0 + (i + 1) * pitch - 0.015, 2.0, 3.39), -0.006, 0.009); });
    const ribs: Ring[] = [];
    for (let i = 0; i < 7; i++) for (let k = 0; k < 20; k++) { const x = x0 + i * pitch + 0.07 + k * 0.067; ribs.push(r(x, x + 0.032, 2.03, 3.36)); }
    m.scope("ribs", () => surfaceDecal(m, "body", at, n, ribs, 0.013));
    m.scope("lower vents", () => { for (let i = 0; i < 7; i++) surfacePanel(m, "panelDark", at, n, r(4.28 + i * 0.41, 4.28 + i * 0.41 + 0.35, 1.61, 1.91), -0.006, 0.009); });
    return;
  }
  // seven stainless panels ribbed upright in one recessed frame (6572)
  m.scope("frame", () => surfacePanel(m, "groove", at, n, r(x0 - 0.03, x0 + 7 * pitch + 0.03, 2.24, 3.32), -0.006, 0.008));
  m.scope("panels", () => { for (let i = 0; i < 7; i++) surfacePanel(m, "inox", at, n, r(x0 + i * pitch + 0.015, x0 + (i + 1) * pitch - 0.015, 2.28, 3.28), -0.004, 0.012); });
  const ribs: Ring[] = [];
  for (let i = 0; i < 7; i++) for (let k = 0; k < 20; k++) { const x = x0 + i * pitch + 0.07 + k * 0.067; ribs.push(r(x, x + 0.025, 2.3, 3.26)); }
  m.scope("ribs", () => surfaceDecal(m, "inoxRib", at, n, ribs, 0.016));
  m.scope("vent", () => surfaceDecal(m, "groove", at, n, [0, 1, 2, 3, 4].map((i) => r(4.62 + i * 0.23, 4.62 + i * 0.23 + 0.11, 1.57, 1.9)), 0.012));
}

/** "SNCF" and the running number where each scheme put them: [text, centre toward the reader's right, foot, height]. */
function lettering(m: MeshBuilder, s: number, p: SidePaint): void {
  const words: Array<readonly [string, number, number, number]> = p.scheme === "maurienne"
    ? [["SNCF", -5.4, 2.75, 0.22], [`CC-${p.number}`, -5.43, 1.95, 0.22]]
    : [["SNCF", -3.57, 1.56, 0.2], [`CC-${p.number}`, 3.7, 1.57, 0.17]];
  for (const [txt, u, y, h] of words) {
    const w = wordWidth(txt, h, { weight: 0.17 });
    // the painted figures lean a little to the right
    const tris = letters(txt, s * u - (s * w) / 2, y, h, s < 0, { weight: 0.17 });
    m.facets("ink", tris.map(([a, b]) => [a + s * (b - y) * 0.12, b, s * (W + 0.012)]), [0, 0, s]);
  }
}

/** The two sides. */
export function sides(m: MeshBuilder, p: SidePaint): void {
  for (const s of [1, -1])
    m.scope(s > 0 ? "right side" : "left side", () => {
      const at = wall(s), n: Vec3 = [0, 0, s];
      m.scope("paint", () => {
        for (const [mat, layer, poly] of fields(p.scheme))
          surfaceDecal(m, mat, at, n, [poly, poly.map(([x, y]): [number, number] => [-x, y])], 0.004 + layer * 0.004);
      });
      m.scope("nose seam", () => surfaceDecal(m, "groove", at, n, [rect(8.87, LEDGE, 8.888, 2.5), rect(-8.888, LEDGE, -8.87, 2.5)], 0.012));
      for (const e of [1, -1]) m.scope(e > 0 ? "front door" : "rear door", () => door(m, s, e));
      m.scope("grilles", () => grilles(m, s, p));
      m.scope("lettering", () => lettering(m, s, p));
      m.scope("lifting rings", () => { for (const x of [-8.8, -3.7, 3.7, 8.8]) m.tube("rail", "z", x, 1.36, 0.085, 0.06, Math.min(s * W, s * (W + 0.03)), Math.max(s * W, s * (W + 0.03)), 8); });
    });
}

/** The roof's equipment: the fairings behind the cabs, the rheostat housing, the horns, the pantographs and their line; `box`: the square box on each fairing (6530, 6527). */
export function roof(m: MeshBuilder, box: boolean): void {
  const Y = CROWN - 0.01;
  for (const e of [1, -1])
    m.scope(e > 0 ? "front fairing" : "rear fairing", () => {
      const ring = (x0: number, x1: number, w: number): Ring => (e > 0 ? [[x1, w], [x1, -w], [x0, -w], [x0, w]] : [[-x0, w], [-x0, -w], [-x1, -w], [-x1, w]]);
      m.loft("roofBox", ring(6.05, 7.95, 1.2), Y, ring(6.1, 7.05, 1.05), 4.14);
      if (box) {
        block(m, "boxGreen", ...span(e, 6.48, 6.98), 4.13, 4.4, -0.23, 0.23);
        block(m, "boxGreen", ...span(e, 6.46, 7.0), 4.4, 4.435, -0.25, 0.25);
      }
      m.scope("horns", () => {
        for (const [z, l] of [[-0.42, 0.42], [-0.62, 0.32]] as const) {
          const [x0, x1] = [8.05, 8.05 + l], y = CROWN + 0.13;
          m.rod("horn", [e * x0, y, z], [e * (x1 - 0.12), y, z], 0.035, 6);
          const [t, b] = [ngon(10, 0.04, 0, z, y), ngon(10, 0.09, 0, z, y)];
          m.sweep("horn", "x", e > 0 ? t : b, Math.min(e * (x1 - 0.13), e * x1), e > 0 ? b : t, Math.max(e * (x1 - 0.13), e * x1));
          block(m, "steel", e * 8.15 - 0.03, e * 8.15 + 0.03, Y, y, z - 0.03, z + 0.03);
        }
        m.prism("steel", ngon(6, 0.03, 0, e * 8.3, 0.75), Y, CROWN + 0.26);
      });
    });
  m.scope("rheostat housing", () => {
    const ring = (x: number, w: number): Ring => [[x, w], [x, -w], [-x, -w], [-x, w]];
    m.loft("roofBox", ring(3.3, 1.08), Y, ring(3.1, 1.0), 3.97);
    m.loft("roofBox", ring(2.85, 0.98), 3.96, ring(2.45, 0.66), 4.42);
    // each side's louvres stand toward the reader's left; a plain plate fills the rest (6549, 6530)
    const [y0, y1] = [3.96, 4.42];
    for (const s of [1, -1])
      m.scope(s > 0 ? "right louvres" : "left louvres", () => {
        const at: Place = (x, y, d) => [x, y + d * 0.55, s * (0.98 - (0.32 * (y - y0)) / (y1 - y0) + d * 0.83)];
        const n: Vec3 = [0, 0.5, s];
        for (let i = 0; i < 2; i++) {
          const a = -2.35 + i * 2.0, q: Ring = s > 0 ? rect(a, 4.0, a + 1.94, 4.39) : rect(-a - 1.94, 4.0, -a, 4.39);
          surfacePanel(m, "louvre", at, n, q, -0.005, 0.01);
          const u0 = Math.min(...q.map(([x]) => x)), u1 = u0 + 1.94;
          surfaceDecal(m, "slat", at, n, [0, 1, 2, 3, 4, 5].map((k) => rect(u0 + 0.03, 4.015 + k * 0.063, u1 - 0.03, 4.047 + k * 0.063)), 0.016);
        }
      });
  });
  m.scope("pantographs", () => {
    for (const e of [1, -1])
      m.scope(e > 0 ? "front pantograph" : "rear pantograph", () =>
        singleArm(m, { xc: e * 5.3, roofY: CROWN, baseY: 4.06, h: e, raised: e < 0, lower: 1.75, upper: 1.6 }));
  });
  m.scope("roof line", () => {
    for (const e of [1, -1]) {
      insulator(m, e * 4.1, 0.78, Y, 4.12);
      tubeX(m, "copper", 0.016, Math.min(e * 3.4, e * 4.8), 4.13, 0.78, Math.max(e * 3.4, e * 4.8), 4.13, 0.78, 6);
    }
    tubeX(m, "copper", 0.016, -3.6, 4.13, 0.78, -2.7, 4.13, 0.78, 6);
  });
}

function wheelset(m: MeshBuilder, x: number, ay: number): void {
  const N = 16;
  const axle = ngon(8, 0.09, 0, x, ay);
  m.sweep("steel", "z", axle, -0.98, axle, 0.98);
  for (const s of [1, -1]) {
    sweepZ(m, "steel", ngon(N, WHEEL_R, Math.PI / N, x, ay), side(s, 0.665, 0.8));
    sweepZ(m, "wheel", ngon(12, WHEEL_R * 0.82, 0, x, ay), side(s, 0.8, 0.82));
  }
}

/** One monomotor C bogie about xc. */
function bogie(m: MeshBuilder, xc: number, e: number, shoes: boolean): void {
  m.bogie(() => {
    const ay = WHEEL_R * Math.cos(Math.PI / 16);
    for (const d of AXLES) m.scope("wheelset", () => wheelset(m, xc + d, ay));
    m.scope("motor", () => {
      const q = ngon(12, 0.42, 0, xc - 0.8, ay + 0.08);
      m.sweep("bogie", "z", q, -0.6, q, 0.6);
      block(m, "bogie", xc - 1.6, xc + 1.6, ay - 0.24, ay + 0.28, 0.5, 0.64);
    });
    for (const s of [1, -1])
      m.scope(s > 0 ? "right" : "left", () => {
        m.scope("frame", () => {
          // the deep side frame: over the boxes at 0.98 m, webs down between the wheels
          const top: Ring = [[-2.2, 1.0], [2.35, 1.0]], low: Ring = [[-2.2, 0.78], [2.35, 0.78]];
          plate(m, "bogie", top.map(([u, v]) => [xc + u, v]), low.map(([u, v]) => [xc + u, v]), ...side(s, 0.9, 1.1));
          for (const c of [-0.8, 0.8]) {
            const web: Ring = [[xc + c - 0.24, 0.3], [xc + c + 0.24, 0.3], [xc + c + 0.36, 0.79], [xc + c - 0.36, 0.79]];
            sweepZ(m, "bogie", web, side(s, 0.88, 1.06));
          }
          for (const c of [-2.1, 2.25]) block(m, "bogie", xc + c - 0.07, xc + c + 0.07, 0.42, 0.79, ...side(s, 0.9, 1.06));
        });
        AXLES.forEach((d, i) =>
          m.scope(`axle ${i + 1}`, () => {
            const x = xc + d;
            m.scope("axle box", () => {
              // the casting: a body round the bearing, a foot under both coils, the bolted cover
              const body: Ring = [[x - 0.2, 0.3], [x + 0.22, 0.3], [x + 0.27, 0.6], [x + 0.18, 0.84], [x - 0.14, 0.84], [x - 0.24, 0.6]];
              sweepZ(m, "gear", body, side(s, 0.915, 1.16));
              sweepZ(m, "gear", ngon(10, 0.15, 0, x, ay), side(s, 1.16, 1.23));
              sweepZ(m, "steel", ngon(6, 0.05, 0, x, ay), side(s, 1.23, 1.25));
              const foot: Ring = [[x - 0.36, 0.27], [x - 0.28, 0.2], [x + 0.44, 0.24], [x + 0.56, 0.36], [x + 0.56, 0.42], [x - 0.36, 0.36]];
              sweepZ(m, "gear", foot, side(s, 0.94, 1.2));
            });
            m.scope("springs", () => {
              coil(m, "spring", x + 0.41, s * 1.1, 0.41, 0.9, 0.115, 3, 6);
              coil(m, "spring", x - 0.29, s * 1.09, 0.34, 0.62, 0.075, 2, 6);
              block(m, "gear", x + 0.27, x + 0.55, 0.9, 0.97, ...side(s, 0.96, 1.24));
              block(m, "gear", x - 0.38, x - 0.2, 0.62, 0.7, ...side(s, 1.0, 1.17));
            });
          }));
        m.scope("dampers", () => {
          // hangers from the body with a level damper to each (6558, 6530)
          for (const c of [-0.95, 0.65]) {
            const h: Ring = [[xc + c - 0.1, 1.12], [xc + c - 0.07, 0.7], [xc + c + 0.07, 0.7], [xc + c + 0.13, 1.12]];
            sweepZ(m, "gear", h, side(s, 1.24, 1.3));
            tubeX(m, "gear", 0.06, xc + c - 0.62, 0.93, s * 1.2, xc + c - 0.02, 0.93, s * 1.2, 8);
            tubeX(m, "steel", 0.03, xc + c - 0.75, 0.93, s * 1.2, xc + c - 0.6, 0.93, s * 1.2, 6);
          }
          block(m, "gear", xc - 0.9, xc + 1.0, 1.0, 1.13, ...side(s, 1.0, 1.3));
        });
        m.scope("brake pipes", () => {
          m.rod("hose", [xc - 1.95, 1.08, s * 1.3], [xc - 1.85, 0.62, s * 1.31], 0.018, 5);
          m.rod("hose", [xc - 1.85, 0.62, s * 1.31], [xc - 1.5, 0.5, s * 1.27], 0.018, 5);
          tubeX(m, "steel", 0.02, xc - 0.55, 0.36, s * 1.13, xc - 0.12 + 0.75, 0.33, s * 1.13, 5);
        });
        if (shoes)
          m.scope("third rail shoe", () => {
            block(m, "underframe", xc - 1.0, xc + 1.0, 0.36, 0.44, ...side(s, 1.24, 1.32));
            for (const c of [-0.9, 0.9]) block(m, "underframe", xc + c - 0.04, xc + c + 0.04, 0.44, 0.75, ...side(s, 1.2, 1.26));
            block(m, "steel", xc - 0.3, xc + 0.3, 0.2, 0.36, ...side(s, 1.3, 1.44));
            block(m, "steel", xc - 0.22, xc + 0.22, 0.16, 0.2, ...side(s, 1.24, 1.46));
          });
      });
    m.scope("cross beams", () => {
      for (const c of [-2.1, 2.25]) block(m, "bogie", xc + c - 0.05, xc + c + 0.05, 0.6, 0.95, -0.9, 0.9);
    });
    // the sand boxes and guard irons ahead of the outer wheels
    const x = xc + e * 2.52;
    m.scope("guard irons", () => {
      for (const s of [1, -1]) {
        block(m, "gear", x - 0.16, x + 0.16, 0.5, 1.0, ...side(s, 0.86, 1.22));
        block(m, "gear", x + e * 0.1 - 0.03, x + e * 0.1 + 0.03, 0.14, 0.5, ...side(s, 0.72, 0.86));
      }
    });
  });
}

/** The bogies, the cab ladders, the equipment box and the reservoir between them. */
export function gear(m: MeshBuilder, shoes: boolean): void {
  m.scope("bogies", () => {
    for (const e of [1, -1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => bogie(m, e * BOGIE_X, e, shoes));
  });
  m.scope("underframe", () => {
    // the solebars and the centre girder
    for (const s of [1, -1]) block(m, "underframe", -3.6, 3.6, 0.98, SILL + 0.005, ...side(s, 1.0, 1.36));
    m.scope("equipment box", () => {
      const main: Ring = [[-0.95, SILL + 0.004], [-0.12, 0.42], [1.3, 0.42], [1.3, SILL + 0.004]];
      m.sweep("gear", "z", main, -1.4, main, 1.4);
      const wedge: Ring = [[1.3, 0.42], [2.3, 0.6], [2.65, SILL + 0.003], [1.3, SILL + 0.003]];
      m.sweep("gear", "z", wedge, -1.39, wedge, 0.55);
      for (const s of [1, -1]) m.rod("steel", [1.28, 0.46, s * 1.4], [0.85, SILL, s * 1.4], 0.02, 5);
    });
    m.scope("reservoir", () => {
      m.rod("gear", [1.45, 0.76, 0.98], [3.15, 0.76, 0.98], 0.33, 14);
      for (const x of [1.8, 2.8]) block(m, "steel", x - 0.03, x + 0.03, 1.02, SILL + 0.003, 0.8, 1.16);
    });
    m.scope("cable boxes", () => {
      for (const s of [1, -1]) {
        const x = s > 0 ? -3.05 : 3.35;
        const q: Ring = [[x, 0.86], [x + 0.35, 0.74], [x + 0.72, 0.86], [x + 0.72, SILL + 0.003], [x, SILL + 0.003]];
        sweepZ(m, "gear", q, side(s, 1.02, 1.42));
      }
      block(m, "gear", -2.6, -1.15, 0.62, SILL + 0.002, -0.95, 0.95);
    });
  });
  m.scope("cab ladders", () => {
    for (const e of [1, -1])
      for (const s of [1, -1])
        m.scope(`${e > 0 ? "front" : "rear"} ${s > 0 ? "right" : "left"}`, () => {
          const [z0, z1] = side(s, 1.26, 1.45);
          // two curved cheeks, a tread at the foot and one half way (6530, 6572)
          for (const [x, lean] of [[7.42, -0.06], [7.96, 0.14]] as const) {
            const out: Ring = [[x + lean, SILL], [x + lean * 0.8, 0.85], [x, 0.38]], inn: Ring = [[x + lean - 0.09, SILL], [x + lean * 0.8 - 0.09, 0.85], [x - 0.09, 0.38]];
            plate(m, "gear", e > 0 ? out : inn.map(([a, b]): [number, number] => [-a, b]), e > 0 ? inn : out.map(([a, b]): [number, number] => [-a, b]), z0, z1);
          }
          for (const y of [0.4, 0.78]) block(m, "ledge", ...span(e, 7.38, 7.96), y, y + 0.035, ...side(s, 1.24, 1.46));
        });
  });
}

