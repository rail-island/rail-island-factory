// The cab of the Namo Bharat (Alstom, Savli), from its tip to the seam behind the crew door
// (docs/models/india-trains.md). Measured with cameras fitted together to the three front photographs
// of assets/ncrtc-namo-bharat/ (SOURCES.md): 21 points agree within 2 px, and every outline below,
// traced in two or three pictures and laid on this surface, within about 5 cm. The scale is the 3.2 m
// width and the 22 m cars. d metres run back from 0.3 m ahead of the tip (FRONT), y up from the rail, z out from the centre.
//
// The surface is a chart (noseChart.ts): u round the section is 0 the crown, 1 the ridge between the
// front's top and the side (it runs up from the coupler cover's corner between the lamp and the red
// chevron), 2 the widest height, 3 the hem, 4 the centre line below.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { between, curve, line, NoseChart, smooth, strip, type PaintField } from "./noseChart.ts";

type At = (d: number) => number;

/** The cars' section behind the cab: hem, tuck, waist, gutter and the roof's crown. */
export const BODY = { W: 1.6, Y: 1.35, S: 3.55, C: 3.86, lean: 0.955, B: 0.845, A: 0.98, wa: 0.985, wl: 0.965, roofPower: 2.2, arc: 8 } as const;
/** The seam between the painted cab and the steel body. */
export const JOIN = 3.43;
/** The cab's roof stands higher than the cars': its crown at the seam. */
export const CAB_CROWN = 4.05;

/** The blunt tip: the d are measured from where the front's outlines cross ahead of it. */
export const FRONT = 0.3;
const TIP = 0.95;
const TOP = smooth([[FRONT, TIP], [0.306, 1.03], [0.33, 1.13], [0.39, 1.29], [0.46, 1.45], [0.54, 1.6], [0.62, 1.725], [0.67, 1.79], [0.73, 1.845], [0.85, 1.93], [1.0, 2.06], [1.2, 2.27], [1.5, 2.55], [1.95, 2.95], [2.44, 3.41], [2.75, 3.68], [3.05, 3.89], [JOIN, CAB_CROWN]]);
const BOTTOM = smooth([[FRONT, TIP], [0.306, 0.89], [0.335, 0.81], [0.4, 0.7], [0.5, 0.59], [0.63, 0.49], [0.82, 0.42], [1.1, 0.39], [1.8, 0.43], [2.4, 0.58], [2.9, 0.74], [JOIN, BODY.B]]);
const HALF = smooth([[FRONT, 0], [0.306, 0.27], [0.325, 0.46], [0.365, 0.64], [0.43, 0.79], [0.52, 0.89], [0.64, 0.97], [0.77, 1.02], [0.86, 1.05], [1.1, 1.13], [1.86, 1.29], [2.4, 1.43], [2.8, 1.53], [3.15, 1.585], [JOIN, BODY.W]]);
const WAIST = smooth([[FRONT, TIP], [0.5, 1.03], [0.8, 1.14], [2, 1.28], [JOIN, BODY.Y]]);
const RIDGE = smooth([[FRONT, TIP], [0.33, 1.08], [0.42, 1.28], [0.55, 1.47], [0.66, 1.57], [0.77, 1.64], [1.0, 1.8], [1.36, 2.08], [1.65, 2.34], [2, 2.7], [2.44, 3.1], [3, 3.42], [JOIN, BODY.S]]);
const LEAN: readonly Pt[] = [[FRONT, 1], [0.45, 0.94], [0.77, 0.89], [1.36, 0.93], [2, 0.955], [JOIN, BODY.lean]];
const CREST: readonly Pt[] = [[FRONT, 2.2], [0.77, 2.7], [2.44, 2.5], [JOIN, BODY.roofPower]];
const TURN: readonly Pt[] = [[2, 0], [2.25, 0.2], [2.5, 0.42], [2.75, 0.64], [3, 0.82], [4, 1]];
const [HEM_Y, HEM_Z]: [readonly Pt[], readonly Pt[]] = [[[2, 0], [2.5, (BODY.Y - BODY.A) / (BODY.Y - BODY.B)], [3, 1], [4, 1]], [[2, 1], [2.5, BODY.wa], [3, BODY.wl], [4, 0]]];

function section(u: number, d: number): Pt {
  const w = HALF(d), lean = edgeAt(LEAN, d), q = 2 / edgeAt(CREST, d);
  if (u <= 1) {
    const a = (u * Math.PI) / 2, y = RIDGE(d);
    return [y + (TOP(d) - y) * Math.max(0, Math.cos(a)) ** q, w * lean * Math.sin(a) ** q];
  }
  if (u <= 2) { const y = RIDGE(d), t = u - 1; return [y + (WAIST(d) - y) * t, w * (lean + (1 - lean) * t)]; }
  const a = (edgeAt(TURN, u) * Math.PI) / 2, n = 2 / 2.4, y = WAIST(d), h = y - BOTTOM(d);
  const p: Pt = [y - h * Math.sin(a) ** n, w * Math.max(0, Math.cos(a)) ** n];
  // under the chin a round bowl, from there back the cars' own hem
  const t = Math.max(0, Math.min(1, (d - 0.5) / 1.3)), k = t * t * (3 - 2 * t);
  return [p[0] + (y - h * edgeAt(HEM_Y, u) - p[0]) * k, p[1] + (w * edgeAt(HEM_Z, u) - p[1]) * k];
}

const ROWS: readonly number[] = [FRONT, 0.306, 0.325, 0.355, 0.4, 0.46, 0.53, 0.6, 0.67, 0.77, 0.88, 1.02, 1.2, 1.4, 1.65, 1.95, 2.2, 2.44, 2.7, 2.95, 3.2, JOIN];
const COLS: readonly number[] = [0, 0.14, 0.27, 0.39, 0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.25, 1.6, 2, 2.25, 2.5, 2.75, 3, 4];
export const CHART = new NoseChart({ section, uMax: 4, rows: ROWS, cols: COLS, core: (d) => WAIST(d) });

// ---------------------------------------------------------------------------
// the paint's outlines: [z, d] on the front's top, [d, y] on the sides, [z, y] seen from ahead

/** The black front pane, wider toward the roof: from its foot up its edge to the rear corner, close to the seam on the roof. */
const BLACK: readonly Pt[] = [[0, 0.905], [0.28, 0.915], [0.4, 0.955], [0.5, 1.11], [0.66, 1.46], [0.8, 1.88], [0.87, 2.12], [0.94, 2.44], [1.0, 2.7], [1.06, 2.98], [1.09, 3.13], [1.1, 3.3], [1.06, 3.375], [0.6, 3.4], [0, 3.408]];
/** Where the windscreen ends in it: the line over the display, the line over the wiper's cowl. */
const [GLASS_TOP, GLASS_FOOT] = [2.44, 1.085];
/** The bright frame round the pane's lower half. */
const FRAME: readonly Pt[] = [[0, 0.725], [0.2, 0.728], [0.36, 0.745], [0.46, 0.8], [0.57, 0.97], [0.68, 1.17], [0.79, 1.4], [0.865, 1.75], [0.905, 2.1], [0.95, 2.44]];
/** The lamp unit [z, d]: its point toward the centre, its inner and its outer edge back to the rear point. */
const LAMP_IN: readonly Pt[] = [[0.6, 0.74], [0.655, 0.91], [0.725, 1.09], [0.79, 1.25], [0.85, 1.35], [0.97, 1.42], [1.11, 1.5]];
const LAMP_OUT: readonly Pt[] = [[0.6, 0.74], [0.73, 0.79], [0.84, 0.845], [0.89, 0.91], [0.95, 1.05], [1.03, 1.27], [1.11, 1.5]];
/** The one round lamp in it, centre and radii [z, d]: white ahead; at the train's tail the photographs show the same lamp red, here the ring round it. */
const LENS = { z: 0.808, d: 0.99, rz: 0.1, rd: 0.076 } as const;
/** The panel joint over the lamp unit, from the frame out over the ridge [z, d], and down the side to the chevron's notch [d, y]. */
const LAMP_JOINT: readonly Pt[] = [[0.83, 1.4], [0.93, 1.475], [1.04, 1.55]];
const LAMP_JOINT_SIDE: readonly Pt[] = [[1.655, 2.4], [1.75, 2.29], [1.83, 2.17], [1.87, 2.02], [1.88, 1.87]];
/** The coupler cover's joint, from the middle of its top round the corner down to the hem, and across its foot. */
const COVER: readonly Pt[] = [[0, 1.752], [0.3, 1.743], [0.56, 1.722], [0.75, 1.695], [0.87, 1.65], [0.925, 1.585], [0.96, 1.48], [0.99, 1.34], [1.03, 1.16], [1.03, 1.0], [0.99, 0.83], [0.945, 0.7]];
const COVER_FOOT: readonly Pt[] = [[0.945, 0.7], [0.82, 0.635], [0.66, 0.595], [0.4, 0.575], [0, 0.57]];
/** The red chevron [d, y], its point forward: its outer edge up to the mirror, the notch, the upper arm's inner edge, the lower arm. */
const NOTCH: Pt = [1.865, 1.87];
const ARM_TOP: readonly Pt[] = [[1.13, 1.52], [1.16, 1.58], [1.32, 1.76], [1.5, 1.95], [1.78, 2.225], [2.13, 2.52], [2.42, 2.76], [2.63, 2.93]];
const ARM_IN: readonly Pt[] = [NOTCH, [2.09, 2.23], [2.3, 2.49], [2.46, 2.67], [2.63, 2.87]];
const LOW_TOP: readonly Pt[] = [NOTCH, [2.0, 1.845], [2.3, 1.87], [2.6, 1.92], [JOIN, 1.98]];
const LOW_FOOT: readonly Pt[] = [[1.13, 1.52], [1.17, 1.485], [1.4, 1.485], [1.76, 1.555], [2.08, 1.62], [2.4, 1.71], [2.7, 1.79], [JOIN, 1.87]];
/** The crew door's recess, its upper corners cut. */
const DOOR = { d: [2.87, 3.27], y: [1.12, 3.06], deep: 0.1 } as const;
const DOOR_TOP: readonly Pt[] = [[DOOR.d[0], 2.99], [DOOR.d[0] + 0.06, DOOR.y[1]], [DOOR.d[1] - 0.06, DOOR.y[1]], [DOOR.d[1], 2.99]];

const HOLE = "hole";
const above = (t: readonly Pt[]): Pt[] => t.map(([z, d]): Pt => [CHART.uAtZ(d, z), d]);
const zero = (p: Pt): Pt => [0, p[1]];
const front = (t: readonly Pt[]): Pt[] => t.map(([z, y]) => CHART.ofFront(z, y));
/** Between two edges [d, y] of the side that both run back from the first's front to its rear. */
const field = (a: readonly Pt[], b: readonly Pt[]): Pt[][] => strip(CHART.side(a, b), CHART.side(b, a));

function fieldsOf(): PaintField[] {
  const glassEdge = BLACK.filter((p) => p[1] > GLASS_FOOT && p[1] < GLASS_TOP && p[0] > 0.4);
  const inset = (t: readonly Pt[], by: number): Pt[] => t.map(([z, d]): Pt => [Math.max(0, z - by), d]);
  const glass = above(inset([[0.483, GLASS_FOOT], ...glassEdge, [0.94, GLASS_TOP]], 0.02));
  const black = above(BLACK), frame = above(FRAME);
  const across = (d: number, z: number, w: number): Pt[][] => between(above([[0, d], [z * 0.5, d], [z, d]]), above([[0, d + w], [z * 0.5, d + w], [z, d + w]]));
  const [lampIn, lampOut] = [above(LAMP_IN), above(LAMP_OUT)];
  const mid = LAMP_IN.map((p, i): Pt => { const q = LAMP_OUT[i]!; return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; });
  // the unit's dark rim: its outline drawn in toward its middle line
  const drawnIn = (t: readonly Pt[], k: number): Pt[] => above(t.map((p, i): Pt => [p[0] + (mid[i]![0] - p[0]) * k + (0.83 - p[0]) * 0.05, p[1] + (mid[i]![1] - p[1]) * k + (1.08 - p[1]) * 0.05]));
  const disc = (z: number, d: number, rz: number, rd: number): Pt[] => above(Array.from({ length: 16 }, (_, i): Pt => { const w = (i / 16) * 2 * Math.PI; return [z + rz * Math.sin(w), d + rd * Math.cos(w)]; }));
  const seamLine = front(curve(COVER)), low = seamLine[seamLine.length - 1]!;
  return [
    { mat: HOLE, parts: field(DOOR_TOP, [[DOOR.d[0], DOOR.y[0]], [DOOR.d[1], DOOR.y[0]]]) },
    { mat: "lampHead", parts: [disc(LENS.z, LENS.d, LENS.rz, LENS.rd)] },
    { mat: "lampTail", parts: [disc(LENS.z, LENS.d, LENS.rz * 1.24, LENS.rd * 1.24)] },
    { mat: "lampLens", parts: between(drawnIn(LAMP_IN, 0.12), drawnIn(LAMP_OUT, 0.12)) },
    { mat: "lampRim", parts: between(lampIn, lampOut) },
    { mat: "screenLine", parts: [...across(GLASS_TOP, 0.925, 0.014), ...across(GLASS_FOOT - 0.012, 0.46, 0.012), ...across(2.06, 0.8, 0.012)] },
    { mat: "screenGlass", parts: between(glass, glass.map(zero)) },
    { mat: "screenBlack", parts: between(black, black.map(zero)) },
    { mat: "frame", parts: between(frame, frame.map(zero)) },
    { mat: "seam", parts: [...line(frame, 0.016), ...line([...above(LAMP_JOINT), ...LAMP_JOINT_SIDE.map((p) => CHART.ofSide(p))], 0.014)] },
    { mat: "coverSeam", parts: [...line(seamLine, 0.024, 1.2), ...line([low, [low[0] + 0.12, low[1] - 0.01], [low[0] + 0.24, low[1] - 0.03]], 0.024, 1.2), ...line(front(COVER_FOOT), 0.02, 1.2)] },
    { mat: "red", parts: [
      ...field(ARM_TOP.filter((p) => p[0] < NOTCH[0]).concat([[NOTCH[0], edgeAt(ARM_TOP, NOTCH[0])]]), LOW_FOOT.filter((p) => p[0] < NOTCH[0]).concat([[NOTCH[0], edgeAt(LOW_FOOT, NOTCH[0])]])),
      ...field([[NOTCH[0], edgeAt(ARM_TOP, NOTCH[0])], ...ARM_TOP.filter((p) => p[0] > NOTCH[0])], ARM_IN),
      ...field(LOW_TOP, [[NOTCH[0], edgeAt(LOW_FOOT, NOTCH[0])], ...LOW_FOOT.filter((p) => p[0] > NOTCH[0])]),
    ] },
    { mat: "coverSeam", parts: between([[0, JOIN - 0.022], [3, JOIN - 0.022]], [[0, JOIN], [3, JOIN]]) },
  ];
}

// ---------------------------------------------------------------------------
// on the skin

/** "ncrtc" in lower case, strokes [u0, v0, u1, v1] in units of the letters' height; each letter's advance. */
const LETTERS: Readonly<Record<string, ReadonlyArray<readonly [number, number, number, number]>>> = {
  n: [[0.08, 0, 0.08, 1], [0.08, 0.8, 0.3, 0.95], [0.3, 0.95, 0.55, 0.95], [0.55, 0.95, 0.68, 0.75], [0.68, 0.75, 0.68, 0]],
  c: [[0.72, 0.93, 0.35, 0.93], [0.35, 0.93, 0.1, 0.7], [0.1, 0.7, 0.1, 0.3], [0.1, 0.3, 0.35, 0.07], [0.35, 0.07, 0.72, 0.07]],
  r: [[0.08, 0, 0.08, 1], [0.08, 0.72, 0.28, 0.93], [0.28, 0.93, 0.5, 0.93]],
  t: [[0.22, 1.35, 0.22, 0.25], [0.22, 0.25, 0.36, 0.07], [0.36, 0.07, 0.56, 0.07], [0.02, 0.93, 0.54, 0.93]],
};
const WORD: ReadonlyArray<readonly [string, number]> = [["n", 0], ["c", 1.02], ["r", 2.02], ["t", 2.72], ["c", 3.5]];

function details(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1));
  const onTop = (z: number, d: number, proud: number): Vec3 => CHART.off(X, CHART.uAtZ(d, Math.abs(z)), d, z < 0 ? -1 : 1, proud);
  const topDecal = (mat: string, tris: readonly Pt[], proud: number): void => m.facets(mat, tris.map(([z, d]) => onTop(z, d, proud)), [e * 0.5, 1, 0]);
  const patch = (z0: number, z1: number, d0: number, d1: number, n = 2): Pt[] => Array.from({ length: n }, (_, i): Pt[] => { const [a, b] = [z0 + ((z1 - z0) * i) / n, z0 + ((z1 - z0) * (i + 1)) / n]; return [[a, d0], [b, d0], [b, d1], [a, d0], [b, d1], [a, d1]]; }).flat();
  // the destination display behind the pane's head
  m.scope("display", () => {
    for (const s of [1, -1]) {
      const [a, b] = s > 0 ? [0.05, 0.5] : [-0.48, -0.05];
      topDecal("amber", patch(a, b, 2.16, 2.285), 0.006);
    }
    topDecal("sensor", patch(-0.11, 0.1, 2.67, 2.85), 0.006);
  });
  // the operator's name in blue on the cover, its emblem after it, read from ahead
  m.scope("operator's name", () => {
    const [z0, y0, h] = [0.52, 1.44, 0.108], w = 0.085;
    /** A stroke's quad on the cover: v up the slope, u to the reader's right. */
    const place = (z: number, y: number): Vec3 => { const p = CHART.ofFront(Math.abs(z), y); return CHART.off(X, p[0], p[1], z < 0 ? -1 : 1, 0.006); };
    const quad = (mat: string, z1: number, y1: number, z2: number, y2: number, t: number): void => {
      const l = Math.hypot(z2 - z1, y2 - y1), [nz, ny] = [(-(y2 - y1) / l) * t, ((z2 - z1) / l) * t];
      const [a, b, c, d] = [place(z1 - nz, y1 - ny), place(z2 - nz, y2 - ny), place(z2 + nz, y2 + ny), place(z1 + nz, y1 + ny)];
      m.facets(mat, [a, b, c, a, c, d], [e, 0.4, 0]);
    };
    const across = 1.29 * h;
    for (const [letter, at] of WORD) for (const [u0, v0, u1, v1] of LETTERS[letter]!) quad("logoBlue", z0 - (at + u0) * across, y0 + v0 * h, z0 - (at + u1) * across, y0 + v1 * h, w * h);
    // the emblem: a globe of small tiles, blue on the letters' side and orange on the other
    const TILES: ReadonlyArray<readonly [string, number, number]> = [["logoBlue", -0.105, 1], ["logoBlue", -0.16, 3], ["logoBlue", -0.215, 5], ["logoOrange", -0.275, 4], ["logoOrange", -0.33, 3], ["logoOrange", -0.385, 1]];
    for (const [mat, z, n] of TILES) for (let i = 0; i < n; i++) { const y = 1.5 + (i - (n - 1) / 2) * 0.062; quad(mat, z + 0.019, y, z - 0.019, y, 0.019); }
  });
  m.scope("wiper", () => {
    m.rod("wiperArm", onTop(0.0, 0.97, -0.01), onTop(0.0, 0.97, 0.052), 0.035, 8);
    m.rod("wiperArm", onTop(0.0, 0.97, 0.05), onTop(0.2, 1.36, 0.05), 0.016, 5);
    const run: Pt[] = [[0.05, 1.12], [0.17, 1.35], [0.27, 1.55], [0.35, 1.75]];
    for (let i = 0; i + 1 < run.length; i++) m.rod("wiperArm", onTop(run[i]![0], run[i]![1], 0.025), onTop(run[i + 1]![0], run[i + 1]![1], 0.025), 0.013, 4);
  });
  for (const s of [1, -1]) {
    const on = (d: number, y: number, proud: number): Vec3 => { const q = CHART.ofSide([d, y]); return CHART.off(X, q[0], d, s, proud); };
    m.scope("camera", () => {
      // the rear-view camera's square housing on its short arm at the chevron's upper end
      const c = on(2.74, 3.02, 0), n = 0.1, z = Math.abs(c[2]);
      const box = (mat: string, d0: number, d1: number, y0: number, y1: number, zi: number, zo: number): void => {
        const r = (k: number): Array<[number, number]> => { const p: Array<[number, number]> = [[X(d0 + k), y0 + k], [X(d1 - k), y0 + k], [X(d1 - k), y1 - k], [X(d0 + k), y1 - k]]; return e > 0 ? p.reverse() : p; };
        if (s > 0) m.sweep(mat, "z", r(0), zi, r(0.02), zo); else m.sweep(mat, "z", r(0.02), -zo, r(0), -zi);
      };
      box("cameraArm", 2.76, 2.88, 2.97, 3.08, z - 0.06, z + n * 0.8);
      box("frame", 2.63, 2.79, 2.92, 3.12, z - 0.05, z + n);
    });
    m.scope("flag", () => {
      const [d0, d1] = [2.6, 2.82];
      for (const [mat, y0, y1] of [["flagOrange", 2.725, 2.78], ["flagWhite", 2.67, 2.725], ["flagGreen", 2.615, 2.67]] as const) m.facets(mat, [on(d0, y0, 0.006), on(d1, y0, 0.006), on(d1, y1, 0.006), on(d0, y0, 0.006), on(d1, y1, 0.006), on(d0, y1, 0.006)], [0, 0, s]);
    });
    m.scope("crew door", () => crewDoor(m, X, s));
  }
}

/** The crew door set back in its recess: the reveal, the leaf with its tall window, the handrails beside it. */
function crewDoor(m: MeshBuilder, X: At, s: number): void {
  const e = Math.sign(X(0) - X(1)), [a, b] = DOOR.d;
  const quad = (mat: string, p: Vec3, q: Vec3, r: Vec3, t: Vec3, n: Vec3): void => m.facets(mat, [p, q, r, p, r, t], n);
  const skin = (d: number, y: number): Vec3 => { const q = CHART.ofSide([d, y]), p = CHART.point(q[0], d); return [X(d), y, s * p[2]]; };
  const ys = [...new Set([DOOR.y[0], 1.35, 1.8, 2.3, 2.7, 2.99])];
  /** The leaf's plane. */
  const deep = (y: number): number => { const p = CHART.point(CHART.ofSide([a, y])[0], a); return p[2] - DOOR.deep; };
  const back = (d: number, y: number): Vec3 => [X(d), y, s * deep(Math.min(y, 2.99))];
  // the jambs
  for (const [d, w] of [[a, -1], [b, 1]] as const) for (let i = 0; i + 1 < ys.length; i++) {
    const [y0, y1] = [ys[i]!, ys[i + 1]!];
    quad("recess", skin(d, y0), skin(d, y1), back(d, y1), back(d, y0), [w * e, 0, 0]);
  }
  // the head round its cut corners, and the sill
  const head = DOOR_TOP;
  for (let i = 0; i + 1 < head.length; i++) { const [p, q] = [head[i]!, head[i + 1]!]; quad("recess", skin(p[0], p[1]), skin(q[0], q[1]), back(q[0], q[1]), back(p[0], p[1]), [0, -1, 0]); }
  quad("recess", skin(a, ys[0]!), skin(b, ys[0]!), back(b, ys[0]!), back(a, ys[0]!), [0, 1, 0]);
  // the leaf
  for (let i = 0; i + 1 < ys.length; i++) quad("crewLeaf", back(a, ys[i]!), back(b, ys[i]!), back(b, ys[i + 1]!), back(a, ys[i + 1]!), [0, 0, s]);
  const top = head.map(([d, y]) => back(d, y));
  m.facets("crewLeaf", [top[0]!, top[1]!, top[2]!, top[0]!, top[2]!, top[3]!], [0, 0, s]);
  const pane = (mat: string, d0: number, d1: number, y0: number, y1: number, proud: number): void => {
    const at = (d: number, y: number): Vec3 => [X(d), y, s * (deep(2) + ((deep(2.9) - deep(2)) * (y - 2)) / 0.9 + proud)];
    quad(mat, at(d0, y0), at(d1, y0), at(d1, y1), at(d0, y1), [0, 0, s]);
  };
  pane("paneRim", a + 0.05, b - 0.05, 2.0, 2.92, 0.012);
  pane("glass", a + 0.075, b - 0.075, 2.03, 2.89, 0.018);
  for (const d of [a + 0.03, b - 0.03]) m.rod("handrail", [X(d), 1.3, s * (deep(1.35) + 0.06)], [X(d), 2.6, s * (deep(2.6) + 0.06)], 0.013, 5);
}

/** The cab from its tip to the seam, X the place of d (FRONT the tip). */
export function drawNamoBharatNose(m: MeshBuilder, X: At): void {
  m.scope("nose", () => {
    m.scope("skin", () => CHART.skin(m, X, fieldsOf(), "cab", HOLE));
    details(m, X);
  });
}
