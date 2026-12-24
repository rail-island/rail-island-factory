// The WAP-7 and the WAG-9 (Chittaranjan Locomotive Works' three-phase 25 kV Co-Co of the
// ABB 6FRA lineage): 20.562 m over the buffers, 19.28 m over the headstocks, 3.152 m wide,
// bogies of 2 x 1.85 m at 12.0 m centres, 1.092 m wheels. The passenger WAP-7 is drawn as
// Vijayawada's 39342, the goods WAG-9 as the early 31014. What makes the pair: the broad
// face leaning back 0.25 m a metre from the skirt to two rounded windscreens behind dark,
// bulging bar cages, its corners swept into the narrowing cab sides; over them the grey hood
// rising to a small flat top with the headlight, horns and (WAP-7) the air conditioner; the
// raked cab side window close to the door; the deep cattle guard between side plates. A side
// has a four-pane grille toward its right-hand cab, a narrow one left of the middle and, on
// the WAP-7 only, two pairs of louvres behind the left-hand cab; the two sides are each
// other turned about. The measures were read through cameras fitted to six photographs, to
// about 4 cm (assets/ir-wap7/SOURCES.md). docs/models/india-trains.md.

import { MeshBuilder, ngon, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { block, side } from "./vehicleParts.ts";
import { bandAt, tubeX, type Band } from "./cd163.ts";
import { KIT_PALETTE, c, lerpTable, rect, roundRect, singleArm, surfaceDecal, surfacePanel, sweepZ, type Place } from "./czElectricKit.ts";
import { enumParam } from "./emuParts.ts";
import { fitLod, lodBogie, lodRoofBox, lodSideBox, windowBands, type LodPart, type Table as LodTable } from "./lodKit.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { BHARATIYA, RAIL, devanagari } from "./inWap5Text.ts";

type Table = ReadonlyArray<readonly [number, number]>;
type Span = readonly [number, number];

// --- measures (m) -----------------------------------------------------------------------

const HALF = 20.562 / 2; // over the buffers
const W = 1.576;
const Y0 = 1.24; // the body's bottom edge
const SKIRT = 1.58; // the grey skirt's top
const STRIPE: Span = [2.03, 2.27];
const BROW = 3.42; // the hood's foot over the windscreens; grey from here up
const CAB_ROOF = 3.93;
const JOINT = 7.4; // |x| of the cabs' rear walls
const TAPER_X = 8.18; // the cab sides narrow from the door forward
const EAVE = 3.34, CROWN = 3.75; // the machine room's: the white side's head, the roof's middle

/** The face's centre line [y, |x|]: the skirt's round foot, the lean of 0.25 m a metre, the hood up to its flat top. */
const TIP: Table = [[Y0, 9.7], [1.32, 9.78], [SKIRT, 9.8], [BROW, 9.36], [3.52, 9.2], [CAB_ROOF, 8.2]];
/** Where the face's swept corner meets the cab side [y, |x|], and the half width there. */
const EDGE: Table = [[Y0, 9.6], [1.32, 9.64], [SKIRT, 9.64], [BROW, 9.14], [3.52, 9.04], [CAB_ROOF, 8.12]];
const FACE_W: Table = [[Y0, 1.4], [1.32, 1.45], [BROW, 1.46], [3.52, 1.37], [CAB_ROOF, 0.56]];
const CAB_W: Table = [[BROW, W], [3.52, 1.49], [CAB_ROOF, 0.62]];
/** How far inside the edge's half width the flat of the face ends. */
const SWEEP = 0.36;
/** The machine room's half section [z, y]. */
const ROOM: Ring = [[W, Y0], [W, EAVE], [1.54, 3.47], [1.43, 3.54], [0.75, 3.7], [0, CROWN]];

const AXLES = [7.85, 6.0, 4.15] as const;
const BOGIE_X = 6.0, WHEEL_R = 0.546;
const PANTO_X = 5.65;
const BUFFER_Y = 1.105, BUFFER_Z = 0.978; // the Indian broad gauge's 1.956 m between buffer centres
/** The windscreens' frames and their cages: |u| from the centre line, heights. */
const SCREEN = { u: [0.13, 1.1] as Span, y: [2.66, 3.38] as Span };
const CAGE = { u: [0.05, 1.17] as Span, y: [2.64, 3.415] as Span };

// --- liveries -----------------------------------------------------------------------------

interface Livery {
  title: string; number: string;
  /** The WAG-9: no louvre pairs, no air conditioner, a round roof lamp, the sheet cattle guard, the V on the face. */
  goods: boolean;
  /** 39342's "SCR", "BZA" and painted flag. */
  shed: boolean;
  body: string;
  /** The stripe along the machine room and, fading differently, round the cabs. */
  stripe: string; cabStripe: string;
  skirt: string; roof: string; letter: string; gear: string; arm: string;
}

/** The keys are stored in saved maps: never rename them. */
const LIVERIES: Record<string, Livery> = {
  // Vijayawada 39342 as photographed (South Central Railway)
  redWhite: { title: "Red and white", number: "39342", goods: false, shed: true, body: "#f3f2ee", stripe: "#d81e34", cabStripe: "#dc4a30", skirt: "#8b8f88", roof: "#a3abb3", letter: "#26262e", gear: "#84877c", arm: "#d9a21c" },
  // no photograph of a blue WAP-7 was found: the scheme is kept, on the photographed 30262's fittings
  blue: { title: "IR blue", number: "30262", goods: false, shed: false, body: "#1d3f80", stripe: "#e8dcc0", cabStripe: "#e8dcc0", skirt: "#4b5157", roof: "#8f979c", letter: "#e8dcc0", gear: "#5d5a54", arm: "#d9a21c" },
  // the early 31014, its face from the sister 31054. Both are photographed in green (#0f8f4d) with this
  // yellow stripe; no brown WAG-9 was found, but the livery's title and paint are kept
  wag9: { title: "WAG-9 brown", number: "31014", goods: true, shed: false, body: "#6b3a22", stripe: "#f0cb22", cabStripe: "#f0b52a", skirt: "#596064", roof: "#a9b0b4", letter: "#f0f0ea", gear: "#5b5048", arm: "#565b60" },
};

export const WAP7_PARAMS: ParamSpec[] = [enumParam("livery", "Livery", Object.fromEntries(Object.entries(LIVERIES).map(([k, v]) => [k, v.title])))];

const livery = (v?: ParamValues): Livery => LIVERIES[resolveParams(WAP7_PARAMS, v).livery!]!;

const sideBands = (stripe: string, top: number): Band[] => [[0, SKIRT, "skirt"], [SKIRT, STRIPE[0], "body"], [STRIPE[0], STRIPE[1], stripe], [STRIPE[1], top, "body"], [top, 9, "wRoof"]];
const CAB_BANDS = sideBands("cabStripe", BROW), ROOM_BANDS = sideBands("stripe", EAVE);
/** The WAG-9's flat face has no straight stripe: it is drawn with the V. */
const faceBands = (l: Livery): Band[] => (l.goods ? [[0, SKIRT, "skirt"], [SKIRT, BROW, "body"], [BROW, 9, "wRoof"]] : CAB_BANDS);

function palette(l: Livery): Record<string, MaterialSpec> {
  return {
    ...KIT_PALETTE,
    body: c(l.body), stripe: c(l.stripe), cabStripe: c(l.cabStripe), skirt: c(l.skirt, 0.65), wRoof: { color: l.roof, roughness: 0.75 }, letter: c(l.letter),
    recess: c("#1b1c1d", 0.9), beam: c(l.goods ? "#4a4540" : "#5c5f59", 0.8), cage: c("#1d1f22", 0.6), seal: c("#b9bcb8", 0.6), seam: c(l.goods ? "#0b6a39" : "#b9bbb8", 0.7), roofSeam: c("#7d868d", 0.8),
    rail: c("#d5d7d5", 0.45), channel: c(l.goods ? "#2c5a40" : "#c5c7c3", 0.7), iron: c("#3c4043", 0.6),
    mesh: c(l.goods ? "#2a302f" : "#6b625a", 0.85), meshBar: c(l.goods ? "#7f8a86" : "#b7b0a5", 0.7), hoodStrip: c(l.goods ? "#7f8a86" : "#d9d8d2", 0.65), slats: c("#8f918c", 0.7), slatDark: c("#4d4f4d", 0.85),
    gear: c(l.gear, 0.8), gearDark: c(l.goods ? "#332d29" : "#4b4d48", 0.85), gearLight: c(l.goods ? "#75695e" : "#a3a698", 0.75), pipe: c("#aeb0a6", 0.7), coil: c("#3a3b39", 0.7), wheel: c("#4d4945", 0.8), tyre: c("#6a655f", 0.6),
    headRim: c(l.goods ? "#8a8d8c" : "#e9e9e6", 0.6), headFace: c(l.goods ? "#6c6f6e" : "#2b2a30", 0.8), knuckle: c("#8a8b80", 0.75), hose: c("#26282a", 0.8), cap: c(l.goods ? "#5d6663" : "#1d4aa8", 0.6), guardIron: c("#c23a2c", 0.7),
    housing: c("#8d8f89", 0.65), silver: c("#c9cccc", 0.4), pantoArm: c(l.arm, 0.55), insulator: c("#5d4a41", 0.6), copperBar: c("#6d6a64", 0.6), unit: c(l.goods ? "#8a8f92" : "#9aa1a6", 0.7), unitDark: c("#5a6065", 0.85),
    flagRed: c("#d8262f"), flagGreen: c("#16884a"),
  };
}

// --- the shell ------------------------------------------------------------------------------

/** Half the cab's plan at height y as [|x|, |z|]: the flat's end, the swept corner, the edge, the taper's end, the rear wall. */
function cabRing(y: number): Array<[number, number]> {
  const tip = lerpTable(TIP, y), xe = lerpTable(EDGE, y), wf = lerpTable(FACE_W, y);
  const w = lerpTable(CAB_W, y), s = Math.min(SWEEP, wf * 0.5);
  const at = (deg: number): [number, number] => { const a = (deg * Math.PI) / 180; return [tip - (tip - xe) * (1 - Math.cos(a)), wf - s + s * Math.sin(a)]; };
  return [at(0), at(26), at(50), at(72), [xe, wf], [Math.min(TAPER_X, xe - 0.02), w], [JOINT, w]];
}
/** How far the face stands back at |u|. */
function setback(y: number, u: number): number {
  const r = cabRing(y), a = Math.abs(u);
  for (let i = 1; i < 5; i++) {
    const [p, q] = [r[i - 1]!, r[i]!];
    if (a > p[1] && a <= q[1]) return r[0]![0] - (p[0] + ((q[0] - p[0]) * (a - p[1])) / (q[1] - p[1]));
  }
  return a > r[4]![1] ? r[0]![0] - r[4]![0] : 0;
}
/** The cab side's half width at |x| = a. */
function cabZ(a: number, y: number): number {
  const w = lerpTable(CAB_W, y);
  if (a <= TAPER_X) return w;
  return w + ((lerpTable(FACE_W, y) - w) * (a - TAPER_X)) / (lerpTable(EDGE, y) - TAPER_X);
}

/** The viewer's right (u), the height and the distance off end e's face: the same drawing serves both ends. */
const onFace = (e: number): Place => (u, y, d) => [e * (lerpTable(TIP, y) - setback(y, u) + d), y, -e * u];
/** The viewer's right (u) along the machine room's side s. */
const onRoom = (s: number): Place => (u, y, d) => [s * u, y, s * (W + d)];
/** |x| along the cab side at end e, side s. */
const onCab = (e: number, s: number): Place => (a, y, d) => [e * a, y, s * (cabZ(a, y) + d)];
/** Along x and up on an upright plane at half width z of side s. */
const onPlane = (s: number, z: number): Place => (x, y, d) => [x, y, s * (z + d)];

const quad = (out: Vec3[], a: Vec3, b: Vec3, p: Vec3, d: Vec3): void => { out.push(a, b, p, a, p, d); };

function cabShell(m: MeshBuilder, l: Livery, e: number): void {
  const faceB = faceBands(l);
  const heights = [...new Set<number>([...TIP.map((p) => p[0]), ...STRIPE])].sort((a, b) => a - b);
  m.scope("face", () => {
    for (let i = 1; i < heights.length; i++) {
      const [y0, y1] = [heights[i - 1]!, heights[i]!];
      const p = cabRing(y0)[0]!, q = cabRing(y1)[0]!;
      const pts: Vec3[] = [];
      quad(pts, [e * p[0], y0, -p[1]], [e * p[0], y0, p[1]], [e * q[0], y1, q[1]], [e * q[0], y1, -q[1]]);
      m.facets(bandAt(faceB, (y0 + y1) / 2)[2], pts, [e, 0.3, 0]);
    }
  });
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right" : "left", () => {
      for (let i = 1; i < heights.length; i++) {
        const [y0, y1] = [heights[i - 1]!, heights[i]!];
        const p = cabRing(y0), q = cabRing(y1);
        const mat = bandAt(CAB_BANDS, (y0 + y1) / 2)[2];
        for (let j = 1; j < p.length; j++) {
          const [a, b, a1, b1] = [p[j - 1]!, p[j]!, q[j - 1]!, q[j]!];
          const pts: Vec3[] = [];
          quad(pts, [e * a[0], y0, s * a[1]], [e * b[0], y0, s * b[1]], [e * b1[0], y1, s * b1[1]], [e * a1[0], y1, s * a1[1]]);
          m.facets(mat, pts, [e * (b[1] - a[1]), 0.05, s * (a[0] - b[0])]);
        }
      }
    });
  const strip = (mat: string, y: number, n: Vec3): void => {
    const r = cabRing(y), pts: Vec3[] = [];
    for (let i = 1; i < r.length; i++) quad(pts, [e * r[i - 1]![0], y, -r[i - 1]![1]], [e * r[i - 1]![0], y, r[i - 1]![1]], [e * r[i]![0], y, r[i]![1]], [e * r[i]![0], y, -r[i]![1]]);
    m.facets(mat, pts, n);
  };
  m.scope("roof", () => strip("wRoof", CAB_ROOF, [0, 1, 0]));
  m.scope("floor", () => strip("beam", Y0, [0, -1, 0]));
  m.scope("rear wall", () => {
    const rows: Array<[number, number]> = [[EAVE - 0.02, W], ...CAB_W.map(([y, w]): [number, number] => [y, w])];
    const sec: Vec3[] = [];
    for (let i = 1; i < rows.length; i++) {
      const [a, b] = [rows[i - 1]!, rows[i]!];
      quad(sec, [e * JOINT, a[0], -a[1]], [e * JOINT, a[0], a[1]], [e * JOINT, b[0], b[1]], [e * JOINT, b[0], -b[1]]);
    }
    m.facets("wRoof", sec, [-e, 0, 0]);
  });
}

function roomShell(m: MeshBuilder): void {
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right" : "left", () => {
      for (let i = 1; i < ROOM.length; i++) {
        const [p, q] = [ROOM[i - 1]!, ROOM[i]!];
        const cuts = i === 1 ? [p[1], SKIRT, STRIPE[0], STRIPE[1], q[1]] : [p[1], q[1]];
        for (let k = 1; k < cuts.length; k++) {
          const [y0, y1] = [cuts[k - 1]!, cuts[k]!];
          const pts: Vec3[] = [];
          quad(pts, [-JOINT, y0, s * p[0]], [JOINT, y0, s * p[0]], [JOINT, y1, s * q[0]], [-JOINT, y1, s * q[0]]);
          m.facets(bandAt(ROOM_BANDS, (y0 + y1) / 2)[2], pts, [0, i === 1 ? 0 : 1, s]);
        }
      }
    });
  m.scope("floor", () => m.cap("beam", [[JOINT, W], [JOINT, -W], [-JOINT, -W], [-JOINT, W]], Y0, false));
}

// --- the face -------------------------------------------------------------------------------

/** The band `t` wide inside a rounded rectangle, painted `d` off the surface. */
function outline(m: MeshBuilder, mat: string, at: Place, n: Vec3, u: Span, y: Span, r: number, t: number, d: number, k = 1): void {
  const o = roundRect(u[0], u[1], y[0], y[1], r, k), q = roundRect(u[0] + t, u[1] - t, y[0] + t, y[1] - t, Math.max(r - t, 0.01), k);
  surfaceDecal(m, mat, at, n, o.map((p, i): Ring => [p, o[(i + 1) % o.length]!, q[(i + 1) % o.length]!, q[i]!]), d);
}

/** Text centred at (u, y), `h` high, its letters `wide` and its strokes `bold` of that. */
function textOn(m: MeshBuilder, mat: string, at: Place, n: Vec3, text: string, u: number, y: number, h: number, wide = 0.7, bold = 0.2, d = 0.012): void {
  const w = h * wide, gap = h * 0.17, width = strokeWidth(text, w, gap);
  m.facets(mat, strokeText(text, u - width / 2, y - h / 2, h, w, gap, false, h * bold).map(([a, b]) => at(a, b, d)), n);
}

/** One windscreen (s = +1 on the viewer's right): the pane in its light frame, the wiper, the bulging bar cage on its brackets. */
function windscreen(m: MeshBuilder, at: Place, n: Vec3, s: number): void {
  const span = (q: Span): Span => (s > 0 ? q : [-q[1], -q[0]]);
  const u = span(SCREEN.u), g = span(CAGE.u);
  const [y0, y1] = CAGE.y;
  m.scope("frame", () => surfacePanel(m, "seal", at, n, roundRect(u[0], u[1], SCREEN.y[0], SCREEN.y[1], 0.15, 3), 0, 0.014));
  m.scope("glass", () => surfacePanel(m, "glass", at, n, roundRect(u[0] + 0.045, u[1] - 0.045, SCREEN.y[0] + 0.04, SCREEN.y[1] - 0.04, 0.12, 3), 0.005, 0.02));
  m.scope("wiper", () => {
    const pu = s * 0.62 + 0.03;
    surfacePanel(m, "cage", at, n, ngon(6, 0.045, 0, pu, 2.575), 0, 0.06);
    m.rod("cage", at(pu, 2.575, 0.05), at(pu - 0.25, 2.92, 0.05), 0.016, 4);
    m.rod("cage", at(pu - 0.22, 2.78, 0.045), at(pu - 0.28, 3.24, 0.045), 0.012, 4);
  });
  m.scope("cage", () => {
    // bowed out in its middle
    const bow: Place = (a, y, d) => { const f = (2 * y - y0 - y1) / (y1 - y0); return at(a, y, d + 0.05 * (1 - f * f)); };
    const o = roundRect(g[0], g[1], y0, y1, 0.17, 4);
    for (let i = 0; i < o.length; i++) {
      const [p, q] = [o[i]!, o[(i + 1) % o.length]!];
      m.rod("cage", bow(p[0], p[1], 0.075), bow(q[0], q[1], 0.075), 0.015, 3, false);
    }
    const bars: Ring[] = [];
    const count = 22;
    for (let i = 1; i < count; i++) {
      const cu = g[0] + ((g[1] - g[0]) * i) / count;
      const near = Math.min(cu - g[0], g[1] - cu);
      const cut = near < 0.17 ? 0.17 - Math.sqrt(0.17 * 0.17 - (0.17 - near) * (0.17 - near)) : 0;
      const ys = [y0 + cut, y0 + 0.24, y1 - 0.24, y1 - cut];
      for (let k = 1; k < ys.length; k++) bars.push(rect(cu - 0.0075, ys[k - 1]!, cu + 0.0075, ys[k]!));
    }
    surfaceDecal(m, "cage", bow, n, bars, 0.075);
    for (const y of [y0 + 0.11, y1 - 0.12]) {
      m.rod("cage", bow(g[0] - 0.02, y, 0.085), bow(g[1] + 0.02, y, 0.085), 0.013, 4);
      for (const cu of [g[0] - 0.012, g[1] + 0.012]) surfacePanel(m, "cage", at, n, rect(cu - 0.02, y - 0.025, cu + 0.02, y + 0.025), 0, 0.11);
    }
  });
}

/** A jumper socket in its box under a round cap hanging forward. */
function socket(m: MeshBuilder, at: Place, n: Vec3, u: number, y: number, box: string): void {
  surfacePanel(m, box, at, n, rect(u - 0.13, y - 0.02, u + 0.13, y + 0.16), 0, 0.13);
  m.rod("cap", at(u, y + 0.03, 0.08), at(u, y - 0.03, 0.25), 0.11, 8);
  surfacePanel(m, "iron", at, n, rect(u - 0.14, y - 0.15, u + 0.14, y - 0.12), 0, 0.17);
}

function face(m: MeshBuilder, l: Livery, e: number): void {
  const at = onFace(e);
  const n: Vec3 = [e, 0, 0];
  for (const s of [-1, 1]) m.scope(s > 0 ? "windscreen right" : "windscreen left", () => windscreen(m, at, n, s));
  // the rain strip along the hood's foot, drawn down round the outer cage corners
  m.scope("brow strip", () => {
    const p: Array<[number, number]> = [[-1.27, 3.2], [-1.26, 3.33], [-1.2, 3.425], [-1.09, 3.455], [1.09, 3.455], [1.2, 3.425], [1.26, 3.33], [1.27, 3.2]];
    for (let i = 1; i < p.length; i++) m.rod("cage", at(p[i - 1]![0], p[i - 1]![1], 0.006), at(p[i]![0], p[i]![1], 0.006), 0.014, 4, i === 1 || i === p.length - 1);
  });
  if (l.goods)
    m.scope("V stripe", () => {
      const right: Ring[] = [[[0.0, SKIRT + 0.03], [0.64, STRIPE[0]], [0.5, STRIPE[1]]], [[0.64, STRIPE[0]], [1.095, STRIPE[0]], [1.095, STRIPE[1]], [0.5, STRIPE[1]]]];
      surfaceDecal(m, "cabStripe", at, n, [...right, ...right.map((q): Ring => q.map(([u, y]): [number, number] => [-u, y]).reverse())], 0.004);
    });
  // the twin headlamp and the marker lamps (white over red) let into upright boxes
  m.scope("headlights", () => {
    const [y0, y1] = [2.007, 2.31];
    surfaceDecal(m, "recess", at, n, [rect(-0.24, y0, 0.24, y1)], 0.008);
    surfacePanel(m, "housing", at, n, rect(-0.215, y0 + 0.02, 0.215, y1 - 0.03), 0, 0.02);
    for (const u of [-0.105, 0.105]) {
      surfacePanel(m, "silver", at, n, ngon(14, 0.1, 0, u, 2.16), 0.015, 0.045);
      surfaceDecal(m, "lampHead", at, n, [ngon(14, 0.078, 0, u, 2.16)], 0.05);
    }
  });
  for (const s of [-1, 1])
    m.scope(s > 0 ? "marker lamps right" : "marker lamps left", () => {
      const u = s * 0.965, [y0, y1] = [1.945, 2.325];
      surfaceDecal(m, "recess", at, n, [rect(u - 0.105, y0, u + 0.105, y1)], 0.008);
      surfacePanel(m, "housing", at, n, roundRect(u - 0.078, u + 0.078, y0 + 0.03, y1 - 0.03, 0.05, 1), 0, 0.022);
      for (const [y, mat] of [[2.218, "lampHead"], [2.052, "lampRed"]] as const) {
        surfacePanel(m, "silver", at, n, ngon(10, 0.066, 0, u, y), 0.015, 0.036);
        surfaceDecal(m, mat, at, n, [ngon(10, 0.05, 0, u, y)], 0.041);
      }
    });
  // the bent handrail framing the lamps, on studs
  m.scope("handrail", () => {
    const d = 0.075, r = 0.015;
    const p: Array<[number, number, number]> = [[-1.15, 1.5, 0.03], [-1.15, 1.54, d], [-1.15, 2.42, d], [-1.08, 2.49, d], [1.08, 2.49, d], [1.15, 2.42, d], [1.15, 1.54, d], [1.15, 1.5, 0.03]];
    for (let i = 1; i < p.length; i++) m.rod("rail", at(...p[i - 1]!), at(...p[i]!), r, 5, false);
    for (const u of [-1.05, -0.35, 0.35, 1.05]) surfacePanel(m, "iron", at, n, rect(u - 0.018, 2.47, u + 0.018, 2.5), 0, d);
  });
  m.scope("small sockets", () => {
    for (const u of [-0.055, 0.055]) surfacePanel(m, "silver", at, n, rect(u - 0.045, 1.84, u + 0.045, 1.95), 0, 0.045);
  });
  if (l.goods) {
    m.scope("number", () => textOn(m, "letter", at, n, l.number, 0.87, 1.74, 0.15, 0.72, 0.2));
  } else {
    // 39342's lettering and its painted flag round the headlamp
    m.scope("class", () => textOn(m, "letter", at, n, "WAP-7", -0.79, 1.725, 0.125, 0.62, 0.2));
    m.scope("number", () => textOn(m, "letter", at, n, l.number, 1.02, 1.725, 0.125, 0.75, 0.2, 0.02));
    if (l.shed) {
      m.scope("railway", () => textOn(m, "letter", at, n, "SCR", -0.63, 2.405, 0.12, 0.72, 0.22));
      m.scope("shed", () => textOn(m, "letter", at, n, "BZA", 0.7, 2.405, 0.12, 0.72, 0.22));
      m.scope("flag", () => {
        surfaceDecal(m, "flagRed", at, n, [rect(-0.23, 2.545, 0.23, 2.62)], 0.006);
        surfaceDecal(m, "flagGreen", at, n, [rect(-0.23, 2.345, 0.23, 2.435)], 0.006);
      });
    }
    m.scope("jumper left", () => { surfaceDecal(m, "body", at, n, [rect(-0.62, 2.029, -0.24, 2.16)], 0.004); socket(m, at, n, -0.4, 1.95, "body"); });
    m.scope("jumper right", () => socket(m, at, n, 0.63, 1.66, "gear"));
    m.scope("tail lamp bracket", () => surfacePanel(m, "cabStripe", at, n, rect(0.64, 1.98, 0.7, 2.2), 0, 0.05));
  }
  roofFront(m, l, e);
  lowerEnd(m, l, e);
}

/** On the hood: the headlight, the horns, the flasher and behind them the WAP-7's air-conditioning unit. */
function roofFront(m: MeshBuilder, l: Livery, e: number): void {
  const X = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
  const n: Vec3 = [e, 0, 0];
  const front = (a: number): Place => (u, y, d) => [e * (a + d), y, -e * u];
  if (l.goods) {
    // a round lamp on a drum between the horns
    m.scope("headlight", () => {
      m.prism("unit", ngon(12, 0.15, 0, e * 8.42, 0), 3.7, 3.93);
      m.prism("unitDark", ngon(12, 0.17, 0, e * 8.42, 0), 3.92, 3.96);
      m.rod("unitDark", [e * 8.4, 4.03, 0], [e * 8.6, 4.03, 0], 0.095, 12);
      surfaceDecal(m, "lampHead", front(8.6), n, [ngon(12, 0.078, 0, 0, 4.03)], 0.006);
    });
  } else {
    m.scope("headlight", () => {
      // the duct post up the hood, its collar and the square hooded lamp
      block(m, "unit", ...X(8.52, 8.8), 3.6, 4.0, -0.13, 0.13);
      block(m, "unitDark", ...X(8.48, 8.84), 3.995, 4.03, -0.17, 0.17);
      block(m, "unit", ...X(8.5, 8.82), 4.03, 4.25, -0.135, 0.135);
      surfacePanel(m, "recess", front(8.82), n, roundRect(-0.12, 0.12, 4.04, 4.235, 0.03, 1), 0, 0.012);
      surfacePanel(m, "silver", front(8.82), n, ngon(14, 0.092, 0, 0, 4.138), 0.01, 0.022);
      surfaceDecal(m, "lampHead", front(8.82), n, [ngon(14, 0.074, 0, 0, 4.138)], 0.027);
      block(m, "unit", ...X(8.81, 8.93), 4.235, 4.255, -0.135, 0.135);
    });
    m.scope("air conditioner", () => {
      // its front cut sloping on the viewer's right, a lid seam and a louvred flank
      const Q = (u: number, y: number): [number, number] => [-e * u, y];
      const sec: Ring = [Q(-0.55, 3.9), Q(0.55, 3.9), Q(0.55, 3.99), Q(0.4, 4.24), Q(-0.46, 4.24), Q(-0.55, 4.2)];
      const [a, b] = X(7.6, 8.46);
      m.sweep("unit", "x", sec, a, sec, b);
      const flank: Place = (x, y, d) => [e * x, y, e * (0.55 + d)];
      surfaceDecal(m, "unitDark", flank, [0, 0, e], [0, 1, 2, 3, 4].map((i) => rect(7.7, 3.95 + i * 0.048, 8.36, 3.972 + i * 0.048)), 0.005);
      surfaceDecal(m, "unitDark", front(8.46), n, [rect(-0.35, 4.02, -0.2, 4.1)], 0.005);
    });
  }
  m.scope("horns", () => {
    const [a, z] = l.goods ? [8.5, 0.33] : [8.55, 0.76];
    for (const s of [-1, 1]) {
      const y = 4.0;
      m.rod("iron", [e * (a - 0.42), y, s * z], [e * (a - 0.1), y, s * z], 0.034, 6);
      m.rod("iron", [e * (a - 0.13), y, s * z], [e * (a - 0.05), y, s * z], 0.062, 8, false);
      m.rod("iron", [e * (a - 0.05), y, s * z], [e * a, y, s * z], 0.092, 10);
      surfaceDecal(m, "recess", front(a), n, [ngon(10, 0.07, 0, s * z, y)], 0.004);
      const [x0, x1] = X(a - 0.3, a - 0.2);
      block(m, "unitDark", x0, x1, 3.7, y - 0.02, s * z - 0.035, s * z + 0.035);
    }
  });
}

/** Under the skirt: tread plates on gussets, the beam with buffers, coupler and hoses, and the cattle guard between its side plates. */
function lowerEnd(m: MeshBuilder, l: Livery, e: number): void {
  const X = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
  const V = (a: number, y: number, u: number): Vec3 => [e * a, y, -e * u];
  const n: Vec3 = [e, 0, 0];
  m.scope("tread plates", () => {
    for (const [a, b] of (l.goods ? [[-0.93, -0.03], [0.05, 0.95]] : [[-0.95, -0.24], [-0.1, 0.56], [0.72, 1.2]]) as ReadonlyArray<Span>) {
      const [z0, z1] = e > 0 ? [-b, -a] : [a, b];
      block(m, "skirt", ...X(9.7, 9.99), 1.45, 1.475, z0, z1);
      for (const u of [a + 0.03, b - 0.03]) sweepZ(m, "skirt", [[9.72, 1.12], [9.96, 1.45], [9.72, 1.45]].map(([x, y]): [number, number] => [e * x!, y!]), side(-e * Math.sign(u), Math.abs(u) - 0.012, Math.abs(u) + 0.012));
    }
  });
  m.scope("beam", () => {
    block(m, "beam", ...X(9.3, 9.42), 0.66, Y0 - 0.012, -1.34, 1.34);
    for (const s of [-1, 1]) block(m, "beam", ...X(9.41, 9.5), 0.86, Y0 - 0.004, ...side(s, 0.7, 1.3));
    block(m, "beam", ...X(9.41, 9.5), 1.2, Y0 - 0.002, -0.7, 0.7);
  });
  m.scope("buffers", () => {
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right" : "left", () => {
        const z = s * BUFFER_Z;
        const cyl = (mat: string, r: number, k: number, a: number, b: number) => { const q = ngon(k, r, 0, z, BUFFER_Y); const [x0, x1] = X(a, b); m.sweep(mat, "x", q, x0, q, x1); };
        const [f0, f1] = X(9.49, 9.55);
        const foot = roundRect(z - 0.2, z + 0.2, BUFFER_Y - 0.17, BUFFER_Y + 0.13, 0.03, 1);
        m.sweep("beam", "x", foot, f0, foot, f1);
        cyl("beam", 0.145, 8, 9.54, 9.98);
        cyl("steel", 0.1, 8, 9.97, HALF - 0.05);
        m.scope("head", () => cyl("headRim", 0.235, 16, HALF - 0.055, HALF - 0.004));
        surfaceDecal(m, "headFace", (u, y, d) => [e * (HALF - 0.004 + d), y, u], n, [ngon(9, 0.155, 0.3, z, BUFFER_Y)], 0.004);
      });
  });
  m.scope("coupler", () => {
    const box = (mat: string, a: number, b: number, y0: number, y1: number, u0: number, u1: number) => { const [z0, z1] = e > 0 ? [-u1, -u0] : [u0, u1]; block(m, mat, ...X(a, b), y0, y1, z0, z1); };
    box("gearDark", 9.43, 9.62, 0.86, 1.22, -0.34, 0.34);
    box("gear", 9.61, 9.95, 0.98, 1.2, -0.14, 0.14);
    box("knuckle", 9.94, 10.17, 0.9, 1.26, -0.25, 0.02);
    box("knuckle", 9.94, 10.05, 0.92, 1.23, 0.01, 0.22);
    box("knuckle", 10.04, 10.19, 0.92, 1.23, 0.12, 0.22);
    box("iron", 10.0, 10.04, 1.23, 1.44, 0.06, 0.09);
    for (const u of [0.0, 0.16]) m.rod("gearDark", V(10.02, 0.92, u), V(10.04, 0.66, 0.02 + u * 0.75), 0.022, 5);
    m.rod("gearDark", V(10.04, 0.655, 0.01), V(10.04, 0.655, 0.15), 0.026, 5);
  });
  m.scope("hoses", () => {
    const run = (p: Vec3[], r: number) => { for (let i = 1; i < p.length; i++) m.rod("hose", p[i - 1]!, p[i]!, r, 5, i === p.length - 1); };
    run([V(9.48, 1.0, -0.42), V(9.82, 0.96, -0.4), V(9.86, 0.62, -0.34), V(9.84, 0.38, -0.18)], 0.032);
    run([V(9.48, 1.0, -0.56), V(9.78, 0.94, -0.54), V(9.8, 0.62, -0.5), V(9.8, 0.42, -0.4)], 0.028);
    surfacePanel(m, "gearLight", (u, y, d) => [e * (9.86 + d), y, -e * u], n, rect(-0.62, 0.99, -0.27, 1.09), -0.02, 0.015);
    m.rod("gearLight", V(9.74, 0.86, 0.3), V(9.74, 0.86, 1.05), 0.018, 5);
    m.rod("gearLight", V(9.74, 0.86, 1.03), V(9.9, 0.84, 1.1), 0.02, 5);
    for (const u of [0.42, 0.95]) block(m, "beam", ...X(9.49, 9.76), 0.845, 0.875, ...side(-e, u - 0.02, u + 0.02));
  });
  m.scope("cattle guard", () => {
    const x0 = 9.52, x1 = 9.6;
    const at: Place = (u, y, d) => [e * (x1 + d), y, -e * u];
    const [yt, ym, yb] = [Y0 - 0.002, 0.36, 0.12];
    // the back of a plate, seen past the bogie
    const back = (q: Ring, d: number): void => {
      const pts: Vec3[] = [];
      for (let i = 2; i < q.length; i++) pts.push(at(...q[0]!, d), at(...q[i - 1]!, d), at(...q[i]!, d));
      m.facets("beam", pts, [-e, 0, 0]);
    };
    for (const s of [-1, 1]) {
      // the side plate from the skirt down, turned in round the front as a post, and the corner cut under it
      m.scope(s > 0 ? "side plate right" : "side plate left", () => {
        sweepZ(m, "skirt", [[9.06, yt], [9.06, 0.45], [x1, ym - 0.03], [x1, yt]].map(([x, y]): [number, number] => [e * x!, y!]), side(s, 1.36, 1.4));
        const post: Ring = [[s * 1.19, ym + 0.06], [s * 1.4, ym - 0.03], [s * 1.4, yt], [s * 1.19, 0.86]];
        surfacePanel(m, "skirt", at, n, post, -0.04, 0);
        back(post, -0.04);
        surfaceDecal(m, "recess", onPlane(s, 1.4), [0, 0, s], [9.42, 9.48, 9.54].map((x) => rect(e * x - 0.014, 0.88, e * x + 0.014, 0.91)), 0.004);
      });
    }
    const front: Ring = [[-1.05, yb], [1.05, yb], [1.36, ym - 0.03], [1.36, ym + 0.08], [1.03, yb + 0.09], [-1.03, yb + 0.09], [-1.36, ym + 0.08], [-1.36, ym - 0.03]];
    if (l.goods) {
      m.scope("sheet", () => {
        const o: Ring = [[-1.05, yb], [1.05, yb], [1.36, ym - 0.03], [1.36, 0.84], [-1.36, 0.84], [-1.36, ym - 0.03]];
        surfacePanel(m, "skirt", at, n, o, -0.03, 0.012);
        back(o, -0.03);
      });
    } else {
      m.scope("frame", () => {
        const k = (i: number): [number, number] => front[i]!;
        for (const q of [[k(0), k(1), k(4), k(5)], [k(1), k(2), k(3), k(4)], [k(7), k(0), k(5), k(6)]]) {
          surfacePanel(m, "skirt", at, n, q, -0.06, 0.03);
          back(q, -0.06);
        }
        surfacePanel(m, "skirt", at, n, rect(-1.2, 0.68, 1.2, 0.73), -0.06, 0.025);
        back(rect(-1.2, 0.68, 1.2, 0.73), -0.06);
      });
      m.scope("bars", () => {
        const foot = (u: number) => Math.max(yb + 0.08, yb + 0.08 + (Math.abs(u) - 1.03) * 0.7);
        // flat bars set edgewise: a lit face and a flank
        for (let i = 0; i <= 15; i++) {
          const u = -1.16 + (2.32 * i) / 15, [z0, z1] = e > 0 ? [-u - 0.009, -u + 0.009] : [u - 0.009, u + 0.009];
          block(m, "gear", ...X(x1 - 0.07, x1), foot(u), 0.69, z0, z1);
        }
        for (const y of [0.33, 0.45, 0.57]) { const w = y < 0.36 ? 1.15 : 1.2; block(m, "gear", ...X(x1 - 0.06, x1 + 0.008), y - 0.009, y + 0.009, -w, w); }
      });
      m.scope("dark behind", () => {
        const o: Ring = [[-1.04, 0.16], [1.04, 0.16], [1.34, 0.37], [1.34, 0.7], [-1.34, 0.7], [-1.34, 0.37]];
        surfacePanel(m, "recess", at, n, o, -0.105, -0.085);
        back(o, -0.105);
      });
    }
    // the rail guards hung under it
    for (const s of [-1, 1]) {
      block(m, "guardIron", ...X(x0 - 0.02, x1 + 0.04), 0.08, 0.24, ...side(s, 0.8, 0.93));
      block(m, "guardIron", ...X(x0 - 0.02, x1 + 0.055), 0.06, 0.1, ...side(s, 0.78, 0.97));
    }
  });
}

// --- the sides -----------------------------------------------------------------------------

/** Each cab side: the raked two-pane window close to the door, the door between its handrails, the rain rail, the step. */
function cabSide(m: MeshBuilder, l: Livery, e: number, s: number): void {
  const at = onCab(e, s);
  const n: Vec3 = [0, 0, s];
  const X = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
  m.scope("window", () => {
    // [|x|, y], the front edge raked with the face
    const o: Ring = [[8.4, 2.7], [8.45, 2.64], [9.02, 2.64], [9.08, 2.71], [8.95, 3.19], [8.89, 3.255], [8.46, 3.255], [8.4, 3.2]];
    surfacePanel(m, "seal", at, n, o, -0.01, 0.014);
    surfacePanel(m, "glass", at, n, [[8.45, 2.69], [8.75, 2.69], [8.75, 3.205], [8.45, 3.205]], 0, 0.02);
    surfacePanel(m, "glass", at, n, [[8.8, 2.69], [9.01, 2.69], [9.03, 2.72], [8.9, 3.17], [8.87, 3.205], [8.8, 3.205]], 0, 0.02);
  });
  m.scope("door", () => {
    outline(m, "seam", at, n, [7.56, 8.18], [SKIRT + 0.02, 3.37], 0.08, 0.02, 0.006, 2);
    m.scope("window", () => {
      surfacePanel(m, "cage", at, n, roundRect(7.64, 8.13, 2.63, 3.27, 0.09, 2), 0, 0.012);
      surfacePanel(m, "glass", at, n, roundRect(7.67, 8.1, 2.66, 3.24, 0.07, 2), 0.004, 0.018);
    });
    for (const y of [2.47, 1.83]) {
      surfaceDecal(m, "channel", at, n, [rect(7.98, y - 0.07, 8.14, y + 0.08)], 0.008);
      m.rod("iron", at(8.02, y, 0.03), at(8.12, y, 0.03), 0.014, 5);
    }
    block(m, "gearLight", ...X(7.6, 8.15), SKIRT - 0.02, SKIRT + 0.012, ...side(s, W - 0.01, W + 0.03));
  });
  m.scope("handrails", () => {
    for (const a of [7.48, 8.26]) {
      surfaceDecal(m, "channel", at, n, [rect(a - 0.055, SKIRT + 0.002, a + 0.055, 2.86)], 0.004);
      m.rod("rail", at(a, 1.62, 0.036), at(a, 2.84, 0.036), 0.018, 4, false);
      for (const y of [1.64, 2.82]) surfacePanel(m, "rail", at, n, rect(a - 0.022, y - 0.02, a + 0.022, y + 0.02), 0, 0.035);
    }
  });
  m.scope("rain rail", () => {
    const p: Array<[number, number]> = [[7.5, 3.28], [7.53, 3.37], [7.6, 3.405], [8.9, 3.405], [9.01, 3.36], [9.07, 3.25]];
    for (let i = 1; i < p.length; i++) m.rod("cage", at(...p[i - 1]!, 0.008), at(...p[i]!, 0.008), 0.014, 3, i === 1 || i === p.length - 1);
  });
  m.scope("step", () => {
    surfaceDecal(m, "recess", at, n, [rect(7.68, 1.35, 8.09, 1.51)], 0.005);
    surfacePanel(m, "gearLight", at, n, rect(7.68, 1.345, 8.09, 1.365), 0, 0.02);
  });
  m.scope("plate", () => surfacePanel(m, "cage", at, n, rect(8.58, 1.73, 8.86, 1.87), 0, 0.01));
  if (l.goods) m.scope("shed plate", () => surfaceDecal(m, "letter", at, n, [ngon(10, 0.1, 0, 8.66, 2.44)], 0.004));
}

/** A framed grille: mesh, its frame with the crossed bars, the strip over it. */
function grille(m: MeshBuilder, at: Place, n: Vec3, u: Span, y: Span, cols: number, fine: number): void {
  surfacePanel(m, "meshBar", at, n, rect(u[0], y[0], u[1], y[1]), -0.01, 0.022);
  const f = 0.05, bar = 0.022, [a, b] = [u[0] + f, u[1] - f], [p, q] = [y[0] + f, y[1] - f], ym = (p + q) / 2;
  const w = (b - a - bar * (cols - 1)) / cols;
  const lines: Ring[] = [];
  for (let i = 0; i < cols; i++) {
    const c0 = a + i * (w + bar);
    surfaceDecal(m, "mesh", at, n, [rect(c0, p, c0 + w, ym - bar / 2), rect(c0, ym + bar / 2, c0 + w, q)], 0.026);
    for (let k = 1; k < fine; k++) { const cu = c0 + (w * k) / fine; lines.push(rect(cu - 0.006, p, cu + 0.006, ym - bar / 2), rect(cu - 0.006, ym + bar / 2, cu + 0.006, q)); }
  }
  surfaceDecal(m, "slatDark", at, n, lines, 0.03);
  surfacePanel(m, "hoodStrip", at, n, rect(u[0] - 0.04, y[1] + 0.012, u[1] + 0.04, y[1] + 0.045), -0.01, 0.05);
}

function roomSide(m: MeshBuilder, l: Livery, s: number): void {
  const at = onRoom(s);
  const n: Vec3 = [0, 0, s];
  m.scope("large grille", () => grille(m, at, n, [4.36, 5.7], [2.22, 3.27], 2, 5));
  m.scope("narrow grille", () => grille(m, at, n, [-2.52, -1.92], [2.34, 3.23], 1, 5));
  if (!l.goods)
    m.scope("louvre pairs", () => {
      for (const [y0, y1] of [[2.69, 3.18], [1.76, 2.41]] as const) {
        for (const [a, b] of [[-6.72, -6.1], [-6.02, -5.4]] as const) {
          surfacePanel(m, "hoodStrip", at, n, rect(a, y0, b, y1), -0.01, 0.022);
          const lines: Ring[] = [], k = Math.round((y1 - y0) / 0.062);
          for (let i = 1; i < k; i++) { const y = y0 + 0.03 + (i * (y1 - y0 - 0.06)) / k; lines.push(rect(a + 0.07, y - 0.013, b - 0.07, y + 0.013)); }
          surfaceDecal(m, y0 < 2 ? "slatDark" : "slats", at, n, lines, 0.026);
        }
        surfacePanel(m, "hoodStrip", at, n, rect(-6.8, y1 + 0.03, -5.32, y1 + 0.055), -0.01, 0.05);
      }
    });
  m.scope("railway name", () => {
    // "Bharatiya Rail"
    const [u, y, h, wide] = l.goods ? [-0.45, 3.04, 0.35, 0.92] : [0.22, 2.98, 0.45, 1.05];
    m.facets("letter", devanagari([BHARATIYA, RAIL], u, y, h, h * 0.11, false, wide).flatMap((q) => [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!]).map(([a, b]) => at(a, b, 0.006)), n);
  });
  if (l.goods) {
    m.scope("number", () => textOn(m, "letter", at, n, l.number, -6.36, 1.765, 0.37, 0.52, 0.17, 0.006));
    m.scope("class", () => textOn(m, "letter", at, n, "WAG9", -6.58, 1.4, 0.13, 0.7, 0.18, 0.006));
  } else {
    m.scope("number", () => textOn(m, "letter", at, n, l.number, 0.15, 1.82, 0.38, 0.72, 0.17, 0.006));
  }
  m.scope("cab joint", () => surfaceDecal(m, "seam", at, n, [-7.36, 7.36].map((x) => rect(x - 0.012, SKIRT, x + 0.012, EAVE)), 0.004));
  m.scope("gutter", () => block(m, "wRoof", -JOINT + 0.01, JOINT - 0.01, EAVE - 0.012, EAVE + 0.014, ...side(s, W - 0.02, W + 0.022)));
}

// --- roof, underframe, running gear ----------------------------------------------------------

/** A ribbed post insulator with a metal cap, from the roof at z up to y1. */
function post(m: MeshBuilder, x: number, z: number, y1: number, r = 0.05, sheds = 2): void {
  const y0 = 3.68;
  m.prism("insulator", ngon(5, r, 0, x, z), y0, y1, false);
  for (let i = 0; i < sheds; i++) { const y = CROWN + 0.03 + ((y1 - CROWN - 0.06) * (i + 0.5)) / sheds; m.loft("insulator", ngon(6, r, 0, x, z), y - 0.045, ngon(6, r * 1.9, 0, x, z), y + 0.02); }
  m.prism("steel", ngon(4, r * 1.1, 0, x, z), y1, y1 + 0.03);
}

function roof(m: MeshBuilder, l: Livery): void {
  m.scope("pantographs", () => {
    // the knees point to the middle; the trailing one is raised
    for (const e of [-1, 1])
      m.scope(e > 0 ? "front pantograph" : "rear pantograph", () => {
        singleArm(m, { xc: e * PANTO_X, roofY: CROWN, baseY: 4.03, h: e, raised: e < 0, lower: 1.6, upper: 1.55, armMat: "pantoArm", ownInsulators: true });
        for (const dx of [-0.55, 0.55]) for (const z of [-0.45, 0.45]) post(m, e * PANTO_X + dx, z, 4.02, 0.045, 2);
        // the drive's cylinder on its own post toward the cab
        m.rod("pantoArm", [e * 6.2, 4.12, 0], [e * 6.62, 4.12, 0], 0.09, 8);
        post(m, e * 6.45, 0, 4.03, 0.05, 2);
      });
  });
  m.scope("high voltage line", () => {
    const y = 4.3;
    for (const x of [-3.45, -2.2, 2.18, 3.5]) post(m, x, 0, y - 0.03);
    tubeX(m, "copperBar", 0.018, -3.95, y, 0, -0.1, y, 0, 6);
    tubeX(m, "copperBar", 0.018, 0.55, y, 0, 3.95, y, 0, 6);
    for (const e of [-1, 1]) m.rod("copperBar", [e * 3.93, y, 0], [e * 5.05, 4.08, 0], 0.016, 5);
  });
  m.scope("circuit breaker", () => {
    // the vacuum breaker on its tall insulator, the earthing switch and the transformer's bushing
    block(m, "unit", -0.35, 1.5, 3.72, 3.8, -0.36, 0.36);
    m.prism("insulator", ngon(10, 0.13, 0, 1.15, 0), 3.79, 4.1);
    for (let i = 0; i < 4; i++) m.prism("insulator", ngon(12, 0.2, 0, 1.15, 0), 3.82 + i * 0.07, 3.85 + i * 0.07);
    m.rod("insulator", [0.1, 4.28, 0], [0.62, 4.28, 0], 0.1, 10);
    for (const x of [0.2, 0.36, 0.52]) m.rod("insulator", [x - 0.02, 4.28, 0], [x + 0.02, 4.28, 0], 0.145, 10);
    post(m, 0.36, 0, 4.22, 0.07);
    post(m, -0.1, 0, 4.28, 0.05);
    m.rod("copperBar", [1.15, 4.1, 0], [0.62, 4.28, 0], 0.02, 5);
    post(m, 1.75, 0.0, 4.27, 0.05);
    m.rod("copperBar", [1.75, 4.3, 0], [1.15, 4.12, 0], 0.02, 5);
  });
  m.scope("filter box", () => {
    block(m, l.goods ? "unitDark" : "unit", -2.08, -0.78, 3.86, 4.19, -0.5, 0.5);
    for (const s of [-1, 1]) {
      const lines: Ring[] = [];
      for (let i = 0; i < 14; i++) lines.push(rect(-2.02 + i * 0.09, 3.9, -1.975 + i * 0.09, 4.15));
      surfaceDecal(m, "unitDark", onPlane(s, 0.5), [0, 0, s], lines, 0.005);
      for (const x of [-1.95, -0.9]) block(m, "unitDark", x - 0.04, x + 0.04, 3.68, 3.87, ...side(s, 0.38, 0.46));
    }
  });
  m.scope("ventilators", () => {
    for (const e of [-1, 1]) {
      m.prism("wRoof", ngon(12, 0.3, 0, e * 7.02, 0.35 * e), 3.68, 3.85);
      m.loft("wRoof", ngon(12, 0.3, 0, e * 7.02, 0.35 * e), 3.85, ngon(12, 0.2, 0, e * 7.02, 0.35 * e), 3.9);
    }
  });
  // the lift-off roof sections' joints and their eave clips
  m.scope("roof joints", () => {
    const strip = (mat: string, x: number, half: number, s: number, from: number, to: number, d: number) => {
      for (let i = from; i < to; i++) {
        const [p, q] = [ROOM[i - 1]!, ROOM[i]!];
        const pts: Vec3[] = [];
        quad(pts, [x - half, p[1] + d, s * (p[0] + d)], [x + half, p[1] + d, s * (p[0] + d)], [x + half, q[1] + d, s * (q[0] + (q[0] > 0 ? d : 0))], [x - half, q[1] + d, s * (q[0] + (q[0] > 0 ? d : 0))]);
        m.facets(mat, pts, [0, 1, s]);
      }
    };
    for (const s of [-1, 1]) {
      for (const x of [-1.88, 1.88]) strip("roofSeam", x, 0.03, s, 2, ROOM.length, 0.008);
      for (const x of [-6.2, -4.75, -3.3, -0.75, 0.75, 3.3, 4.75, 6.2]) strip("roofSeam", x, 0.07, s, 3, 4, 0.01);
    }
  });
}

function underframe(m: MeshBuilder): void {
  m.scope("frame", () => {
    block(m, "gearDark", -9.35, 9.35, 1.02, Y0 - 0.006, -1.15, 1.15);
    block(m, "gearDark", -2.65, 2.65, 0.4, 1.0, -0.68, 0.68);
  });
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right cases" : "left cases", () => {
      const X = (a: number, b: number): [number, number] => (s > 0 ? [a, b] : [-b, -a]);
      const zz = side(s, 0, 1.36), n: Vec3 = [0, 0, s];
      // the transformer's tank with its round lower corners and two ribs
      m.scope("transformer", () => {
        const o: Array<[number, number]> = [[-0.92, 1.03], [-0.92, 0.45], [-0.84, 0.29], [-0.7, 0.22], [0.66, 0.22], [0.8, 0.29], [0.86, 0.45], [0.86, 1.03]];
        sweepZ(m, "gear", o.map(([a, y]): [number, number] => [s * a, y]), zz);
        for (const a of [-0.45, 0.38]) block(m, "gearLight", ...X(a - 0.03, a + 0.03), 0.24, 1.0, ...side(s, 1.35, 1.42));
        surfaceDecal(m, "gearDark", onPlane(s, 1.36), n, [rect(...pair(X(-0.12, 0.1), 0.45, 0.95))], 0.004);
      });
      // the battery box toward the right-hand bogie
      m.scope("battery box", () => {
        block(m, "gearLight", ...X(1.32, 2.44), 0.25, 0.94, ...side(s, 0.7, 1.4));
        surfaceDecal(m, "gearDark", onPlane(s, 1.4), n, [rect(...pair(X(1.6, 1.62), 0.28, 0.91)), rect(...pair(X(2.14, 2.16), 0.28, 0.91))], 0.004);
      });
      // the compressors toward the other
      m.scope("compressor", () => {
        block(m, "gearDark", ...X(-2.6, -1.3), 0.95, 1.05, ...side(s, 0.7, 1.35));
        block(m, "gearDark", ...X(-2.5, -1.4), 0.36, 0.95, ...side(s, 0.7, 0.95));
        m.rod("gearLight", [s * -2.5, 0.62, s * 1.15], [s * -1.95, 0.62, s * 1.15], 0.2, 8);
        m.rod("gear", [s * -1.9, 0.62, s * 1.15], [s * -1.42, 0.62, s * 1.15], 0.23, 8);
        for (const a of [-2.35, -1.7]) m.rod("gear", [s * a, 0.7, s * 1.18], [s * a, 1.0, s * 1.18], 0.09, 5, false);
      });
      // the bank of cooling pipes under the skirt
      m.scope("pipes", () => {
        for (let i = 0; i < 3; i++) m.rod("pipe", [s * -1.95, 1.19 - i * 0.065, s * (1.45 - i * 0.02)], [s * (1.75 - i * 0.2), 1.19 - i * 0.065, s * (1.45 - i * 0.02)], 0.024, 5);
        for (const a of [-1.8, -0.8, 0.2, 1.1]) block(m, "gear", ...X(a - 0.02, a + 0.02), 1.02, Y0 - 0.003, ...side(s, 1.36, 1.49));
      });
    });
}
/** An x span and a y span as a rectangle's corners. */
const pair = (x: [number, number], y0: number, y1: number): [number, number, number, number] => [x[0], y0, x[1], y1];

/** The welded three-axle bogie: a deep frame standing outside the wheels, springs over the axle boxes, the guide plates between the axles. */
function bogie(m: MeshBuilder, e: number): void {
  m.bogie(() => {
    const K = 16, R = WHEEL_R, ay = R; // a corner of the tyre stands on the rail
    AXLES.forEach((a, i) =>
      m.scope("wheelset", () => {
        const x = e * a;
        const axle = ngon(6, 0.09, 0, x, ay);
        m.sweep("steel", "z", axle, -0.85, axle, 0.85, false);
        for (const s of [-1, 1]) {
          sweepZ(m, "tyre", ngon(K, R, 0, x, ay), side(s, 0.665, 0.8)); // the game's standard-gauge wheelset, not the real 1,676 mm
          surfaceDecal(m, "wheel", (u, y, d) => [u, y, s * (0.8 + d)], [0, 0, s], [ngon(10, R * 0.8, 0, x, ay)], 0.004);
          m.scope("axle box", () => {
            // the box with its wing under each spring, and the round cover
            const wing: Ring = [[x - 0.44, 0.44], [x - 0.24, 0.3], [x + 0.24, 0.3], [x + 0.44, 0.44], [x + 0.44, 0.52], [x + 0.2, 0.8], [x - 0.2, 0.8], [x - 0.44, 0.52]];
            sweepZ(m, "gear", wing, side(s, 1.0, 1.2));
            sweepZ(m, "gearLight", ngon(8, 0.17, Math.PI / 8, x, ay), side(s, 1.19, 1.3));
            surfaceDecal(m, "gearDark", (u, y, d) => [u, y, s * (1.3 + d)], [0, 0, s], [ngon(8, 0.09, Math.PI / 8, x, ay)], 0.005);
          });
          m.scope("primary suspension", () => {
            for (const d of [-0.33, 0.33]) {
              for (let k = 0; k < 2; k++) m.prism("coil", ngon(6, 0.1, 0, x + d, s * 1.1), 0.54 + k * 0.15, 0.64 + k * 0.15, false);
              m.prism("gearDark", ngon(4, 0.08, 0, x + d, s * 1.1), 0.5, 0.86, false);
            }
            // the damper standing beside the box
            const q = x + e * (i === 0 ? -0.56 : 0.56);
            m.rod("gearLight", [q, 0.46, s * 1.29], [q, 0.8, s * 1.29], 0.055, 5);
            m.rod("gearDark", [q, 0.78, s * 1.29], [q, 1.08, s * 1.29], 0.04, 5, false);
          });
        }
        const dx = i === 2 ? 0.52 : -0.52;
        const motor = ngon(6, 0.33, 0, x + e * dx, ay + 0.06);
        m.sweep("gearDark", "z", motor, -0.72, motor, 0.72);
      }));
    m.scope("frame", () => {
      for (const s of [-1, 1]) {
        const poly = (mat: string, q: ReadonlyArray<readonly [number, number]>, z0: number, z1: number) => sweepZ(m, mat, q.map(([a, y]): [number, number] => [e * a, y]), side(s, z0, z1));
        // the side frame, dipped over each axle box and deep between them
        poly("gear", [[2.75, 0.84], [8.7, 0.84], [8.55, 1.08], [2.75, 1.08]], 1.04, 1.24);
        for (const [a, b] of [[AXLES[2], AXLES[1]], [AXLES[1], AXLES[0]]] as const) {
          const mid = (a + b) / 2;
          // the guide plate hanging between two wheels
          poly("gear", [[mid - 0.4, 0.86], [mid - 0.16, 0.42], [mid + 0.16, 0.42], [mid + 0.4, 0.86]], 1.05, 1.27);
          poly("gearLight", [[mid - 0.34, 1.04], [mid - 0.1, 0.44], [mid - 0.04, 0.44], [mid - 0.24, 1.04]], 1.26, 1.31);
          // the brake cylinder lying over the frame and its hose
          m.rod("gearLight", [e * (mid - 0.02), 1.0, s * 1.3], [e * (mid + 0.34), 1.0, s * 1.3], 0.115, 7);
          m.rod("gearDark", [e * (mid + 0.33), 1.0, s * 1.3], [e * (mid + 0.56), 0.84, s * 1.3], 0.03, 5);
        }
        // the low rod joining the axle boxes' guides
        m.rod("gear", [e * 2.95, 0.36, s * 1.24], [e * 8.5, 0.36, s * 1.24], 0.026, 5);
      }
      for (const a of [5.1, 6.9]) block(m, "gearDark", e * a - 0.17, e * a + 0.17, 0.62, 1.06, -1.06, 1.06);
      for (const a of [2.82, 8.575]) block(m, "gearDark", e * a - 0.06, e * a + 0.06, 0.85, 1.05, -1.06, 1.06);
    });
    m.scope("boxes", () => {
      for (const s of [-1, 1]) {
        // the sandbox with its sloping lid ahead of the leading axle, the ladder steps beside it
        const box = (a: number, b: number, y0: number, y1: number, z0: number, z1: number) => {
          const [zi, zo] = side(s, z0, z1);
          const [x0, x1] = side(e, a, b);
          block(m, "gear", x0, x1, y0, y1, zi, zo);
          const lid: Vec3[] = [], c1 = s * z1, c0 = s * z0;
          quad(lid, [x0, y1, c1], [x1, y1, c1], [x1, y1 + 0.12, c0], [x0, y1 + 0.12, c0]);
          m.facets("gearLight", lid, [0, 1, s]);
          const behind: Vec3[] = [];
          quad(behind, [x0, y1, c0], [x1, y1, c0], [x1, y1 + 0.12, c0], [x0, y1 + 0.12, c0]);
          m.facets("gear", behind, [0, 0, -s]);
          for (const [x, d] of [[x0, -1], [x1, 1]] as const) m.facets("gear", [[x, y1, c1], [x, y1, c0], [x, y1 + 0.12, c0]], [d, 0, 0]);
        };
        box(8.5, 8.93, 0.5, 0.9, 1.0, 1.42);
        box(2.8, 3.58, 0.38, 0.9, 1.0, 1.36);
        for (const a of [8.06, 8.42]) m.rod("gearDark", [e * a, 0.36, s * 1.42], [e * a, 1.12, s * 1.34], 0.022, 4);
        for (const y of [0.36, 0.66, 0.95]) { const [x0, x1] = side(e, 8.04, 8.44); block(m, "gearLight", x0, x1, y - 0.012, y + 0.012, ...side(s, 1.3, 1.46)); }
        // the air reservoir over the leading axle
        m.rod("gearLight", [e * 7.62, 1.05, s * 1.22], [e * 8.02, 1.05, s * 1.22], 0.125, 8);
      }
    });
  });
}

// --- the design's builders -------------------------------------------------------------------

export function irWap7(v?: ParamValues): MeshBuilder {
  const l = livery(v);
  const m = new MeshBuilder(palette(l));
  m.scope("body", () => {
    m.scope("machine room", () => roomShell(m));
    for (const e of [1, -1]) m.scope(e > 0 ? "front cab shell" : "rear cab shell", () => cabShell(m, l, e));
    underframe(m);
  });
  m.scope("sides", () => {
    for (const s of [1, -1])
      m.scope(s > 0 ? "right side" : "left side", () => {
        roomSide(m, l, s);
        for (const e of [1, -1]) m.scope(e > 0 ? "front cab" : "rear cab", () => cabSide(m, l, e, s));
      });
  });
  for (const e of [1, -1]) m.scope(e > 0 ? "front cab" : "rear cab", () => face(m, l, e));
  m.scope("bogies", () => {
    for (const e of [1, -1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => bogie(m, e));
  });
  m.scope("roof equipment", () => roof(m, l));
  return m;
}

/** The distant model: the leaning faces over the skirt, the stripe, the hoods, windscreens, grilles, the air conditioners and gear (no pantograph). */
export function irWap7Lod(v?: ParamValues, budget = 100): MeshBuilder {
  const l = livery(v);
  const tip: LodTable = [[1.0, 9.6], [SKIRT, 9.8], [BROW, 9.36], [CROWN, 8.6]];
  const paint = sideBands("stripe", EAVE);
  const parts: LodPart[] = [
    { draw: (m) => m.scope("running gear", () => { for (const e of [-1, 1]) lodBogie(m, e * BOGIE_X, 2.9, 1.0, 1.25, "gearDark"); }) },
    { optional: 30, draw: (m) => m.scope("cases", () => lodSideBox(m, "gearDark", [[-2.45, 0.24], [2.45, 0.24], [2.45, 1.1], [-2.45, 1.1]], -1.38, 1.38)) },
    { optional: 40, draw: (m) => m.scope("front cab roof", () => lodRoofBox(m, "wRoof", 7.4, 8.8, 1.0, 0.55, 3.68, l.goods ? 3.95 : 4.2)) },
    { optional: 39, draw: (m) => m.scope("rear cab roof", () => lodRoofBox(m, "wRoof", -8.8, -7.4, 1.0, 0.55, 3.68, l.goods ? 3.95 : 4.2)) },
    { optional: 8, draw: (m) => m.scope("filter box", () => lodRoofBox(m, "unitDark", -2.08, -0.78, 0.5, 0.5, 3.7, 4.19)) },
  ];
  return fitLod({
    palette: palette(l),
    shells: [{
      y0: 1.0, hw: [[1.0, W], [EAVE, W], [CROWN, 0.7]], tip, side: paint, end: paint, roof: "wRoof",
      sideWindows: [{ u: [4.36, 5.7], y: [2.28, 3.27], mat: "mesh", optional: 20 }, { u: [7.65, 9.0], y: [2.66, 3.24], mat: "lodGlass", mirror: true, optional: 35 }],
      endWindows: windowBands([{ u: [-1.12, 1.12], y: [2.66, 3.33] }], 0),
    }],
    parts,
  }, budget);
}
