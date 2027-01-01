// What the SNCF CC 40100 (frCc40100.ts) runs on, measured on the photograph of 40110's bogie through a camera
// fitted to the same body (assets/sncf-cc40100/SOURCES.md): two monomotor C bogies, alike and facing the same
// way, their axles 1.6 and 1.75 m apart. Every axle box is a big casting between two coil springs on one foot: a
// tall coil (0.45 m) on its +x side, a slimmer one on the other. A deep frame stands over them with an arch
// between the second and third axles, a battery box in it, and a drilled bracket with a slanting rod between the
// first and second; dampers hang by the outer coils. Between the bogies one long box narrows toward the rail.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { boss } from "./cd130Body.ts";
import { rect, surfaceDecal, surfacePanel, sweepZ, type Place } from "./czElectricKit.ts";
import { wallAt } from "./smallDieselKit.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { bentRod } from "./atObb1142Body.ts";
import { SILL } from "./frCc40100Body.ts";

/** The bogies' centres, the axles' offsets (toward +x in both), the wheels' radius (the published 1.10 m). */
export const BOGIE_X = 7.08, AXLES = [-1.65, -0.05, 1.7] as const, WHEEL_R = 0.55;

/** A tall coil spring: its turns as leaning bands round a dark core, so the gaps between them read from afar. */
function coil(m: MeshBuilder, x: number, z: number, y0: number, y1: number, r: number, turns: number): void {
  const pitch = (y1 - y0) / turns, h = pitch * 0.62, N = 6, lean = pitch * 0.42;
  m.loft("underframe", ngon(6, r * 0.8, 0, x, z), y0, ngon(6, r * 0.8, 0, x, z), y1, false);
  const at = (i: number, y: number): Vec3 => { const a = (2 * Math.PI * (i + 0.5)) / N; return [x + r * Math.cos(a), y + lean * 0.5 * Math.cos(a), z + r * Math.sin(a)]; };
  for (let k = 0; k < turns; k++)
    for (let i = 0; i < N; i++) {
      const y = y0 + pitch * k + (pitch - h) / 2;
      const out: Vec3[] = [at(i, y), at(i + 1, y), at(i + 1, y + h), at(i, y), at(i + 1, y + h), at(i, y + h)];
      const a = (2 * Math.PI * (i + 1)) / N;
      m.facets("spring", out, [Math.cos(a), 0, Math.sin(a)]);
    }
}

function wheelset(m: MeshBuilder, x: number, ay: number): void {
  const N = 14, axle = ngon(6, 0.09, 0, x, ay);
  m.sweep("steel", "z", axle, -0.7, axle, 0.7, false);
  for (const s of [-1, 1]) {
    sweepZ(m, "tyre", ngon(N, WHEEL_R, 0, x, ay), side(s, 0.665, 0.8));
    surfaceDecal(m, "wheel", wallAt(s, 0.8), [0, 0, s], [ngon(N, WHEEL_R - 0.05, 0, x, ay)], 0.006);
  }
}

/** An axle box with its foot and two coils on side s; the third axle's tall coil stands lower. */
function axleBox(m: MeshBuilder, x: number, s: number, ay: number, i: number): void {
  const low = i === 2, big = low ? [0.3, 0.69] : [0.44, 0.84], bx = x + [0.47, 0.41, 0.34][i]!, sx = x - [0.27, 0.27, 0.29][i]!;
  const poly = (mat: string, q: Ring, a: number, b: number): void => sweepZ(m, mat, q.map(([u, v]): [number, number] => [x + u, v]), side(s, a, b));
  m.scope("axle box", () => {
    poly("gear", [[-0.17, 0.3], [0.19, 0.3], [0.21, 0.62], [0.15, 0.86], [-0.13, 0.86], [-0.2, 0.62]], 0.87, 1.2);
    // the foot reaching out under both coils
    const f = low ? 0.3 : 0.44;
    poly("gear", [[sx - x - 0.1, 0.33], [-0.12, 0.25], [bx - x - 0.1, f - 0.14], [bx - x + 0.15, f - 0.1], [bx - x + 0.15, f], [0.1, f + 0.02], [-0.1, 0.42], [sx - x - 0.1, 0.42]], 0.93, 1.24);
    boss(m, "gearLight", "z", ngon(10, 0.17, Math.PI / 10, x, ay + 0.05), s * 1.2, s * 1.255);
    if (!low) {
      boss(m, "steel", "z", ngon(8, 0.075, Math.PI / 8, x, ay + 0.05), s * 1.255, s * 1.34);
    }
  });
  m.scope("springs", () => {
    coil(m, bx, s * 1.1, big[0]!, big[1]!, 0.118, 6);
    block(m, "gear", bx - 0.13, bx + 0.13, big[1]!, big[1]! + 0.06, ...side(s, 0.96, 1.23));
    block(m, "frame", bx - 0.06, bx + 0.06, big[1]! + 0.055, 0.97, ...side(s, 1.04, 1.16));
    coil(m, sx, s * 1.08, 0.42, 0.79, 0.092, 4);
    block(m, "gear", sx - 0.11, sx + 0.11, 0.79, 0.86, ...side(s, 0.95, 1.2));
  });
}

function bogieSide(m: MeshBuilder, xc: number, s: number, ay: number): void {
  const X = (d: number): number => xc + d, poly = (q: Ring): Ring => q.map(([d, y]): [number, number] => [X(d), y]);
  m.scope("frame", () => {
    // the beam along the top, its webs down between the axles, the arch round the battery box
    sweepZ(m, "frame", poly([[-2.28, 0.835], [2.42, 0.835], [2.42, 1.0], [-2.28, 1.0]]), side(s, 0.86, 1.06));
    const arch: Ring = [[0.55, 0.36], [0.58, 0.6], [0.66, 0.73], [0.79, 0.8], [0.92, 0.73], [1.0, 0.6], [1.03, 0.36]], out: Ring = [[0.3, 0.36], [0.32, 0.86], [0.5, 0.95], [0.79, 0.95], [1.08, 0.95], [1.27, 0.86], [1.29, 0.36]];
    plate(m, "frame", poly(out).reverse(), poly(arch).reverse(), ...side(s, 0.9, 1.12));
    for (const [a, b] of [[0.22, 0.56], [0.99, 1.33]] as const) block(m, "gear", X(a), X(b), 0.33, 0.46, ...side(s, 0.91, 1.22));
    sweepZ(m, "frame", poly([[-1.32, 0.4], [-0.45, 0.4], [-0.35, 0.855], [-1.05, 0.855]]), side(s, 0.84, 0.935));
    block(m, "frame", X(-2.28), X(-2.1), 0.44, 0.85, ...side(s, 0.895, 1.15));
  });
  m.scope("battery box", () => block(m, "gearLight", X(0.56), X(0.99), 0.36, 0.61, ...side(s, 0.95, 1.27)));
  m.scope("bracket", () => {
    // the drilled bracket hung from the frame and the rod slanting down to its foot
    sweepZ(m, "gear", poly([[-0.97, 0.5], [-0.89, 0.46], [-0.83, 0.5], [-0.83, 0.92], [-0.97, 0.92]]), side(s, 1.0, 1.2));
    surfaceDecal(m, "underframe", wallAt(s, 1.2), [0, 0, s], [0.58, 0.7, 0.82].map((y) => ngon(6, 0.025, 0, X(-0.9), y)), 0.004);
    m.rod("gear", [X(-0.38), 0.84, s * 1.08], [X(-0.9), 0.52, s * 1.08], 0.05, 6);
    block(m, "gear", X(-0.5), X(-0.28), 0.8, 0.98, ...side(s, 1.0, 1.24));
  });
  AXLES.forEach((d, i) => m.scope(`axle ${i + 1}`, () => axleBox(m, X(d), s, ay, i)));
  m.scope("dampers", () => {
    for (const [d, y0, y1] of [[2.26, 0.3, 0.8], [-0.92 - 0.01, 0.42, 0.8]] as const) {
      const z = s * (d > 0 ? 1.14 : 1.27);
      m.rod("gearLight", [X(d), (y0 + y1) / 2, z], [X(d), y1, z], 0.06, 5);
      m.rod("steel", [X(d), y0, z], [X(d), (y0 + y1) / 2 + 0.01, z], 0.045, 5, false);
      block(m, "gear", X(d) - 0.07, X(d) + 0.07, y1 - 0.01, 0.98, ...side(s, 1.0, 1.24));
    }
  });
  m.scope("tread", () => {
    // the cradle before the third axle's box: a tread between two triangular cheeks
    const x = X(AXLES[2]);
    block(m, "gearLight", x - 0.24, x + 0.24, 0.4, 0.425, ...side(s, 1.26, 1.4));
    for (const u of [-0.24, 0.24]) sweepZ(m, "gearLight", [[x + u - 0.012, 0.425], [x + u + 0.012, 0.425], [x + u + 0.012, 0.6], [x + u - 0.012, 0.6]], side(s, 1.26, 1.33));
  });
  m.scope("earth cables", () => {
    for (const [d, y] of [[0.3, 0.6]] as const)
      bentRod(m, "cable", ([[d, 1.08, 1.34], [d + 0.02, y + 0.06, 1.35], [d + 0.14, y - 0.04, 1.34], [d + 0.32, y + 0.06, 1.27]] as const).map(([u, v, z]): Vec3 => [X(u), v, s * z]), 0.014, 4);
  });
}

function bogie(m: MeshBuilder, xc: number): void {
  m.bogie(() => {
    const ay = WHEEL_R * Math.cos(Math.PI / 14);
    for (const d of AXLES) m.scope("wheelset", () => wheelset(m, xc + d, ay));
    for (const s of [-1, 1]) m.scope(s > 0 ? "right" : "left", () => bogieSide(m, xc, s, ay));
    m.scope("motor", () => {
      // the one motor and its gear case, the cross members, as one dark mass between the wheels
      block(m, "underframe", xc - 2.2, xc + 2.3, 0.32, 1.0, -0.6, 0.6);
      const q = ngon(10, 0.42, 0, xc + 0.8, 0.66);
      m.sweep("underframe", "z", q, -0.64, q, 0.64);
      for (const d of [-2.2, 2.34]) block(m, "frame", xc + d - 0.06, xc + d + 0.06, 0.84, 0.99, -0.87, 0.87);
    });
  });
}

/** The brackets and steps hanging from the body over the bogies; the cab's own stand at both ends alike. */
function bodyGear(m: MeshBuilder): void {
  for (const s of [-1, 1]) {
    for (const e of [-1, 1])
      m.scope(`${e > 0 ? "front" : "rear"} ${s > 0 ? "right" : "left"} step`, () => {
        // the pale box under the door, open in front, its inner cheek cut to a point
        const o = (q: Ring): Ring => (e > 0 ? q : q.map(([x, y]): [number, number] => [-x, y]).reverse());
        const at = wallAt(s, 1.46), n: Vec3 = [0, 0, s];
        sweepZ(m, "body", o([[8.64, 0.88], [9.02, 0.88], [9.02, 1.085], [8.36, 1.085]]), side(s, 1.2, 1.46));
        surfaceDecal(m, "pocket", at, n, [o(rect(8.66, 0.905, 8.95, 1.045))], 0.004);
        block(m, "grate", ...side(e, 8.64, 8.97), 0.885, 0.905, ...side(s, 1.46, 1.5));
        for (const x of [-6.9, 6.9]) if (Math.sign(x) === e) block(m, "steel", x - 0.27, x + 0.27, 1.045, 1.095, ...side(s, 1.425, 1.465));
      });
    for (const xc of [-BOGIE_X, BOGIE_X])
      m.scope(s > 0 ? "right hangers" : "left hangers", () => {
        for (const [d, w] of [[-0.7, 0.13], [1.18, 0.07], [-1.95, 0.08]] as const) {
          const x = xc + d;
          sweepZ(m, d === -0.7 ? "body" : "gear", [[x - w * 0.55, 0.83], [x + w * 0.55, 0.83], [x + w, SILL + 0.004], [x - w, SILL + 0.004]], side(s, 1.36, 1.44));
        }
      });
  }
}

/** The long box between the bogies: its ends slant in, its sides too; the vents and doors along each side. */
function equipment(m: MeshBuilder): void {
  const top = SILL + 0.02, foot = 0.25, [z0, z1] = [1.42, 1.34];
  const ring = (a: number, b: number, z: number): Ring => [[b, z], [b, -z], [a, -z], [a, z]];
  m.cap("gear", ring(-3.62, 3.88, z1), foot, false);
  m.loft("gear", ring(-3.62, 3.88, z1), foot, ring(-4.42, 4.72, z0), top, false);
  const l = Math.hypot(top - foot, z0 - z1);
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right" : "left", () => {
      const at: Place = (x, y, d) => [x, y - ((z0 - z1) / l) * d, s * (z1 + ((z0 - z1) * (y - foot)) / (top - foot) + ((top - foot) / l) * d)], n: Vec3 = [0, -0.05, s];
      // slanting panels: each leans with the near end, seven with a mesh vent
      const mid = 0.1, lean = (x: number): number => ((x - mid) / 4.5) * 0.35, strip = (x: number, w: number, a: number, b: number): Ring => [[x + lean(x) * -(1.05 - a), a], [x + w + lean(x + w) * -(1.05 - a), a], [x + w + lean(x + w) * -(1.05 - b), b], [x + lean(x) * -(1.05 - b), b]];
      surfaceDecal(m, "groove", at, n, [-3.5, -2.55, -1.75, -0.95, -0.15, 0.55, 1.15, 2.35, 3.15, 3.95].map((x) => strip(x, 0.016, 0.3, 1.05)), 0.004);
      for (const x of [-2.4, -1.6, -0.8, 0.62, 1.2, 2.42, 3.25]) {
        const w = x === 0.62 || x === 1.2 ? 0.46 : 0.58;
        surfacePanel(m, "gear", at, n, strip(x, w, 0.52, 1.0), 0, 0.016);
        surfaceDecal(m, "louvre", at, n, [strip(x + 0.04, w - 0.08, 0.56, 0.96)], 0.02);
        surfaceDecal(m, "gear", at, n, [0.65, 0.76, 0.87].map((y) => strip(x + 0.06, w - 0.12, y - 0.018, y + 0.018)), 0.024);
      }
      for (const x of [3.4]) m.rod("cock", at(x, 0.5, 0.03), at(x + 0.14, 0.62, 0.05), 0.02, 5);
    });
}

/** The bogies, what hangs beside them and the box between them. */
export function cc40100Gear(m: MeshBuilder): void {
  m.scope("bogies", () => { for (const e of [1, -1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => bogie(m, e * BOGIE_X)); });
  m.scope("body gear", () => bodyGear(m));
  m.scope("equipment box", () => equipment(m));
}
