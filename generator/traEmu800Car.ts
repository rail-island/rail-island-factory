// The EMU800's cars behind the nose (traEmu800Nose.ts): doors, windows' hoppers, emblem, numbers and
// signs on the stainless sides, the roof's air conditioners, the pantograph car's high-voltage gear,
// the underfloor equipment and the ND-741 bogie, from the photographs in assets/tra-emu800/SOURCES.md.
// The end car is measured by d behind the tip, the intermediate cars by d behind the end wall facing
// the unit's own cab.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { singleArm } from "./czElectricKit.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";
import { extrude } from "./dieselParts.ts";
import { box, disc, threes, type At } from "./traTemu2000Skin.ts";
import { BODY, EDGE, HALF, JOIN, paint, paints, rounded, strip, WAIST } from "./traEmu800Skin.ts";
import { CAB_PANE, CAB_WINDOW } from "./traEmu800Nose.ts";

/** The four kinds of car: the driving trailer ED, the motor cars EMA and EMB (alike), the pantograph trailer EP. */
export type Emu800Car = "ed" | "ema" | "ep" | "emb";
type Kind = "panel" | "plain" | "inverter" | "ladder";
interface CarSpec {
  /** The passenger doors' middles. */
  doors: readonly number[];
  windows: ReadonlyArray<Pt>;
  /** The windows with an opening upper pane. */
  hoppers: readonly number[];
  /** The dark display panels and the loudspeaker's slots under the roof's edge; the emblem. */
  displays: readonly number[];
  speaker: number;
  emblem: number;
  /** The small lettering low on the side: the car's data, the mark of its class. */
  data: number;
  classMark: number;
  /** The air conditioners' front ends. */
  coolers: readonly number[];
  /** Cases under the floor: from, to, foot, kind; the air reservoirs across the car: middle, radius. */
  cases: ReadonlyArray<readonly [number, number, number, Kind]>;
  tanks: ReadonlyArray<readonly [number, number]>;
  /** The bogies' centres. */
  trucks: readonly [number, number];
}
const MOTOR: CarSpec = {
  doors: [4.4, 9.72, 15.04],
  windows: [[0.84, 2.03], [5.81, 6.99], [7.18, 8.36], [11.13, 12.31], [12.5, 13.68], [17.68, 18.8]], hoppers: [0, 3],
  displays: [6.23, 13.4], speaker: 11.6, emblem: 7.77, data: 0.58, classMark: 1.58, coolers: [0.14, 14.3],
  cases: [[0.4, 0.95, 0.36, "plain"], [4.7, 4.95, 0.45, "ladder"], [5.1, 6.45, 0.36, "panel"], [6.5, 8.55, 0.36, "inverter"], [9.05, 10.05, 0.36, "plain"], [11.7, 12.6, 0.33, "plain"], [18.85, 19.4, 0.36, "plain"]],
  tanks: [[10.75, 0.2], [13.3, 0.22]], trucks: [2.5, 17.05],
};
export const CARS: Record<Emu800Car, CarSpec> = {
  ed: {
    doors: [5.97, 11.3, 16.6],
    windows: [[7.42, 8.6], [8.79, 9.97], [12.71, 13.89], [14.08, 15.26], [18.35, 19.5]], hoppers: [1, 4],
    displays: [7.88, 14.95], speaker: 13.1, emblem: 9.45, data: 2.72, classMark: 3.1, coolers: [2.98, 15.4],
    cases: [[3.62, 3.9, 0.5, "ladder"], [6.2, 6.45, 0.45, "ladder"], [6.85, 7.6, 0.55, "plain"], [8.15, 9.55, 0.3, "panel"], [10.0, 12.35, 0.28, "panel"], [12.65, 13.25, 0.3, "plain"], [20.0, 20.5, 0.36, "plain"]],
    tanks: [[13.75, 0.24], [14.5, 0.24], [15.25, 0.2]], trucks: [4.25, 18.45],
  },
  ema: MOTOR,
  emb: MOTOR,
  ep: {
    ...MOTOR, windows: [...MOTOR.windows.slice(0, 5), [17.75, 18.25]], coolers: [0.14, 10.9],
    cases: [[0.4, 0.95, 0.36, "plain"], [4.65, 5.55, 0.42, "plain"], [8.95, 9.5, 0.4, "plain"], [10.85, 11.6, 0.31, "panel"], [12.0, 13.4, 0.4, "panel"], [18.85, 19.4, 0.36, "plain"]],
    tanks: [[7.6, 0.36], [8.45, 0.2], [14.0, 0.2]],
  },
};
/** The windows' height, the lavatory's on the pantograph car; the doors' foot and head and their glass. */
export const PANE_Y: Pt = [2.2, 2.86];
export const LAVATORY_Y: Pt = [2.42, 2.88];
export const DOOR_Y: readonly [number, number, number, number] = [1.225, 3.1, 2.18, 2.94];
export const DOOR = { w: 1.24, glass: 0.4, pair: 0.64 } as const;
/** The crew door behind the cab: from, to, foot, head. */
const CREW: readonly [number, number, number, number] = [3.45, 4.06, 1.25, 3.12];
/** The pantograph's centre on the pantograph car, at its far end. */
export const PANTO = 16.9;

/** Loose triangles read from the left, [u, v] from (d, y): on side s of a car whose front lies at e. */
function read(m: MeshBuilder, X: At, e: number, s: number, mat: string, polys: ReadonlyArray<readonly Pt[]>, d: number, y: number, proud = 0.005): void {
  for (const p of polys) paint(m, X, s, mat, p.map(([u, v]): Pt => [d - s * e * u, y + v]), proud);
}
const letters = (text: string, h: number, w: number, gap: number, stroke: number, from: number): Pt[][] => threes(strokeText(text, from, 0, h, w, gap, false, stroke));
const centred = (text: string, h: number, w: number, gap: number, stroke: number): Pt[][] => letters(text, h, w, gap, stroke, -strokeWidth(text, w, gap) / 2);

/** The railway's emblem: a ring broken at the top and across the middle, a rail's section standing in it. */
function emblemPieces(): Pt[][] {
  const out: Pt[][] = [], r = 0.185, w = 0.03, g = 0.016, P = Math.PI;
  const arc = (a0: number, a1: number, n: number): void => {
    for (let i = 0; i < n; i++) {
      const a = a0 + ((a1 - a0) * i) / n, b = a0 + ((a1 - a0) * (i + 1)) / n;
      out.push([[(r - w) * Math.cos(a), (r - w) * Math.sin(a)], [r * Math.cos(a), r * Math.sin(a)], [r * Math.cos(b), r * Math.sin(b)], [(r - w) * Math.cos(b), (r - w) * Math.sin(b)]]);
    }
  };
  const cut = Math.asin(g / r), top = Math.asin(0.016 / r);
  arc(cut, P / 2 - top, 5); arc(P / 2 + top, P - cut, 5); arc(P + cut, 2 * P - cut, 10);
  out.push(box(-0.16, 0.16, g, g + 0.028), box(-0.16, 0.16, -g - 0.028, -g), box(-0.011, 0.011, -g, g));
  out.push([[-0.02, g + 0.028], [0.02, g + 0.028], [0.05, 0.11], [0.05, 0.135], [-0.05, 0.135], [-0.05, 0.11]]);
  out.push([[-0.092, -0.131], [0.092, -0.131], [0.092, -0.113], [0.02, -g - 0.028], [-0.02, -g - 0.028], [-0.092, -0.113]]);
  return out;
}
const EMBLEM = emblemPieces();

/** The number under the emblem: the class prefix small with its last letter smaller yet, the running number large. */
function carNumber(m: MeshBuilder, X: At, e: number, s: number, prefix: string, digits: string, d: number): void {
  const small = 0.036, big = 0.056, g = 0.014, a = strokeWidth(prefix, small, g), b = strokeWidth(digits, big, g), from = -(a + g + b) / 2;
  read(m, X, e, s, "markBlue", letters(prefix, 0.058, small, g, 0.011, from), d, 1.262);
  read(m, X, e, s, "markBlue", letters(digits, 0.09, big, g, 0.017, from + a + g), d, 1.255);
}

/** A passenger door's surround: the frame, the seal behind the leaves, the arched rain guard, the step. */
function doorway(m: MeshBuilder, X: At, s: number, c: number): void {
  const [y0, y1] = [DOOR_Y[0], DOOR_Y[1]], h = DOOR.w / 2, a = c - h, b = c + h, w = 0.045;
  paints(m, X, s, "seal", [box(a - 0.008, a + w, y0 - 0.008, y1 + 0.008), box(b - w, b + 0.008, y0 - 0.008, y1 + 0.008), box(a + w, b - w, y0 - 0.008, y0 + w), box(a + w, b - w, y1 - w, y1 + 0.008), box(c - 0.03, c + 0.03, y0 + w, y1 - w)], -0.012);
  paints(m, X, s, "steelBright", [box(a - 0.05, a - 0.012, y0, y1 + 0.045), box(b + 0.012, b + 0.05, y0, y1 + 0.045), box(a - 0.012, b + 0.012, y1 + 0.012, y1 + 0.045)], 0.006);
  // the panel joints either side of the doorway
  paints(m, X, s, "seamPale", [box(a - 0.12, a - 0.113, BODY.B + 0.01, EDGE - 0.005), box(b + 0.113, b + 0.12, BODY.B + 0.01, EDGE - 0.005)], 0.003);
  arch(m, X, s, a - 0.05, b + 0.05, 3.185, 3.285, 6);
  const [x0, x1] = [Math.min(X(a - 0.05), X(b + 0.05)), Math.max(X(a - 0.05), X(b + 0.05))];
  block(m, "steelBright", x0, x1, 1.165, 1.21, ...side(s, 1.4, 1.5));
}
/** An arched rain guard standing off the side. */
function arch(m: MeshBuilder, X: At, s: number, a: number, b: number, y0: number, y1: number, n: number): void {
  const at = (k: number): Pt => { const u = k / n; return [a + (b - a) * u, y0 + (y1 - y0) * Math.sqrt(Math.max(0, 1 - Math.abs(2 * u - 1) ** 2.4))]; };
  for (let k = 0; k < n; k++) {
    const p = at(k), q = at(k + 1), z = (v: number, off: number): number => s * (edgeAt(HALF, v) + off), t = 0.022;
    const quad = (u0: Vec3, u1: Vec3, u2: Vec3, u3: Vec3, normal: Vec3): void => m.facets("steelBright", [u0, u1, u2, u0, u2, u3], normal);
    const P = (r: Pt, dy: number, off: number): Vec3 => [X(r[0]), r[1] + dy, z(r[1] + dy, off)];
    quad(P(p, 0, 0.035), P(q, 0, 0.035), P(q, t, 0.035), P(p, t, 0.035), [0, 0, s]);
    quad(P(p, t, 0.035), P(q, t, 0.035), P(q, t, -0.002), P(p, t, -0.002), [0, 1, 0]);
    quad(P(p, 0, 0.035), P(q, 0, 0.035), P(q, 0, -0.002), P(p, 0, -0.002), [0, -1, 0]);
  }
  for (const k of [0, n]) {
    const p = at(k), z = (v: number, off: number): number => s * (edgeAt(HALF, v) + off), x = X(p[0]), v = p[1] + 0.022;
    m.facets("steelBright", [[x, p[1], z(p[1], -0.002)], [x, p[1], z(p[1], 0.035)], [x, v, z(v, 0.035)], [x, p[1], z(p[1], -0.002)], [x, v, z(v, 0.035)], [x, v, z(v, -0.002)]], [Math.sign(x - X((a + b) / 2)), 0, 0]);
  }
}

function sidePaint(m: MeshBuilder, X: At, e: number, s: number, car: Emu800Car, prefix: string, digits: string, length: number): void {
  const c = CARS[car], from = car === "ed" ? JOIN : 0;
  m.scope("doors", () => { for (const d of c.doors) doorway(m, X, s, d); });
  m.scope("hoppers", () => {
    // the opening upper pane in its pale frame
    for (const i of c.hoppers) {
      const [a, b] = c.windows[i]!, y = PANE_Y[0] + 0.425, t = 0.03;
      paints(m, X, s, "steelBright", [box(a + 0.02, b - 0.02, y, y + 0.045), box(a + 0.02, a + 0.02 + t, y + 0.045, PANE_Y[1] - 0.1), box(b - 0.02 - t, b - 0.02, y + 0.045, PANE_Y[1] - 0.1), box(a + 0.12, b - 0.12, PANE_Y[1] - 0.05, PANE_Y[1] - 0.02)], 0.0165);
      paints(m, X, s, "steelBright", [[[a + 0.02, PANE_Y[1] - 0.1], [a + 0.05, PANE_Y[1] - 0.1], [a + 0.12, PANE_Y[1] - 0.05], [a + 0.12, PANE_Y[1] - 0.02]], [[b - 0.05, PANE_Y[1] - 0.1], [b - 0.02, PANE_Y[1] - 0.1], [b - 0.12, PANE_Y[1] - 0.02], [b - 0.12, PANE_Y[1] - 0.05]]], 0.0165);
    }
  });
  // the lavatory's small pane is frosted
  if (car === "ep") m.scope("lavatory", () => { const [a, b] = c.windows[5]!; paint(m, X, s, "frostedGlass", rounded(a + 0.03, b - 0.03, LAVATORY_Y[0] + 0.03, LAVATORY_Y[1] - 0.03, 0.1), 0.0165); });
  m.scope("waist", () => {
    let cut: ReadonlyArray<Pt> = [[from + 0.004, length - 0.004]];
    const holes = [...c.doors.map((d): Pt => [d - DOOR.w / 2 - 0.05, d + DOOR.w / 2 + 0.05]), ...(car === "ed" ? [[CREW[0] - 0.06, CREW[1] + 0.06] as Pt] : [])];
    for (const h of holes) cut = cut.flatMap((q): Pt[] => (h[0] > q[0] && h[1] < q[1] ? [[q[0], h[0]], [h[1], q[1]]] : [q]));
    for (const q of cut) {
      paint(m, X, s, "stripeBlue", box(q[0], q[1], WAIST[0], WAIST[1]), 0.0035);
      paint(m, X, s, "stripeYellow", box(q[0], q[1], WAIST[1], WAIST[2]), 0.0035);
      paint(m, X, s, "seamPale", box(q[0], q[1], 2.03, 2.038), 0.003);
    }
  });
  m.scope("roof edge", () => paint(m, X, s, "yellow", box(from + 0.002, length - 0.002, EDGE, BODY.S - 0.001), 0.003));
  m.scope("emblem", () => read(m, X, e, s, "markBlue", EMBLEM, c.emblem, 1.56));
  m.scope("number", () => carNumber(m, X, e, s, prefix, digits, c.emblem));
  m.scope("displays", () => {
    for (const d of c.displays) { paint(m, X, s, "gasket", box(d - 0.24, d + 0.24, 3.12, 3.275), 0.004); paint(m, X, s, "display", box(d - 0.215, d + 0.215, 3.142, 3.253), 0.007); }
    for (const y of [3.09, 3.13, 3.17]) paint(m, X, s, "slot", box(c.speaker - 0.05, c.speaker + 0.05, y, y + 0.018), 0.004);
  });
  m.scope("small lettering", () => {
    // the car's data: series, weight, places
    const rows: ReadonlyArray<string> = ["800", car === "ed" ? "39.59" : car === "ep" ? "41.14" : car === "ema" ? "39.47" : "39.79", "50"];
    rows.forEach((t, i) => read(m, X, e, s, "ink", centred(t, 0.04, 0.026, 0.012, 0.007), c.data, 1.34 - i * 0.065));
    read(m, X, e, s, "ink", strip(disc(0, 0, 0.05, 0.05, 11), 0.009), c.classMark, 1.27);
    read(m, X, e, s, "ink", centred("2", 0.05, 0.034, 0, 0.009), c.classMark, 1.245);
  });
  if (car === "ed") {
    m.scope("signs", () => {
      // the wheelchair, pram and bicycle signs beside the doors, white on blue
      for (const d of c.doors) {
        const at = d - DOOR.w / 2 - 0.25;
        read(m, X, e, s, "signBlue", [box(-0.1, 0.1, -0.1, 0.1)], at, 2.45);
        read(m, X, e, s, "white", [disc(0.01, -0.035, 0.036, 0.036, 8), box(-0.03, 0.012, 0, 0.065)], at, 2.45, 0.008);
      }
    });
    m.scope("cab window", () => {
      const back = (p: readonly Pt[]): Pt[] => p.filter((q) => q[0] > 3);
      const cutAt = (p: readonly Pt[], y0: number, y1: number): Pt[] => [[JOIN, y0], ...back(p), [JOIN, y1]];
      paint(m, X, s, "gasket", cutAt(CAB_WINDOW, 2.29, 3.114), 0.004);
      paint(m, X, s, "cabGlass", cutAt(CAB_PANE, 2.312, 3.092), 0.0075);
      // the sliding pane's frame
      paints(m, X, s, "gasket", strip([[2.64, 2.33], [2.64, 3.075]], 0.028), 0.014);
      paints(m, X, s, "steelBright", [box(2.68, 3.15, 3.05, 3.064), box(2.68, 3.15, 2.335, 2.345), box(3.155, 3.163, 2.36, 3.04)], 0.014);
    });
    m.scope("crew door", () => {
      const [d0, d1, y0, y1] = CREW, w = 0.014;
      paints(m, X, s, "seam", [box(d0 - w, d0, y0, y1), box(d1, d1 + w, y0, y1), box(d0 - w, d1 + w, y1, y1 + w), box(d0 - w, d1 + w, y0 - w, y0)], 0.003);
      paints(m, X, s, "steelBright", [box(d0 - 0.05, d0 - w, y0, y1 + 0.045), box(d1 + w, d1 + 0.05, y0, y1 + 0.045), box(d0 - w, d1 + w, y1 + w, y1 + 0.045)], 0.005);
      paint(m, X, s, "gasket", rounded(3.6, 3.93, 2.34, 3.04, 0.08), 0.0045);
      paint(m, X, s, "glass", rounded(3.632, 3.898, 2.372, 3.008, 0.055), 0.009);
      paint(m, X, s, "slot", box(3.6, 3.91, 1.335, 1.425), 0.0045);
      for (const y of [1.355, 1.385]) paint(m, X, s, "steelBright", box(3.61, 3.9, y, y + 0.014), 0.008);
      paints(m, X, s, "handle", strip(disc(3.555, 1.945, 0.07, 0.085, 11).slice(0, 10), 0.016), 0.012);
      arch(m, X, s, d0 - 0.05, d1 + 0.05, 3.2, 3.29, 5);
      block(m, "steelBright", Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), 1.185, 1.228, ...side(s, 1.4, 1.5));
      for (const d of [d0 - 0.075, d1 + 0.075]) {
        const z = (y: number): number => edgeAt(HALF, y) + 0.045;
        m.rod("rail", [X(d), 1.36, s * z(1.36)], [X(d), 2.62, s * z(2.62)], 0.014, 6);
        for (const y of [1.37, 2.61]) m.rod("rail", [X(d), y, s * (z(y) - 0.06)], [X(d), y, s * z(y)], 0.012, 5);
      }
      paint(m, X, s, "seamPale", box(4.3, 4.307, BODY.B + 0.01, EDGE - 0.005), 0.003);
    });
    // a sleeve behind the joint of nose and body
    paint(m, X, s, "seam", box(JOIN - 0.05, JOIN + 0.05, BODY.B + 0.01, 3.44), -0.008);
  }
}

// ---------------------------------------------------------------------------
// the roof

/** The sections of the air conditioner's shell along it: from its front end, crown, half widths at the eaves and the crown. */
const HOOD: ReadonlyArray<readonly [number, number, number, number]> = [[0, 3.62, 1.02, 0.98], [0.3, 3.95, 1.06, 0.78], [0.92, 3.95, 1.06, 0.78], [0.921, 3.9, 1.03, 0.72], [3.32, 3.9, 1.03, 0.72], [3.85, 3.64, 0.98, 0.92]];
function cooler(m: MeshBuilder, X: At, d0: number): void {
  const foot = 3.5, eaves = 3.6;
  const ring = (q: readonly [number, number, number, number]): Ring => [[-q[2], foot], [q[2], foot], [q[2], eaves], [q[3], q[1]], [-q[3], q[1]], [-q[2], eaves]];
  m.scope("shell", () => {
    for (let i = 0; i + 1 < HOOD.length; i++) {
      const a = HOOD[i]!, b = HOOD[i + 1]!, xa = X(d0 + a[0]), xb = X(d0 + b[0]), mat = i < 2 ? "coolerHood" : "coolerCase";
      // the step between hood and case is the hood's own end
      if (b[0] - a[0] < 0.01) { m.sweep("coolerHood", "x", ring(a), Math.min(xa, xb), ring(a), Math.max(xa, xb), true); continue; }
      const ends = i === 0 || i === HOOD.length - 2;
      if (xa < xb) m.sweep(mat, "x", ring(a), xa, ring(b), xb, ends); else m.sweep(mat, "x", ring(b), xb, ring(a), xa, ends);
    }
  });
  for (const s of [1, -1]) m.scope("panels", () => {
    // on the case's leaning flank: along it, up it
    const lay = (mat: string, u0: number, u1: number, v0: number, v1: number, off: number): void => {
      const at = (u: number, v: number): Vec3 => [X(d0 + u), eaves + (3.9 - eaves) * v + off * 0.72, s * (1.03 - 0.31 * v + off * 0.7)];
      m.facets(mat, [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v0), at(u1, v1), at(u0, v1)], [0, 0.72, 0.7 * s]);
    };
    lay("coolerFrame", 0.98, 2.42, 0.06, 0.95, 0.006);
    lay("mesh", 1.04, 2.36, 0.13, 0.88, 0.01);
    for (let k = 1; k < 9; k++) lay("meshPale", 1.04 + k * 0.147, 1.052 + k * 0.147, 0.13, 0.88, 0.013);
    for (const v of [0.31, 0.5, 0.69]) lay("meshPale", 1.04, 2.36, v, v + 0.035, 0.0145);
    lay("coolerLid", 2.48, 3.28, 0.06, 0.95, 0.006);
    lay("slot", 3.03, 3.2, 0.12, 0.42, 0.01);
    for (const u of [0.35, 1.3, 2.3, 3.3]) { const x = X(d0 + u); block(m, "coolerFrame", x - 0.05, x + 0.05, 3.48, 3.645, ...side(s, 1.0, 1.1)); }
  });
}
const plan = (a: number, b: number, w: number): Ring => [[a, w], [b, w], [b, -w], [a, -w]];
/** A post insulator from y0 to y1, its sheds closed below. */
function post(m: MeshBuilder, x: number, z: number, y0: number, y1: number, r = 0.075): void {
  m.prism("insulator", ngon(8, r * 0.6, 0, x, z), y0, y1, true);
  const n = 4, h = (y1 - y0) / n;
  for (let i = 0; i < n; i++) {
    const q = ngon(8, r, Math.PI / 8, x, z), y = y0 + h * (i + 0.5);
    m.cap("insulator", q, y - 0.016, false);
    m.prism("insulator", q, y - 0.016, y + 0.016);
  }
}
/** The single-arm pantograph on four posts, its knee toward the unit's cab. */
export function drawPantograph(m: MeshBuilder, x: number, roofY: number, raised: boolean, h: number): void {
  const baseY = roofY + 0.24;
  m.scope("insulators", () => { for (const dx of [-0.5, 0.5]) for (const z of [-0.45, 0.45]) post(m, x + dx, z, roofY - 0.1, baseY); });
  singleArm(m, { xc: x, roofY, baseY, h, raised, ownInsulators: true });
}
/** The high-voltage gear at the pantograph car's far end: the louvred box, the vacuum breaker and the arresters behind the pantograph. */
function highVoltage(m: MeshBuilder, X: At): void {
  const C = BODY.C, span = (a: number, b: number): Pt => [Math.min(X(a), X(b)), Math.max(X(a), X(b))];
  m.scope("louvred box", () => {
    const [a, b] = span(19.0, 19.55), w = 0.6;
    block(m, "caseDark", a, b, C - 0.07, C + 0.42, -w, w);
    for (const s of [1, -1]) for (let k = 0; k < 6; k++) { const y = C + 0.05 + k * 0.058, z = s * (w + 0.004); m.facets("caseLid", [[a + 0.04, y, z], [b - 0.04, y, z], [b - 0.04, y + 0.022, z], [a + 0.04, y, z], [b - 0.04, y + 0.022, z], [a + 0.04, y + 0.022, z]], [0, 0, s]); }
  });
  m.scope("breaker", () => {
    m.prism("coolerCase", plan(...span(18.3, 18.8), 0.42), C - 0.05, C + 0.07);
    for (const z of [0.22, -0.22]) { post(m, X(18.55), z, C + 0.06, C + 0.34, 0.12); }
    m.rod("coolerFrame", [X(18.55), C + 0.37, -0.34], [X(18.55), C + 0.37, 0.34], 0.055, 8);
  });
  m.scope("arresters", () => { for (const z of [0.55, -0.55]) post(m, X(18.05), z, C - 0.12, C + 0.36, 0.07); });
  m.scope("leads", () => {
    const run = (p: ReadonlyArray<Vec3>): void => { for (let i = 0; i + 1 < p.length; i++) m.rod("copper", p[i]!, p[i + 1]!, 0.016, 5); };
    run([[X(17.45), C + 0.22, 0.4], [X(17.75), C + 0.33, 0.48], [X(18.05), C + 0.36, 0.55], [X(18.55), C + 0.38, 0.32]]);
    run([[X(18.55), C + 0.38, -0.32], [X(18.05), C + 0.36, -0.55]]);
    run([[X(18.55), C + 0.38, 0], [X(18.8), C + 0.42, 0], [X(19.1), C + 0.4, 0]]);
  });
}
function roof(m: MeshBuilder, X: At, car: Emu800Car, length: number): void {
  const c = CARS[car], from = car === "ed" ? JOIN : 0, C = BODY.C;
  c.coolers.forEach((d, i) => m.scope(`air conditioner ${i + 1}`, () => cooler(m, X, d)));
  m.scope("gutter", () => {
    // the grey gutter over the yellow band
    for (const s of [1, -1]) paint(m, X, s, "gutter", box(from + 0.004, length - 0.004, BODY.S - 0.012, BODY.S + 0.03), 0.007);
  });
  if (car === "ep") m.scope("high voltage", () => highVoltage(m, X));
  if (car === "ed") m.scope("aerial", () => {
    const [a, b] = [Math.min(X(2.35), X(2.8)), Math.max(X(2.35), X(2.8))];
    m.prism("coolerCase", plan(a, b, 0.36), C - 0.06, C + 0.05);
    m.loft("wiper", plan(a + 0.12, a + 0.33, 0.11), C + 0.05, plan(a + 0.15, a + 0.3, 0.08), C + 0.16);
  });
}

// ---------------------------------------------------------------------------
// under the floor

const HEM = BODY.B - 0.006;
/** A case from d0 to d1 hung at the hem: lids with locks, the inverter's two pale covers, or an open ladder of steps. */
function equipment(m: MeshBuilder, X: At, d0: number, d1: number, y0: number, kind: Kind): void {
  const x0 = Math.min(X(d0), X(d1)), x1 = Math.max(X(d0), X(d1)), hw = 1.3, L = x1 - x0;
  if (kind === "ladder") {
    for (const s of [1, -1]) {
      for (const x of [x0, x1]) block(m, "caseGrey", x - 0.015, x + 0.015, y0, HEM, ...side(s, 1.24, 1.32));
      for (const y of [y0, y0 + 0.26]) block(m, "caseGrey", x0 + 0.015, x1 - 0.015, y, y + 0.03, ...side(s, 1.24, 1.32));
    }
    return;
  }
  const inverter = kind === "inverter", top = inverter ? HEM - 0.22 : HEM;
  if (inverter) block(m, "caseDark", x0 + 0.05, x1 - 0.05, top, HEM, -0.88, 0.88);
  const q: Ring = [[-hw + 0.05, y0], [hw - 0.05, y0], [hw, y0 + 0.05], [hw, top], [-hw, top], [-hw, y0 + 0.05]];
  m.sweep(inverter ? "casePale" : "caseGrey", "x", q, x0, q, x1);
  for (const s of [1, -1]) {
    const face = (mt: string, u0: number, u1: number, v0: number, v1: number, off: number): void => {
      const z = s * (hw + off);
      m.facets(mt, [[u0, v0, z], [u1, v0, z], [u1, v1, z], [u0, v0, z], [u1, v1, z], [u0, v1, z]], [0, 0, s]);
    };
    const n = kind === "plain" ? 1 : 2, w = L / n;
    for (let i = 0; i < n; i++) {
      const a = x0 + i * w + 0.03, b = x0 + (i + 1) * w - 0.03;
      block(m, inverter ? "casePale" : "caseLid", a, b, y0 + 0.09, top - 0.05, ...side(s, hw - 0.02, hw + 0.016));
      for (const x of [a + 0.07, b - 0.07]) for (const y of [y0 + 0.13, top - 0.12]) face("slot", x - 0.016, x + 0.016, y - 0.02, y + 0.02, 0.02);
      if (n > 1) face("warning", (a + b) / 2 - 0.04, (a + b) / 2 + 0.04, y0 + 0.17, y0 + 0.24, 0.02);
    }
  }
}
function underfloor(m: MeshBuilder, X: At, car: Emu800Car, length: number): void {
  const c = CARS[car], front = car === "ed" ? JOIN : 0;
  const bar = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  const a = c.trucks[0] + 1.75, b = c.trucks[1] - 1.75;
  bar("under", a, b, 0.6, HEM - 0.004, -0.9, 0.9);
  for (const s of [1, -1]) {
    const p = side(s, 1.12, 1.22), q = side(s, 0.95, 1.05);
    bar("under", front + 0.05, length - 0.05, 0.92, HEM + 0.001, p[0], p[1]);
    bar("caseDark", a, b, 0.74, 0.82, q[0], q[1]);
  }
  c.cases.forEach((k) => equipment(m, X, k[0], k[1], k[2], k[3]));
  for (const t of c.tanks) {
    const x = X(t[0]), r = t[1], y = HEM - r - 0.1, o = ngon(10, r, 0, x, y), i = ngon(10, r * 0.7, 0, x, y);
    for (const s of [1, -1]) {
      extrude(m, "caseGrey", "z", o, side(s, 0.6, 1.18));
      if (s > 0) m.sweep("caseLid", "z", o, 1.18, i, 1.25); else m.sweep("caseLid", "z", i, -1.25, o, -1.18);
      for (const dx of [-r * 0.6, r * 0.6]) block(m, "under", x + dx - 0.02, x + dx + 0.02, y, HEM, ...side(s, 0.75, 1.15));
    }
  }
}

/** The end walls' fittings: the black shields that keep passengers from the gap on their steel hinges, the rain pipes and steps. */
function endWalls(m: MeshBuilder, X: At, ends: ReadonlyArray<Pt>): void {
  m.scope("gap shields", () => {
    for (const q of ends) for (const s of [1, -1]) {
      const at = (a: number, b: number): Pt => { const [u, v] = [X(q[0] + q[1] * a), X(q[0] + q[1] * b)]; return [Math.min(u, v), Math.max(u, v)]; };
      for (const y of [[2.06, 2.38], [1.38, 1.7]]) {
        block(m, "shield", ...at(0.05, 0.215), y[0]!, y[1]!, ...side(s, 1.34, 1.385));
        block(m, "steelBright", ...at(0, 0.055), y[0]! - 0.03, y[1]! + 0.03, ...side(s, 1.3, 1.4));
      }
      m.rod("steelSide", [X(q[0] + q[1] * 0.04), 1.06, s * 1.24], [X(q[0] + q[1] * 0.04), 3.3, s * 1.22], 0.03, 6);
      for (const y of [2.55, 2.8, 3.05]) block(m, "steelBright", ...at(0, 0.06), y, y + 0.022, ...side(s, 1.02, 1.2));
    }
  });
}

/** All a car carries besides the kit's own body: XB the place of d behind its body's front end. */
export function carFittings(m: MeshBuilder, XB: At, car: Emu800Car, digits: string, bodyLength: number): void {
  const end = car === "ed", from = end ? JOIN : 0, length = bodyLength + from;
  const X: At = (d) => XB(d - from), e = Math.sign(XB(0) - XB(1));
  const prefix = car === "ed" ? "45ED" : car === "ep" ? "50EP" : car === "ema" ? "50EMA" : "50EMB";
  m.scope("side paint", () => { for (const s of [1, -1]) m.scope(s > 0 ? "right" : "left", () => sidePaint(m, X, e, s, car, prefix, digits, length)); });
  m.scope("roof", () => roof(m, X, car, length));
  m.scope("underfloor", () => underfloor(m, X, car, length));
  endWalls(m, X, end ? [[length, 1]] : [[0, -1], [length, 1]]);
}

// ---------------------------------------------------------------------------
// the ND-741 bogie, from its photographs square on: a level beam high over the axles, dropped between
// them to a deep bolster plate, axle boxes in conical rubber springs under inverted-U hangers, the
// long yaw damper from the plate to the body's bracket, the air spring under the body, plate wheels

export const BOGIE = { half: 1.15, r: 0.43 } as const;
const polygon = (m: MeshBuilder, mat: string, p: readonly Pt[], z: number, s: number): void => {
  const out: Vec3[] = [];
  for (let i = 1; i + 1 < p.length; i++) for (const q of [p[0]!, p[i]!, p[i + 1]!]) out.push([q[0], q[1], z]);
  m.facets(mat, out, [0, 0, s]);
};

/** The bogie about xc, a motor car's (ND-741M) with the deep plate its motors hang on or a trailer's (ND-741T) without; the dampers point to -x. */
export function drawBogie(m: MeshBuilder, xc: number, motor: boolean): void {
  const N = 18, half = BOGIE.half, r = BOGIE.r, ay = r * Math.cos(Math.PI / N);
  for (const dx of [-half, half]) m.scope("wheelset", () => {
    const x = xc + dx, axle = ngon(8, 0.08, 0, x, ay);
    m.sweep("steel", "z", axle, -0.9, axle, 0.9);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, r, 0, x, ay), side(s, 0.665, 0.8)); // eighteen sides stand on a flat unturned; the tread over the game's rails, not the real 1,067 mm
      polygon(m, "wheelPlate", disc(x, ay, r * 0.84, r * 0.84, 14), s * 0.804, s);
    }
  });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const z = side(s, 0.82, 1.0);
      for (const e of [-1, 1]) {
        const top: readonly Pt[] = [[0, 0.74], [0.5, 0.78], [0.8, 0.86], [1.58, 0.86]], low: readonly Pt[] = [[0, 0.52], [0.42, 0.54], [0.76, 0.69], [1.58, 0.71]];
        for (let i = 0; i < 3; i++) {
          const q: Ring = [[xc + e * low[i]![0], low[i]![1]], [xc + e * low[i + 1]![0], low[i + 1]![1]], [xc + e * top[i + 1]![0], top[i + 1]![1]], [xc + e * top[i]![0], top[i]![1]]];
          extrude(m, "bogieFrame", "z", e > 0 ? q : q.slice().reverse(), z);
        }
        const x = xc + e * half;
        m.scope("axle box", () => {
          extrude(m, "bogieFrame", "z", ngon(10, 0.17, 0, x, ay), side(s, 0.79, 1.02));
          extrude(m, "bogieCap", "z", ngon(10, 0.105, 0, x, ay), side(s, 1.02, 1.07));
          // the hanger's inverted U over the box, on the beam's face
          for (const dx of [-0.062, 0.062]) block(m, "bogieLight", x + dx - 0.022, x + dx + 0.022, 0.56, 0.78, ...side(s, 0.99, 1.045));
          block(m, "bogieLight", x - 0.084, x + 0.084, 0.78, 0.82, ...side(s, 0.99, 1.045));
          // the box's arms and the conical springs either side, under the beam
          block(m, "bogieFrame", x - 0.39, x + 0.39, 0.29, 0.36, ...side(s, 0.82, 0.99));
          for (const dx of [-0.29, 0.29]) {
            const wide = ngon(6, 0.125, 0, x + dx, s * 0.9), slim = ngon(6, 0.078, 0, x + dx, s * 0.9);
            m.prism("rubberSpring", slim, 0.36, 0.5, false);
            m.cap("bogieLight", wide, 0.5, false);
            m.prism("bogieLight", wide, 0.5, 0.71, false);
          }
        });
        // the brake's block hanger inside the wheel
        block(m, "caseDark", xc + e * (half - 0.58) - 0.06, xc + e * (half - 0.58) + 0.06, 0.3, 0.56, ...side(s, 0.45, 0.8));
      }
      m.scope("bolster plate", () => {
        if (motor) {
          extrude(m, "bogieLight", "z", [[xc - 0.5, 0.18], [xc - 0.36, 0.18], [xc - 0.2, 0.3], [xc + 0.2, 0.3], [xc + 0.36, 0.18], [xc + 0.5, 0.18], [xc + 0.5, 0.44], [xc + 0.36, 0.62], [xc - 0.36, 0.62], [xc - 0.5, 0.44]], side(s, 0.98, 1.03));
          for (const q of [[-0.43, 0.24], [-0.43, 0.38], [-0.31, 0.29], [0.43, 0.24], [0.43, 0.38], [0.31, 0.29]]) polygon(m, "bogieFrame", disc(xc + q[0]!, q[1]!, 0.028, 0.028, 6), s * 1.034, s);
        }
        extrude(m, "bogieFrame", "z", [[xc - 0.34, 0.6], [xc + 0.4, 0.6], [xc + 0.4, 0.74], [xc + 0.28, 0.82], [xc - 0.2, 0.82], [xc - 0.34, 0.74]], side(s, 1.0, 1.08));
      });
      m.scope("yaw damper", () => {
        m.rod("damper", [xc - 0.12, 0.69, s * 1.13], [xc - 0.52, 0.69, s * 1.13], 0.058, 8);
        m.rod("bogieCap", [xc - 0.52, 0.69, s * 1.13], [xc - 0.86, 0.69, s * 1.13], 0.044, 8);
        block(m, "bogieLight", xc - 0.13, xc + 0.02, 0.62, 0.76, ...side(s, 1.06, 1.18));
        // the brake pipe's drop to the plate's foot
        block(m, "bogieLight", xc - 0.56, xc - 0.45, 0.16, 0.56, ...side(s, 0.86, 0.93));
      });
      m.scope("air spring", () => {
        const at = (q: number): Ring => ngon(10, q, 0, xc, s * 0.9);
        m.cap("rubberSpring", at(0.2), 0.76, false);
        m.loft("rubberSpring", at(0.2), 0.76, at(0.33), 0.86, false);
        m.loft("rubberSpring", at(0.33), 0.86, at(0.33), 0.95, false);
        m.cap("spring", at(0.34), 0.95, false);
        m.prism("spring", at(0.34), 0.95, HEM);
      });
    }
    for (const x of [-0.28, 0.28]) block(m, "bogieFrame", xc + x - 0.11, xc + x + 0.11, 0.42, 0.68, -0.83, 0.83);
  });
  if (motor) m.scope("drive", () => { for (const e of [-1, 1]) { const c = ngon(6, 0.21, 0, xc + e * (half - 0.38), 0.44); m.sweep("caseDark", "z", c, -0.45, c, 0.45); } });
}

/** The brackets from the body down to the yaw dampers, and the stops over the beam's other half, on the body; x the bogies' centres. */
export function bogieBrackets(m: MeshBuilder, xs: readonly number[]): void {
  m.scope("bogie brackets", () => {
    for (const c of xs) for (const s of [1, -1]) {
      const x = c - 0.93;
      extrude(m, "bogieLight", "z", [[x - 0.045, 0.6], [x + 0.045, 0.6], [x + 0.15, HEM], [x - 0.12, HEM]], side(s, 1.09, 1.2));
      extrude(m, "bogieLight", "z", [[c + 0.55, 0.88], [c + 0.72, 0.88], [c + 0.79, HEM], [c + 0.48, HEM]], side(s, 1.02, 1.2));
    }
  });
}
