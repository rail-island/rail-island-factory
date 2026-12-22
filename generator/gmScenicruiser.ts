// The GM PD-4501 Scenicruiser (docs/models/recognisable-buses.md): Greyhound's split-level
// coach as the preserved one shows it in assets/gm-scenicruiser/. The low front saloon with its
// blue domed roof ends in a face (busFace.ts); the raised deck is a shell of its own whose
// raked, divided windscreen is a second face; one tail closes both.
//
// u is metres from the nose, y above the road, read off the side-on photograph with a projective
// fit: 79.5 px/m at the nose, 95 px/m at the tail, the length 12.2 m and the lower roof 2.95 m
// given. On the front lat = -z, on the tail lat = +z.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { CabNose, Pt } from "./cabNose.ts";
import { drawFaceOn, joinAt, type BusFace } from "./busFace.ts";
import { box, disc, flat, laid, rect } from "./bristolLodekka.ts";
import { drawShell } from "./busBody.ts";
import { sidePoint, type BusFrame } from "./busKit.ts";
import type { CityCtx } from "./cityBuses.ts";
import { axleHousing, cornered, mirrored, sideMark } from "./oldBusParts.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { cap, framedWindow, glazed, moulding, RIDGE, ROUND } from "./usBusParts.ts";
import type { Band, WorldBusSpec } from "./worldBusKit.ts";

/** Metres from the nose: the axles, the door, the deck's foot; heights: the body's foot, the blue bands, the lower roof's edge, the crowns. */
export const SCENI = {
  axles: [1.67, 8.38, 9.69], door: [0.33, 0.94], deck: 3.3, foot: 0.34,
  stripe: [1.49, 1.63], line: [2.4, 2.52], eave: 2.44, roof: 2.95, crown: 3.4,
} as const;

const LIVERY = {
  body: "#eceeed", silver: "#b7bcc2", flute: "#dce0e4", shade: "#7e858c", archTrim: "#cfd3d7", blue: "#2c5f7c", ink: "#1f3f78",
  trim: "#d3d7db", bumper: "#c4c8cc", seam: "#7d838a", frame: "#a6acb2", mesh: "#4a4e53", rim: "#eeeeea", hub: "#2c5f7c",
  markerRed: "#c23a22", amber: "#d98a1f", marker: "#b7bcc2", white: "#f4f5f4",
};

const [S0, S1] = SCENI.stripe;
const [L0, L1] = SCENI.line;

/** Where the white field starts behind the saloon window, and the deck's own front. */
const WHITE = 3.88;

const PAINT: Band[] = [
  [-1, 13.2, SCENI.foot, SCENI.eave, "silver"],
  [-1, 13.2, SCENI.eave, 3, "blue"],
];

// ---------------------------------------------------------------------------
// the outlines of the raised deck

const HW = 1.22;
/** Where the sides begin to lean in: the crowns of the wheel arches. */
const BELT = 1.085;
/** The deck's section [z, y], half of it, from the lower roof's edge to its crown. */
const DECK_HALF: Array<[number, number]> = [[HW - 0.03, SCENI.eave], [HW - 0.07, 3.14], [HW - 0.15, 3.265], [HW - 0.4, 3.35], [0, SCENI.crown]];
const DECK_SECTION: Array<[number, number]> = [...DECK_HALF, ...DECK_HALF.slice(0, -1).map(([z, y]): [number, number] => [-z, y]).reverse()];
/** Both levels' section, for the tail. */
const TAIL_SECTION: Array<[number, number]> = [[-HW, SCENI.foot], [HW, SCENI.foot], [HW, BELT], ...DECK_SECTION, [-HW, BELT]];

/** The deck's front: two raked panes between white pillars, its foot swept forward over the blue roof. */
const DECK: BusFace = {
  bands: [[SCENI.eave, L1, "blue"], [L1, SCENI.crown, "body"]], roof: "body",
  face: {
    dJoin: 1.45, dSide: 0.6,
    profile: [[SCENI.eave, 0], [L1, 0.03], [2.7, 0.1], [3.0, 0.34], [3.14, 0.5], [3.265, 0.68], [3.35, 0.92], [SCENI.crown, 1.45]],
    corner: [[SCENI.eave, 0.4], [3.14, 0.4], [SCENI.crown, 0.4]], cornerDepth: [[SCENI.eave, 0.26], [3.14, 0.26], [3.31, 0.2], [SCENI.crown, 0]],
    bulge: 0.06, cols: [2, 2, 1, 1], tolerance: 0.08,
    rows: [L1, 2.7, 3.0, 3.14, 3.265, 3.35], roofFrom: SCENI.crown - 0.001,
    panes: [],
    fittings: (m, n) => {
      const right = cornered([[0.026, 2.72, 0.02], [1.0, 2.72, 0.12], [1.06, 2.86, 0.1], [0.97, 3.2, 0.2], [0.026, 3.24, 0.02]], 3);
      for (const p of [right, mirrored(right)]) glazed(m, n, p, 0.02, "glassDark");
    },
  },
};

// ---------------------------------------------------------------------------
// the greyhound

/** The painted dog's outline, running to +t: [t, y] in dog lengths from its hind paw, and each line's weight. */
const DOG: ReadonlyArray<readonly [number, readonly Pt[]]> = [
  [0.008, [[0.082, 0.1], [0.415, 0.184], [0.787, 0.218], [0.82, 0.227], [0.865, 0.22], [0.945, 0.186]]],
  [0.011, [[0.947, 0.183], [0.93, 0.166], [0.81, 0.172], [0.735, 0.147], [0.739, 0.117], [0.76, 0.1]]],
  [0.008, [[0.76, 0.1], [0.99, 0.089], [0.9, 0.078], [0.735, 0.061], [0.69, 0.082]]],
  [0.008, [[0.9, 0.078], [0.94, 0.052], [0.975, 0.055]]],
  [0.026, [[0.645, 0.13], [0.655, 0.092], [0.615, 0.066]]],
  [0.022, [[0.27, 0.038], [0.325, 0.05], [0.41, 0.112], [0.45, 0.12], [0.525, 0.096], [0.575, 0.072], [0.62, 0.066]]],
  [0.01, [[0.082, 0.1], [0.28, 0.137], [0.225, 0.066], [0.115, 0.055], [0.02, 0.03]]],
  [0.02, [[0.005, 0.012], [0.03, 0.013], [0.15, 0.038]]],
  [0.01, [[0.27, 0.036], [0.15, 0.036], [0.11, 0.006], [0.085, 0.022]]],
];

/** The dog as triangles, `size` long from (t0, y0). */
function dogLines(t0: number, y0: number, size: number): Pt[] {
  const out: Pt[] = [];
  for (const [w, line] of DOG) for (let i = 0; i + 1 < line.length; i++) {
    const [[ax, ay], [bx, by]] = [line[i]!, line[i + 1]!];
    const l = Math.hypot(bx - ax, by - ay);
    const [nx, ny] = [(-(by - ay) / l) * (w / 2), ((bx - ax) / l) * (w / 2)];
    const p = (x: number, y: number): Pt => [t0 + x * size, y0 + y * size];
    const [a, b, c, d] = [p(ax - nx, ay - ny), p(bx - nx, by - ny), p(bx + nx, by + ny), p(ax + nx, ay + ny)];
    out.push(a, b, c, a, c, d);
  }
  return out;
}

/** The cast dog on the nose, convex pieces in dog lengths about its middle. */
const EMBLEM: ReadonlyArray<readonly Pt[]> = ([
  [[300, 245], [395, 195], [400, 145], [340, 150], [270, 205]],
  [[395, 195], [500, 240], [540, 243], [605, 190], [600, 140], [400, 140]],
  [[600, 200], [650, 172], [715, 180], [737, 163], [650, 131], [600, 140]],
  [[575, 190], [590, 252], [752, 262], [755, 246], [610, 224]],
  [[130, 226], [130, 240], [305, 246], [290, 208], [205, 216]],
  [[165, 166], [175, 178], [225, 180], [345, 158], [340, 150], [225, 170]],
] as Pt[][]).map((p) => p.map(([x, y]): Pt => [(x - 440) / 630, (195 - y) / 630]));

/** "Greyhound", its letters far apart and leaning forward: triangles from t0 on, the letters `h` tall. */
function name(t0: number, y0: number, h: number, w: number, pitch: number): Pt[] {
  return strokeText("Greyhound", t0, y0, h, w, pitch - w, false, h * 0.13).map(([t, y]): Pt => [t + (y - y0) * 0.25, y]);
}

// ---------------------------------------------------------------------------
// the nose

const FRONT: BusFace = {
  bands: [[SCENI.foot, 0.87, "blue"], [0.87, S0, "silver"], [S0, S1 - 0.03, "blue"], [S1 - 0.03, SCENI.eave, "silver"]],
  roof: "blue",
  face: {
    dJoin: 1.7, dSide: 0.28,
    joinBack: [[SCENI.foot, 0.31], [SCENI.eave, 0.31], [2.6, 0.48], [2.75, 0.74], [2.86, 1.05], [SCENI.roof, 1.7]],
    profile: [[SCENI.foot, 0.12], [0.87, 0.045], [1.08, 0], [1.5, 0.01], [1.72, 0.045], [2.44, 0.15], [2.5, 0.165], [2.6, 0.24], [2.7, 0.36], [2.8, 0.56], [2.88, 0.86], [2.92, 1.15], [SCENI.roof, 1.68]],
    corner: [[SCENI.foot, 0.2], [1.72, 0.2], [2.5, 0.2], [2.7, 0.4], [SCENI.roof, 0.5]],
    cornerDepth: [[SCENI.foot, 0.17], [1.72, 0.15], [2.44, 0.13], [2.6, 0.18], [2.75, 0.24], [SCENI.roof, 0]],
    bulge: 0.025, cols: [2, 2, 1, 1], tolerance: 0.08,
    rows: [0.87, 1.08, S0, S1 - 0.03, 1.72, SCENI.eave + 0.03, 2.6, 2.75, 2.86], roofFrom: SCENI.eave + 0.03,
    panes: [],
    fittings: (m, n) => frontFittings(m, n),
  },
};

function frontFittings(m: MeshBuilder, n: CabNose): void {
  m.scope("windscreen", () => {
    const right = cornered([[0.02, 1.76, 0.02], [1.15, 1.76, 0.14], [1.11, 2.45, 0.2], [0.02, 2.5, 0.02]], 2);
    for (const p of [right, mirrored(right)]) glazed(m, n, p, 0.022, "glass");
    // the pantograph wipers, their blades upright
    for (const s of [-1, 1]) {
      const p = ([lat, y]: Pt): Vec3 => { const f = n.frameAt(lat, y); return [f.p[0] + 0.045, f.p[1], f.p[2]]; };
      const k = s > 0 ? 0 : 0.02;
      m.rod("trim", p([s * 0.72 + k, 1.56]), p([s > 0 ? 1.08 : -0.22, 2.06]), 0.014, 4);
      m.rod("black", p([s > 0 ? 1.08 : -0.23, 1.82]), p([s > 0 ? 1.02 : -0.24, 2.28]), 0.011, 4);
    }
  });
  // the route box standing out of the dome, its rounded pane, three lamps on its brow
  m.scope("route box", () => {
    const xf = n.at(0, 2.5).p[0] - 0.005;
    const at = (d: number) => ([lat, y]: Pt): Vec3 => [xf + d - (y - 2.5) * 0.25, y, -lat];
    const ring = cornered([[-0.68, 2.5, 0.02], [0.68, 2.5, 0.02], [0.61, 2.8, 0.14], [-0.61, 2.8, 0.14]], 3);
    flat(m, "trim", ring.map(at(0)), [1, 0, 0]);
    ring.forEach((p, i) => {
      const q = ring[(i + 1) % ring.length]!;
      flat(m, "trim", [at(0)(p), at(0)(q), at(-0.8)(q), at(-0.8)(p)], [0, (p[1] + q[1]) / 2 - 2.62, -(p[0] + q[0]) / 2]);
    });
    flat(m, "black", cornered([[-0.56, 2.545, 0.09], [0.56, 2.545, 0.09], [0.54, 2.735, 0.1], [-0.54, 2.735, 0.1]], 3).map(at(0.005)), [1, 0, 0]);
    for (const l of [-0.27, 0, 0.27]) flat(m, "markerRed", box(l - 0.06, l + 0.06, 2.757, 2.785).map(at(0.006)), [1, 0, 0]);
  });
  // the blue centre panel with the cast dog, two slanting bars a side
  m.scope("emblem", () => {
    laid(m, n, "blue", [[-0.29, S1 - 0.04], [0.29, S1 - 0.04], [0.23, 1.725], [-0.23, 1.725]], 0.006);
    for (const p of EMBLEM) n.decal("trim", p.slice(1, -1).flatMap((q, i): Pt[] => [p[0]!, q, p[i + 2]!]).map(([x, y]): Pt => [x * 0.42, 1.615 + y * 0.42]), 0.02);
    for (const s of [-1, 1]) for (const l of [0.62, 0.9]) laid(m, n, "blue", s > 0 ? [[l, S1 - 0.04], [l + 0.05, S1 - 0.04], [l - 0.0, 1.725], [l - 0.05, 1.725]] : [[-l - 0.05, S1 - 0.04], [-l, S1 - 0.04], [-l + 0.05, 1.725], [-l, 1.725]], 0.004);
  });
  m.scope("flutes", () => {
    for (const y of [1.46, 1.378, 1.296, 1.214, 1.132]) moulding(m, n, RIDGE(y), ["shade", "flute"], ROUND.slice(1, -1));
  });
  m.scope("lamps", () => {
    for (const s of [-1, 1]) {
      cap(m, n, "seam", s * 0.87, 0.965, disc(0.13, 0.13, 12), 0.034, true, 0.07);
      cap(m, n, "lampHead", s * 0.87, 0.965, disc(0.104, 0.104, 12), 0.04, false);
      cap(m, n, "trim", s * 1.1, 1.0, rect(0.18, 0.13), 0.035, true, 0.08);
      cap(m, n, "lampAmber", s * 1.13, 1.015, disc(0.043, 0.043, 8), 0.041, false);
      cap(m, n, "trim", s * 1.02, 1.665, disc(0.066, 0.052, 8), 0.02);
      cap(m, n, "lampHead", s * 1.02, 1.665, disc(0.05, 0.038, 8), 0.026, false);
    }
    cap(m, n, "plate", 0, 0.965, rect(0.32, 0.15), 0.012);
  });
  m.scope("bumper", () => {
    moulding(m, n, [[0.47, -0.04], [0.45, 0.05], [0.53, 0.085], [0.82, 0.085], [0.88, -0.03]], ["shade", "bumper", "bumper", "bumper"], ROUND);
    for (const s of [-1, 1]) {
      cap(m, n, "black", s * 0.85, 0.66, cornered([[-0.095, -0.06, 0.03], [0.095, -0.06, 0.03], [0.095, 0.06, 0.03], [-0.095, 0.06, 0.03]], 1), 0.089, false);
      cap(m, n, "black", s * 0.6, 0.77, disc(0.026, 0.026, 6), 0.089, false);
    }
  });
}

// ---------------------------------------------------------------------------
// the tail

const REAR: BusFace = {
  bands: [[SCENI.foot, S0, "silver"], [S0, S1, "blue"], [S1, L0, "body"], [L0, L1, "blue"], [L1, SCENI.crown, "body"]],
  roof: "body", section: TAIL_SECTION,
  face: {
    dJoin: 1.0, dSide: 0.3,
    joinBack: [[SCENI.foot, 0.33], [L1, 0.33], [3.0, 0.45], [3.235, 0.64], [SCENI.crown, 1.0]],
    profile: [[SCENI.foot, 0.05], [0.44, 0.01], [1.5, 0], [L1, 0.02], [2.85, 0.08], [3.14, 0.17], [3.265, 0.29], [3.35, 0.5], [SCENI.crown, 0.95]],
    corner: [[SCENI.foot, 0.3], [L1, 0.32], [SCENI.crown, 0.45]], cornerDepth: [[SCENI.foot, 0.26], [L1, 0.27], [3.14, 0.27], [3.31, 0.2], [SCENI.crown, 0]],
    bulge: 0.03, cols: [2, 2, 1, 1], tolerance: 0.08,
    rows: [S0, S1, L0, L1, 2.85, 3.14, 3.265, 3.35], roofFrom: SCENI.crown - 0.001,
    panes: [],
    fittings: (m, n) => rearFittings(m, n),
  },
};

function rearFittings(m: MeshBuilder, n: CabNose): void {
  m.scope("rear window", () => {
    const w = cornered([[-1.1, 2.6, 0.12], [1.1, 2.6, 0.12], [1.03, 3.19, 0.22], [-1.03, 3.19, 0.22]], 2);
    glazed(m, n, w, 0.022, "glassDark");
    for (const s of [-1, 1]) laid(m, n, "black", [[s * 0.815 - 0.014, 2.61], [s * 0.815 + 0.014, 2.61], [s * 0.8 + 0.014, 3.18], [s * 0.8 - 0.014, 3.18]], 0.008);
  });
  m.scope("greyhound", () => {
    n.decal("ink", dogLines(-0.74, 2.05, 1.55), 0.003);
    n.decal("ink", name(-0.83, 1.79, 0.2, 0.1, 0.186), 0.003);
  });
  m.scope("engine door", () => {
    for (const s of [-1, 1]) laid(m, n, "seam", box(s * 0.88 - 0.009, s * 0.88 + 0.009, 0.62, S1 + 0.08), 0.003);
    laid(m, n, "seam", box(-0.87, 0.87, 0.6, 0.615), 0.003);
    for (const [a, b] of [[0.17, 0.43], [0.5, 0.79]] as const) {
      laid(m, n, "mesh", box(a, b, 0.84, 1.42), 0.002);
      for (let i = 0; i < 5; i++) laid(m, n, "shade", box(a + 0.01, b - 0.01, 0.92 + i * 0.1, 0.935 + i * 0.1), 0.0035);
    }
    for (const [a, b] of [[-0.79, -0.46], [-0.37, -0.04]] as const) for (const y of [1.42]) laid(m, n, "shade", box(a, b, y, y + 0.014), 0.004);
    cap(m, n, "trim", -0.62, 1.33, disc(0.085, 0.028, 8), 0.03);
    cap(m, n, "plate", -0.62, 1.16, rect(0.32, 0.2), 0.012);
    for (const s of [-1, 1]) cap(m, n, "trim", s * 0.84, 1.69, rect(0.08, 0.09), 0.012, false);
  });
  m.scope("corner flutes", () => {
    for (const y of [1.4, 1.27, 1.14, 1.01, 0.88, 0.75]) for (const s of [-1, 1]) moulding(m, n, RIDGE(y), ["shade", "flute"], s > 0 ? [1.08, 1.5, 2] : [-2, -1.5, -1.08]);
  });
  m.scope("lamps", () => {
    for (const s of [-1, 1]) {
      for (const y of [1.33, 1.16]) {
        cap(m, n, "trim", s * 0.985, y, disc(0.073, 0.073, 8), 0.022);
        cap(m, n, "lampRed", s * 0.985, y, disc(0.057, 0.057, 8), 0.028, false);
      }
      cap(m, n, "lampRed", s * 1.12, 0.84, disc(0.045, 0.045, 8), 0.05);
    }
    for (const l of [-0.24, 0, 0.24]) {
      const x = n.at(0, 3.345).p[0];
      m.rod("reflector", [x + 0.06, 3.4, l], [x - 0.03, 3.4, l], 0.045, 6);
    }
  });
  m.scope("bumper", () => moulding(m, n, [[0.4, -0.06], [0.39, 0.04], [0.45, 0.065], [0.62, 0.065], [0.69, -0.03]], ["shade", "bumper", "bumper", "bumper"], ROUND));
}

// ---------------------------------------------------------------------------
// the sides

/** The stretches of u0..u1 on side `sd` free of the wheel arches (their smooth surrounds `edge` wide) and the door. */
function clear(sd: number, u0: number, u1: number, edge: number, also: ReadonlyArray<readonly [number, number]> = []): Array<[number, number]> {
  const cuts: Array<readonly [number, number]> = [...SCENI.axles.map((a) => [a - 0.62 - edge, a + 0.62 + edge] as const), ...(sd > 0 ? [[SCENI.door[0] - 0.04, SCENI.door[1] + 0.04] as const] : []), ...also];
  let runs: Array<[number, number]> = [[u0, u1]];
  for (const [a, b] of cuts) runs = runs.flatMap(([p, q]): Array<[number, number]> => (b <= p || a >= q ? [[p, q]] : [[p, a], [b, q]]));
  return runs.filter(([p, q]) => q - p > 0.08);
}

/** One flute of the aluminium: a ridge, bright above and dark below. */
function flute(m: MeshBuilder, c: CityCtx, f: BusFrame, sd: number, u0: number, u1: number, y: number): void {
  const p = (u: number, yy: number, out: number): Vec3 => sidePoint(f, sd, c.x(u), yy, out);
  flat(m, "shade", [p(u0, y - 0.016, 0), p(u1, y - 0.016, 0), p(u1, y - 0.006, 0.009), p(u0, y - 0.006, 0.009)], [0, -1, sd]);
  flat(m, "flute", [p(u0, y - 0.006, 0.009), p(u1, y - 0.006, 0.009), p(u1, y + 0.02, 0), p(u0, y + 0.02, 0)], [0, 0.6, sd]);
}

/** The raised deck's windows: [u0, u1] at the sill; the slanting divider stands at their middle. */
const DECK_WINDOWS = [[4.36, 6.08], [6.29, 8.0], [8.2, 9.93], [10.16, 11.74]] as const;
const DW = [2.6, 3.11] as const;

function deck(c: CityCtx, f: BusFrame): void {
  const [xa, xb] = [c.x(SCENI.deck + DECK.face.dJoin), c.tail];
  c.d.fit("deck", (xa + xb) / 2, () => {
    const m = c.m();
    // 2 mm into the tail: the lower roof ends in the join's own plane
    const back = [SCENI.eave, L1, 3.0, 3.235, SCENI.crown].map((y): [number, number] => [xb + joinAt(REAR, y) - 0.002, y]);
    drawShell(m, {
      section: DECK_SECTION, side: [[xa, SCENI.eave], [xa, SCENI.crown], ...back.reverse()], plan: [[xb, -2], [xa, -2], [xa, 2], [xb, 2]],
      base: "body", paint: [{ x0: xb, x1: xa, y0: SCENI.eave, y1: L1, mat: "blue" }], arches: [], under: "under",
    }, "deck");
    drawFaceOn(m, DECK, 1, c.x(SCENI.deck), DECK_SECTION);
    const dc: CityCtx = { ...c, frame: f };
    for (const sd of [-1, 1]) {
      sideMark(dc, sd, 4.1, 11.66, L1 + 0.01, 3.13, "silver", 0.0015);
      // the triangular window in the white pillar
      const q = cornered([[3.63, 2.6, 0.12], [4.02, 2.6, 0.1], [4.02, 2.85, 0.1], [3.9, 3.06, 0.06], [3.82, 3.0, 0.08]], 2);
      framedWindow(c, f, sd, q, null, 0.03);
      DECK_WINDOWS.forEach(([a, b]) => {
        const [y0, y1] = DW;
        framedWindow(c, f, sd, cornered([[a, y0, 0.16], [b, y0, 0.14], [b - 0.1, y1, 0.16], [a - 0.02, y1, 0.1]], 2), [[(a + b) / 2 + 0.05, y0], [(a + b) / 2 - 0.06, y1]]);
      });
      for (let i = 0; i < 4; i++) {
        const y = 2.62 + i * 0.14;
        const gaps: Array<readonly [number, number]> = [[4.13, 4.27], ...DECK_WINDOWS.slice(0, -1).map(([, b], k) => [b + 0.07 - (y - 2.6) * 0.19, DECK_WINDOWS[k + 1]![0] - 0.07] as const)];
        for (const [a, b] of gaps) flute(m, c, f, sd, a, b, y);
      }
    }
  });
  // from afar: the deck's mass, its glass a dark band round it
  c.d.roofItem(xb + 0.2, c.x(SCENI.deck + 0.45), -HW + 0.05, HW - 0.05, SCENI.eave - 0.1, SCENI.crown, "body");
  c.d.roofItem(c.x(11.85), c.x(SCENI.deck + 0.4), -HW + 0.035, HW - 0.035, DW[0], DW[1] + 0.04, "glassDark");
}

/** Everything but the ends: the deck, the windows, the fluting, the dog and the names, the engine's louvres. */
function extras(c: CityCtx): void {
  const f: BusFrame = { section: DECK_SECTION, side: c.frame.side };
  deck(c, f);
  for (const sd of [-1, 1]) {
    // the driver's window and the round-backed pane behind it, in one raised frame
    const rear = cornered([[0.99, 1.76, 0.02], [1.56, 1.76, 0.14], [1.4, 2.39, 0.24], [0.99, 2.39, 0.02]], 2);
    c.d.lod.glass.push({ s: sd, x: [c.x(1.52), c.x(0.33)], y: [1.76, 2.39] }, { s: sd, x: [c.x(3.66), c.x(1.76)], y: [1.86, 2.34] });
    c.d.fit("front windows", c.x(1), () => {
      framedWindow(c, c.frame, sd, rear, null, 0.04);
      if (sd < 0) framedWindow(c, c.frame, sd, cornered([[0.34, 1.76, 0.02], [0.9, 1.76, 0.02], [0.9, 2.39, 0.02], [0.41, 2.39, 0.02]], 2), [[0.63, 1.77], [0.63, 2.38]], 0.03);
      framedWindow(c, c.frame, sd, cornered([[1.8, 1.86, 0.16], [3.68, 1.86, 0.16], [3.5, 2.34, 0.16], [1.74, 2.34, 0.1]], 2), [[2.7, 1.86], [2.6, 2.34]]);
    });
    c.d.fit("flutes", c.x(5), () => {
      const m = c.m();
      for (let y = 0.98; y < 1.47; y += 0.076) for (const [a, b] of clear(sd, 0.32, 11.85, 0.1, [[10.86, 11.9]])) flute(m, c, c.frame, sd, a, b, y);
      for (let y = 1.75; y < 2.38; y += 0.085) flute(m, c, c.frame, sd, 1.62 - (y - 1.75) * 0.1, 1.72, y);
      for (const [a, b] of clear(sd, 0.96, 10.8, 0.02)) flute(m, c, c.frame, sd, a, b, 0.62);
    });
    c.d.fit("panel joints", c.x(5), () => {
      for (const u of [2.44, 4.6, 6.1, 7.66]) sideMark(c, sd, u - 0.006, u + 0.006, 0.37, S0 - 0.01, "seam", 0.016);
      sideMark(c, sd, sd > 0 ? SCENI.door[1] + 0.02 : 0.3, 11.88, S0, S1, "blue");
      sideMark(c, sd, WHITE, 11.88, S1 + 0.08, L0, "body");
      sideMark(c, sd, WHITE, 11.88, L0, SCENI.eave, "blue");
      // the blue apron ahead of the wheel, the bumper's pointed end over it
      if (sd < 0) {
        flat(c.m(), "blue", ([[0.31, 0.35], [0.95, 0.35], [0.86, 0.87], [0.31, 0.87]] as Pt[]).map(([u, y]) => sidePoint(c.frame, sd, c.x(u), y, 0.004)), [0, 0, sd]);
        c.m().slab("bumper", cornered([[0.27, 0.48, 0], [0.62, 0.52, 0.1], [0.77, 0.67, 0.08], [0.64, 0.83, 0.1], [0.27, 0.85, 0]], 2).map(([u, y]) => sidePoint(c.frame, sd, c.x(u), y, 0.027)), [0, 0, 0.04]);
      }
      sideMark(c, sd, 10.8, 10.812, 0.37, S1 + 0.08, "seam", 0.016);
    });
    c.d.fit("engine louvres", c.x(11.35), () => {
      sideMark(c, sd, 10.9, 11.82, 0.68, S0 + 0.05, "grille", 0.006);
      for (let i = 0; i < 9; i++) flute(c.m(), c, c.frame, sd, 10.93, 11.79, 0.74 + i * 0.09);
    });
    c.d.fit("lettering", c.x(7), () => {
      const m = c.m();
      // t runs to the reader's right from the anchor u; the dog runs forward on both sides
      const put = (u: number, mat: string, tris: readonly Pt[], out: number): void => m.facets(mat, tris.map(([t, y]) => sidePoint(c.frame, sd, c.x(u) + sd * t, y, out)), [0, 0, sd]);
      put(sd < 0 ? 7.0 : 10.75, "ink", name(0, 1.93, 0.28, 0.16, 0.43), 0.009);
      put(6.5, "ink", sd > 0 ? dogLines(0, 1.84, 1.8) : dogLines(0, 1.84, 1.8).map(([t, y]): Pt => [-t, y]), 0.009);
      const [h, w, gap] = [0.082, 0.072, 0.052];
      const t = "SCENICRUISER";
      put(sd < 0 ? 1.78 : 1.78 + strokeWidth(t, w, gap), "white", strokeText(t, 0, S0 + 0.028, h, w, gap, false, 0.013).map(([a, y]): Pt => [a + (y - S0) * 0.2, y]), 0.009);
    });
    c.d.fit("side lamps", c.x(1), () => {
      const m = c.m();
      for (const [mat, u, y] of [["amber", 0.985, 1.0], ["markerRed", 10.6, 1.1]] as const) flat(m, mat, disc(0.035, 0.035, 8).map(([a, b]) => sidePoint(c.frame, sd, c.x(u) + a, y + b, 0.015)), [0, 0, sd]);
      // the clearance lamp in its bright pod on the roof's edge, front and rear
      m.slab("trim", box(0.42, 0.66, 2.5, 2.57).map(([u, y]): Vec3 => [c.x(u), y, sd * (HW - 0.035)]), [0, 0, -sd * 0.2]);
      m.slab("markerRed", box(0.44, 0.55, 2.512, 2.558).map(([u, y]): Vec3 => [c.x(u), y, sd * (HW - 0.025)]), [0, 0, -sd * 0.05]);
      m.slab("frame", box(11.3, 11.58, 3.17, 3.23).map(([u, y]): Vec3 => [c.x(u), y, sd * (HW - 0.055)]), [0, 0, -sd * 0.2]);
      m.slab("markerRed", box(11.47, 11.57, 3.18, 3.22).map(([u, y]): Vec3 => [c.x(u), y, sd * (HW - 0.045)]), [0, 0, -sd * 0.05]);
    });
  }
  for (const u of SCENI.axles) axleHousing(c, u, 0.6, 0.6, 1.1);
  mirrors(c);
  // the bands from afar
  c.d.lod.doors.length = 0;
  for (const sd of [-1, 1]) {
    c.d.sidePaint(sd, "blue", [c.tail, c.nose], [S0 - 0.02, S1 + 0.02]);
    c.d.sidePaint(sd, "body", [c.tail, c.x(WHITE)], [S1 + 0.02, SCENI.eave]);
  }
  c.d.endPaint(-1, S1 + 0.02, SCENI.eave, "body");
  for (const end of [-1, 1]) c.d.endPaint(end, S0 - 0.02, S1 + 0.02, "blue");
}

/** The bright, round-cornered mirrors on their arms ahead of the corners, a round convex one over the door side's. */
function mirrors(c: CityCtx): void {
  c.d.fit("mirrors", c.x(0.1), () => {
    const m = c.m();
    const head = (x: number, z: number, y: number, ring: readonly Pt[]): void => {
      m.slab("frame", ring.map(([a, b]): Vec3 => [x, y + b, z + a]), [0.05, 0, 0]);
      flat(m, "glass", ring.map(([a, b]): Vec3 => [x - 0.003, y + b * 0.86, z + a * 0.86]), [-1, 0, 0]);
    };
    for (const sd of [-1, 1]) {
      const [x, z] = [c.x(-0.02), sd * 1.25];
      m.rod("frame", [c.x(0.26), 1.7, sd * 1.19], [x + 0.02, 1.86, z], 0.014, 4);
      head(x, z, 1.97, cornered([[-0.09, -0.15, 0.04], [0.09, -0.15, 0.04], [0.09, 0.15, 0.04], [-0.09, 0.15, 0.04]], 1));
    }
    m.rod("frame", [c.x(-0.02) + 0.02, 2.1, 1.25], [c.x(-0.02) + 0.02, 2.2, 1.25], 0.012, 4);
    head(c.x(-0.02), 1.25, 2.25, disc(0.075, 0.09, 8));
  });
}

/** The bus: the figures of worldBuses3.ts's design with its own body. */
export function scenicruiser(s: WorldBusSpec): WorldBusSpec {
  return {
    ...s, floor: SCENI.foot, belt: BELT, eave: SCENI.eave, tumble: 0.03, roofEdge: 0.62,
    front: { from: 1.7, rake: 0.16, chamfer: [0.16, 0.16] }, rear: { from: 2.4, rake: 0.05, chamfer: [0.25, 0.25] },
    axles: SCENI.axles.map((at, i) => ({ at, ...(i === 1 ? { drive: true } : {}), ...(i === 2 ? { dual: false } : {}) })),
    livery: LIVERY, paint: PAINT, windows: [],
    door: { bottom: SCENI.foot + 0.002, top: SCENI.eave - 0.002, leafMat: "silver", leaves: 1, panes: [[1.76, 2.36]], bands: [[SCENI.foot + 0.002, 0.52, "blue"], [0.52, 0.83, "bumper"], ...[1.08, 1.284].map((y): [number, number, string] => [y, y + 0.02, "flute"]), [S0, S1 - 0.03, "blue"]] },
    doors: [SCENI.door],
    screen: { y0: 1.76, y1: 2.42, half: 1.12 }, back: { lamps: 1.1 }, grille: undefined, mirrors: "none",
    deck: { from: SCENI.deck, to: s.length, height: SCENI.crown, windows: DECK_WINDOWS, pitch: 1.9, own: true },
    faces: { front: FRONT, rear: REAR }, displays: false, detail: true, extras,
  };
}
