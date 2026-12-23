// What the CD 714 (cd714.ts) stands on, measured on the same photographs
// (assets/cd-714/SOURCES.md, "Measured on photographs"): the ribbed sills with
// the deeper stretch under the cab, the end boxes with steps cut into their
// chamfered corners, the riveted headstock, the plough, the lamp boxes standing
// on the platform's edge, the bogies' trough-shaped plate frames with the axle
// boxes and coils under them, the battery box between two air reservoirs, and
// the walkway rails.
//
// Metres, +X toward the short hood, +Y up, +Z right, the rail top at y = 0.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { coil } from "./cd163.ts";
import { rect, roundRect, surfaceDecal, surfacePanel, sweepZ, type Place } from "./czElectricKit.ts";
import { faceAt, numberText, plate, span, wallAt } from "./smallDieselKit.ts";

export const BUFFERS = 14.24 / 2, PIVOT = 3.8, DECK = 1.5;
/** The headstock's |x|, the corner chamfer's ends (x at the side, z at the front) and the end box's inner |x|. */
export const HEAD = 6.6, CORNER_X = 6.2, CORNER_Z = 1.06, BOX_X = 5.88;
const SILL = 1.12, BOX_Y = 0.83, W = 1.5, LAMP_X = 6.84;

const ends = (e: number, a: number, b: number): [number, number] => span(e * a, e * b);
const along = (e: number, ring: Ring): Ring => (e > 0 ? ring : ring.map(([x, z]): [number, number] => [-x, -z]));

function plough(m: MeshBuilder, e: number): void {
  // a plate low over the rails, its wings swept back and cut up at the outer corners
  const at: Place = (z, y, d) => [e * (6.62 - Math.abs(z) * 0.26 + d), y, z], n: Vec3 = [e, 0, 0];
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right wing" : "left wing", () => {
      const q = (r: Ring): Ring => r.map(([z, y]): [number, number] => [s * z, y]);
      const wing = q([[0, 0.18], [1.18, 0.18], [1.44, 0.42], [1.44, 0.56], [0, 0.56]]);
      surfacePanel(m, "frame", at, n, wing, -0.03, 0);
      surfaceDecal(m, "underframe", at, [-e, 0, 0], [wing], -0.03);
      m.scope("yellow edge", () => surfaceDecal(m, "stepYellow", at, n, [q([[0.05, 0.18], [1.18, 0.18], [1.32, 0.31], [0.05, 0.31]])], 0.004));
    });
  // the dark gap between the plough and the headstock, with the plough's carriers
  m.scope("carriers", () => {
    block(m, "underframe", ...ends(e, 6.0, 6.12), 0.4, 0.84, -0.97, 0.97);
    for (const z of [-0.6, 0.6]) block(m, "frameSeam", ...ends(e, 6.1, 6.42), 0.45, 0.825, z - 0.05, z + 0.05);
  });
}

function lamps(m: MeshBuilder, e: number): void {
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right" : "left", () => {
      const z = s * 0.885, n: Vec3 = [e, 0, 0], at = faceAt(e, LAMP_X);
      m.scope("box", () => {
        block(m, "red", ...ends(e, HEAD - 0.05, LAMP_X), 1.52, 2.12, z - 0.145, z + 0.145);
        surfaceDecal(m, "redSeam", at, n, [rect(z - 0.145, 2.1, z + 0.145, 2.12)], 0.003);
      });
      for (const [y, lens, name] of [[1.965, "lampHead", "white"], [1.68, "lampRed", "red"]] as const)
        m.scope(name, () => {
          const sw = (mat: string, r: number, a: number, b: number, k = 14) => { const q = ngon(k, r, 0, z, y), [x0, x1] = ends(e, a, b); m.sweep(mat, "x", q, x0, q, x1); };
          sw("rubberRim", 0.13, LAMP_X - 0.01, LAMP_X + 0.035);
          sw(lens, 0.095, LAMP_X + 0.03, LAMP_X + 0.05);
        });
    });
}

function endGear(m: MeshBuilder, e: number, number: string): void {
  const n: Vec3 = [e, 0, 0], at = faceAt(e, HEAD);
  m.scope("end box", () => {
    const ring = along(e, [[BOX_X, W], [CORNER_X, W], [HEAD, CORNER_Z], [HEAD, -CORNER_Z], [CORNER_X, -W], [BOX_X, -W]]);
    m.prism("frame", ring, BOX_Y, DECK - 0.002, false);
    m.cap("underframe", ring, BOX_Y, false);
    // the platform's plate, a little proud all round
    const lip = along(e, [[BOX_X, W], [CORNER_X, W], [HEAD + 0.04, CORNER_Z], [HEAD + 0.04, -CORNER_Z], [CORNER_X, -W], [BOX_X, -W]]);
    m.prism("deck", lip, DECK - 0.002, DECK + 0.03);
    m.cap("deck", lip, DECK - 0.002, false);
  });
  m.scope("steps", () => {
    const L = Math.hypot(HEAD - CORNER_X, W - CORNER_Z), ux = (HEAD - CORNER_X) / L, uz = (CORNER_Z - W) / L;
    for (const s of [-1, 1]) {
      // the chamfered corner: u from the side to the front
      const cp: Place = (u, y, d) => [e * (CORNER_X + ux * u - uz * d), y, s * (W + uz * u + ux * d)];
      const cn: Vec3 = [-e * uz, 0, s * ux];
      for (const y of [1.11, 0.835]) {
        surfaceDecal(m, "slot", cp, cn, [roundRect(0.09, L - 0.08, y, y + 0.15, 0.045)], 0.005);
        surfacePanel(m, "stepYellow", cp, cn, rect(0.02, y - 0.02, L - 0.01, y + 0.012), -0.01, 0.03);
      }
      // the lowest step hangs under the corner: a tread, its back and rear walls, the cut plate before it
      block(m, "frame", ...ends(e, 5.96, 6.54), 0.46, 0.5, ...side(s, 1.0, 1.46));
      block(m, "stepYellow", ...ends(e, 5.96, 6.54), 0.455, 0.505, ...side(s, 1.46, 1.49));
      block(m, "underframe", ...ends(e, 5.96, 6.54), 0.5, BOX_Y, ...side(s, 0.98, 1.01));
      block(m, "frame", ...ends(e, 5.93, 5.96), 0.46, BOX_Y, ...side(s, 1.0, 1.46));
      const front = faceAt(e, 6.54), q: Ring = [[1.08, 0.46], [1.47, 0.46], [1.47, 0.66], [1.16, 0.86], [1.08, 0.86]];
      const m1 = q.map(([z, y]): [number, number] => [s * z, y]);
      surfacePanel(m, "frame", front, n, m1, 0, 0.025);
      surfaceDecal(m, "frame", front, [-e, 0, 0], [m1], 0);
    }
  });
  m.scope("headstock", () => {
    plate(m, "frame", at, n, -0.5, 0.5, 0.85, 1.24, 0.018);
    block(m, "frame", ...ends(e, HEAD - 0.3, HEAD - 0.005), 0.72, BOX_Y + 0.004, -0.62, 0.62);
    const bolts: Ring[] = [];
    for (let i = 0; i < 7; i++) for (const y of [0.885, 1.205]) if (y > 1 || i !== 3) bolts.push(ngon(5, 0.02, 0, -0.42 + i * 0.14, y));
    for (const z of [-0.47, 0.47]) for (const y of [0.99, 1.1]) bolts.push(ngon(5, 0.02, 0, z, y));
    surfaceDecal(m, "frameSeam", at, n, bolts, 0.022);
    surfaceDecal(m, "frameSeam", at, n, [rect(-0.5, 1.243, 0.5, 1.252)], 0.004);
    surfaceDecal(m, "frameText", at, n, [rect(0.6, 1.36, 0.86, 1.385), rect(0.58, 1.31, 0.86, 1.335)].map((q) => q.map(([z, y]): [number, number] => [-e * z, y])), 0.004);
  });
  m.scope("number plate", () => {
    plate(m, "plateRim", at, n, -0.45, 0.45, 1.265, 1.465, 0.026);
    plate(m, "plateBlue", at, n, -0.435, 0.435, 1.28, 1.45, 0.032);
    numberText(m, "white", at, n, number, 0, 1.365, 0.125, 0.036, e > 0);
  });
  m.scope("buffers", () => {
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right" : "left", () => {
        const z = s * 0.875, y = 1.06;
        const tube = (mat: string, r: number, a: number, b: number) => { const q = ngon(12, r, 0, z, y), [x0, x1] = ends(e, a, b); m.sweep(mat, "x", q, x0, q, x1); };
        block(m, "frame", ...ends(e, HEAD - 0.01, HEAD + 0.03), y - 0.17, y + 0.17, z - 0.17, z + 0.17);
        tube("buffer", 0.14, HEAD + 0.02, HEAD + 0.28);
        tube("steel", 0.105, HEAD + 0.28, BUFFERS - 0.05);
        // a wide plate, its upper inner corner cut away
        const w = 0.31, h = 0.175;
        const head: Ring = s > 0
          ? [[z - w, y - h], [z + w, y - h], [z + w, y + h], [z - w + 0.15, y + h], [z - w, y + h - 0.2]]
          : [[z - w, y - h], [z + w, y - h], [z + w, y + h - 0.2], [z + w - 0.15, y + h], [z - w, y + h]];
        const [x0, x1] = ends(e, BUFFERS - 0.05, BUFFERS - 0.004);
        m.scope("head", () => m.sweep("frame", "x", head, x0, head, x1));
        surfaceDecal(m, "bufferWear", faceAt(e, BUFFERS), n, [ngon(14, 0.155, 0, z, y - 0.01)], 0);
      });
  });
  m.scope("coupling", () => {
    plate(m, "underframe", at, n, -0.13, 0.13, 0.9, 1.17, 0.03);
    block(m, "steel", ...ends(e, HEAD, HEAD + 0.3), 1.0, 1.1, -0.045, 0.045);
    m.rod("steel", [e * (HEAD + 0.27), 1.06, 0], [e * (HEAD + 0.3), 1.2, 0], 0.035, 6);
    for (const z of [-0.075, 0.075]) m.rod("steel", [e * (HEAD + 0.2), 1.05, z], [e * (HEAD + 0.25), 0.7, z], 0.022, 5);
    block(m, "steel", ...ends(e, HEAD + 0.2, HEAD + 0.3), 0.66, 0.74, -0.11, 0.11);
    m.rod("steel", [e * (HEAD + 0.25), 0.7, 0], [e * (HEAD + 0.27), 0.46, 0], 0.026, 6);
  });
  m.scope("hoses", () => {
    for (const [z, cock] of [[-0.52, "cockRed"], [0.52, "cockRed"], [0.66 * -e, "cockYellow"]] as const) {
      const pts: Vec3[] = [[HEAD - 0.01, 1.14, z], [HEAD + 0.1, 1.1, z], [HEAD + 0.15, 0.8, z * 1.05], [HEAD + 0.14, 0.48, z * 0.93]].map(([x, y, w]) => [e * x!, y!, w!]);
      for (let i = 1; i < pts.length; i++) m.rod("hose", pts[i - 1]!, pts[i]!, 0.026, 5);
      m.rod(cock, [e * (HEAD + 0.05), 1.06, z], [e * (HEAD + 0.05), 1.22, z], 0.03, 6);
      m.rod(cock, pts[3]!, [e * (HEAD + 0.13), 0.42, z * 0.9], 0.036, 6);
    }
  });
  m.scope("plough", () => plough(m, e));
  m.scope("lamps", () => lamps(m, e));
}

function frame(m: MeshBuilder): void {
  m.scope("deck", () => block(m, "deck", -BOX_X - 0.02, BOX_X + 0.02, DECK - 0.04, DECK, -1.49, 1.49));
  m.scope("beams", () => block(m, "underframe", -BOX_X, BOX_X, 0.98, DECK - 0.05, -1.05, 1.05));
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right sill" : "left sill", () => {
      const at = wallAt(s, W), n: Vec3 = [0, 0, s], z = side(s, 1.4, W);
      block(m, "frame", -BOX_X, BOX_X, SILL, DECK - 0.001, ...z);
      // deeper under the cab, with the oblique end toward the long hood and the lifting slot
      block(m, "frame", -0.72, 1.99, 1.03, SILL, ...z);
      block(m, "underframe", -1.47, -0.72, 1.04, SILL, ...side(s, 1.36, 1.46));
      surfaceDecal(m, "slot", at, n, [rect(1.02, 1.035, 1.27, 1.34)], 0.004);
      const low: Ring[] = [], high: Ring[] = [];
      for (const [a, b] of [[-5.75, -4.35], [-3.3, -1.7], [2.1, 3.4], [4.45, 5.75]] as const) {
        for (const y of [1.15, 1.18]) low.push(rect(a, y, b, y + 0.012));
        low.push(rect(a, 1.44, b, 1.452));
        high.push(rect(a, 1.165, b, 1.178), rect(a, 1.455, b, 1.467));
      }
      for (const x of [-5.86, -4.3, -3.35, -1.62, 2.02, 3.46, 4.42]) low.push(rect(x - 0.006, SILL + 0.01, x + 0.006, DECK - 0.03));
      surfaceDecal(m, "frameSeam", at, n, low, 0.004);
      surfaceDecal(m, "frameLight", at, n, high, 0.004);
      surfaceDecal(m, "frameText", at, n, [rect(-0.95, 1.28, -0.55, 1.31), rect(-2.95, 1.21, -2.62, 1.29), rect(1.45, 1.17, 1.7, 1.36), rect(-5.72, 1.36, -5.64, 1.43)], 0.005);
      m.scope("jacking bosses", () => { for (const x of [-PIVOT, PIVOT]) { sweepZ(m, "frame", ngon(14, 0.12, 0, x, 1.29), side(s, 1.49, 1.54)); block(m, "frameSeam", x - 0.2, x + 0.2, 1.43, 1.46, ...side(s, 1.49, 1.515)); } });
    });
}

function boxes(m: MeshBuilder): void {
  m.scope("battery box", () => {
    const q: Ring = [[1.42, 0.97], [1.42, 0.46], [1.05, 0.27], [-1.05, 0.27], [-1.42, 0.46], [-1.42, 0.97]];
    m.sweep("frame", "x", q, -0.96, q, 1.08);
    block(m, "underframe", -0.8, 0.95, 0.96, 1.05, -1.2, 1.2);
    for (const s of [-1, 1]) {
      const at = wallAt(s, 1.42), n: Vec3 = [0, 0, s];
      surfaceDecal(m, "frameSeam", at, n, [rect(0.055, 0.48, 0.07, 0.95), rect(-0.94, 0.94, 1.06, 0.952)], 0.004);
      surfaceDecal(m, "slot", at, n, [-0.44, 0.56].flatMap((x) => [0.79, 0.835, 0.88].map((y) => rect(x - 0.17, y, x + 0.17, y + 0.024))), 0.004);
      surfaceDecal(m, "stepYellow", at, n, [-0.44, 0.56].map((x): Ring => [[x - 0.06, 0.65], [x + 0.06, 0.65], [x, 0.75]]), 0.004);
      surfaceDecal(m, "frameText", at, n, [-0.44, 0.56].map((x) => rect(x - 0.035, 0.55, x + 0.035, 0.62)), 0.004);
    }
  });
  m.scope("air reservoirs", () => {
    for (const x of [-1.32, 1.42]) {
      const r = (k: number): Ring => ngon(16, 0.235 * k, 0, x, 0.625);
      for (const s of [-1, 1]) {
        sweepZ(m, "tank", r(1), side(s, 0.75, 1.24));
        m.sweep("tank", "z", r(1), s * 1.24, r(0.82), s * 1.31, false);
        m.sweep("tank", "z", r(0.82), s * 1.31, r(0.42), s * 1.36);
      }
      for (const z of [-1, 1]) block(m, "underframe", x - 0.03, x + 0.03, 0.84, 1.0, z - 0.03, z + 0.03);
    }
  });
}

function bogie(m: MeshBuilder, xc: number): void {
  const R = 0.5, N = 20, ay = R * Math.cos(Math.PI / N);
  for (const dx of [-1.2, 1.2])
    m.scope("wheelset", () => {
      const x = xc + dx, o = Math.sign(dx), axle = ngon(8, 0.08, 0, x, ay);
      m.sweep("steel", "z", axle, -1.0, axle, 1.0);
      for (const s of [-1, 1]) {
        sweepZ(m, "steel", ngon(N, R, Math.PI / N, x, ay), side(s, 0.665, 0.8));
        sweepZ(m, "wheel", ngon(14, R * 0.8, 0, x, ay), side(s, 0.8, 0.82));
        m.scope("axle box", () => {
          // the box, its arm out under the coil and in to the frame, the round cover
          const arm: Ring = [[0.62, 0.4], [-0.02, 0.29], [-0.58, 0.36], [-0.58, 0.45], [-0.2, 0.66], [0.2, 0.66], [0.62, 0.52]].map(([u, y]): [number, number] => [x - o * u!, y!]);
          sweepZ(m, "bogieFrame", o > 0 ? [...arm].reverse() : arm, side(s, 0.86, 1.08));
          sweepZ(m, "bogieEdge", ngon(14, 0.17, 0, x, ay), side(s, 1.08, 1.17));
          sweepZ(m, "bogieFrame", ngon(8, 0.07, 0, x, ay), side(s, 1.17, 1.185));
          coil(m, "spring", x + o * 0.4, s * 0.98, 0.44, 0.78, 0.115, 4, 6);
          m.rod("bogieFrame", [x + o * 0.56, 0.4, s * 1.02], [x + o * 0.6, 0.84, s * 1.02], 0.045, 6);
        });
      }
    });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const z = side(s, 1.05, 1.14), at: Place = (u, v, d) => [xc + u, v, s * (1.14 + d)], n: Vec3 = [0, 0, s];
      const X = (q: Ring): Ring => q.map(([u, v]): [number, number] => [xc + u, v]);
      // a plate frame that dips between the wheels to 0.36 m: the middle and the two arms over the axle boxes
      sweepZ(m, "bogieFrame", X([[-0.95, 0.63], [-0.52, 0.36], [0.52, 0.36], [0.95, 0.63], [0.95, 0.86], [-0.95, 0.86]]), z);
      for (const d of [-1, 1]) {
        const q: Ring = [[0.95, 0.63], [1.74, 0.735], [1.74, 0.86], [0.95, 0.86]];
        sweepZ(m, "bogieFrame", X(d > 0 ? q : q.map(([u, v]): [number, number] => [-u, v]).reverse()), z);
      }
      // the flange along the lower edge
      const edge: Ring = [[-1.74, 0.735], [-0.95, 0.63], [-0.52, 0.36], [0.52, 0.36], [0.95, 0.63], [1.74, 0.735]];
      m.scope("flange", () => {
        for (let i = 1; i < edge.length; i++) {
          const [a, b] = [edge[i - 1]!, edge[i]!];
          sweepZ(m, "bogieEdge", X([[a[0], a[1] - 0.008], [b[0], b[1] - 0.008], [b[0], b[1] + 0.03], [a[0], a[1] + 0.03]]), side(s, 1.135, 1.18));
        }
      });
      surfaceDecal(m, "slot", at, n, [ngon(10, 0.045, 0, -1.2, 0.765), ngon(10, 0.045, 0, 1.2, 0.765)], 0.004);
      surfaceDecal(m, "bogieEdge", at, n, [ngon(8, 0.035, 0, -0.68, 0.76), ngon(8, 0.035, 0, 0.68, 0.76)], 0.004);
      // the ends of the brake shafts
      for (const d of [-0.43, 0.43]) {
        sweepZ(m, "bogieEdge", ngon(10, 0.1, 0, xc + d, 0.49), side(s, 1.13, 1.18));
        sweepZ(m, "underframe", ngon(8, 0.06, 0, xc + d, 0.49), side(s, 1.18, 1.24));
      }
    }
    // cross members and the motors, which close the view through between the wheels
    for (const x of [-0.6, 0.6]) block(m, "bogie", xc + x - 0.08, xc + x + 0.08, 0.42, 0.84, -1.06, 1.06);
    block(m, "bogie", xc - 0.52, xc + 0.52, 0.34, 0.9, -1.0, 1.0);
    for (const x of [-1.7, 1.7]) block(m, "bogie", xc + x - 0.035, xc + x + 0.035, 0.75, 0.855, -1.05, 1.05);
    for (const x of [-1.2, 1.2]) block(m, "bogie", xc + x - 0.25, xc + x + 0.25, 0.28, 0.78, -0.6, 0.6);
  });
  m.scope("bolster", () => {
    for (const s of [-1, 1]) {
      block(m, "bogieFrame", xc - 0.45, xc + 0.45, 0.86, 0.95, ...side(s, 0.72, 1.16));
      block(m, "bogie", xc - 0.32, xc + 0.32, 0.95, 1.06, ...side(s, 0.72, 1.1));
    }
  });
}

/** The walkway rails: one round each end from step to step, the long ones beside both hoods. */
function railings(m: MeshBuilder): void {
  const Z = 1.47, T = 2.64, M = 1.89, y0 = DECK - 0.02;
  const run = (pts: Vec3[], r = 0.02) => { for (let i = 1; i < pts.length; i++) m.rod("rail", pts[i - 1]!, pts[i]!, r, r < 0.02 ? 5 : 6); };
  for (const e of [-1, 1])
    m.scope(e > 0 ? "front" : "rear", () => {
      const x = e * 6.57, f = e * 6.63;
      run([[f, 0.8, -1.207], [f, T - 0.08, -1.207], [f, T, -1.127], [f, T, 1.127], [f, T - 0.08, 1.207], [f, 0.8, 1.207]]);
      for (const z of [-1.06, -0.71, 0.71, 1.06]) run([[x, y0, z], [x, 2.25, z], [f, T, z]], 0.017);
      run([[x, 1.87, -0.71], [x, 1.87, 0.71]], 0.014);
    });
  for (const s of [-1, 1]) {
    const loop = (name: string, a: number, b: number, posts: readonly number[]) => m.scope(`${name} ${s > 0 ? "right" : "left"}`, () => {
      // a: the end by the steps, down to the deck; b: the end by the cab, turning into the lower rail
      const o = Math.sign(b - a), z = s * Z;
      run([[a, y0, z], [a, T - 0.09, z], [a + o * 0.09, T, z], [b - o * 0.08, T, z], [b, T - 0.08, z], [b, M + 0.08, z], [b - o * 0.08, M, z], [posts[0]!, M, z]]);
      for (const x of posts) run([[x, y0, z], [x, T, z]], 0.018);
    });
    loop("long hood", -6.13, 0.76, [-5.72, -4.5, -3.29, -2.07, -0.86, 0.35]);
    loop("short hood", 6.13, 3.0, [5.8, 4.43, 3.3]);
  }
}

export function cd714Under(m: MeshBuilder, number: string): void {
  m.scope("frame", () => frame(m));
  for (const e of [-1, 1]) m.scope(e > 0 ? "front end" : "rear end", () => endGear(m, e, number));
  m.scope("bogies", () => { for (const e of [-1, 1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => m.bogie(() => bogie(m, e * PIVOT))); });
  boxes(m);
  m.scope("railings", () => railings(m));
}
