// The Skoda 93E: DNT (Doly Nastup Tusimice, now SD - Kolejova doprava) class
// 184.5, a 3 kV DC Bo'Bo'Bo' freight locomotive of 5,220 kW, four built in
// 1994-1999 for the Kadan - Tusimice coal line. One design with a `livery`
// parameter, each value one photographed locomotive in the green, white and
// black of SD - Kolejova doprava: 184 503, 184 501 and 184 502. Built from
// the maker's type drawing and photographs (assets/dnt-184/SOURCES.md): the body in
// dnt184Body.ts, what it stands on in dnt184Under.ts; this file holds the paint,
// the roof's equipment and the distant model. vlakosimdb's three drawings
// (assets/dnt-184/native) gave the ids; no photograph shows their cream band.

import { MeshBuilder, ngon, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { runningNumber } from "./cd163.ts";
import { KIT_PALETTE, c, lerpTable, singleArm, surfaceDecal, type Place } from "./czElectricKit.ts";
import { block, side } from "./vehicleParts.ts";
import {
  BAND, BLACK_Y, BODY_PALETTE, CROWN, DECK, DECK_HW, EAVE, FOOT, GRILLE, GRILLES, HW, PROFILE, SCREEN, TIP, WINDOWS, dnt184Body, type DntLook,
} from "./dnt184Body.ts";
import { BUFFERS, HALF_BASE, PIVOTS, UNDER_PALETTE, dnt184Bogies, dnt184Under } from "./dnt184Under.ts";
import { locoLod } from "./lodLocos.ts";

export { BUFFERS };

interface Livery {
  title: string;
  source: string;
  number: string;
  numberSource: string;
  palette: Record<string, MaterialSpec>;
  look: Omit<DntLook, "number">;
}

export const DNT184_LIVERIES = {
  dnt1845: {
    title: "DNT 184 503",
    source: "dnt_184.5",
    number: runningNumber("184", "503"),
    numberSource: "photo-184-503.jpg",
    palette: {
      green: c("#1c8c4a", 0.45), cabRoof: c("#1a8a4a", 0.45), white: c("#eef0ea"), field: c("#1a1b1c", 0.5), blue: c("#1fa8b8"),
      cant: c("#a9aa9b", 0.7), cantLine: c("#85877a", 0.75), deck: c("#77735f", 0.8), hood: c("#6a6652", 0.8), hoodMid: c("#a8a99b", 0.7), hoodSlat: c("#989480", 0.7), box: c("#8a8571", 0.75), arm: c("#a8742c", 0.55),
      grilleFrame: c("#9a9b8e", 0.6), slat: c("#4f4c42", 0.7), ledge: c("#eef0ea"),
    },
    look: { bufferEdge: true, digitHigh: false },
  },
  dnt1845No1: {
    title: "DNT 184 501",
    source: "dnt_184_5#1",
    number: runningNumber("184", "501"),
    numberSource: "184 501-5 photographed in 2007 and 2009 (assets/dnt-184/SOURCES.md, looked at only)",
    palette: {
      green: c("#239a4b", 0.42), cabRoof: c("#27a052", 0.42), white: c("#f3f4f0"), field: c("#17181a", 0.5), blue: c("#2bbccb"),
      cant: c("#cfd0cb", 0.65), cantLine: c("#a3a5a0", 0.7), deck: c("#8b8b84", 0.8), hood: c("#7c786a", 0.75), hoodMid: c("#d5d6d2", 0.65), hoodSlat: c("#bdbdb4", 0.65), box: c("#a3a195", 0.7), arm: c("#d9a11c", 0.5),
      grilleFrame: c("#c9cbc6", 0.55), slat: c("#54534c", 0.7), ledge: c("#7fc79a"),
    },
    look: { bufferEdge: false, digitHigh: true },
  },
  dnt1845No2: {
    title: "DNT 184 502",
    source: "dnt_184_5#2",
    number: runningNumber("184", "502"),
    numberSource: "photo-184-502.jpg",
    palette: {
      green: c("#26864c", 0.48), cabRoof: c("#2c5c3a", 0.65), white: c("#dfe3e2"), field: c("#1f3040", 0.5), blue: c("#138d9b"),
      cant: c("#5b5148", 0.8), cantLine: c("#7d7268", 0.8), deck: c("#4c453c", 0.85), hood: c("#544d43", 0.85), hoodMid: c("#6b6156", 0.8), hoodSlat: c("#857b6c", 0.75), box: c("#777464", 0.8), arm: c("#8a6a34", 0.6),
      grilleFrame: c("#8f8b80", 0.65), slat: c("#403c35", 0.75), ledge: c("#5fa37a"),
    },
    look: { bufferEdge: false, digitHigh: false },
  },
} as const satisfies Record<string, Livery>;

export const DNT184_PARAMS: readonly ParamSpec[] = [{
  name: "livery",
  title: "Livery",
  default: "dnt1845",
  values: Object.entries(DNT184_LIVERIES).map(([value, l]) => ({ value, title: l.title })),
}];
export const DNT184_NUMBER = DNT184_LIVERIES.dnt1845.number;

const paletteOf = (l: Livery): Record<string, MaterialSpec> => ({
  ...KIT_PALETTE, ...BODY_PALETTE, ...UNDER_PALETTE,
  steel: c("#6d6a64", 0.5), wheel: c("#3f3b35", 0.8), rail: c("#1d1f20", 0.6), badgeGreen: c("#1fa860"), roofDark: c("#2b2a27", 0.85), porcelain: c("#d9d8d0", 0.4), copper: c("#7d3a24", 0.5),
  ...l.palette,
});

// ---------------------------------------------------------------------------
// The roof (the drawing's side and plan; photo-184-503.jpg, photo-sdkd-184504-tusimice.jpg)

/** The hood over the machine room: half the width at the deck and at its top, its ends. */
const HOOD = { x: 4.02, y: 4.42, foot: 1.09, head: 0.69 } as const;

function hood(m: MeshBuilder): void {
  const y0 = DECK - 0.01, y1 = HOOD.y, lean = (HOOD.foot - HOOD.head) / (y1 - y0);
  const w = (y: number): number => HOOD.foot - lean * (y - y0);
  m.scope("walls", () => {
    const ring = (h: number): Ring => [[HOOD.x, h], [HOOD.x, -h], [-HOOD.x, -h], [-HOOD.x, h]];
    m.loft("hood", ring(HOOD.foot), y0, ring(HOOD.head), y1);
  });
  for (const s of [-1, 1]) {
    const at: Place = (x, y, d) => [x, y + d * lean, s * (w(y) + d)], n: [number, number, number] = [0, lean, s];
    m.scope(s > 0 ? "right louvres" : "left louvres", () => {
      for (const e of [-1, 1]) for (const [p, q] of [[1.36, 2.12], [2.28, 3.04], [3.17, 3.93]] as Array<[number, number]>) {
        const [a, b] = e > 0 ? [p, q] : [-q, -p];
        surfaceDecal(m, "hoodSlat", at, n, [[[a, 3.89], [b, 3.89], [b, 4.36], [a, 4.36]]], 0.006);
        surfaceDecal(m, "roofDark", at, n, [[[a + 0.035, 3.92], [b - 0.035, 3.92], [b - 0.035, 4.335], [a + 0.035, 4.335]]], 0.011);
        // blades standing out at their foot
        for (let i = 0; i < 7; i++) {
          const y = 3.945 + i * 0.058;
          m.facets("hoodSlat", [at(a + 0.035, y - 0.012, 0.04), at(b - 0.035, y - 0.012, 0.04), at(b - 0.035, y + 0.022, 0.014), at(a + 0.035, y - 0.012, 0.04), at(b - 0.035, y + 0.022, 0.014), at(a + 0.035, y + 0.022, 0.014)], n);
        }
      }
    });
    // the smooth light panel in the middle with its three short ribs, the joints beside it
    m.scope("middle panel", () => {
      surfaceDecal(m, "hoodMid", at, n, [[[-1.0, 3.875], [1.0, 3.875], [1.0, 4.4], [-1.0, 4.4]]], 0.008);
      surfaceDecal(m, "cantLine", at, n, [3.98, 4.13, 4.28].flatMap((y) => [-0.66, 0, 0.66].map((x): Ring => [[x - 0.25, y - 0.009], [x + 0.25, y - 0.009], [x + 0.25, y + 0.009], [x - 0.25, y + 0.009]])), 0.012);
      surfaceDecal(m, "roofDark", at, n, [-1.31, -1.015, 1.015, 1.31].map((x): Ring => [[x - 0.01, 3.875], [x + 0.01, 3.875], [x + 0.01, 4.41], [x - 0.01, 4.41]]), 0.007);
    });
    m.scope("lifting eyes", () => { for (const x of [-3.9, -1.16, 1.16, 3.9]) block(m, "hoodSlat", x - 0.05, x + 0.05, y1 - 0.01, y1 + 0.075, ...side(s, 0.56, 0.585)); });
  }
  m.scope("lids", () => {
    for (const e of [-1, 1]) for (const x of [1.74, 2.66, 3.55]) m.box("cantLine", e * x, 0, 0.78, 1.24, y1 - 0.005, y1 + 0.022);
  });
  m.scope("ends", () => {
    for (const e of [-1, 1]) {
      const at: Place = (u, y, d) => [e * (HOOD.x + d), y, u];
      // two round openings in each end wall, toward the windowed side
      surfaceDecal(m, "hoodSlat", at, [e, 0, 0], [0.34, 0.66].map((z) => ngon(10, 0.085, 0, z, 4.1)), 0.004);
      surfaceDecal(m, "roofDark", at, [e, 0, 0], [0.34, 0.66].map((z) => ngon(10, 0.062, 0, z, 4.1)), 0.008);
    }
  });
}

function roofEquipment(m: MeshBuilder): void {
  m.scope("pantographs", () => {
    for (const e of [-1, 1])
      m.scope(e > 0 ? "front pantograph" : "rear pantograph", () =>
        // hinged outboard, the knee toward the middle of the locomotive, the head over the hinge
        singleArm(m, { xc: e * 5.55, roofY: DECK, baseY: 4.08, h: e, raised: e < 0, lower: 1.55, upper: 1.75, armMat: "arm", upperMat: "roofDark", ownInsulators: true }));
    m.scope("insulators", () => { for (const x of [-6.05, -5.05, 5.05, 6.05]) for (const z of [-0.45, 0.45]) m.loft("insulator", ngon(6, 0.085, 0, x, z), 3.89, ngon(6, 0.05, 0, x, z), 4.085, false); });
  });
  m.scope("hood", () => hood(m));
  for (const e of [-1, 1])
    m.scope(e > 0 ? "front equipment" : "rear equipment", () => {
      const along = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
      // the square box over the cab, on the grilled side, louvred to the end
      m.scope("cab box", () => {
        const [z0, z1] = [-0.82, 0.12], [y0, y1] = [4.07, 4.44];
        block(m, "box", ...along(6.68, 7.6), y0, y1, z0, z1);
        const at: Place = (u, y, d) => [e * (7.6 + d), y, u];
        surfaceDecal(m, "roofDark", at, [e, 0, 0], [[[z0 + 0.04, y0 + 0.035], [z1 - 0.04, y0 + 0.035], [z1 - 0.04, y1 - 0.035], [z0 + 0.04, y1 - 0.035]]], 0.004);
        for (let i = 0; i < 6; i++) {
          const y = y0 + 0.06 + i * 0.05;
          m.facets("hoodSlat", [at(z0 + 0.03, y - 0.012, 0.035), at(z1 - 0.03, y - 0.012, 0.035), at(z1 - 0.03, y + 0.018, 0.008), at(z0 + 0.03, y - 0.012, 0.035), at(z1 - 0.03, y + 0.018, 0.008), at(z0 + 0.03, y + 0.018, 0.008)], [e, 0.5, 0]);
        }
        block(m, "roofDark", ...along(6.8, 7.4), DECK - 0.01, y0 + 0.005, z0 + 0.1, z1 - 0.1);
      });
      m.scope("hatch", () => block(m, "cantLine", ...along(6.72, 7.32), DECK - 0.01, 3.95, 0.3, 0.86));
      m.scope("pantograph deck", () => block(m, "deck", ...along(4.36, 6.5), DECK - 0.01, 3.9, -1.0, 1.0));
      m.scope("lightning arrester", () => {
        const [x, z] = [e * 5.9, -0.86];
        m.prism("porcelain", ngon(7, 0.12, 0, x, z), 3.89, 4.16);
        for (const y of [3.95, 4.05]) m.prism("porcelain", ngon(7, 0.155, 0, x, z), y, y + 0.03);
        m.prism("box", ngon(7, 0.135, 0, x, z), 4.16, 4.22);
      });
      m.scope("switch", () => {
        block(m, "box", ...along(4.1, 4.36), DECK - 0.01, 4.14, -0.82, 0.02);
        for (const z of [0.6, 0.84]) {
          for (const x of [4.35, 4.95]) m.loft("insulator", ngon(6, 0.075, 0, e * x, z), DECK - 0.01, ngon(6, 0.045, 0, e * x, z), 4.12, false);
          m.rod("copper", [e * 4.3, 4.13, z], [e * 5.0, 4.13, z], 0.022, 4);
        }
        m.rod("copper", [e * 5.0, 4.13, 0.6], [e * 5.35, 4.12, 0.45], 0.018, 4);
        m.rod("copper", [e * 4.35, 4.13, 0.6], [e * 4.0, 4.3, 0.5], 0.018, 4);
      });
    });
  // the sheets' clamps along both edges of the deck
  m.scope("clamps", () => {
    for (const s of [-1, 1]) for (let i = 0; i < 10; i++) { const x = -7.02 + i * 1.56; m.slab("hoodSlat", [[x - 0.04, DECK + 0.03, s * (DECK_HW - 0.04)], [x + 0.04, DECK + 0.03, s * (DECK_HW - 0.04)], [x + 0.04, DECK - 0.02, s * (DECK_HW + 0.08)], [x - 0.04, DECK - 0.02, s * (DECK_HW + 0.08)]], [0, -0.04, -s * 0.03]); }
  });
  // the horn's trumpet and the aerial over each cab
  m.scope("aerials", () => { for (const e of [-1, 1]) m.rod("rail", [e * 7.9, CROWN - 0.06, 0.55], [e * 7.9, CROWN + 0.2, 0.55], 0.012, 4); });
}

/** The DNT 184.5 in one of its liveries; the default is 184 503-1. */
export function dnt184(params?: ParamValues): MeshBuilder {
  const l: Livery = DNT184_LIVERIES[resolveParams(DNT184_PARAMS, params).livery as keyof typeof DNT184_LIVERIES];
  const m = new MeshBuilder(paletteOf(l));
  dnt184Body(m, { ...l.look, number: l.number });
  dnt184Under(m, l.look.bufferEdge);
  m.scope("bogies", () => dnt184Bogies(m));
  m.scope("roof equipment", () => roofEquipment(m));
  return m;
}

/** The same locomotive for distant views (docs/models/lod.md): the raked face over its waist, the bands, the hood. */
export function dnt184Lod(params?: ParamValues): MeshBuilder {
  const l: Livery = DNT184_LIVERIES[resolveParams(DNT184_PARAMS, params).livery as keyof typeof DNT184_LIVERIES];
  const bands = [[FOOT, BLACK_Y, "green"], [BLACK_Y, BAND[0], "field"], [BAND[0], BAND[1], "white"], [BAND[1], EAVE, "green"], [EAVE, CROWN, "cabRoof"]] as const;
  const back = (y: number): number => TIP - lerpTable(PROFILE, y);
  return locoLod({
    palette: paletteOf(l),
    shells: [{
      y0: FOOT, hw: [[FOOT, HW], [EAVE, HW], [DECK, DECK_HW]],
      tip: [[FOOT, TIP - 0.12], [BAND[1], TIP - 0.1], [DECK, back(DECK) - 0.1]],
      side: [[FOOT, BLACK_Y, "green"], [BLACK_Y, BAND[0], "field"], [BAND[0], BAND[1], "white"], [BAND[1], EAVE, "green"], [EAVE, DECK, "cant"]],
      end: bands.map(([a, b, mat]) => [a, Math.min(b, DECK), mat] as const),
      roof: "deck",
      endWindows: [{ u: [-SCREEN.out, SCREEN.out], y: SCREEN.y, mat: "lodGlass" }],
      sideWindows: [
        { u: [WINDOWS[0]!.x[0], WINDOWS[0]!.x[1]], y: WINDOWS[0]!.y, mat: "lodGlass", mirror: true, sides: [1], optional: 1 },
        { u: [GRILLES[4]! - GRILLE.half, GRILLES[0]! + GRILLE.half], y: [GRILLE.lower[0], GRILLE.upper[1]], mat: "mesh", sides: [-1] },
      ],
    }],
    boxes: [
      { name: "hood", mat: "hood", x: [-HOOD.x, HOOD.x], y: [DECK, HOOD.y], w: [HOOD.foot, HOOD.head], optional: 10 },
    ],
    gear: PIVOTS.map((x) => ({ xc: x, half: HALF_BASE + 0.5, top: FOOT })),
  });
}
