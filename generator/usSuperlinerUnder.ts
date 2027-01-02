// The Amtrak Superliner's running gear (usSuperliner.ts; docs/models/us-carbodies.md): the
// Superliner I's MD 76 trucks - a heavy gooseneck equaliser beam that dips between the axles and
// curls over both axle boxes, the truck frame arched over the wheels behind it, coil springs
// between the two, the bolster with its air springs - the anchors the body pulls them by, and the
// steps at the car's corners. Read at 129 px/m on photo-superliner-trucks.jpg and through the
// camera fitted to photo-amtk-34515.jpg.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import { extrude } from "./dieselParts.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { SL_END, SL_FLOOR, SL_TRUCK, slAt, slPanel, slSkin, slSideFlute } from "./usSuperlinerShell.ts";
import type { Pt } from "./sliceLoft.ts";

/** 36 in wheels at 8 ft 6 in; each stands on a flat. */
const R = 0.4572, AXLE = 1.2954, N = 18;
const AY = R * Math.cos(Math.PI / N);

/** Half the equaliser beam, from the truck's centre outward: its lower edge and its upper edge. */
const GOOSE_LOW: readonly Pt[] = [[0, 0.11], [0.86, 0.11], [1.0, 0.16], [1.08, 0.29], [1.08, 0.58], [1.12, 0.665], [1.2, 0.7], [1.34, 0.69], [1.45, 0.62]];
const GOOSE_TOP: readonly Pt[] = [[0, 0.35], [0.68, 0.35], [0.78, 0.38], [0.83, 0.46], [0.83, 0.62], [0.88, 0.76], [1.02, 0.86], [1.29, 0.88], [1.52, 0.76]];
/** Half the frame behind it: over the wheel and down outside the axle box. */
const FRAME_TOP: readonly Pt[] = [[0, 0.74], [0.36, 0.74], [0.62, 0.82], [0.84, 0.95], [1.1, 1.02], [1.4, 1.0], [1.58, 0.87], [1.65, 0.64], [1.65, 0.22]];
const FRAME_LOW: readonly Pt[] = [[0, 0.5], [0.36, 0.5], [0.6, 0.58], [0.8, 0.7], [1.05, 0.78], [1.36, 0.78], [1.47, 0.7], [1.5, 0.56], [1.5, 0.22]];

function coil(m: MeshBuilder, x: number, z: number): void {
  const r = [0.135, 0.1, 0.135, 0.1, 0.135, 0.1, 0.135];
  for (let i = 0; i + 1 < r.length; i++) m.loft("slTruck", ngon(8, r[i]!, 0, x, z), 0.35 + i * 0.061, ngon(8, r[i + 1]!, 0, x, z), 0.35 + (i + 1) * 0.061);
}

/** A truck at model x; `q` points to the car's middle. */
function truck(m: MeshBuilder, x: number, q: number): void {
  m.bogie(() => {
    for (const k of [-1, 1])
      m.scope("wheelset", () => {
        const c = x + k * AXLE;
        const axle = ngon(8, 0.085, 0, c, AY);
        m.sweep("slTruckDark", "z", axle, -1.0, axle, 1.0);
        for (const s of [-1, 1]) {
          extrude(m, "slTyre", "z", ngon(N, R, 0, c, AY), side(s, 0.665, 0.8));
          extrude(m, "slTruckDark", "z", ngon(12, R * 0.78, 0, c, AY), side(s, 0.8, 0.816));
        }
      });
    for (const s of [-1, 1]) {
      const both = (mat: string, top: readonly Pt[], low: readonly Pt[], z0: number, z1: number): void => {
        for (const k of [-1, 1]) plate(m, mat, top.map(([a, y]): Pt => [x + k * a, y]), low.map(([a, y]): Pt => [x + k * a, y]), ...side(s, z0, z1));
      };
      m.scope("frame", () => both("slTruck", FRAME_TOP, FRAME_LOW, 0.9, 1.06));
      m.scope("equaliser", () => both("slBeam", GOOSE_TOP, GOOSE_LOW, 1.13, 1.235));
      m.scope("axle boxes", () => {
        for (const k of [-1, 1]) {
          const c = x + k * AXLE;
          extrude(m, "slTruckDark", "z", [[c - 0.19, 0.27], [c + 0.19, 0.27], [c + 0.19, 0.69], [c - 0.19, 0.69]], side(s, 0.9, 1.16));
          block(m, "slTruck", c - 0.24, c + 0.24, 0.2, 0.26, ...side(s, 0.91, 1.2));
          extrude(m, "slBox", "z", ngon(12, 0.155, 0, c, AY), side(s, 1.15, 1.215));
          extrude(m, "slTruckDark", "z", [[c - 0.1, AY - 0.055], [c + 0.1, AY - 0.055], [c, AY + 0.11]], side(s, 1.2, 1.228));
          extrude(m, "slSteel", "z", ngon(6, 0.03, 0, c, AY), side(s, 1.2, 1.24));
          coil(m, x + k * 0.7, s * 1.13);
          for (const y of [0.3, 0.71]) block(m, "slTruck", x + k * 0.7 - 0.14, x + k * 0.7 + 0.14, y, y + 0.055, ...side(s, 0.98, 1.28));
        }
      });
      m.scope("bolster", () => {
        // the sloping box, its raised panel, the round eye of the rod that pulls it
        extrude(m, "slTruck", "z", [[x - q * 0.34, 0.97], [x - q * 0.2, 0.47], [x + q * 0.24, 0.47], [x + q * 0.36, 0.97]], side(s, 0.5, 1.3));
        extrude(m, "slTruckDark", "z", [[x - q * 0.24, 0.9], [x - q * 0.15, 0.56], [x + q * 0.17, 0.56], [x + q * 0.26, 0.9]], side(s, 1.29, 1.312));
        extrude(m, "slTruck", "z", ngon(10, 0.06, 0, x + q * 0.02, 0.74), side(s, 1.3, 1.325));
        extrude(m, "slBox", "z", ngon(10, 0.075, 0, x - q * 0.13, 0.47), side(s, 1.16, 1.36));
        m.rod("slTruck", [x - q * 0.13, 0.47, s * 1.29], [x + q * 0.52, 0.45, s * 1.29], 0.036, 7);
        const spring = ngon(14, 0.27, 0, x, s * 1.02);
        m.loft("slBellows", spring, 0.97, spring, SL_FLOOR - 0.005);
        m.rod("slBox", [x + q * 0.42, 0.66, s * 1.2], [x + q * 0.42, SL_FLOOR - 0.01, s * 1.2], 0.035, 6);
        m.rod("slTruck", [x - q * 0.34, 0.86, s * 1.25], [x - q * 0.95, 0.98, s * 1.1], 0.028, 5);
      });
      // the brake units over the wheels' inner treads
      m.scope("brakes", () => { for (const k of [-1, 1]) block(m, "slTruckDark", x + k * 0.72 - 0.1, x + k * 0.72 + 0.1, 0.36, 0.7, ...side(s, 0.67, 0.91)); });
    }
    m.scope("transoms", () => {
      block(m, "slTruckDark", x - 0.4, x + 0.4, 0.4, 0.86, -0.92, 0.92);
      // the gear between the frames, which closes the view through the truck
      block(m, "slTruckDark", x - 1.15, x + 1.15, 0.62, 0.98, -0.45, 0.45);
      for (const k of [-1, 1]) block(m, "slTruckDark", x + k * 1.58 - 0.05, x + k * 1.58 + 0.05, 0.72, 0.86, -0.92, 0.92);
    });
  });
}

/** The anchor over a truck's inner half: the riveted plate on the side and the forked arm down to the truck's rod. */
function anchor(m: MeshBuilder, x: number, q: number): void {
  const at = (a: number): number => x + q * a;
  for (const s of [1, -1]) {
    const z = slSkin(1.19).z;
    const [z0, z1] = side(s, z - 0.03, z + 0.02);
    block(m, "slPanel", Math.min(at(0.62), at(1.47)), Math.max(at(0.62), at(1.47)), 0.99, 1.285, z0, z1);
    for (const [a, y] of [[0.68, 1.24], [0.84, 1.24], [1.02, 1.24], [1.24, 1.24], [1.41, 1.24], [0.68, 1.15], [0.95, 1.16], [1.14, 1.16], [1.41, 1.15], [0.68, 1.03], [0.74, 1.03], [0.8, 1.03], [1.28, 1.03], [1.34, 1.03], [1.41, 1.03]] as const) {
      const w = 0.014;
      m.facets("slShade", [[at(a) - w, y - w, s * (z + 0.0235)], [at(a) + w, y - w, s * (z + 0.0235)], [at(a), y + w, s * (z + 0.0235)]], [0, 0, s]);
    }
    const arm = (p: readonly Pt[]): void => extrude(m, "slTruck", "z", p.map(([a, y]): Pt => [at(a), y]), side(s, 1.38, 1.46));
    arm([[0.64, 1.0], [0.56, 0.38], [0.7, 0.38], [0.8, 1.0]]);
    arm([[1.08, 1.0], [0.68, 0.5], [0.68, 0.38], [0.76, 0.42], [1.3, 1.0]]);
    block(m, "slTruck", Math.min(at(0.5), at(0.72)), Math.max(at(0.5), at(0.72)), 0.37, 0.53, ...side(s, 1.25, 1.44));
    block(m, "slTruckDark", Math.min(at(0.62), at(1.4)), Math.max(at(0.62), at(1.4)), 1.0, SL_FLOOR, ...side(s, 1.0, 1.47));
  }
}

/** The corner's side carried down round the steps: its edge round the truck, and the piece beyond the steps. */
const CORNER: readonly Pt[] = [[11.42, 1.1], [11.56, 1.06], [11.66, 0.97], [11.73, 0.84], [11.79, 0.68], [11.85, 0.58], [11.97, 0.57], [11.97, 1.1]];
const TIP: readonly Pt[] = [[12.37, 1.1], [12.37, 0.67], [SL_END, 0.71], [SL_END, 1.1]];

function corner(m: MeshBuilder, s: number, e: number): void {
  const sheet = (q: readonly Pt[]): void => {
    // fanned from its last corner, which every edge point can see
    const o = q[q.length - 1]!;
    for (const back of [false, true]) {
      const p = back ? -0.04 : 0;
      const L = (a: Pt) => slAt(s, e * a[0], a[1], p);
      for (let i = 0; i + 2 < q.length; i++) m.facets(back ? "slSoot" : "slSilver", [L(o), L(q[i]!), L(q[i + 1]!)], [0, 0, back ? -s : s]);
    }
    for (let i = 0; i + 1 < q.length; i++) {
      const [a, b] = [q[i]!, q[i + 1]!];
      const [a0, b0, a1, b1] = [slAt(s, e * a[0], a[1], 0), slAt(s, e * b[0], b[1], 0), slAt(s, e * a[0], a[1], -0.04), slAt(s, e * b[0], b[1], -0.04)];
      // outward of the sheet: to the right of the way round it
      const n: [number, number, number] = [e * (a[1] - b[1]) * -1, (b[0] - a[0]) * -1, 0];
      m.facets("slSilver", [a0, b0, b1, a0, b1, a1], n);
    }
  };
  sheet(CORNER);
  sheet(TIP);
  for (let i = 0; i < 5; i++) {
    const y = 0.655 + i * 0.087;
    const a = Math.max(11.83, 11.74 + (0.84 - y) * 0.2);
    slSideFlute(m, s, Math.min(e * a, e * 11.955), Math.max(e * a, e * 11.955), y);
    if (y > 0.72) slSideFlute(m, s, Math.min(e * 12.385, e * 12.56), Math.max(e * 12.385, e * 12.56), y);
  }
  // the ladder's tube frame and its two treads
  const T = (u: number, y: number): [number, number, number] => slAt(s, e * u, y, 0.012);
  m.rod("slBright", T(11.985, 1.06), T(11.985, 0.5), 0.014, 5);
  m.rod("slBright", T(12.355, 1.06), T(12.355, 0.5), 0.014, 5);
  for (const y of [1.06, 0.78, 0.5]) m.rod("slBright", T(11.985, y), T(12.355, y), 0.014, 5);
  for (const y of [0.78, 0.5]) block(m, "slSoot", Math.min(e * 11.99, e * 12.35), Math.max(e * 11.99, e * 12.35), y - 0.02, y, ...side(s, 1.3, slSkin(y).z));
  for (const u of [11.985, 12.355]) block(m, "slSoot", Math.min(e * (u - 0.012), e * (u + 0.012)), Math.max(e * (u - 0.012), e * (u + 0.012)), 0.48, SL_FLOOR, ...side(s, 1.28, 1.34));
  slPanel(m, "slDark", s, Math.min(e * 11.96, e * 12.38), Math.max(e * 11.96, e * 12.38), 1.06, SL_FLOOR + 0.005, -0.002, 0.03);
}

/** Everything under the body. */
export function slUnder(m: MeshBuilder): void {
  m.scope("front truck", () => truck(m, SL_TRUCK, -1));
  m.scope("rear truck", () => truck(m, -SL_TRUCK, 1));
  m.scope("anchors", () => { anchor(m, SL_TRUCK, -1); anchor(m, -SL_TRUCK, 1); });
  m.scope("corner steps", () => { for (const s of [1, -1]) for (const e of [1, -1]) corner(m, s, e); });
  m.scope("underframe", () => {
    // the keel under the low floor; over the trucks the draft sill and the crossbearers behind the steps
    block(m, "slDark", -6.95, 7.03, 0.3, 0.39, -1.3, 1.3);
    for (const e of [1, -1]) {
      const X = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
      block(m, "slDark", ...X(10.95, SL_END - 0.3), 0.72, SL_FLOOR, -0.42, 0.42);
      block(m, "slDark", ...X(11.5, 11.62), 0.8, SL_FLOOR, -1.2, 1.2);
    }
  });
}
