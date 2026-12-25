// The hoods and ends of the OBB 1189 (generator/atObb1189.ts), measured through cameras fitted
// together to four photographs (1100.102, 1189.09 twice, E 89 002; assets/obb-1189/SOURCES.md):
//
// - the hood is only 2.24 m wide and stands on a running board 2.72 m wide, which follows its
//   foot: level at 1.63 m, down round the first driver, then level at 1.23 m to the buffer beam;
// - its top is flat (2.55 m at the edge) with a stepped hatch box on it (0.2 m higher, back to
//   |x| 6.8), dips a little ahead of that and rolls over into the upright front at 8.72 m;
// - the lamps are drums 0.4 m across and 0.3 m long standing out of the front 1.98 m up, 0.6 m
//   either side of the number; the equipment box on the platform below them, the marker rods at
//   its corners, the brake standpipes with their hoses, the rail over the hood's front corner;
// - each side: the wide low louvre over the oval cover, the tall five-slat louvre, the short one
//   at the cab, the pipe under the top edge (at end 2 running down the front corner);
// - end 2 has the slatted cooler box over its leading axle, end 1 has not.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { letters, wordWidth } from "./letters.ts";
import { block, side } from "./vehicleParts.ts";
import { sheet } from "./atObb1189Gear.ts";

/** Half the length over the buffers (20.4 m) and the buffer beam's face. */
export const HALF = 10.2;
export const BEAM = 9.72;
/** The hood's half width and front, the running board's half width and its two levels. */
export const HOOD_W = 1.12;
export const HOOD_FRONT = 8.72;
export const BOARD_W = 1.36;
export const BOARD_Y = 1.63;
export const DECK_Y = 1.23;
/** Where the board bends down round the first driver [x, y], from the upper level to the lower. */
const BEND: Ring = [[7.0, BOARD_Y], [7.17, 1.56], [7.29, 1.42], [7.35, DECK_Y]];
/** The hood's section along x: [x, half width, the top edge, the crown]; the front rolls over its last 0.5 m. */
const TOP: ReadonlyArray<readonly [number, number, number, number]> = [
  [3.0, HOOD_W, 2.51, 2.56], [6.9, HOOD_W, 2.51, 2.56], [8.2, HOOD_W, 2.42, 2.47], [8.43, HOOD_W, 2.37, 2.42], [8.6, HOOD_W - 0.01, 2.27, 2.32], [8.69, HOOD_W - 0.04, 2.15, 2.19], [HOOD_FRONT, HOOD_W - 0.09, 2.02, 2.05],
];
/** The hatch box on the hood. */
const HATCH = { x: [3.2, 6.8] as const, w: 0.86, y: 2.755 };
/** The louvres: x span, the slats' lower edges from the top one down, their depth off the wall. */
const LOUVRES: ReadonlyArray<{ x: readonly [number, number]; top: number; n: number; pitch: number }> = [
  { x: [3.73, 4.26], top: 2.42, n: 3, pitch: 0.115 },
  { x: [6.2, 6.74], top: 2.37, n: 5, pitch: 0.115 },
  { x: [7.45, 8.41], top: 2.2, n: 2, pitch: 0.105 },
];
/** The oval cover: its centre and half axes. */
export const OVAL = { x: 7.93, y: 1.66, rx: 0.47, ry: 0.3 };
/** The headlamps: |z|, height, the lens's |x| and radius. */
export const LAMP = { z: 0.6, y: 1.98, x: 8.97, r: 0.175 };

type Along = (a: number, b: number) => [number, number];

/** The side walls' louvre: dark opening, slats standing off it, their ends. */
function louvre(m: MeshBuilder, sd: number, x: readonly [number, number], top: number, n: number, pitch: number): void {
  const [a, b] = x, z = (d: number) => sd * (HOOD_W + d);
  m.scope("opening", () => sheet(m, "louvre", [[a + 0.03, top - n * pitch, z(0.004)], [b - 0.03, top - n * pitch, z(0.004)], [b - 0.03, top, z(0.004)], [a + 0.03, top, z(0.004)]], [0, 0, sd]));
  m.scope("slats", () => {
    const face: Vec3[] = [], under: Vec3[] = [];
    for (let i = 0; i < n; i++) {
      const y1 = top - i * pitch, y0 = y1 - 0.062;
      const [p, q, r, t]: Vec3[] = [[a, y0, z(0.095)], [b, y0, z(0.095)], [b - 0.02, y1, z(0.002)], [a + 0.02, y1, z(0.002)]];
      face.push(p!, q!, r!, p!, r!, t!);
      under.push(p!, q!, [b - 0.02, y1 - 0.012, z(0.002)], p!, [b - 0.02, y1 - 0.012, z(0.002)], [a + 0.02, y1 - 0.012, z(0.002)]);
    }
    m.facets("paint", face, [0, 0.8, sd]);
    m.facets("louvre", under, [0, -0.8, -sd * 0.6]);
  });
}

/** A drum headlamp facing +e: the flange on the hood, the drum, the rim and the lens. */
function headlamp(m: MeshBuilder, e: number, z: number): void {
  const N = 12;
  const ring = (r: number): Ring => ngon(N, r, 0, z, LAMP.y);
  const drum = (mat: string, r0: number, x0: number, r1: number, x1: number) => m.sweep(mat, "x", ring(r0), e * x0, ring(r1), e * x1, false);
  const face = (mat: string, r: number, x: number) => sheet(m, mat, ring(r).map(([c, y]): Vec3 => [e * x, y, c]), [e, 0, 0]);
  const { x, r } = LAMP;
  drum("lampCase", r + 0.05, x - 0.42, r + 0.05, x - 0.24);
  face("lampCase", r + 0.05, x - 0.24);
  drum("lampCase", r + 0.018, x - 0.26, r + 0.018, x - 0.035);
  drum("lampRim", r + 0.035, x - 0.035, r + 0.035, x);
  sheet(m, "lampRim", ring(r + 0.035).map(([c, y]): Vec3 => [e * (x - 0.035), y, c]), [-e, 0, 0]);
  face("lampRim", r + 0.035, x);
  face("lampHead", r, x + 0.004);
  sheet(m, "lampTail", ngon(6, 0.06, 0, z, LAMP.y).map(([c, y]): Vec3 => [e * (x + 0.008), y, c]), [e, 0, 0]);
}

/** One hood with its running board, front and beam at end e, carrying the running number. */
export function hood(m: MeshBuilder, e: number, number: string): void {
  const X = (x: number) => e * x;
  const along: Along = (a, b) => (e > 0 ? [a, b] : [-b, -a]);
  m.scope("shell", () => {
    const ring = ([, w, ye, yc]: (typeof TOP)[number], y0: number): Ring => [[-w, y0], [-w, ye], [-w + 0.09, yc], [w - 0.09, yc], [w, ye], [w, y0]];
    const lofts = (a: (typeof TOP)[number], b: (typeof TOP)[number], y0: number) => m.sweep("paint", "x", ring(a, y0), X(a[0]), ring(b, y0), X(b[0]), false);
    // the hood behind the bend stands on the upper board, ahead of it on the lower one
    const bend = BEND[3]![0], t = (bend - 6.9) / (8.2 - 6.9);
    const cut: (typeof TOP)[number] = [bend, HOOD_W, 2.51 - 0.09 * t, 2.56 - 0.09 * t];
    lofts(TOP[0]!, TOP[1]!, BOARD_Y - 0.02);
    lofts(TOP[1]!, cut, BOARD_Y - 0.02);
    lofts(cut, TOP[2]!, DECK_Y - 0.02);
    for (let i = 2; i + 1 < TOP.length; i++) lofts(TOP[i]!, TOP[i + 1]!, DECK_Y - 0.02);
    const f = TOP[TOP.length - 1]!;
    sheet(m, "paint", ring(f, DECK_Y - 0.02).map(([z, y]): Vec3 => [X(f[0]), y, z]), [e, 0, 0]);
    for (const s of [-1, 1]) m.slab("paint", [...BEND, [BEND[3]![0], BOARD_Y - 0.02] as [number, number]].map(([x, y]): Vec3 => [X(x), Math.min(y, BOARD_Y - 0.02), s * HOOD_W]), [0, 0, -s * 0.04]);
  });
  m.scope("hatch box", () => {
    const sec = (w: number, y: number): Ring => [[-w, 2.45], [-w, y - 0.03], [-w + 0.03, y], [w - 0.03, y], [w, y - 0.03], [w, 2.45]];
    m.sweep("paint", "x", sec(HATCH.w, HATCH.y), X(HATCH.x[0]), sec(HATCH.w, HATCH.y), X(HATCH.x[1]));
    // the lid's edge and its clamps down on the hood's top
    for (const s of [-1, 1]) {
      block(m, "paint", ...along(3.3, HATCH.x[1] + 0.03), 2.66, 2.69, ...side(s, HATCH.w - 0.02, HATCH.w + 0.035));
      for (const x of [4.4, 6.15]) block(m, "black", ...along(x - 0.03, x + 0.03), 2.55, 2.72, ...side(s, HATCH.w - 0.01, HATCH.w + 0.055));
    }
  });
  m.scope("hatch rails", () => {
    for (const s of [-1, 1])
      for (const [a, b] of [[3.88, 4.94], [5.7, 6.62]] as const) {
        const z = s * (HATCH.w - 0.05), y = 2.86;
        m.rod("handrail", [X(a), y, z], [X(b), y, z], 0.02, 4, false);
        for (const x of [a, b]) m.rod("handrail", [X(x), 2.74, z], [X(x), y + 0.012, z], 0.02, 4, false);
      }
  });
  for (const sd of [-1, 1])
    m.scope(sd > 0 ? "right side" : "left side", () => {
      LOUVRES.forEach((l, i) => m.scope(`louvre ${i + 1}`, () => louvre(m, sd, along(l.x[0], l.x[1]), l.top, l.n, l.pitch)));
      m.scope("oval cover", () => {
        const oval = (k: number, z: number): Vec3[] => Array.from({ length: 12 }, (_, i) => { const a = (Math.PI * (2 * i + 1)) / 12; return [X(OVAL.x) + (OVAL.rx + k) * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.8, OVAL.y + (OVAL.ry + k) * Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.8, sd * (HOOD_W + z)]; });
        sheet(m, "seam", oval(0.022, 0.004), [0, 0, sd]);
        sheet(m, "paint", oval(0, 0.028), [0, 0, sd]);
        const [inner, outer] = [oval(0, 0), oval(0, 0.028)];
        for (let i = 0; i < outer.length; i++) {
          const k = (i + 1) % outer.length, o = outer[i]!, q = outer[k]!;
          sheet(m, "paint", [inner[i]!, inner[k]!, q, o], [(o[0] + q[0]) / 2 - X(OVAL.x), (o[1] + q[1]) / 2 - OVAL.y, 0]);
        }
        for (const d of [-0.16, 0.16]) {
          const [a, b] = along(OVAL.x + d - 0.014, OVAL.x + d + 0.014), z = sd * (HOOD_W + 0.033);
          sheet(m, "seam", [[a, OVAL.y - 0.29, z], [b, OVAL.y - 0.29, z], [b, OVAL.y + 0.29, z], [a, OVAL.y + 0.29, z]], [0, 0, sd]);
        }
      });
      m.scope("joints", () => {
        for (const x of [4.6, 5.55, 6.95]) sheet(m, "seam", [[X(x) - 0.008, BOARD_Y + 0.01, sd * (HOOD_W + 0.004)], [X(x) + 0.008, BOARD_Y + 0.01, sd * (HOOD_W + 0.004)], [X(x) + 0.008, 2.38, sd * (HOOD_W + 0.004)], [X(x) - 0.008, 2.38, sd * (HOOD_W + 0.004)]], [0, 0, sd]);
      });
      m.scope("pipe", () => {
        const z = sd * (HOOD_W + 0.05);
        const pts: Vec3[] = e > 0
          ? [[4.3, 2.455, z], [6.9, 2.455, z]]
          : [[4.35, 2.45, z], [6.9, 2.45, z], [8.18, 2.34, z], [8.42, 2.2, z], [8.44, 1.45, z], [8.62, 1.17, sd * 1.28], [9.15, 1.06, sd * 1.24]];
        for (let i = 0; i + 1 < pts.length; i++) m.rod("paint", [X(pts[i]![0]), pts[i]![1], pts[i]![2]], [X(pts[i + 1]![0]), pts[i + 1]![1], pts[i + 1]![2]], 0.032, 4, false);
        for (const x of [4.4, 6.8]) block(m, "black", ...along(x - 0.02, x + 0.02), 2.41, 2.49, ...side(sd, HOOD_W - 0.01, HOOD_W + 0.085));
      });
      m.scope("front corner rail", () => {
        // from the skirt up the corner and over onto the top, held by brackets
        const z = sd * (HOOD_W + 0.055), x = X(8.68);
        m.rod("handrail", [x, 1.42, z], [x, 2.33, z], 0.021, 6, false);
        m.rod("handrail", [x, 2.33, z], [X(8.56), 2.47, sd * 1.06], 0.021, 6, false);
        for (const y of [1.5, 1.95]) m.rod("black", [x, y, sd * (HOOD_W - 0.03)], [x, y, z], 0.013, 4, false);
      });
    });
  m.scope("rail over the front", () => {
    m.rod("rail", [X(8.56), 2.47, -1.07], [X(8.56), 2.47, 1.07], 0.018, 6, false);
    for (const z of [-0.8, -0.27, 0.27, 0.8]) m.rod("black", [X(8.5), 2.34, z], [X(8.56), 2.47, z], 0.012, 4, false);
  });
  m.scope("front", () => {
    m.scope("headlights", () => { for (const z of [-LAMP.z, LAMP.z]) headlamp(m, e, z); });
    m.scope("number plate", () => {
      const [x, y, h] = [HOOD_FRONT, 1.9, 0.13];
      block(m, "plate", ...along(x - 0.01, x + 0.015), y - 0.095, y + 0.095, -0.345, 0.345);
      const w = wordWidth(number, h, { weight: 0.15 });
      m.facets("white", letters(number, e > 0 ? w / 2 : -w / 2, y - h / 2, h, e > 0, { weight: 0.15 }).map(([u, v]): Vec3 => [X(x + 0.019), v, u]), [e, 0, 0]);
    });
    m.scope("equipment box", () => {
      block(m, "paint", ...along(HOOD_FRONT - 0.02, 9.3), DECK_Y - 0.01, 1.68, -0.5, 0.5);
      block(m, "paint", ...along(HOOD_FRONT - 0.02, 9.325), 1.68, 1.71, -0.525, 0.525);
      sheet(m, "seam", [[X(9.304), DECK_Y + 0.02, -0.008], [X(9.304), DECK_Y + 0.02, 0.008], [X(9.304), 1.66, 0.008], [X(9.304), 1.66, -0.008]], [e, 0, 0]);
      for (const z of [-0.26, 0.26]) block(m, "black", ...along(9.29, 9.335), 1.6, 1.69, z - 0.025, z + 0.025);
    });
    m.scope("marker rods", () => {
      for (const z of [-1.05, 1.05]) {
        m.rod("marker", [X(9.3), DECK_Y - 0.01, z], [X(9.3), 1.98, z], 0.022, 6, false);
        block(m, "marker", ...along(9.265, 9.335), 1.96, 2.03, z - 0.035, z + 0.035);
      }
    });
    m.scope("brake standpipes", () => {
      for (const z of [-0.37, 0.37]) {
        m.rod("black", [X(9.58), DECK_Y - 0.01, z], [X(9.58), 2.02, z], 0.028, 6, false);
        block(m, "black", ...along(9.53, 9.67), 1.99, 2.07, z - 0.045, z + 0.045);
        // the hose hangs out over the beam and back to its coupling on the deck
        const pts: Pt[] = [[9.65, 2.03], [9.77, 1.84], [9.84, 1.6], [9.82, 1.4], [9.68, 1.28]];
        for (let i = 0; i + 1 < pts.length; i++) m.rod("hose", [X(pts[i]![0]), pts[i]![1], z], [X(pts[i + 1]![0]), pts[i + 1]![1], z], 0.036, 6, false);
      }
    });
  });
  runningBoard(m, e);
  lowerEnd(m, e);
}

type Pt = readonly [number, number];

/** The board round the hood's foot, its painted edge, the channel under it and the platform to the beam. */
function runningBoard(m: MeshBuilder, e: number): void {
  const X = (x: number) => e * x;
  const along: Along = (a, b) => (e > 0 ? [a, b] : [-b, -a]);
  const line: Pt[] = [[3.0, BOARD_Y], ...BEND, [BEAM, DECK_Y]];
  m.scope("running board", () => {
    for (let i = 0; i + 1 < line.length; i++) {
      const [a, b] = [line[i]!, line[i + 1]!];
      const up: Vec3 = [e * (a[1] - b[1]), b[0] - a[0], 0];
      const at = (p: Pt, d: number, z: number): Vec3 => [X(p[0]), p[1] - d, z];
      sheet(m, "black", [at(a, 0, -BOARD_W), at(b, 0, -BOARD_W), at(b, 0, BOARD_W), at(a, 0, BOARD_W)], up);
      sheet(m, "black", [at(a, 0.05, -BOARD_W), at(b, 0.05, -BOARD_W), at(b, 0.05, BOARD_W), at(a, 0.05, BOARD_W)], [-up[0], -up[1], 0]);
      for (const s of [-1, 1]) sheet(m, "edge", [at(a, 0, s * BOARD_W), at(b, 0, s * BOARD_W), at(b, 0.05, s * BOARD_W), at(a, 0.05, s * BOARD_W)], [0, 0, s]);
    }
  });
  m.scope("frame under the board", () => {
    for (const s of [-1, 1]) {
      block(m, "black", ...along(3.0, 7.0), 1.4, BOARD_Y - 0.04, ...side(s, 1.0, 1.3));
      block(m, "black", ...along(7.45, BEAM - 0.1), 0.98, DECK_Y - 0.04, ...side(s, 0.98, 1.27));
      // the guard bent round the leading wheel
      const g: Pt[] = [[8.27, 0.62], [8.27, 0.86], [8.38, 0.98], [9.35, 0.98]];
      for (let i = 0; i + 1 < g.length; i++) m.rod("casing", [X(g[i]![0]), g[i]![1], s * 1.12], [X(g[i + 1]![0]), g[i + 1]![1], s * 1.12], 0.025, 4);
      m.scope("step", () => {
        block(m, "casing", ...along(9.2, 9.45), 0.7, 1.0, ...side(s, 1.14, 1.2));
        block(m, "casing", ...along(9.15, 9.5), 0.66, 0.7, ...side(s, 1.08, 1.36));
      });
    }
  });
  if (e < 0)
    m.scope("cooler box", () => {
      for (const s of [-1, 1]) {
        block(m, "black", ...along(7.66, 8.5), 0.56, 1.0, ...side(s, 1.0, 1.22));
        for (let k = 0; k < 6; k++) block(m, "casing", ...along(7.66, 8.5), 0.59 + k * 0.066, 0.625 + k * 0.066, ...side(s, 1.21, 1.27));
      }
    });
}

/** The buffer beam: buffers, hook and screw coupling, brake hoses, the rail guards. */
function lowerEnd(m: MeshBuilder, e: number): void {
  const X = (x: number) => e * x;
  const along: Along = (a, b) => (e > 0 ? [a, b] : [-b, -a]);
  m.scope("buffer beam", () => block(m, "black", ...along(BEAM - 0.14, BEAM), 0.8, DECK_Y - 0.01, -1.32, 1.32));
  m.scope("buffers", () => {
    for (const z of [-0.875, 0.875])
      m.scope(z > 0 ? "right" : "left", () => {
        const ring = (r: number, n: number): Ring => ngon(n, r, 0, z, 1.05);
        const face = (mat: string, r: number, n: number, x: number, d: number) => sheet(m, mat, ring(r, n).map(([c, y]): Vec3 => [X(x), y, c]), [e * d, 0, 0]);
        const part = (mat: string, r0: number, r1: number, n: number, a: number, b: number) => m.sweep(mat, "x", ring(r0, n), X(a), ring(r1, n), X(b), false);
        part("casing", 0.17, 0.15, 12, BEAM - 0.01, BEAM + 0.27);
        face("casing", 0.15, 12, BEAM + 0.27, 1);
        part("casing", 0.1, 0.1, 8, BEAM + 0.26, HALF - 0.04);
        face("bufferHead", 0.23, 16, HALF - 0.045, -1);
        part("bufferHead", 0.23, 0.23, 16, HALF - 0.045, HALF);
        face("bufferHead", 0.23, 16, HALF, 1);
      });
  });
  m.scope("coupling", () => {
    block(m, "casing", ...along(BEAM - 0.01, BEAM + 0.3), 0.98, 1.1, -0.06, 0.06);
    block(m, "casing", ...along(BEAM + 0.2, BEAM + 0.3), 1.09, 1.16, -0.055, 0.055);
    for (const z of [-0.09, 0.09]) block(m, "casing", ...along(BEAM + 0.13, BEAM + 0.18), 0.6, 1.0, z - 0.02, z + 0.02);
    block(m, "casing", ...along(BEAM + 0.11, BEAM + 0.2), 0.55, 0.61, -0.13, 0.13);
  });
  m.scope("brake hoses", () => {
    for (const z of [-0.45, -0.28, 0.28, 0.45]) {
      const pts: Pt[] = [[BEAM - 0.01, 1.02], [BEAM + 0.14, 0.95], [BEAM + 0.17, 0.66], [BEAM + 0.05, 0.52]];
      for (let i = 0; i + 1 < pts.length; i++) m.rod("black", [X(pts[i]![0]), pts[i]![1], z], [X(pts[i + 1]![0]), pts[i + 1]![1], z], 0.034, 4, i + 2 === pts.length);
    }
  });
  m.scope("rail guards", () => {
    for (const s of [-1, 1]) {
      const q: Ring = [[0.55, 0.82], [0.92, 0.82], [0.92, 0.3], [0.82, 0.14], [0.62, 0.14]];
      m.slab("casing", q.map(([z, y]): Vec3 => [X(BEAM - 0.03), y, s * z]), [X(-0.04), 0, 0]);
    }
    block(m, "black", ...along(BEAM - 0.12, BEAM - 0.05), 0.5, 0.815, -0.6, 0.6);
  });
}
