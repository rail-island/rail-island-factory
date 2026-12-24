// The SOR CN 12, its short sister the CN 8.5 and the SOR NS 12 / NS 18 in their own shapes (docs/models/recognisable-buses.md),
// measured on the photographs in assets/sor-cn12/, assets/sor-cn85/ and assets/sor-ns/. The CN 12: a flat face raked
// far back under a sloping brow, the bonnet's U-shaped lid between clear corner lamps, a driver's
// window and a front door cut on a slope, and the roof and the windows climbing over the middle door
// to the raised rear. The NS (Patrik Kotas's design): an upright wrapped windscreen under a black visor, a
// V across the nose between lamp pods, a coloured hoop from the roof down the front pillars,
// a black louvred rear window and a cap on the tail. Heights are metres above the road, u metres
// from the nose, d metres back from an end's tip, lat metres off the centre line, the viewer's right positive.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { CabNose, Pt } from "./cabNose.ts";
import type { DoorStyle, PaneStyle } from "./busAssembly.ts";
import type { BusFace } from "./busFace.ts";
import { halfWidth } from "./busBody.ts";
import { sideSlab } from "./busKit.ts";
import type { CityCtx } from "./cityBuses.ts";
import { disc, letter, patch, toU, wipers } from "./facePatch.ts";
import { edgeAt } from "./seriesCab.ts";
import { block } from "./vehicleParts.ts";
import { sideText } from "./busSideText.ts";
import type { WorldBusSpec } from "./worldBusKit.ts";

// --- drawing on the sides and the roof ---------------------------------------------------

/** A convex outline [u, y] painted on side `s`, `proud` off the shell. It must not cross a corner of the section. */
function sidePaint(c: CityCtx, s: number, mat: string, pts: readonly Pt[], proud = 0.005): void {
  const at = pts.map(([u, y]): [number, number] => [c.x(u), y]);
  c.d.fit("side paint", at.reduce((a, p) => a + p[0] / at.length, 0), () => {
    const p = at.map(([x, y]): Vec3 => [x, y, s * (halfWidth(c.frame.section, y) + proud)]);
    c.m().facets(mat, p.slice(2).flatMap((q, i) => [p[0]!, p[i + 1]!, q]), [0, 0, s]);
  });
}

/** A skin through rows of points, front row first: row j's cells to the next painted mat(j). */
function loft(m: MeshBuilder, mat: (j: number) => string, rows: readonly Vec3[][]): void {
  for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i + 1 < rows[j]!.length; i++) {
    const [a, b, c, d] = [rows[j]![i]!, rows[j]![i + 1]!, rows[j + 1]![i + 1]!, rows[j + 1]![i]!];
    for (const t of [[a, b, c], [a, c, d]] as const) {
      const [e, f] = [t[1], t[2]].map((p) => [p[0] - t[0][0], p[1] - t[0][1], p[2] - t[0][2]]) as [Vec3, Vec3];
      const n: Vec3 = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
      if (Math.hypot(...n) < 1e-7) continue;
      // outward from the roof's inside
      const k = n[1] * (t[0][1] - 2.5) + n[2] * t[0][2] < 0 ? -1 : 1;
      m.facets(mat(j), [...t], [n[0] * k, n[1] * k, n[2] * k]);
    }
  }
}

/** A roof piece's outline [z, y] from its left foot over to its right: `half` wide at y0, its shoulders rounded by r under `top`. */
function hump(half: number, y0: number, top: number, r: number, k = 3): Pt[] {
  const right = Array.from({ length: k + 1 }, (_, i): Pt => { const a = ((i / k) * Math.PI) / 2; return [half - r + r * Math.cos(a), top - r + r * Math.sin(a)]; });
  return [[-half, y0], ...right.map(([z, y]): Pt => [-z, y]), ...[...right].reverse(), [half, y0]];
}

/** A closed fairing on the roof over u0..u1, `ramp` metres to its full height at its front and its back; noted for the distant model. */
function fairing(c: CityCtx, group: string, mat: string, u0: number, u1: number, o: { half: number; base: number; top: number; r: number; ramp: readonly [number, number] }): void {
  c.d.roofItem(c.x(u1), c.x(u0), -o.half, o.half, o.base, o.top, mat);
  c.d.fit(group, c.x((u0 + u1) / 2), () => {
    const full = hump(o.half, o.base, o.top, o.r);
    const low = hump(o.half - 0.06, o.base - 0.03, o.base + 0.03, 0.02);
    const row = (u: number, p: readonly Pt[]): Vec3[] => p.map(([z, y]) => [c.x(u), y, z]);
    loft(c.m(), () => mat, [row(u0, low), row(u0 + o.ramp[0] * 0.55, hump(o.half - 0.02, o.base, o.base + (o.top - o.base) * 0.82, o.r * 0.7)), row(u0 + o.ramp[0], full), row(u1 - o.ramp[1], full), row(u1, low)]);
  });
}

/** Low vents and hatches on the roof: u of the centre, length, half width, foot, top, paint. */
function hatches(c: CityCtx, list: ReadonlyArray<readonly [number, number, number, number, number, string]>): void {
  for (const [u, l, half, y0, y1, mat] of list) c.d.fit("roof hatches", c.x(u), () => {
    const x = c.x(u);
    c.m().sweep(mat, "z", [[x - l / 2, y0], [x + l / 2, y0], [x + l / 2 - 0.05, y1], [x - l / 2 + 0.05, y1]], -half, [[x - l / 2, y0], [x + l / 2, y0], [x + l / 2 - 0.05, y1], [x - l / 2 + 0.05, y1]], half);
  });
}

/** A route on a display: a dark board behind the glass and its lit letters. */
function display(m: MeshBuilder, n: CabNose, line: string, name: string, at: readonly [number, number], y: number, h: number, ink = "signText"): void {
  letter(m, n, ink, line, at[0], y, h, 0.006);
  if (name) letter(m, n, ink, name, at[1], y + h * 0.1, h * 0.8, 0.006);
}

/** The SOR badge: a ring between two brackets, `w` across. */
function sorBadge(n: CabNose, y: number, w: number, proud: number, lat = 0): void {
  const r = w * 0.27;
  n.plate("chrome", lat, y, disc(r, 10), proud, 0.03);
  n.plate("grille", lat, y, disc(r * 0.55, 8), proud + 0.004, 0.02);
  for (const s of [-1, 1]) {
    const [a, b, h] = [w * 0.34, w * 0.5, w * 0.26];
    n.plate("chrome", lat, y, s > 0 ? [[a, -h], [b, -h], [a + 0.012, h], [a - 0.02, h]] : [[-b, -h], [-a, -h], [-a + 0.02, h], [-a - 0.012, h]], proud, 0.03);
  }
}

/** Both halves of an outline drawn for lat >= 0. */
const both = (pts: readonly Pt[]): Pt[][] => [pts.map((p) => [...p] as Pt), pts.map(([a, y]): Pt => [-a, y])];

/** A round lamp: its ring standing off the skin, the lens on it. */
function roundLamp(n: CabNose, lens: string, lat: number, y: number, r: number, proud = 0.016): void {
  n.plate("chrome", lat, y, disc(r, 8), proud, 0.07);
  n.plate(lens, lat, y, disc(r * 0.76, 8), proud + 0.004, 0.02);
}

// --- the CN 12 and the CN 8.5 ---------------------------------------------------------------

/** What another length of the CN family draws in the CN 12's place. */
export interface CnDress {
  /** The type's name on the engine flap. */
  name: string;
  /** The front display's line and destination, and the number in the rear window. */
  route: readonly [line: string, to: string, tail: string];
  /** Lettering across the bonnet's lid, over the slot. */
  bonnet?: { mat: string; text: string };
  /** The low part's panes, front to back. */
  low: ReadonlyArray<readonly [from: number, to: number, vent: boolean]>;
  /** The raised part's panes behind the middle door, on the left and on the right. */
  high: { left: ReadonlyArray<readonly [number, number, boolean]>; right: ReadonlyArray<readonly [number, number, boolean]> };
  /** Vents, hatches and boxes on the roof. */
  roof: (c: CityCtx) => void;
  /** Lettering and signs on the sides. */
  sides?: (c: CityCtx) => void;
}

/** Heights: the floor's edge, the rubbing line, the sills and the heads of the low and the raised part, the raised roof's foot. */
const CN = { floor: 0.28, rub: [0.98, 1.02], sill: 1.64, high: 1.76, head: 2.6, top: 2.71, crown: 3.12, tail: 3.06, eave: 2.77 } as const;
/** The front face's join by height, and the tail's all the way up. */
const CN_JOIN: Pt[] = [[0.28, 0.42], [1.2, 0.42], [2.42, 0.69], [2.6, 0.82], [2.77, 1.12], [2.9, 1.8]];
const CN_TAIL = 0.42;
/** The slope under the driver's window and in the front door, from its rear end forward. */
const CN_LINE = [1.62, 1.27] as const;

const cnDoor = (lower?: DoorStyle["lower"]): DoorStyle => ({ bottom: 0.33, top: 2.4, leafMat: "frame", panes: lower ? [[1.3, 2.32]] : [[0.42, 0.96], [1.06, 2.32]], leaves: lower ? 1 : 2, ...(lower ? { lower } : {}) });

/** The bonnet's lid: a shallow top part and the U under it, [lat, y]. */
const LID: Pt[][] = [
  [[-1.24, 1.06], [-0.875, 1.0], [0.875, 1.0], [1.24, 1.06], [1.24, 1.19], [-1.24, 1.19]],
  [[-0.875, 1.0], [-0.75, 0.87], [-0.6, 0.73], [-0.43, 0.67], [0, 0.64], [0.43, 0.67], [0.6, 0.73], [0.75, 0.87], [0.875, 1.0]],
];

const cnFront = (dress?: CnDress): BusFace => ({
  bands: [[CN.floor, 0.76, "nose"], [0.76, 1.2, "flap"], [1.2, CN.head + 0.01, "band"]],
  roof: "front",
  face: {
    dJoin: 1.8, joinBack: CN_JOIN, dSide: 0.3,
    profile: [[0.28, 0.13], [0.38, 0.02], [0.5, 0], [0.72, 0.005], [1.2, 0.07], [2.4, 0.5], [2.6, 0.59], [2.66, 0.66], [2.77, 0.95], [2.84, 1.25], [2.9, 1.8]],
    corner: [[0.28, 0.26], [1.2, 0.2], [2.6, 0.16], [2.9, 0.3]], cornerDepth: [[0.28, 0.2], [1.2, 0.16], [2.6, 0.12], [2.9, 0.1]],
    bulge: [[0.28, 0.09], [1.2, 0.06], [2.6, 0.045], [2.9, 0]],
    cols: [3, 2, 1, 1], tolerance: 0.03, rows: [0.38, 0.76, 1.2, 2.61, 2.84],
    roofFrom: CN.head + 0.01, panes: [],
    layers: [
      { mat: "glass", name: "windscreen", where: { face: true, y: [1.31, 2.57] }, inside: (q) => Math.abs(q.u) <= 5 / 3 + 1e-6 && q.y >= 1.31 && q.y <= 2.57 },
      // the panel under the sloping foot of the driver's window and of the door's, ahead of them
      { mat: "flap", name: "corner", where: { side: true, y: [1.2, 1.24] }, inside: (q) => q.side && q.d > 0.36 && q.y >= 1.2 && q.y <= 1.24 },
    ],
    fittings: (m, n) => {
      m.scope("bonnet lid", () => {
        for (const p of LID) {
          patch(m, n, "seam", toU(n, p.map(([a, y]): Pt => [a * 1.012, y - 0.012])), 0.003);
          patch(m, n, "hood", toU(n, p), 0.012);
        }
        // the slot, dipping under the badge
        for (const p of both([[0.13, 0.825], [0.62, 0.845], [0.64, 0.865], [0.17, 0.845]])) patch(m, n, "slot", toU(n, p), 0.015);
        for (const p of both([[0, 0.752], [0.08, 0.758], [0.13, 0.825], [0.17, 0.845], [0.11, 0.835], [0.06, 0.785], [0, 0.778]].slice(0, 4).concat([[0, 0.79]]) as Pt[])) patch(m, n, "slot", toU(n, p), 0.015);
        sorBadge(n, 0.845, 0.19, 0.03);
      });
      m.scope("head lamps", () => {
        for (const s of [-1, 1]) {
          const at = (p: readonly Pt[]): Pt[] => toU(n, p.map(([a, y]): Pt => [s * a, y]));
          patch(m, n, "frame", at([[0.7, 0.545], [1.2, 0.56], [1.215, 0.74], [0.69, 0.725]]), 0.003);
          patch(m, n, "lampGlass", at([[0.715, 0.56], [1.075, 0.565], [1.085, 0.728], [0.705, 0.712]]), 0.006);
          patch(m, n, "lampAmber", at([[1.085, 0.57], [1.185, 0.575], [1.198, 0.732], [1.095, 0.73]]), 0.006);
          for (const a of [0.81, 0.98]) roundLamp(n, "lampHead", s * a, 0.642, 0.066, 0.02);
          patch(m, n, "frame", at([[0.74, 0.345], [0.98, 0.345], [0.98, 0.435], [0.74, 0.435]]), 0.004);
          patch(m, n, "lampGlass", at([[0.76, 0.36], [0.96, 0.36], [0.96, 0.42], [0.76, 0.42]]), 0.008);
          n.plate("lampGlass", s * 1.05, 0.39, disc(0.033, 8), 0.01, 0.03);
        }
      });
      m.scope("plate", () => {
        n.plate("frame", 0, 0.48, [[-0.29, -0.075], [0.29, -0.075], [0.29, 0.07], [-0.29, 0.07]], 0.012, 0.04);
        n.plate("plate", 0, 0.485, [[-0.26, -0.055], [0.26, -0.055], [0.26, 0.055], [-0.26, 0.055]], 0.018, 0.02);
      });
      m.scope("markers", () => { for (const s of [-1, 1]) { n.plate("frame", s * 1.0, 2.7, [[-0.06, -0.022], [0.06, -0.022], [0.06, 0.022], [-0.06, 0.022]], 0.012, 0.05); n.plate("marker", s * 1.0, 2.7, [[-0.035, -0.01], [0.035, -0.01], [0.035, 0.01], [-0.035, 0.01]], 0.018, 0.03); } });
      m.scope("display", () => display(m, n, dress?.route[0] ?? "136", dress?.route[1] ?? "PRAHA", [-0.66, 0.2], 2.33, 0.17));
      if (dress?.bonnet) m.scope("bonnet lettering", () => letter(m, n, dress.bonnet!.mat, dress.bonnet!.text, 0, 0.965, 0.09, 0.017));
      wipers(m, n, [[[-0.9, 1.09], [-0.5, 1.33]], [[-0.8, 1.36], [0.12, 1.335]], [[0.9, 1.09], [0.5, 1.29]], [[0.75, 1.29], [-0.1, 1.27]]]);
    },
  },
});

/** The raised roof's cross-section over the shell at crown height `top`, feet first: [z, y] on the right. */
const raised = (top: number): Pt[] => {
  const z = 1.2625 - 0.02 * ((CN.top - 0.012 - CN.sill) / (CN.eave - CN.sill)) + 0.004;
  // its foot on the shell, then 4 mm proud of it
  return [[z - 0.0038, CN.top - 0.022], [z, CN.top - 0.012], [z - 0.008, top - 0.17], [z - 0.045, top - 0.085], [z - 0.12, top - 0.035], [z - 0.3, top - 0.012], [0, top]];
};
const cnTailSection: Pt[] = [[1.2625, CN.floor], [1.2625, CN.sill], ...raised(CN.tail)];

const cnRear = (dress?: CnDress): BusFace => ({
  bands: [[CN.floor, 3.0, "body"]],
  roof: "body",
  section: [...cnTailSection, ...cnTailSection.slice(0, -1).reverse().map(([z, y]): Pt => [-z, y])],
  face: {
    dJoin: CN_TAIL, dSide: 0.36,
    profile: [[0.28, 0.12], [0.45, 0.015], [0.6, 0], [1.0, 0], [1.05, 0.03], [2.1, 0.09], [2.78, 0.14], [2.9, 0.17], [3.0, 0.24], [3.06, 0.36]],
    corner: [[0.28, 0.3], [1.0, 0.26], [2.1, 0.2], [3.06, 0.24]], cornerDepth: [[0.28, 0.24], [1.0, 0.24], [2.1, 0.2], [2.9, 0.16], [3.0, 0.1], [3.06, 0.04]],
    bulge: [[0.28, 0.05], [2.9, 0.03], [3.06, 0.01]],
    cols: [2, 2, 1, 1], tolerance: 0.05, rows: [0.45, 1.05, 2.9], roofFrom: 3.0, panes: [],
    layers: [
      { mat: "skirt", name: "bumper", where: { y: [CN.floor, 1.03] }, inside: (q) => q.y <= 1.03 },
      { mat: "frame", name: "window frame", where: { face: true, y: [2.1, 2.83] }, inside: (q) => Math.abs(q.lat) <= 1.13 && q.y >= 2.1 && q.y <= 2.83 },
      { mat: "glass", name: "window", where: { face: true, y: [2.125, 2.81] }, inside: (q) => Math.abs(q.lat) <= 1.105 && q.y >= 2.125 && q.y <= 2.81 },
    ],
    fittings: (m, n) => {
      // the three louvres right across the tail and round its corners
      m.scope("louvres", () => { for (const y of [1.91, 1.98, 2.05]) patch(m, n, "slot", [[-2.4, y], [2.4, y], [2.4, y + 0.024], [-2.4, y + 0.024]], 0.004); });
      m.scope("engine flap", () => {
        const w = 0.985;
        for (const [a, b, y0, y1] of [[-w, w, 1.87, 1.88], [-w, w, 1.052, 1.064]] as const) patch(m, n, "seam", toU(n, [[a, y0], [b, y0], [b, y1], [a, y1]]), 0.003);
        for (const s of [-1, 1]) patch(m, n, "seam", toU(n, [[s * w - 0.005, 1.064], [s * w + 0.005, 1.064], [s * w + 0.005, 1.87], [s * w - 0.005, 1.87]]), 0.003);
        n.plate("grille", 0.02, 1.2, [[-0.03, -0.09], [0.03, -0.09], [0.03, 0.09], [-0.03, 0.09]], 0.012, 0.04);
        sorBadge(n, 1.965, 0.16, 0.014);
        letter(m, n, "emblem", dress?.name ?? "SOR CN 12", 0.68, 1.72, 0.05);
        n.plate("plate", -0.72, 1.7, disc(0.1, 12), 0.008, 0.03);
        n.plate("lampRedRing", -0.72, 1.7, disc(0.088, 12), 0.011, 0.02);
        n.plate("plate", -0.72, 1.7, disc(0.066, 12), 0.014, 0.02);
        letter(m, n, "frame", "100", -0.72, 1.675, 0.055, 0.017);
      });
      m.scope("tail lamps", () => {
        for (const s of [-1, 1]) {
          // the cluster round the corner: clear over red over clear
          const box = (y0: number, y1: number, g: number): Pt[] => { const p: Pt[] = [[1.05 - g, y0 - g], [1.88 + g, y0 - g], [1.88 + g, y1 + g], [1.05 - g, y1 + g]]; return p.map(([u, y]): Pt => [s * u, y]); };
          patch(m, n, "frame", box(1.09, 1.52, 0.015), 0.006);
          for (const [y0, y1, mat] of [[1.09, 1.23, "lampGlass"], [1.24, 1.37, "lampRed"], [1.38, 1.52, "lampGlass"]] as const) patch(m, n, mat, box(y0, y1, 0), 0.012);
          n.plate("reflector", s * 0.93, 0.66, [[-0.045, -0.045], [0.045, -0.045], [0.045, 0.045], [-0.045, 0.045]], 0.012, 0.03);
          roundLamp(n, "lampRed", s * 1.12, 2.95, 0.045);
        }
        n.plate("reflector", -0.75, 0.66, disc(0.032, 8), 0.012, 0.03);
      });
      m.scope("plate", () => {
        n.plate("frame", 0.05, 0.86, [[-0.28, -0.07], [0.28, -0.07], [0.28, 0.07], [-0.28, 0.07]], 0.01, 0.04);
        n.plate("plate", 0.05, 0.86, [[-0.26, -0.055], [0.26, -0.055], [0.26, 0.055], [-0.26, 0.055]], 0.016, 0.03);
      });
      m.scope("route number", () => letter(m, n, "signText", dress?.route[2] ?? "D87", 0.72, 2.34, 0.17, 0.006));
    },
  },
});

const CN_PANE: PaneStyle = { glass: [CN.sill + 0.05, CN.head - 0.05], inset: 0.02 };
const CN_VENT: PaneStyle = { ...CN_PANE, vent: 2.3, surroundMat: "frame" };
const CN_HIGH: PaneStyle = { glass: [CN.high + 0.05, CN.top - 0.05], inset: 0.02 };

/** A black arm from the roof's corner and a head hung from it, ahead of the pillar. */
function boxMirrors(c: CityCtx): void {
  c.d.fit("mirrors", c.nose, () => {
    const m = c.m();
    for (const s of [-1, 1]) {
      const x = c.x(0.42);
      m.rod("frame", [c.x(0.85), 2.62, s * 1.2], [x + 0.03, 2.62, s * 1.25], 0.018, 5);
      m.rod("frame", [x + 0.03, 2.63, s * 1.25], [x + 0.03, 2.42, s * 1.25], 0.018, 5);
      block(m, "frame", x - 0.06, x + 0.1, 1.93, 2.44, ...(s > 0 ? [1.145, 1.343] : [-1.343, -1.145]) as [number, number]);
      block(m, "marker", x + 0.09, x + 0.112, 1.99, 2.05, ...(s > 0 ? [1.17, 1.287] : [-1.287, -1.17]) as [number, number]);
      block(m, "glass", x - 0.072, x - 0.05, 1.96, 2.41, ...(s > 0 ? [1.165, 1.325] : [-1.325, -1.165]) as [number, number]);
    }
  });
}

/** What the CN 12's body stands on: the kit's low floor, the livery and the plan of the doors; `dress` for another length of the family. */
export function sorCn12(base: WorldBusSpec, o: { cng: boolean; length: number; doors: ReadonlyArray<readonly [number, number]>; dress?: CnDress }): WorldBusSpec {
  const dress = o.dress;
  const L = o.length;
  const mid = o.doors[1]!;
  const [step, crown] = [mid[0], mid[1]];
  const front = o.doors[0]!;
  const third = o.doors.length > 2 ? o.doors[2] : undefined;
  const rearEnd = L - CN_TAIL;
  return {
    ...base,
    floor: CN.floor, belt: CN.sill, eave: CN.eave, tumble: 0.02, roofEdge: 0.12, wheelRadius: 0.45,
    front: { from: 1.2, rake: 0.6, chamfer: [0.2, 0.2] }, rear: { from: 1.0, rake: 0.14, chamfer: [0.24, 0.24] },
    paint: [
      [-1, 0.35, 0.2, 0.76, "nose"], [-1, 0.46, 0.76, 1.24, "flap"],
      [-1, 2.9, 2.3, 3.2, "front"],
      [0.35, L + 1, 0.2, CN.rub[0], "skirt"],
      [0.46, rearEnd, 0.56, 0.62, "stripe"],
      [0.35, L - 1.1, ...CN.rub, "rub"],
      [front[1] - 0.05, rearEnd, 1.5, 1.56, "line"], [front[1] - 0.05, rearEnd, 1.56, 1.62, "upper"],
      [0.35, front[1] + 0.02, 1.24, CN.head, "band"],
      [front[1] + 0.02, step, CN.sill, CN.head, "band"], [step, crown, CN.sill, CN.head, "band"], [crown, rearEnd + 0.02, CN.high, CN.top, "band"],
    ],
    windows: [], doors: [], displays: false, mirrors: "none",
    door: cnDoor(),
    screen: { y0: 1.24, y1: CN.head, half: 1.12 }, back: { window: [2.12, 2.7, 1.1], lamps: 1.1 },
    detail: true, faces: { front: cnFront(dress), rear: cnRear(dress) },
    extras: (c) => {
      const { x, d } = c;
      // the front door's light is cut on a slope over a coloured panel, a dark light at its foot; the middle one's leaves are glazed to the floor
      d.door(x(front[1]), x(front[0]), cnDoor({ mat: "front", line: CN_LINE, foot: [0.38, 1.0] }));
      for (const [a, b] of o.doors.slice(1)) d.door(x(b), x(a), cnDoor());
      const panes = (s: number, list: ReadonlyArray<readonly [number, number, PaneStyle]>): void => { for (const [a, b, st] of list) d.pane(s, x(b), x(a), st); };
      const from = front[1] + 0.1;
      const w = (step - 0.06 - from - 0.62) / 3;
      const low = [[from, from + 0.6, CN_PANE], [from + 0.62, from + 0.62 + w - 0.02, CN_VENT], [from + 0.62 + w, from + 0.62 + 2 * w - 0.02, CN_VENT], [from + 0.62 + 2 * w, step - 0.06, CN_PANE]] as const;
      const high = (a: number, b: number): Array<[number, number, PaneStyle]> => {
        const n = Math.max(1, Math.round((b - a) / 1.3));
        return Array.from({ length: n }, (_, i) => [a + ((b - a) * i) / n + 0.01, a + ((b - a) * (i + 1)) / n - 0.01, i === 1 ? { ...CN_HIGH, vent: 2.43, surroundMat: "frame" } : CN_HIGH]);
      };
      if (dress) {
        const of = (list: CnDress["low"], plain: PaneStyle, vent: PaneStyle): Array<readonly [number, number, PaneStyle]> => list.map(([a, b, v]) => [a, b, v ? vent : plain] as const);
        const vent: PaneStyle = { ...CN_HIGH, vent: 2.43, surroundMat: "frame" };
        for (const s of [-1, 1]) panes(s, of(dress.low, CN_PANE, CN_VENT));
        panes(-1, of(dress.high.left, CN_HIGH, vent)); panes(1, of(dress.high.right, CN_HIGH, vent));
      } else { panes(1, low); panes(-1, low); panes(-1, high(crown + 0.06, rearEnd - 0.04)); }
      if (dress) { /* its own panes, above */ }
      else if (third) { panes(1, high(crown + 0.1, third[0] - 0.06)); panes(1, high(third[1] + 0.06, rearEnd - 0.04)); }
      else panes(1, high(crown + 0.1, rearEnd - 0.04));
      // over the middle door the sill (on the left) and the head climb to the raised rear
      sidePaint(c, -1, "body", [[step + 0.1, CN.sill], [crown, CN.sill], [crown, CN.high]], 0.005);
      const sill = (u: number): number => CN.sill + ((u - step) / (crown - step)) * (CN.high - CN.sill);
      const head = (u: number): number => CN.head + ((u - step) / (crown - step)) * (CN.top - CN.head);
      const [g0, g1] = [step + 0.02, crown - 0.02];
      sidePaint(c, -1, "glass", [[g0, sill(g0) + 0.05], [g1, sill(g1) + 0.05], [g1, CN.head - 0.002], [g0, CN.head - 0.045]].map(([u, y]) => [u, y] as Pt), 0.02);
      for (const s of [-1, 1]) {
        sidePaint(c, s, "band", [[step + 0.05, CN.head], [crown, CN.head], [crown, head(crown) - 0.014]], 0.006);
        // the slope under the driver's window, and the front's colour behind it, swept back to the sill
        const strip = s > 0 ? front[0] - 0.02 : front[1] + 0.02;
        const line = (u: number): number => CN_LINE[0] + ((front[1] - u) / (front[1] - front[0])) * (CN_LINE[1] - CN_LINE[0]);
        sidePaint(c, s, "front", s > 0 ? [[0.44, CN.rub[1]], [strip, CN.rub[1]], [strip, 1.26], [0.44, 1.24]] : [[0.44, CN.rub[1]], [strip, CN.rub[1]], [strip, line(strip)], [front[0], line(front[0])], [0.44, 1.24]], 0.006);
        const q: Pt[] = [[front[1] + 0.02, 1.02], [front[1] + 0.18, 1.02], [front[1] + 0.42, 1.14], [front[1] + 0.62, 1.32], [front[1] + 0.8, CN.sill - 0.01], [front[1] + 0.02, CN.sill - 0.01]];
        sidePaint(c, s, "front", q, 0.007);
        d.sideShape(s, "front", [[x(front[1]), CN.rub[1]], [x(front[1] + 0.2), CN.rub[1]], [x(front[1] + 0.8), CN.sill], [x(front[1]), CN.sill]]);
      }
      // the driver's window
      const f0 = front[0] - 0.02;
      sidePaint(c, -1, "glass", [[front[1], 1.68], [0.62, 1.34], [f0 + 0.02, 2.48], [front[1], 2.54]], 0.014);
      sidePaint(c, -1, "front", [[0.43, 0.76], [0.8, 0.67], [1.5, 0.635], [1.66, CN.rub[0]], [0.43, CN.rub[0]]], 0.006);
      // the engine's grille low on the left, its flap's drip rail on both sides
      d.fit("engine grille", x(L - 0.75), () => {
        const [a, b] = [x(L - CN_TAIL - 0.06), x(L - 1.02)];
        for (const s of [-1, 1]) sideSlab(c.m(), "rub", c.frame, s, x(L - CN_TAIL - 0.02), x(L - 1.1), 1.29, 1.33, 0.02);
        sideSlab(c.m(), "slot", c.frame, -1, b, a, 0.68, 1.23, 0.006);
        for (let i = 0; i < 9; i++) sideSlab(c.m(), "body", c.frame, -1, b, a, 0.69 + i * 0.06, 0.722 + i * 0.06, 0.016);
      });
      // the raised roof: one slope over the middle door, then level and falling a little to the tail
      d.roofItem(x(rearEnd), x(step + 0.75), -1.2575, 1.2575, CN.eave - 0.05, 3.09, "body");
      d.fit("raised roof", x((crown + L) / 2), () => {
        const row = (u: number, top: number): Vec3[] => { const r = raised(top).map(([z, y]): Vec3 => [x(u), y, z]); return [...r.slice(0, -1).map(([a, y, z]): Vec3 => [a, y, -z]), ...[...r].reverse()]; };
        // at its foot sunk just under the low roof, its sides still off the body's
        const foot = row(step - 0.02, 2.88).map(([a, y, z]): Vec3 => [a, y, z]);
        loft(c.m(), () => "body", [foot, row(crown, CN.crown), row(rearEnd, CN.tail)]);
      });
      if (dress) dress.roof(c);
      else if (o.cng) {
        fairing(c, "gas tanks", "pod", 2.3, step + 0.55, { half: 1.12, base: 2.86, top: 3.5, r: 0.24, ramp: [0.5, 0.6] });
      } else hatches(c, [[2.7, 0.9, 0.5, 2.84, 2.96, "grille"], [4.0, 0.7, 0.4, 2.84, 2.96, "vent"], [5.5, 0.7, 0.4, 2.84, 2.96, "vent"]]);
      if (!dress) hatches(c, [[crown + 0.45, 0.7, 0.4, 3.05, 3.17, "vent"], [L - 2.6, 1.2, 0.55, 3.04, 3.16, "grille"]]);
      dress?.sides?.(c);
      boxMirrors(c);
    },
  };
}

/** The colours the CN 12's own fittings add to a livery. */
export const CN_TRIM = { band: "#15181c", rub: "#26282b", seam: "#4c5054", slot: "#33312d", lampGlass: "#c9d2d8", lampRedRing: "#c8202c", emblem: "#c9ced2" };

// the CN 8.5: the CN 12's ends on a short body

/** A sign on side `s` in its own axes: a to the reader's right of `mid`, b up from y; convex pieces in `mat`. */
function sign(c: CityCtx, s: number, mat: string, mid: number, y: number, pieces: readonly Pt[][], proud: number): void {
  const at = (p: Pt): Vec3 => [c.x(mid) + s * p[0], y + p[1], s * (halfWidth(c.frame.section, y + p[1]) + proud)];
  c.m().facets(mat, pieces.flatMap((p) => p.slice(2).flatMap((q, i) => [at(p[0]!), at(p[i + 1]!), at(q)])), [0, 0, s]);
}

/** The strip between two radii about a centre, from angle a0 to a1 (degrees) in k steps. */
function arc([cx, cy]: Pt, r0: number, r1: number, a0: number, a1: number, k: number): Pt[][] {
  const p = (r: number, i: number): Pt => { const a = ((a0 + ((a1 - a0) * i) / k) * Math.PI) / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
  return Array.from({ length: k }, (_, i) => [p(r0, i), p(r1, i), p(r1, i + 1), p(r0, i + 1)]);
}

const SIGN = 0.014;

/** The IDOL sign: three quarters of a ring, a hollow square in the open one, the name beside it; 1.1 m long. */
function idolSign(c: CityCtx, s: number, mid: number): void {
  c.d.fit("idol sign", c.x(mid), () => {
    const r = 0.21;
    const at: Pt = [-0.4, r];
    sign(c, s, "sign", mid, 1.14, arc(at, r * 0.46, r, 90, 360, 9), SIGN);
    const [a, b, t] = [at[0] + 0.035, at[0] + r, 0.022];
    const [e, f] = [at[1] + 0.035, at[1] + r];
    sign(c, s, "sign", mid, 1.14, [[[a, e], [b, e], [b, e + t], [a, e + t]], [[a, f - t], [b, f - t], [b, f], [a, f]], [[a, e + t], [a + t, e + t], [a + t, f - t], [a, f - t]], [[b - t, e + t], [b, e + t], [b, f - t], [b - t, f - t]]], SIGN);
    sideText(c, s, "sign", "idol", mid - s * 0.22, 1.15, 0.26, 0.13, SIGN, 0.12);
  });
}

/** The region's sign beside it: three sweeping lines and its name on two rows; 1.1 m long. */
function regionSign(c: CityCtx, s: number, mid: number): void {
  c.d.fit("region sign", c.x(mid), () => {
    const lines = [0, 1, 2].flatMap((i) => arc([-0.05, 0.56 - i * 0.012], 0.52 - i * 0.06, 0.54 - i * 0.06, 188, 250 - i * 6, 5));
    sign(c, s, "sign", mid, 1.08, lines.map((p) => p.map(([a, b]): Pt => [a, b])), SIGN);
    // the font has no accented y: its accent is a stroke of its own
    sideText(c, s, "sign", "Liberecky", mid - s * 0.15, 1.4, 0.15, 0.085, SIGN, 0.12);
    sign(c, s, "sign", mid, 1.08, [[[0.578, 0.436], [0.598, 0.43], [0.628, 0.472], [0.602, 0.476]]], SIGN);
    sideText(c, s, "sign", "kraj", mid - s * 0.33, 1.2, 0.15, 0.085, SIGN, 0.12);
  });
}

export type Cn85Livery = "idol" | "arriva" | "kad";

/** The CN 8.5's sizes (the maker's leaflet and its floor plan): length, axles and doors in metres from the nose. */
export const CN85 = { length: 8.4, axles: [2.35, 5.95], doors: [[0.71, 1.56], [3.57, 4.81]] } as const;

const CN85_SIDES: Record<Cn85Livery, (c: CityCtx) => void> = {
  idol: (c) => {
    // on the left both between the wheels; on the door side one ahead of the middle door and one behind it
    idolSign(c, -1, 3.45); regionSign(c, -1, 4.75);
    idolSign(c, 1, 2.8); regionSign(c, 1, 5.6);
  },
  arriva: (c) => { for (const s of [-1, 1]) c.d.fit("arriva lettering", c.x(2.7), () => sideText(c, s, "white", "arriva", 2.75, 1.2, 0.27, 0.15, SIGN, 0.115)); },
  kad: (c) => {
    for (const s of [-1, 1]) c.d.fit("kad lettering", c.x(2.7), () => {
      sideText(c, s, "sign", "KAD", 2.75, 1.22, 0.3, 0.24, SIGN, 0.2);
      sign(c, s, "sign", 2.75, 1.1, [[[-0.42, 0], [0.42, 0], [0.42, 0.045], [-0.42, 0.045]]], SIGN);
    });
  },
};

const CN85_BONNET: Partial<Record<Cn85Livery, CnDress["bonnet"]>> = { idol: { mat: "white", text: "\u010cSAD Liberec a.s." } };

export function sorCn85(base: WorldBusSpec, livery: Cn85Livery): WorldBusSpec {
  const end = CN85.length - CN_TAIL - 0.04;
  return sorCn12(base, {
    cng: false, length: CN85.length, doors: CN85.doors,
    dress: {
      name: "SOR CN 8.5",
      route: livery === "arriva" ? ["60", "H. BROD", "60"] : livery === "kad" ? ["", "JILEMNICE", ""] : ["81", "LIBEREC", "81"],
      ...(CN85_BONNET[livery] ? { bonnet: CN85_BONNET[livery]! } : {}),
      low: [[1.66, 2.22, false], [2.24, 3.51, true]],
      high: { left: [[4.87, 6.08, true], [6.1, 7.31, true], [7.33, end, false]], right: [[4.91, 5.72, false], [5.74, 7.01, true], [7.03, end, false]] },
      roof: (c) => {
        hatches(c, [[2.35, 1.1, 0.5, 2.84, 2.96, "grille"], [7.35, 0.6, 0.4, 3.04, 3.14, "vent"]]);
        fairing(c, "air conditioning", "pod", 5.2, 6.75, { half: 0.85, base: 3.07, top: 3.27, r: 0.12, ramp: [0.3, 0.15] });
      },
      sides: CN85_SIDES[livery],
    },
  });
}

// --- the NS --------------------------------------------------------------------------------

const NS = { floor: 0.27, skirt: 0.55, sill: 1.08, head: 2.45, eave: 2.83, crown: 3.05 } as const;
const NS_JOIN: Pt[] = [[0.27, 0.44], [2.46, 0.44], [2.6, 0.56], [2.83, 0.86], [2.94, 1.05], [3.05, 1.45]];
const NS_TAIL: Pt[] = [[0.27, 0.36], [2.2, 0.36], [3.05, 0.55]];
/** The hoop's front and back edge down the pillar, d by height; at its foot it turns back to the skirt. */
const HOOP: { front: Pt[]; back: Pt[] } = {
  front: [[0.3, 0.42], [0.4, 0.3], [0.5, 0.22], [0.8, 0.165], [1.9, 0.2], [2.3, 0.25], [2.6, 0.38], [2.83, 0.6], [2.94, 0.76], [3.05, 1.15]],
  back: [[0.3, 0.44], [0.5, 0.44], [0.8, 0.28], [1.2, 0.265], [1.9, 0.3], [2.3, 0.36], [2.6, 0.54], [2.83, 0.86], [2.94, 1.05], [3.05, 1.45]],
};

const nsFront: BusFace = {
  bands: [[NS.floor, NS.eave, "face"]],
  roof: "face",
  face: {
    dJoin: 1.45, joinBack: NS_JOIN, dSide: 0.3,
    profile: [[0.27, 0.09], [0.36, 0.03], [0.5, 0.005], [0.75, 0], [1.2, 0.01], [2.0, 0.05], [2.3, 0.09], [2.55, 0.17], [2.75, 0.3], [2.83, 0.38], [2.94, 0.56], [3.0, 0.74], [3.05, 1.15]],
    corner: [[0.27, 0.34], [2.3, 0.32], [2.83, 0.4], [3.05, 0.4]], cornerDepth: [[0.27, 0.2], [2.3, 0.2], [2.83, 0.2], [2.94, 0.16], [3.05, 0.1]],
    bulge: [[0.27, 0.1], [2.83, 0.09], [3.05, 0.03]],
    cols: [3, 2, 1, 1], tolerance: 0.035, rows: [0.4, 0.8, 1.2, 1.9, 2.3, 2.6],
    roofFrom: NS.eave, panes: [],
    paint: [
      { mat: "smile", ...HOOP, top: 4 },
    ],
    layers: [{ mat: "glass", name: "windscreen", where: { face: true, y: [1.2, 2.8] }, inside: (q) => q.y >= 1.2 && q.y <= 2.8 && Math.abs(q.u) <= 2 && q.d <= edgeAt(HOOP.front, q.y) - 0.02 && Math.abs(q.u) <= 1.78 }],
    fittings: (m, n) => {
      const on = (mat: string, p: readonly Pt[], proud: number): void => { for (const q of both(p)) patch(m, n, mat, toU(n, q), proud); };
      m.scope("nose", () => {
        // the V under the black, running over the lamp pods out to the hoop
        on("vee", [[0, 0.63], [0.76, 0.795], [0.76, 0.915], [0, 0.745]], 0.02);
        on("vee", [[0.76, 0.795], [1.21, 0.97], [1.21, 1.04], [0.76, 0.915]], 0.02);
        // the bowl and its legs either side of the black mouth
        on("bowl", [[0, 0.49], [0.42, 0.49], [0.66, 0.64], [0.76, 0.795], [0, 0.63]], 0.012);
        on("bowl", [[0.42, 0.49], [0.55, 0.44], [0.72, 0.45], [0.66, 0.64]], 0.012);
        on("bowl", [[0.55, 0.44], [0.69, 0.29], [0.8, 0.29], [0.72, 0.45]], 0.012);
        on("housing", [[0.72, 0.45], [1.215, 0.61], [1.21, 0.97], [0.76, 0.795], [0.66, 0.64]], 0.016);
      });
      m.scope("lamps", () => {
        for (const s of [-1, 1]) {
          for (const [a, y] of [[1.1, 0.895], [1.03, 0.868], [0.96, 0.84], [0.9, 0.814], [0.84, 0.787], [0.79, 0.752], [0.75, 0.706], [0.72, 0.655]] as const) patch(m, n, "lampHead", toU(n, disc(0.021, 5).map(([p, q]): Pt => [s * a + p, y + q])), 0.022);
          roundLamp(n, "lampHead", s * 1.02, 0.71, 0.064, 0.028);
          roundLamp(n, "lampGlass", s * 0.85, 0.62, 0.056, 0.028);
          n.plate("lampGlass", s * 0.94, 0.42, disc(0.035, 8), 0.012, 0.03);
        }
      });
      m.scope("badge", () => sorBadge(n, 0.87, 0.17, 0.014));
      m.scope("plate", () => {
        n.plate("frame", 0, 0.385, [[-0.28, -0.07], [0.28, -0.07], [0.28, 0.065], [-0.28, 0.065]], 0.02, 0.05);
        n.plate("plate", 0, 0.39, [[-0.26, -0.055], [0.26, -0.055], [0.26, 0.055], [-0.26, 0.055]], 0.026, 0.02);
      });
      m.scope("display", () => display(m, n, "35", "CENTRUM", [-0.6, 0.18], 2.5, 0.17));
      wipers(m, n, [[[-0.72, 1.1], [-0.2, 1.36]], [[-0.62, 1.35], [0.35, 1.37]], [[0.8, 1.1], [0.35, 1.28]], [[0.72, 1.27], [-0.2, 1.25]]]);
    },
  },
};

const nsRear: BusFace = {
  bands: [[NS.floor, NS.skirt, "skirt"], [NS.skirt, 2.9, "tailPost"]],
  roof: "tailPost",
  face: {
    dJoin: 0.55, joinBack: NS_TAIL, dSide: 0.3,
    profile: [[0.27, 0.05], [0.4, 0.01], [0.74, 0], [0.8, 0.02], [1.6, 0.05], [2.68, 0.13], [2.83, 0.16], [2.94, 0.2], [3.05, 0.34]],
    corner: [[0.27, 0.2], [2.7, 0.18], [3.05, 0.25]], cornerDepth: [[0.27, 0.16], [2.7, 0.16], [2.94, 0.14], [3.05, 0.06]],
    bulge: [[0.27, 0.07], [2.8, 0.05], [3.05, 0.02]],
    cols: [2, 2, 1, 1], tolerance: 0.05, rows: [0.4, 0.74, 1.62, 2.68], roofFrom: 2.9, panes: [],
    layers: [
      { mat: "housing", name: "lamp panels", where: { y: [0.74, 1.62] }, inside: (q) => q.y >= 0.74 && q.y <= 1.62 && q.d < 0.32 },
      { mat: "face", name: "bumper corners", where: { y: [NS.floor, 0.8] }, inside: (q) => q.y <= 0.8 && q.d < 0.32 },
      { mat: "panel", name: "engine flap", where: { face: true, y: [0.74, 1.65] }, inside: (q) => Math.abs(q.u) <= 0.96 && q.y >= 0.74 && q.y <= 1.65 },
      { mat: "skirt", name: "bumper", where: { face: true, y: [NS.floor, 0.74] }, inside: (q) => Math.abs(q.lat) <= 0.9 + (q.y - 0.3) * 0.16 && q.y <= 0.74 },
      // the black rear window's band, dipping in a V over the flap
      { mat: "band", name: "window band", where: { face: true, y: [1.4, 2.68] }, inside: (q) => Math.abs(q.lat) <= 1.045 && q.y <= 2.68 && q.y >= 1.44 + 0.17 * Math.min(1, Math.abs(q.lat) / 0.95) },
      { mat: "glass", name: "window", where: { face: true, y: [1.74, 2.63] }, inside: (q) => q.lat >= -0.25 && q.lat <= 1.0 && q.y >= 1.74 && q.y <= 2.63 },
    ],
    fittings: (m, n) => {
      m.scope("louvre", () => {
        const [a, b] = [-0.97, -0.4];
        patch(m, n, "frame", toU(n, [[a, 1.8], [b, 1.8], [b, 2.62], [a, 2.62]]), 0.006);
        for (let i = 0; i < 7; i++) n.plate("grille", (a + b) / 2, 1.87 + i * 0.112, [[a / 2 - b / 2 + 0.02, -0.034], [b / 2 - a / 2 - 0.02, -0.034], [b / 2 - a / 2 - 0.02, 0.034], [a / 2 - b / 2 + 0.02, 0.034]], 0.026, 0.03);
        patch(m, n, "frame", toU(n, [[-0.33, 1.6], [-0.31, 1.6], [-0.31, 2.66], [-0.33, 2.66]]), 0.006);
      });
      m.scope("camera hood", () => n.plate("frame", 0, 2.75, [[-0.2, -0.05], [0.2, -0.05], [0.13, 0.05], [-0.13, 0.05]], 0.06, 0.1));
      m.scope("tail lamps", () => {
        for (const s of [-1, 1]) {
          for (const [mat, y] of [["lampAmber", 1.42], ["lampRed", 1.2], ["lampRed", 0.98]] as const) roundLamp(n, mat, s * 1.16, y, 0.078);
          roundLamp(n, "lampRed", s * 1.13, 2.76, 0.062);
        }
      });
      m.scope("flap", () => {
        sorBadge(n, 1.57, 0.24, 0.012, 0);
        n.plate("frame", 0, 1.12, disc(1, 12).map(([a, b]): Pt => [a * 0.12, b * 0.045]), 0.012, 0.03);
        for (const p of [[[-0.36, 0.76], [-0.29, 0.98], [-0.27, 0.98], [-0.34, 0.76]], [[0.34, 0.76], [0.27, 0.98], [0.29, 0.98], [0.36, 0.76]], [[-0.29, 0.965], [0.29, 0.965], [0.29, 0.98], [-0.29, 0.98]]] as Pt[][]) patch(m, n, "seam", toU(n, p), 0.004);
        n.plate("frame", 0, 0.86, [[-0.27, -0.07], [0.27, -0.07], [0.27, 0.065], [-0.27, 0.065]], 0.02, 0.05);
        n.plate("plate", 0, 0.865, [[-0.26, -0.055], [0.26, -0.055], [0.26, 0.055], [-0.26, 0.055]], 0.026, 0.02);
        letter(m, n, "seam", "SOR NS 12", -0.68, 0.84, 0.05);
        n.plate("lampRedRing", -0.8, 1.38, disc(0.095, 12), 0.008, 0.03);
        n.plate("plate", -0.8, 1.38, disc(0.072, 12), 0.012, 0.03);
        letter(m, n, "frame", "80", -0.8, 1.35, 0.06, 0.015);
      });
      m.scope("route number", () => letter(m, n, "signText", "35", 0.62, 2.1, 0.2, 0.006));
    },
  },
};

/** The windscreen's visor and the cap on the tail: [d behind the tip, top] rows of a hump on the roof, painted by row. */
function roofCap(c: CityCtx, group: string, end: 1 | -1, rows: ReadonlyArray<readonly [number, number, number]>, mat: (j: number) => string, plan: number): void {
  const X = (d: number): number => (end > 0 ? c.nose - d : c.tail + d);
  c.d.fit(group, X(rows[1]![0]), () => {
    const line = rows.map(([d, top, half], j): Vec3[] => {
      const bend = j === rows.length - 1 ? 0 : plan * Math.max(0, 1 - j / 3);
      return hump(half, NS.eave + 0.02, Math.max(top, NS.eave + 0.04), Math.min(0.2, Math.max(0.015, (top - NS.eave - 0.02) * 0.9)), 4).map(([z, y]) => [X(d + bend * Math.pow(Math.abs(z) / half, 2.5)), y, z]);
    });
    loft(c.m(), mat, line);
    // the front edge, closed down into the roof
    const f = line[0]!;
    const low = f.map(([a, y, z]): Vec3 => [a - end * 0.02, Math.min(y, NS.eave + 0.02) - 0.03, z]);
    for (let i = 0; i + 1 < f.length; i++) c.m().facets(mat(0), [f[i]!, f[i + 1]!, low[i + 1]!, f[i]!, low[i + 1]!, low[i]!], [end, 0, 0]);
  });
}

/** The mirrors: a thick arm out of the roof's edge, bent forward and down into a long rounded head. */
function trunkMirrors(c: CityCtx): void {
  c.d.fit("mirrors", c.nose, () => {
    const m = c.m();
    for (const s of [-1, 1]) {
      // [u, y, half depth along the bus, half width], centre z by point
      const path: Array<readonly [number, number, number, number, number]> = [[0.82, 2.72, 0.05, 0.045, 1.2], [0.45, 2.77, 0.055, 0.05, 1.285], [0.2, 2.74, 0.06, 0.055, 1.285], [0.05, 2.6, 0.1, 0.075, 1.265], [0.03, 2.4, 0.125, 0.09, 1.25], [0.05, 2.12, 0.12, 0.09, 1.25], [0.09, 1.96, 0.06, 0.06, 1.25]];
      const ring = (i: number): Vec3[] => {
        const [u, y, r, w, z] = path[i]!;
        const [p, q] = [path[Math.max(0, i - 1)]!, path[Math.min(path.length - 1, i + 1)]!];
        const [dx, dy] = [p[0] - q[0], q[1] - p[1]];
        const l = Math.hypot(dx, dy);
        return Array.from({ length: 8 }, (_, k): Vec3 => { const a = (k * Math.PI) / 4 + Math.PI / 8; return [c.x(u) + (-dy / l) * r * Math.cos(a), y + (dx / l) * r * Math.cos(a), s * (z + w * Math.sin(a))]; });
      };
      for (let i = 0; i + 1 < path.length; i++) {
        const [A, B] = [ring(i), ring(i + 1)];
        const mid = [...A, ...B].reduce((t, p): Vec3 => [t[0] + p[0] / 16, t[1] + p[1] / 16, t[2] + p[2] / 16], [0, 0, 0] as Vec3);
        for (let k = 0; k < 8; k++) {
          const q = [A[k]!, A[(k + 1) % 8]!, B[(k + 1) % 8]!, B[k]!];
          const o = q.reduce((t, p): Vec3 => [t[0] + p[0] / 4 - mid[0] / 4, t[1] + p[1] / 4 - mid[1] / 4, t[2] + p[2] / 4 - mid[2] / 4], [0, 0, 0] as Vec3);
          // both halves of a twisted cell turned the way the whole cell faces
          const [e, f] = [[2, 0], [3, 1]].map(([a, b]) => [0, 1, 2].map((i) => q[a!]![i]! - q[b!]![i]!)) as [Vec3, Vec3];
          const w: Vec3 = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
          const turn = w[0] * o[0] + w[1] * o[1] + w[2] * o[2] < 0 ? -1 : 1;
          m.facets("frame", [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [w[0] * turn, w[1] * turn, w[2] * turn]);
        }
      }
      const e = ring(path.length - 1);
      m.facets("frame", e.slice(2).flatMap((p, k) => [e[0]!, e[k + 1]!, p]), [0, -1, 0]);
      block(m, "glass", c.x(0.05) - 0.14, c.x(0.05) - 0.11, 2.12, 2.48, ...(s > 0 ? [1.185, 1.315] : [-1.315, -1.185]) as [number, number]);
    }
  });
}

/** The white (or coloured) edge arching over the front wheel and down to the skirt, the black behind the door ahead of it. */
function frontArch(c: CityCtx, s: number, u: number, r: number): void {
  const [r0, r1] = [r + 0.15, r + 0.25];
  const ay = r;
  const P = (rr: number, a: number): Pt => [u - rr * Math.cos(a), Math.min(NS.sill, ay + rr * Math.sin(a))];
  const n = 5;
  const [a0, a1] = [0.17, Math.PI / 2 + 0.1];
  for (let i = 0; i < n; i++) {
    const [p, q] = [a0 + ((a1 - a0) * i) / n, a0 + ((a1 - a0) * (i + 1)) / n];
    sidePaint(c, s, "waist", [P(r0, p), P(r1, p), P(r1, q), P(r0, q)], 0.006);
  }
}

/** What the NS stands on: the kit's low floor, the livery, the doors. */
export function sorNs(base: WorldBusSpec, o: { long: boolean; cng: boolean; length: number }): WorldBusSpec {
  const L = o.length;
  const end = L - 0.62;
  const door: DoorStyle = { bottom: 0.31, top: NS.head, leafMat: "frame", panes: [[0.42, 2.37]], leaves: 2 };
  const a0 = base.axles[0]!.at;
  const joint = base.bodies && base.bodies.length > 1 ? [base.bodies[0]![1], base.bodies[1]![0]] : null;
  return {
    ...base,
    floor: NS.floor, belt: NS.sill, eave: NS.eave + 0.06, tumble: 0.008, roofEdge: 0.15,
    front: { from: 1.9, rake: 0.42, chamfer: [0.25, 0.3] }, rear: { from: 0.8, rake: 0.14, chamfer: [0.16, 0.2] },
    paint: [
      [-1, 0.2, NS.floor, 0.72, "bowl"], [-1, 0.2, 0.72, NS.eave, "face"], [0.2, 0.36, NS.floor, NS.eave, "smile"],
      [0.36, a0, NS.floor, NS.sill, "face"],
      [1.7, L + 1, NS.floor, NS.skirt, "skirt"],
      [a0, end + 0.1, NS.skirt, NS.sill - 0.05, "waist"], [a0, end, NS.sill - 0.05, NS.sill, "line"],
      [0.36, end, NS.sill, NS.eave, "band"],
      [end, L + 1, NS.skirt, NS.eave, "tailPost"],
      [0.36, L + 1, NS.eave, 2.96, "roofEdge"],
    ],
    door, windows: [], displays: false, mirrors: "none",
    screen: { y0: 1.15, y1: 2.8, half: 1.15 }, back: { window: [1.65, 2.66, 1.05], lamps: 1.0 },
    detail: true, faces: { front: nsFront, rear: nsRear },
    extras: (c, s) => {
      const { x, d } = c;
      const pane = (v: boolean): PaneStyle => ({ glass: [NS.sill + 0.05, NS.head], inset: 0.02, ...(v ? { vent: 2.08, surroundMat: "frame" } : {}) });
      const run = (side: number, a: number, b: number): void => {
        if (b - a < 0.35) return;
        const n = Math.max(1, Math.round((b - a) / 1.45));
        for (let i = 0; i < n; i++) d.pane(side, x(a + ((b - a) * (i + 1)) / n - 0.015), x(a + ((b - a) * i) / n + 0.015), pane((b - a) / n > 0.9));
      };
      const holes = [...s.doors.map(([a, b]): [number, number] => [a - 0.05, b + 0.05]), ...(joint ? [[joint[0]! - 0.12, joint[1]! + 0.12] as [number, number]] : [])].sort((a, b) => a[0] - b[0]);
      let at = holes[0]![1] + 0.12;
      for (const [a, b] of [...holes.slice(1), [end - 0.05, end] as [number, number]]) { run(1, at, a); at = b; }
      // the left: the driver's window, then the row, ending at the engine's louvres
      const left = L - 1.18;
      d.pane(-1, x(1.55), x(0.5), { glass: [1.2, NS.head + 0.1], inset: 0.02 });
      if (joint) { run(-1, 1.62, joint[0]! - 0.12); run(-1, joint[1]! + 0.12, left); } else run(-1, 1.62, left);
      d.fit("engine louvres", x(L - 0.85), () => {
        for (const [y0, k] of [[1.35, 8], [2.5, 2]] as const) {
          sideSlab(c.m(), "frame", c.frame, -1, x(L - 0.66), x(L - 1.12), y0 - 0.03, y0 + k * 0.13, 0.01);
          for (let i = 0; i < k; i++) sideSlab(c.m(), "grille", c.frame, -1, x(L - 0.69), x(L - 1.09), y0 + i * 0.13, y0 + i * 0.13 + 0.075, 0.024);
        }
      });
      for (const side of [-1, 1]) {
        frontArch(c, side, a0, s.wheelRadius);
        // the skirt's colour swings up behind the black at the tail
        sidePaint(c, side, "tailPost", [[end - 0.28, NS.sill], [end, NS.sill], [end, NS.sill + 0.3], [end - 0.08, NS.sill + 0.12]], 0.006);
        d.sideShape(side, "smile", [[x(0.3), NS.floor], [x(0.17), NS.floor], [x(0.2), 1.9], [x(0.3), 1.9]]);
        d.sideShape(side, "smile", [[x(0.3), 1.9], [x(0.2), 1.9], [x(0.6), NS.eave], [x(0.76), NS.eave]]);
        // the hoop over the roof's edge, behind the face
        const [f, b] = [HOOP.front, HOOP.back].map((e) => (y: number): number => edgeAt(e, y));
        const ys = [2.6, 2.72, 2.82];
        for (let i = 0; i + 1 < ys.length; i++) {
          const [p, q] = [ys[i]!, ys[i + 1]!];
          if (b!(q) > edgeAt(NS_JOIN, q)) sidePaint(c, side, "smile", [[f!(p), p], [b!(p), p], [b!(q), q], [f!(q), q]], 0.006);
        }
      }
      // the black visor over the windscreen, the hoop over the roof, the roof's hump falling behind it
      const front: Array<readonly [number, number, number]> = [[0.4, 2.88, 0.98], [0.62, 3.02, 1.07], [0.9, 3.13, 1.13], [1.2, 3.2, 1.16], [1.42, 3.235, 1.17], [2.1, 3.2, 1.17], [3.1, 3.03, 1.16]];
      d.roofItem(x(1.6), x(0.65), -1.15, 1.15, 2.95, 3.2, "face");
      roofCap(c, "visor", 1, front, (j) => (j < 3 ? "face" : j === 3 ? "smile" : "pod"), 0.3);
      roofCap(c, "tail cap", -1, [[0.26, 3.0, 1.12], [0.3, 3.14, 1.17], [0.5, 3.2, 1.18], [0.9, 3.17, 1.18], [1.7, 3.02, 1.16]], () => "cap", 0.05);
      const pods: Array<[string, number, number, number, number, number]> = o.cng
        ? [["gas tanks", 3.4, o.long ? 9.2 : 7.8, 1.12, 3.42, 0.14]]
        : [["air conditioning", o.long ? 4.2 : 5.4, o.long ? 7.0 : 8.4, 0.95, 3.17, 0.1]];
      if (o.long) pods.push(["air conditioning", 11.9, 14.3, 0.95, 3.17, 0.1]);
      for (const [name, u0, u1, half, top, r] of pods) fairing(c, name, "pod", u0, u1, { half, base: 3.0, top, r, ramp: [0.5, 0.5] });
      trunkMirrors(c);
      if (o.cng) d.fit("cng label", x(L - 0.5), () => {
        const [u, y, r] = [L - 0.45, 0.82, 0.09];
        for (const side of [-1, 1]) c.m().facets("cngGreen", ([[u - r * 1.3, y], [u, y - r], [u + r * 1.3, y], [u - r * 1.3, y], [u + r * 1.3, y], [u, y + r]] as Pt[]).map(([a, b]): Vec3 => [x(a), b, side * (c.hw + 0.006)]), [0, 0, side]);
      });
    },
  };
}

export const NS_TRIM = { cngGreen: "#2f9a48", panel: "#f0f1ef", seam: "#8a8f94", lampGlass: "#c9d2d8", lampRedRing: "#c8202c", signText: "#ffc93a" };
