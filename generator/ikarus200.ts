// The Ikarus 200 series' own shape, shared by the 260 and the 280
// (docs/models/recognisable-buses.md): the bowed, slightly raked front with one deep divided
// windscreen over a body-coloured apron, the black lamp panel and the three-piece bumper; the flat
// tail that is nearly all window; the upright sides with tall sliding windows of unequal width and
// folding doors with rounded lights. Measured on the photographs in assets/ikarus-260/ and
// assets/ikarus-280/ (projective fits over the axles). Heights are metres above the road, u metres
// from the nose, d metres back from an end's tip, lat metres off the centre line.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { CabNose, Pt } from "./cabNose.ts";
import type { DoorStyle, PaneStyle } from "./busAssembly.ts";
import { stalkMirrors, type BusFace } from "./busFace.ts";
import { sideSlab } from "./busKit.ts";
import { roofBox, type CityCtx } from "./cityBuses.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block } from "./vehicleParts.ts";
import type { WorldBusSpec } from "./worldBusKit.ts";

/** The floor's edge, the paint's edge under the side windows, the eave. */
const FLOOR = 0.3;
const SILL = 1.8;
const EAVE = 2.87;

// --- liveries ------------------------------------------------------------------------

/** `white` is the window band, the roof and the ends over the belt; `leaf` the doors; `rub` the side's rubbing strips. */
const BKV = { body: "#1e3383", white: "#b3babd", leaf: "#b3babd", bumper: "#bcc2c5", rub: "#8f969a" };
/** The 260: the preserved 260.02 at Naumburg. */
export const LIVERY_260 = { yellow: { body: "#f0dc1a", white: "#f1f0ea", leaf: "#f1f0ea", bumper: "#f1f0ea", rub: "#77787a" }, bkv: BKV };
/** The 280: Volanbusz's four-door city bus at Csepel, all over the company's yellow. */
export const LIVERY_280 = { yellow: { body: "#eda31c", white: "#eda31c", leaf: "#f1f0ea", bumper: "#26282b", rub: "#26282b", bellows: "#2a2b2d" }, bkv: { ...BKV, bellows: "#3b3e41" } };

// --- drawing on an end's skin ----------------------------------------------------------

const box = (w: number, h: number): Pt[] => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
const disc = (r: number, k = 10): Pt[] => Array.from({ length: k }, (_, i): Pt => [r * Math.cos((2 * Math.PI * i) / k), r * Math.sin((2 * Math.PI * i) / k)]);

/** A straight strip from a to b, `w` wide, standing `proud` of the skin in `k` pieces, walled down into it. */
function strip(m: MeshBuilder, n: CabNose, mat: string, a: Pt, b: Pt, w: number, k: number, proud: number): void {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [ox, oy] = [(-(b[1] - a[1]) / l) * (w / 2), ((b[0] - a[0]) / l) * (w / 2)];
  const at = (i: number, s: number, h: number): Vec3 => {
    const [lat, y] = [a[0] + ((b[0] - a[0]) * i) / k + s * ox, a[1] + ((b[1] - a[1]) * i) / k + s * oy];
    const u = n.uAt(lat, y);
    const [p, v] = [n.at(u, y).p, n.normal(u, y)];
    return [p[0] + v[0] * h, p[1] + v[1] * h, p[2] + v[2] * h];
  };
  const quad = (p: Vec3, q: Vec3, r: Vec3, s: Vec3, o: Vec3): void => m.facets(mat, [p, q, r, p, r, s], o);
  const less = (p: Vec3, q: Vec3): Vec3 => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
  const foot = -0.006;
  for (let i = 0; i < k; i++) {
    const [p, q, r, s] = [at(i, -1, proud), at(i + 1, -1, proud), at(i + 1, 1, proud), at(i, 1, proud)];
    quad(p, q, r, s, less(p, at(i, -1, foot)));
    quad(p, q, at(i + 1, -1, foot), at(i, -1, foot), less(p, s));
    quad(s, r, at(i + 1, 1, foot), at(i, 1, foot), less(s, p));
  }
  for (const [i, j] of [[0, 1], [k, k - 1]] as const) quad(at(i, -1, proud), at(i, 1, proud), at(i, 1, foot), at(i, -1, foot), less(at(i, 0, 0), at(j, 0, 0)));
}

/** Lettering on the skin, starting at `lat`, its foot at y, leaning `slant` metres a metre. */
function letters(n: CabNose, text: string, lat: number, y: number, h: number, w: number, gap: number, slant: number, proud: number): void {
  n.decal("chrome", strokeText(text, 0, 0, h, w, gap, false, h * 0.16).map(([a, b]): Pt => [lat + a + b * slant, y + b]), proud);
}

const BUMPER: Pt = [0.53, 0.77];

/** The bumper round an end, 9 cm off the skin, its ends (the nose's |u| = `to`) closed on the body's sides. */
function bumper(m: MeshBuilder, n: CabNose, to: number): void {
  const [y0, y1] = BUMPER;
  const prof: Pt[] = [[y0, -0.02], [y0 + 0.004, 0.07], [y0 + 0.03, 0.09], [y1 - 0.03, 0.09], [y1 - 0.004, 0.07], [y1, -0.02]];
  const up = [-2, -1, 0, 1, 2];
  const half = [0.5, 1, 1.33, 1.67, 2, to];
  const us = [...half.map((u) => -u).reverse(), ...half];
  const at = (u: number, k: number): Vec3 => {
    const [y, out] = prof[k]!;
    const [p, v] = [n.at(u, y).p, n.normal(u, y)];
    const l = Math.hypot(v[0], v[2]) || 1;
    // along the sides 3 cm proud of the body
    return [p[0] + (v[0] / l) * out, y, Math.max(-1.279, Math.min(1.279, p[2] + (v[2] / l) * out))];
  };
  for (let i = 0; i + 1 < us.length; i++) {
    const [a, b] = [us[i]!, us[i + 1]!];
    const o = n.normal((a + b) / 2, 0.65);
    for (let k = 0; k + 1 < prof.length; k++) {
      const q = [at(a, k), at(b, k), at(b, k + 1), at(a, k + 1)] as const;
      m.facets("bumper", [q[0], q[1], q[2], q[0], q[2], q[3]], [o[0], o[1] + up[k]!, o[2]]);
    }
  }
  for (const s of [-1, 1]) {
    const ring = prof.map((_, k) => at(s * to, k));
    m.facets("bumper", ring.slice(1, -1).flatMap((p, k) => [ring[0]!, p, ring[k + 2]!]), [ring[0]![0] - n.at(0, 0.65).p[0], 0, 0]);
  }
}

// --- the ends ------------------------------------------------------------------------

const BANDS = [[FLOOR, SILL, "body"], [SILL, 2.95, "white"]] as const;

/** The front fittings: the model's number on the grille, and the early buses' winged badge. */
function frontFittings(m: MeshBuilder, n: CabNose, number: string, wing: boolean): void {
  // the windscreen's light middle post, the board behind its top on the door side
  m.scope("screen post", () => strip(m, n, "frameSilver", [0, 1.615], [0, 2.915], 0.05, 3, 0.014));
  m.scope("destination board", () => {
    strip(m, n, "frameSilver", [-0.98, 2.71], [-0.27, 2.71], 0.19, 2, 0.006);
    strip(m, n, "blind", [-0.92, 2.71], [-0.33, 2.71], 0.11, 2, 0.011);
    for (const y of [2.728, 2.692]) strip(m, n, "black", [-0.86, y], [-0.39, y], 0.016, 2, 0.015);
  });
  m.scope("grille", () => {
    strip(m, n, "grille", [-0.76, 0.93], [0.76, 0.93], 0.215, 6, 0.006);
    for (const y of [0.895, 0.965]) strip(m, n, "chrome", [-0.74, y], [0.74, y], 0.018, 4, 0.014);
    n.plate("black", 0.36, 0.93, box(0.32, 0.12), 0.024, 0.03);
    letters(n, number, 0.24, 0.89, 0.08, 0.06, 0.03, 0, 0.034);
  });
  m.scope("name", () => {
    const w = strokeWidth("Ikarus", 0.062, 0.014);
    letters(n, "Ikarus", 0.72 - w, 1.29, 0.09, 0.062, 0.014, 0.3, 0.008);
    strip(m, n, "chrome", [-0.72, 1.24], [0.82, 1.24], 0.014, 4, 0.008);
  });
  if (wing) m.scope("winged badge", () => {
    // two wings spread from a small shield
    n.plate("chrome", -0.19, 1.47, [[-0.17, 0.03], [-0.1, -0.012], [0.02, -0.036], [0.16, -0.036], [0.16, 0.012], [0.06, 0.03]], 0.014, 0.05);
    n.plate("chrome", 0.19, 1.47, [[0.17, 0.03], [-0.06, 0.03], [-0.16, 0.012], [-0.16, -0.036], [-0.02, -0.036], [0.1, -0.012]], 0.014, 0.05);
    n.plate("chrome", 0, 1.46, [[-0.032, 0.02], [0, -0.05], [0.032, 0.02], [0, 0.045]], 0.02, 0.05);
  });
  m.scope("bumper", () => bumper(m, n, 2.9));
  m.scope("plate", () => { n.plate("black", 0, 0.65, box(0.55, 0.145), 0.1, 0.04); n.plate("plate", 0, 0.65, box(0.52, 0.115), 0.107, 0.02); });
  for (const s of [-1, 1]) m.scope(s > 0 ? "left" : "right", () => {
    n.lamp(s * 0.91, 0.935, 0.112, "lampHead", "chrome", 12, 0.008);
    m.scope("indicator", () => n.plate("lampAmber", s * 0.96, 1.24, box(0.2, 0.075), 0.025, 0.06));
    m.scope("overrider", () => n.plate("black", s * 0.46, 0.65, box(0.17, 0.262), 0.115, 0.13));
    m.scope("fog lamp", () => {
      n.plate("black", s * 0.84, 0.65, box(0.21, 0.105), 0.1, 0.04);
      n.plate("lampHead", s * 0.84, 0.65, box(0.17, 0.07), 0.107, 0.02);
    });
    m.scope("wiper", () => {
      strip(m, n, "black", [s * 0.68, 1.57], [s * 0.27, 1.95], 0.022, 2, 0.03);
      strip(m, n, "black", [s * 0.38, 1.72], [s * 0.13, 2.17], 0.018, 2, 0.036);
    });
  });
}

/** The front, the roof's crown at `roof`. */
const front = (roof: number, number: string, wing: boolean): BusFace => ({
  bands: BANDS, roof: "white",
  face: {
    dJoin: 0.95, dSide: 0.33, joinBack: [[FLOOR, 0.36], [2.65, 0.36], [EAVE, 0.41], [roof - 0.03, 0.56], [roof, 0.95]],
    profile: [[FLOOR, 0.1], [0.52, 0.02], [0.8, 0], [1.1, 0], [1.62, 0.015], [2.65, 0.118], [2.9, 0.16], [2.935, 0.19], [roof - 0.03, 0.26], [roof, 0.7]],
    corner: [[FLOOR, 0.27], [2.9, 0.27], [roof, 0.3]],
    cornerDepth: [[FLOOR, 0.2], [1.6, 0.22], [2.6, 0.13], [2.9, 0.12], [roof, 0.1]],
    bulge: 0.055, cols: [2, 3, 1, 1], tolerance: 0.06, roofFrom: 2.95,
    rows: [0.52, 0.8, 1.62, 2.9],
    masks: [
      { lat: [-1.21, 1.21], y: [1.6, 2.93], r: 0.19, mat: "black" },
      { lat: [-1.12, 1.12], y: [0.79, 1.075], r: 0.03, mat: "black" },
    ],
    panes: [{ lat: [-1.185, 1.185], y: [1.635, 2.9], r: 0.165 }],
    fittings: (m, n) => frontFittings(m, n, number, wing),
  },
});

/** The tail, flat and upright: one window its whole width, lamps in a row over the bumper, no engine grille (the engine lies under the floor amidships). */
const rear = (roof: number): BusFace => ({
  bands: BANDS, roof: "white",
  face: {
    dJoin: 0.8, dSide: 0.24, joinBack: [[FLOOR, 0.26], [2.65, 0.26], [EAVE, 0.3], [roof - 0.03, 0.42], [roof, 0.8]],
    profile: [[FLOOR, 0.09], [0.52, 0.015], [0.8, 0], [1.8, 0.01], [2.9, 0.07], [2.94, 0.1], [roof - 0.03, 0.17], [roof, 0.55]],
    corner: [[FLOOR, 0.15], [roof, 0.15]], cornerDepth: [[FLOOR, 0.14], [roof, 0.14]],
    bulge: 0.02, cols: [2, 2, 1, 1], tolerance: 0.06, roofFrom: 2.95,
    rows: [0.52, 0.8, 1.8, 2.9],
    masks: [{ lat: [-1.15, 1.15], y: [1.86, 2.915], r: 0.14, mat: "black" }],
    panes: [{ lat: [-1.115, 1.115], y: [1.895, 2.88], r: 0.11 }],
    fittings: (m, n) => {
      m.scope("belt trim", () => strip(m, n, "rub", [-1.08, SILL], [1.08, SILL], 0.03, 4, 0.008));
      m.scope("bumper", () => bumper(m, n, 2.6));
      m.scope("plate", () => n.plate("plate", 0, 0.94, box(0.3, 0.2), 0.02, 0.05));
      m.scope("plate lamp", () => n.plate("frameSilver", 0, 1.1, box(0.44, 0.045), 0.05, 0.07));
      for (const s of [-1, 1]) m.scope(s > 0 ? "right lamps" : "left lamps", () => {
        n.plate("black", s * 0.85, 0.89, box(0.48, 0.175), 0.02, 0.05);
        for (const [lat, mat] of [[1.005, "lampAmber"], [0.85, "lampRed"], [0.695, "lampHead"]] as const) n.plate(mat, s * lat, 0.89, box(0.14, 0.15), 0.034, 0.03, { lat: s * 0.85, y: 0.89 });
        m.scope("bumper block", () => n.plate("black", s * 0.5, 0.65, box(0.2, 0.12), 0.1, 0.04));
        m.scope("reflector", () => { n.plate("chrome", s * 0.95, 0.425, disc(0.05, 8), 0.015, 0.05); n.plate("reflector", s * 0.95, 0.425, disc(0.038, 8), 0.022, 0.02); });
        m.scope("roof marker", () => n.plate("reflector", s * 0.9, 2.955, box(0.07, 0.035), 0.025, 0.06));
      });
    },
  },
});

// --- the doors and the sides -----------------------------------------------------------

/** The folding doors: four narrow leaves, each with a tall and a short light. */
const DOOR: DoorStyle = { bottom: 0.38, top: 2.62, leafMat: "leaf", panes: [[1.26, 2.52], [0.5, 1.1]], leaves: 4, lights: { inset: 0.085, round: 0.06 } };
const PANE: PaneStyle = { glass: [1.875, 2.795], surround: [1.835, 2.835], inset: 0.04, round: 0.09 };

type Runs = ReadonlyArray<readonly [number, number]>;
/** What differs along the side: the windows of the left and the right, the hatches, the panels under the floor. */
interface Side { left: Runs; right: Runs; hatches: readonly number[] }
export const SIDE_260: Side = {
  left: [[0.44, 1.34], [1.44, 3.31], [3.37, 4.73], [4.79, 6.12], [6.18, 7.7], [7.76, 9.26], [9.32, 10.66]],
  right: [[1.84, 3.2], [3.26, 4.62], [6.16, 7.7], [7.76, 9.3]],
  hatches: [3.2, 8.1],
};
export const SIDE_280: Side = {
  left: [[0.44, 1.34], [1.44, 3.31], [3.37, 4.73], [4.79, 6.12], [6.18, 7.7], [7.76, 9.26], [10.62, 11.98], [12.04, 13.4], [13.46, 14.82], [14.88, 16.16]],
  right: [[1.84, 3.2], [3.26, 4.62], [6.16, 7.7], [7.76, 9.26], [12.0, 13.34], [13.4, 14.74]],
  hatches: [3.2, 8.1, 13.4],
};

/** The pieces of u0..u1 on side `sd` clear of the doorways, the joint and, below their tops, the wheel arches. */
function clear(s: WorldBusSpec, sd: number, u0: number, u1: number, y0: number): Array<[number, number]> {
  const cuts: Array<[number, number]> = [];
  if (sd > 0) for (const [a, b] of s.doors) cuts.push([a - 0.03, b + 0.03]);
  if (y0 < 1.11) for (const a of s.axles) cuts.push([a.at - 0.68, a.at + 0.68]);
  const bodies = s.bodies ?? [];
  for (let i = 0; i + 1 < bodies.length; i++) cuts.push([bodies[i]![1] - 0.05, bodies[i + 1]![0] + 0.05]);
  cuts.sort((a, b) => a[0] - b[0]);
  const out: Array<[number, number]> = [];
  let at = u0;
  for (const [a, b] of cuts) {
    if (Math.min(a, u1) - at > 0.1) out.push([at, Math.min(a, u1)]);
    at = Math.max(at, b);
  }
  if (u1 - at > 0.1) out.push([at, u1]);
  return out;
}

function sides(c: CityCtx, s: WorldBusSpec, side: Side): void {
  const slab = (group: string, mat: string, sd: number, u0: number, u1: number, y0: number, y1: number, proud: number): void =>
    c.d.fit(group, c.x((u0 + u1) / 2), () => sideSlab(c.m(), mat, c.frame, sd, c.x(u1), c.x(u0), y0, y1, proud));
  const end = s.length - 0.3;
  for (const sd of [-1, 1]) {
    for (const [a, b] of sd > 0 ? side.right : side.left) {
      c.d.pane(sd, c.x(b), c.x(a), PANE);
      // the rail at half height and the two sliding panes over it
      slab("window rails", "frameSilver", sd, a + 0.05, b - 0.05, 2.315, 2.35, 0.03);
      if (b - a > 1.2) slab("window rails", "frame", sd, (a + b) / 2 - 0.015, (a + b) / 2 + 0.015, 2.352, 2.79, 0.028);
    }
    for (const [a, b] of clear(s, sd, 0.39, end, 1.12)) slab("rubbing strips", "rub", sd, a, b, 1.12, 1.165, 0.016);
    for (const [b0, b1] of s.bodies ?? [[0, s.length]]) slab("gutters", "frame", sd, Math.max(b0 + 0.04, 0.43), Math.min(b1 - 0.04, s.length - 0.32), 2.852, 2.868, 0.02);
    slab("repeaters", "marker", sd, 2.02, 2.1, 1.44, 1.55, 0.028);
    // the driver's side: the strips on the flaps and their joints
    if (sd < 0) {
      const flaps: Array<[number, number]> = [[0.42, 1.68], [3.12, 5.0], [5.06, 7.08], s.bodies ? [10.6, 13.3] : [8.5, 10.6]];
      for (const [a, b] of flaps) slab("rubbing strips", "rub", sd, a, b, 0.86, 0.885, 0.014);
      for (const u of [5.03, ...(s.bodies ? [11.9] : [])]) slab("panel joints", "frame", sd, u - 0.006, u + 0.006, 0.34, 1.115, 0.006);
    } else {
      // the engine's flap between the middle door and the driven axle, its two sets of louvres
      const [a, b, y0, y1] = [6.18, 7.08, 0.42, 0.9];
      for (const y of [y0, y1]) slab("engine flap", "frame", sd, a, b, y - 0.006, y + 0.006, 0.006);
      for (const u of [a, b]) slab("engine flap", "frame", sd, u - 0.006, u + 0.006, y0 + 0.008, y1 - 0.008, 0.006);
      for (const u of [a + 0.12, b - 0.32]) for (let i = 0; i < 4; i++) slab("engine flap", "grille", sd, u, u + 0.2, 0.53 + i * 0.07, 0.565 + i * 0.07, 0.012);
    }
  }
  for (const u of side.hatches) {
    roofBox(c, "roof hatches", c.x(u + 0.4), c.x(u - 0.4), -0.42, 0.42, s.height + 0.03, "frame", s.height - 0.06);
    c.d.fit("roof hatches", c.x(u), () => block(c.m(), "white", c.x(u + 0.44), c.x(u - 0.44), s.height + 0.028, s.height + 0.1, -0.46, 0.46));
  }
  c.d.fit("roof vent", c.x(1.35), () => c.m().prism("white", disc(0.17, 8).map(([a, b]): [number, number] => [c.x(1.35) + a, -b]), s.height - 0.05, s.height + 0.08));
}

/** What both buses set over the high-floor city bus: the body's lines, the ends, the doors; the crown at `height`. */
export function ikarus200(height: number, number: "260" | "280", side: Side): Partial<WorldBusSpec> {
  return {
    height, floor: FLOOR, belt: SILL, eave: EAVE, tumble: 0.03,
    front: { from: 1.6, rake: 0.17, chamfer: [0.22, 0.26] }, rear: { from: 1.8, rake: 0.07, chamfer: [0.14, 0.14] },
    paint: [[-1, 20, SILL, 3.2, "white"]],
    door: DOOR, windows: [],
    screen: { y0: 1.63, y1: 2.88, half: 1.14 }, back: { window: [1.89, 2.88, 1.1], lamps: 0.82 },
    detail: true, displays: false, mirrors: "none",
    faces: { front: front(height, number, number === "260"), rear: rear(height) },
    extras: (c, s) => {
      c.d.endPaint(1, 0.79, 1.075, "black");
      for (const e of [-1, 1]) c.d.endPaint(e, ...BUMPER, "bumper");
      // the distant model's doors: the leaves' colour under their tall lights
      for (const d of c.d.lod.doors) { d.y = [1.22, DOOR.top]; c.d.sidePaint(d.s, "leaf", [d.x[0], d.x[1]], [DOOR.bottom, 1.22]); }
      sides(c, s, side);
      stalkMirrors(c, { back: 0.3, y: 2.74, head: 2.42, fwd: 0.36, w: 0.17, h: 0.36, mat: "frame" });
    },
  };
}
