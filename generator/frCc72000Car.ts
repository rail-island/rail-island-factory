// The SNCF CC 72000 between its noses (frCc72000.ts, frCc72000Nose.ts): the sides, the roof and
// the running gear. Positions along the side from 72163 side-on and 72084 at Noyelles, heights
// from the fitted cameras (assets/sncf-cc72000/SOURCES.md), +x being cab 2's end:
//
// - the cab door 7.49 - 8.05 m between long rails (1.22 to 2.64 m), its window the cab's only side
//   window; the ribbed radiator grille from 0.66 m to the door, its lower part only forward
//   of a leaning edge at 3.2 - 3.58 m; the door with the painted-over porthole behind it;
// - the blue livery's fields: the dark field over the white line between two leaning stripes (the
//   one at cab 1 leans twice as far), a white flash from each stripe's foot forward to the nose corner,
//   the dark field running on under it at cab 2's end;
// - roof: louvred slopes from -4.31 m (two bays, then twelve) to 3.33 m; on top a raised silver
//   cover from -7.0 to 3.3 m with the exhaust's soot at its middle, then the arched black fan hatches,
//   both ending in a black ramp on the cab roof;
// - the monomotor C bogies: a cast axle box between two coils at every axle, the deep frame coming down
//   in broad plates between the wheels; hung under the body the tank, a deep belly across the whole width
//   in three straps from -1.79 to 1.34 m, and the lockers either side of it.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { rect, roundRect, surfaceDecal, surfacePanel, sweepZ, type Place } from "./czElectricKit.ts";
import { coil, tubeX } from "./cd163.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { letters, wordWidth } from "./letters.ts";
import { CROWN, GUTTER, JOINT, LEDGE, SHOULDER, SILL, W, WALL_TOP, roofZ, wallEnd } from "./frCc72000Nose.ts";

export type Scheme = "bleue" | "multiservice";

/** The bogies' centres (11.99 m apart), the axles' offsets (3.216 m wheelbase), the wheels' radius (1.14 m). */
export const BOGIE_X = 5.995;
export const AXLES = [-1.608, 0, 1.608] as const;
export const WHEEL_R = 0.57;
/** The cab door and its window. */
export const DOOR = { x: [7.49, 8.05], y: [1.64, 3.32], win: [2.77, 3.24] } as const;
/** The grille: rear end, foot and top; the lower part's leaning rear edge; the front edges of both parts. */
export const GRILLE = { rear: 0.66, foot: 1.66, top: 3.27, front: 7.27 } as const;
const lowRear = (y: number): number => 3.2 + 0.62 * (y - 1.64);
/** The stripes' inner edges (toward the middle) at cab 2's and cab 1's end, |x| at height y; their outer edge. */
const inner2 = (y: number): number => 6.27 + 0.44 * (y - 2.25);
const inner1 = (y: number): number => 5.72 + 0.87 * (y - 2.25);
const outer = (y: number): number => 6.89 + 0.5 * (y - 2.58);
/** The white line over the plain panels; the band over the blue one at the foot; the white band under the gutter. */
const LINE = [2.18, 2.25] as const;
const BASE = [1.57, 1.64] as const;
const BAND = 3.3;
/** Where the blue bonnet's side meets the dark cab. */
const CAB_LINE = 2.72;

const wall = (s: number): Place => (x, y, d) => [x, y, s * (W + d)];
const span = (e: number, a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
const mirror = (q: Ring): Ring => q.map(([x, y]): [number, number] => [-x, y]).reverse();

/** The livery's fields along a side, convex pieces [material, layer, outline]. */
function fields(k: Scheme): Array<readonly [string, number, Ring]> {
  const out: Array<readonly [string, number, Ring]> = [];
  if (k === "bleue") {
    const E = wallEnd;
    out.push(
      ["white", 0, [[-outer(BAND), BAND], [outer(BAND), BAND], [outer(WALL_TOP), WALL_TOP], [-outer(WALL_TOP), WALL_TOP]]],
      ["white", 0, [[-E(BASE[0]), BASE[0]], [E(BASE[0]), BASE[0]], [E(BASE[1]), BASE[1]], [-E(BASE[1]), BASE[1]]]],
      // the long dark field and what runs on under the flash to the nose's corner
      ["dark", 0, [[-inner1(LINE[1]), LINE[1]], [inner2(LINE[1]), LINE[1]], [inner2(BAND), BAND], [-inner1(BAND), BAND]]],
      ["dark", 0, [[lowRear(BASE[1]), BASE[1]], [E(BASE[1]), BASE[1]], [E(2.23), 2.23], [E(LINE[1]), LINE[1]], [lowRear(LINE[1]), LINE[1]]]],
      // the white line over the blue panels and its leaning end
      ["white", 0, rect(-inner1(LINE[1]), LINE[0], lowRear(LINE[1]) - 0.08, LINE[1])],
      ["white", 1, [[lowRear(BASE[1]) - 0.09, BASE[1]], [lowRear(BASE[1]), BASE[1]], [lowRear(LINE[1]), LINE[1]], [lowRear(LINE[1]) - 0.09, LINE[1]]]],
    );
    const flash = (i: (y: number) => number, foot: number): Ring[] => [
      [[i(LINE[1]), LINE[1]], [outer(2.58), 2.58], [outer(BAND), BAND], [i(BAND), BAND]],
      // along the top the edge falls to the nose seam, then follows the shoulder to the corner
      [[i(LINE[1]), foot], [E(foot), foot], [E(2.3), 2.3], [8.85, 2.42], [outer(2.58), 2.58], [i(LINE[1]), LINE[1]]],
    ];
    for (const q of flash(inner2, LINE[1])) out.push(["white", 0, q]);
    for (const q of flash(inner1, LINE[0])) out.push(["white", 0, mirror(q)]);
    const cab: Ring = [[outer(CAB_LINE), CAB_LINE], [E(CAB_LINE), CAB_LINE], [E(WALL_TOP), WALL_TOP], [outer(WALL_TOP), WALL_TOP]];
    out.push(["cabBlue", 0, cab], ["cabBlue", 0, mirror(cab)]);
    return out;
  }
  // the multiservice scheme, after the sister BB 22387: the white line over the nose's dark band, the
  // dark band under the line, the red frame round the panels and the dark cab sides
  const [r0, r1] = [2.36, 3.27], w = 0.19;
  const lean = (y: number): number => 6.55 + 0.42 * (y - r0);
  const cab: Ring = [[lean(r0) + 0.05, r0], [wallEnd(r0), r0], [wallEnd(2.47), 2.47], [wallEnd(CAB_LINE), CAB_LINE], [wallEnd(WALL_TOP), WALL_TOP], [lean(WALL_TOP) + 0.05, WALL_TOP]];
  const leg: Ring = [[lean(r0) - w, r0], [lean(r0), r0], [lean(r1), r1], [lean(r1) - w, r1]];
  out.push(
    ["white", 0, [[-wallEnd(2.0), 2.0], [wallEnd(2.0), 2.0], [wallEnd(2.07), 2.07], [-wallEnd(2.07), 2.07]]],
    ["cabGrey", 0, cab], ["cabGrey", 0, mirror(cab)],
    ["red", 1, leg], ["red", 1, mirror(leg)],
    ["red", 1, [[-lean(r1 - 0.13) + w, r1 - 0.13], [lean(r1 - 0.13) - w, r1 - 0.13], [lean(r1) - w, r1], [-lean(r1) + w, r1]]],
  );
  return out;
}

/** The radiator grille's ribs, upright, over the dark field; its outline cut by the blue livery's stripe and flash. */
function grille(m: MeshBuilder, s: number, k: Scheme): void {
  const at = wall(s), n: Vec3 = [0, 0, s];
  const top = k === "bleue" ? GRILLE.top : 3.1;
  // under the livery that paints no dark field the grille shows its own dark panels
  if (k !== "bleue") {
    surfaceDecal(m, "dark", at, n, [[[GRILLE.rear, 2.2], [6.3, 2.2], [6.5, top], [GRILLE.rear, top]], [[lowRear(GRILLE.foot), GRILLE.foot], [GRILLE.front, GRILLE.foot], [GRILLE.front, 1.96], [lowRear(1.96), 1.96]]], 0.007);
  }
  const ribs: Ring[] = [];
  const pitch = 0.078;
  for (let i = 0; ; i++) {
    const x = GRILLE.rear + 0.03 + i * pitch, x1 = x + 0.034;
    if (x1 > GRILLE.front) break;
    const row = (a: number, b: number) => { if (b - a > 0.06) ribs.push(rect(x, a, x1, b)); };
    if (k === "bleue") {
      // the field's leaning edge cuts the ribs' heads; the flash covers what lies over its foot
      const lo = x > lowRear(LINE[1]) + 0.02 ? GRILLE.foot : x > lowRear(GRILLE.foot) + 0.02 ? -1 : LINE[1] + 0.02;
      const foot = lo < 0 ? LINE[1] + 0.02 : lo;
      if (lo < 0) row(GRILLE.foot, 1.64 + (x - 3.2) / 0.62 - 0.02);
      if (x < inner2(LINE[1]) - 0.02) row(foot, top);
      else {
        row(foot, LINE[1] - 0.02);
        if (x < inner2(top) - 0.06) row(2.25 + (x1 - 6.27) / 0.44 + 0.03, top);
      }
    } else {
      if (x1 < 6.3) row(2.22, top - 0.02);
      if (x > lowRear(1.96)) row(GRILLE.foot + 0.02, 1.94);
    }
  }
  m.scope("ribs", () => surfaceDecal(m, "rib", at, n, ribs, 0.012));
}

function door(m: MeshBuilder, s: number, e: number): void {
  const at = wall(s), n: Vec3 = [0, 0, s];
  const r = (x0: number, x1: number, y0: number, y1: number): Ring => (e > 0 ? rect(x0, y0, x1, y1) : rect(-x1, y0, -x0, y1));
  const rr = (x0: number, x1: number, y0: number, y1: number, q: number): Ring => (e > 0 ? roundRect(x0, x1, y0, y1, q) : roundRect(-x1, -x0, y0, y1, q));
  const [a, b] = DOOR.x, [y0, y1] = DOOR.y, [w0, w1] = DOOR.win;
  m.scope("seams", () => surfaceDecal(m, "groove", at, n, [r(a, a + 0.018, y0, y1), r(b - 0.018, b, y0, y1), r(a, b, y1, y1 + 0.016)], 0.015));
  m.scope("window", () => {
    surfacePanel(m, "rubber", at, n, rr(a + 0.07, b - 0.09, w0, w1, 0.05), -0.005, 0.018);
    surfacePanel(m, "glass", at, n, rr(a + 0.1, b - 0.12, w0 + 0.03, w1 - 0.03, 0.035), 0, 0.024);
  });
  m.scope("step pocket", () => {
    surfacePanel(m, "ring", at, n, rr(a + 0.05, b - 0.07, 1.22, 1.42, 0.07), -0.005, 0.014);
    surfaceDecal(m, "groove", at, n, [rr(a + 0.075, b - 0.095, 1.245, 1.395, 0.055)], 0.018);
  });
  m.scope("handle", () => block(m, "steel", ...span(e, b - 0.2, b - 0.06), 1.84, 1.865, ...side(s, W, W + 0.035)));
  m.scope("handrails", () => {
    const Z = W + 0.03;
    for (const x of [a - 0.06, b + 0.03]) {
      m.rod("steel", [e * x, 1.25, s * Z], [e * x, 2.6, s * Z], 0.016, 6);
      m.rod("steel", [e * x, 2.6, s * Z], [e * x, 2.67, s * (W - 0.01)], 0.015, 4);
      m.rod("steel", [e * x, 1.25, s * Z], [e * x, 1.18, s * (W - 0.01)], 0.015, 4);
    }
    m.rod("rail", [e * 8.18, 2.66, s * Z], [e * 8.66, 2.66, s * Z], 0.014, 6);
    for (const x of [8.2, 8.64]) m.rod("rail", [e * x, 2.66, s * Z], [e * x, 2.66, s * (W - 0.01)], 0.012, 5, false);
  });
  m.scope("side ledge", () => block(m, "ledge", ...span(e, 8.2, 8.72), LEDGE - 0.03, LEDGE, ...side(s, W - 0.01, 1.52)));
}

/** The seams of the plain panels, the door behind the grille with its porthole's ring, the lifting rings. */
function panels(m: MeshBuilder, s: number): void {
  const at = wall(s), n: Vec3 = [0, 0, s];
  m.scope("seams", () => surfaceDecal(m, "groove", at, n, [
    ...[-4.3, -2.8, -1.3].map((x) => rect(x - 0.006, 1.66, x + 0.006, 3.28)), rect(2.114, 1.66, 2.126, 2.16),
    rect(-0.24, 1.66, -0.222, 3.28), rect(0.6, 1.66, 0.618, 3.28), rect(8.87, LEDGE, 8.885, 2.4), rect(-8.885, LEDGE, -8.87, 2.4),
  ], 0.015));
  m.scope("porthole", () => {
    const ring: Ring[] = [], [cx, cy] = [0.19, 2.36];
    for (let i = 0; i < 16; i++) {
      const [a0, a1] = [(i * Math.PI) / 8, ((i + 1) * Math.PI) / 8];
      ring.push([[cx + 0.17 * Math.cos(a0), cy + 0.17 * Math.sin(a0)], [cx + 0.17 * Math.cos(a1), cy + 0.17 * Math.sin(a1)], [cx + 0.15 * Math.cos(a1), cy + 0.15 * Math.sin(a1)], [cx + 0.15 * Math.cos(a0), cy + 0.15 * Math.sin(a0)]]);
    }
    surfaceDecal(m, "groove", at, n, ring, 0.015);
  });
  m.scope("lifting rings", () => { for (const x of [-8.45, -3.6, 3.85, 8.45]) m.tube("ring", "z", x, 1.34, 0.085, 0.06, Math.min(s * W, s * (W + 0.03)), Math.max(s * W, s * (W + 0.03)), 8); });
}

/** "SNCF" toward cab 1 and the number beside the grille, the same place on both sides (72084). */
function lettering(m: MeshBuilder, s: number, k: Scheme, number: string): void {
  const words: Array<readonly [string, number, number, number]> = k === "bleue" ? [["SNCF", -5.2, 1.7, 0.18], [number, 2.55, 1.7, 0.21]] : [["SNCF", -5.2, 1.6, 0.18], [number, 2.55, 1.6, 0.2]];
  for (const [txt, cx, y, h] of words) {
    const w = wordWidth(txt, h, { weight: 0.15 });
    m.facets("ink", letters(txt, cx - (s * w) / 2, y, h, s < 0, { weight: 0.15 }).map(([a, b]) => [a, b, s * (W + 0.014)]), [0, 0, s]);
  }
}

/** The two sides. */
export function sides(m: MeshBuilder, k: Scheme, number: string): void {
  for (const s of [1, -1])
    m.scope(s > 0 ? "right side" : "left side", () => {
      m.scope("paint", () => { for (const [mat, layer, poly] of fields(k)) surfaceDecal(m, mat, wall(s), [0, 0, s], [poly], 0.004 + layer * 0.004); });
      m.scope("grille", () => grille(m, s, k));
      for (const e of [1, -1]) m.scope(e > 0 ? "front door" : "rear door", () => door(m, s, e));
      m.scope("panels", () => panels(m, s));
      m.scope("lettering", () => lettering(m, s, k, number));
    });
}

/** The point d off side s's roof slope at x, height y. */
const slope = (s: number): Place => { const l = Math.hypot(0.56, 0.65); return (x, y, d) => [x, y + (d * 0.56) / l, s * (roofZ(y) + (d * 0.65) / l)]; };

/** Where the crown's covers end and the ramps down the cab roofs begin, |x|. */
const HUMP = 7.5;

/** The louvred slopes, the covers on the crown with the exhaust between them, the fan hatches and the ramps. */
export function roof(m: MeshBuilder): void {
  for (const s of [1, -1])
    m.scope(s > 0 ? "right louvres" : "left louvres", () => {
      const at = slope(s), n: Vec3 = [0, 0.65, s * 0.76];
      const [y0, y1] = [3.58, 4.1];
      const slots: Ring[] = [];
      for (const [a, b, k] of [[-4.31, -3.22, 2], [-3.09, 3.33, 12]] as const) {
        surfacePanel(m, "louvreFrame", at, n, rect(a, y0, b, y1), -0.006, 0.02);
        const bay = (b - a) / k;
        m.scope("bays", () => surfaceDecal(m, "louvre", at, n, Array.from({ length: k }, (_, i) => rect(a + i * bay + 0.03, y0 + 0.04, a + (i + 1) * bay - 0.03, y1 - 0.04)), 0.024));
        for (let i = 0; i < k; i++) for (let j = 0; j < 7; j++) { const x = a + i * bay + 0.062 + j * ((bay - 0.07) / 7); slots.push(rect(x, y0 + 0.05, x + 0.03, y1 - 0.05)); }
      }
      m.scope("slats", () => surfaceDecal(m, "slat", at, n, slots, 0.028));
      // the joints of the cab roofs and of the plain covers
      const seam = (x0: number, x1: number): Ring => [[x0 - 0.01, GUTTER + 0.01], [x0 + 0.01, GUTTER + 0.01], [x1 + 0.01, SHOULDER], [x1 - 0.01, SHOULDER]];
      m.scope("seams", () => surfaceDecal(m, "groove", at, n, [seam(JOINT[1], JOINT[0]), seam(-JOINT[1], -JOINT[0]), seam(3.5, 3.5), seam(5.3, 5.3)], 0.008));
      m.scope("gutter", () => block(m, "groove", -8.9, 8.9, GUTTER - 0.012, GUTTER + 0.008, ...side(s, 1.4, 1.447)));
    });
  const Y = SHOULDER - 0.01;
  m.scope("rear cover", () => {
    block(m, "cover", -7.0, 3.3, Y, 4.265, -0.62, 0.62);
    surfaceDecal(m, "soot", (x, z, d) => [x, 4.265 + d, -z], [0, 1, 0], [ngon(10, 1).map(([u, v]): [number, number] => [0.9 + u * 0.8, v * 0.5])], 0.004);
  });
  m.scope("exhaust outlet", () => {
    // flat openings in the cover, by the soot over the engine's middle (72084)
    for (const x of [0.62, 1.18]) {
      block(m, "soot", x - 0.19, x + 0.19, 4.26, CROWN, -0.17, 0.17);
      block(m, "louvre", x - 0.15, x + 0.15, CROWN - 0.001, CROWN + 0.002, -0.13, 0.13);
      m.emit("smoke", [x, CROWN + 0.01, 0], 0.13);
    }
  });
  m.scope("fan hatch", () => {
    // arched across: 1.7 m wide, its crown at 4.29 m
    const arch = (y: number): Ring => [[-0.85, y], [0.85, y], [0.62, 4.245], [0.3, 4.28], [-0.3, 4.28], [-0.62, 4.245]].map(([z, v]): [number, number] => [z!, v!]);
    m.sweep("fanHatch", "x", arch(Y), 3.32, arch(Y), HUMP);
    m.sweep("fanHatch", "x", arch(Y), -HUMP, arch(Y), -7.0);
    for (let i = 0; i < 4; i++) {
      const a = 3.45 + i * 0.93;
      m.scope(`fan ${i + 1}`, () => {
        block(m, "louvre", a, a + 0.84, 4.27, 4.288, -0.29, 0.29);
        for (let j = 0; j < 4; j++) block(m, "slat", a + 0.1 + j * 0.19, a + 0.15 + j * 0.19, 4.287, CROWN + 0.004, -0.27, 0.27);
      });
    }
  });
  m.scope("ramps", () => {
    for (const e of [1, -1]) {
      const [w, h, f, tip, ys] = [0.62, 4.245, HUMP, 7.93, SHOULDER - 0.03];
      const p = (x: number, y: number, z: number): Vec3 => [e * x, y, z];
      const row: Vec3[] = [p(f, Y, -0.85), p(f, h, -w), p(f, 4.28, -0.3), p(f, 4.28, 0.3), p(f, h, w), p(f, Y, 0.85)];
      const nose: Vec3[] = [p(f + 0.08, ys, -0.9), p(tip - 0.25, ys, -0.62), p(tip, ys, -0.25), p(tip, ys, 0.25), p(tip - 0.25, ys, 0.62), p(f + 0.08, ys, 0.9)];
      for (let i = 1; i < row.length; i++) {
        const [a, b, c, d] = [row[i - 1]!, row[i]!, nose[i]!, nose[i - 1]!];
        m.facets("fanHatch", [a, b, c, a, c, d], [e * 0.3, 1, (a[2] + b[2]) * 0.3]);
      }
    }
  });
}

function wheelset(m: MeshBuilder, x: number, ay: number): void {
  const axle = ngon(8, 0.09, 0, x, ay);
  m.sweep("steel", "z", axle, -0.98, axle, 0.98);
  for (const s of [1, -1]) {
    sweepZ(m, "steel", ngon(16, WHEEL_R, Math.PI / 16, x, ay), side(s, 0.665, 0.8));
    sweepZ(m, "wheel", ngon(12, WHEEL_R * 0.82, 0, x, ay), side(s, 0.8, 0.82));
  }
}

/** One monomotor C bogie about xc; `e` points to its own cab. */
function bogie(m: MeshBuilder, xc: number, e: number): void {
  m.bogie(() => {
    const ay = WHEEL_R * Math.cos(Math.PI / 16);
    for (const d of AXLES) m.scope("wheelset", () => wheelset(m, xc + d, ay));
    m.scope("motor", () => {
      const q = ngon(12, 0.42, 0, xc - e * 0.8, ay + 0.08);
      m.sweep("bogie", "z", q, -0.6, q, 0.6);
      block(m, "bogie", xc - 1.6, xc + 1.6, ay - 0.24, ay + 0.28, 0.5, 0.64);
    });
    for (const s of [1, -1])
      m.scope(s > 0 ? "right" : "left", () => {
        m.scope("frame", () => {
          // the deep side frame, its broad plates coming down between the wheels and at both ends
          const top: Ring = [[xc - 2.42, 1.04], [xc + 2.42, 1.04]], low: Ring = [[xc - 2.42, 0.8], [xc + 2.42, 0.8]];
          plate(m, "bogie", top, low, ...side(s, 0.9, 1.12));
          for (const c of [-0.8, 0.8]) {
            const web: Ring = [[xc + c - 0.17, 0.27], [xc + c + 0.17, 0.27], [xc + c + 0.24, 0.81], [xc + c - 0.24, 0.81]];
            sweepZ(m, "bogieLight", web, side(s, 0.88, 1.14));
          }
          for (const c of [-2.33, 2.33]) block(m, "bogieLight", xc + c - 0.1, xc + c + 0.1, 0.27, 0.81, ...side(s, 0.88, 1.1));
          // the ties along the foot of the plates
          for (const [a, b] of [[-2.33, -0.8], [-0.8, 0.8], [0.8, 2.33]] as const) tubeX(m, "gear", 0.028, xc + a, 0.3, s * 1.0, xc + b, 0.3, s * 1.0, 5);
        });
        AXLES.forEach((d, i) =>
          m.scope(`axle ${i + 1}`, () => {
            const x = xc + d;
            m.scope("axle box", () => {
              const body: Ring = [[x - 0.17, 0.28], [x + 0.17, 0.28], [x + 0.24, 0.5], [x + 0.2, 0.84], [x - 0.2, 0.84], [x - 0.24, 0.5]];
              sweepZ(m, "gear", body, side(s, 0.915, 1.2));
              sweepZ(m, "bogieLight", ngon(10, 0.16, 0, x, ay), side(s, 1.2, 1.27));
              sweepZ(m, "steel", ngon(6, 0.055, 0, x, ay), side(s, 1.27, 1.29));
              const foot: Ring = [[x - 0.56, 0.25], [x - 0.4, 0.19], [x + 0.4, 0.19], [x + 0.56, 0.25], [x + 0.56, 0.35], [x - 0.56, 0.35]];
              sweepZ(m, "gear", foot, side(s, 0.94, 1.22));
            });
            m.scope("springs", () => {
              // the tall coil toward the cab, the shorter one behind (72029, 72084)
              coil(m, "spring", x + e * 0.4, s * 1.09, 0.345, 0.86, 0.13, 4, 6);
              coil(m, "spring", x - e * 0.4, s * 1.09, 0.345, 0.76, 0.115, 3, 6);
              block(m, "gear", x + e * 0.4 - 0.14, x + e * 0.4 + 0.14, 0.855, 0.93, ...side(s, 0.96, 1.24));
              block(m, "gear", x - e * 0.4 - 0.13, x - e * 0.4 + 0.13, 0.755, 0.84, ...side(s, 0.96, 1.22));
            });
          }));
        m.scope("dampers", () => {
          // the square hanger beside each damper, grey as the lockers (72163, 72084)
          for (const c of [-0.95, 0.68]) block(m, "locker", xc + e * c - 0.11, xc + e * c + 0.11, 0.7, 1.14, ...side(s, 1.24, 1.4));
          for (const c of [-0.34, 1.3]) {
            tubeX(m, "gear", 0.06, xc + e * c - 0.24, 0.97, s * 1.28, xc + e * c + 0.24, 0.97, s * 1.28, 8);
            tubeX(m, "steel", 0.03, xc + e * c - 0.5, 0.97, s * 1.28, xc + e * c + 0.5, 0.97, s * 1.28, 5);
          }
          block(m, "bogie", xc - 2.2, xc + 2.2, 1.03, 1.1, ...side(s, 1.0, 1.24));
        });
        m.scope("pipes", () => {
          // the sand pipe raked down from the sill to the leading wheel (72084, 72163)
          m.rod("steel", [xc + e * 1.95, 0.98, s * 1.3], [xc + e * 2.35, 0.72, s * 1.26], 0.024, 5);
          m.rod("steel", [xc + e * 2.35, 0.72, s * 1.26], [xc + e * 2.42, 0.3, s * 0.95], 0.024, 5);
          m.rod("hose", [xc + e * 0.2, 1.1, s * 1.32], [xc + e * 0.1, 0.7, s * 1.33], 0.018, 5);
          m.rod("hose", [xc + e * 0.1, 0.7, s * 1.33], [xc + e * 0.38, 0.5, s * 1.28], 0.018, 5);
        });
      });
    m.scope("cross beams", () => { for (const c of [-2.33, 2.33]) block(m, "bogie", xc + c - 0.06, xc + c + 0.06, 0.6, 1.0, -0.9, 0.9); });
  });
}

/** The bogies, the tank and the lockers between them, the cab ladders. */
export function gear(m: MeshBuilder): void {
  m.scope("bogies", () => { for (const e of [1, -1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => bogie(m, e * BOGIE_X, e)); });
  m.scope("underframe", () => {
    for (const s of [1, -1]) block(m, "underframe", -7.3, 7.3, 1.05, SILL + 0.005, ...side(s, 0.6, 1.36));
    m.scope("fuel tank", () => {
      // flat-topped, round-bellied across the whole width
      const belly: Ring = [[-1.3, 1.0], [-1.34, 0.72], [-1.16, 0.44], [-0.78, 0.27], [-0.3, 0.21], [0.3, 0.21], [0.78, 0.27], [1.16, 0.44], [1.34, 0.72], [1.3, 1.0]];
      const grow = (d: number): Ring => belly.map(([z, y]): [number, number] => [z + Math.sign(z) * d, y > 0.9 ? SILL + 0.003 : y - d]);
      m.sweep("tank", "x", belly, -1.79, belly, 1.34);
      for (const x of [-1.68, -0.2, 1.24]) m.sweep("strap", "x", grow(0.025), x - 0.05, grow(0.025), x + 0.05);
    });
    m.scope("lockers", () => {
      for (const s of [1, -1])
        for (const [a, b, y] of [[-2.83, -1.92, 0.55], [1.49, 2.39, 0.57], [2.43, 3.34, 0.57]] as const) {
          block(m, "locker", a, b, y, SILL + 0.002, ...side(s, 0.7, 1.4));
          const at: Place = (x, v, d) => [x, v, s * (1.4 + d)];
          surfaceDecal(m, "groove", at, [0, 0, s], [rect(a + 0.02, (y + 1.1) / 2 - 0.006, b - 0.02, (y + 1.1) / 2 + 0.006), rect((a + b) / 2 - 0.05, (y + 1.1) / 2 + 0.08, (a + b) / 2 + 0.05, (y + 1.1) / 2 + 0.11)], 0.004);
        }
      // the ducts behind them, closing the view through
      block(m, "underframe", 1.4, 3.3, 0.5, SILL + 0.001, -0.72, 0.72);
      block(m, "underframe", -2.9, -1.85, 0.5, SILL + 0.001, -0.72, 0.72);
      // the brake gear between the lockers and the bogies (72084, both ends)
      block(m, "underframe", -3.5, -2.9, 0.62, SILL + 0.001, -1.0, 1.0);
      block(m, "underframe", 3.3, 3.5, 0.62, SILL + 0.001, -1.0, 1.0);
    });
  });
  m.scope("cab ladders", () => {
    for (const e of [1, -1])
      for (const s of [1, -1])
        m.scope(`${e > 0 ? "front" : "rear"} ${s > 0 ? "right" : "left"}`, () => {
          for (const x of [7.62, 7.96]) m.rod("gear", [e * x, 1.12, s * 1.4], [e * x, 0.36, s * 1.4], 0.018, 5);
          for (const y of [0.38, 0.8]) block(m, "gear", ...span(e, 7.6, 7.98), y, y + 0.03, ...side(s, 1.28, 1.46));
        });
  });
}
