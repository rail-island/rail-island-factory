// The covered freight wagon's "Z" body: CD Cargo's two-axle Gbgkks 21 54 1533 647-2, the CSD's
// Zts (works type 9-112.0, Vagonka Ceska Lipa) with its grain flaps. Measured on
// photo-gbgkks-praha-vrsovice-2018-01.jpg and -02.jpg (80.6 px/m over the body), the door, the
// underframe, the axle and the end on -03.jpg, -06.jpg, -05.jpg and -07.jpg; 14.02 m over the buffers and 8.00 m
// between the axles are painted on the wagon. Called by coveredWagon.ts. See docs/models/wagons.md.

import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { bentRod, cargoLogo, handwheel, line, outline, patch, ropeHook, sideBlock, sidePoly, sideText, smallText, table } from "./openWagonKit.ts";
import { brakeGear, brakePlates, endGear, linkAxle, sideRod, truss, underframe } from "./coveredWagonGear.ts";
import {
  brace, czechText, endBlock, endFrame, endRail, endText, grating, handrail, loadSigns, numberBlock, rivet, rivetedPost, rivets, roofSeam,
  roofSheet, shutter,
} from "./coveredWagonBody.ts";

/** The Gbgkks's own paint. */
export const Z_PALETTE: Record<string, MaterialSpec> = {
  body: { color: "#71363a", roughness: 0.7 },
  rib: { color: "#7b3e42", roughness: 0.68 },
  rivet: { color: "#582a2d", roughness: 0.75 },
  roof: { color: "#7f4b4b", roughness: 0.75 },
  seam: { color: "#6a3b3c", roughness: 0.8 },
  hood: { color: "#8d5d5a", roughness: 0.75 },
  beam: { color: "#7d3532", roughness: 0.7 },
  casing: { color: "#6b3335", roughness: 0.65 },
  mesh: { color: "#4c3432", roughness: 0.85 },
  ink: { color: "#e9e6e2", roughness: 0.6 },
  redInk: { color: "#d8554a", roughness: 0.6 },
  board: { color: "#3a2f2e", roughness: 0.8 },
};

/** The Gbgkks's dimensions, m. */
export const Z_DIMS = {
  /** Buffer heads, the body's ends, the axles. */
  head: 7.01, body: 6.39, axle: 4.0,
  /** The sheet's half width (the door gear standing off it keeps within the 3.1 m gauge), its foot and the eaves, the crown of the roof. */
  hw: 1.4, sill: 1.19, eave: 3.48, top: 3.92,
  /** The posts stand every 1.278 m, ten bays. */
  bay: 1.278,
  /** The door's leaf. */
  door: [-1.3, 1.45] as readonly [number, number],
};

/** The roof's line (z, y) from eave to eave. */
export const Z_ROOF: Ring = [
  [-1.44, 3.47], [-1.3, 3.63], [-1.08, 3.755], [-0.78, 3.845], [-0.4, 3.903], [0, 3.92], [0.4, 3.903], [0.78, 3.845], [1.08, 3.755], [1.3, 3.63], [1.44, 3.47],
];

const D = Z_DIMS;
const Z = D.hw;

/** The number block; the check digit is valid. */
export const Z_NUMBER = { lines: [["21", "RIV"], ["54", "CZ-\u010cDC"], ["1533 647-2", ""]] as ReadonlyArray<readonly [string, string]>, cls: "Gbgkks", type: "9-112.0" };

/** One side: ten bays between riveted posts, four shutters, two braces, the door with its flaps under the hood of its rail, and the signs. */
function zSide(m: MeshBuilder, s: number): void {
  const B = D.bay;
  const mats = ["rib", "rivet"] as const;
  m.scope("posts", () => {
    for (let k = -4; k <= 4; k++) {
      if (k === 0) continue; // behind the door's leaf
      const u = k * B;
      rivetedPost(m, mats, s, u, k === -1 || k === 1 ? D.sill + 0.004 : 1.05, 3.44, Z, 0.07, 7);
      // the gusset the post's foot widens into below the sheet
      if (Math.abs(k) > 1) sidePoly(m, "rib", s, [[u - 0.2, D.sill + 0.006], [u - 0.065, 1.052], [u + 0.065, 1.052], [u + 0.2, D.sill + 0.006]], Z - 0.012, 0.018);
    }
    for (const g of [-1, 1]) {
      // the corner angle, riveted down to the headstock
      sideBlock(m, "rib", s, g * 6.315 - 0.085, g * 6.315 + 0.085, 0.95, 3.45, Z - 0.012, Z + 0.012);
      rivets(m, "rivet", s, Z + 0.012, g * 6.28, 1.1, 3.35, 8);
    }
  });
  m.scope("sill and cornice", () => {
    sideBlock(m, "rib", s, -6.23, 6.23, D.sill - 0.004, 1.3, Z - 0.01, Z + 0.007);
    sideBlock(m, "rib", s, -6.23, 6.23, 3.385, 3.452, Z - 0.01, Z + 0.009);
    for (let k = -5; k < 5; k++) for (const f of [0.3, 0.7]) if (k < -1 || k > 0) rivet(m, "rivet", [s * (k + f) * B, 1.245, s * (Z + 0.007)], [0, 0, s]);
  });
  for (const k of [-5, -2, 1, 4]) shutter(m, mats, s, Z, (k + 0.5) * B + (k === 1 ? 0.08 : 0), k === 1 ? 0.43 : 0.5, 2.71, 3.2, 1.9);
  m.scope("braces", () => {
    brace(m, "rib", s, Z, -2.9 * B, 1.3, -3.9 * B, 3.38, 0.055);
    brace(m, "rib", s, Z, 2.9 * B, 1.3, 3.9 * B, 3.38, 0.055);
  });
  m.scope("door stop", () => {
    sideBlock(m, "rib", s, 3 * B + 0.05, 3 * B + 0.55, 2.29, 2.37, Z - 0.004, Z + 0.03);
    sideBlock(m, "rib", s, 3 * B + 0.1, 3 * B + 0.24, 2.25, 2.41, Z + 0.02, Z + 0.1);
    sideBlock(m, "rivet", s, 3 * B + 0.13, 3 * B + 0.21, 2.29, 2.37, Z + 0.09, Z + 0.125);
  });
  m.scope("grille", () => {
    sideBlock(m, "rib", s, 1.5, 2.48, 1.5, 1.57, Z - 0.004, Z + 0.014);
    for (let i = 0; i < 8; i++) patch(m, "board", s, Z + 0.014, 1.56 + i * 0.11, 1.61 + i * 0.11, 1.52, 1.55);
  });
  zDoor(m, s);
  zSigns(m, s);
}

/** The door: a leaf of three panels hung from a rail under its hood, its handles and bolt, and the grain flap along its foot with the roller bar and levers. */
function zDoor(m: MeshBuilder, s: number): void {
  const [a, b] = D.door;
  const f = Z + 0.065, p = [-0.42, 0.56] as const; // the leaf's face; its two posts
  const B = (mat: string, u0: number, u1: number, y0: number, y1: number, z0: number, z1: number) => sideBlock(m, mat, s, u0, u1, y0, y1, z0, z1);
  m.scope("door", () => {
    B("body", a, b, 1.22, 3.39, Z + 0.02, f);
    for (const [u0, u1] of [[a - 0.003, a + 0.1], [b - 0.1, b + 0.003]] as const) B("rib", u0, u1, 1.215, 3.392, f - 0.01, f + 0.014);
    B("rib", a + 0.09, b - 0.09, 3.3, 3.391, f - 0.01, f + 0.0125);
    for (const u of p) rivetedPost(m, ["rib", "rivet"], s, u, 1.215, 3.3, f, 0.06, 6);
    for (const u of [a + 0.05, b - 0.05]) rivets(m, "rivet", s, f + 0.014, u, 1.65, 3.2, 5);
    // the small flap at the foot of the first panel
    B("rib", a + 0.1, p[0] - 0.085, 1.9, 1.935, f - 0.004, f + 0.03);
    B("rib", a + 0.14, p[0] - 0.12, 1.56, 1.86, f - 0.004, f + 0.006);
    // the hangers at the top corners
    for (const g of [-1, 1]) {
      const u = g < 0 ? a + 0.1 : b - 0.1;
      sidePoly(m, "rib", s, [[u - 0.1, 3.36], [u + 0.1, 3.36], [u + 0.06, 3.14], [u, 3.1], [u - 0.06, 3.14]], f + 0.01, 0.014);
      for (const [x, y] of [[-0.05, 3.3], [0.05, 3.3], [0, 3.17]] as const) rivet(m, "rivet", [s * (u + x), y, s * (f + 0.024)], [0, 0, s], 0.02);
    }
    for (const [u, y0, y1] of [[a + 0.16, 2.48, 2.74], [a + 0.17, 1.56, 1.8], [b + 0.0, 2.38, 2.6]] as const) handrail(m, "rib", s, f, u, y0, y1, 0.06, 0.014);
  });
  m.scope("door bolt", () => {
    B("rib", a - 0.1, a + 0.14, 2.45, 2.5, f - 0.05, f + 0.05);
    B("rivet", a - 0.02, a + 0.06, 2.42, 2.53, f + 0.03, f + 0.075);
    B("rib", a + 0.0, a + 0.035, 2.03, 2.44, f + 0.012, f + 0.045);
    B("rib", a - 0.1, a + 0.06, 1.93, 1.99, f - 0.05, f + 0.05);
    B("rivet", a - 0.01, a + 0.08, 1.91, 2.01, f + 0.03, f + 0.08);
    sideRod(m, "rib", s, [[a + 0.03, 1.975, f + 0.05], [a + 0.62, 1.96, f + 0.05], [a + 0.66, 2.01, f + 0.05]], 0.014, 4);
    sideRod(m, "rib", s, [[a - 0.02, 2.53, Z + 0.03], [a - 0.13, 2.51, Z + 0.11], [a - 0.13, 1.48, Z + 0.11], [a - 0.02, 1.46, Z + 0.03]], 0.014, 4);
  });
  m.scope("grain flap", () => {
    const segs = [[a + 0.02, p[0] - 0.06], [p[0] + 0.06, p[1] - 0.06], [p[1] + 0.06, b - 0.02]] as const;
    B("rib", a, b + 0.02, 1.475, 1.515, f - 0.01, f + 0.075);
    for (const [u0, u1] of segs) {
      // a plate hung from the door's foot, leaning out at its lower edge
      const q = (y: number, z: number): Vec3[] => [[s * u0, y, s * z], [s * u1, y, s * z]];
      const [c, d] = [q(1.47, f + 0.03), q(1.2, f + 0.055)];
      m.slab("body", [c[0]!, c[1]!, d[1]!, d[0]!], [0, 0, -s * 0.022]);
    }
    for (const u of [a + 0.03, p[0], p[1], b - 0.02]) B("rib", u - 0.035, u + 0.035, 1.33, 1.43, f + 0.004, f + 0.085);
    sideRod(m, "rib", s, [[a - 0.02, 1.385, f + 0.066], [b + 0.05, 1.385, f + 0.066]], 0.017, 6);
    for (const u of [-1.06, -0.66, -0.16, 0.3, 0.8, 1.2]) sideRod(m, "rivet", s, [[u - 0.03, 1.383, f + 0.052], [u + 0.03, 1.383, f + 0.052]], 0.032, 6);
    for (const u of [-0.82, 0.16, 1.18]) {
      sideRod(m, "yellow", s, [[u + 0.03, 1.42, f + 0.066], [u + 0.03, 1.53, f + 0.07], [u - 0.02, 1.68, f + 0.066]], 0.014, 4);
      B("yellow", u, u + 0.1, 1.56, 1.58, f + 0.062, f + 0.083);
      B("rivet", u - 0.02, u + 0.04, 1.27, 1.33, f + 0.04, f + 0.08);
      B("signal", u + 0.05, u + 0.2, 1.255, 1.285, f + 0.058, f + 0.082);
    }
  });
  m.scope("door rail", () => {
    const u0 = a - 0.08, u1 = 4.14;
    // the hood: a sheet leaning out from the eaves with its lip, over the rail the door hangs on
    const at = (q: Ring): Ring => q.map(([z, y]): [number, number] => [s * z, y]);
    const top = at([[Z - 0.01, 3.55], [Z + 0.148, 3.485], [Z + 0.148, 3.47], [Z - 0.01, 3.53]]), lip = at([[Z + 0.134, 3.478], [Z + 0.148, 3.478], [Z + 0.148, 3.415], [Z + 0.134, 3.415]]);
    for (const q of [top, lip]) m.sweep("hood", "x", q, Math.min(s * u0, s * u1), q, Math.max(s * u0, s * u1));
    B("rivet", u0 + 0.03, u1 - 0.03, 3.4, 3.46, Z + 0.035, Z + 0.075);
    for (const u of [1.9, 2.6, 3.3, 4.0]) B("rib", u - 0.03, u + 0.03, 3.405, 3.5, Z - 0.005, Z + 0.036);
    // the lower rail on its brackets
    B("rib", b + 0.06, 4.1, 1.15, 1.187, Z - 0.02, Z + 0.1);
    for (const u of [1.9, 3.1, 3.95]) B("rib", u - 0.03, u + 0.03, 1.06, 1.152, Z - 0.03, Z + 0.06);
    // below the door: the sill the flap opens over, its two catches
    B("rib", a - 0.14, b + 0.06, 1.06, 1.215, Z - 0.02, Z + 0.03);
    for (const u of [-0.28, 2.05]) B("yellow", u - 0.08, u + 0.08, 1.07, 1.115, Z + 0.02, Z + 0.14);
  });
}

/** The paint on one side. */
function zSigns(m: MeshBuilder, s: number): void {
  const z = Z + 0.0005, B = D.bay;
  numberBlock(m, "ink", s, z, -6.19, 1.78, 0.155, 0.105, 0.2, Z_NUMBER);
  loadSigns(m, "ink", "redInk", s, z, -3.72, 2.24, { box: "beside", limits: ["18.0", "20.0", "24.0"], volume: "88.0", floor: "33.0", length: "12.7", tare: "14 900", brake: "22.0" });
  m.scope("small signs", () => {
    sideText(m, "ink", s, z, -3.15, 1.45, "14.02 m", 0.055, 0.034);
    for (const g of [-1, 1]) line(m, "ink", s, z, g < 0 ? -3.24 : -2.84, 1.478, g < 0 ? -3.18 : -2.78, 1.478, 0.01);
    table(m, "ink", s, z, 4.56, 4.84, 1.33, 1.55, [4.7], [1.4, 1.47], 0.009);
    sideText(m, "ink", s, z, 4.58, 1.415, "a-a", 0.04, 0.026);
    sideText(m, "ink", s, z, 4.58, 1.345, "b-b", 0.04, 0.026);
    const ring = [0, 1, 2, 3, 4, 5, 6, 7].map((i): [number, number] => [5.3 + 0.045 * Math.cos((i * Math.PI) / 4), 1.45 + 0.06 * Math.sin((i * Math.PI) / 4)]);
    outline(m, "ink", s, z, ring, 0.012);
    sideText(m, "ink", s, z, 5.98, 1.38, "UIC", 0.1, 0.05);
    cargoLogo(m, "ink", s, z, 2.1 * B, 2.2, 0.2);
    // the lettering on the door about its open flaps
    const f = Z + 0.0655;
    for (const [i, t] of ["OTEV\u0158EN\u00c9 V\u00ddSYPN\u00c9 KLAPKY", "ZASAHUJ\u00cd DO PR\u016eJEZDN\u00c9HO", "PROFILU"].entries()) {
      const w = 0.0262, n = [...t].length;
      czechText(m, "ink", s, f, 0.07 - (n * w * 1.24) / 2, 1.985 - i * 0.085, t, 0.048, w);
    }
  });
  m.scope("card holder", () => {
    sideBlock(m, "rib", s, -4.9, -4.56, 1.5, 1.76, Z - 0.004, Z + 0.014);
    sideBlock(m, "board", s, -4.875, -4.585, 1.525, 1.735, Z + 0.01, Z + 0.02);
    for (let i = 1; i < 5; i++) line(m, "rib", s, Z + 0.017, -4.875 + i * 0.058, 1.53, -4.875 + i * 0.058, 1.73, 0.008);
  });
}

/** One end: the sheet with its seam, the riveted corner angles, two channel posts, the handrail and grab, lamp brackets and signs. */
function zEnd(m: MeshBuilder, e: number): void {
  const X = D.body;
  const C = (mat: string, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => endBlock(m, mat, e, x0, x1, y0, y1, z0, z1);
  m.scope("end wall", () => {
    for (const s of [-1, 1]) {
      C("rib", X - 0.012, X + 0.012, 0.95, 3.45, s * 1.25, s * (Z + 0.011));
      for (let i = 0; i < 8; i++) rivet(m, "rivet", [e * (X + 0.012), 1.25 + i * 0.29, s * 1.3], [e, 0, 0]);
      // a channel post: its web on the sheet, two legs, the head cut aslant
      const post = (z0: number, z1: number, d: number, y1: number, cut: number) => {
        const q: Ring = [[e * (X - 0.005), 1.0], [e * (X + d), 1.0], [e * (X + d), y1 - cut], [e * (X - 0.005), y1]];
        m.sweep("rib", "z", q, Math.min(s * z0, s * z1), q, Math.max(s * z0, s * z1));
      };
      post(0.37, 0.39, 0.16, 3.36, 0.1);
      post(0.49, 0.51, 0.158, 3.36, 0.1);
      post(0.388, 0.492, 0.02, 3.35, 0);
      C("rib", X + 0.14, X + 0.16, 1.0, 3.262, s * 0.389, s * 0.491);
      for (let i = 0; i < 7; i++) rivet(m, "rivet", [e * X, 1.35 + i * 0.3, s * 0.56], [e, 0, 0]);
    }
    for (const [a, b] of [[-1.25, -0.512], [-0.368, 0.368], [0.512, 1.25]] as const) {
      C("seam", X - 0.01, X + 0.008, 3.24, 3.27, a, b);
      C("rib", X - 0.01, X + 0.009, D.sill - 0.003, 1.3, a, b);
      for (let k = 1; k < 5; k++) for (const y of [1.25, 3.3]) rivet(m, "rivet", [e * (X + (y < 2 ? 0.009 : 0)), y, a + ((b - a) * k) / 5], [e, 0, 0]);
    }
  });
  m.scope("end fittings", () => {
    endRail(m, "rib", e, X, 0.09, [[1.42, e * 1.2], [2.82, e * 1.2]]);
    endRail(m, "rib", e, X, 0.09, [[2.45, e * 0.95], [2.45, e * 0.68]]);
    for (const s of [-1, 1]) {
      C("rib", X - 0.005, X + 0.02, 1.68, 1.78, s * 0.86, s * 1.08);
      C("signal", X + 0.015, X + 0.05, 1.685, 1.775, s * 0.87, s * 0.97);
    }
    endText(m, "ink", e, X, -1.03, 1.9, "12", 0.085);
    endFrame(m, "ink", e, X, -1.05, -0.9, 1.87, 2.015, 0.01);
    endFrame(m, "ink", e, X, -1.12, -0.6, 1.33, 1.5, 0.009);
    endText(m, "ink", e, X, -1.1, 1.435, "LAK", 0.045);
  });
}

/** The roof: an arched sheet with four laps along each slope and a joint every second bay, and the gallery along it with its grabs. */
function zRoof(m: MeshBuilder): void {
  m.scope("roof", () => {
    roofSheet(m, "roof", Z_ROOF, 0.02, -D.body - 0.035, D.body + 0.035);
    for (const i of [1, 2, 3, 4, 6, 7, 8, 9]) {
      const p = Z_ROOF[i]!, a = Z_ROOF[i - 1]!, b = Z_ROOF[i + 1]!;
      roofSeam(m, "seam", p[0], p[1], -(b[1] - a[1]), b[0] - a[0], -D.body - 0.03, D.body + 0.03);
    }
    const band = Z_ROOF.map(([z, y]): [number, number] => [z * 1.004, y + 0.008]);
    for (const k of [-3, -1, 1, 3]) roofSheet(m, "seam", band, 0.02, k * D.bay - 0.025, k * D.bay + 0.025, false);
  });
  m.scope("filling hatches", () => {
    for (const x of [-2.75, 2.75]) {
      m.prism("seam", ngon(10, 0.31, 0, x, -0.26), 3.87, 3.95);
      m.prism("hood", ngon(10, 0.27, 0, x, -0.26), 3.945, 3.975);
    }
  });
  m.scope("roof gallery", () => {
    const x0 = -6.1, x1 = 3.75, z0 = 0.1, z1 = 0.62, y = 4.04;
    grating(m, ["rib", "mesh"], x0, x1, z0, z1, y, 0.05, 24, 4);
    for (const z of [z0 - 0.012, z1]) m.sweep("rib", "x", [[z, y - 0.045], [z + 0.012, y - 0.045], [z + 0.012, y + 0.045], [z, y + 0.045]], x0, [[z, y - 0.045], [z + 0.012, y - 0.045], [z + 0.012, y + 0.045], [z, y + 0.045]], x1);
    for (let k = 0; k <= 5; k++) {
      const x = x0 + 0.15 + (k * (x1 - x0 - 0.3)) / 5;
      for (const [z, f] of [[z0 + 0.03, 3.9], [z1 - 0.03, 3.85]] as const) m.rod("rib", [x, f, z], [x, y - 0.045, z], 0.016, 4, false);
    }
    // the grabs over the end and the low hoop beside them
    for (const z of [0.0, 0.72]) bentRod(m, "mesh", [[-6.3, 3.8, z], [-6.3, 4.18, z], [-6.24, 4.23, z], [-6.05, 4.23, z]], 0.016, 4);
    bentRod(m, "mesh", [[-5.9, 4.02, 0.36], [-5.9, 4.17, 0.36], [-5.45, 4.17, 0.36], [-5.45, 4.02, 0.36]], 0.012, 4);
  });
}

/** The whole Gbgkks. */
export function drawZ(m: MeshBuilder): void {
  m.scope("body", () => {
    m.scope("walls", () => {
      const core = Z_ROOF.map(([z, y]): [number, number] => [Math.sign(z) * Math.min(Z, Math.abs(z) * 0.985), y - 0.024]);
      const sec: Ring = [[-Z, D.sill], ...core, [Z, D.sill]];
      m.sweep("body", "x", sec, -D.body, sec, D.body);
    });
    for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => zSide(m, s));
    for (const e of [1, -1]) m.scope(e > 0 ? "front wall" : "rear wall", () => zEnd(m, e));
    zRoof(m);
  });
  m.scope("underframe", () => {
    underframe(m, 6.3, 0.965, D.sill, [-5.3, -3.9, -2.2, 2.2, 3.9, 5.3]);
    for (const s of [-1, 1]) {
      truss(m, s, 1.65, 2.9, 0.34, 0.975, 1.0, 1.02);
      m.scope("door steps", () => {
        // the ladder left of the door, its tread yellow
        for (const u of [-1.49, -0.93]) sideRod(m, "rib", s, [[u, 1.1, 1.3], [u, 0.52, 1.33]], 0.02, 4);
        sideBlock(m, "rib", s, -1.48, -0.94, 0.83, 0.87, 1.295, 1.335);
        sideBlock(m, "yellow", s, -1.515, -0.905, 0.485, 0.53, 1.29, 1.37);
      });
      m.scope("rope hooks", () => { for (const u of [-5.11, 5.11]) ropeHook(m, "yellow", s, u, 0.97, Z - 0.02, 0.95); });
      handwheel(m, "signal", s, -2.13, 0.765, 1.25, 0.195);
      brakePlates(m, s, 1.1, 0.78, [[-0.55, "yellow"], [-0.28, "signal"], [1.2, "signal"]]);
      m.scope("sole bar signs", () => {
        smallText(m, "ink", s, 1.0205, -2.3, 1.06, "8.00 m", 0.055, 0.032);
        patch(m, "ink", s, 0.946, -4.06, -3.94, 1.1, 1.115);
      });
    }
    brakeGear(m, 3.3, 0.74);
  });
  m.scope("running gear", () => { for (const x of [-D.axle, D.axle]) linkAxle(m, x); });
  for (const e of [1, -1]) m.scope(e > 0 ? "front end" : "rear end", () => endGear(m, e, { head: D.head, beam: 6.42, half: 1.3, y0: 0.86, y1: 1.186, beamMat: "beam", casing: "casing", step: "casing", steps: [e], tread: "yellow", grated: true }));
}
