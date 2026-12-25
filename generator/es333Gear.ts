// What the rebuilt Renfe 333 (es333.ts) carries below and above its skin (es333Body.ts), measured through the same cameras:
// the end plate 0.3 m behind the face with the oblong buffers (0.78 x 0.42 m, blunt outside, cut to a corner inside)
// standing out on their casings, a plough of its own folded forward under them, the skirt behind the face that ends in an
// arch over the first wheel; the two GM three-axle bogies (centres 14.2 m apart, axles 2.0 m, 1,016 mm wheels) with coil
// springs at every axle box and four tall flexicoil springs under gussets on the sill; the deep tank between them behind
// battery boxes in the body's colour; and on the roof the fans, the louvre's hump and the silencer.
// Metres, +X forward, wheel contact at y = 0. No `node:` imports.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { sweepZ } from "./czElectricKit.ts";
import { coil } from "./cd163.ts";
import { exhaust } from "./dieselParts.ts";
import { block, side } from "./vehicleParts.ts";
import { HW, ROOF, ROOF_HW, SILL } from "./es333Body.ts";

type Pt = [number, number];

/** Half the length over the buffers; the buffers' axis. */
export const HALF = 22.33 / 2;
export const BUFFER = { y: 1.05, z: 0.99 } as const;
/** The end plate behind the face, the plough's foot. */
const PLATE = 10.5;
export const PLOUGH = { y: 0.155, half: 1.06, x: 10.77 } as const;

const quad = (out: Vec3[], a: Vec3, b: Vec3, c: Vec3, d: Vec3): void => { out.push(a, b, c, a, c, d); };

// --- the front end -------------------------------------------------------------------------------

/** The skirt under the cab side, from the end plate back to its arch over the first wheel. */
function skirt(m: MeshBuilder, mat: string): void {
  for (const s of [1, -1])
    m.scope(s > 0 ? "right skirt" : "left skirt", () => {
      const low: Pt[] = [[PLATE, 0.86], [10.04, 0.86], [9.98, 1.0], [9.89, 1.14], [9.77, 1.25], [9.6, SILL]], z = 1.405;
      const out: Vec3[] = [], back: Vec3[] = [], edge: Vec3[] = [];
      for (let i = 1; i < low.length; i++) {
        const [a, b] = [low[i - 1]!, low[i]!];
        quad(out, [a[0], a[1], s * z], [b[0], b[1], s * z], [b[0], SILL, s * z], [a[0], SILL, s * z]);
        quad(back, [a[0], a[1], s * (z - 0.05)], [b[0], b[1], s * (z - 0.05)], [b[0], SILL, s * (z - 0.05)], [a[0], SILL, s * (z - 0.05)]);
        quad(edge, [a[0], a[1], s * z], [b[0], b[1], s * z], [b[0], b[1], s * (z - 0.05)], [a[0], a[1], s * (z - 0.05)]);
      }
      m.facets(mat, out, [0, 0, s]);
      m.facets("underframe", back, [0, 0, -s]);
      m.facets(mat, edge, [-0.4, -1, 0]);
      // the socket box on it
      block(m, "skirtBox", 10.16, 10.4, 1.08, 1.27, ...side(s, z, z + 0.05));
    });
}

function endPlate(m: MeshBuilder): void {
  m.scope("end plate", () => {
    block(m, "beam", PLATE - 0.12, PLATE, 0.6, SILL - 0.002, -1.4, 1.4);
    // the ribs either side of the drawgear, and its two cross bars
    for (const s of [-1, 1]) {
      block(m, "beamLight", PLATE, PLATE + 0.1, 0.86, 1.31, ...side(s, 0.385, 0.42));
      block(m, "beamLight", PLATE, PLATE + 0.1, 0.8, 1.31, ...side(s, 0.72, 0.75));
    }
    for (const y of [1.02, 1.2]) block(m, "beamLight", PLATE + 0.04, PLATE + 0.08, y, y + 0.05, -0.385, 0.385);
  });
}

/** The plough: a blade folded along its middle, its outer corners cut away down to the foot. */
function plough(m: MeshBuilder): void {
  m.scope("plough", () => {
    for (const s of [1, -1])
      m.scope(s > 0 ? "right" : "left", () => {
        const top: Vec3 = [10.56, 0.74, 0], foot: Vec3 = [PLOUGH.x, PLOUGH.y, 0];
        const out: Vec3 = [10.44, 0.74, s * 1.38], elbow: Vec3 = [10.5, 0.58, s * 1.38], toe: Vec3 = [10.68, PLOUGH.y, s * PLOUGH.half];
        const line = [top, out, elbow, toe, foot];
        m.facets("plough", [top, out, elbow, top, elbow, toe, top, toe, foot], [1, 0.35, s * 0.1]);
        const back = line.map((q): Vec3 => [q[0] - 0.05, q[1], q[2]]);
        m.facets("underframe", [back[0]!, back[1]!, back[2]!, back[0]!, back[2]!, back[3]!, back[0]!, back[3]!, back[4]!], [-1, -0.35, 0]);
        const rim: Vec3[] = [];
        for (let i = 2; i < line.length; i++) quad(rim, line[i - 1]!, line[i]!, back[i]!, back[i - 1]!);
        m.facets("beamLight", rim, [0, -1, s * 0.6]);
        // the stay that carries it
        m.rod("underframe", [10.42, 0.62, s * 0.9], [10.6, 0.3, s * 0.85], 0.03, 5);
      });
    block(m, "beam", 10.38, 10.54, 0.6, 0.78, -1.2, 1.2);
  });
}

function buffers(m: MeshBuilder): void {
  const { y, z } = BUFFER;
  for (const s of [1, -1])
    m.scope(s > 0 ? "right buffer" : "left buffer", () => {
      // the casing, its cover standing over the plate, the plunger
      block(m, "beamLight", PLATE, 10.86, 0.9, 1.2, ...side(s, z - 0.17, z + 0.17));
      block(m, "beamLight", PLATE, 11.0, 1.24, 1.275, ...side(s, z - 0.24, z + 0.24));
      m.sweep("steel", "x", ngon(12, 0.13, 0, s * z, y), 10.86, ngon(12, 0.13, 0, s * z, y), 11.09);
      const plate: Pt[] = [[-0.21, 0.205], [0.33, 0.205], [0.385, 0.14], [0.395, -0.12], [0.345, -0.2], [-0.27, -0.205], [-0.365, -0.05]];
      const at = (k: number): Ring => plate.map(([a, b]): Pt => [s * (z + 0.015 + (a - 0.015) * k), y + b * k]);
      m.sweep("bufferPlate", "x", at(0.97), HALF - 0.075, at(1), HALF - 0.03);
      m.sweep("bufferPlate", "x", at(1), HALF - 0.03, at(0.86), HALF - 0.004);
      // the greased middle and the bolt hole
      const dot = (r: number, n: number, x: number): Vec3[] => { const q = ngon(n, r, Math.PI / n, s * z, y); return q.flatMap((p, i) => (i > 0 && i + 1 < n ? [q[0]!, p, q[i + 1]!] : [])).map(([a, b]): Vec3 => [x, b, a]); };
      m.facets("grease", dot(0.15, 10, HALF - 0.002), [1, 0, 0]);
      m.facets("underframe", dot(0.028, 6, HALF), [1, 0, 0]);
    });
}

function coupling(m: MeshBuilder): void {
  m.scope("coupling", () => {
    block(m, "steel", PLATE, 10.76, 1.0, 1.12, -0.05, 0.05);
    const hook: Ring = [[10.72, 0.97], [10.86, 0.98], [10.91, 1.08], [10.86, 1.17], [10.72, 1.14]];
    sweepZ(m, "steel", hook, [-0.04, 0.04]);
    for (const z of [-0.075, 0.075]) m.rod("steel", [10.86, 1.07, z], [10.89, 0.78, z], 0.022, 5);
    m.rod("steel", [10.89, 0.77, -0.12], [10.89, 0.77, 0.12], 0.034, 6);
    m.rod("steel", [10.89, 0.77, 0], [10.86, 0.52, 0], 0.028, 6);
    m.rod("steel", [10.86, 0.52, -0.09], [10.86, 0.52, 0.09], 0.028, 6);
    m.rod("reflector", [10.88, 0.5, 0], [10.89, 0.38, 0], 0.018, 5);
  });
  m.scope("hoses", () => {
    for (const s of [-1, 1])
      for (const z of [0.47, 0.66]) {
        const line: Vec3[] = [[PLATE, 0.93, s * z], [10.66, 0.93, s * z], [10.78, 0.8, s * z], [10.86, 0.56, s * z], [10.85, 0.38, s * (z - 0.03)], [10.79, 0.34, s * (z - 0.08)]];
        for (let i = 1; i < line.length; i++) m.rod(i === 1 ? "sockets" : i === 5 ? "steel" : "rubber", line[i - 1]!, line[i]!, i === 1 ? 0.036 : 0.026, i === 1 ? 5 : 4);
        m.rod("sockets", [10.62, 0.95, s * z], [10.64, 1.04, s * (z + 0.02)], 0.013, 4);
      }
  });
}

/** Everything below the face at the +X end. */
export function frontEnd(m: MeshBuilder, skirtMat: string): void {
  skirt(m, skirtMat);
  endPlate(m);
  plough(m);
  buffers(m);
  coupling(m);
}

// --- running gear --------------------------------------------------------------------------------

/** The bogies' centres, the axles' pitch, the wheels; the tall springs stand midway between the axles. */
export const PIVOT = 7.1, AXLES = 2.0, WHEEL_R = 0.508;
export const FLEXICOIL = { dx: 1.0, z: 1.4, r: 0.15, y: [0.68, 1.29] as Pt } as const;

function wheelset(m: MeshBuilder, x: number): void {
  const N = 20, y = WHEEL_R * Math.cos(Math.PI / N);
  m.scope("wheelset", () => {
    sweepZ(m, "steel", ngon(8, 0.09, 0, x, y), [-0.68, 0.68]);
    for (const s of [-1, 1]) {
      sweepZ(m, "wheel", ngon(N, WHEEL_R, Math.PI / N, x, y), side(s, 0.665, 0.8));
      sweepZ(m, "rust", ngon(14, WHEEL_R * 0.82, 0, x, y), side(s, 0.8, 0.812));
      sweepZ(m, "steel", ngon(8, 0.13, 0, x, y), side(s, 0.812, 1.0));
    }
  });
}

function bogieGear(m: MeshBuilder): void {
  const y = WHEEL_R;
  for (const i of [-1, 0, 1]) wheelset(m, PIVOT + i * AXLES);
  m.scope("frame", () => {
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right" : "left", () => {
        // the deep side frame: straight over the wheels, dropping between them and at its ends
        const beam: Ring = [[PIVOT - 2.62, 0.96], [PIVOT + 2.62, 0.96], [PIVOT + 2.5, 1.17], [PIVOT - 2.5, 1.17]];
        sweepZ(m, "bogie", beam, side(s, 1.0, 1.2));
        for (const k of [-1, 1]) {
          const mid = PIVOT + k * AXLES * 0.5;
          sweepZ(m, "bogie", [[mid - 0.42, 0.96], [mid - 0.32, 0.52], [mid + 0.32, 0.52], [mid + 0.42, 0.96]], side(s, 1.0, 1.18));
          const end: Pt[] = [[2.44, 0.96], [2.6, 0.96], [2.7, 0.6], [2.62, 0.42], [2.5, 0.46]].map(([a, b]): Pt => [PIVOT + k * a!, b!]);
          sweepZ(m, "bogie", end, side(s, 1.02, 1.16));
        }
        for (const i of [-1, 0, 1]) {
          const x = PIVOT + i * AXLES;
          m.scope(`axle box ${i + 2}`, () => {
            // the box with its lid, the yoke over it and the two coils it hangs on
            sweepZ(m, "bogieLight", [[x - 0.17, y - 0.15], [x + 0.17, y - 0.15], [x + 0.21, y + 0.02], [x + 0.13, y + 0.2], [x - 0.13, y + 0.2], [x - 0.21, y + 0.02]], side(s, 1.0, 1.26));
            sweepZ(m, "steel", ngon(8, 0.115, Math.PI / 8, x, y), side(s, 1.26, 1.3));
            sweepZ(m, "bogie", [[x - 0.44, 0.58], [x + 0.44, 0.58], [x + 0.4, 0.65], [x - 0.4, 0.65]], side(s, 1.03, 1.25));
            for (const d of [-0.3, 0.3]) coil(m, "spring", x + d, s * 1.14, 0.65, 0.96, 0.105, 2, 6);
            m.rod("bogieLight", [x, y + 0.2, s * 1.23], [x, 1.12, s * 1.23], 0.034, 5);
          });
        }
        for (const k of [-1, 1])
          m.scope(k > 0 ? "front flexicoil" : "rear flexicoil", () => {
            const x = PIVOT + k * FLEXICOIL.dx, z = s * FLEXICOIL.z;
            coil(m, "springLight", x, z, FLEXICOIL.y[0], FLEXICOIL.y[1], FLEXICOIL.r, 5, 8);
            // its tray with a box either side, bracketed off the frame
            block(m, "bogieLight", x - 0.42, x + 0.42, 0.58, 0.68, ...side(s, 1.18, 1.56));
            for (const d of [-1, 1]) block(m, "bogieLight", Math.min(x + d * 0.24, x + d * 0.42), Math.max(x + d * 0.24, x + d * 0.42), 0.68, 0.85, ...side(s, 1.2, 1.5));
            block(m, "bogie", x - 0.18, x + 0.18, 0.42, 0.58, ...side(s, 1.18, 1.44));
            // the damper beside it, the brake cylinder behind
            m.rod("bogieLight", [x + k * 0.34, 0.86, s * 1.42], [x + k * 0.4, 1.26, s * 1.38], 0.042, 6);
            sweepZ(m, "bogieLight", ngon(8, 0.1, 0, x - k * 0.3, 1.0), side(s, 1.2, 1.36));
          });
        // sand pipes before the outer wheels
        for (const k of [-1, 1]) {
          const x = PIVOT + k * (AXLES + 0.64);
          m.rod("bogieLight", [x, 1.05, s * 0.95], [x + k * 0.02, 0.4, s * 0.8], 0.024, 4);
          m.rod("bogieLight", [x + k * 0.02, 0.4, s * 0.8], [x - k * 0.1, 0.13, s * 0.74], 0.024, 4);
        }
      });
    // the transoms and the traction motors that fill the space between the wheels
    for (const d of [-2.55, -1.0, 1.0, 2.55]) block(m, "bogie", PIVOT + d - 0.09, PIVOT + d + 0.09, 0.62, 1.1, -1.0, 1.0);
    for (const i of [-1, 0, 1]) { const x = PIVOT + i * AXLES + (i > 0 ? -0.36 : 0.36); block(m, "underframe", x - 0.3, x + 0.3, 0.26, 0.9, -0.62, 0.62); }
    block(m, "underframe", PIVOT - 0.35, PIVOT + 0.35, 1.05, SILL - 0.01, -0.5, 0.5);
  });
}

/** The bogie at +X and the gussets on the sill over its springs. */
export function bogieHalf(m: MeshBuilder, gussetMat: string): void {
  m.bogie(() => bogieGear(m));
  m.scope("spring gussets", () => {
    for (const s of [-1, 1])
      for (const k of [-1, 1]) {
        const x = PIVOT + k * FLEXICOIL.dx, a = 0.37, z0 = s * (HW + 0.001), z1 = s * 1.575, y0 = SILL - 0.03, y1 = SILL + 0.02;
        // a pyramid standing off the sill, its flat seat on the spring
        const p: Vec3[] = [[x - a, y0, z0], [x + a, y0, z0], [x + a - 0.1, y0, z1], [x - a + 0.1, y0, z1]], q: Vec3[] = [[x - a, y1, z0], [x + a, y1, z0], [x + a - 0.1, y1, z1], [x - a + 0.1, y1, z1]], t: Vec3 = [x, SILL + 0.14, z0];
        m.facets(gussetMat, [q[3]!, q[2]!, t], [0, 1, s]);
        m.facets(gussetMat, [q[0]!, q[3]!, t], [-1, 1, 0]);
        m.facets(gussetMat, [q[1]!, q[2]!, t], [1, 1, 0]);
        const rim: Vec3[] = [], under: Vec3[] = [];
        quad(rim, p[3]!, p[2]!, q[2]!, q[3]!);
        m.facets(gussetMat, rim, [0, 0, s]);
        const l: Vec3[] = [], r: Vec3[] = [];
        quad(l, p[0]!, p[3]!, q[3]!, q[0]!);
        quad(r, p[1]!, p[2]!, q[2]!, q[1]!);
        m.facets(gussetMat, l, [-1, 0, 0]);
        m.facets(gussetMat, r, [1, 0, 0]);
        quad(under, [x - a, y0, s * 1.2], [x + a, y0, s * 1.2], p[2]!, p[3]!);
        m.facets("underframe", under, [0, -1, 0]);
      }
  });
}

/** The tank, the battery boxes, and what hangs between them and the bogies. */
export function underframe(m: MeshBuilder, boxMat: string): void {
  m.scope("tank", () => {
    const sec: Ring = [[-1.1, 0.3], [1.1, 0.3], [1.24, 0.48], [1.24, 1.32], [-1.24, 1.32], [-1.24, 0.48]];
    m.sweep("tank", "x", sec, -2.95, sec, 3.05);
    for (const s of [-1, 1]) for (const x of [-2.4, 1.75, 2.6]) block(m, "tankDark", x - 0.02, x + 0.02, 0.5, 1.3, ...side(s, 1.24, 1.26));
  });
  m.scope("battery boxes", () => {
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right" : "left", () => {
        block(m, boxMat, -1.9, 1.2, 0.47, 1.1, ...side(s, 1.24, 1.42));
        block(m, "tankDark", -1.9, 1.2, 1.1, 1.32, ...side(s, 1.24, 1.33));
        const z = s * 1.424, seams: Vec3[] = [], bolts: Vec3[] = [];
        const lay = (out: Vec3[], a: number, b: number, y0: number, y1: number): void => quad(out, [a, y0, z], [b, y0, z], [b, y1, z], [a, y1, z]);
        lay(seams, -1.88, -0.36, 1.05, 1.065);
        lay(seams, -0.34, 1.18, 1.05, 1.065);
        lay(seams, -0.355, -0.345, 0.49, 1.05);
        for (let i = 0; i < 8; i++) lay(bolts, -1.72 + i * 0.385, -1.68 + i * 0.385, 0.84, 0.91);
        for (const x of [-1.12, 0.42]) lay(bolts, x - 0.1, x + 0.1, 0.72, 0.735);
        m.facets("tankDark", [...seams, ...bolts], [0, 0, s]);
      });
  });
  m.scope("hung boxes", () => {
    for (const s of [-1, 1])
      for (const [x0, x1, y0, mat] of [[3.18, 3.42, 0.92, "fireRed"], [3.55, 4.2, 0.78, "tank"], [-3.4, -3.12, 0.92, "fireRed"], [-4.25, -3.55, 0.84, "tank"]] as Array<[number, number, number, string]>) {
        block(m, mat, x0, x1, y0, 1.32, ...side(s, 1.02, 1.36));
        if (mat === "tank") block(m, "rim", x0 + 0.15, x0 + 0.35, 1.0, 1.24, ...side(s, 1.36, 1.38));
      }
    for (const z of [-0.7, 0.7]) {
      m.sweep("tankDark", "x", ngon(8, 0.19, 0, z, 0.98), 3.05, ngon(8, 0.19, 0, z, 0.98), 4.25);
      m.sweep("tankDark", "x", ngon(8, 0.19, 0, z, 0.98), -4.3, ngon(8, 0.19, 0, z, 0.98), -2.95);
    }
    // the pipes along the sill
    for (const s of [-1, 1]) for (const y of [1.24, 1.16]) m.rod("bogieLight", [-4.4, y, s * 1.4], [-1.95, y, s * 1.4], 0.018, 4);
    // the frame over the bogies closes the gap under the sill
    for (const e of [-1, 1]) block(m, "underframe", e > 0 ? 4.3 : -9.7, e > 0 ? 9.7 : -4.3, 1.19, SILL - 0.004, -1.3, 1.3);
  });
}

// --- the roof ------------------------------------------------------------------------------------

/** The roof: the big fan of the dynamic brake behind the front cab, the louvre's hump, the silencer, the hatches, the two radiator fans. */
export const FANS = { brake: 6.4, radiator: [-4.35, -6.45] } as const;

function fan(m: MeshBuilder, x: number, r: number, h: number): void {
  const y = ROOF;
  m.loft("fanRing", ngon(16, r, 0, x, 0), y, ngon(16, r * 0.96, 0, x, 0), y + h, false);
  // the ring's rim, the dark well in it with its blades and guard
  const o = ngon(16, r * 0.96, 0, x, 0), i = ngon(16, r * 0.84, 0, x, 0), rim: Vec3[] = [];
  for (let k = 0; k < 16; k++) { const j = (k + 1) % 16; quad(rim, [o[k]![0], y + h, o[k]![1]], [o[j]![0], y + h, o[j]![1]], [i[j]![0], y + h, i[j]![1]], [i[k]![0], y + h, i[k]![1]]); }
  m.facets("cantGrey", rim, [0, 1, 0]);
  m.cap("grilleDark", i, y + h - 0.02);
  const bars: Vec3[] = [];
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 8, c = Math.cos(a), s = Math.sin(a), l = r * 0.84, w = 0.014, yy = y + h - 0.004 - k * 0.0015;
    quad(bars, [x + c * l - s * w, yy, s * l + c * w], [x + c * l + s * w, yy, s * l - c * w], [x - c * l + s * w, yy, -s * l - c * w], [x - c * l - s * w, yy, -s * l + c * w]);
  }
  m.facets("grilleSlat", bars, [0, 1, 0]);
  m.prism("grilleSlat", ngon(8, r * 0.2, 0, x, 0), y + h - 0.015, y + h + 0.01);
}

export function roof(m: MeshBuilder): void {
  const y = ROOF;
  m.scope("radiator fans", () => { for (const x of FANS.radiator) fan(m, x, 0.66, 0.17); });
  m.scope("brake fan", () => fan(m, FANS.brake, 0.64, 0.16));
  m.scope("louvre hump", () => {
    const w = ROOF_HW - 0.04, q: Ring = [[3.0, y], [5.35, y], [5.05, y + 0.14], [3.2, y + 0.14]];
    sweepZ(m, "cantGrey", q, [-w, w]);
    block(m, "grilleDark", 3.35, 4.9, y + 0.139, y + 0.15, -0.5, 0.5);
  });
  m.scope("silencer", () => {
    block(m, "exhaust", 1.95, 2.8, y, y + 0.2, -0.5, 0.5);
    exhaust(m, 2.38, 0, y + 0.199, y + 0.26, 0.42, 0.62);
  });
  m.scope("hatches", () => {
    for (const [a, b] of [[0.35, 1.55], [-1.05, 0.2], [-2.6, -1.25]] as Pt[]) {
      block(m, "cantGrey", a, b, y, y + 0.035, -0.6, 0.6);
      for (const z of [-0.45, 0.45]) block(m, "groove", (a + b) / 2 - 0.05, (a + b) / 2 + 0.05, y + 0.034, y + 0.065, z - 0.015, z + 0.015);
    }
    for (const z of [-0.74, 0.74]) m.rod("grilleSlat", [-7.4, y + 0.05, z], [-3.4, y + 0.05, z], 0.016, 4);
  });
}
