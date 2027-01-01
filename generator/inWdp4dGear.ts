// The ends, the walkways, the bogies and the underframe of the Indian WDP-4D (inWdp4d.ts), from
// the photographs of 40555, 40109, 40112 and 40086 (assets/ir-wdp4d/): the deep steel beam with
// side buffers and a centre coupler over the cattle guard, flat-bar handrail posts, EMD's HTSC
// three-axle bogies with their deep webs cut into arches over the wheels, the round-bellied fuel
// tank and the air reservoirs slung high beside it. Wheel contact at y = 0, cab 1 toward +X.

import { MeshBuilder, ngon, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, extrude, side } from "./dieselParts.ts";

export const END = 10.33; // the cab faces
export const BEAM = 9.982; // the beams' faces
const BUFFER = 10.622; // the buffer heads and the coupler
export const DECK = 1.67; // the walkway
const SILL = 1.57; // the white edge's foot
const SILL_HALF = 1.47;
/** The bogie: its centre from the middle, the axles (outward positive), the wheel radius, its webs' plane (z). */
export const BOGIE = { centre: 6.52, axles: [2.1, 0, -2.1], wheelR: 0.546, z: [1.0, 1.13] as const };
export const TANK = { x0: -2.94, x1: -0.35, y0: 0.32, half: 1.37 };

// ---------------------------------------------------------------------------
// Shared helpers

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** A convex polygon as a fan, facing `out`. */
export function poly(m: MeshBuilder, mat: string, pts: readonly Vec3[], out: Vec3): void {
  if (pts.length < 3) return;
  let n: Vec3 = [0, 0, 0];
  for (let i = 1; i + 1 < pts.length; i++) {
    const c = cross(sub(pts[i]!, pts[0]!), sub(pts[i + 1]!, pts[0]!));
    n = [n[0] + c[0], n[1] + c[1], n[2] + c[2]];
  }
  const l = Math.hypot(n[0], n[1], n[2]) || 1, f = n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0 ? -l : l;
  n = [n[0] / f, n[1] / f, n[2] / f];
  const tri: Vec3[] = [];
  for (let i = 1; i + 1 < pts.length; i++) tri.push(pts[0]!, pts[i]!, pts[i + 1]!);
  m.facets(mat, tri, n);
}

export const sorted = (a: number, b: number): [number, number] => (a < b ? [a, b] : [b, a]);

/** An upright plate on side s whose lower and upper edges run through stations [x, lower y, upper y]. */
function web(m: MeshBuilder, mat: string, st: ReadonlyArray<readonly [number, number, number]>, s: number, z0: number, z1: number): void {
  const a = s * z1, b = s * z0;
  for (let i = 1; i < st.length; i++) {
    const p = st[i - 1]!, q = st[i]!;
    poly(m, mat, [[p[0], p[1], a], [q[0], q[1], a], [q[0], q[2], a], [p[0], p[2], a]], [0, 0, s]);
    poly(m, mat, [[p[0], p[1], a], [q[0], q[1], a], [q[0], q[1], b], [p[0], p[1], b]], [0, -1, 0]);
    poly(m, mat, [[p[0], p[2], a], [q[0], q[2], a], [q[0], q[2], b], [p[0], p[2], b]], [0, 1, 0]);
  }
  for (const k of [0, st.length - 1]) {
    const p = st[k]!, d = p[0] - st[k === 0 ? 1 : k - 1]![0];
    poly(m, mat, [[p[0], p[1], a], [p[0], p[1], b], [p[0], p[2], b], [p[0], p[2], a]], [d, 0, 0]);
  }
}

// ---------------------------------------------------------------------------
// The frame and the ends

export function frame(m: MeshBuilder): void {
  m.scope("sill", () => {
    const t = BEAM - 0.4;
    block(m, "irWhite", -t, t, SILL, DECK, -SILL_HALF, SILL_HALF);
    for (const s of [-1, 1]) poly(m, "walk", [[-t, DECK + 0.004, s * 0.78], [t, DECK + 0.004, s * 0.78], [t, DECK + 0.004, s * (SILL_HALF - 0.05)], [-t, DECK + 0.004, s * (SILL_HALF - 0.05)]], [0, 1, 0]);
    block(m, "irDark", -9.55, 9.55, 1.06, SILL, -0.98, 0.98);
    for (const s of [-1, 1]) block(m, "irFrame", -9.0, 9.0, 1.36, SILL - 0.008, ...side(s, 1.2, 1.38));
  });
  for (const e of [1, -1]) m.scope(e > 0 ? "cab 1 end" : "cab 2 end", () => bufferEnd(m, e));
}

function bufferEnd(m: MeshBuilder, e: number): void {
  const along = (a: number, b: number): [number, number] => sorted(e * a, e * b);
  m.scope("buffer beam", () => {
    // two wings beside the draft gear's dark pocket, a strip over it, the sides running back
    for (const s of [-1, 1]) {
      block(m, "beamSteel", ...along(BEAM - 0.05, BEAM), 0.45, 1.5, ...side(s, 0.24, 1.34));
      block(m, "beamSteel", ...along(BEAM - 0.45, BEAM - 0.05), 0.45, 1.5, ...side(s, 1.28, 1.34));
    }
    block(m, "beamSteel", ...along(BEAM - 0.05, BEAM), 1.32, 1.5, -0.24, 0.24);
    block(m, "irDark", ...along(BEAM - 0.45, BEAM - 0.3), 0.4, 1.49, -1.28, 1.28);
  });
  // the cattle guard: a full-width plate leaning forward to its foot, its lower corners cut off
  m.scope("plough", () => {
    const P = (z: number, y: number, d: number): Vec3 => [e * (BEAM + 0.02 + (0.52 - y) * 0.25 + d), y, z];
    m.slab("beamSteel", [P(-1.34, 0.44, 0), P(-1.14, 0.2, 0), P(1.14, 0.2, 0), P(1.34, 0.44, 0), P(1.34, 0.52, 0), P(-1.34, 0.52, 0)], [-e * 0.06, 0, 0]);
    poly(m, "castDust", [P(-1.2, 0.5, 0.004), P(1.2, 0.5, 0.004), P(1.2, 0.52, 0.004), P(-1.2, 0.52, 0.004)], [e, 0, 0]);
    for (const z of [-0.75, 0.75]) m.rod("irFrame", [e * (BEAM - 0.5), 1.0, z], [e * (BEAM + 0.03), 0.28, z], 0.035, 5, false);
  });
  m.scope("buffers", () => {
    for (const z of [-0.978, 0.978]) {
      const y = 1.05;
      block(m, "castDust", ...along(BEAM, BEAM + 0.04), y - 0.22, y + 0.22, z - 0.2, z + 0.2);
      extrude(m, "castDust", "x", ngon(8, 0.14, 0, z, y), along(BEAM + 0.04, BEAM + 0.34));
      extrude(m, "steel", "x", ngon(8, 0.1, 0, z, y), along(BEAM + 0.34, BUFFER - 0.05));
      extrude(m, "frameGrey", "x", ngon(14, 0.232, 0, z, y), along(BUFFER - 0.05, BUFFER - 0.012));
      extrude(m, "bufferHead", "x", ngon(10, 0.185, 0, z, y), along(BUFFER - 0.012, BUFFER));
    }
  });
  // the centre buffer coupler: shank, head, knuckle, the lifting lever's pin and the chain under it
  m.scope("coupler", () => {
    const y = 1.05;
    block(m, "drawgear", ...along(BEAM - 0.3, BUFFER - 0.34), y - 0.11, y + 0.11, -0.11, 0.11);
    block(m, "castDust", ...along(BEAM, BEAM + 0.06), y + 0.14, y + 0.34, -0.27, 0.16);
    block(m, "drawgear", ...along(BUFFER - 0.34, BUFFER - 0.04), y - 0.19, y + 0.19, ...sorted(-e * 0.22, -e * 0.03));
    const knuckle: Ring = [[e * (BUFFER - 0.3), e * 0.2], [e * (BUFFER - 0.03), e * 0.2], [e * (BUFFER - 0.005), e * 0.06], [e * (BUFFER - 0.12), e * 0.01], [e * (BUFFER - 0.34), e * 0.01]];
    m.prism("drawgear", knuckle, y - 0.15, y + 0.15);
    m.cap("drawgear", knuckle, y - 0.15, false);
    m.prism("castDust", ngon(8, 0.05, 0, e * (BUFFER - 0.2), e * 0.1), y - 0.42, y - 0.15);
    m.cap("castDust", ngon(8, 0.05, 0, e * (BUFFER - 0.2), e * 0.1), y - 0.42, false);
    m.rod("castDust", [e * (BUFFER - 0.25), y + 0.15, e * 0.1], [e * (BUFFER - 0.25), y + 0.36, e * 0.1], 0.02, 5);
    // the lever across the beam, its handles bent down at the sides
    for (const s of [-1, 1]) {
      m.rod("castPale", [e * (BEAM + 0.1), 1.4, s * 0.3], [e * (BEAM + 0.1), 1.4, s * 1.2], 0.018, 5);
      m.rod("castPale", [e * (BEAM + 0.1), 1.4, s * 1.2], [e * (BEAM + 0.1), 0.98, s * 1.25], 0.018, 5);
      for (const z of [0.42, 1.1]) block(m, "castDust", ...along(BEAM, BEAM + 0.11), 1.375, 1.425, ...side(s, z, z + 0.04));
    }
  });
  m.scope("hoses", () => {
    // seen from ahead: the brake pipes to the left of the coupler, the feed pipe's cock to the right
    const hose = (mat: string, pts: ReadonlyArray<readonly [number, number, number]>, r: number): void => {
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1]!, b = pts[i]!;
        m.rod(mat, [e * (BEAM + a[0]), a[1], -e * a[2]], [e * (BEAM + b[0]), b[1], -e * b[2]], r, 4, i === pts.length - 1);
      }
    };
    for (const a of [-0.55, 0.5]) block(m, "castPale", ...along(BEAM, BEAM + 0.1), 1.12, 1.24, ...sorted(-e * (a - 0.05), -e * (a + 0.05)));
    hose("castPale", [[0.06, 1.18, -0.55], [0.17, 1.1, -0.5], [0.2, 1.0, -0.46]], 0.032);
    hose("rubber", [[0.2, 1.0, -0.46], [0.22, 0.72, -0.37], [0.24, 0.42, -0.36], [0.25, 0.3, -0.33]], 0.028);
    hose("rubber", [[0.1, 1.12, -0.58], [0.2, 0.9, -0.55], [0.22, 0.66, -0.42], [0.22, 0.44, -0.42]], 0.028);
    hose("rubber", [[0.06, 1.16, 0.5], [0.18, 1.02, 0.52], [0.2, 0.72, 0.6], [0.16, 0.6, 0.48], [0.1, 0.56, 0.3]], 0.025);
    block(m, "castPale", ...along(BEAM + 0.2, BEAM + 0.27), 0.25, 0.32, ...sorted(e * 0.29, e * 0.37));
  });
  // the crew's ladder behind the beam and the tall sand box with its eye, under the cab's corner
  m.scope("corner", () => {
    for (const s of [-1, 1]) {
      for (const x of [BEAM - 0.1, BEAM - 0.4]) block(m, "irFrame", ...along(x - 0.04, x), 0.24, SILL - 0.004, ...side(s, 1.345, 1.395));
      for (const y of [0.26, 0.64, 1.04, 1.38]) block(m, "castDust", ...along(BEAM - 0.41, BEAM - 0.12), y, y + 0.035, ...side(s, 1.2, 1.392));
      const ring: Ring = [[e * 9.02, s * 1.0], [e * 9.58, s * 1.0], [e * 9.58, s * 1.4], [e * 9.02, s * 1.4]];
      m.prism("castDust", ring, 0.86, SILL - 0.004, false);
      m.cap("castDust", ring, 0.86, false);
      poly(m, "openings", ngon(10, 0.075, 0, e * 9.3, 1.45).map(([x, y]): Vec3 => [x, 1.45 + (y - 1.45) * 1.2, s * 1.404]), [0, 0, s]);
      m.rod("irFrame", [e * 9.45, 0.86, s * 1.1], [e * 9.38, 0.2, s * 0.86], 0.03, 5);
    }
  });
}

// ---------------------------------------------------------------------------
// The walkways

/** The rail in three lengths between the two step openings, its ends bent down to the steps, on flat posts with a gusset at the sill; the sand boxes at the edge. */
export function walkways(m: MeshBuilder): void {
  const z = 1.49, y = 2.56;
  for (const sd of [-1, 1])
    m.scope(sd > 0 ? "right rail" : "left rail", () => {
      const pipe = (pts: ReadonlyArray<readonly [number, number, number]>): void => {
        for (let i = 1; i < pts.length; i++) {
          const a = pts[i - 1]!, b = pts[i]!;
          m.rod("irBlue", [a[0], a[1], sd * a[2]], [b[0], b[1], sd * b[2]], 0.021, 5, false);
        }
      };
      pipe([[-8.06, y, z], [-5.69, y, z], [-5.59, y - 0.1, z], [-5.59, 1.34, z + 0.03], [-5.49, 1.24, z + 0.03]]);
      pipe([[-5.02, 1.24, z + 0.03], [-4.92, 1.34, z + 0.03], [-4.92, y - 0.1, z], [-4.82, y, z], [4.93, y, z], [5.03, y - 0.1, z], [5.03, 1.34, z + 0.03], [5.13, 1.24, z + 0.03]]);
      pipe([[5.6, 1.24, z + 0.03], [5.7, 1.34, z + 0.03], [5.7, y - 0.1, z], [5.8, y, z], [7.9, y, z]]);
      for (const x of [-7.19, -6.01, -4.55, -3.46, -2.61, -1.8, -0.72, 0.36, 1.44, 2.51, 3.63, 4.69, 6.15, 7.29]) {
        block(m, "castDust", x - 0.035, x + 0.035, 1.9, y - 0.01, ...side(sd, z - 0.03, z - 0.008));
        m.slab("castDust", [[x - 0.09, SILL + 0.01, sd * (z - 0.004)], [x + 0.09, SILL + 0.01, sd * (z - 0.004)], [x + 0.035, 1.9, sd * (z - 0.004)], [x - 0.035, 1.9, sd * (z - 0.004)]], [0, 0, -sd * 0.024]);
      }
      // the folding step between the bent ends
      for (const x of [-5.25, 5.37]) {
        block(m, "castDust", x - 0.2, x + 0.2, 1.2, 1.235, ...side(sd, 1.3, z + 0.05));
        for (const d of [-0.18, 0.15]) block(m, "irFrame", x + d, x + d + 0.03, 1.235, SILL, ...side(sd, 1.32, 1.36));
      }
      // the sand boxes standing through the walkway's edge, pointed below, a sloping lid above
      for (const c of [-3.9, 4.2]) {
        const inner = c < 0 ? 1 : -1;
        const q = (top: number): Ring => [[sd * 1.3, 1.24], [sd * 1.42, 1.1], [sd * 1.56, 1.24], [sd * 1.56, top], [sd * 1.3, top]];
        m.sweep("castDust", "x", q(inner > 0 ? 1.78 : 1.98), c - 0.38, q(inner > 0 ? 1.98 : 1.78), c + 0.38);
        m.prism("irFrame", ngon(8, 0.07, 0, c + inner * 0.18, sd * 1.43), 1.9, 2.02);
      }
    });
}

// ---------------------------------------------------------------------------
// The bogies

/** The web's stations outward from the bogie's centre: [o, lower edge, upper edge]: an arch over every wheel, a deep tooth between each pair. */
const WEB: ReadonlyArray<readonly [number, number, number]> = [
  [-3.03, 0.6, 0.82], [-2.65, 0.7, 1.07], [-1.85, 0.72, 1.07], [-1.54, 0.48, 0.96], [-1.43, 0.35, 0.96], [-1.04, 0.35, 0.96], [-0.37, 0.68, 0.96],
  [0.16, 0.72, 0.96], [0.49, 0.35, 0.96], [1.38, 0.35, 0.96], [1.72, 0.7, 0.96], [2.28, 0.76, 0.96], [2.65, 0.72, 0.93],
];

/** The bogie under cab e, outward toward its cab. */
export function truck(m: MeshBuilder, e: number): void {
  m.bogie(() => {
    const N = 20, B = BOGIE, xc = e * B.centre;
    const ay = B.wheelR * Math.cos(Math.PI / N);
    const [z0, z1] = B.z;
    const X = (a: number, b: number): [number, number] => sorted(xc + e * a, xc + e * b);
    for (const o of B.axles)
      m.scope("wheelset", () => {
        const x = xc + e * o;
        const axle = ngon(6, 0.08, 0, x, ay);
        m.sweep("wheelDisc", "z", axle, -0.7, axle, 0.7, false);
        for (const s of [-1, 1]) {
          extrude(m, "tyreWorn", "z", ngon(N, B.wheelR, Math.PI / N, x, ay), side(s, 0.665, 0.8));
          const disc = ngon(14, B.wheelR * 0.84, 0, x, ay), [d0, d1] = side(s, 0.8, 0.82);
          m.sweep("wheelDisc", "z", disc, d0, disc, d1, false);
          poly(m, "wheelDisc", disc.map(([p, q]): Vec3 => [p, q, s * 0.82]), [0, 0, s]);
        }
      });
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right side frame" : "left side frame", () => {
        m.scope("web", () => web(m, "castDust", WEB.map(([o, a, b]): [number, number, number] => [xc + e * o, a, b]), s, z0, z1));
        // the flange along its top, the drop arm at the outer end, the two holes in the outer tooth
        block(m, "irFrame", ...X(-1.5, 2.62), 0.96, 0.99, ...side(s, z0 - 0.02, z1 + 0.05));
        block(m, "irFrame", ...X(-2.62, -1.88), 1.07, 1.1, ...side(s, z0 - 0.02, z1 + 0.05));
        web(m, "castDust", [[xc + e * 2.58, 0.6, 0.8], [xc + e * 2.9, 0.34, 0.52]], s, z0 + 0.02, z1 - 0.02);
        for (const o of [0.74, 1.12]) poly(m, "openings", ngon(10, 0.075, 0, xc + e * o, 0.52).map(([x, y]): Vec3 => [x, y, s * (z1 + 0.004)]), [0, 0, s]);
        // the inner frame and the brake gear fill the gaps between the wheels
        for (const o of [-1.05, 1.05]) {
          block(m, "irDark", ...X(o - 0.43, o + 0.43), 0.34, 0.96, ...side(s, 0.84, z0 - 0.01));
          block(m, "irFrame", ...X(o - 0.5, o - 0.43), 0.3, 0.8, ...side(s, 0.69, 0.79));
        }
        block(m, "irDark", ...X(-2.98, -2.72), 0.4, 0.86, ...side(s, 0.84, z0));
        for (const o of B.axles) {
          const x = xc + e * o;
          m.scope("journal", () => {
            // the axle box between its guides, the foot plates below, the damper before it, coils behind
            block(m, "castDust", x - 0.17, x + 0.17, 0.34, 0.74, ...side(s, 0.9, z1 + 0.02));
            extrude(m, "castPale", "z", ngon(10, 0.13, 0, x, ay), side(s, z1 + 0.02, z1 + 0.06));
            for (const d of [-0.19, 0.19]) block(m, "castPale", x + d - 0.03, x + d + 0.03, 0.26, 0.84, ...side(s, z1, z1 + 0.14));
            block(m, "castPale", x - 0.22, x + 0.22, 0.24, 0.275, ...side(s, z1 - 0.06, z1 + 0.15));
            block(m, "castPale", x - 0.16, x + 0.16, 0.37, 0.4, ...side(s, z1 + 0.01, z1 + 0.13));
            block(m, "castDust", x - 0.16, x + 0.16, 0.84, 0.9, ...side(s, z1, z1 + 0.13));
            m.prism("damper", ngon(5, 0.045, 0, x + e * 0.06, s * (z1 + 0.1)), 0.66, 1.06);
            for (const d of [-0.34, 0.34]) m.prism("spring", ngon(5, 0.085, 0, x + d, s * 0.92), 0.42, 0.8, false);
            block(m, "irFrame", x - 0.44, x + 0.44, 0.36, 0.42, ...side(s, 0.84, 1.0));
          });
        }
        // the brake cylinders lying on the frame over the outer and the middle axle, their pipe
        for (const o of [1.84, -0.12]) {
          extrude(m, "castPale", "x", ngon(10, 0.125, 0, s * 1.14, 1.12), X(o - 0.26, o + 0.2));
          extrude(m, "castDust", "x", ngon(8, 0.06, 0, s * 1.14, 1.12), X(o + 0.2, o + 0.38));
          block(m, "irFrame", ...X(o - 0.14, o + 0.08), 0.98, 1.06, ...side(s, 1.02, 1.2));
        }
        m.rod("castPale", [xc + e * 1.56, 1.16, s * 1.22], [xc + e * 0.26, 1.13, s * 1.22], 0.016, 4);
      });
    m.scope("transoms", () => {
      for (const o of [-1.05, 1.05]) block(m, "irDark", ...X(o - 0.14, o + 0.14), 0.62, 0.94, -z0, z0);
      block(m, "irDark", xc - 0.32, xc + 0.32, 0.9, 1.07, -0.55, 0.55);
      // the rubber stacks the body rests on
      for (const o of [-0.95, 0.95]) for (const s of [-1, 1]) m.prism("irDark", ngon(6, 0.17, 0, xc + e * o, s * 0.86), 0.94, 1.1);
      for (const o of B.axles) {
        const motor = ngon(6, 0.27, 0, xc + e * (o > 1 ? o - 0.52 : o + 0.52), ay + 0.05);
        m.sweep("irDark", "z", motor, -0.6, motor, 0.6);
      }
    });
  });
}

// ---------------------------------------------------------------------------
// Between the bogies

export function underframe(m: MeshBuilder): void {
  const t = TANK;
  m.scope("fuel tank", () => {
    // flat above, its flanks running into a round belly
    const pts: Array<[number, number]> = [[t.half, 1.12], [t.half, 0.86], [t.half - 0.04, 0.7], [t.half - 0.15, 0.53], [t.half - 0.32, 0.4], [t.half - 0.56, t.y0]];
    const q: Ring = [...pts.map(([z, y]): [number, number] => [-z, y]), ...pts.slice().reverse()];
    m.sweep("castDust", "x", q, t.x0, q, t.x1);
    for (const s of [-1, 1]) {
      // its straps and lifting brackets, the gauge and the filler
      for (const x of [t.x0 + 0.5, t.x1 - 0.55]) {
        block(m, "irFrame", x - 0.04, x + 0.04, 0.86, 1.3, ...side(s, t.half - 0.04, t.half + 0.02));
        poly(m, "irFrame", [[x - 0.04, 0.862, s * (t.half + 0.006)], [x + 0.04, 0.862, s * (t.half + 0.006)], [x + 0.04, 0.7, s * (t.half - 0.032)], [x - 0.04, 0.7, s * (t.half - 0.032)]], [0, -0.2, s]);
      }
      block(m, "irRed", t.x1 - 0.95, t.x1 - 0.87, 0.9, 1.1, ...side(s, t.half - 0.01, t.half + 0.02));
      extrude(m, "castPale", "z", ngon(8, 0.07, 0, -1.75, 1.02), side(s, t.half - 0.01, t.half + 0.06));
    }
    block(m, "irDark", t.x0 + 0.1, t.x1 - 0.1, 1.0, 1.14, -1.0, 1.0);
  });
  // the main reservoirs slung under the sill, one over the tank and one toward cab 1
  m.scope("air reservoirs", () => {
    for (const s of [-1, 1])
      for (const [x0, x1] of [[-1.78, 0.15], [1.07, 2.8]] as Array<[number, number]>) {
        const c = s * 1.24, y = 1.34, r = ngon(10, 0.205, 0, c, y), d = ngon(10, 0.12, 0, c, y);
        m.sweep("castPale", "x", r, x0 + 0.07, r, x1 - 0.07, false);
        m.sweep("castPale", "x", d, x0, r, x0 + 0.07, false);
        m.sweep("castPale", "x", r, x1 - 0.07, d, x1, false);
        for (const k of [x0, x1]) poly(m, "castDust", d.map(([z, yy]): Vec3 => [k, yy, z]), [k === x0 ? -1 : 1, 0, 0]);
        for (const x of [x0 + 0.4, x1 - 0.4]) block(m, "irFrame", x - 0.03, x + 0.03, y - 0.1, SILL, ...side(s, 1.4, 1.46));
      }
  });
  // the compressor's and battery boxes toward cab 1, the daylight between them and the tank as on the side view
  m.scope("equipment boxes", () => {
    block(m, "irFrame", 1.55, 2.86, 0.52, 1.14, -1.3, 1.3);
    block(m, "irDark", 1.08, 1.55, 0.72, 1.14, -1.18, 1.18);
    block(m, "irDark", 2.86, 3.36, 0.8, 1.14, -1.0, 1.0);
    block(m, "irDark", -3.4, t.x0 - 0.02, 0.84, 1.14, -1.0, 1.0);
    block(m, "irDark", t.x1, 1.08, 0.95, 1.14, -0.7, 0.7);
    for (const s of [-1, 1]) {
      for (const y of [0.7, 0.98]) block(m, "castDust", 1.61, 2.8, y, y + 0.03, ...side(s, 1.3, 1.32));
      block(m, "castPale", 2.16, 2.21, 0.56, 1.1, ...side(s, 1.3, 1.318));
      // the pipes and drain cocks along the sill
      m.rod("castDust", [-3.5, 1.28, s * 1.12], [-1.85, 1.28, s * 1.12], 0.025, 5);
      m.rod("castDust", [2.9, 1.3, s * 1.12], [3.8, 1.3, s * 1.12], 0.025, 5);
      // the pale air filters by the sand box
      for (const x of [3.08, 3.34]) m.prism("frameGrey", ngon(8, 0.085, 0, x, s * 1.26), 1.06, 1.42);
      for (const x of [3.08, 3.34]) m.cap("frameGrey", ngon(8, 0.085, 0, x, s * 1.26), 1.06, false);
    }
  });
}
