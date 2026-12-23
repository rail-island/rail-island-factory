// The DB class E 10 (from 1968 class 110), the Bo'Bo' 15 kV 16.7 Hz express locomotive of the
// Einheitselektrolokomotiven programme, built 1956-1969: the series E 10.1 in its early box shape, the "Kasten"
// (E 10 101-287), not the later one with the creased front ("Buegelfalte", from E 10 288). One design with a `livery`
// parameter: the steel blue it was delivered in, the orient red of 1987 with its white bib and the traffic red of 1997,
// each with its own lamps, ventilators and gutters. Built from photographs (assets/db-e10/SOURCES.md): the body in
// dbE10Body.ts, what it stands on in dbE10Under.ts; this file holds the liveries, the roof and the distant model.
//
// Figures from de.wikipedia (DB-Baureihe E 10): 16.49 m over the buffers, 3.04 m wide (over the handrails), 7.9 m between
// the pivots, 3.4 m bogie wheelbase, 1.25 m wheels, 86 t, 3,620 kW, 150 km/h; two DBS 54 diamond pantographs.

import { MeshBuilder, ngon, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { runningNumber } from "./cd163.ts";
import { block } from "./vehicleParts.ts";
import { KIT_PALETTE, c, rect, surfaceDecal, type Place } from "./czElectricKit.ts";
import { RAIL_COLLECTOR_TOP } from "./collector.ts";
import { liftable } from "./liftable.ts";
import { BAY_EDGES, BAY_Y, BODY_PALETTE, CROWN, EAVES, FOOT, HALF, LOW, SCREEN, TIP, dbE10Body, type E10Look } from "./dbE10Body.ts";
import { BUFFERS, HALF_BASE, PIVOT, UNDER_PALETTE, dbE10Bogies, dbE10Under } from "./dbE10Under.ts";
import { locoLod } from "./lodLocos.ts";
export { BUFFERS };

interface Livery {
  title: string;
  number: string;
  /** The photograph (assets/db-e10) the livery and the number are read from. */
  numberSource: string;
  palette: Record<string, MaterialSpec>;
  look: Omit<E10Look, "number">;
}

const RED_LAMPS = { gutter: "bows", rails: false, lamps: "pair", vents: "mesh", rim: "silver" } as const;

export const DBE10_LIVERIES = {
  stahlblau: {
    title: "Steel blue",
    number: runningNumber("110", "145"),
    numberSource: "photo-110-145-0-essen-hbf.jpg",
    // RAL 5011 above the light waist strip, black below it; the roof bleached grey-blue
    palette: {
      blue: c("#22335a", 0.42), trim: c("#2b3f66", 0.5), trimDark: c("#141f36", 0.6), black: c("#1c1d1f", 0.6), strip: c("#d9d6c2", 0.5), white: c("#e9e8e0", 0.5), roof: c("#5b6674", 0.7), hood: c("#5d6670", 0.75),
      slat: c("#c3c2bb", 0.5), louvreDark: c("#33383f", 0.8), edgeLine: c("#4a4d4f", 0.6), pantograph: c("#8a3833", 0.6), drumBlue: c("#1b2843", 0.5), rimDark: c("#6b7274", 0.45),
    },
    look: {
      bands: [[LOW, 1.657, "black"], [1.657, 1.73, "strip"], [1.73, EAVES, "blue"], [EAVES, CROWN, "roof"]],
      roof: "roof", trim: "trim", gutter: "straight", rails: true, lamps: "single", vents: "louvres", drum: "drumBlue", rim: "rimDark",
      sideBadge: { w: 0.4, h: 0.29, y: 2.29, edge: "strip", frame: "black", field: "black", ink: "strip" },
      ink: "white", frontNumber: { z: -0.04, y: 1.425, h: 0.125 }, sideNumber: { y: 1.42, h: 0.11 }, digit: { x: 6.72, y: 2.4 },
    },
  },
  orientrot: {
    title: "Orient red",
    number: runningNumber("110", "228"),
    numberSource: "illustrative, a Kasten unit (110 101-287)",
    // photo-110-459: red to the foot of the body and over the roof, the white bib under the windscreens
    palette: {
      red: c("#b5282b", 0.42), redDark: c("#771a1c", 0.6), white: c("#ece7d6", 0.5), beam: c("#37383a", 0.75), hood: c("#93302f", 0.65),
      ventFrame: c("#5b5f62", 0.6), mesh: c("#9d9580", 0.7), meshRib: c("#827b69", 0.7), edgeLine: c("#c9a9a4", 0.5), pantograph: c("#93302f", 0.6),
    },
    look: {
      ...RED_LAMPS,
      bands: [[LOW, CROWN, "red"]],
      roof: "red", trim: "redDark", drum: "red", front: "bib", beam: "beam",
      sideBadge: { w: 0.42, h: 0.31, y: 2.12, frame: "white", field: "red", ink: "white" },
      ink: "white", frontNumber: { z: 0, y: 1.545, h: 0.13 }, sideNumber: { y: 1.31, h: 0.13 }, digit: { x: 6.44, y: 1.33 },
    },
  },
  verkehrsrot: {
    title: "Traffic red",
    number: runningNumber("110", "166"),
    numberSource: "photo-br-110-110-166-2080401004.jpg",
    // photo-br-110-110-166: grey below 1.46 m and behind the ventilators, red above and over the roof; the white field between the lamps
    palette: {
      red: c("#d3211b", 0.42), redDark: c("#9c1713", 0.6), grey: c("#74777a", 0.55), white: c("#efece0", 0.5), beam: c("#45443f", 0.8), hood: c("#6d706d", 0.75),
      ventFrame: c("#666a6b", 0.6), mesh: c("#857a63", 0.7), meshRib: c("#6c634f", 0.7), edgeLine: c("#a3a6a6", 0.5), pantograph: c("#46423e", 0.65),
    },
    look: {
      ...RED_LAMPS,
      bands: [[LOW, 1.457, "grey"], [1.457, CROWN, "red"]],
      roof: "red", trim: "redDark", drum: "red", windowBand: "grey", front: "field", beam: "beam",
      frontBadge: { w: 0.43, h: 0.315, y: 1.968, edge: "white", frame: "red", field: "white", ink: "red" },
      sideBadge: { w: 0.46, h: 0.34, y: 2.1, edge: "white", frame: "red", field: "white", ink: "red" },
      ink: "white", frontNumber: { z: 0.03, y: 1.572, h: 0.13 }, sideNumber: { y: 1.305, h: 0.13 }, digit: { x: 6.44, y: 1.3 },
    },
  },
} as const satisfies Record<string, Livery>;

export const DBE10_PARAMS: readonly ParamSpec[] = [{
  name: "livery",
  title: "Livery",
  default: "stahlblau",
  values: Object.entries(DBE10_LIVERIES).map(([value, l]) => ({ value, title: l.title })),
}];

const paletteOf = (l: Livery): Record<string, MaterialSpec> => ({
  ...KIT_PALETTE, ...BODY_PALETTE, ...UNDER_PALETTE,
  steel: c("#6a6e6f", 0.45), wheel: c("#393a3b", 0.75), porcelain: c("#33251f", 0.4), roofDark: c("#26292b", 0.8), pantoLight: c("#5d6163", 0.55),
  ...l.palette,
});

// ---------------------------------------------------------------------------
// The roof (photo-110-169 from the right, photo-110-145-0 and photo-110-285-4 from the left)

/** The collectors: centre |x|, their insulators' half spread along and across, the base frame's height. */
export const PANTO = { x: 4.8, dx: 0.74, z: 0.8, y: 4.14 } as const;

/** A post insulator with `k` broad sheds. */
function porcelain(m: MeshBuilder, x: number, z: number, y0: number, y1: number, r: number, k: number): void {
  m.prism("hood", ngon(6, r * 0.75, 0, x, z), y0 - 0.06, y0 + 0.03);
  m.prism("porcelain", ngon(6, r * 0.5, 0, x, z), y0 + 0.03, y1);
  const p = (y1 - y0 - 0.05) / k;
  for (let i = 0; i < k; i++) {
    const y = y0 + 0.04 + i * p;
    m.loft("porcelain", ngon(8, r, 0, x, z), y, ngon(8, r * 0.52, 0, x, z), y + p * 0.55, false);
    m.cap("porcelain", ngon(8, r, 0, x, z), y, false);
  }
}

/** The DBS 54: a wide diamond of heavy lower and thin upper arms braced across, `lift` from folded (0) to raised (1). */
function pantographAt(m: MeshBuilder, xc: number, lift: number): void {
  const { dx, z: Z, y: B } = PANTO, A = 0.24, ARM = 1.42;
  const hgt = 0.2 + (RAIL_COLLECTOR_TOP - 0.05 - B - 0.2) * lift;
  const top = B + hgt, foot = B + 0.03, rise = (top - 0.02 - foot) / 2, w = A + Math.sqrt(ARM * ARM - rise * rise), knee = foot + rise;
  m.scope("insulators", () => { for (const d of [-dx, dx]) for (const z of [-Z, Z]) porcelain(m, xc + d, z, 3.83, B - 0.04, 0.115, 2); });
  m.scope("base", () => {
    for (const z of [-Z, Z]) block(m, "pantograph", xc - dx - 0.08, xc + dx + 0.08, B - 0.04, B + 0.02, z - 0.035, z + 0.035);
    for (const k of [-1, 1]) {
      block(m, "pantograph", xc + k * dx - 0.03, xc + k * dx + 0.03, B - 0.035, B + 0.015, -Z + 0.035, Z - 0.035);
      m.rod("pantograph", [xc + k * A, B + 0.03, -Z], [xc + k * A, B + 0.03, Z], 0.045, 5);
    }
    // the raising springs lying between the shafts, and the drive
    for (const z of [-0.22, 0.22]) m.rod("roofDark", [xc - 0.55, B + 0.03, z], [xc + 0.55, B + 0.03, z], 0.05, 6);
    m.prism("porcelain", ngon(8, 0.09, 0, xc, 0), CROWN - 0.01, B - 0.02);
  });
  m.scope("arms", () => {
    for (const k of [-1, 1])
      for (const s of [-1, 1]) {
        m.rod("pantograph", [xc + k * A, B + 0.03, s * 0.62], [xc + k * w, knee, s * 0.56], 0.036, 5, false);
        m.rod("pantoLight", [xc + k * w, knee, s * 0.56], [xc + k * A, top - 0.02, s * 0.5], 0.019, 4, false);
      }
  });
  // the tubes joining each pair of arms at the knees and under the strips, one brace across each upper pair
  m.scope("cross tubes", () => {
    for (const k of [-1, 1]) {
      m.rod("pantograph", [xc + k * w, knee, -0.6], [xc + k * w, knee, 0.6], 0.024, 4);
      m.rod("pantoLight", [xc + k * w, knee, k * 0.56], [xc + k * A, top - 0.02, -k * 0.5], 0.012, 4, false);
      m.rod("pantoLight", [xc + k * A, top - 0.02, -0.55], [xc + k * A, top - 0.02, 0.55], 0.018, 4);
    }
  });
  m.scope("head", () => {
    for (const d of [-0.2, 0.2]) {
      block(m, "carbon", xc + d - 0.025, xc + d + 0.025, top, top + 0.05, -0.6, 0.6);
      for (const s of [-1, 1]) {
        const pts: Vec3[] = ([[0.024, 0.59], [0.01, 0.74], [-0.05, 0.87], [-0.15, 0.95]] as Array<[number, number]>).map(([y, z]): Vec3 => [xc + d, top + y, s * z]);
        for (let i = 1; i < 4; i++) m.rod("roofDark", pts[i - 1]!, pts[i]!, 0.016, 4, false);
      }
    }
    for (const s of [-1, 1]) m.rod("roofDark", [xc - 0.2, top - 0.05, s * 0.87], [xc + 0.2, top - 0.05, s * 0.87], 0.012, 4, false);
  });
}

/** The hood over the machine room, z from its foot in to its crown on side s. */
const HOOD = { y: [3.76, 4.37], foot: 0.95, head: 0.55, x: [-3.4, 3.5], cut: 1.45 } as const;

function hood(m: MeshBuilder): void {
  const [y0, y1] = HOOD.y, lean = (HOOD.foot - HOOD.head) / (y1 - y0);
  // the long part, and the shorter one over the right half beside the main switch
  m.loft("hood", [[HOOD.cut, HOOD.foot], [HOOD.cut, -HOOD.foot], [HOOD.x[0], -HOOD.foot], [HOOD.x[0], HOOD.foot]], y0, [[0.9, HOOD.head], [0.9, -HOOD.head], [-2.45, -HOOD.head], [-2.45, HOOD.head]], y1);
  m.loft("hood", [[HOOD.x[1], HOOD.foot], [HOOD.x[1], -0.02], [0.8, -0.02], [0.8, HOOD.foot]], y0, [[2.45, HOOD.head - 0.004], [2.45, 0.06], [0.8, 0.06], [0.8, HOOD.head - 0.004]], y1 - 0.004);
  /** One louvred field leaning with the flank, six blades over a dark field. */
  const louvre = (s: number, a: number, b: number): void => {
    const at: Place = (x, y, d) => [x, y + d * lean, s * (HOOD.foot - lean * (y - y0) + d)], n: Vec3 = [0, lean, s];
    const lo = y0 + 0.13, hi = y1 - 0.03;
    surfaceDecal(m, "roofDark", at, n, [rect(a, lo, b, hi)], 0.004);
    const ribs: Ring[] = [];
    for (let i = 0; i < 6; i++) { const y = lo + 0.03 + i * 0.06; ribs.push(rect(a, y, b, y + 0.022)); }
    surfaceDecal(m, "hood", at, n, ribs, 0.012);
  };
  m.scope("louvres", () => {
    louvre(1, 1.3, 2.45);
    for (const s of [-1, 1]) louvre(s, -2.4, -1.2);
  });
  // the clamps along its foot
  m.scope("clamps", () => {
    for (const s of [-1, 1]) {
      const q: Ring[] = [];
      for (let i = 0; i < (s > 0 ? 17 : 12); i++) q.push(rect(-3.1 + i * 0.4, 3.84, -3.04 + i * 0.4, 3.89));
      surfaceDecal(m, "roofDark", (x, y, d) => [x, y + d * lean, s * (HOOD.foot - lean * (y - y0) + d)], [0, lean, s], q, 0.012);
    }
  });
}

function roofEquipment(m: MeshBuilder, trim: string): void {
  m.scope("pantographs", () => {
    m.scope("rear pantograph", () => liftable(m, "pantograph", (mm, lift) => pantographAt(mm, -PANTO.x, lift)));
    m.scope("front pantograph", () => pantographAt(m, PANTO.x, 0));
  });
  m.scope("hood", () => hood(m));
  // the main switch in the hood's corner: a row of ribbed posts under its busbar
  m.scope("main switch", () => {
    block(m, "roofDark", 1.6, 3.35, 3.8, 3.86, -0.78, -0.34);
    for (const [x, y] of [[3.1, 4.12], [2.6, 4.16], [2.15, 4.16]] as Array<[number, number]>) porcelain(m, x, -0.56, 3.87, y, 0.085, 3);
    porcelain(m, 1.72, -0.56, 3.87, 4.28, 0.11, 3);
    const pts: Vec3[] = [[4.0, 4.14, -0.8], [3.1, 4.15, -0.56], [2.15, 4.19, -0.56], [1.72, 4.3, -0.56]];
    for (let i = 1; i < pts.length; i++) m.rod("pantograph", pts[i - 1]!, pts[i]!, 0.018, 4);
  });
  // the line along the hood to the rear collector
  m.scope("high voltage line", () => {
    for (const x of [0.5, -2.0]) porcelain(m, x, -0.2, 4.36, 4.52, 0.075, 2);
    const pts: Vec3[] = [[1.72, 4.3, -0.56], [0.5, 4.53, -0.2], [-2.0, 4.53, -0.2], [-4.02, 4.15, -0.5]];
    for (let i = 1; i < pts.length; i++) m.rod("pantograph", pts[i - 1]!, pts[i]!, 0.016, 4);
  });
  for (const e of [1, -1]) {
    // the horn's drum lying behind the roof lamp, open ahead
    m.scope(e > 0 ? "front horn" : "rear horn", () => {
      const z = -e * 0.34, y = 3.965, q = ngon(10, 0.105, 0, z, y);
      const [a, b] = e > 0 ? [6.36, 6.98] : [-6.98, -6.36];
      m.sweep("hood", "x", q, a, q, b);
      surfaceDecal(m, "roofDark", (u, v, d) => [e * (6.98 + d), v, u], [e, 0, 0], [ngon(10, 0.085, 0, z, y)], 0.004);
      surfaceDecal(m, "pantoLight", (u, v, d) => [e * (6.98 + d), v, u], [e, 0, 0], [ngon(8, 0.045, 0, z, y)], 0.008);
      block(m, "hood", ...(e > 0 ? [6.45, 6.85] : [-6.85, -6.45]) as [number, number], 3.76, 3.88, z - 0.05, z + 0.05);
    });
    // the whistle on its pipe at the other side of the lamp
    m.scope(e > 0 ? "front whistle" : "rear whistle", () => {
      const x = e * 7.12, z = e * 0.62;
      m.prism(trim, ngon(6, 0.016, 0, x, z), 3.7, 3.9);
      m.prism(trim, ngon(6, 0.03, 0, x, z), 3.83, 3.92);
    });
  }
}

/** The DB E 10.1 in one of its liveries; the default is the steel blue 110 145-0. */
export function dbE10(params?: ParamValues): MeshBuilder {
  const l: Livery = DBE10_LIVERIES[resolveParams(DBE10_PARAMS, params).livery as keyof typeof DBE10_LIVERIES];
  const m = new MeshBuilder(paletteOf(l));
  m.scope("body", () => {
    dbE10Body(m, { ...l.look, number: l.number });
    dbE10Under(m);
  });
  m.scope("bogies", () => dbE10Bogies(m));
  m.scope("roof equipment", () => roofEquipment(m, l.look.trim));
  return m;
}

/** The same locomotive for distant views (docs/models/lod.md): the blunt box with its low screens, the livery's bands, the ventilators' row. */
export function dbE10Lod(params?: ParamValues): MeshBuilder {
  const l: Livery = DBE10_LIVERIES[resolveParams(DBE10_PARAMS, params).livery as keyof typeof DBE10_LIVERIES];
  const bands = l.look.bands.map(([a, b, mat]) => [Math.max(a, FOOT), b, mat] as const);
  const X = BAY_EDGES[0], w = BAY_EDGES[6], vent = l.look.vents === "louvres" ? "slat" : "mesh";
  return locoLod({
    palette: paletteOf(l),
    shells: [{
      y0: FOOT, hw: [[FOOT, HALF], [EAVES, HALF], [CROWN, 0.9]],
      tip: [[FOOT, TIP - 0.03], [2.4, TIP - 0.08], [EAVES, TIP - 0.3], [CROWN, TIP - 0.75]],
      setback: [[FOOT, 0.42], [EAVES, 0.34], [CROWN, 0.25]],
      side: bands,
      end: bands,
      roof: l.look.roof,
      endWindows: [{ u: [-SCREEN.foot[1], SCREEN.foot[1]], y: SCREEN.y, mat: "lodGlass" }],
      sideWindows: [
        { u: [w, X], y: BAY_Y, mat: vent, mirror: true },
        { u: [-w, w], y: BAY_Y, mat: "lodGlass" },
      ],
    }],
    boxes: [{ name: "hood", mat: "hood", x: [-3.2, 2.6], y: [CROWN, HOOD.y[1]], w: [0.8, 0.46], optional: 10 }],
    gear: [-1, 1].map((e) => ({ xc: e * PIVOT, half: HALF_BASE + 0.6, top: FOOT })),
  });
}
