// RMS Olympic as built (1911), the White Star liner behind `veh-ship-olympic`
// (docs/models/world-ships-passenger.md). The hull kit cannot say her white upper works
// flush with the black side, the promenades open under them or the curved bridge front, so
// this module draws the whole ship; `rmsOlympicSpec` keeps her figures for the family.
//
// Measured off the builders' side plan of 1911 (4.46 px/m, turned back by its 0.35 degrees)
// and the photographs in assets/ship-olympic. Metres from the stern (u), heights from the
// keel, the water at 10.5.
//   the black ends at the C deck: 22.9 at the stern, 21.2 amidships, 25.4 at the stem
//   white over it: the poop to 33, the house 46-214, the forecastle 229-269, curved down into the wells
//   on the house: C deck ports 22.2, B deck windows 24.35-25.65, the A deck's screen to 26.95,
//   the promenade open to 28.75, the boat deck 28.9, its houses to 31.6
//   B deck open aft (54-91) and at the forward corners (200.5-210)
//   funnels 85, 122, 156, 192: 7.5 x 6 m, tops 53.2, the black 7 m, raked 1 in 6
//   masts 45.2 and 230.6; crow's nest 37; boats 66-106 and 164-203, four a side in each group
//   wing screws 7.2 m with three blades, the centre one 5.1 m with four

import type { MeshBuilder } from "./meshBuilder.ts";
import { MeshBuilder as Builder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { LOD_PALETTE, lodPolygon } from "./lodKit.ts";
import { lodBar } from "./lodAir.ts";
import { lerpTable, shipPalette, type HullForm, type Item, type ShipSpec } from "./hullKit.ts";
import { measureWaterRig } from "./waterRig.ts";

type P2 = readonly [number, number];

const L = 269;
const DRAFT = 10.5;
/** The foremast's truck: the ship's height, which stays what it was. */
const TOP = 70.014;
const FORM: HullForm = { fine: true, length: L, beam: 28.2, depth: 20.4, draft: DRAFT, bow: "plumb", stern: "cruiser", section: "round", entry: 0.22, run: 0.16, rake: 0.008, sheer: [0.8, 3], forecastle: [40, 3.7], poop: [33, 2.4], boot: 0.35, stripe: 0, screws: 3, counter: [9, 17.4, 22.9] };
const LIVERY: Record<string, string> = {
  hull: "#17191d", bottom: "#8f2a20", boot: "#a2301f", gold: "#d2a53a", house: "#f3f1ea", white: "#f6f4ee", roof: "#d6d3c8", deck: "#bb9d6f",
  shade: "#54585b", dark: "#24282b", dim: "#74777a", mouth: "#a9a598", funnel: "#d08f45", black: "#1b1c1f", mast: "#7d5836", rope: "#3a3733", screw: "#b48a45", cover: "#cfc7b2", wood: "#7a5232", iron: "#2c2f33",
};

const FUNNELS: readonly number[] = [85, 122, 156, 192];
const FUNNEL_TOP = 53.2;
const RAKE = 1 / 6;
const FORE = 230.6;
const MAIN = 45.2;
const BOATS: readonly number[] = [70.5, 80.8, 91, 101.3, 168.5, 178.5, 188.5, 198.6];

/** Her figures on the family's spec; the foremast, for the height the waterline is measured against, and the boat deck's rail. */
export function rmsOlympicSpec(): ShipSpec {
  const items: Item[] = [
    { k: "rod", a: [FORE, 25, 0], b: [FORE, TOP, 0], r: 0.3, mat: "mast", name: "foremast" },
    { k: "rail", u: [108, 163], y: 28.9, hw: 13.8, h: 1.1, name: "boat deck rail" },
  ];
  return { kind: "passenger", hull: FORM, livery: LIVERY, items };
}

// --- the lines ------------------------------------------------------------------------------

/** Where the black ends and the white begins, along the ship. */
const LINE: P2[] = [[0, 22.9], [33, 21.95], [60, 21.4], [110, 21.15], [150, 21.2], [177, 21.5], [200, 21.8], [216, 22.1], [240, 23], [255, 24.1], [269, 25.4]];
/** The poop's and the forecastle's decks. */
const POOP: P2[] = [[0, 24.4], [33, 24.15]];
const FCSLE: P2[] = [[229, 24.7], [240, 25.15], [255, 26.05], [269, 27.1]];
/** The stern's and the stem's profiles: height, metres from the stern. */
const STERN: P2[] = [[0, 14.2], [5, 14], [8, 9.6], [DRAFT, 9], [17.4, 8.8], [18.6, 6.2], [20.6, 2.7], [22.9, 0], [30, 0]];
const STEM: P2[] = [[0, 243], [0.8, 249.5], [2.2, 255], [5, 262.6], [8, 266.8], [DRAFT, 268.1], [27.1, L]];
/** Half-breadths by station (0 the stern, 1 the stem) at the upper decks, the waterline, 2.2 m up and the keel. */
const AT_DECK: P2[] = [[0, 0.3], [0.003, 2.6], [0.0085, 4.7], [0.017, 6.4], [0.03, 8.1], [0.05, 9.8], [0.075, 11.3], [0.1, 12.3], [0.125, 13], [0.17, 13.75], [0.23, 14.1], [0.69, 14.1], [0.745, 13.8], [0.8, 12.95], [0.85, 11.3], [0.89, 9.2], [0.925, 6.75], [0.955, 4.35], [0.98, 2.1], [0.993, 0.85], [1, 0.16]];
const AT_WATER: P2[] = [[0, 0.22], [0.05, 2.2], [0.1, 5.2], [0.17, 9.6], [0.25, 12.9], [0.33, 14.1], [0.64, 14.1], [0.72, 13], [0.8, 10.2], [0.87, 6.7], [0.93, 3.5], [0.97, 1.5], [1, 0.14]];
const AT_BILGE: P2[] = [[0, 0.22], [0.05, 0.6], [0.1, 1.6], [0.2, 6.4], [0.3, 11.6], [0.38, 13.7], [0.62, 13.7], [0.7, 11.2], [0.8, 6.2], [0.9, 2], [1, 0.14]];
const AT_KEEL: P2[] = [[0, 0.2], [0.1, 0.35], [0.22, 2.5], [0.36, 10], [0.62, 10], [0.72, 4.8], [0.85, 0.9], [1, 0.12]];
/** Where the side reaches its full breadth. */
const FULL: P2[] = [[0, 22.9], [0.1, 21], [0.25, 15], [0.64, 15], [0.8, 21], [1, 25.4]];

/** The hull's sections, metres from the stern at the deck: every break of the upper works is one. */
const STATIONS: readonly number[] = [0, 0.8, 2.3, 4.6, 8, 13, 19, 26, 33, 39.5, 46, 54, 63, 77, 91, 106, 121, 136, 151, 165, 181, 191, 200.5, 207, 211.6, 214, 216.4, 222, 229, 235, 241, 247, 253, 258, 262.5, 266, 268, 269];

const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));

function lines(s: number, y: number): number {
  const w = lerpTable(AT_WATER, s);
  if (y >= DRAFT) {
    const p = s < 0.12 ? 1.6 : s < 0.3 ? 1.6 - (s - 0.12) * 5 : s > 0.7 ? 1.05 : 0.7;
    return w + (lerpTable(AT_DECK, s) - w) * Math.pow(clamp01((y - DRAFT) / (lerpTable(FULL, s) - DRAFT)), p);
  }
  const b = lerpTable(AT_BILGE, s);
  if (y >= 2.2) return b + (w - b) * Math.pow((y - 2.2) / (DRAFT - 2.2), 0.72);
  const k = lerpTable(AT_KEEL, s);
  return k + (b - k) * Math.pow(Math.max(0, y) / 2.2, 0.5);
}

/** The half-breadth of the plating as drawn: straight from section to section. */
function half(u: number, y: number): number {
  for (let k = 0; k + 1 < STATIONS.length; k++) {
    const a = STATIONS[k]!;
    const b = STATIONS[k + 1]!;
    if (u <= b) {
      const p = lines(a / L, y);
      return p + ((lines(b / L, y) - p) * (u - a)) / (b - a);
    }
  }
  return lines(1, y);
}

const at = (u: number, y: number, z: number): Vec3 => [u - L / 2, y, z];

/** A point on the ship's side at section u and height y, `o` proud of the plating. */
function skin(u: number, y: number, side: number, o: number): Vec3 {
  const a = lerpTable(STERN, y);
  return at(a + ((lerpTable(STEM, y) - a) * u) / L, y, side * (half(u, y) + o));
}

/** The same for a deck's edge or a bulkhead's, exactly u metres from the stern. */
function edge(u: number, y: number, side: number, inset: number): Vec3 {
  const a = lerpTable(STERN, y);
  return at(u, y, side * Math.max(0.02, half(((u - a) / (lerpTable(STEM, y) - a)) * L, y) - inset));
}

const line = (u: number): number => lerpTable(LINE, u);
/** The upper works' sheer: how far they rise towards both ends. */
const rise = (u: number): number => 0.35 * Math.pow((u - 130) / 84, 2);
const SILL = 24.35;
const HEAD = 25.65;
const SCREEN = 26.95;
const FASCIA = 28.75;
const BOAT = 28.9;
const ROOF = 31.6;
const boatDeck = (u: number): number => BOAT + rise(u);

// --- drawing helpers ------------------------------------------------------------------------

function face(m: MeshBuilder, mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void {
  m.facets(mat, [a, b, c, a, c, d], n);
}

/** A thin flat strip seen from both sides. */
function tape(m: MeshBuilder, mat: string, a: Vec3, b: Vec3, h: number, n: Vec3): void {
  const p = (v: Vec3, d: number): Vec3 => [v[0], v[1] + d, v[2]];
  face(m, mat, p(a, -h), p(b, -h), p(b, h), p(a, h), n);
  face(m, mat, p(a, -h), p(b, -h), p(b, h), p(a, h), [-n[0], -n[1], -n[2]]);
}

/** A thin bar, open-ended. */
const bar = (m: MeshBuilder, mat: string, a: Vec3, b: Vec3, r: number, n = 3): void => m.rod(mat, a, b, r, n, n > 4);

/** A box between two u, two z and two heights. */
const block = (m: MeshBuilder, mat: string, u0: number, u1: number, z0: number, z1: number, y0: number, y1: number): void => m.box(mat, (u0 + u1) / 2 - L / 2, (z0 + z1) / 2, u1 - u0, z1 - z0, y0, y1);

/** An upright drum, its top closed. */
function drum(m: MeshBuilder, mat: string, u: number, z: number, y0: number, y1: number, r0: number, r1: number, n: number): void {
  const c = (k: number, r: number, y: number): Vec3 => at(u + Math.cos((k / n) * Math.PI * 2) * r, y, z + Math.sin((k / n) * Math.PI * 2) * r);
  for (let k = 0; k < n; k++) {
    const mid = ((k + 0.5) / n) * Math.PI * 2;
    face(m, mat, c(k, r0, y0), c(k + 1, r0, y0), c(k + 1, r1, y1), c(k, r1, y1), [Math.cos(mid), 0.01, Math.sin(mid)]);
    if (k > 0 && k + 1 < n) m.facets(mat, [c(0, r1, y1), c(k, r1, y1), c(k + 1, r1, y1)], [0, 1, 0]);
  }
}

/** A strip of the ship's side between two heights that follow the ship, from section u0 to u1. */
function plating(m: MeshBuilder, mat: string, u0: number, u1: number, lo: (u: number) => number, hi: (u: number) => number, o = 0): void {
  const us: number[] = [u0];
  for (const u of STATIONS) if (u > u0 + 1e-6 && u < u1 - 1e-6) us.push(u);
  us.push(u1);
  for (const side of [1, -1]) {
    for (let k = 0; k + 1 < us.length; k++) {
      const a = us[k]!;
      const b = us[k + 1]!;
      const p = skin(a, lo(a), side, o);
      const q = skin(b, lo(b), side, o);
      const l = Math.hypot(q[0] - p[0], q[2] - p[2]);
      face(m, mat, p, q, skin(b, hi(b), side, o), skin(a, hi(a), side, o), [(-side * (q[2] - p[2])) / l, 0, (side * (q[0] - p[0])) / l]);
    }
  }
}

/** Rectangular panes on the ship's side: centres at `us`, w wide, between two heights. */
function panes(m: MeshBuilder, us: readonly number[], w: number, lo: (u: number) => number, hi: (u: number) => number, mat = "glass"): void {
  for (const side of [1, -1]) {
    const pts: Vec3[] = [];
    for (const u of us) {
      const a = skin(u - w / 2, lo(u), side, 0.05);
      const b = skin(u + w / 2, lo(u), side, 0.05);
      const c = skin(u + w / 2, hi(u), side, 0.05);
      const d = skin(u - w / 2, hi(u), side, 0.05);
      pts.push(a, b, c, a, c, d);
    }
    m.facets(mat, pts, [0, 0, side]);
  }
}

/** Round lights on the ship's side, six-sided. */
function ports(m: MeshBuilder, mat: string, us: readonly number[], y: (u: number) => number, r: number): void {
  for (const side of [1, -1]) {
    const pts: Vec3[] = [];
    for (const u of us) {
      const c = (k: number): Vec3 => skin(u + Math.cos((k * Math.PI) / 3) * r, y(u) + Math.sin((k * Math.PI) / 3) * r * 1.1, side, 0.06);
      for (let k = 1; k < 5; k++) pts.push(c(0), c(k), c(k + 1));
    }
    m.facets(mat, pts, [0, 0, side]);
  }
}

/** Positions from a to b about `pitch` apart; with `gap`, every gap-th is left out. */
function row(a: number, b: number, pitch: number, gap = 0): number[] {
  const n = Math.max(1, Math.round((b - a) / pitch));
  const out: number[] = [];
  for (let k = 0; k <= n; k++) if (gap === 0 || k % gap !== gap - 1) out.push(a + ((b - a) * k) / n);
  return out;
}

/** A deck across the ship between two sections, `inset` inside the side. */
function deckAcross(m: MeshBuilder, mat: string, u0: number, u1: number, y: (u: number) => number, inset: number, up = 1): void {
  const us: number[] = [u0];
  for (const u of STATIONS) if (u > u0 + 1e-6 && u < u1 - 1e-6) us.push(u);
  us.push(u1);
  for (let k = 0; k + 1 < us.length; k++) {
    const p = (u: number, side: number): Vec3 => edge(u, y(u), side, inset);
    face(m, mat, p(us[k]!, -1), p(us[k + 1]!, -1), p(us[k + 1]!, 1), p(us[k]!, 1), [0, up, 0]);
  }
}

/** An open railing through points on a deck: posts, a hand rail and two lower ones. */
function railing(m: MeshBuilder, pts: readonly Vec3[], h = 1.1, mat = "white"): void {
  for (let k = 0; k < pts.length; k++) {
    const p = pts[k]!;
    const q = pts[Math.min(k + 1, pts.length - 1)]!;
    const o = pts[Math.max(0, k - 1)]!;
    const l = Math.hypot(q[0] - o[0], q[2] - o[2]) || 1;
    const du = (q[0] - o[0]) / l;
    const dz = (q[2] - o[2]) / l;
    const n: Vec3 = [-dz, 0, du];
    const c = (s: number, y: number): Vec3 => [p[0] + s * du * 0.045, p[1] + y, p[2] + s * dz * 0.045];
    for (const s of [1, -1]) face(m, mat, c(-1, 0), c(1, 0), c(1, h), c(-1, h), [s * n[0], 0, s * n[2]]);
    if (k + 1 === pts.length) return;
    for (const y of [h * 0.36, h * 0.68, h]) tape(m, mat, [p[0], p[1] + y, p[2]], [q[0], q[1] + y, q[2]], y === h ? 0.05 : 0.028, n);
  }
}

// --- the hull ---------------------------------------------------------------------------------

/** A section's heights from the keel to the C deck: the waterline, the boot top and the gold line are edges of the plating. */
function heights(u: number): number[] {
  const g = line(u) - 0.85;
  const b = DRAFT + 0.35;
  return [0, 0.8, 2.2, 5, 8, DRAFT, b, b + (g - b) * 0.3, b + (g - b) * 0.58, b + (g - b) * 0.82, g, g + 0.26, line(u)];
}

function drawHull(m: MeshBuilder): void {
  const n = 13;
  const mat = (j: number): string => (j < 5 ? "bottom" : j === 5 ? "boot" : j === 10 ? "gold" : "hull");
  const rows: number[][] = [];
  for (const u of STATIONS) rows.push(heights(u));
  const p = (i: number, j: number, side: number): Vec3 => skin(STATIONS[i]!, rows[i]![j]!, side, 0);
  const last = STATIONS.length - 1;
  m.scope("hull", () => {
    for (let j = 0; j + 1 < n; j++) {
      for (let i = 0; i < last; i++) {
        m.quad(mat(j), p(i, j, 1), p(i + 1, j, 1), p(i + 1, j + 1, 1), p(i, j + 1, 1));
        m.quad(mat(j), p(i + 1, j, -1), p(i, j, -1), p(i, j + 1, -1), p(i + 1, j + 1, -1));
      }
      face(m, mat(j), p(last, j, -1), p(last, j, 1), p(last, j + 1, 1), p(last, j + 1, -1), [1, 0, 0]);
      face(m, mat(j), p(0, j, -1), p(0, j, 1), p(0, j + 1, 1), p(0, j + 1, -1), [-1, 0, 0]);
    }
    for (let i = 0; i < last; i++) face(m, "bottom", p(i, 0, -1), p(i + 1, 0, -1), p(i + 1, 0, 1), p(i, 0, 1), [0, -1, 0]);
  });
  m.scope("portholes", () => {
    // the C deck's stand in the white, the lower decks' in the black, the D deck's in two rows amidships
    ports(m, "glass", row(69, 212, 2.6), (u) => line(u) + 0.95, 0.27);
    ports(m, "portlight", row(12, 262, 3.1), (u) => line(u) - 1.95, 0.2);
    ports(m, "portlight", row(96, 178, 3.1, 5), (u) => line(u) - 2.75, 0.2);
    ports(m, "portlight", row(18, 256, 3.6), (u) => line(u) - 4.75, 0.2);
    ports(m, "portlight", row(24, 60, 4), (u) => line(u) - 7.3, 0.19);
    ports(m, "portlight", row(112, 252, 4), (u) => line(u) - 7.3, 0.19);
    ports(m, "glass", row(5, 31, 2.6), (u) => line(u) + 0.95, 0.24);
    ports(m, "glass", row(231.5, 262, 2.75), (u) => line(u) + 0.95, 0.24);
    panes(m, row(47.8, 54.6, 1.1).concat(row(59.5, 64, 1.1)), 0.62, (u) => line(u) + 0.6, (u) => line(u) + 1.5);
  });
  m.scope("rudder", () => {
    const up: Vec3[] = [];
    const low: Vec3[] = [];
    for (const q of [[5, DRAFT], [8.7, DRAFT], [8.7, 17.3], [7.7, 15.6], [6.5, 13]] as const) up.push(at(q[0], q[1], 0.2));
    for (const q of [[8.7, 0.9], [8.7, DRAFT], [5, DRAFT], [4.4, 8], [4.6, 5.4], [5.6, 2.8], [7.2, 1.3]] as const) low.push(at(q[0], q[1], 0.2));
    m.slab("hull", up, [0, 0, -0.4]);
    m.slab("bottom", low, [0, 0, -0.4]);
    // the sternpost and the shoe round the centre screw
    block(m, "bottom", 8.9, 9.8, -0.28, 0.28, 0, 9);
    block(m, "bottom", 9.7, 14.6, -0.24, 0.24, 0, 0.5);
  });
  m.scope("propellers", () => {
    const blades = (u: number, y: number, z: number, r: number, n0: number, turn: number, hub: number): void => {
      m.rod("screw", at(u - hub, y, z), at(u + hub * 1.5, y, z), hub, 10, true);
      for (let k = 0; k < n0; k++) {
        const a = (k / n0) * Math.PI * 2 + Math.PI / 2;
        const q = (f: number, w: number): Vec3 => at(u + w * r * 0.45 * turn, y + Math.sin(a) * r * f + Math.cos(a) * w * r, z + Math.cos(a) * r * f - Math.sin(a) * w * r);
        m.slab("screw", [q(0.18, -0.07), q(0.5, -0.19), q(0.78, -0.24), q(0.95, -0.14), q(1, 0), q(0.95, 0.14), q(0.78, 0.24), q(0.5, 0.19), q(0.18, 0.07)], [0.12, 0, 0]);
      }
    };
    blades(12.2, 4, 0, 2.58, 4, 1, 0.55);
    for (const s of [1, -1]) {
      blades(18.6, 3.95, s * 5.9, 3.55, 3, s, 0.85);
      // the shaft in its bossing, webbed out from the run
      m.rod("bottom", at(19.6, 3.95, s * 5.9), at(40, 4.5, s * 5.2), 0.85, 8, true);
      m.slab("bottom", [at(20, 4.2, s * 5.5), at(38, 4.75, s * 5), at(38, 4.75, s * 1), at(23, 5.2, s * 0.4)], [0, -0.7, 0]);
    }
  });
  m.scope("anchors", () => {
    for (const s of [1, -1]) {
      const q = (u: number, d: number, o: number): Vec3 => skin(u, line(u) - d, s, o);
      const n: Vec3 = [0.45, 0, s];
      m.facets("black", [q(261.7, 3.1, 0.05), q(263.7, 3.1, 0.05), q(262.7, 1.3, 0.05)], n);
      bar(m, "white", q(262.7, 1.6, 0.25), q(262.7, 3.5, 0.3), 0.17, 4);
      bar(m, "white", q(261.5, 3.4, 0.3), q(263.9, 3.4, 0.3), 0.24, 4);
      bar(m, "white", q(261.5, 3.4, 0.3), q(261.35, 2.1, 0.35), 0.17, 4);
      bar(m, "white", q(263.9, 3.4, 0.3), q(264.05, 2.1, 0.35), 0.17, 4);
    }
  });
}

/** The white over the black: the poop, the house's side and the forecastle, each curved down into the well beside it. */
function drawUpperSide(m: MeshBuilder): void {
  const poop = (u: number): number => lerpTable(POOP, u);
  const head = (u: number): number => lerpTable(FCSLE, u);
  const sill = (u: number): number => SILL + rise(u);
  m.scope("white side", () => {
    plating(m, "house", 0, 33, line, poop);
    plating(m, "house", 46, 214, line, sill);
    plating(m, "house", 229, L, line, head);
    for (const e of [[0, poop(0), -1], [L, head(L), 1]] as const) face(m, "house", skin(e[0], line(e[0]), -1, 0), skin(e[0], line(e[0]), 1, 0), skin(e[0], e[1], 1, 0), skin(e[0], e[1], -1, 0), [e[2], 0, 0]);
    // the curves at the wells, seen from the deck too
    for (const c of [[33, 1, poop(33)], [46, -1, sill(46)], [214, 1, sill(214)], [229, -1, head(229)]] as const) {
      for (const side of [1, -1]) {
        for (let k = 0; k < 5; k++) {
          const p = (j: number, base: boolean): Vec3 => {
            const a = (j / 5) * Math.PI * 0.5;
            const u = c[0] + c[1] * 2.4 * (1 - Math.cos(a));
            return skin(u, base ? line(u) : c[2] - (c[2] - line(u)) * Math.sin(a), side, 0);
          };
          const pts: Vec3[] = [p(k, true), p(k + 1, true), p(k + 1, false), p(k, true), p(k + 1, false), p(k, false)];
          m.facets("house", pts, [0, 0, side]);
          m.facets("house", pts, [0, 0, -side]);
        }
      }
    }
    // the inner face and the cap of the side that stands above the open deck at the house's ends
    for (const side of [1, -1]) {
      for (const r of [[211.6, 214], [46, 54]] as const) {
        const p = (k: number, y: number, o: number): Vec3 => skin(r[k]!, y, side, o);
        const [y0, y1] = [sill(r[0]), sill(r[1])];
        face(m, "house", p(0, line(r[0]) - 1.1, -0.12), p(1, line(r[1]) - 1.1, -0.12), p(1, y1, -0.12), p(0, y0, -0.12), [0, 0, -side]);
        face(m, "white", p(0, y0, -0.12), p(1, y1, -0.12), p(1, y1, 0), p(0, y0, 0), [0, 1, 0]);
      }
    }
  });
  m.scope("house side", () => {
    const top = (u: number): number => HEAD + rise(u);
    const screen = (u: number): number => SCREEN + rise(u);
    const fascia = (u: number): number => FASCIA + rise(u);
    // the B deck's windows, then the screen along the A deck
    plating(m, "house", 91, 200.5, sill, top);
    plating(m, "house", 54, 211.6, top, screen);
    panes(m, row(92.6, 128, 1.36), 0.68, (u) => sill(u) + 0.08, (u) => top(u) - 0.1);
    panes(m, row(131, 198.9, 1.62, 15), 0.78, (u) => sill(u) + 0.08, (u) => top(u) - 0.1);
    // the rounded inner ends of the B deck's open places
    for (const side of [1, -1]) {
      for (const e of [[91, -1], [200.5, 1]] as const) {
        const c = skin(e[0], sill(e[0]), side, 0);
        const b = skin(e[0] + e[1] * 1.1, sill(e[0]), side, 0);
        const d = skin(e[0] + e[1] * 0.3, sill(e[0]) + 0.45, side, 0);
        const t = skin(e[0], top(e[0]), side, 0);
        m.facets("house", [c, b, d, c, d, t], [0, 0, side]);
      }
    }
    // the boat deck's edge: deeper amidships, between the two groups of boats
    plating(m, "house", 62, 211.6, fascia, (u) => boatDeck(u) + 0.35);
    plating(m, "house", 107, 163, (u) => boatDeck(u) + 0.35, (u) => boatDeck(u) + 1.05);
    plating(m, "house", 204, 211.6, (u) => boatDeck(u) + 0.35, (u) => boatDeck(u) + 1.1);
    // posts: the promenade's, the B deck's
    for (const side of [1, -1]) {
      const post = (u: number, y0: number, y1: number, w: number): void => {
        const p = (d: number, y: number, o: number): Vec3 => skin(u + d, y, side, o);
        face(m, "white", p(-w, y0, -0.03), p(w, y0, -0.03), p(w, y1, -0.03), p(-w, y1, -0.03), [0, 0, side]);
        face(m, "white", p(-w, y0, -0.03), p(-w, y0, -0.2), p(-w, y1, -0.2), p(-w, y1, -0.03), [-1, 0, 0]);
        face(m, "white", p(w, y0, -0.03), p(w, y0, -0.2), p(w, y1, -0.2), p(w, y1, -0.03), [1, 0, 0]);
      };
      row(62.2, 211.3, 3.4).forEach((u, k) => post(u, screen(u), fascia(u), k % 6 === 0 ? 0.17 : 0.1));
      for (const u of row(54.2, 87.6, 3.7).concat([204, 207.4, 210.2])) post(u, sill(u), top(u), 0.1);
    }
  });
}

/** The walls, decks and ceilings behind the open promenades, in their shade. */
function drawInside(m: MeshBuilder): void {
  m.scope("promenades", () => {
    const wall = (mat: string, u0: number, u1: number, lo: number, hi: number, inset: number): void => plating(m, mat, u0, u1, (u) => lo + rise(u), (u) => hi + rise(u), -inset);
    wall("shade", 64, 209, 25.9, BOAT, 3);
    wall("shade", 63, 94, 23.3, HEAD + 0.35, 2.7);
    wall("shade", 198, 210.1, 23.3, HEAD + 0.35, 2.7);
    deckAcross(m, "deck", 54, 211.5, (u) => 25.9 + rise(u), 0.06);
    deckAcross(m, "shade", 54, 211.5, (u) => 25.75 + rise(u), 0.06, -1);
    deckAcross(m, "deck", 46, 94, (u) => 23.3 + rise(u), 0.13);
    deckAcross(m, "deck", 198, 209.6, (u) => 23.3 + rise(u), 0.13);
    deckAcross(m, "deck", 62, 211.5, boatDeck, 0.04);
    deckAcross(m, "shade", 62, 211.5, (u) => boatDeck(u) - 0.12, 0.04, -1);
    // the after ends: the A deck's and the boat deck's edges, the bulkheads under them
    const across = (mat: string, u: number, lo: number, hi: number, inset: number, d: number): void => {
      const p = (y: number, s: number): Vec3 => edge(u, y + rise(u), s, inset);
      face(m, mat, p(lo, -1), p(lo, 1), p(hi, 1), p(hi, -1), [d, 0, 0]);
    };
    across("house", 54, HEAD, SCREEN, 0, -1);
    across("house", 54.1, HEAD, SCREEN, 0, 1);
    across("house", 62, FASCIA, BOAT + 0.35, 0, -1);
    across("house", 64, 25.9, BOAT, 3, -1);
    across("house", 63, 23.3, 25.75, 2.7, -1);
    across("house", 46, 20.3, SILL, 0, -1);
    // the inner ends of the B deck's open places
    for (const e of [[94, -1], [198, 1]] as const) {
      for (const s of [1, -1]) face(m, "shade", edge(e[0], 23.3 + rise(e[0]), s, 0.05), edge(e[0], 23.3 + rise(e[0]), s, 2.75), edge(e[0], HEAD + 0.3 + rise(e[0]), s, 2.75), edge(e[0], HEAD + 0.3 + rise(e[0]), s, 0.05), [e[1], 0, 0]);
    }
    for (const z of [-7, -4.2, 4.2, 7]) face(m, "glass", at(63.95, 26.4 + rise(64), z - 0.5), at(63.95, 26.4 + rise(64), z + 0.5), at(63.95, 28.1 + rise(64), z + 0.5), at(63.95, 28.1 + rise(64), z - 0.5), [-1, 0, 0]);
    for (const z of [-8.4, -5, -1.6, 1.6, 5, 8.4]) face(m, "dark", at(45.93, 21, z - 0.55), at(45.93, 21, z + 0.55), at(45.93, 23, z + 0.55), at(45.93, 23, z - 0.55), [-1, 0, 0]);
  });
}

/** The bridge front's curve: metres from the stern at z off the centre line, `out` ahead of the bulkhead. */
const bow = (z: number, out: number): number => 211.5 + out - 1.5 * Math.pow(z / 12.95, 2);

function drawFront(m: MeshBuilder): void {
  const r = rise(212);
  const N = 12;
  const W = half(211.6, 26);
  // a curved band across the ship, z from -w to w
  const band = (mat: string, w: number, out: number, y0: number, y1: number, d: number, n: number): void => {
    for (let k = 0; k < n; k++) {
      const a = -w + (2 * w * k) / n;
      const b = -w + (2 * w * (k + 1)) / n;
      face(m, mat, at(bow(a, out), y0, a), at(bow(b, out), y0, b), at(bow(b, out), y1, b), at(bow(a, out), y1, a), [d, 0, 0]);
    }
  };
  const ledge = (mat: string, w: number, o0: number, o1: number, y: number, up: number): void => {
    for (let k = 0; k < N; k++) {
      const a = -w + (2 * w * k) / N;
      const b = -w + (2 * w * (k + 1)) / N;
      face(m, mat, at(bow(a, o0), y, a), at(bow(b, o0), y, b), at(bow(b, o1), y, b), at(bow(a, o1), y, a), [0, up, 0]);
    }
  };
  const pane = (mat: string, z: number, w: number, out: number, y0: number, y1: number): void => face(m, mat, at(bow(z - w, out) + 0.06, y0, z - w), at(bow(z + w, out) + 0.06, y0, z + w), at(bow(z + w, out) + 0.06, y1, z + w), at(bow(z - w, out) + 0.06, y1, z - w), [1, 0, 0]);
  m.scope("bridge front", () => {
    // the bulkhead over the well deck up to the boat deck
    band("house", W - 0.15, 0, 20.7, HEAD + r + 0.05, 1, N);
    band("dim", W - 0.15, 0, HEAD + r + 0.05, FASCIA + r + 0.05, 1, N);
    // the A deck's screen and the bridge's, standing 1.6 m ahead of it on their curved decks
    for (const b of [[HEAD, SCREEN], [FASCIA, BOAT + 1.35]] as const) {
      band("house", W, 1.6, b[0] + r, b[1] + r, 1, N);
      band("house", W, 1.48, b[0] + r + 0.2, b[1] + r, -1, N);
      ledge("white", W, 1.48, 1.6, b[1] + r, 1);
      ledge("shade", W, -0.02, 1.6, b[0] + r, -1);
    }
    ledge("deck", W, 0, 1.49, 25.9 + r, 1);
    ledge("deck", W, -3, 1.49, BOAT + r, 1);
    for (const z of [-12.4, -8.6, -4.4, 4.4, 8.6, 12.4]) bar(m, "white", at(bow(z, 1.5), SCREEN + r, z), at(bow(z, 1.5), FASCIA + r, z), 0.09, 4);
    // doors and windows
    for (const z of [-9.6, -7.2, -4.9, -2.4, 0, 2.4, 4.9, 7.2, 9.6]) pane(Math.abs(z) === 4.9 ? "dark" : "glass", z, 0.36, 0, 26.7 + r, 28.3 + r);
    for (const z of [-11, -8, -5.4, -2.8, 2.8, 5.4, 8, 11]) pane("glass", z, 0.34, 0, 24.1 + r, 25.2 + r);
    for (const z of [-9.4, -3.6, 3.6, 9.4]) pane("dark", z, 0.5, 0, 20.95, 22.9);
  });
  m.scope("bridge", () => {
    // the glazed screen of the navigating bridge on the curved front, its flat roof back to the wheelhouse
    const y0 = BOAT + 1.35 + r;
    const w = 5.4;
    band("house", w, 1.6, y0, y0 + 1.6, 1, 6);
    band("shade", w, 1.48, y0, y0 + 1.6, -1, 6);
    for (let k = 0; k < 10; k++) pane("glass", -w + 0.54 + k * 1.08, 0.42, 1.6, y0 + 0.22, y0 + 1.35);
    const roof: Vec3[] = [at(206.6, y0 + 1.6, -w - 0.3)];
    for (let k = 0; k <= 6; k++) roof.push(at(bow(-w - 0.3 + (k * (w + 0.3)) / 3, 1.95), y0 + 1.6, -w - 0.3 + (k * (w + 0.3)) / 3));
    roof.push(at(206.6, y0 + 1.6, w + 0.3));
    m.slab("white", roof, [0, 0.2, 0]);
    // the wing cabs, standing out over the ship's side
    for (const s of [1, -1]) {
      const [z0, z1] = s > 0 ? [11.7, 14.13] : [-14.13, -11.7];
      const u0 = 207.6;
      const u1 = 211.5;
      block(m, "house", u0, u1, z0, z1, FASCIA + r + 0.05, BOAT + 2.75 + r);
      block(m, "white", u0 - 0.2, u1 + 0.2, z0 - (s > 0 ? 0.2 : 0), z1 + (s > 0 ? 0 : 0.2), BOAT + 2.75 + r, BOAT + 2.9 + r);
      face(m, "house", at(u0, FASCIA + r + 0.05, z0), at(u1, FASCIA + r + 0.05, z0), at(u1, FASCIA + r + 0.05, z1), at(u0, FASCIA + r + 0.05, z1), [0, -1, 0]);
      for (const u of [208.7, 210.4]) face(m, "glass", at(u - 0.5, BOAT + 1.5 + r, s * 14.18), at(u + 0.5, BOAT + 1.5 + r, s * 14.18), at(u + 0.5, BOAT + 2.45 + r, s * 14.18), at(u - 0.5, BOAT + 2.45 + r, s * 14.18), [0, 0, s]);
      for (const z of [12.35, 13.5]) face(m, "glass", at(u1 + 0.05, BOAT + 1.5 + r, s * z - 0.4), at(u1 + 0.05, BOAT + 1.5 + r, s * z + 0.4), at(u1 + 0.05, BOAT + 2.45 + r, s * z + 0.4), at(u1 + 0.05, BOAT + 2.45 + r, s * z - 0.4), [1, 0, 0]);
    }
  });
}

// --- the decks at the ends ----------------------------------------------------------------------

function drawEnds(m: MeshBuilder): void {
  const poop = (u: number): number => lerpTable(POOP, u);
  const head = (u: number): number => lerpTable(FCSLE, u);
  m.scope("end decks", () => {
    deckAcross(m, "deck", 0, 33, poop, 0);
    deckAcross(m, "deck", 229, L, head, 0);
    for (const w of [[33, 46], [211, 229]] as const) {
      deckAcross(m, "deck", w[0], w[1], (u) => line(u) - 1.15, 0.1);
      // the well's bulwark: its inner face and its cap
      const a = Math.max(w[0], 33);
      const b = w[1];
      plating(m, "white", a, b, (u) => line(u) + 0.02, (u) => line(u) + 0.12, 0.03);
      for (const s of [1, -1]) {
        const us = [a, (a + b) / 2, b];
        if (b === 229) us.splice(1, 1, 214, 216.4, 222);
        for (let k = 0; k + 1 < us.length; k++) {
          const p = (u: number, d: number, o: number): Vec3 => edge(u, line(u) + d, s, -o);
          face(m, "house", p(us[k]!, -1.15, -0.16), p(us[k + 1]!, -1.15, -0.16), p(us[k + 1]!, 0.12, -0.16), p(us[k]!, 0.12, -0.16), [0, 0, -s]);
          face(m, "white", p(us[k]!, 0.12, -0.16), p(us[k + 1]!, 0.12, -0.16), p(us[k + 1]!, 0.12, 0.03), p(us[k]!, 0.12, 0.03), [0, 1, 0]);
        }
      }
    }
    // the poop's and the forecastle's bulkheads over the wells, their doors
    for (const e of [[33, 1, poop(33)], [229, -1, head(229)]] as const) {
      const lo = line(e[0]) - 1.2;
      face(m, "house", edge(e[0], lo, -1, 0.05), edge(e[0], lo, 1, 0.05), edge(e[0], e[2], 1, 0.05), edge(e[0], e[2], -1, 0.05), [e[1], 0, 0]);
      for (const z of [-7.6, -2.6, 2.6, 7.6]) face(m, "dark", at(e[0] + e[1] * 0.05, lo + 0.1, z - 1.1), at(e[0] + e[1] * 0.05, lo + 0.1, z + 1.1), at(e[0] + e[1] * 0.05, lo + 2.35, z + 1.1), at(e[0] + e[1] * 0.05, lo + 2.35, z - 1.1), [e[1], 0, 0]);
    }
  });
  m.scope("railings", () => {
    for (const s of [1, -1]) {
      const side = (u: number, y: number): Vec3 => skin(u, y, s, -0.18);
      const fc: Vec3[] = [];
      for (const u of row(229.2, 265.5, 3.1)) fc.push(side(u, head(u)));
      fc.push(at(268.5, head(268.5), 0));
      railing(m, fc);
      const pp: Vec3[] = [];
      for (const u of row(5, 32.8, 3.1).reverse()) pp.push(side(u, poop(u)));
      pp.push(side(2.3, poop(2)), side(0.8, poop(1)), at(0.25, poop(0), 0));
      railing(m, pp);
      const aft: Vec3[] = [];
      for (const u of [54.2, 58, 62]) aft.push(side(u, SCREEN + rise(u)));
      railing(m, aft, 0.5);
    }
    const across = (u: number, y: number, w: number, n: number): void => {
      const pts: Vec3[] = [];
      for (let k = 0; k <= n; k++) pts.push(at(u, y, -w + (2 * w * k) / n));
      railing(m, pts);
    };
    across(32.8, poop(33), half(33, 23) - 0.2, 8);
    across(229.2, head(229), half(229, 24) - 0.2, 6);
    across(62.3, boatDeck(62) + 0.3, 13.4, 8);
    across(46.3, SILL + rise(46), half(46, 24) - 0.3, 8);
  });
  m.scope("deck gear", () => {
    const hatch = (u: number, w: number, d: number, y: number): void => {
      block(m, "house", u - w, u + w, -d, d, y - 0.15, y + 0.75);
      block(m, "wood", u - w + 0.15, u + w - 0.15, -d + 0.15, d - 0.15, y + 0.75, y + 0.95);
    };
    hatch(221.5, 2.9, 3.2, line(221) - 1.15);
    hatch(39.5, 2.8, 2.6, line(39) - 1.15);
    hatch(241, 2.5, 2.4, head(241));
    hatch(21, 2.4, 2.4, poop(21));
    // windlasses, capstans and bollards on the forecastle, the chain over it; the after capstans
    for (const s of [1, -1]) {
      drum(m, "iron", 253.5, s * 1.9, head(253) - 0.1, head(253) + 1.3, 0.75, 0.55, 8);
      drum(m, "iron", 247.5, s * 3.6, head(247) - 0.1, head(247) + 1.1, 0.6, 0.45, 8);
      bar(m, "iron", at(253.9, head(254) + 0.25, s * 1.9), at(262.4, head(262) + 0.12, s * 1.8), 0.14, 4);
      for (const u of [258.5, 244.5, 235]) for (const d of [-0.55, 0.55]) drum(m, "iron", u + d, s * (half(u, 25.5) - 1.1), head(u) - 0.1, head(u) + 0.75, 0.24, 0.24, 6);
      for (const u of [4.5, 16]) for (const d of [-0.55, 0.55]) drum(m, "iron", u + d, s * (half(u, 24) - 1.1), poop(u) - 0.1, poop(u) + 0.75, 0.24, 0.24, 6);
      drum(m, "iron", 8, s * 2.6, poop(8) - 0.1, poop(8) + 1.1, 0.6, 0.45, 8);
      // the well's winches
      block(m, "iron", 224.8, 226.6, s * 6 - 0.9, s * 6 + 0.9, line(225) - 1.2, line(225) + 0.1);
      block(m, "iron", 34.4, 36, s * 5 - 0.9, s * 5 + 0.9, line(35) - 1.2, line(35) + 0.1);
    }
    // the breakwater, the spare anchor and its crane on the forecastle
    for (const s of [1, -1]) face(m, "white", at(246, head(246), 0), at(243.6, head(243.6), s * 6.4), at(243.6, head(243.6) + 0.85, s * 6.4), at(246, head(246) + 0.95, 0), [1, 0, s * 0.4]);
    for (const s of [1, -1]) face(m, "white", at(245.9, head(246), 0), at(243.5, head(243.6), s * 6.4), at(243.5, head(243.6) + 0.85, s * 6.4), at(245.9, head(246) + 0.95, 0), [-1, 0, -s * 0.4]);
    bar(m, "iron", at(255.6, head(256) + 0.4, 0), at(260, head(260) + 0.4, 0), 0.24, 4);
    bar(m, "iron", at(259.6, head(260) + 0.35, -1.3), at(259.6, head(260) + 0.35, 1.3), 0.26, 4);
    crane(m, 262, 0, head(262), 0.42, 4.6, 6.4, Math.PI, 0.5);
    // the poop's docking bridge right across the ship, its cab and the flagstaff
    const w = half(12.4, 24) - 0.2;
    const y = poop(12);
    block(m, "white", 11.5, 13.3, -w, w, y + 2.4, y + 2.6);
    block(m, "house", 11.8, 13, -1.4, 1.4, y + 2.6, y + 4.3);
    for (const z of [-w + 0.3, -4.6, 4.6, w - 0.3]) block(m, "white", 12.2, 12.6, z - 0.14, z + 0.14, y, y + 2.4);
    for (const u of [11.55, 13.25]) for (const s of [1, -1]) railing(m, [at(u, y + 2.6, s * 1.5), at(u, y + 2.6, s * (w + 1.5) / 2), at(u, y + 2.6, s * w)], 1);
    block(m, "house", 25, 28, -3.4, 3.4, poop(26) - 0.1, poop(26) + 1.5);
    block(m, "wood", 24.9, 28.1, -3.5, 3.5, poop(26) + 1.5, poop(26) + 1.65);
  });
  m.scope("cargo cranes", () => {
    const b = SILL + rise(50) - 1;
    for (const s of [1, -1]) {
      crane(m, 217.8, s * 5.6, line(218) - 1.15, 0.8, 4.4, 8.6, s * 0.32, 0.72);
      crane(m, 28.5, s * 7.2, poop(28), 1.5, 3.4, 9, s * 0.25, 0.5);
      crane(m, 48.6, s * 7.4, b, 1.2, 3.6, 8.6, Math.PI - s * 0.3, 0.42);
      crane(m, 58, s * 7.4, 25.9 + rise(58), 1.2, 3.4, 8, Math.PI - s * 0.2, 0.5);
    }
  });
}

/** An electric deck crane: a white drum, its post, a latticed jib at heading `dir` (0 forward) raised by `lift` radians, the stay and the fall. */
function crane(m: MeshBuilder, u: number, z: number, y: number, r: number, h: number, jib: number, dir: number, lift: number): void {
  drum(m, "house", u, z, y - 0.1, y + h * 0.42, r, r, 10);
  drum(m, "white", u, z, y + h * 0.42, y + h, r * 0.55, r * 0.42, 6);
  const c = Math.cos(dir);
  const s = Math.sin(dir);
  const p = (d: number, up: number, off: number): Vec3 => at(u + c * d - s * off, y + up, z + s * d + c * off);
  const reach = jib * Math.cos(lift);
  const top = h * 0.5 + jib * Math.sin(lift);
  for (const o of [1, -1]) {
    bar(m, "white", p(r * 0.5, h * 0.5, o * 0.34), p(reach, top, o * 0.1), 0.11, 4);
    bar(m, "rope", p(0, h - 0.05, o * 0.2), p(reach, top, o * 0.08), 0.04);
  }
  for (let k = 1; k < 5; k++) {
    const t = k / 5;
    bar(m, "white", p(r * 0.5 + (reach - r * 0.5) * t, h * 0.5 + (top - h * 0.5) * t, 0.3 - 0.2 * t), p(r * 0.5 + (reach - r * 0.5) * t, h * 0.5 + (top - h * 0.5) * t, -0.3 + 0.2 * t), 0.07);
  }
  bar(m, "rope", p(reach, top, 0), p(reach, top - 1.3, 0), 0.05);
  m.box("iron", p(reach, 0, 0)[0], p(reach, 0, 0)[2], 0.3, 0.3, y + top - 1.7, y + top - 1.25);
}

// --- the boat deck ------------------------------------------------------------------------------

/** A cowl ventilator: its trunk and the bell turned forward (`d` 1) or aft. */
function cowl(m: MeshBuilder, u: number, z: number, y: number, h: number, r: number, d = 1): void {
  m.rod("white", at(u, y - 0.1, z), at(u, y + h, z), r, 8, false);
  const n = 8;
  const ring = (k: number, c: P2, rr: number, tilt: number): Vec3 => {
    const a = (k / n) * Math.PI * 2;
    return at(u + d * (c[0] + Math.cos(a) * rr * Math.cos(tilt)), y + h + c[1] - Math.cos(a) * rr * Math.sin(tilt), z + Math.sin(a) * rr);
  };
  const c0: P2 = [0, 0];
  const c1: P2 = [0.18 * r, 0.75 * r];
  const c2: P2 = [1.05 * r, 1.15 * r];
  for (let k = 0; k < n; k++) {
    const mid = ((k + 0.5) / n) * Math.PI * 2;
    face(m, "white", ring(k, c0, r, 0), ring(k + 1, c0, r, 0), ring(k + 1, c1, r * 1.3, 0.75), ring(k, c1, r * 1.3, 0.75), [d * Math.cos(mid), -0.2 * Math.cos(mid), Math.sin(mid)]);
    face(m, "white", ring(k, c1, r * 1.3, 0.75), ring(k + 1, c1, r * 1.3, 0.75), ring(k + 1, c2, r * 1.4, 1.45), ring(k, c2, r * 1.4, 1.45), [-d * 0.1, -Math.cos(mid), Math.sin(mid)]);
    if (k > 0 && k + 1 < n) m.facets("mouth", [ring(0, c2, r * 1.32, 1.45), ring(k, c2, r * 1.32, 1.45), ring(k + 1, c2, r * 1.32, 1.45)], [d, 0, 0]);
  }
}

/** A 9.1 m lifeboat under its canvas between its Welin davits. */
function lifeboat(m: MeshBuilder, u: number, s: number): void {
  const y = boatDeck(u) + 0.95;
  const z = s * 12.75;
  const st: readonly (readonly [number, number, number])[] = [[-4.55, 0.06, 0.55], [-3.8, 0.78, 0.18], [-2, 1.26, 0], [2, 1.26, 0], [3.8, 0.78, 0.18], [4.55, 0.06, 0.55]];
  const p = (i: number, j: number): Vec3 => {
    const q = st[i]!;
    const a = (j / 6) * Math.PI;
    return at(u + q[0], y + q[2] + (1.3 + Math.abs(q[0]) * 0.06 - q[2]) * (1 - Math.sin(a)), z - Math.cos(a) * q[1]);
  };
  for (let i = 0; i + 1 < st.length; i++) {
    for (let j = 0; j < 6; j++) {
      const mid = ((j + 0.5) / 6) * Math.PI;
      face(m, "white", p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), [0, -Math.sin(mid), -Math.cos(mid)]);
    }
    const ridge = (k: number): Vec3 => at(u + st[k]![0], y + 1.3 + Math.abs(st[k]![0]) * 0.06 + (k === 0 || k === 5 ? 0.02 : 0.42), z);
    face(m, "cover", p(i, 0), p(i + 1, 0), ridge(i + 1), ridge(i), [0, 1, -0.4]);
    face(m, "cover", p(i, 6), p(i + 1, 6), ridge(i + 1), ridge(i), [0, 1, 0.4]);
  }
  for (const e of [-1, 1]) {
    const ud = u + e * 4.75;
    const b = boatDeck(u);
    // the quadrant on its frame, the arm turned in over the boat
    block(m, "white", ud - 0.22, ud + 0.22, s * 12.5 - 0.75, s * 12.5 + 0.75, b - 0.05, b + 0.75);
    bar(m, "white", at(ud, b + 0.6, s * 12.9), at(ud, b + 2.7, s * 13.25), 0.2, 4);
    bar(m, "white", at(ud, b + 2.7, s * 13.25), at(ud, b + 3.75, s * 12.85), 0.16, 4);
    bar(m, "rope", at(ud, b + 3.7, s * 12.85), at(u + e * 3.9, b + 2.5, s * 12.75), 0.045);
    block(m, "wood", u + e * 2.3 - 0.15, u + e * 2.3 + 0.15, s * 12.75 - 0.7, s * 12.75 + 0.7, b, b + 1.05);
  }
}

function drawBoatDeck(m: MeshBuilder): void {
  m.scope("deckhouses", () => {
    const house = (u0: number, u1: number, hw: number, y0: number, y1: number, pitch: number, win: number): void => {
      const r = rise((u0 + u1) / 2);
      block(m, "house", u0, u1, -hw, hw, y0 + r - 0.15, y1 + r);
      block(m, "roof", u0 - 0.15, u1 + 0.15, -hw - 0.15, hw + 0.15, y1 + r, y1 + r + 0.14);
      if (pitch === 0) return;
      const lo = y0 + r + (y1 - y0 < 2 ? 0.35 : 0.95);
      const hi = y1 + r - (y1 - y0 < 2 ? 0.25 : 0.45);
      for (const s of [1, -1]) {
        const pts: Vec3[] = [];
        for (const u of row(u0 + 1.1, u1 - 1.1, pitch)) {
          const q = (d: number, y: number): Vec3 => at(u + d, y, s * (hw + 0.04));
          pts.push(q(-win, lo), q(win, lo), q(win, hi), q(-win, lo), q(win, hi), q(-win, hi));
        }
        m.facets("glass", pts, [0, 0, s]);
        for (const z of [-0.6, -0.2, 0.2, 0.6]) {
          const uu = s > 0 ? u1 + 0.04 : u0 - 0.04;
          face(m, "glass", at(uu, lo, z * hw - win), at(uu, lo, z * hw + win), at(uu, hi, z * hw + win), at(uu, hi, z * hw - win), [s, 0, 0]);
        }
      }
    };
    house(181, 207, 7, BOAT, ROOF, 2.3, 0.4);
    house(165, 178, 7, BOAT, ROOF, 2.6, 0.55);
    house(146, 163, 6.4, BOAT, ROOF, 3, 0.4);
    house(113, 138, 7, BOAT, ROOF, 2.6, 0.55);
    house(79.5, 100, 6.4, BOAT, ROOF, 3, 0.4);
    house(65, 76.5, 5.6, BOAT, ROOF, 2.6, 0.4);
    // over them: the funnels' casings, the lounge's raised roof, the tank room, the skylights
    for (const f of FUNNELS) house(f - 5.6, f + 5, 4.1, ROOF + 0.14, ROOF + 0.95, 0, 0);
    house(127.5, 136, 4.6, ROOF + 0.14, ROOF + 1.7, 1.5, 0.45);
    house(104.4, 110.4, 3.6, BOAT, ROOF + 1.7, 1.4, 0.4);
    house(198.8, 203.6, 3.4, ROOF + 0.14, ROOF + 1.5, 1.2, 0.4);
    for (const c of [[171.5, 2.6], [92.6, 2]] as const) {
      drum(m, "white", c[0], 0, ROOF + 0.1 + rise(c[0]), ROOF + 0.6 + rise(c[0]), c[1], c[1], 12);
      drum(m, "glass", c[0], 0, ROOF + 0.6 + rise(c[0]), ROOF + 1.35 + rise(c[0]), c[1] * 0.9, c[1] * 0.35, 12);
    }
  });
  m.scope("compass platform", () => {
    const y = boatDeck(141.5);
    for (const a of [-1, 1]) for (const b of [-1, 1]) bar(m, "white", at(141.5 + a * 1.9, y, b * 1.9), at(141.5 + a * 1.1, y + 4, b * 1.2), 0.1, 4);
    block(m, "wood", 140, 143, -1.6, 1.6, y + 4, y + 4.15);
    railing(m, [at(140.1, y + 4.15, -1.5), at(142.9, y + 4.15, -1.5), at(142.9, y + 4.15, 1.5), at(140.1, y + 4.15, 1.5), at(140.1, y + 4.15, -1.5)], 1);
    drum(m, "wood", 141.5, 0, y + 4.15, y + 5.2, 0.3, 0.2, 6);
  });
  m.scope("ventilators", () => {
    for (const s of [1, -1]) {
      for (const v of [[179.6, 4.6, 2.9], [163.9, 5, 2.8], [145, 5, 2.6], [139.4, 5.4, 2.4], [111.6, 5.2, 2.6], [102.4, 4.6, 2.8], [78, 4.4, 2.8]] as const) cowl(m, v[0], s * v[1], boatDeck(v[0]), v[2], 0.52);
      for (const v of [[185.6, 5], [198, 5.2], [161.8, 4.9], [150, 5], [116.6, 5.4], [126.2, 5.6], [90.6, 5]] as const) cowl(m, v[0], s * v[1], ROOF + 0.14 + rise(v[0]), 1.3, 0.42);
      cowl(m, 225, s * 8, line(225) - 1.15, 3, 0.45);
      cowl(m, 237.5, s * 3.4, lerpTable(FCSLE, 237), 1.6, 0.42);
      cowl(m, 24, s * 4.6, lerpTable(POOP, 24), 1.9, 0.45, -1);
      cowl(m, 17.4, s * 3.8, lerpTable(POOP, 17), 1.7, 0.42, -1);
    }
  });
  m.scope("lifeboats", () => {
    for (const u of BOATS) for (const s of [1, -1]) lifeboat(m, u, s);
  });
}

// --- funnels and masts ----------------------------------------------------------------------------

function drawFunnels(m: MeshBuilder): void {
  const y0 = ROOF + 0.9;
  const n = 20;
  const A = 3.85;
  const B = 3.2;
  for (let i = 0; i < FUNNELS.length; i++) {
    const uf = FUNNELS[i]!;
    const cu = (y: number): number => uf - (y - y0) * RAKE;
    // the crown is square to the rake: higher forward
    const p = (k: number, y: number, f: number): Vec3 => {
      const a = (k / n) * Math.PI * 2;
      const c = Math.cos(a) * A * f;
      return at(cu(y) + c, y + (y > y0 + 3 ? c * RAKE : 0), Math.sin(a) * B * f);
    };
    const top = FUNNEL_TOP - A * RAKE;
    m.scope(`funnel ${FUNNELS.length - i}`, () => {
      for (let k = 0; k < n; k++) {
        const mid = ((k + 0.5) / n) * Math.PI * 2;
        const out: Vec3 = [Math.cos(mid), 0, Math.sin(mid)];
        const inn: Vec3 = [-out[0], 0, -out[2]];
        face(m, "funnel", p(k, y0 - 0.2, 1), p(k + 1, y0 - 0.2, 1), p(k + 1, top - 7, 1), p(k, top - 7, 1), out);
        face(m, "black", p(k, top - 7, 1), p(k + 1, top - 7, 1), p(k + 1, top, 1), p(k, top, 1), out);
        face(m, "black", p(k, top, 1), p(k + 1, top, 1), p(k + 1, top, 0.95), p(k, top, 0.95), [0, 1, 0]);
        face(m, "black", p(k, top - 2.5, 0.95), p(k + 1, top - 2.5, 0.95), p(k + 1, top, 0.95), p(k, top, 0.95), inn);
        if (k > 0 && k + 1 < n) m.facets("dark", [p(0, top - 2.5, 0.95), p(k, top - 2.5, 0.95), p(k + 1, top - 2.5, 0.95)], [0, 1, 0]);
        // the collars at the foot and under the black
        face(m, "funnel", p(k, y0 - 0.2, 1.05), p(k + 1, y0 - 0.2, 1.05), p(k + 1, y0 + 0.5, 1.02), p(k, y0 + 0.5, 1.02), out);
      }
      // steam pipes up the forward and after faces, the whistles on the forward one
      for (const d of [1, -1]) {
        const x = (y: number): number => cu(y) + d * (A + 0.32);
        bar(m, "funnel", at(x(y0), y0 - 0.2, 0), at(x(top - 5), top - 5 + d * 0.6, 0), 0.24, 6);
        bar(m, "black", at(x(top - 5), top - 5 + d * 0.6, 0), at(x(top - 3.4), top - 3.4 + d * 0.6, 0), 0.24, 6);
        for (const y of [y0 + 5, y0 + 10]) block(m, "funnel", Math.min(x(y), x(y) - d * 0.5), Math.max(x(y), x(y) - d * 0.5), -0.14, 0.14, y, y + 0.25);
      }
      block(m, "wood", cu(top - 8.6) + A + 0.2, cu(top - 8.6) + A + 1, -0.8, 0.8, top - 8.7, top - 8.55);
      for (const z of [-0.5, 0, 0.5]) drum(m, "gold", cu(top - 8.6) + A + 0.72, z, top - 8.55, top - 7.5, 0.17, 0.2, 6);
      // the guys down to the boat deck's edge
      for (const s of [1, -1]) {
        for (const g of [[0.9, 9.5, 0.35], [0.45, 4.6, 0.85], [-0.45, -5.4, 0.85], [-0.9, -10.5, 0.35]] as const) {
          const y = top - 7.2;
          const e = uf + g[1];
          bar(m, "rope", at(cu(y) + g[0] * A, y, s * B * g[2]), at(e, boatDeck(e) + 0.1, s * 10.9), 0.05);
        }
      }
    });
    // the after funnel only ventilated the galleys and the engine room
    if (i > 0) m.emit("smoke", at(cu(FUNNEL_TOP), FUNNEL_TOP, 0), 1.6);
  }
}

/** A raked pole mast: its place, its foot's and truck's heights, its rake (metres aft per metre). */
interface Pole { u: number; foot: number; top: number; rake: number; r: number }
const FOREMAST: Pole = { u: FORE, foot: 20.5, top: TOP, rake: 0.15, r: 0.62 };
const MAINMAST: Pole = { u: MAIN, foot: 20.3, top: 69, rake: 0.125, r: 0.55 };
/** A point on a mast's axis at height y. */
const pole = (p: Pole, y: number): Vec3 => at(p.u - (y - 25) * p.rake, y, 0);

function drawMasts(m: MeshBuilder): void {
  for (const p of [FOREMAST, MAINMAST]) {
    m.scope(p === FOREMAST ? "foremast" : "mainmast", () => {
      const n = 8;
      const ys = [p.foot, 40, 55, p.top];
      const rs = [p.r, p.r * 0.86, p.r * 0.5, p.r * 0.2];
      for (let j = 0; j + 1 < ys.length; j++) {
        for (let k = 0; k < n; k++) {
          const c = (i: number, q: number): Vec3 => {
            const o = pole(p, ys[q]!);
            const a = (i / n) * Math.PI * 2;
            return [o[0] + Math.cos(a) * rs[q]!, o[1], o[2] + Math.sin(a) * rs[q]!];
          };
          const mid = ((k + 0.5) / n) * Math.PI * 2;
          face(m, "mast", c(k, j), c(k + 1, j), c(k + 1, j + 1), c(k, j + 1), [Math.cos(mid), 0.05, Math.sin(mid)]);
        }
      }
      // the spreader of the wireless aerials
      const y = p.top - 1.2;
      const q = pole(p, y);
      bar(m, "mast", [q[0], y, -2.2], [q[0], y, 2.2], 0.1, 4);
    });
  }
  m.scope("crow's nest", () => {
    const q = pole(FOREMAST, 37);
    drum(m, "white", q[0] + L / 2 + 0.75, 0, 36, 37.6, 0.8, 1.15, 10);
    const y = 52;
    const o = pole(FOREMAST, y);
    bar(m, "mast", [o[0], y, -3], [o[0], y, 3], 0.09, 4);
  });
  m.scope("rigging", () => {
    for (const s of [1, -1]) {
      // the shrouds, the after pair of each side rattled down as a ladder
      for (const p of [FOREMAST, MAINMAST]) {
        const h = p === FOREMAST ? 46 : 45;
        const feet: Vec3[] = [];
        for (let k = 0; k < 4; k++) {
          const u = p === FOREMAST ? 228 - k * 1.7 : 43.2 - k * 1.7;
          const v = skin(u, line(u) + 0.1, s, -0.08);
          feet.push(v);
          bar(m, "rope", v, pole(p, h), 0.055);
        }
        const a = feet[1]!;
        const b = feet[2]!;
        const t = pole(p, h);
        for (let k = 1; k < 14; k++) {
          const f = k / 16;
          tape(m, "rope", [a[0] + (t[0] - a[0]) * f, a[1] + (t[1] - a[1]) * f, a[2] + (t[2] - a[2]) * f], [b[0] + (t[0] - b[0]) * f, b[1] + (t[1] - b[1]) * f, b[2] + (t[2] - b[2]) * f], 0.03, [0, 0, s]);
        }
      }
      bar(m, "rope", [pole(MAINMAST, MAINMAST.top - 1.2)[0], MAINMAST.top - 1.2, s * 2], [pole(FOREMAST, TOP - 1.2)[0], TOP - 1.2, s * 2], 0.045);
      bar(m, "rope", [pole(MAINMAST, MAINMAST.top - 1.2)[0], MAINMAST.top - 1.2, s * 0.7], [pole(FOREMAST, TOP - 1.2)[0], TOP - 1.2, s * 0.7], 0.045);
      bar(m, "rope", pole(FOREMAST, 58), skin(210, boatDeck(210) + 1, s, -0.6), 0.05);
      bar(m, "rope", pole(MAINMAST, 56), at(72, boatDeck(72), s * 10.6), 0.05);
    }
    bar(m, "rope", at(181, 68.8, 0.7), at(183, ROOF + 0.4, 0.8), 0.045);
    bar(m, "rope", pole(FOREMAST, TOP - 0.8), at(268.4, 27.3, 0), 0.06);
    bar(m, "rope", pole(FOREMAST, 50), at(264, 26.9, 0), 0.06);
    bar(m, "rope", pole(MAINMAST, MAINMAST.top - 0.8), at(1.2, 24.6, 0), 0.06);
    bar(m, "rope", pole(MAINMAST, 50), at(5, 24.6, 0), 0.06);
    // the foremast's cargo boom, topped up along the mast
    bar(m, "mast", at(228.6, 26.2, 0), at(222.2, 43, 0), 0.2, 6);
    bar(m, "rope", at(222.2, 43, 0), pole(FOREMAST, 48), 0.05);
    // the ensign and jack staffs
    bar(m, "white", at(0.7, 24.3, 0), at(0.1, 28.9, 0), 0.07, 4);
    bar(m, "white", at(268.2, 27, 0), at(268.4, 30.2, 0), 0.06, 4);
  });
}

// --- the builds ------------------------------------------------------------------------------------------

export function rmsOlympic(): MeshBuilder {
  const palette = shipPalette(LIVERY);
  palette.portlight = { color: "#59646c", metallic: 0.2, roughness: 0.2, glass: true };
  const m = new Builder(palette);
  drawHull(m);
  drawUpperSide(m);
  drawInside(m);
  drawFront(m);
  drawEnds(m);
  drawBoatDeck(m);
  drawFunnels(m);
  drawMasts(m);
  m.rig = { water: measureWaterRig(m.positions(), DRAFT, "x", [
    { kind: "screw", at: [-115.9, DRAFT, -5.9], width: 7.1 }, { kind: "screw", at: [-122.3, DRAFT, 0], width: 5.16 }, { kind: "screw", at: [-115.9, DRAFT, 5.9], width: 7.1 },
  ]) };
  return m;
}

/** The liner from afar: the black hull with its white ends, the white house with the promenade's dark band, four funnels and two masts. */
export function rmsOlympicLod(): MeshBuilder {
  const m = new Builder({ ...LOD_PALETTE, ...shipPalette(LIVERY) });
  const ring = (y: number, aft: number, fore: number, b: number, deck: readonly [number, number, number]): Vec3[] => [at(aft, y + deck[0], 0), at(40, y + deck[1], b * 0.97), at(206, y + deck[1], b), at(fore, y + deck[2], 0), at(206, y + deck[1], -b), at(40, y + deck[1], -b * 0.97)];
  const rings = [ring(0, 14, 249, 11, [0, 0, 0]), ring(DRAFT, 9, 268, 13.6, [0, 0, 0]), ring(21.6, 0, L, 14.05, [2.7, 0, 5.4])];
  m.scope("hull", () => {
    for (let j = 0; j < 2; j++) {
      for (let k = 0; k < 6; k++) {
        const i = (k + 1) % 6;
        const a = rings[j]![k]!;
        const b = rings[j]![i]!;
        lodPolygon(m, j ? "hull" : "bottom", [a, b, rings[j + 1]![i]!, rings[j + 1]![k]!], [(a[0] + b[0]) / 2 > 60 ? 1 : (a[0] + b[0]) / 2 < -60 ? -1 : 0, 0, a[2] + b[2]]);
      }
    }
    const r = rings[2]!;
    lodPolygon(m, "deck", [r[0]!, r[1]!, r[5]!], [0, 1, 0]);
    lodPolygon(m, "deck", [r[1]!, r[2]!, r[4]!, r[5]!], [0, 1, 0]);
    lodPolygon(m, "deck", [r[2]!, r[3]!, r[4]!], [0, 1, 0]);
  });
  m.scope("white bow", () => {
    for (const s of [1, -1]) lodPolygon(m, "house", [at(229, 22.6, s * 9.2), at(268.6, 24.9, s * 0.35), at(268.8, 26.9, s * 0.35), at(229, 24.3, s * 9.2)], [0.2, 0, s]);
  });
  m.scope("house", () => {
    for (const s of [1, -1]) {
      lodPolygon(m, "house", [at(48, 21.6, s * 13.75), at(212, 21.6, s * 13.75), at(212, 29.8, s * 13.75), at(48, 29.8, s * 13.75)], [0, 0, s]);
      lodPolygon(m, "shade", [at(62, 26.9, s * 13.87), at(211, 26.9, s * 13.87), at(211, 28.8, s * 13.87), at(62, 28.8, s * 13.87)], [0, 0, s]);
    }
    for (const e of [[48, -1], [212, 1]] as const) lodPolygon(m, "house", [at(e[0], 21.6, -13.75), at(e[0], 21.6, 13.75), at(e[0], 29.8, 13.75), at(e[0], 29.8, -13.75)], [e[1], 0, 0]);
    lodPolygon(m, "roof", [at(48, 29.8, -13.75), at(212, 29.8, -13.75), at(212, 29.8, 13.75), at(48, 29.8, 13.75)], [0, 1, 0]);
  });
  m.scope("funnels", () => {
    for (const u of FUNNELS) {
      const y = FUNNEL_TOP - 7.2;
      lodBar(m, "funnel", at(u + 0.45, 29.8, 0), at(u - (y - 32.5) * RAKE, y, 0), 3.9, 3);
      lodBar(m, "black", at(u - (y - 32.5) * RAKE, y, 0), at(u - 20.7 * RAKE, FUNNEL_TOP, 0), 3.9, 3);
    }
  });
  m.scope("masts", () => {
    for (const p of [FOREMAST, MAINMAST]) {
      const a = pole(p, 22);
      const t = pole(p, p.top);
      for (const s of [1, -1]) lodPolygon(m, "mast", [[a[0] - 0.5, a[1], 0], [a[0] + 0.5, a[1], 0], t], [0, 0, s]);
    }
  });
  return m;
}
