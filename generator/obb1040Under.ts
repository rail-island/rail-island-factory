// What the OBB 1040 (obb1040.ts) stands on, measured on the same photographs
// (assets/obb-1040/SOURCES.md, "Measurements"): a shallow grey sill under the body,
// rising to a slim beam round each end; under it the two bogies' open plate frames,
// meeting in the middle, with round holes between the axles and, at every axle, a
// leaf spring over a big round axle box between two coil springs, and a ledge along
// the foot under which the lower third of four even wheels shows; and the deep
// headstock ahead of the end beam, with its slotted plate, round buffers, striped
// corners and yellow shunter's poles. (On the real one the headstocks belong to the
// bogies; here they stay with the body, so the buffers keep their place on a curve.)

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { coil } from "./cd163.ts";
import { rect, roundRect, surfaceDecal, sweepZ, type Place } from "./czElectricKit.ts";
import { block, side } from "./vehicleParts.ts";
import { DOOR, RAILS, ROOM_FOOT } from "./obb1040Body.ts";

export const BUFFERS = 12.92 / 2, PIVOT = 2.975, HALF_BASE = 1.55, WHEEL_R = 0.65;
/** The headstock's plate, the sill's half width and its lower edge between the doors. */
const BEAM = 6.05, SILL = 1.4, SILL_Y = 1.2;
/** The bogie's plates: their ledge and top, the inner sheet and the outer plate across. */
export const FRAME = { y: [0.43, 1.16], z: [0.98, 1.14], x: [0.07, 5.25] } as const;

const along = (e: number, a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
const turned = (e: number, q: ReadonlyArray<readonly [number, number]>): Ring => { const r = q.map(([x, y]): [number, number] => [e * x, y]); return e > 0 ? r : r.reverse(); };

function sill(m: MeshBuilder): void {
  // the body's floor beam, its lower edge rising from the doors to the ends
  m.scope("beam", () => {
    sweepZ(m, "sill", rect(-4.35, SILL_Y, 4.35, ROOM_FOOT + 0.03), [-SILL, SILL]);
    for (const e of [1, -1]) sweepZ(m, "sill", turned(e, [[4.35, SILL_Y], [5.32, 1.46], [5.32, 1.606], [4.35, 1.606]]), [-SILL + 0.004, SILL - 0.004]);
  });
  m.scope("flange", () => {
    for (const s of [-1, 1]) {
      block(m, "sillLight", -4.35, 4.35, SILL_Y - 0.012, SILL_Y + 0.012, ...side(s, SILL - 0.03, SILL + 0.045));
      for (const e of [1, -1]) sweepZ(m, "sillLight", turned(e, [[4.35, SILL_Y - 0.012], [5.32, 1.448], [5.32, 1.472], [4.35, SILL_Y + 0.012]]), side(s, SILL - 0.03, SILL + 0.045));
    }
  });
  // the end beam under the nose, following its V
  for (const e of [1, -1]) m.scope(e > 0 ? "front beam" : "rear beam", () => {
    const h: Array<[number, number]> = [[5.3, 1.38], [5.5, 1.36], [5.64, 1.27], [5.81, 0]];
    const ring: Ring = [...h, ...[...h].slice(0, 3).reverse().map(([x, z]): [number, number] => [x, -z])].map(([x, z]): [number, number] => [e * x, e * z]);
    m.prism("sill", ring, 1.455, 1.61);
    m.cap("sillDark", ring, 1.455, false);
  });
  m.scope("sill fittings", () => {
    for (const s of [-1, 1]) {
      for (const e of [-1, 1]) for (const x of [3.04]) block(m, "sillLight", e * x - 0.02, e * x + 0.02, SILL_Y, ROOM_FOOT - 0.01, ...side(s, SILL - 0.01, SILL + 0.035));
      // the cable run with its socket box on one side, two air reservoirs on the other
      const X = (x: number): number => s * x;
      if (s > 0) {
        m.rod("sillLight", [X(-1.75), 1.45, 1.44], [X(0.45), 1.45, 1.44], 0.028, 5);
        m.rod("sillLight", [X(0.45), 1.45, 1.44], [X(0.62), 1.4, 1.44], 0.028, 5, false);
        m.rod("sillLight", [X(0.62), 1.4, 1.44], [X(2.05), 1.41, 1.44], 0.024, 5);
        block(m, "steelGrey", 1.24, 1.52, 1.34, 1.5, 1.39, 1.5);
        for (const x of [1.32, 1.44]) sweepZ(m, "sillDark", ngon(8, 0.034, 0, x, 1.42), [1.495, 1.506]);
      } else
        for (const x of [0.9, 1.72]) {
          m.rod("sillLight", [x, 1.42, -1.43], [x + 0.74, 1.42, -1.43], 0.095, 10);
          for (const d of [0.14, 0.6]) block(m, "sill", x + d - 0.015, x + d + 0.015, 1.32, 1.53, -1.532, -1.39);
        }
    }
  });
  // steps under each door, hung from the sill
  m.scope("steps", () => {
    for (const s of [-1, 1]) for (const e of [-1, 1]) {
      const z = side(s, 1.4, 1.455), P = (x: number, y: number): Vec3 => [e * x, y, s * 1.45];
      const [a, b] = [DOOR.x[0] + 0.03, 4.25];
      block(m, "sillLight", ...along(e, a - 0.012, a + 0.02), 0.46, 1.38, ...z);
      block(m, "sillLight", ...along(e, b - 0.016, b + 0.016), 0.46, 0.95, ...z);
      m.rod("sillLight", P(RAILS[1], 1.37), P(b, 0.94), 0.017, 5);
      for (const [y, x1] of [[1.36, RAILS[1]], [0.93, b], [0.47, b]] as const) block(m, "steelGrey", ...along(e, a, x1), y - 0.014, y + 0.014, ...side(s, 1.29, 1.5));
    }
  });
}

/** One headstock: the slotted plate, its deck and side boxes, buffers, coupling, hoses, striped corners, poles. */
function headstock(m: MeshBuilder, e: number): void {
  const bx = (mat: string, q: Ring, a: number, b: number): void => { const [u, v] = along(e, a, b); m.sweep(mat, "x", q, u, q, v); };
  const open = (mat: string, q: Ring, a: number, b: number): void => { const [u, v] = along(e, a, b); m.sweep(mat, "x", q, u, q, v, false); };
  const at: Place = (z, y, d) => [e * (BEAM + d), y, z], n: Vec3 = [e, 0, 0];
  m.scope("plate", () => {
    bx("beam", rect(-1.0, 0.14, 1.0, 0.42), BEAM - 0.04, BEAM);
    bx("beam", [[-1.34, 0.5], [-1.0, 0.42], [1.0, 0.42], [1.34, 0.5], [1.34, 1.18], [-1.34, 1.18]], BEAM - 0.04, BEAM);
    surfaceDecal(m, "sillDark", at, n, [roundRect(-0.39, 0.39, 0.52, 0.81, 0.145, 4), ...[-1, 1].map((s) => roundRect(s * 0.335 - 0.21, s * 0.335 + 0.21, 0.28, 0.4, 0.06, 3)), ...[-1, 1].map((s) => rect(s * 1.15 - 0.1, 0.5, s * 1.15 + 0.1, 0.82))], 0.004);
    for (const s of [-1, 1]) {
      bx("sillLight", rect(s * 0.655 - 0.03, 0.2, s * 0.655 + 0.03, 1.12), BEAM, BEAM + 0.025);
      bx("beamRust", rect(s * 0.69 - 0.085, 0.13, s * 0.69 + 0.085, 0.32), BEAM + 0.002, BEAM + 0.036);
      surfaceDecal(m, "sillDark", at, n, [-0.045, 0.045].flatMap((z) => [0.18, 0.27].map((y) => ngon(4, 0.02, 0, s * 0.69 + z, y))), 0.04);
    }
  });
  m.scope("deck", () => {
    // from the plate's top back up under the end beam, with the raised cover in its middle
    sweepZ(m, "beam", turned(e, [[5.05, 1.1], [BEAM - 0.02, 1.1], [BEAM - 0.02, 1.185], [5.05, 1.4]]), [-0.975, 0.975]);
    sweepZ(m, "sillLight", turned(e, [[5.2, 1.36], [BEAM - 0.06, 1.17], [BEAM - 0.06, 1.215], [5.2, 1.4]]), [-0.42, 0.42]);
  });
  m.scope("side boxes", () => {
    for (const s of [-1, 1]) {
      // the cheek behind the plate, the ledge along its foot, the box and valve on it
      block(m, "beam", ...along(e, 5.22, BEAM - 0.03), 0.4, 1.12, ...side(s, 0.9, 0.995));
      block(m, "sillLight", ...along(e, 5.16, BEAM - 0.03), 0.455, 0.49, ...side(s, 0.98, 1.49));
      block(m, "steelGrey", ...along(e, 5.47, 5.9), 0.49, 0.84, ...side(s, 0.98, 1.34));
      block(m, "beam", ...along(e, 5.38, 5.52), 0.86, 0.98, ...side(s, 0.99, 1.2));
      sweepZ(m, "beam", turned(e, [[5.22, 1.02], [5.62, 0.98], [5.9, 0.84], [5.9, 0.9], [5.62, 1.12], [5.22, 1.14]]), side(s, 0.985, 1.08));
    }
  });
  m.scope("striped corners", () => {
    for (const s of [-1, 1]) {
      const [z0, z1] = side(s, 1.34, 1.53);
      const q: Ring = s > 0 ? [[1.34, 0.42], [1.53, 0.52], [1.53, 1.18], [1.34, 1.18]] : [[-1.53, 0.52], [-1.34, 0.42], [-1.34, 1.18], [-1.53, 1.18]];
      bx("hazard", q, BEAM - 0.04, BEAM);
      const bars: Ring[] = [];
      for (let y = 0.56; y < 1.16; y += 0.105) bars.push(s > 0 ? [[z0, y - 0.03], [z1, y + 0.01], [z1, y + 0.055], [z0, y + 0.015]] : [[z0, y + 0.01], [z1, y - 0.03], [z1, y + 0.015], [z0, y + 0.055]]);
      surfaceDecal(m, "sill", at, n, bars, 0.004);
      m.rod("hazard", [e * (BEAM - 0.055), 0.5, s * 1.512], [e * (BEAM - 0.055), 2.05, s * 1.512], 0.0165, 6);
          }
  });
  m.scope("buffers", () => {
    for (const s of [-1, 1]) m.scope(s > 0 ? "right" : "left", () => {
      const z = s * 0.875, y = 1.03;
      bx("beam", rect(z - 0.17, y - 0.17, z + 0.17, y + 0.15), BEAM, BEAM + 0.03);
      bx("beam", ngon(12, 0.13, 0, z, y), BEAM + 0.03, BUFFERS - 0.15);
      open("steelGrey", ngon(8, 0.085, 0, z, y), BUFFERS - 0.15, BUFFERS - 0.04);
      m.scope("head", () => {
        const r0 = ngon(18, 0.225, 0, z, y), r1 = ngon(18, 0.15, 0, z, y);
        open("bufferHead", r0, BUFFERS - 0.045, BUFFERS - 0.018);
        if (e > 0) m.sweep("bufferHead", "x", r0, BUFFERS - 0.018, r1, BUFFERS, false);
        else m.sweep("bufferHead", "x", r1, -BUFFERS, r0, 0.018 - BUFFERS, false);
        const disc = (r: Ring, x: number, dir: number): void => surfaceDecal(m, "bufferHead", (u, v, d) => [e * x + d, v, u], [dir, 0, 0], [r], 0);
        disc(r1, BUFFERS, e);
        disc(r0, BUFFERS - 0.045, -e);
      });
    });
  });
  m.scope("coupling", () => {
    const P = (d: number, y: number, z: number): Vec3 => [e * (BEAM + d), y, z];
    bx("beamRust", rect(-0.17, 0.98, 0.17, 1.12), BEAM, BEAM + 0.03);
    bx("couplingDark", rect(-0.03, 1.0, 0.03, 1.1), BEAM + 0.02, BEAM + 0.26);
    bx("couplingDark", rect(-0.035, 1.03, 0.035, 1.18), BEAM + 0.22, BEAM + 0.29);
    for (const z of [-0.06, 0.06]) m.rod("couplingDark", P(0.24, 1.07, z), P(0.2, 0.75, z), 0.02, 6);
    bx("couplingDark", rect(-0.1, 0.7, 0.1, 0.77), BEAM + 0.16, BEAM + 0.24);
    m.rod("couplingDark", P(0.2, 0.72, 0), P(0.16, 0.46, 0), 0.017, 5);
  });
  m.scope("hoses", () => {
    for (const [z, dz] of [[-0.5, 0.02], [0.5, -0.03]] as const) {
      const pts: Vec3[] = [[0.0, 0.92, z], [0.09, 0.9, z], [0.15, 0.72, z + dz], [0.13, 0.5, z + dz], [0.05, 0.38, z + 1.5 * dz]].map(([d, y, w]): Vec3 => [e * (BEAM + d!), y!, w!]);
      for (let k = 1; k < pts.length; k++) m.rod(k === 1 ? "steelGrey" : "couplingDark", pts[k - 1]!, pts[k]!, k === 1 ? 0.03 : 0.022, 4, k === pts.length - 1);
    }
  });
}

/** One bogie, e the end it stands under: its plates run from the middle gap to the headstock. */
function bogie(m: MeshBuilder, e: number): void {
  const N = 20, ay = WHEEL_R * Math.cos(Math.PI / N), xc = e * PIVOT;
  for (const d of [-HALF_BASE, HALF_BASE])
    m.scope("wheelset", () => {
      const x = Number((xc + d).toFixed(3));
      const axle = ngon(6, 0.09, 0, x, ay);
      m.sweep("steel", "z", axle, -1.0, axle, 1.0, false);
      for (const s of [-1, 1]) {
        sweepZ(m, "steel", ngon(N, WHEEL_R, Math.PI / N, x, ay), side(s, 0.665, 0.8));
        surfaceDecal(m, "wheel", (u, v, k) => [u, v, s * (0.8 + k)], [0, 0, s], [ngon(16, WHEEL_R * 0.86, 0, x, ay)], 0.006);
        m.scope("axle box", () => {
          sweepZ(m, "bogieGrey", ngon(14, 0.262, 0, x, ay), side(s, 0.99, 1.33));
          surfaceDecal(m, "boxLid", (u, v, k) => [u, v, s * (1.33 + k)], [0, 0, s], [ngon(14, 0.236, 0, x, ay)], 0.004);
          surfaceDecal(m, "sillDark", (u, v, k) => [u, v, s * (1.334 + k)], [0, 0, s], Array.from({ length: 6 }, (_, i) => { const a = (Math.PI * (2 * i + 1)) / 6; return ngon(4, 0.016, 0, x + 0.195 * Math.cos(a), ay + 0.195 * Math.sin(a)); }), 0.004);
        });
        m.scope("springs", () => {
          // the leaf spring sagging over the box, hung at both ends on the coil springs
          for (const [w, y0, y1] of [[0.63, 1.035, 1.115], [0.4, 0.935, 1.035]] as const)
            sweepZ(m, "leaf", [[x - w * 0.8, y0], [x + w * 0.8, y0], [x + w, y1], [x - w, y1]], side(s, 1.15, 1.27));
          for (const k of [-1, 1]) {
            const [u, z] = [x + k * 0.585, s * 1.235];
            coil(m, "spring", u, z, 0.485, 0.845, 0.09, 3, 5);
            m.prism("springCap", ngon(6, 0.105, 0, u, z), 0.845, 0.965);
            m.cap("springCap", ngon(6, 0.105, 0, u, z), 0.845, false);
            m.prism("springCap", ngon(4, 0.028, 0, u, z), 0.965, 1.15, false);
            // the seat it stands on
            m.cap("springCap", ngon(6, 0.105, 0, u, z), 0.488, false);
          }
        });
      }
    });
  m.scope("frame", () => {
    const [f0, f1] = FRAME.x, [y0, y1] = FRAME.y;
    for (const s of [-1, 1]) {
      const at: Place = (x, y, d) => [x, y, s * (FRAME.z[1] + d)], n: Vec3 = [0, 0, s];
      // the inner sheet closes the bays round the axles in shadow; the outer plate stands between them
      block(m, "bogieDark", ...along(e, f0 + 0.01, f1 - 0.01), y0 - 0.005, y1 - 0.01, ...side(s, 0.94, FRAME.z[0]));
      m.scope("plates", () => {
        for (const [a, b] of [[f0, 0.72], [2.13, 3.82], [5.2, f1]] as const) block(m, "bogieGrey", ...along(e, a, b), y0, y1, ...side(s, 0.97, FRAME.z[1]));
        // the bays' low aprons beside the boxes
        for (const x of [PIVOT - HALF_BASE, PIVOT + HALF_BASE]) block(m, "bogieGrey", ...along(e, x - 0.72, x + 0.72), y0, 0.6, ...side(s, 0.97, 1.09));
      });
      m.scope("ledge", () => block(m, "sillLight", ...along(e, f0 - 0.005, f1 + 0.005), y0 - 0.02, y0 + 0.012, ...side(s, 0.92, 1.3)));
      m.scope("holes", () => surfaceDecal(m, "sillDark", at, n, [[2.4, 0.97, 0.14], [2.97, 0.9, 0.17], [3.54, 0.97, 0.14]].map(([x, y, r]) => ngon(16, r!, 0, e * x!, y!)), 0.004));
      m.scope("joints", () => surfaceDecal(m, "sillDark", at, n, [[2.2, 0.47], [3.74, 0.47]].map(([x]) => rect(e * x! - 0.006, 0.46, e * x! + 0.006, 1.14)), 0.004));
    }
    block(m, "bogieDark", ...along(e, f0 + 0.06, f0 + 0.18), 0.62, 1.1, -0.95, 0.95);
    // up behind the rising sill, over the outer wheels
    for (const s of [-1, 1]) block(m, "bogieDark", ...along(e, 3.9, 5.2), y1 - 0.02, 1.36, ...side(s, 0.93, 0.965));
    block(m, "bogieDark", ...along(e, PIVOT - 0.4, PIVOT + 0.4), 0.5, 1.17, -0.95, 0.95);
  });
  m.scope("fittings", () => {
    for (const s of [-1, 1]) {
      // the brake cylinder by the middle gap, on one bogie a side; the levers under both; the train-stop magnet outside
      if (s * e < 0) {
        m.prism("steelGrey", ngon(12, 0.13, 0, e * 0.54, s * 1.24), 0.64, 0.9);
        m.prism("springCap", ngon(12, 0.145, 0, e * 0.54, s * 1.24), 0.9, 0.95);
        m.cap("steelGrey", ngon(12, 0.13, 0, e * 0.54, s * 1.24), 0.64, false);
        block(m, "bogieGrey", ...along(e, 0.46, 0.62), 0.45, 0.64, ...side(s, 1.16, 1.3));
      } else {
        block(m, "bogieGrey", ...along(e, 2.55, 3.25), 0.17, 0.3, ...side(s, 1.02, 1.28));
        for (const x of [2.68, 3.12]) block(m, "bogieDark", ...along(e, x - 0.03, x + 0.03), 0.3, 0.42, ...side(s, 1.05, 1.2));
      }
      sweepZ(m, "bogieGrey", turned(e, [[0.12, 0.2], [0.26, 0.17], [0.5, 0.33], [0.46, 0.42], [0.2, 0.42]]), side(s, 1.1, 1.18));
      sweepZ(m, "boxLid", ngon(10, 0.065, 0, e * 0.2, 0.28), side(s, 1.18, 1.24));
      block(m, "boxLid", ...along(e, 0.16, 0.36), 0.72, 0.8, ...side(s, 1.13, 1.2));
    }
  });
}

/** The sill, steps and headstocks (scope "body" of the design); the bogies are drawn by `obb1040Bogies`. */
export function obb1040Under(m: MeshBuilder): void {
  m.scope("frame", () => sill(m));
  for (const e of [1, -1]) m.scope(e > 0 ? "front end" : "rear end", () => headstock(m, e));
}

export function obb1040Bogies(m: MeshBuilder): void {
  for (const e of [-1, 1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => m.bogie(() => bogie(m, e)));
}
