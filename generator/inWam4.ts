// The WAM-4 (Chittaranjan Locomotive Works, 1971 on): the Indian Railways' Co-Co 25 kV mixed
// traffic electric, 18.79 m over the buffers, 3.18 m wide, 1.092 m wheels. Drawn as 21219 of
// Arakkonam (red with the cream band, bolts and the shed's roundel) and 21206 of Bhilai (blue, off-white
// above with a vee on the face): the upright flat face turning through broad round corners into cab sides
// that widen to the machine room; two barred windscreens under a lip; the twin headlight low on the roof's
// front edge in a round housing under a curved peak; behind the corner a set-back cab window and
// the recessed door between long handrails; louvres in the body's own paint and portholes along the
// room, whose roof edge is rounded and painted too; the cab's cheeks reaching low ahead of the bogies.
// Roof equipment, underframe and bogies: inWam4Gear.ts; the Hindi lettering: inWam4Text.ts.
// The measures were read through cameras fitted together to six photographs, to about 3 px, 2 - 5 cm on
// the face and 5 - 15 cm along the side (assets/ir-wam4/SOURCES.md). docs/models/india-trains.md.

import { MeshBuilder, ngon, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { block, side } from "./vehicleParts.ts";
import { bandAt, type Band } from "./cd163.ts";
import { KIT_PALETTE, c, rect, roundRect, surfaceDecal, surfacePanel, sweepZ, type Place } from "./czElectricKit.ts";
import { enumParam } from "./emuParts.ts";
import { fitLod, lodBogie, lodRoofBox, lodSideBox, windowBands, type LodPart, type Table as LodTable } from "./lodKit.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { BOGIE_X, ROOM_ROOF, Y0, bogie, roofGear, underframe } from "./inWam4Gear.ts";
import { BHARATIYA, DA, E, JE, M_HINDI, RAIL, RE, W_HINDI, devanagariWords } from "./inWam4Text.ts";

type Span = readonly [number, number];

// --- measures (m) -----------------------------------------------------------------------

const HALF = 18.79 / 2; // over the buffers
const FX = 8.7; // the face
const W = 1.59;
const JOINT = 7.2; // |x| of the cabs' rear walls
const CORNER = 8.25; // the round corner's rear edge; the window panel stands STEP inside it
const STEP = 0.025, WC = 1.45;
const CHEEK = 0.86; // the cab cheeks' foot
const EAVE = 3.4, ROOM_EAVE = 3.17;
/** Half the cab's plan [|x|, |z|] from the end of the face's flat to the corner's rear edge. */
const CORNER_PLAN: ReadonlyArray<Span> = [[FX, 1.1], [8.672, 1.22], [8.6, 1.32], [8.46, 1.405], [CORNER, WC + STEP]];
/** The cab roof [y, how far inside the plan]. */
const CAB_ROOF: ReadonlyArray<Span> = [[EAVE, 0], [3.47, 0.03], [3.55, 0.1], [3.61, 0.25], [3.67, 0.55], [3.7, 1.0]];
/** The machine room's half section [z, y] over its eaves. */
const ROOM: ReadonlyArray<Span> = [[W, ROOM_EAVE], [1.57, 3.27], [1.49, 3.36], [1.33, 3.44], [0, ROOM_ROOF]];
const CANT_TOP = 3.44;

const SCREEN = { u: [0.1, 1.07] as Span, y: [2.81, 3.3] as Span };
const GUARD = { u: [0.055, 1.08] as Span, y: [2.86, 3.34] as Span };
const LAMP = { u: 0.815, y: 1.94 };
const POD_Y = 3.72;
/** Along the side: the cab window, the door, the louvres (all in two leaves but the last), the portholes. */
const CAB_WINDOW: Span = [7.86, 8.19], DOOR: Span = [7.27, 7.76];
const DOOR_Y: Span = [1.72, 3.3], WINDOW_Y: Span = [2.73, 3.25];
const LOUVRE_Y: Span = [2.17, 3.08];
const LOUVRES: ReadonlyArray<readonly [number, number, number]> = [[5.6, 6.8, 2], [1.8, 3.02, 2], [-3.16, -1.94, 2], [-6.18, -5.42, 1]];
const PORTS: readonly number[] = [3.86, 1.195, -1.195, -3.86];
const PORT_Y = 2.735;
const BUFFER_Y = 1.105, BUFFER_Z = 0.978; // the Indian broad gauge's 1.956 m between buffer centres

// --- liveries -----------------------------------------------------------------------------

interface Livery {
  title: string; number: string;
  body: string; band: string; letter: string;
  /** The body's darker shade in seams and between the louvres' slats, and the same in the band. */
  bodyLine: string; bandLine: string;
  roof: string; rail: string; peak: string; bar: string;
  /** The band [y0, y1]: the maroon scheme's cream band; the blue scheme's off-white from there up. */
  bandY: Span;
  /** 21219's face: bolts, roundel, capped sockets, handrail round the corners, Hindi. */
  maroon: boolean;
}

/** The keys are stored in saved maps: never rename them. */
const LIVERIES: Record<string, Livery> = {
  // Bhilai 21206: sky blue below, off-white above with a vee on the face
  blue: { title: "IR blue", number: "21206", body: "#3f92c6", band: "#e3e4d6", letter: "#2a6ea8", bodyLine: "#24587c", bandLine: "#8d8f86", roof: "#8f948c", rail: "#c9cabd", peak: "#3b413c", bar: "#d9dcd2", bandY: [2.16, 9], maroon: false },
  // Arakkonam 21219: red with the cream band and red bolts
  maroon: { title: "Maroon, cream", number: "21219", body: "#bd2814", band: "#f4dd95", letter: "#b5240f", bodyLine: "#64150b", bandLine: "#8a7440", roof: "#c4c5bf", rail: "#d3ad5c", peak: "#b9b6a8", bar: "#4c4a42", bandY: [1.9, 2.585], maroon: true },
};

export const WAM4_PARAMS: ParamSpec[] = [enumParam("livery", "Livery", Object.fromEntries(Object.entries(LIVERIES).map(([k, v]) => [k, v.title])))];

const livery = (v?: ParamValues): Livery => LIVERIES[resolveParams(WAM4_PARAMS, v).livery!]!;

/** The paint of face and sides alike. */
const paintOf = (l: Livery): Band[] => (l.maroon ? [[0, l.bandY[0], "body"], [l.bandY[0], l.bandY[1], "band"], [l.bandY[1], 9, "body"]] : [[0, l.bandY[0], "body"], [l.bandY[0], 9, "band"]]);

function palette(l: Livery): Record<string, MaterialSpec> {
  return {
    ...KIT_PALETTE,
    body: c(l.body), band: c(l.band), letter: c(l.letter), bodyLine: c(l.bodyLine, 0.8), bandLine: c(l.bandLine, 0.8),
    cabRoof: { color: l.roof, roughness: 0.6 }, wRoof: { color: "#969a94", roughness: 0.75 }, hand: c(l.rail), peak: c(l.peak, 0.65), bar: c(l.bar, 0.5),
    recess: c("#17181a", 0.9), beam: c(l.maroon ? "#6d1c12" : "#5c5f58", 0.8), beamDark: c("#35332f", 0.85), plough: c("#3f3d39", 0.85), mesh: c("#5b5751", 0.75),
    gear: c("#574f45", 0.8), gearRust: c("#696051", 0.85), gearDark: c("#2e2b28", 0.85), barrel: c("#7f786b", 0.7), pipe: c("#94836a", 0.7), wheel: c("#4d4640", 0.8), tyre: c("#5e574f", 0.6), spring: c("#8d7a62", 0.7),
    bufferHead: c("#4b5052", 0.7), bufferFace: c("#3c4042", 0.8), knuckle: c("#57514a", 0.8), hose: c("#26282a", 0.8),
    silver: c("#c3c7c5", 0.4), rimGrey: c("#a8a290", 0.7), portRim: c("#4b4740", 0.8), portGlass: { color: "#5d655f", metallic: 0.2, roughness: 0.3, glass: true },
    yellow: c("#e9c766"), whitePaint: c("#f1f1ec"), ink: c("#2a2b30", 0.7),
    pantoArm: c("#6f7a84", 0.55), insulator: c("#5a2a26", 0.5), cap: c("#b9bcb8", 0.5), porcelain: c("#d2cdbf", 0.5), cage: c("#3b352f", 0.85), cageBar: c("#8a7a5c", 0.8), busBar: c("#7e8287", 0.6), hatchGrey: c("#c9cbc6", 0.7),
  };
}

// --- the shell ------------------------------------------------------------------------------

const quad = (out: Vec3[], a: Vec3, b: Vec3, p: Vec3, d: Vec3): void => { out.push(a, b, p, a, p, d); };

/** The cab side's half width at |x| = a, from the corner's rear edge to the machine room. */
const cabZ = (a: number): number => WC + ((W - WC) * (CORNER - Math.min(a, CORNER))) / (CORNER - JOINT);

/** The viewer's right (u), the height and the distance off end e's face: the same drawing serves both ends. */
const onFace = (e: number): Place => (u, y, d) => [e * (FX + d), y, -e * u];
/** |x| along the cab side at end e, side s. */
const onCab = (e: number, s: number): Place => (a, y, d) => [e * a, y, s * (cabZ(a) + d)];
/** x along the machine room's side s. */
const onRoom = (s: number): Place => (x, y, d) => [x, y, s * (W + d)];

/** Lengths along the corner's plan, and the point `t` along it from the face's flat, `d` off the surface. */
const CORNER_T: readonly number[] = CORNER_PLAN.reduce((out: number[], p, i) => {
  if (i > 0) { const q = CORNER_PLAN[i - 1]!; out.push(out[i - 1]! + Math.hypot(p[0] - q[0], p[1] - q[1])); }
  return out;
}, [0]);
const CORNER_LEN = CORNER_T[CORNER_T.length - 1]!;
const onCorner = (e: number, s: number): Place => (t, y, d) => {
  let i = 1;
  while (i < CORNER_T.length - 1 && t > CORNER_T[i]!) i++;
  const a = CORNER_PLAN[i - 1]!, b = CORNER_PLAN[i]!, l = CORNER_T[i]! - CORNER_T[i - 1]!;
  const f = (t - CORNER_T[i - 1]!) / l, nx = (b[1] - a[1]) / l, nz = (a[0] - b[0]) / l;
  // at the plan's corners the offset follows the bisector, so a rail or a strip stays whole
  const g = Math.min(1, Math.max(0, f));
  const blend = (j: number): Span => {
    if (j < 1 || j >= CORNER_T.length) return [nx, nz];
    const p = CORNER_PLAN[j - 1]!, q = CORNER_PLAN[j]!, k = CORNER_T[j]! - CORNER_T[j - 1]!;
    return [(nx + (q[1] - p[1]) / k) / 2, (nz + (p[0] - q[0]) / k) / 2];
  };
  const n0 = blend(i - 1), n1 = blend(i + 1);
  const mx = n0[0] + (n1[0] - n0[0]) * g, mz = n0[1] + (n1[1] - n0[1]) * g;
  return [e * (a[0] + (b[0] - a[0]) * f + mx * d), y, s * (a[1] + (b[1] - a[1]) * f + mz * d)];
};

/** The heights where the paint changes between y0 and y1. */
function rowsOf(bands: readonly Band[], y0: number, y1: number): number[] {
  const out = [y0];
  for (const b of bands) if (b[0] > y0 + 1e-6 && b[0] < y1 - 1e-6) out.push(b[0]);
  out.push(y1);
  return out;
}

/** A rectangle of wall, painted by the bands. */
function wall(m: MeshBuilder, bands: readonly Band[], at: Place, n: Vec3, u: Span, y: Span, d = 0): void {
  const ys = rowsOf(bands, y[0], y[1]);
  for (let i = 1; i < ys.length; i++) {
    const pts: Vec3[] = [];
    quad(pts, at(u[0], ys[i - 1]!, d), at(u[1], ys[i - 1]!, d), at(u[1], ys[i]!, d), at(u[0], ys[i]!, d));
    m.facets(bandAt(bands, (ys[i - 1]! + ys[i]!) / 2)[2], pts, n);
  }
}

/** Half the cab's outline [|x|, |z|] `d` inside the plan (drawn in towards the cab's middle). */
function roofRing(d: number): Array<[number, number]> {
  const plan: Array<[number, number]> = [];
  for (const p of CORNER_PLAN) plan.push([p[0], p[1]]);
  plan.push([JOINT, W]);
  const fx = (FX - JOINT - d) / (FX - JOINT), fz = (W - d) / W;
  return plan.map((p): [number, number] => [JOINT + (p[0] - JOINT) * fx, p[1] * fz]);
}

function cabShell(m: MeshBuilder, l: Livery, e: number): void {
  const bands = paintOf(l);
  const face = onFace(e);
  m.scope("face", () => {
    wall(m, bands, face, [e, 0, 0], [-1.1, 1.1], [1.29, EAVE]);
    // 21206's buffer beam is bare and grimy under the blue
    const foot: readonly Band[] = l.maroon ? bands : [[0, 1.29, "beam"], [1.29, 9, "body"]];
    for (const s of [-1, 1]) wall(m, foot, face, [e, 0, 0], side(s, 0.5, 1.1), [CHEEK, 1.29]);
  });
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right" : "left", () => {
      const at = onCab(e, s), n: Vec3 = [0, 0, s];
      m.scope("corner", () => {
        for (let i = 1; i < CORNER_PLAN.length; i++) {
          const a = CORNER_PLAN[i - 1]!, b = CORNER_PLAN[i]!;
          const g: Place = (u, y, _d) => [e * (a[0] + (b[0] - a[0]) * u), y, s * (a[1] + (b[1] - a[1]) * u)];
          wall(m, bands, g, [e * (b[1] - a[1]), 0, s * (a[0] - b[0])], [0, 1], [CHEEK, EAVE]);
        }
        // the corner's rear edge stands proud of the window panel
        const g: Place = (u, y, _d) => [e * CORNER, y, s * (WC + u)];
        wall(m, [[0, 9, "bodyLine"]], g, [-e, 0, 0], [0, STEP], [CHEEK, EAVE]);
      });
      m.scope("side", () => {
        wall(m, bands, at, n, [DOOR[1], CORNER], [Y0, EAVE]);
        wall(m, bands, at, n, [JOINT, DOOR[0]], [Y0, EAVE]);
        wall(m, bands, at, n, DOOR, [Y0, DOOR_Y[0]]);
        wall(m, bands, at, n, DOOR, [DOOR_Y[1], EAVE]);
      });
      m.scope("door", () => {
        const deep = -0.07;
        wall(m, bands, at, n, DOOR, DOOR_Y, deep);
        for (const [u, dir] of [[DOOR[0], 1], [DOOR[1], -1]] as const) {
          const g: Place = (d, y, _d) => at(u, y, d);
          wall(m, [[0, 9, "bodyLine"]], g, [e * dir, 0, 0], [deep, 0], DOOR_Y);
        }
        for (const [y, dir] of [[DOOR_Y[0], 1], [DOOR_Y[1], -1]] as const) {
          const pts: Vec3[] = [];
          quad(pts, at(DOOR[0], y, deep), at(DOOR[1], y, deep), at(DOOR[1], y, 0), at(DOOR[0], y, 0));
          m.facets("bodyLine", pts, [0, dir, 0]);
        }
      });
      m.scope("cheek", () => {
        // the cheek's foot runs back low, then sweeps up over the bogie's end
        const arch: ReadonlyArray<Span> = [[7.35, Y0], [7.72, 1.14], [7.98, 1.03], [8.12, 0.92], [8.15, CHEEK], [CORNER, CHEEK]];
        const outer: Vec3[] = [], inner: Vec3[] = [], edge: Vec3[] = [];
        for (let i = 1; i < arch.length; i++) {
          const [a, b] = [arch[i - 1]!, arch[i]!];
          if (b[0] <= CORNER && a[1] !== b[1] || i > 1) quad(outer, at(a[0], a[1], 0), at(b[0], b[1], 0), at(b[0], Y0, 0), at(a[0], Y0, 0));
          quad(edge, at(a[0], a[1], 0), at(b[0], b[1], 0), at(b[0], b[1], -0.05), at(a[0], a[1], -0.05));
          quad(inner, at(a[0], a[1], -0.05), at(b[0], b[1], -0.05), at(b[0], Y0, -0.05), at(a[0], Y0, -0.05));
        }
        m.facets("body", clean(outer), n);
        m.facets("beamDark", clean(inner), [0, 0, -s]);
        m.facets("beamDark", edge, [-e * 0.4, -1, 0]);
      });
    });
  m.scope("roof", () => {
    for (let i = 1; i < CAB_ROOF.length; i++) {
      const [y0, d0] = CAB_ROOF[i - 1]!, [y1, d1] = CAB_ROOF[i]!;
      const p = roofRing(d0), q = roofRing(d1);
      const front: Vec3[] = [];
      quad(front, [e * p[0]![0], y0, -p[0]![1]], [e * p[0]![0], y0, p[0]![1]], [e * q[0]![0], y1, q[0]![1]], [e * q[0]![0], y1, -q[0]![1]]);
      m.facets("cabRoof", front, [e, 1, 0]);
      for (const s of [-1, 1])
        for (let j = 1; j < p.length; j++) {
          const pts: Vec3[] = [];
          const a = p[j - 1]!, b = p[j]!, a1 = q[j - 1]!, b1 = q[j]!;
          quad(pts, [e * a[0], y0, s * a[1]], [e * b[0], y0, s * b[1]], [e * b1[0], y1, s * b1[1]], [e * a1[0], y1, s * a1[1]]);
          m.facets("cabRoof", pts, [e * (b[1] - a[1]), 0.8 * (a[0] - b[0] + b[1] - a[1]), s * (a[0] - b[0])]);
        }
    }
    const top = roofRing(1.0), pts: Vec3[] = [];
    for (let i = 1; i < top.length; i++) {
      const a = top[i - 1]!, b = top[i]!;
      quad(pts, [e * a[0], 3.7, -a[1]], [e * a[0], 3.7, a[1]], [e * b[0], 3.7, b[1]], [e * b[0], 3.7, -b[1]]);
    }
    m.facets("cabRoof", pts, [0, 1, 0]);
  });
  m.scope("rear wall", () => {
    const rows: Array<[number, number]> = [[ROOM_EAVE - 0.05, W], [EAVE, W]];
    for (const r of CAB_ROOF.slice(1)) rows.push([r[0], W - r[1]]);
    const pts: Vec3[] = [];
    for (let i = 1; i < rows.length; i++) {
      const a = rows[i - 1]!, b = rows[i]!;
      quad(pts, [e * JOINT, a[0], -a[1]], [e * JOINT, a[0], a[1]], [e * JOINT, b[0], b[1]], [e * JOINT, b[0], -b[1]]);
    }
    m.facets("cabRoof", pts, [-e, 0, 0]);
  });
}

/** Drops triangles without an area. */
function clean(pts: Vec3[]): Vec3[] {
  const out: Vec3[] = [];
  for (let i = 0; i + 2 < pts.length; i += 3) {
    const [p, q, r] = [pts[i]!, pts[i + 1]!, pts[i + 2]!];
    const u: Vec3 = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], v: Vec3 = [r[0] - p[0], r[1] - p[1], r[2] - p[2]];
    if (Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) > 1e-7) out.push(p, q, r);
  }
  return out;
}

function roomShell(m: MeshBuilder, l: Livery): void {
  const bands = paintOf(l), cant = l.maroon ? "body" : "band";
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right" : "left", () => {
      wall(m, bands, onRoom(s), [0, 0, s], [-JOINT, JOINT], [Y0, ROOM_EAVE]);
      // the roof's rounded edge carries the body's paint
      for (let i = 1; i < ROOM.length; i++) {
        const p = ROOM[i - 1]!, q = ROOM[i]!, pts: Vec3[] = [];
        quad(pts, [-JOINT, p[1], s * p[0]], [JOINT, p[1], s * p[0]], [JOINT, q[1], s * q[0]], [-JOINT, q[1], s * q[0]]);
        m.facets(q[1] <= CANT_TOP ? cant : "wRoof", pts, [0, p[0] - q[0], s * (q[1] - p[1])]);
      }
    });
  m.scope("underside", () => {
    const z = cabZ(CORNER);
    m.cap("gearDark", [[JOINT, W], [CORNER, z], [CORNER, -z], [JOINT, -W], [-JOINT, -W], [-CORNER, -z], [-CORNER, z], [-JOINT, W]], Y0, false);
  });
}

// --- the face -------------------------------------------------------------------------------

/** Text centred at (u, y), `h` high, its letters `wide` and its strokes `bold` of that. */
function textOn(m: MeshBuilder, mat: string, at: Place, n: Vec3, text: string, u: number, y: number, h: number, wide = 0.72, bold = 0.2, flip = false): void {
  const w = h * wide, gap = h * 0.17, width = strokeWidth(text, w, gap);
  m.facets(mat, strokeText(text, flip ? u + width / 2 : u - width / 2, y - h / 2, h, w, gap, flip, h * bold).map((p) => at(p[0], p[1], 0.012)), n);
}

/** One windscreen (s = +1 on the viewer's right): the pane in its frame, the bars before it, the wiper. */
function windscreen(m: MeshBuilder, l: Livery, at: Place, n: Vec3, s: number): void {
  const span = (q: Span): Span => (s > 0 ? q : [-q[1], -q[0]]);
  const u = span(SCREEN.u), g = span(GUARD.u);
  m.scope("frame", () => surfacePanel(m, "rimGrey", at, n, roundRect(u[0] - 0.03, u[1] + 0.03, SCREEN.y[0] - 0.03, SCREEN.y[1] + 0.03, 0.07, 2), 0, 0.02));
  m.scope("glass", () => surfacePanel(m, "glass", at, n, roundRect(u[0], u[1], SCREEN.y[0], SCREEN.y[1], 0.05, 1), 0.005, 0.028));
  m.scope("guard", () => {
    // 21219 has a few thin bars, 21206 a close white cage standing off the glass
    const count = l.maroon ? 7 : 17, r = l.maroon ? 0.009 : 0.0075, d = l.maroon ? 0.045 : 0.07;
    const y: Span = l.maroon ? [SCREEN.y[0] - 0.01, SCREEN.y[1] + 0.01] : GUARD.y;
    const a = l.maroon ? u : g;
    for (let i = 0; i <= count; i++) {
      const cu = a[0] + ((a[1] - a[0]) * i) / count;
      surfaceDecal(m, "bar", at, n, [rect(cu - r, y[0], cu + r, y[1])], d);
    }
    for (const v of y) surfacePanel(m, "bar", at, n, rect(a[0] - 0.015, v - 0.012, a[1] + 0.015, v + 0.012), d - 0.022, d - r);
    for (const cu of a) for (const v of y) surfacePanel(m, "bar", at, n, rect(cu - 0.02, v - 0.02, cu + 0.02, v + 0.02), 0, d - 0.022);
  });
  m.scope("wiper", () => {
    const pu = s * 0.56;
    surfacePanel(m, "ink", at, n, rect(pu - 0.025, 2.72, pu + 0.025, 2.77), 0, 0.045);
    m.rod("ink", at(pu, 2.745, 0.036), at(pu + 0.26, 2.9, 0.036), 0.009, 4);
    m.rod("ink", at(pu + 0.12, 2.84, 0.036), at(pu + 0.38, 2.96, 0.036), 0.007, 4);
  });
}

/** The lightning bolt on the viewer's right (the left one is its mirror image), traced on 21219. */
const BOLT: Ring[] = [
  [[0.55, 2.55], [0.34, 2.21], [0.31, 2.16], [0.41, 2.16]],
  [[0.55, 2.55], [0.41, 2.16], [0.43, 2.26]],
  [[0.43, 2.26], [0.41, 2.16], [0.5, 2.26]],
  [[0.41, 2.16], [0.29, 1.92], [0.5, 2.26]],
];

/** The shed's white roundel with its ring of letters and the initials between bars. */
function roundel(m: MeshBuilder, at: Place, n: Vec3): void {
  const y = 1.99;
  surfaceDecal(m, "whitePaint", at, n, [ngon(24, 0.192, 0, 0, y)], 0.012);
  const ticks: Ring[] = [];
  for (let i = 0; i < 26; i++) {
    if (i === 0 || i === 13) continue;
    const a = (2 * Math.PI * i) / 26, ca = Math.cos(a), sa = Math.sin(a), w = i % 3 === 0 ? 0.016 : 0.009;
    const p = (r: number, t: number): [number, number] => [r * ca - t * sa, y + r * sa + t * ca];
    ticks.push([p(0.142, -w), p(0.172, -w), p(0.172, w), p(0.142, w)]);
  }
  for (let i = 0; i < 12; i++) {
    const a0 = (2 * Math.PI * (i + 0.12)) / 12, a1 = (2 * Math.PI * (i + 0.88)) / 12;
    const p = (r: number, a: number): [number, number] => [r * Math.cos(a), y + r * Math.sin(a)];
    ticks.push([p(0.108, a0), p(0.116, a0), p(0.116, a1), p(0.108, a1)]);
  }
  surfaceDecal(m, "ink", at, n, ticks, 0.017);
  m.facets("ink", strokeText("AJJ", -0.07, y - 0.045, 0.09, 0.038, 0.013, false, 0.012).map((p) => at(p[0], p[1], 0.018)), n);
}

function face(m: MeshBuilder, l: Livery, e: number): void {
  const at = onFace(e);
  const n: Vec3 = [e, 0, 0];
  for (const s of [-1, 1]) m.scope(s > 0 ? "windscreen right" : "windscreen left", () => windscreen(m, l, at, n, s));
  m.scope("lip", () => {
    const mat = l.maroon ? "body" : "cabRoof";
    // the lip over both windscreens, its ends turned down
    const o: Ring = [[1.17, 3.22], [1.17, 3.35], [1.13, 3.405], [1.06, 3.43], [-1.06, 3.43], [-1.13, 3.405], [-1.17, 3.35], [-1.17, 3.22]];
    const q: Ring = [[1.135, 3.22], [1.135, 3.34], [1.105, 3.38], [1.05, 3.4], [-1.05, 3.4], [-1.105, 3.38], [-1.135, 3.34], [-1.135, 3.22]];
    for (let i = 1; i < o.length; i++) surfacePanel(m, mat, (u, y, d) => (Math.abs(u) <= 1.1 ? at(u, y, d) : [e * (FX - (Math.abs(u) - 1.1) * 0.24 + d), y, -e * u]), n, [o[i - 1]!, o[i]!, q[i]!, q[i - 1]!], -0.01, i === 1 || i === o.length - 1 ? 0.05 : 0.09);
  });
  for (const s of [-1, 1])
    m.scope("roof paint", () => {
      // the roof's paint runs down round the lip's ends and rises again round the corner
      const q: ReadonlyArray<Span> = [[0.075, 3.25], [0.12, 3.26], [CORNER_T[2]!, 3.33], [CORNER_T[3]! - 0.06, 3.385], [CORNER_T[3]!, EAVE]];
      for (let i = 1; i < q.length; i++) surfaceDecal(m, "cabRoof", onCorner(e, s), [e, 0, s], [clean2([[q[i - 1]![0], q[i - 1]![1]], [q[i]![0], q[i]![1]], [q[i]![0], EAVE], [q[i - 1]![0], EAVE]])], 0.006);
    });
  m.scope("handrail", () => {
    if (l.maroon) {
      // the dark rail over the cream band runs round both corners
      surfacePanel(m, "bodyLine", at, n, rect(-1.1, 2.6, 1.1, 2.632), 0, 0.045);
      for (const s of [-1, 1]) surfacePanel(m, "bodyLine", onCorner(e, s), [e, 0, s], rect(0, 2.6, CORNER_LEN, 2.632), 0, 0.045, CORNER_T);
    } else {
      m.rod("hand", at(-1.07, 2.7, 0.06), at(1.07, 2.7, 0.06), 0.02, 6);
      for (const u of [-1.02, 0, 1.02]) surfacePanel(m, "hand", at, n, rect(u - 0.015, 2.685, u + 0.015, 2.715), 0, 0.06);
    }
  });
  if (l.maroon) {
    m.scope("class", () => {
      const quads = [...devanagariWords([W_HINDI, E, M_HINDI], -0.13, 2.752, 0.105, 0.019, 1.05, 0.2)];
      surfaceDecal(m, "yellow", at, n, quads, 0.012);
      textOn(m, "yellow", at, n, "-4-6", 0.38, 2.702, 0.105, 0.6, 0.19);
    });
    m.scope("number", () => textOn(m, "letter", at, n, l.number, 0, 2.485, 0.145, 0.7, 0.19));
    m.scope("roundel", () => roundel(m, at, n));
    for (const s of [-1, 1]) {
      const mir = (q: Ring): Ring => (s > 0 ? q : q.map(([u, y]): [number, number] => [-u, y]).reverse());
      m.scope(s > 0 ? "lightning bolt right" : "lightning bolt left", () => surfaceDecal(m, "letter", at, n, BOLT.map(mir), 0.012));
      m.scope("socket", () => {
        surfacePanel(m, "band", at, n, ngon(10, 0.062, 0, s * 0.125, 2.275), 0, 0.03);
        surfaceDecal(m, "bandLine", at, n, [ngon(8, 0.03, 0, s * 0.125, 2.28)], 0.034);
      });
    }
    m.scope("railway", () => surfaceDecal(m, "yellow", at, n, devanagariWords([DA, RE], -0.95, 1.69, 0.155, 0.026, 1.1, 0.25), 0.012));
    m.scope("shed", () => surfaceDecal(m, "yellow", at, n, devanagariWords([E, JE, JE], 0.86, 1.69, 0.145, 0.024, 1.05, 0.04), 0.012));
  } else {
    m.scope("vee", () => {
      // the off-white field dips into the blue in two curves that meet at a point
      const v: Ring = [[-0.36, 2.16], [-0.25, 2.14], [-0.12, 2.06], [0, 1.95], [0.12, 2.06], [0.25, 2.14], [0.36, 2.16]];
      const polys: Ring[] = [];
      for (let i = 1; i < v.length; i++) polys.push(clean2([v[i - 1]!, v[i]!, [v[i]![0], 2.16], [v[i - 1]![0], 2.16]]));
      surfaceDecal(m, "band", at, n, polys, 0.008);
    });
    m.scope("class", () => { textOn(m, "letter", at, n, "WAM", -0.37, 2.58, 0.15, 0.72, 0.21); textOn(m, "letter", at, n, "-4", -0.12, 2.55, 0.08, 0.7, 0.21); });
    m.scope("number", () => textOn(m, "letter", at, n, l.number, 0.31, 2.585, 0.15, 0.56, 0.18));
    m.scope("railway", () => textOn(m, "whitePaint", at, n, "SECR", -0.78, 1.67, 0.09, 0.8, 0.2));
    m.scope("shed", () => textOn(m, "whitePaint", at, n, "BHILAI", 0.77, 1.64, 0.09, 0.5, 0.2));
    m.scope("stencils", () => {
      textOn(m, "whitePaint", at, n, "AIR", -0.16, 1.72, 0.08, 0.6, 0.18);
      textOn(m, "whitePaint", at, n, "BRAKE", 0.12, 1.725, 0.08, 0.55, 0.18);
      textOn(m, "whitePaint", at, n, "HIGH SPEED", -0.8, 1.53, 0.07, 0.6, 0.18);
    });
  }
  for (const s of [-1, 1])
    m.scope(s > 0 ? "marker lamps right" : "marker lamps left", () => {
      // red over white in one round-ended casting standing off the face
      const u = s * LAMP.u;
      surfacePanel(m, "silver", at, n, roundRect(u - 0.095, u + 0.095, LAMP.y - 0.155, LAMP.y + 0.155, 0.07, 2), 0, 0.09);
      for (const [y, mat] of [[LAMP.y + 0.07, "lampRed"], [LAMP.y - 0.07, "lampHead"]] as const) {
        surfaceDecal(m, "recess", at, n, [ngon(12, 0.064, 0, u, y)], 0.095);
        surfaceDecal(m, mat, at, n, [ngon(10, 0.048, 0, u, y)], 0.101);
      }
    });
  m.scope("lamp bracket", () => { if (l.maroon) surfacePanel(m, "silver", at, n, rect(1.115, 1.56, 1.16, 1.84), -0.02, 0.05); });
  for (const s of [-1, 1])
    m.scope("corner grab iron", () => {
      const g = onCorner(e, s), t = CORNER_LEN - 0.17;
      const p: Vec3[] = [g(t, 2.24, -0.01), g(t, 2.23, 0.055), g(t, 1.96, 0.055), g(t, 1.95, -0.01)];
      for (let i = 1; i < p.length; i++) m.rod("hand", p[i - 1]!, p[i]!, 0.014, 5);
    });
  roofFront(m, l, e);
  lowerEnd(m, e);
}

/** A quad without its doubled corners. */
function clean2(q: Ring): Ring {
  const out: Ring = [];
  for (const p of q) if (!out.some((o) => Math.hypot(o[0] - p[0], o[1] - p[1]) < 1e-6)) out.push(p);
  return out;
}

/** On the roof's front edge: the twin headlight in its round housing under the curved peak, the flasher to the viewer's left, the horn to the right. */
function roofFront(m: MeshBuilder, l: Livery, e: number): void {
  const X = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
  const F = 8.77;
  const at: Place = (u, y, d) => [e * (F + d), y, -e * u];
  const n: Vec3 = [e, 0, 0];
  m.scope("headlight", () => {
    const body = l.maroon ? "peak" : "cabRoof";
    /** The housing's end view: square feet, a round head of radius r about cy. */
    const arch = (r: number, cy: number): Ring => {
      const q: Ring = [[-r, 3.42], [r, 3.42]];
      for (let i = 0; i <= 10; i++) q.push([r * Math.cos((Math.PI * i) / 10), cy + r * Math.sin((Math.PI * i) / 10)]);
      return q;
    };
    m.scope("housing", () => { const [a, b] = X(8.05, F); m.sweep(body, "x", e > 0 ? arch(0.16, 3.6) : arch(0.255, POD_Y), a, e > 0 ? arch(0.255, POD_Y) : arch(0.16, 3.6), b); });
    m.scope("rim", () => {
      surfacePanel(m, body, at, n, ngon(16, 0.235, 0, 0, POD_Y), 0, 0.03);
      surfacePanel(m, "gear", at, n, roundRect(-0.205, 0.205, POD_Y - 0.105, POD_Y + 0.105, 0.105, 4), 0.02, 0.05);
      surfacePanel(m, "gear", at, n, rect(-0.12, 3.46, 0.12, 3.49), 0, 0.03);
    });
    for (const u of [-0.097, 0.097]) {
      surfaceDecal(m, "silver", at, n, [ngon(16, 0.093, 0, u, POD_Y)], 0.055);
      surfaceDecal(m, "lampHead", at, n, [ngon(16, 0.08, 0, u, POD_Y)], 0.061);
    }
    surfacePanel(m, "gear", at, n, rect(-0.007, POD_Y - 0.1, 0.007, POD_Y + 0.1), 0.05, 0.07);
    m.scope("peak", () => {
      // a sheet wrapped round the housing's head, longest over its top; 21206's is tipped up
      const steps = 12, rise = l.maroon ? 0.01 : 0.13, rim: Vec3[] = [];
      const A0 = -0.12, A1 = Math.PI + 0.12;
      const back = (a: number, r: number): Vec3 => [e * 8.6, POD_Y + r * Math.sin(a), r * Math.cos(a)];
      const front = (a: number, r: number): Vec3 => {
        const k = Math.max(0, Math.sin(a));
        return [e * (F + 0.03 + 0.25 * k), POD_Y + (r + 0.012) * Math.sin(a) + rise * k, (r + 0.012) * Math.cos(a)];
      };
      for (let i = 1; i <= steps; i++) {
        const a = A0 + ((A1 - A0) * (i - 1)) / steps, b = A0 + ((A1 - A0) * i) / steps, mid = (a + b) / 2;
        const nn: Vec3 = [0, Math.sin(mid), Math.cos(mid)];
        const o: Vec3[] = [], q: Vec3[] = [], f: Vec3[] = [];
        quad(o, back(a, 0.285), front(a, 0.285), front(b, 0.285), back(b, 0.285));
        quad(q, back(a, 0.262), front(a, 0.262), front(b, 0.262), back(b, 0.262));
        quad(f, front(a, 0.285), front(b, 0.285), front(b, 0.262), front(a, 0.262));
        m.facets("peak", o, nn);
        m.facets("gear", q, [0, -nn[1], -nn[2]]);
        m.facets("peak", f, [e, 0, 0]);
        const g: Vec3[] = [];
        quad(g, back(a, 0.285), back(b, 0.285), back(b, 0.262), back(a, 0.262));
        m.facets("peak", g, [-e, 0, 0]);
      }
      for (const a of [A0, A1]) quad(rim, back(a, 0.285), front(a, 0.285), front(a, 0.262), back(a, 0.262));
      m.facets("peak", rim, [0, -1, 0]);
    });
  });
  const mount = (u: number, x0: number, x1: number, w: number, y0: number, y1: number, mat: string): void => { const z = -e * u; block(m, mat, ...X(x0, x1), y0, y1, z - w, z + w); };
  m.scope("flasher", () => {
    mount(-0.7, 8.15, 8.48, 0.16, 3.54, 3.65, "gear");
    m.rod("gearDark", [e * 8.2, 3.76, e * 0.7], [e * 8.52, 3.76, e * 0.7], 0.115, 10);
    surfaceDecal(m, "recess", (u, y, d) => [e * (8.52 + d), y, -e * u], n, [ngon(10, 0.092, 0, -0.7, 3.76)], 0.004);
  });
  m.scope("horn", () => {
    for (const [u, y, a] of [[0.5, 3.75, 8.5]] as const) {
      const z = -e * u;
      m.rod("silver", [e * (a - 0.4), y, z], [e * (a - 0.1), y, z], 0.03, 6);
      m.rod("silver", [e * (a - 0.13), y, z], [e * (a - 0.05), y, z], 0.055, 6, false);
      m.rod("silver", [e * (a - 0.05), y, z], [e * a, y, z], 0.092, 10);
      surfaceDecal(m, "recess", (p, q, d) => [e * (a + d), q, -e * p], n, [ngon(10, 0.07, 0, u, y)], 0.004);
      mount(u, a - 0.32, a - 0.22, 0.03, 3.5, y - 0.01, "gear");
    }
  });
}

/** Below the face: the buffer beam between the cab's cheeks, coupler, buffers, pipes and the lattice cattle guard. */
function lowerEnd(m: MeshBuilder, e: number): void {
  const X = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
  const V = (a: number, y: number, u: number): Vec3 => [e * a, y, -e * u];
  const turn = (o: Ring): Ring => (e > 0 ? o : o.map(([x, z]): [number, number] => [-x, z]).reverse());
  m.scope("buffer beam", () => {
    // the beam's body behind the cheeks, its foot and its inner sides seen
    for (const s of [-1, 1]) {
      const o: Ring = [[8.69, 0.51], [8.69, 1.08], [8.58, 1.3], [8.45, 1.385], [8.2, 1.42], [8.2, 0.51]];
      const q = turn(s > 0 ? [...o].reverse() : o.map(([x, z]): [number, number] => [x, -z]));
      m.prism("beamDark", q, 0.868, 1.28, false);
      m.cap("beamDark", q, 0.868, false);
      // the step over the buffer, with its brackets
      const [z0, z1] = side(s, 1.0, 1.44);
      block(m, "beam", ...X(8.5, 8.86), 1.33, 1.37, z0, z1);
      for (const z of [1.06, 1.38]) block(m, "beam", ...X(8.55, 8.8), 1.2, 1.34, ...side(s, z - 0.02, z + 0.02));
    }
    block(m, "recess", ...X(8.3, 8.52), 0.87, 1.4, -0.52, 0.52);
    block(m, "beam", ...X(8.53, 8.74), 1.27, 1.33, -0.98, 0.98);
  });
  m.scope("buffers", () => {
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right" : "left", () => {
        const z = s * BUFFER_Z;
        const cyl = (mat: string, r: number, k: number, a: number, b: number): void => { const q = ngon(k, r, 0, z, BUFFER_Y); const [x0, x1] = X(a, b); m.sweep(mat, "x", q, x0, q, x1); };
        cyl("beamDark", 0.14, 8, 8.69, 9.12);
        cyl("steel", 0.09, 8, 9.11, HALF - 0.04);
        m.scope("head", () => cyl("bufferHead", 0.225, 16, HALF - 0.045, HALF - 0.003));
        surfaceDecal(m, "bufferFace", (u, y, d) => [e * (HALF - 0.003 + d), y, u], [e, 0, 0], [ngon(14, 0.16, 0, z, BUFFER_Y)], 0.003);
      });
  });
  m.scope("coupler", () => {
    const box = (mat: string, a: number, b: number, y0: number, y1: number, u0: number, u1: number): void => { const [z0, z1] = e > 0 ? [-u1, -u0] : [u0, u1]; block(m, mat, ...X(a, b), y0, y1, z0, z1); };
    box("beamDark", 8.5, 8.72, 0.92, 1.26, -0.4, 0.4);
    box("gear", 8.71, 9.0, 0.99, 1.21, -0.13, 0.13);
    // the head in plan: the hooked knuckle and the guard arm, the throat open between them
    const jaw = (o: Ring, y0: number, y1: number): void => m.prism("knuckle", o.map(([x, z]): [number, number] => [e * x, e * z]), y0, y1);
    jaw([[9.23, 0.13], [9.21, 0.03], [9.12, 0.001], [8.97, 0.001], [8.97, 0.2], [9.12, 0.24]], 0.93, 1.27);
    jaw([[9.2, -0.14], [9.18, -0.21], [8.97, -0.15], [8.97, -0.001], [9.05, -0.001]], 0.94, 1.24);
    box("steel", 9.05, 9.09, 1.25, 1.46, 0.02, 0.05);
    for (const u of [-0.1, 0.06]) m.rod("gearDark", V(9.06, 1.0, u), V(9.08, 0.66, u * 0.9), 0.022, 5);
    m.rod("gearDark", V(9.08, 0.655, -0.11), V(9.08, 0.655, 0.075), 0.026, 5);
  });
  m.scope("uncoupling rod", () => {
    m.rod("beam", V(8.79, 1.42, -1.15), V(8.79, 1.42, 1.2), 0.013, 5);
    m.rod("beam", V(8.79, 1.42, 1.2), V(8.83, 1.08, 1.24), 0.014, 5);
    for (const u of [-1.05, -0.55, 0.55, 1.05]) { const z = -e * u; block(m, "beam", ...X(8.69, 8.8), 1.39, 1.5, z - 0.018, z + 0.018); }
  });
  m.scope("hoses", () => {
    const run = (p: Vec3[], r: number): void => { for (let i = 1; i < p.length; i++) m.rod("hose", p[i - 1]!, p[i]!, r, 5, i === p.length - 1); };
    m.rod("silver", V(8.6, 1.02, -0.45), V(8.92, 1.0, -0.45), 0.035, 6);
    run([V(8.88, 1.02, -0.45), V(8.99, 0.84, -0.45), V(9.02, 0.58, -0.36), V(9.01, 0.4, -0.2)], 0.03);
    run([V(8.62, 0.95, -0.3), V(8.93, 0.78, -0.26), V(9.0, 0.56, -0.05), V(9.0, 0.5, 0.2)], 0.03);
    m.rod("silver", V(9.0, 0.5, 0.18), V(9.0, 0.49, 0.3), 0.036, 6);
  });
  m.scope("cattle guard", () => {
    const x1 = 8.88;
    const at: Place = (u, y, d) => [e * (x1 + d), y, -e * u];
    const n: Vec3 = [e, 0, 0];
    // hangers from the beam, the top and foot rails; the foot turns up at its ends
    for (const s of [-1, 1]) {
      block(m, "plough", ...X(8.78, 8.84), 0.2, 0.9, ...side(s, 0.5, 0.56));
      block(m, "plough", ...X(8.78, 8.84), 0.33, 0.9, ...side(s, 1.2, 1.26));
      sweepZ(m, "plough", [[e * 8.2, 0.86], [e * x1, 0.72], [e * x1, 0.32], [e * 8.62, 0.32]], side(s, 1.275, 1.305));
      const q: Ring = [[s * 1.0, 0.165], [s * 1.0, 0.25], [s * 1.3, 0.38], [s * 1.3, 0.3]];
      const [a, b] = X(x1 - 0.07, x1 + 0.03);
      m.sweep("plough", "x", q, a, q, b);
      block(m, "beam", ...X(x1 - 0.06, x1 + 0.06), 0.09, 0.27, ...side(s, 0.78, 0.9));
    }
    block(m, "plough", ...X(x1 - 0.07, x1 + 0.03), 0.165, 0.25, -1.005, 1.005);
    block(m, "plough", ...X(x1 - 0.05, x1 + 0.01), 0.7, 0.745, -1.275, 1.275);
    const foot = (u: number): number => Math.max(0.24, 0.24 + (Math.abs(u) - 1.0) * 0.43);
    for (let i = 0; i <= 19; i++) {
      const u = -1.25 + (2.5 * i) / 19;
      for (const k of [1, -1]) surfaceDecal(m, "mesh", at, [e * k, 0, 0], [rect(u - 0.011, foot(u), u + 0.011, 0.71)], -0.01);
    }
    for (const y of [0.33, 0.42, 0.51, 0.6]) surfaceDecal(m, "mesh", at, n, [rect(y < 0.38 ? -1.2 : -1.28, y - 0.011, y < 0.38 ? 1.2 : 1.28, y + 0.011)], 0.004);
  });
}

// --- the sides -----------------------------------------------------------------------------

/** What each cab side carries: the set-back window over its shutter, the recessed door between its rails, hood, footholes. */
function cabSide(m: MeshBuilder, l: Livery, e: number, s: number): void {
  const at = onCab(e, s);
  const n: Vec3 = [0, 0, s];
  m.scope("window", () => {
    const u = CAB_WINDOW;
    surfacePanel(m, "rimGrey", at, n, roundRect(u[0] - 0.02, u[1] + 0.02, WINDOW_Y[0] - 0.15, WINDOW_Y[1] + 0.025, 0.04, 1), -0.005, 0.012);
    m.scope("pane", () => surfacePanel(m, "glass", at, n, roundRect(u[0], u[1], WINDOW_Y[0], WINDOW_Y[1], 0.035, 1), 0, 0.02));
    // the lowered shutter's top shows under the pane
    surfacePanel(m, l.maroon ? "body" : "band", at, n, rect(u[0], WINDOW_Y[0] - 0.13, u[1], WINDOW_Y[0] - 0.012), 0, 0.022);
    surfaceDecal(m, l.maroon ? "bodyLine" : "bandLine", at, n, [0.03, 0.06, 0.09].map((d) => rect(u[0] + 0.02, WINDOW_Y[0] - 0.13 + d - 0.004, u[1] - 0.02, WINDOW_Y[0] - 0.13 + d + 0.004)), 0.026);
  });
  m.scope("door lock", () => {
    surfacePanel(m, "silver", at, n, rect(DOOR[1] - 0.12, 2.3, DOOR[1] - 0.04, 2.33), -0.07, -0.03);
    surfacePanel(m, "rimGrey", at, n, rect(DOOR[0] - 0.01, DOOR_Y[0] - 0.035, DOOR[1] + 0.01, DOOR_Y[0] - 0.005), -0.01, 0.04);
  });
  m.scope("hood", () => {
    // the gutter over window and door, turned down at the corner
    const mat = l.maroon ? "body" : "band";
    surfacePanel(m, mat, at, n, rect(JOINT + 0.01, 3.335, CORNER - 0.005, 3.375), -0.01, 0.06);
    surfacePanel(m, mat, at, n, rect(CORNER - 0.035, 2.56, CORNER - 0.005, 3.34), -0.01, 0.05);
  });
  m.scope("handrails", () => {
    for (const [a, y0, y1] of [[7.14, 1.4, 3.09], [7.81, 1.45, 3.1], [8.12, 1.44, 2.39]] as const) {
      const g: Place = a < JOINT ? (u, y, d) => [e * u, y, s * (W + d)] : at;
      m.rod("hand", g(a, y0, 0.036), g(a, y1, 0.036), 0.018, 5);
      for (const y of [y0 + 0.01, y1 - 0.01]) m.rod("hand", g(a, y, -0.01), g(a, y, 0.04), 0.016, 4, false);
    }
  });
  m.scope("footholes", () => {
    surfaceDecal(m, "recess", at, n, [rect(7.38, 1.36, 7.62, 1.48)], 0.005);
    surfacePanel(m, "rimGrey", at, n, rect(7.38, 1.345, 7.62, 1.36), -0.005, 0.02);
  });
  m.scope("extinguisher box", () => {
    const g = onCorner(e, s), t0 = CORNER_LEN - 0.2, t1 = CORNER_LEN - 0.03;
    surfaceDecal(m, "bodyLine", g, [e * 0.3, 0, s], [rect(t0, 1.42, t1, 1.68)], 0.006);
    surfacePanel(m, "body", g, [e * 0.3, 0, s], rect(t0 + 0.025, 1.45, t1 - 0.025, 1.65), 0, 0.03);
  });
}

function roomSide(m: MeshBuilder, l: Livery, s: number): void {
  const at = onRoom(s);
  const n: Vec3 = [0, 0, s];
  const bands = paintOf(l);
  const [y0, y1] = LOUVRE_Y;
  const line = (mat: string): string => (mat === "band" ? "bandLine" : "bodyLine");
  LOUVRES.forEach((v, k) =>
    m.scope(`louvre ${k + 1}`, () => {
      const [a, b, leaves] = v;
      // the shadow between the slats, darker paint under each colour
      wall(m, bands.map((q): Band => [q[0], q[1], line(q[2])]), at, n, [a, b], [y0, y1], 0.004);
      const w = (b - a) / leaves, count = 15, pitch = (y1 - y0 - 0.05) / count;
      const slats: Record<string, Vec3[]> = { body: [], band: [] };
      for (let i = 0; i < count; i++) {
        const y = y0 + 0.025 + i * pitch, pts = slats[bandAt(bands, y + pitch * 0.3)[2]]!;
        for (let j = 0; j < leaves; j++) {
          const [u0, u1] = [a + j * w + 0.035, a + (j + 1) * w - 0.035];
          // each slat leans out to its foot
          quad(pts, at(u0, y, 0.022), at(u1, y, 0.022), at(u1, y + pitch * 0.72, 0.01), at(u0, y + pitch * 0.72, 0.01));
        }
      }
      for (const mat of ["body", "band"]) if (slats[mat]!.length > 0) m.facets(mat, slats[mat]!, [0, 0.4, s]);
      const ys = rowsOf(bands, y0, y1);
      for (let j = 0; j <= leaves; j++) for (let i = 1; i < ys.length; i++) {
        const u = a + j * w;
        surfacePanel(m, bandAt(bands, (ys[i - 1]! + ys[i]!) / 2)[2], at, n, rect(u - 0.03, ys[i - 1]!, u + 0.03, ys[i]!), -0.005, 0.042);
      }
      surfacePanel(m, bandAt(bands, y1)[2], at, n, rect(a - 0.05, y1, b + 0.05, y1 + 0.03), -0.005, 0.058);
      surfacePanel(m, "bandLine", at, n, rect(a - 0.03, y0 - 0.03, b + 0.03, y0), -0.005, 0.042);
    }));
  PORTS.forEach((x, k) =>
    m.scope(`porthole ${k + 1}`, () => {
      surfacePanel(m, "portRim", at, n, ngon(16, 0.275, 0, x, PORT_Y), -0.005, 0.014);
      m.scope("pane", () => surfacePanel(m, "portGlass", at, n, ngon(16, 0.245, 0, x, PORT_Y), 0, 0.02));
    }));
  m.scope("seams", () => {
    // the plates' joints, hairlines in a darker shade; the eaves under the lift-off roof
    const q = (mat: string, r: Ring): void => surfaceDecal(m, mat, at, n, [r], 0.0025);
    q("bodyLine", rect(-7.0, 1.49, 7.0, 1.5));
    for (const x of [5.5, 1.62, -1.62, -5.3]) for (const b of bands) {
      const lo = Math.max(b[0], 1.5), hi = Math.min(b[1], ROOM_EAVE - 0.03);
      if (hi > lo) q(line(b[2]), rect(x - 0.005, lo, x + 0.005, hi));
    }
    block(m, l.maroon ? "bodyLine" : "bandLine", -JOINT + 0.01, JOINT - 0.01, ROOM_EAVE - 0.025, ROOM_EAVE, ...side(s, W - 0.02, W + 0.018));
    for (const x of [5.41, 1.63, -1.63, -5.41]) for (let i = 1; i < ROOM.length - 1; i++) {
      const p = ROOM[i - 1]!, r = ROOM[i]!, pts: Vec3[] = [];
      quad(pts, [x - 0.03, p[1] + 0.006, s * (p[0] + 0.006)], [x + 0.03, p[1] + 0.006, s * (p[0] + 0.006)], [x + 0.03, r[1] + 0.006, s * (r[0] + 0.006)], [x - 0.03, r[1] + 0.006, s * (r[0] + 0.006)]);
      m.facets(l.maroon ? "bodyLine" : "bandLine", pts, [0, p[0] - r[0], s * (r[1] - p[1])]);
    }
  });
  m.scope("jacking brackets", () => {
    for (const x of [5.65, 2.75, -1.85, -4.85]) {
      block(m, "bodyLine", x - 0.13, x + 0.13, 1.51, 1.55, ...side(s, W - 0.01, W + 0.055));
      block(m, "bodyLine", x - 0.09, x + 0.09, 1.2, 1.512, ...side(s, W - 0.01, W + 0.045));
    }
  });
  // u runs forward: on the left side the reader's right is the rear
  const flip = s < 0;
  const read: Place = (u, y, d) => at(flip ? -u : u, y, d);
  if (l.maroon) {
    m.scope("number", () => textOn(m, "letter", read, n, l.number, 0, 2.245, 0.47, 0.68, 0.18));
    m.scope("number bolts", () => {
      for (const k of [-1, 1]) for (const r of BOLT) surfaceDecal(m, "letter", read, n, [r.map(([u, y]): [number, number] => [k * (1.07 + (u - 0.41) * 0.45), 2.245 + (y - 2.235) * 0.85])], 0.012);
    });
    m.scope("railway name", () => surfaceDecal(m, "yellow", read, n, devanagariWords([BHARATIYA, RAIL], -0.3, 1.8, 0.21, 0.034, 1.35, 0.8), 0.012));
  } else m.scope("number", () => textOn(m, "letter", read, n, l.number, 0, 2.55, 0.38, 0.6, 0.18));
}

// --- the design's builders -------------------------------------------------------------------

export function irWam4(v?: ParamValues): MeshBuilder {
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
        for (const e of [1, -1]) m.scope(e > 0 ? "front cab" : "rear cab", () => cabSide(m, l, e, s));
      });
  });
  for (const e of [1, -1]) m.scope(e > 0 ? "front cab" : "rear cab", () => face(m, l, e));
  m.scope("bogies", () => {
    for (const e of [1, -1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => bogie(m, e));
  });
  m.scope("roof equipment", () => roofGear(m));
  return m;
}

/** The distant model: the paint, the windscreens, the louvres, the cab roofs with their headlights, the resistors and the running gear (no pantograph). */
export function irWam4Lod(v?: ParamValues, budget = 100): MeshBuilder {
  const l = livery(v);
  const tip: LodTable = [[0.95, FX], [EAVE, FX], [ROOM_ROOF, 8.55]];
  const roof: Band = [EAVE, 9, "wRoof"];
  const paint: Band[] = l.maroon ? [[0, l.bandY[0], "body"], [l.bandY[0], l.bandY[1], "band"], [l.bandY[1], EAVE, "body"], roof] : [[0, l.bandY[0], "body"], [l.bandY[0], EAVE, "band"], roof];
  const parts: LodPart[] = [
    { draw: (m) => m.scope("running gear", () => { for (const e of [-1, 1]) lodBogie(m, e * BOGIE_X, 2.6, 1.0, 1.25, "gearRust"); }) },
    { optional: 30, draw: (m) => m.scope("cases", () => lodSideBox(m, "gearRust", [[-1.5, 0.28], [2.4, 0.28], [2.4, 1.2], [-1.5, 1.2]], -1.4, 1.4)) },
    { optional: 40, draw: (m) => m.scope("front cab roof", () => lodRoofBox(m, "cabRoof", JOINT, 8.6, 1.35, 1.0, 3.42, 3.7)) },
    { optional: 39, draw: (m) => m.scope("rear cab roof", () => lodRoofBox(m, "cabRoof", -8.6, -JOINT, 1.35, 1.0, 3.42, 3.7)) },
    { optional: 12, draw: (m) => m.scope("front headlight", () => lodRoofBox(m, "peak", 8.2, 8.9, 0.27, 0.2, 3.6, 4.0)) },
    { optional: 11, draw: (m) => m.scope("rear headlight", () => lodRoofBox(m, "peak", -8.9, -8.2, 0.27, 0.2, 3.6, 4.0)) },
    { optional: 9, draw: (m) => m.scope("front resistor", () => lodRoofBox(m, "cage", 2.35, 3.65, 0.72, 0.72, 3.45, 4.02)) },
    { optional: 8, draw: (m) => m.scope("rear resistor", () => lodRoofBox(m, "cage", -1.75, 0.2, 0.72, 0.72, 3.45, 4.02)) },
  ];
  return fitLod({
    palette: palette(l),
    shells: [{
      y0: 0.95, hw: [[0.95, W], [EAVE, W], [ROOM_ROOF, 1.3]], tip, side: paint, end: paint, roof: "wRoof",
      sideWindows: [{ u: [7.3, 8.2], y: [2.75, 3.25], mat: "lodGlass", mirror: true, optional: 35 }],
      endWindows: windowBands([{ u: [-1.07, 1.07], y: [SCREEN.y[0], SCREEN.y[1]] }], 0),
    }],
    parts,
  }, budget);
}
