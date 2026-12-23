// The platelayers' trolley of the animal-drawn rail vehicles (animalRail.ts registers it;
// docs/models/animal-drawn-vehicles.md): a light standard-gauge flat trolley, pushed by its
// gang or drawn by a horse, with two benches back to back set on its platform for six.
//
// Measured from assets/animal-rail-trolley (both prototypes are hand-pushed; the benches,
// the handbrake and the hitch are the model's own):
//   the platform (geograph 502482), scaled by the 1.5 m between the rail heads under it, the
//   camera about 1.4 m over them: 1.65-1.7 m wide, 2.1 m long, two plain sheets with one
//   crosswise joint at the middle (0.52 of the length), a steel edge 0.053 m deep round them,
//   its lip a little proud, two straps down each end 0.4 m from the middle, worn yellow
//   paint on the end; the wheels right under the deck's sides, a hand's breadth inside them;
//   the running gear (9036T, Manchester): wheels 0.43-0.46 m across, a deep tyre and a
//   dished centre with eight round-cornered holes and a bolted boss, the wheelbase about half the
//   frame's length, black frame bars inside the wheels, the wheels clear below the deck;
//   the lifting handles (156W): brown wooden bars that slide out at the ends.
//
// Axes as animalRail.ts: metres, +X forward, +Y up, +Z right, the treads on y 0.

import type { MeshBuilder } from "./meshBuilder.ts";
import { ngon, type MaterialSpec, type Ring, type Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { TAU } from "./characterKit.ts";
import { lodBlock, lodWheel } from "./lodKit.ts";

export const TROLLEY_PALETTE: Record<string, MaterialSpec> = {
  steel: { color: "#8c9198", metallic: 0.3, roughness: 0.45 },
  tread: { color: "#55524e", metallic: 0.3, roughness: 0.5 },
  wheel: { color: "#2b2c2e", metallic: 0.2, roughness: 0.6 },
  iron: { color: "#2a2b2d", roughness: 0.7 },
  frame: { color: "#35363a", roughness: 0.7 },
  deckSheet: { color: "#5f5d5c", roughness: 0.9 },
  edgeSteel: { color: "#74503f", metallic: 0.1, roughness: 0.8 },
  joint: { color: "#99673f", roughness: 0.9 },
  wornYellow: { color: "#e0a01c", roughness: 0.75 },
  handleWood: { color: "#5a3527", roughness: 0.7 },
  seatWood: { color: "#a8763f", roughness: 0.6 },
};

const HALF = 1.08; // the platform's half length
const HW = 0.84;
const TOP = 0.56;
const EDGE = 0.055; // the edge angle's depth
const UNDER = TOP - EDGE;
const R = 0.23;
const AXLE_X = 0.62;
const SEAT = 1.04; // the seats' top: the riders' height
const BENCH_HW = 0.76;
/** The frame bars inside the wheels: z in and out, bottom. */
const BAR = [0.5, 0.57, 0.39] as const;
/** The draw hook's pin and its height: the team is hitched here. */
export const TROLLEY_HITCH: Vec3 = [HALF + 0.14, 0.46, 0];
export const TROLLEY_REINS: Vec3 = [0.75, 1.24, 0];
export const TROLLEY_WHEEL_D = 2 * R;

/** One wheel on the side s: the tyre with its flange, the centre with eight holes, the boss. */
function wheel(m: MeshBuilder, x: number, s: number): void {
  const n = 24;
  const rot = Math.PI / n;
  const ri = 0.188;
  // the flange inside the rail head, a groove, the worn tread on it and the tyre's outer face
  // (the flange no deeper than the tread: nothing below the rail head;
  // the tread reaches past the head's outer edge)
  const rings: Array<[string, number, number, number]> = [["wheel", R, 0.664, 0.69], ["wheel", R - 0.014, 0.69, 0.7], ["tread", R, 0.7, 0.7925], ["wheel", R - 0.008, 0.7925, 0.8]];
  for (const [mat, ro, a, b] of rings) m.tube(mat, "z", x, R, ro, ri, ...side(s, a, b), n, rot);
  // the centre: a ring in the tyre, a ring round the boss, eight webs widening both ways between the holes
  const [w0, w1] = side(s, 0.722, 0.748);
  m.scope("centre", () => {
    m.tube("wheel", "z", x, R, 0.192, 0.166, w0, w1, n, rot);
    m.tube("wheel", "z", x, R, 0.092, 0.04, w0, w1, 16, Math.PI / 16);
    for (let k = 0; k < 8; k++) {
      const a = (TAU * (k + 0.5)) / 8;
      const at = (r: number, h: number): [number, number] => [x + r * Math.cos(a) - h * Math.sin(a), R + r * Math.sin(a) + h * Math.cos(a)];
      for (const [r0, h0, r1, h1] of [[0.086, 0.032, 0.122, 0.017], [0.122, 0.017, 0.17, 0.042]] as const) {
        const q: Ring = [at(r0, -h0), at(r1, -h1), at(r1, h1), at(r0, h0)];
        m.sweep("wheel", "z", q, w0, q, w1);
      }
    }
  });
  m.scope("boss", () => {
    const boss = ngon(10, 0.056, 0, x, R);
    m.sweep("wheel", "z", boss, ...sweepTo(boss, side(s, 0.665, 0.775)));
    for (let k = 0; k < 6; k++) {
      const a = (TAU * k) / 6;
      const nut = ngon(6, 0.009, 0, x + 0.074 * Math.cos(a), R + 0.074 * Math.sin(a));
      m.sweep("steel", "z", nut, ...sweepTo(nut, side(s, 0.74, 0.76)));
    }
  });
}

/** The tail of a prism's `sweep` arguments along z. */
const sweepTo = (r: Ring, [z0, z1]: [number, number]): [number, Ring, number] => [z0, r, z1];

function wheelset(m: MeshBuilder, name: string, x: number): void {
  m.spin(name, [x, R, 0], () => m.scope("wheelset", () => {
    const axle = ngon(8, 0.03, 0, x, R);
    m.sweep("steel", "z", axle, -0.805, axle, 0.805);
    for (const s of [-1, 1]) m.scope(s > 0 ? "right wheel" : "left wheel", () => wheel(m, x, s));
  }));
}

/** The frame under the platform: two channel bars inside the wheels, cross bars, axle bearings, braces. */
function frame(m: MeshBuilder): void {
  const [z0, z1, y0] = BAR;
  for (const s of [-1, 1]) {
    m.scope(s > 0 ? "right bar" : "left bar", () => {
      const x = HALF - 0.05;
      block(m, "frame", -x, x, y0 + 0.012, UNDER - 0.03, ...side(s, z0, z0 + 0.016));
      block(m, "frame", -x, x, y0, y0 + 0.012, ...side(s, z0, z1));
      block(m, "frame", -x, x, UNDER - 0.03, UNDER - 0.018, ...side(s, z0, z1));
    });
    // the bearings: a plate widening up to the bar, the bush round the axle, its keep bolted under
    m.scope("bearings", () => {
      for (const x of [-AXLE_X, AXLE_X]) {
        const plate: Ring = [[x - 0.06, R - 0.05], [x + 0.06, R - 0.05], [x + 0.15, y0], [x - 0.15, y0]];
        m.sweep("frame", "z", plate, ...sweepTo(plate, side(s, 0.512, 0.54)));
        const bush = ngon(10, 0.052, 0, x, R);
        m.sweep("iron", "z", bush, ...sweepTo(bush, side(s, 0.48, 0.6)));
        block(m, "iron", x - 0.075, x + 0.075, R - 0.075, R - 0.05, ...side(s, 0.505, 0.55));
      }
    });
  }
  // the cross bars carry the platform out over the wheels
  m.scope("cross bars", () => {
    for (const x of [-1.0, -0.62, 0, 0.3, 0.62, 1.0]) block(m, "frame", x - 0.03, x + 0.03, UNDER - 0.018, UNDER, -HW + 0.02, HW - 0.02);
    for (const x of [-1.0, 0, 1.0]) block(m, "frame", x - 0.022, x + 0.022, y0 + 0.02, UNDER - 0.018, -z0, z0);
  });
  m.scope("braces", () => {
    for (const s of [-1, 1]) m.rod("frame", [-0.95, 0.42, s * 0.47], [-0.03, 0.42, s * 0.03], 0.012, 5);
  });
}

/** One end, drawn at +x: the two straps, the draw plate and hook, the wooden lifting bars slid in. */
function end(m: MeshBuilder): void {
  m.scope("straps", () => {
    for (const z of [-0.4, 0.4]) block(m, "edgeSteel", HALF, HALF + 0.01, UNDER - 0.025, TOP - 0.004, z - 0.02, z + 0.02);
  });
  m.scope("worn paint", () => {
    // the yellow left on the edge, as on 502482: most of it over the wheels
    const paint: Array<[number, number, number, number]> = [[0.74, 0.8, 0.02, 0.045], [0.61, 0.69, 0.004, 0.034], [0.43, 0.5, 0.016, 0.048], [0.05, 0.11, 0.012, 0.034], [-0.6, -0.43, 0.016, 0.044]];
    for (const [a, b, lo, hi] of paint) block(m, "wornYellow", HALF, HALF + 0.003, UNDER + lo, UNDER + hi, a, b);
  });
  m.scope("draw hook", () => {
    const [hx, hy] = TROLLEY_HITCH;
    block(m, "iron", 0.99, HALF + 0.012, hy - 0.035, UNDER - 0.004, -0.09, 0.09);
    block(m, "iron", HALF + 0.012, hx, hy - 0.022, hy + 0.022, -0.028, 0.028);
    m.rod("iron", [hx, hy + 0.05, 0], [hx, hy - 0.06, 0], 0.022, 6);
  });
  m.scope("lifting handles", () => {
    for (const z of [-0.36, 0.36]) {
      const s: Ring = ngon(8, 0.024, Math.PI / 8, z, 0.448);
      m.sweep("handleWood", "x", s, 0.4, s, HALF + 0.07);
      const tip: Ring = ngon(8, 0.012, Math.PI / 8, z, 0.448);
      m.sweep("handleWood", "x", s, HALF + 0.07, tip, HALF + 0.085);
      // the iron loops it slides in, hung from the edge and the cross bar
      for (const x of [0.62, 1.03]) block(m, "iron", x - 0.014, x + 0.014, 0.414, UNDER - 0.018, z - 0.034, z + 0.034);
    }
  });
}

/** The platform: two plain sheets, the rusty joint between them, the steel edge round them. */
function platform(m: MeshBuilder): void {
  const lip = 0.022;
  m.scope("sheets", () => {
    for (const [x0, x1] of [[-HALF + lip, -0.016], [0.016, HALF - lip]] as const) block(m, "deckSheet", x0, x1, UNDER, TOP - 0.005, -HW + lip, HW - lip);
    block(m, "joint", -0.016, 0.016, UNDER, TOP - 0.009, -HW + lip, HW - lip);
  });
  m.scope("edge", () => {
    for (const s of [-1, 1]) {
      block(m, "edgeSteel", -HALF, HALF, UNDER, TOP, ...side(s, HW - lip, HW));
      block(m, "edgeSteel", ...side(s, HALF - lip, HALF), UNDER, TOP, -HW + lip, HW - lip);
    }
  });
}

/** One bench, facing +x from the shared back at x 0: three slats on two iron trestles. */
function bench(m: MeshBuilder): void {
  const deck = TOP - 0.005;
  for (let k = 0; k < 3; k++) block(m, "seatWood", 0.05 + k * 0.13, 0.17 + k * 0.13, SEAT - 0.03, SEAT, -BENCH_HW, BENCH_HW);
  for (const z of [-0.66, 0.66]) {
    block(m, "iron", 0.03, 0.42, SEAT - 0.06, SEAT - 0.03, z - 0.018, z + 0.018);
    const leg: Ring = [[0.36, deck], [0.4, deck], [0.4, SEAT - 0.06], [0.36, SEAT - 0.06]];
    m.sweep("iron", "z", leg, z - 0.018, leg, z + 0.018);
    block(m, "iron", 0.33, 0.43, deck, deck + 0.008, z - 0.035, z + 0.035);
    m.rod("iron", [0.37, deck + 0.05, z], [0.03, SEAT - 0.08, z], 0.011, 5, false);
  }
}

function benches(m: MeshBuilder): void {
  m.scope("front bench", () => bench(m));
  m.scope("rear bench", () => m.turned(0, () => bench(m)));
  // the shared back: two rails on the trestles' posts, which stand over the joint
  m.scope("back", () => {
    for (const y of [1.2, 1.4]) block(m, "seatWood", -0.022, 0.022, y, y + 0.11, -BENCH_HW, BENCH_HW);
    for (const z of [-0.66, 0.66]) block(m, "iron", -0.018, 0.018, TOP - 0.009, 1.53, z - 0.022, z + 0.022);
  });
}

/** The handbrake: blocks behind the front wheels on a hung beam, the rod up to the lever at the right side. */
function brake(m: MeshBuilder): void {
  const xb = AXLE_X - R - 0.03;
  m.scope("rigging", () => {
    for (const s of [-1, 1]) {
      block(m, "iron", xb - 0.025, xb + 0.022, R - 0.07, R + 0.07, ...side(s, 0.702, 0.77));
      m.rod("iron", [xb - 0.012, R, s * 0.735], [0.31, UNDER - 0.01, s * 0.735], 0.014, 5);
    }
    m.rod("iron", [xb - 0.01, R, -0.74], [xb - 0.01, R, 0.74], 0.016, 6);
    m.rod("iron", [xb - 0.01, R, 0.625], [0.86, 0.47, 0.625], 0.011, 5);
    m.rod("iron", [0.86, 0.47, 0.6], [0.86, 0.47, 0.8], 0.014, 6);
  });
  m.scope("lever", () => {
    const [px, pz] = [0.86, 0.79];
    m.rod("iron", [px, 0.46, pz], [px - 0.13, 1.3, pz], 0.016, 6);
    m.rod("handleWood", [px - 0.13, 1.3, pz], [px - 0.145, 1.4, pz], 0.024, 8);
    // the toothed quadrant the lever moves along
    const pts = Array.from({ length: 6 }, (_, i): Vec3 => {
      const a = 0.5 * Math.PI - 0.45 + (0.95 * i) / 5;
      return [px + 0.34 * Math.cos(a), TOP + 0.34 * Math.sin(a), pz - 0.032];
    });
    for (let i = 0; i + 1 < pts.length; i++) m.rod("iron", pts[i]!, pts[i + 1]!, 0.011, 5);
    for (const p of [pts[0]!, pts[5]!]) m.rod("iron", [px + (p[0] - px) * 0.7, TOP - 0.004, p[2]], p, 0.01, 5);
  });
}

export function trolleyBody(m: MeshBuilder): void {
  m.scope("running gear", () => {
    wheelset(m, "wheelset-1", AXLE_X);
    wheelset(m, "wheelset-2", -AXLE_X);
    m.scope("frame", () => frame(m));
    m.scope("front end", () => end(m));
    m.scope("rear end", () => m.turned(0, () => end(m)));
  });
  m.scope("platform", () => platform(m));
  m.scope("benches", () => benches(m));
  m.scope("handbrake", () => brake(m));
}

export function trolleyLod(m: MeshBuilder): void {
  lodBlock(m, -HALF, HALF, UNDER, TOP, -HW, HW, { side: "edgeSteel", top: "deckSheet" });
  lodBlock(m, -HALF + 0.05, HALF - 0.05, BAR[2], UNDER, -BAR[1], BAR[1], { side: "frame" });
  for (const s of [-1, 1]) lodBlock(m, ...side(s, 0.05, 0.43), SEAT - 0.04, SEAT, -BENCH_HW, BENCH_HW, { side: "seatWood" });
  lodBlock(m, -0.022, 0.022, TOP, 1.51, -BENCH_HW, BENCH_HW, { side: "seatWood" });
  for (const x of [-AXLE_X, AXLE_X]) for (const s of [-1, 1]) lodWheel(m, "wheel", x, R, ...side(s, 0.67, 0.8), 8);
}
