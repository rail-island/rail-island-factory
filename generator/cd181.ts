// The Skoda Co'Co' 3 kV DC freight locomotives, the "sestikolak": CSD E 669.0 /
// CD 180 (the two 1958 prototypes), E 669.1 / CD 181 and E 669.2 / CD 182, as
// one design with a `livery` parameter. Built from photographs
// (assets/cd-181/SOURCES.md): the body and its two faces in cd181Body.ts, what it
// stands on in cd181Under.ts; this file holds the liveries, the roof's equipment and
// the distant model. A livery brings its paint, its number and its body: the 180 has
// its own face, five windows on one side and louvres on the other, a plain roof.
//
// The native drawings (assets/cd-181/native) are 0.1 m a pixel: column px -> x =
// (94 - px) / 10, row r -> y = 6.0 - r / 10. 18.80 m over the buffers, 8.2 m between the
// pivots, 2 x 2.4 m bogie wheelbase, 1.25 m wheels.

import { MeshBuilder, ngon, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { runningNumber, type Band } from "./cd163.ts";
import { KIT_PALETTE, c, surfaceDecal, rect } from "./czElectricKit.ts";
import { block } from "./vehicleParts.ts";
import { RAIL_COLLECTOR_TOP } from "./collector.ts";
import { liftable } from "./liftable.ts";
import { locoLod } from "./lodLocos.ts";
import { CROWN, EAVES, FOOT, HALF, PANORAMA, SCREEN, TIP, WINDOWS_EARLY, WINDOWS_LATE, cd181Body, type CabLook } from "./cd181Body.ts";
import { BUFFERS, PIVOT, cd181Bogies, cd181Under } from "./cd181Under.ts";

export { BUFFERS };

interface Livery extends CabLook {
  title: string;
  /** The vlakosimdb directory under db/train/loco/electric. */
  source: string;
  numberSource: string;
  palette: Record<string, MaterialSpec>;
}

const LINE = c("#dcdcd8");
/** Two pale lines round the car over its lower and upper colours. */
const lined = (low: string, waist: string, high: string): Band[] => [[FOOT, 1.45, low], [1.45, 1.55, "line"], [1.55, 2.28, waist], [2.28, 2.4, "line"], [2.4, EAVES, high]];
const PROTOTYPE_END: Band[] = [[FOOT, 2.225, "darkGreen"], [2.225, 2.4, "silver"], [2.4, EAVES, "paleGreen"]];
const PROTOTYPE: Band[] = [[FOOT, 2.225, "darkGreen"], [2.225, 2.25, "lining"], [2.25, 2.375, "silver"], [2.375, 2.4, "lining"], [2.4, EAVES, "paleGreen"]];
/** The 182 168's red lines along its two pale stripes, foot first, and the bands between them. */
const RED_LINES = [[1.44, 1.452], [1.538, 1.55], [2.235, 2.25], [2.375, 2.39]] as const;
const TWO_GREENS_END: Band[] = [[FOOT, 1.44, "darkGreen"], [1.44, 1.55, "silver"], [1.55, 2.235, "darkGreen"], [2.235, 2.39, "silver"], [2.39, EAVES, "paleGreen"]];
const TWO_GREENS: Band[] = [
  [FOOT, 1.44, "darkGreen"], [1.44, 1.452, "lining"], [1.452, 1.538, "silver"], [1.538, 1.55, "lining"],
  [1.55, 2.235, "darkGreen"], [2.235, 2.25, "lining"], [2.25, 2.375, "silver"], [2.375, 2.39, "lining"], [2.39, EAVES, "paleGreen"],
];
/** The OKD's window band and the block round the cab door with its raked edge, half a side each. */
const OKD_NAVY: Ring[] = [[[0, 2.5], [6.45, 2.5], [6.45, 3.4], [0, 3.4]], [[6.6, 1.6], [7.78, 1.6], [7.78, 3.4], [6.45, 3.4], [6.45, 2.5]]];

export const CD181_LIVERIES = {
  cd180: {
    title: "CD 180",
    source: "cd_180",
    early: true,
    number: runningNumber("180", "001"),
    numberSource: "photo-180-001.jpg (the preserved prototype)",
    palette: { darkGreen: c("#114f48"), paleGreen: c("#9ac79f"), slatUpper: c("#8db692", 0.6), slatLower: c("#185c53", 0.6), lining: c("#94402f"), roof: c("#2c6a60", 0.7), pantoLow: c("#d9b02c", 0.55), pantoTop: c("#d9b02c", 0.55) },
    side: PROTOTYPE,
    end: PROTOTYPE_END,
    windows: WINDOWS_EARLY,
    gutter: "lining", lining: "lining", foot: "darkGreen", waist: "darkGreen", plough: "darkGreen", edge: "white", frame: "silver", emblem: true,
  },
  cd181: {
    title: "CD 181",
    source: "cd_181",
    early: false,
    number: runningNumber("181", "105"),
    numberSource: "photo-181-105-side.jpg, in this livery",
    palette: { green: c("#1b5a2a"), cream: c("#f2edc0"), line: LINE },
    side: lined("green", "green", "cream"),
    end: lined("green", "green", "cream"),
    windows: WINDOWS_LATE,
    gutter: "green", lining: "", foot: "green", waist: "green", plough: "ploughPale", edge: "ploughPale", frame: "white", emblem: false,
  },
  cd181Okd: {
    title: "OKD 181",
    source: "cd_181-okd",
    early: false,
    number: runningNumber("181", "056"),
    numberSource: "illustrative, one of the class; OKD Doprava ran two ex-CD units from 1998",
    palette: { navy: c("#223363"), cream: c("#f2ea90"), blue: c("#4263c6"), grey: c("#555658", 0.7) },
    // the native drawing's: a grey foot, cream with a navy window band and door block, a blue waist round the cab ends
    side: [[FOOT, 1.4, "grey"], [1.4, EAVES, "cream"]],
    end: [[FOOT, 1.4, "grey"], [1.4, 1.6, "cream"], [1.6, 2.3, "blue"], [2.3, EAVES, "cream"]],
    fields: OKD_NAVY.map((ring) => ({ mat: "navy", ring })),
    windows: WINDOWS_LATE,
    gutter: "cream", lining: "", foot: "grey", waist: "blue", plough: "ploughGrey", edge: "ploughGrey", frame: "cream", emblem: false,
  },
  cd182: {
    title: "CD 182",
    source: "cd_182",
    early: false,
    number: runningNumber("182", "168"),
    numberSource: "photo-csd-182-168-5.jpg, in this livery",
    palette: { darkGreen: c("#0f5a44"), paleGreen: c("#a6bf97"), silver: c("#d9dcd8", 0.5), lining: c("#b9452c"), pantoLow: c("#33383a", 0.6), pantoTop: c("#33383a", 0.6) },
    side: TWO_GREENS,
    end: TWO_GREENS_END,
    windows: WINDOWS_LATE,
    gutter: "lining", lining: "lining", lines: RED_LINES, foot: "darkGreen", waist: "darkGreen", plough: "darkGreen", edge: "darkGreen", frame: "white", emblem: false,
  },
} as const satisfies Record<string, Livery>;

export const CD181_PARAMS: readonly ParamSpec[] = [{
  name: "livery",
  title: "Livery",
  default: "cd181",
  values: Object.entries(CD181_LIVERIES).map(([value, l]) => ({ value, title: l.title })),
}];
export const CD181_NUMBER = CD181_LIVERIES.cd181.number;

const PALETTE: Record<string, MaterialSpec> = {
  ...KIT_PALETTE,
  roof: c("#5f625d", 0.8), lampRim: { color: "#c2c7c7", metallic: 0.3, roughness: 0.4 }, plank: c("#8d8777", 0.85), white: c("#efeeea", 0.5), silver: { color: "#b9c0c1", metallic: 0.2, roughness: 0.4 },
  rim: { color: "#a9aeb0", metallic: 0.3, roughness: 0.4 }, rail: c("#e4e5e2", 0.45), rubber: c("#1c1d1f", 0.9), seam: c("#2b332e", 0.8), tread: c("#cbb04a", 0.6),
  louvre: c("#202324", 0.85), slat: c("#686c71", 0.6), plate: c("#b3222c"),
  underframe: c("#222425", 0.85), bogie: c("#34373a", 0.75), bogieDark: c("#222527", 0.85), boxLid: c("#6a6e6f", 0.65), leaf: c("#4d4f50", 0.7), spring: c("#56595b", 0.65),
  steel: c("#5b5856", 0.5), wheel: c("#3a3b3c", 0.8), bufferHead: c("#4a4d4e", 0.65), bufferDark: c("#2c2f31", 0.75), hoseRed: c("#a92c22", 0.6), ploughPale: c("#cfccc0", 0.7), ploughGrey: c("#5f6663", 0.7),
  lampHead: { color: "#a9b3aa", roughness: 0.2, lamp: { role: "head", lit: "#ffe9a0" } },
  lampRed: { color: "#b01a18", roughness: 0.25, lamp: { role: "tail" } },
  pantoLow: { color: "#74392f", metallic: 0.1, roughness: 0.6 }, pantoTop: { color: "#74392f", metallic: 0.1, roughness: 0.6 }, pantoBase: c("#4a3a35", 0.7), porcelain: c("#6d3a26", 0.4), cable: c("#b59a3a", 0.6),
};

/** The collectors: centre |x|, their insulators' half spread along and across, the base frame's height. */
export const PANTO = { x: 5.35, dx: 0.72, z: 0.62, y: 4.4 } as const;

/** A two-shed porcelain insulator. */
function porcelain(m: MeshBuilder, x: number, z: number, y0: number, y1: number, r: number): void {
  const h = y1 - y0;
  m.prism("porcelain", ngon(6, r * 0.5, 0, x, z), y0, y1, false);
  for (const f of [0.15, 0.55]) {
    m.loft("porcelain", ngon(6, r, 0, x, z), y0 + h * f, ngon(6, r * 0.5, 0, x, z), y0 + h * (f + 0.25), false);
    m.cap("porcelain", ngon(6, r, 0, x, z), y0 + h * f, false);
  }
}

/** The diamond collector: broad lower and thin upper arms under two strips, `lift` from folded (0) to raised (1). */
function pantographAt(m: MeshBuilder, xc: number, foot: number, lift: number): void {
  const { dx, z: Z, y: B } = PANTO, A = 0.22, ARM = 1.22;
  const hgt = 0.16 + (RAIL_COLLECTOR_TOP - 0.05 - B - 0.16) * lift;
  const w = A + Math.sqrt(ARM * ARM - (hgt / 2) * (hgt / 2) - 0.01), top = B + hgt;
  m.scope("insulators", () => { for (const d of [-dx, dx]) for (const z of [-Z, Z]) porcelain(m, xc + d, z, foot, B - 0.05, 0.085); });
  m.scope("base", () => {
    for (const z of [-Z, Z]) block(m, "pantoBase", xc - dx - 0.12, xc + dx + 0.12, B - 0.055, B + 0.02, z - 0.03, z + 0.03);
    for (const k of [-1, 1]) {
      m.rod("pantoLow", [xc + k * A, B, -Z], [xc + k * A, B, Z], 0.045, 6);
      m.rod("pantoBase", [xc + k * dx, B - 0.02, -Z], [xc + k * dx, B - 0.02, Z], 0.025, 5);
      m.rod("spring", [xc + k * 0.27, B, k * 0.28], [xc + k * 0.7, B, k * 0.28], 0.045, 6);
    }
  });
  m.scope("arms", () => {
    for (const k of [-1, 1]) for (const s of [-1, 1]) {
      m.rod("pantoLow", [xc + k * A, B, s * 0.56], [xc + k * w, B + hgt / 2, s * 0.6], 0.034, 5, false);
      m.rod("pantoTop", [xc + k * w, B + hgt / 2, s * 0.6], [xc + k * A, top, s * 0.46], 0.02, 5, false);
    }
  });
  m.scope("cross tubes", () => {
    for (const k of [-1, 1]) {
      m.rod("pantoTop", [xc + k * w, B + hgt / 2, -0.63], [xc + k * w, B + hgt / 2, 0.63], 0.02, 5);
      m.rod("pantoTop", [xc + k * A, top, -0.5], [xc + k * A, top, 0.5], 0.02, 5);
      m.rod("pantoTop", [xc + k * w, B + hgt / 2, -0.58], [xc + k * A, top, 0.44], 0.011, 4, false);
    }
  });
  m.scope("head", () => {
    for (const d of [-A, A]) {
      block(m, "carbon", xc + d - 0.03, xc + d + 0.03, top, top + 0.05, -0.6, 0.6);
      for (const s of [-1, 1]) {
        const P = (y: number, z: number): Vec3 => [xc + d, top + y, s * z];
        m.rod("pantoTop", P(0.025, 0.59), P(0.0, 0.75), 0.018, 4, false);
        m.rod("pantoTop", P(0.0, 0.75), P(-0.08, 0.88), 0.018, 4, false);
        m.rod("pantoTop", P(-0.08, 0.88), P(-0.19, 0.93), 0.018, 4);
      }
    }
  });
}

/** Tapering cover on the roof, its top planked. */
function cover(m: MeshBuilder, x0: number, x1: number, w0: number, w1: number, y0: number, y1: number, top: string): void {
  const ring = (d: number, w: number): Ring => [[x0 + d, -w], [x0 + d, w], [x1 - d, w], [x1 - d, -w]];
  m.loft("roof", ring(0, w0), y0, ring(0.04, w1), y1, false);
  m.cap(top, ring(0.04, w1), y1);
}

function roofEquipment(m: MeshBuilder, look: CabLook): void {
  const foot = look.early ? CROWN : 4.24;
  m.scope("pantographs", () => {
    m.scope("rear pantograph", () => liftable(m, "pantograph", (mm, lift) => pantographAt(mm, -PANTO.x, foot, lift)));
    m.scope("front pantograph", () => pantographAt(m, PANTO.x, foot, 0));
  });
  if (look.early) m.scope("covers", () => { cover(m, -3.4, 3.4, 0.52, 0.46, 3.98, 4.2, "roof"); });
  else m.scope("covers", () => {
    // the resistors' long cover, planked; the lower ones the collectors stand on, louvred along their sides
    cover(m, -3.3, 3.3, 0.94, 0.9, 3.9, 4.28, "plank");
    m.scope("planks", () => surfaceDecal(m, "seam", (x, z, d) => [x, 4.28 + d, z], [0, 1, 0], [-2.4, -1.6, -0.8, 0, 0.8, 1.6, 2.4].map((x) => rect(x - 0.012, -0.88, x + 0.012, 0.88)), 0.004));
    for (const e of [-1, 1]) {
      const [a, b] = e > 0 ? [3.34, 6.5] : [-6.5, -3.34];
      cover(m, a, b, 0.84, 0.82, 3.92, 4.24, "plank");
      m.scope("side louvres", () => { for (const s of [-1, 1]) surfaceDecal(m, "louvre", (x, y, d) => [x, y, s * (0.841 - (y - 3.92) * 0.0625 + d)], [0, 0, s], [0, 1, 2, 3].map((i) => rect(a + 0.14 + i * 0.75, 4.1, a + 0.77 + i * 0.75, 4.18)), 0.004); });
    }
  });
  // the high voltage line along one edge, from collector to collector, on small insulators
  m.scope("high voltage line", () => {
    const z = look.early ? -0.36 : -0.72, y0 = look.early ? 4.2 : 4.28, y = y0 + 0.15, x = PANTO.x - PANTO.dx;
    for (const px of [-2.7, -0.9, 0.9, 2.7]) porcelain(m, px, z, y0, y, 0.06);
    m.rod("cable", [-3.1, y, z], [3.1, y, z], 0.02, 5);
    for (const e of [-1, 1]) m.rod("cable", [e * 3.1, y, z], [e * x, PANTO.y - 0.01, -PANTO.z], 0.018, 5);
    // the breaker's group of insulators beside it
    for (const px of [0.1, 0.5]) porcelain(m, px, z + 0.3, y0, y0 + 0.26, 0.09);
    m.rod("pantoBase", [0.0, y0 + 0.28, z + 0.3], [0.62, y0 + 0.28, z + 0.3], 0.05, 6);
    m.rod("cable", [0.1, y0 + 0.28, z + 0.3], [-0.2, y, z], 0.014, 4);
  });
  if (look.early) m.scope("railings", () => {
    for (const s of [-1, 1]) {
      m.rod("rail", [-3.2, 4.16, s * 0.86], [3.2, 4.16, s * 0.86], 0.014, 4);
      for (const x of [-3.2, -1.6, 0, 1.6, 3.2]) m.rod("rail", [x, 3.98, s * 0.86], [x, 4.16, s * 0.86], 0.014, 4);
    }
  });
  m.scope("horns", () => {
    for (const e of [-1, 1]) for (const z of [-0.12, 0.12]) {
      const [a, b] = [ngon(6, 0.018, 0, z, 4.2), ngon(6, 0.055, 0, z, 4.2)];
      if (e > 0) m.sweep("rim", "x", a, 7.1, b, 7.4); else m.sweep("rim", "x", b, -7.4, a, -7.1);
      block(m, "roof", e * 7.16 - 0.025, e * 7.16 + 0.025, CROWN - 0.01, 4.2, z - 0.025, z + 0.025);
    }
  });
}

const look = (params?: ParamValues): Livery => CD181_LIVERIES[resolveParams(CD181_PARAMS, params).livery as keyof typeof CD181_LIVERIES];

/** The CD 180 / 181 / 182 in one of its liveries; the default is the cream and green 181 105. */
export function cd181(params?: ParamValues): MeshBuilder {
  const l = look(params);
  const m = new MeshBuilder({ ...PALETTE, ...l.palette });
  m.scope("body", () => {
    cd181Body(m, l);
    cd181Under(m, l);
  });
  m.scope("bogies", () => cd181Bogies(m));
  m.scope("roof equipment", () => roofEquipment(m, l));
  return m;
}

/** The same locomotive for distant views (docs/models/lod.md): its bands, screens and window row, the roof's covers, two bogies. */
export function cd181Lod(params?: ParamValues): MeshBuilder {
  const l = look(params), tip = l.early ? TIP.early : TIP.late;
  // the thin lining is left out, its height given to the next band
  const bands = (q: readonly Band[]): Band[] => {
    const b = q.filter((v) => v[1] - v[0] > 0.05);
    const out: Band[] = b.map((v, i): Band => [i === 0 ? v[0] : b[i - 1]![1], v[1], v[2]]);
    return [...out, [EAVES, CROWN, "roof"]];
  };
  return locoLod({
    palette: { ...PALETTE, ...l.palette },
    shells: [{
      y0: FOOT, hw: [[FOOT, HALF], [EAVES, HALF], [CROWN, 0.7]],
      tip: [[FOOT, tip], [2.4, tip - 0.08], [EAVES, tip - 0.17], [CROWN, tip - 0.95]],
      setback: [[FOOT, 0.45], [CROWN, 0.35]],
      side: bands(l.side), end: bands(l.end), roof: "roof",
      endWindows: [{ u: [-SCREEN.lat[1], SCREEN.lat[1]], y: l.early ? PANORAMA.pane : [2.66, 3.32], mat: "lodGlass" }],
      sideWindows: [{ u: [-6.3, 6.3], y: [2.62, 3.35], mat: "lodGlass" }],
    }],
    boxes: [
      { name: "roof cover", mat: "roof", x: l.early ? [-3.4, 3.4] : [-6.5, 6.5], y: [4.0, 4.24], w: l.early ? 0.5 : 0.84, optional: 10 },
      { name: "underframe", mat: "bogieDark", x: [-8.8, 8.8], y: [0.25, FOOT], w: 1.1, optional: 20 },
    ],
    gear: [-1, 1].map((e) => ({ xc: e * PIVOT, half: 3.0, top: 0.95 })),
  });
}
