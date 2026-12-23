// The paddle steamer Stadt Luzern (1928), Lake Lucerne: the model behind the catalog's
// "Swiss Lake Paddle Steamer" (docs/models/world-ships-passenger.md). The hull kit draws
// the narrow hull, the turning wheels and the masts (`stadtLuzernSpec`); this module draws
// what makes the ship herself: the wide main deck on its guards round the whole hull, the
// closed paddle boxes with the half-round window, the raked funnel with its slanted top,
// the red-mouthed cowls, the benches, the awning, the gilded bow and the flag.
//
// Measured with a camera fitted to five photographs at once (assets/ship-swiss-paddle; 45
// points, the ends of the hull at 0 and 63.5 m, 15.2 m over the boxes, port and starboard
// alike; about 1 px, 5-10 cm left over). Metres from the stern (u), heights from the keel,
// the lake at 1.6. Read side-on without that fit the photographs mislead: they are all taken
// from ahead or astern, which moves the box 11 m aft. The shaft is at 37.0, AHEAD of
// amidships, the funnel at 31.4, behind it.
//   strake 3.0 amidships, 3.5 aft, 4.0 at the stem; bulwark top 3.9 / 4.45 / 5.7
//   paddle box 29.9-44.7, roof 5.7; upper deck 3.8-58.0; upper house 19.4-45.3, roof 8.25
//   wheelhouse 36.1-39.4, roof 10.7; funnel oval 2.25 x 1.3, drum 2.8 x 1.7, top 14.9, raked 8 deg
//   mainmast 18.7 to 16.0 at 22.5; foremast 46.6 to 43.3 at 23.4; stern staff to 9.9

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { lodPolygon } from "./lodKit.ts";
import { hullGeometry, lerpTable, shipLod, worldShip, type HullForm, type HullGeometry, type Item, type ShipSpec } from "./hullKit.ts";

type P2 = readonly [number, number];

const L = 63.5;
const FORM: HullForm = { fine: true, length: L, beam: 7.8, depth: 3, draft: 1.6, bow: "plumb", stern: "cruiser", section: "round", entry: 0.34, run: 0.24, transom: 0.09, sheer: [0.5, 1.03], boot: 0.25, stripe: 0.1, screws: 0, counter: [6.5, 1.5, 3.12] };
const LIVERY: Record<string, string> = {
  hull: "#f2f0ea", stripe: "#1d2024", house: "#f2f0ea", white: "#f4f3ee", bottom: "#5c2a22", boot: "#7a2e24", deck: "#93836f", roof: "#d8d6cf", black: "#1d2024",
  red: "#a3202b", bench: "#d1503a", edge: "#8e2f2c", timber: "#5a3a2c", gold: "#c9982c", canvas: "#dbd3be", shade: "#8d8676", spar: "#5a4030",
  flag: "#d5202b", blue: "#2a56a8", green: "#2f6b45", casing: "#a9abaa", port: "#4a4440", rope: "#4a4a48",
};

/** The shaft of the paddle wheels, metres from the stern. */
const SHAFT = 37;

/** The kit's part: the hull, the wheels, the masts, bollards. */
export function stadtLuzernSpec(): ShipSpec {
  const items: Item[] = [
    { k: "paddle", u: SHAFT, r: 2.3, w: 2.8, z: 5.75, y: 3.1, mat: "red" },
    { k: "rod", a: [18.75, 8.1, 0], b: [17.35, 15.4, 0], r: 0.15, n: 8, mat: "spar", name: "mainmast" },
    { k: "rod", a: [17.35, 15.2, 0], b: [16, 22.5, 0], r: 0.1, n: 8, mat: "spar", name: "main topmast" },
    { k: "rod", a: [46.7, 5.7, 0], b: [44.9, 15.2, 0], r: 0.17, n: 8, mat: "spar", name: "foremast" },
    { k: "rod", a: [44.9, 15, 0], b: [43.3, 23.4, 0], r: 0.11, n: 8, mat: "spar", name: "fore topmast" },
    { k: "mooring", at: [2.6, 59.4], hw: 1.6, s: 0.4, winch: true },
  ];
  return { kind: "passenger", hull: FORM, livery: LIVERY, items };
}

// --- the lines, measured (u, half-width or height) --------------------------------------

/** The main deck's edge: the outer face of the bulwark, from the round stern over the boxes to the stem. */
const GUARD: P2[] = [[0, 0.42], [0.2, 0.86], [0.6, 1.33], [1.2, 1.8], [2, 2.26], [3.1, 2.75], [4.6, 3.3], [6.5, 3.92], [9, 4.62], [12, 5.38], [16, 6.25], [20, 6.88], [25, 7.38], [29.5, 7.55], [34.3, 7.6], [39.7, 7.6], [42.5, 7.52], [44.2, 7.32], [46.2, 6.93], [48.7, 6.3], [51, 5.52], [53.5, 4.55], [56, 3.48], [58.2, 2.52], [60, 1.74], [61.3, 1.26], [62.3, 0.84], [62.7, 0.65], [63, 0.48], [63.3, 0.27], [63.5, 0.05]];
const BULWARK: P2[] = [[0, 4.46], [5.5, 4.25], [11.2, 4.02], [18, 3.92], [25, 3.9], [30, 3.96], [41, 4.12], [46.2, 4.27], [51, 4.44], [56, 4.67], [58.2, 4.78], [60, 4.92], [61.3, 5.22], [62.3, 5.52], [63, 5.66], [63.5, 5.7]];
/** The upper deck: its half-width and its height at the edge (it rises towards the bow). */
const UPPER: P2[] = [[3.75, 0.3], [4.3, 1], [5.35, 2], [6.5, 2.95], [7.8, 3.62], [9.4, 4.12], [12, 4.5], [20, 4.55], [30, 4.55], [44.75, 4.55], [46.4, 4.42], [48.1, 4.18], [50, 3.95], [51.8, 3.62], [54, 2.98], [56.1, 2.08], [57.3, 1.25], [58, 0.3]];
const UPPER_Y: P2[] = [[3.75, 5.77], [12, 5.7], [30, 5.7], [44, 5.75], [51, 5.98], [58, 6.26]];
/** The paddle box's plan, from its after corner round the forward one, and its roof. */
const BOX: P2[] = [[29.9, 7.48], [33, 7.53], [37, 7.55], [41.4, 7.5], [43.1, 7.4], [44, 7.16], [44.5, 6.75], [44.75, 6.15]];
const BOX_TOP = 5.78;
/** The saloons' side walls: the lower one under the upper deck, the upper house on it. */
const SALOON: P2[] = [[8, 2.6], [10.4, 4.07], [30, 4.07], [44, 3.75], [49.2, 3.45], [52.2, 3.05], [53.4, 2.05], [53.75, 1]];
const HOUSE: P2[] = [[19.4, 4.1], [30, 4.1], [42.95, 3.72], [44.9, 2.05], [45.3, 1.25]];
const ROOF = 8.25;

const deckY = (u: number, h: HullGeometry): number => h.deck(u);
const guard = (u: number): number => lerpTable(GUARD, u);
const upperY = (u: number): number => lerpTable(UPPER_Y, u);

// --- drawing helpers ------------------------------------------------------------------------

/** A point of the ship: u from the stern, y over the keel, z to starboard. */
const at = (u: number, y: number, z: number): Vec3 => [u - L / 2, y, z];

/** A quad turned to face along n. */
function face(m: MeshBuilder, mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void {
  m.facets(mat, [a, b, c, a, c, d], n);
}

/** A band along a side line between two (half-width, height) edges given at each station, both sides of the ship. */
function band(m: MeshBuilder, mat: string, us: readonly number[], lo: (u: number) => P2, hi: (u: number) => P2, n: (side: number) => Vec3): void {
  for (const side of [1, -1]) {
    const pts: Vec3[] = [];
    for (let k = 0; k + 1 < us.length; k++) {
      const u0 = us[k]!;
      const u1 = us[k + 1]!;
      const a = at(u0, lo(u0)[1], side * lo(u0)[0]);
      const b = at(u1, lo(u1)[1], side * lo(u1)[0]);
      const c = at(u1, hi(u1)[1], side * hi(u1)[0]);
      const d = at(u0, hi(u0)[1], side * hi(u0)[0]);
      pts.push(a, b, c, a, c, d);
    }
    m.facets(mat, pts, n(side));
  }
}

const outward = (side: number): Vec3 => [0, 0, side];
const inward = (side: number): Vec3 => [0, 0, -side];
const up = (_side: number): Vec3 => [0, 1, 0];
const down = (_side: number): Vec3 => [0, -1, 0];

/** The stations of a table between u0 and u1, the ends included. */
function stations(table: readonly P2[], u0: number, u1: number): number[] {
  const out: number[] = [u0];
  for (const p of table) if (p[0] > u0 + 1e-6 && p[0] < u1 - 1e-6) out.push(p[0]);
  out.push(u1);
  return out;
}

/** The outward normal in plan of a wall from p to q (u, z) walked towards the bow on the starboard side. */
function planNormal(p: P2, q: P2): P2 {
  const du = q[0] - p[0];
  const dz = q[1] - p[1];
  const l = Math.hypot(du, dz) || 1;
  return [-dz / l, du / l];
}

/** Panes on a wall from p to q (starboard; mirrored to port): [from, to] in metres along it, between two heights. */
function panes(m: MeshBuilder, mat: string, p: P2, q: P2, list: readonly P2[], y0: number, y1: number, off = 0.03, sides: readonly number[] = [1, -1]): void {
  const n = planNormal(p, q);
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const w = (d: number, y: number, side: number): Vec3 => at(p[0] + ((q[0] - p[0]) * d) / l + n[0] * off, y, side * (p[1] + ((q[1] - p[1]) * d) / l + n[1] * off));
  for (const side of sides) {
    const pts: Vec3[] = [];
    for (const s of list) {
      const a = w(s[0], y0, side);
      const b = w(s[1], y0, side);
      const c = w(s[1], y1, side);
      const d = w(s[0], y1, side);
      pts.push(a, b, c, a, c, d);
    }
    m.facets(mat, pts, [n[0], 0, side * n[1]]);
  }
}

/** Windows on a side line (a table of half-widths): each [u0, u1]. */
function sidePanes(m: MeshBuilder, mat: string, line: readonly P2[], list: readonly P2[], y0: (u: number) => number, y1: (u: number) => number, off = 0.03): void {
  for (const side of [1, -1]) {
    const pts: Vec3[] = [];
    for (const s of list) {
      const z0 = side * (lerpTable(line, s[0]) + off);
      const z1 = side * (lerpTable(line, s[1]) + off);
      const a = at(s[0], y0(s[0]), z0);
      const b = at(s[1], y0(s[1]), z1);
      const c = at(s[1], y1(s[1]), z1);
      const d = at(s[0], y1(s[0]), z0);
      pts.push(a, b, c, a, c, d);
    }
    m.facets(mat, pts, outward(side));
  }
}

/** A thin round bar between two points of the ship. */
function bar(m: MeshBuilder, mat: string, a: Vec3, b: Vec3, r: number, n = 3): void {
  m.rod(mat, a, b, r, n, n > 4);
}

/** A closed plan outline (starboard line, mirrored) as (u, z) points round the ship. */
function outline(line: readonly P2[]): P2[] {
  const out: P2[] = [];
  for (const p of line) out.push([p[0], p[1]]);
  for (let k = line.length - 1; k >= 0; k--) out.push([line[k]![0], -line[k]![1]]);
  return out;
}

/** Walls round an outline between two heights, facing out. */
function walls(m: MeshBuilder, mat: string, line: readonly P2[], y0: (u: number) => number, y1: (u: number) => number): void {
  for (const side of [1, -1]) {
    for (let k = 0; k + 1 < line.length; k++) {
      const p = line[k]!;
      const q = line[k + 1]!;
      const n = planNormal(p, q);
      face(m, mat, at(p[0], y0(p[0]), side * p[1]), at(q[0], y0(q[0]), side * q[1]), at(q[0], y1(q[0]), side * q[1]), at(p[0], y1(p[0]), side * p[1]), [n[0], 0, side * n[1]]);
    }
  }
  const a = line[0]!;
  const b = line[line.length - 1]!;
  face(m, mat, at(a[0], y0(a[0]), -a[1]), at(a[0], y0(a[0]), a[1]), at(a[0], y1(a[0]), a[1]), at(a[0], y1(a[0]), -a[1]), [-1, 0, 0]);
  face(m, mat, at(b[0], y0(b[0]), -b[1]), at(b[0], y0(b[0]), b[1]), at(b[0], y1(b[0]), b[1]), at(b[0], y1(b[0]), -b[1]), [1, 0, 0]);
}

/** A deck over an outline: strips across the ship at a height that may rise along it. */
function deckOver(m: MeshBuilder, mat: string, line: readonly P2[], y: (u: number) => number, n: Vec3): void {
  const pts: Vec3[] = [];
  for (let k = 0; k + 1 < line.length; k++) {
    const p = line[k]!;
    const q = line[k + 1]!;
    const a = at(p[0], y(p[0]), -p[1]);
    const b = at(p[0], y(p[0]), p[1]);
    const c = at(q[0], y(q[0]), q[1]);
    const d = at(q[0], y(q[0]), -q[1]);
    pts.push(a, b, c, a, c, d);
  }
  m.facets(mat, pts, n);
}

/** The line moved outwards by d (its ends too). */
function grown(line: readonly P2[], d: number): P2[] {
  const last = line.length - 1;
  return line.map((p, k): P2 => [k === 0 ? p[0] - d : k === last ? p[0] + d : p[0], p[1] + d]);
}

// --- the main deck and its bulwark --------------------------------------------------------

function drawMainDeck(m: MeshBuilder, h: HullGeometry): void {
  const all = stations(GUARD, 0, L);
  const edge = (u: number, out: number, dy: number): P2 => [Math.max(0.02, guard(u) + out), deckY(u, h) + dy];
  const inner = (u: number): number => Math.max(0, guard(u) - 0.1);
  m.scope("main deck", () => {
    // the deck outside the hull's own, a finger above it so the two never share a plane
    for (const part of [stations(GUARD, 0, 29.9), stations(GUARD, 44.75, L)]) band(m, "deck", part, (u) => [0, deckY(u, h) + 0.02], (u) => [inner(u), deckY(u, h) + 0.02], up);
    m.scope("bulwark", () => {
      const top = (u: number): number => lerpTable(BULWARK, u);
      band(m, "house", all, (u) => edge(u, 0, 0.1), (u) => [guard(u), top(u) - 0.07], outward);
      band(m, "black", all, (u) => [guard(u), top(u) - 0.07], (u) => [guard(u), top(u)], outward);
      band(m, "black", all, (u) => [inner(u), top(u)], (u) => [guard(u), top(u)], up);
      for (const part of [stations(GUARD, 0.15, 29.9), stations(GUARD, 44.75, 63)]) band(m, "house", part, (u) => [inner(u), deckY(u, h)], (u) => [inner(u), top(u)], inward);
      const g = guard(0);
      face(m, "house", at(0, deckY(0, h) + 0.1, -g), at(0, deckY(0, h) + 0.1, g), at(0, top(0) - 0.07, g), at(0, top(0) - 0.07, -g), [-1, 0, 0]);
      face(m, "black", at(0, top(0) - 0.07, -g), at(0, top(0) - 0.07, g), at(0, top(0), g), at(0, top(0), -g), [-1, 0, 0]);
    });
    m.scope("rubbing strake", () => {
      band(m, "black", all, (u) => edge(u, 0.07, -0.1), (u) => edge(u, 0.07, 0.1), outward);
      band(m, "black", all, (u) => edge(u, 0, 0.1), (u) => edge(u, 0.07, 0.1), up);
      band(m, "black", all, (u) => edge(u, -0.1, -0.1), (u) => edge(u, 0.07, -0.1), down);
      const g = guard(0) + 0.07;
      // below the deck the hull's own stripe carries it across the stern
      face(m, "black", at(0, deckY(0, h), -g), at(0, deckY(0, h), g), at(0, deckY(0, h) + 0.1, g), at(0, deckY(0, h) + 0.1, -g), [-1, 0, 0]);
    });
    // under the strake a timber moulding, and the plating that flares from the hull out to it: dark timber
    // by the wheels, the hull's white fore and aft of them; open over the wheels
    m.scope("guards", () => {
      band(m, "timber", stations(GUARD, 6.5, 57), (u) => [flare(h, u, 0.9) + 0.02, flareY(h, u, 0.9)], (u) => [guard(u) - 0.02, deckY(u, h) - 0.1], outward);
      for (const part of [[0, 25, "house"], [25, 34.3, "timber"], [39.7, 46, "timber"], [46, 62.3, "house"]] as const) {
        const us = stations(GUARD, part[0], part[1]);
        for (const t of [[0, KNEE], [KNEE, 1]] as const) band(m, part[2], us, (u) => [flare(h, u, t[0]), flareY(h, u, t[0])], (u) => [flare(h, u, t[1]), flareY(h, u, t[1])], outward);
      }
      // the counter's underside, white like the rest of the hull above the lake
      band(m, "house", stations(GUARD, 0, 5.4), (u) => [0, h.keel(u) - 0.03], (u) => [flare(h, u, 0) + 0.01, h.keel(u) - 0.03], down);
      band(m, "house", stations(GUARD, 0, 5.4), (u) => [flare(h, u, 0) + 0.01, h.keel(u) - 0.03], (u) => [flare(h, u, 0) + 0.01, flareY(h, u, 0)], outward);
      const g = flare(h, 0, 0) + 0.01;
      face(m, "house", at(0, h.keel(0) - 0.03, -g), at(0, h.keel(0) - 0.03, g), at(0, h.keel(0), g), at(0, h.keel(0), -g), [-1, 0, 0]);
    });
    m.scope("wheel wells", () => {
      const y0 = 2.88;
      const y1 = 5.6;
      for (const side of [1, -1]) {
        const z0 = side * 3.86;
        const z1 = side * 7.5;
        face(m, "timber", at(34.3, y0, z1), at(39.7, y0, z1), at(39.7, y1, z1), at(34.3, y1, z1), [0, 0, -side]);
        face(m, "timber", at(34.3, 2.98, z0), at(39.7, 2.98, z0), at(39.7, y1, z0), at(34.3, y1, z0), [0, 0, side]);
        face(m, "timber", at(34.3, 2.2, z0), at(34.3, y0, z1), at(34.3, y1, z1), at(34.3, y1, z0), [1, 0, 0]);
        face(m, "timber", at(39.7, 2.2, z0), at(39.7, y0, z1), at(39.7, y1, z1), at(39.7, y1, z0), [-1, 0, 0]);
        face(m, "timber", at(34.3, y1, z0), at(34.3, y1, z1), at(39.7, y1, z1), at(39.7, y1, z0), [0, -1, 0]);
      }
    });
    // the freeing ports in the bulwark, each a black rounded frame with the deck seen through it
    m.scope("freeing ports", () => {
      for (const c of [[6.45, 0.4], [16.1, 0.52], [25.4, 0.52], [29.05, 0.52], [44.05, 0.52], [48.7, 0.6], [58.2, 0.6]] as const) {
        const y = deckY(c[0], h) + 0.17;
        const ports = (mat: string, d: number, off: number): void => {
          for (const side of [1, -1]) {
            const w = c[1] - d;
            const lo = y + d;
            const hi = y + 0.72 - d;
            const cut = 0.1;
            const q = (u: number, v: number): Vec3 => at(u, v, side * (guard(u) + off));
            const a = q(c[0] - w, lo);
            const pts: Vec3[] = [a, q(c[0] + w, lo), q(c[0] + w, hi - cut), a, q(c[0] + w, hi - cut), q(c[0] + w - cut, hi), a, q(c[0] + w - cut, hi), q(c[0] - w + cut, hi), a, q(c[0] - w + cut, hi), q(c[0] - w, hi - cut)];
            m.facets(mat, pts, outward(side));
          }
        };
        ports("black", 0, 0.03);
        ports("port", 0.055, 0.05);
      }
    });
    m.scope("portholes", () => {
      const list: P2[] = [[9.2, 0.13], [10.3, 0.13], [11.4, 0.13], [12.5, 0.13], [13.6, 0.13]];
      for (let k = 0; k < 10; k++) list.push([45.9 + k * 1.47, 0.2]);
      for (const side of [1, -1]) {
        const pts: Vec3[] = [];
        for (const c of list) {
          const y = c[0] < 20 ? 2.6 : 2.55 + (c[0] - 45.9) * 0.045;
          const q = (a: number): Vec3 => {
            const u = c[0] + Math.cos(a) * c[1];
            const v = y + Math.sin(a) * c[1];
            const f0 = flareFoot(h, u);
            return at(u, v, side * (Math.max(h.halfBeam(u, v), flare(h, u, Math.min(1, Math.max(0, (v - f0) / (deckY(u, h) - 0.1 - f0))))) + 0.03));
          };
          for (let k = 1; k < 7; k++) pts.push(q(0), q((k * Math.PI) / 4), q(((k + 1) * Math.PI) / 4));
        }
        m.facets("glass", pts, outward(side));
      }
    });
    m.scope("anchors", () => {
      for (const side of [1, -1]) {
        const q = (u: number, y: number): Vec3 => at(u, y, side * (Math.max(h.halfBeam(u, y), flare(h, u, 0.5)) + 0.1));
        bar(m, "black", q(62.2, 3.62), q(62, 2.92), 0.07, 6);
        bar(m, "black", q(62, 2.92), q(61.62, 3.16), 0.08, 6);
        bar(m, "black", q(62, 2.92), q(62.42, 3.06), 0.08, 6);
        bar(m, "black", q(61.98, 3.6), q(62.42, 3.5), 0.05, 6);
      }
    });
  });
}

/** The flare under the strake, a share t of the way up from the hull: flat to its knee, steep above it. Its half-width and height. */
const KNEE = 0.3;
const flareFoot = (h: HullGeometry, u: number): number => Math.max(1.95, deckY(u, h) - 1.45, h.keel(u) + 0.1);
const flareY = (h: HullGeometry, u: number, t: number): number => flareFoot(h, u) + (deckY(u, h) - 0.1 - flareFoot(h, u)) * t;
function flare(h: HullGeometry, u: number, t: number): number {
  const foot = Math.max(0.02, h.halfBeam(u, flareFoot(h, u)) - 0.02);
  const top = Math.max(foot + 0.03, guard(u) - 0.1);
  const out = t < KNEE ? (0.62 * t) / KNEE : 0.62 + (0.38 * (t - KNEE)) / (1 - KNEE);
  return foot + (top - foot) * out;
}

/** The gilding: the scrollwork behind the two shields at the bow, and the stars that flank the name's place on the paddle boxes. */
function drawGilding(m: MeshBuilder): void {
  const ribbon = (side: number, pts: readonly P2[], w0: number, w1: number, off: number): void => {
    const out: Vec3[] = [];
    const q = (u: number, y: number): Vec3 => at(u, y, side * (guard(u) + off));
    const n = pts.length - 1;
    const edge = (k: number, s: number): Vec3 => {
      const a = pts[Math.max(0, k - 1)]!;
      const b = pts[Math.min(n, k + 1)]!;
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const w = (w0 + ((w1 - w0) * k) / n) / 2;
      return q(pts[k]![0] - (s * w * (b[1] - a[1])) / l, pts[k]![1] + (s * w * (b[0] - a[0])) / l);
    };
    for (let k = 0; k < n; k++) out.push(edge(k, -1), edge(k + 1, -1), edge(k + 1, 1), edge(k, -1), edge(k + 1, 1), edge(k, 1));
    m.facets("gold", out, outward(side));
  };
  /** A volute from a foot to its curl about (u, y): radius r, wound `turn` (+1 or -1) from angle a. */
  const curl = (side: number, u: number, y: number, r: number, a: number, turn: number, off: number): void => {
    const pts: P2[] = [];
    for (let k = 0; k <= 9; k++) {
      const t = k / 9;
      const b = a + turn * t * 5.4;
      const rr = r * (1 - 0.8 * t);
      pts.push([u + Math.cos(b) * rr, y + Math.sin(b) * rr]);
    }
    ribbon(side, pts, r * 0.62, r * 0.3, off);
  };
  m.scope("bow scrollwork", () => {
    for (const side of [1, -1]) {
      ribbon(side, [[59.8, 4.2], [60.15, 4.27], [60.5, 4.44], [60.85, 4.62], [61.2, 4.66], [61.55, 4.6], [61.9, 4.64], [62.25, 4.8], [62.6, 5]], 0.04, 0.2, 0.03);
      ribbon(side, [[60.1, 4.26], [60.5, 4.24], [60.95, 4.36], [61.35, 4.48], [61.75, 4.4], [62.15, 4.36], [62.6, 4.46]], 0.05, 0.2, 0.034);
      // the leaves that spring from the stems
      ribbon(side, [[60.9, 4.62], [61.1, 4.8], [61.35, 4.93]], 0.14, 0.02, 0.036);
      ribbon(side, [[61.5, 4.6], [61.75, 4.84], [62.05, 5.1]], 0.16, 0.02, 0.036);
      ribbon(side, [[60.35, 4.36], [60.45, 4.52], [60.65, 4.66]], 0.1, 0.02, 0.036);
      curl(side, 60.55, 4.3, 0.12, 2.4, 1, 0.054);
      curl(side, 60.72, 4.63, 0.15, 3.6, -1, 0.038);
      curl(side, 61.16, 4.8, 0.2, 3.7, -1, 0.042);
      curl(side, 61.68, 4.88, 0.24, 3.8, -1, 0.046);
      curl(side, 62.22, 5.03, 0.24, 3.9, -1, 0.05);
      curl(side, 61.08, 4.33, 0.16, 2.6, 1, 0.054);
      curl(side, 61.56, 4.36, 0.18, 2.6, 1, 0.058);
      curl(side, 62.1, 4.42, 0.2, 2.6, 1, 0.062);
    }
  });
  m.scope("shields", () => {
    for (const side of [1, -1]) {
      const oval = (mat: string, u: number, y: number, ru: number, ry: number, off: number, from = 0, to = Math.PI * 2): void => {
        const out: Vec3[] = [];
        const q = (a: number): Vec3 => {
          const v = u + Math.cos(a) * ru;
          return at(v, y + Math.sin(a) * ry, side * (guard(v) + off));
        };
        const n = 10;
        for (let k = 1; k + 1 <= n; k++) out.push(q(from), q(from + ((to - from) * k) / n), q(from + ((to - from) * (k + 1)) / n));
        m.facets(mat, out, outward(side));
      };
      // oak leaves, the city's blue and white under a crown, the round red shield beside it
      oval("green", 62.68, 5.1, 0.2, 0.22, 0.066);
      oval("gold", 63.08, 4.86, 0.25, 0.48, 0.07);
      ribbon(side, [[62.9, 5.33], [63.26, 5.33]], 0.17, 0.17, 0.08);
      oval("red", 63.08, 4.88, 0.19, 0.36, 0.085);
      oval("blue", 63.08, 4.88, 0.14, 0.28, 0.1, Math.PI / 2, (Math.PI * 3) / 2);
      oval("white", 63.08, 4.88, 0.14, 0.28, 0.1, -Math.PI / 2, Math.PI / 2);
      oval("red", 62.78, 4.62, 0.23, 0.27, 0.12);
      oval("roof", 62.78, 4.62, 0.12, 0.14, 0.14);
    }
  });
  m.scope("stars", () => {
    for (const side of [1, -1]) {
      const out: Vec3[] = [];
      for (const u of [33.95, 39.7]) {
        const y = 3.58;
        const q = (k: number): Vec3 => {
          const a = (k * Math.PI) / 5 + Math.PI / 2;
          const r = k % 2 ? 0.11 : 0.27;
          const v = u + Math.cos(a) * r;
          return at(v, y + Math.sin(a) * r, side * (guard(v) + 0.03));
        };
        const c = at(u, y, side * (guard(u) + 0.03));
        for (let k = 0; k < 10; k++) out.push(c, q(k), q(k + 1));
      }
      m.facets("gold", out, outward(side));
    }
  });
}

// --- the paddle boxes ------------------------------------------------------------------------

function drawPaddleBoxes(m: MeshBuilder): void {
  const z = (u: number): number => lerpTable(BOX, u);
  m.scope("paddle boxes", () => {
    for (const side of [1, -1]) {
      for (let k = 0; k + 1 < BOX.length; k++) {
        const p = BOX[k]!;
        const q = BOX[k + 1]!;
        const n = planNormal(p, q);
        face(m, "house", at(p[0], 3, side * p[1]), at(q[0], 3, side * q[1]), at(q[0], BOX_TOP - 0.12, side * q[1]), at(p[0], BOX_TOP - 0.12, side * p[1]), [n[0], 0, side * n[1]]);
      }
      const a = BOX[0]!;
      const b = BOX[BOX.length - 1]!;
      face(m, "house", at(a[0], 3, side * 3.9), at(a[0], 3, side * a[1]), at(a[0], BOX_TOP - 0.12, side * a[1]), at(a[0], BOX_TOP - 0.12, side * 3.9), [-1, 0, 0]);
      face(m, "house", at(b[0], 3, side * 3.6), at(b[0], 3, side * b[1]), at(b[0], BOX_TOP - 0.12, side * b[1]), at(b[0], BOX_TOP - 0.12, side * 3.6), [1, 0, 0]);
    }
    // the roof: a deck of its own out to the ship's full width, its edge red
    m.scope("roof", () => {
      const line = grown(BOX, 0.06);
      const us = line.map((p) => p[0]);
      const w = (u: number): number => lerpTable(line, u);
      band(m, "deck", us, (_u) => [4.5, BOX_TOP], (u) => [w(u), BOX_TOP], up);
      band(m, "house", us, (u) => [w(u), BOX_TOP - 0.12], (u) => [w(u), BOX_TOP - 0.05], outward);
      band(m, "edge", us, (u) => [w(u), BOX_TOP - 0.05], (u) => [w(u), BOX_TOP], outward);
      band(m, "house", us, (_u) => [4.5, BOX_TOP - 0.12], (u) => [w(u), BOX_TOP - 0.12], down);
      for (const side of [1, -1]) {
        for (const e of [[line[0]!, -1], [line[line.length - 1]!, 1]] as const) {
          const p = e[0];
          face(m, "edge", at(p[0], BOX_TOP - 0.12, side * 4.5), at(p[0], BOX_TOP - 0.12, side * p[1]), at(p[0], BOX_TOP, side * p[1]), at(p[0], BOX_TOP, side * 4.5), [e[1], 0, 0]);
        }
      }
    });
    m.scope("windows", () => {
      const lo = (u: number): number => 4.12 + (u - 30) * 0.008;
      sidePanes(m, "glass", BOX, [[30.3, 30.76], [30.86, 31.28], [32.44, 32.86], [32.96, 33.46], [40.32, 40.74], [40.92, 41.38], [41.8, 42.28], [42.46, 42.92]], lo, (u) => lo(u) + 1.14);
    });
    // the half-round window over the shaft: five panes in a white frame under a black arch
    m.scope("half-round window", () => {
      const arch = (half: number, rise: number, x: number): number => {
        const R = (half * half + rise * rise) / (2 * rise);
        return Math.sqrt(Math.max(0, R * R - x * x)) - (R - rise);
      };
      const y0 = 4.13;
      for (const side of [1, -1]) {
        const q = (x: number, y: number, off: number): Vec3 => at(SHAFT + x, y, side * (z(SHAFT + x) + off));
        const line: Vec3[] = [];
        for (let k = 0; k < 16; k++) {
          const a = -1.98 + (3.96 * k) / 16;
          const b = a + 3.96 / 16;
          const ya = y0 + arch(2, 1.16, a);
          const yb = y0 + arch(2, 1.16, b);
          line.push(q(a, ya - 0.03, 0.03), q(b, yb - 0.03, 0.03), q(b, yb + 0.04, 0.03), q(a, ya - 0.03, 0.03), q(b, yb + 0.04, 0.03), q(a, ya + 0.04, 0.03));
        }
        m.facets("black", line, outward(side));
        const glass: Vec3[] = [];
        for (const s of [[-1.44, -0.92], [-0.8, -0.32], [-0.21, 0.21], [0.32, 0.8], [0.92, 1.44]] as const) {
          for (let k = 0; k < 3; k++) {
            const a = s[0] + ((s[1] - s[0]) * k) / 3;
            const b = s[0] + ((s[1] - s[0]) * (k + 1)) / 3;
            const ya = y0 + 0.1 + arch(1.48, 0.9, a);
            const yb = y0 + 0.1 + arch(1.48, 0.9, b);
            glass.push(q(a, y0 + 0.1, 0.03), q(b, y0 + 0.1, 0.03), q(b, yb, 0.03), q(a, y0 + 0.1, 0.03), q(b, yb, 0.03), q(a, ya, 0.03));
          }
        }
        m.facets("glass", glass, outward(side));
      }
    });
  });
}

// --- the houses ------------------------------------------------------------------------------

/** A saloon window of the lower deck: a wide pane between two narrow ones. */
function triple(u0: number, u1: number): P2[] {
  const w = u1 - u0;
  return [[u0, u0 + w * 0.2], [u0 + w * 0.25, u0 + w * 0.75], [u0 + w * 0.8, u1]];
}

function drawLowerSaloon(m: MeshBuilder): void {
  m.scope("lower saloon", () => {
    walls(m, "house", SALOON, (_u) => 2.95, (u) => upperY(u) - 0.15);
    const list: P2[] = [];
    for (const s of [[10.8, 12.75], [13.65, 15.7], [16.5, 18.55], [19.35, 21.4], [22.4, 24.4], [28, 29.6], [45.95, 48.4], [49.05, 51.85]] as const) list.push(...triple(s[0], s[1]));
    const sill = (u: number): number => lerpTable(BULWARK, u) - 0.06;
    const head = (u: number): number => upperY(u) - 0.42;
    m.scope("windows", () => {
      sidePanes(m, "glass", SALOON, list, sill, head);
      panes(m, "glass", SALOON[0]!, SALOON[1]!, [[0.35, 0.8], [0.95, 1.95], [2.1, 2.6]], 4.05, 5.3);
      panes(m, "glass", SALOON[5]!, SALOON[6]!, [[0.15, 0.95], [1.06, 1.42]], 4.42, 5.62);
      panes(m, "glass", SALOON[6]!, SALOON[7]!, [[0.15, 0.95]], 4.46, 5.64);
      face(m, "glass", at(53.78, 4.48, -0.85), at(53.78, 4.48, 0.85), at(53.78, 5.65, 0.85), at(53.78, 5.65, -0.85), [1, 0, 0]);
    });
    m.scope("doors", () => sidePanes(m, "port", SALOON, [[25.1, 27.1], [44.9, 45.7]], (_u) => 3.1, head));
  });
  m.scope("deck posts", () => {
    for (const side of [1, -1]) for (const p of [[5.5, 1.75], [52.6, 3.3], [56.4, 1.55]] as const) m.rod("timber", at(p[0], 3.2, side * p[1]), at(p[0], upperY(p[0]) - 0.1, side * p[1]), 0.06, 6, false);
  });
}

function drawUpperDeck(m: MeshBuilder): void {
  m.scope("upper deck", () => {
    deckOver(m, "deck", UPPER, upperY, [0, 1, 0]);
    // its edge a thin red line, the white soffit sloping in under it
    const foot = UPPER.map((p, k): P2 => [p[0] + (k === 0 ? 0.35 : k === UPPER.length - 1 ? -0.35 : 0), Math.max(0.1, p[1] - 0.35)]);
    const under = (u: number): number => upperY(u) - 0.3;
    deckOver(m, "house", foot, under, [0, -1, 0]);
    walls(m, "edge", UPPER, (u) => upperY(u) - 0.06, upperY);
    for (const side of [1, -1]) {
      for (let k = 0; k + 1 < UPPER.length; k++) {
        const p = UPPER[k]!;
        const q = UPPER[k + 1]!;
        const a = foot[k]!;
        const b = foot[k + 1]!;
        const n = planNormal(p, q);
        face(m, "house", at(a[0], under(a[0]), side * a[1]), at(b[0], under(b[0]), side * b[1]), at(q[0], upperY(q[0]) - 0.06, side * q[1]), at(p[0], upperY(p[0]) - 0.06, side * p[1]), [n[0], -0.5, side * n[1]]);
      }
    }
    for (const k of [0, UPPER.length - 1]) {
      const p = UPPER[k]!;
      const a = foot[k]!;
      face(m, "house", at(a[0], under(a[0]), -a[1]), at(a[0], under(a[0]), a[1]), at(p[0], upperY(p[0]) - 0.06, p[1]), at(p[0], upperY(p[0]) - 0.06, -p[1]), [k === 0 ? -1 : 1, -0.5, 0]);
    }
  });
  m.scope("upper house", () => {
    walls(m, "house", HOUSE, (_u) => 5.62, (_u) => ROOF - 0.12);
    const lo = (u: number): number => 6.83 + (u - 20) * 0.003;
    const hi = (u: number): number => lo(u) + 1.02;
    m.scope("windows", () => {
      sidePanes(m, "glass", HOUSE, [[20.5, 21.75], [22, 22.4], [22.8, 24.8], [25.1, 25.5], [25.9, 27.9], [29.7, 30.3], [30.55, 31.1], [31.4, 31.85], [32.15, 34.2], [34.55, 34.95], [35.35, 36.45], [36.8, 37.35], [37.5, 38.9], [39.2, 39.65], [39.95, 41.85], [42.3, 42.75]], lo, hi);
      panes(m, "glass", HOUSE[2]!, HOUSE[3]!, [[0.2, 2.3]], 6.9, 7.92);
      panes(m, "glass", HOUSE[3]!, HOUSE[4]!, [[0.2, 0.7]], 6.9, 7.92);
      face(m, "glass", at(45.33, 6.9, -1.1), at(45.33, 6.9, 1.1), at(45.33, 7.92, 1.1), at(45.33, 7.92, -1.1), [1, 0, 0]);
      const aft: Vec3[] = [];
      for (const s of [[-3.6, -2.6], [2.6, 3.6]] as const) aft.push(at(19.37, 6.83, s[0]), at(19.37, 6.83, s[1]), at(19.37, 7.85, s[1]), at(19.37, 6.83, s[0]), at(19.37, 7.85, s[1]), at(19.37, 7.85, s[0]));
      m.facets("glass", aft, [-1, 0, 0]);
    });
    m.scope("doors", () => {
      sidePanes(m, "port", HOUSE, [[28.25, 29.2]], (_u) => 5.8, hi);
      face(m, "port", at(19.37, 5.8, -0.8), at(19.37, 5.8, 0.8), at(19.37, 7.85, 0.8), at(19.37, 7.85, -0.8), [-1, 0, 0]);
    });
    // the black line under the windows
    m.scope("line", () => sidePanes(m, "black", HOUSE, [[19.4, 28.1], [29.35, 42.95]], (_u) => 6.66, (_u) => 6.71, 0.02));
    m.scope("roof", () => {
      const line = grown(HOUSE, 0.22);
      deckOver(m, "roof", line, (_u) => ROOF, [0, 1, 0]);
      deckOver(m, "house", line, (_u) => ROOF - 0.12, [0, -1, 0]);
      walls(m, "house", line, (_u) => ROOF - 0.12, (_u) => ROOF);
    });
    m.scope("boiler casing", () => m.box("casing", 32 - L / 2, 0, 3.8, 3, ROOF - 0.02, 8.6));
  });
}

function drawWheelhouse(m: MeshBuilder): void {
  // square aft, a half-round front of facets with a window in each
  const line: P2[] = [[36.1, 1.47], [37.9, 1.47], [38.6, 1.28], [39.12, 0.86], [39.4, 0.32]];
  m.scope("wheelhouse", () => {
    walls(m, "white", line, (_u) => ROOF - 0.02, (_u) => 10.6);
    m.scope("windows", () => {
      panes(m, "glass", line[0]!, line[1]!, [[0.12, 0.62], [0.76, 1.2], [1.32, 1.74]], 9.66, 10.46);
      for (let k = 1; k + 1 < line.length; k++) {
        const p = line[k]!;
        const q = line[k + 1]!;
        const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
        panes(m, "glass", p, q, [[0.09, l - 0.09]], 9.66, 10.46);
      }
      face(m, "glass", at(39.43, 9.66, -0.25), at(39.43, 9.66, 0.25), at(39.43, 10.46, 0.25), at(39.43, 10.46, -0.25), [1, 0, 0]);
      for (const z of [-0.72, 0.72]) face(m, "glass", at(36.07, 9.66, z - 0.48), at(36.07, 9.66, z + 0.48), at(36.07, 10.46, z + 0.48), at(36.07, 10.46, z - 0.48), [-1, 0, 0]);
    });
    m.scope("roof", () => {
      const r = grown(line, 0.13);
      deckOver(m, "white", r, (_u) => 10.73, [0, 1, 0]);
      deckOver(m, "white", r, (_u) => 10.6, [0, -1, 0]);
      walls(m, "red", r, (_u) => 10.6, (_u) => 10.73);
    });
    m.scope("radar", () => {
      m.box("white", 38 - L / 2, 0, 0.45, 0.45, 10.72, 11.05);
      m.box("white", 38 - L / 2, 0, 0.22, 2.4, 11.08, 11.22, 0.5);
    });
    m.scope("lockers", () => {
      for (const side of [1, -1]) m.box("white", 35.1 - L / 2, side * 1.2, 1.3, 1, ROOF - 0.01, 9.45);
    });
  });
}

// --- the funnel and the cowls ------------------------------------------------------------------

function drawFunnel(m: MeshBuilder): void {
  // the axis from the casing, raked aft 8 degrees; every ring stands square to it, so the top slants
  const tilt = 0.141;
  const c = Math.sqrt(1 - tilt * tilt);
  const n = 20;
  const ring = (s: number, l: number, w: number): Vec3[] => Array.from({ length: n }, (_, k): Vec3 => {
    const a = (k / n) * Math.PI * 2;
    const t = (Math.cos(a) * l) / 2;
    return at(31.55 - s * tilt + t * c, 8.3 + s * c + t * tilt, (Math.sin(a) * w) / 2);
  });
  const skin = (mat: string, lo: Vec3[], hi: Vec3[], sign = 1): void => {
    for (let k = 0; k < n; k++) {
      const j = (k + 1) % n;
      const a = ((k + 0.5) / n) * Math.PI * 2;
      face(m, mat, lo[k]!, lo[j]!, hi[j]!, hi[k]!, [sign * Math.cos(a), 0, sign * Math.sin(a) * 1.8]);
    }
  };
  m.scope("funnel", () => {
    skin("house", ring(-0.1, 2.8, 1.72), ring(2.35, 2.8, 1.72));
    skin("black", ring(2.35, 2.96, 1.88), ring(2.45, 2.96, 1.88));
    skin("black", ring(2.45, 2.96, 1.88), ring(2.72, 2.25, 1.32));
    skin("house", ring(2.7, 2.25, 1.3), ring(5.2, 2.25, 1.3));
    skin("black", ring(5.2, 2.27, 1.32), ring(6.65, 2.27, 1.32));
    // the mouth: the rim, the bore and its dark floor
    const rim = ring(6.65, 2.27, 1.32);
    const bore = ring(6.65, 2.07, 1.12);
    const floor = ring(5.9, 2.07, 1.12);
    for (let k = 0; k < n; k++) face(m, "black", rim[k]!, rim[(k + 1) % n]!, bore[(k + 1) % n]!, bore[k]!, [0, 1, 0]);
    skin("black", floor, bore, -1);
    for (let k = 1; k + 1 < n; k++) m.facets("black", [floor[0]!, floor[k]!, floor[k + 1]!], [0, 1, 0]);
    // the flange under the collar closes the drum's top
    const drum = ring(2.35, 2.8, 1.72);
    const flange = ring(2.35, 2.96, 1.88);
    for (let k = 0; k < n; k++) face(m, "black", drum[k]!, drum[(k + 1) % n]!, flange[(k + 1) % n]!, flange[k]!, [0, -1, 0]);
    // the ladder up its forward side, the steam pipe up its after side
    const front = (s: number, z: number, out: number): Vec3 => at(31.55 - s * tilt + out * c, 8.3 + s * c + out * tilt, z);
    for (const z of [0.2, -0.2]) bar(m, "black", front(0.2, z, 1.52), front(5.6, z, 1.24), 0.025);
    for (let k = 0; k < 15; k++) bar(m, "black", front(0.4 + k * 0.36, -0.2, 1.51 - k * 0.019), front(0.4 + k * 0.36, 0.2, 1.51 - k * 0.019), 0.02);
    m.rod("casing", front(0.2, 0, -1.55), front(5.4, 0, -1.22), 0.07, 6, true);
    const top = at(31.55 - 6.65 * tilt, 8.3 + 6.65 * c, 0);
    m.emit("smoke", top, 0.5);
    for (const side of [1, -1]) {
      bar(m, "rope", front(5.1, side * 0.6, 0.3), at(36, 8.3, side * 3.2), 0.02);
      bar(m, "rope", front(5.1, side * 0.6, -0.3), at(26, 8.9, side * 1.6), 0.02);
    }
  });
}

/** A cowl ventilator: its pipe from y0, the hood turning over it into an egg-shaped mouth `h` tall and `w` wide, red inside, facing `dir`. */
function cowl(m: MeshBuilder, u: number, z: number, y0: number, y1: number, r: number, w: number, h: number, dir: number): void {
  const n = 10;
  m.rod("white", at(u, y0, z), at(u, y1, z), r, n, false);
  // rings swung about the pipe's forward edge, from its top to the upright mouth
  const ring = (t: number): Vec3[] => Array.from({ length: n }, (_, k): Vec3 => {
    const a = (k / n) * Math.PI * 2;
    const size = 2 * r + (h - 2 * r) * t;
    const half = r + (w / 2 - r) * t;
    const d = (size * (1 - Math.cos(a))) / 2;
    // the mouth is an egg, narrow at its foot
    const egg = 1 - 0.28 * t * Math.cos(a);
    const th = (t * Math.PI) / 2;
    return at(u + dir * (r + 0.16 * h * t - d * Math.cos(th)), y1 + d * Math.sin(th), z + Math.sin(a) * half * egg);
  });
  const rings = [ring(0), ring(0.35), ring(0.7), ring(1)];
  for (let i = 0; i + 1 < rings.length; i++) {
    const lo = rings[i]!;
    const hi = rings[i + 1]!;
    const mid = at(u + dir * r * 0.4, y1 + h * 0.3 * (i + 0.5) * 0.5, z);
    for (let k = 0; k < n; k++) {
      const j = (k + 1) % n;
      const q: Vec3 = [(lo[k]![0] + hi[j]![0]) / 2 - mid[0], (lo[k]![1] + hi[j]![1]) / 2 - mid[1], (lo[k]![2] + hi[j]![2]) / 2 - mid[2]];
      face(m, "white", lo[k]!, lo[j]!, hi[j]!, hi[k]!, q);
    }
  }
  // the red throat, a shallow cone into the hood
  const mouth = rings[3]!;
  const throat = at(u + dir * (r - 0.16 * h), y1 + h * 0.5, z);
  for (let k = 0; k < n; k++) m.facets("red", [mouth[k]!, mouth[(k + 1) % n]!, throat], [dir, 0, 0]);
}

function drawCowls(m: MeshBuilder): void {
  m.scope("cowl ventilators", () => {
    for (const side of [1, -1]) {
      cowl(m, 33.25, side * 0.8, 8.5, 10.85, 0.34, 0.98, 1.42, 1);
      m.rod("black", at(33.25, 10.55, side * 0.8), at(33.25, 10.65, side * 0.8), 0.37, 10, true);
      cowl(m, 43.3, side * 5.28, 5.7, 7.55, 0.27, 0.78, 1.08, 1);
      cowl(m, 21.15, side * 4.78, 3.05, 8.1, 0.16, 0.46, 0.6, 1);
      cowl(m, 30.7, side * 1.45, ROOF, 9.72, 0.17, 0.5, 0.58, -1);
    }
  });
}

// --- the deck gear ----------------------------------------------------------------------------

/** A railing along a line (u, z) on a deck: posts every `pitch`, three rails and, with `kick`, a white plate at its foot. */
function railing(m: MeshBuilder, pts: readonly P2[], y: (u: number) => number, h: number, pitch: number, kick: number): void {
  for (let k = 0; k + 1 < pts.length; k++) {
    const p = pts[k]!;
    const q = pts[k + 1]!;
    for (const f of [1, 0.72, 0.44]) bar(m, "white", at(p[0], y(p[0]) + h * f, p[1]), at(q[0], y(q[0]) + h * f, q[1]), 0.022);
    if (kick > 0) {
      const a = at(p[0], y(p[0]) - 0.02, p[1]);
      const b = at(q[0], y(q[0]) - 0.02, q[1]);
      const c = at(q[0], y(q[0]) + kick, q[1]);
      const d = at(p[0], y(p[0]) + kick, p[1]);
      const n: Vec3 = [-(q[1] - p[1]), 0, q[0] - p[0]];
      face(m, "white", a, b, c, d, n);
      face(m, "white", a, b, c, d, [-n[0], 0, -n[2]]);
    }
  }
  let left = 0;
  for (let k = 0; k + 1 < pts.length; k++) {
    const p = pts[k]!;
    const q = pts[k + 1]!;
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    let s = left;
    for (; s <= l; s += pitch) {
      const u = p[0] + ((q[0] - p[0]) * s) / l;
      const z = p[1] + ((q[1] - p[1]) * s) / l;
      bar(m, "white", at(u, y(u) - 0.02, z), at(u, y(u) + h, z), 0.025);
    }
    left = s - l;
  }
}

/** A red slatted bench from p to q (u, z), its seat to the side of the normal (nu, nz), its back upright behind it. */
function bench(m: MeshBuilder, p: P2, q: P2, y: number): void {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
  const nu = -(q[1] - p[1]) / l;
  const nz = (q[0] - p[0]) / l;
  m.slab("bench", [at(p[0], y + 0.42, p[1]), at(q[0], y + 0.42, q[1]), at(q[0] - nu * 0.12, y + 0.94, q[1] - nz * 0.12), at(p[0] - nu * 0.12, y + 0.94, p[1] - nz * 0.12)], [-nu * 0.05, -0.01, -nz * 0.05]);
  m.slab("bench", [at(p[0], y + 0.44, p[1]), at(q[0], y + 0.44, q[1]), at(q[0] + nu * 0.45, y + 0.42, q[1] + nz * 0.45), at(p[0] + nu * 0.45, y + 0.42, p[1] + nz * 0.45)], [0, -0.05, 0]);
  for (const d of [0.12, l - 0.12]) {
    const u = p[0] + ((q[0] - p[0]) / l) * d + nu * 0.2;
    const z = p[1] + ((q[1] - p[1]) / l) * d + nz * 0.2;
    bar(m, "black", at(u, y, z), at(u, y + 0.4, z), 0.03);
  }
}

/** A lifebuoy hung flat on a rail at (u, y, z), facing (nu, nz): white with four narrow dark-red bindings. */
function lifebuoy(m: MeshBuilder, u: number, y: number, z: number, nu: number, nz: number): void {
  const cuts = [0, 0.13, 0.5, 1];
  const q = (a: number, r: number, off: number): Vec3 => at(u + Math.cos(a) * r * nz + nu * off, y + Math.sin(a) * r, z - Math.cos(a) * r * nu + nz * off);
  for (let k = 0; k < 4; k++) {
    for (let j = 0; j < 3; j++) {
      const a = ((k + cuts[j]!) * Math.PI) / 2 + 0.7;
      const b = ((k + cuts[j + 1]!) * Math.PI) / 2 + 0.7;
      const mat = j === 0 ? "edge" : "white";
      face(m, mat, q(a, 0.24, 0.1), q(b, 0.24, 0.1), q(b, 0.4, 0.06), q(a, 0.4, 0.06), [nu, 0, nz]);
      face(m, mat, q(a, 0.24, 0.1), q(b, 0.24, 0.1), q(b, 0.4, 0.06), q(a, 0.4, 0.06), [-nu, 0, -nz]);
    }
  }
}

function drawPromenade(m: MeshBuilder): void {
  const inset = (d: number, u0: number, u1: number): P2[] => {
    const out: P2[] = [];
    for (const u of stations(UPPER, u0, u1)) out.push([u, Math.max(0.05, lerpTable(UPPER, u) - d)]);
    return out;
  };
  /** The line round an end of the deck: starboard towards the end, then back along port. */
  const round = (line: readonly P2[], fore: boolean): P2[] => {
    const s: P2[] = [];
    const p: P2[] = [];
    for (const q of line) { s.push([q[0], q[1]]); p.push([q[0], -q[1]]); }
    if (fore) p.reverse();
    else s.reverse();
    // walked with the outside of the ship on the left hand: port to starboard round the stern, starboard to port round the bow
    return fore ? [...s, ...p] : [...s, ...p];
  };
  m.scope("promenade rails", () => {
    railing(m, round(inset(0.1, 3.9, 19.4), false), upperY, 0.98, 1.35, 0.2);
    railing(m, round(inset(0.24, 45, 57.85), true), upperY, 0.98, 1.35, 0.2);
    for (const side of [1, -1]) {
      railing(m, [[27.3, side * 4.45], [29.7, side * 4.45]], upperY, 0.98, 1.2, 0);
      railing(m, [[31, side * 7.4], [30.05, side * 7.38], [30.05, side * 4.7]], (_u) => BOX_TOP, 0.95, 1.2, 0);
      railing(m, [[38.6, side * 7.4], [42.4, side * 7.32], [43.9, side * 7.05], [44.55, side * 6.1], [45, side * 4.4]], (_u) => BOX_TOP, 0.95, 1.2, 0);
    }
  });
  // benches along the rails with their backs outboard, and back to back along the middle
  m.scope("benches", () => {
    const along = (line: readonly P2[], flip: boolean): void => {
      let k = 0;
      let s = 0.1;
      while (k + 1 < line.length) {
        // the next bench: 2.05 m of the line from s metres past point k
        const walk = (d: number): P2 => {
          let i = k;
          let rest = s + d;
          while (i + 1 < line.length) {
            const l = Math.hypot(line[i + 1]![0] - line[i]![0], line[i + 1]![1] - line[i]![1]);
            if (rest <= l) return [line[i]![0] + ((line[i + 1]![0] - line[i]![0]) * rest) / l, line[i]![1] + ((line[i + 1]![1] - line[i]![1]) * rest) / l];
            rest -= l;
            i++;
          }
          return [NaN, NaN];
        };
        const a = walk(0);
        const b = walk(2.05);
        if (!Number.isFinite(b[0])) break;
        const y = upperY((a[0] + b[0]) / 2);
        if (flip) bench(m, b, a, y);
        else bench(m, a, b, y);
        s += 2.2;
        while (k + 1 < line.length) {
          const l = Math.hypot(line[k + 1]![0] - line[k]![0], line[k + 1]![1] - line[k]![1]);
          if (s < l) break;
          s -= l;
          k++;
        }
      }
    };
    along(round(inset(0.42, 4.5, 19), false), false);
    along(round(inset(0.62, 47.2, 57.2), true), true);
    for (const u of [7.6, 9.9, 12.2, 14.5]) for (const side of [1, -1]) {
      bench(m, side > 0 ? [u, 0.2] : [u + 2, -0.2], side > 0 ? [u + 2, 0.2] : [u, -0.2], upperY(u + 1));
      bench(m, side > 0 ? [u + 2, 2.1] : [u, -2.1], side > 0 ? [u, 2.1] : [u + 2, -2.1], upperY(u + 1));
    }
    for (const u of [48, 50.3, 52.6]) for (const side of [1, -1]) bench(m, side > 0 ? [u, 0.2] : [u + 2, -0.2], side > 0 ? [u + 2, 0.2] : [u, -0.2], upperY(u + 1));
    // the curved bench on the after deck
    for (const side of [1, -1]) {
      const pts: P2[] = [[1.5, 1.7], [3.2, 2.5], [5.2, 3]];
      for (let k = 0; k < 2; k++) {
        const a = pts[k]!;
        const b = pts[k + 1]!;
        if (side > 0) bench(m, b, a, 3.55);
        else bench(m, [a[0], -a[1]], [b[0], -b[1]], 3.55);
      }
    }
  });
  m.scope("lifebuoys", () => {
    for (const side of [1, -1]) {
      for (const u of [7, 10.6, 16.5, 48.1, 51.8, 56.1]) {
        const a = lerpTable(UPPER, u - 0.4);
        const b = lerpTable(UPPER, u + 0.4);
        const l = Math.hypot(0.8, b - a);
        lifebuoy(m, u, upperY(u) + 0.6, side * (lerpTable(UPPER, u) - (u > 40 ? 0.16 : 0.02)), -(b - a) / l, (side * 0.8) / l);
      }
      lifebuoy(m, 44.8, 4.95, side * 5.75, 1, 0);
      lifebuoy(m, 28.6, 6.3, side * 4.5, 0, side);
    }
  });
}

function drawAwning(m: MeshBuilder): void {
  // the canvas over the after promenade: a ridge, its eaves, the drooping after end
  const eave: Vec3[] = [at(3.9, 8.5, 0), at(5.4, 8.36, 2), at(6.9, 8.32, 3.3), at(8.6, 8.3, 4.45), at(14, 8.33, 4.62), at(28.6, 8.34, 4.62)];
  const ridge: Vec3[] = [at(5.2, 9.05, 0), at(5.2, 9.05, 0), at(5.2, 9.05, 0), at(8.6, 9.05, 0), at(14, 9.06, 0), at(28.6, 9.02, 0)];
  m.scope("awning", () => {
    for (const side of [1, -1]) {
      const s = (p: Vec3): Vec3 => [p[0], p[1], p[2] * side];
      const dn = (p: Vec3): Vec3 => [p[0], p[1] - 0.04, p[2] * side];
      for (let k = 0; k + 1 < eave.length; k++) {
        const a = eave[k]!;
        const b = eave[k + 1]!;
        const c = ridge[k + 1]!;
        const d = ridge[k]!;
        m.facets("canvas", [s(a), s(b), s(c)], [0, 1, 0]);
        m.facets("shade", [dn(a), dn(b), dn(c)], [0, -1, 0]);
        if (d[0] !== c[0]) {
          m.facets("canvas", [s(a), s(c), s(d)], [0, 1, 0]);
          m.facets("shade", [dn(a), dn(c), dn(d)], [0, -1, 0]);
        }
        face(m, "canvas", s(a), s(b), dn(b), dn(a), [a[0] < 0 && k < 2 ? -1 : 0, 0, side]);
      }
      const gable: Vec3[] = [s(eave[5]!), s(ridge[5]!), dn(ridge[5]!), s(eave[5]!), dn(ridge[5]!), dn(eave[5]!)];
      m.facets("canvas", gable, [1, 0, 0]);
      // the frame: posts from the rail to the eaves with their raking stays, rafters under the canvas
      for (const u of [6.6, 8.8, 11, 14, 17]) {
        const zr = side * (lerpTable(UPPER, u) - 0.12);
        const ze = side * (u < 8 ? 3.05 : 4.4);
        const ye = u < 8 ? 8.3 : 8.26;
        bar(m, "casing", at(u, upperY(u), zr), at(u, ye, ze), 0.03);
        bar(m, "casing", at(u, upperY(u) + 0.95, zr), at(u - 1.1, ye, ze * (u < 8 ? 0.8 : 1)), 0.018);
        bar(m, "casing", at(u, ye - 0.02, ze), at(u, 8.96, 0), 0.03);
      }
    }
    bar(m, "casing", at(5.25, 5.75, 0), at(5.25, 8.98, 0), 0.04, 6);
  });
}

function drawBoatDeck(m: MeshBuilder): void {
  m.scope("boat deck", () => {
    for (const side of [1, -1]) {
      // the lifeboat under its canvas, bow aft as she hangs, in two pairs of davits
      m.scope("lifeboat", () => {
        const st: ReadonlyArray<readonly [number, number, number, number]> = [[31.5, 0.05, 6.35, 6.62], [32.2, 0.5, 6.02, 6.5], [33.2, 0.8, 5.95, 6.44], [34.6, 0.88, 5.95, 6.44], [36, 0.74, 5.98, 6.52], [36.9, 0.44, 6.1, 6.66], [37.4, 0.06, 6.4, 6.82]];
        const zc = 6.55;
        const sec = (s: readonly [number, number, number, number]): Vec3[] => [
          at(s[0], s[3], side * zc - s[1]), at(s[0], s[2] + (s[3] - s[2]) * 0.35, side * zc - s[1] * 0.82), at(s[0], s[2], side * zc - s[1] * 0.2),
          at(s[0], s[2], side * zc + s[1] * 0.2), at(s[0], s[2] + (s[3] - s[2]) * 0.35, side * zc + s[1] * 0.82), at(s[0], s[3], side * zc + s[1]),
        ];
        for (let k = 0; k + 1 < st.length; k++) {
          const a = sec(st[k]!);
          const b = sec(st[k + 1]!);
          for (let j = 0; j < 5; j++) face(m, "white", a[j]!, a[j + 1]!, b[j + 1]!, b[j]!, [0, j === 2 ? -1 : -0.4, j < 2 ? -1 : j > 2 ? 1 : 0]);
          const ra = at(st[k]![0], st[k]![3] + st[k]![1] * 0.45, side * zc);
          const rb = at(st[k + 1]![0], st[k + 1]![3] + st[k + 1]![1] * 0.45, side * zc);
          // the cover hangs a little down the side
          for (const e of [[0, 1, -1], [5, 4, 1]] as const) {
            const dn = (g: Vec3, l: Vec3, w: number): Vec3 => [g[0], g[1] + (l[1] - g[1]) * w, g[2] + (l[2] - g[2]) * w + e[2] * 0.025];
            face(m, "canvas", dn(a[e[0]]!, a[e[1]]!, 0.6), dn(b[e[0]]!, b[e[1]]!, 0.6), dn(b[e[0]]!, b[e[1]]!, 0), dn(a[e[0]]!, a[e[1]]!, 0), [0, 0, e[2]]);
          }
          face(m, "canvas", a[0]!, b[0]!, rb, ra, [0, 1, -0.4]);
          face(m, "canvas", a[5]!, b[5]!, rb, ra, [0, 1, 0.4]);
        }
        for (const u of [33.1, 35.7]) m.box("timber", u - L / 2, side * zc, 0.3, 1, BOX_TOP - 0.02, 6.04);
      });
      m.scope("davits", () => {
        for (const d of [[38.1, 37.5], [31.3, 31.9]] as const) {
          m.rod("casing", at(d[0], BOX_TOP, side * 7.05), at(d[1], 8.72, side * 7.2), 0.065, 6, true);
          m.rod("casing", at(d[0], BOX_TOP, side * 5.6), at(d[1], 8.3, side * 7), 0.04, 5, false);
          bar(m, "rope", at(d[1], 8.65, side * 7.18), at(d[1] + (d[1] > 34 ? -0.5 : 0.4), 6.75, side * 6.6), 0.02);
        }
      });
      // the bridge wing on its posts with the docking box, the stair down to the box's roof
      m.scope("bridge wing", () => {
        m.box("white", 39.5 - L / 2, side * 5.4, 2.5, 3, ROOF - 0.14, ROOF - 0.03);
        m.cap("white", [[38.25 - L / 2, side > 0 ? 3.9 : -6.9], [38.25 - L / 2, side > 0 ? 6.9 : -3.9], [40.75 - L / 2, side > 0 ? 6.9 : -3.9], [40.75 - L / 2, side > 0 ? 3.9 : -6.9]], ROOF - 0.14, false);
        for (const u of [38.45, 40.55]) m.rod("white", at(u, BOX_TOP, side * 6.75), at(u, ROOF - 0.14, side * 6.75), 0.05, 6, false);
        m.box("white", 39.9 - L / 2, side * 6, 1, 1, ROOF - 0.03, 9.35);
        lifebuoy(m, 39.36, 8.8, side * 6, -1, 0);
        railing(m, [[38.3, side * 4], [38.3, side * 6.85], [39.8, side * 6.85]], (_u) => ROOF - 0.03, 0.95, 1.2, 0);
        railing(m, [[40.7, side * 6.4], [40.7, side * 4]], (_u) => ROOF - 0.03, 0.95, 1.2, 0);
        for (const z of [6.5, 7.05]) m.rod("casing", at(40.2, ROOF - 0.05, side * z), at(42.6, BOX_TOP, side * z), 0.045, 4, false);
        for (let k = 0; k < 9; k++) m.box("casing", 40.45 + k * 0.245 - L / 2, side * 6.775, 0.2, 0.52, ROOF - 0.32 - k * 0.25, ROOF - 0.29 - k * 0.25);
        bar(m, "black", at(40.3, ROOF + 0.85, side * 7.05), at(42.6, BOX_TOP + 0.95, side * 7.05), 0.025);
      });
      m.scope("deck lockers", () => {
        m.box("white", 40 - L / 2, side * 4.6, 0.9, 0.6, BOX_TOP - 0.02, 6.5);
        m.rod("white", at(38.9, BOX_TOP, side * 7), at(38.9, 6.35, side * 7), 0.2, 8, true);
        m.box("green", 42.9 - L / 2, side * 4.7, 0.5, 0.4, BOX_TOP - 0.02, 6.15);
      });
      // the ladder from the box's roof to the main deck, forward and aft of the box
      m.scope("ladders", () => {
        for (const e of [[44.72, 6.5], [29.72, 4.95]] as const) {
          for (const z of [0, 0.42]) bar(m, "black", at(e[0], 3.7, side * (e[1] + z)), at(e[0], 6.6, side * (e[1] + z)), 0.03);
          for (let k = 0; k < 8; k++) bar(m, "black", at(e[0], 3.4 + k * 0.3, side * e[1]), at(e[0], 3.4 + k * 0.3, side * (e[1] + 0.42)), 0.02);
        }
      });
    }
    // the railing round the bridge deck ahead of the wheelhouse
    m.scope("bridge deck rail", () => {
      const line: P2[] = [[40.7, 3.9], [43, 3.75], [45, 2.05], [45.4, 1.25]];
      const loop = outline(line);
      railing(m, loop.slice(0, 8), (_u) => ROOF, 0.95, 1.5, 0);
      m.box("white", 43.2 - L / 2, 0, 1.1, 1.3, ROOF - 0.01, 8.7);
    });
  });
}

/** The Swiss flag on its staff over the stern, hanging in folds. The real staff rakes 2.2 m aft of the hull; here it stands
 * steeper and further inboard, so the ship keeps her 63.5 m over all; the city's colours at the bow and the foremast. */
function drawFlags(m: MeshBuilder): void {
  m.scope("stern flag", () => {
    const foot = at(3.3, 3.4, 0);
    const head = at(2.2, 9.95, 0);
    m.rod("white", foot, head, 0.055, 6, true);
    // the flag's own square: s along the staff from the head, t out along the fly, which droops
    const cuts = [0, 0.19, 0.39, 0.61, 0.81, 1];
    const size = 3.1;
    const q = (s: number, t: number, off: number): Vec3 => {
      const u = 2.16 + s * size * 0.166 - t * size * 0.62;
      const y = 9.8 - s * size * 0.986 - t * size * 0.62;
      return at(u, y, Math.sin(t * 5.2 + s * 1.4) * 0.2 * t + off);
    };
    for (let i = 0; i < 5; i++) {
      for (let j = 0; j < 5; j++) {
        const cross = (i === 2 && j > 0 && j < 4) || (j === 2 && i > 0 && i < 4);
        for (const side of [1, -1]) {
          const o = side * 0.015;
          face(m, cross ? "white" : "flag", q(cuts[i]!, cuts[j]!, o), q(cuts[i + 1]!, cuts[j]!, o), q(cuts[i + 1]!, cuts[j + 1]!, o), q(cuts[i]!, cuts[j + 1]!, o), [0, 0, side]);
        }
      }
    }
  });
  const small = (u: number, y: number, w: number, h: number): void => {
    for (const side of [1, -1]) {
      const z = side * 0.012;
      face(m, "white", at(u, y, z), at(u - w * 0.5, y - 0.12, z), at(u - w * 0.5, y - h - 0.12, z), at(u, y - h, z), [0, 0, side]);
      face(m, "blue", at(u - w * 0.5, y - 0.12, z), at(u - w, y - 0.32, z), at(u - w, y - h - 0.32, z), at(u - w * 0.5, y - h - 0.12, z), [0, 0, side]);
    }
  };
  m.scope("bow staff", () => {
    m.rod("white", at(63.02, 5.3, 0), at(63.02, 11.1, 0), 0.07, 8, true);
    m.rod("white", at(63.02, 9.1, 0), at(63.02, 9.5, 0), 0.17, 8, true);
    small(62.95, 10.95, 0.9, 0.65);
  });
  m.scope("masthead flag", () => small(43.42, 22.3, 1.5, 0.95));
}

function drawRigging(m: MeshBuilder): void {
  m.scope("rigging", () => {
    const rope = (a: Vec3, b: Vec3): void => bar(m, "rope", a, b, 0.018);
    for (const side of [1, -1]) {
      for (const p of [[14.2, 4.5], [20.6, 4.35]] as const) {
        rope(at(16.05, 22.2, 0), at(p[0], p[0] < 19 ? 5.8 : ROOF, side * p[1]));
        rope(at(17.35, 15.3, 0), at(p[0] + 0.7, p[0] < 19 ? 5.8 : ROOF, side * p[1]));
      }
      rope(at(43.4, 23, 0), at(40.9, ROOF, side * 3.9));
      rope(at(43.4, 23, 0), at(45.3, 5.9, side * 4.4));
      rope(at(44.9, 15.2, 0), at(42.2, ROOF, side * 3.8));
      rope(at(44.9, 15.2, 0), at(46.2, 5.9, side * 4.3));
    }
    rope(at(43.4, 23, 0), at(62.4, 5.55, 0));
    rope(at(44.9, 15.2, 0), at(61.2, 5.15, 0));
    // the green masthead disc
    m.rod("green", at(44.75, 17.9, 0), at(45.05, 17.9, 0), 0.32, 10, true);
  });
}

// --- the builds ----------------------------------------------------------------------------------

export function stadtLuzern(): MeshBuilder {
  const m = worldShip(stadtLuzernSpec());
  const h = hullGeometry(FORM);
  m.scope("Stadt Luzern", () => {
    drawMainDeck(m, h);
    drawGilding(m);
    drawPaddleBoxes(m);
    drawLowerSaloon(m);
    drawUpperDeck(m);
    drawWheelhouse(m);
    drawFunnel(m);
    drawCowls(m);
    drawPromenade(m);
    drawAwning(m);
    drawBoatDeck(m);
    drawFlags(m);
    drawRigging(m);
  });
  return m;
}

/** The distant model: the hull, the boxes, the houses, the awning, the raked funnel and the masts. */
export function stadtLuzernLod(): MeshBuilder {
  const items: Item[] = [
    { k: "box", u: [30, 44.6], z: [-7.5, 7.5], y: [2.7, 5.75], mat: "house" },
    { k: "box", u: [7.5, 54.5], z: [-4.1, 4.1], y: [3, 5.95], mat: "house" },
    { k: "box", u: [19.4, 45], z: [-4, 4], y: [5.9, 8.2], mat: "house" },
    { k: "box", u: [36.1, 39.4], z: [-1.45, 1.45], y: [8.2, 10.7], mat: "house" },
  ];
  const m = shipLod({ kind: "passenger", hull: FORM, livery: LIVERY, items }, 83);
  m.scope("awning", () => {
    const line: Vec3[] = [at(4.6, 8.5, -3.6), at(4.6, 8.5, 3.6), at(19.3, 8.6, 4.4), at(19.3, 8.6, -4.4)];
    lodPolygon(m, "canvas", line, [0, 1, 0]);
    lodPolygon(m, "shade", line.map((p): Vec3 => [p[0], p[1] - 0.05, p[2]]), [0, -1, 0]);
  });
  // the funnel, three-sided, raked, with its black top
  m.scope("funnel", () => {
    const ring = (y: number): Vec3[] => ([[1.25, 0], [-0.75, 1], [-0.75, -1]] as const).map((p): Vec3 => at(31.55 - (y - 8.3) * 0.14 + p[0], y + p[0] * 0.14, p[1]));
    const [a, b, c] = [ring(8), ring(13.4), ring(14.9)] as const;
    for (const s of [[a, b, "house"], [b, c, "black"]] as const) {
      for (let k = 0; k < 3; k++) {
        const j = (k + 1) % 3;
        lodPolygon(m, s[2], [s[0][k]!, s[0][j]!, s[1][j]!, s[1][k]!], k === 1 ? [-1, 0, 0] : [0.5, 0, k === 0 ? 1 : -1]);
      }
    }
    lodPolygon(m, "black", c, [0, 1, 0]);
  });
  return m;
}
