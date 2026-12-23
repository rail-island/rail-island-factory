// The running gear of the Darjeeling B class (inDhrB.ts): the deep plate frames outside the wheels with their
// openings round each axle, the fly cranks with their red fan-shaped weights, the big cylinder blocks with
// sloping bolted steam chests, one slide bar over a tall crosshead, the dark rods with square strapped ends and
// Walschaerts valve gear whose link hangs under the footplate's end, springs, reach rod, ash pan and brake pulls.
// Joints measured on the side photograph of 782 (inDhrBParts.ts) and checked on 805's.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { DHRB, onSide, pipe, plate, rivet, sideRivets, type Station } from "./inDhrBParts.ts";
import { bar, type GearPlanes, type RodName, type RunningGearSpec, type SteamWheel } from "./steamGear.ts";
import type { Pt, Steam } from "./steamParts.ts";

/** The motion's planes, close outside the frames: 1.12 m from the centre line at the most, as wide as the footplate. */
const PLANES: GearPlanes = {
  tyre0: 0.68, tyre1: 0.815, spoke0: 0.71, spoke1: 0.795, hub1: 0.815, weight0: 0.745, weight1: 0.8, boss1: 0.888,
  coupling0: 0.893, coupling1: 0.925, main0: 0.932, main1: 0.968, crosshead0: 0.935, returnCrank0: 0.976, returnCrank1: 0.994,
  eccentric0: 1.0, eccentric1: 1.02, link0: 1.026, link1: 1.054, radius0: 1.06, radius1: 1.078, lever0: 1.084, lever1: 1.1, union0: 1.106, union1: 1.12,
};

/** The expansion link's trunnion. */
const TRUNNION = { x: 2.47, y: 0.72 };
const C = DHRB.cylinder;

/** A round boss or pin on side s, its rim and both faces. */
function boss(m: MeshBuilder, mat: string, s: number, x: number, y: number, r: number, z0: number, z1: number, n = 8): void {
  const ring = ngon(n, r, Math.PI / n, x, y);
  m.sweep(mat, "z", ring, s * z0, ring, s * z1);
}

/** A straight arm from A to B, half widths wa and wb, on side s: all its faces. */
function arm(m: MeshBuilder, mat: string, s: number, A: Pt, B: Pt, wa: number, wb: number, z0: number, z1: number): void {
  bar(m, mat, s, A, B, wa, wb, z0, z1, false);
}

/** The point `k` metres from A toward B. */
function toward(A: Pt, B: Pt, k: number): Pt {
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]);
  return [A[0] + ((B[0] - A[0]) * k) / L, A[1] + ((B[1] - A[1]) * k) / L];
}

/** A square strapped end with its brass round the pin, turned with the rod. */
function strap(m: MeshBuilder, s: number, A: Pt, B: Pt, h: number, z0: number, z1: number): void {
  const back = toward(A, B, -h * 1.05), front = toward(A, B, h * 1.25);
  arm(m, "rod", s, back, front, h, h, z0, z1);
  const [b0, b1] = [toward(A, B, -h * 0.62), toward(A, B, h * 0.62)];
  arm(m, "brassDull", s, b0, b1, h * 0.62, h * 0.62, z1 - 0.002, z1 + 0.003);
}

function rodShape(m: MeshBuilder, s: number, name: RodName, at: ReadonlyArray<readonly [number, number]>, z0: number, z1: number): void {
  const A: Pt = [at[0]![0], at[0]![1]];
  if (name === "crosshead") {
    // the tall block round the pin, the shoe that wraps the slide bar over it, its two oil cups, the arm for the union link
    m.slab("rod", [[-0.075, -0.13], [0.075, -0.13], [0.095, 0.05], [0.075, 0.17], [-0.075, 0.17], [-0.095, 0.05]].map((p): Vec3 => [A[0] + p[0]!, A[1] + p[1]!, s * 1.006]), [0, 0, -s * 0.068]);
    m.slab("steel", [[-0.13, 0.16], [0.13, 0.16], [0.13, 0.235], [-0.13, 0.235]].map((p): Vec3 => [A[0] + p[0]!, A[1] + p[1]!, s * 1.022]), [0, 0, -s * 0.1]);
    for (const dx of [-0.07, 0.07]) m.prism("redPart", ngon(6, 0.022, 0, A[0] + dx, s * 0.975), A[1] + 0.235, A[1] + 0.29);
    boss(m, "steel", s, A[0], A[1], 0.06, 1.0, 1.02, 8);
    boss(m, "redPart", s, A[0], A[1], 0.032, 1.018, 1.028, 6);
    m.slab("rod", [[-0.03, -0.13], [0.03, -0.13], [0.03, -0.07], [-0.03, -0.07]].map((p): Vec3 => [A[0] + p[0]!, A[1] + p[1]!, s * 1.07]), [0, 0, -s * 0.07]);
    return;
  }
  const B: Pt = [at[at.length - 1]![0], at[at.length - 1]![1]];
  if (name === "coupling-rod") {
    arm(m, "rod", s, A, B, 0.036, 0.036, z0, z1 - 0.006);
    strap(m, s, A, B, 0.062, z0, z1);
    strap(m, s, B, A, 0.062, z0, z1);
  } else if (name === "main-rod") {
    // a deep flat rod, its big end strapped, the little end inside the crosshead
    arm(m, "rod", s, A, B, 0.036, 0.05, z0, z1 - 0.006);
    m.facets("flute", grooved(A, B, 0.16, 0.2, 0.018, s * (z1 - 0.003)), [0, 0, s]);
    strap(m, s, B, A, 0.066, z0, z1);
  } else if (name === "expansion-link") {
    // the curved link from over the trunnion to its foot, slotted
    const L = Math.hypot(B[0] - A[0], B[1] - A[1]);
    const u: Pt = [(B[0] - A[0]) / L, (B[1] - A[1]) / L];
    const q = (k: number, w: number): Pt => [A[0] + u[0] * k - u[1] * w, A[1] + u[1] * k + u[0] * w];
    const ks = [-0.16, -0.05, 0.07, 0.17];
    const bow = [0.02, 0, 0, 0.02];
    for (let i = 0; i < 3; i++) arm(m, "rod", s, q(ks[i]!, bow[i]! * s), q(ks[i + 1]!, bow[i + 1]! * s), 0.042, 0.042, z0, z1);
    arm(m, "rod", s, q(0.16, 0.02 * s), B, 0.036, 0.028, z0, z1);
    const f = (k: number, w: number): Vec3 => { const p = q(k, w); return [p[0], p[1], s * (z1 + 0.003)]; };
    m.facets("flute", [f(-0.13, -0.014), f(0.14, -0.014), f(0.14, 0.014), f(-0.13, -0.014), f(0.14, 0.014), f(-0.13, 0.014)], [0, 0, s]);
    boss(m, "rod", s, B[0], B[1], 0.034, z0 - 0.003, z1 + 0.004, 8);
  } else if (name === "combination-lever") {
    // the radius rod's pin sits under the spindle's: the lever reaches on up to the spindle
    arm(m, "redPart", s, toward(A, B, -0.1), B, 0.028, 0.022, z0, z1);
    for (const p of [toward(A, B, -0.07), A, B]) boss(m, "redPart", s, p[0], p[1], 0.036, z0 - 0.003, z1 + 0.004, 6);
    boss(m, "rod", s, A[0], A[1], 0.018, z1, z1 + 0.008, 6);
  } else {
    const w = name === "eccentric-rod" ? 0.028 : name === "radius-rod" ? 0.026 : 0.02;
    arm(m, "rod", s, A, B, w, w, z0, z1);
    for (const p of [A, B]) {
      boss(m, "rod", s, p[0], p[1], w * 1.45, z0 - 0.003, z1 + 0.004, 6);
      boss(m, "redPart", s, p[0], p[1], w * 0.75, z1, z1 + 0.008, 6);
    }
  }
}

/** A milled flute along the rod from A to B: two triangles between its ends' margins. */
function grooved(A: Pt, B: Pt, ma: number, mb: number, w: number, z: number): Vec3[] {
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]);
  const [ux, uy] = [(B[0] - A[0]) / L, (B[1] - A[1]) / L];
  const c = (k: number, h: number): Vec3 => [A[0] + ux * k - uy * h, A[1] + uy * k + ux * h, z];
  return [c(ma, -w), c(L - mb, -w), c(L - mb, w), c(ma, -w), c(L - mb, w), c(ma, w)];
}

/** A wheel behind the frame -- tyre, hub and spokes -- and the fly crank outside it with its red fan-shaped weight. */
function wheel(m: MeshBuilder, s: number, w: SteamWheel, X: number, ay: number, phi: number): void {
  const R = w.d / 2, n = 2 * w.spokes, ri = R - 0.055;
  m.scope("tyre", () => m.tube("tyre", "z", X, ay, R, ri, s * PLANES.tyre0, s * PLANES.tyre1, n, -Math.PI / 2 + Math.PI / n));
  m.scope("hub", () => boss(m, "wheel", s, X, ay, 0.12, 0.69, 0.8, w.spokes));
  m.scope("spokes", () => {
    for (let k = 0; k < w.spokes; k++) {
      const a = ((k + 0.5) / w.spokes) * Math.PI * 2;
      const u: Pt = [Math.cos(a), Math.sin(a)];
      const at = (r: number, h: number): Vec3 => [X + u[0] * r - u[1] * h, ay + u[1] * r + u[0] * h, s * PLANES.spoke1];
      m.slab("wheel", [at(0.1, -0.026), at(ri + 0.012, -0.018), at(ri + 0.012, 0.018), at(0.1, 0.026)], [0, 0, -s * 0.07]);
    }
  });
  m.scope("fly crank", () => {
    const at = (r: number, a: number): Pt => [X + r * Math.cos(a), ay + r * Math.sin(a)];
    const pin = at(0.178, phi);
    boss(m, "wheel", s, X, ay, 0.075, 0.8, 0.892, 10);
    arm(m, "rod", s, [X, ay], pin, 0.07, 0.055, 0.852, 0.886);
    boss(m, "rod", s, pin[0], pin[1], 0.058, 0.85, 0.888, 10);
    // the weight: a fan opposite the crank, nearly to the tread
    const span = 0.98;
    const fan: Vec3[] = [];
    for (let k = 0; k <= 6; k++) {
      const p = at(0.292, phi + Math.PI - span + (2 * span * k) / 6);
      fan.push([p[0], p[1], s * 0.884]);
    }
    for (const a of [phi + Math.PI + span * 0.95, phi + Math.PI - span * 0.95]) {
      const p = at(0.06, a);
      fan.push([p[0], p[1], s * 0.884]);
    }
    m.slab("weight", fan, [0, 0, -s * 0.03]);
  });
}

/** The cylinder block's section on side s, (z, y): the inner face on the frame, the chest's lid sloping down outward, the side drawn in to the foot. */
function blockSection(s: number, dy: number, grow: number): Pt[] {
  const g = grow;
  return ([[0.586, 0.4 - g], [0.96, 0.385 - g], [1.05 + g * 0.7, 0.43 - g * 0.7], [1.09 + g, 0.52], [1.115 + g, 0.74 + g], [0.63, 0.925 + g], [0.586, 0.925 + g]] as Pt[]).map(([z, y]): Pt => [s * z, y + dy]);
}

/** One cylinder with its chest, covers, glands, slide bar and brackets, static on side s. */
function dressing(m: MeshBuilder, s: number, near: number, far: number): void {
  // near and far are model X: the block's rear and front ends
  const L = far - near;
  // the block leans down toward the front, 7 degrees
  const dy = (X: number) => 0.028 - (0.056 * (X - near)) / L;
  const sweep = (mat: string, a: number, b: number, grow: number) => m.sweep(mat, "x", blockSection(s, dy(a), grow), a, blockSection(s, dy(b), grow), b);
  m.scope("block", () => {
    sweep("smokebox", near, near + 0.03, 0.02);
    sweep("clad", near + 0.03, far - 0.04, 0);
    sweep("smokebox", far - 0.04, far, 0.02);
  });
  m.scope("steam chest", () => {
    // the bolted lid over the block, sloping outward, its edge proud of the cladding
    const lid = (X: number, h: number): Pt[] => [[0.6, 0.93], [1.135, 0.745], [1.15, 0.78], [0.6, 0.975 + h]].map(([z, y]): Pt => [s * z!, y! + dy(X)]);
    m.sweep("smokebox", "x", lid(near - 0.02, 0), near - 0.02, lid(far + 0.02, 0), far + 0.02);
    const nv: Vec3 = [0, 0.943, s * 0.334];
    for (let i = 0; i < 5; i++) for (const [z, y] of [[0.67, 0.95], [1.08, 0.805]] as Pt[]) {
      const X = near + 0.02 + ((L - 0.04) * i) / 4;
      const c: Vec3 = [X, y + dy(X), s * z];
      m.rod("rod", c, [c[0], c[1] + nv[1] * 0.03, c[2] + nv[2] * 0.03], 0.02, 4);
    }
  });
  m.scope("cover", () => {
    // the round front cover with its ring of bolts and the tail rod's stuffing box
    const y = C.y - 0.02;
    const disc = (mat: string, r: number, a: number, b: number, n: number) => { const ring = ngon(n, r, Math.PI / n, s * 0.87, y); m.sweep(mat, "x", ring, a, ring, b); };
    disc("smokebox", 0.185, far, far + 0.03, 16);
    disc("clad", 0.13, far + 0.02, far + 0.034, 14);
    disc("smokebox", 0.068, far + 0.025, far + 0.12, 10);
    disc("steel", 0.032, far + 0.12, far + 0.16, 8);
    for (let k = 0; k < 10; k++) {
      const a = ((k + 0.5) / 10) * Math.PI * 2;
      const c: Vec3 = [far + 0.028, y + 0.152 * Math.sin(a), s * 0.87 + 0.152 * Math.cos(a)];
      m.facets("rod", [[0, 1], [1, 0], [0, -1], [-1, 0]].flatMap(([p, q], i, all): Vec3[] => { const n = all[(i + 1) % 4]!; return [[c[0], c[1] + p! * 0.02, c[2] + q! * 0.02], [c[0], c[1] + n[0]! * 0.02, c[2] + n[1]! * 0.02], [c[0] + 0.024, c[1], c[2]]]; }), [1, 0, 0]);
    }
  });
  m.scope("glands", () => {
    m.rod("brassDull", [near + 0.01, C.y, s * C.z], [near - 0.06, C.y, s * C.z], 0.052, 8);
    m.rod("brassDull", [near + 0.01, 0.8, s * C.z], [near - 0.05, 0.8, s * C.z], 0.04, 8);
  });
  m.scope("oil cups", () => {
    m.prism("brassDull", ngon(8, 0.034, 0, far - 0.05, s * 0.7), 0.93, 1.07);
    const foot = ngon(8, 0.034, 0, far - 0.05, s * 0.7);
    for (let i = 1; i < 7; i++) m.facets("brassDull", [foot[0]!, foot[i]!, foot[i + 1]!].map((p): Vec3 => [p[0], 0.93, p[1]]), [0, -1, 0]);
  });
}

/** The spec of the kit's running gear. */
export function dhrBGear(): RunningGearSpec {
  return {
    wheels: DHRB.axles.map((x) => ({ x, d: DHRB.driver, spokes: 10 })),
    engines: [{
      coupled: [0, 1], main: 1, cylinder: { x0: C.x0, x1: C.x1, y: C.y, r: 0.17 }, crank: 0.178, phase: 0.55, valveGear: true,
      gap: 0.647, trunnion: { x: TRUNNION.x, y: TRUNNION.y, foot: 0.234 }, valve: { x: 1.56, y: 0.8 }, linkage: { armDrop: 0.16, leverTop: -0.07, die: -0.06 },
    }],
    planes: PLANES,
    cylinderZ: C.z, reference: 0, wheelMaterial: "wheel", noBuriedFaces: true, ownCylinders: true, ownSlideBars: true,
    ownWheel: (m, s, w, X, ay, phi) => wheel(m, s, w, X, ay, phi ?? 0),
    cylinderDressing: (m, s, c) => dressing(m, s, c.x0, c.x1),
    rodShape,
  };
}

/** The outside frame's foot past an axle: cut up round the wheel to over the axle. */
const horn = (a: number, top: number): Station[] => [[a - 0.37, DHRB.frames.foot, top], [a - 0.31, 0.37, top], [a - 0.15, 0.49, top], [a + 0.15, 0.49, top], [a + 0.31, 0.37, top], [a + 0.37, DHRB.frames.foot, top]];

/** The frames, springs, guide bars, reach rod, ash pan, brake pulls and sand gear: everything static below the boiler. */
export function underframe(t: Steam): void {
  const m = t.m;
  const F = DHRB.frames;
  const [a1, a2] = [DHRB.axles[0]!, DHRB.axles[1]!];
  m.scope("plate frames", () => {
    for (const s of [-1, 1]) {
      // the front pair, swept up under the smokebox
      plate(t, "frame", s, [[0.2, 0.2, 0.64], [0.44, F.foot, 0.64], [0.53, F.foot, 0.67], [0.6, F.foot, 0.74], [0.66, F.foot, 0.88], [0.72, F.foot, 0.96], [1.7, F.foot, 0.96]], F.front[0]!, F.front[1]!);
      // the pair outside the wheels
      const top = 0.79, low = DHRB.deck.y0 + 0.01;
      plate(t, "frame", s, [[a1 - 0.375, F.foot, top], ...horn(a1, top), [DHRB.deck.x0, F.foot, top], [DHRB.deck.x0, F.foot, low], ...horn(a2, low), [4.14, F.foot, low]], F.outer[0]!, F.outer[1]!);
      // the rear pair with its long arch over the ash pan
      plate(t, "frame", s, [[4.1, 0.19, low], [4.24, 0.2, low], [4.36, 0.33, low], [4.52, 0.43, low], [4.72, 0.47, low], [4.95, 0.45, low], [5.12, 0.38, low], [5.24, 0.26, low], [5.31, 0.14, low], [5.46, 0.14, low], [5.54, 0.3, low]], F.rear[0]!, F.rear[1]!);
      // rivets of the front pair's stiffeners and of the footplate's angle
      for (const x of [0.27, 0.4]) sideRivets(t, "frame", s, [x, 0.28], [x, 0.58], F.front[1]!, 0.1, 0.015);
    }
    // the plates that step the frames out round the wheels, and back in behind them
    for (const s of [-1, 1]) {
      t.sideBox("frame", s, 1.69, 1.705, F.foot, 0.79, 0.57, 0.835);
      t.sideBox("frame", s, 4.115, 4.13, F.foot + 0.02, 0.59, 0.61, 0.835);
    }
    // stretchers between the frames under the boiler, so nothing is seen through
    t.box("frame", 0.62, 1.7, 0.3, 0.9, -0.5, 0.5);
    t.box("frame", 1.7, 4.1, 0.42, 0.78, -0.6, 0.6);
  });
  m.scope("springs", () => {
    for (const s of [-1, 1]) for (const [x, y] of [[a1, 0.84], [a2, 0.88]] as Pt[]) {
      for (let k = 0; k < 3; k++) {
        const h = 0.3 - k * 0.08;
        t.sideBox("steelDark", s, x - h, x + h, y + 0.1 - k * 0.025, y + 0.122 - k * 0.025, 0.64, 0.72);
      }
      t.sideBox("brassDull", s, x - 0.035, x + 0.035, y - 0.01, y + 0.14, 0.632, 0.728);
    }
  });
  m.scope("slide bars", () => {
    for (const s of [-1, 1]) {
      t.sideBox("steel", s, C.x1 + 0.005, 2.4, 0.728, 0.762, 0.93, 1.0);
      // the motion plate that carries their rear end, out from the frame
      t.sideBox("frame", s, 2.4, 2.425, 0.64, 0.86, 0.842, 1.0);
      // the link's bracket
      t.sideBox("frame", s, TRUNNION.x - 0.045, TRUNNION.x + 0.045, 0.68, 0.76, 0.842, 1.022);
    }
  });
  m.scope("motion guard", () => {
    // the red quadrant at the footplate's end, over the link
    for (const s of [-1, 1]) {
      plate(t, "redPart", s, [[2.41, 0.47, 0.84], [2.44, 0.45, 0.86], [2.47, 0.45, 0.86], [2.47, 0.585, 0.655], [2.64, 0.585, 0.655]], 1.1, 1.118);
    }
  });
  m.scope("reach rod", () => {
    for (const s of [-1, 1]) {
      t.sideBox("steelDark", s, 2.24, 4.1, 1.05, 1.085, 0.93, 0.95);
      pipe(t, "steelDark", onSide(s, [[2.6, 0.93, 0.93], [3.3, 0.95, 0.9], [4.1, 0.9, 0.88]]), 0.015, 4);
      // the weigh shaft's arm and the link that lifts the radius rod
      t.sideBox("redPart", s, 2.05, 2.26, 0.95, 0.99, 1.085, 1.105);
      t.sideBox("steel", s, 2.2, 2.26, 0.95, 1.085, 0.93, 1.085);
      t.sideBox("steel", s, 2.06, 2.095, 0.7, 0.97, 1.106, 1.118);
    }
  });
  m.scope("ash pan", () => {
    t.section("frame", 4.24, 5.02, [[-0.42, 0.2], [0.42, 0.2], [0.56, 0.5], [-0.56, 0.5]]);
    for (const s of [-1, 1]) {
      // the blow-down cock with its hand wheel and pipe
      t.cylZ("steelDark", 4.72, 0.4, s * 0.55, s * 0.82, 0.03, 8);
      const ring = ngon(10, 0.062, 0, t.X(4.72), 0.4);
      m.sweep("steel", "z", ring, s * 0.82, ring, s * 0.836);
      pipe(t, "steelDark", onSide(s, [[4.72, 0.42, 0.72], [4.54, 0.44, 0.72], [4.42, 0.38, 0.72]]), 0.024, 6);
    }
  });
  m.scope("brakes", () => {
    for (const s of [-1, 1]) {
      for (const a of [a1, a2]) {
        // a block behind each wheel, and the pull rods between the axles
        t.sideBox("steelDark", s, a + 0.345, a + 0.39, 0.2, 0.42, 0.7, 0.8);
      }
      t.sideBox("steelDark", s, a1 + 0.38, a2 - 0.42, 0.1, 0.13, 0.72, 0.74);
      t.sideBox("steelDark", s, a2 + 0.38, 5.3, 0.1, 0.13, 0.72, 0.74);
    }
  });
  m.scope("frame bolts", () => {
    for (const s of [-1, 1]) for (const x of [4.28, 4.42, 5.2, 5.34]) rivet(t, "frame", x, 0.53, s * F.rear[1]!, [0, 0, s], 0.018);
  });
}
