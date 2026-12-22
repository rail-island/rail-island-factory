// The aerial tramway car proc-vehicle-cablecar-cabin: a car of Ulriksbanen in Bergen
// (Garaventa, 2021, two cars of 50 places), car 2, the red one. See docs/models/cable-cabins.md.
//
// Measured with a camera fitted to the two Commons photographs in assets/cablecar-cabin
// (car 1 and car 2; residual about 1.5 px at 57 px/m): the cabin is as wide as it is high, twice
// as long, and the ropes run 2.65 heights over its underside. With the rope kept at the
// game's datum (y 6.66 of 6.93) that makes it 2.5 m high, 2.5 m wide and 5.04 m long.
//
//   side outline (y: half length)  0: 1.95, 0.28: 2.38, 0.95: 2.52, 1.5: 2.45, 2.0: 2.28, 2.5: 1.6
//   door joints z -1.07, 0, 0.98;  coloured band y 0.275-0.49 over a white line;  glass 0.56-2.2
//   hanger: x 0.42 off the centre at the roof, cranked at y 4.9 to stand upright 1.05 off it,
//   0.40 x 0.51 m; its foot runs to a cross-beam at each end of the roof (z +-1.3)
//   carriage 4 m over its sheaves; the ladder hangs plumb 0.4 m behind the arm
//
// Axes as the family's (cableCabins.ts): long along z, the rope along z at x 0; +z is the uphill
// end. Car 2 has its arm on -x; the game's haul rope runs past the grip at x 0.72, y 6.23.

import { MeshBuilder, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block } from "./vehicleParts.ts";
import { letters, wordWidth } from "./letters.ts";
import { cabinLod, lodBar } from "./lodAir.ts";
import { LOD_GLASS, lodBlock, lodPolygon } from "./lodKit.ts";

const PALETTE: Record<string, MaterialSpec> = {
  shell: { color: "#16181b", metallic: 0.3, roughness: 0.4 },
  roof: { color: "#34373c", metallic: 0.35, roughness: 0.45 },
  glass: { color: "#1c2833", metallic: 0.35, roughness: 0.12, glass: true },
  hoop: { color: "#d3202a", metallic: 0.1, roughness: 0.35 },
  white: { color: "#dfe2e4", metallic: 0.05, roughness: 0.5 },
  arm: { color: "#b7bbbd", metallic: 0.3, roughness: 0.5 },
  carriage: { color: "#6b7176", metallic: 0.35, roughness: 0.5 },
  dark: { color: "#33363a", metallic: 0.3, roughness: 0.55 },
  steel: { color: "#c3c7ca", metallic: 0.38, roughness: 0.4 },
  sign: { color: "#23307c", metallic: 0.05, roughness: 0.5 },
  hair: { color: "#f3c41f", metallic: 0, roughness: 0.6 },
  skin: { color: "#f3d3b4", metallic: 0, roughness: 0.6 },
};

/** The datums the game hangs the car by, and the measured body. */
export const ULRIKSBANEN = { rope: 6.66, top: 6.93, height: 2.5, hx: 1.25, hz: 2.52, sheave: 0.135 };

/** The uphill half of the side outline, bottom to top: height and half length. */
const OUTLINE: ReadonlyArray<readonly [y: number, z: number]> = [
  [0, 1.95], [0.035, 2.12], [0.12, 2.26], [0.28, 2.38], [0.6, 2.49], [0.95, 2.52], [1.25, 2.505], [1.52, 2.45],
  [1.8, 2.365], [1.95, 2.305], [2.0, 2.28], [2.2, 2.16], [2.33, 2.04], [2.43, 1.9], [2.485, 1.72], [2.5, 1.5],
];

type P2 = readonly [z: number, y: number];
/** The whole outline as a loop (z, y): up the uphill end, over the roof, down the other end. */
const LOOP: P2[] = [...OUTLINE.map(([y, z]): P2 => [z, y]), ...[...OUTLINE].reverse().map(([y, z]): P2 => [-z, y])];

/** The loop moved outward by `d` (inward when negative), each corner along its mitred normal. */
function moved(d: number): P2[] {
  const n = LOOP.length;
  const normal = (a: P2, b: P2): P2 => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
  };
  return LOOP.map((p, i) => {
    const u = normal(LOOP[(i + n - 1) % n]!, p);
    const v = normal(p, LOOP[(i + 1) % n]!);
    const k = d / (1 + u[0] * v[0] + u[1] * v[1]);
    return [p[0] + (u[0] + v[0]) * k, p[1] + (u[1] + v[1]) * k];
  });
}

/** Half length of a loop's uphill side at height y. */
function halfAt(loop: readonly P2[], y: number): number {
  for (let i = 0; i + 1 < OUTLINE.length; i++) {
    const [a, b] = [loop[i]!, loop[i + 1]!];
    if (y >= a[1] - 1e-9 && y <= b[1] + 1e-9) return a[0] + ((b[0] - a[0]) * (y - a[1])) / Math.max(1e-9, b[1] - a[1]);
  }
  return y < 1 ? loop[0]![0] : loop[OUTLINE.length - 1]![0];
}

const HOOP_IN = 1.135; // the hoop's inner edge on the ends and the roof
const BOW = 0.045; // the ends bulge this much in plan
const bow = (x: number, y: number): number => BOW * (1 - (x / HOOP_IN) ** 2) * Math.max(0, Math.min(1, (2.45 - y) / 0.5, y / 0.3));
/** Columns across an end: the hoop's edge, the window frame, the centre post. */
const COLS = [-HOOP_IN, -1.05, -0.55, -0.03, 0.03, 0.55, 1.05, HOOP_IN];

function skinZ(x: number, y: number): number {
  // the drawn facets: straight between two columns
  let i = 0;
  while (i + 2 < COLS.length && x > COLS[i + 1]!) i++;
  const [a, b] = [COLS[i]!, COLS[i + 1]!];
  const t = (x - a) / (b - a);
  return halfAt(LOOP, y) + bow(a, y) * (1 - t) + bow(b, y) * t;
}

/** The two ends, the roof and the floor: one skin swept across the car between the hoops. */
function carSkin(m: MeshBuilder): void {
  const at = (p: P2, x: number): Vec3 => [x, p[1], p[0] + Math.sign(p[0]) * bow(x, p[1])];
  for (let i = 0; i < LOOP.length; i++) {
    const [p, q] = [LOOP[i]!, LOOP[(i + 1) % LOOP.length]!];
    const n: Vec3 = [0, -(q[0] - p[0]), q[1] - p[1]];
    const y = (p[1] + q[1]) / 2;
    const end = Math.abs(q[1] - p[1]) > 1e-6;
    if (!end) { // the roof and the floor are flat
      lodPolygon(m, y > 1 ? "roof" : "shell", [at(p, -HOOP_IN), at(p, HOOP_IN), at(q, HOOP_IN), at(q, -HOOP_IN)], n);
      continue;
    }
    for (let c = 0; c + 1 < COLS.length; c++) {
      const [a, b] = [COLS[c]!, COLS[c + 1]!];
      const frame = c === 0 || c === 3 || c === 6 || y < 0.6 || (y > 1.95 && y < 2);
      lodPolygon(m, y > 2.2 ? "roof" : frame ? "shell" : "glass", [at(p, a), at(p, b), at(q, b), at(q, a)], n);
    }
  }
}

/** The hoop round one side: red from the floor's corner over the roof to the other corner, black under the floor. */
function carHoop(m: MeshBuilder, s: number): void {
  const profile: Array<readonly [x: number, d: number]> = [[HOOP_IN, 0], [HOOP_IN, 0.022], [1.185, 0.022], [1.232, -0.012], [ULRIKSBANEN.hx, -0.05], [ULRIKSBANEN.hx, -0.085], [1.222, -0.085]];
  const rings = profile.map(([, d]) => moved(d).map(([z, y]): P2 => [z, Math.max(0, Math.min(ULRIKSBANEN.height + 0.022, y))]));
  const n = LOOP.length;
  for (let k = 0; k + 1 < profile.length; k++) {
    const [x0, d0] = profile[k]!;
    const [x1, d1] = profile[k + 1]!;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const [p, q] = [LOOP[i]!, LOOP[j]!];
      const out: P2 = [q[1] - p[1], -(q[0] - p[0])];
      const l = Math.hypot(out[0], out[1]);
      // the profile's own normal: across the strip, away from the body
      const [nx, nd] = [-(d1 - d0), x1 - x0];
      const v = (r: P2[], h: number, x: number): Vec3 => [s * x, r[h]![1], r[h]![0]];
      const pts = [v(rings[k]!, i, x0), v(rings[k]!, j, x0), v(rings[k + 1]!, j, x1), v(rings[k + 1]!, i, x1)];
      const under = i === n - 1 || i === 0 || i === n - 2;
      lodPolygon(m, under || k === 5 ? "shell" : "hoop", pts, [s * nx, (out[1] / l) * nd, (out[0] / l) * nd]);
    }
  }
}

/** Door joints on a side, z, and their half widths; the door's two leaves slide between the outer two. */
const JOINTS: ReadonlyArray<readonly [z: number, w: number]> = [[-1.07, 0.035], [-0.03, 0.03], [0.98, 0.06]];
const SIDE_X = 1.222;

function carSide(m: MeshBuilder, s: number): void {
  const edge = moved(-0.085);
  const cuts = [0.25, 0.275, 0.49, 0.56, 2.2];
  const ys = [...new Set([...edge.slice(0, OUTLINE.length).map((p) => p[1]), ...cuts])].sort((a, b) => a - b).filter((y, i, a) => i === 0 || y - a[i - 1]! > 1e-4);
  const x = s * SIDE_X;
  const strip = (mat: string, a: number, b: number, za: (y: number) => number, zb: (y: number) => number): void =>
    lodPolygon(m, mat, [[x, a, za(a)], [x, a, zb(a)], [x, b, zb(b)], [x, b, za(b)]], [s, 0, 0]);
  const e = (y: number): number => halfAt(edge, y);
  for (let i = 0; i + 1 < ys.length; i++) {
    const [a, b] = [ys[i]!, ys[i + 1]!];
    const y = (a + b) / 2;
    if (y > 0.56 && y < 2.2) {
      // four panes in black frames; the end panes follow the hoop
      const stops: Array<[number, number]> = JOINTS.map(([z, w]) => [z - w, z + w]);
      let from: (y: number) => number = (v) => -e(v) + 0.05;
      strip("shell", a, b, (v) => -e(v), from);
      for (const [l, r] of stops) {
        strip("glass", a, b, from, () => l);
        strip("shell", a, b, () => l, () => r);
        from = () => r;
      }
      strip("glass", a, b, from, (v) => e(v) - 0.05);
      strip("shell", a, b, (v) => e(v) - 0.05, e);
      continue;
    }
    const mat = y < 0.25 ? "shell" : y < 0.275 ? "white" : y < 0.49 ? "hoop" : y < 0.56 ? "shell" : "roof";
    strip(mat, a, b, (v) => -e(v), e);
  }
  const plate = (mat: string, x0: number, x1: number, ya: number, yb: number, za: number, zb: number): void =>
    block(m, mat, Math.min(s * x0, s * x1), Math.max(s * x0, s * x1), ya, yb, za, zb);
  m.scope("door", () => {
    // the joints cut the coloured band as well; the threshold and the leaves' top track
    for (const [z, w] of JOINTS) plate("shell", SIDE_X - 0.02, SIDE_X + 0.014, 0.23, 2.24, z - w * 0.7, z + w * 0.7);
    plate("dark", SIDE_X - 0.03, SIDE_X + 0.022, 0.2, 0.248, -1.12, 1.04);
    plate("shell", SIDE_X - 0.025, SIDE_X + 0.02, 2.215, 2.275, -1.9, 1.04);
  });
  m.scope("hand rails", () => {
    // the two rails behind the end panes, seen through them in every photograph
    for (const [ya, zEnd] of [[1.2, 2.24], [1.36, 2.22]] as const) for (const [za, zb] of [[1.16, zEnd], [-zEnd, -1.2]] as const) plate("steel", SIDE_X - 0.01, SIDE_X + 0.006, ya, ya + 0.018, za, zb);
  });
  m.scope("mascot", () => {
    // the brewery's fair-haired boy by the uphill end: hair, face and his name in yellow
    const disc = (r: number, k: number, cz: number, cy: number): Vec3[] => Array.from({ length: 10 }, (_, i): Vec3 => [s * (SIDE_X + k), cy + r * 1.2 * Math.sin((i / 10) * 2 * Math.PI), cz + r * Math.cos((i / 10) * 2 * Math.PI)]);
    lodPolygon(m, "hair", disc(0.15, 0.012, 2.1, 1.0), [s, 0, 0]);
    lodPolygon(m, "skin", disc(0.1, 0.024, 2.1, 0.95), [s, 0, 0]);
    lodPolygon(m, "hair", ([[0.65, 1.93], [0.69, 2.27], [0.79, 2.27], [0.75, 1.93]] as const).map(([y, z]): Vec3 => [s * (SIDE_X + 0.012), y, z]), [s, 0, 0]);
  });
}

/** What stands on an end: ULRIKEN and the car's number, the vents over the transom and the centre joint. */
function carEnd(m: MeshBuilder): void {
  const style = { width: 0.68, weight: 0.17, gap: 0.14, slant: 0.18 };
  const paint = (text: string, u: number, v: number, h: number): void => {
    const pts = letters(text, u, v, h, false, style).map(([x, y]): Vec3 => [x, y, skinZ(x, y) + 0.014]);
    m.facets("white", pts, [0, 0, 1]);
  };
  paint("ULRIKEN", 1.03 - wordWidth("ULRIKEN", 0.19, style), 0.35, 0.19);
  paint("2", -1.05, 0.35, 0.16);
  // the two tilting vents' lower rail, standing off the glass
  for (const [a, b] of [[-0.98, -0.09], [0.09, 0.98]] as const) {
    const z = Math.min(skinZ(a, 1.97), skinZ(b, 1.97));
    block(m, "dark", a, b, 1.955, 1.995, z - 0.04, z + 0.03);
  }
}

function carRoof(m: MeshBuilder): void {
  const y0 = ULRIKSBANEN.height - 0.02;
  m.scope("walkway", () => { for (const x of [-0.98, 0.9]) block(m, "dark", x - 0.06, x + 0.14, y0, 2.535, -1.45, 1.45); });
  m.scope("vents", () => {
    for (const s of [-1, 1]) for (const [a, b] of [[0.12, 0.42], [0.5, 0.78]] as const) block(m, "shell", a, b, y0, 2.555, s > 0 ? 0.35 : -1.0, s > 0 ? 1.0 : -0.35);
  });
  m.scope("lifting rings", () => {
    for (const s of [-1, 1]) {
      const at = (k: number): Vec3 => [0.8 - 0.1 * Math.cos((k * Math.PI) / 4), y0 + 0.17 * Math.sin((k * Math.PI) / 4), s * 1.42];
      for (let k = 0; k < 4; k++) m.rod("dark", at(k), at(k + 1), 0.026, 5);
    }
  });
}

/** The arm's distance off the centre line at height y: leaning out from the roof, upright over the knee. */
const armX = (y: number): number => 0.42 + (1.02 - 0.42) * Math.max(0, Math.min(1, (y - 2.86) / (4.9 - 2.86)));

/** The one solid arm: its foot flares along the roof, it leans out to the knee and stands plumb beside the carriage. */
function hangerArm(m: MeshBuilder): void {
  // height, half depth along the rope, half thickness across it
  const sections: ReadonlyArray<readonly [y: number, hz: number, hx: number]> = [
    [2.62, 1.36, 0.2], [2.8, 1.36, 0.2], [2.86, 1.05, 0.2], [2.93, 0.78, 0.2], [3.04, 0.56, 0.2], [3.2, 0.41, 0.2], [3.42, 0.32, 0.2],
    [3.7, 0.27, 0.2], [4.9, 0.255, 0.2], [6.6, 0.25, 0.2], [6.74, 0.225, 0.2], [6.81, 0.15, 0.185],
  ];
  const ring = ([y, hz, hx]: readonly [number, number, number]): Ring => {
    const c = 0.03;
    const x = -armX(y);
    return [[x + hx, -hz + c], [x + hx - c, -hz], [x - hx + c, -hz], [x - hx, -hz + c], [x - hx, hz - c], [x - hx + c, hz], [x + hx - c, hz], [x + hx, hz - c]];
  };
  m.cap("arm", ring(sections[0]!), sections[0]![0], false);
  sections.slice(1).forEach((b, i) => m.loft("arm", ring(sections[i]!), sections[i]![0], ring(b), b[0], i === sections.length - 2));
  m.scope("cross-beams", () => {
    for (const s of [-1, 1]) {
      const beam: Ring = [[-0.72, 1.12], [-0.66, 1.06], [0.62, 1.06], [0.68, 1.12], [0.68, 1.42], [0.62, 1.48], [-0.66, 1.48], [-0.72, 1.42]];
      // wound counter-clockwise from above
      m.prism("arm", s > 0 ? [...beam].reverse() : beam.map(([x, z]): [number, number] => [x, -z]), 2.61, 2.88);
      m.cap("arm", s > 0 ? [...beam].reverse() : beam.map(([x, z]): [number, number] => [x, -z]), 2.61, false);
      for (const x of [-0.5, 0.46]) m.rod("dark", [x, 2.48, s * 1.27], [x, 2.62, s * 1.27], 0.1, 8);
      for (const x of [-0.3, 0.26]) block(m, "sign", x - 0.23, x + 0.23, 2.69, 2.8, Math.min(s * 1.47, s * 1.492), Math.max(s * 1.47, s * 1.492));
    }
  });
  m.scope("ladder", () => {
    // plumb behind the arm, so it stands clear of the lean below the knee
    const [xa, xb, z] = [-1.17, -0.86, -0.66];
    for (const x of [xa, xb]) m.rod("arm", [x, 2.49, z], [x, 6.6, z], 0.024, 5);
    for (let k = 0; k < 14; k++) m.rod("arm", [xa, 2.72 + k * 0.28, z], [xb, 2.72 + k * 0.28, z], 0.015, 4, false);
    for (const y of [5.05, 6.3]) for (const x of [xa + 0.03, xb - 0.03]) m.rod("arm", [x, y, z], [x, y, -0.2], 0.02, 4);
    block(m, "arm", -1.08, -0.62, 2.47, 2.6, -0.86, -0.52);
  });
}

/** An upright plate in the rope's plane: a convex (z, y) section between two x. */
const cheek = (m: MeshBuilder, mat: string, sec: ReadonlyArray<readonly [number, number]>, x0: number, x1: number): void => {
  const s: Ring = sec.map(([z, y]) => [z, y]);
  m.sweep(mat, "x", s, x0, s, x1);
};
const wheel = (m: MeshBuilder, mat: string, z: number, y: number, r: number, x0: number, x1: number, n: number): void =>
  cheek(m, mat, Array.from({ length: n }, (_, i) => [z + r * Math.cos((i / n) * 2 * Math.PI), y + r * Math.sin((i / n) * 2 * Math.PI)] as const), x0, x1);

/** The carriage: a deep box under the rope, eight sheaves on it in four rocking pairs, the arm's pivot and the haul rope grip. */
function carriage(m: MeshBuilder): void {
  const r = ULRIKSBANEN.sheave;
  const axle = ULRIKSBANEN.rope + r; // each sheave's tread on the rope, its rim's top the model's
  m.scope("beam", () => {
    cheek(m, "dark", [[-1.2, 6.0], [1.2, 6.0], [1.72, 6.26], [1.72, 6.47], [-1.72, 6.47], [-1.72, 6.26]], -0.25, 0.25);
    for (const s of [-1, 1]) {
      cheek(m, "carriage", [[-1.12, 6.1], [1.12, 6.1], [1.55, 6.3], [1.55, 6.41], [-1.55, 6.41], [-1.55, 6.3]], Math.min(s * 0.24, s * 0.285), Math.max(s * 0.24, s * 0.285));
      for (const z of [-0.95, -0.5, 0.5, 0.95]) wheel(m, "steel", z, 6.25, 0.04, Math.min(s * 0.28, s * 0.305), Math.max(s * 0.28, s * 0.305), 6);
    }
  });
  m.scope("rockers", () => {
    for (const s of [-1, 1]) {
      const [a, b] = [Math.min(s * 0.13, s * 0.2), Math.max(s * 0.13, s * 0.2)];
      // the main rocker over the middle and its pivot, then the brackets that carry the end pairs
      cheek(m, "carriage", [[-0.62, 6.42], [0.62, 6.42], [0.3, 6.84], [-0.3, 6.84]], a, b);
      wheel(m, "steel", 0, 6.63, 0.13, Math.min(s * 0.19, s * 0.235), Math.max(s * 0.19, s * 0.235), 14);
      wheel(m, "dark", 0, 6.63, 0.05, Math.min(s * 0.23, s * 0.255), Math.max(s * 0.23, s * 0.255), 8);
      for (const e of [-1, 1]) cheek(m, "carriage", ([[1.4, 6.44], [1.7, 6.44], [1.76, 6.62], [1.58, 6.66], [1.44, 6.6]] as const).map(([z, y]) => [e * z, y] as const), a, b);
    }
  });
  for (const zc of [-1.67, -0.74, 0.74, 1.67]) m.scope(`sheave pair z ${zc.toFixed(2)}`, () => {
    for (const s of [-1, 1]) {
      const [a, b] = [Math.min(s * 0.075, s * 0.115), Math.max(s * 0.075, s * 0.115)];
      cheek(m, "carriage", [[zc - 0.2, 6.5], [zc + 0.2, 6.5], [zc + 0.29, 6.74], [zc + 0.24, 6.86], [zc - 0.24, 6.86], [zc - 0.29, 6.74]], a, b);
      wheel(m, "dark", zc, 6.6, 0.05, Math.min(s * 0.11, s * 0.225), Math.max(s * 0.11, s * 0.225), 8);
      for (const d of [-0.18, 0.18]) wheel(m, "steel", zc + d, axle, 0.055, Math.min(s * 0.11, s * 0.14), Math.max(s * 0.11, s * 0.14), 8);
    }
    for (const d of [-0.18, 0.18]) {
      // a sheave: light flanges either side of the lined groove the rope runs in
      for (const s of [-1, 1]) wheel(m, "steel", zc + d, axle, r, Math.min(s * 0.03, s * 0.055), Math.max(s * 0.03, s * 0.055), 20);
      wheel(m, "dark", zc + d, axle, r - 0.022, -0.035, 0.035, 18);
    }
  });
  m.scope("rope guides", () => { for (const e of [-1, 1]) block(m, "dark", -0.1, 0.1, 6.5, 6.62, Math.min(e * 1.92, e * 2.04), Math.max(e * 1.92, e * 2.04)); });
  m.scope("hoses", () => {
    // the damper hoses arched over the rocker
    for (const x of [-0.33, 0.33]) {
      const at = (k: number): Vec3 => [x, 6.4 + 0.46 * Math.sin((k * Math.PI) / 8), -0.62 * Math.cos((k * Math.PI) / 8)];
      for (let k = 0; k < 8; k++) m.rod("dark", at(k), at(k + 1), 0.026, 5);
    }
  });
  m.scope("arm pivot", () => {
    wheel(m, "dark", 0, 6.36, 0.17, -0.84, -0.27, 14);
    wheel(m, "carriage", 0, 6.36, 0.24, -0.82, -0.7, 16);
    wheel(m, "steel", 0, 6.36, 0.15, -1.25, -1.2, 14);
    wheel(m, "dark", 0, 6.36, 0.06, -1.275, -1.24, 8);
  });
  m.scope("haul rope grip", () => {
    // the socket clamps on the game's haul rope (x 0.72, y 6.23), on a bracket from the beam
    cheek(m, "carriage", [[-0.42, 6.135], [0.42, 6.135], [0.3, 6.36], [-0.3, 6.36]], 0.24, 0.63);
    for (const z of [-0.34, 0.34]) {
      wheel(m, "dark", z, 6.23, 0.09, 0.6, 0.62, 10);
      block(m, "dark", 0.61, 0.83, 6.12, 6.34, z - 0.15, z + 0.15);
    }
    block(m, "carriage", 0.645, 0.795, 6.15, 6.31, -0.5, 0.5);
    for (const z of [-0.34, 0.34]) for (const d of [-0.08, 0.08]) m.rod("steel", [0.72, 6.33, z + d], [0.72, 6.385, z + d], 0.026, 6);
  });
}

export function cablecarCabin(): MeshBuilder {
  const m = new MeshBuilder(PALETTE);
  m.scope("body", () => {
    m.scope("ends and roof", () => carSkin(m));
    for (const s of [-1, 1]) m.scope(s > 0 ? "right side" : "left side", () => {
      m.scope("hoop", () => carHoop(m, s));
      carSide(m, s);
    });
    m.scope("uphill end", () => carEnd(m));
    m.scope("downhill end", () => m.turned(0, () => carEnd(m)));
  });
  m.scope("roof", () => carRoof(m));
  m.scope("hanger", () => hangerArm(m));
  m.scope("carriage", () => carriage(m));
  return m;
}

/** The distant model: the outline in four rows, the hoops, the cranked arm and the carriage, over the same height range. */
export function cablecarCabinLod(): MeshBuilder {
  const half: P2[] = [[1.95, 0], [2.47, 0.5], [2.3, 1.95], [1.7, ULRIKSBANEN.height]];
  const loop: P2[] = [...half, ...[...half].reverse().map(([z, y]): P2 => [-z, y])];
  const at = (y: number): number => {
    for (let i = 0; i + 1 < half.length; i++) {
      const [a, b] = [half[i]!, half[i + 1]!];
      if (y <= b[1]) return a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]);
    }
    return half[half.length - 1]![0];
  };
  const { hx } = ULRIKSBANEN;
  return cabinLod({
    palette: PALETTE,
    parts: [
      { draw: (m) => {
        for (let i = 0; i < loop.length; i++) {
          const [p, q] = [loop[i]!, loop[(i + 1) % loop.length]!];
          const n: Vec3 = [0, -(q[0] - p[0]), q[1] - p[1]];
          const strip = (mat: string, a: number, b: number): void => lodPolygon(m, mat, [[a, p[1], p[0]], [b, p[1], p[0]], [b, q[1], q[0]], [a, q[1], q[0]]], n);
          if (i === loop.length - 1) { strip("shell", -hx, hx); continue; }
          const y = (p[1] + q[1]) / 2;
          strip(y > 0.5 && y < 1.95 ? LOD_GLASS : y < 0.5 ? "shell" : "roof", -1.08, 1.08);
          strip("hoop", 1.08, hx);
          strip("hoop", -hx, -1.08);
        }
        for (const s of [-1, 1]) for (const [a, b, mat] of [[0, 0.27, "shell"], [0.27, 0.5, "hoop"], [0.5, 1.95, LOD_GLASS], [1.95, 2.5, LOD_GLASS]] as const) {
          lodPolygon(m, mat, [[s * hx, a, -at(a)], [s * hx, a, at(a)], [s * hx, b, at(b)], [s * hx, b, -at(b)]], [s, 0, 0]);
        }
        lodBar(m, "arm", [-0.42, 2.5, 0], [-1.0, 4.92, 0], 0.32);
        lodBar(m, "arm", [-1.0, 4.88, 0], [-1.0, 6.75, 0], 0.32);
        lodBlock(m, -0.27, 0.27, 6.1, ULRIKSBANEN.top, -1.85, 1.85, { side: "carriage", bottom: "dark" });
      } },
      { optional: 1, draw: (m) => lodBlock(m, -0.65, 0.2, ULRIKSBANEN.height, 2.87, -1.45, 1.45, { side: "arm" }) },
    ],
  });
}
