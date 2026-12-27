// The TRA EMU100's cars behind the front (traEmu100Nose.ts): the beige end fields with their swept edges,
// louvres, small windows and escape doors, the folding end doors, the roofs - the power trailer's lowered
// deck with its high-voltage gear, the motor car's resistor covers -, the underfloor cases and the BX1
// bogie, measured on the side photographs of 50EP101, 55EM101, 40ET126 and 40ED111
// (assets/tra-emu100/SOURCES.md). Each car is measured by d behind its front end wall, the driving cars'
// their cab front.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import type { SliceBody } from "./sliceBody.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { extrude } from "./dieselParts.ts";
import { singleArm } from "./czElectricKit.ts";
import { doorLeaves, openable } from "./doors.ts";
import { type At, BODY, drawnIn, frontBand, HALF, LINE, paint, rect, ROOF, roofPoint, rounded, VEE } from "./traEmu100Nose.ts";

/** The kinds of car: the driving power trailer EP, the motor car EM, the trailer ET and the driving trailer ED. */
export type Emu100Car = "ep" | "em" | "et" | "ed";
/** The body's length from the front to its inner end wall. */
export const LENGTH = 19.6;

// ---------------------------------------------------------------------------
// layout

/** A small window: d span, glass, whether a louvre box stands over it. */
type Small = readonly [number, number, "pale" | "dark", boolean];
type Kind = "slant" | "box" | "plain" | "tank" | "drum" | "gear" | "ribs" | "lids" | "cross";
interface SideSpec {
  /** Beside the cab: how far the front's paint reaches, the cab's side window. */
  front: number;
  cabWindow: Pt;
  crewDoor: boolean;
  small: readonly Small[];
  /** The beige field's edge toward the car's middle, [d, y] from the top down. */
  sweep: readonly Pt[];
  /** The two louvred panels over each other, and their own paint. */
  louvres: Pt | null;
  pale: boolean;
  /** The lone grille beside the escape door. */
  grille: boolean;
}
interface CarSpec {
  letters: string;
  windows: readonly Pt[];
  door: Pt;
  escape: Pt;
  emblem: number;
  ovals: number;
  left: SideSpec;
  right: SideSpec;
  /** Under the floor: from, to, foot, kind. */
  cases: ReadonlyArray<readonly [number, number, number, Kind]>;
}
const row = (d: number, pitch: number, w: number, n: number): Pt[] => Array.from({ length: n }, (_, i): Pt => [d + i * pitch, d + i * pitch + w]);

const CAB_RIGHT_SWEEP: readonly Pt[] = [[1.93, 2.88], [2.35, 1.82], [2.13, 1.3], [2.0, 1.1], [1.9, 1.05]];
const CAB_LEFT: SideSpec = {
  front: 0.69, cabWindow: [0.13, 0.56], crewDoor: true, small: [[2.05, 2.71, "pale", false], [3.45, 4.14, "pale", false]],
  sweep: [[1.63, 2.88], [2.05, 1.82], [1.76, 1.2], [1.68, 1.09], [1.58, 1.05]], louvres: null, pale: false, grille: true,
};
const INNER_LEFT: SideSpec = {
  front: 0, cabWindow: [0, 0], crewDoor: false, small: [[0.43, 1.12, "pale", false]],
  sweep: [[1.08, 2.87], [1.49, 1.82], [1.13, 1.2], [1.04, 1.1], [0.94, 1.05]], louvres: [1.53, 3.05], pale: false, grille: false,
};
const INNER_RIGHT: SideSpec = { ...INNER_LEFT, small: [[0.43, 1.12, "dark", false], [2.0, 2.7, "dark", true]], louvres: null };
const EM_WINDOWS = row(4.8, 2.235, 1.77, 6);
export const CARS: Record<Emu100Car, CarSpec> = {
  ep: {
    letters: "50EP", windows: row(7.13, 2.257, 1.79, 5), door: [18.66, 19.37], escape: [5.8, 6.7], emblem: 9.17, ovals: 17.07,
    left: CAB_LEFT,
    right: { front: 1.05, cabWindow: [0.19, 0.88], crewDoor: false, small: [[3.05, 3.73, "dark", true]], sweep: CAB_RIGHT_SWEEP, louvres: [1.12, 2.6], pale: true, grille: false },
    cases: [[5.0, 8.54, 0.3, "slant"], [9.24, 10.59, 0.2, "box"], [10.88, 11.85, 0.24, "lids"], [11.98, 13.14, 0.2, "box"], [13.44, 13.91, 0.3, "gear"], [13.94, 14.6, 0.2, "box"], [14.85, 14.85, 0.6, "tank"]],
  },
  em: {
    letters: "55EM", windows: EM_WINDOWS, door: [18.74, 19.45], escape: [3.44, 4.35], emblem: 9.09, ovals: 17.0,
    left: INNER_LEFT, right: INNER_RIGHT,
    cases: [[4.97, 6.19, 0.62, "drum"], [6.83, 7.8, 0.4, "gear"], [8.21, 9.49, 0.6, "cross"], [9.8, 11.06, 0.3, "ribs"], [11.4, 14.73, 0.26, "lids"]],
  },
  et: {
    letters: "40ET", windows: row(4.93, 2.235, 1.77, 6), door: [18.78, 19.47], escape: [3.59, 4.49], emblem: 9.19, ovals: 17.07,
    left: { ...INNER_LEFT, small: [[0.58, 1.26, "pale", false]], sweep: INNER_LEFT.sweep.map((p): Pt => [p[0] + 0.1, p[1]]), louvres: [1.62, 3.14] }, right: INNER_RIGHT,
    cases: [[4.75, 4.75, 0.62, "tank"], [5.01, 6.31, 0.62, "drum"], [6.85, 7.67, 0.4, "plain"], [8.25, 9.55, 0.6, "cross"], [10.35, 10.35, 0.66, "tank"], [11.4, 12.3, 0.45, "gear"], [12.7, 12.7, 0.64, "tank"], [14.5, 14.5, 0.64, "tank"]],
  },
  ed: {
    letters: "40ED", windows: row(7.3, 2.257, 1.79, 5), door: [18.78, 19.5], escape: [5.93, 6.83], emblem: 9.31, ovals: 17.2,
    left: CAB_LEFT,
    right: { front: 1.05, cabWindow: [0.19, 0.88], crewDoor: false, small: [[3.05, 3.73, "dark", true], [4.11, 4.8, "pale", true]], sweep: CAB_RIGHT_SWEEP, louvres: [1.12, 2.6], pale: true, grille: false },
    cases: [[4.75, 5.6, 0.6, "cross"], [6.21, 6.58, 0.35, "plain"], [6.62, 7.8, 0.45, "gear"], [7.85, 8.94, 0.2, "box"], [11.78, 12.89, 0.24, "lids"], [14.4, 14.4, 0.62, "tank"]],
  },
};
/** The saloon windows' sill and head; the end door's opening. */
export const PANE_Y: Pt = [1.97, 2.73];
export const DOOR_Y: Pt = [1.13, 2.77];
/** The door leaves reach below the hem, over the steps. */
const DOOR_FOOT = 0.57;
/** The beige fields' foot and top. */
const FIELD: Pt = [1.05, 2.88];
/** The yellow of the roof's ends. */
const CAP = 0.35;

// ---------------------------------------------------------------------------
// the body

/** The power trailer's lowered deck behind the cab: where it begins and ends, its height, where the full roof is reached again. */
const DECK = { from: 0.52, to: 4.65, y: 3.49, full: 6.4 } as const;
const DECK_ROOF: readonly Pt[] = [[1.355, 3.12], [1.32, 3.25], [1.23, 3.38], [1.04, 3.535], [0.97, 3.555], [0.93, 3.545], [0.88, DECK.y]];
/** How much of the full roof stands at d. */
function roofShare(d: number): number {
  if (d <= DECK.from - 0.06) return 1;
  if (d < DECK.from) return (DECK.from - d) / 0.06;
  if (d <= DECK.to) return 0;
  return d >= DECK.full ? 1 : Math.sin(((d - DECK.to) / (DECK.full - DECK.to)) * (Math.PI / 2));
}
const END_STEPS: readonly number[] = [0.015, 0.05, 0.11, 0.19, 0.28];
/** The kit's body with its roof rounded down at the inner end walls and, on the power trailer, lowered over the deck; `from` the body's start behind the front. */
export function reshaped(b: SliceBody, end: boolean, deck: boolean, from: number): SliceBody {
  const L = b.length, share = (d: number): number => (deck ? roofShare(d + from) : 1);
  const by = (d: number): number => (end ? drawnIn(L - d) : drawnIn(Math.min(d, L - d)));
  const more = [...END_STEPS.map((t) => L - t), ...(end ? [] : END_STEPS), ...(deck ? [DECK.from - 0.06, DECK.from, DECK.to, 5.0, 5.35, 5.8, DECK.full].map((d) => d - from) : [])];
  const stations = [...b.stations, ...more].map((d) => Math.round(d * 1000) / 1000).sort((p, q) => p - q);
  return {
    ...b,
    stations: stations.filter((d, i) => i === 0 || d - stations[i - 1]! > 1e-6),
    C: (d) => DECK.y + (BODY.C - DECK.y) * share(d) - by(d),
    arcProfile: (d) => ROOF.map((p, i): Pt => { const k = share(d), q = DECK_ROOF[i]!; return roofPoint([q[0] + (p[0] - q[0]) * k, q[1] + (p[1] - q[1]) * k], by(d)); }),
  };
}

// ---------------------------------------------------------------------------
// paint on the sides

/** Loose triangles read from the left, [u, v] from (d, y): on side s of a car whose front lies at e. */
function read(m: MeshBuilder, X: At, e: number, s: number, mat: string, tris: readonly Pt[], d: number, y: number, proud = 0.005): void {
  m.facets(mat, tris.map(([u, v]): Vec3 => { const yy = y + v; return [X(d - s * e * u), yy, s * (edgeAt(HALF as Pt[], yy) + proud)]; }), [0, 0.05, s]);
}
function letters(text: string, h: number, w: number, gap: number, stroke: number): Pt[] {
  const half = strokeWidth(text, w, gap) / 2;
  return strokeText(text, -half, 0, h, w, gap, false, stroke).map(([u, v]): Pt => [u, v]);
}
/** Lines of width t through points, as loose triangles. */
function lines(paths: ReadonlyArray<ReadonlyArray<Pt>>, t: number): Pt[] {
  const out: Pt[] = [];
  for (const line of paths) for (let k = 0; k + 1 < line.length; k++) {
    const a = line[k]!, b = line[k + 1]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (-(b[1] - a[1]) / l) * (t / 2), ny = ((b[0] - a[0]) / l) * (t / 2);
    out.push([a[0] + nx, a[1] + ny], [a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny], [a[0] + nx, a[1] + ny], [b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny]);
  }
  return out;
}
/** The railway's round emblem: a ring parted at both sides about the bar with the wheel and rail over and under it. */
function emblem(): Pt[] {
  const arc = (a0: number, a1: number): Pt[] => Array.from({ length: 8 }, (_, i): Pt => { const t = a0 + ((a1 - a0) * i) / 7; return [0.172 * Math.cos(t), 0.172 * Math.sin(t)]; });
  return lines([arc(0.2, Math.PI - 0.2), arc(Math.PI + 0.2, 2 * Math.PI - 0.2), [[-0.17, 0], [0.17, 0]], [[-0.1, 0.066], [0.1, 0.066]], [[0, 0.018], [0, 0.155]], [[-0.095, -0.078], [0.095, -0.078]], [[0, -0.155], [0, -0.018]]], 0.032);
}
/** A thin frame's four strips. */
function frame(m: MeshBuilder, X: At, s: number, mat: string, d0: number, d1: number, y0: number, y1: number, w: number, proud: number): void {
  for (const r of [rect(d0, d0 + w, y0, y1), rect(d1 - w, d1, y0, y1), rect(d0 + w, d1 - w, y0, y0 + w), rect(d0 + w, d1 - w, y1 - w, y1)]) paint(m, X, s, mat, r, proud);
}

/** A louvred panel: its frame standing off the side, then slats lit above and dark below; `halves` side by side; painted by height. */
function louvre(m: MeshBuilder, X: At, s: number, d0: number, d1: number, y0: number, y1: number, slats: number, halves: number, mat: (y: number) => string, proud = 0.008): void {
  const cuts = [y0, ...LINE.filter((y) => y > y0 && y < y1), y1];
  for (let k = 0; k + 1 < cuts.length; k++) paint(m, X, s, mat((cuts[k]! + cuts[k + 1]!) / 2), rect(d0, d1, cuts[k]!, cuts[k + 1]!), proud, proud > 0.01);
  const w = (d1 - d0 - 0.05 * (halves + 1)) / halves, p = (y1 - y0 - 0.08) / slats;
  for (let h = 0; h < halves; h++) {
    const a = d0 + 0.05 + h * (w + 0.05);
    for (let k = 0; k < slats; k++) { const y = y0 + 0.04 + k * p; paint(m, X, s, "louvreDark", rect(a, a + w, y + p * 0.08, y + p * 0.44), proud + 0.004); }
  }
}

function endDoor(m: MeshBuilder, X: At, s: number, d: Pt): void {
  // the frame hanging below the hem, upright from the belly down, its cheeks closing the steps in
  const w = 0.075, foot = DOOR_FOOT - 0.03, belly = BODY.Y;
  // a strip of the frame up the side, 14 mm proud
  const strip = (a: number, b: number, y0: number, y1: number): void => {
    const z = (y: number): number => s * (edgeAt(HALF as Pt[], y) + 0.014);
    m.slab("beige", [[X(a), y0, z(y0)], [X(b), y0, z(y0)], [X(b), y1, z(y1)], [X(a), y1, z(y1)]], [0, 0, -s * 0.03]);
  };
  m.scope("door frame", () => {
    for (const [a, b] of [[d[0] - w, d[0]], [d[1], d[1] + w]] as readonly Pt[]) {
      const x0 = Math.min(X(a), X(b)), x1 = Math.max(X(a), X(b));
      block(m, "caramel", x0, x1, foot, FIELD[0], ...side(s, 1.05, belly + 0.014));
      block(m, "beige", x0, x1, FIELD[0], belly, ...side(s, 1.05, belly + 0.014));
      strip(a, b, belly, 2.83);
    }
    strip(d[0], d[1], 2.77, 2.83);
    block(m, "beigeShade", Math.min(X(d[0] - 0.09), X(d[1] + 0.09)), Math.max(X(d[0] - 0.09), X(d[1] + 0.09)), 2.83, 2.85, ...side(s, 1.34, 1.4));
    block(m, "caramel", Math.min(X(d[0]), X(d[1])), Math.max(X(d[0]), X(d[1])), foot, DOOR_FOOT, ...side(s, 1.05, belly + 0.014));
    // the steps behind the leaves
    block(m, "under", Math.min(X(d[0]), X(d[1])), Math.max(X(d[0]), X(d[1])), DOOR_FOOT + 0.02, 0.76, ...side(s, 0.8, 1.32));
    block(m, "under", Math.min(X(d[0]), X(d[1])), Math.max(X(d[0]), X(d[1])), 0.76, BODY.B + 0.01, ...side(s, 0.8, 1.1));
    paint(m, X, s, "under", rect(d[0], d[1], BODY.B, DOOR_Y[0]), 0.005);
    for (const [a, b] of [[d[0], d[0] + 0.03], [d[1] - 0.03, d[1]]] as readonly Pt[]) paint(m, X, s, "gasket", rect(a, b, DOOR_Y[0], 2.77), 0.004);
  });
  const x0 = Math.min(X(d[0]), X(d[1])) + 0.006, x1 = Math.max(X(d[0]), X(d[1])) - 0.006;
  openable(m, (mm, o) => {
    for (const leaf of doorLeaves(x0, x1, s, { kind: "fold", leaves: 2, from: "low" })) {
      const a = leaf.x0, b = leaf.x1, zAt = (y: number): number => (y <= belly ? belly : edgeAt(HALF as Pt[], y));
      mm.moved(leaf.move(o, s * belly), () => {
        const sheet = (mat: string, y0: number, y1: number): void => mm.slab(mat, [[a, y0, s * (zAt(y0) + 0.006)], [b, y0, s * (zAt(y0) + 0.006)], [b, y1, s * (zAt(y1) + 0.006)], [a, y1, s * (zAt(y1) + 0.006)]], [0, 0, -s * 0.03]);
        const on = (mat: string, poly: readonly Pt[], out: number): void => {
          const pts: Vec3[] = [], at = (p: Pt): Vec3 => [p[0], p[1], s * (zAt(p[1]) + 0.006 + out)];
          for (let k = 1; k + 1 < poly.length; k++) pts.push(at(poly[0]!), at(poly[k]!), at(poly[k + 1]!));
          mm.facets(mat, pts, [0, 0, s]);
        };
        mm.scope("leaf", () => {
          sheet("caramel", DOOR_FOOT, FIELD[0]); sheet("beige", FIELD[0], belly); sheet("beige", belly, 2.762);
          on("caramelShade", rect(a + 0.01, b - 0.01, 0.8, 0.812), 0.003);
          for (const y of [0.72, 1.0, 1.72, 2.42]) on("beigeShade", rect(leaf.x0 === x0 ? b - 0.018 : a, leaf.x0 === x0 ? b : a + 0.018, y - 0.03, y + 0.03), 0.003);
        });
        // the rubber behind the gap to the other leaf
        if (a === x0) mm.slab("gasket", [[b - 0.03, DOOR_FOOT + 0.01, s * (belly - 0.004)], [b + 0.04, DOOR_FOOT + 0.01, s * (belly - 0.004)], [b + 0.04, belly, s * (belly - 0.004)], [b - 0.03, belly, s * (belly - 0.004)]], [0, 0, -s * 0.012]);
        if (a === x0) mm.slab("gasket", [[b - 0.03, belly, s * (belly - 0.004)], [b + 0.04, belly, s * (belly - 0.004)], [b + 0.04, 2.755, s * (zAt(2.755) - 0.004)], [b - 0.03, 2.755, s * (zAt(2.755) - 0.004)]], [0, 0, -s * 0.012]);
        mm.scope("glass", () => {
          const c = (a + b) / 2;
          on("gasket", rounded(c - 0.115, c + 0.115, 1.955, 2.705, 0.114, 4), 0.003);
          on("glass", rounded(c - 0.09, c + 0.09, 1.98, 2.68, 0.089, 4), 0.007);
        });
      });
    }
  });
}

/** Everything painted on one side of a car, `end` the body's inner end. */
function sidePaint(m: MeshBuilder, X: At, e: number, s: number, car: Emu100Car, end: number): void {
  const c = CARS[car], left = s * e < 0, k = left ? c.left : c.right, cab = car === "ep" || car === "ed";
  m.scope("fields", () => {
    // the front's paint back along the cab
    const ys = [BODY.B, ...VEE.map((v) => v[0]), BODY.S];
    if (cab) for (let i = 0; i + 1 < ys.length; i++) paint(m, X, s, frontBand((ys[i]! + ys[i + 1]!) / 2), rect(0.2, k.front, ys[i]!, ys[i + 1]!), 0.004);
    // the beige over the car's ends, its edges swept in to the stone line
    const strip = (edge: readonly Pt[], outer: number): void => {
      for (let i = 0; i + 1 < edge.length; i++) { const a = edge[i]!, b = edge[i + 1]!; paint(m, X, s, "beige", [[outer, a[1]], a, b, [outer, b[1]]], 0.004); }
    };
    strip(k.sweep, k.front);
    strip([[c.door[0] - 0.29, FIELD[1]], [c.door[0] - 0.71, 1.82], [c.door[0] - 0.42, 1.2], [c.door[0] - 0.34, 1.1], [c.door[0] - 0.24, FIELD[0]]], c.door[0]);
    paint(m, X, s, "beige", rect(c.door[0], c.door[1], DOOR_Y[1], FIELD[1]), 0.004);
    paint(m, X, s, "beige", rect(c.door[1], end, FIELD[0], FIELD[1]), 0.004);
  });
  m.scope("gutter", () => {
    const z = side(s, BODY.W * BODY.lean - 0.02, BODY.W * BODY.lean + 0.022), a = cab ? 0.05 : 0.02, b = end - 0.02;
    const x = [Math.min(X(a), X(b)), Math.max(X(a), X(b))];
    block(m, "cream", x[0]!, x[1]!, 2.982, 3.008, z[0], z[1]);
  });
  if (cab) m.scope("cab side", () => {
    const [a, b] = k.cabWindow, y0 = left ? 2.23 : 1.96, y1 = left ? 2.7 : 2.72;
    paint(m, X, s, left ? "yellowShade" : "creamFrame", rounded(a - 0.03, b + 0.03, y0 - 0.03, y1 + 0.03, 0.1), 0.008);
    paint(m, X, s, "cabGlass", rounded(a, b, y0, y1, 0.08), 0.012);
    if (k.crewDoor) {
      frame(m, X, s, "beigeShade", 0.71, 1.29, 1.12, 2.93, 0.01, 0.008);
      paint(m, X, s, "gasket", rounded(0.76, 1.23, 1.98, 2.7, 0.06), 0.008);
      paint(m, X, s, "cabGlass", rounded(0.785, 1.205, 2.005, 2.675, 0.045), 0.012);
      for (const y of [1.3, 1.62, 1.92]) paint(m, X, s, "beigeShade", rect(0.69, 0.73, y - 0.04, y + 0.04), 0.012);
      louvre(m, X, s, 0.8, 1.2, 2.75, 2.9, 3, 1, () => "beige");
      m.rod("steel", [X(1.4), 1.13, s * (edgeAt(HALF as Pt[], 1.13) + 0.05)], [X(1.4), 1.4, s * 1.45], 0.014, 6);
      m.rod("steel", [X(1.4), 1.4, s * 1.45], [X(1.4), 2.39, s * (edgeAt(HALF as Pt[], 2.39) + 0.05)], 0.014, 6);
      for (const y of [1.16, 1.7, 2.35]) block(m, "steel", X(1.4) - 0.012, X(1.4) + 0.012, y - 0.012, y + 0.012, ...side(s, edgeAt(HALF as Pt[], y) - 0.01, edgeAt(HALF as Pt[], y) + 0.05));
      // the vents beside the small windows
      for (const d of [1.81, 4.29]) for (let i = 0; i < 7; i++) paint(m, X, s, "louvreSoft", rect(d, d + 0.11, 2.41 + i * 0.043, 2.426 + i * 0.043), 0.008);
    }
  });
  m.scope("small windows", () => {
    for (const w of k.small) {
      paint(m, X, s, w[2] === "pale" ? "creamFrame" : "gasket", rounded(w[0] - 0.02, w[1] + 0.02, PANE_Y[0] - 0.02, PANE_Y[1] + 0.02, 0.11), 0.008);
      paint(m, X, s, w[2] === "pale" ? "paleGlass" : "glass", rounded(w[0] + 0.01, w[1] - 0.01, PANE_Y[0] + 0.01, PANE_Y[1] - 0.01, 0.09), 0.012);
      if (w[3]) louvre(m, X, s, w[0] + 0.01, w[1] + 0.07, 2.78, 2.98, 5, 1, () => "cream");
    }
  });
  m.scope("louvres", () => {
    const tone = (y: number): string => (y > LINE[1] ? "cream" : y > LINE[0] ? "stone" : "caramel");
    const l = k.louvres;
    if (l) {
      louvre(m, X, s, l[0], l[1], 2.25, 2.965, 12, 2, k.pale ? () => "cream" : tone, 0.022);
      louvre(m, X, s, l[0] - (k.pale ? 0 : 0.06), l[1], 1.09, 2.2, 16, 2, k.pale ? () => "beige" : tone, 0.036);
      // the brackets the lower panel hangs in
      if (!k.pale) for (const d of [l[0] - 0.045, l[1] - 0.045]) for (const y of [1.2, 1.5, 1.95]) paint(m, X, s, "louvreDark", rect(d, d + 0.03, y, y + 0.17), 0.04);
      else for (const y of [1.2, 1.55, 2.0]) paint(m, X, s, "louvreDark", rect(l[1] + 0.03, l[1] + 0.06, y, y + 0.16), 0.008);
    }
    if (k.grille) { frame(m, X, s, "creamShade", 4.45, 5.48, 1.98, 2.82, 0.01, 0.006); louvre(m, X, s, 4.51, 5.42, 2.03, 2.77, 15, 1, () => "cream"); }
  });
  m.scope("escape door", () => {
    const [a, b] = c.escape;
    for (const [y0, y1, mat] of [[1.22, LINE[0], "caramelShade"], [LINE[0], 2.82, "creamShade"]] as ReadonlyArray<readonly [number, number, string]>) for (const d of [a, b - 0.01]) paint(m, X, s, mat, rect(d, d + 0.01, y0, y1), 0.004);
    paint(m, X, s, "caramelShade", rect(a + 0.01, b - 0.01, 1.22, 1.23), 0.004);
    paint(m, X, s, "creamShade", rect(a + 0.01, b - 0.01, 2.81, 2.82), 0.004);
    const w0 = a + 0.1, w1 = b - 0.14;
    paint(m, X, s, "silver", rounded(w0, w1, 1.97, 2.72, 0.1), 0.008);
    for (const [y0, y1] of [[2.0, 2.32], [2.35, 2.69]] as readonly Pt[]) paint(m, X, s, "glass", rounded(w0 + 0.035, w1 - 0.035, y0, y1, 0.05), 0.012);
    const x = [Math.min(X(a - 0.15), X(b + 0.12)), Math.max(X(a - 0.15), X(b + 0.12))], z = edgeAt(HALF as Pt[], 2.85);
    block(m, "creamShade", x[0]!, x[1]!, 2.845, 2.86, ...side(s, z - 0.01, z + 0.02));
    for (const y of [1.45, 1.96]) paint(m, X, s, y < LINE[0] ? "caramelShade" : "creamShade", rect(a - 0.03, a + 0.03, y - 0.04, y + 0.04), 0.009);
  });
  m.scope("saloon windows", () => {
    for (const w of c.windows) paint(m, X, s, "creamFrame", rounded(w[0] - 0.025, w[1] + 0.025, PANE_Y[0] - 0.025, PANE_Y[1] + 0.025, 0.125, 2), 0.003);
  });
  m.scope("marks", () => {
    read(m, X, e, s, "white", emblem(), c.emblem, 1.52);
    read(m, X, e, s, "white", letters(c.letters, 0.058, 0.044, 0.018, 0.012).map((p): Pt => [p[0] - 0.13, p[1]]), c.emblem, 1.155);
    // the alarm lamp under the gutter over the middle windows
    paint(m, X, s, "gasket", rounded(c.emblem - 0.075, c.emblem + 0.075, 2.885, 2.965, 0.03, 2), 0.006);
    paint(m, X, s, "white", rect(c.emblem - 0.04, c.emblem + 0.04, 2.9, 2.94), 0.01);
    // the destination and train name in their three ovals, on the rear end toward the door
    const o = c.ovals;
    frame(m, X, s, "caramelShade", o - 0.4, o + 0.4, 1.41, 1.74, 0.008, 0.004);
    for (const [a, b, mat] of [[-0.36, -0.1, "white"], [-0.07, 0.07, "ovalGreen"], [0.1, 0.36, "ovalGrey"]] as ReadonlyArray<readonly [number, number, string]>) {
      const p = left ? a : -b, q = left ? b : -a;
      paint(m, X, s, "gasket", rounded(o + p - 0.012, o + q + 0.012, 1.488, 1.652, 0.08, 4), 0.005);
      paint(m, X, s, mat, rounded(o + p, o + q, 1.5, 1.64, 0.069, 4), 0.009);
      if (mat === "white") for (const u of [-0.06, 0, 0.06]) paint(m, X, s, "inkPurple", rect(o + (p + q) / 2 + u - 0.018, o + (p + q) / 2 + u + 0.018, 1.545, 1.6), 0.012);
    }
    for (const [u, y, w] of [[0.62, 1.7, 0.2], [0.66, 1.655, 0.28], [0.6, 1.61, 0.05], [0.72, 1.61, 0.06], [0.6, 1.57, 0.05], [0.72, 1.57, 0.06]] as ReadonlyArray<readonly [number, number, number]>) if (o + u + w / 2 < c.door[0] - 0.75 + (1.82 - y) * 0.45) paint(m, X, s, "white", rect(o + u - w / 2, o + u + w / 2, y, y + 0.02), 0.005);
    // the car's place in the set, on its plate beside the door
    paint(m, X, s, "plateWhite", rect(c.door[0] - 0.29, c.door[0] - 0.14, 2.665, 2.8), 0.009);
  });
  m.scope("jacking points", () => {
    for (const d of [2.95, 17.02]) { paint(m, X, s, "louvreDark", rect(d - 0.2, d + 0.2, 0.955, 1.12), 0.007); paint(m, X, s, "caramelShade", rect(d - 0.07, d + 0.17, 0.965, 1.105), 0.011); }
  });
}
function numbers(m: MeshBuilder, X: At, e: number, s: number, car: Emu100Car, digits: string, place: string): void {
  const c = CARS[car];
  m.scope("number", () => {
    read(m, X, e, s, "white", letters(digits, 0.112, 0.066, 0.026, 0.018).map((p): Pt => [p[0] + 0.14, p[1]]), c.emblem, 1.155);
    read(m, X, e, s, "ink", letters(place, 0.09, 0.05, 0.02, 0.014), c.door[0] - 0.215, 2.687, 0.014);
  });
}

// ---------------------------------------------------------------------------
// roof

/** The yellow over a car's ends, from the end wall `L` in toward f, laid on the rounded roof. */
function roofCap(m: MeshBuilder, X: At, at: number, f: number): void {
  const ts = [0, ...END_STEPS, CAP], off = 0.004;
  const ring = (t: number): Pt[] => [[BODY.W * BODY.lean, BODY.S], ...ROOF, [0, BODY.C]].map((p): Pt => { const q = p[0]! === 0 ? [0, BODY.C - drawnIn(t)] : roofPoint([p[0]!, p[1]!], drawnIn(t)); return [q[0]! + (p[0]! / 1.365) * off, q[1]! + ((p[1]! - BODY.S) / 0.8) * off]; });
  const rings = ts.map(ring);
  for (const s of [1, -1]) for (let i = 0; i + 1 < ts.length; i++) for (let j = 0; j + 1 < rings[0]!.length; j++) {
    const P = (k: number, l: number): Vec3 => [X(at + f * ts[k]!) + (ts[k] === 0 ? Math.sign(X(at) - X(at + f)) * 0.003 : 0), rings[k]![l]![1], s * rings[k]![l]![0]];
    const p = rings[i]![j]!, q = rings[i]![j + 1]!, l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    m.facets("capYellow", [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j), P(i + 1, j + 1), P(i, j + 1)], [0, (p[0] - q[0]) / l, (s * (q[1] - p[1])) / l]);
  }
}
/** The end wall's beige between the yellow over it and the caramel under it, the jumper cable's sockets on it. */
function endWall(m: MeshBuilder, X: At, at: number, f: number): void {
  const n = Math.sign(X(at) - X(at + f)), x = X(at) + n * 0.004;
  m.scope("end wall", () => {
    // the gangway's door in its frame
    const flat = (mat: string, q: readonly Pt[], out: number): void => { const pts: Vec3[] = []; for (let k = 1; k + 1 < q.length; k++) for (const p of [q[0]!, q[k]!, q[k + 1]!]) pts.push([X(at) + n * out, p[1], p[0]]); m.facets(mat, pts, [n, 0, 0]); };
    flat("beigeShade", rect(-0.49, 0.49, 1.14, 3.05), 0.004); flat("beige", rect(-0.38, 0.38, 1.16, 2.98), 0.008);
    flat("gasket", rounded(-0.23, 0.23, 1.98, 2.72, 0.1), 0.012); flat("glass", rounded(-0.2, 0.2, 2.01, 2.69, 0.08), 0.016);
    for (const s of [1, -1]) {
      const z: readonly Pt[] = [[0.78, 1.05], [1.31, 1.05], [1.392, 1.4], [1.368, 2.88], [0.78, 2.88]];
      const pts: Vec3[] = [];
      for (let k = 1; k + 1 < z.length; k++) for (const p of [z[0]!, z[k]!, z[k + 1]!]) pts.push([x, p[1], s * p[0]]);
      m.facets("beige", pts, [n, 0, 0]);
      const b = side(s, 1.2, 1.32);
      block(m, "beigeShade", Math.min(x - n * 0.01, x + n * 0.08), Math.max(x - n * 0.01, x + n * 0.08), 1.98, 2.2, b[0], b[1]);
      const q: ReadonlyArray<Pt> = [[1.98, 0.05], [1.75, 0.09], [1.6, 0.14], [1.52, 0.2]];
      for (let k = 0; k + 1 < q.length; k++) m.rod(k > 0 ? "hoseYellow" : "beigeShade", [X(at) + n * q[k]![1], q[k]![0], s * 1.26], [X(at) + n * q[k + 1]![1], q[k + 1]![0], s * 1.26], 0.025, 6, true);
      m.rod("beigeShade", [x + n * 0.012, 1.0, s * 1.36], [x + n * 0.012, 2.98, s * 1.345], 0.016, 6);
    }
  });
}

/** A brown insulator: its sheds on a core. */
function stack(m: MeshBuilder, x: number, z: number, y0: number, y1: number, r: number, mat = "insulatorBrown"): void {
  const n = 4, h = (y1 - y0) / n;
  m.prism(mat, ngon(8, r * 0.55, 0, x, z), y0, y1 - 0.02, false);
  for (let k = 0; k < n; k++) { const y = y0 + h * (k + 0.35), a = ngon(10, r, 0, x, z), b = ngon(10, r * 0.6, 0, x, z); m.cap(mat, a, y, false); m.loft(mat, a, y, b, y + h * 0.4); }
  m.cap("steel", ngon(8, r * 0.6, 0, x, z), y1 - 0.02, false);
  m.prism("steel", ngon(8, r * 0.6, 0, x, z), y1 - 0.02, y1);
}
/** The pantograph's centre behind the front, and its frame's height over the deck. */
export const PANTO = 3.5;
export const PANTO_SEAT = DECK.y;
const FRAME_Y = DECK.y + 0.31;
export function drawPantograph(m: MeshBuilder, x: number, _roofY: number, raised: boolean): void {
  m.scope("insulators", () => { for (const dx of [-0.72, 0.72]) for (const z of [-0.5, 0.5]) stack(m, x + dx, z, DECK.y - 0.01, FRAME_Y - 0.02, 0.12); });
  m.scope("frame", () => { for (const z of [-0.5, 0.5]) block(m, "pantoPale", x - 0.82, x + 0.82, FRAME_Y - 0.022, FRAME_Y + 0.03, z - 0.035, z + 0.035); for (const dx of [-0.72, 0.72]) block(m, "pantoPale", x + dx - 0.04, x + dx + 0.04, FRAME_Y - 0.018, FRAME_Y + 0.026, -0.465, 0.465); });
  singleArm(m, { xc: x, roofY: DECK.y, baseY: FRAME_Y, h: 1, raised, ownInsulators: true });
}
/** The high-voltage gear before the pantograph: the breaker lying across the roof behind the headlamps, its insulators and red cables. */
function deckGear(m: MeshBuilder, X: At): void {
  const Y = DECK.y;
  m.scope("high-voltage gear", () => {
    const x = X(0.95), y = Y + 0.33;
    for (const z of [-0.42, 0.42]) block(m, "boxGrey", x - 0.06, x + 0.06, Y - 0.01, y - 0.06, z - 0.05, z + 0.05);
    m.sweep("breakerPale", "z", ngon(10, 0.09, 0, x, y), -0.5, ngon(10, 0.09, 0, x, y), 0.5);
    for (const z0 of [-0.34, 0.08]) for (let k = 0; k < 4; k++) { const c = ngon(12, 0.125, 0, x, y); m.sweep("insulatorPale", "z", c, z0 + k * 0.07, c, z0 + 0.04 + k * 0.07); }
    for (const [d, z] of [[1.5, -0.55], [1.5, 0.55], [2.1, -0.5], [2.1, 0.5]] as readonly Pt[]) stack(m, X(d), z, Y - 0.01, Y + 0.3, d > 2 ? 0.17 : 0.12);
    const run = (mat: string, r: number, pts: ReadonlyArray<Vec3>): void => { for (let k = 0; k + 1 < pts.length; k++) m.rod(mat, [X(pts[k]![0]), pts[k]![1], pts[k]![2]], [X(pts[k + 1]![0]), pts[k + 1]![1], pts[k + 1]![2]], r, 6, true); };
    run("cableRed", 0.018, [[0.95, Y + 0.33, -0.55], [1.2, Y + 0.42, -0.6], [1.5, Y + 0.3, -0.55], [1.85, Y + 0.38, -0.55], [2.1, Y + 0.3, -0.5]]);
    run("cableRed", 0.018, [[0.95, Y + 0.33, 0.55], [1.2, Y + 0.4, 0.6], [1.5, Y + 0.3, 0.55]]);
    run("steel", 0.02, [[1.5, Y + 0.31, 0.55], [2.1, Y + 0.31, -0.5], [2.72, Y + 0.31, -0.5]]);
    run("steel", 0.02, [[2.1, Y + 0.31, 0.5], [2.72, Y + 0.31, 0.5]]);
    // behind the pantograph: the lead through the roof on the ramp
    stack(m, X(4.95), 0.3, 3.55, 3.84, 0.12);
    run("steel", 0.02, [[4.28, Y + 0.31, 0.45], [4.95, 3.85, 0.3], [5.7, 3.9, 0.25]]);
    for (const d of [5.45, 5.75]) block(m, "boxGrey", X(d) - 0.03, X(d) + 0.03, 3.6, 3.9, 0.18, 0.32);
  });
}
function roof(m: MeshBuilder, X: At, car: Emu100Car): void {
  const span = (d0: number, d1: number): Pt => [Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1))];
  const plan = (d0: number, d1: number, w: number): Ring => { const [a, b] = span(d0, d1); return [[a, w], [b, w], [b, -w], [a, -w]]; };
  const cowl = (d0: number, d1: number, w: number, y0: number, y1: number, lean: number, mat: string): void => m.loft(mat, plan(d0, d1, w), y0, plan(d0 + lean, d1 - lean, w - lean), y1);
  if (car === "ep") return deckGear(m, X);
  m.scope("vents", () => {
    if (car === "em") {
      // the intake hood over the louvres, its flaps down the roof's slope
      cowl(0.74, 1.63, 0.5, 3.66, 3.87, 0.03, "roofGrey");
      cowl(0.8, 1.25, 0.42, 3.86, 3.9, 0.01, "roofDark");
      for (const s of [1, -1]) for (const d of [0.84, 1.36]) { const [a, b] = span(d, d + 0.2); m.sweep("roofDark", "x", [[s * 0.55, 3.66], [s * 0.88, 3.55], [s * 0.89, 3.64], [s * 0.55, 3.76]], a, [[s * 0.55, 3.66], [s * 0.88, 3.55], [s * 0.89, 3.64], [s * 0.55, 3.76]], b); }
      cowl(17.87, 19.0, 0.42, 3.72, 3.86, 0.05, "roofDark");
    } else for (const [d, z] of [[2.0, 0.35], [4.6, 0.35], [7.4, 0.2]] as readonly Pt[]) {
      m.prism("roofDark", ngon(10, 0.08, 0, X(d), z), 3.7, 3.81, false);
      m.cap("roofGrey", ngon(10, 0.12, 0, X(d), z), 3.81, false); m.loft("roofGrey", ngon(10, 0.12, 0, X(d), z), 3.81, ngon(10, 0.08, 0, X(d), z), 3.84);
    }
  });
  if (car === "em") m.scope("resistors", () => {
    // the braking resistors along the crown: a plinth, tilted covers and the round fans between them
    for (const [d0, d1] of [[3.87, 8.99], [10.8, 15.9]] as readonly Pt[]) {
      cowl(d0, d1, 0.62, 3.6, 3.85, 0.04, "roofGrey");
      const n = 3, w = (d1 - d0) / n;
      for (let k = 0; k < n; k++) {
        const a = d0 + k * w + 0.12, b = d0 + (k + 1) * w - 0.42;
        cowl(a, b, 0.5, 3.86, 3.98, 0.07, "coverDark");
        cowl(a - 0.03, b + 0.03, 0.54, 3.845, 3.868, 0.0, "roofDark");
        const c = X(b + 0.2);
        m.prism("coverDark", ngon(12, 0.17, 0, c, 0), 3.84, 3.93);
        for (const s of [1, -1]) block(m, "roofDark", c - 0.03, c + 0.03, 3.84, 3.94, ...side(s, 0.2, 0.5));
      }
    }
  });
}

// ---------------------------------------------------------------------------
// under the floor

const HEM = BODY.B - 0.004;
const HW = 1.24;
function equipment(m: MeshBuilder, X: At, c: CarSpec["cases"][number]): void {
  const [d0, d1, foot, kind] = c, x0 = Math.min(X(d0), X(d1)), x1 = Math.max(X(d0), X(d1));
  const face = (mat: string, s: number, u0: number, u1: number, v0: number, v1: number, out: number): void => { const z = s * (HW + out); m.facets(mat, [[u0, v0, z], [u1, v0, z], [u1, v1, z], [u0, v0, z], [u1, v1, z], [u0, v1, z]], [0, 0, s]); };
  const body = (mat: string, w: number): void => { const r: Ring = [[-w + 0.05, foot], [w - 0.05, foot], [w, foot + 0.05], [w, HEM - 0.03], [-w, HEM - 0.03], [-w, foot + 0.05]]; m.sweep(mat, "x", r, x0, r, x1); };
  /** A reservoir lying along the car. */
  const along = (a: number, b: number, y: number, z: number, r: number, mat: string): void => {
    const big = ngon(12, r, 0, z, y), end = ngon(12, r * 0.72, 0, z, y);
    m.sweep(mat, "x", big, a + 0.06, big, b - 0.06, false); m.sweep(mat, "x", end, a, big, a + 0.06); m.sweep(mat, "x", big, b - 0.06, end, b);
  };
  const across = (x: number, y: number, r: number): void => {
    const big = ngon(12, r, 0, x, y), end = ngon(12, r * 0.6, 0, x, y);
    for (const s of [1, -1]) { extrude(m, "tank", "z", big, side(s, 0.7, HW - 0.07)); if (s > 0) m.sweep("tank", "z", big, HW - 0.07, end, HW); else m.sweep("tank", "z", end, -HW, big, -HW + 0.07); }
    for (const dx of [-r * 0.7, r * 0.7]) for (const s of [1, -1]) block(m, "under", x + dx - 0.02, x + dx + 0.02, y, HEM, ...side(s, 0.8, HW - 0.1));
  };
  if (kind === "slant") {
    // the transformer's bolted cases, the first one's foot rising toward the bogie
    const cuts = [d0, d0 + 1.06, d0 + 1.47, d0 + 2.53, d1];
    for (let k = 0; k + 1 < cuts.length; k++) {
      const a = cuts[k]! + 0.012, b = cuts[k + 1]! - 0.012, q = (d: number): number => (d < d0 + 1.47 ? foot + 0.3 * Math.max(0, 1 - (d - d0) / 1.47) : foot);
      const r = (d: number): Ring => [[-HW, q(d)], [HW, q(d)], [HW, HEM - 0.03], [-HW, HEM - 0.03]];
      if (X(a) < X(b)) m.sweep("caseGrey", "x", r(a), X(a), r(b), X(b)); else m.sweep("caseGrey", "x", r(b), X(b), r(a), X(a));
      for (const s of [1, -1]) face("caseShade", s, Math.min(X(b - 0.05), X(b - 0.035)), Math.max(X(b - 0.05), X(b - 0.035)), foot + 0.04 + (k < 2 ? 0.26 : 0), HEM - 0.08, 0.004);
    }
    m.sweep("caseShade", "x", [[-HW + 0.06, foot + 0.32], [HW - 0.06, foot + 0.32], [HW - 0.06, HEM - 0.05], [-HW + 0.06, HEM - 0.05]], x0 + 0.02, [[-HW + 0.06, foot + 0.32], [HW - 0.06, foot + 0.32], [HW - 0.06, HEM - 0.05], [-HW + 0.06, HEM - 0.05]], x1 - 0.02);
    return;
  }
  if (kind === "tank") return across(X(d0), foot, 0.2);
  if (kind === "drum") {
    for (const s of [1, -1]) {
      along(x0, x1, foot, s * 0.98, 0.22, "tank");
      for (const x of [x0 + 0.25, x1 - 0.25]) block(m, "caseShade", x - 0.03, x + 0.03, foot + 0.17, HEM, ...side(s, 0.94, 1.02));
      for (const v of [0.02, -0.06]) face("plateWhite", s, (x0 + x1) / 2 - 0.12, (x0 + x1) / 2 + 0.12, foot + v, foot + v + 0.035, -0.036);
    }
    return;
  }
  if (kind === "cross") {
    const r = (x1 - x0) / 4;
    for (const x of [x0 + r, x1 - r]) across(x, foot, r * 0.92);
    for (const s of [1, -1]) { block(m, "caseShade", x0 - 0.02, x1 + 0.02, foot + 0.12, foot + 0.16, ...side(s, HW - 0.12, HW - 0.02)); }
    return;
  }
  if (kind === "gear") {
    // pipework, valves and a small machine on their frame
    block(m, "under", x0, x1, foot + 0.15, HEM - 0.02, -0.9, 0.9);
    const n = Math.max(2, Math.round((x1 - x0) / 0.24)), w = (x1 - x0) / n;
    for (const s of [1, -1]) for (let k = 0; k < n; k++) {
      const x = x0 + (k + 0.5) * w, h = [0.34, 0.2, 0.28, 0.24][k % 4]!;
      if (k % 2) { m.prism("caseGrey", ngon(8, w * 0.36, 0, x, s * 1.06), HEM - 0.1 - h, HEM - 0.1); m.cap("caseGrey", ngon(8, w * 0.36, 0, x, s * 1.06), HEM - 0.1 - h, false); }
      else block(m, "caseShade", x - w * 0.36, x + w * 0.36, HEM - 0.06 - h, HEM - 0.06, ...side(s, 0.9, 1.16));
    }
    for (const s of [1, -1]) m.rod("steel", [x0, HEM - 0.09, s * 1.19], [x1, HEM - 0.09, s * 1.19], 0.018, 6);
    return;
  }
  body("caseGrey", HW);
  if (kind === "ribs") { for (const s of [1, -1]) for (let k = 0; k < 7; k++) face("slot", s, x1 - 0.06 - k * 0.075 - 0.03, x1 - 0.06 - k * 0.075, foot + 0.07, HEM - 0.06, 0.005); return; }
  const n = kind === "lids" ? Math.max(2, Math.round((x1 - x0) / 0.8)) : kind === "box" ? 2 : 1, w = (x1 - x0) / n;
  for (const s of [1, -1]) {
    for (let k = 0; k < n; k++) {
      const a = x0 + k * w + 0.03, b = x0 + (k + 1) * w - 0.03;
      block(m, "caseLid", a, b, foot + 0.08, HEM - 0.07, ...side(s, HW - 0.02, HW + 0.016));
      const h = kind === "box" ? (k ? a + 0.07 : b - 0.07) : (a + b) / 2;
      face("slot", s, h - 0.014, h + 0.014, (foot + HEM) / 2 - 0.05, (foot + HEM) / 2 + 0.06, 0.021);
    }
    // the high-voltage triangle
    if (kind === "box") { const c0 = x0 + w * 0.42, y = (foot + HEM) / 2 - 0.06, z = s * (HW + 0.021); m.facets("warning", [[c0 - 0.1, y, z], [c0 + 0.1, y, z], [c0, y + 0.18, z]], [0, 0, s]); m.facets("slot", [[c0 - 0.015, y + 0.03, z + s * 0.004], [c0 + 0.015, y + 0.03, z + s * 0.004], [c0, y + 0.13, z + s * 0.004]], [0, 0, s]); }
  }
}
function underfloor(m: MeshBuilder, X: At, car: Emu100Car, trucks: readonly number[]): void {
  const bar = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  const a = trucks[0]! + 2.0, b = trucks[1]! - 2.0;
  bar("under", a, b, 0.72, HEM, -0.7, 0.7);
  for (const s of [1, -1]) {
    const z = side(s, 1.1, 1.15);
    bar("under", a, b, 0.86, HEM + 0.001, z[0], z[1]);
  }
  CARS[car].cases.forEach((k) => equipment(m, X, k));
  if (car === "ed") for (const s of [1, -1]) for (const d of [9.45, 9.75]) m.rod("caseLid", [X(d), 0.28, s * 1.1], [X(d + 0.45), HEM, s * 1.15], 0.035, 6);
  // the inner ends: head stock, brake cylinder and its hanging pipes
  for (const d of car === "ep" || car === "ed" ? [LENGTH - 0.3] : [0.3, LENGTH - 0.3]) {
    bar("under", d - 0.12, d + 0.12, 0.7, HEM + 0.002, -1.0, 1.0);
    for (const s of [1, -1]) { m.rod("hose", [X(d), 0.72, s * 0.62], [X(d), 0.42, s * 0.55], 0.024, 6); m.rod("hose", [X(d), 0.42, s * 0.55], [X(d), 0.32, s * 0.3], 0.024, 6); }
  }
}

/** All a car carries besides the kit's own body: XB the place of d behind its body's front end, `from` where that lies behind the front, `length` the body's from there. */
export function carFittings(m: MeshBuilder, XB: At, car: Emu100Car, digits: string, place: string, from: number, length: number, trucks: readonly number[]): void {
  const X: At = (d) => XB(d - from), e = Math.sign(XB(0) - XB(1)), cab = car === "ep" || car === "ed";
  m.scope("side paint", () => { for (const s of [1, -1]) m.scope(s > 0 ? "right" : "left", () => { sidePaint(m, X, e, s, car, from + length); numbers(m, X, e, s, car, digits, place); }); });
  m.scope("roof", () => {
    if (cab) m.scope("cab roof", () => {
      const ring: readonly Pt[] = [[BODY.W * BODY.lean, BODY.S], ...ROOF, [0, BODY.C]], a = 0.29, b = 0.45;
      for (const s of [1, -1]) for (let j = 0; j + 1 < ring.length; j++) {
        const p = ring[j]!, q = ring[j + 1]!, l = Math.hypot(q[0] - p[0], q[1] - p[1]), up = (r: Pt): Pt => [r[0] + (r[0] / 1.365) * 0.004, r[1] + ((r[1] - BODY.S) / 0.8) * 0.004], u = up(p), v = up(q);
        m.facets("orange", [[X(a), u[1], s * u[0]], [X(b), u[1], s * u[0]], [X(b), v[1], s * v[0]], [X(a), u[1], s * u[0]], [X(b), v[1], s * v[0]], [X(a), v[1], s * v[0]]], [0, (p[0] - q[0]) / l, (s * (q[1] - p[1])) / l]);
      }
    });
    else { roofCap(m, X, 0, 1); endWall(m, X, 0, 1); }
    roofCap(m, X, from + length, -1); endWall(m, X, from + length, -1);
    roof(m, X, car);
  });
  m.scope("underfloor", () => underfloor(m, X, car, trucks.map((d) => d + from)));
}
/** The kit's `drawDoor` for a car: its own end door. */
export const doorOf = (from: number) => (m: MeshBuilder, _b: SliceBody, X: At, s: number, d0: number, d1: number): boolean => { endDoor(m, (d) => X(d - from), s, [d0 + from, d1 + from]); return true; };

// ---------------------------------------------------------------------------
// the BREL BX1 bogie: a frame dropped between its raised ends, chevron rubber springs over the axle
// boxes, air springs on the dropped middle, the damper and traction arm under it

export const BOGIE = { half: 1.3, r: 0.43 } as const;
const TOP: readonly Pt[] = [[0, 0.585], [0.52, 0.585], [0.9, 0.86], [1.62, 0.86]];
const LOW: readonly Pt[] = [[0, 0.4], [0.6, 0.4], [0.98, 0.67], [1.62, 0.67]];
export function drawBogie(m: MeshBuilder, xc: number): void {
  // 22 sides put a flat, not a corner, on the rail
  const N = 22, half = BOGIE.half, r = BOGIE.r, ay = r * Math.cos(Math.PI / N);
  for (const dx of [-half, half]) m.scope("wheelset", () => {
    const x = xc + dx, axle = ngon(8, 0.08, 0, x, ay);
    m.sweep("steel", "z", axle, -0.9, axle, 0.9);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, r, 0, x, ay), side(s, 0.665, 0.8));
      extrude(m, "wheelPlate", "z", ngon(14, r * 0.82, 0, x, ay), side(s, 0.8, 0.818));
    }
  });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const z = side(s, 0.88, 1.06);
      for (const e of [-1, 1]) {
        const at = (p: readonly Pt[]): Ring => p.map((q): [number, number] => [xc + e * q[0], q[1]]);
        if (e > 0) plate(m, "bogieFrame", at(TOP), at(LOW), z[0], z[1]); else plate(m, "bogieFrame", at(TOP).reverse(), at(LOW).reverse(), z[0], z[1]);
        const x = xc + e * half;
        m.scope("axle box", () => {
          // the box's casting reaches out past the wheel, its slotted end the lifting stop; the round cover
          const arm: Ring = [[x - e * 0.62, 0.42], [x - e * 0.3, 0.27], [x + e * 0.42, 0.27], [x + e * 0.42, 0.44], [x + e * 0.14, 0.54], [x - e * 0.2, 0.54]];
          extrude(m, "bogieLight", "z", e > 0 ? arm : arm.map((_, i): [number, number] => arm[arm.length - 1 - i]!), side(s, 0.9, 1.08));
          extrude(m, "bogieFrame", "z", ngon(12, 0.145, 0, x, ay - 0.015), side(s, 1.08, 1.115));
          extrude(m, "bogieLight", "z", ngon(10, 0.095, 0, x, ay - 0.015), side(s, 1.115, 1.135));
          const q = [x + e * 0.24, x + e * 0.36], zf = s * 1.085;
          m.facets("slot", [[q[0]!, 0.325, zf], [q[1]!, 0.325, zf], [q[1]!, 0.38, zf], [q[0]!, 0.325, zf], [q[1]!, 0.38, zf], [q[0]!, 0.38, zf]], [0, 0, s]);
        });
        // the chevron rubbers between box and frame, their pale plates
        for (const k of [-1, 1]) m.sweep("rubberSpring", "z", [[x + k * 0.06 - 0.055, 0.535], [x + k * 0.06 + 0.055, 0.535], [x + k * 0.13 + 0.055, 0.675], [x + k * 0.13 - 0.055, 0.675]], z[0] + 0.02, [[x + k * 0.06 - 0.055, 0.535], [x + k * 0.06 + 0.055, 0.535], [x + k * 0.13 + 0.055, 0.675], [x + k * 0.13 - 0.055, 0.675]], z[1] - 0.02);
        for (const k of [-1, 1]) block(m, "bogieLight", x + k * 0.135 - 0.075, x + k * 0.135 + 0.075, 0.7, 0.8, ...side(s, 1.05, 1.085));
        // the upright damper at the frame's end
        const xd = xc + e * 1.6;
        m.rod("damper", [xd, 0.42, s * 1.13], [xd, 0.82, s * 1.13], 0.032, 8);
        block(m, "bogieFrame", xd - 0.04, xd + 0.04, 0.76, 0.84, ...side(s, 1.05, 1.16));
        // brake units before the wheels' treads
        block(m, "caseShade", xc + e * (half - 0.62) - 0.07, xc + e * (half - 0.62) + 0.07, 0.34, 0.6, ...side(s, 0.42, 0.8));
        // the lateral links up to the body
        m.rod("bogieLight", [xc + e * 0.5, 0.42, s * 1.1], [xc + e * 0.5, HEM, s * 1.12], 0.016, 6);
      }
      // the traction arm under the frame, its round end toward the front
      m.rod("bogieLight", [xc - 0.42, 0.245, s * 1.02], [xc + 0.02, 0.235, s * 1.02], 0.035, 8);
      extrude(m, "bogieLight", "z", ngon(10, 0.085, 0, xc + 0.05, 0.235), side(s, 0.95, 1.09));
      for (const dx of [-0.05, 0.1]) m.rod("bogieLight", [xc + dx, 0.24, s * 1.0], [xc + dx, 0.41, s * 1.0], 0.022, 6);
      m.scope("air spring", () => {
        const at = (q: number): Ring => ngon(14, q, 0, xc, s * 0.94);
        m.cap("bogieLight", at(0.36), 0.58, false);
        m.prism("bogieLight", at(0.36), 0.58, 0.61);
        m.cap("rubberSpring", at(0.32), 0.605, false);
        m.loft("rubberSpring", at(0.32), 0.605, at(0.4), 0.68, false);
        m.loft("rubberSpring", at(0.4), 0.68, at(0.4), 0.78, false);
        m.loft("rubberSpring", at(0.4), 0.78, at(0.33), 0.86, false);
        m.cap("under", at(0.37), 0.86, false);
        m.prism("under", at(0.37), 0.86, HEM);
      });
    }
    for (const x of [-0.32, 0.32]) block(m, "bogieFrame", xc + x - 0.12, xc + x + 0.12, 0.42, 0.57, -0.9, 0.9);
  });
}
