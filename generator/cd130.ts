// The Skoda 57E3 / 79E box-cab 3 kV DC locomotives CSD E 469.3 / CD 123 and
// E 479.0 / CD 130 as one design with a `livery` parameter. They share the body
// and its bowed cabs; a 123 has three windows and a hatch a side, planks over
// the resistors on its roof, diamond pantographs, a winged plough and bogies
// with a 3.33 m wheelbase, a 130 four windows, the sloped grilles over the
// machine room, single-arm pantographs, a low apron and 3.20 m bogies.
// The shape is measured on photographs (assets/cd-130/PHOTOS.md): the body in
// cd130Body.ts, what it stands on in cd130Under.ts; this file holds the
// liveries, the pantographs and the distant model. The liveries come from three
// vlakosimdb models (assets/cd-130/native); where a photograph contradicts
// their 0.1 m drawings, the photograph wins (assets/cd-130/SOURCES.md).
// 17.21 m over the buffers, a 15.97 m body, 2.94 m wide, 8.17 m between the
// pivots, 1.25 m wheels.

import { MeshBuilder, ngon, type MaterialSpec } from "./meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { runningNumber, tubeX, type Band } from "./cd163.ts";
import { KIT_PALETTE, c, diamond, lerpTable, singleArm, type ShellSpec } from "./czElectricKit.ts";
import { czShellLod, locoLod, screen, sideWindows } from "./lodLocos.ts";
import {
  BODY, CD130_PALETTE, CROWN, DOOR_WINDOW, FOOT, GUTTER, HALF, PROFILE, WINDOWS_123, WINDOWS_130, cd130Body, cd130End, cd130Roof,
  type Band130, type Cd130Paint,
} from "./cd130Body.ts";
import { BUFFERS, PIVOT, WHEEL, cd130Bogies, cd130Under, type Cd130Under } from "./cd130Under.ts";

export { BODY, BUFFERS };

export interface Cd130Livery {
  title: string;
  /** The vlakosimdb directory under db/train/loco/electric. */
  source: string;
  number: string;
  numberSource: string;
  palette: Record<string, MaterialSpec>;
  paint: Omit<Cd130Paint, "number" | "is130">;
  under: Omit<Cd130Under, "is130" | "halfBase">;
  /** A class 130 (single-arm pantographs) or a 123 (diamonds). */
  is130: boolean;
  /** Half the bogie wheelbase: 1.665 m on the 123, 1.60 m on the 130. */
  halfBase: number;
}

const bands = (...b: Band130[]): readonly Band130[] => b;
export const CD130_LIVERIES = {
  cd130: {
    title: "CD 130",
    source: "cd_130",
    number: runningNumber("130", "036"),
    numberSource: "130 036-7, photographed in this livery (photo-130-036-front-three-quarter.jpg)",
    palette: { green: c("#21523f"), cream: c("#ebe2c8"), yellow: c("#e6b226"), screenFrame: c("#efeee8"), railWhite: c("#ecebe4"), railRed: c("#a5302c") },
    paint: {
      bands: bands([FOOT, 2.29, "green"], [2.29, GUTTER, "cream"]), noseBand: [1.39, 1.69, "yellow"],
      frame: "screenFrame", strip: "screenFrame", pod: "green", rail: "railWhite", railEnd: "railRed", sockets: ["green", "green"], emblem: false, plateY: 1.75,
    },
    under: { beam: "green", bufferEdge: true, plough: "green", stripes: "strip", stripe: "yellow", post: "railWhite", postEnd: "railRed" },
    is130: true,
    halfBase: 1.6,
  },
  cd123: {
    title: "CD 123",
    source: "cd_123",
    number: runningNumber("123", "008"),
    numberSource: "123 008-5, photographed in Praha-Smichov in 1992 (photo-123008smichov1992a.jpg)",
    palette: { green: c("#11512d"), pale: c("#bcd6bc"), yellow: c("#d4c624"), frameGrey: c("#7c7a7c", 0.7), screenFrame: c("#d3d8d2"), rail: c("#8d948f") },
    paint: {
      bands: bands([FOOT, 1.4, "frameGrey"], [1.4, 1.5, "yellow"], [1.5, 2.3, "green"], [2.3, 2.45, "yellow"], [2.45, GUTTER, "pale"]),
      frame: "screenFrame", strip: "screenFrame", pod: "green", rail: "rail", railEnd: "rail", sockets: ["green", "green"], emblem: false, plateY: 1.9,
    },
    under: { beam: "frameGrey", bufferEdge: true, plough: "frameGrey", stripes: "none", stripe: "yellow", post: "rail", postEnd: "rail" },
    is130: false,
    halfBase: 1.665,
  },
  cd123No019: {
    title: "CD 123 019",
    source: "cd_123-019-2",
    number: runningNumber("123", "019"),
    numberSource: "the vlakosimdb model's name; the paint as photographed on 123 026-7 (photo-123-decin.jpg)",
    palette: { green: c("#20766a"), light: c("#a9c4a6"), salmon: c("#b9403a"), mist: c("#e6e9e2"), screenFrame: c("#e8eae6"), rail: c("#9aa5a0"), hazard: c("#d9b13a") },
    paint: {
      bands: bands([FOOT, 2.1, "green"], [2.1, 2.118, "salmon"], [2.118, 2.2, "mist"], [2.2, 2.218, "salmon"], [2.218, GUTTER, "light"]),
      frame: "screenFrame", strip: "screenFrame", pod: "green", rail: "rail", railEnd: "rail", sockets: ["socketRed", "socketBlue"], emblem: true, plateY: 1.9,
    },
    under: { beam: "green", bufferEdge: false, plough: "green", stripes: "bars", stripe: "hazard", post: "green", postEnd: "green" },
    is130: false,
    halfBase: 1.665,
  },
} as const satisfies Record<string, Cd130Livery>;

export const CD130_PARAMS: readonly ParamSpec[] = [{
  name: "livery",
  title: "Livery",
  default: "cd130",
  values: Object.entries(CD130_LIVERIES).map(([value, l]) => ({ value, title: l.title })),
}];
export const CD130_NUMBER = CD130_LIVERIES.cd130.number;

/** A livery's materials: the kit's, the family's, its own, and for each of its paints the darker shade its seams are drawn in. */
function paletteOf(l: Cd130Livery): Record<string, MaterialSpec> {
  const shade = (hex: string) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.6).toString(16).padStart(2, "0")).join("");
  const seams: Record<string, MaterialSpec> = {};
  for (const [k, m] of Object.entries(l.palette)) seams[`${k}Seam`] = { ...m, color: shade(m.color) };
  return { ...KIT_PALETTE, ...CD130_PALETTE, ...seams, ...l.palette };
}

/** An insulator under the high voltage line: a post with one shed. */
function insulator(m: MeshBuilder, x: number, z: number, y0: number, y1: number): void {
  m.loft("insulator", ngon(6, 0.045, 0, x, z), y0, ngon(6, 0.045, 0, x, z), y1, false);
  m.prism("insulator", ngon(6, 0.08, 0, x, z), y0 + (y1 - y0) * 0.45, y0 + (y1 - y0) * 0.6);
}

function pantographs(m: MeshBuilder, l: Cd130Livery): void {
  // over their decks: the 130's at 4.3 m from the middle, the 123's at 4.1 m
  const px = l.is130 ? 4.3 : 4.1, deck = 4.12;
  m.scope("pantographs", () => {
    for (const e of [-1, 1])
      m.scope(e > 0 ? "front pantograph" : "rear pantograph", () => {
        if (l.is130) singleArm(m, { xc: e * px, roofY: deck, baseY: 4.3, h: -e, raised: e < 0 });
        else diamond(m, { xc: e * px, roofY: deck, baseY: 4.4, raised: e < 0 });
      });
  });
  m.scope("high voltage line", () => {
    if (l.is130) {
      for (const e of [-1, 1]) {
        insulator(m, e * 2.75, 0.45, deck - 0.01, 4.34);
        tubeX(m, "copper", 0.018, e * 2.75, 4.36, 0.45, e * (px - 0.6), 4.34, 0.45, 6);
      }
      for (const x of [-2.0, 2.0]) insulator(m, x, 0.45, 4.29, 4.5);
      tubeX(m, "copper", 0.018, -2.0, 4.5, 0.45, 2.0, 4.5, 0.45, 6);
      for (const e of [-1, 1]) tubeX(m, "copper", 0.018, e * 2.0, 4.5, 0.45, e * 2.75, 4.36, 0.45, 6);
    } else {
      const xs = [-3.0, -1.65, 0, 1.65, 3.0];
      for (const x of xs) insulator(m, x, 0.62, Math.abs(x) > 2.7 ? deck - 0.01 : 4.23, 4.42);
      tubeX(m, "copper", 0.02, -3.45, 4.42, 0.62, 3.45, 4.42, 0.62, 6);
      // the lightning arresters by the pantographs
      for (const e of [-1, 1]) m.scope("arrester", () => { m.prism("insulator", ngon(8, 0.09, 0, e * 2.92, -0.45), deck - 0.01, 4.3); m.prism("white", ngon(8, 0.12, 0, e * 2.92, -0.45), 4.3, 4.46); });
    }
  });
}

/** The Skoda 57E3 / 79E in one of its liveries (CD 130, 123, 123 019); the default is 130 036-7. */
export function cd130(params?: ParamValues): MeshBuilder {
  const { livery: key } = resolveParams(CD130_PARAMS, params);
  const l: Cd130Livery = CD130_LIVERIES[key as keyof typeof CD130_LIVERIES];
  const m = new MeshBuilder(paletteOf(l));
  const p: Cd130Paint = { ...l.paint, number: l.number, is130: l.is130 };
  const u: Cd130Under = { ...l.under, is130: l.is130, halfBase: l.halfBase };
  m.scope("body", () => cd130Body(m, p));
  for (const e of [-1, 1] as const) m.scope(e > 0 ? "front cab" : "rear cab", () => cd130End(m, e, p));
  m.scope("underframe", () => cd130Under(m, u));
  m.scope("bogies", () => cd130Bogies(m, u));
  m.scope("roof equipment", () => { cd130Roof(m, l.is130); pantographs(m, l); });
  return m;
}

/** The body as the distant model draws it: the same profile and section, the end's corners in one bend. */
function farShell(l: Cd130Livery): ShellSpec {
  const own = l.paint.bands.map((b): Band => [b[0], b[1], b[2]]);
  const roof: Band = [GUTTER, CROWN, "roof"];
  const nb = l.paint.noseBand;
  const end: Band[] = nb ? [[own[0]![0], nb[0], own[0]![2]], [nb[0], nb[1], nb[2]], [nb[1], own[0]![1], own[0]![2]], ...own.slice(1)] : own;
  // the thin lines are left out from afar, the white stripe widened over its red edges
  const thick = (b: readonly Band[]): Band[] => {
    const kept = b.filter(([y0, y1]) => y1 - y0 > 0.05);
    return kept.map(([y0, y1, mat], k): Band => [k ? kept[k - 1]![1] : y0, y1, mat]);
  };
  const hw = (y: number) => lerpTable(HALF, y);
  return {
    heights: [FOOT, GUTTER, 3.77, CROWN], tip: (y) => BODY - lerpTable(PROFILE, y), hw,
    endPlan: (y) => { const w = hw(y); return [[0, 0], [w * 0.62, 0.08], [w, 0.75]]; },
    side: [...thick(own), roof], end: [...thick(end), roof], corner: "end", roof: "roof",
  };
}

/** The same locomotive for distant views (docs/models/lod.md, lodLocos.ts). */
export function cd130Lod(params?: ParamValues, budget = 100): MeshBuilder {
  const { livery: key } = resolveParams(CD130_PARAMS, params);
  const l: Cd130Livery = CD130_LIVERIES[key as keyof typeof CD130_LIVERIES];
  const rows = l.is130 ? WINDOWS_130 : WINDOWS_123;
  const shell = czShellLod(farShell(l), {
    endWindows: screen(0.15, 1.13, 2.66, 3.29),
    sideWindows: [
      ...sideWindows(rows.map(([x0, x1, y0, y1]) => ({ u: [x0, x1] as const, y: [y0, y1] as const }))),
      ...sideWindows([{ u: [DOOR_WINDOW[0], DOOR_WINDOW[1]], y: [DOOR_WINDOW[2], DOOR_WINDOW[3]] }], 0, true),
    ],
  });
  return locoLod({
    palette: paletteOf(l),
    shells: [shell],
    boxes: l.is130
      ? [{ name: "roof hump", mat: "roof", x: [-2.35, 2.35], y: [3.6, 4.3], w: [1.4, 1.02] }]
      : [{ name: "roof deck", mat: "deck", x: [-5.5, 5.5], y: [3.92, 4.2], w: [0.95, 0.9] }],
    gear: [-1, 1].map((e) => ({ xc: e * PIVOT, half: l.halfBase + WHEEL + 0.1, top: FOOT })),
  }, budget);
}
