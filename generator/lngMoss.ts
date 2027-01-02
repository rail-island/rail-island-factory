// The Moss LNG carrier: Gulf Energy (built 1978 as LNG Gemini, one of the 125,000 m3 ships of General Dynamics'
// Quincy yard), 285.3 x 43.9 m, drawn from photographs (assets/ship-lng-moss/). The ship carries no name, port or number.
//
// Metres from the stern (u), over the keel (y) and to starboard (z). Measured by one fit of eight photographs of her and
// her sisters (cameras and some 35 shared points; the length, the beam and the 25 m depth given), good to about 0.5 m:
//   stem straight and raked, from u 278.7 at the waterline to the deck's end; the deck rising 1.7 m from midships to it;
//   transom raked, half-width 8.7 at the deck and nothing at the waterline (u 4.2), the sides flaring out from its edge;
//   five covers, each one sphere of 18.25 m round a centre 3.6 m under the deck, at u 68, 107.7, 147, 187.5 and 225.7, the
//   crowns at y 39.7, four raised seams down each; no skirt and no walkway round them;
//   the pipe rack along starboard of the crowns, z 3.1 - 7.9, y 38.5 - 40, from the house to u 231; the posts on it to y 46;
//   the vent pipes on the crowns to y 46, those of the first and fourth cover bent forward; the tall pole at u 205.2, z 7.5;
//   the manifold house u 157 - 174.5 on both sides, its roof at y 29.2; the crane tower u 164 - 170, its top at 35.9;
//   the pipe gallery along the starboard side only, y 28.7, u 52 - 206; the ladders u 82 - 96;
//   the tower u 34.3 - 46.1, half-width 13.6, its roof at y 40.7; over it, on webs, the bridge deck at y 44.3 - 45 out to the
//   ship's sides; wheelhouse half-width 6.8, its roof at y 47.7; the mast's top at y 57.8, 1.5 m to port;
//   the engine casing from u 16.8, wider from 22.6, its roof at y 30.9; the funnel u 18.4 - 24.5, half-width 2.15, top y 42.6, uptakes to 47.5;
//   lifeboats at u 38.4 (starboard) and 40, y 27.1; the post beside them u 29.6, z 15.5, top 38.6; the foremast at u 261, top y 41.3.

import type { MeshBuilder, Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { lerpTable, shipPalette, worldShip, type HullForm, type HullSection, type Item, type ShipSpec } from "./hullKit.ts";
import { MeshBuilder as Mesh } from "./meshBuilder.ts";
import { LOD_PALETTE } from "./lodKit.ts";
import { lodBar, lodStack } from "./lodAir.ts";

const L = 285.3;
const HB = 21.95;
const DECK = 25;
const SHEER = 1.7;
const DRAFT = 11.5;
/** The covers: where each stands, the sphere's radius and its centre's height. */
const COVERS = [68, 107.7, 147, 187.5, 225.7];
const R = 18.25;
const CY = 21.4;

const at = (u: number, y: number, z: number): Vec3 => [u - L / 2, y, z];
const spread = (a: number, b: number, n: number): number[] => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / Math.max(1, n - 1));
/** The height of a cover's surface at the distance d from its axis. */
const coverY = (d: number): number => CY + Math.sqrt(Math.max(0, R * R - d * d));

// --- triangles ---------------------------------------------------------------------

const DIRS: Vec3[] = [[0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0]];

/** Triangles facing along a given direction, drawn as few source-tree leaves. */
class Skin {
  private readonly p: Vec3[] = [];
  private readonly n: Vec3[] = [];
  tri(a: Vec3, b: Vec3, c: Vec3, out: Vec3): void {
    const u: Vec3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const v: Vec3 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const w: Vec3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const len = Math.hypot(w[0], w[1], w[2]);
    if (len < 1e-7) return;
    const s = w[0] * out[0] + w[1] * out[1] + w[2] * out[2] < 0 ? -1 : 1;
    if (s > 0) this.p.push(a, b, c);
    else this.p.push(a, c, b);
    this.n.push([(w[0] * s) / len, (w[1] * s) / len, (w[2] * s) / len]);
  }
  /** a, b, c, d in order round the quad. */
  quad(a: Vec3, b: Vec3, c: Vec3, d: Vec3, out: Vec3): void {
    this.tri(a, b, c, out);
    this.tri(a, c, d, out);
  }
  draw(m: MeshBuilder, mat: string): void {
    // one leaf per main direction: every triangle under the axis it looks along most
    const side = this.n.map((n) => {
      let best = 0;
      let top = -2;
      DIRS.forEach((e, k) => {
        const v = n[0] * e[0] + n[1] * e[1] + n[2] * e[2];
        if (v > top + 1e-9) { top = v; best = k; }
      });
      return best;
    });
    DIRS.forEach((d, k) => {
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
  const a = Math.min(z0, z1);
  const b = Math.max(z0, z1);
  m.sweep(mat, "x", [[a, y0], [b, y0], [b, y1], [a, y1]], u0 - L / 2, [[a, y0], [b, y0], [b, y1], [a, y1]], u1 - L / 2);
}

/** A box standing on something: no underside. */
function block(m: MeshBuilder, mat: string, u0: number, u1: number, y0: number, y1: number, z0: number, z1: number, top = true): void {
  m.box(mat, (u0 + u1) / 2 - L / 2, (z0 + z1) / 2, u1 - u0, Math.abs(z1 - z0), y0, y1, 0, top);
}

function bar(m: MeshBuilder, mat: string, a: Vec3, b: Vec3, r: number, n = 5, ends = false): void {
  m.rod(mat, at(a[0], a[1], a[2]), at(b[0], b[1], b[2]), r, n, ends);
}

/** A bent pipe through the points given, its joints closed by each length running on into the next. */
function pipe(m: MeshBuilder, mat: string, line: readonly Vec3[], r: number, n = 6): void {
  for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i]!;
    const b = line[i + 1]!;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const k = i + 2 < line.length ? (r * 0.9) / len : 0;
    bar(m, mat, a, [b[0] + (b[0] - a[0]) * k, b[1] + (b[1] - a[1]) * k, b[2] + (b[2] - a[2]) * k], r, n, true);
  }
}

/** A level face seen from above. */
function level(m: MeshBuilder, mat: string, u0: number, u1: number, y: number, z0: number, z1: number): void {
  const skin = new Skin();
  skin.quad(at(u0, y, z0), at(u1, y, z0), at(u1, y, z1), at(u0, y, z1), [0, 1, 0]);
  skin.draw(m, mat);
}

/** An upright post, r0 at its foot and r1 at its head. */
function post(m: MeshBuilder, mat: string, u: number, z: number, y0: number, y1: number, r0: number, r1 = r0, n = 8, top = true): void {
  const ring = (r: number): Ring => Array.from({ length: n }, (_, k): [number, number] => {
    const a = -((k + 0.5) / n) * Math.PI * 2;
    return [u - L / 2 + Math.cos(a) * r, z + Math.sin(a) * r];
  });
  m.loft(mat, ring(r0), y0, ring(r1), y1, top);
}

/** A railing along a line of (u, z) at height y: two bars seen from both sides, posts at every point and `pitch` between. */
function rail(m: MeshBuilder, line: ReadonlyArray<readonly [number, number]>, y: number, mat = "house", h = 1.1, pitch = 4): void {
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
        skin.quad(p(a, -0.08), p(b, -0.08), p(b, 0), p(a, 0), [nu * s, 0, nz * s]);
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
  const q = (da: number, dy: number): Vec3 => (Math.abs(face) === 1 ? at(p, y + (dy * h) / 2, a + (da * w) / 2) : at(a + (da * w) / 2, y + (dy * h) / 2, p));
  const s = face > 0 ? 1 : -1;
  skin.quad(q(-1, -1), q(1, -1), q(1, 1), q(-1, 1), Math.abs(face) === 1 ? [s, 0, 0] : [0, 0, s]);
}

/** A round port: a hexagon facing as `pane`. */
function port(skin: Skin, face: number, p: number, a: number, y: number, r = 0.3): void {
  const s = face > 0 ? 1 : -1;
  const pts = Array.from({ length: 6 }, (_, k): Vec3 => {
    const t = (k / 6) * Math.PI * 2;
    return Math.abs(face) === 1 ? at(p, y + Math.sin(t) * r, a + Math.cos(t) * r) : at(a + Math.cos(t) * r, y + Math.sin(t) * r, p);
  });
  for (let k = 1; k < 5; k++) skin.tri(pts[0]!, pts[k]!, pts[k + 1]!, Math.abs(face) === 1 ? [s, 0, 0] : [0, 0, s]);
}

/** A stair along u from (u0, y0) up to (u1, y1), `w` wide about z: two strings and its treads. */
function stair(m: MeshBuilder, mat: string, u0: number, y0: number, u1: number, y1: number, z: number, w = 0.9, steps = 5): void {
  for (const s of [1, -1]) bar(m, mat, [u0, y0, z + (s * w) / 2], [u1, y1, z + (s * w) / 2], 0.1, 4);
  for (let k = 1; k <= steps; k++) {
    const f = k / (steps + 1);
    const u = u0 + (u1 - u0) * f;
    solid(m, mat, u - 0.2, u + 0.2, y0 + (y1 - y0) * f - 0.03, y0 + (y1 - y0) * f + 0.03, z - w / 2, z + w / 2);
  }
}

/** A mooring winch with its drum along z: the bed, two cheeks and the rope between them. */
function winch(m: MeshBuilder, u: number, y: number, z: number, w = 3.4): void {
  block(m, "gearDark", u - 0.9, u + 0.9, y - 0.05, y + 0.5, z - w / 2, z + w / 2);
  for (const v of [-w / 2, w / 2 - 0.2]) bar(m, "gearDark", [u, y + 1.05, z + v], [u, y + 1.05, z + v + 0.2], 0.85, 7, true);
  bar(m, "rope", [u, y + 1.05, z - w / 2 + 0.2], [u, y + 1.05, z + w / 2 - 0.2], 0.55, 6);
  block(m, "gear", u - 0.5, u + 0.6, y - 0.05, y + 1.3, z + w / 2 + 0.2, z + w / 2 + 1);
}

// --- the hull ----------------------------------------------------------------------

/** The after end: where each waterline begins, the half-width of the transom (and of the skeg under it) there. */
const AFT_END: ReadonlyArray<readonly [number, number]> = [[0, 19], [3, 18], [7.5, 17], [8.3, 13], [9.2, 8], [10, 4.9], [DRAFT, 4.2], [17.5, 2], [DECK, 0]];
const AFT_HALF: ReadonlyArray<readonly [number, number]> = [[0, 0.4], [9, 0.4], [DRAFT, 1.5], [13, 2.9], [18.3, 6.6], [22, 8.3], [DECK, 8.7]];
const AFT_FULL: ReadonlyArray<readonly [number, number]> = [[0, 78], [5, 72], [DRAFT, 64], [18, 60], [DECK, 60]];
const AFT_POWER: ReadonlyArray<readonly [number, number]> = [[0, 1.3], [5, 1.5], [DRAFT, 2.1], [18, 2.8], [DECK, 3.2]];
/** The deck's half-breadth over the fore body: nearly straight to the stem, 30 degrees off the centre line. */
const FORE_DECK: ReadonlyArray<readonly [number, number]> = [[0, HB], [0.12, 21.9], [0.25, 21.5], [0.37, 20.6], [0.49, 19.1], [0.6, 17], [0.7, 14.3], [0.8, 10.8], [0.88, 7.2], [0.94, 3.9], [0.98, 1.4], [1, 0]];
const BILGE: ReadonlyArray<readonly [number, number]> = [[0, 2.6], [0.7, 0.9], [2.4, 0]];
/** The stem under the waterline, and the keel's line from the counter to the stem's foot. */
const STEM: ReadonlyArray<readonly [number, number]> = [[0, 271], [3, 275.5], [7, 277.8], [DRAFT, 278.7]];
const KEEL: ReadonlyArray<readonly [number, number]> = [[4.2, DRAFT], [4.9, 10], [8, 9.2], [13, 8.3], [17, 7.5], [18, 3], [19, 0], [271, 0], [275.5, 3], [277.8, 7], [278.7, DRAFT]];
const AFT = 78;
const FORE = 205;
/** Where the kit's hull ends aft: forward of it lies the waterline, abaft it the raked transom of `drawCounter`. */
const COUNTER = 4.2;

/** The deck edge: level to midships, then the sheer to the bow (the kit's formula). */
const deckAt = (u: number): number => DECK + SHEER * Math.pow(Math.max(0, (u - L / 2) / (L / 2)), 2);
const stemAt = (y: number): number => (y <= DRAFT ? lerpTable(STEM, y) : 278.7 + ((y - DRAFT) / (DECK + SHEER - DRAFT)) * (L - 278.7));

/** The hull's half-breadth at u on the waterline y. */
function breadth(u: number, y: number): number {
  const full = HB - lerpTable(BILGE, y);
  if (u < AFT) {
    const a = lerpTable(AFT_END, y);
    if (u < a - 1e-6) return 0;
    const z0 = lerpTable(AFT_HALF, y);
    const t = Math.min(1, (u - a) / (lerpTable(AFT_FULL, y) - a));
    return z0 + (full - z0) * (1 - Math.pow(1 - t, lerpTable(AFT_POWER, y)));
  }
  if (u <= FORE) return full;
  const t = (u - FORE) / (stemAt(y) - FORE);
  if (t >= 1) return 0;
  // fine at the waterline, fuller at the deck: the flare between
  const f = Math.min(1, Math.max(0, (y - DRAFT) / (deckAt(u) - DRAFT)));
  const low = full * Math.pow(1 - Math.pow(t, 2.1), 1.15);
  return low + (lerpTable(FORE_DECK, t) - low) * f;
}

const STATIONS = [COUNTER, 4.9, 6, 8, 10.5, 13, 15, 17, 18, 19, 21.5, 25, 31, 38, 46, 55, 64, AFT, 120, 165, FORE, 214, 222, 229, 235.5, 241.5, 247, 252, 256.5, 258, 260.5, 264, 267.5, 271, 273.3, 275.5, 277, 277.8, 278.7, 280, 281.4, 282.7, 283.8, 284.7, L];
const HEIGHTS = [0.7, 1.5, 2.4, 3.6, 5, 6, 7, 8.5, 10, DRAFT, 13, 14.5, 16, 17.5, 19, 20.5, 22, 23.5, DECK, 25.6, 26.2, DECK + SHEER];

/** The keel, then the stem up to the deck's end. */
const keelAt = (u: number): number => (u <= 278.7 ? lerpTable(KEEL, u) : DRAFT + ((u - 278.7) / (L - 278.7)) * (DECK + SHEER - DRAFT));

function sections(): HullSection[] {
  const top = DECK + SHEER;
  return STATIONS.map((u): HullSection => {
    const k = Math.min(keelAt(u), top - 0.01);
    const half: Array<readonly [number, number]> = [[k, u > 271 || (u > COUNTER && u < 19) ? (u > 271 ? 0 : 0.4) : breadth(u, k)]];
    for (const y of HEIGHTS) if (y > k + 0.02) half.push([y, u >= L ? 0 : breadth(u, Math.min(y, deckAt(u)))]);
    if (half.length === 1) half.push([top, 0]);
    return { u, half };
  });
}

/** The rudder under the counter and the screw before it, on the skeg's end. */
function drawSternGear(m: MeshBuilder): void {
  m.scope("rudder", () => {
    const ring = (u0: number): Ring => [[u0 - L / 2, 0], [11.9 - L / 2, 0.42], [13.3 - L / 2, 0], [11.9 - L / 2, -0.42]];
    m.loft("bottom", ring(8.4), 0.9, ring(7.9), 8.45, true);
    m.cap("bottom", ring(8.4), 0.9, false);
  });
  m.scope("propellers", () => {
    const r = 3.2;
    const y = 4.2;
    bar(m, "steel", [14.7, y, 0], [17.9, y, 0], 0.6, 8, true);
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2 + 0.3;
      const c = Math.cos(a);
      const e = Math.sin(a);
      // each blade a broad leaf, set askew
      const q = (d: number, w: number, du: number): Vec3 => at(15.5 + du, y + e * d + c * w, c * d - e * w);
      m.slab("steel", [q(0.4, -0.3, 0.2), q(r * 0.65, -0.85, 0.45), q(r, 0, 0), q(r * 0.65, 0.85, -0.45), q(0.4, 0.3, -0.2)], [0.08, 0, 0]);
    }
  });
}

/** Rows of the topsides from the waterline to the deck. */
const CUTS = [0.17, 0.37, 0.58, 0.79];

const HULL: HullForm = {
  length: L, beam: HB * 2, depth: DECK, draft: DRAFT, bow: "bulbous", stern: "transom", section: "round", entry: 0.28, run: 0.15, boot: 0, sheer: [0, SHEER], rudder: false, fine: true,
  lines: {
    keel: [...KEEL, ...STATIONS.filter((u) => u > 278.7).map((u): readonly [number, number] => [u, keelAt(u)])],
    sections: sections(),
    // the kit draws up to the stem's foot; the overhang forward of it is `drawTip`'s
    stations: STATIONS.filter((u) => u <= 278.7),
    cuts: CUTS,
    // light in the water a sister shows the bulb's back just under the loaded waterline; the rest of it is a guess
    bulb: [[262, 1.2, 2.6], [270, 2.5, 3.7], [277, 2.7, 3.6], [281, 2.1, 2.8], [283.4, 1.1, 1.5], [284.2, 0.03, 0.03]],
    bulbY: 5,
  },
};

/** The hull abaft the kit's last section: the raked transom, its two edges the knuckles the sides flare out from. */
function drawCounter(m: MeshBuilder): void {
  const ys = [DRAFT, ...CUTS.map((c) => DRAFT + (DECK - DRAFT) * c), DECK];
  const p = (y: number, t: number, s: number): Vec3 => {
    const a = lerpTable(AFT_END, y);
    const u = a + (COUNTER - a) * t;
    return at(u, y, s * breadth(u, y));
  };
  const skin = new Skin();
  const deck = new Skin();
  const ts = [0, 0.12, 0.35, 0.65, 1];
  for (let j = 0; j + 1 < ys.length; j++) {
    const [lo, hi] = [ys[j]!, ys[j + 1]!];
    skin.quad(p(lo, 0, -1), p(lo, 0, 1), p(hi, 0, 1), p(hi, 0, -1), [-1, 0, 0]);
    for (const s of [1, -1]) for (let i = 0; i + 1 < ts.length; i++) skin.quad(p(lo, ts[i]!, s), p(lo, ts[i + 1]!, s), p(hi, ts[i + 1]!, s), p(hi, ts[i]!, s), [-0.3, 0, s]);
  }
  for (let i = 0; i + 1 < ts.length; i++) deck.quad(p(DECK, ts[i]!, -1), p(DECK, ts[i + 1]!, -1), p(DECK, ts[i + 1]!, 1), p(DECK, ts[i]!, 1), [0, 1, 0]);
  skin.draw(m, "hull");
  deck.draw(m, "deck");
}

// --- the bow -----------------------------------------------------------------------

/** The overhang forward of the stem's foot: each waterline of the flare run out to its own end. */
function drawTip(m: MeshBuilder): void {
  const levels = [0, ...CUTS, 1];
  const along = [0, 0.25, 0.5, 0.75, 0.92, 1];
  const p = (f: number, t: number, s: number): Vec3 => {
    const u = 278.7 + (L - 278.7) * f * t;
    const y = DRAFT + (deckAt(u) - DRAFT) * f;
    return at(u, y, t === 1 || f === 0 ? 0 : s * breadth(u, y));
  };
  const skin = new Skin();
  const deck = new Skin();
  for (let i = 0; i + 1 < along.length; i++) {
    const a = along[i]!;
    const b = along[i + 1]!;
    for (const s of [1, -1]) for (let j = 0; j + 1 < levels.length; j++) skin.quad(p(levels[j]!, a, s), p(levels[j]!, b, s), p(levels[j + 1]!, b, s), p(levels[j + 1]!, a, s), [0.3, 0, s]);
    deck.quad(p(1, a, 1), p(1, b, 1), p(1, b, -1), p(1, a, -1), [0, 1, 0]);
  }
  skin.draw(m, "hull");
  deck.draw(m, "deck");
}

const BULWARK = [256.5, 258, 260.5, 264, 267.5, 271, 273.3, 275.5, 277, 277.8, 278.7, 280.35, 282, 283.65, 284.77, L];

function drawBow(m: MeshBuilder): void {
  m.scope("bow tip", () => drawTip(m));
  for (const s of [1, -1]) {
    m.scope(s > 0 ? "anchor S" : "anchor P", () => {
      // the round mouth of the hawse pipe, standing out of the flare; the anchor housed in it
      const z = breadth(273, 20.9);
      const d: Vec3 = [0.4, -0.3, 0.866 * s];
      const o = (k: number): Vec3 => [273 + d[0] * k, 20.9 + d[1] * k, z * s + d[2] * k];
      bar(m, "black", o(-1.5), o(0.65), 1.4, 12, true);
      const f = o(0.8);
      bar(m, "gearDark", [f[0], f[1] + 0.6, f[2]], [f[0] + 0.1, f[1] - 1.3, f[2]], 0.25, 5, true);
      bar(m, "gearDark", [f[0] - 0.9, f[1] - 1.3, f[2] - 0.45 * s], [f[0] + 0.9, f[1] - 1.3, f[2] + 0.1 * s], 0.32, 5, true);
      for (const k of [1, -1]) bar(m, "gearDark", [f[0] + 0.8 * k, f[1] - 1.3, f[2] - 0.15 * s], [f[0] + 1 * k, f[1] + 0.3, f[2] + 0.1 * s], 0.2, 4, true);
    });
  }
  m.scope("bulwark", () => {
    // it carries the flare on, its after end sloping down to the deck's edge
    const p = (u: number, up: number, off: number): Vec3 => {
      const z = breadth(Math.min(u, L - 0.001), deckAt(u));
      const h = u < 257 ? 0.03 : 1.1;
      return at(off > 0 && u >= L ? u - 0.45 : u, deckAt(u) - (up === 0 ? 0.06 : 0) + up * h, Math.max(0, z + up * h * 0.25 * Math.min(1, z / 3) + (off === 0 && up === 0 && u < L ? 0.05 : 0) - off));
    };
    const side = (q: Vec3, s: number): Vec3 => [q[0], q[1], q[2] * s];
    for (const s of [1, -1]) {
      const out = new Skin();
      const inn = new Skin();
      const cap = new Skin();
      for (let i = 0; i + 1 < BULWARK.length; i++) {
        const [a, b] = [BULWARK[i]!, BULWARK[i + 1]!];
        out.quad(side(p(a, 0, 0), s), side(p(b, 0, 0), s), side(p(b, 1, 0), s), side(p(a, 1, 0), s), [0.5, 0, s]);
        inn.quad(side(p(a, 0, 0.25), s), side(p(b, 0, 0.25), s), side(p(b, 1, 0.25), s), side(p(a, 1, 0.25), s), [-0.5, 0, -s]);
        cap.quad(side(p(a, 1, 0), s), side(p(b, 1, 0), s), side(p(b, 1, 0.25), s), side(p(a, 1, 0.25), s), [0, 1, 0]);
      }
      out.draw(m, "hull");
      inn.draw(m, "deck");
      cap.draw(m, "hull");
    }
  });
  m.scope("marks", () => {
    const white = new Skin();
    const dark = new Skin();
    for (const s of [1, -1]) {
      const q = (u: number, y: number, o = 0.08): Vec3 => at(u, y, s * (breadth(u, y) + o));
      const mark = (skin: Skin, u0: number, u1: number, y0: number, y1: number, o = 0.08): void => skin.quad(q(u0, y0, o), q(u1, y0, o), q(u1, y1, o), q(u0, y1, o), [0, 0, s]);
      // where the tugs push: a bar under a cross piece; the load line's bar; the draught marks at both ends and midships
      for (const u of [58.3, 89.8, 144.8, 184, 230.3, 249.8]) {
        mark(white, u - 0.16, u + 0.16, 14.6, 16.3);
        mark(white, u - 0.75, u + 0.75, 16.4, 16.9);
      }
      mark(white, 81, 81.4, 14.4, 16.8);
      for (const u of [14, 142.6, 273.5]) for (let k = 0; k < 5; k++) mark(white, u - 0.16, u + 0.16, 11.8 + k * 0.75, 12.05 + k * 0.75);
      // the bulb's sign on the bow
      mark(white, 276.3, 276.9, 20, 21.5);
      mark(white, 276.95, 277.8, 20, 20.7);
      // the mooring pipes through the bulwark
      for (const u of [264.5, 269.5, 271.5, 274.6, 277, 281.6]) {
        const z = (y: number): number => breadth(u, deckAt(u)) + y * 0.25 + 0.1;
        const y = deckAt(u);
        const k = (breadth(u + 0.5, deckAt(u)) - breadth(u - 0.5, deckAt(u))) * 0.6;
        const w = (du: number, dy: number): Vec3 => at(u + du, y + dy, s * (z(dy) + du * k));
        dark.quad(w(-0.6, 0.25), w(0.6, 0.25), w(0.6, 0.8), w(-0.6, 0.8), [0, 0, s]);
      }
    }
    white.draw(m, "white");
    dark.draw(m, "black");
  });
  m.scope("foremast", () => {
    // the house at the first cover's foot, the long store under the mast, the boxes on it
    block(m, "gear", 241.4, 247, DECK - 0.05, 28.3, -2.7, 2.7);
    block(m, "gear", 242.6, 243.9, 28.25, 29.6, -2.2, -0.8);
    block(m, "gear", 244.6, 245.8, 28.25, 29.5, 1, 2.3);
    rail(m, [[241.6, -2.6], [246.9, -2.6], [246.9, 2.6], [243.4, 2.6]], 28.3, "gear");
    block(m, "gear", 258.8, 267.4, deckAt(258) - 0.05, 27.9, -2.1, 2.1);
    block(m, "gear", 268, 270.4, deckAt(268) - 0.05, 27.7, 0.8, 2.6);
    rail(m, [[259, -2], [267.2, -2], [267.2, 2], [259, 2], [259, -2]], 27.9, "gear");
    solid(m, "gear", 247, 258.9, 26.9, 27.05, -0.5, 0.5);
    for (const u of [250, 253, 256]) block(m, "gear", u - 0.1, u + 0.1, deckAt(u) - 0.05, 26.95, -0.3, 0.3, false);
    // the mast: a plated box growing thinner, its steps, the radar and the light on the platform
    const ring = (h: number): Ring => [[261 - h - L / 2, 0.9 - h], [261 - h - L / 2, 0.9 + h], [261 + h - L / 2, 0.9 + h], [261 + h - L / 2, 0.9 - h]];
    m.loft("gear", ring(1.15), 27.85, ring(0.75), 38.9, false);
    solid(m, "gear", 259.4, 262.6, 38.85, 39.02, -0.7, 2.5);
    rail(m, [[259.5, -0.6], [262.5, -0.6], [262.5, 2.4], [259.5, 2.4], [259.5, -0.6]], 39.02, "gear", 1, 3.1);
    post(m, "gear", 261, 0.9, 39, 40.5, 0.28, 0.24);
    solid(m, "white", 260.8, 261.2, 40.55, 40.85, -0.7, 2.5);
    post(m, "gear", 260.3, 1.9, 39, 41.3, 0.07, 0.07, 5);
    for (const [y, s] of [[31.4, 1], [34.4, -1], [36.6, 1]] as Array<[number, number]>) {
      solid(m, "gear", 260.3, 261.7, y - 0.12, y, 0.9 + s * 0.7, 0.9 + s * 1.9);
      bar(m, "black", [261, y + 0.35, 0.9 + s * 1.4], [261.5, y + 0.25, 0.9 + s * 1.5], 0.25, 6, true);
    }
    // the jackstaff with its stays, the stores crane to port
    const e = deckAt(282);
    post(m, "gear", 282.6, 0, e - 0.05, e + 4.6, 0.1, 0.05, 5);
    for (const s of [1, -1]) bar(m, "gear", [282.5, e + 2.2, 0], [281.3, e, s * 1], 0.05, 3);
    post(m, "gear", 272.6, 0, deckAt(272) - 0.05, 36.5, 0.12, 0.05, 5);
    post(m, "gear", 266.2, -5.6, deckAt(266) - 0.05, 29.8, 0.28, 0.24, 8);
    bar(m, "gear", [266.3, 29.7, -5.6], [262.4, 28.8, -5.6], 0.2, 5, true);
  });
  m.scope("anchor gear", () => {
    for (const s of [1, -1]) {
      const y = deckAt(266);
      const z = s * 5;
      // the windlass: its bed, the shaft, the cable lifter, the drums and the rope on them
      block(m, "gearDark", 265.2, 267.6, y - 0.05, y + 0.55, z - 2.6, z + 2.6);
      bar(m, "gearDark", [266.4, y + 1.2, z - 2.7], [266.4, y + 1.2, z + 2.7], 0.25, 6, true);
      for (const k of [-2.4, -0.9, 0.9, 2.2]) bar(m, "gearDark", [266.4, y + 1.2, z + k], [266.4, y + 1.2, z + k + 0.22], 0.95, 7, true);
      bar(m, "rope", [266.4, y + 1.2, z - 2.2], [266.4, y + 1.2, z - 0.9], 0.62, 7);
      // the chain over its stopper to the hawse pipe
      bar(m, "gearDark", [267, y + 0.9, z + 1], [273.6, deckAt(273) + 0.3, z + 1], 0.2, 4);
      block(m, "gearDark", 270, 271.4, deckAt(270) - 0.05, deckAt(270) + 1, z + 0.5, z + 1.5);
      post(m, "gearDark", 273.8, z + 1, deckAt(273) - 0.05, deckAt(273) + 0.55, 0.7, 0.55);
      // the white mushroom vents, two and two
      for (const [u, k] of [[274.6, 3.2], [276, 2.6], [255, 9.5], [253.3, 10.3]] as Array<[number, number]>) {
        post(m, "gear", u, s * k, deckAt(u) - 0.05, deckAt(u) + 0.8, 0.45, 0.45, 6, false);
        bar(m, "white", [u - 0.75, deckAt(u) + 1.05, s * k], [u + 0.75, deckAt(u) + 1.05, s * k], 0.62, 7, true);
      }
      // the mooring winches abreast of the foremost cover
      winch(m, 252.5, deckAt(252.5), s * 6.5);
      winch(m, 257, deckAt(257), s * 8.6);
    }
  });
}

// --- the covers --------------------------------------------------------------------

const SIDES = 36;

/** A point of a cover at `a` round its axis (0 forward, a quarter turn starboard), `th` down from the crown, r from the centre. */
const onCover = (c: number, a: number, th: number, r: number): Vec3 => at(c + Math.cos(a) * Math.sin(th) * r, CY + Math.cos(th) * r, Math.sin(a) * Math.sin(th) * r);

function drawCovers(m: MeshBuilder): void {
  // down to a hand's breadth under the deck
  const low = Math.acos((DECK - 0.1 - CY) / R);
  const rows = [0, 0.18, 0.36, 0.54, 0.72, 0.9, 1.07, 1.23, low];
  COVERS.forEach((c, i) => {
    m.scope(`cover ${i + 1}`, () => {
      const shell = new Skin();
      for (let j = 0; j + 1 < rows.length; j++) {
        for (let k = 0; k < SIDES; k++) {
          const a0 = (k / SIDES) * Math.PI * 2;
          const a1 = ((k + 1) / SIDES) * Math.PI * 2;
          const am = (a0 + a1) / 2;
          const out: Vec3 = [Math.cos(am) * Math.sin(rows[j + 1]!), Math.cos(rows[j]!), Math.sin(am) * Math.sin(rows[j + 1]!)];
          shell.quad(onCover(c, a0, rows[j]!, R), onCover(c, a1, rows[j]!, R), onCover(c, a1, rows[j + 1]!, R), onCover(c, a0, rows[j + 1]!, R), out);
        }
      }
      shell.draw(m, "tank");
      // the four raised seams from the crown to the deck
      const seam = new Skin();
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2;
        const lat: Vec3 = [-Math.sin(a), 0, Math.cos(a)];
        const p = (th: number, w: number, r: number): Vec3 => {
          const q = onCover(c, a, th, r);
          return [q[0] + lat[0] * w, q[1], q[2] + lat[2] * w];
        };
        for (let j = 1; j + 1 < rows.length; j++) {
          const [t0, t1] = [rows[j]!, rows[j + 1]!];
          const out: Vec3 = [Math.cos(a) * Math.sin(t1), Math.cos(t0), Math.sin(a) * Math.sin(t1)];
          seam.quad(p(t0, -0.45, R + 0.28), p(t0, 0.45, R + 0.28), p(t1, 0.45, R + 0.28), p(t1, -0.45, R + 0.28), out);
          for (const s of [1, -1]) seam.quad(p(t0, s * 0.45, R + 0.28), p(t1, s * 0.45, R + 0.28), p(t1, s * 0.45, R - 0.15), p(t0, s * 0.45, R - 0.15), [lat[0] * s, 0, lat[2] * s]);
        }
      }
      seam.draw(m, "seam");
    });
    m.scope(`tank dome ${i + 1}`, () => drawDome(m, c, i));
  });
  m.scope("cover stair", () => {
    // from the last dome down the forward side to the house at its foot, in two flights with a landing
    const c = COVERS[4]!;
    const p = (th: number): Vec3 => [c + Math.sin(th) * (R + 0.75), CY + Math.cos(th) * (R + 0.75), 1.9];
    const ths = [0.3, 0.5, 0.7, 0.88];
    for (let k = 0; k + 1 < ths.length; k++) {
      const [a, b] = [p(ths[k]!), p(ths[k + 1]!)];
      stair(m, "gear", a[0], a[1], b[0], b[1], 1.9, 1, 4);
      for (const s of [1, -1]) {
        bar(m, "gear", [a[0], a[1] + 1.05, 1.9 + s * 0.5], [b[0], b[1] + 1.05, 1.9 + s * 0.5], 0.05, 4);
        bar(m, "gear", [b[0], b[1], 1.9 + s * 0.5], [b[0], b[1] + 1.05, 1.9 + s * 0.5], 0.05, 4);
      }
    }
    const e = p(0.88);
    solid(m, "gear", e[0] - 0.2, e[0] + 1.3, e[1] - 0.12, e[1], 1.2, 2.6);
    for (const z of [1.3, 2.5]) bar(m, "gear", [e[0] + 1.2, e[1] - 0.1, z], [e[0] + 1.2, coverY(Math.hypot(e[0] + 1.2 - c, z)) - 0.1, z], 0.09, 4);
    stair(m, "gear", e[0] + 1.2, e[1], 245, 28.3, 1.9, 1, 5);
    for (const s of [1, -1]) bar(m, "gear", [e[0] + 1.2, e[1] + 1.05, 1.9 + s * 0.5], [245, 29.35, 1.9 + s * 0.5], 0.05, 4);
  });
}

const CROWN = CY + R;

/** What stands on a cover's crown: the platform, the dome with its loops and boxes, the vent pipe, the crossover to the rack. */
function drawDome(m: MeshBuilder, c: number, i: number): void {
  const y = CROWN + 0.75;
  solid(m, "gear", c - 4.2, c + 4.2, y - 0.15, y, -3.4, 3);
  for (const u of [-3.8, 3.8]) for (const z of [-3, 2.6]) block(m, "gear", c + u - 0.1, c + u + 0.1, coverY(Math.hypot(u, z)) - 0.1, y - 0.1, z - 0.1, z + 0.1, false);
  rail(m, [[c - 4.1, 2.9], [c - 4.1, -3.3], [c + 4.1, -3.3], [c + 4.1, 2.9]], y, "gear", 1.1, 2.8);
  post(m, "gear", c, -0.2, CROWN - 0.1, y + 0.95, 1.5, 1.5, 10);
  // the pump's box, a lower locker, the red extinguisher
  block(m, "gear", c - 2.9, c - 1.5, y - 0.05, y + 2.3, 0.2, 1.7);
  post(m, "gearDark", c - 2.2, 0.9, y + 2.25, y + 2.8, 0.3, 0.3, 6);
  block(m, "gear", c + 1.9, c + 3.1, y - 0.05, y + 1.2, -2.6, -1.2);
  block(m, "red", c + 2.4, c + 2.9, y - 0.05, y + 1.3, 1.2, 1.7);
  // the brown safety valves' loop and the vent: upright on three covers, bent forward over the other two
  const vu = c - 1.6;
  const vz = -1;
  pipe(m, "vent", [[c + 0.8, y + 2.3, vz], [vu - 2, y + 2.3, vz], [vu - 2, y + 0.6, vz], [vu, y + 0.6, vz]], 0.3);
  pipe(m, "vent", [[c + 0.8, y + 0.7, vz], [c + 0.8, y + 1.7, vz], [c + 3, y + 1.7, vz], [c + 3, y + 0.3, vz]], 0.24, 5);
  const bent = i === 0 || i === 3;
  const top = 46;
  if (bent) {
    pipe(m, "vent", [[vu, y - 0.1, vz], [vu, 43.9, vz], [vu + 5.2, 43.9, vz], [vu + 5.2, top - 0.1, vz]], 0.36, 7);
    bar(m, "gear", [vu + 4.6, y, vz], [vu + 4.6, 43.7, vz], 0.08, 4);
  } else pipe(m, "vent", [[vu, y - 0.1, vz], [vu, top, vz]], 0.38, 7);
  const mu = bent ? vu + 5.2 : vu;
  post(m, "vent", mu, vz, top - 0.45, top + 0.12, 0.4, 0.68, 7);
  // the vapour crossover: out of the dome, up and over to the rack's big pipe
  pipe(m, "gear", [[c - 1, y + 1.5, -0.2], [c - 6.2, y + 1.5, -0.2], [c - 6.2, y + 1.5, 6.9], [c - 6.2, MAIN, 6.9]], 0.32, 7);
}

// --- the pipe rack -----------------------------------------------------------------

/** The height of the rack's vapour main; its walkway lies 0.3 m over it. The trestles stand between the covers. */
const MAIN = 39.55;
const TRESTLES = [87.9, 127.4, 167.2, 206.6];
const POSTS = [88.7, 127.6, 164.8, 199.5, 226.1];

function drawRack(m: MeshBuilder): void {
  const [u0, u1] = [46, 231.4];
  m.scope("girders", () => {
    solid(m, "gear", u0, u1, 38.45, 38.97, 7.15, 7.55);
    solid(m, "gear", u0, u1, 39.3, 39.78, 3.2, 3.5);
    solid(m, "walk", u0 + 0.1, u1 - 0.1, 39.72, 39.84, 3.1, 4.6);
    for (const u of spread(49, 230.5, 28)) solid(m, "gear", u - 0.13, u + 0.13, 38.93, 39.15, 4.4, 7.95);
    rail(m, [[u0 + 3, 3.15], [u1 - 0.1, 3.15]], 39.84, "gear", 1.1, 7.5);
  });
  m.scope("cargo lines", () => {
    // the big vapour main outboard, the liquid lines beside it, the small ones under the walkway
    for (const [z, r, a, b] of [[7.1, 0.46, 47.5, 229.5], [6, 0.3, 49, 226], [5.2, 0.22, 58, 229]] as Array<[number, number, number, number]>) bar(m, "line", [a, 39.09 + r, z], [b, 39.09 + r, z], r, 8, true);
    // the big main turns down the house's front to the deck
    pipe(m, "line", [[49, 39.39, 6], [47.4, 39.39, 6], [47.4, DECK, 6]], 0.34, 7);
    for (const u of [50.5, 229.3]) solid(m, "gear", u - 0.15, u + 0.15, 38.9, 40.3, 6.5, 7.7);
  });
  m.scope("trestles", () => {
    TRESTLES.forEach((u) => {
      for (const z of [3.35, 7.35]) {
        post(m, "gear", u, z, DECK - 0.05, z < 5 ? 39.4 : 38.6, 0.34, 0.34, 7, false);
        for (const s of [1, -1]) {
          bar(m, "gear", [u, 32.6, z], [u + s * 7, 38.75, z], 0.17, 4);
          bar(m, "gear", [u, 38.75, z], [u + s * 3.3, 35.5, z], 0.13, 4);
        }
      }
      for (const y of [28.8, 33.2]) bar(m, "gear", [u, y, 3.35], [u, y, 7.35], 0.14, 4);
      bar(m, "gear", [u, 33.3, 3.35], [u, 36.9, 7.35], 0.1, 4);
      bar(m, "gear", [u, 28.9, 7.35], [u, 33.1, 3.35], 0.1, 4);
    });
    // the struts down to the covers' shoulders
    for (const c of COVERS) {
      for (const d of [-9.5, -5.5, 5.5, 9.5]) for (const z of Math.abs(d) < 6 ? [7.35] : [3.35, 7.35]) {
        const y = coverY(Math.hypot(d, z)) - 0.15;
        if (y < 38.3) bar(m, "gear", [c + d, 38.8, z], [c + d, y, z], 0.13, 4);
      }
      for (const s of [1, -1]) {
        const foot = c + s * 11.5;
        bar(m, "gear", [foot - s * 1.5, 38.8, 7.35], [foot, coverY(Math.hypot(11.5, 8.6)) - 0.1, 8.6], 0.14, 4);
        // the round manholes' rims on the shoulder
        const h = (r: number): Vec3 => {
          const q = onCover(c, Math.PI / 2 + s * 0.55, 0.62, r);
          return [q[0] + L / 2, q[1], q[2]];
        };
        bar(m, "seam", h(R - 0.3), h(R + 0.22), 0.75, 9, true);
      }
    }
  });
  m.scope("posts", () => {
    // the light and aerial posts on the rack, a small cross head on each, and the tall pole at the fourth trestle
    for (const u of POSTS) {
      post(m, "gear", u, 4.9, 39.1, 45.6, 0.3, 0.26, 7);
      solid(m, "gear", u - 0.85, u + 0.85, 45.55, 45.68, 4.05, 5.75);
      post(m, "gear", u, 4.9, 45.65, 46.3, 0.07, 0.07, 4);
      for (const s of [1, -1]) bar(m, "white", [u + s * 0.6, 45.9, 4.9], [u + s * 0.95, 45.8, 4.9], 0.2, 5, true);
    }
    post(m, "gear", 205.2, 8.3, DECK - 0.05, 45.7, 0.42, 0.34, 8);
    solid(m, "gear", 204.4, 206, 45.65, 45.8, 7.5, 9.1);
  });
}

// --- the manifold ------------------------------------------------------------------

const ROOF = 29.2;

function drawManifold(m: MeshBuilder): void {
  for (const s of [1, -1]) {
    m.scope(s > 0 ? "starboard" : "port", () => {
      // the house against the covers' feet, its roof the working platform out to the ship's side
      block(m, "gear", 157, 174.5, DECK - 0.05, ROOF - 0.2, s * 9.5, s * 17.9, false);
      solid(m, "gear", 155.2, 178, ROOF - 0.22, ROOF, s * 9.5, s * 18.4);
      solid(m, "gear", 170.5, 177.5, ROOF - 0.22, ROOF, s * 18.4, s * 20.9);
      const dark = new Skin();
      for (const [u, y, w, h] of [[166, 28, 2.8, 1], [171.8, 28, 4.2, 1], [161, 26.2, 1, 2.1], [173.4, 26.2, 1, 2.1]] as Array<[number, number, number, number]>) pane(dark, 2 * s, s * 17.94, u, y, w, h);
      dark.draw(m, "gearDark");
      // the sloping canopy over the side, gabled at its middle
      const can = new Skin();
      const e = (u: number, out: boolean): Vec3 => at(u, (out ? 27.95 : ROOF + 0.05) + (Math.abs(u - 164.5) < 0.1 ? 0.55 : 0), s * (out ? 21.9 : 18.35));
      for (const [a, b] of [[155.2, 164.5], [164.5, 170.5]] as Array<[number, number]>) {
        can.quad(e(a, false), e(b, false), e(b, true), e(a, true), [0, 1, 0]);
        const d = (q: Vec3): Vec3 => [q[0], q[1] - 0.15, q[2]];
        can.quad(d(e(a, false)), d(e(b, false)), d(e(b, true)), d(e(a, true)), [0, -1, 0]);
        can.quad(e(a, true), e(b, true), d(e(b, true)), d(e(a, true)), [0, 0, s]);
      }
      can.draw(m, "canopyRoof");
      for (const u of [155.4, 160, 164.5, 170.3]) bar(m, "gear", [u, DECK - 0.05, s * 21.7], [u, u === 164.5 ? 28.4 : 27.85, s * 21.7], 0.1, 5);
      for (const u of [173.8, 177.2]) bar(m, "gear", [u, DECK - 0.05, s * 20.6], [u, ROOF - 0.2, s * 20.6], 0.15, 5);
      // the drip trays on deck at the ship's side
      block(m, "gear", 165, 179, DECK - 0.05, DECK + 0.55, s * 18.8, s * 21.5);
      // the loading arms' flanges over the side, each line with its valve and hand wheel
      spread(160, 176.4, 6).forEach((u, k) => {
        const y = 30.5;
        const r = k === 2 ? 0.36 : 0.3;
        bar(m, "line", [u, y, s * (9.7 + (k % 2))], [u, y, s * 20.9], r, 6, true);
        for (const z of [20.75, 18.6]) bar(m, k % 2 ? "vent" : "steel", [u, y, s * z], [u, y, s * (z + 0.22)], r + 0.22, 6, true);
        block(m, k % 3 === 0 ? "red" : "vent", u - 0.25, u + 0.25, y + 0.25, y + 1.15, s * 17.5 - 0.25, s * 17.5 + 0.25);
        bar(m, "vent", [u, y + 1.1, s * 17.5], [u, y + 1.2, s * 17.5], 0.45, 6, true);
        block(m, "gear", u - 0.12, u + 0.12, ROOF - 0.02, y - 0.1, s * 19.8 - 0.12, s * 19.8 + 0.12, false);
      });
      // the headers across them, rising inboard to the rack
      for (const [z, y, r] of [[10.2, 30.5, 0.42], [12.4, 31.5, 0.34]] as Array<[number, number, number]>) bar(m, "line", [156.5, y, s * z], [177.5, y, s * z], r, 7, true);
      for (const u of [158, 164.5, 171, 177]) for (const z of [12.4]) block(m, "gear", u - 0.12, u + 0.12, ROOF - 0.02, 31.2, s * z - 0.12, s * z + 0.12, false);
      const inner = s > 0 ? 7.1 : 3.4;
      pipe(m, "line", [[166.1, 31.5, s * 12.4], [166.1, 35, s * 10], [166.1, 40.6, inner]], 0.32, 6);
      pipe(m, "line", [[168.6, 30.5, s * 10.2], [168.6, 35, s * 9], [168.6, 40.6, s > 0 ? 6 : 3.2]], 0.34, 6);
      // the red foam monitor and lockers, the railing, the stairs at both ends
      block(m, "red", 155.8, 157.2, ROOF - 0.02, ROOF + 1.6, s * 15.3, s * 17);
      post(m, "red", 158.3, s * 16.6, ROOF - 0.02, ROOF + 1.3, 0.4, 0.4, 6);
      bar(m, "red", [158.1, ROOF + 1.4, s * 16.6], [158.9, ROOF + 1.9, s * 18.2], 0.18, 6, true);
      rail(m, [[155.3, s * 9.7], [155.3, s * 18.3], [159.5, s * 18.3]], ROOF, "gear", 1.1, 2.4);
      rail(m, [[177.4, s * 20.8], [177.4, s * 18.3], [177.9, s * 18.3], [177.9, s * 9.7]], ROOF, "gear", 1.1, 2.4);
      stair(m, "gear", 184, DECK, 178, ROOF, s * 17.2, 1, 4);
      for (const k of [16.7, 17.7]) bar(m, "gear", [184, DECK + 1.1, s * k], [178, ROOF + 1.1, s * k], 0.06, 4);
      stair(m, "gear", 150, DECK, 155.2, ROOF, s * 16.4, 1, 4);
      for (const k of [15.9, 16.9]) bar(m, "gear", [150, DECK + 1.1, s * k], [155.2, ROOF + 1.1, s * k], 0.06, 4);
      // the hose derrick: a post, its jib topped up over the lines
      post(m, "gear", 164, s * 14.6, ROOF - 0.02, 35.2, 0.3, 0.22, 8);
      bar(m, "gear", [164.2, ROOF + 1.2, s * 14.6], [170.6, 36.2, s * 16.4], 0.16, 5, true);
    });
  }
  m.scope("crane tower", () => {
    // between the third and fourth covers to starboard, up to the rack: two floors, the winch house, the red winch and boom
    for (const u of [164.4, 169.9]) for (const z of [8.9, 11.9]) bar(m, "gear", [u, ROOF - 0.1, z], [u, 35.8, z], 0.2, 5);
    solid(m, "gear", 163.8, 170.5, 32.6, 32.8, 8.3, 12.6);
    solid(m, "gear", 163.8, 170.5, 35.7, 35.9, 8.3, 12.6);
    block(m, "gear", 165, 169, 32.75, 35.75, 9, 11.8, false);
    const dark = new Skin();
    for (const u of [166, 168]) pane(dark, 2, 11.84, u, 34.5, 1, 1);
    pane(dark, 1, 169.04, 10.4, 34, 0.9, 2);
    dark.draw(m, "gearDark");
    rail(m, [[163.9, 8.4], [163.9, 12.5], [170.4, 12.5], [170.4, 8.4]], 35.9, "gear", 1.1, 2.2);
    rail(m, [[163.9, 8.4], [163.9, 12.5], [170.4, 12.5], [170.4, 8.4]], 32.8, "gear", 1.1, 2.2);
    block(m, "red", 165.4, 167, 35.85, 36.8, 9.4, 11.2);
    bar(m, "red", [165.4, 37.1, 10.3], [167, 37.1, 10.3], 0.6, 8, true);
    bar(m, "red", [166.6, 36.6, 11], [168.6, 38.3, 12], 0.18, 5, true);
    // the drum tank abaft it
    post(m, "gear", 161.9, 10.2, ROOF - 0.02, 36, 1.35, 1.35, 10);
    post(m, "gear", 161.9, 10.2, 35.98, 36.6, 1.35, 0.5, 10);
    bar(m, "red", [165.6, 35.85, 12], [165.6, 37.9, 12], 0.24, 6, true);
    stair(m, "gear", 163.7, ROOF, 169.5, 32.8, 13.1, 0.9, 5);
    stair(m, "gear", 170.5, 32.8, 165, 35.9, 13.1, 0.9, 5);
    // its like to port carries only the fire gear
    for (const u of [165, 169.4]) for (const z of [-8.9, -11.6]) bar(m, "gear", [u, ROOF - 0.1, z], [u, 34.6, z], 0.18, 5);
    solid(m, "gear", 164.4, 170, 34.5, 34.7, -12.1, -8.4);
    rail(m, [[164.5, -8.5], [164.5, -12], [169.9, -12], [169.9, -8.5]], 34.7, "gear", 1.1, 2.2);
    block(m, "red", 165.4, 167, 34.65, 35.9, -11.4, -9.4);
    bar(m, "red", [168.3, 34.6, -10.4], [168.3, 36.4, -10.4], 0.7, 8, true);
    block(m, "gear", 165.6, 168.8, ROOF - 0.02, 31.9, -11.5, -9.2);
  });
}

// --- the deck ----------------------------------------------------------------------

function drawDeck(m: MeshBuilder): void {
  m.scope("pipe gallery", () => {
    // along the starboard side only: the lines on tall posts from the house to the manifold and on to the fourth trestle
    for (const [a, b] of [[48, 154.6], [178.5, 206.5]] as Array<[number, number]>) {
      const fwd = a > 100;
      bar(m, fwd ? "vent" : "line", [a, 28.75, 19.9], [b, 28.75, 19.9], fwd ? 0.34 : 0.24, 6, true);
      bar(m, "line", [a, 28.5, 20.6], [b, 28.5, 20.6], 0.17, 5, true);
      bar(m, "line", [a, 27.9, 20.6], [b, 27.9, 20.6], 0.14, 5, true);
      for (const u of spread(a + 0.6, b - 0.6, fwd ? 4 : 9)) {
        block(m, "gear", u - 0.11, u + 0.11, DECK - 0.05, 28.35, 20.15, 20.37, false);
        solid(m, "gear", u - 0.11, u + 0.11, 28.18, 28.34, 19.5, 20.9);
      }
    }
    pipe(m, "vent", [[206.4, 28.75, 19.9], [207.5, 28.75, 19.9], [207.5, 28.75, 8.4], [207.5, 39, 7.3]], 0.34, 6);
    // the fire main and the ballast line low on the port side
    bar(m, "red", [50, 25.65, -20.3], [232, 25.65, -20.3], 0.2, 5, true);
    bar(m, "line", [50, 25.65, -19.6], [232, 25.65, -19.6], 0.24, 5, true);
    for (const u of spread(52, 230, 13)) block(m, "gear", u - 0.15, u + 0.15, DECK - 0.05, 25.5, -20.6, -19.3);
  });
  m.scope("nitrogen tank", () => {
    bar(m, "white", [123.6, 26.9, 19], [130.6, 26.9, 19], 1.15, 12, true);
    for (const s of [0, 1]) {
      const a = s ? 130.55 : 123.65;
      const b = s ? 131.2 : 123;
      m.sweep("white", "x", Array.from({ length: 12 }, (_, k): [number, number] => [19 + Math.cos((k / 12) * Math.PI * 2) * (s ? 1.15 : 0.6), 26.9 + Math.sin((k / 12) * Math.PI * 2) * (s ? 1.15 : 0.6)]), Math.min(a, b) - L / 2,
        Array.from({ length: 12 }, (_, k): [number, number] => [19 + Math.cos((k / 12) * Math.PI * 2) * (s ? 0.6 : 1.15), 26.9 + Math.sin((k / 12) * Math.PI * 2) * (s ? 0.6 : 1.15)]), Math.max(a, b) - L / 2, true);
    }
    for (const u of [125, 129.2]) block(m, "gear", u - 0.3, u + 0.3, DECK - 0.05, 26.2, 18.1, 19.9);
    post(m, "gearDark", 121.9, 19.4, DECK - 0.05, 29.6, 0.3, 0.3, 6);
  });
  m.scope("fire stations", () => {
    for (const [u, s] of [[62, 1], [93, 1], [113, 1], [140, 1], [194, 1], [80, -1], [112, -1], [150, -1], [190, -1], [210, -1]] as Array<[number, number]>) {
      block(m, "red", u - 0.8, u + 0.8, DECK - 0.05, DECK + 1.7, s * 18.3 - 0.5, s * 18.3 + 0.5);
      post(m, "red", u + 1.8, s * 18.3, DECK - 0.05, DECK + 2, 0.28, 0.28, 6);
      post(m, "gear", u - 2, s * 19, DECK - 0.05, DECK + 1.3, 0.3, 0.3, 5, false);
      post(m, "gear", u - 2, s * 19, DECK + 1.2, DECK + 1.7, 0.6, 0.45, 6);
    }
  });
  m.scope("mooring", () => {
    for (const s of [1, -1]) {
      winch(m, 206.6, DECK, s * 14.6, 3);
      winch(m, 50.6, DECK, s * 17, 3);
      for (const u of [8, 31, 53, 88, 127, 148, 199, 238]) {
        const e = breadth(u, DECK);
        const d = deckAt(u) - 0.05;
        block(m, "gearDark", u - 0.9, u + 0.9, d, d + 0.9, s * (e - 0.55) - 0.25, s * (e - 0.55) + 0.25);
        for (const k of [0, 1]) post(m, "gearDark", u + k, s * (e - 2), d, d + 0.95, 0.3, 0.3, 6);
      }
    }
  });
  m.scope("accommodation ladders", () => {
    for (const s of [1, -1]) {
      const z = s * (HB + 0.25);
      const d = -1 * s;
      m.slab("steel", [at(81.6, 14.3, s * (HB + 1.15)), at(96, 24.9, s * (HB + 1.15)), at(96, 25.5, s * (HB + 1.15)), at(81.6, 14.9, s * (HB + 1.15))], [0, 0, 0.9 * d]);
      solid(m, "steel", 95.9, 97.8, 24.95, 25.1, s * (HB - 0.7), s * (HB + 1.2));
      solid(m, "steel", 79.8, 81.7, 14.2, 14.35, s * (HB + 0.25), s * (HB + 1.15));
      for (const k of [0.05, 0.85]) {
        bar(m, "gear", [81.6, 15.9, z + s * k], [96, 26.5, z + s * k], 0.05, 4);
        for (const u of [81.7, 85.3, 88.9, 92.5, 95.9]) bar(m, "gear", [u, 14.8 + (u - 81.6) * 0.736, z + s * k], [u, 15.9 + (u - 81.6) * 0.736, z + s * k], 0.045, 4);
      }
    }
  });
}

// --- the house ---------------------------------------------------------------------

const AFTER = 34.3;
const FRONT = 46.1;
const WALL = 13.6;
const TOP = 40.7;
const BRIDGE = 45;
const UNDER = 44.3;

function drawTower(m: MeshBuilder): void {
  m.scope("accommodation", () => {
    block(m, "house", AFTER, FRONT, DECK - 0.1, TOP, -WALL, WALL, false);
    level(m, "roof", AFTER, FRONT, TOP, -WALL, WALL);
    rail(m, [[39.3, WALL - 0.1], [AFTER + 0.1, WALL - 0.1], [AFTER + 0.1, -WALL + 0.1], [39.3, -WALL + 0.1]], TOP, "house");
    // the deck seams of the plain walls
    const seam = new Skin();
    for (const y of [29.6, 33.2, 36.9]) {
      pane(seam, 1, FRONT + 0.03, 0, y, WALL * 2 - 0.2, 0.1);
      for (const s of [1, -1]) pane(seam, 2 * s, s * (WALL + 0.03), 43.6, y, 4.8, 0.1);
    }
    seam.draw(m, "houseSeam");
    // few and small round ports: the front's, the after wall's
    const glass = new Skin();
    for (const s of [1, -1]) {
      for (const z of [11.4, 8.4, 6.1, 1.4]) port(glass, 1, FRONT + 0.05, s * z, 39);
      for (const z of [12.8, 8.4, 4]) port(glass, 1, FRONT + 0.05, s * z, 35.6);
      for (const z of [12.8, 9.6]) port(glass, 1, FRONT + 0.05, s * z, 32.4);
      port(glass, 1, FRONT + 0.05, s * 11.4, 28.9);
      for (const z of s > 0 ? [5.3, 8.3, 9.8, 12] : [12.4, 8.7, 6.5]) port(glass, -1, AFTER - 0.05, s * z, 39);
      for (const z of s > 0 ? [6.1, 8.3] : [13, 8.7, 6.5]) port(glass, -1, AFTER - 0.05, s * z, 35.9);
      for (const z of s > 0 ? [8.3, 12.8] : [13, 8.7, 6.5]) port(glass, -1, AFTER - 0.05, s * z, 32.6);
      port(glass, 2 * s, s * (WALL + 0.05), 35.2, 37.2);
      port(glass, 2 * s, s * (WALL + 0.05), 43.8, 35.6);
      for (const u of [35.3, 44.2]) pane(glass, 2 * s, s * (WALL + 0.05), u, 28.2, 0.9, 0.7);
    }
    glass.draw(m, "glass");
  });
  m.scope("outside stairs", () => {
    // four landings up each side, a door to each, flights zigzagging between them
    for (const s of [1, -1]) {
      const doors = new Skin();
      const ys = [DECK, 29.6, 33.2, 36.9, TOP];
      const z = (a: number, b: number): [number, number] => (s > 0 ? [WALL + a, WALL + b] : [-WALL - b, -WALL - a]);
      const land = z(-0.05, 1.5);
      const a = s > 0 ? 34.4 : 35.9;
      for (const y of ys.slice(1, 4)) {
        solid(m, "house", a, a + 5.1, y - 0.18, y, land[0], land[1]);
        rail(m, [[a + 0.05, s * (WALL + 0.05)], [a + 0.05, s * (WALL + 1.45)], [a + 5.05, s * (WALL + 1.45)], [a + 5.05, s * (WALL + 0.05)]], y, "house", 1.1, 2.8);
        pane(doors, 2 * s, s * (WALL + 0.04), a + 4.3, y + 1.05, 0.85, 2);
      }
      pane(doors, 2 * s, s * (WALL + 0.04), 37.5, DECK + 1.2, 0.9, 2.1);
      pane(doors, 2 * s, s * (WALL + 0.04), 42.6, DECK + 1.2, 0.9, 2.1);
      doors.draw(m, "houseTrim");
      for (let k = 0; k + 1 < ys.length; k++) stair(m, "house", a + 0.5, ys[k]!, a + 3.8, ys[k + 1]!, s * (WALL + 0.8), 0.8, 3);
      // the tall trunking beside them
      block(m, "house", 42, 42.5, DECK - 0.05, TOP + 0.02, land[0], s > 0 ? WALL + 0.45 : -WALL - 0.05 + 0.1, false);
    }
  });
}

/** A web under the bridge deck across the ship at u: an upright from z0 to z1 whose head widens to w0, w1. */
function webRing(z0: number, z1: number, w0: number, w1: number): Array<[number, number]> {
  return [[z0, TOP - 0.02], [z1, TOP - 0.02], [z1, 43.2], [w1, UNDER + 0.05], [w0, UNDER + 0.05], [z0, 43.2]];
}

function drawBridge(m: MeshBuilder): void {
  m.scope("bridge deck", () => {
    // the deck from side to side, wider fore and aft under the wheelhouse
    solid(m, "house", 42, 46.3, UNDER, BRIDGE, -HB, HB);
    solid(m, "house", 35.4, 42.05, UNDER + 0.1, BRIDGE, -8.6, 8.6);
    solid(m, "house", 39.2, 42.05, UNDER + 0.1, BRIDGE, 8.55, 14);
    solid(m, "house", 39.2, 42.05, UNDER + 0.1, BRIDGE, -14, -8.55);
    // the plated bulwark along the whole front and round the wings' ends, railings behind
    solid(m, "house", 46.1, 46.3, BRIDGE - 0.02, 46.2, -HB, HB);
    for (const s of [1, -1]) {
      solid(m, "house", 42, 46.15, BRIDGE - 0.02, 46.2, s * (HB - 0.2), s * HB);
      rail(m, [[42.05, s * (HB - 0.25)], [42.05, s * 13.95], [39.25, s * 13.95], [39.25, s * 8.55], [35.45, s * 8.55]], BRIDGE, "house", 1.15, 2.6);
      // the lifebuoy at the wing's end, the awning beside the wheelhouse
      bar(m, "red", [42, 45.6, s * (HB - 0.75)], [41.85, 45.6, s * (HB - 0.75)], 0.5, 8, true);
      solid(m, "roof", 42.2, 45.4, 47.35, 47.45, s * 6.9, s * 13.2);
      for (const u of [42.4, 45.2]) for (const z of [10, 13]) bar(m, "house", [u, BRIDGE, s * z], [u, 47.4, s * z], 0.05, 4);
      for (const u of [44.2]) {
        post(m, "houseTrim", u, s * (HB - 2), BRIDGE - 0.02, 46.5, 0.25, 0.2, 6);
      }
    }
    rail(m, [[35.45, -8.55], [35.45, 8.55]], BRIDGE, "house", 1.15, 2.6);
  });
  m.scope("bridge front", () => {
    // four uprights, their heads widening into the deck, and the webs running aft from them
    const d = 0.5;
    for (const s of [1, -1]) {
      for (const [z0, z1, w0, w1] of [[3.9, 5.8, 3.1, 6.6], [11.5, WALL, 10.7, WALL + 1]] as Array<[number, number, number, number]>) {
        const r = webRing(z0, z1, w0, w1);
        // the head's corners are hollow: an upright and a wedge at each side of it
        const p = (q: [number, number]): Vec3 => at(FRONT, q[1], s * q[0]);
        m.slab("house", [p([z0, TOP - 0.02]), p([z1, TOP - 0.02]), p([z1, UNDER + 0.05]), p([z0, UNDER + 0.05])], [-d, 0, 0]);
        m.slab("house", [p(r[2]!), p(r[3]!), p([z1 - 0.02, UNDER + 0.05])], [-d, 0, 0]);
        m.slab("house", [p(r[5]!), p(r[4]!), p([z0 + 0.02, UNDER + 0.05])], [-d, 0, 0]);
      }
      // the webs fore and aft: wide at the roof, their after edge sloping up forward
      const web = (z: number, u0: number, u1: number, t: number): void => m.slab("house", [at(u0, TOP - 0.02, s * z), at(FRONT - 0.45, TOP - 0.02, s * z), at(FRONT - 0.45, UNDER + 0.05, s * z), at(u1, UNDER + 0.05, s * z)], [0, 0, s * t]);
      web(4.1, 39.4, 41.2, 1.5);
      web(12, 38.6, 41.4, 1.5);
      // the braces out under the wings, one at each edge
      for (const u of [42.3, 45.9]) m.slab("house", [at(u, 40.1, s * (WALL - 0.05)), at(u, 40.9, s * (WALL - 0.05)), at(u, UNDER + 0.05, s * 18), at(u, UNDER + 0.05, s * 19.1)], [-0.4, 0, 0]);
      // the stairs up from the roof behind the front
      stair(m, "house", 36.6, TOP, 40.4, BRIDGE, s * 9.6, 0.9, 4);
    }
    // the lift's machine house and the vent trunks on the roof
    block(m, "house", 35.2, 38, TOP - 0.05, 43.3, 2.9, 5.5);
    post(m, "house", 36, 0.7, TOP - 0.05, 43, 0.35, 0.35, 8);
    block(m, "house", 35.3, 36.3, TOP - 0.05, 42.3, -3.8, -2.2);
  });
  m.scope("bridge roof", () => {
    rail(m, [[36.3, -6.9], [36.3, 6.9], [45.9, 6.9], [45.9, -6.9], [36.3, -6.9]], 47.75, "house", 1, 3.4);
    block(m, "rust", 43, 45, 47.7, 48.7, -3.9, -1.9);
    block(m, "house", 38.5, 41, 47.7, 48.5, 1.4, 4.2);
    solid(m, "house", 46.35, 46.9, 47.25, 47.4, -6.6, 6.6);
    for (const z of [5.6, -5.4]) post(m, "house", 44.6, z, 47.7, 49.1, 0.1, 0.1, 5);
  });
  m.scope("main mast", () => {
    // a tube with its yards, a second leg with the radar's arm
    const z = -1.5;
    post(m, "mast", 37, z, 47.7, 56.4, 0.27, 0.16, 8);
    bar(m, "mast", [38.3, 47.7, z + 0.9], [37.2, 53.6, z + 0.2], 0.1, 5);
    for (const [y, w] of [[50.4, 1], [52.1, 1.2], [53.6, 2.7], [55.4, 1.3]] as Array<[number, number]>) bar(m, "mast", [37, y, z - w], [37, y, z + w], 0.07, 4, true);
    solid(m, "mast", 36.4, 38.4, 51.1, 51.2, z - 0.6, z + 0.6);
    solid(m, "white", 37.95, 38.25, 51.55, 51.8, z - 1.5, z + 1.5);
    post(m, "mast", 38.1, z, 51.15, 51.6, 0.16, 0.16, 6);
    for (const [y, s] of [[50.4, 1], [50.4, -1], [52.1, 1], [52.1, -1], [55.4, 1], [55.4, -1]] as Array<[number, number]>) post(m, "houseTrim", 37, z + s * 0.85, y, y + 0.4, 0.14, 0.14, 5);
    // the upper radar forward of the head, a dome on a bracket
    solid(m, "mast", 36.9, 38, 54.3, 54.4, z - 0.4, z + 0.4);
    solid(m, "white", 37.6, 37.85, 54.7, 54.95, z - 1.2, z + 1.2);
    post(m, "mast", 37.7, z, 54.35, 54.75, 0.13, 0.13, 5);
    solid(m, "mast", 36.6, 37.4, 52.6, 52.7, z + 0.2, z + 1.4);
    post(m, "white", 37, z + 1, 52.65, 53.4, 0.4, 0.3, 8);
    // the second radar on its own short mast
    post(m, "mast", 37, 2.6, 47.7, 51.3, 0.17, 0.13, 6);
    solid(m, "mast", 36.4, 37.9, 50.1, 50.2, 2, 3.2);
    solid(m, "white", 36.85, 37.15, 51.3, 51.55, 1.5, 3.7);
    for (const [u, k] of [[44.5, 20.6], [44.5, -20.6], [36, 7], [36, -7]] as Array<[number, number]>) post(m, "mast", u, k, Math.abs(k) > 10 ? BRIDGE : 47.7, Math.abs(k) > 10 ? 52.5 : 53.5, 0.06, 0.03, 4);
  });
}

function drawAft(m: MeshBuilder): void {
  m.scope("engine casing", () => {
    const roof = 30.9;
    block(m, "house", 16.8, 22.6, DECK - 0.1, roof, -9.3, 9.3, false);
    level(m, "roof", 16.8, 22.6, roof, -9.3, 9.3);
    block(m, "house", 22.6, AFTER + 0.05, DECK - 0.1, roof - 0.02, -12.4, 12.4, false);
    level(m, "roof", 22.6, AFTER, roof - 0.02, -12.4, 12.4);
    rail(m, [[AFTER - 0.2, 12.3], [22.7, 12.3], [22.7, 9.2], [16.9, 9.2], [16.9, -9.2], [22.7, -9.2], [22.7, -12.3], [AFTER - 0.2, -12.3]], roof, "house", 1.1, 3);
    // the engine room's tall intakes, green all round; black under the funnel; a few lights and doors
    const green = new Skin();
    const dark = new Skin();
    const glass = new Skin();
    for (const z of [6.9, 4.1, -6.9, -4.1]) pane(green, -1, 16.76, z, Math.abs(z) > 5 ? 27 : 26.4, 2.3, Math.abs(z) > 5 ? 3.4 : 2.4);
    pane(dark, -1, 16.76, 0, 27.9, 4.4, 5.6);
    for (const s of [1, -1]) {
      for (const u of [24.6, 27.5]) pane(green, 2 * s, s * 12.44, u, 27.2, 2.5, 4);
      pane(dark, 2 * s, s * 9.34, 18, 26.1, 0.9, 2.1);
      pane(dark, -1, 22.56, s * 10.9, 26.1, 0.9, 2.1);
      pane(dark, 2 * s, s * 12.44, 31, 26.1, 0.9, 2.1);
      pane(glass, -1, 16.76, s * 8.5, 29.9, 0.5, 0.9);
      for (const u of [19.6, 21.6]) pane(glass, 2 * s, s * 9.34, u, 29.3, 0.6, 0.5);
      for (const u of [19.6, 20.6, 21.6]) pane(glass, 2 * s, s * 9.34, u, 27.9, 0.6, 0.5);
    }
    green.draw(m, "louvre");
    dark.draw(m, "gearDark");
    glass.draw(m, "glass");
    // between the funnel and the tower: the boiler casing with its flying platform
    block(m, "house", 25.5, 31, roof - 0.05, 33.6, -4.6, 4.6);
    solid(m, "house", 24.6, 31.8, 34.95, 35.1, -5.4, 5.4);
    rail(m, [[24.7, 5.3], [31.7, 5.3], [31.7, -5.3], [24.7, -5.3]], 33.6, "house", 1.1, 3.4);
    for (const u of [24.9, 31.5]) for (const z of [-5.2, 5.2]) bar(m, "house", [u, roof - 0.05, z], [u, 35, z], 0.09, 4);
  });
  m.scope("funnel", () => {
    const y0 = 30.85;
    const y1 = 42.6;
    // the after wall square, the forward corners cut; all four sides lean in a little going up
    const ring = (f: number): Ring => {
      const a = 18 + 0.45 * f - L / 2;
      const b = 24.9 - 0.45 * f - L / 2;
      const h = 2.35 - 0.2 * f;
      return [[a, -h], [a, h], [b - 1.5, h], [b, h - 1], [b, -h + 1], [b - 1.5, -h]];
    };
    m.loft("funnel", ring(0), y0, ring(1), y1, false);
    m.cap("gearDark", ring(1), y1);
    rail(m, [[18.6, -2], [18.6, 2], [22.8, 2], [24.2, 1], [24.2, -1], [22.8, -2], [18.6, -2]], y1, "steel", 1, 2);
    block(m, "funnel", 24.6, 26.4, y0, 33.9, -1.4, 1.4);
    // two bright uptakes side by side, the thin black pipes bent over between and behind them
    for (const z of [-1, 1]) {
      post(m, "steel", 21.4, z, y1 - 0.05, 46.9, 0.78, 0.78, 12, false);
      post(m, "steel", 21.4, z, 46.9, 47.6, 0.78, 0.55, 12, false);
      post(m, "gearDark", 21.4, z, 47.3, 47.45, 0.58, 0.58, 12);
    }
    pipe(m, "gearDark", [[19.9, y1 - 0.05, 0], [19.9, 47.1, 0], [19.3, 47.7, 0]], 0.16, 6);
    pipe(m, "gearDark", [[22.8, y1 - 0.05, 0], [22.8, 47.6, 0], [22.1, 48.3, 0]], 0.24, 6);
    m.emit("smoke", at(21.4, 47.8, 0), 0.9);
  });
  m.scope("stores cranes", () => {
    // to port stowed along the casing, to starboard the tall post beside the boat
    post(m, "house", 21.5, -7.4, 30.85, 33.1, 0.45, 0.4, 8);
    m.slab("house", [at(20.7, 32.9, -7.75), at(22.2, 32.9, -7.75), at(29.6, 36, -7.75), at(29.6, 36.4, -7.75), at(21.4, 34.5, -7.75)], [0, 0, 0.7]);
    bar(m, "rope", [29.4, 36, -7.4], [29.4, 33, -7.4], 0.05, 3);
    post(m, "house", 29.6, 15.5, DECK - 0.05, 38.6, 0.4, 0.22, 8);
    bar(m, "house", [29.1, 27, 15.5], [29.1, 36.8, 15.5], 0.14, 5, true);
    bar(m, "house", [29.6, 38.4, 15.5], [28.2, 38.3, 15.5], 0.12, 5, true);
    post(m, "rust", 19, 7.6, 30.85, 31.9, 0.6, 0.6, 8);
  });
  m.scope("lifeboats", () => {
    for (const s of [1, -1]) {
      // the starboard boat hangs a little farther aft
      const c = s > 0 ? 38.4 : 40;
      boat(m, c, 27.1, s * 18.2);
      // the davits: a frame inboard at each end with its arm over the boat; the cradle under it
      for (const u of [c - 2.9, c + 2.9]) {
        bar(m, "house", [u, DECK - 0.05, s * 16], [u, 29.9, s * 16], 0.2, 5);
        bar(m, "house", [u, DECK - 0.05, s * 15], [u, 28.3, s * 16], 0.14, 4);
        bar(m, "house", [u, 29.8, s * 15.9], [u, 29.6, s * 18.5], 0.18, 5, true);
        bar(m, "rope", [u + (u < c ? 0.5 : -0.5), 29.6, s * 18.2], [u + (u < c ? 0.9 : -0.9), 28.1, s * 18.2], 0.05, 3);
        block(m, "house", u - 0.12, u + 0.12, DECK - 0.05, 26.1, s * 17.2, s * 19.3);
      }
      bar(m, "house", [c - 2.9, 29.8, s * 16], [c + 2.9, 29.8, s * 16], 0.14, 5);
      // life rafts in their canisters abaft the boat
      for (const u of [25.4, 27.6]) {
        bar(m, "white", [u - 0.8, 25.95, s * 17.2], [u + 0.8, 25.95, s * 17.2], 0.45, 8, true);
        block(m, "steel", u - 0.5, u + 0.5, DECK - 0.05, 25.55, s * 17.2 - 0.4, s * 17.2 + 0.4);
      }
    }
  });
  m.scope("after deck", () => {
    for (const [u, z] of [[10, 0], [13, 7.5], [13, -7.5], [6.5, 5], [6.5, -5]] as Array<[number, number]>) winch(m, u, DECK, z);
    for (const z of [-7, -4.2, -1.4, 1.4, 4.2, 7]) block(m, "gearDark", 0.3, 0.95, DECK - 0.05, DECK + 0.95, z - 0.7, z + 0.7);
    for (const z of [-5.6, 0, 5.6]) for (const k of [-0.5, 0.5]) post(m, "gearDark", 2.6, z + k, DECK - 0.05, DECK + 0.95, 0.3, 0.3, 6);
    block(m, "house", 13.2, 15.4, DECK - 0.05, DECK + 2.3, 1.4, 4.4);
    rail(m, [[4.4, -11.6], [2, -10.3], [0.25, -8.5], [0.25, 8.5], [2, 10.3], [4.4, 11.6]], DECK, "gear", 1.1, 2.8);
    post(m, "gear", 0.6, 0.2, DECK - 0.05, 30, 0.08, 0.05, 5);
  });
}

/** An enclosed lifeboat along the ship: the hull, its rounded cover, the cox's box with its windows. */
function boat(m: MeshBuilder, u: number, y: number, z: number): void {
  const len = 7.7;
  const st: Array<[number, number, number]> = [[-0.5, 0.35, 0.5], [-0.42, 0.85, 0.85], [-0.15, 1, 1], [0.2, 1, 1], [0.4, 0.7, 0.8], [0.5, 0.15, 0.3]];
  const ring = (w: number, h: number): Ring => [[-0.5, -1.25], [0.5, -1.25], [1.25, -0.45], [1.35, 0.2], [0.95, 0.95], [-0.95, 0.95], [-1.35, 0.2], [-1.25, -0.45]].map((q): [number, number] => [z + q[0]! * w, y + q[1]! * h]);
  for (let i = 0; i + 1 < st.length; i++) {
    const a = st[i]!;
    const b = st[i + 1]!;
    m.sweep("boat", "x", ring(a[1], a[2]), u + a[0] * len - L / 2, ring(b[1], b[2]), u + b[0] * len - L / 2, i === 0 || i + 2 === st.length);
  }
  block(m, "boat", u - 3.1, u - 1.5, y + 0.7, y + 1.6, z - 0.65, z + 0.65);
  const g = new Skin();
  for (const s of [1, -1]) {
    pane(g, 2 * s, z + s * 0.68, u - 2.3, y + 1.28, 1.1, 0.35);
    pane(g, s, s > 0 ? u - 1.47 : u - 3.13, z, y + 1.28, 0.9, 0.35);
  }
  g.draw(m, "glass");
}

// --- the spec ----------------------------------------------------------------------

/** The wheelhouse: a band of square panes along its front, few on its sides. */
const WHEELHOUSE: Item = {
  k: "tier", u: [36.2, 46], y: [BRIDGE - 0.02, 47.75], hw: 6.8, lip: 0.3, name: "wheelhouse",
  windows: [{ y: 1.25, h: 0.85, w: 1, pitch: 1.9, from: 40.6, to: 45.6 }],
  front: { y: 1.3, h: 0.9, w: 1.15, n: 8 },
};

export function lngMossSpec(): ShipSpec {
  return {
    kind: "cargo",
    hull: HULL,
    livery: {
      hull: "#1a2331", bottom: "#8a3a2f", deck: "#86493d", house: "#f4f3f0", houseSeam: "#cfcdc8", roof: "#d6d4cd", funnel: "#1f56a3", tank: "#f3e4c2", seam: "#e3cfa0", gear: "#e7d4a8", line: "#ecdcb6", walk: "#b9a884",
      vent: "#5c4743", gearDark: "#292c30", louvre: "#1f5a4c", canopyRoof: "#cbb99c", rust: "#8a4f3a", boat: "#d9622f", red: "#a82c35", mast: "#efeeea", rope: "#6f675c",
    },
    items: [
      { k: "mooring", at: [279.5], hw: 6, s: 0.9, mat: "gearDark", name: "forecastle bollards" },
      { k: "edgeRail", u: [4.4, 255.8], h: 1.1, pitch: 8, mat: "gear" },
      WHEELHOUSE,
      // the ship's highest point: the game's draftFrac is measured on this list
      { k: "mast", u: 37, z: -1.5, y: [56.3, 57.8], r: 0.08, mat: "mast", name: "topmast" },
    ],
  };
}

export function shipLngMoss(): MeshBuilder {
  const m = worldShip(lngMossSpec());
  m.scope("counter", () => drawCounter(m));
  drawSternGear(m);
  const water = m.rig!.water!;
  m.rig = { ...m.rig!, water: { ...water, churn: [{ kind: "screw", at: [Math.round((15.5 - L / 2) * 1000) / 1000, DRAFT, 0], width: 6.4 }] } };
  m.scope("bow", () => drawBow(m));
  m.scope("tank covers", () => drawCovers(m));
  m.scope("pipe rack", () => drawRack(m));
  m.scope("manifold", () => drawManifold(m));
  m.scope("deck", () => drawDeck(m));
  m.scope("tower", () => {
    drawTower(m);
    drawBridge(m);
  });
  m.scope("aft", () => drawAft(m));
  return m;
}

// --- the distant model -------------------------------------------------------------

type Flat = Array<[number, number]>;

/** The ship from afar in exactly the budget: the hull, the five covers, the tower and the funnel. */
export function shipLngMossLod(): MeshBuilder {
  const m = new Mesh({ ...LOD_PALETTE, ...shipPalette(lngMossSpec().livery) });
  const x = (u: number): number => u - L / 2;
  // seven corners round each waterline; the keel's after two lie on the centre line, as the skeg does
  const ring = (u0: number, b0: number, u1: number, u2: number, b2: number, u3: number, b: number): Flat => [[x(u0), -b0], [x(u0), b0], [x(u1), b], [x(u2), b2], [x(u3), 0], [x(u2), -b2], [x(u1), -b]];
  m.scope("hull", () => lodStack(m, [[0, ring(13.5, 0, 60, 236, 13, 276, 19.5)], [DRAFT, ring(4.2, 1.5, 48, 240, 15.5, 278.7, 21.5)], [DECK + 0.3, ring(0, 9, 40, 245, 19.2, L, HB)]], ["bottom", "hull"], "deck"));
  COVERS.forEach((c, i) => m.scope(`cover ${i + 1}`, () => {
    const sq = (r: number): Flat => [[x(c) + r, 0], [x(c), r], [x(c) - r, 0], [x(c), -r]];
    lodStack(m, [[DECK, sq(18.6)], [38.9, sq(7.6)]], ["tank"], "tank");
  }));
  m.scope("tower", () => lodStack(m, [[DECK, [[x(34.3), -14], [x(34.3), 14], [x(46.1), 14], [x(46.1), -14]]], [46.6, [[x(36.3), -14], [x(36.3), 14], [x(46.3), 14], [x(46.3), -14]]]], ["house"], "roof"));
  m.scope("funnel", () => lodBar(m, "funnel", [x(21.2), DECK, 0], [x(21.2), 46, 0], 3.1, 3));
  return m;
}
