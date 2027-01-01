// The body of the OBB 1099 (atObb1099.ts), measured on photographs through cameras fitted together on
// 1099.011, 1099.02 and E 10 (assets/obb-1099; 11.02 m over the couplers and 3.4 m of height set the scale).
//
// Metres over the rail and from the middle. The end is bowed and runs round wide corners into the walls:
// upright to the belt, leaning back 7 cm over the screens; the roof starts right over them and rises in one
// curve. Over the cabs the eave stands 9 cm higher than over the machine room, whose roof comes down the
// walls between two short slopes. Two screens with round corners; the headlights stand 17 cm out of the
// corners in round housings, the third one on the roof's edge.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { boss } from "./cd130Body.ts";
import type { Band } from "./cd163.ts";
import { lerpTable, onEnd, onSide, rect, roundRect, shell, surfaceDecal, surfacePanel, type Place, type ShellSpec } from "./czElectricKit.ts";
import { bentRod } from "./atObb1142Body.ts";
import { letters, wordWidth } from "./letters.ts";
import { faceAt } from "./smallDieselKit.ts";
import { block, side } from "./vehicleParts.ts";

type Table = ReadonlyArray<readonly [number, number]>;

/** Half the width; the skin's foot, the cabs' eave, the crown. */
export const W = 1.2, FOOT = 1.11, EAVE = 3.03, CROWN = 3.4;
/** The machine room's eave: its height, where it starts to rise, where it has reached the cab's. */
export const ROOM = { y: 2.935, x: [3.28, 3.45] } as const;
/** The belt: the lower colour's top, the light line over it, the pinstripe over that. */
export const BELT = [1.975, 2.045, 2.078] as const;
/** The end's centre line [y, x], bottom first. */
const TIP: Table = [[FOOT, 5.17], [2.1, 5.16], [2.88, 5.09], [EAVE, 5.075], [3.1, 5.03], [3.18, 4.92], [3.26, 4.7], [3.33, 4.36], [3.38, 3.85], [CROWN, 3.3]];
const HW: Table = [[FOOT, W], [EAVE, W], [3.1, 1.165], [3.18, 1.06], [3.26, 0.88], [3.33, 0.64], [3.38, 0.36], [CROWN, 0.14]];
/** The end's plan at full width: [z, setback]; it narrows with the roof. */
const PLAN: Table = [[0, 0], [0.3, 0.018], [0.56, 0.072], [0.8, 0.165], [0.96, 0.268], [1.08, 0.382], [1.165, 0.51], [W, 0.64]];
/** Where the walls begin behind the corner. */
export const WALL_END = 5.16 - 0.64;

export interface Obb1099Paint {
  side: readonly Band[];
  number: string;
  /** The machine room's first louvre, its dark slats (1099.011) or the sheet of all three (E 10). */
  firstLouvre: string;
  /** The other louvres' slats, their frames; the low grille's panel and slats. */
  louvre: string;
  louvreFrame: string;
  lowGrille: string;
  /** What the end carries: the OBB's emblem and number, or the Oetscherbaer. */
  front: "obb" | "bear";
  /** The gaps between the slats of the louvres in the wall's own colour. */
  louvreGap: string;
  /** Where the wiper's blade stands, from the middle. */
  wiper: number;
  /** The draught shields beside the doors; the down pipes over the belt. */
  shield: string;
  downPipe: string;
  /** The heating hose's sockets, the headlights' rims. */
  socket: string;
  lampRim: string;
}

const planAt = (y: number): ReadonlyArray<readonly [number, number]> => {
  const k = lerpTable(HW, y) / W;
  return PLAN.map(([z, b]): [number, number] => [z * k, b * k]);
};

/** The skin's spec, for whatever is laid on it. */
export const obb1099Spec = (p: Obb1099Paint): ShellSpec => ({
  heights: [...new Set([...TIP.map(([y]) => y), ...HW.map(([y]) => y)])].sort((a, b) => a - b),
  tip: (y) => lerpTable(TIP, y), hw: (y) => lerpTable(HW, y), endPlan: planAt,
  side: p.side, end: p.side, corner: "end", roof: "roof",
});

export const pair = (e: number, a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);

/** The end's outline in plan at height y, moved `d` along the car and across: [x, z], from wall to wall. */
export function outline(e: number, y: number, d: number): Array<[number, number]> {
  const tip = lerpTable(TIP, y), k = (lerpTable(HW, y) + d) / W;
  const half = PLAN.map(([z, b]): [number, number] => [e * (tip + d - b * k), z * k]);
  return [...[...half].reverse().map(([x, z]): [number, number] => [x, -z]), ...half.slice(1)];
}

/** A lip standing `d` off the end and its corners between two heights. */
function lip(m: MeshBuilder, mat: string, e: number, y0: number, y1: number, d: number): void {
  const o = outline(e, (y0 + y1) / 2, d), i = outline(e, (y0 + y1) / 2, -0.02);
  const v = (r: [number, number], y: number): Vec3 => [r[0], y, r[1]];
  const top: Vec3[] = [], foot: Vec3[] = [];
  for (let k = 1; k < o.length; k++) {
    const [a, b, p, q] = [o[k - 1]!, o[k]!, i[k - 1]!, i[k]!];
    m.facets(mat, [v(a, y0), v(b, y0), v(b, y1), v(a, y0), v(b, y1), v(a, y1)], [a[0] - p[0] + b[0] - q[0], 0, a[1] - p[1] + b[1] - q[1]]);
    top.push(v(a, y1), v(b, y1), v(q, y1), v(a, y1), v(q, y1), v(p, y1));
    foot.push(v(a, y0), v(b, y0), v(q, y0), v(a, y0), v(q, y0), v(p, y0));
  }
  m.facets(mat, top, [0, 1, 0]);
  m.facets(mat, foot, [0, -1, 0]);
}

// --- the shell ------------------------------------------------------------------------------------------

export function obb1099Shell(m: MeshBuilder, p: Obb1099Paint): void {
  const sp = obb1099Spec(p);
  m.scope("skin", () => shell(m, sp));
  m.scope("foot", () => {
    const q: Ring = [...outline(1, FOOT, 0), ...outline(-1, FOOT, 0).map(([x, z]): [number, number] => [x, -z])].map(([x, z]): [number, number] => [x, -z]);
    m.cap("underframe", q, FOOT, false);
  });
  m.scope("eave", () => {
    // the painted lip under the cabs' roof, and the machine room's roof coming lower down the walls
    for (const e of [-1, 1]) lip(m, "paint", e, EAVE - 0.045, EAVE - 0.002, 0.014);
    const [a, b] = ROOM.x, y = ROOM.y;
    for (const s of [-1, 1]) {
      const at = onSide(sp, s), n: Vec3 = [0, 0, s];
      m.scope(s > 0 ? "right roof flank" : "left roof flank", () => {
        surfacePanel(m, "roof", at, n, [[-a, y], [a, y], [b, EAVE], [-b, EAVE]], -0.01, 0.034);
        surfacePanel(m, "paint", at, n, rect(-a, y - 0.042, a, y), -0.01, 0.022);
        for (const e of [-1, 1]) {
          // the line along the cab's eave to the corner, and down the slope
          surfacePanel(m, "paint", at, n, e > 0 ? rect(b + 0.02, EAVE - 0.045, WALL_END + 0.04, EAVE - 0.002) : rect(-WALL_END - 0.04, EAVE - 0.045, -b - 0.02, EAVE - 0.002), -0.01, 0.013);
          const q: Ring = [[a, y - 0.042], [b + 0.02, EAVE - 0.045], [b, EAVE - 0.001], [a, y - 0.001]];
          surfacePanel(m, "paint", at, n, e > 0 ? q : q.map(([u, v]): [number, number] => [-u, v]).reverse(), -0.01, 0.022);
        }
      });
    }
  });
}

// --- letters ----------------------------------------------------------------------------------------------

/** A word `h` high and `w` wide about (u, v), `v` its foot. */
function word(m: MeshBuilder, mat: string, at: Place, n: Vec3, text: string, u: number, v: number, h: number, w: number, flip: boolean, weight = 0.15): void {
  const base = { weight, gap: 0.13 };
  const w0 = wordWidth(text, h, { ...base, width: 0.5 }), w1 = wordWidth(text, h, { ...base, width: 1 });
  m.facets(mat, letters(text, flip ? u + w / 2 : u - w / 2, v, h, flip, { ...base, width: 0.5 + (0.5 * (w - w0)) / (w1 - w0) }).map(([a, b]) => at(a, b, 0.008)), n);
}

// --- the ends ------------------------------------------------------------------------------------------------

/** The screens: off the middle at the pillar and outside, their sill and head; the lamps (the lens's radius, its face). */
export const SCREEN = { z: [0.045, 0.825], y: [2.115, 2.875] } as const;
export const HEAD = { z: 0.56, y: 1.695, r: 0.119, x: 5.262 } as const;
export const TOP = { y: 3.125, r: 0.084, x: 5.13 } as const;

/** A round lamp: its housing from the skin out, a rim, the lens with its reflector and bulb. */
function lamp(m: MeshBuilder, e: number, z: number, y: number, r: number, x: number, back: number, housing: string, rim: string): void {
  const n = 16, k = Math.PI / n;
  m.scope("housing", () => boss(m, housing, "x", ngon(n, r * 1.2, k, z, y), e * back, e * (x - 0.05)));
  m.scope("rim", () => {
    boss(m, rim, "x", ngon(n, r * 1.16, k, z, y), e * (x - 0.05), e * (x - 0.015));
    boss(m, "chrome", "x", ngon(n, r * 1.06, k, z, y), e * (x - 0.02), e * x);
  });
  const at = faceAt(e, x), nn: Vec3 = [e, 0, 0];
  surfaceDecal(m, "reflector", at, nn, [ngon(n, r * 0.96, k, z, y)], 0.004);
  surfaceDecal(m, "lampHead", at, nn, [ngon(12, r * 0.66, Math.PI / 12, z, y)], 0.008);
  surfaceDecal(m, "bulb", at, nn, [ngon(6, r * 0.2, 0, z, y)], 0.012);
}

/** Half of the OBB's "Pflatsch" about its middle, in metres, cut into convex pieces; the other half is this one turned about. */
const STROKE: ReadonlyArray<Ring> = [
  [[0.22, 0.171], [-0.05, 0.171], [-0.02, 0.048], [0.095, 0.048]],
  [[-0.05, 0.171], [-0.118, 0.127], [-0.147, 0.056], [-0.02, 0.048]],
  [[-0.147, 0.056], [-0.154, -0.024], [-0.074, -0.024], [-0.052, 0.03], [-0.02, 0.048]],
];

export function obb1099End(m: MeshBuilder, e: 1 | -1, p: Obb1099Paint): void {
  const sp = obb1099Spec(p), at = onEnd(sp, e), n: Vec3 = [e, 0, 0];
  const cols = PLAN.flatMap(([z]) => [z, -z]);
  // u runs to the right of whoever stands before this end
  const Z = (u: number): number => -e * u, flip = e > 0;
  const face = (q: Ring): Ring => (e < 0 ? q : q.map(([u, v]): [number, number] => [-u, v]).reverse());
  m.scope("windscreen", () => {
    const [a, b] = SCREEN.z, [y0, y1] = SCREEN.y;
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right pane" : "left pane", () => {
        const [u, v] = side(s, a, b);
        m.scope("frame", () => surfacePanel(m, "gasket", at, n, roundRect(u, v, y0, y1, 0.12, 4), -0.01, 0.018, cols, [2.88]));
        m.scope("rim", () => surfaceDecal(m, "paneRim", at, n, panes(roundRect(u + 0.021, v - 0.021, y0 + 0.021, y1 - 0.021, 0.103, 4), cols), 0.021));
        m.scope("glass", () => surfacePanel(m, "glass", at, n, roundRect(u + 0.035, v - 0.035, y0 + 0.035, y1 - 0.035, 0.089, 4), 0.01, 0.025, cols, [2.88]));
      });
  });
  m.scope("wiper", () => {
    // one, hung over the pane on the left of whoever looks at it
    const P = (u: number, y: number, d: number): Vec3 => at(Z(u), y, d);
    boss(m, "steel", "x", ngon(6, 0.03, 0, Z(-0.44), 2.93), P(-0.44, 2.93, -0.01)[0], P(-0.44, 2.93, 0.06)[0]);
    for (const d of [-0.014, 0.014]) m.rod("steel", P(-0.44 + d, 2.925, 0.055), P(p.wiper + d, 2.47, 0.06), 0.008, 4);
    m.rod("gasket", P(p.wiper, 2.68, 0.045), P(p.wiper - 0.01, 2.26, 0.045), 0.011, 4);
  });
  m.scope("lamps", () => {
    for (const s of [-1, 1]) m.scope(s > 0 ? "right headlight" : "left headlight", () => lamp(m, e, s * HEAD.z, HEAD.y, HEAD.r, HEAD.x, 4.98, "paint", p.lampRim));
    m.scope("top headlight", () => lamp(m, e, 0, TOP.y, TOP.r, TOP.x, 4.75, "roof", p.lampRim));
  });
  if (p.front === "obb") {
    m.scope("number", () => word(m, "white", at, n, p.number, 0, 1.83, 0.122, 0.72, flip));
    m.scope("emblem", () => {
      for (const r of [1, -1]) surfaceDecal(m, "emblem", at, n, STROKE.flatMap((q) => panes(face(q.map(([u, v]): [number, number] => [r * u, 1.585 + r * v])), cols)), 0.008);
    });
  } else {
    m.scope("bear", () => {
      const y = 1.79;
      surfaceDecal(m, "upper", at, n, panes(roundRect(-0.108, 0.108, y - 0.118, y + 0.085, 0.095, 4), cols), 0.006);
      surfaceDecal(m, "upper", at, n, [-1, 1].map((s) => ngon(8, 0.043, 0, s * 0.068, y + 0.083)), 0.009);
      surfaceDecal(m, "paint", at, n, [ngon(8, 0.032, 0, 0, y + 0.008), ngon(5, 0.011, 0, -0.045, y + 0.045), ngon(5, 0.011, 0, 0.045, y + 0.045), rect(-0.045, y - 0.062, 0.045, y - 0.052)], 0.012);
    });
    m.scope("lettering", () => {
      word(m, "white", at, n, "OTSCHER", 0, 1.568, 0.07, 0.49, flip, 0.22);
      word(m, "white", at, n, "BAR", 0, 1.478, 0.07, 0.225, flip, 0.22);
      // the two umlauts
      const dots: Ring[] = [];
      for (const [u, v] of [[-0.205, 1.643], [0, 1.553]] as const) for (const d of [-0.018, 0.018]) dots.push(rect(Z(u) + d - 0.009, v, Z(u) + d + 0.009, v + 0.012));
      surfaceDecal(m, "white", at, n, dots, 0.008);
    });
    m.scope("number", () => word(m, "white", at, n, p.number, 0, 1.335, 0.105, 0.24, flip, 0.13));
  }
  m.scope("heating hose", () => {
    // from two sockets under the headlights to the coupling hanging at the foot
    for (const s of [-1, 1]) {
      const q = ([[0.345, 1.585, 0.01], [0.345, 1.575, 0.07], [0.325, 1.46, 0.095], [0.2, 1.28, 0.09], [0.06, 1.185, 0.08]] as const).map(([z, y, d]): Vec3 => at(s * z, y, d));
      bentRod(m, "hose", q, 0.022, 5);
      boss(m, p.socket, "x", ngon(6, 0.05, 0, s * 0.345, 1.585), at(s * 0.345, 1.585, -0.01)[0], at(s * 0.345, 1.585, 0.03)[0]);
    }
    m.rod(p.socket, at(-0.075, 1.18, 0.08), at(0.075, 1.18, 0.08), 0.034, 6);
  });
  m.scope("brake hose", () => {
    // a pipe up the face, bent over, and the hose from it back round the corner
    const P = (u: number, y: number, d: number): Vec3 => at(Z(u), y, d);
    bentRod(m, "pipe", [P(-0.44, 1.04, 0.05), P(-0.44, 1.38, 0.05), P(-0.42, 1.45, 0.07), P(-0.36, 1.45, 0.1)], 0.034, 6);
    bentRod(m, "hose", [P(-0.36, 1.46, 0.1), P(-0.33, 1.4, 0.13), P(-0.34, 1.24, 0.15), P(-0.45, 1.1, 0.15), P(-0.7, 1.05, 0.13), P(-0.92, 1.07, 0.11)], 0.034, 6);
    m.rod("pipe", P(-0.92, 1.0, 0.11), P(-0.92, 1.17, 0.11), 0.03, 6);
  });
}

/** An outline cut at the end's bends, so that each piece lies on one facet of it. */
function panes(q: Ring, cols: readonly number[]): Ring[] {
  const us = q.map(([u]) => u), lo = Math.min(...us), hi = Math.max(...us);
  const cuts = [lo, ...[...new Set(cols)].filter((u) => u > lo + 1e-4 && u < hi - 1e-4).sort((a, b) => a - b), hi];
  const out: Ring[] = [];
  for (let i = 1; i < cuts.length; i++) {
    const r = clipU(clipU(q, cuts[i - 1]!, 1), cuts[i]!, -1);
    if (r.length > 2) out.push(r);
  }
  return out;
}
function clipU(q: Ring, lim: number, keep: number): Ring {
  const out: Ring = [];
  for (let i = 0; i < q.length; i++) {
    const a = q[i]!, b = q[(i + 1) % q.length]!, ina = keep * (a[0] - lim) >= 0, inb = keep * (b[0] - lim) >= 0;
    if (ina) out.push(a);
    if (ina !== inb) out.push([lim, a[1] + ((lim - a[0]) / (b[0] - a[0])) * (b[1] - a[1])]);
  }
  return out;
}

// --- the sides --------------------------------------------------------------------------------------------------

/** The cab doors and their windows (either way from the middle). */
export const DOOR = { x: [3.92, 4.5], y: [1.2, 2.92], win: [3.98, 4.435], winY: [2.115, 2.81] } as const;
/** From cab 1 on the right side; the left side is the right one turned about: the three louvres, the window, the low grille and hatch. */
export const LOUVRES = [[-2.845, -1.7], [-1.33, 0.1], [0.47, 1.25]] as const;
export const WINDOW = { x: [1.66, 2.81], y: [2.18, 2.735] } as const;
const LOUVRE_Y = [2.2, 2.74] as const, LOW_GRILLE = [-2.53, -1.68, 1.2, 1.715] as const, LOW_HATCH = [1.65, 2.43, 1.235, 1.73] as const;
const PIPE = 2.965;

export function obb1099Side(m: MeshBuilder, s: 1 | -1, p: Obb1099Paint): void {
  const sp = obb1099Spec(p), at = onSide(sp, s), n: Vec3 = [0, 0, s];
  // u runs to the right of whoever stands beside this side
  const X = (u: number): number => s * u, flip = s < 0;
  const box = (a: number, b: number): [number, number] => (s > 0 ? [a, b] : [-b, -a]);
  m.scope("machine room", () => {
    for (const [i, [a, b]] of LOUVRES.entries())
      m.scope(`louvre ${i + 1}`, () => {
        const [u, v] = box(a, b), [y0, y1] = LOUVRE_Y, mat = i === 0 ? p.firstLouvre : p.louvre;
        surfacePanel(m, p.louvreFrame, at, n, roundRect(u - 0.035, v + 0.035, y0 - 0.035, y1 + 0.035, 0.12), -0.005, 0.012);
        surfaceDecal(m, mat === "darkSlat" ? "louvre" : p.louvreGap, at, n, [roundRect(u, v, y0, y1, 0.09)], 0.016);
        const k = Math.round((b - a) / 0.062), slats: Ring[] = [];
        for (let j = 0; j < k; j++) { const c = u + ((j + 0.5) * (v - u)) / k, t = j === 0 || j === k - 1 ? 0.07 : 0.012; slats.push(rect(c - 0.022, y0 + t, c + 0.022, y1 - t)); }
        surfaceDecal(m, mat, at, n, slats, 0.021);
      });
    m.scope("window", () => {
      const [u, v] = box(...WINDOW.x), [y0, y1] = WINDOW.y;
      surfacePanel(m, "gasket", at, n, roundRect(u, v, y0, y1, 0.08), -0.005, 0.014);
      m.scope("glass", () => surfacePanel(m, "glass", at, n, roundRect(u + 0.025, v - 0.025, y0 + 0.025, y1 - 0.025, 0.06), 0.008, 0.02));
    });
    m.scope("low grille", () => {
      const [a, b, y0, y1] = LOW_GRILLE, [u, v] = box(a, b);
      surfacePanel(m, "paintSeam", at, n, roundRect(u - 0.012, v + 0.012, y0 - 0.012, y1 + 0.012, 0.13), -0.005, 0.006);
      surfacePanel(m, p.lowGrille, at, n, roundRect(u, v, y0, y1, 0.12), 0, 0.016);
      const gaps: Ring[] = [];
      for (let j = 0; j < 8; j++) gaps.push(rect(u + 0.1, y0 + 0.07 + j * 0.045, v - 0.1, y0 + 0.088 + j * 0.045));
      surfaceDecal(m, "louvre", at, n, gaps, 0.02);
    });
    m.scope("low hatch", () => {
      const [a, b, y0, y1] = LOW_HATCH, [u, v] = box(a, b);
      surfacePanel(m, "paintSeam", at, n, roundRect(u, v, y0, y1, 0.11), -0.005, 0.006);
      surfacePanel(m, "paint", at, n, roundRect(u + 0.014, v - 0.014, y0 + 0.014, y1 - 0.014, 0.1), 0, 0.014);
    });
    m.scope("seams", () => {
      for (const u of [-1.43, 0.33]) {
        surfaceDecal(m, "paintSeam", at, n, [rect(X(u) - 0.005, 1.19, X(u) + 0.005, BELT[0])], 0.003);
        surfaceDecal(m, "upperSeam", at, n, [rect(X(u) - 0.005, BELT[2], X(u) + 0.005, ROOM.y - 0.042)], 0.003);
      }
    });
  });
  m.scope("down pipes", () => {
    for (const u of [-PIPE, PIPE]) {
      const z = s * (W + 0.016);
      m.rod(p.downPipe, [u, 2.86, z], [u, BELT[0], z], 0.018, 5);
      m.rod("paint", [u, BELT[0], z], [u, 1.03, z], 0.018, 5);
      m.loft(p.downPipe, [[u + 0.02, z + 0.02], [u + 0.02, z - 0.02], [u - 0.02, z - 0.02], [u - 0.02, z + 0.02]], 2.8, [[u + 0.05, z + 0.03], [u + 0.05, z - 0.02], [u - 0.05, z - 0.02], [u - 0.05, z + 0.03]], 2.89);
    }
  });
  for (const e of [-1, 1])
    m.scope(e > 0 ? "front cab" : "rear cab", () => {
      const ex = (a: number, b: number): [number, number] => pair(e, a, b);
      m.scope("door", () => {
        const [a, b] = ex(...DOOR.x), [y0, y1] = DOOR.y, [c, d] = ex(...DOOR.win), t = 0.006;
        const edge = (q: number, r: number): Ring[] => [rect(a - t, q, a + t, r), rect(b - t, q, b + t, r)];
        surfaceDecal(m, "paintSeam", at, n, edge(y0, BELT[0]), 0.004);
        surfaceDecal(m, "upperSeam", at, n, [...edge(BELT[2], y1), rect(a + t, y1 - t, b - t, y1 + t)], 0.004);
        block(m, "gasket", a + 0.01, b - 0.01, y0 - 0.02, y0, ...side(s, W - 0.01, W + 0.02));
        surfacePanel(m, "upperSeam", at, n, roundRect(c - 0.02, d + 0.02, DOOR.winY[0] - 0.02, DOOR.winY[1] + 0.02, 0.13), -0.005, 0.01);
        m.scope("glass", () => surfacePanel(m, "glass", at, n, roundRect(c, d, DOOR.winY[0], DOOR.winY[1], 0.11), 0, 0.016));
        block(m, "chrome", c + 0.01, d - 0.01, DOOR.winY[0] + 0.005, DOOR.winY[0] + 0.045, ...side(s, W, W + 0.024));
        // the handle at the edge nearer the end
        block(m, "steel", ...ex(DOOR.x[1] - 0.06, DOOR.x[1] - 0.035), 1.72, 1.98, ...side(s, W - 0.01, W + 0.03));
        m.rod("steel", [e * (DOOR.x[1] - 0.047), 1.93, s * (W + 0.03)], [e * (DOOR.x[1] - 0.19), 1.94, s * (W + 0.03)], 0.012, 4);
      });
      m.scope("handrails", () => {
        // from a foot beside the door in over its edge, down, and out again
        for (const [far, near] of [[4.625, 4.545], [3.795, 3.875]] as const) {
          const q = ([[far, 2.26, 0], [far, 2.26, 0.032], [near, 2.25, 0.036], [near, 1.27, 0.036], [far, 1.255, 0.032], [far, 1.255, 0]] as const).map(([x, y, d]): Vec3 => [e * x, y, s * (W - 0.005 + d)]);
          bentRod(m, "rail", q, 0.016, 5);
        }
      });
      m.scope("draught shields", () => {
        for (const x of [4.672, 3.755]) {
          block(m, "upper", e * x - 0.006, e * x + 0.006, 2.33, 2.82, ...side(s, W - 0.01, W + 0.03));
          block(m, p.shield, e * x - 0.01, e * x + 0.01, 2.33, 2.82, ...side(s, W + 0.028, W + 0.046));
          for (const y of [2.34, 2.79]) block(m, "steel", e * x - 0.014, e * x + 0.014, y, y + 0.02, ...side(s, W - 0.01, W + 0.05));
        }
      });
      if (p.front === "obb") m.scope("cab number", () => word(m, "white", at, n, e > 0 ? "2" : "1", e * 4.2, 1.62, 0.13, 0.07, flip));
    });
  if (p.front === "obb") {
    m.scope("number", () => word(m, "white", at, n, p.number, X(-0.53), 1.765, 0.125, 0.84, flip));
    m.scope("arms", () => arms(m, at, n, X(1.0), flip));
  }
  m.scope("lettering", () => {
    // the table of weights behind cab 1's door, and the socket box over it
    const lines: Ring[] = [], x = X(-3.45);
    for (let k = 0; k < 4; k++) { const y = 1.43 - k * 0.058; lines.push(rect(x - 0.22, y, x - 0.02, y + 0.024), rect(x + 0.04, y, x + (k === 1 ? 0.24 : 0.16), y + 0.024)); }
    surfaceDecal(m, "white", at, n, flip ? lines.map((q) => q.map(([u, v]): [number, number] => [2 * x - u, v]).reverse()) : lines, 0.005);
    block(m, "paint", ...pair(s, -3.66, -3.49), 1.66, 1.8, ...side(s, W - 0.01, W + 0.06));
    m.rod("steel", [X(-3.62), 1.64, s * (W + 0.022)], [X(-3.53), 1.64, s * (W + 0.022)], 0.022, 5);
  });
}

/** Puchenstuben's arms: a white shield with a green tree under a black head with its name, hammers between two shells. */
function arms(m: MeshBuilder, at: Place, n: Vec3, x: number, flip: boolean): void {
  const k = flip ? -1 : 1, U = (q: Ring): Ring => (k > 0 ? q : [...q].reverse()).map(([u, v]): [number, number] => [x + k * u, v]);
  const shield = (g: number): Ring => [[-0.235 - g, 1.9 + g], [-0.235 - g, 1.56], [-0.17 - g, 1.44], [0, 1.31 - g * 1.4], [0.17 + g, 1.44], [0.235 + g, 1.56], [0.235 + g, 1.9 + g]];
  surfaceDecal(m, "gasket", at, n, [U(shield(0.012))], 0.004);
  surfaceDecal(m, "white", at, n, [U(shield(0))], 0.007);
  surfaceDecal(m, "gasket", at, n, [U([[-0.235, 1.685], [0.235, 1.685], [0.235, 1.9], [-0.235, 1.9]])], 0.01);
  word(m, "white", (u, v, d) => at(u, v, d + 0.005), n, "PUCHENSTUBEN", x, 1.84, 0.036, 0.42, flip, 0.17);
  const head: Ring[] = [-1, 1].map((s) => ngon(8, 0.045, 0, s * 0.15, 1.755));
  for (const s of [-1, 1]) { head.push([[s * -0.05, 1.7], [s * -0.03, 1.695], [s * 0.05, 1.79], [s * 0.03, 1.8]]); head.push(rect(s * 0.04 - 0.03, 1.785, s * 0.04 + 0.03, 1.808)); }
  surfaceDecal(m, "white", at, n, head.map(U), 0.013);
  // the crown in lobes, the trunk, the roots
  const tree: Ring[] = [[0, 1.6, 0.06], [-0.09, 1.56, 0.06], [0.09, 1.56, 0.06], [-0.105, 1.49, 0.05], [0.105, 1.49, 0.05], [0, 1.52, 0.06]].map(([u, v, r]) => ngon(7, r!, 0, u!, v!));
  for (const [i, q] of tree.entries()) surfaceDecal(m, "green", at, n, [U(q)], 0.01 + i * 0.0025);
  surfaceDecal(m, "green", at, n, [U(rect(-0.014, 1.385, 0.014, 1.47)), U([[-0.05, 1.375], [0.05, 1.375], [0.014, 1.398], [-0.014, 1.398]])], 0.0285);
}
