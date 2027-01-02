// The covered freight wagon's "Lp" body: the two-axle refrigerated Ibbhps 01 54 8262 158-6 of
// Interfrigo and CD Cargo (Waggonbau Dessau 1983). Measured on photo-ibbhps-olomouc-2011-2.jpg
// (222 px/m over the left half of the side), -1.jpg (the whole side) and a camera fitted to -3.jpg (the
// end with its platform); 14.02 m over the buffers and 8.00 m between the axles are painted on it.
// Called by coveredWagon.ts. See docs/models/wagons.md.

import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { bentRod, cardHolder, handwheel, line, order, outline, patch, ropeHook, sideBlock, sidePoly, sideText, smallText } from "./openWagonKit.ts";
import { brakeGear, brakePlates, endGear, linkAxle, sideRod, underframe } from "./coveredWagonGear.ts";
import { czechText, endBlock, endFrame, endRail, endText, grating, loadSigns, numberBlock, rivet, roofSeam, roofSheet } from "./coveredWagonBody.ts";

/** The Ibbhps's own paint. */
export const LP_PALETTE: Record<string, MaterialSpec> = {
  body: { color: "#d3d5d3", roughness: 0.6 },
  rib: { color: "#dedfdb", roughness: 0.6 },
  rivet: { color: "#a9a79f", roughness: 0.7 },
  roof: { color: "#e6e5e0", roughness: 0.6 },
  seam: { color: "#c3c2bb", roughness: 0.7 },
  beam: { color: "#232427", roughness: 0.75 },
  casing: { color: "#26272a", roughness: 0.7 },
  rail: { color: "#25272b", roughness: 0.6 },
  mesh: { color: "#9d9c94", roughness: 0.75 },
  guard: { color: "#2b2a2b", roughness: 0.85 },
  guardEdge: { color: "#353434", roughness: 0.8 },
  leaf: { color: "#2a2827", roughness: 0.75 },
  cast: { color: "#3d3b39", roughness: 0.8 },
  sole: { color: "#1f1f21", roughness: 0.85 },
  solesEdge: { color: "#2b2b2d", roughness: 0.8 },
  brakeRed: { color: "#2e2e30", roughness: 0.75 },
  ink: { color: "#22242a", roughness: 0.6 },
  redInk: { color: "#22242a", roughness: 0.6 },
  blueDark: { color: "#1f2f5e", roughness: 0.55 },
  blue: { color: "#2a7fc4", roughness: 0.55 },
  warning: { color: "#eda51e", roughness: 0.55 },
  board: { color: "#8d8d88", roughness: 0.8 },
};

/** The Ibbhps's dimensions, m. */
export const LP_DIMS = {
  head: 7.01, body: 6.39, axle: 4.0,
  hw: 1.42, sill: 1.07, foot: 0.93, eave: 3.47, top: 4.2,
  door: [-1.33, 1.39] as readonly [number, number],
  /** The ribs pressed into the side: their heights. */
  ribs: [3.34, ...Array.from({ length: 15 }, (_, i) => 3.09 - i * 0.125)],
  /** The bay the end wall's hatch leaves in the roof: its half width, its foot and its depth. */
  notch: { half: 0.33, y: 3.7, depth: 0.5 },
};

/** The roof's line (z, y) from the eave up to the crown, one half. */
const HALF: Ring = [[1.432, 3.465], [1.34, 3.62], [1.17, 3.78], [0.956, 3.92], [0.69, 4.05], [0.33, 4.15]];
export const LP_ROOF: Ring = [...HALF.map(([z, y]): [number, number] => [-z, y]), [0, 4.18], ...[...HALF].reverse()];

const D = LP_DIMS;
const Z = D.hw;

/** The number block; the check digit is valid. */
export const LP_NUMBER = { lines: [["INTERFRIGO", ""], ["01", "RIV IF"], ["54", "CZ-\u010cDC"], ["8262 158-6", ""]] as ReadonlyArray<readonly [string, string]>, cls: "Ibbhps", type: "EK2.2.007" };

/** A pressed rib along x on side s, or across z on an end: `h` tall, standing `d` proud, its upper face sloping. */
function sideRib(m: MeshBuilder, s: number, u0: number, u1: number, y: number): void {
  const q: Ring = [[s * (Z - 0.004), y - 0.024], [s * (Z + 0.02), y - 0.016], [s * (Z + 0.02), y + 0.006], [s * (Z - 0.004), y + 0.024]];
  m.sweep("rib", "x", q, Math.min(s * u0, s * u1), q, Math.max(s * u0, s * u1));
}

/** One side: the ribbed sheets either side of the plug door, the sill band down to the headstocks, and the paint. */
function lpSide(m: MeshBuilder, s: number): void {
  const [a, b] = D.door;
  const S = (mat: string, u0: number, u1: number, y0: number, y1: number, z0: number, z1: number) => sideBlock(m, mat, s, u0, u1, y0, y1, z0, z1);
  m.scope("ribs", () => {
    for (const y of D.ribs) {
      sideRib(m, s, -6.24, -1.6, y);
      sideRib(m, s, 1.66, 6.24, y);
    }
    for (const u of [-6.33, 6.33]) S("rib", u - 0.055, u + 0.055, 1.25, 3.45, Z - 0.01, Z + 0.006);
    S("rib", -6.27, 6.27, 3.395, 3.455, Z - 0.01, Z + 0.007);
  });
  m.scope("sill", () => {
    S("rib", -6.385, 6.385, D.sill - 0.003, 1.25, Z - 0.02, Z + 0.016);
    for (const g of [-1, 1]) sidePoly(m, "rib", s, [[g * 6.385, D.foot], [g * 5.72, D.foot], [g * 5.42, D.sill + 0.002], [g * 6.385, D.sill + 0.002]], Z - 0.02, 0.0355);
    for (const u of [-4.66, -3.27, 3.27, 4.66]) S("body", u - 0.1, u + 0.1, 1.1, 1.285, Z, Z + 0.027);
    S("rivet", -4.16, -3.92, 1.075, 1.1, Z + 0.01, Z + 0.035);
  });
  m.scope("door", () => {
    // the plug door stands proud of the sheet, its corners rounded; its frame round it
    const f = Z + 0.05;
    S("body", a - 0.2, b + 0.2, 1.21, 3.42, Z - 0.006, Z + 0.012);
    const r = 0.16, k = r * 0.29;
    const leaf: Ring = [
      [a + r, 1.2], [b - r, 1.2], [b - k, 1.2 + k], [b, 1.2 + r], [b, 3.3 - r], [b - k, 3.3 - k], [b - r, 3.3], [a + r, 3.3], [a + k, 3.3 - k], [a, 3.3 - r], [a, 1.2 + r], [a + k, 1.2 + k],
    ];
    sidePoly(m, "rib", s, leaf, Z + 0.005, 0.045);
    const inner = leaf.map(([u, y]): [number, number] => [u + (u < 0 ? 0.045 : -0.045), y + (y < 2 ? 0.045 : -0.045)]);
    outline(m, "seam", s, f, inner, 0.012);
    for (let i = 0; i < 9; i++) for (const u of [a + 0.55, 0.03, b - 0.55]) rivet(m, "rivet", [s * u, 1.45 + i * 0.21, s * f], [0, 0, s], 0.013);
    for (let i = 0; i < 9; i++) for (const y of [1.28, 3.22]) rivet(m, "rivet", [s * (a + 0.24 + i * 0.28), y, s * f], [0, 0, s], 0.013);
    // the hinge arms top and foot, and the cover strip over the head
    S("rib", a + 0.02, b - 0.02, 3.345, 3.385, Z + 0.005, Z + 0.06);
    for (const u of [a, b]) for (const y of [1.36, 3.13]) {
      const g = u < 0 ? -1 : 1;
      S("rib", u - 0.14 + g * 0.04, u + 0.14 + g * 0.04, y - 0.035, y + 0.035, f - 0.006, f + 0.02);
      S("rivet", u + g * 0.12 - 0.035, u + g * 0.12 + 0.035, y - 0.05, y + 0.05, Z + 0.02, f + 0.045);
    }
  });
  m.scope("door gear", () => {
    for (const [u, g] of [[a - 0.13, -1], [b + 0.13, 1]] as const) {
      sideRod(m, "rib", s, [[u, 1.16, Z + 0.06], [u, 3.28, Z + 0.06]], 0.019, 6);
      for (const y of [1.28, 1.62, 2.2, 2.95, 3.25]) S("rivet", u - 0.035, u + 0.035, y - 0.022, y + 0.022, Z + 0.005, Z + 0.088);
      // the crank at the rod's foot and the roller bracket below it
      S("rib", u - 0.05, u + 0.05, 1.08, 1.18, Z + 0.01, Z + 0.1);
      sidePoly(m, "rib", s, [[u + g * 0.28, 1.07], [u - g * 0.03, 1.13], [u - g * 0.03, 1.2], [u + g * 0.28, 1.1]], Z + 0.03, 0.05);
      sideRod(m, "rivet", s, [[u + g * 0.16, 1.1, Z + 0.06], [u + g * 0.16, 1.1, Z + 0.11]], 0.045, 8);
    }
    S("rib", a - 0.36, a - 0.06, 3.33, 3.39, Z + 0.0, Z + 0.07);
    sideRod(m, "rail", s, [[a - 0.24, 1.49, Z], [a - 0.24, 1.49, Z + 0.07], [a - 0.24, 2.51, Z + 0.07], [a - 0.24, 2.51, Z]], 0.017, 5);
    // the rail the door runs out on, and its foot rail
    S("rib", b + 0.2, 4.9, 3.14, 3.21, Z + 0.015, Z + 0.1);
    S("rail", b + 0.22, 4.88, 3.122, 3.142, Z + 0.03, Z + 0.085);
    for (const u of [1.75, 2.8, 3.85, 4.8]) S("rib", u - 0.03, u + 0.03, 3.2, 3.27, Z - 0.005, Z + 0.06);
    S("rail", a - 0.02, b + 0.02, 1.085, 1.155, Z + 0.01, Z + 0.07);
    S("rail", b + 0.3, 4.95, 1.0, 1.045, Z - 0.05, Z + 0.03);
  });
  m.scope("door lock", () => {
    const f = Z + 0.05, c: readonly [number, number] = [0.08, 1.63];
    for (let i = 0; i < 4; i++) {
      const t = (i * Math.PI) / 4, [x, y] = [Math.cos(t) * 0.095, Math.sin(t) * 0.095];
      sideRod(m, "rail", s, [[c[0] - x, c[1] - y, f + 0.04 + i * 0.001], [c[0] + x, c[1] + y, f + 0.04 + i * 0.001]], 0.016, 4);
    }
    sideRod(m, "rail", s, [[c[0], c[1], f - 0.005], [c[0], c[1], f + 0.075]], 0.042, 8);
    S("rail", c[0] - 0.2, c[0] + 0.2, c[1] - 0.016, c[1] + 0.016, f + 0.06, f + 0.085);
    for (const g of [-1, 1]) S("yellow", c[0] + g * 0.26 - 0.065, c[0] + g * 0.26 + 0.065, c[1] - 0.018, c[1] + 0.018, f + 0.058, f + 0.087);
    sideRod(m, "rib", s, [[c[0] - 0.68, 1.43, f - 0.005], [c[0] - 0.68, 1.43, f + 0.012]], 0.085, 12);
    for (const [u0, u1, y0, y1] of [[-0.78, -0.4, 1.8, 2.03], [-0.34, 0.1, 1.84, 2.03], [0.42, 0.84, 1.84, 2.03]] as const)
      for (let k = 0; k < 5; k++) patch(m, "board", s, f, u0, u1 - (k % 2) * 0.07, y1 - 0.018 - k * ((y1 - y0) / 5), y1 - k * ((y1 - y0) / 5));
  });
  lpSigns(m, s);
}

/** The paint on one side. */
function lpSigns(m: MeshBuilder, s: number): void {
  const z = Z + 0.0215, lo = Z + 0.0165; // over the ribs, and on the sill band
  numberBlock(m, "ink", s, z, -6.23, 2.765, 0.25, 0.105, 0.34, LP_NUMBER);
  loadSigns(m, "ink", "redInk", s, z, -5.09, 2.33, { box: "under", limits: ["15.5", "19.5", "23.5"], volume: "55.0", floor: "27.5", length: "14.02", tare: "16 150", brake: "18.0" });
  m.scope("sill lettering", () => {
    smallText(m, "ink", s, lo, -6.24, 1.155, "01 54 8262 158-6", 0.055, 0.031);
    outline(m, "ink", s, lo, [[-4.52, 1.13], [-4.22, 1.13], [-4.22, 1.215], [-4.52, 1.215]], 0.009);
    smallText(m, "ink", s, lo, -4.495, 1.146, "R135m", 0.055, 0.04);
    smallText(m, "ink", s, lo, -3.1, 1.15, "8.00m", 0.05, 0.032);
    for (const u of [-3.17, -2.86]) line(m, "ink", s, lo, u - 0.02, 1.175, u + 0.02, 1.175, 0.009);
    sideText(m, "ink", s, lo, -6.24, 0.985, "\u010cD", 0.05, 0.035);
    sideText(m, "ink", s, lo, 6.02, 0.985, "REV", 0.05, 0.035);
  });
  m.scope("emblem", () => {
    // the CD Cargo brackets, dark blue and blue, and the name beside them
    const u = 2.18, y = 2.33, h = 0.45, k = 1;
    const p = (mat: string, a: number, b: number, c: number, d: number) => patch(m, mat, s, z, u + a * h * k, u + b * h * k, y + c * h, y + d * h);
    p("blueDark", 0, 0.82, 0.74, 1);
    p("blueDark", 0.14, 0.42, 0.26, 0.74);
    p("blueDark", 0.14, 0.72, 0, 0.26);
    p("blue", 0.94, 1.7, 0.74, 1);
    p("blue", 1.42, 1.7, 0.26, 0.74);
    p("blue", 0.84, 1.7, 0, 0.26);
    sideText(m, "blue", s, z, u + 1.84 * h, y + h * 0.14, "Cargo", h * 0.7, h * 0.48, h * 0.125);
  });
  m.scope("right lettering", () => {
    czechText(m, "ink", s, z, 4.95, 1.985, "NAJI\u017dD\u011aJTE ZVL\u00c1\u0160\u0164 OPATRN\u011a", 0.062, 0.037);
    sideText(m, "ink", s, z, 6.05, 1.745, "UIC", 0.085, 0.048);
    for (const [u, y, w] of [[5.45, 1.555, 0.78], [5.6, 1.42, 0.63]] as const) patch(m, "ink", s, z, u, u + w, y, y + 0.012);
  });
  m.scope("card holder", () => cardHolder(m, s, Z + 0.012, -4.34, -3.99, 1.46, 1.74, "mesh", "paper"));
}

/** One end: the ribbed wall, the black headstock band's rail fittings and, at the hatch end, the platform with its railing and two ladders. */
function lpEnd(m: MeshBuilder, e: number): void {
  const X = D.body;
  const C = (mat: string, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => endBlock(m, mat, e, x0, x1, y0, y1, z0, z1);
  m.scope("end wall", () => {
    for (let i = 0; i < 16; i++) {
      const y = 3.22 - i * 0.125;
      const q: Ring = [[e * (X - 0.004), y - 0.024], [e * (X + 0.02), y - 0.016], [e * (X + 0.02), y + 0.006], [e * (X - 0.004), y + 0.024]];
      m.sweep("rib", "z", q, -1.3, q, 1.3);
    }
    for (const s of [-1, 1]) C("rib", X - 0.01, X + 0.007, 1.22, 3.44, s * 1.335, s * (Z + 0.003));
    C("seam", X - 0.005, X + 0.005, 3.465, 3.485, -1.38, 1.38);
  });
  m.scope("end fittings", () => {
    for (const s of [-1, 1]) {
      // the corner rail, black
      endRail(m, "rail", e, X, 0.1, [[1.42, s * 1.3], [2.52, s * 1.3]], 0.016);
      C("signal", X + 0.03, X + 0.12, 1.36, 1.43, s * 0.74, s * 0.84);
      bentRod(m, "rail", [[e * (X + 0.02), 1.15, s * 0.79], [e * (X + 0.075), 1.25, s * 0.79], [e * (X + 0.075), 1.37, s * 0.79]], 0.02, 5);
    }
    endFrame(m, "ink", e, X + 0.02, -1.2, -1.08, 1.72, 1.82, 0.008);
    endText(m, "ink", e, X + 0.02, -1.185, 1.74, "25", 0.06);
    endFrame(m, "ink", e, X + 0.02, -1.24, -0.8, 1.42, 1.56, 0.008);
    endText(m, "ink", e, X + 0.02, -1.22, 1.5, "LAK I", 0.04);
    endText(m, "ink", e, X + 0.02, -1.22, 1.435, "LAK PUR", 0.04);
    C("rib", X, X + 0.05, 1.5, 1.57, 0.1, 0.28);
  });
  if (e < 0) lpPlatform(m, e);
}

/** The platform at the hatch end, measured with the fitted camera: its grating 2.56 m over the rail, the railing with the folding plate and both ladders, flared out at their feet. */
function lpPlatform(m: MeshBuilder, e: number): void {
  const X = D.body, w = 0.85, out = 0.46;
  const C = (mat: string, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => endBlock(m, mat, e, x0, x1, y0, y1, z0, z1);
  const P = (x: number, y: number, z: number): Vec3 => [e * (X + x), y, z];
  m.scope("platform", () => {
    const [a, b] = order(e * (X + 0.02), e * (X + out));
    grating(m, ["rail", "mesh"], a, b, -w, w, 2.56, 0.06, 6, 24);
    // the brackets under it and the mesh guard below
    for (const s of [-1, 1]) {
      const q: Ring = [[e * X, 2.5], [e * (X + out - 0.05), 2.5], [e * (X + out - 0.05), 2.45], [e * X, 2.3]];
      m.sweep("mesh", "z", q, s * 0.6 - 0.03, q, s * 0.6 + 0.03);
    }
    for (let i = 0; i <= 5; i++) C("mesh", X + 0.03, X + 0.04, 2.1 + i * 0.07, 2.11 + i * 0.07, -0.8, 0.8);
    for (let i = 0; i <= 20; i++) C("mesh", X + 0.028, X + 0.038, 2.1, 2.46, -0.8 + i * 0.08 - 0.004, -0.8 + i * 0.08 + 0.004);
  });
  m.scope("railing", () => {
    for (const s of [-1, 1]) {
      // the outer stile runs from the ladder's foot over the platform into the top rail; the inner one hooks over at the wall
      bentRod(m, "rail", [P(0.33, 1.2, s * 1.0), P(out - 0.02, 2.5, s * (w + 0.02)), P(out - 0.02, 3.6, s * 0.78), P(out - 0.02, 3.72, s * 0.66), P(out - 0.02, 3.72, s * 0.3)], 0.02, 6);
      bentRod(m, "rail", [P(0.1, 1.2, s * 1.04), P(0.12, 2.5, s * (w + 0.06)), P(0.12, 3.3, s * 0.88), P(0.08, 3.38, s * 0.87), P(-0.01, 3.38, s * 0.87)], 0.02, 6);
      for (let i = 0; i < 4; i++) {
        const y = 1.36 + i * 0.29, t = (y - 1.2) / 1.3;
        m.rod("rail", P(0.33 + 0.11 * t, y, s * (1.0 - 0.13 * t)), P(0.1 + 0.02 * t, y, s * (1.04 - 0.13 * t)), 0.014, 5);
      }
      for (const y of [1.45, 2.3]) m.rod("rail", P(0.11, y, s * 0.98), P(-0.005, y, s * 0.98), 0.016, 5);
      m.rod("rail", P(out - 0.02, 2.96, s * 0.825), P(out - 0.02, 2.96, s * 0.0), 0.016, 5);
      m.rod("rail", P(out - 0.02, 2.93, s * 0.29), P(out - 0.02, 3.78, s * 0.29), 0.024, 5);
    }
    // the plate between the posts with the slot it is lifted by
    C("rail", X + out - 0.035, X + out - 0.01, 3.52, 3.72, -0.3, 0.3);
    C("rail", X + out - 0.034, X + out - 0.011, 3.78, 3.86, -0.25, 0.25);
    for (const s of [-1, 1]) C("rail", X + out - 0.0345, X + out - 0.0105, 3.718, 3.782, s * 0.1, s * 0.29);
  });
  m.scope("warning signs", () => {
    for (const z of [-1.1, 1.1]) {
      const x = e * (X + 0.024);
      m.facets("warning", [[x, 2.66, z - 0.1], [x, 2.66, z + 0.1], [x, 2.84, z]], [e, 0, 0]);
      // the flash: a bolt broken in the middle
      const q = (a: number, b: number): Vec3 => [x + e * 0.003, 2.68 + b, z - e * a];
      m.facets("ink", [q(0.012, 0.1), q(-0.024, 0.042), q(0.0, 0.048), q(0.004, 0.056), q(0.024, 0.056), q(-0.008, 0.0)], [e, 0, 0]);
    }
  });
  m.scope("hatch", () => {
    // the pipe across the hatch's foot
    m.rod("mesh", P(-0.1, 3.78, -0.325), P(-0.1, 3.78, 0.325), 0.022, 6);
    m.rod("mesh", P(-0.25, 3.76, -0.325), P(-0.25, 3.76, 0.325), 0.03, 6);
  });
}

/** The roof: the arched sheet with its seams, the hatch bay cut out of its rear end, the joint in the middle and four ventilators. */
function lpRoof(m: MeshBuilder): void {
  const X = D.body + 0.02, xn = -D.body + D.notch.depth, n = LP_ROOF.length;
  m.scope("roof", () => {
    roofSheet(m, "roof", LP_ROOF, 0.02, xn, X);
    roofSheet(m, "roof", LP_ROOF.slice(0, 6), 0.02, -X, xn);
    roofSheet(m, "roof", LP_ROOF.slice(n - 6), 0.02, -X, xn);
    for (let i = 1; i < n - 1; i++) {
      const p = LP_ROOF[i]!, a = LP_ROOF[i - 1]!, b = LP_ROOF[i + 1]!;
      if (i === 6) continue;
      const near = i === 5 || i === 7;
      roofSeam(m, "seam", p[0] * (near ? 1.06 : 1), p[1] - (near ? 0.004 : 0), -(b[1] - a[1]), b[0] - a[0], near ? xn + 0.03 : -X + 0.005, X - 0.005, 0.026);
    }
    // a seam between each two corners, except where the crown's own two lie
    for (let i = 0; i < n - 1; i++) {
      const a = LP_ROOF[i]!, b = LP_ROOF[i + 1]!;
      if (i === 5 || i === 6) roofSeam(m, "seam", (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, -(b[1] - a[1]), b[0] - a[0], xn + 0.03, X - 0.005, 0.026);
      else roofSeam(m, "seam", (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, -(b[1] - a[1]), b[0] - a[0], -X + 0.005, X - 0.005, 0.026);
    }
    roofSheet(m, "rib", LP_ROOF.map(([z, y]): [number, number] => [z * 1.006, y + 0.012]), 0.025, -0.04, 0.04, false);
  });
  m.scope("roof ventilators", () => {
    for (const [x, z] of [[-0.38, 0.3], [0.14, 0.3], [-0.12, -0.3], [0.4, -0.3]] as const) {
      m.prism("rib", ngon(10, 0.075, 0, x, z), 4.1, 4.215);
      m.prism("rib", ngon(12, 0.115, 0, x, z), 4.21, 4.27);
      m.cap("rib", ngon(12, 0.115, 0, x, z), 4.21, false);
      m.prism("rail", ngon(8, 0.05, 0, x, z), 4.268, 4.28);
    }
  });
}

/** The walls and the floor: the full section, and at the rear end the two horns beside the hatch bay. */
function lpShell(m: MeshBuilder): void {
  const X = D.body, xn = -X + D.notch.depth;
  const core = LP_ROOF.map(([z, y]): [number, number] => [Math.sign(z) * (Math.abs(z) > Z ? Z : Math.abs(z) * 0.985), y - 0.024]);
  const sec: Ring = [[-Z, D.sill], ...core, [Z, D.sill]];
  m.sweep("body", "x", sec, xn, sec, X);
  // the section cut level at the hatch's foot
  const yn = D.notch.y, below = core.filter(([, y]) => y < yn), k = below.length / 2;
  const p = core[k - 1]!, q = core[k]!, zc = -(p[0] + ((q[0] - p[0]) * (yn - p[1])) / (q[1] - p[1]));
  const low: Ring = [[-Z, D.sill], ...core.slice(0, k), [-zc, yn], [zc, yn], ...core.slice(core.length - k), [Z, D.sill]];
  m.sweep("body", "x", low, -X, low, xn);
  const h = D.notch.half;
  for (const s of [-1, 1]) {
    const arch = core.slice(k, 6).map(([z, y]): [number, number] => [-s * z, y]);
    const horn: Ring = [[s * h, yn], [s * zc, yn], ...arch.map(([z, y], i): [number, number] => [i === arch.length - 1 ? s * h : z, y])];
    m.sweep("body", "x", horn, -X, horn, xn);
  }
}

/** The whole Ibbhps. */
export function drawLp(m: MeshBuilder): void {
  m.scope("body", () => {
    m.scope("walls", () => lpShell(m));
    for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => lpSide(m, s));
    for (const e of [1, -1]) m.scope(e > 0 ? "front wall" : "rear wall", () => lpEnd(m, e));
    lpRoof(m);
  });
  m.scope("underframe", () => {
    underframe(m, 6.3, 0.95, D.sill, [-5.6, -4.6, -3.4, -1.1, 1.1, 3.4, 4.6, 5.6]);
    for (const s of [-1, 1]) {
      m.scope("door steps", () => {
        for (const u of [-1.55, -1.02]) sideRod(m, "rail", s, [[u, 1.08, 1.25], [u, 0.47, 1.3]], 0.02, 4);
        sideBlock(m, "rail", s, -1.55, -1.02, 0.75, 0.785, 1.25, 1.32);
        sideBlock(m, "rail", s, -1.575, -0.995, 0.45, 0.485, 1.25, 1.37);
        sideRod(m, "rail", s, [[0.66, 1.0, 1.25], [0.66, 0.56, 1.28], [1.14, 0.56, 1.28], [1.14, 1.0, 1.25]], 0.016, 5);
      });
      m.scope("rope hooks", () => { for (const u of [-5.78, 5.78]) ropeHook(m, "yellow", s, u, 0.9, Z - 0.014, 0.8); });
      handwheel(m, "signal", s, s * 2.68, 0.68, 1.24, 0.215);
      brakePlates(m, s, 1.1, 0.72, [[-0.45, "signal"], [0.15, "yellow"]]);
    }
    brakeGear(m, 3.3, 0.72);
  });
  m.scope("running gear", () => { for (const x of [-D.axle, D.axle]) linkAxle(m, x); });
  for (const e of [1, -1]) m.scope(e > 0 ? "front end" : "rear end", () => endGear(m, e, { head: D.head, beam: 6.42, half: 1.36, y0: 0.9, y1: 1.215, beamMat: "beam", casing: "casing", step: "casing", steps: [-1, 1], tread: "rail" }));
}
