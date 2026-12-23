// The CD 163 / 363 at the max level of detail (docs/models/max-detail.md): the close-up
// model above the 15,000-triangle one of cd163.ts, on the same measured body, paint and
// pantograph linkage. What it adds: openings for the windows with a furnished cab behind
// see-through glass, doors and footholds let into the wall, round ribs and lamps, every
// louvre blade, spoked wheels, coiled springs, brake gear, hoses, the screw coupling and
// turned insulators. Measured on the same photographs (assets/cd-163/). Nothing in the
// game reads it yet.

import { type MaterialSpec, type MeshBuilder } from "./meshBuilder.ts";
import { seeThrough, type Vec3 } from "./meshCore.ts";
import { resolveParams, type ParamValues } from "./design.ts";
import { letters, wordWidth } from "./letters.ts";
import { liftable } from "./liftable.ts";
import {
  AXLE_Y, BOGIE_X, CAB_HOOD, CAB_RIB_YS, CAB_X, CASE, CD163_PALETTE, CH, COOLER_BAYS, COOLER_FOOT, COOLER_TOP, COOLER_X0, COOLER_X1,
  DOOR_X0, DOOR_X1, HALF, HALF_BASE, HW, PANTO_X, PANTO_Y, PORTHOLES, RESERVOIR, RIB_H, RIB_YS, ROOF_COVERS, ROOF_HW, SCREEN_Y0, SCREEN_Y1,
  SIDE_HATCH, STEP_HOLES, WINDOW_RAKE, WINDOW_X0, WINDOW_X1, Y_APRON, Y_BOTTOM, Y_CAB_HOOD, Y_COOLER, Y_FLOOR, Y_GUTTER, Y_NOSE, Y_ROOF, Y_WINDOW0, Y_WINDOW1,
  bandAt, cabNumber, coolerFace, decal, doorBands, endFace, ex, faceTop, frontMarkings, frontX, pantographKnee, rampY, roofShell, roofSlope,
  sideMarkings, sideWall, splitHeights, underside, windscreenFace, type Band, type Cd163Livery, type Style, type Surface,
} from "./cd163.ts";
import { CD163_LIVERIES, CD163_PARAMS } from "./cd163Family.ts";
import {
  MaxBuilder, add, bar3, bolt, circle, curve, cutout, drum, frame, lathe, lift, pane, pipe, plate, recess, round, spring, tess, wall, type Cut, type UV,
} from "./maxKit.ts";

/** The cap of the CD 163's max level (docs/models/max-detail.md); it aims at 80,000. */
export const CD163_MAX_TRIANGLES = 100_000;

const MAX_PALETTE: Record<string, MaterialSpec> = {
  // the cab's panes are seen through; the machine room's portholes stay dark
  glass: seeThrough(CD163_PALETTE.glass!, 0.42),
  portGlass: { ...CD163_PALETTE.glass! },
  lampGlass: seeThrough({ color: "#dfe6ea", roughness: 0.08 }, 0.3),
  reflector: { color: "#c9ced2", metallic: 0.7, roughness: 0.2 },
  rail: { color: "#d9dcdc", metallic: 0.1, roughness: 0.4 },
  castSteel: { color: "#54575b", metallic: 0.2, roughness: 0.65 },
  shadow: { color: "#141517", roughness: 0.95 },
  lining: { color: "#c9c6b4", roughness: 0.85 },
  cabFloor: { color: "#3c3a36", roughness: 0.95 },
  desk: { color: "#6f7f78", roughness: 0.7 },
  dial: { color: "#e8e8e2", roughness: 0.5 },
  seat: { color: "#2f4a66", roughness: 0.95 },
  hosePaintRed: { color: "#b8232b", roughness: 0.5 },
};

/** The vehicle's own side of the body a painted cell belongs to. */
function sideBands(l: Cd163Livery, x: number): readonly Band[] {
  if (Math.abs(x) < CAB_X || !l.cabBands) return l.bands;
  return l.cabZones && Math.abs(x) < l.cabZones.rearTo ? l.cabZones.rear : l.cabBands;
}
const endBands = (l: Cd163Livery): readonly Band[] => l.cabZones?.end ?? l.cabBands ?? l.bands;

/** Every height at which some paint of the livery changes, with the body's own kinks, inside y0..y1. */
function rows(l: Cd163Livery, y0: number, y1: number, extra: readonly number[] = []): number[] {
  const bands = [...l.bands, ...(l.cabBands ?? []), ...(l.cabZones?.rear ?? []), ...(l.cabZones?.end ?? [])];
  return splitHeights(bands, y0, y1, extra);
}

/** The cab side window's front edge, leaning with the face; g grows the opening. */
const windowFront = (g: number) => (v: number): number => WINDOW_X1 + g - (WINDOW_RAKE * (v - Y_WINDOW0)) / (Y_WINDOW1 - Y_WINDOW0);

/** The cab side window's outline with round corners, grown by g. */
function windowRing(e: number, g: number): UV[] {
  return round(WINDOW_X0 - g, WINDOW_X1 + g, Y_WINDOW0 - g, Y_WINDOW1 + g, 0.055 + g).map(([x, y]): UV => {
    const t = (x - (WINDOW_X0 - g)) / (WINDOW_X1 - WINDOW_X0 + 2 * g);
    return [e * (x - t * WINDOW_RAKE * ((y - Y_WINDOW0) / (Y_WINDOW1 - Y_WINDOW0))), y];
  });
}

const DOOR = { y0: 1.34, y1: 3.40, glass: [DOOR_X0 + 0.12, DOOR_X1 - 0.08, Y_WINDOW0 + 0.01, Y_WINDOW1 - 0.01] } as const;
const HOLE = [DOOR_X0 + 0.12, DOOR_X1 - 0.11] as const;
const INTAKE = { x: 5.34, y0: 2.44, y1: 3.18 } as const;

// --- the body ---------------------------------------------------------------------

function walls(m: MaxBuilder, st: Style): void {
  const l = st.livery;
  for (const s of [-1, 1]) {
    const f = sideWall(s);
    const skirtHole = STEP_HOLES[1];
    const vs = rows(l, Y_BOTTOM, Y_GUTTER, [Y_APRON, Y_NOSE, ...skirtHole, DOOR.y0, DOOR.y1, Y_WINDOW0, Y_WINDOW1, INTAKE.y0, INTAKE.y1]);
    const half: Cut[] = [CAB_X, DOOR_X0, HOLE[0], HOLE[1], DOOR_X1, WINDOW_X0, windowFront(0), (v) => frontX(v) - CH];
    if (l.cabZones) half.splice(4, 0, l.cabZones.rearTo);
    const zoned = l.cabZones ? 1 : 0;
    const us: Cut[] = [...half.map((c): Cut => (typeof c === "number" ? -c : (v) => -c(v))).reverse(), -INTAKE.x, INTAKE.x, ...half];
    const n = half.length;
    wall(m, f, us, vs, (c, v) => {
      // the column's place in `half`, counted from the cab seam outward; -1 is the machine room
      const k = c >= n + 2 ? c - (n + 2) : c <= n - 2 ? n - 2 - c : -1;
      const inRow = (a: number, b: number) => v > a && v < b;
      if (k < 0) {
        if (c === n && s < 0 && inRow(INTAKE.y0, INTAKE.y1)) return null;
        return bandAt(l.bands, v)[2];
      }
      if (k >= 1 && k <= 3 + zoned && inRow(DOOR.y0, DOOR.y1)) return null;
      if (k === 2 && inRow(...skirtHole)) return null;
      if (k === 5 + zoned && inRow(Y_WINDOW0, Y_WINDOW1)) return null;
      const x = k === 0 ? CAB_X + 0.1 : k <= 2 ? HOLE[0] : zoned && k === 3 ? HOLE[1] + 0.01 : WINDOW_X0;
      return bandAt(sideBands(l, x), v)[2];
    });
    for (const e of [-1, 1]) recess(m, "shadow", f, ...ex(e, ...HOLE), ...skirtHole, 0.13);
  }
  for (const e of [-1, 1]) {
    const bands = endBands(l);
    const w = HW - CH;
    const at = (y: number, s: number): [Vec3, Vec3] => [[e * frontX(y), y, s * w], [e * (frontX(y) - CH), y, s * HW]];
    const ys = rows(l, Y_BOTTOM, Y_GUTTER, [Y_APRON, Y_NOSE]);
    for (let i = 1; i < ys.length; i++) {
      const [y0, y1] = [ys[i - 1]!, ys[i]!];
      const mat = bandAt(l.cabZones ? bands : l.cabBands ?? l.bands, (y0 + y1) / 2)[2];
      if (y1 <= Y_NOSE + 1e-6) m.face(mat, at(y0, -1)[0], at(y0, 1)[0], at(y1, 1)[0], at(y1, -1)[0], [e, 0, 0]);
      for (const s of [-1, 1]) m.face(mat, at(y0, s)[0], at(y0, s)[1], at(y1, s)[1], at(y1, s)[0], [e, 0, s]);
    }
    // the upper face with its two windscreens' openings
    const vs = rows(l, Y_NOSE, Y_GUTTER, [SCREEN_Y0, SCREEN_Y1]);
    wall(m, windscreenFace(e), [-w, -1.295, -0.095, 0.095, 1.295, w], vs, (c, v) => ((c === 1 || c === 3) && v > SCREEN_Y0 && v < SCREEN_Y1 ? null : bandAt(bands, v)[2]));
    faceTop(m, e, st);
  }
  underside(m);
}

/** A pressed rib: a half-round bead along the wall whose ends run out into it. */
function bead(m: MaxBuilder, mat: string, f: Surface, u0: number, u1: number, v: number): void {
  if (u1 < u0) [u0, u1] = [u1, u0];
  const n = 3;
  const sec = (u: number, k: number): Vec3[] => Array.from({ length: n + 1 }, (_, i) => {
    const a = (i / n) * Math.PI;
    return f.at(u, v + RIB_H / 2 - (RIB_H / 2) * Math.cos(a) * (0.6 + 0.4 * k), 0.0175 * Math.sin(a) * k);
  });
  const rings = [sec(u0, 0), sec(u0 + 0.035, 1), sec(u1 - 0.035, 1), sec(u1, 0)];
  m.smooth(60, () => {
    for (let i = 1; i < 4; i++) for (let k = 0; k < n; k++) m.face(mat, rings[i - 1]![k]!, rings[i]![k]!, rings[i]![k + 1]!, rings[i - 1]![k + 1]!, f.n);
  });
}

function ribs(m: MaxBuilder, st: Style): void {
  const { bands, cabBands } = st.livery;
  const of = (b: readonly Band[], y: number) => { const r = bandAt(b, y); return r[3] ?? r[2]; };
  for (const s of [-1, 1]) {
    const f = sideWall(s);
    for (const y of RIB_YS) {
      if (s < 0 && y > 2.36 && y < 3.22) continue;
      // the runs left between the portholes, or either side of the hatch
      const stops: Array<[number, number]> = [];
      if (y < 1.68) stops.push([SIDE_HATCH[0] - 0.05, SIDE_HATCH[1] + 0.05]);
      const dy = Math.abs(y + RIB_H / 2 - 2.85);
      if (s > 0 && dy < 0.43) for (const x of PORTHOLES) { const c = Math.sqrt(0.45 ** 2 - dy ** 2); stops.push([x - c, x + c]); }
      let u = -(CAB_X - 0.02);
      for (const [a, b] of [...stops, [CAB_X - 0.02, 0] as [number, number]]) {
        if (a - u > 0.12) bead(m, of(bands, y), f, u, a, y);
        u = b;
      }
    }
    for (const y of CAB_RIB_YS) for (const e of [-1, 1]) bead(m, of(cabBands ?? bands, y), f, e * (DOOR_X1 + 0.11), e * (frontX(y) - CH - 0.03), y);
  }
}

function portholes(m: MaxBuilder): void {
  const f = sideWall(1);
  for (const x of PORTHOLES) {
    frame(m, "rubber", f, circle(32, 0.375, x, 2.85), circle(32, 0.325, x, 2.85), -0.004, 0.028);
    pane(m, "portGlass", f, circle(32, 0.335, x, 2.85), 0.008);
  }
}

function intake(m: MaxBuilder, st: Style): void {
  const f = sideWall(-1);
  const { x, y0, y1 } = INTAKE;
  const body = bandAt(st.livery.bands, 3)[2];
  const blade = st.livery.intake ? body : "slat";
  recess(m, st.livery.intake ?? "louvre", f, -x, x, y0, y1, 0.045);
  frame(m, body, f, [[-x - 0.05, y0 - 0.05], [x + 0.05, y0 - 0.05], [x + 0.05, y1 + 0.05], [-x - 0.05, y1 + 0.05]], [[-x, y0], [x, y0], [x, y1], [-x, y1]], 0, 0.022, 0.2);
  // the upright blades at their photographed 36 mm pitch, each a folded strip leaning one way
  const back = lift(f, -0.044);
  const n = 296;
  for (let i = 0; i < n; i++) {
    const u = -x + 0.012 + ((2 * x - 0.024 - 0.022) * i) / (n - 1);
    m.face(blade, back.at(u, y0, 0), back.at(u, y1, 0), f.at(u + 0.012, y1, 0), f.at(u + 0.012, y0, 0), f.at(-1, 0, 0).map((v, k) => v - f.at(0, 0, 0)[k]!) as Vec3);
    m.face(blade, f.at(u + 0.012, y0, 0), f.at(u + 0.012, y1, 0), f.at(u + 0.022, y1, -0.002), f.at(u + 0.022, y0, -0.002), f.n);
    m.face(blade, f.at(u + 0.022, y0, -0.002), f.at(u + 0.022, y1, -0.002), back.at(u + 0.016, y1, 0), back.at(u + 0.016, y0, 0), f.at(1, 0, 0).map((v, k) => v - f.at(0, 0, 0)[k]!) as Vec3);
  }
  for (const v of [2.66, 2.96]) m.face(body, f.at(-x, v, 0.003), f.at(x, v, 0.003), f.at(x, v + 0.012, 0.003), f.at(-x, v + 0.012, 0.003), f.n);
}

function hatches(m: MaxBuilder, st: Style): void {
  const paint = bandAt(st.livery.bands, 1.4)[2];
  for (const s of [-1, 1]) {
    const f = sideWall(s);
    const [a, b] = SIDE_HATCH;
    pane(m, "shadow", f, round(a - 0.008, b + 0.008, 1.212, 1.668, 0.045), 0.002);
    plate(m, paint, f, round(a + 0.006, b - 0.006, 1.226, 1.654, 0.04), round(a + 0.018, b - 0.018, 1.238, 1.642, 0.034), 0, 0.024, 0.008);
    for (const v of [1.31, 1.57]) bead(m, paint, lift(f, 0.0235), a + 0.12, b - 0.12, v - 0.02);
    for (const x of [-0.55, -0.065, 0.42]) {
      plate(m, "steel", f, round(x - 0.035, x + 0.035, 1.41, 1.48, 0.01, 2), round(x - 0.029, x + 0.029, 1.416, 1.474, 0.008, 2), 0.02, 0.032, 0.006);
      lathe(m, "castSteel", f.at(x, 1.445, 0.031), f.n, [[0, 0.016], [0.006, 0.016], [0.006, 0]], 10);
    }
    for (const x of [-0.72, 0.6]) drum(m, paint, [x - 0.05, 1.205, s * (HW + 0.016)], [x + 0.05, 1.205, s * (HW + 0.016)], 0.014, 8);
  }
}

/** Small stencilled text centred at the reader's middle, on both sides' skirts and brackets. */
function stencil(m: MaxBuilder, mat: string, s: number, text: string, x: number, y: number, h: number, d = 0.004): void {
  const w = wordWidth(text, h, { weight: 0.14 });
  const f = sideWall(s);
  decal(m, mat, f, letters(text, s < 0 ? x + w / 2 : x - w / 2, y, h, s < 0, { weight: 0.14 }), d);
}

function skirtMarks(m: MaxBuilder): void {
  for (const s of [-1, 1]) {
    const f = sideWall(s);
    for (const e of [-1, 1]) {
      // the lifting point's round boss over each bogie, with the dimensions painted beside it
      const x = e * BOGIE_X;
      lathe(m, "underframe", f.at(x, 1.02, 0), f.n, [[0, 0.075], [0.02, 0.075], [0.026, 0.066], [0.026, 0]], 24);
      stencil(m, "white", s, "8.30", x - e * 0.55, 1.05, 0.05);
      stencil(m, "white", s, "16.80", x - e * 0.55, 0.96, 0.05);
      // the yellow jacking plate behind the steps
      const [a, b] = ex(e, 5.68, 5.78);
      pane(m, "hoseYellow", f, [[a, 0.9], [b, 0.9], [b, 0.98], [a, 0.98]], 0.004);
      stencil(m, "white", s, "2T", x + e * 1.46, 0.91, 0.06);
    }
    pane(m, "plate", f, round(-0.2, 0.12, 0.98, 1.08, 0.01, 1), 0.004);
    pane(m, "white", f, round(-0.17, 0.09, 1.02, 1.04, 0.004, 1), 0.007);
  }
}

// --- the cabs ---------------------------------------------------------------------

function cabFace(m: MaxBuilder, e: number, st: Style): void {
  const screen = windscreenFace(e);
  const front = endFace(e);
  const top = bandAt(endBands(st.livery), 2.5)[2];
  m.scope("windscreen", () => {
    for (const s of [-1, 1]) {
      const at = (g: number, r: number): UV[] => round(...(s > 0 ? [0.095 - g, 1.295 + g] : [-1.295 - g, -0.095 + g]) as [number, number], SCREEN_Y0 - g, SCREEN_Y1 + g, r);
      frame(m, st.livery.frame, screen, at(0.072, 0.11), at(0.026, 0.075), -0.003, 0.02, 0.25);
      frame(m, "rubber", screen, at(0.027, 0.076), at(-0.012, 0.05), -0.004, 0.012, 0.3);
      pane(m, "glass", screen, at(-0.008, 0.052), -0.012);
      // the wiper: its motor's cover plate, spindle, sprung arm and blade
      plate(m, top, screen, round(s * 0.78 - 0.15, s * 0.78 + 0.15, 2.45, 2.67, 0.02, 2), round(s * 0.78 - 0.144, s * 0.78 + 0.144, 2.456, 2.664, 0.016, 2), 0, 0.008, 0.004);
      for (const du of [-0.125, 0, 0.125]) for (const v of [2.475, 2.645]) bolt(m, "castSteel", screen, s * 0.78 + du, v, 0.009, 0.008);
      drum(m, "rubber", screen.at(s * 0.78, 2.6, 0), screen.at(s * 0.78, 2.6, 0.05), 0.022, 12, 0.005);
      const arm = [[0.78, 2.6, 0.045], [0.72, 2.7, 0.06], [0.5, 3.06, 0.05]].map(([u, v, d]) => screen.at(s * u!, v!, d!));
      pipe(m, "rubber", arm, 0.009, 6);
      pipe(m, "rubber", arm.map((p) => add(p, [0, 0.02, s * 0.028])), 0.004, 5);
      pipe(m, "rubber", [screen.at(s * 0.65, 2.82, 0.036), screen.at(s * 0.5, 3.06, 0.042), screen.at(s * 0.34, 3.32, 0.036)], 0.008, 6);
      const blade = screen;
      m.face("rubber", blade.at(s * 0.65, 2.82, 0.004), blade.at(s * 0.34, 3.32, 0.004), blade.at(s * 0.34, 3.32, 0.034), blade.at(s * 0.65, 2.82, 0.034), [0, 0.5, s]);
      m.face("rubber", blade.at(s * 0.65, 2.82, 0.004), blade.at(s * 0.34, 3.32, 0.004), blade.at(s * 0.34, 3.32, 0.034), blade.at(s * 0.65, 2.82, 0.034), [0, -0.5, -s]);
      // the grab rail under the screen's outer part
      pipe(m, "rail", curve([[0.96, 2.63, 0], [0.96, 2.63, 0.045], [0.99, 2.63, 0.06], [1.27, 2.63, 0.06], [1.30, 2.63, 0.045], [1.30, 2.63, 0]].map(([u, v, d]) => screen.at(s * u!, v!, d!)), 2), 0.011, 8);
    }
    pipe(m, "rail", curve([[0, 2.72, 0], [0, 2.73, 0.05], [0, 2.8, 0.065], [0, 3.36, 0.065], [0, 3.43, 0.05], [0, 3.44, 0]].map(([u, v, d]) => screen.at(u!, v!, d!)), 2), 0.011, 8);
  });
  m.scope("lamps", () => {
    // the twin headlight: a bolted plate, the rubber-edged housing, two reflectors under one glass
    plate(m, top, screen, round(-0.38, 0.38, 2.355, 2.655, 0.02, 2), round(-0.374, 0.374, 2.361, 2.649, 0.016, 2), 0, 0.008, 0.004);
    for (const u of [-0.35, 0.35]) for (const v of [2.385, 2.505, 2.625]) bolt(m, "castSteel", screen, u, v, 0.01, 0.008);
    frame(m, "rubber", screen, round(-0.30, 0.30, 2.40, 2.60, 0.06), round(-0.255, 0.255, 2.425, 2.575, 0.04), 0.005, 0.05, 0.3);
    pane(m, "shadow", screen, round(-0.26, 0.26, 2.42, 2.58, 0.045), 0.012);
    for (const s of [-1, 1]) {
      const o = screen.at(s * 0.115, 2.5, 0.014);
      lathe(m, "reflector", o, screen.n, [[0, 0.10], [0.03, 0.10], [0.034, 0.094], [0.022, 0.07], [0.008, 0.04], [0.004, 0]], 28, 50);
      lathe(m, "lampHead", o, screen.n, [[0.004, 0.05], [0.026, 0.048], [0.036, 0.03], [0.04, 0]], 20, 60);
    }
    for (const s of [-1, 1]) for (const [z, mat] of [[s * 0.85, "lampHead"], [s * 1.21, "lampRed"]] as const) {
      const o = front.at(z, 1.5, 0);
      lathe(m, "rubber", o, front.n, [[-0.005, 0.15], [0.03, 0.15], [0.044, 0.138], [0.044, 0.118], [0.022, 0.106], [0.018, 0.1]], 36, 50);
      // the ribbed lens, domed
      lathe(m, mat, o, front.n, [[0.016, 0.108], [0.028, 0.09], [0.026, 0.074], [0.036, 0.062], [0.034, 0.044], [0.042, 0.03], [0.044, 0]], 32, 25);
      for (const a of [0.8, 2.4, 3.9, 5.5]) bolt(m, "castSteel", front, z + 0.128 * Math.cos(a), 1.5 + 0.128 * Math.sin(a), 0.007, 0.044);
    }
  });
  m.scope("front handrails", () => {
    const z = e * 1.43;
    pipe(m, "rail", curve([[z - e * 0.11, 1.385, 0], [z - e * 0.09, 1.385, 0.05], [z - e * 0.02, 1.385, 0.06], [z, 1.42, 0.06], [z, 2.19, 0.06], [z - e * 0.02, 2.225, 0.06], [z - e * 0.09, 2.225, 0.05], [z - e * 0.11, 2.225, 0]].map(([u, v, d]) => front.at(u!, v!, d!)), 3), 0.013, 10);
  });
  frontMarkings(m, e, st);
}

function buffersAndCoupling(m: MaxBuilder, e: number, st: Style): void {
  const skirt = bandAt(endBands(st.livery), 1.0)[2];
  const paint = bandAt(endBands(st.livery), 1.3)[2];
  const X = frontX(1);
  const beam: Surface = { at: (u, v, d) => [e * (X + d), v, u], n: [e, 0, 0] };
  const along: Vec3 = [e, 0, 0];
  m.scope("ledge", () => {
    // the folded step across the face, its corners cut, on brackets
    const ring: UV[] = [[X - 0.03, -1.36], [8.0, -1.36], [8.08, -1.26], [8.08, 1.26], [8.0, 1.36], [X - 0.03, 1.36]];
    cutout(m, paint, ring, tess(ring), ([x, z], k) => [e * x, k ? 1.322 : 1.304, z]);
    bar3(m, paint, e * 8.062, e * 8.08, 1.262, 1.304, -1.24, 1.24);
    for (const z of [-1.15, -0.4, 0.4, 1.15]) cutout(m, skirt, [[X, 1.12], [8.06, 1.304], [X, 1.304]], [0, 1, 2], ([x, y], k) => [e * x, y, z + (k ? 0.006 : -0.006)]);
    // the tread's raised bars
    for (let i = 0; i < 16; i++) bar3(m, "steel", e * 7.9, e * 8.05, 1.322, 1.328, -1.2 + i * 0.16, -1.2 + i * 0.16 + 0.012);
  });
  m.scope("buffers", () => {
    for (const z of [-0.875, 0.875]) {
      plate(m, "underframe", beam, round(z - 0.2, z + 0.2, 0.86, 1.16, 0.03, 2), round(z - 0.19, z + 0.19, 0.87, 1.15, 0.026, 2), 0, 0.03, 0.01);
      for (const du of [-0.16, 0.16]) for (const v of [0.90, 1.12]) bolt(m, "castSteel", beam, z + du, v, 0.018, 0.03);
      lathe(m, "underframe", beam.at(z, 1.0, 0.02), along, [[0, 0.155], [0.05, 0.135], [0.12, 0.125], [0.34, 0.125], [0.36, 0.135], [0.40, 0.135], [0.41, 0.125], [0.41, 0.09]], 32);
      lathe(m, "steel", beam.at(z, 1.0, 0.42), along, [[0, 0.09], [0.14, 0.09]], 28);
      lathe(m, "underframe", beam.at(z, 1.0, 0.5), along, [[0, 0.09], [0.0, 0.10], [0.035, 0.17]], 28);
      // the head: a slightly domed plate, rounded and bevelled, with a back
      const head: Surface = { at: (u, v, d) => [e * (HALF + 0.43 + d), v, u], n: [e, 0, 0] };
      const outer = round(z - 0.35, z + 0.35, 0.80, 1.20, 0.07, 6);
      const ring = (k: number): UV[] => outer.map(([u, v]) => [z + (u - z) * k, 1 + (v - 1) * k]);
      m.smooth(35, () => {
        for (const [a, b, da, db] of [[1, 1, 0, 0.045], [1, 0.97, 0.045, 0.057], [0.97, 0.55, 0.057, 0.07]] as const) outer.forEach((_, i) => {
          const j = (i + 1) % outer.length;
          const [p, q] = [ring(a), ring(b)];
          const out: Vec3 = [e * (a === b ? 0 : 1), a === b ? p[i]![1] - 1 : 0, a === b ? p[i]![0] - z : 0];
          m.face("underframe", head.at(...p[i]!, da), head.at(...p[j]!, da), head.at(...q[j]!, db), head.at(...q[i]!, db), out);
        });
        pane(m, "underframe", head, ring(0.55), 0.07);
      });
      pane(m, "underframe", lift(head, 0, true), outer, 0);
    }
  });
  m.scope("coupling", () => {
    lathe(m, "shadow", beam.at(0, 1.02, 0.004), along, [[0, 0.17], [0, 0]], 28);
    lathe(m, skirt, beam.at(0, 1.02, 0), along, [[0, 0.2], [0.014, 0.195], [0.014, 0.172], [0, 0.168]], 28);
    drum(m, "castSteel", beam.at(0, 1.02, -0.05), beam.at(0, 1.02, 0.12), 0.06, 16, 0.01);
    // the draw hook, seen from the side
    const hook: UV[] = [[0.1, 0.97], [0.26, 0.955], [0.36, 0.92], [0.43, 0.94], [0.47, 1.0], [0.465, 1.07], [0.43, 1.125], [0.385, 1.14], [0.40, 1.09], [0.405, 1.04], [0.38, 1.01], [0.34, 1.02], [0.315, 1.06], [0.27, 1.075], [0.1, 1.07]];
    cutout(m, "castSteel", hook, tess(hook), ([d, y], k) => [e * (X + d), y, k ? 0.03 : -0.03]);
    // the screw coupling: links, trunnions and the screw with its handle, hanging from the hook's pin
    const x = X + 0.25;
    drum(m, "castSteel", [e * x, 1.0, -0.075], [e * x, 1.0, 0.075], 0.022, 12, 0.004);
    for (const s of [-1, 1]) pipe(m, "castSteel", [[e * x, 1.0, s * 0.055], [e * (x + 0.03), 0.85, s * 0.06], [e * (x + 0.03), 0.70, s * 0.07]], 0.015, 8);
    drum(m, "castSteel", [e * (x + 0.03), 0.70, -0.11], [e * (x + 0.03), 0.70, 0.11], 0.028, 12, 0.006);
    lathe(m, "steel", [e * (x + 0.03), 0.72, 0], [0, -1, 0], Array.from({ length: 17 }, (_, i): [number, number] => [i * 0.018, i % 2 ? 0.017 : 0.022]), 10, 20);
    drum(m, "castSteel", [e * (x + 0.03), 0.45, -0.11], [e * (x + 0.03), 0.45, 0.11], 0.028, 12, 0.006);
    pipe(m, "castSteel", curve([[e * (x + 0.03), 0.45, -0.1], [e * (x + 0.02), 0.33, -0.08], [e * (x + 0.01), 0.28, 0], [e * (x + 0.02), 0.33, 0.08], [e * (x + 0.03), 0.45, 0.1]], 3), 0.015, 8);
    pipe(m, "castSteel", [[e * (x + 0.03), 0.58, 0], [e * (x + 0.05), 0.57, -0.17]], 0.01, 6);
  });
  m.scope("hoses", () => {
    for (const s of [-1, 1]) for (const [d, mat] of [[0.30, "hosePaintRed"], [0.44, "hoseYellow"]] as const) {
      const z = s * d;
      // the cock: flange, body, handle; then the hose in its loop to the parked head
      lathe(m, mat, beam.at(z, 1.03, 0), along, [[0, 0.034], [0.012, 0.034], [0.012, 0.022], [0.07, 0.022], [0.08, 0.03], [0.11, 0.03], [0.115, 0]], 14);
      bar3(m, mat, e * (X + 0.075), e * (X + 0.09), 1.05, 1.17, z - 0.01, z + 0.01, 0.003);
      drum(m, mat, [e * (X + 0.095), 1.03, z], [e * (X + 0.12), 0.955, z], 0.024, 12, 0.004);
      pipe(m, "rubber", curve([[e * (X + 0.12), 0.96, z], [e * (X + 0.17), 0.80, z + s * 0.01], [e * (X + 0.17), 0.60, z], [e * (X + 0.11), 0.49, z - s * 0.05], [e * (X + 0.05), 0.54, z - s * 0.12]], 3), 0.021, 10);
      drum(m, mat, [e * (X + 0.055), 0.535, z - s * 0.115], [e * (X + 0.02), 0.60, z - s * 0.16], 0.027, 12, 0.005);
      for (const y of [0.93]) drum(m, "steel", [e * (X + 0.124), y, z], [e * (X + 0.13), y - 0.025, z], 0.026, 12);
    }
    // the jumper cable from its socket at the corner, looped back to the parking socket
    const z = -e * 1.34;
    bar3(m, "underframe", e * X, e * (X + 0.1), 0.96, 1.14, z - 0.055, z + 0.055, 0.012);
    lathe(m, "hosePaintRed", [e * (X + 0.05), 0.97, z], [0, -1, 0], [[0, 0.04], [0.12, 0.034], [0.14, 0.028], [0.14, 0]], 16);
    pipe(m, "rubber", curve([[e * (X + 0.05), 0.85, z], [e * (X + 0.09), 0.62, z], [e * (X + 0.14), 0.40, z + e * 0.05], [e * (X + 0.15), 0.31, z + e * 0.18], [e * (X + 0.14), 0.42, z + e * 0.31], [e * (X + 0.12), 0.66, z + e * 0.36]], 4), 0.024, 12);
    drum(m, "hosePaintRed", [e * (X + 0.12), 0.65, z + e * 0.36], [e * (X + 0.09), 0.78, z + e * 0.34], 0.032, 14, 0.006);
  });
  m.scope("track clearers", () => {
    for (const s of [-1, 1]) {
      // the plate, its lower outer corner cut, with its long adjusting slots and bolts
      const ring: UV[] = [[0.40, 0.10], [1.20, 0.10], [1.36, 0.24], [1.40, 0.30], [1.40, 0.54], [1.38, 0.56], [0.38, 0.56], [0.36, 0.54], [0.36, 0.14]];
      const lean = (y: number) => 7.86 - (0.06 * (y - 0.1)) / 0.46;
      cutout(m, "yellow", ring, tess(ring), ([u, y], k) => [e * (lean(y) + (k ? 0.012 : 0)), y, s * u]);
      const f: Surface = { at: (u, v, d) => [e * (lean(v) + 0.012 + d), v, u], n: [e, 0, 0] };
      for (const u of [0.55, 1.15]) {
        pane(m, "shadow", f, round(s * u - 0.012, s * u + 0.012, 0.18, 0.34, 0.011, 3), 0.002);
        bolt(m, "castSteel", f, s * u, 0.27, 0.02, 0.002);
        // the hanger down from the frame, and its stay
        bar3(m, "underframe", e * 7.71, e * 7.79, 0.30, 0.92, s * u - 0.045, s * u + 0.045, 0.01);
        pipe(m, "underframe", [[e * 7.76, 0.36, s * u], [e * 7.40, 0.84, s * u]], 0.018, 8);
      }
    }
    bar3(m, "yellow", e * 7.80, e * 8.04, 0.558, 0.576, e * 0.86, e * 1.46, 0.004);
    for (const u of [0.95, 1.35]) cutout(m, "yellow", [[7.8, 0.44], [8.0, 0.558], [7.8, 0.558]], [0, 1, 2], ([x, y], k) => [e * x, y, e * (u + (k ? 0.006 : -0.006))]);
    for (let i = 0; i < 9; i++) bar3(m, "hoseYellow", e * 7.84, e * 8.02, 0.576, 0.582, e * (0.9 + i * 0.065), e * (0.912 + i * 0.065));
  });
}

function cabSide(m: MaxBuilder, e: number, s: number, st: Style): void {
  const f = sideWall(s);
  const l = st.livery;
  const xs = (a: number, b: number) => ex(e, a, b);
  m.scope("side window", () => {
    frame(m, "rubber", f, windowRing(e, 0.03), windowRing(e, -0.012), -0.004, 0.014, 0.3);
    pane(m, "glass", f, windowRing(e, -0.008), -0.008);
  });
  m.scope("door", () => {
    // the leaf 35 mm inside the wall, its window open, its foothold a pocket
    recess(m, "rubber", f, ...xs(DOOR_X0, DOOR_X1), DOOR.y0, DOOR.y1, 0.035, true);
    const leaf = lift(f, -0.034);
    const [g0, g1, v0, v1] = DOOR.glass;
    const vs = rows(l, DOOR.y0, DOOR.y1, [STEP_HOLES[0][0], STEP_HOLES[0][1], v0, v1]);
    const us = [DOOR_X0, HOLE[0], g0, HOLE[1], g1, DOOR_X1].filter((u, i, a) => i === 0 || u - a[i - 1]! > 1e-6);
    wall(m, leaf, us.map((u) => e * u), vs, (c, v) => {
      const u = (us[c]! + us[c + 1]!) / 2;
      if (u > g0 && u < g1 && v > v0 && v < v1) return null;
      if (u > HOLE[0] && u < HOLE[1] && v > STEP_HOLES[0][0] && v < STEP_HOLES[0][1]) return null;
      return bandAt(doorBands(l), v)[2];
    });
    recess(m, "shadow", leaf, ...xs(...HOLE), ...STEP_HOLES[0], 0.12);
    for (const [y0, y1, d] of [[...STEP_HOLES[0], -0.034], [...STEP_HOLES[1], 0]] as const) {
      const at = lift(f, d);
      const [a, b] = xs(...HOLE);
      frame(m, d ? bandAt(doorBands(l), 1.43)[2] : bandAt(sideBands(l, 6.5), 1.08)[2], at, round(a - 0.02, b + 0.02, y0 - 0.02, y1 + 0.02, 0.035, 3), round(a + 0.004, b - 0.004, y0 + 0.004, y1 - 0.004, 0.025, 3), -0.002, 0.008);
      bar3(m, "hoseYellow", a + 0.02, b - 0.02, y0, y0 + 0.018, s * (HW + d - 0.1), s * (HW + d + 0.01), 0.004);
    }
    const [a, b] = xs(g0, g1);
    frame(m, "rubber", leaf, round(a - 0.028, b + 0.028, v0 - 0.028, v1 + 0.028, 0.03, 3), round(a + 0.01, b - 0.01, v0 + 0.01, v1 - 0.01, 0.015, 3), -0.003, 0.012);
    pane(m, "glass", leaf, round(a + 0.005, b - 0.005, v0 + 0.005, v1 - 0.005, 0.02, 3), -0.008);
    // hinges on the front edge; handle, lock plate and keyhole at the other
    for (const y of [1.65, 2.4, 3.15]) drum(m, "castSteel", [e * (DOOR_X1 - 0.012), y - 0.05, s * (HW - 0.018)], [e * (DOOR_X1 - 0.012), y + 0.05, s * (HW - 0.018)], 0.013, 10, 0.003);
    const hx = e * (DOOR_X0 + 0.07);
    plate(m, "steel", leaf, round(hx - 0.022, hx + 0.022, 1.90, 2.12, 0.012, 3), round(hx - 0.018, hx + 0.018, 1.904, 2.116, 0.009, 3), 0, 0.006, 0.003);
    pipe(m, "steel", curve([leaf.at(hx, 2.07, 0), leaf.at(hx, 2.07, 0.035), leaf.at(hx + e * 0.03, 2.068, 0.045), leaf.at(hx + e * 0.12, 2.06, 0.045)], 3), 0.009, 8);
    lathe(m, "castSteel", leaf.at(hx, 1.95, 0.006), f.n, [[0, 0.012], [0.004, 0.012], [0.004, 0]], 12);
    // the kick plate's seam
    m.face("shadow", leaf.at(e * (DOOR_X0 + 0.02), 1.625, 0.002), leaf.at(e * (DOOR_X1 - 0.02), 1.625, 0.002), leaf.at(e * (DOOR_X1 - 0.02), 1.631, 0.002), leaf.at(e * (DOOR_X0 + 0.02), 1.631, 0.002), f.n);
  });
  cabNumber(m, e, s);
  m.scope("handrails", () => {
    for (const x of [DOOR_X0 - 0.05, DOOR_X1 + 0.05]) {
      const P = (y: number, d: number) => f.at(e * x, y, d);
      pipe(m, "rail", curve([P(1.36, 0), P(1.37, 0.045), P(1.44, 0.058), P(3.30, 0.058), P(3.37, 0.045), P(3.38, 0)], 3), 0.014, 10);
      for (const y of [1.36, 3.38]) lathe(m, "rail", P(y, 0), f.n, [[0, 0.026], [0.006, 0.024], [0.006, 0.012]], 12);
    }
    // the driver's mirror, folded against the window's edge
    const [a, b] = xs(DOOR_X1 + 0.09, DOOR_X1 + 0.22);
    const paint = bandAt(sideBands(l, 7.1), 3)[2];
    plate(m, paint, lift(f, 0.03), round(a, b, 2.72, 3.20, 0.02, 3), round(a + 0.008, b - 0.008, 2.728, 3.192, 0.015, 3), 0, 0.02, 0.006);
    pane(m, "reflector", lift(f, 0.03, true), round(a, b, 2.72, 3.20, 0.02, 3), 0);
    for (const y of [2.76, 3.16]) pipe(m, "rail", [f.at(e * (DOOR_X1 + 0.052), y, 0.03), f.at(e * (DOOR_X1 + 0.12), y, 0.036)], 0.009, 8);
  });
  m.scope("steps", () => {
    const [x0, x1] = [6.40, 6.84];
    for (const x of [x0, x1]) {
      bar3(m, "underframe", e * (x - 0.018), e * (x + 0.018), 0.36, 0.90, s * (HW - 0.10), s * (HW - 0.055), 0.006);
      pipe(m, "underframe", [[e * x, 0.45, s * (HW - 0.09)], [e * x, 0.80, s * (HW - 0.42)]], 0.014, 8);
    }
    for (const y of [0.42, 0.67]) {
      // an open grating: two bearers, cross bars and the yellow nosing
      bar3(m, "hoseYellow", e * (x0 + 0.018), e * (x1 - 0.018), y - 0.004, y + 0.036, s * (HW - 0.065), s * (HW - 0.045), 0.004);
      bar3(m, "steel", e * (x0 + 0.018), e * (x1 - 0.018), y, y + 0.03, s * (HW - 0.25), s * (HW - 0.238));
      for (let i = 0; i < 9; i++) bar3(m, "steel", e * (x0 + 0.05 + i * 0.0425), e * (x0 + 0.056 + i * 0.0425), y + 0.004, y + 0.03, s * (HW - 0.24), s * (HW - 0.064));
    }
  });
}

/** The driver's cab behind the glass: lining, desk with its instruments, two seats, the rear bulkhead. */
function cabRoom(m: MaxBuilder, e: number): void {
  const back = CAB_X + 0.10;
  const floor = 1.55;
  const ceiling = 3.46;
  const I = 0.05; // the lining's distance inside the shell
  for (const s of [-1, 1]) {
    // the side lining with the door's and the window's openings
    const f = lift(sideWall(s), -I, true);
    const vs = [floor, DOOR.glass[2], Y_WINDOW1, ceiling];
    const us: Cut[] = [back, DOOR.glass[0], DOOR.glass[1], WINDOW_X0, windowFront(0), 7.72].map((c): Cut => (typeof c === "number" ? e * c : (v) => e * c(v)));
    wall(m, f, us, vs, (c, v) => ((c === 1 || c === 3) && v > vs[1]! && v < vs[2]! ? null : "lining"));
  }
  const inside = lift(windscreenFace(e), -I, true);
  wall(m, inside, [-1.42, -1.295, -0.095, 0.095, 1.295, 1.42], [Y_NOSE, SCREEN_Y0, SCREEN_Y1, ceiling + 0.02], (c, v) => ((c === 1 || c === 3) && v > SCREEN_Y0 && v < SCREEN_Y1 ? null : "lining"));
  m.facets("cabFloor", ([[back, -1.42], [7.8, -1.42], [7.8, 1.42], [back, -1.42], [7.8, 1.42], [back, 1.42]] as const).map(([x, z]): Vec3 => [e * x, floor, z]), [0, 1, 0]);
  m.facets("lining", ([[back, -1.42], [7.72, -1.42], [7.72, 1.42], [back, -1.42], [7.72, 1.42], [back, 1.42]] as const).map(([x, z]): Vec3 => [e * x, ceiling, z]), [0, -1, 0]);
  const bulkhead: Surface = { at: (u, v, d) => [e * (back + d), v, u], n: [e, 0, 0] };
  pane(m, "lining", bulkhead, [[-1.42, floor], [1.42, floor], [1.42, ceiling], [-1.42, ceiling]], 0);
  // the machine room's door and the cabinets either side of it
  plate(m, "desk", bulkhead, round(-0.33, 0.33, floor + 0.02, 3.34, 0.03, 2), round(-0.32, 0.32, floor + 0.03, 3.33, 0.024, 2), 0, 0.03, 0.01);
  drum(m, "steel", bulkhead.at(0.26, 2.45, 0.03), bulkhead.at(0.26, 2.45, 0.09), 0.012, 10);
  for (const s of [-1, 1]) {
    plate(m, "desk", bulkhead, round(s * 0.9 - 0.4, s * 0.9 + 0.4, floor, 3.1, 0.02, 2), round(s * 0.9 - 0.39, s * 0.9 + 0.39, floor + 0.01, 3.09, 0.016, 2), 0, 0.22, 0.01);
    pane(m, "shadow", bulkhead, [[s * 0.9 - 0.003, floor + 0.05], [s * 0.9 + 0.003, floor + 0.05], [s * 0.9 + 0.003, 3.05], [s * 0.9 - 0.003, 3.05]], 0.222);
  }
  // the desk across the front, its instrument panel tilted to the driver on the right
  const desk: UV[] = [[7.78, floor], [7.45, floor], [7.36, 2.36], [7.18, 2.42], [7.18, 2.46], [7.42, 2.50], [7.52, 2.70], [7.70, 2.72], [7.79, 2.40]];
  cutout(m, "desk", desk, tess(desk), ([x, y], k) => [e * x, y, k ? 1.40 : -1.40]);
  const panelN: Vec3 = [-e * 0.8944, 0.4472, 0];
  const panel: Surface = { at: (u, v, d) => [e * (7.42 + 0.1 * v) + panelN[0] * d, 2.50 + 0.2 * v + panelN[1] * d, u], n: panelN };
  for (const [z, r] of [[0.42, 0.075], [0.62, 0.075], [0.80, 0.055], [0.95, 0.055], [1.10, 0.055], [-0.7, 0.055]] as const) {
    const o = panel.at(e * z, 0.5, 0);
    lathe(m, "shadow", o, panelN, [[0, r], [0.016, r], [0.016, r * 0.86], [0.008, r * 0.84]], 20);
    lathe(m, "dial", o, panelN, [[0.008, r * 0.86], [0.008, 0]], 20);
    pane(m, "lampRed", panel, [[e * z - 0.003, 0.5], [e * z + 0.003, 0.5], [e * z + r * 0.5, 0.5 + r * 2.4], [e * z + r * 0.5 - 0.003, 0.5 + r * 2.4]], 0.011);
  }
  for (let i = 0; i < 10; i++) drum(m, i % 3 ? "shadow" : "lampRed", [e * 7.30, 2.475, e * (0.35 + i * 0.05)], [e * 7.30, 2.505, e * (0.35 + i * 0.05)], 0.012, 8, 0.004);
  // the controller's wheel and the brake valve's handle
  lathe(m, "shadow", [e * 7.27, 2.46, e * 0.98], [0, 1, 0], [[0, 0.03], [0.09, 0.025], [0.09, 0]], 12);
  pipe(m, "shadow", Array.from({ length: 25 }, (_, i): Vec3 => { const a = (i / 24) * Math.PI * 2; return [e * 7.27 + 0.12 * Math.cos(a), 2.55, e * 0.98 + 0.12 * Math.sin(a)]; }), 0.011, 8);
  for (const a of [0, 1, 2]) pipe(m, "shadow", [[e * 7.27, 2.545, e * 0.98], [e * 7.27 + 0.12 * Math.cos(a * 2.094), 2.55, e * 0.98 + 0.12 * Math.sin(a * 2.094)]], 0.008, 6);
  pipe(m, "steel", [[e * 7.27, 2.46, e * 1.24], [e * 7.27, 2.56, e * 1.24], [e * 7.17, 2.60, e * 1.24]], 0.012, 8);
  // two seats
  for (const s of [-1, 1]) {
    const [x, z] = [6.72, s * 0.72];
    const cushion = (y0: number, y1: number, a: number, b: number, w: number) => {
      const f: Surface = { at: (u, v, d) => [e * u, y0 + (y1 - y0) * d, z + v], n: [0, 1, 0] };
      plate(m, "seat", f, round(a, b, -w, w, 0.07, 4), round(a + 0.03, b - 0.03, -w + 0.03, w - 0.03, 0.05, 4), 0, 1, 0.35);
      pane(m, "shadow", { ...f, n: [0, -1, 0] }, round(a, b, -w, w, 0.07, 4), 0);
    };
    lathe(m, "shadow", [e * x, floor, z], [0, 1, 0], [[0, 0.17], [0.03, 0.16], [0.05, 0.04], [0.42, 0.04]], 16);
    cushion(1.97, 2.10, x - 0.24, x + 0.24, 0.25);
    const rest: Surface = { at: (u, v, d) => [e * (x - 0.17 - 0.12 * (v - 2.1) + d), v, z + u], n: [e, 0, 0] };
    plate(m, "seat", rest, round(-0.24, 0.24, 2.12, 2.80, 0.09, 4), round(-0.20, 0.20, 2.16, 2.76, 0.07, 4), -0.05, 0.05, 0.04);
    pane(m, "shadow", lift(rest, -0.05, true), round(-0.24, 0.24, 2.12, 2.80, 0.09, 4), 0);
  }
}

function cabRoof(m: MaxBuilder, e: number): void {
  m.scope("roof box", () => {
    const [a, b] = CAB_HOOD;
    const top = Y_CAB_HOOD;
    // a riveted hood, its front face open behind two grilles
    const face: Surface = { at: (u, v, d) => [e * (b + d), v, u], n: [e, 0, 0] };
    const y0 = rampY(b) - 0.03;
    const [g0, g1] = [rampY(b) + 0.045, top - 0.04];
    wall(m, face, [-0.62, -0.57, -0.03, 0.03, 0.57, 0.62], [y0, g0, g1, top - 0.02], (c, v) => ((c === 1 || c === 3) && v > g0 && v < g1 ? null : "roof"));
    for (const s of [-1, 1]) {
      m.face("roof", [e * a, y0, s * 0.62], [e * b, y0, s * 0.62], [e * b, top - 0.02, s * 0.62], [e * a, top - 0.02, s * 0.62], [0, 0, s]);
      m.face("roof", [e * a, top - 0.02, s * 0.62], [e * b, top - 0.02, s * 0.62], [e * (b - 0.02), top, s * 0.60], [e * (a + 0.02), top, s * 0.60], [0, 1, s]);
      m.face("roof", [e * (s > 0 ? b : a), top - 0.02, -0.62], [e * (s > 0 ? b : a), top - 0.02, 0.62], [e * (s > 0 ? b - 0.02 : a + 0.02), top, 0.60], [e * (s > 0 ? b - 0.02 : a + 0.02), top, -0.60], [e * s, 1, 0]);
      const [z0, z1] = s > 0 ? [0.03, 0.57] : [-0.57, -0.03];
      recess(m, "shadow", face, z0, z1, g0, g1, 0.12);
      for (let i = 0; i < 6; i++) {
        const y = g0 + 0.012 + i * 0.05;
        cutout(m, "slat", [[-0.055, y + 0.034], [-0.05, y + 0.038], [0.004, y + 0.006], [0, y]], [0, 1, 2, 0, 2, 3], ([d, v], k) => [e * (b + d), v, k ? z1 : z0]);
      }
      for (let i = 1; i < 6; i++) bar3(m, "slat", e * (b - 0.004), e * (b + 0.004), g0, g1, z0 + i * 0.09 - 0.003, z0 + i * 0.09 + 0.003);
      const side: Surface = { at: (u, v, d) => [u, v, s * (0.62 + d)], n: [0, 0, s] };
      for (const u of [0.05, 0.38, 0.71]) bolt(m, "castSteel", side, e * (a + u), top - 0.06, 0.01);
    }
    m.face("roof", [e * a, y0, -0.62], [e * a, y0, 0.62], [e * a, top - 0.02, 0.62], [e * a, top - 0.02, -0.62], [-e, 0, 0]);
    m.face("roof", [e * (a + 0.02), top, -0.6], [e * (b - 0.02), top, -0.6], [e * (b - 0.02), top, 0.6], [e * (a + 0.02), top, 0.6], [0, 1, 0]);
  });
  m.scope("horns", () => {
    for (const d of [0.40, 0.58]) {
      const z = -e * d;
      const y = Y_ROOF + 0.15;
      bar3(m, "underframe", e * 5.70, e * 5.78, Y_ROOF - 0.005, y - 0.02, z - 0.03, z + 0.03, 0.008);
      lathe(m, "castSteel", [e * 5.52, y, z], [e, 0, 0], [[0, 0], [0, 0.045], [0.03, 0.05], [0.06, 0.045], [0.065, 0.02], [0.22, 0.03], [0.32, 0.05], [0.37, 0.082], [0.365, 0.076], [0.31, 0.04], [0.24, 0]], 24, 45);
      pipe(m, "copper", curve([[e * 5.53, y - 0.02, z], [e * 5.47, y - 0.09, z], [e * 5.40, Y_ROOF + 0.02, z]], 3), 0.008, 6);
    }
  });
  m.scope("aerial", () => {
    // the radio's post beside the hood
    const z = e * 0.84;
    lathe(m, "underframe", [e * 6.05, Y_ROOF - 0.035, z], [0, 1, 0], [[0, 0.05], [0.05, 0.045], [0.06, 0.02], [0.26, 0.016], [0.27, 0.026], [0.36, 0.022], [0.375, 0]], 14);
  });
}

// --- the roof ----------------------------------------------------------------------

/** A brown porcelain insulator from y0 to y1 with `sheds` skirts, between steel caps. */
function insulator(m: MaxBuilder, x: number, z: number, y0: number, y1: number, sheds: number, r = 0.08): void {
  const h = y1 - y0;
  lathe(m, "castSteel", [x, y0, z], [0, 1, 0], [[0, r * 0.95], [0.012, r * 0.95], [0.02, r * 0.55]], 14);
  const profile: Array<[number, number]> = [[0.018, r * 0.5]];
  const pitch = (h - 0.05) / sheds;
  for (let i = 0; i < sheds; i++) {
    const t = 0.02 + i * pitch;
    profile.push([t + pitch * 0.25, r * 0.55], [t + pitch * 0.35, r], [t + pitch * 0.85, r * 0.55]);
  }
  lathe(m, "insulator", [x, y0, z], [0, 1, 0], [...profile, [h - 0.02, r * 0.5]], 14, 50);
  lathe(m, "castSteel", [x, y0, z], [0, 1, 0], [[h - 0.024, r * 0.62], [h - 0.004, r * 0.62], [h, r * 0.5], [h, 0]], 14);
}

function roof(m: MaxBuilder, st: Style): void {
  roofShell(m);
  m.scope("gutters", () => {
    for (const s of [-1, 1]) {
      const sec = (x: number): Vec3[] => ([[HW - 0.005, Y_GUTTER - 0.03], [HW + 0.022, Y_GUTTER - 0.026], [HW + 0.026, Y_GUTTER + 0.008], [HW + 0.018, Y_GUTTER + 0.008], [HW + 0.004, Y_GUTTER - 0.012]] as const).map(([z, y]) => [x, y, s * z]);
      const [a, b] = [sec(-7.52), sec(7.52)];
      for (let i = 0; i + 1 < a.length; i++) m.face("roof", a[i]!, b[i]!, b[i + 1]!, a[i + 1]!, i === 0 ? [0, -1, 0] : i === 1 ? [0, 0, s] : i === 2 ? [0, 1, 0] : [0, 1, -s]);
    }
  });
  m.scope("roof panels", () => {
    for (const s of [-1, 1]) {
      const f = roofSlope(s);
      if (st.livery.roofPanels === "covers") for (const [a, b] of ROOF_COVERS) {
        // v runs over the slope's 0.73 m, so a round corner is squeezed there
        const ring = (g: number): UV[] => round(a - g, b + g, (0.14 * 0.73) - g, 0.58 * 0.73 + g, 0.07 + g).map(([u, v]): UV => [u, v / 0.73]);
        frame(m, "roofSeam", f, ring(0.012), ring(-0.014), -0.003, 0.012);
        plate(m, "hatch", f, ring(-0.016), ring(-0.03), 0, 0.016, 0.01);
      }
      else for (const [a, b] of [[-5.5, -2.15], [2.1, 5.5]] as const) for (const v of [0.24, 0.42, 0.6]) bead(m, "roof", { at: (u, w, d) => f.at(u, v + (w - v) / 0.73, d), n: f.n }, a, b, v);
      // the panel joints across the slope, with their screws
      for (const u of [-5.7, -3.8, 3.8, 5.7]) {
        m.face("roofSeam", f.at(u - 0.006, 0.02, 0.002), f.at(u + 0.006, 0.02, 0.002), f.at(u + 0.006, 0.99, 0.002), f.at(u - 0.006, 0.99, 0.002), f.n);
        for (const v of [0.1, 0.5, 0.9]) bolt(m, "castSteel", f, u + 0.04, v, 0.008);
      }
    }
    // the removable roof sections' joints on the flat, and the walkway mats
    for (const x of [-5.4, -3.0, 3.0, 5.4]) bar3(m, "roofSeam", x - 0.02, x + 0.02, Y_ROOF - 0.005, Y_ROOF + 0.012, -ROOF_HW + 0.06, ROOF_HW - 0.06, 0.005);
    for (const e of [-1, 1]) for (const x of [2.45, 3.45, 5.05]) for (const z of [-0.8, 0.8]) lathe(m, "castSteel", [e * x, Y_ROOF, z], [0, 1, 0], [[0, 0.03], [0.02, 0.03], [0.03, 0.02], [0.03, 0]], 10);
  });
  m.scope("cooler box", () => {
    const [fz, fy] = COOLER_FOOT;
    const [tz, ty] = COOLER_TOP;
    const [x0, x1] = [COOLER_X0, COOLER_X1];
    const P = (x: number, z: number, y: number): Vec3 => [x, y, z];
    m.face("roof", P(x0, -tz + 0.07, Y_COOLER), P(x1, -tz + 0.07, Y_COOLER), P(x1, tz - 0.07, Y_COOLER), P(x0, tz - 0.07, Y_COOLER), [0, 1, 0]);
    for (const s of [-1, 1]) {
      const f = coolerFace(s);
      m.face("roof", P(x0, s * fz, 3.38), P(x1, s * fz, 3.38), P(x1, s * fz, fy), P(x0, s * fz, fy), [0, 0, s]);
      m.face("roof", P(x0, s * (HW - 0.01), 3.38), P(x1, s * (HW - 0.01), 3.38), P(x1, s * fz, 3.38), P(x0, s * fz, 3.38), [0, -1, 0]);
      m.face("roof", P(x0, s * tz, ty), P(x1, s * tz, ty), P(x1, s * (tz - 0.07), Y_COOLER), P(x0, s * (tz - 0.07), Y_COOLER), [0, 1, s]);
      const us = [x0, ...COOLER_BAYS.flat(), x1];
      wall(m, f, us, [0, 0.12, 0.94, 1], (c, v) => (c % 2 === 1 && v > 0.12 && v < 0.94 ? null : "roof"));
      for (const [a, b] of COOLER_BAYS) {
        recess(m, "shadow", f, a, b, 0.12, 0.94, 0.07);
        const g = (d: number): UV[] => round(a - d, b + d, 0.12 - d / 0.85, 0.94 + d / 0.85, 0.012, 1);
        frame(m, "steel", f, g(0.028), g(0), 0, 0.012);
        // seven blades, each a folded strip hanging outward
        for (let i = 0; i < 7; i++) {
          const v = 0.15 + i * 0.112;
          m.face("slat", f.at(a, v + 0.085, -0.055), f.at(b, v + 0.085, -0.055), f.at(b, v, 0.004), f.at(a, v, 0.004), f.n);
          m.face("slat", f.at(a, v, 0.004), f.at(b, v, 0.004), f.at(b, v - 0.014, 0.001), f.at(a, v - 0.014, 0.001), f.n);
          m.face("slat", f.at(a, v + 0.078, -0.058), f.at(b, v + 0.078, -0.058), f.at(b, v - 0.014, 0.001), f.at(a, v - 0.014, 0.001), [-f.n[0], -f.n[1], -f.n[2]]);
        }
        for (const u of [a + (b - a) / 3, b - (b - a) / 3]) m.face("steel", f.at(u - 0.006, 0.12, 0.006), f.at(u + 0.006, 0.12, 0.006), f.at(u + 0.006, 0.94, 0.006), f.at(u - 0.006, 0.94, 0.006), f.n);
      }
      for (const u of [x0 + 0.05, -0.055, x1 - 0.06]) for (const v of [0.08, 0.5, 0.96]) bolt(m, "castSteel", f, u, v, 0.012);
    }
    for (const [x, d] of [[x0, -1], [x1, 1]] as const) {
      const ring: UV[] = [[-fz, 3.38], [fz, 3.38], [fz, fy], [tz, ty], [tz - 0.07, Y_COOLER], [-tz + 0.07, Y_COOLER], [-tz, ty], [-fz, fy]];
      m.facets("roof", ring.slice(1, -1).flatMap((p, i) => [P(x, ...ring[0]!), P(x, ...p), P(x, ...ring[i + 2]!)]), [d, 0, 0]);
    }
    // the fan hatches on its top
    for (const x of [-1.1, 1.0]) {
      lathe(m, "roof", [x, Y_COOLER - 0.002, 0.42], [0, 1, 0], [[0, 0.36], [0.018, 0.35], [0.022, 0.33], [0.022, 0]], 32);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; lathe(m, "castSteel", [x + 0.31 * Math.cos(a), Y_COOLER + 0.02, 0.42 + 0.31 * Math.sin(a)], [0, 1, 0], [[0, 0.012], [0.008, 0.01], [0.008, 0]], 6); }
    }
  });
}

/** One single-arm pantograph at `lift`, on cd163's own linkage (pantographKnee): every arm a tube of fixed length. */
function pantographAt(m: MaxBuilder, xc: number, h: number, lift: number): void {
  const y = PANTO_Y;
  const P = "pantograph";
  m.scope("insulators", () => {
    for (const dx of [-0.55, 0.55]) for (const z of [-0.48, 0.48]) insulator(m, xc + dx, z, Y_ROOF - 0.005, y, 3, 0.075);
  });
  m.scope("base", () => {
    for (const z of [-0.48, 0.48]) bar3(m, P, xc - 0.72, xc + 0.72, y, y + 0.06, z - 0.03, z + 0.03, 0.012);
    for (const dx of [-0.64, 0, 0.64]) bar3(m, P, xc + dx - 0.03, xc + dx + 0.03, y + 0.004, y + 0.056, -0.45, 0.45, 0.012);
    // the raising springs either side and the drive's cylinder between them
    for (const z of [-0.2, 0.2]) {
      const x0 = xc + h * 0.42;
      lathe(m, "spring", [x0, y + 0.13, z], [-h, 0, 0], Array.from({ length: 17 }, (_, i): [number, number] => [i * 0.040625, i % 2 ? 0.034 : 0.026]), 12, 20);
      drum(m, P, [x0 - h * 0.65, y + 0.13, z], [x0 - h * 0.78, y + 0.13, z], 0.012, 8);
    }
    drum(m, P, [xc + h * 0.40, y + 0.11, 0], [xc - h * 0.12, y + 0.11, 0], 0.062, 20, 0.012);
    drum(m, "steel", [xc - h * 0.10, y + 0.11, 0], [xc - h * 0.30, y + 0.11, 0], 0.02, 12);
    for (const dx of [-0.05, 0.33]) bar3(m, P, xc + h * dx - 0.03, xc + h * dx + 0.03, y + 0.03, y + 0.09, -0.08, 0.08, 0.01);
  });
  const xh = xc + h * 0.55;
  const { kx, ky, headY, hx } = pantographKnee(xc, h, lift);
  m.scope("arms", () => {
    for (const s of [-1, 1]) {
      bar3(m, P, xh - 0.045, xh + 0.045, y + 0.03, y + 0.15, s * 0.36, s * 0.42, 0.012);
      lathe(m, P, [xh, y + 0.11, s * 0.42], [0, 0, s], [[0, 0.05], [0.02, 0.05], [0.028, 0.04], [0.028, 0]], 16);
    }
    drum(m, P, [xh, y + 0.11, -0.4], [xh, y + 0.11, 0.4], 0.036, 16);
    const hinge: Vec3 = [xh, y + 0.11, 0];
    const knee: Vec3 = [kx, ky, 0];
    const len = Math.hypot(kx - xh, ky - y - 0.11);
    const u: Vec3 = [(kx - xh) / len, (ky - y - 0.11) / len, 0];
    const w: Vec3 = u[0] * h < 0 ? [-u[1] * h, u[0] * h, 0].map((v) => (u[0] * h < 0 ? v : -v)) as Vec3 : [-u[1], u[0], 0];
    const on = (t: number, d: number, z = 0): Vec3 => add(add(add(hinge, u, t), w, d), [0, 0, 1], z);
    const tube = (mat: string, a: Vec3, b: Vec3, r: number, n: number) => m.smooth(50, () => m.rod(mat, a, b, r, n));
    // the lower arm: stepped from a stout foot to the knee, its steadying rod along it
    m.scope("lower arm", () => {
      tube(P, on(-0.03, 0), on(0.55, 0), 0.06, 18);
      tube(P, on(0.5, 0), knee, 0.048, 18);
      tube(P, on(0.02, 0.09, 0.09), on(len - 0.04, 0.05, 0.05), 0.013, 8);
      for (const t of [0.55, 1.1]) tube(P, on(t, -0.01), on(t, 0.085, 0.07), 0.01, 6);
    });
    for (const s of [-1, 1]) tube(P, on(0.02, 0, s * 0.26), on(0.42, 0, s * 0.03), 0.026, 10);
    drum(m, P, [kx, ky + 0.005, -0.10], [kx, ky + 0.005, 0.10], 0.055, 20, 0.01);
    for (const s of [-1, 1]) lathe(m, "steel", [kx, ky + 0.005, s * 0.10], [0, 0, s], [[0, 0.024], [0.016, 0.02], [0.016, 0]], 6, 10);
    m.scope("upper arms", () => {
      const at = (s: number, t: number): Vec3 => [kx + (hx - kx) * t, ky + 0.02 + (headY - ky - 0.02) * t, s * (0.04 + 0.28 * t)];
      for (const s of [-1, 1]) tube(P, at(s, 0), at(s, 1), 0.024, 14);
      for (const t of [0.45, 0.8]) tube(P, at(-1, t), at(1, t), 0.012, 8);
      tube(P, at(-1, 0.45), at(1, 0.8), 0.01, 6);
      tube(P, [kx, ky - 0.045, 0], [hx, headY - 0.065, 0], 0.01, 8);
    });
  });
  m.scope("head", () => {
    drum(m, P, [hx, headY, -0.36], [hx, headY, 0.36], 0.018, 12);
    for (const s of [-1, 1]) {
      // the sprung cradle under both strips
      pipe(m, P, curve([[hx - 0.17, headY + 0.03, s * 0.32], [hx - 0.09, headY - 0.02, s * 0.32], [hx, headY - 0.03, s * 0.32], [hx + 0.09, headY - 0.02, s * 0.32], [hx + 0.17, headY + 0.03, s * 0.32]], 3), 0.011, 8);
      for (const dx of [-0.12, 0.12]) spring(m, "spring", hx + dx, s * 0.32, headY - 0.03, headY + 0.03, 0.018, 0.005, 3, 6, 3);
    }
    for (const dx of [-0.12, 0.12]) {
      const x = hx + dx;
      bar3(m, P, x - 0.032, x + 0.032, headY + 0.018, headY + 0.04, -0.64, 0.64, 0.006);
      const sec: UV[] = [[x - 0.026, headY + 0.04], [x + 0.026, headY + 0.04], [x + 0.022, headY + 0.066], [x + 0.012, headY + 0.07], [x - 0.012, headY + 0.07], [x - 0.022, headY + 0.066]];
      m.sweep("carbon", "z", sec, -0.62, sec, 0.62);
      // the horns, bent down in one curve at each end
      for (const s of [-1, 1]) pipe(m, P, curve([[x, headY + 0.035, s * 0.60], [x, headY + 0.035, s * 0.68], [x, headY + 0.01, s * 0.79], [x, headY - 0.06, s * 0.88], [x, headY - 0.16, s * 0.925]], 2), 0.013, 8);
    }
    for (const s of [-1, 1]) tube2(m, [hx - 0.12, headY - 0.10, s * 0.905], [hx + 0.12, headY - 0.10, s * 0.905]);
  });
}
const tube2 = (m: MaxBuilder, a: Vec3, b: Vec3): void => m.smooth(50, () => m.rod("pantograph", a, b, 0.008, 6));

function roofEquipment(m: MaxBuilder): void {
  m.scope("pantographs", () => {
    for (const e of [-1, 1]) m.scope(e > 0 ? "front pantograph" : "rear pantograph", () => {
      if (e < 0) liftable(m, "pantograph", (mm, up) => pantographAt(mm, e * PANTO_X, -e, up));
      else pantographAt(m, e * PANTO_X, -e, 0);
    });
  });
  m.scope("high-voltage line", () => {
    const y = Y_COOLER + 0.21;
    const z = -0.62;
    for (const x of [-2.9, -2.2, 2.2, 2.9]) insulator(m, x, z, Y_ROOF - 0.005, y - 0.02, 5, 0.07);
    for (const x of [-1.2, 1.2]) insulator(m, x, z, Y_COOLER - 0.005, y - 0.02, 3, 0.07);
    for (const e of [-1, 1]) {
      const end = PANTO_X - 0.62;
      pipe(m, "copper", curve([[e * 0.3, y, z], [e * 2.0, y, z], [e * (end - 0.1), y, z], [e * end, y - 0.06, z], [e * end, PANTO_Y + 0.05, z + 0.1]], 4), 0.018, 10);
      for (const x of [1.2, 2.2, 2.9]) bar3(m, "steel", e * x - 0.03, e * x + 0.03, y - 0.026, y + 0.026, z - 0.026, z + 0.026, 0.008);
    }
    m.scope("main breaker", () => {
      bar3(m, "pantograph", -0.42, 0.42, Y_COOLER - 0.005, Y_COOLER + 0.06, z - 0.22, z + 0.22, 0.015);
      for (const x of [-0.24, 0.24]) insulator(m, x, z, Y_COOLER + 0.055, y + 0.02, 3, 0.09);
      drum(m, "insulator", [-0.36, y + 0.07, z], [0.36, y + 0.07, z], 0.06, 20, 0.02);
      for (const x of [-0.36, 0.24]) drum(m, "steel", [x, y + 0.07, z], [x + 0.12, y + 0.07, z], 0.07, 20, 0.012);
    });
    // the surge arrester and the pipes of the pantographs' air supply along the other side
    insulator(m, 2.5, -0.25, Y_ROOF - 0.005, Y_ROOF + 0.34, 6, 0.075);
    pipe(m, "copper", curve([[2.5, Y_ROOF + 0.34, -0.25], [2.55, Y_ROOF + 0.40, -0.4], [2.6, y, z]], 4), 0.01, 8);
    for (const e of [-1, 1]) {
      pipe(m, "steel", [[e * 2.05, Y_ROOF + 0.025, 0.72], [e * 3.7, Y_ROOF + 0.025, 0.72], [e * 3.75, Y_ROOF + 0.025, 0.2]], 0.014, 8);
      for (const x of [2.4, 3.0, 3.55]) bar3(m, "castSteel", e * x - 0.012, e * x + 0.012, Y_ROOF - 0.002, Y_ROOF + 0.044, 0.695, 0.745);
    }
  });
}

// --- the running gear --------------------------------------------------------------

function wheelset(m: MaxBuilder, ax: number): void {
  lathe(m, "steel", [ax, AXLE_Y, -0.92], [0, 0, 1], [[0, 0], [0, 0.07], [0.12, 0.07], [0.14, 0.095], [0.34, 0.095], [0.38, 0.085], [1.46, 0.085], [1.50, 0.095], [1.70, 0.095], [1.72, 0.07], [1.84, 0.07], [1.84, 0]], 20);
  for (const s of [-1, 1]) {
    const o: Vec3 = [ax, AXLE_Y, 0];
    // the tyre, its bright tread and its inner face; the web between the spokes is open
    const R = AXLE_Y;
    lathe(m, "steel", o, [0, 0, s], [[0.672, R - 0.004], [0.795, R - 0.004], [0.802, R - 0.012]], 40);
    lathe(m, "wheel", o, [0, 0, s], [[0.802, R - 0.012], [0.802, R - 0.08], [0.785, R - 0.13], [0.69, R - 0.13], [0.672, R - 0.004]], 40);
    lathe(m, "wheel", o, [0, 0, s], [[0.66, 0.095], [0.66, 0.15], [0.84, 0.15], [0.85, 0.135], [0.85, 0.075]], 24);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.2;
      const [c, d] = [Math.cos(a), Math.sin(a)];
      const at = (r: number, w: number, z: number): Vec3 => [ax + c * r - d * w, AXLE_Y + d * r + c * w, s * z];
      const sec = (r: number, w: number, z0: number, z1: number): Vec3[] => [at(r, -w, z0), at(r, w, z0), at(r, w * 0.5, z1), at(r, -w * 0.5, z1)];
      const [p, q] = [sec(0.14, 0.055, 0.70, 0.825), sec(R - 0.128, 0.042, 0.70, 0.78)];
      const mid = at(0.3, 0, 0.75);
      for (let k = 0; k < 4; k++) {
        const j = (k + 1) % 4;
        m.face("wheel", p[k]!, p[j]!, q[j]!, q[k]!, [0, 1, 2].map((t) => (p[k]![t]! + p[j]![t]! + q[j]![t]! + q[k]![t]!) / 4 - mid[t]!) as Vec3);
      }
    }
  }
}

function bogieGeometry(m: MaxBuilder, xb: number): void {
  for (const dx of [-HALF_BASE, HALF_BASE]) {
    const ax = xb + dx;
    const k = Math.sign(dx);
    m.scope("wheelset", () => wheelset(m, ax));
    for (const s of [-1, 1]) {
      const y = AXLE_Y;
      // the axle box, its bright cover with six bolts, the guide arms
      lathe(m, "castSteel", [ax, y, 0], [0, 0, s], [[0.86, 0.09], [0.86, 0.185], [0.88, 0.195], [1.02, 0.195], [1.045, 0.18], [1.045, 0.145]], 32);
      lathe(m, "steel", [ax, y, 0], [0, 0, s], [[1.03, 0.15], [1.09, 0.145], [1.115, 0.12], [1.125, 0.07], [1.125, 0]], 28, 40);
      const cover: Surface = { at: (u, v, d) => [u, v, s * (1.045 + d)], n: [0, 0, s] };
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; bolt(m, "castSteel", cover, ax + 0.166 * Math.cos(a), y + 0.166 * Math.sin(a), 0.013); }
      bar3(m, "bogie", ax - 0.46, ax + 0.46, y - 0.17, y - 0.11, s * 0.88, s * 1.04, 0.012);
      const arm: UV[] = [[ax - k * 0.12, y - 0.05], [ax - k * 0.12, y + 0.08], [ax - k * 0.86, y + 0.06], [ax - k * 0.86, y - 0.03]];
      cutout(m, "bogie", arm, [0, 1, 2, 0, 2, 3], ([u, v], j) => [u, v, s * (j ? 1.01 : 0.94)]);
      drum(m, "rubber", [ax - k * 0.86, y + 0.015, s * 0.92], [ax - k * 0.86, y + 0.015, s * 1.03], 0.06, 16, 0.008);
      for (const sx of [-0.32, 0.32]) {
        lathe(m, "castSteel", [ax + sx, y - 0.11, s * 0.96], [0, 1, 0], [[0, 0.1], [0.02, 0.1], [0.024, 0.05]], 16);
        spring(m, "spring", ax + sx, s * 0.96, y - 0.09, y + 0.24, 0.075, 0.017, 3, 9, 4);
        lathe(m, "castSteel", [ax + sx, y + 0.225, s * 0.96], [0, 1, 0], [[0, 0.05], [0.0, 0.1], [0.03, 0.1], [0.05, 0.07], [0.05, 0]], 16);
      }
      // the upright damper beside the box
      const zd = 1.13;
      drum(m, "castSteel", [ax + k * 0.27, y - 0.10, s * zd], [ax + k * 0.27, y + 0.10, s * zd], 0.028, 14, 0.005);
      drum(m, "underframe", [ax + k * 0.27, y + 0.03, s * zd], [ax + k * 0.27, y + 0.27, s * zd], 0.04, 16, 0.006);
      for (const v of [-0.12, 0.29]) drum(m, "castSteel", [ax + k * 0.27, y + v, s * 1.0], [ax + k * 0.27, y + v, s * (zd + 0.04)], 0.024, 10, 0.004);
      // the brake block's hanger, shoe and rigging on the wheel's inner side
      const R = AXLE_Y + 0.004;
      for (const side of [-1, 1]) {
        const a0 = side > 0 ? -0.35 : Math.PI + 0.35;
        const pts: UV[] = [];
        for (let i = 0; i <= 3; i++) { const a = a0 + side * i * 0.21; pts.push([ax + R * Math.cos(a), y + R * Math.sin(a)]); }
        for (let i = 3; i >= 0; i--) { const a = a0 + side * i * 0.21; pts.push([ax + (R + 0.06) * Math.cos(a), y + (R + 0.06) * Math.sin(a)]); }
        const tris: number[] = [];
        for (let i = 0; i < 3; i++) tris.push(i, i + 1, 6 - i, i, 6 - i, 7 - i);
        cutout(m, "carbon", pts, tris, ([u, v], j) => [u, v, s * (j ? 0.79 : 0.69)]);
        const bx = ax + side * (R + 0.075);
        pipe(m, "bogie", [[bx, y - 0.02, s * 0.74], [bx + side * 0.03, y + 0.32, s * 0.74]], 0.02, 8);
        drum(m, "castSteel", [bx, y - 0.02, s * 0.66], [bx, y - 0.02, s * 0.84], 0.022, 10, 0.004);
      }
      // the sand pipe down to the rail, and the axle's earthing or speed cable
      const xs = ax + k * 0.70;
      bar3(m, "bogie", xs + k * 0.02, xs + k * 0.24, 0.62, 0.95, s * 0.60, s * 0.88, 0.02);
      pipe(m, "underframe", curve([[xs + k * 0.10, 0.63, s * 0.74], [xs + k * 0.09, 0.40, s * 0.745], [xs + k * 0.01, 0.20, s * 0.75], [ax + k * 0.61, 0.10, s * 0.75]], 2), 0.018, 8);
      pipe(m, "rubber", curve([[ax - k * 0.02, y - 0.10, s * 1.11], [ax + k * 0.16, y - 0.24, s * 1.14], [ax + k * 0.42, y - 0.18, s * 1.12], [ax + k * 0.52, y + 0.10, s * 1.08], [ax + k * 0.50, y + 0.30, s * 1.04]], 2), 0.013, 8);
    }
    // the traction motor with its gearcase, between the wheels
    const mx = ax - k * 0.60;
    lathe(m, "bogie", [mx, 0.64, -0.5], [0, 0, 1], [[0, 0], [0, 0.26], [0.04, 0.34], [0.10, 0.36], [0.90, 0.36], [0.96, 0.34], [1.0, 0.26], [1.0, 0]], 28);
    lathe(m, "castSteel", [mx, 0.64, -0.02], [0, 0, 1], [[0, 0.36], [0, 0.372], [0.04, 0.372], [0.04, 0.36]], 28);
    lathe(m, "castSteel", [ax, AXLE_Y, 0.52], [0, 0, 1], [[0, 0.1], [0, 0.38], [0.12, 0.38], [0.12, 0.1]], 28);
  }
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      // the welded side frame, dropped between the wheels
      const ring: UV[] = [[xb - 2.10, 0.98], [xb - 2.10, 0.86], [xb - 0.95, 0.86], [xb - 0.62, 0.52], [xb - 0.50, 0.40], [xb + 0.50, 0.40], [xb + 0.62, 0.52], [xb + 0.95, 0.86], [xb + 2.10, 0.86], [xb + 2.10, 0.98], [xb + 0.70, 1.0], [xb - 0.70, 1.0]];
      cutout(m, "bogie", ring, tess(ring), ([u, v], j) => [u, v, s * (j ? 1.06 : 0.90)]);
      bar3(m, "bogie", xb - 0.45, xb + 0.45, 0.22, 0.29, s * 0.95, s * 1.42, 0.012); // the spring plank
      for (const d of [-0.42, 0.42]) pipe(m, "castSteel", [[xb + d, 0.27, s * 1.0], [xb + d, 0.46, s * 0.98]], 0.026, 10);
      // the brake cylinders on the frame
      for (const d of [-0.78, 0.78]) {
        lathe(m, "castSteel", [xb + d, 0.74, s * 1.05], [0, 0, s], [[0, 0.105], [0.09, 0.105], [0.11, 0.09], [0.115, 0.04], [0.14, 0.04], [0.14, 0]], 20);
        pipe(m, "rubber", curve([[xb + d, 0.83, s * 1.12], [xb + d * 0.9, 0.95, s * 1.13], [xb + d * 0.7, 1.02, s * 1.08]], 2), 0.012, 8);
      }
      // the long yaw damper from the frame to the body's bracket
      drum(m, "underframe", [xb - 0.98, 0.93, s * 1.22], [xb - 0.60, 0.89, s * 1.24], 0.045, 16, 0.008);
      drum(m, "steel", [xb - 0.62, 0.892, s * 1.24], [xb - 0.32, 0.86, s * 1.25], 0.026, 12);
      drum(m, "castSteel", [xb - 0.98, 0.93, s * 1.04], [xb - 0.98, 0.93, s * 1.26], 0.03, 12, 0.005);
    }
    for (const x of [xb - 0.42, xb + 0.42]) drum(m, "bogie", [x, 0.76, -0.95], [x, 0.76, 0.95], 0.09, 18);
    for (const x of [xb - 2.06, xb + 2.06]) bar3(m, "bogie", x - 0.04, x + 0.04, 0.80, 0.95, -0.95, 0.95, 0.012);
  });
  m.scope("secondary suspension", () => {
    for (const s of [-1, 1]) {
      for (const d of [-0.2, 0.2]) {
        lathe(m, "castSteel", [xb + d, 0.285, s * 1.22], [0, 1, 0], [[0, 0.19], [0.02, 0.19], [0.03, 0.12]], 24);
        spring(m, "spring", xb + d, s * 1.22, 0.30, 0.63, 0.142, 0.029, 3.5, 12, 6);
      }
      // between them the damper; over them the body's bracket with the bogie's wheelbase on it
      drum(m, "castSteel", [xb, 0.29, s * 1.30], [xb, 0.45, s * 1.30], 0.028, 12, 0.004);
      drum(m, "underframe", [xb, 0.40, s * 1.30], [xb, 0.62, s * 1.30], 0.042, 16, 0.006);
      bar3(m, "bogie", xb - 0.36, xb + 0.36, 0.62, 0.70, s * 1.0, s * 1.45, 0.012);
      bar3(m, "bogie", xb - 0.33, xb + 0.33, 0.70, Y_FLOOR + 0.02, s * 1.0, s * 1.415, 0.012);
      for (const d of [-0.12, 0.12]) bar3(m, "bogie", xb + d - 0.012, xb + d + 0.012, 0.70, 0.88, s * 1.41, s * 1.44);
      stencil(m, "white", s, "3.20", xb, 0.638, 0.045, 1.45 - HW + 0.004);
    }
  });
}

function underframe(m: MaxBuilder): void {
  m.scope("equipment case", () => {
    m.sweep("underframe", "z", CASE, -1.24, CASE, 1.24);
    for (const s of [-1, 1]) {
      const f: Surface = { at: (u, v, d) => [u, v, s * (1.24 + d)], n: [0, 0, s] };
      for (let i = 0; i < 13; i++) {
        const u = -1.22 + i * 0.1995;
        plate(m, "underframe", f, [[u - 0.032, 0.48], [u + 0.032, 0.48], [u + 0.032, 1.05], [u - 0.032, 1.05]], [[u - 0.016, 0.50], [u + 0.016, 0.50], [u + 0.016, 1.05], [u - 0.016, 1.05]], 0, 0.028, 0.02);
      }
      for (let i = 0; i < 12; i++) bolt(m, "castSteel", f, -1.12 + i * 0.1995, 0.455, 0.011);
      bar3(m, "bogie", -1.24, 1.20, 0.41, 0.43, s * 1.235, s * 1.262);
      // drain cocks
      for (const u of [-0.8, 0.75]) lathe(m, "copper", [u, 0.385, s * 1.0], [0, -1, 0], [[0, 0.025], [0.03, 0.022], [0.035, 0.012], [0.08, 0.012], [0.08, 0]], 10);
    }
  });
  m.scope("bogie connections", () => {
    // the looped air hoses and cables between the case and the bogies
    for (const e of [-1, 1]) for (const s of [-1, 1]) for (const [d, z, r] of [[0, 1.12, 0.02], [0.1, 1.02, 0.024], [0.18, 0.9, 0.018]] as const) {
      const x = 1.62 + d;
      pipe(m, "rubber", curve([[e * 1.5, 0.98 + d / 2, s * z], [e * (x + 0.02), 0.86, s * z], [e * (x + 0.18), 0.62, s * (z + 0.02)], [e * (x + 0.06), 0.42, s * (z + 0.03)], [e * (x - 0.08), 0.44, s * z], [e * (x + 0.05), 0.60, s * (z - 0.03)], [e * (x + 0.42), 0.74, s * (z - 0.06)]], 2), r, 6);
    }
  });
  m.scope("reservoirs", () => {
    const [x, y] = RESERVOIR;
    for (const e of [-1, 1]) {
      lathe(m, "castSteel", [e * x, y, -1.34], [0, 0, 1], [[0, 0], [0.004, 0.07], [0.02, 0.14], [0.05, 0.195], [0.09, 0.23], [0.14, 0.25], [2.54, 0.25], [2.59, 0.23], [2.63, 0.195], [2.66, 0.14], [2.676, 0.07], [2.68, 0]], 32);
      for (const z of [-0.9, 0.9]) {
        lathe(m, "underframe", [e * x, y, z - 0.03], [0, 0, 1], [[0, 0.25], [0, 0.262], [0.06, 0.262], [0.06, 0.25]], 32);
        for (const d of [-0.2, 0.2]) bar3(m, "underframe", e * x + d - 0.012, e * x + d + 0.012, y + 0.12, Y_FLOOR + 0.01, z - 0.03, z + 0.03);
      }
      for (const s of [-1, 1]) {
        lathe(m, "castSteel", [e * x, y, s * 1.335], [0, 0, s], [[0, 0.03], [0.02, 0.03], [0.026, 0.02], [0.026, 0]], 6, 10);
        lathe(m, "steel", [e * x + 0.1, y - 0.24, s * 1.0], [0, -1, 0], [[0, 0.02], [0.04, 0.02], [0.05, 0.01], [0.08, 0.01], [0.08, 0]], 10);
      }
    }
  });
}

/** The CD 163 / 363 at the max level, in one of its liveries: the same livery, sizes and pantograph clip as cd163(). */
export function cd163Max(params?: ParamValues): MeshBuilder {
  const { livery } = resolveParams(CD163_PARAMS, params);
  const l: Cd163Livery = CD163_LIVERIES[livery as keyof typeof CD163_LIVERIES].livery;
  const st: Style = { livery: l, layout: "163" };
  const m = new MaxBuilder({ ...CD163_PALETTE, ...l.palette, ...MAX_PALETTE });
  m.scope("body", () => {
    m.scope("shell", () => walls(m, st));
    m.scope("roof", () => roof(m, st));
    m.scope("ribs", () => ribs(m, st));
    m.scope("portholes", () => portholes(m));
    m.scope("machine room intake", () => intake(m, st));
    m.scope("side hatches", () => hatches(m, st));
    sideMarkings(m, st);
    m.scope("skirt marks", () => skirtMarks(m));
  });
  for (const e of [-1, 1]) m.scope(e > 0 ? "front cab" : "rear cab", () => {
    cabFace(m, e, st);
    m.scope("buffer beam", () => buffersAndCoupling(m, e, st));
    for (const s of [-1, 1]) m.scope(s > 0 ? "right side" : "left side", () => cabSide(m, e, s, st));
    m.scope("cab room", () => cabRoom(m, e));
    cabRoof(m, e);
  });
  m.scope("roof equipment", () => roofEquipment(m));
  m.scope("bogies", () => {
    for (const e of [-1, 1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => m.bogie(() => bogieGeometry(m, e * BOGIE_X)));
  });
  m.scope("underframe", () => underframe(m));
  return m;
}
