// The NS ICM's cars behind the head (nlIcmFace.ts): their doors and windows, which differ from side to
// side, the paint's fittings, the roof, the underfloor and the bogies, from the photographs in
// assets/ns-icm/SOURCES.md. End cars are measured by d behind the head's tip, intermediate cars from
// their front end wall. Side +1 is the driver's side (the crew's door), -1 the other one, both of a car
// facing forward; the trailing end car is the leading one turned round.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import { singleArm } from "./czElectricKit.ts";
import { extrude } from "./dieselParts.ts";
import { crownPane, sideAt, sideDecal, sidePanel, type SliceBody } from "./sliceBody.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";
import { BAND, CROWN, FOOT, JOIN } from "./nlIcmFace.ts";
import { emblem } from "./nlSngFace.ts";

type At = (d: number) => number;

/** An end car's inner end wall behind the tip, an intermediate car's length between its walls. */
export const END_WALL = 26.5;
export const MIDDLE_WALL = 26.0;
/** The windows' sill and head over the frames, the frame's width in the glass kit's own; the saloon windows' width and pitch. */
export const WINDOW_Y = [2.19, 3.14] as const;
export const WINDOW_W = 1.53;
export const PITCH = 1.97;
/** Double doors, [d, width]: the wide one behind the cab (an intermediate car's front one), the narrower one at the inner end. */
export const END_DOORS: ReadonlyArray<readonly [number, number]> = [[5.63, 1.34], [24.0, 1.0]];
export const MIDDLE_DOORS: ReadonlyArray<readonly [number, number]> = [[2.27, 1.34], [23.46, 1.0]];
/** The first saloon window of a three-car and of a four-car unit's end car, and of an intermediate car. */
export const FIRST_WINDOW = { three: 7.68, four: 7.24, middle: 3.3 } as const;
export const endWindows = (four: boolean): Pt[] => Array.from({ length: 8 }, (_, k): Pt => { const a = (four ? FIRST_WINDOW.four : FIRST_WINDOW.three) + k * PITCH; return [a, a + WINDOW_W]; });
export const MIDDLE_WINDOWS: Pt[] = Array.from({ length: 10 }, (_, k): Pt => [FIRST_WINDOW.middle + k * PITCH, FIRST_WINDOW.middle + k * PITCH + WINDOW_W]);
/** Narrow windows, on one side only where a side is given: [d, width, side]. */
type Narrow = readonly [number, number, number?];
const END_NARROW = (four: boolean): Narrow[] => [[4.14, 0.53], ...(four ? [] : [[6.72, 0.56] as Narrow]), [24.97, 0.56, -1]];
const MIDDLE_NARROW: Narrow[] = [[0.74, 0.56, 1], [24.42, 0.56, -1]];

const fan = (poly: readonly Pt[]): Pt[] => { const out: Pt[] = []; for (let i = 1; i + 1 < poly.length; i++) out.push(poly[0]!, poly[i]!, poly[i + 1]!); return out; };
const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
function round(d0: number, d1: number, y0: number, y1: number, r: number, k = 3): Pt[] {
  const out: Pt[] = [];
  for (const [cx, cy, a0] of [[d1 - r, y1 - r, 0], [d0 + r, y1 - r, 90], [d0 + r, y0 + r, 180], [d1 - r, y0 + r, 270]] as const)
    for (let j = 0; j <= k; j++) { const a = ((a0 + (90 * j) / k) * Math.PI) / 180; out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  return out;
}

// ---------------------------------------------------------------------------
// the sides

/** One side of a car: the narrow windows, the crew's door, displays, figures and signs. */
export function sideFittings(m: MeshBuilder, b: SliceBody, X: At, end: boolean, s: number, o: { original: boolean; four: boolean }): void {
  const from = end ? JOIN : 0, L = (d: number): number => d - from;
  const put = (mat: string, poly: readonly Pt[], proud: number): void => sideDecal(m, b, X, s, mat, fan(poly.map(([d, y]): Pt => [L(d), y])), proud);
  const panel = (mat: string, d0: number, d1: number, y0: number, y1: number, proud: number, depth: number): void => sidePanel(m, b, X, s, mat, L(d0), L(d1), y0, y1, proud, depth);
  const doors = end ? END_DOORS : MIDDLE_DOORS;
  m.scope("narrow windows", () => {
    for (const [d, w, only] of end ? END_NARROW(o.four) : MIDDLE_NARROW) {
      if (only !== undefined && only !== s) continue;
      // the toilet's window at the inner end is the shorter one (Deventer)
      const y0 = only === undefined ? WINDOW_Y[0] : 2.28, y1 = only === undefined ? WINDOW_Y[1] : 3.0;
      put("frameGrey", round(d, d + w, y0, y1, 0.11), 0.006);
      put("glass", round(d + 0.055, d + w - 0.055, y0 + 0.055, y1 - 0.055, 0.075), 0.012);
    }
  });
  m.scope("vent bars", () => {
    // the opening windows' rails, a third below their heads: the left side's (4012, 4024)
    const spans = end ? endWindows(o.four) : MIDDLE_WINDOWS;
    for (const i of end ? (s < 0 ? [0, 3] : [1, 5]) : (s < 0 ? [0, 1, 2, 6] : [3, 7, 8, 9])) { const [a, e] = spans[i]!; put("frameGrey", rect(a + 0.04, e - 0.04, 2.8, 2.855), 0.0135); }
  });
  m.scope("doors", () => {
    for (const [d, w] of doors) {
      // the leaf tops' dark arch into the yellow line, the grey post between the leaves, the black sill and the treads under it
      const h = w / 2 + 0.02;
      for (const k of [-1, 1]) {
        const p = (t: number): Pt => { const a = (t * Math.PI) / 2; return [d + k * (h - 0.13 + 0.13 * Math.sin(a)), 3.29 + 0.13 * Math.cos(a)]; }, q = (t: number): Pt => { const a = (t * Math.PI) / 2; return [d + k * (h - 0.13 + 0.1 * Math.sin(a)), 3.29 + 0.1 * Math.cos(a)]; };
        put("rubber", rect(d + (k < 0 ? -(h - 0.13) : 0), d + (k < 0 ? 0 : h - 0.13), 3.392, 3.42), 0.013);
        for (let i = 0; i < 3; i++) put("rubber", [p(i / 3), p((i + 1) / 3), q((i + 1) / 3), q(i / 3)], 0.013);
      }
      panel("under", d - h, d + h, FOOT - 0.075, FOOT + 0.035, 0.014, 0.05);
      for (const k of [-1, 1]) {
        // the sill hanging lower beside the door, cut away obliquely
        const e = d + k * h, f = k < 0 ? [e - 0.34, e] : [e, e + 0.34];
        const y0 = 0.86, tri: Pt[] = k < 0 ? [[f[0]!, 0.965], [f[1]!, y0], [f[1]!, 0.965], [f[1]! - 0.12, y0]] : [[f[1]!, 0.965], [f[0]!, y0], [f[0]!, 0.965], [f[0]! + 0.12, y0]];
        const z = s * (b.wl(0) - 0.004), out: Pt[] = [tri[0]!, tri[3]!, tri[1]!, tri[2]!];
        m.slab("chinG", out.map(([dd, y]): Vec3 => [X(L(dd)), y, z]), [0, 0, -s * 0.03]);
      }
      m.scope("treads", () => {
        const [x0, x1] = [Math.min(X(L(d - w / 2)), X(L(d + w / 2))), Math.max(X(L(d - w / 2)), X(L(d + w / 2)))];
        for (const [y, z0, z1] of [[0.885, 1.2, 1.45], [0.575, 1.26, 1.5]] as const) {
          block(m, "bogie", x0, x1, y, y + 0.03, ...side(s, z0, z1 - 0.02));
          block(m, y > 0.7 ? "treadEdge" : "panelGrey", x0, x1, y - 0.004, y + 0.034, ...side(s, z1 - 0.02, z1));
        }
        for (const x of [x0 + 0.04, x1 - 0.1]) block(m, "bogie", x, x + 0.06, 0.605, 0.96, ...side(s, 1.27, 1.31));
      });
    }
  });
  m.scope("figures", () => {
    const first = end ? (o.four ? FIRST_WINDOW.four + WINDOW_W : FIRST_WINDOW.three - 0.44) : FIRST_WINDOW.middle + WINDOW_W, gap = 0.44;
    const at = [first + gap / 2, ...(end ? [endWindows(o.four)[6]![1] + gap / 2] : [MIDDLE_WINDOWS[8]![1] + gap / 2])];
    const dir = Math.sign(X(0) - X(1));
    at.forEach((d, i) => {
      const w = 0.22, h = 0.36;
      sideDecal(m, b, X, s, "signWhite", strokeText("2", -strokeWidth("2", w, 0) / 2, 2.78, h, w, 0, false, 0.07).map(([u, v]): Pt => [L(d) - dir * s * u, v]), 0.007);
      if (i === 0) { put("signWhite", rect(d - 0.075, d + 0.075, 2.47, 2.66), 0.006); put("blue", rect(d - 0.058, d + 0.058, 2.487, 2.643), 0.009); put("signWhite", rect(d - 0.03, d + 0.03, 2.52, 2.61), 0.012); }
    });
  });
  m.scope("emblem", () => {
    // turned upright beside a plain grille panel in the yellow
    const d = end ? (s < 0 ? 8.57 : 20.6) : s < 0 ? 5.6 : 18.0, dir = Math.sign(X(0) - X(1));
    sideDecal(m, b, X, s, "blue", emblem(0.92).map(([u, v]): Pt => [L(d) - dir * s * u, v + 1.49]), 0.006);
    if (s < 0) { const g = end ? 13.45 : 15.6; panel("panelGrey", g - 0.68, g + 0.68, 1.3, 1.69, 0.006, 0.02); for (let i = 1; i < 7; i++) put("under", rect(g - 0.66, g + 0.66, 1.3 + i * 0.056 - 0.006, 1.3 + i * 0.056 + 0.006), 0.009); }
  });
  if (!end) {
    // the first class's thin lines under the band and in the yellow line
    m.scope("class lines", () => { const a = s < 0 ? 3.3 : 3.3; put("blue", rect(a, 14.9, 1.845, 1.875), 0.005); put("blue", rect(a, 14.9, 3.405, 3.425), 0.005); });
    return;
  }
  // the band runs over the head's joint without a gap
  if (!o.original) m.scope("band joint", () => put("blue", rect(JOIN - 0.012, JOIN + 0.015, BAND[0], BAND[1]), 0.0045));
  m.scope("display", () => {
    if (o.original) {
      // the destination on a white roll in a rounded frame right behind the band's end (4064, Groningen)
      put("rubber", round(2.07, 2.56, 2.98, 3.24, 0.08), 0.007);
      put("signWhite", round(2.095, 2.535, 3.005, 3.215, 0.06), 0.012);
      return;
    }
    const [a, e] = s > 0 ? [1.52, 2.54] : [1.92, 3.12];
    put("rubber", round(a, e, 2.93, 3.285, 0.05), 0.007);
    put("display", rect(a + 0.05, e - 0.05, 2.975, 3.24), 0.012);
    // an amber destination
    const text = "Deventer", h = 0.105, w = 0.062, g = 0.018, dir = Math.sign(X(0) - X(1)), n = strokeWidth("Deventer".toUpperCase(), w, g);
    sideDecal(m, b, X, s, "displayLit", strokeText(text.toUpperCase(), -n / 2, 3.06, h, w, g, false, 0.013).map(([u, v]): Pt => [L((a + e) / 2) - dir * s * u, v]), 0.016);
  });
  if (s < 0) return;
  m.scope("crew door", () => {
    // right behind the display on the driver's side: a narrow leaf over a high sill, long yellow rails either side
    const [a, e] = [2.62, 3.12];
    for (const [d0, d1, y0, y1] of [[a - 0.012, a, 1.36, 3.2], [e, e + 0.012, 1.36, 3.2], [a + 0.08, e - 0.08, 3.29, 3.302], [a, e, 1.348, 1.36]] as const) put("seam", rect(d0, d1, y0, y1), 0.006);
    put("seam", [[a - 0.012, 3.2], [a, 3.2], [a + 0.08, 3.29], [a + 0.08, 3.302]], 0.006); put("seam", [[e, 3.2], [e + 0.012, 3.2], [e - 0.08, 3.302], [e - 0.08, 3.29]], 0.006);
    put("frameGrey", round(2.71, 3.03, WINDOW_Y[0], 3.12, 0.12), 0.008);
    put("glass", round(2.755, 2.985, WINDOW_Y[0] + 0.045, 3.075, 0.085), 0.013);
    panel("under", a, e, 1.04, 1.345, 0.01, 0.03);
    for (const [d, y0, y1] of [[2.54, 1.28, 2.56], [3.24, 1.28, 2.56], [3.075, 1.45, 2.5]] as const) {
      const z = (y: number): number => sideAt(b, 1, y, s).z + s * 0.055;
      if (y0 < 1.4) panel("rubber", d - 0.035, d + 0.035, y0 - 0.02, y1 + 0.03, 0.008, 0.02);
      m.rod("treadEdge", [X(L(d)), y0, z(y0)], [X(L(d)), y1, z(y1)], 0.017, 6);
      for (const y of [y0 + 0.03, y1 - 0.03]) m.rod("rubber", [X(L(d)), y, z(y)], [X(L(d)), y, z(y) - s * 0.06], 0.013, 5);
    }
    put("frameGrey", rect(3.0, 3.09, 2.41, 2.45), 0.012);
    m.scope("ladder", () => {
      const [x0, x1] = [Math.min(X(L(2.66)), X(L(3.1))), Math.max(X(L(2.66)), X(L(3.1)))];
      for (const x of [x0, x1 - 0.035]) block(m, "bogie", x, x + 0.035, 0.42, 0.965, ...side(s, 1.3, 1.36));
      for (const y of [0.44, 0.68]) block(m, y < 0.5 ? "treadEdge" : "bogie", x0 + 0.035, x1 - 0.035, y, y + 0.03, ...side(s, 1.22, 1.4));
    });
  });
}

// ---------------------------------------------------------------------------
// the roof

export function roof(m: MeshBuilder, b: SliceBody, X: At, end: boolean): void {
  const L: At = (d) => X(d - (end ? JOIN : 0));
  m.scope("vents", () => {
    // low round-ended ventilators along the crown
    for (const d of end ? [11.7, 14.2, 19.4, 24.9] : [9.6, 13.0, 16.4]) {
      const x = L(d), ring = (hx: number, hz: number): Ring => Array.from({ length: 12 }, (_, i): [number, number] => [x + hx * Math.cos((2 * Math.PI * i) / 12), hz * Math.sin((2 * Math.PI * i) / 12)]).reverse();
      m.loft("roofDark", ring(0.3, 0.26), CROWN - 0.02, ring(0.3, 0.26), CROWN + 0.045, false);
      m.loft("roofG", ring(0.4, 0.33), CROWN + 0.045, ring(0.31, 0.25), CROWN + 0.125);
      m.facets("roofDark", ring(0.4, 0.33).flatMap((p, i, a): Vec3[] => { const q = a[(i + 1) % a.length]!; return [[p[0], CROWN + 0.045, p[1]], [q[0], CROWN + 0.045, q[1]], [x, CROWN + 0.045, 0]]; }), [0, -1, 0]);
    }
  });
  m.scope("roof joints", () => {
    const l = end ? END_WALL - JOIN : MIDDLE_WALL;
    for (const s of [1, -1]) for (const d of end ? [14.6 - JOIN, l - 1.0] : [0.95, 11.2, l - 0.95]) crownPane(m, b, X, s, "seam", [d, d + 0.018], [0, 1.37], 0.007);
  });
  if (end) return;
  m.scope("louvres", () => {
    // over the front door on both sides, a second one over the rear end (4024, 4237, 4011)
    for (const s of [1, -1]) for (const [d0, d1] of [[1.62, 2.92], [23.0, 23.95]] as const) {
      crownPane(m, b, X, s, "grilleFrame", [d0, d1], [1.03, 1.34], 0.012);
      const n = Math.round((d1 - d0) / 0.075);
      for (let i = 0; i < n; i++) crownPane(m, b, X, s, "ventBack", [d0 + 0.035 + ((d1 - d0 - 0.05) * i) / n, d0 + 0.075 + ((d1 - d0 - 0.05) * i) / n], [1.06, 1.31], 0.018);
    }
  });
}

/** The two single-arm pantographs' tray at the car's rear end, line and switch box; the kit raises the forward one at x, the second lies folded behind it, its knee the other way (Deventer, 4024). */
export function pantographFittings(m: MeshBuilder, x: number, C: number): void {
  const y = C + 0.06;
  m.scope("tray", () => {
    const low: Ring = [[-0.98, C - 0.16], [0.98, C - 0.16], [0.86, y], [-0.86, y]], foot: Ring = [[-0.9, C - 0.14], [0.9, C - 0.14], [0.84, C - 0.02], [-0.84, C - 0.02]];
    m.sweep("roofDark", "x", low, x - 2.6, low, x + 0.95);
    m.sweep("roofDark", "x", low, x + 0.95, foot, x + 1.45);
    for (const s of [1, -1]) block(m, "under", x - 2.5, x + 0.9, y, y + 0.05, ...side(s, 0.74, 0.8));
  });
  m.scope("folded pantograph", () => singleArm(m, { xc: x - 1.45, roofY: y, baseY: C + 0.3, h: 1, raised: false }));
  m.scope("switchgear", () => {
    block(m, "equipDark", x + 1.5, x + 2.25, C - 0.05, C + 0.24, -0.34, 0.34);
    for (const k of [1.65, 1.88, 2.1]) m.rod("insulator", [x + k, C + 0.24, 0], [x + k, C + 0.33, 0], 0.045, 6);
    m.rod("pantograph", [x + 1.65, C + 0.31, 0], [x + 0.7, C + 0.31, 0.45], 0.018, 5);
    for (const z of [0.45, -0.45]) for (const k of [-2.35, -0.75, 0.7]) m.rod("insulator", [x + k, y, z], [x + k, C + 0.29, z], 0.05, 6);
  });
}

// ---------------------------------------------------------------------------
// under the floor

export function underfloor(m: MeshBuilder, b: SliceBody, X: At, end: boolean): void {
  const L: At = (d) => X(d - (end ? JOIN : 0));
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(L(d0), L(d1)), Math.max(L(d0), L(d1)), y0, y1, z0, z1);
  /** A box a side or right across, its long ends sloped by `k` at the bottom. */
  const box = (mat: string, d0: number, d1: number, y0: number, hw: number, k0 = 0, k1 = 0, top = 0.985): void => {
    const q: Ring = [[L(d0), top], [L(d1), top], [L(d1 - k1), y0], [L(d0 + k0), y0]];
    extrude(m, mat, "z", q, [-hw, hw]);
  };
  const tank = (d0: number, d1: number, y: number, r: number, s: number): void => {
    const c = ngon(12, r, 0, s * 0.98, y);
    m.sweep("tank", "x", c, Math.min(L(d0), L(d1)), c, Math.max(L(d0), L(d1)));
    for (const d of [d0 + 0.18, d1 - 0.22]) { const q = ngon(12, r + 0.012, 0, s * 0.98, y); m.sweep("bogie", "x", q, Math.min(L(d), L(d + 0.05)), q, Math.max(L(d), L(d + 0.05))); }
  };
  m.scope("boxes", () => {
    box("under", 7.3, 19.4, 0.62, 0.7, 0, 0, 0.975);
    // two air tanks on the left (4012, 4024), an open box on the right (4011)
    tank(7.2, 8.35, 0.74, 0.19, -1); tank(7.35, 8.25, 0.42, 0.15, -1);
    cube("equipBrown", 7.3, 8.35, 0.5, 0.985, 0.7, 1.28); cube("under", 7.38, 8.27, 0.56, 0.9, 1.27, 1.29);
    box("equipBrown", 8.5, 9.2, 0.38, 1.3);
    box("equipBrown", 10.9, 13.0, 0.4, 1.28, 1.05, 0);
    for (const s of [1, -1]) tank(13.35, 14.6, 0.68, 0.22, s);
    box("equipBrown", 14.8, 16.2, 0.42, 1.27, 0.8, 0);
    box("equipBrown", 16.35, 19.1, 0.37, 1.31);
  });
  m.scope("box doors", () => {
    for (const s of [1, -1]) {
      for (const [d0, d1, y0, y1] of [[16.45, 17.25, 0.45, 0.9], [17.35, 18.15, 0.45, 0.9], [18.25, 19.0, 0.45, 0.9], [8.56, 9.14, 0.46, 0.88]] as const) cube("bogie", d0, d1, y0, y1, ...side(s, s > 0 || d0 > 10 ? 1.3 : 1.29, 1.325));
      // the barred cooling grille of the big box
      for (let i = 0; i < 6; i++) cube("under", 17.4, 18.1, 0.5 + i * 0.065, 0.53 + i * 0.065, ...side(s, 1.32, 1.331));
      cube("treadEdge", 9.3, 9.36, 0.55, 0.75, ...side(s, 1.2, 1.24));
    }
  });
  void b;
}

// ---------------------------------------------------------------------------
// the bogies: 2.5 m between the axles, 920 mm wheels (Deventer, 4024, 4012)

export const WHEELBASE = 2.5;
export const WHEEL_R = 0.46;
const HALF = WHEELBASE / 2;

function wheelset(m: MeshBuilder, x: number): void {
  m.scope("wheelset", () => {
    const axle = ngon(8, 0.085, 0, x, WHEEL_R);
    m.sweep("steel", "z", axle, -0.95, axle, 0.95);
    for (const s of [-1, 1]) {
      extrude(m, "steel", "z", ngon(20, WHEEL_R, 0, x, WHEEL_R), side(s, 0.665, 0.8));
      extrude(m, "wheel", "z", ngon(14, WHEEL_R * 0.82, 0, x, WHEEL_R), side(s, 0.8, 0.818));
      extrude(m, "bogie", "z", ngon(10, 0.2, 0, x, WHEEL_R), side(s, 0.818, 0.86));
    }
  });
}

/** A side beam's upper and lower edge from its middle outward: dropped between the axles, an arch over the axle box. */
const BEAM: Ring = [[0, 0.61], [0.5, 0.61], [0.78, 0.81], [HALF + 0.52, 0.81], [HALF + 0.52, 0.66], [HALF + 0.3, 0.66], [HALF - 0.3, 0.64], [0.62, 0.33], [0, 0.33]];

export function icmBogie(m: MeshBuilder, xc: number): void {
  for (const k of [-1, 1]) wheelset(m, xc + k * HALF);
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      for (const k of [-1, 1]) {
        const p = BEAM.map((q): [number, number] => [xc + k * q[0], q[1]]);
        // two convex pieces: the beam over the axle and the drop between them
        const part = (idx: readonly number[]): void => { const r = idx.map((i) => p[i]!); extrude(m, "bogie", "z", k < 0 ? r : [...r].reverse(), side(s, 0.9, 1.1)); };
        part([0, 1, 7, 8]); part([1, 2, 6, 7]); part([2, 3, 4, 5, 6]);
        const ax = xc + k * HALF;
        m.scope("axle box", () => {
          extrude(m, "bogieLight", "z", ngon(10, 0.17, 0, ax, WHEEL_R), side(s, 0.86, 1.14));
          extrude(m, "steel", "z", ngon(8, 0.09, 0, ax, WHEEL_R), side(s, 1.14, 1.185));
          // the guiding arm to the frame, the coil on the box's shoulder either side
          const arm: Ring = [[ax - k * 0.08, WHEEL_R - 0.13], [ax - k * 0.62, 0.36], [ax - k * 0.62, 0.5], [ax - k * 0.08, WHEEL_R + 0.1]];
          extrude(m, "bogieLight", "z", arm, side(s, 0.95, 1.08));
          for (const q of [-0.24, 0.24]) { m.prism("spring", ngon(8, 0.085, 0, ax + q, s * 1.0), WHEEL_R - 0.02, 0.665, false); block(m, "bogieLight", ax + q - 0.1, ax + q + 0.1, WHEEL_R - 0.07, WHEEL_R - 0.02, ...side(s, 0.9, 1.1)); }
        });
        // brake block hanger and the cable looping to the axle's end
        block(m, "equipDark", ax - k * 0.68 - 0.09, ax - k * 0.68 + 0.09, 0.3, 0.62, ...side(s, 0.55, 0.88));
        m.rod("cable", [ax - k * 0.3, 0.83, s * 1.13], [ax - k * 0.2, 0.5, s * 1.2], 0.016, 5, false);
        m.rod("cable", [ax - k * 0.2, 0.5, s * 1.2], [ax, WHEEL_R - 0.02, s * 1.2], 0.016, 5, false);
      }
      m.scope("air spring", () => {
        const at = (q: number): Ring => ngon(14, q, 0, xc, s * 1.0);
        m.loft("spring", at(0.27), 0.61, at(0.33), 0.7, false);
        m.loft("spring", at(0.33), 0.7, at(0.33), 0.78, false);
        m.loft("spring", at(0.33), 0.78, at(0.26), 0.87, false);
        m.prism("bogie", at(0.3), 0.87, 0.968, false);
      });
      // the bright yaw damper across the spring, its brackets
      m.rod("damper", [xc - 0.55, 0.55, s * 1.2], [xc + 0.15, 0.55, s * 1.2], 0.06, 8);
      m.rod("steel", [xc + 0.15, 0.55, s * 1.2], [xc + 0.62, 0.55, s * 1.2], 0.03, 6);
      block(m, "bogieLight", xc - 0.68, xc - 0.55, 0.42, 0.66, ...side(s, 1.08, 1.27));
      block(m, "bogieLight", xc + 0.62, xc + 0.72, 0.45, 0.965, ...side(s, 1.1, 1.27));
    }
    block(m, "equipDark", xc - 0.75, xc + 0.75, 0.4, 0.86, -0.64, 0.64);
    block(m, "bogie", xc - 0.24, xc + 0.24, 0.36, 0.6, -0.9, 0.9);
    for (const k of [-1, 1]) block(m, "bogie", xc + k * (HALF + 0.46) - 0.05, xc + k * (HALF + 0.46) + 0.05, 0.68, 0.79, -0.9, 0.9);
  });
}
