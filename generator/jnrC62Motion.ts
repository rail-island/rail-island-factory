// The running gear of the JNR C62 (jnrC62.ts) on the steam kit's kinematics (steamGear.ts): Boxpok drivers with
// four big round openings and lightening holes, dark disc carrying wheels, the clad cylinder and valve blocks, the
// guide bar with its tall crosshead, red fluted rods, and Walschaerts gear hung in a cast bracket over the first driver.
// Joints measured on the side-on photograph of C62 3 (jnrC62Parts.ts); it stands at rest in the pose photographed.

import { type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { across, plate } from "./inDhrBParts.ts";
import { C62, boss, mark, pad, seam, slot, turned } from "./jnrC62Parts.ts";
import { bar, tyreSides, type RodName, type RunningGearSpec, type SteamWheel } from "./steamGear.ts";
import { Steam, type Pt } from "./steamParts.ts";

const C = C62.cylinder;
/** The expansion link's trunnion, and how far its foot pin hangs below it. */
const TRUNNION = { x: 5.23, y: 1.55, foot: 0.45 };
/** The crosshead's travel starts this far behind the cylinder: the pin runs from 3.56 to 4.22. */
const GAP = 0.76;

function arm(m: MeshBuilder, mat: string, s: number, A: Pt, B: Pt, wa: number, wb: number, z0: number, z1: number): void {
  bar(m, mat, s, A, B, wa, wb, z0, z1, false);
}

/** The point `k` metres from A toward B and `h` across. */
function along(A: Pt, B: Pt, k: number, h = 0): Pt {
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]);
  const [ux, uy] = [(B[0] - A[0]) / L, (B[1] - A[1]) / L];
  return [A[0] + ux * k - uy * h, A[1] + uy * k + ux * h];
}

/** The red web between the flanges of a rod from A to B: its ends' margins and half widths. */
function web(m: MeshBuilder, s: number, A: Pt, B: Pt, ma: number, mb: number, wa: number, wb: number, z: number): void {
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]);
  const c = (k: number, h: number): Vec3 => { const p = along(A, B, k, h); return [p[0], p[1], s * z]; };
  m.facets("rodRed", [c(ma, -wa), c(L - mb, -wb), c(L - mb, wb), c(ma, -wa), c(L - mb, wb), c(ma, wa)], [0, 0, s]);
}

/** An eye with its pin at a rod's end. */
function eye(m: MeshBuilder, s: number, p: Pt, r: number, z0: number, z1: number, n = 8): void {
  boss(m, "rod", s, p[0], p[1], r, z0 - 0.003, z1 + 0.005, n);
}

function rodShape(m: MeshBuilder, s: number, name: RodName, at: ReadonlyArray<readonly [number, number]>, z0: number, z1: number): void {
  const A: Pt = [at[0]![0], at[0]![1]];
  const poly = (mat: string, pts: Pt[], za: number, zb: number) => m.slab(mat, pts.map((p): Vec3 => [A[0] + p[0], A[1] + p[1], s * zb]), [0, 0, -s * (zb - za)]);
  if (name === "crosshead") {
    // the tall plate that wraps the guide bar over the pin: broad above, narrower round the pin, two round holes and the oil box between them
    poly("rod", [[-0.21, 0.19], [0.21, 0.19], [0.21, 0.37], [0.17, 0.4], [-0.17, 0.4], [-0.21, 0.37]], 0.955, 1.135);
    poly("rod", [[-0.12, -0.115], [0.12, -0.115], [0.165, -0.06], [0.165, 0.19], [-0.165, 0.19], [-0.165, -0.06]], 0.965, 1.135);
    for (const dx of [-0.12, 0.12]) {
      const hole: Vec3[] = [];
      for (let i = 1; i < 7; i++) for (const k of [0, i, i + 1]) hole.push([A[0] + dx + 0.046 * Math.cos((k * Math.PI) / 4), A[1] + 0.275 + 0.046 * Math.sin((k * Math.PI) / 4), s * 1.139]);
      m.facets("shade", hole, [0, 0, s]);
    }
    m.facets("steelDark", ([[-0.045, 0.2], [0.045, 0.2], [0.045, 0.35], [-0.045, 0.2], [0.045, 0.35], [-0.045, 0.35]] as Pt[]).map((p): Vec3 => [A[0] + p[0], A[1] + p[1], s * 1.139]), [0, 0, s]);
    boss(m, "steelDark", s, A[0], A[1], 0.085, 1.13, 1.152, 8);
    // the collar the piston rod enters
    m.sweep("steelDark", "x", hexagon(s * C.z, A[1], 0.075), A[0] + 0.16, hexagon(s * C.z, A[1], 0.075), A[0] + 0.32);
    return;
  }
  const B: Pt = [at[at.length - 1]![0], at[at.length - 1]![1]];
  if (name === "coupling-rod") {
    for (let i = 0; i + 1 < at.length; i++) {
      const [p, q]: [Pt, Pt] = [[at[i]![0], at[i]![1]], [at[i + 1]![0], at[i + 1]![1]]];
      arm(m, "rod", s, p, q, 0.055, 0.055, z0, z1 - 0.004);
      web(m, s, p, q, 0.15, 0.15, 0.037, 0.037, z1 - 0.0005);
    }
    at.forEach((p, i) => { if (i !== 1) eye(m, s, [p[0], p[1]], 0.115, z0, z1); else boss(m, "rod", s, p[0], p[1], 0.125, z0 - 0.003, z1 + 0.004, 10); });
  } else if (name === "main-rod") {
    arm(m, "rod", s, A, B, 0.072, 0.09, z0, z1 - 0.004);
    web(m, s, A, B, 0.34, 0.27, 0.05, 0.063, z1 - 0.0005);
    eye(m, s, A, 0.1, z0, z1);
    // the big end: a strapped block with its keep plate
    const c = (k: number, h: number): Pt => along(B, A, k, h);
    m.slab("rod", [c(-0.2, -0.1), c(-0.12, -0.16), c(0.17, -0.16), c(0.24, -0.09), c(0.24, 0.09), c(0.17, 0.16), c(-0.12, 0.16), c(-0.2, 0.1)].map((p): Vec3 => [p[0], p[1], s * (z1 + 0.004)]), [0, 0, -s * (z1 - z0 + 0.002)]);
  } else if (name === "expansion-link") {
    // the curved, slotted link: from high over its trunnion to its foot
    const L = Math.hypot(B[0] - A[0], B[1] - A[1]);
    const ks = [-0.4, -0.14, 0.1, 0.32];
    const bow = [0.05, 0.012, 0.008, 0.035];
    for (let i = 0; i < 3; i++) arm(m, "rod", s, along(A, B, ks[i]!, bow[i]! * 1), along(A, B, ks[i + 1]!, bow[i + 1]!), 0.066, 0.066, z0, z1);
    arm(m, "steelDark", s, along(A, B, 0.3, 0.03), along(A, B, L), 0.05, 0.036, z0 + 0.003, z1 - 0.003);
    const f = (k: number, h: number): Vec3 => { const p = along(A, B, k, h); return [p[0], p[1], s * (z1 + 0.003)]; };
    for (const [a, b, h] of [[-0.35, -0.17, 0.03], [0.12, 0.29, 0.02]] as Array<[number, number, number]>) m.facets("shade", [f(a, h - 0.024), f(b, h - 0.024), f(b, h + 0.024), f(a, h - 0.024), f(b, h + 0.024), f(a, h + 0.024)], [0, 0, s]);
    eye(m, s, B, 0.05, z0, z1, 6);
  } else if (name === "combination-lever") {
    arm(m, "rod", s, A, B, 0.036, 0.03, z0, z1);
    eye(m, s, A, 0.042, z0, z1, 6);
    eye(m, s, B, 0.045, z0, z1, 6);
  } else {
    const w = name === "eccentric-rod" ? 0.045 : name === "radius-rod" ? 0.042 : 0.03;
    arm(m, name === "eccentric-rod" ? "rodWorn" : "rod", s, A, B, w, name === "eccentric-rod" ? 0.036 : w, z0, z1);
    eye(m, s, A, name === "eccentric-rod" ? 0.075 : w * 1.2, z0, z1, 6);
    eye(m, s, B, w * 1.2, z0, z1, 6);
  }
}

const hexagon = (z: number, y: number, r: number): Pt[] => [0, 1, 2, 3, 4, 5, 6, 7].map((k): Pt => [z + r * Math.cos(((k + 0.5) * Math.PI) / 4), y + r * Math.sin(((k + 0.5) * Math.PI) / 4)]);

/** A ring of a wheel's facets from (r0, za) to (r1, zb), looking along `out` of each facet's angle. */
function rim(m: MeshBuilder, mat: string, s: number, X: number, ay: number, n: number, r0: number, za: number, r1: number, zb: number, out: (a: number) => Vec3): void {
  const p = (r: number, k: number, z: number): Vec3 => {
    const a = -Math.PI / 2 + ((k + 0.5) / n) * Math.PI * 2;
    return [X + r * Math.cos(a), ay + r * Math.sin(a), s * z];
  };
  for (let k = 0; k < n; k++) {
    m.facets(mat, [p(r0, k, za), p(r0, k + 1, za), p(r1, k + 1, zb), p(r0, k, za), p(r1, k + 1, zb), p(r1, k, zb)], out(-Math.PI / 2 + ((k + 1) / n) * Math.PI * 2));
  }
}

/** The tyre: its tread, the bevelled edge that catches the light, the dark face down to the wheel's centre at `face`, and the plain back. */
function tyre(m: MeshBuilder, s: number, X: number, ay: number, R: number, ri: number, n: number, face: number): void {
  rim(m, "tread", s, X, ay, n, R, 0.68, R, 0.803, (a) => [Math.cos(a), Math.sin(a), 0]);
  rim(m, "tyre", s, X, ay, n, R, 0.803, R - 0.014, 0.815, (a) => [Math.cos(a), Math.sin(a), s]);
  rim(m, "wheelRim", s, X, ay, n, R - 0.014, 0.815, ri, face, () => [0, 0, s]);
  const back: Vec3[] = [];
  for (let k = 1; k + 1 < n; k++) for (const i of [0, k, k + 1]) {
    const a = -Math.PI / 2 + ((i + 0.5) / n) * Math.PI * 2;
    back.push([X + R * Math.cos(a), ay + R * Math.sin(a), s * 0.68]);
  }
  m.facets("wheel", back, [0, 0, -s]);
}

/** One of a driver's sectors with its round opening: `a` its middle, seen from the wheel's centre, `h` its half angle. */
function openSector(m: MeshBuilder, s: number, X: number, ay: number, r0: number, r1: number, a: number, h: number): void {
  const at = (r: number, b: number): Pt => [X + r * Math.cos(b), ay + r * Math.sin(b)];
  const rm = (r0 + r1) / 2;
  const outline: Pt[] = [at(r0, a - h), at(rm, a - h), at(r1, a - h), at(r1, a - h / 3), at(r1, a + h / 3), at(r1, a + h), at(rm, a + h), at(r0, a + h)];
  // the opening: 0.38 m deep and 0.33 m across at 0.49 m from the axle, a little broader outward
  const c: Pt = [X + 0.49 * Math.cos(a), ay + 0.49 * Math.sin(a)];
  const angles = [-2.7, -1.75, -0.95, -0.32, 0.32, 0.95, 1.75, 2.7];
  const hole = angles.map((b): Pt => {
    const u = 0.195 * Math.cos(b);
    const v = (0.168 + 0.14 * u) * Math.sin(b);
    return [c[0] + u * Math.cos(a) - v * Math.sin(a), c[1] + u * Math.sin(a) + v * Math.cos(a)];
  });
  const front: Vec3[] = [];
  const n = outline.length;
  const v = (p: Pt, z: number): Vec3 => [p[0], p[1], s * z];
  for (let k = 0; k < n; k++) {
    const l = (k + 1) % n;
    front.push(v(outline[k]!, FACE), v(outline[l]!, FACE), v(hole[l]!, FACE), v(outline[k]!, FACE), v(hole[l]!, FACE), v(hole[k]!, FACE));
    const [p, q] = [hole[k]!, hole[l]!];
    m.facets("wheelEdge", [v(p, 0.685), v(q, 0.685), v(q, FACE), v(p, 0.685), v(q, FACE), v(p, FACE)], [c[0] - (p[0] + q[0]) / 2, c[1] - (p[1] + q[1]) / 2, 0]);
  }
  m.facets("wheel", front, [0, 0, s]);
}

/** The face of a driver's centre: how far out its box spokes stand. */
const FACE = 0.79;

/** A plain sector of a driver between two angles. */
function plainSector(m: MeshBuilder, s: number, X: number, ay: number, r0: number, r1: number, a0: number, a1: number): void {
  const at = (r: number, b: number): Vec3 => [X + r * Math.cos(b), ay + r * Math.sin(b), s * FACE];
  for (let k = 0; k < 2; k++) {
    const [a, b] = [a0 + ((a1 - a0) * k) / 2, a0 + ((a1 - a0) * (k + 1)) / 2];
    m.facets("wheel", [at(r0, a), at(r1, a), at(r1, b), at(r0, a), at(r1, b), at(r0, b)], [0, 0, s]);
  }
}

/** A dark round hole on a wheel's face. */
function hole(m: MeshBuilder, s: number, x: number, y: number, r: number, z: number): void {
  const pts: Vec3[] = [];
  for (let k = 1; k < 7; k++) for (const i of [0, k, k + 1]) pts.push([x + r * Math.cos((i * Math.PI) / 4), y + r * Math.sin((i * Math.PI) / 4), s * z]);
  m.facets("shade", pts, [0, 0, s]);
}

/** A Boxpok driver: four round openings either side of the crank's line, lightening holes in the box spokes between them. */
function driver(m: MeshBuilder, s: number, w: SteamWheel, X: number, ay: number, phi: number): void {
  const deg = Math.PI / 180;
  const n = tyreSides(w), R = w.d / 2, ri = R - 0.078;
  const [r0, r1] = [0.19, ri + 0.022];
  m.scope("tyre", () => tyre(m, s, X, ay, R, ri, n, FACE - 0.002));
  m.scope("spokes", () => {
    for (const a of [55.5, 124.5, 235.5, 304.5]) openSector(m, s, X, ay, r0, r1, phi + a * deg, 34.5 * deg);
    plainSector(m, s, X, ay, r0, r1, phi - 21 * deg, phi + 21 * deg);
    plainSector(m, s, X, ay, r0, r1, phi + 159 * deg, phi + 201 * deg);
    const at = (r: number, a: number, h: number): Vec3 => [X + r * Math.cos(a) - h * Math.sin(a), ay + r * Math.sin(a) + h * Math.cos(a), s * (FACE + 0.004)];
    for (const a of [phi + 90 * deg, phi + 270 * deg]) {
      // the tapered recess in the spoke's face, and its hole near the rim
      m.facets("shadeSoft", [at(0.33, a, -0.022), at(0.53, a, -0.05), at(0.53, a, 0.05), at(0.33, a, -0.022), at(0.53, a, 0.05), at(0.33, a, 0.022)], [0, 0, s]);
    }
    for (const [a, r] of [[90, 0.62], [270, 0.62], [23, 0.64], [337, 0.64]] as Pt[]) hole(m, s, X + r * Math.cos(phi + a * deg), ay + r * Math.sin(phi + a * deg), 0.052, FACE + 0.004);
  });
  m.scope("hub", () => {
    boss(m, "wheelRim", s, X, ay, 0.235, 0.78, 0.835, 12);
    boss(m, "hubSteel", s, X, ay, 0.18, 0.83, 0.85, 12);
    // the box spoke's boss round the crank pin
    boss(m, "wheelRim", s, X + 0.33 * Math.cos(phi), ay + 0.33 * Math.sin(phi), 0.15, 0.785, 0.885, 10);
  });
}

/** A carrying wheel: a heavy dished disc, dark, with a bright axle end on the leading truck. */
function disc(m: MeshBuilder, s: number, w: SteamWheel, X: number, ay: number): void {
  const n = tyreSides(w), R = w.d / 2, ri = R - 0.062;
  m.scope("tyre", () => tyre(m, s, X, ay, R, ri, n, 0.765));
  m.scope("disc", () => {
    rim(m, "wheel", s, X, ay, n, ri, 0.765, 0.13, 0.79, () => [0, 0, s]);
    boss(m, w.d < 0.9 ? "hubSteel" : "wheelRim", s, X, ay, 0.142, 0.77, 0.84, 10);
    hole(m, s, X + 0.27 * Math.cos(5.1), ay + 0.27 * Math.sin(5.1), 0.03, 0.788);
  });
}

/** One side's static motion: the clad cylinder block, its covers and hand wheel, the guide bar, the yokes, the cast link bracket, the weigh shaft. */
function dressing(m: MeshBuilder, s: number): void {
  const t = new Steam({}, C62.length / 2, m);
  const V = C62.valve;
  m.scope("cylinder block", () => {
    // flat cladding down past the valve chest, rolled round the cylinder below
    const sec: Pt[] = [[0.62, 0.55], [1.02, 0.54], [1.2, 0.56], [1.33, 0.64], [1.41, 0.77], [1.43, 0.92], [1.43, 2.2], [0.62, 2.2]];
    across(t, "clad", sec.map(([z, y]): Pt => [s * z, y]), C.x0, C.x1);
    // its panels' edges
    for (const y of [1.04, 1.3, 1.65, 1.93]) seam(t, "seam", s, [C.x0 + 0.005, y], [C.x1 - 0.005, y], 1.434, 0.016);
  });
  m.scope("covers", () => {
    const at = (rings: Pt[], y: number, ends: number) => turned(t, "castGloss", s * C.z, y, rings, 12, ends);
    at([[1.695, 0.24], [1.73, 0.315], [1.81, 0.32]], C.y, 1);
    at([[2.79, 0.32], [2.87, 0.315], [2.905, 0.24]], C.y, -1);
    at([[1.64, V.r - 0.03], [1.66, V.r], [1.81, V.r]], V.y, 1);
    at([[2.79, V.r], [2.945, V.r], [2.965, V.r - 0.03]], V.y, -1);
    // the valve's tail rod casing, and the piston tail rod in its long tube through the front
    t.cylX("cast", 1.45, 1.66, s * C.z, V.y, 0.045, 6);
    t.cylX("castGloss", 0.62, 1.46, s * C.z, C.y + 0.02, 0.052, 6);
    pad(t, "castLight", s, 1.42, 1.56, C.y - 0.17, C.y + 0.15, C.z - 0.1, C.z + 0.12);
    // the rear stuffing box, and the tapered gland that guides the valve spindle
    t.cylX("cast", 1.54, 1.72, s * C.z, C.y, 0.1, 6, false);
    t.cylX("cast", 2.89, 2.98, s * C.z, C.y, 0.1, 6);
    for (const y of [V.y + 0.1, V.y - 0.13]) t.box("castLight", 2.95, 3.32, y, y + 0.03, s * 1.02, s * 1.155);
    t.box("castLight", 2.95, 3.1, V.y - 0.11, V.y + 0.11, s * 1.0, s * 1.158);
  });
  m.scope("hand wheel", () => {
    // the valve chest's hand wheel and the two oval covers beside it, brass on C62 2
    boss(m, "brassDark", s, t.X(2.3), V.y, 0.115, 1.42, 1.448, 10);
    boss(m, "shade", s, t.X(2.3), V.y, 0.088, 1.44, 1.452, 10);
    for (const a of [0.52, 1.57, 2.62]) {
      const d: Pt = [0.09 * Math.cos(a), 0.09 * Math.sin(a)];
      mark(t, "brassDark", s, [[2.3 - d[0] - d[1] * 0.12, V.y - d[1] + d[0] * 0.12], [2.3 + d[0] - d[1] * 0.12, V.y + d[1] + d[0] * 0.12], [2.3 + d[0] + d[1] * 0.12, V.y + d[1] - d[0] * 0.12], [2.3 - d[0] + d[1] * 0.12, V.y - d[1] - d[0] * 0.12]], 1.456);
    }
    for (const x of [1.89, 2.71]) boss(m, "brassDark", s, t.X(x), V.y, 0.052, 1.43, 1.452, 6);
  });
  m.scope("guide bar", () => {
    // one deep bar over the piston rod, tapered at both ends into its feet
    const top = 1.195, low = 1.075;
    plate(t, "cast", s, [[2.95, 1.09, 1.18], [3.1, 1.09, 1.18], [3.24, low, top], [4.52, low, top], [4.72, 1.1, 1.17]], 1.0, 1.09);
    seam(t, "castLight", s, [3.26, 1.135], [4.5, 1.135], 1.093, 0.05);
    pad(t, "cast", s, 3.03, 3.1, 1.03, 1.24, 0.99, 1.1);
  });
  m.scope("yokes", () => {
    // the guide yoke between the leading truck and the first driver, the frame's bracket behind the driver
    pad(t, "cast", s, 4.14, 4.3, 1.31, 1.68, 0.6, 1.12);
    plate(t, "cast", s, [[4.14, 1.31, 1.68], [4.45, 1.31, 1.68], [4.66, 1.25, 1.68]], 1.0, 1.12);
    pad(t, "cast", s, 4.62, 4.72, 1.1, 1.5, 0.96, 1.16);
    pad(t, "cast", s, 6.13, 6.27, 1.34, 1.72, 0.6, 1.2);
  });
  m.scope("link bracket", () => {
    // the cast beam over the first driver: its front end curving down to the guide bar, two long slots, a rib round it
    const z = 1.205;
    plate(t, "castLight", s, [[4.6, 1.2, 1.4], [4.65, 1.2, 1.5], [4.74, 1.2, 1.6], [4.76, 1.3, 1.61], [4.82, 1.37, 1.65], [4.95, 1.4, 1.68], [6.24, 1.38, 1.66]], 1.165, z);
    slot(t, "shade", s, 4.84, 5.12, 1.47, 1.6, z + 0.003);
    slot(t, "shade", s, 5.34, 5.64, 1.47, 1.6, z + 0.003);
    for (const x of [5.75, 6.0]) pad(t, "cast", s, x, x + 0.02, 1.4, 1.65, z - 0.01, z + 0.012);
    seam(t, "steelDark", s, [4.95, 1.675], [6.24, 1.655], z + 0.003, 0.018);
    seam(t, "steelDark", s, [4.95, 1.41], [6.24, 1.39], z + 0.003, 0.018);
    boss(m, "castLight", s, t.X(TRUNNION.x), TRUNNION.y, 0.075, 1.2, z + 0.03, 10);
  });
  m.scope("weigh shaft", () => {
    boss(m, "castLight", s, t.X(6.1), 1.82, 0.066, 0.6, 1.17, 10);
    bar(m, "cast", s, [t.X(6.1), 1.82], [t.X(6.0), 2.12], 0.055, 0.035, 1.1, 1.15, false);
    bar(m, "cast", s, [t.X(6.1), 1.8], [t.X(5.5), 1.84], 0.06, 0.035, 1.06, 1.12, false);
  });
  m.scope("brakes", () => {
    // the hangers and shoes ahead of each driver
    for (const x of C62.drivers) {
      pad(t, "cast", s, x - 1.02, x - 0.95, 0.14, 0.95, 0.72, 0.8);
      plate(t, "cast", s, [[x - 0.95, 0.42, 0.62], [x - 0.86, 0.3, 0.66], [x - 0.8, 0.28, 0.5]], 0.7, 0.79);
    }
  });
}

/** The frames between the wheels, with their stretchers: one closed bar, turning with the drivers. */
function frame(m: MeshBuilder): void {
  const t = new Steam({}, C62.length / 2, m);
  m.scope("frames", () => {
    t.box("frame", 4.0, 10.25, 0.62, 1.36, -0.56, 0.56);
    t.box("frame", 1.75, 4.0, 0.95, 1.36, -0.62, 0.62);
  });
}

/** Everything the kit animates, and its static parts on the drivers' turning unit. */
export function c62Gear(): RunningGearSpec {
  return {
    wheels: [
      ...C62.lead.map((x) => ({ x, d: 0.86, spokes: 0 })),
      // `box` and `spokes` set the 32 facets of the drivers' tyres; the wheels are drawn here
      ...C62.drivers.map((x) => ({ x, d: 1.75, spokes: 8, box: true })),
      ...C62.trail.map((x) => ({ x, d: 0.92, spokes: 0 })),
    ],
    engines: [{
      coupled: [2, 3, 4], main: 3, cylinder: { x0: C.x0, x1: C.x1, y: C.y, r: C.r }, crank: 0.33, phase: 1.36, valveGear: true,
      gap: GAP, trunnion: TRUNNION, valve: { x: 3.44, y: C62.valve.y }, linkage: { armDrop: 0.17, leverTop: 0.1, die: 0.05 },
    }],
    cylinderZ: C.z, reference: 3, wheelMaterial: "wheel", noBuriedFaces: true, ownCylinders: true, ownSlideBars: true, mainWeightSpan: 1.02,
    ownWheel: (m, s, w, X, ay, phi) => (phi === null ? disc(m, s, w, X, ay) : driver(m, s, w, X, ay, phi)),
    cylinderDressing: (m, s) => { if (s > 0) frame(m); dressing(m, s); },
    rodShape,
  };
}

/** The tender's wheels on its two trucks. */
export function c62TenderGear(): RunningGearSpec {
  return {
    wheels: C62.tenderAxles.map((x) => ({ x, d: 0.86, spokes: 0 })), engines: [], cylinderZ: 1.0, reference: 0, wheelMaterial: "wheel",
    ownWheel: (m, s, w, X, ay) => disc(m, s, w, X, ay),
  };
}

/** A round axle box with its cover in a truck frame. */
function axleBox(t: Steam, s: number, x: number, y: number): void {
  pad(t, "castLight", s, x - 0.15, x + 0.15, y - 0.17, y + 0.16, 0.86, 1.09);
  boss(t.m, "castLight", s, t.X(x), y, 0.135, 1.08, 1.15, 8);
}

/** The engine's truck frames: the leading truck's inside bars with its brake gear, the trailing truck's cast side frames. */
export function c62Truck(t: Steam, f: { x0: number; x1: number; y: number }): void {
  if (f.x0 < 5) {
    t.box("frame", f.x0, f.x1, 0.3, 0.46, -0.58, 0.58);
    for (const s of [-1, 1]) {
      pad(t, "cast", s, 1.75, 2.95, 0.3, 0.4, 0.58, 0.72);
      for (const x of [1.9, 2.8]) pad(t, "cast", s, x - 0.05, x + 0.05, 0.22, 0.5, 0.6, 0.76);
    }
    return;
  }
  const [a, b] = [C62.trail[0]!, C62.trail[1]!];
  t.box("frame", f.x0 + 0.05, 12.75, 0.35, 0.8, -0.6, 0.6);
  for (const s of [-1, 1]) {
    // low arms ahead, sweeping up to the peaks over the axle boxes
    plate(t, "cast", s, [
      [9.98, 0.4, 0.58], [10.25, 0.32, 0.6], [10.42, 0.3, 0.68], [10.56, 0.3, 0.86], [10.68, 0.32, 0.98], [a - 0.16, 0.34, 1.02], [a + 0.24, 0.34, 1.0], [a + 0.36, 0.3, 0.86],
      [b - 0.36, 0.3, 0.86], [b - 0.24, 0.34, 1.0], [b + 0.2, 0.34, 1.0], [b + 0.34, 0.34, 0.84], [b + 0.5, 0.4, 0.62]], 0.96, 1.04);
    const z = 1.043;
    slot(t, "shade", s, 10.08, 10.36, 0.39, 0.53, z);
    mark(t, "shade", s, [[10.5, 0.46], [10.68, 0.44], [10.72, 0.8], [10.66, 0.8]], z);
    slot(t, "shade", s, a + 0.3, a + 0.44, 0.42, 0.74, z);
    slot(t, "shade", s, b - 0.44, b - 0.3, 0.42, 0.74, z);
    slot(t, "shade", s, b + 0.26, b + 0.38, 0.44, 0.7, z);
    axleBox(t, s, a, 0.46);
    axleBox(t, s, b, 0.46);
  }
}

/** The tender's cast truck frames: a deep middle with round openings between the axle boxes, the ends rising to the springs. */
export function c62TenderTruck(t: Steam, f: { x0: number; x1: number; y: number }): void {
  const ax = C62.tenderAxles.filter((x) => x > f.x0 && x < f.x1);
  t.box("frame", f.x0 + 0.15, f.x1 - 0.15, 0.3, 0.86, -0.6, 0.6);
  const [a, b, c] = [ax[0]!, ax[1]!, ax[2]!];
  for (const s of [-1, 1]) {
    plate(t, "cast", s, [
      [a - 0.34, 0.4, 0.86], [a - 0.26, 0.34, 0.98], [a + 0.18, 0.34, 0.98], [a + 0.32, 0.26, 0.8], [a + 0.46, 0.2, 0.76], [b - 0.4, 0.2, 0.76], [b - 0.2, 0.3, 0.84],
      [b + 0.2, 0.3, 0.84], [b + 0.4, 0.2, 0.76], [c - 0.46, 0.2, 0.76], [c - 0.32, 0.26, 0.8], [c - 0.18, 0.34, 0.98], [c + 0.26, 0.34, 0.98], [c + 0.34, 0.4, 0.86]], 0.94, 1.02);
    const z = 1.023;
    for (const mid of [(a + b) / 2, (b + c) / 2]) for (const e of [-1, 1]) {
      mark(t, "shade", s, [[mid + e * 0.05, 0.36], [mid + e * 0.22, 0.42], [mid + e * 0.3, 0.52], [mid + e * 0.26, 0.64], [mid + e * 0.1, 0.68], [mid + e * 0.04, 0.6]], z);
    }
    for (const x of ax) axleBox(t, s, x, 0.45);
  }
}
