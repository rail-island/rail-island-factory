// The Taipei Metro C301's cab front (taipeiC301.ts): one painted surface (cabNose.ts through busFace.ts
// `drawFaceOn`) from the sill to the crown, with the ribbed buffer beam, the coupler and the gear under it.
// `lat` is metres from the centre line, the viewer's right positive (the car's -Z side); d metres behind the
// front's foot; y metres over the rail. Measured on assets/taipei-c301/ through the fitted cameras
// (taipeiC301Body.ts): the outlines on photo-c301-20240901.jpg (nearly head-on), the depths on the
// three-quarter views, the paint and the display of car 1034.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { CabNose, NoseLayer, NoseQuery, Pt } from "./cabNose.ts";
import { inRoundRect } from "./cabNose.ts";
import { drawFaceOn, type BusFace } from "./busFace.ts";
import { edgeAt, type SeriesCabFace } from "./seriesCab.ts";
import { halfSlice } from "./sliceBody.ts";
import { strokeText } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";
import { type At, BOTTOM, COUPLER_Y, FOLD, FRONT_BAND, FRONT_COUPLER, HEIGHT, JOIN, BAND, SET_COUPLER, section, SHOULDER } from "./taipeiC301Body.ts";

/** The centre line's rake and the brow, [y, d]. */
export const FACE_PROFILE: Pt[] = [[BOTTOM, 0.05], [1.25, 0.02], [1.67, 0], [2.2, 0.045], [2.9, 0.108], [3.2, 0.14], [3.36, 0.165], [3.45, 0.2], [3.52, 0.25], [3.57, 0.33], [3.6, 0.44], [HEIGHT, JOIN]];
const FLAT = 1.385;
const DEPTH = 0.28;

/** The dark mask's edge out from the centre line by height, and its arched top by the way out. */
const MASK_EDGE: Pt[] = [[1.8, 1.47], [2.24, 1.443], [3.01, 1.4], [3.1, 1.37], [3.16, 1.345], [3.205, 1.31], [3.24, 1.255], [3.275, 1.165], [3.315, 1.02], [3.35, 0.87], [3.38, 0.67], [3.4, 0.42], [3.41, 0]];
const MASK_FOOT = 1.795;
/** The emergency door: its frame's and its leaf's outline. */
const DOOR_FRAME = { hw: 0.548, y0: 1.01, y1: 3.135 };
const DOOR_LEAF = { hw: 0.467, y0: 1.106, y1: 3.06 };
const LAMPS = { y: 1.372, mid: 1.08, half: 0.255, h: 0.105, inner: 0.965, outer: 1.205 };

const layer = (mat: string, name: string, y0: number, y1: number, inside: (lat: number, y: number) => boolean): NoseLayer => ({
  mat, name, where: { face: true, y: [y0, y1] }, inside: (q: NoseQuery) => Math.abs(q.u) <= 2 && q.y >= y0 && q.y <= y1 && inside(q.lat, q.y),
});
const maskEdge = (y: number): number => {
  const e = edgeAt(MASK_EDGE, y), r = 0.08, t = MASK_FOOT + r - y;
  return t <= 0 ? e : e - r + Math.sqrt(Math.max(0, r * r - t * t));
};
/** The windscreens on both sides, `g` metres outside the glass; the outer edge leans in with the mask. */
const screen = (l: number, y: number, g: number): boolean => {
  const top = 2.85 + g, foot = 2.03 - g, a = 0.717 - g, b = 1.385 + g - ((y - 2.03) * 0.06) / 0.82, r = 0.06 + g * 0.8;
  return inRoundRect(l, y, (a + b) / 2, (top + foot) / 2, (b - a) / 2, (top - foot) / 2, r);
};
const LAYERS: NoseLayer[] = [
  { mat: "blue", name: "band", where: { y: [FRONT_BAND[0], FRONT_BAND[1]] }, inside: (q) => q.y >= FRONT_BAND[0] && q.y <= FRONT_BAND[1] },
  layer("mask", "mask", MASK_FOOT, 3.41, (l, y) => Math.abs(l) <= maskEdge(y)),
  layer("paneFrame", "screen frame", 1.98, 2.9, (l, y) => screen(Math.abs(l), y, 0.045)),
  layer("cabGlass", "screen", 2.02, 2.86, (l, y) => screen(Math.abs(l), y, 0)),
  layer("maskSeam", "display frame", 2.89, 3.15, (l, y) => inRoundRect(l, y, -1.01, 3.02, 0.352, 0.118, 0.03)),
  layer("blind", "display", 2.93, 3.11, (l, y) => inRoundRect(l, y, -1.01, 3.02, 0.318, 0.083, 0.012)),
];

/** The corners of an outline on the front, left foot first. */
const roundedBox = (hw: number, y0: number, y1: number, r: number): Pt[] => {
  const out: Pt[] = [];
  const at: ReadonlyArray<readonly [number, number, number]> = [[hw - r, y1 - r, 0], [-hw + r, y1 - r, 1], [-hw + r, y0 + r, 2], [hw - r, y0 + r, 3]];
  for (const [l, y, a] of at) for (let i = 0; i <= 3; i++) { const t = ((a + i / 3) * Math.PI) / 2; out.push([l + r * Math.cos(t), y + r * Math.sin(t)]); }
  return out;
};
/** A line on the skin from a to b, `t` wide, in pieces short enough to follow it. */
function strip(n: CabNose, mat: string, a: Pt, b: Pt, t: number, proud: number): void {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.ceil(l / 0.3)), qx = (-(b[1] - a[1]) / l) * (t / 2), qy = ((b[0] - a[0]) / l) * (t / 2), tris: Pt[] = [];
  for (let i = 0; i < k; i++) {
    const p: Pt = [a[0] + ((b[0] - a[0]) * i) / k, a[1] + ((b[1] - a[1]) * i) / k], q: Pt = [a[0] + ((b[0] - a[0]) * (i + 1)) / k, a[1] + ((b[1] - a[1]) * (i + 1)) / k];
    tris.push([p[0] + qx, p[1] + qy], [q[0] + qx, q[1] + qy], [q[0] - qx, q[1] - qy], [p[0] + qx, p[1] + qy], [q[0] - qx, q[1] - qy], [p[0] - qx, p[1] - qy]);
  }
  n.decal(mat, tris, proud);
}
function outline(n: CabNose, mat: string, pts: readonly Pt[], t: number, proud: number): void {
  for (let i = 0; i < pts.length; i++) strip(n, mat, pts[i]!, pts[(i + 1) % pts.length]!, t, proud);
}
const box = (w: number, h: number): Pt[] => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
const disc = (r: number, k: number): Pt[] => ngon(k, r, 0).map((p): Pt => [p[0], p[1]]);
const capsule = (half: number, r: number, k: number): Pt[] => {
  const out: Pt[] = [];
  for (const e of [1, -1]) for (let i = 0; i <= k; i++) { const t = -Math.PI / 2 + (i * Math.PI) / k; out.push([e * (half - r + r * Math.cos(t)), e * r * Math.sin(t)]); }
  return out;
};

/** "Tamsui" (dan, shui) as the matrix display wrote it, strokes in a unit cell [x, y]. */
const DAN: ReadonlyArray<ReadonlyArray<Pt>> = [
  [[0.05, 0.92], [0.2, 0.82]], [[0, 0.62], [0.15, 0.54]], [[0.02, 0.05], [0.2, 0.38]],
  [[0.64, 1], [0.6, 0.72], [0.36, 0.52]], [[0.62, 0.74], [0.95, 0.54]], [[0.42, 0.9], [0.46, 0.76]], [[0.88, 0.92], [0.76, 0.78]],
  [[0.64, 0.52], [0.6, 0.24], [0.32, 0]], [[0.62, 0.26], [0.98, 0]], [[0.4, 0.42], [0.45, 0.28]], [[0.9, 0.44], [0.78, 0.3]],
];
const SHUI: ReadonlyArray<ReadonlyArray<Pt>> = [[[0.5, 1], [0.5, 0.02], [0.36, 0.1]], [[0.08, 0.7], [0.38, 0.7], [0.06, 0.14]], [[0.92, 0.82], [0.58, 0.58], [0.96, 0.1]]];

function wiper(n: CabNose, foot: Pt, elbow: Pt, top: Pt, low: Pt): void {
  n.plate("wiper", foot[0], foot[1], box(0.15, 0.07), 0.03, 0.05);
  n.plate("wiper", foot[0], foot[1], disc(0.028, 8), 0.055, 0.04);
  strip(n, "wiper", foot, elbow, 0.022, 0.045);
  strip(n, "wiper", [foot[0] + 0.04, foot[1] + 0.02], [elbow[0] + 0.012, elbow[1] - 0.03], 0.012, 0.042);
  strip(n, "wiper", top, low, 0.02, 0.034);
}

function fittings(m: MeshBuilder, n: CabNose): void {
  m.scope("emergency door", () => {
    const f = DOOR_FRAME, l = DOOR_LEAF;
    outline(n, "maskSeam", roundedBox(f.hw, f.y0, f.y1, 0.05), 0.012, 0.004);
    outline(n, "maskSeam", roundedBox(l.hw, l.y0, l.y1, 0.02), 0.01, 0.004);
    strip(n, "frameBright", [-0.45, 1.112], [0.45, 1.112], 0.012, 0.007);
    for (let k = 0; k < 4; k++) n.plate("capSeam", -0.562, 1.2 + k * 0.17, box(0.018, 0.15), 0.014, 0.03);
    n.plate("handrail", 0, 1.052, box(0.085, 0.055), 0.025, 0.05);
    n.plate("capSeam", 0, 1.045, box(0.05, 0.02), 0.03, 0.02);
    n.plate("handrail", 0.51, 2.1, box(0.035, 0.06), 0.008, 0.02);
    n.plate("maskSeam", 0.51, 2.1, disc(0.011, 6), 0.013, 0.02);
  });
  m.scope("lamps", () => {
    for (const s of [-1, 1]) {
      outline(n, "blueSeam", [[s * 0.745, 1.22], [s * 1.395, 1.22], [s * 1.395, 1.52], [s * 0.745, 1.52]], 0.008, 0.004);
      n.plate("capSeam", s * LAMPS.mid, LAMPS.y, capsule(LAMPS.half + 0.012, LAMPS.h + 0.012, 7), 0.008, 0.04);
      n.plate("bumperDark", s * LAMPS.mid, LAMPS.y, capsule(LAMPS.half, LAMPS.h, 7), 0.012, 0.04);
      const at = { lat: s * LAMPS.mid, y: LAMPS.y };
      n.plate("lampRing", s * LAMPS.inner, LAMPS.y, disc(0.1, 16), 0.018, 0.04, at);
      n.plate("lampClear", s * LAMPS.inner, LAMPS.y, disc(0.086, 14), 0.024, 0.02, at);
      n.plate("capSeam", s * LAMPS.outer, LAMPS.y, disc(0.095, 16), 0.018, 0.04, at);
      n.plate("lampRed", s * LAMPS.outer, LAMPS.y, disc(0.078, 14), 0.024, 0.02, at);
    }
  });
  m.scope("marker lamps", () => {
    for (const s of [-1, 1]) {
      n.plate("maskSeam", s * 1.017, 3.217, disc(0.072, 12), 0.012, 0.04);
      n.plate("lampRing", s * 1.017, 3.217, disc(0.063, 12), 0.03, 0.05);
      n.plate("amber", s * 1.017, 3.217, disc(0.045, 12), 0.05, 0.05);
    }
    // the dark box over the door
    n.plate("maskSeam", 0, 3.275, box(0.19, 0.2), 0.05, 0.1);
    n.plate("capSeam", 0, 3.275, box(0.15, 0.135), 0.054, 0.02);
    n.plate("topLens", 0, 3.285, box(0.13, 0.085), 0.06, 0.02);
  });
  m.scope("display", () => {
    [DAN, SHUI].forEach((glyph, i) => { for (const line of glyph) for (let k = 0; k + 1 < line.length; k++) {
      const at = (p: Pt): Pt => [-1.2 + i * 0.25 + p[0] * 0.13, 2.96 + p[1] * 0.12];
      strip(n, "destination", at(line[k]!), at(line[k + 1]!), 0.011, 0.005);
    } });
  });
  m.scope("set number", () => n.decal("setDigits", strokeText("104", -1.35, 2.05, 0.075, 0.055, 0.03, false, 0.012).map(([u, v]): Pt => [u, v]), 0.006));
  // both blades wipe toward the viewer's right
  m.scope("wipers", () => {
    wiper(n, [-1.031, 1.828], [-0.846, 2.485], [-0.827, 2.734], [-0.85, 2.206]);
    wiper(n, [1.001, 1.842], [1.372, 2.418], [1.36, 2.624], [1.335, 2.154]);
    for (const [l, y] of [[-1.235, 1.873], [0.767, 1.874]] as Pt[]) n.plate("wiper", l, y, disc(0.02, 8), 0.025, 0.04);
  });
}

const SECTION = halfSlice(section("dm1"), JOIN).slice(1);
const FACE: BusFace = {
  face: {
    dJoin: JOIN, dSide: 0.5, profile: FACE_PROFILE,
    corner: SECTION.map(([z, y]): Pt => [y, Math.max(0.05, z - FLAT)]),
    cornerDepth: [[BOTTOM, DEPTH], [SHOULDER, DEPTH], [3.4, 0.2], [HEIGHT, 0.1]],
    bulge: [[BOTTOM, 0.09], [SHOULDER, 0.09], [HEIGHT, 0.02]],
    cols: [4, 4, 1, 1], rowCrossings: true, tolerance: 0.009,
    rows: [1.25, 1.67, 2.2, 2.9, 3.2, 3.36, 3.45, 3.52, 3.57, 3.6], roofFrom: HEIGHT + 1, panes: [], layers: LAYERS, fittings,
  } satisfies SeriesCabFace,
  bands: [[0, HEIGHT + 1, "cap"]], roof: "cap",
};

/** The front plane's depth at `lat` near the foot: the bow of the beam under it. */
const bow = (lat: number): number => 0.05 + 0.09 * (lat / FLAT) ** 2;

/** The black ribbed beam across the front's foot. */
function beam(m: MeshBuilder, X: At): void {
  const bar = (mat: string, y0: number, y1: number, out: number, hw: number, back: number): void => {
    const ring: Array<[number, number]> = [];
    for (let i = 0; i <= 8; i++) { const l = -hw + (2 * hw * i) / 8; ring.push([X(bow(l) - out), l]); }
    ring.push([X(back), hw], [X(back), -hw]);
    const plan = ring.reverse();
    m.prism(mat, plan, y0, y1);
    m.cap(mat, plan, y0, false);
  };
  bar("bumperDark", 0.862, 1.008, 0.075, 1.425, 0.3);
  for (const [a, b] of [[0.858, 0.892], [0.916, 0.944], [0.966, 1.012]] as Pt[]) bar("bumper", a, b, 0.115, 1.44, 0.29);
  block(m, "caseDark", X(0.1), X(0.02), 1.012, 1.04, 1.08, 1.18);
}

/** The coupler: the flat plate with its hook, pin and wire box, and the bar behind it. */
function coupler(m: MeshBuilder, X: At, face: number): void {
  const z = 0.205;
  const plate: Pt[] = [[-z, 0.81], [z, 0.81], [z - 0.02, 0.64], [0.265, 0.6], [0.265, 0.555], [-0.265, 0.555], [-0.265, 0.6], [-z + 0.02, 0.64]];
  // the plate over its wide foot
  m.sweep("coupler", "x", [[-z, 0.81], [z, 0.81], [z - 0.02, 0.62], [-z + 0.02, 0.62]], X(face + 0.12), [[-z, 0.81], [z, 0.81], [z - 0.02, 0.62], [-z + 0.02, 0.62]], X(face + 0.02));
  m.sweep("coupler", "x", [plate[7]!, plate[2]!, plate[3]!, plate[4]!, plate[5]!, plate[6]!], X(face + 0.12), [plate[7]!, plate[2]!, plate[3]!, plate[4]!, plate[5]!, plate[6]!], X(face + 0.021));
  block(m, "couplerDark", X(face + 0.03), X(face + 0.012), 0.655, 0.745, -0.125, -0.02);
  block(m, "caseGrey", X(face + 0.03), X(face), 0.67, 0.74, 0.04, 0.15);
  const pin = ngon(10, 0.022, 0, 0.09, 0.705);
  m.sweep("couplerDark", "x", pin, X(face + 0.01), pin, X(face - 0.025));
  block(m, "couplerDark", X(face + 0.45), X(face + 0.11), 0.6, 0.79, -0.13, 0.13);
  const bar = ngon(8, 0.09, Math.PI / 8, 0, COUPLER_Y);
  m.sweep("couplerDark", "x", bar, X(1.2), bar, X(face + 0.44));
  block(m, "underframe", X(1.3), X(1.0), 0.55, BOTTOM + 0.01, -0.35, 0.35);
}

/** The gear hanging under the front: the grey box, the horn, the guard bar and its hangers. */
function lowerGear(m: MeshBuilder, X: At): void {
  m.scope("junction box", () => {
    block(m, "caseGrey", X(0.45), X(0.14), 0.52, 0.8, ...side(1, 0.645, 0.94));
    block(m, "underframe", X(0.4), X(0.2), 0.79, BOTTOM + 0.005, ...side(1, 0.7, 0.88));
    block(m, "label", X(0.15), X(0.132), 0.68, 0.73, ...side(1, 0.73, 0.86));
  });
  m.scope("horn", () => {
    const [a, b] = [ngon(12, 0.075, 0, -0.885, 0.72), ngon(12, 0.03, 0, -0.885, 0.72)];
    m.sweep("tank", "x", b, X(0.4), a, X(0.12));
    m.sweep("under", "x", ngon(12, 0.058, 0, -0.885, 0.72), X(0.13), ngon(12, 0.058, 0, -0.885, 0.72), X(0.115));
    block(m, "underframe", X(0.36), X(0.3), 0.74, BOTTOM + 0.005, -0.91, -0.86);
  });
  m.scope("guard", () => {
    block(m, "caseDark", X(0.62), X(0.54), 0.12, 0.19, -0.66, 0.66);
    for (const s of [-1, 1]) {
      block(m, "caseDark", X(0.62), X(0.55), 0.18, BOTTOM + 0.005, ...side(s, 0.57, 0.64));
      m.rod("caseDark", [X(0.6), 0.32, s * 0.6], [X(1.15), BOTTOM, s * 0.6], 0.03, 6);
    }
  });
}

/** The whole front; X(d) is d metres behind its foot. */
export function drawFront(m: MeshBuilder, X: At): void {
  m.scope("front", () => drawFaceOn(m, FACE, 1, X(0), SECTION));
  m.scope("anticlimber", () => beam(m, X));
  m.scope("front coupler", () => coupler(m, X, -FRONT_COUPLER));
  m.scope("under the front", () => lowerGear(m, X));
  // the seam between the front's moulding and the car's own side
  m.scope("front seam", () => { for (const s of [1, -1]) block(m, "seam", X(JOIN + 0.006), X(JOIN - 0.006), BOTTOM + 0.07, FOLD, ...side(s, 1.575, 1.5872)); });
}

// ---------------------------------------------------------------------------
// the set end

/** The dark field over the flat end, [lat, y], and the centre door in its three-piece panel, a little to the viewer's right. */
const SET_MASK: Pt[] = [[-1.34, 1.96], [1.36, 1.96], [1.395, 1.995], [1.31, 3.11], [1.27, 3.19], [1.17, 3.265], [0.95, 3.35], [0.68, 3.425], [0.35, 3.48], [0, 3.5], [-0.35, 3.48], [-0.68, 3.425], [-0.95, 3.35], [-1.17, 3.265], [-1.27, 3.19], [-1.31, 3.11], [-1.375, 1.995]];
const SET_MID = 0.065;

/**
 * The leading end of the intermediate motor car, where a three-car set ends or meets the other set: a flat steel
 * wall with a dark field, a door with a round-cornered window, the band, the lamps in two tubes, the jumper sockets
 * and the ribbed beam. Measured on car 3014 (photo-taipei-mrt-train-c301-3carset-no-3014.jpg, photo-3014-night.jpg).
 */
export function drawSetEnd(m: MeshBuilder, X: At): void {
  const at = (p: Pt, out: number): Vec3 => [X(-out), p[1], -p[0]];
  const plate = (mat: string, pts: readonly Pt[], out: number, deep = 0.02): void => m.slab(mat, pts.map((p) => at(p, out)), [X(deep) - X(0), 0, 0]);
  const line = (mat: string, a: Pt, b: Pt, t: number, out: number): void => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), q: Pt = [(-(b[1] - a[1]) / l) * (t / 2), ((b[0] - a[0]) / l) * (t / 2)];
    const c: Vec3[] = [at([a[0] + q[0], a[1] + q[1]], out), at([b[0] + q[0], b[1] + q[1]], out), at([b[0] - q[0], b[1] - q[1]], out), at([a[0] - q[0], a[1] - q[1]], out)];
    m.facets(mat, [c[0]!, c[1]!, c[2]!, c[0]!, c[2]!, c[3]!], [X(-1) - X(0), 0, 0]);
  };
  const move = (pts: readonly Pt[], l: number, y: number): Pt[] => pts.map((p): Pt => [p[0] + l, p[1] + y]);
  m.scope("panel", () => {
    plate("mask", SET_MASK, 0.008);
    plate("blue", [[-1.575, BAND[0]], [1.575, BAND[0]], [1.572, 1.65], [1.555, BAND[1]], [-1.555, BAND[1]], [-1.572, 1.65]], 0.008);
    for (const s of [-1, 1]) {
      const l = SET_MID + s * 0.765;
      line("capSeam", [l, 1.02], [l, 3.41], 0.012, 0.012);
      for (let k = 0; k < 7; k++) plate("handrail", move(disc(0.014, 6), l + s * 0.022, 1.5 + k * 0.27), 0.016, 0.01);
      line("capSeam", [l, 2.38], [s * 1.46, 2.38], 0.01, 0.012);
    }
  });
  m.scope("end door", () => {
    const [a, b] = [SET_MID - 0.515, SET_MID + 0.515];
    for (const [p, q] of [[[a, 1.06], [b, 1.06]], [[a, 3.01], [b, 3.01]], [[a, 1.06], [a, 3.01]], [[b, 1.06], [b, 3.01]]] as Array<[Pt, Pt]>) line("capSeam", p, q, 0.012, 0.012);
    for (let k = 0; k < 4; k++) plate("handrail", move(box(0.02, 0.13), a - 0.012, 1.2 + k * 0.53), 0.018, 0.012);
    plate("capSeam", move(roundedBox(0.365, -0.435, 0.435, 0.19), SET_MID + 0.015, 2.455), 0.016, 0.012);
    plate("gasket", move(roundedBox(0.335, -0.405, 0.405, 0.165), SET_MID + 0.015, 2.455), 0.022, 0.012);
    plate("glass", move(roundedBox(0.295, -0.365, 0.365, 0.13), SET_MID + 0.015, 2.455), 0.028, 0.012);
    line("wiper", [SET_MID + 0.02, 1.86], [SET_MID + 0.18, 2.35], 0.022, 0.05);
    line("wiper", [SET_MID + 0.14, 2.13], [SET_MID + 0.2, 2.7], 0.02, 0.036);
    plate("wiper", move(box(0.09, 0.05), SET_MID + 0.01, 1.85), 0.045, 0.045);
  });
  m.scope("lamp tubes", () => {
    for (const s of [-1, 1]) {
      const l = s * 1.09, y = 1.23, tube = move(capsule(0.235, 0.145, 6), l, y);
      plate("lampRim", tube, 0.19, 0.2);
      plate("bumperDark", move(capsule(0.205, 0.115, 6), l, y), 0.194, 0.01);
      plate("lampClear", move(disc(0.092, 16), l - s * 0.1, y), 0.2, 0.01);
      plate("lampRed", move(disc(0.085, 16), l + s * 0.105, y), 0.2, 0.01);
      // the jumper sockets over them
      plate("lampRim", move(disc(0.105, 16), s * 1.395, 1.56), 0.03, 0.03);
      plate("bumperDark", move(disc(0.035, 10), s * 1.395, 1.56), 0.034, 0.01);
      // the amber lamps on their brackets at the corners
      block(m, "caseDark", X(0.02), X(-0.05), 2.76, 3.0, ...side(s, 1.37, 1.405));
      const lens = (r: number): Pt[] => ngon(10, r, 0, s * 1.385, 2.95).map((p): Pt => [p[0], p[1]]);
      m.sweep("lampRim", "x", lens(0.062), X(0), lens(0.062), X(-0.09));
      m.sweep("amber", "x", lens(0.05), X(-0.08), lens(0.05), X(-0.105));
    }
    plate("label", move(box(0.16, 0.05), -1.16, 1.66), 0.014, 0.01);
    plate("lampRed", move(box(0.16, 0.045), -1.16, 1.58), 0.014, 0.01);
  });
  m.scope("beam", () => {
    block(m, "bumperDark", X(0.05), X(-0.05), 0.835, 0.995, -1.545, 1.545);
    for (const [y0, y1] of [[0.83, 0.868], [0.896, 0.928], [0.956, 1.0]] as Pt[]) block(m, "bumper", X(0.04), X(-0.09), y0, y1, -1.555, 1.555);
  });
  m.scope("set coupler", () => coupler(m, X, -SET_COUPLER));
  m.scope("hoses", () => {
    for (const [a, b] of [[-0.62, -0.32], [0.36, 0.55]] as Pt[]) {
      const pts: Vec3[] = [[X(0.1), 0.8, -a], [X(-0.12), 0.45, -a], [X(-0.18), 0.36, -(a + b) / 2], [X(-0.12), 0.45, -b], [X(0.1), 0.7, -b]];
      for (let i = 0; i + 1 < pts.length; i++) m.rod("hose", pts[i]!, pts[i + 1]!, 0.014, 5);
    }
    block(m, "caseGrey", X(0.35), X(0.02), 0.6, 0.84, ...side(1, 0.62, 1.0));
    // the bracket the hoses to the other set come out of
    block(m, "caseDark", X(0.14), X(-0.006), 0.33, 0.57, -0.2, 0.2);
    block(m, "caseDark", X(0.14), X(0.08), 0.56, BOTTOM + 0.005, -0.2, 0.2);
  });
}
