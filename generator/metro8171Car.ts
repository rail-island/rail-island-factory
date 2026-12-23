// The Metrovagonmash 81-71 metro cars (metro.ts): the head car 81-717 and the middle car 81-714,
// redrawn from the photographs in assets/metro-81-71/SOURCES.md on the vlakosimdb drawing's door and
// window places. The body is a straight tube between two curved ends (metro8171Face.ts); its sides
// carry a steel moulding under the windows, four ribs below it and three in the piers, sliding doors
// with a rounded light a leaf and a wide middle seam, windows with a hopper bar near the top; the cab
// has a door on the left side only and a drop window on the right. Running gear, underfloor equipment,
// couplers and the roof's scoops are in metro8171Under.ts.
//
// Side boxes are the drawing's pixels, 0.1 source metres each (tramKit.ts); other sizes are metres.

import type { Box, Volume } from "./csdCoachParts.ts";
import { coachWindow } from "./coachCabin.ts";
import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { Pt, PxBox, Tram } from "./tramKit.ts";
import { block, side } from "./vehicleParts.ts";
import { LOD_GLASS, type LodBand, type LodPart, type LodRect } from "./lodKit.ts";
import { bogieParts, fitUnit, underPart, type UnitEnd } from "./lodUnits.ts";
import { cabFront, endSkin, innerEnd, GUTTER_8171, HALF_8171, JOIN_8171, LOWER_RIBS_8171, MOULDING_8171, PIER_RIBS_8171, type MetroPaintJob } from "./metro8171Face.ts";
import { bogie8171, coupler8171, roofScoops, underframe8171 } from "./metro8171Under.ts";

export type Unit8171 = "headCar" | "middleCar";

export interface Car8171 {
  /** The end walls and the coupling planes, front first (source x). */
  ends: [number, number];
  couplers: [number, number];
  /** The middle between the bogie pivots (source x). */
  middle: number;
  doors: PxBox[];
  windows: PxBox[];
}

export const CARS_8171: Record<Unit8171, Car8171> = {
  headCar: {
    ends: [0.4, 19.7], couplers: [0, 20], middle: 10.1,
    doors: [[23, 29, 38, 48], [70, 29, 85, 48], [117, 29, 132, 48], [164, 29, 179, 48]],
    windows: [[45, 29, 63, 39], [92, 29, 110, 39], [139, 29, 157, 39], [187, 29, 194, 39]],
  },
  middleCar: {
    ends: [0.3, 19.5], couplers: [0, 19.8], middle: 9.95,
    doors: [[21, 29, 36, 48], [68, 29, 83, 48], [115, 29, 130, 48], [162, 29, 177, 48]],
    windows: [[7, 29, 14, 39], [43, 29, 61, 39], [90, 29, 108, 39], [137, 29, 155, 39], [184, 29, 191, 39]],
  },
};

/** The underside of the body. */
const FOOT = HALF_8171[0]![0];
/** The cab's door on the left and window on the right, metres behind the tip, and their heights (solved on 81-717.2 no. 343 and 81-717.1 no. 2504). */
const CAB_DOOR = { d0: 0.385, d1: 0.965, y0: 1.16, y1: 3.035 };
const CAB_WINDOW = { d0: 0.4, d1: 0.93, y0: 2.13, y1: 2.97 };
/** Where the inner ends' corners begin, behind the wall. */
const CORNER_BACK = 0.29;

/** Spans of lo..hi clear of the boxes in `stops`, by 0.02 m. */
function clear(stops: ReadonlyArray<readonly [number, number]>, lo: number, hi: number): Pt[] {
  const out: Pt[] = [];
  let at = lo;
  for (const [a, b] of [...stops].sort((p, q) => p[0] - q[0])) {
    if (a - 0.02 - at > 0.06) out.push([at, a - 0.02]);
    at = Math.max(at, b + 0.02);
  }
  if (hi - at > 0.06) out.push([at, hi]);
  return out;
}

export interface Paint8171 {
  job: MetroPaintJob;
  doorBand: boolean;
  /** The fleet number, and the material it is written in on the sides. */
  number: string;
}

/** A rounded pane in its dark rubber on side s, laid flat on the skin (a leaf's, `lift` over it): the frame over box b, the glass fw inside it. */
function pane(t: Tram, skin: Volume, s: number, b: Box, fw: number, r: number, lift: number): void {
  const g = { x0: b.x0 + fw, y0: b.y0 + fw, x1: b.x1 - fw, y1: b.y1 - fw };
  t.m.scope("frame", () => t.roundPanel(skin, "frame", s, b, r, lift, 0, 3, true));
  t.m.scope("glass", () => t.roundPanel(skin, "glass", s, g, r - fw, lift + 0.004, 0, 3, true));
}

/** Draws a car into the tram builder `t`, whose map has its middle at x = 0. */
export function drawCar8171(t: Tram, unit: Unit8171, paint: Paint8171, gear: { pivots: number; wheelbase: number; wheelR: number }): void {
  const m = t.m, car = CARS_8171[unit], head = unit === "headCar";
  const [front, rear] = [t.fx(car.ends[0]), t.fx(car.ends[1])];
  const section: Pt[] = [...HALF_8171.map(([y, z]): Pt => [z, y]), ...HALF_8171.map(([y, z]): Pt => [-z, y]).reverse()];
  const tube = (name: string, x0: number, x1: number): Volume => ({
    name, section, plan: [[x0, HALF_8171[0]![1]], [x1, HALF_8171[0]![1]]],
    bands: [[FOOT, GUTTER_8171, "silver"]],
  });
  const saloon = tube("saloon", rear + JOIN_8171, front - JOIN_8171);
  // the straight side from end to end, for what lies on it
  const skin = tube("side", rear, front);
  const doors = car.doors.map((d) => t.box(d));
  saloon.openings = [1, -1].flatMap((s) => doors.map((d) => t.doorOpening(s, d)));
  m.scope("body", () => {
    m.scope("saloon", () => {
      t.volume(saloon);
      // the roof's own underside rises to the middle, clear of the saloon's ceiling at the gutter
      const arch: Pt[] = [...section.filter(([, y]) => y >= GUTTER_8171), [0, GUTTER_8171 + 0.03]];
      m.scope("roof", () => m.sweep("roof", "x", arch, rear + JOIN_8171, arch, front - JOIN_8171, false));
    });
    m.scope(head ? "cab" : "front wall", () => endSkin(m, 1, front, head ? paint.job : null));
    m.scope("rear wall", () => endSkin(m, -1, -rear, null));
  });

  const [lo, hi] = [rear + CORNER_BACK, head ? front - 0.4 : front - CORNER_BACK];
  const cabDoor: Box = { x0: front - CAB_DOOR.d1, x1: front - CAB_DOOR.d0, y0: CAB_DOOR.y0, y1: CAB_DOOR.y1 };
  const cabWindow: Box = { x0: front - CAB_WINDOW.d1, x1: front - CAB_WINDOW.d0, y0: CAB_WINDOW.y0, y1: CAB_WINDOW.y1 };
  const windows = car.windows.map((w) => t.box(w));
  for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => {
    // a raised strip along the side: its face, head and foot
    const H = HALF_8171[0]![1];
    const rail = (mat: string, x0: number, x1: number, y0: number, y1: number, proud: number, edges = true) => {
      const z = s * (H + proud), w = s * (H - 0.002);
      m.facets(mat, [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y0, z], [x1, y1, z], [x0, y1, z]], [0, 0, s]);
      if (edges) for (const [y, n] of [[y0, -1], [y1, 1]] as Pt[]) m.facets(mat, [[x0, y, w], [x1, y, w], [x1, y, z], [x0, y, w], [x1, y, z], [x0, y, z]], [0, n, 0]);
    };
    const strip = (mat: string, x0: number, x1: number, y0: number, y1: number, proud: number, depth: number) => t.sidePanel(skin, mat, s, { x0, x1, y0, y1 }, proud, depth);
    const doorway = head && s < 0 ? [...doors, cabDoor] : doors;
    const stops = doorway.map((d): Pt => [d.x0, d.x1]);
    const glazed = windows.concat(head && s > 0 ? [cabWindow] : []).map((d): Pt => [d.x0, d.x1]);
    m.scope("ribs", () => {
      for (const [a, b] of clear(stops, lo, hi)) for (const y of LOWER_RIBS_8171) rail("rib", a, b, y - 0.014, y + 0.014, 0.011);
      for (const [a, b] of clear([...stops, ...glazed], lo, hi)) if (b - a > 0.15) for (const y of PIER_RIBS_8171) rail("rib", a, b, y - 0.013, y + 0.013, 0.011);
    });
    m.scope("moulding", () => {
      const [y0, y1] = MOULDING_8171;
      for (const [a, b] of clear(stops, lo, hi)) {
        rail("trim", a, b, y0, y1, 0.016);
        for (const k of [0.33, 0.67]) rail("groove", a + 0.004, b - 0.004, y0 + (y1 - y0) * k - 0.006, y0 + (y1 - y0) * k + 0.006, 0.0185, false);
      }
    });
    m.scope("gutter", () => {
      rail("trim", rear + JOIN_8171, front - JOIN_8171, GUTTER_8171 - 0.016, GUTTER_8171 + 0.014, 0.022);
      rail("groove", rear + CORNER_BACK, head ? front - 0.98 : front - CORNER_BACK, FOOT + 0.004, FOOT + 0.02, 0.004, false);
    });
    m.scope("windows", () => windows.forEach((b, i) => m.scope(`window ${i + 1}`, () => {
      pane(t, skin, s, b, 0.045, 0.14, 0.004);
      coachWindow(t, s, { x0: b.x0 + 0.045, y0: b.y0 + 0.045, x1: b.x1 - 0.045, y1: b.y1 - 0.045 });
      if (b.x1 - b.x0 < 1) return;
      // the hopper: a bar across near the top and the post over its middle
      const c = (b.x0 + b.x1) / 2;
      m.scope("hopper", () => {
        rail("frame", b.x0 + 0.045, b.x1 - 0.045, 2.775, 2.81, 0.02);
        rail("frame", c - 0.016, c + 0.016, 2.81, b.y1 - 0.045, 0.016, false);
      });
    })));
    m.scope("doors", () => doors.forEach((d, i) => m.scope(`door ${i + 1}`, () => door(t, skin, saloon, s, d, paint))));
    if (head && s < 0) m.scope("cab door", () => {
      t.roundPanel(skin, "seam", s, cabDoor, 0.16, 0.005, 0, 3, true);
      t.roundPanel(skin, "silver", s, { x0: cabDoor.x0 + 0.018, x1: cabDoor.x1 - 0.018, y0: cabDoor.y0 + 0.05, y1: cabDoor.y1 - 0.018 }, 0.145, 0.0085, 0, 3, true);
      pane(t, skin, s, { x0: cabDoor.x0 + 0.06, x1: cabDoor.x1 - 0.06, y0: 2.12, y1: 2.94 }, 0.028, 0.12, 0.012);
      strip("steel", cabDoor.x0 + 0.001, cabDoor.x1 - 0.001, cabDoor.y0 + 0.001, cabDoor.y0 + 0.055, 0.03, 0.028);
      const z = -(HALF_8171[0]![1] + 0.045);
      m.rod("steel", [cabDoor.x1 - 0.05, 1.31, z], [cabDoor.x1 - 0.05, 1.87, z], 0.012, 6);
      for (const y of [1.32, 1.86]) m.rod("steel", [cabDoor.x1 - 0.05, y, z + 0.05], [cabDoor.x1 - 0.05, y, z], 0.011, 5);
      block(m, "steel", cabDoor.x0 + 0.03, cabDoor.x0 + 0.06, 1.98, 2.09, ...side(s, 1.352, 1.39));
    });
    if (head && s > 0) m.scope("cab window", () => {
      pane(t, skin, s, cabWindow, 0.04, 0.13, 0.004);
      rail("frame", cabWindow.x0 + 0.035, cabWindow.x1 - 0.035, 2.545, 2.575, 0.02);
    });
    // the upright grab rails on the piers beside the doors
    m.scope("handrails", () => {
      const z = s * (HALF_8171[0]![1] + 0.05);
      for (const d of doors) {
        const x = d.x1 + 0.075;
        m.rod("steel", [x, 1.72, z], [x, 2.12, z], 0.013, 4);
        for (const y of [1.735, 2.105]) m.rod("steel", [x, y, s * 1.345], [x, y, z], 0.011, 4, false);
      }
    });
    // Prague's head car has its number on the skirt (metro8171Face.ts)
    if (paint.job === "budapest") m.scope("fleet number", () => {
      // Budapest's cast numerals under the moulding, behind the first door and before the last
      for (const x of [doors[0]!.x0 - 0.42, doors[3]!.x1 + 0.42]) t.inscription(skin, s, x, [{ text: paint.number, y: 1.86, h: 0.115 }], 0.016, "numeral");
    });
  });

  const joint = 0.8;
  m.scope("front end", () => {
    if (head) cabFront(m, front, paint.job, paint.number);
    else innerEnd(m, 1, front);
    m.scope("coupler", () => coupler8171(m, 1, front - 0.5, t.fx(car.couplers[0]), joint, head));
  });
  m.scope("rear end", () => {
    innerEnd(m, -1, -rear);
    m.scope("coupler", () => coupler8171(m, -1, rear + 0.5, t.fx(car.couplers[1]), joint, false));
  });
  m.scope("roof equipment", () => roofScoops(m, rear + 1.05, front - 1.1));
  const mid = t.fx(car.middle), pivots: Pt = [mid + gear.pivots / 2, mid - gear.pivots / 2];
  m.scope("underframe", () => underframe8171(m, pivots[0], pivots[1], FOOT - 0.004));
  m.scope("end sleepers", () => {
    // the sleeper and its brake gear between the end and the first wheel, at both ends
    for (const [x0, x1] of [[pivots[0] + 1.98, pivots[0] + 2.2], [pivots[1] - 2.2, pivots[1] - 1.98]] as Pt[]) block(m, "underframe", x0, x1, 0.44, FOOT - 0.006, -0.98, 0.98);
  });
  m.scope("running gear", () => pivots.forEach((x, i) => m.scope(`bogie ${i + 1}`, () => m.bogie(() => bogie8171(m, x, gear.wheelbase, gear.wheelR, FOOT - 0.005)))));
}

/** A double sliding door over box d on side s: leaves into the wall, a rounded light and the yellow band on each, the kick line, the middle seam, the rounded head and the sill. */
function door(t: Tram, skin: Volume, saloon: Volume, s: number, d: Box, paint: Paint8171): void {
  const m: MeshBuilder = t.m;
  const mid = (d.x0 + d.x1) / 2, H = HALF_8171[0]![1];
  // a flat stripe on a leaf (the builder in use is the leaf's own while it is drawn)
  const stripe = (mat: string, b: Box | null, proud: number): void => {
    if (!b) return;
    const z = s * (H + proud);
    t.m.facets(mat, [[b.x0, b.y0, z], [b.x1, b.y0, z], [b.x1, b.y1, z], [b.x0, b.y0, z], [b.x1, b.y1, z], [b.x0, b.y1, z]], [0, 0, s]);
  };
  t.door(saloon, s, d, "doorRed", {
    opens: { kind: "pocket", leaves: 2 },
    leafWork: (clip) => {
      if (paint.doorBand) stripe("doorYellow", clip({ x0: d.x0 + 0.05, x1: d.x1 - 0.05, y0: 1.985, y1: 2.095 }), 0.0135);
      stripe("groove", clip({ x0: d.x0 + 0.05, x1: d.x1 - 0.05, y0: 1.315, y1: 1.33 }), 0.0135);
      for (const [x0, x1] of [[d.x0 + 0.1, mid - 0.085], [mid + 0.085, d.x1 - 0.1]] as Pt[]) {
        const w = clip({ x0, x1, y0: 2.13, y1: 2.94 });
        if (w) m.scope("light", () => pane(t, skin, s, w, 0.03, 0.13, 0.013));
      }
      // the rubber edge of each leaf at the middle
      for (const [x0, x1] of [[mid - 0.052, mid], [mid, mid + 0.052]] as Pt[]) {
        stripe("rubber", clip({ x0, x1, y0: d.y0 + 0.03, y1: d.y1 - 0.03 }), 0.0165);
      }
    },
  });
  // the doorway's rounded upper corners, in the body's paint over the leaves
  m.scope("head corners", () => {
    const r = 0.14, z = s * (H + 0.0125);
    for (const k of [-1, 1]) {
      const cx = (k > 0 ? d.x1 : d.x0) - k * 0.02, cy = d.y1 - 0.02;
      const arc = (rr: number, i: number): [number, number, number] => { const a = (i / 3) * (Math.PI / 2); return [cx - k * r + k * rr * Math.cos(a), cy - r + rr * Math.sin(a), z]; };
      for (let i = 0; i < 3; i++) {
        m.facets("silver", [[cx, cy, z], arc(r, i), arc(r, i + 1)], [0, 0, s]);
        m.facets("seam", [arc(r - 0.02, i), arc(r, i), arc(r, i + 1), arc(r - 0.02, i), arc(r, i + 1), arc(r - 0.02, i + 1)], [0, 0, s]);
      }
    }
  });
  m.scope("sill", () => t.sidePanel(skin, "groove", s, { x0: d.x0 + 0.002, x1: d.x1 - 0.002, y0: d.y0 + 0.002, y1: d.y0 + 0.04 }, 0.026, 0.024));
}

/** A car from afar: the tube with its rounded ends, the cab's mask and panes, the windows and, where they are `red`, the doors. */
export function lodCar8171(palette: Record<string, MaterialSpec>, unit: Unit8171, t: Tram, gear: { pivots: number; wheelbase: number; wheelR: number }, red: boolean): MeshBuilder {
  const car = CARS_8171[unit], head = unit === "headCar";
  const [front, rear] = [t.fx(car.ends[0]), t.fx(car.ends[1])], mid = t.fx(car.middle);
  const crown = HALF_8171[HALF_8171.length - 1]![0];
  const side: LodBand[] = [[FOOT, 3.17, "silver"], [3.17, crown, "roof"]];
  const pane = (l0: number, l1: number, y0: number, y1: number, mat: string): LodRect => ({ u: [l0, l1], y: [y0, y1], mat });
  const inner = [pane(-1.15, -0.42, 2.13, 2.95, LOD_GLASS), pane(0.42, 1.15, 2.13, 2.95, LOD_GLASS)].map((w): LodRect => ({ ...w, optional: 20 }));
  const half = gear.wheelbase / 2 + gear.wheelR + 0.3;
  // the ends upright to the gutter, the dome in one slope
  const end = (e: number, tip: number, windows: LodRect[]): UnitEnd => ({
    tip: ([[FOOT, 0], [3.17, 0], [crown, 0.6]] as Pt[]).map(([y, d]): Pt => [y, e * (tip - d)]),
    windows,
  });
  // Prague's red doors and the windows stand 25 mm proud, two triangles each: cut into the side they would cost the shell's shape
  const plates = (scope: string, mat: string, boxes: readonly PxBox[], optional?: number): LodPart => ({
    ...(optional !== undefined ? { optional } : {}),
    draw: (m) => m.scope(scope, () => {
      for (const q of boxes) for (const s of [-1, 1]) {
        const w = t.box(q), z = s * 1.375;
        m.facets(mat, [[w.x0, w.y0, z], [w.x1, w.y0, z], [w.x1, w.y1, z], [w.x0, w.y0, z], [w.x1, w.y1, z], [w.x0, w.y1, z]], [0, 0, s]);
      }
    }),
  });
  const wide = car.windows.filter((w) => w[2] - w[0] > 10), narrow = car.windows.filter((w) => w[2] - w[0] <= 10);
  return fitUnit({
    palette,
    bodies: [{
      y0: FOOT, hw: [[FOOT, 1.35], [3.17, 1.35], [crown, 0.6]], side, roof: "roof",
      front: end(1, front, head ? [pane(-1.15, 1.15, 1.4, 3.15, "mask"), pane(-1.1, 1.1, 1.9, 2.95, LOD_GLASS)] : inner),
      rear: end(-1, -rear, inner),
      windows: [],
    }],
    parts: [
      ...bogieParts([mid + gear.pivots / 2, mid - gear.pivots / 2].map((x) => [x, half] as const), FOOT),
      underPart(mid + 3.9, mid - 3.9, 0.35, FOOT, 1.12, 30),
      plates("windows", LOD_GLASS, wide),
      plates("end windows", LOD_GLASS, narrow, 10),
      ...(red ? [plates("doors", "doorRed", car.doors)] : []),
    ],
  }, 100);
}
