// The Mack Granite GU813's dump body, wheels and running gear (docs/models/world-trucks-detail.md, "The
// Mack Granite"); the cab is mackGranite.ts. Metres, +X forward; `u` back from the bumper's front.
//
// The body is the smooth steel bin of photo-dump-truck-full-of-debris (camera fitted, left side): front
// wall u 3.80, rail 2.46 m, walls curving in to 1.70, the ledge sloping out to the lower rail at 1.44 to
// 1.33; the steps at its front corner; the rear posts u 7.42 to 8.03, 2.65 m tall; the apron to u 8.41;
// the cab shield from its posts (3.10 m) to u 3.23; the tarp arm from its pivot (u 5.50, 1.43 m) by a
// knee (3.79, 2.79) to the roll (3.62, 3.23). Left of the frame: a small round tank u 2.28 to 2.55, the
// long tank 2.64 to 4.33 behind two treads and a hanging step, a drum 4.66 to 5.18. The right side (the
// exhaust stack, the perforated cover, the tool box) is photo-hwy-2024-06-11's and photo-walnut-st's.
// No photograph shows the rear: the tailgate's frame and the lamp plate are the usual US form.

import type { Vec3 } from "./meshCore.ts";
import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import { BULK_LOOKS } from "./loadKit.ts";
import { rollWheels } from "./rolling.ts";
import { strokeText } from "./strokeFont.ts";
import { axleY, ord, TYRE_SIDES, type BodySpec, type Kit, type OwnBodyPlace, type TruckSpec, type WheelPlace } from "./truckKit.ts";
import { lathe } from "./volvoFmxTipper.ts";

type Pt2 = readonly [number, number];

/** The wall from the rail to the lower rail, (|z|, y): the smooth side curving in, the ledge out again. */
const WALL: Pt2[] = [[1.17, 2.34], [1.17, 1.98], [1.155, 1.86], [1.12, 1.76], [1.075, 1.69], [1.215, 1.45], [1.215, 1.33]];
/** The inside of the walls. */
const INNER = 1.055;

/** The body with its loads, in place of the kit's (`ownBody`). */
export function mackGraniteBin(k: Kit, b: BodySpec, p: OwnBodyPlace): void {
  const X = (u: number): number => p.ox - u;
  const [F, T] = [b.floor, b.top];
  k.m.scope("bin", () => {
    for (const s of [-1, 1]) {
      const zz = (a: number, c: number): [number, number] => ord(s * a, s * c);
      for (let i = 0; i + 1 < WALL.length; i++) {
        const [a, c] = [WALL[i]!, WALL[i + 1]!];
        const q: Vec3[] = [[X(7.44), a[1], s * a[0]], [X(3.84), a[1], s * a[0]], [X(3.84), c[1], s * c[0]], [X(7.44), c[1], s * c[0]]];
        // the ledge under the wall lies open to the sky
        k.m.facets(i === 4 ? "body2" : "body", [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], i === 4 ? [0, 1, s] : [0, 0, s]);
      }
      k.m.facets("body", [[X(8.0), F + 0.05, s * INNER], [X(3.84), F + 0.05, s * INNER], [X(3.84), T - 0.08, s * INNER], [X(8.0), F + 0.05, s * INNER], [X(3.84), T - 0.08, s * INNER], [X(8.0), T - 0.08, s * INNER]], [0, 0, -s]);
      // the boxed rail, its worn upper edge
      k.blk("body", X(7.46), X(3.8), 2.33, T - 0.012, ...zz(INNER - 0.005, 1.225));
      k.blk("steel", X(7.43), X(3.96), T - 0.02, T, ...zz(1.09, 1.21));
      // the front corner: its upright, the two steps let into the side, the side marker
      k.blk("body", X(3.88), X(3.79), F - 0.005, T - 0.02, ...zz(1.05, 1.222));
      for (const [y0, y1] of [[1.72, 1.83], [1.46, 1.58]] as Pt2[]) {
        k.blk("body", X(4.17), X(3.87), y0 - 0.03, y0, ...zz(1.05, 1.224));
        k.blk("body", X(4.17), X(3.87), y1, y1 + 0.03, ...zz(1.05, 1.224));
        k.blk("body", X(4.17), X(4.13), y0 - 0.01, y1 + 0.01, ...zz(1.05, 1.224));
        k.blk("seam", X(4.135), X(3.875), y0 - 0.005, y1 + 0.005, ...zz(1.04, 1.18));
      }
      k.sidePanel("marker", s, 1.215, X(3.97), X(3.91), 1.36, 1.42, 0.012, 0.03);
      // the tall rear post with its raked forward flank, its cap, the marker and tail lamps
      const post: Ring = [[X(8.03), s * 1.05], [X(7.5), s * 1.05], [X(7.42), s * 1.17], [X(7.47), s * 1.25], [X(8.03), s * 1.25]];
      const ring = s > 0 ? [...post].reverse() : post;
      k.m.prism("body", ring, F - 0.05, 2.65);
      k.m.cap("body", ring, F - 0.05, false);
      k.blk("body2", X(8.05), X(7.45), 2.62, 2.672, ...zz(1.04, 1.262));
      k.sidePanel("reflector", s, 1.25, X(7.79), X(7.72), 1.385, 1.455, 0.012, 0.03);
      // the tailgate's top pin and its hinge plates, the latch at its foot
      k.cylZ("steel", X(8.05), 2.57, ...zz(0.98, 1.2), 0.035, 8);
      k.slab("body2", ([[7.9, 2.64], [8.12, 2.64], [8.14, 2.53], [8.02, 2.47], [7.9, 2.5]] as Pt2[]).map((q): Vec3 => [X(q[0]), q[1], s * 1.05]), [0, 0, -s * 0.03]);
      k.blk("steel", X(8.13), X(8.0), 1.38, 1.62, ...zz(1.07, 1.12));
      k.blk("steel", X(8.17), X(8.04), 1.38, 1.44, ...zz(0.98, 1.1));
      // the apron's side plate
      k.slab("body", ([[7.8, 1.3], [8.02, 1.355], [8.26, 1.355], [8.41, 1.19], [8.38, 1.12], [8.0, 1.1]] as Pt2[]).map((q): Vec3 => [X(q[0]), q[1], s * 1.23]), [0, 0, -s * 0.05]);
    }
    k.blk("body", X(8.0), X(3.84), F, F + 0.055, -1.1, 1.1);
    // the front wall with its stiffeners
    k.blk("body", X(3.86), X(3.8), F, 3.02, -1.2, 1.2);
    for (const z of [-0.72, -0.24, 0.24, 0.72]) k.endPanel("body2", 1, X(3.8), z - 0.05, z + 0.05, F + 0.08, 2.66, 0.04, 0.05);
    k.endPanel("body2", 1, X(3.8), -1.12, 1.12, 1.98, 2.06, 0.03, 0.04);
    // the tailgate: a sheet in a boxed frame, one rail and three uprights across it
    k.blk("body", X(7.98), X(7.92), F - 0.03, 2.56, -1.06, 1.06);
    k.blk("body", X(7.995), X(7.9), F - 0.075, F - 0.025, -1.06, 1.06);
    for (const y of [F + 0.006, 1.93, 2.466]) k.blk("body2", X(8.04), X(7.97), y, y + 0.1, -1.045, 1.045);
    for (const z of [-0.99, -0.5, 0, 0.5, 0.99]) k.blk("body2", X(8.035), X(7.97), F + 0.09, 2.47, z - 0.05, z + 0.05);
    k.slab("body", [[X(7.96), 1.29, -1.19], [X(7.96), 1.29, 1.19], [X(8.4), 1.17, 1.19], [X(8.4), 1.17, -1.19]], [0, -0.035, 0]);
    k.blk("body2", X(8.42), X(8.37), 1.115, 1.185, -1.2, 1.2);
    k.keep("body", X(8.03), X(3.8), F, T, -1.22, 1.22);
  });
  shield(k, X);
  heaps(k, b, X);
}

/** The cab shield on the front corner posts, the tarp's roll, its motor and its bent arms. */
function shield(k: Kit, X: (u: number) => number): void {
  k.m.scope("cab shield", () => {
    const side: Pt2[] = [[3.96, 2.44], [3.96, 2.99], [3.93, 3.06], [3.86, 3.1], [3.78, 3.105], [3.78, 2.44]];
    const wing: Pt2[] = [[3.8, 2.72], [3.8, 3.1], [3.3, 3.17], [3.23, 3.165], [3.225, 3.08], [3.47, 2.72]];
    for (const s of [-1, 1]) {
      k.slab("body", side.map((q): Vec3 => [X(q[0]), q[1], s * 1.22]), [0, 0, -s * 0.12]);
      k.slab("body", wing.map((q): Vec3 => [X(q[0]), q[1], s * 1.2]), [0, 0, -s * 0.05]);
      // its folded lower edge
      k.slab("body2", [[X(3.47), 2.71, s * 1.205], [X(3.225), 3.07, s * 1.205], [X(3.255), 3.09, s * 1.205], [X(3.49), 2.745, s * 1.205]], [0, 0, -s * 0.13]);
      k.sidePanel("marker", s, 1.2, X(3.34), X(3.27), 3.09, 3.13, 0.012, 0.03);
      k.endPanel("marker", 1, X(3.225), ...ord(s * 0.98, s * 1.06), 3.1, 3.145, 0.014, 0.03);
    }
    k.slab("body", [[X(3.84), 3.095, -1.17], [X(3.84), 3.095, 1.17], [X(3.25), 3.17, 1.17], [X(3.25), 3.17, -1.17]], [0, -0.04, 0]);
    k.blk("body", X(3.27), X(3.22), 3.07, 3.18, -1.17, 1.17);
    for (const z of [-0.6, 0, 0.6]) k.slab("body2", [[X(3.8), 3.07, z - 0.03], [X(3.26), 3.14, z - 0.03], [X(3.26), 3.08, z - 0.03], [X(3.8), 2.86, z - 0.03]], [0, 0, 0.06]);
    k.keep("body", X(3.95), X(3.23), 2.95, 3.17, -1.2, 1.2, 29);
  });
  k.m.scope("tarp", () => {
    k.cylZ("trim", X(3.62), 3.235, -1.27, 1.27, 0.055, 8);
    // the wind deflector's housing and the motor on the left end
    k.blk("alloy", X(3.52), X(3.3), 3.055, 3.12, -1.27, -1.19);
    k.cylZ("alloy", X(3.53), 3.12, -1.285, -1.19, 0.075, 8);
    for (const s of [-1, 1]) {
      const z = s * 1.3;
      k.slab("alloy", ([[5.32, 1.6], [5.41, 1.63], [5.58, 1.45], [5.58, 1.34], [5.45, 1.34]] as Pt2[]).map((q): Vec3 => [X(q[0]), q[1], s * 1.275]), [0, 0, -s * 0.06]);
      k.cylZ("hub", X(5.5), 1.42, ...ord(s * 1.2, s * 1.33), 0.032, 8);
      k.rod("alloy", [X(5.48), 1.45, z], [X(3.8), 2.77, z], 0.034, 6);
      k.rod("alloy", [X(3.815), 2.75, z], [X(3.68), 3.08, z], 0.034, 6);
      k.rod("alloy", [X(3.685), 3.06, z], [X(3.62), 3.235, z], 0.03, 6);
      k.cylZ("hub", X(3.62), 3.235, ...ord(s * 1.27, s * 1.335), 0.048, 8);
    }
  });
}

/** The bulk heaps, one load part per look (docs/models/loads.md), inside the walls. */
function heaps(k: Kit, b: BodySpec, X: (u: number) => number): void {
  if (b.load !== "gravel") return;
  const y0 = b.floor + 0.06;
  const z0 = INNER - 0.012;
  /** A section: the shoulder line at `ys`, the crown above it. */
  const sec = (ys: number, c: number): Ring => [[-z0, y0], [z0, y0], [z0, ys], [0.55, ys + c * 0.8], [0, ys + c], [-0.55, ys + c * 0.8], [-z0, ys]];
  const cuts: Array<[number, number, number]> = [[7.9, 2.12, 0.1], [7.1, 2.28, 0.3], [6.0, 2.31, 0.42], [4.8, 2.31, 0.38], [3.88, 2.2, 0.12]];
  for (const look of BULK_LOOKS) k.load(look.commodities, X(5.9), b.floor + 0.055, () => k.m.scope("heap", () => {
    for (let i = 0; i + 1 < cuts.length; i++) {
      const [c, d] = [cuts[i]!, cuts[i + 1]!];
      k.m.sweep(look.mat, "x", sec(c[1], c[2]), X(c[0]), sec(d[1], d[2]), X(d[0]), false);
    }
    for (const [c, e] of [[cuts[0]!, -1], [cuts[4]!, 1]] as Array<[[number, number, number], number]>) {
      const r = sec(c[1], c[2]).map((q): Vec3 => [X(c[0]), q[1], q[0]]);
      k.m.facets(look.mat, r.slice(1, -1).flatMap((q, i) => [r[0]!, q, r[i + 2]!]), [e, 0, 0]);
    }
    k.keep(look.mat, X(7.6), X(4.1), 2.3, 2.62, -0.8, 0.8);
  }));
}

/** What stands on and hangs from the frame: springs, shafts, hoist, tanks, steps, the stack, the tail. */
export function mackGraniteUnderframe(k: Kit, s: TruckSpec, p: OwnBodyPlace): void {
  const X = (u: number): number => p.ox - u;
  const c = s.chassis;
  const ay = axleY(c.wheel);
  const top = p.frame;
  const under = top - 0.28;
  const [a, b1, b2] = c.axles.map((q) => q.at) as [number, number, number];
  const mid = (b1 + b2) / 2;
  k.m.scope("springs and axles", () => {
    // the front axle's beam and leaf springs, the steering's drag link
    k.blk("chassis", X(a) - 0.07, X(a) + 0.07, ay - 0.115, ay + 0.04, -0.78, 0.78);
    for (const [l, y0, y1] of [[0.66, 0.79, 0.845], [0.46, 0.735, 0.795], [0.26, ay + 0.03, 0.74]] as Array<[number, number, number]>) k.pair("chassis", X(a) - l, X(a) + l, y0, y1, 0.31, 0.4);
    k.rod("steel", [X(a + 0.2), ay - 0.06, -0.55], [X(a + 0.2), ay - 0.06, 0.55], 0.025, 5);
    // the tandem: the camel-back spring over both axles on its trunnion, torque rods, banjo housings, shafts
    for (const z of [-1, 1]) {
      const spring: Pt2[] = [[b1 - 0.1, 0.62], [b1 - 0.1, 0.71], [mid - 0.36, 0.9], [mid + 0.36, 0.9], [b2 + 0.1, 0.71], [b2 + 0.1, 0.62], [mid + 0.3, 0.72], [mid - 0.3, 0.72]];
      const at = (q: Pt2): Vec3 => [X(q[0]), q[1], z * 0.47];
      for (const q of [[0, 1, 2, 7], [7, 2, 3, 6], [6, 3, 4, 5]]) k.slab("chassis", q.map((i) => at(spring[i]!)), [0, 0, -z * 0.12]);
      k.slab("chassis", ([[mid - 0.3, under + 0.05], [mid + 0.3, under + 0.05], [mid + 0.13, 0.42], [mid - 0.13, 0.42]] as Pt2[]).map((q): Vec3 => [X(q[0]), q[1], z * 0.36]), [0, 0, -z * 0.06]);
      for (const u of [b1, b2]) k.blk("chassis", X(u) - 0.13, X(u) + 0.13, ay - 0.13, 0.65, ...ord(z * 0.33, z * 0.49));
    }
    k.cylZ("chassis", X(mid), 0.52, -0.5, 0.5, 0.085, 8);
    for (const u of [b1, b2]) {
      k.cylX("chassis", X(u) - 0.17, X(u) + 0.2, ay + 0.02, 0, 0.21, 10);
      k.rod("steel", [X(u), ay + 0.24, 0], [X(mid), 0.86, 0], 0.035, 5);
      k.m.cap("chassis", ngon(8, 0.2, Math.PI / 8, X(u), 0), ay - 0.2, false);
    }
    k.rod("steel", [X(3.4), 0.8, 0], [X(b1 - 0.16), ay + 0.06, 0], 0.055, 8);
    k.rod("steel", [X(b1 + 0.15), ay + 0.05, 0], [X(b2 - 0.15), ay + 0.05, 0], 0.05, 8);
    for (const u of [2.6, 3.6, 4.5, 5.4, mid, 7.7]) k.blk("chassis", X(u + 0.05), X(u - 0.05), under + 0.03, top - 0.03, -0.36, 0.36);
    // the gussets of the frame over the tandem
    k.pair("chassis", X(b2 + 0.25), X(b1 - 0.25), under - 0.05, top - 0.02, 0.44, 0.47);
  });
  k.m.scope("subframe and hoist", () => {
    k.pair("chassis", X(7.9), X(3.86), top - 0.01, s.body.floor + 0.004, 0.3, 0.42);
    for (let i = 0; i < 9; i++) k.blk("body", X(4.1 + i * 0.44 + 0.04), X(4.1 + i * 0.44), 1.24, s.body.floor + 0.01, -1.12, 1.12);
    // the underbody hoist's cylinder and arms, the rear hinge
    k.rod("steel", [X(4.75), 1.02, 0], [X(6.1), 1.2, 0], 0.1, 10);
    k.rod("chrome", [X(6.05), 1.19, 0], [X(6.5), 1.25, 0], 0.06, 8);
    k.pair("chassis", X(6.6), X(5.5), 1.13, 1.2, 0.16, 0.22);
    k.cylZ("steel", X(7.72), top + 0.08, -0.62, 0.62, 0.05, 8);
  });
  k.m.scope("left tanks and steps", () => {
    /** A tank along the frame with rounded edges. */
    const tank = (mat: string, u0: number, u1: number, y0: number, y1: number, zi: number, zo: number, e: number): void => {
      const r: Ring = [[-zo, y0 + e], [-zo + e * 0.3, y0 + e * 0.3], [-zo + e, y0], [-zi, y0], [-zi, y1], [-zo + e, y1], [-zo + e * 0.3, y1 - e * 0.3], [-zo, y1 - e]];
      k.m.sweep(mat, "x", r, X(u1), r, X(u0));
    };
    k.cylX("trim", X(2.55), X(2.28), 0.82, -0.86, 0.25, 12);
    k.cylX("steel", X(2.5), X(2.47), 0.82, -0.86, 0.258, 12);
    k.cylY("art", X(2.38), -0.92, 1.05, 1.1, 0.045, 8);
    tank("trim", 2.64, 4.33, 0.555, 1.1, 0.5, 1.08, 0.12);
    for (const u of [2.95, 3.55, 4.05]) tank("chassis", u, u + 0.06, 0.543, 1.112, 0.51, 1.092, 0.12);
    k.cylY("steel", X(3.02), -0.86, 1.09, 1.14, 0.06, 8);
    // the drum before the tandem: bright end, black shell, its bands
    k.cylX("alloy", X(5.18), X(4.66), 0.81, -0.86, 0.285, 14);
    k.cylX("trim", X(5.13), X(4.82), 0.81, -0.86, 0.292, 14);
    k.blk("chassis", X(4.6), X(4.42), 0.7, 1.05, -0.8, -0.5);
    k.blk("chassis", X(4.98), X(4.9), 0.98, 1.1, -0.8, -0.4);
    k.keep("trim", X(4.33), X(2.3), 0.555, 1.1, -1.1, -0.5, 9);
    k.keep("alloy", X(5.18), X(4.66), 0.55, 1.08, -1.1, -0.6, 7);
  });
  k.m.scope("right side", () => {
    // the perforated cover of the exhaust filter under the door, its grille; the battery box behind it
    k.blk("trim", X(3.36), X(2.3), 0.56, 1.02, 0.5, 1.07);
    k.sidePanel("steel", 1, 1.07, X(2.98), X(2.62), 0.64, 0.95, 0.012, 0.03);
    k.sidePanel("steel", 1, 1.07, X(2.56), X(2.36), 0.64, 0.95, 0.012, 0.03);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) {
      const x = X(2.955 - i * 0.055 - (i > 5 ? 0.1 : 0));
      k.sidePanel("seam", 1, 1.082, x, x + 0.035, 0.665 + j * 0.07, 0.71 + j * 0.07, 0.006, 0.01);
    }
    for (let j = 0; j < 4; j++) k.sidePanel("seam", 1, 1.082, X(2.54), X(2.38), 0.665 + j * 0.07, 0.71 + j * 0.07, 0.006, 0.01);
    k.blk("chassis", X(4.52), X(3.86), 0.6, 1.08, 0.5, 1.12);
    k.sidePanel("body2", 1, 1.12, X(4.48), X(3.9), 0.64, 1.04, 0.012, 0.03);
    k.sidePanel("steel", 1, 1.13, X(4.23), X(4.15), 0.95, 0.99, 0.012, 0.02);
    k.cylX("steel", X(5.15), X(4.66), 0.9, 0.7, 0.15, 10);
    k.cylX("steel", X(5.15), X(4.66), 0.62, 0.7, 0.13, 10);
    k.keep("trim", X(4.52), X(2.3), 0.56, 1.05, 0.5, 1.12, 8);
  });
  k.m.scope("steps", () => {
    for (const sd of [-1, 1]) {
      const [u0, u1] = sd < 0 ? [2.65, 3.66] : [2.45, 3.3];
      const across = (mat: string, x0: number, x1: number, y0: number, y1: number, za: number, zb: number): void => k.blk(mat, x0, x1, y0, y1, ...ord(sd * za, sd * zb));
      const treads = sd < 0 ? [0.96, 0.69] : [1.03];
      for (const y of treads) {
        across("alloy", X(u1), X(u0), y - 0.045, y, 1.0, 1.22);
        across("hub", X(u1 - 0.05), X(u0 + 0.05), y - 0.004, y + 0.008, 1.04, 1.19);
      }
      across("alloy", X(u1 + 0.03), X(u0 + 0.03), 0.4, 0.44, 1.05, 1.24);
      for (const u of [u0 + 0.12, u1 - 0.1]) across("chassis", X(u + 0.025), X(u - 0.025), 0.42, sd < 0 ? 0.93 : 1.0, 1.09, 1.13);
    }
  });
  k.m.scope("exhaust stack", () => {
    // behind the right door, in a perforated guard, turned back at its mouth
    const [x, z] = [X(3.63), 1.02];
    k.rod("steel", [x, 0.74, z], [x, 2.93, z], 0.062, 10);
    k.cylY("steel", x, z, 0.92, 2.72, 0.092, 12);
    k.rod("steel", [x, 2.91, z], [x - 0.012, 3.0, z + 0.03], 0.06, 10);
    k.rod("steel", [x - 0.01, 2.98, z + 0.025], [x - 0.03, 3.05, z + 0.12], 0.058, 10);
    k.rod("steel", [X(3.3), 0.74, 0.8], [x, 0.76, z], 0.06, 8);
    for (let j = 0; j < 16; j++) for (const i of [0, 1, 2, 3]) {
      // the guard's holes on its four outward faces
      const an = Math.PI / 2 + ((i - 1.5) * Math.PI) / 6;
      const [ca, sa] = [Math.cos(an), Math.sin(an)];
      const y = 0.98 + j * 0.108;
      const q = (d: number, h: number): Vec3 => [x + 0.0905 * ca - d * sa, y + h, z + 0.0905 * sa + d * ca];
      k.m.facets("seam", [q(-0.013, 0), q(0.013, 0), q(0.013, 0.045), q(-0.013, 0), q(0.013, 0.045), q(-0.013, 0.045)], [ca, 0, sa]);
    }
    k.keep("steel", x - 0.09, x + 0.09, 0.9, 3.02, z - 0.09, z + 0.09, 6);
  });
  k.m.scope("tail", () => {
    // the frame's closing plate with the pintle hook, the number and the lamps; the flaps fore and aft of the tandem
    const xr = X(c.length);
    k.blk("chassis", xr, xr + 0.05, 0.74, 1.09, -0.86, 0.86);
    k.blk("hub", xr - 0.14, xr + 0.02, 0.8, 0.9, -0.05, 0.05);
    k.blk("steel", xr - 0.17, xr - 0.1, 0.78, 0.96, -0.035, 0.035);
    for (const s1 of [-1, 1]) {
      k.endPanel("lampTail", -1, xr, ...ord(s1 * 0.68, s1 * 0.84), 0.79, 0.88, 0.014, 0.03);
      k.endPanel("lampAmber", -1, xr, ...ord(s1 * 0.5, s1 * 0.65), 0.79, 0.88, 0.014, 0.03);
      // the lamps in the rear posts
      k.endPanel("lampTail", -1, X(8.03), ...ord(s1 * 1.1, s1 * 1.21), 1.42, 1.58, 0.014, 0.03);
      k.endPanel("lampAmber", -1, X(8.03), ...ord(s1 * 1.1, s1 * 1.21), 1.62, 1.72, 0.014, 0.03);
      k.blk("chassis", X(7.99), X(7.94), 1.0, 1.1, ...ord(s1 * 0.4, s1 * 1.18));
      k.blk("rubber", X(7.965), X(7.945), 0.3, 1.06, ...ord(s1 * 0.88, s1 * 1.2));
      k.blk("rubber", X(5.27), X(5.25), 0.62, 1.26, ...ord(s1 * 0.58, s1 * 1.18));
    }
    k.endPanel("plate", -1, xr, 0.13, 0.43, 0.78, 0.92, 0.014, 0.03);
    k.m.facets("seam", strokeText("GU813", 0.16, 0.82, 0.06, 0.04, 0.012, false, 0.01).map(([z, y]): Vec3 => [xr - 0.017, y, z]), [-1, 0, 0]);
    k.blk("marker", xr - 0.02, xr + 0.01, 1.04, 1.075, -0.06, 0.06);
  });
}

/** The rolling part of a wheel. */
const spinName = (w: WheelPlace): string => `wheel-${w.steer ? "front" : "rear"}${w.steer ? "" : `-${w.nth}`}-${w.side < 0 ? "left" : "right"}${w.steer ? "-spin" : ""}`;

/** A wheel: the tyre, and rolling in it the cream steel disc with ten nuts and five hand holes - dished out in front, deep behind. */
export function mackGraniteWheel(k: Kit, x: number, r: number, z0: number, z1: number, at: WheelPlace): void {
  const ay = axleY(r);
  const W = z1 - z0;
  const f = at.side;
  const zi = f > 0 ? z0 : z1;
  if (!at.outer) {
    lathe(k, x, ay, zi, f, [[0, 0], [0, r, "rubber"], [W, r, "rubber"], [W, 0, "rubber"]], TYRE_SIDES);
    return;
  }
  lathe(k, x, ay, zi, f, [[0, 0], [0, r, "rubber"], [W - 0.05, r, "rubber"], [W, 0.91 * r, "rubber"], [W - 0.006, 0.57 * r, "rubber"]], TYRE_SIDES);
  k.m.spin(spinName(at), [x, ay, (z0 + z1) / 2], () => {
    const disc = at.steer ? W - 0.035 : W - 0.15;
    lathe(k, x, ay, zi, f, at.steer
      ? [[W - 0.03, 0.6 * r], [W + 0.006, 0.58 * r, "rim"], [W - 0.06, 0.52 * r, "rim"], [disc, 0.39 * r, "rim"], [disc, 0.2 * r, "rim"], [W + 0.035, 0.18 * r, "hub"], [W + 0.05, 0.12 * r, "hub"], [W + 0.05, 0, "hub"]]
      : [[W - 0.03, 0.6 * r], [W + 0.006, 0.58 * r, "rim"], [W - 0.13, 0.5 * r, "rim"], [disc, 0.4 * r, "rim"], [disc, 0.22 * r, "rim"], [W - 0.03, 0.19 * r, "hub"], [W - 0.03, 0, "hub"]], 12);
    const spot = (mat: string, rc: number, a: number, half: number, long: number, d: number, tip: number): void => {
      const [ca, sa] = [Math.cos(a), Math.sin(a)];
      const foot = ([[-half, -long], [half, -long], [half, long], [-half, long]] as Pt2[]).map((q): Vec3 => [x + (rc + q[0]) * ca - q[1] * sa, ay + (rc + q[0]) * sa + q[1] * ca, zi + f * d]);
      if (tip === 0) k.m.facets(mat, [foot[0]!, foot[1]!, foot[2]!, foot[0]!, foot[2]!, foot[3]!], [0, 0, f]);
      else foot.forEach((v, j) => k.m.facets(mat, [v, foot[(j + 1) % 4]!, [x + rc * ca, ay + rc * sa, zi + f * (d + tip)]], [0, 0, f]));
    };
    for (let i = 0; i < 10; i++) spot("hub", 0.295 * r, (i * Math.PI) / 5, 0.021, 0.021, disc - 0.002, 0.035);
    // the hand holes between the disc's flat and its flange
    const [da, db] = at.steer ? [disc, W - 0.06] : [disc, W - 0.13];
    for (let i = 0; i < 5; i++) spot("seam", 0.44 * r, ((i + 0.25) * 2 * Math.PI) / 5, 0.02, 0.036, Math.max(da, db) + 0.004, 0);
  });
}

/** Adds the rolling clip to a built truck whose wheels mackGraniteWheel drew. */
export function rollGranite(m: MeshBuilder, r: number): MeshBuilder {
  const names = (steer: boolean, nth: number): string[] => [-1, 1].map((side) => spinName({ steer, nth, side, outer: true }));
  rollWheels(m, [...names(true, 1), ...names(false, 1), ...names(false, 2)], 2 * r);
  return m;
}
