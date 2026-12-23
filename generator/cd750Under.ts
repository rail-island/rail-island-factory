// The running gear and buffer beams of the "Brejlovec" (CD 750 / 753 / 754 and the CD Cargo
// 753.7): the frame with its deep ends, the plough wrapped round them, the rectangular
// buffers, lamps, plate and hoses, the Bo'Bo' bogies with their belly-shaped frames, the
// box tank and the two air reservoirs lying across. Measured as cd750Body.ts, whose
// frame of reference this uses; the tank on photo-cd-class-754-detail-side-view.jpg.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { coil } from "./cd163.ts";
import { along, block, extrude, lerpTable, plate, rect, side } from "./dieselParts.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { quadTris } from "./cd750Body.ts";

/** The buffer beam's front, the frame's half width, its top, its lower edge along the machine room and at the ends. */
const BEAM = 7.72;
const HALF = 1.5;
const TOP = 1.65;
const SILL = 1.23;
const DEEP = 0.92;
/** The beam's flat front reaches |z| 1.18; its corner runs back to the side at 7.24. */
const CORNER: readonly [number, number] = [1.18, 7.24];

export interface UnderPaint {
  frame: string;
  plough: string;
  ploughStripes?: string;
  ploughFoot?: string;
  ploughFootSplit?: boolean;
  plate: string;
  plateInk: string;
  gear: string;
  tank: string;
  reservoir: string;
  bogieEdge?: string;
  bufferEdge?: string;
  number: string;
  /** The second pair of lamps: red on the 750, 753 and 754, clear on the 753.7. */
  tailLamps: string;
  /** The red lamps stand outside the clear ones (753 360, 754 016 and 754 046 against 750 330 and 754 045). */
  redOutside?: boolean;
  overBuffers: number;
  /** The small treads over the buffers and on the plough (753.7). */
  treads?: boolean;
}

/** The frame: a 0.42 m sill along the machine room, 0.73 m deep round each end behind a slanted edge. */
export function frame(m: MeshBuilder, l: UnderPaint): void {
  const [cz, cx] = CORNER;
  const plan: Ring = [[BEAM, -cz], [cx, -HALF], [-cx, -HALF], [-BEAM, -cz], [-BEAM, cz], [-cx, HALF], [cx, HALF], [BEAM, cz]];
  m.scope("sill", () => {
    m.prism(l.frame, plan, SILL, TOP, false);
    m.cap(l.frame, plan, TOP, true);
    m.cap("underframe", plan, SILL, false);
  });
  for (const e of [1, -1])
    m.scope(e > 0 ? "front end" : "rear end", () => {
      // the deep part: its rear edge leans from 6.46 at the sill to 6.7 at the foot
      const at = (x: number, y: number, z: number): Vec3 => [e * x, y, z];
      m.facets(l.frame, quadTris(at(BEAM, DEEP, -cz), at(BEAM, DEEP, cz), at(BEAM, SILL, cz), at(BEAM, SILL, -cz)), [e, 0, 0]);
      for (const s of [1, -1]) {
        m.facets(l.frame, quadTris(at(BEAM, DEEP, s * cz), at(cx, DEEP, s * HALF), at(cx, SILL, s * HALF), at(BEAM, SILL, s * cz)), [e, 0, s]);
        m.facets(l.frame, quadTris(at(cx, DEEP, s * HALF), at(6.7, DEEP, s * HALF), at(6.5, SILL, s * HALF), at(cx, SILL, s * HALF)), [0, 0, s]);
        // the inner faces and the rear edge
        const zi = HALF - 0.12;
        m.facets("underframe", quadTris(at(cx, DEEP, s * zi), at(6.7, DEEP, s * zi), at(6.5, SILL, s * zi), at(cx, SILL, s * zi)), [0, 0, -s]);
        m.facets(l.frame, quadTris(at(6.7, DEEP, s * HALF), at(6.7, DEEP, s * zi), at(6.5, SILL, s * zi), at(6.5, SILL, s * HALF)), [-e, 0, 0]);
      }
      const foot: Ring = [[BEAM, -cz], [cx, -HALF], [6.7, -HALF], [6.7, HALF], [cx, HALF], [BEAM, cz]];
      m.cap("underframe", foot.map(([x, z]): [number, number] => [e * x, e * z]), DEEP, false);
      m.facets("underframe", quadTris(at(6.7, DEEP, -1.38), at(6.7, DEEP, 1.38), at(6.7, SILL, 1.38), at(6.7, SILL, -1.38)), [-e, 0, 0]);
    });
}

/** The lamps and the number plate on the buffer beam at end e. */
export function beamFace(m: MeshBuilder, e: number, l: UnderPaint): void {
  m.scope("lamps", () => {
    const [head, tail] = l.redOutside ? [0.628, 0.884] : [0.884, 0.628];
    for (const [z, mat, name] of [[e * head, "lampHead", "head lamp"], [-e * head, "lampHead", "head lamp"], [e * tail, l.tailLamps, "tail lamp"], [-e * tail, l.tailLamps, "tail lamp"]] as const)
      m.scope(name, () => {
        const rim = ngon(14, 0.105, 0, z, 1.45), lens = ngon(14, 0.082, 0, z, 1.45);
        m.scope("rim", () => extrude(m, "steel", "x", rim, along(e, BEAM - 0.01, BEAM + 0.05)));
        m.scope("lens", () => extrude(m, mat, "x", lens, along(e, BEAM + 0.05, BEAM + 0.06)));
      });
  });
  m.scope("number plate", () => {
    const at = (u: number, v: number, d: number): Vec3 => [e * (BEAM + d), v, -e * u];
    extrude(m, l.plateInk, "x", rect(-0.44, 1.352, 0.44, 1.552), along(e, BEAM - 0.01, BEAM + 0.02));
    m.facets(l.plate, quadTris(at(-0.427, 1.364, 0.024), at(0.427, 1.364, 0.024), at(0.427, 1.54, 0.024), at(-0.427, 1.54, 0.024)), [e, 0, 0]);
    const w = 0.07, gap = 0.018, tw = strokeWidth(l.number, w, gap);
    m.facets(l.plateInk, strokeText(l.number, -tw / 2, 1.385, 0.134, w, gap, false).map(([u, v]) => at(u, v, 0.028)), [e, 0, 0]);
  });
}

/** The plough, buffers, coupling and hoses at end e. */
export function lowerEnd(m: MeshBuilder, e: number, l: UnderPaint): void {
  plough(m, e, l);
  for (const z of [-0.875, 0.875])
    m.scope(z * e < 0 ? "left buffer" : "right buffer", () => {
      const y = 1.08;
      m.scope("socket", () => {
        extrude(m, "gearDark", "x", rect(z - 0.17, y - 0.17, z + 0.17, y + 0.17), along(e, BEAM, BEAM + 0.05));
        extrude(m, "gearDark", "x", ngon(12, 0.115, 0, z, y), along(e, BEAM + 0.05, l.overBuffers - 0.06));
      });
      // the rectangular head, its corners clipped, its upright edges painted on some engines
      const x = along(e, l.overBuffers - 0.06, l.overBuffers);
      const k = 0.31;
      m.scope("head", () => {
        extrude(m, "gearDark", "x", rect(z - k, y - 0.18, z + k, y + 0.18), x);
        for (const d of [-1, 1]) extrude(m, l.bufferEdge ?? "gearDark", "x", [[z + d * k, y - 0.18], [z + d * (k + 0.05), y - 0.14], [z + d * (k + 0.05), y + 0.14], [z + d * k, y + 0.18]], x);
      });
    });
  m.scope("coupling", () => {
    block(m, "gearDark", ...along(e, BEAM, BEAM + 0.07), 0.95, 1.23, -0.17, 0.17);
    block(m, "steel", ...along(e, BEAM + 0.07, BEAM + 0.34), 1.05, 1.13, -0.035, 0.035);
    block(m, "steel", ...along(e, BEAM + 0.27, BEAM + 0.34), 1.13, 1.2, -0.035, 0.035);
    // the screw coupling hanging from the hook
    m.rod("steel", [e * (BEAM + 0.24), 1.07, -0.09], [e * (BEAM + 0.2), 0.68, -0.05], 0.022, 6);
    m.rod("steel", [e * (BEAM + 0.24), 1.07, 0.09], [e * (BEAM + 0.2), 0.68, 0.05], 0.022, 6);
    m.rod("steel", [e * (BEAM + 0.2), 0.68, -0.09], [e * (BEAM + 0.2), 0.68, 0.09], 0.035, 6);
  });
  m.scope("hoses", () => {
    for (const [z, z1] of [[-0.38, -0.5], [-0.52, -0.62], [0.38, 0.5], [0.52, 0.62]] as const) {
      const p: Vec3[] = [[e * (BEAM + 0.02), 1.2, z], [e * (BEAM + 0.13), 1.16, z], [e * (BEAM + 0.17), 0.78, z1], [e * (BEAM + 0.1), 0.6, (z + z1) / 2]];
      for (let i = 1; i < p.length; i++) m.rod(i === 1 ? "hose" : "rubber", p[i - 1]!, p[i]!, 0.026, 5, i !== 2);
    }
  });
  if (l.treads)
    m.scope("treads", () => {
      for (const z of [-0.86, 0.86]) {
        block(m, "steel", ...along(e, BEAM, BEAM + 0.24), 1.285, 1.305, z - 0.25, z + 0.25);
        block(m, "steel", ...along(e, BEAM - 0.06, BEAM + 0.16), 0.47, 0.49, z - 0.02 - 0.2, z - 0.02 + 0.24);
      }
    });
}

/** The plough: a skirt under the beam, back along the sides, its foot rising from 0.24 m at the front to the rear edge. */
function plough(m: MeshBuilder, e: number, l: UnderPaint): void {
  // the perimeter from the centre line: (distance, X, |z|) at the top; the foot stands 0.04 m in
  const path: ReadonlyArray<readonly [number, number, number]> = [[0, BEAM - 0.03, 0], [1.16, BEAM - 0.03, 1.16], [1.7, 7.23, 1.46], [2.17, 6.76, 1.46]];
  const foot = (t: number): number => lerpTable([[0, 0.24], [1.16, 0.24], [1.7, 0.3], [2.17, 0.62]], t);
  const at = (s: number, t: number, y: number, d: number): Vec3 => {
    const x = lerpTable(path.map((p) => [p[0], p[1]] as const), t), z = lerpTable(path.map((p) => [p[0], p[2]] as const), t);
    const lean = 0.05 * ((DEEP - y) / (DEEP - 0.24));
    const nx = t < 1.16 ? 1 : t < 1.7 ? 0.53 : 0, nz = t < 1.16 ? 0 : t < 1.7 ? 0.85 : 1;
    return [e * (x + nx * (d - lean)), y, s * (z + nz * (d - lean * 0.6))];
  };
  const normal = (s: number, t: number): Vec3 => (t < 1.16 ? [e, 0, 0] : t < 1.7 ? [e, 0, s] : [0, 0, s]);
  m.scope("plough", () => {
    for (const s of [1, -1])
      for (let i = 1; i < path.length; i++) {
        const [t0, t1] = [path[i - 1]![0] + 1e-9, path[i]![0] - 1e-9], n = normal(s, (t0 + t1) / 2);
        m.facets(l.plough, quadTris(at(s, t0, foot(t0), 0), at(s, t1, foot(t1), 0), at(s, t1, DEEP, 0), at(s, t0, DEEP, 0)), n);
        m.facets("underframe", quadTris(at(s, t0, foot(t0), -0.03), at(s, t1, foot(t1), -0.03), at(s, t1, DEEP, -0.03), at(s, t0, DEEP, -0.03)), [-n[0], 0, -n[2]]);
        m.facets(l.plough, quadTris(at(s, t0, foot(t0), 0), at(s, t1, foot(t1), 0), at(s, t1, foot(t1), -0.03), at(s, t0, foot(t0), -0.03)), [0, -1, 0]);
      }
  });
  const strip = (mat: string, s: number, t0: number, t1: number, y0: (t: number) => number, y1: number, d: number) =>
    m.facets(mat, quadTris(at(s, t0, y0(t0), d), at(s, t1, y0(t1), d), at(s, t1, y1, d), at(s, t0, y1, d)), normal(s, (t0 + t1) / 2));
  if (l.ploughStripes)
    m.scope("plough stripes", () => {
      for (const s of [1, -1])
        for (const t of [0.1, 0.33, 0.56, 0.79, 1.02, 1.25, 1.48, 1.77, 2.0]) {
          const y0 = l.ploughFoot && t < 1.1 ? () => 0.39 : (u: number) => foot(u) + 0.004;
          strip(l.ploughStripes!, s, t, Math.min(t + 0.115, t < 1.16 ? 1.155 : t < 1.7 ? 1.695 : 2.165), y0, DEEP, 0.006);
        }
    });
  if (l.ploughFoot)
    m.scope("plough foot", () => {
      for (const s of [1, -1]) strip(l.ploughFoot!, s, l.ploughFootSplit ? 0.17 : 0.0, 1.13, () => 0.245, 0.385, 0.006);
    });
}

// ---------------------------------------------------------------------------
// The bogies and the underframe

/** The bogie frame's lower edge by the distance from its pivot: a deep belly between the axles, arches at the ends. */
const BELLY: ReadonlyArray<readonly [number, number]> = [[-1.78, 0.64], [-1.5, 0.64], [-0.95, 0.56], [-0.48, 0.37], [0.48, 0.37], [0.95, 0.56], [1.5, 0.64], [1.78, 0.64]];

/** A bogie about xc: 2.4 m between the axles, 1.0 m wheels. */
export function bogieOf(m: MeshBuilder, xc: number, l: UnderPaint): void {
  const n = 20, r = 0.5, ay = r * Math.cos(Math.PI / n);
  m.bogie(() => {
    for (const dx of [-1.2, 1.2])
      m.scope("wheelset", () => {
        const x = xc + dx;
        const axle = ngon(8, 0.08, 0, x, ay);
        m.sweep("steel", "z", axle, -0.9, axle, 0.9);
        for (const s of [-1, 1]) {
          extrude(m, "steel", "z", ngon(n, r, Math.PI / n, x, ay), side(s, 0.665, 0.8));
          extrude(m, "wheel", "z", ngon(16, r * 0.82, 0, x, ay), side(s, 0.8, 0.82));
          m.scope("axle box", () => {
            extrude(m, l.gear, "z", ngon(8, 0.29, Math.PI / 8, x, ay), side(s, 0.9, 1.07));
            extrude(m, l.gear, "z", ngon(12, 0.17, Math.PI / 12, x, ay), side(s, 1.07, 1.2));
          });
          m.scope("box cover", () => extrude(m, "gearDark", "z", ngon(10, 0.11, 0, x, ay), side(s, 1.2, 1.235)));
        }
      });
    m.scope("frame", () => {
      for (const s of [-1, 1]) {
        const top = BELLY.map(([x], i): [number, number] => [xc + x, i === 0 || i === BELLY.length - 1 ? 0.8 : 0.87]);
        plate(m, l.gear, top, BELLY.map(([x, y]): [number, number] => [xc + x, y]), ...side(s, 1.02, 1.14));
        if (l.bogieEdge)
          m.scope("edge", () => {
            for (let i = 2; i < BELLY.length - 1; i++) {
              const [a, b] = [BELLY[i - 1]!, BELLY[i]!];
              const p = (q: readonly [number, number], d: number): Vec3 => [xc + q[0], q[1] + d, s * 1.144];
              m.facets(l.bogieEdge!, quadTris(p(a, 0.003), p(b, 0.003), p(b, 0.033), p(a, 0.033)), [0, 0, s]);
            }
          });
      }
      for (const dx of [-0.4, 0.4]) block(m, "gearDark", xc + dx - 0.1, xc + dx + 0.1, 0.6, 0.84, -1.02, 1.02);
      for (const dx of [-1.72, 1.72]) block(m, "gearDark", xc + dx - 0.05, xc + dx + 0.05, 0.66, 0.78, -1.02, 1.02);
    });
    m.scope("primary suspension", () => {
      for (const dx of [-1.62, 1.62]) for (const s of [-1, 1]) coil(m, "spring", xc + dx, s * 1.2, 0.42, 0.78, 0.085, 3, 8);
    });
    m.scope("secondary suspension", () => {
      // rubber stacks between the bogie frame and the sill
      for (const s of [-1, 1]) for (const dx of [-0.36, 0.36]) {
        for (const [y0, y1, q] of [[0.84, 0.95, 0.15], [0.95, 1.08, 0.12], [1.08, 1.23, 0.15]] as const) m.prism("rubber", ngon(10, q, 0, xc + dx, s * 1.12), y0, y1);
        block(m, "gearDark", xc + dx - 0.13, xc + dx + 0.13, 0.8, 0.86, ...side(s, 0.95, 1.2));
      }
    });
    m.scope("brake cylinders", () => {
      for (const s of [-1, 1]) for (const dx of [-0.72, 0.72]) extrude(m, "gearDark", "z", ngon(10, 0.09, 0, xc + dx, 0.93), side(s, 0.84, 1.1));
    });
    m.scope("traction motors", () => {
      for (const dx of [-0.68, 0.68]) extrude(m, "gearDark", "z", ngon(10, 0.27, 0, xc + dx, 0.56), [-0.5, 0.5]);
    });
  });
}

/** The box tank with its two battery doors and the air reservoirs lying across ahead of it and behind. */
export function underframe(m: MeshBuilder, l: UnderPaint): void {
  const [x0, x1] = [-1.61, 1.67];
  m.scope("fuel tank", () => {
    const sec: Ring = [[-1.28, 0.42], [-1.12, 0.25], [1.12, 0.25], [1.28, 0.42], [1.28, 1.08], [-1.28, 1.08]];
    m.sweep(l.tank, "x", sec, x0, sec, x1);
    for (const s of [-1, 1]) {
      const z = (d: number) => side(s, 1.28, 1.28 + d);
      // two doors between the clipped corners, each with a vent and its latches
      for (const [a, b] of [[-1.0, 0.13], [0.15, 1.28]] as const) {
        block(m, l.tank, a, b, 0.44, 1.1, ...z(0.02));
        const c = (a + b) / 2;
        for (const y of [0.92, 0.955]) block(m, "gearDark", c - 0.17, c + 0.17, y, y + 0.02, ...side(s, 1.29, 1.32));
        for (const x of [a + 0.17, b - 0.17]) block(m, "hose", x - 0.015, x + 0.015, 0.96, 1.07, ...side(s, 1.29, 1.325));
      }
    }
  });
  m.scope("air reservoirs", () => {
    for (const x of [-2.22, 2.2]) {
      const q = ngon(14, 0.25, 0, x, 0.735), cap = ngon(14, 0.17, 0, x, 0.735);
      m.sweep(l.reservoir, "z", q, -1.2, q, 1.2, false);
      m.sweep(l.reservoir, "z", cap, -1.28, q, -1.2);
      m.sweep(l.reservoir, "z", q, 1.2, cap, 1.28);
      for (const s of [-1, 1]) block(m, "gearDark", x - 0.03, x + 0.03, 0.95, 1.23, ...side(s, 0.9, 0.96));
    }
  });
  m.scope("sand and control boxes", () => {
    for (const s of [-1, 1]) block(m, "gearDark", 2.5, 2.72, 0.75, 1.23, ...side(s, 1.05, 1.3));
  });
}
