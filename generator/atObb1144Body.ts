// The body of the OBB 1044 / 1144 (atObb1144.ts), measured on photographs through cameras fitted to all six of
// them (assets/obb-1144: 1144 259, 092, 268 and 40 and 1044.20 from the front corner, 1144 052 from the side).
//
// Metres over the rail and from the middle. In plan the end is a shallow bow, 0.22 m deep, with tight corners;
// seen from the side it leans forward from the lip at its foot to the line under the screens and back from there
// to the gutter. The machine room's roof lies between two long upright grilles that lean in over the walls: tall
// corrugated ones on 1144 259 (the ridge stands over the cab roofs), lower barred ones on the blood orange engines.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { boss } from "./cd130Body.ts";
import type { Band } from "./cd163.ts";
import { lerpTable, onEnd, rect, roundRect, shell, surfaceDecal, surfacePanel, sweepZ, type Place, type ShellSpec } from "./czElectricKit.ts";
import { faceAt, wallAt } from "./smallDieselKit.ts";
import { block, side } from "./vehicleParts.ts";
import { bentRod, number, pflatsch, rounded } from "./atObb1142Body.ts";

type Table = ReadonlyArray<readonly [number, number]>;

/** Half the width; the skirt's lower edge, the lip round the end's foot, the line under the screens, the gutter. */
export const W = 1.46, FOOT = 0.95, LIP = 1.41, BELT = 2.51, GUTTER = 3.55;
/** Towards the ends the skirt hangs lower: its edge there, and where the slope up to FOOT begins and ends. */
export const BEAM_Y = 0.845, SLOPE = [5.87, 6.59] as const;
/** The skirt's face below the lip, on the centre line. */
export const BEAM = 7.61;

/** The end's centre line [y, x], bottom first. */
const TIP: Table = [[FOOT, BEAM], [LIP - 0.012, BEAM + 0.01], [LIP, 7.68], [2, 7.725], [BELT, 7.76], [3.37, 7.6], [GUTTER, 7.57]];
const BOW: Table = [[0, 0], [0.5, 0.036], [0.95, 0.13], [1.26, 0.22]];
const CORNER = 0.2;

/** The end's plan for the half width w: the bow, then the corner. */
function endPlan(w: number): ReadonlyArray<readonly [number, number]> {
  const k = w - CORNER, out: Array<readonly [number, number]> = BOW.map(([z, b]) => [(z * k) / 1.26, b] as const);
  for (const a of [30, 60, 90]) {
    const t = (a * Math.PI) / 180;
    out.push([k + CORNER * Math.sin(t), 0.22 + CORNER * (1 - Math.cos(t))]);
  }
  return out;
}
/** Where the flat wall ends at height y. */
export const wallEnd = (y: number): number => lerpTable(TIP, y) - 0.22 - CORNER;

/** The cab roofs over the gutter: [y, the centre line's |x|, half the width]. */
const CAB_ROOF: ReadonlyArray<readonly [number, number, number]> = [[GUTTER, 7.56, 1.455], [3.68, 7.47, 1.425], [3.78, 7.32, 1.33], [3.85, 7.08, 1.17], [3.91, 6.72, 0.9], [3.965, 6.32, 0.55]];
/** The machine room's roof: where its grilles end, its deck. */
export const MACHINE = 5.87, DECK = 3.93;

export interface Obb1144Paint {
  side: readonly Band[];
  end: readonly Band[];
  skirt: string;
  /** The cab roofs, and the gutter round them. */
  roof: string;
  gutter: string;
  /** The rails across the front, the mirrors and the lamps' housings. */
  front: string;
  lampBase: string;
  lip: string;
  ink: string;
  /** The ribs over and under a height. */
  ribs: readonly [string, string, number];
  /** The highest rib's upper edge. */
  ribTop: number;
  number: string;
  sideNumber: string;
  sideCode?: string;
  /** The later grilles, corrugated and taller; else the first ones, barred. */
  corrugated: boolean;
  /** The OBB lettering; else the "Pflatsch" and a number plate. */
  lettering: boolean;
  /** The cab cap's paint on the walls behind the corner. */
  capSweep?: string;
  /** A red lamp under the top headlight; else a shield. */
  redLamp: boolean;
  /** The paint of the doors' rails and of the strip on the wall behind each; else bright steel, without one. */
  loops?: string;
}

/** The skin's spec, for whatever is laid on it. */
export const obb1144Spec = (p: Obb1144Paint): ShellSpec => ({
  heights: TIP.map(([y]) => y), tip: (y) => lerpTable(TIP, y), hw: () => W, endPlan: () => endPlan(W),
  side: p.side, end: p.end, corner: "end", roof: p.roof, bottom: "underframe",
});

export const pair = (e: number, a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);

/** The end's outline in plan about the centre line's |x| = tip for the half width w, `d` off it, from wall to wall through |x| = back: [x, z]. */
function outline(e: number, tip: number, w: number, d: number, back: number): Array<[number, number]> {
  const half: Array<[number, number]> = endPlan(w).map(([z, b]): [number, number] => [tip - b, z]);
  half.push([back, w]);
  const line = [...[...half].reverse().map(([x, z]): [number, number] => [x, -z]), ...half.slice(1)];
  return line.map(([x, z], i): [number, number] => {
    const a = line[Math.max(0, i - 1)]!, b = line[Math.min(line.length - 1, i + 1)]!;
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
    return [e * (x + (dz / l) * d), z - (dx / l) * d];
  });
}
const v3 = (r: readonly [number, number], y: number): Vec3 => [r[0], y, r[1]];
const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3): Vec3[] => [a, b, c, a, c, d];

/** A strip standing `d` off the end and round its corners, from the wall at |x| = back to the other wall. */
function belt(m: MeshBuilder, mat: string, e: number, tip: number, y0: number, y1: number, d: number, back: number): void {
  const o = outline(e, tip, W, d, back), i = outline(e, tip, W, -0.01, back);
  const top: Vec3[] = [], foot: Vec3[] = [];
  for (let k = 1; k < o.length; k++) {
    const [a, b, p, q] = [o[k - 1]!, o[k]!, i[k - 1]!, i[k]!];
    m.facets(mat, quad(v3(a, y0), v3(b, y0), v3(b, y1), v3(a, y1)), [a[0] - p[0] + b[0] - q[0], 0, a[1] - p[1] + b[1] - q[1]]);
    top.push(...quad(v3(a, y1), v3(b, y1), v3(q, y1), v3(p, y1)));
    foot.push(...quad(v3(a, y0), v3(b, y0), v3(q, y0), v3(p, y0)));
  }
  m.facets(mat, top, [0, 1, 0]);
  m.facets(mat, foot, [0, -1, 0]);
  if (back > 0) for (const k of [0, o.length - 1]) m.facets(mat, quad(v3(o[k]!, y0), v3(i[k]!, y0), v3(i[k]!, y1), v3(o[k]!, y1)), [-e, 0, 0]);
}

// --- the shell, the skirt's ends and the roof --------------------------------------------------------------

function cabRoof(m: MeshBuilder, e: number, mat: string): void {
  const rings = CAB_ROOF.map(([, x, w]) => outline(e, x, w, 0, MACHINE - 0.01));
  for (let k = 1; k < rings.length; k++) {
    const [lo, hi, y0, y1] = [rings[k - 1]!, rings[k]!, CAB_ROOF[k - 1]![0], CAB_ROOF[k]![0]];
    for (let i = 1; i < lo.length; i++) {
      const o: Vec3 = [e * 0.4 * (Math.abs(lo[i]![0] - lo[i - 1]![0]) < 1e-9 ? 1 : 0), 1, lo[i]![1] + lo[i - 1]![1]];
      m.facets(mat, quad(v3(lo[i - 1]!, y0), v3(lo[i]!, y0), v3(hi[i]!, y1), v3(hi[i - 1]!, y1)), o);
    }
  }
  const last = CAB_ROOF[CAB_ROOF.length - 1]!, t = rings[rings.length - 1]!;
  m.facets(mat, t.slice(2).flatMap((q, i): Vec3[] => [v3(t[0]!, last[0]), v3(t[i + 1]!, last[0]), v3(q, last[0])]), [0, 1, 0]);
  // its inner end, against the machine room's roof
  const x = e * (MACHINE - 0.01), prof: Ring = [...CAB_ROOF.map(([y, , w]): [number, number] => [w, y]), ...[...CAB_ROOF].reverse().map(([y, , w]): [number, number] => [-w, y])];
  m.facets(mat, prof.slice(2).flatMap((q, i): Vec3[] => [prof[0]!, prof[i + 1]!, q].map(([z, y]): Vec3 => [x, y, z])), [-e, 0, 0]);
}

/** The grilles' section [z, y]: the foot on the wall, the ridge, the inner foot on the deck. */
export const grilleOf = (corrugated: boolean): readonly [readonly [number, number], readonly [number, number], readonly [number, number]] =>
  corrugated ? [[1.445, 3.585], [1.12, 4.075], [0.92, DECK]] : [[1.45, 3.575], [1.17, 3.965], [1.0, DECK]];
/** The corrugation: how many ridges from end to end, how far they stand out. */
export const RIDGES = 48, RIDGE = 0.045;

function grilles(m: MeshBuilder, p: Obb1144Paint): void {
  const [f, r, i] = grilleOf(p.corrugated), L = Math.hypot(f[0] - r[0], r[1] - f[1]);
  const [nz, ny] = [(r[1] - f[1]) / L, (f[0] - r[0]) / L];
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right" : "left", () => {
      /** t of the way from the foot to the ridge, d off the plane. */
      const at: Place = (u, t, d) => [u, f[1] + (r[1] - f[1]) * t + ny * d, s * (f[0] + (r[0] - f[0]) * t + nz * d)];
      const n: Vec3 = [0, ny, s * nz];
      if (p.corrugated) {
        const pitch = (2 * MACHINE) / RIDGES, up: Vec3[] = [], crest: Vec3[] = [], down: Vec3[] = [], shut: Vec3[] = [], foot: Vec3[] = [];
        for (let k = 0; k < RIDGES; k++) {
          const a = -MACHINE + k * pitch, c = a + pitch * 0.34, d = a + pitch * 0.66, b = a + pitch;
          up.push(...quad(at(a, 0, 0), at(c, 0, RIDGE), at(c, 1, RIDGE), at(a, 1, 0)));
          crest.push(...quad(at(c, 0, RIDGE), at(d, 0, RIDGE), at(d, 1, RIDGE), at(c, 1, RIDGE)));
          down.push(...quad(at(d, 0, RIDGE), at(b, 0, 0), at(b, 1, 0), at(d, 1, RIDGE)));
          shut.push(...quad(at(a, 1, 0), at(b, 1, 0), at(d, 1, RIDGE), at(c, 1, RIDGE)));
          foot.push(...quad(at(a, 0, 0), at(b, 0, 0), at(d, 0, RIDGE), at(c, 0, RIDGE)));
        }
        m.scope("corrugation", () => {
          m.facets("casing", crest, n);
          m.facets("casingDark", up, [-RIDGE, ny * 0.1, s * 0.1 * nz]);
          m.facets("casingDark", down, [RIDGE, ny * 0.1, s * 0.1 * nz]);
          m.facets("casing", shut, [0, 1, 0]);
          m.facets("casingDark", foot, [0, -1, 0]);
        });
        m.scope("joints", () => { for (const x of [-2.69, -1.5, 1.5, 2.69]) surfacePanel(m, "casing", at, n, rect(x - 0.045, 0, x + 0.045, 1), 0, RIDGE + 0.008); });
      } else {
        m.scope("ground", () => m.facets("louvre", quad(at(-MACHINE, 0, 0), at(MACHINE, 0, 0), at(MACHINE, 1, 0), at(-MACHINE, 1, 0)), n));
        m.scope("bars", () => {
          const N = 104, bars: Ring[] = [];
          for (let k = 0; k < N; k++) { const x = -MACHINE + ((k + 0.5) * 2 * MACHINE) / N; bars.push(rect(x - 0.026, 0.03, x + 0.026, 0.97)); }
          surfaceDecal(m, "casing", at, n, bars, 0.012);
          surfaceDecal(m, "louvre", at, n, [0.27, 0.51, 0.75].map((t) => rect(-MACHINE + 0.01, t - 0.018, MACHINE - 0.01, t + 0.018)), 0.017);
          for (const t of [0, 0.95]) surfacePanel(m, "casing", at, n, rect(-MACHINE, t, MACHINE, t + 0.05), 0, 0.022);
        });
      }
      m.scope("inner side", () => m.facets("casingDark", quad([-MACHINE, r[1], s * r[0]], [MACHINE, r[1], s * r[0]], [MACHINE, i[1], s * i[0]], [-MACHINE, i[1], s * i[0]]), [0, 0.5, -s]));
      m.scope("ends", () => {
        for (const e of [-1, 1]) {
          const q = [[f[0], GUTTER], f, r, i, [i[0], GUTTER]] as const, x = e * MACHINE;
          m.facets(p.roof, q.slice(2).flatMap((v, k): Vec3[] => [q[0], q[k + 1]!, v].map(([z, y]): Vec3 => [x, y, s * z])), [e, 0, 0]);
        }
      });
      // the strip under it, hinged at the joints of its covers
      m.scope("foot strip", () => block(m, "drip", -MACHINE, MACHINE, GUTTER + 0.004, f[1] + 0.012, ...side(s, f[0] - 0.05, f[0] - 0.004)));
    });
}

export function obb1144Shell(m: MeshBuilder, p: Obb1144Paint): void {
  m.scope("skin", () => shell(m, obb1144Spec(p)));
  m.scope("skirt ends", () => {
    const [a, b] = SLOPE;
    for (const e of [-1, 1]) {
      const plan: Ring = outline(e, BEAM, W, 0, b), ring = e > 0 ? [...plan].reverse() : plan;
      m.prism(p.skirt, ring, BEAM_Y, FOOT, false);
      m.cap("underframe", ring, BEAM_Y, false);
      for (const s of [-1, 1]) sweepZ(m, p.skirt, [[e * a, FOOT], [e * b, BEAM_Y], [e * b, FOOT]], side(s, W - 0.05, W));
    }
    // the plate's rolled lower edge
    for (const s of [-1, 1]) block(m, "edge", -a, a, FOOT - 0.012, FOOT + 0.012, ...side(s, W - 0.02, W + 0.01));
  });
  m.scope("gutter", () => { for (const e of [-1, 1]) belt(m, p.gutter, e, 7.57, GUTTER - 0.022, GUTTER + 0.014, 0.022, 0); });
  m.scope("cab roofs", () => { for (const e of [-1, 1]) m.scope(e > 0 ? "front" : "rear", () => cabRoof(m, e, p.roof)); });
  m.scope("roof grilles", () => grilles(m, p));
  m.scope("roof deck", () => { const w = grilleOf(p.corrugated)[2][0]; m.cap("deck", [[MACHINE, w], [MACHINE, -w], [-MACHINE, -w], [-MACHINE, w]], DECK); });
}

// --- the ends -------------------------------------------------------------------------------------------------

/** The windscreens: off the centre at the pillar and outside, low and high, and their sill and head. */
export const SCREEN = { inner: [0.124, 0.13], outer: [1.243, 1.193], y: [2.624, 3.369] } as const;
/** The lamps: the headlights and the tail lamps over them (z, y, the bezel's radius, the lens' |x|), the top headlight. */
export const HEAD = { z: 0.878, y: 1.701, r: 0.136, x: 7.645 } as const;
export const TAIL = { z: 0.878, y: 1.952, r: 0.09, x: 7.65 } as const;
export const TOP = { y: 3.673, r: 0.138, x: 7.7 } as const;

/** A round lamp with its lens at |x| = x: a dark bezel with a bright edge on a housing in the body's paint. */
function lamp(m: MeshBuilder, e: number, z: number, y: number, r: number, x: number, foot: number, housing: string, lens: string): void {
  const n = r > 0.12 ? 16 : 10, a = Math.PI / n, at = faceAt(e, x), nn: Vec3 = [e, 0, 0];
  m.scope("housing", () => m.sweep(housing, "x", ngon(n, r * 1.16, a, z, y), foot, ngon(n, r * 0.98, a, z, y), e * (x - 0.035), false));
  m.scope("bezel", () => boss(m, "rim", "x", ngon(n, r, a, z, y), e * (x - 0.055), e * x));
  surfaceDecal(m, "chrome", at, nn, [ngon(n, r * 0.9, a, z, y)], 0.004);
  surfaceDecal(m, lens, at, nn, [ngon(n, r * (n > 12 ? 0.8 : 0.7), a, z, y)], 0.008);
  if (r > 0.12) surfaceDecal(m, "reflector", at, nn, [ngon(8, r * 0.42, Math.PI / 8, z, y)], 0.012);
}

/** A ring between two outlines of as many points, cut into convex pieces. */
const band = (o: Ring, i: Ring): Ring[] => o.slice(0, -1).map((q, k): Ring => [q, o[k + 1]!, i[k + 1]!, i[k]!]);
/** Half a letter B's bowl from the stem round to the stem, between the heights a and b, t thick, in the letter's own box. */
const bowl = (a: number, b: number, w: number, t: number): Ring[] => {
  const k = 0.2, h = k - t * 0.75, path = (d: number, r: number): Ring => [[t * 0.9, a + d], [w - d - r, a + d], [w - d - r * 0.3, a + d + r * 0.3], [w - d, a + d + r], [w - d, b - d - r], [w - d - r * 0.3, b - d - r * 0.3], [w - d - r, b - d], [t * 0.9, b - d]];
  return band(path(0, k), path(t, Math.max(0.05, h)));
};
/** The OBB lettering of 2004, the stroke rising out of its first letter: convex pieces, 1 high, from u = 0. */
const LETTER_T = 0.21;
const LETTERS: readonly Ring[] = (() => {
  const t = LETTER_T, O = (r: number): Ring => Array.from({ length: 13 }, (_, k): [number, number] => { const a = (k * Math.PI) / 6 + Math.PI / 12; return [0.51 + r * Math.cos(a), 0.5 + r * 0.98 * Math.sin(a)]; });
  const out: Ring[] = [...band(O(0.52), O(0.52 - t))];
  for (const u of [1.16, 2.16]) for (const q of [[[0, 0], [t, 0], [t, 1], [0, 1]] as Ring, ...bowl(0, 0.59, 0.84, t), ...bowl(0.41, 1, 0.79, t)]) out.push(q.map(([a, b]): [number, number] => [u + a, b]));
  return out;
})();
const LETTERS_W = 3;

/** The lettering `h` high and `w` wide about (u, v). */
function obb(m: MeshBuilder, mat: string, at: Place, n: Vec3, u: number, v: number, h: number, w: number, flip: boolean, d: number): void {
  const k = ((flip ? -1 : 1) * w) / LETTERS_W, put = (q: Ring): Ring => q.map(([a, b]): [number, number] => [u + k * (a - LETTERS_W / 2), v + h * (b - 0.5)]);
  surfaceDecal(m, mat, at, n, LETTERS.map(put), d);
  surfaceDecal(m, mat, at, n, [put([[0.5, 0.8], [0.72, 0.8], [1.06, 1.24], [0.82, 1.24]])], d + 0.003);
}

export function obb1144End(m: MeshBuilder, e: 1 | -1, p: Obb1144Paint): void {
  const sp = obb1144Spec(p), at = onEnd(sp, e), n: Vec3 = [e, 0, 0], cols = BOW.slice(1).flatMap(([z]) => [z, -z]);
  m.scope("windscreen", () => {
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right pane" : "left pane", () => {
        const { inner: i, outer: o, y } = SCREEN;
        const pane = (k: number): Ring => {
          const q: Ring = [[i[0] + k, y[0] + k], [o[0] - k, y[0] + k], [o[1] - k, y[1] - k], [i[1] + k, y[1] - k]];
          return rounded(s > 0 ? q : q.map(([a, b]): [number, number] => [-a, b]).reverse(), 0.12 - k);
        };
        m.scope("frame", () => surfacePanel(m, "rubber", at, n, pane(0), -0.01, 0.016, cols));
        m.scope("glass", () => surfacePanel(m, "glass", at, n, pane(0.035), 0.01, 0.024, cols));
      });
  });
  m.scope("wipers", () => {
    // hung over the panes, the pair of arms leaning to the pillar, the blade upright
    for (const s of [-1, 1]) {
      boss(m, "rim", "x", ngon(6, 0.03, 0, s * 0.69, 3.45), at(s * 0.69, 3.45, -0.01)[0], at(s * 0.69, 3.45, 0.055)[0]);
      for (const d of [-0.022, 0.022]) m.rod("wiper", at(s * 0.69 + d, 3.45, 0.045), at(s * 0.385 + d, 3.085, 0.055), 0.009, 4);
      m.rod("rubber", at(s * 0.36, 3.31, 0.036), at(s * 0.36, 2.815, 0.036), 0.011, 4);
    }
  });
  m.scope("lip", () => belt(m, p.lip, e, 7.68, LIP - 0.018, LIP + 0.014, 0.022, 7));
  m.scope("lamps", () => {
    for (const s of [-1, 1]) {
      m.scope(s > 0 ? "right headlight" : "left headlight", () => lamp(m, e, s * HEAD.z, HEAD.y, HEAD.r, HEAD.x, at(HEAD.z + 0.16, HEAD.y, -0.03)[0], p.lampBase, "lampHead"));
      m.scope(s > 0 ? "right tail lamp" : "left tail lamp", () => lamp(m, e, s * TAIL.z, TAIL.y, TAIL.r, TAIL.x, at(TAIL.z + 0.1, TAIL.y, -0.03)[0], p.front, "lampRed"));
    }
    m.scope("top headlight", () => {
      const { y, r, x } = TOP, N = 16, a = Math.PI / N;
      // the barrel runs back into the roof
      m.scope("barrel", () => {
        m.sweep(p.roof, "x", ngon(N, r, a, 0, y), e * (x - 0.3), ngon(N, r, a, 0, y), e * (x - 0.05), false);
        m.sweep(p.roof, "x", ngon(N, r * 0.9, a, 0, y - 0.03), e * (x - 0.95), ngon(N, r, a, 0, y), e * (x - 0.3), false);
      });
      m.scope("bezel", () => boss(m, "rim", "x", ngon(N, r * 1.05, a, 0, y), e * (x - 0.06), e * x));
      const f = faceAt(e, x);
      surfaceDecal(m, "chrome", f, n, [ngon(N, r * 0.93, a, 0, y)], 0.004);
      surfaceDecal(m, "lampHead", f, n, [ngon(N, r * 0.83, a, 0, y)], 0.008);
      surfaceDecal(m, "reflector", f, n, [ngon(8, r * 0.42, Math.PI / 8, 0, y)], 0.012);
      // between the screens' heads a shield, or the red lamp on its bracket
      const foot = p.redLamp ? 3.5 : 3.31, half: Ring = [[r * 0.95, y - 0.04], [r * 0.93, y - 0.13], [r * 0.6, foot + 0.045], [r * 0.25, foot]];
      m.scope("shield", () => boss(m, p.roof, "x", [...half, ...[...half].reverse().map(([u, v]): [number, number] => [-u, v])], e * 7.5, e * (x - 0.07)));
    });
    if (p.redLamp) m.scope("top red lamp", () => lamp(m, e, 0, 3.42, 0.083, 7.67, e * 7.57, "rim", "lampRed"));
  });
  m.scope("grab rails", () => {
    // from beside the middle across the front under the screens and round the corners; at the reader's right a rail down from it
    const y = 2.445, tip = sp.tip(y), o = outline(e, tip, W, 0.055, 6.8), i = outline(e, tip, W, -0.01, 6.8), mid = (o.length - 1) / 2;
    for (const s of [-1, 1]) {
      const idx = [1, 2, 3, 4].map((k) => mid + s * k);
      bentRod(m, p.front, [[o[mid]![0] - e * 0.002, y, s * 0.107], ...idx.map((k): Vec3 => v3(o[k]!, y))], 0.019, 4);
      for (const k of [idx[0]!, idx[2]!, idx[3]!]) m.rod(p.front, v3(i[k]!, y), v3(o[k]!, y), 0.013, 4, false);
    }
    const z = -e * 1.2;
    bentRod(m, p.front, [at(z, 2.44, 0.055), at(z, 1.62, 0.06), at(z, 1.56, -0.005)], 0.017, 4);
  });
  m.scope("fittings", () => {
    // the lamp bracket on the belt, the vent and the socket low in the middle
    block(m, "bracket", ...pair(e, 7.74, 7.81), 2.4, 2.53, -0.04, 0.04);
    for (const s of [-1, 1]) block(m, "rim", ...pair(e, 7.66, 7.75), 2.548, 2.575, s * 0.42 - 0.02, s * 0.42 + 0.02);
    if (!p.lettering) return;
    const u = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
    const [a, b] = u(-0.09, 0.055), [q, r] = u(-0.245, -0.18);
    surfacePanel(m, p.lampBase, at, n, rect(a, 1.53, b, 1.685), 0, 0.012);
    surfaceDecal(m, "seam", at, n, [0, 1, 2, 3, 4].map((k) => rect(a + 0.012, 1.547 + k * 0.028, b - 0.012, 1.557 + k * 0.028)), 0.016);
    block(m, "rim", ...pair(e, 7.65, 7.78), 1.505, 1.63, q, r);
  });
  m.scope("lettering", () => {
    if (p.lettering) {
      obb(m, p.ink, at, n, 0, 2.05, 0.21, 0.66, e > 0, 0.008);
      number(m, p.ink, at, n, p.number, -e * 0.795, 2.28, 0.1, 0.5, e > 0);
    } else {
      m.scope("emblem", () => surfaceDecal(m, p.ink, at, n, pflatsch(0, 2.17, 0.394, e > 0), 0.008));
      m.scope("plate", () => { surfacePanel(m, "plate", at, n, rect(-0.275, 1.545, 0.275, 1.68), 0, 0.012, [0]); number(m, "white", (a, b, d) => at(a, b, d + 0.004), n, p.number, 0, 1.612, 0.092, 0.42, e > 0); });
    }
  });
}

// --- the sides ------------------------------------------------------------------------------------------------

/** The portholes' centres either way from the middle, their height and radius. */
export const PORTHOLE = { x: [1.239, 3.711], y: 3.07, r: 0.268 } as const;
/** The door's leaf and the rails beside it; the cab's window; the ribs' pitch, how many, and half their length. */
export const DOOR = { x: [4.372, 4.967], y: 3.312, rails: [4.312, 5.038] } as const;
export const CAB_WINDOW = { x: [6.143, 6.645], y: [2.63, 3.356] } as const;
export const RIBS = { pitch: 0.1068, n: 10, half: 4.2 } as const;
/** The grey cap's edge on the wall, from the corner's foot up to the roof. */
const CAP_EDGE: Ring = [[6.93, 3.43], [6.98, 3.37], [7.115, 3.07], [7.235, 2.79], [wallEnd(BELT) + 0.005, BELT], [wallEnd(2.79) + 0.005, 2.79], [wallEnd(3.07) + 0.005, 3.07], [wallEnd(3.37) + 0.005, 3.37], [wallEnd(3.43) + 0.005, 3.43]];

export function obb1144Side(m: MeshBuilder, s: 1 | -1, p: Obb1144Paint): void {
  const at = wallAt(s, W), n: Vec3 = [0, 0, s];
  m.scope("ribs", () => {
    // each an edge standing out at its top, falling back to the wall below it
    const [upper, lower, split] = p.ribs;
    for (let k = 0; k < RIBS.n; k++) {
      const y = p.ribTop - k * RIBS.pitch, h = RIBS.half;
      if (y - 0.09 < LIP) break;
      const q: Ring = [[s * (W - 0.004), y - 0.088], [s * (W + 0.024), y - 0.03], [s * (W + 0.024), y], [s * (W - 0.004), y]];
      m.sweep(y - 0.04 > split ? upper : lower, "x", q, -h, q, h);
    }
  });
  m.scope("portholes", () => {
    for (const [i, x] of [-PORTHOLE.x[1], -PORTHOLE.x[0], PORTHOLE.x[0], PORTHOLE.x[1]].entries())
      m.scope(`porthole ${i + 1}`, () => {
        boss(m, "ring", "z", ngon(16, PORTHOLE.r, Math.PI / 16, x, PORTHOLE.y), s * (W - 0.004), s * (W + 0.014));
        m.scope("glass", () => surfaceDecal(m, "glass", at, n, [ngon(16, PORTHOLE.r - 0.022, Math.PI / 16, x, PORTHOLE.y)], 0.018));
      });
  });
  for (const e of [-1, 1])
    m.scope(e > 0 ? "front cab" : "rear cab", () => {
      const ex = (a: number, b: number): [number, number] => pair(e, a, b);
      if (p.capSweep) m.scope("cab cap", () => surfaceDecal(m, p.capSweep!, at, n, [CAP_EDGE.map(([u, v]): [number, number] => [e * u, v])], 0.003));
      m.scope("window", () => {
        const [a, b] = ex(...CAB_WINDOW.x), [y0, y1] = CAB_WINDOW.y;
        surfacePanel(m, "rubber", at, n, roundRect(a, b, y0, y1, 0.1), 0, 0.014);
        m.scope("glass", () => surfacePanel(m, "glass", at, n, roundRect(a + 0.028, b - 0.028, y0 + 0.028, y1 - 0.028, 0.075), 0.008, 0.02));
      });
      m.scope("mirror", () => {
        // the box opened out before the window (0.2 m deep; drawn as deep as the loading gauge lets it), its hinges
        const [z0, z1] = [W + 0.012, W + 0.08];
        block(m, "mirror", ...ex(6.71, 6.81), 2.765, 3.21, ...side(s, z0, z1));
        for (const y of [2.98, 3.06, 3.14]) block(m, p.front, ...ex(6.8, 6.9), y, y + 0.025, ...side(s, W - 0.004, W + 0.03));
        for (const y of [2.7, 3.215]) block(m, "rim", ...ex(6.6, 6.79), y, y + 0.045, ...side(s, W - 0.004, W + 0.06));
      });
      m.scope("door", () => {
        const [a, b] = ex(...DOOR.x), y0 = LIP + 0.03, y1 = DOOR.y, k = 0.07, t = 0.013;
        surfaceDecal(m, "seam", at, n, [
          rect(a, y0, a + t, y1 - k), rect(b - t, y0, b, y1 - k), rect(a + k, y1 - t, b - k, y1), rect(a + t, y0, b - t, y0 + t),
          [[a, y1 - k], [a + t, y1 - k], [a + k, y1 - t], [a + k, y1]], [[b - k, y1], [b - k, y1 - t], [b - t, y1 - k], [b, y1 - k]],
        ], 0.005);
        // the handle upright on the leaf's outer edge, the cab's number beside it
        const h = e * (DOOR.x[1] - 0.09);
        block(m, "steel", h - 0.018, h + 0.018, 1.67, 1.93, ...side(s, W + 0.02, W + 0.042));
        for (const y of [1.68, 1.89]) block(m, "steel", h - 0.014, h + 0.014, y, y + 0.03, ...side(s, W - 0.004, W + 0.03));
        number(m, "white", wallAt(s, W - 0.006), n, e > 0 ? "2" : "1", e * 4.66, 2.03, 0.11, e > 0 ? 0.055 : 0.03, s < 0);
      });
      m.scope("handrails", () => {
        for (const x of DOOR.rails) {
          const bar = p.loops ?? "steel";
          bentRod(m, bar, ([[2.87, 0], [2.81, 0.052], [1.47, 0.052], [1.41, 0]] as const).map(([y, d]): Vec3 => [e * x, y, s * (W + d)]), 0.021, 5);
          if (p.loops) block(m, bar, e * x - 0.02, e * x + 0.02, 1.43, 2.85, ...side(s, W - 0.004, W + 0.012));
        }
      });
      m.scope("skirt fittings", () => {
        // the foothold cut in under the door, the eye over the body's strut
        const [a, b] = ex(4.405, 4.9), x = e * 3.975;
        surfacePanel(m, "pocket", at, n, roundRect(a, b, 1.085, 1.275, 0.08, 2), -0.01, 0.008);
        block(m, "step", a + 0.04, b - 0.09, 1.09, 1.115, ...side(s, W, W + 0.03));
        boss(m, "edge", "z", ngon(12, 0.09, 0, x, 1.25), s * (W - 0.004), s * (W + 0.018));
        surfaceDecal(m, "pocket", wallAt(s, W + 0.018), n, [ngon(10, 0.064, 0, x, 1.25)], 0.004);
        block(m, "step", x - 0.05, x + 0.05, 1.0, 1.06, ...side(s, W - 0.004, W + 0.025));
        surfaceDecal(m, "yellow", at, n, [[[e * 4.17, 3.32], [e * 4.17 - 0.028, 3.19], [e * 4.17 - 0.004, 3.195]], [[e * 4.17 + 0.026, 3.215], [e * 4.17 - 0.022, 3.2], [e * 4.17 - 0.012, 3.08]]], 0.005);
      });
    });
  m.scope("emblem", () => {
    // near the cab at the reader's right, on either side
    if (p.lettering) obb(m, p.ink, at, n, s * 6.1, 2.17, 0.34, 1.02, s < 0, 0.006);
    else surfaceDecal(m, p.ink, at, n, pflatsch(s * 6.05, 1.8, 0.42, s < 0), 0.006);
  });
  m.scope("number", () => {
    // the railway's code small before it
    if (p.sideCode) number(m, "white", wallAt(s, W - 0.006), n, p.sideCode, s * 1.96, 1.185, 0.075, 0.62, s < 0);
    number(m, "white", wallAt(s, W - 0.006), n, p.sideNumber, s * 2.8, 1.2, 0.125, p.sideNumber.length * 0.084, s < 0);
  });
  m.scope("lettering", () => {
    // the table of data and the brake panel, at the reader's left
    const q: Ring[] = [];
    for (let k = 0; k < 5; k++) for (const u of [3.62, 3.32]) q.push(rect(-s * u - 0.03, 1.08 + k * 0.05, -s * u + 0.03, 1.095 + k * 0.05));
    const [a, b] = [-s * 1.95 - 0.42, -s * 1.95 + 0.42];
    q.push(rect(a, 1.09, b, 1.1), rect(a, 1.2, b, 1.21), rect(a, 1.1, a + 0.01, 1.2), rect(b - 0.01, 1.1, b, 1.2), rect(a + 0.14, 1.145, b - 0.1, 1.155));
    surfaceDecal(m, "white", at, n, q, 0.005);
  });
}
