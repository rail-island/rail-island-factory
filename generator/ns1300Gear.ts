// What the NS 1300 (nl1300.ts) stands on and carries on its roof, measured with the same cameras as the body
// (ns1300Body.ts). Metres over the rail and from the middle:
//
// - the bogies, the coupling and the diamond pantographs are the CC 7100's (frCc7100Gear.ts): axles measured here at 7.04,
//   4.72 and 2.23 against its 7.06, 4.81 and 2.25, pantographs at 4.7 against its 4.67. Its sand boxes and step boxes stand
//   behind the NS skirt or are missing on every photograph and are left out. Here they gain the brake rods low along the
//   frame, the equipment box at the inner end (1302 at Stroe) and the rail guards with the tube between them; nothing hangs
//   between the bogies (the ballast shows through on 1307);
// - the buffer beam 0.90 - 1.19 with its ends stepping out of the cab's corners; buffers 0.875 out with the wide plates that
//   make this front: 0.62 - 1.255 out, 0.876 - 1.236 high, the outer lower corner cut off; white as delivered, near black later;
// - the roof line on its discs along the right edge, 0.88 m apart; single-arm pantographs after the life extension.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { singleArm, sweepZ } from "./czElectricKit.ts";
import { PANTO, cc7100Bogie, cc7100Coupling, cc7100Diamond, cc7100PantographBase } from "./frCc7100Gear.ts";
import { coil } from "./cd163.ts";
import { liftable } from "./liftable.ts";
import { block, side } from "./vehicleParts.ts";
import { BEAM_X, LID, Y0 } from "./ns1300Body.ts";

type Pt = readonly [number, number];

/** Half the length over the buffers (18.95 m). */
export const HALF = 9.475;
/** The single-arm pantographs' centres. */
export const ARM_X = 4.95;

const pair = (e: number, a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);

function bogieOf(m: MeshBuilder, e: number, tube: number): void {
  cc7100Bogie(m, e, true);
  const X = (x: number): number => e * x;
  for (const s of [-1, 1]) m.scope(s > 0 ? "right fittings" : "left fittings", () => {
    m.scope("brake rods", () => {
      for (const [a, b] of [[6.63, 4.6], [3.9, 2.95]] as const) {
        m.rod("boxCover", [X(a), 0.29, s * 1.3], [X(b), 0.285, s * 1.3], 0.024, 4);
      }
      // the bracket between the first two axles that carries the tall coil's foot
      sweepZ(m, "bogie", ([[6.62, 0.6], [6.62, 0.66], [5.72, 0.74], [5.72, 0.6]] as const).map((p): [number, number] => [X(p[0]), p[1]]), side(s, 1.08, 1.4));
      m.prism("leafDark", ngon(6, 0.11, 0, X(5.86), s * 1.24), 0.36, 0.47);
      // the tall coil the body stands on, the one thing that shows at once under the door
      coil(m, "spring", X(5.87), s * 1.3, 0.7, Y0 - 0.02, 0.135, 3, 6);
    });
    m.scope("end box", () => {
      const q: Ring = ([[1.0, 0.66], [1.3, 0.66], [1.39, 0.74], [1.39, 0.9], [1.28, 0.97], [1.0, 0.97]] as const).map((p): [number, number] => [s * p[0], p[1]]);
      m.sweep("sandBox", "x", q, X(1.02), q, X(1.5));
      block(m, "boxCover", ...pair(e, 1.1, 1.42), 0.79, 0.82, ...side(s, 1.385, 1.4));
    });
    m.scope("rail guard", () => {
      sweepZ(m, "bogie", ([[8.1, 0.13], [8.22, 0.13], [8.26, 0.66], [8.06, 0.66]] as const).map((p): [number, number] => [X(p[0]), p[1]]), side(s, 0.9, 0.98));
      block(m, "bogie", ...pair(e, 7.8, 8.14), 0.58, 0.66, ...side(s, 0.92, 1.0));
    });
  });
  m.scope("guard tube", () => {
    m.rod("bogie", [X(8.18), 0.34, -1.2], [X(8.18), 0.34, 1.2], tube, 6);
  });
}

/** A buffer's plate on the right [out, up]. */
const HEAD: ReadonlyArray<Pt> = [[0.622, 0.905], [0.65, 0.876], [1.11, 0.876], [1.255, 1.025], [1.255, 1.2], [1.215, 1.236], [0.65, 1.236], [0.622, 1.208]];

export interface GearStyle {
  yellow: boolean;
  /** The beam's paint and the plates'. */
  beam: string;
  plate: string;
}

function headstock(m: MeshBuilder, e: number, k: GearStyle): void {
  const f = BEAM_X, y = 1.052;
  m.scope("beam", () => {
    block(m, k.beam, ...pair(e, f - 0.16, f), 0.9, 1.185, -1.24, 1.24);
    block(m, "underframe", ...pair(e, 8.3, f - 0.14), 0.93, Y0 - 0.005, -1.1, 1.1);
    for (const s of [-1, 1]) {
      // the box at its end standing out of the cab's corner, with the sign of the overhead line
      const q: Ring = [[s * 1.05, 0.895], [s * 1.375, 0.895], [s * 1.385, 0.905], [s * 1.385, 1.18], [s * 1.375, 1.19], [s * 1.05, 1.19]];
      m.sweep(k.beam, "x", q, e * 8.4, q, e * 8.84);
      if (k.yellow) block(m, "white", ...pair(e, 8.7, 8.79), 0.915, 0.985, ...side(s, 1.383, 1.389));
      block(m, "louvre", ...pair(e, f - 0.01, f + 0.004), 1.0, 1.05, ...side(s, 1.12, 1.21));
    }
    block(m, "underframe", ...pair(e, f - 0.02, f + 0.012), 0.975, 1.135, -0.25, 0.25);
  });
  m.scope("buffers", () => {
    for (const s of [-1, 1]) m.scope(s > 0 ? "right" : "left", () => {
      const z = s * 0.875, g = (q: number, n: number): Ring => ngon(n, q, 0, z, y);
      block(m, k.beam, ...pair(e, f - 0.005, f + 0.022), y - 0.14, y + 0.135, z - 0.19, z + 0.19);
      m.sweep(k.beam, "x", g(0.14, 10), e * (f + 0.02), g(0.13, 10), e * 9.25);
      m.sweep("plunger", "x", g(0.105, 8), e * 9.25, g(0.1, 8), e * (HALF - 0.03), false);
      m.scope("head", () => {
        const q = HEAD.map((p): [number, number] => [s * p[0], p[1]]);
        m.sweep(k.plate, "x", q, e * (HALF - 0.035), q, e * (HALF - 0.001));
        // the worn round in the middle
        const w = ngon(12, 0.1, 0, z, y);
        m.facets("bufferWorn", w.slice(2).flatMap((p, i): Vec3[] => [w[0]!, w[i + 1]!, p].map((u): Vec3 => [e * HALF, u[1]!, u[0]!])), [e, 0, 0]);
      });
    });
  });
  cc7100Coupling(m, e, f);
  m.scope("hoses", () => {
    const P = (p: readonly [number, number, number]): Vec3 => [e * p[0], p[1], e * p[2]];
    const hose = (q: ReadonlyArray<readonly [number, number, number]>, r: number): void => { for (let i = 1; i < q.length; i++) m.rod("rubber", P(q[i - 1]!), P(q[i]!), r, 4, i === q.length - 1); };
    // a pair of brake hoses on each side of the hook on the yellow engines, one as delivered
    for (const s of [-1, 1]) for (const z of k.yellow ? [0.39, 0.55] : [0.48]) {
      m.rod("plunger", P([f - 0.01, 1.12, s * z]), P([f + 0.07, 1.12, s * z]), 0.036, 6);
      m.rod(k.yellow ? "red" : "plunger", P([f + 0.03, 1.14, s * (z - 0.02)]), P([f + 0.02, 1.29, s * (z - 0.045)]), 0.012, 4);
      const t = s * (z + 0.02);
      hose([[f + 0.06, 1.12, s * z], [f + 0.14, 1.07, t], [f + 0.17, 0.9, t], [f + 0.13, 0.74, s * (z - 0.01)], [f + 0.05, 0.66, s * (z - 0.06)]], 0.025);
    }
    // the heating cable: its socket by the corner, the loop under the buffer
    m.prism(k.beam, ngon(8, 0.055, 0, e * 8.98, -e * 1.13), 1.17, 1.37);
    m.cap(k.beam, ngon(8, 0.055, 0, e * 8.98, -e * 1.13), 1.17, false);
    block(m, k.beam, ...pair(e, 8.78, 9.0), 1.2, 1.24, ...(e > 0 ? [-1.17, -1.09] : [1.09, 1.17]) as [number, number]);
    hose([[8.98, 1.18, -1.13], [9.0, 0.95, -1.17], [9.01, 0.6, -1.19], [9.01, 0.4, -1.13], [9.0, 0.31, -1.04], [9.0, 0.36, -0.94], [8.98, 0.55, -0.88], [8.94, 0.84, -0.86]], 0.02);
    m.rod("plunger", P([8.85, 0.86, -0.86]), P([8.95, 0.83, -0.86]), 0.035, 6);
  });
}

/** Everything under the body; the bogies turn, the headstocks stay with the body. */
export function ns1300Gear(m: MeshBuilder, k: GearStyle): void {
  const tube = k.yellow ? 0.05 : 0.028;
  m.scope("bogies", () => {
    m.scope("rear bogie", () => m.bogie(() => bogieOf(m, -1, tube)));
    m.scope("front bogie", () => m.bogie(() => bogieOf(m, 1, tube)));
  });
  m.scope("underframe", () => {
    block(m, "underframe", -8.35, 8.35, 1.17, Y0 + 0.005, -1.335, 1.335);
    for (const s of [-1, 1]) m.rod("bogie", [-7.2, 1.13, s * 1.12], [7.2, 1.13, s * 1.12], 0.025, 5);
  });
  for (const e of [-1, 1]) m.scope(e > 0 ? "front headstock" : "rear headstock", () => headstock(m, e, k));
}

/** The pantographs, the front folded and the rear raised, and the line along the roof's right edge. */
export function ns1300RoofGear(m: MeshBuilder, k: GearStyle): void {
  for (const e of [-1, 1]) m.scope(e > 0 ? "front pantograph" : "rear pantograph", () => {
    if (k.yellow) {
      for (const d of [-0.5, 0.5]) for (const z of [-0.45, 0.45]) {
        m.loft("insulatorPale", ngon(8, 0.1, 0, e * ARM_X + d, z), LID + 0.03, ngon(8, 0.045, 0, e * ARM_X + d, z), 4.0, false);
        m.prism("insulatorGrey", ngon(4, 0.06, 0, e * ARM_X + d, z), LID - 0.04, LID + 0.04, false);
      }
      singleArm(m, { xc: e * ARM_X, roofY: LID - 0.03, baseY: 4.0, h: -e, raised: e < 0, ownInsulators: true });
    }
    else {
      cc7100PantographBase(m, e);
      if (e < 0) liftable(m, "pantograph", (mm, lift) => cc7100Diamond(mm, -PANTO, lift));
      else cc7100Diamond(m, PANTO, 0);
    }
  });
  const z = 1.12;
  m.scope("high voltage line", () => {
    for (const x of [4.18, 3.33, 2.46, 1.59, 0.7, -0.2, -1.09, -1.95, -2.9, -3.8]) {
      // the broad bell over its foot
      m.prism("insulatorGrey", ngon(4, 0.03, 0, x, z), 3.76, 3.9, false);
      m.loft("insulatorPale", ngon(6, 0.1, 0, x, z), 3.815, ngon(6, 0.03, 0, x, z), 3.875, false);
      m.cap("insulatorPale", ngon(6, 0.1, 0, x, z), 3.815, false);
    }
    m.rod("copper", [-3.95, 3.905, z], [4.3, 3.905, z], 0.018, 5);
    for (const e of [-1, 1]) m.rod("copper", [e * (e > 0 ? 4.28 : 3.93), 3.905, z], [e * 4.42, 3.96, 0.5], 0.016, 5);
  });
  m.scope("pipes", () => {
    // the air pipes to the pantographs' drives
    for (const e of [-1, 1]) {
      const q: Vec3[] = [[e * 6.9, 3.77, -e * 0.8], [e * 6.85, 3.9, -e * 0.8], [e * 5.95, 3.9, -e * 0.5], [e * 5.5, 3.95, -e * 0.2]];
      for (let i = 1; i < q.length; i++) m.rod("pantograph", q[i - 1]!, q[i]!, 0.018, 4, false);
    }
  });
}
