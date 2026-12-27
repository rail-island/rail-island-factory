// What Taiwan Railway's E200, E300 and E400 (traE200.ts) stand on: two three-axle bogies with unevenly
// spaced axles, their plate pedestals and swan-necked equalizer beams, the ladders under the cab doors, and
// between the bogies the box with its louvres and the pair of air tanks lying across.
// The wheels stand on the game's rails (docs/models/vehicle-rig.md), not on the real 1,067 mm.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./cabNose.ts";
import { rect, surfaceDecal, type Place } from "./czElectricKit.ts";
import { block, side } from "./vehicleParts.ts";
import { along, AXLES, fan, SILL, WHEEL_R } from "./traE200Shape.ts";

const turned = (e: number, q: ReadonlyArray<readonly [number, number]>): Ring => { const r = q.map(([x, y]): [number, number] => [e * x, y]); return e > 0 ? r : r.reverse(); };
const sweepSide = (m: MeshBuilder, mat: string, q: Ring, [a, b]: [number, number]): void => m.sweep(mat, "z", q, a, q, b);
/** Eighteen sides from angle 0: a flat, not a corner, on the rail. */
const N = 18, AXLE_Y = WHEEL_R * Math.cos(Math.PI / N);

function bogie(m: MeshBuilder, e: number): void {
  for (const x of AXLES) m.scope("wheelset", () => {
    const axle = ngon(6, 0.075, 0, e * x, AXLE_Y);
    m.sweep("ironDark", "z", axle, -0.98, axle, 0.98);
    for (const s of [-1, 1]) {
      sweepSide(m, "tread", ngon(N, WHEEL_R, 0, e * x, AXLE_Y), side(s, 0.665, 0.8));
      m.facets("wheelPlate", fan(ngon(12, WHEEL_R * 0.84, 0, e * x, AXLE_Y)).map(([a, y]): Vec3 => [a, y, s * 0.804]), [0, 0, s]);
    }
  });
  const [a, b, c] = AXLES;
  m.scope("frame", () => {
    for (const s of [-1, 1]) m.scope(s > 0 ? "right" : "left", () => {
      const plate = side(s, 0.98, 1.05);
      // the long top beam, its inner end a rounded lug, and the crossbeams' ends
      sweepSide(m, "bogie", turned(e, [[2.36, 0.72], [6.6, 0.72], [6.6, 0.95], [2.4, 0.94], [2.32, 0.9], [2.31, 0.8]]), plate);
      for (const [i, x] of [a, b, c].entries()) m.scope("pedestal", () => {
        const w = i === 0 ? 0.33 : 0.3;
        for (const k of [-1, 1]) sweepSide(m, "bogie", turned(e, k > 0 ? [[x + 0.15, 0.27], [x + w, 0.29], [x + w + 0.03, 0.73], [x + 0.15, 0.73]] : [[x - w, 0.29], [x - 0.15, 0.27], [x - 0.15, 0.73], [x - w - 0.03, 0.73]]), side(s, 0.985, 1.045));
        block(m, "bogie", ...along(e, x - w - 0.02, x + w + 0.02), 0.225, 0.272, ...side(s, 0.99, 1.09));
        // the axle box and its round cover
        block(m, "bogieDark", ...along(e, x - 0.152, x + 0.152), 0.28, 0.7, ...side(s, 0.9, 1.07));
        const cap = ngon(8, 0.165, 0, e * x, AXLE_Y), hub = ngon(6, 0.105, 0, e * x, AXLE_Y);
        cover(m, "bogieDark", cap, s, 1.06, 1.12);
        cover(m, "boxCover", hub, s, 1.12, 1.2);
      });
      // the equalizer: a swan neck over each axle box, low between
      for (const [p, q] of [[c, b], [b, a]] as const) m.scope("equalizer", () => {
        const L = q - p, top: Pt[] = [[-0.1, 0.72], [0.06, 0.805], [0.24, 0.72], [0.46, 0.52]], t = 0.15;
        const pts: Pt[] = [...top.map(([x, y]): Pt => [p + x, y]), ...top.slice().reverse().map(([x, y]): Pt => [p + L - x, y])];
        const z = side(s, 1.075, 1.125);
        const out: Vec3[] = [], up: Vec3[] = [], low: Vec3[] = [], F = (x: number, y: number, zz: number): Vec3 => [e * x, y, zz];
        const zo = s > 0 ? z[1] : z[0], zi = s > 0 ? z[0] : z[1];
        const foot = pts.map(([x, y], i): Pt => [x, i === 0 || i === pts.length - 1 ? y - 0.05 : y - t]);
        for (let i = 1; i < pts.length; i++) {
          const [u, v] = [pts[i - 1]!, pts[i]!], [f, g] = [foot[i - 1]!, foot[i]!];
          out.push(F(f[0], f[1], zo), F(g[0], g[1], zo), F(v[0], v[1], zo), F(f[0], f[1], zo), F(v[0], v[1], zo), F(u[0], u[1], zo));
          up.push(F(u[0], u[1], zo), F(v[0], v[1], zo), F(v[0], v[1], zi), F(u[0], u[1], zo), F(v[0], v[1], zi), F(u[0], u[1], zi));
          low.push(F(f[0], f[1], zo), F(g[0], g[1], zo), F(g[0], g[1], zi), F(f[0], f[1], zo), F(g[0], g[1], zi), F(f[0], f[1], zi));
        }
        m.scope("face", () => m.facets("equalizer", out, [0, 0, s]));
        m.scope("back", () => m.facets("equalizer", out.map(([x, y]): Vec3 => [x, y, zi]), [0, 0, -s]));
        m.scope("top", () => tops(m, up, 1));
        m.scope("foot", () => tops(m, low, -1));
        for (const [i, d] of [[0, -1], [pts.length - 1, 1]] as const) { const u = pts[i]!, f = foot[i]!; m.facets("equalizer", [F(f[0], f[1], zo), F(u[0], u[1], zo), F(u[0], u[1], zi), F(f[0], f[1], zo), F(u[0], u[1], zi), F(f[0], f[1], zi)], [e * d, 0, 0]); }
        // springs on it, with the upright damper before them
        const mid = p + L / 2;
        for (const dx of [-0.24, 0.24]) {
          block(m, "spring", ...along(e, mid + dx - 0.1, mid + dx + 0.1), 0.49, 0.73, ...side(s, 1.0, 1.1));
          surfaceDecal(m, "bogieDark", (x, y, d) => [x, y, s * (1.1 + d)], [0, 0, s], [0.545, 0.605, 0.665].map((y) => rect(e * (mid + dx) - 0.1, y, e * (mid + dx) + 0.1, y + 0.022)), 0.004);
        }
        m.rod("bogie", [e * mid, 0.37, s * 1.16], [e * mid, 0.86, s * 1.16], 0.032, 5);
      });
      // the brake cylinder beside the ladder, its rod along the frame
      m.scope("brake cylinder", () => {
        m.rod("boxCover", [e * 4.83, 1.02, s * 1.18], [e * 5.12, 1.02, s * 1.18], 0.155, 10);
        m.rod("bogie", [e * 4.0, 0.99, s * 1.15], [e * 4.84, 1.01, s * 1.17], 0.018, 4);
      });
      // the sanding pipe ahead of the first wheel
      m.rod("bogie", [e * 6.63, 0.95, s * 0.9], [e * 6.68, 0.42, s * 0.88], 0.022, 5);
      m.rod("bogie", [e * 6.68, 0.42, s * 0.88], [e * 6.6, 0.2, s * 0.78], 0.02, 5);
    });
    // the transoms between the side frames
    for (const x of [3.7, 5.45]) block(m, "bogieDark", ...along(e, x - 0.17, x + 0.17), 0.55, 0.88, -0.97, 0.97);
  });
}
/** Facets of a winding strip, each turned up (d = 1) or down with its own slope. */
function tops(m: MeshBuilder, pts: readonly Vec3[], d: number): void {
  for (let i = 0; i < pts.length; i += 6) m.facets("equalizer", pts.slice(i, i + 6), [0, d, 0]);
}
/** A round cover on the axle box: its rim and its outer face. */
function cover(m: MeshBuilder, mat: string, q: Ring, s: number, a: number, b: number): void {
  const [z0, z1] = side(s, a, b);
  m.sweep(mat, "z", q, z0, q, z1, false);
  m.facets(mat, fan(q).map(([x, y]): Vec3 => [x, y, s * b]), [0, 0, s]);
}

function ladder(m: MeshBuilder, s: number, e: number): void {
  const z = side(s, 1.36, 1.44);
  for (const [a, b] of [[5.2, 5.275], [5.915, 5.99]] as const) block(m, "bogie", ...along(e, a, b), 0.4, SILL + 0.005, ...z);
  for (const y of [1.1, 0.765]) block(m, "step", ...along(e, 5.27, 5.92), y - 0.025, y + 0.025, ...side(s, 1.3, 1.43));
  block(m, "step", ...along(e, 5.27, 5.92), 0.402, 0.452, ...side(s, 1.3, 1.435));
}

function middle(m: MeshBuilder): void {
  // the floor frame over the bogies and between
  m.scope("floor frame", () => block(m, "under", -6.5, 6.5, 1.1, SILL + 0.02, -0.95, 0.95));
  // the long box (transformer and batteries), its foot drawn in
  m.scope("box", () => {
    const [x0, x1] = [-2.06, 1.2], q: Ring = [[-1.05, 0.17], [1.05, 0.17], [1.4, 0.37], [1.4, 1.1], [1.36, 1.14], [-1.36, 1.14], [-1.4, 1.1], [-1.4, 0.37]];
    m.sweep("caseGrey", "x", q, x0, q, x1);
    for (const s of [-1, 1]) {
      const n: Vec3 = [0, 0, s], on: Place = (x, y, d) => [x, y, s * (1.4 + d)];
      block(m, "caseGrey", -1.96, -0.32, 1.12, 1.29, ...side(s, 1.15, 1.42));
      surfaceDecal(m, "caseSeam", on, n, [-1.5, -0.95, -0.42, 0.02].map((x) => rect(x - 0.006, 0.4, x + 0.006, 1.09)), 0.004);
      // four columns of louvres, and the lids' hasps
      const slats: Ring[] = [];
      for (let i = 0; i < 4; i++) for (let k = 0; k < 5; k++) slats.push(rect(0.14 + i * 0.255, 0.545 + k * 0.077, 0.32 + i * 0.255, 0.585 + k * 0.077));
      surfaceDecal(m, "caseSeam", on, n, slats, 0.004);
      surfaceDecal(m, "pipe", on, n, [-1.78, -1.22, -0.68].map((x) => rect(x - 0.025, 0.92, x + 0.025, 1.0)), 0.012);
    }
  });
  // two air tanks lying across the frame, the upper one nearer the front bogie
  m.scope("air tanks", () => {
    for (const [x, y, r] of [[1.87, 0.92, 0.2], [1.6, 0.545, 0.215]] as const) {
      m.rod("tank", [x, y, -1.18], [x, y, 1.18], r, 10, false);
      for (const s of [-1, 1]) {
        const R = (k: number): Ring => ngon(10, k, 0, x, y);
        const [z0, z1] = [s * 1.18, s * 1.27];
        if (s > 0) m.sweep("tank", "z", R(r), z0, R(r * 0.62), z1, false); else m.sweep("tank", "z", R(r * 0.62), z1, R(r), z0, false);
        m.facets("tank", fan(R(r * 0.62)).map(([a, b]): Vec3 => [a, b, z1]), [0, 0, s]);
      }
    }
    // the pipe from the box to them
    for (const s of [-1, 1]) { m.rod("pipe", [1.2, 0.95, s * 1.3], [1.7, 0.95, s * 1.3], 0.022, 5); }
  });
  // the hoses hanging from the body to each bogie
  m.scope("bogie hoses", () => {
    for (const s of [-1, 1]) for (const e of [-1, 1]) {
      const x = e > 0 ? 2.1 : 2.3, z = s * 1.32, q: Vec3[] = [[e * x, SILL, z], [e * (x + 0.07), 0.72, z], [e * (x + 0.26), 0.43, z], [e * 2.72, 0.45, s * 1.18]];
      for (let i = 1; i < q.length; i++) m.rod("pipe", q[i - 1]!, q[i]!, i === 1 ? 0.026 : 0.02, 3, i === 1 || i === q.length - 1);
    }
  });
}

export function traE200Under(m: MeshBuilder): void {
  m.scope("underframe", () => {
    middle(m);
    for (const s of [-1, 1]) for (const e of [-1, 1]) m.scope("ladder", () => ladder(m, s, e));
  });
}
export function traE200Bogies(m: MeshBuilder): void {
  for (const e of [1, -1]) m.bogie(() => bogie(m, e));
}
