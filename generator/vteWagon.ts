// The Vte (UIC class Es), the Czechoslovak State Railways' two-axle high-sided open wagon:
// proc-vehicle-legacy-open-wagon (wagonExtras.ts). Drawn after 21 54 553 8 567-8, one of the Ceska
// Lipa wagons of the late 1970s, photographed in 1991, with the running gear and the colours from
// photographs of its sisters from Romania and Yugoslavia (assets/legacy-open-wagon/SOURCES.md).
//
// The figures painted on the wagon: 10.00 m over the buffers, 6.00 m between the axles, 8.76 m
// inside, 24.0 m2 of floor (2.74 m wide), 12 800 kg. The rest was measured by solving the
// photograph's camera from the wheels, buffers, posts and rim (28 points, 1.5 px in the middle):
// half widths 1.385 (sheet) and 1.464 (posts), the side's foot 0.93 m, the floor 1.16 m and the
// rim's top 2.66 m over the rail, the posts at 2.15 and 3.27 m from the middle, the door between
// them 1.82 m wide, the truss rod's kinks at 1.00 m and 0.49 m over the rail.
//
// What names it: one double door a side without a rim over it, each leaf pressed with a small and
// a tall panel, the lock bar across them with its cranked handle, two grip plates and the rod down
// to the lock at the sill; three plain bays either side between pressed posts, the sheet running
// down to one line under the door; the black field for cards in the first bay; end walls that tip
// open, hung under their rim, with four ribs and the lock shaft along the foot; truss rods, long
// leaf springs on double links and plate axle guards. Loads: a heap of coal, iron ore, grain,
// stone or sand (docs/models/loads.md). See docs/models/remaining-models.md, "The Vte".

import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { BULK_LOOKS, LOAD_PALETTE, bulkLoads, loadLodPart } from "./loadKit.ts";
import { WAGON_PALETTE, Wagon } from "./wagonParts.ts";
import { lodRoofBox } from "./lodKit.ts";
import { freightWagonLod, openBoxPart, roofBoxPart, wagonAxles, wagonBox } from "./lodSteam.ts";
import {
  OPEN_WAGON_PALETTE, areaSign, bentRod, buffers, cardHolder, drawGear, hatPost, line, order, outline, patch, rimSection, ropeHook, sideBlock,
  sidePoly, sideText, smallText, table,
} from "./openWagonKit.ts";

/** The photographed wagon's number (photo-vte1991smichov10.jpg). */
export const VTE_NUMBER = "21 54 553 8 567-8";

/** The wagon's measures, m. */
export const VTE = {
  /** Half the length over the buffers (10.00 m), the headstocks' faces, the end walls' inner faces (8.76 m apart) and the corner posts' ends. */
  head: 5.0, beam: 4.4, inner: 4.38, corner: 4.412,
  /** The end walls' sheet, their ribs' faces and their rim's. */
  endSheet: 4.395, endRib: 4.475, endRim: 4.495,
  /** Half widths: inside (2.74 m), the side sheet's outer face and the posts' faces. */
  hwIn: 1.37, hw: 1.385, postHw: 1.464,
  /** Heights: the side's foot, the floor, the door leaves' foot and head, the rim's foot and its top. */
  foot: 0.926, floor: 1.16, leaf0: 1.205, leaf1: 2.64, rimFoot: 2.558, top: 2.66,
  /** The end walls' foot and the buffers' height. */
  flapFoot: 1.28, bufferY: 1.04,
  /** The posts between the bays, the door's opening and its posts' outer edges. */
  posts: [-3.27, -2.15, 2.15, 3.27], door: 0.909, doorPost: 1.073,
  /** The axles (6.00 m apart) and the wheels' radius. */
  axle: 3.0, wheelR: 0.5,
  /** The truss rod: its kinks along the wagon, its height there, where it meets the sole bar. */
  truss: [1.0, 0.49, 1.95] as const,
};

const PALETTE: Record<string, MaterialSpec> = {
  ...LOAD_PALETTE,
  ...OPEN_WAGON_PALETTE,
  body: { color: "#7a423c", roughness: 0.8 },
  bodyEdge: { color: "#864a43", roughness: 0.75 },
  bodyDark: { color: "#4b2b28", roughness: 0.85 },
  rim: { color: "#884c45", roughness: 0.75 },
  inside: { color: "#674439", roughness: 0.9 },
  insideDark: { color: "#4b332b", roughness: 0.92 },
  plank: { color: "#6b5949", roughness: 0.95 },
  plankGap: { color: "#40352c", roughness: 0.95 },
  cardField: { color: "#2b3037", roughness: 0.8 },
  cardFrame: { color: "#191a1c", roughness: 0.8 },
  letter: { color: "#e9e7df", roughness: 0.6 },
  yellow: { color: "#d7b02c", roughness: 0.55 },
  redPaint: { color: "#a8302a", roughness: 0.55 },
  spring: { color: "#4c423b", roughness: 0.75 },
  gear: { color: "#35302d", roughness: 0.85 },
  gearEdge: { color: "#443d39", roughness: 0.8 },
};

// ---------------------------------------------------------------------------
// The door

/** A rounded rectangle in (u, y), three points a corner, from the lower left one round. */
function rounded(u0: number, u1: number, y0: number, y1: number, r: number): Ring {
  const out: Ring = [];
  for (const [cu, cy, a] of [[u0 + r, y0 + r, 2], [u1 - r, y0 + r, 3], [u1 - r, y1 - r, 0], [u0 + r, y1 - r, 1]] as const)
    for (let k = 0; k < 3; k++) {
      const t = ((a + k / 2) * Math.PI) / 2;
      out.push([cu + r * Math.cos(t), cy + r * Math.sin(t)]);
    }
  return out;
}

/**
 * A pressed leaf: its frame stands out at |z| = z1 round panels sunk to z0. `cells` are the panels
 * from the bottom up, each its own slice of the leaf [y0, y1] with the sunk part [p0, p1] in it.
 */
function pressedLeaf(m: MeshBuilder, s: number, u0: number, u1: number, edge: number, cells: ReadonlyArray<readonly [number, number, number, number]>, z0: number, z1: number): void {
  const P = (q: readonly [number, number], z: number): Vec3 => [s * q[0], q[1], s * z];
  const out: Vec3 = [0, 0, s];
  const lean = 0.022;
  for (const [y0, y1, p0, p1] of cells) {
    const rim = rounded(u0 + edge, u1 - edge, p0, p1, 0.06);
    const sunk = rounded(u0 + edge + lean, u1 - edge - lean, p0 + lean, p1 - lean, 0.045);
    const corner: Ring = [[u0, y0], [u1, y0], [u1, y1], [u0, y1]];
    const face: Vec3[] = [], floor: Vec3[] = [];
    for (let i = 0; i < 12; i++) {
      const j = (i + 1) % 12, ci = Math.floor(i / 3), di = Math.floor(j / 3), c = corner[ci]!, d = corner[di]!;
      const [a, b] = [rim[i]!, rim[j]!];
      face.push(P(c, z1), P(a, z1), P(b, z1));
      if (ci !== di) face.push(P(c, z1), P(b, z1), P(d, z1));
      // the wall down to the panel looks toward the panel's middle
      const [e, f] = [sunk[i]!, sunk[j]!];
      const n: Vec3 = [s * ((u0 + u1) / 2 - (a[0] + b[0]) / 2), (p0 + p1) / 2 - (a[1] + b[1]) / 2, s * 0.2];
      const w: Vec3 = Math.abs(a[0] - b[0]) > Math.abs(a[1] - b[1]) ? [0, n[1], n[2]] : [n[0], 0, n[2]];
      m.facets("bodyEdge", [P(a, z1), P(b, z1), P(f, z0), P(a, z1), P(f, z0), P(e, z0)], w);
      if (i > 0 && i < 11) floor.push(P(sunk[0]!, z0), P(e, z0), P(f, z0));
    }
    m.facets("bodyEdge", face, out);
    m.facets("body", floor, out);
  }
  // the leaf's four edges
  const [b, t] = [cells[0]![0], cells[cells.length - 1]![1]];
  const back = VTE.hw - 0.01;
  const skirt: Ring = [[u0, b], [u1, b], [u1, t], [u0, t]];
  const ns: Vec3[] = [[0, -1, 0], [s, 0, 0], [0, 1, 0], [-s, 0, 0]];
  for (let i = 0; i < 4; i++) {
    const [p, q] = [skirt[i]!, skirt[(i + 1) % 4]!];
    m.facets("bodyEdge", [P(p, z1), P(q, z1), P(q, back), P(p, z1), P(q, back), P(p, back)], ns[i]!);
  }
}

function vteDoor(m: MeshBuilder, s: number): void {
  const E = VTE, z = E.hw + 0.04;
  const sb = (mat: string, u0: number, u1: number, y0: number, y1: number, a: number, b: number) => sideBlock(m, mat, s, u0, u1, y0, y1, a, b);
  m.scope("leaves", () => {
    for (const [u0, u1] of [[-E.door + 0.012, -0.008], [0.008, E.door - 0.012]] as const)
      pressedLeaf(m, s, u0, u1, 0.085, [[E.leaf0, 2.262, E.leaf0 + 0.075, 2.222], [2.262, E.leaf1, 2.325, 2.545]], E.hw + 0.008, z);
    for (const u of [-0.45, 0.45]) sidePoly(m, "bodyDark", s, [[u - 0.05, 2.43], [u + 0.05, 2.43], [u + 0.035, 2.455], [u - 0.035, 2.455]], E.hw + 0.004, 0.035);
  });
  m.scope("lock bar", () => {
    // the bar over both leaves, hooked at its left end, its cranked handle hanging from the right
    sb("rim", -0.46, 0.42, 2.238, 2.288, z + 0.012, z + 0.045);
    sb("bodyDark", -0.45, 0.41, 2.216, 2.245, z - 0.004, z + 0.03);
    sb("bodyDark", -0.52, -0.42, 2.225, 2.3, z - 0.004, z + 0.06);
    for (const u of [-0.1, 0.1]) sb("bodyDark", u - 0.02, u + 0.02, 2.228, 2.292, z - 0.004, z + 0.05);
    m.rod("bodyEdge", [s * 0.45, 2.26, s * (z - 0.01)], [s * 0.45, 2.26, s * (z + 0.07)], 0.04, 8);
    bentRod(m, "bodyEdge", [[s * 0.47, 2.25, s * (z + 0.05)], [s * 0.515, 2.1, s * (z + 0.05)], [s * 0.52, 1.78, s * (z + 0.05)], [s * 0.56, 1.745, s * (z + 0.05)], [s * 0.72, 1.75, s * (z + 0.05)]], 0.016, 5);
    sb("bodyDark", 0.57, 0.66, 1.6, 1.64, z - 0.036, z + 0.02);
    sb("bodyDark", 0.595, 0.635, 1.53, 1.61, z - 0.034, z - 0.01);
  });
  m.scope("grip plates", () => {
    for (const u of [-0.07, 0.085]) {
      const q: Ring = [[s * u, 1.55], [s * u, 2.13]];
      const [a, b] = [z - 0.006, z + 0.055];
      // a flat bar on edge, its ends bent in to the leaf
      const sec: Ring = [[s * a, q[0]![1]], [s * b, 1.62], [s * b, 2.06], [s * a, q[1]![1]]];
      m.sweep("bodyEdge", "x", sec, s * u - 0.03, sec, s * u + 0.03);
    }
  });
  m.scope("lock", () => {
    // the rod down the seam, its guides, and the lock with its two levers at the sill
    m.rod("bodyEdge", [s * 0.008, 1.06, s * (z + 0.03)], [s * 0.008, 2.25, s * (z + 0.03)], 0.014, 6);
    for (const y of [1.4, 1.52]) sb("bodyDark", -0.03, 0.045, y - 0.02, y + 0.02, z - 0.005, z + 0.05);
    sb("bodyDark", -0.055, 0.075, 1.14, 1.26, z - 0.006, z + 0.056);
    sidePoly(m, "bodyDark", s, [[0.06, 1.2], [0.3, 1.165], [0.3, 1.195], [0.06, 1.245]], z + 0.004, 0.03);
    sb("bodyDark", 0.25, 0.285, 1.15, 1.29, z - 0.006, z + 0.045);
    sidePoly(m, "bodyDark", s, [[-0.26, 1.17], [-0.05, 1.17], [-0.05, 1.2], [-0.26, 1.19]], z + 0.004, 0.03);
    bentRod(m, "bodyDark", [[s * 0.03, 1.15, s * (z + 0.02)], [s * 0.02, 1.085, s * (z + 0.03)], [s * -0.13, 1.075, s * (z + 0.03)]], 0.016, 5);
  });
  m.scope("hinges", () => {
    for (const g of [-1, 1])
      for (const y of [1.33, 2.44]) {
        m.rod("bodyEdge", [s * g * 0.913, y - 0.065, s * (E.postHw + 0.008)], [s * g * 0.913, y + 0.065, s * (E.postHw + 0.008)], 0.02, 6);
        sb("bodyEdge", Math.min(g * 0.8, g * 0.913), Math.max(g * 0.8, g * 0.913), y - 0.022, y + 0.022, z - 0.006, E.postHw + 0.006);
        sb("bodyDark", Math.min(g * 0.92, g * 0.97), Math.max(g * 0.92, g * 0.97), y - 0.045, y + 0.045, E.postHw - 0.005, E.postHw + 0.018);
      }
  });
}

// ---------------------------------------------------------------------------
// The sides

function vteSigns(m: MeshBuilder, s: number): void {
  const E = VTE, z = E.hw, L = "letter";
  m.scope("running number", () => {
    const [code, country, type, lot, serial] = VTE_NUMBER.split(" ") as [string, string, string, string, string];
    const h = 0.098, w = 0.057, b = 0.0165;
    sideText(m, L, s, z, -4.25, 2.228, code, h, w, b);
    sideText(m, L, s, z, -3.985, 2.232, "RIV", h, w, b);
    sideText(m, L, s, z, -4.255, 2.064, country, h, w, b);
    sideText(m, L, s, z, -3.985, 2.066, "\u010cSD", h, w, b);
    // the number in its three groups, closer set than a space
    sideText(m, L, s, z, -4.26, 1.912, type, h, w, b);
    sideText(m, L, s, z, -3.985, 1.912, lot, h, w, b);
    sideText(m, L, s, z, -3.86, 1.912, serial, h, w, b);
    sideText(m, L, s, z, -4.27, 1.772, "Es", h + 0.006, 0.064, b);
    sideText(m, L, s, z, -3.635, 1.8, "Vte", 0.062, 0.03, 0.009);
    for (const [u, g] of [[-3.648, -1], [-3.508, 1]] as const) {
      line(m, L, s, z, u, 1.795, u + g * 0.012, 1.812, 0.008);
      line(m, L, s, z, u + g * 0.012, 1.812, u + g * 0.012, 1.85, 0.008);
      line(m, L, s, z, u + g * 0.012, 1.85, u, 1.867, 0.008);
    }
  });
  m.scope("card field", () => {
    patch(m, "cardField", s, z, -4.3, -3.352, 1.196, 1.69);
    cardHolder(m, s, z, -3.775, -3.405, 1.35, 1.635, "cardFrame", "cardField");
    patch(m, "paper", s, z + 0.028, -3.67, -3.51, 1.385, 1.6);
    sideText(m, L, s, z + 0.002, -4.12, 1.425, "Prechodky", 0.036, 0.016, 0.006);
    for (const g of [-1, 1]) line(m, L, s, z + 0.002, -4.092, 1.461, -4.092 + g * 0.008, 1.469, 0.005); // the caron on its r
  });
  m.scope("data panel", () => {
    // the load limits: A B C over the lines S and 120 km/h, each line stepping out to the left
    const ys = [1.892, 1.976, 2.06, 2.145], us = [-2.862, -2.701, -2.54, -2.379], t = 0.011;
    table(m, L, s, z, us[0]!, us[3]!, ys[1]!, ys[3]!, [us[1]!, us[2]!], [ys[2]!], t);
    table(m, L, s, z, -2.964, us[0]! - t, ys[1]!, ys[2]!, [], [], t);
    table(m, L, s, z, -3.172, us[3]!, ys[0]!, ys[1]! - t, [us[0]!], [], t);
    for (const [i, c] of ["A", "B", "C"].entries()) smallText(m, L, s, z, us[i]! + 0.056, ys[2]! + 0.017, c, 0.052, 0.036);
    for (const [i, c] of ["19.0t", "23.0t", "27.0t"].entries()) smallText(m, L, s, z, us[i]! + 0.017, ys[1]! + 0.018, c, 0.048, 0.022);
    smallText(m, L, s, z, -2.938, ys[1]! + 0.018, "S", 0.05, 0.034);
    smallText(m, L, s, z, -3.152, ys[0]! + 0.014, "120km h", 0.046, 0.027);
    line(m, L, s, z, -2.989, ys[0]! + 0.012, -2.969, ys[0]! + 0.064, 0.006);
    smallText(m, L, s, z, -2.7, ys[0]! + 0.014, "00.0t", 0.046, 0.026);
    areaSign(m, L, s, z, -2.86, 1.745, 0.285, 0.092, "24.0m");
    for (const u of [-2.835, -2.605]) line(m, L, s, z, u, 1.548, u, 1.65, 0.009);
    line(m, L, s, z, -2.829, 1.6, -2.611, 1.6, 0.009);
    smallText(m, L, s, z, -2.8, 1.616, "8.76m", 0.045, 0.026);
    outline(m, L, s, z, [[-2.858, 1.393], [-2.588, 1.393], [-2.588, 1.49], [-2.858, 1.49]], 0.01);
    smallText(m, L, s, z, -2.84, 1.418, "12800kg", 0.046, 0.026);
    smallText(m, L, s, z, -2.55, 1.427, "15.10.91", 0.028, 0.015);
    for (const [u, v] of [[-2.894, -2.835], [-2.554, -2.613]] as const) {
      line(m, L, s, z, u, 1.272, u, 1.34, 0.01);
      line(m, L, s, z, Math.min(u, v) + 0.006, 1.306, Math.max(u, v) - 0.006, 1.306, 0.01);
    }
    smallText(m, L, s, z, -2.805, 1.28, "10.00m", 0.05, 0.022);
    smallText(m, L, s, z, -3.025, 1.035, "6.00m", 0.045, 0.026);
    for (const u of [-3.065, -2.83]) line(m, L, s, z, u - 0.012, 1.057, u + 0.012, 1.057, 0.012);
  });
  m.scope("sill marks", () => {
    smallText(m, L, s, z, -4.3, 0.995, VTE_NUMBER.slice(0, 2), 0.032, 0.016);
    smallText(m, L, s, z, -4.24, 0.995, VTE_NUMBER.slice(3, 5), 0.032, 0.016);
    smallText(m, L, s, z, -4.18, 0.995, VTE_NUMBER.slice(6, 9), 0.032, 0.016);
    smallText(m, L, s, z, -4.1, 0.995, VTE_NUMBER.slice(10, 11), 0.032, 0.016);
    smallText(m, L, s, z, -4.06, 0.995, VTE_NUMBER.slice(12), 0.032, 0.016);
    for (const u of [-4.2, 3.98]) line(m, L, s, z, u - 0.035, 0.966, u + 0.035, 0.966, 0.01);
    sideText(m, L, s, z, 3.905, 1.672, "UIC", 0.1, 0.054, 0.016);
    outline(m, L, s, z, [[3.81, 1.045], [4.19, 1.045], [4.19, 1.112], [3.81, 1.112]], 0.009);
    smallText(m, L, s, z, 3.835, 1.064, "REV 4 91", 0.032, 0.033);
    for (const [u, y] of [[1.22, 1.05], [1.29, 1.05], [1.22, 1.0], [1.29, 1.0], [2.19, 1.05], [2.26, 1.05], [2.62, 1.05], [2.69, 1.05]] as const) patch(m, L, s, z, u, u + 0.045, y, y + 0.03);
  });
}

function vteSide(m: MeshBuilder, s: number): void {
  const E = VTE;
  const sb = (mat: string, u0: number, u1: number, y0: number, y1: number, a: number, b: number) => sideBlock(m, mat, s, u0, u1, y0, y1, a, b);
  m.scope("wall", () => {
    for (const g of [-1, 1]) {
      const [u0, u1] = order(g * (E.door + 0.01), g * (E.corner - 0.03));
      sb("body", u0, u1, E.foot, E.rimFoot + 0.02, E.hwIn + 0.007, E.hw);
    }
    // the strip under the door, and the dark of the opening behind the leaves
    sb("body", -E.door - 0.02, E.door + 0.02, E.foot, E.leaf0 - 0.012, E.hwIn + 0.008, E.hw);
    sb("bodyDark", -E.door - 0.02, E.door + 0.02, E.leaf0 - 0.02, E.leaf1 + 0.003, E.hwIn + 0.0045, E.hw - 0.002);
    // the rusty inner face, down to the floor
    for (const g of [-1, 1]) {
      const [u0, u1] = order(g * (E.door + 0.004), g * (E.inner + 0.01));
      sb("inside", u0, u1, E.floor - 0.03, E.rimFoot + 0.015, E.hwIn, E.hwIn + 0.01);
    }
    sb("inside", -E.door - 0.005, E.door + 0.005, E.floor - 0.03, E.leaf1 - 0.006, E.hwIn + 0.001, E.hwIn + 0.0095);
  });
  m.scope("inner frames", () => {
    for (const u of [-E.door - 0.03, 0, E.door + 0.03]) sb("insideDark", u - 0.025, u + 0.025, E.floor, 2.62, E.hwIn - 0.008, E.hwIn + 0.005);
    for (const u of E.posts) sb("insideDark", u - 0.01, u + 0.01, E.floor, E.rimFoot + 0.01, E.hwIn - 0.004, E.hwIn + 0.005);
    for (const y of [E.leaf0 + 0.02, 2.262]) sb("insideDark", -E.door + 0.002, E.door - 0.002, y - 0.015, y + 0.015, E.hwIn - 0.006, E.hwIn + 0.004);
  });
  m.scope("top rail", () => {
    const q = rimSection(E.hwIn - 0.012, E.postHw + 0.002, E.rimFoot, E.top).map(([z, y]): [number, number] => [s * z, y]);
    for (const g of [-1, 1]) {
      const [x0, x1] = order(g * (E.door + 0.004), g * (E.corner + 0.002));
      m.sweep("rim", "x", q, x0, q, x1);
    }
  });
  m.scope("seam", () => {
    // the floor's line along the side: a weld with its shadow
    for (const g of [-1, 1]) {
      const [u0, u1] = order(g * (E.doorPost + 0.02), g * (E.corner - 0.07));
      sb("bodyEdge", u0, u1, 1.168, 1.184, E.hw - 0.006, E.hw + 0.007);
      sb("bodyDark", u0, u1, 1.16, 1.169, E.hw - 0.003, E.hw + 0.003);
    }
  });
  m.scope("posts", () => {
    E.posts.forEach((u) => hatPost(m, "bodyEdge", s, u, E.foot - 0.003, E.rimFoot + 0.01, E.hw - 0.005, E.postHw, 0.17, 0.085));
    for (const g of [-1, 1]) {
      // the door's posts, square to the opening; the corner posts
      const q: Ring = [[s * g * E.door, s * (E.hw - 0.006)], [s * g * (E.doorPost + 0.055), s * (E.hw - 0.006)], [s * g * E.doorPost, s * E.postHw], [s * g * E.door, s * E.postHw]];
      let area = 0;
      for (let i = 0; i < 4; i++) area += q[i]![0] * q[(i + 1) % 4]![1] - q[(i + 1) % 4]![0] * q[i]![1];
      const ring = area > 0 ? [...q].reverse() : q;
      m.prism("bodyEdge", ring, E.foot - 0.003, E.rimFoot + 0.01);
      m.cap("bodyEdge", ring, E.foot - 0.003, false);
      const [u0, u1] = order(g * (E.corner - 0.09), g * E.corner);
      sb("bodyEdge", u0, u1, E.foot - 0.003, E.rimFoot + 0.01, E.hwIn + 0.002, E.postHw);
    }
  });
  m.scope("door", () => vteDoor(m, s));
  m.scope("lashing rings", () => {
    for (const u of [-3.88, -2.7, -1.59, -0.43, 0.47, 1.6, 2.69, 3.55]) 
      bentRod(m, "bodyEdge", [[s * (u - 0.035), 1.055, s * (E.hw - 0.004)], [s * (u + 0.015), 1.05, s * (E.hw + 0.022)], [s * (u + 0.03), 1.0, s * (E.hw + 0.026)], [s * (u - 0.01), 0.965, s * (E.hw + 0.022)]], 0.011, 5);
    // the eyelets for the sheet's ropes on the seam, and the holder for a seal or a small card
    for (const u of [-1.66, 1.66]) sidePoly(m, "bodyDark", s, [[u - 0.03, 1.13], [u + 0.01, 1.13], [u + 0.06, 1.185], [u - 0.05, 1.2]], E.hw - 0.002, 0.03);
    sb("bodyEdge", -2.5, -2.425, 1.535, 1.59, E.hw - 0.005, E.hw + 0.035);
  });
  m.scope("rope hooks", () => {
    for (const u of [-3.69, 3.72]) {
      sb("body", u - 0.055, u + 0.055, 0.915, 1.06, E.hw - 0.005, E.hw + 0.05);
      ropeHook(m, "letter", s, u, 0.875, E.hw + 0.005, 0.66);
    }
  });
  vteSigns(m, s);
}

// ---------------------------------------------------------------------------
// The tipping ends

function vteEnd(m: MeshBuilder, e: number): void {
  const E = VTE;
  const ex = (a: number, b: number) => order(e * a, e * b);
  const zFlap = 1.345;
  m.scope(e > 0 ? "front end wall" : "rear end wall", () => {
    m.scope("wall", () => {
      block(m, "body", ...ex(E.inner + 0.008, E.endSheet), E.flapFoot, E.rimFoot + 0.02, -zFlap - 0.02, zFlap + 0.02);
      block(m, "inside", ...ex(E.inner, E.inner + 0.009), E.floor - 0.005, E.rimFoot + 0.015, -E.hwIn - 0.003, E.hwIn + 0.003);
      block(m, "bodyDark", ...ex(E.inner + 0.006, E.endSheet - 0.002), 1.1, E.flapFoot + 0.004, -1.36, 1.36);
      for (const z of [-0.42, 0.42]) block(m, "insideDark", ...ex(E.inner - 0.004, E.inner + 0.005), E.floor, E.rimFoot + 0.01, z - 0.012, z + 0.012);
    });
    m.scope("top rail", () => {
      const q = rimSection(E.inner - 0.012, E.endRim, E.rimFoot + 0.002, E.top - 0.006).map(([x, y]): [number, number] => [e * x, y]);
      m.sweep("rim", "z", q, -zFlap, q, zFlap);
    });
    m.scope("ribs", () => {
      for (const z of [-1.2, -0.42, 0.42, 1.2]) {
        const a: Ring = [[e * (E.endSheet - 0.005), z - 0.085], [e * (E.endSheet - 0.005), z + 0.085], [e * E.endRib, z + 0.045], [e * E.endRib, z - 0.045]];
        const ring = e > 0 ? a : [...a].reverse();
        const up = signedArea(ring) > 0 ? [...ring].reverse() : ring;
        m.prism("bodyEdge", up, E.flapFoot + 0.002, E.rimFoot + 0.012);
        m.cap("bodyEdge", up, E.flapFoot + 0.002, false);
      }
      // the folded edge along the flap's foot
      block(m, "bodyEdge", ...ex(E.endSheet - 0.004, E.endSheet + 0.03), E.flapFoot - 0.006, E.flapFoot + 0.03, -zFlap + 0.01, zFlap - 0.01);
    });
    m.scope("hinges", () => {
      // the flap tips out from two pins at the corners' heads: a three-cornered plate on the post, the pin through it
      for (const s of [-1, 1]) {
        const q: Ring = [[s * 1.455, 2.645], [s * 1.25, 2.645], [s * 1.25, 2.575], [s * 1.4, 2.33], [s * 1.455, 2.33]];
        m.sweep("bodyEdge", "x", q, e * (E.corner - 0.01), q, e * (E.corner + 0.014));
        m.rod("bodyEdge", [e * (E.corner + 0.045), 2.6, s * 1.27], [e * (E.corner + 0.045), 2.6, s * 1.46], 0.036, 8);
        // the safety hook on its chain
        bentRod(m, "bodyDark", [[e * (E.corner + 0.06), 2.655, s * 1.3], [e * (E.corner + 0.103), 2.64, s * 1.28], [e * (E.corner + 0.103), 2.45, s * 1.28]], 0.012, 4);
      }
    });
    m.scope("lock shaft", () => {
      const x = e * (E.beam + 0.065), y = 1.185;
      m.rod("underframe", [x, y, -1.34], [x, y, 1.34], 0.028, 8);
      for (const z of [-1.22, -0.62, 0.0, 0.62, 1.22]) {
        const q: Ring = [[z - 0.03, 1.12], [z + 0.03, 1.12], [z + 0.045, 1.225], [z - 0.045, 1.225]];
        m.sweep("underframe", "x", q, e * (E.beam - 0.01), q, e * (E.beam + 0.098));
      }
      // the claws that hold the flap's foot
      for (const z of [-0.85, 0.85]) block(m, "underframe", ...ex(E.beam + 0.045, E.beam + 0.085), 1.19, 1.3, z - 0.03, z + 0.03);
      // the lever at the right-hand corner, and its catch on the corner post
      const k = -e;
      bentRod(m, "bodyEdge", [[x, y, k * 1.33], [x + e * 0.045, 1.22, k * 1.36], [x + e * 0.055, 1.5, k * 1.385], [x + e * 0.045, 1.72, k * 1.37]], 0.026, 6);
      const latch: Ring = [[k * 1.18, 1.44], [k * 1.25, 1.55], [k * 1.44, 1.59], [k * 1.44, 1.5], [k * 1.33, 1.45]];
      m.sweep("bodyEdge", "x", latch, e * (E.corner + 0.02), latch, e * (E.corner + 0.045));
      m.rod("bodyEdge", [e * (E.corner - 0.01), 1.535, k * 1.415], [e * (E.corner + 0.075), 1.535, k * 1.415], 0.034, 8);
    });
    m.scope("grab rails and step", () => {
      // at the left-hand corner: the rail down the post, a grip and a step on the flap
      const x = e * (E.corner + 0.075), z = e * 1.43;
      bentRod(m, "bodyEdge", [[e * (E.corner - 0.01), 2.3, z], [x, 2.28, z], [x, 1.38, z], [e * (E.corner - 0.01), 1.36, z]], 0.013, 5);
      const g = e * (E.endSheet + 0.07);
      bentRod(m, "bodyDark", [[e * (E.endSheet - 0.005), 2.27, e * 0.95], [g, 2.23, e * 0.95], [g, 2.22, e * 0.68], [e * (E.endSheet - 0.005), 2.27, e * 0.68]], 0.011, 4);
      block(m, "bodyDark", ...ex(E.endSheet - 0.004, E.endSheet + 0.09), 1.355, 1.375, ...order(e * 0.56, e * 1.0));
    });
    m.scope("lamp brackets", () => {
      for (const z of [-0.81, 0.81]) {
        block(m, "bodyDark", ...ex(E.endSheet - 0.004, E.endSheet + 0.035), 1.56, 1.66, z - 0.04, z + 0.04);
        block(m, "bodyDark", ...ex(E.endSheet + 0.03, E.endSheet + 0.05), 1.64, 1.7, z - 0.055, z + 0.055);
      }
    });
  });
}

/** Twice a ring's signed area. */
function signedArea(q: Ring): number {
  let a = 0;
  for (let i = 0; i < q.length; i++) a += q[i]![0] * q[(i + 1) % q.length]![1] - q[(i + 1) % q.length]![0] * q[i]![1];
  return a;
}

function vteHeadstock(m: MeshBuilder, e: number): void {
  const E = VTE;
  const ex = (a: number, b: number) => order(e * a, e * b);
  m.scope("buffer beam", () => {
    block(m, "underframe", ...ex(E.beam - 0.009, E.beam), 0.832, 1.135, -1.318, 1.318);
    for (const y of [0.832, 1.123]) block(m, "underframe", ...ex(E.beam - 0.09, E.beam - 0.002), y + 0.0005, y + 0.0115, -1.316, 1.316);
  });
  m.scope("buffers", () => buffers(m, e, E.head, E.beam, E.bufferY, "gear"));
  drawGear(m, e, E.head, E.beam, E.bufferY - 0.005);
  // the nuts at both ends of the coupling's screw
  for (const y of [0.765, 0.605]) block(m, "steel", ...ex(E.head - 0.36, E.head - 0.28), y - 0.03, y + 0.03, -0.034, 0.034);
  m.scope("steps", () => {
    // the shunter's step at the left-hand corner, hung from the beam by a strap and a bent iron
    const z = e * 1.2, x0 = E.beam - 0.04;
    block(m, "underframe", ...ex(x0 - 0.02, x0), 0.47, 0.84, z - 0.03, z + 0.03);
    block(m, "underframe", ...ex(x0 - 0.03, x0 + 0.24), 0.455, 0.478, z - 0.17, z + 0.17);
    m.rod("underframe", [e * (x0 + 0.22), 0.47, z], [e * (x0 - 0.005), 0.66, z], 0.012, 4, false);
    // the handrails under the buffers
    for (const s of [-1, 1]) bentRod(m, "gearEdge", [[e * (E.beam - 0.02), 0.85, s * 1.12], [e * (E.beam + 0.05), 0.745, s * 1.02], [e * (E.beam + 0.07), 0.735, s * 0.66], [e * (E.beam - 0.02), 0.85, s * 0.56]], 0.013, 4);
  });
}

// ---------------------------------------------------------------------------
// The running gear

function vteWheelset(m: MeshBuilder, x: number): void {
  const r = VTE.wheelR, ay = r * Math.cos(Math.PI / 24);
  m.sweep("wheel", "z", ngon(8, 0.085, 0, x, ay), -0.67, ngon(8, 0.085, 0, x, ay), 0.67, false);
  for (const s of [-1, 1]) {
    const tread = ngon(24, r, Math.PI / 24, x, ay);
    const [w0, w1] = side(s, 0.665, 0.8);
    m.sweep("steel", "z", tread, w0, tread, w1);
    const disc = ngon(16, r * 0.9, 0, x, ay);
    m.sweep("wheel", "z", disc, s * 0.661, disc, s * 0.804);
    const hub = ngon(10, 0.15, 0, x, ay);
    m.sweep("wheel", "z", hub, s * 0.79, hub, s * 0.85);
  }
}

/** An axle's suspension on side s: the plate axle guard, the box, the leaf spring and its double links, measured on photo-es2011prerov2.jpg (279 px/m). */
function vteSuspension(m: MeshBuilder, x: number, s: number): void {
  const ay = VTE.wheelR * Math.cos(Math.PI / 24);
  const poly = (mat: string, q: Ring, a: number, b: number) => {
    const r = q.map(([u, y]): [number, number] => [x + u, y]);
    const [z0, z1] = side(s, a, b);
    m.sweep(mat, "z", r, z0, r, z1);
  };
  const bx = (mat: string, u0: number, u1: number, y0: number, y1: number, a: number, b: number) => block(m, mat, x + u0, x + u1, y0, y1, ...side(s, a, b));
  m.scope("axle guard", () => {
    for (const g of [-1, 1]) poly("gear", [[g * 0.19, 0.275], [g * 0.265, 0.275], [g * 0.44, 0.924], [g * 0.19, 0.924]], 0.9, 0.918);
    bx("gear", -0.195, 0.195, 0.74, 0.923, 0.901, 0.917);
    bx("gearEdge", -0.285, 0.285, 0.258, 0.28, 0.885, 0.94);
    // the guides the box slides between
    for (const g of [-1, 1]) bx("gearEdge", Math.min(g * 0.193, g * 0.215), Math.max(g * 0.193, g * 0.215), 0.3, 0.72, 0.89, 0.985);
  });
  m.scope("axle box", () => {
    const body: Ring = [[-0.15, ay - 0.13], [0.15, ay - 0.13], [0.187, ay - 0.08], [0.187, ay + 0.1], [0.11, ay + 0.17], [-0.11, ay + 0.17], [-0.187, ay + 0.1], [-0.187, ay - 0.08]];
    poly("gear", body, 0.84, 1.06);
    const ring = (r: number, n: number): Ring => ngon(n, r, 0, 0, ay);
    poly("gearEdge", ring(0.148, 12), 1.055, 1.1);
    poly("gear", ring(0.105, 10), 1.095, 1.125);
  });
  m.scope("leaf spring", () => {
    for (let k = 0; k < 6; k++) {
      const half = 0.55 - k * 0.07, y = 0.86 - k * 0.025;
      bx(k % 2 === 0 ? "spring" : "gearEdge", -half, half, y - 0.0245, y, 0.95 + 0.003 * (k % 2), 1.05 - 0.003 * (k % 2));
    }
    bx("gearEdge", -0.055, 0.055, 0.69, 0.88, 0.938, 1.064);
    bx("gear", -0.085, 0.085, ay + 0.165, 0.695, 0.95, 1.05);
  });
  m.scope("spring links", () => {
    for (const g of [-1, 1]) {
      // the bracket under the sole bar, and two links in a row from the spring's eye down and out to its foot
      poly("gear", [[g * 0.52, 0.924], [g * 0.95, 0.924], [g * 0.79, 0.53], [g * 0.69, 0.53]], 0.925, 0.945);
      const a: [number, number] = [g * 0.55, 0.9], b: [number, number] = [g * 0.755, 0.535];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]), t: [number, number] = [(b[0] - a[0]) / len, (b[1] - a[1]) / len], n: [number, number] = [-t[1], t[0]];
      const at = (l: number, w: number): [number, number] => [a[0] + t[0] * l + n[0] * w, a[1] + t[1] * l + n[1] * w];
      for (const w of [-0.042, 0.042]) poly("gearEdge", [at(0, w - 0.013), at(len, w - 0.013), at(len, w + 0.013), at(0, w + 0.013)], 0.955, 1.045);
      for (const l of [0.02, len / 2, len - 0.02]) poly("gearEdge", [at(l - 0.018, -0.032), at(l + 0.018, -0.032), at(l + 0.018, 0.032), at(l - 0.018, 0.032)], 0.965, 1.05);
      m.rod("gear", [x + b[0], b[1] + 0.035, s * 0.93], [x + b[0], b[1] + 0.035, s * 1.065], 0.024, 6);
    }
  });
  m.scope("brake blocks", () => {
    for (const g of [-1, 1]) {
      poly("shoe", [[g * 0.5, 0.36], [g * 0.56, 0.36], [g * 0.585, 0.66], [g * 0.52, 0.66]], 0.68, 0.79);
      poly("underframe", [[g * 0.53, 0.34], [g * 0.6, 0.38], [g * 0.64, 0.55], [g * 0.6, 0.72], [g * 0.53, 0.72]], 0.795, 0.84);
      poly("underframe", [[g * 0.58, 0.68], [g * 0.61, 0.68], [g * 0.61, 0.96], [g * 0.58, 0.96]], 0.8, 0.83);
    }
  });
}

function vteRunningGear(m: MeshBuilder): void {
  for (const e of [1, -1]) {
    const x = e * VTE.axle;
    m.scope(e > 0 ? "front axle" : "rear axle", () => {
      m.scope("wheelset", () => vteWheelset(m, x));
      for (const s of [-1, 1]) m.scope(s > 0 ? "right suspension" : "left suspension", () => vteSuspension(m, x, s));
      m.scope("brake beams", () => {
        for (const g of [-1, 1]) block(m, "underframe", x + g * 0.6 - 0.03, x + g * 0.6 + 0.03, 0.42, 0.49, -0.8, 0.8);
      });
    });
    m.axleAt(x, VTE.wheelR * Math.cos(Math.PI / 24));
  }
}

// ---------------------------------------------------------------------------
// The underframe

function vteUnderframe(c: Wagon): void {
  const m = c.m;
  const E = VTE;
  m.scope("floor", () => {
    block(m, "plank", -(E.inner + 0.005), E.inner + 0.005, E.floor - 0.045, E.floor, -(E.hwIn + 0.005), E.hwIn + 0.005);
    for (let i = -10; i <= 10; i++) block(m, "plankGap", i * 0.417 - 0.008, i * 0.417 + 0.008, E.floor - 0.01, E.floor + 0.003, -E.hwIn + 0.001, E.hwIn - 0.001);
  });
  m.scope("underframe", () => {
    const x1 = E.beam - 0.018;
    for (const s of [-1, 1]) {
      const sb = (mat: string, u0: number, u1: number, y0: number, y1: number, a: number, b: number) => block(m, mat, u0, u1, y0, y1, ...side(s, a, b));
      m.scope("sole bar", () => {
        // a channel, its back to the springs, with the brackets that carry the side
        sb("underframe", -x1, x1, 0.915, 1.12, 0.985, 1.0);
        sb("underframe", -x1 + 0.01, x1 - 0.01, 0.9165, 0.93, 0.905, 0.99);
        for (const u of [-3.9, -2.15, -1.0, 0, 1.0, 2.15, 3.9]) sb("underframe", u - 0.03, u + 0.03, 0.935, 1.117, 0.998, 1.376);
        sb("underDark", -x1 + 0.02, x1 - 0.02, 1.0, 1.111, 1.3, 1.34);
      });
      m.scope("truss rod", () => {
        const [k, y, f] = E.truss;
        const poly = (q: Ring, a: number, b: number) => m.sweep("gearEdge", "z", q, side(s, a, b)[0], q, side(s, a, b)[1]);
        sb("gearEdge", -k, k, y - 0.036, y + 0.036, 0.93, 0.942);
        sb("gearEdge", -k + 0.005, k - 0.005, y - 0.035, y - 0.022, 0.875, 0.931);
        for (const g of [-1, 1]) {
          poly([[g * k, y - 0.036], [g * (k - 0.03), y + 0.036], [g * (f - 0.02), 0.935], [g * (f + 0.13), 0.935]], 0.929, 0.941);
          sb("gearEdge", Math.min(g * (k - 0.075), g * k), Math.max(g * (k - 0.075), g * k), y + 0.02, 0.93, 0.942, 0.956);
        }
      });
    }
    m.scope("centre sill", () => {
      block(m, "underframe", -x1, x1, 0.935, 1.118, -0.16, 0.16);
      for (const x of [-3.75, -2.25, -1.0, 0, 1.0, 2.25, 3.75]) block(m, "underframe", x - 0.04, x + 0.04, 0.95, 1.117, -0.99, 0.99);
      for (const s of [-1, 1]) block(m, "underDark", -x1, x1, 1.02, 1.111, ...side(s, 0.5, 0.56));
    });
    m.scope("brake", () => {
      // the air tank across from the cylinder, the distributor, the slack adjuster and the rods out to the brake beams
      c.logX("gear", 0.15, 1.3, 0.5, 0.76, 0.17, 12);
      for (const x of [0.38, 1.07]) c.logX("underDark", x - 0.02, x + 0.02, 0.5, 0.76, 0.178, 12);
      for (const x of [0.38, 1.07]) block(m, "underDark", x - 0.025, x + 0.025, 0.9, 1.05, 0.42, 0.58);
      c.logX("gear", -1.15, -0.55, -0.45, 0.76, 0.16, 12);
      c.logX("underDark", -0.56, -0.5, -0.45, 0.76, 0.175, 12);
      block(m, "underDark", -1.0, -0.6, 0.88, 1.05, -0.56, -0.34);
      block(m, "gear", -0.5, -0.2, 0.68, 0.96, 0.35, 0.62);
      block(m, "gear", -0.1, 0.05, 0.72, 0.92, -0.72, -0.5);
      m.rod("underDark", [-2.36, 0.62, 0], [2.36, 0.62, 0], 0.022, 6);
      c.logX("gear", 0.35, 0.95, 0, 0.62, 0.045, 8);
      for (const x of [-2.37, -0.42, 0.2, 2.37]) block(m, "underframe", x - 0.02, x + 0.02, 0.45, 0.96, -0.035, 0.035);
      m.rod("underDark", [-0.5, 0.76, -0.45], [-0.42, 0.72, -0.02], 0.02, 5);
      m.rod("underDark", [-x1 + 0.02, 0.9, 0.34], [x1 - 0.02, 0.9, 0.34], 0.02, 6);
    });
    m.scope("change-over levers", () => {
      // three plates a side under the door: the yellow goods/passenger lever, the brake's cut-out and the red empty/loaded lever
      for (const s of [-1, 1]) {
        const z = 1.27;
        const sb = (mat: string, u0: number, u1: number, y0: number, y1: number, a: number, b: number) => sideBlock(m, mat, s, u0, u1, y0, y1, a, b);
        sb("underframe", -0.12, 0.64, 0.855, 0.875, z - 0.03, z + 0.012);
        for (const u of [-0.1, 0.22, 0.6]) sb("underframe", u - 0.015, u + 0.015, 0.86, 0.95, z - 0.028, z - 0.01);
        for (const [u0, u1, y0, mat, d] of [[-0.06, 0.085, 0.69, "yellow", -1], [0.14, 0.32, 0.67, "redPaint", 1], [0.43, 0.6, 0.7, "yellow", 1]] as const) {
          const mid = (u0 + u1) / 2, top = 0.86;
          sb("paper", u0, u1, y0, top, z, z + 0.01);
          sidePoly(m, mat, s, [[mid + d * 0.05, y0 + 0.03], [mid + d * 0.075, y0 + 0.045], [mid - d * 0.03, top - 0.03], [mid - d * 0.055, top - 0.045]], z + 0.016, 0.02);
          m.rod(mat, [s * mid, (y0 + top) / 2, s * (z + 0.005)], [s * mid, (y0 + top) / 2, s * (z + 0.04)], 0.018, 6);
        }
        // their shafts in to the distributor, and the release pull on its chain
        m.rod("underframe", [s * 0.23, 0.765, s * 0.5], [s * 0.23, 0.765, s * z], 0.014, 5);
        bentRod(m, "gearEdge", [[s * -0.75, 0.925, s * 1.3], [s * -0.78, 0.74, s * 1.3], [s * -0.72, 0.7, s * 1.3]], 0.01, 4);
      }
    });
  });
}

// ---------------------------------------------------------------------------
// The loads and the builders

/** A heap's height at x and z: two mounds along the wagon, level just under the rim at the walls. */
function vteHeap(x: number, z: number): number {
  const E = VTE;
  const along = Math.max(0, Math.min(1, (E.inner - Math.abs(x)) / 0.9));
  const mound = 0.27 + 0.08 * Math.cos((x / E.inner) * Math.PI * 2 + Math.PI);
  return 2.545 + mound * (1 - (z / E.hwIn) ** 2) * Math.sqrt(along);
}

/** The Vte: the body with its doors and tipping ends, the underframe, two axles and its loads. */
export function vteWagon(): MeshBuilder {
  const c = new Wagon(PALETTE, 0);
  const m = c.m;
  m.scope("open body", () => {
    for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => vteSide(m, s));
    for (const e of [1, -1]) vteEnd(m, e);
  });
  vteUnderframe(c);
  for (const e of [1, -1]) m.scope(e > 0 ? "front gear" : "rear gear", () => vteHeadstock(m, e));
  m.scope("running gear", () => vteRunningGear(m));
  // the loads on the floor (docs/models/loads.md): coal, iron ore, grain, stone or sand
  const L = VTE.inner - 0.014, half = VTE.hwIn - 0.014;
  bulkLoads(m, [0, VTE.floor, 0], (mat) => m.scope("heap", () => c.heap(mat, -L, L, half, 18, 8, vteHeap)));
  return m;
}

/** The Vte from afar: the open body with its rusty inside and its floor, the card field, the running gear and the heaps. */
export function vteWagonLod(): MeshBuilder {
  const E = VTE;
  const field: Array<readonly [number, number, number, number, number]> = [[1, -4.3, -3.35, 1.2, 1.69], [-1, 3.35, 4.3, 1.2, 1.69]];
  return freightWagonLod({
    palette: { ...WAGON_PALETTE, ...PALETTE },
    shells: [wagonBox(0, -E.corner, E.corner, [[E.foot, E.postHw], [E.floor, E.postHw]], [[E.foot, E.floor, "body"]], { roof: "plank" })],
    parts: [
      openBoxPart(0, "body", -E.corner, E.corner, E.postHw, E.floor, E.top, 0.08, "inside"),
      wagonAxles(0, [-E.axle, E.axle], E.foot, E.wheelR),
      // the buffers as one block an end, with its top: an end wall's foot stands above it
      { optional: 10, draw: (m) => m.scope("draw gear", () => {
        for (const e of [-1, 1]) lodRoofBox(m, "underframe", ...order(e * (E.beam - 0.01), e * E.head), 1.05, 1.05, 0.9, 1.14);
      }) },
      { optional: 20, draw: (m) => m.scope("card fields", () => {
        for (const [s, x0, x1, y0, y1] of field) m.facets("cardField", [[x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y0, 0], [x1, y1, 0], [x0, y1, 0]].map(([x, y]): Vec3 => [x!, y!, s * (E.postHw + 0.02)]), [0, 0, s]);
      }) },
      // the heaps over the sides, hidden load parts (docs/models/loads.md)
      ...BULK_LOOKS.map((look) => loadLodPart(look.commodities, E.floor, roofBoxPart(0, look.mat, -E.inner + 0.06, E.inner - 0.06, E.hwIn - 0.03, 0.6, 2.5, 2.86))),
    ],
  });
}
