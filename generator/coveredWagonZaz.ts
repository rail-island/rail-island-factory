// The covered freight wagon's "Zaz" body: the sliding-roof Taes 81 54 0812 752-1 of CD Cargo,
// the CSD's Has (Zaz) 31 54 270 1 451-1 as renumbered (Vagonka Ceska Lipa, 1965-1973). Measured with a
// camera fitted to photo-csd-has-zaz-taes1.jpg (2 px mean error), the end at 264 px/m on
// photo-csd-has-zaz-taes2.jpg, the roof on photo-csd-has-roof-1.jpg; the paint after
// photo-taes-praha-vrsovice-2018.jpg, which gives 16.52 m over the buffers. Called by coveredWagon.ts.
// See docs/models/wagons.md.

import type { MaterialSpec, MeshBuilder, Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { bentRod, handwheel, line, outline, patch, ropeHook, sideBlock, sideText, smallText, table } from "./openWagonKit.ts";
import { brakeGear, brakePlates, endGear, plateBogie, sideRod, underframe } from "./coveredWagonGear.ts";
import { brace, endBlock, endFrame, endRail, endText, grating, handrail, lampBracket, loadSigns, numberBlock, rivet, rivetedPost, roofSeam, roofSheet, shutter } from "./coveredWagonBody.ts";

/** The Taes's own paint: brick red faded by the sun. */
export const ZAZ_PALETTE: Record<string, MaterialSpec> = {
  body: { color: "#9c4a46", roughness: 0.75 },
  rib: { color: "#a5544e", roughness: 0.72 },
  rivet: { color: "#7b3935", roughness: 0.78 },
  roof: { color: "#96534b", roughness: 0.8 },
  seam: { color: "#7d4038", roughness: 0.85 },
  walk: { color: "#8a4a3c", roughness: 0.85 },
  slot: { color: "#3d2521", roughness: 0.9 },
  beam: { color: "#96453f", roughness: 0.72 },
  casing: { color: "#7f3d39", roughness: 0.7 },
  mesh: { color: "#6e3a31", roughness: 0.85 },
  ink: { color: "#ece8e4", roughness: 0.6 },
  redInk: { color: "#e25a4e", roughness: 0.6 },
  board: { color: "#2b2323", roughness: 0.8 },
};

/** The Taes's dimensions, m. */
export const ZAZ_DIMS = {
  head: 8.26, body: 7.64, bogie: 5.25,
  hw: 1.37, sill: 1.24, sole: 0.95, eave: 3.58,
  /** The heavy posts between the bays and the door posts, left half; the right half mirrors them. */
  posts: [6.33, 5.16, 3.9, 2.63] as readonly number[], stiles: [1.95, 1.3, 0.64] as readonly number[],
};

/** A roof half's line (z, y) from edge to edge; the rear half stands `lift` higher and laps over the front one. */
export const ZAZ_ROOF: Ring = [[-1.37, 3.61], [-1.28, 3.78], [-0.6, 4.05], [0, 4.08], [0.6, 4.05], [1.28, 3.78], [1.37, 3.61]];
export const ZAZ_LIFT = 0.05;

const D = ZAZ_DIMS;
const Z = D.hw;

/** The number block; the check digit is valid. */
export const ZAZ_NUMBER = { lines: [["81", ""], ["54", "CZ-\u010cDC"], ["0812 752-1", ""]] as ReadonlyArray<readonly [string, string]>, cls: "Taes", type: "427.2" };

/** One side: four shutter bays, four braced bays, the two door leaves with their stiles, the hood over their rail, the sole bar and the paint. */
function zazSide(m: MeshBuilder, s: number): void {
  const mats = ["rib", "rivet"] as const;
  const S = (mat: string, u0: number, u1: number, y0: number, y1: number, z0: number, z1: number) => sideBlock(m, mat, s, u0, u1, y0, y1, z0, z1);
  const f = Z + 0.05; // the door's face
  m.scope("posts", () => {
    for (const g of [-1, 1]) {
      for (const u of D.posts) rivetedPost(m, mats, s, g * u, 0.97, u === 2.63 || u === 3.9 ? 3.4 : 3.5, Z, 0.08, 6);
      S("rib", Math.min(g * 7.46, g * 7.635), Math.max(g * 7.46, g * 7.635), 0.84, D.eave - 0.01, Z - 0.012, Z + 0.014);
      for (let i = 0; i < 8; i++) rivet(m, "rivet", [s * g * 7.5, 1.05 + i * 0.33, s * (Z + 0.014)], [0, 0, s]);
    }
  });
  m.scope("sheets", () => {
    for (const g of [-1, 1]) {
      const [a, b] = g < 0 ? [-7.46, -2.72] : [2.72, 7.46];
      S("rib", a!, b!, D.sill - 0.004, 1.34, Z - 0.01, Z + 0.007);
      S("rib", a!, b!, 3.44, D.eave - 0.012, Z - 0.01, Z + 0.009);
      for (const u of [6.9, 5.75, 4.53, 3.26]) for (const d of [-0.3, 0, 0.3]) rivet(m, "rivet", [s * (g * u + d), 1.29, s * (Z + 0.007)], [0, 0, s]);
    }
  });
  for (const u of [-6.9, -5.745, 5.745, 6.9]) shutter(m, mats, s, Z, u, 0.45, 2.8, 3.35, 1.98);
  m.scope("braces", () => {
    for (const g of [-1, 1]) {
      brace(m, "rib", s, Z, g * 4.0, 1.32, g * 5.02, 3.41, 0.06, true);
      brace(m, "rib", s, Z, g * 2.76, 1.1, g * 3.76, 3.41, 0.06, true);
      S("rib", g * 5.16 - 0.09, g * 5.16 + 0.09, 2.27, 2.41, Z + 0.07, Z + 0.15);
    }
  });
  m.scope("doors", () => {
    for (const [a, b] of [[-2.56, 0.03], [0.055, 2.56]] as const) {
      S("body", a, b, 1.2415, 3.43, Z + 0.006, f);
      S("rib", a + 0.02, b - 0.02, 1.245, 1.36, f - 0.01, f + 0.01);
      S("rib", a + 0.02, b - 0.02, 3.33, 3.425, f - 0.01, f + 0.01);
    }
    for (const g of [-1, 1]) for (const u of D.stiles) rivetedPost(m, mats, s, g * u, 1.246, 3.424, f, 0.05, 5);
    for (const u of [-2.5, -0.035, 0.12, 2.5]) S("rib", u - 0.05, u + 0.05, 1.243, 3.427, f - 0.008, f + 0.013);
    // the handles and the bolt at the meeting edges, and the small hatch at the foot of the second leaf
    for (const u of [-0.02, 0.13]) handrail(m, "rib", s, f + 0.01, u, 2.25, 2.48, 0.055, 0.013);
    S("rivet", -0.1, 0.2, 2.08, 2.13, f + 0.01, f + 0.05);
    S("rivet", 0.02, 0.09, 2.04, 2.17, f + 0.04, f + 0.085);
    S("rib", 0.2, 0.56, 1.38, 1.72, f - 0.004, f + 0.02);
    S("rivet", 0.18, 0.58, 1.69, 1.73, f + 0.01, f + 0.045);
    S("rivet", 0.33, 0.43, 1.42, 1.46, f + 0.01, f + 0.05);
  });
  m.scope("door rails", () => {
    const u0 = -5.2, u1 = 5.2;
    const at = (q: Ring): Ring => q.map(([z, y]): [number, number] => [s * z, y]);
    for (const q of [at([[Z - 0.01, 3.56], [Z + 0.17, 3.52], [Z + 0.17, 3.505], [Z - 0.01, 3.542]]), at([[Z + 0.156, 3.512], [Z + 0.17, 3.512], [Z + 0.17, 3.43], [Z + 0.156, 3.43]])])
      m.sweep("rib", "x", q, Math.min(s * u0, s * u1), q, Math.max(s * u0, s * u1));
    S("rivet", u0 + 0.05, u1 - 0.05, 3.435, 3.49, Z + 0.085, Z + 0.125);
    for (const g of [-1, 1]) for (const u of [4.53, 3.26, 1.3]) S("rib", g * u - 0.03, g * u + 0.03, 3.44, 3.53, Z - 0.005, Z + 0.086);
    // the lower rail on the sole bar
    S("rivet", -5.3, 5.3, 1.155, 1.2, Z + 0.0, Z + 0.12);
  });
  m.scope("sole bar", () => {
    S("beam", -7.46, 7.46, D.sole, D.sill + 0.001, Z - 0.09, Z - 0.035);
    S("rib", -7.46, 7.46, D.sole - 0.012, D.sole + 0.012, Z - 0.12, Z + 0.012);
    for (const u of [-4.9, 4.9]) S("casing", u - 0.1, u + 0.1, 1.03, 1.12, Z - 0.04, Z + 0.06);
  });
  zazSigns(m, s);
}

/** The paint on one side. */
function zazSigns(m: MeshBuilder, s: number): void {
  const z = Z + 0.0005, sb = Z - 0.0345;
  numberBlock(m, "ink", s, z, -6.2, 1.85, 0.155, 0.105, 0.2, ZAZ_NUMBER);
  loadSigns(m, "ink", "redInk", s, z, -5.04, 2.45, { box: "over", limits: ["40.3", "48.3", "48.3"], volume: "95.0", floor: "40.0", length: "15.28", tare: "23 700", brake: "30.0" });
  m.scope("small signs", () => {
    table(m, "ink", s, z, -4.32, -4.02, 2.42, 2.64, [-4.17], [2.53], 0.009);
    smallText(m, "ink", s, z, -4.3, 2.445, "90", 0.06, 0.045);
    smallText(m, "ink", s, z, -4.15, 2.445, "55.0", 0.06, 0.026);
    smallText(m, "ink", s, z, -4.12, 2.555, "C", 0.06, 0.04);
    smallText(m, "ink", s, z, -4.305, 2.56, "CZ", 0.05, 0.036);
    sideText(m, "ink", s, z, -4.72, 1.4, "16.52m", 0.055, 0.034);
    for (const u of [-4.77, -4.42]) line(m, "ink", s, z, u - 0.025, 1.428, u + 0.025, 1.428, 0.01);
    smallText(m, "ink", s, sb, -7.05, 1.07, "81 54 0812 752-1", 0.05, 0.028);
    outline(m, "ink", s, sb, [[-3.66, 1.03], [-3.3, 1.03], [-3.3, 1.14], [-3.66, 1.14]], 0.009);
    smallText(m, "ink", s, sb, -3.63, 1.058, "R 75 m", 0.055, 0.04);
    outline(m, "ink", s, sb, [[-3.29, 1.03], [-2.93, 1.03], [-2.93, 1.14], [-3.29, 1.14]], 0.009);
    line(m, "ink", s, sb, -3.16, 1.055, -3.25, 1.085, 0.009);
    line(m, "ink", s, sb, -3.25, 1.085, -3.16, 1.115, 0.009);
    smallText(m, "ink", s, sb, -3.13, 1.058, "2 10", 0.055, 0.036);
    sideText(m, "ink", s, z, 7.05, 1.45, "UIC", 0.1, 0.055);
  });
  m.scope("card holder", () => {
    sideBlock(m, "board", s, -6.78, -6.47, 1.42, 1.7, Z - 0.004, Z + 0.012);
    patch(m, "paper", s, Z + 0.012, -6.74, -6.55, 1.46, 1.64);
  });
}

/** One end: the wall between two posts carrying the platform, at the front end with its railing and the ladder, the instruction board, footboard and grabs. */
function zazEnd(m: MeshBuilder, e: number): void {
  const X = D.body;
  // read from outside, left to right: v = -e * z
  const C = (mat: string, x0: number, x1: number, y0: number, y1: number, v0: number, v1: number) => endBlock(m, mat, e, x0, x1, y0, y1, -e * v0, -e * v1);
  const P = (x: number, y: number, v: number): Vec3 => [e * (X + x), y, -e * v];
  m.scope("end wall", () => {
    for (const g of [-1, 1]) {
      C("rib", X - 0.012, X + 0.012, 0.84, D.eave - 0.012, g * 1.24, g * (Z + 0.0135));
      for (let i = 0; i < 8; i++) rivet(m, "rivet", [e * (X + 0.012), 1.2 + i * 0.31, g * 1.31], [e, 0, 0]);
      C("rib", X - 0.005, X + 0.11, 0.88, 3.72, g * 0.58, g * 0.665);
      C("rib", X - 0.01, X + 0.009, 3.44, D.eave - 0.014, g * 0.666, g * 1.239);
      C("rib", X - 0.01, X + 0.009, 1.1, 1.17, g * 0.666, g * 1.239);
      for (const v of [0.8, 0.95, 1.1]) rivet(m, "rivet", [e * (X + 0.009), 1.135, -e * g * v], [e, 0, 0]);
    }
    C("rib", X - 0.01, X + 0.009, 3.44, D.eave - 0.014, -0.579, 0.579);
    C("rib", X - 0.01, X + 0.009, 1.1, 1.17, -0.579, 0.579);
    C("seam", X - 0.01, X + 0.004, 1.17, 3.44, 0.985, 0.995);
  });
  m.scope("end platform", () => {
    grating(m, ["rib", "mesh"], ...spanX(e, X - 0.28, X + 0.1), -0.578, 0.578, 3.735, 0.05, 3, 10);
    if (e < 0) return; // the railing and the ladder stand at the front end only
    bentRod(m, "rib", [P(0.12, 3.5, -0.62), P(0.12, 4.24, -0.62), P(0.12, 4.34, -0.52), P(0.12, 4.34, 0.52), P(0.12, 4.24, 0.62), P(0.12, 3.5, 0.62)], 0.02, 6);
    m.rod("rib", P(0.12, 4.0, -0.62), P(0.12, 4.0, 0.62), 0.016, 5);
  });
  if (e > 0) m.scope("ladder", () => {
    for (const v of [-1.15, -0.81]) {
      bentRod(m, "rib", [P(0.1, 1.1, v), P(0.1, v < -1 ? 3.95 : 3.36, v)], 0.014, 4);
      for (const y of [1.2, 3.3]) m.rod("rib", P(-0.005, y, v), P(0.1, y, v), 0.014, 4);
    }
    for (let i = 0; i < 7; i++) C("rib", X + 0.088, X + 0.112, 1.12 + i * 0.365, 1.145 + i * 0.365, -1.15, -0.81);
    // the grab on the roof beside it
    bentRod(m, "rib", [P(-0.2, 3.86, -1.0), P(-0.2, 4.1, -1.0), P(-0.2, 4.26, -0.74), P(-0.2, 4.02, -0.7)], 0.014, 4);
  });
  m.scope("end fittings", () => {
    C("board", X - 0.005, X + 0.014, 1.86, 2.56, -0.29, 0.23);
    endFrame(m, "ink", e, X + 0.014, -0.28, 0.22, 1.87, 2.55, 0.012);
    const at = (v: number, y: number): Vec3 => [e * (X + 0.018), y, -e * v];
    for (let b = 0; b < 5; b++) for (let k = 0; k < 4; k++) {
      const y = 2.5 - b * 0.128 - k * 0.026, w = k === 0 ? 0.13 : 0.43 - ((b + k) % 3) * 0.05;
      const q = [at(-0.255, y), at(-0.255 + w, y), at(-0.255 + w, y - 0.012), at(-0.255, y - 0.012)];
      m.facets("ink", [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [e, 0, 0]);
    }
    endRail(m, "rib", e, X, 0.07, [[2.73, -e * -0.35], [2.73, -e * 0.27]]);
    endRail(m, "rib", e, X, 0.07, [[2.4, -e * 0.7], [2.4, -e * 1.22]]);
    C("rib", X - 0.005, X + 0.16, 1.5, 1.53, -0.42, 0.44);
    for (const v of [-0.38, 0.4]) C("rib", X - 0.005, X + 0.02, 1.48, 1.62, v - 0.06, v + 0.06);
    for (const v of [-1.19, 1.12]) lampBracket(m, "rib", e, X, 1.42, -e * v);
    C("rib", X - 0.005, X + 0.03, 1.2, 1.28, 0.8, 1.07);
    for (const g of [-1, 1]) endRail(m, "rib", e, X, 0.06, [[1.3, g * 1.3], [3.4, g * 1.3]], 0.015);
    endText(m, "ink", e, X, -1.0, 1.36, "10", 0.07);
    endFrame(m, "ink", e, X, -1.022, -0.89, 1.34, 1.452, 0.009);
  });
}

/** Two |x| of end e as a span of model x. */
const spanX = (e: number, a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);

/** The sliding roof: two halves of three slopes a side, the rear one over the front, the slotted walkways either side of the ridge rod, lifting eyes, and the gables at the ends. */
function zazRoof(m: MeshBuilder): void {
  for (const h of [-1, 1]) {
    const dy = h < 0 ? ZAZ_LIFT : 0;
    const top = ZAZ_ROOF.map(([z, y]): [number, number] => [z * (h < 0 ? 1.012 : 1), y + (Math.abs(z) > 1.3 ? dy * 0.2 : dy)]);
    const [x0, x1] = h < 0 ? [-7.3, 0.12] : [-0.05, 7.3];
    m.scope(h < 0 ? "rear roof half" : "front roof half", () => {
      roofSheet(m, "roof", top, 0.02, x0!, x1!);
      // the crease above the steep edge
      for (const i of [1, 5]) roofSeam(m, "seam", top[i]![0], top[i]![1], Math.sign(top[i]![0]), 1, x0! + 0.01, x1! - 0.01, 0.018);
      // the turned-down rims across its ends
      const rim = top.map(([z, y]): [number, number] => [z * 1.003, y + 0.014]);
      const outer = h < 0 ? x0! : x1!, inner = h < 0 ? x1! : x0!;
      for (const x of [outer - h * 0.05, ...(h < 0 ? [inner - 0.05] : [])]) roofSheet(m, "seam", rim, 0.03, x - 0.03, x + 0.03);
      m.scope("roof walkways", () => {
        const a = h < 0 ? x0! + 0.25 : 0.35, b = h < 0 ? -0.05 : x1! - 0.25, y = 4.05 + dy;
        for (const g of [-1, 1]) {
          const z = g * 0.42, yw = y + 0.03;
          m.sweep("walk", "x", [[z - 0.13, yw], [z + 0.13, yw], [z + 0.13, yw + 0.016], [z - 0.13, yw + 0.016]], a, [[z - 0.13, yw], [z + 0.13, yw], [z + 0.13, yw + 0.016], [z - 0.13, yw + 0.016]], b);
          for (const d of [-0.137, 0.137]) block2(m, "walk", a, b, yw - 0.03, yw + 0.04, z + d);
          const n = 30, p = (b - a) / n;
          for (let i = 0; i < n; i++) {
            const x = a + (i + 0.5) * p, t = p * 0.27, q = (px: number, pz: number): Vec3 => [px, yw + 0.019, pz];
            m.facets("slot", [q(x - t, z - 0.1), q(x + t, z - 0.1), q(x + t, z + 0.1), q(x - t, z - 0.1), q(x + t, z + 0.1), q(x - t, z + 0.1)], [0, 1, 0]);
          }
          for (const x of [a - 0.1, b + (h < 0 ? -0.0 : 0.1)]) if (x < 0 === h < 0) bentRod(m, "seam", [[x, y, z - 0.06], [x, y + 0.085, z], [x, y, z + 0.06]], 0.012, 4);
        }
        // the pull at the joint
        bentRod(m, "seam", [[-h * 0.25, y + 0.03, -h * 0.16], [-h * 0.25, y + 0.11, -h * 0.16], [h * 0.35, y + 0.11, -h * 0.16], [h * 0.35, y + 0.03, -h * 0.16]], 0.014, 4);
        m.rod("seam", [x0! + 0.03, 4.1 + dy, 0], [x1! - 0.03, 4.1 + dy, 0], 0.024, 6);
      });
    });
  }
  m.scope("gables", () => {
    for (const e of [-1, 1]) {
      const dy = e < 0 ? ZAZ_LIFT : 0;
      const q: Ring = [[-1.3, 3.56], [-1.22, 3.74], [-0.58, 4.01 + dy], [0, 4.04 + dy], [0.58, 4.01 + dy], [1.22, 3.74], [1.3, 3.56]];
      m.sweep("body", "x", q, Math.min(e * 7.22, e * 7.25), q, Math.max(e * 7.22, e * 7.25));
    }
  });
}

/** A thin upright strip along x at z. */
function block2(m: MeshBuilder, mat: string, x0: number, x1: number, y0: number, y1: number, z: number): void {
  const q: Ring = [[z - 0.006, y0], [z + 0.006, y0], [z + 0.006, y1], [z - 0.006, y1]];
  m.sweep(mat, "x", q, x0, q, x1);
}

/** The whole Taes. */
export function drawZaz(m: MeshBuilder): void {
  m.scope("body", () => {
    m.scope("walls", () => {
      const sec: Ring = [[-Z, D.sill], [Z, D.sill], [Z, D.eave], [-Z, D.eave]];
      m.sweep("body", "x", sec, -D.body, sec, D.body);
      // the curb the roof halves run on
      for (const s of [-1, 1]) sideBlock(m, "rib", s, -7.63, 7.63, D.eave - 0.01, D.eave + 0.03, Z - 0.1, Z - 0.02);
    });
    for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => zazSide(m, s));
    for (const e of [1, -1]) m.scope(e > 0 ? "front wall" : "rear wall", () => zazEnd(m, e));
    zazRoof(m);
  });
  m.scope("underframe", () => {
    underframe(m, 7.5, 0.97, D.sill, [-7.0, -5.25, -3.4, -1.1, 1.1, 3.4, 5.25, 7.0], false);
    for (const s of [-1, 1]) {
      m.scope("door steps", () => {
        for (const [u0, u1, y] of [[-0.45, 0.42, 0.56], [2.07, 2.6, 0.52]] as const) sideRod(m, "rib", s, [[u0, 1.0, Z - 0.03], [u0, y, Z], [u1, y, Z], [u1, 1.0, Z - 0.03]], 0.018, 4);
        sideRod(m, "rib", s, [[-2.43, 0.95, Z - 0.06], [-2.43, 0.76, Z - 0.04], [-1.75, 0.76, Z - 0.04], [-1.75, 0.95, Z - 0.06]], 0.016, 4);
      });
      m.scope("rope hooks", () => {
        for (const u of [-6.05, 6.05]) {
          sideBlock(m, "yellow", s, u - 0.03, u + 0.27, 1.05, 1.2, Z - 0.04, Z + 0.05);
          ropeHook(m, "yellow", s, u, 0.96, Z + 0.0, 1.05);
        }
      });
      handwheel(m, "signal", s, -7.14, 0.885, Z + 0.06, 0.21);
      brakePlates(m, s, 1.25, 0.8, [[0.75, "signal"], [1.05, "yellow"]]);
    }
    brakeGear(m, 3.2, 0.74);
  });
  m.scope("running gear", () => {
    m.scope("front bogie", () => plateBogie(m, D.bogie));
    m.scope("rear bogie", () => plateBogie(m, -D.bogie));
  });
  for (const e of [1, -1]) m.scope(e > 0 ? "front end" : "rear end", () => endGear(m, e, { head: D.head, beam: 7.672, half: 1.3, y0: 0.7, y1: 1.235, beamMat: "beam", casing: "casing", step: "casing", steps: [-1, 1], tread: "casing" }));
}
