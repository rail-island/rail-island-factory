// The Shinkansen 0 series, the Japanese National Railways' first high-speed
// train (1964-2008): one design whose `unit` picks the car - the end car with
// its bullet nose (type 21, the default: a motor car like every 0 series car),
// the intermediate motor car (type 25), its pantograph partner (type 26), the
// Green car and the buffet car (type 35) - or the whole train, articulated:
// `cars` cars, an end car at each end (the rear one turned), each car a section
// on its own two bogies. `livery` is the JNR ivory and blue on the 1964 build
// with its large windows, JR West's 2002 "fresh green" on the later build with a
// small window a seat row, or the Doctor Yellow test train 922-26.
//
// Published figures: 25.15 m end car and 25.0 m intermediate car over the
// couplers, roof 3.975 m, bogie centres 17.5 m, DT200 bogies of 2.5 m wheelbase
// on 910 mm wheels. The body is narrowed from 3.383 m to the repository's
// envelope. The nose with its cab and plough is shinkansen0Nose.ts, everything
// behind it shinkansen0Car.ts (measurements in their heads); the straight body
// is lofted by sliceBody.ts. See docs/models/shinkansen-0.md.

import { ngon, type MaterialSpec, type MeshBuilder } from "./meshBuilder.ts";
import { Coach } from "./csdCoachParts.ts";
import { resolveParams, type GameProperties, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { block, side } from "./vehicleParts.ts";
import { centreCoupler, EMU_CATALOG, enumParam } from "./emuParts.ts";
import { LOD_GLASS, type LodBand, type LodPart, type LodSections } from "./lodKit.ts";
import { bogieParts, fitUnit, sideGlass, turnBody, type UnitBody } from "./lodUnits.ts";
import { articulate, knee as linkKnee } from "./tramKit.ts";
import type { Pt } from "./sliceLoft.ts";
import { drawShell, sideLettering, sidePanel, sliceCabin, type SliceBody, type SliceDoorway } from "./sliceBody.ts";
import { arcPoint, BODY, CREW, CREW_Y, crewDoor, drawNose, JOIN, noseLettering, nosePaint, SKIRT } from "./shinkansen0Nose.ts";
import { carBody, carEnd, carLayout, clover, DOOR_Y, drawBogie, hatch, PANE_Y, PANTOGRAPH_D, pantographShield, roofCowl, sideMarks, sideWindow, skirts, type Build, type CarLayout } from "./shinkansen0Car.ts";
import { liftable } from "./liftable.ts";
import { openable, plugMove } from "./doors.ts";
import { RAIL_COLLECTOR_TOP } from "./collector.ts";

/** What the design builds: one car, or the whole train. */
export type Shinkansen0Unit = "endCar" | "motorCar" | "pantographCar" | "greenCar" | "buffetCar" | "train";
export type Shinkansen0Car = Exclude<Shinkansen0Unit, "train">;
export type Shinkansen0Livery = "jnr" | "freshGreen" | "doctorYellow";

/** The train's car counts, at most eight: an end car at each end and pairs of motor cars between them (one group of three in an odd train). */
export const SHINKANSEN0_CARS = [2, 3, 4, 5, 6, 7, 8];

export const SHINKANSEN0_PARAMS: readonly ParamSpec[] = [
  enumParam("unit", "Car", {
    endCar: "End car 21",
    motorCar: "Motor car 25",
    pantographCar: "Pantograph 26",
    greenCar: "Green car 15",
    buffetCar: "Buffet car 35",
    train: "Full train",
  }),
  {
    ...enumParam("cars", "Cars", Object.fromEntries(SHINKANSEN0_CARS.map((n) => [String(n), `${n} cars`]))),
    default: "4",
    when: { name: "unit", values: ["train"] },
    // the longer Hikari formations offered before the eight-car limit
    retired: { "10": { cars: "8" }, "12": { cars: "8" }, "14": { cars: "8" }, "16": { cars: "8" } },
  },
  enumParam("livery", "Livery", {
    jnr: "JNR ivory, blue",
    freshGreen: "JR West green",
    doctorYellow: "Doctor Yellow",
  }),
];

/** Lengths over the couplers (m). */
export const SHINKANSEN0_LENGTH = { endCar: 25.15, middle: 25.0 } as const;
/** Half the 0.5 m between two bodies: each car's coupling plane. */
export const SHINKANSEN0_GAP = 0.25;
/** The bogie centres, 17.5 m apart, 3.5 m in from each inner body end. */
export const SHINKANSEN0_BOGIE_CENTRES = 17.5;
export const SHINKANSEN0_WHEELBASE = 2.5;
const WHEEL_R = 0.455;
/** The crown above the rail. */
export const SHINKANSEN0_HEIGHT = BODY.C;
const COUPLER_Y = 1.0;
/** The running numbers on the sides, only as photographed on a car of that kind and livery. */
export const SHINKANSEN0_NUMBERS: Record<Shinkansen0Livery, Partial<Record<Shinkansen0Car, string>>> = {
  jnr: { endCar: "21-1", greenCar: "16-1", buffetCar: "35-1" },
  freshGreen: { endCar: "22-7951" },
  doctorYellow: { endCar: "922-26" },
};

const isEnd = (car: Shinkansen0Car) => car === "endCar";
export const shinkansen0Length = (car: Shinkansen0Car): number => (isEnd(car) ? SHINKANSEN0_LENGTH.endCar : SHINKANSEN0_LENGTH.middle);
/** The body from its +X end (the nose tip of an end car) to its -X wall. */
const bodyLength = (car: Shinkansen0Car): number => shinkansen0Length(car) - (isEnd(car) ? SHINKANSEN0_GAP : 2 * SHINKANSEN0_GAP);
/** Bogie centres, d metres back from the body's +X end. */
export function shinkansen0Bogies(car: Shinkansen0Car): [number, number] {
  const L = bodyLength(car);
  return [L - 3.5 - SHINKANSEN0_BOGIE_CENTRES, L - 3.5];
}

// --- liveries ----------------------------------------------------------------------------------

interface Livery {
  palette: Record<string, MaterialSpec>;
  /** The build this livery was photographed on (shinkansen0Car.ts). */
  build: Build;
  /** The side's stripes between the belly and the shoulder, bottom up: [y0, y1, mat]; the rest is `body`. */
  stripes: Array<[number, number, string]>;
  /** The front end of each stripe on the nose: its lower and upper edge as [d, y], from its foremost point back. */
  fronts: Array<{ lo: Pt[]; hi: Pt[] }>;
  /** The paint along the roof's edge, under the cowl. */
  roofEdge: string;
  /** The panes' frames in the cab, and their width. */
  cab: { frame: string; rim: number };
}

const c = (color: string, roughness = 0.4, metallic?: number): MaterialSpec => ({ color, roughness, ...(metallic !== undefined ? { metallic } : {}) });

const BLUE = "#1d4a94";
const LIVERIES: Record<Shinkansen0Livery, Livery> = {
  // Ivory No. 1 and Blue No. 20: the window band, the skirts and the plough, a line along the roof's edge
  jnr: {
    palette: { body: c("#ebe8dc"), cap: c("#f1efe6", 0.25), band: c(BLUE), plough: c(BLUE), skirt: c(BLUE), roof: c("#bab7ae", 0.6), shield: c("#b5b3ac", 0.5), bolt: c("#163a78"), fin: c("#3563ad") },
    build: "large",
    stripes: [[2.0, 2.99, "band"]],
    fronts: [{ lo: [[3.285, 2.29], [3.32, 2.16], [3.38, 2.07], [3.48, 2.02], [3.62, 2.0]], hi: [[3.285, 2.29], [3.32, 2.4], [3.42, 2.52], [3.6, 2.66], [3.85, 2.79], [4.15, 2.905], [4.45, 2.97], [4.7, 2.99]] }],
    roofEdge: "band",
    cab: { frame: "frame", rim: 0.012 },
  },
  // JR West's 2002 renewal of the last Kodama sets: silver grey, a dark grey window band, a fresh green line under it
  freshGreen: {
    palette: { body: c("#c6cacb"), cap: c("#ccd0d1", 0.25), band: c("#474c51"), line: c("#86bd2b"), plough: c("#5d6266", 0.4, 0.3), skirt: c("#4d5257"), roof: c("#b4b7b7", 0.6), shield: c("#b4b7b7", 0.5), bolt: c("#393d41"), fin: c("#8f9599", 0.35, 0.3) },
    build: "small",
    stripes: [[1.87, 2.17, "line"], [2.17, 2.99, "band"]],
    fronts: [
      { lo: [[3.3, 2.1], [3.34, 1.99], [3.42, 1.92], [3.56, 1.87]], hi: [[3.3, 2.17], [3.56, 2.17]] },
      { lo: [[3.3, 2.17], [3.56, 2.17]], hi: [[3.3, 2.2], [3.32, 2.32], [3.4, 2.5], [3.55, 2.68], [3.75, 2.82], [4.0, 2.92], [4.3, 2.98], [4.5, 2.99]] },
    ],
    roofEdge: "body",
    cab: { frame: "band", rim: 0.03 },
  },
  // the 922 series test train built on the 0 series: yellow, the blue stripe under the windows drooping toward the lamp
  doctorYellow: {
    palette: { body: c("#efbf1f"), cap: c("#f0c325", 0.25), band: c("#29457f"), plough: c("#29457f"), skirt: c("#29457f"), roof: c("#b9bab4", 0.6), shield: c("#b9bab4", 0.5), bolt: c("#1a3468"), fin: c("#47639b") },
    build: "test",
    stripes: [[1.69, 2.01, "band"]],
    fronts: [{ lo: [[1.98, 1.785], [2.0, 1.73], [2.06, 1.69]], hi: [[1.98, 1.785], [2.0, 1.825], [2.12, 1.86], [2.5, 1.93], [2.9, 1.985], [3.35, 2.01]] }],
    roofEdge: "band",
    cab: { frame: "frame", rim: 0.012 },
  },
};

const PALETTE: Record<string, MaterialSpec> = {
  glass: { ...c("#27323d", 0.12, 0.2), glass: true },
  cabGlass: { ...c("#1d252e", 0.1, 0.25), glass: true },
  frame: c("#a9adb0", 0.35, 0.4),
  rubber: c("#1c1c1e", 0.9),
  bellows: c("#2a2b2d", 0.9),
  chrome: c("#b4b8bb", 0.25, 0.6),
  lampBowl: c("#96634a", 0.2, 0.4),
  lampRim: c("#6a4a3c", 0.3, 0.4),
  lampGlass: { ...c("#c9a386", 0.15), lamp: { role: "head" } },
  lampRed: { ...c("#74382b", 0.25), lamp: { role: "tail" } },
  under: c("#2a2c2f", 0.85),
  equipment: c("#3b3d40", 0.8),
  motor: c("#2e3033", 0.8),
  coupler: c("#2a2b2d", 0.6, 0.3),
  slot: c("#232527", 0.85),
  seam: c("#77766f", 0.7),
  doorSeam: c("#666b6f", 0.6),
  steel: c("#5d5955", 0.6, 0.3),
  wheel: c("#474340", 0.7, 0.2),
  rail: c("#c9cbcc", 0.3, 0.5),
  gangwayDoor: c("#8d9092", 0.5, 0.2),
  lettering: c("#2a2c30", 0.5),
  lettering2: c("#f2f3ef", 0.5),
  jrBlue: c("#1f63b5", 0.5),
  green: c("#2f9a45", 0.45),
  pantograph: c("#4a4c50", 0.6, 0.2),
  carbon: c("#2b2b2b", 0.8),
  insulator: c("#6d4a3c", 0.4),
  insulatorDark: c("#4a3a33", 0.4),
  bogieFrame: c("#3a3c3f", 0.8),
  axleBox: c("#4b4d50", 0.7),
  spring: c("#5a5d60", 0.6, 0.2),
  airSpring: c("#6d7073", 0.7),
};

// --- the cars --------------------------------------------------------------------------------------

/** The paint of edge k of the straight car's slice (sliceBody.ts halfSlice): the belly's edge, the side with its stripes, the roof's arc. */
function edgeMat(L: Livery, k: number): string {
  if (k < 2) return "under";
  if (k === 2) return "body";
  // the stripes' edges: 3 .. 3 + 2n; a stripe lies between edge 3 + 2i and 4 + 2i
  const j = k - 3, n = 2 * L.stripes.length;
  if (j <= n) return j % 2 === 1 ? L.stripes[(j - 1) / 2]![2] : "body";
  const arc = j - n - 1;
  return arc === 0 ? "body" : arc === 1 ? L.roofEdge : "roof";
}

/** A door's leaf inside its frame. */
const LEAF_INSET = 0.02;

/** A plug door in the frame [d0, d1] x [y0, y1]: the leaf in the side's paint and its window, opening as one (doors.ts) toward the car's middle. */
function sideDoor(m: MeshBuilder, L: Livery, p: SliceBody, X: (d: number) => number, s: number, [d0, d1]: Pt, [y0, y1]: Pt, pane: { y: Pt; inset: number }): void {
  const slide = (d0 + d1) / 2 < p.length / 2 ? 1 : -1;
  const k = LEAF_INSET;
  m.scope("outline", () => {
    sidePanel(m, p, X, s, "doorSeam", d0, d0 + k, y0, y1, 0.006, 0.03);
    sidePanel(m, p, X, s, "doorSeam", d1 - k, d1, y0, y1, 0.006, 0.03);
    sidePanel(m, p, X, s, "doorSeam", d0 + k, d1 - k, y0, y0 + k, 0.006, 0.03);
    sidePanel(m, p, X, s, "doorSeam", d0 + k, d1 - k, y1 - k, y1, 0.006, 0.03);
  });
  const dx = X(d0 + slide * (d1 - d0)) - X(d0);
  const bands: Array<[number, number, string]> = [];
  let from = y0 + k;
  for (const [a, b, mat] of L.stripes) { bands.push([from, a, "body"], [a, b, mat]); from = b; }
  bands.push([from, y1 - k, "body"]);
  openable(m, (mm, o) =>
    mm.moved(plugMove(o, s, dx), () => {
      mm.scope("leaf", () => {
        for (const [lo, hi, mat] of bands) if (hi - lo > 1e-6) sidePanel(mm, p, X, s, mat, d0 + k, d1 - k, lo, hi, 0.004, 0.003);
      });
      mm.scope("glass", () => {
        sidePanel(mm, p, X, s, "rubber", d0 + pane.inset - 0.025, d1 - pane.inset + 0.025, pane.y[0] - 0.025, pane.y[1] + 0.025, 0.008, 0.003);
        sidePanel(mm, p, X, s, "glass", d0 + pane.inset, d1 - pane.inset, pane.y[0], pane.y[1], 0.012, 0.003);
      });
    }),
  );
  m.scope("step", () => sidePanel(m, p, X, s, "frame", d0, d1, y0 - 0.035, y0 - 0.004, 0.012, 0.03));
}

/** The end car's nose in its livery. */
function paintedNose(m: MeshBuilder, L: Livery, X: (d: number) => number, opens: boolean, livery: Shinkansen0Livery): void {
  drawNose(m, X, { frame: L.cab.frame, rim: L.cab.rim, stripe: L.roofEdge, doorway: opens });
  m.scope("stripes", () => L.stripes.forEach(([, , mat], i) => nosePaint(m, X, mat, L.fronts[i]!.lo, L.fronts[i]!.hi, JOIN, 0.005, opens ? CREW : undefined)));
  m.scope("crew door", () => crewDoor(m, X, !opens));
  m.scope("running number", () => {
    noseLettering(m, X, SHINKANSEN0_NUMBERS[livery].endCar!, 4.02, 1.32, 0.1, "lettering");
    if (livery === "freshGreen") noseLettering(m, X, "JR", 4.02, 1.32, 0.13, "jrBlue", -0.42);
  });
}

/** The fittings at an inner end at d `wall` (e: +1 the +X end): the end wall, a gangway frame (a lone car) and the coupler. */
function innerEnd(m: MeshBuilder, X: (d: number) => number, e: number, wall: number, gangway: boolean): void {
  const face = e > 0 ? -SHINKANSEN0_GAP : wall + SHINKANSEN0_GAP;
  carEnd(m, X, e, wall);
  if (gangway)
    m.scope("gangway", () => {
      const [a, b] = [X(wall) + e * 0.072, X(face) - e * 0.01].sort((q, r) => q - r) as [number, number];
      for (const z of [-1, 1]) block(m, "rubber", a, b, 1.2, 3.4, ...side(z, 0.55, 0.78));
      block(m, "rubber", a, b, 3.2, 3.4, -0.55, 0.55);
      block(m, "rubber", a, b, 1.2, 1.32, -0.55, 0.55);
    });
  m.scope("coupler", () => centreCoupler(m, e, X(wall + e * 0.9), X(face), COUPLER_Y));
}

/** A diamond pantograph (the PS200): base, the lower and upper frames' rhombus either side, the collector. Raised to `top`. */
function diamondPantograph(m: MeshBuilder, x: number, roof: number, top: number): void {
  liftable(m, "pantograph", (mm, lift) => diamondPantographAt(mm, x, roof, top, lift));
}

/**
 * The diamond pantograph at `lift`, 0 folded to 1 raised to `top`: each half's
 * lower and upper frame keep the lengths they have raised, the knee where their
 * circles meet, outside the line from the base pivot to the head.
 */
function diamondPantographAt(m: MeshBuilder, x: number, roof: number, top: number, lift: number): void {
  const y = roof + 0.32;
  m.scope("insulators", () => {
    // tall ribbed posts, one at each corner of the base
    for (const dx of [-0.6, 0.6])
      for (const z of [-0.5, 0.5]) {
        m.prism("insulator", ngon(8, 0.055, 0, x + dx, z), roof - 0.06, y - 0.04);
        for (let i = 0; i < 4; i++) m.prism("insulator", ngon(8, 0.105, 0, x + dx, z), roof + 0.02 + i * 0.062, roof + 0.045 + i * 0.062);
      }
  });
  m.scope("base", () => {
    for (const z of [-0.5, 0.5]) block(m, "pantograph", x - 0.72, x + 0.72, y - 0.04, y + 0.02, z - 0.04, z + 0.04);
    for (const dx of [-0.65, 0.65]) block(m, "pantograph", x + dx - 0.035, x + dx + 0.035, y - 0.04, y + 0.03, -0.52, 0.52);
  });
  const raisedHead = top - 0.06;
  const head = y + 0.25 + (raisedHead - y - 0.25) * lift;
  // the frames' lengths in the half's own plane (x outward), fixed by the raised pose
  const raisedKnee = (y + raisedHead) / 2;
  const lower = Math.hypot(0.95 - 0.5, raisedKnee - y);
  const upper = Math.hypot(0.95 - 0.12, raisedHead - raisedKnee);
  const [kx, knee] = linkKnee([0.5, y], lower, [0.12, head], upper, -1);
  m.scope("frames", () => {
    for (const z of [-0.42, 0.42]) {
      for (const dx of [-1, 1]) {
        m.rod("pantograph", [x + dx * 0.5, y, z], [x + dx * kx, knee, z * 0.9], 0.025);
        m.rod("pantograph", [x + dx * kx, knee, z * 0.9], [x + dx * 0.12, head, z * 0.55], 0.02);
      }
    }
    // the cross ties at the knees and the hinge shafts
    for (const dx of [-1, 1]) m.rod("pantograph", [x + dx * kx, knee, -0.38], [x + dx * kx, knee, 0.38], 0.018);
    for (const dx of [-0.5, 0.5]) m.rod("pantograph", [x + dx, y, -0.46], [x + dx, y, 0.46], 0.03);
  });
  m.scope("head", () => {
    for (const dx of [-0.13, 0.13]) block(m, "carbon", x + dx - 0.03, x + dx + 0.03, head, head + 0.06, -0.62, 0.62);
    block(m, "pantograph", x - 0.15, x + 0.15, head - 0.03, head + 0.005, -0.3, 0.3);
    for (const s of [-1, 1]) {
      const [a, b] = side(s, 0.62, 0.86);
      block(m, "pantograph", x - 0.02, x + 0.02, head - 0.06, head + 0.03, a, b);
    }
  });
}

/** The raised collector's height: the game's contact wire, not the Shinkansen's own 5.0 m one. */
export const SHINKANSEN0_WIRE = RAIL_COLLECTOR_TOP;

function drawCar(coach: Coach, livery: Shinkansen0Livery, car: Shinkansen0Car, X: (d: number) => number, gangway: boolean, pantograph = car === "pantographCar"): void {
  const m = coach.m, L = LIVERIES[livery];
  const end = isEnd(car), length = bodyLength(car), from = end ? JOIN : 0;
  const lay: CarLayout = carLayout(car, L.build);
  const edges = L.stripes.flatMap(([a, b]) => [a, b]);
  const p = carBody(length, edges);
  // the test train's end car has the crew door alone: it opens there, elsewhere it is drawn shut
  const crewOpens = end && lay.doors.length === 0;
  const doors: Array<{ d: Pt; y: Pt }> = crewOpens ? [{ d: [CREW[0] - LEAF_INSET, CREW[1] + LEAF_INSET], y: [CREW_Y[0] - LEAF_INSET, CREW_Y[1] + LEAF_INSET] }] : lay.doors.map((d) => ({ d, y: DOOR_Y }));
  const pane: { y: Pt; inset: number } = crewOpens ? { y: [2.2, 2.88], inset: 0.13 } : L.build === "large" ? { y: [2.42, 2.98], inset: 0.2 } : { y: [2.22, 2.95], inset: 0.24 };
  // the leaves' boxes, the doorways into the cabin (doors.ts)
  const leaves: SliceDoorway[] = [1, -1].flatMap((s) => doors.map(({ d, y }) => ({ s, d0: d[0] + LEAF_INSET, d1: d[1] - LEAF_INSET, y0: y[0] + LEAF_INSET, y1: y[1] - LEAF_INSET })));
  m.scope("body", () => {
    m.scope("shell", () => {
      // open 2 mm beyond each leaf, under its frame
      const cut = crewOpens ? [] : leaves.map((o) => ({ s: o.s, d0: o.d0 - 0.002 - from, d1: o.d1 + 0.002 - from, y0: o.y0 - 0.002, y1: o.y1 + 0.002 }));
      const [e0, edge] = [arcPoint(1)[1], arcPoint(2)[1]];
      drawShell(m, carBody(length - from, edges), (d) => X(d + from), (_, k) => edgeMat(L, k), () => [[BODY.A - 0.02, e0, "body"], [e0, edge, L.roofEdge], [edge, BODY.C, "roof"]], cut);
    });
    for (const s of [1, -1])
      m.scope(s > 0 ? "right side" : "left side", () => {
        m.scope("doors", () => doors.forEach(({ d, y }, i) => m.scope(`door ${i + 1}`, () => sideDoor(m, L, p, X, s, d, y, pane))));
        m.scope("windows", () => lay.windows.forEach((w, i) => m.scope(`window ${i + 1}`, () => sideWindow(m, p, X, s, w, PANE_Y[L.build], L.build === "large" ? "frame" : "doorSeam"))));
        if (lay.hatches) m.scope("service hatch", () => lay.hatches!.forEach((d) => hatch(m, p, X, s, d)));
        m.scope("marks", () => sideMarks(m, p, X, s, lay));
        // the low panel in the side of the end car, its joint alone
        if (end && L.build === "large") m.scope("panel", () => hatch(m, p, X, s, [11.76, 12.73], 1.12, 1.97));
        const number = SHINKANSEN0_NUMBERS[livery][car];
        if (number && !end) m.scope("running number", () => sideLettering(m, p, X, s, number, 1.62, 1.42, 0.1, "lettering"));
        if (livery === "doctorYellow" && end) m.scope("car plate", () => { sidePanel(m, p, X, s, "band", 5.28, 5.5, 2.92, 3.13, 0.006, 0.004); sideLettering(m, p, X, s, "7", 5.39, 2.95, 0.15, "lettering2", 0.01, 0.022); });
        if (lay.clover) m.scope("green emblems", () => lay.clover!.forEach((d) => clover(m, p, X, s, d)));
      });
    // its windows seen from inside, their glass
    const panes = [1, -1].flatMap((s) => lay.windows.map(([a, b]): SliceDoorway => ({ s, d0: a, d1: b, y0: PANE_Y[L.build][0], y1: PANE_Y[L.build][1] })));
    sliceCabin(m, p, X, crewOpens ? 4.36 : from, length, leaves, panes);
  });
  if (end) m.scope("nose", () => paintedNose(m, L, X, crewOpens, livery));
  else m.scope("front end", () => innerEnd(m, X, 1, 0, gangway));
  m.scope("rear end", () => innerEnd(m, X, -1, length, gangway));
  m.scope("roof equipment", () => {
    roofCowl(m, X, end, length);
    if (pantograph) {
      pantographShield(m, X);
      m.scope("pantographs", () => m.scope("pantograph", () => diamondPantograph(m, X(PANTOGRAPH_D), SHINKANSEN0_HEIGHT - 0.03, SHINKANSEN0_WIRE)));
    }
  });
  const bogies = shinkansen0Bogies(car);
  m.scope("skirts", () => skirts(m, X, end ? 4.35 : 0, length, bogies));
  m.scope("running gear", () => bogies.forEach((d, i) => m.scope(`bogie ${i + 1}`, () => m.bogie(() => drawBogie(m, X(d))))));
}

// --- the train ------------------------------------------------------------------------------

export interface Shinkansen0Slot {
  car: Shinkansen0Car;
  /** The car of each motor pair that carries the pair's pantograph (a Green car 16 does too). */
  pantograph: boolean;
  lo: number;
  hi: number;
  turned: boolean;
}

/**
 * The cars of a train of `n` (2 .. 8), front first: an end car at each end, the
 * pairs of motor cars between them, every pair's pantograph car behind its
 * partner; an odd train's last pantograph car feeds both its partner and the
 * trailing end car, a group of three. The eight-car train's buffet car takes
 * the middle. Each with its span lo..hi over the coupling planes, the train
 * centred on x = 0.
 */
export function shinkansen0Train(n: number): Shinkansen0Slot[] {
  // the pairs: the leading end car and a pantograph car, motor and pantograph cars, a pantograph car and the trailing end car
  const pantograph = Array.from({ length: n }, (_, k) => k > 0 && k < n - 1 && (k % 2 === 1 || k === n - 2));
  const cars = pantograph.map((pan, k): Shinkansen0Car => (k === 0 || k === n - 1 ? "endCar" : pan ? "pantographCar" : "motorCar"));
  if (n >= 8) cars[n / 2] = "buffetCar";
  const total = cars.reduce((t, car) => t + shinkansen0Length(car), 0);
  let hi = total / 2;
  return cars.map((car, i) => {
    const lo = hi - shinkansen0Length(car);
    const out = { car, pantograph: pantograph[i]!, lo, hi, turned: i === n - 1 && isEnd(car) };
    hi = lo;
    return out;
  });
}

/** The bellows' cross-section between two cars (z, y). */
const BELLOWS: Array<[number, number]> = [[-0.78, 1.2], [0.78, 1.2], [0.78, 3.3], [0.66, 3.42], [-0.66, 3.42], [-0.78, 3.3]];
const MAX_BEND_DEG = 10;

function train(n: number, livery: Shinkansen0Livery): MeshBuilder {
  const cars = shinkansen0Train(n);
  const coach = new Coach({ ...PALETTE, ...LIVERIES[livery].palette }, 0);
  const m = coach.m;
  const sections = cars.map((slot, k) => {
    const cx = (slot.lo + slot.hi) / 2;
    const len = shinkansen0Length(slot.car);
    // a car facing +X: the nose tip at its front coupling plane, an inner wall 0.25 m behind it
    const front = isEnd(slot.car) ? 0 : SHINKANSEN0_GAP;
    const X = (d: number) => cx + len / 2 - front - d;
    return {
      x0: slot.lo + SHINKANSEN0_GAP,
      x1: slot.hi - (k === 0 ? 0 : SHINKANSEN0_GAP),
      draw: () => m.scope(`car ${k + 1}`, () => (slot.turned ? m.turned(cx, () => drawCar(coach, livery, slot.car, X, false)) : drawCar(coach, livery, slot.car, X, false, slot.pantograph))),
    };
  });
  articulate({ m }, sections, COUPLER_Y, { profile: BELLOWS, folds: 4, depth: 0.03 }, MAX_BEND_DEG, cars.slice(0, -1).map((slot) => slot.lo));
  return m;
}

export function shinkansen0(params?: ParamValues): MeshBuilder {
  const p = resolveParams(SHINKANSEN0_PARAMS, params);
  const livery = p.livery as Shinkansen0Livery;
  const unit = p.unit as Shinkansen0Unit;
  if (unit === "train") return train(Number(p.cars), livery);
  const coach = new Coach({ ...PALETTE, ...LIVERIES[livery].palette }, 0);
  const len = shinkansen0Length(unit);
  const front = isEnd(unit) ? 0 : SHINKANSEN0_GAP;
  drawCar(coach, livery, unit, (d) => len / 2 - front - d, true);
  return coach.m;
}

// --- distant view ---------------------------------------------------------------------------

/** The distant model's budget: 100 triangles a car, 500 for the eight-car train. */
export const SHINKANSEN0_LOD = 500;

function carLod(L: Livery, car: Shinkansen0Car, X: (d: number) => number, cx: number, turned: boolean, section: number | undefined, inside: { front: boolean; rear: boolean }): { body: UnitBody; parts: LodPart[] } {
  const end = isEnd(car);
  const T = (x: number) => (turned ? 2 * cx - x : x);
  const length = bodyLength(car), W = BODY.W;
  const y0 = SKIRT.y, roofY = arcPoint(2)[1];
  const paint = (stripes: ReadonlyArray<readonly [number, number, string]>): LodBand[] => {
    const out: LodBand[] = [[y0, BODY.A, "skirt"]];
    let from: number = BODY.A;
    for (const [a, b, mat] of stripes) { if (a > from + 1e-6) out.push([from, a, "body"]); out.push([a, b, mat]); from = b; }
    out.push([from, roofY, "body"], [roofY, BODY.C, "roof"]);
    return out;
  };
  // the line at the roof's edge is too thin to see from afar
  const side = paint(L.stripes.filter(([a]) => a < 3.2));
  const hw: Array<readonly [number, number]> = [[y0, SKIRT.w], [BODY.A, W * BODY.wa], [roofY, W * BODY.lean], [BODY.C, 0.62]];
  const flat = (d: number, hidden: boolean) => ({ tip: [[y0, X(d)]] as Array<readonly [number, number]>, ...(hidden ? { hidden: true } : {}) });
  const [w0, w1] = PANE_Y[L.build];
  const boxes = carLayout(car, L.build).windows.map(([a, b]) => ({ x0: X(b), x1: X(a), y0: w0, y1: w1 }));
  const front = L.fronts[L.fronts.length - 1]!.lo[0]![0] + 0.3;
  // the nose turns at heights where the sides' paint changes: the bullet up to the band's foot, the bonnet, the windscreen
  const [BAND0, BAND1] = L.build === "test" ? [2.05, 3.0] : [2.17, 2.99];
  let body: UnitBody = {
    y0,
    hw,
    side,
    roof: "roof",
    front: end
      ? {
          // the plough's middle, the bullet, the bonnet, the windscreen and the cab's roof
          tip: [[y0, X(0.1)], [BODY.A, X(0.1)], [BAND0, X(0.08)], [BAND1, X(2.0)], [roofY, X(2.72)], [BODY.C, X(4.2)]],
          setback: [[y0, 1.7], [BODY.A, 1.9], [BAND0, 2.1], [BAND1, 1.2], [roofY, 0.8], [BODY.C, 0.8]],
          paint: [[y0, BODY.A, "plough"], [BODY.A, BODY.C, "body"]],
          windows: [{ u: [-1.05, 1.05], y: [3.13, 3.55], mat: LOD_GLASS }],
        }
      : flat(0, inside.front),
    rear: flat(length, inside.rear),
    ...(end ? { cabs: [{ x0: Math.min(X(front), X(0)), x1: Math.max(X(front), X(0)), side: paint([]) }] } : {}),
    windows: sideGlass(boxes, 0.6),
    ...(section !== undefined ? { section } : {}),
  };
  if (turned) body = turnBody(body, cx);
  const bogies = shinkansen0Bogies(car).map((d) => [T(X(d)), SHINKANSEN0_WHEELBASE / 2 + WHEEL_R + 0.2, ...(section !== undefined ? [section] : [])] as const);
  const parts: LodPart[] = [
    ...bogieParts(bogies as unknown as ReadonlyArray<readonly [number, number, number?]>, 1.0).map((part) => (!end && section !== undefined ? { ...part, optional: 5 } : part)),
  ];
  return { body, parts };
}

/**
 * The 0 series for distant views (lodUnits.ts): the body's section with the
 * apron or skirt, the body colour and the window band; the end car's nose as the
 * centre line rising from the plough over the dome and the bonnet into the
 * windscreen; the window band and the bogies (no pantograph). The train keeps the full model's sections, 100 triangles a car, 500 at
 * most.
 */
export function shinkansen0Lod(params?: ParamValues): MeshBuilder {
  const p = resolveParams(SHINKANSEN0_PARAMS, params);
  const L = LIVERIES[p.livery as Shinkansen0Livery];
  const palette = { ...PALETTE, ...L.palette };
  const unit = p.unit as Shinkansen0Unit;
  if (unit !== "train") {
    const len = shinkansen0Length(unit);
    const front = isEnd(unit) ? 0 : SHINKANSEN0_GAP;
    const { body, parts } = carLod(L, unit, (d) => len / 2 - front - d, 0, false, undefined, { front: false, rear: false });
    return fitUnit({ palette, bodies: [body], parts }, 100);
  }
  const n = Number(p.cars);
  const cars = shinkansen0Train(n);
  const built = cars.map((slot, k) => {
    const cx = (slot.lo + slot.hi) / 2;
    const len = shinkansen0Length(slot.car);
    const front = isEnd(slot.car) ? 0 : SHINKANSEN0_GAP;
    return carLod(L, slot.car, (d) => cx + len / 2 - front - d, cx, slot.turned, k, slot.turned ? { front: false, rear: k > 0 } : { front: k > 0, rear: k < n - 1 });
  });
  const sections: LodSections = {
    pivots: cars.map((_, i): [number, number, number] => (i === 0 ? [0, 0, 0] : [cars[i - 1]!.lo, COUPLER_Y, 0])),
    joints: cars.slice(0, -1).map((slot, i) => ({
      sections: [i, i + 1] as [number, number],
      front: slot.lo + SHINKANSEN0_GAP,
      rear: cars[i + 1]!.hi - SHINKANSEN0_GAP,
      profile: [[-0.78, 1.2], [0.78, 1.2], [0.78, 3.42], [-0.78, 3.42]] as Array<[number, number]>,
    })),
    maxBendDeg: MAX_BEND_DEG,
  };
  return fitUnit({ palette, bodies: built.map((b) => b.body), parts: built.flatMap((b) => b.parts), sections }, Math.min(SHINKANSEN0_LOD, 100 * n));
}

// --- what the game needs ----------------------------------------------------------------------

/**
 * Every 0 series car is a motor car: four 185 kW traction motors, 740 kW; 220
 * km/h (the later sets' limit; 210 km/h at their introduction). The car weights
 * are estimates around the published 57 t to 60 t: the end car with its nose
 * 60 t, the pantograph car 58 t, the motor car 57 t, the Green car 58 t (its
 * heavier seats), the buffet car 56 t.
 */
const CAR_WEIGHT: Record<Shinkansen0Car, number> = { endCar: 60, motorCar: 57, pantographCar: 58, greenCar: 58, buffetCar: 56 };
const CAR_POWER = 740;

function shinkansen0Game(): GameProperties {
  const liveries = Object.keys(LIVERIES) as Shinkansen0Livery[];
  const variants: NonNullable<GameProperties["variants"]> = [];
  for (const livery of liveries) {
    const base: ParamValues = livery === "jnr" ? {} : { livery };
    for (const unit of ["motorCar", "pantographCar", "greenCar", "buffetCar"] as const) variants.push({ params: { ...base, unit }, weight: CAR_WEIGHT[unit] });
    for (const n of SHINKANSEN0_CARS) {
      const weight = shinkansen0Train(n).reduce((t, slot) => t + CAR_WEIGHT[slot.car], 0);
      // the default four cars are named by the unit alone
      variants.push({ params: { ...(n === 4 ? {} : { cars: String(n) }), ...base, unit: "train" }, weight, power: CAR_POWER * n });
    }
  }
  return { weight: CAR_WEIGHT.endCar, power: CAR_POWER, maxspeed: 220, accel: null, variants };
}

export const SHINKANSEN0_DESIGNS: ProceduralDesign[] = [
  { id: "proc-vehicle-shinkansen-0", game: shinkansen0Game(), title: "Shinkansen 0 series", build: shinkansen0, buildLod: shinkansen0Lod, lodTriangles: SHINKANSEN0_LOD, params: SHINKANSEN0_PARAMS, catalog: EMU_CATALOG, references: "shinkansen-0" },
];
