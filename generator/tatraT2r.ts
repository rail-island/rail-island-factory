// The Tatra T2R's own shape (docs/models/recognisable-trams.md): the T2 rebuilt with two head lamps
// and the T3's electrics, as Liberec's 18 (the last T2 in daily service, 2018) and 21, and Brno's 4122.
// Both ends are bus faces (busFace.ts): the front a leaning two-pane screen between rounded
// triangular quarter windows under an overhanging brow, the rear an upright glass round the corners.
//
// Measured on the photographs in assets/tatra-t2r/: u is metres from the nose, y above the rail.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { CabNose, NoseLayer, Pt } from "./cabNose.ts";
import type { BusFace } from "./busFace.ts";
import { disc, doorSills, letter, patch, rail, rounded, toU, wipers } from "./facePatch.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { block, side } from "./vehicleParts.ts";
import { bogies, classic, diamond } from "./worldTramShapes.ts";
import type { EndShape, TramCtx, TramWindow, WorldTramSpec } from "./worldTramKit.ts";

const [FLOOR, SKIRT, STRIPE, BELT, CORNICE, EAVE, CROWN] = [0.3, 0.82, 0.95, 1.56, 2.6, 2.84, 3.05];
/** The foot of the ends' dash, at the bumper. */
const DASH = SKIRT;
const [HW, LENGTH, JOIN] = [1.25, 14.0, 0.95];

const SECTION: Pt[] = [[HW, FLOOR], [HW, CORNICE], [1.225, 2.72], [1.13, EAVE], [0.95, 2.94], [0.6, 3.02], [0.25, CROWN]];

const layer = (mat: string, y: readonly [number, number]): NoseLayer => ({ mat, name: `${mat} side`, where: { side: true, y }, inside: (q) => q.side && q.y >= y[0] && q.y < y[1] });

/** The bumper round the corners and the opening under it, its skirt left at each corner. */
function underparts(m: MeshBuilder, n: CabNose): void {
  m.scope("bumper", () => rail(m, n, "bumper", [[0.72, -0.05], [0.72, 0.06], [0.83, 0.06], [0.83, -0.05]], 2.7));
  m.scope("opening", () => patch(m, n, "underframe", toU(n, [[-0.8, FLOOR], [0.8, FLOOR], [0.74, 0.73], [-0.74, 0.73]]), 0.004));
}

/** A corner's lamps, one over the other: amber, clear and red on a dark strip. */
function cornerLamps(m: MeshBuilder, n: CabNose, y0: number): void {
  m.scope("corner lamps", () => {
    for (const s of [1, -1]) {
      const box = (mat: string, a: number, b: number, g: number, proud: number) => patch(m, n, mat, ([[1.6 - g, a], [1.76 + g, a], [1.76 + g, b], [1.6 - g, b]] as Pt[]).map(([u, y]): Pt => [s * u, y]), proud);
      box("underframe", y0 - 0.015, y0 + 0.425, 0.02, 0.006);
      box("lampRed", y0, y0 + 0.13, 0, 0.018);
      box("lampHead", y0 + 0.14, y0 + 0.27, 0, 0.018);
      box("lampAmber", y0 + 0.28, y0 + 0.41, 0, 0.018);
    }
  });
}

const shared: Pick<SeriesCabFace, "dJoin" | "dSide" | "corner" | "planInset" | "cols" | "tolerance" | "roofFrom" | "panes" | "layers"> = {
  dJoin: JOIN, dSide: 0.88,
  corner: [[FLOOR, 0.74], [2.7, 0.74], [CROWN, 0.4]], planInset: [[FLOOR, 0.05], [2.7, 0.05], [CROWN, 0]],
  cols: [3, 5, 1, 1], tolerance: 0.03, roofFrom: EAVE, panes: [],
  layers: [layer("belt", [BELT, CORNICE]), layer("cornice", [CORNICE, EAVE])],
};

const bandsOf = (): BusFace["bands"] => [[FLOOR, DASH, "skirt"], [DASH, BELT, "body"], [BELT, CORNICE, "belt"], [CORNICE, EAVE, "cornice"]];

/** The mirrors: a great one hung from the roof on a bent arm at the door side, a small one on a stalk from the belt. */
function mirrors(m: MeshBuilder, n: CabNose): void {
  const x0 = n.s.xTip;
  const at = (d: number, y: number, z: number): Vec3 => [x0 - d, y, z];
  m.scope("mirrors", () => {
    m.rod("arm", at(1.0, 2.86, 1.08), at(0.62, 2.8, HW + 0.1), 0.02, 6);
    m.rod("arm", at(0.62, 2.8, HW + 0.1), at(0.5, 2.42, HW + 0.12), 0.02, 6);
    block(m, "seam", x0 - 0.54, x0 - 0.46, 2.02, 2.42, HW + 0.02, HW + 0.2);
    m.rod("frameSilver", at(0.5, 1.6, -1.1), at(0.2, 1.68, -HW - 0.14), 0.014, 5);
    block(m, "seam", x0 - 0.23, x0 - 0.17, 1.66, 1.88, -HW - 0.22, -HW - 0.06);
  });
}

interface Livery {
  colors: Record<string, string>;
  number: string;
  /** The destination box over the screen: its lit text, or a plain white blind. */
  sign: { half: number; y: readonly [number, number]; text?: readonly [route: string, over: string, under: string] };
  /** The belt's colour running down the dash to a point. */
  vee?: boolean;
  /** The doors' colour carried up over them on the cornice. */
  portal?: boolean;
  corner: boolean;
  /** The town's badge on the dash. */
  badge?: boolean;
  /** Where the fleet number stands, [lat, y, height]. */
  at: readonly [number, number, number];
}

export type T2rLivery = "liberec" | "liberec90" | "brno";

const GREEN = "#0f7560";
const OCHRE = "#e3a01f";
const LIVERIES: Record<T2rLivery, Livery> = {
  // car 18 as rebuilt in 2001-2006: the green round the glass, ochre doors and stripe
  liberec: {
    colors: { skirt: GREEN, stripe: OCHRE, body: "#eceef2", belt: GREEN, cornice: "#eceef2", roof: "#5b8c86", door: OCHRE, bumper: "#26292b", arm: OCHRE, number: "#eceef2", ledGreen: "#c3e84a", emblem: "#1f7fc0", signBox: "#1b1d1f", pantograph: "#3a3d40" },
    number: "18", sign: { half: 0.66, y: [2.44, 2.76], text: ["11", "LIBEREC", "VIADUKT"] }, corner: true, badge: true, at: [-0.86, 2.43, 0.14],
  },
  // car 21 in the late 1990s: the green running down the dash, the ochre up over the doors, a blind
  liberec90: {
    colors: { skirt: "#14785a", stripe: OCHRE, body: "#f2f1ea", belt: "#14785a", cornice: "#f2f1ea", roof: "#5f8f8c", door: OCHRE, bumper: "#26292b", arm: "#26292b", number: "#f2f1ea", signBox: "#f6f5ee", pantograph: "#a5552e" },
    number: "21", sign: { half: 0.66, y: [2.46, 2.75] }, vee: true, portal: true, corner: false, at: [-0.86, 2.43, 0.14],
  },
  // Brno's red and cream (4122)
  brno: {
    colors: { skirt: "#d9d6c2", stripe: "#d9d6c2", body: "#c8452c", belt: "#d9d6c2", cornice: "#d9d6c2", roof: "#666d75", door: "#d9d6c2", bumper: "#4a2a24", arm: "#d9d6c2", number: "#e0bf4a", signBox: "#cfccb8", pantograph: "#b3922f" },
    number: "4122", sign: { half: 0.4, y: [2.48, 2.78] }, corner: false, at: [0, 1.02, 0.13],
  },
};

/** The front: the screen leans back under the brow, which stands out over it. */
function front(v: Livery): BusFace {
  return {
    bands: bandsOf(), roof: "roof",
    face: {
      ...shared,
      profile: [[FLOOR, 0.14], [0.66, 0.04], [DASH, 0], [BELT, 0.05], [1.64, 0.09], [2.36, 0.27], [2.42, 0.16], [2.6, 0.18], [2.76, 0.23], [EAVE, 0.29], [2.94, 0.43], [3.01, 0.66], [CROWN, 0.94]],
      cornerDepth: [[FLOOR, 0.56], [2.36, 0.5], [2.42, 0.56], [2.7, 0.52], [2.94, 0.38], [3.01, 0.2], [CROWN, 0.01]], bulge: 0.12,
      rows: [DASH, BELT, 1.64, 2.0, 2.36, 2.42, CORNICE, 2.76, 2.94, 3.01],
      fittings: (m, n) => {
        m.scope("screen", () => {
          // the two panes, leaning in at the outer posts, their feet dropping toward the middle post
          const pane = (s: 1 | -1, g: number): Pt[] => {
            const p: Pt[] = [[0.02 - g, 1.655 - g], [0.62, 1.655 - g], [0.76 + g, 1.7 - g / 2], [0.8 + g, 1.78], [0.71 + g, 2.27], [0.64 + g / 2, 2.345 + g], [0.02 - g, 2.345 + g]];
            return p.map(([lat, y]): Pt => [s * lat, y]);
          };
          for (const s of [1, -1] as const) {
            patch(m, n, "rubber", toU(n, pane(s, 0.02)), 0.004);
            patch(m, n, "glass", toU(n, pane(s, 0)), 0.008);
          }
          // the quarter windows: upright behind the post, round over the back
          const quarter = (g: number): Pt[] => [[1.42 - g, 1.68 - g], [2.2 + g, 1.68 - g], [2.3 + g, 1.76], [2.28 + g, 1.92], [2.12 + g, 2.12], [1.82 + g, 2.27 + g], [1.46, 2.34 + g], [1.33 - g, 2.28]];
          for (const s of [1, -1]) {
            patch(m, n, "rubber", quarter(0.03).map(([u, y]): Pt => [s * u, y]), 0.004);
            patch(m, n, "glass", quarter(0).map(([u, y]): Pt => [s * u, y]), 0.008);
          }
        });
        wipers(m, n, [[[-0.22, 1.68], [-0.5, 2.12]], [[0.5, 1.68], [0.16, 2.1]]]);
        if (v.vee) m.scope("vee", () => {
          // the belt's green narrowing down the dash, a hollow curve each side
          const edge: Pt[] = [[1.0, BELT], [0.62, 1.5], [0.36, 1.36], [0.22, 1.16], [0.15, 0.95], [0.14, 0.79]];
          for (let i = 0; i + 1 < edge.length; i++) {
            const [[a, ya], [b, yb]] = [edge[i]!, edge[i + 1]!];
            patch(m, n, "belt", toU(n, [[-b, yb], [b, yb], [a, ya], [-a, ya]]), 0.003, false);
          }
        });
        underparts(m, n);
        m.scope("head lamps", () => {
          for (const s of [1, -1]) {
            n.plate("body", s * 0.72, 0.98, disc(0.135, 14), 0.075, 0.12);
            n.plate("black", s * 0.72, 0.98, disc(0.118, 14), 0.095, 0.03);
            n.plate("lampHead", s * 0.72, 0.98, disc(0.096, 14), 0.101, 0.01);
          }
        });
        if (v.corner) cornerLamps(m, n, 0.84);
        else m.scope("indicators", () => { for (const s of [1, -1]) patch(m, n, "lampAmber", ([[1.62, 1.0], [1.78, 1.0], [1.78, 1.2], [1.62, 1.2]] as Pt[]).map(([u, y]): Pt => [s * u, y]), 0.02); });
        m.scope("destination", () => {
          const { half, y, text } = v.sign;
          patch(m, n, "rubber", toU(n, rounded([-half, half], y, 0.07, 0.07, 3, [0.025, 0.025])), 0.012);
          patch(m, n, "signBox", toU(n, rounded([-half, half], y, 0.07, 0.07, 3)), 0.018);
          if (text) {
            letter(m, n, "ledGreen", text[0], -0.47, 2.51, 0.17, 0.034, true);
            letter(m, n, "ledGreen", text[1], 0.12, 2.62, 0.09, 0.034, true);
            letter(m, n, "ledGreen", text[2], 0.12, 2.49, 0.09, 0.034, true);
          }
        });
        m.scope("fleet number", () => letter(m, n, "number", v.number, ...v.at));
        if (v.badge) m.scope("badge", () => n.plate("emblem", 0, 1.38, disc(0.075, 14), 0.008, 0.02));
        mirrors(m, n);
      },
    },
  };
}

/** The rear: an upright window between two narrow posts' panes and the corner windows, a plain brow. */
function rear(v: Livery): BusFace {
  return {
    bands: bandsOf(), roof: "roof",
    face: {
      ...shared,
      profile: [[FLOOR, 0.12], [0.66, 0.03], [DASH, 0], [BELT, 0.03], [1.64, 0.04], [2.46, 0.11], [CORNICE, 0.13], [2.72, 0.17], [EAVE, 0.24], [2.94, 0.38], [3.01, 0.62], [CROWN, 0.94]],
      cornerDepth: [[FLOOR, 0.6], [2.7, 0.56], [2.94, 0.38], [3.01, 0.22], [CROWN, 0.01]], bulge: 0.12,
      rows: [DASH, BELT, 1.64, 2.05, 2.46, CORNICE, 2.72, 2.94, 3.01],
      fittings: (m, n) => {
        m.scope("rear windows", () => {
          const y = [1.68, 2.46] as const;
          const pane = (u: readonly [number, number], r: number) => {
            patch(m, n, "rubber", rounded(u, y, r, r, 3, [0.03, 0.022]), 0.004);
            patch(m, n, "glass", rounded(u, y, r, r, 3), 0.008);
          };
          pane([-1.3, 1.3], 0.07);
          for (const s of [1, -1]) {
            const side = (a: number, b: number): readonly [number, number] => s > 0 ? [a, b] : [-b, -a];
            pane(side(1.39, 1.6), 0.05);
            pane(side(1.69, 2.92), 0.12);
          }
        });
        underparts(m, n);
        if (v.corner) cornerLamps(m, n, 0.9);
        else m.scope("tail lamps", () => {
          for (const s of [1, -1]) {
            const box = (mat: string, a: number, b: number, g: number, proud: number) => patch(m, n, mat, ([[1.6 - g, a], [1.76 + g, a], [1.76 + g, b], [1.6 - g, b]] as Pt[]).map(([u, yy]): Pt => [s * u, yy]), proud);
            box("frameSilver", 0.935, 1.265, 0.02, 0.006);
            box("lampRed", 0.95, 1.095, 0, 0.018);
            box("lampAmber", 1.105, 1.25, 0, 0.018);
          }
        });
        m.scope("reflectors", () => { for (const s of [1, -1]) n.lamp(s * 0.98, 0.54, 0.045, "lampRed", "frameSilver", 8); });
        m.scope("fleet number", () => letter(m, n, v.number.length > 2 ? "number" : "dark", v.number, 0.55, 0.98, 0.15));
      },
    },
  };
}

/** The doors: the great front one behind the cab, narrow ones amidships and at the tail. */
const DOORS = [[1.1, 2.66], [7.55, 8.53], [12.03, 13.0]] as const;
const RIGHT = [[2.92, 4.24], [4.42, 5.74], [5.92, 7.24], [8.82, 10.12], [10.3, 11.6]] as const;
/** The blind side: seven even bays behind the cab, a wider one, then the tail's corner window. */
const LEFT = [[1.2, 2.5], [2.68, 3.98], [4.16, 5.46], [5.64, 6.94], [7.12, 8.42], [8.6, 9.9], [10.08, 11.8], [11.98, 12.98]] as const;

const windows = (side: 1 | -1): readonly TramWindow[] =>
  (side > 0 ? RIGHT : LEFT).map((u) => ({ u, y: [1.7, 2.46], round: 0.06, thin: true, frame: "rubber", fw: 0.025, sash: 2.17 }));

function extras(v: Livery): (k: TramCtx) => void {
  return (k) => {
    const { m, X } = k;
    doorSills(k);
    // the louvres low on the blind side, the machine box between the bogies
    m.scope("louvres", () => { for (let i = 0; i < 5; i++) block(m, "underframe", X(9.3), X(8.6), 1.08 + i * 0.075, 1.11 + i * 0.075, -HW - 0.008, -HW + 0.01); });
    m.scope("machine box", () => block(m, "underframe", X(8.4), X(6.2), 0.22, 0.44, -0.95, 0.95));
    // the gutter under the roof
    m.scope("gutters", () => { for (const s of [1, -1] as const) block(m, "roof", X(LENGTH - 1.0), X(1.0), EAVE - 0.012, EAVE + 0.012, ...side(s, 1.1, 1.145)); });
    // the stripe starts behind the front door
    m.scope("dash return", () => { const [x0, x1, z] = [X(DOORS[0][0] - 0.02), X(JOIN), HW + 0.003]; m.facets("body", [[x0, SKIRT, z], [x1, SKIRT, z], [x1, STRIPE, z], [x0, SKIRT, z], [x1, STRIPE, z], [x0, STRIPE, z]], [0, 0, 1]); });
    if (v.portal) m.scope("door portals", () => {
      const at = ([z, y]: Pt, u: number): Vec3 => [X(u), y, z + 0.004];
      for (const [a, b] of DOORS) for (const [p, q] of [[SECTION[1]!, SECTION[2]!], [SECTION[2]!, SECTION[3]!]] as const)
        m.facets("door", [at(p, b), at(p, a), at(q, a), at(p, b), at(q, a), at(q, b)], [0, p[0] - q[0], q[1] - p[1]]);
    });
  };
}

const END: EndShape = {
  plan: [[0, 0.66], [0.15, 0.84], [0.4, 0.95], [0.8, 1]],
  top: [[0, 0.55], [0.2, 0.82], [0.45, 0.93], [0.95, 1]],
};

export function t2rSpec(livery: T2rLivery): WorldTramSpec {
  const v = LIVERIES[livery];
  return classic({
    sections: [LENGTH], width: 2 * HW, height: CROWN, gauge: livery === "brno" ? 1435 : 1000,
    doors: DOORS,
    trucks: bogies(1.9, 4.13, 10.45),
    collector: diamond(3.3),
    colors: { dark: "#26292b", ...v.colors },
    paint: [[SKIRT, "skirt"], [STRIPE, "stripe"], [BELT, "body"], [CORNICE, "belt"], [EAVE, "cornice"]],
    // the resistors' low covers behind the pantograph
    roofBoxes: [[6.3, 8.7, 0.55, 0.07, "roofBox"], [9.0, 11.2, 0.55, 0.07, "roofBox"]],
    over: {
      floor: FLOOR, eave: EAVE, section: SECTION, sideWindows: windows, windows: [1.7, 2.46],
      doorSill: 0.36, doorTop: 2.54, doorPaint: "door",
      doorLights: { y: [[0.6, 1.4], [1.5, 2.44]], inset: 0.06, round: 0.06, thin: true },
      faces: { front: front(v), rear: rear(v) }, extra: extras(v),
      frontShape: END, screen: [1.66, 2.36], sign: 0,
    },
  });
}
