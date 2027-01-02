// The roof equipment of the SS1 (cnSs1.ts), placed through the cameras solved for cnSs1Body.ts; metres:
//
// - on each cab's roof the two air horns beside the headlight's drum (the headlight is the body's);
// - over each end of the machine room the braking resistors' hood of SS1 008, 5.6 - 7.6 m from the middle, its
//   sides sloping in from the walkway to 0.92 m at 4.5 m, two louvred panels long;
// - the single-arm pantographs on red-brown insulators inboard of the hoods, hinged at 4.46 m, the knee toward
//   the middle; the rear one is raised;
// - the 25 kV bar on posts between them, the air-blast main switch in the middle of it, grey hatches beside it;
// - the walkway's railings along both edges of the roof.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { singleArm } from "./czElectricKit.ts";
import { CROWN, roofY } from "./cnSs1Body.ts";
import { fan, pipe } from "./cnSs4Kit.ts";
import { block } from "./vehicleParts.ts";

const DECK = 3.98;
/** The pantograph's base: its middle, its frame's height. */
export const PANTO_X = 3.96;
const PANTO_Y = 4.43;
/** The resistor hoods: their ends, the sides' foot and head as [z, y]. */
export const HOOD = { x: [5.6, 7.6], foot: [1.39, 3.76], head: [0.92, 4.5] } as const;
/** The railings: how far they run from the middle, their line and height. */
export const RAILING = { x: 5.4, z: 1.4, y: 4.0, pitch: 0.72 } as const;

/** A post insulator: sheds on a core, a steel cap. */
function post(m: MeshBuilder, x: number, z: number, y1: number, r = 0.045, sheds = 3, cap = true): void {
  m.prism("insulator", ngon(4, r, 0, x, z), DECK, y1, false);
  const step = (y1 - DECK - 0.06) / sheds;
  for (let i = 0; i < sheds; i++) {
    const y = DECK + 0.05 + step * i;
    m.loft("insulator", ngon(5, r * 1.9, 0, x, z), y, ngon(5, r, 0, x, z), y + step * 0.6, false);
    m.cap("insulator", ngon(5, r * 1.9, 0, x, z), y, false);
  }
  if (cap) m.prism("steel", ngon(4, r * 0.9, 0, x, z), y1 - 0.005, y1 + 0.035);
}

function hood(m: MeshBuilder): void {
  const [x0, x1] = HOOD.x, [z0, y0] = HOOD.foot, [z1, y1] = HOOD.head;
  const ends = (x: number): Vec3[] => [[x, y0, -z0], [x, y1, -z1], [x, y1, z1], [x, y0, z0], [x, 3.9, 0]];
  m.scope("casing", () => {
    for (const [x, n] of [[x0, -1], [x1, 1]] as const) fan(m, "hood", ends(x), [n, 0, 0]);
    block(m, "hoodTop", x0 - 0.02, x1 + 0.02, y1 - 0.01, y1 + 0.025, -z1 - 0.03, z1 + 0.03);
  });
  const l = Math.hypot(z0 - z1, y1 - y0), nz = (y1 - y0) / l, ny = (z0 - z1) / l;
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right louvres" : "left louvres", () => {
      // v runs up the slope, d out of it
      const at = (x: number, v: number, d: number): Vec3 => [x, y0 + (y1 - y0) * v + ny * d, s * (z0 + (z1 - z0) * v + nz * d)];
      const out: Vec3 = [0, ny, s * nz], xm = (x0 + x1) / 2;
      const quad = (mat: string, xa: number, xb: number, va: number, da: number, vb: number, db: number): void => fan(m, mat, [at(xa, va, da), at(xb, va, da), at(xb, vb, db), at(xa, vb, db)], out);
      const B = 0.055;
      quad("hoodFrame", x0, x1, 0, 0, 0.07, 0);
      quad("hoodFrame", x0, x1, 0.94, 0, 0.99, 0);
      for (const [a, b] of [[x0, x0 + B], [xm - B / 2, xm + B / 2], [x1 - B, x1]] as const) quad("hoodFrame", a, b, 0.07, 0, 0.94, 0);
      const n = 9, p = (0.94 - 0.07) / n;
      for (const [a, b] of [[x0 + B, xm - B / 2], [xm + B / 2, x1 - B]] as const)
        for (let i = 0; i < n; i++) {
          const v = 0.07 + p * i;
          quad("louvre", a, b, v, 0, v + p * 0.45, 0);
          quad("slat", a, b, v + p * 0.45, 0, v + p, 0);
        }
    });
}

function horns(m: MeshBuilder): void {
  for (const [z, l] of [[-0.42, 0.46], [-0.66, 0.38]] as const)
    m.scope(z > -0.5 ? "long horn" : "short horn", () => {
      const y = 4.13, ring = (r: number): Ring => ngon(6, r, 0, z, y);
const x = 8.62;
      block(m, "hood", x, x + 0.08, 3.99, y - 0.01, z - 0.03, z + 0.03);
      m.sweep("horn", "x", ring(0.05), x - 0.06, ring(0.036), x + l * 0.6);
      m.sweep("horn", "x", ring(0.036), x + l * 0.6, ring(0.085), x + l, false);
      fan(m, "louvre", ring(0.085).map(([a, b]): Vec3 => [x + l, b, a]), [1, 0, 0]);
    });
}

function railing(m: MeshBuilder, s: number): void {
  const R = RAILING, n = Math.round((2 * R.x) / R.pitch), foot = roofY(R.z) - 0.01;
  const z = s * R.z;
  pipe(m, "roofRail", [[-R.x - 0.12, foot, z], [-R.x, R.y, z], [R.x, R.y, z], [R.x + 0.12, foot, z]], 0.014, 5);
  m.rod("roofRail", [-R.x, 3.88, z], [R.x, 3.88, z], 0.011, 4);
  for (let i = 1; i < n; i++) { const x = -R.x + i * R.pitch; m.rod("roofRail", [x, foot, z], [x, R.y, z], 0.011, 3, false); }
}

/** The high-voltage line between the pantographs, drawn once: it runs along one side of the middle. */
function line(m: MeshBuilder): void {
  const Z = -0.5;
  m.scope("posts", () => { for (const x of [-5.1, -2.2, -0.6, 2.2, 5.1]) post(m, x, Z, 4.3, 0.05, 2); });
  m.scope("busbar", () => {
    pipe(m, "cable", [[-3.5, 4.5, -0.45], [-2.9, 4.42, Z], [-2.2, 4.35, Z], [-0.6, 4.35, Z], [0.1, 4.42, Z]], 0.018, 4);
    pipe(m, "cable", [[1.55, 4.42, Z], [2.2, 4.35, Z], [2.9, 4.42, Z], [3.5, 4.5, -0.45]], 0.018, 4);
  });
  m.scope("main switch", () => {
    // the air-blast switch: its tank across the roof, two tall insulators with grey heads, the contact arm between
    block(m, "hood", 0.0, 1.65, DECK, 4.12, -0.78, -0.22);
    for (const x of [0.15, 0.85, 1.5]) post(m, x, Z, 4.4, 0.085, 2);
    block(m, "hoodTop", 0.02, 0.98, 4.43, 4.53, -0.58, -0.42);
    m.rod("housing", [0.98, 4.48, Z], [1.5, 4.46, Z], 0.03, 6);
  });
  m.scope("arrester", () => { post(m, -1.4, 0.42, 4.5, 0.09, 3); pipe(m, "cable", [[-1.4, 4.53, 0.42], [-1.4, 4.56, 0], [-1.4, 4.37, Z]], 0.014, 4); });
  m.scope("transformer bushing", () => { post(m, 0.5, 0.42, 4.42, 0.1, 3); pipe(m, "cable", [[0.5, 4.45, 0.42], [0.5, 4.56, 0], [0.5, 4.52, Z]], 0.014, 4); });
  m.scope("hatches", () => {
    for (const [a, b] of [[-2.5, -1.75], [-1.05, 0.15], [0.95, 2.4]] as const) block(m, "hoodPale", a, b, 3.93, 4.06, 0.62, 1.05);
    for (const [a, b] of [[-2.0, -0.9]] as const) block(m, "hoodPale", a, b, 3.93, 4.05, -1.05, -0.7);
  });
}

export function roofEquipment(m: MeshBuilder): void {
  m.scope("roof equipment", () => {
    for (const e of [1, -1]) {
      const end = (): void => {
        m.scope("horns", () => horns(m));
        m.scope("resistor hood", () => hood(m));
        m.scope("pantograph", () => {
          for (const dx of [-0.5, 0.5]) for (const z of [-0.45, 0.45]) post(m, PANTO_X + dx, z, PANTO_Y, 0.065, 2, false);
          singleArm(m, { xc: PANTO_X, roofY: CROWN, baseY: PANTO_Y, h: 1, raised: e < 0, lower: 1.4, upper: 2.3, ownInsulators: true });
        });
      };
      m.scope(e > 0 ? "front end" : "rear end", () => (e > 0 ? end() : m.turned(0, end)));
    }
    m.scope("railings", () => { for (const s of [-1, 1]) railing(m, s); });
    m.scope("high voltage line", () => line(m));
  });
}
