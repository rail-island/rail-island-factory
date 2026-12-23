// The ICN's cars behind the nose (sbbIcnNose.ts): the black window band between the red fields at the
// doors, the dark door frames, the class strips, the company's mark, the white roof slope with its
// louvres under the red strip and the flat grey roof, the deep dark skirts and the bogies.
//
// Measured on the photographs in assets/sbb-icn/SOURCES.md: the joint seen square from the side (233
// px/m), the end car of 500 001 through the nose's cameras, the restaurant and first-class cars from
// Olten. End cars by d behind the coupling plane at the nose, middle cars by d behind their front wall.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";
import { extrude } from "./dieselParts.ts";
import { ARROWS, BODY, JOIN, ROOF, sideZ } from "./sbbIcnNose.ts";

type At = (d: number) => number;
/** The kinds of car: `end`, `second` and `first` with a door at each end, `service` and `restaurant` with one passenger door and a service door, the pantograph over the other end. */
export type IcnCar = "end" | "second" | "first" | "service" | "restaurant";

// ---------------------------------------------------------------------------
// layout

/** The end car's and a middle car's rear wall. */
export const END_LENGTH = 26.75, MIDDLE_LENGTH = 26.4;
/** The band the windows and the doors' red fields stand in. */
export const BAND: Pt = [1.83, 2.65];
/** A door leaf's sill and head, the dark frame round it, its window: sill, head, width. */
export const DOOR_Y: Pt = [0.76, 3.03];
const FRAME = 0.09;
export const LEAF = 0.905;
export const LEAF_GLASS = [1.86, 2.81, 0.58] as const;
/** The door leaves nearest a square end begin 0.305 m from it, behind the blue strip. */
const INSET = 0.305, STRIP = 0.215, RED = 0.34;
export const FRONT_DOOR: Pt = [5.96, 5.96 + LEAF];
export const rearDoor = (length: number): Pt => [length - INSET - LEAF, length - INSET];
const windows = (first: number, pitch: number, n: number): Pt[] => Array.from({ length: n }, (_, k): Pt => [first + k * pitch - 0.69, first + k * pitch + 0.69]);
/** The windows' spans, frames included. */
export const WINDOWS: Record<IcnCar, Pt[]> = {
  end: windows(8.02, 1.93, 9),
  second: windows(4.44, 1.93, 11),
  first: windows(5.1, 2.05, 10),
  service: [...windows(2.9, 2.06, 6), ...windows(17.4, 2, 4)],
  restaurant: [...windows(2.9, 2.06, 6), ...windows(17.4, 2, 4)],
};
/** The crew's narrow door in the service and restaurant cars. */
const SERVICE_DOOR: Pt = [14.02, 14.8];
/** The pantograph's place over the end without a passenger door. */
export const PANTOGRAPH = 2.75;

// ---------------------------------------------------------------------------
// paint on the sides

/** A convex polygon [d, y] on side s, `proud` off the side (between its folds). */
function flat(m: MeshBuilder, X: At, s: number, mat: string, poly: readonly Pt[], proud: number): void {
  const pts: Vec3[] = [];
  for (let i = 1; i + 1 < poly.length; i++) for (const k of [0, i, i + 1]) pts.push([X(poly[k]![0]), poly[k]![1], s * (sideZ(poly[k]![1]) + proud)]);
  m.facets(mat, pts, [0, 0, s]);
}
const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
function rounded(d0: number, d1: number, y0: number, y1: number, r: number): Pt[] {
  const out: Pt[] = [], c: ReadonlyArray<readonly [number, number, number]> = [[d1 - r, y0 + r, -90], [d1 - r, y1 - r, 0], [d0 + r, y1 - r, 90], [d0 + r, y0 + r, 180]];
  for (const k of c) for (let i = 0; i <= 3; i++) { const a = ((k[2] + 30 * i) * Math.PI) / 180; out.push([k[0] + r * Math.cos(a), k[1] + r * Math.sin(a)]); }
  return out;
}
/** Triangles read from the left, [u, v] from (d, y) on side s of a car whose front lies at e. */
function read(m: MeshBuilder, X: At, e: number, s: number, mat: string, tris: readonly Pt[], d: number, y: number, proud = 0.005): void {
  m.facets(mat, tris.map((t): Vec3 => [X(d - s * e * t[0]), y + t[1], s * (sideZ(y + t[1]) + proud)]), [0, 0, s]);
}
const letters = (text: string, h: number, w: number, gap: number, stroke: number): Pt[] => strokeText(text, 0, 0, h, w, gap, false, stroke).map((t): Pt => [t[0], t[1]]);
const fan = (poly: readonly Pt[]): Pt[] => { const out: Pt[] = []; for (let i = 1; i + 1 < poly.length; i++) out.push(poly[0]!, poly[i]!, poly[i + 1]!); return out; };

/** The railway's red field with its white arrows and "SBB CFF FFS" behind it, over the rear bogie. */
function company(m: MeshBuilder, X: At, e: number, s: number, length: number): void {
  m.scope("company", () => {
    const y = 1.255, back = length - 4.5, long = 3.65, d = s * e > 0 ? back : back - long;
    read(m, X, e, s, "red", fan(rect(0, 1.02, 0, 0.34)), d, y, 0.004);
    const mark: Pt[] = [];
    for (const p of ARROWS) for (const k of [1, -1]) mark.push(...fan(p.map((q): Pt => [0.7 + k * q[0] * 1.15, 0.17 + q[1] * 1.15])));
    read(m, X, e, s, "white", mark, d, y, 0.008);
    read(m, X, e, s, "lettering", letters("SBB CFF FFS", 0.235, 0.155, 0.062, 0.04), d - s * e * 1.2, y + 0.052, 0.005);
  });
}

/** The strip between a door and the car's end: the class's figure, a pictogram, the eye on yellow, the door's button. */
function classStrip(m: MeshBuilder, X: At, e: number, s: number, d0: number, d1: number, figure: string): void {
  flat(m, X, s, "signBlue", rect(d0, d1, BAND[0], BAND[1]), 0.004);
  const left = (d0 + d1) / 2 + s * e * 0.075;
  read(m, X, e, s, "signWhite", letters(figure, 0.2, 0.15, 0, 0.034), left, 2.4, 0.008);
  read(m, X, e, s, "signWhite", fan(rect(0, 0.15, 0, 0.15)), left, 1.96, 0.008);
  read(m, X, e, s, "signBlue", fan(rect(0.018, 0.132, 0.018, 0.132)), left, 1.96, 0.012);
  read(m, X, e, s, "signWhite", fan(rect(0.055, 0.095, 0.03, 0.12)), left, 1.96, 0.016);
  read(m, X, e, s, "yellow", fan(rect(0.04, 0.11, 0, 0.07)), left, 1.86, 0.008);
  flat(m, X, s, "signBlue", rect((d0 + d1) / 2 - 0.045, (d0 + d1) / 2 + 0.045, 1.64, 1.73), 0.004);
}

/** The dark frame round a door, its red fields' paint, the gutter over it, the step's grille under it. */
function doorway(m: MeshBuilder, X: At, s: number, leaf: Pt, gutter: Pt): void {
  const [a, b] = [leaf[0] - FRAME, leaf[1] + FRAME], top = DOOR_Y[1] + FRAME;
  for (const [d0, d1] of [[a, leaf[0]], [leaf[1], b]] as const) for (const [y0, y1] of [[0.74, BODY.A], [BODY.A, BODY.Y], [BODY.Y, DOOR_Y[1]]] as const) flat(m, X, s, "frameDark", rect(d0, d1, y0, y1), 0.0065);
  flat(m, X, s, "frameDark", [[a, DOOR_Y[1]], [b, DOOR_Y[1]], [b, top - 0.06], [b - 0.06, top], [a + 0.06, top], [a, top - 0.06]], 0.0065);
  const z = side(s, sideZ(3.14) - 0.02, sideZ(3.14) + 0.028);
  block(m, "white", Math.min(X(gutter[0]), X(gutter[1])), Math.max(X(gutter[0]), X(gutter[1])), 3.145, 3.168, z[0], z[1]);
  flat(m, X, s, "slotDark", rect(leaf[0] + 0.05, leaf[1] - 0.05, 0.54, 0.6), 0.005);
}

/** Everything on one side of a car. */
function sidePaint(m: MeshBuilder, X: At, e: number, s: number, car: IcnCar, length: number): void {
  const end = car === "end", oneDoor = car === "service" || car === "restaurant", rear = rearDoor(length), front: Pt = end ? FRONT_DOOR : [INSET, INSET + LEAF];
  const yellow = car === "first" || car === "service", figure = yellow ? "1" : "2", split = 2.43;
  /** A door's red field, its upper part yellow in the first class. */
  const field = (d0: number, d1: number, first = yellow): void => {
    flat(m, X, s, "red", rect(d0, d1, BAND[0], first ? split : BAND[1]), 0.004);
    if (first) flat(m, X, s, "yellow", rect(d0, d1, split, BAND[1]), 0.004);
  };
  const rearField = car === "restaurant" ? SERVICE_DOOR[0] - 0.06 : rear[0] - FRAME - RED;
  const bandFrom = end ? FRONT_DOOR[1] + FRAME + 0.24 : oneDoor ? 0.29 : front[1] + FRAME + RED;
  m.scope("window band", () => flat(m, X, s, "frameBlack", rect(bandFrom, rearField, BAND[0], BAND[1]), 0.004));
  m.scope("door fields", () => {
    field(rearField, rear[0] - FRAME, yellow);
    if (end) field(5.21, front[0] - FRAME);
    else if (!oneDoor) field(front[1] + FRAME, bandFrom);
    else flat(m, X, s, "yellow", rect(0.1, 0.29, BAND[0], BAND[1]), 0.004);
  });
  m.scope("doorways", () => {
    doorway(m, X, s, rear, [length - 1.5, length]);
    if (end) doorway(m, X, s, front, [front[0] - 0.14, front[1] + 0.14]);
    else if (!oneDoor) doorway(m, X, s, front, [0, 1.5]);
  });
  m.scope("class strips", () => {
    classStrip(m, X, e, s, rear[1] + FRAME, length - 0.005, figure);
    if (end) classStrip(m, X, e, s, front[1] + FRAME + 0.01, bandFrom, figure);
    else if (!oneDoor) classStrip(m, X, e, s, 0.005, STRIP, figure);
  });
  if (!end && !oneDoor) m.scope("vent", () => {
    // the ventilation grille in the first window's place
    flat(m, X, s, "caseGrey", rounded(1.7, 2.2, 1.86, 2.62, 0.12), 0.008);
    for (let i = 0; i < 8; i++) flat(m, X, s, "slotDark", rect(1.75 + i * 0.053, 1.779 + i * 0.053, 1.93, 2.55), 0.011);
  });
  if (oneDoor) m.scope("service door", () => {
    const [a, b] = SERVICE_DOOR, k = 0.014;
    for (const [d0, d1, y0, y1] of [[a, a + k, 1.1, BODY.Y], [a, a + k, BODY.Y, 3.05], [b - k, b, 1.1, BODY.Y], [b - k, b, BODY.Y, 3.05], [a + k, b - k, 3.036, 3.05], [a + k, b - k, 1.1, 1.114]] as const) flat(m, X, s, "seamDark", rect(d0, d1, y0, y1), 0.007);
    flat(m, X, s, "frameBlack", rounded(a + 0.26, a + 0.52, 1.88, 2.86, 0.1), 0.008);
    flat(m, X, s, "glass", rounded(a + 0.285, a + 0.495, 1.905, 2.835, 0.08), 0.012);
    const z = side(s, sideZ(3.14) - 0.02, sideZ(3.14) + 0.025);
    block(m, "white", Math.min(X(a - 0.05), X(b + 0.05)), Math.max(X(a - 0.05), X(b + 0.05)), 3.13, 3.15, z[0], z[1]);
  });
  if (car === "restaurant") m.scope("restaurant", () => read(m, X, e, s, "red", letters("Restaurant", 0.34, 0.4, 0.07, 0.042), s * e > 0 ? 21.9 : 17.2, 2.72, 0.005));
  m.scope("small lettering", () => {
    // the data panel behind the first door, the marks at the white's foot
    const d = end ? 8.4 : 6.2;
    for (let i = 0; i < 4; i++) flat(m, X, s, "lettering", rect(d - 0.26, d + (i % 2 ? 0.1 : 0.24), 1.36 - i * 0.055, 1.376 - i * 0.055), 0.004);
    for (const q of end ? [9.6, 17.4] : [2.9, 9.8, 19.6]) flat(m, X, s, "lettering", rect(q, q + 0.2, 1.05, 1.075), 0.004);
  });
}

// ---------------------------------------------------------------------------
// the roof

/** The roof's height at a half width. */
const roofY = (z: number): number => { for (let i = 0; i + 1 < ROOF.length; i++) { const p = ROOF[i]!, q = ROOF[i + 1]!; if (z >= q[1]) return q[0] + ((p[0] - q[0]) * (z - q[1])) / (p[1] - q[1]); } return ROOF[ROOF.length - 1]![0]; };
/** The half width at a height over the gutter. */
export const roofZ = (y: number): number => { for (let i = 0; i + 1 < ROOF.length; i++) { const p = ROOF[i]!, q = ROOF[i + 1]!; if (y <= q[0]) return q[1] + ((p[1] - q[1]) * (q[0] - y)) / (q[0] - p[0]); } return 0; };
/** Paint on the roof between two half widths, its spans at the lower and at the upper edge; cut where the roof folds. */
function onRoof(m: MeshBuilder, X: At, s: number, mat: string, low: Pt, high: Pt, zLow: number, zHigh: number, proud: number): void {
  const cuts = [zLow, ...ROOF.map((p) => p[1]).filter((z) => z < zLow - 1e-4 && z > zHigh + 1e-4), zHigh];
  for (let i = 0; i + 1 < cuts.length; i++) {
    const a = cuts[i]!, b = cuts[i + 1]!, ya = roofY(a), yb = roofY(b), l = Math.hypot(yb - ya, a - b), ny = (a - b) / l, nz = (yb - ya) / l;
    const at = (z: number, k: 0 | 1): Vec3 => { const t = (zLow - z) / (zLow - zHigh); return [X(low[k] + (high[k] - low[k]) * t), roofY(z) + ny * proud, s * (z + nz * proud)]; };
    const p = at(a, 0), q = at(a, 1), r = at(b, 1), t = at(b, 0);
    m.facets(mat, [p, q, r, p, r, t], [0, ny, s * nz]);
  }
}
/** The louvres in the slope at a car's end: two fields of long slots, a small opening ahead of each; `d` the end wall, `k` the way into the car. */
function louvres(m: MeshBuilder, X: At, s: number, d: number, k: number): void {
  const span = (a: number, b: number): Pt => (k > 0 ? [d + a, d + b] : [d - b, d - a]);
  m.scope("louvres", () => {
    for (const a of [0.42, 1.42]) {
      for (let i = 0; i < 3; i++) { const y = 3.545 + i * 0.048; onRoof(m, X, s, "slotDark", span(a, a + 0.78), span(a, a + 0.78), roofZ(y), roofZ(y + 0.024), 0.004); }
      onRoof(m, X, s, "slotDark", span(a - 0.15, a - 0.05), span(a - 0.15, a - 0.05), roofZ(3.6), roofZ(3.64), 0.004);
    }
    onRoof(m, X, s, "seamDark", span(2.32, 2.334), span(2.32, 2.334), roofZ(3.48), roofZ(3.7), 0.003);
  });
}

function roof(m: MeshBuilder, X: At, car: IcnCar, length: number): void {
  const end = car === "end", from = end ? JOIN : 0, collector = car === "service" || car === "restaurant";
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  for (const s of [1, -1]) m.scope(s > 0 ? "slope right" : "slope left", () => {
    for (let i = 0; i + 1 < ROOF.length; i++) {
      const p = ROOF[i]!, q = ROOF[i + 1]!, a: Vec3 = [X(from), p[0], s * p[1]], b: Vec3 = [X(length), p[0], s * p[1]], c: Vec3 = [X(length), q[0], s * q[1]], d: Vec3 = [X(from), q[0], s * q[1]];
      m.facets(i < 2 ? "white" : i === 2 ? "red" : "roofCap", [a, b, c, a, c, d], [0, p[1] - q[1], s * (q[0] - p[0])]);
    }
    // the crease along the slope
    onRoof(m, X, s, "seamPale", [from, length], [from, length], roofZ(3.474), roofZ(3.484), 0.003);
    if (end) louvres(m, X, s, JOIN - 0.1, 1);
    else if (!collector) louvres(m, X, s, 0, 1);
    louvres(m, X, s, length, -1);
    if (collector) m.scope("cable slot", () => {
      // the dark slot down which the pantograph's cable enters the car, its red insulators
      onRoof(m, X, s, "slotDark", [1.72, 2.12], [0.72, 1.3], roofZ(3.5), 0.86, 0.005);
      for (const d of [1.15, 1.5]) m.rod("insulatorRed", [X(d), roofY(1.0) + 0.02, s * 1.0], [X(d + 0.12), roofY(1.04) + 0.06, s * 1.08], 0.045, 6);
      // a slanting joint in the slope behind it
      onRoof(m, X, s, "seamDark", [10.2, 10.214], [8.6, 8.614], roofZ(3.3), roofZ(3.7), 0.003);
    });
    // the flat roof's slatted covers over the equipment
    m.scope("covers", () => {
      const covers = end ? [5.4, 8.6, 13.4, 18.2, 23.0] : collector ? [6.2, 11.0, 16.4, 22.4] : [0.9, 6.2, 11.4, 16.6, 23.6];
      covers.forEach((d, i) => {
        const w = i === 0 && end ? 1.9 : 1.6;
        onRoof(m, X, s, "slotDark", [d, d + w], [d, d + w], 0.8, 0.26, 0.004);
        for (let k = 0; k < 6; k++) onRoof(m, X, s, "roofCap", [d + 0.03, d + w - 0.03], [d + 0.03, d + w - 0.03], 0.785 - k * 0.086, 0.735 - k * 0.086, 0.009);
      });
      for (const d of end ? [7.8, 12.0, 16.8, 21.6] : [4.9, 9.9, 15.2, 20.4]) onRoof(m, X, s, "seamDark", [d, d + 0.02], [d, d + 0.02], 0.88, 0, 0.004);
    });
  });
  for (const d of end ? [length] : [0, length]) m.scope("end wall", () => endWall(m, X, d, d === 0 ? -1 : 1));
  if (!end && car !== "second") m.scope("roof line", () => {
    // the high-voltage line between the two pantograph cars on its insulators
    const y = 3.97, z = 0.34, d0 = collector ? PANTOGRAPH + 1.75 : 0.15, d1 = length - 0.15, n = 6;
    m.rod("cable", [X(d0), y, z], [X(d1), y, z], 0.022, 6);
    for (let i = 0; i <= n; i++) { const d = d0 + 0.1 + ((d1 - d0 - 0.2) * i) / n; m.rod("caseGrey", [X(d), 3.78, z], [X(d), y, z], 0.03, 6); }
    if (collector) for (const zz of [-0.12, 0.22]) { m.prism("insulatorRed", ngon(10, 0.13, 0, X(14.6), zz), 3.8, 4.02); m.prism("caseGrey", ngon(8, 0.06, 0, X(14.6), zz), 4.02, 4.09); }
  });
  if (end) m.scope("aerials", () => {
    // the low aerials and cases behind the cab and over the inner end
    cube("caseDark", 6.1, 6.4, 3.79, 3.89, -0.1, 0.1); cube("caseDark", 11.2, 11.6, 3.79, 3.92, 0.2, 0.5);
    cube("caseDark", length - 2.2, length - 1.8, 3.79, 3.93, -0.5, -0.2); cube("caseGrey", length - 1.1, length - 0.7, 3.79, 3.93, -0.18, 0.18);
  });
  // the plinth over the pantograph's bed
  if (collector) m.scope("plinth", () => cube("roofCap", PANTOGRAPH - 1.65, PANTOGRAPH + 1.65, 3.752, 3.862, -0.87, 0.87));
}
/** The plain second-class car standing alone, which the kit gives a pantograph. */
export function lonePlinth(m: MeshBuilder, X: At): void {
  m.scope("plinth", () => block(m, "roofCap", Math.min(X(PANTOGRAPH - 1.65), X(PANTOGRAPH + 1.65)), Math.max(X(PANTOGRAPH - 1.65), X(PANTOGRAPH + 1.65)), 3.752, 3.862, -0.87, 0.87));
}

/** A car's square end closed up to the roof, dark, the rubbing strips and cable ends at its corners. */
function endWall(m: MeshBuilder, X: At, d: number, out: number): void {
  const e = Math.sign(X(0) - X(1)), n: Vec3 = [-out * e, 0, 0], x = X(d + out * 0.004);
  const half: Pt[] = [[1.02, sideZ(1.02)], [BODY.Y, BODY.W], ...ROOF];
  const ring: Pt[] = [...half, ...half.slice(0, half.length - 1).reverse().map((p): Pt => [p[0], -p[1]])], pts: Vec3[] = [];
  for (let i = 1; i + 1 < ring.length; i++) pts.push([x, ring[0]![0], ring[0]![1]], [x, ring[i]![0], ring[i]![1]], [x, ring[i + 1]![0], ring[i + 1]![1]]);
  m.facets("endDark", pts, n);
  const cube = (mat: string, k0: number, k1: number, y0: number, y1: number, z0: number, z1: number): void => { const p = X(d + out * k0), q = X(d + out * k1); block(m, mat, Math.min(p, q), Math.max(p, q), y0, y1, z0, z1); };
  for (const s of [1, -1]) {
    const z = side(s, 1.24, 1.3);
    cube("rubber", -0.02, 0.08, 0.5, 3.1, z[0], z[1]);
    // the cables' plugs at the corner, their ends hanging down
    for (const y of [2.6, 1.72, 0.98]) {
      m.rod("cable", [X(d + out * 0.04), y, s * 1.335], [X(d + out * 0.06), y - 0.3, s * 1.335], 0.032, 6);
      m.rod("cable", [X(d + out * 0.06), y - 0.3, s * 1.335], [X(d + out * 0.12), y - 0.44, s * 1.32], 0.026, 6);
    }
  }
}

// ---------------------------------------------------------------------------
// under the floor

/** An outline [d, y] drawn as a plate between z0 and z1 on side s. */
function sheet(m: MeshBuilder, X: At, s: number, mat: string, poly: readonly Pt[], z0: number, z1: number): void {
  const ring = poly.map((p): [number, number] => [X(p[0]), p[1]]);
  let sum = 0;
  for (let i = 0; i < ring.length; i++) { const a = ring[i]!, b = ring[(i + 1) % ring.length]!; sum += a[0] * b[1] - b[0] * a[1]; }
  extrude(m, mat, "z", sum > 0 ? ring : ring.map((_, i): [number, number] => ring[ring.length - 1 - i]!), side(s, z0, z1));
}

export const BOGIE = { half: 1.35, r: 0.46 } as const;
/** Half the kit's opening in the skirts over a bogie. */
const OPENING = BOGIE.half + BOGIE.r + 0.25;
function underfloor(m: MeshBuilder, X: At, car: IcnCar, trucks: readonly number[], length: number): void {
  const end = car === "end", { A, B } = BODY, [t0, t1] = [trucks[0]!, trucks[1]!], a = t0 + OPENING, b = t1 - OPENING;
  const in0 = sideZ(B) - 0.045, out0 = sideZ(B);
  for (const s of [1, -1]) m.scope("skirt", () => {
    // the skirts' slanting ends beside the bogies
    const lean = (d: number, k: number, foot: number, top: number): void => sheet(m, X, s, "skirt", [[d, B], [d + k * foot, B], [d + k * top, A], [d, A]], in0, out0);
    // (beside the end car's first bogie a hollow curve close behind the wheel)
    if (end) sheet(m, X, s, "skirt", [[a, B], [a - 0.38, B], [a - 0.28, 0.6], [a - 0.28, 0.82], [a - 0.4, A], [a, A]], in0, out0);
    else lean(a, -1, 0.1, 0.32);
    lean(b, 1, 0.1, 0.32);
    lean(t1 + OPENING, -1, 0.02, 0.24);
    if (!end) lean(t0 - OPENING, 1, 0.02, 0.24);
    // the covers along it: their joints, dark openings with slats, small marks
    const n = 9, w = (b - a) / n;
    for (let i = 1; i < n; i++) flat(m, X, s, "slotDark", rect(a + w * i - 0.012, a + w * i + 0.012, B + 0.02, A - 0.01), 0.004);
    for (const i of end ? [2, 4, 6] : [1, 4, 7]) {
      flat(m, X, s, "caseDark", rect(a + w * i + 0.12, a + w * (i + 1) - 0.12, B + 0.1, A - 0.12), 0.005);
      for (let k = 0; k < 4; k++) flat(m, X, s, "skirt", rect(a + w * i + 0.14, a + w * (i + 1) - 0.14, B + 0.15 + k * 0.085, B + 0.185 + k * 0.085), 0.01);
    }
    for (let i = 0; i < n; i++) flat(m, X, s, "signWhite", rect(a + w * (i + 0.5), a + w * (i + 0.5) + 0.05, A - 0.07, A - 0.035), 0.012);
  });
  m.scope("frame", () => {
    // the closed pan of the equipment cases between the skirts
    const pan: Ring = [[-1.12, 0.29], [1.12, 0.29], [1.3, B - 0.03], [1.3, B + 0.004], [-1.3, B + 0.004], [-1.3, B - 0.03]];
    const x0 = Math.min(X(a - 0.02), X(b + 0.02)), x1 = Math.max(X(a - 0.02), X(b + 0.02));
    m.sweep("under", "x", pan, x0, pan, x1);
  });
  void length;
}

/** All a car carries besides the kit's own body: XB the place of d behind its body's front end; `turned` a car standing with its pantograph end to the rear. */
export function carFittings(m: MeshBuilder, XB: At, car: IcnCar, bodyLength: number, trucks: readonly number[], turned = false): void {
  const from = car === "end" ? JOIN : 0, length = bodyLength + from, X0: At = (d) => XB(d - from), X: At = turned ? (d) => X0(length - d) : X0;
  const e = Math.sign(X(0) - X(1)), e0 = Math.sign(X0(0) - X0(1));
  m.scope("side paint", () => { for (const s of [1, -1]) m.scope(s > 0 ? "right" : "left", () => { sidePaint(m, X, e, s, car, length); company(m, X0, e0, s, length); }); });
  m.scope("roof", () => roof(m, X, car, length));
  m.scope("underfloor", () => underfloor(m, X0, car, trucks.map((d) => d + from), length));
}

// ---------------------------------------------------------------------------
// the bogies: 2.7 m between the axles, 920 mm wheels, a motor on each inner axle

function wheelset(m: MeshBuilder, x: number, motored: boolean): void {
  const N = 18, r = BOGIE.r, ay = r * Math.cos(Math.PI / N);
  m.scope("wheelset", () => {
    const axle = ngon(8, 0.08, 0, x, ay);
    m.sweep("steel", "z", axle, -0.92, axle, 0.92);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, r, 0, x, ay), side(s, 0.665, 0.8));
      extrude(m, "wheelPlate", "z", ngon(14, r * 0.8, 0, x, ay), side(s, 0.8, 0.818));
      extrude(m, "wheel", "z", ngon(8, 0.12, 0, x, ay), side(s, 0.818, 0.855));
      if (!motored) extrude(m, "damper", "z", ngon(12, 0.3, 0, x, ay), side(s, 0.3, 0.4));
    }
  });
}
/** The axle box at x, its arm toward `k`, the coil on it under the frame's horn, the upright damper outside. */
function axleBox(m: MeshBuilder, x: number, s: number, k: number, top: number): void {
  const ay = BOGIE.r * Math.cos(Math.PI / 18);
  m.scope("axle box", () => {
    extrude(m, "bogieLight", "z", ngon(10, 0.17, 0, x, ay), side(s, 0.862, 1.13));
    extrude(m, "bogieFrame", "z", ngon(8, 0.1, 0, x, ay), side(s, 1.13, 1.18));
    const arm: Array<[number, number]> = [[x + k * 0.1, ay - 0.1], [x + k * 0.1, ay + 0.1], [x + k * 0.74, 0.52], [x + k * 0.74, 0.38]];
    extrude(m, "bogieLight", "z", k < 0 ? arm : arm.map((_, i): [number, number] => arm[3 - i]!), side(s, 0.92, 1.07));
    m.prism("spring", ngon(10, 0.115, 0, x, s * 1.0), ay + 0.12, top - 0.13, false);
    const xd = x - k * 0.27;
    m.rod("damper", [xd, 0.33, s * 1.15], [xd, 0.62, s * 1.15], 0.05, 8);
    m.rod("rail", [xd, 0.62, s * 1.15], [xd, top - 0.04, s * 1.15], 0.028, 6);
    block(m, "bogieLight", Math.min(x, xd - k * 0.04), Math.max(x, xd - k * 0.04), 0.3, 0.38, ...side(s, 1.0, 1.2));
    block(m, "bogieFrame", xd - 0.05, xd + 0.05, top - 0.07, top + 0.02, ...side(s, 1.0, 1.2));
  });
}

/** A motored bogie with its tilting bolster under the body. */
export function icnBogie(m: MeshBuilder, xc: number): void {
  const { half, r } = BOGIE, top = r + 0.36, under = BODY.A - 0.008;
  for (const k of [-1, 1]) wheelset(m, xc + k * half, true);
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      // the side beam in one outline, dropped between the axles
      const hi: readonly Pt[] = [[0, 0.6], [0.5, 0.6], [0.76, top], [half + 0.38, top]], lo: readonly Pt[] = [[half + 0.38, top - 0.15], [half - 0.24, top - 0.19], [0.56, 0.3], [0, 0.3]];
      for (const k of [-1, 1]) {
        const p = [...hi, ...lo].map((q): [number, number] => [xc + k * q[0], q[1]]);
        extrude(m, "bogieFrame", "z", k < 0 ? p : p.map((_, i): [number, number] => p[p.length - 1 - i]!), side(s, 0.9, 1.1));
        axleBox(m, xc + k * half, s, -k, top);
        // the brake's calliper, the sand pipe ahead of the wheel, the cable to the axle box
        block(m, "caseDark", xc + k * (half - 0.64) - 0.08, xc + k * (half - 0.64) + 0.08, 0.32, 0.64, ...side(s, 0.56, 0.89));
        m.rod("caseGrey", [xc + k * (half + 0.46), 0.68, s * 0.9], [xc + k * (half + 0.51), 0.22, s * 0.76], 0.02, 6);
        m.rod("caseGrey", [xc + k * (half + 0.51), 0.22, s * 0.76], [xc + k * (half + 0.42), 0.09, s * 0.74], 0.02, 6);
        const x = xc + k * (half + 0.1), loop: Vec3[] = [[x, top - 0.02, s * 1.12], [x + k * 0.16, 0.56, s * 1.19], [x + k * 0.05, 0.4, s * 1.2]];
        for (let i = 0; i < 2; i++) m.rod("cable", loop[i]!, loop[i + 1]!, 0.016, 5);
        // the tilting bolster's coils between the beam and the body
        const c = ngon(12, 0.17, 0, xc + k * 0.24, s * 1.0);
        m.prism("spring", c, 0.6, under - 0.1);
        m.prism("bogieLight", ngon(12, 0.2, 0, xc + k * 0.24, s * 1.0), under - 0.1, under);
      }
      // the rail brake between the wheels on its hangers
      block(m, "caseDark", xc - 0.58, xc + 0.58, 0.07, 0.18, ...side(s, 0.68, 0.8));
      for (const k of [-0.46, 0.4]) block(m, "bogieFrame", xc + k, xc + k + 0.06, 0.18, 0.33, ...side(s, 0.7, 0.94));
      // the yaw damper from the beam to its bracket on the body
      m.rod("damper", [xc - 0.6, 0.72, s * 1.21], [xc + 0.05, 0.72, s * 1.21], 0.055, 8);
      m.rod("rail", [xc + 0.05, 0.72, s * 1.21], [xc + 0.52, 0.72, s * 1.21], 0.03, 8);
      block(m, "bogieLight", xc + 0.48, xc + 0.6, 0.5, 0.79, ...side(s, 1.085, 1.25));
      block(m, "bogieLight", xc - 0.7, xc - 0.58, 0.62, under, ...side(s, 1.112, 1.25));
    }
    // the bolster, the motors and their gear fill the frame, so that no daylight shows under the floor
    block(m, "caseDark", xc - 0.85, xc + 0.85, 0.6, 0.95, -0.72, 0.72);
    block(m, "bogieFrame", xc - 0.3, xc + 0.3, 0.86, under - 0.02, -0.88, 0.88);
    for (const x of [-0.3, 0.3]) block(m, "bogieFrame", xc + x - 0.13, xc + x + 0.13, 0.33, 0.58, -0.9, 0.9);
    for (const k of [-1, 1]) block(m, "bogieFrame", xc + k * (half + 0.33) - 0.04, xc + k * (half + 0.33) + 0.04, top - 0.14, top - 0.02, -0.9, 0.9);
  });
  m.scope("motors", () => { for (const k of [-1, 1]) { const c = ngon(10, 0.25, 0, xc + k * (half - 0.44), 0.5); m.sweep("caseDark", "z", c, -0.52, c, 0.52); } });
}
