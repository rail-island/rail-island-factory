// The feeder container ship: Vega Scorpio, IMO 9491599 (Zhejiang 950 type, 2010; 139.1 x 22.6 m, 11.8 m deep,
// 8.8 m draught, 966-997 TEU, two 45 t cranes). Hull, cargo and cranes' places are a ShipSpec on the hull kit; the
// house, the cranes and the deck gear are drawn here in the same metres: u from the stern, y from the keel, z to
// starboard.
//
// Measured with one camera fitted to each photograph in assets/ship-feeder-container/ over 30 common points
// (transom 22.6 m wide, length 139.1 m, main deck at 11.8 m; residuals about 1-2 px, 13 px/m):
//   poop deck 14.5 to u 15.8, its side sloping down to 19.4; forecastle deck 15.0 from u 99.8, sloping up from 93.4;
//   transom flat, 22.6 m wide down to y 12.2, round below to 7.5; the stem rakes from (127, 8.8) to (139, 15.2);
//   tower u 9.3 - 14.2, z -7.9 to 9.6 (not centred), under the bridge deck at 30.6; engine casing aft of it u 4.7,
//   z -3.75 to 3.25; stair trunk z -5.7 to -3.75, platforms at 17.2, 19.8, 22.4, 25.2 and 27.9;
//   bridge deck to the ship's side, aft wall u 8.4, wing tips to u 12, roof 33.5; brackets down to 28.9;
//   funnel z -2.4 to -0.1, y 33.5 - 37.6; masts u 9.4 to 38.8 (z -3.7) and 41 (z 3.3);
//   lifeboat 6.6 m long, z -7.4, nose at (-0.4, 18.3); boat deck 17.1; provision crane u 1.1, z 3.3, jib to z -10.6;
//   cranes u 43.4 and 92.8, 2.2 m wide below the slewing ring (23.4 - 24.6), top 34.6; jib heads u 73 and 124;
//   name 0.85 m high and 8.6 m long, port 0.63 x 4.2 m, IMO number 0.42 x 4.1 m.
// Not photographed, so after BF Fortaleza or guessed: the house's front, the starboard side forward, the winches forward.
// The house flag's letter on the funnel is a company mark and left off.

import type { MeshBuilder, Ring } from "./meshBuilder.ts";
import { ngon } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { hullGeometry, shipLod, worldShip, type HullForm, type HullGeometry, type Item, type ShipSpec } from "./hullKit.ts";
import { letters, wordWidth, type LetterStyle } from "./letters.ts";
import { CONTAINER_COMMODITIES } from "./loadKit.ts";

const L = 139.1;
const B = 22.6;
/** The main, poop and forecastle decks. */
const D = 11.8;
const POOP = 14.5;
const FC = 15;
/** The hatch coaming, the covers' tops (the boxes' base) and the top of the frames over the forecastle. */
const CO = 1.6;
const T = D + CO + 0.9;
const TF = 18.45;
/** The stacks' half-width: eight rows of boxes. */
const HW = 9.9;

/** The cranes, the heads of their stowed jibs and the 40 ft and 20 ft bays: [aft, forward end, tiers, seed]. */
const CRANES = [43.4, 92.8] as const;
const CRANE_Z = -9.3;
const JIBS: ReadonlyArray<Vec3> = [[73.4, 30.3, -9.3], [124.3, 27.7, -6.1]];
const BAYS: ReadonlyArray<readonly [number, number, number, number]> = [
  [15.3, 27.5, 4, 31], [29.5, 41.7, 4, 32], [45.2, 57.4, 4, 37], [60.2, 72.4, 4, 38], [78.2, 90.4, 4, 39], [94.4, 100.5, 3, 43],
];
/** The bays on the frames over the forecastle. */
const TOP_BAYS: ReadonlyArray<readonly [number, number, number, number]> = [[104.4, 116.6, 2, 44], [116.8, 122.9, 2, 45]];

/** The body plan: the transom, stem, breaks and bulb measured, the sections under water a ship's of her size. */
const HULL: HullForm = {
  length: L, beam: B, depth: D, draft: 8.8, bow: "bulbous", stern: "transom", section: "round", boot: 0,
  entry: 0.3, run: 0.17, forecastle: [L - 100.6, FC - D], poop: [14, POOP - D], fine: true,
  lines: {
    keel: [[0, 7.5], [4, 6.9], [7.4, 6.3], [9, 0.6], [12, 0], [124, 0], [126.4, 1.6], [127, 6], [127.2, 8.8], [128.3, 10.1], [130.4, 11.8], [132.5, 12.9], [135.5, 13.9], [L, 15]],
    sections: [
      { u: 0, half: [[7.5, 0.1], [7.7, 2.7], [8.15, 5.4], [8.8, 7.15], [9.7, 8.9], [10.35, 9.8], [11.3, 10.65], [12.2, 11.1], [15, 11.3]] },
      { u: 7.4, half: [[6.3, 0.3], [6.6, 2.6], [7.4, 6.2], [8.8, 9], [10, 10.4], [11.2, 11.1], [12.2, 11.3], [15, 11.3]] },
      { u: 9, half: [[0.6, 0.3], [5, 0.4], [5.8, 2.4], [7.2, 6.8], [8.8, 9.5], [10, 10.7], [11.5, 11.3], [15, 11.3]] },
      { u: 16, half: [[0, 0.4], [2, 1], [4, 3.2], [6, 7], [8.8, 10.4], [10.5, 11.2], [15, 11.3]] },
      { u: 26, half: [[0, 1.6], [1.4, 4.2], [3.5, 8], [6, 10.4], [8.8, 11.2], [15, 11.3]] },
      { u: 40, half: [[0, 7], [0.6, 9], [1.7, 10.5], [3.2, 11.2], [4.5, 11.3], [15, 11.3]] },
      { u: 82, half: [[0, 7.4], [0.6, 9.4], [1.7, 10.7], [3, 11.2], [4.2, 11.3], [15, 11.3]] },
      { u: 97, half: [[0, 4], [0.7, 6.2], [2.4, 8.4], [5, 9.6], [8.8, 10.4], [12, 11.2], [15, 11.3]] },
      { u: 108, half: [[0, 1.6], [0.8, 3.2], [3, 5.2], [6, 6.3], [8.8, 7], [12, 9.2], [15, 11]] },
      { u: 118, half: [[0, 0.5], [1, 1.5], [4, 2.5], [8.8, 3.3], [12, 6.3], [15, 9.6]] },
      { u: 126, half: [[0, 0.1], [3, 0.5], [6, 0.6], [8.8, 0.9], [12, 3.6], [15, 7.4]] },
      { u: 132.5, half: [[0, 0], [8.8, 0], [12.9, 0.1], [15, 4.6]] },
      { u: 136.5, half: [[0, 0], [14.2, 0], [15, 2.3]] },
      { u: L, half: [[0, 0], [15, 0]] },
    ],
    stations: [
      0, 1.5, 3, 5, 7.4, 8.2, 9, 11, 13.95, 14.6, 16, 18, 20.5, 23, 26, 30, 35, 40, 54, 68, 82, 87, 92, 97, 99.9, 100.55, 104, 108, 111, 114, 118,
      120, 122, 124, 126, 127, 127.2, 128.3, 129.4, 130.4, 131.5, 132.5, 134, 135.5, 136.5, 137.8, 138.6, L,
    ],
    cuts: [0.14, 0.27, 0.42, 0.6],
    bulb: [[118, 0.6, 2.6], [122, 1.7, 3.3], [127, 2.15, 3.6], [130.5, 2.1, 3.45], [132.6, 1.6, 2.8], [133.7, 0.9, 1.8], [134.1, 0.1, 0.3]],
    bulbY: 5.3,
  },
};

const LIVERY: Record<string, string> = {
  hull: "#25292e", bottom: "#8c3a30", deck: "#457a61", house: "#f3f3ee", roof: "#d3d8d3", funnel: "#1d2024",
  crane: "#edc04a", mast: "#dba63a", lash: "#23694a", hatch: "#4b7a66", yellow: "#e8ad2c", red: "#c23b38",
  buff: "#dfb677", coam: "#3f8f6d", boat: "#d9502f", recess: "#5c666b", shade: "#a9b2b4", strake: "#8b9296", steel: "#a3aaac",
  c0: "#8a3a33", c3: "#d8c27a", c6: "#c98479", c7: "#6e2b2e",
};

/** The deck cargo: eight bays, bottom tiers first (docs/models/loads.md). */
const LOAD: Item = {
  k: "load", commodities: CONTAINER_COMMODITIES, u: (BAYS[0]![0] + TOP_BAYS[1]![1]) / 2, floor: T,
  items: [
    ...BAYS.map((b): Item => ({ k: "containers", u: [b[0], b[1]], bays: 1, hw: HW, y: T, tiers: b[2], seed: b[3], rows: 2.5 })),
    ...TOP_BAYS.map((b): Item => ({ k: "containers", u: [b[0], b[1]], bays: 1, hw: HW - 1.2, y: TF, tiers: b[2], seed: b[3], rows: 2.5 })),
  ],
};

export function feederSpec(): ShipSpec {
  return {
    kind: "cargo",
    hull: HULL,
    livery: LIVERY,
    items: [
      ...BAYS.map((b, i): Item => ({ k: "hatches", u: [b[0], b[1]], n: 1, hw: HW - 0.4, y: D, h: 0.9, gap: 0, coaming: CO, coamingMat: "lash", ribs: b[1] - b[0] > 8 ? 2 : 1, name: `hatch covers ${i + 1}` })),
      LOAD,
      // the engine casing behind the tower, up through the bridge deck to the funnel
      { k: "tier", u: [4.7, 8.9], y: [POOP - 0.1, 33.5], hw: 3.5, lip: 0.12, name: "engine casing" },
      // the main mast forward of the funnel: the ship's highest point
      { k: "mast", u: 9, z: -0.4, y: [33.55, 41.55], r: 0.2, mat: "buff", yards: [[40.9, 1.1], [39.9, 1.5], [38.4, 1.1], [36.4, 0.8]], name: "signal mast" },
      { k: "mast", u: 128.3, y: [FC - 0.05, 26.5], r: 0.24, mat: "buff", yards: [[23.6, 0.9]], name: "foremast" },
      { k: "edgeRail", u: [0.3, 13.4], h: 1.1, mat: "lash", name: "poop railing" },
      { k: "edgeRail", u: [20, 92.6], h: 1.1, pitch: 3, mat: "coam", name: "main deck railing" },
      { k: "edgeRail", u: [101, 119.8], h: 1.1, pitch: 2.4, mat: "coam", name: "forecastle railing" },
      { k: "anchors", u: 125.4, y: 12.1, s: 1.7 },
      { k: "marks", at: [119, 69, 19.6], y: [8.9, 11.1], step: 0.5, s: 0.4 },
      { k: "hullLine", pts: [[115.9, 14.4], [111, 12.6], [106, 10.9], [101.5, 9.3], [92, 9.2], [84, 9.2]], w: 0.13, mat: "strake", name: "bow weld line" },
      { k: "hullLine", pts: [[0.2, 11.3], [5, 11.3], [9, 11.3], [17, 11.3]], w: 0.13, mat: "strake", name: "quarter strake" },
      { k: "mooring", at: [126.3, 132], hw: 6, s: 0.75, winch: true, mat: "lash", name: "forecastle mooring gear" },
      { k: "mooring", at: [2.2, 8.4], hw: 10.4, s: 0.7, mat: "lash", name: "poop bollards" },
    ],
  };
}

// --- drawing in the ship's metres --------------------------------------------------------

/** A point u metres from the stern. */
const P = (u: number, y: number, z: number): Vec3 => [u - L / 2, y, z];

function block(m: MeshBuilder, mat: string, u0: number, u1: number, z0: number, z1: number, y0: number, y1: number, top = true): void {
  m.box(mat, (u0 + u1) / 2 - L / 2, (z0 + z1) / 2, u1 - u0, z1 - z0, y0, y1, 0, top);
}

/** A slab seen from below too: a deck on posts or brackets. */
function deckSlab(m: MeshBuilder, mat: string, u0: number, u1: number, z0: number, z1: number, y0: number, y1: number, top: string): void {
  const ring = plan([[u0, z0], [u1, z0], [u1, z1], [u0, z1]]);
  m.prism(mat, ring, y0, y1, false);
  m.cap(mat, ring, y0, false);
  m.cap(top, ring, y1);
}

/** A plan given port side first, aft to forward, as a ring counter-clockwise from above. */
function plan(pts: ReadonlyArray<readonly [number, number]>): Ring {
  const out: Ring = [];
  for (let i = pts.length - 1; i >= 0; i--) out.push([pts[i]![0] - L / 2, pts[i]![1]]);
  return out;
}

function pane(m: MeshBuilder, mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void {
  m.facets(mat, [a, b, c, a, c, d], n);
}

/** A panel on a wall facing aft (dir -1) or forward at u, from z0 to z1. */
function onEnd(m: MeshBuilder, mat: string, u: number, dir: number, z0: number, z1: number, y0: number, y1: number, off = 0.03): void {
  const v = u + dir * off;
  pane(m, mat, P(v, y0, z0), P(v, y0, z1), P(v, y1, z1), P(v, y1, z0), [dir, 0, 0]);
}

/** A panel on a side wall at z, facing `side`. */
function onSide(m: MeshBuilder, mat: string, z: number, side: number, u0: number, u1: number, y0: number, y1: number, off = 0.03): void {
  const w = z + side * off;
  pane(m, mat, P(u0, y0, w), P(u1, y0, w), P(u1, y1, w), P(u0, y1, w), [0, 0, side]);
}

/** A railing along a line of corners: two rails and posts about `pitch` apart. */
function rail(m: MeshBuilder, mat: string, line: ReadonlyArray<readonly [number, number]>, y: number, pitch = 1.8, h = 1.05): void {
  for (let i = 0; i + 1 < line.length; i++) {
    const [ua, za] = line[i]!;
    const [ub, zb] = line[i + 1]!;
    for (const f of [0.5, 1]) m.rod(mat, P(ua, y + h * f, za), P(ub, y + h * f, zb), 0.035, 3, false);
    const n = Math.max(1, Math.round(Math.hypot(ub - ua, zb - za) / pitch));
    for (let k = i === 0 ? 0 : 1; k <= n; k++) {
      const [u, z] = [ua + ((ub - ua) * k) / n, za + ((zb - za) * k) / n];
      m.rod(mat, P(u, y - 0.02, z), P(u, y + h, z), 0.035, 3, false);
    }
  }
}

/** Text `h` high over exactly `w` metres. */
function fitted(text: string, h: number, w: number, flip: boolean, u0: number, v0: number, weight: number): Array<[number, number]> {
  const style = (width: number): LetterStyle => ({ width, weight, gap: 0.2 });
  const one = wordWidth(text, h, style(1));
  const none = wordWidth(text, h, style(0));
  return letters(text, u0, v0, h, flip, style((w - none) / (one - none)));
}

// --- the hull's own parts ----------------------------------------------------------------

function drawHullDetail(m: MeshBuilder, hull: HullGeometry): void {
  const side = (u: number, y: number): number => hull.halfBeam(u, y);
  // the topsides slope between the raised decks and the main deck
  for (const s of [1, -1]) {
    m.scope(`poop slope ${s > 0 ? "S" : "P"}`, () => {
      m.slab("hull", [P(13.9, D - 0.05, s * 11.26), P(19.4, D - 0.05, s * 11.26), P(15.8, POOP - 0.02, s * 11.26), P(13.9, POOP - 0.02, s * 11.26)], [0, 0, -s * 0.2]);
    });
    m.scope(`forecastle slope ${s > 0 ? "S" : "P"}`, () => {
      m.slab("hull", [P(93.4, D - 0.05, s * 11.12), P(100.7, D - 0.05, s * 11.12), P(100.7, FC, s * 11.12), P(99.8, FC, s * 11.12)], [0, 0, -s * 0.2]);
    });
    // the white bulwark round the stem, highest at its after end
    m.scope(`bow bulwark ${s > 0 ? "S" : "P"}`, () => {
      const top: ReadonlyArray<readonly [number, number]> = [[120, 0.05], [121, 3.7], [124, 3.45], [126, 3.25], [128.3, 3.05], [130.4, 2.9], [132.5, 2.75], [134.5, 2.6], [136.5, 2.45], [137.8, 2.35], [L, 2.3]];
      for (let i = 0; i + 1 < top.length; i++) {
        const [ua, ha] = top[i]!;
        const [ub, hb] = top[i + 1]!;
        const za = Math.max(0, side(ua, FC) - 0.02);
        const zb = Math.max(0, side(ub, FC) - 0.02);
        const flare = (h: number): number => h * 0.12;
        const [ta, tb] = [za > 0 ? za + flare(ha) : 0, zb > 0 ? zb + flare(hb) : 0];
        pane(m, "white", P(ua, FC - 0.02, s * za), P(ub, FC - 0.02, s * zb), P(ub, FC + hb, s * tb), P(ua, FC + ha, s * ta), [0.3, 0, s]);
        const inn = (z: number): number => s * Math.max(0, z - 0.15);
        pane(m, "white", P(ua, FC - 0.02, inn(za)), P(ub - (ub >= L ? 0.2 : 0), FC - 0.02, inn(zb)), P(ub - (ub >= L ? 0.2 : 0), FC + hb, inn(tb)), P(ua, FC + ha, inn(ta)), [-0.3, 0, -s]);
        pane(m, "white", P(ua, FC + ha, s * ta), P(ub, FC + hb, s * tb), P(ub - (ub >= L ? 0.2 : 0), FC + hb, inn(tb)), P(ua, FC + ha, inn(ta)), [0, 1, 0]);
      }
    });
    // the name on the bow, read from aft forward to starboard
    m.scope(`bow name ${s > 0 ? "S" : "P"}`, () => {
      const pts = fitted("VEGA SCORPIO", 0.75, 7.2, s < 0, s > 0 ? 114.6 : 121.8, 13.7, 0.2);
      m.facets("white", pts.map(([u, y]) => P(u, y, s * (side(u, y) + 0.15))), [0, 0, s]);
    });
  }
  m.scope("transom", () => {
    const rows: ReadonlyArray<readonly [string, number, number, number]> = [["VEGA SCORPIO", 0.86, 8.63, 12.64], ["MONROVIA", 0.63, 4.2, 11.55], ["IMO9491599", 0.42, 4.1, 10.87]];
    for (const [text, h, w, y] of rows) m.facets("white", fitted(text, h, w, false, -w / 2, y, h > 0.8 ? 0.21 : 0.19).map(([z, v]) => P(-0.04, v, z)), [-1, 0, 0]);
    // the draught marks down the middle and the strake's ends round the quarters
    for (let k = 0; k < 6; k++) onEnd(m, "white", 0, -1, k % 2 ? -0.12 : -0.22, 0.1, 9 + k * 0.28, 9.12 + k * 0.28, 0.04);
    for (const s of [1, -1]) onEnd(m, "strake", 0, -1, s > 0 ? 8.9 : -10.6, s > 0 ? 10.6 : -8.9, 11.24, 11.37, 0.04);
  });
}

// --- the house ------------------------------------------------------------------------------

const TOWER = { u: [9.3, 14.2] as const, z: [-7.9, 9.6] as const, top: 30.7 };
const WING = 11.35;
/** The bridge deck's plan: the front across the tower, the wings swept back to their tips. */
const BRIDGE: ReadonlyArray<readonly [number, number]> = [[8.4, -WING], [12, -WING], [15.1, -7.4], [15.1, 7.4], [12, WING], [8.4, WING]];
const LEVELS = [17.15, 19.8, 22.45, 25.15, 27.9] as const;

function drawTower(m: MeshBuilder): void {
  const [u0, u1] = TOWER.u;
  const [z0, z1] = TOWER.z;
  m.scope("accommodation tower", () => {
    block(m, "house", u0, u1, z0, z1, POOP - 0.1, TOWER.top, false);
    // small windows in pairs on the port side, the front's three columns after BF Fortaleza
    for (const y of [27.05, 24.35, 21.65]) for (const u of [11.7, 12.25]) onSide(m, "glass", z0, -1, u, u + 0.32, y, y + 0.7);
    onSide(m, "glass", z0, -1, 11.6, 11.9, 29, 29.8);
    onSide(m, "glass", z0, -1, 10.45, 10.75, 21.65, 22.35);
    for (const y of [27.05, 24.35, 21.65]) for (const u of [11.7, 12.25]) onSide(m, "glass", z1, 1, u, u + 0.32, y, y + 0.7);
    for (const y of [26, 23.4, 20.7]) for (const z of [-5.2, 0.6, 6.4]) for (const d of [0, 0.75]) onEnd(m, "glass", u1, 1, z + d, z + d + 0.42, y, y + 0.75);
    // the starboard part's aft wall
    onEnd(m, "glass", u0, -1, 5.2, 5.65, 29.3, 29.9);
    onEnd(m, "glass", u0, -1, 5.3, 5.75, 26.4, 26.95);
    onEnd(m, "glass", u0, -1, 6.1, 6.5, 23.45, 24.05);
    onEnd(m, "red", u0, -1, 7.5, 8.2, 23.2, 24.1);
  });
  m.scope("deck seams", () => {
    // the weld lines of the decks on the blank walls
    for (const y of LEVELS.slice(1)) {
      onSide(m, "roof", z0, -1, u0 + 0.05, u1 - 0.05, y - 0.05, y + 0.02);
      onSide(m, "roof", z1, 1, u0 + 0.05, u1 - 0.05, y - 0.05, y + 0.02);
      onEnd(m, "roof", u1, 1, z0 + 0.05, z1 - 0.05, y - 0.05, y + 0.02);
      if (y > 23) onEnd(m, "roof", 4.7, -1, -3.45, 3.45, y - 0.05, y + 0.02);
    }
  });
  m.scope("casing openings", () => {
    onEnd(m, "glass", 4.7, -1, 2.2, 2.62, 19.75, 20.35);
    for (const z of [-2.75, -1.55, -0.35]) for (let k = 0; k < 3; k++) onEnd(m, "recess", 4.7, -1, z, z + 0.85, 31.05 + k * 0.72, 31.65 + k * 0.72);
    onEnd(m, "glass", 4.7, -1, 1.5, 2.5, 32, 32.85);
    for (const z of [-2.6, 1.2]) onEnd(m, "roof", 4.7, -1, z, z + 0.8, POOP + 0.15, POOP + 2.05);
    for (const z of [-1.2, -0.5, 0.2, 2.4]) onEnd(m, "red", 4.7, -1, z, z + 0.3, 15.6, 16.1);
  });
  // the stair trunk: open platforms between the tower's port wall and the casing, a flight from each to the next
  m.scope("stair trunk", () => {
    const [za, zb] = [-5.75, -3.5];
    // the shaded wall behind the platforms
    onEnd(m, "shade", u0, -1, za, zb, POOP + 0.05, 30.5, 0.015);
    LEVELS.forEach((y, i) => {
      m.scope(`platform ${i + 1}`, () => {
        deckSlab(m, "house", 6.3, u0, za, zb, y - 0.22, y, "deck");
        rail(m, "white", [[u0 - 0.1, za + 0.06], [6.36, za + 0.06], [6.36, zb - 0.05]], y, 1.5);
        onEnd(m, "recess", u0, -1, -5.5, -4.75, y + 0.1, y + 1.95);
        if (i < 4) onEnd(m, "red", u0, -1, -4.6, -4.25, y + 0.2, y + 0.9);
      });
    });
    const stops = [POOP, ...LEVELS, 30.65];
    for (let i = 0; i + 1 < stops.length; i++) {
      m.scope(`flight ${i + 1}`, () => {
        const [ya, yb] = [stops[i]! + 0.02, stops[i + 1]!];
        const [ua, ub] = [5.9, 8.6];
        for (const z of [-4.45, -3.7]) m.slab("buff", [P(ua, ya, z), P(ua + 0.35, ya, z), P(ub, yb - 0.05, z), P(ub - 0.35, yb - 0.05, z)], [0, 0, 0.05]);
        for (let k = 1; k < 7; k++) {
          const [u, y] = [ua + 0.17 + ((ub - ua - 0.35) * k) / 7, ya + ((yb - ya) * k) / 7];
          block(m, "steel", u - 0.12, u + 0.12, -4.4, -3.7, y - 0.04, y);
        }
      });
    }
    // the trunk's outer corner post
    block(m, "house", 6.25, 6.43, za - 0.1, za + 0.02, POOP - 0.02, 30.6, false);
  });
}

/** A quadrilateral pane on the bridge's sloping wall between two corners, s0..s1 along it and h0..h1 up it. */
function wallPane(m: MeshBuilder, mat: string, lo: Ring, hi: Ring, i: number, y0: number, y1: number, s0: number, s1: number, h0: number, h1: number, off: number): void {
  const j = (i + 1) % lo.length;
  const at = (s: number, h: number): Vec3 => {
    const g = (k: 0 | 1): number => (lo[i]![k] * (1 - s) + lo[j]![k] * s) * (1 - h) + (hi[i]![k] * (1 - s) + hi[j]![k] * s) * h;
    return [g(0), y0 + (y1 - y0) * h, g(1)];
  };
  const [dx, dz] = [lo[j]![0] - lo[i]![0], lo[j]![1] - lo[i]![1]];
  const len = Math.hypot(dx, dz);
  const n: Vec3 = [-dz / len, 0, dx / len];
  const q = (s: number, h: number): Vec3 => {
    const p = at(s, h);
    return [p[0] + n[0] * off, p[1], p[2] + n[2] * off];
  };
  pane(m, mat, q(s0, h0), q(s1, h0), q(s1, h1), q(s0, h1), n);
}

function drawBridge(m: MeshBuilder): void {
  const base = plan(BRIDGE);
  // the walls stand inside the bulwark and lean out to the roof's edge
  const lo = plan([[8.4, -WING + 0.65], [11.8, -WING + 0.65], [14.6, -7.1], [14.6, 7.1], [11.8, WING - 0.65], [8.4, WING - 0.65]]);
  const hi = plan([[8.4, -WING + 0.1], [12, -WING + 0.1], [15, -7.3], [15, 7.3], [12, WING - 0.1], [8.4, WING - 0.1]]);
  const [Y0, YB, Y1, YR] = [30.6, 31.9, 33.42, 33.55];
  m.scope("bridge deck", () => {
    m.prism("house", base, Y0, YB, false);
    m.cap("house", base, Y0, false);
    m.cap("roof", base, YB);
  });
  m.scope("wheelhouse", () => {
    m.loft("house", lo, YB, hi, Y1, false);
    const roof = plan([[8.3, -WING], [12.1, -WING], [15.25, -7.4], [15.25, 7.4], [12.1, WING], [8.3, WING]]);
    m.prism("house", roof, Y1, YR, false);
    m.cap("house", roof, Y1, false);
    m.cap("roof", roof, YR);
  });
  m.scope("bridge windows", () => {
    // plan() runs from the starboard aft corner forward and round to port: 0 starboard wing's end, 1 starboard front
    // sweep, 2 front, 3 port front sweep, 4 port wing's end, 5 the aft wall
    const row = (i: number, n: number, gap: number): void => {
      for (let k = 0; k < n; k++) wallPane(m, "glass", lo, hi, i, YB, Y1, (k + gap) / n, (k + 1 - gap) / n, 0.18, 0.86, 0.03);
    };
    row(2, 11, 0.07);
    row(1, 4, 0.08);
    row(3, 4, 0.08);
    row(0, 3, 0.14);
    row(4, 3, 0.14);
    // the aft wall's windows and doors where the photographs show them, z from port to starboard
    for (const [z0, z1] of [[-9.7, -8.75], [-8.25, -7.35], [4.8, 5.6], [6.15, 7], [7.45, 8.3], [8.75, 9.6]] as const) onEnd(m, "glass", 8.4, -1, z0, z1, 32.1, 33);
    for (const [z0, z1] of [[-10.6, -10], [10, 10.6], [-5.3, -4.6]] as const) onEnd(m, "recess", 8.4, -1, z0, z1, 31.95, 33.1);
    onEnd(m, "red", 8.4, -1, -6.7, -6.05, 32.2, 32.95);
  });
  m.scope("wing brackets", () => {
    for (const [z, y, out] of [[TOWER.z[0], 28.9, -1], [TOWER.z[1], 29.4, 1]] as const) {
      const tip = out * (WING - 0.15);
      m.slab("house", [P(9.4, y, z - out * 0.02), P(9.4, Y0 + 0.02, tip), P(9.4, Y0 + 0.02, z - out * 0.02)], [2.7, 0, 0]);
    }
  });
  m.scope("bridge roof rails", () => {
    rail(m, "white", [[4.8, -3.4], [8.4, -3.4], [8.4, -11.25], [12, -11.25], [15.15, -7.3], [15.15, 7.3], [12, 11.25], [8.4, 11.25], [8.4, 3.4], [4.8, 3.4], [4.8, -3.4]], YR, 2.1);
  });
  m.scope("bridge aft walkway", () => {
    // the walkway to the stair along the aft wall, the last flight up to the roof
    deckSlab(m, "house", 7.2, 8.4, -7.2, -3.5, Y0, Y0 + 0.2, "deck");
    rail(m, "white", [[8.35, -7.15], [7.25, -7.15], [7.25, -5]], Y0 + 0.2, 1.2);
    for (const z of [-4.5, -3.8]) m.slab("buff", [P(5.6, Y0 + 0.2, z), P(5.95, Y0 + 0.2, z), P(8.28, YR - 0.03, z), P(7.93, YR - 0.03, z)], [0, 0, 0.05]);
    for (let k = 1; k < 7; k++) {
      const [u, y] = [5.78 + (2.43 * k) / 7, Y0 + 0.2 + ((YR - Y0 - 0.2) * k) / 7];
      block(m, "steel", u - 0.12, u + 0.12, -4.45, -3.8, y - 0.04, y);
    }
  });
}

/** A yellow pole mast on the bridge's roof with its ladder, braces and scanner. */
function radarMast(m: MeshBuilder, name: string, u: number, z: number, top: number, brace: number, bar: number): void {
  const y0 = 33.5;
  m.scope(name, () => {
    m.rod("mast", P(u, y0, z), P(u, top - 0.9, z), 0.19, 6);
    m.rod("mast", P(u, y0 + (top - y0) * 0.62, z), P(u + 0.6, y0, z + brace), 0.07, 4);
    m.rod("mast", P(u, y0 + 1.6, z), P(u - 1, y0, z), 0.08, 4);
    for (let k = 0; k < 5; k++) block(m, "mast", u - 0.42, u - 0.17, z - 0.18, z + 0.18, y0 + 0.9 + ((top - y0 - 2.4) * k) / 4, y0 + 0.96 + ((top - y0 - 2.4) * k) / 4);
    deckSlab(m, "mast", u - 0.55, u + 0.55, z - 0.7, z + 0.7, top - 0.95, top - 0.85, "mast");
    m.prism("white", ngon(8, 0.3, 0, u - L / 2, z), top - 0.85, top - 0.2);
    block(m, "white", u - 0.14, u + 0.14, z - bar, z + bar, top - 0.2, top);
  });
}

function drawFunnel(m: MeshBuilder): void {
  const Y0 = 33.5;
  const [za, zb] = [-2.4, -0.1];
  const ring = (y: number): Ring => {
    const t = (y - Y0) / 4.1;
    return plan([[6.6 - 1.6 * t, za], [8.5 - 0.5 * t, za], [8.5 - 0.5 * t, zb], [6.6 - 1.6 * t, zb]]);
  };
  m.scope("funnel", () => {
    const bands: ReadonlyArray<readonly [string, number]> = [["yellow", 34.9], ["red", 35.85], ["black", 36.85], ["yellow", 37.2], ["black", 37.6]];
    let y = Y0;
    bands.forEach(([mat, top], i) => {
      m.loft(mat, ring(y), y, ring(top), top, i === bands.length - 1);
      y = top;
    });
    onEnd(m, "recess", 6.45, -1, -1.9, -0.6, 33.65, 34.1, 0.05);
  });
  m.scope("exhaust pipes", () => {
    m.rod("steel", P(7.2, 37.5, -1.6), P(6.7, 38.5, -1.6), 0.5, 10);
    m.rod("black", P(6.8, 38.3, -1.6), P(5.9, 40.1, -1.6), 0.56, 10);
    for (const [u, y] of [[6.4, 39], [5.8, 38.7], [5.3, 38.4]] as const) m.rod("black", P(u + 0.5, 37.5, -0.65), P(u, y, -0.65), 0.17, 6);
  });
  m.emit("smoke", P(5.9, 40.1, -1.6), 0.45);
}

function drawRoofGear(m: MeshBuilder): void {
  radarMast(m, "port radar mast", 9.4, -3.6, 38.9, -2.6, 1.3);
  radarMast(m, "starboard radar mast", 9.7, 3.5, 41.2, 2.6, 0.9);
  m.scope("satellite domes", () => {
    m.rod("mast", P(11.4, 33.5, -8), P(11.4, 36, -8), 0.12, 6);
    for (const d of [-0.5, 0.5]) m.rod("mast", P(11.4, 35.2, -8), P(11.4 + d, 33.5, -8 + d), 0.06, 4);
    for (const [u, z, y, r] of [[11.4, -8, 36, 0.42], [10.4, 7.6, 34.6, 0.36], [12.4, 5.2, 34.3, 0.3], [10, -6.4, 34.2, 0.3]] as const) {
      if (y < 36) m.rod("white", P(u, 33.5, z), P(u, y, z), 0.07, 4, false);
      m.prism("white", ngon(8, r, 0, u - L / 2, z), y, y + r, false);
      m.loft("white", ngon(8, r, 0, u - L / 2, z), y + r, ngon(8, r * 0.45, 0, u - L / 2, z), y + r * 1.9);
    }
    // whip aerials
    for (const [u, z, top] of [[11.6, -10.9, 41.3], [8.9, -10.6, 37.4], [9.2, 6.6, 38.3], [9.2, 10.9, 38], [13.6, 0.6, 37]] as const) m.rod("white", P(u, 33.5, z), P(u, top, z), 0.045, 3, false);
  });
}

// --- the poop and its boats -------------------------------------------------------------------

/** A boat's shell along its axis: [distance, half width, height, depth] rings of eight, square to the axis. */
function boatHull(m: MeshBuilder, mat: string, at: Vec3, tilt: number, rings: ReadonlyArray<readonly [number, number, number, number]>): void {
  const [c, s] = [Math.cos(tilt), Math.sin(tilt)];
  // d runs forward (up the ramp), h square to it
  const Q = (d: number, h: number, z: number): Vec3 => P(at[0] + d * c - h * s, at[1] + d * s + h * c, at[2] + z);
  const ringOf = ([d, w, up, dn]: readonly [number, number, number, number]): Vec3[] => [
    Q(d, 0, -w), Q(d, up * 0.65, -w * 0.86), Q(d, up, -w * 0.45), Q(d, up, w * 0.45), Q(d, up * 0.65, w * 0.86), Q(d, 0, w), Q(d, -dn * 0.7, w * 0.7), Q(d, -dn, 0), Q(d, -dn * 0.7, -w * 0.7),
  ];
  const rs = rings.map(ringOf);
  for (let i = 0; i + 1 < rs.length; i++) {
    const [a, b] = [rs[i]!, rs[i + 1]!];
    const mid = Q((rings[i]![0] + rings[i + 1]![0]) / 2, 0, 0);
    for (let k = 0; k < 9; k++) {
      const j = (k + 1) % 9;
      const out: Vec3 = [(a[k]![0] + b[j]![0]) / 2 - mid[0], (a[k]![1] + b[j]![1]) / 2 - mid[1], (a[k]![2] + b[j]![2]) / 2 - mid[2]];
      pane(m, mat, a[k]!, a[j]!, b[j]!, b[k]!, out);
    }
  }
  const end = (r: Vec3[], dir: number): void => {
    const pts: Vec3[] = [];
    for (let k = 1; k + 1 < 9; k++) pts.push(r[0]!, r[k]!, r[k + 1]!);
    m.facets(mat, pts, [dir * c, dir * s, 0]);
  };
  end(rs[0]!, -1);
  end(rs[rs.length - 1]!, 1);
}

function drawBoats(m: MeshBuilder): void {
  const BD = 17.1;
  m.scope("boat deck", () => {
    deckSlab(m, "house", 2.6, 15.3, -11.15, -7.9, BD - 0.22, BD, "deck");
    deckSlab(m, "house", 6.6, TOWER.u[0], -7.9, -5.85, BD - 0.22, BD, "deck");
    block(m, "house", 7.6, 15.1, -8.9, -7.9, POOP - 0.05, BD - 0.22, false);
    for (const u of [2.75, 5.8, 9, 12.1, 15.15]) block(m, "white", u - 0.09, u + 0.09, -11.12, -10.94, POOP - 0.02, BD - 0.22, false);
    for (const u of [8.6, 11.4, 13.6]) onSide(m, "recess", -8.9, -1, u, u + 0.75, POOP + 0.1, POOP + 1.9);
    onSide(m, "red", -8.9, -1, 9.9, 10.5, POOP + 0.6, POOP + 1.4);
    rail(m, "white", [[7.9, -11.05], [15.2, -11.05], [15.2, -8.1]], BD);
    rail(m, "white", [[3.6, -11.05], [2.7, -11.05], [2.7, -9.1]], BD, 1);
    // the glazed shelter and the liferafts beside the tower
    block(m, "house", 12.7, 15.1, -9.2, -7.9, BD - 0.02, 19.1);
    onSide(m, "glass", -9.2, -1, 12.95, 13.75, 17.9, 18.8);
    onSide(m, "glass", -9.2, -1, 14.05, 14.85, 17.9, 18.8);
    for (const u of [10.2, 11.5]) m.rod("white", P(u, BD + 0.45, -10.2), P(u + 1.05, BD + 0.45, -10.2), 0.34, 8);
  });
  m.scope("freefall lifeboat", () => {
    const tilt = 0.6;
    const at: Vec3 = [3, 19.05, -7.35];
    boatHull(m, "boat", at, tilt, [[-3.6, 0.12, 0.1, 0.35], [-3.15, 0.7, 0.6, 0.75], [-2, 1.25, 1.1, 1.05], [-0.4, 1.42, 1.25, 1.2], [1.8, 1.42, 1.25, 1.2], [2.9, 1.25, 1.1, 1.05], [3.3, 1, 0.8, 0.8]]);
    // the helmsman's turret at the upper end, its windows looking aft
    const [c, s] = [Math.cos(tilt), Math.sin(tilt)];
    const Q = (d: number, h: number, z: number): Vec3 => P(at[0] + d * c - h * s, at[1] + d * s + h * c, at[2] + z);
    m.slab("boat", [Q(1.3, 1.1, -0.75), Q(1.7, 1.95, -0.65), Q(2.6, 1.95, -0.65), Q(2.8, 1.1, -0.75)], [0, 0, 1.4]);
    for (const z of [-0.5, 0.12]) pane(m, "glass", Q(1.4, 1.25, z), Q(1.4, 1.25, z + 0.38), Q(1.62, 1.72, z + 0.38), Q(1.62, 1.72, z), [-1, 0, 0]);
    pane(m, "white", Q(-1.6, 1.24, -0.45), Q(-1.6, 1.24, 0.45), Q(-1.35, 1.26, 0.45), Q(-1.35, 1.26, -0.45), [-s, c, 0]);
  });
  m.scope("lifeboat ramp", () => {
    for (const z of [-8.95, -5.75]) {
      m.rod("white", P(0.75, POOP - 0.02, z), P(0.75, 17.2, z), 0.17, 6);
      m.rod("white", P(0.75, 17.1, z), P(6.6, 21.4, z), 0.17, 6);
      m.rod("white", P(6.5, BD - 0.1, z), P(6.5, 22.4, z), 0.14, 6);
    }
    m.rod("white", P(0.75, 15.4, -8.95), P(0.75, 15.4, -5.75), 0.13, 5);
    m.rod("white", P(6.5, 22.35, -8.95), P(6.5, 22.35, -5.75), 0.12, 5);
    for (const u of [2.2, 5]) m.rod("white", P(u, 17.1 + (u - 0.75) * 0.735, -8.95), P(u, 17.1 + (u - 0.75) * 0.735, -5.75), 0.1, 5);
    rail(m, "white", [[6.7, -5.85], [8.9, -5.85]], BD, 1.2);
  });
  m.scope("rescue boat", () => {
    boatHull(m, "boat", [5.8, 18.25, -10.05], 0, [[-1.9, 0.6, 0.35, 0.3], [-1.3, 0.8, 0.4, 0.5], [0.8, 0.8, 0.4, 0.5], [1.6, 0.5, 0.45, 0.3], [2, 0.1, 0.45, 0.05]]);
    block(m, "white", 4.9, 5.15, -10.7, -9.4, BD - 0.02, 17.9);
    block(m, "white", 6.4, 6.65, -10.7, -9.4, BD - 0.02, 17.9);
    // its davit
    m.rod("mast", P(8.4, BD - 0.02, -10.4), P(8.4, 19.3, -10.4), 0.24, 8);
    m.rod("mast", P(8.4, 19.1, -10.4), P(5.4, 21.9, -10.1), 0.16, 6);
    m.rod("steel", P(5.5, 21.7, -10.1), P(5.5, 18.7, -10.1), 0.03, 3, false);
  });
  // starboard: the lower house aft of the tower with its open top, the gangway platforms at the ship's side
  m.scope("starboard house", () => {
    block(m, "house", 4.85, TOWER.u[0], 3.5, 9.3, POOP - 0.05, 22.6, false);
    const ring = plan([[4.75, 3.62], [TOWER.u[0], 3.62], [TOWER.u[0], 9.4], [4.75, 9.4]]);
    m.cap("deck", ring, 22.6);
    onEnd(m, "glass", 4.85, -1, 5.1, 5.5, 21, 21.55);
    onEnd(m, "glass", 4.85, -1, 5.7, 6.1, 21, 21.55);
    for (let k = 0; k < 4; k++) onEnd(m, "recess", 4.85, -1, 5.1, 6.75, 17.3 + k * 0.38, 17.58 + k * 0.38);
    onEnd(m, "recess", 4.85, -1, 7.6, 8.35, POOP + 0.1, POOP + 1.95);
    onSide(m, "recess", 9.3, 1, 6, 6.75, 17.2, 19.1);
    rail(m, "white", [[TOWER.u[0] - 0.05, 9.3], [4.9, 9.3], [4.9, 3.7]], 22.6);
    boatHull(m, "blue", [6.6, 23.1, 6.6], 0, [[-1.2, 1.9, 0.5, 0.5], [0.9, 1.9, 0.5, 0.5]]);
  });
  m.scope("starboard platforms", () => {
    deckSlab(m, "house", 3.6, 14.1, 9.3, 11.2, 16.88, BD, "deck");
    deckSlab(m, "house", 2.9, 4.85, 6.6, 9.3, 16.88, BD, "deck");
    deckSlab(m, "house", 8, 14.1, 9.6, 11.15, 19.55, 19.75, "deck");
    rail(m, "white", [[4.7, 6.7], [3, 6.7], [3, 9.2], [3.7, 11.1], [14, 11.1]], BD);
    rail(m, "white", [[8.1, 9.7], [8.1, 11.05], [14, 11.05]], 19.75);
    for (const u of [3.8, 8.1, 13.9]) block(m, "white", u - 0.09, u + 0.09, 10.95, 11.12, POOP - 0.02, 16.88, false);
    for (const u of [8.1, 13.9]) block(m, "white", u - 0.09, u + 0.09, 10.93, 11.1, BD, 19.55, false);
    m.rod("white", P(9, 20.2, 10.5), P(10.1, 20.2, 10.5), 0.34, 8);
    // the gangway stowed along the rail
    block(m, "steel", 4.2, 7.6, 10.35, 10.95, 17.45, 17.75);
  });
}

function drawPoopGear(m: MeshBuilder): void {
  // the provision crane: a post widening to its slewing head, the jib resting across to port
  m.scope("provision crane", () => {
    const [u, z] = [1.45, 3.35];
    const r = (rad: number): Ring => ngon(10, rad, 0, u - L / 2, z);
    m.loft("yellow", r(0.95), POOP - 0.02, r(0.55), POOP + 0.7, false);
    m.prism("yellow", r(0.55), POOP + 0.7, 17.3, false);
    m.prism("buff", r(0.55), 17.3, 20.3, false);
    m.loft("buff", r(0.55), 20.3, r(0.8), 21, false);
    m.prism("buff", r(0.8), 21, 23.4, false);
    m.prism("buff", r(1.1), 23.4, 23.8);
    m.cap("buff", r(1.1), 23.4, false);
    m.prism("buff", r(0.88), 23.8, 26.5);
    block(m, "buff", u - 0.5, u + 0.5, z - 0.4, z + 0.4, 26.5, 27.1);
    // the jib deepens towards its heel; the ram under it
    const [d0, d1]: [Vec3, Vec3] = [P(1.45, 26, 2.6), P(4.4, 25.9, -10.4)];
    const len = Math.hypot(d1[0] - d0[0], d1[2] - d0[2]);
    const [nx, nz] = [-(d1[2] - d0[2]) / len, (d1[0] - d0[0]) / len];
    const off = (p: Vec3, y: number, k: number): Vec3 => [p[0] + nx * k, p[1] + y, p[2] + nz * k];
    m.slab("buff", [off(d0, -0.5, 0.3), off(d1, -0.25, 0.3), off(d1, 0.3, 0.3), off(d0, 0.45, 0.3)], [-nx * 0.6, 0, -nz * 0.6]);
    m.rod("buff", [d1[0], d1[1] + 0.1, d1[2]], [d1[0] + 0.15, d1[1] - 1.1, d1[2] - 0.35], 0.2, 5);
    m.rod("buff", P(1.6, 24, 2.6), P(2.35, 25.6, -1.4), 0.14, 6);
  });
  m.scope("mooring winches aft", () => {
    for (const z of [-5.2, 6.3]) {
      block(m, "lash", 1.6, 2.9, z - 1.5, z + 1.5, POOP - 0.03, POOP + 0.45);
      for (const d of [-1.3, -0.3, 0.7]) m.rod("lash", P(2.3, POOP + 1.05, z + d), P(2.3, POOP + 1.05, z + d + 0.12), 0.85, 10);
      m.rod("steel", P(2.3, POOP + 1.05, z - 1.2), P(2.3, POOP + 1.05, z + 0.75), 0.5, 8);
      block(m, "lash", 1.85, 2.75, z + 0.95, z + 1.45, POOP + 0.45, POOP + 1.5);
    }
    for (const z of [-2.2, -0.9, 0.9, 9.2]) {
      block(m, "yellow", 0.7, 1.5, z - 0.4, z + 0.4, POOP - 0.03, POOP + 0.12);
      m.prism("lash", ngon(8, 0.28, 0, 1.1 - L / 2, z), POOP + 0.12, POOP + 0.95);
    }
    // the ensign staff
    m.rod("white", P(0.35, POOP, -1.7), P(0.1, POOP + 4, -1.7), 0.05, 4);
  });
}

// --- the cargo deck -----------------------------------------------------------------------------

function drawCrane(m: MeshBuilder, k: number, hull: HullGeometry): void {
  const u = CRANES[k]!;
  const z = CRANE_Z;
  const tip = JIBS[k]!;
  const box = (u0: number, u1: number, z0: number, z1: number, c = 0.3): Ring => plan([[u0, z0 + c], [u0 + c, z0], [u1 - c, z0], [u1, z0 + c], [u1, z1 - c], [u1 - c, z1], [u0 + c, z1], [u0, z1 - c]]);
  const low = box(u - 1.45, u + 1.45, z - 0.9, z + 1.3, 0.15);
  const round = (r: number): Ring => box(u - r, u + r, z + 0.25 - r, z + 0.25 + r, r * 0.58);
  m.scope(`crane ${k + 1}`, () => {
    m.scope("pedestal", () => {
      m.loft("coam", box(u - 1.9, u + 1.9, z - 1.05, z + 1.45, 0.15), D - 0.02, low, D + 0.8, false);
      m.prism("coam", low, D + 0.8, 14.25, false);
      onEnd(m, "black", u - 1.45, -1, z - 0.35, z + 0.35, D + 0.75, 13.9, 0.05);
      m.prism("crane", low, 14.25, 21.4, false);
      m.loft("crane", low, 21.4, round(1.4), 23.4, false);
    });
    m.scope("slewing ring", () => {
      m.prism("mast", round(1.45), 23.4, 24.6);
      m.cap("mast", round(1.45), 23.4, false);
      for (const y of [23.95, 24.65]) {
        const r = round(1.8);
        for (let i = 0; i < 8; i++) m.rod("mast", [r[i]![0], y, r[i]![1]], [r[(i + 1) % 8]![0], y, r[(i + 1) % 8]![1]], 0.05, 3, false);
      }
      for (const p of round(1.8)) m.rod("mast", [p[0], 23.35, p[1]], [p[0], 24.65, p[1]], 0.05, 3, false);
      deckSlab(m, "mast", u - 1.8, u + 1.8, z - 1.5, z + 2, 23.25, 23.38, "mast");
    });
    m.scope("column", () => {
      m.loft("crane", box(u - 1.35, u + 1.35, z - 0.85, z + 1.25), 24.6, box(u - 1.35, u + 1.25, z - 0.8, z + 1.2), 28.6, false);
      m.loft("crane", box(u - 1.35, u + 1.25, z - 0.8, z + 1.2), 28.6, box(u - 1.05, u + 0.95, z - 0.6, z + 1), 34, true);
      // the sheaves on its head, the cab on its inboard side looking forward
      for (const d of [-0.2, 0.5]) m.rod("crane", P(u - 0.3, 34.1, z + d), P(u - 0.3, 34.1, z + d + 0.16), 0.55, 8);
      block(m, "crane", u - 0.4, u + 1.75, z + 1.27, z + 2.55, 24.75, 26.95);
      onEnd(m, "glass", u + 1.75, 1, z + 1.42, z + 2.4, 25.3, 26.7);
      onSide(m, "glass", z + 2.55, 1, u + 0.2, u + 1.55, 25.5, 26.7);
      for (let i = 0; i < 6; i++) block(m, "mast", u - 1.55, u - 1.33, z - 0.1, z + 0.35, 25.4 + i * 0.55, 25.46 + i * 0.55);
    });
    // the jib: a box girder of two depths, its luffing wires and hook
    m.scope("jib", () => {
      const heel: Vec3 = [u + 1.2, k === 0 ? 25.9 : 26.8, z + 0.2];
      const dir: Vec3 = [tip[0] - heel[0], tip[1] - heel[1], tip[2] - heel[2]];
      const len = Math.hypot(dir[0], dir[1], dir[2]);
      const lat = Math.hypot(dir[0], dir[2]);
      const [nx, nz] = [-dir[2] / lat, dir[0] / lat];
      const at = (t: number, y: number, s: number): Vec3 => P(heel[0] + dir[0] * t + nx * s, heel[1] + dir[1] * t + y, heel[2] + dir[2] * t + nz * s);
      for (const [t0, t1, a, b, w] of [[0, 0.12, 0.45, 0.72, 0.62], [0.12, 0.82, 0.72, 0.6, 0.62], [0.82, 1, 0.6, 0.38, 0.62]] as const) {
        m.slab("crane", [at(t0, -a, w), at(t1, -b, w), at(t1, b, w), at(t0, a, w)], [-2 * w * nx, 0, -2 * w * nz]);
      }
      for (const t of [0.22, 0.5, 0.78]) m.slab("crane", [at(t, -0.62, 0.8), at(t + 0.035, -0.62, 0.8), at(t + 0.035, -0.85, 0.8), at(t, -0.85, 0.8)], [-1.6 * nx, 0, -1.6 * nz]);
      for (const s of [-0.4, 0.4]) {
        m.rod("rope", P(u + 0.2, 34.35, z + 0.2 + s), at(0.97, 0.42, s), 0.05, 3, false);
        m.rod("rope", P(u + 0.2, 33.8, z + 0.2 + s), at(0.88, 0.55, s), 0.05, 3, false);
      }
      const hook = at(1 - 1.9 / len, -0.4, 0);
      m.rod("rope", hook, [hook[0], hook[1] - 1.5, hook[2]], 0.06, 4, false);
      m.box("black", hook[0], hook[2], 0.5, 0.4, hook[1] - 2.3, hook[1] - 1.5);
    });
    // the rest: a post from the deck with a cradle under the jib's head, its ladder behind
    m.scope("jib rest", () => {
      const base = hull.deck(tip[0]);
      const r = u < 60 ? 0.42 : 0.4;
      block(m, "crane", tip[0] - 0.15 - r, tip[0] - 0.15 + r, tip[2] - 0.55, tip[2] + 0.55, base - 0.04, tip[1] - 0.95);
      block(m, "crane", tip[0] - 0.9, tip[0] + 0.45, tip[2] - 0.85, tip[2] + 0.85, tip[1] - 0.95, tip[1] - 0.5);
      for (const s of [-0.78, 0.78]) block(m, "crane", tip[0] - 0.9, tip[0] + 0.45, tip[2] + s - 0.07, tip[2] + s + 0.07, tip[1] - 0.5, tip[1] + 0.35);
      for (const d of [-0.22, 0.22]) m.rod("mast", P(tip[0] - 1, base, tip[2] + d), P(tip[0] - 1, tip[1] - 1.2, tip[2] + d), 0.04, 3, false);
      for (let i = 1; i < 12; i++) block(m, "mast", tip[0] - 1.03, tip[0] - 0.97, tip[2] - 0.22, tip[2] + 0.22, base + i * 1.05, base + i * 1.05 + 0.05);
    });
  });
}

function drawCargoDeck(m: MeshBuilder, hull: HullGeometry): void {
  // the green cell guide frame between the two after bays: upright panels with oval holes under a railed walkway
  m.scope("cell guide frame", () => {
    const [ua, ub, top] = [27.85, 29.15, 20.6];
    for (const zc of [-9.8, -4.95, 0, 4.95, 9.8]) {
      const w = Math.abs(zc) > 9 ? 1.05 : 1.35;
      block(m, "lash", ua, ub, zc - w, zc + w, D - 0.02, top - 0.4, false);
      for (const [u, dir] of [[ua, -1], [ub, 1]] as const) {
        for (const y of [15.6, 18.3]) m.facets("black", ovalPane(u + dir * 0.04, zc, y), [dir, 0, 0]);
        for (const s of [-1, 1]) onEnd(m, "coam", u, dir, s > 0 ? zc + w - 0.28 : zc - w, s > 0 ? zc + w : zc - w + 0.28, D + 0.1, top - 0.45, 0.04);
      }
    }
    deckSlab(m, "lash", ua - 0.05, ub + 0.05, -10.9, 10.9, top - 0.4, top, "deck");
    for (const u of [ua, ub]) rail(m, "lash", [[u, -10.8], [u, 10.8]], top, 2.7);
    for (const y of [14.6, 17]) block(m, "lash", ua + 0.35, ub - 0.35, -8.8, 8.8, y, y + 0.25);
  });
  // the stanchions that carry the outer boxes beside the coamings, and the walkways between the bays
  m.scope("stanchions", () => {
    for (const [a, b] of BAYS) {
      for (const u of b - a > 8 ? [a + 0.3, (a + b) / 2, b - 0.3] : [a + 0.3, b - 0.5]) {
        for (const s of [1, -1]) {
          const y0 = hull.deck(u) - 0.02;
          block(m, "coam", u - 0.2, u + 0.2, s > 0 ? 9.66 : -10.15, s > 0 ? 10.15 : -9.66, y0, T - 0.24);
          block(m, "coam", u - 0.28, u + 0.28, s > 0 ? 9.55 : -10.3, s > 0 ? 10.3 : -9.55, T - 0.24, T - 0.06);
        }
      }
    }
  });
  const walks: ReadonlyArray<readonly [number, number]> = [[57.9, 59.7], [74.6, 77.6]];
  walks.forEach(([a, b], i) => m.scope(`cross walkway ${i + 1}`, () => {
    deckSlab(m, "coam", a, b, -HW, HW, 13.2, 13.4, "deck");
    for (const z of [-9.6, -4.8, 0, 4.8, 9.6]) block(m, "coam", (a + b) / 2 - 0.2, (a + b) / 2 + 0.2, z - 0.2, z + 0.2, D - 0.02, 13.2, false);
    for (const u of [a + 0.08, b - 0.08]) rail(m, "coam", [[u, -HW + 0.1], [u, HW - 0.1]], 13.4, 2.4);
    for (const z of [-6.5, 2.5, 6.5]) m.prism("coam", ngon(8, 0.3, 0, (a + b) / 2 - L / 2, z), 13.38, 14.5);
  }));
  // the raked frames that carry the boxes over the forecastle
  m.scope("forecastle frames", () => {
    const legs: ReadonlyArray<readonly [number, number, number]> = [[104.2, 104.8, 8.9], [109.3, 110.2, 8.9], [115.2, 116.4, 8.9], [121.4, 120.2, 7.9], [122.6, 122.6, 7.4]];
    for (const [ua, ub, z] of legs) {
      for (const s of [1, -1]) {
        m.slab("coam", [P(ua - 0.28, FC - 0.02, s * z), P(ua + 0.28, FC - 0.02, s * z), P(ub + 0.28, TF - 0.55, s * z), P(ub - 0.28, TF - 0.55, s * z)], [0, 0, -s * 0.45]);
        m.rod("coam", P(ua, FC, s * 4), P(ub, TF - 0.5, s * 4), 0.2, 6, false);
      }
      block(m, "coam", ub - 0.3, ub + 0.3, -z - 0.05, z + 0.05, TF - 0.55, TF - 0.12);
    }
    // the covers' grating on top: two girders each side and a plate under each bay
    for (const s of [1, -1]) block(m, "coam", 104.45, 122.85, s > 0 ? 7.2 : -7.6, s > 0 ? 7.6 : -7.2, TF - 0.5, TF - 0.14);
    for (const [a, b] of TOP_BAYS) deckSlab(m, "hatch", a, b, -8.6, 8.6, TF - 0.12, TF - 0.02, "hatch");
  });
  m.scope("forecastle store", () => {
    block(m, "house", 124.9, 127, -2.6, 2.6, FC - 0.02, FC + 2.2);
    onEnd(m, "recess", 124.9, -1, -0.4, 0.4, FC + 0.1, FC + 1.9);
  });
}

/** An oval hole's outline on a wall across the ship: a fan of triangles. */
function ovalPane(u: number, z: number, y: number): Vec3[] {
  const pts: ReadonlyArray<readonly [number, number]> = [[-0.4, -0.5], [-0.2, -0.8], [0.2, -0.8], [0.4, -0.5], [0.4, 0.5], [0.2, 0.8], [-0.2, 0.8], [-0.4, 0.5]];
  const out: Vec3[] = [];
  for (let k = 1; k + 1 < pts.length; k++) for (const i of [0, k, k + 1]) out.push(P(u, y + pts[i]![1], z + pts[i]![0]));
  return out;
}

// --- the builds --------------------------------------------------------------------------------

export function shipFeeder(): MeshBuilder {
  const m = worldShip(feederSpec());
  const hull = hullGeometry(HULL);
  m.scope("hull detail", () => drawHullDetail(m, hull));
  m.scope("house", () => {
    drawTower(m);
    drawBridge(m);
    drawFunnel(m);
    drawRoofGear(m);
  });
  m.scope("poop", () => {
    drawBoats(m);
    drawPoopGear(m);
  });
  m.scope("cargo deck", () => {
    drawCargoDeck(m, hull);
    CRANES.forEach((_, k) => drawCrane(m, k, hull));
  });
  return m;
}

/** The distant model's blocks: the load, the tower and bridge, the two cranes. */
export function shipFeederLod(): MeshBuilder {
  const far: ShipSpec = {
    ...feederSpec(),
    items: [
      { ...LOAD, items: [{ k: "containers", u: [15.3, 100.5], bays: 1, hw: HW, y: T, tiers: 4 }] } as Item,
      { k: "box", u: [6, 14.2], z: [-7.9, 9.6], y: [POOP - 0.1, 30.6], mat: "house" },
      { k: "box", u: [8.4, 14.6], z: [-WING, WING], y: [30.6, 33.5], mat: "house" },
      { k: "box", u: [CRANES[0] - 1.4, CRANES[0] + 1.4], z: [CRANE_Z - 1, CRANE_Z + 1.2], y: [D, 34.4], mat: "crane" },
      { k: "box", u: [CRANES[1] - 1.4, CRANES[1] + 1.4], z: [CRANE_Z - 1, CRANE_Z + 1.2], y: [D, 34.4], mat: "crane" },
    ],
  };
  return shipLod(far);
}
