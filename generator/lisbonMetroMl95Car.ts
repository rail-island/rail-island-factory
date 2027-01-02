// The Lisbon Metro ML95's cars behind the cab (lisbonMetroMl95Nose.ts): the ribbed stainless sides with
// their louvres, the cab door, the emblem and the numbers, the inner end walls, the equipment under the
// floor and the bogies, from the photographs in assets/lisbon-metro-ml95/SOURCES.md (M-400 at Parque and
// R-311 square to the camera, M-316 at Olaias and two more in perspective). A motor car is measured by d
// behind the bumper's front, a trailer by d behind its +X end. Side +1 is the car's right.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { extrude } from "./dieselParts.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { openable, plugMove } from "./doors.ts";
import type { SliceBody } from "./sliceBody.ts";
import { block, side } from "./vehicleParts.ts";
import { JOIN, ML95_BODY, roundedOutline, sideW, type At } from "./lisbonMetroMl95Nose.ts";

/** The windows' frames: sill, head, corner radius; the bar under the opening lights. */
export const WINDOW_Y: Pt = [1.88, 2.925];
export const WINDOW_R = 0.13;
const TRANSOM: Pt = [2.635, 2.685];
/** The doors' sill and head, a leaf's width, its round-ended window (sill, head, width). */
export const DOOR_Y: Pt = [1.1, 3.135];
export const LEAF = 0.795;
export const LEAF_GLASS = [1.9, 2.92, 0.37] as const;
/** Door centres, 5.1 m apart, and windows: one of 2.21 m in the middle of a bay, a short one at an inner end. */
export const MOTOR_DOORS: readonly number[] = [2.85, 7.95, 13.05];
export const TRAILER_DOORS: readonly number[] = [2.675, 7.775, 12.875];
export const MOTOR_WINDOWS: Pt[] = [[4.295, 6.505], [9.395, 11.605], [14.285, 15.375]];
export const TRAILER_WINDOWS: Pt[] = [[0.335, 1.24], [4.12, 6.33], [9.22, 11.43], [14.31, 15.215]];
/** The bodies' ends. */
export const MOTOR_REAR = 15.71;
export const TRAILER_REAR = 15.55;
/** The cab door: its leaf, its window, the plain plate under it. */
export const CAB_DOOR = { d: [0.734, 1.237] as const, y: [1.15, 2.915] as const, glass: [0.84, 1.135, 1.67, 2.87] as const, plate: [0.61, 1.37, 1.0, 1.142] as const } as const;
/** The ribs: the first and the last over the rail, the distance between two. */
const RIBS = { y0: 1.098, y1: 1.818, pitch: 0.072 } as const;
/** The louvres' two slots under the roof's edge. */
const SLOTS: Pt[] = [[2.985, 3.027], [3.06, 3.102]];
/** The corner post's width at an inner end. */
const POST = 0.17;
const SILL = 1.088;

/** A plate on side s between two heights with no fold between them, its edges closed down into the skin. */
function panel(m: MeshBuilder, X: At, s: number, mat: string, d0: number, d1: number, y: Pt, proud: number): void {
  const at = (d: number, h: number): Vec3 => [X(d), h, s * (sideW(h) + proud)];
  m.slab(mat, [at(d0, y[0]), at(d1, y[0]), at(d1, y[1]), at(d0, y[1])], [0, 0, -s * (proud + 0.004)]);
}

/**
 * The leaf of a double door over d0 - d1 on side s, the one the kit gives: even leaves slide toward the car's
 * front, odd ones to its rear. Blue, bent at the widest line, with a round-ended window and black rubber along
 * the meeting edge and the foot.
 */
export function ml95Door(m: MeshBuilder, _b: SliceBody, X: At, s: number, d0: number, d1: number, i: number): boolean {
  const Y = ML95_BODY.Y, [y0, y1] = DOOR_Y, k = 0.02, slide = i % 2 === 0 ? -1 : 1;
  const jamb = slide < 0 ? d0 : d1, meet = slide < 0 ? d1 : d0;
  m.scope("outline", () => {
    for (const y of [[y0, Y], [Y, y1]] as Pt[]) panel(m, X, s, "rubber", Math.min(jamb, jamb - slide * k), Math.max(jamb, jamb - slide * k), y, 0.004);
    for (const y of [[y0 + k, Y], [Y, y1 - k]] as Pt[]) panel(m, X, s, "rubber", Math.min(meet, meet + slide * k), Math.max(meet, meet + slide * k), y, 0.004);
    panel(m, X, s, "rubber", d0 + (slide < 0 ? k : 0), d1 - (slide < 0 ? 0 : k), [y0, y0 + k], 0.004);
    panel(m, X, s, "rubber", d0 + (slide < 0 ? k : 0), d1 - (slide < 0 ? 0 : k), [y1 - k, y1], 0.004);
  });
  const dx = X(d0 + slide * (d1 - d0)) - X(d0), a = jamb - slide * k, c = meet;
  openable(m, (mm, o) => mm.moved(plugMove(o, s, dx), () => mm.scope("leaf", () => {
    const lay = (mat: string, tris: readonly Pt[], proud: number): void => mm.facets(mat, tris.map((t): Vec3 => [X(t[0]), t[1], s * (sideW(t[1]) + proud)]), [0, 0.05, s]);
    const span = (u: number, v: number): Pt => [Math.min(u, v), Math.max(u, v)], rubber = c + slide * 0.034;
    for (const y of [[y0 + k, Y], [Y, y1 - k]] as Pt[]) {
      const b = span(a, rubber), r = span(rubber, c);
      panel(mm, X, s, "blue", b[0], b[1], y, 0.008);
      panel(mm, X, s, "rubber", r[0], r[1], y, 0.01);
    }
    const f = span(a, rubber), g = (d0 + d1) / 2, [g0, g1, w] = LEAF_GLASS;
    lay("rubber", box(f[0], f[1], y0 + k + 0.001, y0 + k + 0.03), 0.0105);
    lay("rubber", fan(roundedOutline(g - w / 2 - 0.012, g + w / 2 + 0.012, g0 - 0.012, g1 + 0.012, 0.19, 5)), 0.0105);
    lay("glass", fan(roundedOutline(g - w / 2, g + w / 2, g0, g1, 0.18, 5)), 0.013);
  })));
  return true;
}

const box = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y0], [d1, y1], [d0, y1]];
const fan = (p: readonly Pt[]): Pt[] => { const o: Pt[] = []; for (let i = 1; i + 1 < p.length; i++) o.push(p[0]!, p[i]!, p[i + 1]!); return o; };
/** A rounded rectangle whose sides are split at the widest line, so that it follows the side's fold. */
const folded = (d0: number, d1: number, y0: number, y1: number): Pt[] => (y0 < ML95_BODY.Y && y1 > ML95_BODY.Y ? [...box(d0, d1, y0, ML95_BODY.Y), ...box(d0, d1, ML95_BODY.Y, y1)] : box(d0, d1, y0, y1));

/** The emblem, 0.30 by 0.36 m, in units of 0.9 mm: the red tile with its rising head, the white M cut by its right edge. */
const TILE: Pt[] = [[0, 0], [335, 0], [335, 402], [150, 376], [0, 342]];
const LETTER: Pt[] = [[120, 0], [183, 0], [183, 100], [120, 0], [183, 100], [120, 195], [120, 195], [183, 100], [255, 68], [120, 195], [255, 68], [250, 138], [250, 138], [255, 68], [335, 118], [250, 138], [335, 118], [335, 182]];
const UNIT = 0.3 / 335;

/** All on a car's sides over the kit's shell, windows and doors. */
function sides(m: MeshBuilder, X: At, e: number, end: boolean, number: string): void {
  const doors = end ? MOTOR_DOORS : TRAILER_DOORS, windows = end ? MOTOR_WINDOWS : TRAILER_WINDOWS, rear = end ? MOTOR_REAR : TRAILER_REAR;
  // the runs of ribbed sheet between the doors, the cab door and the corner posts
  const runs: Pt[] = [], jambs = doors.map((c): Pt => [c - LEAF - 0.035, c + LEAF + 0.035]);
  let from = end ? JOIN : POST - 0.002;
  for (const j of end ? [[CAB_DOOR.plate[0], CAB_DOOR.plate[1]] as Pt, ...jambs] : jambs) { runs.push([from, j[0]]); from = j[1]; }
  runs.push([from, rear - POST + 0.002]);
  for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => {
    const lay = (mat: string, tris: readonly Pt[], proud: number): void => m.facets(mat, tris.map((t): Vec3 => [X(t[0]), t[1], s * (sideW(t[1]) + proud)]), [0, 0.05, s]);
    m.scope("ribs", () => {
      // a bright crest over a dark groove, flat sheet between two
      const crest: Vec3[] = [], groove: Vec3[] = [], n = Math.round((RIBS.y1 - RIBS.y0) / RIBS.pitch);
      const strip = (to: Vec3[], r: Pt, y0: number, h0: number, y1: number, h1: number): void => {
        const at = (d: number, y: number, h: number): Vec3 => [X(d), y, s * (sideW(y) + h)];
        to.push(at(r[0], y0, h0), at(r[1], y0, h0), at(r[1], y1, h1), at(r[0], y0, h0), at(r[1], y1, h1), at(r[0], y1, h1));
      };
      for (const r of runs) for (let i = 0; i <= n; i++) {
        const y = RIBS.y0 + i * RIBS.pitch;
        strip(crest, r, y, 0.012, y + 0.016, 0);
        strip(groove, r, y - 0.01, 0, y, 0.012);
        for (const k of [0, 1]) {
          const d = r[k]!, end3 = ([[y - 0.01, 0], [y, 0.012], [y + 0.016, 0]] as Pt[]).map((q): Vec3 => [X(d), q[0], s * (sideW(q[0]) + q[1])]);
          m.facets("rib", end3, [k === 0 ? e : -e, 0, 0]);
        }
      }
      m.facets("rib", crest, [0, 0.4, s]);
      m.facets("ribShade", groove, [0, -0.5, s]);
    });
    m.scope("solebar", () => {
      // the plain solebar's upper edge, a bright strip at each door's sill
      lay("seam", box(end ? JOIN + 0.004 : 0.004, rear - 0.004, SILL - 0.012, SILL - 0.006), 0.0025);
      for (const c of doors) { const z = side(s, sideW(SILL) - 0.01, sideW(SILL) + 0.016); block(m, "sillBright", Math.min(X(c - LEAF), X(c + LEAF)), Math.max(X(c - LEAF), X(c + LEAF)), SILL - 0.008, SILL + 0.006, z[0], z[1]); }
      for (const j of jambs) for (const d of [j[0], j[1] - 0.03]) lay("jamb", folded(d, d + 0.03, SILL + 0.012, 3.15), 0.004);
    });
    m.scope("louvres", () => {
      // flush panels from door to door, two dark slots each
      const spans: Pt[] = [];
      if (end) { for (const y of SLOTS) panel(m, X, s, "slot", 0.372, 0.438, y, 0.005); spans.push([0.61, jambs[0]![0] - 0.06]); } else spans.push([POST + 0.06, jambs[0]![0] - 0.06]);
      spans.push([jambs[0]![1] + 0.06, jambs[1]![0] - 0.06], [jambs[1]![1] + 0.06, jambs[2]![0] - 0.06], [jambs[2]![1] + 0.06, rear - POST - 0.06]);
      for (const p of spans) {
        for (const y of SLOTS) panel(m, X, s, "slot", p[0], p[1], y, 0.005);
        lay("rib", SLOTS.flatMap((y) => box(p[0], p[1], y[0] - 0.012, y[0])), 0.006);
        lay("seam", [...box(p[0] - 0.03, p[1] + 0.03, 2.952, 2.957), ...box(p[0] - 0.034, p[0] - 0.029, 2.957, 3.13), ...box(p[1] + 0.029, p[1] + 0.034, 2.957, 3.13)], 0.003);
      }
    });
    m.scope("windows", () => {
      for (const w of windows) {
        lay("rubber", box(w[0] + 0.03, w[1] - 0.03, TRANSOM[0], TRANSOM[1]), 0.0155);
        lay("sash", box(w[0] + 0.04, w[1] - 0.04, TRANSOM[0] + 0.02, TRANSOM[0] + 0.028), 0.018);
        const c = (w[0] + w[1]) / 2;
        if (w[1] - w[0] > 2) lay("rubber", box(c - 0.014, c + 0.014, TRANSOM[1], WINDOW_Y[1] - 0.03), 0.0155);
      }
    });
    m.scope("emblems", () => {
      for (const w of windows) {
        if (w[1] - w[0] < 2) continue;
        const c = (w[0] + w[1]) / 2, y = 1.34;
        // the tile stands off the ribs, flat over the side's fold
        const put = (mat: string, tris: readonly Pt[], k: number, u0: number, proud: number): void => m.facets(mat, tris.map((t): Vec3 => [X(c - s * e * (t[0] * k - u0)), y + t[1] * k, s * (ML95_BODY.W - 0.02 + (y + t[1] * k - 1.34) * 0.02 + proud)]), [0, 0, s]);
        put("logo", fan(TILE), UNIT, 0.15, 0.034);
        put("white", LETTER, UNIT, 0.15, 0.038);
        put("white", strokeText("metro", 0, 0, 0.078, 0.042, 0.0107, false, 0.0115).map((t): Pt => [t[0], t[1] + 0.21]), 1, 0.15 - 0.024, 0.038);
      }
    });
    m.scope("number", () => {
      // beside both outer doors, toward the windows (M-316 behind its first door, M-400 and R-311 before the last)
      const w = 0.05, g = 0.018;
      for (const c of [doors[0]! + LEAF + 0.325, doors[2]! - LEAF - 0.325]) lay("lettering", strokeText(number, -strokeWidth(number, w, g) / 2, 1.945, 0.082, w, g, false, 0.0145).map((t): Pt => [c - s * e * t[0], t[1]]), 0.004);
    });
    m.scope("corner posts", () => {
      for (const p of end ? [[rear - POST, rear - 0.004]] : [[0.004, POST], [rear - POST, rear - 0.004]]) {
        for (const y of [[SILL + 0.002, ML95_BODY.Y], [ML95_BODY.Y, ML95_BODY.S - 0.004]] as Pt[]) panel(m, X, s, "post", p[0]!, p[1]!, y, 0.008);
        const d = p[0]! < 1 ? POST : rear - POST;
        lay("seam", folded(d - 0.004, d + 0.004, SILL + 0.002, ML95_BODY.S - 0.004), 0.0105);
      }
    });
    if (end) cabDoor(m, X, s, lay);
  });
}

type Lay = (mat: string, tris: readonly Pt[], proud: number) => void;

/** The driver's door: one blue leaf with a tall round-ended window, a handle, and a grab rail in a dark recess on both sides of it. */
function cabDoor(m: MeshBuilder, X: At, s: number, lay: Lay): void {
  const q = CAB_DOOR, [a, b] = q.d, [y0, y1] = q.y;
  m.scope("cab door", () => {
    lay("post", folded(q.plate[0], q.plate[1], q.plate[2], 1.97), 0.005);
    lay("seam", [...box(q.plate[0], q.plate[1], q.plate[2] - 0.006, q.plate[2])], 0.006);
    lay("rubber", folded(a - 0.016, b + 0.016, y0 - 0.014, y1 + 0.014), 0.008);
    lay("cabBlue", folded(a, b, y0, y1), 0.011);
    lay("sillBright", box(a, b, y0 - 0.032, y0 - 0.014), 0.009);
    const [g0, g1, h0, h1] = q.glass;
    lay("rubber", fan(roundedOutline(g0 - 0.022, g1 + 0.022, h0 - 0.022, h1 + 0.022, 0.155, 5)), 0.014);
    lay("cabGlass", fan(roundedOutline(g0, g1, h0, h1, 0.14, 5)), 0.017);
    // the handle's pocket at the leaf's front edge, just under the window
    lay("slot", fan(roundedOutline(0.765, 0.875, 1.49, 1.625, 0.03)), 0.014);
    const z = (y: number, p: number): number => s * (sideW(y) + p);
    m.rod("rail", [X(0.775), 1.59, z(1.59, 0.02)], [X(0.865), 1.585, z(1.585, 0.02)], 0.011, 6);
    for (const d of [0.663, 1.315]) {
      for (const y of [[1.16, ML95_BODY.Y], [ML95_BODY.Y, 1.955]] as Pt[]) panel(m, X, s, "slot", d - 0.04, d + 0.04, y, 0.008);
      const ys: readonly number[] = [1.18, ML95_BODY.Y, 1.935];
      for (let i = 0; i < 2; i++) m.rod("rail", [X(d), ys[i]!, z(ys[i]!, 0.016)], [X(d), ys[i + 1]!, z(ys[i + 1]!, 0.016)], 0.011, 6);
      for (const y of [1.18, 1.935]) m.rod("rail", [X(d), y, z(y, 0.0)], [X(d), y, z(y, 0.022)], 0.013, 6);
    }
  });
  m.scope("louvre cover", () => {
    const pts = ([[0.452, 2.885], [0.588, 2.885], [0.588, 3.09], [0.452, 3.09]] as Pt[]).map((t): Vec3 => [X(t[0]), t[1], s * (sideW(t[1]) + 0.014)]);
    lay("seam", box(0.444, 0.596, 2.877, 3.098), 0.0085);
    m.slab("coverGrey", pts, [0, 0, -s * 0.012]);
  });
  m.scope("door lamp", () => lay("lampAmber", fan(roundedOutline(6.255, 6.345, 3.03, 3.1, 0.015)), 0.009));
  m.scope("ladder", () => {
    const zl = s * 1.27;
    for (const d of [0.9, 1.215]) { const z = side(s, 1.25, 1.285); block(m, "railDark", Math.min(X(d - 0.012), X(d + 0.012)), Math.max(X(d - 0.012), X(d + 0.012)), 0.43, ML95_BODY.B + 0.01, z[0], z[1]); }
    for (const y of [0.46, 0.8]) m.rod("rail", [X(0.9), y, zl], [X(1.215), y, zl], 0.014, 6);
  });
}

/** An inner end wall: no gangway, a door with a tall rounded window between two windows with opening lights. */
function endWall(m: MeshBuilder, x: number, k: number): void {
  const on = (mat: string, tris: readonly Pt[], proud: number): void => m.facets(mat, tris.map((t): Vec3 => [x + k * proud, t[1], t[0]]), [k, 0, 0]);
  const half: Pt[] = [[ML95_BODY.sill, SILL], [ML95_BODY.W, ML95_BODY.Y], [ML95_BODY.top, ML95_BODY.S], ...ML95_BODY.roof.map((p): Pt => [p[0], p[1]])];
  const cut = half.map((p): Pt => [p[0] - 0.03, p[1] - (p[1] > 3.1 ? 0.03 : 0)]), tris: Pt[] = [];
  for (let i = 0; i + 1 < cut.length; i++) { const p = cut[i]!, q = cut[i + 1]!; tris.push([-p[0], p[1]], [p[0], p[1]], [q[0], q[1]], [-p[0], p[1]], [q[0], q[1]], [-q[0], q[1]]); }
  const l = cut[cut.length - 1]!;
  tris.push([-l[0], l[1]], [l[0], l[1]], [0, ML95_BODY.C - 0.03]);
  m.scope("end wall", () => {
    on("endSteel", tris, 0.004);
    on("slot", [...box(-0.43, -0.42, 1.1, 3.08), ...box(0.42, 0.43, 1.1, 3.08), ...box(-0.42, 0.42, 3.07, 3.08)], 0.007);
    on("rubber", fan(roundedOutline(-0.2, 0.2, 1.86, 2.93, 0.19, 4)), 0.007); on("glass", fan(roundedOutline(-0.17, 0.17, 1.89, 2.9, 0.165, 4)), 0.01);
    for (const s of [1, -1]) {
      const a = Math.min(s * 0.54, s * 1.12), b = Math.max(s * 0.54, s * 1.12);
      on("rubber", fan(roundedOutline(a, b, WINDOW_Y[0], WINDOW_Y[1], WINDOW_R, 3)), 0.007); on("glass", fan(roundedOutline(a + 0.035, b - 0.035, WINDOW_Y[0] + 0.035, WINDOW_Y[1] - 0.035, 0.1, 3)), 0.01);
      on("rubber", box(a + 0.03, b - 0.03, TRANSOM[0], TRANSOM[1]), 0.013);
    }
    on("rail", box(0.33, 0.37, 1.72, 1.8), 0.01);
  });
}

/** Low ventilator covers on the crown. */
function roof(m: MeshBuilder, X: At, end: boolean): void {
  m.scope("roof equipment", () => {
    const C = ML95_BODY.C, places: readonly number[] = end ? [4.9, 11.1] : [4.7, 10.85];
    for (const d of places) {
      const x = X(d), q = (hx: number, hz: number): Array<[number, number]> => [[x - hx, -hz], [x - hx, hz], [x + hx, hz], [x + hx, -hz]];
      m.loft("vent", q(0.64, 0.44), C - 0.05, q(0.64, 0.44), C + 0.012);
      m.loft("vent", q(0.64, 0.44), C + 0.012, q(0.56, 0.36), C + 0.04);
    }
  });
}

/** The cases under the floor: a motor car's 181, 182 and 183 with the air reservoir between them, the trailer's two 363. */
function underfloor(m: MeshBuilder, X: At, e: number, end: boolean): void {
  const B = ML95_BODY.B;
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  const cases: ReadonlyArray<readonly [number, number, number, string]> = end
    ? [[4.2, 4.64, 0.4, ""], [4.8, 5.36, 0.4, "181"], [6.57, 7.27, 0.39, "182"], [7.29, 7.99, 0.39, "182"], [8.01, 8.71, 0.39, "182"], [8.73, 9.43, 0.39, "182"], [9.82, 11.31, 0.39, "183"]]
    : [[7.045, 7.765, 0.31, "363"], [7.785, 8.505, 0.31, "363"]];
  m.scope("underfloor", () => {
    cube("under", end ? 4.2 : 4.3, 11.25, 0.66, B + 0.003, -0.3, 0.3);
    for (const s of [1, -1]) {
      for (const c of cases) {
        const z = side(s, 0.34, 1.185), f = side(s, 1.175, 1.2), mid = (c[0] + c[1]) / 2;
        cube("caseDark", c[0], c[1], c[2], B + 0.002, z[0], z[1]);
        cube("caseLid", c[0] + 0.03, c[1] - 0.03, c[2] + 0.035, B - 0.035, f[0], f[1]);
        if (!c[3]) continue;
        const on = (mat: string, tris: readonly Pt[], proud: number): void => m.facets(mat, tris.map((t): Vec3 => [X(mid - s * e * t[0]), t[1], s * (1.2 + proud)]), [0, 0, s]);
        on("caseInk", strokeText(c[3], -strokeWidth(c[3], 0.045, 0.016) / 2, B - 0.15, 0.08, 0.045, 0.016, false, 0.014).map((t): Pt => [t[0], t[1]]), 0.003);
        on("warnYellow", [[-0.045, B - 0.27], [0.045, B - 0.27], [0, B - 0.19]], 0.003);
        if (c[3] === "182") for (const u of [-0.2, 0.2]) cube("seam", mid + u - 0.035, mid + u + 0.035, B - 0.3, B - 0.2, ...side(s, 1.199, 1.208));
      }
      if (end) {
        // the reservoir lying along the car, its straps and the cables to the next case
        m.sweep("tank", "x", ngon(12, 0.17, 0, s * 0.95, 0.72).map((p): [number, number] => [p[0], p[1]]), Math.min(X(5.5), X(6.15)), ngon(12, 0.17, 0, s * 0.95, 0.72).map((p): [number, number] => [p[0], p[1]]), Math.max(X(5.5), X(6.15)));
        for (const d of [5.62, 6.03]) cube("seam", d - 0.02, d + 0.02, 0.7, B + 0.002, ...side(s, 1.06, 1.13));
        for (const y of [0.52, 0.6, 0.68]) m.rod("railDark", [X(6.15), y + 0.08, s * 1.0], [X(6.6), y, s * 1.08], 0.018, 5);
      } else {
        // the pipes running on to both bogies
        for (const d of [[4.4, 7.06], [8.49, 11.15]] as Pt[]) { m.rod("railDark", [X(d[0]), 0.76, s * 0.95], [X(d[1]), 0.76, s * 0.95], 0.035, 6); for (const u of [0.35, d[1] - d[0] - 0.35]) cube("under", d[0] + u - 0.02, d[0] + u + 0.02, 0.74, B + 0.002, ...side(s, 0.93, 0.97)); }
      }
    }
  });
}

/** All a car carries besides the kit's own body; XB the place of d behind its body's front end. */
export function ml95Fittings(m: MeshBuilder, XB: At, end: boolean, number: string): void {
  const from = end ? JOIN : 0, X: At = (d) => XB(d - from), e = Math.sign(XB(0) - XB(1));
  sides(m, X, e, end, number);
  if (!end) endWall(m, X(0), e);
  endWall(m, X(end ? MOTOR_REAR : TRAILER_REAR), -e);
  roof(m, X, end);
  underfloor(m, X, e, end);
}

// ---------------------------------------------------------------------------
// the bogies (R-311 and M-316): a frame outside the wheels, hung between deep axle guards joined by a low tie bar

export const HALF = 1.025;
export const WHEEL_R = 0.42;

export function ml95Bogie(m: MeshBuilder, xc: number, at: { cab: boolean }): void {
  const N = 20, r = WHEEL_R, ay = r * Math.cos(Math.PI / N), B = ML95_BODY.B;
  for (const k of [-1, 1]) {
    const x = xc + k * HALF;
    m.scope("wheelset", () => {
      const axle = ngon(8, 0.075, 0, x, ay);
      m.sweep("axle", "z", axle, -0.95, axle, 0.95);
      for (const s of [-1, 1]) {
        extrude(m, "tread", "z", ngon(N, r, Math.PI / N + Math.PI / 2, x, ay), side(s, 0.665, 0.8));
        extrude(m, "wheelPlate", "z", ngon(12, r * 0.8, 0, x, ay), side(s, 0.8, 0.815));
      }
    });
  }
  m.scope("frame", () => {
    const poly = (mat: string, pts: readonly Pt[], k: number, z: [number, number]): void => {
      const p = pts.map((q): [number, number] => [xc + k * q[0], q[1]]);
      extrude(m, mat, "z", k < 0 ? p : p.map((_, i): [number, number] => p[p.length - 1 - i]!), z);
    };
    for (const s of [-1, 1]) {
      for (const k of [-1, 1]) {
        // the beam from the middle to the axle guard, the guard tapering down to the tie bar
        poly("bogieFrame", [[0, 0.66], [0.62, 0.66], [0.62, 0.42], [0, 0.42]], k, side(s, 0.88, 1.04));
        poly("bogieLight", [[HALF - 0.27, 0.7], [HALF + 0.2, 0.7], [HALF + 0.3, 0.3], [HALF - 0.37, 0.3]], k, side(s, 0.87, 1.07));
        poly("bogieFrame", [[HALF - 0.16, 0.79], [HALF + 0.14, 0.79], [HALF + 0.17, 0.695], [HALF - 0.2, 0.695]], k, side(s, 0.89, 1.05));
        // the axle box and its cap
        const x = xc + k * HALF;
        extrude(m, "bogieFrame", "z", ngon(12, 0.17, 0, x, ay + 0.02), side(s, 1.06, 1.12));
        extrude(m, "bogieLight", "z", ngon(10, 0.1, 0, x, ay + 0.02), side(s, 1.11, 1.145));
      }
      // the tie bar under the axle boxes
      block(m, "railDark", xc - HALF - 0.33, xc + HALF + 0.33, 0.255, 0.305, ...side(s, 0.93, 1.0));
      // the secondary spring between the bolster's plates, the air reservoir beside it toward the car's middle
      block(m, "bogieFrame", xc - 0.33, xc + 0.13, 0.62, 0.668, ...side(s, 0.72, 1.17));
      m.loft("rubberSpring", ngon(12, 0.2, 0, xc - 0.1, s * 0.95), 0.655, ngon(12, 0.24, 0, xc - 0.1, s * 0.95), B - 0.05, false);
      block(m, "bogieFrame", xc - 0.38, xc + 0.16, B - 0.05, B - 0.006, ...side(s, 0.66, 1.16));
      const t = ngon(10, 0.085, 0, s * 1.1, 0.76).map((p): [number, number] => [p[0], p[1]]);
      m.sweep("tank", "x", t, xc + 0.18, t, xc + 0.72);
      block(m, "railDark", xc + 0.43, xc + 0.47, 0.6, 0.7, ...side(s, 1.0, 1.1));
      if (at.cab) {
        // the collector's fuse box, grey with its yellow warning and its cables
        const z = side(s, 1.2, 1.26);
        block(m, "fuseBox", xc - 0.2, xc + 0.25, 0.36, 0.61, z[0], z[1]);
        m.facets("warnYellow", ([[-0.08, 0.45], [0.0, 0.45], [-0.04, 0.53], [0.12, 0.43], [0.14, 0.43], [0.14, 0.55], [0.12, 0.43], [0.14, 0.55], [0.12, 0.55]] as Pt[]).map((p): Vec3 => [xc + p[0], p[1], s * 1.263]), [0, 0, s]);
        for (const j of [0, 1]) m.rod("railDark", [xc + 0.24, 0.5 - j * 0.07, s * 1.22], [xc + 0.5, 0.33 - j * 0.03, s * 1.15], 0.014, 5);
        block(m, "railDark", xc - 0.1, xc + 0.15, 0.44, 0.52, ...side(s, 1.03, 1.21));
      }
      // the collector shoe on its beam
      block(m, "shoeBeam", xc - 0.34, xc + 0.34, 0.31, 0.37, ...side(s, 1.01, 1.1));
      block(m, "shoeBeam", xc - 0.05, xc + 0.05, 0.22, 0.34, ...side(s, 1.09, 1.14));
      block(m, "shoe", xc - 0.16, xc + 0.16, 0.19, 0.225, ...side(s, 1.1, 1.27));
    }
    block(m, "bogieFrame", xc - 0.28, xc + 0.28, 0.44, 0.64, -0.9, 0.9);
    // the motors lying across between the axles
    if (at.cab) for (const k of [-1, 1]) { const c = ngon(10, 0.2, 0, xc + k * (HALF - 0.52), 0.47); m.sweep("caseDark", "z", c, -0.6, c, 0.6); }
  });
}
