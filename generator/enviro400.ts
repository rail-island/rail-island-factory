// The original Alexander Dennis Enviro400 (2005-2014; not the MMC, not the City): its curved ends,
// side glazing, paint and roof (docs/models/recognisable-buses.md), measured on the photographs in
// assets/adl-enviro400/ (109.5 px/m along Stagecoach London 10144's door side). The game's kerb side is the
// right, the real one's the left: every feature that differs between the sides is mirrored with the doors.
// Heights are metres above the road, u metres from the nose, lat metres off the centre line,
// the viewer's right positive.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { CabNose, NoseLayer, NoseQuery, Pt } from "./cabNose.ts";
import type { BusFace } from "./busFace.ts";
import type { CityCtx } from "./cityBuses.ts";
import type { WorldBusSpec } from "./worldBusKit.ts";
import { disc, letter, rounded } from "./facePatch.ts";
import { edgeAt } from "./seriesCab.ts";
import { block } from "./vehicleParts.ts";
import { bar, between, lay, rect, roundLamp, seam, shape, sideText, sideWindow, strip } from "./busTrim.ts";

type Livery = "londonRed" | "stagecoach";

const BASE = { seam: "#26272b", white: "#f4f4f1", steel: "#aeb3b7", archTrim: "#26272a", signText: "#d3e04a", fan: "#3a3c40", rim: "#a9adb2" };
/** Stagecoach London's all-over red; Stagecoach's provincial white, blue, orange and red. */
const LIVERY: Record<Livery, Record<string, string>> = {
  londonRed: { ...BASE, mirror: "#e8d23a", body: "#c4161f", band: "#17191c", slat: "#8d0f17", lampPanel: "#b3131b", lip: "#a81119", ink: "#f4f4f1", flash: "#e98a2c", flash2: "#2c5aa8" },
  stagecoach: { ...BASE, mirror: "#1d1e21", body: "#eceef0", band: "#17191c", blue: "#2a3577", sky: "#2f62b5", orange: "#ec8a1e", red: "#dc3f2b", slat: "#a92c1d", lampPanel: "#c6cbd2", lip: "#d3d7da", tail: "#dc3f2b", ink: "#2a3577", flash: "#ec8a1e", flash2: "#2f62b5" },
};

const FLOOR = 0.27;
const TOP = 4.3;
const EAVE = 4.13;
const LOW = [1.36, 2.17] as const;
const UP = [3.31, 4.07] as const;

/** The windscreen's foot by |lat|: a smile. */
const SMILE: Pt[] = [[0, 1.115], [0.35, 1.13], [0.7, 1.195], [0.95, 1.28], [1.1, 1.35]];
/** A convex outline symmetrical about the centre line, from its edges by lat: the foot, then the head. */
const both = (foot: readonly Pt[], head: readonly Pt[]): Pt[] => {
  const mirror = (e: readonly Pt[]): Pt[] => [...e.filter(([a]) => a > 0).map(([a, y]): Pt => [-a, y]).reverse(), ...e];
  return [...mirror(foot), ...mirror(head).reverse()];
};
const SCREENS = both(SMILE, [[0.7, 4.17], [0.9, 4.12], [1.02, 3.95], [1.1, 3.7]]);
const LOWER_GLASS = both(SMILE.map(([a, y]): Pt => [a * 0.975, y + 0.035]), [[1.075, 2.33]]);
const UPPER_GLASS = both([[1.05, 3.235]], [[0.68, 4.14], [0.87, 4.07], [0.98, 3.9], [1.05, 3.68]]);

/** The black behind the front corner's glass, reaching down to a point ahead of the door. */
const quarter = (mat: string, name: string, lo: number, hi: number): NoseLayer => ({ name, mat, where: { side: true, y: [lo, hi] }, inside: (q) => Math.abs(q.u) >= 2 && q.y >= lo && q.y <= hi });

function front(stage: boolean): BusFace {
  return {
    bands: [[FLOOR, EAVE, "body"]], roof: stage ? "sky" : "body",
    face: {
      dJoin: 1.6, joinBack: [[FLOOR, 0.385], [2.3, 0.385], [3.31, 0.5], [3.7, 0.61], [4.0, 0.8], [EAVE, 1.02], [TOP, 1.6]], dSide: 0.33,
      profile: [[FLOOR, 0.05], [0.42, 0], [0.8, 0], [1.1, 0.02], [2.35, 0.1], [3.2, 0.21], [3.7, 0.33], [4.0, 0.46], [4.13, 0.57], [4.22, 0.76], [TOP, 1.5]],
      corner: [[FLOOR, 0.34], [2.35, 0.26], [4.0, 0.26], [TOP, 0.36]], cornerDepth: [[FLOOR, 0.2], [2.35, 0.17], [3.7, 0.17], [4.13, 0.22], [TOP, 0.05]],
      bulge: [[FLOOR, 0.13], [2.35, 0.09], [TOP, 0.06]], cols: [3, 3, 1, 1], tolerance: 0.03, roofFrom: EAVE,
      rows: [0.42, 1.1, 2.35, 3.2, 3.7, 4.0, 4.22],
      panes: [],
      layers: [
        ...(stage ? [
          between("blue front", "blue", [[0, 0], [1.3, 0]], [[0, 0.56], [0.52, 0.585], [0.72, 0.68], [0.92, 0.84], [1.08, 1.02], [1.3, 1.08]], 1.3),
          { name: "blue skirt", mat: "blue", where: { side: true, y: [FLOOR, 1.08] as const }, inside: (q: NoseQuery) => q.side && q.y <= 1.08 },
          { name: "blue head", mat: "sky", where: { y: [2.45, EAVE] as const }, inside: (q: NoseQuery) => Math.abs(q.u) >= 0.9 && q.y >= 2.45 && q.y <= EAVE },
        ] : []),
        quarter("band", "quarter", 0.95, 2.27),
        quarter("glass", "quarter light", 1.42, 2.2),
      ],
    },
  };
}

const flip = (pts: readonly Pt[], s: number): Pt[] => (s > 0 ? [...pts] : pts.map(([a, y]): Pt => [-a, y]).reverse());

/** The operator's name with its three-coloured disc, on an end. */
function nameOn(m: MeshBuilder, n: CabNose, mat: string, lat: number, y: number, h: number): void {
  letter(m, n, mat, "Stagecoach", lat + h * 1.1, y, h, 0.004);
  const l = lat - h * 3.6;
  lay(m, n, "flash2", disc(h * 0.82, 8).map(([a, b]): Pt => [l + a, y + h / 2 + b]), 0.005);
  lay(m, n, "flash", disc(h * 0.45, 6).map(([a, b]): Pt => [l + h * 0.12 + a, y + h * 0.45 + b]), 0.009);
}

function frontFittings(m: MeshBuilder, n: CabNose, stage: boolean): void {
  m.scope("screens", () => {
    lay(m, n, "band", SCREENS, 0.005);
    lay(m, n, "glass", LOWER_GLASS, 0.01);
    lay(m, n, "glass", UPPER_GLASS, 0.01);
  });
  m.scope("display", () => {
    bar(m, n, "sign", [-0.88, 0.88], [2.6, 2.98], 0.01);
    if (stage) return;
    letter(m, n, "signText", "275", -0.67, 2.67, 0.21, 0.014);
    letter(m, n, "signText", "Barkingside", 0.24, 2.7, 0.13, 0.014);
  });
  // the joint of the upper windscreen's black foot and the display's glass
  bar(m, n, "steel", [-1.03, 1.03], [3.185, 3.197], 0.009);
  for (const s of [-1, 1]) m.scope(s > 0 ? "left lamps" : "right lamps", () => {
    // three small round lamps in a leaf that sweeps down and inward
    const leaf: Pt[] = [[0.54, 0.6], [0.75, 0.62], [0.98, 0.76], [1.11, 1.0], [0.98, 1.03], [0.76, 0.9], [0.6, 0.77]];
    const grown: Pt[] = [[0.525, 0.586], [0.755, 0.605], [0.99, 0.748], [1.133, 1.02], [0.973, 1.047], [0.752, 0.914], [0.588, 0.78]];
    lay(m, n, "seam", flip(grown, s), 0.004);
    lay(m, n, "lampPanel", flip(leaf, s), 0.008);
    for (const [l, y, mat] of [[1.01, 0.945, "lampAmber"], [0.88, 0.845, "lampHead"], [0.72, 0.725, "lampHead"]] as const) roundLamp(n, s * l, y, 0.062, mat, "steel", 10, 0.02);
    seam(m, n, [[s * 0.53, 0.29], [s * 0.53, 0.59]], 0.01);
    // the branch guards: bright tubes from the display's foot up the pillars and over the roof's edge
    const at = (y: number, k: number): Vec3 => { const f = n.frameAt(1.06 * s, y); return [f.p[0] + f.n[0] * k, f.p[1] + f.n[1] * k, f.p[2] + f.n[2] * k]; };
    const x = m0(n);
    const tube: Vec3[] = [at(2.42, 0.0), at(2.5, 0.05), at(3.2, 0.055), at(3.7, 0.065), [x - 0.52, 4.11, -s * 1.06], [x - 0.76, 4.29, -s * 1.03], [x - 1.1, 4.36, -s * 0.98], [x - 1.24, 4.26, -s * 0.96]];
    m.scope("branch guard", () => { for (let i = 1; i < tube.length; i++) m.rod("steel", tube[i - 1]!, tube[i]!, 0.022, 4); });
  });
  // the lip between the lamps, curved under the name
  m.scope("lip", () => {
    lay(m, n, "lip", [[-0.5, 0.63], [-0.3, 0.59], [0, 0.575], [0.3, 0.59], [0.5, 0.63], [0.56, 0.78], [0.3, 0.755], [0, 0.75], [-0.3, 0.755], [-0.56, 0.78]].filter((_, i) => i < 6 || i === 9) as Pt[], 0.004);
    seam(m, n, [[-0.56, 0.78], [-0.3, 0.765], [0, 0.76], [0.3, 0.765], [0.56, 0.78]], 0.012, "seam", 0.007);
  });
  nameOn(m, n, "ink", 0.05, 0.94, 0.095);
  m.scope("plate", () => {
    n.plate("plate", 0, 0.42, rect(0.52, 0.115), 0.02, 0.05);
    letter(m, n, "black", stage ? "MX58FUP" : "LX12DDV", 0, 0.383, 0.072, 0.036);
  });
  m.scope("wipers", () => { for (const [a, b] of [[[-0.98, 2.44], [0.02, 2.31]], [[-0.15, 2.45], [0.9, 2.32]]] as Array<[Pt, Pt]>) seam(m, n, [a, b], 0.035, "black", 0.02); });
}

/** The nose's x. */
const m0 = (n: CabNose): number => n.s.xTip;

/** The engine's shield-shaped window: its edge under the straight top, [|lat|, y]. */
const SHIELD: Pt[] = [[0, 1.63], [0.28, 1.655], [0.48, 1.78], [0.64, 2.02], [0.77, 2.38], [0.86, 2.74], [0.88, 2.8]];

function rear(stage: boolean): BusFace {
  return {
    bands: [...(stage ? [[FLOOR, 0.66, "blue"], [0.66, EAVE, "tail"]] as const : [[FLOOR, EAVE, "body"]] as const)], roof: stage ? "tail" : "body",
    face: {
      dJoin: 1.1, joinBack: [[FLOOR, 0.3], [2.3, 0.3], [3.31, 0.32], [3.8, 0.38], [EAVE, 0.55], [TOP, 1.1]], dSide: 0.26,
      profile: [[FLOOR, 0.035], [0.5, 0], [2.3, 0.018], [3.3, 0.055], [4.0, 0.12], [EAVE, 0.18], [4.23, 0.34], [TOP, 1.0]],
      corner: [[FLOOR, 0.2], [EAVE, 0.24], [TOP, 0.36]], cornerDepth: [[FLOOR, 0.2], [4.0, 0.2], [EAVE, 0.24], [TOP, 0.05]],
      bulge: 0.035, cols: [2, 3, 1, 1], tolerance: 0.03, roofFrom: EAVE,
      rows: stage ? [0.5, 0.66, 2.3, 3.3, 4.23] : [0.5, 2.3, 3.3, 4.23],
      panes: [],
      layers: [
        between("shield", "band", SHIELD, [[0, 2.89], [0.5, 2.88], [0.88, 2.8]], 0.88),
        between("shield window", "glass", [[0, 1.87], [0.51, 1.87], [0.62, 2.03], [0.74, 2.38], [0.825, 2.74], [0.83, 2.75]], [[0, 2.85], [0.5, 2.84], [0.83, 2.77]], 0.83),
      ],
    },
  };
}

function rearFittings(m: MeshBuilder, n: CabNose, stage: boolean): void {
  m.scope("upper window", () => {
    lay(m, n, "band", rounded([-0.74, 0.74], [3.39, 4.04], 0.09, 0.09, 2), 0.005);
    lay(m, n, "glass", rounded([-0.7, 0.7], [3.43, 4.0], 0.06, 0.06, 2), 0.009);
  });
  bar(m, n, "seam", [-0.84, 0.84], [4.085, 4.12], 0.004);
  if (!stage) m.scope("fan panel", () => {
    // the hybrid's cooling panel, its three fans on the driver's side
    lay(m, n, "seam", rounded([-0.76, 0.76], [2.95, 3.33], 0.07, 0.07, 2), 0.006);
    lay(m, n, "fan", rounded([-0.73, 0.73], [2.98, 3.3], 0.05, 0.05, 1), 0.01);
    for (const l of [-0.57, -0.29, -0.01]) {
      lay(m, n, "black", disc(0.13, 8).map(([a, b]): Pt => [l + a, 3.14 + b]), 0.014);
      lay(m, n, "fan", disc(0.05, 6).map(([a, b]): Pt => [l + a, 3.14 + b]), 0.018);
    }
  });
  if (!stage) {
    letter(m, n, "white", "275", 0, 2.52, 0.24, 0.006);
    // the places served, too small to read
    for (const [i, half] of [0.36, 0.26, 0.4].entries()) bar(m, n, "white", [-half, half], [2.31 - i * 0.08, 2.338 - i * 0.08], 0.006);
  }
  nameOn(m, n, "white", 0.03, 1.72, 0.068);
  m.scope("engine lid", () => {
    seam(m, n, [[-1.02, 1.5], [1.02, 1.5]], 0.014);
    seam(m, n, [[-0.92, 0.675], [0.92, 0.675]], 0.014);
    for (const s of [-1, 1]) {
      bar(m, n, "band", s < 0 ? [-0.72, -0.1] : [0.1, 0.72], [1.325, 1.395], 0.005);
      seam(m, n, [[s * 0.87, 0.68], [s * 0.86, 1.49]], 0.01);
      seam(m, n, [[s * 0.66, 0.8], [s * 0.66, 1.25]], 0.012);
    }
    for (const y of [0.8, 1.25]) seam(m, n, [[-0.66, y], [0.66, y]], 0.012);
  });
  for (const s of [-1, 1]) m.scope(s > 0 ? "right lamps" : "left lamps", () => {
    // the lamps' upright leaf on the corner
    if (stage) lay(m, n, "lampPanel", flip([[0.9, 0.7], [1.08, 0.74], [1.1, 1.0], [1.06, 1.22], [0.94, 1.28], [0.9, 1.2]], s), 0.005);
    else seam(m, n, [[s * 0.9, 0.7], [s * 0.89, 1.2], [s * 1.0, 1.29]], 0.01);
    roundLamp(n, s * 1.0, 1.08, 0.075, "lampAmber", "white", 10, 0.014, 0.76);
    roundLamp(n, s * 1.0, 0.87, 0.075, "lampRed", "white", 10, 0.014, 0.76);
    roundLamp(n, s * 0.99, 0.4, 0.04, "lampRed", "seam", 8, 0.01);
    roundLamp(n, s * 0.9, 3.27, 0.062, "lampAmber", "white", 10, 0.014, 0.76);
    n.plate("lampRed", s * 0.88, 4.19, rect(0.08, 0.035), 0.03, 0.06);
  });
  m.scope("plate", () => {
    if (!stage) bar(m, n, "slat", [-0.33, 0.33], [0.36, 0.56], 0.004);
    n.plate("plateYellow", 0, 0.45, rect(0.52, 0.115), 0.02, 0.05);
    letter(m, n, "black", stage ? "MX58FUP" : "LX12DDN", 0, 0.413, 0.072, 0.025);
  });
}

/** Tall slats on side `sd`, in a dark field. */
function louvre(c: CityCtx, sd: number, u: readonly [number, number], y: readonly [number, number], slats: number): void {
  strip(c, "louvres", "grille", sd, u, y, 0.008);
  const p = (y[1] - y[0]) / slats;
  for (let i = 0; i < slats; i++) strip(c, "louvres", "slat", sd, [u[0] + 0.015, u[1] - 0.015], [y[0] + (i + 0.3) * p, y[0] + (i + 0.8) * p], 0.014);
}

/** Stagecoach's sweeps between two edges by height, [y, u], cut into pieces, each convex and within one plane of the side. */
function sweep(c: CityCtx, sd: number, mat: string, fore: readonly Pt[], aft: readonly Pt[], proud: number): void {
  const ys = [...new Set([...fore, ...aft].map((p) => p[0]).concat(2.25))].filter((y) => y >= fore[0]![0] && y <= fore[fore.length - 1]![0]).sort((a, b) => a - b);
  for (let i = 0; i + 1 < ys.length; i++) {
    const [a, b] = [ys[i]!, ys[i + 1]!];
    const pts: Pt[] = [[edgeAt(fore, a), a], [edgeAt(aft, a), a], [edgeAt(aft, b), b], [edgeAt(fore, b), b]];
    shape(c, "sweeps", mat, sd, pts.filter((p, k) => Math.hypot(p[0] - pts[(k + 3) % 4]![0], p[1] - pts[(k + 3) % 4]![1]) > 1e-6), proud);
  }
}

function details(stage: boolean): (c: CityCtx, s: WorldBusSpec) => void {
  return (c) => {
    if (stage) for (const sd of [-1, 1]) {
      // the orange climbs from the skirt ahead of the rear wheel, round behind it and up; red fills the tail behind it
      const fore: Pt[] = [[0.42, 6.0], [0.55, 6.7], [0.75, 7.5], [0.95, 8.0], [1.12, 8.55], [1.25, 9.0], [1.5, 9.5], [1.9, 9.84], [2.4, 9.98], [3.25, 10.02]];
      const aft: Pt[] = [[1.12, 9.56], [1.25, 9.68], [1.5, 9.86], [1.9, 10.06], [2.4, 10.18], [3.25, 10.24]];
      sweep(c, sd, "orange", fore.slice(0, 4), [[0.42, 6.15], [0.55, 8.0], [0.95, 8.02]], 0.003);
      sweep(c, sd, "orange", fore.slice(4), aft, 0.003);
      sweep(c, sd, "orange", [[0.66, 9.28], [1.12, 9.28]], [[0.66, 9.32], [0.9, 9.4], [1.12, 9.56]], 0.003);
      sweep(c, sd, "red", [[0.66, 9.32], [0.9, 9.4], ...aft], [[0.66, 10.38], [3.25, 10.38]], 0.004);
      // from afar the tail alone
      c.d.sideShape(sd, "red", ([[9.4, 0.8], [10.5, 0.8], [10.5, 2.25], [10.1, 2.25]] as Pt[]).map(([u, y]): Pt => [c.x(u), y]));
      // the blue head, the orange behind it
      sweep(c, sd, "sky", [[2.55, 0.48], [3.25, 0.48]], [[2.55, 0.501], [2.8, 0.62], [3.25, 1.15]], 0.003);
      sweep(c, sd, "orange", [[2.46, 0.44], [2.55, 0.501], [2.8, 0.62], [3.25, 1.15]], [[2.46, 0.5], [2.8, 0.88], [3.25, 1.72]], 0.003);
    }
    // the upper deck: seven bays, the first round-nosed, the last round-shouldered
    const plain = [0.05, 0.05, 0.05, 0.05] as const;
    for (const sd of [-1, 1]) {
      const win = (u: readonly [number, number], y: readonly [number, number], ru: readonly [number, number, number, number] = plain, ry = ru, k = 0): void => sideWindow(c, sd, u, y, ru, ry, 0.035, k);
      win([0.8, 1.96], UP, [0.42, 0.04, 0.04, 0.42], [0.36, 0.04, 0.04, 0.38], 4);
      for (const u of [[2.08, 3.48], [3.6, 4.96], [5.08, 5.64], [5.76, 7.04], [7.16, 7.78], [7.9, 9.14]] as const) win(u, UP);
      win([9.26, 10.31], UP, [0.04, 0.05, 0.3, 0.04], [0.04, 0.05, 0.34, 0.04], 4);
      for (const [a, b] of [[3.6, 4.96], [7.9, 9.14]] as const) strip(c, "hoppers", "band", sd, [a, b], [3.86, 3.89], 0.026);
      // the lower deck: the last pane's lower corner rounded up under the engine's louvres
      for (const u of sd > 0 ? [[2.08, 3.48], [3.6, 4.96], [5.08, 5.62], [7.16, 7.78], [7.9, 9.14]] as const : [[5.76, 7.04], [7.16, 7.78], [7.9, 9.14]] as const) win(u, LOW);
      win([9.26, 9.76], LOW, [0.04, 0.34, 0.04, 0.04], [0.04, 0.42, 0.04, 0.04], 4);
      strip(c, "panel joints", "seam", sd, [9.42, 9.432], [0.3, 1.25], 0.008);
      strip(c, "panel joints", "seam", sd, [9.43, 10.46], [1.24, 1.252], 0.008);
      // the roundel, in white
      if (!stage) c.d.fit("roundels", c.x(3.85), () => {
        const m = c.m();
        const u = 4.05;
        const ring = (r: number): Array<[number, number]> => disc(r, 12).map(([a, b]) => [c.x(u) + a, 0.98 + b]);
        for (const [mat, r, k] of [["white", 0.215, 0.006], ["body", 0.145, 0.011]] as const) {
          const p = ring(r).map(([x, y]): Vec3 => [x, y, sd * (c.hw + k)]);
          m.facets(mat, p.slice(1, -1).flatMap((q, i): Vec3[] => [p[0]!, q, p[i + 2]!]), [0, 0, sd]);
        }
        const [a, b] = [c.x(u) - 0.29, c.x(u) + 0.29];
        const z = sd * (c.hw + 0.016);
        m.facets("white", [[a, 0.935, z], [b, 0.935, z], [b, 1.025, z], [a, 0.935, z], [b, 1.025, z], [a, 1.025, z]], [0, 0, sd]);
      });
    }
    // the door side: the route over the first window, a small vent ahead of the rear wheel, the narrow louvres
    shape(c, "route box", "band", 1, rounded([2.06, 3.5], [2.285, 2.52], 0.1, 0.1, 2), 0.012);
    if (!stage) sideText(c, "white", "275 Barkingside", 1, 2.78, 2.355, 0.095, 0.016);
    if (!stage) louvre(c, 1, [7.35, 7.62], [0.7, 1.12], 3);
    louvre(c, 1, [10.2, 10.42], [1.95, 3.08], 7);
    const name = (sd: number, u: number, y: number, h: number): void => {
      sideText(c, "ink", "Stagecoach", sd, u, y, h, 0.011);
      // its disc, read before it
      const at = u + sd * h * 4.7;
      for (const [mat, r, k] of [["flash2", 0.85, 0.005], ["flash", 0.45, 0.009]] as const) shape(c, "lettering", mat, sd, disc(h * r, 8).map(([a, b]): Pt => [at + a, y + h / 2 + b]), k);
    };
    if (stage) name(1, 4.4, 0.98, 0.14);
    else {
      name(1, 1.55, 2.76, 0.15);
      name(-1, 1.2, 0.98, 0.1);
    }
    // the driver's side: the cab's window, the staircase's blank panels, the wide louvres, the engine's grille
    sideWindow(c, -1, [0.44, 1.68], [1.28, 2.17], plain, plain, 0.035, 0);
    strip(c, "driver's window", "band", -1, [1.18, 1.22], [1.28, 2.17], 0.024);
    strip(c, "fuel flap", "seam", -1, [2.98, 3.2], [1.5, 1.74], 0.008);
    louvre(c, -1, [10.0, 10.4], [1.95, 3.08], 7);
    strip(c, "engine grille", "grille", -1, [9.62, 10.4], [0.36, 1.18], 0.012);
    for (const u of [4.2, 8.0]) {
      c.d.roofItem(c.x(u + 0.4), c.x(u - 0.4), -0.4, 0.4, TOP - 0.06, TOP + 0.04, "body");
      c.d.fit("roof hatches", c.x(u), () => block(c.m(), "body", c.x(u + 0.4), c.x(u - 0.4), TOP - 0.06, TOP + 0.04, -0.4, 0.4));
    }
    // the mirrors hang from hoops ahead of the pillars
    c.d.fit("mirrors", c.nose, () => {
      const m = c.m();
      for (const sd of [-1, 1]) m.scope(sd > 0 ? "right" : "left", () => {
        const z = (a: number, b: number): [number, number] => (sd > 0 ? [a, b] : [-b, -a]);
        const x = c.nose + 0.14;
        const hoop: Vec3[] = [[c.nose - 0.36, 2.52, sd * 1.24], [c.nose - 0.05, 2.62, sd * 1.29], [x, 2.6, sd * 1.29], [x + 0.03, 2.36, sd * 1.28]];
        for (let i = 1; i < hoop.length; i++) m.rod("black", hoop[i - 1]!, hoop[i]!, 0.014, 5);
        block(m, "mirror", x - 0.02, x + 0.08, 2.1, 2.38, ...z(1.15, 1.303));
        block(m, "glass", x - 0.032, x - 0.01, 2.115, 2.365, ...z(1.163, 1.29));
      });
    });
  };
}

const faces = (stage: boolean): { front: BusFace; rear: BusFace } => {
  const [f, r] = [front(stage), rear(stage)];
  return {
    front: { ...f, face: { ...f.face, fittings: (m, n) => frontFittings(m, n, stage) } },
    rear: { ...r, face: { ...r.face, fittings: (m, n) => rearFittings(m, n, stage) } },
  };
};
// built once: the skins are cached by the face object (seriesCab.ts)
const FACES = { londonRed: faces(false), stagecoach: faces(true) };

export function enviro400Shape(livery: Livery): WorldBusSpec {
  const stage = livery === "stagecoach";
  return {
    kind: "double", length: 10.8, width: 2.55, height: TOP, floor: FLOOR, belt: 2.25, eave: EAVE, tumble: 0.04, roofEdge: 0.2,
    front: { from: 2.35, rake: 0.5, chamfer: [0.26, 0.2] }, rear: { from: 3.3, rake: 0.15, chamfer: [0.2, 0.2] },
    axles: [{ at: 2.74 }, { at: 8.65, drive: true }], wheelRadius: 0.5,
    livery: LIVERY[livery],
    paint: stage ? [[-1, 12, FLOOR, 0.8, "blue"], [-1, 2.3, EAVE, TOP + 0.01, "sky"], [2.3, 3.3, EAVE, TOP + 0.01, "orange"], [9.9, 12, EAVE, TOP + 0.01, "red"], [-1, 0.5, 2.45, EAVE, "sky"], [10.36, 12, 0.66, EAVE, "red"]] : [],
    pane: { glass: [LOW[0], LOW[1]] }, windows: [], pitch: 1.4,
    upper: { pane: { glass: [UP[0], UP[1]] }, windows: [], pitch: 1.4 },
    door: { bottom: 0.32, top: 2.21, leafMat: "band", surround: "band", panes: [[0.46, 2.13]], leaves: 2 },
    doors: [[0.41, 1.77], [5.79, 7.02]],
    screen: { y0: 1.2, y1: 2.33, half: 1.06, sign: [2.45, 3.15], upper: [3.24, 4.1] }, lamps: { kind: "corner", y0: 0.7, y1: 0.95 },
    back: { window: [1.8, 2.85, 0.8], lamps: 0.8 },
    mirrors: "none", detail: true, displays: false, faces: FACES[livery], extras: details(stage),
  };
}
