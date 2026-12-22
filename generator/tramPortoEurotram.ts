// Metro do Porto's Eurotram, MP001 to MP072 of 2002 (docs/models/recognisable-trams.md):
// a bowed, raked windscreen under a silver hood with the display, over a dark dash panel
// with clear lamp units in its corners and a jutting silver bumper with pads and a coupler
// slot; the yellow belt sweeps up beside the screen into the cornice, round a cab side
// window with a curved front edge. Two cabs, both ends alike. Every place was read off four
// photographs whose cameras were solved together (MP 006, 019, 032, 050; within 2 px),
// scaled to the published 35 m and 2.65 m. d is metres back from the tip, u from the nose.

import type { BusFace } from "./busFace.ts";
import type { CabNose, NoseLayer } from "./cabNose.ts";
import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { letter } from "./facePatch.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { flankLetters } from "./tramEurotram.ts";
import { wiperBar } from "./tramSkoda15t.ts";
import { block, side } from "./vehicleParts.ts";
import type { TramCtx, TramWindow, WorldTramSpec } from "./worldTramKit.ts";
import { arm, bogies, lay, lowFloor } from "./worldTramShapes.ts";

type P2 = [number, number];

const HW = 1.325;
/** The face runs back to the first joint but for a strip of the pillar. */
const JOIN = 3.0;
/** The belt's foot and head, the cornice's foot and head (the roof's foot). */
const [BELT0, BELT1, CORNICE, EAVE] = [0.73, 1.005, 2.51, 2.93];
const FLOOR = 0.17;
const HEIGHT = 3.42;
const SECTION: P2[] = [[HW, FLOOR], [HW, EAVE], [1.3, 3.06], [1.22, 3.2], [1.08, 3.31], [0.87, 3.38], [0.45, HEIGHT]];
/** The body's half width by height. */
const HALF: P2[] = SECTION.map(([z, y]) => [y, z]);

/** The yellow arch: its front edge along the hood, screen and dash, its rear edge round the side window; [y, d]. */
const ARCH: P2[] = [[0.76, 0.66], [1.035, 0.78], [1.4, 0.97], [1.758, 1.18], [2.1, 1.47], [2.5, 1.88], [2.637, 2.08], [2.78, 2.36], [2.876, 2.64], [EAVE, 3.0]];
const WINDOW: P2[] = [[1.02, 0.99], [1.1, 1.02], [1.261, 1.118], [1.491, 1.293], [1.706, 1.477], [1.905, 1.67], [2.058, 1.839], [2.205, 2.015], [2.375, 2.238], [2.468, 2.433], [2.503, 2.6]];
/** The seam between the side window and the pillar, the seam behind the bumper. */
const [PILLAR, BUMPER] = [2.633, 1.03];
/** The dash's foot, the screen's foot and head. */
const [DASH, FOOT, HEAD] = [0.795, 1.05, 2.55];

/** The bow of the end in plan: a parabola, then a tight corner into the side. */
const bow = (lat: number, y: number): number => {
  const hw = edgeAt(HALF, y);
  const s = Math.min(1, Math.max(0, (lat - hw + 0.175) / 0.175));
  return (y < 0.75 ? 0.29 : 0.235) * lat * lat + 0.2 * (1 - Math.sqrt(1 - s * s));
};

const arc = (r: number, k: number): number => r * (1 - Math.sqrt(Math.max(0, 1 - Math.min(1, Math.max(0, k)) ** 2)));
/** A rounded rectangle on the face, its half width narrowing upward by `lean` a metre. */
const pane = (lat: number, y: number, hw: number, y0: number, y1: number, r: number, lean = 0): boolean => {
  const w = hw - lean * (y - y0);
  const drop = arc(r, (Math.abs(lat) - w + r) / r);
  return Math.abs(lat) <= w && y >= y0 + drop && y <= y1 - drop;
};

/** Whether a point is ahead of the yellow arch. */
const ahead = (d: number, y: number): boolean => d <= edgeAt(ARCH, y);
/** The black surround's head: rounded down at the corners, where the hood comes round it. */
const head = (lat: number): number => HEAD - 0.03 * lat * lat - arc(0.26, (Math.abs(lat) - 0.98) / 0.26);
const lampUnit = (lat: number, y: number): boolean => Math.abs(lat) >= 0.72 + (y - DASH) * 0.5;

const LAYERS: NoseLayer[] = [
  // the yellow from the belt up beside the screen to the cornice
  { mat: "body", name: "arch", where: { y: [BELT1, CORNICE] }, inside: (q) => q.y >= BELT1 && q.y <= CORNICE && q.d <= edgeAt(WINDOW, q.y) + 0.02 },
  // the hood and the dash: all that stands ahead of the arch
  { mat: "roof", name: "hood", where: { y: [2.2, EAVE] }, inside: (q) => q.y >= 2.2 && q.y <= EAVE && ahead(q.d, q.y) },
  { mat: "skirt", name: "bumper", where: { y: [FLOOR, DASH] }, inside: (q) => q.y <= DASH && (q.y <= BELT0 || q.d <= 0.66) },
  { mat: "dash", name: "dash", where: { y: [DASH, 1.2] }, inside: (q) => q.y >= DASH && q.y <= 1.2 && ahead(q.d, q.y) },
  { mat: "ribbon", name: "screen surround", where: { y: [FOOT, HEAD] }, inside: (q) => q.y >= FOOT && q.y <= head(q.lat) && ahead(q.d, q.y) },
  { mat: "glass", name: "windscreen", where: { face: true, y: [1.13, 2.46] }, inside: (q) => pane(q.lat, q.y, 1.13, 1.13, 2.455, 0.16) },
  { mat: "desk", name: "desk", where: { face: true, y: [1.13, 1.5] }, inside: (q) => Math.abs(q.lat) < 0.95 && q.y >= 1.13 && q.y <= 1.13 + 0.33 * Math.sqrt(1 - (q.lat / 0.95) ** 2) },
  { mat: "display", name: "display", where: { face: true, y: [2.69, 3.0] }, inside: (q) => pane(q.lat, q.y, 1.0, 2.7, 2.99, 0.07, 0.12) },
  { mat: "lampClear", name: "lamp units", where: { face: true, y: [DASH, 0.945] }, inside: (q) => q.lat < 0 && q.y >= DASH + 0.004 && q.y <= 0.945 && lampUnit(q.lat, q.y) && ahead(q.d, q.y) },
  { mat: "lampClear", name: "lamp units", where: { face: true, y: [DASH, 0.945] }, inside: (q) => q.lat > 0 && q.y >= DASH + 0.004 && q.y <= 0.945 && lampUnit(q.lat, q.y) && ahead(q.d, q.y) },
  { mat: "glass", name: "cab side window", where: { y: [1.02, 2.503] }, inside: (q) => q.y >= 1.02 && q.y <= 2.503 && q.d >= edgeAt(WINDOW, q.y) && q.d <= PILLAR - 0.02 },
  { mat: "pillar", name: "pillar", where: { side: true, y: [BELT1, CORNICE] }, inside: (q) => q.y >= BELT1 && q.y <= CORNICE && q.d >= PILLAR },
];

/** Thin strokes on the face along [lat, y] points, `w` wide. */
function hairline(n: CabNose, mat: string, pts: readonly P2[], w = 0.014, proud = 0.004): void {
  n.decal(mat, pts.slice(1).flatMap((b, i): P2[] => {
    const a = pts[i]!;
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [nx, ny] = [(-(b[1] - a[1]) / l) * (w / 2), ((b[0] - a[0]) / l) * (w / 2)];
    const q: P2[] = [[a[0] + nx, a[1] + ny], [a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny]];
    return [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!];
  }), proud);
}
const steps = (a: number, b: number, k: number): number[] => Array.from({ length: k + 1 }, (_, i) => a + ((b - a) * i) / k);

/** The metro's mark: two arches joined by a trough, in a ring. */
function mark(n: CabNose, lat: number, y: number, r: number): void {
  const ring = steps(0, 2 * Math.PI, 24).map((t): P2 => [lat + r * Math.cos(t), y + r * Math.sin(t)]);
  hairline(n, "mark", ring, r * 0.17, 0.006);
  const k = r * 0.52;
  const wave: P2[] = [[-1, -0.42], [-1, 0.2], [-0.84, 0.42], [-0.5, 0.42], [-0.34, 0.2], [-0.34, -0.2], [-0.18, -0.42], [0.18, -0.42], [0.34, -0.2], [0.34, 0.2], [0.5, 0.42], [0.84, 0.42], [1, 0.2], [1, -0.42]];
  hairline(n, "mark", wave.map(([a, b]): P2 => [lat + a * k, y + b * k]), r * 0.15, 0.006);
}

/** A flat polygon on the body's side: [u, y] corners, standing `proud` off it. */
function plate(m: MeshBuilder, X: (u: number) => number, mat: string, s: number, pts: readonly P2[], proud = 0.005): void {
  m.slab(mat, pts.map(([u, y]): Vec3 => [X(u), y, s * (HW + proud)]), [0, 0, -s * (proud + 0.02)]);
}
const box = (a: number, b: number, y0: number, y1: number): P2[] => [[a, y0], [b, y0], [b, y1], [a, y1]];
const oval = (u: number, y: number, a: number, b: number, k = 10): P2[] => Array.from({ length: k }, (_, i): P2 => [u + a * Math.cos((2 * Math.PI * i) / k), y + b * Math.sin((2 * Math.PI * i) / k)]);

/** The bogie skirt's vents about `u`: half moons curving away from the middle, a lens in three between them. */
function vents(m: MeshBuilder, X: (u: number) => number, s: number, u: number, reach: readonly [number, number]): void {
  for (const [k, off] of [[-1, reach[0]], [1, reach[1]]] as const) {
    const at = (a: number, y: number): P2 => [u + k * (off + a), y];
    plate(m, X, "vent", s, [at(-0.055, 0.395), at(0.0, 0.42), at(0.045, 0.47), at(0.06, 0.52), at(0.055, 0.575), at(0.0, 0.5)]);
  }
  const lens = (a: number): number => 0.135 * Math.sqrt(1 - (a / 0.14) ** 2);
  plate(m, X, "vent", s, [[u - 0.032, 0.43 - lens(0.032)], [u + 0.032, 0.43 - lens(0.032)], [u + 0.032, 0.43 + lens(0.032)], [u - 0.032, 0.43 + lens(0.032)]]);
  for (const k of [-1, 1]) plate(m, X, "vent", s, [0.055, 0.1, 0.13].map((a): P2 => [u + k * a, 0.43 - lens(a)]).concat([0.13, 0.1, 0.055].map((a): P2 => [u + k * a, 0.43 + lens(a)])));
}

/** The round yellow fairing on the cornice at the cab's top corner. */
function cameraPod(m: MeshBuilder, x: number, s: number): void {
  const [y, a, b, out, k] = [2.725, 0.15, 0.095, 0.115, 12];
  const at = (t: number, f: number): Vec3 => { const c = Math.cos((f * Math.PI) / 2); return [x + a * c * Math.cos(t), y + b * c * Math.sin(t), s * (HW - 0.01 + out * Math.sin((f * Math.PI) / 2))]; };
  for (let i = 0; i < k; i++) for (const [f, g] of [[0, 0.4], [0.4, 0.75], [0.75, 1]] as const) {
    const [t, w] = [(2 * Math.PI * i) / k, (2 * Math.PI * (i + 1)) / k];
    const q = [at(t, f), at(w, f), at(w, g), at(t, g)] as const;
    const mid = (t + w) / 2;
    const n: Vec3 = [Math.cos(mid) * (1 - (f + g) / 2), Math.sin(mid) * (1 - (f + g) / 2), s * ((f + g) / 2)];
    m.facets("body", g === 1 ? [q[0], q[1], q[2]] : [q[0], q[1], q[2], q[0], q[2], q[3]], n);
  }
}

/** The bumper's steel pads: a flat plate level with the tip, its housing sloping back into the bumper with the red reflector on it. */
function pads(m: MeshBuilder, n: CabNose): void {
  const [y0, y1] = [0.405, 0.625];
  for (const s of [-1, 1]) {
    const X = (d: number) => n.s.e * (n.s.xTip - d);
    const Z = (lat: number) => -n.s.e * s * lat;
    const skin = (lat: number, y: number): number => n.at(n.uAt(s * lat, y), y).d;
    const P = (lat: number, y: number, d: number): Vec3 => [X(d), y, Z(lat)];
    const [a, b, c] = [0.515, 0.81, 1.1];
    const [da, db, dc] = [skin(a, 0.5) + 0.01, 0.014, skin(c, 0.5) + 0.01];
    const face = (mat: string, pts: Vec3[], nn: Vec3): void => m.facets(mat, pts.slice(2).flatMap((p, i) => [pts[0]!, pts[i + 1]!, p]), nn);
    const e = n.s.e;
    face("skirt", [P(a, y0, db), P(b, y0, db), P(b, y1, db), P(a, y1, db)], [e, 0, 0]);
    face("skirt", [P(b, y0, db), P(c, y0 + 0.05, dc), P(c, y1 - 0.03, dc), P(b, y1, db)], [e * (c - b), 0, Math.sign(Z(1)) * (dc - db)]);
    face("skirt", [P(a, y0, db), P(a, y1, db), P(a, y1, da), P(a, y0, da)], [0, 0, -Math.sign(Z(1))]);
    face("padShade", [P(a, y0, db), P(b, y0, db), P(b, y0 - 0.07, skin(b, y0 - 0.07) + 0.004), P(a, y0 - 0.02, skin(a, y0 - 0.02) + 0.004)], [e * 0.4, -1, 0]);
    face("padShade", [P(b, y0, db), P(c, y0 + 0.05, dc), P(b, y0 - 0.07, skin(b, y0 - 0.07) + 0.004)], [e * 0.4, -1, 0]);
    face("skirt", [P(a, y1, db), P(b, y1, db), P(b, y1 + 0.02, skin(b, y1 + 0.02) + 0.004), P(a, y1 + 0.02, skin(a, y1 + 0.02) + 0.004)], [e * 0.2, 1, 0]);
    face("skirt", [P(b, y1, db), P(c, y1 - 0.03, dc), P(b, y1 + 0.02, skin(b, y1 + 0.02) + 0.004)], [e * 0.2, 1, 0]);
    // the slivers between its inner end and its sloping top and foot
    face("skirt", [P(a, y1, db), P(a, y1, da), P(a, y1 + 0.02, skin(a, y1 + 0.02) + 0.004)], [0, 0, -Math.sign(Z(1))]);
    face("skirt", [P(a, y0, db), P(a, y0, da), P(a, y0 - 0.02, skin(a, y0 - 0.02) + 0.004)], [0, 0, -Math.sign(Z(1))]);
    m.slab("pad", [P(0.53, 0.42, 0), P(0.79, 0.42, 0), P(0.79, 0.61, 0), P(0.53, 0.61, 0)], [-e * 0.02, 0, 0]);
    // the reflector on the slope
    const on = (lat: number, y: number): Vec3 => P(lat, y, db + ((lat - b) / (c - b)) * (dc - db) - 0.006);
    face("reflector", [on(0.92, 0.485), on(1.02, 0.485), on(1.02, 0.575), on(0.92, 0.575)], [e * (c - b), 0, Math.sign(Z(1)) * (dc - db)]);
  }
}

const NUMBER = ["MP", "006"] as const;

const FACE: BusFace = {
  face: {
    dJoin: JOIN,
    dSide: 1.6,
    profile: [
      [FLOOR, 0.09], [0.25, 0.025], [0.36, 0], [0.62, 0], [0.69, 0.025], [0.738, 0.085], [DASH, 0.265], [0.945, 0.315], [1.0, 0.36], [FOOT, 0.43],
      [1.21, 0.5], [1.45, 0.62], [1.74, 0.8], [2.0, 1.01], [2.25, 1.245], [HEAD, 1.55], [2.72, 1.75], [3.0, 2.1], [3.2, 2.42], [3.31, 2.68], [3.38, 2.87], [HEIGHT, JOIN],
    ],
    corner: [[FLOOR, 0.3], [HEIGHT, 0.3]],
    cornerDepth: [[FLOOR, 0.3], [HEIGHT, 0.3]],
    // the plan's own bow in place of the slice's round corner
    reshape: (lat, y) => edgeAt(FACE.face.profile, y) + bow(lat, y),
    rows: [0.25, 0.36, 0.62, 0.69, 0.738, DASH, 0.945, FOOT, 1.21, 1.45, 1.74, 2.0, 2.25, HEAD, 2.72, 3.0, 3.2, 3.31, 3.38],
    cols: [6, 6, 1, 2],
    tolerance: 0.008,
    roofFrom: EAVE,
    panes: [],
    layers: LAYERS,
    // the inner lamps white, the outer ones red: both cabs carry both
    lamps: [-1, 1].flatMap((s): Array<[number, number, number, string]> => [[s * 0.89, 0.868, 0.062, "lampHead"], [s * 1.06, 0.868, 0.055, "lampRed"]]),
    fittings: (m, n) => {
      const X = (d: number) => n.s.e * (n.s.xTip - d);
      m.scope("route", () => { letter(m, n, "ledGreen", "E", -0.72, 2.78, 0.125, 0.004, true); letter(m, n, "ledGreen", "Aeroporto", 0.1, 2.78, 0.125, 0.004, true); });
      m.scope("name", () => letter(m, n, "lettering", "Metro do Porto", 0, 0.835, 0.088, 0.004));
      m.scope("mark", () => mark(n, -0.02, 2.24, 0.165));
      m.scope("number", () => {
        letter(m, n, "body", NUMBER[0], -0.91, 2.29, 0.085, 0.004);
        letter(m, n, "body", NUMBER[1], -0.91, 2.18, 0.085, 0.004);
        flankLetters(m, n, "body", NUMBER[0], 2.9, 2.32, 0.085, HW);
        flankLetters(m, n, "body", NUMBER[1], 2.9, 2.21, 0.085, HW);
      });
      m.scope("wiper", () => { wiperBar(m, n, [0.31, 1.03], [-0.18, 1.19], 0.016); wiperBar(m, n, [0.05, 1.13], [-1.02, 1.16], 0.012); });
      m.scope("bumper seams", () => {
        for (const s of [-1, 1]) {
          hairline(n, "seamGrey", [0.18, 0.36, 0.62, 0.69, 0.738].map((y): P2 => [s * 0.48, y]));
          hairline(n, "seamGrey", [0.18, 0.36, 0.62, 0.69, 0.738].map((y): P2 => [s * 1.205, y]));
        }
      });
      m.scope("coupler slot", () => n.plate("vent", 0, 0.492, ([[-0.09, -1], [0.09, -1], [0.125, -0.6], [0.135, 0], [0.125, 0.6], [0.09, 1], [-0.09, 1], [-0.125, 0.6], [-0.135, 0], [-0.125, -0.6]] as P2[]).map(([a, b]) => [a, b * 0.052]), 0.004, 0.02));
      m.scope("pads", () => pads(m, n));
      m.scope("camera pods", () => { for (const s of [-1, 1]) cameraPod(m, X(2.83), s); });
      m.scope("side seams", () => {
        for (const s of [-1, 1]) {
          plate(m, X, "seamGrey", s, box(BUMPER - 0.007, BUMPER + 0.007, 0.19, BELT0), 0.003);
          plate(m, X, "seamGold", s, box(PILLAR - 0.006, PILLAR + 0.006, BELT0, BELT1), 0.003);
          plate(m, X, "seamGold", s, box(PILLAR - 0.006, PILLAR + 0.006, CORNICE, EAVE - 0.02), 0.003);
          plate(m, X, "seamGrey", s, box(2.915, 2.925, 1.23, 1.675), 0.003);
          plate(m, X, "lampAmber", s, oval(2.105, 0.81, 0.095, 0.04), 0.008);
          vents(m, X, s, 2.09, [0.8, 0.82]);
        }
      });
      // the louvres at the hood's crown, in three fields
      m.scope("hood louvres", () => {
        for (const [a, b] of [[-0.78, -0.3], [-0.22, 0.22], [0.3, 0.78]] as const) for (const y of [3.325, 3.345, 3.365, 3.385]) hairline(n, "vent", steps(a, b, 4).map((l): P2 => [l, y]), 0.011, 0.006);
      });
    },
  },
  bands: [[FLOOR, BELT0, "skirt"], [BELT0, BELT1, "body"], [BELT1, CORNICE, "ribbon"], [CORNICE, EAVE, "body"]],
  roof: "roof",
};

/** Cab, long, short, long, short, long, cab: 35 m over the bumpers, with the joints. */
const SECTIONS = [3.183, 7.402, 1.94, 7.402, 1.94, 7.402, 3.183].map((l) => l * (35 - 6 * 0.425) / 32.452);
const GAP = 0.425;
const LONG = SECTIONS[1]!;
const SHORT = SECTIONS[2]!;
/** A door leaf's places on a long module. */
const DOOR: P2 = [0.5, 1.955];
const DOORS: P2[] = [DOOR, [LONG - DOOR[1], LONG - DOOR[0]]];

const COLORS = {
  skirt: "#a7a9ab", body: "#f6c70d", ribbon: "#1c1f22", pillar: "#4b5056", dash: "#474c51", roof: "#8d9296", bellows: "#8b8a86", desk: "#3e474d",
  ledGreen: "#9ad84a", lettering: "#c3c7c9", mark: "#3a62c4", lampClear: "#a3a097", reflector: "#d8402c", pad: "#94979a", vent: "#191b1d", padShade: "#7c7f82",
  seamGrey: "#5b5e61", seamGold: "#a98608", steel: "#4a4c4e", wheel: "#3b3d3f", deck: "#33373a", deckPanel: "#75797d", doorLamp: "#8e3423", sign: "#141619", signText: "#8fd042",
};

/** What each module carries on its sides and roof. */
function detail({ m, X }: TramCtx, i: number): void {
  const l = lay(SECTIONS, GAP);
  const at = (u: number) => X(l.at(i, u));
  const [long, short] = [i % 2 === 1, i === 2 || i === 4];
  for (const s of [-1, 1]) m.scope(s > 0 ? "right" : "left", () => {
    if (short) {
      vents(m, at, s, SHORT / 2, [0.79, 0.79]);
      plate(m, at, "lampAmber", s, oval(SHORT / 2, 0.81, 0.075, 0.035), 0.008);
      m.scope("sign", () => {
        plate(m, at, "sign", s, box(SHORT / 2 - 0.42, SHORT / 2 + 0.42, 2.675, 2.825), 0.006);
        const [h, w, gap] = [0.075, 0.045, 0.0135];
        const strokes = strokeText("Aeroporto", -strokeWidth("Aeroporto", w, gap) / 2, 2.715, h, w, gap, false, 0.011);
        m.facets("signText", strokes.map(([a, y]): Vec3 => [at(SHORT / 2) + s * a, y, s * (HW + 0.01)]), [0, 0, s]);
      });
    }
    if (!long) return;
    for (const [a, b] of DOORS) {
      // the step under the leaf, the gutter over it, the lamp above
      block(m, "skirt", at(b), at(a), 0.2, 0.235, ...side(s, HW - 0.03, HW + 0.055));
      plate(m, at, "vent", s, box(a - 0.02, b + 0.02, 2.612, 2.626), 0.012);
      plate(m, at, "doorLamp", s, box((a + b) / 2 - 0.09, (a + b) / 2 + 0.09, 2.72, 2.83), 0.016);
    }
    // the panel joints in the yellow, between the windows and beside the doors
    for (const u of [DOOR[1] + 0.03, LONG / 2, LONG - DOOR[1] - 0.03]) {
      plate(m, at, "seamGold", s, box(u - 0.006, u + 0.006, BELT0, BELT1), 0.003);
      plate(m, at, "seamGold", s, box(u - 0.006, u + 0.006, CORNICE, EAVE - 0.02), 0.003);
      plate(m, at, "seamGrey", s, box(u - 0.006, u + 0.006, 0.19, BELT0), 0.003);
    }
  });
  if (!long && !short) {
    // the cab's dark pillar runs on to the joint
    for (const s of [-1, 1]) plate(m, at, "pillar", s, i === 0 ? box(JOIN - 0.003, SECTIONS[0]! - 0.002, BELT1, CORNICE) : box(0.002, SECTIONS[6]! - JOIN + 0.003, BELT1, CORNICE), 0.0025);
    return;
  }
  // the flat dark deck between the silver shoulders, crossed by ribs
  const len = SECTIONS[i]!;
  m.scope("roof deck", () => {
    block(m, "deck", at(len - 0.12), at(0.12), HEIGHT - 0.03, HEIGHT + 0.012, -0.78, 0.78);
    const n = Math.round(len / 0.62);
    for (let k = 0; k < n; k++) {
      const u = 0.12 + ((len - 0.24) * (k + 0.5)) / n;
      block(m, "deckPanel", at(u + 0.2), at(u - 0.2), HEIGHT, HEIGHT + 0.03, -0.7, 0.7);
    }
  });
}

export function portoEurotramSpec(): WorldTramSpec {
  const l = lay(SECTIONS, GAP);
  const long = [1, 3, 5];
  const glass = (i: number, a: number, b: number): TramWindow => ({ u: [l.at(i, a), l.at(i, b)], y: [1.06, 2.49], frame: "ribbon", fw: 0.02 });
  const windows = [
    ...long.flatMap((i) => [glass(i, 2.13, LONG / 2 - 0.14), glass(i, LONG / 2 + 0.14, LONG - 2.13)]),
    ...[2, 4].map((i) => glass(i, 0.16, SHORT - 0.16)),
  ];
  const end = 2.09;
  return lowFloor({
    sections: SECTIONS, gap: GAP, width: 2 * HW, height: HEIGHT, front: "bulb",
    doors: long.flatMap((i): P2[] => DOORS.map(([a, b]) => [l.at(i, a), l.at(i, b)])),
    // a bogie under each cab and each short module, behind the skirt's vents
    trucks: bogies(1.6, end, l.mid(2), l.mid(4), l.L - end),
    collector: arm(9.2),
    colors: COLORS,
    paint: [[BELT0, "skirt"], [BELT1, "body"], [CORNICE, "ribbon"], [EAVE, "body"]],
    over: {
      floor: FLOOR, eave: EAVE, section: SECTION, faces: { front: FACE, rear: FACE }, noCoupler: true, skirted: true,
      windows: [1.06, 2.49], sideWindows: () => windows,
      doorSill: 0.25, doorTop: 2.6, doorPaint: "bands", doorLeaves: 1, doorLights: { y: [[1.06, 2.49]], inset: 0.09 },
      joints: { inset: 0.03, folds: 5, depth: 0.025, foot: 0.24 },
      detail,
      // the distant model
      frontShape: {
        plan: [[0, 0.32], [0.09, 0.62], [0.25, 0.84], [0.5, 0.95], [0.95, 1]],
        top: [[0, -0.12], [0.26, -0.09], [0.43, 0.03], [0.8, 0.3], [1.55, 0.64], [2.1, 0.83], [2.6, 0.95], [3.0, 1]],
      },
      screen: [FOOT, HEAD], sign: 0,
      lodFace: [[DASH, "skirt"], [FOOT, "dash"], [HEAD, "glass"], [2.7, "roof"], [2.99, "display"], [EAVE + 0.1, "roof"]],
    },
  });
}
