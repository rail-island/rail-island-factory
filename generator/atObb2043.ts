// The OBB 2043 (proc-vehicle-obb-2043), the Jenbacher B'B' diesel-hydraulic of 1964-1977
// (Jenbach DH 1500; 77 built, the series 2043.05 - 77 one metre longer than the four of the
// pre-series): its two liveries, the whole and the distant model. The body is atObb2043Body.ts,
// the sill, ends and running gear atObb2043Gear.ts; the measurements stand there, the
// photographs in assets/obb-2043/SOURCES.md, the description in docs/models/austria-locos.md.
//
// One photographed unit a livery: blood orange 2043 005-4 (at Koetschach-Mauthen, both sides,
// the "2" end and its roof), traffic red 2043 043-5 (at Wels, the "1" end and its right side).

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { boxLocoLod, type LocoSpec, type SideItem } from "./boxLocoKit.ts";
import { c, KIT_PALETTE, lerpTable } from "./czElectricKit.ts";
import { DIESEL_LOCO_CATALOG, type Band } from "./cd163.ts";
import { enumParam } from "./emuParts.ts";
import { bodySide, cabEnd, CREASE, CROWN, EAVE, FLOOR, HALF_WIDTH, NOSE, roof, roofGear, ROW, SCREEN, skin, treadPlate, type EndLook, type SideLook, type SkinPaint, type Table } from "./atObb2043Body.ts";
import { bogie, BOGIE_X, BUFFER_Y, cradle, equipment, headstock, plough, sill } from "./atObb2043Gear.ts";

/** The length over the buffers (15.76 m, the series 2043.05 - 77) and half of it. */
export const OBB2043_LENGTH = 15.76;
const HALF = OBB2043_LENGTH / 2;

interface Livery2043 {
  title: string;
  palette: Record<string, MaterialSpec>;
  /** The skin's colours upward from the sill, on the cabs and between them. */
  skin: SkinPaint;
  end: EndLook;
  side: SideLook;
  /** 2043 043's second stack and aerial; 2043 005's red cock. */
  unit043: boolean;
}

/** The ivory lines' edges, the light grey band's top, the red line under the traffic red's roof. */
const LINE_LOW = 1.382;
const LINE_TOP = 2.785;
const BAND_TOP = 1.79;
const CAP_TOP = 3.605;

const LIVERIES: Record<string, Livery2043> = {
  // 2043 005-4 (Koetschach-Mauthen): the ivory lines on the sill and under the windows, the ivory roof, five openings slatted
  bloodOrange: {
    title: "Blood orange",
    palette: {
      body: c("#de5a2e"), ivory: c("#ebe2c4", 0.55), roof: c("#ddd4b6", 0.7), hatch: c("#d3caac", 0.75), frameGrey: c("#2f3237", 0.75), tank: c("#34373b", 0.78),
      gutter: c("#c94f28"), fitting: c("#c24a24"), seam: c("#8e3419", 0.7), rail: c("#efe7cf", 0.5), soffit: c("#8f8772", 0.9), plough: c("#504b47", 0.85),
      slatLight: c("#d5dde6", 0.5), slatFine: c("#c9c6ba", 0.6), radiatorSlat: c("#c4c6c2", 0.55), louvreRed: c("#d8401e", 0.6),
    },
    skin: [
      { top: LINE_LOW, cab: "ivory", mid: "ivory" }, { top: CREASE, cab: "body", mid: "body" }, { top: LINE_TOP, cab: "ivory", mid: "ivory" },
      { top: EAVE, cab: "body", mid: "body" },
    ],
    end: { number: "2043 005-4", numberY: 1.765, sockets: [[-0.19, 2.5, 0.1], [0.05, 2.47, 0.13], [0.2, 1.97, 0.1]], wipers: [-1.04, 1.04], ink: "white", hoodFace: "body", hood: "roof", pod: "body", tread: "fitting" },
    side: {
      number: "2043 005-4", numberY: 1.8, ink: "white",
      right: ["bar", "slats", "slats", "slats", "fine", "fine", "pane", "pane", "pane", "bar"],
      left: ["bar", "fine", "slats", "slats", "blind", "pane", "pane", "pane", "pane", "bar"],
      numberX: { right: 0.12, left: 0.64 }, emblem: { right: { x: 6.64, y: 2.21, w: 0.5, h: 0.31 }, left: { x: 6.64, y: 2.21, w: 0.5, h: 0.31 } },
      slat: "slatLight", fine: "slatFine", radiator: "radiatorSlat", louvre: "louvreRed",
      flap: { x: [2.14, 3.0], deep: false }, cabNumbers: true,
    },
    unit043: false,
  },
  // 2043 043-5 (Wels): the light grey band at the lamps, the dark grey cab cap as far as behind the door, the red line over it
  trafficRed: {
    title: "Traffic red",
    palette: {
      body: c("#d42a24"), light: c("#d3d3cd", 0.55), cap: c("#62655f", 0.6), roof: c("#5c5e59", 0.75), hatch: c("#50524e", 0.8), frameGrey: c("#4b4a43", 0.78), tank: c("#545349", 0.8),
      gutter: c("#4d4f4b", 0.7), fitting: c("#a83a30", 0.6), seam: c("#4c1f1c", 0.7), rail: c("#e9e6da", 0.5), soffit: c("#34352f", 0.9), plough: c("#5a5449", 0.85),
      slatLight: c("#b3b4a4", 0.6), slatFine: c("#6f6553", 0.7), radiatorSlat: c("#77705a", 0.65), louvreRed: c("#b92a22", 0.6), treadGrey: c("#c3c3bc", 0.6),
    },
    skin: [
      { top: BAND_TOP, cab: "light", mid: "light" }, { top: CREASE, cab: "body", mid: "body" }, { top: CAP_TOP, cab: "cap", mid: "body" },
      { top: EAVE, cab: "body", mid: "body" },
    ],
    end: { number: "2043 043-5", numberY: 1.805, sockets: [[0.03, 2.48, 0.13]], wipers: [-0.28, 0.73], ink: "white", hoodFace: "cap", hood: "roof", pod: "light", tread: "treadGrey" },
    side: {
      number: "2043 043-5", numberY: 1.84, ink: "white",
      right: ["bar", "slats", "slats", "slats", "fine", "fine", "pane", "bar", "bar", "bar"],
      left: ["bar", "slats", "slats", "slats", "fine", "fine", "pane", "bar", "bar", "bar"],
      numberX: { right: -0.3, left: 0.3 }, 
      // its left side is not photographed: the grille stands where the right side has the emblem, so it goes ahead of the door, as on 2043 005
      emblem: { right: { x: 4.95, y: 2.26, w: 0.68, h: 0.42 }, left: { x: 6.64, y: 2.21, w: 0.5, h: 0.31 } },
      slat: "slatLight", fine: "slatFine", radiator: "radiatorSlat", louvre: "louvreRed",
      flap: { x: [1.7, 2.6], deep: true }, cabNumbers: false,
    },
    unit043: true,
  },
};

const PALETTE: Record<string, MaterialSpec> = {
  ...KIT_PALETTE,
  underframe: c("#232426", 0.85), bogie: c("#2c2d2f", 0.8), boxCover: c("#3d3f41", 0.7), steel: c("#4a4d51", 0.5), spring: c("#3a3c3f", 0.7), wheel: c("#36383b", 0.6),
  buffer: c("#2c2e31", 0.65), bufferFace: c("#595c5e", 0.55), tread: c("#3b3e41", 0.8), louvre: c("#2a2c2f", 0.85), louvreDark: c("#5c2014", 0.8), exhaust: c("#3a332f", 0.85), white: c("#f2f2ee", 0.5),
  recess: c("#151617", 0.9), stirrup: c("#55585b", 0.7), rim: c("#a3a7a9", 0.4), sash: c("#c8cbcd", 0.45), lampDark: c("#55191a", 0.35), warning: c("#f2c81e", 0.5), cock: c("#c8262c", 0.5),
};

export const OBB2043_PARAMS: ParamSpec[] = [enumParam("livery", "Livery", Object.fromEntries(Object.entries(LIVERIES).map(([k, v]) => [k, v.title])))];
const liveryOf = (v?: ParamValues): Livery2043 => LIVERIES[resolveParams(OBB2043_PARAMS, v).livery!]!;

/** The OBB 2043 in a livery. */
export function obb2043(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v);
  const m = new MeshBuilder({ ...PALETTE, ...l.palette });
  m.scope("body", () => {
    m.scope("skin", () => skin(m, l.skin));
    m.scope("roof", () => roof(m, "roof"));
    m.scope("roof gear", () => roofGear(m, "roof", l.unit043));
    for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => bodySide(m, s, l.side));
  });
  const end = (): void => {
    cabEnd(m, l.end);
    m.scope("tread plate", () => treadPlate(m));
    m.scope("headstock", () => headstock(m, HALF, !l.unit043));
    m.scope("plough", () => plough(m, "plough"));
  };
  m.scope("front end", () => end());
  m.scope("rear end", () => m.turned(0, () => end()));
  m.scope("underframe", () => {
    m.scope("sill", () => sill(m, "white"));
    for (const e of [1, -1]) m.scope(e > 0 ? "front cradle" : "rear cradle", () => cradle(m, e * BOGIE_X));
    m.scope("equipment", () => equipment(m));
  });
  for (const e of [1, -1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => bogie(m, e * BOGIE_X));
  return m;
}

/** The distant model: the kit's box locomotive from the same profile and paint. */
export function obb2043Lod(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v), orange = l.end.pod === "body";
  const tip: Table = [[0.78, 7.24], [CREASE, 7.24], [EAVE, 7.094], [CROWN, 6.45]];
  const hw: Table = [[0.78, 1.48], [CREASE, 1.48], [EAVE, 1.37], [CROWN, 0.75]];
  const w = (y: number): number => lerpTable(HALF_WIDTH, y);
  const side: readonly Band[] = orange ? [[0.78, FLOOR, "frameGrey"], [FLOOR, EAVE, "body"], [EAVE, 4.2, "roof"]] : [[0.78, FLOOR, "frameGrey"], [FLOOR, BAND_TOP, "light"], [BAND_TOP, EAVE, "body"], [EAVE, 4.2, "roof"]];
  const end: readonly Band[] = orange ? side : [[0.78, FLOOR, "frameGrey"], [FLOOR, BAND_TOP, "light"], [BAND_TOP, CREASE, "body"], [CREASE, EAVE, "cap"], [EAVE, 4.2, "roof"]];
  // the machine room's ten openings as one band
  const row: SideItem = { kind: "window", name: "openings", x: [ROW.x, ROW.x + 9 * ROW.pitch + ROW.w], y: ROW.y };
  const screen = (s: number) => ({ kind: "window" as const, name: "windscreen", z: (s > 0 ? [0.15, 1.13] : [-1.13, -0.15]) as [number, number], y: [SCREEN[0]![1], SCREEN[2]![1]] as [number, number] });
  const spec: LocoSpec = {
    palette: { ...PALETTE, ...l.palette }, y0: 0.78, tip, hw,
    endPlan: (y, half) => [[0, 0], [half - 0.28, 0.1 * (half - 0.28)], [half, 0.1 * (w(y) - 0.28) + 0.2]],
    corner: "end", side, end, roof: "roof", buffers: HALF, beam: lerpTable(NOSE, FLOOR), bufferY: BUFFER_Y,
    frame: { y0: 0.76, y1: 0.8, half: 7.1, hw: 1.38, mat: "frameGrey" },
    bogies: [-BOGIE_X, BOGIE_X].map((xc) => ({ xc, axles: [-1.25, 1.25], wheelR: 0.475, frameTop: 0.8 })),
    sideItems: [row], endItems: [screen(1), screen(-1)], // traffic red's band takes the triangles of the hatch: the openings are seen from further off
    roofItems: orange ? [{ name: "engine hatch", x: [-4.14, -0.92], w: [0.78, 0.6], y: [CROWN - 0.02, 4.275], mat: "roof" }] : [],
    number: l.end.number,
  };
  return boxLocoLod(spec);
}

/** The design's registry entry (generator/atLocos.ts): 70 t, 1,104 kW, 110 km/h (the series). */
export const OBB2043_DESIGN: ProceduralDesign = {
  id: "proc-vehicle-obb-2043", title: "OBB 2043", build: obb2043, buildLod: obb2043Lod, params: OBB2043_PARAMS,
  game: { weight: 70, power: 1104, maxspeed: 110, accel: null }, catalog: DIESEL_LOCO_CATALOG, references: "obb-2043",
};
