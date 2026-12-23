// The HXD1's (cnHxd1.ts) lower half, drawn in one section's own frame (the cab at +x): what stands
// in and under the recess below the lamps - the apron plate, foot steps, coupler pocket, knuckle
// coupler, brake hoses, the plough with its chevrons, the corner steps and the side plates - the
// bogies with their sand boxes, and the boxes between them.
//
// Measured through cameras fitted to HXD1 0151, 0026 and 0004 (assets/cr-hxd1/SOURCES.md), metres
// over the rail and from the section's centre: apron 1.07 - 1.52; coupler pocket 0.73 - 1.15, +-0.40
// wide; coupler head 0.69 - 1.07; hose cocks at 0.84, at z = -0.77, -0.49, 0.43, 0.72; plough 0.11 -
// 0.33, +-1.1 wide; corner steps 0.55 and 0.97; side plate from 8.3 back to 7.3; sand boxes 0.49 -
// 0.87, 2.1 to 2.85 from the bogie's centre; transformer box -0.05 - 1.75 on the left, turned on the right.

import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { coil } from "./cd163.ts";
import { c, rect, surfaceDecal, sweepZ, type Place } from "./czElectricKit.ts";

/** Half a section's length over its couplers (17.611 m, two of them 35.222 m). */
export const HXD1_HALF = 17.611 / 2;
/** The bogie centres and half the wheelbase; 1.25 m wheels. */
export const HXD1_BOGIES: readonly number[] = [4.5, -4.5];
export const HXD1_HALF_BASE = 1.4;
export const HXD1_WHEEL_R = 0.625;
export const HXD1_COUPLER_Y = 0.88;
/** The body's bottom, and the face's lower edge over the recess. */
export const HXD1_Y0 = 1.07;
export const HXD1_FACE_Y0 = 1.52;
/** The recess's back wall, the apron plate. */
export const HXD1_APRON_X = 8.2;
/** The flat inner end. */
export const HXD1_INNER_X = 8.65;

export const HXD1_GEAR_PALETTE: Record<string, MaterialSpec> = {
  gear: c("#454747", 0.8),
  gearDark: c("#2b2c2d", 0.85),
  gearBox: c("#666965", 0.75),
  gearTread: c("#85888a", 0.6),
  transformer: c("#80868a", 0.7),
  plough: c("#50565b", 0.7),
  tyre: c("#a39e93", 0.5),
  knuckle: c("#46362e", 0.7),
  hose: c("#232426", 0.8),
  cockYellow: c("#d9a02a", 0.5),
  cockRed: c("#b8262e", 0.5),
  brass: c("#a9a08c", 0.5),
  hazard: c("#e8b818", 0.5),
  black: c("#1e1f21", 0.7),
};

const FRONT: Vec3 = [1, 0, 0];

/** A plate of the (x, y) outline between |z| = z0 and z1 on side s. */
const sidePlate = (m: MeshBuilder, mat: string, q: Ring, s: number, z0: number, z1: number): void => sweepZ(m, mat, q, side(s, z0, z1));

/** A hose or pipe: rods from point to point. */
function pipe(m: MeshBuilder, mat: string, pts: readonly Vec3[], r: number, n = 6): void {
  for (let i = 1; i < pts.length; i++) m.rod(mat, pts[i - 1]!, pts[i]!, r, n);
}

// --- under the cab's face ----------------------------------------------------------------------

/** The apron at the back of the recess, the two foot steps hanging in it and the step bar under the number. */
function apron(m: MeshBuilder): void {
  const ax = HXD1_APRON_X;
  m.scope("plate", () => {
    block(m, "gear", ax - 0.1, ax, HXD1_Y0 - 0.02, HXD1_FACE_Y0 + 0.04, -1.08, 1.08);
    // the beam along the plate's foot
    block(m, "gear", ax - 0.02, ax + 0.1, HXD1_Y0 - 0.03, HXD1_Y0 + 0.1, -1.07, 1.07);
  });
  m.scope("foot steps", () => {
    for (const s of [-1, 1]) {
      block(m, "gearTread", ax + 0.02, 8.66, 1.27, 1.35, ...side(s, 0.46, 1.0));
      for (const z of [0.54, 0.9]) block(m, "gearTread", 8.4, 8.46, 1.33, HXD1_FACE_Y0 + 0.02, ...side(s, z, z + 0.05));
    }
  });
}

/** The coupler pocket, the head with its knuckle and the uncoupling rod. */
function coupler(m: MeshBuilder): void {
  const y = HXD1_COUPLER_Y, ax = HXD1_APRON_X;
  m.scope("pocket", () => {
    block(m, "gearTread", ax, 8.42, 1.02, 1.15, -0.32, 0.32);
    for (const s of [-1, 1]) block(m, "gear", ax - 0.1, 8.38, 0.73, 1.14, ...side(s, 0.27, 0.41));
    block(m, "gearDark", ax - 0.3, ax, 0.72, 1.05, -0.3, 0.3);
  });
  block(m, "knuckle", ax - 0.05, 8.5, y - 0.1, y + 0.1, -0.12, 0.12);
  // the head: a chamfered casting with the jaw open to one side and the knuckle in it
  const head: Ring = [[8.42, -0.13], [8.52, -0.19], [8.72, -0.19], [HXD1_HALF, -0.12], [HXD1_HALF, -0.02], [8.7, 0.02], [8.7, 0.1], [8.52, 0.19], [8.42, 0.13]];
  m.scope("head", () => {
    m.prism("knuckle", head.map(([x, z]): [number, number] => [x, -z]), y - 0.19, y + 0.19);
    m.cap("knuckle", head.map(([x, z]): [number, number] => [x, -z]), y - 0.19, false);
    m.prism("knuckle", ngon(8, 0.075, 0, 8.72, -0.13), y - 0.15, y + 0.15);
    m.cap("knuckle", ngon(8, 0.075, 0, 8.72, -0.13), y - 0.15, false);
  });
  m.rod("gearTread", [8.47, 1.2, -0.95], [8.47, 1.2, 0.05], 0.014, 5);
  m.rod("gearTread", [8.47, 1.2, 0.05], [8.5, y + 0.18, 0.05], 0.014, 5);
}

/** The four brake hoses with their cocks, hanging from the beam and tied back to the plough. */
function hoses(m: MeshBuilder): void {
  const y = 0.84;
  const all: ReadonlyArray<readonly [number, string, number]> = [[0.72, "cockYellow", 1], [0.43, "gearTread", 1], [-0.49, "cockRed", -1], [-0.77, "cockYellow", -1]];
  for (const [i, [z, mat, out]] of all.entries())
    m.scope(`hose ${i + 1}`, () => {
      block(m, "gear", 8.2, 8.34, y - 0.03, HXD1_Y0 + 0.02, z - 0.03, z + 0.03);
      m.rod("brass", [8.32, y + 0.02, z], [8.5, y - 0.03, z], 0.035, 6);
      m.rod(mat, [8.42, y + 0.05, z], [8.46, y + 0.05, z + out * 0.09], 0.014, 5);
      m.rod(mat, [8.46, y + 0.05, z + out * 0.09], [8.47, y - 0.07, z + out * 0.16], 0.014, 5);
      pipe(m, "hose", [[8.49, y - 0.02, z], [8.56, y - 0.2, z + out * 0.01], [8.57, 0.48, z + out * 0.05], [8.5, 0.36, z + out * 0.07]], 0.028);
    });
}

/** The plough: the striped blade, its deck sloping back under the coupler, and the wings running into the side plates. */
function plough(m: MeshBuilder): void {
  const xb = 8.5, y0 = 0.11, y1 = 0.33;
  m.scope("blade", () => {
    // the blade leans back a little and its ends turn into the wings
    const prof: Ring = [[xb - 0.06, y0], [xb, y0], [xb - 0.03, y1], [8.12, 0.62], [8.08, 0.58], [xb - 0.09, y1 - 0.03]];
    m.sweep("plough", "z", prof, -1.1, prof, 1.1);
  });
  m.scope("chevrons", () => {
    const at: Place = (z, y, d) => [xb - ((y - y0) / (y1 - y0)) * 0.03 + d, y, z];
    surfaceDecal(m, "black", at, FRONT, [rect(-1.09, y0 + 0.005, 1.09, y1 - 0.005)], 0.003);
    // the stripes lean outward from the arrow in the middle: [top, bottom] centres on one side
    const [a, b] = [y0 + 0.008, y1 - 0.008];
    const polys: Ring[] = [[[0, a], [0.13, b], [-0.13, b]]];
    for (const s of [-1, 1])
      for (const [zt, zb] of [[0.48, 0.38], [0.97, 0.84]] as const)
        polys.push([[s * (zb - 0.115), a], [s * (zb + 0.115), a], [s * (zt + 0.11), b], [s * (zt - 0.11), b]]);
    surfaceDecal(m, "hazard", at, FRONT, polys, 0.006);
  });
  for (const s of [-1, 1])
    m.scope(s > 0 ? "wing right" : "wing left", () => {
      // the wing: from the blade's end back and out to the side plate, standing on the same low edge
      m.slab("plough", [[xb - 0.01, y0, s * 1.08], [8.05, y0 + 0.05, s * 1.37], [8.05, 0.62, s * 1.37], [xb - 0.05, y1, s * 1.08]], [-0.03, 0, s * -0.02]);
      // the side plate behind the corner steps, its rear edge cut away under the first sand box
      sidePlate(m, "gear", [[8.08, 0.16], [8.08, HXD1_Y0], [7.32, HXD1_Y0], [7.32, 0.69], [7.62, 0.34], [7.85, 0.2]], s, 1.36, 1.4);
      sidePlate(m, "gearTread", [[7.7, 0.98], [7.32, 0.98], [7.32, 1.02], [7.7, 1.02]], s, 1.395, 1.43);
      sidePlate(m, "gearDark", [[7.42, 0.78], [7.56, 0.78], [7.56, 0.92], [7.42, 0.92]], s, 1.395, 1.405);
      for (const x of [7.68, 7.98]) sidePlate(m, "gearTread", rect(x - 0.012, 0.36, x + 0.012, 1.0), s, 1.395, 1.41);
      // a cross plate closes the space behind it
      block(m, "gearDark", 7.95, 7.99, 0.3, HXD1_Y0 - 0.02, ...side(s, 0.75, 1.365));
    });
  m.scope("stays", () => {
    for (const s of [-1, 1]) sidePlate(m, "gearDark", [[8.04, 0.5], [8.19, 0.52], [8.19, HXD1_Y0 - 0.01], [7.9, HXD1_Y0 - 0.01], [7.9, 0.72]], s, 0.6, 0.66);
    block(m, "gearDark", 7.7, 7.76, 0.45, HXD1_Y0, -1.0, 1.0);
  });
}

/** The corner steps: an open frame of two plates and three treads at each corner of the cab. */
function cornerSteps(m: MeshBuilder): void {
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right" : "left", () => {
      const [x0, x1] = [8.07, 8.42];
      sidePlate(m, "gear", [[x0, 0.4], [x1 + 0.03, 0.44], [x1 + 0.03, HXD1_Y0 + 0.02], [x0, HXD1_Y0 + 0.02]], s, 1.0, 1.04);
      block(m, "gearDark", x0 + 0.004, x0 + 0.03, 0.41, HXD1_Y0 - 0.004, ...side(s, 1.03, 1.41));
      for (const [y, w] of [[0.95, 1.46], [0.53, 1.5]] as const) {
        block(m, "gear", x0 + 0.02, x1, y - 0.03, y, ...side(s, 1.03, w));
        block(m, "gearTread", x0 + 0.05, x1 + 0.02, y, y + 0.025, ...side(s, 1.05, w));
      }
      sidePlate(m, "gear", [[x0 + 0.02, 0.4], [x1 - 0.1, 0.4], [x1, 0.5], [x0 + 0.02, 0.5]], s, 1.03, 1.42);
    });
}

/** Everything under the cab's face. */
export function hxd1Front(m: MeshBuilder): void {
  m.scope("apron", () => apron(m));
  m.scope("coupler", () => coupler(m));
  m.scope("brake hoses", () => hoses(m));
  m.scope("plough", () => plough(m));
  m.scope("corner steps", () => cornerSteps(m));
}

// --- the bogies ----------------------------------------------------------------------------------

function wheelset(m: MeshBuilder, x: number): void {
  const N = 24, R = HXD1_WHEEL_R, ay = R * Math.cos(Math.PI / N);
  const axle = ngon(8, 0.09, 0, x, ay);
  m.sweep("gearDark", "z", axle, -0.7, axle, 0.7);
  for (const s of [-1, 1]) {
    sweepZ(m, "gearDark", ngon(N, R, Math.PI / N, x, ay), side(s, 0.665, 0.775));
    sweepZ(m, "tyre", ngon(N, R - 0.004, Math.PI / N, x, ay), side(s, 0.77, 0.795));
    sweepZ(m, "gearDark", ngon(16, R * 0.9, 0, x, ay), side(s, 0.79, 0.81));
    // the brake disc bolted on the wheel
    sweepZ(m, "gear", ngon(16, R * 0.62, 0, x, ay), side(s, 0.805, 0.835));
    sweepZ(m, "gearDark", ngon(10, 0.17, 0, x, ay), side(s, 0.83, 0.86));
  }
}

/** One side of a bogie: the frame, axle boxes with their springs and links, brakes, sand boxes, dampers and hoses. */
function bogieSide(m: MeshBuilder, xc: number, s: number): void {
  const hb = HXD1_HALF_BASE, ay = 0.62;
  m.scope("frame", () => {
    // the deep side frame: over the axle boxes, down between the wheels
    sidePlate(m, "gear", [[xc - 2.05, 0.8], [xc - 1.0, 0.74], [xc - 0.72, 0.46], [xc + 0.72, 0.46], [xc + 1.0, 0.74], [xc + 2.05, 0.8], [xc + 2.05, 0.96], [xc - 2.05, 0.96]], s, 0.93, 1.12);
  });
  for (const e of [-1, 1]) {
    const x = xc + e * hb;
    m.scope(e > 0 ? "axle box front" : "axle box rear", () => {
      sweepZ(m, "gear", ngon(10, 0.2, 0, x, ay), side(s, 0.86, 1.16));
      sweepZ(m, "gearBox", ngon(8, 0.13, 0, x, ay), side(s, 1.16, 1.2));
      // the guide link toward the bogie's middle
      sidePlate(m, "gear", e > 0 ? [[x - 0.62, 0.52], [x, 0.5], [x, 0.72], [x - 0.62, 0.62]] : [[x, 0.5], [x + 0.62, 0.52], [x + 0.62, 0.62], [x, 0.72]], s, 1.02, 1.12);
      for (const d of [-0.17, 0.17]) coil(m, "gearBox", x + d, s * 1.17, 0.74, 1.04, 0.075, 3, 6);
      block(m, "gear", x - 0.28, x + 0.28, 0.7, 0.75, ...side(s, 1.05, 1.27));
      // the vertical damper beside the springs
      m.rod("gearTread", [x - e * 0.36, 0.62, s * 1.24], [x - e * 0.33, 1.04, s * 1.24], 0.035, 6);
    });
    m.scope(e > 0 ? "brake front" : "brake rear", () => {
      // the brake unit hanging before the wheel's inner side, and its hose
      sidePlate(m, "gearDark", [[x - e * 0.92 - 0.14, 0.34], [x - e * 0.92 + 0.14, 0.34], [x - e * 0.92 + 0.17, 0.86], [x - e * 0.92 - 0.17, 0.86]], s, 0.82, 1.18);
      const cy = ngon(8, 0.1, Math.PI / 8, x - e * 0.7, 0.44);
      sweepZ(m, "gear", cy, side(s, 0.88, 1.2));
      pipe(m, "hose", [[x - e * 0.55, 1.05, s * 1.3], [x - e * 0.62, 0.6, s * 1.33], [x - e * 0.78, 0.45, s * 1.33], [x - e * 0.95, 0.55, s * 1.3], [x - e * 1.0, 0.86, s * 1.24]], 0.016, 5);
    });
    m.scope(e > 0 ? "sand box front" : "sand box rear", () => {
      // over the wheel's outer half and past the frame's end, its outer corner cut
      const [a, b] = [xc + e * 1.98, xc + e * 2.46], t = xc + e * 2.86;
      const ring: Ring = [[a, s * 0.95], [a, s * 1.42], [b, s * 1.42], [t, s * 1.12], [t, s * 0.95]];
      const r: Ring = s * e > 0 ? ring : [ring[4]!, ring[3]!, ring[2]!, ring[1]!, ring[0]!];
      m.prism("gearBox", r, 0.49, 0.87);
      m.cap("gearDark", r, 0.49, false);
      block(m, "gear", Math.min(a, b) + 0.12, Math.max(a, b) - 0.12, 0.865, 0.91, ...side(s, 1.1, 1.34));
      // the sand pipe down to the rail
      pipe(m, "gearDark", [[xc + e * 2.3, 0.5, s * 1.05], [xc + e * 2.2, 0.36, s * 0.92], [xc + e * 2.12, 0.24, s * 0.84]], 0.022, 5);
    });
  }
  m.scope("bolster", () => {
    // the bucket shaped housing in the middle under the secondary springs, bracketed by its links
    sidePlate(m, "gearBox", [[xc - 0.22, 0.42], [xc + 0.2, 0.42], [xc + 0.42, 0.88], [xc - 0.42, 0.88]], s, 1.1, 1.34);
    for (const d of [-0.24, 0.24]) coil(m, "gear", xc + d, s * 1.16, 0.86, HXD1_Y0, 0.13, 2, 8);
    sidePlate(m, "gear", [[xc + 0.5, 0.36], [xc + 0.6, 0.36], [xc + 0.78, HXD1_Y0], [xc + 0.6, HXD1_Y0]], s, 1.16, 1.3);
    m.rod("gearTread", [xc - 0.55, 0.5, s * 1.36], [xc - 0.72, 1.05, s * 1.36], 0.03, 6);
  });
}

function hxd1Bogie(m: MeshBuilder, xc: number): void {
  m.bogie(() => {
    for (const e of [-1, 1]) m.scope("wheelset", () => wheelset(m, xc + e * HXD1_HALF_BASE));
    for (const s of [-1, 1]) m.scope(s > 0 ? "right side" : "left side", () => bogieSide(m, xc, s));
    m.scope("middle", () => {
      // the motors, the cross beams and the traction rod
      for (const e of [-1, 1]) {
        block(m, "gearDark", ...side(e, 0.36, 1.12).map((d) => xc + d) as [number, number], 0.28, 0.9, -0.64, 0.64);
        block(m, "gear", ...side(e, 1.95, 2.08).map((d) => xc + d) as [number, number], 0.72, 0.95, -0.95, 0.95);
      }
      block(m, "gear", xc - 0.3, xc + 0.3, 0.5, 0.94, -0.95, 0.95);
    });
  });
}

// --- between the bogies --------------------------------------------------------------------------

function equipment(m: MeshBuilder): void {
  // the transformer's tank across the middle
  block(m, "gearDark", -1.72, 1.72, 0.42, 0.99, -1.05, 1.05);
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right" : "left", () => {
      // the lidded box stands before the middle on the left side, behind it on the right (s = -1 the left)
      const f = -s;
      const X = (d: number): number => f * d;
      const bx = (mat: string, a: number, b: number, y0: number, y1: number, z0: number, z1: number) => block(m, mat, Math.min(X(a), X(b)), Math.max(X(a), X(b)), y0, y1, ...side(s, z0, z1));
      bx("transformer", -0.05, 1.75, 0.39, 1.02, 1.0, 1.4);
      m.scope("lid", () => {
        bx("gearBox", 0.03, 1.67, 0.46, 0.97, 1.395, 1.42);
        for (const d of [0.25, 0.85, 1.45]) { bx("gearTread", d - 0.05, d + 0.05, 0.43, 0.49, 1.41, 1.44); bx("gearDark", d - 0.05, d + 0.05, 0.96, 1.0, 1.395, 1.435); }
        for (const d of [0.4, 1.3]) bx("gearDark", d - 0.025, d + 0.025, 0.78, 0.86, 1.415, 1.425);
      });
      m.scope("valves", () => {
        bx("gearBox", -0.38, -0.05, 0.6, 1.0, 1.05, 1.3);
        const v = ngon(8, 0.075, 0, X(-0.42), 0.68);
        sweepZ(m, "brass", v, side(s, 1.1, 1.38));
        bx("gear", -0.95, -0.4, 0.48, 0.56, 1.05, 1.32);
        const tank = ngon(12, 0.17, 0, s * 1.2, 0.76);
        m.sweep("gear", "x", tank, Math.min(X(-1.55), X(-0.5)), tank, Math.max(X(-1.55), X(-0.5)));
      });
    });
}

/** The section's frame, bogies, the equipment between them and the bar coupling at the inner end. */
export function hxd1Underframe(m: MeshBuilder): void {
  m.scope("frame", () => {
    block(m, "gearDark", -HXD1_INNER_X + 0.04, HXD1_APRON_X - 0.13, 0.97, HXD1_Y0 - 0.002, -1.38, 1.38);
    // the brackets carrying the bogies' springs and lifting points show under the body's edge
    for (const s of [-1, 1]) for (const xc of HXD1_BOGIES) for (const d of [-1.4, 1.4]) block(m, "gear", xc + d - 0.3, xc + d + 0.3, 1.02, HXD1_Y0 - 0.004, ...side(s, 1.1, 1.43));
  });
  m.scope("equipment", () => equipment(m));
  m.scope("bogies", () => { for (const xc of HXD1_BOGIES) m.scope(xc > 0 ? "front bogie" : "rear bogie", () => hxd1Bogie(m, xc)); });
  m.scope("inner end", () => {
    const x = -HXD1_INNER_X, y = HXD1_COUPLER_Y;
    block(m, "gearDark", x + 0.02, x + 0.5, 0.62, 1.0, -0.5, 0.5);
    block(m, "knuckle", -HXD1_HALF, x + 0.1, y - 0.11, y + 0.11, -0.13, 0.13);
    // the cables and air pipes toward the other section
    for (const s of [-1, 1]) {
      block(m, "gear", x + 0.05, x + 0.3, 0.7, 1.0, ...side(s, 0.75, 1.15));
      pipe(m, "hose", [[x + 0.1, 0.9, s * 0.95], [x + 0.02, 0.62, s * 0.95], [x - 0.1, 0.55, s * 0.95]], 0.03, 6);
    }
  });
}
