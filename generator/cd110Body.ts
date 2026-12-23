// The body of the Skoda centre-cab shunters (cd110.ts): two narrow hoods whose
// sides are louvred doors from end to end, the wider cabinets with their ramps,
// the tall blocks against the cab, and the cab with its recessed doors.
// The frame of reference, the turned halves and the measuring: cd110Parts.ts.
//
// Photographed (m, from the middle and over the rail):
// - hood 1.90 wide, to 6.12 at the top and 5.97 at the foot, 2.94 high, its end's
//   upper panel standing over the door by a lip at 2.50;
// - louvred doors of the hood at 2.46..2.95, 0.67 apart from 2.51 to 5.18; the
//   window beside them at 5.36..5.67 on the half's own side only;
// - cabinets to 5.13, their top at 2.41 falling from 3.80 to 1.88 at the end;
// - block 1.36..2.45, as high as the hood; cab 2.62 by 2.91, waist at 2.90,
//   roof 3.84..4.02; the door 0.70 wide, left of the middle.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { emblem, emblemWidth, type Band } from "./cd163.ts";
import { lerpTable, onEnd, onSide, rect, roundRect, shell, surfaceDecal, surfacePanel, type Place, type ShellSpec } from "./czElectricKit.ts";
import { DECK, grown, pipe, plateDigits, pt, roundPoly, sideNormal, sidePlace, triRings } from "./cd110Parts.ts";
import type { Cd110Livery } from "./cd110.ts";

export const HOOD_W = 0.95, HOOD_TOP = 2.94, WAIST = 2.9, EAVE = 3.84, ROOF = 4.02;
export const CAB_X = 1.31, CAB_W = 1.457;
export const HOOD_TIP: ReadonlyArray<readonly [number, number]> = [[1.33, 5.955], [2.49, 6.05], [2.51, 6.095], [HOOD_TOP, 6.12], [3, 6.1]];
/** The cab's upper walls lean in: half its length and half its width by height. */
export const CAB_TIP: ReadonlyArray<readonly [number, number]> = [[WAIST, CAB_X], [EAVE, 1.12]];
export const CAB_HW: ReadonlyArray<readonly [number, number]> = [[WAIST, CAB_W], [EAVE, 1.24]];

const materialAt = (bands: readonly Band[], y: number): string => {
  for (const b of bands) if (y < b[1]) return b[2];
  return bands[bands.length - 1]![2];
};

/** The hood's bands with the roof's colour from the walls' top up. */
const roofed = (l: Cd110Livery): Band[] => [...l.hood.map(([a, b, mat]): Band => [a, Math.min(b, HOOD_TOP), mat]), [HOOD_TOP, 3.1, l.hoodRoof]];

/** The hood at end s. */
export const hoodSpec = (s: number, l: Cd110Livery): ShellSpec => ({
  heights: [1.33, 2.49, 2.51, HOOD_TOP, 3],
  xc: s * 3,
  tip: (y) => lerpTable(HOOD_TIP, y) - 3,
  hw: (y) => (y <= HOOD_TOP ? HOOD_W : 0.5),
  endPlan: (y) => {
    const w = y <= HOOD_TOP ? HOOD_W : 0.5;
    return [[0, 0], [w - 0.1, 0], [w, 0.07]];
  },
  side: roofed(l), end: roofed(l), corner: "end", roof: l.hoodRoof, ends: [s],
});

/**
 * A louvre: the dark opening and its slats, painted strips just proud of it, so
 * the light edges and the dark gaps run level. `matAt` paints a slat by its
 * height (the paint runs over them).
 */
function louvre(m: MeshBuilder, at: Place, n: Vec3, u0: number, u1: number, y0: number, y1: number, matAt: (y: number) => string): void {
  surfaceDecal(m, "louvre", at, n, [rect(u0, y0, u1, y1)], 0.022);
  const count = Math.max(3, Math.round((y1 - y0) / 0.064)), pitch = (y1 - y0) / count;
  for (let i = 0; i < count; i++) {
    const foot = y0 + pitch * (i + 0.12);
    surfaceDecal(m, matAt(foot), at, n, [rect(u0 + 0.012, foot, u1 - 0.012, foot + pitch * 0.58)], 0.03);
  }
}

/** A sheet door standing off the wall by its thickness, with its dark joint, its two latches and a louvre in it. */
function door(m: MeshBuilder, at: Place, n: Vec3, u0: number, u1: number, y0: number, y1: number, l: Cd110Livery, bands: readonly Band[], grille: readonly [number, number, number, number], latch: number): void {
  surfaceDecal(m, "joint", at, n, [rect(u0 - 0.012, y0 - 0.012, u1 + 0.012, y1 + 0.012)], 0.004);
  const cuts = [y0, ...bands.map((b) => b[1]).filter((y) => y > y0 + 0.01 && y < y1 - 0.01), y1];
  for (let i = 1; i < cuts.length; i++) surfacePanel(m, materialAt(bands, (cuts[i - 1]! + cuts[i]!) / 2), at, n, rect(u0, cuts[i - 1]!, u1, cuts[i]!), -0.01, 0.016);
  louvre(m, at, n, grille[0], grille[1], grille[2], grille[3], (y) => l.slat ?? materialAt(bands, y));
  const lu = latch > 0 ? u1 - 0.03 : u0 + 0.03;
  surfaceDecal(m, "joint", at, n, [y0 + 0.06, y1 - 0.06].map((y) => rect(lu - 0.012, y - 0.035, lu + 0.012, y + 0.035)), 0.022);
}

/** Louvred doors of one hood side: k is +1 on the half's own side. */
function hoodSide(m: MeshBuilder, s: number, k: number, l: Cd110Livery): void {
  const sp = hoodSpec(s, l), n = sideNormal(s, k), upper = onSide(sp, s * k);
  // onSide works along x itself; here every outline is given along u
  const hoodAt: Place = (u, y, d) => upper(s * u, y, d);
  const low = sidePlace(s, k, 1.44), tall = sidePlace(s, k, 1.45);
  let i = 1;
  const next = (draw: () => void) => m.scope(`louvre ${i++}`, draw);
  for (const u of [2.52, 3.19, 3.86, 4.53])
    next(() => door(m, hoodAt, n, u, u + 0.63, 2.45, 2.915, l, l.hood, [u + 0.055, u + 0.575, 2.49, 2.88], -1));
  next(() => door(m, low, n, 2.5, 3.13, 1.54, 2.375, l, l.lower, [2.555, 3.075, 1.95, 2.33], 1));
  next(() => door(m, low, n, 3.155, 3.785, 1.54, 2.375, l, l.lower, [3.21, 3.73, 1.95, 2.33], -1));
  next(() => door(m, low, n, 3.85, 4.48, 1.54, 1.99, l, l.lower, [3.905, 4.41, 1.575, 1.95], 1));
  next(() => door(m, tall, n, 1.7, 2.39, 1.53, 2.895, l, l.lower, [1.765, 2.315, 1.565, 2.84], 1));
  if (k > 0) m.scope("hood window", () => {
    surfaceDecal(m, "joint", hoodAt, n, [rect(5.268, 2.478, 5.742, 2.852)], 0.004);
    surfacePanel(m, materialAt(l.hood, 2.6), hoodAt, n, rect(5.28, 2.49, 5.73, 2.84), -0.01, 0.02);
    surfacePanel(m, "rubber", hoodAt, n, roundRect(5.345, 5.685, 2.535, 2.805, 0.05, 1), 0.01, 0.03);
    m.scope("glass", () => surfaceDecal(m, "glassPale", hoodAt, n, [roundRect(5.37, 5.66, 2.56, 2.78, 0.04, 1)], 0.034));
  });
  if (k > 0 && l.endGrille) m.scope("end grille", () => door(m, hoodAt, n, 5.2, 5.82, 1.52, 2.43, l, l.hood, [5.235, 5.785, 1.55, 2.405], 1));
}

/** The hood's end: the upper panel with its lamps, the door with its bars, and the lower lamps. */
function hoodEnd(m: MeshBuilder, s: number, l: Cd110Livery): void {
  const sp = hoodSpec(s, l), face = onEnd(sp, s), n: Vec3 = [s, 0, 0];
  // outlines along w, the half's own side: the viewer's left is +w
  const at: Place = (w, y, d) => face(s * w, y, d);
  const top = materialAt(l.hood, 2.85);
  m.scope("lip", () => {
    surfacePanel(m, top, at, n, rect(-0.86, 2.905, 0.86, HOOD_TOP), -0.01, 0.022);
    surfacePanel(m, "ledge", at, n, rect(-0.78, 2.5, 0.78, 2.518), -0.02, 0.05);
  });
  m.scope("door", () => {
    // the two leaves' joints; the paint of the end runs over them
    surfaceDecal(m, "joint", at, n, [rect(-0.7, 1.52, -0.688, 2.485), rect(0.688, 1.52, 0.7, 2.485), rect(-0.007, 1.52, 0.007, 2.485), rect(-0.688, 1.508, 0.688, 1.52)], 0.004);
    for (const w of [-0.045, 0.045]) for (const y of [1.56, 2.38]) surfacePanel(m, "joint", at, n, rect(w - 0.01, y, w + 0.01, y + 0.08), -0.005, 0.03);
    for (const w of [-0.71, 0.71]) for (const y of [1.6, 2.36]) surfacePanel(m, "joint", at, n, rect(w - 0.018, y, w + 0.018, y + 0.07), -0.005, 0.022);
  });
  m.scope("headlamp", () => {
    surfaceDecal(m, "joint", at, n, [rect(-0.332, 2.528, 0.332, 2.898)], 0.003);
    const panel = l.lampPanel ?? top;
    surfacePanel(m, panel, at, n, rect(-0.32, 2.54, 0.32, 2.886), -0.01, 0.014);
    surfacePanel(m, "rubber", at, n, roundRect(-0.232, 0.232, 2.625, 2.87, 0.06), 0, 0.036);
    for (const w of [-0.096, 0.096]) {
      surfaceDecal(m, "lampRing", at, n, [ngon(14, 0.088, 0, w, 2.747)], 0.04);
      surfaceDecal(m, "lampHead", at, n, [ngon(14, 0.075, 0, w, 2.747)], 0.045);
    }
  });
  if (l.chevrons) m.scope("bars", () => {
    for (const [y0, y1, w0, w1] of l.chevrons!)
      surfaceDecal(m, "bars", at, n, [[[-w0, y0], [-0.009, y0], [-0.009, y1], [-w1, y1]], [[0.009, y0], [w0, y0], [w1, y1], [0.009, y1]]], 0.005);
  });
  m.scope("lamps", () => {
    // a plane of their own: the housings reach past the hood's chamfered corner
    const flat: Place = (w, y, d) => pt(s, lerpTable(HOOD_TIP, y) + d, y, w);
    for (const k of [1, -1])
      m.scope(k * s > 0 ? "right lamp" : "left lamp", () => {
        if (l.lamps === "pairs") {
          // two large lenses one over the other in dark rubber rings: white over red
          for (const [y, lens] of [[2, "lampHead"], [1.705, "lampTail"]] as const) {
            const w = k * 0.805;
            surfacePanel(m, "rubber", flat, n, ngon(12, 0.122, 0, w, y), -0.09, 0.04);
            surfaceDecal(m, "lampRing", flat, n, [ngon(12, 0.094, 0, w, y)], 0.044);
            surfaceDecal(m, lens, flat, n, [ngon(12, 0.081, 0, w, y)], 0.049);
          }
        } else {
          // one upright lamp in the corner: the clear half over the red one
          const w = k * 0.862, y0 = 1.6, y1 = 1.93;
          surfacePanel(m, "rubber", flat, n, roundRect(w - 0.072, w + 0.072, y0, y1, 0.065, 2), -0.09, 0.036);
          surfaceDecal(m, "lampLow", flat, n, [roundRect(w - 0.045, w + 0.045, 1.775, 1.895, 0.04)], 0.042);
          surfaceDecal(m, "lampLowTail", flat, n, [roundRect(w - 0.045, w + 0.045, 1.635, 1.755, 0.04)], 0.042);
        }
      });
    // the bent strip over the lamps that throws the rain aside
    for (const k of [1, -1]) {
      const y = l.lamps === "pairs" ? 2.145 : 1.965;
      pipe(m, s, materialAt(l.hood, y), 0.012, [[5.93 + (y - 1.33) * 0.08, y, k * 0.68], [5.93 + (y - 1.33) * 0.08, y, k * 0.86], [5.92 + (y - 1.33) * 0.08, y + 0.08, k * 0.93]], 4);
    }
  });
  m.scope("emblem", () => {
    // the viewer's left is +w, and u runs toward the reader's right as w falls
    const h = 0.2, w = emblemWidth(h);
    surfaceDecal(m, "logo", at, n, triRings(emblem(0.6 + w / 2, l.emblemY ?? 2.635, h, true)), 0.006);
  });
  if (l.signs) m.scope("signs", () => {
    // the high-voltage triangles on the door's leaves
    for (const w of [-0.25, 0.25]) surfaceDecal(m, "stepEdge", at, n, [[[w - 0.055, 2.3], [w + 0.055, 2.3], [w, 2.395]]], 0.006);
  });
  if (l.diode) m.scope("diode", () => {
    const u = l.diode!.w, y = l.diode!.y;
    surfaceDecal(m, "logo", at, n, [
      [[u - 0.006, y - 0.13], [u + 0.006, y - 0.13], [u + 0.006, y + 0.13], [u - 0.006, y + 0.13]],
      [[u - 0.075, y + 0.075], [u - 0.008, y + 0.075], [u - 0.008, y - 0.03]], [[u + 0.008, y - 0.03], [u + 0.008, y + 0.075], [u + 0.075, y + 0.075]],
      rect(u - 0.09, y - 0.06, u - 0.008, y - 0.04), rect(u + 0.008, y - 0.06, u + 0.09, y - 0.04), rect(u + 0.012, y - 0.005, u + 0.085, y + 0.013),
    ], 0.006);
  });
  // the footplates between the hood's foot and the lower deck
  m.scope("foot plates", () => {
    for (const k of [1, -1]) {
      const w0 = k > 0 ? 0.3 : -0.92, w1 = k > 0 ? 0.92 : -0.3;
      m.facets(l.footPlate ?? "deck", [pt(s, 5.975, 1.5, w0), pt(s, 5.975, 1.5, w1), pt(s, 6.16, 1.342, w1), pt(s, 5.975, 1.5, w0), pt(s, 6.16, 1.342, w1), pt(s, 6.16, 1.342, w0)], [s, 1, 0]);
      for (const w of [w0, w1]) m.facets(l.footPlate ?? "deck", [pt(s, 5.96, 1.5, w), pt(s, 5.96, 1.342, w), pt(s, 6.16, 1.342, w)], [0, 0, w === w0 ? -s : s]);
    }
  });
}

/** The full-width cabinet with its ramp, and the block against the cab, on side k. */
function cabinets(m: MeshBuilder, s: number, k: number, l: Cd110Livery): void {
  const n = sideNormal(s, k), W = 1.44, IN = HOOD_W - 0.02, U0 = 2.44, U1 = 3.8, U2 = 5.13, YT = 2.41, YE = 1.88;
  const rampAt = (u: number) => (u <= U1 ? YT : YT + ((YE - YT) * (u - U1)) / (U2 - U1));
  m.scope("cabinet", () => {
    // the side wall, band by band under the ramp
    let y0 = DECK - 0.01;
    for (const b of l.lower) {
      const y1 = Math.min(b[1], YT);
      if (y1 <= y0) continue;
      const reach = (y: number) => (y <= YE ? U2 : U1 + ((YT - y) * (U2 - U1)) / (YT - YE));
      const q: Vec3[] = [];
      const ys = y0 < YE && y1 > YE ? [y0, YE, y1] : [y0, y1];
      for (let i = 1; i < ys.length; i++) {
        const a = ys[i - 1]!, c = ys[i]!;
        q.push(pt(s, U0, a, k * W), pt(s, reach(a), a, k * W), pt(s, reach(c), c, k * W), pt(s, U0, a, k * W), pt(s, reach(c), c, k * W), pt(s, U0, c, k * W));
      }
      m.facets(b[2], q, n);
      // the end wall
      const e1 = Math.min(y1, YE);
      if (e1 > y0) m.facets(b[2], [pt(s, U2, y0, k * IN), pt(s, U2, y0, k * W), pt(s, U2, e1, k * W), pt(s, U2, y0, k * IN), pt(s, U2, e1, k * W), pt(s, U2, e1, k * IN)], [s, 0, 0]);
      y0 = y1;
    }
  });
  m.scope("ramp", () => {
    const over = W + 0.015;
    m.facets(l.ramp, [pt(s, U0, YT, k * IN), pt(s, U0, YT, k * over), pt(s, U1, YT, k * over), pt(s, U0, YT, k * IN), pt(s, U1, YT, k * over), pt(s, U1, YT, k * IN),
      pt(s, U1, YT, k * IN), pt(s, U1, YT, k * over), pt(s, U2, YE, k * over), pt(s, U1, YT, k * IN), pt(s, U2, YE, k * over), pt(s, U2, YE, k * IN)], [0, 1, 0]);
    // the plate's edge along the side, and four grip bars across
    const lip: Vec3[] = [];
    for (const [a, b] of [[U0, U1], [U1, U2]] as const) {
      const ya = rampAt(a), yb = rampAt(b);
      lip.push(pt(s, a, ya - 0.022, k * over), pt(s, b, yb - 0.022, k * over), pt(s, b, yb, k * over), pt(s, a, ya - 0.022, k * over), pt(s, b, yb, k * over), pt(s, a, ya, k * over));
    }
    m.facets(l.ramp, lip, n);
    // the overhang's underside
    const under: Vec3[] = [];
    for (const [a, b] of [[U0, U1], [U1, U2]] as const) {
      const ya = rampAt(a) - 0.022, yb = rampAt(b) - 0.022;
      under.push(pt(s, a, ya, k * W), pt(s, a, ya, k * over), pt(s, b, yb, k * over), pt(s, a, ya, k * W), pt(s, b, yb, k * over), pt(s, b, yb, k * W));
    }
    m.facets(l.ramp, under, [0, -1, 0]);
    m.facets(l.ramp, [pt(s, U2, YE - 0.022, k * W), pt(s, U2, YE - 0.022, k * over), pt(s, U2, YE, k * over), pt(s, U2, YE - 0.022, k * W), pt(s, U2, YE, k * over), pt(s, U2, YE, k * W)], [s, 0, 0]);
    if (l.rampGrips) for (const u of [3.95, 4.24, 4.53, 4.82]) gripBar(m, s, k, "slatPaint", u, rampAt(u), 0.952, W + 0.012);
    else {
      // the 111's one bolted cover in the smooth plate
      const y = (u: number) => rampAt(u) + 0.012;
      m.facets("joint", [pt(s, 4.13, y(4.13) - 0.006, k * 1.03), pt(s, 4.13, y(4.13) - 0.006, k * 1.38), pt(s, 4.72, y(4.72) - 0.006, k * 1.38), pt(s, 4.13, y(4.13) - 0.006, k * 1.03), pt(s, 4.72, y(4.72) - 0.006, k * 1.38), pt(s, 4.72, y(4.72) - 0.006, k * 1.03)], [0, 1, 0]);
      m.facets(l.ramp, [pt(s, 4.145, y(4.145), k * 1.045), pt(s, 4.145, y(4.145), k * 1.365), pt(s, 4.705, y(4.705), k * 1.365), pt(s, 4.145, y(4.145), k * 1.045), pt(s, 4.705, y(4.705), k * 1.365), pt(s, 4.705, y(4.705), k * 1.045)], [0, 1, 0]);
    }
  });
  // the maker's round badge under the ramp
  m.scope("badge", () => {
    const at = sidePlace(s, k, W);
    surfaceDecal(m, l.badge[0], at, n, [ngon(14, 0.085, 0, 4.82, 1.69)], 0.005);
    surfaceDecal(m, l.badge[1], at, n, [ngon(12, 0.068, 0, 4.82, 1.69)], 0.009);
  });
  m.scope("cab block", () => {
    const B = 1.45, V0 = 1.3, V1 = 2.45, T = HOOD_TOP;
    let y0 = DECK - 0.01;
    for (const b of l.lower) {
      const y1 = Math.min(b[1], T);
      if (y1 <= y0) continue;
      m.facets(b[2], [pt(s, V0, y0, k * B), pt(s, V1, y0, k * B), pt(s, V1, y1, k * B), pt(s, V0, y0, k * B), pt(s, V1, y1, k * B), pt(s, V0, y1, k * B)], n);
      const e0 = Math.max(y0, YT);
      if (y1 > e0) m.facets(b[2], [pt(s, V1, e0, k * IN), pt(s, V1, e0, k * B), pt(s, V1, y1, k * B), pt(s, V1, e0, k * IN), pt(s, V1, y1, k * B), pt(s, V1, y1, k * IN)], [s, 0, 0]);
      y0 = y1;
    }
    m.facets(l.hoodRoof, [pt(s, V0, T, 0), pt(s, V1, T, 0), pt(s, V1, T, k * B), pt(s, V0, T, 0), pt(s, V1, T, k * B), pt(s, V0, T, k * B)], [0, 1, 0]);
    // the dark joint against the cab, with its pipe
    surfaceDecal(m, "joint", sidePlace(s, k, B), n, [rect(1.315, DECK + 0.01, 1.355, T - 0.01)], 0.008);
    pipe(m, s, "joint", 0.014, [[1.4, DECK, k * 1.465], [1.4, 2.93, k * 1.465]], 5);
  });
}

/** A thin bar across the ramp. */
function gripBar(m: MeshBuilder, s: number, k: number, mat: string, u: number, y: number, w0: number, w1: number): void {
  const q: Ring = [[s * (u - 0.012), y + 0.002], [s * (u + 0.012), y - 0.008], [s * (u + 0.016), y + 0.014], [s * (u - 0.008), y + 0.024]];
  m.sweep(mat, "z", q, s * k * w0, q, s * k * w1);
}

/** What stands on the hood's roof: the handrails, the lifting eyes, the stubs over the end. */
function hoodTop(m: MeshBuilder, s: number, l: Cd110Livery): void {
  for (const k of [1, -1]) {
    const w = k * 0.78;
    m.scope("rail", () => pipe(m, s, l.topRail, 0.013, [[3.45, 2.95, w], [3.47, 3.06, w], [4.38, 3.06, w], [4.4, 2.95, w]], 5));
    for (const u of [2.62, 5.05]) m.scope("eye", () => pipe(m, s, l.topRail, 0.012, [[u - 0.05, 2.95, w], [u, 3.04, w], [u + 0.05, 2.95, w]], 4));
  }
  for (const w of [-0.7, 0, 0.7])
    m.scope("stub", () => {
      const y = w === 0 ? 2.99 : 2.95;
      m.prism(l.topRail, ngon(6, 0.014, 0, s * 6, s * w), y - 0.02, y + 0.05);
      m.prism(l.topRail, ngon(6, 0.035, 0, s * 6, s * w), y + 0.05, y + 0.065);
    });
  if (l.hoodBox && s > 0) m.scope("roof cover", () => {
    // the 210's sloped cover over the hood nearest the breaker
    const ring = (u0: number, u1: number, w: number): Ring => [[s * u0, -w], [s * u0, w], [s * u1, w], [s * u1, -w]];
    m.loft("ramp", ring(1.7, 4.25, 0.62), 2.93, ring(1.95, 4.0, 0.45), 3.22);
  });
}

export function hood(m: MeshBuilder, s: number, l: Cd110Livery): void {
  m.scope("hood", () => shell(m, hoodSpec(s, l)));
  m.scope("hood end", () => hoodEnd(m, s, l));
  for (const k of [1, -1]) {
    m.scope(k * s > 0 ? "right cabinets" : "left cabinets", () => cabinets(m, s, k, l));
    m.scope(k * s > 0 ? "right louvres" : "left louvres", () => hoodSide(m, s, k, l));
  }
  m.scope("hood top", () => hoodTop(m, s, l));
}

// ---------------------------------------------------------------------------
// The cab

/** The recess of the door on each side: its span and the plane its door stands in. */
const REC0 = -0.76, REC1 = -0.06, REC_Y = 1.97, DOOR_W = 1.24;

function cabSide(m: MeshBuilder, s: number, l: Cd110Livery): void {
  const n: Vec3 = [0, 0, s];
  const hw = (y: number) => lerpTable(CAB_HW, y);
  const at: Place = (u, y, d) => pt(s, u, y, hw(y) + d), doorAt = sidePlace(s, 1, DOOR_W);
  const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, dir: Vec3) => m.facets(mat, [a, b, c, a, c, d], dir);
  m.scope("wall", () => {
    let y0 = DECK;
    for (const b of l.lower) {
      const y1 = Math.min(b[1], WAIST);
      if (y1 <= y0) continue;
      quad(b[2], at(-CAB_X, y0, 0), at(REC0, y0, 0), at(REC0, y1, 0), at(-CAB_X, y1, 0), n);
      quad(b[2], at(REC1, y0, 0), at(CAB_X, y0, 0), at(CAB_X, y1, 0), at(REC1, y1, 0), n);
      const under = Math.min(y1, REC_Y);
      if (under > y0) quad(b[2], at(REC0, y0, 0), at(REC1, y0, 0), at(REC1, under, 0), at(REC0, under, 0), n);
      const z0 = Math.max(y0, REC_Y);
      if (y1 > z0) {
        quad(b[2], doorAt(REC0, z0, 0), doorAt(REC1, z0, 0), doorAt(REC1, y1, 0), doorAt(REC0, y1, 0), n);
        quad(b[2], doorAt(REC0, z0, 0), at(REC0, z0, 0), at(REC0, y1, 0), doorAt(REC0, y1, 0), [s, 0, 0]);
        quad(b[2], doorAt(REC1, z0, 0), at(REC1, z0, 0), at(REC1, y1, 0), doorAt(REC1, y1, 0), [-s, 0, 0]);
      }
      y0 = y1;
    }
    const tip = lerpTable(CAB_TIP, EAVE);
    quad(l.cabTop, at(-CAB_X, WAIST, 0), at(REC0, WAIST, 0), at(REC0, EAVE, 0), at(-tip, EAVE, 0), n);
    quad(l.cabTop, at(REC1, WAIST, 0), at(CAB_X, WAIST, 0), at(tip, EAVE, 0), at(REC1, EAVE, 0), n);
    quad(l.cabTop, doorAt(REC0, WAIST, 0), doorAt(REC1, WAIST, 0), doorAt(REC1, EAVE, 0), doorAt(REC0, EAVE, 0), n);
    m.facets(l.cabTop, [doorAt(REC0, WAIST, 0), at(REC0, WAIST, 0), doorAt(REC0, EAVE, 0)], [s, 0, 0]);
    m.facets(l.cabTop, [doorAt(REC1, WAIST, 0), at(REC1, WAIST, 0), doorAt(REC1, EAVE, 0)], [-s, 0, 0]);
    quad("joint", pt(s, REC0, REC_Y, DOOR_W), pt(s, REC1, REC_Y, DOOR_W), pt(s, REC1, REC_Y, CAB_W), pt(s, REC0, REC_Y, CAB_W), [0, 1, 0]);
  });
  const pane = (i: number, place: Place, q: Ring, frame: string) =>
    m.scope(`window ${i}`, () => {
      const o = roundPoly(q, 0.07, 1);
      surfacePanel(m, frame, place, n, roundPoly(grown(q, 0.028), 0.085, 1), -0.01, 0.012);
      m.scope("glass", () => surfaceDecal(m, "glass", place, n, [o], 0.018));
    });
  m.scope("windows", () => {
    // the sloped light behind the door, the door's own, and the sliding pair
    pane(1, at, [[-1.18, 3.01], [-0.85, 3.01], [-0.8, 3.76], [-1.04, 3.76]], "rubber");
    pane(2, doorAt, [[-0.6, 3.0], [-0.24, 3.0], [-0.24, 3.72], [-0.6, 3.72]], "rubber");
    pane(3, at, [[0.06, 3.01], [0.56, 3.01], [0.56, 3.76], [0.1, 3.76]], "rubber");
    pane(4, at, [[0.64, 3.01], [1.19, 3.01], [1.05, 3.76], [0.64, 3.76]], "rubber");
  });
  m.scope("door", () => {
    // the panel's joint round the recess and the ledge over the lower grilles
    surfaceDecal(m, "joint", doorAt, n, [rect(REC0 + 0.045, REC_Y + 0.02, REC0 + 0.057, 3.8), rect(REC1 - 0.057, REC_Y + 0.02, REC1 - 0.045, 3.8)], 0.004);
    for (const u of [REC0 - 0.04, REC1 - 0.06])
      pipe(m, s, l.grab, 0.018, [[u, 1.56, 1.475], [u, 1.62, 1.53], [u, 2.72, 1.53], [u + 0.03, 2.9, 1.475]], 6);
    surfacePanel(m, "joint", doorAt, n, rect(-0.2, 2.62, -0.12, 2.65), -0.005, 0.03);
  });
  m.scope("skirt", () => {
    for (const [a, b] of [[-1.3, REC0], [REC1, 1.3]] as const) surfacePanel(m, "joint", at, n, rect(a, 1.905, b, 1.925), -0.01, 0.016);
    for (const [a, b] of [[-1.17, -0.92], [0.08, 0.62], [0.72, 1.24]] as const) louvre(m, at, n, a, b, 1.57, 1.8, (y) => l.slat ?? materialAt(l.lower, y));
    // the foothold in the wall under the door
    surfaceDecal(m, "slot", at, n, [roundRect(-0.69, -0.29, 1.6, 1.71, 0.03)], 0.004);
    surfacePanel(m, l.tread, at, n, rect(-0.7, 1.58, -0.28, 1.605), -0.01, 0.045);
  });
  if (!l.frameMarks) m.scope("emblem", () => {
    const h = 0.21, w = emblemWidth(h);
    surfaceDecal(m, "logo", at, n, triRings(emblem(0.5 - w / 2, 2.5, h, false)), 0.006);
  });
  if (l.sidePlate) m.scope("number plate", () => {
    const [mat, rim] = l.sidePlate!;
    surfacePanel(m, rim, at, n, rect(0.05, 2.215, 0.95, 2.425), -0.01, 0.016);
    surfacePanel(m, mat, at, n, rect(0.065, 2.23, 0.935, 2.41), 0, 0.022);
    plateDigits(m, at, n, l.plateText ?? l.number, 0.5, 2.32, 0.125, 0.78, 0.026, false);
  });
}

function cabEnd(m: MeshBuilder, s: number, l: Cd110Livery): void {
  const n: Vec3 = [s, 0, 0], tip = (y: number) => lerpTable(CAB_TIP, y);
  const at: Place = (w, y, d) => pt(s, tip(y) + d, y, w);
  const w0 = CAB_W, w1 = lerpTable(CAB_HW, EAVE);
  m.scope("wall", () => m.facets(l.cabTop, [at(-w0, WAIST, 0), at(w0, WAIST, 0), at(w1, EAVE, 0), at(-w0, WAIST, 0), at(w1, EAVE, 0), at(-w1, EAVE, 0)], n));
  for (const k of [1, -1])
    m.scope(k * s > 0 ? "right" : "left", () => {
      const q: Ring = k > 0 ? [[0.1, 3.075], [1.34, 3.075], [1.16, 3.8], [0.06, 3.8]] : [[-1.34, 3.075], [-0.1, 3.075], [-0.06, 3.8], [-1.16, 3.8]];
      surfacePanel(m, "rubber", at, n, roundPoly(grown(q, 0.028), 0.12, 2), -0.01, 0.014);
      m.scope("glass", () => surfaceDecal(m, "glass", at, n, [roundPoly(q, 0.1, 2)], 0.02));
      m.scope("wiper", () => pipe(m, s, "rubber", 0.009, [[tip(3.82) + 0.04, 3.82, k * 0.62], [tip(3.38) + 0.035, 3.38, k * 0.3 + 0.02]], 4));
    });
}

/** The roof plate: bent down along the sides, straight out over the windscreens. */
function cabRoof(m: MeshBuilder, l: Cd110Livery): void {
  const low = 1.35, high = 1.12;
  for (const s of [1, -1]) {
    const reach = s > 0 ? l.visor : 1.33, foot = 1.125, by = EAVE - 0.005;
    const a = pt(s, foot, by, low), b = pt(s, reach, ROOF, high), c = pt(s, reach, ROOF, -high), d = pt(s, foot, by, -low);
    m.scope(s > 0 ? "front visor" : "rear visor", () => {
      m.facets(l.visorMat, [a, b, c, a, c, d], [s, -1, 0]);
      // the plate's front edge
      const y = ROOF + 0.02;
      m.facets(l.roof, [b, c, pt(s, reach, y, -high), b, pt(s, reach, y, -high), pt(s, reach, y, high)], [s, 0, 0]);
    });
  }
  const X1 = l.visor, X0 = -1.33, y = ROOF + 0.02;
  m.scope("plate", () => {
    m.facets(l.roof, [[X0, y, -high], [X1, y, -high], [X1, y, high], [X0, y, -high], [X1, y, high], [X0, y, high]], [0, 1, 0]);
    for (const k of [1, -1]) {
      const e0: Vec3 = [-1.125, EAVE - 0.005, k * low], e1: Vec3 = [1.125, EAVE - 0.005, k * low];
      const t0: Vec3 = [X0, y, k * high], t1: Vec3 = [X1, y, k * high];
      m.facets(l.roof, [e0, e1, t1, e0, t1, t0], [0, 1, k]);
      m.facets(l.roof, [e0, t0, [X0, ROOF, k * high]], [-1, 0, k * 0.2]);
      m.facets(l.roof, [e1, t1, [X1, ROOF, k * high]], [1, 0, k * 0.2]);
      m.facets(l.visorMat, [e0, e1, [1.125, EAVE - 0.005, k * 1.2], e0, [1.125, EAVE - 0.005, k * 1.2], [-1.125, EAVE - 0.005, k * 1.2]], [0, -1, 0]);
    }
  });
}

export function cab(m: MeshBuilder, l: Cd110Livery): void {
  m.scope("front windows", () => cabEnd(m, 1, l));
  m.scope("rear windows", () => cabEnd(m, -1, l));
  for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => cabSide(m, s, l));
  m.scope("roof", () => cabRoof(m, l));
}
