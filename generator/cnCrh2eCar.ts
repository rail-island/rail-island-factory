// The first CRH2E's cars behind the nose (cnCrh2eNose.ts): the CRH2A's body, skirts, doors, bogies and gear
// (cnCrh2aCar.ts) with the sleeper train's own windows, louvres, lettering, roof and damper boxes. Measured
// with cameras fitted to the photographs (assets/cr-crh2e/SOURCES.md): the seat car on CRH2E-2122 and 2127
// (right side) and 2132 (left side), rectified on the body's surface and agreeing within 0.15 m; the sleeper
// on car 15 of CRH2E-2134, square to the camera, 0.02 m. An end car's d here is behind its tip, a sleeper's e
// behind the joint at its door.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { ARC, BODY, HEM, JOIN, K } from "./cnCrh2aNose.ts";
import { frame, hexie, joints, MID_BODY, paint, pantographGear, rect, skirts } from "./cnCrh2aCar.ts";
import { roofCover } from "./cnCrh2eNose.ts";
import { strokeText } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";

type At = (d: number) => number;
type Span = [number, number];

/** From behind the tip to the end car's body, and from the joint at the door to the sleeper's. */
const end = (a: number, b: number): Span => [a - JOIN, b - JOIN];
const mid = (a: number, b: number): Span => [MID_BODY + 0.25 - b, MID_BODY + 0.25 - a];

/** The seat car's passenger door, behind the crew door on the nose. */
export const END_DOOR: Span = end(8.53, 9.33);
/** Five large windows and a short one; the first batch has a narrow one more on its right side (CRH2E-2122). */
const LARGE: Span[] = Array.from({ length: 5 }, (_, i): Span => end(10.42 + 1.965 * i, 11.96 + 1.965 * i));
export const END_WINDOWS: { right: Span[]; left: Span[] } = { right: [...LARGE, end(20.25, 21.0), end(21.95, 22.57)], left: [...LARGE, end(20.25, 21.0)] };
/** The soft sleeper: one door, ten compartments' windows and a short one at the far end. */
export const MID_DOOR: Span = mid(0.4, 1.13);
export const MID_WINDOWS: Span[] = [...Array.from({ length: 10 }, (_, i): Span => mid(2.3 + 1.985 * i, 3.495 + 1.985 * i)), mid(22.0, 22.8)].reverse();

/** The louvres in the skirts. */
const END_VENTS = {
  right: [[8.3, 9.35], [9.7, 10.85], [11.2, 12.35], [12.85, 13.65], [13.8, 14.55], [18.5, 19.7]].map(([a, b]) => end(a!, b!)),
  left: [[8.55, 9.9], [13.15, 14.3], [14.65, 15.35], [15.55, 16.3], [16.6, 17.4], [17.6, 18.35], [18.7, 19.75]].map(([a, b]) => end(a!, b!)),
};
const MID_VENTS: readonly Span[] = [[5.85, 7.2], [11.55, 12.5], [12.78, 13.72], [16.33, 17.45], [17.87, 19.05]].map(([a, b]) => mid(a!, b!));
/** The skirts' upright joints. */
const END_JOINTS: readonly number[] = [9.53, 11.02, 12.6, 14.6, 16.45, 18.45, 23.95].map((d) => d - JOIN);
const MID_JOINTS: readonly number[] = [1.73, 5.66, 7.35, 8.8, 10.36, 11.17, 12.64, 14.08, 16.23, 17.66, 19.25, 23.25].map((e) => MID_BODY + 0.25 - e);
/** How far from the joint the panel over the skirt's end reaches, and how high. */
const STEP = 1.75, STEP_Y = 1.04;

const [FOOT, SEAM] = [HEM[3]![0], HEM[0]![0]];

function skirtMarks(m: MeshBuilder, X: At, s: number, isEnd: boolean, L: number, bogies: readonly number[]): void {
  const g = 0.25, a = isEnd ? 0 : STEP - g, b = L - (STEP - g);
  paint(m, X, s, "seam", rect(a, b, SEAM - 0.004, SEAM + 0.005), 0.004);
  for (const [p, q] of isEnd ? [[b, L]] : [[0, a], [b, L]]) {
    paint(m, X, s, "seam", rect(p!, q!, STEP_Y - 0.004, STEP_Y + 0.006), 0.004);
    paint(m, X, s, "slot", rect((p! + q!) / 2 - 0.1, (p! + q!) / 2 + 0.1, 0.45, 0.52), 0.004);
  }
  const vents = isEnd ? END_VENTS[s > 0 ? "right" : "left"] : MID_VENTS;
  for (const d of isEnd ? END_JOINTS : MID_JOINTS) {
    if (vents.some(([p, q]) => d > p - 0.02 && d < q + 0.02)) continue;
    const top = d < a + 0.02 || d > b - 0.02 ? STEP_Y - 0.004 : SEAM - 0.004;
    paint(m, X, s, "seam", rect(d - 0.006, d + 0.006, FOOT + 0.01, top), 0.004);
  }
  const n = Math.round(L / 0.55);
  for (let k = 0; k < n; k++) {
    const d = ((k + 0.5) * L) / n;
    if (d > a && d < b) paint(m, X, s, "slot", rect(d - 0.013, d + 0.013, 0.812, 0.836), 0.004);
    if (k % 2 === 0 && bogies.every((c) => Math.abs(d - c) > 2.1)) paint(m, X, s, "slot", rect(d - 0.013, d + 0.013, 0.348, 0.372), 0.004);
  }
  for (const [p, q] of vents) {
    paint(m, X, s, "slot", rect(p, q, 0.43, 0.7), 0.004);
    for (let k = 0; k < 6; k++) paint(m, X, s, "louvre", rect(p + 0.02, q - 0.02, 0.45 + k * 0.041, 0.468 + k * 0.041), 0.009);
  }
}

function sideFittings(m: MeshBuilder, X: At, s: number, isEnd: boolean, L: number, bogies: readonly number[], number: string): void {
  // +1 where the text runs to the rear as seen from outside
  const run = s * Math.sign(X(0) - X(1)) > 0 ? -1 : 1;
  m.scope("doors", () => {
    const [a, b] = isEnd ? END_DOOR : MID_DOOR, near = isEnd ? a + 0.05 : b - 0.05;
    paint(m, X, s, "seam", rect(a - 0.09, b + 0.09, 3.272, 3.288), 0.012);
    for (const [y0, y1] of [[1.74, 1.8], [1.5, 1.57]] as Pt[]) paint(m, X, s, "slot", rect(near - 0.012, near + 0.012, y0, y1), 0.012);
    // the hatch beside a sleeper's door
    if (!isEnd) { const [p, q] = mid(1.42, 1.82); frame(m, X, s, "seam", [p, q, 1.45, 1.67], 0.02, 0.006, -0.004, 0.006); }
  });
  m.scope("displays", () => {
    const [p, q] = isEnd ? end(10.65, 11.2) : mid(2.63, 3.18), [u, v] = isEnd ? end(10.4, 10.52) : mid(2.37, 2.5), dot = isEnd ? 14.95 - JOIN : MID_BODY + 0.25 - 12.85;
    paint(m, X, s, "display", rect(p, q, 3.02, 3.17), 0.005);
    paint(m, X, s, "doorLamp", rect(u, v, 3.04, 3.16), 0.005);
    paint(m, X, s, "slot", rect(dot - 0.03, dot + 0.03, 3.13, 3.18), 0.005);
  });
  m.scope("skirt marks", () => skirtMarks(m, X, s, isEnd, L, bogies));
  m.scope("marks", () => {
    // by each bogie the lifting point with its sign and strip, and a slot beside it
    for (const [d, w] of isEnd ? [[21.32 - JOIN, 1]] : [[MID_BODY + 0.25 - 4.31, 1], [MID_BODY + 0.25 - 20.65, -1]]) {
      paint(m, X, s, "slot", rect(d! - 0.07, d! + 0.07, 0.91, 1.05), 0.005);
      paint(m, X, s, "slot", rect(d! - 0.025, d! + 0.025, 1.1, 1.17), 0.005);
      const c = d! + 0.55 * w!;
      paint(m, X, s, "slot", rect(c - 0.15, c + 0.15, 1.01, 1.05), 0.005);
    }
    const put = (text: string, d: number, y: number, h: number): void => {
      const w = h * 0.5, len = text.length * w * 1.25 - w * 0.25, tris = strokeText(text, d - (run * len) / 2, y, h, w, w * 0.25, run < 0, h * 0.13);
      for (let i = 0; i < tris.length; i += 3) paint(m, X, s, "lettering", [tris[i]!, tris[i + 1]!, tris[i + 2]!], 0.006);
    };
    for (const d of isEnd ? [20.35 - JOIN] : [MID_BODY + 0.25 - 2.68, MID_BODY + 0.25 - 19.5]) put(number, d, 1.44, 0.11);
  });
  // the emblem stands toward the nose on both sides: it leads on the left and closes the line on the right
  if (isEnd) m.scope("side lettering", () => hexie(m, X, s, 17.2 - JOIN, 2.88, run < 0 ? 1.6 : -1.6));
}

/** The roof's height at half width z (drawn), on its own facets. */
const UP = [...ARC].reverse();
function crown(z: number): number {
  for (let i = 0; i + 1 < UP.length; i++) { const [p, q] = [UP[i]!, UP[i + 1]!]; if (z >= q[1] * K - 1e-9) return p[0] + ((p[1] * K - z) / (p[1] * K - q[1] * K)) * (q[0] - p[0]); }
  return BODY.C;
}

/** The two dark lines along the roof; the end car's run beside its equipment cover. */
function roof(m: MeshBuilder, X: At, isEnd: boolean, L: number): void {
  m.scope("roof lines", () => {
    const [z0, z1] = [0.7, 0.8], a = isEnd ? 9.25 - JOIN : 0.02, b = L - 0.02;
    for (const s of [1, -1]) {
      const v = (d: number, z: number): Vec3 => [X(d), crown(z) + 0.006, s * z];
      m.facets("roofLine", [v(a, z0), v(b, z0), v(b, z1), v(a, z0), v(b, z1), v(a, z1)], [0, 1, 0]);
    }
  });
  if (isEnd) roofCover(m, (d) => X(d - JOIN), crown);
}

/** Everything a body carries besides the kit's own; `number` the car's. */
export function carFittings(m: MeshBuilder, X: At, car: { end: boolean; length: number; trucks: readonly number[] }, number: string): void {
  const bogies = [...car.trucks].filter((d) => !car.end || d > 0).sort((a, b) => a - b);
  skirts(m, X, car.length, bogies, car.end);
  for (const s of [1, -1]) m.scope(s > 0 ? "right fittings" : "left fittings", () => sideFittings(m, X, s, car.end, car.length, bogies, number));
  m.scope("roof", () => roof(m, X, car.end, car.length));
  joints(m, X, car, false);
  // the long black damper boxes across each joint, each car's half of them
  m.scope("damper boxes", () => {
    for (const [d, w] of (car.end ? [[car.length, 1]] : [[0, -1], [car.length, 1]]) as Pt[]) for (const s of [1, -1]) {
      const [a, b] = [X(d - w * 0.33), X(d + w * 0.247)];
      block(m, "damperBox", Math.min(a, b), Math.max(a, b), 0.83, 1.05, ...side(s, 1.4, 1.65));
      const [p, q] = [X(d - w * 0.375), X(d - w * 0.33)];
      block(m, "damperBox", Math.min(p, q), Math.max(p, q), 0.885, 1.01, ...side(s, 1.4, 1.64));
    }
  });
}

/** The pantograph's gear with its middle x near the car's front joint, its knee toward it, and the car's two aerial domes behind. */
export function pantographGearFront(m: MeshBuilder, x: number, C: number): void {
  m.turned(x, () => pantographGear(m, x, C, false));
  domes(m, x, -1, C);
}
/** The same at the car's rear joint. */
export function pantographGearRear(m: MeshBuilder, x: number, C: number): void {
  pantographGear(m, x, C, false);
  domes(m, x, 1, C);
}
function domes(m: MeshBuilder, x: number, w: number, C: number): void {
  m.scope("domes", () => {
    for (const [dx, z] of [[6.3, -0.5], [13.9, 0.5]] as Pt[]) {
      const at = (r: number): ReturnType<typeof ngon> => ngon(12, r, 0, x + w * dx, w * z);
      m.loft("white", at(0.27), C - 0.1, at(0.25), C + 0.22, false);
      m.loft("white", at(0.25), C + 0.22, at(0.15), C + 0.38, false);
      m.loft("white", at(0.15), C + 0.38, at(0.05), C + 0.42, true);
    }
  });
}
