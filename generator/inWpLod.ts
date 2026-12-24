// The WP class from afar (inWp.ts): the engine as its boiler and casing in one smooth section, the deep nose with a
// bright point, the swept valance, the cab, cylinders and wheels as plates; the tender as its body, the roof that
// falls to the coal and the bogies. At most 100 triangles a unit (docs/models/lod.md).

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./steamParts.ts";
import { fitParts, lodPolygon, lodSideBox, type LodPart } from "./lodKit.ts";
import { WP, wpPalette, type WpLivery } from "./inWpParts.ts";

const C = WP.cab;
const T = WP.tender;

/** The strips between two rings of points (z, y) at model x X0 and X1. */
function strips(m: MeshBuilder, mat: (k: number) => string, a: Pt[], X0: number, b: Pt[], X1: number, cy: number, lean: number, closed: boolean): void {
  const n = a.length;
  for (let k = 0; k < (closed ? n : n - 1); k++) {
    const j = (k + 1) % n;
    const pts: Vec3[] = [[X0, a[k]![1], a[k]![0]], [X1, b[k]![1], b[k]![0]], [X1, b[j]![1], b[j]![0]], [X0, a[j]![1], a[j]![0]]];
    lodPolygon(m, mat(k), pts, [lean, (a[k]![1] + a[j]![1]) / 2 - cy, (a[k]![0] + a[j]![0]) / 2]);
  }
}

function plates(m: MeshBuilder, mat: string, pts: Pt[], half: number): void {
  for (const s of [1, -1]) lodPolygon(m, mat, pts.map(([x, y]): Vec3 => [x, y, s * half]), [0, 0, s]);
}

function engineParts(): LodPart[] {
  const X = (x: number): number => WP.end / 2 - x;
  const D = WP.board, B = WP.boiler;
  // from the board up over the casing and down again
  const section: Pt[] = [[0.78, 2.15], [1.15, 2.9], [0.98, 3.75], [0.4, 4.31], [-0.4, 4.31], [-0.98, 3.75], [-1.15, 2.9], [-0.78, 2.15]];
  const mid = section.map(([z, y]): Pt => [z * 0.72, B.y + (y - B.y) * 0.72]);
  const roof: Pt[] = [[C.half, C.eaves], [0.9, 4.1], [-0.9, 4.1], [-C.half, C.eaves]];
  return [
    { draw: (m) => m.scope("boiler", () => strips(m, () => "jacket", section, X(B.ring), section, X(C.nose), B.y, 0, false)) },
    { draw: (m) => m.scope("nose", () => {
      strips(m, () => "jacket", section, X(B.ring), mid, X(1.2), B.y, 0.8, false);
      // the star's rays and the lamp in the point
      for (let k = 0; k < mid.length; k++) {
        const [a, b] = [mid[k]!, mid[(k + 1) % mid.length]!];
        lodPolygon(m, k % 2 === 1 ? "chrome" : "jacket", [[X(1.2), a[1], a[0]], [X(1.2), b[1], b[0]], [X(0.84), B.y, 0]], [1, (a[1] + b[1]) / 2 - B.y, (a[0] + b[0]) / 2]);
      }
    }) },
    { draw: (m) => m.scope("chimney", () => lodSideBox(m, "crown", [[X(3.05), 4.3], [X(2.4), 4.3], [X(2.36), 4.63], [X(3.09), 4.63]], -0.33, 0.33)), optional: 60 },
    { draw: (m) => m.scope("cab", () => {
      plates(m, "paint", [[X(C.x0 + 0.1), C.foot], [X(C.x1), C.foot], [X(C.x1), C.eaves], [X(C.x0), C.eaves]], C.half);
      strips(m, () => "casing", roof, X(C.nose), roof, X(C.x1), 3, 0, false);
      lodPolygon(m, "smokebox", [[X(C.x1), C.foot, C.half], ...roof.map(([z, y]): Vec3 => [X(C.x1), y, z]), [X(C.x1), C.foot, -C.half]], [-1, 0, 0]);
      for (const s of [1, -1]) lodPolygon(m, "smokebox", [[X(C.nose), D.y, s * C.noseZ], [X(C.x0), D.y, s * C.half], [X(C.x0), C.eaves, s * C.half], [X(C.nose), 4.0, s * C.noseZ]], [1, 0, s * 0.5]);
    }) },
    { draw: (m) => m.scope("cab windows", () => plates(m, "dark", [[X(12.88), 2.62], [X(12.02), 2.62], [X(12.02), 3.4], [X(12.88), 3.4]], C.half + 0.01)), optional: 30 },
    { draw: (m) => m.scope("running board", () => {
      lodPolygon(m, "smokebox", [[X(1.8), D.y, D.z], [X(C.x0), D.y, D.z], [X(C.x0), D.y, -D.z], [X(1.8), D.y, -D.z]], [0, 1, 0]);
      plates(m, "edge", [[X(D.x1), D.foot], [X(2.2), D.foot], [X(1.8), D.y], [X(D.x1), D.y]], D.z);
      // the valance's fall to the beam
      plates(m, "trim", [[X(2.2), D.foot], [X(1.0), 1.0], [X(0.72), 1.0], [X(1.6), D.y]], D.z);
      lodPolygon(m, "smokebox", [[X(1.8), D.y, 1.45], [X(1.8), D.y, -1.45], [X(0.8), 1.38, -1.45], [X(0.8), 1.38, 1.45]], [1, 1, 0]);
    }) },
    { draw: (m) => m.scope("buffer beam", () => lodSideBox(m, "beam", [[X(0.78), 0.87], [X(0.62), 0.87], [X(0.62), 1.37], [X(0.78), 1.37]], -1.47, 1.47, false)), optional: 70 },
    { draw: (m) => m.scope("frames", () => plates(m, "frame", [[X(13.3), 0.6], [X(0.9), 0.6], [X(2.4), 2.2], [X(13.3), 2.2]], 0.66)) },
    { draw: (m) => m.scope("cylinders", () => {
      plates(m, "clad", [[X(3.5), 0.52], [X(2.44), 0.52], [X(2.44), 1.88], [X(3.5), 1.88]], 1.47);
      lodPolygon(m, "smokebox", [[X(2.44), 0.52, 1.47], [X(2.44), 0.52, -1.47], [X(2.44), 1.88, -1.47], [X(2.44), 1.88, 1.47]], [1, 0, 0]);
    }), optional: 80 },
    { draw: (m) => m.scope("running gear", () => {
      const wheels = (x0: number, x1: number, d: number): void => plates(m, "wheel", [[X(x1 + d * 0.25), 0], [X(x0 - d * 0.25), 0], [X(x0 - d * 0.42), d * 0.95], [X(x1 + d * 0.42), d * 0.95]], 0.8);
      wheels(WP.lead[0]!, WP.lead[1]!, WP.leadD);
      wheels(WP.coupled[0]!, WP.coupled[2]!, WP.driverD);
      plates(m, "wheel", [[X(12.5), 0], [X(11.5), 0], [X(11.5), 1.09], [X(12.5), 1.09]], 0.8);
    }) },
  ];
}

function tenderParts(l: WpLivery): LodPart[] {
  const X = (x: number): number => WP.tenderEnd / 2 - x;
  const rise: Pt[] = [[T.half, C.eaves], [0.9, 4.1], [-0.9, 4.1], [-T.half, C.eaves]];
  const low: Pt[] = [[T.half, T.top], [0.9, T.top + 0.1], [-0.9, T.top + 0.1], [-T.half, T.top]];
  const heap: Pt[] = [[T.half - 0.05, 3.45], [0.5, 3.88], [-0.5, 3.88], [-T.half + 0.05, 3.45]];
  const foot: Pt[] = [[T.half - 0.05, 3.42], [0.5, 3.5], [-0.5, 3.5], [-T.half + 0.05, 3.42]];
  return [
    { draw: (m) => m.scope("tender body", () => {
      plates(m, "paint", [[X(T.x1), T.foot], [X(T.x0), T.foot], [X(T.x0), C.eaves], [X(8), T.top], [X(8.6), T.low], [X(T.x1), T.low]], T.half);
      lodPolygon(m, "paint", [[X(T.x1), T.foot, T.half], [X(T.x1), T.low, T.half], [X(T.x1), T.low, -T.half], [X(T.x1), T.foot, -T.half]], [-1, 0, 0]);
      lodPolygon(m, "paint", [[X(8.6), T.low, T.half], [X(8.6), T.low, -T.half], [X(T.x1), T.low, -T.half], [X(T.x1), T.low, T.half]], [0, 1, 0]);
      lodPolygon(m, "paint", [[X(8.6), T.low, T.half], [X(8.6), T.low, -T.half], [X(7.7), 3.5, -T.half], [X(7.7), 3.5, T.half]], [-0.3, 1, 0]);
      lodPolygon(m, "smokebox", [[X(T.x0), T.foot, T.half], [X(T.x0), C.eaves, T.half], ...rise.slice(1, 3).map(([z, y]): Vec3 => [X(T.x0), y, z]), [X(T.x0), C.eaves, -T.half], [X(T.x0), T.foot, -T.half]], [1, 0, 0]);
    }) },
    { draw: (m) => m.scope("tender roof", () => {
      strips(m, () => "casing", rise, X(T.x0), rise, X(1.7), 3, 0, false);
      strips(m, () => "casing", rise, X(1.7), low, X(3.4), 3, -0.3, false);
    }) },
    { draw: (m) => m.scope("coal", () => {
      strips(m, () => "coal", foot, X(3.4), heap, X(5.6), 3, 0.3, false);
      strips(m, () => "coal", heap, X(5.6), foot, X(7.8), 3, -0.3, false);
    }) },
    { draw: (m) => m.scope("lining", () => plates(m, "lining", l.prototype ? [[X(6.8), 2.24], [X(0.45), 2.24], [X(0.45), 2.35], [X(6.8), 2.35]] : [[X(8.9), 1.39], [X(1.3), 1.39], [X(1.3), 1.48], [X(8.9), 1.48]], T.half + 0.01)), optional: 40 },
    { draw: (m) => m.scope("tender frame", () => {
      plates(m, "frame", [[X(9.23), 1.06], [X(0.32), 1.06], [X(0.32), T.foot], [X(9.23), T.foot]], 1.44);
      lodPolygon(m, "beam", [[X(9.24), 0.87, 1.47], [X(9.24), 1.37, 1.47], [X(9.24), 1.37, -1.47], [X(9.24), 0.87, -1.47]], [-1, 0, 0]);
    }) },
    { draw: (m) => m.scope("tender bogies", () => {
      for (const k of [0, 2]) {
        const [a, b] = [T.axles[k]!, T.axles[k + 1]!];
        plates(m, "frame", [[X(b + 0.3), 0], [X(a - 0.3), 0], [X(a - 0.5), 0.9], [X(b + 0.5), 0.9]], 1.02);
        lodPolygon(m, "frame", [[X(b + 0.3), 0, 1.02], [X(b + 0.5), 0.9, 1.02], [X(b + 0.5), 0.9, -1.02], [X(b + 0.3), 0, -1.02]], [-1, 0, 0]);
      }
    }) },
  ];
}

export function wpLod(unit: string, l: WpLivery): MeshBuilder {
  return fitParts(wpPalette(l), unit === "tender" ? tenderParts(l) : engineParts(), 100);
}
