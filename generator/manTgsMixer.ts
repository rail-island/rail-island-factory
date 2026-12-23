// The concrete mixer truck: a MAN TGS 32.430 8x4 with a SEMIX mixer in a French dealer's white
// (docs/models/trucks.md). Its cab is manTgsCab.ts. Metres, +X forward, +Z right; the drawing
// counts `x` from the first axle, `O` ahead of the model's middle.
//
// Measured on the photographs in assets/mixer-truck/ (SOURCES.md; the cameras are described in
// manTgsCab.ts): axles 0, -1.795, -4.30, -5.70 m (the maker's 1795 + 2505 + 1400), tyres 1.076 m;
// the drum (mixer-1's outline fitted, checked against photo-17-04289) a blunt dome 1.93 m behind
// the first axle, 0.67 m radius 0.35 m on, 1.12 at 0.7 and 1.21 over the belly, rising 11 degrees
// to a 0.6 m mouth at -6.9, its roller ring at -6.0; water tank 0.69 m across at 2.66 m; hopper rim
// 3.72 to 3.88, ladder, platform (2.62) and rails (3.07, 3.6) from photo-17-04289; the arms and the
// discharge V behind the drum from photo-villemanoche and photo-man-tgs-32-430.

import type { MeshBuilder, Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { blockPart, levelCab, lodTube, truckLod } from "./lodRoad.ts";
import { CAB_BACK, NOSE, archEdge, manTgsCab } from "./manTgsCab.ts";
import { rollWheels } from "./rolling.ts";
import { strokeText } from "./strokeFont.ts";
import { axleY, Kit, ord, truckPalette, TYRE_SIDES, type Livery, type TruckSpec } from "./truckKit.ts";
import { steeredWheels } from "./vehicleParts.ts";
import { archBand } from "./volvoFmxTipper.ts";

/** The first axle's x in the model. */
const O = 3.23;
const AXLES = [0, -1.795, -4.3, -5.7] as const;
const WHEEL_R = 0.538;
const STEER_TYRE: [number, number] = [0.9, 1.215];

/** White all over, grey plastic; `art`, `art2`, `load` and `canvas` are the lines' green and yellow, the badge's red, the lettering's blue. */
const LIVERY: Livery = {
  cab: "#f1f1ec", body: "#efeee6", body2: "#d6d5cc", bumper: "#454b54", grille: "#121316", chassis: "#26272a",
  art: "#0c8557", art2: "#f2c51d", load: "#c0202c", canvas: "#1c62b0", rim: "#dfe1e4",
};
/** What the kit's drawing context asks for: the cab and the body are this module's own. */
const SPEC: TruckSpec = {
  livery: LIVERY,
  cab: { kind: "cabover", length: NOSE - CAB_BACK, width: 2.27, floor: 1.3, top: 3.2, screen: [2.1, 2.92], rake: 0.2, grille: "none", lamps: "rect", mirrors: "arm" },
  chassis: { length: 9.4, wheel: WHEEL_R, frame: 1.06, axles: [{ at: NOSE, steer: true }, { at: NOSE + 1.795, steer: true }, { at: NOSE + 4.3, drive: true }, { at: NOSE + 5.7, drive: true }] },
  body: { kind: "mixer", from: 2.4, to: 9.4, floor: 1.29, top: 3.88 },
};

// --- the drum -------------------------------------------------------------------------------

/** The drum's front end on its axis, and the axis's slope. */
const DRUM_X = -1.93;
const DRUM_Y = 2.19;
const TILT = 0.195;
/** [metres back along the axis, radius]: the blunt dome, the belly, the cone up to the mouth. */
const DRUM: Array<[number, number]> = [
  [0, 0.34], [0.11, 0.7], [0.27, 0.93], [0.5, 1.085], [0.95, 1.175], [1.75, 1.21], [2.5, 1.19], [3.3, 1.08], [4.15, 0.9], [5.05, 0.6],
];
const DRUM_SIDES = 22;

function drumRadius(s: number): number {
  for (let i = 0; i + 1 < DRUM.length; i++) {
    const [a, b] = [DRUM[i]!, DRUM[i + 1]!];
    if (s <= b[0]) return a[1] + ((b[1] - a[1]) * (s - a[0])) / (b[0] - a[0]);
  }
  return DRUM[DRUM.length - 1]![1];
}

/** A point of the drum's frame: `s` along its axis, radius `r`, `a` from the right side up. */
function drumAt(s: number, r: number, a: number): Vec3 {
  const up = r * Math.sin(a);
  return [O + DRUM_X - s * Math.cos(TILT) + up * Math.sin(TILT), DRUM_Y + s * Math.sin(TILT) + up * Math.cos(TILT), r * Math.cos(a)];
}

/** A band of the drum between two stations [s, r], facing out (into the axis where the stations run ahead). */
function drumBand(m: MeshBuilder, mat: string, p: readonly [number, number], q: readonly [number, number]): void {
  for (let i = 0; i < DRUM_SIDES; i++) {
    const [a, b] = [((i - 0.5) * 2 * Math.PI) / DRUM_SIDES, ((i + 0.5) * 2 * Math.PI) / DRUM_SIDES];
    const [A, B, C, D] = [drumAt(p[0], p[1], a), drumAt(p[0], p[1], b), drumAt(q[0], q[1], b), drumAt(q[0], q[1], a)];
    m.quad(mat, A, B, C, D);
  }
}

/** The closed disc across the drum at `s`, facing ahead (`e` 1) or back (-1). */
function drumDisc(m: MeshBuilder, mat: string, s: number, r: number, e: number): void {
  const pts = Array.from({ length: DRUM_SIDES }, (_, i) => drumAt(s, r, ((i - 0.5) * 2 * Math.PI) / DRUM_SIDES));
  const tris: Vec3[] = [];
  for (let i = 1; i + 1 < pts.length; i++) tris.push(pts[0]!, pts[i]!, pts[i + 1]!);
  m.facets(mat, tris, [e, 0, 0]);
}

function drum(k: Kit): void {
  const m = k.m;
  m.scope("drum", () => {
    for (let i = 0; i + 1 < DRUM.length; i++) drumBand(m, "body", DRUM[i]!, DRUM[i + 1]!);
    drumDisc(m, "body", 0, DRUM[0]![1], 1);
    m.scope("roller ring", () => {
      drumBand(m, "body2", [4.08, 0.9], [4.08, 0.945]);
      drumBand(m, "body2", [4.08, 0.945], [4.2, 0.945]);
      drumBand(m, "hub", [4.2, 0.945], [4.2, 0.86]);
    });
    m.scope("mouth", () => {
      drumBand(m, "body2", [5.05, 0.6], [5.05, 0.53]);
      drumBand(m, "hub", [5.05, 0.53], [4.7, 0.53]);
      drumDisc(m, "seam", 4.7, 0.53, -1);
      // the start of the two mixing spirals inside
      for (const a0 of [0.4, 0.4 + Math.PI]) for (let i = 0; i < 4; i++) {
        const [a, b] = [a0 + i * 0.5, a0 + (i + 1) * 0.5];
        const [s, t] = [5.0 - i * 0.045, 5.0 - (i + 1) * 0.045];
        for (const e of [1, -1]) m.facets("steel", [drumAt(s, 0.52, a), drumAt(t, 0.52, b), drumAt(t, 0.33, b), drumAt(s, 0.52, a), drumAt(t, 0.33, b), drumAt(s, 0.33, a)], [e, 0, 0]);
      }
    });
    m.scope("hatch", () => {
      // the bolted cover on the belly's right shoulder, following the shell
      const [sc, ac] = [1.78, 0.87];
      const at = (rad: number, f: number, by: number): Vec3 => {
        const s = sc + rad * Math.cos(f);
        const r = drumRadius(s);
        return drumAt(s, r + by, ac + (rad * Math.sin(f)) / r);
      };
      const out: Vec3 = [0.1, Math.sin(ac), Math.cos(ac)];
      const n = 12;
      for (let i = 0; i < n; i++) {
        const [a, b] = [(i * 2 * Math.PI) / n, ((i + 1) * 2 * Math.PI) / n];
        m.facets("body2", [at(0.34, a, 0.022), at(0.34, b, 0.022), at(0.31, b, 0.03), at(0.34, a, 0.022), at(0.31, b, 0.03), at(0.31, a, 0.03)], out);
        m.facets("body", [at(0, 0, 0.03), at(0.31, a, 0.03), at(0.31, b, 0.03)], out);
        if (i % 2 === 0) m.facets("steel", [at(0.27, a - 0.05, 0.036), at(0.27, a + 0.05, 0.036), at(0.24, a, 0.036)], out);
      }
    });
  });
}

// --- the mixer's frame, tank and rear --------------------------------------------------------

/** A convex plate in the side plane, |z| from `za` to `zb`, on side `s`. */
function web(k: Kit, mat: string, s: number, pts: ReadonlyArray<readonly [number, number]>, za: number, zb: number): void {
  k.slab(mat, pts.map(([x, y]): Vec3 => [O + x, y, s * zb]), [0, 0, -s * (zb - za)]);
}

function mixerFront(k: Kit): void {
  const X = (x: number): number => O + x;
  k.m.scope("front pedestal", () => {
    k.blk("body", X(-1.55), X(-0.8), 1.28, 1.44, -0.62, 0.62);
    for (const s of [-1, 1]) web(k, "body", s, [[-1.52, 1.43], [-0.9, 1.43], [-1.12, 1.88], [-1.48, 1.92]], 0.2, 0.42);
    k.blk("body", X(-1.46), X(-1.14), 1.42, 1.86, -0.22, 0.22);
    // the gearbox that turns the drum, its bolted flanges, the motor behind it
    k.m.scope("gearbox", () => {
      k.cylX("body", X(-1.8), X(-1.08), 2.09, 0, 0.24, 12);
      k.cylX("body2", X(-1.88), X(-1.8), 2.12, 0, 0.33, 12);
      k.cylX("hub", X(-1.09), X(-0.86), 2.09, 0, 0.14, 10);
    });
    k.blk("steel", X(-1.5), X(-1.22), 1.62, 1.8, 0.43, 0.62);
    k.blk("hub", X(-1.44), X(-1.28), 1.44, 1.63, 0.45, 0.58);
    // the valve block and the washing pipe over the second axle
    k.blk("body", X(-1.32), X(-1.0), 1.43, 1.6, 0.6, 0.78);
    k.rod("body", [X(-1.3), 1.5, 0.72], [X(-1.82), 1.5, 0.83], 0.038, 8);
  });
  k.m.scope("water tank", () => {
    const [x, y] = [X(-0.95), 2.66];
    const ring = (r: number): Ring => Array.from({ length: 14 }, (_, i): [number, number] => [x + r * Math.cos((i * Math.PI) / 7), y + r * Math.sin((i * Math.PI) / 7)]);
    k.m.sweep("body", "z", ring(0.345), -0.98, ring(0.345), 0.98, false);
    for (const s of [-1, 1]) {
      k.m.sweep("body", "z", ring(0.345), s * 0.98, ring(0.25), s * 1.06);
      k.cylZ("body2", x, y - 0.17, ...ord(s * 1.05, s * 1.1), 0.05, 6);
      k.blk("body2", x - 0.06, x + 0.05, y + 0.24, y + 0.3, ...ord(s * 0.96, s * 1.045));
      // the maker's name on its plate
      k.sidePanel("plate", s, 1.075, x - 0.215, x + 0.215, y - 0.03, y + 0.15, 0.012, 0.09);
      k.m.facets("canvas", strokeText("SEMIX", x - s * 0.195, y + 0.0, 0.118, 0.066, 0.015, s < 0, 0.022).map(([a, b]): Vec3 => [a, b, s * 1.091]), [0, 0, s]);
    }
    for (const s of [-1, 1]) web(k, "body", s, [[-1.3, 2.28], [-1.12, 2.28], [-0.82, 2.42], [-1.24, 2.45]], 0.22, 0.34);
    k.blk("body", X(-1.32), X(-1.1), 2.2, 2.32, -0.34, 0.34);
  });
  k.m.scope("exhaust", () => {
    const [x, z] = [X(-0.52), 0.66];
    k.cylY("steel", x, z, 1.32, 2.2, 0.13, 10);
    k.rod("steel", [x, 2.18, z], [x, 2.3, z], 0.08, 8);
    k.rod("alloy", [x, 2.28, z], [x, 3.18, z], 0.058, 8);
    k.rod("alloy", [x, 3.165, z], [x - 0.03, 3.3, z + 0.01], 0.058, 8);
    k.rod("alloy", [x - 0.025, 3.285, z + 0.01], [x - 0.12, 3.39, z + 0.04], 0.056, 8);
    // the air intake on the cab's other rear corner
    k.blk("trim", X(-0.5), X(-0.37), 1.5, 2.86, -1.06, -0.82);
    for (let i = 0; i < 3; i++) k.blk("hub", X(-0.49), X(-0.38), 1.85 + i * 0.35, 1.9 + i * 0.35, -1.075, -1.05);
  });
}

function mixerRear(k: Kit): void {
  const X = (x: number): number => O + x;
  k.m.scope("rear pedestal", () => {
    k.blk("body", X(-6.45), X(-4.0), 1.27, 1.34, -0.62, 0.62);
    for (const s of [-1, 1]) {
      web(k, "body", s, [[-6.36, 1.33], [-4.0, 1.33], [-4.02, 1.4], [-5.45, 1.88], [-6.12, 2.08], [-6.36, 2.02]], 0.44, 0.6);
      // the ledge that carries the rollers
      k.slab("body2", [[X(-5.46), 1.9, s * 0.42], [X(-5.46), 1.9, s * 0.66], [X(-6.12), 2.1, s * 0.66], [X(-6.12), 2.1, s * 0.42]], [0, -0.05, 0]);
      k.rod("hub", drumAt(4.03, 1.055, -Math.PI / 2 + s * 0.62), drumAt(4.25, 1.055, -Math.PI / 2 + s * 0.62), 0.105, 8);
      web(k, "body2", s, [[-5.98, 2.0], [-5.72, 1.94], [-5.76, 2.2], [-5.92, 2.22]], 0.66, 0.7);
      // the arm rising beside the mouth, its post and its head
      web(k, "body", s, [[-6.18, 1.9], [-5.82, 1.9], [-5.93, 2.38], [-6.2, 2.34]], 0.76, 0.84);
      web(k, "body", s, [[-6.2, 2.34], [-5.93, 2.38], [-6.68, 3.12], [-7.2, 3.14], [-7.2, 3.0]], 0.76, 0.84);
      k.blk("body", X(-6.2), X(-5.84), 1.9, 1.98, ...ord(s * 0.58, s * 0.8));
      k.blk("body", X(-7.28), X(-6.7), 3.13, 3.18, ...ord(s * 0.72, s * 0.9));
      // the hooped pipe over the mouth
      const hoop: Vec3[] = [[X(-7.1), 3.16, s * 0.82], [X(-7.02), 3.45, s * 0.8], [X(-6.86), 3.66, s * 0.68], [X(-6.78), 3.74, s * 0.42]];
      for (let i = 0; i + 1 < hoop.length; i++) k.rod("body", hoop[i]!, hoop[i + 1]!, 0.03, 4);
    }
    k.rod("body", [X(-6.78), 3.74, -0.43], [X(-6.78), 3.74, 0.43], 0.03, 4);
    k.blk("body", X(-6.42), X(-6.3), 1.33, 2.0, -0.46, 0.46);
  });
  k.m.scope("hopper", () => {
    const [xt, xb] = [X(-7.36), X(-7.18)];
    const ring = (cx: number, a: number, b: number): Ring => Array.from({ length: 12 }, (_, i): [number, number] => {
      const f = -((i + 0.5) * 2 * Math.PI) / 12;
      return [cx + a * Math.cos(f), b * Math.sin(f)];
    });
    k.m.loft("body", ring(xb, 0.2, 0.27), 2.78, ring(xt, 0.47, 0.56), 3.7, false);
    k.m.cap("body", ring(xb, 0.2, 0.27), 2.78, false);
    // the black rubber collar, open above
    k.m.loft("rubber", ring(xt, 0.485, 0.575), 3.68, ring(xt, 0.5, 0.59), 3.88, false);
    k.m.cap("rubber", ring(xt, 0.485, 0.575), 3.68, false);
    const [a, b, c] = [ring(xt, 0.5, 0.59), ring(xt, 0.45, 0.54), ring(xb, 0.18, 0.24)];
    for (let i = 0; i < 12; i++) {
      const j = (i + 1) % 12;
      const P = (r: Ring, n: number, y: number): Vec3 => [r[n]![0], y, r[n]![1]];
      k.m.facets("rubber", [P(a, i, 3.88), P(a, j, 3.88), P(b, j, 3.88), P(a, i, 3.88), P(b, j, 3.88), P(b, i, 3.88)], [0, 1, 0]);
      const inwards: Vec3 = [-Math.cos(-((i + 1) * 2 * Math.PI) / 12), 0.5, -Math.sin(-((i + 1) * 2 * Math.PI) / 12)];
      k.m.facets("body2", [P(b, i, 3.88), P(b, j, 3.88), P(c, j, 3.0), P(b, i, 3.88), P(c, j, 3.0), P(c, i, 3.0)], inwards);
    }
    k.m.cap("seam", c, 3.0);
    k.pair("body", X(-7.3), X(-7.0), 3.17, 3.24, 0.36, 0.86);
  });
  k.m.scope("discharge", () => {
    // the V of two wings under the mouth, down to the rubber collar
    for (const s of [-1, 1]) {
      const [a, b, c, d]: [Vec3, Vec3, Vec3, Vec3] = [[X(-6.98), 3.1, s * 0.78], [X(-7.72), 3.02, s * 0.6], [X(-7.6), 2.42, s * 0.2], [X(-7.14), 2.42, s * 0.24]];
      const by = 0.03;
      const inn = ([x, y, z]: Vec3): Vec3 => [x, y, z - s * by];
      k.m.facets("body", [a, b, c, a, c, d], [0, -0.4, s]);
      k.m.facets("body2", [inn(a), inn(b), inn(c), inn(a), inn(c), inn(d)], [0, 0.4, -s]);
      for (const [p, q] of [[a, b], [b, c], [c, d], [d, a]] as const) {
        const mid: Vec3 = [(p[0] + q[0]) / 2 - X(-7.36), (p[1] + q[1]) / 2 - 2.75, 0];
        k.m.facets("body", [p, q, inn(q), p, inn(q), inn(p)], mid);
      }
    }
    k.slab("body", [[X(-6.98), 3.08, -0.74], [X(-6.98), 3.08, 0.74], [X(-7.14), 2.44, 0.22], [X(-7.14), 2.44, -0.22]], [-0.03, 0, 0]);
    const oval = (g: number): Ring => Array.from({ length: 12 }, (_, i): [number, number] => {
      const f = -((i + 0.5) * Math.PI) / 6;
      return [X(-7.37) + (0.26 - g) * Math.cos(f), (0.27 - g) * Math.sin(f)];
    });
    k.m.loft("rubber", oval(0.02), 2.24, oval(0), 2.46);
    k.m.cap("rubber", oval(0.02), 2.24, false);
    // the main chute, swung to the left and folded down for the road: a half-round trough
    const [p, q]: [Vec3, Vec3] = [[X(-7.36), 2.26, 0.26], [X(-7.36), 1.5, -0.78]];
    const len = Math.hypot(q[1] - p[1], q[2] - p[2]);
    const dn: Vec3 = [0, q[2] / len - p[2] / len, -(q[1] - p[1]) / len];
    const at = (e: Vec3, r: number, f: number): Vec3 => [e[0] + r * Math.cos(f), e[1] + dn[1] * r * Math.sin(f), e[2] + dn[2] * r * Math.sin(f)];
    const n = 6;
    for (let i = 0; i < n; i++) {
      const [f, g] = [(i * Math.PI) / n, ((i + 1) * Math.PI) / n];
      const h = (f + g) / 2;
      const out: Vec3 = [Math.cos(h), dn[1] * Math.sin(h), dn[2] * Math.sin(h)];
      const [P, Q, R, S] = [at(p, 0.3, f), at(p, 0.3, g), at(q, 0.22, g), at(q, 0.22, f)];
      k.m.facets("steel", [P, Q, R, P, R, S], out);
      const [U, V, W, Z] = [at(p, 0.275, f), at(p, 0.275, g), at(q, 0.195, g), at(q, 0.195, f)];
      k.m.facets("alloy", [U, V, W, U, W, Z], [-out[0], -out[1], -out[2]]);
      const along: Vec3 = [0, q[1] - p[1], q[2] - p[2]];
      k.m.facets("steel", [S, R, W, S, W, Z], along);
      k.m.facets("steel", [P, Q, V, P, V, U], [0, -along[1], -along[2]]);
    }
    for (const e of [1, -1]) {
      const f = e > 0 ? 0 : Math.PI;
      k.m.facets("steel", [at(p, 0.3, f), at(q, 0.22, f), at(q, 0.195, f), at(p, 0.3, f), at(q, 0.195, f), at(p, 0.275, f)], [0, -dn[1], -dn[2]]);
    }
    // its swivel post on the frame's end, and the prop
    k.cylY("body", X(-6.98), 0, 1.3, 2.3, 0.06, 8);
    k.blk("body", X(-7.02), X(-6.4), 1.26, 1.36, -0.12, 0.12);
    k.rod("body", [X(-6.98), 2.22, 0], [X(-7.2), 2.2, 0.12], 0.04, 6);
    k.rod("trim", [X(-6.98), 1.42, 0], [X(-7.22), 1.62, -0.42], 0.03, 6);
  });
  k.m.scope("ladder", () => {
    const zi = -1.08;
    for (const x of [-6.62, -7.02]) k.blk("alloy", X(x) - 0.022, X(x) + 0.022, 1.45, 3.62, zi - 0.03, zi + 0.03);
    for (let i = 0; i < 8; i++) {
      const y = 1.52 + i * 0.29;
      const rung: Ring = [[zi - 0.018, y], [zi + 0.018, y], [zi + 0.018, y + 0.03], [zi - 0.018, y + 0.03]];
      k.m.sweep("alloy", "x", rung, X(-7.02), rung, X(-6.62), false);
    }
    k.blk("body", X(-7.9), X(-6.6), 2.585, 2.65, -1.04, -0.62);
    // the platform's rails
    for (const y of [3.07, 3.6]) {
      k.rod("body", [X(-7.0), y, zi + 0.02], [X(-7.9), y, zi + 0.04], 0.02, 4);
      k.rod("body", [X(-7.9), y, zi + 0.04], [X(-7.9), y, -0.6], 0.02, 4);
    }
    for (const [x, z] of [[-7.88, -1.04], [-7.88, -0.62]] as const) k.rod("body", [X(x), 2.64, z], [X(x), 3.6, z], 0.02, 4);
    k.rod("body", [X(-6.55), 2.0, -0.8], [X(-6.75), 2.6, -0.84], 0.035, 6);
    k.blk("body", X(-7.06), X(-6.4), 1.36, 1.44, -1.1, -0.44);
  });
  k.m.scope("chute extensions", () => {
    // the right side's two black troughs in their orange cradles
    k.blk("body", X(-6.44), X(-4.9), 1.24, 1.32, 0.6, 1.2);
    for (const z of [0.76, 1.06]) {
      k.cylX("trim", X(-6.5), X(-5.5), 1.59, z, 0.125, 10);
      for (const x of [-6.44, -5.55]) k.cylX("reflector", X(x) - 0.018, X(x) + 0.018, 1.59, z, 0.147, 7);
      k.blk("body", X(-6.36), X(-6.3), 1.31, 1.48, z - 0.07, z + 0.07);
      k.blk("body", X(-5.7), X(-5.64), 1.31, 1.48, z - 0.07, z + 0.07);
    }
    k.rod("reflector", [X(-6.5), 1.7, 1.17], [X(-5.5), 1.7, 1.17], 0.018, 4);
    // the left side's longer tube, a steel spout before it
    k.blk("body", X(-6.44), X(-4.4), 1.24, 1.32, -1.2, -0.6);
    k.cylX("trim", X(-6.0), X(-5.05), 1.5, -0.98, 0.165, 10);
    for (const x of [-5.9, -5.2]) k.cylX("steel", X(x) - 0.018, X(x) + 0.018, 1.5, -0.98, 0.18, 10);
    const spout = (r: number): Ring => Array.from({ length: 10 }, (_, i): [number, number] => [-0.98 + r * Math.cos((i * Math.PI) / 5), 1.5 + r * Math.sin((i * Math.PI) / 5)]);
    k.m.sweep("alloy", "x", spout(0.16), X(-4.98), spout(0.1), X(-4.4));
  });
}

// --- the chassis ------------------------------------------------------------------------------

function chassis(k: Kit): void {
  const X = (x: number): number => O + x;
  const ay = axleY(WHEEL_R);
  k.m.scope("frame", () => {
    k.pair("chassis", X(-6.85), X(1.2), 0.78, 1.07, 0.37, 0.46);
    k.blk("chassis", X(-0.6), X(1.15), 0.62, 1.19, -0.45, 0.45); // the engine under the cab
    k.pair("body", X(-6.85), X(-0.6), 1.06, 1.28, 0.38, 0.52);
    for (const x of [-0.75, -2.7, -3.5, -5.0]) k.blk("chassis", X(x) - 0.06, X(x) + 0.06, 0.82, 1.2, -0.38, 0.38);
  });
  k.m.scope("springs and axles", () => {
    for (const x of [AXLES[0], AXLES[1]]) {
      k.blk("chassis", X(x) - 0.075, X(x) + 0.075, ay - 0.13, ay + 0.05, -0.78, 0.78);
      for (const [l, y0, y1] of [[0.62, 0.69, 0.785], [0.36, ay + 0.04, 0.7]] as Array<[number, number, number]>) k.pair("chassis", X(x) - l, X(x) + l, y0, y1, 0.36, 0.45);
    }
    const mid = (AXLES[2] + AXLES[3]) / 2;
    for (const x of [AXLES[2], AXLES[3]]) {
      k.cylZ("chassis", X(x), ay, -0.62, 0.62, 0.1, 6);
      k.cylX("chassis", X(x) - 0.26, X(x) + 0.26, ay, 0, 0.21, 8);
    }
    k.pair("chassis", X(mid) - 0.8, X(mid) + 0.8, ay + 0.1, ay + 0.25, 0.36, 0.46);
    k.pair("chassis", X(mid) - 0.22, X(mid) + 0.22, 0.4, 0.8, 0.34, 0.5);
    k.rod("steel", [X(-2.6), 0.85, 0], [X(AXLES[2] + 0.2), ay + 0.05, 0], 0.055, 6);
    k.rod("steel", [X(AXLES[2] - 0.2), ay + 0.05, 0], [X(AXLES[3] + 0.2), ay + 0.05, 0], 0.05, 6);
  });
  k.m.scope("arches", () => {
    const arc = (x: number, r: number, a0: number, a1: number, n: number): Array<[number, number]> => Array.from({ length: n + 1 }, (_, i) => {
      const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
      return [X(x) + r * Math.cos(a), ay + r * Math.sin(a)];
    });
    for (const s of [-1, 1]) {
      const across = (mat: string, x0: number, x1: number, y0: number, y1: number, a: number, b: number): void => {
        const [z0, z1] = ord(s * a, s * b);
        k.blk(mat, X(x0), X(x1), y0, y1, z0, z1);
      };
      const a2 = AXLES[1];
      // the second axle's arch, its broad lip and its flap
      const outer: Array<[number, number]> = [[0.7, 0.03], [0.76, 0.42], [0.7, 0.66], [0.55, 0.77], [0.2, 0.81], [-0.06, 0.785], [-0.32, 0.68], [-0.51, 0.45], [-0.61, 0.07]].map(([x, y]): [number, number] => [X(a2) + x!, ay + y!]);
      archBand(k, "bumper", outer, arc(a2, 0.6, 3, 173, 8), s, 0.84, 1.215);
      archEdge(k, "bumper", arc(a2, 0.645, 3, 173, 8), arc(a2, 0.605, 3, 173, 8), s, 1.215, 1.232);
      across("trim", a2 - 0.645, a2 - 0.605, 0.2, 0.72, 0.87, 1.2);
      across("marker", a2 + 0.61, a2 + 0.69, 1.13, 1.2, 1.2, 1.232);
      // a round black guard over each drive axle, its bright edge
      for (const x of [AXLES[2], AXLES[3]]) {
        archBand(k, "trim", arc(x, 0.66, 8, 172, 7), arc(x, 0.625, 8, 172, 7), s, 0.56, 1.225);
        archEdge(k, "alloy", arc(x, 0.659, 8, 172, 7), arc(x, 0.628, 8, 172, 7), s, 1.226, 1.231, false);
      }
      across("marker", -3.66, -3.6, 0.94, 1.0, 1.16, 1.225);
      across("trim", -6.43, -6.39, 0.2, 0.7, 0.6, 1.21);
      across("trim", -6.42, -6.34, 0.62, 0.78, 0.4, 1.2);
    }
  });
  k.m.scope("tanks and guards", () => {
    for (const s of [-1, 1]) {
      /** A tank or box along the frame, its outer edges chamfered by `e`. */
      const tank = (mat: string, x0: number, x1: number, y0: number, y1: number, z1: number, e: number, zi = 0.56): void => {
        const pts: Ring = [[zi, y0], [z1 - e, y0], [z1, y0 + e], [z1, y1 - e], [z1 - e, y1], [zi, y1]];
        const ring = pts.map(([a, y]): [number, number] => [s * a, y]);
        if (s < 0) ring.reverse();
        k.m.sweep(mat, "x", ring, X(x0), ring, X(x1));
      };
      // the bright box between the steered axles
      tank("alloy", -1.05, -0.7, 0.4, 1.07, 1.21, 0.035);
      k.sidePanel("rim", s, 1.21, X(-1.02), X(-0.73), 0.44, 1.03, 0.008, 0.02);
      k.m.facets("steel", strokeText("MAN", X(-0.875) - s * 0.105, 0.8, 0.055, 0.058, 0.018, s < 0, 0.012).map(([x, y]): Vec3 => [x, y, s * 1.221]), [0, 0, s]);
      // the black fuel tank in its two straps
      tank("grille", -3.44, -2.46, 0.5, 1.06, 1.17, 0.09, 0.47);
      for (const x of [-3.3, -2.72]) tank("alloy", x - 0.028, x + 0.028, 0.488, 1.072, 1.182, 0.09, 0.48);
      k.cylY("trim", X(-3.0), s * 0.86, 1.05, 1.095, 0.06, 8);
      const [z0, z1] = ord(s * 1.17, s * 1.21);
      k.blk("bumper", X(-3.6), X(-2.44), 0.35, 0.45, z0, z1);
      for (const x of [-3.36, -2.66]) k.blk("chassis", X(x) - 0.03, X(x) + 0.03, 0.4, 0.52, ...ord(s * 0.9, s * 1.18));
    }
  });
  k.m.scope("tail", () => {
    k.blk("chassis", X(-6.95), X(-6.83), 0.78, 1.2, -0.62, 0.62);
    k.blk("chassis", X(-6.92), X(-6.84), 0.84, 0.94, -1.18, 1.18);
    for (const s of [-1, 1]) {
      k.blk("trim", X(-6.98), X(-6.86), 0.8, 0.97, ...ord(s * 0.78, s * 1.19));
      k.endPanel("lampTail", -1, X(-6.98), ...ord(s * 0.95, s * 1.17), 0.82, 0.95, 0.012, 0.02);
      k.endPanel("lampAmber", -1, X(-6.98), ...ord(s * 0.8, s * 0.93), 0.82, 0.95, 0.012, 0.02);
      k.slab("chassis", [[X(-6.8), 0.8, s * 0.46], [X(-6.6), 0.8, s * 0.46], [X(-7.16), 0.42, s * 0.46], [X(-7.24), 0.46, s * 0.46]], [0, 0, -s * 0.09]);
    }
    k.blk("trim", X(-7.26), X(-7.14), 0.42, 0.54, -1.16, 1.16);
    k.blk("plate", X(-6.985), X(-6.94), 0.98, 1.09, -0.26, 0.26);
  });
}

/** Surfaces of revolution about a wheel's axle: `[d, r]` rows outwards from the inner face, each band in the later row's material. */
export function lathe(k: Kit, x: number, y: number, zi: number, face: number, rows: ReadonlyArray<{ d: number; r: number; mat: string }>, n: number): void {
  const P = (p: { d: number; r: number }, a: number): Vec3 => [x + p.r * Math.cos(a), y + p.r * Math.sin(a), zi + face * p.d];
  for (let i = 1; i < rows.length; i++) {
    const [p, q] = [rows[i - 1]!, rows[i]!];
    for (let j = 0; j < n; j++) {
      const [a, b] = [((j - 0.5) * 2 * Math.PI) / n, ((j + 0.5) * 2 * Math.PI) / n];
      const h = (a + b) / 2;
      const out: Vec3 = [(q.d - p.d) * Math.cos(h), (q.d - p.d) * Math.sin(h), face * (p.r - q.r)];
      if (p.r > 0) k.m.facets(q.mat, [P(p, a), P(p, b), P(q, b)], out);
      if (q.r > 0) k.m.facets(q.mat, [P(p, a), P(q, b), P(q, a)], out);
    }
  }
}

const spinName = (steer: boolean, nth: number, s: number): string => `wheel-${steer ? `front${nth > 1 ? `-${nth}` : ""}` : `rear-${nth}`}-${s < 0 ? "left" : "right"}${steer ? "-spin" : ""}`;

/**
 * A wheel: the tyre, and in it as a rolling part the polished rim: a steered wheel's cone with
 * ten holes round its proud ring of ten nuts, a drive wheel's deep dish with its holes at the bottom.
 */
function wheel(k: Kit, x: number, z0: number, z1: number, s: number, spin: string | null, steer: boolean): void {
  const r = WHEEL_R;
  const ay = axleY(r);
  const W = z1 - z0;
  const zi = s > 0 ? z0 : z1;
  if (spin === null) {
    lathe(k, x, ay, zi, s, [{ d: 0, r: 0, mat: "rubber" }, { d: 0, r, mat: "rubber" }, { d: W, r, mat: "rubber" }, { d: W, r: 0, mat: "rubber" }], TYRE_SIDES);
    return;
  }
  lathe(k, x, ay, zi, s, [{ d: 0, r: 0, mat: "rubber" }, { d: 0, r, mat: "rubber" }, ...(steer ? [{ d: W - 0.05, r, mat: "rubber" }, { d: W, r: 0.9 * r, mat: "rubber" }] : [{ d: W, r, mat: "rubber" }]), { d: W - 0.004, r: 0.545 * r, mat: "rubber" }], TYRE_SIDES);
  const A = (rad: number, a: number, d: number): Vec3 => [x + rad * Math.cos(a), ay + rad * Math.sin(a), zi + s * d];
  /** A dark hole across the dish between two rows, `w` half its angle. */
  const hole = (r0: number, d0: number, r1: number, d1: number, a: number, w: number): void => {
    const rm = (r0 + r1) / 2;
    const dm = (d0 + d1) / 2 + 0.002;
    const ring: Vec3[] = [A(r0, a, d0), A(rm, a + w, dm), A(r1, a, d1), A(rm, a - w, dm)];
    k.m.facets("seam", [1, 2].flatMap((i) => [ring[0]!, ring[i]!, ring[i + 1]!]), [0, 0, s]);
  };
  k.m.spin(spin, [x, ay, (z0 + z1) / 2], () => {
    const rows = steer
      ? [{ d: W - 0.01, r: 0.302, mat: "alloy" }, { d: W - 0.03, r: 0.272, mat: "alloy" }, { d: W + 0.012, r: 0.192, mat: "rim" }, { d: W + 0.02, r: 0.18, mat: "chrome" }, { d: W + 0.02, r: 0.1, mat: "rim" }, { d: W - 0.04, r: 0.09, mat: "hub" }, { d: W - 0.04, r: 0, mat: "seam" }]
      : [{ d: W - 0.01, r: 0.302, mat: "alloy" }, { d: W - 0.03, r: 0.27, mat: "chrome" }, { d: W - 0.16, r: 0.25, mat: "alloy" }, { d: W - 0.135, r: 0.115, mat: "rim" }, { d: W - 0.05, r: 0.1, mat: "hub" }, { d: W - 0.05, r: 0, mat: "hub" }];
    lathe(k, x, ay, zi, s, rows, 12);
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5;
      const [rn, dn] = [0.142, W + 0.02];
      if (steer) hole(0.264, W - 0.021, 0.206, W + 0.009, a + Math.PI / 10, 0.14);
      else hole(0.238, W - 0.152, 0.19, W - 0.143, a + Math.PI / 10, 0.14);
      if (!steer) continue;
      const foot = Array.from({ length: 3 }, (_, j): Vec3 => {
        const f = a + (j * 2 * Math.PI) / 3;
        return [x + rn * Math.cos(a) + 0.021 * Math.cos(f), ay + rn * Math.sin(a) + 0.021 * Math.sin(f), zi + s * (dn - 0.002)];
      });
      foot.forEach((v, j) => k.m.facets("hub", [v, foot[(j + 1) % 3]!, [x + rn * Math.cos(a), ay + rn * Math.sin(a), zi + s * (dn + 0.02)]], [0, 0, s]));
    }
  });
}

/** The mixer truck: one body with four steered wheels in it, every outer wheel rolling. */
export function mixerTruck(): MeshBuilder {
  const k = new Kit(SPEC);
  const m = k.m;
  m.part("body", [0, 0, 0], () => {
    m.scope("cab", () => manTgsCab(k, O));
    m.scope("chassis", () => chassis(k));
    m.scope("mixer", () => {
      drum(k);
      mixerFront(k);
      mixerRear(k);
    });
    m.scope("rear wheels", () => {
      for (const [i, x] of [AXLES[2], AXLES[3]].entries()) for (const s of [-1, 1]) {
        wheel(k, O + x, ...ord(s * 0.57, s * 0.87), s, null, false);
        wheel(k, O + x, ...ord(s * 0.92, s * 1.22), s, spinName(false, i + 1, s), false);
      }
    });
  });
  // both front axles steer, about the middle of the rear pair
  const pivot = (AXLES[2] + AXLES[3]) / 2;
  const axles = [AXLES[0], AXLES[1]].map((x, i) => {
    const name = (side: string): string => `wheel-front${i > 0 ? "-2" : ""}-${side}`;
    const nodes = steeredWheels(m, "body", O + x, axleY(WHEEL_R), (s, z0, z1) => wheel(k, O + x, z0, z1, s, spinName(true, i + 1, s), true), STEER_TYRE, [name("left"), name("right")]);
    return { nodes, wheelbase: x - pivot };
  });
  m.rig = { steer: { axles, maxAngleDeg: 40, track: STEER_TYRE[0] + STEER_TYRE[1] } };
  rollWheels(m, [spinName(true, 1, -1), spinName(true, 1, 1), spinName(true, 2, -1), spinName(true, 2, 1), spinName(false, 1, -1), spinName(false, 1, 1), spinName(false, 2, -1), spinName(false, 2, 1)], 2 * WHEEL_R);
  return m;
}

/**
 * The mixer from afar (lodRoad.ts truckLod): the raked white cab on its grey foot, the windscreen
 * and the black grille, the drum with its blunt front and long rising cone, the hopper, the water
 * tank, the dark chassis and four axles' wheels.
 */
export function mixerTruckLod(): MeshBuilder {
  const ring = (s: number): [number, number, number] => [O + DRUM_X - s * Math.cos(TILT), drumRadius(s), DRUM_Y + s * Math.sin(TILT)];
  const levels = [{ y: 1.3, xf: O + NOSE, hw: 1.13 }, { y: 3.12, xf: O + 1.2, hw: 1.02 }];
  return truckLod({
    palette: truckPalette(LIVERY),
    cab: {
      body: levelCab(O + CAB_BACK, levels, { y: 0.58, top: 1.3, xf: O + 1.49 }, { side: [[0.58, 1.3, "bumper"], [1.3, 3.12, "cab"]], roof: "cab" }),
      windscreen: { half: 0.97, y: [1.96, 2.9] },
      sideWindows: [{ x: [O - 0.12, O + 1.1], y: [2.2, 2.84] }],
      front: [{ half: 0.7, y: [1.32, 1.72], mat: "grille", optional: 21 }],
    },
    parts: [
      blockPart("chassis", "chassis", [O - 7.55, O + CAB_BACK], [0.5, 1.28], [-1.17, 1.17]),
      { draw: (m) => m.scope("drum", () => lodTube(m, "body", [ring(0.27), ring(1.6), ring(5.05)], 6, ["flat", "flat"])) },
      blockPart("hopper", "body", [O - 7.85, O - 6.85], [1.4, 3.86], [-0.5, 0.5], { optional: 22, top: false }),
      blockPart("water tank", "body", [O - 1.33, O - 0.66], [2.36, 3.02], [-1.05, 1.05], { optional: 17 }),
    ],
    wheels: { mat: "chassis", r: WHEEL_R, axles: AXLES.map((x) => ({ x: O + x, z: 1.235 })) },
  }, 100);
}
