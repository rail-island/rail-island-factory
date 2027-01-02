// The double-stack well car: DTTX 455501, a stand-alone 40 ft car of TTX's DTTX 455000 series
// (a 48 ft Gunderson car of 1994 shortened by 8 ft). Metres, +X forward (the A end), +Y up, +Z right.
//
// Measured side-on on DTTX 455501 (44.0 px/m, the 40 ft container over 536 px; rail top at y 524 of
// 854) and checked on its sister 457784 (assets/us-well-car/SOURCES.md). Along a side u runs from the
// viewer's left to right from the car's middle, v is the height over the rail:
//   the girder plate ends at |u| 8.15, its foot at 0.77 over the trucks and 0.28 between them, the
//   slope from 7.04 to 6.36; the crease at 0.91, under which it leans in; its top at 1.26
//   the raised walkways over the well's ends from 6.02 to 7.36, flaring out to 1.44
//   the trucks' centres at 7.65, their wheels spanning 2.52 m: 33 in wheels on a 5 ft 8 in wheelbase,
//   the 70-ton truck the stencilled load limit (about 164,000 lb) asks for
//   the low end platform from 8.8 to 9.3 between 0.91 and 1.13, its corner post up to 1.94, the
//   inner post up to 1.8 at the A end and 1.44 at the B end, the step's foot at 0.6
// The plan of the ends, the floor and the hand brake follow the articulated cars of the same builder.

import { MeshBuilder, ngon, type MaterialSpec } from "./meshBuilder.ts";
import { CONTAINER_COMMODITIES } from "./loadKit.ts";
import type { Vec3 } from "./meshCore.ts";
import { paint } from "./dieselParts.ts";
import { block, side } from "./vehicleParts.ts";
import { US_PALETTE } from "./usHoodKit.ts";
import { rectUV, type UV } from "./usCabooseParts.ts";
import { boxcarCoupler } from "./usBoxcarUnder.ts";
import { wellTruck } from "./usWellCarTruck.ts";
import { fitParts, lodBogie, lodPolygon, lodRoofBox, lodSideBox, type LodPart } from "./lodKit.ts";
import { loadPart } from "./loadPart.ts";
import { CONTAINER, IBC, container, wcBold, wcIbcs, wcText } from "./usWellCarLoad.ts";

const ft = (feet: number, inches = 0) => Math.round((feet * 0.3048 + inches * 0.0254) * 1000) / 1000;

export const WELL_LENGTH = ft(63, 6);
const COUPLER_Y = 0.88;
const W = {
  // along the car
  end: 9.25, post: 9.27, inner: 8.83, plate: 8.15, slopeTop: 7.04, slopeFoot: 6.36, lip0: 6.02, lip1: 7.36, cross1: 7.98, wall: 6.22, centre: 7.65,
  // heights
  foot: 0.28, high: 0.77, crease: 0.91, top: 1.26, walk: 1.44, deck: 0.36, beam: 0.91, platform: 1.125,
  // across: the plate's outer face and how far its foot leans in, the chord's inner face, the walkways' edge
  outer: 1.5, lean: 0.08, chord: 1.3, flare: 1.585,
};

const PALETTE: Record<string, MaterialSpec> = {
  ...US_PALETTE,
  wcYellow: paint("#c68d38", 0.75), wcFloor: paint("#a06f33", 0.85), wcGrate: paint("#8d887c", 0.7), wcHole: paint("#3c3429", 0.95),
  wcBlack: paint("#1f1f20", 0.8), wcPanel: paint("#1b1c1e", 0.7), wcRed: paint("#a82530", 0.65), wcReflector: paint("#f2a31c", 0.5), wcTag: paint("#b9b5aa", 0.6),
  wcWheel: paint("#b4582a", 0.7), wcTank: paint("#8a6233", 0.85),
  cBlue: paint("#24508f", 0.6), cRed: paint("#9a2d22", 0.6), cWhite: paint("#ecebe6", 0.5),
  wcTruck: paint("#4b4036", 0.9), wcCast: paint("#6f6050", 0.8), wcSpring: paint("#6e6256", 0.7), wcWheelPlate: paint("#54463b", 0.9),
  wcTread: { color: "#9a9a98", metallic: 0.35, roughness: 0.4 },
  bxCap: paint("#6b5a4a", 0.85), bxUnder: paint("#8c6128", 0.85), bxPipe: paint("#5d4c38", 0.8),
};

/** The side plate's outer face (|z|) at height v: upright over the crease, leaning in below it. */
const faceZ = (v: number): number => W.outer - Math.max(0, (W.crease - v) / (W.crease - W.foot)) * W.lean;
/** An x range on end e. */
const on = (e: number, a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);

/** A convex solid between two outlines of as many points, every face turned outward. */
function solid(m: MeshBuilder, mat: string, a: readonly Vec3[], b: readonly Vec3[]): void {
  const all = [...a, ...b], n = a.length;
  const mid = [0, 1, 2].map((k) => all.reduce((t, p) => t + p[k as 0 | 1 | 2], 0) / all.length);
  const face = (p: readonly Vec3[]): void => {
    const c = [0, 1, 2].map((k) => p.reduce((t, q) => t + q[k as 0 | 1 | 2], 0) / p.length);
    const tris: Vec3[] = [];
    for (let i = 1; i + 1 < p.length; i++) tris.push(p[0]!, p[i]!, p[i + 1]!);
    m.facets(mat, tris, [c[0]! - mid[0]!, c[1]! - mid[1]!, c[2]! - mid[2]!]);
  };
  face(a);
  face(b);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; face([a[i]!, a[j]!, b[j]!, b[i]!]); }
}

/** Triangles in (u, v) cut at the side plate's crease, so a mark folds with the plate. */
function creased(tris: readonly UV[]): UV[] {
  const out: UV[] = [], at = W.crease;
  for (let i = 0; i + 2 < tris.length; i += 3) {
    const t = [tris[i]!, tris[i + 1]!, tris[i + 2]!];
    for (const up of [true, false]) {
      const keep = (p: UV): boolean => (up ? p[1] >= at : p[1] <= at);
      const ring: UV[] = [];
      for (let k = 0; k < 3; k++) {
        const p = t[k]!, q = t[(k + 1) % 3]!;
        if (keep(p)) ring.push(p);
        if ((p[1] - at) * (q[1] - at) < 0) ring.push([p[0] + ((q[0] - p[0]) * (at - p[1])) / (q[1] - p[1]), at]);
      }
      // a triangle standing on the crease leaves only an edge on the other side
      if (ring.length < 3 || ring.every((p) => p[1] === at)) continue;
      for (let k = 1; k + 1 < ring.length; k++) out.push(ring[0]!, ring[k]!, ring[k + 1]!);
    }
  }
  return out;
}

/** A perforated walkway plate: x0 .. x1 by z0 .. z1 on top of y, rows of round holes drawn as diamonds, every second row set half a pitch on. */
function grating(m: MeshBuilder, [x0, x1]: [number, number], [z0, z1]: [number, number], y: number, pitch: number, r: number): void {
  block(m, "wcGrate", x0, x1, y, y + 0.022, z0, z1);
  const nx = Math.floor((x1 - x0 - 0.05) / pitch), nz = Math.floor((z1 - z0 - 0.05) / pitch);
  const ox = (x0 + x1) / 2 - ((nx - 1) * pitch) / 2, oz = (z0 + z1) / 2 - ((nz - 1) * pitch) / 2;
  const pts: Vec3[] = [], h = y + 0.025;
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz - (i % 2); j++) {
      const [x, z] = [ox + i * pitch, oz + j * pitch + ((i % 2) * pitch) / 2];
      pts.push([x - r, h, z], [x, h, z + r], [x + r, h, z], [x - r, h, z], [x + r, h, z], [x, h, z - r]);
    }
  m.facets("wcHole", pts, [0, 1, 0]);
}

/** A flat bar standing on the car's side from y0 to y1, its foot bolted to what stands at |z| = z. */
function post(m: MeshBuilder, x: number, s: number, y0: number, y1: number): void {
  block(m, "wcYellow", x - 0.032, x + 0.032, y0, y1, ...side(s, 1.5, 1.525));
}

// ---------------------------------------------------------------------------
// The well

/** The well floor's cross-bearers (x); the containers' corners rest over the outer two. */
const BEARERS = [-5.95, -3.97, -1.98, 0, 1.98, 3.97, 5.95];

/** The girder on side s: the creased plate with its sloping ends, the top chord, the shelf along its foot, the ribs inside. */
function girder(m: MeshBuilder, s: number): void {
  const t = 0.05;
  const P = (x: number, y: number, d = 0): Vec3 => [x, y, s * (faceZ(y) - d)];
  const skin = (q: ReadonlyArray<readonly [number, number]>): void => solid(m, "wcYellow", q.map(([x, y]) => P(x, y)), q.map(([x, y]) => P(x, y, t)));
  m.scope("plate", () => {
    skin([[-W.plate, W.crease], [W.plate, W.crease], [W.plate, W.top], [-W.plate, W.top]]);
    skin([[-W.plate, W.high], [-W.slopeTop, W.high], [W.slopeTop, W.high], [W.plate, W.high], [W.plate, W.crease], [-W.plate, W.crease]]);
    skin([[-W.slopeFoot, W.foot], [W.slopeFoot, W.foot], [W.slopeTop, W.high], [-W.slopeTop, W.high]]);
    // the doubler at mid-span
    solid(m, "wcYellow", ([[-0.73, 1.02], [0.73, 1.02], [1.0, 1.25], [-1.0, 1.25]] as const).map(([u, v]) => P(u, v, -0.007)), ([[-0.73, 1.02], [0.73, 1.02], [1.0, 1.25], [-1.0, 1.25]] as const).map(([u, v]) => P(u, v, 0.01)));
  });
  m.scope("flanges", () => {
    // the plate's turned-in edge: under the ends, down the slopes
    for (const e of [1, -1]) {
      const edge = (x0: number, y0: number, x1: number, y1: number): void => {
        const q = (x: number, y: number): Vec3[] => [[e * x, y - 0.012, s * (faceZ(y) + 0.008)], [e * x, y - 0.012, s * 1.24], [e * x, y + 0.018, s * 1.24], [e * x, y + 0.018, s * (faceZ(y) + 0.008)]];
        solid(m, "wcYellow", q(x0, y0), q(x1, y1));
      };
      edge(W.slopeTop, W.high, W.plate, W.high);
      edge(W.slopeFoot, W.foot, W.slopeTop, W.high);
      // the plate's end, closing the girder over the truck
      block(m, "wcYellow", ...on(e, W.plate - 0.04, W.plate - 0.002), W.high + 0.02, W.top - 0.002, ...side(s, W.chord + 0.01, 1.43));
    }
    // the top chord
    block(m, "wcYellow", -W.plate, W.plate, W.top - 0.12, W.top, ...side(s, W.chord, W.outer - t));
    // the shelf rolled inward along the foot, which the containers' rails stand over
    const sec: UV[] = [[0.98, 0.27], [1.41, 0.27], [1.41, 0.3], [0.98, 0.3]];
    const shelf = (q: readonly UV[], mat: string): void => solid(m, mat, q.map(([z, y]): Vec3 => [-W.slopeFoot, y, s * z]), q.map(([z, y]): Vec3 => [W.slopeFoot, y, s * z]));
    shelf(sec, "wcFloor");
    shelf([[1.25, 0.3], [1.41, 0.52], [1.41, 0.3]], "wcFloor");
  });
  m.scope("ribs", () => {
    // pairs of ribs from the chord to the shelf, the hinged guides' brackets between them, the pipes along the plate
    for (const x of [-3.97, -1.98, 0, 1.98, 3.97]) {
      for (const d of [-0.16, 0.16]) {
        const q = ([[1.4, 0.5], [1.27, 0.34], [1.35, 0.72], [1.33, W.top - 0.12], [1.455, W.top - 0.12], [1.43, 0.72]] as const);
        for (const k of [[0, 1, 2, 5], [5, 2, 3, 4]]) solid(m, "wcYellow", k.map((i): Vec3 => [x + d - 0.012, q[i]![1], s * q[i]![0]]), k.map((i): Vec3 => [x + d + 0.012, q[i]![1], s * q[i]![0]]));
      }
      block(m, "wcFloor", x - 0.07, x + 0.07, 0.86, W.top - 0.03, ...side(s, 1.27, 1.446));
    }
    for (const y of [0.98, 1.05]) m.rod("wcFloor", [-6.1, y, s * 1.43], [6.1, y, s * 1.43], 0.016, 4, false);
  });
}

/** The well's floor: open between narrow cross-bearers and the flat bars crossed in each bay. */
function wellFloor(m: MeshBuilder): void {
  const zi = 1.1, [y0, y1] = [0.235, 0.27];
  for (const x of BEARERS) {
    const h = Math.abs(x) > 5 ? 0.14 : x === 0 ? 0.11 : 0.055;
    block(m, "wcFloor", x - h, x + h, y0, 0.315, -zi, zi);
    block(m, "wcFloor", x - h - 0.05, x + h + 0.05, y0 - 0.006, y0 + 0.012, -zi, zi);
  }
  for (let i = 0; i + 1 < BEARERS.length; i++) {
    const [xa, xb] = [BEARERS[i]! + 0.05, BEARERS[i + 1]! - 0.05], xc = (xa + xb) / 2;
    for (const k of [-1, 1]) {
      const d = 0.045, lift = k > 0 ? 0 : 0.012;
      const q = (y: number): Vec3[] => [[xa, y, -k * 1.06 - d], [xa, y, -k * 1.06 + d], [xb, y, k * 1.06 + d], [xb, y, k * 1.06 - d]];
      solid(m, "wcFloor", q(y0 + 0.01 + lift), q(y1 + lift));
    }
    block(m, "wcFloor", xc - 0.13, xc + 0.13, y0 + 0.004, y1 + 0.02, -0.11, 0.11);
  }
  // the pedestals under the 40 ft corners and the two 20 ft boxes' inner ones, their locating cones
  for (const sd of [-1, 1]) {
    const z = sd * (CONTAINER.half - 0.08);
    for (const e of [1, -1]) {
      const x = e * (CONTAINER.len / 2 - 0.09);
      block(m, "wcYellow", x - 0.15, x + 0.15, 0.302, W.deck - 0.005, z - 0.13, z + 0.1);
      m.prism("wcBlack", ngon(4, 0.05, Math.PI / 4, x, z), W.deck - 0.005, W.deck + 0.06);
    }
    block(m, "wcYellow", -0.24, 0.24, 0.302, W.deck - 0.005, z - 0.13, z + 0.1);
  }
}

// ---------------------------------------------------------------------------
// The ends

/** The structure between the girders on end e: the well's end wall, the box over the truck, bolster and draft sill, the end platform. */
function endFrame(m: MeshBuilder, e: number): void {
  const B = (mat: string, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, ...on(e, x0, x1), y0, y1, z0, z1);
  m.scope("box", () => {
    B("wcYellow", W.wall, W.lip1, 0.92, 1.235, -1.299, 1.299);
    // the end wall's two legs beside the opening, their webs slanting back to the wheels
    for (const s of [-1, 1]) {
      B("wcYellow", W.wall, W.wall + 0.04, 0.24, 0.92, ...side(s, 0.34, 0.98));
      B("wcYellow", W.wall - 0.06, W.wall + 0.05, 0.24, 0.33, ...side(s, 0.1, 1.24));
      solid(m, "wcYellow", ([[W.wall, 0.33], [W.wall, 0.92], [W.wall - 0.1, 0.92]] as const).map(([x, y]): Vec3 => [e * x, y, s * 0.99]), ([[W.wall, 0.33], [W.wall, 0.92], [W.wall - 0.1, 0.92]] as const).map(([x, y]): Vec3 => [e * x, y, s * 1.02]));
    }
  });
  m.scope("sills", () => {
    // the bolster over the truck's centre plate and side bearings, the draft sill, the cross-member, the end platform's beam
    B("bxUnder", W.lip1, W.cross1, 0.83, 1.2, -1.44, 1.44);
    B("bxUnder", W.cross1, W.end - 0.06, 0.7, 1.05, -0.25, 0.25);
    B("bxUnder", 8.2, 8.46, 0.94, 1.03, -1.42, 1.42);
    B("wcYellow", W.inner - 0.03, W.end, W.beam, W.platform, 1.38, 1.499);
    B("wcYellow", W.inner - 0.03, W.end, W.beam, W.platform, -1.499, -1.38);
    B("wcYellow", W.end - 0.07, W.end, W.beam, W.platform - 0.002, -1.38, 1.38);
    B("bxUnder", W.inner - 0.03, W.inner + 0.03, 0.95, W.platform - 0.002, -1.38, 1.38);
    B("bxUnder", W.end, W.end + 0.035, 0.7, 1.06, -0.24, 0.24);
  });
  m.scope("walkways", () => {
    // across the car behind the raised walkways, on its legs; the treads at the sides; the low platform at the end
    grating(m, on(e, W.lip1 + 0.005, W.cross1), [-W.flare, W.flare], W.walk - 0.02, 0.125, 0.036);
    for (const z of [-1.44, -0.5, 0.5, 1.44]) for (const x of [W.lip1 + 0.06, W.cross1 - 0.06]) B("wcYellow", x - 0.025, x + 0.025, 1.19, W.walk - 0.02, z - 0.03, z + 0.03);
    for (const s of [-1, 1]) {
      grating(m, on(e, W.cross1 + 0.02, W.inner - 0.06), side(s, 1.0, W.outer + 0.006), W.walk - 0.035, 0.125, 0.036);
      B("wcYellow", W.cross1 + 0.02, W.inner + 0.03, W.walk - 0.075, W.walk - 0.035, ...side(s, 1.47, W.outer));
      for (const x of [8.33, 8.72]) B("wcYellow", x - 0.025, x + 0.025, 1.0, W.walk - 0.035, ...side(s, 1.02, 1.07));
    }
    grating(m, on(e, W.inner - 0.04, W.end + 0.03), [-W.outer - 0.008, W.outer + 0.008], W.platform, 0.125, 0.036);
  });
}

/** Along side s on end e: the raised walkway flaring out over the well's end, the strut to the platform, the posts, rail and step, the lug. */
function endSide(m: MeshBuilder, e: number, s: number): void {
  m.scope("raised walkway", () => {
    const sec: UV[] = [[W.chord, W.top], [W.outer, W.top], [W.flare - 0.008, W.walk - 0.02], [W.chord, W.walk - 0.02]];
    solid(m, "wcYellow", sec.map(([z, y]): Vec3 => [e * W.lip0, y, s * z]), sec.map(([z, y]): Vec3 => [e * W.lip1, y, s * z]));
    grating(m, on(e, W.lip0, W.lip1), side(s, W.chord - 0.01, W.flare), W.walk - 0.02, 0.09, 0.026);
  });
  m.scope("strut", () => {
    block(m, "wcYellow", ...on(e, W.plate, W.inner - 0.03), 1.03, 1.15, ...side(s, 1.43, 1.49));
    // the brake pipe looping under it
    const loop: Vec3[] = ([[8.13, 0.98], [8.25, 0.9], [8.5, 0.89], [8.68, 0.95], [8.82, 0.98]] as const).map(([x, y]): Vec3 => [e * x, y, s * 1.44]);
    for (let i = 0; i + 1 < loop.length; i++) m.rod("wcYellow", loop[i]!, loop[i + 1]!, 0.019, 5);
    // the lifting lug on the plate's end, its eye
    const lug: UV[] = [[7.99, W.top], [8.145, W.top], [8.145, 1.42], [8.11, 1.465], [8.03, 1.465], [7.99, 1.42]];
    const q = e > 0 ? lug : [...lug].reverse();
    m.sweep("wcYellow", "z", q.map(([x, y]): [number, number] => [e * x, y]), side(s, 1.47, 1.5)[0], q.map(([x, y]): [number, number] => [e * x, y]), side(s, 1.47, 1.5)[1]);
  });
  m.scope("posts and step", () => {
    const [xa, xb] = [e * W.inner, e * W.post];
    post(m, xa, s, 0.6, e > 0 ? 1.8 : W.walk + 0.01);
    post(m, xb, s, 0.6, 1.94);
    // the rail between them, the step hung under the platform, a tread on it
    m.rod("wcYellow", [xa, 1.425, s * 1.512], [xb, 1.425, s * 1.512], 0.0115, 5, false);
    m.rod("wcYellow", [xa, 0.615, s * 1.512], [xb, 0.615, s * 1.512], 0.0115, 5, false);
    // the grab iron standing off the corner post's inner side
    const z = s * 1.44, x = xb;
    for (const [p, q] of [[[x, 1.3, z], [x, 1.86, z]], [[x, 1.3, z], [x, 1.3, s * 1.5]], [[x, 1.86, z], [x, 1.86, s * 1.5]]] as const) m.rod("wcYellow", [...p], [...q], 0.011, 5);
    // the grab iron across the end
    const xe = e * (W.end + 0.07);
    for (const [p, q] of [[[xe, 1.05, s * 0.72], [xe, 1.05, s * 1.3]], [[xe, 1.05, s * 0.72], [e * W.end, 1.05, s * 0.72]], [[xe, 1.05, s * 1.3], [e * W.end, 1.05, s * 1.3]]] as const) m.rod("wcYellow", [...p], [...q], 0.012, 5);
  });
  m.scope("access plate", () => {
    // the framed plate at the girder's end, its little door with the keyhole
    const plate = (x0: number, x1: number, y0: number, y1: number, d0: number, d1: number, mat = "wcYellow"): void => block(m, mat, ...on(e, x0, x1), y0, y1, ...side(s, W.outer - 0.01 + d0, W.outer + d1));
    plate(7.49, 7.51, 0.94, 1.235, 0, 0.012);
    plate(8.09, 8.11, 0.94, 1.235, 0, 0.012);
    plate(7.51, 8.09, 1.215, 1.235, 0, 0.012);
    plate(7.51, 8.09, 0.94, 0.96, 0, 0.012);
    plate(7.84, 8.05, 1.0, 1.14, 0, 0.018);
    plate(7.93, 7.96, 1.05, 1.08, 0.02, 0.022, "wcBlack");
  });
}

/** The brake gear standing between the walkways: the reservoir and the control valve, and the hand brake on the B end; the A end's brace. */
function brakes(m: MeshBuilder, e: number): void {
  const X = (d: number): number => e * d;
  if (e > 0) {
    block(m, "bxUnder", 8.0, 8.78, 1.05, 1.1, -0.16, 0.16);
    for (const s of [-1, 1]) m.rod("bxPipe", [8.02, 1.16, s * 0.3], [9.1, 0.98, s * 0.9], 0.022, 6);
    return;
  }
  m.scope("reservoir", () => {
    const R = (r: number): Array<[number, number]> => ngon(14, r, 0, X(8.33), 1.225);
    m.sweep("wcTank", "z", R(0.19), -0.72, R(0.19), 0.3, false);
    m.sweep("wcTank", "z", R(0.1), -0.8, R(0.19), -0.72);
    m.sweep("wcTank", "z", R(0.19), 0.3, R(0.1), 0.38);
    m.tube("bxUnder", "z", X(8.33), 1.225, 0.2, 0.185, -0.24, -0.18, 14);
    for (const z of [-0.5, 0.1]) block(m, "bxUnder", ...on(e, 8.2, 8.46), 1.03, 1.12, z - 0.03, z + 0.03);
  });
  m.scope("control valve", () => {
    block(m, "wcTank", ...on(e, 8.2, 8.46), 1.03, 1.33, 0.56, 0.84);
    block(m, "bxPipe", ...on(e, 8.46, 8.56), 1.1, 1.27, 0.6, 0.8);
    for (const [y, z] of [[1.2, 0.62], [1.12, 0.78]] as const) { m.rod("bxPipe", [X(8.5), y, z], [X(8.7), y - 0.06, z - 0.15], 0.016, 5); m.rod("bxPipe", [X(8.7), y - 0.06, z - 0.15], [X(9.1), 0.98, z - 0.35], 0.016, 5); }
    m.rod("bxPipe", [X(8.33), 1.27, 0.36], [X(8.33), 1.27, 0.58], 0.016, 5);
  });
  m.scope("hand brake", () => {
    const z = -0.95, y = 1.77, [xa, xb] = [9.4, 9.425];
    for (const d of [-0.11, 0.11]) block(m, "wcYellow", ...on(e, W.end - 0.05, W.end + 0.005), W.platform + 0.02, 1.95, z + d - 0.025, z + d + 0.025);
    block(m, "wcYellow", ...on(e, W.end + 0.005, W.end + 0.1), 1.53, 1.95, z - 0.15, z + 0.15);
    m.rod("wcWheel", [X(W.end + 0.1), y, z], [X(xb + 0.01), y, z], 0.045, 8);
    m.tube("wcWheel", "x", z, y, 0.27, 0.235, ...on(e, xa, xb), 16);
    for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; m.rod("wcWheel", [X(xa + 0.012), y + Math.sin(a) * 0.03, z + Math.cos(a) * 0.03], [X(xa + 0.012), y + Math.sin(a) * 0.245, z + Math.cos(a) * 0.245], 0.014, 5); }
    // the chain down from the housing to the bell crank
    m.rod("bxPipe", [X(W.end + 0.055), 1.53, z + 0.06], [X(W.end + 0.055), 1.0, z + 0.14], 0.013, 5);
  });
}

// ---------------------------------------------------------------------------
// The lettering, both sides alike (u from the viewer's left)

interface Mark { mat: string; tris: UV[]; layer?: number }

/** Rows of a stencil too small to read on the photographs, as dashes w wide in total. */
const lines = (u: number, v: number, w: number, n: number): UV[] => {
  const out: UV[] = [];
  for (let i = 0; i < n; i++) for (const [a, b] of [[0, 0.3], [0.36, 0.58], [0.64, i % 2 ? 0.86 : 1]] as const) out.push(...rectUV(u + a * w, u + b * w, v - i * 0.045, v - i * 0.045 + 0.022));
  return out;
};

/** TTX's mark, the letters red: two T and a broad X; `chevrons` the pair of dark lines folded across the X. */
function ttx(u0: number, v0: number, h: number): { letters: UV[]; chevrons: UV[] } {
  const w = 0.43, st = h * 0.25, x = u0 + 2 * w + 0.03, [xw, k, mid] = [0.47, 0.16, v0 + h / 2];
  const T = (u: number): UV[] => [...rectUV(u, u + w, v0 + h - st, v0 + h), ...rectUV(u + w / 2 - st * 0.55, u + w / 2 + st * 0.55, v0, v0 + h - st)];
  const q = (a: UV, b: UV, c: UV, d: UV): UV[] => [a, b, c, a, c, d];
  const fold = (u: number): UV[] => {
    const t = 0.016;
    return [...q([u, v0 + h], [u + t, v0 + h], [u + 0.155 + t, mid], [u + 0.155, mid]), ...q([u + 0.155, mid], [u + 0.155 + t, mid], [u + t, v0], [u, v0])];
  };
  return {
    letters: [
      ...T(u0), ...T(u0 + w + 0.015),
      ...q([x, v0 + h], [x + k, v0 + h], [x + xw, v0], [x + xw - k, v0]), ...q([x, v0], [x + k, v0], [x + xw, v0 + h], [x + xw - k, v0 + h]),
    ],
    chevrons: [...fold(x + 0.095), ...fold(x + 0.15)],
  };
}

function marks(): Mark[] {
  const frame = (u0: number, u1: number, v0: number, v1: number, t: number): UV[] => [...rectUV(u0, u1, v0, v0 + t), ...rectUV(u0, u1, v1 - t, v1), ...rectUV(u0, u0 + t, v0 + t, v1 - t), ...rectUV(u1 - t, u1, v0 + t, v1 - t)];
  const reflect = (u0: number, u1: number): UV[] => rectUV(u0, u1, 1.125, 1.235);
  const logo = ttx(2.34, 0.63, 0.42);
  return [
    // the black panel holding "DTTX" and "455501", the well's size
    { mat: "wcPanel", tris: rectUV(-5.1, -2.52, 0.865, 1.1) },
    { mat: "cWhite", layer: 1, tris: [...wcText("DTTX", -4.71, 0.907, 0.155, 0.145, 0.035, 0.036, 0.2), ...wcText("455501", -3.33, 0.907, 0.155, 0.118, 0.032, 0.034, 0.2)] },
    { mat: "wcBlack", tris: wcBold("40", -6.155, 0.53, 0.4, 0.22, 0.05, 0.085) },
    { mat: "wcRed", tris: logo.letters },
    { mat: "wcBlack", layer: 1, tris: logo.chevrons },
    { mat: "wcBlack", tris: [
      ...wcText("FORWARD THINKING", 3.2, 0.535, 0.052, 0.046, 0.018, 0.011),
      ...wcText("FOR 20 FT CONTAINERS", -4.1, 1.175, 0.055, 0.032, 0.0125, 0.01), ...lines(-5.53, 1.19, 0.94, 1),
      ...wcText("LD LMT 164300", 0.68, 0.925, 0.085, 0.033, 0.014, 0.012), ...lines(-0.16, 0.945, 0.4, 1),
      ...wcText("GWFIQF", 5.48, 0.82, 0.075, 0.045, 0.016, 0.013), ...wcText("L 91 5", 5.48, 0.93, 0.06, 0.04, 0.016, 0.01),
      ...frame(-1.33, -1.06, 0.915, 1.17, 0.012), ...rectUV(-1.27, -1.12, 1.1, 1.115), ...rectUV(-1.24, -1.15, 0.97, 1.0),
      ...lines(-7.2, 1.06, 0.5, 3), ...lines(6.86, 1.06, 0.5, 3), ...lines(1.5, 1.2, 0.3, 2), ...lines(4.35, 1.17, 0.5, 1), ...lines(3.3, 1.19, 0.3, 2), ...lines(-5.2, 0.34, 0.24, 2), ...lines(-5.05, 0.74, 0.55, 3), ...lines(4.35, 0.56, 0.45, 2),
    ] },
    // the consolidated stencil: two black fields over a third in a white frame
    { mat: "cWhite", tris: [...rectUV(5.98, 6.47, 0.6, 0.875), ...rectUV(-6.32, -6.27, 1.09, 1.235), ...rectUV(6.27, 6.32, 1.09, 1.235), ...rectUV(7.62, 7.78, 0.975, 1.16), ...rectUV(-7.78, -7.62, 0.975, 1.16), ...lines(6.02, 0.37, 0.3, 1)] },
    { mat: "wcPanel", layer: 1, tris: [...rectUV(6.0, 6.215, 0.69, 0.855), ...rectUV(6.235, 6.45, 0.69, 0.855), ...rectUV(6.0, 6.45, 0.62, 0.67)] },
    { mat: "cWhite", layer: 2, tris: [...[0, 1, 2].flatMap((i) => [...rectUV(6.03, 6.18, 0.815 - i * 0.045, 0.83 - i * 0.045), ...rectUV(6.27, 6.4, 0.815 - i * 0.045, 0.83 - i * 0.045)]), ...rectUV(6.03, 6.4, 0.64, 0.65)] },
    // the yellow reflectors along the top, the longest at the ends
    { mat: "wcReflector", tris: [[-7.33, -6.4], [-3.5, -2.9], [-1.1, -1.01], [1.84, 2.29], [3.74, 4.19], [6.5, 7.43]].flatMap(([a, b]) => reflect(a!, b!)) },
  ];
}

/** The side's lettering and the two bolted tags (the radio tag, its long bracket). */
function lettering(m: MeshBuilder, s: number): void {
  for (const k of marks()) m.facets(k.mat, creased(k.tris).map(([u, v]): Vec3 => [s * u, v, s * (faceZ(v) + 0.003 * (1 + (k.layer ?? 0)))]), [0, 0, s]);
  const tag = (u0: number, u1: number, v0: number, v1: number): void => {
    const q = (d: number): Vec3[] => ([[u0, v0], [u1, v0], [u1, v1], [u0, v1]] as const).map(([u, v]): Vec3 => [s * u, v, s * (faceZ(v) + d)]);
    solid(m, "wcTag", q(0.022), q(-0.01));
  };
  tag(4.83, 5.07, 0.685, 0.745);
  tag(6.56, 6.84, 0.93, 0.975);
  for (const u of [6.5, 6.9]) block(m, "wcYellow", s * u - 0.02, s * u + 0.02, 0.93, 0.975, ...side(s, 1.49, 1.53));
}

// ---------------------------------------------------------------------------

export function wellCar(): MeshBuilder {
  const m = new MeshBuilder(PALETTE);
  m.scope("car", () => {
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right side" : "left side", () => {
        girder(m, s);
        m.scope("lettering", () => lettering(m, s));
      });
    m.scope("floor", () => wellFloor(m));
    for (const e of [1, -1])
      m.scope(e > 0 ? "front end" : "rear end", () => {
        endFrame(m, e);
        for (const s of [-1, 1]) endSide(m, e, s);
        brakes(m, e);
      });
  });
  // the load (docs/models/loads.md): two containers stacked in the well, a hidden load part on its deck
  // stepped: the lower box first, the upper one (on its inter-box connectors) at more than half full
  loadPart(m, CONTAINER_COMMODITIES, [0, W.deck, 0], (step) =>
    m.scope("containers", () => {
      step(0, () => m.scope("lower", () => container(m, W.deck, "cBlue", "RIXU", "RIXU 401235 0")));
      step(1, () => m.scope("upper", () => {
        wcIbcs(m, W.deck + CONTAINER.h);
        container(m, W.deck + CONTAINER.h + IBC, "cRed", "RIXU", "RIXU 512870 3");
      }));
    }),
  { steps: 2 });
  m.scope("trucks", () => {
    m.scope("front truck", () => m.bogie(() => wellTruck(m, W.centre)));
    m.scope("rear truck", () => m.bogie(() => wellTruck(m, -W.centre)));
  });
  for (const e of [1, -1]) m.scope(e > 0 ? "front coupler" : "rear coupler", () => boxcarCoupler(m, e, W.end, WELL_LENGTH / 2, COUPLER_Y));
  return m;
}

export function wellCarLod(): MeshBuilder {
  const boxes: Array<[number, string]> = [[W.deck, "cBlue"], [W.deck + CONTAINER.h + IBC, "cRed"]];
  const half = CONTAINER.len / 2;
  const parts: LodPart[] = [
    { draw: (m) => m.scope("girders", () => {
      // the plates over the trucks, the deep middle with its sloping ends, the open well seen from above
      lodRoofBox(m, "wcYellow", -W.plate, W.plate, W.outer, W.outer, W.high, W.top);
      lodSideBox(m, "wcYellow", [[-W.slopeFoot, W.foot], [W.slopeFoot, W.foot], [W.slopeTop, W.high], [-W.slopeTop, W.high]], -W.outer, W.outer);
      lodPolygon(m, "wcHole", [[-6.1, W.top + 0.012, -1.28], [6.1, W.top + 0.012, -1.28], [6.1, W.top + 0.012, 1.28], [-6.1, W.top + 0.012, 1.28]], [0, 1, 0]);
    }) },
    { draw: (m) => m.scope("ends", () => {
      for (const e of [1, -1]) {
        // the raised walkways and the low platform beyond the plates
        const [a, b] = on(e, W.lip0 + 0.1, W.cross1);
        lodRoofBox(m, "wcGrate", a, b, W.outer, W.flare, W.top, W.walk);
        const x = on(e, W.plate, W.end);
        for (const s of [1, -1]) lodPolygon(m, "wcYellow", [[x[0], W.beam, s * W.outer], [x[1], W.beam, s * W.outer], [x[1], W.platform, s * W.outer], [x[0], W.platform, s * W.outer]], [0, 0, s]);
        lodPolygon(m, "wcGrate", [[x[0], W.platform, -W.outer], [x[1], W.platform, -W.outer], [x[1], W.platform, W.outer], [x[0], W.platform, W.outer]], [0, 1, 0]);
        lodPolygon(m, "wcYellow", [[e * W.end, W.beam, -W.outer], [e * W.end, W.beam, W.outer], [e * W.end, W.platform, W.outer], [e * W.end, W.platform, -W.outer]], [e, 0, 0]);
      }
    }) },
    { draw: (m) => m.scope("running gear", () => { for (const e of [1, -1]) lodBogie(m, e * W.centre, 1.28, W.beam, 1.12, "wcTruck"); }) },
    // the two containers, one hidden load part stepped as the full model's, a box a step (docs/models/loads.md)
    { draw: (m) => loadPart(m, CONTAINER_COMMODITIES, [0, W.deck, 0], (step) => m.scope("containers", () => boxes.forEach(([y0, mat], i) => step(i, () => lodRoofBox(m, mat, -half, half, CONTAINER.half, CONTAINER.half, Math.max(y0, W.top - 0.1), y0 + CONTAINER.h)))), { steps: 2 }) },
    // the number's black panel and the red TTX mark
    ...([["wcPanel", -5.1, -2.52, 0.865, 1.1], ["wcRed", 2.34, 3.66, 0.63, 1.05]] as const).map(([mat, u0, u1, v0, v1], i): LodPart => ({
      optional: 2 - i,
      draw: (m) => m.scope("lettering", () => { for (const s of [1, -1]) lodPolygon(m, mat, [[s * u0, v0, s * (W.outer + 0.012)], [s * u1, v0, s * (W.outer + 0.012)], [s * u1, v1, s * (W.outer + 0.012)], [s * u0, v1, s * (W.outer + 0.012)]], [0, 0, s]); }),
    })),
  ];
  return fitParts(PALETTE, parts, 100);
}
