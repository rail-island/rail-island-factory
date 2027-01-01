// What the OBB 1099 (atObb1099.ts) stands on and carries on its roof, from the same photographs as the body
// (atObb1099Body.ts; the running gear above all on 1099.011 from the side, the ends on 1099.02).
//
// Under the body a deep frame, and under that on either side the truss that is the class's mark: a riveted
// bar from behind one ladder down to the middle and up to the other, hung on posts (two on 1099.011, three
// on E 10). Behind it the two bogies, each with three wheels of 800 mm in outside plate frames, a
// jackshaft with a great crank disc between the inner and the middle one, and a coupling rod that carries the
// jackshaft's pin in a tower. At the ends the riveted headstock with the Bosna coupler's ring, the red tail
// lamps hanging over it, the ploughs and the sand boxes.
//
// The prototype runs on 760 mm, but the game lays one standard-gauge track: the wheels stand on 1435 mm and
// the gear outside them moves out with them, still inside the truss and the 2.4 m body.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { bentRod } from "./atObb1142Body.ts";
import { boss } from "./cd130Body.ts";
import { RAIL_COLLECTOR_TOP } from "./collector.ts";
import { insulator, rect, surfaceDecal, sweepZ } from "./czElectricKit.ts";
import { liftable } from "./liftable.ts";
import { faceAt, wallAt } from "./smallDieselKit.ts";
import { block, side } from "./vehicleParts.ts";
import { CROWN, FOOT, W, outline, pair } from "./atObb1099Body.ts";

/** Half the length over the couplers; the frame's lower edge. */
export const HALF = 5.51, SOLE = 0.94;
/**
 * The bogies: their middles and the wheels beside them, the wheels' radius. The bogies' wheelbase of 2.4 m and
 * the whole one of 7.9 m put the middle wheels 5.5 m apart, where the photographs show them; the 6.1 m between
 * the pivots are not between the middles.
 */
export const BOGIE_X = 2.75, AXLES = [-1.2, 0, 1.2] as const, WHEEL_R = 0.4;
/** The jackshaft from the bogie's middle (toward the locomotive's) and its height; the cranks' throw. */
const JACK = { dx: 0.6, y: 0.635 } as const, CRANK = 0.17;
/** The truss: [x, y] of its bar's lower edge at the ends and over the flat middle, its bar's height. */
export const TRUSS = { end: [3.87, 0.715], low: [1.42, 0.465], bar: 0.09 } as const;
const AXLE_Y = WHEEL_R * Math.cos(Math.PI / 20);

// --- the frame and the truss ----------------------------------------------------------------------------

/** The truss's lower edge at x. */
export const trussY = (x: number): number => {
  const a = Math.abs(x), [x1, y1] = TRUSS.end, [x0, y0] = TRUSS.low;
  return a <= x0 ? y0 : y0 + ((y1 - y0) * (a - x0)) / (x1 - x0);
};

function truss(m: MeshBuilder, s: number, posts: readonly number[]): void {
  const [x1, y1] = TRUSS.end, [x0, y0] = TRUSS.low, h = TRUSS.bar;
  const web = side(s, 1.125, 1.165), flange = side(s, 1.09, 1.19), bolts: Ring[] = [];
  const at = wallAt(s, 1.165), n: Vec3 = [0, 0, s];
  m.scope("bar", () => {
    const run: ReadonlyArray<readonly [number, number, number, number]> = [[-x1, y1, -x0, y0], [-x0, y0, x0, y0], [x0, y0, x1, y1]];
    for (const [a, p, b, q] of run) {
      sweepZ(m, "frame", [[a, p + 0.02], [b, q + 0.02], [b, q + h], [a, p + h]], web);
      sweepZ(m, "frameEdge", [[a, p], [b, q], [b, q + 0.02], [a, p + 0.02]], flange);
    }
    for (const e of [-1, 1]) for (let k = 0; k < 6; k++) { const x = e * (x0 - 0.22 + k * 0.088); bolts.push(rect(x - 0.009, trussY(x) + 0.04, x + 0.009, trussY(x) + 0.058)); }
  });
  m.scope("posts", () => {
    for (const x of posts) {
      const foot = Math.max(trussY(x - 0.13), trussY(x + 0.13)) + h - 0.005, top = SOLE + 0.01, w = 0.062;
      sweepZ(m, "frame", [[x - w, foot + 0.07], [x + w, foot + 0.07], [x + w, top - 0.07], [x - w, top - 0.07]], web);
      // spread where they join the bar and the frame
      sweepZ(m, "frame", [[x - 0.13, trussY(x - 0.13) + h - 0.004], [x + 0.13, trussY(x + 0.13) + h - 0.004], [x + w, foot + 0.07], [x - w, foot + 0.07]], web);
      sweepZ(m, "frame", [[x - w, top - 0.07], [x + w, top - 0.07], [x + 0.13, top], [x - 0.13, top]], web);
      for (let y = foot + 0.02; y < top - 0.03; y += 0.085) bolts.push(rect(x - 0.008, y, x + 0.008, y + 0.016));
    }
  });
  m.scope("end plates", () => {
    for (const e of [-1, 1]) {
      const X = (a: number): number => e * a;
      // the plate the bar ends on: two uprights, the inner one spread into bar and frame
      sweepZ(m, "frame", [[X(3.75), trussY(3.75) + h - 0.004], [X(x1), y1 + h - 0.004], [X(x1), SOLE + 0.01], [X(3.75), SOLE + 0.01]], web);
      sweepZ(m, "frame", [[X(3.26), trussY(3.26) + h - 0.004], [X(3.44), trussY(3.44) + h - 0.004], [X(3.4), SOLE + 0.01], [X(3.14), SOLE + 0.01]], web);
      for (const a of [3.3, 3.36, 3.78, 3.84]) for (let y = trussY(a) + h + 0.03; y < SOLE; y += 0.06) bolts.push(rect(X(a) - 0.008, y, X(a) + 0.008, y + 0.016));
    }
  });
  surfaceDecal(m, "bolt", at, n, bolts, 0.004);
}

function frame(m: MeshBuilder, posts: readonly number[]): void {
  m.scope("sole", () => {
    const plan = (d: number): Ring => [...outline(1, FOOT, d), ...outline(-1, FOOT, d).map(([x, z]): [number, number] => [x, -z])].map(([x, z]): [number, number] => [x, -z]);
    const low = plan(-0.035), edge = plan(0.012);
    m.prism("frame", low, SOLE + 0.018, FOOT - 0.002, false);
    m.prism("frameEdge", edge, SOLE, SOLE + 0.018);
    m.cap("underframe", edge, SOLE, false);
  });
  for (const e of [-1, 1])
    m.scope(e > 0 ? "front bumper" : "rear bumper", () => {
      // the gussets between the flange and the frame's face
      for (const z of [-0.68, 0, 0.68]) {
        const q = outline(e, FOOT, -0.04), x = Math.abs(q[z === 0 ? 7 : 4]![0]) ;
        sweepZ(m, "frame", [[e * (x - 0.03), SOLE + 0.01], [e * (x + 0.055), SOLE + 0.01], [e * (x + 0.02), FOOT - 0.01], [e * (x - 0.03), FOOT - 0.01]], [z - 0.008, z + 0.008]);
      }
    });
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right truss" : "left truss", () => {
      truss(m, s, s > 0 ? posts : posts.map((x) => -x));
      // rivets along the frame's side
      const bolts: Ring[] = [];
      for (let k = -14; k <= 14; k++) bolts.push(rect(k * 0.29 - 0.009, 1.055, k * 0.29 + 0.009, 1.073));
      surfaceDecal(m, "bolt", wallAt(s, W - 0.035), [0, 0, s], bolts, 0.004);
    });
  for (const s of [-1, 1]) for (const e of [-1, 1])
    m.scope(`${e > 0 ? "front" : "rear"} ${s > 0 ? "right" : "left"} ladder`, () => {
      // the plate under the cab's corner, arched over the ladder that hangs from it
      const X = (a: number): number => e * a, web = side(s, 1.1, 1.15);
      sweepZ(m, "frame", [[X(4.42), 0.8], [X(4.56), 0.82], [X(4.86), SOLE + 0.01], [X(4.42), SOLE + 0.01]], web);
      sweepZ(m, "frame", [[X(3.87), 0.8], [X(4.03), 0.8], [X(4.03), SOLE + 0.01], [X(3.87), SOLE + 0.01]], web);
      sweepZ(m, "frame", [[X(4.03), 0.87], [X(4.12), 0.9], [X(4.33), 0.9], [X(4.42), 0.87], [X(4.42), SOLE + 0.01], [X(4.03), SOLE + 0.01]], web);
      for (const a of [4.035, 4.415]) block(m, "ladder", X(a) - 0.02, X(a) + 0.02, 0.36, 0.85, ...side(s, 1.1, 1.17));
      for (const y of [0.37, 0.735]) block(m, "tread", ...pair(e, 4.055, 4.395), y, y + 0.022, ...side(s, 1.07, 1.19));
    });
  m.scope("pipes", () => {
    for (const s of [-1, 1]) {
      // two pipes joined in a bend, lying on the frame toward cab 2 (cab 1 on the left side), and the conduit under the edge
      const k = s, z = s * (W - 0.005);
      const q = ([[3.4, 1.075], [0.5, 1.075], [0.43, 1.05], [0.43, 1.0], [0.5, 0.975], [3.4, 0.975]] as const).map(([x, y]): Vec3 => [k * x, y, z]);
      bentRod(m, "pipe", q, 0.02, 5);
      for (const x of [0.75, 1.9, 3.1]) block(m, "frameEdge", k * x - 0.015, k * x + 0.015, 0.95, 1.1, ...side(s, W - 0.04, W));
      m.rod("pipe", [-k * 3.1, 0.925, s * 1.14], [k * 3.0, 0.925, s * 1.14], 0.015, 5);
      for (const [x, y] of [[0.92, 0.85], [2.45, 0.87]] as const) {
        m.rod("steel", [k * x, 0.94, s * 1.07], [k * x, y, s * 1.07], 0.018, 5);
        m.rod("red", [k * x, y, s * 1.07], [k * (x + 0.1), y - 0.02, s * 1.08], 0.016, 5);
      }
    }
  });
  m.scope("equipment", () => {
    // the air reservoirs behind the truss, the gear box between the bogies
    for (const s of [-1, 1]) m.sweep("tank", "x", ngon(10, 0.145, 0, s * 0.82, 0.775), -0.72, ngon(10, 0.145, 0, s * 0.82, 0.775), 0.95);
    block(m, "underframe", -0.95, 0.95, 0.56, SOLE, -0.62, 0.62);
    block(m, "gear", -0.5, 0.45, 0.33, 0.56, -0.5, 0.5);
  });
}

// --- the ends under the frame -------------------------------------------------------------------------------

function endGear(m: MeshBuilder, e: number): void {
  const n: Vec3 = [e, 0, 0], F = 5.27, [y0, y1] = [0.3, 0.72];
  m.scope("headstock", () => {
    block(m, "gear", ...pair(e, F - 0.09, F), y0, y1, -0.67, 0.67);
    for (const y of [y0 - 0.006, y1 - 0.016]) block(m, "gearEdge", ...pair(e, F - 0.1, F + 0.03), y, y + 0.022, -0.68, 0.68);
    for (const s of [-1, 1]) {
      block(m, "gearEdge", ...pair(e, F - 0.01, F + 0.022), y0 + 0.03, y1 - 0.03, ...side(s, 0.2, 0.42));
      block(m, "gear", ...pair(e, 4.4, F - 0.08), 0.4, y1 - 0.01, ...side(s, 0.49, 0.585));
    }
    const bolts: Ring[] = [];
    for (const z of [-0.63, -0.48, 0.48, 0.63]) for (const y of [0.37, 0.46, 0.55, 0.64]) bolts.push(ngon(4, 0.013, 0, z, y));
    surfaceDecal(m, "bolt", faceAt(e, F), n, bolts, 0.004);
    const plates: Ring[] = [];
    for (const z of [-0.39, -0.23, 0.23, 0.39]) for (const y of [0.36, 0.5, 0.64]) plates.push(ngon(4, 0.013, 0, z, y));
    surfaceDecal(m, "bolt", faceAt(e, F + 0.022), n, plates, 0.004);
  });
  // the shade between the headstock and the frame
  block(m, "underframe", ...pair(e, 4.45, F - 0.14), 0.58, SOLE, -0.5, 0.5);
  m.scope("tail lamps", () => {
    for (const z of [-0.37, 0.37]) {
      block(m, "red", ...pair(e, F - 0.04, F + 0.02), 0.735, 0.9, z - 0.048, z + 0.048);
      boss(m, "lampRed", "x", ngon(8, 0.036, Math.PI / 8, z, 0.84), e * (F + 0.01), e * (F + 0.034));
      block(m, "gear", ...pair(e, F - 0.05, F - 0.03), 0.88, SOLE + 0.005, z - 0.03, z + 0.03);
    }
  });
  m.scope("coupler", () => {
    const y = 0.53;
    block(m, "gear", ...pair(e, F - 0.01, F + 0.06), y - 0.13, y + 0.13, -0.15, 0.15);
    sweepShank(m, e, F + 0.05, HALF - 0.05, y);
    // the Bosna coupler's ring: a flat oval, its plane across the track
    const ring: Ring = [[-0.145, -0.055], [-0.1, -0.1], [0.1, -0.1], [0.145, -0.055], [0.145, 0.055], [0.1, 0.1], [-0.1, 0.1], [-0.145, 0.055]];
    const face = (k: number, x: number): Vec3[] => ring.map(([z, v]): Vec3 => [e * x, y + v * k, z * k]);
    const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3): Vec3[] => [a, b, c, a, c, d];
    const [o, i, oo, ii] = [face(1, HALF), face(0.66, HALF), face(1, HALF - 0.07), face(0.66, HALF - 0.05)];
    const front: Vec3[] = [], back: Vec3[] = [];
    for (let k = 0; k < 8; k++) {
      const j = (k + 1) % 8, [z, v] = [(ring[k]![0] + ring[j]![0]) / 2, (ring[k]![1] + ring[j]![1]) / 2];
      front.push(...quad(o[k]!, o[j]!, i[j]!, i[k]!));
      back.push(...quad(oo[k]!, oo[j]!, ii[j]!, ii[k]!));
      m.facets("coupler", quad(o[k]!, o[j]!, oo[j]!, oo[k]!), [0, v, z]);
      m.facets("coupler", quad(i[k]!, i[j]!, ii[j]!, ii[k]!), [0, -v, -z]);
    }
    m.facets("coupler", front, n);
    m.facets("coupler", back, [-e, 0, 0]);
    m.rod("red", [e * (F + 0.06), y + 0.16, -0.1], [e * (F + 0.06), y + 0.16, 0.13], 0.018, 5);
    m.rod("steel", [e * (F + 0.1), y - 0.1, e * 0.19], [e * (F + 0.1), 0.2, e * 0.2], 0.014, 5);
  });
  m.scope("ploughs", () => {
    for (const s of [-1, 1]) {
      block(m, "gear", ...pair(e, F - 0.05, F - 0.02), 0.065, 0.31, ...side(s, 0.2, 0.8));
      block(m, "gear", ...pair(e, 4.98, F - 0.05), 0.065, 0.31, ...side(s, 0.77, 0.8));
      block(m, "gearEdge", ...pair(e, F - 0.056, F + 0.004), 0.292, 0.314, ...side(s, 0.19, 0.81));
    }
  });
  m.scope("sand boxes", () => {
    for (const s of [-1, 1]) {
      // a box with a hopper's foot behind the headstock, its lid, the pipe to the rail
      const q = (a: number, b: number): Ring => { const [u, v] = pair(e, a, b), [w0, w1] = side(s, 0.62, 1.0); return [[v, w1], [v, w0], [u, w0], [u, w1]]; };
      const foot = ((): Ring => { const [u, v] = pair(e, 4.68, 4.86), [w0, w1] = side(s, 0.68, 0.96); return [[v, w1], [v, w0], [u, w0], [u, w1]]; })();
      m.loft("gear", foot, 0.24, q(4.55, 4.96), 0.36, false);
      m.cap("underframe", foot, 0.24, false);
      m.prism("gear", q(4.55, 4.96), 0.36, 0.56);
      block(m, "gearEdge", ...pair(e, 4.54, 4.97), 0.555, 0.575, ...side(s, 0.61, 1.01));
      block(m, "gear", ...pair(e, 4.97, F - 0.1), 0.42, 0.7, ...side(s, 0.6, 0.97));
      block(m, "underframe", ...pair(e, 4.6, 5.0), 0.56, SOLE, ...side(s, 0.607, 0.7));
      m.rod("pipe", [e * 4.7, 0.26, s * 0.76], [e * 4.52, 0.12, s * 0.74], 0.018, 5);
      bentRod(m, "hose", [[e * (F - 0.12), 0.84, s * 0.72], [e * (F + 0.03), 0.8, s * 0.72], [e * (F + 0.07), 0.6, s * 0.7], [e * (F + 0.07), 0.42, s * 0.62], [e * (F + 0.05), 0.4, s * 0.54], [e * (F + 0.03), 0.52, s * 0.5]], 0.018, 4);
    }
  });
}

/** The coupler's shank, tapering to the ring. */
function sweepShank(m: MeshBuilder, e: number, a: number, b: number, y: number): void {
  const r = (h: number): Ring => [[-h, y - h], [h, y - h], [h, y + h], [-h, y + h]];
  m.sweep("gear", "x", r(0.085), e * a, r(0.06), e * b);
}

// --- the bogies -------------------------------------------------------------------------------------------------

/** One bogie (e = +1 under cab 2). `phase` is the cranks' angle on its right side; the left stands a quarter turn on. */
function bogie(m: MeshBuilder, e: number, phase: number): void {
  const xc = e * BOGIE_X, jx = xc - e * JACK.dx, xs = AXLES.map((a) => xc + a), n20 = Math.PI / 20;
  for (const x of xs)
    m.scope("wheelset", () => {
      m.sweep("steel", "z", ngon(8, 0.065, 0, x, AXLE_Y), -0.84, ngon(8, 0.065, 0, x, AXLE_Y), 0.84, false);
      for (const s of [-1, 1]) {
        sweepZ(m, "tyre", ngon(20, WHEEL_R, n20, x, AXLE_Y), side(s, 0.665, 0.8));
        surfaceDecal(m, "wheel", wallAt(s, 0.8), [0, 0, s], [ngon(20, 0.345, n20, x, AXLE_Y)], 0.005);
      }
    });
  m.scope("motor", () => {
    sweepZ(m, "underframe", ngon(10, 0.33, 0, xc + e * 0.1, 0.66), [-0.6, 0.6]);
    block(m, "underframe", xc - 1.45, xc + 1.45, 0.5, 0.86, -0.55, 0.55);
  });
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right side" : "left side", () => {
      const web = side(s, 0.835, 0.9), n: Vec3 = [0, 0, s];
      m.scope("frame", () => {
        // one deep plate that hides the wheels down to their lowest third, cheeks under each axle, a tie along the foot
        block(m, "gear", xc - 1.66, xc + 1.66, 0.32, 0.9, ...web);
        for (const x of xs) sweepZ(m, "gear", [[x - 0.15, 0.2], [x + 0.15, 0.2], [x + 0.24, 0.33], [x - 0.24, 0.33]], side(s, 0.836, 0.899));
        block(m, "gearEdge", xs[0]! + 0.14, xs[2]! - 0.14, 0.207, 0.24, ...side(s, 0.84, 0.895));
        block(m, "gearEdge", xc - 1.67, xc + 1.67, 0.885, 0.905, ...side(s, 0.825, 0.95));
        const ox = xc + e * 0.6, holes: Ring[] = [];
        for (const [x, w, h] of [[ox - 0.13, 0.06, 0.1], [ox + 0.13, 0.06, 0.1], [xc - e * 1.5, 0.08, 0.12], [xc + e * 1.5, 0.08, 0.14]] as const) holes.push(ngon(8, 1, Math.PI / 8, 0, 0).map(([u, v]): [number, number] => [x + u * w, 0.64 + v * h]));
        const bolts: Ring[] = [];
        for (const x of xs) for (const u of [-0.2, -0.07, 0.07, 0.2]) bolts.push(rect(x + u - 0.009, 0.79, x + u + 0.009, 0.808));
        surfaceDecal(m, "bolt", wallAt(s, 0.9), n, bolts, 0.004);
        surfaceDecal(m, "pocket", wallAt(s, 0.9), n, holes, 0.004);
      });
      m.scope("springs", () => {
        for (const x of xs) block(m, "gearEdge", x - 0.17, x + 0.17, 0.6, 0.64, ...side(s, 0.89, 0.935));
      });
      m.scope("jackshaft", () => {
        m.tube("gearEdge", "z", jx, JACK.y, 0.385, 0.285, ...side(s, 0.83, 0.945), 20);
        sweepZ(m, "disc", ngon(18, 0.27, 0, jx, JACK.y), side(s, 0.83, 0.935));
        boss(m, "gearEdge", "z", ngon(10, 0.125, 0, jx, JACK.y), s * 0.92, s * 0.965);
      });
      const phi = s > 0 ? phase : phase + Math.PI / 2, [cx, cy] = [CRANK * Math.cos(phi), CRANK * Math.sin(phi)];
      m.scope("cranks", () => {
        for (const x of xs) {
          boss(m, "disc", "z", ngon(12, 0.135, 0, x, AXLE_Y), s * 0.89, s * 0.965);
          // the crank's web out to its pin
          const L = Math.hypot(cx, cy), [u, v] = [cx / L, cy / L], w = 0.065;
          sweepZ(m, "disc", [[x - v * w, AXLE_Y + u * w], [x + v * w, AXLE_Y - u * w], [x + cx + v * w + u * 0.05, AXLE_Y + cy - u * w + v * 0.05], [x + cx - v * w + u * 0.05, AXLE_Y + cy + u * w + v * 0.05]], side(s, 0.93, 0.972));
        }
      });
      m.scope("coupling rod", () => {
        const y = AXLE_Y + cy, a = xs[0]! + cx, b = xs[2]! + cx, z = side(s, 0.985, 1.025), px = jx + cx, py = JACK.y + cy;
        sweepZ(m, "rod", rect(a, y - 0.036, b, y + 0.036), z);
        // the grey fork ends and the red flute between them
        const at = wallAt(s, 1.025), flutes: Ring[] = [];
        for (const [u, v] of [[a, a + 1.2], [a + 1.2, b]] as const) flutes.push(rect(u + 0.14, y - 0.019, v - 0.14, y + 0.019));
        surfaceDecal(m, "rodRed", at, n, flutes, 0.004);
        for (const x of xs) boss(m, "steel", "z", ngon(10, 0.058, 0, x + cx, y), s * 0.97, s * 1.045);
        // the tower over the rod holding the jackshaft's pin in its block
        const k = py - y;
        sweepZ(m, "rod", [[px - 0.2, y + 0.034], [px + 0.2, y + 0.034], [px + 0.1, y + k * 0.45], [px - 0.1, y + k * 0.45]], z);
        sweepZ(m, "rod", rect(px - 0.088, y + k * 0.45, px + 0.088, py + 0.1), z);
        surfaceDecal(m, "pocket", at, n, [rect(px - 0.058, py - 0.07, px + 0.058, py + 0.075)], 0.004);
        boss(m, "steel", "z", ngon(8, 0.045, 0, px, py), s * 0.95, s * 1.04);
      });
    });
}

export function obb1099Under(m: MeshBuilder, posts: readonly number[]): void {
  m.scope("frame", () => frame(m, posts));
  for (const e of [-1, 1]) m.scope(e > 0 ? "front end" : "rear end", () => endGear(m, e));
  m.scope("bogies", () => {
    for (const e of [-1, 1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => m.bogie(() => bogie(m, e, e > 0 ? Math.PI : -Math.PI / 2)));
  });
}

// --- the roof -------------------------------------------------------------------------------------------------------

/** The pantograph's middle (toward cab 1), its base over the roof. */
export const PANTO = { x: -1.2, y: CROWN + 0.15 } as const;

/**
 * The red diamond pantograph: hinges wide apart, lower arms shorter than the upper ones, a brace across each
 * pair of upper arms, two bows.
 */
function pantograph(m: MeshBuilder, lift: number): void {
  const [A, B, L1, L2] = [0.55, 0.2, 1.25, 1.6], { x: xc, y: yb } = PANTO, P = "pantograph";
  const h = 0.21 + (RAIL_COLLECTOR_TOP - 0.05 - yb - 0.21) * lift;
  const joint = h - 0.03, d = Math.hypot(A - B, joint), turn = Math.acos((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)), ang = Math.atan2(joint, B - A) - turn;
  const kx = A + L1 * Math.cos(ang), ky = yb + L1 * Math.sin(ang), top = yb + h;
  m.scope("base", () => {
    for (const z of [-0.5, 0.5]) block(m, P, xc - 0.85, xc + 0.85, yb - 0.07, yb - 0.015, z - 0.035, z + 0.035);
    for (const k of [-1, 1]) {
      m.rod(P, [xc + k * A, yb, -0.55], [xc + k * A, yb, 0.55], 0.035, 6);
      block(m, P, xc + k * 0.8 - 0.03, xc + k * 0.8 + 0.03, yb - 0.075, yb - 0.01, -0.5, 0.5);
    }
    for (const u of [-0.65, 0.65]) for (const z of [-0.5, 0.5]) insulator(m, xc + u, z, CROWN - 0.05, yb - 0.07);
    m.rod("spring", [xc - 0.45, yb + 0.02, 0.2], [xc + 0.45, yb + 0.02, 0.2], 0.04, 6);
  });
  m.scope("arms", () => {
    for (const k of [-1, 1]) {
      const at = (t: number, s: number): Vec3 => [xc + k * (kx + (B - kx) * t), ky + (yb + joint - ky) * t, s * (0.4 - 0.14 * t)];
      for (const s of [-1, 1]) {
        m.rod(P, [xc + k * A, yb, s * 0.46], [xc + k * kx, ky, s * 0.4], 0.032, 6);
        m.rod(P, at(0, s), at(1, s), 0.024, 6);
      }
      for (const t of [0.6, 0.78]) m.rod(P, at(t, -1), at(t, 1), 0.014, 5, false);
      for (const s of [-1, 1]) m.rod(P, at(0.02, s), at(s * k > 0 ? 0.96 : 0.57, -s), 0.013, 5, false);
    }
  });
  m.scope("head", () => {
    for (const z of [-0.26, 0.26]) block(m, P, xc - 0.22, xc + 0.22, top - 0.05, top - 0.01, z - 0.02, z + 0.02);
    for (const u of [-0.17, 0.17]) {
      block(m, "carbon", xc + u - 0.03, xc + u + 0.03, top, top + 0.05, -0.5, 0.5);
      m.rod(P, [xc + u, top - 0.02, -0.52], [xc + u, top - 0.02, 0.52], 0.02, 5);
      for (const s of [-1, 1]) {
        m.rod(P, [xc + u, top + 0.005, s * 0.49], [xc + u, top - 0.03, s * 0.7], 0.02, 5);
        m.rod(P, [xc + u, top - 0.03, s * 0.69], [xc + u * 0.7, top - 0.12, s * 0.84], 0.02, 5);
      }
    }
    for (const s of [-1, 1]) m.rod(P, [xc - 0.125, top - 0.12, s * 0.84], [xc + 0.125, top - 0.12, s * 0.84], 0.02, 5);
  });
}

export function obb1099Roof(m: MeshBuilder): void {
  m.scope("pantograph", () => liftable(m, "pantograph", (mm, lift) => pantograph(mm, lift)));
  m.scope("lead", () => {
    // from the pantograph's base to the bushing behind it
    insulator(m, -2.62, 0.22, CROWN - 0.03, CROWN + 0.2);
    bentRod(m, "copper", [[-2.62, CROWN + 0.19, 0.22], [-2.45, CROWN + 0.27, 0.24], [-2.15, CROWN + 0.27, 0.34], [-2.0, PANTO.y - 0.03, 0.47]], 0.014, 4);
  });
  m.scope("horns", () => {
    // two trumpets on one foot over cab 1, one each way
    block(m, "gearEdge", -3.62, -3.42, CROWN - 0.03, CROWN + 0.03, -0.11, 0.11);
    for (const k of [-1, 1]) {
      const z = k * 0.07, x = -3.52, y = CROWN + 0.075, r = (q: number): Ring => ngon(8, q, 0, z, y);
      m.sweep("gearEdge", "x", r(0.032), x - k * 0.12, r(0.032), x + k * 0.05);
      m.sweep("gearEdge", "x", r(0.032), x + k * 0.05, r(0.068), x + k * 0.2);
      surfaceDecal(m, "pocket", faceAt(k, k * (x + k * 0.2)), [k, 0, 0], [ngon(8, 0.052, 0, z, y)], 0.004);
    }
  });
  m.scope("aerial", () => {
    m.rod("steel", [-4.35, 3.3, 0], [-4.35, 3.5, 0], 0.012, 5);
    m.prism("gearEdge", ngon(8, 0.055, 0, -4.35, 0), 3.49, 3.512);
    m.cap("gearEdge", ngon(8, 0.055, 0, -4.35, 0), 3.49, false);
  });
  m.scope("ventilator", () => block(m, "roof", 0.72, 1.3, CROWN - 0.03, CROWN + 0.045, -0.22, 0.22));
}
