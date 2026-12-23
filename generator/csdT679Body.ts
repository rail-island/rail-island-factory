// The body of the CSD T 679.0 (csdT679.ts), measured through the solved cameras of eight photographs of
// the type (assets/csd-t679/SOURCES.md, "Measured on photographs"). What makes it: a round nose bowed
// forward under two big panes and two quarter panes that wrap the corners, the roof rolling over it like
// a forehead with one big headlight between louvred cheeks; the cream cab with a double orange stripe and
// one curved whisker coming to a point on the nose; the deep brown band between two ribbed steel rails;
// the long brown filter window, the tall radiator shutters beside the -X cab, the low domed roof.
// The vlakosimdb drawing is half a metre too tall over the waist: the eaves are at 3.31 m, not 3.9.
//
// Metres, +X forward, +Y up, +Z right, rail top at y = 0. S is the distance |x| from the middle.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block } from "./vehicleParts.ts";
import { lerpTable, rect, roundRect, surfaceDecal, surfacePanel, type Place } from "./czElectricKit.ts";
import { drawCabFace, type SeriesCabFace } from "./seriesCab.ts";
import type { CabNose, NoseQuery, Pt } from "./cabNose.ts";
import { letters, wordWidth } from "./letters.ts";

/** The nose's tip at the brown band, and how far behind it the cab's face meets the straight body. */
export const TIP = 8.65, JOIN = 1.4;
/** The body's foot, the rails' edges, the eaves and the crown. */
export const FOOT = 1.19, EAVES = 3.31, CROWN = 3.935;
export const RAIL_LOW = [1.195, 1.275] as const, RAIL_HIGH = [1.567, 1.655] as const;
/** The half width by height: sides leaning in 6 cm to the eaves, then the round roof. */
export const SECTION: Pt[] = [[FOOT, 1.5], [1.655, 1.5], [EAVES, 1.44], [3.45, 1.395], [3.58, 1.29], [3.71, 1.1], [3.82, 0.83], [3.9, 0.48], [CROWN, 0.17]];
export const half = (y: number): number => lerpTable(SECTION, y);
/** The nose's centre line: the height and the distance behind the tip. */
export const PROFILE: Pt[] = [
  [FOOT, 0.01], [1.275, 0], [1.655, 0], [1.96, 0.03], [2.24, 0.08], [2.63, 0.155], [3.285, 0.235], [EAVES + 0.03, 0.235], [3.45, 0.29], [3.58, 0.385],
  [3.71, 0.53], [3.82, 0.68], [3.9, 0.92], [CROWN, JOIN],
];
/** Where the cream cab ends behind the door, |x|. */
export const CAB_BACK = 6.41;
/** The side's orange up to here on the cab; the two stripes over it. */
const WAIST = 2.24;
const STRIPES = [[2.432, 2.464], [2.508, 2.54]] as const;
/** The whisker: the orange's upper edge across the nose, by distance from the centre line. */
const WHISKER: Pt[] = [[0, 1.965], [0.1, 1.972], [0.2, 2.01], [0.34, 2.075], [0.5, 2.125], [0.75, 2.185], [1.0, 2.22], [1.25, WAIST]];
const whisker = (lat: number): number => lerpTable(WHISKER, Math.abs(lat));

/** The windscreens (|z| from and to, foot and head); the quarter panes run from |z| 1.23 round to |x| 7.99. */
export const SCREEN = { z: [0.05, 1.115], y: [2.628, 3.262] } as const;
export const QUARTER = { z: 1.205, x: 7.97, y: [2.628, 3.262] } as const;
/** The side windows, the door, the filter window and the shutters; the last two by their own x (the shutters stand at the -X cab on both sides). */
export const CAB_WINDOW = { x: [7.303, 7.889], y: [2.601, 3.272] } as const;
export const DOOR = { x: [6.559, 7.182], y: [1.7, 3.285] } as const;
export const FILTER = { x: [-3.303, 3.914], y: [2.351, 3.248] } as const;
export const SHUTTERS = { x: [-6.278, -4.026], y: [1.91, 3.139] } as const;
/** The width of the thin rubber round every pane. */
const SEAL = 0.02;
/** The lamps at the ends of the brown band. */
export const LAMP = { z: 0.878, y: 1.417, r: 0.112 } as const;

const INK = { width: 0.6, weight: 0.17, gap: 0.17 };
const box = (w: number, h: number): Pt[] => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
const off = (n: CabNose, lat: number, y: number, o: number): Vec3 => {
  const f = n.frameAt(lat, y);
  return [f.p[0] + f.n[0] * o, f.p[1] + f.n[1] * o, f.p[2] + f.n[2] * o];
};
/** A bar along the skin at height y from lat a to b, on two short feet. */
function rail(m: MeshBuilder, n: CabNose, mat: string, a: number, b: number, y: number, o: number, r: number, k: number): void {
  for (let i = 0; i < k; i++) m.rod(mat, off(n, a + ((b - a) * i) / k, y, o), off(n, a + ((b - a) * (i + 1)) / k, y, o), r, 4, i === 0 || i === k - 1);
  for (const z of [a + 0.02, b - 0.02]) m.rod(mat, off(n, z, y, -0.01), off(n, z, y, o), r, 4, false);
}

/** The columns the nose's skin is cut at (`cols` below), so that what lies on it follows the same facets. */
const COLS = [3, 4] as const;
const US: number[] = [];
for (let i = 0; i <= COLS[0]; i++) US.push(i / COLS[0]);
for (let i = 1; i <= COLS[1]; i++) US.push(1 + i / COLS[1]);
US.push(3, 4);

/** The nose's painted skin starts under the upper rail; the brown band below is drawn with the rails. */
const SKIN_FOOT = 1.61;

/** A painted line y0 .. y1 round the cab, from |lat| `from` on the face back to the straight body. */
function line(m: MeshBuilder, n: CabNose, mat: string, y0: number, y1: number, from: number): void {
  for (const s of [-1, 1]) {
    const u0 = from > 0 ? n.uAt(from, (y0 + y1) / 2) : 0;
    const us = [u0];
    for (const u of US) if (u > u0 + 0.02) us.push(u);
    for (let i = 1; i < us.length; i++) {
      const at = (u: number, y: number): Vec3 => { const p = n.at(s * u, y).p, q = n.normal(s * u, y); return [p[0] + q[0] * 0.006, p[1] + q[1] * 0.006, p[2] + q[2] * 0.006]; };
      const [a, b, c, d] = [at(us[i - 1]!, y0), at(us[i]!, y0), at(us[i]!, y1), at(us[i - 1]!, y1)];
      m.facets(mat, [a, b, c, a, c, d], n.normal((s * (us[i - 1]! + us[i]!)) / 2, y0));
    }
  }
}

/** The ribbed steel rail round the cab, standing 2 cm off it, its groove dark. */
function band(m: MeshBuilder, n: CabNose, y0: number, y1: number): void {
  const us: number[] = [];
  for (let i = US.length - 1; i > 0; i--) us.push(-US[i]!);
  for (const u of US) us.push(u);
  const at = (u: number, y: number, o: number): Vec3 => {
    const p = n.at(u, y).p, q = n.normal(u, y), l = Math.hypot(q[0], q[2]);
    return [p[0] + (q[0] / l) * o, y, p[2] + (q[2] / l) * o];
  };
  const ym = (y0 + y1) / 2;
  for (let i = 1; i < us.length; i++) {
    const [a, b] = [us[i - 1]!, us[i]!], nn = n.normal((a + b) / 2, ym);
    const strip = (mat: string, ya: number, oa: number, yb: number, ob: number, normal: Vec3) => {
      const [p, q, r, s] = [at(a, ya, oa), at(b, ya, oa), at(b, yb, ob), at(a, yb, ob)];
      m.facets(mat, [p, q, r, p, r, s], normal);
    };
    strip("rail", y0, 0.02, y1, 0.02, nn);
    strip("railDark", ym - 0.008, 0.023, ym + 0.008, 0.023, nn);
    strip("rail", y1, -0.02, y1, 0.02, [0, 1, 0]);
    strip("rail", y0, -0.02, y0, 0.02, [0, -1, 0]);
  }
}

function fittings(m: MeshBuilder, n: CabNose, number: readonly [string, string]): void {
  m.scope("brown band", () => {
    for (let i = 1; i < US.length; i++)
      for (const s of [-1, 1]) {
        const [a, b] = [s * US[i - 1]!, s * US[i]!], [p, q, r, t] = [n.at(a, FOOT).p, n.at(b, FOOT).p, n.at(b, SKIN_FOOT).p, n.at(a, SKIN_FOOT).p];
        m.facets("brown", [p, q, r, p, r, t], n.normal((a + b) / 2, SKIN_FOOT));
        m.facets("under", [[n.s.e * (TIP - JOIN), FOOT, 0], p, q], [0, -1, 0]);
      }
  });
  m.scope("rails", () => {
    band(m, n, RAIL_LOW[0], RAIL_LOW[1]);
    band(m, n, RAIL_HIGH[0], RAIL_HIGH[1]);
  });
  // the cream's point below the waist: a thin sheet hanging from it, cut at the skin's own columns
  m.scope("whisker", () => {
    const [u0, u1] = [n.uAt(0, WAIST), n.uAt(1.24, WAIST)], lats: number[] = [0, 0.1, 0.2, 0.34, 0.5, 0.75, 1.0, 1.24];
    for (const u of US) if (u > u0 + 0.01 && u < u1 - 0.01) { const l = Math.abs(n.at(u, WAIST).p[2]); if (lats.every((q) => Math.abs(q - l) > 0.03)) lats.push(l); }
    lats.sort((a, b) => a - b);
    for (const s of [-1, 1])
      for (let i = 1; i < lats.length; i++) {
        const [a, b] = [lats[i - 1]!, lats[i]!], P = (l: number, y: number): Vec3 => off(n, s * l, y, 0.005);
        const [p, q, t, v] = [P(a, whisker(a)), P(b, whisker(b)), P(b, WAIST + 0.004), P(a, WAIST + 0.004)];
        m.facets("cream", [p, q, t, p, t, v], n.frameAt(s * (a + b) / 2, WAIST).n);
      }
  });
  m.scope("stripes", () => {
    for (const [a, b] of STRIPES) line(m, n, "orange", a, b, 0.29);
    line(m, n, "orange", EAVES - 0.012, EAVES + 0.012, 0);
  });
  m.scope("lamps", () => {
    for (const s of [-1, 1])
      m.scope(s < 0 ? "left lamp" : "right lamp", () => {
        // a short drum level off the curved band, its glass facing ahead
        const e = n.s.e, p = n.frameAt(s * LAMP.z, LAMP.y).p, x0 = Math.abs(p[0]) - 0.07, x1 = Math.abs(p[0]) + 0.1;
        const drum = (mat: string, r0: number, a: number, r1: number, b: number) => m.sweep(mat, "x", ngon(12, r0, 0, p[2], LAMP.y), e * a, ngon(12, r1, 0, p[2], LAMP.y), e * b, false);
        const disc = (mat: string, r: number, y: number, a: number) => surfaceDecal(m, mat, (z, v, d) => [e * (a + d), v, z], [e, 0, 0], [ngon(12, r, 0, p[2], y)], 0);
        m.scope("drum", () => drum("brown", LAMP.r + 0.012, x0, LAMP.r + 0.006, x1 - 0.02));
        m.scope("rim", () => { drum("lampRim", LAMP.r + 0.006, x1 - 0.02, LAMP.r - 0.004, x1); disc("lampRim", LAMP.r - 0.004, LAMP.y, x1); });
        m.scope("lens", () => disc("lampRibbed", LAMP.r - 0.016, LAMP.y, x1 + 0.004));
      });
  });
  m.scope("number", () => {
    const h = 0.112, k = 0.082, w0 = wordWidth(number[0], h, INK), w1 = wordWidth(number[1], k, INK), u = -(w0 + w1 + 0.02) / 2;
    n.decal("white", letters(number[0], u, 1.364, h, false, INK), 0.006);
    n.decal("white", letters(number[1], u + w0 + 0.02, 1.364, k, false, INK), 0.006);
  });
  // the cover plate over the whisker's point, with its small mark
  m.scope("cover", () => {
    n.plate("creamDark", 0, 2.36, box(0.225, 0.22), 0.012, 0.03);
    n.plate("cream", 0, 2.36, box(0.2, 0.195), 0.018, 0.02);
    n.plate("creamDark", 0, 2.485, box(0.27, 0.022), 0.035, 0.05);
    for (const s of [-1, 1]) n.decal("railDark", [[0, 2.33], [s * 0.045, 2.375], [s * 0.032, 2.383], [0, 2.33], [s * 0.032, 2.383], [0, 2.35]], 0.022);
  });
  m.scope("handrails", () => {
    for (const s of [-1, 1]) {
      const span = (a: number, b: number): Pt => (s > 0 ? [a, b] : [-b, -a]);
      const [a, b] = span(0.52, 1.0), [c, d] = span(0.5, 1.02);
      rail(m, n, "orange", a, b, 2.553, 0.05, 0.014, 2);
      rail(m, n, "orange", c, d, 1.715, 0.055, 0.014, 2);
    }
    // the long bar under the eaves
    rail(m, n, "orange", -1.12, 1.12, 3.33, 0.07, 0.015, 4);
    m.rod("orange", off(n, 0, 3.33, -0.01), off(n, 0, 3.33, 0.07), 0.013, 4, false);
  });
  // the cab side windows lie on the sides where they draw in: a square seal and pane, the half-dropped sash's rim
  for (const s of [-1, 1])
    m.scope(s < 0 ? "left cab window" : "right cab window", () => {
      const sheet = (mat: string, x0: number, x1: number, y0: number, y1: number, o: number) => {
        const N = 4, at = (x: number, y: number): Vec3 => {
          let [a, b] = [1, 4];
          for (let i = 0; i < 24; i++) { const u = (a + b) / 2; if (n.at(s * u, y).d < TIP - x) a = u; else b = u; }
          const p = n.at(s * a, y).p, q = n.normal(s * a, y);
          return [p[0] + q[0] * o, y, p[2] + q[2] * o];
        };
        for (let i = 0; i < N; i++) {
          const [xa, xb] = [x0 + ((x1 - x0) * i) / N, x0 + ((x1 - x0) * (i + 1)) / N], [p, q, t, v] = [at(xa, y0), at(xb, y0), at(xb, y1), at(xa, y1)];
          m.facets(mat, [p, q, t, p, t, v], [n.s.e * 0.1, 0, p[2]]);
        }
      };
      const [x0, x1] = CAB_WINDOW.x, [y0, y1] = CAB_WINDOW.y;
      m.scope("seal", () => sheet("rubber", x0 - SEAL, x1 + SEAL, y0 - SEAL, y1 + SEAL, 0.005));
      m.scope("glass", () => sheet("glass", x0, x1, y0, y1, 0.01));
      m.scope("bar", () => sheet("rail", x0, x1, 2.698, 2.724, 0.015));
    });
  m.scope("wipers", () => {
    for (const s of [-1, 1]) {
      m.rod("black", off(n, s * 1.16, 2.94, 0), off(n, s * 1.16, 2.94, 0.05), 0.022, 4);
      m.rod("black", off(n, s * 1.16, 2.94, 0.045), off(n, s * 0.88, 2.79, 0.035), 0.011, 4, false);
      m.rod("black", off(n, s * 1.02, 2.87, 0.028), off(n, s * 0.62, 2.655, 0.024), 0.013, 4);
    }
  });
}

/** Within the quarter pane, `g` larger all round: from |z| 1.232 on the nose round the corner to |x| 7.985, its corners cut round. */
function inQuarter(q: NoseQuery, g: number): boolean {
  const [y0, y1] = [QUARTER.y[0] - g, QUARTER.y[1] + g], r = 0.05 + g;
  if (q.y < y0 || q.y > y1) return false;
  const k = Math.max(0, r - Math.min(q.y - y0, y1 - q.y));
  const cut = r - Math.sqrt(Math.max(0, r * r - k * k));
  return Math.abs(q.lat) >= QUARTER.z - g + cut * 0.4 && q.d <= TIP - QUARTER.x + g - cut;
}

const ROWS = [SKIN_FOOT, 1.96, WAIST, SCREEN.y[0] - SEAL, SCREEN.y[0] + 0.05, SCREEN.y[1] - 0.05, SCREEN.y[1] + SEAL, EAVES + 0.03, 3.45, 3.58, 3.71, 3.82, 3.9, CROWN];
const face = (number: readonly [string, string]): SeriesCabFace => ({
  dJoin: JOIN,
  dSide: 1.3,
  profile: PROFILE,
  // the sides draw in from |x| 7.5: 5 cm at the cab window's front edge, 8 cm at the quarter pane's rear edge
  corner: [[FOOT, 0.42], [1.655, 0.42], [2.63, 0.36], [EAVES, 0.36], [3.58, 0.48], [3.82, 0.5], [CROWN, 0.1]],
  cornerDepth: [[FOOT, 0.98], [1.655, 0.98], [WAIST, 0.9], [2.63, 0.81], [EAVES, 0.75], [3.58, 0.6], [3.82, 0.45], [CROWN, 0.1]],
  bulge: [[FOOT, 0.17], [EAVES, 0.18], [3.82, 0.1], [CROWN, 0]],
  cols: [COLS[0], COLS[1], 1, 1],
  tolerance: 0.03,
  rows: ROWS,
  roofFrom: 9,
  wrap: true,
  panes: [],
  layers: [
    { mat: "cream", name: "cream", inside: (q) => q.y >= WAIST },
    ...[-1, 1].flatMap((s) => [SEAL, 0].map((g) => {
      const [y0, y1] = [SCREEN.y[0] - g, SCREEN.y[1] + g], r = 0.05 + g;
      const [z0, z1] = [SCREEN.z[0] - g, SCREEN.z[1] + g];
      return {
        mat: g ? "rubber" : "glass", name: `${s < 0 ? "left" : "right"} ${g ? "seal" : "pane"}`, where: { face: true, y: [y0, y1] as const },
        inside: (q: NoseQuery) => {
          const l = s * q.lat;
          if (Math.abs(q.u) > 2 || l < z0 || l > z1 || q.y < y0 || q.y > y1) return false;
          const a = Math.max(0, r - Math.min(l - z0, z1 - l)), b = Math.max(0, r - Math.min(q.y - y0, y1 - q.y));
          return a * a + b * b <= r * r;
        },
      };
    })),
    ...[-1, 1].flatMap((s) => [SEAL, 0].map((g) => ({
      mat: g ? "rubber" : "glass", name: `${s < 0 ? "left" : "right"} quarter ${g ? "seal" : "pane"}`, where: { y: [QUARTER.y[0] - g, QUARTER.y[1] + g] as const },
      inside: (q: NoseQuery) => s * q.lat > 0 && inQuarter(q, g),
    }))),
  ],
  fittings: (m, n) => fittings(m, n, number),
});

/** The headlight on the forehead: a barrel running out of the roof, a louvred cheek either side. */
function headlight(m: MeshBuilder, e: number): void {
  const Y = 3.735;
  const x = (mat: string, q0: Ring, a: number, q1: Ring, b: number) => m.sweep(mat, "x", q0, e * a, q1, e * b);
  m.scope("headlight", () => {
    m.scope("barrel", () => {
      x("cream", ngon(12, 0.15, 0, 0, Y + 0.02), 7.55, ngon(12, 0.182, 0, 0, Y), 8.4);
      x("creamDark", ngon(16, 0.196, 0, 0, Y), 8.4, ngon(16, 0.196, 0, 0, Y), 8.475);
    });
    m.scope("lens", () => {
      const disc = (mat: string, r0: number, d: number) => surfaceDecal(m, mat, (z, y, o) => [e * (8.475 + o), y, z], [e, 0, 0], [ngon(16, r0, 0, 0, Y)], d);
      disc("lampRim", 0.176, 0.004);
      disc("lampHead", 0.158, 0.008);
    });
    m.scope("cheeks", () => {
      const cheek = (w: number, h: number): Ring => [[-w, Y - h * 0.5], [-w + 0.05, Y - h], [w - 0.05, Y - h], [w, Y - h * 0.5], [w, Y + h * 0.5], [w - 0.05, Y + h], [-w + 0.05, Y + h], [-w, Y + h * 0.5]];
      x("cream", cheek(0.2, 0.1), 7.85, cheek(0.268, 0.135), 8.335);
      const slots: Ring[] = [];
      for (const s of [-1, 1]) for (let i = 0; i < 6; i++) slots.push(rect(s > 0 ? 0.188 : -0.262, Y - 0.1 + i * 0.036, s > 0 ? 0.262 : -0.188, Y - 0.084 + i * 0.036));
      surfaceDecal(m, "louvre", (z, y, d) => [e * (8.335 + d), y, z], [e, 0, 0], slots, 0.004);
    });
  });
  m.scope("horns", () => {
    block(m, "cream", e > 0 ? 7.4 : -7.46, e > 0 ? 7.46 : -7.4, 3.9, 4.16, -0.06, 0.06);
    m.rod("horn", [e * 7.43, 4.13, -0.13], [e * 7.43, 4.13, 0.13], 0.018, 5);
    for (const [z, a] of [[-0.1, 7.92], [0.1, 8.0]] as const) {
      m.sweep("horn", "x", ngon(8, 0.018, 0, z, 4.13), e * 7.4, ngon(8, 0.03, 0, z, 4.13), e * (a - 0.13), false);
      m.sweep("horn", "x", ngon(8, 0.03, 0, z, 4.13), e * (a - 0.13), ngon(8, 0.078, 0, z, 4.13), e * a, false);
      surfaceDecal(m, "horn", (w, y, d) => [e * (a + d), y, w], [e, 0, 0], [ngon(8, 0.078, 0, z, 4.13)], 0);
      surfaceDecal(m, "louvre", (w, y, d) => [e * (a + d), y, w], [e, 0, 0], [ngon(8, 0.058, 0, z, 4.13)], 0.004);
    }
  });
}

// --- the straight body ---------------------------------------------------------------

const wall = (s: number): Place => (x, y, d) => [x, y, s * (half(y) + d)];
/** The roof's outward direction at side s, height y: the section's own slope there. */
function roofNormal(s: number, y: number): Vec3 {
  const k = (half(y - 0.02) - half(y + 0.02)) / 0.04, l = Math.hypot(1, k);
  return [0, k / l, s / l];
}
const roofAt = (s: number): Place => (x, y, d) => {
  const n = roofNormal(s, y);
  return [x, y + n[1] * d, s * half(y) + n[2] * d];
};
const mirror = (e: number, a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);

function shell(m: MeshBuilder): void {
  const J = TIP - JOIN;
  const quad = (mat: string, s: number, a: number, b: number, y0: number, y1: number) => {
    const [w0, w1] = [s * half(y0), s * half(y1)], dy = y1 - y0, dz = half(y0) - half(y1);
    m.facets(mat, [[a, y0, w0], [b, y0, w0], [b, y1, w1], [a, y0, w0], [b, y1, w1], [a, y1, w1]], [0, dz / dy, s]);
  };
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right wall" : "left wall", () => {
      m.scope("brown band", () => { quad("brown", s, -J, J, FOOT, 1.655); });
      m.scope("orange", () => {
        quad("orange", s, -CAB_BACK, CAB_BACK, 1.655, EAVES);
        for (const e of [-1, 1]) { const [a, b] = mirror(e, CAB_BACK, J); quad("orange", s, a, b, 1.655, WAIST); }
      });
      m.scope("cream", () => { for (const e of [-1, 1]) { const [a, b] = mirror(e, CAB_BACK, J); quad("cream", s, a, b, WAIST, EAVES); } });
      m.scope("roof", () => { for (let i = 3; i < SECTION.length; i++) quad("cream", s, -J, J, SECTION[i - 1]![0], SECTION[i]![0]); });
      m.scope("stripes", () => {
        for (const e of [-1, 1]) { const [a, b] = mirror(e, CAB_BACK, J); surfaceDecal(m, "orange", wall(s), [0, 0, s], STRIPES.map(([p, q]) => rect(a, p, b, q)), 0.003); }
      });
      m.scope("gutter", () => surfacePanel(m, "orange", wall(s), [0, 0, s], rect(-J, EAVES - 0.012, J, EAVES + 0.012), -0.01, 0.018));
      m.scope("rails", () => {
        for (const [y0, y1] of [RAIL_LOW, RAIL_HIGH]) {
          const ym = (y0 + y1) / 2;
          surfacePanel(m, "rail", wall(s), [0, 0, s], rect(-J, y0, J, y1), -0.01, 0.02);
          surfaceDecal(m, "railDark", wall(s), [0, 0, s], [rect(-J, ym - 0.008, J, ym + 0.008)], 0.022);
        }
      });
    });
  m.scope("crown", () => { const w = SECTION[SECTION.length - 1]![1]; m.cap("cream", [[-J, -w], [-J, w], [J, w], [J, -w]], CROWN); });
  m.scope("floor", () => m.cap("under", [[-J, -1.5], [-J, 1.5], [J, 1.5], [J, -1.5]], FOOT, false));
}

/** Tells which ring point lies where on the round roof: the height over the half width w. */
const roofY = (w: number): number => {
  const a = Math.abs(w);
  for (let i = 1; i < SECTION.length; i++) {
    const [y0, w0] = SECTION[i - 1]!, [y1, w1] = SECTION[i]!;
    if (a <= w0 && a >= w1 && w0 > w1) return y0 + ((w0 - a) / (w0 - w1)) * (y1 - y0);
  }
  return CROWN;
};

function roof(m: MeshBuilder): void {
  m.scope("joints", () => {
    // the roof's sections meet under raised cover strips
    for (const x of [-6.41, -3.91, 3.383, 6.41])
      for (const s of [-1, 1])
        for (let i = 3; i < SECTION.length; i++) {
          const [a, b] = [SECTION[i - 1]!, SECTION[i]!], n: Vec3 = [0, (a[1] - b[1]) / (b[0] - a[0]), s];
          surfaceDecal(m, "creamDark", (u, y, d) => [u, y + d * 0.7, s * (half(y) + d * 0.7)], n, [rect(x - 0.02, a[0], x + 0.02, b[0])], 0.012);
        }
  });
  m.scope("skylights", () => {
    for (const s of [-1, 1])
      for (const [i, x] of [-2.655, -0.2, 2.46, 5.39].entries())
        m.scope(`${s > 0 ? "right" : "left"} skylight ${i + 1}`, () => {
          const n = roofNormal(s, 3.58);
          surfaceDecal(m, "creamDark", roofAt(s), n, [rect(x - 0.33, 3.45, x + 0.33, 3.58), rect(x - 0.33, 3.58, x + 0.33, 3.69)], 0.012);
          surfaceDecal(m, "skylight", roofAt(s), n, [rect(x - 0.285, 3.468, x + 0.285, 3.58), rect(x - 0.285, 3.58, x + 0.285, 3.672)], 0.018);
        });
  });
  // the two flat domes of the radiator fans over the shutters
  m.scope("fan covers", () => {
    for (const x of [-5.83, -4.68]) {
      const N = 16, ring: Array<[number, number]> = [];
      for (let i = 0; i < N; i++) { const a = (2 * Math.PI * i) / N; ring.push([x + 0.53 * Math.cos(a), 0.66 * Math.sin(a)]); }
      const top: Vec3[] = [];
      for (let i = 0; i < N; i++) {
        const [a, b] = [ring[i]!, ring[(i + 1) % N]!];
        const [ya, yb] = [roofY(a[1]), roofY(b[1])];
        top.push([x, CROWN + 0.055, 0], [a[0], ya + 0.05, a[1]], [b[0], yb + 0.05, b[1]]);
        m.facets("creamDark", [[a[0], ya - 0.03, a[1]], [b[0], yb - 0.03, b[1]], [b[0], yb + 0.05, b[1]], [a[0], ya - 0.03, a[1]], [b[0], yb + 0.05, b[1]], [a[0], ya + 0.05, a[1]]], [(a[0] + b[0]) / 2 - x, 0, (a[1] + b[1]) / 2]);
      }
      m.facets("cream", top, [0, 1, 0]);
    }
  });
  m.scope("hatches", () => {
    for (const [a, b] of [[-3.1, -1.35], [2.1, 3.2]] as const) block(m, "creamDark", a, b, 3.86, 3.965, -0.4, 0.4);
    block(m, "orange", 4.17, 4.65, 3.9, 4.01, -0.2, 0.2);
  });
  m.scope("lifting eyes", () => {
    for (const x of [-3.7, 3.65]) for (const z of [-0.45, 0.45]) block(m, "cream", x - 0.05, x + 0.05, 3.84, 3.965, z - 0.012, z + 0.012);
  });
  m.emit("smoke", [1.375, 4.23, 0.27], 0.18);
  m.scope("exhaust", () => {
    block(m, "exhaustRust", 1.13, 1.62, 3.86, 4.23, 0.05, 0.49);
    block(m, "louvre", 1.17, 1.58, 4.23, 4.234, 0.09, 0.45);
  });
}

/** A window in the straight wall: a dark seal and its glass. */
function pane(m: MeshBuilder, s: number, x0: number, x1: number, y0: number, y1: number, r: number, seal: string): void {
  m.scope("seal", () => surfacePanel(m, seal, wall(s), [0, 0, s], roundRect(x0, x1, y0, y1, r, 2), -0.01, 0.01));
  m.scope("glass", () => surfacePanel(m, "glass", wall(s), [0, 0, s], roundRect(x0 + SEAL, x1 - SEAL, y0 + SEAL, y1 - SEAL, Math.max(0.01, r - 0.02), 2), 0, 0.015));
}

/** One cab's side: the drop window, the door with the maker's badge, the long handrails. */
function cabSide(m: MeshBuilder, s: number, e: number): void {
  const at = wall(s), n: Vec3 = [0, 0, s];
  m.scope("door", () => {
    const [a, b] = mirror(e, DOOR.x[0], DOOR.x[1]), [y0, y1] = DOOR.y, t = 0.014;
    m.scope("joint", () => surfaceDecal(m, "rubber", at, n, [rect(a, y0, a + t, y1), rect(b - t, y0, b, y1), rect(a + t, y1 - t, b - t, y1), rect(a + t, y0, b - t, y0 + 0.02)], 0.006));
    m.scope("window", () => { const [p, q] = mirror(e, 6.655, 7.087); pane(m, s, p, q, 2.612, 3.232, 0.07, "rubber"); });
    m.scope("handle", () => { const h = e * 7.11; surfacePanel(m, "rail", at, n, rect(h - 0.05, 2.555, h + 0.05, 2.58), 0, 0.035); });
    m.scope("badge", () => {
      const x = e * 6.86, y = 2.36;
      const ring = (r: number): Ring => ngon(12, r, 0, x, y);
      surfacePanel(m, "badgeRed", at, n, ring(0.152), 0, 0.014);
      const rim: Ring[] = [], [o, i] = [ring(0.138), ring(0.122)];
      for (let k = 0; k < 12; k++) rim.push([o[k]!, o[(k + 1) % 12]!, i[(k + 1) % 12]!, i[k]!]);
      surfaceDecal(m, "white", at, n, rim, 0.017);
      const style = { width: 0.7, weight: 0.17, gap: 0.04 }, w = wordWidth("\u010CKD", 0.085, style);
      m.facets("white", letters("\u010CKD", x - (s * w) / 2, y - 0.05, 0.085, s < 0, style).map(([u, v]) => at(u, v, 0.017)), n);
    });
    m.scope("sill step", () => {
      const [p, q] = mirror(e, 6.65, 7.06);
      surfaceDecal(m, "louvre", at, n, [rect(p, 1.29, q, 1.41)], 0.004);
      surfacePanel(m, "brown", at, n, rect(p - 0.02, 1.279, q + 0.02, 1.293), 0, 0.02);
    });
  });
  m.scope("handrails", () => {
    for (const [x, y0, y1] of [[6.47, 1.13, 3.34], [7.24, 1.1, 3.0]] as const) {
      const p = (y: number): Vec3 => at(e * x, y, y < 1.7 ? 0.034 : 0.04);
      m.rod("cream", p(y0), p(1.66), 0.015, 4);
      m.rod("cream", p(1.66), p(y1), 0.015, 4, false);
      for (const y of [y0 + 0.13, y1 - 0.03]) m.rod("cream", at(e * x, y, -0.01), at(e * x, y, 0.04), 0.012, 4, false);
    }
  });
}

function machineRoom(m: MeshBuilder, s: number, number: readonly [string, string]): void {
  const at = wall(s), n: Vec3 = [0, 0, s];
  m.scope("filter window", () => {
    const [a, b] = FILTER.x, [y0, y1] = FILTER.y;
    m.scope("frame", () => surfacePanel(m, "rail", at, n, rect(a, y0, b, y1), -0.01, 0.022));
    m.scope("mesh", () => surfacePanel(m, "filterMesh", at, n, rect(a + 0.06, y0 + 0.055, b - 0.06, y1 - 0.055), 0.01, 0.026));
    m.scope("bars", () => surfaceDecal(m, "filterBar", at, n, [-2.16, -0.13, 1.9].map((x) => rect(x - 0.01, y0 + 0.055, x + 0.01, y1 - 0.055)), 0.029));
  });
  m.scope("shutters", () => {
    const [a, b] = SHUTTERS.x, [y0, y1] = SHUTTERS.y, mid = (a + b) / 2;
    m.scope("frame", () => surfacePanel(m, "rail", at, n, rect(a, y0, b, y1), -0.01, 0.03));
    for (const [name, p, q] of [["rear leaf", a + 0.07, mid - 0.045], ["front leaf", mid + 0.045, b - 0.07]] as const)
      m.scope(name, () => {
        surfaceDecal(m, "louvre", at, n, [rect(p, y0 + 0.05, q, y1 - 0.05)], 0.033);
        const N = 11, w = (q - p) / N;
        for (let i = 0; i < N; i++) {
          // each slat stands turned: a bright face toward the light, a dark gap behind it
          const x = p + i * w + 0.012, [u, v] = [at(x, y0 + 0.05, 0.032), at(x, y1 - 0.05, 0.032)], [f, g] = [at(x + w * 0.62, y0 + 0.05, 0.05), at(x + w * 0.62, y1 - 0.05, 0.05)];
          m.facets("slat", [u, f, g, u, g, v], n);
          const [k, l] = [at(x + w * 0.62, y0 + 0.05, 0.03), at(x + w * 0.62, y1 - 0.05, 0.03)];
          m.facets("slat", [f, k, l, f, l, g], [1, 0, 0]);
        }
      });
    m.scope("latches", () => { for (const y of [y0 + 0.03, y1 - 0.03]) surfacePanel(m, "railDark", at, n, rect(mid - 0.03, y - 0.03, mid + 0.03, y + 0.03), 0.02, 0.045); });
  });
  m.scope("number plate", () => {
    surfacePanel(m, "railDark", at, n, rect(-0.365, 1.84, 0.365, 2.115), -0.005, 0.014);
    surfacePanel(m, "plateLight", at, n, rect(-0.335, 1.868, 0.335, 2.087), 0.005, 0.02);
    const h = 0.155, k = 0.105, w0 = wordWidth(number[0], h, INK), w1 = wordWidth(number[1], k, INK), u = (w0 + w1 + 0.05) / 2;
    m.facets("black", letters(number[0], -s * u, 1.9, h, s < 0, INK).map(([x, y]) => at(x, y, 0.023)), n);
    m.facets("black", letters(number[1], -s * (u - w0 - 0.05), 1.9, k, s < 0, INK).map(([x, y]) => at(x, y, 0.023)), n);
  });
  m.scope("lettering", () => {
    const w = wordWidth("\u010CSD", 0.085, INK);
    m.facets("white", letters("\u010CSD", (-s * w) / 2, 2.185, 0.085, s < 0, INK).map(([x, y]) => at(x, y, 0.005)), n);
    // the small stencils on the brown band, as short lines
    surfaceDecal(m, "white", at, n, [rect(-0.1, 1.465, 0.1, 1.48), rect(-0.07, 1.345, 0.09, 1.36), rect(-4.62, 1.38, -4.2, 1.393), rect(4.2, 1.42, 4.6, 1.433), rect(-s * 7.38 - 0.09, 1.42, -s * 7.38 + 0.09, 1.433), rect(-s * 7.38 - 0.09, 1.36, -s * 7.38 + 0.09, 1.373)], 0.005);
    // the builder's plate stands beside the cab on the reader's left
    surfacePanel(m, "badgeRed", at, n, rect(-s * 5.72 - 0.13, 1.365, -s * 5.72 + 0.13, 1.51), 0, 0.012);
  });
  m.scope("jacking caps", () => {
    for (const x of [-4.8, 4.8]) { const q = ngon(10, 0.09, 0, x, 1.42); m.sweep("brown", "z", q, s * 1.5, q, s * 1.54, false); surfaceDecal(m, "brown", at, n, [q], 0.04); }
    for (const x of [-1.96, 2.08]) { const q = ngon(8, 0.042, 0, x, 1.777); surfacePanel(m, "railDark", at, n, q, 0, 0.012); }
  });
  m.scope("hooks", () => { for (const x of [6.02, 6.2, -3.6]) surfacePanel(m, "orange", at, n, rect(x - 0.012, 2.85, x + 0.012, 2.96), 0, 0.03); });
}

/** The ladder to the roof stands on the right side only, behind the +X cab, and bends over the eaves. */
function ladder(m: MeshBuilder): void {
  const p = (x: number, y: number): Vec3 => (y > EAVES ? roofAt(1)(x, y, 0.032) : wall(1)(x, y, 0.032));
  const run = [1.69, EAVES, 3.47, 3.62, 3.74];
  m.scope("ladder", () => {
    for (const x of [5.79, 6.28]) {
      for (let i = 1; i < run.length; i++) m.rod("orange", p(x, run[i - 1]!), p(x, run[i]!), 0.017, 4, i === 1);
      for (const y of [1.74, 3.0, 3.7]) { const q = p(x, y); m.rod("orange", [q[0], q[1] - (y > EAVES ? 0.05 : 0), q[2] - 0.05], q, 0.013, 4, false); }
    }
    for (const y of [1.85, 2.13, 2.41, 2.69, 2.97, 3.24, 3.47, 3.65]) m.rod("orange", p(5.79, y), p(6.28, y), 0.014, 4, false);
  });
}

export function csdT679Body(m: MeshBuilder, number: readonly [string, string]): void {
  m.scope("shell", () => shell(m));
  m.scope("roof", () => roof(m));
  const f = face(number);
  for (const e of [1, -1])
    m.scope(e > 0 ? "front cab" : "rear cab", () => {
      m.scope("nose", () => drawCabFace(m, f, e, TIP, SECTION, {
        // the whole skin orange, all else by the face's own layers
        sides: [[0, 0, "orange"]], face: [], roof: "cream", skirt: "under", S: 9, A: 0, number: "",
      }));
      headlight(m, e);
    });
  m.scope("sides", () => {
    for (const s of [1, -1])
      m.scope(s > 0 ? "right side" : "left side", () => {
        machineRoom(m, s, number);
        for (const e of [-1, 1]) m.scope(e > 0 ? "front end" : "rear end", () => cabSide(m, s, e));
      });
    ladder(m);
  });
}

