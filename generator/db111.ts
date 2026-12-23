// The DB class 111, the Bo'Bo' 15 kV 16.7 Hz express and regional locomotive
// of 1974-1984 (227 built), as one design with a `livery` parameter: verkehrsrot,
// ozeanblau-beige and the S-Bahn's white and orange, each after one photographed locomotive. Built from
// photographs (assets/db-111/SOURCES.md): the body in db111Body.ts, what it stands on in db111Under.ts;
// this file holds the liveries, the roof's equipment and the distant model. vlakosimdb's three drawings
// (assets/db-111/native), which the first model followed, agree on lengths and paint but show the nose from
// above as a sharp wedge; the photographs win (mainlineComparison.ts measures what is left of them).
//
// 16.75 m over the buffers, 7.9 m between the pivots, 3.4 m bogie wheelbase, 1.25 m wheels.

import { MeshBuilder, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { runningNumber, tubeX } from "./cd163.ts";
import { block } from "./vehicleParts.ts";
import { KIT_PALETTE, c, insulator, lerpTable, singleArm, surfaceDecal, type Place } from "./czElectricKit.ts";
import { BODY_PALETTE, CAB_WINDOW, CROWN, FOOT, GRILLE, LOW, SCREEN, SECTION, TIP, WINDOWS, WINDOW_Y, db111Body, type Db111Look } from "./db111Body.ts";
import { BUFFERS, HALF_BASE, PIVOT, UNDER_PALETTE, db111Bogies, db111Under } from "./db111Under.ts";
import { locoLod } from "./lodLocos.ts";
export { BUFFERS };

interface Livery {
  title: string;
  source: string;
  number: string;
  /** The photograph (assets/db-111) the livery and the number are read from. */
  numberSource: string;
  palette: Record<string, MaterialSpec>;
  look: Omit<Db111Look, "number">;
  buffers: "round" | "rect";
  /** The pantographs' and roof lines' paint. */
  roofLine: MaterialSpec;
  horn: MaterialSpec;
}

const LOGO_RED = c("#c3121c", 0.5);

export const DB111_LIVERIES = {
  db111: {
    title: "Traffic red",
    source: "db_111",
    number: runningNumber("111", "147"),
    numberSource: "photo-br-111-147-imgp7151.jpg",
    palette: {
      red: c("#d61721", 0.45), grey: c("#565d61", 0.6), line: c("#8e979b", 0.55), white: c("#dfe2e2", 0.5), logoRed: LOGO_RED,
      grille: c("#262929", 0.8), slat: c("#393d3d", 0.75), grilleFrame: c("#434a4d", 0.65), socket: c("#7d8589", 0.6), niche: c("#9c161e", 0.6), redDark: c("#8f0f17", 0.5), insulator: c("#3a2c29", 0.5),
    },
    look: {
      bands: [[LOW, 1.482, "grey"], [1.482, CROWN, "red"]],
      roof: "red", windowBand: "grey", whiteField: true,
      badge: { edge: "white", frame: "logoRed", field: "white", ink: "logoRed", w: 0.44, h: 0.32, y: 2.045 },
      sideBadge: { edge: "white", frame: "logoRed", field: "white", ink: "logoRed", w: 0.5, h: 0.4, y: 2.1 },
      ink: "white", sideNumber: { y: 1.3, h: 0.125 },
      frame: "silver", grille: "grille", slat: "slat", grilleFrame: "grilleFrame", line: "line", drum: "red", iron: "redDark", ledge: "redDark", gutter: "rubber", heat: "socket", slant: true, wipers: "up", sockets: true,
    },
    buffers: "rect",
    roofLine: c("#33363a", 0.6),
    horn: c("#8c2a22", 0.5),
  },
  db111Bb: {
    title: "Ocean blue",
    source: "db_111_bb",
    number: runningNumber("111", "174"),
    numberSource: "photo-111-174-blue-beige.jpg",
    palette: {
      blue: c("#19435a", 0.45), beige: c("#e2dab0", 0.5), white: c("#e4e3da", 0.5),
      grille: c("#77797a", 0.7), slat: c("#b3b3ab", 0.55), grilleFrame: c("#aeb0ab", 0.5), socket: c("#b9b08a", 0.6), blueLight: c("#3d6778", 0.55), niche: c("#102e3e", 0.6), beigeDark: c("#a39b72", 0.5), insulator: c("#4a2d27", 0.5),
    },
    look: {
      bands: [[LOW, 1.935, "blue"], [1.935, CROWN, "beige"]],
      roof: "beige",
      badge: { frame: "blue", field: "blue", ink: "white", w: 0.46, h: 0.36, y: 2.265 },
      sideBadge: { frame: "blue", field: "beige", ink: "blue", w: 0.4, h: 0.29, y: 2.215 },
      ink: "white", sideNumber: { y: 1.475, h: 0.125 },
      frame: "silver", grille: "grille", slat: "slat", grilleFrame: "grilleFrame", line: "beige", drum: "beige", iron: "beigeDark", ledge: "blue", gutter: "beigeDark", heat: "blueLight", slant: false, wipers: "up", sockets: true,
    },
    buffers: "round",
    roofLine: c("#3a3d40", 0.6),
    horn: c("#d0c89c", 0.55),
  },
  db111S: {
    title: "S-Bahn",
    source: "db_111_s",
    number: runningNumber("111", "143"),
    numberSource: "photo-111-143-4-auf-werksprobeahrt-im-bw-gieenscan-140123-0075.jpg",
    palette: {
      orange: c("#dc4a1c", 0.45), white: c("#dfe3dc", 0.45), screenWhite: c("#f6f7f3", 0.4), logoBlack: c("#22312f", 0.55),
      grille: c("#a9aeaa", 0.7), slat: c("#d6dad5", 0.55), grilleFrame: c("#d3d8d3", 0.5), socket: c("#b5bab5", 0.5), niche: c("#a4aaa5", 0.6), orangeDark: c("#a83512", 0.5), insulator: c("#8a2d22", 0.5),
    },
    look: {
      bands: [[LOW, 1.775, "white"], [1.775, 2.768, "orange"], [2.768, CROWN, "white"]],
      roof: "white",
      badge: { frame: "logoBlack", field: "logoBlack", ink: "white", w: 0.44, h: 0.32, y: 2.045 },
      sideBadge: { frame: "logoBlack", field: "logoBlack", ink: "white", w: 0.42, h: 0.32, y: 2.08 },
      ink: "black", sideNumber: { y: 1.5, h: 0.125 },
      frame: "screenWhite", grille: "grille", slat: "slat", grilleFrame: "grilleFrame", line: "white", drum: "orange", iron: "orangeDark", ledge: "silver", gutter: "rubber", heat: "socket", slant: false, wipers: "flat", sockets: false,
    },
    buffers: "round",
    roofLine: c("#a8281f", 0.5),
    horn: c("#c9cdc8", 0.5),
  },
} as const satisfies Record<string, Livery>;

export const DB111_PARAMS: readonly ParamSpec[] = [{
  name: "livery",
  title: "Livery",
  default: "db111",
  values: Object.entries(DB111_LIVERIES).map(([value, l]) => ({ value, title: l.title })),
}];
export const DB111_NUMBER = DB111_LIVERIES.db111.number;

const paletteOf = (l: Livery): Record<string, MaterialSpec> => ({ ...KIT_PALETTE, ...BODY_PALETTE, ...UNDER_PALETTE, steel: c("#6a6e6f", 0.45), wheel: c("#37393b", 0.7), roof: c("#6c6f70", 0.75), roofDark: c("#3c3f41", 0.75), rim: c("#8f9496", 0.45), roofLine: l.roofLine, pantograph: l.roofLine, horn: l.horn, ...l.palette });

// ---------------------------------------------------------------------------
// The roof (photo-111-224.jpg from the side, photo-111-111-luetzel from the front)

const ends = (e: number, a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);

function roofEquipment(m: MeshBuilder): void {
  m.scope("pantographs", () => {
    for (const e of [-1, 1])
      m.scope(e > 0 ? "front pantograph" : "rear pantograph", () =>
        singleArm(m, { xc: e * 4.55, roofY: CROWN, baseY: 4.12, h: -e, raised: e < 0, lower: 1.6, upper: 1.4, armMat: "roofLine", upperMat: "roofLine" }));
  });
  // the fan cover: louvred along the flanks behind, a plain hood ahead, both ends leaning in
  m.scope("cover", () => {
    const [y0, y1] = [CROWN - 0.04, 4.36];
    const foot: Ring = [[1.85, 0.66], [1.85, -0.66], [-2.1, -0.66], [-2.1, 0.66]], head: Ring = [[1.2, 0.42], [1.2, -0.42], [-1.75, -0.42], [-1.75, 0.42]];
    m.loft("roof", foot, y0, head, y1);
    const lean = (0.66 - 0.42) / (y1 - y0);
    for (const s of [-1, 1]) {
      const at: Place = (x, y, d) => [x, y + d * lean, s * (0.66 - lean * (y - y0) + d)];
      const back = (y: number): number => -2.1 + (0.35 * (y - y0)) / (y1 - y0) + 0.06;
      m.scope("louvres", () => {
        surfaceDecal(m, "roofDark", at, [0, lean, s], [[[back(3.92), 3.92], [0.1, 3.92], [0.1, 4.33], [back(4.33), 4.33]]], 0.004);
        surfaceDecal(m, "roof", at, [0, lean, s], [3.99, 4.06, 4.13, 4.2, 4.27].map((y): Ring => [[back(y), y], [0.1, y], [0.1, y + 0.022], [back(y), y + 0.022]]), 0.009);
      });
    }
  });
  // the panel joints' clamps along both roof edges
  m.scope("clamps", () => {
    for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { const x = -2.75 + i * 0.5; block(m, "roofDark", x - 0.03, x + 0.03, 3.8, 3.862, s < 0 ? -0.8 : 0.72, s < 0 ? -0.72 : 0.8); }
  });
  m.scope("high voltage line", () => {
    const Z = 0.3;
    for (const [x, y1] of [[-2.1, 4.14], [2.66, 4.14], [3.28, 4.14]] as Array<[number, number]>) insulator(m, x, Z, CROWN - 0.01, y1);
    for (const x of [-0.4, 1.0]) insulator(m, x, Z, 4.35, 4.52);
    const pts: Array<[number, number]> = [[-3.7, 4.16], [-2.1, 4.16], [-1.85, 4.52], [1.45, 4.52], [1.75, 4.16], [3.75, 4.16]];
    for (let i = 1; i < pts.length; i++) tubeX(m, "roofLine", 0.018, pts[i - 1]![0], pts[i - 1]![1], Z, pts[i]![0], pts[i]![1], Z, 6);
  });
  m.scope("main switch", () => {
    insulator(m, 2.15, -0.12, CROWN - 0.01, 4.36);
    block(m, "roofDark", 1.98, 2.62, 4.32, 4.46, -0.22, -0.02);
    insulator(m, 2.52, -0.12, CROWN - 0.01, 4.34);
    block(m, "roofDark", 1.95, 2.75, CROWN - 0.01, CROWN + 0.05, -0.35, 0.12);
    m.rod("roofLine", [2.3, 4.4, -0.05], [2.66, 4.16, 0.3], 0.016, 5);
  });
  m.scope("walkway", () => { for (const s of [-1, 1]) block(m, "roofDark", -5.9, -2.35, CROWN - 0.01, CROWN + 0.02, s < 0 ? -0.2 : 0.12, s < 0 ? -0.12 : 0.2); });
  for (const e of [-1, 1])
    m.scope(e > 0 ? "front horn" : "rear horn", () => {
      // a trumpet on its foot over the windscreen, opening ahead
      const y = 4.01, q = (r: number): Ring => { const o = ngonAt(r); return o.map(([u, v]) => [u, v + y]); };
      const [a, b] = [e * 6.42, e * 6.66];
      block(m, "horn", ...ends(e, 6.42, 6.48), CROWN - 0.01, y, -0.025, 0.025);
      if (e > 0) m.sweep("horn", "x", q(0.028), a, q(0.075), b); else m.sweep("horn", "x", q(0.075), b, q(0.028), a);
      const at: Place = (u, v, d) => [b + e * d, y + v, u];
      surfaceDecal(m, "roofDark", at, [e, 0, 0], [ngonAt(0.056)], 0.003);
    });
}
const ngonAt = (r: number): Ring => Array.from({ length: 10 }, (_, i): [number, number] => [r * Math.cos((i * Math.PI) / 5), r * Math.sin((i * Math.PI) / 5)]);

/** The DB 111 in one of its liveries; the default is the verkehrsrot 111 147-5. */
export function db111(params?: ParamValues): MeshBuilder {
  const l: Livery = DB111_LIVERIES[resolveParams(DB111_PARAMS, params).livery as keyof typeof DB111_LIVERIES];
  const m = new MeshBuilder(paletteOf(l));
  m.scope("body", () => {
    db111Body(m, { ...l.look, number: l.number });
    db111Under(m, l.buffers);
  });
  m.scope("bogies", () => db111Bogies(m));
  m.scope("roof equipment", () => roofEquipment(m));
  return m;
}

/** The same locomotive for distant views (docs/models/lod.md): the blunt face with its wide screen, the bands, grilles and windows apart. */
export function db111Lod(params?: ParamValues): MeshBuilder {
  const l: Livery = DB111_LIVERIES[resolveParams(DB111_PARAMS, params).livery as keyof typeof DB111_LIVERIES];
  const hw = (y: number): number => lerpTable(SECTION, y);
  const bands = l.look.bands.map(([a, b, mat]) => [Math.max(a, FOOT), b, mat] as const);
  return locoLod({
    palette: paletteOf(l),
    shells: [{
      y0: FOOT, hw: [[FOOT, 1.52], [2.53, hw(2.53)], [CROWN, 1.05]],
      tip: [[FOOT, TIP], [2.53, TIP - 0.08], [CROWN, TIP - 0.7]],
      setback: [[FOOT, 0.4], [2.53, 0.38], [CROWN, 0.2]],
      side: bands,
      end: bands,
      roof: "roof",
      endWindows: [{ u: [-SCREEN.foot, SCREEN.foot], y: [2.79, 3.62], mat: "lodGlass" }],
      sideWindows: [
        { u: [WINDOWS[2]![0], WINDOWS[0]![1]], y: WINDOW_Y, mat: "lodGlass" },
        { u: [GRILLE.x[2], GRILLE.x[0]], y: WINDOW_Y, mat: "grille", mirror: true },
        { u: CAB_WINDOW.x, y: WINDOW_Y, mat: "lodGlass", mirror: true },
      ],
    }],
    boxes: [
      { name: "cover", mat: "roof", x: [-1.95, 1.6], y: [CROWN, 4.36], w: [0.66, 0.42], optional: 10 },
    ],
    gear: [-1, 1].map((e) => ({ xc: e * PIVOT, half: HALF_BASE + 0.55, top: FOOT })),
  });
}
