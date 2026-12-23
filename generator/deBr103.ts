// The DB class 103 express electric locomotive (proc-vehicle-db-103): the
// production batch with the longer cabs, 103 216 - 245, 20.2 m over the buffers,
// drawn from photographs with fitted cameras (assets/db-103/SOURCES.md;
// docs/models/germany-trains.md). The body is in deBr103Body.ts, what it stands
// on in deBr103Under.ts; this file holds the liveries, the roof's equipment and
// the distant model. Each livery is one photographed locomotive:
//
// - tee: 103 237-4 as delivered, beige over purple red, the stripe round the
//   nose, the dark grey skirt with buffer fairings and the curved apron;
// - orientRed: 103 228-3, all red with the light panel under the windscreen;
// - trafficRed: 103 233-3, the grey skirt and the white band across the nose.

import { MeshBuilder, ngon, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { KIT_PALETTE, c, singleArm, surfaceDecal, type Place } from "./czElectricKit.ts";
import { enumParam } from "./emuParts.ts";
import { block, side } from "./vehicleParts.ts";
import { locoLod } from "./lodLocos.ts";
import { BODY_PALETTE, BAYS, CROWN, FOOT, LINE, LOUVRE_ROWS, PROFILE, SCREEN, SECTION, TIP, WAIST, br103Body, type Br103Look } from "./deBr103Body.ts";
import { HALF_BASE, PIVOT, UNDER_PALETTE, br103Under } from "./deBr103Under.ts";

interface Livery {
  title: string;
  palette: Record<string, MaterialSpec>;
  look: Br103Look;
}

const FRONT = { y: 2.215, w: 0.554, h: 0.39 }, SIDE = { y: 1.495, w: 0.42, h: 0.43 };
/** The pantographs, their base frames and the roof line: red oxide until the traffic red years. */
const RED_ARM: MaterialSpec = { color: "#7d2f29", metallic: 0.1, roughness: 0.65 };
const DARK_ARM: MaterialSpec = { color: "#3b3a3b", metallic: 0.1, roughness: 0.65 };

export const BR103_LIVERIES: Record<string, Livery> = {
  tee: {
    title: "TEE",
    palette: { beige: c("#dfd1a6", 0.45), red: c("#7f1d2b", 0.45), skirt: c("#3f4449", 0.6), logo: c("#16181c", 0.5), silver: c("#dfe2e3", 0.4), plate: c("#7f1d2b"), plateRim: c("#5c1520"), arm: RED_ARM },
    look: {
      number: "103 237-4", skirt: "skirt", line: "beige", lower: "red", upper: "beige", front: "stripe", aprons: true,
      frontEmblem: { rim: "logo", ring: "silver", field: "logo", text: "silver", ...FRONT },
      sideEmblem: { rim: "red", ring: "beige", field: "red", text: "beige", ...SIDE, outline: true },
    },
  },
  orientRed: {
    title: "Orient red",
    palette: {
      red: c("#c4281f", 0.45), panel: c("#dcdeda", 0.5), plate: c("#c4281f"), plateRim: c("#8f1c17"), arm: RED_ARM,
      slat: c("#4a4d50", 0.7), mesh: c("#26282a", 0.8), louvreFrame: c("#3b3d40", 0.7), recess: c("#9a1f18", 0.7), seamRed: c("#8a1b15", 0.7),
    },
    look: {
      number: "103 228-3", skirt: "red", line: "red", lower: "red", upper: "red", front: "panel", aprons: false,
      frontEmblem: { rim: "red", ring: "panel", field: "panel", text: "red", y: 2.225, w: 0.42, h: 0.305, thin: true },
      sideEmblem: { rim: "white", ring: "red", field: "red", text: "white", ...SIDE, w: 0.44, h: 0.31, thin: true },
    },
  },
  trafficRed: {
    title: "Traffic red",
    palette: {
      red: c("#c5201c", 0.45), skirt: c("#5d6164", 0.6), plate: c("#c5201c"), plateRim: c("#97110f"), arm: DARK_ARM,
      slat: c("#85827c", 0.6), mesh: c("#66635f", 0.8), louvreFrame: c("#4d4b48", 0.7), recess: c("#a31512", 0.7), seamRed: c("#8f1210", 0.7),
    },
    look: {
      number: "103 233-3", skirt: "skirt", line: "red", lower: "red", upper: "red", front: "band", aprons: false,
      frontEmblem: { rim: "red", ring: "white", field: "white", text: "red", y: 2.145, w: 0.46, h: 0.335, thin: true },
      sideEmblem: { rim: "red", ring: "white", field: "white", text: "red", ...SIDE, w: 0.46, h: 0.33, thin: true },
    },
  },
};

export const BR103_PARAMS: ParamSpec[] = [enumParam("livery", "Livery", Object.fromEntries(Object.entries(BR103_LIVERIES).map(([k, v]) => [k, v.title])))];
const liveryOf = (v?: ParamValues): Livery => BR103_LIVERIES[resolveParams(BR103_PARAMS, v).livery!]!;

const paletteOf = (l: Livery): Record<string, MaterialSpec> => ({
  ...KIT_PALETTE, ...BODY_PALETTE, ...UNDER_PALETTE,
  hood: c("#4d555d", 0.7), hoodPanel: c("#5f686f", 0.65), hoodEdge: c("#33383d", 0.8), insulator: c("#33211f", 0.45), cap: c("#7d2f29", 0.6), copper: c("#5c3530", 0.6), louvreFrame: { color: "#c3c6c7", metallic: 0.25, roughness: 0.45 },
  ...l.palette,
});

// ---------------------------------------------------------------------------
// The roof

/** The grey hood over the machine room: its foot and top along x (the front slope is the longer), half widths, heights. */
export const HOOD = { foot: [-2.75, 3.85], top: [-2.35, 2.72], w: [1.02, 0.74], y: [3.79, 4.2] } as const;

function hood(m: MeshBuilder): void {
  const [y0, y1] = HOOD.y, [w0, w1] = HOOD.w;
  const ring = (x: readonly [number, number], w: number): Ring => [[x[1], w], [x[1], -w], [x[0], -w], [x[0], w]];
  m.scope("walls", () => m.loft("hood", ring(HOOD.foot, w0), y0, ring(HOOD.top, w1), y1));
  const lean = (w0 - w1) / (y1 - y0), q = 1 / Math.hypot(1, lean);
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right panels" : "left panels", () => {
      const at: Place = (x, y, d) => [x, y + d * lean * q, s * (w0 - lean * (y - y0) + d * q)];
      for (let i = 0; i < 5; i++) {
        // rounded, leaning forward with the hood's end
        const x0 = -2.27 + i * 0.99, x1 = x0 + 0.9, k = 0.12, ya = 3.875, yb = 4.155;
        const p = (g: number): Ring => ([[x0 + g, ya + g + 0.05], [x0 + g + 0.05, ya + g], [x1 - g - 0.14, ya + g], [x1 - g - k + 0.05, ya + g + 0.06], [x1 - g, yb - g - 0.06], [x1 - g - 0.05, yb - g], [x0 + g + 0.16, yb - g], [x0 + g + 0.08, yb - g - 0.05]] as Ring);
        surfaceDecal(m, "hoodEdge", at, [0, lean, s], [p(0)], 0.006);
        surfaceDecal(m, "hoodPanel", at, [0, lean, s], [p(0.022)], 0.011);
      }
    });
}

/** A ribbed insulator with a red cap, from the roof to y1. */
function post(m: MeshBuilder, x: number, z: number, y0: number, y1: number, r = 0.1): void {
  const h = y1 - y0 - 0.05;
  m.prism("insulator", ngon(4, r * 0.55, 0, x, z), y0, y1 - 0.05, false);
  for (const f of [0.35, 0.8]) m.loft("insulator", ngon(6, r * 0.6, 0, x, z), y0 + h * f - 0.04, ngon(6, r, 0, x, z), y0 + h * f + 0.02);
  m.prism("cap", ngon(5, r * 0.65, 0, x, z), y1 - 0.05, y1);
}

function roofEquipment(m: MeshBuilder): void {
  const base = CROWN + 0.26, P = 6.3;
  m.scope("hood", () => hood(m));
  m.scope("pantographs", () => {
    for (const e of [-1, 1]) {
      // the knee toward the cab, the head over the inner end of the base
      m.scope(e > 0 ? "front pantograph" : "rear pantograph", () => singleArm(m, { xc: e * P, roofY: CROWN, baseY: base, h: -e, raised: e < 0, lower: 1.72, upper: 2.05, armMat: "arm", ownInsulators: true }));
      m.scope("insulators", () => { for (const [x, w] of [[P - 0.55, 0.45], [P + 0.55, 0.74]] as Array<[number, number]>) for (const z of [-w, w]) post(m, e * x, z, CROWN - 0.06, base + 0.002); });
      m.scope("base frame", () => { block(m, "arm", e * (P + 0.55) - 0.045, e * (P + 0.55) + 0.045, base + 0.001, base + 0.054, -0.8, 0.8); for (const s of [-1, 1]) block(m, "arm", Math.min(e * (P - 0.95), e * (P + 0.5)), Math.max(e * (P - 0.95), e * (P + 0.5)), base + 0.055, base + 0.12, ...side(s, 0.425, 0.475)); });
    }
  });
  m.scope("roof line", () => {
    const z = 0.45, y = 4.36;
    for (const x of [-1.9, -0.2, 1.6]) post(m, x, z, HOOD.y[1] - 0.005, y - 0.015, 0.075);
    m.rod("copper", [-2.6, y, z], [3.0, y, z], 0.018, 5);
    for (const e of [-1, 1]) {
      const a = e > 0 ? 3.0 : -2.6;
      m.rod("copper", [a, y, z], [e * 4.1, 4.19, z], 0.018, 5);
      m.rod("copper", [e * 4.1, 4.19, z], [e * (P - 0.95), base + 0.09, z], 0.018, 5);
      for (const [x, k] of [[4.1, z], [4.6, z], [4.3, -0.5]] as Array<[number, number]>) post(m, e * x, k, CROWN - 0.05, 4.18, 0.11);
      m.rod("arm", [e * 4.3, 4.2, -0.5], [e * 4.6, 4.2, z], 0.03, 5);
    }
    // the main switch and the voltage transformer beside the hood's ends
    block(m, "hoodEdge", 4.0, 4.7, CROWN - 0.05, 4.02, -0.25, 0.25);
    block(m, "hoodEdge", -3.9, -3.1, CROWN - 0.05, 4.05, -0.6, 0.1);
  });
  m.scope("lifting eyes", () => {
    for (const e of [-1, 1]) for (const s of [-1, 1]) for (const x of [2.9, 5.5]) {
      const X = e * x, p: Array<[number, number]> = [[-0.05, 3.72], [-0.05, 3.86], [0.05, 3.86], [0.05, 3.72]];
      for (let i = 1; i < 4; i++) m.rod("steel", [X + p[i - 1]![0], p[i - 1]![1], s * 1.14], [X + p[i]![0], p[i]![1], s * 1.14], 0.013, 3, false);
    }
  });
}

/** The DB 103 in a livery. */
export function db103(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v), m = new MeshBuilder(paletteOf(l));
  m.scope("body", () => br103Body(m, l.look));
  m.scope("running gear", () => br103Under(m, l.look.aprons, l.look.skirt));
  m.scope("roof equipment", () => roofEquipment(m));
  return m;
}

/** The distant model (docs/models/lod.md): the egg's profile and plan, the bands, the louvres, the hood. */
export function db103Lod(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v), k = l.look, body = [[FOOT, LINE[1], k.skirt], [LINE[1], WAIST, k.lower], [WAIST, CROWN, k.upper]] as const;
  const at = (y: number): number => TIP - (PROFILE.find((p) => p[0] >= y)?.[1] ?? 0);
  return locoLod({
    palette: paletteOf(l),
    shells: [{
      y0: FOOT, hw: [[FOOT, 1.508], [WAIST, 1.522], [3.455, 1.41], [CROWN, SECTION[SECTION.length - 3]![1] - 0.3]],
      tip: [[FOOT, at(FOOT)], [WAIST, TIP], [2.86, TIP - 0.26], [CROWN, TIP - 1.2]],
      setback: [[FOOT, 0.5], [WAIST, 0.75], [CROWN, 0.6]],
      side: body, end: k.front === "band" ? [body[0], body[1], [WAIST, 1.99, "red"], [1.99, 2.3, "white"], [2.3, CROWN, "red"]] : body,
      roof: k.upper,
      endWindows: [{ u: [-SCREEN.foot, SCREEN.foot], y: SCREEN.y, mat: "lodGlass" }],
      sideWindows: [{ u: [BAYS[0]![0], BAYS[4]![1]], y: [LOUVRE_ROWS[0]![0], LOUVRE_ROWS[1]![1]], mat: "slat" }],
    }],
    boxes: [{ name: "hood", mat: "hood", x: [HOOD.foot[0], HOOD.foot[1]], y: [CROWN, HOOD.y[1]], w: [HOOD.w[0], HOOD.w[1]], optional: 5 }],
    gear: [-1, 1].map((e) => ({ xc: e * PIVOT, half: HALF_BASE + 0.62, top: FOOT })),
  });
}
