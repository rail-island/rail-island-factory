// What stands on the HXD2's (cnHxd2.ts) roof, in one section's own frame: the pantograph on its
// tall insulators, the high voltage line with its posts, the coil and the breaker, the two big
// cooler outlets with their slanted grilles, the low wedges before and behind them, the box and the
// guard frame toward the inner end.
//
// The lengths `d` (metres behind the coupler face) and heights come from photographs of both sides
// through fitted cameras (cnHxd2Gear.ts). The outlets are staggered: the right one 7.7 - 9.45, the
// left one 9.5 - 11.2, each grille leaning from the roof's edge to 4.62 m, 0.6 m from the middle; the
// low wedge stands before the left outlet (6.62 - 7.45) and behind the right one (11.6 - 12.5).

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { rect, singleArm, surfaceDecal, surfacePanel, type Place } from "./czElectricKit.ts";
import { at, bx, rd } from "./cnHxd2Gear.ts";

/** The roof's level. */
export const HXD2_ROOF = 3.89;
/** The outlets (d), and the side each one's grille faces (+1 right). */
export const HXD2_OUTLETS: ReadonlyArray<readonly [number, readonly [number, number]]> = [[1, [7.7, 9.45]], [-1, [9.5, 11.2]]];
const R0 = HXD2_ROOF - 0.01;
/** An outlet's end wall (|z|, y): the grille's slope outside, the back rounding down to the middle. */
const OUTLET: Ring = [[1.1, R0], [0.6, 4.62], [0.49, 4.66], [0.36, 4.61], [0.24, 4.44], [0.16, 4.18], [0.13, R0]];

/** A ribbed post insulator from the roof up to y1. */
function post(m: MeshBuilder, d: number, z: number, y1: number, r = 0.09, sheds = 4): void {
  const x = at(d);
  m.prism("insulator", ngon(5, r * 0.55, 0, x, z), R0, y1, false);
  const p = (y1 - R0 - 0.06) / sheds;
  for (let i = 0; i < sheds; i++) {
    const y = R0 + 0.05 + i * p, a = ngon(6, r, Math.PI / 8, x, z);
    m.loft("insulator", a, y, ngon(6, r * 0.62, Math.PI / 8, x, z), y + p * 0.6);
    m.cap("insulator", a, y, false);
  }
  const cap = ngon(5, r * 0.7, 0, x, z);
  m.prism("hvMetal", cap, y1 - 0.01, y1 + 0.035);
  m.cap("hvMetal", cap, y1 - 0.01, false);
}

/** One outlet on side s over the span [d0, d1]: the dark hood, the grille's frame, its bars and louvres. */
function outlet(m: MeshBuilder, s: number, d0: number, d1: number): void {
  const ring = OUTLET.map(([z, y]): [number, number] => [s * z, y]);
  m.sweep("outlet", "x", ring, at(d1), ring, at(d0));
  // on the slope: u = local x, v = 0 at the roof's edge to 1 at the top
  const n: Vec3 = [0, 0.56, s * 0.83];
  const pl: Place = (x, v, d) => [x, R0 + v * (4.62 - R0) + d * 0.56, s * (1.1 - v * 0.5 + d * 0.83)];
  const [a, b] = [at(d1) + 0.03, at(d0) - 0.03];
  m.scope("grille", () => {
    surfacePanel(m, "grille", pl, n, rect(a, 0.05, b, 0.98), -0.01, 0.012);
    const w = (b - a - 0.05) / 4;
    const lo: Ring[] = [], bars: Ring[] = [];
    for (let i = 0; i < 4; i++)
      for (const [v0, v1] of [[0.1, 0.5], [0.55, 0.94]] as const)
        for (let k = 0; k < 6; k++) { const v = v0 + ((v1 - v0) * (k + 0.2)) / 6; lo.push(rect(a + 0.05 + i * w, v, a + i * w + w, v + 0.028)); }
    surfaceDecal(m, "grilleSlat", pl, n, lo, 0.015);
    bars.push(rect(a, 0.05, b, 0.09), rect(a, 0.95, b, 0.98), rect(a, 0.51, b, 0.54));
    for (let i = 0; i <= 4; i++) { const u = a + i * w, t = i === 2 ? 0.07 : 0.045; for (const [v0, v1] of [[0.09, 0.51], [0.54, 0.95]] as const) bars.push(rect(u, v0, u + t, v1)); }
    surfaceDecal(m, "grilleBar", pl, n, bars, 0.02);
  });
}

/** A low wedge on side s: its slope faces out. */
function wedge(m: MeshBuilder, s: number, d0: number, d1: number, h: number): void {
  const q: Ring = [[s * 1.1, R0], [s * 0.74, R0 + h], [s * 0.66, R0 + h], [s * 0.6, R0]];
  m.sweep("outlet", "x", q, at(d1), q, at(d0));
  const n: Vec3 = [0, 0.7, s * 0.7];
  const pl: Place = (x, v, d) => [x, R0 + v * h + d * 0.7, s * (1.1 - v * 0.36 + d * 0.7)];
  surfacePanel(m, "wedgeFace", pl, n, rect(at(d1) + 0.02, 0.04, at(d0) - 0.02, 0.97), -0.01, 0.01);
}

/** The high voltage line from the pantograph over its posts to the inner end. */
function line(m: MeshBuilder): void {
  const bus = (pts: readonly Vec3[], r = 0.02): void => { for (let i = 1; i < pts.length; i++) rd(m, "hvLine", pts[i - 1]!, pts[i]!, r, 5); };
  m.scope("coil", () => {
    // the ribbed drum behind the pantograph
    for (let i = 0; i < 5; i++) {
      const y = R0 + 0.06 + i * 0.09, r = ngon(10, 0.28, 0, at(7.12), -0.2);
      m.prism("insulator", r, y, y + 0.055);
      m.cap("insulator", r, y, false);
    }
    m.prism("hvMetal", ngon(10, 0.22, 0, at(7.12), -0.2), R0, 4.44);
  });
  m.scope("posts", () => {
    post(m, 6.55, 0.32, 4.4, 0.1);
    post(m, 8.45, -0.12, 4.58);
    post(m, 9.1, -0.22, 4.56, 0.12, 5);
    post(m, 10.85, 0.72, 4.56, 0.11, 5);
    for (const d of [12.2, 12.62, 13.05]) post(m, d, -0.35, 4.46);
    for (const d of [15.35, 15.7, 16.2]) post(m, d, -0.35, 4.44);
    post(m, 17.55, -0.35, 4.44);
    post(m, 18.4, 0.1, 4.44, 0.1);
  });
  m.scope("breaker", () => {
    // the breaker's drum on the posts by the inner end
    const b = ngon(8, 0.09, 0, -0.35, 4.56);
    m.sweep("hvLine", "x", b, at(18.25), b, at(17.45));
    post(m, 18.05, -0.35, 4.46, 0.17, 5);
  });
  m.scope("line", () => {
    bus([[5.85, 4.42, -0.2], [6.55, 4.44, 0.32], [7.12, 4.46, -0.2], [7.7, 4.62, -0.02], [8.45, 4.62, -0.12], [9.1, 4.6, -0.22], [9.5, 4.64, 0.0], [10.85, 4.6, 0.72]]);
    bus([[9.5, 4.64, 0.0], [11.5, 4.62, 0.0], [12.2, 4.5, -0.35], [13.05, 4.5, -0.35], [15.35, 4.48, -0.35], [16.2, 4.48, -0.35], [17.5, 4.5, -0.35]]);
    bus([[18.2, 4.55, -0.35], [18.4, 4.48, 0.1], [18.9, 4.44, 0.1]]);
    // the disconnector's switch arms
    bus([[12.2, 4.5, -0.35], [12.45, 4.66, -0.1], [12.62, 4.5, -0.35]], 0.026);
    bus([[15.35, 4.48, -0.35], [15.2, 4.62, 0.05], [15.7, 4.48, -0.35]], 0.026);
  });
}

/** The box with its louvred front half and the guard frame before it, on the right toward the inner end. */
function innerBox(m: MeshBuilder): void {
  bx(m, "boxBeige", 16.05, 17.7, R0, 4.29, 0.12, 0.98);
  bx(m, "outlet", 16.02, 17.73, 4.29, 4.32, 0.09, 1.01);
  m.scope("louvres", () => {
    const pl: Place = (x, y, d) => [x, y, 0.98 + d];
    surfaceDecal(m, "grille", pl, [0, 0, 1], [rect(at(16.85), 3.93, at(16.12), 4.25)], 0.003);
    surfaceDecal(m, "boxBeige", pl, [0, 0, 1], [0, 1, 2, 3].map((k) => rect(at(16.83), 3.96 + k * 0.075, at(16.14), 3.99 + k * 0.075)), 0.007);
  });
  m.scope("guard frame", () => {
    const z = 0.55, y = 4.56;
    rd(m, "hvMetal", [13.75, y, z], [15.65, y, z], 0.018, 5);
    rd(m, "hvMetal", [13.75, 4.0, z], [15.65, 4.0, z], 0.014, 5);
    for (const d of [13.75, 14.4, 15.05, 15.65]) rd(m, "hvMetal", [d, R0, z], [d, y, z], 0.018, 5);
    rd(m, "hvMetal", [14.4, 4.4, z], [15.0, 4.12, z], 0.03, 5);
  });
}

/** The cab hood's aerials. */
function aerials(m: MeshBuilder): void {
  for (const [d, z] of [[2.45, 0.35], [2.9, -0.4]] as const) {
    m.prism("grille", ngon(6, 0.03, 0, at(d), z), 4.33, 4.47);
    bx(m, "grille", d - 0.2, d + 0.2, 4.47, 4.485, z - 0.012, z + 0.012);
  }
}

export function hxd2Roof(m: MeshBuilder, raised: boolean): void {
  m.scope("aerials", () => aerials(m));
  m.scope("outlets", () => {
    for (const [s, [a, b]] of HXD2_OUTLETS) m.scope(s > 0 ? "right outlet" : "left outlet", () => outlet(m, s, a, b));
    m.scope("left wedge", () => wedge(m, -1, 6.62, 7.45, 0.38));
    m.scope("right wedge", () => wedge(m, 1, 11.6, 12.5, 0.3));
  });
  m.scope("pantograph", () => {
    // the hinge toward the cab, the knee toward the inner end; its long upper arm carries the head over the hood
    const xc = at(5.2), y = 4.3;
    singleArm(m, { xc, roofY: HXD2_ROOF, baseY: y, h: 1, raised, armMat: "panArm", lower: 1.6, upper: 2.0, ownInsulators: true });
    m.scope("insulators", () => { for (const dx of [-0.5, 0.5]) for (const z of [-0.45, 0.45]) post(m, 5.2 - dx, z, y - 0.045, 0.1, 4); });
    // the lifting drive and its air pipe up from the roof
    const drum = ngon(10, 0.13, 0, xc - 0.35, y + 0.2);
    m.sweep("outlet", "z", drum, -0.24, drum, 0.24);
    for (const z of [0.7, 0.85]) for (const [a, b] of [[[4.1, R0, z], [4.25, 4.2, z]], [[4.25, 4.2, z], [4.75, 4.38, 0.42]]] as const) m.rod("hvMetal", [at(a[0]), a[1], a[2]], [at(b[0]), b[1], b[2]], 0.02, 5);
  });
  m.scope("high voltage line", () => line(m));
  m.scope("inner box", () => innerBox(m));
}

