// The body of the DB V 100.20 / class 212 (db212.ts), measured on photographs
// (assets/db-212/SOURCES.md, "Measurements"): two rounded hoods of different
// length, almost as wide as the frame, with no walkway rails; the cab between
// them, wider still, its window band leaning in under a thin arched roof whose
// eaves droop past the windows; a duct up the middle of each cab end wall; the
// radiator end with its tall ribbed grille, the other end two smooth doors with
// two small louvres. The cab's doors, grab rails and end-wall vents stand point
// symmetric about the cab's middle: the right side's door is at the radiator
// end, the left side's at the short hood.
//
// Metres, +X toward the short hood, +Y up, +Z right, the rail top at y = 0.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { side } from "./vehicleParts.ts";
import type { Band } from "./cd163.ts";
import { lerpTable, onEnd, onSide, rect, shell, surfaceDecal, surfacePanel, type Place, type ShellSpec } from "./czElectricKit.ts";
import { faceAt, numberText, span, type Table } from "./smallDieselKit.ts";

export const DECK = 1.45;
/** The hoods' end faces: the long one reaches nearer its buffers (212 314). */
export const LONG_END = -5.6, SHORT_END = 4.95;
/** The cab's end walls at the frame, and its middle. */
export const CAB = [-0.72, 1.45] as const;
const MID = (CAB[0] + CAB[1]) / 2;
/** The step out from the radiator section to the wider engine section. */
const STEP = -3.86;
/** The light line along the hoods and the cab, and the rain strips over it. */
export const LINE = [3.0, 3.09] as const, STRIP = 3.125;
const CROWN = 3.36;

export interface Db212Paint {
  /** The body's line between its two heights, on the sides and on the hood ends. */
  sideLine: string;
  endLine: string;
  /** The hood ends' colour (ocean blue has them beige). */
  face: string;
  /** The number's colour on the hood ends. */
  faceInk: string;
  /** The body colour of the window band and the ducts. */
  roof: string;
  rail: string;
  /** A light strip over the radiator in place of the number (714 010). */
  strip: boolean;
  lampRim: string;
  /** The emblem's half width, half height and middle height. */
  emblem: readonly [number, number, number];
}

const bands = (body: string, line: string): Band[] => [[DECK, LINE[0], body], [...LINE, line], [LINE[1], 4.4, body]];

/** The hoods' rolled top: how far the half width and the ends stand back by height. */
const ROLL: Table = [[DECK, 0], [3.13, 0], [3.2, 0.025], [3.26, 0.08], [3.31, 0.17], [3.345, 0.34], [CROWN, 0.62]];
const ENDROLL: Table = [[DECK, 0], [3.13, 0], [3.2, 0.015], [3.26, 0.05], [3.31, 0.11], [3.345, 0.21], [CROWN, 0.36]];

/** Points of an end's plan: flat to a rounded corner of radius r. */
const roundPlan = (w: number, r: number, n = 4): [number, number][] =>
  [[0, 0], ...Array.from({ length: n + 1 }, (_, i): [number, number] => { const a = (Math.PI / 2) * (i / n); return [w - r + r * Math.sin(a), r - r * Math.cos(a)]; })];

function hood(x0: number, x1: number, w: number, r: number, ends: number[], p: Db212Paint, lift = 0, roll = 1): ShellSpec {
  // `lift` stretches the roll to a crown that much higher
  const k = (CROWN + lift - 3.13) / (CROWN - 3.13);
  const heights = ROLL.map(([y]) => (y <= 3.13 ? y : 3.13 + (y - 3.13) * k));
  const at = (y: number) => (y <= 3.13 ? y : 3.13 + (y - 3.13) / k);
  const hw = (y: number) => w - lerpTable(ROLL, at(y));
  const half = (x1 - x0) / 2;
  return {
    heights, xc: (x0 + x1) / 2, tip: (y) => half - roll * lerpTable(ENDROLL, at(y)), hw,
    endPlan: (y) => roundPlan(hw(y), Math.min(r, hw(y) * 0.45)),
    side: bands("body", p.sideLine), end: bands(p.face, p.endLine), corner: "side", roof: "hoodTop", ends,
  };
}

/** The cab leans in over the sill: 0.27 m a side on the windows' height (212 325 head on). */
const cabHw: Table = [[DECK, 1.48], [3.13, 1.48], [3.2, 1.462], [3.27, 1.435], [3.84, 1.2], [3.9, 1.175]];
const cabIn: Table = [[DECK, 0], [3.13, 0], [3.2, 0.008], [3.27, 0.02], [3.84, 0.13], [3.9, 0.142]];
function cabSpec(p: Db212Paint): ShellSpec {
  const hw = (y: number) => lerpTable(cabHw, y);
  return {
    heights: cabHw.map(([y]) => y), xc: MID, tip: (y) => (CAB[1] - CAB[0]) / 2 - lerpTable(cabIn, y), hw,
    endPlan: (y) => roundPlan(hw(y), 0.15), side: bands("body", p.sideLine), end: bands("body", p.sideLine), corner: "side", roof: "body",
  };
}
export const db212Shells = (p: Db212Paint) => ({
  radiator: hood(LONG_END, STEP + 0.3, 1.09, 0.1, [-1], { ...p, endLine: p.face }),
  engine: hood(STEP, CAB[0] + 0.45, 1.16, 0.05, [-1], { ...p, face: "body", endLine: p.sideLine }, 0.025, 0.35),
  short: hood(CAB[1] - 0.45, SHORT_END, 1.08, 0.19, [1], p),
  cab: cabSpec(p),
});

/** A convex outline with each corner rounded by its own radius. */
function rounded(poly: Ring, radii: readonly number[], n = 4): Ring {
  const out: Ring = [];
  poly.forEach((q, i) => {
    const a = poly[(i + poly.length - 1) % poly.length]!, b = poly[(i + 1) % poly.length]!;
    const la = Math.hypot(a[0] - q[0], a[1] - q[1]), lb = Math.hypot(b[0] - q[0], b[1] - q[1]);
    const ua = [(a[0] - q[0]) / la, (a[1] - q[1]) / la], ub = [(b[0] - q[0]) / lb, (b[1] - q[1]) / lb];
    const r = radii[i]!, p0 = [q[0] + ua[0]! * r, q[1] + ua[1]! * r], p1 = [q[0] + ub[0]! * r, q[1] + ub[1]! * r];
    for (let k = 0; k <= n; k++) {
      const t = k / n, s = 1 - t;
      out.push([s * s * p0[0]! + 2 * s * t * q[0] + t * t * p1[0]!, s * s * p0[1]! + 2 * s * t * q[1] + t * t * p1[1]!]);
    }
  });
  return out;
}
/** An outline shrunk toward its middle by `d` on each axis. */
function shrink(poly: Ring, d: number): Ring {
  const us = poly.map((q) => q[0]), vs = poly.map((q) => q[1]);
  const [u0, u1, v0, v1] = [Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs)];
  const [cu, cv, ku, kv] = [(u0 + u1) / 2, (v0 + v1) / 2, 1 - (2 * d) / (u1 - u0), 1 - (2 * d) / (v1 - v0)];
  return poly.map(([u, v]) => [cu + (u - cu) * ku, cv + (v - cv) * kv]);
}
const mirrorU = (poly: Ring, c = 0): Ring => poly.map(([u, v]): [number, number] => [2 * c - u, v]).reverse();

/** Ribbed grille: a dark field with standing (or lying) ribs in `mat`. */
function ribs(m: MeshBuilder, mat: string, at: Place, n: Vec3, [u0, v0, u1, v1]: readonly [number, number, number, number], count: number, across = false, d = 0.028, gap = "slot"): void {
  m.scope("field", () => surfaceDecal(m, gap, at, n, [rect(u0, v0, u1, v1)], 0.004));
  m.scope("ribs", () => {
    const w = (across ? v1 - v0 : u1 - u0) / count;
    for (let i = 0; i < count; i++) {
      const a = (across ? v0 : u0) + (i + 0.15) * w, b = a + w * 0.68;
      surfacePanel(m, mat, at, n, across ? rect(u0, a, u1, b) : rect(a, v0, b, v1), 0, d);
    }
  });
}
const line = (u0: number, v0: number, u1: number, v1: number, w = 0.012): Ring =>
  Math.abs(v1 - v0) > Math.abs(u1 - u0) ? rect(u0 - w / 2, Math.min(v0, v1), u0 + w / 2, Math.max(v0, v1)) : rect(Math.min(u0, u1), v0 - w / 2, Math.max(u0, u1), v0 + w / 2);

function hoodSides(m: MeshBuilder, p: Db212Paint): void {
  const sh = db212Shells(p);
  for (const s of [-1, 1])
    m.scope(s > 0 ? "hood right" : "hood left", () => {
      const n: Vec3 = [0, 0, s], rad = onSide(sh.radiator, s), eng = onSide(sh.engine, s), sho = onSide(sh.short, s);
      m.scope("side radiator", () => ribs(m, "body", rad, n, [-5.5, 1.5, -4.62, 2.98], 11, false, 0.022, "bodySeam"));
      m.scope("side radiator frame", () => surfaceDecal(m, "bodySeam", rad, n, [line(-5.515, 1.48, -5.515, 2.995), line(-4.605, 1.48, -4.605, 2.995), line(-5.5, 1.488, -4.62, 1.488)], 0.004));
      // the slotted intake along the roll of the hood's top
      m.scope("roof slots", () => {
        for (let i = 0; i < 3; i++) surfaceDecal(m, "slot", rad, n, [rect(-5.28, 3.145 + i * 0.018, -4.25, 3.155 + i * 0.018)], 0.005);
      });
      m.scope("door seams", () => {
        const door = (u0: number, u1: number, v1 = 2.985): Ring[] => [line(u0, 1.48, u0, v1), line(u1, 1.48, u1, v1), line(u0, 1.486, u1, 1.486)];
        surfaceDecal(m, "bodySeam", rad, n, door(-4.54, -3.92), 0.004);
        surfaceDecal(m, "bodySeam", eng, n, [line(-1.53, DECK, -1.53, 3.12, 0.02), ...door(-1.46, -0.98)], 0.004);
        surfaceDecal(m, "bodySeam", sho, n, [line(3.73, DECK, 3.73, 3.12, 0.02), ...door(3.8, 4.74), line(4.27, 1.48, 4.27, 2.985), line(1.62, 2.03, 3.69, 2.03), ...(s > 0 ? [line(2.12, 2.75, 2.12, 3.12)] : [line(3.62, 2.03, 3.62, 2.985)])], 0.004);
      });
      m.scope("latches", () => {
        for (const [at, x] of [[rad, -4.36], [eng, -1.3], [sho, 4.42]] as const) {
          surfaceDecal(m, "slot", at, n, [rounded(rect(x - 0.075, 2.17, x + 0.075, 2.25), [0.035, 0.035, 0.035, 0.035], 2)], 0.004);
        }
      });
      m.scope("hinges", () => {
        for (const x of [-1.6]) for (const y of [1.8, 2.7]) m.rod("body", [x, y - 0.06, s * 1.17], [x, y + 0.06, s * 1.17], 0.014, 5);
      });
      m.scope("small louvres", () => {
        if (s > 0) for (const x of [2.0, 3.02]) ribs(m, "body", sho, n, [x, 1.62, x + 0.34, 1.86], 6, false, 0.014);
        else for (const y of [2.18, 2.48]) ribs(m, "body", sho, n, [3.08, y, 3.42, y + 0.13], 3, true, 0.014);
      });
      m.scope("lifting pockets", () => {
        surfaceDecal(m, "slot", sho, n, [1.78, 2.72, 3.5].map((x) => rect(x - 0.07, 1.49, x + 0.07, 1.61)), 0.004);
      });
      m.scope("rain strips", () => {
        const strip = (at: Place, a: number, b: number) => surfacePanel(m, "body", at, n, rect(a, STRIP - 0.012, b, STRIP + 0.012), -0.005, 0.035);
        strip(eng, -3.78, -1.58); strip(eng, -1.48, -0.8);
        strip(sho, 2.16, 3.68); strip(sho, 3.79, 4.72);
      });
    });
}

/** A round lamp standing out of the hood's face in a light rim. */
function lamp(m: MeshBuilder, e: number, x: number, z: number, y: number, r: number, lens: string, rim: string): void {
  const sw = (mat: string, q: Ring, a: number, b: number) => m.sweep(mat, "x", q, Math.min(e * a, e * b), q, Math.max(e * a, e * b));
  const X = Math.abs(x);
  sw(rim, ngon(18, r, 0, z, y), X - 0.16, X + 0.045);
  const at = faceAt(e, X + 0.045);
  surfaceDecal(m, "slot", at, [e, 0, 0], [ngon(16, r * 0.84, 0, z, y)], 0.004);
  surfaceDecal(m, lens, at, [e, 0, 0], [ngon(16, r * 0.77, 0, z, y)], 0.008);
}

function radiatorEnd(m: MeshBuilder, p: Db212Paint, number: string): void {
  const at = onEnd(db212Shells(p).radiator, -1), n: Vec3 = [-1, 0, 0];
  m.scope("grille", () => ribs(m, "body", at, n, [-0.73, 1.64, 0.73, 2.98], 17, false, 0.035));
  m.scope("lower slot", () => {
    surfaceDecal(m, "slot", at, n, [[[-0.73, 1.47], [0.73, 1.47], [0.73, 1.6], [0.66, 1.625], [-0.66, 1.625], [-0.73, 1.6]]], 0.004);
    surfaceDecal(m, "body", at, n, Array.from({ length: 17 }, (_, i) => rect(-0.62 + i * 0.075, 1.48, -0.585 + i * 0.075, 1.57)), 0.008);
  });
  // the sides' line turns the corners and stops there; the number stands between its two ends
  if (p.endLine === "line") m.scope("line ends", () => surfaceDecal(m, "line", at, n,
    [-1, 1].flatMap((s) => [[0.86, 0.99], [0.99, 1.028], [1.028, 1.061], [1.061, 1.082]].map(([z0, z1]) => { const [a, b] = side(s, z0!, z1!); return rect(a, LINE[0], b, LINE[1]); })), 0.004));
  if (p.strip) m.scope("top strip", () => surfaceDecal(m, "line", at, n, [rect(-0.74, 2.995, 0.74, 3.1)], 0.004));
  else m.scope("number", () => numberText(m, p.faceInk, at, n, number, 0, 3.048, 0.1, 0.006, false));
  m.scope("lamps", () => {
    for (const z of [-0.88, 0.88])
      m.scope(z > 0 ? "right" : "left", () => {
        m.scope("red", () => lamp(m, -1, LONG_END, z, 1.98, 0.115, "lampRed", p.lampRim));
        m.scope("white", () => lamp(m, -1, LONG_END, z, 1.735, 0.115, "lampHead", p.lampRim));
      });
  });
  m.scope("top lamp", () => lamp(m, -1, LONG_END, 0, 3.235, 0.12, "lampHead", p.lampRim));
  m.scope("hand bars", () => handBars(m, -1, LONG_END, p.face, 3.145));
}
/** The two bars either side of the top lamp and the small socket over one of them. */
function handBars(m: MeshBuilder, e: number, xEnd: number, mat: string, y: number): void {
  const x = e * (Math.abs(xEnd) + 0.045);
  for (const s of [-1, 1]) {
    m.rod(mat, [x, y, s * 0.2], [x, y, s * 0.8], 0.014, 6);
    for (const z of [0.22, 0.5, 0.78]) m.rod(mat, [e * (Math.abs(xEnd) - 0.03), y, s * z], [x, y, s * z], 0.012, 5);
  }
  const socket = rect(e * 0.37 - 0.035, 3.18, e * 0.37 + 0.035, 3.27);
  m.sweep(mat, "x", socket, Math.min(xEnd - e * 0.2, xEnd + e * 0.03), socket, Math.max(xEnd - e * 0.2, xEnd + e * 0.03));
}

function doorEnd(m: MeshBuilder, p: Db212Paint, number: string): void {
  const at = onEnd(db212Shells(p).short, 1), n: Vec3 = [1, 0, 0], seam = p.face === "body" ? "bodySeam" : "faceSeam";
  m.scope("door seams", () => surfaceDecal(m, seam, at, n, [
    ...[-0.81, -0.04, 0.04, 0.81].map((z) => line(z, 1.47, z, LINE[0] - 0.005)), line(-0.81, LINE[1] + 0.012, 0.81, LINE[1] + 0.012),
  ], 0.0045));
  m.scope("louvres", () => {
    for (const s of [-1, 1]) m.scope(s > 0 ? "right" : "left", () => {
      const [a, b] = side(s, 0.17, 0.68);
      m.scope("field", () => surfaceDecal(m, seam, at, n, [rect(a, 1.73, b, 2.19)], 0.004));
      // pressed slats, each a small hood open below
      for (let i = 0; i < 11; i++) {
        const y = 1.735 + i * 0.0415;
        const lip = (z: number, v: number, d: number): Vec3 => at(z, v, d);
        m.facets(p.face, [lip(a, y + 0.036, 0.005), lip(b, y + 0.036, 0.005), lip(b, y + 0.006, 0.026), lip(a, y + 0.036, 0.005), lip(b, y + 0.006, 0.026), lip(a, y + 0.006, 0.026)], [1, 0.4, 0]);
      }
    });
  });
  m.scope("latches", () => {
    for (const z of [-0.69, 0.69]) {
      surfaceDecal(m, seam, at, n, [rounded(rect(z - 0.07, 2.26, z + 0.07, 2.34), [0.035, 0.035, 0.035, 0.035], 2)], 0.004);
      surfaceDecal(m, p.face, at, n, [rect(z - 0.045, 2.285, z + 0.045, 2.315)], 0.008);
    }
  });
  // the shallow opening at the doors' foot, its upper corners cut
  m.scope("foot opening", () => surfaceDecal(m, seam, at, n, [[[-0.68, 1.46], [0.68, 1.46], [0.68, 1.54], [0.6, 1.62], [-0.6, 1.62], [-0.68, 1.54]]], 0.006));
  m.scope("number", () => numberText(m, p.faceInk, at, n, number, 0, 2.885, 0.142, 0.006, true));
  m.scope("lamps", () => {
    for (const z of [-0.91, 0.91])
      m.scope(z > 0 ? "right" : "left", () => {
        m.scope("red", () => lamp(m, 1, SHORT_END, z, 1.95, 0.115, "lampRed", p.lampRim));
        m.scope("white", () => lamp(m, 1, SHORT_END, z, 1.71, 0.115, "lampHead", p.lampRim));
      });
  });
  m.scope("top lamp", () => lamp(m, 1, SHORT_END, 0, 3.1, 0.12, "lampHead", p.lampRim));
  m.scope("hand bars", () => handBars(m, 1, SHORT_END, p.face, 3.15));
}

/** The roof sheet's height at z: an arch that falls steeply to the eaves. */
export const EAVE = 1.31, ROOF = [-0.86, 1.52] as const;
export const archY = (z: number): number => 4.22 - 0.31 * Math.pow(Math.abs(z) / EAVE, 2.5);
/** The sheet's ends reach further out in the middle than at the eaves. */
const archX = (e: number, z: number): number => (e > 0 ? ROOF[1] : ROOF[0]) + e * 0.2 * (1 - (z / EAVE) ** 2);

function cabRoof(m: MeshBuilder, p: Db212Paint): void {
  const N = 16, T = 0.04;
  const zs = Array.from({ length: N + 1 }, (_, i) => -EAVE + (2 * EAVE * i) / N);
  const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3): Vec3[] => [a, b, c, a, c, d];
  m.scope("sheet", () => {
    for (let i = 0; i < N; i++) {
      const [a, b] = [zs[i]!, zs[i + 1]!], [ya, yb] = [archY(a), archY(b)];
      const [r0, r1, f0, f1] = [archX(-1, a), archX(-1, b), archX(1, a), archX(1, b)];
      const nz = (a + b) / 2;
      m.facets("roofGrey", quad([r0, ya, a], [f0, ya, a], [f1, yb, b], [r1, yb, b]), [0, 1, nz * 0.3]);
      m.facets(p.roof, quad([r0, ya - T, a], [f0, ya - T, a], [f1, yb - T, b], [r1, yb - T, b]), [0, -1, -nz * 0.3]);
      m.facets(p.roof, quad([f0, ya - T, a], [f1, yb - T, b], [f1, yb, b], [f0, ya, a]), [1, 0, 0]);
      m.facets(p.roof, quad([r0, ya - T, a], [r1, yb - T, b], [r1, yb, b], [r0, ya, a]), [-1, 0, 0]);
    }
    for (const s of [-1, 1]) {
      const y = archY(EAVE), z = s * EAVE;
      m.facets(p.roof, quad([ROOF[0], y - T, z], [ROOF[1], y - T, z], [ROOF[1], y, z], [ROOF[0], y, z]), [0, 0, s]);
    }
  });
  // the end walls and the sides carried up to the sheet
  m.scope("upper walls", () => {
    const w = 1.175, pts = Array.from({ length: 13 }, (_, i) => w - (2 * w * i) / 12);
    const ring: Ring = [[-w, 3.895], [w, 3.895], ...pts.map((z): [number, number] => [z, archY(z) - T - 0.004])];
    const inner = ring.map(([z, y]): [number, number] => [z * 0.999, y]);
    m.sweep(p.roof, "x", inner, CAB[0] + 0.143, inner, CAB[1] - 0.143);
  });
  m.scope("flared vent", () => {
    // the heater's stack beside the middle, its cap wider at the top
    m.loft("exhaust", ngon(10, 0.09, 0, 1.12, 0.42), 4.15, ngon(10, 0.09, 0, 1.12, 0.42), 4.22, false);
    m.loft("exhaust", ngon(10, 0.09, 0, 1.12, 0.42), 4.22, ngon(10, 0.15, 0, 1.12, 0.42), 4.28);
  });
  m.scope("fan lid", () => m.prism("roofGrey", ngon(12, 0.17, 0, 1.3, -0.4), 4.175, 4.215));
  m.scope("whistle", () => m.prism("exhaust", ngon(6, 0.035, 0, 0.55, 0), 4.2, 4.27));
}

/** The ducts up the cab's end walls: the engine's exhaust and the train heating boiler's. */
function ducts(m: MeshBuilder, p: Db212Paint): void {
  // round toward the hood's end, open to the wall behind
  const plan = (x: number, len: number, w: number, e: number): Ring => {
    const pts: Ring = Array.from({ length: 9 }, (_, i) => { const a = -Math.PI / 2 + (Math.PI * i) / 8; return [x + e * (len - w * 0.8 + w * 0.8 * Math.cos(a)), w * Math.sin(a)]; });
    const r: Ring = [[x, -w], ...pts, [x, w]];
    return e > 0 ? r.reverse() : r;
  };
  for (const [name, e, wall, foot, top] of [["engine", -1, CAB[0] + 0.15, 0.86, 0.6], ["boiler", 1, CAB[1] - 0.15, 0.72, 0.5]] as const)
    m.scope(name, () => {
      m.loft(p.roof, plan(wall, foot, 0.25, e), 3.25, plan(wall, top, 0.21, e), 4.255, false);
      const lid = plan(wall - e * 0.02, top + (e < 0 ? 0.07 : 0.04), e < 0 ? 0.26 : 0.22, e);
      m.prism("exhaust", lid, 4.255, 4.275);
      m.cap("exhaust", lid, 4.255, false);
      // the high-voltage flashes, on the round front either side of the middle
      const at: Place = (z, y, d) => {
        const k = (y - 3.25) / 1.005, w = 0.25 - 0.04 * k, len = foot + (top - foot) * k;
        return [wall + e * (len - w * 0.8 + w * 0.8 * Math.sqrt(1 - (z / w) ** 2) + d), y, z];
      };
      surfaceDecal(m, "flash", at, [e, 0, 0], [-0.105, 0.105].flatMap((z): Ring[] => [[[z + 0.005, 3.96], [z + 0.03, 3.96], [z + 0.01, 3.87], [z - 0.018, 3.87]], [[z - 0.012, 3.885], [z + 0.026, 3.885], [z - 0.022, 3.78]]]), 0.006);
    });
  m.emit("smoke", [CAB[0] - 0.12, 4.3, 0], 0.16);
}

/** The side windows as the right side has them: x from the radiator's end, sill and head. */
export const SIDE_WINDOWS = { x: [-0.47, 1.24], y: [3.28, 3.82], posts: [0.22, 0.81] } as const;
export const SCREEN = { z: [0.27, 1.17], y: [3.29, 3.81] } as const;

function cab(m: MeshBuilder, p: Db212Paint, number: string): void {
  const sp = db212Shells(p).cab;
  m.scope("shell", () => shell(m, sp));
  const breaks = cabHw.map(([y]) => y);
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right side" : "left side", () => {
      const at = onSide(sp, s), n: Vec3 = [0, 0, s];
      const X = (x: number) => (s > 0 ? x : 2 * MID - x);
      const own = (q: Ring): Ring => (s > 0 ? q : mirrorU(q, MID));
      // one light metal frame round three panes, both its ends raked
      const [wx0, wx1] = SIDE_WINDOWS.x, [wy0, wy1] = SIDE_WINDOWS.y;
      const outline = own([[wx0 + 0.05, wy0], [wx1, wy0], [wx1 - 0.1, wy1], [wx0 - 0.03, wy1]]);
      m.scope("window frame", () => surfacePanel(m, "paneRim", at, n, rounded(outline, [0.13, 0.13, 0.05, 0.05]), -0.01, 0.014, [], breaks));
      m.scope("glass", () => surfacePanel(m, "glass", at, n, rounded(shrink(outline, 0.03), [0.11, 0.11, 0.035, 0.035]), -0.005, 0.02, [], breaks));
      m.scope("window posts", () => {
        for (const x of SIDE_WINDOWS.posts) surfacePanel(m, "paneRim", at, n, own([[x - 0.016, wy0 + 0.028], [x + 0.016, wy0 + 0.028], [x - 0.014, wy1 - 0.028], [x - 0.046, wy1 - 0.028]]), 0, 0.026, [], breaks);
      });
      m.scope("door", () => {
        const [a, b] = [X(-0.45), X(0.05)];
        surfaceDecal(m, "bodySeam", at, n, [line(a, 1.54, a, 2.99), line(b, 1.54, b, 2.99), line(a, 1.54, b, 1.54), line(a, 2.985, b, 2.985), line(X(0.13), 2.03, X(1.38), 2.03)], 0.0045);
        m.rod("steel", [X(-0.1), 2.38, s * 1.53], [X(0.0), 2.36, s * 1.53], 0.014, 5);
      });
      m.scope("grab rails", () => {
        for (const x of [X(-0.56), X(0.09)]) {
          m.rod(p.rail, [x, 1.62, s * 1.525], [x, 2.62, s * 1.525], 0.018, 6);
          for (const y of [1.62, 2.62]) m.rod(p.rail, [x, y, s * 1.47], [x, y, s * 1.525], 0.018, 6);
        }
      });
      m.scope("rain strips", () => { for (const [a, b] of [[-0.62, -0.08], [0.12, 1.42]] as const) surfacePanel(m, "body", at, n, rect(...([Math.min(X(a), X(b)), STRIP - 0.015, Math.max(X(a), X(b)), STRIP + 0.005] as [number, number, number, number])), -0.005, 0.03); });
      m.scope("lifting pockets", () => surfaceDecal(m, "slot", at, n, [0.27, 1.25].map((x) => rect(X(x) - 0.07, 1.5, X(x) + 0.07, 1.63)), 0.004));
      const lx = X(0.73);
      m.scope("emblem", () => emblem(m, at, n, lx, s, p.emblem));
      m.scope("number", () => numberText(m, "ink", at, n, number, lx, 2.2, 0.125, 0.006, s < 0));
    });
  for (const e of [-1, 1])
    m.scope(e > 0 ? "front windows" : "rear windows", () => {
      const at = onEnd(sp, e), n: Vec3 = [e, 0, 0];
      const [z0, z1] = SCREEN.z, [y0, y1] = SCREEN.y;
      // a large pane each side of the duct: upright inside, raked with the cab's side outside
      const q: Ring = [[z0, y0], [z1, y0], [z1 - 0.235, y1], [z0, y1]];
      for (const s of [-1, 1])
        m.scope(s > 0 ? "right" : "left", () => {
          const own = (r: Ring): Ring => (s > 0 ? r : mirrorU(r));
          m.scope("rubber", () => surfacePanel(m, "rubber", at, n, own(rounded(q, [0.09, 0.15, 0.17, 0.09])), -0.01, 0.014, [], breaks));
          m.scope("glass", () => surfacePanel(m, "glass", at, n, own(rounded(shrink(q, 0.026), [0.07, 0.13, 0.15, 0.07])), -0.005, 0.02, [], breaks));
          m.scope("wiper", () => {
            const P = (z: number, y: number, d: number): Vec3 => at(s * z, y, d);
            m.rod("rubber", P(0.76, 3.88, 0.03), P(0.55, 3.6, 0.045), 0.012, 5);
            m.rod("rubber", P(0.55, 3.76, 0.038), P(0.55, 3.42, 0.038), 0.009, 5);
          });
          m.scope("horn", () => {
            const x = Math.abs(e > 0 ? CAB[1] : CAB[0]) - 0.15, sgn = Math.sign(e), y = 3.98, z = s * 0.62;
            const a = ngon(10, 0.03, 0, z, y), b = ngon(10, 0.075, 0, z, y);
            const [x0, x1] = [sgn * x, sgn * (x + 0.16)];
            m.sweep("exhaust", "x", x0 < x1 ? a : b, Math.min(x0, x1), x0 < x1 ? b : a, Math.max(x0, x1));
          });
        });
      // two small ventilators in the wall beside the hood, on one side only
      m.scope("wall vents", () => { const [a, b] = span(e * 1.13, e * 1.31); for (const y of [1.72, 2.4]) ribs(m, "bodySeam", at, n, [a, y, b, y + 0.27], 6, true, 0.016); });
      m.scope("end strips", () => { for (const s of [-1, 1]) surfacePanel(m, "body", at, n, rect(...([Math.min(s * 1.1, s * 1.33), STRIP - 0.015, Math.max(s * 1.1, s * 1.33), STRIP + 0.005] as [number, number, number, number])), -0.005, 0.03); });
    });
  m.scope("roof", () => cabRoof(m, p));
  m.scope("ducts", () => ducts(m, p));
}

/** The DB "biscuit": a rounded frame and the two letters. */
function emblem(m: MeshBuilder, at: Place, n: Vec3, x: number, s: number, [W, H, y]: Db212Paint["emblem"]): void {
  const r = [0.04, 0.04, 0.04, 0.04];
  surfaceDecal(m, "ink", at, n, [rounded(rect(x - W, y - H, x + W, y + H), r, 3)], 0.005);
  surfaceDecal(m, "body", at, n, [rounded(rect(x - W + 0.025, y - H + 0.025, x + W - 0.025, y + H - 0.025), r.map((q) => q * 0.7), 3)], 0.008);
  // letters in strokes, laid to read from outside
  const q = (a: number, b: number, c: number, d: number): Ring => rect(Math.min(x + s * a, x + s * c), y + b, Math.max(x + s * a, x + s * c), y + d);
  const t = H * 0.18, h = H * 0.56, k = W / 0.2;
  surfaceDecal(m, "ink", at, n, [
    q(-0.135 * k, -h, -0.135 * k + t, h), q(-0.135 * k + t, h - t, -0.045 * k, h), q(-0.135 * k + t, -h, -0.045 * k, -h + t), q(-0.045 * k, -h + 0.018, -0.045 * k + t, h - 0.018),
    q(0.025 * k, -h, 0.025 * k + t, h), q(0.025 * k + t, h - t, 0.105 * k, h), q(0.025 * k + t, -h, 0.105 * k, -h + t), q(0.025 * k + t, -t / 2, 0.105 * k, t / 2), q(0.105 * k, 0.018, 0.105 * k + t, h - 0.018), q(0.105 * k, -h + 0.018, 0.105 * k + t, -0.018),
  ], 0.011);
}

function hoodTops(m: MeshBuilder): void {
  // the cooler's raised cover, the vent behind it and the engine hatch
  m.scope("cooler cover", () => {
    const q = (w: number, a: number, b: number): Ring => [[b, w], [b, -w], [a, -w], [a, w]];
    m.loft("hoodTop", q(0.7, -5.2, -3.75), 3.33, q(0.66, -5.16, -3.79), 3.42);
    for (const x of [-4.8, -4.4, -4.0]) m.cap("slot", ngon(12, 0.17, 0, x, 0), 3.424);
  });
  m.scope("vent", () => { const g = ngon(10, 0.05, 0, -3.6, 0); m.loft("exhaust", g, 3.37, ngon(10, 0.09, 0, -3.6, 0), 3.52); });
  m.scope("engine hatch", () => m.prism("hoodTop", rect(-3.3, -0.5, -2.1, 0.5).reverse(), 3.37, 3.41));
  m.scope("boiler hatch", () => { m.prism("hoodTop", rect(2.5, -0.42, 3.5, 0.42).reverse(), 3.35, 3.385); });
  m.scope("whistle", () => m.prism("body", ngon(6, 0.025, 0, 2.3, 0.1), 3.35, 3.5));
}

export function db212Body(m: MeshBuilder, p: Db212Paint, number: string): void {
  const sh = db212Shells(p);
  m.scope("long hood", () => { m.scope("radiator section", () => shell(m, sh.radiator)); m.scope("engine section", () => shell(m, sh.engine)); });
  m.scope("short hood", () => shell(m, sh.short));
  m.scope("hood sides", () => hoodSides(m, p));
  m.scope("radiator end", () => radiatorEnd(m, p, number));
  m.scope("door end", () => doorEnd(m, p, number));
  m.scope("hood tops", () => hoodTops(m));
  m.scope("cab", () => cab(m, p, number));
}
