// The cable layer: CS Cable Innovator (IMO 9101132, Kvaerner Masa, 1995), 145.5 x 24 m, in her red livery with the white
// strake (assets/ship-cable-layer/). The ship carries no name, port, number or mark of a company.
//
// Metres from the stern (u), over the keel (y) and to starboard (z). Measured by one fit of eleven photographs (cameras and 23
// shared points; the length and the beam given), good to about 0.4 m; the draught is the design's 7.5 m, to the paint's edge:
//   the red ends level at y 14.5, the white strake over it at 17.1, notched along the sides (floor 16.2) and stepped aft
//   of u 52 (tops at 17.2, 18.5 and 18.8); at u 15.6 it ends in a slanted step over the low stern deck,
//   whose red rim is at 13.2 with corners rounded over 4 m; stem at u 137.2 on the waterline, 143.3 at 14.5, 145.5 at 17.1;
//   three chutes 4 m wide each, u 4.4 - 9.4, upright aft and rounding under the stern to y 7.7;
//   house: side walls at z 10, decks at 18.9 (forward to u 122.5), 21.6 (to 109), 24; window rows at y 17.5, 20.1, 22.9;
//   the bridge across the ship at u 67.5 - 71.8, eaves at z 13, y 27.1, roof 28.3, a second one facing aft at u 50.5 - 54;
//   two casings u 55 - 58.5, z 6.9 - 9.8, y 18.9 - 32.4, dark over a white line at 24 and light under it, pipes to 34.6;
//   lattice mast u 52.3, top 39.6; radar posts u 62, platform 31.6; lifeboats u 97.5, z 11.1, y 21.7; foremast u 139.2, top 27.2;
//   side door u 59.5 - 62.5, y 9.6 - 12; portholes at y 11, u 63 - 109; anchor pockets u 129 - 133, y 8.8 - 12.8;
//   A-frame folded forward, its feet at u 7.2, z 6.7, its beam at u 17.8, y 17.5.

import type { MeshBuilder, Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { lodStack } from "./lodAir.ts";
import { lerpTable, shipLod, worldShip, type HullForm, type HullSection, type Item, type ShipSpec } from "./hullKit.ts";

type Table = ReadonlyArray<readonly [number, number]>;

const L = 145.5;
const HB = 12;
const DRAFT = 7.5;
/** The red's level upper edge, the white strake's top, the weather deck and the stern's low deck with its rim. */
const PAINT = 14.5;
const RIM = 17.1;
const DECK = 15.9;
const LOW = 12.2;
const LOW_RIM = 13.2;
/** Where the white strake ends over the stern deck. */
const STEP = 15.6;
/** The house's decks. */
const D2 = 18.9;
const D3 = 21.6;
const D4 = 24;
const EAVES = 27.1;
const ROOF = 28.3;

/**
 * The fit puts the chutes' after faces at u 4.4 with the stem's head held at 145.5, its scale along the ship being its least
 * certain figure: every u of this module is the fit's, stretched by 3 % here to the published length. X is a metre of the
 * model, U its inverse, K the same place in the hull kit's metres from the stern.
 */
const AFT = 4.4;
const X = (u: number): number => ((u - AFT) * L) / (L - AFT) - L / 2;
const U = (x: number): number => ((x + L / 2) * (L - AFT)) / L + AFT;
const K = (u: number): number => X(u) + L / 2;
const at = (u: number, y: number, z: number): Vec3 => [X(u), y, z];
const spread = (a: number, b: number, n: number): number[] => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / Math.max(1, n - 1));

// --- triangles ---------------------------------------------------------------------

/** Triangles in their own winding, drawn as few source-tree leaves. */
class Skin {
  private readonly p: Vec3[] = [];
  private readonly n: Vec3[] = [];
  tri(a: Vec3, b: Vec3, c: Vec3): void {
    const u: Vec3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const v: Vec3 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const w: Vec3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const len = Math.hypot(w[0], w[1], w[2]);
    if (len < 1e-7) return;
    this.p.push(a, b, c);
    this.n.push([w[0] / len, w[1] / len, w[2] / len]);
  }
  /** a, b, c, d in order round the quad; `flip` turns it over. */
  quad(a: Vec3, b: Vec3, c: Vec3, d: Vec3, flip = false): void {
    if (flip) {
      this.tri(a, c, b);
      this.tri(a, d, c);
    } else {
      this.tri(a, b, c);
      this.tri(a, c, d);
    }
  }
  draw(m: MeshBuilder, mat: string): void {
    // one leaf per main direction: every triangle under the axis it looks along most
    const dirs: Vec3[] = [[0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0]];
    const side = this.n.map((n) => {
      let best = 0;
      let top = -2;
      dirs.forEach((e, k) => {
        const v = n[0] * e[0] + n[1] * e[1] + n[2] * e[2];
        if (v > top + 1e-9) { top = v; best = k; }
      });
      return best;
    });
    dirs.forEach((d, k) => {
      const pts: Vec3[] = [];
      side.forEach((b, i) => {
        if (b === k) pts.push(this.p[i * 3]!, this.p[i * 3 + 1]!, this.p[i * 3 + 2]!);
      });
      if (pts.length) m.facets(mat, pts, d);
    });
  }
}

/** A closed box, underside included: u, y, z spans. */
function solid(m: MeshBuilder, mat: string, u0: number, u1: number, y0: number, y1: number, z0: number, z1: number): void {
  m.sweep(mat, "x", [[z0, y0], [z1, y0], [z1, y1], [z0, y1]], X(u0), [[z0, y0], [z1, y0], [z1, y1], [z0, y1]], X(u1));
}

/** A box standing on something: no underside. */
function block(m: MeshBuilder, mat: string, u0: number, u1: number, y0: number, y1: number, z0: number, z1: number, top = true): void {
  m.box(mat, X((u0 + u1) / 2), (z0 + z1) / 2, u1 - u0, z1 - z0, y0, y1, 0, top);
}

function bar(m: MeshBuilder, mat: string, a: Vec3, b: Vec3, r: number, n = 5, ends = false): void {
  m.rod(mat, at(a[0], a[1], a[2]), at(b[0], b[1], b[2]), r, n, ends);
}

/** An upright post, r0 at its foot and r1 at its head. */
function post(m: MeshBuilder, mat: string, u: number, z: number, y0: number, y1: number, r0: number, r1 = r0, n = 8, top = true): void {
  const ring = (r: number): Ring => Array.from({ length: n }, (_, k): [number, number] => {
    const a = -((k + 0.5) / n) * Math.PI * 2;
    return [X(u) + Math.cos(a) * r, z + Math.sin(a) * r];
  });
  m.loft(mat, ring(r0), y0, ring(r1), y1, top);
}

/** A railing along a line of (u, z) at height y: two bars seen from both sides, posts at every point and `pitch` between. */
function rail(m: MeshBuilder, line: ReadonlyArray<readonly [number, number]>, y: number, mat = "house", h = 1.05, pitch = 2.6): void {
  const skin = new Skin();
  for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i]!;
    const b = line[i + 1]!;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const nu = (-(b[1] - a[1]) / len) * 0.04;
    const nz = ((b[0] - a[0]) / len) * 0.04;
    for (const v of [h, h * 0.52]) {
      for (const s of [1, -1]) {
        const p = (q: readonly [number, number], dy: number): Vec3 => at(q[0] + nu * s, y + v + dy, q[1] + nz * s);
        skin.quad(p(a, -0.07), p(b, -0.07), p(b, 0), p(a, 0), s < 0);
      }
    }
    const n = Math.max(1, Math.round(len / pitch));
    for (let k = i === 0 ? 0 : 1; k <= n; k++) {
      const pu = a[0] + ((b[0] - a[0]) * k) / n;
      const pz = a[1] + ((b[1] - a[1]) * k) / n;
      block(m, mat, pu - 0.03, pu + 0.03, y - 0.02, y + h - 0.02, pz - 0.03, pz + 0.03, false);
    }
  }
  skin.draw(m, mat);
}

/** A flat pane facing +u, -u (`face` 1, -1) at u, or +z, -z (2, -2) at z = p: centre a, y, width w, height h. */
function pane(skin: Skin, face: number, p: number, a: number, y: number, w: number, h: number): void {
  const q = (da: number, dy: number): Vec3 => (Math.abs(face) === 1 ? at(p, y + dy * h / 2, a + (da * w) / 2) : at(a + (da * w) / 2, y + (dy * h) / 2, p));
  skin.quad(q(-1, -1), q(1, -1), q(1, 1), q(-1, 1), face === 1 || face === -2);
}

/** A small boat's hull along the ship: centre, length, half-width and half-height. */
function spindle(m: MeshBuilder, mat: string, u: number, y: number, z: number, len: number, rz: number, ry: number): void {
  const st: Array<[number, number]> = [[-0.5, 0.3], [-0.38, 0.85], [0, 1], [0.32, 0.85], [0.5, 0.12]];
  const ring = (f: number): Ring => Array.from({ length: 8 }, (_, k): [number, number] => [z + Math.cos((k / 8) * Math.PI * 2) * rz * f, y + Math.sin((k / 8) * Math.PI * 2) * ry * f]);
  for (let i = 0; i + 1 < st.length; i++) {
    const a = st[i]!;
    const b = st[i + 1]!;
    m.sweep(mat, "x", ring(a[1]), X(u) + a[0] * len, ring(b[1]), X(u) + b[0] * len, i === 0 || i + 2 === st.length);
  }
}

function dome(m: MeshBuilder, u: number, z: number, y: number, r: number): void {
  const n = 10;
  const ring = (f: number): Ring => Array.from({ length: n }, (_, k): [number, number] => {
    const a = -(k / n) * Math.PI * 2;
    return [X(u) + Math.cos(a) * r * f, z + Math.sin(a) * r * f];
  });
  m.loft("white", ring(0.62), y - r * 0.85, ring(1), y - r * 0.1, false);
  m.loft("white", ring(1), y - r * 0.1, ring(0.78), y + r * 0.6, false);
  m.loft("white", ring(0.78), y + r * 0.6, ring(0.2), y + r, true);
}


// --- the hull ----------------------------------------------------------------------

/** The stem's line and, by height, where the bow's waterlines leave the full beam and how full they are. */
const STEM: Table = [[0, 131], [2, 135], [DRAFT, 137.2], [PAINT, 143.3], [RIM, L]];
const FORE: Table = [[0, 90], [DRAFT, 98], [PAINT, 103]];
const FORE_POWER: Table = [[0, 1.9], [DRAFT, 2.4], [PAINT, 2.6]];
/** The stern: the deck's half-breadth round its corners, the bottom rising aft, the height over which the bilge rounds, the bottom's half-breadth. */
const CORNER: Table = [[5, 8.8], [5.4, 10], [6.2, 11], [7.5, 11.7], [9.5, HB]];
const rise = (u: number): number => 11 * Math.pow(Math.max(0, 54 - u) / 49, 1.8);
const bilge = (u: number): number => 1.9 + 5.6 * Math.exp(-Math.pow((u - 29) / 13, 2));
const foot = (u: number): number => {
  const t = Math.min(1, Math.max(0, (u - 22) / 36));
  return 0.02 + 10.18 * t * t * (3 - 2 * t);
};
/** The keel's height: the bottom's rise aft (the skeg is drawn apart), then the stem. */
const KEEL: Table = [...[5, 5.4, 6.2, 7.5, 9.5, 12, 15, 18, 21, 24, 28, 32, 37, 42, 47, 54].map((u): readonly [number, number] => [u, rise(u)]), [131, 0], [135, 2], [137.2, DRAFT], [143.3, PAINT]];

function breadth(u: number, y: number): number {
  if (u < 58) {
    const low = rise(u);
    const b = foot(u);
    if (y <= low) return b;
    const s = Math.min(1, (y - low) / bilge(u));
    return b + (lerpTable(CORNER, u) - b) * Math.pow(1 - Math.pow(1 - s, 2), 0.6);
  }
  const s = Math.min(1, y / 1.9);
  const full = 10.2 + (HB - 10.2) * Math.sqrt(1 - Math.pow(1 - s, 2));
  const u0 = lerpTable(FORE, y);
  if (u <= u0) return full;
  const t = (u - u0) / (lerpTable(STEM, y) - u0);
  return t >= 1 ? 0 : full * Math.pow(1 - Math.pow(t, lerpTable(FORE_POWER, y)), 0.8);
}

/** The bow's columns, as fractions from the full beam to the stem. */
const COLUMNS = [0, 0.16, 0.3, 0.42, 0.53, 0.63, 0.72, 0.8, 0.87, 0.925, 0.965, 0.99, 1];
const STATIONS = [5, 5.4, 6.2, 7.5, 9.5, 12, 15, STEP - 0.3, STEP + 0.3, 16.5, 18, 21, 24, 28, 32, 37, 42, 47, 52, 58, 80, ...COLUMNS.map((t) => 103 + (143.3 - 103) * t)];
const HEIGHTS = [0.4, 1, 1.9, 3, 4.5, 6, DRAFT, 9, 10.5, 11.3, 12, 12.7, 13.5, PAINT];

function sections(): HullSection[] {
  return STATIONS.map((u): HullSection => {
    const k = lerpTable(KEEL, u);
    const half: Array<readonly [number, number]> = [[Math.min(k, PAINT - 0.01), k > PAINT - 0.02 ? 0 : breadth(u, k)]];
    for (const y of HEIGHTS) if (y > k + 0.02) half.push([y, breadth(u, y)]);
    if (half.length === 1) half.push([PAINT, 0]);
    return { u: K(u), half };
  });
}

const HULL: HullForm = {
  length: L, beam: HB * 2, depth: PAINT, draft: DRAFT, bow: "bulbous", stern: "transom", section: "round", entry: 0.29, run: 0.1, boot: 0, fine: true,
  poop: [K(STEP - 0.3), LOW - PAINT], screws: 1,
  // the kit hangs the rudder and the screw by it: under the skeg's end, not under the chutes
  counter: [K(16.4), 7.5, 11],
  lines: {
    keel: KEEL.map(([u, y]): readonly [number, number] => [K(u), y]), sections: sections(), stations: STATIONS.map((u) => K(u)), cuts: [0.12, 0.26, 0.42, 0.62, 0.8],
    // only the bulb's back shows over the water in the photographs: its length is a guess
    bulb: [[126, 1.4, 2], [133, 1.9, 2.5], [137.5, 1.7, 2.2], [139.6, 1, 1.3], [140.4, 0.03, 0.03]],
    bulbY: 4.2,
  },
};

/** The white strake's top along each side aft of the bow: from u on, the height (measured to starboard and to port). */
const TOPS_S: Table = [[STEP, 16.3], [18.6, 18.5], [19.9, 16.3], [27.5, 18.4], [29.5, 16.3], [33, 18.8], [37.6, 17.2], [39, 18.3], [40.6, 17.2], [51.8, 16.2], [62.9, RIM], [71.8, 16.3], [73.4, RIM], [77.1, 16.3], [85, RIM], [103, RIM]];
const TOPS_P: Table = [[STEP, 16.3], [17, 18.5], [18.3, 16.3], [32, 18.9], [37.6, 16.3], [47.1, 18.5], [51.6, 16.2], [62.9, RIM], [71.8, 16.3], [73.4, RIM], [77.1, 16.3], [85, RIM], [103, RIM]];

function drawStrake(m: MeshBuilder): void {
  const out = new Skin();
  const inn = new Skin();
  const deck = new Skin();
  const T = 0.16;
  for (const s of [1, -1]) {
    const tops = s > 0 ? TOPS_S : TOPS_P;
    const p = (u: number, y: number, off = 0): Vec3 => at(u, y, s * (HB - off));
    // the slanted end over the stern deck
    out.quad(p(STEP - 0.3, PAINT), p(STEP, PAINT), p(STEP, 16.3), p(STEP - 1.3, 16.3), s < 0);
    inn.quad(p(STEP - 0.3, PAINT, T), p(STEP, PAINT, T), p(STEP, 16.3, T), p(STEP - 1.3, 16.3, T), s > 0);
    out.quad(p(STEP - 0.3, PAINT), p(STEP - 1.3, 16.3), p(STEP - 1.3, 16.3, T), p(STEP - 0.3, PAINT, T), s < 0);
    out.quad(p(STEP - 1.3, 16.3), p(STEP, 16.3), p(STEP, 16.3, T), p(STEP - 1.3, 16.3, T), s < 0);
    for (let i = 0; i + 1 < tops.length; i++) {
      const [u, y] = tops[i]!;
      const [v, next] = tops[i + 1]!;
      out.quad(p(u, PAINT), p(v, PAINT), p(v, y), p(u, y), s < 0);
      inn.quad(p(u, DECK - 0.05, T), p(v, DECK - 0.05, T), p(v, y, T), p(u, y, T), s > 0);
      out.quad(p(u, y), p(v, y), p(v, y, T), p(u, y, T), s < 0);
      if (Math.abs(next - y) > 0.01) out.quad(p(v, y), p(v, next), p(v, next, T), p(v, y, T), next > y ? s < 0 : s > 0);
    }
    // the flared bow, its bulwark carried on from the side
    const q = (t: number, y: number, off = 0): Vec3 => {
      const u = 103 + (lerpTable(STEM, y) - 103) * t;
      return at(u - (t > 0.8 ? off * 0.7 : 0), y, s * Math.max(0, breadth(u, y) - off));
    };
    const rows = [PAINT, 15.4, 16.3, RIM];
    for (let i = 0; i + 1 < COLUMNS.length; i++) {
      const [a, b] = [COLUMNS[i]!, COLUMNS[i + 1]!];
      for (let j = 0; j + 1 < rows.length; j++) out.quad(q(a, rows[j]!), q(b, rows[j]!), q(b, rows[j + 1]!), q(a, rows[j + 1]!), s < 0);
      inn.quad(q(a, DECK - 0.05, 0.2), q(b, DECK - 0.05, 0.2), q(b, RIM, 0.2), q(a, RIM, 0.2), s > 0);
      out.quad(q(a, RIM), q(b, RIM), q(b, RIM, 0.2), q(a, RIM, 0.2), s < 0);
      if (s > 0) {
        const e = (t: number, k: number): Vec3 => { const v = q(t, DECK, 0.1); return [v[0], v[1], v[2] * k]; };
        deck.quad(e(a, 1), e(b, 1), e(b, -1), e(a, -1));
      }
    }
  }
  deck.quad(at(STEP, DECK, HB - 0.1), at(103, DECK, HB - 0.1), at(103, DECK, -HB + 0.1), at(STEP, DECK, -HB + 0.1));
  out.draw(m, "stripe");
  inn.draw(m, "house");
  deck.draw(m, "deck");
  // the bulkhead over the stern deck, open in the middle where the cable runs aft
  block(m, "shade", STEP, STEP + 0.2, LOW - 0.05, DECK - 0.02, -HB + 0.2, HB - 0.2, false);
}

/** The mooring holes, the doors, the lights, the anchors in their pockets and the marks on the ship's sides. */
function drawSides(m: MeshBuilder): void {
  for (const s of [1, -1]) {
    m.scope(s > 0 ? "side S" : "side P", () => {
      const dark = new Skin();
      const white = new Skin();
      const red = new Skin();
      const p = (u: number, y: number, off = 0.05): Vec3 => at(u, y, s * (breadth(u, y) + off));
      const patch = (k: Skin, u0: number, u1: number, y0: number, y1: number, off = 0.05): void => k.quad(p(u0, y0, off), p(u1, y0, off), p(u1, y1, off), p(u0, y1, off), s < 0);
      const oval = (k: Skin, u: number, y: number, r: number, h: number, off: number, n = 8): void => {
        const v = Array.from({ length: n }, (_, i): Vec3 => { const a = ((i + 0.5) / n) * Math.PI * 2; return p(u + Math.cos(a) * r, y + Math.sin(a) * h, off); });
        for (let i = 1; i + 1 < n; i++) k.tri(v[0]!, v[s > 0 ? i : i + 1]!, v[s > 0 ? i + 1 : i]!);
      };
      for (const u of spread(63.7, 108.6, 20)) oval(dark, u, 11, 0.24, 0.24, 0.05, 6);
      // the side door, its white threshold in the dark
      patch(dark, 59.5, 62.5, 9.6, 12);
      patch(white, 60.4, 61.9, 9.6, 11, 0.09);
      for (const u of [26.5, 29]) oval(dark, u, 12.3, 0.32, 0.32, 0.05, 6);
      for (const u of [8.6, 13.4]) oval(dark, u, 12.6, 0.4, 0.26, 0.05, 6);
      // the bow's mooring holes in their white collars, the two square leads
      for (const u of [115.5, 124.5, 134.2, 142]) {
        oval(white, u, 16.3, 0.55, 0.42, 0.07);
        oval(dark, u, 16.3, 0.34, 0.25, 0.12, 6);
      }
      for (const u of [127.6, 132.6]) patch(dark, u - 0.4, u + 0.4, 15.9, 16.7, 0.07);
      // the anchor's pocket: a leaning opening, its red floor lit at the foot
      const pk = (u: number, y: number, off = 0.05): Vec3 => p(u, y, off);
      dark.quad(pk(129.1, 10.4), pk(131.8, 10.4), pk(131.8, 12.8), pk(128.8, 12.8), s < 0);
      red.quad(pk(129.3, 8.7), pk(131.8, 8.7), pk(131.8, 10.4), pk(129.1, 10.4), s < 0);
      // draught marks, thruster signs and the bulb's
      for (const u of [40.4, 73.5]) for (let y = 4.4; y < 8.8; y += 0.5) patch(white, u - 0.11, u + 0.11, y, y + 0.2, 0.05);
      for (let y = 5.6; y < 7.4; y += 0.45) patch(white, lerpTable(STEM, y) - 1.5, lerpTable(STEM, y) - 1.3, y, y + 0.18, 0.05);
      patch(white, 73.4, 73.6, 9.9, 10.9);
      const sign = (u: number, y: number): void => {
        const r = 0.62;
        const n = 10;
        const c = (a: number, f: number): Vec3 => p(u + Math.cos(a) * r * f, y + Math.sin(a) * r * f, 0.06);
        for (let i = 0; i < n; i++) {
          const [a, b] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2];
          white.quad(c(a, 0.76), c(a, 1), c(b, 1), c(b, 0.76), s < 0);
        }
        for (const k of [1, -1]) {
          const w = 0.06 * k;
          white.quad(p(u - 0.32 + w, y - 0.32 * k - 0.06, 0.08), p(u - 0.32 - w, y - 0.32 * k + 0.06, 0.08), p(u + 0.32 - w, y + 0.32 * k + 0.06, 0.08), p(u + 0.32 + w, y + 0.32 * k - 0.06, 0.08), s > 0);
        }
      };
      for (const u of [121.8, 128.9]) sign(u, 8.25);
      for (const u of [31, 33.8]) sign(u, 9.3);
      patch(white, 133.2, 134.4, 8.3, 8.5);
      patch(white, 134.2, 134.4, 8.5, 9);
      dark.draw(m, "black");
      white.draw(m, "white");
      red.draw(m, "pocket");
      // the anchor's shank and flukes at the pocket's head
      const f = p(130.7, 11.7, 0.1);
      const a: Vec3 = [U(f[0]), f[1], f[2]];
      bar(m, "steel", [a[0] - 1, a[1], a[2] + s * 0.02], [a[0] + 1, a[1], a[2] - s * 0.75], 0.26, 5, true);
      bar(m, "steel", [a[0], a[1] + 0.8, a[2] + s * 0.1], [a[0], a[1], a[2] - s * 0.3], 0.18, 5, true);
    });
  }
}

/** A mirrored pair of z limits. */
const mir = (s: number, a: number, b: number): [number, number] => (s > 0 ? [a, b] : [-b, -a]);

// --- the stern ---------------------------------------------------------------------

/** One chute from the side: level from the deck, upright aft, rounding forward under the stern into the hull. */
const CHUTE: Table = [[10.2, 10], [9.4, 13.35], [5.3, 13.35], [4.65, 13], [AFT, 12.2], [AFT, 11], [4.75, 9.75], [5.5, 8.6], [6.6, 7.85], [7.8, 7.7], [8.8, 8.3], [9.6, 9.3]];

function drawStern(m: MeshBuilder): void {
  m.scope("cable chutes", () => {
    const c: [number, number] = [7.8, 11];
    const skin = new Skin();
    const E = 0.75;
    for (const z of [-4, 0, 4]) {
      const slices: Array<[number, number]> = [[z - 2, 0.75], [z - 2 + E * 0.3, 0.28], [z - 2 + E, 0], [z + 2 - E, 0], [z + 2 - E * 0.3, 0.28], [z + 2, 0.75]];
      const p = (i: number, k: number): Vec3 => {
        const [u, y] = CHUTE[k % CHUTE.length]!;
        const d = Math.hypot(u - c[0], y - c[1]);
        const g = 1 - slices[i]![1] / d;
        return at(c[0] + (u - c[0]) * g, c[1] + (y - c[1]) * g, slices[i]![0]);
      };
      for (let i = 0; i + 1 < slices.length; i++) for (let k = 1; k + 1 < CHUTE.length; k++) skin.quad(p(i, k), p(i, k + 1), p(i + 1, k + 1), p(i + 1, k));
      // the outer sides stand free of the hull
      if (z < 0) for (let k = 1; k + 1 < CHUTE.length; k++) skin.tri(p(0, 0), p(0, k + 1), p(0, k));
      if (z > 0) for (let k = 1; k + 1 < CHUTE.length; k++) skin.tri(p(5, 0), p(5, k), p(5, k + 1));
    }
    skin.draw(m, "hull");
    // the cable's troughs over the stern deck into the chutes
    for (const z of [-4, 0, 4]) {
      solid(m, "steel", 9.3, 15.5, 12.9, 13.1, z - 1.2, z + 1.2);
      for (const k of [-1.2, 1.2]) solid(m, "house", 5.8, 15.5, 13.33, 13.8, z + k - 0.08, z + k + 0.08);
      for (const u of [10.8, 14]) block(m, "gear", u - 0.15, u + 0.15, LOW - 0.05, 12.95, z - 1, z + 1, false);
      bar(m, "steel", [9.9, 13.85, z - 0.3], [9.9, 13.85, z + 0.3], 0.85, 14, true);
    }
    // the skeg, down to the screw
    m.slab("bottom", [at(17.4, 6.8, -0.35), at(18, 1.6, -0.35), at(23, 0.3, -0.35), at(31, 0.02, -0.35), at(44, 0.02, -0.35), at(44, 0.8, -0.35), at(36, 2.4, -0.35), at(27, 4.8, -0.35)], [0, 0, 0.7]);
  });
  m.scope("stern rim", () => {
    // the low deck's bulwark round the corners to the chutes
    const path: Array<[number, number]> = [[STEP - 0.3, HB], [9.5, HB], [7.5, 11.7], [6.2, 11], [5.4, 10], [5, 8.8], [5, 6]];
    const inner: Array<[number, number]> = [[STEP - 0.3, HB - 0.2], [9.55, HB - 0.2], [7.6, 11.5], [6.4, 10.85], [5.6, 9.9], [5.2, 8.75], [5.2, 6]];
    const out = new Skin();
    const inn = new Skin();
    for (const s of [1, -1]) {
      for (let i = 0; i + 1 < path.length; i++) {
        const [a, b, c, d] = [path[i]!, path[i + 1]!, inner[i]!, inner[i + 1]!];
        // the plating closes a little lower than the rim's own line at the corners
        const v = (q: [number, number], y: number, off = 0): Vec3 => at(q[0], y, s * (y < LOW_RIM && q[1] > 7 ? breadth(q[0], LOW) - off : q[1]));
        out.quad(v(b, LOW), v(a, LOW), v(a, LOW_RIM), v(b, LOW_RIM), s < 0);
        inn.quad(v(d, LOW - 0.05, 0.55), v(c, LOW - 0.05, 0.55), v(c, LOW_RIM), v(d, LOW_RIM), s > 0);
        inn.quad(v(a, LOW_RIM), v(b, LOW_RIM), v(d, LOW_RIM), v(c, LOW_RIM), s > 0);
      }
      // the red end of the side under the white step
      const e = (u: number, y: number, z = HB): Vec3 => at(u, y, s * z);
      out.quad(e(STEP - 0.9, LOW_RIM), e(STEP - 0.3, LOW_RIM), e(STEP - 0.3, PAINT), e(STEP - 0.45, PAINT), s < 0);
      out.quad(e(STEP - 0.3, LOW), e(STEP - 0.3, LOW), e(STEP + 0.3, PAINT), e(STEP - 0.3, PAINT), s < 0);
      inn.quad(e(STEP - 0.9, LOW_RIM, HB - 0.2), e(STEP - 0.3, LOW_RIM, HB - 0.2), e(STEP - 0.3, PAINT, HB - 0.2), e(STEP - 0.45, PAINT, HB - 0.2), s > 0);
    }
    out.draw(m, "hull");
    inn.draw(m, "stripe");
  });
  m.scope("A-frame", () => {
    for (const s of [1, -1]) {
      const z = s * 6.7;
      // the leg, a deep box folded forward, its foot between two cheeks
      m.slab("crane", [at(6.6, 13, z - 0.55), at(7.4, 12.6, z - 0.55), at(12.3, 14.4, z - 0.55), at(18.3, 16.6, z - 0.55), at(18.9, 17.4, z - 0.55), at(18.4, 18.4, z - 0.55), at(17.4, 18.5, z - 0.55), at(11.6, 16.3, z - 0.55), at(6.7, 14.2, z - 0.55)], [0, 0, 1.1]);
      for (const k of [-0.85, 0.85]) block(m, "crane", 6.2, 7.8, LOW - 0.05, 14, z + k - 0.18, z + k + 0.18);
      // the knee outboard of it: its post, its brace forward to the deck, the ram out to the leg
      const zk = s * 8.3;
      m.slab("crane", [at(5.6, LOW - 0.02, zk - 0.3), at(7, LOW - 0.02, zk - 0.3), at(6.6, 16.6, zk - 0.3), at(5.5, 16.6, zk - 0.3)], [0, 0, 0.6]);
      m.slab("crane", [at(6.5, 16.3, zk - 0.22), at(6.6, 15.2, zk - 0.22), at(10.1, LOW - 0.02, zk - 0.22), at(11.2, LOW - 0.02, zk - 0.22)], [0, 0, 0.44]);
      bar(m, "ram", [6, 16.3, zk], [10.6, 16.6, s * 7.9], 0.4, 8, true);
      bar(m, "steel", [10.5, 16.6, s * 7.9], [14.4, 16.9, s * 7.2], 0.2, 6);
      bar(m, "crane", [14.4, 16.6, s * 7], [14.4, 16.6, s * 7.7], 0.45, 8, true);
      bar(m, "black", [6, 16.2, zk + s * 0.35], [6.4, 13, zk + s * 0.42], 0.08, 4);
    }
    // the head beam, a drum of pipe with its hoses' bands
    bar(m, "crane", [17.9, 17.5, -6.5], [17.9, 17.5, 6.5], 0.85, 12);
    for (const z of [-4.2, -0.6, 3.4]) bar(m, "steel", [17.9, 17.5, z - 0.2], [17.9, 17.5, z + 0.2], 1, 12, true);
    for (const z of [-5.8, 5.8]) bar(m, "ram", [17.9, 17.5, z - 0.3], [17.9, 17.5, z + 0.3], 0.95, 12, true);
    bar(m, "black", [17.5, 18.45, -5.6], [17.5, 18.45, 5.6], 0.12, 5);
  });
  m.scope("stern deck", () => {
    // tugger winches, bollards, the docking head's store, cable gear
    for (const [u, z] of [[12.4, 5.6], [12.6, -5.4]] as Array<[number, number]>) winch(m, "gear", u, z, LOW, 0.62);
    for (const s of [1, -1]) {
      for (const u of [7.8, 8.7]) post(m, "gear", u, s * 10.2, LOW - 0.05, LOW + 0.75, 0.24, 0.24, 8);
      block(m, "house", 10.6, 12.6, LOW - 0.05, 14, s * 10.6 - 0.8, s * 10.6 + 0.8);
      // dark openings under the deck's end, the pillar of the platform over them
      post(m, "house", 13.8, s * 9.8, LOW - 0.05, 15.8, 0.55, 0.55, 10, false);
    }
    bar(m, "mast", [5.8, LOW, 7.4], [4.6, 18.4, 7.4], 0.06, 4);
  });
  m.scope("crane platforms", () => {
    for (const s of [1, -1]) {
      const [a, b] = mir(s, 8.4, HB - 0.02);
      solid(m, "house", STEP - 2.9, STEP, 15.7, 16.24, a, b);
      rail(m, [[STEP, s * 8.5], [STEP - 2.8, s * 8.5], [STEP - 2.8, s * 11.85], [18, s * 11.85]], 16.24, "yellow", 1.05, 2.4);
    }
    stowedCrane(m, 16.3, 9.7, 16.2, 19.6, 9.6);
    block(m, "house", 15.3, 17, 18.1, 20.3, 10.3, 11.9);
    const g = new Skin();
    pane(g, 2, 11.93, 16.15, 19.4, 1.3, 1);
    pane(g, -1, 15.27, 11.1, 19.4, 1.1, 1);
    g.draw(m, "glass");
  });
}

/** A winch across the ship: bed, drum between two flanges, its motor. */
function winch(m: MeshBuilder, mat: string, u: number, z: number, y: number, k: number): void {
  block(m, mat, u - 1.2 * k, u + 1.2 * k, y - 0.05, y + 0.6 * k, z - 2 * k, z + 2 * k);
  for (const d of [-1.7, 0.9]) bar(m, mat, [u, y + 1.5 * k, z + d * k], [u, y + 1.5 * k, z + (d + 0.2) * k], 1.2 * k, 10, true);
  bar(m, "rope", [u, y + 1.5 * k, z - 1.6 * k], [u, y + 1.5 * k, z + k], 0.8 * k, 8);
  block(m, mat, u - 0.6 * k, u + 0.6 * k, y + 0.5 * k, y + 1.9 * k, z + 1.2 * k, z + 1.95 * k);
}

/** A deck crane with its jib stowed forward (len > 0) or aft on its post. */
function stowedCrane(m: MeshBuilder, u: number, z: number, y0: number, y1: number, len: number, rest = 0.78): void {
  const d = Math.sign(len);
  post(m, "crane", u, z, y0 - 0.05, y1 - 1.4, 0.75, 0.7, 12);
  solid(m, "crane", u - 0.9, u + 0.9, y1 - 1.4, y1 + 0.9, z - 0.75, z + 0.75);
  solid(m, "steel", u - 0.6, u + 0.33, y1 + 0.7, y1 + 1.15, z - 0.45, z + 0.45);
  const j = (k: number, y: number): Vec3 => at(u + k * d, y, z - 0.42);
  m.slab("crane", [j(-0.4, y1 + 0.75), j(-0.4, y1 - 0.2), j(len * d * 0.45, y1 + 0.05), j(len * d, y1 + 0.3), j(len * d, y1 + 0.85), j(len * d * 0.4, y1 + 1.1)], [0, 0, 0.84]);
  m.slab("crane", [j(len * d - 0.1, y1 + 0.75), j(len * d - 0.1, y1 - 0.7), j(len * d + 0.35, y1 - 0.9), j(len * d + 0.6, y1 + 0.6)], [0, 0, 0.5]);
  bar(m, "steel", [u + 0.8 * d, y1 - 0.9, z], [u + len * 0.42, y1 + 0.05, z], 0.17, 6);
  const r = u + len * rest;
  for (const k of [-0.5, 0.5]) bar(m, "crane", [r, y0 - 0.05, z + k * 1.6], [r, y1 + 0.2, z + k * 0.7], 0.14, 5);
  bar(m, "steel", [r, y1 + 0.13, z - 0.6], [r, y1 + 0.13, z + 0.6], 0.13, 5, true);
}

// --- the working deck ----------------------------------------------------------------

function drawWorkingDeck(m: MeshBuilder): void {
  const y = DECK - 0.03;
  m.scope("cable engines", () => {
    // two covered cable lines from the tanks aft, the linear engine of wheel pairs open on the third
    block(m, "house", 20, 33, y, 18.2, -4.9, -2.2);
    solid(m, "roof", 19.4, 47, 18.2, 18.42, -5.3, -1.8);
    for (const u of [36, 41, 46]) for (const z of [-5, -2.1]) block(m, "house", u - 0.12, u + 0.12, y, 18.21, z - 0.12, z + 0.12, false);
    solid(m, "steel", 19, 48, 16.6, 16.8, 0.4, 2.8);
    for (const u of [19.6, 25, 31, 37, 43, 47.6]) block(m, "gear", u - 0.15, u + 0.15, y, 16.62, 0.6, 2.6, false);
    for (const u of spread(21, 36, 11)) for (const h of [17.15, 18.05]) bar(m, "black", [u, h, 1.05], [u, h, 2.15], 0.42, 6, true);
    for (const z of [0.7, 2.5]) solid(m, "yellow", 20.3, 36.7, 17.45, 17.75, z - 0.12, z + 0.12);
    // the hatches of the cable tanks
    for (const u of [40.5, 28]) {
      post(m, "gear", u, 5.6, y, DECK + 0.9, 1.9, 1.9, 16);
      post(m, "yellow", u, 5.6, DECK + 0.85, DECK + 1.15, 0.6, 0.6, 8);
    }
    block(m, "house", 17.6, 21, y, 18.9, 3.6, 6.6);
    block(m, "gear", 18.6, 22.6, y, 17.6, -9.4, -6.2);
  });
  m.scope("containers", () => {
    for (const [u, z, w, mat] of [[47.9, 9.2, 4, "box"], [44.4, -9.3, 3.2, "house"], [39, -8.2, 6, "blue"], [46.5, 4.9, 5.4, "house"]] as Array<[number, number, number, string]>) {
      const h = mat === "blue" ? 18.3 : 19.1;
      block(m, mat, u - w / 2, u + w / 2, y, h, z - 1.22, z + 1.22);
      const s = Math.sign(z);
      const ribs = new Skin();
      for (const a of spread(u - w / 2 + 0.35, u + w / 2 - 0.35, Math.round(w * 1.6))) pane(ribs, 2 * s, z + s * 1.26, a, (y + h) / 2, 0.16, h - y - 0.5);
      ribs.draw(m, "steel");
    }
    // the drums for buoy rope in their stands
    for (const u of [23, 30.7]) {
      const [a, b] = [u - 1.8, u + 1.8];
      bar(m, "drum", [a, 17.75, 9.3], [b, 17.75, 9.3], 1.35, 12);
      for (const k of [a - 0.1, u - 0.1, b - 0.1]) bar(m, "drum", [k, 17.75, 9.3], [k + 0.2, 17.75, 9.3], 1.6, 12, true);
      for (const k of [a - 0.4, b + 0.4]) for (const z of [8.2, 10.4]) bar(m, "yellow", [k, y, z], [k, 17.8, 9.3], 0.13, 5);
    }
  });
  m.scope("port crane", () => stowedCrane(m, 32, -6.6, DECK, 21, -13, 0.6));
  m.scope("launching frame", () => {
    // the bent two-legged frame that puts the vehicle over the port side, its cage at the head
    for (const u of [42.4, 47.4]) {
      const v = u < 45 ? 43.5 : 46.3;
      const w = (a: number, b: number, c: number): Vec3 => at(a, b, c);
      const leg = (a: Vec3, b: Vec3, k: number): void => m.rod("crane", a, b, k, 4, true);
      leg(w(u, 17.2, -10.9), w(u, 21.4, -10.5), 0.55);
      leg(w(u, 21.2, -10.5), w(v, 23.9, -9.4), 0.52);
      leg(w(v, 23.8, -9.6), w(v, 24.1, -7.6), 0.46);
      m.rod("yellow", w(u, DECK, -10.95), w(u, 17.4, -10.9), 0.62, 6, true);
      bar(m, "steel", [u, 16.3, -8.4], [u, 20.6, -10.3], 0.18, 6);
    }
    bar(m, "crane", [43.2, 24, -8.6], [46.6, 24, -8.6], 0.36, 6, true);
    solid(m, "steel", 43.4, 46.4, 21.4, 21.55, -9.9, -8.3);
    rail(m, [[43.5, -9.85], [46.3, -9.85]], 21.55, "house", 1, 1.4);
    solid(m, "black", 44.2, 45.6, 21.9, 23.5, -9.4, -8.4);
    block(m, "yellow", 43.4, 46.4, y, 18.4, -10, -7.6);
  });
  m.scope("deck rails", () => {
    for (const [s, spans] of [[1, [[20, 27.4], [29.6, 32.9]]], [-1, [[18.4, 31.9], [37.7, 47]]]] as Array<[number, Array<[number, number]>]>) for (const [a, b] of spans) rail(m, [[a, s * 11.92], [b, s * 11.92]], 16.28, "yellow", 1, 2.8);
    for (const s of [1, -1]) {
      // the boarding ladder's frame outside the strake by the post, over its dark recess
      const z = s * (HB + 0.32);
      const k = s > 0 ? 20.3 : 18.7;
      const [a, b] = mir(s, HB + 0.02, HB + 0.1);
      solid(m, "steel", k + 1.45, k + 2.4, 12.9, 16.6, a, b);
      for (const u of [k, k + 1.3]) bar(m, "house", [u, 12.7, z], [u, 18.7, z], 0.1, 4, true);
      for (const h of [12.8, 14.2, 15.6, 17, 18.4]) bar(m, "house", [k, h, z], [k + 1.3, h, z], 0.08, 4);
      bar(m, "house", [k, 12.8, z], [k + 1.3, 14.2, z], 0.06, 4);
      // its head bends inboard over the rail
      for (const u of [k, k + 1.3]) bar(m, "house", [u, 18.6, z], [u, 19.6, z - s * 0.5], 0.16, 5, true);
      bar(m, "house", [k, 19.6, z - s * 0.5], [k + 1.3, 19.6, z - s * 0.5], 0.28, 8, true);
      // the gangway stowed along the recess
      const [c, d] = mir(s, 10.9, 11.6);
      solid(m, "steel", 53, 62.2, 16.5, 17.6, c, d);
      const g = new Skin();
      for (const u of spread(53.8, 61.4, 12)) pane(g, 2 * s, s * 11.63, u, 17.05, 0.3, 0.7);
      g.draw(m, "black");
      // life rafts in their canisters behind the next gap
      for (const u of [78.3, 80, 81.7, 83.4]) bar(m, "white", [u - 0.65, 17.1, s * 11.2], [u + 0.65, 17.1, s * 11.2], 0.45, 8, true);
      solid(m, "steel", 77.4, 84.3, 16.5, 16.62, c, d);
    }
  });
}

// --- the house ---------------------------------------------------------------------

function drawHouse(m: MeshBuilder): void {
  m.scope("decks", () => {
    // the long low house: its first deck forward to the forecastle, the second to the boats
    block(m, "house", 51.6, 122.5, DECK - 0.05, D2 - 0.02, -10, 10, false);
    solid(m, "deck", 49.4, 122.45, D2 - 0.02, D2 + 0.02, -9.98, 9.98);
    block(m, "house", 61, 91.4, D2 + 0.02, D3 - 0.02, -10, 10, false);
    block(m, "house", 91.3, 109.2, D2, D3 - 0.02, -7.4, 7.4, false);
    solid(m, "deck", 61.03, 91.35, D3 - 0.02, D3 + 0.03, -9.98, 9.98);
    solid(m, "deck", 91.35, 109.15, D3 - 0.02, D3 + 0.03, -7.38, 7.38);
    // between the casings, open aft in two galleries under the after bridge
    block(m, "house", 54.2, 61.1, D2, D4 + 0.05, -6.7, 6.7, false);
    solid(m, "house", 51, 54.3, D3 - 0.3, D3 - 0.05, -8.6, 8.6);
    solid(m, "house", 49.38, 51.7, D2 - 0.3, D2 - 0.03, -10.02, 10.02);
    for (const z of [-8.2, -2.8, 2.8, 8.2]) block(m, "house", 51.4, 51.6, D2, D3 - 0.29, z - 0.1, z + 0.1, false);
    for (const z of [-5.4, 5.4]) block(m, "house", 51.4, 51.6, D3 - 0.06, D4 - 0.3, z - 0.1, z + 0.1, false);
    rail(m, [[54.3, 8.5], [51.1, 8.5], [51.1, -8.5], [54.3, -8.5]], D3 - 0.05, "house", 1.05, 2.8);
    rail(m, [[51.8, 9.9], [49.5, 9.9], [49.5, -9.9], [51.8, -9.9]], D2 + 0.02, "house", 1.05, 3.3);
    // the third deck under the bridge
    block(m, "house", 61, 70.8, D3, D4 + 0.05, -10, 10, false);
    for (const s of [1, -1]) {
      // its forward corner sweeps out into the wing
      m.slab("house", [at(70.7, D4 - 0.2, s * 9.95), at(73.6, D4 - 0.2, s * 9.95), at(72.2, D4 - 0.7, s * 9.95), at(71.4, D4 - 1.6, s * 9.95), at(71.2, D3 + 0.02, s * 9.95), at(70.7, D3 + 0.02, s * 9.95)], [0, 0, -0.25 * s]);
      rail(m, [[71.3, s * 9.9], [91, s * 9.9], [91, s * 7.3], [96, s * 7.3]], D3 + 0.03, "house", 1.05, 3.4);
      rail(m, [[104.8, s * 7.3], [109.1, s * 7.3], [109.1, s * 0.02]], D3 + 0.03, "house", 1.05, 3.4);
      rail(m, [[107.5, s * 9.9], [118.6, s * 9.9]], D2 + 0.02, "house", 1.05, 3.4);
      // stairs to the boats and up the house
      for (const [u0, u1, y0, y1, z] of [[106.6, 109.4, D2, D3, 8.5], [107.4, 104.6, DECK, D2, 11]] as Array<[number, number, number, number, number]>) {
        for (const k of [-0.5, 0.5]) bar(m, "house", [u0, y0, s * z + k], [u1, y1, s * z + k], 0.09, 4);
        for (const t of [0.2, 0.4, 0.6, 0.8]) solid(m, "steel", u0 + (u1 - u0) * t - 0.16, u0 + (u1 - u0) * t + 0.16, y0 + (y1 - y0) * t, y0 + (y1 - y0) * t + 0.06, s * z - 0.45, s * z + 0.45);
      }
    }
    // the fan houses: a long one on the upper deck, one on the lower with its sloped brow, two lockers beside it
    block(m, "house", 75.2, 85.6, D3 + 0.02, 24, -3.4, 3.4, false);
    solid(m, "deck", 75.2, 85.6, 24, 24.06, -3.4, 3.4);
    solid(m, "house", 85.55, 86.1, 23.5, 24.2, -3.5, 3.5);
    m.slab("house", [at(108.9, D2 + 0.02, -3.6), at(115.4, D2 + 0.02, -3.6), at(115.4, 20.6, -3.6), at(114.4, 21.4, -3.6), at(108.9, 21.4, -3.6)], [0, 0, 7.2]);
    solid(m, "deck", 109.25, 114.2, 21.42, 21.48, -3.3, 3.3);
    for (const s of [1, -1]) {
      const [a, b] = mir(s, 6.7, 9.2);
      block(m, "house", 118.8, 121.6, D2, 21.9, a, b);
      const door = new Skin();
      pane(door, 1, 121.63, s * 8, 20, 0.9, 1.9);
      door.draw(m, "steel");
    }
    // the winching area on the upper deck
    const ring = new Skin();
    for (let k = 0; k < 14; k++) {
      const [a, b] = [(k / 14) * Math.PI * 2, ((k + 1) / 14) * Math.PI * 2];
      ring.tri(at(99, D3 + 0.07, 0), at(99 + Math.cos(b) * 3, D3 + 0.07, Math.sin(b) * 3), at(99 + Math.cos(a) * 3, D3 + 0.07, Math.sin(a) * 3));
    }
    ring.draw(m, "mark");
  });
  m.scope("house windows", () => {
    const glass = new Skin();
    const dark = new Skin();
    for (const s of [1, -1]) {
      const w = s * 10.03;
      for (const u of spread(63.2, 113, 21)) pane(glass, 2 * s, w, u, 17.5, 0.42, 0.75);
      for (const u of [63.7, 65.7, 70.8, 72.8, 77.9, 80.7, 84.3, 87.6, 90.4]) pane(glass, 2 * s, w, u, 20.1, 0.42, 0.75);
      for (const u of [63.3, 67.1]) pane(glass, 2 * s, w, u, 22.9, 0.42, 0.75);
      for (const u of [94, 98, 102, 106]) pane(glass, 2 * s, s * 7.43, u, 20.2, 0.6, 0.75);
      for (const u of [117.5, 121]) pane(dark, 2 * s, w, u, 17.2, 0.9, 1.9);
      for (const u of [56.2, 57.4, 58.6]) pane(dark, 2 * s, w, u, 18, 0.7, 1.1);
      for (const z of [2, 4.6, 7.4]) pane(glass, 1, 122.53, s * z, 17.7, 0.6, 0.75);
      for (const z of [2.2, 5.6]) pane(glass, 1, 109.23, s * z, 20.3, 0.6, 0.75);
      for (const z of [2.4, 5.2, 8]) pane(glass, 1, 70.83, s * z, 22.9, 0.6, 0.75);
      for (const z of [1.6, 5.4]) pane(glass, -1, 54.17, s * z, 22.8, 0.7, 0.9);
      pane(dark, -1, 54.17, s * 3.4, 22.5, 1.1, 1.9);
      pane(dark, -1, 54.17, s * 4, 20.1, 1.8, 2);
      pane(dark, -1, 51.57, s * 6, 17.2, 1.8, 2);
    }
    pane(dark, -1, 51.57, 0, 17.3, 3, 2.3);
    for (const z of [-1.6, 1.6]) pane(dark, -1, 75.17, z, 22.8, 1, 1.7);
    glass.draw(m, "glass");
    dark.draw(m, "black");
    // the lights' white hoods over the lowest row
    for (const s of [1, -1]) for (const u of [66, 72.5, 79, 85.5]) {
      const [a, b] = mir(s, 9.95, 10.3);
      solid(m, "house", u - 0.6, u + 0.6, 18.45, 18.55, a, b);
    }
  });
  m.scope("bridge", () => drawBridge(m, 1, 70.7, 67.4));
  m.scope("after bridge", () => drawBridge(m, -1, 51.6, 54.1));
  m.scope("bridge house", () => {
    block(m, "house", 54, 67.5, D4 - 0.02, ROOF - 0.25, -8.3, 8.3, false);
    solid(m, "roof", 54.05, 67.45, ROOF - 0.27, ROOF - 0.1, -8.6, 8.6);
    for (const s of [1, -1]) {
      // the walkway from wing to wing past the casing, a door and windows on it
      const [a, b] = mir(s, 8.2, 11.4);
      solid(m, "house", 58.7, 67.5, D4 - 0.25, D4 + 0.02, a, b);
      rail(m, [[58.8, s * 9.95], [58.8, s * 11.3], [67.3, s * 11.3]], D4 + 0.02, "house", 1.05, 2.8);
      const g = new Skin();
      for (const u of [60.4, 65.2]) pane(g, 2 * s, s * 8.33, u, 25.9, 1, 0.9);
      g.draw(m, "glass");
      const d = new Skin();
      pane(d, 2 * s, s * 8.33, 62.8, 25.2, 0.9, 2);
      d.draw(m, "steel");
      const e = new Skin();
      pane(e, 2 * s, s * 8.34, 63.9, 25.3, 0.6, 0.8);
      e.draw(m, "red");
      rail(m, [[58.8, s * 8.4], [67.4, s * 8.4]], ROOF - 0.1, "house", 1, 3);
    }
  });
}

/**
 * A bridge across the whole ship, looking the way `d`: its front stands at u0 on the deck and leans out to the eaves, as its
 * ends do; the roof's edge slopes back over them. `back` is its after wall.
 */
function drawBridge(m: MeshBuilder, d: number, u0: number, back: number): void {
  const lean = (y: number): number => (y - D4) / (EAVES - D4);
  const face = (y: number): number => u0 + d * 1.05 * lean(y);
  const end = (y: number): number => 11.95 + 0.85 * lean(y);
  const ring = (f: number, h: number, c: number): Ring => {
    const r: Array<[number, number]> = [[back, -h], [back, h], [f - d * c, h], [f, h - c], [f, -h + c], [f - d * c, -h]];
    const v = r.map(([u, z]): [number, number] => [X(u), z]);
    return d > 0 ? v : v.reverse();
  };
  const C = 1.1;
  const y0 = D4 - 0.22;
  m.loft("house", ring(u0 - d * 1.2, 10.6, C), y0 - 0.55, ring(face(y0), end(y0), C), y0, false);
  const under = new Skin();
  const v = ring(u0 - d * 1.2, 10.6, C).map(([x, z]): Vec3 => [x, y0 - 0.55, z]);
  for (let i = 1; i + 1 < v.length; i++) under.tri(v[0]!, v[i + 1]!, v[i]!);
  under.draw(m, "house");
  m.loft("house", ring(face(y0), end(y0), C), y0, ring(face(EAVES), end(EAVES), C), EAVES, false);
  m.loft("house", ring(face(EAVES), end(EAVES), C), EAVES, ring(face(EAVES) + d * 0.22, 13.02, C), EAVES + 0.04, false);
  m.loft("house", ring(face(EAVES) + d * 0.22, 13.02, C), EAVES + 0.04, ring(face(EAVES) - d * 0.75, 12.1, C), ROOF, false);
  m.cap("roof", ring(face(EAVES) - d * 0.75, 12.1, C), ROOF);
  m.scope("windows", () => {
    const glass = new Skin();
    const N = 0.035;
    const [lo, hi] = [25.3, 26.55];
    const front = (z: number, y: number): Vec3 => at(face(y) + d * N, y, z);
    const half = end(24.5) - C;
    const n = 14;
    const pitch = (2 * half) / n;
    for (let i = 0; i < n; i++) {
      const z = -half + (i + 0.5) * pitch;
      const w = pitch / 2 - 0.1;
      glass.quad(front(z - w, lo), front(z + w, lo), front(z + w, hi), front(z - w, hi), d > 0);
    }
    for (const s of [1, -1]) {
      // the corner's pane and the end's two, with the low ones under them for looking down the ship's side
      const cor = (t: number, y: number): Vec3 => at(face(y) - d * C * t + d * N * 0.7, y, s * (end(y) - C * (1 - t) + N * 0.7));
      const side = (t: number, y: number): Vec3 => at(face(y) - d * (C + t), y, s * (end(y) + N));
      for (const [a, b] of [[24.35, 25.08], [lo, hi]] as Array<[number, number]>) {
        glass.quad(cor(0.12, a), cor(0.88, a), cor(0.88, b), cor(0.12, b), (d > 0) === s > 0);
        for (const [p, q] of [[0.12, 1.05], [1.22, 2.1]] as Array<[number, number]>) glass.quad(side(p, a), side(q, a), side(q, b), side(p, b), (d > 0) === s > 0);
      }
    }
    glass.draw(m, "glass");
  });
  for (const s of [1, -1]) {
    // the little gallery round the wing's end, the search light on the roof's corner
    const [a, b] = mir(s, 11.5, 13.5);
    const [p, q] = d > 0 ? [back, u0 + 0.4] : [u0 - 0.4, back];
    solid(m, "house", p, q, D4 - 0.34, D4 - 0.24, a, b);
    rail(m, [[p + 0.1, s * 13.4], [q - 0.1, s * 13.4]], D4 - 0.24, "house", 1.05, 1.9);
    const f = face(EAVES) - d * 1.4;
    post(m, "house", f, s * 11.5, ROOF - 0.02, ROOF + 0.5, 0.12, 0.12, 6, false);
    bar(m, "lamp", [f - 0.45, ROOF + 0.85, s * 11.5], [f + 0.45, ROOF + 0.85, s * 11.5], 0.42, 8, true);
  }
}

function drawCasings(m: MeshBuilder): void {
  for (const s of [1, -1]) {
    m.scope(s > 0 ? "casing S" : "casing P", () => {
      const ring = (y: number): Ring => {
        const t = Math.max(0, y - D4) / 8.4;
        const [a, b] = mir(s, 6.9 + 0.1 * t, 9.8 - 0.1 * t);
        const [p, q] = [X(54.9 + 0.15 * t), X(58.5 - 0.3 * t)];
        return [[p, a], [p, b], [q, b], [q, a]];
      };
      m.loft("tealLight", ring(D2), D2, ring(D4 - 0.12), D4 - 0.12, false);
      m.loft("house", ring(D4 - 0.12), D4 - 0.12, ring(D4 + 0.16), D4 + 0.16, false);
      m.loft("teal", ring(D4 + 0.16), D4 + 0.16, ring(30.6), 30.6, true);
      // the open crown: bars all round between the corner posts, higher forward
      const [a, b] = mir(s, 7, 9.7);
      const crown: Array<[number, number]> = [[55.05, a], [55.05, b], [58.2, b], [58.2, a], [55.05, a]];
      for (let i = 0; i < 4; i++) {
        const [p, q] = [crown[i]!, crown[i + 1]!];
        for (const y of [31, 31.45, 31.9, 32.35]) bar(m, "teal", [p[0], y, p[1]], [q[0], y, q[1]], 0.08, 4);
        bar(m, "teal", [p[0], 30.5, p[1]], [p[0], 32.4, p[1]], 0.1, 4, true);
        bar(m, "teal", [(p[0] + q[0]) / 2, 30.5, (p[1] + q[1]) / 2], [(p[0] + q[0]) / 2, 32.4, (p[1] + q[1]) / 2], 0.08, 4);
      }
      // the uptakes, leaning aft
      const z = s * 8.35;
      for (const [u, dz, r, y, mat] of [[57.4, 0.55, 0.42, 34.6, "pipe"], [57.4, -0.6, 0.42, 34.6, "pipe"], [56.3, 0.55, 0.36, 34.4, "pipe"], [56.2, -0.5, 0.27, 34.2, "steel"], [55.5, 0.3, 0.22, 34, "steel"]] as Array<[number, number, number, number, string]>) {
        bar(m, mat, [u, 30.55, z + dz], [u - 0.7, y, z + dz], r, 9, true);
      }
      m.emit("smoke", at(56.6, 34.7, z), 0.6);
      // the after face's door and louvres
      const dark = new Skin();
      pane(dark, -1, 54.86, z, 20, 0.9, 1.9);
      for (const y of [28.4, 29]) pane(dark, -1, 54.93, z, y, 1.8, 0.35);
      dark.draw(m, "black");
    });
  }
}

// --- masts and boats -----------------------------------------------------------------

function drawMasts(m: MeshBuilder): void {
  const roof = ROOF - 0.12;
  m.scope("lattice mast", () => {
    // three legs leaning together, braced, the lamps' arms and the aerials' crown at the top
    const legs: Array<[number, number]> = [[-0.75, -0.65], [-0.75, 0.65], [0.6, 0]];
    const p = (k: number, t: number): Vec3 => {
      const [a, b] = legs[k % 3]!;
      const f = 1 - 0.55 * t;
      return [52.3 + a * f, roof + (38 - roof) * t, b * f];
    };
    for (let k = 0; k < 3; k++) {
      bar(m, "mast", p(k, 0), p(k, 1), 0.13, 5);
      for (const t of [0.1, 0.26, 0.42, 0.58, 0.74, 0.9]) {
        bar(m, "mast", p(k, t), p(k + 1, t), 0.06, 4);
        bar(m, "mast", p(k, t), p(k + 1, t + 0.09), 0.05, 3);
      }
    }
    for (const [y, w] of [[33.4, 1.9], [35.6, 1.2], [37.9, 2]] as Array<[number, number]>) {
      const u = 52.2;
      bar(m, "mast", [u, y, -w], [u, y, w], 0.09, 5, true);
      if (w > 1.5) for (const z of [-w + 0.1, -w * 0.45, w * 0.45, w - 0.1]) bar(m, "steel", [u, y, z], [u, y + 1.1, z], 0.05, 4);
    }
    solid(m, "mast", 51.4, 53.1, 37.7, 37.85, -0.9, 0.9);
    bar(m, "steel", [51.4, 38.6, -1.1], [53, 38.6, 1.1], 0.05, 4);
    for (const y of [32, 34.4, 36.7]) block(m, "black", 52.7, 53.2, y, y + 0.5, -0.2, 0.2);
    for (const s of [1, -1]) bar(m, "mast", [52.6, 33, 0], [57.6, roof, s * 2.2], 0.09, 4);
  });
  m.scope("radar platform", () => {
    // a plated pylon and a post carry a platform between them; the long scanner stands on the post
    const ring = (u: number, a: number, b: number): Ring => [[X(u - a), 1.4 - b], [X(u - a), 1.4 + b], [X(u + a), 1.4 + b], [X(u + a), 1.4 - b]];
    m.loft("mast", ring(61, 0.95, 0.7), roof - 0.02, ring(61, 0.7, 0.5), 32.2, true);
    post(m, "mast", 62.4, -2.6, roof - 0.02, 33.4, 0.4, 0.32, 10);
    post(m, "mast", 62.6, 3.4, roof - 0.02, 32.1, 0.36, 0.3, 10);
    solid(m, "mast", 60.2, 63, 31.4, 31.6, -3, 3.6);
    rail(m, [[60.3, 3.5], [60.3, -2.9], [62.9, -2.9], [62.9, 3.5]], 31.6, "mast", 1, 2.2);
    for (const y of [29.6, 30.6]) bar(m, "mast", [61.8, y, -2.6], [61.4, y, 1.2], 0.09, 4);
    solid(m, "radar", 62.2, 62.6, 33.55, 33.85, -4.9, -0.3);
    post(m, "mast", 60.6, 1, 32.1, 34.6, 0.16, 0.14, 6);
    solid(m, "radar", 60.4, 60.8, 34.65, 34.9, -0.6, 2.6);
    bar(m, "mast", [60.4, 32, 2.2], [59.6, 35.6, 3.2], 0.09, 4);
  });
  m.scope("domes and aerials", () => {
    for (const [u, z, y] of [[68.4, -6.9, 31.7], [68.1, 7, 31.4]] as Array<[number, number, number]>) {
      post(m, "mast", u, z, ROOF - 0.02, y - 0.75, 0.22, 0.2, 8);
      dome(m, u, z, y, 0.88);
      for (const k of [0.3, 0.75]) bar(m, "mast", [u - k * 0.4 - 0.4, ROOF, z + 0.4], [u - k * 0.4 - 0.4, y - 1, z + 0.4], 0.05, 4);
      for (const h of [28.9, 29.6, 30.3]) bar(m, "mast", [u - 0.75, h, z + 0.4], [u, h, z], 0.05, 4);
    }
    for (const s of [1, -1]) {
      for (const k of [0, 1, 2]) bar(m, "mast", [69 + Math.cos(k * 2.1) * 0.7, ROOF - 0.02, s * 10.6 + Math.sin(k * 2.1) * 0.7], [69, 30.4, s * 10.6], 0.07, 4);
      post(m, "mast", 69, s * 10.6, 30.3, 32, 0.06, 0.05, 5);
      bar(m, "mast", [69, 31.1, s * 10.6], [69.7, 31.2, s * 10.6], 0.05, 4);
      for (const [u, z] of [[66.5, 7.6], [53.2, 9.5], [64, 5]] as Array<[number, number]>) post(m, "mast", u, s * z, roof - 0.02, 33.8, 0.045, 0.03, 4);
      block(m, "house", 64.4, 65.6, roof - 0.02, roof + 1.1, s * 4 - 0.5, s * 4 + 0.5);
      block(m, "red", 65.9, 66.5, roof - 0.02, roof + 1, s * 2.4 - 0.3, s * 2.4 + 0.3);
    }
  });
}

function drawBoats(m: MeshBuilder): void {
  for (const s of [1, -1]) {
    m.scope(s > 0 ? "lifeboat S" : "lifeboat P", () => {
      const z = s * 11.1;
      // a closed boat: hull, the fender line, the rounded canopy with its cox's cupola
      const st: Array<[number, number, number, number]> = [[-4.6, 0.25, 0.4, 0.7], [-4.2, 0.95, 0.9, 1.05], [-3, 1.4, 1.35, 1.4], [0, 1.6, 1.55, 1.55], [2.6, 1.45, 1.35, 1.45], [4, 0.85, 0.8, 1], [4.6, 0.12, 0.1, 0.45]];
      const ring = (k: number, up: boolean): Vec3[] => {
        const [u, w, lo, hi] = st[k]!;
        return Array.from({ length: 6 }, (_, i): Vec3 => {
          const a = (i / 5) * Math.PI;
          return at(97.5 + u, 21.45 + Math.sin(a) * (up ? hi : -lo), z + Math.cos(a) * w);
        });
      };
      const skin = new Skin();
      for (let k = 0; k + 1 < st.length; k++) for (const up of [true, false]) {
        const [a, b] = [ring(k, up), ring(k + 1, up)];
        for (let i = 0; i < 5; i++) skin.quad(a[i]!, b[i]!, b[i + 1]!, a[i + 1]!, !up);
      }
      for (const k of [0, st.length - 1]) {
        const v = [...ring(k, true), ...ring(k, false).slice(1, 5).reverse()];
        for (let i = 1; i + 1 < v.length; i++) skin.tri(v[0]!, v[k === 0 ? i : i + 1]!, v[k === 0 ? i + 1 : i]!);
      }
      skin.draw(m, "boat");
      for (const k of [1, -1]) bar(m, "black", [94.2, 21.45, z + k * 1.36], [100.2, 21.45, z + k * 1.5], 0.08, 4, true);
      block(m, "boat", 94, 95.4, 22.5, 23.25, z - 0.5, z + 0.5);
      const g = new Skin();
      for (const k of [1, -1]) pane(g, 2 * k, z + k * 0.53, 94.7, 23, 1, 0.26);
      pane(g, -1, 93.97, z, 23, 0.7, 0.26);
      pane(g, 1, 95.43, z, 23, 0.7, 0.26);
      g.draw(m, "glass");
      // the davits: struts from the ship's side in to the deck, arms over the boat, the falls
      for (const u of [93.6, 101.4]) {
        m.rod("house", at(u, 15.9, s * 11.6), at(u, 19.2, s * 8.6), 0.24, 4, true);
        m.rod("house", at(u, 18.6, s * 11.7), at(u, 19.6, s * 8.2), 0.2, 4, true);
        m.rod("house", at(u, D2, s * 8), at(u, 22.4, s * 8.5), 0.3, 4, true);
        m.rod("house", at(u, 22.2, s * 8.5), at(u, 24.3, s * 10.7), 0.27, 4, true);
        block(m, "house", u - 0.35, u + 0.35, DECK, 18.7, s * 11.65 - 0.15, s * 11.65 + 0.15);
        bar(m, "rope", [u, 24.2, s * 10.8], [u + (u < 97 ? 0.5 : -0.5), 22.7, s * 11.1], 0.06, 4);
      }
    });
  }
  m.scope("rescue boat", () => {
    // the rescue boat forward of the starboard lifeboat: an orange collar on a grey hull, under one arm
    spindle(m, "white", 105.6, 20.1, 11, 5.4, 0.8, 0.6);
    for (const k of [1, -1]) {
      bar(m, "boat", [103.1, 20.5, 11 + k * 0.85], [107, 20.55, 11 + k * 0.85], 0.32, 7, true);
      bar(m, "boat", [106.9, 20.55, 11 + k * 0.85], [108.4, 20.75, 11 + k * 0.12], 0.32, 7, true);
    }
    block(m, "black", 104.8, 105.8, 20.6, 21.5, 10.7, 11.3);
    m.rod("house", at(105.4, D2, 8.1), at(105.4, 22.6, 8.4), 0.28, 4, true);
    m.rod("house", at(105.4, 22.4, 8.4), at(105.4, 23.7, 10.8), 0.24, 4, true);
    bar(m, "rope", [105.4, 23.6, 10.9], [105.4, 21.4, 11], 0.05, 4);
    m.rod("house", at(105.4, 16, 11.6), at(105.4, 19.3, 8.8), 0.22, 4, true);
    for (const u of [104, 107]) block(m, "house", u - 0.12, u + 0.12, 19.3, 19.8, 8.5, 11.4);
  });
}

// --- the forecastle ------------------------------------------------------------------

function drawForecastle(m: MeshBuilder): void {
  m.scope("crane bays", () => {
    for (const s of [1, -1]) {
      // a round bay of the upper deck each side on its flared stem, a crane on it
      const [u, z] = [124.4, s * 6.9];
      const arc = (r: number, n = 12): Ring => Array.from({ length: n }, (_, k): [number, number] => { const a = -(k / n) * Math.PI * 2; return [X(u) + Math.cos(a) * r, z + Math.sin(a) * r]; });
      m.loft("house", arc(0.9), DECK - 0.05, arc(0.9), 17.2, false);
      m.loft("house", arc(0.9), 17.2, arc(2.95), D2 - 0.35, false);
      m.loft("house", arc(2.95), D2 - 0.35, arc(2.95), D2 + 0.06, false);
      m.cap("deck", arc(2.95), D2 + 0.06);
      const edge = spread(-1.75, 1.75, 6).map((a): [number, number] => [u + Math.cos(a) * 2.85, z + Math.sin(a) * 2.85]);
      rail(m, edge, D2 + 0.06, "house", 1.05, 2);
      post(m, "crane", u, z, D2, 21.3, 0.62, 0.55, 12);
      solid(m, "crane", u - 0.9, u + 0.8, 21.3, 23, z - 0.6, z + 0.6);
      solid(m, "steel", u + 0.2, u + 1.1, 22.3, 23.15, z - 0.46, z + 0.46);
      m.slab("crane", [at(u + 0.6, 23, z - 0.4), at(u + 0.4, 22.1, z - 0.4), at(u - 4.5, 21.9, z - 0.4), at(u - 5.6, 21.7, z - 0.4), at(u - 5.8, 22.4, z - 0.4), at(u - 5.2, 23, z - 0.4)], [0, 0, 0.8]);
      bar(m, "steel", [u - 0.7, 21.6, z], [u - 3.2, 22, z], 0.15, 6);
      for (const k of [0.95, 1.6]) bar(m, "yellow", [u + k * 0.5, D2 + 0.05, z - s * 1.2], [u + k * 0.5, 22.3, z - s * 0.85], 0.06, 4);
      for (const y of [19.8, 20.8, 21.8]) solid(m, "yellow", u + 0.4, u + 0.95, y, y + 0.07, z - s * 1.05 - 0.12, z - s * 1.05 + 0.12);
    }
    rail(m, [[122.4, -3.6], [122.4, 3.6]], D2 + 0.02, "house", 1.05, 2.4);
    // the covered gear between them
    spindle(m, "shade", 119.4, 19.1, 0.6, 5, 1.2, 0.6);
  });
  m.scope("windlasses", () => {
    const y = DECK;
    for (const s of [1, -1]) {
      winch(m, "gear", 129.4, s * 3.4, y, 0.95);
      winch(m, "gear", 125.6, s * 2.3, y, 0.7);
      bar(m, "black", [130.4, y + 0.8, s * 2.6], [134.6, y + 0.1, s * 2.6], 0.14, 4);
      post(m, "gear", 134.6, s * 2.6, y - 0.03, y + 0.45, 0.5, 0.42);
      for (const [u, z] of [[127.6, 7.6], [133.4, 5.4], [138.2, 2.8], [118, 10.9], [111.5, 11]] as Array<[number, number]>) {
        block(m, "yellow", u - 0.95, u + 0.95, y - 0.03, y + 0.14, s * z - 0.32, s * z + 0.32);
        for (const k of [-0.55, 0.55]) post(m, "bollard", u + k, s * z, y + 0.1, y + 0.85, 0.27, 0.27, 6);
      }
      bar(m, "bollard", [123.6, y + 0.9, s * 4.6], [125, y + 0.9, s * 4.6], 0.75, 10, true);
    }
    block(m, "deck", 131.4, 134, y - 0.03, y + 0.7, -1.2, 1.2);
    // the bulwark's stays
    for (const t of [0.5, 0.6, 0.7, 0.78, 0.85, 0.91]) for (const s of [1, -1]) {
      const u = 103 + (L - 1.4 - 103) * t;
      const z = breadth(u, DECK) - 0.2;
      m.slab("house", [at(u, y - 0.02, s * (z + 0.05)), at(u, y - 0.02, s * (z - 0.6)), at(u, RIM - 0.15, s * (z + 0.05))], [0.1, 0, 0]);
    }
  });
  m.scope("foremast", () => {
    const u = 139.2;
    post(m, "mast", u, 0, DECK - 0.03, 24, 0.62, 0.42, 12);
    m.loft("shade", ngonAt(u, 0, 0.45, 8), 23.7, ngonAt(u, 0, 1.4, 8), 24.05, false);
    m.cap("shade", ngonAt(u, 0, 1.4, 8), 24.05);
    rail(m, ngonAt(u, 0, 1.32, 8).concat([[X(u) + 1.32, 0]]).map(([x, z]): [number, number] => [U(x), z]), 24.05, "shade", 1.15, 1.2);
    post(m, "mast", u, 0, 24, 26.3, 0.4, 0.2, 10);
    post(m, "black", u, 0, 26.28, 26.7, 0.17, 0.17, 6);
    // the ladder up its after side
    for (const z of [-0.22, 0.22]) bar(m, "mast", [u - 0.95, DECK, z], [u - 0.85, 23.9, z], 0.045, 4);
    for (const y of spread(17, 23, 7)) bar(m, "mast", [u - 0.92, y, -0.22], [u - 0.92, y, 0.22], 0.035, 3);
    post(m, "white", 145, 0, RIM - 0.1, RIM + 0.3, 0.12, 0.12, 6);
  });
}

function ngonAt(u: number, z: number, r: number, n: number): Array<[number, number]> {
  return Array.from({ length: n }, (_, k): [number, number] => {
    const a = -(k / n) * Math.PI * 2;
    return [X(u) + Math.cos(a) * r, z + Math.sin(a) * r];
  });
}

// --- the spec ----------------------------------------------------------------------

export function cableLayerSpec(): ShipSpec {
  return {
    kind: "service",
    hull: HULL,
    livery: {
      glass: "#24403d",
      hull: "#cf1f2a", bottom: "#9c4334", stripe: "#f1f1ee", deck: "#3d7f6a", house: "#f1f1ee", roof: "#dfe2e0", crane: "#e9ebe8", teal: "#1d6f80", tealLight: "#55bac6",
      boat: "#e8641f", mast: "#eceeec", gear: "#56687c", bollard: "#2b4c8c", drum: "#eaa01e", box: "#dfe0dc", ram: "#e2d8c4", pipe: "#3c2a27", lamp: "#24449a", radar: "#ecebe0",
      shade: "#33383d", pocket: "#a51a24", mark: "#dcc13c", yellow: "#dcb52a", blue: "#2c5c9c",
    },
    items: [
      { k: "mooring", at: [24, 44, 90].map((u) => K(u)), hw: 11, s: 0.8, mat: "gear", name: "side bollards" },
      // the ship's highest point: the game's draftFrac is measured on this list
      { k: "mast", u: K(52.3), y: [37.7, 39.6], r: 0.09, mat: "mast", name: "topmast" },
    ],
  };
}

export function shipCableLayer(): MeshBuilder {
  const m = worldShip(cableLayerSpec());
  m.scope("white strake", () => drawStrake(m));
  m.scope("ship's sides", () => drawSides(m));
  m.scope("stern", () => drawStern(m));
  m.scope("working deck", () => drawWorkingDeck(m));
  m.scope("house", () => drawHouse(m));
  m.scope("casings", () => drawCasings(m));
  m.scope("masts", () => drawMasts(m));
  m.scope("boats", () => drawBoats(m));
  m.scope("forecastle", () => drawForecastle(m));
  return m;
}

/** The distant model: the hull, the white strake as a ring on it, then the house, the two bridges in one, the casings and the mast. */
export function shipCableLayerLod(): MeshBuilder {
  const box = (u0: number, u1: number, z0: number, z1: number, y0: number, y1: number, mat: string): Item => ({ k: "box", u: [K(u0), K(u1)], z: [z0, z1], y: [y0, y1], mat });
  const m = shipLod({
    ...cableLayerSpec(),
    hull: { ...HULL, poop: undefined },
    items: [
      box(50.5, 71.6, -12.7, 12.7, D4, ROOF, "house"),
      box(53, 109, -9.8, 9.8, 16, D3, "house"),
    ],
  }, 79);
  // three-sided casings and a mast of two crossed blades leave the triangles for the strake
  for (const s of [1, -1]) {
    const tri: Ring = [[X(54.6), s * 6.6], [X(54.6), s * 9.9], [X(60), s * 8.3]];
    m.scope(s > 0 ? "casing S" : "casing P", () => lodStack(m, [[21, tri], [33.5, tri]], ["teal"], "teal"));
  }
  m.scope("mast", () => {
    const blades = new Skin();
    const [x, r] = [X(52.3), 0.75];
    const top: Vec3 = [x, 39.6, 0];
    blades.tri([x - r, ROOF, 0], [x + r, ROOF, 0], top);
    blades.tri([x + r, ROOF, 0], [x - r, ROOF, 0], top);
    blades.tri([x, ROOF, -r], [x, ROOF, r], top);
    blades.tri([x, ROOF, r], [x, ROOF, -r], top);
    blades.draw(m, "mast");
  });
  m.scope("white strake", () => {
    const us: Table = [[STEP - 1, HB - 0.03], [106, HB - 0.03], [134, 7.4]];
    const ring = (tip: number): Ring => [...us.map(([u, z]): [number, number] => [X(u), -z]), [X(tip), 0], ...[...us].reverse().map(([u, z]): [number, number] => [X(u), z])];
    lodStack(m, [[PAINT - 0.1, ring(143.5)], [RIM - 0.4, ring(L)]], ["stripe"], "deck");
  });
  return m;
}
