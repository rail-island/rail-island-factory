// The 10-22 tender of the JNR C62 (jnrC62.ts): the smooth welded tank with its slanted foot, the coal space standing
// over the lower water deck at the back, the white line along the top that steps down with it, and two three-axle
// cast trucks (jnrC62Motion.ts). Photographs of C62 1, 2 and 3 (assets/jnr-c62/SOURCES.md).

import type { Vec3 } from "./meshCore.ts";
import { across } from "./inDhrBParts.ts";
import { C62, onSide, pad, pipe, seam, sheet, turned } from "./jnrC62Parts.ts";
import type { Pt, Steam } from "./steamParts.ts";

const T = { x0: 0.3, x1: 8.12, half: 1.42, foot: 1.24, side: 1.4, top: 3.14, deck: 2.84, step: 6.86, stepEnd: 7.06 };

/** The heap: stations along the coal space with the coal's height at its middle, quarter and edge. */
const HEAP: ReadonlyArray<ReadonlyArray<number>> = [
  [0.52, 3.1, 3.05, 2.98], [1.1, 3.42, 3.3, 3.1], [1.9, 3.36, 3.38, 3.06], [2.8, 3.5, 3.3, 3.1], [3.7, 3.38, 3.36, 3.04], [4.6, 3.44, 3.26, 3.08], [5.5, 3.3, 3.28, 3.02], [6.3, 3.06, 3.02, 2.94],
];

function tank(t: Steam): void {
  const m = t.m;
  m.scope("tank", () => {
    // sides through the profile that drops to the water deck, over the slanted foot
    const out: Pt[] = [[T.x0, T.side], [T.x0, T.top], [T.step, T.top], [T.stepEnd, T.deck], [T.x1, T.deck], [T.x1, T.side]];
    const pieces: Pt[][] = [
      [[T.x0, T.side], [T.x1, T.side], [T.x1, T.deck], [T.x0, T.deck]],
      [[T.x0, T.deck], [T.stepEnd, T.deck], [T.step, T.top], [T.x0, T.top]],
    ];
    for (const s of [-1, 1]) {
      sheet(t, "tank", s, pieces, [out], T.half - 0.03, T.half);
      // the slanted foot
      const foot: Vec3[] = [[t.X(T.x0), T.side, s * T.half], [t.X(T.x1), T.side, s * T.half], [t.X(T.x1), T.foot, s * 1.24], [t.X(T.x0), T.foot, s * 1.24]];
      m.facets("tank", [foot[0]!, foot[1]!, foot[2]!, foot[0]!, foot[2]!, foot[3]!], [0, -0.8, s]);
      for (const x of [2.2, 4.3, 6.0]) seam(t, "seam", s, [x, T.side + 0.01], [x, 3.05], T.half + 0.003, 0.012);
      // the white edge along the top
      t.sideBox("lining", s, T.x0, T.step, T.top - 0.01, T.top + 0.045, T.half - 0.035, T.half + 0.012);
      t.sideBox("lining", s, T.stepEnd, T.x1, T.deck - 0.01, T.deck + 0.045, T.half - 0.035, T.half + 0.012);
      const [a, b, c, d]: Pt[] = [[T.step, T.top + 0.045], [T.stepEnd, T.deck + 0.045], [T.stepEnd, T.deck - 0.01], [T.step, T.top - 0.01]];
      sheet(t, "lining", s, [[a!, b!, c!, d!]], [[a!, b!, c!, d!]], T.half - 0.035, T.half + 0.012);
    }
    const end: Pt[] = [[-1.24, T.foot], [1.24, T.foot], [T.half - 0.03, T.side], [T.half - 0.03, T.deck], [-(T.half - 0.03), T.deck], [-(T.half - 0.03), T.side]];
    across(t, "tank", end, T.x0 + 0.02, T.x1 - 0.005);
  });
  m.scope("coal space", () => {
    // its front and rear walls, the boards standing over the tank's front, the round lid of the pusher behind the heap
    t.box("tank", T.x0, T.x0 + 0.05, T.side, 3.32, -1.39, 1.39);
    t.box("tank", 6.72, 6.78, T.deck, 3.12, -1.39, 1.39);
    for (const s of [-1, 1]) pad(t, "tank", s, T.x0 + 0.05, 1.5, 3.12, 3.32, 1.33, 1.375);
    turned(t, "castLight", 0, 3.02, [[6.32, 0.28], [6.36, 0.33], [6.98, 0.33], [7.02, 0.28]], 12);
    // lockers over the gangway
    for (const s of [-1, 1]) pad(t, "cast", s, T.x0 + 0.05, 0.86, 3.05, 3.26, 0.82, 1.32);
  });
  m.scope("coal", () => {
    const zs = [-1.39, -0.72, 0, 0.72, 1.39];
    const row = (h: ReadonlyArray<number>, k: number): Vec3[] => {
      const j = k % 2 === 0 ? 0.05 : -0.05;
      const ys = [h[3]!, h[2]! + j, h[1]!, h[2]! - j, h[3]!];
      return zs.map((z, i): Vec3 => [t.X(h[0]! + (i % 2 === 0 ? 0 : 0.18)), ys[i]!, z]);
    };
    for (let k = 0; k + 1 < HEAP.length; k++) {
      const [a, b] = [row(HEAP[k]!, k), row(HEAP[k + 1]!, k + 1)];
      for (let i = 0; i < 4; i++) m.facets("coal", k % 2 === i % 2 ? [a[i]!, a[i + 1]!, b[i + 1]!, a[i]!, b[i + 1]!, b[i]!] : [a[i]!, a[i + 1]!, b[i]!, a[i + 1]!, b[i + 1]!, b[i]!], [0, 1, 0]);
    }
  });
  m.scope("water deck", () => {
    // the filler lids, the vents, the hand rail round the back
    for (const z of [-0.62, 0.62]) {
      t.cylY("cast", 7.55, z, T.deck, T.deck + 0.12, 0.25, 12);
      t.box("castLight", 7.52, 7.58, T.deck + 0.115, T.deck + 0.145, z - 0.27, z + 0.27);
    }
    t.cylY("cast", 7.2, 0, T.deck, T.deck + 0.2, 0.06, 8);
    for (const s of [-1, 1]) pipe(t, "handrail", onSide(s, [[8.02, T.deck, 1.2], [8.02, T.deck + 0.22, 1.2], [8.02, T.deck + 0.22, 0.45], [8.02, T.deck, 0.45]]), 0.015, 4);
  });
}

function under(t: Steam): void {
  const m = t.m;
  m.scope("tender frame", () => {
    t.box("frame", T.x0, 8.05, 0.92, T.foot - 0.002, -1.08, 1.08);
    for (const s of [-1, 1]) {
      // the brake and heating pipes along the tank's foot, with their hangers
      pipe(t, "pipe", onSide(s, [[0.4, 1.12, 1.24], [8.0, 1.12, 1.24]]), 0.03, 4);
      pipe(t, "pipe", onSide(s, [[0.4, 1.0, 1.16], [4.0, 1.0, 1.16], [4.2, 0.92, 1.16], [7.9, 0.92, 1.16]]), 0.022, 4);
      for (const x of [0.9, 2.5, 4.1, 5.7, 7.3]) pad(t, "cast", s, x, x + 0.04, 0.95, 1.24, 1.06, 1.27);
      // the front step under the gangway
      for (const x of [0.32, 0.62]) t.sideBox("cast", s, x, x + 0.03, 0.42, 1.24, 1.26, 1.3);
      for (const y of [0.42, 0.8]) t.sideBox("castLight", s, 0.3, 0.68, y, y + 0.03, 1.16, 1.38);
      // rear steps, the ladder's rail up the corner
      t.sideBox("cast", s, 8.02, 8.06, 0.42, 1.0, 1.2, 1.24);
      for (const y of [0.42, 0.76]) t.sideBox("castLight", s, 7.92, 8.18, y, y + 0.03, 1.12, 1.38);
      pipe(t, "handrail", onSide(s, [[T.x1 - 0.06, 1.5, T.half], [T.x1 - 0.06, 1.55, T.half + 0.045], [T.x1 - 0.06, 2.55, T.half + 0.045], [T.x1 - 0.06, 2.6, T.half]]), 0.014, 4);
    }
    // a water drum and the brake cylinder between the trucks
    turned(t, "castGloss", -0.7, 0.72, [[3.92, 0.08], [3.94, 0.18], [4.46, 0.18], [4.48, 0.08]], 12);
    turned(t, "castGloss", 0.7, 0.72, [[3.92, 0.08], [3.94, 0.18], [4.46, 0.18], [4.48, 0.08]], 12);
    t.box("cast", 0, T.x0, 0.8, 1.0, -0.15, 0.15);
  });
  m.scope("rear end", () => {
    t.box("beam", 8.05, 8.17, 0.8, 1.2, -1.4, 1.4);
    const y = C62.coupler, L = C62.tender;
    t.box("knuckle", 7.9, L - 0.18, y - 0.09, y + 0.09, -0.12, 0.12);
    t.box("knuckle", L - 0.18, L, y - 0.17, y + 0.17, -0.06, 0.2);
    t.box("knuckle", L - 0.13, L - 0.02, y - 0.13, y + 0.13, -0.2, -0.06);
    pipe(t, "handrail", [[8.2, 1.05, 1.22], [8.24, 1.07, 1.1], [8.24, 1.07, 0], [8.24, 1.03, -0.06]], 0.013, 5);
    pipe(t, "hose", [[8.17, 1.0, -0.4], [8.27, 0.98, -0.4], [8.3, 0.7, -0.38], [8.26, 0.48, -0.34]], 0.032, 6);
    // the ladder, the lamp over its bracket, the number, the red marker lamps
    for (const z of [0.72, 1.06]) t.box("handrail", 8.17, 8.19, 1.2, T.deck + 0.12, z - 0.013, z + 0.013);
    for (let k = 0; k < 5; k++) t.box("handrail", 8.17, 8.187, 1.42 + k * 0.32, 1.445 + k * 0.32, 0.72, 1.06);
    for (const h of [1.3, 2.7]) for (const z of [0.72, 1.06]) t.box("handrail", 8.1, 8.18, h, h + 0.02, z - 0.012, z + 0.012);
    t.box("cast", 7.98, 8.2, T.deck, T.deck + 0.05, -0.12, 0.12);
    turned(t, "lampBody", 0, T.deck + 0.2, [[7.98, 0.08], [8.0, 0.13], [8.17, 0.145], [8.2, 0.145]], 14);
    turned(t, "lampHead", 0, T.deck + 0.2, [[8.19, 0.12], [8.205, 0.12], [8.215, 0.05]], 14);
    t.box("brass", 8.1, 8.128, 2.2, 2.42, -0.31, 0.31);
    t.endPlate(-1, 8.128, 2.25, C62.number, 0.12);
    for (const s of [-1, 1]) {
      t.cylX("cast", 8.16, 8.22, s * 1.12, 1.03, 0.09, 12);
      turned(t, "marker", s * 1.12, 1.03, [[8.219, 0.066], [8.235, 0.06], [8.25, 0.03]], 10);
    }
  });
}

/** The tender's body; its trucks are the running gear's. */
export function drawC62Tender(t: Steam): void {
  tank(t);
  under(t);
}
