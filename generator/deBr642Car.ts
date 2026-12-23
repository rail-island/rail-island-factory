// The DB class 642's car behind the cab (deBr642Nose.ts): the grey window bands, the first class's yellow line, the
// signs and letters, the roof, the skirt and the engine's hatch. The body, the window and door places and the bogies
// are the OBB 5022's (atObb5022Car.ts): the cameras fitted to the photographs in assets/db-642/SOURCES.md give the same
// places within 5 cm. Distances d behind the coupler's face; both cars are alike, one turned round, so a side is the
// car's own right (s * e > 0) or left as the driver sits.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { block, side } from "./vehicleParts.ts";
import { BODY, cells, type Grid, HIGH_BAND, JOIN, put } from "./atObb5022Nose.ts";
import { DOOR, DOOR_Y, END, fan, flat, HALF_CAR, HIGH_END, HIGH_GLASS, HIGH_WINDOWS, hopper, JOINT_HALF, LEFT_END, letters, LOW_BAND, LOW_SPAN, LOW_WINDOWS, pane, read, rect, RIGHT_END, SECTION, sheet, WHEEL } from "./atObb5022Car.ts";
import { dbSign, wordPoints } from "./deBr642Nose.ts";

type At = (d: number) => number;
/** What the sides carry: the Erzgebirgsbahn's name or DB Regio's; whether the first class sits behind this cab. */
export interface SideMarks { erzgebirge: boolean; first: boolean }

/** A strip of the ring round [u, v], as triangles. */
function ring(u: number, v: number, r1: number, r0: number, n: number): Pt[] {
  const out: Pt[] = [], p = (r: number, k: number): Pt => [u + r * Math.cos((2 * Math.PI * k) / n), v + r * Math.sin((2 * Math.PI * k) / n)];
  for (let k = 0; k < n; k++) out.push(p(r0, k), p(r1, k), p(r1, k + 1), p(r0, k), p(r1, k + 1), p(r0, k + 1));
  return out;
}
/** A bar from a to b, t wide, as triangles. */
function bar(a: Pt, b: Pt, t: number): Pt[] {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = (-(b[1] - a[1]) / l) * (t / 2), v = ((b[0] - a[0]) / l) * (t / 2);
  return fan([[a[0] + u, a[1] + v], [a[0] - u, a[1] - v], [b[0] - u, b[1] - v], [b[0] + u, b[1] + v]]);
}

/** Everything on one side. */
function sidePaint(m: MeshBuilder, X: At, e: number, s: number, marks: SideMarks): void {
  const right = s * e > 0;
  m.scope("window bands", () => {
    flat(m, X, s, "band", rect(JOIN - 0.005, HIGH_END, HIGH_BAND[0], HIGH_BAND[1]), 0.0035);
    flat(m, X, s, "band", rect(LOW_SPAN[0], LOW_SPAN[1], LOW_BAND[0], LOW_BAND[1]), 0.0035);
  });
  if (marks.first) m.scope("first class line", () => {
    // on the slope over the band, from the cab's joint to the second window's end (3.15 - 3.26 m)
    const z = (y: number): number => BODY.W + ((y - BODY.S) * (BODY.crease[1] - BODY.W)) / (BODY.crease[0] - BODY.S) + 0.004;
    const p = (d: number, y: number): Vec3 => [X(d), y, s * z(y)], a = p(3.85, 3.155), b = p(7.26, 3.155), c = p(7.26, 3.265), d = p(3.85, 3.265);
    m.facets("signYellow", [a, b, c, a, c, d], [0, 0.24, s]);
  });
  m.scope("end windows", () => { for (const w of right ? RIGHT_END : LEFT_END) pane(m, X, s, w, HIGH_GLASS, 0.05); });
  m.scope("hoppers", () => { hopper(m, X, s, HIGH_WINDOWS[0]!, 2.7, 3.02); hopper(m, X, s, HIGH_WINDOWS[2]!, 2.7, 3.02); hopper(m, X, s, LOW_WINDOWS[4]!, 2.68, 3.01); });
  m.scope("signs", () => {
    // the class's figure on its dark strip between the first two windows and ahead of the second low one, small notices under it
    for (const [d, cls] of [[5.655, marks.first ? "1" : "2"], [13.87, "2"]] as const) {
      flat(m, X, s, "seamDark", rect(d - 0.125, d + 0.125, 2.12, 3.0), 0.0145);
      read(m, X, e, s, "signWhite", letters(cls, 0.26, 0.17, 0, 0.045), d, 2.67, 0.0175);
      for (let k = 0; k < 4; k++) flat(m, X, s, "signPale", rect(d - 0.07, d + (k % 2 ? 0.03 : 0.07), 2.54 - k * 0.055, 2.56 - k * 0.055), 0.0175);
    }
    // the bicycle on the first low window: wheels, frame, fork, bar and saddle
    const r = 0.105;
    read(m, X, e, s, "signWhite", [
      ...ring(-0.165, r, r, r - 0.022, 12), ...ring(0.165, r, r, r - 0.022, 12),
      ...bar([-0.165, r], [-0.02, r], 0.02), ...bar([-0.02, r], [-0.075, 0.26], 0.02), ...bar([-0.165, r], [-0.065, 0.235], 0.02),
      ...bar([-0.065, 0.235], [0.105, 0.235], 0.02), ...bar([-0.02, r], [0.105, 0.235], 0.02), ...bar([0.165, r], [0.09, 0.31], 0.02),
      ...bar([0.05, 0.31], [0.13, 0.31], 0.022), ...bar([-0.115, 0.268], [-0.035, 0.268], 0.026),
    ], 13.19, 1.47, 0.0175);
    // the door's button
    flat(m, X, s, "seamDark", rect(10.35, 10.47, 1.38, 1.66), 0.004);
    flat(m, X, s, "signPale", rect(10.385, 10.435, 1.42, 1.62), 0.007);
  });
  m.scope("operator", () => {
    const outlined = (d: number, y: number, h: number): void => {
      // the railway's sign drawn in white outline
      read(m, X, e, s, "signWhite", dbSign(0, 0, h).ink.flatMap((q) => fan(q)), d, y, 0.005);
    };
    if (!marks.erzgebirge) {
      read(m, X, e, s, "signWhite", letters("REGIO", 0.31, 0.215, 0.012, 0.052), right ? 6.93 : 6.33, 1.36, 0.005);
      outlined(right ? 6.0 : 7.24, 1.51, 0.34);
      return;
    }
    // the Erzgebirgsbahn's large name on the car's left side only, the small red sign on the stripe
    if (!right) read(m, X, e, s, "signWhite", wordPoints("Erzgebirgsbahn", 0, 0, 0.35, 0.27, 0.03, 0.06), 6.92, 1.42, 0.005);
    const sign = dbSign(0, 0, 0.13);
    read(m, X, e, s, "signPale", fan(sign.plate), 4.87, 1.02, 0.0045);
    read(m, X, e, s, "logoRed", sign.ink.flatMap((q) => fan(q)), 4.87, 1.02, 0.007);
  });
  m.scope("side marks", () => {
    // the skirt's notices, the lifting marks, the seam behind the doorway
    for (const d of [6.6, 12.7, 13.1, 13.9, 14.9]) flat(m, X, s, "signPale", rect(d, d + 0.24, 0.8, 0.825), 0.004);
    for (const d of [6.6, 13.1, 14.9]) flat(m, X, s, "signPale", rect(d, d + 0.16, 0.75, 0.77), 0.004);
    for (const d of [5.4, 18.6]) read(m, X, e, s, "seamDark", [[-0.045, 0], [0.045, 0], [0, 0.07]], d, 0.96, 0.0045);
    flat(m, X, s, "seamDark", rect(20.2, 20.212, BODY.grey, BODY.S), 0.004);
  });
  m.scope("door surrounds", () => {
    for (const d of [DOOR[0] - 0.035, DOOR[1]]) flat(m, X, s, "frameBlack", rect(d, d + 0.035, DOOR_Y[0], DOOR_Y[1]), 0.004);
    flat(m, X, s, "frameBlack", rect(DOOR[0] - 0.035, DOOR[1] + 0.035, DOOR_Y[1], DOOR_Y[1] + 0.03), 0.004);
  });
  m.scope("engine hatch", () => {
    // the louvred hatch ahead of the door, its rear edge slanting (7.52 - 9.3 m; 0.57 - 0.87 m)
    const q: Pt[] = [[7.5, 0.875], [8.9, 0.875], [9.3, 0.62], [9.26, 0.565], [7.5, 0.565]];
    flat(m, X, s, "seamDark", q, 0.003);
    for (let k = 0; k < 8; k++) {
      const y = 0.584 + k * 0.035, end = Math.min(9.24, 8.88 + ((0.86 - y) / 0.25) * 0.38);
      flat(m, X, s, "slat", [[7.53, y], [end, y], [end - 0.03, y + 0.021], [7.53, y + 0.021]], 0.006);
    }
    flat(m, X, s, "seamDark", rect(6.95, 6.962, 0.56, BODY.grey), 0.003);
  });
}

// ---------------------------------------------------------------------------
// the roof

/** The deck's height at half width z. */
function deckAt(z: number): number {
  const p: Pt[] = [BODY.edge, ...BODY.deck];
  for (let i = 0; i + 1 < p.length; i++) { const a = p[i]!, b = p[i + 1]!; if (z <= a[1] && z >= b[1]) return a[0] + ((b[0] - a[0]) * (a[1] - z)) / (a[1] - b[1]); }
  return z > BODY.edge[1] ? BODY.edge[0] : 3.7;
}
/** A fairing's section over the deck, foot to middle [y, z]. */
const HOOD: Pt[] = [[3.64, 1.13], [3.745, 1.07], [3.835, 0.93], [3.895, 0.66], [3.92, 0.34], [3.925, 0]];
/** Its height along the car: a smooth hump at the cab's end, then the low part with the grilles, by distance behind its front. */
const RISE: ReadonlyArray<readonly [number, number]> = [[0, 0.06], [0.35, 0.42], [0.8, 0.8], [1.2, 0.97], [1.5, 1], [1.8, 0.9], [2.1, 0.7]];

/** A fairing from d0 to d1: the arched hump, behind it the pale side panels standing over a dark slot, the grilles between them. */
function fairing(m: MeshBuilder, X: At, d0: number, d1: number): void {
  const e = Math.sign(X(0) - X(1));
  const row = (d: number, h: number): Vec3[] => HOOD.map((p, i): Vec3 => { const y = deckAt(p[1]) + 0.004; return [d, Math.max(y, y + (p[0] - y) * h) + (i === 0 && h > 0.6 ? 0.01 : 0), p[1]]; });
  const rows = RISE.map(([d, h]) => row(d0 + d, h)), low = 0.7, n = rows.length - 1;
  const grid: Grid = [...rows, row(d1 - 0.12, low), row(d1, 0.35)];
  const tail = n + 1;
  for (const s of [1, -1]) {
    m.scope("hood", () => put(m, X, e, cells(grid, 1, (i, j) => (i >= n && i < tail ? (j < 2 ? "cowlPale" : "slotDark") : "cowlG")), s));
    m.scope("hood foot", () => {
      // the shadow slot under the side panels, the closed rear end
      const foot: Vec3[] = [];
      for (let i = 0; i + 1 < grid.length; i++) {
        const a = grid[i]![0]!, b = grid[i + 1]![0]!, ya = deckAt(a[2]) - 0.01;
        const q: Vec3[] = [[X(a[0]), ya, s * a[2]], [X(b[0]), ya, s * b[2]], [X(b[0]), b[1], s * b[2]], [X(a[0]), a[1], s * a[2]]];
        foot.push(q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!);
      }
      m.facets("slotDark", foot, [0, 0, s]);
      const end = grid[grid.length - 1]!, back: Vec3[] = [];
      for (let j = 0; j + 1 < end.length; j++) {
        const a = end[j]!, b = end[j + 1]!, x = X(a[0]);
        const q: Vec3[] = [[x, deckAt(a[2]) - 0.01, s * a[2]], [x, a[1], s * a[2]], [x, b[1], s * b[2]], [x, deckAt(b[2]) - 0.01, s * b[2]]];
        back.push(q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!);
      }
      m.facets("slotDark", back, [-e, 0, 0]);
    });
  }
  m.scope("grilles", () => {
    // the frames across and along the dark grilles
    const a = d0 + RISE[n]![0] + 0.04, b = d1 - 0.16, k = 5, y = 3.84;
    const cube = (mat: string, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(x0), X(x1)), Math.max(X(x0), X(x1)), y0, y1, z0, z1);
    for (let i = 0; i <= k; i++) { const d = a + ((b - a) * i) / k; cube("cowlPale", d - 0.035, d + 0.035, y - 0.06, y + 0.042, -0.6, 0.6); }
    for (const z of [-0.6, 0, 0.6]) cube("cowlPale", a - 0.02, b + 0.02, y - 0.06, y + (z === 0 ? 0.046 : 0.034), z - 0.03, z + 0.03);
  });
}

/** The car's end at the joint, the bellows' frame and hoses on it. */
function endWall(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1));
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  m.scope("end wall", () => {
    const x = X(END + 0.004), half: Pt[] = SECTION.slice(0, -1), ring: Pt[] = [[0.93, BODY.W], ...half, [BODY.deck[3]![0], 0], ...[...half].reverse().map((p): Pt => [p[0], -p[1]]), [0.93, -BODY.W]], pts: Vec3[] = [];
    for (let i = 1; i + 1 < ring.length; i++) pts.push([x, ring[0]![0], ring[0]![1]], [x, ring[i]![0], ring[i]![1]], [x, ring[i + 1]![0], ring[i + 1]![1]]);
    m.facets("endDark", pts, [-e, 0, 0]);
    // the bellows' frame, the corner hoses
    for (const s of [1, -1]) { const z = side(s, 1.36, 1.41); cube("rubber", END + 0.005, END + 0.1, 0.95, 3.3, z[0], z[1]); m.rod("rubber", [X(END + 0.05), 2.9, s * 1.1], [X(END + 0.05), 1.0, s * 1.1], 0.025, 6); }
  });
}
/** The aerials, vents, lifting eyes and cables along the roof. */
function aerials(m: MeshBuilder, X: At): void {
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  m.scope("aerials", () => {
    // the radio's aerials over the door, the lifting eyes and the vent by the joint
    for (const [d, z] of [[11.2, 0.35], [11.95, -0.35]] as const) { cube("slotDark", d - 0.12, d + 0.12, 3.64, 3.71, z - 0.1, z + 0.1); m.prism("signPale", ngon(8, 0.055, 0, X(d), z), 3.7, 3.8); }
    for (const [d, z] of [[12.55, 0], [18.5, 0.4], [19.4, 0]] as const) { m.prism("cowlPale", ngon(10, 0.13, 0, X(d), z), 3.6, 3.78); m.prism("slotDark", ngon(10, 0.09, 0, X(d), z), 3.76, 3.785); }
    for (const s of [1, -1]) for (const d of [4.1, 12.8, 19.9]) cube("roofG", d, d + 0.12, 3.57, 3.67, ...side(s, 0.98, 1.06));
    for (const d of [8.8, 12.85, 17.6]) for (const s of [1, -1]) m.rod("cowlG", [X(d), 3.71, 0], [X(d), 3.65, s * 0.95], 0.014, 4);
  });
}

function roof(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1));
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  for (const s of [1, -1]) m.scope(s > 0 ? "slope right" : "slope left", () => {
    // the red runs up the slope to the roof's edge, the grey deck inside the gutter
    for (let i = 0; i + 1 < SECTION.length; i++) {
      const p = SECTION[i]!, q = SECTION[i + 1]!;
      const a: Vec3 = [X(JOIN), p[0], s * p[1]], b: Vec3 = [X(END), p[0], s * p[1]], c: Vec3 = [X(END), q[0], s * q[1]], d: Vec3 = [X(JOIN), q[0], s * q[1]];
      m.facets(i < 2 ? "red" : "roofG", [a, b, c, a, c, d], [0, p[1] - q[1], s * (q[0] - p[0])]);
    }
    m.rod("roofG", [X(JOIN + 0.02), BODY.edge[0] + 0.004, s * (BODY.edge[1] + 0.012)], [X(END), BODY.edge[0] + 0.004, s * (BODY.edge[1] + 0.012)], 0.018, 5);
  });
  endWall(m, X);
  // the engine cooler behind the cab, the air conditioning over the low floor
  m.scope("cooler", () => fairing(m, X, 4.22, 8.72));
  m.scope("air conditioning", () => fairing(m, X, 12.72, 17.28));
  m.scope("exhaust", () => {
    // the silencer's low case with its sloped sides, the dark stack out of it
    const x = X(10.08), y0 = 3.6, y1 = 3.86;
    const lo = (d: number, z: number): Vec3 => [X(d), y0, z], hi = (d: number, z: number): Vec3 => [X(d), y1, z];
    const face = (p: Vec3[], n: Vec3): void => m.facets("cowlG", [p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!], n);
    face([hi(9.25, -0.5), hi(9.25, 0.5), hi(10.55, 0.5), hi(10.55, -0.5)], [0, 1, 0]);
    face([lo(9.1, -0.95), lo(9.1, 0.95), hi(9.25, 0.5), hi(9.25, -0.5)], [e * 0.26, 0.15, 0]);
    face([lo(10.8, -0.95), lo(10.8, 0.95), hi(10.55, 0.5), hi(10.55, -0.5)], [-e * 0.26, 0.25, 0]);
    for (const s of [1, -1]) face([lo(9.1, s * 0.95), lo(10.8, s * 0.95), hi(10.55, s * 0.5), hi(9.25, s * 0.5)], [0, 0.45, s * 0.26]);
    cube("slotDark", 9.35, 9.8, y1 - 0.01, y1 + 0.012, -0.38, 0.38);
    m.prism("exhaust", ngon(12, 0.13, 0, x, 0), y1 - 0.02, y1 + 0.03);
    m.prism("exhaust", ngon(12, 0.088, 0, x, 0), y1, 4.3);
    m.prism("slotDark", ngon(10, 0.07, 0, x, 0), 4.28, 4.306);
    m.emit("smoke", [x, 4.31, 0], 0.09);
  });
  aerials(m, X);
}

/** The skirt closed up to the bogies' own arches, the tucked-in pan with the engine under it. `lone` a car on its own, its rear bogie further in. */
function underfloor(m: MeshBuilder, X: At, trucks: readonly number[], lone: boolean): void {
  const W = BODY.W, B = BODY.B, H = BODY.grey, open = JOINT_HALF + WHEEL + 0.25;
  const a = 6.62, b = lone ? trucks[1]! - open : 18.88;
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  for (const s of [1, -1]) m.scope("skirt", () => {
    // the slanting edge behind the motor bogie, the tucked-in lower half
    sheet(m, X, s, "skirtG", [[6.28, H], [6.45, B], [trucks[0]! + open + 0.01, B], [trucks[0]! + open + 0.01, H]], W - 0.045, W);
    const p = (d: number, y: number, z: number): Vec3 => [X(d), y, s * z];
    const q = [p(6.45, B, W), p(b, B, W), p(b, 0.32, 1.22), p(a, 0.32, 1.22)];
    m.facets("skirtLow", [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [0, -0.2, s * 0.23]);
    for (const d of [12.45, 16.4, 17.7]) flat(m, X, s, "seamDark", rect(d, d + 0.012, B, H), 0.0025);
    // the filler's recess and the red tail-lamp bracket by the joint
    flat(m, X, s, "slotDark", rect(lone ? 15.6 : 18.0, lone ? 15.9 : 18.3, 0.66, 0.84), 0.004);
    flat(m, X, s, "signPale", rect(lone ? 15.72 : 18.12, lone ? 15.76 : 18.16, 0.68, 0.82), 0.007);
  });
  m.scope("pan", () => {
    const y0 = 0.32, z = 1.22, q: Vec3[] = [[X(a), y0, -z], [X(b), y0, -z], [X(b), y0, z], [X(a), y0, z]];
    m.facets("under", [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [0, -1, 0]);
    for (const [d, k, d1] of [[a, 1, 6.45], [b, -1, b]] as const) {
      const w: Vec3[] = [[X(d1), B, -W], [X(d1), B, W], [X(d), y0, z], [X(d), y0, -z]];
      m.facets("under", [w[0]!, w[1]!, w[2]!, w[0]!, w[2]!, w[3]!], [k * Math.sign(X(0) - X(1)), -0.3, 0]);
    }
    // the engine and its gearbox, the tanks
    cube("caseDark", 7.4, 9.6, 0.24, y0 + 0.01, -0.85, 0.85);
    cube("caseDark", 13.0, 15.4, 0.26, y0 + 0.01, -0.95, 0.95);
    for (const s of [1, -1]) cube("caseGrey", 10.7, 12.12, 0.36, 0.44, ...side(s, 1.2, 1.4));
  });
}

/** All the car carries besides the kit's own body: XB the place of d behind its body's front end. */
export function br642Fittings(m: MeshBuilder, XB: At, marks: SideMarks, trucks: readonly number[]): void {
  const X: At = (d) => XB(d - JOIN), e = Math.sign(XB(0) - XB(1));
  // a lone car's middle lies at x = 0
  const lone = Math.abs(X(HALF_CAR)) < 0.01;
  m.scope("side paint", () => { for (const s of [1, -1]) m.scope(s > 0 ? "right" : "left", () => sidePaint(m, X, e, s, marks)); });
  m.scope("roof", () => roof(m, X));
  m.scope("underfloor", () => underfloor(m, X, trucks.map((d) => d + JOIN), lone));
}
