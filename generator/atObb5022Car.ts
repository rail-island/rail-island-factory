// The OBB class 5022's car behind the cab (atObb5022Nose.ts): the dark window bands, the paint's edges, the
// signs and letters, the roof with its cooler, exhaust and air conditioning, the skirt and the bogies, from the
// photographs in assets/obb-5022/SOURCES.md. Distances d behind the coupler's face; both cars are alike, one
// turned round, so a side is the car's own right (s = 1) or left (s = -1) as the driver sits.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";
import { extrude } from "./dieselParts.ts";
import { BODY, HIGH_BAND, JOIN, OBB_WIDTH, obbMark } from "./atObb5022Nose.ts";

type At = (d: number) => number;

// ---------------------------------------------------------------------------
// layout

/** The car's end at the joint; the middle of a lone car over its couplers, 10.425 m behind the coupler's face. */
export const END = 20.6, HALF_CAR = 10.425;
export const DOOR: Pt = [10.69, 12.13];
export const DOOR_Y: Pt = [0.56, 3.16];
/** The leaves' windows: sill, head, width. */
export const LEAF_GLASS = [1.44, 3.02, 0.41] as const;
/** The band over the high floor from the cab's joint to the toilet, the low floor's. */
export const HIGH_END = 10.27;
export const LOW_SPAN: Pt = [12.58, 20.07];
export const LOW_BAND: Pt = [1.37, 3.1];
/** The windows: glass heights by row; the last high one differs by side (a wide one right, two narrow ones left). */
export const HIGH_GLASS: Pt = [2.09, 3.07];
export const LOW_GLASS: Pt = [1.42, 3.06];
export const HIGH_WINDOWS: Pt[] = [[4.21, 5.5], [5.81, 7.2], [7.5, 8.8]];
export const LOW_WINDOWS: Pt[] = [[12.68, 13.69], [14.05, 15.32], [15.63, 16.95], [17.26, 18.61], [18.93, 19.96]];
export const RIGHT_END: Pt[] = [[9.13, 10.2]], LEFT_END: Pt[] = [[9.13, 9.65], [9.95, 10.14]];

// ---------------------------------------------------------------------------
// paint on the upright sides

export function flat(m: MeshBuilder, X: At, s: number, mat: string, poly: readonly Pt[], proud: number): void {
  const z = s * (BODY.W + proud), pts: Vec3[] = [];
  for (let i = 1; i + 1 < poly.length; i++) for (const k of [0, i, i + 1]) pts.push([X(poly[k]![0]), poly[k]![1], z]);
  m.facets(mat, pts, [0, 0, s]);
}
export const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
export function rounded(d0: number, d1: number, y0: number, y1: number, r: number): Pt[] {
  const out: Pt[] = [], c: ReadonlyArray<readonly [number, number, number]> = [[d1 - r, y0 + r, -90], [d1 - r, y1 - r, 0], [d0 + r, y1 - r, 90], [d0 + r, y0 + r, 180]];
  for (const k of c) for (let i = 0; i <= 3; i++) { const a = ((k[2] + 30 * i) * Math.PI) / 180; out.push([k[0] + r * Math.cos(a), k[1] + r * Math.sin(a)]); }
  return out;
}
/** Triangles read from the left, [u, v] from (d, y) on side s of a car whose front lies at e. */
export function read(m: MeshBuilder, X: At, e: number, s: number, mat: string, tris: readonly Pt[], d: number, y: number, proud = 0.005): void {
  m.facets(mat, tris.map((t): Vec3 => [X(d - s * e * t[0]), y + t[1], s * (BODY.W + proud)]), [0, 0, s]);
}
export const letters = (text: string, h: number, w: number, gap: number, stroke: number): Pt[] => strokeText(text, -strokeWidth(text, w, gap) / 2, 0, h, w, gap, false, stroke).map((t): Pt => [t[0], t[1]]);
export const fan = (poly: readonly Pt[]): Pt[] => { const out: Pt[] = []; for (let i = 1; i + 1 < poly.length; i++) out.push(poly[0]!, poly[i]!, poly[i + 1]!); return out; };

/** A pane in its rubber, with the bar of its opening upper part. */
export function pane(m: MeshBuilder, X: At, s: number, w: Pt, y: Pt, r: number): void {
  flat(m, X, s, "frameBlack", rounded(w[0] - 0.035, w[1] + 0.035, y[0] - 0.03, y[1] + 0.03, r + 0.03), 0.009);
  flat(m, X, s, "glass", rounded(w[0], w[1], y[0], y[1], r), 0.0125);
}
/** The hopper over a window: its frame lying on the glass. */
export function hopper(m: MeshBuilder, X: At, s: number, w: Pt, y0: number, y1: number): void {
  const p = 0.0165, a = w[0] + 0.04, b = w[1] - 0.04, t = 0.05;
  flat(m, X, s, "frameBlack", rect(a, b, y0 - 0.02, y0 + t), p); flat(m, X, s, "frameBlack", rect(a, b, y1 - t, y1), p);
  flat(m, X, s, "frameBlack", rect(a, a + t, y0 + t, y1 - t), p); flat(m, X, s, "frameBlack", rect(b - t, b, y0 + t, y1 - t), p);
}

/** Everything on one side. */
function sidePaint(m: MeshBuilder, X: At, e: number, s: number, cityjet: boolean): void {
  if (!cityjet) m.scope("red front", () => {
    // the red's edge leans back under the windows, forward over them
    flat(m, X, s, "red", [[JOIN, BODY.grey], [6.24, BODY.grey], [5.67, HIGH_BAND[0]], [JOIN, HIGH_BAND[0]]], 0.0025);
    flat(m, X, s, "red", [[JOIN, HIGH_BAND[1]], [5.02, HIGH_BAND[1]], [4.99, BODY.S], [JOIN, BODY.S]], 0.0025);
  });
  m.scope("window bands", () => {
    if (cityjet) {
      flat(m, X, s, "band", [[4.34, 2.04], [HIGH_END - 0.05, 2.04], [HIGH_END, 2.09], [HIGH_END, HIGH_BAND[1] - 0.05], [HIGH_END - 0.05, HIGH_BAND[1]], [4.19, HIGH_BAND[1]], [4.13, HIGH_BAND[1] - 0.06], [4.25, 2.11]], 0.0035);
      flat(m, X, s, "band", rounded(LOW_SPAN[0], LOW_SPAN[1], LOW_BAND[0], LOW_BAND[1], 0.05), 0.0035);
    } else {
      flat(m, X, s, "band", rect(JOIN - 0.005, HIGH_END, HIGH_BAND[0], HIGH_BAND[1]), 0.0035);
      flat(m, X, s, "band", rect(LOW_SPAN[0], LOW_SPAN[1], LOW_BAND[0], LOW_BAND[1]), 0.0035);
    }
  });
  m.scope("end windows", () => { for (const w of s * e > 0 ? RIGHT_END : LEFT_END) pane(m, X, s, w, HIGH_GLASS, 0.05); });
  m.scope("hoppers", () => { hopper(m, X, s, HIGH_WINDOWS[0]!, 2.66, 3.0); hopper(m, X, s, HIGH_WINDOWS[2]!, 2.66, 3.0); hopper(m, X, s, LOW_WINDOWS[4]!, 2.64, 2.99); });
  m.scope("signs", () => {
    // the class's figure between the windows, the blue pictogram strips
    if (!cityjet) {
      read(m, X, e, s, "signWhite", letters("2", 0.32, 0.17, 0.05, 0.058), 7.35, 2.61, 0.0175);
      for (const [d, y0, y1] of [[5.655, 2.42, 3.03], [13.87, 2.4, 3.0], [18.77, 2.4, 3.0]] as const) sign(m, X, e, s, d, y0, y1);
      if (s * e > 0) sign(m, X, e, s, 10.46, 2.31, 2.94);
    } else {
      sign(m, X, e, s, 10.46, 2.45, 2.75);
      // the brand across the head of the first low window: outlined letters
      read(m, X, e, s, "signPale", letters("cityjet", 0.3, 0.15, 0.03, 0.022), 13.33, 2.62, 0.0175);
    }
    // the door button's plate
    flat(m, X, s, "seamDark", rect(10.35, 10.47, 1.38, 1.66), 0.004);
    flat(m, X, s, cityjet ? "plugYellow" : "signWhite", rect(10.37, 10.45, 1.4, 1.64), 0.007);
    flat(m, X, s, "red", rect(10.385, 10.435, 1.42, 1.55), 0.01);
  });
  m.scope("railway", () => {
    if (cityjet) return;
    if (s * e > 0) { const h = 0.32; read(m, X, e, s, "logoRed", obbMark().map((p): Pt => [(p[0] - OBB_WIDTH / 2) * h, p[1] * h]), 8.14, 1.32, 0.005); }
    else {
      // the Styrian network's sticker on the left side
      read(m, X, e, s, "seamDark", fan([[-0.42, 0.02], [0.4, 0.02], [0.44, 0.2], [-0.38, 0.2]]), 7.75, 1.35, 0.004);
      read(m, X, e, s, "red", [...fan([[0.02, 0.2], [0.44, 0.2], [0.46, 0.26], [0.1, 0.26]]), ...fan([[-0.3, -0.05], [0.12, -0.05], [0.16, 0.02], [-0.28, 0.02]])], 7.75, 1.35, 0.004);
      read(m, X, e, s, "signWhite", letters("STEIRERTAKT", 0.1, 0.05, 0.015, 0.014), 7.75, 1.41, 0.0075);
    }
  });
  m.scope("side marks", () => {
    // jacking and lifting marks, the small plates of the skirt
    for (const d of [5.0, 18.6]) { read(m, X, e, s, "signPale", [[-0.055, 0], [0.055, 0], [0, 0.09]], d, 1.0, 0.0055); flat(m, X, s, "signPale", rect(d - 0.05, d + 0.05, 1.15, 1.165), 0.0055); }
    for (const d of [6.55, 12.55, 13.05, 13.45, 13.95, 14.4]) flat(m, X, s, "signPale", rect(d, d + 0.24, 0.72, 0.745), 0.004);
    for (const d of [6.55, 13.05, 14.4]) flat(m, X, s, "signPale", rect(d, d + 0.18, 0.67, 0.69), 0.004);
    // the seam behind the doorway, the joint at the car's end
    flat(m, X, s, "seamDark", rect(20.2, 20.212, BODY.grey, BODY.S), 0.004);
  });
  m.scope("door surrounds", () => {
    // the dark rubber round the doorway, the drip rail over it
    for (const d of [DOOR[0] - 0.035, DOOR[1]]) flat(m, X, s, "frameBlack", rect(d, d + 0.035, DOOR_Y[0], DOOR_Y[1]), 0.004);
    flat(m, X, s, "frameBlack", rect(DOOR[0] - 0.035, DOOR[1] + 0.035, DOOR_Y[1], DOOR_Y[1] + 0.03), 0.004);
  });
}
function sign(m: MeshBuilder, X: At, e: number, s: number, d: number, y0: number, y1: number): void {
  flat(m, X, s, "signBlue", rect(d - 0.09, d + 0.09, y0, y1), 0.0145);
  const n = Math.max(1, Math.round((y1 - y0) / 0.15));
  for (let i = 0; i < n; i++) { const y = y0 + ((i + 0.5) * (y1 - y0)) / n; read(m, X, e, s, "signPale", fan(ngon(6, 0.035, 0, 0, 0).map((p): Pt => [p[0], p[1]])), d, y, 0.0175); }
}

// ---------------------------------------------------------------------------
// the roof

/** The body's section over the side's top. */
export const SECTION: Pt[] = [[BODY.S, BODY.W], BODY.crease, BODY.edge, ...BODY.deck];

function roof(m: MeshBuilder, X: At, cityjet: boolean): void {
  const e = Math.sign(X(0) - X(1));
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  const strip = (mat: string, s: number, d0: Pt, d1: Pt, p: Pt, q: Pt): void => {
    const a: Vec3 = [X(d0[0]), p[0], s * p[1]], b: Vec3 = [X(d1[0]), p[0], s * p[1]], c: Vec3 = [X(d1[1]), q[0], s * q[1]], d: Vec3 = [X(d0[1]), q[0], s * q[1]];
    m.facets(mat, [a, b, c, a, c, d], [0, p[1] - q[1], s * (q[0] - p[0])]);
  };
  const paint = cityjet ? "white" : "silver";
  for (const s of [1, -1]) m.scope(s > 0 ? "slope right" : "slope left", () => {
    // the red's slanting end over the windows
    const red: number[] = [4.99, 4.91, 4.79];
    for (let i = 0; i + 1 < SECTION.length; i++) {
      const p = SECTION[i]!, q = SECTION[i + 1]!;
      if (i > 1) strip("roofG", s, [JOIN, JOIN], [END, END], p, q);
      else if (cityjet) strip(paint, s, [JOIN, JOIN], [END, END], p, q);
      else { strip("red", s, [JOIN, JOIN], [red[i]!, red[i + 1]!], p, q); strip(paint, s, [red[i]!, red[i + 1]!], [END, END], p, q); }
    }
    // the gutter along the roof's edge
    m.rod("roofG", [X(JOIN + 0.02), BODY.edge[0] + 0.004, s * (BODY.edge[1] + 0.012)], [X(END), BODY.edge[0] + 0.004, s * (BODY.edge[1] + 0.012)], 0.018, 5);
  });
  m.scope("end wall", () => {
    const x = X(END + 0.004), half: Pt[] = SECTION.slice(0, -1), ring: Pt[] = [[0.93, BODY.W], ...half, [BODY.deck[3]![0], 0], ...[...half].reverse().map((p): Pt => [p[0], -p[1]]), [0.93, -BODY.W]], pts: Vec3[] = [];
    for (let i = 1; i + 1 < ring.length; i++) pts.push([x, ring[0]![0], ring[0]![1]], [x, ring[i]![0], ring[i]![1]], [x, ring[i + 1]![0], ring[i + 1]![1]]);
    m.facets("endDark", pts, [-e, 0, 0]);
    // the bellows' frame, the corner hoses
    for (const s of [1, -1]) { const z = side(s, 1.36, 1.41); cube("rubber", END + 0.005, END + 0.1, 0.95, 3.3, z[0], z[1]); m.rod("rubber", [X(END + 0.05), 2.9, s * 1.1], [X(END + 0.05), 1.0, s * 1.1], 0.025, 6); }
  });
  /** A cooler's cowl: sloped ends and sides, a raised slotted lid at its rear end. */
  const cowl = (d0: number, d1: number, y1: number, hw: number, lid: Pt): void => {
    const foot = 3.6;
    const lo = (d: number, z: number): Vec3 => [X(d), foot, z], hi = (d: number, z: number): Vec3 => [X(d), y1, z];
    const a = d0, b = d0 + 0.7, c = d1 - 0.22, d = d1, i = hw - 0.17;
    const face = (mat: string, p: Vec3[], n: Vec3): void => m.facets(mat, [p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!], n);
    face("cowlG", [lo(a, -hw), lo(a, hw), hi(b, i), hi(b, -i)], [e * (y1 - foot), 0.7, 0]);
    face("cowlG", [lo(d, -hw), lo(d, hw), hi(c, i), hi(c, -i)], [-e * (y1 - foot), 0.22, 0]);
    face("cowlG", [hi(b, -i), hi(b, i), hi(c, i), hi(c, -i)], [0, 1, 0]);
    for (const s of [1, -1]) {
      face("cowlG", [lo(a, s * hw), lo(d, s * hw), hi(c, s * i), hi(b, s * i)], [0, 0.17, s * (y1 - foot)]);
      // the louvres down the cowl's side
      const n = 4, w = (c - b) / n, at = (dd: number, k: number): Vec3 => [X(dd), foot + (y1 - foot) * k + 0.004, s * (hw - 0.17 * k + 0.006)];
      for (let q = 0; q < n; q++) face("slotDark", [at(b + w * (q + 0.08), 0.5), at(b + w * (q + 0.92), 0.5), at(b + w * (q + 0.92), 0.86), at(b + w * (q + 0.08), 0.86)], [0, 0.17, s * (y1 - foot)]);
    }
    // the lid with its three long slots
    cube("cowlPale", lid[0], lid[1], y1 - 0.01, y1 + 0.045, -i + 0.02, i - 0.02);
    const w = (lid[1] - lid[0] - 0.2) / 3;
    for (let q = 0; q < 3; q++) for (const s of [1, -1]) { const z = side(s, 0.07, i - 0.14); cube("slotDark", lid[0] + 0.13 + w * q, lid[0] + 0.07 + w * (q + 1), y1 + 0.03, y1 + 0.052, z[0], z[1]); }
  };
  m.scope("cooler", () => cowl(4.35, 8.55, 3.88, 0.92, [5.9, 8.25]));
  m.scope("air conditioning", () => cowl(13.1, 17.25, 3.85, 0.92, [14.7, 16.95]));
  m.scope("exhaust", () => {
    // the silencer's low case, the round stack out of it
    const x = X(10.05), z = 0;
    cube("cowlPale", 9.0, 10.55, 3.6, 3.79, -0.62, 0.62);
    cube("slotDark", 9.15, 9.75, 3.785, 3.796, -0.45, 0.45);
    m.prism("exhaust", ngon(12, 0.15, 0, x, z), 3.7, 3.82);
    m.prism("exhaust", ngon(12, 0.105, 0, x, z), 3.8, 4.3);
    m.prism("slotDark", ngon(10, 0.085, 0, x, z), 4.28, 4.306);
    m.emit("smoke", [x, 4.31, z], 0.09);
  });
  m.scope("aerials", () => {
    // the radio's aerials over the door, the lifting eyes and the vent by the joint
    for (const [d, z] of [[11.2, 0.35], [11.95, -0.35]] as const) { cube("slotDark", d - 0.12, d + 0.12, 3.64, 3.71, z - 0.1, z + 0.1); m.prism("signPale", ngon(8, 0.055, 0, X(d), z), 3.7, 3.8); }
    for (const [d, z] of [[12.55, 0], [18.5, 0.4], [19.4, 0]] as const) { m.prism("cowlPale", ngon(10, 0.13, 0, X(d), z), 3.6, 3.78); m.prism("slotDark", ngon(10, 0.09, 0, X(d), z), 3.76, 3.785); }
    for (const s of [1, -1]) for (const d of [4.1, 12.8, 19.9]) cube("roofG", d, d + 0.12, 3.57, 3.67, ...side(s, 0.98, 1.06));
    for (const d of [8.8, 12.85, 17.6]) for (const s of [1, -1]) m.rod("cowlG", [X(d), 3.71, 0], [X(d), 3.65, s * 0.95], 0.014, 4);
  });
}

// ---------------------------------------------------------------------------
// under the floor

export function sheet(m: MeshBuilder, X: At, s: number, mat: string, poly: readonly Pt[], z0: number, z1: number): void {
  const ring = poly.map((p): [number, number] => [X(p[0]), p[1]]);
  let sum = 0;
  for (let i = 0; i < ring.length; i++) { const a = ring[i]!, b = ring[(i + 1) % ring.length]!; sum += a[0] * b[1] - b[0] * a[1]; }
  extrude(m, mat, "z", sum > 0 ? ring : ring.map((_, i): [number, number] => ring[ring.length - 1 - i]!), side(s, z0, z1));
}

/** The skirt closed up to the bogies' own arches, the tucked-in pan with the engine under it. `lone` a car on its own, its rear bogie further in. */
function underfloor(m: MeshBuilder, X: At, trucks: readonly number[], lone: boolean): void {
  const W = BODY.W, B = BODY.B, H = BODY.grey, open = JOINT_HALF + WHEEL + 0.25;
  const a = 6.62, b = lone ? trucks[1]! - open : 18.88;
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  for (const s of [1, -1]) m.scope("skirt", () => {
    // the slanting edge behind the motor bogie, the tucked-in lower half
    sheet(m, X, s, "skirtG", [[6.28, H], [6.45, B], [trucks[0]! + open + 0.01, B], [trucks[0]! + open + 0.01, H]], W - 0.045, W);
    const p = (d: number, y: number, z: number): Vec3 => [X(d), y, s * z];
    const q = [p(6.45, B, W), p(b, B, W), p(b, 0.32, 1.22), p(a, 0.32, 1.22)];
    m.facets("skirtLow", [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [0, -0.2, s * 0.23]);
    // the engine's louvred hatch, its slanting frame ahead of the door
    flat(m, X, s, "seamDark", [[7.1, 0.86], [9.2, 0.86], [9.5, 0.58], [7.1, 0.58]], 0.003);
    flat(m, X, s, "skirtG", [[7.115, 0.848], [9.194, 0.848], [9.47, 0.592], [7.115, 0.592]], 0.0055);
    if (s * Math.sign(X(0) - X(1)) > 0) for (let i = 0; i < 5; i++) flat(m, X, s, "slotDark", rect(8.15, 9.1, 0.62 + i * 0.045, 0.642 + i * 0.045), 0.0085);
    for (const d of [12.45, 16.4, 17.7]) flat(m, X, s, "seamDark", rect(d, d + 0.012, B, H), 0.0025);
    // the filler's recess and the red tail-lamp bracket by the joint
    flat(m, X, s, "slotDark", rect(lone ? 15.6 : 18.0, lone ? 15.9 : 18.3, 0.66, 0.84), 0.004);
    flat(m, X, s, "signPale", rect(lone ? 15.72 : 18.12, lone ? 15.76 : 18.16, 0.68, 0.82), 0.007);
  });
  m.scope("pan", () => {
    const y0 = 0.32, z = 1.22, q: Vec3[] = [[X(a), y0, -z], [X(b), y0, -z], [X(b), y0, z], [X(a), y0, z]];
    m.facets("under", [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [0, -1, 0]);
    for (const [d, k, d1] of [[a, 1, 6.45], [b, -1, b]] as const) {
      const w: Vec3[] = [[X(d1), B, -W], [X(d1), B, W], [X(d), y0, z], [X(d), y0, -z]];
      m.facets("under", [w[0]!, w[1]!, w[2]!, w[0]!, w[2]!, w[3]!], [k * Math.sign(X(0) - X(1)), -0.3, 0]);
    }
    // the engine and its gearbox, the tanks
    cube("caseDark", 7.4, 9.6, 0.24, y0 + 0.01, -0.85, 0.85);
    cube("caseDark", 13.0, 15.4, 0.26, y0 + 0.01, -0.95, 0.95);
    for (const s of [1, -1]) cube("caseGrey", 10.7, 12.12, 0.36, 0.44, ...side(s, 1.2, 1.4));
  });
}

/** All the car carries besides the kit's own body: XB the place of d behind its body's front end. */
export function carFittings(m: MeshBuilder, XB: At, cityjet: boolean, trucks: readonly number[]): void {
  const X: At = (d) => XB(d - JOIN), e = Math.sign(XB(0) - XB(1));
  // a lone car's middle lies at x = 0
  const lone = Math.abs(X(HALF_CAR)) < 0.01;
  m.scope("side paint", () => { for (const s of [1, -1]) m.scope(s > 0 ? "right" : "left", () => sidePaint(m, X, e, s, cityjet)); });
  m.scope("roof", () => roof(m, X, cityjet));
  m.scope("underfloor", () => underfloor(m, X, trucks.map((d) => d + JOIN), lone));
}

// ---------------------------------------------------------------------------
// the bogies: the motor bogie 1.9 m between its axles, the joint's trailing bogie 2.65 m, 770 mm wheels

export const WHEEL = 0.385;
const MOTOR_HALF = 0.95;
export const JOINT_HALF = 1.325;

function wheelset(m: MeshBuilder, x: number, discs: boolean): void {
  const N = 18, r = WHEEL, ay = r * Math.cos(Math.PI / N);
  m.scope("wheelset", () => {
    const axle = ngon(8, 0.08, 0, x, ay);
    m.sweep("steel", "z", axle, -0.92, axle, 0.92);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, r, 0, x, ay), side(s, 0.665, 0.8));
      extrude(m, "wheelPlate", "z", ngon(14, r * 0.8, 0, x, ay), side(s, 0.8, 0.818));
      extrude(m, "bogieFrame", "z", ngon(8, 0.12, 0, x, ay), side(s, 0.818, 0.855));
      if (discs) extrude(m, "damper", "z", ngon(12, 0.27, 0, x, ay), side(s, 0.3, 0.4));
    }
  });
}
/** The axle box at x, its guiding arm toward `k` (the bogie's middle), the rubber cone spring over it. */
function axleBox(m: MeshBuilder, x: number, s: number, k: number, top: number): void {
  const ay = WHEEL * Math.cos(Math.PI / 18);
  m.scope("axle box", () => {
    extrude(m, "bogieLight", "z", ngon(10, 0.165, 0, x, ay), side(s, 0.862, 1.14));
    extrude(m, "caseDark", "z", ngon(8, 0.1, 0, x, ay), side(s, 1.14, 1.18));
    const arm: Array<[number, number]> = [[x + k * 0.1, ay - 0.1], [x + k * 0.1, ay + 0.1], [x + k * 0.52, 0.5], [x + k * 0.52, 0.34]];
    extrude(m, "bogieLight", "z", k < 0 ? arm : arm.map((_, i): [number, number] => arm[3 - i]!), side(s, 0.92, 1.08));
    const at = (q: number): Ring => ngon(10, q, 0, x, s * 1.0);
    m.loft("rubberSpring", at(0.15), ay + 0.12, at(0.1), top - 0.1);
  });
}
function airSpring(m: MeshBuilder, x: number, s: number, y0: number): void {
  m.scope("air spring", () => {
    const at = (q: number): Ring => ngon(12, q, 0, x, s * 0.98);
    m.loft("rubberSpring", at(0.24), y0, at(0.3), y0 + 0.1, false);
    m.loft("rubberSpring", at(0.3), y0 + 0.1, at(0.25), y0 + 0.2);
    m.prism("caseDark", at(0.28), y0 + 0.2, BODY.grey + 0.04);
  });
}

function bogie(m: MeshBuilder, xc: number, half: number, motors: boolean): void {
  const top = WHEEL + 0.37, low = 0.54, tail = half + (motors ? 0.36 : 0.3);
  for (const k of [-1, 1]) wheelset(m, xc + k * half, !motors);
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      // the welded side beam, dropped between the axles
      const w = motors ? 0.3 : 0.62;
      const hi: readonly Pt[] = [[0, low], [w, low], [w + 0.22, top], [tail, top]], lo: readonly Pt[] = [[tail, top - 0.15], [half - 0.2, top - 0.2], [w + 0.06, 0.27], [0, 0.27]];
      for (const k of [-1, 1]) {
        const p = [...hi, ...lo].map((q): [number, number] => [xc + k * q[0], q[1]]);
        extrude(m, "bogieFrame", "z", k < 0 ? p : p.map((_, i): [number, number] => p[p.length - 1 - i]!), side(s, 0.9, 1.1));
        axleBox(m, xc + k * half, s, -k, top);
        // the brake's calliper, the cable to the axle box, the upright damper by the box
        block(m, "caseDark", xc + k * (half - 0.5) - 0.07, xc + k * (half - 0.5) + 0.07, 0.3, 0.6, ...side(s, 0.56, 0.89));
        const x = xc + k * (half + 0.1), run: Vec3[] = [[x, top - 0.02, s * 1.12], [x + k * 0.1, 0.58, s * 1.19], [x, 0.38, s * 1.2]];
        for (let i = 0; i < 2; i++) m.rod("hose", run[i]!, run[i + 1]!, 0.016, 5);
        const xd = xc + k * (half + 0.27);
        m.rod("damper", [xd, 0.34, s * 1.15], [xd, top, s * 1.15], 0.04, 8);
        block(m, "bogieLight", Math.min(xc + k * half, xd + k * 0.05), Math.max(xc + k * half, xd + k * 0.05), 0.28, 0.36, ...side(s, 1.0, 1.2));
      }
      // the bracket low on the frame and the yaw damper rising from it to the body
      const g = motors ? -1 : 1, x0 = xc + g * 0.02, x1 = xc + g * 0.78;
      m.rod("damper", [x0, 0.52, s * 1.24], [x0 + g * 0.45, 0.6, s * 1.24], 0.065, 8);
      m.rod("rail", [x0 + g * 0.45, 0.6, s * 1.24], [x1, 0.66, s * 1.24], 0.032, 8);
      block(m, "bogieLight", x0 - 0.05, x0 + 0.05, 0.32, 0.68, ...side(s, 1.09, 1.28));
      block(m, "caseGrey", x1 - 0.06, x1 + 0.06, 0.62, BODY.grey + 0.03, ...side(s, 1.13, 1.3));
      // the levelling rod with its white and red sleeve, the hoses up to the body
      const xr = xc - g * 0.38;
      m.rod("signPale", [xr, 0.62, s * 1.18], [xr, BODY.grey, s * 1.18], 0.02, 6);
      m.rod("red", [xr, 0.55, s * 1.18], [xr, 0.62, s * 1.18], 0.02, 6);
      for (const u of [0, 0.07]) m.rod("hose", [x1 - g * (0.12 + u), 0.95, s * 1.2], [x1 - g * 0.05, 0.62, s * 1.32], 0.012, 5);
      for (const x of motors ? [0] : [-0.45, 0.45]) airSpring(m, xc + x, s, low);
    }
    // the motor bogie's gear cases fill the frame; cross beams, headstocks
    if (motors) block(m, "caseDark", xc - 0.62, xc + 0.62, 0.5, 0.93, -0.72, 0.72);
    for (const x of [-0.22, 0.22]) block(m, "bogieFrame", xc + x - 0.12, xc + x + 0.12, 0.28, 0.52, -0.9, 0.9);
    for (const k of [-1, 1]) block(m, "bogieFrame", xc + k * (tail - 0.05) - 0.04, xc + k * (tail - 0.05) + 0.04, top - 0.14, top - 0.02, -0.9, 0.9);
  });
  if (motors) m.scope("gears", () => { for (const k of [-1, 1]) { const c = ngon(10, 0.22, 0, xc + k * half, 0.42); m.sweep("caseDark", "z", c, -0.24, c, 0.24); } });
}
/** The motor bogie behind the cab; under a lone car's inner end, 18.6 m behind the coupler, its own trailing bogie. */
export function carBogie(m: MeshBuilder, xc: number): void {
  const trailing = Math.abs(xc - (HALF_CAR - LONE_BOGIE)) < 0.01;
  bogie(m, xc, trailing ? JOINT_HALF : MOTOR_HALF, !trailing);
}
/** Where a lone car's own inner bogie stands. */
export const LONE_BOGIE = END - 2.0;
/** The trailing bogie under the joint. */
export function jointBogie(m: MeshBuilder, xc: number): void { bogie(m, xc, JOINT_HALF, false); }
