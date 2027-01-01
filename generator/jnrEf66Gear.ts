// The JNR EF66's running gear, what hangs between the bogies and the roof equipment
// (jnrEf66.ts), from side-on photographs of the two bogie types (DT133 259 px/m, DT134
// 252 px/m), EF66 27's side and the cameras solved for jnrEf66Nose.ts:
//
// - three two-axle bogies 5.3 m apart, wheelbase 2.8 m, wheels 1.12 m. A deep welded frame
//   (1.15 over the axles, 0.62 in the middle), axle boxes between upright rubber springs, a brake
//   cylinder high over the outer side of each wheel, a hopper of sand at each end (1.76 - 2.12 out);
// - DT133, the end bogies: a wide air spring over a tall bolster block 0.28 - 1.09 up, the traction
//   link between two rollers at 0.46, a tapering bracket hung from the body behind it, a ladder
//   over the outer axle;
// - DT134, the middle one: the bracket and its link on one side of the centre (the other way on the
//   other side), a forked yoke from the body down to the heavy beam under the bogie;
// - pantographs with crossed lower arms 5.2 m from the middle, folded 4.18 high.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { RAIL_COLLECTOR_TOP } from "./collector.ts";
import { pipe } from "./es269Body.ts";
import { liftable } from "./liftable.ts";
import { sheet } from "./jnrEf66Nose.ts";
import { block, side } from "./vehicleParts.ts";

/** Bogie centres 5,300 mm apart. */
export const BOGIES = [5.3, 0, -5.3];
const HALF_BASE = 1.4;
const WHEEL_R = 0.56;
const SIDES = 16;
const AXLE_Y = WHEEL_R * Math.cos(Math.PI / SIDES);
/** The underside of the body. */
const UNDER = 1.246;

/** Draws one end toward +X (e = 1) or the same end turned round (e = -1). */
export function atEnd(m: MeshBuilder, e: number, draw: () => void): void {
  if (e > 0) draw();
  else m.turned(0, draw);
}

/** A disc or drum lying across the track, its outer end closed (its inner one is hidden). */
function drum(m: MeshBuilder, mat: string, n: number, r: number, x: number, y: number, s: number, z0: number, z1: number, inner = false): void {
  const q = ngon(n, r, Math.PI / n, x, y);
  m.sweep(mat, "z", q, s * z0, q, s * z1, inner);
  if (!inner) sheet(m, mat, q.map((p): Vec3 => [p[0]!, p[1]!, s * z1]), [0, 0, s]);
}
/** A flat outline (x, y) as a plate across the track between |z| = z0 and z1. */
function plate(m: MeshBuilder, mat: string, q: Ring, s: number, z0: number, z1: number): void {
  const [a, b] = side(s, z0, z1);
  m.sweep(mat, "z", q, a, q, b);
}

function wheelset(m: MeshBuilder, x: number): void {
  m.scope("wheelset", () => {
    const axle = ngon(6, 0.085, 0, x, AXLE_Y);
    m.sweep("steel", "z", axle, -0.67, axle, 0.67, false);
    for (const s of [-1, 1]) {
      // a flat down, its lowest points on the rail
      drum(m, "tyre", SIDES, WHEEL_R, x, AXLE_Y, s, 0.665, 0.8, true);
      drum(m, "wheel", 12, WHEEL_R * 0.82, x, AXLE_Y, s, 0.79, 0.81);
      drum(m, "wheel", 8, 0.17, x, AXLE_Y, s, 0.805, 0.9);
    }
  });
}

/** What both bogie types share: wheels, frame, axle boxes, brake cylinders, sandboxes. */
function common(m: MeshBuilder, xc: number): void {
  for (const d of [-HALF_BASE, HALF_BASE]) wheelset(m, xc + d);
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      // the side frame: deep in the middle, arched over the axle boxes, its ends turned down a little
      plate(m, "gear", [[xc - 0.98, 0.85], [xc - 0.55, 0.62], [xc + 0.55, 0.62], [xc + 0.98, 0.85], [xc + 0.98, 1.15], [xc - 0.98, 1.15]], s, 0.95, 1.12);
      for (const e of [-1, 1]) plate(m, "gear", [[xc + e * 0.98, 0.85], [xc + e * 1.98, 0.85], [xc + e * 1.98, 1.0], [xc + e * 1.8, 1.13], [xc + e * 0.98, 1.15]], s, 0.95, 1.12);
      // the pipe along its top edge
      m.rod("gearPale", [xc - 1.75, 1.02, s * 1.14], [xc + 1.75, 1.02, s * 1.14], 0.018, 4);
    }
    // the cross member, the motors inside the wheels, the end beams
    block(m, "underDark", xc - 0.42, xc + 0.42, 0.36, 1.16, -0.94, 0.94);
    for (const e of [-1, 1]) {
      const x = xc + e * 0.86;
      const q: Ring = [[x - 0.42, 0.3], [x + 0.42, 0.3], [x + 0.42, 0.98], [x - 0.42, 0.98]];
      m.sweep("underDark", "z", q, -0.62, q, 0.62);
      block(m, "gear", xc + e * 1.93 - 0.05, xc + e * 1.93 + 0.05, 0.86, 1.02, -0.949, 0.949);
    }
  });
  for (const s of [-1, 1]) {
    m.scope(s > 0 ? "right axle boxes" : "left axle boxes", () => {
      for (const d of [-HALF_BASE, HALF_BASE]) {
        const x = xc + d;
        // the cast box with its bolted cover, upright rubber springs on a shelf either side
        drum(m, "gearLight", 8, 0.19, x, AXLE_Y, s, 0.88, 1.17);
        drum(m, "gearPale", 6, 0.095, x, AXLE_Y, s, 1.17, 1.225);
        for (const e of [-1, 1]) {
          const q = ngon(8, 0.085, 0, x + e * 0.285, s * 1.07);
          m.prism("gearLight", q, 0.44, 0.84, false);
          block(m, "gear", x + e * 0.285 - 0.11, x + e * 0.285 + 0.11, 0.4, 0.44, ...side(s, 0.97, 1.18));
          // the two coupled discs low on the wheel
          drum(m, "gearLight", 6, 0.075, x + e * 0.12, 0.27, s, 0.81, 0.86);
        }
      }
    });
    m.scope(s > 0 ? "right brakes" : "left brakes", () => {
      // the low rod along the bogie past both wheels
      m.rod("gear", [xc - 2.02, 0.27, s * 0.95], [xc + 2.02, 0.27, s * 0.95], 0.028, 4);
      for (const e of [-1, 1]) {
        // the cylinder lies along the frame, its rod toward the bogie's end
        m.rod("gearLight", [xc + e * 1.46, 0.985, s * 1.24], [xc + e * 1.72, 0.985, s * 1.24], 0.13, 8);
        m.rod("gear", [xc + e * 1.43, 0.985, s * 1.24], [xc + e * 1.47, 0.985, s * 1.24], 0.15, 8);
        m.rod("steel", [xc + e * 1.72, 0.985, s * 1.24], [xc + e * 1.97, 0.985, s * 1.24], 0.035, 4);
        // the shoe's head inside the wheel
        block(m, "gear", xc + e * 0.76 - 0.12, xc + e * 0.76 + 0.12, 0.19, 0.4, ...side(s, 0.84, 1.0));
        plate(m, "gear", [[xc + e * 1.98, 0.86], [xc + e * 2.03, 0.86], [xc + e * 2.03, 0.22], [xc + e * 1.98, 0.22]], s, 0.9, 1.0);
      }
    });
    m.scope(s > 0 ? "right sandboxes" : "left sandboxes", () => {
      for (const e of [-1, 1]) {
        const X = (d: number): number => xc + e * d;
        const q: Ring = [[X(1.75), 0.56], [X(1.75), 0.78], [X(2.08), 0.78], [X(2.08), 0.44], [X(1.94), 0.39]];
        plate(m, "gearLight", q, s, 1.06, 1.33);
        // the lid, higher at the back; the pipe to the rail
        const [a, b] = e > 0 ? [X(1.735), X(2.095)] : [X(2.095), X(1.735)];
        const lid: Ring = [[s * 1.05, 0.78], [s * 1.35, 0.78], [s * 1.35, 0.795], [s * 1.05, 0.88]];
        m.sweep("gearPale", "x", lid, a, lid, b);
        m.rod("gear", [X(1.97), 0.4, s * 1.12], [X(1.93), 0.14, s * 0.84], 0.024, 4);
      }
    });
  }
}

/** DT133 about x = xc, its outer end toward o. */
function endBogie(m: MeshBuilder, xc: number, o: number): void {
  const X = (d: number): number => xc + o * d;
  m.bogie(() => {
    common(m, xc);
    for (const s of [-1, 1]) {
      m.scope(s > 0 ? "right bolster" : "left bolster", () => {
        // the air spring under the body and the tall block it stands on, narrowing to the traction link
        m.prism("gearLight", ngon(12, 0.34, 0, X(-0.12), s * 1.02), 1.17, 1.235);
        m.prism("gear", ngon(12, 0.3, 0, X(-0.12), s * 1.02), 1.09, 1.17, false);
        plate(m, "gearPale", [[X(-0.38), 0.8], [X(0.14), 0.8], [X(0.14), 1.06], [X(0.1), 1.09], [X(-0.34), 1.09], [X(-0.38), 1.06]], s, 0.96, 1.38);
        plate(m, "gearLight", [[X(-0.38), 0.6], [X(0.16), 0.6], [X(0.16), 0.8], [X(-0.38), 0.8]], s, 0.96, 1.31);
        plate(m, "gearPale", [[X(-0.46), 0.588], [X(0.34), 0.588], [X(0.34), 0.71], [X(-0.46), 0.71]], s, 1.28, 1.42);
        plate(m, "gearLight", [[X(0.1), 0.4], [X(0.16), 0.6], [X(-0.37), 0.6], [X(-0.08), 0.4]], s, 1.04, 1.34);
        m.rod("gearPale", [X(0.39), 0.56, s * 1.32], [X(0.39), 1.235, s * 1.32], 0.028, 5);
        m.rod("gearPale", [X(0.39), 0.66, s * 1.32], [X(0.31), 0.66, s * 1.32], 0.045, 5);
      });
      m.scope(s > 0 ? "right link" : "left link", () => link(m, X(0.12), X(-0.82), 0.46, s));
      m.scope(s > 0 ? "right ladder" : "left ladder", () => {
        // hung from the frame over the outer axle box
        for (const d of [0.87, 1.17]) { block(m, "gear", X(d) - 0.015, X(d) + 0.015, 0.4, 1.06, ...side(s, 1.34, 1.385)); m.rod("gear", [X(d), 1.03, s * 1.1], [X(d), 1.03, s * 1.35], 0.022, 4); }
        for (const y of [0.4, 0.8]) block(m, "tread", X(1.02) - 0.165, X(1.02) + 0.165, y, y + 0.03, ...side(s, 1.3, 1.42));
      });
    }
  });
}

/** The traction link along the bogie between its two big rollers. */
function link(m: MeshBuilder, x0: number, x1: number, y: number, s: number): void {
  for (const x of [x0, x1]) {
    drum(m, "gearLight", 10, 0.12, x, y, s, 1.18, 1.31);
    drum(m, "gear", 6, 0.05, x, y, s, 1.31, 1.36);
  }
  plate(m, "gear", [[Math.min(x0, x1), y - 0.045], [Math.max(x0, x1), y - 0.045], [Math.max(x0, x1), y + 0.045], [Math.min(x0, x1), y + 0.045]], s, 1.2, 1.28);
}

/** DT134 in the middle: its bracket side differs on the two flanks (point symmetric). */
function middleBogie(m: MeshBuilder): void {
  m.bogie(() => {
    common(m, 0);
    for (const s of [-1, 1]) m.scope(s > 0 ? "right link" : "left link", () => link(m, -s * 0.3, -s * 0.99, 0.56, s));
    m.scope("lower beam", () => {
      // the heavy beam across under the bogie, its ends upturned outside the frames
      const q: Ring = [[-0.34, 0.15], [0.34, 0.15], [0.34, 0.44], [-0.34, 0.44]];
      m.sweep("gearLight", "z", q, -1.3, q, 1.3);
      for (const s of [-1, 1]) {
        plate(m, "gearPale", [[-0.35, 0.14], [0.35, 0.14], [0.35, 0.5], [-0.35, 0.5]], s, 1.3, 1.36);
        plate(m, "gearLight", [[-s * 0.35, 0.5], [-s * 0.02, 0.5], [-s * 0.2, 0.72], [-s * 0.35, 0.72]], s, 1.18, 1.35);
      }
    });
  });
}

/** What hangs from the body: the brackets, the yokes, the air tanks and the equipment between the bogies. */
function hangers(m: MeshBuilder): void {
  const bracket = (x: number, s: number, foot: number): void => {
    plate(m, "gearPale", [[x - 0.29, UNDER], [x + 0.29, UNDER], [x + 0.2, 1.0], [x + 0.13, 0.62], [x - 0.13, 0.62], [x - 0.2, 1.0]], s, 1.28, 1.37);
    block(m, "gearLight", x - 0.15, x + 0.15, foot, 0.63, ...side(s, 1.3, 1.385));
  };
  m.scope("brackets", () => {
    for (const s of [-1, 1]) {
      for (const o of [-1, 1]) bracket(o * (5.3 - 0.7), s, 0.42);
      bracket(-s * 0.85, s, 0.5);
      // the yoke: two arms down from the body, joined, and a stem to the lower beam
      for (const e of [-1, 1]) plate(m, "gearPale", [[e * 0.27, UNDER], [e * 0.16, UNDER], [e * 0.14, 0.9], [e * 0.06, 0.78], [e * 0.12, 0.72], [e * 0.26, 0.9]], s, 1.24, 1.3);
      plate(m, "gearPale", [[-0.13, 0.79], [0.13, 0.79], [0.045, 0.62], [0.045, 0.42], [-0.045, 0.42], [-0.045, 0.62]], s, 1.235, 1.305);
      block(m, "gearLight", -0.14, 0.14, 1.03, UNDER, ...side(s, 1.0, 1.23));
    }
  });
  m.scope("equipment", () => {
    for (const e of [-1, 1]) {
      const x = e * 2.65;
      block(m, "underDark", x - 0.3, x + 0.3, 0.72, UNDER, -0.9, 0.9);
      // the air tank lies across the frame; cocks and pipes at its end
      const tank = ngon(12, 0.235, 0, x, 0.98);
      m.sweep("gearLight", "z", tank, -1.24, tank, 1.24);
      for (const s of [-1, 1]) {
        drum(m, "gearPale", 12, 0.15, x, 0.98, s, 1.24, 1.28);
        m.rod("gearPale", [x + e * 0.1, 1.06, s * 1.26], [x - e * 0.42, 1.22, s * 1.31], 0.025, 5);
      }
    }
    for (const s of [-1, 1]) {
      m.rod("gear", [-7.1, 1.2, s * 1.22], [7.1, 1.2, s * 1.22], 0.03, 5);
      // the steps under the cab doors
      for (const e of [-1, 1]) block(m, "tread", e * 6.295 - 0.21, e * 6.295 + 0.21, 1.165, 1.19, ...side(s, 1.16, 1.41));
    }
    // the frame over the bogies, dark behind everything
    block(m, "underDark", -7.1, 7.1, 1.17, UNDER, -0.93, 0.93);
  });
}

export function runningGear(m: MeshBuilder): void {
  m.scope("running gear", () => {
    m.scope("front bogie", () => endBogie(m, BOGIES[0]!, 1));
    m.scope("middle bogie", () => middleBogie(m));
    m.scope("rear bogie", () => endBogie(m, BOGIES[2]!, -1));
    hangers(m);
  });
}

// --- the roof -------------------------------------------------------------------------------

const ROOF = 3.67;
const PANTO = 5.2;

function insulator(m: MeshBuilder, mat: string, x: number, z: number, y0: number, y1: number): void {
  m.prism(mat, ngon(6, 0.045, 0, x, z), y0, y1, false);
  m.prism(mat, ngon(6, 0.085, 0, x, z), y0 + (y1 - y0) * 0.4, y0 + (y1 - y0) * 0.7);
}

/** PS22-type: each lower arm crosses to the far side's knee, thin upper arms close over it. */
function pantograph(m: MeshBuilder, x: number, raised: boolean): void {
  const baseY = ROOF + 0.27, low = 1.22, high = 0.82, hinge = 0.3;
  m.scope("insulators", () => { for (const d of [-0.68, 0.68]) for (const z of [-0.5, 0.5]) insulator(m, "insulator", x + d, z, ROOF - 0.03, baseY - 0.045); });
  m.scope("base", () => {
    for (const z of [-0.5, 0.5]) block(m, "pantograph", x - 0.8, x + 0.8, baseY - 0.05, baseY + 0.015, z - 0.04, z + 0.04);
    for (const d of [-hinge, hinge]) block(m, "pantograph", x + d - 0.04, x + d + 0.04, baseY - 0.045, baseY + 0.05, -0.55, 0.55);
    for (const d of [-0.76, 0.76]) block(m, "pantograph", x + d - 0.03, x + d + 0.03, baseY - 0.045, baseY + 0.01, -0.46, 0.46);
    // the main springs along the middle
    for (const z of [-0.1, 0.1]) m.rod("pantograph", [x - 0.62, baseY + 0.03, z], [x + 0.62, baseY + 0.03, z], 0.04, 6);
  });
  const draw = (mm: MeshBuilder, lift: number): void => {
    const hgt = 0.2 + (RAIL_COLLECTOR_TOP - 0.05 - baseY - 0.2) * lift;
    // the knee: `low` from the hinge on the far side, `high` from the head's joint
    let y = 0.02, yb = hgt;
    const reach = (h: number): number => Math.sqrt(Math.max(0, low * low - h * h)) - hinge;
    const over = (h: number): number => 0.1 + Math.sqrt(Math.max(0, high * high - (hgt - 0.05 - h) * (hgt - 0.05 - h)));
    for (let i = 0; i < 40; i++) { const h = (y + yb) / 2; if (reach(h) > over(h)) y = h; else yb = h; }
    const w = reach(y), kneeY = baseY + 0.03 + y, top = baseY + hgt;
    mm.scope("arms", () => {
      for (const k of [-1, 1]) for (const s of [-1, 1]) {
        mm.rod("pantograph", [x - k * hinge, baseY + 0.03, s * (0.43 + 0.03 * k)], [x + k * w, kneeY, s * (0.39 + 0.03 * k)], 0.032, 5);
        mm.rod("pantograph", [x + k * w, kneeY, s * 0.39], [x + k * 0.1, top - 0.02, s * 0.22], 0.019, 5);
      }
      for (const k of [-1, 1]) mm.rod("pantograph", [x + k * w, kneeY, -0.45], [x + k * w, kneeY, 0.45], 0.024, 5);
    });
    mm.scope("head", () => {
      block(mm, "pantograph", x - 0.14, x + 0.14, top - 0.05, top - 0.005, -0.3, 0.3);
      for (const d of [-0.15, 0.15]) {
        block(mm, "carbon", x + d - 0.03, x + d + 0.03, top, top + 0.05, -0.55, 0.55);
        for (const s of [-1, 1]) {
          // the horns bend down in two steps
          pipe(mm, "pantograph", [[x + d, top + 0.025, s * 0.545], [x + d, top + 0.005, s * 0.76], [x + d, top - 0.14, s * 0.93]], 0.022, 5);
        }
      }
    });
  };
  if (raised) liftable(m, "pantograph", draw);
  else draw(m, 0);
}

/** The cooler on EF66 27's cab roofs: a bright tapered box, slotted on both sides, on a dark foot. */
function cooler(m: MeshBuilder): void {
  const B: Ring = [[7.41, 0.73], [7.41, -0.73], [6.73, -0.73], [6.73, 0.73]], T: Ring = [[7.35, 0.66], [7.35, -0.66], [6.79, -0.66], [6.79, 0.66]];
  m.prism("underDark", [[7.36, 0.66], [7.36, -0.66], [6.78, -0.66], [6.78, 0.66]], 3.76, 3.845, false);
  m.loft("cooler", B, 3.84, T, 4.17);
  m.cap("cooler", B, 3.84, false);
  for (const s of [-1, 1]) {
    const at = (x: number, f: number): Vec3 => [x, 3.84 + 0.33 * f, s * (0.73 - 0.07 * f + 0.004)];
    for (let r = 0; r < 6; r++) for (let c = 0; c < 4; c++) {
      const x0 = 6.86 + c * 0.115 + (r % 2) * 0.04, f0 = 0.18 + r * 0.12;
      sheet(m, "slot", [at(x0, f0), at(x0 + 0.085, f0), at(x0 + 0.085, f0 + 0.05), at(x0, f0 + 0.05)], [0, 0.2, s]);
    }
  }
}

export function roofGear(m: MeshBuilder, coolers: boolean): void {
  m.scope("roof", () => {
    // the rear pantograph raised, the front one folded
    m.scope("front pantograph", () => pantograph(m, PANTO, false));
    m.scope("rear pantograph", () => pantograph(m, -PANTO, true));
    m.scope("walkway", () => {
      // the hatches over the machine room, one behind the other, and their ribs
      const r = (x0: number, x1: number, w: number): Ring => [[x1, w], [x1, -w], [x0, -w], [x0, w]];
      for (const [x0, x1] of [[-3.3, -1.15], [-1.05, 1.05], [1.15, 3.3]] as const) m.loft("hatch", r(x0, x1, 0.62), ROOF - 0.01, r(x0 + 0.04, x1 - 0.04, 0.58), ROOF + 0.07);
    });
    m.scope("high voltage", () => {
      for (const x of [-3.5, -1.8, 0, 1.8, 3.5]) insulator(m, "insulatorGreen", x, 0.36, ROOF + 0.05, ROOF + 0.24);
      m.rod("copper", [-4.5, ROOF + 0.26, 0.36], [4.5, ROOF + 0.26, 0.36], 0.018, 5);
      // the breaker's box, the arrester and two round vents
      block(m, "roofBox", 2.25, 2.95, ROOF + 0.065, ROOF + 0.24, -0.45, 0.05);
      for (const e of [-1, 1]) m.prism("roofBox", ngon(10, 0.13, 0, e * 3.75, -0.42), ROOF - 0.03, ROOF + 0.3);
      m.prism("insulator", ngon(8, 0.07, 0, -2.6, -0.3), ROOF + 0.06, ROOF + 0.36);
    });
    for (const e of [-1, 1]) m.scope(e > 0 ? "front cab roof" : "rear cab roof", () => atEnd(m, e, () => {
      if (coolers) cooler(m);
      // the whistle on its foot beside the crown
      m.rod("whistle", [7.5, 3.75, 0.8], [7.15, 3.82, 0.8], 0.035, 6);
      m.rod("whistle", [7.3, 3.66, 0.8], [7.3, 3.79, 0.8], 0.018, 4);
    }));
  });
}
