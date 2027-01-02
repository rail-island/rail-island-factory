// The Eas high-sided open wagon of CD Cargo: the default `type` of proc-vehicle-eas-open-wagon
// (wagons.ts), Vagonka Poprad's four-axle open wagon of 1979-84 with folding end walls, drawn
// after photographs of 31 54 5954 664-6 and three sisters (assets/wagon-eas/SOURCES.md).
//
// The figures painted on the wagon: 14.04 m over the buffers, 9.00 m between the bogie pivots,
// 12.8 m inside, 35.5 m2 of floor (2.77 m wide), 72 m3 (2.03 m high). The rest was measured by
// solving the photograph's camera from the wheels, buffers and rim (1.3 px a point): the
// stanchions at 0, 1.1, 2.16, 4.21 and 5.3 m from the middle, the doors between the last two
// pairs, the side's foot 1.02 m, the door's sill 1.27 m and the rim's top 3.28 m over the rail.
//
// What names it: two double doors a side close to the ends, each with its round lock bar and
// two grip plates in the middle, an ochre sill under them and the tray below; the folding end
// wall hung from a slanted bar under the rim, two ribs and a rail on it and the lock tube along
// its foot; the gussets at the corner posts; yellow lettering and the CD Cargo logo.
//
// Its loads (docs/models/loads.md): a heap each of coal, iron ore, grain, stone and sand, and
// fifteen bundles of logs laid across it, a bundle a step. See docs/models/wagons.md, "The Eas".

import { type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { BULK_LOOKS, LOAD_PALETTE, bulkLoads, itemLoadPart } from "./loadKit.ts";
import { wagonLod, type WagonLodItem } from "./lodClassic.ts";
import { WAGON_PALETTE, Wagon } from "./wagonParts.ts";
import {
  OPEN_WAGON_PALETTE, Y25_WB, areaSign, bentRod, boxSign, buffers, cardHolder, cargoLogo, drawGear, handwheel, hatPost, lashingEye, line, logBundle, order,
  outline, patch, rimSection, ropeHook, shunterStep, sideBlock, sidePoly, sideText, smallText, table, y25Bogie,
} from "./openWagonKit.ts";

/** The photographed unit's number (photo-2018-02-22-135-...jpg). */
export const EAS_NUMBER = "31 54 5954 664-6";

/** The wagon's measures, m. */
export const EAS = {
  /** Half the length over the buffers (14.04 m) and the headstocks' faces. */
  head: 7.02, beam: 6.42,
  /** The end walls' inner faces (12.8 m apart), the folding wall's skin, the corner posts' ends and the rim's. */
  inner: 6.4, skin: 6.43, post: 6.5, rim: 6.56,
  /** Half widths: inside (2.77 m), the side sheet's outer face, the stanchions' faces, the rim's. */
  hwIn: 1.385, hw: 1.405, postHw: 1.475, rimHw: 1.51,
  /** Heights: the side's foot, the floor, the doors' sill, the rim's foot and its top (2.03 m over the floor). */
  foot: 1.02, floor: 1.24, sill: 1.27, rimFoot: 3.145, top: 3.285,
  /** The bogie pivots (9.00 m) and the buffers' height. */
  centre: 4.5, bufferY: 1.05,
  /** The stanchions between the doors and next to the corners, and the doors' posts. */
  posts: [-5.3, -1.1, 0, 1.1, 5.3], doors: [[-4.21, -2.16], [2.16, 4.21]] as ReadonlyArray<readonly [number, number]>,
  /** The handbrake wheel's place along the wagon (model x, on both sides). */
  brakeX: -1.73,
};

const PALETTE: Record<string, MaterialSpec> = {
  ...LOAD_PALETTE,
  ...OPEN_WAGON_PALETTE,
  body: { color: "#70443b", roughness: 0.8 },
  bodyEdge: { color: "#7c4e44", roughness: 0.75 },
  bodyDark: { color: "#4f2f29", roughness: 0.85 },
  rim: { color: "#805145", roughness: 0.75 },
  inside: { color: "#5f4033", roughness: 0.9 },
  insideDark: { color: "#47302a", roughness: 0.92 },
  sillOchre: { color: "#94713a", roughness: 0.8 },
  letter: { color: "#ecc75c", roughness: 0.6 },
  redPaint: { color: "#b5322c", roughness: 0.55 },
  yellow: { color: "#e3b42a", roughness: 0.5 },
  reflector: { color: "#c8261e", roughness: 0.35 },
};

// ---------------------------------------------------------------------------
// The sides

function easDoor(m: MeshBuilder, s: number, a: number, b: number): void {
  const E = EAS;
  const y0 = E.sill + 0.02, y1 = 3.09, mid = (a + b) / 2;
  m.scope("frame", () => {
    // the opening's jambs and head, set back behind the leaves, and the ochre sill under it
    sideBlock(m, "bodyDark", s, a + 0.05, b - 0.05, E.sill - 0.01, E.rimFoot + 0.01, E.hw - 0.015, E.hw + 0.012);
    sideBlock(m, "sillOchre", s, a + 0.045, b - 0.045, E.foot - 0.015, E.sill, E.hw - 0.012, E.hw + 0.035);
    for (const u of [a + 0.5, b - 0.5]) lashingEye(m, "bodyDark", s, u, 1.13, E.hw + 0.035);
  });
  m.scope("posts", () => {
    for (const [k, u] of [a, b].entries()) m.scope(`post ${k === 0 ? 1 : 3}`, () => hatPost(m, "bodyEdge", s, u, E.foot - 0.06, E.rimFoot + 0.018, E.hw - 0.005, E.postHw, 0.12, 0.1));
    // the lock bar between the leaves, its guides, the hook at its head and the shoe at its foot
    m.scope("post 2", () => {
      const z = E.hw + 0.07;
      m.rod("bodyEdge", [s * mid, 1.2, s * z], [s * mid, 3.13, s * z], 0.024, 8);
      for (const y of [1.3, 1.9, 2.42, 3.06]) sideBlock(m, "bodyEdge", s, mid - 0.045, mid + 0.045, y - 0.03, y + 0.03, E.hw + 0.02, z + 0.034);
      sideBlock(m, "bodyDark", s, mid - 0.075, mid + 0.075, 1.17, 1.245, E.hw + 0.02, z + 0.04);
    });
  });
  m.scope("leaves", () => {
    for (const [p, q] of [[a + 0.095, mid - 0.055], [mid + 0.055, b - 0.095]] as const) {
      // the leaf's pressed frame standing out round its plain panel
      sideBlock(m, "body", s, p + 0.02, q - 0.02, y0 + 0.02, y1 - 0.02, E.hw, E.hw + 0.026);
      sideBlock(m, "bodyEdge", s, p, q, y0, y0 + 0.11, E.hw + 0.004, E.hw + 0.046);
      sideBlock(m, "bodyEdge", s, p, q, y1 - 0.1, y1, E.hw + 0.004, E.hw + 0.046);
      for (const [u0, u1] of [[p, p + 0.075], [q - 0.075, q]] as const) sideBlock(m, "bodyEdge", s, u0, u1, y0 + 0.01, y1 - 0.01, E.hw + 0.004, E.hw + 0.05);
    }
  });
  m.scope("hinges and locks", () => {
    for (const [u, g] of [[a + 0.1, -1], [b - 0.1, 1]] as const)
      for (const y of [1.5, 2.83]) {
        sideBlock(m, "bodyEdge", s, u - 0.07, u + 0.05, y - 0.035, y + 0.035, E.hw + 0.03, E.hw + 0.075);
        sideBlock(m, "bodyDark", s, u + g * 0.045 - 0.02, u + g * 0.045 + 0.02, y - 0.06, y + 0.06, E.hw + 0.055, E.hw + 0.09);
      }
    // the two grip plates, the lever at the foot and its catch
    for (const d of [-0.1, 0.1]) sideBlock(m, "bodyDark", s, mid + d - 0.027, mid + d + 0.027, 1.97, 2.27, E.hw + 0.04, E.hw + 0.085);
    sidePoly(m, "bodyDark", s, [[mid + 0.02, 1.42], [mid + 0.42, 1.345], [mid + 0.42, 1.39], [mid + 0.02, 1.47]], E.hw + 0.055, 0.035);
    sideBlock(m, "bodyDark", s, mid + 0.2, mid + 0.29, 1.37, 1.56, E.hw + 0.04, E.hw + 0.08);
  });
}

function easTray(m: MeshBuilder, s: number, a: number, b: number): void {
  // the deep plate under the door, running up to the sole past both posts, with its flange and ribs
  const [u0, u1] = [a + 0.1, b - 0.02], y = 0.885, top = EAS.foot + 0.01;
  sidePoly(m, "body", s, [[u0, y], [u1, y], [u1 + 0.28, top], [u0 - 0.3, top]], 1.377, 0.018);
  sideBlock(m, "bodyEdge", s, u0 - 0.01, u1 + 0.01, y - 0.014, y + 0.006, 1.33, 1.425);
  for (const u of [u0 + 0.03, u0 + 0.68, u1 - 0.62, u1 - 0.02]) sideBlock(m, "bodyEdge", s, u - 0.009, u + 0.009, y + 0.002, top - 0.012, 1.39, 1.42);
}

function easSigns(m: MeshBuilder, s: number): void {
  const E = EAS, z = E.hw, L = "letter";
  m.scope("data panel", () => {
    // the load limits: A B1 B2 C over the lines S and 120
    const rows = [2.01, 2.093, 2.177, 2.26], u0 = -6.03, cell = 0.152;
    table(m, L, s, z, u0, u0 + 4 * cell, rows[1]!, rows[3]!, [u0 + cell, u0 + 2 * cell, u0 + 3 * cell], [rows[2]!], 0.009);
    outline(m, L, s, z, [[u0 - 0.09, rows[1]!], [u0, rows[1]!], [u0, rows[2]!], [u0 - 0.09, rows[2]!]], 0.009);
    table(m, L, s, z, u0 - 0.13, u0 + 4 * cell, rows[0]!, rows[1]! - 0.001, [u0 + 0.01], [], 0.009);
    for (const [i, t] of ["A", "B1", "B2", "C"].entries()) smallText(m, L, s, z, u0 + i * cell + 0.035, rows[2]! + 0.016, t, 0.052, 0.034);
    for (const [i, t] of ["41.5", "47.5", "49.5", "57.1"].entries()) smallText(m, L, s, z, u0 + i * cell + 0.014, rows[1]! + 0.018, t, 0.048, 0.025);
    smallText(m, L, s, z, u0 - 0.065, rows[1]! + 0.016, "S", 0.052);
    smallText(m, L, s, z, u0 - 0.118, rows[0]! + 0.016, "120", 0.05);
    smallText(m, L, s, z, u0 + 0.26, rows[0]! + 0.016, "00.0", 0.05);
    areaSign(m, L, s, z, -6.19, 1.885, 0.29, 0.088, "35.5m");
    boxSign(m, L, s, z, -5.76, 1.825, 0.3, 0.155, "72.0m");
    smallText(m, L, s, z, -6.14, 1.79, "12.8 m", 0.052);
    line(m, L, s, z, -6.19, 1.768, -5.91, 1.768, 0.008);
    for (const u of [-6.19, -5.91]) line(m, L, s, z, u, 1.745, u, 1.792, 0.008);
    outline(m, L, s, z, [[-6.18, 1.64], [-5.91, 1.64], [-5.91, 1.725], [-6.18, 1.725]], 0.009);
    smallText(m, L, s, z, -6.165, 1.657, "22300kg", 0.05, 0.026);
    outline(m, "redPaint", s, z, [[-6.18, 1.543], [-5.91, 1.543], [-5.91, 1.628], [-6.18, 1.628]], 0.009);
    smallText(m, L, s, z, -6.115, 1.56, "23.0t", 0.052);
    smallText(m, L, s, z, -6.125, 1.455, "14.04m", 0.05);
    for (const g of [-1, 1]) line(m, L, s, z, -6.03 + g * 0.11, 1.478, -6.03 + g * 0.16, 1.478, 0.009);
    cardHolder(m, s, z, -5.76, -5.42, 1.3, 1.56, "bodyDark", "paper");
  });
  m.scope("running number", () => {
    const [code, country, type, serial] = EAS_NUMBER.split(" ") as [string, string, string, string];
    const u = -5.15, h = 0.105, w = 0.055;
    sideText(m, L, s, z, u, 1.855, code, h, w);
    sideText(m, L, s, z, u + 0.25, 1.855, "RIV", h, w);
    sideText(m, L, s, z, u, 1.7, country, h, w);
    sideText(m, L, s, z, u + 0.25, 1.7, "CZ-\u010cDC", h, w);
    line(m, L, s, z, u + 0.26, 1.683, u + 0.37, 1.683, 0.012);
    sideText(m, L, s, z, u, 1.545, `${type} ${serial}`, h, w);
    sideText(m, L, s, z, u, 1.35, "Eas", h, w);
  });
  m.scope("logo", () => cargoLogo(m, L, s, z, 0.1, 2.21, 0.205));
  m.scope("label", () => {
    table(m, L, s, z, 1.4, 1.78, 1.67, 1.91, [1.525, 1.65], [1.73, 1.79, 1.85], 0.01);
    for (let i = 0; i < 4; i++) for (const u of [1.43, 1.55, 1.68]) patch(m, L, s, z, u, u + 0.07, 1.69 + i * 0.06, 1.71 + i * 0.06);
    smallText(m, L, s, z, 5.95, 1.83, "UIC", 0.1, 0.055);
    smallText(m, L, s, z, -1.52, 1.17, "- 9.00m -", 0.05, 0.027);
    for (const u of [0.72, 1.3, -4.62]) line(m, L, s, z, u, 1.13, u, 1.2, 0.012);
  });
}

function easSide(m: MeshBuilder, s: number): void {
  const E = EAS;
  m.scope("wall", () => {
    sideBlock(m, "body", s, -E.post + 0.03, E.post - 0.03, E.foot, E.rimFoot + 0.02, E.hwIn + 0.007, E.hw);
    // the real inner face, rusty, down to the floor, with the doors' frames on it
    sideBlock(m, "inside", s, -E.inner - 0.01, E.inner + 0.01, E.floor - 0.02, E.rimFoot + 0.015, E.hwIn, E.hwIn + 0.012);
  });
  m.scope("inner frames", () => {
    for (const [a, b] of E.doors) {
      for (const u of [a + 0.06, b - 0.06]) sideBlock(m, "insideDark", s, u - 0.03, u + 0.03, E.floor, 3.1, E.hwIn - 0.012, E.hwIn + 0.005);
      for (const y of [1.3, 3.07]) sideBlock(m, "insideDark", s, a + 0.053, b - 0.053, y - 0.025, y + 0.025, E.hwIn - 0.01, E.hwIn + 0.005);
    }
    sideBlock(m, "insideDark", s, -E.inner, E.inner, 1.975, 1.99, E.hwIn - 0.004, E.hwIn + 0.005);
  });
  m.scope("top rail", () => {
    const q = rimSection(E.hwIn - 0.02, E.rimHw, E.rimFoot, E.top).map(([z, y]): [number, number] => [s * z, y]);
    m.sweep("rim", "x", q, -E.rim, q, E.rim);
  });
  m.scope("solebar", () => {
    // the sheet's foot, folded, and its ends running down to the headstocks
    sideBlock(m, "bodyEdge", s, -E.post + 0.05, E.post - 0.05, E.foot - 0.02, E.foot + 0.03, E.hw - 0.03, E.hw + 0.012);
    for (const g of [-1, 1]) sidePoly(m, "body", s, [[g * 6.48, 0.9], [g * 6.48, 1.03], [g * 5.55, 1.03], [g * 6.2, 0.9]], E.hwIn + 0.004, 0.02);
  });
  m.scope("seams", () => {
    for (const y of [1.98, 1.24]) sideBlock(m, "bodyDark", s, -E.post + 0.06, E.post - 0.06, y - 0.005, y + 0.005, E.hw - 0.01, E.hw + 0.003);
  });
  m.scope("stanchions", () => {
    E.posts.forEach((u, i) =>
      m.scope(`stanchion ${[2, 6, 7, 8, 12][s > 0 ? i : 4 - i]!}`, () => {
        hatPost(m, "bodyEdge", s, u, E.foot - 0.06, E.rimFoot + 0.018, E.hw - 0.005, E.postHw, 0.085, 0.07);
        // the doubling plate round its foot
        hatPost(m, "body", s, u, E.foot - 0.07, 1.74, E.hw - 0.004, E.postHw + 0.012, 0.14, 0.095);
      }),
    );
    for (const g of [-1, 1]) {
      sideBlock(m, "bodyEdge", s, g * (E.post - 0.13), g * E.post, 0.91, E.rimFoot + 0.018, E.hw - 0.008, E.postHw);
      // the gusset from the corner post up to the rim
      sidePoly(m, "bodyEdge", s, [[g * (E.post - 0.12), 2.78], [g * (E.post - 0.12), E.rimFoot + 0.01], [g * (E.post - 0.42), E.rimFoot + 0.01]], E.hw - 0.005, 0.045);
    }
  });
  E.doors.forEach(([a, b], i) => {
    m.scope(`door ${s > 0 ? i + 1 : 2 - i}`, () => easDoor(m, s, a, b));
    m.scope(`door tray ${i + 1}`, () => easTray(m, s, a, b));
  });
  m.scope("lashing rings", () => {
    for (const u of [-6.12, -4.62, -1.42, -0.5, 0.5, 1.45, 4.6, 5.85]) lashingEye(m, "bodyDark", s, u, 1.12, E.hw);
  });
  m.scope("rope hooks", () => {
    for (const u of [-5.62, 5.62]) ropeHook(m, "yellow", s, u, 1.0, E.hw - 0.01, 0.68);
  });
  m.scope("hand brake", () => handwheel(m, "redPaint", s, E.brakeX, 0.89, E.hw + 0.045, 0.21));
  easSigns(m, s);
}

// ---------------------------------------------------------------------------
// The folding ends

function easEnd(m: MeshBuilder, e: number): void {
  const E = EAS;
  const ex = (a: number, b: number) => order(e * a, e * b);
  m.scope(e > 0 ? "front end wall" : "rear end wall", () => {
    m.scope("wall", () => {
      block(m, "body", ...ex(E.inner + 0.01, E.skin), 1.28, E.rimFoot + 0.02, -1.36, 1.36);
      block(m, "inside", ...ex(E.inner, E.inner + 0.015), E.floor - 0.02, E.rimFoot + 0.015, -E.hwIn - 0.004, E.hwIn + 0.004);
      // the sill beam the flap closes against
      block(m, "bodyDark", ...ex(E.inner + 0.008, E.skin + 0.02), 1.1, 1.29, -1.38, 1.38);
    });
    m.scope("inner frame", () => {
      for (const z of [-0.43, 0.43]) block(m, "insideDark", ...ex(E.inner - 0.01, E.inner + 0.005), E.floor, 3.1, z - 0.035, z + 0.035);
      block(m, "insideDark", ...ex(E.inner - 0.008, E.inner + 0.005), 2.01, 2.07, -E.hwIn, E.hwIn);
    });
    m.scope("top rail", () => {
      const q = rimSection(E.inner - 0.02, E.rim + 0.01, E.rimFoot + 0.004, E.top - 0.004).map(([x, y]): [number, number] => [e * x, y]);
      m.sweep("rim", "z", q, -(E.hwIn - 0.015), q, E.hwIn - 0.015);
    });
    // the flap's edge flanges and its two ribs
    for (const [i, z] of [-1.335, -0.43, 0.43, 1.335].entries())
      m.scope(`post ${i + 1}`, () => {
        const t = i === 0 || i === 3 ? 0.03 : 0.022;
        const q: Ring = [[e * (E.skin - 0.005), 1.3], [e * (E.skin + 0.05), 1.3], [e * (E.skin + 0.085), 1.42], [e * (E.skin + 0.085), 2.99], [e * (E.skin - 0.005), 2.99]];
        m.sweep("bodyEdge", "z", q, z - t, q, z + t);
      });
    m.scope("rail 1", () => block(m, "bodyEdge", ...ex(E.skin - 0.005, E.skin + 0.078), 2.02, 2.05, -1.32, 1.32));
    m.scope("rail 2", () => {
      // the slanted bar the flap hangs from, its pivots on the corner posts
      const q: Ring = [[e * (E.skin - 0.005), 2.97], [e * (E.skin + 0.1), 2.94], [e * (E.skin + 0.115), 2.965], [e * (E.skin - 0.005), 3.05]];
      m.sweep("bodyEdge", "z", q, -1.4, q, 1.4);
      for (const s of [-1, 1]) {
        m.rod("bodyDark", [e * (E.skin + 0.05), 3.02, s * 1.38], [e * (E.skin + 0.05), 3.02, s * 1.49], 0.03, 8);
        block(m, "bodyEdge", ...ex(E.skin, E.skin + 0.1), 2.86, 3.08, ...side(s, 1.415, 1.455));
      }
    });
    m.scope("flap foot", () => {
      const q: Ring = [[e * (E.skin - 0.007), 1.285], [e * (E.skin + 0.07), 1.285], [e * (E.skin + 0.07), 1.31], [e * (E.skin - 0.007), 1.33]];
      m.sweep("bodyDark", "z", q, -1.355, q, 1.355);
      // the corner gussets of the flap
      for (const s of [-1, 1]) {
        const g: Ring = [[s * 1.31, 1.31], [s * 1.31, 1.56], [s * 1.13, 1.31]];
        m.sweep("bodyEdge", "x", g, e * (E.skin - 0.004), g, e * (E.skin + 0.02));
      }
    });
    m.scope("lock tube", () => {
      const x = e * (E.skin + 0.075);
      m.rod("bodyDark", [x, 1.19, -1.36], [x, 1.19, 1.36], 0.03, 6);
      for (const z of [-1.2, -0.55, 0.3, 1.2]) block(m, "bodyDark", ...ex(E.skin, E.skin + 0.11), 1.14, 1.238, z - 0.035, z + 0.035);
      // the cranked levers that hold the flap's corners
      for (const s of [-1, 1]) bentRod(m, "bodyEdge", [[x, 1.19, s * 1.34], [x + e * 0.02, 1.2, s * 1.44], [x + e * 0.02, 1.42, s * 1.45], [x + e * 0.01, 1.56, s * 1.4], [x + e * 0.01, 1.78, s * 1.42]], 0.022, 4);
    });
    m.scope("rope rails and rings", () => {
      for (const [z0, z1, y] of [[0.58, 1.26, 2.64], [-0.15, 0.33, 2.84], [-1.24, -0.54, 2.64]] as const) {
        const x = e * (E.skin + 0.06);
        m.rod("bodyDark", [x, y, z0], [x, y, z1], 0.013, 4);
        for (const z of [z0 + 0.06, z1 - 0.06]) m.rod("bodyDark", [e * E.skin - e * 0.005, y, z], [x, y, z], 0.01, 4);
      }
      for (const z of [-0.84, 0.08, 0.86]) {
        const q: Ring = [[z - 0.05, 2.045], [z - 0.03, 2.12], [z + 0.03, 2.12], [z + 0.05, 2.045]];
        m.sweep("bodyDark", "x", q, e * (E.skin + 0.035), q, e * (E.skin + 0.055));
      }
    });
    m.scope("step", () => block(m, "bodyEdge", ...ex(E.skin - 0.005, E.skin + 0.13), 1.625, 1.65, -0.08, 0.38 + 0.02));
    m.scope("lamp brackets", () => {
      for (const z of [-0.83, 0.83]) {
        block(m, "bodyDark", ...ex(E.skin - 0.007, E.skin + 0.05), 1.42, 1.54, z - 0.16, z + 0.16);
        block(m, "reflector", ...ex(E.skin + 0.04, E.skin + 0.056), 1.43, 1.53, z - 0.15, z - 0.08);
      }
    });
    m.scope("warning sign", () => {
      const x = e * (E.skin + 0.004);
      m.facets("yellow", [[x, 2.28, -0.09], [x, 2.28, 0.09], [x, 2.44, 0]], [e, 0, 0]);
    });
    m.scope("corner posts", () => {
      for (const s of [-1, 1]) {
        block(m, "body", ...ex(E.inner + 0.006, E.post - 0.006), 0.9, E.rimFoot + 0.011, ...side(s, 1.39, E.postHw - 0.006));
        // the grab rail standing out from the corner
        const x = e * (E.post + 0.13), z = s * 1.44;
        bentRod(m, "bodyEdge", [[e * (E.post - 0.02), 2.41, z], [x, 2.41, z], [x, 1.83, z], [e * (E.post - 0.02), 1.83, z]], 0.016, 4);
      }
    });
  });
}

function easHeadstock(m: MeshBuilder, e: number): void {
  const E = EAS;
  const ex = (a: number, b: number) => order(e * a, e * b);
  m.scope("buffer beam", () => {
    block(m, "bodyDark", ...ex(E.beam - 0.1, E.beam), 0.9, 1.12, -1.38, 1.38);
    block(m, "underframe", ...ex(E.beam - 0.09, E.beam + 0.036), 0.84, 1.234, -0.28, 0.28);
  });
  m.scope("buffers", () => buffers(m, e, E.head, E.beam, E.bufferY, "bodyDark"));
  drawGear(m, e, E.head, E.beam, E.bufferY - 0.01);
  m.scope("steps", () => {
    // one a headstock, at its right-hand corner seen from the side
    shunterStep(m, "underframe", e, e, 6.5, 1.28, 0.53, 0.92);
  });
  m.scope("signal pipe and cock", () => {
    for (const s of [-1, 1]) bentRod(m, "bodyDark", [[e * 6.4, 0.95, s * 0.55], [e * 6.5, 0.74, s * 0.62], [e * 6.38, 0.62, s * 1.02]], 0.021, 4);
  });
}

// ---------------------------------------------------------------------------
// The underframe

function easUnderframe(c: Wagon): void {
  const m = c.m;
  const E = EAS;
  m.scope("floor", () => {
    block(m, "inside", -(E.inner + 0.012), E.inner + 0.012, E.floor - 0.03, E.floor, -(E.hwIn + 0.01), E.hwIn + 0.01);
    for (let i = -4; i <= 4; i++) block(m, "insideDark", i * 1.38 - 0.012, i * 1.38 + 0.012, E.floor - 0.01, E.floor + 0.004, -E.hwIn, E.hwIn);
  });
  m.scope("underframe", () => {
    // the centre sill's two webs with their flanges, the body bolsters, cross bearers and longitudinals
    block(m, "underframe", -E.beam + 0.05, E.beam - 0.05, 0.96, E.floor - 0.02, -0.16, 0.16);
    block(m, "underDark", -E.beam + 0.06, E.beam - 0.06, 0.945, 0.965, -0.22, 0.22);
    for (const e of [-1, 1]) block(m, "underframe", e * E.centre - 0.2, e * E.centre + 0.2, 0.935, E.floor - 0.022, -1.36, 1.36);
    for (const x of [-3.21, -2.1, -1.1, 0, 1.1, 2.1, 3.21]) block(m, "underframe", x - 0.05, x + 0.05, 1.0, E.floor - 0.024, -1.36, 1.36);
    for (const s of [-1, 1]) block(m, "underDark", -E.beam + 0.07, E.beam - 0.07, 1.05, E.floor - 0.026, ...side(s, 1.25, 1.33));
    m.scope("brake", () => {
      // the reservoir across from the handbrake, its straps; the cylinder, the distributor and the change-over box
      c.logX("underframe", -1.5, -0.35, 0.82, 0.79, 0.2, 12);
      for (const x of [-1.25, -0.6]) {
        c.logX("underDark", x - 0.02, x + 0.02, 0.82, 0.79, 0.208, 12);
        block(m, "underDark", x - 0.03, x + 0.03, 0.95, 1.1, 0.72, 0.92);
      }
      c.logX("underframe", 0.55, 1.2, -0.62, 0.82, 0.16, 10);
      c.logX("underDark", 0.5, 0.56, -0.62, 0.82, 0.175, 10);
      block(m, "underframe", 1.45, 1.85, 0.72, 1.06, 0.45, 0.8);
      block(m, "underframe", 1.5, 1.62, 0.78, 0.98, 0.8, 1.28);
      block(m, "underframe", 1.75, 2.0, 0.8, 1.02, -0.95, -0.62);
      // the pull rods to the bogies, their levers and the main pipe
      m.rod("underDark", [-3.6, 0.72, -0.1], [3.6, 0.72, -0.1], 0.022, 6);
      for (const x of [-0.5, 1.35]) block(m, "underframe", x - 0.025, x + 0.025, 0.66, 0.97, -0.62, 0.1);
      m.rod("underDark", [-E.beam + 0.1, 0.9, 0.36], [E.beam - 0.1, 0.9, 0.36], 0.02, 6);
      m.rod("underframe", [E.brakeX, 0.89, -1.0], [E.brakeX, 0.89, 1.0], 0.022, 6);
      // the release and load change-over pulls across to both sides
      for (const s of [-1, 1]) {
        bentRod(m, "underframe", [[s * 1.55, 0.95, s * 0.8], [s * 1.55, 0.86, s * 1.3], [s * 1.62, 0.78, s * 1.38]], 0.015, 4);
        sideBlock(m, "underframe", s, 1.38, 1.72, 0.84, 1.0, 1.3, 1.37);
      }
    });
  });
}

// ---------------------------------------------------------------------------
// The loads

/** A heap's height at x and z: four mounds along the wagon, level with the rim's foot at the walls. */
function easHeap(x: number, z: number): number {
  const E = EAS, half = E.hwIn - 0.01;
  const along = Math.min(1, (E.inner - Math.abs(x)) / 1.1);
  const mound = 0.28 + 0.07 * Math.cos((x / E.inner) * Math.PI * 3.5);
  return 3.13 + mound * (1 - (z / half) ** 2) * Math.sqrt(Math.max(0, along));
}

function easLoads(c: Wagon): void {
  const m = c.m;
  const E = EAS;
  const floor: Vec3 = [0, E.floor, 0];
  const L = E.inner - 0.012, half = E.hwIn - 0.012;
  bulkLoads(m, floor, (mat) => m.scope("heap", () => c.heap(mat, -L, L, half, 24, 8, easHeap)));
  // a stepped load: a bundle of logs a step, from the -x end
  itemLoadPart(m, ["wood"], floor, 15, (item) =>
    m.scope("logs", () => {
      const pitch = (2 * L) / 15;
      for (let i = 0; i < 15; i++)
        item(i, () => m.scope(`bundle ${i + 1}`, () => logBundle(m, -L + pitch * (i + 0.5), pitch, half - 0.02, E.floor, 3.2, 3.33 + [0, 0.04, 0.01, 0.06][i % 4]!, 0.14, i % 2 === 1)));
    }),
  );
}

// ---------------------------------------------------------------------------
// The builders

/** The Eas: the body, its folding ends, the underframe, two Y25 bogies and its loads. */
export function easWagon(): MeshBuilder {
  const c = new Wagon(PALETTE, 0);
  const m = c.m;
  m.scope("body", () => {
    for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => easSide(m, s));
    for (const e of [1, -1]) easEnd(m, e);
  });
  easUnderframe(c);
  for (const e of [1, -1]) m.scope(e > 0 ? "front end" : "rear end", () => easHeadstock(m, e));
  m.scope("running gear", () => {
    m.scope("front bogie", () => y25Bogie(c, EAS.centre));
    m.scope("rear bogie", () => y25Bogie(c, -EAS.centre));
  });
  easLoads(c);
  return m;
}

/** The Eas from afar: the open body with its inside and its rim, the door sills, the posts (optional), the underframe and the loads. */
export function easWagonLod(): MeshBuilder {
  const E = EAS;
  const items: WagonLodItem[] = [
    { name: "body", kind: "tub", x: [-E.rim, E.rim], y: [0.95, E.top], hz: E.postHw, t: 0.1, floor: E.floor, outer: "body", inner: "inside" },
    { name: "underframe", optional: 10, kind: "block", x: [-3.0, 3.0], y: [0.62, 0.95], z: 0.9, side: "underframe", top: false },
    { name: "rim", optional: 30, kind: "panels", rects: [[-E.rim, E.rim, E.rimFoot, E.top]], z: E.rimHw, mat: "rim" },
    { name: "door sills", optional: 25, kind: "panels", rects: E.doors.map(([a, b]) => [a, b, E.foot, E.sill] as const), z: E.postHw + 0.028, mat: "sillOchre" },
    { name: "stanchions", optional: 15, kind: "panels", rects: [...E.posts, ...E.doors.flatMap(([a, b]) => [a, b])].map((x) => [x - 0.06, x + 0.06, E.foot, E.rimFoot] as const), z: E.postHw + 0.02, mat: "bodyDark" },
  ];
  for (const look of BULK_LOOKS) items.push({ name: "heap", load: { commodities: look.commodities, floor: E.floor }, kind: "heap", x: [-E.inner, E.inner], y: [3.13, 3.44], hz: E.hwIn - 0.02, inset: 0.6, ridge: 0.4, mat: look.mat });
  items.push({ name: "logs", load: { commodities: ["wood"], floor: E.floor }, kind: "block", x: [-E.inner + 0.02, E.inner - 0.02], y: [3.15, 3.72], z: E.hwIn - 0.05, side: "loadLogEnd", end: "loadBark", top: "loadBarkDark" });
  return wagonLod({ palette: { ...WAGON_PALETTE, ...PALETTE }, centre: 0, bogies: [[-E.centre, Y25_WB], [E.centre, Y25_WB]], items });
}
