// The body of the SNCF BB 22200 (frBb22200.ts) behind its nose (frBb22200Front.ts): the walls with their
// sloping foot, doors and filter grille, the roof's shell, the headstocks, and what each livery paints on
// them. Measured with the front, through the same cameras.
//
// Metres over the rail and from the middle. `u` is the reader's: to the right as one stands before a side,
// so x = u on the right side (+z) and -u on the left. The wall's foot is level between the cab doors and
// drops from there to the headstock; the roof's edge is a pale band under a dark roof falling to a flat top.

import type { MeshBuilder, Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { rect, surfaceDecal, surfacePanel, sweepZ, type Place } from "./czElectricKit.ts";
import { letters, wordWidth, type LetterStyle } from "./letters.ts";
import { faceAt, wallAt } from "./smallDieselKit.ts";
import { block, side } from "./vehicleParts.ts";
import { bentRod } from "./atObb1142Body.ts";
import { nezCasseSkin, type NezPaint } from "./frNezCasse.ts";
import { BADGE_INK, FOOT, HEAD_Y, NEZ, W, badge, type FrontPaint } from "./frBb22200Front.ts";

/** The wall's level foot, where it starts to drop, the headstock's foot and face. */
export const SILL = 1.09, DROP = 6.18, BEAM_Y = 0.81, BEAM = 8.17;
/** The wall's foot from the door to the headstock [x, y]. */
export const SLOPE: ReadonlyArray<readonly [number, number]> = [[DROP, SILL], [7.4, 0.86], [BEAM, BEAM_Y]];
/** The pale band's top, the dark roof's edge over the walls and its flat top. */
export const EAVE = 3.42, SHOULDER = 3.66, CROWN = 3.71;
export const DOOR = { x: [6.12, 6.63], y: [1.48, 3.21], window: [6.235, 6.605, 2.64, 3.19] } as const;
/** The filter grille, off the middle toward cab 1 (+x). */
export const GRILLE = { x: [-4.27, 4.51], y: [2.0, 3.115] } as const;
export const TANK = { x: [-1.41, 2.35], y: 0.76, z: 1.1, r: 0.21 } as const;

/** Paint laid on both sides, convex outlines in the reader's (u, y). */
export interface Field { mat: string; polys: readonly Ring[] }

export interface Bb22200Paint extends FrontPaint {
  skin: NezPaint;
  /** The wall under the nose's foot, the pale band, the roof. */
  foot: string;
  eave: string;
  roof: string;
  /** The headstock's upper and lower paint and the height between them; its grids' bars, if it kept them. */
  beam: readonly [string, string, number];
  grid?: string;
  fields: readonly Field[];
  /** Fields running on over the pale band, from HEAD_Y to EAVE. */
  eaveFields?: readonly Field[];
}

/** Outlines at both ends alike, from the +u one. */
export const both = (...q: Ring[]): Ring[] => q.flatMap((r) => [r, r.map(([u, v]): [number, number] => [-u, v]).reverse()]);
const readerSide = (s: number): Place => (u, v, d) => [s * u, v, s * (W + d)];

function skin(m: MeshBuilder, p: Bb22200Paint): void {
  nezCasseSkin(m, NEZ, p.skin);
  m.scope("wall foot", () => {
    for (const s of [-1, 1]) {
      const z = s * W, zi = s * (W - 0.06), n: Vec3 = [0, 0, s], out: Vec3[] = [], back: Vec3[] = [], under: Vec3[] = [];
      const line = [...SLOPE.map(([x, y]): [number, number] => [-x, y]).reverse(), ...SLOPE.map(([x, y]): [number, number] => [x, y])];
      for (let i = 1; i < line.length; i++) {
        const [a, b] = [line[i - 1]!, line[i]!];
        const q = (w: number): Vec3[] => [[a[0], a[1], w], [b[0], b[1], w], [b[0], FOOT, w], [a[0], a[1], w], [b[0], FOOT, w], [a[0], FOOT, w]];
        out.push(...q(z));
        back.push(...q(zi));
        under.push([a[0], a[1], z], [b[0], b[1], z], [b[0], b[1], zi], [a[0], a[1], z], [b[0], b[1], zi], [a[0], a[1], zi]);
      }
      m.facets(p.foot, out, n);
      m.facets("underframe", back, [0, 0, -s]);
      m.facets("underframe", under, [0, -1, 0]);
    }
    block(m, "underframe", -6.0, 6.0, 1.12, 1.4, -1.4, 1.4);
    for (const e of [-1, 1]) block(m, "underframe", ...side(e, 6.0, 8.09), 1.2, 1.4, -1.4, 1.4);
  });
}

/** The roof's shell: half its outline at a height as [middle, corner x, corner z, wall x, wall z]. */
function roofShell(m: MeshBuilder, p: Bb22200Paint): void {
  const ring = (xm: number, xc: number, zc: number, xw: number, zw: number): Ring => {
    const h: Array<[number, number]> = [[xw, zw], [xc, zc], [xm, 0], [xc, -zc], [xw, -zw]];
    return [...h, ...h.map(([x, z]): [number, number] => [-x, -z])];
  };
  const lip = ring(7.995, 7.86, 1.4, 7.44, W + 0.012), top = ring(7.985, 7.845, 1.385, 7.44, 1.425), sh = ring(7.77, 7.66, 1.2, 7.4, 1.22), cr = ring(7.62, 7.54, 0.82, 7.3, 0.84);
  m.scope("roof edge", () => {
    m.cap(p.eave, lip, HEAD_Y, false);
    m.loft(p.eave, lip, HEAD_Y, top, EAVE, false);
  });
  m.scope("roof", () => {
    m.loft(p.roof, top, EAVE, sh, SHOULDER, false);
    m.loft(p.roof, sh, SHOULDER, cr, CROWN);
  });
  if (p.eaveFields) m.scope("band paint", () => {
    const [z0, z1] = [W + 0.012, 1.425], h = EAVE - HEAD_Y;
    for (const s of [-1, 1]) for (const f of p.eaveFields!) surfaceDecal(m, f.mat, (u, v, d) => [s * u, v, s * (z0 + ((z1 - z0) * (v - HEAD_Y)) / h + d)], [0, 0, s], f.polys, 0.005);
  });
  m.scope("roof joints", () => {
    const slope = Math.hypot(SHOULDER - EAVE, 1.425 - 1.22);
    for (const s of [-1, 1]) {
      const at: Place = (x, t, d) => [x, EAVE + (SHOULDER - EAVE) * t + (0.205 / slope) * d, s * (1.425 - 0.205 * t + ((SHOULDER - EAVE) / slope) * d)];
      surfaceDecal(m, "roofSeam", at, [0, 1, s], [-6.07, -2.61, 3.15, 6.08].map((x) => rect(x - 0.013, 0.02, x + 0.013, 1)), 0.004);
      // the gutter's edge between band and roof
      block(m, "gutter", -7.42, 7.42, EAVE - 0.012, EAVE + 0.01, ...side(s, 1.4, 1.436));
      surfaceDecal(m, "roofSeam", wallAt(s, W + 0.012), [0, 0, s], [rect(-7.42, HEAD_Y, 7.42, HEAD_Y + 0.012)], 0.003);
    }
  });
}

/** Words on a side centred at the reader's u, their foot at v. */
function word(m: MeshBuilder, mat: string, s: number, text: string, u: number, v: number, h: number, d: number, style: LetterStyle): void {
  const t = letters(text, u - wordWidth(text, h, style) / 2, v, h, false, style), at = readerSide(s);
  m.facets(mat, t.map(([a, b]) => at(a, b, d)), [0, 0, s]);
}

function marks(m: MeshBuilder, s: number, p: Bb22200Paint): void {
  const at = readerSide(s), n: Vec3 = [0, 0, s];
  const logo = (u: number, v: number, w: number): void => m.scope("badge", () => {
    surfaceDecal(m, "logo", at, n, [badge(u, v, w)], 0.007);
    word(m, "logoInk", s, "SNCF", u + w * 0.45, v + w * 0.17, w * 0.27, 0.01, BADGE_INK);
  });
  const digits: LetterStyle = { weight: 0.13, width: 0.78, gap: 0.2 };
  // the cabs' numbers by the doors: 1 at +x
  const fret = p.scheme === "fret", at1 = fret ? 7.0 : 5.86;
  for (const [cab, x] of [["1", at1], ["2", -at1]] as const) word(m, fret ? "white" : "ink", s, cab, s * x, fret ? 1.52 : 1.7, 0.15, 0.008, digits);
  if (p.scheme === "beton") {
    logo(4.85, 1.54, 0.74);
    word(m, "ink", s, p.number, -4.86, 1.42, 0.185, 0.008, digits);
    m.scope("arms", () => {
      surfacePanel(m, "crestRed", at, n, [[-0.125, 1.47], [0, 1.34], [0.125, 1.47], [0.125, 1.8], [-0.125, 1.8]], 0, 0.014);
      surfaceDecal(m, "crestGold", at, n, [[[-0.055, 1.46], [0.055, 1.46], [0.035, 1.72], [-0.035, 1.72]]], 0.018);
      surfacePanel(m, "crestGold", at, n, [[-0.1, 1.815], [0.1, 1.815], [0.13, 1.93], [-0.13, 1.93]], 0, 0.014);
    });
  } else if (p.scheme === "enVoyage") {
    for (const k of [-1, 1]) logo(k > 0 ? 6.84 : -7.34, 1.54, 0.5);
    word(m, "white", s, "EN VOYAGE...", -1.6, 1.4, 0.28, 0.01, { weight: 0.14, slant: 0.25, width: 0.6, gap: 0.14 });
  } else {
    word(m, "white", s, p.number, -4.79, 1.605, 0.205, 0.008, { weight: 0.18, width: 0.84, gap: 0.16 });
    word(m, "green", s, "FRET", -1.27, 1.24, 0.6, 0.01, { weight: 0.19, slant: 0.32, width: 0.98, gap: 0.12 });
    m.scope("flash", () => {
      surfaceDecal(m, "crestRed", at, n, [[[4.75, 1.9], [5.42, 1.9], [5.42, 1.97]]], 0.008);
      word(m, "navy", s, "SNCF", 5.08, 1.74, 0.12, 0.008, { weight: 0.24, slant: 0.2, width: 1, gap: 0.1 });
    });
  }
}

function wall(m: MeshBuilder, s: number, p: Bb22200Paint): void {
  const at = wallAt(s, W), n: Vec3 = [0, 0, s];
  m.scope("paint", () => { for (const f of p.fields) surfaceDecal(m, f.mat, readerSide(s), n, f.polys, 0.0035); });
  m.scope("marks", () => marks(m, s, p));
  m.scope("grille", () => {
    const { x: [x0, x1], y: [y0, y1] } = GRILLE;
    surfacePanel(m, "inoxFrame", at, n, rect(x0 - 0.035, y0 - 0.035, x1 + 0.035, y1 + 0.035), 0, 0.022);
    surfaceDecal(m, "inox", at, n, [rect(x0, y0, x1, y1)], 0.026);
    const ribs: Ring[] = [];
    for (let i = 1; i < 44; i++) { const c = x0 + ((x1 - x0) * i) / 44; ribs.push(rect(c - 0.045, y0 + 0.02, c + 0.045, y1 - 0.02)); }
    surfaceDecal(m, "inoxRib", at, n, ribs, 0.03);
  });
  for (const e of [-1, 1])
    m.scope(e > 0 ? "front door" : "rear door", () => {
      const span = (a: number, b: number): [number, number] => side(e, a, b);
      const { x, y, window: w } = DOOR, [a, b] = span(x[0], x[1]);
      const g = 0.013;
      surfaceDecal(m, "groove", at, n, [rect(a, y[0], a + g, y[1]), rect(b - g, y[0], b, y[1]), rect(a + g, y[1] - g, b - g, y[1]), rect(a + g, y[0], b - g, y[0] + g)], 0.011);
      const [wa, wb] = span(w[0], w[1]);
      surfacePanel(m, "rubber", at, n, rect(wa, w[2], wb, w[3]), 0, 0.014);
      surfaceDecal(m, "glass", at, n, [rect(wa + 0.035, w[2] + 0.035, wb - 0.035, w[3] - 0.035)], 0.018);
      const [ha, hb] = span(6.25, 6.56);
      m.scope("step", () => {
        surfacePanel(m, "rail", at, n, rect(ha - 0.02, 1.18, hb + 0.02, 1.36), 0, 0.012);
        surfaceDecal(m, "pocket", at, n, [rect(ha, 1.2, hb, 1.34)], 0.016);
      });
      block(m, "rail", ...span(6.52, 6.57), 2.02, 2.05, ...side(s, W, W + 0.04));
      // the long rails either side of the door, bowed out from the wall
      for (const u of [6.05, 6.72]) bentRod(m, "rail", [[e * u, 1.2, s * W], [e * u, 1.26, s * (W + 0.04)], [e * u, 2.68, s * (W + 0.04)], [e * u, 2.74, s * W]], 0.015, 4);
      bentRod(m, "rail", [[e * 6.79, 2.565, s * W], [e * 6.82, 2.565, s * (W + 0.04)], [e * 7.35, 2.565, s * (W + 0.04)], [e * 7.38, 2.565, s * W]], 0.013, 4);
      // the ledge step at the nose's foot and the towing ring under it
      block(m, p.ledge, ...span(6.95, 7.47), FOOT - 0.02, FOOT + 0.002, ...side(s, W, W + 0.05));
      m.tube("bracket", "z", e * 7.49, 1.31, 0.11, 0.075, s * W, s * (W + 0.035), 8);
      block(m, "bracket", e * 7.49 - 0.035, e * 7.49 + 0.035, 1.4, 1.43, ...side(s, W, W + 0.045));
      sweepZ(m, "hanger", [[e * 7.12, 0.79], [e * 7.4, 0.755], [e * 7.4, 0.85], [e * 7.12, 0.89]], side(s, W - 0.04, W + 0.016));
    });
  for (const x of [-2.23, 2.376]) m.scope("lifting ring", () => {
    m.tube("bracket", "z", x, 1.27, 0.1, 0.068, s * W, s * (W + 0.03), 6);
    block(m, "bracket", x - 0.03, x + 0.03, 1.355, 1.4, ...side(s, W, W + 0.04));
  });
}

/** The grids in the headstock: outlines (z, y) of the +z one and the middle one. */
const GRIDS: ReadonlyArray<Ring> = [[[0.52, 1.18], [1.3, 1.14], [1.4, 1.22], [1.4, 1.38], [0.52, 1.38]], [[-0.3, 1.1], [0.3, 1.1], [0.36, 1.33], [-0.36, 1.33]]];

function headstock(m: MeshBuilder, e: number, p: Bb22200Paint): void {
  const n: Vec3 = [e, 0, 0], [hi, lo, y] = p.beam, at = faceAt(e, BEAM);
  surfaceDecal(m, lo, at, n, [rect(-W, BEAM_Y, W, y)], 0);
  surfaceDecal(m, hi, at, n, [rect(-W, y, W, FOOT)], 0);
  m.facets("underframe", [[e * BEAM, BEAM_Y, -W], [e * BEAM, BEAM_Y, W], [e * 8.05, BEAM_Y, W], [e * BEAM, BEAM_Y, -W], [e * 8.05, BEAM_Y, W], [e * 8.05, BEAM_Y, -W]], [0, -1, 0]);
  m.facets("underframe", [[e * 8.05, BEAM_Y, -W + 0.06], [e * 8.05, BEAM_Y, W - 0.06], [e * 8.05, 1.2, W - 0.06], [e * 8.05, BEAM_Y, -W + 0.06], [e * 8.05, 1.2, W - 0.06], [e * 8.05, 1.2, -W + 0.06]], [-e, 0, 0]);
  const grid = p.grid;
  if (grid) m.scope("grids", () => {
    const rings = [...both(GRIDS[0]!), GRIDS[1]!];
    surfaceDecal(m, "pocket", at, n, rings, 0.004);
    // the expanded metal: two sets of slanting bars, cut at the opening's foot and head
    for (const q of rings) {
      const bars: Ring[] = [], T = 0.018, mat = q === GRIDS[1] ? lo : grid;
      const zs = q.map((v) => v[0]), ys = q.map((v) => v[1]), [z0, z1] = [Math.min(...zs), Math.max(...zs)], [y0, y1] = [Math.max(...ys.filter((v) => v < 1.25)) + 0.004, Math.max(...ys) - 0.004];
      const lean = (y1 - y0) * 1.4, k = Math.round((z1 - z0 - 0.1 - lean) / 0.085);
      for (let i = 0; i <= k; i++) {
        const a = z0 + 0.045 + ((z1 - z0 - 0.1 - lean) * i) / k;
        bars.push([[a, y0], [a + T, y0], [a + lean + T, y1], [a + lean, y1]], [[a + lean, y0], [a + lean + T, y0], [a + T, y1], [a, y1]]);
      }
      surfaceDecal(m, mat, at, n, bars.filter((_, i) => i % 2 === 0), 0.008);
      surfaceDecal(m, mat, at, n, bars.filter((_, i) => i % 2 === 1), 0.012);
    }
  });
  for (const s of [-1, 1]) m.rod("bracket", [e * (BEAM + 0.03), 0.93, s * 1.33], [e * (BEAM + 0.03), 1.08, s * 1.39], 0.014, 4);
}

/** Everything of the body but its two fronts. */
export function bb22200Body(m: MeshBuilder, p: Bb22200Paint): void {
  m.scope("shell", () => { skin(m, p); roofShell(m, p); });
  for (const s of [-1, 1]) m.scope(s > 0 ? "right side" : "left side", () => wall(m, s, p));
  for (const e of [-1, 1]) m.scope(e > 0 ? "front headstock" : "rear headstock", () => headstock(m, e, p));
}
