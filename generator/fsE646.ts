// One half of the FS E.646, second series (fsTrenoAzzurro.ts): the restored E.646.085 in the blue and celeste of the
// Treno Azzurro. Lengths and heights are those of the FS works drawing, the openings and paint edges measured on
// photographs of 085 (docs/models/fs-treno-azzurro.md, "Measurements"). Metres: the cab at +x, the joint at x = 0,
// +z right. The rear half is the same turned about the joint. Bogies and pantographs are the E.656's (fsE656Gear.ts).

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { insulator, rect, roundRect, surfaceDecal, surfacePanel, type Place } from "./czElectricKit.ts";
import { block, side } from "./vehicleParts.ts";
import { letters, wordWidth } from "./letters.ts";
import { liftable } from "./liftable.ts";
import { diamondAt } from "./fsE656Gear.ts";
import { at, fan, quad, type Table } from "./fsE656Shape.ts";

/** Half the length over the buffers, the buffer beam's face, the buffers' height. */
export const E646_BUFFER = 9.145, BEAM = 8.525, BUFFER_Y = 1.05;
/** The body's inner end, half width, foot, the cab's foot, the roof's edge and crown, the cover over the hood. */
export const E646_INNER = 0.16, HALF = 1.5, E646_SILL = 1.08, CAB_FOOT = 0.87, E646_EDGE = 3.42, E646_CROWN = 3.8, COVER = 4.27;
/** The cab starts here; the beam's upper edge; the pantographs' centre. */
export const CAB = 6.5, BEAM_TOP = 1.445, PANTO = 5.9;
/** The face [y, x]: it leans back over its whole height. */
export const FACE: Table = [[BEAM_TOP, 8.4], [E646_EDGE, 8.17]];
/** Half the face in plan, from its middle round the corner to the side: how far across, how far behind the face. */
const PLAN: Table = [[0, 0], [0.34, 0], [0.4, 0], [0.5, 0], [0.62, 0], [0.77, 0], [0.93, 0], [1.09, 0], [1.2, 0], [1.36, 0.03], [1.46, 0.1], [HALF, 0.22]];
/** The blue's lower edge at each of those: level along the side, sweeping down over the corner to the emblem. */
const SWEEP: readonly number[] = [2.165, 2.165, 2.225, 2.285, 2.345, 2.42, 2.5, 2.575, 2.63, 2.7, 2.78, 2.83];
export const WAIST = 2.83;
/** Paint under that edge. */
const BANDS: ReadonlyArray<readonly [number, number, string]> = [[0, 1.77, "blue"], [1.77, 1.85, "linePale"], [1.85, 1.985, "celeste"], [1.985, 2.06, "line"]];
/** The roof's half section [z, y], edge to crown; over the resistors it stands taller. */
const ROOF: Ring = [[HALF, E646_EDGE], [1.45, 3.53], [1.33, 3.64], [1.08, 3.73], [0.62, E646_CROWN]];
const HOOD: Ring = [[HALF, E646_EDGE], [1.45, 3.53], [1.29, 3.69], [1.08, 3.9], [0.82, 4.17]];
/** Where the hood stops, and where its sloping end meets the roof. */
const HOOD_END = [3.83, 4.15] as const;
/** How far each ring of the roof draws back over the face. */
const DRAW: readonly number[] = [0, 0.05, 0.15, 0.33, 0.62];

/** How far behind the face the side ends; where the cab's upright foot does. */
const CORNER = 0.22, NOSE = 8.4 - CORNER;
const faceX = (y: number): number => at(FACE, y);
const onFace: Place = (u, y, d) => [faceX(y) + d, y, -u];
const onSide = (s: number): Place => (x, y, d) => [x, y, s * (HALF + d)];
const readSide = (s: number, x0: number): Place => (u, y, d) => onSide(s)(x0 + s * u, y, d);
const N_FACE: Vec3 = [1, 0, 0];

const INK = { width: 0.55, weight: 0.13, gap: 0.16 };
function word(m: MeshBuilder, mat: string, on: Place, n: Vec3, text: string, u: number, y: number, h: number, d: number, ink = INK): void {
  m.facets(mat, letters(text, u - wordWidth(text, h, ink) / 2, y, h, false, ink).map(([a, b]) => on(a, b, d)), n);
}
/** A window: its frame standing proud, the pane in it. */
function pane(m: MeshBuilder, on: Place, n: Vec3, u0: number, u1: number, y0: number, y1: number, r: number, rim = "rubber", w = 0.035): void {
  m.scope("frame", () => surfacePanel(m, rim, on, n, roundRect(u0, u1, y0, y1, r), -0.01, 0.014));
  m.scope("glass", () => surfaceDecal(m, "glass", on, n, [roundRect(u0 + w, u1 - w, y0 + w, y1 - w, Math.max(0.02, r - w))], 0.018));
}

function shell(m: MeshBuilder): void {
  for (const s of [-1, 1]) m.scope(s > 0 ? "right wall" : "left wall", () => {
    const P = onSide(s), n: Vec3 = [0, 0, s];
    const strip = (mat: string, a: number, b: number): void => m.facets(mat, quad(P(E646_INNER, a, 0), P(faceX(a) - CORNER, a, 0), P(faceX(b) - CORNER, b, 0), P(E646_INNER, b, 0)), n);
    // the foot steps down and slants to the cab's
    m.facets("blue", quad(P(E646_INNER, E646_SILL, 0), P(NOSE, E646_SILL, 0), P(NOSE, BEAM_TOP, 0), P(E646_INNER, BEAM_TOP, 0)), n);
    m.facets("blue", quad(P(6.72, CAB_FOOT, 0), P(NOSE, CAB_FOOT, 0), P(NOSE, E646_SILL, 0), P(6.35, E646_SILL, 0)), n);
    strip("blue", BEAM_TOP, BANDS[0]![1]);
    for (const [a, b, mat] of BANDS.slice(1)) strip(mat, a, b);
    strip("celeste", BANDS[3]![1], WAIST);
    strip("blue", WAIST, E646_EDGE);
  });
  m.scope("face", () => {
    for (const s of [-1, 1]) for (let i = 1; i < PLAN.length; i++) {
      const [za, ba] = PLAN[i - 1]!, [zb, bb] = PLAN[i]!;
      const p = (z: number, b: number, y: number): Vec3 => [faceX(y) - b, y, s * z];
      const piece = (mat: string, y0a: number, y0b: number, y1a: number, y1b: number): void =>
        m.facets(mat, quad(p(za, ba, y0a), p(zb, bb, y0b), p(zb, bb, y1b), p(za, ba, y1a)), [zb - za, 0, s * (bb - ba)]);
      piece("blue", BEAM_TOP, BEAM_TOP, BANDS[0]![1], BANDS[0]![1]);
      for (const [a, b, mat] of BANDS.slice(1)) piece(mat, a, a, b, b);
      piece("celeste", BANDS[3]![1], BANDS[3]![1], SWEEP[i - 1]!, SWEEP[i]!);
      piece("blue", SWEEP[i - 1]!, SWEEP[i]!, E646_EDGE, E646_EDGE);
      // below the beam's upper edge the corner runs on upright
      const x = faceX(BEAM_TOP);
      m.facets("blue", quad([x - ba, CAB_FOOT, s * za], [x - bb, CAB_FOOT, s * zb], [x - bb, BEAM_TOP, s * zb], [x - ba, BEAM_TOP, s * za]), [zb - za, 0, s * (bb - ba)]);
    }
  });
  m.scope("inner end", () => m.facets("inner", fan<Vec3>([[E646_INNER, E646_SILL, -HALF], [E646_INNER, E646_SILL, HALF], ...HOOD.map(([z, y]): Vec3 => [E646_INNER, y, z]), ...[...HOOD].reverse().map(([z, y]): Vec3 => [E646_INNER, y, -z])]), [-1, 0, 0]));
  m.scope("floor", () => {
    const y: Table = [[E646_INNER, E646_SILL], [6.35, E646_SILL], [6.72, CAB_FOOT], [NOSE, CAB_FOOT]];
    for (let i = 1; i < y.length; i++) { const [a, ya] = y[i - 1]!, [b, yb] = y[i]!; m.facets("under", quad([a, ya, -HALF], [b, yb, -HALF], [b, yb, HALF], [a, ya, HALF]), [0, -1, 0]); }
    const nose: Vec3[] = [...PLAN].reverse().map(([z, b]): Vec3 => [faceX(BEAM_TOP) - b, CAB_FOOT, z]);
    m.facets("under", fan([...nose, ...[...nose].reverse().map(([x, yy, z]): Vec3 => [x, yy, -z])]), [0, -1, 0]);
  });
  m.scope("roof", () => {
    const secs: ReadonlyArray<readonly [number, Ring]> = [[E646_INNER, HOOD], [HOOD_END[0], HOOD], [HOOD_END[1], ROOF], [CAB, ROOF]];
    for (let k = 1; k < secs.length; k++) {
      const [xa, A] = secs[k - 1]!, [xb, B] = secs[k]!;
      for (const s of [-1, 1]) for (let i = 1; i < A.length; i++) {
        const P = (x: number, q: readonly [number, number]): Vec3 => [x, q[1], s * q[0]];
        m.facets("roof", quad(P(xa, A[i - 1]!), P(xb, B[i - 1]!), P(xb, B[i]!), P(xa, A[i]!)), [0, A[i]![0] < A[i - 1]![0] ? 1 : 0.1, s]);
      }
      const [a, b] = [A[A.length - 1]!, B[B.length - 1]!];
      // the hood's sloping end is the dark louvred outlet
      m.facets(k === 2 ? "louvreDark" : "roof", quad([xa, a[1], -a[0]], [xb, b[1], -b[0]], [xb, b[1], b[0]], [xa, a[1], a[0]]), [k === 2 ? 1 : 0, 1, 0]);
    }
    // over the cab the same rings run round the corners and draw back over the face
    const ring = (i: number, s: number): Vec3[] => {
      const [z, y] = ROOF[i]!, f = faceX(E646_EDGE) - DRAW[i]!;
      return [[CAB, y, s * z], ...[...PLAN].reverse().map(([zz, b]): Vec3 => [f - b, y, (s * zz * z) / HALF])];
    };
    for (const s of [-1, 1]) for (let i = 1; i < ROOF.length; i++) {
      const [A, B] = [ring(i - 1, s), ring(i, s)];
      for (let j = 1; j < A.length; j++) {
        const [dx, dz] = [A[j]![0] - A[j - 1]![0], A[j]![2] - A[j - 1]![2]];
        m.facets("roof", quad(A[j - 1]!, A[j]!, B[j]!, B[j - 1]!), [-dz * s, 0.3 * Math.hypot(dx, dz), dx * s]);
      }
    }
    const top = [ring(4, 1), ring(4, -1)];
    m.facets("roof", fan([...top[0]!, ...[...top[1]!].reverse().slice(1)]), [0, 1, 0]);
  });
  // the raised edge round the machine room's roof stops at the cab; the gutter over each door
  m.scope("rain strips", () => {
    for (const s of [-1, 1]) {
      block(m, "roof", E646_INNER, CAB + 0.04, E646_EDGE - 0.035, E646_EDGE + 0.015, ...side(s, HALF - 0.005, HALF + 0.028));
      block(m, "roof", 6.72, 7.62, 3.515, 3.54, ...side(s, 1.43, 1.5));
    }
  });
}

function face(m: MeshBuilder): void {
  const n = N_FACE;
  for (const s of [-1, 1]) m.scope(s > 0 ? "left screen" : "right screen", () => {
    const [a, b] = s > 0 ? [0.085, 1.115] : [-1.115, -0.085];
    pane(m, onFace, n, a, b, 2.765, 3.345, 0.13, "rubber", 0.05);
    const P = (u: number, y: number, d: number): Vec3 => onFace(s * u, y, d);
    m.rod("rubber", P(0.33, 2.72, 0.05), P(0.66, 2.98, 0.045), 0.012, 4);
    m.rod("rubber", P(0.48, 2.86, 0.036), P(0.8, 3.12, 0.036), 0.009, 3);
  });
  m.scope("lamps", () => {
    for (const s of [-1, 1]) m.scope(s > 0 ? "right" : "left", () => {
      const [z, y] = [s * 1.0, 1.79], x = faceX(y);
      surfacePanel(m, "linePale", onFace, n, ngon(20, 0.185, 0, -z, y), -0.02, 0.012);
      const q = ngon(16, 0.118, 0, z, y), i = ngon(16, 0.094, 0, z, y);
      m.sweep("lampDrum", "x", q, x - 0.02, q, x + 0.13, false);
      q.forEach((a, k) => { const b = q[(k + 1) % 16]!, c = i[(k + 1) % 16]!, e = i[k]!; m.facets("lampRim", quad([x + 0.13, a[1], a[0]], [x + 0.13, b[1], b[0]], [x + 0.115, c[1], c[0]], [x + 0.115, e[1], e[0]]), n); });
      m.facets("lampHead", fan(i.map(([a, b]): Vec3 => [x + 0.115, b, a])), n);
      // the tail lamp is the lens in the drum's foot
      m.scope("tail", () => m.sweep("lampRed", "x", ngon(8, 0.032, 0, z, 1.645), x - 0.01, ngon(8, 0.032, 0, z, 1.645), x + 0.03));
    });
  });
  m.scope("emblem", () => {
    surfacePanel(m, "silver", onFace, n, roundRect(-0.37, 0.37, 1.98, 2.35, 0.183, 6), -0.01, 0.035);
    surfaceDecal(m, "blue", onFace, n, [roundRect(-0.322, 0.322, 2.028, 2.302, 0.136, 6)], 0.039);
    // FS, its letters run together by one long bar
    const q = (p: ReadonlyArray<readonly [number, number]>): Ring => p.map(([a, b]): [number, number] => [(a + b * 0.25 - 0.125) * 0.5, 2.07 + b * 0.19]);
    surfaceDecal(m, "silver", onFace, n, [
      q([[-0.5, 0.8], [0.02, 0.8], [0.02, 1], [-0.5, 1]]), q([[-0.3, 0], [-0.16, 0], [-0.16, 0.8], [-0.3, 0.8]]), q([[-0.16, 0.4], [-0.02, 0.4], [-0.02, 0.58], [-0.16, 0.58]]),
      q([[0.1, 0.8], [0.5, 0.8], [0.5, 1], [0.1, 1]]), q([[0.1, 0.58], [0.23, 0.58], [0.23, 0.8], [0.1, 0.8]]), q([[0.1, 0.4], [0.5, 0.4], [0.5, 0.58], [0.1, 0.58]]),
      q([[0.37, 0.19], [0.5, 0.19], [0.5, 0.4], [0.37, 0.4]]), q([[0.04, 0], [0.5, 0], [0.5, 0.19], [0.04, 0.19]]),
    ], 0.043);
  });
  m.scope("number", () => word(m, "faint", onFace, n, "E.646.085", 0, 1.865, 0.105, 0.004, { width: 0.62, weight: 0.15, gap: 0.2 }));
  m.scope("rail", () => {
    m.rod("blue", onFace(-1.13, 2.585, 0.06), onFace(1.13, 2.585, 0.06), 0.015, 6);
    for (const u of [-1.1, 0, 1.1]) m.rod("blue", onFace(u, 2.585, -0.01), onFace(u, 2.585, 0.06), 0.013, 5);
  });
}

/** Dark finned grilles in pairs along the blue band. */
function grilles(m: MeshBuilder, s: number, spans: ReadonlyArray<readonly [number, number]>): void {
  const on = onSide(s), n: Vec3 = [0, 0, s], [y0, y1] = [2.855, 3.345];
  m.scope("grilles", () => {
    for (const [a, b] of spans) {
      surfacePanel(m, "blueDark", on, n, rect(a, y0, b, y1), -0.01, 0.012);
      const c = Math.max(6, Math.round((b - a) / 0.05)), w = (b - a - 0.04) / c;
      surfaceDecal(m, "grilleGap", on, n, Array.from({ length: c }, (_, i) => rect(a + 0.02 + (i + 0.3) * w, y0 + 0.03, a + 0.02 + (i + 0.7) * w, y1 - 0.03)), 0.016);
    }
  });
}
/** The outline and corner bolts of a hatch in the celeste. */
function hatch(m: MeshBuilder, s: number, a: number, b: number, y0: number, y1: number, handles = false): void {
  const on = onSide(s), n: Vec3 = [0, 0, s], t = 0.008;
  surfaceDecal(m, "seam", on, n, [rect(a, y0, b, y0 + t), rect(a, y1 - t, b, y1), rect(a, y0 + t, a + t, y1 - t), rect(b - t, y0 + t, b, y1 - t)], 0.004);
  surfaceDecal(m, "black", on, n, [[a + 0.05, y1 + 0.01], [b - 0.09, y1 + 0.01], [a + 0.05, y0 - 0.04], [b - 0.09, y0 - 0.04]].map(([x, y]) => rect(x!, y!, x! + 0.04, y! + 0.03)), 0.006);
  if (handles) for (const x of [a + 0.13, b - 0.13]) m.rod("blue", on(x, y0 + 0.25, 0.034), on(x, y0 + 0.62, 0.034), 0.013, 5);
}

function rightSide(m: MeshBuilder): void {
  const s = 1, on = onSide(s), n: Vec3 = [0, 0, s];
  m.scope("louvres", () => {
    for (const [a, b] of [[0.5, 1.45], [1.82, 2.72]] as const) {
      surfacePanel(m, "blueMid", on, n, rect(a, 2.915, b, 3.27), -0.01, 0.01);
      surfaceDecal(m, "blueDark", on, n, Array.from({ length: 6 }, (_, i) => rect(a + 0.03, 2.935 + i * 0.055, b - 0.03, 2.96 + i * 0.055)), 0.014);
    }
  });
  grilles(m, s, [[3.0, 3.59], [3.62, 4.2], [4.36, 4.74], [4.77, 5.14]]);
  m.scope("window", () => pane(m, on, n, 5.44, 6.35, 2.905, 3.27, 0.05, "celesteDark", 0.03));
  m.scope("hatches", () => { hatch(m, s, 0.37, 1.3, 2.13, 2.68); hatch(m, s, 1.7, 2.8, 2.13, 2.68); });
  m.scope("vent", () => {
    surfacePanel(m, "celesteDark", on, n, rect(3.0, 2.16, 3.59, 2.64), -0.01, 0.016);
    surfaceDecal(m, "grilleGap", on, n, Array.from({ length: 8 }, (_, i) => rect(3.03, 2.19 + i * 0.054, 3.56, 2.208 + i * 0.054)), 0.02);
  });
  m.scope("cab window", () => pane(m, on, n, 7.57, 7.93, 2.74, 3.31, 0.08, "rubber", 0.03));
  m.scope("door", () => {
    const t = 0.012, [a, b, c, d] = [6.87, 7.47, 1.9, 3.395];
    surfaceDecal(m, "seam", on, n, [rect(a, c, a + t, d), rect(b - t, c, b, d), rect(a + t, d - t, b - t, d)], 0.004);
    pane(m, on, n, 6.91, 7.43, 2.795, 3.35, 0.05, "rubber", 0.03);
    block(m, "silver", a, b, 1.865, 1.9, ...side(s, HALF - 0.01, HALF + 0.04));
    m.rod("silver", on(6.94, 2.0, 0.035), on(7.12, 2.0, 0.035), 0.013, 5);
  });
  m.scope("handrails", () => {
    for (const x of [6.79, 7.53]) { m.rod("blue", on(x, 1.17, 0.032), on(x, 2.95, 0.032), 0.016, 6); for (const y of [1.19, 2.93]) m.rod("blue", on(x, y, -0.02), on(x, y, 0.04), 0.016, 5); }
  });
  m.scope("steps", () => {
    const [a, b] = [6.89, 7.45];
    surfaceDecal(m, "black", on, n, [roundRect(a + 0.05, b - 0.05, 1.5, 1.7, 0.08), roundRect(a + 0.05, b - 0.05, 1.14, 1.34, 0.08)], 0.005);
    block(m, "blue", a + 0.01, b - 0.01, 0.4, CAB_FOOT + 0.02, ...side(s, 1.26, 1.34));
    for (const y of [1.49, 1.13, 0.78, 0.45]) block(m, "iron", a, b, y - 0.03, y, ...side(s, 1.3, 1.55));
  });
  m.scope("marks", () => {
    word(m, "yellow", on, n, "A", 6.02, 2.27, 0.15, 0.004);
    for (const y of [1.55, 1.48]) surfaceDecal(m, "yellow", on, n, [rect(5.85, y, 6.2, y + 0.025)], 0.004);
    word(m, "yellow", readSide(s, 7.77), n, "R.O. FOLIGNO", 0, 1.17, 0.055, 0.004, { width: 0.6, weight: 0.17, gap: 0.16 });
  });
}

function leftSide(m: MeshBuilder): void {
  const s = -1, on = onSide(s), n: Vec3 = [0, 0, s];
  grilles(m, s, [[0.45, 1.04], [1.07, 1.66], [1.78, 2.37], [2.4, 2.99], [3.19, 3.78], [3.81, 4.41], [4.61, 4.98], [5.01, 5.38]]);
  m.scope("window", () => pane(m, on, n, 5.55, 6.42, 2.905, 3.27, 0.05, "celesteDark", 0.03));
  m.scope("hatches", () => { hatch(m, s, 0.5, 1.5, 2.13, 2.72, true); hatch(m, s, 1.88, 2.93, 2.13, 2.72); hatch(m, s, 3.35, 4.35, 2.13, 2.72); });
  m.scope("plates", () => {
    for (const [a, b] of [[4.55, 4.89], [4.93, 5.27]] as const) { surfacePanel(m, "silver", on, n, rect(a, 2.53, b, 2.74), -0.005, 0.012); surfaceDecal(m, "plate", on, n, [rect(a + 0.015, 2.545, b - 0.015, 2.725)], 0.016); }
    word(m, "silver", readSide(s, 4.72), n, "E646085", 0, 2.59, 0.07, 0.02);
    for (const y of [2.58, 2.63, 2.68]) surfaceDecal(m, "silver", on, n, [rect(4.99, y, 5.21, y + 0.014)], 0.02);
  });
  m.scope("cab windows", () => { pane(m, on, n, 7.57, 7.93, 2.74, 3.31, 0.08, "rubber", 0.03); pane(m, on, n, 6.83, 7.41, 2.74, 3.31, 0.08, "rubber", 0.03); });
}

/** The red beam, buffers, coupling, hoses, the brown plough, the corner steps and rails. */
function frontGear(m: MeshBuilder): void {
  m.scope("beam", () => {
    block(m, "blue", 8.1, BEAM - 0.02, CAB_FOOT + 0.01, BEAM_TOP - 0.01, -1.3, 1.3);
    block(m, "red", BEAM - 0.02, BEAM, CAB_FOOT, BEAM_TOP, -1.31, 1.31);
    const on: Place = (u, y, d) => [BEAM + d, y, -u];
    word(m, "white", on, N_FACE, "E", -0.37, 1.165, 0.085, 0.004);
    word(m, "white", on, N_FACE, "646", -0.19, 1.165, 0.165, 0.004);
    word(m, "white", on, N_FACE, "085", 0.33, 1.165, 0.165, 0.004);
    for (const z of [-0.98, 0.98]) block(m, "red", 8.46, 8.545, BEAM_TOP - 0.04, 1.55, z - 0.035, z + 0.035);
  });
  m.scope("buffers", () => {
    for (const s of [-1, 1]) m.scope(s > 0 ? "right" : "left", () => {
      const z = s * 0.875, x = E646_BUFFER;
      const cyl = (mat: string, r: number, a: number, b: number): void => { const q = ngon(14, r, 0, z, BUFFER_Y); m.sweep(mat, "x", q, a, q, b); };
      block(m, "blue", BEAM - 0.01, 8.57, BUFFER_Y - 0.17, BUFFER_Y + 0.17, z - 0.17, z + 0.17);
      cyl("blue", 0.14, 8.56, 8.93);
      cyl("iron", 0.095, 8.93, x - 0.05);
      m.scope("head", () => { const q = ngon(20, 0.245, 0, z, BUFFER_Y); m.sweep("black", "x", q, x - 0.055, ngon(20, 0.245, 0, z, BUFFER_Y), x - 0.015); m.sweep("black", "x", q, x - 0.015, ngon(20, 0.2, 0, z, BUFFER_Y), x); });
    });
  });
  m.scope("coupling", () => {
    block(m, "black", BEAM - 0.01, 8.57, 0.96, 1.14, -0.2, 0.2);
    block(m, "black", 8.56, 8.86, 1.0, 1.09, -0.045, 0.045);
    block(m, "black", 8.81, 8.87, 1.08, 1.16, -0.04, 0.04);
    for (const z of [-0.08, 0.08]) m.rod("black", [8.67, 1.05, z], [8.78, 0.74, z], 0.024, 5);
    m.rod("black", [8.78, 0.74, -0.14], [8.78, 0.74, 0.14], 0.033, 6);
    m.rod("black", [8.78, 0.74, 0], [8.76, 0.5, 0], 0.022, 5);
  });
  m.scope("hoses", () => {
    const hose = (p: readonly Vec3[]): void => { for (let i = 1; i < p.length; i++) m.rod("rubber", p[i - 1]!, p[i]!, 0.03, 5); };
    for (const s of [-1, 1]) for (const [z, tap] of [[0.33, "red"], [0.53, "yellow"]] as const) {
      m.rod(tap, [BEAM - 0.013, 0.93, s * z], [8.67, 0.93, s * z], 0.035, 6);
      hose([[8.66, 0.93, s * z], [8.79, 0.8, s * (z + 0.02)], [8.81, 0.6, s * (z + 0.05)], [8.75, 0.46, s * (z + 0.07)]]);
      m.rod(tap, [8.75, 0.46, s * (z + 0.07)], [8.74, 0.39, s * (z + 0.07)], 0.04, 6);
    }
    // the heating cable at the viewer's left, its socket on the right corner
    m.rod("silver", [8.5, 0.86, 1.12], [8.66, 0.8, 1.08], 0.075, 8);
    hose([[8.66, 0.8, 1.08], [8.76, 0.58, 1.0], [8.78, 0.48, 0.86], [8.74, 0.56, 0.74]]);
    m.rod("silver", [8.58, 1.22, -1.2], [8.58, 1.6, -1.2], 0.065, 10);
    block(m, "silver", BEAM - 0.01, 8.6, 1.33, 1.4, -1.23, -1.17);
  });
  m.scope("plough", () => {
    const low: Ring = [[-1.24, 0.3], [1.24, 0.3], [1.3, 0.38], [1.3, 0.62], [0.95, 0.72], [0.45, 0.83], [-0.45, 0.83], [-0.95, 0.72], [-1.3, 0.62], [-1.3, 0.38]];
    m.sweep("plough", "x", low, 8.6, low, 8.63);
    for (const z of [-0.7, 0.7]) m.rod("iron", [8.61, 0.5, z], [8.15, CAB_FOOT + 0.02, z], 0.035, 5);
  });
  m.scope("corner steps and rails", () => {
    for (const s of [-1, 1]) {
      block(m, "blue", 8.06, 8.44, 0.36, CAB_FOOT + 0.02, ...side(s, 1.2, 1.26));
      for (const y of [1.1, 0.72, 0.42]) block(m, "iron", 8.05, 8.45, y - 0.028, y, ...side(s, 1.18, 1.55));
      // the looped rail at the beam's corner, the short one on the side
      const z = s * 1.235, X = 8.49;
      m.rod("blue", [X, BEAM_TOP - 0.1, z], [X, 2.02, z], 0.017, 6);
      m.rod("blue", [X, 2.02, z], [X - 0.05, 2.09, z], 0.017, 6);
      m.rod("blue", [X - 0.05, 2.09, z], [faceX(2.09) - 0.02, 2.09, z], 0.017, 6);
      const P = onSide(s);
      m.rod("blue", P(7.96, 1.5, 0.032), P(7.96, 2.1, 0.032), 0.015, 5);
      for (const y of [1.52, 2.08]) m.rod("blue", P(7.96, y, -0.01), P(7.96, y, 0.04), 0.015, 5);
    }
  });
}

function roofGear(m: MeshBuilder, raised: boolean): void {
  const C = E646_CROWN, B = C + 0.27;
  m.scope("pantograph", () => {
    m.scope("base", () => {
      for (const dx of [-0.62, 0.62]) for (const z of [-0.46, 0.46]) insulator(m, PANTO + dx, z, C - 0.03, B - 0.06);
      for (const z of [-0.46, 0.46]) block(m, "armRed", PANTO - 0.8, PANTO + 0.8, B - 0.06, B - 0.005, z - 0.035, z + 0.035);
      for (const d of [-0.32, 0.32]) block(m, "armRed", PANTO + d - 0.03, PANTO + d + 0.03, B - 0.055, B + 0.015, -0.42, 0.42);
    });
    if (raised) liftable(m, "pantograph", (mm, lift) => diamondAt(mm, lift, PANTO)); else diamondAt(m, 0, PANTO);
  });
  // the resistors' outlet: a loose cover sheet over the open top of the hood
  m.scope("hood cover", () => {
    block(m, "louvreDark", 0.3, 3.75, 4.16, 4.215, -0.74, 0.74);
    block(m, "roof", 0.25, 3.86, 4.215, COVER, -0.9, 0.9);
  });
  m.scope("hood sides", () => {
    for (const s of [-1, 1]) {
      // on the hood's slope
      const on: Place = (x, y, d) => [x, y + d * 0.7, s * (1.45 - ((y - 3.53) * 0.63) / 0.64 + d * 0.7)], n: Vec3 = [0, 0.7, s];
      surfaceDecal(m, "louvreDark", on, n, [roundRect(0.63, 1.53, 3.745, 3.865, 0.055)], 0.01);
      if (s < 0) surfaceDecal(m, "celesteDark", on, n, [0, 1, 2, 3].map((i) => rect(1.75, 3.76 + i * 0.07, 3.65, 3.785 + i * 0.07)), 0.01);
    }
  });
  m.scope("cable", () => {
    for (const x of [4.5, 5.0]) insulator(m, x, 0.5, C - 0.03, 4.02);
    m.rod("carbon", [3.9, 4.03, 0.5], [PANTO - 0.8, 4.03, 0.5], 0.014, 5);
  });
  m.scope("horns", () => {
    for (const z of [-0.14, 0.14]) {
      const q = (r: number): Ring => ngon(8, r, 0, z, 3.93);
      m.sweep("carbon", "x", q(0.035), 7.2, q(0.04), 7.38);
      m.sweep("carbon", "x", q(0.04), 7.38, q(0.085), 7.5);
      block(m, "carbon", 7.26, 7.3, C - 0.03, 3.93, z - 0.02, z + 0.02);
    }
  });
}

export function e646Half(m: MeshBuilder, raised: boolean): void {
  m.scope("body", () => {
    m.scope("shell", () => shell(m));
    m.scope("face fittings", () => face(m));
    m.scope("right side", () => rightSide(m));
    m.scope("left side", () => leftSide(m));
    m.scope("front gear", () => frontGear(m));
  });
  m.scope("roof equipment", () => roofGear(m, raised));
}
