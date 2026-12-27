// What the Chu-Kuang cars carry at their ends and on their roofs (traChuKuang.ts): the round-topped orange
// wall with its three rubber gangway tubes, lamps, rungs, coupler and jumpers; the air conditioner over an
// end; the generator van's silencer in its roof well and its ventilators. Measured on 35FPK10525 and
// 45PBK10502 and the ends of 35FPK10609 and 45PBK32601 (assets/tra-chu-kuang/SOURCES.md).

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { blockX } from "./emuParts.ts";
import { BODY, HALF, hoop } from "./traChuKuangSkin.ts";

const H = BODY / 2;
type Ring2 = Array<[number, number]>;
const circle = (n: number, r: number, z: number, y: number): Ring2 => ngon(n, r, Math.PI / n, z, y).map((p): [number, number] => [p[0], p[1]]);

export interface EndLook {
  /** Red signal discs over the lamps (the last car's guard end), not orange rings. */
  discs: boolean;
  /** The posts either side reach this low. */
  post: number;
  door: string;
}

/** The end facing e (+1 the front). z across is mirrored with e, so both ends read alike from outside. */
export function carEnd(m: MeshBuilder, e: number, o: EndLook): void {
  // w: across, to the right as one faces the end; d: out from the wall
  const X = (d: number): number => e * (H + d), Z = (w: number): number => -e * w;
  const B = (mat: string, d0: number, d1: number, y0: number, y1: number, w0: number, w1: number): void => blockX(m, mat, X(d0), X(d1), y0, y1, Math.min(Z(w0), Z(w1)), Math.max(Z(w0), Z(w1)));
  const tube = (mat: string, r: number, n: number, d: number, y0: number, y1: number, w: number): void => { const c = ngon(n, r, Math.PI / n, X(d), Z(w)); m.prism(mat, c, y0, y1); m.cap(mat, c, y0, false); };
  const disc = (mat: string, r: number, n: number, d0: number, d1: number, w: number, y: number): void => { const c = circle(n, r, Z(w), y); m.sweep(mat, "x", c, Math.min(X(d0), X(d1)), c, Math.max(X(d0), X(d1))); };
  const line = (mat: string, r: number, n: number, ...p: ReadonlyArray<readonly [number, number, number]>): void => { for (let i = 1; i < p.length; i++) { const a = p[i - 1]!, b = p[i]!; m.rod(mat, [X(a[0]), a[1], Z(a[2])], [X(b[0]), b[1], Z(b[2])], r, n, n > 4); } };
  m.scope("end wall", () => {
    // the wall stands a little proud of the roof and the sides
    const o = 0.005, half = HALF.filter((p) => p[0] > 1.25), foot = 1.19, w0 = 1.466 + o;
    const ring: Ring2 = [[-w0, foot], [w0, foot], ...half.map(([y, z]): [number, number] => [z + o, y + (y > 3.45 ? o : 0)]), ...[...half].reverse().slice(1).map(([y, z]): [number, number] => [-z - o, y + (y > 3.45 ? o : 0)])];
    m.sweep("orange", "x", ring, Math.min(X(-0.014), X(0.003)), ring, Math.max(X(-0.014), X(0.003)));
  });
  m.scope("gangway", () => {
    for (const k of [-1, 1]) {
      tube("tube", 0.135, 12, 0.165, 1.24, 3.1, k * 0.565);
      B("orangeDeep", 0.004, 0.09, 1.2, 3.08, k * 0.43, k * 0.5);
      B("caseDark", 0.004, 0.05, 1.3, 3.06, k * 0.5, k * 0.67);
    }
    // the tube across the top, open at its ends
    const c = circle(12, 0.145, X(0.16), 3.235).map(([x, y]): [number, number] => [x, y]);
    m.sweep("tube", "z", c, -0.79, c, 0.79);
    for (const k of [-1, 1]) { const h = circle(12, 0.115, X(0.16), 3.235); m.facets("tubeHollow", h.flatMap(([x, y], i): Vec3[] => { const q = h[(i + 1) % h.length]!; return [[X(0.16), 3.235, k * 0.793], [x, y, k * 0.793], [q[0], q[1], k * 0.793]]; }), [0, 0, k]); }
    B("caseDark", 0.004, 0.1, 3.08, 3.14, -0.5, 0.5);
    // the fall plate, leaning out at its foot
    const pl: Ring2 = [[X(0.02), 1.15], [X(0.27), 1.19], [X(0.24), 1.23], [X(0.05), 1.5], [X(0.02), 1.5]];
    m.sweep("treadPlate", "z", e > 0 ? pl : [...pl].reverse(), -0.41, e > 0 ? pl : [...pl].reverse(), 0.41);
  });
  m.scope("end door", () => {
    B(o.door, 0.004, 0.02, 1.3, 3.08, -0.43, 0.43);
    B("gasket", 0.02, 0.026, 2.0, 2.86, -0.23, 0.23); B("glass", 0.026, 0.031, 2.04, 2.82, -0.19, 0.19);
    B("brightSteel", 0.02, 0.06, 1.86, 1.9, 0.27, 0.37);
  });
  m.scope("lamps", () => {
    for (const k of [-1, 1]) {
      const y = 1.6, w = k * 1.15;
      if (o.discs) { disc("discRed", 0.17, 16, 0.004, 0.03, w, y); disc("slot", 0.085, 12, 0.03, 0.05, w, y); disc("lens", 0.055, 10, 0.05, 0.075, w, y); }
      else { disc("orangeDeep", 0.145, 14, 0.004, 0.05, w, y); disc("slot", 0.085, 12, 0.05, 0.075, w, y); disc("lens", 0.055, 10, 0.075, 0.105, w, y); }
      line("orangeDeep", 0.012, 4, [0.0, 1.8, w], [0.05, 1.74, w]);
    }
  });
  m.scope("rungs", () => {
    for (const [w, y] of [[-0.7, 3.48], [-0.98, 3.05], [-0.82, 2.61], [-0.98, 2.16], [-0.82, 1.73], [-1.0, 1.32]] as const) line("orangeDeep", 0.011, 4, [0, y, w - 0.09], [0.075, y, w - 0.09], [0.075, y, w + 0.09], [0, y, w + 0.09]);
    for (const y of [2.4, 1.93, 1.43]) line("railDark", 0.013, 4, [0, y + 0.03, 1.36], [0.08, y + 0.02, 1.32], [0.09, y - 0.07, 1.08], [0, y - 0.06, 0.93]);
    for (const y of [2.45, 2.2, 1.99]) B("caseDark", 0.004, 0.04, y - 0.03, y + 0.03, -1.4, -1.34);
  });
  m.scope("danger signs", () => {
    for (const k of [-1, 1]) {
      B("signYellow", 0.004, 0.008, 3.17, 3.38, k * 1.13, k * 1.26);
      m.facets("discRed", ([[-0.012, 0.16], [0.02, 0.1], [-0.02, 0.09], [0.012, 0.11], [-0.03, 0.03], [0.02, 0.1]] as const).map(([w, y]): Vec3 => [X(0.0095), 3.19 + y, Z(k * 1.195 + w)]), [e, 0, 0]);
    }
  });
  m.scope("corner posts", () => {
    for (const k of [-1, 1]) {
      // the wall runs down past the hem at both corners and either side of the gangway
      const slope: Vec3[] = [[X(0.003), 1.21, Z(k * 1.25)], [X(0.003), 1.21, Z(k * 1.452)], [X(0.003), o.post, Z(k * 1.452)], [X(0.003), o.post, Z(k * 1.33)]];
      m.slab("orange", slope, [-e * 0.04, 0, 0]);
      m.slab("orange", [[X(0.003), 1.2, Z(k * 0.4)], [X(0.003), 1.2, Z(k * 0.72)], [X(0.003), 1.06, Z(k * 0.6)], [X(0.003), 1.06, Z(k * 0.4)]], [-e * 0.04, 0, 0]);
      blockX(m, "caseGrey", X(0.004), X(0.05), 1.27, 1.33, Z(k * 1.36) - 0.03, Z(k * 1.36) + 0.03);
    }
  });
  m.scope("buffer beam", () => { B("underframe", -0.3, -0.06, 0.9, 1.06, -1.15, 1.15); B("caseDark", -0.05, 0.04, 0.72, 1.12, -0.3, 0.3); });
  m.scope("coupler", () => {
    B("couplerDark", -0.7, 0.14, 0.8, 0.96, -0.09, 0.09);
    // the knuckle beside its open jaw
    const body: Ring2 = [[X(0.1), Z(-0.17)], [X(0.31), Z(-0.17)], [X(0.31), Z(-0.05)], [X(0.22), Z(0)], [X(0.22), Z(0.17)], [X(0.1), Z(0.17)]];
    m.prism("couplerGrey", body, 0.72, 1.04); m.cap("couplerGrey", body, 0.72, false);
    const knuckle: Ring2 = [[X(0.2), Z(0.1)], [X(0.31), Z(0.13)], [X(0.31), Z(0.2)], [X(0.18), Z(0.21)]];
    m.prism("couplerDark", knuckle, 0.75, 1.0); m.cap("couplerDark", knuckle, 0.75, false);
  });
  m.scope("jumpers", () => {
    // the power jumper's boxes to one side, the air hoses to the other
    B("caseGrey", -0.02, 0.09, 0.84, 1.08, -1.26, -1.12);
    line("hose", 0.034, 7, [0.06, 0.88, -1.19], [0.12, 0.62, -1.2], [0.14, 0.44, -1.12], [0.12, 0.36, -0.96], [0.1, 0.52, -0.82], [0.0, 0.86, -0.78]);
    for (const [k, w] of [[0, -1.02], [1, -0.92], [2, -0.82], [3, -0.72]] as const) line("hose", 0.014, 5, [0.03, 0.98, w], [0.14, 0.5 + k * 0.02, w + 0.13], [0.1, 0.62, w + 0.22], [-0.05, 0.8, w + 0.24]);
    B("discRed", 0.02, 0.05, 0.82, 0.87, -0.78, -0.42);
    line("hose", 0.022, 6, [0.0, 0.9, 0.62], [0.13, 0.84, 0.56], [0.2, 0.6, 0.42], [0.22, 0.5, 0.16], [0.18, 0.62, -0.02]);
    B("discRed", 0.0, 0.07, 0.9, 0.97, 0.58, 0.68);
    B("caseGrey", -0.02, 0.07, 0.8, 0.98, 1.06, 1.22); line("hose", 0.03, 6, [0.03, 0.82, 1.14], [0.06, 0.62, 1.14], [-0.05, 0.5, 1.12]);
  });
}

/** The air conditioner over the end facing e: grey sheets sloping up from both ends to a flat-topped box, its leaning sides half grille. */
export function airConditioner(m: MeshBuilder, e: number): void {
  const x = (u: number): number => e * (H - u), top = 4.2, foot = 3.79, zf = 1.06, zt = 0.7;
  const quad = (mat: string, p: readonly [Vec3, Vec3, Vec3, Vec3], n: Vec3): void => m.facets(mat, [p[0], p[1], p[2], p[0], p[2], p[3]], n);
  // the ledge it stands on, reaching into the roof
  blockX(m, "acLedge", x(0.55), x(2.57), 3.6, foot, -1.072, 1.072);
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) blockX(m, "caseDark", x(0.72 + k * 0.4), x(0.79 + k * 0.4), 3.735, 3.77, s * 1.068, s * 1.1);
  const box: Ring2 = [[-zf, foot], [zf, foot], [zt, top], [-zt, top]];
  m.sweep("acGrey", "x", box, Math.min(x(0.5), x(2.55)), box, Math.max(x(0.5), x(2.55)));
  // the sheets: [u at the box, u at the roof], their feet inside the roof
  for (const [a, b] of [[0.505, 0.05], [2.545, 2.95]] as const) {
    const A = (s: number, y: number, z: number): Vec3 => [x(a), y, s * z], dir = Math.sign(a - b);
    const F = (s: number): Vec3 => [x(b), 3.865, s * 0.3], G = (s: number): Vec3 => [x(b), 3.76, s * 0.83], n: Vec3 = [e * dir * 0.6, 0.8, 0];
    quad("acSheet", [A(-1, top - 0.004, zt - 0.004), A(1, top - 0.004, zt - 0.004), F(1), F(-1)], n);
    for (const s of [-1, 1]) {
      m.facets("acSheet", [A(s, top - 0.004, zt - 0.004), F(s), G(s)], [e * dir * 0.4, 0.7, s * 0.6]);
      m.facets("acSheet", [A(s, top - 0.004, zt - 0.004), G(s), A(s, foot, zf - 0.004)], [e * dir * 0.3, 0.3, s]);
      m.facets("acSheet", [A(s, foot, zf - 0.004), G(s), [x(a), 3.6, s * (zf - 0.004)]], [e * dir * 0.3, 0, s]);
      m.facets("acSheet", [G(s), [x(b), 3.6, s * 0.83], [x(a), 3.6, s * (zf - 0.004)]], [e * dir * 0.3, 0, s]);
    }
  }
  for (const s of [-1, 1]) {
    const l = Math.hypot(top - foot, zf - zt), ny = (zf - zt) / l, nz = (top - foot) / l;
    const P = (u: number, t: number, o: number): Vec3 => [x(u), foot + (top - foot) * t + ny * o, s * (zf - (zf - zt) * t + nz * o)];
    const tile = (mat: string, u0: number, u1: number, t0: number, t1: number, o: number): void => quad(mat, [P(u0, t0, o), P(u1, t0, o), P(u1, t1, o), P(u0, t1, o)], [0, ny, s * nz]);
    tile("acGrille", 0.66, 1.7, 0.12, 0.92, 0.004);
    for (let i = 1; i < 9; i++) { const t = 0.12 + i * 0.089; tile("acGrey", 0.66, 1.7, t - 0.022, t + 0.022, 0.008); }
    tile("seamThin", 1.775, 1.787, 0.02, 0.98, 0.004);
    tile("caseDark", 2.3, 2.43, 0.3, 0.78, 0.004);
    tile("acMark", 1.86, 2.2, 0.62, 0.84, 0.004);
    tile("seamThin", 0.52, 2.53, 0.02, 0.045, 0.005);
  }
}

/** Where the van's roof is cut down to an open well for the silencer, and its floor. */
export const WELL = { from: 3.7, to: 5.95, floor: 3.425 };
/** The silencer lying in the van's roof well, and the long flat casings along the crown over the engine. */
export function vanRoof(m: MeshBuilder, X: (u: number) => number): void {
  m.scope("silencer", () => {
    const run = (mat: string, r: number, n: number, u0: number, u1: number): void => { const c = circle(n, r, 0.12, 3.7); m.sweep(mat, "x", c, Math.min(X(u0), X(u1)), c, Math.max(X(u0), X(u1))); };
    run("silencer", 0.25, 12, 4.1, 5.6); run("silencer", 0.1, 6, 3.74, 4.12); run("silencer", 0.1, 6, 5.58, 5.92);
    for (const u of [4.4, 5.3]) { run("caseDark", 0.264, 12, u - 0.03, u + 0.03); blockX(m, "caseDark", X(u - 0.03), X(u + 0.03), 3.428, 3.5, -0.1, 0.34); }
    const to = Math.sign(X(1) - X(0));
    hoop(m, "vanRoofRib", X(WELL.from - 0.03), 0.028, 0.012, to); hoop(m, "vanRoofRib", X(WELL.to + 0.03), 0.028, 0.012, -to);
    blockX(m, "wellDark", X(WELL.from + 0.03), X(WELL.to - 0.03), 3.42, 3.432, -1.36, 1.36);
  });
  m.scope("roof ventilators", () => {
    for (const [a, b, h] of [[1.0, 3.5, 3.975], [6.05, 7.9, 4.03]] as const) { blockX(m, "vanRoofRib", X(a), X(b), 3.8, h, -0.42, 0.42); blockX(m, "slot", X(a + 0.06), X(b - 0.06), h - 0.08, h - 0.03, -0.425, 0.425); }
  });
}
/** A lifting eye on the roof. */
export function eye(m: MeshBuilder, x: number, z: number, y: number): void {
  m.rod("caseDark", [x - 0.06, y - 0.02, z], [x - 0.04, y + 0.07, z], 0.01, 5); m.rod("caseDark", [x - 0.04, y + 0.07, z], [x + 0.04, y + 0.07, z], 0.01, 5); m.rod("caseDark", [x + 0.04, y + 0.07, z], [x + 0.06, y - 0.02, z], 0.01, 5);
}
