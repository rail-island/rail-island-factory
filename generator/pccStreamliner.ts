// The PCC streamliner's own shape (docs/models/recognisable-trams.md): a postwar all-electric car as
// Pittsburgh's 1700 series, with the row of standee windows over the side windows. Its ends are bus
// faces (busFace.ts), its paint boundaries sweep down round both ends. The three liveries share every
// boundary and differ in colours only.
//
// Measured on the photographs in assets/pcc-streamliner/: u is metres from the nose, y above the
// rail, d metres in from the nearer end.

import type { Vec3 } from "./meshCore.ts";
import type { NoseLayer, Pt } from "./cabNose.ts";
import type { BusFace } from "./busFace.ts";
import { disc, doorSills, letter, patch, rail, rounded, toU, wipers } from "./facePatch.ts";
import { edgeAt, type SeriesCabFace } from "./seriesCab.ts";
import { block } from "./vehicleParts.ts";
import { bogies, classic, pole } from "./worldTramShapes.ts";
import type { EndShape, TramCtx, TramWindow, WorldTramSpec } from "./worldTramKit.ts";

const [FLOOR, BELT, LINE, EAVE, CROWN] = [0.25, 1.42, 2.34, 2.79, 3.1];
/** Half the body's width, and the length over the body. */
const [HW, LENGTH] = [1.27, 14.2];

/** Upright sides to the standee windows' heads, then one wide curve up to the roof. */
const SECTION: Pt[] = [[HW, FLOOR], [HW, 2.7], [1.245, EAVE], [1.16, 2.9], [0.98, 2.99], [0.7, 3.055], [0.36, CROWN]];

/** The side's colour bulges forward round the corner onto the dash: half an ellipse in u (2 the corner's end) and height. */
const WING: Pt[] = Array.from({ length: 11 }, (_, i): Pt => { const a = (i / 10) * Math.PI; return [2 - 0.76 * Math.sin(a), 1.01 - 0.41 * Math.cos(a)]; });
/** Over the front door the standee band runs out: the roof's edge, [u, y]. */
const FRONT_SWEEP: Pt[] = [[0.76, 2.36], [0.95, 2.5], [1.15, 2.585], [1.4, 2.66], [1.57, 2.7], [1.7, 2.73], [2.05, EAVE]];
/** Round the tail the window band and the roof's edge drop to the belt and to the rear windows' heads, [d, y]. */
const CREAM_END: Pt[] = [[0, 1.53], [0.42, 1.53], [0.6, 1.62], [0.76, 1.8], [0.94, 2.06], [1.12, 2.22], [1.35, 2.31], [1.6, LINE]];
const ROOF_END: Pt[] = [[0, 2.29], [0.5, 2.29], [0.72, 2.37], [0.95, 2.53], [1.15, 2.66], [1.4, 2.755], [1.65, EAVE]];

/** Two rounded ribs of the anticlimber wrapped round an end. */
const ANTICLIMBER: Pt[] = [[0.385, -0.06], [0.395, 0.06], [0.49, 0.06], [0.505, 0.035], [0.52, 0.06], [0.61, 0.06], [0.62, -0.06]];

const layer = (mat: string, name: string, y: readonly [number, number], inside: NoseLayer["inside"]): NoseLayer => ({ mat, name, where: { y }, inside });

/** The screen leans back under the hood that carries the sign: how far in the skin is drawn, by height. */
const RECESS: Pt[] = [[1.5, 0], [2.3, 0.17], [2.36, 0]];

const frontFace: SeriesCabFace = {
  dJoin: 0.95, dSide: 0.86,
  profile: [[FLOOR, 0.14], [0.4, 0.03], [0.6, 0], [1.42, 0.03], [2.36, 0.15], [2.6, 0.21], [2.75, 0.3], [2.9, 0.46], [3.0, 0.65], [3.06, 0.8], [CROWN, 0.94]],
  corner: [[FLOOR, 0.78], [2.6, 0.78], [CROWN, 0.35]], cornerDepth: [[FLOOR, 0.6], [2.36, 0.58], [2.75, 0.46], [2.9, 0.34], [3.0, 0.2], [CROWN, 0.02]], bulge: 0.1,
  reshape: (lat, y, d) => d + edgeAt(RECESS, y) * Math.min(1, Math.max(0, (1.22 - lat) / 0.24)),
  cols: [2, 4, 1, 1], tolerance: 0.03, rows: [0.4, BELT, 1.5, 2.3, 2.36],
  roofFrom: 2.36, panes: [],
  layers: [
    layer("body", "side colour", [0.4, BELT], (q) => q.side && q.y >= 0.4 && q.y < BELT),
    layer("line", "skirt line", [0.53, 0.56], (q) => q.side && q.y >= 0.53 && q.y < 0.56),
  ],
  fittings: (m, n) => {
    m.scope("anticlimber", () => rail(m, n, "steel", ANTICLIMBER, 2));
    m.scope("side colour", () => { for (const s of [1, -1]) patch(m, n, "body", WING.map(([u, y]): Pt => [s * u, y]), 0.003); });
    m.scope("standee band's end", () => { for (const s of [1, -1]) patch(m, n, "band", [[s * 2.2, LINE], [s * 4, LINE], [s * 4, 2.5]], 0.003); });
    m.scope("opening", () => patch(m, n, "black", toU(n, [[-0.92, FLOOR], [0.92, FLOOR], [0.78, 0.33], [0.6, 0.4], [-0.6, 0.4], [-0.78, 0.33]]), 0.003));
    m.scope("screen", () => {
      patch(m, n, "black", toU(n, rounded([-1.12, 1.12], [1.52, 2.33], 0.2, 0.2)), 0.004);
      for (const s of [1, -1]) patch(m, n, "glass", toU(n, rounded(s > 0 ? [0.03, 1.085] : [-1.085, -0.06], [1.555, 2.295], s > 0 ? [0.1, 0.17, 0.17, 0.1] : [0.17, 0.1, 0.1, 0.17], s > 0 ? [0.1, 0.17, 0.17, 0.1] : [0.17, 0.1, 0.1, 0.17], 2)), 0.008);
    });
    wipers(m, n, [[[-0.5, 1.5], [-0.86, 1.86]], [[0.12, 1.5], [0.52, 1.92]]]);
    // the driver's quarter light, on the blind side only
    m.scope("quarter light", () => {
      patch(m, n, "black", rounded([1.68, 3.05], [1.56, 2.28], 0.25, 0.12, 2, [0.05, 0.03]), 0.004);
      patch(m, n, "glass", rounded([1.68, 3.05], [1.56, 2.28], 0.25, 0.12, 2), 0.008);
    });
    m.scope("sign", () => {
      patch(m, n, "black", toU(n, rounded([-0.68, 0.68], [2.42, 2.67], 0.1, 0.1, 2)), 0.004);
      letter(m, n, "signText", "SPECIAL", 0, 2.47, 0.15, 0.006, true);
    });
    m.scope("fleet number", () => letter(m, n, "lettering", "1711", 0, 1.2, 0.13));
    m.scope("headlight", () => {
      n.plate("steel", 0, 0.98, [[-0.33, 0.13], [-0.04, -0.13], [0.04, -0.13], [0.33, 0.13]], 0.02, 0.06);
      n.plate("frameSilver", 0, 0.96, disc(0.135), 0.065, 0.1);
      n.plate("lampHead", 0, 0.96, disc(0.105), 0.075, 0.02);
    });
  },
};

const rearFace: SeriesCabFace = {
  dJoin: 1.75, dSide: 0.9,
  profile: [[FLOOR, 0.22], [0.4, 0.06], [0.6, 0], [1.42, 0.02], [2.29, 0.1], [2.55, 0.2], [2.79, 0.38], [2.92, 0.6], [3.0, 0.85], [3.055, 1.15], [CROWN, 1.72]],
  corner: [[FLOOR, 0.66], [2.6, 0.66], [CROWN, 0.35]], cornerDepth: [[FLOOR, 0.56], [2.5, 0.56], [2.92, 0.44], [3.055, 0.3], [CROWN, 0.02]], bulge: 0.1,
  cols: [1, 4, 1, 4], tolerance: 0.035, rows: [0.4, BELT, 1.53, 2.29],
  roofFrom: EAVE, panes: [],
  layers: [
    layer("line", "skirt line", [0.53, 0.56], (q) => q.side && q.y >= 0.53 && q.y < 0.56),
    layer("upper", "window band", [1.46, LINE], (q) => q.y >= 1.46 && q.y < edgeAt(CREAM_END, q.d)),
    layer("trim", "window band's line", [1.46, 2.45], (q) => { const y = edgeAt(CREAM_END, q.d); return q.y >= y && q.y < Math.max(y + 0.035, edgeAt(CREAM_END, q.d + 0.035)); }),
    layer("roof", "roof's end", [2.2, CROWN], (q) => q.y >= edgeAt(ROOF_END, q.d)),
  ],
  fittings: (m, n) => {
    m.scope("anticlimber", () => rail(m, n, "steel", ANTICLIMBER, 2));
    m.scope("opening", () => patch(m, n, "black", toU(n, [[-0.76, FLOOR], [0.76, FLOOR], [0.6, 0.39], [-0.6, 0.39]]), 0.003));
    m.scope("rear windows", () => {
      for (const s of [1, -1]) for (const [mat, g, h] of [["black", 0.035, 0.004], ["glass", 0, 0.008]] as const) patch(m, n, mat, toU(n, rounded(s > 0 ? [0.08, 0.7] : [-0.7, -0.08], [1.61, 2.19], 0.12, 0.12, 2, [g, g])), h);
    });
    // the quarter windows, their ends a wide arc: 0.9 m of the run from the corner to the join
    m.scope("quarter windows", () => {
      const at = (d: number): number => 3 + (d - 0.9) / 0.85;
      for (const s of [1, -1]) for (const [mat, g, h] of [["black", 0.03, 0.004], ["glass", 0, 0.008]] as const)
        patch(m, n, mat, rounded([at(0.97), at(1.67)], [1.6, 2.09], [0.06, 0.1, 0.1, 0.5], [0.05, 0.08, 0.08, 0.36], 3, [g / 0.85, g]).map(([u, y]): Pt => [s * u, y]), h);
    });
    m.scope("fleet number", () => letter(m, n, "lettering", "1711", -0.33, 1.2, 0.13));
    m.scope("tail lamps", () => {
      for (const s of [-1, 1]) {
        n.lamp(s * 0.72, 1.25, 0.105, "lampRed", "frameSilver", 10);
        n.lamp(s * 0.7, 2.43, 0.06, "lampRed", "frameSilver", 8);
      }
    });
    // the trolley rope's catcher, out as far as the front's head lamp: the car stays centred
    m.scope("rope catcher", () => n.plate("roof", 0, 1.34, disc(0.115, 10), 0.081, 0.12));
  },
};

const BANDS = (dash: string): BusFace["bands"] => [[FLOOR, 0.4, "skirt"], [0.4, BELT, dash], [BELT, 1.46, "trim"]];

/** The side windows from the front: seven, the centre door, five; the blind side's fifteen behind the driver's window; a standee window over each. */
function windows(side: 1 | -1): readonly TramWindow[] {
  const at = side > 0 ? [...Array.from({ length: 7 }, (_, i) => 2.58 + i * 0.7), ...Array.from({ length: 5 }, (_, i) => 8.92 + i * 0.7)] : Array.from({ length: 15 }, (_, i) => 1.92 + i * 0.7);
  const w = (a: number, b: number, y: readonly [number, number], round: number): TramWindow => ({ u: [a, b], y, round, thin: true, frame: "black", fw: 0.025 });
  return [
    ...(side < 0 ? [w(1.04, 1.78, [1.55, 2.3], 0.12)] : []),
    ...at.map((a) => w(a, a + 0.6, [1.57, 2.09], 0.1)),
    ...at.map((a) => w(a + 0.02, a + 0.58, [2.45, 2.69], 0.1)),
  ];
}

/** The roof's edge over the front door, the shroud's louvres and the lifeguard under the front. */
function extras(k: TramCtx): void {
  doorSills(k);
  const { m, X } = k;
  const us: Pt[] = [[0.94, 2.493], ...FRONT_SWEEP.slice(2)];
  const top = EAVE + 0.012;
  for (const s of [1, -1]) m.scope(s > 0 ? "right sweep" : "left sweep", () => {
    const at = (u: number, y: number, h: number): Vec3 => [X(u), y, s * (edgeAt(SECTION.map(([z, yy]): Pt => [yy, z]), y) + h)];
    for (let i = 0; i + 1 < us.length; i++) {
      const [[ua, ya], [ub, yb]] = [us[i]!, us[i + 1]!];
      const strip = (mat: string, a0: number, a1: number, b0: number, b1: number, h: number, n: Vec3) =>
        m.facets(mat, Math.abs(b1 - b0) < 1e-6 ? [at(ua, a0, h), at(ub, b0, h), at(ua, a1, h)] : [at(ua, a0, h), at(ub, b0, h), at(ub, b1, h), at(ua, a0, h), at(ub, b1, h), at(ua, a1, h)], n);
      if (ya < 2.7) strip("roof", ya, 2.7, Math.min(yb, 2.7), 2.7, 0.006, [0, 0, s]);
      const [ta, tb] = [Math.max(ya, 2.7), i + 2 < us.length ? Math.max(yb, 2.7) : top];
      strip("roof", ta, top, tb, top, 0.006, [0, 0.27, s * 0.963]);
      strip("trim", ya - 0.025, ya, yb - 0.025, yb, 0.009, [0, 0, s]);
    }
  });
  m.scope("shroud louvres", () => { for (const s of [1, -1]) block(m, "underframe", X(12.2), X(2.1), CROWN + 0.05, CROWN + 0.12, ...(s > 0 ? [0.41, 0.428] : [-0.428, -0.41]) as [number, number]); });
  m.scope("lifeguard", () => {
    for (let i = 0; i < 9; i++) block(m, "frame", X(0.62), X(0.04), 0.13, 0.17, -0.66 + i * 0.15, -0.54 + i * 0.15);
    block(m, "underframe", X(0.6), X(0.5), 0.17, 0.32, -0.6, 0.6);
  });
}

const NOSE: EndShape = {
  plan: [[0, 0.6], [0.2, 0.84], [0.5, 0.96], [0.9, 1]],
  top: [[0, 0.62], [0.2, 0.75], [0.45, 0.89], [0.95, 1]],
};
const TAIL: EndShape = {
  plan: [[0, 0.62], [0.2, 0.86], [0.7, 1]],
  top: [[0, 0.55], [0.3, 0.8], [0.8, 0.94], [1.7, 1]],
};

export type PccLivery = "pittsburgh" | "toronto" | "philadelphia";

/** `front` the dash, `band` round the standee windows, `trim` the belt's line, `line` the skirt's. */
const LIVERIES: Record<PccLivery, Record<string, string>> = {
  pittsburgh: { skirt: "#c2211f", body: "#c2211f", front: "#eee2bd", upper: "#eee2bd", band: "#c2211f", roof: "#eee2bd", trim: "#22231f", line: "#22231f", lettering: "#c08a2a", signText: "#f4f4f2" },
  toronto: { skirt: "#7a1721", body: "#7a1721", front: "#7a1721", upper: "#ecd9a2", band: "#7a1721", roof: "#ecd9a2", trim: "#ecd9a2", line: "#d8c9ae", lettering: "#d9b24a", signText: "#f4f4f2" },
  philadelphia: { skirt: "#1f6d46", body: "#1f6d46", front: "#1f6d46", upper: "#efe2ba", band: "#efe2ba", roof: "#dcdfe1", trim: "#8e2430", line: "#1f6d46", lettering: "#efe2ba", signText: "#f4f4f2" },
};

/** The distant model's spec: one belt line, the lower windows alone, plainer ends and a plain roof, so that both colours fit its budget. */
export function pccFarSpec(livery: PccLivery): WorldTramSpec {
  const { section: _section, ...s } = pccSpec(livery);
  const [plan, top] = [[[0, 0.72], [0.45, 1]], [[0, 0.8], [0.5, 1]]] as Pt[][];
  return {
    ...s, paint: [[BELT, "body"], [EAVE, "upper"]], sideWindows: (side) => windows(side).filter((w) => w.y[0] < 2), roofBoxes: [],
    frontShape: { plan: plan!, top: top! }, rearShape: { plan: plan!, top: top! },
  };
}

export function pccSpec(livery: PccLivery): WorldTramSpec {
  return classic({
    sections: [LENGTH], width: 2 * HW, height: CROWN, front: "pcc",
    doors: [[1.0, 2.44], [7.5, 8.8]],
    trucks: bogies(1.9, 3.9, 10.5),
    collector: pole(10.3, 4.8),
    wheelRadius: 0.33,
    colors: LIVERIES[livery],
    paint: [[0.53, "skirt"], [0.56, "line"], [BELT, "body"], [1.46, "trim"], [LINE, "upper"], [LINE + 0.03, "trim"], [EAVE, "band"]],
    roofBoxes: [[1.35, 13.0, 0.42, 0.19, "roof", 0.9]],
    over: {
      floor: FLOOR, eave: EAVE, section: SECTION, sideWindows: windows,
      doorSill: 0.3, doorTop: 2.46, doorPaint: "bands",
      doorLights: { y: [[0.62, 0.98], [1.06, 1.36], [1.52, 2.34]], inset: 0.05, round: 0.05, thin: true },
      faces: { front: { face: frontFace, bands: [...BANDS("front"), [1.46, 2.36, "upper"]], roof: "roof" }, rear: { face: rearFace, bands: [...BANDS("body"), [1.46, EAVE, "band"]], roof: "roof" } },
      noCoupler: true, extra: extras,
      frontShape: NOSE, rearShape: TAIL, screen: [1.56, 2.3], sign: 0,
    },
  });
}
