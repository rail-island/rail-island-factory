// The harbour tug: Svitzer Tyr (IMO 9548342, 2010), an azimuth stern drive tug of 33 x 13 m, with her sister Svitzer Trym where
// the photographs of one miss a side (assets/ship-harbour-tug/). No name, port, number or mark of a company is drawn; the three
// liveries are whole paint schemes of other tugs on her shape.
//
// Metres from the after face of the stern fenders (u), over the foot of the thrusters (y) and to starboard (z). Measured by one
// fit of eight photographs (cameras and 25 shared points, good to about 0.1 m), the scale from the length over the fenders, the
// heights from the 6.0 m draught mark:
//   red paint to y 5.75, the water at 5.3; main deck 7.0, its round fender y 6.45 - 7.0 out to z 6.6, u 3 - 27.4;
//   forecastle deck 8.9 from u 17.1 forward, its round fender at 8.66, five leaning fenders between the two, their feet at u 17.4, 19.6,
//   21.8, 23.6 and 26; block fender round the bow to 8.85, its lower edge at 7.9 dipping to 6.95 at the stem; the cylinder 0.95 m
//   thick over it at 9.5, tapering out at u 23; bulwarks to 9.9 and, aft, 8.0;
//   stern: block fenders each side of a roller 4.2 m long, the bulwark rounding the corners and falling to the roller's ends;
//   bridge deck 11.4, u 15 - 22.9, out to z 4.95; wheelhouse an octagon, 5.9 x 4 m at its eaves (13.55), all panes leaning out;
//   exhausts z 4.3, their lips at u 17.3, y 15.1; monitors z 2.3, y 15.4; mast u 18.1, top 24.1, a pair of monitors on it at 18.5;
//   low house u 11.9 - 17, z -3.4 - 3; crane u 13, z 5.1; knuckle crane u 12.4, z -5.4; bow winch u 24.8, bow staple u 27.5.

import { MeshBuilder, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { ParamSpec, ParamValues } from "./design.ts";
import { lodBar, lodStack } from "./lodAir.ts";
import { LOD_GLASS, LOD_PALETTE } from "./lodKit.ts";
import { lerpTable, shipPalette, worldShip, type HullForm, type HullSection, type ShipSpec } from "./hullKit.ts";
import { liveryParam, pick } from "./worldShips.ts";

export const HARBOUR_TUG_PARAMS: readonly ParamSpec[] = [/* @__PURE__ */ liveryParam(["red", "Red"], ["black", "Black"], ["green", "Green"])];

type Table = ReadonlyArray<readonly [number, number]>;
type P2 = readonly [number, number];

/** The plating's ends (the fenders stand outside it) and its length; the middle of the whole ship is x = 0. */
const U0 = 1;
const U1 = 32.75;
const MID = (U0 + U1) / 2;
const L = U1 - U0;
const HB = 6.25;
const DRAFT = 5.3;
const RED = 5.75;
const MAIN = 7;
const FORE = 8.9;
const BREAK = 17.1;
const BRIDGE = 11.4;
const EAVES = 13.55;
const ROOF = 14.2;

const X = (u: number): number => u - MID;
const K = (u: number): number => u - U0;
const at = (u: number, y: number, z: number): Vec3 => [X(u), y, z];
const spread = (a: number, b: number, n: number): number[] => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / Math.max(1, n - 1));
const SIDES = [1, -1];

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

function bar(m: MeshBuilder, mat: string, a: Vec3, b: Vec3, r: number, n = 6, ends = false): void {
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

/** A plan outline of (u, z) turned the way the lofts want it. */
function plan(pts: readonly P2[]): Ring {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]!;
    const q = pts[(i + 1) % pts.length]!;
    a += p[0] * q[1] - q[0] * p[1];
  }
  const ring = pts.map(([u, z]): [number, number] => [X(u), z]);
  return a > 0 ? ring.reverse() : ring;
}

/** A flat slab of an outline (u, z), underside included. */
function plate(m: MeshBuilder, mat: string, pts: readonly P2[], y0: number, y1: number, top = mat): void {
  const r = plan(pts);
  m.loft(mat, r, y0, r, y1, false);
  m.cap(mat, r, y0, false);
  m.cap(top, r, y1);
}

/**
 * A round pipe through points (u, y, z), its radius at each point, the bends mitred; `plumb` cuts its last end
 * upright, facing aft, instead of square to the pipe.
 */
function pipe(m: MeshBuilder, mat: string, pts: readonly Vec3[], r: readonly number[], n = 8, ends = true, plumb = false): void {
  const c = pts.map((p): Vec3 => at(p[0], p[1], p[2]));
  const dir = (i: number, j: number): Vec3 => {
    const [a, b] = [c[i]!, c[j]!];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l];
  };
  const last = c.length - 1;
  const first = dir(0, 1);
  // a frame carried along the pipe
  let side: Vec3 = Math.abs(first[1]) > 0.9 ? [1, 0, 0] : [-first[2], 0, first[0]];
  const rings: Vec3[][] = [];
  c.forEach((p, i) => {
    const d0 = i > 0 ? dir(i - 1, i) : dir(0, 1);
    const d1 = i < last ? dir(i, i + 1) : d0;
    const s: Vec3 = [d0[0] + d1[0], d0[1] + d1[1], d0[2] + d1[2]];
    const sl = Math.hypot(s[0], s[1], s[2]);
    const t: Vec3 = [s[0] / sl, s[1] / sl, s[2] / sl];
    const k = side[0] * d0[0] + side[1] * d0[1] + side[2] * d0[2];
    let e: Vec3 = [side[0] - d0[0] * k, side[1] - d0[1] * k, side[2] - d0[2] * k];
    const el = Math.hypot(e[0], e[1], e[2]);
    e = [e[0] / el, e[1] / el, e[2] / el];
    const f: Vec3 = [d0[1] * e[2] - d0[2] * e[1], d0[2] * e[0] - d0[0] * e[2], d0[0] * e[1] - d0[1] * e[0]];
    side = e;
    // the ring of the pipe arriving, slid along it onto the mitre's plane
    const w: Vec3 = i === last && plumb ? [-1, 0, 0] : t;
    const dw = d0[0] * w[0] + d0[1] * w[1] + d0[2] * w[2];
    const ring: Vec3[] = [];
    for (let j = 0; j < n; j++) {
      const a = (j / n) * Math.PI * 2;
      const q: Vec3 = [0, 0, 0];
      for (let x = 0; x < 3; x++) q[x] = (e[x]! * Math.cos(a) + f[x]! * Math.sin(a)) * r[i]!;
      const o = -(q[0] * w[0] + q[1] * w[1] + q[2] * w[2]) / dw;
      ring.push([p[0] + q[0] + d0[0] * o, p[1] + q[1] + d0[1] * o, p[2] + q[2] + d0[2] * o]);
    }
    rings.push(ring);
  });
  const skin = new Skin();
  for (let i = 0; i < last; i++) for (let j = 0; j < n; j++) {
    const k = (j + 1) % n;
    skin.quad(rings[i]![j]!, rings[i]![k]!, rings[i + 1]![k]!, rings[i + 1]![j]!);
  }
  if (ends) for (let j = 1; j + 1 < n; j++) {
    skin.tri(rings[0]![0]!, rings[0]![j + 1]!, rings[0]![j]!);
    skin.tri(rings[last]![0]!, rings[last]![j]!, rings[last]![j + 1]!);
  }
  skin.draw(m, mat);
}

/** A railing along a line of (u, z) at height y: bars seen from both sides, posts at every point and `pitch` between. */
function rail(m: MeshBuilder, line: readonly P2[], y: number, mat = "rail", h = 0.98, pitch = 1.5): void {
  const skin = new Skin();
  for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i]!;
    const b = line[i + 1]!;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const nu = (-(b[1] - a[1]) / len) * 0.008;
    const nz = ((b[0] - a[0]) / len) * 0.008;
    for (const v of [h, h * 0.66, h * 0.34]) {
      for (const s of SIDES) {
        const p = (q: P2, dy: number): Vec3 => at(q[0] + nu * s, y + v + dy, q[1] + nz * s);
        skin.quad(p(a, -0.055), p(b, -0.055), p(b, 0), p(a, 0), s < 0);
      }
    }
    const n = Math.max(1, Math.round(len / pitch));
    for (let k = i === 0 ? 0 : 1; k <= n; k++) {
      const pu = a[0] + ((b[0] - a[0]) * k) / n;
      const pz = a[1] + ((b[1] - a[1]) * k) / n;
      m.box(mat, X(pu), pz, 0.055, 0.055, y - 0.02, y + h - 0.02, 0, false);
    }
  }
  skin.draw(m, mat);
}

/** A flat pane facing +u, -u (`face` 1, -1) at u, or +z, -z (2, -2) at z = p: centre a, y, width w, height h. */
function pane(skin: Skin, face: number, p: number, a: number, y: number, w: number, h: number): void {
  const q = (da: number, dy: number): Vec3 => (Math.abs(face) === 1 ? at(p, y + (dy * h) / 2, a + (da * w) / 2) : at(a + (da * w) / 2, y + (dy * h) / 2, p));
  skin.quad(q(-1, -1), q(1, -1), q(1, 1), q(-1, 1), face === 1 || face === -2);
}

/** A flat ring or disc in the plane of two directions about c: the outer and inner radii, `out` its normal by the winding e x f. */
function disc(skin: Skin, c: Vec3, e: Vec3, f: Vec3, r0: number, r1: number, n = 10, k = 1): void {
  const p = (a: number, r: number): Vec3 => [0, 1, 2].map((i) => c[i]! + (e[i]! * Math.cos(a) * k + f[i]! * Math.sin(a)) * r) as Vec3;
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2];
    if (r0 <= 0) skin.tri(c, p(a, r1), p(b, r1));
    else skin.quad(p(a, r0), p(a, r1), p(b, r1), p(b, r0));
  }
}

/** A mirrored pair of z limits. */
const mir = (s: number, a: number, b: number): [number, number] => (s > 0 ? [a, b] : [-b, -a]);

// --- the hull ----------------------------------------------------------------------

/** The stem's line; by height, where the bow's waterlines leave the full beam and how blunt they are. */
const STEM: Table = [[1.9, 25.5], [2.6, 27.4], [4, 29.4], [DRAFT, 30.75], [RED, 31.25], [6.7, 32.05], [MAIN, 32.3], [FORE, U1]];
const ENTRY: Table = [[1.9, 15], [DRAFT, 18.5], [FORE, 20]];
const BLUNT: Table = [[1.9, 1.7], [DRAFT, 2], [MAIN, 2.35], [FORE, 2.5]];
const ROUND: Table = [[1.9, 0.9], [DRAFT, 0.72], [MAIN, 0.56], [FORE, 0.5]];
/** The stern's corners at the deck, the bottom rising aft over the thrusters. */
const CORNER: Table = [[U0, 4.6], [1.4, 5.3], [2, 5.85], [3, 6.18], [4, HB]];
const rise = (u: number): number => 1.9 + 3.1 * Math.pow(Math.max(0, 14 - u) / 13, 1.5);
const KEEL: Table = [...[1, 1.4, 2, 3, 4, 6, 8, 10.5, 14].map((u): P2 => [u, rise(u)]), [25.5, 1.9], [27.4, 2.6], [29.4, 4], [30.75, DRAFT], [31.25, RED], [32.05, 6.7], [32.3, MAIN]];

function breadth(u: number, y: number): number {
  const low = Math.min(rise(u), 5.2);
  const s = Math.min(1, Math.max(0, (y - low) / 1.5));
  const full = lerpTable(CORNER, u) * (0.74 + 0.26 * Math.sqrt(1 - (1 - s) * (1 - s)));
  const u0 = lerpTable(ENTRY, y);
  if (u <= u0) return full;
  const t = (u - u0) / (lerpTable(STEM, y) - u0);
  return t >= 1 ? 0 : full * Math.pow(1 - Math.pow(t, lerpTable(BLUNT, y)), lerpTable(ROUND, y));
}

/** The bow's columns, as fractions from the full beam to the stem. */
const COLUMNS = [0, 0.2, 0.38, 0.54, 0.67, 0.78, 0.865, 0.925, 0.965, 0.988, 1];
const STATIONS = [1, 1.4, 2, 3, 4, 6, 8, 10.5, 14, BREAK, ...COLUMNS.map((t) => 19.5 + (32.3 - 19.5) * t)];
const HEIGHTS = [2.3, 2.8, 3.4, 4.2, DRAFT, RED, 6.4, MAIN];

function sections(): HullSection[] {
  return STATIONS.map((u): HullSection => {
    const k = lerpTable(KEEL, u);
    const half: Array<readonly [number, number]> = [[Math.min(k, MAIN - 0.01), k > MAIN - 0.02 ? 0 : breadth(u, k)]];
    for (const y of HEIGHTS) if (y > k + 0.02) half.push([y, breadth(u, y)]);
    if (half.length === 1) half.push([MAIN, 0]);
    return { u: K(u), half };
  });
}

const HULL: HullForm = {
  length: L, beam: 12.9, depth: MAIN, draft: DRAFT, bow: "raked", stern: "transom", section: "round", entry: 0.42, run: 0.1, boot: RED - DRAFT, stripe: 0, fine: true, rudder: false,
  lines: { keel: KEEL.map(([u, y]): P2 => [K(u), y]), sections: sections(), stations: STATIONS.map((u) => K(u)), cuts: [0.5] },
};

/** The two drives under the stern: where they stand and how far off the middle. */
const DRIVE = 5.4;
const DRIVE_Z = 2.95;

function drawUnderwater(m: MeshBuilder): void {
  m.scope("thrusters", () => {
    for (const s of SIDES) {
      const z = s * DRIVE_Z;
      post(m, "bottom", DRIVE, z, 1.2, 4.3, 0.42, 0.55, 8, false);
      // the nozzle: a ring open both ends
      const ring = (r: number): Ring => Array.from({ length: 14 }, (_, i): [number, number] => {
        const a = ((i + 0.5) / 14) * Math.PI * 2;
        return [z + Math.cos(a) * r, 1.32 + Math.sin(a) * r];
      });
      const skin = new Skin();
      const [f, a] = [X(DRIVE + 0.2), X(DRIVE - 0.75)];
      const [o0, o1, i0] = [ring(1.32), ring(1.18), ring(1.12)];
      for (let i = 0; i < 14; i++) {
        const j = (i + 1) % 14;
        const p = (r: Ring, k: number, x: number): Vec3 => [x, r[k]![1], r[k]![0]];
        skin.quad(p(o0, i, f), p(o0, j, f), p(o1, j, a), p(o1, i, a));
        skin.quad(p(i0, i, f), p(i0, j, f), p(i0, j, a), p(i0, i, a), true);
        skin.quad(p(o0, i, f), p(o0, j, f), p(i0, j, f), p(i0, i, f), true);
        skin.quad(p(o1, i, a), p(o1, j, a), p(i0, j, a), p(i0, i, a));
      }
      skin.draw(m, "steel");
      bar(m, "bottom", [DRIVE + 0.6, 1.32, z], [DRIVE - 0.6, 1.32, z], 0.3, 8, true);
      for (const k of [0, 1, 2, 3]) {
        const b = (k / 4) * Math.PI * 2 + 0.4;
        const [c, d] = [Math.cos(b), Math.sin(b)];
        m.slab("prop", [at(DRIVE - 0.22, 1.32 + d * 0.22, z + c * 0.22), at(DRIVE - 0.02, 1.32 + d * 0.22, z + c * 0.22), at(DRIVE + 0.02, 1.32 + d * 1.05, z + c * 1.05), at(DRIVE - 0.36, 1.32 + d * 1.05, z + c * 1.05)], [0.06, -c * 0.08, d * 0.08]);
      }
    }
  });
  // the skeg the tug stands on in dock
  m.scope("skeg", () => m.slab("bottom", [at(9, 2.6, -0.2), at(11, 0.3, -0.2), at(22.5, 0.3, -0.2), at(25.6, 1.8, -0.2), at(22, 2.3, -0.2), at(12, 2.6, -0.2)], [0, 0, 0.4]));
}

/** The raised side forward of the break, from the main deck up to the forecastle deck, and that deck. */
function drawForeside(m: MeshBuilder): void {
  const side = new Skin();
  const deck = new Skin();
  const rows = [MAIN, 7.9, FORE];
  const p = (t: number, y: number, s: number): Vec3 => {
    const u = 19.5 + (lerpTable(STEM, y) - 19.5) * t;
    return at(u, y, s * breadth(u, y));
  };
  for (const s of SIDES) {
    side.quad(at(BREAK, MAIN, s * HB), at(19.5, MAIN, s * HB), at(19.5, FORE, s * HB), at(BREAK, FORE, s * HB), s < 0);
    for (let i = 0; i + 1 < COLUMNS.length; i++) for (let j = 0; j + 1 < rows.length; j++) {
      const [a, b] = [COLUMNS[i]!, COLUMNS[i + 1]!];
      side.quad(p(a, rows[j]!, s), p(b, rows[j]!, s), p(b, rows[j + 1]!, s), p(a, rows[j + 1]!, s), s < 0);
    }
  }
  for (let i = 0; i + 1 < COLUMNS.length; i++) deck.quad(p(COLUMNS[i]!, FORE, 1), p(COLUMNS[i + 1]!, FORE, 1), p(COLUMNS[i + 1]!, FORE, -1), p(COLUMNS[i]!, FORE, -1));
  deck.quad(at(BREAK, FORE, HB), at(19.5, FORE, HB), at(19.5, FORE, -HB), at(BREAK, FORE, -HB));
  side.draw(m, "hull");
  deck.draw(m, "deck");
  // the bulkhead over the main deck, the ship's side ending in a web each side
  const end = new Skin();
  end.quad(at(BREAK, MAIN, -HB), at(BREAK, MAIN, HB), at(BREAK, FORE, HB), at(BREAK, FORE, -HB));
  end.draw(m, "house");
  for (const s of SIDES) {
    const [a, b] = mir(s, HB - 0.5, HB - 0.02);
    block(m, "hull", BREAK - 0.12, BREAK + 0.05, MAIN - 0.02, FORE - 0.1, a, b);
  }
}

// --- the fenders --------------------------------------------------------------------

/** A plan line with a normal at every point, resampled every `step` metres. */
function evenly(line: readonly P2[], step: number): P2[] {
  const out: P2[] = [line[0]!];
  const len = [0];
  for (let i = 1; i < line.length; i++) len.push(len[i - 1]! + Math.hypot(line[i]![0] - line[i - 1]![0], line[i]![1] - line[i - 1]![1]));
  const total = len[len.length - 1]!;
  const n = Math.max(2, Math.round(total / step));
  for (let k = 1; k <= n; k++) {
    const d = (total * k) / n;
    let i = 1;
    while (i + 1 < line.length && len[i]! < d) i++;
    const w = (d - len[i - 1]!) / (len[i]! - len[i - 1]!);
    out.push([line[i - 1]![0] + (line[i]![0] - line[i - 1]![0]) * w, line[i - 1]![1] + (line[i]![1] - line[i - 1]![1]) * w]);
  }
  return out;
}

/** The bow's outline at height y from the starboard side round the stem to port, `off` outside the plating, from u = `from`. */
function bowLine(y: number, off: number, from: number): P2[] {
  const tip = lerpTable(STEM, y);
  const half: P2[] = [[from, breadth(from, y)]];
  for (let k = 1; k <= 22; k++) {
    // closer and closer to the stem, where the line turns
    const u = tip - (tip - from) * Math.pow(1 - k / 22, 2);
    half.push([u, k === 22 ? 0 : breadth(u, y)]);
  }
  const line = [...half, ...half.slice(0, -1).reverse().map(([u, z]): P2 => [u, -z])];
  return line.map(([u, z], i): P2 => {
    const a = line[Math.max(0, i - 1)]!;
    const b = line[Math.min(line.length - 1, i + 1)]!;
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [u - ((b[1] - a[1]) / l) * off, z + ((b[0] - a[0]) / l) * off];
  });
}

/**
 * A wall of rubber blocks on a plan line (running with the outside on its left when seen from above, +z down): each block's face
 * stands out of the dark groove behind it; the top at y1, the lower edge by `foot`, the space behind it closed back to `back`.
 */
function blocks(m: MeshBuilder, line: readonly P2[], y1: number, foot: (u: number, z: number) => number, back: (u: number, z: number) => P2, flip: boolean): void {
  const face = new Skin();
  const groove = new Skin();
  const lid = new Skin();
  const T = 0.09;
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i]!, line[i + 1]!];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const k = flip ? -1 : 1;
    const n: P2 = [(-(b[1] - a[1]) / l) * T * k, ((b[0] - a[0]) / l) * T * k];
    const mix = (w: number): P2 => [a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w];
    const [c, d] = [mix(0.12), mix(0.88)];
    const lo = (q: P2, o = 0, dy = 0): Vec3 => at(q[0] - n[0] * o, foot(q[0], q[1]) + dy, q[1] - n[1] * o);
    const hi = (q: P2, o = 0, dy = 0): Vec3 => at(q[0] - n[0] * o, y1 + dy, q[1] - n[1] * o);
    face.quad(lo(c), lo(d), hi(d), hi(c), flip);
    face.quad(lo(c, 1), lo(c), hi(c), hi(c, 1), flip);
    face.quad(lo(d), lo(d, 1), hi(d, 1), hi(d), flip);
    groove.quad(lo(a, 1, 0.02), lo(b, 1, 0.02), hi(b, 1, -0.02), hi(a, 1, -0.02), flip);
    const [e, f] = [back(a[0], a[1]), back(b[0], b[1])];
    lid.quad(hi(a, 1, -0.02), hi(b, 1, -0.02), at(f[0], y1 - 0.02, f[1]), at(e[0], y1 - 0.02, e[1]), flip);
    lid.quad(lo(b, 1, 0.02), lo(a, 1, 0.02), at(e[0], foot(a[0], a[1]) + 0.02, e[1]), at(f[0], foot(b[0], b[1]) + 0.02, f[1]), flip);
    // the block's own ends
    face.quad(hi(c), hi(d), hi(d, 1), hi(c, 1), flip);
    face.quad(lo(d), lo(c), lo(c, 1), lo(d, 1), flip);
  }
  face.draw(m, "rubber");
  groove.draw(m, "groove");
  lid.draw(m, "groove");
}

/** The stern blocks' outer line, starboard: from the roller round the corner to the side. */
const STERN_LINE: readonly P2[] = [[0.12, 2.15], [0, 2.7], [0, 3.3], [0.12, 4], [0.45, 4.75], [0.95, 5.4], [1.65, 6], [2.5, 6.4], [3.4, 6.6]];
/** The feet of the five leaning fenders. */
const LEANING = [17.42, 19.64, 21.76, 23.64, 26.04];

function drawFenders(m: MeshBuilder): void {
  m.scope("bow blocks", () => {
    const line = evenly(bowLine(8.85, 0.3, 27.3), 0.36);
    // the lower edge: level along the sides, dipping to the stem, the ends cut up to the round fender
    const dip: Table = [[0, 6.94], [1, 6.94], [1.9, 7.25], [3, 7.7], [4, 7.88], [5.6, 7.98]];
    const foot = (u: number, z: number): number => Math.max(lerpTable(dip, Math.abs(z)), u < 28.6 ? 7.98 + (28.6 - u) * 0.42 : 0);
    blocks(m, line, 8.85, foot, (u, z) => [Math.min(u, 32) - 0.42, z * 0.88], false);
  });
  m.scope("bow cylinder", () => {
    const line = evenly(bowLine(FORE, 0, 24.3), 0.82);
    const y = (u: number): number => 9.46 + 0.1 * Math.max(0, (u - 26) / 7);
    const pts: Vec3[] = [at0(22.95, 9.4, 1), ...line.map(([u, z]): Vec3 => [u, y(u), z]), at0(22.95, 9.4, -1)];
    pipe(m, "rubber", pts, pts.map((_, i) => (i === 0 || i === pts.length - 1 ? 0.12 : 0.47)), 10);
    // the straps that lash it
    const strap = new Skin();
    for (let i = 1; i + 1 < line.length; i++) {
      const [a, c, b] = [line[i - 1]!, line[i]!, line[i + 1]!];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const t: P2 = [((b[0] - a[0]) / l) * 0.035, ((b[1] - a[1]) / l) * 0.035];
      const o: P2 = [-((b[1] - a[1]) / l), (b[0] - a[0]) / l];
      const p = (k: number, d: number): Vec3 => {
        const w = (k / 10) * Math.PI * 2 - 1.5;
        return at(c[0] + t[0] * d + o[0] * Math.cos(w) * 0.487, y(c[0]) + Math.sin(w) * 0.487, c[1] + t[1] * d + o[1] * Math.cos(w) * 0.487);
      };
      for (let k = 0; k < 5; k++) strap.quad(p(k, -1), p(k, 1), p(k + 1, 1), p(k + 1, -1));
    }
    strap.draw(m, "strap");
  });
  m.scope("stern blocks", () => {
    const foot = (u: number, _z: number): number => 5.4 + Math.max(0, u - 1.5) * 0.45;
    for (const s of SIDES) {
      const line = evenly(STERN_LINE, 0.34).map(([u, z]): P2 => [u, z * s]);
      blocks(m, line, 6.86, foot, (u, z) => (Math.abs(z) < 4.55 ? [U0 + 0.05, z] : [Math.max(U0 + 0.05, u), s * Math.min(Math.abs(z), breadth(Math.max(U0, u), 6.8) - 0.05)]), s < 0);
      // the end beside the roller
      const [z0, z1] = mir(s, 2.12, 2.2);
      solid(m, "rubber", 0.16, U0 + 0.05, 5.45, 6.85, z0, z1);
      // the flange on the blocks' head, its bolts
      const rim = evenly(STERN_LINE, 0.68);
      const skin = new Skin();
      for (const [u, z] of rim.slice(1, -1)) {
        const [a, b] = [u + 0.34 - Math.max(0, z - 5.6) * 0.3, s * (z - Math.max(0, z - 4.2) * 0.13)];
        skin.quad(at(a - 0.05, 6.872, b - 0.05), at(a - 0.05, 6.872, b + 0.05), at(a + 0.05, 6.872, b + 0.05), at(a + 0.05, 6.872, b - 0.05));
      }
      skin.draw(m, "steel");
    }
  });
  m.scope("round fenders", () => {
    for (const s of SIDES) {
      const zAt = (u: number): number => s * (breadth(u, 6.7) + 0.09);
      const low: Vec3[] = [[3, 6.72, s * 6.32], ...[8, 14, 20, 22.5, 25, 27.35].map((u): Vec3 => [u, 6.72, zAt(u)])];
      pipe(m, "rubber", low, low.map(() => 0.275), 8);
      // the bracket at its fore end
      const e = zAt(27.5);
      const [z0, z1] = mir(s, Math.abs(e) - 0.75, Math.abs(e) + 0.2);
      solid(m, "hull", 27.38, 27.85, 6.38, 7.04, z0, z1);
      const zu = (u: number): number => s * (breadth(u, 8.66) + 0.09);
      const high = [BREAK - 0.05, 19.5, 22, 24, 26, 28.2].map((u): Vec3 => [u, 8.64, zu(u)]);
      pipe(m, "rubber", high, high.map(() => 0.225), 8);
      for (const u of LEANING) {
        const [z2, z3] = [s * (breadth(u, 7.1) + 0.03), s * (breadth(u + 1.15, 8.3) + 0.03)];
        pipe(m, "rubber", [[u - 0.12, 6.9, z2], [u + 1.2, 8.5, z3]], [0.24, 0.24], 8, false);
      }
      // the starboard platform's own fender
      if (s > 0) pipe(m, "rubber", [[12.45, 9.06, 6.4], [16.7, 9.06, 6.4]], [0.2, 0.2], 8);
    }
  });
}

/** A point on the forecastle's side at u, `s` its side: for the cylinder's tapered ends. */
function at0(u: number, y: number, s: number): Vec3 {
  return [u, y, s * (breadth(u, FORE) - 0.05)];
}

// --- the bulwarks -------------------------------------------------------------------

/** The aft bulwark's line, starboard, from the break round the stern's corner to the roller: u, z, and its top. */
const AFT_WALL: ReadonlyArray<readonly [number, number, number]> = [[BREAK, 6.2, 7.97], [10, 6.2, 7.97], [3.2, 6.2, 8.02], [2.45, 6.02, 8.05], [1.95, 5.6, 8.05], [1.65, 5, 8], [1.5, 4.3, 7.86], [1.4, 3.6, 7.62], [1.3, 2.9, 7.32], [1.15, 2.25, 7.14]];

/** A mooring hole in a bulwark: the raised lip outside, the dark mouth from both sides. c on the plating, `a` along it, `n` outward. */
function hawse(m: MeshBuilder, c: Vec3, a: Vec3, n: Vec3, r = 0.27): void {
  const lip = new Skin();
  const hole = new Skin();
  const up: Vec3 = [0, 1, 0];
  const N = 10;
  // a x up = n for the outward face
  const turn = (a[1] * up[2] - a[2] * up[1]) * n[0] + (a[0] * up[1] - a[1] * up[0]) * n[2] > 0 ? 1 : -1;
  const p = (k: number, d: number, o: number): Vec3 => {
    const w = (k / N) * Math.PI * 2 * turn;
    return [c[0] + a[0] * Math.cos(w) * d + n[0] * o, c[1] + Math.sin(w) * d * 1.12, c[2] + a[2] * Math.cos(w) * d + n[2] * o];
  };
  for (let k = 0; k < N; k++) {
    lip.quad(p(k, r * 1.6, 0), p(k + 1, r * 1.6, 0), p(k + 1, r * 1.42, 0.12), p(k, r * 1.42, 0.12));
    lip.quad(p(k, r * 1.42, 0.12), p(k + 1, r * 1.42, 0.12), p(k + 1, r, 0.05), p(k, r, 0.05));
    hole.tri(p(0, 0, 0.05), p(k, r, 0.05), p(k + 1, r, 0.05));
    hole.tri(p(0, 0, -0.2), p(k + 1, r, -0.2), p(k, r, -0.2));
  }
  lip.draw(m, "hull");
  hole.draw(m, "black");
}

function drawBulwarks(m: MeshBuilder): void {
  const out = new Skin();
  const inn = new Skin();
  const T = 0.16;
  // a wall between two feet with their inner line
  const wall = (a: Vec3, b: Vec3, ai: Vec3, bi: Vec3, ya: number, yb: number, foot: number, s: number): void => {
    const h = (p: Vec3, y: number): Vec3 => [p[0], y, p[2]];
    out.quad(h(a, foot), h(b, foot), h(b, yb), h(a, ya), s < 0);
    inn.quad(h(bi, foot), h(ai, foot), h(ai, ya), h(bi, yb), s < 0);
    out.quad(h(a, ya), h(b, yb), h(bi, yb), h(ai, ya), s < 0);
    out.quad(h(b, foot), h(a, foot), h(ai, foot), h(bi, foot), s < 0);
  };
  m.scope("aft bulwark", () => {
    for (const s of SIDES) {
      const v = AFT_WALL.map(([u, z], i): [Vec3, Vec3] => {
        const a = AFT_WALL[Math.max(0, i - 1)]!;
        const b = AFT_WALL[Math.min(AFT_WALL.length - 1, i + 1)]!;
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        // inboard of a line running aft round the corner to the middle
        const n: P2 = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
        return [at(u, 0, s * z), at(u + n[0] * T, 0, s * (z + n[1] * T))];
      });
      for (let i = 0; i + 1 < v.length; i++) {
        const [p, q] = [AFT_WALL[i]!, AFT_WALL[i + 1]!];
        wall(v[i + 1]![0], v[i]![0], v[i + 1]![1], v[i]![1], q[2], p[2], 7.13, s);
      }
      const e = v[v.length - 1]!;
      const h = (p: Vec3, y: number): Vec3 => [p[0], y, p[2]];
      out.quad(h(e[1], 7.13 - 0.05), h(e[0], 7.13 - 0.05), h(e[0], 7.13), h(e[1], 7.13), s < 0);
    }
  });
  m.scope("forecastle bulwark", () => {
    const line = evenly(bowLine(FORE, -0.34, 21.74), 0.95);
    const inner = line.map(([u, z], i): P2 => {
      const a = line[Math.max(0, i - 1)]!;
      const b = line[Math.min(line.length - 1, i + 1)]!;
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      return [u + ((b[1] - a[1]) / l) * T, z - ((b[0] - a[0]) / l) * T];
    });
    const top = (u: number): number => 9.92 + 0.2 * Math.max(0, (u - 24) / 9);
    for (let i = 0; i + 1 < line.length; i++) {
      const [a, b, c, d] = [line[i]!, line[i + 1]!, inner[i]!, inner[i + 1]!];
      wall(at(a[0], 0, a[1]), at(b[0], 0, b[1]), at(c[0], 0, c[1]), at(d[0], 0, d[1]), top(a[0]), top(b[0]), FORE - 0.03, 1);
    }
    // its after ends slant down to the deck
    for (const s of SIDES) {
      const z = s * Math.abs(line[0]![1]);
      const zi = z - s * T;
      const u1 = 21.74;
      const u0 = 21.2;
      out.tri(at(u0, FORE, z), s > 0 ? at(u1, FORE, z) : at(u1, 9.92, z), s > 0 ? at(u1, 9.92, z) : at(u1, FORE, z));
      inn.tri(at(u0, FORE, zi), s > 0 ? at(u1, 9.92, zi) : at(u1, FORE, zi), s > 0 ? at(u1, FORE, zi) : at(u1, 9.92, zi));
      out.quad(at(u0, FORE, z), at(u1, 9.92, z), at(u1, 9.92, zi), at(u0, FORE, zi), s < 0);
    }
  });
  out.draw(m, "hull");
  inn.draw(m, "inner");
  m.scope("bulwark stays", () => {
    // the webs that hold the aft bulwark clear of the deck, and the forecastle's
    for (const s of SIDES) {
      for (const u of spread(3.6, 16.4, 11)) m.slab("inner", [at(u, MAIN - 0.02, s * 6.08), at(u, 7.85, s * 6.05), at(u, MAIN - 0.02, s * 5.62)], [0.07, 0, 0]);
      for (const u of [23.2, 25, 26.8, 28.4, 29.8]) {
        const w = (breadth(u + 0.1, FORE) - breadth(u - 0.1, FORE)) / 0.2;
        const z = breadth(u, FORE) - 0.48 * Math.sqrt(1 + w * w);
        m.slab("inner", [at(u, FORE - 0.02, s * z), at(u, 9.8, s * z), at(u, FORE - 0.02, s * (z - 0.5))], [0.07, 0, 0]);
      }
      // the gate's joints in the side
      const j = new Skin();
      for (const u of [13.35, 14, 14.85]) pane(j, 2 * s, s * 6.212, u, 7.55, 0.06, 0.8);
      j.draw(m, "black");
    }
  });
  m.scope("mooring holes", () => {
    for (const s of SIDES) {
      for (const u of [4.54, 9.68]) hawse(m, at(u, 7.45, s * 6.2), [1, 0, 0], [0, 0, s]);
      // round the corner beside the roller
      const [p, q] = [AFT_WALL[6]!, AFT_WALL[7]!];
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      hawse(m, at((p[0] + q[0]) / 2, 7.33, (s * (p[1] + q[1])) / 2), [(q[0] - p[0]) / l, 0, (s * (q[1] - p[1])) / l], [(q[1] - p[1]) / l, 0, (-s * (q[0] - p[0])) / l], 0.2);
      hawse(m, at(22.36, 9.37, s * (breadth(22.36, FORE) - 0.34)), [1, 0, 0], [0, 0, s], 0.25);
    }
  });
  m.scope("bitts on the bulwark", () => {
    for (const s of SIDES) {
      // a square post with a knee forward, its head reaching aft
      const z = s * 6.12;
      m.slab("hull", [at(8.3, 7.9, z - 0.13), at(8.7, 7.9, z - 0.13), at(8.7, 8.44, z - 0.13), at(8.3, 8.44, z - 0.13)], [0, 0, 0.26]);
      m.slab("hull", [at(8.69, 8.44, z - 0.1), at(8.69, 8.24, z - 0.1), at(9.6, 7.94, z - 0.1), at(9.95, 7.94, z - 0.1)], [0, 0, 0.2]);
      bar(m, "hull", [8.32, 8.34, z], [7.95, 8.34, z], 0.12, 8);
      bar(m, "yellow", [7.96, 8.34, z], [7.88, 8.34, z], 0.135, 8, true);
    }
  });
  m.scope("ports and marks", () => {
    for (const s of SIDES) {
      const rim = new Skin();
      const glass = new Skin();
      for (const u of [19.93, 20.95, 23.1, 25.03, 26.3, 27.6]) {
        const z = breadth(u, 8);
        const w = (breadth(u + 0.3, 8) - breadth(u - 0.3, 8)) / 0.6;
        const l = Math.hypot(1, w);
        const e: Vec3 = [1 / l, 0, (s * w) / l];
        const f: Vec3 = [0, 1, 0];
        disc(rim, at(u, 8, s * (z + 0.045)), e, f, 0.15, 0.24, 8, s);
        disc(glass, at(u, 8, s * (z + 0.05)), e, f, 0, 0.16, 8, s);
      }
      rim.draw(m, "hull");
      glass.draw(m, "glass");
    }
  });
}

// --- the stern ---------------------------------------------------------------------

function drawStern(m: MeshBuilder): void {
  m.scope("stern roller", () => {
    bar(m, "roller", [0.58, 6.72, -1.98], [0.58, 6.72, 1.98], 0.46, 16);
    for (const s of SIDES) {
      const [a, b] = mir(s, 1.9, 2.14);
      bar(m, "gear", [0.58, 6.72, a], [0.58, 6.72, b], 0.55, 14, true);
    }
    // the worn band where the lines run, the apron from the roller up to the deck
    bar(m, "rust", [0.58, 6.72, -1.1], [0.58, 6.72, 1.3], 0.468, 16);
    m.slab("deck", [at(0.95, 6.9, -1.98), at(1.5, 7.02, -1.98), at(1.5, 6.97, -1.98), at(0.95, 6.6, -1.98)], [0, 0, 3.96]);
  });
  m.scope("towing rails", () => {
    // the bent pipe rails that keep a line off the bulwarks
    for (const s of SIDES) {
      const z = s * 4.75;
      pipe(m, "gear", [[1.75, MAIN - 0.02, z * 0.93], [2.7, 7.72, z], [7.1, 7.76, z], [7.5, 7.6, z], [7.55, MAIN - 0.02, z]], [0.075, 0.075, 0.075, 0.075, 0.075], 6, false);
      for (const u of [3.1, 4.4, 5.8]) bar(m, "gear", [u, MAIN - 0.02, z], [u, 7.72, z], 0.07, 5);
    }
  });
  m.scope("after deck gear", () => {
    // the towing post, spool head on a red foot
    post(m, "pipe", 9.87, 0.4, MAIN - 0.02, 7.3, 0.5, 0.42, 12);
    post(m, "gear", 9.87, 0.4, 7.28, 7.8, 0.3, 0.3, 12, false);
    post(m, "gear", 9.87, 0.4, 7.78, 7.92, 0.44, 0.44, 12);
    // deck hatches, a chest each side of the rail, the capstan to port
    for (const [u, z, w, d, h, mat] of [[6, 3.7, 1.5, 0.7, 7.5, "gear"], [3.6, 5.45, 0.9, 0.6, 7.75, "gear"], [6.3, -5.55, 1.1, 0.5, 7.4, "gear"], [8.7, 2.8, 0.7, 0.6, 7.55, "pipe"]] as Array<[number, number, number, number, number, string]>) block(m, mat, u - w / 2, u + w / 2, MAIN - 0.02, h, z - d / 2, z + d / 2);
    for (const [u, z] of [[4.2, 1.2], [7.4, -1.4]] as Array<[number, number]>) post(m, "yellow", u, z, MAIN - 0.02, MAIN + 0.05, 0.38, 0.38, 10);
    bar(m, "gear", [10.6, 7.75, -5.4], [10.6, 7.75, -4.55], 0.34, 10, true);
    bar(m, "gear", [10.6, 7.75, -5.5], [10.6, 7.75, -5.38], 0.48, 10, true);
    bar(m, "yellow", [10.6, 7.75, -5.62], [10.6, 7.75, -5.5], 0.18, 8, true);
    block(m, "gear", 10.2, 11, MAIN - 0.02, 7.5, -5.3, -4.65);
    // two spare towing lines coiled on the deck
    for (const [u, z, r] of [[5, -3.4, 0.5], [2.9, 3.3, 0.42]] as Array<[number, number, number]>) {
      for (const [h, k] of [[0.06, 1], [0.16, 0.86]] as P2[]) {
        const ring = Array.from({ length: 11 }, (_, i): Vec3 => { const a = (i / 10) * Math.PI * 2; return [u + Math.cos(a) * r * k, MAIN + h, z + Math.sin(a) * r * k]; });
        pipe(m, "rope", ring, ring.map(() => 0.06), 4, false);
      }
    }
  });
}

// --- the houses ---------------------------------------------------------------------

function stairs(m: MeshBuilder, u0: number, y0: number, u1: number, y1: number, z: number, w = 0.7): void {
  const n = Math.max(4, Math.round(Math.abs(y1 - y0) / 0.3));
  const run = new Skin();
  for (const k of SIDES) {
    const zk = z + (k * w) / 2;
    const [a, b] = [at(u0, y0, zk), at(u1, y1, zk)];
    for (const s of SIDES) {
      const p = (q: Vec3, dy: number): Vec3 => [q[0], q[1] + dy, q[2] + s * 0.008];
      run.quad(p(a, -0.1), p(b, -0.1), p(b, 0.1), p(a, 0.1), (s < 0) !== (u1 < u0));
    }
    bar(m, "rail", [u0, y0 + 0.95, zk], [u1, y1 + 0.95, zk], 0.028, 4);
    for (const t of [0.04, 0.5, 0.96]) bar(m, "rail", [u0 + (u1 - u0) * t, y0 + (y1 - y0) * t, zk], [u0 + (u1 - u0) * t, y0 + (y1 - y0) * t + 0.95, zk], 0.028, 4);
  }
  for (let i = 1; i < n; i++) {
    const t = i / n;
    const [u, y] = [u0 + (u1 - u0) * t, y0 + (y1 - y0) * t];
    run.quad(at(u - 0.11, y, z - w / 2), at(u - 0.11, y, z + w / 2), at(u + 0.11, y, z + w / 2), at(u + 0.11, y, z - w / 2));
    run.quad(at(u + 0.11, y - 0.008, z - w / 2), at(u + 0.11, y - 0.008, z + w / 2), at(u - 0.11, y - 0.008, z + w / 2), at(u - 0.11, y - 0.008, z - w / 2));
  }
  run.draw(m, "ladder");
}

/** The bridge deck's outline, starboard half from aft to the bow. */
const BRIDGE_HALF: readonly P2[] = [[15.1, 2.6], [15.75, 4.95], [20.9, 4.95], [21.2, 4.1], [22.85, 2.5]];
/** The upper house under it. */
const UPPER_HALF: readonly P2[] = [[15.9, 2.9], [15.9, 3.55], [20.9, 3.55], [22.35, 2.4]];
const both = (half: readonly P2[]): P2[] => [...half, ...[...half].reverse().map(([u, z]): P2 => [u, -z])];

function drawHouses(m: MeshBuilder): void {
  m.scope("low house", () => {
    block(m, "house", 11.9, BREAK + 0.01, MAIN - 0.03, 9.08, -3.4, 3.1, false);
    // its roof with the edge standing out, open side decks under the platforms abreast of it
    plate(m, "house", [[11.55, -3.5], [11.55, 3.2], [17.3, 3.2], [17.3, -3.5]], 9.06, 9.16, "deck");
    plate(m, "house", [[12.3, 3.1], [12.3, 6.3], [17.2, 6.3], [17.2, 3.1]], 8.78, FORE + 0.01, "deck");
    plate(m, "house", [[15.9, -6.21], [15.9, -3.38], [17.2, -3.38], [17.2, -6.21]], 8.78, FORE + 0.01, "deck");
    for (const [u, z] of [[12.6, 5.85], [13.85, 5.85], [15.6, 5.85], [16.1, -5.8]] as P2[]) {
      post(m, "house", u, z, MAIN - 0.02, 8.8, 0.13, 0.13, 8, false);
      m.slab("house", [at(u - 0.04, 8.8, z), at(u - 0.04, 8.8, z - Math.sign(z) * 0.55), at(u - 0.04, 8.35, z)], [0.08, 0, 0]);
    }
    // the trunk over the engine room's stair to port, its roof sloping aft
    m.slab("house", [at(12.7, MAIN - 0.02, -4.4), at(14.9, MAIN - 0.02, -4.4), at(14.9, 9.95, -4.4), at(14.4, 9.95, -4.4), at(12.7, 9.12, -4.4)], [0, 0, 1.02]);
    const dark = new Skin();
    pane(dark, -2, -4.42, 13.25, 8.05, 0.75, 1.8);
    pane(dark, -2, -3.42, 15.6, 8.05, 0.8, 1.85);
    pane(dark, 2, 3.12, 15, 8.05, 0.8, 1.85);
    dark.draw(m, "black");
    // the long oval hatch in the after wall: its dark frame, the cover with its stiffeners
    const oval = (skin: Skin, u: number, r: number): void => {
      const pts: Vec3[] = [];
      for (const [cz, a0] of [[0.95, 0], [-0.95, Math.PI]] as P2[]) for (let i = 0; i <= 6; i++) {
        const a = a0 - Math.PI / 2 + (i / 6) * Math.PI;
        pts.push(at(u, 7.86 + Math.sin(a) * r, -0.2 + cz + Math.cos(a) * r));
      }
      for (let i = 1; i + 1 < pts.length; i++) skin.tri(pts[0]!, pts[i]!, pts[i + 1]!);
    };
    const frame = new Skin();
    oval(frame, 11.885, 0.66);
    frame.draw(m, "gear");
    const lid = new Skin();
    oval(lid, 11.87, 0.55);
    lid.draw(m, "house");
    for (const z of [-0.95, -0.2, 0.55]) block(m, "house", 11.8, 11.88, 7.35, 8.37, z - 0.04, z + 0.04);
    // the escape door in its bent pipe guard, the floodlight at the corner
    const door = new Skin();
    pane(door, -1, 11.87, -2.65, 8, 0.75, 1.75);
    pane(door, -1, 11.87, 2.75, 8.6, 0.3, 0.32);
    door.draw(m, "gear");
    pipe(m, "gear", [[11.5, MAIN, -3.2], [11.5, 8.85, -3.2], [11.5, 8.85, -2.1], [11.5, MAIN, -2.1]], [0.05, 0.05, 0.05, 0.05], 5, false);
    solid(m, "lamp", 11.6, 11.85, 8.72, 8.9, -3.35, -2.75);
  });
  m.scope("upper house", () => {
    const wall = plan(both(UPPER_HALF));
    m.loft("house", wall, FORE - 0.02, wall, 11.22, false);
    // the casing each side, spreading to its foot, dark-headed under the exhausts
    for (const s of SIDES) {
      const ring = (u0: number, u1: number, z: number): Ring => plan([[u0, s * 3.43], [u0, s * z], [u1, s * z], [u1, s * 3.43]]);
      m.loft("casing", ring(16.55, 19.65, 4.85), FORE - 0.02, ring(17.25, 18.95, 4.74), 10.92, false);
      m.loft("cap", ring(17.25, 18.95, 4.74), 10.92, ring(17.3, 18.9, 4.72), 11.22, false);
      m.loft("cap", ring(17.4, 18.7, 4.7), BRIDGE - 0.01, ring(17.45, 18.65, 4.66), BRIDGE + 0.14, true);
      // the grille abaft it
      const g = new Skin();
      for (const y of spread(9.6, 10.9, 6)) pane(g, -1, 15.87, s * 2.2, y, 1.1, 0.13);
      g.draw(m, "vent");
      const w = new Skin();
      const zf = 3.57;
      pane(w, 2 * s, s * zf, 20.35, 10.05, 0.72, 1.85);
      w.draw(m, "door");
      const glass = new Skin();
      pane(glass, 2 * s, s * (zf + 0.02), 20.35, 10.4, 0.3, 0.4);
      // the window in the slanted front corner
      const [a, b]: P2[] = [[21.35, 3.195], [21.85, 2.8]];
      const o = 0.035;
      glass.quad(at(a[0] + o, 9.9, s * (a[1] + o)), at(b[0] + o, 9.9, s * (b[1] + o)), at(b[0] + o, 10.5, s * (b[1] + o)), at(a[0] + o, 10.5, s * (a[1] + o)), s < 0);
      glass.draw(m, "glass");
      block(m, "pipe", 19.5 + 0.25, 19.75 + 0.18, 9.7, 10.55, s * 3.55 - 0.14, s * 3.55 + 0.14);
      // the ventilators' goosenecks beside the casing
      pipe(m, "house", [[16.2, FORE - 0.02, s * 4.6], [16.2, 10.5, s * 4.6], [16.2, 10.72, s * 4.78], [16.2, 10.4, s * 4.98]], [0.17, 0.17, 0.17, 0.17], 8);
      pipe(m, "house", [[22.75, FORE - 0.02, s * 1.7], [22.75, 10.75, s * 1.7], [22.95, 10.95, s * 1.7], [23.2, 10.7, s * 1.7]], [0.15, 0.15, 0.15, 0.15], 8);
      stairs(m, 23.25, FORE, 21, BRIDGE - 0.02, s * 4.3);
    }
    const doors = new Skin();
    pane(doors, 1, 22.38, 0.9, 10, 0.75, 1.8);
    doors.draw(m, "door");
    const dark = new Skin();
    pane(dark, 1, 22.38, -0.7, 10.1, 0.5, 0.75);
    dark.draw(m, "glass");
    const aft = new Skin();
    pane(aft, -1, 15.87, 0, 10.05, 0.75, 1.9);
    aft.draw(m, "door");
  });
  m.scope("bridge deck", () => {
    plate(m, "house", both(BRIDGE_HALF), 11.2, BRIDGE, "deck");
    // brackets under the wings
    for (const s of SIDES) for (const u of [16.1, 20.6]) m.slab("house", [at(u, 11.21, s * 3.55), at(u, 11.21, s * 4.85), at(u, 10.75, s * 3.55)], [0.08, 0, 0]);
    const edge = BRIDGE_HALF.map(([u, z]): P2 => [u + (u < 16 ? 0.05 : -0.05), z - 0.05]);
    for (const s of SIDES) {
      const line = edge.map(([u, z]): P2 => [u, z * s]);
      // open where the stairs come up
      rail(m, [line[0]!, line[1]!, [20.35, s * 4.9]], BRIDGE);
      rail(m, [[21.35, s * 3.86], line[4]!], BRIDGE);
    }
    rail(m, [[22.8, 2.45], [22.8, -2.45]], BRIDGE);
    rail(m, [[15.15, 2.55], [15.15, -2.55]], BRIDGE);
    for (const s of SIDES) {
      // the life raft in its cradle, a lifebuoy, a floodlight
      const z = s * 4.45;
      bar(m, "white", [15.95, 11.95, z], [17.05, 11.95, z], 0.33, 10, true);
      for (const u of [16.15, 16.85]) {
        block(m, "rail", u - 0.05, u + 0.05, BRIDGE - 0.01, 11.75, z - 0.36, z + 0.36);
        bar(m, "steel", [u, 11.95, z], [u + 0.05, 11.95, z], 0.345, 10);
      }
      buoy(m, at(19.7, 11.95, s * 5.02), [1, 0, 0], [0, 1, 0]);
      bar(m, "black", [21.05, 12.15, s * 4.95], [21.25, 12.1, s * 5.1], 0.16, 6, true);
      bar(m, "rail", [21.05, BRIDGE, s * 4.75], [21.05, 12.1, s * 4.95], 0.03, 4);
    }
    // the ladder to the mast at the middle of the after rail
    for (const z of [-0.65, -0.15]) bar(m, "rail", [14.95, 9.16, z], [14.95, 12.5, z], 0.05, 4, true);
    for (const y of spread(9.6, 12.2, 8)) bar(m, "rail", [14.95, y, -0.65], [14.95, y, -0.15], 0.03, 4);
  });
  m.scope("deck rails", () => {
    rail(m, [[21.1, 6.15], [17.3, 6.15]], FORE + 0.01);
    rail(m, [[21.1, -6.15], [15.95, -6.15], [15.95, -4.6]], FORE + 0.01);
    // rope rails round the boat's platform
    const line: P2[] = [[16.9, 6.2], [12.35, 6.2], [12.35, 3.3], [11.6, 3.1], [11.6, -0.2]];
    for (let i = 0; i + 1 < line.length; i++) {
      const [a, b] = [line[i]!, line[i + 1]!];
      const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.4));
      if (i + 2 === line.length) bar(m, "rail", [b[0], FORE, b[1]], [b[0], 10.15, b[1]], 0.045, 5, true);
      for (let k = 0; k < n; k++) {
        const p = (t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
        const [q, r, c] = [p(k / n), p((k + 1) / n), p((k + 0.5) / n)];
        bar(m, "rail", [q[0], FORE, q[1]], [q[0], 10.15, q[1]], 0.045, 5, true);
        for (const h of [10.1, 9.65]) {
          bar(m, "rope", [q[0], h, q[1]], [c[0], h - 0.13, c[1]], 0.02, 3);
          bar(m, "rope", [c[0], h - 0.13, c[1]], [r[0], h, r[1]], 0.02, 3);
        }
      }
    }
    // blank white boards on the rail, where a number would be
    for (const s of SIDES) {
      const [a, b] = mir(s, 6.19, 6.23);
      solid(m, "gear", 17.7, 19.9, 9.25, 9.65, a, b);
      buoy(m, at(20.6, 9.45, s * 6.2), [1, 0, 0], [0, 1, 0]);
    }
    stairs(m, 11.95, MAIN, 13.9, 9.7, -4.95, 0.6);
  });
}

function buoy(m: MeshBuilder, c: Vec3, e: Vec3, f: Vec3): void {
  const u = c[0] + MID;
  const ring = Array.from({ length: 9 }, (_, i): Vec3 => {
    const a = (i / 8) * Math.PI * 2;
    return [u + (e[0] * Math.cos(a) + f[0] * Math.sin(a)) * 0.3, c[1] + (e[1] * Math.cos(a) + f[1] * Math.sin(a)) * 0.3, c[2] + (e[2] * Math.cos(a) + f[2] * Math.sin(a)) * 0.3];
  });
  pipe(m, "orange", ring, ring.map(() => 0.07), 4, false);
}

/** The wheelhouse's octagon, starboard half from the bow aft: its corners at the foot, under the eaves and at the roof. */
const FOOT: readonly P2[] = [[21.62, 0.68], [21.12, 1.62], [17.42, 1.66], [16.82, 0.68]];
const HEAD: readonly P2[] = [[22.05, 0.8], [21.45, 1.92], [17.08, 1.96], [16.4, 0.8]];
const CROWN: readonly P2[] = [[21.2, 0.6], [20.8, 1.25], [17.7, 1.25], [17.25, 0.6]];

function drawWheelhouse(m: MeshBuilder): void {
  const grow = (half: readonly P2[], d: number): P2[] => half.map(([u, z]): P2 => [u + (u > 19 ? d : -d), z + d * 0.9]);
  const y0 = BRIDGE - 0.01;
  m.loft("bridge", plan(both(FOOT)), y0, plan(both(HEAD)), EAVES - 0.03, false);
  m.loft("eaves", plan(both(HEAD)), EAVES - 0.03, plan(both(grow(HEAD, 0.14))), EAVES, false);
  m.loft("eaves", plan(both(grow(HEAD, 0.14))), EAVES, plan(both(grow(HEAD, 0.12))), EAVES + 0.07, false);
  m.loft("eaves", plan(both(grow(HEAD, 0.12))), EAVES + 0.07, plan(both(CROWN)), ROOF, false);
  m.cap("eaves", plan(both(CROWN)), ROOF);
  // a pane on the wall between corners i and i + 1, t0..t1 along it, y0..y1 up it, over the plating
  const wall = (lower: readonly P2[], upper: readonly P2[], ya: number, yb: number) => (s: number, i: number, t: number, y: number, off: number): Vec3 => {
    const c = (h: readonly P2[], k: number): P2 => (k < h.length ? h[k]! : k === h.length ? [h[h.length - 1]![0], -h[h.length - 1]![1]] : h[0]!);
    const c1 = (h: readonly P2[], k: number): P2 => (k < 0 ? [h[0]![0], -h[0]![1]] : c(h, k));
    const w = (y - ya) / (yb - ya);
    const p = (k: number): P2 => [c1(lower, k)[0] + (c1(upper, k)[0] - c1(lower, k)[0]) * w, c1(lower, k)[1] + (c1(upper, k)[1] - c1(lower, k)[1]) * w];
    const [a, b] = [p(i), p(i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return at(a[0] + (b[0] - a[0]) * t + ((b[1] - a[1]) / l) * off, y, s * (a[1] + (b[1] - a[1]) * t - ((b[0] - a[0]) / l) * off));
  };
  const glass = new Skin();
  const seal = new Skin();
  const W = wall(FOOT, HEAD, y0, EAVES - 0.03);
  const R = wall(grow(HEAD, 0.12), CROWN, EAVES + 0.07, ROOF);
  const put = (f: typeof W, s: number, i: number, t0: number, t1: number, ya: number, yb: number, e: number): void => {
    for (const [skin, off, d] of [[seal, 0.02, 0], [glass, 0.035, e]] as Array<[Skin, number, number]>) {
      const dt = d * (t1 - t0);
      const dy = d * 0.7;
      skin.quad(f(s, i, t0 + dt, ya + dy, off), f(s, i, t1 - dt, ya + dy, off), f(s, i, t1 - dt, yb - dy, off), f(s, i, t0 + dt, yb - dy, off), s > 0);
    }
  };
  m.scope("wheelhouse windows", () => {
    // the front and the after wall's one pane each
    put(W, 1, -1, 0.1, 0.9, 11.74, 13.4, 0.05);
    put(W, 1, 3, 0.1, 0.9, 11.74, 13.4, 0.05);
    for (const s of SIDES) {
      // the slanted corners, the side's three forward of the door, the corner aft of it
      put(W, s, 0, 0.1, 0.9, 11.74, 13.4, 0.05);
      put(W, s, 2, 0.12, 0.9, 11.74, 13.4, 0.05);
      put(W, s, 1, 0.03, 0.14, 11.74, 13.4, 0.08);
      put(W, s, 1, 0.19, 0.4, 11.74, 13.4, 0.05);
      put(W, s, 1, 0.45, 0.62, 11.74, 13.4, 0.05);
      // the door's two lights
      put(W, s, 1, 0.71, 0.77, 12.6, 13.2, 0.08);
      put(W, s, 1, 0.71, 0.77, 11.75, 12.25, 0.08);
      // the roof's own lights over them
      put(R, s, 0, 0.14, 0.86, 13.74, 14.09, 0.06);
      put(R, s, 2, 0.14, 0.86, 13.74, 14.09, 0.06);
      put(R, s, 1, 0.17, 0.25, 13.74, 14.09, 0.08);
      put(R, s, 1, 0.28, 0.36, 13.74, 14.09, 0.08);
    }
    put(R, 1, -1, 0.12, 0.88, 13.74, 14.09, 0.06);
    put(R, 1, 3, 0.12, 0.88, 13.74, 14.09, 0.06);
    seal.draw(m, "seal");
    glass.draw(m, "glass");
  });
  m.scope("wheelhouse ladders", () => {
    for (const s of SIDES) {
      const p = (y: number, d: number): Vec3 => [20 + d, y, s * (1.86 + (y - y0) * 0.14 + (y > EAVES ? -0.6 * (y - EAVES) : 0))];
      for (const d of [-0.2, 0.2]) {
        bar(m, "rail", p(BRIDGE, d), p(EAVES + 0.1, d), 0.03, 4);
        bar(m, "rail", p(EAVES + 0.1, d), p(ROOF + 0.9, d), 0.03, 4);
      }
      for (const y of spread(11.7, 13.5, 7)) bar(m, "rail", p(y, -0.2), p(y, 0.2), 0.025, 4);
    }
  });
}

// --- the roof, the fire main and the exhausts ------------------------------------------

/** A fire monitor: its foot, how it is turned (1 forward), the big ones hooded. */
function monitor(m: MeshBuilder, u: number, y: number, z: number, hood: boolean): void {
  const s = Math.sign(z);
  if (hood) {
    post(m, "pipe", u, z, y, y + 1.02, 0.13, 0.13, 8, false);
    post(m, "pipe", u, z, y + 0.28, y + 0.4, 0.2, 0.2, 8);
    const ring = (k: number): Ring => plan([[u - 0.62 * k, z - 0.24 * k], [u - 0.62 * k, z + 0.24 * k], [u - 0.2, z + 0.34 * k], [u + 0.36 * k, z + 0.26 * k], [u + 0.36 * k, z - 0.26 * k], [u - 0.2, z - 0.34 * k]]);
    m.cap("pipe", ring(1), y + 0.92, false);
    m.loft("pipe", ring(1), y + 0.92, ring(1), y + 1.24, false);
    m.loft("pipe", ring(1), y + 1.24, ring(0.68), y + 1.46, true);
    pipe(m, "pipe", [[u + 0.25, y + 1.12, z], [u + 0.62, y + 1.24, z + s * 0.05], [u + 0.95, y + 1.4, z + s * 0.08]], [0.13, 0.1, 0.12], 8);
    bar(m, "black", [u + 0.5, y + 1.3, z], [u + 0.86, y + 1.55, z], 0.03, 4);
    return;
  }
  pipe(m, "pipe", [[u, y, z * 0.75], [u, y + 0.08, z], [u, y + 0.5, z]], [0.12, 0.12, 0.12], 8);
  post(m, "black", u, z, y + 0.3, y + 0.46, 0.17, 0.17, 8);
  solid(m, "pipe", u - 0.17, u + 0.2, y + 0.5, y + 0.82, z - 0.16, z + 0.16);
  pipe(m, "pipe", [[u + 0.1, y + 0.66, z], [u + 0.45, y + 0.86, z + s * 0.06], [u + 0.86, y + 1.12, z + s * 0.12]], [0.1, 0.08, 0.1], 7);
}

function drawRoof(m: MeshBuilder): void {
  m.scope("monitor platforms", () => {
    for (const s of SIDES) {
      const pts: P2[] = [[18, s * 1.1], [17.95, s * 2.6], [18.2, s * 2.95], [19.6, s * 2.95], [19.95, s * 2.6], [19.95, s * 1.1]];
      plate(m, "eaves", pts, 14.12, 14.24, "deck");
      for (const u of [18.3, 19.5]) m.slab("eaves", [at(u, 14.13, s * 1.3), at(u, 14.13, s * 2.85), at(u, 13.62, s * 1.9)], [0.07, 0, 0]);
      rail(m, [[17.98, s * 1.5], [17.98, s * 2.58], [18.2, s * 2.9], [19.6, s * 2.9], [19.9, s * 2.58], [19.9, s * 1.5]], 14.24, "rail", 0.92, 1.2);
      monitor(m, 18.95, 14.22, s * 2.3, true);
    }
    rail(m, [[19.9, 1.5], [20.75, 1.2], [21.15, 0.58], [21.15, -0.58], [20.75, -1.2], [19.9, -1.5]], ROOF, "rail", 0.94, 1.1);
    rail(m, [[17.98, 1.5], [17.65, 1.15], [17.3, 0.56], [17.3, -0.56], [17.65, -1.15], [17.98, -1.5]], ROOF, "rail", 0.94, 1.1);
  });
  m.scope("fire main", () => {
    for (const s of SIDES) {
      // from the monitor's foot out under its platform, over and down to the deck beside the exhausts
      const pts: Vec3[] = [[18.95, 14.14, s * 2.3], [18.95, 13.75, s * 2.3], [18.8, 13.45, s * 2.5], [18.55, 13.35, s * 2.85], [18.3, 13.22, s * 3.2], [18.2, 12.9, s * 3.36], [18.2, BRIDGE, s * 3.36]];
      pipe(m, "pipe", pts, pts.map(() => 0.17), 9, false);
      bar(m, "pipe", [18.2, 12.2, s * 3.36], [18.2, 12.32, s * 3.36], 0.24, 9, true);
      // the smaller one that feeds the mast
      const thin: Vec3[] = [[17.95, 14.36, s * 0.7], [17.85, 14.36, s * 2.4], [17.85, 14.3, s * 2.85], [17.7, 13.3, s * 3.35], [17.7, 12.9, s * 3.4], [17.7, BRIDGE, s * 3.4]];
      if (s > 0) pipe(m, "pipe", thin, thin.map(() => 0.1), 8, false);
    }
  });
  m.scope("exhausts", () => {
    for (const s of SIDES) {
      const z = s * 4.2;
      const big: Vec3[] = [[18.05, BRIDGE + 0.1, z], [18.05, 13.8, z], [17.96, 14.12, z], [17.76, 14.46, z], [17.5, 14.82, z]];
      pipe(m, "exhaust", big, [0.32, 0.32, 0.32, 0.32, 0.31], 12, true, true);
      const thin: Vec3[] = [[17.5, BRIDGE + 0.1, z - s * 0.12], [17.5, 13.35, z - s * 0.12], [17.44, 13.62, z - s * 0.12], [17.2, 13.98, z - s * 0.12]];
      pipe(m, "exhaust", thin, [0.17, 0.17, 0.17, 0.16], 8, true, true);
      const mouth = new Skin();
      disc(mouth, at(17.485, 14.82, z), [0, 1.7, 0], [0, 0, 1], 0, 0.26, 10, -1);
      mouth.draw(m, "black");
      m.emit("smoke", at(17.45, 14.95, z), 0.3);
    }
    // the galley's and the heater's pipe to starboard, a tee at its head
    bar(m, "exhaust", [16.6, BRIDGE, 3.5], [16.6, 13.6, 3.5], 0.08, 6);
    bar(m, "exhaust", [16.35, 13.62, 3.5], [16.85, 13.62, 3.5], 0.1, 6, true);
  });
  m.scope("search lights", () => {
    for (const [u, y, z, r, d] of [[20.75, 15.38, -0.85, 0.3, 1], [17.4, 15.42, 0.75, 0.28, -1], [20.7, 15.3, 0.95, 0.2, 1], [17.35, 15.3, -1, 0.2, -1]] as Array<[number, number, number, number, number]>) {
      post(m, "bridge", u, z, ROOF - 0.01, y - 0.42, 0.13, 0.11, 8);
      bar(m, "steel", [u, y - 0.45, z], [u, y, z], 0.04, 4);
      bar(m, "white", [u - 0.24 * d, y - 0.008, z], [u + 0.22 * d, y + 0.02, z], r, 10, true);
      const face = new Skin();
      disc(face, at(u + 0.24 * d, y + 0.02, z), [0, 1, 0], [0, 0, 1], 0, r * 0.86, 10, d);
      face.draw(m, "lampFace");
    }
    // the monitor under its cover at the middle, a life of blue cloth over it
    post(m, "cover", 20.5, 0.05, ROOF - 0.01, 15.1, 0.26, 0.2, 8, false);
    post(m, "cover", 20.5, 0.05, 15.1, 15.5, 0.2, 0.4, 8, true);
  });
}

function drawMast(m: MeshBuilder): void {
  const u = 18.1;
  m.scope("mast", () => {
    // a tapering box column with two struts aft, the ladder in its hoops behind it
    const ring = (k: number, d: number): Ring => plan([[u - k, -d], [u - k, d], [u + k, d], [u + k, -d]]);
    m.loft("mast", ring(0.26, 0.24), ROOF - 0.01, ring(0.21, 0.19), 18.5, false);
    m.loft("mast", ring(0.21, 0.19), 18.5, ring(0.15, 0.14), 22.85, true);
    for (const s of SIDES) bar(m, "mast", [u + 0.05, 16.4, s * 0.15], [18.95, ROOF, s * 1], 0.08, 5);
    for (const y of [16.65, 17.4, 18.52, 19.7, 21.5, 22.86]) solid(m, "mast", 17.42, u - 0.05, y - 0.04, y + 0.04, -0.3, 0.3);
    for (const z of [-0.24, 0.24]) bar(m, "mast", [17.46, ROOF, z], [17.46, 22.9, z], 0.032, 4);
    for (const y of spread(14.6, 22.5, 17)) bar(m, "mast", [17.46, y, -0.24], [17.46, y, 0.24], 0.022, 3);
    // the riser of the mast's monitors before it, its cross pipe on the platform
    pipe(m, "pipe", [[18.52, ROOF, 0], [18.52, 18.42, 0]], [0.145, 0.145], 8, false);
    bar(m, "pipe", [18.52, 18.52, -1.0], [18.52, 18.52, 1.0], 0.13, 8);
    plate(m, "mast", [[18.05, -1.45], [18.05, 1.45], [18.85, 1.45], [18.85, -1.45]], 18.3, 18.37);
    for (const s of SIDES) {
      bar(m, "mast", [18.3, 19.4, s * 0.12], [18.3, 18.37, s * 1.15], 0.05, 4);
      bar(m, "mast", [18.3, 17.55, s * 0.12], [18.3, 18.31, s * 1.1], 0.05, 4);
    }
  });
  m.scope("mast monitors", () => {
    for (const s of SIDES) monitor(m, 18.52, 18.52, s * 1.14, false);
  });
  m.scope("radars", () => {
    // the lower scanner out to port, the upper one ahead on its bracket
    plate(m, "mast", [[18, -0.1], [18.4, -0.1], [18.35, -1.7], [18.02, -1.7]], 16.6, 16.75);
    post(m, "white", 18.18, -1.4, 16.74, 17.08, 0.2, 0.15, 10);
    m.slab("radar", [at(17.35, 17.1, -0.7), at(19.05, 17.1, -2.2), at(19.05, 17.24, -2.2), at(17.35, 17.24, -0.7)], [0.08, 0, 0.1]);
    m.slab("mast", [at(18.2, 21.2, -0.3), at(19.95, 21.12, -0.3), at(19.95, 21.24, -0.3), at(18.2, 21.36, -0.3)], [0, 0, 0.6]);
    bar(m, "mast", [18.25, 20.5, 0], [19.4, 21.15, 0], 0.05, 4);
    post(m, "white", 19.6, 0, 21.23, 21.55, 0.2, 0.15, 10);
    m.slab("radar", [at(18.75, 21.57, -0.75), at(20.5, 21.57, 0.75), at(20.5, 21.7, 0.75), at(18.75, 21.7, -0.75)], [0.08, 0, -0.1]);
  });
  m.scope("lights and aerials", () => {
    for (const [a, y, z] of [[18.55, 20.2, 0], [18.6, 19.3, 0.35], [18.55, 17.6, 0.45], [18.5, 16.1, 0.42], [18.5, 16.1, -0.42], [18.2, 22.95, -0.22]] as Array<[number, number, number]>) {
      post(m, "black", a, z, y, y + 0.34, 0.1, 0.1, 7);
      solid(m, "mast", u + 0.05, a + 0.12, y - 0.06, y + 0.01, z - 0.12, z + 0.12);
      if (Math.abs(z) > 0.2) solid(m, "mast", a - 0.1, a + 0.1, y - 0.06, y + 0.005, Math.min(z, 0), Math.max(z, 0));
    }
    // the yard with its lamps under the head, the gaff aft
    bar(m, "mast", [18.7, 22.3, -0.9], [18.7, 22.3, 0.9], 0.045, 5, true);
    bar(m, "mast", [18.1, 22.3, 0], [18.72, 22.3, 0], 0.05, 5);
    for (const z of [-0.85, 0.85]) post(m, "black", 18.7, z, 22.3, 22.75, 0.09, 0.09, 7);
    bar(m, "mast", [18, 23.2, 0], [16.5, 23.25, 0], 0.035, 4, true);
    bar(m, "mast", [18, 22.7, 0], [17.1, 23.2, 0], 0.03, 4);
    post(m, "black", 18.02, 0.05, 22.85, 23.75, 0.07, 0.09, 7);
    // whip aerials from the roof's rail
    bar(m, "white", [20.3, 15.1, -1.3], [20.9, 22.6, -1.45], 0.03, 4);
    bar(m, "white", [20.6, 15.1, 1.2], [20.75, 19.6, 1.3], 0.025, 4);
    bar(m, "white", [17.8, 15.1, 1.3], [17.6, 20.4, 1.5], 0.025, 4);
    post(m, "white", 17.55, -0.45, 15.15, 15.5, 0.24, 0.12, 10);
    bar(m, "rail", [17.55, ROOF, -0.45], [17.55, 15.2, -0.45], 0.04, 4);
  });
}

// --- cranes, boat and the towing winch ---------------------------------------------------

function drawCranes(m: MeshBuilder): void {
  m.scope("boat crane", () => {
    const [u, z] = [13, 5.1];
    post(m, "gear", u, z, FORE, 10.7, 0.32, 0.3, 10);
    solid(m, "gear", u - 0.42, u + 0.42, 10.6, 11.15, z - 0.36, z + 0.4);
    bar(m, "gear", [u + 0.1, 11.1, z + 0.22], [u + 0.1, 11.95, z + 0.22], 0.15, 8, true);
    bar(m, "black", [u - 0.6, 10.9, z + 0.1], [u - 0.4, 10.9, z + 0.1], 0.24, 8, true);
    // the jib over the boat, its ram under it
    const tip: Vec3 = [14.15, 13.55, 1.15];
    m.rod("gear", at(u, 11, z - 0.1), at(tip[0], tip[1], tip[2]), 0.2, 4, true);
    m.rod("gear", at(u, 10.9, z - 0.1), at(13.6, 12.55, 2.95), 0.25, 4, true);
    bar(m, "steel", [u - 0.1, 10.5, z - 0.3], [13.35, 11.65, 3.6], 0.08, 6);
    bar(m, "rope", [tip[0], tip[1] - 0.1, tip[2]], [13.55, 11, 2.55], 0.025, 3);
  });
  m.scope("rescue boat", () => {
    // a rigid inflatable on its chocks: the tube round a grey hull, its engine and console
    const c = (t: number, w: number): P2 => [11.4 + t * 4.1, 3.3 - t * 0.75 + w];
    const y = 10.4;
    const tube: Vec3[] = [];
    const rim: P2[] = [[0, 0.62], [0.5, 0.66], [0.75, 0.55], [0.92, 0.25], [1, 0], [0.92, -0.25], [0.75, -0.55], [0.5, -0.66], [0, -0.62]];
    for (const [t, w] of rim) { const q = c(t, w); tube.push([q[0], y + Math.max(0, t - 0.6) * 0.75, q[1]]); }
    pipe(m, "boat", tube, tube.map((_, i) => (i === 0 || i === tube.length - 1 ? 0.14 : 0.23)), 8);
    const low = (k: number): P2[] => ([[0.02, 0.5], [0.6, 0.5], [0.94, 0], [0.6, -0.5], [0.02, -0.5]] as P2[]).map(([t, w]): P2 => c(0.5 + (t - 0.5) * k, w * k));
    const [r0, r1] = [plan(low(0.7)), plan(low(1))];
    m.cap("boat", r0, 9.72, false);
    m.loft("boat", r0, 9.72, r1, y - 0.02, false);
    m.cap("steel", r1, y - 0.02);
    const e = c(0.02, 0);
    block(m, "black", e[0] - 0.32, e[0] + 0.05, 10.2, 11.1, e[1] - 0.17, e[1] + 0.17);
    const h = c(0.4, 0);
    block(m, "black", h[0] - 0.2, h[0] + 0.25, y - 0.04, 11, h[1] - 0.24, h[1] + 0.24);
    for (const t of [0.2, 0.7]) { const q = c(t, 0); block(m, "rail", q[0] - 0.06, q[0] + 0.06, FORE, 9.8, q[1] - 0.5, q[1] + 0.5); }
  });
  m.scope("knuckle crane", () => {
    const [u, z] = [12.42, -5.4];
    post(m, "gear", u, z, MAIN - 0.02, 7.5, 0.42, 0.34, 10);
    post(m, "gear", u, z, 7.48, 9.9, 0.2, 0.2, 8);
    // folded: the first arm forward to its joint, the second back over it and down
    m.slab("gear", [at(12.2, 10.2, z - 0.12), at(12.2, 9.8, z - 0.12), at(12.75, 9.68, z - 0.12), at(14.7, 9.98, z - 0.12), at(14.75, 10.24, z - 0.12)], [0, 0, 0.24]);
    m.slab("gear", [at(14.7, 10.58, z + 0.14), at(14.7, 10.28, z + 0.14), at(12.7, 10.36, z + 0.14), at(12.15, 10, z + 0.14), at(12.08, 9.3, z + 0.14), at(11.86, 9.3, z + 0.14), at(11.84, 10.2, z + 0.14), at(12.3, 10.62, z + 0.14)], [0, 0, 0.2]);
    bar(m, "steel", [12.7, 9.62, z - 0.05], [13.9, 9.72, z - 0.05], 0.06, 6);
    bar(m, "gear", [14.72, 10.27, z - 0.18], [14.72, 10.27, z + 0.4], 0.22, 10, true);
    bar(m, "yellow", [11.98, 9.3, z + 0.28], [11.98, 8.9, z + 0.28], 0.05, 5);
    bar(m, "orange", [11.98, 8.9, z + 0.28], [12.1, 8.65, z + 0.28], 0.08, 5, true);
  });
}

function drawForedeck(m: MeshBuilder): void {
  const y = 10.02;
  m.scope("towing winch", () => {
    const c = 24.75;
    // one drum full of line between its cheeks, the drive's housing to port, warping heads out at both ends of the shaft
    for (const z of [0.32, -0.62]) {
      bar(m, "gear", [c, y, z - 0.06], [c, y, z + 0.06], 1.03, 16, true);
      block(m, "gear", c - 0.75, c + 0.75, FORE - 0.02, 9.4, z - 0.09, z + 0.09);
    }
    bar(m, "line", [c, y, -0.56], [c, y, 0.26], 0.82, 14);
    const spokes = new Skin();
    for (const k of [0, 1, 2, 3, 4, 5]) {
      const a = (k / 6) * Math.PI * 2;
      const p = (r: number, w: number): Vec3 => at(c + Math.cos(a) * r - Math.sin(a) * w, y + Math.sin(a) * r + Math.cos(a) * w, 0.395);
      spokes.quad(p(0.25, -0.05), p(0.98, -0.05), p(0.98, 0.05), p(0.25, 0.05), true);
    }
    spokes.draw(m, "steel");
    block(m, "gear", c - 0.7, c + 0.75, FORE - 0.02, 10.75, -1.45, -0.72);
    m.slab("gear", [at(c - 0.7, 10.74, -1.44), at(c + 0.5, 10.74, -1.44), at(c + 0.1, 11, -1.44), at(c - 0.6, 11, -1.44)], [0, 0, 0.7]);
    bar(m, "gear", [c, 9.98, 0.38], [c, 9.98, 2.95], 0.13, 8);
    for (const z of [1.15, 2.05]) block(m, "gear", c - 0.3, c + 0.3, FORE - 0.02, 10.2, z - 0.1, z + 0.1);
    horn(m, "gear", c, 9.98, 2.15, 1);
    bar(m, "gear", [c, 9.98, -1.45], [c, 9.98, -2], 0.13, 8);
    horn(m, "yellow", c, 9.98, -1.9, -1);
    block(m, "gear", c - 1.1, c + 1.1, FORE - 0.02, 9.1, -1.6, 2.2);
  });
  m.scope("bow staple", () => {
    // the bent tube the line runs out under
    for (const s of SIDES) pipe(m, "steel", [[26.75, FORE - 0.02, s * 1.15], [27.55, 10.36, s * 0.42], [28.35, FORE - 0.02, s * 0.95]], [0.17, 0.17, 0.17], 8, false);
    bar(m, "steel", [27.55, 10.36, -0.55], [27.55, 10.36, 0.55], 0.2, 10, true);
    block(m, "gear", 26.5, 28.6, FORE - 0.02, FORE + 0.06, -1.4, 1.4);
    // the line, slack from the drum
    bar(m, "line", [25.3, 9.5, 0], [27.5, 10.1, 0], 0.05, 5);
  });
  m.scope("bitts", () => {
    for (const s of SIDES) {
      for (const [u, z] of [[23.6, 5.1], [29.3, 2.9]] as P2[]) {
        block(m, "gear", u - 0.75, u + 0.75, FORE - 0.02, FORE + 0.1, s * z - 0.26, s * z + 0.26);
        for (const d of [-0.42, 0.42]) {
          post(m, "gear", u + d, s * z, FORE + 0.08, 9.55, 0.17, 0.17, 8, false);
          post(m, "gear", u + d, s * z, 9.55, 9.63, 0.23, 0.23, 8);
        }
      }
      // hatches and vents on the forecastle
      post(m, "house", 26, s * 4.2, FORE - 0.02, 9.5, 0.16, 0.16, 8, false);
      post(m, "house", 26, s * 4.2, 9.5, 9.66, 0.3, 0.3, 8);
    }
    block(m, "gear", 30, 30.7, FORE - 0.02, 9.12, -0.35, 0.35);
  });
}

/** A warping head: hollow-waisted, its rim outboard (d = 1 to starboard). */
function horn(m: MeshBuilder, mat: string, u: number, y: number, z: number, d: number): void {
  const st: P2[] = [[0, 0.3], [0.15, 0.25], [0.65, 0.24], [0.88, 0.4], [0.95, 0.4]];
  const ring = (r: number): Ring => Array.from({ length: 10 }, (_, k): [number, number] => [X(u) + Math.cos((k / 10) * Math.PI * 2) * r, y + Math.sin((k / 10) * Math.PI * 2) * r]);
  for (let i = 0; i + 1 < st.length; i++) {
    const [a, b] = [st[i]!, st[i + 1]!];
    const [za, zb] = [z + d * a[0], z + d * b[0]];
    if (d > 0) m.sweep(mat, "z", ring(a[1]), za, ring(b[1]), zb, i === 0 || i + 2 === st.length);
    else m.sweep(mat, "z", ring(b[1]), zb, ring(a[1]), za, i === 0 || i + 2 === st.length);
  }
}

// --- the spec ----------------------------------------------------------------------

/**
 * The paint, each a photographed tug's whole scheme (assets/ship-harbour-tug/SOURCES.md): red, a Gdansk tug's red hull, house and
 * casings under a white wheelhouse; black, a Zeeland tug's black hull and white house with yellow eaves and mast; green, a
 * Puget Sound tug's green hull, casings and mast with a white house.
 */
const PAINT: Record<string, Record<string, string>> = {
  red: {
    hull: "#c23a2b", house: "#c23a2b", bridge: "#eef0ee", eaves: "#e2572f", casing: "#c23a2b", cap: "#8c2b23", mast: "#8f342b", deck: "#3f7358", inner: "#a93328",
    gear: "#2c5a48", door: "#e6e8e6", rail: "#eef0ee", ladder: "#d9dcda", pipe: "#a5271f", exhaust: "#2a2b2c", boat: "#e06a24", vent: "#7d251d",
  },
  black: {
    hull: "#202327", house: "#f1f2ef", bridge: "#f1f2ef", eaves: "#e3c431", casing: "#f1f2ef", cap: "#202327", mast: "#dfbf2c", deck: "#4c8468", inner: "#e4e6e2",
    gear: "#33383d", door: "#d9dcd8", rail: "#f1f2ef", ladder: "#8d9294", pipe: "#b93a2c", exhaust: "#1d1f21", boat: "#e06a24", vent: "#9da2a2",
  },
  green: {
    hull: "#1d5a43", house: "#f1f2ee", bridge: "#f1f2ee", eaves: "#f1f2ee", casing: "#1d5a43", cap: "#143e2f", mast: "#25503f", deck: "#5c7a6c", inner: "#2f6a54",
    gear: "#23503f", door: "#dcdfda", rail: "#f1f2ee", ladder: "#8b9490", pipe: "#a92f26", exhaust: "#6d4b38", boat: "#c23a2b", vent: "#123527",
  },
};

export function harbourTugSpec(p?: ParamValues): ShipSpec {
  const paint = PAINT[pick(HARBOUR_TUG_PARAMS, p, "livery")]!;
  return {
    kind: "service",
    hull: HULL,
    livery: {
      ...paint, funnel: paint.casing!, bottom: "#a13a31", boot: "#a13a31", glass: "#2b3d40", rubber: "#2b2c2d", groove: "#161718", strap: "#c9c4b4", roller: "#4d5a66", rust: "#80503c",
      steel: "#a29c8c", prop: "#b08d4a", line: "#c6b97e", lamp: "#f0dfa0", lampFace: "#dfe7ea", radar: "#e9ebe8", cover: "#2d57a0", seal: "#1b2022", rope: "#b9b39f",
    },
    items: [
      { k: "mooring", at: [12.9].map((u) => K(u)), hw: 5.2, s: 0.42, mat: "gear", name: "side bitts" },
      // the ship's highest point: the game's draftFrac is measured on this list
      { k: "mast", u: K(18.42), y: [22.7, 24.1], r: 0.05, mat: "mast", name: "topmast" },
    ],
  };
}

export function shipHarbourTug(p?: ParamValues): MeshBuilder {
  const m = worldShip(harbourTugSpec(p));
  const water = m.rig!.water!;
  // the kit's rig knows no azimuth drives: where the two stir the water
  m.rig = { ...m.rig, water: { ...water, churn: SIDES.map((s) => ({ kind: "screw" as const, at: [X(DRIVE), DRAFT, s * DRIVE_Z] as Vec3, width: 2.4 })) } };
  m.scope("under water", () => drawUnderwater(m));
  m.scope("forecastle side", () => drawForeside(m));
  m.scope("fenders", () => drawFenders(m));
  m.scope("bulwarks", () => drawBulwarks(m));
  m.scope("stern", () => drawStern(m));
  m.scope("houses", () => drawHouses(m));
  m.scope("wheelhouse", () => drawWheelhouse(m));
  m.scope("wheelhouse roof", () => drawRoof(m));
  m.scope("mast", () => drawMast(m));
  m.scope("cranes and boat", () => drawCranes(m));
  m.scope("foredeck", () => drawForedeck(m));
  return m;
}

/** The distant model's palette: the fenders one dark band, the panes the LOD's glass. */
const farPalette = (p: Record<string, MaterialSpec>): Record<string, MaterialSpec> => ({ ...LOD_PALETTE, ...p, fender: p.rubber! });

/** The distant model: the red bottom and the hull, the forecastle ringed with fenders, the houses, the leaning wheelhouse, exhausts and mast. */
export function shipHarbourTugLod(p?: ParamValues): MeshBuilder {
  const m = new MeshBuilder(farPalette(shipPalette(harbourTugSpec(p).livery)));
  const ring = (half: readonly P2[]): Ring => plan(both(half));
  m.scope("hull", () => {
    const side: P2[] = [[0.4, 5.6], [27, 6.3], [31.6, 3.3]];
    lodStack(m, [[0, ring([[8, 2], [24, 3], [25.5, 1]])], [RED, ring(side)], [MAIN, ring(side)]], ["bottom", "hull"], "deck");
  });
  m.scope("forecastle", () => {
    const side: P2[] = [[BREAK, 6.32], [27.4, 6.36], [33.1, 3.6]];
    lodStack(m, [[MAIN - 0.05, ring(side)], [8.3, ring(side)], [9.9, ring(side)]], ["hull", "fender"], "deck");
  });
  m.scope("house", () => {
    const side: P2[] = [[13, 3.4], [22.4, 3.4]];
    lodStack(m, [[MAIN - 0.03, ring(side)], [BRIDGE, ring(side)]], ["house"], "house");
  });
  m.scope("wheelhouse", () => lodStack(m, [[BRIDGE - 0.1, ring([[16.95, 1.3], [21.5, 1.3]])], [ROOF - 0.3, ring([[16.4, 1.8], [22, 1.8]])]], [LOD_GLASS], "eaves"));
  m.scope("mast and exhausts", () => {
    lodBar(m, "mast", at(18.1, ROOF - 0.4, 0), at(18.1, 24.1, 0), 0.32, 3);
    for (const s of SIDES) lodBar(m, "exhaust", at(18.05, BRIDGE - 0.1, s * 3.9), at(17.6, 15.1, s * 4.1), 0.42, 3);
  });
  return m;
}
