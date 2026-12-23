// The RegioFox's cars behind the cab (cd847Nose.ts): the windows' and the door's places, the lettering, the
// roof's coolers, tanks, exhaust and aerials, the bogies, from the photographs in assets/cd-847/SOURCES.md.
// d metres run back from the coupling plane of the car's own cab, y up from the rail, z out from the centre line.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText } from "./strokeFont.ts";
import { crownPane, type SliceBody } from "./sliceBody.ts";
import { block, side } from "./vehicleParts.ts";
import { extrude } from "./dieselParts.ts";
import { bars, CD_MARK, CD_STROKE } from "./cd844Nose.ts";
import { word } from "./cd844Car.ts";
import { BODY, cabClass, JOIN } from "./cd847Nose.ts";

type At = (d: number) => number;

/** The joint between the cars, the end of a car's body ahead of it. */
export const JOINT = 44.465 / 2;
export const CAR_END = JOINT - 0.25;
/** Side paint by height: the skirt's top, the navy line, the white cant line's foot. */
export const PAINT = { skirt: 1.008, line: [1.59, 1.71], cant: 2.95 } as const;
/** The high windows over the engine, both sides of both cars; the high one at the joint. */
export const HIGH: readonly Pt[] = [[4.339, 5.788], [6.187, 7.663], [8.049, 9.525], [9.914, 10.588]];
export const REAR: readonly Pt[] = [[20.125, 21.549]];
/** The low windows: three and a narrow one; on the right side of the first-class car one, the toilet's and two narrow ones. */
export const LOW: readonly Pt[] = [[13.612, 15.084], [15.479, 16.917], [17.287, 18.749], [19.11, 19.764]];
export const LOW_TOILET: readonly Pt[] = [[13.604, 15.071], [18.114, 18.767], [19.108, 19.691]];
export const TOILET: readonly Pt[] = [[16.025, 17.238]];
export const HIGH_Y: Pt = [1.893, 2.778];
export const LOW_Y: Pt = [1.28, 2.149];
export const REAR_Y: Pt = [1.772, 2.63];
export const TOILET_Y: Pt = [2.338, 2.594];
/** The one double door a side; its sill, head and the leaves' windows. */
export const DOOR: Pt = [11.704, 13.258];
export const DOOR_Y = [0.6, 2.93, 1.43, 2.5] as const;
/** The motor bogie's pivot, 17.04 m ahead of the joint; its and the Jacobs bogie's half wheelbase, the wheels' radius. */
export const PIVOT = 5.19;
const MOTOR_HALF = 1.2, JOINT_HALF = 1.45, R = 0.39;

// ---------------------------------------------------------------------------
// the sides

const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
const fan = (p: readonly Pt[]): Pt[] => { const out: Pt[] = []; for (let i = 1; i + 1 < p.length; i++) out.push(p[0]!, p[i]!, p[i + 1]!); return out; };
/** Half width of the upright side at height y. */
const wall = (y: number): number => (y <= BODY.Y ? BODY.W : BODY.W * (1 - ((1 - BODY.lean) * (y - BODY.Y)) / (BODY.S - BODY.Y)));

function sidePaint(m: MeshBuilder, X: At, e: number, s: number, first: boolean): void {
  /** Triangles [d, y] laid on the side. */
  const lay = (mat: string, tris: readonly Pt[], proud = 0.004): void => m.facets(mat, tris.map((p): Vec3 => [X(p[0]), p[1], s * (wall(p[1]) + proud)]), [0, 0, s]);
  /** Triangles [u, v] read from the left, whose left end as read stands at d. */
  const read = (mat: string, tris: readonly Pt[], d: number, y: number, proud = 0.005): void => lay(mat, tris.map((t): Pt => [d - s * e * t[0], y + t[1]]), proud);
  /** The end of the span d0..d1 where reading begins. */
  const start = (d0: number, d1: number): number => (s * e > 0 ? d1 : d0);
  m.scope("low window margins", () => {
    // the sky blue round the low windows' foot in the white
    const t = 0.055, tris: Pt[] = [];
    const cut = first && s * e > 0 ? LOW_TOILET : LOW;
    for (const [a, c] of cut) {
      const y0 = LOW_Y[0] - t, y1 = PAINT.line[0], k = 0.05;
      tris.push(...fan(rect(a - t, a + 0.02, y0 + k, y1)), ...fan(rect(c - 0.02, c + t, y0 + k, y1)), ...fan([[a - t, y0 + k], [a - t + k, y0], [c + t - k, y0], [c + t, y0 + k]]));
    }
    lay("sky", tris, 0.003);
  });
  if (first) m.scope("company", () => {
    // nearer the cab on the right side
    const d = s * e > 0 ? 8.2 : 7.6;
    read("navy", bars(CD_MARK.map((p) => p.map((q): Pt => [0.25 + q[0] * 1.05, 0.15 + q[1] * 1.05])), CD_STROKE * 1.1), d, 1.185);
    read("navy", word("Cesk\u00e9 dr\u00e1hy", 0.185, 0.024, 1.1).tris, d - s * e * 0.62, 1.255);
  });
  else m.scope("name", () => {
    // "Regio" in light blue with the fox's ears over the R, "Fox" in navy
    const d = start(6.1, 7.72), a = word("Regio", 0.22, 0.036, 1.2), b = word("Fox", 0.27, 0.046, 1.25);
    read("nameBlue", a.tris, d - s * e * 0.06, 1.24);
    read("nameBlue", [[0.0, 0.33], [0.05, 0.235], [0.12, 0.235], [0.12, 0.235], [0.19, 0.235], [0.24, 0.33]], d, 1.24, 0.007);
    read("navy", b.tris, d - s * e * (0.06 + a.width + 0.06), 1.235);
  });
  if (first) m.scope("first class", () => lay("yellow", fan(rect(JOIN + 0.05, 6.95, 2.868, 2.946))));
  m.scope("seams", () => {
    lay("seam", fan(rect(JOIN - 0.012, JOIN + 0.012, 1.02, BODY.S)), 0.005);
    // the socket flaps low on the white, the skirt's covers
    for (const [a, c, y0, y1] of [[4.03, 4.27, 1.56, 1.72]] as const) lay("seam", bars([rect(a, c, y0, y1)], 0.008, true), 0.005);
    for (const d of [7.9, 9.4, 10.9, 14.0 - 0.3, 15.9, 17.4, 18.9]) lay("groove", fan(rect(d - 0.005, d + 0.005, 0.53, 0.99)));
  });
  m.scope("data", () => {
    // the signs for wheels and heads by the door, the emergency plate, the data on the skirt
    for (const d of [10.86, 11.16]) lay("navy", [...fan(rect(d - 0.05, d + 0.05, 1.33, 1.42)), ...fan([[d - 0.1, 1.44], [d + 0.1, 1.44], [d, 1.54]])]);
    lay("couplerRed", fan(rect(14.02, 14.17, 1.09, 1.17)));
    for (const d of [4.2, 6.3, 20.6, 21.5]) lay("navy", fan(rect(d, d + 0.14, 1.05, 1.066)));
    read("logoWhite", strokeText("95 54 5", 0, 0, 0.09, 0.052, 0.016, false, 0.014), start(14.05, 15.7), 0.77);
    for (const [d, w] of [[16.25, 0.16], [16.6, 0.3], [17.15, 0.14], [17.6, 0.42], [18.25, 0.2]] as const) for (const y of [0.79, 0.83]) lay("logoWhite", fan(rect(d, d + w, y, y + 0.018)));
  });
  m.scope("door plates", () => {
    // the class and the signs on the leaves under their windows, white-framed
    const mid = (DOOR[0] + DOOR[1]) / 2;
    for (const c of [mid - 0.39, mid + 0.39]) {
      const fore = c < mid;
      lay("logoWhite", fan(rect(c - 0.115, c + 0.115, 1.03, 1.29)), 0.034);
      lay("navy", fan(rect(c - 0.1, c + 0.1, 1.045, 1.275)), 0.037);
      // the leaf toward the cab: its class; the other the second class or the bicycle's
      if (fore || first) read("logoWhite", strokeText(fore && first ? "1" : "2", 0, 0, 0.17, 0.09, 0.01, false, 0.03), c + s * e * 0.045, 1.075, 0.04);
      else read("logoWhite", bars([[[0, 0.03], [0.03, 0], [0.06, 0.03], [0.03, 0.06], [0, 0.03]], [[0.11, 0.03], [0.14, 0], [0.17, 0.03], [0.14, 0.06], [0.11, 0.03]], [[0.03, 0.04], [0.06, 0.12], [0.12, 0.12], [0.14, 0.04]]], 0.014), c + s * e * 0.085, 1.095, 0.04);
      lay("logoWhite", bars([rect(c - 0.06, c + 0.06, 0.8, 0.93)], 0.014, true), 0.034);
      lay("logoWhite", fan(rect(c - 0.045, c + 0.045, 2.6, 2.625)), 0.034);
    }
  });
  m.scope("mirror camera", () => {
    // the rear-view camera's pod under the cant line
    const z = side(s, wall(2.94), wall(2.94) + 0.035);
    block(m, "slot", Math.min(X(7.76), X(7.94)), Math.max(X(7.76), X(7.94)), 2.89, 2.985, z[0], z[1]);
  });
  m.scope("seam bracket", () => {
    // the navy bracket carrying the body over the bogie's pivot
    const at = (p: Pt): [number, number] => [X(p[0]), p[1]];
    const ring = ([[4.62, 1.006], [5.52, 1.006], [5.42, 0.915], [4.72, 0.915]] as Pt[]).map(at);
    extrude(m, "white", "z", e > 0 ? ring.map((_, i) => ring[ring.length - 1 - i]!) : ring, side(s, 1.3, 1.408));
  });
}

// ---------------------------------------------------------------------------
// the roof

/** The roof deck's height the equipment stands on. */
const DECK = BODY.C;

function roof(m: MeshBuilder, XB: At, b: SliceBody, X: At, first: boolean): void {
  const lo = (a: number, c: number): number => Math.min(X(a), X(c)), hi = (a: number, c: number): number => Math.max(X(a), X(c));
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, lo(d0, d1), hi(d0, d1), y0, y1, z0, z1);
  const rod = (mat: string, p: ReadonlyArray<Vec3>, r: number, n = 8): void => { for (let i = 0; i + 1 < p.length; i++) m.rod(mat, [X(p[i]![0]), p[i]![1], p[i]![2]], [X(p[i + 1]![0]), p[i + 1]![1], p[i + 1]![2]], r, n); };
  /** A cylinder lying along the car with domed ends and its bands. */
  const tank = (d0: number, d1: number, y: number, z: number, r: number, bands: readonly number[]): void => {
    const ring = (q: number): Ring => ngon(10, q, 0, z, y), a = lo(d0, d1), c = hi(d0, d1), k = r * 0.35;
    m.sweep("roofBlue", "x", ring(r * 0.6), a, ring(r), a + k);
    m.sweep("roofBlue", "x", ring(r), a + k, ring(r), c - k, false);
    m.sweep("roofBlue", "x", ring(r), c - k, ring(r * 0.6), c);
    for (const d of bands) m.sweep("pipeWhite", "x", ring(r + 0.008), X(d) - 0.018, ring(r + 0.008), X(d) + 0.018, false);
  };
  /** A housing with sloped flanks and ends: half widths at its foot and head. */
  const housing = (d0: number, d1: number, y1: number, w0: number, w1: number, f0: number, f1: number): void => {
    const y0 = DECK - 0.05, ring = (w: number, y: number): Vec3[] => [[0, y, -w], [0, y, w]];
    const foot = ring(w0, y0), head = ring(w1, y1), p = (d: number, q: Vec3): Vec3 => [X(d), q[1], q[2]], e = Math.sign(X(0) - X(1));
    const quad = (a: Vec3, c: Vec3, g: Vec3, h: Vec3, n: Vec3): void => m.facets("roofBlue", [a, c, g, a, g, h], n);
    quad(p(d0 + f0, head[0]!), p(d0 + f0, head[1]!), p(d1 - f1, head[1]!), p(d1 - f1, head[0]!), [0, 1, 0]);
    for (const i of [0, 1]) quad(p(d0, foot[i]!), p(d1, foot[i]!), p(d1 - f1, head[i]!), p(d0 + f0, head[i]!), [0, 0.3, i === 0 ? -1 : 1]);
    quad(p(d0, foot[0]!), p(d0, foot[1]!), p(d0 + f0, head[1]!), p(d0 + f0, head[0]!), [e, 0.2, 0]);
    quad(p(d1, foot[0]!), p(d1, foot[1]!), p(d1 - f1, head[1]!), p(d1 - f1, head[0]!), [-e, 0.2, 0]);
  };
  /** A panel on a housing's flank between heights ya..yb. */
  const flank = (mat: string, s: number, d0: number, d1: number, ya: number, yb: number, y1: number, w0: number, w1: number, inset: number, proud: number): void => {
    const y0 = DECK - 0.05, z = (y: number): number => w0 + ((w1 - w0) * (y - y0)) / (y1 - y0) + proud;
    const p: Vec3[] = [[X(d0 + inset), ya, s * z(ya)], [X(d1 - inset), ya, s * z(ya)], [X(d1), yb, s * z(yb)], [X(d0), yb, s * z(yb)]];
    m.facets(mat, [p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!], [0, 0.3, s]);
  };
  /** A raised panel of louvres on a cover's top. */
  const louvres = (d0: number, d1: number, y: number, hw: number): void => {
    cube("roofRib", d0, d1, y - 0.02, y + 0.03, -hw, hw);
    const n = 4, w = (d1 - d0 - 0.08) / n;
    for (let k = 0; k < n; k++) cube("roofBlue", d0 + 0.06 + k * w, d0 + 0.02 + (k + 1) * w, y + 0.02, y + 0.045, -hw + 0.05, hw - 0.05);
  };
  /** An aerial: a foot, a post and the flat disc on it. */
  const aerial = (d: number, z: number, y: number, r: number): void => {
    m.prism("roofBlue", ngon(8, 0.11, 0, X(d), z), DECK - 0.03, DECK + 0.05);
    m.prism("roofBlue", ngon(8, 0.045, 0, X(d), z), DECK + 0.05, y - 0.05);
    m.loft("roofBlue", ngon(12, 0.07, 0, X(d), z), y - 0.11, ngon(12, r, 0, X(d), z), y - 0.045, false);
    m.prism("discGrey", ngon(12, r, 0, X(d), z), y - 0.045, y);
  };
  m.scope("roof lines", () => {
    for (const s of [1, -1]) {
      crownPane(m, b, XB, s, "groove", [1.95, CAR_END - JOIN - 0.02], [1.262, 1.276], 0.004);
      for (const d of [11.8, 16.4]) crownPane(m, b, XB, s, "groove", [d - JOIN - 0.007, d - JOIN + 0.007], [0.0, 1.25], 0.004);
      crownPane(m, b, XB, s, "seam", [0.0, 0.022], [1.1, 1.378], 0.004);
    }
  });
  m.scope("cab box", () => {
    // the low box behind the hood's crest with its louvres
    housing(4.62, 5.45, 4.02, 0.74, 0.68, 0.0, 0.1);
    for (let k = 0; k < 4; k++) cube("slot", 4.74 + k * 0.15, 4.81 + k * 0.15, 4.01, 4.026, -0.5, 0.5);
    for (const s of [1, -1]) flank("groove", s, 4.75, 5.3, 3.72, 3.92, 4.02, 0.74, 0.68, 0, 0.006);
  });
  m.scope("air tanks", () => {
    // a blue tank with white bands on its tray at each side, the ducts between them
    for (const s of [1, -1]) {
      tank(5.55, 6.62, 3.79, s * 0.9, 0.18, [5.78, 6.4]);
      cube("roofRib", 5.5, 6.7, DECK - 0.09, DECK + 0.02, ...side(s, 0.7, 1.12));
      rod("pipeWhite", [[5.55, 3.86, s * 0.9], [5.47, 3.75, s * 0.98], [5.62, 3.6, s * 1.08], [6.05, 3.585, s * 1.1]], 0.018, 5);
    }
    housing(5.4, 6.85, 3.95, 0.62, 0.56, 0.05, 0.0);
    cube("discGrey", 5.6, 6.1, 3.945, 3.965, -0.4, 0.4);
  });
  m.scope("engine cooler", () => {
    // the cooler's long housing with sloped flanks: the grey intake ahead, the black mouth behind, louvred panels on its raised head
    housing(6.75, 8.45, 4.05, 1.08, 0.86, 0.12, 0.0);
    housing(8.4, 10.05, 4.09, 1.08, 0.84, 0.0, 0.34);
    for (const s of [1, -1]) {
      flank("coolerG", s, 6.98, 7.36, 3.62, 3.93, 4.05, 1.08, 0.86, 0.02, 0.006);
      for (let k = 0; k < 4; k++) flank("roofRib", s, 6.98, 7.36, 3.66 + k * 0.075, 3.685 + k * 0.075, 4.05, 1.08, 0.86, 0, 0.01);
      flank("groove", s, 7.55, 8.3, 3.6, 3.97, 4.05, 1.08, 0.86, 0, 0.005);
      flank("roofBlue", s, 7.57, 8.28, 3.62, 3.95, 4.05, 1.08, 0.86, 0, 0.009);
      flank("slot", s, 8.6, 9.5, 3.62, 3.94, 4.09, 1.08, 0.84, 0.12, 0.006);
      flank("coolerG", s, 8.6, 9.5, 3.945, 3.99, 4.09, 1.08, 0.84, 0, 0.008);
      // the lifting eyes along the head's edge
      for (const d of [7.05, 7.9, 8.7, 9.45]) cube("roofRib", d - 0.03, d + 0.03, 4.0, 4.12, ...side(s, 0.8, 0.84));
    }
    louvres(7.15, 8.05, 4.05, 0.5);
    louvres(8.65, 9.45, 4.09, 0.5);
    cube("roofRib", 8.32, 8.4, 4.03, 4.1, -0.8, 0.8);
  });
  m.scope("exhaust", () => {
    // the silver exhaust: its open end by the cooler, the pipe along the roof on two stands, down into the deck
    const z = -0.6;
    rod("exhaustPipe", [[10.12, 4.06, z], [10.14, 3.94, z], [10.32, 3.85, z], [10.66, 3.83, z], [11.33, 3.83, z], [11.53, 3.76, z], [11.62, 3.54, z]], 0.052, 8);
    m.prism("slot", ngon(10, 0.04, 0, X(10.12), z), 4.055, 4.066);
    for (const d of [10.62, 11.2]) for (const k of [-0.07, 0.07]) rod("exhaustPipe", [[d, 3.8, z + k], [d, DECK - 0.03, z + k * 1.6]], 0.014, 5);
    m.prism("roofRib", ngon(10, 0.1, 0, X(11.62), z), DECK - 0.03, DECK + 0.03);
    m.emit("smoke", [X(10.12), 4.08, z], 0.05);
  });
  m.scope("aerials", () => {
    // the engine room's vent, then the flat round aerials along the low floor
    m.prism("roofBlue", ngon(12, 0.13, 0, X(12.28), 0), DECK - 0.03, 3.98);
    m.loft("roofBlue", ngon(12, 0.13, 0, X(12.28), 0), 3.98, ngon(12, 0.2, 0, X(12.28), 0), 4.03, false);
    m.prism("roofBlue", ngon(12, 0.2, 0, X(12.28), 0), 4.03, 4.1);
    m.prism("slot", ngon(12, 0.13, 0, X(12.28), 0), 4.1, 4.112);
    for (const z of [0.48]) rod("roofBlue", [[12.72, DECK - 0.02, z], [12.72, 3.68, z], [12.86, 3.68, z], [12.86, DECK - 0.02, z]], 0.016, 5);
    aerial(16.7, 0.24, 3.94, 0.2);
    aerial(20.75, 0.1, 3.94, 0.2);
    if (!first) aerial(13.6, -0.3, 3.8, 0.12);
  });
  m.scope("saloon cooler", () => {
    // two low domes on a tray, then the twin cylinders in their frame
    cube("roofRib", 14.85, 16.15, DECK - 0.04, DECK + 0.03, -0.3, 0.3);
    for (const d of [15.15, 15.8]) { m.prism("roofBlue", ngon(10, 0.23, 0, X(d), 0), DECK + 0.03, DECK + 0.13, false); m.loft("roofBlue", ngon(10, 0.23, 0, X(d), 0), DECK + 0.13, ngon(10, 0.14, 0, X(d), 0), DECK + 0.18, true); }
    cube("roofRib", 17.75, 19.2, DECK - 0.04, DECK + 0.03, -0.44, 0.44);
    for (const z of [-0.21, 0.21]) tank(17.9, 19.05, 3.77, z, 0.16, [18.2, 18.75]);
    rod("roofBlue", [[17.82, DECK, 0.42], [17.82, 3.72, 0.42], [19.13, 3.72, 0.42], [19.13, DECK, 0.42]], 0.016, 5);
  });
}

// ---------------------------------------------------------------------------
// under the floor

function underfloor(m: MeshBuilder, X: At): void {
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  m.scope("underfloor", () => {
    // the power pack under the high floor, the shallow pan under the low one: their undersides show below the skirt
    const pan = (d0: number, d1: number, y: number): void => {
      const ring: Ring = [[-1.05, y], [1.05, y], [1.26, y + 0.1], [1.26, BODY.B + 0.004], [-1.26, BODY.B + 0.004], [-1.26, y + 0.1]];
      m.sweep("under", "x", ring, Math.min(X(d0), X(d1)), ring, Math.max(X(d0), X(d1)));
    };
    pan(7.1, 11.3, 0.3);
    // it ends ahead of the place where a car on its own keeps its inner bogie
    pan(11.6, 17.7, 0.36);
    for (const s of [1, -1]) {
      for (const [a, c] of [[7.35, 8.5], [8.75, 10.0], [10.2, 11.15]] as const) cube("underGrey", a, c, 0.38, 0.47, ...side(s, 1.17, 1.28));
      for (const [a, c] of [[12.0, 13.3], [13.9, 15.4], [15.8, 17.3]] as const) cube("underGrey", a, c, 0.42, 0.48, ...side(s, 1.17, 1.275));
      // the grey boxes ahead of the front wheels, their covers and plates
      cube("caseGrey", 2.77, 3.14, 0.62, 0.91, ...side(s, 0.98, 1.3));
      cube("bogieLight", 2.8, 2.96, 0.68, 0.86, ...side(s, 1.3, 1.315));
      cube("plateWhite", 2.84, 2.92, 0.73, 0.8, ...side(s, 1.315, 1.32));
    }
    // the floor over the bogies
    cube("under", JOIN + 0.02, 7.02, 1.01, 1.06, -1.38, 1.38);
    cube("under", 17.75, CAR_END - 0.02, 1.01, 1.06, -1.38, 1.38);
  });
}

/** All a car carries besides the kit's own body: XB the place of d behind its body's front end. */
export function carFittings(m: MeshBuilder, b: SliceBody, XB: At, rear: boolean): void {
  const X: At = (d) => XB(d - JOIN), e = Math.sign(XB(0) - XB(1));
  m.scope("side paint", () => { for (const s of [1, -1]) m.scope(s > 0 ? "right" : "left", () => sidePaint(m, X, e, s, !rear)); });
  m.scope("cab class", () => cabClass(m, X, !rear));
  m.scope("roof", () => roof(m, XB, b, X, !rear));
  underfloor(m, X);
}

// ---------------------------------------------------------------------------
// the bogies

function wheelset(m: MeshBuilder, x: number): void {
  const N = 20; // a corner of the wheel stands on the rail
  m.scope("wheelset", () => {
    const axle = ngon(8, 0.085, 0, x, R);
    m.sweep("steel", "z", axle, -1.0, axle, 1.0, false);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, R, 0, x, R), side(s, 0.665, 0.8));
      extrude(m, "wheelPlate", "z", ngon(12, R * 0.84, 0, x, R), side(s, 0.8, 0.818));
      extrude(m, "wheel", "z", ngon(8, 0.13, 0, x, R), side(s, 0.818, 0.86));
    }
  });
}

/**
 * A bogie at xc: one cranked frame dropped between the axles, an arm from its middle to each axle box and
 * on to a coil spring beyond it with an upright damper, the long dampers sloping up over the axles; the
 * joint's 2.90 m between its axles, with a bracket and air springs of each car, the motor bogie's 2.40 m.
 */
function bogie(m: MeshBuilder, xc: number, motor: boolean): void {
  const half = motor ? MOTOR_HALF : JOINT_HALF, ay = R * Math.cos(Math.PI / 20), top = 0.74;
  for (const k of [-1, 1]) wheelset(m, xc + k * half);
  const wound = (p: Array<[number, number]>, k: number): Array<[number, number]> => (k < 0 ? p : p.map((_, i): [number, number] => p[p.length - 1 - i]!));
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      for (const k of [-1, 1]) {
        const xa = xc + k * half, w = half - 0.62;
        // in convex parts: the dropped middle, the crank, the beam over the axle box
        const beam = (p: ReadonlyArray<readonly number[]>, z0: number, z1: number): void => extrude(m, "bogieFrame", "z", wound(p.map((q): [number, number] => [xc + k * q[0]!, q[1]!]), k), side(s, z0, z1));
        beam([[0, 0.55], [w - 0.02, 0.55], [w + 0.1, 0.32], [w - 0.05, 0.25], [0, 0.25]], 0.94, 1.12);
        beam([[w - 0.12, 0.46], [w + 0.3, top - 0.004], [w + 0.42, top - 0.15], [w + 0.08, 0.32]], 0.945, 1.115);
        beam([[w + 0.27, top], [half + 0.36, top], [half + 0.36, top - 0.13], [w + 0.33, top - 0.13]], 0.94, 1.12);
        // the axle box with its cover, the arm to the frame, the seat beyond it with the coil spring and the damper
        extrude(m, "bogieLight", "z", ngon(9, 0.165, 0, xa, ay), side(s, 0.87, 1.17));
        extrude(m, "damper", "z", ngon(8, 0.11, 0, xa, ay), side(s, 1.17, 1.2));
        const arm = (p: Array<[number, number]>): void => extrude(m, "bogieLight", "z", wound(p.map((q): [number, number] => [xa + k * q[0], q[1]]), k), side(s, 1.0, 1.13));
        arm([[-0.5, 0.52], [0, ay + 0.11], [0, 0.21], [-0.5, 0.4]]);
        arm([[0, ay + 0.11], [0.16, ay + 0.02], [0.48, 0.235], [0.48, 0.17], [0, 0.21]]);
        const xs = xa + k * 0.33;
        m.prism("caseDark", ngon(6, 0.075, 0, xs, s * 1.05), 0.22, top - 0.13, false);
        for (let i = 0; i < 4; i++) m.prism("bogieLight", ngon(7, 0.115, 0, xs, s * 1.05), 0.24 + i * 0.095, 0.29 + i * 0.095);
        m.rod("damper", [xs + k * 0.19, 0.2, s * 1.1], [xs + k * 0.19, 0.76, s * 1.1], 0.04, 6);
        block(m, "bogieFrame", Math.min(xs, xs + k * 0.24), Math.max(xs, xs + k * 0.24), top - 0.06, top + 0.012, ...side(s, 1.0, 1.15));
        // the long damper from the frame's end over the axle down to the body's bracket
        const xb = xc + k * (motor ? 0.1 : 0.62), y0 = motor ? 0.7 : 0.55;
        m.rod("damper", [xs + k * 0.05, 0.71, s * 1.22], [(xs + xb) / 2, (0.71 + y0) / 2, s * 1.22], 0.048, 6);
        m.rod("steel", [(xs + xb) / 2, (0.71 + y0) / 2, s * 1.22], [xb, y0, s * 1.22], 0.027, 5);
        block(m, "bogieLight", xs + k * 0.05 - 0.04, xs + k * 0.05 + 0.04, 0.66, 0.735, ...side(s, 1.12, 1.24));
        // the brake's calliper inside the wheel
        block(m, "caseDark", xa - k * 0.52 - 0.07, xa - k * 0.52 + 0.07, 0.26, 0.58, ...side(s, 0.58, 0.92));
        if (!motor) m.scope("car bracket", () => {
          // each car's own arm down beside the joint with the damper's lug, its air spring on the frame
          extrude(m, "bogieLight", "z", wound([[xc + k * 0.28, 1.005], [xc + k * 0.86, 1.005], [xc + k * 0.82, 0.82], [xc + k * 0.68, 0.5], [xc + k * 0.42, 0.5], [xc + k * 0.3, 0.8]], k), side(s, 1.14, 1.3));
          const at = (q: number): Ring => ngon(12, q, 0, xc + k * 0.42, s * 0.86);
          m.loft("rubberSpring", at(0.2), 0.55, at(0.25), 0.68, false);
          m.loft("rubberSpring", at(0.25), 0.68, at(0.2), 0.82, false);
          m.prism("steel", at(0.22), 0.82, 1.005);
        });
      }
      if (motor) {
        m.scope("air spring", () => {
          const at = (q: number): Ring => ngon(14, q, 0, xc, s * 1.04);
          m.loft("rubberSpring", at(0.22), 0.55, at(0.27), 0.68, false);
          m.loft("rubberSpring", at(0.27), 0.68, at(0.22), 0.8, false);
          m.prism("steel", at(0.24), 0.8, 1.005);
        });
        // the body's lug the dampers meet at
        block(m, "bogieLight", xc - 0.14, xc + 0.14, 0.6, 1.0, ...side(s, 1.13, 1.27));
      }
      block(m, "plateWhite", xc - 0.1, xc + 0.1, 0.37, 0.43, ...side(s, 1.12, 1.126));
    }
    for (const x of [-0.28, 0.28]) block(m, "bogieFrame", xc + x - 0.12, xc + x + 0.12, 0.33, 0.52, -0.94, 0.94);
    // the gear and the brake cylinders fill the frame, so that no daylight shows under the floor
    block(m, "caseDark", xc - half + 0.5, xc + half - 0.5, 0.53, 0.93, -0.6, 0.6);
  });
}
/** The bogies behind the cabs, and a lone car's own at its inner end. */
export function motorBogie(m: MeshBuilder, xc: number): void { bogie(m, xc, true); }
/** The Jacobs bogie under the joint. */
export function jointBogie(m: MeshBuilder, xc: number): void { bogie(m, xc, false); }
