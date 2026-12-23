// The CD 810 two-axle railcar (CSD M 152.0, the "orchestrion"): one design
// `veh-cd-810` whose `livery` picks one of five photographed paints: the original
// CSD red and cream (M 152.0604), the red with the yellow band (810 225), the
// blue and white (810 563), the red with the ivory band (810 545) and CD's
// current blue (810 290). Its rebuilt sister, the 812 "Esmeralda", and the 912
// are their own design (dmu812.ts).
//
// The native vlakosimdb drawing (assets/cd-810/native, 0.1 m a pixel) gives the
// frame; the photographs measured in docs/models/recognisable-trains.md correct
// it: the roof's height, the windows' and doors' places, the floor line cut up
// between the doors. The cab ends are drawn by cd810Cab.ts.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { Box, Pt, Volume } from "./csdCoachParts.ts";
import { resolveParams, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { block, side } from "./vehicleParts.ts";
import {
  Car, DMU_CATALOG, cdSideLogo, enumParam, exhaust, sideEmblem, tankX, tractionNumber, underBoxes,
  DMU_PALETTE, type CarFrame, type PxBox, type SideItem,
} from "./dmuKit.ts";
import { CORNER, CROWN, D_JOIN, EAVE, HALF, PANE, PROFILE, ROWS, cab810, type Paint810 } from "./cd810Cab.ts";
import { LOD_GLASS } from "./lodKit.ts";
import { axleParts, dmuBody, fitUnit, noseEnd, paintOver, roofPart, underPart } from "./lodUnits.ts";

export type Cd810Livery = "red" | "yellowBand" | "blueWhite" | "ivoryBand" | "cdBlue";

export const CD810_PARAMS: readonly ParamSpec[] = [
  enumParam("livery", "Livery", {
    red: "Cream band",
    yellowBand: "Yellow band",
    blueWhite: "Blue and white",
    ivoryBand: "Ivory band",
    cdBlue: "CD 810 blue",
  }),
];

/** The published 810 body (13.103 m) over the XML's 12.5 m; 13.97 m over the buffers. */
export const K810 = 13.103 / 12.5;

/** The running numbers, each photographed in its paint (assets/cd-810/PHOTOS.md); the red one is the CSD number M 152.0604. */
const NUMBERS: Record<Cd810Livery, string> = { red: "", yellowBand: "225", blueWhite: "563", ivoryBand: "545", cdBlue: "290" };

/** The running number a livery carries, e.g. `810 225-3`; the original paint's car its CSD number of before 1988. */
export function cd810Number(livery: Cd810Livery): string {
  return livery === "red" ? "M 152.0604" : tractionNumber("810", NUMBERS[livery]);
}

/** The paint and the side's markings. */
interface Paint extends Paint810 {
  /** The doors' paint (default the bands), the class numeral's ink on them. */
  door?: string;
  classInk: string;
  /** The number plate on the side: its ground and its ink. */
  plate?: [string, string];
  /** The CSD crest on its light plate, else the CD emblem; `logo`: CD's current logo in this ink. */
  crest?: boolean;
  logo?: string;
  /** The windows' rim light all round (CD's refitted ones), not only round the upper light. */
  lightRims?: boolean;
  /** The engine's covers under the side. */
  covers: string;
  /** The door steps: the plate's colour and its outer edge's. */
  step: [string, string];
}

const c = (color: string, roughness = 0.5): MaterialSpec => ({ color, roughness });

/** The body colour's edge under the windows. */
const SILL = 1.95;
const TOP = 3.5;

const PAINTS: Record<Cd810Livery, Paint> = {
  // the CSD paint of M 152.0604: cream from the sill to the crown, the beam and the apron black, yellow lettering
  red: {
    palette: { red: c("#ab1420"), cream: c("#efe2ae"), roofGrey: c("#82766f", 0.8), yellow: c("#f0c81e") },
    bands: [[0.4, SILL, "red"], [SILL, EAVE, "cream"], [EAVE, TOP, "roofGrey"]],
    face: [[0.7, SILL, "red"], [SILL, EAVE, "cream"]], cap: "cream", roof: "roofGrey",
    apron: "black", beamTop: 1.21, housing: "red", rubber: "frameGrey", bottle: "black", rail: "frameGrey",
    text: [{ text: "M152", lat: -0.73, y: 1.71, h: 0.14 }, { text: "0604", lat: -0.26, y: 1.71, h: 0.08 }], ink: "yellow",
    classInk: "yellow", plate: ["red", "yellow"], crest: true, covers: "engine", step: ["#cdb93a", "#dcc83c"],
  },
  // 810 225-3 (1996)
  yellowBand: {
    palette: { red: c("#b3221b"), yellow: c("#efc21c"), roofGrey: c("#80807c", 0.8) },
    bands: [[0.4, 1.32, "red"], [1.32, SILL, "yellow"], [SILL, EAVE, "red"], [EAVE, TOP, "roofGrey"]],
    face: [[0.7, 1.27, "red"], [1.27, SILL, "yellow"], [SILL, EAVE, "red"]], cap: "red", roof: "roofGrey",
    apron: "red", beamTop: 1.21, housing: "yellow", rubber: "rubber", bottle: "black", rail: "red",
    text: [{ text: "810 225-3", lat: -1.0, y: 1.3, h: 0.1 }], ink: "red",
    classInk: "red", plate: ["red", "yellow"], crest: true, covers: "grey", step: ["#6d6963", "#7d7871"],
  },
  // 810 563-7 (2008): the blue stops at the doors, the cab's sides white, the peak in the roof's grey
  blueWhite: {
    palette: { blue: c("#1a58a8"), white: c("#eceeee"), roofLight: c("#a9aaa5", 0.75), yellow: c("#f5c60c") },
    bands: [[0.4, 1.02, "blue"], [1.02, SILL, "white"], [SILL, EAVE, "blue"], [EAVE, TOP, "roofLight"]],
    cabBands: [[0.4, 0.98, "blue"], [0.98, EAVE, "white"], [EAVE, TOP, "roofLight"]],
    face: [[0.7, 1.27, "white"], [1.27, SILL + 0.03, "yellow"], [SILL + 0.03, EAVE, "white"]], cap: "roofLight", roof: "roofLight",
    apron: "blue", beamTop: 0.98, edge: "ploughEdge", housing: "yellow", rubber: "rubber", bottle: "blue", rail: "white",
    text: [{ text: "810 563-7", lat: -1.28, y: 1.3, h: 0.1 }], ink: "letteringDark", emblemH: 0.17,
    classInk: "letteringDark", plate: ["blue", "lettering"], covers: "blue", step: ["#4a4845", "#9c8748"],
  },
  // 810 545-4 (2009): the doors all red
  ivoryBand: {
    palette: { red: c("#b71c26"), ivory: c("#efe8c8"), roofGrey: c("#8f918a", 0.75) },
    bands: [[0.4, 1.32, "red"], [1.32, SILL, "ivory"], [SILL, EAVE, "red"], [EAVE, TOP, "roofGrey"]],
    face: [[0.7, 1.27, "red"], [1.27, SILL, "ivory"], [SILL, EAVE, "red"]], cap: "red", roof: "roofGrey",
    apron: "red", beamTop: 1.21, edge: "ploughEdge", housing: "ivory", rubber: "frameGrey", bottle: "red", rail: "red",
    text: [{ text: "810 545-4", lat: -1.28, y: 1.3, h: 0.1 }], ink: "letteringDark", emblemH: 0.17,
    door: "red", classInk: "lettering", plate: ["red", "ivory"], covers: "red", step: ["#4a4c4a", "#a8923e"],
  },
  // CD's current blue (the Najbrt scheme): 810 290-7 and 810 641-1
  cdBlue: {
    palette: { navy: c("#1f3a7a"), skyBlue: c("#3c97de"), white: c("#eef0f2"), roofNavy: c("#2a3a66", 0.7) },
    bands: [[0.4, 0.92, "navy"], [0.92, 1.86, "white"], [1.86, SILL, "navy"], [SILL, EAVE, "skyBlue"], [EAVE, 3.14, "white"], [3.14, TOP, "roofNavy"]],
    face: [[0.7, 1.86, "white"], [1.86, SILL, "navy"], [SILL, EAVE, "skyBlue"]], cap: "navy", roof: "roofNavy",
    apron: "navy", beamTop: 1.21, edge: "ploughEdge", housing: "white", rubber: "rubber", bottle: "hoseRed", rail: "skyBlue",
    text: [{ text: "810 290-7", lat: -1.28, y: 1.3, h: 0.1 }], ink: "navy", emblemH: 0.24, emblemY: 1.64,
    door: "navy", classInk: "white", logo: "navy", lightRims: true, covers: "navy", step: ["#4a4c4e", "#e3a91c"],
  },
};

// ---------------------------------------------------------------------------
// The body

/** The frame of the native canvases (z_dec / z_inc 140 x 40 px, 14 x 4 m; the XML body runs 0.4 to 12.9 m). */
const FRAME_810: CarFrame = { kx: K810, ky: 1, kz: 1, centre: 6.65, sideH: 4, frontH: 4 };
/** The body's length between the faces' sills. */
const LENGTH = 13.103;
/** The model x of the +X end's face at the sill. */
const X_TIP = LENGTH / 2;
const X_HEAD = 6.985;

/** The cross-section: walls to the eave, the rounded edge and the shallow arch. */
const SECTION_810: Pt[] = [[-1.5, 0], ...HALF.slice(1).map(([y, z]): Pt => [z, y]), ...HALF.slice(1, -1).reverse().map(([y, z]): Pt => [-z, y])];
SECTION_810.splice(1, 0, [1.5, 0]);

/** Source x (the native frame) of a distance d behind the -X face. */
const src = (d: number): number => 0.4 + d / K810;
/** A side box from distances behind the -X face and heights, as the native pixel box the kit takes. */
const px = (d0: number, d1: number, y0: number, y1: number): PxBox => [10 * src(d0), 10 * (4 - y1), 10 * src(d1), 10 * (4 - y0)];
/** The same box from the end the viewer of side s has at the left. */
const seen = (s: number, d0: number, d1: number, y0: number, y1: number): PxBox => (s > 0 ? px(d0, d1, y0, y1) : px(LENGTH - d1, LENGTH - d0, y0, y1));

/** Six windows at a 1.536 m pitch between the doors, the upper third a hopper light; the cabs' narrow ones. */
const WINDOW = { d0: 2.04, pitch: 1.536, w: 1.345, y0: 2.04, y1: 2.94, bar: 2.6 };
const CAB_WINDOW = [0.32, 0.74, 2.0, 2.95] as const;
const DOOR = [0.93, 1.83, 0.715, 3.0] as const;
const DOOR_GLASS = [1.17, 1.6, 2.03, 2.92] as const;
const both = ([d0, d1, y0, y1]: readonly [number, number, number, number]): PxBox[] => [px(d0, d1, y0, y1), px(LENGTH - d1, LENGTH - d0, y0, y1)];

const WINDOWS_810: SideItem[] = [
  ...both(CAB_WINDOW).map((box): SideItem => ({ kind: "window", box, name: "end window" })),
  ...Array.from({ length: 6 }, (_, i): SideItem => ({ kind: "window", box: px(WINDOW.d0 + i * WINDOW.pitch, WINDOW.d0 + i * WINDOW.pitch + WINDOW.w, WINDOW.y0, WINDOW.y1) })),
];
const DOORS_810 = both(DOOR).map((door, i) => ({ door, glass: both(DOOR_GLASS)[i]! }));

/** The body between the cab ends: the floor line at 0.7 m under the cabs and doors, cut up to 0.905 m between them. */
function body810(paint: Paint810): Volume {
  const X = (d: number) => src(d);
  const R = (d: number) => src(LENGTH - d);
  return {
    name: "body",
    section: SECTION_810,
    plan: [[X(D_JOIN), 1.5], [R(D_JOIN), 1.5]],
    bottom: [[X(D_JOIN), 0.7], [X(1.88), 0.7], [X(2.05), 0.905], [R(2.05), 0.905], [R(1.88), 0.7], [R(D_JOIN), 0.7]],
    bands: paint.bands,
  };
}

/** The light rim of a window's upper light with its bar: a strip on the glass's edge, its top corners rounded. */
function hopperRim(car: Car, s: number, b: Box, mat: string): void {
  const t = 0.045;
  const r = 0.075;
  const z = s * (1.5 + 0.0285);
  const arc = (cx: number, a0: number, rr: number) => [0, 1, 2].map((k): Pt => [cx + rr * Math.cos(a0 - (k * Math.PI) / 4), b.y1 - r + rr * Math.sin(a0 - (k * Math.PI) / 4)]);
  const outer: Pt[] = [[b.x0, WINDOW.bar], ...arc(b.x0 + r, Math.PI, r), ...arc(b.x1 - r, Math.PI / 2, r), [b.x1, WINDOW.bar]];
  const inner: Pt[] = [[b.x0 + t, WINDOW.bar], ...arc(b.x0 + r, Math.PI, r - t), ...arc(b.x1 - r, Math.PI / 2, r - t), [b.x1 - t, WINDOW.bar]];
  const at = ([x, y]: Pt): [number, number, number] => [car.c.X(x), y, z];
  const pts: Array<[number, number, number]> = [];
  for (let i = 0; i + 1 < outer.length; i++) pts.push(at(outer[i]!), at(outer[i + 1]!), at(inner[i + 1]!), at(outer[i]!), at(inner[i + 1]!), at(inner[i]!));
  car.m.facets(mat, pts, [0, 0, s]);
}

function sideOf(car: Car, body: Volume, s: number, paint: Paint, number: string): void {
  const m = car.m;
  if (paint.cabBands)
    m.scope("cab panels", () => {
      for (const [y0, y1, mat] of paint.cabBands!.filter(([, y1]) => y1 <= EAVE))
        for (const box of both([D_JOIN, DOOR[0], Math.max(y0, 0.705), y1])) car.c.sidePanel(body, mat, s, car.side(box), 0.003, 0.002);
    });
  m.scope("windows", () => {
    let [n, k] = [0, 0];
    for (const it of WINDOWS_810) {
      const b = car.side(it.box);
      if (it.name) m.scope(`end window ${++k}`, () => car.c.window(body, s, b, { fw: 0.03, frame: "rubber", round: 0.09 }));
      else
        m.scope(`window ${++n}`, () => {
          car.c.window(body, s, b, { fw: 0.034, frame: paint.lightRims ? "silver" : "frameGrey", round: 0.075 });
          m.scope("sash", () => car.c.sidePanel(body, "silver", s, { x0: b.x0 + 0.02, x1: b.x1 - 0.02, y0: WINDOW.bar - 0.03, y1: WINDOW.bar + 0.03 }, 0.034, 0.011));
          if (!paint.lightRims) m.scope("hopper", () => hopperRim(car, s, b, "silver"));
        });
    }
  });
  m.scope("doors", () =>
    DOORS_810.forEach((dd, i) =>
      m.scope(`door ${i + 1}`, () => {
        // one leaf, sliding along the outside of the body toward the car's middle
        const out = i === 0 ? 1 : -1;
        const near = (d0: number, d1: number, y0: number, y1: number) => car.side(both([d0, d1, y0, y1])[i]!);
        car.c.door(body, s, car.side(dd.door), paint.door ?? "bands", {
          seam: 0.03,
          opens: { kind: "plug", leaves: 1, toward: out > 0 ? "high" : "low" },
          leafWork: (clip) => {
            const w = clip(car.side(dd.glass));
            if (w) m.scope("glass", () => car.c.window(body, s, w, { fw: 0.03, frame: "frameGrey", round: 0.08 }));
            const h = clip(near(1.04, 1.13, 1.18, 1.52));
            if (h) m.scope("handle", () => car.c.sidePanel(body, "frame", s, h, 0.03, 0.022));
            const t = clip(near(1.2, 1.56, 1.65, 1.91));
            if (t) m.scope("class", () => car.c.numeral(body, s, "2", (t.x0 + t.x1) / 2, t.y0, 0.26, 0.016, paint.classInk));
          },
        });
      }),
    ),
  );
  // the long handrail ahead of each door
  m.scope("handrails", () => {
    for (const d of [0.84, LENGTH - 0.84]) {
      const x = d - X_TIP;
      m.rod("frame", [x, 0.95, s * 1.532], [x, 1.94, s * 1.532], 0.016, 6);
      for (const y of [0.98, 1.91]) block(m, "frame", x - 0.014, x + 0.014, y - 0.012, y + 0.012, ...side(s, 1.49, 1.532));
    }
  });
  // a mirror at each cab, folded against the side inside the loading gauge
  m.scope("mirrors", () => {
    for (const d of [0.4, LENGTH - 0.4]) {
      const x = d - X_TIP;
      const head = ([[-0.09, 2.34], [-0.07, 2.3], [0.07, 2.3], [0.09, 2.34], [0.09, 2.61], [0.07, 2.65], [-0.07, 2.65], [-0.09, 2.61]] as Pt[]).map(([a, y]): Pt => [x + a, y]);
      m.sweep("rubber", "z", head, s > 0 ? 1.527 : -1.546, head, s > 0 ? 1.546 : -1.527);
      const e = Math.sign(x);
      for (const y of [2.26, 2.7]) m.rod("rubber", [x + e * 0.14, y, s * 1.5], [x, y, s * 1.535], 0.01, 4);
      m.rod("rubber", [x, 2.26, s * 1.535], [x, 2.7, s * 1.535], 0.01, 4);
    }
  });
  // CD's blue: the emblem with "Ceske drahy" after it and the number small under it
  if (paint.logo) return cdSideLogo(car, body, s, s > 0 ? [32, 23.5, 36, 26.5] : [95, 23.5, 99, 26.5], paint.logo, { wordmark: true, number });
  if (paint.crest)
    m.scope("crest", () => {
      const b = car.side(seen(s, 8.6, 8.98, 1.44, 1.84));
      car.c.roundPanel(body, "lettering", s, b, 0.06, 0.012, 0.01, 1);
      car.c.inscription(body, s, (b.x0 + b.x1) / 2, [{ text: "\u010CSD", y: 1.59, h: 0.13 }], 0.016, "letteringDark");
    });
  else m.scope("emblem", () => sideEmblem(car, body, s, seen(s, 3.02, 3.62, 1.43, 1.83), "letteringDark"));
  const [ground, ink] = paint.plate!;
  m.scope("running number", () => {
    const b = car.side(seen(s, 6.2, 6.86, 1.4, 1.62));
    car.c.sidePanel(body, ground, s, b, 0.014, 0.012);
    car.c.inscription(body, s, (b.x0 + b.x1) / 2, [{ text: number.startsWith("M") ? number.replace(" ", "") : number, y: 1.455, h: 0.11 }], 0.018, ink);
  });
}

/** Everything under the floor line: the engine's covers, the boxes either side of them, the door steps. */
function underframe(car: Car, paint: Paint): void {
  const m = car.m;
  const X = (d: number) => d - X_TIP;
  m.scope("underframe", () => {
    underBoxes(car, [
      { name: "engine", x0: src(6.35), x1: src(9.35), y0: 0.3, y1: 0.88, hw: 1.08 },
      { name: "gearbox", x0: src(5.0), x1: src(6.3), y0: 0.36, y1: 0.88, hw: 0.7 },
      { name: "battery box", x0: src(3.75), x1: src(4.95), y0: 0.42, y1: 0.89, hw: 1.3 },
      { name: "sole bars", x0: src(1.9), x1: src(LENGTH - 1.9), y0: 0.78, y1: 0.92, hw: 1.22 },
      { name: "fuel tank", x0: src(9.45), x1: src(9.75), y0: 0.4, y1: 0.89, hw: 1.25, mat: "tank" },
    ]);
    // the two covers over the engine on each side, leaning in from the floor line
    m.scope("covers", () => {
      for (const s of [-1, 1])
        for (const [d0, d1] of [[6.28, 7.84], [7.87, 9.43]] as const) {
          const ring = ([[1.06, 0.47], [1.3, 0.47], [1.39, 0.56], [1.47, 0.9], [1.06, 0.9]] as Pt[]).map(([z, y]): [number, number] => [s * z, y]);
          m.sweep(paint.covers, "x", ring, X(d0), ring, X(d1));
        }
    });
    m.scope("silencer", () => tankX(car, src(9.95), src(10.45), 0.62, 1.12, 0.2, "tank"));
    m.scope("air tank", () => tankX(car, src(9.95), src(10.45), 0.62, -1.12, 0.2, "tank"));
    m.scope("louvres", () => {
      for (const s of [-1, 1]) for (const y of [0.42, 0.52, 0.62, 0.72]) block(m, "grey", X(5.2), X(6.1), y, y + 0.045, ...side(s, 0.68, 1.12));
    });
    m.scope("steps", () => {
      for (const s of [-1, 1])
        for (const e of [-1, 1]) {
          // from under the cab to the door's far jamb, hung from the floor on two flat bars
          const at = (d: number) => e * (X_TIP - d);
          const plate = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number) =>
            block(m, mat, Math.min(at(d0), at(d1)), Math.max(at(d0), at(d1)), y0, y1, ...side(s, z0, z1));
          plate("stepPlate", 0.54, 1.74, 0.535, 0.56, 1.12, 1.4);
          m.scope("edge", () => plate("stepEdge", 0.54, 1.74, 0.53, 0.565, 1.4, 1.425));
          m.scope("brackets", () => {
            for (const d of [0.72, 1.56]) {
              plate("black", d - 0.03, d + 0.03, 0.55, 0.74, 1.3, 1.325);
              plate("black", d - 0.03, d + 0.03, 0.505, 0.54, 0.8, 1.39);
              plate("black", d - 0.03, d + 0.03, 0.51, 0.85, 0.8, 0.86);
            }
          });
        }
    });
  });
}

function cd810Car(livery: Cd810Livery): MeshBuilder {
  const paint = PAINTS[livery];
  const car = new Car({
    ...paint.palette, stepPlate: c(paint.step[0], 0.8), stepEdge: c(paint.step[1], 0.7), ploughEdge: c("#f2c40f"), hoseRed: c("#b3251e", 0.6), buffer: c("#4c4f51", 0.7), frameGrey: c("#77797a", 0.6),
    chrome: { color: "#c3c7ca", metallic: 0.5, roughness: 0.3 }, vent: c("#74746e", 0.8), silver: c("#dfe2e3", 0.45),
  }, FRAME_810);
  const m = car.m;
  // the doorways on both sides, so the leaves show the cabin as they open (doors.ts)
  const body = car.volume(body810(paint), [1, -1].flatMap((s) => DOORS_810.map((dd) => car.c.doorOpening(s, car.side(dd.door), 0.03))));
  const number = cd810Number(livery);
  m.scope("body", () => {
    for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => sideOf(car, body, s, paint, number));
  });
  for (const e of [1, -1]) m.scope(e > 0 ? "front end" : "rear end", () => cab810(car, e, paint, X_TIP, X_HEAD));
  m.scope("running gear", () => {
    for (const [i, x] of [-4.0, 4.0].entries())
      m.scope(`axle ${i + 1}`, () => car.c.axle(x + car.c.centre, 0.42, 0.8));
  });
  underframe(car, paint);
  // toward the -X end: the flat ventilator, then the round exhaust stack
  m.scope("roof equipment", () => {
    m.scope("ventilator", () => {
      block(m, "vent", 2.35 - X_TIP, 3.05 - X_TIP, 3.38, 3.5, -0.22, 0.22);
      block(m, "vent", 2.2 - X_TIP, 3.2 - X_TIP, 3.4, 3.44, -0.3, 0.3);
    });
    m.scope("exhaust", () => exhaust(car, src(3.75), 0, 3.38, 3.57, 0.13));
  });
  return m;
}

export function cd810(params?: ParamValues): MeshBuilder {
  const p = resolveParams(CD810_PARAMS, params);
  return cd810Car(p.livery as Cd810Livery);
}

/**
 * The 810 for distant views (lodUnits.ts): the body's section and bands, both
 * cab noses from their profile (the face upright to the sill, the windscreens
 * raked, the roof cap) painted in the livery's face colours with the lamp
 * band, the windscreens and the side window band, the two axles, the
 * underframe equipment and the ventilator.
 */
export function cd810Lod(params?: ParamValues): MeshBuilder {
  const livery = resolveParams(CD810_PARAMS, params).livery as Cd810Livery;
  const p = PAINTS[livery];
  const face = paintOver([...p.face, [EAVE, CROWN, p.cap]], [0.7, p.beamTop, p.apron]);
  const screen = [{ u: [-PANE.outer, PANE.outer] as const, y: [PANE.y0, PANE.y1] as const, mat: LOD_GLASS }];
  const nose = (e: number) => noseEnd({ e, xTip: X_TIP, profile: PROFILE, half: HALF, corner: CORNER, rows: ROWS }, face, screen);
  const body = dmuBody(FRAME_810, body810(p), { y0: 0.7, items: WINDOWS_810, front: nose(1), rear: nose(-1) });
  return fitUnit({
    palette: { ...DMU_PALETTE, ...p.palette },
    bodies: [body],
    parts: [
      axleParts([[-4.0, 0.42], [4.0, 0.42]], 0.7),
      underPart(3.75 - X_TIP, 9.75 - X_TIP, 0.35, 0.7, 1.3),
      roofPart("grey", 2.35 - X_TIP, 3.05 - X_TIP, 0.22, 0.22, 3.38, 3.5),
    ],
  }, 100);
}

export const DMU810_DESIGNS: ProceduralDesign[] = [
  { id: "proc-vehicle-cd-810", game: { weight: 24, power: 155, maxspeed: 80, accel: null }, title: "CD 810", build: cd810, buildLod: cd810Lod, params: CD810_PARAMS, catalog: DMU_CATALOG, references: "cd-810" },
];
