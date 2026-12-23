// The WAP-4 (Chittaranjan Locomotive Works, 1994 on): the Indian Railways' Co-Co 25 kV
// passenger electric, 18.794 m over the buffers, 3.18 m wide, 1.092 m wheels. Drawn as
// Arakkonam's later engines run, 22829 ("Rajdhani red") and 22726 ("Shatabdi blue"): the
// broad flat face sloping back from the protruding ledge at 1.7 m to the arched lip over two
// rounded windscreens behind close-barred guards; below the ledge the dark recess with the
// buffers between the cabs' side cheeks, and the mesh cattle guard. The cabs stand higher
// than the machine room and reach lower; the room has eleven louvres a side, a small
// window over every second one, and a grey roof with resistor cages and two single-arm
// pantographs. Early engines (eleven windows a side) and the WAP-1 body are not mixed in.
// The measures were read through cameras fitted to three photographs, to about 3 cm
// (assets/ir-wap4/SOURCES.md). docs/models/india-trains.md.

import { MeshBuilder, ngon, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { block, side } from "./vehicleParts.ts";
import { bandAt, tubeX, type Band } from "./cd163.ts";
import { KIT_PALETTE, c, lerpTable, rect, roundRect, singleArm, surfaceDecal, surfacePanel, sweepZ, type Place } from "./czElectricKit.ts";
import { enumParam } from "./emuParts.ts";
import { fitLod, lodBogie, lodRoofBox, lodSideBox, windowBands, type LodPart, type Table as LodTable } from "./lodKit.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";

type Table = ReadonlyArray<readonly [number, number]>;
type Span = readonly [number, number];

// --- measures (m) -----------------------------------------------------------------------

const HALF = 18.794 / 2; // over the buffers
const W = 1.59; // the cabs' half width; the machine room's sides stand 2 cm in
const WR = 1.57;
const Y0 = 1.28; // the machine room's bottom edge
const LEDGE = 1.69; // the face's foot, on the protruding ledge
const CAB_TOP = 3.62, FOREHEAD = 3.42; // the cab sides' head; the face is grey above FOREHEAD outside the lip
const JOINT = 6.83; // |x| of the cabs' rear walls
const ROOM_ROOF = 3.61, CROWN = 3.92;

/** The face's plane [y, |x|], leaning back 0.38 m a metre, then the cab roof's round front. */
const TIP: Table = [[LEDGE, 9.145], [CAB_TOP, 8.41], [3.72, 8.36], [3.82, 8.25], [3.89, 8.03], [CROWN, 7.75]];
/** The cab side's front edge [y, |x|]: it leans back further than the face, and below the ledge runs back to the cattle guard. */
const EDGE: Table = [[0.87, 8.8], [1.45, 9.08], [LEDGE, 9.1], [CAB_TOP, 8.26], [3.72, 8.2], [3.82, 8.06], [3.89, 7.84], [CROWN, 7.6]];
/** The half width at that front edge, and along the cab from TAPER_X back. */
const FACE_W: Table = [[0.87, 1.44], [LEDGE, 1.44], [CAB_TOP, 1.49], [3.72, 1.42], [3.82, 1.26], [3.89, 0.96], [CROWN, 0.55]];
const CAB_W: Table = [[CAB_TOP, W], [3.72, 1.53], [3.82, 1.37], [3.89, 1.06], [CROWN, 0.62]];
const TAPER_X = 7.7;
/** How far inside the front edge's width the flat of the face ends. */
const ROUND = 0.09;
/** The machine room's half section [z, y]. */
const ROOM: Ring = [[WR, Y0], [WR, 3.3], [1.53, 3.37], [1.4, 3.49], [1.1, 3.57], [0, ROOM_ROOF]];

/** Eleven louvres a side at this pitch about the middle, a window over every second one. */
const BAY = { pitch: 1.24, w: 0.8, louvre: [2.2, 2.79] as Span, pane: [2.945, 3.155] as Span };
const STRIPE: Span = [1.95, 2.19];
const SKIRT = 1.61;
/** Windscreens: |u| from the centre line, heights; their guards. */
const SCREEN = { u: [0.17, 1.095] as Span, y: [2.905, 3.515] as Span };
const GUARD = { u: [0.045, 1.165] as Span, y: [2.875, 3.585] as Span };
/** Axles of a bogie (|x|): the outer gap 1.75 m, the inner 2.1 m. */
const AXLES = [7.15, 5.4, 3.3] as const;
const BOGIE_X = 5.25, WHEEL_R = 0.546;
const PANTO_X = 4.4;
const BUFFER_Y = 1.105, BUFFER_Z = 0.978; // the Indian broad gauge's 1.956 m between buffer centres

// --- liveries -----------------------------------------------------------------------------

interface Livery {
  title: string; number: string;
  body: string;
  /** The face's and cabs' stripe, or the colour above `upper`. */
  accent: string; upper?: number;
  /** The cab sides' own colour, down to their lower edge. */
  cabSide?: string;
  skirt: string; letter: string; bolt: string; roof: string;
  /** The door rails, the grab irons and the handrail across the face. */
  rail: string; iron: string;
}

/** The keys are stored in saved maps: never rename them. */
const LIVERIES: Record<string, Livery> = {
  // Arakkonam 22829: red, the yellow stripe on the cabs, a fluorescent red one along the machine room
  rajdhani: { title: "Rajdhani red", number: "22829", body: "#cb1a2d", accent: "#f2b418", skirt: "#4b5157", letter: "#f5bd1d", bolt: "#f9c312", rail: "#b3152a", iron: "#a51327", roof: "#a4a8a5" },
  // Arakkonam 22726: the face dark blue, pale yellow round the windscreens and on the cab sides; the
  // machine room is not photographed (described as dark blue and cream, taken as the same yellow, with the fluorescent red stripe)
  shatabdi: { title: "Shatabdi blue", number: "22726", body: "#2f3b7c", accent: "#dccf86", upper: 2.86, cabSide: "#dccf86", skirt: "#1b2150", letter: "#f0a92e", bolt: "#ece07c", rail: "#cdbf76", iron: "#232843", roof: "#a4a8a5" },
};

export const WAP4_PARAMS: ParamSpec[] = [enumParam("livery", "Livery", Object.fromEntries(Object.entries(LIVERIES).map(([k, v]) => [k, v.title])))];

const livery = (v?: ParamValues): Livery => LIVERIES[resolveParams(WAP4_PARAMS, v).livery!]!;

function cabBands(l: Livery): Band[] {
  if (l.cabSide !== undefined) return [[0, CAB_TOP, "cream"], [CAB_TOP, 9, "wRoof"]];
  return [[0, SKIRT, "skirt"], [SKIRT, STRIPE[0], "body"], [STRIPE[0], STRIPE[1], "accent"], [STRIPE[1], CAB_TOP, "body"], [CAB_TOP, 9, "wRoof"]];
}
const roomBands = (l: Livery): Band[] => (l.upper !== undefined ? [[0, SKIRT, "skirt"], [SKIRT, l.upper, "body"], [l.upper, 3.3, "cream"], [3.3, 9, "wRoof"]] : [[0, SKIRT, "skirt"], [SKIRT, 3.3, "body"], [3.3, 9, "wRoof"]]);
/** The rounded edge beside the face: painted with it, to the cab sides' head. */
const edgeBands = (l: Livery): Band[] => (l.upper !== undefined ? [[0, l.upper, "body"], [l.upper, CAB_TOP, "accent"], [CAB_TOP, 9, "wRoof"]] : cabBands(l));
const faceBands = (l: Livery): Band[] => (l.upper !== undefined ? [[0, l.upper, "body"], [l.upper, FOREHEAD, "accent"], [FOREHEAD, 9, "wRoof"]] : [[0, FOREHEAD, "body"], [FOREHEAD, 9, "wRoof"]]);

function palette(l: Livery): Record<string, MaterialSpec> {
  const louvre = l.upper !== undefined ? "#28326a" : "#a5182a";
  return {
    ...KIT_PALETTE,
    body: c(l.body), accent: c(l.accent), skirt: c(l.skirt, 0.65), letter: c(l.letter), cream: c(l.cabSide ?? l.body), bolt: c(l.bolt), hand: c(l.rail), iron: c(l.iron), wRoof: { color: l.roof, roughness: 0.75 },
    fluo: c("#f2505a", 0.45), shutter: c(louvre, 0.7), shutterLine: c(l.upper !== undefined ? "#171d45" : "#6e0f1d", 0.8),
    recess: c("#17181a", 0.9), beam: c("#2f3337", 0.8), guard: c("#232528", 0.6), guardBar: c("#6a7075", 0.5), plough: c("#3a3d40", 0.85), bar: c("#6b6e6e", 0.75), guardIron: c("#b02a26", 0.7),
    gear: c("#4c4f52", 0.8), gearDark: c("#2c2e30", 0.85), barrel: c("#5e6265", 0.7), pipe: c("#9b9582", 0.7), wheel: c("#4d4945", 0.8), tyre: c("#5a5651", 0.6),
    bufferHead: c("#5b5f62", 0.7), bufferFace: c("#46494c", 0.8), knuckle: c("#75665a", 0.8), hose: c("#26282a", 0.8), hoseEnd: c("#1f6b4c", 0.6),
    silver: c("#c3c7c9", 0.4), socketRed: c("#c23a30"), whitePaint: c("#f1f1ec"), rimBrown: c("#7d7360", 0.7), seam: c("#73777a", 0.8),
    pantoArm: c("#dba018", 0.55), insulator: c("#5d4a41", 0.6), porcelain: c("#d2cdbf", 0.5), cage: c("#3b352f", 0.85), cageBar: c("#6f6555", 0.8), copperBar: c("#7e776b", 0.6),
    crestYellow: c("#d9dc2c"), crestDark: c("#1d3b2a"), crestSky: c("#8fb0b8"), crestCream: c("#ead9bf"),
    flagSaffron: c("#ef7a1c"), flagWhite: c("#fafafa"), flagGreen: c("#0f8a52"), flagBlue: c("#2b3a86"),
  };
}

// --- the shell ------------------------------------------------------------------------------

/** The cab side's half width at |x| = a, height y: tapering from TAPER_X to the front edge. */
function cabZ(a: number, y: number): number {
  const w = lerpTable(CAB_W, y);
  if (a <= TAPER_X) return w;
  const xe = lerpTable(EDGE, y);
  return w + ((lerpTable(FACE_W, y) - w) * (a - TAPER_X)) / (xe - TAPER_X);
}

/** The viewer's right (u), the height and the distance off end e's face: the same drawing serves both ends. */
const onFace = (e: number): Place => (u, y, d) => [e * (lerpTable(TIP, y) + d), y, -e * u];
/** The viewer's right (u) along the machine room's side s. */
const onRoom = (s: number): Place => (u, y, d) => [s * u, y, s * (WR + d)];
/** |x| along the cab side at end e, side s. */
const onCab = (e: number, s: number): Place => (a, y, d) => [e * a, y, s * (cabZ(a, y) + d)];

/** Half the cab's plan ring at height y as [|x|, |z|] from the end of the face's flat back to the rear wall. */
function cabRing(y: number): Array<[number, number]> {
  const tip = lerpTable(TIP, y), xe = lerpTable(EDGE, y), wf = lerpTable(FACE_W, y);
  return [[tip, wf - ROUND], [tip - (tip - xe) * 0.3, wf - 0.026], [xe, wf], [Math.min(TAPER_X, xe - 0.01), lerpTable(CAB_W, y)], [JOINT, lerpTable(CAB_W, y)]];
}

const quad = (out: Vec3[], a: Vec3, b: Vec3, p: Vec3, d: Vec3): void => { out.push(a, b, p, a, p, d); };

function cabShell(m: MeshBuilder, l: Livery, e: number): void {
  const sideB = cabBands(l), faceB = faceBands(l), edgeB = edgeBands(l);
  const ys = new Set<number>(TIP.map(([y]) => y));
  for (const bands of [sideB, faceB, edgeB]) for (const [a] of bands) if (a > LEDGE && a < CROWN) ys.add(a);
  const heights = [...ys].sort((a, b) => a - b);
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
        for (let j = 1; j < p.length; j++) {
          const mat = bandAt(j < 3 ? edgeB : sideB, (y0 + y1) / 2)[2];
          const [a, b, a1, b1] = [p[j - 1]!, p[j]!, q[j - 1]!, q[j]!];
          const pts: Vec3[] = [];
          quad(pts, [e * a[0], y0, s * a[1]], [e * b[0], y0, s * b[1]], [e * b1[0], y1, s * b1[1]], [e * a1[0], y1, s * a1[1]]);
          m.facets(mat, pts, [e * (a[1] < b[1] ? b[1] - a[1] : 0), 0.05, s * (a[0] - b[0])]);
        }
      }
      // below the ledge: the side reaches down to the cattle guard ahead of the bogie
      const wall = (a: number, y: number, d = 0): Vec3 => [e * a, y, s * (cabZ(a, y) + d)];
      const x = (y: number) => lerpTable(EDGE, y);
      m.scope("skirt", () => {
        for (const [y0, y1] of [[Y0, 1.45], [1.45, SKIRT], [SKIRT, LEDGE]] as const) {
          const pts: Vec3[] = [];
          quad(pts, wall(x(y0), y0), wall(TAPER_X, y0), wall(TAPER_X, y1), wall(x(y1), y1));
          quad(pts, wall(TAPER_X, y0), wall(JOINT, y0), wall(JOINT, y1), wall(TAPER_X, y1));
          m.facets(bandAt(sideB, (y0 + y1) / 2)[2], pts, [0, 0, s]);
        }
        const low = (d: number): Vec3[] => {
          const [a, b, f, g, h] = [wall(8.02, 0.87, d), wall(x(0.87), 0.87, d), wall(x(Y0), Y0, d), wall(TAPER_X, Y0, d), wall(7.55, Y0, d)];
          return [a, b, f, a, f, g, a, g, h];
        };
        m.facets(sideB[0]![2], low(0), [0, 0, s]);
        m.facets("beam", low(-0.03), [0, 0, -s]);
        // the cheek's front edge and its inner wall beside the recess
        for (const [y0, y1] of [[0.87, 1.45], [1.45, LEDGE]] as const) {
          const P = (y: number): Vec3[] => [[e * 8.6, y, s * 1.33], [e * (x(y) + 0.03), y, s * 1.33], [e * (x(y) + 0.03), y, s * 1.41], [e * x(y), y, s * 1.44]];
          const [p, q] = [P(y0), P(y1)];
          const inner: Vec3[] = [], front: Vec3[] = [];
          quad(inner, p[0]!, p[1]!, q[1]!, q[0]!);
          quad(front, p[1]!, p[2]!, q[2]!, q[1]!);
          quad(front, p[2]!, p[3]!, q[3]!, q[2]!);
          m.facets("beam", inner, [0, 0, -s]);
          m.facets("skirt", front, [e, 0, s * 0.3]);
        }
        // its underside, and the slanting rear edge of the plate
        const xb = x(0.87), under: Vec3[] = [], back: Vec3[] = [];
        quad(under, [e * 8.6, 0.87, s * 1.33], [e * (xb + 0.03), 0.87, s * 1.33], [e * xb, 0.87, s * 1.44], wall(8.6, 0.87));
        m.facets("beam", under, [0, -1, 0]);
        quad(back, wall(8.02, 0.87), wall(8.02, 0.87, -0.03), wall(7.55, Y0, -0.03), wall(7.55, Y0));
        m.facets("beam", back, [-e, -1, 0]);
      });
    });
  m.scope("rear wall", () => {
    const sec: Vec3[] = [];
    const rows: Array<[number, number]> = [[Y0, W], ...CAB_W.map(([y, w]): [number, number] => [y, w])];
    for (let i = 1; i < rows.length; i++) {
      const [a, b] = [rows[i - 1]!, rows[i]!];
      quad(sec, [e * JOINT, a[0], -a[1]], [e * JOINT, a[0], a[1]], [e * JOINT, b[0], b[1]], [e * JOINT, b[0], -b[1]]);
    }
    m.facets("wRoof", sec, [-e, 0, 0]);
  });
  m.scope("roof", () => {
    const r = cabRing(CROWN);
    const pts: Vec3[] = [];
    for (let i = 1; i < r.length; i++) quad(pts, [e * r[i - 1]![0], CROWN, -r[i - 1]![1]], [e * r[i - 1]![0], CROWN, r[i - 1]![1]], [e * r[i]![0], CROWN, r[i]![1]], [e * r[i]![0], CROWN, -r[i]![1]]);
    m.facets("wRoof", pts, [0, 1, 0]);
  });
}

function roomShell(m: MeshBuilder, l: Livery): void {
  const bands = roomBands(l);
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right" : "left", () => {
      for (let i = 1; i < ROOM.length; i++) {
        const [p, q] = [ROOM[i - 1]!, ROOM[i]!];
        const cuts = i === 1 ? [p[1], ...bands.map((b) => b[0]).filter((y) => y > p[1] && y < q[1]), q[1]] : [p[1], q[1]];
        for (let k = 1; k < cuts.length; k++) {
          const [y0, y1] = [cuts[k - 1]!, cuts[k]!];
          const pts: Vec3[] = [];
          quad(pts, [-JOINT, y0, s * p[0]], [JOINT, y0, s * p[0]], [JOINT, y1, s * (i === 1 ? p[0] : q[0])], [-JOINT, y1, s * (i === 1 ? p[0] : q[0])]);
          m.facets(bandAt(bands, (y0 + y1) / 2)[2], pts, [0, i === 1 ? 0 : 1, s]);
        }
      }
    });
}

// --- the face -------------------------------------------------------------------------------

/** The band `t` wide inside a rounded rectangle, painted `d` off the surface. */
function outline(m: MeshBuilder, mat: string, at: Place, n: Vec3, u: Span, y: Span, r: number, t: number, d: number, k = 1): void {
  const o = roundRect(u[0], u[1], y[0], y[1], r, k), q = roundRect(u[0] + t, u[1] - t, y[0] + t, y[1] - t, Math.max(r - t, 0.01), k);
  surfaceDecal(m, mat, at, n, o.map((p, i): Ring => [p, o[(i + 1) % o.length]!, q[(i + 1) % o.length]!, q[i]!]), d);
}

/** Text centred at (u, y), `h` high, its letters `wide` and its strokes `bold` of that. */
function textOn(m: MeshBuilder, mat: string, at: Place, n: Vec3, text: string, u: number, y: number, h: number, wide = 0.75, bold = 0.2): void {
  const w = h * wide, gap = h * 0.17, width = strokeWidth(text, w, gap);
  m.facets(mat, strokeText(text, u - width / 2, y - h / 2, h, w, gap, false, h * bold).map(([a, b]) => at(a, b, 0.012)), n);
}

/** One windscreen (s = +1 on the viewer's right): the pane in its rubber, the wiper, the close-barred guard on its brackets. */
function windscreen(m: MeshBuilder, at: Place, n: Vec3, s: number): void {
  const span = (q: Span): Span => (s > 0 ? q : [-q[1], -q[0]]);
  const u = span(SCREEN.u), g = span(GUARD.u);
  m.scope("frame", () => surfacePanel(m, "rubber", at, n, roundRect(u[0] - 0.013, u[1] + 0.013, SCREEN.y[0] - 0.013, SCREEN.y[1] + 0.013, 0.13, 4), 0, 0.016));
  m.scope("glass", () => surfacePanel(m, "glass", at, n, roundRect(u[0], u[1], SCREEN.y[0], SCREEN.y[1], 0.12, 4), 0.005, 0.024));
  m.scope("wiper", () => {
    const pu = s * 0.583;
    surfacePanel(m, "rubber", at, n, ngon(6, 0.045, 0, pu, 2.81), 0, 0.06);
    m.rod("rubber", at(pu, 2.81, 0.055), at(pu - 0.2, 3.16, 0.06), 0.014, 4);
    m.rod("rubber", at(pu - 0.12, 2.98, 0.055), at(pu - 0.28, 3.38, 0.055), 0.013, 4);
  });
  m.scope("guard", () => {
    outline(m, "guard", at, n, g, GUARD.y, 0.13, 0.024, 0.104, 3);
    const bars: Ring[] = [];
    const count = 21;
    for (let i = 1; i < count; i++) {
      const cu = g[0] + ((g[1] - g[0]) * i) / count;
      bars.push(rect(cu - 0.007, GUARD.y[0] + 0.012, cu + 0.007, GUARD.y[1] - 0.012));
    }
    surfaceDecal(m, "guardBar", at, n, bars, 0.098);
    for (const f of [0.1, 0.68, 0.84]) {
      const y = GUARD.y[0] + (GUARD.y[1] - GUARD.y[0]) * f;
      surfaceDecal(m, "guard", at, n, [rect(g[0] + 0.005, y - 0.01, g[1] - 0.005, y + 0.01)], 0.108);
    }
    for (const cu of [g[0], g[1]]) for (const f of [0.1, 0.84]) {
      const y = GUARD.y[0] + (GUARD.y[1] - GUARD.y[0]) * f;
      surfacePanel(m, "guard", at, n, rect(cu - 0.022, y - 0.022, cu + 0.022, y + 0.022), 0, 0.1);
    }
  });
}

/** The lightning bolt on the viewer's right (the left one is its mirror image), traced on 22829. */
const BOLT: Ring[] = [
  [[0.19, 2.045], [0.329, 2.035], [0.473, 2.164], [0.55, 2.58]],
  [[0.17, 1.735], [0.608, 2.153], [0.473, 2.164], [0.329, 2.035]],
];

/** The shed's round crest: toothed white rim, yellow band with its lettering, the locomotive in the middle. */
function crest(m: MeshBuilder, at: Place, n: Vec3): void {
  const y = 2.365;
  const disc = (mat: string, r: number, k: number, d: number) => surfaceDecal(m, mat, at, n, [ngon(k, r, 0, 0, y)], d);
  disc("whitePaint", 0.212, 24, 0.006);
  const ticks = (count: number, r: number, h: number, w: number, skip: (i: number) => boolean): Ring[] => {
    const out: Ring[] = [];
    for (let i = 0; i < count; i++) {
      if (skip(i)) continue;
      const a = (2 * Math.PI * i) / count, [ca, sa] = [Math.cos(a), Math.sin(a)];
      const p = (rr: number, t: number): [number, number] => [rr * ca - t * sa, y + rr * sa + t * ca];
      out.push([p(r - h / 2, -w / 2), p(r + h / 2, -w / 2), p(r + h / 2, w / 2), p(r - h / 2, w / 2)]);
    }
    return out;
  };
  surfaceDecal(m, "crestDark", at, n, ticks(30, 0.191, 0.018, 0.02, () => false), 0.01);
  disc("crestYellow", 0.18, 24, 0.012);
  surfaceDecal(m, "crestDark", at, n, ticks(28, 0.15, 0.03, 0.01, (i) => i === 16 || i === 26), 0.016);
  disc("crestDark", 0.121, 20, 0.018);
  disc("crestSky", 0.111, 20, 0.022);
  m.scope("locomotive", () => {
    surfaceDecal(m, "crestCream", at, n, [[[-0.075, y - 0.005], [0.005, y - 0.015], [0.005, y + 0.055], [-0.075, y + 0.05]], [[0.005, y - 0.015], [0.085, y + 0.01], [0.085, y + 0.04], [0.005, y + 0.055]]], 0.026);
    surfaceDecal(m, "crestDark", at, n, [[[-0.075, y - 0.005], [0, y - 0.07], [0.005, y - 0.015]], [[0, y - 0.07], [0.085, y + 0.01], [0.005, y - 0.015]]], 0.026);
    surfaceDecal(m, "whitePaint", at, n, [[[-0.085, y - 0.035], [-0.01, y - 0.098], [0.004, y - 0.084], [-0.075, y - 0.02]], [[-0.004, y - 0.084], [0.01, y - 0.098], [0.085, y - 0.035], [0.075, y - 0.02]]], 0.03);
  });
}

function face(m: MeshBuilder, l: Livery, e: number): void {
  const at = onFace(e);
  const n: Vec3 = [e, 0, 0];
  const field = l.upper !== undefined ? "accent" : "body";
  // the paint rises round the windscreens under the arched lip, and in a point at each corner
  m.scope("lip field", () => surfaceDecal(m, field, at, n, [[[-1.17, FOREHEAD], [1.17, FOREHEAD], [1.17, 3.54], [1.12, 3.61], [-1.12, 3.61], [-1.17, 3.54]], [[1.17, FOREHEAD], [1.36, FOREHEAD], [1.365, 3.57]], [[-1.17, FOREHEAD], [-1.365, 3.57], [-1.36, FOREHEAD]]], 0.006));
  m.scope("lip", () => {
    const o: Ring = [[1.2, 3.38], [1.2, 3.56], [1.16, 3.64], [1.06, 3.685], [-1.06, 3.685], [-1.16, 3.64], [-1.2, 3.56], [-1.2, 3.38]];
    const q: Ring = [[1.165, 3.38], [1.165, 3.545], [1.13, 3.615], [1.05, 3.65], [-1.05, 3.65], [-1.13, 3.615], [-1.165, 3.545], [-1.165, 3.38]];
    for (let i = 1; i < o.length; i++) surfacePanel(m, field, at, n, [o[i - 1]!, o[i]!, q[i]!, q[i - 1]!], -0.02, i === 1 || i === o.length - 1 ? 0.06 : 0.13, [], [CAB_TOP]);
  });
  for (const s of [-1, 1]) m.scope(s > 0 ? "windscreen right" : "windscreen left", () => windscreen(m, at, n, s));
  // the lettering as 22829 and 22726 carry it
  m.scope("class", () => textOn(m, "letter", at, n, "WAP-4", -1.0, 2.755, 0.135, 0.78, 0.2));
  m.scope("number", () => textOn(m, "letter", at, n, l.number, 1.045, 2.745, 0.14, 0.8, 0.21));
  m.scope("railway", () => textOn(m, "letter", at, n, "SR", -0.995, 1.825, 0.13, 0.6, 0.22));
  m.scope("shed", () => textOn(m, "letter", at, n, "AJJ", 0.885, 1.815, 0.13, 0.6, 0.22));
  m.scope("handrail", () => {
    m.rod("iron", at(-1.05, 2.61, 0.075), at(1.08, 2.61, 0.075), 0.016, 6);
    for (const u of [-1.0, 0.02, 1.04]) surfacePanel(m, "iron", at, n, rect(u - 0.018, 2.592, u + 0.018, 2.628), 0, 0.075);
  });
  for (const s of [-1, 1]) {
    const mir = (q: Ring): Ring => (s > 0 ? q : q.map(([u, y]): [number, number] => [-u, y]).reverse());
    m.scope(s > 0 ? "lightning bolt right" : "lightning bolt left", () => surfaceDecal(m, "bolt", at, n, BOLT.map(mir), 0.012));
    if (l.upper === undefined) m.scope("stripe", () => surfaceDecal(m, "accent", at, n, [mir([[0.69, STRIPE[0]], [1.321, STRIPE[0]], [1.326, STRIPE[1]], [0.69, STRIPE[1]]])], 0.006));
    // the marker lamps, red over white, in a silver casting let into its box
    m.scope(s > 0 ? "marker lamps right" : "marker lamps left", () => {
      const u = s * 0.805;
      outline(m, "beam", at, n, [u - 0.12, u + 0.12], [2.03, 2.385], 0.012, 0.022, 0.018);
      surfaceDecal(m, "recess", at, n, [rect(u - 0.1, 2.05, u + 0.1, 2.365)], 0.014);
      surfacePanel(m, "silver", at, n, roundRect(u - 0.075, u + 0.075, 2.06, 2.355, 0.06, 2), 0.01, 0.034);
      for (const [y, mat] of [[2.282, "lampRed"], [2.133, "lampHead"]] as const) {
        surfaceDecal(m, "recess", at, n, [ngon(10, 0.064, 0, u, y)], 0.038);
        surfaceDecal(m, mat, at, n, [ngon(10, 0.05, 0, u, y)], 0.043);
      }
    });
    // the jumper cable from its socket down to the dummy plug over the ledge
    m.scope(s > 0 ? "jumper right" : "jumper left", () => {
      const u = s * 0.31;
      surfacePanel(m, field === "body" ? "socketRed" : "beam", at, n, rect(u - 0.055, 2.33, u + 0.075, 2.51), 0, 0.03);
      m.rod(s > 0 ? "silver" : "socketRed", at(u + 0.02, 2.44, 0), at(u - 0.02, 2.4, 0.15), 0.055, 6);
      const p: Vec3[] = [at(u - 0.02, 2.42, 0.13), at(u - 0.04, 2.24, 0.15), at(u - 0.05, 2.05, 0.13), at(u, 1.9, 0.07)];
      for (let i = 1; i < p.length; i++) m.rod("hose", p[i - 1]!, p[i]!, 0.026, 5, false);
      m.rod("hoseEnd", at(u - 0.005, 1.92, 0.08), at(u + 0.03, 1.8, 0.05), 0.04, 6);
    });
  }
  m.scope("crest", () => crest(m, at, n));
  m.scope("flag", () => {
    const [u0, u1, y0] = [-1.35, -0.945, 2.07], h = 0.096;
    (["flagGreen", "flagWhite", "flagSaffron"] as const).forEach((mat, i) => surfaceDecal(m, mat, at, n, [rect(u0, y0 + i * h, u1, y0 + (i + 1) * h)], 0.012));
    const [cu, cy] = [(u0 + u1) / 2, y0 + 1.5 * h];
    surfaceDecal(m, "flagBlue", at, n, [ngon(10, 0.04, 0, cu, cy)], 0.016);
    surfaceDecal(m, "flagWhite", at, n, [ngon(10, 0.028, 0, cu, cy)], 0.02);
  });
  m.scope("lamp bracket", () => surfacePanel(m, "whitePaint", at, n, rect(1.225, 1.82, 1.275, 2.06), 0, 0.05));
  roofFront(m, e);
  lowerEnd(m, l, e);
}

/** On the cab roof: the twin headlight in its long housing, the flasher to the viewer's left, the horns to the right. */
function roofFront(m: MeshBuilder, e: number): void {
  const X = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
  const Z = (u0: number, u1: number): [number, number] => (e > 0 ? [-u1, -u0] : [u0, u1]);
  m.scope("headlight", () => {
    const arch = (w: number, top: number): Ring => [[-w, 3.72], [w, 3.72], [w, top - 0.12], [w - 0.035, top - 0.045], [w - 0.11, top], [-w + 0.11, top], [-w + 0.035, top - 0.045], [-w, top - 0.12]];
    const [a, b] = X(7.35, 8.4);
    m.sweep("wRoof", "x", e > 0 ? arch(0.2, 4.03) : arch(0.27, 4.14), a, e > 0 ? arch(0.27, 4.14) : arch(0.2, 4.03), b);
    const at: Place = (u, y, d) => [e * (8.4 + d), y, -e * u];
    const n: Vec3 = [e, 0, 0];
    surfacePanel(m, "guard", at, n, roundRect(-0.225, 0.225, 3.86, 4.085, 0.11, 4), 0, 0.02);
    for (const u of [-0.105, 0.105]) {
      surfaceDecal(m, "silver", at, n, [ngon(14, 0.099, 0, u, 3.972)], 0.024);
      surfaceDecal(m, "lampHead", at, n, [ngon(14, 0.085, 0, u, 3.972)], 0.03);
    }
    surfacePanel(m, "guard", at, n, rect(-0.008, 3.86, 0.008, 4.085), 0.02, 0.04);
  });
  m.scope("flasher", () => {
    const [z0, z1] = Z(-0.66, -0.42);
    block(m, "gear", ...X(7.95, 8.24), 3.8, 3.93, z0 + 0.03, z1 - 0.03);
    block(m, "guard", ...X(7.95, 8.3), 3.93, 4.15, z0, z1);
    const at: Place = (u, y, d) => [e * (8.3 + d), y, -e * u];
    surfaceDecal(m, "recess", at, [e, 0, 0], [ngon(12, 0.085, 0, -0.54, 4.04)], 0.004);
    surfaceDecal(m, "silver", at, [e, 0, 0], [ngon(10, 0.04, 0, -0.54, 4.04)], 0.008);
  });
  m.scope("horns", () => {
    for (const [u, y, a] of [[0.48, 4.06, 8.2], [0.68, 4.05, 7.85]] as const) {
      const z = -e * u;
      m.rod("silver", [e * (a - 0.42), y, z], [e * (a - 0.1), y, z], 0.03, 6);
      m.rod("silver", [e * (a - 0.12), y, z], [e * (a - 0.05), y, z], 0.055, 8, false);
      m.rod("silver", [e * (a - 0.05), y, z], [e * a, y, z], 0.105, 10);
      surfaceDecal(m, "recess", (p, q, d) => [e * (a + d), q, -e * p], [e, 0, 0], [ngon(10, 0.078, 0, u, y)], 0.004);
      const [x0, x1] = X(a - 0.32, a - 0.24);
      block(m, "gear", x0, x1, 3.75, y - 0.01, z - 0.03, z + 0.03);
    }
  });
  m.scope("roof rails", () => {
    for (const s of [-1, 1]) {
      const p: Vec3[] = [[e * 7.95, 3.68, s * 1.36], [e * 7.9, 3.88, s * 1.3], [e * 7.1, 3.9, s * 1.3], [e * 7.05, 3.7, s * 1.36]];
      for (let i = 1; i < p.length; i++) m.rod("seam", p[i - 1]!, p[i]!, 0.014, 4);
    }
  });
}

/** Under the ledge: the dark recess with buffers, coupler and pipes, and the mesh cattle guard. */
function lowerEnd(m: MeshBuilder, l: Livery, e: number): void {
  const X = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
  const V = (a: number, y: number, u: number): Vec3 => [e * a, y, -e * u];
  m.scope("ledge", () => {
    const o: Ring = [[8.6, 1.4], [9.17, 1.4], [9.215, 1.34], [9.215, -1.34], [9.17, -1.4], [8.6, -1.4]];
    m.prism(l.upper !== undefined ? "skirt" : "body", e > 0 ? o : o.map(([x, z]): [number, number] => [-x, z]).reverse(), 1.655, 1.7);
    m.cap("beam", e > 0 ? o : o.map(([x, z]): [number, number] => [-x, z]).reverse(), 1.655, false);
  });
  m.scope("recess", () => {
    // the panel under the ledge, notched over the coupler, and the wall deep behind the buffers
    for (const s of [-1, 1]) block(m, "beam", ...X(8.55, 9.07), 1.46, 1.655, ...side(s, 0.31, 1.33));
    block(m, "recess", ...X(8.5, 8.8), 1.4, 1.654, -0.31, 0.31);
    block(m, "recess", ...X(8.4, 8.58), 0.8, 1.46, -1.33, 1.33);
    for (const s of [-1, 1]) block(m, "beam", ...X(8.57, 8.66), 0.86, 1.36, ...side(s, 0.68, 1.27));
  });
  m.scope("buffers", () => {
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right" : "left", () => {
        const z = s * BUFFER_Z;
        const cyl = (mat: string, r: number, k: number, a: number, b: number) => { const q = ngon(k, r, 0, z, BUFFER_Y); const [x0, x1] = X(a, b); m.sweep(mat, "x", q, x0, q, x1); };
        cyl("gear", 0.135, 10, 8.71, 9.08);
        cyl("steel", 0.095, 8, 9.07, HALF - 0.04);
        m.scope("head", () => cyl("bufferHead", 0.235, 18, HALF - 0.045, HALF - 0.003));
        surfaceDecal(m, "bufferFace", (u, y, d) => [e * (HALF - 0.003 + d), y, u], [e, 0, 0], [ngon(14, 0.15, 0, z, BUFFER_Y)], 0.003);
      });
  });
  m.scope("coupler", () => {
    const box = (mat: string, a: number, b: number, y0: number, y1: number, u0: number, u1: number) => { const [z0, z1] = e > 0 ? [-u1, -u0] : [u0, u1]; block(m, mat, ...X(a, b), y0, y1, z0, z1); };
    box("gearDark", 8.57, 8.72, 0.86, 1.34, -0.36, 0.36);
    box("gear", 8.71, 9.0, 0.99, 1.21, -0.13, 0.13);
    box("knuckle", 8.99, 9.2, 0.93, 1.28, -0.24, 0.0);
    box("knuckle", 8.99, 9.09, 0.95, 1.25, -0.01, 0.17);
    box("knuckle", 9.08, 9.22, 0.95, 1.25, 0.09, 0.17);
    box("steel", 9.05, 9.09, 1.25, 1.46, 0.02, 0.05);
    // the screw link hanging under the head
    for (const u of [-0.1, 0.06]) m.rod("gearDark", V(9.06, 0.95, u), V(9.08, 0.66, u * 0.9), 0.022, 5);
    m.rod("gearDark", V(9.08, 0.655, -0.11), V(9.08, 0.655, 0.075), 0.026, 5);
  });
  m.scope("uncoupling rod", () => {
    m.rod("silver", V(9.12, 1.36, -1.16), V(9.12, 1.36, 1.2), 0.014, 5);
    m.rod("silver", V(9.12, 1.37, 1.2), V(9.14, 1.05, 1.24), 0.016, 5);
    for (const u of [-1.1, -0.45, 0.55, 1.14]) { const [z0, z1] = side(-e * Math.sign(u), Math.abs(u) - 0.02, Math.abs(u) + 0.02); block(m, "gear", ...X(9.03, 9.13), 1.33, 1.47, z0, z1); }
  });
  m.scope("hoses", () => {
    const run = (p: Vec3[], r: number) => { for (let i = 1; i < p.length; i++) m.rod("hose", p[i - 1]!, p[i]!, r, 5, i === p.length - 1); };
    m.rod("silver", V(8.62, 1.08, -0.52), V(8.98, 1.06, -0.52), 0.035, 6);
    run([V(8.95, 1.09, -0.52), V(9.0, 0.88, -0.53), V(9.02, 0.6, -0.62), V(9.0, 0.36, -0.58)], 0.03);
    run([V(8.62, 0.92, -0.42), V(8.95, 0.72, -0.36), V(9.0, 0.55, -0.12), V(9.0, 0.5, 0.16)], 0.03);
    m.rod("hoseEnd", V(9.0, 0.5, 0.14), V(9.0, 0.48, 0.28), 0.036, 6);
  });
  m.scope("cattle guard", () => {
    const x0 = 8.8, x1 = 8.845;
    const at: Place = (u, y, d) => [e * (x1 + d), y, -e * u];
    const n: Vec3 = [e, 0, 0];
    // the side plates taper from the cab's skirt to the front corners
    for (const s of [-1, 1]) sweepZ(m, "plough", [[8.03, 0.88], [x1, 0.88], [x1, 0.42], [8.7, 0.36]].map(([x, y]): [number, number] => [e * x!, y!]), side(s, 1.37, 1.42));
    block(m, "plough", ...X(x0, x1), 0.79, 0.85, -1.37, 1.37);
    // the bottom beam, its ends turned up to the side plates
    block(m, "plough", ...X(x0 - 0.03, x1 + 0.02), 0.22, 0.3, -1.06, 1.06);
    for (const s of [-1, 1]) {
      const q: Ring = [[s * 1.05, 0.22], [s * 1.05, 0.3], [s * 1.39, 0.52], [s * 1.39, 0.43]];
      const [a, b] = X(x0 - 0.03, x1 + 0.02);
      m.sweep("plough", "x", q, a, q, b);
      // the rail guard hung under it, painted red
      block(m, "guardIron", ...X(x0 - 0.02, x1 + 0.03), 0.1, 0.24, ...side(s, 0.8, 0.94));
      block(m, "guardIron", ...X(x0 - 0.02, x1 + 0.05), 0.08, 0.13, ...side(s, 0.75, 0.99));
    }
    const foot = (u: number) => Math.max(0.29, 0.29 + (Math.abs(u) - 1.05) * 0.64);
    for (let i = 0; i <= 18; i++) {
      const u = -1.3 + (2.6 * i) / 18;
      surfaceDecal(m, "bar", at, n, [rect(u - 0.011, foot(u), u + 0.011, 0.8)], -0.01);
    }
    for (const y of [0.46, 0.53, 0.605, 0.68, 0.75]) surfaceDecal(m, "bar", at, n, [rect(-1.37, y - 0.01, 1.37, y + 0.01)], 0.006);
  });
}

// --- the sides -----------------------------------------------------------------------------

/** What each cab side carries: the two-pane window along the raked edge, the recessed door between its rails, the drip strip, steps. */
function cabSide(m: MeshBuilder, e: number, s: number): void {
  const at = onCab(e, s);
  const n: Vec3 = [0, 0, s];
  m.scope("window", () => {
    const o: Ring = [[7.64, 2.86], [7.68, 2.82], [8.33, 2.82], [8.37, 2.87], [8.17, 3.42], [8.12, 3.47], [7.68, 3.47], [7.64, 3.43]];
    surfacePanel(m, "rubber", at, n, o, -0.01, 0.014, [TAPER_X]);
    surfacePanel(m, "glass", at, n, [[7.69, 2.87], [7.95, 2.87], [7.95, 3.42], [7.69, 3.42]], 0, 0.02, [TAPER_X]);
    surfacePanel(m, "glass", at, n, [[8.0, 2.87], [8.31, 2.87], [8.12, 3.42], [8.0, 3.42]], 0, 0.02);
    m.scope("bar", () => surfacePanel(m, "silver", at, n, rect(7.96, 2.86, 7.99, 3.43), 0, 0.03));
  });
  m.scope("door", () => {
    outline(m, "recess", at, n, [6.92, 7.5], [SKIRT + 0.002, 3.52], 0.05, 0.022, 0.006);
    surfacePanel(m, "rubber", at, n, roundRect(6.975, 7.43, 2.82, 3.45, 0.06, 1), 0, 0.012);
    m.scope("window", () => surfacePanel(m, "glass", at, n, roundRect(7.01, 7.395, 2.855, 3.415, 0.04, 1), 0.004, 0.018));
    surfacePanel(m, "silver", at, n, rect(7.38, 2.36, 7.46, 2.39), 0, 0.03);
    surfaceDecal(m, "recess", at, n, [rect(7.36, 2.45, 7.46, 2.56)], 0.008);
  });
  m.scope("handrails", () => {
    for (const a of [6.875, 7.555]) {
      m.rod("hand", at(a, 1.44, 0.039), at(a, 3.42, 0.039), 0.019, 6);
      for (const y of [1.46, 3.4]) block(m, "hand", ...(e > 0 ? [a - 0.022, a + 0.022] : [-a - 0.022, -a + 0.022]) as [number, number], y - 0.02, y + 0.02, ...side(s, W - 0.01, W + 0.05));
    }
    const p: Vec3[] = [at(7.86, 2.0, 0), at(7.86, 1.98, 0.05), at(7.86, 1.7, 0.05), at(7.86, 1.68, 0)];
    for (let i = 1; i < p.length; i++) m.rod("iron", p[i - 1]!, p[i]!, 0.016, 4);
  });
  m.scope("drip strip", () => surfacePanel(m, "hand", at, n, rect(6.84, 3.54, 8.2, 3.575), -0.01, 0.045, [TAPER_X]));
  m.scope("steps", () => {
    surfaceDecal(m, "recess", at, n, [rect(7.0, 1.32, 7.38, 1.56), rect(8.3, 1.3, 8.42, 1.45)], 0.005);
    surfacePanel(m, "gear", at, n, rect(7.0, 1.43, 7.38, 1.45), 0, 0.02);
  });
}

function roomSide(m: MeshBuilder, l: Livery, s: number): void {
  const at = onRoom(s);
  const n: Vec3 = [0, 0, s];
  // under each louvre's head and between the bays, the body's ribs and pressed seams
  for (let k = -5; k <= 5; k++) {
    const u = k * BAY.pitch, h = BAY.w / 2;
    m.scope(`louvre ${k + 6}`, () => {
      const [y0, y1] = BAY.louvre;
      surfaceDecal(m, "shutter", at, n, [rect(u - h, y0, u + h, y1)], 0.004);
      const lines: Ring[] = [];
      for (let i = 0; i < 9; i++) { const cu = u - h + ((i + 0.5) * BAY.w) / 9; lines.push(rect(cu - 0.012, y0 + 0.03, cu + 0.012, y1 - 0.03)); }
      surfaceDecal(m, "shutterLine", at, n, lines, 0.008);
      surfacePanel(m, "body", at, n, rect(u - h - 0.02, y1, u + h + 0.02, y1 + 0.022), -0.005, 0.02);
    });
    if (k % 2 !== 0)
      m.scope(`room window ${(k + 7) / 2}`, () => {
        const [y0, y1] = BAY.pane;
        surfacePanel(m, "rimBrown", at, n, roundRect(u - 0.39, u + 0.39, y0 - 0.03, y1 + 0.03, 0.05, 1), -0.005, 0.014);
        m.scope("pane", () => surfacePanel(m, "glass", at, n, roundRect(u - 0.36, u + 0.36, y0, y1, 0.03, 1), 0, 0.02));
      });
  }
  m.scope("ribs", () => {
    for (let k = -5; k < 5; k++) {
      const u = (k + 0.5) * BAY.pitch;
      surfacePanel(m, "body", at, n, rect(u - 0.014, 2.2, u + 0.014, l.upper ?? 3.27), -0.005, 0.014);
      if (l.upper !== undefined) surfaceDecal(m, "cream", at, n, [rect(u - 0.014, l.upper, u + 0.014, 3.27)], 0.014);
    }
  });
  m.scope("fluorescent stripe", () => surfaceDecal(m, "fluo", at, n, [rect(-6.82, STRIPE[0], -0.95, STRIPE[1]), rect(0.95, STRIPE[0], 6.82, STRIPE[1])], 0.004));
  m.scope("number", () => textOn(m, "letter", at, n, l.number, 0, 1.9, 0.4, 0.72, 0.17));
  m.scope("railway name", () => textOn(m, "letter", at, n, "INDIAN RAILWAYS", -4.38, 1.775, 0.205, 0.77, 0.19));
  m.scope("class", () => textOn(m, "letter", at, n, "WAP-4", 0, 1.44, 0.1, 0.7, 0.18));
  m.scope("gutter", () => block(m, "wRoof", -6.82, 6.82, 3.285, 3.32, ...side(s, WR - 0.02, WR + 0.02)));
}

// --- roof, underframe, running gear ----------------------------------------------------------

/** A ribbed post insulator with a metal cap. */
function post(m: MeshBuilder, x: number, z: number, h: number, r = 0.05): void {
  const y = ROOM_ROOF - 0.2; // down into the roof's cant
  m.prism("insulator", ngon(6, r, 0, x, z), y, ROOM_ROOF + h, false);
  for (const f of [0.3, 0.62]) m.loft("insulator", ngon(6, r, 0, x, z), ROOM_ROOF + h * f - 0.04, ngon(6, r * 1.9, 0, x, z), ROOM_ROOF + h * f + 0.02);
  m.prism("steel", ngon(4, r * 1.1, 0, x, z), ROOM_ROOF + h, ROOM_ROOF + h + 0.03);
}

/** A rheostatic brake resistor: banks of grids in an open frame on porcelain feet. */
function resistor(m: MeshBuilder, x0: number, x1: number): void {
  const [y0, y1, w] = [ROOM_ROOF + 0.14, ROOM_ROOF + 0.62, 0.8];
  block(m, "cage", x0 + 0.03, x1 - 0.03, y0 + 0.05, y1 - 0.05, -w + 0.04, w - 0.04);
  const n = 4;
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    for (const s of [-1, 1]) block(m, "cageBar", x - 0.014, x + 0.014, y0, y1, ...side(s, w - 0.05, w));
    block(m, "cageBar", x - 0.014, x + 0.014, y1 - 0.04, y1 + 0.004, -w, w);
  }
  for (const s of [-1, 1]) {
    for (const y of [y0, (y0 + y1) / 2 - 0.02, y1 - 0.045]) block(m, "cageBar", x0 - 0.02, x1 + 0.02, y, y + 0.04, ...side(s, w - 0.03, w + 0.012));
    for (let i = 0; i < 3; i++) { const x = x0 + ((x1 - x0) * (i + 0.5)) / 3; block(m, "porcelain", x - 0.03, x + 0.03, y1 - 0.055, y1 + 0.02, ...side(s, w + 0.005, w + 0.03)); }
    for (const x of [x0 + 0.1, x1 - 0.1]) m.prism("porcelain", ngon(6, 0.045, 0, x, s * (w - 0.14)), ROOM_ROOF - 0.05, y0 + 0.06, false);
  }
}

function roof(m: MeshBuilder): void {
  m.scope("pantographs", () => {
    // the knees point to the middle; the trailing one is raised
    for (const e of [-1, 1])
      m.scope(e > 0 ? "front pantograph" : "rear pantograph", () => {
        singleArm(m, { xc: e * PANTO_X, roofY: ROOM_ROOF, baseY: ROOM_ROOF + 0.27, h: e, raised: e < 0, lower: 1.5, upper: 1.5, armMat: "pantoArm", ownInsulators: true });
        for (const dx of [-0.5, 0.5]) for (const z of [-0.45, 0.45]) {
          m.prism("insulator", ngon(5, 0.05, 0, e * PANTO_X + dx, z), ROOM_ROOF - 0.03, ROOM_ROOF + 0.27, false);
          m.prism("insulator", ngon(6, 0.095, 0, e * PANTO_X + dx, z), ROOM_ROOF + 0.09, ROOM_ROOF + 0.17);
        }
        // the servo motor's cylinder on its own post toward the cab
        m.rod("pantoArm", [e * 5.45, ROOM_ROOF + 0.26, 0], [e * 5.95, ROOM_ROOF + 0.26, 0], 0.105, 8);
        m.rod("pantoArm", [e * 4.95, ROOM_ROOF + 0.3, 0], [e * 5.5, ROOM_ROOF + 0.27, 0], 0.03, 6);
        m.prism("insulator", ngon(8, 0.07, 0, e * 5.7, 0), ROOM_ROOF - 0.03, ROOM_ROOF + 0.18);
      });
  });
  m.scope("resistors", () => {
    m.scope("front", () => resistor(m, 1.95, 3.15));
    m.scope("rear", () => resistor(m, -2.95, -1.5));
  });
  m.scope("circuit breaker", () => {
    block(m, "gear", 0.42, 1.5, ROOM_ROOF - 0.05, ROOM_ROOF + 0.08, -0.3, 0.3);
    m.prism("porcelain", ngon(8, 0.1, 0, 0.7, 0), ROOM_ROOF + 0.07, ROOM_ROOF + 0.5);
    for (let i = 0; i < 3; i++) m.prism("porcelain", ngon(10, 0.17, 0, 0.7, 0), ROOM_ROOF + 0.12 + i * 0.13, ROOM_ROOF + 0.18 + i * 0.13);
    post(m, 1.25, 0, 0.42, 0.06);
    m.rod("copperBar", [0.7, ROOM_ROOF + 0.52, 0], [1.25, ROOM_ROOF + 0.44, 0], 0.03, 6);
  });
  m.scope("ventilator", () => {
    // the grey hatch with its sloping ends and louvred sides behind the middle
    const lo: Ring = [[0.25, 0.75], [0.25, -0.75], [-1.3, -0.75], [-1.3, 0.75]], hi: Ring = [[0.02, 0.55], [0.02, -0.55], [-1.05, -0.55], [-1.05, 0.55]];
    m.loft("wRoof", lo, ROOM_ROOF - 0.03, hi, ROOM_ROOF + 0.24);
    for (const s of [-1, 1]) {
      const at: Place = (u, v, d) => [u, ROOM_ROOF - 0.03 + v * 0.27, s * (0.75 - 0.2 * v + d)];
      surfaceDecal(m, "recess", at, [0, 0.5, s], [[[-0.95, 0.2], [-0.1, 0.2], [-0.16, 0.85], [-0.9, 0.85]]], 0.006);
      surfaceDecal(m, "seam", at, [0, 0.5, s], [0.32, 0.52, 0.72].map((v) => rect(-0.89, v - 0.05, -0.17, v + 0.05)), 0.012);
    }
  });
  m.scope("high voltage line", () => {
    const y = ROOM_ROOF + 0.5, z = -1.0;
    for (const x of [-5.9, -3.4, -0.2, 1.72, 3.5, 5.9]) post(m, x, z, 0.47, 0.045);
    tubeX(m, "copperBar", 0.018, -5.9, y, z, 5.9, y, z, 6);
    for (const e of [-1, 1]) m.rod("copperBar", [e * 4.95, y, z], [e * 4.95, ROOM_ROOF + 0.3, -0.45], 0.016, 5);
    m.rod("copperBar", [1.25, y - 0.04, 0], [1.72, y, z], 0.016, 5);
  });
  m.scope("roof joints", () => {
    // the lift-off roof sections' joints, over the cants
    for (const x of [-1.95, 1.75]) for (const s of [-1, 1]) for (let i = 2; i < ROOM.length; i++) {
      const [p, q] = [ROOM[i - 1]!, ROOM[i]!];
      const pts: Vec3[] = [];
      quad(pts, [x - 0.03, p[1] + 0.008, s * (p[0] + 0.008)], [x + 0.03, p[1] + 0.008, s * (p[0] + 0.008)], [x + 0.03, q[1] + 0.008, s * (q[0] + 0.008 * (q[0] > 0 ? 1 : 0))], [x - 0.03, q[1] + 0.008, s * (q[0] + 0.008 * (q[0] > 0 ? 1 : 0))]);
      m.facets("seam", pts, [0, 1, s]);
    }
  });
}

function underframe(m: MeshBuilder): void {
  m.scope("frame", () => {
    block(m, "gearDark", -8.45, 8.45, 1.06, Y0 - 0.004, -1.32, 1.32);
    const o: Ring = [[TAPER_X, WR], [TAPER_X, -WR], [-TAPER_X, -WR], [-TAPER_X, WR]];
    m.cap("gearDark", o, Y0, false);
  });
  m.scope("transformer", () => block(m, "gearDark", -1.55, 1.5, 0.28, 1.07, -1.05, 1.05));
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right cases" : "left cases", () => {
      // the louvred oil cooler toward the front cab, then the battery boxes; pipes and air reservoir over them
      m.scope("oil cooler", () => {
        block(m, "gearDark", 1.3, 2.3, 0.27, 0.9, ...side(s, 0.9, 1.38));
        for (let i = 0; i < 7; i++) block(m, "gear", 1.34, 2.26, 0.3 + i * 0.083, 0.335 + i * 0.083, ...side(s, 1.36, 1.42));
      });
      for (const [a, b] of [[0.1, 1.24], [-1.45, 0.04]] as const) {
        block(m, "gear", a, b, 0.26, 0.86, ...side(s, 0.9, 1.4));
        surfaceDecal(m, "gearDark", (u, y, d) => [u, y, s * (1.4 + d)], [0, 0, s], [rect((a + b) / 2 - 0.008, 0.29, (a + b) / 2 + 0.008, 0.83)], 0.004);
        for (const x of [a + 0.25, b - 0.25]) block(m, "pipe", x - 0.03, x + 0.03, 0.62, 0.66, ...side(s, 1.39, 1.42));
      }
      m.scope("reservoir", () => m.rod("gear", [-1.5, 1.0, s * 1.12], [0.9, 1.0, s * 1.12], 0.15, 8));
      m.scope("pipes", () => {
        const z = s * 1.46;
        m.rod("pipe", [-2.0, 1.19, z], [2.6, 1.19, z], 0.024, 6);
        m.rod("pipe", [-1.9, 0.98, z], [2.5, 0.98, z], 0.02, 6);
        for (const x of [-2.0, -0.7, 0.9, 2.45]) m.rod("pipe", [x, 1.19, z], [x, 0.9, z], 0.018, 4);
      });
    });
}

/** The three-axle cast bogie: a deep side frame bellying down between the axles, round axle box covers, brake cylinders along its top. */
function bogie(m: MeshBuilder, e: number): void {
  m.bogie(() => {
    const K = 18, R = WHEEL_R, ay = R * Math.cos(Math.PI / K);
    AXLES.forEach((a, i) =>
      m.scope("wheelset", () => {
        const x = e * a;
        const axle = ngon(6, 0.09, 0, x, ay);
        m.sweep("steel", "z", axle, -0.7, axle, 0.7, false);
        for (const s of [-1, 1]) {
          sweepZ(m, "tyre", ngon(K, R, 0, x, ay), side(s, 0.665, 0.8));
          surfaceDecal(m, "wheel", (u, y, d) => [u, y, s * (0.8 + d)], [0, 0, s], [ngon(14, R * 0.8, 0, x, ay)], 0.004);
          m.scope("axle box", () => {
            // the box in its guides, its big round cover standing proud of the frame
            block(m, "gearDark", x - 0.24, x + 0.24, 0.36, 0.86, ...side(s, 0.88, 1.2));
            sweepZ(m, "gear", ngon(10, 0.2, Math.PI / 10, x, ay + 0.02), side(s, 1.19, 1.37));
            surfaceDecal(m, "barrel", (u, y, d) => [u, y, s * (1.37 + d)], [0, 0, s], [ngon(8, 0.13, Math.PI / 8, x, ay + 0.02)], 0.005);
          });
          m.scope("primary suspension", () => {
            for (const d of [-0.32, 0.32]) {
              m.prism("spring", ngon(6, 0.08, 0, x + d, s * 1.06), 0.41, 0.8, false);
              block(m, "gearDark", x + d - 0.09, x + d + 0.09, 0.36, 0.42, ...side(s, 0.95, 1.16));
            }
          });
        }
        const dx = i === 0 ? -0.48 : 0.48;
        const motor = ngon(8, 0.32, 0, x + e * dx, ay + 0.06);
        m.sweep("gearDark", "z", motor, -0.6, motor, 0.6);
      }));
    m.scope("frame", () => {
      for (const s of [-1, 1]) {
        const zz = side(s, 1.1, 1.26);
        const poly = (q: ReadonlyArray<readonly [number, number]>) => sweepZ(m, "gear", q.map(([a, y]): [number, number] => [e * a, y]), zz);
        poly([[2.7, 0.8], [7.76, 0.8], [7.76, 0.96], [2.7, 0.96]]);
        // the bellies between the axles, each with two cored holes
        for (const [a, b] of [[AXLES[2], AXLES[1]], [AXLES[1], AXLES[0]]] as const) {
          poly([[a + 0.62, 0.52], [b - 0.62, 0.52], [b - 0.34, 0.8], [a + 0.34, 0.8]]);
          const mid = (a + b) / 2;
          for (const d of [-0.24, 0.24]) surfaceDecal(m, "recess", (u, y, k) => [u, y, s * (1.26 + k)], [0, 0, s], [roundRect(e * (mid + d) - 0.08, e * (mid + d) + 0.08, 0.63, 0.78, 0.04, 1)], 0.004);
        }
      }
      for (const a of [4.35, 6.3]) block(m, "gearDark", e * a - 0.16, e * a + 0.16, 0.6, 1.0, -1.12, 1.12);
      for (const a of [2.78, 7.68]) block(m, "gearDark", e * a - 0.06, e * a + 0.06, 0.81, 0.95, -1.12, 1.12);
      m.prism("gearDark", ngon(12, 0.45, 0, e * BOGIE_X, 0), 0.9, 1.07);
    });
    m.scope("brake gear", () => {
      for (const s of [-1, 1]) {
        // three brake cylinders lying along the frame's top, joined by the air pipe
        for (const a of [AXLES[2] - 0.2, AXLES[1] - 0.2, AXLES[0] - 0.05]) {
          m.rod("barrel", [e * (a - 0.24), 1.06, s * 1.27], [e * (a + 0.2), 1.06, s * 1.27], 0.13, 8);
          m.rod("gear", [e * (a + 0.19), 1.06, s * 1.27], [e * (a + 0.32), 1.06, s * 1.27], 0.05, 5, false);
        }
        m.rod("pipe", [e * 2.7, 0.9, s * 1.3], [e * 7.7, 0.9, s * 1.3], 0.018, 5);
        // the spring nests on the bolster's ends between the cylinders
        for (const a of [4.35, 6.3]) {
          for (const d of [-0.14, 0.14]) m.prism("spring", ngon(6, 0.08, 0, e * a + d, s * 1.16), 0.95, 1.17, false);
          block(m, "gear", e * a - 0.28, e * a + 0.28, 1.16, 1.2, ...side(s, 1.02, 1.28));
        }
        // the brake rigging low beside the wheels
        m.rod("gear", [e * 2.75, 0.24, s * 1.12], [e * 7.7, 0.24, s * 1.12], 0.022, 5);
      }
    });
  });
}

// --- the design's builders -------------------------------------------------------------------

export function irWap4(v?: ParamValues): MeshBuilder {
  const l = livery(v);
  const m = new MeshBuilder(palette(l));
  m.scope("body", () => {
    m.scope("machine room", () => roomShell(m, l));
    for (const e of [1, -1]) m.scope(e > 0 ? "front cab shell" : "rear cab shell", () => cabShell(m, l, e));
    underframe(m);
  });
  m.scope("sides", () => {
    for (const s of [1, -1])
      m.scope(s > 0 ? "right side" : "left side", () => {
        roomSide(m, l, s);
        for (const e of [1, -1]) m.scope(e > 0 ? "front cab" : "rear cab", () => cabSide(m, e, s));
      });
  });
  for (const e of [1, -1]) m.scope(e > 0 ? "front cab" : "rear cab", () => face(m, l, e));
  m.scope("bogies", () => {
    for (const e of [1, -1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => bogie(m, e));
  });
  m.scope("roof equipment", () => roof(m));
  return m;
}

/** The distant model: the raked faces over the dark skirt, the stripe, windscreens, louvres, cab roofs, resistors and gear (no pantograph). */
export function irWap4Lod(v?: ParamValues, budget = 100): MeshBuilder {
  const l = livery(v);
  const tip: LodTable = [[0.87, 8.85], [LEDGE, 9.145], [3.35, 8.51], [ROOM_ROOF, 8.4]];
  const paint: Band[] = l.upper !== undefined
    ? [[0, LEDGE, "skirt"], [LEDGE, l.upper, "body"], [l.upper, 3.35, "cream"], [3.35, 9, "wRoof"]]
    : [[0, LEDGE, "skirt"], [LEDGE, STRIPE[0], "body"], [STRIPE[0], STRIPE[1], "accent"], [STRIPE[1], 3.35, "body"], [3.35, 9, "wRoof"]];
  const end: Band[] = paint.map((b): Band => [b[0], b[1], b[2] === "cream" ? "accent" : b[2]]);
  const parts: LodPart[] = [
    { draw: (m) => m.scope("running gear", () => { for (const e of [-1, 1]) lodBogie(m, e * BOGIE_X, 2.6, 1.0, 1.25, "gearDark"); }) },
    { optional: 30, draw: (m) => m.scope("cases", () => lodSideBox(m, "gearDark", [[-1.5, 0.26], [2.3, 0.26], [2.3, 1.25], [-1.5, 1.25]], -1.4, 1.4)) },
    { optional: 40, draw: (m) => m.scope("front cab roof", () => lodRoofBox(m, "wRoof", JOINT, 8.3, 1.4, 1.1, 3.5, 3.95)) },
    { optional: 39, draw: (m) => m.scope("rear cab roof", () => lodRoofBox(m, "wRoof", -8.3, -JOINT, 1.4, 1.1, 3.5, 3.95)) },
    { optional: 9, draw: (m) => m.scope("front resistor", () => lodRoofBox(m, "cage", 1.95, 3.15, 0.8, 0.8, 3.55, 4.23)) },
    { optional: 8, draw: (m) => m.scope("rear resistor", () => lodRoofBox(m, "cage", -2.95, -1.5, 0.8, 0.8, 3.55, 4.23)) },
  ];
  return fitLod({
    palette: palette(l),
    shells: [{
      y0: 0.95, hw: [[0.95, W], [3.35, W], [ROOM_ROOF, 1.2]], tip, side: paint, end, ...(l.cabSide !== undefined ? { cab: { x: JOINT, side: [[0, 3.35, "cream"], [3.35, 9, "wRoof"]] as Band[] } } : {}), roof: "wRoof",
      sideWindows: [{ u: [-6.6, 6.6], y: [2.2, 2.79], mat: "shutterLine", optional: 20 }, { u: [6.95, 8.2], y: [2.85, 3.3], mat: "lodGlass", mirror: true, optional: 35 }],
      endWindows: windowBands([{ u: [-1.12, 1.12], y: [2.88, 3.34] }], 0),
    }],
    parts,
  }, budget);
}
