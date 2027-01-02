// What the OBB 2016 (atObb2016.ts) stands on, what hangs between its bogies and what stands on its roof:
// the bogie from the square-on photograph of 2016 031's (268 px/m), the boxes, the ends and the plough through
// the same fitted cameras as the body (atObb2016Body.ts), the roof from 2016 018's seen from a bridge.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { boss } from "./cd130Body.ts";
import { coil } from "./cd163.ts";
import { rect, roundRect, surfaceDecal, sweepZ, type Place } from "./czElectricKit.ts";
import { exhaust } from "./dieselParts.ts";
import { faceAt, wallAt } from "./smallDieselKit.ts";
import { block, side } from "./vehicleParts.ts";
import { bentRod } from "./atObb1142Body.ts";
import { DECK, FOOT, STEP, W, WELL } from "./atObb2016Body.ts";

/** Half the length over the buffers; the bogie's pivot; half its wheelbase; the wheels. */
export const BUFFERS = 19.275 / 2, PIVOT = 10.362 / 2, HALF_BASE = 1.35, WHEEL_R = 0.55;
const BUFFER_Y = 1.02, BUFFER_Z = 0.88;

const pair = (e: number, a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3): Vec3[] => [a, b, c, a, c, d];

// --- the ends -------------------------------------------------------------------------------------

/**
 * The plough: a V of two hollow sheets with a seam between them, each running back to a rounded end beside the
 * bogie. Stations from the middle outwards, each foot to head [|x|, |z|, y], from both three-quarter cameras.
 */
export const PLOUGH: ReadonlyArray<ReadonlyArray<readonly [number, number, number]>> = [
  [[8.93, 0, 0.17], [8.85, 0, 0.31], [8.81, 0, 0.5], [8.88, 0, 0.78]],
  [[8.3, 0.86, 0.165], [8.22, 0.85, 0.31], [8.18, 0.84, 0.5], [8.25, 0.87, 0.78]],
  [[7.94, 1.26, 0.42], [7.9, 1.25, 0.48], [7.9, 1.26, 0.6], [8.0, 1.3, 0.75]],
];

function plough(m: MeshBuilder, e: number): void {
  const T = 0.02;
  for (const s of [-1, 1]) {
    // the back stands off along the sheet's own plan, and meets its twin in the middle
    const v = (p: readonly [number, number, number], d: number): Vec3 => [e * (p[0] - d * 1.4), p[2], s * (p[1] - (p[1] > 0 ? d * 0.5 : 0))];
    const front: Vec3[] = [], back: Vec3[] = [], rim: Vec3[] = [], end: Vec3[] = [];
    for (let i = 1; i < PLOUGH.length; i++) {
      const a = PLOUGH[i - 1]!, b = PLOUGH[i]!, top = a.length - 1;
      for (let k = 1; k < a.length; k++) {
        front.push(...quad(v(a[k - 1]!, 0), v(b[k - 1]!, 0), v(b[k]!, 0), v(a[k]!, 0)));
        back.push(...quad(v(a[k - 1]!, T), v(b[k - 1]!, T), v(b[k]!, T), v(a[k]!, T)));
      }
      rim.push(...quad(v(a[0]!, 0), v(b[0]!, 0), v(b[0]!, T), v(a[0]!, T)));
      end.push(...quad(v(a[top]!, 0), v(b[top]!, 0), v(b[top]!, T), v(a[top]!, T)));
    }
    const z = PLOUGH[PLOUGH.length - 1]!, tail: Vec3[] = [];
    for (let k = 1; k < z.length; k++) tail.push(...quad(v(z[k - 1]!, 0), v(z[k]!, 0), v(z[k]!, T), v(z[k - 1]!, T)));
    m.scope(s > 0 ? "right blade" : "left blade", () => {
      m.facets("plough", front, [e, 0, s]);
      m.facets("underframe", back, [-e, 0, -s]);
      m.facets("plough", rim, [0, -1, 0]);
      m.facets("plough", end, [0, 1, 0]);
      m.facets("plough", tail, [-e, 0, s]);
    });
    // the brackets it hangs by, behind it up into the beam
    sweepZ(m, "underframe", ([[7.8, 0.5], [8.16, 0.4], [8.16, 0.9], [7.8, 0.9]] as Ring).map(([a, y]): [number, number] => [e * a, y]), side(s, 0.55, 0.6));
  }
  // the seam down its middle
  const f = PLOUGH[0]!, seam: Vec3[] = [];
  const p = (q: readonly [number, number, number], z: number): Vec3 => [e * (q[0] + 0.004), q[2], z];
  for (let k = 1; k < f.length; k++) seam.push(...quad(p(f[k - 1]!, -0.006), p(f[k - 1]!, 0.006), p(f[k]!, 0.006), p(f[k]!, -0.006)));
  m.facets("pocket", seam, [e, 0, 0]);
}

function endGear(m: MeshBuilder, e: number): void {
  const n: Vec3 = [e, 0, 0], X = (x: number): number => e * x;
  m.scope("beam", () => {
    block(m, "underframe", ...pair(e, 8.6, 9.0), 0.76, 1.24, -1.17, 1.17);
    // the draw gear's box with its slots, standing ahead of it
    block(m, "beamFace", ...pair(e, 8.99, 9.2), 0.78, 1.14, -0.62, 0.62);
    surfaceDecal(m, "pocket", faceAt(e, 9.2), n, [rect(-0.27, 0.93, -0.1, 1.07), rect(0.1, 0.93, 0.27, 1.07)], 0.004);
  });
  m.scope("buffers", () => {
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right" : "left", () => {
        const z = s * BUFFER_Z, y = BUFFER_Y;
        // the crash box narrowing from the beam, its rounded flange, the ram, the plate
        const q = (w: number, h: number, c: number, dz: number): Ring => roundRect(z + s * dz - w, z + s * dz + w, y - h, y + h, c, 1);
        m.sweep("bufferCase", "x", q(0.25, 0.185, 0.045, 0), X(8.96), q(0.235, 0.165, 0.045, 0), X(9.44));
        m.sweep("steel", "x", ngon(10, 0.12, 0, z, y), X(9.43), ngon(10, 0.12, 0, z, y), X(9.59), false);
        m.scope("head", () => {
          m.sweep("bufferHead", "x", q(0.2575, 0.158, 0.05, 0), X(9.585), q(0.2575, 0.158, 0.05, 0), X(BUFFERS));
        });
      });
  });
  m.scope("coupling", () => {
    block(m, "coupling", ...pair(e, 9.19, 9.42), 0.965, 1.05, -0.04, 0.04);
    m.rod("coupling", [X(9.39), 1.0, 0], [X(9.45), 1.13, 0], 0.04, 6);
    for (const z of [-0.06, 0.06]) m.rod("coupling", [X(9.34), 1.03, z], [X(9.37), 0.62, z], 0.021, 5);
    m.rod("coupling", [X(9.36), 0.64, -0.13], [X(9.36), 0.64, 0.13], 0.028, 6);
    m.rod("coupling", [X(9.37), 0.66, 0], [X(9.38), 0.4, 0], 0.022, 5);
  });
  m.scope("hoses", () => {
    // the brake pipe's red cocks inside, the main pipe's white ones outside, a hose from each
    for (const s of [-1, 1]) for (const [z, mat] of [[0.38, "hoseRed"], [0.53, "white"]] as const) {
      bentRod(m, "hose", ([[9.16, 1.02, z], [9.33, 1.0, z], [9.42, 0.84, z + 0.02], [9.38, 0.62, z + 0.01], [9.26, 0.56, z - 0.01]] as const).map(([x, y, w]): Vec3 => [X(x), y, s * w]), 0.026, 5);
      block(m, "steel", ...pair(e, 9.19, 9.28), 0.97, 1.05, ...side(s, z - 0.035, z + 0.035));
      m.rod(mat, [X(9.24), 1.05, s * z], [X(9.25), 1.17, s * (z + 0.025)], 0.012, 4);
    }
  });
  m.scope("lantern irons", () => {
    for (const s of [-1, 1]) {
      const [a, b] = side(s, 0.7, 0.87);
      block(m, "underframe", ...pair(e, 9.05, 9.14), 0.58, 0.86, a, b);
      surfaceDecal(m, "hoseRed", faceAt(e, 9.14), n, [rect(a, 0.58, b, 0.6)], 0.004);
    }
  });
  m.scope("shunter's steps", () => {
    for (const s of [-1, 1]) {
      // the tread on the corner, the gusseted stirrup under it
      block(m, "step", ...pair(e, 8.86, 9.14), 0.925, 0.96, ...side(s, 1.15, 1.4));
      block(m, "step", ...pair(e, 8.9, 9.1), 0.96, 0.99, ...side(s, 1.2, 1.35));
      block(m, "step", ...pair(e, 9.07, 9.12), 0.515, 0.925, ...side(s, 1.17, 1.24));
      const g: Ring = [[8.68, 0.515], [9.08, 0.515], [9.08, 0.62], [8.95, 0.78], [8.8, 0.78]];
      sweepZ(m, "step", g.map(([x, y]): [number, number] => [X(x), y]), side(s, 1.18, 1.2));
      block(m, "step", ...pair(e, 8.64, 9.16), 0.485, 0.515, ...side(s, 1.14, 1.47));
    }
  });
  m.scope("plough", () => plough(m, e));
}

// --- the bogies -----------------------------------------------------------------------------------

function wheelset(m: MeshBuilder, x: number, inward: number): void {
  const N = 24, ay = WHEEL_R * Math.cos(Math.PI / N), axle = ngon(8, 0.09, 0, x, ay);
  m.sweep("steel", "z", axle, -0.7, axle, 0.7, false);
  for (const s of [-1, 1]) {
    sweepZ(m, "tyre", ngon(N, WHEEL_R, Math.PI / N, x, ay), side(s, 0.665, 0.8));
    // the brake disc's bright ring on the wheel, the web inside it
    surfaceDecal(m, "wheelRing", wallAt(s, 0.8), [0, 0, s], [ngon(N, 0.47, Math.PI / N, x, ay)], 0.004);
    surfaceDecal(m, "wheel", wallAt(s, 0.8), [0, 0, s], [ngon(16, 0.36, Math.PI / 16, x, ay)], 0.008);
    m.scope("axle box", () => {
      // the cast box with its lug below and arms to both springs, the round cover
      sweepZ(m, "bogie", ([[-0.16, -0.22], [0.13, -0.22], [0.2, -0.05], [0.2, 0.12], [0.1, 0.22], [-0.1, 0.22], [-0.2, 0.12], [-0.2, -0.05]] as Ring).map(([u, v]): [number, number] => [x + u, ay + v]), side(s, 0.82, 1.2));
      for (const k of [-1, 1]) sweepZ(m, "bogie", ([[0.18, -0.06], [0.37, 0.05], [0.37, 0.1], [0.18, 0.1]] as Ring).map(([u, v]): [number, number] => [x + k * u, ay + v]), side(s, 0.9, 1.15));
      boss(m, "bogieLight", "z", ngon(12, 0.125, 0, x, ay), s * 1.2, s * 1.27);
      surfaceDecal(m, "pocket", wallAt(s, 1.2), [0, 0, s], [ngon(6, 0.03, 0, x - 0.055, ay - 0.175), ngon(6, 0.03, 0, x + 0.055, ay - 0.175)], 0.004);
    });
    m.scope("springs", () => {
      for (const k of [-1, 1]) coil(m, "spring", x + k * 0.27, s * 1.02, ay + 0.1, 0.84, 0.095, 2, 7);
    });
  }
  const motor = ngon(10, 0.34, 0, x + inward * 0.56, 0.6);
  m.sweep("underframe", "z", motor, -0.6, motor, 0.6);
}

/** The side frame, outer half positive: a deep belly between the wheels, necks rising over both axle boxes [u, y]. */
const FRAME_PARTS: readonly Ring[] = [
  [[-0.5, 0.41], [0.55, 0.41], [0.66, 0.5], [0.66, 0.74], [-0.62, 0.74], [-0.62, 0.5]],
  [[-1.02, 0.7], [-0.62, 0.52], [-0.62, 0.74], [-0.84, 0.86], [-1.02, 0.86]],
  [[0.66, 0.5], [1.0, 0.7], [1.0, 0.86], [0.88, 0.86], [0.66, 0.74]],
  [[-1.95, 0.84], [-0.84, 0.84], [-0.84, 0.865], [-1.95, 0.865]],
  [[0.88, 0.84], [1.95, 0.84], [1.95, 0.865], [0.88, 0.865]],
];

function bogie(m: MeshBuilder, k: number): void {
  const xc = k * PIVOT, X = (u: number): number => xc + k * u;
  for (const u of [-HALF_BASE, HALF_BASE]) m.scope("wheelset", () => wheelset(m, X(u), -k * Math.sign(u)));
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      for (const q of FRAME_PARTS) sweepZ(m, "bogie", q.map(([u, y]): [number, number] => [X(u), y]), side(s, 0.92, 1.1));
      // the flanges along the belly
      for (const [a, b, y] of [[-0.62, 0.66, 0.725], [-0.5, 0.55, 0.405]] as const) block(m, "bogieLight", ...pair(k, PIVOT + a, PIVOT + b), y, y + 0.022, ...side(s, 1.09, 1.15));
    }
    block(m, "underframe", xc - 0.55, xc + 0.55, 0.44, 0.8, -0.92, 0.92);
    for (const u of [-1.93, 1.93]) block(m, "underframe", X(u) - 0.05, X(u) + 0.05, 0.72, 0.86, -1.08, 1.08);
  });
  m.scope("links and dampers", () => {
    for (const s of [-1, 1]) {
      // the long damper from the body's bracket down to the belly
      m.rod("damper", [X(1.02), 0.7, s * 1.24], [X(0.72), 0.66, s * 1.24], 0.07, 8);
      m.rod("bogieLight", [X(0.72), 0.66, s * 1.24], [X(0.42), 0.62, s * 1.24], 0.056, 8);
      block(m, "bogie", ...pair(k, PIVOT + 0.3, PIVOT + 0.44), 0.52, 0.73, ...side(s, 1.1, 1.3));
      // the upright damper at the bogie's middle
      m.rod("bogieLight", [X(0.08), 0.34, s * 1.24], [X(0.08), 0.72, s * 1.24], 0.062, 8);
      m.rod("damper", [X(0.08), 0.72, s * 1.24], [X(0.08), 0.85, s * 1.24], 0.045, 6);
      block(m, "bogie", X(0.08) - 0.07, X(0.08) + 0.07, 0.32, 0.42, ...side(s, 1.1, 1.18));
      // the guide with its round joint toward the middle of the locomotive
      sweepZ(m, "bogieLight", ([[-2.05, 0.44], [-1.72, 0.42], [-1.72, 0.66], [-2.05, 0.68]] as Ring).map(([u, y]): [number, number] => [X(u), y]), side(s, 0.98, 1.16));
      sweepZ(m, "bogie", ngon(10, 0.12, 0, X(-2.1), 0.55), side(s, 0.96, 1.2));
      boss(m, "bogieLight", "z", ngon(8, 0.055, 0, X(-2.1), 0.55), s * 1.2, s * 1.23);
      // the sand pipe ahead of the outer wheel
      bentRod(m, "pipe", [[X(1.84), 0.84, s * 0.95], [X(2.02), 0.7, s * 0.9], [X(2.04), 0.4, s * 0.84], [X(1.98), 0.2, s * 0.78]], 0.038, 6);
    }
  });
}

// --- hung on the body ------------------------------------------------------------------------------

function bodyGear(m: MeshBuilder): void {
  for (const k of [-1, 1]) for (const s of [-1, 1])
    m.scope(`${k > 0 ? "front" : "rear"} ${s > 0 ? "right" : "left"}`, () => {
      const X = (u: number): number => k * (PIVOT + u);
      m.scope("damper bracket", () => {
        block(m, "bogieLight", ...pair(k, PIVOT + 1.0, PIVOT + 1.16), 0.6, FOOT + 0.02, ...side(s, 1.3, 1.39));
      });
      m.scope("lifting lug", () => {
        sweepZ(m, "lug", ([[-1.13, 0.56], [-0.97, 0.56], [-0.86, 0.72], [-0.86, FOOT + 0.02], [-1.16, FOOT + 0.02]] as Ring).map(([u, y]): [number, number] => [X(u), y]), side(s, 1.34, 1.4));
      });
      m.scope("ears", () => {
        // the fork on the skirt that holds the upright damper's head
        for (const u of [0.01, 0.15]) block(m, "bogieLight", X(u) - 0.022, X(u) + 0.022, 0.79, 1.02, ...side(s, W - 0.05, W + 0.045));
        m.rod("steel", [X(-0.03), 0.83, s * (W - 0.02)], [X(0.19), 0.83, s * (W - 0.02)], 0.02, 5);
      });
      m.scope("door step", () => {
        const [a, b] = pair(k, 6.78, 7.19);
        for (const u of [a, b - 0.02]) sweepZ(m, "step", rect(u, 0.44, u + 0.02, FOOT + 0.02), side(s, 1.2, 1.42));
        for (const y of [0.45, 0.7]) block(m, "step", a + 0.02, b - 0.02, y, y + 0.03, ...side(s, 1.2, 1.415));
        block(m, "stepBack", a + 0.02, b - 0.02, 0.48, FOOT + 0.02, ...side(s, 1.18, 1.2));
      });
    });
  m.scope("fuel tank", () => {
    m.sweep("underframe", "x", [[-1.0, 0.34], [1.0, 0.34], [1.16, 0.5], [1.16, FOOT + 0.03], [-1.16, FOOT + 0.03], [-1.16, 0.5]], -2.75, [[-1.0, 0.34], [1.0, 0.34], [1.16, 0.5], [1.16, FOOT + 0.03], [-1.16, FOOT + 0.03], [-1.16, 0.5]], 2.75);
  });
  const bolts = (at: Place, n: Vec3, x0: number, x1: number, y: number, k: number): void => surfaceDecal(m, "pocket", at, n, Array.from({ length: k }, (_, i) => { const x = x0 + ((x1 - x0) * (i + 0.5)) / k; return rect(x - 0.012, y, x + 0.012, y + 0.12); }), 0.004);
  m.scope("right boxes", () => {
    const n: Vec3 = [0, 0, 1];
    m.scope("switch box", () => {
      m.sweep("caseLight", "z", roundRect(-2.4, -1.7, 0.4, 0.78, 0.09, 1), 1.1, roundRect(-2.34, -1.76, 0.45, 0.73, 0.09, 1), 1.38);
      block(m, "beamFace", -2.5, -1.6, 0.36, 0.43, 1.05, 1.22);
    });
    m.scope("air unit", () => block(m, "beamFace", -1.66, -0.62, 0.36, FOOT + 0.02, 1.05, 1.27));
    m.scope("battery box", () => {
      block(m, "caseLight", -0.52, 1.12, 0.39, FOOT + 0.02, 1.05, 1.33);
      surfaceDecal(m, "seam", wallAt(1, 1.33), n, [rect(0.03, 0.41, 0.04, 0.85), rect(0.57, 0.41, 0.58, 0.85)], 0.004);
      bolts(wallAt(1, 1.33), n, -0.5, 1.1, 0.39, 4);
    });
    m.scope("air dryer", () => {
      m.prism("case", ngon(8, 0.1, 0, 1.38, 1.24), 0.46, 0.84);
      m.prism("caseLight", ngon(8, 0.07, 0, 1.6, 1.26), 0.5, 0.84);
      block(m, "beamFace", 1.28, 1.72, 0.66, 0.72, 1.1, 1.3);
      bentRod(m, "pipe", [[1.38, 0.5, 1.28], [1.5, 0.4, 1.3], [1.72, 0.44, 1.3], [1.8, 0.8, 1.28]], 0.016, 5);
    });
    m.scope("end box", () => {
      block(m, "case", 1.9, 2.46, 0.38, FOOT + 0.02, 1.05, 1.3);
      block(m, "beamFace", 2.52, 2.98, 0.42, FOOT + 0.02, 1.0, 1.2);
    });
  });
  m.scope("left boxes", () => {
    const n: Vec3 = [0, 0, -1];
    m.scope("battery box", () => {
      block(m, "caseLight", -0.58, 1.05, 0.4, 0.82, -1.33, -1.05);
      surfaceDecal(m, "seam", wallAt(-1, 1.33), n, [rect(-0.04, 0.42, -0.03, 0.8), rect(0.51, 0.42, 0.52, 0.8)], 0.004);
      bolts(wallAt(-1, 1.33), n, -0.56, 1.03, 0.4, 4);
    });
    m.scope("switch box", () => block(m, "caseLight", -2.52, -1.02, 0.45, 0.8, -1.3, -1.05));
    m.scope("sockets", () => {
      block(m, "case", 1.22, 1.5, 0.62, 0.84, -1.36, -1.1);
      surfaceDecal(m, "hoseRed", wallAt(-1, 1.36), n, [rect(1.26, 0.72, 1.33, 0.77), rect(1.38, 0.72, 1.45, 0.77)], 0.004);
      bentRod(m, "pipe", [[1.3, 0.64, -1.24], [1.34, 0.46, -1.27], [1.5, 0.46, -1.27], [1.56, 0.84, -1.24]], 0.018, 5);
    });
    // the sloping struts that carry the boxes
    for (const x of [-2.3, -1.9, -1.2, 1.75, 2.35]) sweepZ(m, "beamFace", [[x, 0.48], [x + 0.06, 0.48], [x + 0.26, FOOT + 0.02], [x + 0.14, FOOT + 0.02]], [-1.4, -1.34]);
    for (const x of [-2.3, -1.9, -1.2, 1.75, 2.35]) block(m, "beamFace", x, x + 0.06, 0.49, 0.53, -1.35, -1.1);
  });
}

export function obb2016Under(m: MeshBuilder): void {
  m.scope("bogies", () => {
    for (const k of [-1, 1]) m.scope(k > 0 ? "front bogie" : "rear bogie", () => m.bogie(() => bogie(m, k)));
  });
  for (const e of [-1, 1]) m.scope(e > 0 ? "front end" : "rear end", () => endGear(m, e));
  m.scope("body gear", () => bodyGear(m));
}

// --- the roof ---------------------------------------------------------------------------------------

/** The dark hatch on the deck: its span at the foot and the top, its half width likewise. */
export const HATCH = { x: [-4.2, -0.95], top: [-4.2, -1.25], w: [0.76, 0.47], y: 4.185 } as const;

export function obb2016Roof(m: MeshBuilder): void {
  m.scope("hatch", () => {
    const { x: [a, b], top: [c, d], w: [w, t], y } = HATCH, y0 = DECK, r = -a - 0.3;
    // the sides and the sloping front; its rear is open, with two round ducts in the dark
    for (const s of [-1, 1]) m.facets("hatch", quad([a, y0, s * w], [b, y0, s * w], [d, y, s * t], [c, y, s * t]), [0, 0.5, s]);
    m.facets("hatch", quad([b, y0, -w], [b, y0, w], [d, y, t], [d, y, -t]), [1, 0.5, 0]);
    m.facets("hatch", quad([c, y, -t], [d, y, -t], [d, y, t], [c, y, t]), [0, 1, 0]);
    const back = (k: number): Vec3[] => quad([a - 0.001, y0 + 0.004, -w + k * 1.6], [a - 0.001, y0 + 0.004, w - k * 1.6], [a - 0.001, y - k, t - k * 0.6], [a - 0.001, y - k, -t + k * 0.6]);
    m.facets("hatch", quad([a, y0, -w], [a, y0, w], [a, y, t], [a, y, -t]), [-1, 0, 0]);
    m.facets("pocket", back(0.02).map((p): Vec3 => [p[0] - 0.003, p[1], p[2]]), [-1, 0, 0]);
    for (const z of [-0.24, 0.24]) {
      boss(m, "duct", "x", ngon(10, 0.075, 0, z, y0 + 0.088), a - 0.002, a - 0.05);
      surfaceDecal(m, "pocket", faceAt(-1, -a + 0.05), [-1, 0, 0], [ngon(10, 0.055, 0, z, y0 + 0.088)], 0.004);
    }
    // the ribs of its flanks, the seams of its lid
    const l = Math.hypot(w - t, y - y0);
    for (const s of [-1, 1]) {
      const at: Place = (u, v, k) => [u, y0 + (y - y0) * v + ((w - t) / l) * k, s * (w + (t - w) * v + ((y - y0) / l) * k)];
      const ribs: Ring[] = [];
      for (const v of [0.2, 0.45, 0.7]) ribs.push(rect(-4.1, v, -1.5, v + 0.1));
      surfaceDecal(m, "pocket", at, [0, 0.5, s], ribs, 0.004);
    }
    surfaceDecal(m, "pocket", (u, v, k) => [u, y + k, v], [0, 1, 0], [rect(-2.72, -t, -2.705, t), rect(-r, -t + 0.03, -1.3, -t + 0.04), rect(-r, t - 0.04, -1.3, t - 0.03)], 0.004);
    for (const x of [-3.2, -3.55]) exhaust(m, x, 0, y - 0.01, y + 0.04, 0.2, 0.4);
  });
  m.scope("fans", () => {
    const up: Vec3 = [0, 1, 0], at: Place = (u, v, d) => [u, WELL.y + d, v];
    const [a, b] = WELL.x, mid = (a + b) / 2;
    surfaceDecal(m, "fanRing", at, up, [-1.35, 1.35].map((d) => ngon(20, 0.6, 0, mid + d, 0)), 0.004);
    surfaceDecal(m, "pocket", at, up, [-1.35, 1.35].map((d) => ngon(20, 0.55, 0, mid + d, 0)), 0.008);
    surfaceDecal(m, "fanRing", at, up, [-1.35, 1.35].map((d) => ngon(10, 0.16, 0, mid + d, 0)), 0.012);
    // the protecting grid: bars along over the whole well, three across
    for (let i = -4; i <= 4; i++) block(m, "fanGrid", a, b, WELL.y + 0.035, WELL.y + 0.047, i * 0.155 - 0.011, i * 0.155 + 0.011);
    for (const x of [a + 0.02, mid, b - 0.06]) block(m, "fanGrid", x, x + 0.04, WELL.y + 0.012, WELL.y + 0.034, -WELL.w, WELL.w);
  });
  m.scope("rear deck", () => {
    // the silencer's pipe and the pair of horns between the rear cab and the hatch
    m.prism("chrome", ngon(10, 0.075, 0, -5.35, 0.06), DECK - 0.005, DECK + 0.27);
    for (const z of [-0.18, -0.4]) {
      m.sweep("steel", "x", ngon(8, 0.065, 0, z, DECK + 0.1), -5.95, ngon(8, 0.025, 0, z, DECK + 0.1), -5.55);
      block(m, "steel", -5.68, -5.62, DECK - 0.005, DECK + 0.09, z - 0.03, z + 0.03);
    }
    for (const s of [-1, 1]) block(m, "hatch", -4.75, -4.3, DECK - 0.005, DECK + 0.03, ...side(s, 0.3, 0.7));
  });
  m.scope("front deck", () => {
    // the joint before the well, the aerials over the front cab
    surfaceDecal(m, "pocket", (u, v, d) => [u, 4.19 + d, v], [0, 1, 0], [rect(5.86, -0.41, 5.875, 0.41), rect(STEP + 0.02, -0.41, STEP + 0.035, 0.41)], 0.003);
    for (const [x, z] of [[6.1, 0.25], [6.1, -0.25]] as const) m.prism("rubber", ngon(8, 0.07, 0, x, z), 4.18, 4.235);
    m.prism("rubber", ngon(6, 0.025, 0, 6.28, 0.02), 4.18, 4.29);
  });
}
