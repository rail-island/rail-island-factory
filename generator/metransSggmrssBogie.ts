// The Y25Ls(s)e-K bogie of the Metrans Sggmrss (generator/metransSggmrss.ts), drawn from
// photo-sggmrss-liben-2011-3.jpg at 362 px/m in the axle boxes' plane (1.8 m wheelbase = 651 px):
// the side frame an I-beam 2.94 m long, 0.87 m high over its middle and 0.80 m at its tips, its
// lower edge at 0.69 m over the axle boxes and down to 0.46 m in the middle, with a window
// 0.60..0.78 m high between two ribs; round axlebox covers, bare coil springs 0.29 m either
// side of them on the boxes' wings, the spring caps with the Lenoir link on the inner one, and
// the brake blocks' dark carrier plates on both sides of each wheel.

import { ngon, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Wagon } from "./wagonParts.ts";
import { WAGON_WHEEL_R } from "./wagonParts.ts";
import { plate, side } from "./vehicleParts.ts";

/** Wheelbase, m. */
export const Y25_WHEELBASE = 1.8;
/** The side frame's half length, m. */
export const Y25_HALF = 1.47;
/** The coil springs' distance from the axle along the track. */
const SPRING = 0.29;

/** The side frame's upper edge (dx, y), the edge above the window, the edge below it and the lower edge. */
const TOP: Ring = [[-1.47, 0.795], [-0.95, 0.835], [-0.58, 0.865], [0.58, 0.865], [0.95, 0.835], [1.47, 0.795]];
const UNDER_TOP: Ring = [[-1.47, 0.69], [-0.95, 0.69], [-0.5, 0.775], [0.5, 0.775], [0.95, 0.69], [1.47, 0.69]];
const OVER_LOW: Ring = [[-0.95, 0.69], [-0.5, 0.775], [-0.26, 0.6], [0.26, 0.6], [0.5, 0.775], [0.95, 0.69]];
const LOW: Ring = [[-0.95, 0.69], [-0.66, 0.68], [-0.32, 0.52], [0.32, 0.52], [0.66, 0.68], [0.95, 0.69]];
/** The lower flange's line along the whole frame; its middle hangs to 0.46 m. */
const BELLY: Ring = [[-1.47, 0.69], [-0.66, 0.68], [-0.32, 0.525], [-0.14, 0.475], [0.14, 0.475], [0.32, 0.525], [0.66, 0.68], [1.47, 0.69]];

/** The bogie at model x `xc`; `sections` for the Jacobs bogie carrying two units. */
export function sggmrssBogie(c: Wagon, xc: number, sections?: number[]): void {
  const m = c.m;
  const r = WAGON_WHEEL_R;
  const ay = r * Math.cos(Math.PI / 24);
  const half = Y25_WHEELBASE / 2;
  const at = (ring: Ring, dy = 0): Ring => ring.map(([x, y]): [number, number] => [xc + x, y + dy]);
  m.bogie(() => {
    for (const dx of [-half, half]) m.scope("wheelset", () => c.wheelset(xc + dx, r));
    for (const s of [-1, 1]) {
      const sb = (mat: string, x0: number, x1: number, y0: number, y1: number, a: number, b: number) => c.sideBox(mat, s, xc + x0, xc + x1, y0, y1, a, b);
      m.scope("side frame", () => {
        const web = side(s, 1.0, 1.035);
        plate(m, "bogie", at(TOP, -0.01), at(UNDER_TOP), ...web);
        plate(m, "bogie", at(OVER_LOW), at(LOW), ...web);
        plate(m, "bogie", at([[-0.32, 0.52], [-0.14, 0.52], [0.14, 0.52], [0.32, 0.52]]), at([[-0.32, 0.5], [-0.14, 0.46], [0.14, 0.46], [0.32, 0.5]]), ...web);
        // the flanges standing proud of the web, and the window's rim
        plate(m, "bogieEdge", at(TOP), at(TOP, -0.024), ...side(s, 0.93, 1.1));
        plate(m, "bogieEdge", at(BELLY), at(BELLY, -0.022), ...side(s, 0.93, 1.1));
        plate(m, "bogieEdge", at([[-0.5, 0.768], [-0.27, 0.606], [0.27, 0.606], [0.5, 0.768]]), at([[-0.5, 0.75], [-0.27, 0.582], [0.27, 0.582], [0.5, 0.75]]), ...side(s, 1.005, 1.065));
        // the ribs: two across the window, one over each axle box's inner side, the end plates
        for (const d of [-0.17, 0.17]) sb("bogie", d - 0.012, d + 0.012, 0.59, 0.785, 0.95, 1.07);
        for (const g of [-1, 1]) {
          sb("bogieEdge", g * 0.62 - 0.01, g * 0.62 + 0.01, 0.7, 0.845, 1.03, 1.085);
          sb("bogie", g * 1.476 - (g > 0 ? 0.03 : 0), g * 1.476 + (g > 0 ? 0 : 0.03), 0.68, 0.78, 0.94, 1.09);
        }
      });
      for (const dx of [-half, half]) {
        const g = Math.sign(dx);
        m.scope("axle box", () => {
          // the box with its round cover and end cap, the wings under the springs and the keel plate
          const z = side(s, 0.84, 1.07), cover = side(s, 1.07, 1.125), cap = side(s, 1.125, 1.145);
          const body: Ring = [[xc + dx - 0.17, 0.33], [xc + dx + 0.17, 0.33], [xc + dx + 0.16, 0.56], [xc + dx + 0.07, 0.63], [xc + dx - 0.07, 0.63], [xc + dx - 0.16, 0.56]];
          m.sweep("bogie", "z", body, z[0], body, z[1]);
          const ring = ngon(14, 0.148, 0, xc + dx, ay), small = ngon(8, 0.045, 0, xc + dx, ay);
          m.sweep("axlebox", "z", ring, cover[0], ring, cover[1]);
          m.sweep("bogie", "z", small, cap[0], small, cap[1]);
          sb("bogie", dx - 0.39, dx + 0.39, 0.325, 0.35, 0.92, 1.1);
          const keel: Ring = [[xc + dx - 0.25, 0.262], [xc + dx + 0.25, 0.262], [xc + dx + 0.29, 0.326], [xc + dx - 0.29, 0.326]];
          const k = side(s, 0.985, 1.03);
          m.sweep("bogie", "z", keel, k[0], keel, k[1]);
          // the strap from the box up to the side frame
          sb("bogieEdge", dx - 0.03, dx + 0.03, 0.6, 0.79, 1.07, 1.1);
          sb("bogieEdge", dx - 0.075, dx + 0.075, 0.765, 0.8, 1.036, 1.095);
        });
        m.scope("springs", () => {
          for (const e of [-1, 1]) {
            const x = xc + dx + e * SPRING, z = s * 1.01;
            spring(m, x, z, 0.35, 0.585);
            // the cap on the spring: the outer one a deep housing, the inner one short with the Lenoir link
            const outer = e === g;
            const cap = ngon(10, 0.1, Math.PI / 10, x, z), foot = outer ? 0.53 : 0.57;
            m.prism("bogie", cap, foot, 0.685);
            m.cap("bogie", cap, foot, false);
          }
          // the Lenoir link leaning on the inner cap's face
          const lx = xc + dx - g * 0.27;
          const link: Ring = [[lx + g * 0.055, 0.42], [lx + g * 0.005, 0.4], [lx - g * 0.035, 0.57], [lx + g * 0.015, 0.59]];
          const [p, q] = side(s, 1.1, 1.13);
          m.sweep("bogieEdge", "z", link, p, link, q);
        });
        m.scope("brake blocks", () => {
          for (const e of [-1, 1]) {
            // the block on the tread, and its carrier plate leaning with the wheel
            const X = (d: number) => xc + dx + e * d;
            const shoe: Ring = [[X(0.475), 0.34], [X(0.43), 0.24], [X(0.485), 0.22], [X(0.535), 0.34], [X(0.535), 0.55], [X(0.485), 0.62], [X(0.44), 0.6], [X(0.475), 0.52]];
            for (const [i, j, k, l] of [[0, 1, 2, 3], [7, 0, 3, 4], [6, 7, 4, 5]] as const) {
              const quad: Ring = [shoe[i]!, shoe[j]!, shoe[k]!, shoe[l]!];
              const b = side(s, 0.68, 0.79);
              m.sweep("shoe", "z", quad, b[0], quad, b[1]);
            }
            const carrier: Ring = [[X(0.47), 0.24], [X(0.54), 0.26], [X(0.64), 0.5], [X(0.6), 0.66], [X(0.5), 0.66]];
            const b = side(s, 0.81, 0.86);
            m.sweep("underframe", "z", carrier, b[0], carrier, b[1]);
          }
        });
      }
      m.scope("side bearer", () => sb("bogie", -0.13, 0.13, 0.74, 0.865, 0.72, 0.9));
    }
    m.scope("bolster", () => {
      c.box("bogie", xc - 0.24, xc + 0.24, 0.52, 0.74, -1.0, 1.0);
      for (const g of [-1, 1]) c.box("bogie", xc + g * 1.455 - 0.035, xc + g * 1.455 + 0.035, 0.68, 0.76, -0.94, 0.94);
      // the brake beams between the blocks of each wheelset and the lever joining them
      for (const dx of [-half, half]) for (const e of [-1, 1]) {
        const xb = xc + dx + e * 0.57;
        c.box("underframe", xb - 0.03, xb + 0.03, 0.4, 0.47, -0.81, 0.81);
      }
      c.box("underframe", xc - 0.34, xc + 0.34, 0.42, 0.45, 0.1, 0.16);
    });
  }, sections ? { sections } : {});
}

/** A bare coil spring: a four-sided wire wound round a dark inner coil. */
function spring(m: Wagon["m"], x: number, z: number, y0: number, y1: number): void {
  m.prism("springDark", ngon(6, 0.05, 0, x, z), y0, y1);
  const turns = 3.5, seg = 8, n = turns * seg, w = 0.021;
  // the wire's section i, its four corners round the wire: out, up, in, down
  const section = (i: number): Vec3[] => {
    const a = (i / seg) * Math.PI * 2;
    const y = y0 + 0.02 + ((y1 - y0 - 0.04) * i) / n;
    return [0, 1, 2, 3].map((k): Vec3 => {
      const q = 0.078 + w * Math.cos((k * Math.PI) / 2);
      return [x + q * Math.cos(a), y + w * Math.sin((k * Math.PI) / 2), z + q * Math.sin(a)];
    });
  };
  for (let i = 0; i < n; i++) {
    const p = section(i), q = section(i + 1);
    for (let k = 0; k < 4; k++) m.quad("spring", p[k]!, p[(k + 1) % 4]!, q[(k + 1) % 4]!, q[k]!);
  }
}

/** A closed ring of wire about the z axis through `c`: a handwheel's rim. */
export function ringWire(m: Wagon["m"], mat: string, c: Vec3, radius: number, w: number): void {
  const n = 18;
  const section = (i: number): Vec3[] => {
    const a = ((i % n) / n) * Math.PI * 2;
    return [0, 1, 2, 3].map((k): Vec3 => {
      const q = radius + w * Math.cos((k * Math.PI) / 2);
      return [c[0] + q * Math.cos(a), c[1] + q * Math.sin(a), c[2] + w * Math.sin((k * Math.PI) / 2)];
    });
  };
  for (let i = 0; i < n; i++) {
    const p = section(i), q = section(i + 1);
    for (let k = 0; k < 4; k++) m.quad(mat, p[k]!, q[k]!, q[(k + 1) % 4]!, p[(k + 1) % 4]!);
  }
}
