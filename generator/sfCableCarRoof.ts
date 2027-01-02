// The San Francisco cable cars' roofs (sfCableCar.ts): the thin lower roof bowed at its ends, the
// clerestory with its rows of lights under an arched overhanging roof, the low hoods by which the
// Powell cars 23-25 step down from it to the lower roof, the bells, marker lamps and name boards.
// No `node:` imports: it is bundled into the standalone JS models.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { onSide, rectTris, roofShell, type RoofStation } from "./horsecarParts.ts";
import { ampersand, CC, onWall, romanText, smallText, type Uv } from "./sfCableCarKit.ts";
import { block, side } from "./vehicleParts.ts";

const R = CC.roof, BOW = 0.17, POW = 5;
/** How high the lower roof stands over its eave in the middle. */
const RISE = 0.2;
/** The lower roof's top at half width z, away from its ends. */
const roofAt = (z: number): number => CC.eave + 0.03 + RISE * (1 - (z / R) ** 2);

/** The roof's edge in plan from x = 0 round the +X end, from the car's left to its right. */
function edgePath(xr: number): Uv[] {
  const ks = [-1, -0.94, -0.8, -0.5, 0, 0.5, 0.8, 0.94, 1];
  return [[0, -R], ...ks.map((k): Uv => [xr - BOW * Math.abs(k) ** POW, k * R]), [0, R]];
}

/** The roof edge's rise in the middle of its ends: the fascia's top follows it, so that no light shows between them. */
const LIP = RISE * 0.22;

/** A moulding under the roof's edge, `t` deep behind a face `off` proud of it: its face, underside and back; `lip` lets its top follow the edge. */
function moulding(m: MeshBuilder, mat: string, xr: number, y0: number, y1: number, off: number, t: number, lip: boolean): void {
  const p = edgePath(xr);
  const at = (i: number, d: number): Uv => {
    const a = p[Math.max(0, i - 1)]!, b = p[Math.min(p.length - 1, i + 1)]!;
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [p[i]![0] + ((b[1] - a[1]) / l) * d, p[i]![1] - ((b[0] - a[0]) / l) * d];
  };
  const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);
  const top = (i: number): number => (lip ? y1 + LIP * (1 - (p[i]![1] / R) ** 2) : y1);
  for (let i = 0; i + 1 < p.length; i++) {
    const a = at(i, off), b = at(i + 1, off), c = at(i + 1, off - t), d = at(i, off - t);
    const n: Vec3 = [b[1] - a[1], 0, -(b[0] - a[0])];
    quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], top(i + 1), b[1]], [a[0], top(i), a[1]], n);
    if (!lip) continue;
    quad([a[0], y0, a[1]], [b[0], y0, b[1]], [c[0], y0, c[1]], [d[0], y0, d[1]], [0, -1, 0]);
    quad([d[0], y0, d[1]], [c[0], y0, c[1]], [c[0], top(i + 1), c[1]], [d[0], top(i), d[1]], [-n[0], 0, -n[2]]);
  }
}

/** The lower roof over the whole car, its fascia `drop` deep with the pale drip line along its foot. */
export function lowerRoof(m: MeshBuilder, half: number, fascia: string, drop: number): void {
  const xr = half - 0.01;
  const front: RoofStation[] = [
    { x: xr - 1.0, eave: CC.eave, rise: RISE }, { x: xr - 0.6, bow: 0.03, eave: CC.eave, rise: RISE * 0.94 }, { x: xr - 0.3, bow: 0.1, eave: CC.eave, rise: RISE * 0.74 },
    { x: xr - 0.1, bow: 0.15, eave: CC.eave, rise: RISE * 0.45 }, { x: xr, bow: BOW, eave: CC.eave, rise: LIP },
  ];
  const both = [...front.map((s) => ({ ...s, x: -s.x, bow: -(s.bow ?? 0) })).reverse(), ...front];
  m.scope("lower roof", () => {
    roofShell(m, "ccRoof", "ccCeiling", both, R, 0.03, 10, POW);
    for (const e of [0, 1]) {
      const draw = (): void => {
        moulding(m, fascia, xr, CC.eave - drop, CC.eave + 0.006, -0.006, 0.03, true);
        moulding(m, "ccPole", xr, CC.eave - drop + 0.002, CC.eave - drop + 0.016, -0.003, 0, false);
      };
      if (e) m.turned(0, draw);
      else draw();
    }
  });
}

/** An arched shell between the sides at z = +-hw: y at z over the edge height. */
const camber = (z: number, hw: number, rise: number): number => rise * (1 - (z / hw) ** 2);

/** A cross wall standing in the lower roof's sheet, as triangles (u, v): from the roof's own curve up to the arch of `edge` and `rise` over hw, from -w to w. */
function gable(w: number, edge: number, rise: number, hw: number, n = 6): Uv[] {
  const lo = (u: number): number => roofAt(u) - 0.016, hi = (u: number): number => edge + camber(u, hw, rise);
  const out: Uv[] = [];
  for (let i = 0; i < n; i++) {
    const a = w * ((2 * i) / n - 1), b = w * ((2 * (i + 1)) / n - 1);
    out.push([a, lo(a)], [b, lo(b)], [b, hi(b)], [a, lo(a)], [b, hi(b)], [a, hi(a)]);
  }
  return out;
}

/**
 * The clerestory from wall to wall (x0, x1): two rows of lights along each side between its posts, the
 * ends' lights under the arch, its roof overhanging all round. `rounded` bows the roof's ends and lets them droop.
 */
export function clerestory(m: MeshBuilder, x0: number, x1: number, rounded: boolean): void {
  const H = CC.clereHalf, foot = roofAt(H) - 0.016, rise = CC.top - 0.03 - CC.clere, hw = CC.clereRoof;
  const wallTop = CC.clere + camber(H, hw, rise);
  m.scope("clerestory", () => {
    for (const s of [-1, 1]) {
      m.facets("ccFrame", [[x0, foot, s * H], [x1, foot, s * H], [x1, wallTop, s * H], [x0, foot, s * H], [x1, wallTop, s * H], [x0, wallTop, s * H]], [0, 0, s]);
      const n = Math.round((x1 - x0) / 0.46), p = (x1 - x0) / n;
      for (let i = 0; i < n; i++) {
        const a = x0 + i * p + 0.03, b = x0 + (i + 1) * p - 0.03;
        onSide(m, "ccClere", s, 0, H, [...rectTris(a, b, 2.885, CC.clere + 0.005), ...rectTris(a, b, 2.765, 2.865)].map(([x, y]): Uv => [s * x, y]), 0.004);
        // the post between two lights, proud of them
        if (i > 0) m.facets("ccFrame", [[a - 0.045, 2.74, s * (H + 0.006)], [a - 0.015, 2.74, s * (H + 0.006)], [a - 0.015, wallTop, s * (H + 0.006)], [a - 0.045, 2.74, s * (H + 0.006)], [a - 0.015, wallTop, s * (H + 0.006)], [a - 0.045, wallTop, s * (H + 0.006)]], [0, 0, s]);
      }
    }
    for (const e of [1, -1]) {
      const x = e > 0 ? x1 : x0;
      onWall(m, "ccFrame", x, e, gable(H, CC.clere, rise, hw), 0);
      // two lights either side of the middle post, their heads following the arch, over a transom's pair
      for (const q of [-1, 1]) {
        const at = (k: number, y: number): Uv => [q * k, y];
        const top = (k: number): number => CC.clere + camber(k, hw, rise) - 0.045;
        onWall(m, rounded ? "ccClere" : "ccPurple", x, e, [at(0.03, 2.88), at(0.28, 2.88), at(0.28, top(0.28)), at(0.03, 2.88), at(0.28, top(0.28)), at(0.03, top(0.03)), at(0.28, 2.88), at(0.52, 2.88), at(0.52, top(0.52)), at(0.28, 2.88), at(0.52, top(0.52)), at(0.28, top(0.28))], 0.004);
        if (!rounded) onWall(m, "ccClere", x, e, rectTris(Math.min(q * 0.03, q * 0.52), Math.max(q * 0.03, q * 0.52), 2.76, 2.855), 0.004);
      }
    }
    const over: RoofStation[] = rounded
      ? [{ x: x1 - 0.25, eave: CC.clere, rise }, { x: x1 + 0.12, bow: 0.1, eave: CC.clere - 0.004, rise: rise - 0.004 }, { x: x1 + 0.33, bow: 0.3, eave: CC.clere - 0.03, rise: rise - 0.03 }]
      : [{ x: x1 + 0.3, bow: 0.07, eave: CC.clere, rise }];
    const back: RoofStation[] = over.map((s) => ({ ...s, x: x0 + x1 - s.x, bow: -(s.bow ?? 0) })).reverse();
    roofShell(m, "ccRoof", "ccFrame", [...back, ...over], hw, 0.03, 10, 3);
  });
}

/** The low hood from the clerestory's end wall at xw to its own arched light at xh, as the Powell cars 23-25 carry one at each end. */
export function hoodedEnd(m: MeshBuilder, xw: number, xh: number): void {
  const e = Math.sign(xh - xw), hw = 0.56, base = roofAt(hw) - 0.035, rise = 0.2;
  m.scope(e > 0 ? "front hood" : "rear hood", () => {
    const far: RoofStation = { x: xh + e * 0.07, eave: base, rise }, near: RoofStation = { x: xw - e * 0.02, eave: base, rise: rise - 0.02 };
    roofShell(m, "ccRoof", "ccFrame", e > 0 ? [near, far] : [far, near], hw, 0.03, 10, 3);
    onWall(m, "ccFrame", xh, e, gable(hw - 0.06, base, rise, hw), 0);
    // the light under the arch, down to the lower roof's own curve
    const lo = (u: number): number => CC.eave + 0.04 + RISE * (1 - (u / R) ** 2), hi = (u: number): number => base + camber(u, hw, rise) - 0.022;
    const tris: Uv[] = [];
    for (let i = 0; i < 8; i++) {
      const a = -0.42 + 0.105 * i, b = a + 0.105;
      tris.push([a, lo(a)], [b, lo(b)], [b, hi(b)], [a, lo(a)], [b, hi(b)], [a, hi(a)]);
    }
    onWall(m, "ccPurple", xh, e, tris, 0.004);
  });
}

/** A roof bell: the domed gong on its stem at (x, z), its rim at y. */
export function roofBell(m: MeshBuilder, x: number, z: number, foot: number, y: number): void {
  m.scope("bell", () => {
    m.rod("black", [x, foot, z], [x, y + 0.02, z], 0.018, 5, false);
    const rings: ReadonlyArray<readonly [number, number]> = [[0.145, 0], [0.13, 0.035], [0.085, 0.075], [0.025, 0.09]];
    m.cap("ccBell", ngon(12, rings[0]![0], 0, x, z), y, false);
    for (let i = 0; i + 1 < rings.length; i++) {
      const [a, b] = [rings[i]!, rings[i + 1]!];
      m.loft("ccBell", ngon(12, a[0], 0, x, z), y + a[1], ngon(12, b[0], 0, x, z), y + b[1], i + 2 === rings.length);
    }
    m.prism("ccBell", ngon(5, 0.016, 0, x, z), y + 0.09, y + 0.12);
  });
}

/** The marker lamps on the roof's two corners at the +X end. */
export function cornerLamps(m: MeshBuilder, half: number, mat: string): void {
  m.scope("marker lamps", () => {
    for (const s of [-1, 1]) {
      const x = half - 0.3, z = s * 0.95;
      m.rod("black", [x, 2.57, z], [x, 2.645, z], 0.014, 4, false);
      m.loft(mat, ngon(6, 0.022, 0, x, z), 2.64, ngon(6, 0.036, 0, x, z), 2.665, false);
      m.loft(mat, ngon(6, 0.036, 0, x, z), 2.665, ngon(6, 0.014, 0, x, z), 2.7);
      m.cap(mat, ngon(6, 0.022, 0, x, z), 2.64, false);
    }
  });
}

/** The route board standing on each side of the Powell car's roof from its lamp box at x1 back to x0: POWELL & MASON Sts. */
export function routeBoards(m: MeshBuilder, x0: number, x1: number): void {
  m.scope("route boards", () => {
    for (const s of [-1, 1]) {
      const z = 0.87, y0 = 2.715, y1 = 2.965;
      block(m, "ccPanel", x0, x1, y0, y1, ...side(s, z - 0.035, z));
      onSide(m, "ccFrame", s, (x0 + x1) / 2, z, rectTris(-(x1 - x0) / 2 + 0.005, (x1 - x0) / 2 - 0.005, y0 + 0.005, y1 - 0.005, 0.013), 0.004);
      // the lamp box and the feet on the roof
      block(m, "ccFrame", x1, x1 + 0.17, y0 + 0.03, y1 - 0.02, ...side(s, z - 0.12, z + 0.02));
      for (const x of [x0 + 0.05, (x0 + x1) / 2, x1 + 0.08]) block(m, "ccFrame", x - 0.03, x + 0.03, roofAt(z) - 0.02, y0 + 0.035, ...side(s, z - 0.06, z - 0.01));
      const h = 0.13, y = y0 + 0.06, xc = (x0 + x1) / 2;
      onSide(m, "black", s, xc, z, romanText("POWELL", -1.03, y, h, 1.3, 0.18, 0.5), 0.005);
      onSide(m, "black", s, xc, z, ampersand(-0.14, y, h), 0.005);
      onSide(m, "black", s, xc, z, romanText("MASON", 0.61, y, h, 1.3, 0.18, 0.5), 0.005);
      onSide(m, "black", s, xc, z, smallText("STS.", 1.47, y, h * 0.86, 0.75, 0.17), 0.005);
    }
  });
}

/** The California car's letterboard along each eave, its stops in gold. */
export function letterboards(m: MeshBuilder, half: number, number: string): void {
  m.scope("letterboards", () => {
    for (const s of [-1, 1]) {
      const L = half - 0.18, z = R + 0.012;
      block(m, "ccBody", -L, L, CC.eave - 0.13, CC.eave + 0.045, ...side(s, R - 0.014, z));
      const y = CC.eave - 0.085, h = 0.085;
      onSide(m, "ccGold", s, 0, z, [...smallText(number, -3.05, y, h), ...smallText("MARKET ST. CHINATOWN", -1.55, y, h), ...smallText("NOB HILL", 0.15, y, h), ...smallText("& VAN NESS AVE.", 1.75, y, h)], 0.004);
    }
  });
}
