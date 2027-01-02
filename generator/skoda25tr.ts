// The Skoda 25Tr (docs/models/recognisable-buses.md): the articulated trolleybus Skoda Electric built
// on the Irisbus Citelis 18M's body (irisbusCitelis.ts), in the version of 2007-2014 that ran in Brno,
// Plzen and Zlin. The Citelis's ends, windows and doors; its own are the Skoda badge on a bumper
// without a registration plate, and the hood over the whole roof: a dome rising from over the
// windscreen, rounded along both sides, open round the poles at the joint, and a second one over the
// rear section with the brake resistor sunk in it. Measured on the photographs in assets/skoda-25tr/.
// Heights are metres above the road, u metres from the nose, lat metres off an end's centre line.

import type { MeshBuilder, Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { CabNose, Pt } from "./cabNose.ts";
import type { CityCtx } from "./cityBuses.ts";
import type { WorldBusSpec } from "./worldBusKit.ts";
import { onSide, panel, rectangle } from "./citybus.ts";
import { sideText } from "./busSideText.ts";
import { letter } from "./facePatch.ts";
import { CITELIS_BODIES, citelisExtras, citelisFront, citelisRear, type CitelisDress } from "./irisbusCitelis.ts";
import { ZLIN_MARK, badge, bars, fan, paintSide } from "./skoda24tr.ts";
import { block } from "./vehicleParts.ts";

/** Over the Citelis body, and its axles: 2.71 + 5.355 + 6.675 m (Czech Wikipedia). */
export const SKODA25_LENGTH = 17.9;
export const SKODA25_AXLES = [2.71, 8.065, 14.74] as const;

/** Where the poles turn: metres from the nose, and above the road. */
const POLES = { at: 8.2, hinge: 3.53 } as const;

// --- the liveries ----------------------------------------------------------------------

/** What a livery sets on the Skoda trolleybuses with the Citelis body (the 24Tr's are skoda24trCitelis.ts). */
export interface Livery {
  colours: Record<string, string>;
  route: string;
  /** The running number, on the paint or on Plzen's yellow plate, and where it stands on the front (with the wheelchair sign), if it does. */
  number: string;
  front?: number;
  plated?: boolean;
  mark?: "zlin" | "brno";
}

export const COMMON = {
  band: "#15181c", black: "#1c1e20", housing: "#b9bec4", gutter: "#a9adb0", ventBar: "#4b5056", seam: "#9a9d9c", white: "#f6f6f3", signBlue: "#1d63b5",
  pole: "#8b949c", tip: "#d9c23c", gear: "#33363a", resistor: "#6b5a4a", bellows: "#8d8a84", signText: "#b9dc4a",
};

export const LIVERIES: Record<string, Livery> = {
  // No. 3615
  brno: { colours: { body: "#f1f0eb", skirt: "#dc2a22", skirtDark: "#a81d18", stripe: "#f1f0eb", edge: "#f1f0eb", rail: "#f1f0eb", pod: "#efece3", ink: "#c8242a" }, route: "25 STARY LISKOVEC", number: "3615", front: 0.58, mark: "brno" },
  // No. 523
  plzen: { colours: { body: "#eff0ec", skirt: "#17392f", skirtDark: "#0d241d", stripe: "#eff0ec", edge: "#eff0ec", rail: "#3a9a45", pod: "#eceeea", ink: "#17181a" }, route: "16 SIDLISTE BORY", number: "523", front: -0.58, plated: true },
  // No. 400
  zlin: { colours: { body: "#f6a81f", skirt: "#1f4d9e", skirtDark: "#163873", stripe: "#f6a81f", edge: "#f6a81f", rail: "#f6a81f", pod: "#f3a11c", ink: "#1a1c22" }, route: "6 OTROKOVICE", number: "400", front: 0.45, mark: "zlin" },
};

export const SKODA25_LIVERIES: ReadonlyArray<[string, string]> = [["brno", "DPMB Brno"], ["plzen", "PMDP Plze\u0148"], ["zlin", "DSZO Zl\u00edn"]];

// --- the ends --------------------------------------------------------------------------

export function frontMarks(m: MeshBuilder, n: CabNose, l: Livery): void {
  m.scope("badge", () => badge(n, 0.078, 0.645, -0.014));
  // the plate's bare recess and the two towing covers beside it
  m.scope("plate recess", () => {
    n.plate("skirtDark", 0, 0.44, rectangle(0.66, 0.15), 0.006, 0.03);
    n.plate("skirt", 0, 0.44, rectangle(0.63, 0.12), 0.01, 0.02);
    for (const s of [-1, 1]) n.plate("skirtDark", s * 0.47, 0.5, rectangle(0.04, 0.06), 0.008, 0.03);
  });
  const at = l.front;
  if (at !== undefined) m.scope("number", () => {
    const half = 0.05 * l.number.length + 0.02;
    if (l.plated) panel(m, n, "plateYellow", at - half, at + half, 0.94, 1.07, 0.006);
    letter(m, n, l.plated ? "black" : "ink", l.number, at, 0.955, 0.1, l.plated ? 0.012 : 0.006);
  });
  if (l.mark === "zlin") m.scope("mark", () => n.decal("ink", bars(ZLIN_MARK, 0.014).flatMap(fan).map(([a, y]): Pt => [a - 0.1, y * 0.85 + 0.96]), 0.006));
  // the city's name between two rows of bars
  if (l.mark === "brno") m.scope("mark", () => {
    letter(m, n, "ink", "BRNO", 0.08, 0.975, 0.05, 0.006);
    for (const [a, h] of [[-0.12, 0.05], [0.27, 0.05], [0.31, 0.09]] as const) panel(m, n, "ink", a - 0.007, a + 0.007, 0.975, 0.975 + h, 0.006);
  });
  if (at !== undefined) m.scope("wheelchair sign", () => {
    const at = l.plated ? -0.83 : -0.7;
    panel(m, n, "signBlue", at - 0.07, at + 0.07, 0.93, 1.07, 0.006);
    panel(m, n, "white", at - 0.035, at - 0.02, 0.97, 1.05, 0.011);
    panel(m, n, "white", at - 0.02, at + 0.035, 0.97, 0.985, 0.011);
    panel(m, n, "white", at - 0.02, at + 0.02, 1.005, 1.018, 0.011);
  });
}

export function rearMarks(m: MeshBuilder, n: CabNose, l: Livery): void {
  m.scope("number", () => letter(m, n, l.plated ? "black" : "ink", l.number, 0.56, 1.28, 0.11, 0.006));
  // the flap's two grilles on the door side
  m.scope("flap grilles", () => { for (const [y0, k] of [[1.84, 4], [1.52, 4]] as const) for (let i = 0; i < k; i++) panel(m, n, "grille", 0.34, 0.8, y0 + i * 0.06, y0 + 0.034 + i * 0.06, 0.006); });
}

// --- the sides -------------------------------------------------------------------------

/** The door side's tail corner on a bus `length` long: nine louvres, and the crease under them. */
export function cornerLouvres(c: CityCtx, length: number): void {
  for (let i = 0; i < 9; i++) onSide(c, "corner louvres", "grille", 1, length - 0.74, length - 0.46, 2.24 + i * 0.058, 2.27 + i * 0.058, 0.01);
  c.d.fit("corner crease", c.x(length - 0.58), () => paintSide(c, 1, "seam", [[[length - 0.78, 1.94], [length - 0.4, 2.1], [length - 0.4, 2.116], [length - 0.78, 1.956]]], 0.005));
}

function sideMarks(c: CityCtx, sd: number, l: Livery): void {
  // the coloured rail under the hood, clear of the joint
  for (const [a, b] of [[0.55, CITELIS_BODIES[0]![1] - 0.05], [CITELIS_BODIES[1]![0] + 0.05, SKODA25_LENGTH - 0.9]] as const) onSide(c, "roof rail", "rail", sd, a, b, 2.825, 2.862, 0.02);
  // the door side's corner: long louvres under the roof, over a crease rising to the tail
  if (sd > 0) cornerLouvres(c, SKODA25_LENGTH);
  const at = sd > 0 ? 3.75 : 0.95;
  c.d.fit("side number", c.x(at), () => sideText(c, sd, l.plated ? "black" : "ink", l.number, at, 1.06, 0.1, 0.06, 0.007));
  if (l.mark === "zlin") c.d.fit("side mark", c.x(6.9), () => {
    const u = sd > 0 ? 7.0 : 5.6;
    paintSide(c, sd, "ink", bars(ZLIN_MARK, 0.017, 1.1).map((q) => q.map(([a, y]): Pt => [u - sd * a, y + 1.07])), 0.006);
  });
}

// --- the roof --------------------------------------------------------------------------

export const FOOT = 2.93;
/** The hood's top over the front section, and over the rear one. */
const TOP = 3.47;
const REAR_TOP = 3.4;
export const HALF = 1.17;
/** The well the poles stand in, between the front hood's side boards. */
const WELL = [7.35, 8.92] as const;

/** The hood's shoulder from the side to the top, one side: [out from the centre line, height], `k` of the full height. */
export const shoulder = (half: number, top: number): Pt[] => {
  const h = top - FOOT;
  return [[half, FOOT], [half - 0.015, FOOT + h * 0.45], [half - 0.07, FOOT + h * 0.74], [half - 0.18, FOOT + h * 0.92], [half - 0.36, top]];
};

const hoodRing = (half: number, top: number): Ring => {
  const r = shoulder(half, top);
  return [...r.map(([z, y]): [number, number] => [z, y]), ...[...r].reverse().map(([z, y]): [number, number] => [-z, y])];
};

/** A closed hood through `stations` [u, half width, top], front first. */
export function hood(c: CityCtx, group: string, stations: ReadonlyArray<readonly [number, number, number]>, lod: readonly [number, number], top: number): void {
  c.d.roofItem(c.x(lod[1]), c.x(lod[0]), -HALF + 0.06, HALF - 0.06, FOOT, top, "pod");
  c.d.fit(group, c.x((stations[0]![0] + stations[stations.length - 1]![0]) / 2), () => {
    const m = c.m();
    const rings = stations.map(([u, half, y]) => hoodRing(half, y).map(([z, h]): Vec3 => [c.x(u), h, z]));
    const k = rings[0]!.length;
    for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < k; j++) {
      const [p, q, r, s] = [rings[i]![j]!, rings[i]![(j + 1) % k]!, rings[i + 1]![(j + 1) % k]!, rings[i + 1]![j]!];
      // outwards: down for the floor, else away from the hood's axis
      const out: Vec3 = j === k - 1 ? [0, -1, 0] : [0, (p[1] + q[1]) / 2 - FOOT + 0.02, (p[2] + q[2]) / 2];
      const facing = (a: Vec3, b: Vec3, d: Vec3): void => {
        const [e, f] = [[b[0] - a[0], b[1] - a[1], b[2] - a[2]], [d[0] - a[0], d[1] - a[1], d[2] - a[2]]] as const;
        const w: Vec3 = [e[1]! * f[2]! - e[2]! * f[1]!, e[2]! * f[0]! - e[0]! * f[2]!, e[0]! * f[1]! - e[1]! * f[0]!];
        const g = w[1] * out[1] + w[2] * out[2] < 0 ? -1 : 1;
        m.facets("pod", [a, b, d], [w[0] * g, w[1] * g, w[2] * g]);
      };
      facing(p, q, r);
      facing(p, r, s);
    }
    for (const [i, x] of [[0, 1], [rings.length - 1, -1]] as const) m.facets("pod", fan3(rings[i]!), [x, 0, 0]);
  });
}

const fan3 = (ring: readonly Vec3[]): Vec3[] => ring.slice(1, -1).flatMap((p, i) => [ring[0]!, p, ring[i + 2]!]);

/** A seam across a hood at u, a thin dark strip over its skin. */
export function seam(c: CityCtx, u: number, top: number): void {
  c.d.fit("hood seams", c.x(u), () => {
    const ring = [...hoodRing(HALF, top)].slice(1, -1);
    const grown: Ring = ring.map(([z, y]) => [z * 1.004, y + 0.005]);
    for (let i = 0; i + 1 < grown.length; i++) {
      const [[z0, y0], [z1, y1]] = [grown[i]!, grown[i + 1]!];
      const [a, b, d, e]: Vec3[] = [[c.x(u) - 0.008, y0, z0], [c.x(u) + 0.008, y0, z0], [c.x(u) + 0.008, y1, z1], [c.x(u) - 0.008, y1, z1]];
      c.m().facets("seam", [a!, b!, d!, a!, d!, e!], [0, Math.abs(z1 - z0), y1 === y0 ? 0 : Math.sign(z0 + z1) * Math.abs(y1 - y0)]);
    }
  });
}

function roof(c: CityCtx): void {
  // the dome over the windscreen, then level to the well
  hood(c, "front hood", [[0.42, 1.12, 3.02], [0.5, 1.14, 3.1], [0.8, 1.14, 3.25], [1.15, 1.16, 3.38], [1.6, HALF, 3.45], [2.2, HALF, TOP], [4.8, HALF, TOP], [WELL[0], HALF, TOP]], [0.9, WELL[0]], TOP);
  for (const u of [2.3, 4.0, 5.7]) seam(c, u, TOP);
  // the boards beside the well, the hood's own shoulder
  c.d.roofItem(c.x(WELL[1]), c.x(WELL[0]), -HALF + 0.06, HALF - 0.06, FOOT, TOP - 0.1, "pod");
  for (const s of [-1, 1]) c.d.fit("well boards", c.x((WELL[0] + WELL[1]) / 2), () => {
    const ring: Ring = ([...shoulder(HALF, TOP).slice(0, 4), [HALF - 0.24, FOOT + 0.45], [HALF - 0.24, FOOT]] as Pt[]).map(([z, y]) => [s * z, y]);
    c.m().sweep("pod", "x", ring, c.x(WELL[1]), ring, c.x(WELL[0] - 0.01));
  });
  // the rear section's, low at the joint and sloping down to the tail
  const [r0, r1] = [CITELIS_BODIES[1]![0] + 0.06, SKODA25_LENGTH - 0.75];
  hood(c, "rear hood", [[r0, HALF, REAR_TOP - 0.02], [r0 + 0.3, HALF, REAR_TOP], [r1 - 1.0, HALF, REAR_TOP], [r1 - 0.35, 1.15, REAR_TOP - 0.1], [r1, 1.1, 3.08]], [r0, r1 - 0.2], REAR_TOP);
  for (const u of [12.2, 15.35]) seam(c, u, REAR_TOP);
  c.d.fit("brake resistor", c.x(13.6), () => {
    block(c.m(), "gear", c.x(14.5), c.x(12.7), REAR_TOP - 0.1, REAR_TOP + 0.02, -0.55, 0.55);
    for (let i = 0; i < 8; i++) block(c.m(), "resistor", c.x(12.84 + i * 0.215) - 0.05, c.x(12.84 + i * 0.215) + 0.05, REAR_TOP, REAR_TOP + 0.045, -0.5, 0.5);
  });
}

/** The poles' gear in the well: a dark base and for each pole its turntable, springs and cable loop; the hooks they are tied under. */
function poleGear(c: CityCtx): void {
  const { at, hinge } = POLES;
  c.d.fit("pole base", c.x(at), () => {
    const m = c.m();
    const x = c.x(at);
    block(m, "gear", x - 0.42, x + 0.42, 2.94, 3.2, -0.62, 0.62);
    for (const s of [-1, 1]) {
      const z = s * 0.3;
      block(m, "gear", x - 0.1, x + 0.1, 3.18, hinge - 0.045, z - 0.09, z + 0.09);
      for (const k of [-1, 1]) m.rod("gear", [x + 0.24, hinge - 0.1, z + k * 0.13], [x - 0.6, hinge - 0.01, z + k * 0.13], 0.03, 4);
      m.rod("gear", [x - 0.58, hinge - 0.012, z - 0.16], [x - 0.58, hinge - 0.012, z + 0.16], 0.022, 4);
      m.rod("gear", [x + 0.22, hinge - 0.1, z - 0.16], [x + 0.22, hinge - 0.1, z + 0.16], 0.022, 4);
    }
  });
  const xh = c.x(14.9);
  c.d.fit("pole hooks", xh, () => {
    for (const s of [-1, 1]) {
      const pts: Pt[] = [[0.44, REAR_TOP - 0.05], [0.44, 3.78], [0.2, 3.82]];
      for (let i = 0; i + 1 < pts.length; i++) c.m().rod("frameSilver", [xh, pts[i]![1], s * pts[i]![0]], [xh, pts[i + 1]![1], s * pts[i + 1]![0]], 0.016, 4);
    }
  });
}

// --- the whole -------------------------------------------------------------------------

/** What the 25Tr sets over the Citelis 18M (worldBuses2.ts skoda25trSpec). */
export function skoda25trShape(livery: string): Partial<WorldBusSpec> {
  const l = LIVERIES[livery]!;
  const own: CitelisDress = {
    route: l.route,
    front: (m, n) => frontMarks(m, n, l), rear: (m, n) => rearMarks(m, n, l), side: (c, sd) => sideMarks(c, sd, l),
    roof: (c) => { roof(c); poleGear(c); },
  };
  return {
    livery: { ...COMMON, ...l.colours },
    trolley: { ...POLES, tip: "tip" },
    faces: { front: citelisFront(own), rear: citelisRear(own) },
    extras: (c, s) => citelisExtras(c, s, { long: true, cng: false, own }),
  };
}
