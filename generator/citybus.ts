// The Karosa-Renault Citybus 12M and 18M, the Prague-built Renault Agora
// (docs/models/recognisable-buses.md): a deep bowed windscreen under a black destination hood that
// stands proud of it like a cube, clear lamps set in a red bumper of three parts with black corner
// bars, a black glass band under a white roof rail, a tail of white corner modules with louvres, a
// curved rear window in the roof's edge and a lamp band across the corners. Measured on the
// photographs in assets/karosa-renault-citybus-12m/ and -18m/. Heights are metres above the road,
// u metres from the nose, d metres back from an end's tip, lat metres off the centre line.
// The side's helpers also serve its successor, the Citelis (irisbusCitelis.ts), and the whole body the
// Skoda 24Tr trolleybus (skoda24tr.ts), which draws its own marks through `Citybus.own`.

import type { MeshBuilder, Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { CabNose, Pt } from "./cabNose.ts";
import type { PaneStyle } from "./busAssembly.ts";
import type { CityCtx, CitySpec } from "./cityBuses.ts";
import { drawBusFace, joinAt, stalkMirrors, type BusFace } from "./busFace.ts";
import { sideSlab } from "./busKit.ts";
import { disc, letter, patch, rounded, toU, wipers } from "./facePatch.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block } from "./vehicleParts.ts";

// --- on an end's skin ------------------------------------------------------------------

export const rectangle = (w: number, h: number): Pt[] => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];

/** A straight-sided panel on the skin over lat0..lat1, y0..y1 (within the face and its corner arcs). */
export function panel(m: MeshBuilder, n: CabNose, mat: string, lat0: number, lat1: number, y0: number, y1: number, proud: number): void {
  patch(m, n, mat, toU(n, [[lat0, y0], [lat1, y0], [lat1, y1], [lat0, y1]]), proud);
}

/** A bar along the skin through the columns `us`, its profile [y, proud] from the foot up, both ends of it inside the skin; its ends closed. */
export function bar(m: MeshBuilder, n: CabNose, mat: string, us: readonly number[], profile: readonly Pt[]): void {
  const ym = (profile[0]![0] + profile[profile.length - 1]![0]) / 2;
  const at = (u: number, [y, proud]: Pt): Vec3 => {
    const [p, q] = [n.at(u, y).p, n.normal(u, ym)];
    const k = proud / Math.hypot(q[0], q[2]);
    return [p[0] + q[0] * k, y, p[2] + q[2] * k];
  };
  for (let i = 0; i + 1 < us.length; i++) for (let j = 0; j + 1 < profile.length; j++) {
    const [p, r] = [profile[j]!, profile[j + 1]!];
    const [a, b, c, d] = [at(us[i]!, p), at(us[i + 1]!, p), at(us[i + 1]!, r), at(us[i]!, r)];
    const out = n.normal((us[i]! + us[i + 1]!) / 2, ym);
    const [dy, dp] = [r[0] - p[0], r[1] - p[1]];
    m.facets(mat, [a, b, c, a, c, d], [out[0] * dy, -dp, out[2] * dy]);
  }
  for (const [i, j] of [[0, 1], [us.length - 1, us.length - 2]] as const) {
    const ring = profile.map((p) => at(us[i]!, p));
    const [a, b] = [n.at(us[i]!, ym).p, n.at(us[j]!, ym).p];
    m.facets(mat, ring.slice(1, -1).flatMap((p, k) => [ring[0]!, p, ring[k + 2]!]), [a[0] - b[0], 0, a[2] - b[2]]);
  }
}

// --- along the sides -------------------------------------------------------------------

export type Runs = ReadonlyArray<readonly [number, number]>;

/** What the side's helpers need of a bus: metres from the nose throughout. */
export interface SideBus { length: number; doors: Runs; axles: readonly number[]; bodies: Runs }

/** A slab on side `sd` (+1 right) over u0..u1, y0..y1. */
export const onSide = (c: CityCtx, group: string, mat: string, sd: number, u0: number, u1: number, y0: number, y1: number, proud: number): void =>
  c.d.fit(group, c.x((u0 + u1) / 2), () => sideSlab(c.m(), mat, c.frame, sd, c.x(u1), c.x(u0), y0, y1, proud));

/** The pieces of u0..u1 on side `sd` clear of the joint and, below their heads, the doorways and the wheel arches. */
export function clearRuns(b: SideBus, sd: number, u0: number, u1: number, y0: number, doorTop: number): Array<[number, number]> {
  const cuts: Array<[number, number]> = [];
  if (sd > 0 && y0 < doorTop + 0.05) for (const [p, q] of b.doors) cuts.push([p - 0.02, q + 0.02]);
  if (y0 < 1.1) for (const a of b.axles) cuts.push([a - 0.67, a + 0.67]);
  for (let i = 0; i + 1 < b.bodies.length; i++) cuts.push([b.bodies[i]![1] - 0.03, b.bodies[i + 1]![0] + 0.03]);
  cuts.sort((p, q) => p[0] - q[0]);
  const out: Array<[number, number]> = [];
  let at = u0;
  for (const [p, q] of cuts) {
    if (Math.min(p, u1) - at > 0.08) out.push([at, Math.min(p, u1)]);
    at = Math.max(at, q);
  }
  if (u1 - at > 0.08) out.push([at, u1]);
  return out;
}

/** A rounded hood on the roof through `stations` [u, half width, top], front first, its foot at y `foot`; noted for the distant model over u `lod`. */
export function roofHood(c: CityCtx, group: string, mat: string, foot: number, stations: ReadonlyArray<readonly [number, number, number]>, lod: readonly [number, number]): void {
  const [half, top] = [Math.max(...stations.map((s) => s[1])), Math.max(...stations.map((s) => s[2]))];
  c.d.roofItem(c.x(lod[1]), c.x(lod[0]), -half, half, foot, top, mat);
  const ring = ([, h, y]: readonly [number, number, number]): Ring => {
    const r = Math.min(0.13, (y - foot) * 0.8);
    const corner = (k: number): Ring => [0, 1, 2].map((i): [number, number] => { const a = ((k + i / 2) * Math.PI) / 2; return [(k ? -1 : 1) * (h - r * 1.6) + 1.6 * r * Math.cos(a), y - r + r * Math.sin(a)]; });
    return [[-h, foot], [h, foot], ...corner(0), ...corner(1)];
  };
  c.d.fit(group, c.x((stations[0]![0] + stations[stations.length - 1]![0]) / 2), () => {
    // one closed solid: the rings between the stations, a cap at each end
    const m = c.m();
    const rings = stations.map((s) => ring(s).map(([z, y]): Vec3 => [c.x(s[0]), y, z]));
    const k = rings[0]!.length;
    for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < k; j++) {
      const [p, q, r, s] = [rings[i]![j]!, rings[i]![(j + 1) % k]!, rings[i + 1]![(j + 1) % k]!, rings[i + 1]![j]!];
      const [e, f] = [[q[0] - p[0], q[1] - p[1], q[2] - p[2]], [s[0] - p[0], s[1] - p[1], s[2] - p[2]]] as const;
      const w: Vec3 = [e[1]! * f[2]! - e[2]! * f[1]!, e[2]! * f[0]! - e[0]! * f[2]!, e[0]! * f[1]! - e[1]! * f[0]!];
      const flip = j === 0 ? w[1] > 0 : w[1] * (p[1] - foot) + w[2] * (p[2] + q[2]) < 0;
      m.facets(mat, [p, q, r, p, r, s], flip ? [-w[0], -w[1], -w[2]] : w);
    }
    for (const [i, x] of [[0, 1], [rings.length - 1, -1]] as const) m.facets(mat, rings[i]!.slice(1, -1).flatMap((p, j) => [rings[i]![0]!, p, rings[i]![j + 2]!]), [x, 0, 0]);
  });
}

// --- the ends --------------------------------------------------------------------------

export const FLOOR = 0.28;
export const RED = 0.84;
export const SILL = 1.26;
export const BAND = 2.76;
export const EAVE = 2.8;
export const ROOF = 2.924;

/** What tells the two apart: the 12M as Renault-badged No. 3223, the 18M as Irisbus No. 6519. */
export interface Citybus { long: boolean; route: string; number: string; plate: string; own?: CitybusDress }

/** What another vehicle on this body draws in place of the bus's operator marks, maker's names, badge, plates and side display. */
export interface CitybusDress {
  front: (m: MeshBuilder, n: CabNose) => void;
  rear: (m: MeshBuilder, n: CabNose) => void;
  side: (c: CityCtx, sd: number) => void;
}

/** The operator's red mark: two hollow leaves on a ring broken beside them. The pieces of its upper half, [paint, outline], each over the last. */
const HALF_MARK: ReadonlyArray<readonly [string, Pt[]]> = [
  ["body", [[0.045, 0.06], [0.062, 0.055], [0.088, 0.125], [0.05, 0.125]]], ["body", [[-0.14, -0.03], [-0.075, -0.03], [-0.075, -0.005], [-0.14, -0.005]]],
  ["red", [[-0.13, -0.008], [-0.05, -0.008], [0.015, 0.03], [0.05, 0.115], [-0.02, 0.112], [-0.08, 0.075], [-0.13, 0.022]]], ["body", [[-0.058, 0.033], [-0.012, 0.043], [0.02, 0.09], [-0.03, 0.08]]],
];
const MARK: ReadonlyArray<readonly [string, Pt[]]> = [
  ["red", disc(0.115, 14)], ["body", disc(0.082, 12)],
  ...HALF_MARK.flatMap(([mat, pts]): Array<readonly [string, Pt[]]> => [[mat, pts], [mat, pts.map(([a, y]): Pt => [-a, -y])]]),
];

function frontFittings(m: MeshBuilder, n: CabNose, v: Citybus): void {
  m.scope("windscreen", () => patch(m, n, "glass", rounded([-1.76, 1.76], [1.3, 2.4], 0.13, 0.09), 0.005));
  // the black sill under the screen dips between the wipers
  m.scope("screen sill", () => {
    patch(m, n, "band", toU(n, [[-0.84, 1.135], [0.84, 1.135], [0.92, 1.25], [-0.92, 1.25]]), 0.006);
    for (let i = 0; i < (v.own ? 1 : 3); i++) panel(m, n, "grille", -0.76, 0.76, 1.152 + i * 0.028, 1.166 + i * 0.028, 0.012);
  });
  m.scope("destination hood", () => {
    patch(m, n, "frame", rounded(toU(n, [[-1.06, 0], [1.06, 0]]).map(([u]) => u) as [number, number], [2.5, 2.835], 0.06, 0.05, 2), 0.006);
    panel(m, n, "sign", -0.95, 0.95, 2.545, 2.79, 0.011);
    letter(m, n, "signText", v.route, 0, 2.6, 0.135, 0.014);
  });
  if (!v.own) m.scope("mark", () => MARK.forEach(([mat, pts], i) => n.plate(mat, -0.04, 0.995, pts, 0.006 + (i >> 1) * 0.003 + (i ? 0 : -0.002), 0.02)));
  m.scope("wheelchair sign", () => {
    const figure = v.own ? "white" : "body";
    panel(m, n, "signBlue", -0.93, -0.77, 0.94, 1.1, 0.006);
    // the figure in its wheelchair
    n.plate(figure, -0.86, 0.995, disc(0.043, 10), 0.01, 0.01);
    n.plate("signBlue", -0.857, 0.998, disc(0.029, 8), 0.014, 0.01);
    n.plate(figure, -0.868, 1.045, [[-0.008, -0.045], [0.052, -0.045], [0.052, -0.033], [0.008, -0.033], [0.008, 0.02], [-0.008, 0.02]], 0.018, 0.01);
    n.plate(figure, -0.868, 1.078, disc(0.013, 6), 0.012, 0.01);
  });
  if (!v.long && !v.own) m.scope("maker's name", () => letter(m, n, "nameGrey", "KAROSA", 0.6, 0.905, 0.06, 0.006));
  if (!v.own) m.scope("number", () => letter(m, n, "body", v.number, 0.5, 0.7, 0.085, 0.022));
  // the bumper's middle part, standing a little proud between its two corners
  m.scope("bumper", () => {
    patch(m, n, "red", toU(n, [[-0.6, 0.31], [0.6, 0.31], [0.665, 0.55], [0.7, 0.825], [-0.7, 0.825], [-0.665, 0.55]]), 0.016);
    for (const s of [-1, 1]) patch(m, n, "redDark", toU(n, s > 0 ? [[0.6, 0.3], [0.615, 0.3], [0.716, 0.835], [0.7, 0.835]] : [[-0.615, 0.3], [-0.6, 0.3], [-0.7, 0.835], [-0.716, 0.835]]), 0.006);
  });
  if (!v.own) m.scope("badge", () => {
    if (v.long) {
      n.plate("chrome", 0, 0.735, disc(0.07, 14), 0.032, 0.03);
      n.plate("red", 0.008, 0.733, disc(0.044, 10), 0.037, 0.02);
      n.plate("chrome", 0.03, 0.75, [[-0.02, -0.012], [0.035, -0.012], [0.035, 0.014], [-0.02, 0.014]], 0.041, 0.02);
    } else {
      n.plate("chrome", 0, 0.73, [[0, -0.09], [0.066, 0], [0, 0.09], [-0.066, 0]], 0.032, 0.03);
      n.plate("red", 0, 0.73, [[0, -0.043], [0.03, 0], [0, 0.043], [-0.03, 0]], 0.037, 0.02);
    }
  });
  if (!v.own) m.scope("plate", () => {
    n.plate("frame", 0, 0.47, rectangle(0.55, 0.14), 0.03, 0.04);
    n.plate(v.plate, 0, 0.47, rectangle(0.52, 0.11), 0.037, 0.02);
  });
  for (const s of [-1, 1]) m.scope(s > 0 ? "left" : "right", () => {
    const side = (a: number, b: number): [number, number] => (s > 0 ? [a, b] : [-b, -a]);
    m.scope("lamps", () => {
      const at = (mat: string, a: number, b: number, y0: number, y1: number, proud: number): void => {
        const [p, q] = side(a, b);
        patch(m, n, mat, rounded([n.uAt(p, 0.73), n.uAt(q, 0.73)], [y0, y1], 0.04, 0.02, 1), proud);
      };
      at("frame", 0.765, 1.225, 0.645, 0.81, 0.005);
      at("lampHead", 0.785, 1.12, 0.66, 0.795, 0.01);
      at("lampAmber", 1.13, 1.205, 0.66, 0.795, 0.012);
      for (const [lat, r] of [[0.86, 0.047], [0.98, 0.055]] as const) {
        n.plate("housing", s * lat, 0.728, disc(r, 10), 0.016, 0.02);
        n.plate("lampHead", s * lat, 0.728, disc(r * 0.72, 10), 0.021, 0.02);
      }
    });
    // the black bar round the bumper's corner and the rubber block under it
    m.scope("bumper bar", () => {
      const from = n.uAt(0.6, 0.575);
      const us = [from, 1, 1.33, 1.67, 2, 2.9].map((u) => s * u);
      bar(m, n, "rubber", s > 0 ? us : us.reverse(), [[0.53, -0.02], [0.535, 0.035], [0.55, 0.045], [0.6, 0.045], [0.615, 0.035], [0.62, -0.02]]);
      n.plate("rubber", s * 0.86, 0.47, rectangle(0.18, 0.11), 0.02, 0.05);
    });
  });
  wipers(m, n, [
    [[-0.88, 1.19], [-0.32, 1.47]], [[-0.62, 1.36], [0.28, 1.6]],
    [[0.88, 1.19], [0.4, 1.37]], [[0.62, 1.31], [-0.28, 1.43]],
  ]);
  v.own?.front(m, n);
}

export const front = (v: Citybus): BusFace => ({
  bands: [[FLOOR, RED, "red"], [RED, 1.235, "body"], [1.235, 2.9, "band"]], roof: "band",
  face: {
    dJoin: 0.66, dSide: 0.3, joinBack: [[FLOOR, 0.385], [2.56, 0.385], [EAVE, 0.42], [ROOF - 0.03, 0.5], [ROOF, 0.66]],
    // the white panel stands behind the bumper, the hood proud over the raked screen's head
    profile: [[FLOOR, 0.08], [0.36, 0.02], [0.44, 0], [0.82, 0], [RED, 0.03], [1.23, 0.04], [2.425, 0.15], [2.485, 0.095], [2.84, 0.115], [2.88, 0.15], [ROOF - 0.03, 0.17], [ROOF, 0.42]],
    corner: [[FLOOR, 0.3], [2.425, 0.26], [2.485, 0.17], [ROOF, 0.2]],
    cornerDepth: [[FLOOR, 0.25], [1.23, 0.24], [2.425, 0.17], [2.485, 0.19], [ROOF, 0.16]],
    bulge: 0.05, cols: [3, 3, 1, 1], tolerance: 0.05, roofFrom: 2.9,
    rows: [0.36, 0.44, 0.82, RED, 1.23, 2.0, 2.425, 2.485, 2.84, 2.88],
    panes: [],
    fittings: (m, n) => frontFittings(m, n, v),
  },
});

function rearFittings(m: MeshBuilder, n: CabNose, v: Citybus): void {
  // the window curves back into the roof
  m.scope("window", () => {
    patch(m, n, "band", rounded([-1.3, 1.3], [2.245, 2.895], 0.12, 0.09, 2), 0.004);
    patch(m, n, "glass", rounded([-1.21, 1.21], [2.3, 2.86], 0.1, 0.07, 2), 0.009);
  });
  m.scope("rear route display", () => {
    panel(m, n, "sign", 0.36, 0.86, 2.47, 2.73, 0.017);
    // solid bars: over the tail's slope a flat sheet's back would show from the side
    const [text, h] = [v.route.split(" ")[0]!, 0.13];
    const bars = strokeText(text, -strokeWidth(text, h * 0.6, h * 0.18) / 2, -h / 2, h, h * 0.6, h * 0.18, false, h * 0.18);
    for (let i = 0; i < bars.length; i += 6) n.plate("signText", 0.61, 2.6, [bars[i]!, bars[i + 1]!, bars[i + 2]!, bars[i + 5]!], 0.022, 0.012);
  });
  if (!v.own) m.scope("names", () => {
    if (v.long) letter(m, n, "body", "IRISBUS", -0.66, 2.33, 0.075, 0.014);
    else letter(m, n, "nameGrey", "RENAULT", -0.66, 2.1, 0.085, 0.006);
    letter(m, n, "nameGrey", "KAROSA", 0.68, 2.1, 0.06, 0.006);
  });
  // two grooves round the tail, the flap's foot and its latches, three louvres on the door side
  m.scope("engine flap", () => {
    for (const y of [1.45, 1.78]) for (const [a, b] of [[v.long || v.own ? -1.95 : -2.9, 0.2], [1.04, 1.95]] as const) patch(m, n, "seam", [[a, y - 0.008], [b, y - 0.008], [b, y + 0.008], [a, y + 0.008]], 0.004);
    panel(m, n, "seam", -0.93, 1.02, 1.05, 1.064, 0.004);
    for (const lat of [-0.4, 0.42]) n.plate("rubber", lat, 1.075, rectangle(0.17, 0.06), 0.035, 0.05);
    for (const [y0, k] of v.own ? [[1.84, 4], [1.19, 3]] as const : [[1.84, 5], [1.53, 4], [1.19, 4]] as const) for (let i = 0; i < k; i++) panel(m, n, "grille", 0.3, 0.96, y0 + i * 0.05, y0 + 0.028 + i * 0.05, 0.006);
  });
  if (!v.own) m.scope("plate", () => n.plate(v.plate, -0.04, 0.775, rectangle(0.52, 0.12), 0.02, 0.04));
  for (const s of [-1, 1]) m.scope(s > 0 ? "right" : "left", () => {
    const at = (mat: string, a: number, b: number): void => { const [p, q] = s > 0 ? [a, b] : [-b, -a]; panel(m, n, mat, p, q, 0.7, 0.85, 0.01); };
    at("lampHead", 0.5, 0.57);
    at("lampAmber", 0.585, 0.72);
    at("lampRed", 0.735, 1.03);
    n.plate("reflector", s * 0.93, 0.56, rectangle(0.11, 0.05), 0.012, 0.03);
  });
  m.scope("tow cover", () => n.plate("redDark", 0.08, 0.41, rectangle(0.24, 0.13), 0.006, 0.03));
  v.own?.rear(m, n);
}

export const rear = (v: Citybus): BusFace => ({
  bands: [[FLOOR, 0.66, "red"], [0.66, 0.89, "band"], [0.89, 2.9, "body"]], roof: "body",
  face: {
    dJoin: 0.72, dSide: 0.3, joinBack: [[FLOOR, 0.36], [2.2, 0.36], [EAVE, 0.46], [ROOF - 0.03, 0.56], [ROOF, 0.72]],
    profile: [[FLOOR, 0.09], [0.34, 0.02], [0.4, 0], [0.64, 0], [0.665, 0.045], [0.885, 0.045], [0.91, 0.01], [2.22, 0.025], [2.6, 0.075], [EAVE, 0.15], [ROOF - 0.03, 0.27], [ROOF, 0.5]],
    corner: [[FLOOR, 0.3], [2.3, 0.3], [ROOF, 0.3]], cornerDepth: [[FLOOR, 0.29], [2.3, 0.28], [EAVE, 0.24], [ROOF, 0.18]],
    bulge: 0.03, cols: [2, 3, 1, 1], tolerance: 0.05, roofFrom: 2.9,
    rows: [0.34, 0.4, 0.64, 0.665, 0.885, 0.91, 1.6, 2.22, 2.5, 2.7],
    panes: [],
    fittings: (m, n) => rearFittings(m, n, v),
  },
});

/** An end of the bus: its skin is part of the shell, what stands on it is drawn after it. */
function drawEnd(c: CityCtx, f: BusFace, end: 1 | -1): void {
  let skin: CabNose | undefined;
  c.m().scope("shell", () => drawBusFace(c, { ...f, face: { ...f.face, fittings: (_, n) => { skin = n; } } }, end));
  f.face.fittings!(c.m(), skin!);
}

// --- the sides -------------------------------------------------------------------------

export const PANE: PaneStyle = { glass: [1.33, 2.5], inset: 0.02 };
/** With a top-hung vent. */
const VENT: PaneStyle = { ...PANE, vent: 2.27, surroundMat: "ventBar" };
export const DOOR_TOP = 2.5;

/** The windows of one side: the plain panes and those with a vent; the driver's is apart. */
export interface AgoraSide { plain: { left: Runs; right: Runs }; vent: { left: Runs; right: Runs } }
export const DRIVER = [0.48, 1.76] as const;
/** The 12M's, by a projective fit over the axles of No. 3223 (left) and No. 3261 (right). */
export const AGORA_12: AgoraSide = {
  plain: { left: [[1.9, 3.39], [8.05, 9.45]], right: [] },
  vent: { left: [[3.45, 4.93], [4.99, 6.45], [6.51, 7.99], [9.54, 10.95]], right: [[2.02, 3.44], [3.5, 4.92], [6.64, 8.07], [8.15, 9.58]] },
};
/** The 18M's, of No. 6519 (left); its right is laid out between the doors. */
export const AGORA_18: AgoraSide = {
  plain: { left: [[2.03, 3.55], [6.63, 7.37], [10.87, 12.33], [13.88, 15.22]], right: [[10.84, 11.52]] },
  vent: { left: [[3.62, 5.08], [5.15, 6.56], [7.45, 8.85], [12.4, 13.82], [15.3, 16.75]], right: [[1.99, 3.35], [3.42, 4.82], [6.55, 7.65], [7.72, 8.83], [13.26, 14.32], [14.39, 15.44]] },
};
export const DOORS_12: Runs = [[0.42, 1.9], [5.04, 6.52], [9.7, 11.12]];
export const DOORS_18: Runs = [[0.42, 1.87], [4.94, 6.43], [11.64, 13.14], [15.56, 16.98]];
export const BODIES_18: Runs = [[0, 8.95], [10.72, 17.8]];

/** The start of the white corner module over the engine, metres ahead of the tail. */
export const MODULE = 0.8;

export function sides(c: CityCtx, b: SideBus, v: Citybus): void {
  const L = b.length;
  const side = v.long ? AGORA_18 : AGORA_12;
  const rearFace = rear(v);
  for (const sd of [-1, 1]) {
    const k = sd > 0 ? "right" : "left";
    for (const [p, q] of side.plain[k]) c.d.pane(sd, c.x(q), c.x(p), PANE);
    for (const [p, q] of side.vent[k]) c.d.pane(sd, c.x(q), c.x(p), VENT);
    if (sd < 0) {
      // the driver's: a sliding pane over a fixed one
      c.d.pane(sd, c.x(DRIVER[1]), c.x(DRIVER[0]), PANE);
      onSide(c, "window rails", "ventBar", sd, DRIVER[0] + 0.03, DRIVER[1] - 0.03, 1.62, 1.66, 0.03);
    }
    // the white rail along the roof's edge, the black joint and the white line in the red
    for (const [p, q] of clearRuns(b, sd, 0.52, L - MODULE - 0.03, BAND, DOOR_TOP)) onSide(c, "roof rail", v.own ? "rail" : "body", sd, p, q, BAND + 0.01, 2.85, 0.022);
    for (const [p, q] of clearRuns(b, sd, 0.4, L - MODULE, RED, DOOR_TOP)) onSide(c, "belt joint", "band", sd, p, q, RED - 0.012, RED + 0.014, 0.008);
    for (const [p, q] of clearRuns(b, sd, 0.4, L - 0.42, 0.66, DOOR_TOP)) onSide(c, "skirt line", v.own ? "line" : "body", sd, p, q, 0.655, 0.667, 0.008);
    // the corner module: the crease running up to the tail and its louvres under the roof
    const u = (back: number): number => L - back;
    const slats = (y0: number, count: number, from: number): void => {
      for (let i = 0; i < count; i++) {
        const y = y0 + i * 0.052;
        onSide(c, "louvres", "grille", sd, u(from), u(Math.max(0.3, joinAt(rearFace, y + 0.03) + 0.015)), y, y + 0.03, 0.01);
      }
    };
    if (!v.own) slats(2.33, 8, 0.7);
    c.d.fit("module crease", c.x(L - 0.6), () => {
      const f = c.frame;
      const z = (y: number): number => sd * (halfAt(f.section, y) + 0.006);
      const line: Pt[] = [[u(MODULE - 0.01), 1.9], [u(0.38), 2.14], [u(0.38), 2.155], [u(MODULE - 0.01), 1.915]];
      c.m().slab("seam", line.map(([a, y]): Vec3 => [c.x(a), y, z(y)]), [0, 0, -sd * 0.03]);
    });
    onSide(c, "module joint", "seam", sd, u(MODULE + 0.006), u(MODULE - 0.006), 0.9, 2.74, 0.005);
    if (v.own) v.own.side(c, sd);
    else if (v.long && sd < 0) {
      // the 18M's driver's side has louvres right down the corner
      for (const [y0, count] of [[1.86, 5], [1.5, 5], [1.14, 5]] as const) slats(y0, count, 0.62);
    } else for (const y of [1.45, 1.78]) onSide(c, "module joint", "seam", sd, u(MODULE - 0.02), u(0.365), y - 0.008, y + 0.008, 0.004);
    onSide(c, "module joint", "band", sd, u(MODULE + 0.002), u(0.365), 0.66, 0.89, 0.01);
    // the operator's mark amidships
    const at = v.long ? 5.6 : 4.2;
    if (sd < 0 && !v.own) c.d.fit("side mark", c.x(at), () => MARK.forEach(([mat, pts], i) =>
      c.m().slab(mat, pts.map(([a, y]): Vec3 => [c.x(at) - a, 1.08 + y, sd * (c.hw + 0.005 + i * 0.003)]), [0, 0, -sd * (0.02 + i * 0.006)])));
  }
  // the side display over the window ahead of the second door
  c.d.fit("side route display", c.x(4.4), () => {
    const [u0, u1] = v.long ? [4.0, 4.76] : [3.6, 4.82];
    sideSlab(c.m(), "sign", c.frame, 1, c.x(u1), c.x(u0), 2.38, 2.66, 0.036);
    sideSlab(c.m(), "signText", c.frame, 1, c.x(u1 - 0.1), c.x(u0 + 0.1), 2.48, 2.56, 0.039);
  });
  // a lamp over each door
  for (const [p, q] of b.doors) onSide(c, "door lamps", "rubber", 1, (p + q) / 2 - 0.16, (p + q) / 2 + 0.16, 2.62, 2.68, 0.04);
}

/** The half width of a section at height y. */
function halfAt(section: ReadonlyArray<readonly [number, number]>, y: number): number {
  const pts = section.filter(([z]) => z >= 0).sort((a, b) => a[1] - b[1]);
  for (let i = 1; i < pts.length; i++) {
    const [[z0, y0], [z1, y1]] = [pts[i - 1]!, pts[i]!];
    if (y <= y1 && y1 > y0) return z0 + ((z1 - z0) * (y - y0)) / (y1 - y0);
  }
  return pts[pts.length - 1]![0];
}

function roof(c: CityCtx, v: Citybus): void {
  const flat = (u0: number, u1: number, half: number, top: number): void => {
    c.d.roofItem(c.x(u1), c.x(u0), -half, half, 2.89, top, "body");
    c.d.fit("roof hatches", c.x((u0 + u1) / 2), () => block(c.m(), "body", c.x(u1), c.x(u0), 2.88, top, -half, half));
  };
  if (!v.long) {
    flat(3.0, 3.75, 0.42, 2.985);
    flat(8.3, 9.05, 0.42, 2.985);
    return;
  }
  roofHood(c, "air conditioning", "body", 2.88, [[0.85, 0.55, 2.97], [1.1, 0.62, 3.1], [2.1, 0.62, 3.13], [2.4, 0.55, 2.98]], [0.9, 2.35]);
  // the hood rising over the front section to the joint, its lip over the bellows
  roofHood(c, "joint hood", "body", 2.87, [[6.0, 0.92, 2.94], [6.7, 1.0, 3.07], [7.4, 1.02, 3.16], [8.0, 1.02, 3.185], [8.55, 1.02, 3.16], [8.94, 1.02, 3.14]], [6.6, 8.94]);
  roofHood(c, "joint lip", "body", 2.96, [[8.9, 1.0, 3.12], [9.25, 0.99, 3.1], [9.5, 0.95, 3.0]], [8.95, 9.0]);
}

const LIVERY = {
  body: "#f4f4f1", red: "#d3252b", redDark: "#8f171c", band: "#1f2326", bumper: "#d3252b", pod: "#eeefed", bellows: "#2c2d30",
  black: "#1c1e20", ventBar: "#4b5056", housing: "#aeb4b9", seam: "#b9bbb9", nameGrey: "#6d7378", signBlue: "#1d63b5",
};

/** The Citybus 12M, or the articulated 18M. */
export function citybusSpec(long: boolean): CitySpec {
  const L = long ? 17.8 : 11.99;
  const v: Citybus = long ? { long, route: "253 NA BERANKU", number: "6519", plate: "plate" } : { long, route: "175 HAJE", number: "3223", plate: "plateYellow" };
  // 2.71 + 6.12 + 3.16 m, and 2.71 + 5.355 + 6.575 + 3.16 m (cs.wikipedia)
  const at = long ? [2.71, 8.065, 14.64] : [2.71, 8.83];
  const doors = long ? DOORS_18 : DOORS_12;
  const bodies: Runs = long ? BODIES_18 : [[0, L]];
  const [f, r] = [front(v), rear(v)];
  const cut = (face: BusFace): Pt[] => face.face.joinBack!.map(([y, d]): Pt => [y, d]);
  return {
    livery: LIVERY, nose: 0, tail: L, length: L,
    bodies: bodies.map(([a, b]) => [a, b]),
    axles: at.map((a, i) => ({ at: a, dual: i > 0, ...(i === at.length - 1 ? { drive: true } : {}) })),
    wheelRadius: 0.48, hw: 1.25, bottom: FLOOR, belt: 1.25, eave: EAVE, roof: ROOF, tumble: 0.05, corner: 0.12,
    // the distant model's ends
    front: { from: 1.0, rake: 0.12, cap: 0.1, low: 0.1, chamfer: [0.28, 0.28] },
    rear: { from: 2.25, rake: 0.13, cap: 0.24, low: 0.1, chamfer: [0.28, 0.28] },
    paint: [
      { u0: -1, u1: L + 1, y0: FLOOR, y1: RED, mat: "red" },
      { u0: 0.3, u1: L - MODULE, y0: SILL, y1: BAND, mat: "band" },
    ],
    pane: PANE, pitch: 1.45, door: { bottom: 0.3, top: DOOR_TOP, leafMat: "frame", panes: [[0.42, 2.44]], leaves: 2 },
    doors: doors.map(([a, b]) => [a, b]), windows: [],
    arch: { half: 0.6, side: 0.62, top: 1.06 },
    tyres: { single: [0.95, 1.21], inner: [0.64, 0.9], outer: [0.93, 1.19] },
    ...(long ? { bellows: { profile: [[-1.18, 0.4], [1.18, 0.4], [1.18, 2.62], [1.05, 2.84], [0, 2.88], [-1.05, 2.84], [-1.18, 2.62]] as Pt[], folds: 9, depth: 0.05 }, maxBendDeg: 50 } : {}),
    maxSteerDeg: 50, detail: true, displays: false,
    cut: { front: cut(f), rear: cut(r) },
    details: (c) => {
      c.d.glaze(1, -1.15, 1.15, 1.3, 2.42);
      c.d.endPaint(1, 1.235, ROOF, "band");
      c.d.endPaint(-1, 0.66, 0.89, "band");
      c.d.glaze(-1, -1.0, 1.0, 2.27, 2.85);
      c.d.fit("front", c.nose, () => drawEnd(c, f, 1));
      c.d.fit("rear", c.tail, () => drawEnd(c, r, -1));
      sides(c, { length: L, doors, axles: at, bodies }, v);
      roof(c, v);
      stalkMirrors(c, { back: 0.28, y: 2.5, head: 2.24, fwd: 0.34, w: 0.19, h: 0.44, mat: "frame" });
    },
  };
}
