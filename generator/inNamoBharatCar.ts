// The Namo Bharat's cars behind the cab's seam (inNamoBharatNose.ts): the doors' and windows' places,
// the gutter, door lamps, displays and plates of the steel sides, the cab roof's hood, the black
// equipment on the roof, the pantograph's gear, the gear under the floor and the bogies
// (docs/models/india-trains.md). Doors, windows, joints and the roof's groups are read through the
// cameras fitted to the front photographs and off the platform photograph by the doors' pitch
// (7.17 m); what stands under the floor and the bogies' centres are only partly seen there. Body d
// runs from the steel body's front end: the seam of an end car, 0.25 m behind an intermediate car's
// coupling plane.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { smooth } from "./noseChart.ts";
import { extrude } from "./dieselParts.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { BODY, CHART, JOIN } from "./inNamoBharatNose.ts";

type At = (d: number) => number;

/** The steel side's half width by height, hem to gutter. */
const SIDE: readonly Pt[] = [[BODY.B, BODY.W * BODY.wl], [BODY.A, BODY.W * BODY.wa], [BODY.Y, BODY.W], [BODY.S, BODY.W * BODY.lean]];
const zAt = (y: number): number => edgeAt(SIDE, y);

/** A rectangle painted on side s of the body between the waist and the gutter. */
function mark(m: MeshBuilder, X: At, s: number, mat: string, d0: number, d1: number, y0: number, y1: number, proud = 0.005): void {
  const at = (d: number, y: number): Vec3 => [X(d), y, s * (zAt(y) + proud)];
  m.facets(mat, [at(d0, y0), at(d1, y0), at(d1, y1), at(d0, y0), at(d1, y1), at(d0, y1)], [0, 0, s]);
}

// ---------------------------------------------------------------------------
// layout (body d)

const PITCH = 7.17, DOOR_W = 1.42;
export const DOOR_Y: Pt = [1.1, 3.3];
/** The paint along the side: the red line under the dark window band. */
export const LINE: Pt = [1.87, 1.98];
export const BAND_TOP = 3.17;
const END_CENTRES: readonly number[] = [4.87, 4.87 + PITCH, 4.87 + 2 * PITCH].map((d) => d - JOIN);
const MID_CENTRES: readonly number[] = [-1, 0, 1].map((k) => 10.75 + k * PITCH);
const doorAt = (c: number): Pt => [Math.round((c - DOOR_W / 2) * 1e4) / 1e4, Math.round((c + DOOR_W / 2) * 1e4) / 1e4];
export const END_DOORS: readonly Pt[] = END_CENTRES.map(doorAt);
export const MID_DOORS: readonly Pt[] = MID_CENTRES.map(doorAt);
/** Two wide panes between two doors, one narrower between the last door and the car's end. */
const bays = (cs: readonly number[]): Pt[] => cs.slice(1).flatMap((_, i): Pt[] => { const c = cs[i]!; return [[c + 1.45, c + 3.42], [c + PITCH - 3.42, c + PITCH - 1.45]]; });
export const END_WINDOWS: readonly Pt[] = [...bays(END_CENTRES), [END_CENTRES[2]! + 1.2, END_CENTRES[2]! + 2.55]];
export const MID_WINDOWS: readonly Pt[] = [[MID_CENTRES[0]! - 2.9, MID_CENTRES[0]! - 1.4], ...bays(MID_CENTRES), [MID_CENTRES[2]! + 1.4, MID_CENTRES[2]! + 2.9]];

// ---------------------------------------------------------------------------
// the sides

function sides(m: MeshBuilder, X: At, end: boolean, length: number): void {
  const centres = end ? END_CENTRES : MID_CENTRES;
  for (const s of [1, -1]) {
    m.scope("gutter", () => {
      // the rail along the roof's edge and the joint under it
      const [x0, x1] = [Math.min(X(end ? 0.11 : 0.02), X(length - 0.02)), Math.max(X(end ? 0.11 : 0.02), X(length - 0.02))], z = zAt(BODY.S);
      block(m, "gutter", x0, x1, BODY.S - 0.035, BODY.S + 0.02, ...side(s, z - 0.05, z + 0.03));
      mark(m, X, s, "slot", 0.02, length - 0.02, BODY.S - 0.055, BODY.S - 0.036, 0.004);
      // the marker lamp's box where the gutter begins at the seam
      if (end) block(m, "gutter", Math.min(X(0.015), X(0.1)), Math.max(X(0.015), X(0.1)), BODY.S - 0.12, BODY.S + 0.05, ...side(s, z - 0.06, z + 0.06));
    });
    m.scope("door lamps", () => {
      for (const c of centres) {
        mark(m, X, s, "slot", c - 0.11, c + 0.11, 3.395, 3.45);
        mark(m, X, s, "amber", c - 0.09, c + 0.09, 3.405, 3.44, 0.008);
      }
    });
    m.scope("displays", () => {
      // the destination beside the first and the last bay's door, the emblem's plate before it
      for (const c of end ? [centres[0]! + 2.45] : [centres[0]! + 2.45, centres[2]! - 2.45]) {
        mark(m, X, s, "slot", c - 0.42, c + 0.42, 3.255, 3.43);
        mark(m, X, s, "sideDisplay", c - 0.39, c + 0.39, 3.275, 3.41, 0.008);
        mark(m, X, s, "amber", c - 0.36, c - 0.22, 3.315, 3.375, 0.011);
        mark(m, X, s, "amber", c - 0.08, c + 0.2, 3.315, 3.375, 0.011);
        mark(m, X, s, "plate", c - 0.86, c - 0.7, 3.25, 3.42);
      }
    });
    m.scope("panel joints", () => {
      for (const c of centres) for (const d of [c - DOOR_W / 2 - 0.62, c + DOOR_W / 2 + 0.62]) if (d > 0.1 && d < length - 0.1) for (const [y0, y1] of [[1.36, LINE[0] - 0.005], [BAND_TOP + 0.005, 3.49]] as const) mark(m, X, s, "steelSeam", d - 0.005, d + 0.005, y0, y1, 0.003);
      // the operator's name in blue and the green mark under the line
      const d = centres[1]! - 3.0;
      mark(m, X, s, "logoBlue", d - 0.3, d + 0.12, 1.62, 1.7);
      mark(m, X, s, "logoOrange", d + 0.17, d + 0.27, 1.62, 1.75);
      mark(m, X, s, "flagGreen", centres[1]! - 1.1, centres[1]! - 1.0, 1.7, 1.8);
    });
  }
}

// ---------------------------------------------------------------------------
// roof

/** The hood behind the seam: the cab roof runs on over the first door in the cab's paint and drops to the car's roof. */
function hood(m: MeshBuilder, X: At): void {
  const crown = smooth([[0, 0], [0.5, 0.08], [1.0, 0.11], [1.5, 0.09], [1.9, 0.03], [2.12, -0.05], [2.26, -0.13], [2.32, -0.2]]);
  const ds = [0, 0.45, 0.9, 1.35, 1.7, 1.95, 2.12, 2.24, 2.32], us = [0, 0.14, 0.27, 0.39, 0.5, 0.6, 0.7, 0.8, 0.9, 1];
  // the seam's own outline, its crown raised or lowered and its foot lifted clear of the gutter
  const ring = us.map((u) => CHART.point(u, JOIN)), top = ring[0]![1];
  const at = (d: number, k: number, s: number): Vec3 => { const p = ring[k]!, h = (p[1] - BODY.S) / (top - BODY.S), up = Math.min(1, d / 0.45); return [X(d), p[1] + crown(d) * h + 0.021 * up, s * (p[2] + 0.004 * up)]; };
  m.scope("hood", () => {
    for (const s of [1, -1]) for (let i = 0; i + 1 < ds.length; i++) for (let k = 0; k + 1 < us.length; k++) {
      const [a, b, c, d] = [at(ds[i]!, k, s), at(ds[i + 1]!, k, s), at(ds[i + 1]!, k + 1, s), at(ds[i]!, k + 1, s)];
      m.facets("cab", [a, b, c, a, c, d], [0, 1, s * 0.8]);
    }
    // its rear edge stands over the roof's flanks
    const last = ds[ds.length - 1]!, e = Math.sign(X(0) - X(1));
    const tris: Vec3[] = [];
    for (const s of [1, -1]) for (let k = 0; k + 1 < us.length; k++) { const [a, b] = [at(last, k, s), at(last, k + 1, s)]; tris.push(a, b, [b[0], b[1] - 0.09, b[2]], a, [b[0], b[1] - 0.09, b[2]], [a[0], a[1] - 0.09, a[2]]); }
    m.facets("cab", tris, [-e, 0, 0]);
  });
}

/** A run of black roof units from d0 to d1: louvred flanks, joints between the units, light brackets and a rail along the foot. */
function units(m: MeshBuilder, X: At, d0: number, d1: number): void {
  const [x0, x1] = [Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1))], [foot, top, hw, ht] = [3.5, 4.17, 1.02, 0.92];
  const count = Math.max(1, Math.round((x1 - x0) / 1.55)), w = (x1 - x0) / count;
  const flank = (y: number): number => hw + ((ht - hw) * (y - foot)) / (top - foot);
  for (let i = 0; i < count; i++) {
    const [a, b] = [x0 + i * w + 0.035, x0 + (i + 1) * w - 0.035], low = i % 3 === 2 ? 0.09 : 0;
    const r = (y: number, z: number): Ring => [[-z, y], [z, y]];
    const ring: Ring = [...r(foot, hw), [flank(top - low - 0.08), top - low - 0.08], [ht - 0.1, top - low], [-ht + 0.1, top - low], [-flank(top - low - 0.08), top - low - 0.08]];
    m.sweep("roofUnit", "x", ring, a, ring, b);
    // two fans under their grilles on the higher units, a lid on the lower one
    const lid = top - low + 0.006;
    if (low === 0) for (const z of [-0.42, 0.42]) m.cap("roofLouvre", ngon(12, 0.3, 0, (a + b) / 2, z), lid, true);
    else { const p: Array<[number, number]> = [[a + 0.15, -0.6], [b - 0.15, -0.6], [b - 0.15, 0.6], [a + 0.15, 0.6]]; m.facets("roofLouvre", [p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!].map(([x, z]): Vec3 => [x, lid, z]), [0, 1, 0]); }
    for (const s of [1, -1]) {
      const at = (x: number, y: number, p: number): Vec3 => [x, y, s * (flank(y) + p)];
      const tris: Vec3[] = [];
      for (let k = 0; k < 4; k++) { const y = 3.79 + k * 0.062; tris.push(at(a + 0.14, y, 0.006), at(b - 0.14, y, 0.006), at(b - 0.14, y + 0.03, 0.006), at(a + 0.14, y, 0.006), at(b - 0.14, y + 0.03, 0.006), at(a + 0.14, y + 0.03, 0.006)); }
      m.facets("roofLouvre", tris, [0, 0.1, s]);
    }
  }
  for (const s of [1, -1]) {
    block(m, "roofRail", x0, x1, 3.755, 3.785, ...side(s, 1.16, 1.2));
    for (let i = 0; i <= count; i++) { const x = Math.min(x1 - 0.05, Math.max(x0 + 0.05, x0 + i * w)); block(m, "roofRail", x - 0.05, x + 0.05, 3.55, 3.87, ...side(s, 1.0, 1.18)); }
  }
}

/** The groups of units on an end car and on an intermediate car, whose rear end is left clear for the pantograph (over its last door). */
const GROUPS = { end: [[2.42, 7.5], [9.7, 16.0]], middle: [[1.6, 8.1], [10.2, 14.9]] } as const;
export const PANTOGRAPH_D = 18.6;

/** The pantograph's gear on the roof ahead of it: insulators, busbar, breaker and arrester (x the pantograph's centre, the units ahead at +x). */
export function pantographGear(m: MeshBuilder, x: number, C: number): void {
  const post = (px: number, z: number, h: number): void => {
    m.rod("roofRail", [px, C - 0.25, z], [px, C + 0.03, z], 0.08, 8);
    for (let k = 0; k < 4; k++) m.rod("insulator", [px, C + 0.045 + k * 0.06, z], [px, C + 0.08 + k * 0.06, z], 0.08, 8);
    m.rod("insulator", [px, C + 0.02, z], [px, C + h, z], 0.045, 6);
  };
  for (const px of [x + 1.9, x + 2.9]) for (const z of [0.5, -0.5]) post(px, z, 0.3);
  m.rod("pantograph", [x + 3.0, C + 0.32, 0.5], [x + 0.75, C + 0.32, 0.5], 0.022, 6);
  m.rod("pantograph", [x + 1.9, C + 0.32, 0.5], [x + 1.9, C + 0.32, -0.5], 0.022, 6);
  m.rod("pantograph", [x + 2.9, C + 0.32, -0.5], [x + 1.9, C + 0.32, -0.5], 0.022, 6);
  block(m, "roofUnit", x + 2.15, x + 2.65, C - 0.2, C + 0.16, -0.3, 0.3);
}

// ---------------------------------------------------------------------------
// under the floor

/** A case hung under the floor from d0 to d1: chamfered below, its lids and their catches. */
function hungCase(m: MeshBuilder, X: At, mat: string, d0: number, d1: number, y0: number, lids: number, louvred: boolean): void {
  const [x0, x1] = [Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1))], [hw, top] = [1.42, BODY.B - 0.004];
  const ring: Ring = [[-hw + 0.12, y0], [hw - 0.12, y0], [hw, y0 + 0.12], [hw, top], [-hw, top], [-hw, y0 + 0.12]];
  m.sweep(mat, "x", ring, x0, ring, x1);
  const w = (x1 - x0) / lids;
  for (const s of [1, -1]) for (let i = 0; i < lids; i++) {
    const [a, b] = [x0 + i * w + 0.05, x0 + (i + 1) * w - 0.05], z = s * (hw + 0.021);
    block(m, "caseLid", a, b, y0 + 0.15, top - 0.04, ...side(s, hw - 0.02, hw + 0.016));
    const patch = (u0: number, u1: number, v0: number, v1: number): void => m.facets("slot", [[u0, v0, z], [u1, v0, z], [u1, v1, z], [u0, v0, z], [u1, v1, z], [u0, v1, z]], [0, 0, s]);
    if (louvred) for (let k = 0; k < 3; k++) patch(a + 0.07, b - 0.07, y0 + 0.2 + k * 0.075, y0 + 0.235 + k * 0.075);
    else for (const u of [a + 0.1, b - 0.1]) patch(u - 0.02, u + 0.02, top - 0.12, top - 0.06);
  }
}

const GEAR: ReadonlyArray<readonly [string, number, number, number, number, boolean]> = [
  ["caseDark", 0, 1.35, 0.4, 2, false], ["caseGrey", 1.45, 3.6, 0.28, 3, true], ["caseGrey", 3.7, 5.3, 0.3, 2, false], ["caseDark", 5.42, 6.7, 0.38, 2, true], ["caseGrey", 6.8, 8.6, 0.32, 3, false],
];

function underfloor(m: MeshBuilder, X: At, trucks: readonly number[], length: number): void {
  const [a, b] = [trucks[0]! + 2.15, trucks[1]! - 2.15], span = (d0: number, d1: number): [number, number] => [Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1))];
  // the frame in the middle, the sole bars along the hem over the bogies
  block(m, "under", ...span(a - 0.1, b + 0.1), 0.5, BODY.B - 0.03, -0.95, 0.95);
  const w = GEAR[GEAR.length - 1]![2], k = (b - a) / w;
  for (const [mat, d0, d1, y0, lids, louvred] of GEAR) hungCase(m, X, mat, a + d0 * k, a + d1 * k, y0, lids, louvred);
  for (const s of [1, -1]) for (const [d0, d1] of [[0.12, a - 0.15], [b + 0.15, length - 0.12]] as const) block(m, "under", ...span(d0, d1), BODY.B - 0.09, BODY.B - 0.012, ...side(s, 1.34, 1.47));
}

/** Everything the bodies carry besides the kit's own. */
export function carFittings(m: MeshBuilder, X: At, car: { end: boolean; length: number; trucks: readonly number[] }): void {
  m.scope("sides", () => sides(m, X, car.end, car.length));
  m.scope("roof", () => {
    if (car.end) hood(m, X);
    for (const [a, b] of car.end ? GROUPS.end : GROUPS.middle) units(m, X, a, b);
  });
  m.scope("underfloor", () => underfloor(m, X, car.trucks, car.length));
}

// ---------------------------------------------------------------------------
// the bogie: a welded frame whose deep side beams drop between the axles, rubber springs over the axle
// boxes, a wide air spring under the body, a yaw damper along the beam, disc-braked wheels

export const BOGIE = { half: 1.25, r: 0.43 } as const;

export function drawBogie(m: MeshBuilder, xc: number): void {
  const N = 18, { half, r } = BOGIE, ay = r * Math.cos(Math.PI / N);
  for (const dx of [-half, half]) m.scope("wheelset", () => {
    const x = xc + dx, axle = ngon(8, 0.085, 0, x, ay);
    m.sweep("steelDark", "z", axle, -0.9, axle, 0.9);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, r, 0, x, ay), side(s, 0.665, 0.8));
      extrude(m, "brakeDisc", "z", ngon(12, r * 0.8, 0, x, ay), side(s, 0.8, 0.825));
      extrude(m, "wheelHub", "z", ngon(8, r * 0.42, 0, x, ay), side(s, 0.825, 0.86));
    }
  });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const top: Pt[] = [[0, 0.62], [0.42, 0.64], [0.78, 0.76], [half + 0.2, 0.77], [half + 0.46, 0.7]];
      const low: Pt[] = [[0, 0.28], [0.5, 0.3], [0.84, 0.5], [half + 0.2, 0.56], [half + 0.46, 0.54]];
      for (const e of [-1, 1]) {
        const at = (p: readonly Pt[]): Ring => p.map(([x, y]): [number, number] => [xc + e * x, y]);
        const [t, l] = [at(top), at(low)], x = xc + e * half;
        if (e > 0) plate(m, "bogieFrame", t, l, ...side(s, 0.9, 1.16)); else plate(m, "bogieFrame", [...t].reverse(), [...l].reverse(), ...side(s, 0.9, 1.16));
        m.scope("axle box", () => {
          extrude(m, "axleBox", "z", ngon(8, 0.19, Math.PI / 8, x, ay), side(s, 0.88, 1.2));
          extrude(m, "steelDark", "z", ngon(8, 0.11, 0, x, ay), side(s, 1.2, 1.24));
          const arm: Ring = [[x - e * 0.05, ay - 0.13], [x - e * 0.05, ay + 0.13], [xc + e * 0.6, 0.5], [xc + e * 0.6, 0.32]];
          extrude(m, "axleBox", "z", e > 0 ? arm : [...arm].reverse(), side(s, 0.95, 1.185));
        });
        m.scope("end damper", () => {
          const p = e > 0 ? [x + 0.27, x + 0.4] : [x - 0.4, x - 0.27];
          block(m, "bogieFrame", p[0]!, p[1]!, 0.36, 0.72, ...side(s, 0.98, 1.13));
        });
        block(m, "steelDark", ...(e > 0 ? [x - 0.6, x - 0.47] : [x + 0.47, x + 0.6]) as [number, number], 0.36, 0.56, ...side(s, 0.68, 0.9));
      }
      m.scope("yaw damper", () => {
        m.rod("damper", [xc - 0.62, 0.6, s * 1.23], [xc + 0.08, 0.6, s * 1.23], 0.05, 8);
        m.rod("steelDark", [xc + 0.08, 0.6, s * 1.23], [xc + 0.6, 0.6, s * 1.23], 0.03, 6);
        for (const dx of [-0.62, 0.6]) block(m, "bogieFrame", xc + dx - 0.05, xc + dx + 0.05, 0.5, 0.7, ...side(s, 1.14, 1.29));
      });
    }
    for (const dx of [-0.32, 0.32]) block(m, "bogieFrame", xc + dx - 0.13, xc + dx + 0.13, 0.34, 0.6, -0.92, 0.92);
  });
  m.scope("secondary suspension", () => {
    for (const s of [-1, 1]) {
      const z = s * 1.02;
      m.cap("rubberSpring", ngon(12, 0.3, 0, xc, z), 0.6, false);
      m.prism("rubberSpring", ngon(12, 0.3, 0, xc, z), 0.6, 0.7);
      m.loft("rubberSpring", ngon(12, 0.3, 0, xc, z), 0.7, ngon(12, 0.36, 0, xc, z), 0.78, false);
      m.prism("steelDark", ngon(12, 0.36, 0, xc, z), 0.78, BODY.B - 0.018);
    }
  });
  m.scope("motors", () => {
    for (const e of [-1, 1]) {
      const c = ngon(10, 0.22, 0, xc + e * (half - 0.5), 0.46);
      m.sweep("bogieFrame", "z", c, -0.5, c, 0.45);
      extrude(m, "axleBox", "z", ngon(8, 0.24, 0, xc + e * half, ay), [0.36, 0.5]);
    }
  });
}
