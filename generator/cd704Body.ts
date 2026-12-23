// The body of the CD 704 / T 238.0 (cd704.ts), measured on photographs instead of the
// 0.1 m native drawing (assets/cd-704/PHOTOS.md). Lengths from the square side view of
// 704 007-4 (its -Z side, 172 px/m at the frame's side, 7.50 m over the buffers), the
// faces from 704 007-4 and 704 006-6 (long end) and 704 518-0 and A 31 002 (short end):
//
// - hoods 6.1 m long, 2.1 m wide, 1.30..2.60 m, one height either side of the cab
// - long hood: four tall louvres 1.49..2.43 m, a low one, a split one by the cab; the end
//   carries one radiator grille 0.76 x 0.78 m, 0.17 m off the middle toward +Z
// - short hood: one louvre and the maker's roundel a side, two louvred doors in the end
// - both ends: white over red lamps in upright boxes 0.36 m wide, 1.30..1.87 m, standing
//   0.12 m proud, and a big round lamp on the hood's top edge
// - cab 0.12..2.00 m along, 2.8 m wide, panes 2.41..3.31 m, a small pane beside each hood,
//   under a sheet roof -0.27..2.37 m with sloping sides, 3.61 m high

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import type { Band } from "./cd163.ts";
import { onEnd, onSide, rect, roundRect, shell, surfaceDecal, surfacePanel, type Place } from "./czElectricKit.ts";
import { boxSpec, numberText, plate, type BoxSpec } from "./smallDieselKit.ts";

export const DECK = 1.3;
export const HOOD_END = 3.05, HOOD_W = 1.05, HOOD_TOP = 2.6;
/** The blue and yellow paint's edges. */
const LOW = 1.6, HIGH = 2.22;
const bands = (top: number): Band[] => [[DECK, LOW, "blue"], [LOW, HIGH, "yellow"], [HIGH, top, "blue"]];

export const HOOD: BoxSpec = { x0: -HOOD_END, x1: HOOD_END, hw: [[DECK, HOOD_W], [HOOD_TOP - 0.04, HOOD_W]], side: bands(HOOD_TOP), end: bands(HOOD_TOP), roof: "blue", chamfer: 0.04 };
export const CAB: BoxSpec = { x0: 0.12, x1: 2.0, hw: [[DECK, 1.4], [3.36, 1.4]], side: bands(3.4), end: bands(3.4), roof: "blue", chamfer: 0.05 };
export const ROOF = [-0.27, 2.37] as const;
/** The side panes, x from the front one back to the door's. */
export const SIDE_PANES: ReadonlyArray<readonly [number, number]> = [[0.25, 0.71], [0.88, 1.34], [1.4, 1.86]];
export const PANE_Y = [2.41, 3.31] as const;

const pair = (a: number, b: number): [number, number] => (a < b ? [a, b] : [b, a]);
/** A handrail along points, its knees closed by the rods' own ends. */
export function rail(m: MeshBuilder, pts: readonly Vec3[], r = 0.017, mat = "rail"): void {
  for (let i = 1; i < pts.length; i++) m.rod(mat, pts[i - 1]!, pts[i]!, r, 6);
}

/**
 * A pressed louvre on a surface: a dark field and across it slats that lean out to a
 * lower lip, so they catch the light as horizontal lines.
 */
function louvre(m: MeshBuilder, at: Place, n: Vec3, u0: number, u1: number, v0: number, v1: number, pitch = 0.064, mat = "slat"): void {
  surfaceDecal(m, "slot", at, n, [rect(u0, v0, u1, v1)], 0.004);
  const count = Math.max(2, Math.round((v1 - v0) / pitch)), p = (v1 - v0) / count;
  const face: Vec3[] = [], lip: Vec3[] = [], low: Vec3[] = [], high: Vec3[] = [];
  const quad = (out: Vec3[], a: Vec3, b: Vec3, d: Vec3, e: Vec3) => out.push(a, b, d, a, d, e);
  for (let i = 0; i < count; i++) {
    const y = v0 + i * p + p * 0.2, top = y + p * 0.62;
    quad(face, at(u0 + 0.012, y, 0.034), at(u1 - 0.012, y, 0.034), at(u1 - 0.012, top, 0.008), at(u0 + 0.012, top, 0.008));
    quad(lip, at(u0 + 0.012, y, 0.034), at(u1 - 0.012, y, 0.034), at(u1 - 0.012, y, 0.006), at(u0 + 0.012, y, 0.006));
    low.push(at(u0 + 0.012, y, 0.034), at(u0 + 0.012, y, 0.006), at(u0 + 0.012, top, 0.008));
    high.push(at(u1 - 0.012, y, 0.034), at(u1 - 0.012, y, 0.006), at(u1 - 0.012, top, 0.008));
  }
  const o = at(u0, v0, 0), p1 = at(u1, v0, 0);
  m.facets(mat, face, n);
  m.facets("slot", lip, [0, -1, 0]);
  m.facets(mat, low, [o[0] - p1[0], 0, o[2] - p1[2]]);
  m.facets(mat, high, [p1[0] - o[0], 0, p1[2] - o[2]]);
}

/** Hairline seams in a darker shade of the paint they cross: upright at `us` from v0 to v1. */
function seams(m: MeshBuilder, at: Place, n: Vec3, us: readonly number[], v0: number, v1: number, w = 0.012): void {
  const cut = (a: number, b: number): Ring[] => (Math.min(b, v1) - Math.max(a, v0) < 0.01 ? [] : us.map((u) => rect(u - w / 2, Math.max(a, v0), u + w / 2, Math.min(b, v1))));
  const blue = [...cut(0, LOW), ...cut(HIGH, 9)], yellow = cut(LOW, HIGH);
  if (blue.length) surfaceDecal(m, "blueSeam", at, n, blue, 0.003);
  if (yellow.length) surfaceDecal(m, "yellowSeam", at, n, yellow, 0.003);
}

/** A door's small bent handle, upright at u from v0 to v1. */
function handle(m: MeshBuilder, at: Place, u: number, v0: number, v1: number): void {
  m.rod("handle", at(u, v0, -0.005), at(u, v0 + 0.02, 0.036), 0.009, 5);
  m.rod("handle", at(u, v0 + 0.02, 0.036), at(u, v1 - 0.02, 0.036), 0.009, 5);
  m.rod("handle", at(u, v1 - 0.02, 0.036), at(u, v1, -0.005), 0.009, 5);
}

/** A pane in its narrow black rubber. */
function pane(m: MeshBuilder, at: Place, n: Vec3, u0: number, u1: number, v0: number, v1: number, r: number): void {
  const w = 0.028;
  m.scope("frame", () => surfacePanel(m, "gasket", at, n, roundRect(u0, u1, v0, v1, r), -0.01, 0.012));
  m.scope("glass", () => surfacePanel(m, "glass", at, n, roundRect(u0 + w, u1 - w, v0 + w, v1 - w, r - 0.015), -0.005, 0.018));
}

/** The maker's roundel: a red disc with a pale ring and the K in it. */
function roundel(m: MeshBuilder, at: Place, n: Vec3, u: number, v: number, dir: number): void {
  const disc = (r: number, d: number, mat: string) => surfaceDecal(m, mat, at, n, [ngon(20, r, 0, u, v)], d);
  disc(0.12, 0.004, "plateRed");
  disc(0.102, 0.007, "white");
  disc(0.084, 0.01, "plateRed");
  const q = (pts: Array<[number, number]>): Ring => pts.map(([a, b]): [number, number] => [u + dir * a, v + b]);
  surfaceDecal(m, "white", at, n, [
    q([[-0.04, -0.05], [-0.02, -0.05], [-0.02, 0.05], [-0.04, 0.05]]), q([[-0.018, -0.005], [0.03, 0.05], [0.055, 0.05], [0, -0.005]]), q([[-0.012, 0.01], [0.03, -0.05], [0.055, -0.05], [0.004, 0.022]]),
  ], 0.013);
}

function hoodSides(m: MeshBuilder): void {
  const hood = boxSpec(HOOD);
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right hood side" : "left hood side", () => {
      const at = onSide(hood, s), n: Vec3 = [0, 0, s];
      m.scope("louvres", () => {
        const [y0, y1] = [1.49, 2.43];
        for (const [i, [a, b]] of ([[-2.9, -2.58], [-2.48, -2.14], [-1.99, -1.66], [-1.59, -1.24]] as Array<[number, number]>).entries()) m.scope(`tall ${i + 1}`, () => louvre(m, at, n, a, b, y0, y1));
        m.scope("low", () => louvre(m, at, n, -1.03, -0.73, 1.72, 2.15));
        m.scope("split upper", () => louvre(m, at, n, -0.64, -0.3, 1.99, 2.4));
        m.scope("split lower", () => louvre(m, at, n, -0.64, -0.3, 1.47, 1.88));
        m.scope("short hood", () => louvre(m, at, n, 2.35, 2.7, 1.82, 2.28));
      });
      m.scope("doors", () => {
        seams(m, at, n, [-2.95, -2.53, -2.065, -1.625, -1.12, -0.685, 2.27, 2.98], 1.36, 2.5);
        for (const [x, y] of [[-2.53, 2.36], [-1.625, 2.36], [-0.72, 2.36], [2.34, 2.3], [-2.53, 1.38], [-1.625, 1.38], [2.34, 1.38]] as Array<[number, number]>) handle(m, at, x - 0.035, y, y + 0.13);
      });
      m.scope("roundel", () => roundel(m, at, n, 2.86, 2.06, s));
      m.scope("works plate", () => surfaceDecal(m, "plateRed", at, n, [rect(2.64, 1.44, 2.9, 1.55)], 0.005));
      // the frames where the hoods meet the cab stand a little proud of the doors
      m.scope("hood frames", () => {
        for (const [a, b] of [[-0.2, -0.08], [2.1, 2.22]] as const) {
          for (const [y0, y1, mat] of bands(HOOD_TOP - 0.05)) block(m, mat, a, b, y0, y1, ...side(s, HOOD_W - 0.02, HOOD_W + 0.05));
        }
      });
      m.scope("corner rails", () => {
        for (const e of [-1, 1]) rail(m, [[e * 2.99, 2.46, s * 1.04], [e * 2.99, 2.44, s * 1.1], [e * 2.99, 1.98, s * 1.1], [e * 2.99, 1.96, s * 1.04]], 0.014);
      });
    });
}

function hoodTop(m: MeshBuilder): void {
  // the lid with its thin drip edge
  m.scope("lid", () => {
    for (const [a, b] of [[-HOOD_END - 0.015, CAB.x0 - 0.004], [CAB.x1 + 0.004, HOOD_END + 0.015]] as const) block(m, "blue", a, b, HOOD_TOP - 0.04, HOOD_TOP, -HOOD_W - 0.015, HOOD_W + 0.015);
  });
  m.scope("hatches", () => {
    block(m, "blueDark", -2.7, -1.7, HOOD_TOP - 0.01, HOOD_TOP + 0.02, -0.6, 0.6);
    block(m, "blueDark", -1.45, -0.55, HOOD_TOP - 0.01, HOOD_TOP + 0.02, -0.5, 0.5);
    m.prism("blueDark", ngon(10, 0.1, 0, 2.45, 0.35), HOOD_TOP - 0.01, HOOD_TOP + 0.06);
  });
  m.scope("top rails", () => {
    const y = HOOD_TOP + 0.075, foot = HOOD_TOP - 0.02;
    for (const s of [-1, 1]) {
      const z = s * 0.99;
      for (const [a, b, posts] of [[-2.98, -0.02, [-2.0, -1.0]], [2.18, 2.98, []]] as Array<[number, number, number[]]>) {
        rail(m, [[a, foot, z], [a, y, z], [b, y, z], [b, foot, z]], 0.014);
        for (const x of posts) rail(m, [[x, foot, z], [x, y, z]], 0.012);
      }
      for (const e of [-1, 1]) rail(m, [[e * 3.0, foot, s * 0.2], [e * 3.0, y, s * 0.2], [e * 3.0, y, s * 0.94], [e * 3.0, foot, s * 0.94]], 0.014);
    }
  });
}

/** The box with the white lamp over the red one, beside the face on both ends. */
function lampBox(m: MeshBuilder, e: number, s: number): void {
  const X = (d: number) => e * (HOOD_END + d);
  const [z0, z1] = side(s, 0.69, HOOD_W + 0.005);
  m.scope("box", () => {
    block(m, "lampBox", ...pair(X(-0.01), X(0.115)), DECK, 1.88, z0, z1);
    surfaceDecal(m, "lampPlate", (u, v, d) => [X(0.115 + d), v, u], [e, 0, 0], [rect(z0 + 0.025, DECK + 0.03, z1 - 0.025, 1.855)], 0.004);
  });
  const z = s * 0.872;
  for (const [name, y, lens] of [["white", 1.735, "lampHead"], ["red", 1.455, "lampRed"]] as Array<[string, number, string]>)
    m.scope(name, () => {
      const rim = ngon(16, 0.13, 0, z, y), inner = ngon(16, 0.096, 0, z, y);
      m.sweep("lampRim", "x", e > 0 ? rim : inner, Math.min(X(0.11), X(0.165)), e > 0 ? inner : rim, Math.max(X(0.11), X(0.165)));
      m.sweep(lens, "x", inner, Math.min(X(0.15), X(0.174)), inner, Math.max(X(0.15), X(0.174)));
    });
}

function hoodEnds(m: MeshBuilder, number: string): void {
  const hood = boxSpec(HOOD);
  for (const e of [-1, 1])
    m.scope(e > 0 ? "front end" : "rear end", () => {
      const at = onEnd(hood, e), n: Vec3 = [e, 0, 0];
      // the reader's right on an end seen from outside: -Z ahead, +Z behind
      const flip = e > 0;
      if (e > 0) {
        m.scope("grille", () => { for (const z of [-0.26, 0.26]) louvre(m, at, n, z - 0.155, z + 0.155, 1.87, 2.33); });
        m.scope("doors", () => {
          seams(m, at, n, [-0.62, 0, 0.62], 1.36, 2.5);
          handle(m, at, -0.05, 2.36, 2.49);
          handle(m, at, 0.05, 1.38, 1.5);
        });
        m.scope("number", () => numberText(m, "white", at, n, number, 0.35, 2.43, 0.1, 0.006, flip));
      } else {
        m.scope("grille", () => {
          const [a, b, c, d] = [-0.21, 0.55, 1.46, 2.24];
          for (const q of [[a - 0.022, b + 0.022, c - 0.022, c], [a - 0.022, b + 0.022, d, d + 0.022], [a - 0.022, a, c, d], [b, b + 0.022, c, d]] as Array<[number, number, number, number]>) plate(m, "grilleRim", at, n, ...q, 0.03);
          louvre(m, at, n, a, b, c, d, 0.06, "slatGrille");
        });
        m.scope("hatches", () => {
          plate(m, "yellowSeam", at, n, -0.62, -0.46, 1.8, 1.96, 0.012);
          surfaceDecal(m, "slot", at, n, [rect(-0.6, 1.82, -0.48, 1.94), rect(-0.6, 1.4, -0.47, 1.54)], 0.016);
        });
        m.scope("number", () => numberText(m, "white", at, n, number, -0.52, 2.41, 0.15, 0.006, flip));
      }
      m.scope("lamps", () => { for (const s of [-1, 1]) m.scope(s > 0 ? "right" : "left", () => lampBox(m, e, s)); });
      m.scope("top lamp", () => {
        const X = (x: number) => e * x, y = HOOD_TOP + 0.13;
        block(m, "blueDark", ...pair(X(2.86), X(3.0)), HOOD_TOP - 0.01, HOOD_TOP + 0.04, -0.09, 0.09);
        const back = ngon(16, 0.075, 0, 0, y), wide = ngon(16, 0.135, 0, 0, y), lens = ngon(16, 0.108, 0, 0, y);
        const step = (mat: string, p: Ring, a: number, q: Ring, b: number) => (e > 0 ? m.sweep(mat, "x", p, a, q, b) : m.sweep(mat, "x", q, -b, p, -a));
        step("lampRim", back, 2.83, wide, 2.93);
        step("lampRim", wide, 2.93, wide, 3.03);
        step("lampHead", lens, 3.02, lens, 3.045);
      });
    });
}

function cab(m: MeshBuilder, number: string): void {
  const spec = boxSpec(CAB);
  m.scope("shell", () => shell(m, spec));
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right side" : "left side", () => {
      const at = onSide(spec, s), n: Vec3 = [0, 0, s];
      for (const [i, [a, b]] of SIDE_PANES.entries()) m.scope(`window ${i + 1}`, () => pane(m, at, n, a, b, PANE_Y[0], PANE_Y[1], 0.09));
      m.scope("door", () => {
        seams(m, at, n, [0.19, 0.785], 1.4, 3.34, 0.018);
        surfaceDecal(m, "blueSeam", at, n, [rect(0.199, 1.39, 0.776, 1.408), rect(0.199, 3.33, 0.776, 3.345)], 0.003);
        block(m, "handle", 0.66, 0.74, 2.17, 2.19, ...side(s, 1.4, 1.45));
        block(m, "lampPlate", 0.7, 0.735, 2.0, 2.2, ...side(s, 1.395, 1.415));
      });
      // the pressed ribs under the panes, broken by the number plate
      m.scope("ribs", () => {
        surfaceDecal(m, "yellowSeam", at, n, [2.13, 2.05, 1.97, 1.89].map((y) => rect(0.9, y, 1.88, y + 0.014)), 0.003);
        surfaceDecal(m, "blueSeam", at, n, [1.54, 1.47].map((y) => rect(0.9, y, 1.88, y + 0.014)), 0.003);
      });
      m.scope("number plate", () => {
        plate(m, "plateRed", at, n, 0.92, 1.82, 1.63, 1.85, 0.018);
        const [a, b, c, d] = [0.935, 1.805, 1.645, 1.835], w = 0.012;
        surfaceDecal(m, "white", at, n, [rect(a, c, b, c + w), rect(a, d - w, b, d), rect(a, c + w, a + w, d - w), rect(b - w, c + w, b, d - w)], 0.021);
        numberText(m, "white", at, n, number, 1.37, 1.74, 0.13, 0.022, s < 0);
      });
      m.scope("handrails", () => {
        for (const x of [0.155, 0.83]) rail(m, [[x, 1.44, s * 1.39], [x, 1.46, s * 1.46], [x, 2.9, s * 1.46], [x, 2.92, s * 1.39]], 0.015);
      });
    });
  for (const e of [-1, 1])
    m.scope(e > 0 ? "front windows" : "rear windows", () => {
      const at = onEnd(spec, e), n: Vec3 = [e, 0, 0];
      for (const s of [-1, 1])
        m.scope(s > 0 ? "right" : "left", () => {
          // behind the long hood the exhaust duct stands between the panes, a little toward +Z
          const [a, b] = e > 0 ? side(s, 0.06, 1.34) : s > 0 ? [0.24, 1.34] : [-1.34, -0.04];
          pane(m, at, n, a, b, 2.65, 3.31, 0.09);
          m.scope("corner pane", () => pane(m, at, n, ...side(s, 1.1, 1.345), 2.07, 2.5, 0.07));
          m.scope("wiper", () => {
            const top = at((a + b) / 2 - s * 0.05, 3.33, 0.05), foot = at((a + b) / 2 + 0.28, 2.82, 0.05);
            m.rod("lampPlate", top, foot, 0.009, 4);
            block(m, "lampPlate", ...pair(top[0], e * 0.02 + (e > 0 ? CAB.x1 : CAB.x0)), 3.315, 3.35, top[2] - 0.03, top[2] + 0.03);
          });
        });
    });
  m.scope("exhaust duct", () => {
    block(m, "blue", CAB.x0 - 0.14, CAB.x0 + 0.01, HOOD_TOP - 0.01, 3.5, -0.0, 0.2);
  });
}

function roof(m: MeshBuilder): void {
  const [x0, x1] = ROOF;
  const gable: Ring = [[-1.395, 3.36], [1.395, 3.36], [0.85, 3.567], [-0.85, 3.567]];
  m.scope("gables", () => m.sweep("blue", "x", gable, CAB.x0, gable, CAB.x1));
  m.scope("roof", () => {
    const top: Ring = [[-0.86, 3.57], [0.86, 3.57], [0.86, 3.61], [-0.86, 3.61]];
    m.sweep("roofBlue", "x", top, x0, top, x1);
    for (const s of [-1, 1]) {
      const slope: Ring = [[s * 0.86, 3.57], [s * 0.86, 3.61], [s * 1.48, 3.4], [s * 1.48, 3.345]];
      m.sweep("roofBlue", "x", slope, x0, slope, x1);
    }
  });
  m.scope("roof fittings", () => {
    m.scope("skylight", () => block(m, "blueDark", 0.85, 1.35, 3.6, 3.65, -0.3, 0.3));
    m.scope("seams", () => {
      for (const x of [0.55, 1.6]) block(m, "blueDark", x - 0.015, x + 0.015, 3.605, 3.625, -0.85, 0.85);
    });
    m.scope("exhaust", () => m.prism("exhaust", ngon(10, 0.065, 0, 0.04, 0.1), 3.6, 3.74));
    // a trumpet at each end, on opposite sides
    m.scope("horns", () => {
      for (const [e, z] of [[1, 0.74], [-1, -0.74]] as const) {
        const X = (d: number) => (e > 0 ? x1 : x0) + e * d;
        const small = ngon(8, 0.018, 0, z, 3.675), wide = ngon(8, 0.066, 0, z, 3.675);
        m.sweep("horn", "x", e > 0 ? small : wide, Math.min(X(-0.22), X(0.04)), e > 0 ? wide : small, Math.max(X(-0.22), X(0.04)));
        block(m, "horn", ...pair(X(-0.27), X(-0.2)), 3.605, 3.7, z - 0.03, z + 0.03);
      }
    });
  });
  m.emit("smoke", [0.04, 3.74, 0.1], 0.065);
}

export function cd704Body(m: MeshBuilder, number: string): void {
  m.scope("hood", () => shell(m, boxSpec(HOOD)));
  hoodSides(m);
  m.scope("hood top", () => hoodTop(m));
  hoodEnds(m, number);
  m.scope("cab", () => { cab(m, number); roof(m); });
}
