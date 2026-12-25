// The SNCF BB 9200 (proc-vehicle-sncf-bb9200): the 92 Bo'Bo' 1,500 V DC electrics
// Schneider, Jeumont and the CEM built in 1957 - 1964 on Andre Jacquemin's bogies (the
// "BB Jacquemin"): 16.20 m over the buffers, 2.98 m wide, 4.19 m high over the folded
// pantographs, 82.8 t, 3,850 kW, 160 km/h (the Capitole units 200 km/h; 9291 and 9292
// 4,240 kW). The body and the face with their measurements are in frBb9200Body.ts, the
// running gear, the sides and the roof in frBb9200Under.ts; here are the liveries, the
// assembly and the distant model.
//
// - `blue` - the class's "vert" of 1957 (a blue green; key and title kept: saved maps store
//   the key), as 9218 wore it: the aluminium moustache, fairings and line, the black plate
//   and disc, sheet metal in the window band's corners, the flat green beam, diamond
//   pantographs;
// - `capitole` - the Capitole red 602 with the "gris dauphin" 836 band stopping at the
//   headlights, the yellow plate and disc, the CAPITOLE shield, the curved corner glass, the
//   grey beam over the red skirt, single-arm pantographs, as BB 9291 is kept at Mulhouse.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import { resolveParams, type GameProperties, type ParamSpec, type ParamValues } from "./design.ts";
import { boxLocoLod, type EndItem, type SideItem, type Table } from "./boxLocoKit.ts";
import { KIT_PALETTE, c } from "./czElectricKit.ts";
import type { Band } from "./cd163.ts";
import { enumParam } from "./emuParts.ts";
import { BEAM, CROWN, FACE, HALF, LINE, RIM, SIDE_X, SILL, W, Y0, bb9200Body, type Bb9200Paint } from "./frBb9200Body.ts";
import { AXLES, PIVOT, WHEEL_R, bb9200Bogies, bb9200Roof, bb9200Sides, bb9200Underframe } from "./frBb9200Under.ts";

interface Livery {
  title: string;
  palette: Record<string, MaterialSpec>;
  paint: Bb9200Paint;
  /** The band along the side, the darker foot of the side, the lettering; none for the plain aluminium line. */
  band: string | null;
  sill: string | null;
  lettering: string;
}

const LIVERIES: Record<string, Livery> = {
  blue: {
    title: "SNCF green",
    palette: {
      body: c("#5a8680", 0.55), roofPaint: c("#587e79", 0.65), post: { color: "#747d7c", metallic: 0.35, roughness: 0.4 }, sill: c("#5c7974", 0.65),
      trim: { color: "#98a3a0", metallic: 0.4, roughness: 0.4 }, hose: c("#6c7577", 0.6), plateDark: c("#1b1d1f", 0.6), beam: c("#4a4440", 0.8), kick: c("#6d6c72", 0.6), plateBrown: c("#7a4c42", 0.6),
    },
    paint: {
      beam: "beam", ledge: "body", skirt: false, post: "post", cornerGlass: false, plate: "plateDark", plateText: "alu", disc: "plateDark", discText: "whiteLetter",
      slat: "body", markers: true, shield: false, number: "BB-9218",
    },
    band: null,
    sill: "sill",
    lettering: "alu",
  },
  capitole: {
    title: "Capitole",
    palette: {
      body: c("#b0222b", 0.4), roofPaint: c("#a81f29", 0.4), post: { color: "#6f7a7e", metallic: 0.2, roughness: 0.5 }, trim: { color: "#c9ced1", metallic: 0.5, roughness: 0.32 }, alu: { color: "#b6bdc0", metallic: 0.5, roughness: 0.32 }, worn: c("#6a5b50", 0.8), dauphin: c("#c3c7c9", 0.5), gold: c("#e2b52a", 0.45),
      beam: c("#646d71", 0.65), kick: { color: "#a3a8aa", metallic: 0.4, roughness: 0.4 }, bogie: c("#50575b", 0.7), leaf: c("#7b8488", 0.6),
    },
    paint: {
      beam: "beam", ledge: "alu", skirt: true, post: "post", cornerGlass: true, plate: "gold", plateText: "alu", disc: "gold", discText: "alu",
      slat: "alu", markers: false, shield: true, number: "BB 9291",
    },
    band: "dauphin",
    sill: null,
    lettering: "whiteLetter",
  },
};

export const BB9200_PARAMS: ParamSpec[] = [enumParam("livery", "Livery", Object.fromEntries(Object.entries(LIVERIES).map(([k, v]) => [k, v.title])))];
/** The running number each livery wears (its photograph: assets/sncf-bb9200/SOURCES.md). */
export const BB9200_NUMBERS: Record<string, string> = Object.fromEntries(Object.entries(LIVERIES).map(([k, v]) => [k, v.paint.number]));
const liveryOf = (v?: ParamValues): Livery => LIVERIES[resolveParams(BB9200_PARAMS, v).livery!]!;

/** The game's figures: 82.8 t, 3,850 kW, 160 km/h; the Capitole units 200 km/h (9291, 9292: 4,240 kW). */
export const BB9200_GAME: GameProperties = { weight: 83, power: 3850, maxspeed: 160, accel: null, variants: [{ params: { livery: "capitole" }, power: 4240, maxspeed: 200 }] };

const paletteOf = (l: Livery): Record<string, MaterialSpec> => ({
  alu: { color: "#c9ced1", metallic: 0.5, roughness: 0.32 }, chrome: { color: "#aeb5b9", metallic: 0.7, roughness: 0.25 }, rail: { color: "#b4babd", metallic: 0.5, roughness: 0.35 },
  groove: c("#1d1f21", 0.8), seal: c("#202326", 0.8), louvre: c("#1c1e20", 0.85), whiteLetter: c("#f0efe8", 0.5), plateRed: c("#b8302c", 0.5), wiper: c("#26282a", 0.6),
  underframe: c("#26282b", 0.8), bogie: c("#4d4540", 0.85), boxCover: c("#6a625b", 0.7), boxPaint: c("#5e625f", 0.75), leaf: c("#5b534c", 0.8), cylinder: c("#5f6263", 0.6),
  steel: c("#55585b", 0.5), spring: c("#38393b", 0.7), wheel: c("#5a4d45", 0.8), tyre: { color: "#6e6a67", metallic: 0.4, roughness: 0.45 }, hose: c("#2f3032", 0.8), worn: c("#39332f", 0.8),
  insulator: c("#8a5a44", 0.45),
  ...l.palette,
});

/** The BB 9200 in a livery. */
export function sncfBb9200(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v), p = l.paint;
  const m = new MeshBuilder({ ...KIT_PALETTE, ...paletteOf(l) });
  m.scope("body", () => {
    bb9200Body(m, p);
    bb9200Sides(m, { band: l.band, slat: p.slat, sill: l.sill, lettering: l.lettering, number: p.number });
    bb9200Underframe(m, p.skirt, p.beam);
  });
  bb9200Bogies(m);
  m.scope("roof", () => bb9200Roof(m, p.skirt, "roofPaint"));
  return m;
}

/**
 * The distant model: the kit's box locomotive from the same measurements, the band painted
 * along the shell, the window band round the cab with the side windows.
 */
export function sncfBb9200Lod(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v);
  const tip: Table = [[Y0, BEAM.capitole], [SILL, FACE], [SILL + 0.01, FACE - 0.1], [RIM[1], FACE - 0.05], [3.63, 7.48], [CROWN, 6.45]];
  const hw: Table = [[Y0, W], [RIM[1], W], [3.63, 1.3], [CROWN, 0.45]];
  const body: Band[] = [[Y0, CROWN, "body"]];
  const side: Band[] = l.band ? [[Y0, 1.615, "body"], [1.615, LINE, l.band], [LINE, CROWN, "body"]] : body;
  const ends: EndItem[] = [{ kind: "window", name: "windscreens", z: [-1.3, 1.3], y: [2.79, 3.34] }];
  const sideItems: SideItem[] = [{ kind: "window", name: "cab windows", x: [4.47, 6.85], y: [2.79, 3.34], mirror: true }];
  return boxLocoLod({
    palette: paletteOf(l),
    y0: Y0, tip, hw,
    endPlan: (_y, w) => [[0, 0], [w * 0.65, 0.14], [w, FACE - SIDE_X]],
    corner: "end",
    side, end: body, roof: "roofPaint",
    buffers: HALF, beam: BEAM.capitole,
    frame: { y0: 0.85, y1: Y0, half: 7.3, hw: 1.3, mat: "underframe" },
    bogies: [-PIVOT, PIVOT].map((xc) => ({ xc, axles: AXLES, wheelR: WHEEL_R, frameTop: 0.93 })),
    sideItems, endItems: ends, roofItems: [],
    underItems: [[-1.9, 1.9, 0.55, Y0, 1.25]],
    number: l.paint.number,
  });
}
