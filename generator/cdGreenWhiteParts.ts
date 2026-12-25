// What the CD green and white coaches (cdGreenWhiteCoach.ts) add to the Y-family body of
// cdYCoachBody.ts, measured on photographs (assets/cd-green-white/SOURCES.md): the painted signs
// and lettering, the luggage space's pictograms, and the Bdmtee's trailing-arm bogie, double door
// handles, corner recess, foot tabs and centre steps.

import type { MeshBuilder } from "./meshBuilder.ts";
import { ngon, type Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import type { Box, Coach, Pt, Volume } from "./csdCoachParts.ts";
import { boxPoly, decal, skin } from "./cdYCoachBody.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { coil, damper } from "./zsrCoachParts.ts";

/** Half the coach's width at the lettering, metres. */
const HALF = 1.5;

/**
 * Lettering on side s of v centred at source x, its foot at y, read from outside: `h` high, a stroke
 * `weight` of the height thick, squeezed to `width` metres when that is given.
 */
export function label(c: Coach, v: Volume, s: number, mat: string, text: string, x: number, y: number, h: number, proud = 0.006, width?: number, weight = 0.15): void {
  const natural = strokeWidth(text, h * 0.56, h * 0.2);
  const k = width === undefined ? 1 : width / natural;
  const u0 = c.X(x) - (s * natural * k) / 2;
  c.m.facets(mat, strokeText(text, u0, y, h, h * 0.56 * k, h * 0.2 * k, s < 0, h * weight).map(([u, w]): Vec3 => skin(c, v, s, u - c.X(0), w, proud)), [0, 0, s]);
}

/** The outline of `b` as four painted bars `t` wide. */
function outline(c: Coach, v: Volume, s: number, mat: string, b: Box, t: number, proud: number): void {
  for (const q of [{ ...b, x1: b.x0 + t }, { ...b, x0: b.x1 - t }, { ...b, x0: b.x0 + t, x1: b.x1 - t, y0: b.y1 - t }, { ...b, x0: b.x0 + t, x1: b.x1 - t, y1: b.y0 + t }]) decal(c, v, mat, s, boxPoly(q), proud);
}

/** The numerals of one side's class signs, 0.25 m high; classSign draws the rest of each. */
export function classNumerals(c: Coach, v: Volume, s: number, signs: ReadonlyArray<readonly [number, string, string?]>, mat: string): void {
  c.m.scope("class marks", () => {
    for (const g of signs) c.numeral(v, s, g[1], g[0], 2.74, 0.25, 0.0045, mat);
  });
}

/**
 * The class sign: the numeral over the no-smoking sign, on the compartment coaches (`seats`) also
 * the reserved places' sign and the seat numbers, in one lined frame; `apart` draws each in a
 * frame of its own (the Bee 243). The frame is 0.27 m wide, its head at 3.05 m.
 */
export function classSign(c: Coach, v: Volume, s: number, x: number, numeral: string, seats: string | undefined, apart: boolean, mat: string): void {
  const m = c.m;
  const top = 3.05;
  const cells = seats ? [0.37, 0.13, 0.13, 0.12] : [0.37, 0.15];
  m.scope("class mark weight", () => {
    for (const d of [-0.012, 0.012]) c.numeral(v, s, numeral, x + d, top - 0.31, 0.25, d < 0 ? 0.0052 : 0.0059, mat);
  });
  m.scope("class sign", () => {
    const [x0, x1] = [x - 0.135, x + 0.135];
    const foot = top - cells.reduce((a, q) => a + q, 0);
    if (!apart) outline(c, v, s, mat, { x0, x1, y0: foot, y1: top }, 0.011, 0.0035);
    let y = top;
    cells.forEach((h, k) => {
      const b = { x0, x1, y0: y - h, y1: y };
      if (apart) outline(c, v, s, mat, { ...b, y0: b.y0 + 0.012, y1: b.y1 - 0.012 }, 0.011, 0.0035);
      else if (k) decal(c, v, mat, s, boxPoly({ x0: x0 + 0.011, x1: x1 - 0.011, y0: y - 0.005, y1: y + 0.005 }), 0.0035);
      const mid = y - h / 2;
      // the cigarette struck through; the seat and its reserved places; the seat numbers
      if (k === 1) {
        decal(c, v, mat, s, boxPoly({ x0: x - 0.055, x1: x + 0.055, y0: mid - 0.018, y1: mid - 0.004 }), 0.0035);
        decal(c, v, mat, s, [[x - s * 0.03 - 0.008, mid - 0.04], [x - s * 0.03 + 0.008, mid - 0.04], [x + s * 0.03 + 0.008, mid + 0.04], [x + s * 0.03 - 0.008, mid + 0.04]], 0.0045);
      }
      if (k === 2) {
        decal(c, v, mat, s, boxPoly({ x0: x - 0.03, x1: x + 0.03, y0: mid - 0.03, y1: mid - 0.015 }), 0.0035);
        decal(c, v, mat, s, boxPoly({ x0: x + (s > 0 ? 0.016 : -0.03), x1: x + (s > 0 ? 0.03 : -0.016), y0: mid - 0.015, y1: mid + 0.035 }), 0.0035);
      }
      if (k === 3) label(c, v, s, mat, seats!, x, y - h + 0.028, 0.065, 0.0035, 0.21);
      y -= h;
    });
  });
}

/** A painted bar from a to b, `w` wide, in source metres on the vertical side. */
function bar(c: Coach, s: number, mat: string, a: Pt, b: Pt, w: number, proud: number): void {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const k = w / 2 / Math.hypot(dx, dy);
  const [nx, ny] = [-dy * k, dx * k];
  const P = (x: number, y: number): Vec3 => [c.X(x), y, s * (HALF + proud)];
  const q = [P(a[0] + nx, a[1] + ny), P(b[0] + nx, b[1] + ny), P(b[0] - nx, b[1] - ny), P(a[0] - nx, a[1] - ny)];
  c.m.facets(mat, [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [0, 0, s]);
}

/** The luggage space's two framed signs, 0.84 m square, centred at source x (the reader's bicycle left, suitcase right), their feet at y0. */
export function luggageSigns(c: Coach, v: Volume, s: number, x: number, y0: number, mat: string): void {
  const a = 0.84;
  c.m.scope("bicycle sign", () => {
    const cx = x - s * 0.49;
    outline(c, v, s, mat, { x0: cx - a / 2, x1: cx + a / 2, y0, y1: y0 + a }, 0.026, 0.004);
    const P = (u: number, w: number): Pt => [cx + s * u, y0 + w];
    const wheel = (u: number) => {
      const n = 12;
      const at = (i: number): Pt => P(u + 0.138 * Math.cos((2 * Math.PI * i) / n), 0.235 + 0.138 * Math.sin((2 * Math.PI * i) / n));
      for (let i = 0; i < n; i++) bar(c, s, mat, at(i), at(i + 1), 0.026, 0.004);
    };
    wheel(-0.2);
    wheel(0.2);
    // the frame, the fork with its handlebar, the saddle
    const frame: Array<[Pt, Pt]> = [
      [P(-0.2, 0.235), P(-0.09, 0.4)], [P(-0.2, 0.235), P(-0.03, 0.235)], [P(-0.03, 0.235), P(0.13, 0.4)], [P(-0.09, 0.4), P(0.13, 0.4)],
      [P(-0.03, 0.235), P(-0.12, 0.47)], [P(-0.17, 0.475), P(-0.07, 0.475)], [P(0.2, 0.235), P(0.11, 0.5)], [P(0.03, 0.5), P(0.12, 0.5)],
    ];
    for (const [p, q] of frame) bar(c, s, mat, p, q, 0.026, 0.004);
  });
  c.m.scope("luggage sign", () => {
    const cx = x + s * 0.49;
    outline(c, v, s, mat, { x0: cx - a / 2, x1: cx + a / 2, y0, y1: y0 + a }, 0.026, 0.004);
    const [l, r] = [cx - 0.29, cx + 0.29];
    decal(c, v, mat, s, [[l + 0.03, y0 + 0.1], [r - 0.03, y0 + 0.1], [r, y0 + 0.13], [r, y0 + 0.46], [r - 0.03, y0 + 0.49], [l + 0.03, y0 + 0.49], [l, y0 + 0.46], [l, y0 + 0.13]], 0.004);
    bar(c, s, mat, [cx - 0.09, y0 + 0.485], [cx - 0.09, y0 + 0.56], 0.026, 0.004);
    bar(c, s, mat, [cx + 0.09, y0 + 0.485], [cx + 0.09, y0 + 0.56], 0.026, 0.004);
    bar(c, s, mat, [cx - 0.103, y0 + 0.555], [cx + 0.103, y0 + 0.555], 0.026, 0.004);
  });
}

/** The small inscriptions along the side's foot: framed boxes with writing and lines of it, by distance from the reader's left end, none before `from` (the blue's number stands there). */
export function footInscriptions(c: Coach, v: Volume, s: number, L: number, mat: string, ground: string, from: number): void {
  const X = (d: number) => (s > 0 ? d : L - d);
  c.m.scope("foot inscriptions", () => {
    for (const [d, w] of [[8.0, 0.3], [9.1, 0.7], [10.9, 0.5], [13.6, 0.4], [14.6, 0.55]] as const) {
      if (d < from) continue;
      const x = X(d);
      decal(c, v, mat, s, boxPoly({ x0: x - w / 2, x1: x + w / 2, y0: 0.985, y1: 1.012 }), 0.004);
    }
    // the curve radius and the ramp angle, boxed, toward the right end
    for (const d of [L - 4.6, L - 3.9]) {
      const b = { x0: X(d) - 0.24, x1: X(d) + 0.24, y0: 0.955, y1: 1.065 };
      decal(c, v, mat, s, boxPoly(b), 0.0035);
      decal(c, v, ground, s, boxPoly({ x0: b.x0 + 0.01, x1: b.x1 - 0.01, y0: b.y0 + 0.01, y1: b.y1 - 0.01 }), 0.0045);
      decal(c, v, mat, s, boxPoly({ x0: b.x0 + 0.05, x1: b.x1 - 0.05, y0: 0.992, y1: 1.028 }), 0.0055);
    }
  });
}

/** A louvred air inlet in the side: `slats` across a dark field. */
export function louvre(c: Coach, v: Volume, s: number, b: Box, slats: number, mat: string): void {
  c.m.scope("side louvre", () => {
    decal(c, v, "louvre", s, boxPoly(b), 0.004);
    for (let k = 0; k < slats; k++) {
      const p = (b.y1 - b.y0) / slats;
      c.sidePanel(v, mat, s, { x0: b.x0 + 0.02, x1: b.x1 - 0.02, y0: b.y0 + (k + 0.2) * p, y1: b.y0 + (k + 0.7) * p }, 0.014, 0.012);
    }
  });
}

/** The Bdmtee's double door: beside the joint of the leaves, each leaf's white plate with its sunk handle. */
export function plateHandle(c: Coach, v: Volume, s: number, leaf: Box, door: Box): void {
  const mid = (door.x0 + door.x1) / 2;
  const toHigh = (leaf.x0 + leaf.x1) / 2 < mid;
  const e = toHigh ? leaf.x1 - 0.05 : leaf.x0 + 0.05;
  const far = toHigh ? e - 0.26 : e + 0.26;
  c.sidePanel(v, "classMark", s, { x0: Math.min(e, far), x1: Math.max(e, far), y0: 1.5, y1: 1.74 }, 0.016, 0.005);
  for (const [a, b, y0, y1] of [[0.05, 0.08, 1.53, 1.71], [0.08, 0.13, 1.685, 1.71]] as const) {
    const [p, q] = toHigh ? [e - b, e - a] : [e + a, e + b];
    c.sidePanel(v, "seam", s, { x0: p, x1: q, y0, y1 }, 0.019, 0.002);
  }
  // the rubber edge along the joint
  c.sidePanel(v, "seam", s, toHigh ? { x0: leaf.x1 - 0.035, x1: leaf.x1 - 0.004, y0: leaf.y0 + 0.02, y1: leaf.y1 - 0.02 } : { x0: leaf.x0 + 0.004, x1: leaf.x0 + 0.035, y0: leaf.y0 + 0.02, y1: leaf.y1 - 0.02 }, 0.0135, 0.003);
}

/** The Bdmtee's corner recess at source x, beside each end: a slot in the side's paint 1.08 to 2.6 m over the rail, shaded on the edge toward the end, with the white grab rail in it. */
export function cornerRecess(c: Coach, v: Volume, s: number, x: number, end: number): void {
  c.m.scope("corner recess", () => {
    const shade = x + end * 0.0525;
    decal(c, v, "seam", s, boxPoly({ x0: shade - 0.0325, x1: shade + 0.0325, y0: 1.08, y1: 2.6 }), 0.004);
    const far = x - end * 0.079;
    decal(c, v, "seam", s, boxPoly({ x0: far - 0.006, x1: far + 0.006, y0: 1.08, y1: 2.6 }), 0.004);
    const [a, b] = [Math.min(shade - end * 0.0325, far + end * 0.006), Math.max(shade - end * 0.0325, far + end * 0.006)];
    for (const [y0, y1] of [[1.08, 1.092], [2.57, 2.6]] as const) decal(c, v, "seam", s, boxPoly({ x0: a, x1: b, y0, y1 }), 0.004);
    const z = s * 1.5;
    const pts: Vec3[] = [[c.X(x), 1.2, z], [c.X(x), 1.26, z + s * 0.03], [c.X(x), 2.46, z + s * 0.03], [c.X(x), 2.52, z]];
    for (let k = 0; k < 3; k++) c.m.rod("rail", pts[k]!, pts[k + 1]!, 0.02, 6);
  });
}

/** What hangs below the Bdmtee's side: the two white tabs beside each bogie, and the steps under its double doors. */
export function centreEntrances(c: Coach, s: number, L: number, doors: Array<[number, number]>, skirt: string): void {
  const m = c.m;
  m.scope("foot tabs", () => {
    for (const [a, b, y] of [[3.95, 4.25, 0.66], [5.75, 5.95, 0.76]] as const)
      for (const [x0, x1] of [[a, b], [L - b, L - a]] as const) block(m, skirt, c.X(x0), c.X(x1), y, 0.915, ...side(s, 1.41, 1.45));
  });
  m.scope("centre steps", () => {
    for (const [a, b] of doors) {
      // the dark step well behind the leaves' feet, and the board below them
      block(m, "underframe", c.X(a + 0.06), c.X(b - 0.06), 0.62, 0.92, ...side(s, 1.0, 1.4));
      block(m, "underframe", c.X(a + 0.02), c.X(b - 0.02), 0.5, 0.54, ...side(s, 1.16, 1.48));
      block(m, "tread", c.X(a + 0.02), c.X(b - 0.02), 0.495, 0.545, ...side(s, 1.48, 1.51));
      for (const x of [a + 0.2, b - 0.24]) block(m, "underframe", c.X(x), c.X(x + 0.04), 0.52, 0.66, ...side(s, 1.2, 1.26));
    }
  });
}

/**
 * The Bdmtee's bogie (photo-bdmtee-three-quarter-praha-2014, photo-bdmtee-side-brno-2010): 2.5 m
 * wheelbase on 0.92 m wheels drawn as the kit's 0.9 m; a cranked side beam; each axle box on an arm
 * from a bracket toward the middle, with one coil spring beyond the axle and an upright damper
 * before it, a red cap on the box; one tall spring under a wide can on the swing plank, the
 * upright damper beside it, and the long yaw damper out to an arm on the body, toward the car's
 * middle (`toward`: +1 toward +X, -1 toward -X). `more` draws further parts that ride on its frame.
 */
export function armBogie(c: Coach, xc: number, toward: number, more?: (x: number) => void): void {
  const m: MeshBuilder = c.m;
  const x = c.X(xc);
  const ay = 0.45 * Math.cos(Math.PI / 24);
  m.bogie(() => {
    for (const d of [-1.25, 1.25]) m.scope("wheelset", () => c.wheelset(x + d, 0.45));
    m.scope("frame", () => {
      for (const s of [-1, 1]) {
        const at = (z0: number, z1: number) => side(s, z0, z1);
        for (const e of [-1, 1]) {
          const half: Pt[] = [[x, 0.64], [x + e * 0.8, 0.62], [x + e * 1.86, 0.58], [x + e * 1.86, 0.7], [x + e * 0.9, 0.82], [x, 0.84]];
          m.sweep("bogie", "z", half, at(0.92, 1.07)[0], half, at(0.92, 1.07)[1]);
          const ax = x + e * 1.25;
          const box = ngon(8, 0.17, Math.PI / 8, ax, ay);
          m.sweep("bogie", "z", box, s * 0.86, box, s * 1.13);
          const cap = ngon(8, 0.1, 0, ax, ay);
          m.sweep("equipment", "z", cap, s * 1.13, cap, s * 1.17);
          const dot = ngon(6, 0.045, 0, ax, ay);
          m.sweep("lampCock", "z", dot, s * 1.17, dot, s * 1.18);
          // the arm toward the middle and the bracket it swings on
          const arm: Pt[] = [[ax - e * 0.12, 0.35], [ax - e * 0.12, 0.54], [x + e * 0.66, 0.5], [x + e * 0.66, 0.41]];
          m.sweep("bogie", "z", arm, at(0.93, 1.06)[0], arm, at(0.93, 1.06)[1]);
          block(m, "bogie", x + e * 0.63 - 0.06, x + e * 0.63 + 0.06, 0.28, 0.66, ...at(0.9, 1.1));
          // the spring's seat beyond the axle, the spring, the damper
          const seat: Pt[] = [[ax + e * 0.1, 0.31], [ax + e * 0.52, 0.33], [ax + e * 0.52, 0.39], [ax + e * 0.1, 0.42]];
          m.sweep("bogie", "z", seat, at(0.88, 1.12)[0], seat, at(0.88, 1.12)[1]);
          coil(m, ax + e * 0.36, s * 1.0, 0.155, 0.38, 0.62, 3);
          damper(m, ax + e * 0.2, s * 1.18, 0.33, 0.7);
          block(m, "bogie", ax + e * 0.2 - 0.045, ax + e * 0.2 + 0.045, 0.66, 0.73, ...at(1.05, 1.2));
        }
        block(m, "bogie", x - 0.72, x + 0.72, 0.18, 0.29, ...at(0.88, 1.1));
        const sx = x - toward * 0.14;
        coil(m, sx, s * 0.99, 0.2, 0.29, 0.47, 2);
        m.prism("bogie", ngon(10, 0.25, 0, sx, s * 0.99), 0.47, 0.645);
        m.cap("bogie", ngon(10, 0.25, 0, sx, s * 0.99), 0.47, false);
        damper(m, x + toward * 0.22, s * 1.2, 0.28, 0.88);
        block(m, "bogie", x + toward * 0.22 - 0.045, x + toward * 0.22 + 0.045, 0.23, 0.29, ...at(1.05, 1.23));
        const [ra, rb] = [x + toward * 0.46, x + toward * 1.2];
        m.rod("damper", [ra, 0.52, s * 1.25], [ra + (rb - ra) * 0.3, 0.52, s * 1.25], 0.085, 8);
        m.rod("steel", [ra + (rb - ra) * 0.3, 0.52, s * 1.25], [rb, 0.52, s * 1.25], 0.04, 6);
        block(m, "bogie", ra - 0.05, ra + 0.05, 0.44, 0.64, ...at(1.04, 1.27));
        const hang: Pt[] = [[rb - 0.05, 0.44], [rb + 0.06, 0.44], [rb + 0.17, 0.62], [rb + 0.17, 0.88], [rb + 0.02, 0.88], [rb - 0.05, 0.6]];
        m.sweep("bogie", "z", hang, s * 1.21, hang, s * 1.29);
      }
      block(m, "bogie", x - 0.24, x + 0.24, 0.42, 0.78, -0.95, 0.95);
      for (const d of [-0.62, 0.62]) block(m, "bogie", x + d - 0.08, x + d + 0.08, 0.5, 0.62, -0.95, 0.95);
      more?.(x);
    });
  });
}
