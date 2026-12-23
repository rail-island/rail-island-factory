// The bodies of the CD 680 Pendolino's cars (emu680.ts): the tilting section, the
// livery's lines (the yellow line that kinks down across each entrance door), the
// windows, doors, skirts, roof covers and running gear, measured with the cab end on
// the photographs in assets/cd-680 (cd680Face.ts says how). Lengthways everything is
// `d`, metres behind the car's front face (the 681's tip, a middle car's front
// gangway); heights are metres over the rail; side `s` is +1 at +z.
//
// Against the vlakosimdb drawing (0.1 m a pixel, assets/cd-680/native) the
// photographs show a lower roof (3.36 m, not 3.6 m), a window band from 1.74 to
// 2.53 m (not 1.9 to 3.0 m), nine even windows a side and one long hipped cover on
// each roof. No `node:` imports.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { type Box, type Coach, type Pt, type Volume } from "./csdCoachParts.ts";
import { block, side } from "./vehicleParts.ts";
import { boxPoly, sidePaint, sideLine, sideText, type SideSkin } from "./tgvFace.ts";
import { emblem } from "./cd163.ts";
import { singleArm } from "./czElectricKit.ts";
import { CD680_FACE, CD680_NUMBER, darkFoot, pendolinoHalf, PENDOLINO_HALF, PENDOLINO_LOWER, wedgeFoot } from "./cd680Face.ts";

export type PendolinoUnit = "endCar" | "car683" | "car685" | "car686";

/** A hipped roof cover: its low tip, where its full section starts and ends (d), its louvres and open slot on each flank. */
interface RoofCover {
  tip: number;
  full: readonly [number, number];
  louvre?: readonly [number, number];
  slot?: readonly [number, number];
}

export interface CarLayout {
  key: string;
  /** Length over the gangway faces, and the cab tip. */
  length: number;
  cab: boolean;
  /** Its pantograph's middle, d, and the end its hinge stands at. */
  pantograph?: readonly [number, number];
  /** The windows' front edges on the right and the left side; `narrow` ones [d0, d1] and frosted panes besides them. */
  windows: { right: readonly number[]; left: readonly number[] };
  narrow: { right: ReadonlyArray<readonly [number, number]>; left: ReadonlyArray<readonly [number, number]> };
  frosted: { right: ReadonlyArray<readonly [number, number]>; left: ReadonlyArray<readonly [number, number]> };
  /** The entrance doors' outlines, d. */
  doors: ReadonlyArray<readonly [number, number]>;
  /** The kitchen's service door. */
  hatch?: readonly [number, number];
  covers: readonly RoofCover[];
  /** Bogie centres, d: 19.0 m apart. */
  bogies: readonly [number, number];
  /** The skirt's darker panels between the bogies, d. */
  panels: ReadonlyArray<readonly [number, number]>;
  /** Roof fittings: insulator stacks and white domes, d. */
  stacks: readonly number[];
  domes: readonly number[];
  emblem: number;
  text: number;
}

const row = (d: number, n: number, pitch = 1.96): number[] => Array.from({ length: n }, (_, i) => +(d + i * pitch).toFixed(3));
const END_LENGTH = 27.7, MID_LENGTH = 25.9;
const REAR_DOOR: readonly [number, number] = [MID_LENGTH - 1.65, MID_LENGTH - 0.65], FRONT_DOOR: readonly [number, number] = [0.65, 1.65];
const MID_BOGIES = [3.45, 22.45] as const;
const MID_WINDOWS = row(4.98, 9);

export const LAYOUTS: Record<PendolinoUnit, CarLayout> = {
  endCar: {
    key: "cd_681", length: END_LENGTH, cab: true, pantograph: [23.9, -1],
    windows: { right: row(7.42, 8), left: row(5.36, 9) },
    narrow: { right: [[6.34, 6.88]], left: [] }, frosted: { right: [], left: [[22.98, 23.52]] },
    doors: [[END_LENGTH - 1.66, END_LENGTH - 0.65]],
    covers: [{ tip: 10.6, full: [13.7, 20.4], slot: [15.1, 16.1], louvre: [16.45, 19.35] }],
    bogies: [4.85, 23.85], panels: [[6.98, 8.3], [8.45, 9.55], [9.7, 11.35], [13.3, 13.8], [13.95, 14.85], [15.0, 16.55], [17.2, 18.45], [18.95, 19.75]],
    stacks: [21.6], domes: [], emblem: 18.77, text: 14.3,
  },
  car683: {
    key: "cd_683", length: MID_LENGTH, cab: false,
    windows: { right: MID_WINDOWS.slice(6), left: MID_WINDOWS.slice(2) },
    narrow: { right: [], left: [] }, frosted: { right: [[3.3, 3.72], [22.55, 23.1]], left: [[3.3, 3.72]] },
    doors: [REAR_DOOR], hatch: [4.85, 5.75],
    covers: [{ tip: 0.45, full: [1.5, 3.9] }, { tip: 5.6, full: [8.7, 15.4], louvre: [9.0, 11.9], slot: [12.2, 13.1] }],
    bogies: MID_BOGIES, panels: [[7.2, 8.4], [8.6, 9.7], [10.2, 11.4], [12.0, 13.2], [13.8, 15.0], [16.2, 17.2]],
    stacks: [22.6], domes: [20.9, 24.0], emblem: 18.4, text: 13.9,
  },
  car685: {
    key: "cd_685", length: MID_LENGTH, cab: false, pantograph: [3.4, 1],
    windows: { right: MID_WINDOWS, left: MID_WINDOWS },
    narrow: { right: [], left: [] }, frosted: { right: [[3.78, 4.32]], left: [[3.78, 4.32]] },
    doors: [FRONT_DOOR, REAR_DOOR],
    covers: [{ tip: 5.6, full: [8.7, 15.4], louvre: [9.0, 11.9] }],
    bogies: MID_BOGIES, panels: [[5.65, 6.75], [6.95, 8.4], [10.8, 11.9], [12.4, 13.65], [15.2, 16.35], [17.0, 18.2]],
    stacks: [], domes: [21.9], emblem: 18.4, text: 13.9,
  },
  car686: {
    key: "cd_686", length: MID_LENGTH, cab: false,
    windows: { right: MID_WINDOWS, left: MID_WINDOWS },
    narrow: { right: [], left: [] }, frosted: { right: [], left: [] },
    doors: [FRONT_DOOR, REAR_DOOR],
    covers: [{ tip: 13.0, full: [16.1, 20.6], louvre: [17.3, 20.2] }],
    bogies: MID_BOGIES, panels: [[6.2, 7.4], [8.0, 9.2], [11.0, 12.2], [13.2, 14.4], [15.4, 16.6], [17.6, 18.8]],
    stacks: [22.0], domes: [3.2, 23.4], emblem: 18.4, text: 13.9,
  },
};
/** Each car's number of the photographed unit 004 (the check digit by the UIC rule; the middle cars' own lettering is too small to read). */
const CAR_NUMBERS: Record<string, string> = { cd_681: CD680_NUMBER, cd_683: "683 004-6", cd_685: "685 004-4", cd_686: "686 004-3" };
export const lengthOf = (L: CarLayout): number => L.length;
/** The end walls stand this far inside the gangway faces. */
export const wallInset = (L: CarLayout): number => (0.1 * L.length) / 25;

/** The livery's lines: the teal foot, the yellow line under the window band, the band, the teal under the roof's edge. */
export const LINES = { foot: 1.14, yellow: [1.675, 1.74], band: 2.53, teal: 2.95 } as const;
const HALF = 1.4;
const fullSection = (): Pt[] => { const h = [...PENDOLINO_LOWER, ...PENDOLINO_HALF]; return [...h.map(([z, y]): Pt => [z, y]), ...h.filter(([z]) => z > 0).map(([z, y]): Pt => [-z, y]).reverse()]; };
export const PENDOLINO_SECTION: Pt[] = fullSection();

/** The windows' heights; the doors'. */
const WINDOW_Y = [1.965, 2.47] as const, WINDOW_W = 1.24;
const DOOR_Y = [1.0, 2.99] as const;
/** Half the opening in the skirt over a bogie. */
const BOGIE_GAP = 1.86;

/** A car's body: from its rear wall to its front one, or to the cab end's join. Body metres b = length - d. */
export function body680(L: CarLayout): Volume {
  const g = wallInset(L), { sill, join } = CD680_FACE, foot = 0.36, step = 0.46;
  const [a, b] = L.bogies, end = L.length - g;
  const line: Pt[] = [
    ...(L.cab ? [[join, sill]] as Pt[] : [[g, step], [a - BOGIE_GAP, step], [a - BOGIE_GAP + 0.03, sill]] as Pt[]),
    [a + BOGIE_GAP - 0.02, sill], [a + BOGIE_GAP + 0.03, foot], [b - BOGIE_GAP - 0.03, foot], [b - BOGIE_GAP + 0.02, sill],
    [b + BOGIE_GAP - 0.03, sill], [b + BOGIE_GAP, step], [end, step],
  ];
  return {
    name: "body",
    section: PENDOLINO_SECTION,
    plan: [[g, HALF], [L.length - (L.cab ? join : g), HALF]],
    bottom: line.map(([d, y]): Pt => [L.length - d, y]).reverse(),
    bands: [[0.36, LINES.foot, "teal"], [LINES.foot, LINES.yellow[0], "light"], [...LINES.yellow, "yellow"], [LINES.yellow[1], LINES.band, "band"], [LINES.band, LINES.teal, "light"], [LINES.teal, 3.36, "teal"]],
    endPaint: "endWall",
  };
}

/** The body's flank to paint on, `X` placing d along the model. */
const skinOf = (X: (d: number) => number): SideSkin => ({ X, hw: pendolinoHalf, kinks: [...PENDOLINO_LOWER, ...PENDOLINO_HALF].map((p) => p[1]) });

/** The yellow line's kink over a door: where it leaves the horizontal and where it meets the teal foot, d. */
function kinkOf(L: CarLayout, door: readonly [number, number]): { from: number; to: number; out: number } {
  const rear = door[0] > L.length / 2;
  return rear ? { from: door[0] - 0.19, to: door[1] - 0.17, out: 1 } : { from: door[1] + 0.19, to: door[0] + 0.17, out: -1 };
}

/** Draws a car's body, sides, ends, roof and running gear into its coach (body metres b = length - d), its cab end apart. */
export function drawBody(c: Coach, L: CarLayout, o: { inTrain: boolean; raised: boolean }): void {
  const m = c.m, X = (d: number) => c.X(L.length - d);
  const v = body680(L);
  const bx = (d0: number, d1: number, y0: number, y1: number): Box => ({ x0: L.length - d1, x1: L.length - d0, y0, y1 });
  // the plug doors open through doorways, so an open one shows the interior (doors.ts)
  v.openings = [1, -1].flatMap((s) => L.doors.map((d) => c.doorOpening(s, bx(...d, ...DOOR_Y), 0.018)));
  m.scope("body", () => {
    c.volume(v);
    for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => sideWork(c, v, L, s, X, bx));
  });
  for (const e of L.cab ? [-1] : [-1, 1]) m.scope(e > 0 ? "front end" : "rear end", () => gangwayEnd(c, v, e, wallInset(L), !o.inTrain));
  m.scope("roof equipment", () => roof(m, L, X, o.raised));
  m.scope("running gear", () => {
    L.bogies.forEach((d, i) => m.scope(`bogie ${i + 1}`, () => m.bogie(() => tiltingBogie(c, X(d)))));
    m.scope("floor", () => { for (const d of L.bogies) block(m, "underframe", X(d + BOGIE_GAP - 0.1), X(d - BOGIE_GAP + 0.1), 0.9, 0.944, -1.36, 1.36); });
  });
}

/** Paint, windows, doors, skirt panels and markings on side s. */
function sideWork(c: Coach, v: Volume, L: CarLayout, s: number, X: (d: number) => number, bx: (d0: number, d1: number, y0: number, y1: number) => Box): void {
  const m = c.m, k = skinOf(X), at = s > 0 ? "right" : "left";
  const [y0, y1] = LINES.yellow, { band, foot, teal } = LINES;
  const g = wallInset(L);
  m.scope("lines", () => {
    if (L.cab) {
      // the band's front edge: a yellow upright, leaning back a little
      const J = CD680_FACE.join;
      sidePaint(m, k, s, "light", [[J - 0.015, y0], [J + 0.17, y0], [J + 0.17, band + 0.004], [J - 0.015, band + 0.004]], 0.004);
      sidePaint(m, k, s, "yellow", [[J + 0.01, y0], [J + 0.12, y0], [J + 0.24, band], [J + 0.13, band]], 0.009);
      sidePaint(m, k, s, "band", [[J + 0.12, y1], [J + 0.24, y1], [J + 0.24, band]], 0.0065);
      // the roof's dark and teal wedges running out behind the cab
      const on = (line: readonly Pt[], d: number) => { const i = line.findIndex((p) => p[0] >= d), [a, b] = [line[i - 1]!, line[i]!]; return a[1] + ((d - a[0]) / (b[0] - a[0])) * (b[1] - a[1]); };
      const t = wedgeFoot[3]!;
      sidePaint(m, k, s, "teal", [[J - 0.015, on(wedgeFoot, J)], t, [t[0], teal + 0.004], [J - 0.015, teal + 0.004]], 0.004);
      const [e, f] = [darkFoot[3]!, darkFoot[4]!];
      sidePaint(m, k, s, "capDark", [[J - 0.015, on(darkFoot, J)], e, f, [J - 0.015, f[1]]], 0.007);
    }
    for (const door of L.doors) {
      const q = kinkOf(L, door), near = q.out > 0 ? door[0] : door[1], far = q.out > 0 ? door[1] : door[0], end = q.out > 0 ? L.length - g - 0.006 : g + 0.006;
      const slope = (y0 - foot) / (q.to - q.from), y = y0 + 0.02 - (near - q.from) * slope;
      // the line leaves the horizontal just short of the door
      sidePaint(m, k, s, "light", [[q.from, y0 - 0.02], [near, y0 - 0.14], [near, y1], [q.from, y1]], 0.004);
      sidePaint(m, k, s, "band", [[q.from, y1 + 0.002], [near, y + 0.03], [near, y1 + 0.002]], 0.0065);
      sidePaint(m, k, s, "yellow", [[q.from, y0], [near, y - 0.05], [near, y + 0.04], [q.from, y1]], 0.009);
      // beyond the door the car's end is teal from top to toe
      sidePaint(m, k, s, "teal", boxPoly(Math.min(far, end), Math.max(far, end), foot - 0.004, teal + 0.004), 0.004);
    }
  });
  m.scope("windows", () => {
    const pane = (d0: number, d1: number) => c.window(v, s, bx(d0, d1, ...WINDOW_Y), { frame: "rim", glass: "glass", fw: 0.028, round: 0.1, thin: true });
    [...L.narrow[at], ...L.windows[at].map((d): [number, number] => [d, d + WINDOW_W])].forEach(([a, b], i) => m.scope(`window ${i + 1}`, () => pane(a, b)));
  });
  m.scope("frosted panes", () => { for (const [a, b] of L.frosted[at]) { c.sidePanel(v, "rim", s, bx(a - 0.02, b + 0.02, WINDOW_Y[0] - 0.02, WINDOW_Y[1] + 0.02), 0.006, 0.01); c.sidePanel(v, "milkGlass", s, bx(a, b, ...WINDOW_Y), 0.011, 0.004); } });
  m.scope("doors", () => L.doors.forEach((d, i) => m.scope(`door ${i + 1}`, () => entrance(c, v, L, k, s, d, bx))));
  if (L.hatch) {
    const [a, b] = L.hatch;
    m.scope("kitchen hatch", () => sideLine(m, k, s, "seam", [[a, foot + 0.03], [a, 2.46], [b, 2.46], [b, foot + 0.03], [a, foot + 0.03]], 0.014, 0.011));
  }
  // the destination display's white sign on the dark band by the door
  m.scope("signs", () => { for (const d of L.doors) { const q = kinkOf(L, d), p = q.from - q.out * 0.3; c.sidePanel(v, "sign", s, bx(p - 0.09, p + 0.09, 2.06, 2.44), 0.008, 0.01); } });
  m.scope("skirt panels", () => {
    for (const [i, [a, b]] of L.panels.entries()) sidePaint(m, k, s, i % 3 === 2 ? "tealShade" : "skirtPanel", boxPoly(a, b, 0.5, 0.86), 0.005);
  });
  m.scope("skirt seams", () => {
    const [f, r] = [L.bogies[0] + BOGIE_GAP + 0.02, L.bogies[1] - BOGIE_GAP - 0.02];
    sideLine(m, k, s, "tealSeam", [[f, 0.93], [r, 0.93]], 0.018, 0.006);
    for (let i = 1; i < 6; i++) { const d = f + ((r - f) * i) / 6; if (L.panels.every(([a, b]) => d < a - 0.03 || d > b + 0.03)) sideLine(m, k, s, "tealSeam", [[d, 0.4], [d, 0.92]], 0.012, 0.006); }
    // the step cover under each door
    for (const [a, b] of L.doors) sideLine(m, k, s, "tealSeam", [[a, 0.99], [a, 0.52], [b, 0.52], [b, 0.99]], 0.012, 0.006);
  });
  m.scope("lifting lugs", () => {
    // teal brackets astride the sill over each bogie, the grey bar between them
    for (const d of L.bogies) {
      for (const e of [-0.62, 0.62]) block(m, "teal", X(d + e + 0.2), X(d + e - 0.2), 0.885, 1.06, ...side(s, 1.39, 1.425));
      block(m, "latch", X(d + 0.44), X(d - 0.44), 0.85, 0.9, ...side(s, 1.36, 1.41));
    }
  });
  m.scope("emblem", () => {
    const h = 0.33, t = emblem(0, 0, h, false), w = Math.max(...t.map((p) => p[0]));
    m.facets("tealPale", t.map(([u, y]): Vec3 => [X(L.emblem - s * (u - w / 2)), 1.23 + y, s * (HALF + 0.005)]), [0, 0, s]);
  });
  m.scope("number", () => sideText(m, k, s, "tealPale", CAR_NUMBERS[L.key]!, L.text - 0.6, L.text + 0.6, 1.34, 0.12, 0.018, 0.15, 0.005));
}

/** A plug door in the livery it stands in: a teal head, the dark band, the yellow line running down across it, a teal foot. */
function entrance(c: Coach, v: Volume, L: CarLayout, k: SideSkin, s: number, door: readonly [number, number], bx: (d0: number, d1: number, y0: number, y1: number) => Box): void {
  const q = kinkOf(L, door), { foot, band, yellow: [y0] } = LINES;
  const mid = (door[0] + door[1]) / 2 - q.out * 0.06;
  const X = (d: number) => L.length - d;
  c.door(v, s, bx(...door, ...DOOR_Y), "teal", {
    seam: 0.018,
    opens: { kind: "plug", leaves: 1, toward: q.out > 0 ? "high" : "low" },
    leafPaint: (inner) => {
      c.sidePanel(v, "teal", s, { ...inner, y1: foot }, 0.01, 0.003);
      c.sidePanel(v, "band", s, { ...inner, y0: foot, y1: band }, 0.01, 0.003);
      c.sidePanel(v, "teal", s, { ...inner, y0: band }, 0.01, 0.003);
      // under the diagonal the body's silver; `u` runs from the door's inner edge outward
      const [a, b] = q.out > 0 ? [L.length - inner.x1, L.length - inner.x0] : [L.length - inner.x0, L.length - inner.x1];
      const slope = (y0 - foot) / Math.abs(q.to - q.from), y = (d: number) => y0 + 0.02 - Math.abs(d - q.from) * slope, meet = q.from + (q.out * (y0 + 0.02 - foot)) / slope;
      sidePaint(c.m, k, s, "light", [[a, foot], [meet, foot], [a, y(a)]], 0.0125);
      const top = Math.abs(meet - q.from) + 0.06, last = Math.min(top, Math.abs(b - q.from));
      const z = q.from + q.out * last;
      sidePaint(c.m, k, s, "yellow", [[a, y(a) - 0.05], [q.from + q.out * (Math.abs(meet - q.from) - 0.09), foot], [z, foot], [a, y(a) + 0.04]], 0.015);
    },
    leafWork: (clip) => {
      const [f, w] = [clip({ x0: X(mid) - 0.21, x1: X(mid) + 0.21, y0: 1.86, y1: 2.46 }), clip({ x0: X(mid) - 0.18, x1: X(mid) + 0.18, y0: 1.89, y1: 2.43 })];
      if (f) c.roundPanel(v, "rim", s, f, 0.12, 0.0165, 0.004, 3);
      if (w) c.m.scope("window", () => c.roundPanel(v, "glass", s, w, 0.1, 0.02, 0.003, 3));
    },
  });
}

/** A gangway end e: the rubber gangway, its frame, the double door, and the coupler under it. */
function gangwayEnd(c: Coach, v: Volume, e: number, gum: number, rubber: boolean): void {
  const m = c.m;
  const wall = e > 0 ? v.plan[v.plan.length - 1]![0] : v.plan[0]![0];
  const X = (b: number) => c.X(b);
  if (rubber) m.scope("gangway", () => {
    const [a, b] = [X(wall) - e * 0.02, X(wall) + e * gum].sort((p, q) => p - q) as [number, number];
    for (const z of [-1, 1]) block(m, "rubber", a, b, 1.0, 3.2, ...side(z, 0.86, 1.02));
    block(m, "rubber", a, b, 3.02, 3.2, -0.86, 0.86);
    block(m, "rubber", a, b, 1.0, 1.08, -0.86, 0.86);
  });
  m.scope("door frame", () => c.door(v, e, { x0: -0.84, x1: 0.84, y0: 1.1, y1: 3.0 }, "frame", { end: true, seam: 0.04 }));
  m.scope("doors", () => {
    for (const s of [-1, 1]) {
      const z = (a: number, b: number) => ({ x0: Math.min(s * a, s * b), x1: Math.max(s * a, s * b) });
      c.endPanel(v, "teal", e, { ...z(0.02, 0.74), y0: 1.16, y1: 2.92 }, 0.016, 0.004);
      c.endPanel(v, "glass", e, { ...z(0.2, 0.56), y0: 1.95, y1: 2.72 }, 0.022, 0.004);
    }
  });
  m.scope("coupler", () => {
    const bar = ngon(8, 0.08, Math.PI / 8, 0, 0.65);
    const [a, b] = [X(wall - e * 0.8), X(wall) + e * (gum - 0.01)].sort((p, q) => p - q) as [number, number];
    m.sweep("coupler", "x", bar, a, bar, b);
  });
}

// --- the roof ---------------------------------------------------------------------------------

const crown = (z: number): number => edgeOf(PENDOLINO_HALF, Math.abs(z));
/** The section's height at half width z over its shoulder. */
function edgeOf(half: readonly Pt[], z: number): number {
  for (let i = half.length - 1; i > 0; i--) { const [a, b] = [half[i]!, half[i - 1]!]; if (z >= a[0] && z <= b[0]) return a[1] + ((z - a[0]) / (b[0] - a[0])) * (b[1] - a[1]); }
  return half[0]![1];
}

function roof(m: MeshBuilder, L: CarLayout, X: (d: number) => number, raised: boolean): void {
  if (L.cab) m.scope("fairing tail", () => {
    // the cab's grey roof running out behind the join
    const arc = PENDOLINO_HALF.filter(([, y]) => y >= 3.06), pts: Pt[] = [[1.246, 3.12], ...arc.filter(([, y]) => y > 3.13)];
    const line = [...pts, ...pts.slice(0, -1).map(([z, y]): Pt => [-z, y]).reverse()];
    for (let i = 0; i + 1 < line.length; i++) {
      const [p, q] = [line[i]!, line[i + 1]!], P = (d: number, [z, y]: Pt): Vec3 => [X(d), y + 0.004, z * 1.003];
      const e = CD680_FACE.fairing - 0.02, J = CD680_FACE.join - 0.015;
      m.facets("cap", [P(J, p), P(e, p), P(e, q), P(J, p), P(e, q), P(J, q)], [0, 1, (p[0] + q[0]) / 2]);
    }
  });
  L.covers.forEach((r, i) => m.scope(`roof cover ${i + 1}`, () => cover(m, r, X)));
  const busy = (d: number) => L.covers.some((r) => d > r.tip - 0.4 && d < r.full[1] + 0.3) || (L.pantograph && Math.abs(d - L.pantograph[0]) < 1.9);
  m.scope("conduits", () => {
    // the cable ducts along the clear roof
    const from = L.cab ? 7.0 : 0.5;
    let run: number | null = null;
    for (let d = from; d <= L.length - 0.4; d += 0.1) {
      if (!busy(d)) run ??= d;
      if (run !== null && (busy(d) || d + 0.1 > L.length - 0.4)) {
        if (d - run > 1) for (const z of [-0.34, 0.34]) block(m, "tealSeam", X(d), X(run), 3.33, 3.375, z - 0.045, z + 0.045);
        run = null;
      }
    }
  });
  if (L.cab) m.scope("aerials", () => { for (const d of [7.7, 9.2]) { m.prism("white", ngon(8, 0.09, 0, X(d), 0), 3.35, 3.39); m.rod("white", [X(d), 3.38, 0], [X(d + 0.04), 3.52, 0], 0.03, 6); } });
  m.scope("insulators", () => {
    for (const d of L.stacks)
      for (const [dx, z] of [[-0.22, -0.3], [0.22, -0.3], [-0.22, 0.3], [0.22, 0.3]] as const) {
        const x = X(d + dx);
        ribbed(m, "insulator", x, z, crown(z) + 0.01, 3.73, 0.1, 3);
      }
    for (const d of L.stacks) block(m, "latch", X(d + 0.41), X(d - 0.41), 3.34, 3.39, -0.42, 0.42);
    for (const d of L.stacks) for (const z of [-0.3, 0.3]) m.rod("hose", [X(d - 0.3), 3.735, z], [X(d + 0.3), 3.735, z], 0.022, 5);
  });
  m.scope("domes", () => {
    for (const d of L.domes) {
      const ring = (k: number) => ngon(12, 1, 0, 0, 0).map(([a, b]): [number, number] => [X(d) + a * 0.42 * k, b * 0.27 * k]);
      m.loft("white", ring(1), 3.34, ring(1), 3.42, false);
      m.loft("white", ring(1), 3.42, ring(0.72), 3.475, true);
    }
  });
  if (L.pantograph) {
    const [d, h] = L.pantograph;
    m.scope("pantographs", () => m.scope("pantograph", () => singleArm(m, { xc: X(d), roofY: 3.34, baseY: 3.6, h: h, raised, armMat: "pantographArm" })));
    m.scope("high voltage gear", () => {
      // the roof well's boxes, the bushing and the pink hoses beside the pantograph
      block(m, "roofBox", X(d + 1.25), X(d - 1.25), 3.3, 3.42, -0.85, 0.85);
      const o = h < 0 ? -1 : 1, q = d + o * 1.75;
      for (const z of [-0.42, 0.42]) {
        ribbed(m, "insulator", X(q), z, 3.33, 3.79, 0.115, 4, 8);
      }
      m.rod("latch", [X(q), 3.79, -0.42], [X(q), 3.79, 0.42], 0.028, 6);
      block(m, "bogie", X(q + 0.35), X(q - 0.35), 3.3, 3.46, -0.24, 0.24);
      for (const z of [-0.68, 0.68]) {
        const s = Math.sign(z);
        m.rod("hose", [X(q), 3.77, s * 0.42], [X(q - o * 0.25), 3.62, z], 0.026, 5);
        m.rod("hose", [X(q - o * 0.25), 3.62, z], [X(q - o * 0.6), 3.46, z], 0.026, 5);
        m.rod("hose", [X(q - o * 0.6), 3.46, z], [X(d - o * 0.9), 3.46, z], 0.026, 5);
      }
      for (const z of [-1, 1]) for (const e of [-0.7, 0.7]) block(m, "teal", X(d + e + 0.2), X(d + e - 0.2), 3.18, 3.3, ...side(z, 0.94, 1.16));
    });
  }
}

/** A roof cover: upright low walls, slopes up to a flat top, the front drawn out to a low tip whose flanks are open and dark. */
function cover(m: MeshBuilder, r: RoofCover, X: (d: number) => number): void {
  const [f0, f1] = r.full, back = f1 - 0.95, L = f0 - r.tip;
  // [d, half width of the wall, its foot and head, half width and height of the top]
  type S = readonly [number, number, number, number, number, number];
  const st: S[] = [
    [r.tip, 0.34, 3.3, 3.4, 0.28, 3.41], [r.tip + L * 0.55, 0.62, 3.28, 3.42, 0.44, 3.73], [r.tip + L * 0.76, 0.76, 3.26, 3.42, 0.5, 3.83],
    [f0, 0.98, 3.2, 3.41, 0.58, 3.84], [back, 0.98, 3.2, 3.41, 0.58, 3.84], [f1, 0.98, 3.2, 3.41, 0.8, 3.46],
  ];
  const ring = ([d, w, a, b, t, h]: S): Vec3[] => [[X(d), a, -w], [X(d), b, -w], [X(d), h, -t], [X(d), h, t], [X(d), b, w], [X(d), a, w]];
  const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3) => m.facets(mat, [a, b, c, a, c, d], n);
  for (let i = 0; i + 1 < st.length; i++) {
    const [p, q] = [ring(st[i]!), ring(st[i + 1]!)];
    for (let j = 0; j < 5; j++) {
      const s = j < 2 ? -1 : j > 2 ? 1 : 0;
      const n: Vec3 = j === 2 ? [0, 1, 0] : [0, j === 1 || j === 3 ? 0.7 : 0, s];
      quad(i < 3 && j !== 2 ? "coverShade" : j === 0 || j === 4 ? "coverWall" : "roofBox", p[j]!, p[j + 1]!, q[j + 1]!, q[j]!, n);
    }
  }
  const e = Math.sign(X(0) - X(1));
  for (const [g, x] of [[ring(st[0]!), e], [ring(st[st.length - 1]!), -e]] as const) m.facets("roofBox", g.slice(1, -1).flatMap((p, i) => [g[0]!, p, g[i + 2]!]), [x, 0, 0]);
  // on the slope: u along d, t from the wall (0) up to the top (1)
  const at = (d: number, t: number, s: number, up: number): Vec3 => [X(d), 3.41 + 0.43 * t + up * 0.68, s * (0.98 - 0.4 * t + up * 0.73)];
  const slope = (mat: string, d0: number, d1: number, t0: number, t1: number, s: number, up: number) => quad(mat, at(d0, t0, s, up), at(d1, t0, s, up), at(d1, t1, s, up), at(d0, t1, s, up), [0, 0.7, s]);
  for (const s of [1, -1]) {
    if (r.slot) slope("slot", ...r.slot, 0.08, 0.94, s, 0.006);
    if (r.louvre) {
      const [a, b] = r.louvre;
      slope("slot", a, Math.min(b, back - 0.04), 0.06, 0.94, s, 0.006);
      for (let i = 0; i < 8; i++) slope("slat", a + 0.05, Math.min(b, back - 0.04) - 0.05, 0.09 + i * 0.106, 0.09 + i * 0.106 + 0.055, s, 0.014);
    }
    // panel joints
    for (const d of [f0, (f0 + back) / 2]) slope("slot", d - 0.012, d + 0.012, 0.01, 0.99, s, 0.004);
  }
}

// --- the running gear ---------------------------------------------------------------------------

/**
 * A Fiat tilting bogie at Factory x: two wheelsets 2.7 m apart on 890 mm wheels in a
 * deep cranked frame, axle boxes with pale covers and paired coil springs, the
 * traction motor and discs between the wheels, the tilting bolster on its secondary
 * springs, and the long pale yaw damper slanting along the outside.
 */
function tiltingBogie(c: Coach, x: number): void {
  const m = c.m, wb = 2.7, r = 0.445, ay = r * Math.cos(Math.PI / 24);
  for (const dx of [-wb / 2, wb / 2]) m.scope("wheelset", () => c.wheelset(x + dx, r));
  m.scope("frame", () => {
    const P = (pts: readonly Pt[]) => pts.map(([u, y]): [number, number] => [x + u, y]);
    for (const s of [-1, 1]) {
      // the side frame: a deep drop centre and an arm over each axle
      const [z0, z1] = side(s, 0.88, 1.06);
      const drop = P([[-0.62, 0.32], [0.62, 0.32], [0.94, 0.6], [0.98, 0.84], [-0.98, 0.84], [-0.94, 0.6]]);
      m.sweep("bogie", "z", drop, z0, drop, z1);
      for (const e of [-1, 1]) block(m, "bogie", x + (e > 0 ? 0.9 : -1.74), x + (e > 0 ? 1.74 : -0.9), 0.66, 0.82, z0 + 0.002, z1 - 0.002);
      for (const dx of [-wb / 2, wb / 2]) {
        // the axle box, its arm to the frame and its round cover
        block(m, "bogieDark", x + dx - 0.2, x + dx + 0.2, ay - 0.19, ay + 0.17, ...side(s, 0.84, 1.08));
        const o = Math.sign(dx);
        block(m, "bogieDark", x + dx - o * 0.62 - 0.12, x + dx - o * 0.2 + 0.02, ay - 0.1, ay + 0.06, ...side(s, 0.9, 1.05));
        const lid = ngon(8, 0.128, Math.PI / 8, x + dx, ay);
        m.sweep("axleLid", "z", lid, s * 1.07, lid, s * 1.115);
        for (const u of [-0.31, 0.31]) ribbed(m, "spring", x + dx + u, s * 0.985, 0.37, 0.67, 0.082, 2);
        block(m, "bogieDark", x + dx - 0.4, x + dx + 0.4, 0.32, 0.375, ...side(s, 0.91, 1.05));
      }
      // brake cylinder and sand pipe hanging off the frame's end
      for (const e of [-1, 1]) {
        block(m, "bogieDark", x + e * 1.8 - 0.03, x + e * 1.8 + 0.03, 0.22, 0.74, ...side(s, 0.74, 0.806));
        block(m, "bogieDark", x + e * 1.78 - 0.08, x + e * 1.78 + 0.08, 0.68, 0.78, ...side(s, 0.74, 0.9));
      }
    }
    for (const u of [-0.8, 0.8]) block(m, "bogieDark", x + u - 0.12, x + u + 0.12, 0.42, 0.72, -0.9, 0.9);
    for (const e of [-1, 1]) block(m, "bogieDark", x + e * 1.74 - 0.05, x + e * 1.74 + 0.05, 0.6, 0.74, -0.9, 0.9);
  });
  m.scope("tilt gear", () => {
    // motor, discs and tilt cylinders: a dark mass between the wheels up to the floor
    block(m, "motor", x - 1.74, x + 1.74, 0.46, 0.91, -0.655, 0.655);
    block(m, "motor", x - 0.78, x + 0.78, 0.22, 0.47, -0.6, 0.6);
    // the bolster on its springs, over the drop centre
    block(m, "motor", x - 0.84, x + 0.84, 0.7, 0.893, -1.12, 1.12);
    for (const s of [-1, 1]) {
      for (const u of [-0.26, 0.26]) ribbed(m, "spring", x + u, s * 0.96, 0.7, 0.9, 0.12, 2);
      block(m, "bogieDark", x - 0.3, x + 0.3, 0.4, 0.62, ...side(s, 1.055, 1.13));
      // the yaw damper, slanting from the body's bracket down to the frame
      const y = (u: number) => 0.62 - 0.16 * u, z = s * 1.19;
      m.rod("damper", [x - 0.8, y(-0.8), z], [x + 0.25, y(0.25), z], 0.055, 8);
      m.rod("steel", [x + 0.25, y(0.25), z], [x + 0.8, y(0.8), z], 0.032, 6);
      for (const [u, up] of [[-0.8, 0.884], [0.8, 0.66]] as const) block(m, "bogieDark", x + u - 0.07, x + u + 0.07, y(u) - 0.07, up, ...side(s, 1.04, 1.22));
    }
  });
}

/** A ribbed upright column of n bulges from y0 to y1, r wide: an insulator stack or a coil spring's turns. */
function ribbed(m: MeshBuilder, mat: string, x: number, z: number, y0: number, y1: number, r: number, n: number, sides = 6): void {
  const [thin, wide, h] = [ngon(sides, r * 0.62, 0, x, z), ngon(sides, r, 0, x, z), (y1 - y0) / n];
  for (let i = 0; i < n; i++) {
    m.loft(mat, thin, y0 + i * h, wide, y0 + (i + 0.5) * h, false);
    m.loft(mat, wide, y0 + (i + 0.5) * h, thin, y0 + (i + 1) * h, i === n - 1);
  }
}
