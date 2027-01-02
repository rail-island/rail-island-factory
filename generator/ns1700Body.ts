// The body of the NS 1600 / 1700 (nl1700.ts) behind its nose (ns1700Front.ts): the walls with the grey sill that
// drops to the headstocks, the doors, the long filter grille, the lip and the two levels of the roof, and the
// lettering. Measured with the front, through the same cameras.
//
// Metres over the rail and from the middle; cab 1 is at +x. `u` is the reader's: to the right as one stands
// before a side, so x = u on the right side (+z) and -u on the left.

import type { MeshBuilder, Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { ngon } from "./meshBuilder.ts";
import { boss } from "./cd130Body.ts";
import { rect, roundRect, surfaceDecal, surfacePanel, sweepZ, type Place } from "./czElectricKit.ts";
import { letters, wordWidth, type LetterStyle } from "./letters.ts";
import { faceAt, wallAt } from "./smallDieselKit.ts";
import { block, side } from "./vehicleParts.ts";
import { bentRod } from "./atObb1142Body.ts";
import { nezCasseSkin, type NezPaint } from "./frNezCasse.ts";
import { BEAM, EAVE, FOOT, HEAD_Y, LIP, NEZ, SHELF, W, type FrontPaint } from "./ns1700Front.ts";

/** The wall's level foot, where it starts to drop, the headstock's foot. */
export const SILL = 1.07, DROP = 5.95, BEAM_Y = 0.835;
/** The roof's shoulder and its flat top between the cabs; the cabs' roofs lie lower. */
export const SHOULDER = 3.655, CROWN = 3.7, CAB_ROOF = 5.99;
export const DOOR = { x: [6.17, 6.66], y: [1.5, 3.175], window: [6.228, 6.568, 2.596, 3.131] } as const;
/** The filter grille between the cab doors, six panels long. */
export const GRILLE = { x: 4.4, y: [2.116, 3.165] } as const;

export interface Ns1700Paint extends FrontPaint {
  skin: NezPaint;
  /** The dark field over the cabs' sides up to the doors (NS). */
  cabField: boolean;
  rail: string;
  uic: string;
}

const readerSide = (s: number): Place => (u, v, d) => [s * u, v, s * (W + d)];

function shell(m: MeshBuilder, p: Ns1700Paint): void {
  nezCasseSkin(m, NEZ, p.skin);
  m.scope("sill", () => {
    const line: Array<[number, number]> = [[-BEAM, BEAM_Y], [-7.4, 0.837], [-DROP, SILL], [DROP, SILL], [7.4, 0.837], [BEAM, BEAM_Y]];
    for (const s of [-1, 1]) {
      const z = s * W, zi = s * (W - 0.06), out: Vec3[] = [], back: Vec3[] = [], under: Vec3[] = [];
      for (let i = 1; i < line.length; i++) {
        const [a, b] = [line[i - 1]!, line[i]!];
        const q = (w: number): Vec3[] => [[a[0], a[1], w], [b[0], b[1], w], [b[0], FOOT, w], [a[0], a[1], w], [b[0], FOOT, w], [a[0], FOOT, w]];
        out.push(...q(z));
        back.push(...q(zi));
        under.push([a[0], a[1], z], [b[0], b[1], z], [b[0], b[1], zi], [a[0], a[1], z], [b[0], b[1], zi], [a[0], a[1], zi]);
      }
      m.facets("sill", out, [0, 0, s]);
      m.facets("underframe", back, [0, 0, -s]);
      m.facets("underframe", under, [0, -1, 0]);
    }
    block(m, "underframe", -5.9, 5.9, 1.045, 1.4, -1.385, 1.385);
    for (const e of [-1, 1]) block(m, "underframe", ...side(e, 5.9, 8.1), 1.16, 1.39, -1.4, 1.4);
  });
}

/** The lip all round, the roof between the cabs and the lower roof falling to the front over each of them. */
function roof(m: MeshBuilder): void {
  const ring = (xm: number, xc: number, zc: number, xw: number, zw: number): Ring => {
    const h: Array<[number, number]> = [[xw, zw], [xc, zc], [xm, 0], [xc, -zc], [xw, -zw]];
    return [...h, ...h.map(([x, z]): [number, number] => [-x, -z])];
  };
  m.scope("lip", () => {
    const foot = ring(LIP[0], LIP[1], 1.38, 7.38, W + 0.018), low = ring(LIP[0] - 0.005, LIP[1] - 0.005, 1.378, 7.38, W + 0.016), top = ring(7.865, 7.735, 1.352, 7.36, 1.435);
    m.cap("lipShade", foot, HEAD_Y, false);
    m.loft("lipEdge", foot, HEAD_Y, low, HEAD_Y + 0.022, false);
    m.loft("body", low, HEAD_Y + 0.022, top, EAVE, false);
  });
  const main = (k: number): Ring => [[1.435 - k, EAVE - 0.03 + k], [1.435 - k, EAVE], [1.25 - k, SHOULDER - k], [0.84 - k, CROWN - k], [-0.84 + k, CROWN - k], [-1.25 + k, SHOULDER - k], [-1.435 + k, EAVE], [-1.435 + k, EAVE - 0.03 + k]];
  m.scope("roof", () => m.sweep("roof", "x", main(0), -5.94, main(0), 5.94));
  m.scope("cab roof", () => {
    for (const e of [-1, 1]) {
      const x0 = CAB_ROOF, v = (x: number, y: number, z: number): Vec3 => [e * x, y, z];
      // the strip let in between the two levels
      m.sweep("roofSeam", "x", main(0.03), e * 5.92, main(0.04), e * 6.02, false);
      // the cab roof's own end over the strip
      m.facets("roofSeam", [v(x0, EAVE, -1.435), v(x0, 3.64, -1.25), v(x0, 3.682, -0.84), v(x0, 3.682, 0.84), v(x0, 3.64, 1.25), v(x0, EAVE, 1.435)].flatMap((p, i, all) => (i > 1 ? [all[0]!, all[i - 1]!, p] : [])), [-e, 0, 0]);
      for (const s of [-1, 1]) {
        const E0 = v(7.865, EAVE, 0), E1 = v(7.735, EAVE, s * 1.352), E2 = v(7.36, EAVE, s * 1.435), E3 = v(x0, EAVE, s * 1.435);
        const S0 = v(7.765, 3.59, 0), S1 = v(7.655, 3.588, s * 1.17), S2 = v(7.33, 3.598, s * 1.25), S3 = v(x0, 3.64, s * 1.25);
        const K0 = v(7.5, 3.632, 0), K1 = v(7.38, 3.632, s * 0.84), K3 = v(x0, 3.682, s * 0.84), K4 = v(x0, 3.682, 0);
        const q = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets("roof", [a, b, c, a, c, d], n);
        q(E0, E1, S1, S0, [e, 1, 0]);
        q(E1, E2, S2, S1, [e, 1, s]);
        q(E2, E3, S3, S2, [0, 1, s]);
        q(S0, S1, K1, K0, [0, 1, 0]);
        q(S2, S3, K3, K1, [0, 1, 0]);
        m.facets("roof", [S1, S2, K1], [0, 1, 0]);
        q(K0, K1, K3, K4, [0, 1, 0]);
        // a lifting eye at each corner
        block(m, "roofGear", ...side(e, 7.5, 7.58), 3.585, 3.67, s * 1.13 - 0.012, s * 1.13 + 0.012);
      }
    }
  });
  m.scope("roof joints", () => {
    const len = Math.hypot(SHOULDER - EAVE, 0.182);
    for (const s of [-1, 1]) {
      const at: Place = (x, t, d) => [x, EAVE + (SHOULDER - EAVE) * t + (0.182 / len) * d, s * (1.435 - 0.182 * t + ((SHOULDER - EAVE) / len) * d)];
      surfaceDecal(m, "roofSeam", at, [0, 1, s], [-4.9, -4.55, -3.1, -1.2, 1.2, 3.1, 4.55, 4.9].map((x) => rect(x - 0.012, 0.02, x + 0.012, 1)), 0.004);
      block(m, "roofSeam", -7.34, 7.34, EAVE - 0.012, EAVE + 0.008, ...side(s, 1.4, 1.44));
      // the gutter over each door
      for (const e of [-1, 1]) block(m, "body", ...side(e, 5.98, 6.82), HEAD_Y - 0.03, HEAD_Y - 0.008, ...side(s, W, W + 0.03));
    }
    // the conduit along the roof's right edge
    m.rod("roofGear", [-4.4, 3.69, 1.18], [3.9, 3.69, 1.18], 0.018, 4);
    for (const x of [-4.2, -2.6, -1, 0.6, 2.2, 3.7]) block(m, "roofGear", x - 0.03, x + 0.03, 3.64, 3.69, 1.15, 1.2);
  });
}

/** Words on a side centred at the reader's u, their foot at v. */
function word(m: MeshBuilder, mat: string, s: number, text: string, u: number, v: number, h: number, d: number, style: LetterStyle): void {
  const t = letters(text, u - wordWidth(text, h, style) / 2, v, h, false, style), at = readerSide(s);
  m.facets(mat, t.map(([a, b]) => at(a, b, d)), [0, 0, s]);
}

/** A stroke along a (u, v) polyline, `t` wide, as convex quads mitred at the joints. */
function strokeQuads(pts: ReadonlyArray<readonly [number, number]>, t: number): Ring[] {
  const n = pts.length;
  const normal = (a: readonly [number, number], b: readonly [number, number]): [number, number] => {
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
    return [-dy / l, dx / l];
  };
  const off = pts.map((p, i): [[number, number], [number, number]] => {
    const n0 = i > 0 ? normal(pts[i - 1]!, p) : normal(p, pts[i + 1]!), n1 = i < n - 1 ? normal(p, pts[i + 1]!) : n0;
    const mx = n0[0] + n1[0], my = n0[1] + n1[1], ml = Math.hypot(mx, my), k = t / 2 / Math.max(0.35, (mx * n1[0] + my * n1[1]) / ml);
    return [[p[0] + (mx / ml) * k, p[1] + (my / ml) * k], [p[0] - (mx / ml) * k, p[1] - (my / ml) * k]];
  });
  const quads: Ring[] = [];
  for (let i = 0; i + 1 < n; i++) quads.push([off[i]![1], off[i + 1]![1], off[i + 1]![0], off[i]![0]]);
  return quads;
}

/** NS's two arrows in a flat hexagon: one stroke and the same turned half round; 1.43 m wide, 0.58 m high, the free ends cut level (1770, 1768). */
export const LOGO = { u: 5.255, v: 2.885, w: 1.43, h: 0.575 } as const;
function nsLogo(m: MeshBuilder, s: number, u: number): void {
  const hw = LOGO.w / 2 - 0.06, hh = LOGO.h / 2;
  // from the upper left corner's tail to the lower right: traced on 1770's side
  const a: Array<[number, number]> = [[-0.44 * hw, -hh], [-hw, 0], [-0.44 * hw, hh - 0.05], [-0.1 * hw, hh - 0.05], [0.3 * hw, 0], [hw - 0.1, 0]];
  const b = a.map(([x, y]): [number, number] => [-x, -y]);
  const cut = (q: Ring[], y: number): Ring[] => {
    // the tail's square end drawn out along its edges to the sign's foot or head
    const [p, r, t, o] = q[0]!, to = (from: readonly number[], end: readonly number[]): [number, number] => [from[0]! + ((end[0]! - from[0]!) * (y - from[1]!)) / (end[1]! - from[1]!), y];
    return [[to(r!, p!), r!, t!, to(t!, o!)], ...q.slice(1)];
  };
  for (const [k, q] of [cut(strokeQuads(a, 0.1), -hh), cut(strokeQuads(b, 0.1), hh)].entries())
    surfaceDecal(m, "ink", readerSide(s), [0, 0, s], q.map((r) => r.map(([x, y]): [number, number] => [u + x, LOGO.v + y])), 0.005 + 0.003 * k);
}

function marks(m: MeshBuilder, s: number, p: Ns1700Paint): void {
  const at = readerSide(s), n: Vec3 = [0, 0, s];
  if (!p.db) {
    m.scope("ns logos", () => { for (const k of [-1, 1]) nsLogo(m, s, k * LOGO.u); });
    m.scope("side number", () => word(m, "ink", s, p.number, -3.62, 1.53, 0.5, 0.005, { weight: 0.145, width: 0.77, gap: 0.19 }));
    m.scope("uic number", () => word(m, "white", s, p.uic, -3.72, 1.215, 0.085, 0.005, { weight: 0.15, width: 0.62, gap: 0.17 }));
    m.scope("arms", () => {
      // the small arms at the grille's far end; the photograph does not show the town's name, a bar stands for it
      surfaceDecal(m, "ink", at, n, [[[4.0, 1.78], [4.08, 1.7], [4.16, 1.78], [4.16, 1.93], [4.0, 1.93]], rect(3.98, 1.95, 4.18, 2.02)], 0.005);
      surfaceDecal(m, "crestGold", at, n, [rect(4.025, 1.8, 4.135, 1.9)], 0.008);
      surfaceDecal(m, "ink", at, n, [rect(3.97, 1.62, 4.19, 1.65)], 0.005);
    });
  } else {
    m.scope("db emblem", () => {
      const w = 0.43, h = 0.31, y = 1.63, t = 0.028, r = (k: number): Ring => roundRect(-w / 2 + k * t, w / 2 - k * t, y + k * t, y + h - k * t, 0.05 - 0.014 * k, 2);
      surfaceDecal(m, "emblem", at, n, [r(0)], 0.004);
      surfaceDecal(m, "body", at, n, [r(1)], 0.007);
      surfaceDecal(m, "emblem", at, n, [r(2)], 0.01);
      word(m, "body", s, "DB", 0, y + 0.078, h - 0.156, 0.013, { weight: 0.22, width: 0.85, gap: 0.16 });
    });
    m.scope("uic number", () => word(m, "white", s, p.uic, 0, 1.235, 0.09, 0.005, { weight: 0.17, width: 0.8, gap: 0.2 }));
    m.scope("arms", () => {
      // Oldenzaal's arms in white lines
      const x0 = 4.045, x1 = 4.425, y0 = 1.63, y1 = 2.08, t = 0.016, xm = (x0 + x1) / 2;
      surfaceDecal(m, "white", at, n, [rect(x0, y1 - t, x1, y1), rect(x0, y0, x0 + t, y1 - t), rect(x1 - t, y0, x1, y1 - t), [[x0, y0 - 0.02], [xm, y0 - 0.045], [xm, y0 - 0.02], [x0, y0]], [[xm, y0 - 0.045], [x1, y0 - 0.02], [x1, y0], [xm, y0 - 0.02]]], 0.005);
      surfaceDecal(m, "white", at, n, [rect(xm - 0.04, y0, xm - 0.028, y1 - t), rect(xm + 0.028, y0, xm + 0.04, y1 - t), rect(x0 + t, 1.9, x1 - t, 1.912), rect(x0 + t, 1.83, x1 - t, 1.842), [[x0 + 0.03, 1.94], [x0 + 0.11, 1.94], [x0 + 0.12, 2.04], [x0 + 0.05, 2.05]]], 0.008);
      word(m, "white", s, "OLDENZAAL", xm, 1.485, 0.062, 0.005, { weight: 0.19, width: 0.8, gap: 0.2 });
    });
  }
  // the cabs' numbers, the brake table by the door at the reader's right, the jacking marks
  const cab1 = s * 6.33, ink = p.db ? "white" : "white";
  for (const [t, u] of [["1", cab1], ["2", -cab1]] as const) word(m, ink, s, t, u, p.db ? 1.59 : 1.355, p.db ? 0.1 : 0.05, 0.014, { weight: 0.2, width: 0.8, gap: 0.2 });
  m.scope("data", () => {
    const lines: Ring[] = [];
    for (const [a, b, y] of [[5.62, 5.72, 1.35], [5.77, 5.81, 1.36], [5.9, 5.97, 1.37], [5.9, 5.97, 1.33], [5.77, 5.81, 1.3], [5.9, 5.97, 1.29], [5.6, 5.97, 1.24]] as const) lines.push(rect(a, y, b, y + 0.018));
    for (const u of [-4.99, 4.99, -7.95, 7.95]) lines.push([[u - 0.035, 1.16], [u, 1.12], [u + 0.035, 1.16]]);
    surfaceDecal(m, "white", at, n, lines, 0.005);
  });
}

function wall(m: MeshBuilder, s: number, p: Ns1700Paint): void {
  const at = wallAt(s, W), n: Vec3 = [0, 0, s];
  if (p.cabField) m.scope("cab field", () => { for (const e of [-1, 1]) { const [a, b] = side(e, DOOR.x[1] + 0.06, NEZ.wallEnd + 0.012); surfaceDecal(m, "cabBand", at, n, [rect(a, SHELF, b, HEAD_Y)], 0.0035); } });
  m.scope("marks", () => marks(m, s, p));
  m.scope("grille", () => {
    const x = GRILLE.x, [y0, y1] = GRILLE.y, f = 0.045;
    surfacePanel(m, "grilleFrame", at, n, rect(-x, y0, x, y1), 0, 0.032);
    surfaceDecal(m, "louvre", at, n, [rect(-x + f, y0 + f, x - f, y1 - f)], 0.036);
    const ribs: Ring[] = [], k = 90, step = (2 * (x - f)) / k;
    for (let i = 0; i < k; i++) if (i % 15 !== 0) { const c = -x + f + step * i; ribs.push(rect(c - 0.02, y0 + f + 0.01, c + 0.02, y1 - f - 0.01)); }
    surfaceDecal(m, "slat", at, n, ribs, 0.041);
    const posts: Ring[] = [];
    for (let i = 1; i < 6; i++) { const c = -x + f + step * 15 * i; posts.push(rect(c - 0.011, y0 + f, c + 0.011, y1 - f)); }
    surfaceDecal(m, "grillePost", at, n, posts, 0.045);
  });
  for (const e of [-1, 1])
    m.scope(e > 0 ? "front door" : "rear door", () => {
      const span = (a: number, b: number): [number, number] => side(e, a, b);
      const { x, y, window: w } = DOOR, [a, b] = span(x[0], x[1]);
      // the door's gap, its upper corners rounded
      surfaceDecal(m, "groove", at, n, [roundRect(a, b, y[0], y[1], 0.07, 2)], 0.006);
      surfaceDecal(m, "body", at, n, [roundRect(a + 0.014, b - 0.014, y[0] + 0.014, y[1] - 0.014, 0.058, 2)], 0.01);
      const [wa, wb] = span(w[0], w[1]);
      surfacePanel(m, "rubber", at, n, roundRect(wa, wb, w[2], w[3], 0.04, 1), 0, 0.016);
      surfaceDecal(m, "glass", at, n, [roundRect(wa + 0.028, wb - 0.028, w[2] + 0.028, w[3] - 0.028, 0.03, 1)], 0.02);
      surfacePanel(m, "tread", at, n, rect(a + 0.03, FOOT - 0.012, b - 0.03, FOOT + 0.022), 0, 0.026);
      m.scope("step", () => {
        const [ha, hb] = span(6.24, 6.63);
        surfacePanel(m, "sillEdge", at, n, rect(ha, 1.14, hb, 1.335), 0, 0.012);
        surfaceDecal(m, "pocket", at, n, [rect(ha + 0.02, 1.185, hb - 0.02, 1.315)], 0.016);
        block(m, "tread", ha, hb, 1.15, 1.18, ...side(s, W, W + 0.06));
      });
      for (const v of [1.67, 2.25]) { block(m, p.rail, ...span(6.55, 6.69), v, v + 0.024, ...side(s, W, W + 0.045)); }
      // the long rails either side of the door, standing off the wall
      for (const u of [6.085, 6.735]) bentRod(m, p.rail, [[e * u, 1.15, s * W], [e * u, 1.21, s * (W + 0.05)], [e * u, 2.71, s * (W + 0.05)], [e * u, 2.775, s * W]], 0.018, 4);
      bentRod(m, p.rail, [[e * 6.86, 2.53, s * W], [e * 6.89, 2.53, s * (W + 0.045)], [e * 7.39, 2.53, s * (W + 0.045)], [e * 7.42, 2.53, s * W]], 0.015, 4);
      m.scope("side ledge", () => {
        block(m, "tread", ...span(6.94, 7.52), FOOT - 0.028, FOOT - 0.004, ...side(s, W, W + 0.065));
        for (const u of [7.03, 7.42]) { const r: Ring = [[s * W, FOOT - 0.11], [s * (W + 0.05), FOOT - 0.03], [s * W, FOOT - 0.03]]; m.sweep("sill", "x", r, e * u - 0.01, r, e * u + 0.01); }
      });
      // the cover on the sill's knee
      sweepZ(m, "sillEdge", [[e * 6.56, 1.06], [e * 6.86, 1.03], [e * 6.9, 0.9], [e * 6.6, 0.95]], side(s, W - 0.02, W + 0.022));
      for (const [u, v] of [[7.84, 0.93], [8.05, 0.93]] as const) surfaceDecal(m, "groove", at, n, [ngon(6, 0.022, 0, e * u, v)], 0.004);
    });
  m.scope("lifting eyes", () => {
    for (const u of [-7.71, -2.3, 2.3, 7.71]) {
      const y = 1.285;
      boss(m, "eyeRing", "z", ngon(10, 0.118, 0, u, y), s * W, s * (W + 0.026));
      surfaceDecal(m, "eyeCover", wallAt(s, W + 0.026), [0, 0, s], [ngon(10, 0.09, 0, u, y)], 0.004);
      surfaceDecal(m, "eyeRing", wallAt(s, W), [0, 0, s], [rect(u - 0.024, y - 0.155, u + 0.024, y - 0.1)], 0.006);
    }
  });
}

function headstock(m: MeshBuilder, e: number): void {
  const n: Vec3 = [e, 0, 0], at = faceAt(e, BEAM);
  surfaceDecal(m, "beam", at, n, [rect(-W, BEAM_Y, W, FOOT)], 0);
  const back = e * 8.05;
  m.facets("underframe", [[e * BEAM, BEAM_Y, -W], [e * BEAM, BEAM_Y, W], [back, BEAM_Y, W], [e * BEAM, BEAM_Y, -W], [back, BEAM_Y, W], [back, BEAM_Y, -W]], [0, -1, 0]);
  m.facets("underframe", [[back, BEAM_Y, -W + 0.06], [back, BEAM_Y, W - 0.06], [back, 1.2, W - 0.06], [back, BEAM_Y, -W + 0.06], [back, 1.2, W - 0.06], [back, 1.2, -W + 0.06]], [-e, 0, 0]);
}

/** Everything of the body but its two fronts. */
export function ns1700Body(m: MeshBuilder, p: Ns1700Paint): void {
  m.scope("shell", () => { shell(m, p); roof(m); });
  for (const s of [-1, 1]) m.scope(s > 0 ? "right side" : "left side", () => wall(m, s, p));
  for (const e of [-1, 1]) m.scope(e > 0 ? "front headstock" : "rear headstock", () => headstock(m, e));
}
