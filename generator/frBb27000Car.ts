// The SNCF BB 27000 between its noses (frBb27000.ts, frBb27000Nose.ts): the sides, the roof and the
// running gear. Positions from the cameras fitted over the photographs (assets/sncf-bb27000/SOURCES.md),
// end 1 at +x; the locomotive is the same turned about its vertical axis except where noted:
//
// - sides: the cab door 6.45 - 7.02 m (1.57 - 3.27 m high) between long rails; the corrugations, a lip
//   each 0.1335 m from 1.62 to 3.22 m; on the left side the tall filter panel behind the green cab's
//   door (5.28 - 6.22 m), a small window (1.48 - 2.15 m) and a second panel at cab 2 behind a strip of
//   corrugations (-4.42 to -5.53 m); on the right side (427020) only the green cab's panel;
// - the paint: the green cab's edge leans from 4.40 m at the sill to 3.07 m at the roof, the white band
//   behind it 3.7 m wide and down to the sill, "FRET" in green over the corrugations, 1.61 - 2.52 m;
// - roof: sloping plates with lashing slots up to a rim at 3.74 m, the deck sunk behind it with the
//   pantographs, the cable run, insulators and breaker; two louvred housings to 4.08 m, one per side and
//   staggered, the left from -1.5 to 3.35 m, the right from -3.35 to 1.5 m; on the cab roofs the dark
//   box, the aerial's plate and the horns. Folded, the collectors reach the published 4.31 m;
// - bogies: a deep web with two round holes between the axles, every axle box in a low cradle between
//   two coils; at two corners (end 1 right, end 2 left) a square box hides the web.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { rect, roundRect, singleArm, surfaceDecal, surfacePanel, sweepZ, type Place } from "./czElectricKit.ts";
import { coil } from "./cd163.ts";
import { block, side } from "./vehicleParts.ts";
import { letters, wordWidth, type LetterStyle } from "./letters.ts";
import { BEND, DECK, DEEP, NUMBER, PAINT_TOP, ROOF, ROOF_W, SILL, TOP_W, W, WHITE_W, emblem, greenEdge, greenEnd, paintAt, wallW } from "./frBb27000Nose.ts";

/** The bogies' centres (pivots 10.06 m), half the wheelbase (2.6 m), the wheels' radius (1,150 mm). */
export const BOGIE_X = 5.03;
export const HALF_BASE = 1.3;
export const WHEEL_R = 0.575;
/** The cab door, its window, the tall filter panel (its field and its frame), the small window. */
export const DOOR = { x: [6.45, 7.02], y: [1.57, 3.27], win: [2.66, 3.15] } as const;
const PANEL = { x: [5.28, 6.22], y: [1.47, 3.32], in: [5.36, 6.16], iy: [1.63, 3.11] } as const;
export const SMALL = { x: [1.48, 2.15], y: [2.51, 3.17] } as const;
/** The second filter panel of the left side, at cab 2. */
const PANEL_2 = { x: [-5.53, -4.42], in: [-5.43, -4.49] } as const;
/** The corrugations: the first lip's foot, their pitch and number. */
export const RIBS = { y: 1.62, pitch: 0.1335, n: 13 } as const;
/** The corrugated lengths of each side, rear end first. */
export const RIB_X: Record<number, ReadonlyArray<readonly [number, number]>> = {
  [1]: [[-5.2, 6.17]],
  [-1]: [[-6.35, -5.55], [-4.4, 5.2]],
};

const wall = (s: number): Place => (x, y, d) => [x, y, s * (wallW(y) + d)];
const span = (e: number, a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
const SHADE = { green: "greenShade", white: "whiteShade", body: "bodyShade", skirt: "skirt" } as const;

/** The corrugations: a lip standing out over its own shadow, in the paint it crosses. */
function ribs(m: MeshBuilder, s: number): void {
  const e = greenEnd(s), n: Vec3 = [0, 0, s];
  const lips = new Map<string, Vec3[]>(), lines = new Map<string, Ring[]>();
  for (let i = 0; i < RIBS.n; i++) {
    const y = RIBS.y + i * RIBS.pitch;
    for (const [a, b] of RIB_X[s]!) {
      const gaps: Array<readonly [number, number]> = s < 0 && a < SMALL.x[0] && b > SMALL.x[1] && y > SMALL.y[0] - 0.1 && y < SMALL.y[1] + 0.03
        ? [[a, SMALL.x[0] - 0.05], [SMALL.x[1] + 0.05, b]] : [[a, b]];
      for (const [p, q] of gaps) {
        // the paint's edges lean: cut at them, each piece's ends following its edge
        const cut = [(h: number): number => e * greenEdge(h), (h: number): number => e * (greenEdge(h) - WHITE_W)];
        if (e > 0) cut.reverse();
        const ends: Array<(h: number) => number> = [() => p, ...cut.filter((f) => f(y) > p + 0.05 && f(y) < q - 0.05), () => q];
        for (let k = 1; k < ends.length; k++) {
          const f = ends[k - 1]!, g = ends[k]!;
          const mat = paintAt(s, (f(y) + g(y)) / 2, y);
          const at = (x: number, h: number, d: number): Vec3 => [x, h, s * (wallW(h) + d)];
          const [y0, y1, y2] = [y, y + 0.014, y + 0.075];
          if (!lips.has(mat)) { lips.set(mat, []); lines.set(mat, []); }
          lips.get(mat)!.push(
            at(f(y0), y0, 0.002), at(g(y0), y0, 0.002), at(g(y1), y1, 0.02), at(f(y0), y0, 0.002), at(g(y1), y1, 0.02), at(f(y1), y1, 0.02),
            at(f(y1), y1, 0.02), at(g(y1), y1, 0.02), at(g(y2), y2, 0.001), at(f(y1), y1, 0.02), at(g(y2), y2, 0.001), at(f(y2), y2, 0.001));
          lines.get(mat)!.push([[f(y - 0.03), y - 0.03], [g(y - 0.03), y - 0.03], [g(y), y], [f(y), y]]);
        }
      }
    }
  }
  for (const mat of ["green", "white", "body"] as const) {
    if (!lips.has(mat)) continue;
    m.scope(`${mat} lips`, () => m.facets(mat, lips.get(mat)!, n));
    m.scope(`${mat} shadows`, () => surfaceDecal(m, SHADE[mat], wall(s), n, lines.get(mat)!, 0.003));
  }
}

const frame = (x0: number, x1: number, y0: number, y1: number, t: number): Ring[] => [rect(x0, y0, x1, y0 + t), rect(x0, y1 - t, x1, y1), rect(x0, y0 + t, x0 + t, y1 - t), rect(x1 - t, y0 + t, x1, y1 - t)];

/** A cab door with its window, its rails, the folded mirror ahead of it and the steps hung under it. */
function cabDoor(m: MeshBuilder, s: number, e: number): void {
  const at = wall(s), n: Vec3 = [0, 0, s];
  const [a, b] = DOOR.x, [y0, y1] = DOOR.y;
  const r = (x0: number, x1: number, v0: number, v1: number): Ring => { const [p, q] = span(e, x0, x1); return rect(p, v0, q, v1); };
  const rr = (x0: number, x1: number, v0: number, v1: number, c: number): Ring => { const [p, q] = span(e, x0, x1); return roundRect(p, q, v0, v1, c); };
  const [p, q] = span(e, a, b);
  m.scope("seams", () => surfaceDecal(m, "groove", at, n, frame(p, q, y0, y1, 0.016), 0.004));
  m.scope("window", () => {
    surfacePanel(m, "rubber", at, n, rr(a + 0.12, b - 0.04, DOOR.win[0], DOOR.win[1], 0.03), -0.005, 0.01);
    surfacePanel(m, "glass", at, n, r(a + 0.145, b - 0.065, DOOR.win[0] + 0.025, DOOR.win[1] - 0.025), 0, 0.016);
  });
  m.scope("lock", () => {
    surfaceDecal(m, "groove", at, n, [r(b - 0.17, b - 0.04, 1.72, 1.94)], 0.005);
    block(m, "steel", ...span(e, b - 0.16, b - 0.05), 1.86, 1.885, ...side(s, W, W + 0.03));
  });
  m.scope("sill", () => block(m, "steel", ...span(e, a + 0.1, b - 0.1), 1.53, 1.565, ...side(s, W - 0.01, W + 0.03)));
  m.scope("drip rail", () => block(m, "groove", ...span(e, a - 0.05, b + 0.08), 3.33, 3.35, ...side(s, W - 0.04, W + 0.025)));
  m.scope("handrails", () => {
    const Z = W + 0.05;
    for (const x of [a - 0.07, b + 0.17]) {
      m.rod("steel", [e * x, 1.24, s * Z], [e * x, 2.78, s * Z], 0.017, 5);
      m.rod("steel", [e * x, 2.78, s * Z], [e * (x + 0.02), 2.83, s * (W - 0.01)], 0.017, 4, false);
      m.rod("steel", [e * x, 1.24, s * Z], [e * (x + 0.02), 1.19, s * (W - 0.01)], 0.017, 4, false);
    }
  });
  m.scope("mirror", () => {
    // folded back: a dark glass in a tubular guard between two hinges (427094, 427020)
    block(m, "wiper", ...span(e, 7.34, 7.53), 2.71, 3.17, ...side(s, W + 0.03, W + 0.075));
    for (const y of [2.68, 3.2]) m.rod("wiper", [e * 7.36, y, s * (W + 0.085)], [e * 7.56, y, s * (W + 0.085)], 0.01, 3, false);
    for (const x of [7.36, 7.56]) m.rod("wiper", [e * x, 2.68, s * (W + 0.085)], [e * x, 3.2, s * (W + 0.085)], 0.01, 3, false);
    for (const y of [2.6, 3.17]) block(m, "wiper", ...span(e, 7.54, 7.6), y, y + 0.11, ...side(s, W - 0.01, W + 0.1));
  });
  m.scope("steps", () => {
    for (const x of [6.44, 6.9]) block(m, "stepGrey", ...span(e, x, x + 0.03), 0.5, 1.3, ...side(s, W - 0.1, W + 0.06));
    block(m, "underframe", ...span(e, 6.46, 6.91), 1.02, 1.28, ...side(s, W - 0.03, W + 0.005));
    for (const y of [0.51, 0.8, 1.06]) block(m, "tread", ...span(e, 6.46, 6.91), y, y + 0.03, ...side(s, W - 0.1, W + 0.055));
    block(m, "stepGrey", ...span(e, 6.46, 6.91), 1.27, 1.3, ...side(s, W - 0.02, W + 0.06));
  });
}

/** A tall filter panel: its surround, its frame, the pleated field. */
function filter(m: MeshBuilder, s: number, x: readonly [number, number], inner: readonly [number, number], tone: "green" | "body"): void {
  const at = wall(s), n: Vec3 = [0, 0, s];
  m.scope("surround", () => surfaceDecal(m, SHADE[tone], at, n, frame(x[0], x[1], PANEL.y[0], BEND - 0.01, 0.012), 0.004));
  m.scope("drip rail", () => block(m, SHADE[tone], x[0] + 0.02, x[1] - 0.02, 3.3, 3.318, ...side(s, W - 0.04, W + 0.02)));
  const [y0, y1] = PANEL.iy;
  m.scope("frame", () => {
    surfacePanel(m, "groove", at, n, rect(inner[0], y0, inner[1], y1), -0.005, 0.006);
    surfacePanel(m, tone, at, n, rect(inner[0] + 0.025, y0 + 0.035, inner[1] - 0.025, y1 - 0.025), 0, 0.014);
  });
  const [p, q] = [inner[0] + 0.085, inner[1] - 0.085];
  m.scope("field", () => surfaceDecal(m, "filter", at, n, [rect(p, y0 + 0.11, q, y1 - 0.1)], 0.018));
  m.scope("pleats", () => {
    const k = 9, w = (q - p) / k;
    surfaceDecal(m, "filterShade", at, n, Array.from({ length: k }, (_, i) => rect(p + (i + 0.3) * w, y0 + 0.115, p + (i + 0.6) * w, y1 - 0.105)), 0.021);
  });
}

/** The joints, the lifting rings, the little boxes; the small window of the left side. */
function panels(m: MeshBuilder, s: number): void {
  const at = wall(s), n: Vec3 = [0, 0, s], e = greenEnd(s);
  const lines: Ring[] = [rect(-4.22, 1.455, 3.95, 1.463), rect(-4.226, SILL + 0.01, -4.218, 1.455), rect(3.95, SILL + 0.01, 3.958, 1.455)];
  for (const k of [1, -1]) {
    const q = span(k, 6.2, 8.62), v = span(k, 7.376, 7.386);
    lines.push(rect(q[0], 1.474, q[1], 1.486), rect(v[0], SILL + 0.01, v[1], 1.474));
  }
  m.scope("joints", () => surfaceDecal(m, "groove", at, n, lines, 0.004));
  m.scope("lifting rings", () => {
    for (const x of [-7.78, -2.36, 2.36, 7.78]) {
      surfaceDecal(m, "guard", at, n, [ngon(8, 0.078, 0, x, 1.29)], 0.01);
      surfaceDecal(m, "guard", at, n, [rect(x - 0.025, 1.13, x + 0.025, 1.225)], 0.006);
    }
  });
  m.scope("sockets", () => {
    for (const k of [1, -1]) block(m, "skirt", ...span(k, 5.77, 6.04), 1.09, 1.31, ...side(s, W - 0.01, W + 0.055));
    block(m, paintAt(s, e * -0.1, 1.7) === "white" ? "white" : "body", e * -0.02 - 0.1, e * -0.02 + 0.1, 1.64, 1.75, ...side(s, W - 0.01, W + 0.04));
  });
  m.scope("sill strip", () => block(m, "sillStrip", -3.9, 2.9, 0.985, SILL - 0.002, ...side(s, 1.3, W - 0.015)));
  if (s < 0) m.scope("small window", () => {
    surfacePanel(m, "white", at, n, roundRect(SMALL.x[0], SMALL.x[1], SMALL.y[0], SMALL.y[1], 0.03), -0.005, 0.028);
    surfacePanel(m, "filter", at, n, rect(SMALL.x[0] + 0.1, SMALL.y[0] + 0.08, SMALL.x[1] - 0.1, SMALL.y[1] - 0.06), 0, 0.034);
    block(m, "whiteShade", SMALL.x[0] - 0.05, SMALL.x[1] + 0.12, 3.3, 3.325, ...side(s, W - 0.04, W + 0.02));
  });
}

/** The number on the green cab, the emblem on the grey one, "FRET" on the white band, the end's figure on the skirt. */
function lettering(m: MeshBuilder, s: number, number: string): void {
  const n: Vec3 = [0, 0, s], e = greenEnd(s), at = wall(s);
  // the reader's u runs toward +x on the right side, -x on the left
  const word = (mat: string, text: string, x: number, y: number, h: number, style: LetterStyle, d: number) =>
    m.facets(mat, letters(text, x, y, h, s < 0, style).map(([a, b]) => at(a, b, d)), n);
  m.scope("number", () => {
    const h = 0.225, w = wordWidth(number, h, NUMBER);
    word("white", number, e * 8.0 - (s * w) / 2, 1.61, h, NUMBER, 0.006);
  });
  m.scope("emblem", () => emblem(m, at, n, s > 0 ? 7.62 : -7.62, 1.81, 0.78, 0.4, s < 0));
  m.scope("fret", () => {
    // a tall F and small capitals, leaning with the paint's edge; on the corrugations' crests
    const big = { weight: 0.19, width: 0.6, gap: 0.1, slant: 0.5 }, small = { weight: 0.2, width: 0.9, gap: 0.2, slant: 0.5 };
    const u0 = e * 3.74;
    word("green", "F", u0, 1.62, 0.9, big, 0.024);
    word("green", "RET", u0 + s * 0.7, 1.62, 0.72, small, 0.024);
  });
  m.scope("end figures", () => {
    for (const k of [1, -1]) {
      const style = { weight: 0.18, width: 0.6, gap: 0.1 }, text = k > 0 ? "1" : "2";
      word("white", text, k * 8.16 - (s * wordWidth(text, 0.17, style)) / 2, 1.1, 0.17, style, 0.006);
    }
  });
}

/** The two sides. */
export function sides(m: MeshBuilder, number: string): void {
  for (const s of [1, -1])
    m.scope(s > 0 ? "right side" : "left side", () => {
      const e = greenEnd(s);
      m.scope("corrugations", () => ribs(m, s));
      for (const k of [1, -1]) m.scope(k > 0 ? "front door" : "rear door", () => cabDoor(m, s, k));
      const [a, b] = span(e, PANEL.x[0], PANEL.x[1]), [c, d] = span(e, PANEL.in[0], PANEL.in[1]);
      m.scope("green cab filter", () => filter(m, s, [a, b], [c, d], "green"));
      if (s < 0) m.scope("grey cab filter", () => filter(m, s, PANEL_2.x, PANEL_2.in, "body"));
      m.scope("panels", () => panels(m, s));
      m.scope("lettering", () => lettering(m, s, number));
    });
}

// --- the roof -----------------------------------------------------------------------

/** The pantographs: the base's centre (its hinge 0.5 m inboard), the base's top, the arms. */
export const PANTO = { x: 5.55, baseY: 3.9, lower: 1.7, upper: 2.1 } as const;
/** The housings' top; the left one's ends (the right one's are its mirror about the vertical axis). */
export const HOUSING = { y: 4.08, x: [-1.5, 3.35] } as const;

/** One louvred housing on side s: a sloping flank with five bays, a flat top, black ends leaning in. */
function housing(m: MeshBuilder, s: number): void {
  const k = -s; // +1 on the left side: its long end toward end 1
  const [a, b] = HOUSING.x, top = HOUSING.y, foot = 3.72;
  const p = (x: number, y: number, u: number): Vec3 => [k * x, y, s * u];
  const quad = (mat: string, q: readonly Vec3[], n: Vec3) => m.facets(mat, [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], n);
  const U0 = 1.05, U1 = 0.8;
  m.scope("flank", () => quad("roofGrey", [p(a, foot, U0), p(b, foot, U0), p(b - 0.1, top, U1), p(a + 0.1, top, U1)], [0, 0.5, s]));
  m.scope("top", () => quad("roofGrey", [p(a + 0.1, top, U1), p(b - 0.1, top, U1), p(b - 0.1, top, 0), p(a + 0.1, top, 0)], [0, 1, 0]));
  m.scope("ends", () => {
    for (const [x, d] of [[b, -0.1], [a, 0.1]] as const) {
      const n: Vec3 = [d < 0 ? k : -k, 0.1, 0];
      quad("louvre", [p(x, DECK, U0), p(x, DECK, 0), p(x, foot, 0), p(x, foot, U0)], n);
      quad("louvre", [p(x, foot, U0), p(x, foot, 0), p(x + d, top, 0), p(x + d, top, U1)], n);
    }
  });
  m.scope("inner flank", () => {
    quad("roofGrey", [p(a, DECK, 0), p(b, DECK, 0), p(b, foot, 0), p(a, foot, 0)], [0, 0, -s]);
    quad("roofGrey", [p(a, foot, 0), p(b, foot, 0), p(b - 0.1, top, 0), p(a + 0.1, top, 0)], [0, 0, -s]);
  });
  // the bays: the left side's five reach the end, the right side's four leave a plain sheet toward end 1 (427020)
  const at: Place = (x, t, d) => {
    const l = Math.hypot(top - foot, U0 - U1);
    return [k * x, foot + (top - foot) * t + (d * (U0 - U1)) / l, s * (U0 - (U0 - U1) * t + (d * (top - foot)) / l)];
  };
  const n: Vec3 = [0, 0.57, s * 0.82];
  const bays = s < 0 ? 5 : 4, x0 = s < 0 ? a + 0.1 : a + 1.15, x1 = b - 0.1, w = (x1 - x0) / bays;
  const open: Ring[] = [], slats: Ring[] = [];
  for (let i = 0; i < bays; i++) {
    const [q0, q1] = [x0 + i * w + 0.035, x0 + (i + 1) * w - 0.035];
    open.push(rect(q0, 0.1, q1, 0.95));
    for (let j = 0; j < 6; j++) slats.push(rect(q0 + 0.015, 0.16 + j * 0.135, q1 - 0.015, 0.215 + j * 0.135));
  }
  m.scope("bays", () => surfaceDecal(m, "louvre", at, n, open, 0.006));
  m.scope("slats", () => surfaceDecal(m, "slat", at, n, slats, 0.012));
  // the seams on the flat top
  m.scope("top seams", () => surfaceDecal(m, "groove", (x, u, d) => [k * x, top + d, s * u], [0, 1, 0], Array.from({ length: 4 }, (_, i) => rect(a + 1.05 + i * 0.95, 0.02, a + 1.06 + i * 0.95, U1 - 0.02)), 0.004));
}

/** The lashing slots and the joint of the cab roof on the sloping plates. */
function slopes(m: MeshBuilder, s: number): void {
  const l = Math.hypot(ROOF - PAINT_TOP, TOP_W - ROOF_W);
  const at: Place = (x, t, d) => [x, PAINT_TOP + (ROOF - PAINT_TOP) * t + (d * (TOP_W - ROOF_W)) / l, s * (TOP_W - (TOP_W - ROOF_W) * t + (d * (ROOF - PAINT_TOP)) / l)];
  const n: Vec3 = [0, 0.7, s * 0.7];
  m.scope("slots", () => surfaceDecal(m, "groove", at, n, Array.from({ length: 13 }, (_, i): Ring => { const x = -5.46 + i * 0.91; return [[x - 0.03, 0.2], [x + 0.03, 0.2], [x + 0.06, 0.38], [x, 0.38]]; }), 0.005));
  const joints: Ring[] = [];
  for (const k of [1, -1]) {
    const q: Ring = [[6.38, 0], [6.395, 0], [6.28, 0.98], [6.265, 0.98]];
    joints.push(k > 0 ? q : q.map(([x, t]): [number, number] => [-x, t]).reverse());
  }
  m.scope("joints", () => surfaceDecal(m, "groove", at, n, joints, 0.005));
  m.scope("gutter", () => surfaceDecal(m, "groove", wall(s), [0, 0, s], [rect(-7.9, PAINT_TOP - 0.014, 7.9, PAINT_TOP - 0.002)], 0.005));
}

/** A ribbed insulator from y0 to y1. */
function sheds(m: MeshBuilder, x: number, z: number, y0: number, y1: number, r: number): void {
  coil(m, "insulator", x, z, y0, y1, r, 2, 6);
}

/** The equipment on the deck and the cab roof at end e; the two ends are turned copies. */
function endEquipment(m: MeshBuilder, e: number): void {
  const at = (x: number, y: number, z: number): Vec3 => [e * x, y, e * z];
  const box = (mat: string, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => block(m, mat, ...span(e, x0, x1), y0, y1, ...span(e, z0, z1));
  const run = (mat: string, r: number, p: readonly Vec3[]) => { for (let i = 1; i < p.length; i++) m.rod(mat, at(...p[i - 1]!), at(...p[i]!), r, 5, false); };
  m.scope("breaker", () => {
    // on the free quarter of the deck beside the housing, toward +z at end 1 (427020, 427065)
    box("gearDark", 1.75, 2.35, DECK, 3.86, 0.25, 0.85);
    sheds(m, e * 2.05, e * 0.55, 3.86, 4.1, 0.13);
    box("gearDark", 1.9, 2.95, 4.1, 4.15, 0.5, 0.6);
    sheds(m, e * 2.85, e * 0.55, DECK, 4.1, 0.11);
    box("gearDark", 3.5, 3.95, DECK, 3.84, 0.3, 0.8);
  });
  m.scope("bus", () => {
    for (const [x, z] of [[3.3, 0.62], [4.2, 0.62]] as const) sheds(m, e * x, e * z, DECK, 3.97, 0.075);
    run("conductor", 0.022, [[2.85, 4.12, 0.55], [3.3, 3.98, 0.62], [4.2, 3.98, 0.62], [4.65, 3.94, 0.5], [4.98, 3.95, 0.45]]);
    // the thick cables bending down to the deck (427020, 27112M)
    for (const z of [0.72, 0.86]) run("hose", 0.035, [[3.75, 3.84, z - 0.1], [3.9, 3.98, z], [4.5, 4.04, z], [4.72, 3.98, z], [4.85, 3.8, z], [4.88, DECK, z]]);
  });
  m.scope("arresters", () => {
    // across the deck, seen over the left rim of 427094
    sheds(m, e * 3.85, e * -0.62, DECK, 3.98, 0.15);
    m.rod("gearDark", at(4.45, DECK, -0.62), at(4.45, 4.02, -0.62), 0.04, 6);
    box("gearDark", 4.38, 4.52, 3.98, 4.09, -0.69, -0.55);
    run("conductor", 0.018, [[3.85, 3.98, -0.62], [4.1, 4.07, -0.62], [4.45, 4.05, -0.62]]);
  });
  m.scope("aerial", () => {
    box("gearDark", 5.9, 6.1, DECK, 4.09, 0.72, 0.94);
    const plate = (r: number): Ring => { const c: Ring = [[7.2 - r, 0.4 + r], [7.2 + r, 0.4 + r], [7.2 + r, 0.4 - r], [7.2 - r, 0.4 - r]]; return c.map(([x, z]): [number, number] => [e * x, e * z]); };
    m.loft("gearDark", plate(0.1), ROOF - 0.005, plate(0.16), 3.9);
    m.loft("wiper", plate(0.16), 3.9, plate(0.31), 3.935);
    m.cap("wiper", plate(0.16), 3.9, false);
    m.rod("wiper", at(7.2, 3.93, 0.4), at(7.2, 3.99, 0.4), 0.03, 6);
  });
  m.scope("horns", () => {
    box("gearDark", 7.56, 7.62, ROOF - 0.005, 3.93, -0.34, 0.14);
    box("gearDark", 7.84, 7.9, 3.7, 3.9, -0.32, 0.1);
    for (const [z, x, y] of [[-0.24, 8.0, 3.96], [0.03, 7.86, 3.99]] as const) {
      m.rod("horn", at(7.5, y, z), at(x - 0.14, y, z), 0.035, 6);
      const [t, b] = [ngon(8, 0.036, 0, e * z, y), ngon(8, 0.095, 0, e * z, y)];
      const [p, q] = span(e, x - 0.16, x);
      m.sweep("horn", "x", e > 0 ? t : b, p, e > 0 ? b : t, q);
    }
  });
}

/** The roof: slopes, housings, equipment, the rear pantograph raised and the front one folded. */
export function roof(m: MeshBuilder): void {
  for (const s of [1, -1])
    m.scope(s > 0 ? "right" : "left", () => {
      slopes(m, s);
      m.scope("louvred housing", () => housing(m, s));
    });
  for (const e of [1, -1]) m.scope(e > 0 ? "front equipment" : "rear equipment", () => endEquipment(m, e));
  m.scope("pantographs", () => {
    for (const e of [1, -1])
      m.scope(e > 0 ? "front pantograph" : "rear pantograph", () => {
        for (const dx of [-0.5, 0.5]) for (const z of [-0.45, 0.45]) sheds(m, e * PANTO.x + dx, z, DECK, PANTO.baseY - 0.002, 0.07);
        singleArm(m, { ownInsulators: true, xc: e * PANTO.x, roofY: DECK, baseY: PANTO.baseY, h: -e, raised: e < 0, lower: PANTO.lower, upper: PANTO.upper });
      });
  });
}

// --- the running gear ---------------------------------------------------------------

function wheelset(m: MeshBuilder, x: number, ay: number): void {
  const axle = ngon(6, 0.085, 0, x, ay);
  m.sweep("steel", "z", axle, -1.0, axle, 1.0);
  for (const s of [1, -1]) {
    sweepZ(m, "steel", ngon(20, WHEEL_R, Math.PI / 20, x, ay), side(s, 0.665, 0.8));
    surfaceDecal(m, "wheel", (u, v, d) => [u, v, s * (0.8 + d)], [0, 0, s], [ngon(14, WHEEL_R * 0.84, 0, x, ay)], 0.006);
  }
}

/** The bogie under end e. */
function bogie(m: MeshBuilder, e: number): void {
  const xc = e * BOGIE_X, ay = WHEEL_R * Math.cos(Math.PI / 20);
  m.bogie(() => {
    for (const d of [-HALF_BASE, HALF_BASE]) m.scope("wheelset", () => wheelset(m, xc + d, ay));
    m.scope("motors", () => {
      for (const d of [-1, 1]) { const q = ngon(8, 0.33, 0, xc + d * 0.62, ay + 0.04); m.sweep("bogie", "z", q, -0.6, q, 0.6); }
      block(m, "bogie", xc - 0.3, xc + 0.3, 0.45, 0.93, -0.88, 0.88);
      for (const d of [-2.0, 2.0]) block(m, "bogie", xc + d - 0.06, xc + d + 0.06, 0.6, 0.88, -0.95, 0.95);
    });
    for (const s of [1, -1])
      m.scope(s > 0 ? "right" : "left", () => {
        m.scope("frame", () => {
          block(m, "bogieLight", xc - 2.07, xc + 2.07, 0.84, 1.0, ...side(s, 0.92, 1.14));
          // the web between the axles with its two round holes
          const web: Ring = [[xc - 0.92, 0.845], [xc - 0.78, 0.6], [xc - 0.52, 0.4], [xc + 0.52, 0.4], [xc + 0.78, 0.6], [xc + 0.92, 0.845]];
          sweepZ(m, "bogieLight", web, side(s, 0.9, 1.1));
          const at: Place = (x, y, d) => [x, y, s * (1.1 + d)];
          m.scope("rims", () => surfaceDecal(m, "bogie", at, [0, 0, s], [-0.42, 0.42].map((d) => ngon(12, 0.155, 0, xc + d, 0.61)), 0.005));
          m.scope("holes", () => surfaceDecal(m, "hole", at, [0, 0, s], [-0.42, 0.42].map((d) => ngon(12, 0.12, 0, xc + d, 0.61)), 0.01));
        });
        for (const d of [-HALF_BASE, HALF_BASE])
          m.scope(d > 0 ? "front axle box" : "rear axle box", () => {
            const x = xc + d;
            // the cradle under both coils
            const foot: Ring = [[x - 0.66, 0.33], [x - 0.56, 0.25], [x + 0.56, 0.25], [x + 0.66, 0.33], [x + 0.66, 0.4], [x - 0.66, 0.4]];
            sweepZ(m, "bogieLight", foot, side(s, 0.93, 1.25));
            const box: Ring = [[x - 0.19, 0.39], [x + 0.19, 0.39], [x + 0.17, 0.76], [x + 0.08, 0.85], [x - 0.08, 0.85], [x - 0.17, 0.76]];
            sweepZ(m, "bogie", box, side(s, 0.9, 1.19));
            sweepZ(m, "bogieLight", ngon(8, 0.145, 0, x, ay), side(s, 1.18, 1.25));
            surfaceDecal(m, "steel", (u, v, q) => [u, v, s * (1.25 + q)], [0, 0, s], [ngon(6, 0.07, 0, x, ay)], 0.006);
            for (const k of [-0.42, 0.42]) coil(m, "spring", x + k, s * 1.09, 0.4, 0.842, 0.125, 3, 5);
            // the damper beside the outer coil
            const o = x + Math.sign(d) * 0.615;
            m.rod("gear", [o, 0.36, s * 1.16], [o, 0.66, s * 1.16], 0.045, 5);
            m.rod("steel", [o, 0.64, s * 1.16], [o, 0.92, s * 1.16], 0.024, 4, false);
          });
        m.scope("body springs", () => {
          for (const d of [-0.28, 0.28]) coil(m, "spring", xc + d, s * 1.0, 0.99, 1.066, 0.15, 1, 6);
          m.rod("gear", [xc - 0.62, 0.93, s * 1.2], [xc + 0.1, 0.93, s * 1.2], 0.045, 6);
          m.rod("steel", [xc + 0.08, 0.93, s * 1.2], [xc + 0.5, 0.93, s * 1.2], 0.024, 5);
          for (const d of [-0.64, 0.5]) block(m, "bogie", xc + d - 0.04, xc + d + 0.04, 0.85, 0.99, ...side(s, 1.12, 1.25));
        });
        if (s === e) m.scope("box", () => {
          const [a, b] = span(e, 4.88, 5.52);
          block(m, "boxGrey", a, b, 0.41, 0.83, ...side(s, 1.1, 1.36));
          block(m, "bogie", a + 0.06, b - 0.06, 0.83, 0.9, ...side(s, 1.05, 1.3));
        });
        m.scope("sand pipe", () => {
          m.rod("hose", [xc + e * 2.35, 0.82, s * 1.1], [xc + e * 2.15, 0.45, s * 0.95], 0.028, 4, false);
          m.rod("hose", [xc + e * 2.15, 0.45, s * 0.95], [xc + e * 1.95, 0.16, s * 0.76], 0.022, 4);
        });
      });
  });
}

/** The bogies, the transformer's tank and the lockers between them, the sand boxes under the cabs. */
export function gear(m: MeshBuilder): void {
  m.scope("bogies", () => { for (const e of [1, -1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => bogie(m, e)); });
  m.scope("underframe", () => {
    m.scope("tank", () => {
      const q: Ring = [[-1.5, 0.3], [1.95, 0.3], [2.2, 0.62], [2.24, SILL - 0.003], [-1.7, SILL - 0.003], [-1.68, 0.62]];
      m.sweep("tank", "z", q, -1.08, q, 1.08);
      block(m, "underframe", -2.75, 2.85, 0.7, SILL - 0.004, -0.98, 0.98);
    });
    m.scope("right lockers", () => {
      // two lockers and the blower's frame between them (427020)
      for (const [a, b] of [[-2.5, -1.3], [1.6, 2.68]] as const) {
        block(m, "locker", a, b, 0.6, 0.982, 0.95, 1.4);
        const at: Place = (x, y, d) => [x, y, 1.4 + d];
        surfaceDecal(m, "groove", at, [0, 0, 1], [rect((a + b) / 2 - 0.006, 0.62, (a + b) / 2 + 0.006, 0.97), rect(b - 0.42, 0.65, b - 0.1, 0.72)], 0.004);
      }
      block(m, "stepGrey", -1.28, 1.58, 0.93, 0.98, 1.1, 1.38);
      block(m, "stepGrey", -0.2, 0.95, 0.62, 0.66, 1.1, 1.38);
      block(m, "louvre", -0.16, 0.91, 0.66, 0.93, 1.05, 1.3);
      for (const x of [-0.2, 0.91]) block(m, "stepGrey", x, x + 0.04, 0.66, 0.93, 1.1, 1.38);
    });
    m.scope("left tanks", () => {
      // the plain belly with the pale plate box (427094)
      block(m, "underframe", 0.45, 1.9, 0.52, 0.982, -1.3, -1.05);
      block(m, "boxGrey", -0.52, 0.3, 0.5, 0.72, -1.32, -1.05);
      block(m, "underframe", -0.52, 0.3, 0.72, 0.982, -1.25, -1.05);
      block(m, "boxGrey", -1.6, -0.62, 0.72, 0.982, -1.3, -1.05);
    });
    for (const e of [1, -1])
      for (const s of [1, -1]) m.scope("sand box", () => block(m, "boxGrey", ...span(e, 7.84, 8.24), 0.38, DEEP + 0.002, ...side(s, 0.98, 1.28)));
  });
}
