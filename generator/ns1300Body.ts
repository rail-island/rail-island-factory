// The body of the NS 1300 (nl1300.ts): the shell with its two cabs, the skirts, the sides and the roof, measured with
// seven cameras solved together over the photographs of 1301, 1302, 1307, 1312 and 1315 (assets/ns-1300/SOURCES.md),
// scaled by 18.95 m over the buffers and the 1.75 m between them; 1.3 - 2.6 px rms, two to five centimetres on the body.
// Metres over the rail and from the middle:
//
// - the cab narrows in plan: the sides run in from 1.484 at 7.0 (ahead of the door) to 1.345 at a crease 0.31 behind the
//   tip, round a corner of about 0.3 into a face that is a shallow vee, 0.06 back at 1.0 out, creased up its middle;
// - the face leans back from 8.90 at the skirt (1.47) over 8.765 (2.53) to 8.695 under the roof (3.262), where the dome
//   rises without a brow (no photograph shows one; only a short gutter over each windscreen's outer corner) to 3.715;
// - two panes 0.06 - 0.98 out and 2.70 - 3.22 high in one frame (1.035; 2.645 - 3.25) with a thin pillar over the crease;
// - the body's foot 1.2, a sole bar below it to 1.0; ahead of 6.95 the side falls in a curve to a skirt 0.61 over the rail,
//   which turns under and runs round the corners below the buffer beam, open 0.17 either side of the middle;
// - the sides: portholes at 1.387 and 3.707, 2.893 high; the cab's window 7.23 - 8.03, the door 6.05 - 6.73 under a hooked
//   gutter between its rails; the number 4.74 from the middle toward the right end as seen, the big logo 3.81 toward the left;
// - the roof as the CC 7100's: a lid at 3.80 over a dark slot on brackets, sloping down onto the domes at 7.3 - 7.75.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { boss } from "./cd130Body.ts";
import { lerpTable, rect, roundRect, surfaceDecal, surfacePanel, type Place } from "./czElectricKit.ts";
import { cone, disc, nub } from "./frCc7100Body.ts";
import { letters, wordWidth, type LetterStyle } from "./letters.ts";
import { block, side } from "./vehicleParts.ts";

type Table = ReadonlyArray<readonly [number, number]>;
type Pt = readonly [number, number];

/** Half the width, the body's foot, the window band, the roof paint's edge, the crown, the lid. */
export const W = 1.484;
export const Y0 = 1.2;
export const SKIRT = 1.47;
export const BAND: Pt = [2.53, 3.262];
export const ROOF = 3.4;
export const CROWN = 3.715;
export const LID = 3.8;
/** The buffer beam's face. */
export const BEAM_X = 8.93;
/** Where the sides begin to run in toward the cab's corner. */
export const TAPER = 7.0;
export const SCREEN = { z0: 0.06, z1: 0.98, y0: 2.7, y1: 3.22 } as const;
export const DOOR: Pt = [6.05, 6.73];
export const WINDOW = [7.23, 8.03, 2.55, 3.245] as const;
export const PORTS = [-3.707, -1.387, 1.387, 3.707];
export const PORT_Y = 2.893;

/** The face's middle line [y, |x|] and the half width, bottom first. */
export const TIP: Table = [[0.5, 8.905], [Y0, 8.905], [SKIRT, 8.9], [BAND[0], 8.765], [BAND[1], 8.695], [3.33, 8.683], [ROOF, 8.655], [3.47, 8.59], [3.54, 8.465], [3.6, 8.3], [3.66, 8.07], [3.7, 7.8], [CROWN, 7.6]];
export const HW: Table = [[0.5, W], [BAND[1], W], [3.33, 1.478], [ROOF, 1.455], [3.47, 1.395], [3.54, 1.27], [3.6, 1.08], [3.66, 0.8], [3.7, 0.5], [CROWN, 0.3]];
const tip = (y: number): number => lerpTable(TIP, y);
const hw = (y: number): number => lerpTable(HW, y);

/** The cab in plan at full width: how far behind the tip, how far out; the middle, the vee's end, the corner, the crease. */
const PLAN: ReadonlyArray<Pt> = [[0, 0], [0.06, 1.0], [0.075, 1.09], [0.105, 1.17], [0.155, 1.24], [0.225, 1.3], [0.31, 1.345]];
const LAST = PLAN.length - 1;
/** The side wall's |z| at x, height y: straight from the taper's start to the crease, which leans back with the face. */
export const wallZ = (x: number, y: number): number => (x <= TAPER ? W : W - ((W - PLAN[LAST]![1]) * (x - TAPER)) / (tip(y) - PLAN[LAST]![0] - TAPER));

/** A stop on the way round the cab: on the face and the corner `b` is the setback behind the tip, on the side the x. */
interface Stop { side: boolean; b: number; z: number; nx: number; nz: number }
const SIDE_N: Pt = [0.0974, 0.9952];
const STOPS: ReadonlyArray<Stop> = (() => {
  const seg: Pt[] = [];
  for (let i = 1; i <= LAST; i++) {
    const a = PLAN[i - 1]!, b = PLAN[i]!, dz = b[1] - a[1], dx = b[0] - a[0], l = Math.hypot(dx, dz);
    seg.push([dz / l, dx / l]);
  }
  seg.push(SIDE_N);
  return PLAN.map((p, i): Stop => {
    if (i === 0) return { side: false, b: p[0], z: p[1], nx: 1, nz: 0 };
    const a = seg[i - 1]!, b = seg[i]!, nx = a[0] + b[0], nz = a[1] + b[1], l = Math.hypot(nx, nz), k = (a[0] * nx + a[1] * nz) / l;
    return { side: false, b: p[0], z: p[1], nx: nx / l / k, nz: nz / l / k };
  });
})();
const sideStop = (x: number): Stop => ({ side: true, b: x, z: wallZ(x, 2.9), nx: 0, nz: 1 });

/** The stops from z0 on the face round to x1 on the side. */
function way(z0: number, x1: number): Stop[] {
  const out: Stop[] = [];
  for (let i = 0; i <= LAST; i++) {
    const s = STOPS[i]!;
    if (s.z < z0 - 1e-6) {
      const n = STOPS[i + 1]!;
      if (n.z > z0 + 1e-6) { const t = (z0 - s.z) / (n.z - s.z); out.push({ side: false, b: s.b + t * (n.b - s.b), z: z0, nx: s.nx + t * (n.nx - s.nx), nz: s.nz + t * (n.nz - s.nz) }); }
      continue;
    }
    out.push(s);
  }
  if (x1 < TAPER - 1e-6) out.push(sideStop(TAPER));
  out.push(sideStop(x1));
  return out;
}
/** The point d off the wall at a stop, height y, of end e and side sd. */
function at(s: Stop, e: number, sd: number, y: number, d: number): Vec3 {
  const k = hw(y) / W;
  if (s.side) return [e * s.b, y, sd * (wallZ(s.b, y) * k + d)];
  return [e * (tip(y) - s.b + s.nx * d), y, sd * (s.z * k + s.nz * d)];
}

/** NS's sans numerals the yellow engines carry, as mitred strokes [u, v], h high, centred on 0, its foot at v0. */
function numerals(text: string, h: number, v0: number): Pt[] {
  const arc = (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, n: number): Pt[] =>
    Array.from({ length: n + 1 }, (_, i): Pt => { const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
  const T = 0.155, W3 = 0.62, W1 = 0.5, GAP = 0.13;
  const two: Pt[][] = [[...arc(0.31, 0.7, 0.215, 0.222, 168, -22, 7), [0.12, 0.1]], [[0.02, 0.0775], [0.6, 0.0775]]];
  const three: Pt[][] = [[...arc(0.305, 0.728, 0.2, 0.194, 165, -75, 8), [0.23, 0.534]], [[0.23, 0.534], ...arc(0.305, 0.302, 0.225, 0.2245, 75, -165, 8)]];
  const one: Pt[][] = [[[0.34, 0], [0.34, 1]], [[0.1, 0.735], [0.34, 0.91]]];
  const glyph = (c: string): Pt[][] => (c === "1" ? one : c === "2" ? two : three);
  let total = -GAP;
  for (const c of text) total += (c === "1" ? W1 : W3) + GAP;
  const out: Pt[] = [];
  let u = -total / 2;
  for (const c of text) {
    for (const line of glyph(c)) for (const q of strokes(line, T, false)) out.push([(u + q[0]) * h, v0 + q[1] * h]);
    u += (c === "1" ? W1 : W3) + GAP;
  }
  return out;
}

const quad = (o: Vec3[], a: Vec3, b: Vec3, c: Vec3, d: Vec3): void => { o.push(a, b, c, a, c, d); };
const sorted = (a: number, b: number): [number, number] => (a < b ? [a, b] : [b, a]);
const along = (e: number, a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);

/** A stripe laid round the cab between two heights, its edges shared with no step at the bends. */
function stripe(m: MeshBuilder, mat: string, e: number, sd: number, w: readonly Stop[], y0: number, y1: number, d: number): void {
  const o: Vec3[] = [];
  for (let i = 1; i < w.length; i++) quad(o, at(w[i - 1]!, e, sd, y0, d), at(w[i]!, e, sd, y0, d), at(w[i]!, e, sd, y1, d), at(w[i - 1]!, e, sd, y1, d));
  m.facets(mat, o, [e, 0, sd]);
}
/** A rod along the way at height y, d off the wall. */
function wayRod(m: MeshBuilder, mat: string, e: number, sd: number, w: readonly Stop[], y: number, d: number, r: number, n: number): void {
  for (let i = 1; i < w.length; i++) m.rod(mat, at(w[i - 1]!, e, sd, y, d), at(w[i]!, e, sd, y, d), r, n, i === 1 || i === w.length - 1);
}
/** A bar standing off the wall along the way: top, lip, dark underside and its end. */
function shelf(m: MeshBuilder, mat: string, e: number, sd: number, w: readonly Stop[], y0: number, y1: number, d: number): void {
  const top: Vec3[] = [], lip: Vec3[] = [], low: Vec3[] = [], k = -0.008;
  for (let i = 1; i < w.length; i++) {
    const a = w[i - 1]!, b = w[i]!;
    quad(top, at(a, e, sd, y1, k), at(b, e, sd, y1, k), at(b, e, sd, y1, d), at(a, e, sd, y1, d));
    quad(lip, at(a, e, sd, y0, d), at(b, e, sd, y0, d), at(b, e, sd, y1, d), at(a, e, sd, y1, d));
    quad(low, at(a, e, sd, y0, k), at(b, e, sd, y0, k), at(b, e, sd, y0, d), at(a, e, sd, y0, d));
  }
  m.facets(mat, top, [0, 1, 0]);
  m.facets(mat, lip, [e, 0, sd]);
  m.facets("shade", low, [0, -1, 0]);
  const z = w[w.length - 1]!, cap: Vec3[] = [];
  quad(cap, at(z, e, sd, y0, k), at(z, e, sd, y0, d), at(z, e, sd, y1, d), at(z, e, sd, y1, k));
  m.facets(mat, cap, [-e, 0, 0]);
}

/** The side wall behind the cab's corner, x measured along the locomotive; the face, z across it. */
const onWall = (sd: number): Place => (x, y, d) => [x, y, sd * (wallZ(Math.abs(x), y) * (hw(y) / W) + d)];
const onFace = (e: number): Place => (z, y, d) => {
  const a = Math.abs(z);
  let i = 1;
  while (i < LAST && a > PLAN[i]![1]) i++;
  const p = PLAN[i - 1]!, q = PLAN[i]!;
  return [e * (tip(y) - p[0] - ((q[0] - p[0]) * (a - p[1])) / (q[1] - p[1]) + d), y, z];
};
const faceX = (y: number, z: number): number => Math.abs(onFace(1)(z, y, 0)[0]);

// --- the shell -------------------------------------------------------------------------------------------

/** What changes with the livery. */
export interface BodyStyle {
  yellow: boolean;
  number: string;
  /** The walls, the skirt below them, the cabs' domes. */
  wall: string;
  skirt: string;
  dome: string;
  /** The frames of the windscreens, of the cab's side windows, the brackets under the lid. */
  frame: string;
  sideFrame: string;
  bracket: string;
}

function shell(m: MeshBuilder, k: BodyStyle): void {
  const ys = TIP.map((q) => q[0]).filter((y) => y >= Y0 - 1e-6);
  const bandEnd = 7.13;
  for (let r = 1; r < ys.length; r++) {
    const y0 = ys[r - 1]!, y1 = ys[r]!, roof = y0 >= ROOF - 1e-6, band = k.yellow && y0 >= BAND[0] - 1e-6 && y1 <= BAND[1] + 1e-6;
    const cab = roof ? k.dome : y1 <= SKIRT + 1e-6 ? k.skirt : band ? "grey" : k.wall;
    const wall = roof ? k.dome : y1 <= SKIRT + 1e-6 ? k.skirt : k.wall;
    for (const sd of [-1, 1]) {
      const mid: Vec3[] = [], s = sideStop(TAPER);
      quad(mid, at(s, -1, sd, y0, 0), at(s, 1, sd, y0, 0), at(s, 1, sd, y1, 0), at(s, -1, sd, y1, 0));
      // above the walls the dome between the cabs is the dark inside of the slot under the lid
      m.facets(y0 >= 3.46 ? "louvre" : wall, mid, [0, roof ? 1 : 0, sd]);
      for (const e of [-1, 1]) {
        const w = way(0, bandEnd), o: Vec3[] = [], rear: Vec3[] = [], t = sideStop(bandEnd);
        for (let i = 1; i < w.length; i++) quad(o, at(w[i - 1]!, e, sd, y0, 0), at(w[i]!, e, sd, y0, 0), at(w[i]!, e, sd, y1, 0), at(w[i - 1]!, e, sd, y1, 0));
        m.facets(cab, o, [e, roof ? 1.5 : 0, sd]);
        quad(rear, at(t, e, sd, y0, 0), at(s, e, sd, y0, 0), at(s, e, sd, y1, 0), at(t, e, sd, y1, 0));
        m.facets(wall, rear, [0, roof ? 1 : 0, sd]);
      }
    }
  }
  const crown: Vec3[] = [], w = way(0, TAPER);
  for (const e of [-1, 1]) for (let i = 1; i < w.length; i++) quad(crown, at(w[i - 1]!, e, 1, CROWN, 0), at(w[i]!, e, 1, CROWN, 0), at(w[i]!, e, -1, CROWN, 0), at(w[i - 1]!, e, -1, CROWN, 0));
  const o: Vec3[] = [];
  for (let i = 0; i < crown.length; i += 3) {
    const a = crown[i]!, b = crown[i + 1]!, c = crown[i + 2]!;
    if (Math.abs((b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0])) > 1e-7) o.push(a, b, c);
  }
  m.facets(k.dome, o, [0, 1, 0]);
}

/** The side's lower edge ahead of the sole bar [|x|, y], and the skirt's turn under [y, how far in]. */
const ARCH: ReadonlyArray<Pt> = [[6.95, 1.0], [7.2, 0.985], [7.36, 0.935], [7.48, 0.85], [7.59, 0.74], [7.69, 0.66], [7.8, 0.61]];
const TURN: ReadonlyArray<Pt> = [[Y0, 0], [0.8, 0], [0.7, 0.03], [0.61, 0.17]];

function skirt(m: MeshBuilder, e: number, sd: number, mat: string): void {
  const face: Vec3[] = [], back: Vec3[] = [], low: Vec3[] = [], B = -0.17;
  const P = (q: Pt, d: number): Vec3 => [e * q[0], q[1], sd * (wallZ(q[0], q[1]) + d)];
  const up = (q: Pt): Pt => [q[0], Y0];
  for (let i = 1; i < ARCH.length; i++) {
    const a = ARCH[i - 1]!, b = ARCH[i]!;
    quad(face, P(a, 0), P(b, 0), P(up(b), 0), P(up(a), 0));
    quad(back, P(a, B), P(b, B), P(up(b), B), P(up(a), B));
    quad(low, P(a, 0), P(b, 0), P(b, B), P(a, B));
  }
  m.facets(mat, face, [0, 0, sd]);
  m.facets("underframe", back, [0, 0, -sd]);
  m.facets("shade", low, [-e, -1, 0]);
  // from there round the corner to the gap for the coupling; the face steps back under the beam
  const w = [...way(0.17, 8.0), sideStop(7.8)].reverse(), d = (s: Stop, i: number, q: number): number => (i === 0 ? 0 : -q) - (s.side ? 0 : 0.05 * Math.max(0, Math.min(1, (1.345 - s.z) / 0.25)));
  const skin: Vec3[] = [], inner: Vec3[] = [], foot: Vec3[] = [];
  for (let i = 1; i < w.length; i++) {
    const a = w[i - 1]!, b = w[i]!;
    for (let r = 1; r < TURN.length; r++) {
      const p = TURN[r - 1]!, q = TURN[r]!;
      quad(skin, at(a, e, sd, p[0], d(a, i - 1, p[1])), at(b, e, sd, p[0], d(b, i, p[1])), at(b, e, sd, q[0], d(b, i, q[1])), at(a, e, sd, q[0], d(a, i - 1, q[1])));
    }
    quad(inner, at(a, e, sd, 0.61, d(a, 1, 0.175)), at(b, e, sd, 0.61, d(b, 1, 0.175)), at(b, e, sd, Y0, d(b, 1, 0.175)), at(a, e, sd, Y0, d(a, 1, 0.175)));
    quad(foot, at(a, e, sd, 0.61, d(a, i - 1, 0.17)), at(b, e, sd, 0.61, d(b, i, 0.17)), at(b, e, sd, 0.61, d(b, 1, 0.175)), at(a, e, sd, 0.61, d(a, 1, 0.175)));
  }
  m.facets(mat, skin, [e, -0.5, sd]);
  m.facets("underframe", inner, [-e, 0, -sd]);
  m.facets("shade", foot, [0, -1, 0]);
  // the closed end at the gap
  const z = w[w.length - 1]!, end: Vec3[] = [], n = w.length - 1;
  for (let r = 1; r < TURN.length; r++) {
    const p = TURN[r - 1]!, q = TURN[r]!;
    quad(end, at(z, e, sd, p[0], d(z, n, p[1])), at(z, e, sd, q[0], d(z, n, q[1])), at(z, e, sd, q[0], d(z, n, 0.175)), at(z, e, sd, p[0], d(z, n, 0.175)));
  }
  m.facets(mat, end, [0, 0, -sd]);
}

// --- the face ------------------------------------------------------------------------------------------------

const halves = (q: Ring): Ring[] => [q, q.map(([z, y]): [number, number] => [-z, y]).reverse()];

function screens(m: MeshBuilder, e: number, k: BodyStyle): void {
  const f = onFace(e), n: Vec3 = [e, 0, 0], s = SCREEN;
  /** A pane's outline: square at the pillar, rounded at the cab's corner. */
  const pane = (z0: number, z1: number, y0: number, y1: number, r: number): Ring => {
    const q: Ring = [[z0, y0]];
    for (const [cy, a0] of [[y0 + r, -90], [y1 - r, 0]] as const) for (let i = 0; i <= 3; i++) { const t = ((a0 + i * 30) * Math.PI) / 180; q.push([z1 - r + r * Math.cos(t), cy + r * Math.sin(t)]); }
    q.push([z0, y1]);
    return q;
  };
  m.scope("frame", () => { for (const q of halves(pane(0.03, 1.035, 2.645, 3.25, 0.14))) surfacePanel(m, k.frame, f, n, q, -0.01, 0.014, [-1, 1]); });
  m.scope("pillar", () => {
    // thin, folded over the face's crease
    const o: Vec3[] = [];
    for (const sd of [-1, 1]) quad(o, f(0, 2.64, 0.024), f(sd * 0.03, 2.64, 0.022), f(sd * 0.03, 3.255, 0.022), f(0, 3.255, 0.024));
    m.facets(k.frame, o, n);
    for (const y of [2.64, 3.255]) for (const sd of [-1, 1]) m.facets(k.frame, [f(0, y, 0), f(0, y, 0.024), f(sd * 0.03, y, 0.022), f(0, y, 0), f(sd * 0.03, y, 0.022), f(sd * 0.03, y, 0)], [0, y > 3 ? 1 : -1, 0]);
    for (const sd of [-1, 1]) m.facets(k.frame, [f(sd * 0.03, 2.64, -0.01), f(sd * 0.03, 2.64, 0.022), f(sd * 0.03, 3.255, 0.022), f(sd * 0.03, 2.64, -0.01), f(sd * 0.03, 3.255, 0.022), f(sd * 0.03, 3.255, -0.01)], [0, 0, sd]);
  });
  m.scope("panes", () => {
    surfaceDecal(m, "rubber", f, n, halves(pane(s.z0 - 0.012, s.z1 + 0.012, s.y0 - 0.012, s.y1 + 0.012, 0.112)), 0.017);
    surfaceDecal(m, "glass", f, n, halves(pane(s.z0, s.z1, s.y0, s.y1, 0.1)), 0.02);
  });
  for (const sd of [-1, 1]) {
    m.scope("gutter", () => {
      const q: Pt[] = [[0.9, 3.285], [1.01, 3.272], [1.075, 3.215], [1.1, 3.1]];
      for (let i = 1; i < q.length; i++) m.rod(k.yellow ? "grey" : k.wall, f(sd * q[i - 1]![0], q[i - 1]![1], 0.01), f(sd * q[i]![0], q[i]![1], 0.01), 0.014, 3, i === q.length - 1);
    });
    m.scope("wiper", () => {
      // hung from the head of the pane, parked outward
      const p = f(sd * 0.545, 3.315, 0), a = f(sd * 0.545, 3.3, 0.055), b = f(sd * 0.66, 2.95, 0.04);
      boss(m, k.yellow ? "yellow" : "blade", "x", ngon(6, 0.026, 0, sd * 0.545, 3.315), p[0] - e * 0.02, p[0] + e * 0.065);
      m.rod("wiper", a, b, 0.012, 3);
      m.rod("blade", f(sd * 0.615, 3.09, 0.032), f(sd * 0.72, 2.77, 0.032), 0.011, 3);
      m.rod("wiper", f(sd * 0.6, 3.3, 0.05), b, 0.006, 3, false);
    });
  }
  m.scope("washer", () => {
    m.rod("blade", f(e * 0.53, 2.6, 0.005), f(e * 0.53, 2.625, 0.035), 0.02, 5);
    if (k.yellow) m.rod("blade", f(e * 0.53, 2.6, 0.014), f(e * 0.49, 2.5, 0.014), 0.007, 3, false);
  });
}

/** The round white lamps at the dome's corners, each in a bolted drum. */
function markers(m: MeshBuilder, e: number, k: BodyStyle): void {
  const z = 0.888, y = 3.387, x1 = 8.655, K = 10;
  m.scope("marker lamps", () => {
    for (const s of [-1, 1]) m.scope(s > 0 ? "right" : "left", () => {
      const g = (r: number): Ring => ngon(K, r, 0, s * z, y);
      m.sweep(k.wall, "x", g(0.112), e * 8.4, g(0.108), e * (x1 - 0.045), false);
      cone(m, k.wall, e, s * z, y, 0.108, x1 - 0.045, 0.082, x1 - 0.03, K);
      cone(m, k.yellow ? k.wall : "chrome", e, s * z, y, 0.082, x1 - 0.03, 0.078, x1, K);
      cone(m, k.yellow ? k.wall : "chrome", e, s * z, y, 0.078, x1, 0.056, x1 + 0.004, K);
      disc(m, k.yellow ? "lampMarker" : "lampTail", e, s * z, y, 0.056, x1 + 0.004, K);
    });
  });
}

/** A lamp of the life extension: the clipped chrome ring, its reflector's slope and the lens. */
function ringLamp(m: MeshBuilder, mat: string, e: number, z: number, y: number, x: number, r: number): void {
  const K = 12;
  cone(m, "ringDark", e, z, y, r * 1.28, x - 0.02, r * 1.26, x + 0.016, K);
  cone(m, "lampRing", e, z, y, r * 1.26, x + 0.016, r * 1.0, x + 0.034, K);
  cone(m, "ringDark", e, z, y, r, x + 0.034, r * 0.9, x + 0.03, K);
  cone(m, mat, e, z, y, r * 0.9, x + 0.03, r * 0.5, x + 0.048, K);
  disc(m, mat, e, z, y, r * 0.5, x + 0.048, K);
  for (const t of [-1, 1]) block(m, "lampRing", ...along(e, x - 0.01, x + 0.03), ...sorted(y + t * r * 1.2, y + t * r * 1.48), z - r * 0.26, z + r * 0.26);
}

function yellowFace(m: MeshBuilder, e: number, k: BodyStyle): void {
  const f = onFace(e), n: Vec3 = [e, 0, 0];
  m.scope("lamp bar", () => {
    // the yellow housing standing out of the face, its dark front, a lamp pair at each end and the grille between
    const q = (d: number): Ring => roundRect(-1.0, 1.0, 1.555 + d, 1.868 - d, 0.156 - d, 5).map(([z, y]): [number, number] => [z > 0 ? z - d : z + d, y]);
    surfacePanel(m, "yellow", f, n, q(0), -0.03, 0.055, [0]);
    const half = q(0.006).filter((p) => p[0] >= 0);
    const r: Ring = [[0, 1.561], ...half, [0, 1.862]];
    surfaceDecal(m, "lampBar", f, n, halves(r), 0.059);
    for (const s of [-1, 1]) {
      ringLamp(m, "lampHead", e, s * 0.605, 1.712, faceX(1.712, 0.605) + 0.06, 0.095);
      ringLamp(m, "lampTail", e, s * 0.862, 1.712, faceX(1.712, 0.862) + 0.06, 0.095);
    }
    m.scope("grille", () => {
      for (const s of [-1, 1]) surfacePanel(m, "grey", f, n, s > 0 ? roundRect(0.0005, 0.325, 1.58, 1.848, 0.02, 1) : roundRect(-0.325, -0.0005, 1.58, 1.848, 0.02, 1), 0.05, 0.068);
      for (let i = 0; i < 6; i++) {
        const y = 1.615 + i * 0.04;
        for (const s of [-1, 1]) {
          // a slat: its sloping face, dark underneath, its end
          const P = (z: number, u: number, d: number): Vec3 => f(s * z, y + u, d), o: Vec3[] = [], t: Vec3[] = [];
          quad(o, P(0, 0, 0.09), P(0.28, 0, 0.09), P(0.28, 0.028, 0.067), P(0, 0.028, 0.067));
          quad(t, P(0, 0, 0.067), P(0.28, 0, 0.067), P(0.28, 0, 0.09), P(0, 0, 0.09));
          m.facets("slat", o, [e, 0.8, 0]);
          m.facets("ringDark", t, [0, -1, 0]);
          m.facets("slat", [P(0.28, 0, 0.09), P(0.28, 0.028, 0.067), P(0.28, 0, 0.067)], [0, 0, s]);
        }
      }
    });
  });
  m.scope("top headlight", () => {
    const y = 2.387, x = tip(y), g = (r: number): Ring => ngon(14, r, 0, 0, y);
    m.sweep("yellow", "x", g(0.14), e * (x - 0.06), g(0.132), e * (x + 0.07), false);
    ringLamp(m, "lampHead", e, 0, y, x + 0.075, 0.108);
  });
  m.scope("number", () => {
    m.facets("numeral", numerals(k.number, 0.182, 1.956).map(([u, v]) => f(-e * u, v, 0.006)), n);
  });
  for (const s of [-1, 1]) {
    m.scope("handrails", () => {
      const w = way(0.31, 7.13);
      wayRod(m, "yellow", e, s, w, 2.49, 0.052, 0.015, 4);
      for (const q of [w[0]!, way(0.85, 7.5)[0]!, sideStop(8.3), sideStop(7.8), sideStop(7.2)]) m.rod("yellow", at(q, e, s, 2.455, -0.01), at(q, e, s, 2.485, 0.052), 0.013, 3, false);
    });
    m.scope("rubbing strip", () => shelf(m, "strip", e, s, way(0, 7.3), 1.388, 1.424, 0.056));
    m.scope("lamp irons", () => { const z = s * 0.975, x = faceX(1.41, 0.975); block(m, "yellow", ...along(e, x + 0.02, x + 0.085), 1.38, 1.437, z - 0.045, z + 0.045); });
  }
}

const LAMP = { z: 0.775, y: 1.838 } as const;
/** The lining: the lower strip, the dark band, the upper strip. */
export const LINING = [1.915, 1.97, 2.085, 2.15] as const;

function blueFace(m: MeshBuilder, e: number, k: BodyStyle): void {
  const f = onFace(e), n: Vec3 = [e, 0, 0];
  for (const s of [-1, 1]) m.scope(s > 0 ? "right headlamp" : "left headlamp", () => {
    // the bright bell the strips run into, the black clipped ring, the lens
    const z = s * LAMP.z, y = LAMP.y, x = faceX(y, LAMP.z), K = 16;
    const q: Ring = [[0.775, 1.84], [0.93, 1.69], [0.965, 1.8], [1.0, 1.9], [1.0, 2.15], [0.94, 2.14], [0.86, 2.11], [0.775, 2.05]];
    surfaceDecal(m, "lining", f, n, [s > 0 ? q : halves(q)[1]!], 0.006);
    stripe(m, "lining", e, s, way(0.985, 8.4).slice(0, 3), LINING[0], LINING[3], 0.0068);
    cone(m, "lining", e, z, y, 0.222, x - 0.03, 0.216, x + 0.014, K);
    cone(m, "lining", e, z, y, 0.216, x + 0.014, 0.16, x + 0.042, K);
    cone(m, "ringDark", e, z, y, 0.16, x + 0.042, 0.158, x + 0.11, K);
    cone(m, "ringDark", e, z, y, 0.158, x + 0.11, 0.128, x + 0.118, K);
    cone(m, "chrome", e, z, y, 0.128, x + 0.118, 0.114, x + 0.108, K);
    cone(m, "lampHead", e, z, y, 0.114, x + 0.108, 0.06, x + 0.128, K);
    disc(m, "lampHead", e, z, y, 0.06, x + 0.128, K);
    for (const a of [0.8, 2.35, 3.95, 5.5]) { const c = Math.cos(a) * 0.168, u = Math.sin(a) * 0.168; block(m, "ringDark", ...along(e, x + 0.085, x + 0.125), y + u - 0.014, y + u + 0.014, z + c - 0.014, z + c + 0.014); }
  });
  for (const s of [-1, 1]) m.scope("lining", () => {
    const w = way(1.09, 0);
    stripe(m, "lining", e, s, w, LINING[0], LINING[1], 0.006);
    stripe(m, "liningBand", e, s, w, LINING[1], LINING[2], 0.005);
    stripe(m, "lining", e, s, w, LINING[2], LINING[3], 0.006);
  });
  m.scope("emblem", () => emblem(m, e, k.number));
  for (const s of [-1, 1]) {
    m.scope("handrail", () => {
      const w = way(0, 7.1);
      wayRod(m, k.wall, e, s, w, 2.48, 0.05, 0.015, 4);
      for (const q of [way(0.3, 7.5)[0]!, way(0.88, 7.5)[0]!, sideStop(8.3), sideStop(7.75), sideStop(7.15)]) m.rod(k.wall, at(q, e, s, 2.445, -0.01), at(q, e, s, 2.475, 0.05), 0.013, 3, false);
    });
    m.scope("ledge", () => shelf(m, k.wall, e, s, way(0, 7.1), 1.468, 1.5, 0.056));
    m.scope("lamp iron", () => {
      const z = s * 1.02, x = faceX(1.5, 1.02);
      block(m, k.wall, ...along(e, x - 0.01, x + 0.15), 1.5, 1.525, z - 0.025, z + 0.025);
      block(m, k.wall, ...along(e, x + 0.11, x + 0.15), 1.525, 1.6, z - 0.03, z + 0.03);
      block(m, k.wall, ...along(e, x - 0.02, x + 0.03), 1.525, 1.61, z - 0.055, z + 0.055);
    });
    m.scope("corner iron", () => { const q = STOPS[LAST]!; m.rod(k.wall, at(q, e, s, 2.67, 0.018), at(q, e, s, 2.9, 0.018), 0.019, 4); });
  }
  m.scope("control cable", () => {
    // the jumper hung from its plug under the emblem to the socket over the beam
    const q: Vec3[] = [f(0.02 * e, 1.67, 0.09), f(0.07 * e, 1.63, 0.15), f(0.17 * e, 1.5, 0.17), f(0.26 * e, 1.36, 0.15), f(0.31 * e, 1.27, 0.09)];
    boss(m, "ringDark", "x", ngon(7, 0.045, 0, 0.02 * e, 1.68), e * (tip(1.68) - 0.03), e * (tip(1.68) + 0.1));
    for (let i = 1; i < q.length; i++) m.rod("rubber", q[i - 1]!, q[i]!, 0.03, 5, i === q.length - 1);
    block(m, k.wall, ...along(e, tip(1.25) - 0.02, tip(1.25) + 0.1), 1.21, 1.3, ...sorted(e * 0.24, e * 0.4));
  });
}

/** The winged NS roundel over the number plate. */
function emblem(m: MeshBuilder, e: number, number: string): void {
  // flat castings on one plane standing off the face's crease: every layer is offset from the middle line
  const n: Vec3 = [e, 0, 0], Y = 2.15, e0 = 0.02, at2: Place = (z, y, d) => [e * (tip(y) + d), y, z];
  m.scope("casting", () => {
    surfacePanel(m, "emblem", at2, n, [[-0.2, 1.83], [0.2, 1.83], [0.2, 2.0], [-0.2, 2.0]], -0.03, e0);
    for (const s of [-1, 1]) {
      const q: Ring = [[0.02, 2.0], [0.2, 2.0], [0.235, 2.12], [0.295, 2.2], [0.25, 2.262], [0.1, 2.262], [0.02, 2.2]];
      surfacePanel(m, "emblem", at2, n, s > 0 ? q : halves(q)[1]!, -0.03, e0 - 0.004);
    }
    surfacePanel(m, "lining", at2, n, ngon(18, 0.15, 0, 0, Y), -0.03, e0 + 0.006);
    surfaceDecal(m, "emblem", at2, n, [ngon(18, 0.122, 0, 0, Y)], e0 + 0.01);
    surfaceDecal(m, "emblem", at2, n, [[[-0.1, 1.83], [-0.06, 1.77], [0.06, 1.77], [0.1, 1.83]]], 0.012);
    for (const s of [-1, 1]) for (const [y, z0, z1] of [[2.03, 0.1, 0.205], [2.09, 0.145, 0.222], [2.15, 0.155, 0.255], [2.21, 0.145, 0.285]] as const) {
      const q: Ring = [[z0, y], [z1 - 0.015, y], [z1, y + 0.02], [z0, y + 0.02]];
      surfaceDecal(m, "lining", at2, n, [s > 0 ? q : halves(q)[1]!], e0);
    }
    // the plate's bright edge and its dark field
    surfaceDecal(m, "lining", at2, n, [roundRect(-0.19, 0.19, 1.84, 1.99, 0.012, 1)], e0 + 0.004);
    surfaceDecal(m, "emblem", at2, n, [roundRect(-0.172, 0.172, 1.856, 1.974, 0.008, 1)], e0 + 0.008);
    for (const t of [["NS", 0.15, 2.075, { weight: 0.17, width: 0.62, gap: 0.1 }], [number, 0.088, 1.871, { weight: 0.17, width: 0.66, gap: 0.24 }]] as ReadonlyArray<readonly [string, number, number, LetterStyle]>) {
      const w = wordWidth(t[0], t[1], t[3]);
      m.facets("lining", letters(t[0], e > 0 ? w / 2 : -w / 2, t[2], t[1], e > 0, t[3]).map(([u, v]) => at2(u, v, e0 + 0.014)), n);
    }
  });
}

// --- the sides -----------------------------------------------------------------------------------------------

/** The NS logo's strokes about its centre, w wide and h tall, as polylines (point symmetric). */
function logoLines(w: number, h: number): ReadonlyArray<ReadonlyArray<Pt>> {
  const A = w / 2, B = h / 2, C = A - B * 0.89, m1 = -0.06 * A, m2 = m1 + B * 0.97;
  const p: Pt[] = [[-C, -B], [-A, 0], [-C, B], [m1, B], [m2, 0], [A, 0]];
  return [p, p.map(([u, v]): Pt => [-u, -v])];
}
/** A thick polyline as triangles, mitred at its bends, its free ends cut level. */
function strokes(pts: readonly Pt[], t: number, level = true): Pt[] {
  const side2: Pt[][] = [[], []];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)]!, b = pts[i]!, c = pts[Math.min(pts.length - 1, i + 1)]!;
    const n = (p: Pt, q: Pt): Pt => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l]; };
    const n0 = i === 0 ? n(b, c) : n(a, b), n1 = i === pts.length - 1 ? n(a, b) : n(b, c);
    const mx = n0[0] + n1[0], my = n0[1] + n1[1], k = (t / 2) / ((mx * n0[0] + my * n0[1]) || 1);
    let ox = mx * k, oy = my * k;
    // a free end of a slanting stroke is cut level
    if (level && (i === 0 || i === pts.length - 1) && Math.abs(n0[1]) < 0.95) { ox = (t / 2) / n0[0]; oy = 0; }
    side2[0]!.push([b[0] + ox, b[1] + oy]);
    side2[1]!.push([b[0] - ox, b[1] - oy]);
  }
  const out: Pt[] = [], p = side2[0]!, q = side2[1]!;
  for (let i = 1; i < pts.length; i++) out.push(p[i - 1]!, p[i]!, q[i]!, p[i - 1]!, q[i]!, q[i - 1]!);
  return out;
}

function sideOf(m: MeshBuilder, sd: number, k: BodyStyle): void {
  const wall = onWall(sd), n: Vec3 = [0, 0, sd], trim = k.yellow ? "yellow" : k.wall;
  const thin = (mat: string, q: readonly Ring[], d: number): void => surfaceDecal(m, mat, wall, n, q, d);
  m.scope("portholes", () => {
    for (const x of PORTS) {
      // on the yellow side the ring takes the paint under it, the logo's where that runs over it
      const mat = k.yellow ? (x * sd < -3 ? "numeral" : "yellow") : "chrome";
      surfacePanel(m, mat, wall, n, ngon(16, 0.226, 0, x, PORT_Y), -0.005, 0.02);
      thin("glass", [ngon(16, 0.184, 0, x, PORT_Y)], 0.024);
    }
  });
  m.scope("seams", () => {
    thin("seam", [rect(-5.72, 1.575, 5.72, 1.585), rect(-5.72, 3.165, 5.72, 3.174)], 0.004);
    thin("louvre", [rect(-5.98, Y0 - 0.002, 5.98, Y0 + 0.014)], 0.005);
  });
  if (k.yellow) m.scope("band", () => {
    // the grey band's rear corners rounded: the yellow carried round them
    for (const e of [-1, 1]) for (const t of [0, 1]) {
      const cx = 7.13, cy = BAND[t]!, r = 0.06, u = t ? -1 : 1, q: Ring = [[e * cx, cy]];
      for (let i = 0; i <= 3; i++) { const a = (i * Math.PI) / 6; q.push([e * (cx + r - r * Math.sin(a)), cy + u * (r - r * Math.cos(a))]); }
      thin("yellow", [e * u > 0 ? [...q].reverse() : q], 0.004);
    }
  });
  for (const e of [-1, 1]) m.scope(e > 0 ? "front cab" : "rear cab", () => {
    const X = (q: Ring): Ring => (e > 0 ? q : q.map(([x, y]): [number, number] => [-x, y]).reverse());
    m.scope("cab pane", () => {
      const [a, b, c, d] = WINDOW;
      surfacePanel(m, k.sideFrame, wall, n, X(roundRect(a, b, c, d, 0.14, 2)), -0.005, 0.02);
      thin("rubber", [X(roundRect(a + 0.032, b - 0.032, c + 0.032, d - 0.032, 0.11, 2))], 0.0235);
      thin("glass", [X(roundRect(a + 0.046, b - 0.046, c + 0.046, d - 0.046, 0.1, 2))], 0.027);
      thin("ringDark", [X(rect(7.622, c + 0.05, 7.634, d - 0.05))], 0.03);
      // the gutter over its head and down its edges
      const g: Pt[] = [[7.2, 2.78], [7.2, 3.16], [7.3, 3.275], [7.95, 3.275], [8.05, 3.16], [8.05, 2.86]];
      for (let i = 1; i < g.length; i++) m.rod(k.sideFrame, wall(e * g[i - 1]![0], g[i - 1]![1], 0.012), wall(e * g[i]![0], g[i]![1], 0.012), 0.015, 3, i === 1 || i === g.length - 1);
    });
    m.scope("door", () => {
      const [a, b] = DOOR, w = 0.012, foot = k.yellow ? SKIRT + 0.1 : Y0 + 0.03;
      thin("seam", [X(rect(a, foot, a + w, 3.24)), X(rect(b - w, foot, b, 3.24)), X(rect(a + w, 3.228, b - w, 3.24))], 0.005);
      // the hooked gutter over it
      const g: Pt[] = [[a - 0.05, 3.2], [a - 0.02, 3.262], [b + 0.0, 3.27], [b + 0.05, 3.2]];
      for (let i = 1; i < g.length; i++) m.rod(trim, wall(e * g[i - 1]![0], g[i - 1]![1], 0.014), wall(e * g[i]![0], g[i]![1], 0.014), 0.017, 4);
      block(m, "chrome", ...along(e, b - 0.13, b - 0.03), 1.94, 1.958, ...side(sd, W, W + 0.04));
      if (!k.yellow) block(m, k.wall, ...along(e, a + 0.02, b - 0.02), 1.6, 1.64, ...side(sd, W - 0.005, W + 0.035));
    });
    m.scope("door rails", () => {
      const z = sd * (W + 0.045), y0 = k.yellow ? 1.6 : 1.27, y1 = 2.7;
      for (const x of [DOOR[0] - 0.04, DOOR[1] + 0.045]) {
        m.rod(trim, [e * x, y0, z], [e * x, y1, z], 0.018, 4, false);
        for (const y of [y0, y1]) {
          const t = y > 2 ? 1 : -1;
          m.rod(trim, [e * x, y, z], [e * x, y + t * 0.04, sd * (W - 0.01)], 0.016, 3, false);
          nub(m, trim, ...along(e, x - 0.025, x + 0.025), ...sorted(y, y + t * 0.08), sd, W - 0.01, W + 0.02);
        }
      }
    });
    if (k.yellow) m.scope("kick plate", () => surfacePanel(m, "plate", wall, n, X(rect(6.06, 1.215, 6.69, 1.56)), -0.005, 0.016));
  });
  // the class at the door and the small lettering
  m.scope("lettering", () => {
    const text = (mat: string, t: string, cx: number, y: number, h: number, st: LetterStyle): void => {
      const w = wordWidth(t, h, st);
      m.facets(mat, letters(t, sd > 0 ? cx - w / 2 : cx + w / 2, y, h, sd < 0, st).map(([u, v]) => wall(u, v, 0.0045)), n);
    };
    if (k.yellow) {
      for (const e of [-1, 1]) text("numeral", "2", e * 6.53, 1.76, 0.1, { weight: 0.16 });
      // toward the right end as seen: the data box and its lines; the white spots on the skirt
      const box = sorted(sd * 5.24, sd * 5.34);
      thin("louvre", [rect(box[0], 1.31, box[1], 1.44)], 0.004);
      for (let i = 0; i < 4; i++) { const [a, b] = sorted(sd * (5.56 + (i % 2) * 0.05), sd * 5.82); thin("white", [rect(a, 1.42 - i * 0.035, b, 1.434 - i * 0.035)], 0.004); }
      for (const x of [4.9, 1.9, -5.2]) { const [a, b] = sorted(sd * x, sd * (x + 0.05)); thin("white", [rect(a, 1.25, b, 1.275)], 0.004); }
    } else {
      // the oval number plate across the lining, the builder's plate under it
      const oval = (r: number): Ring => ngon(18, 1, 0, 0, 0).map(([u, v]): [number, number] => [u * (0.29 - r), 2.032 + v * (0.145 - r)]);
      surfacePanel(m, "lining", wall, n, oval(0), -0.005, 0.016);
      thin("emblem", [oval(0.018)], 0.02);
      const h = 0.13, st: LetterStyle = { weight: 0.17, width: 0.66, gap: 0.2 }, w = wordWidth(k.number, h, st);
      m.facets("lining", letters(k.number, sd > 0 ? -w / 2 : w / 2, 2.032 - h / 2, h, sd < 0, st).map(([u, v]) => wall(u, v, 0.024)), n);
      thin("lining", [rect(-0.07, 1.64, 0.07, 1.675)], 0.005);
    }
  });
  if (k.yellow) {
    m.scope("logo", () => {
      const tris = logoLines(3.13, 1.14).flatMap((p) => strokes(p, 0.215));
      // the viewer's right is +x on the right side, -x on the left
      m.facets("numeral", tris.map(([u, v]) => wall(sd * (u - 3.81), 2.43 + v, 0.004)), n);
    });
    m.scope("number", () => {
      m.facets("numeral", numerals(k.number, 0.455, 1.735).map(([u, v]) => wall(sd * (4.72 + u), v, 0.004)), n);
    });
  }
  m.scope("sole bar", () => {
    block(m, k.skirt, -6.95, 6.95, 1.0, 1.203, ...side(sd, 1.32, W + 0.006));
    for (const e of [-1, 1]) {
      // the recess under the door with its foothold, the slots for the lifting pins
      const [a, b] = along(e, 6.1, 6.52), d = (q: Ring): Vec3[] => { const p = q.map((u): Vec3 => [u[0], u[1], sd * (W + 0.01)]); return [p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!]; };
      m.facets("louvre", d(rect(a, 1.055, b, 1.187)), n);
      block(m, k.skirt, ...along(e, 6.2, 6.38), 1.06, 1.15, ...side(sd, W, W + 0.014));
      for (const x of [5.72, 3.55]) { const [u, v] = along(e, x, x + 0.14); m.facets("louvre", d(rect(u, 1.15, v, 1.186)), n); }
    }
  });
  for (const e of [-1, 1]) m.scope(e > 0 ? "front skirt" : "rear skirt", () => {
    skirt(m, e, sd, k.skirt);
    // the hatch to the sand box, its catch and hinges
    const X = (q: Ring): Ring => (e > 0 ? q : q.map(([x, y]): [number, number] => [-x, y]).reverse());
    const s0 = (q: Ring[], mat: string): void => surfaceDecal(m, mat, wall, n, q.map(X), 0.004);
    s0([rect(7.84, 0.81, 7.85, 1.055), rect(8.32, 0.81, 8.33, 1.055), rect(7.85, 1.045, 8.32, 1.055)], "shade");
    for (const x of [7.93, 8.18]) block(m, k.skirt, ...along(e, x, x + 0.09), 0.79, 0.806, ...side(sd, wallZ(x, 0.8) - 0.02, wallZ(x, 0.8) + 0.012));
    block(m, k.skirt, ...along(e, 8.07, 8.095), 0.92, 0.99, ...side(sd, wallZ(8.08, 0.95) - 0.01, wallZ(8.08, 0.95) + 0.016));
    s0([rect(6.96, 1.19, 7.3, 1.2)], "shade");
  });
}

// --- the roof ------------------------------------------------------------------------------------------------

/** The lid [z, y] on the right, from its edge over the slot to the middle. */
const LID_EDGE: ReadonlyArray<Pt> = [[1.375, 3.585], [1.375, 3.695], [1.28, 3.755], [0.9, 3.785]];

function roof(m: MeshBuilder, k: BodyStyle): void {
  const ring = (t: (z: number, y: number) => [number, number]): Ring => [...LID_EDGE.map((q) => t(-q[0], q[1])), t(0, LID), ...[...LID_EDGE].reverse().map((q) => t(q[0], q[1]))].reverse();
  const L = 7.3;
  m.scope("lid", () => {
    const r = ring((z, y) => [z, y]);
    m.sweep("lid", "x", r, -L, r, L, false);
    // its ends slope down onto the cabs' domes
    for (const e of [-1, 1]) {
      const end = ring((z, y) => [z * 0.9, 3.39 + (y - 3.585)]);
      m.sweep("lid", "x", r, e * L, end, e * 7.76, false);
    }
  });
  m.scope("slots", () => {
    for (const s of [-1, 1]) {
      for (const x of [0, 0.82, 1.98, 3.16, 4.34, 5.22, 6.12, 7.0]) for (const t of x ? [-1, 1] : [1]) {
        // a bracket: two cheeks and the edge between them
        const x0 = t * x - 0.014, x1 = t * x + 0.014, P = (u: number, y: number, z: number): Vec3 => [u, y, s * z];
        for (const u of [x0, x1]) m.facets(k.bracket, [P(u, 3.44, 1.41), P(u, 3.49, 1.425), P(u, 3.588, 1.374), P(u, 3.44, 1.41), P(u, 3.588, 1.374), P(u, 3.588, 1.25)], [u === x0 ? -1 : 1, 0, 0]);
        m.facets(k.bracket, [P(x0, 3.44, 1.41), P(x1, 3.44, 1.41), P(x1, 3.49, 1.425), P(x0, 3.44, 1.41), P(x1, 3.49, 1.425), P(x0, 3.49, 1.425)], [0, 0, s]);
        m.facets(k.bracket, [P(x0, 3.49, 1.425), P(x1, 3.49, 1.425), P(x1, 3.588, 1.374), P(x0, 3.49, 1.425), P(x1, 3.588, 1.374), P(x0, 3.588, 1.374)], [0, 0, s]);
      }
      // the bar along the slot
      m.rod(k.bracket, [-6.1, 3.515, s * 1.4], [6.1, 3.515, s * 1.4], 0.01, 4);
      // the grip over the door
      for (const e of [-1, 1]) {
        m.rod(k.wall, [e * 6.5, 3.49, s * 1.43], [e * 6.9, 3.49, s * 1.43], 0.014, 4);
        for (const x of [6.5, 6.9]) m.rod(k.wall, [e * x, 3.49, s * 1.43], [e * x, 3.43, s * 1.4], 0.011, 4, false);
      }
    }
  });
  m.scope("cab roof", () => {
    for (const e of [-1, 1]) {
      // the bent pipe of the later engines, the lifting eye
      if (k.yellow) {
        m.rod("chrome", [e * 8.0, 3.6, e * 0.56], [e * 8.0, 3.8, e * 0.56], 0.02, 5, false);
        m.rod("chrome", [e * 8.0, 3.8, e * 0.56], [e * 8.05, 3.83, e * 0.56], 0.02, 5, false);
        m.rod("chrome", [e * 8.05, 3.83, e * 0.56], [e * 8.11, 3.79, e * 0.56], 0.028, 5);
      }
      const q: Vec3[] = [[e * 8.2, 3.6, -e * 0.1], [e * 8.14, 3.72, -e * 0.1], [e * 8.0, 3.72, -e * 0.1], [e * 7.95, 3.64, -e * 0.1]];
      for (let i = 1; i < q.length; i++) m.rod(k.dome, q[i - 1]!, q[i]!, 0.011, 4, false);
    }
  });
  m.scope("resistor hood", () => {
    // a low gable over the starting resistors, dark openings under its edges, its ends sloping to the lid
    const q: Ring = [[-1.0, 3.96], [-0.84, 4.1], [0, k.yellow ? 4.17 : 4.13], [0.84, 4.1], [1.0, 3.96]], a = k.yellow ? 2.05 : 1.9, b = k.yellow ? 2.25 : 2.85;
    const turn = (r: Ring): Ring => [...r].reverse(), low: Ring = [[-1.0, 3.8], [-0.84, 3.85], [0, 3.87], [0.84, 3.85], [1.0, 3.8]];
    m.sweep("hood", "x", turn(q), -a, turn(q), a, false);
    for (const e of [-1, 1]) m.sweep("hood", "x", turn(q), e * a, turn(low), e * b, false);
    block(m, "louvre", -a, a, 3.77, 3.965, -0.88, 0.88);
    for (const s of [-1, 1]) for (let i = 0; i <= 5; i++) { const x = -a + 0.04 + (i * (2 * a - 0.11)) / 5; block(m, "hood", x, x + 0.03, 3.78, 3.959, ...side(s, 0.87, 0.97)); }
    for (const e of [-1, 1]) m.rod("hood", [e * 1.5, 4.13, 0.4], [e * 1.5, 4.2, 0.4], 0.018, 5);
  });
}

/** The whole body. */
export function ns1300Body(m: MeshBuilder, k: BodyStyle): void {
  m.scope("shell", () => shell(m, k));
  for (const e of [-1, 1]) m.scope(e > 0 ? "front face" : "rear face", () => {
    m.scope("screens", () => screens(m, e, k));
    markers(m, e, k);
    if (k.yellow) yellowFace(m, e, k);
    else blueFace(m, e, k);
  });
  for (const s of [-1, 1]) m.scope(s > 0 ? "right side" : "left side", () => sideOf(m, s, k));
  m.scope("roof", () => roof(m, k));
}
