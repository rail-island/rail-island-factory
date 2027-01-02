// CD Cargo's Eanos high-sided open wagon: the Eas open wagon's `type` value `eanos`
// (proc-vehicle-eas-open-wagon, wagons.ts), drawn after the photograph of 31 54 5380 496-7 in
// CD Cargo's wine red (assets/cd-cargo-eanos/, SOURCES.md), its end wall after the sister
// 5377 850-8 and its Y25 bogies after photo-eanos-plzen3.jpg and -4.jpg.
//
// Published figures (Rail Cargo Group's fact sheet for the 5376, 5377 and 5380): 15.74 m over
// the buffers, bogie pivots 10.70 m apart, 14.49 m by 2.72 m by 2.10 m inside, floor 1.24 m and
// top 3.34 m over the rail, 920 mm wheels. Measured by solving the photograph's camera from the
// bogies and corners (1 px a point): ten stanchions a side at 0.66, 2.0, 3.35, 4.2 and 5.4 m
// either side of the middle, the one door between the two left of them, the plate's weld at
// 1.56 m and the sole's at 1.24 m, every sign's place.
//
// What names it: the smooth wine red side with one narrow door a side and wide flat stanchions,
// the rim standing out over them, the fixed end walls with two stanchions and a wedge-shaped
// rib, the orange grab rails bowed round the right-hand corner, the white CD Cargo logo.
//
// Its loads (docs/models/loads.md): a heap each of coal, iron ore, grain, stone and sand, and
// sixteen bundles of logs laid across it, a bundle a step.
//
// Metres, +X forward, +Y up, +Z right; the sides in u (openWagonKit.ts). See docs/models/wagons.md.

import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { GameProperties } from "./design.ts";
import { block, side } from "./vehicleParts.ts";
import { WAGON_PALETTE, Wagon } from "./wagonParts.ts";
import { BULK_LOOKS, LOAD_PALETTE, bulkLoads, itemLoadPart } from "./loadKit.ts";
import { wagonLod, type WagonLodItem } from "./lodClassic.ts";
import {
  OPEN_WAGON_PALETTE, Y25_WB, areaSign, bentRod, boxSign, buffers, cardHolder, cargoLogo, drawGear, handwheel, hatPost, lashingEye, line, logBundle, order,
  outline, patch, rimSection, ropeHook, shunterStep, sideBlock, sidePoly, sideText, smallText, table, y25Bogie,
} from "./openWagonKit.ts";

// ---------------------------------------------------------------------------
// Measures

export const EANOS = {
  /** Half the length over the buffer heads (15.74 m) and the headstocks' faces. */
  head: 15.74 / 2, beam: 7.27,
  /** The end walls' inner faces (14.49 m apart), the corner posts' ends and the rim's. */
  inner: 14.49 / 2, post: 7.4, rim: 7.45,
  /** Half widths: inside (2.72 m), the side sheet's outer face, the stanchions' faces, the rim's. */
  hwIn: 1.36, hw: 1.385, postHw: 1.465, rimHw: 1.52,
  /** Heights: the side's foot, the floor (1.24 m), the rim's foot and the top (3.34 m). */
  foot: 0.97, floor: 1.24, rimFoot: 3.17, top: 3.34,
  /** The bogie pivots (10.70 m) and the buffers' height. */
  centre: 10.7 / 2, bufferY: 1.06,
  /** The stanchions, and the door's two posts among them. */
  posts: [-5.4, -4.2, -3.35, -2.0, -0.66, 0.66, 2.0, 3.35, 4.2, 5.4], door: [-5.4, -4.2] as readonly [number, number],
  /** The handbrake wheel's place along the wagon (model x, on both sides). */
  brakeX: -2.74,
};

/** The photographed unit's number (photo-szatymaz-...jpg; the file's title agrees). */
export const EANOS_NUMBER = "31 54 5380 496-7";

/** Whether a 12-digit UIC wagon number's check digit verifies (weights 2, 1, ... from the left over 11 digits). */
export function uicCheckDigitOk(n: string): boolean {
  const d = n.replace(/\D/g, "").split("").map(Number);
  if (d.length !== 12) return false;
  let sum = 0;
  for (let i = 0; i < 11; i++) {
    const p = d[i]! * (i % 2 === 0 ? 2 : 1);
    sum += Math.floor(p / 10) + (p % 10);
  }
  return (10 - (sum % 10)) % 10 === d[11];
}

const PALETTE: Record<string, MaterialSpec> = {
  ...LOAD_PALETTE,
  ...OPEN_WAGON_PALETTE,
  // CD Cargo's wine red, the stanchions and the rim a little greyer where the light falls on them
  body: { color: "#852a37", roughness: 0.6 },
  bodyEdge: { color: "#7a303c", roughness: 0.65 },
  bodyDark: { color: "#5a1d28", roughness: 0.75 },
  rim: { color: "#854450", roughness: 0.65 },
  inside: { color: "#5d3a35", roughness: 0.9 },
  insideDark: { color: "#452a27", roughness: 0.92 },
  sillGrey: { color: "#5e4a45", roughness: 0.85 },
  card: { color: "#4c5a52", roughness: 0.7 },
  letter: { color: "#f0eeea", roughness: 0.6 },
  orange: { color: "#eb9a25", roughness: 0.5 },
  redPaint: { color: "#d2283c", roughness: 0.45 },
};

export const EANOS_GAME: GameProperties = { weight: 24, power: 0, maxspeed: 100, accel: null };

// ---------------------------------------------------------------------------
// The sides

function eanosDoor(m: MeshBuilder, s: number): void {
  const E = EANOS;
  const [a, b] = E.door;
  const y0 = 1.23, y1 = 3.08, p = a + 0.2, q = b - 0.1;
  m.scope("opening", () => {
    sideBlock(m, "bodyDark", s, a + 0.05, b - 0.05, y0 - 0.023, E.rimFoot + 0.01, E.hw - 0.015, E.hw + 0.012);
    sideBlock(m, "sillGrey", s, a + 0.06, b - 0.06, 1.0, y0, E.hw - 0.013, E.hw + 0.02);
  });
  m.scope("leaf", () => {
    sideBlock(m, "body", s, p + 0.02, q - 0.02, y0 + 0.02, y1 - 0.02, E.hw, E.hw + 0.03);
    sideBlock(m, "bodyEdge", s, p, q, y0, y0 + 0.06, E.hw + 0.004, E.hw + 0.06);
    sideBlock(m, "bodyEdge", s, p, q, y1 - 0.055, y1, E.hw + 0.004, E.hw + 0.052);
    sideBlock(m, "bodyEdge", s, p, p + 0.06, y0 + 0.01, y1 - 0.01, E.hw + 0.004, E.hw + 0.055);
    sideBlock(m, "bodyEdge", s, q - 0.04, q, y0 + 0.01, y1 - 0.01, E.hw + 0.004, E.hw + 0.05);
  });
  m.scope("lock", () => {
    // the round lock bar down the leaf's free edge, its guides, the cranks at middle and foot and the orange handle
    const u = a + 0.13, z = E.hw + 0.055;
    m.rod("bodyEdge", [s * u, 1.16, s * z], [s * u, 3.13, s * z], 0.022, 8);
    for (const y of [1.3, 2.2, 3.05]) sideBlock(m, "bodyDark", s, u - 0.05, u + 0.06, y - 0.03, y + 0.03, E.hw, z + 0.03);
    for (const y of [1.72, 1.94]) sideBlock(m, "bodyDark", s, u - 0.02, u + 0.133, y - 0.018, y + 0.018, E.hw + 0.02, z + 0.012);
    sidePoly(m, "orange", s, [[u + 0.14, 1.285], [u + 0.28, 1.21], [u + 0.3, 1.25], [u + 0.17, 1.33]], E.hw + 0.062, 0.03);
    sideBlock(m, "bodyDark", s, u - 0.02, u + 0.16, 1.27, 1.31, E.hw + 0.02, E.hw + 0.07);
    for (const y of [1.5, 2.2, 2.85]) m.rod("bodyDark", [s * (q + 0.025), y - 0.07, s * (E.hw + 0.045)], [s * (q + 0.025), y + 0.07, s * (E.hw + 0.045)], 0.02, 6);
  });
}

function eanosSigns(m: MeshBuilder, s: number): void {
  const E = EANOS, z = E.hw, L = "letter";
  m.scope("data panels", () => {
    // the left end bay: the GE and brake boxes, tare, load limit, capacity and floor area, lengths
    outline(m, L, s, z, [[-7.05, 1.95], [-6.89, 1.95], [-6.89, 2.08], [-7.05, 2.08]], 0.012);
    smallText(m, L, s, z, -7.025, 1.975, "GE", 0.08);
    outline(m, L, s, z, [[-6.78, 1.9], [-6.6, 1.9], [-6.6, 2.1], [-6.78, 2.1]], 0.012);
    smallText(m, L, s, z, -6.722, 1.955, "O", 0.095);
    outline(m, L, s, z, [[-7.05, 1.84], [-6.88, 1.84], [-6.88, 1.905], [-7.05, 1.905]], 0.008);
    smallText(m, L, s, z, -7.037, 1.853, "22.8t", 0.038);
    smallText(m, L, s, z, -7.02, 1.765, "21.0t", 0.045);
    outline(m, L, s, z, [[-7.05, 1.62], [-6.88, 1.62], [-6.88, 1.7], [-7.05, 1.7]], 0.009);
    smallText(m, L, s, z, -7.037, 1.637, "120", 0.045);
    boxSign(m, L, s, z, -6.27, 1.93, 0.27, 0.16, "82.5m");
    areaSign(m, L, s, z, -6.26, 1.77, 0.22, 0.09, "39.4");
    smallText(m, L, s, z, -7.06, 1.25, "- 15.74m -", 0.045, 0.021);
    smallText(m, L, s, z, -6.25, 1.45, "14.5m", 0.048);
    line(m, L, s, z, -6.27, 1.43, -6.06, 1.43, 0.008);
    for (const u of [-6.27, -6.06]) line(m, L, s, z, u, 1.38, u, 1.47, 0.008);
    cardHolder(m, s, z, -6.82, -6.46, 1.27, 1.53, "bodyDark", "card");
    // the load limits in the third bay from the door: A B C D over S and 120
    const u0 = -1.69, cell = 0.14, rows = [1.265, 1.345, 1.43, 1.515];
    table(m, L, s, z, u0, u0 + 4 * cell, rows[1]!, rows[3]!, [u0 + cell, u0 + 2 * cell, u0 + 3 * cell], [rows[2]!], 0.01);
    table(m, L, s, z, u0 - 0.08, u0 + 4 * cell, rows[0]!, rows[1]! - 0.001, [u0 + 0.05], [], 0.01);
    for (const [i, t] of ["A", "B", "C", "D"].entries()) smallText(m, L, s, z, u0 + i * cell + 0.05, rows[2]! + 0.017, t, 0.05);
    for (const [i, t] of ["41", "49", "59", "67"].entries()) smallText(m, L, s, z, u0 + i * cell + 0.035, rows[1]! + 0.017, t, 0.05);
    smallText(m, L, s, z, u0 - 0.068, rows[0]! + 0.016, "120", 0.046, 0.027);
    smallText(m, L, s, z, u0 + 0.23, rows[0]! + 0.016, "00.0", 0.046);
    // the two tables in the next bays, the hump sign beside the handbrake and the small plates on the sole
    for (let i = 0; i < 4; i++) for (const u of [-0.16, -0.06, 0.035, 0.13]) patch(m, L, s, z, u, u + 0.06, 1.262 + i * 0.066, 1.286 + i * 0.066);
    table(m, L, s, z, -0.18, 0.215, 1.235, 1.535, [-0.075, 0.02, 0.115], [1.31, 1.375, 1.44, 1.505], 0.011);
    table(m, L, s, z, 1.05, 1.43, 1.225, 1.525, [], [1.285, 1.345, 1.405, 1.465], 0.011);
    for (let i = 0; i < 5; i++) for (const [u, w] of [[1.07, 0.03], [1.14, 0.1], [1.3, 0.1]] as const) patch(m, L, s, z, u, u + w, 1.245 + i * 0.06, 1.264 + i * 0.06);
    outline(m, L, s, z, [[-2.44, 1.0], [-2.16, 1.0], [-2.16, 1.18], [-2.44, 1.18]], 0.012);
    line(m, L, s, z, -2.34, 1.005, -2.34, 1.175, 0.009);
    for (const y of [1.04, 1.1]) line(m, L, s, z, -2.3, y, -2.19, y + 0.04, 0.026);
    outline(m, L, s, z, [[0.09, 1.05], [0.27, 1.05], [0.27, 1.17], [0.09, 1.17]], 0.009);
    smallText(m, L, s, z, 0.11, 1.12, "REV", 0.035);
    smallText(m, L, s, z, 0.11, 1.07, "6.19", 0.03);
    table(m, L, s, z, 5.79, 5.98, 0.985, 1.16, [], [1.045, 1.1], 0.01);
    smallText(m, L, s, z, 5.81, 1.114, "REV", 0.035);
    smallText(m, L, s, z, 5.81, 1.0, "24 06", 0.032, 0.022);
    table(m, L, s, z, 6.1, 6.37, 1.02, 1.15, [6.16], [1.085], 0.01);
    smallText(m, L, s, z, 6.19, 1.034, "13 04", 0.038);
  });
  m.scope("running number", () => {
    const [code, country, type, serial] = EANOS_NUMBER.split(" ") as [string, string, string, string];
    const u = -2.94, h = 0.092, w = 0.039;
    for (const [i, t] of [`${code} TEN`, `${country} CZ-\u010cDC`, `${type} ${serial}`, "Eanos"].entries()) sideText(m, L, s, z, u, 1.765 - i * 0.147, t, h, w);
    line(m, L, s, z, u + 0.15, 1.602, u + 0.23, 1.602, 0.01);
  });
  m.scope("logo", () => cargoLogo(m, L, s, z, 0.86, 2.2, 0.215));
  m.scope("bogie pitch", () => {
    smallText(m, L, s, z, 6.79, 1.075, "10.70m", 0.066, 0.032);
    for (const u of [6.71, 7.08]) line(m, L, s, z, u, 1.108, u + 0.05, 1.108, 0.011);
    for (const u of [5.28, 5.62, -6.0, -0.98, 1.3, 2.4]) line(m, L, s, z, u, 1.04, u, 1.11, 0.012);
  });
}

function eanosSide(m: MeshBuilder, s: number): void {
  const E = EANOS;
  m.scope("sheet", () => {
    sideBlock(m, "body", s, -E.post + 0.03, E.post - 0.03, E.foot, E.rimFoot + 0.02, E.hwIn + 0.007, E.hw);
    sideBlock(m, "inside", s, -E.inner - 0.01, E.inner + 0.01, E.floor - 0.02, E.rimFoot + 0.015, E.hwIn, E.hwIn + 0.012);
  });
  m.scope("inner frames", () => {
    const [a, b] = E.door;
    for (const u of [a + 0.12, b - 0.08]) sideBlock(m, "insideDark", s, u - 0.03, u + 0.03, E.floor, 3.1, E.hwIn - 0.012, E.hwIn + 0.005);
    sideBlock(m, "insideDark", s, a + 0.1, b - 0.06, 3.06, 3.11, E.hwIn - 0.01, E.hwIn + 0.005);
    sideBlock(m, "insideDark", s, -E.inner, E.inner, 1.552, 1.567, E.hwIn - 0.004, E.hwIn + 0.005);
  });
  m.scope("top chord", () => {
    const q = rimSection(E.hwIn - 0.02, E.rimHw, E.rimFoot, E.top).map(([z, y]): [number, number] => [s * z, y]);
    m.sweep("rim", "x", q, -E.rim, q, E.rim);
  });
  m.scope("sill", () => {
    // the thicker plate along the foot, its two weld lines, and the sole running down to the headstocks
    const [a, b] = E.door;
    for (const [u0, u1] of [[-E.post + 0.042, a], [b, E.post - 0.042]] as const) sideBlock(m, "body", s, u0, u1, E.foot - 0.01, 1.56, E.hw - 0.0065, E.hw + 0.0035);
    sideBlock(m, "rim", s, b + 0.002, E.post - 0.05, 1.556, 1.566, E.hw - 0.01, E.hw + 0.007);
    sideBlock(m, "rim", s, -E.post + 0.05, a - 0.002, 1.556, 1.566, E.hw - 0.01, E.hw + 0.007);
    sideBlock(m, "bodyDark", s, b + 0.004, E.post - 0.053, 1.2, 1.207, E.hw - 0.012, E.hw + 0.006);
    sideBlock(m, "bodyDark", s, -E.post + 0.053, a - 0.004, 1.2, 1.207, E.hw - 0.012, E.hw + 0.006);
    for (const g of [-1, 1]) sidePoly(m, "bodyEdge", s, [[g * 7.36, 0.87], [g * 7.36, 0.985], [g * 6.45, 0.985], [g * 7.1, 0.87]], E.hwIn + 0.004, 0.018);
  });
  m.scope("stanchions", () => {
    for (const u of E.posts) hatPost(m, "bodyEdge", s, u, E.foot - 0.05, E.rimFoot + 0.018, E.hw - 0.005, E.postHw, 0.19, 0.135);
    for (const g of [-1, 1]) sideBlock(m, "bodyEdge", s, g * (E.post - 0.1), g * E.post, E.foot - 0.06, E.rimFoot + 0.018, E.hw - 0.008, E.hw + 0.035);
  });
  m.scope("door", () => eanosDoor(m, s));
  m.scope("tie bolts", () => {
    // the bolts beside the stanchions between their two small plates
    for (const [u, g] of [[-3.35, 1], [-0.66, -1], [0.66, 1], [3.35, -1], [5.4, 1]] as const) {
      const uc = u + g * 0.17;
      const big = ngon(10, 0.058, 0, s * uc, 1.43), small = ngon(8, 0.032, 0, s * uc, 1.43);
      m.sweep("rim", "z", big, s * (E.hw - 0.001), big, s * (E.hw + 0.03));
      m.sweep("bodyEdge", "z", small, s * (E.hw + 0.02), small, s * (E.hw + 0.045));
      for (const y of [1.335, 1.525]) sideBlock(m, "bodyEdge", s, u + g * 0.07, u + g * 0.28, y - 0.009, y + 0.009, E.hw - 0.005, E.hw + 0.055);
    }
    for (const u of E.posts) sideBlock(m, "bodyDark", s, u - 0.13, u + 0.13, E.foot - 0.06, E.foot - 0.045, E.hw - 0.02, E.hw + 0.06);
  });
  m.scope("lashing rings", () => {
    for (const u of [-6.15, -3.6, -2.35, -1.55, -0.45, 1.55, 2.95, 3.75, 4.85, 6.05, 7.1]) lashingEye(m, "bodyDark", s, u, 1.12, E.hw);
  });
  m.scope("grab rail", () => {
    // from the right-hand corner post out past the end and back, both feet on the post
    const u0 = E.post - 0.06, u1 = E.post + 0.17, z = s * (E.hw + 0.06);
    for (const y of [1.37, 2.42]) m.rod("orange", [s * u0, y, s * (E.hw + 0.02)], [s * u0, y, z], 0.019, 6);
    bentRod(m, "orange", [[s * (u0 - 0.015), 1.37, z], [s * (u1 - 0.04), 1.37, z], [s * u1, 1.41, z], [s * u1, 2.38, z], [s * (u1 - 0.04), 2.42, z], [s * (u0 - 0.015), 2.42, z]], 0.019, 6);
  });
  m.scope("rope hooks", () => {
    for (const u of [-6.6, 6.6]) ropeHook(m, "orange", s, u, 0.93, E.hw - 0.02, 0.92);
  });
  m.scope("hand brake", () => handwheel(m, "redPaint", s, E.brakeX, 0.86, E.hw + 0.06, 0.21));
  m.scope("lettering", () => eanosSigns(m, s));
}

// ---------------------------------------------------------------------------
// The ends

function eanosEnd(m: MeshBuilder, e: number): void {
  const E = EANOS;
  const ex = (a: number, b: number): [number, number] => order(e * a, e * b);
  m.scope(e > 0 ? "front end" : "rear end", () => {
    m.scope("wall", () => {
      block(m, "body", ...ex(E.inner + 0.01, E.inner + 0.035), 1.004, E.rimFoot + 0.02, -1.35, 1.35);
      block(m, "inside", ...ex(E.inner, E.inner + 0.016), E.floor - 0.02, E.rimFoot + 0.015, -E.hwIn - 0.004, E.hwIn + 0.004);
      // the thicker plate along the foot
      block(m, "body", ...ex(E.inner + 0.027, E.inner + 0.042), 1.01, 1.56, -1.33, 1.33);
    });
    m.scope("top chord", () => {
      const q = rimSection(E.inner - 0.02, E.rim + 0.01, E.rimFoot + 0.004, E.top - 0.004).map(([x, y]): [number, number] => [e * x, y]);
      m.sweep("rim", "z", q, -(E.hwIn - 0.015), q, E.hwIn - 0.015);
    });
    m.scope("corner posts", () => {
      for (const s of [-1, 1]) {
        block(m, "bodyEdge", ...ex(E.inner + 0.006, E.post - 0.008), 0.9, E.rimFoot + 0.011, ...side(s, 1.3, E.hw + 0.028));
        // the gusset under the rim's corner
        const g: Ring = [[s * 1.31, 2.95], [s * 1.31, E.rimFoot + 0.012], [s * 1.13, E.rimFoot + 0.012]];
        m.sweep("bodyEdge", "x", g, e * (E.inner + 0.03), g, e * (E.post - 0.02));
      }
    });
    m.scope("stanchions", () => {
      for (const z of [-0.45, 0.45]) {
        const q: Ring = [[e * (E.inner + 0.03), 1.0], [e * (E.post - 0.03), 1.0], [e * (E.post + 0.01), 1.3], [e * (E.post + 0.01), 2.9], [e * (E.post - 0.02), E.rimFoot + 0.012], [e * (E.inner + 0.03), E.rimFoot + 0.012]];
        m.sweep("bodyEdge", "z", q, z - 0.05, q, z + 0.05);
      }
      // the wedge-shaped rib between them and the corners
      const w: Ring = [[e * (E.inner + 0.03), 1.94], [e * (E.post - 0.035), 1.985], [e * (E.post - 0.035), 2.01], [e * (E.inner + 0.03), 2.1]];
      m.sweep("bodyEdge", "z", w, -1.31, w, 1.31);
    });
    m.scope("tie bolts", () => {
      for (const s of [-1, 1]) {
        const big = ngon(10, 0.06, 0, s * 0.62, 1.42);
        m.sweep("bodyEdge", "x", big, e * (E.inner + 0.03), big, e * (E.inner + 0.08));
        for (const y of [1.32, 1.52]) block(m, "bodyEdge", ...ex(E.inner + 0.03, E.inner + 0.1), y - 0.009, y + 0.009, ...side(s, 0.49, 0.74));
      }
    });
    m.scope("grab rail", () => {
      // the end's own rail, beside the corner that has the side's
      const z = e * 1.2, x = e * (E.post + 0.12);
      bentRod(m, "orange", [[e * (E.inner + 0.03), 2.19, z], [x, 2.19, z], [x, 1.58, z], [e * (E.inner + 0.03), 1.58, z]], 0.017, 6);
    });
    m.scope("headstock", () => {
      block(m, "bodyEdge", ...ex(E.beam - 0.12, E.beam), 0.86, 1.25, -1.34, 1.34);
      block(m, "underframe", ...ex(E.beam - 0.1, E.beam + 0.03), 0.8, 1.28, -0.28, 0.28);
    });
  });
}

function eanosGear(m: MeshBuilder, e: number): void {
  const E = EANOS;
  m.scope(e > 0 ? "front gear" : "rear gear", () => {
    m.scope("buffers", () => buffers(m, e, E.head, E.beam, E.bufferY, "underframe"));
    drawGear(m, e, E.head, E.beam, E.bufferY - 0.01);
    m.scope("steps", () => {
      shunterStep(m, "underframe", e, e, 7.35, 1.28, 0.5, 0.9);
    });
  });
}

// ---------------------------------------------------------------------------
// The underframe

function eanosUnderframe(c: Wagon): void {
  const m = c.m;
  const E = EANOS;
  m.scope("underframe", () => {
    m.scope("floor", () => {
      block(m, "inside", -(E.inner + 0.012), E.inner + 0.012, E.floor - 0.03, E.floor, -(E.hwIn + 0.01), E.hwIn + 0.01);
      for (let i = -4; i <= 4; i++) block(m, "insideDark", i * 1.55 - 0.012, i * 1.55 + 0.012, E.floor - 0.01, E.floor + 0.004, -E.hwIn, E.hwIn);
    });
    // the centre sill with its lower flange, the body bolsters, cross bearers and the longitudinals behind the sole
    block(m, "underframe", -E.beam + 0.05, E.beam - 0.05, 0.96, E.floor - 0.02, -0.16, 0.16);
    block(m, "underDark", -E.beam + 0.06, E.beam - 0.06, 0.94, 0.965, -0.22, 0.22);
    for (const e of [-1, 1]) block(m, "underframe", e * E.centre - 0.22, e * E.centre + 0.22, 0.935, E.floor - 0.022, -1.33, 1.33);
    for (const x of [-4.2, -3.35, -2.0, -0.66, 0.66, 2.0, 3.35, 4.2, -6.5, 6.5]) block(m, "underframe", x - 0.05, x + 0.05, 0.98, E.floor - 0.024, -1.33, 1.33);
    for (const s of [-1, 1]) block(m, "underDark", -E.beam + 0.07, E.beam - 0.07, 1.03, E.floor - 0.026, ...side(s, 1.22, 1.3));
    m.scope("brake", () => {
      // the reservoir across the middle bay, the cylinder, the distributor and the change-over box
      c.logX("underframe", -0.9, 0.2, 0.6, 0.8, 0.18, 12);
      for (const x of [-0.65, -0.05]) {
        c.logX("underDark", x - 0.02, x + 0.02, 0.6, 0.8, 0.188, 12);
        block(m, "underDark", x - 0.03, x + 0.03, 0.94, 1.1, 0.5, 0.7);
      }
      c.logX("underframe", 1.1, 1.75, -0.62, 0.82, 0.16, 10);
      c.logX("underDark", 1.05, 1.11, -0.62, 0.82, 0.175, 10);
      block(m, "underframe", 2.15, 2.5, 0.74, 1.0, 0.35, 0.7);
      block(m, "underframe", -2.35, -1.95, 0.74, 1.0, -0.9, -0.55);
      m.rod("underDark", [-4.4, 0.72, -0.1], [4.4, 0.72, -0.1], 0.022, 6);
      for (const x of [0.2, 1.9]) block(m, "underframe", x - 0.025, x + 0.025, 0.66, 0.97, -0.62, 0.1);
      m.rod("underDark", [-E.beam + 0.1, 0.89, 0.36], [E.beam - 0.1, 0.89, 0.36], 0.02, 6);
      m.rod("underframe", [E.brakeX, 0.86, -1.0], [E.brakeX, 0.86, 1.0], 0.022, 6);
      // the change-over levers hanging under both sides, one tip orange and one red as painted
      for (const s of [-1, 1]) {
        sideBlock(m, "underframe", s, 2.3, 2.95, 0.83, 0.96, 1.24, 1.3);
        for (const [u, mat] of [[2.42, "redPaint"], [2.85, "orange"]] as const) {
          m.rod("underDark", [s * u, 0.87, s * 1.29], [s * (u - 0.02), 0.72, s * 1.37], 0.014, 5);
          sideBlock(m, mat, s, u - 0.045, u + 0.01, 0.69, 0.735, 1.355, 1.385);
        }
      }
    });
  });
}

// ---------------------------------------------------------------------------
// The loads

/** A heap's height at x and z: three mounds along the wagon, level with the rim's foot at the walls. */
function eanosHeap(x: number, z: number): number {
  const E = EANOS, half = E.hwIn - 0.01;
  const along = Math.min(1, (E.inner - Math.abs(x)) / 1.2);
  const mound = 0.34 + 0.11 * Math.cos((x / E.inner) * Math.PI * 3);
  return 3.13 + mound * (1 - (z / half) ** 2) * Math.sqrt(Math.max(0, along));
}

function eanosLoads(c: Wagon): void {
  const m = c.m;
  const E = EANOS;
  const floor: Vec3 = [0, E.floor, 0];
  const L = E.inner - 0.012, half = E.hwIn - 0.012;
  bulkLoads(m, floor, (mat) => m.scope("heap", () => c.heap(mat, -L, L, half, 26, 8, eanosHeap)));
  itemLoadPart(m, ["wood"], floor, 16, (item) =>
    m.scope("logs", () => {
      const pitch = (2 * L) / 16;
      for (let i = 0; i < 16; i++)
        item(i, () => m.scope(`bundle ${i + 1}`, () => logBundle(m, -L + pitch * (i + 0.5), pitch, half - 0.02, E.floor, 3.24, 3.37 + [0, 0.03, 0.01, 0.05][i % 4]!, 0.147, i % 2 === 1)));
    }),
  );
}

// ---------------------------------------------------------------------------
// The builders

export function cdCargoEanos(): MeshBuilder {
  const c = new Wagon(PALETTE, 0);
  const m = c.m;
  m.scope("body", () => {
    for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => eanosSide(m, s));
    for (const e of [1, -1]) eanosEnd(m, e);
  });
  eanosUnderframe(c);
  for (const e of [1, -1]) eanosGear(m, e);
  m.scope("running gear", () => {
    m.scope("front bogie", () => y25Bogie(c, EANOS.centre));
    m.scope("rear bogie", () => y25Bogie(c, -EANOS.centre));
  });
  eanosLoads(c);
  return m;
}

/** The Eanos from afar: the open body with its inside and its rim, the posts (optional), the underframe and the loads. */
export function cdCargoEanosLod(): MeshBuilder {
  const E = EANOS;
  const items: WagonLodItem[] = [
    { name: "body", kind: "tub", x: [-E.rim, E.rim], y: [0.92, E.top], hz: E.postHw, t: 0.1, floor: E.floor, outer: "body", inner: "inside" },
    { name: "underframe", optional: 10, kind: "block", x: [-3.8, 3.8], y: [0.6, 0.92], z: 0.8, side: "underframe", top: false },
    { name: "rim", optional: 30, kind: "panels", rects: [[-E.rim, E.rim, E.rimFoot, E.top]], z: E.rimHw, mat: "rim" },
    { name: "stanchions", optional: 15, kind: "panels", rects: E.posts.map((x) => [x - 0.07, x + 0.07, E.foot, E.rimFoot] as const), z: E.postHw + 0.02, mat: "bodyDark" },
  ];
  for (const look of BULK_LOOKS) items.push({ name: "heap", load: { commodities: look.commodities, floor: E.floor }, kind: "heap", x: [-E.inner, E.inner], y: [3.13, 3.5], hz: E.hwIn - 0.02, inset: 0.7, ridge: 0.4, mat: look.mat });
  items.push({ name: "logs", load: { commodities: ["wood"], floor: E.floor }, kind: "block", x: [-E.inner + 0.02, E.inner - 0.02], y: [3.18, 3.76], z: E.hwIn - 0.05, side: "loadLogEnd", end: "loadBark", top: "loadBarkDark" });
  return wagonLod({ palette: { ...WAGON_PALETTE, ...PALETTE }, centre: 0, bogies: [[-E.centre, Y25_WB], [E.centre, Y25_WB]], items });
}
