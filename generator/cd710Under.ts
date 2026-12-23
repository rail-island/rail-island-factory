// What the CKD T 334.0 / CD 710 (cd710.ts) stands on, measured with the body
// (cd710Body.ts): the 8.20 m frame between deep buffer plates with cut lower
// corners, the light sole plate with its two long slots, step wells in all four
// corners, grab hoops and one railing a side, the deep dark frame plates that
// hide the wheels down to 0.33 m, and three axles in round-capped boxes between
// guides, with leaf springs over them, spring hangers and a tie bar below. The axles are
// driven from inside: no photograph shows rods or cranks.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { rect, roundRect, surfaceDecal, sweepZ } from "./czElectricKit.ts";
import { faceAt, span, wallAt } from "./smallDieselKit.ts";
import { CAB, DECK, tubePath } from "./cd710Body.ts";

export const BUFFERS = 9.44 / 2, FRAME = 8.2 / 2;
/** The published 2.2 + 2.0 m; the longer gap lies under the long hood. */
export const AXLES = [-2.05, 0.15, 2.15] as const;
const WHEEL = 0.5;
/** The buffer plate: half width, top, where its corners start and end. */
export const BEAM = { hw: 1.515, y: [0.2, 1.24], cut: [1.295, 0.436] } as const;
/** The sole plate between the step wells. */
const SOLE = { x: [-3.56, 3.54], y: [0.985, DECK], z: 1.475 } as const;
const MID = (CAB[0] + CAB[1]) / 2;

function frame(m: MeshBuilder): void {
  m.scope("deck", () => {
    block(m, "deck", -FRAME + 0.03, FRAME - 0.03, DECK - 0.03, DECK - 0.002, -1.45, 1.45);
    block(m, "underframe", -FRAME + 0.05, FRAME - 0.05, 0.98, DECK - 0.03, -0.86, 0.86);
    for (const x of [-2.95, -1.1, 1.1, 2.95]) block(m, "underframe", x - 0.05, x + 0.05, 1.0, DECK - 0.035, -1.44, 1.44);
  });
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right sole plate" : "left sole plate", () => {
      block(m, "frameGrey", SOLE.x[0], SOLE.x[1], SOLE.y[0], SOLE.y[1], ...side(s, SOLE.z - 0.035, SOLE.z));
      const at = wallAt(s, SOLE.z), n: Vec3 = [0, 0, s];
      // the two long slots under the cab
      const X = (x: number) => (s < 0 ? x : 2 * MID - x);
      m.scope("slots", () => surfaceDecal(m, "slot", at, n, [[0.655, 1.66], [-0.51, 0.52]].map(([a, b]) => {
        const [u0, u1] = span(X(a!), X(b!));
        return roundRect(u0, u1, 1.04, 1.165, 0.0625, 3);
      }), 0.004));
      m.scope("inscriptions", () => {
        surfaceDecal(m, "ink", at, n, [...[1.19, 1.15, 1.11].map((y) => rect(X(-2.35) - 0.12, y, X(-2.35) + 0.12, y + 0.012)), ...[-3.15, 3.0].map((x) => rect(x - 0.03, 1.12, x + 0.03, 1.15))], 0.004);
        // the weighing table
        const c0 = X(-2.75) - 0.14;
        for (let i = 0; i < 4; i++) surfaceDecal(m, "ink", at, n, [rect(c0, 1.07 + i * 0.045, c0 + 0.28, 1.078 + i * 0.045)], 0.004);
        for (let i = 0; i < 5; i++) surfaceDecal(m, "ink", at, n, [rect(c0 + i * 0.068, 1.07, c0 + 0.008 + i * 0.068, 1.213)], 0.0055);
      });
    });
}

/** The step wells in the frame's corners: two treads in a box open to the side, and the bottom one. */
function wells(m: MeshBuilder): void {
  for (const e of [-1, 1])
    for (const s of [-1, 1])
      m.scope(`${e > 0 ? "front" : "rear"} ${s > 0 ? "right" : "left"} steps`, () => {
        const sole = e > 0 ? SOLE.x[1] : -SOLE.x[0], inner = e * (sole - 0.03);
        const [a, b] = span(inner, e * (FRAME - 0.035));
        // the plate that closes the well toward the wheels, light outside as the sole plate
        block(m, "frameGrey", ...span(inner, e * sole), 0.375, SOLE.y[0], ...side(s, 0.95, SOLE.z));
        block(m, "underframe", a, b, 0.375, 1.235, ...side(s, 0.9, 0.95));
        for (const y of [0.955, 0.7]) {
          block(m, "stepGrey", ...(e > 0 ? [a + 0.032, b] : [a, b - 0.032]) as [number, number], y - 0.025, y, ...side(s, 0.95, 1.45));
          block(m, "frameGrey", ...(e > 0 ? [a + 0.032, b] : [a, b - 0.032]) as [number, number], y - 0.04, y + 0.003, ...side(s, 1.45, 1.468));
        }
        block(m, "stepGrey", ...(e > 0 ? [a + 0.032, b] : [a, b - 0.032]) as [number, number], 0.38, 0.405, ...side(s, 0.95, 1.468));
      });
}

/** An upturned U of tube standing at x between z0 and z1. */
function hoop(m: MeshBuilder, x: number, s: number, z0: number, z1: number, y0: number, y1: number): void {
  const r = (z1 - z0) / 2, zc = (z0 + z1) / 2, pts: Vec3[] = [[x, y0, s * z1]];
  for (let i = 0; i <= 5; i++) { const a = (Math.PI * i) / 5; pts.push([x, y1 - r + r * Math.sin(a), s * (zc + r * Math.cos(a))]); }
  pts.push([x, y0, s * z0]);
  tubePath(m, "rail", pts, [1, 0, 0], 0.02);
}

function railings(m: MeshBuilder): void {
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right" : "left", () => {
      m.scope("hoops", () => {
        for (const x of [-FRAME + 0.045, 3.47, FRAME - 0.045]) hoop(m, x, s, 1.215, 1.43, DECK - 0.015, 2.18);
      });
      // one rail on four posts beside the long hood, the posts footed on the sole plate's face
      m.scope("railing", () => {
        const z = s * 1.505, top = 2.285, xs = [-3.37, -2.75, -1.86, -1.17];
        tubePath(m, "rail", [[xs[0]!, 1.17, z], [xs[0]!, 2.21, z], [xs[0]! + 0.075, top, z], [xs[3]! - 0.075, top, z], [xs[3]!, 2.21, z], [xs[3]!, 1.17, z]], [0, 0, 1], 0.019);
        for (const [i, x] of xs.entries()) {
          if (i === 1 || i === 2) m.rod("rail", [x, 1.17, z], [x, top, z], 0.019, 6, false);
          block(m, "rail", x - 0.026, x + 0.026, 1.165, 1.205, ...side(s, SOLE.z - 0.01, 1.53));
        }
      });
    });
}

/** The ladder under the cab door: two treads on two stringers. */
function ladders(m: MeshBuilder): void {
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right" : "left", () => {
      const X = (x: number) => (s < 0 ? x : 2 * MID - x);
      const [a, b] = span(X(1.06), X(1.64));
      for (const x of [a, b - 0.05]) block(m, "frameGrey", x, x + 0.05, 0.4, SOLE.y[0], ...side(s, 1.41, 1.45));
      for (const y of [0.72, 0.445]) {
        block(m, "stepGrey", a + 0.05, b - 0.05, y - 0.02, y + 0.012, ...side(s, 1.2, 1.445));
        for (const x of [a, b - 0.05]) block(m, "underframe", x + 0.005, x + 0.045, y - 0.018, y + 0.01, ...side(s, 1.17, 1.42));
      }
      for (const x of [a, b - 0.05]) block(m, "underframe", x + 0.005, x + 0.045, 0.4, 1.0, ...side(s, 1.14, 1.18));
    });
}

function runningGear(m: MeshBuilder): void {
  const N = 20, ay = WHEEL * Math.cos(Math.PI / N);
  for (const x of AXLES)
    m.scope("wheelset", () => {
      const axle = ngon(8, 0.08, 0, x, ay);
      m.sweep("steel", "z", axle, -0.85, axle, 0.85);
      for (const s of [-1, 1]) {
        sweepZ(m, "steel", ngon(N, WHEEL, Math.PI / N, x, ay), side(s, 0.665, 0.8));
        surfaceDecal(m, "wheel", wallAt(s, 0.8), [0, 0, s], [ngon(16, WHEEL * 0.83, 0, x, ay)], 0.006);
        m.scope("axle box", () => {
          sweepZ(m, "boxGrey", [[x - 0.17, 0.4], [x - 0.1, 0.33], [x + 0.1, 0.33], [x + 0.17, 0.4], [x + 0.17, 0.66], [x - 0.17, 0.66]], side(s, 0.9, 1.1));
          // the round cover, its bolts and the small cap in the middle
          sweepZ(m, "boxCover", ngon(16, 0.158, 0, x, ay), side(s, 1.09, 1.145));
          sweepZ(m, "bolt", ngon(10, 0.045, 0, x, ay), side(s, 1.14, 1.16));
          surfaceDecal(m, "slot", wallAt(s, 1.145), [0, 0, s], ngon(4, 0.125, Math.PI / 4, x, ay).map(([u, v]) => ngon(6, 0.017, 0, u, v)), 0.004);
        });
        m.scope("guides", () => {
          for (const d of [-1, 1]) {
            const [a, b] = span(x + d * 0.19, x + d * 0.235);
            block(m, "gearGrey", a, b, 0.3, 0.86, ...side(s, 0.88, 1.13));
            // the ribs that brace them to the frame plate
            for (const y of [0.52, 0.72]) {
              const [p, q] = span(x + d * 0.235, x + d * 0.43);
              block(m, "gearGrey", p, q, y - 0.012, y + 0.012, ...side(s, 0.88, 1.02));
            }
          }
          block(m, "stepGrey", x - 0.39, x + 0.39, 0.285, 0.33, ...side(s, 0.93, 1.14));
        });
        m.scope("leaf spring", () => {
          // stacked leaves, the longest on top, a buckle standing on the box
          for (const [i, h] of [0.46, 0.36, 0.24].entries()) {
            const y = 0.915 - i * 0.032;
            for (const d of [-1, 1]) {
              const q: Ring = [[x, y - 0.03], [x + d * h, y - 0.03 - h * 0.08], [x + d * h, y - h * 0.08], [x, y]];
              sweepZ(m, "spring", q, side(s, 0.98, 1.08));
            }
          }
          block(m, "gearGrey", x - 0.055, x + 0.055, 0.655, 0.93, ...side(s, 0.965, 1.095));
        });
        m.scope("spring hangers", () => {
          for (const d of [-0.46, 0.46]) {
            m.rod("gearGrey", [x + d, 0.92, s * 1.03], [x + d, 0.32, s * 1.03], 0.019, 5);
            block(m, "boxGrey", x + d - 0.055, x + d + 0.055, 0.52, 0.61, ...side(s, 0.975, 1.085));
            m.rod("spring", [x + d, 0.52, s * 1.03], [x + d, 0.36, s * 1.03], 0.036, 6);
          }
        });
        m.scope("brake shoe", () => block(m, "underframe", ...span(x + WHEEL + 0.02, x + WHEEL + 0.09), 0.3, 0.7, ...side(s, 0.68, 0.79)));
      }
    });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      // the deep plate outside the wheels: they show below it only
      block(m, "underframe", -3.55, 3.53, 0.335, 1.0, ...side(s, 0.86, 0.9));
      // the round and the oval cut-outs in it
      surfaceDecal(m, "slot", wallAt(s, 0.9), [0, 0, s], [ngon(12, 0.12, 0, -2.83, 0.83), ngon(12, 0.11, 0, 1.38, 0.83), roundRect(0.62, 0.82, 0.6, 0.93, 0.1), roundRect(-1.42, -1.22, 0.55, 0.9, 0.1)], 0.004);
      m.scope("lifting ribs", () => { for (const x of [-3.0, 3.0]) block(m, "underframe", x - 0.02, x + 0.02, 0.36, 0.99, ...side(s, 0.9, 1.2)); });
    }
    for (const x of [-3.2, -1.05, 1.15, 3.2]) block(m, "underframe", x - 0.06, x + 0.06, 0.45, 0.99, -0.87, 0.87);
    // the axle drives and the shafts between them
    for (const x of AXLES) block(m, "underframe", x - 0.26, x + 0.26, 0.24, 0.85, -0.3, 0.3);
    const q = ngon(8, 0.09, 0, 0, 0.55);
    m.sweep("underframe", "x", q, -2.6, q, 2.4);
  });
}

/** The brake gear and air tanks outside the frame plates; the tanks hang on the left side only. */
function equipment(m: MeshBuilder): void {
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right" : "left", () => {
      m.scope("brake lever", () => {
        sweepZ(m, "gearGrey", [[0.58, 0.51], [1.28, 0.46], [1.28, 0.63], [0.58, 0.57]], side(s, 0.95, 1.0));
        sweepZ(m, "gearGrey", ngon(8, 0.09, 0, 1.22, 0.55), side(s, 0.9, 1.06));
      });
      m.scope("drum", () => {
        sweepZ(m, "gearGrey", ngon(14, 0.14, 0, 2.93, 0.47), side(s, 0.88, 1.07));
        sweepZ(m, "underframe", ngon(8, 0.06, 0, 2.93, 0.47), side(s, 1.07, 1.1));
      });
    });
  const tank = (x0: number, x1: number, y: number, r: number, z: number) => {
    const q = ngon(12, r, 0, z, y), c = ngon(12, r * 0.62, 0, z, y);
    m.sweep("tank", "x", c, x0, q, x0 + 0.06);
    m.sweep("tank", "x", q, x0 + 0.06, q, x1 - 0.06, false);
    m.sweep("tank", "x", q, x1 - 0.06, c, x1, true);
    for (const x of [x0 + 0.14, x1 - 0.18]) { const b = ngon(12, r + 0.008, 0, z, y); m.sweep("gearGrey", "x", b, x, b, x + 0.04); }
  };
  m.scope("air tanks", () => {
    tank(-1.42, -0.62, 0.76, 0.165, -1.16);
    tank(-1.06, -0.64, 0.44, 0.095, -1.12);
    m.rod("gearGrey", [-1.02, 0.55, -1.0], [-1.02, 0.98, -1.0], 0.03, 6);
    // the valve and its pipes beside them
    block(m, "boxGrey", -0.56, -0.42, 0.62, 0.78, -1.14, -1.0);
    m.rod("latch", [-0.49, 0.78, -1.08], [-0.42, 0.985, -1.08], 0.016, 5);
    m.rod("latch", [-0.42, 0.7, -1.08], [-0.05, 0.66, -1.17], 0.016, 5);
    m.rod("latch", [-0.05, 0.66, -1.17], [0.0, 0.985, -1.17], 0.016, 5);
    m.rod("cock", [-0.47, 0.62, -1.12], [-0.47, 0.52, -1.14], 0.018, 5);
  });
}

/** The painted buffer plate, buffers with flat-sided heads, the screw coupling, brake hoses and shunter's rails. */
function ends(m: MeshBuilder): void {
  const { hw, y: [y0, y1], cut: [cz, cy] } = BEAM;
  for (const e of [-1, 1])
    m.scope(e > 0 ? "front end" : "rear end", () => {
      const n: Vec3 = [e, 0, 0], at = faceAt(e, FRAME);
      const X = (d: number) => e * (FRAME + d);
      m.scope("buffer beam", () => {
        const q: Ring = [[-cz, y0], [cz, y0], [hw, cy], [hw, y1], [-hw, y1], [-hw, cy]];
        const [a, b] = span(e * (FRAME - 0.04), e * FRAME);
        m.scope("beam", () => m.sweep("hazardWhite", "x", q, a, q, b));
        // red bars falling outward from the middle (710 896)
        m.scope("stripes", () => {
          const w = 0.225, lean = 0.62, polys: Ring[] = [];
          for (const s of [-1, 1])
            for (let k = -3; k < 5; k++) {
              const u = 0.02 + k * 2 * w;
              let p: Ring = [[u + lean * (y1 - y0), y0], [u + lean * (y1 - y0) + w, y0], [u + w, y1], [u, y1]];
              p = clip(p, (z) => z[0]);
              p = clip(p, (z) => hw - z[0]);
              // the cut corner
              p = clip(p, (z) => (z[1] - y0) * (hw - cz) - (z[0] - cz) * (cy - y0));
              if (p.length >= 3) polys.push(p.map(([z, y]): [number, number] => [s * z, y]));
            }
          surfaceDecal(m, "hazardRed", at, n, polys, 0.003);
        });
      });
      m.scope("buffers", () => {
        for (const s of [-1, 1])
          m.scope(s > 0 ? "right" : "left", () => {
            const z = s * 0.89, y = 1.03;
            const tube = (mat: string, r: number, a: number, b: number) => { const q = ngon(12, r, 0, z, y); const [p0, p1] = span(e * a, e * b); m.sweep(mat, "x", q, p0, q, p1); };
            block(m, "buffer", ...span(X(-0.005), X(0.035)), 0.86, 1.2, z - 0.17, z + 0.17);
            tube("buffer", 0.128, FRAME + 0.03, FRAME + 0.3);
            tube("bufferWear", 0.138, FRAME + 0.29, FRAME + 0.33);
            tube("steel", 0.098, FRAME + 0.33, BUFFERS - 0.035);
            m.scope("head", () => {
              const head = roundRect(z - 0.225, z + 0.225, y - 0.18, y + 0.18, 0.09, 2), face = roundRect(z - 0.19, z + 0.19, y - 0.15, y + 0.15, 0.08, 2);
              const [p0, p1] = span(e * (BUFFERS - 0.045), e * (BUFFERS - 0.012));
              m.sweep("buffer", "x", head, p0, head, p1);
              if (e > 0) m.sweep("buffer", "x", head, BUFFERS - 0.012, face, BUFFERS); else m.sweep("buffer", "x", face, -BUFFERS, head, -BUFFERS + 0.012);
            });
          });
      });
      m.scope("coupling", () => {
        block(m, "buffer", ...span(X(-0.005), X(0.045)), 0.86, 1.18, -0.115, 0.115);
        surfaceDecal(m, "bolt", faceAt(e, FRAME + 0.045), n, [-0.085, 0.085].flatMap((z) => [0.9, 1.14].map((y) => ngon(6, 0.018, 0, z, y))), 0.003);
        block(m, "steel", ...span(X(0.04), X(0.27)), 0.97, 1.08, -0.045, 0.045);
        m.rod("steel", [X(0.25), 1.04, 0], [X(0.29), 1.17, 0], 0.042, 6);
        for (const z of [-0.08, 0.08]) m.rod("steel", [X(0.16), 1.02, z], [X(0.2), 0.66, z], 0.024, 6);
        m.rod("steel", [X(0.16), 1.02, -0.1], [X(0.16), 1.02, 0.1], 0.03, 6);
        m.rod("steel", [X(0.2), 0.66, -0.15], [X(0.2), 0.66, 0.15], 0.038, 6);
        for (const z of [-0.05, 0.05]) m.rod("steel", [X(0.2), 0.66, z], [X(0.12), 0.94, z], 0.02, 5);
        m.rod("steel", [X(0.2), 0.63, 0], [X(0.18), 0.42, -e * 0.09], 0.02, 5);
      });
      m.scope("hoses", () => {
        for (const z of [-0.47, 0.47]) {
          const pts: Vec3[] = [[X(0.0), 1.05, z], [X(0.09), 1.0, z], [X(0.13), 0.72, z], [X(0.09), 0.5, z], [X(0.03), 0.45, z]];
          tubePath(m, "hose", pts, [0, 0, 1], 0.028);
          block(m, "cock", ...span(X(0.0), X(0.08)), 1.02, 1.09, z - 0.06, z + 0.06);
          m.rod("latch", [X(0.05), 1.08, z + 0.07], [X(0.05), 1.18, z + 0.075], 0.01, 5);
          block(m, "buffer", ...span(X(-0.005), X(0.06)), 0.41, 0.49, z - 0.035, z + 0.035);
        }
      });
      // the bar under each buffer
      m.scope("shunter's rails", () => {
        for (const s of [-1, 1]) {
          tubePath(m, "rail", [[X(-0.01), 0.79, s * 0.85], [X(0.09), 0.79, s * 0.85], [X(0.09), 0.79, s * 1.36], [X(-0.01), 0.79, s * 1.36]], [0, 1, 0], 0.015);
        }
      });
    });
}
/** The part of a convex outline where `f` is not negative. */
function clip(poly: Ring, f: (p: readonly [number, number]) => number): Ring {
  const out: Ring = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]!, b = poly[(i + 1) % poly.length]!, fa = f(a), fb = f(b);
    if (fa >= 0) out.push(a);
    if ((fa > 0 && fb < 0) || (fa < 0 && fb > 0)) { const t = fa / (fa - fb); out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]); }
  }
  return out;
}

export function cd710Under(m: MeshBuilder): void {
  m.scope("frame", () => frame(m));
  m.scope("step wells", () => wells(m));
  m.scope("railings", () => railings(m));
  m.scope("ladders", () => ladders(m));
  m.scope("running gear", () => runningGear(m));
  m.scope("equipment", () => equipment(m));
  ends(m);
}
