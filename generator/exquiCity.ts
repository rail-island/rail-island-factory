// The Van Hool Exqui.City 18 in its own shape (docs/models/recognisable-buses.md), as Belfast's
// Glider: measured on the photographs in assets/van-hool-exquicity/. A tram's nose, raked in one curve
// from the bumper to the roof; the black screen field between two silver lines that arch
// back over the cab window into the line under the roof fairing; the purple that fills the arch; the
// lamps in a column on the corners; covered wheels, the front ones' covers turning with them; three
// double doors, none ahead of the front axle. Heights are metres above the road, u metres from the
// nose, d metres back from an end's tip, lat metres off the centre line, the viewer's right positive.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { CabNose, NoseLayer, NoseQuery, Pt } from "./cabNose.ts";
import type { BusFace } from "./busFace.ts";
import { onPiece, sideText } from "./busSideText.ts";
import { onSide } from "./busKit.ts";
import type { CityCtx } from "./cityBuses.ts";
import { disc, letter, patch, toU, wipers } from "./facePatch.ts";
import { edgeAt } from "./seriesCab.ts";
import { block } from "./vehicleParts.ts";
import type { WorldBusSpec } from "./worldBusKit.ts";

const L = 18.6;
const HW = 1.275;
/** Heights: the floor's edge, the skirt's top and the silver line over it, the glass, the eave, the arch's line, the crown. */
const Y = { floor: 0.25, skirt: 0.68, line: 0.74, sill: 1.32, head: 2.36, eave: 2.75, arch: [2.8, 2.86], crown: 3.4 } as const;
const AXLES = [2.2, 9.0, 15.3] as const;
const RADIUS = 0.48;
const JOINT = [10.0, 11.4] as const;
const DOORS: ReadonlyArray<readonly [number, number]> = [[3.35, 4.6], [6.45, 7.7], [12.85, 14.1]];

const FRONT_PROFILE: Pt[] = [[0.25, 0.07], [0.35, 0.02], [0.5, 0], [0.9, 0.03], [1.35, 0.12], [1.75, 0.24], [2.1, 0.38], [2.5, 0.62], [2.8, 0.9], [3.0, 1.15], [3.2, 1.5], [3.32, 1.8], [3.4, 2.2]];
const FRONT_JOIN: Pt[] = [[0.25, 1.5], [2.6, 1.5], [3.4, 2.2]];
const REAR_PROFILE: Pt[] = [[0.25, 0.07], [0.35, 0.02], [0.5, 0], [1.3, 0.01], [1.6, 0.03], [2.2, 0.11], [2.6, 0.21], [2.85, 0.32], [3.1, 0.5], [3.3, 0.8], [3.4, 1.4]];
const REAR_JOIN: Pt[] = [[0.25, 1.0], [2.6, 1.0], [3.4, 1.4]];

/** How far round an end a point of it lies: its distance off the centre line and on back along the side. */
const reach = (profile: readonly Pt[]) => (q: NoseQuery): number => Math.abs(q.lat) + Math.max(0, q.d - edgeAt(profile, q.y));

/**
 * The lines of an end by height: the screen field's half width, which is where the flat of the face ends
 * and its corner begins, so that the edge is a crease of the skin; and the silver line's inner and
 * outer edge, [y, reach], up to where it lies level along the side.
 */
interface Lines { screen: Pt[]; inner: Pt[]; outer: Pt[] }

const FRONT_LINES: Lines = {
  screen: [[0.25, 0.58], [1.1, 0.8], [1.42, 0.88], [2.0, 0.96], [2.5, 0.985], [2.86, 0.98], [3.12, 0.93], [3.3, 0.8], [3.4, 0.62]],
  inner: [[1.85, 1.04], [2.1, 1.09], [2.4, 1.18], [2.6, 1.32], [2.74, 1.6], [2.86, 2.0]],
  outer: [[0.25, 0.745], [1.1, 0.965], [1.42, 1.045], [1.85, 1.115], [2.1, 1.17], [2.35, 1.27], [2.54, 1.45], [2.68, 1.72], [2.8, 2.02]],
};
const REAR_LINES: Lines = {
  screen: [[0.25, 0.57], [1.3, 0.7], [2.2, 0.83], [2.86, 0.93], [3.12, 0.92], [3.3, 0.8], [3.4, 0.62]],
  inner: [[0.25, 0.72], [1.3, 0.86], [2.15, 1.04], [2.5, 1.14], [2.75, 1.4], [2.86, 1.75]],
  outer: [[0.25, 0.82], [1.3, 0.96], [2.15, 1.14], [2.45, 1.24], [2.68, 1.5], [2.8, 1.77]],
};
/** The plan corners that begin at the screen's edge: [y, radius]. */
const corners = (w: Lines): Pt[] => w.screen.map(([y, a]) => [y, edgeAt([[Y.floor, HW], [Y.eave, 1.27], [2.942, 1.245], [3.114, 1.1745], [3.252, 1.064], [3.34, 0.9245], [3.4, 0.77]], y) - a]);

/** An end's paint over black: the glass, the silver line, the purple between it and the screen. Each lies over the last, so no two share an edge. */
function endLayers(profile: readonly Pt[], w: Lines, glass: readonly [number, number]): NoseLayer[] {
  const at = reach(profile);
  const past = (e: readonly Pt[], q: NoseQuery): boolean => q.y > e[e.length - 1]![0] || at(q) < edgeAt(e, q.y);
  return [
    { mat: "glass", name: "screen", where: { face: true, y: glass }, inside: (q) => Math.abs(q.u) <= 1 && q.y >= glass[0] && q.y <= glass[1] },
    { mat: "silver", name: "silver line", inside: (q) => Math.abs(q.u) > 1 && past(w.outer, q) },
    { mat: "body", name: "arch", where: { y: [w.inner[0]![0], Y.crown] }, inside: (q) => Math.abs(q.u) > 1 && q.y >= w.inner[0]![0] && past(w.inner, q) },
  ];
}

const frontReach = reach(FRONT_PROFILE);
const rearReach = reach(REAR_PROFILE);
/** The skirt's top along the front corner: a peak behind the lamps, falling to the line ahead of the wheel. */
const swoop = (d: number): number => edgeAt([[0.2, 1.04], [0.45, 1.0], [0.6, 0.91], [0.8, 0.79], [1.0, 0.71], [1.2, Y.skirt]], d);

const RECT = (w: number, h: number): Pt[] => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];

/** A round lamp: a dark cup, a bright ring, the lens. */
function lamp(n: CabNose, lens: string, lat: number, y: number, r: number): void {
  n.plate("chrome", lat, y, disc(r, 8), 0.014, 0.08);
  if (lens === "lampAmber") n.plate("lampGlass", lat, y, disc(r * 0.8, 8), 0.018, 0.02);
  n.plate(lens, lat, y, disc(r * (lens === "lampAmber" ? 0.45 : 0.8), 8), 0.022, 0.03);
}

/** A ring's stretch from a0 to a1 degrees about (0, y), as triangles [lat, y]. */
function ring(y: number, r0: number, r1: number, a0: number, a1: number, k: number): Pt[] {
  const P = (r: number, i: number): Pt => { const a = ((a0 + ((a1 - a0) * i) / k) * Math.PI) / 180; return [r * Math.cos(a), y + r * Math.sin(a)]; };
  return Array.from({ length: k }, (_, i): Pt[] => [P(r0, i), P(r1, i), P(r1, i + 1), P(r0, i), P(r1, i + 1), P(r0, i + 1)]).flat();
}

const front: BusFace = {
  bands: [[Y.floor, 3.38, "gloss"]],
  roof: "body",
  face: {
    dJoin: 2.2, joinBack: FRONT_JOIN, dSide: 0.75, profile: FRONT_PROFILE,
    corner: corners(FRONT_LINES), cornerDepth: [[0.25, 0.62], [2.4, 0.66], [2.8, 0.6], [3.0, 0.5], [3.2, 0.3], [3.32, 0.14], [3.4, 0]],
    bulge: [[0.25, 0.1], [2.5, 0.09], [3.2, 0.04], [3.4, 0]],
    cols: [2, 3, 1, 1], tolerance: 0.035, rows: [0.4, 0.9, 1.42, 2.0, 2.5, 2.86, 3.12, 3.3], roofFrom: 3.38, panes: [],
    layers: [
      ...endLayers(FRONT_PROFILE, FRONT_LINES, [1.36, 3.0]),
      // the cab's side window from the silver line back to the join, under the arch
      { mat: "glass", name: "cab window", where: { y: [1.4, Y.head] }, inside: (q) => q.y >= 1.4 && q.y <= Y.head && frontReach(q) > edgeAt(FRONT_LINES.outer, q.y) + 0.07 && q.d < 1.47 },
      { mat: "silver", name: "swoop line", where: { y: [Y.floor, 1.1] }, inside: (q) => frontReach(q) > edgeAt([[0.25, 0.96], [0.6, 1.1], [1.04, 1.34]], q.y) && q.d > 0.5 && q.y <= swoop(q.d) + Math.min(0.06, (q.d - 0.5) * 0.14) },
      { mat: "body", name: "swoop", where: { y: [Y.floor, 1.05] }, inside: (q) => frontReach(q) > edgeAt([[0.25, 0.96], [0.6, 1.1], [1.04, 1.34]], q.y) && q.y <= swoop(q.d) },
    ],
    fittings: (m, n) => {
      m.scope("seam", () => {
        // the screen's foot, a shallow bow from line to line
        const foot = (a: number): number => 0.99 + 0.11 * (a / 0.78) ** 2;
        const k = [-0.76, -0.38, 0, 0.38, 0.76];
        for (let i = 0; i + 1 < k.length; i++) patch(m, n, "seam", toU(n, [[k[i]!, foot(k[i]!) - 0.008], [k[i + 1]!, foot(k[i + 1]!) - 0.008], [k[i + 1]!, foot(k[i + 1]!) + 0.008], [k[i]!, foot(k[i]!) + 0.008]]), 0.004);
      });
      m.scope("lamps", () => {
        for (const s of [-1, 1]) for (const [y, a, r, lens] of [[1.0, 1.0, 0.06, "lampAmber"], [0.85, 0.955, 0.068, "lampHead"], [0.7, 0.905, 0.052, "lampGlass"], [0.575, 0.87, 0.042, "lampHead"]] as const) lamp(n, lens, s * a, y, r);
        for (const s of [-1, 1]) n.plate("lampHead", s * 0.86, 3.05, RECT(0.09, 0.03), 0.02, 0.05);
      });
      m.scope("emblem", () => {
        n.decal("letter", ring(0.77, 0.13, 0.165, 50, 360, 14), 0.008);
        n.decal("letter", ring(0.77, 0.07, 0.105, 50, 360, 12), 0.008);
        n.decal("letter", [[-0.01, 0.77], [0.165, 0.77], [0.165, 0.805], [-0.01, 0.77], [0.165, 0.805], [-0.01, 0.805]], 0.01);
      });
      m.scope("plate", () => {
        n.plate("frame", 0, 0.475, RECT(0.56, 0.13), 0.012, 0.05);
        n.plate("plate", 0, 0.475, RECT(0.52, 0.11), 0.018, 0.03);
      });
      m.scope("display", () => {
        letter(m, n, "signText", "CITY CENTRE", -0.2, 2.68, 0.14, 0.005, true);
        letter(m, n, "signText", "G2", 0.72, 2.66, 0.19, 0.005, true);
        letter(m, n, "letter", "VAN HOOL", 0, 1.25, 0.075, 0.004);
      });
      wipers(m, n, [[[0.02, 1.06], [0.62, 1.84]], [[0.08, 1.06], [0.66, 1.8]], [[0.58, 1.4], [0.7, 2.24]]]);
    },
  },
};

const rear: BusFace = {
  bands: [[Y.floor, 3.36, "gloss"]],
  roof: "body",
  face: {
    dJoin: 1.4, joinBack: REAR_JOIN, dSide: 0.6, profile: REAR_PROFILE,
    corner: corners(REAR_LINES), cornerDepth: [[0.25, 0.42], [2.6, 0.42], [3.0, 0.36], [3.2, 0.24], [3.3, 0.14], [3.4, 0]],
    bulge: [[0.25, 0.07], [2.6, 0.06], [3.2, 0.03], [3.4, 0]],
    cols: [2, 2, 1, 1], tolerance: 0.035, rows: [0.4, 1.3, 2.2, 2.6, 2.86, 3.12, 3.3], roofFrom: 3.36, panes: [],
    layers: [
      ...endLayers(REAR_PROFILE, REAR_LINES, [1.6, 3.04]),
      { mat: "silver", name: "corner line", where: { y: [Y.floor, Y.line] }, inside: (q) => rearReach(q) > edgeAt([[0.25, 0.99], [0.74, 1.05]], q.y) && q.y <= Y.line },
      { mat: "body", name: "corner", where: { y: [Y.floor, Y.skirt] }, inside: (q) => rearReach(q) > edgeAt([[0.25, 0.99], [0.74, 1.05]], q.y) && q.y <= Y.skirt },
      { mat: "red", name: "red bar", where: { face: true, y: [0.47, 0.63] }, inside: (q) => Math.abs(q.u) <= 1 && q.y >= 0.47 && q.y <= 0.63 },
    ],
    fittings: (m, n) => {
      m.scope("window", () => {
        // the black field round the route number hangs into the glass
        patch(m, n, "gloss", toU(n, [[-0.86, 2.84], [0.86, 2.84], [0.86, 3.03], [-0.86, 3.03]]), 0.004);
        patch(m, n, "gloss", toU(n, [[-0.24, 2.62], [0.24, 2.62], [0.34, 2.84], [-0.34, 2.84]]), 0.004);
        letter(m, n, "signText", "G2", 0, 2.7, 0.2, 0.01);
        letter(m, n, "letter", "VAN HOOL", 0, 1.67, 0.07, 0.004, true);
      });
      m.scope("flap", () => {
        n.plate("plate", 0, 1.46, RECT(0.42, 0.075), 0.01, 0.03);
        n.plate("ecoGreen", -0.12, 1.46, RECT(0.14, 0.04), 0.014, 0.02);
        n.plate("seam", 0, 1.27, RECT(1.0, 0.09), 0.008, 0.03);
        for (let i = 0; i < 3; i++) n.plate("grille", 0, 1.243 + i * 0.027, RECT(0.96, 0.014), 0.013, 0.02);
        letter(m, n, "letter", "GLIDER", 0, 0.98, 0.2, 0.007);
        n.plate("seam", 0, 0.8, [[-0.56, -0.09], [0.56, -0.09], [0.6, 0.11], [-0.6, 0.11]], 0.01, 0.05);
        n.plate("plateYellow", 0, 0.8, RECT(0.52, 0.11), 0.018, 0.03);
      });
      m.scope("tail lamps", () => {
        for (const s of [-1, 1]) {
          for (const [y, a, lens] of [[1.04, 0.99, "lampAmber"], [0.88, 0.965, "lampRed"], [0.715, 0.935, "lampHead"], [0.55, 0.905, "lampRed"]] as const) lamp(n, lens, s * a, y, 0.058);
          n.plate("reflector", s * 0.875, 0.41, RECT(0.1, 0.04), 0.012, 0.04);
          lamp(n, "lampRed", s * 0.8, 2.93, 0.055);
        }
      });
    },
  },
};

/** A wheel's cover: a rounded dome over x +- half, from y0 up to `top`, its outer face at z1. */
function dome(m: MeshBuilder, mat: string, x: number, half: number, y0: number, top: number, s: number, z0: number, z1: number): void {
  const yc = top - half;
  const arc = Array.from({ length: 9 }, (_, i): [number, number] => { const a = (i / 8) * Math.PI; return [x + half * Math.cos(a), yc + half * Math.sin(a)]; });
  const [za, zb] = onSide(s, z0, z1);
  const pts: Array<[number, number]> = [[x - half, y0], [x + half, y0], ...arc];
  m.sweep(mat, "z", pts, za, pts, zb);
}

/** The mirrors: an arm out of the arch forward and down, a long head hung on it. */
function mirrors(c: CityCtx): void {
  c.d.fit("mirrors", c.nose, () => {
    const m = c.m();
    for (const s of [-1, 1]) {
      const at = (d: number, y: number, z: number): Vec3 => [c.nose - d, y, s * z];
      m.rod("frame", at(1.15, 2.6, 1.22), at(0.75, 2.55, 1.29), 0.028, 6);
      m.rod("frame", at(0.77, 2.555, 1.285), at(0.52, 2.34, 1.27), 0.028, 6);
      const [z0, z1] = onSide(s, 1.19, 1.344);
      const x = c.nose - 0.5;
      const side: Array<[number, number]> = [[x - 0.07, 1.86], [x + 0.03, 1.84], [x + 0.1, 1.94], [x + 0.11, 2.26], [x + 0.03, 2.38], [x - 0.07, 2.36]];
      m.sweep("frame", "z", side, z0, side, z1);
      block(m, "glass", x - 0.085, x - 0.06, 1.89, 2.33, ...onSide(s, 1.205, 1.33));
    }
  });
}

const PANE = { glass: [Y.sill, Y.head] as [number, number], inset: 0.012 };
const WINDOWS: Record<1 | -1, ReadonlyArray<readonly [number, number]>> = {
  1: [[1.53, 1.98], [2.1, 3.22], [4.74, 5.52], [5.54, 6.32], [7.84, 8.84], [8.86, 9.86], [11.54, 12.72], [14.24, 15.3], [15.32, 16.4], [16.42, 17.5]],
  [-1]: [[1.53, 1.98], [2.1, 3.38], [3.4, 4.68], [4.7, 5.98], [6.0, 7.28], [7.3, 8.58], [8.6, 9.86], [11.54, 12.72], [12.74, 13.92], [13.94, 15.12], [15.14, 16.32], [16.34, 17.5]],
};

function extras(c: CityCtx): void {
  const { x, d } = c;
  for (const s of [1, -1] as const) for (const [a, b] of WINDOWS[s]) d.pane(s, x(b), x(a), PANE);
  // the rear wheels' covers over their arches, a silver edge round each
  for (const a of AXLES.slice(1)) d.fit("wheel covers", x(a), () => {
    for (const s of [-1, 1]) {
      dome(c.m(), "silver", x(a), 0.68, 0.3, 1.18, s, HW - 0.01, HW + 0.02);
      dome(c.m(), "body", x(a), 0.645, 0.27, 1.145, s, HW - 0.005, HW + 0.03);
    }
  });
  for (const s of [-1, 1]) {
    d.sideShape(s, "body", [[x(1.1), Y.skirt], [x(0.45), 1.02], [x(0.3), 1.02], [x(0.1), Y.skirt]]);
    d.sideShape(s, "body", [[x(1.6), Y.arch[1]], [x(0.7), 2.45], [x(0.62), 2.5], [x(1.0), Y.arch[1]]]);
    for (const a of AXLES) d.sidePaint(s, "body", [x(a) - 0.5, x(a) + 0.5], [Y.line, 1.1]);
  }
  // the fairing's grilles: two rows of panels ahead, one pair of rows at the tail
  const cells = (u0: number, n: number, w: number): void => {
    for (let i = 0; i < n; i++) {
      const [a, b] = [u0 + i * w + 0.04, u0 + (i + 1) * w - 0.04];
      d.fit("fairing grilles", x((a + b) / 2), () => {
        for (const s of [-1, 1]) for (const [y0, y1] of [[2.96, 3.1], [3.13, 3.24]] as const) onPiece(c, s, "vent", [[a, y0], [b, y0], [b, y1], [a, y1]], 0.005);
      });
    }
  };
  cells(2.3, 8, 0.62);
  cells(15.2, 3, 0.62);
  d.fit("fairing lettering", x(8.95), () => { for (const s of [-1, 1]) sideText(c, s, "letter", "GLIDER", 8.95, 2.93, 0.24, 0.24, 0.006); });
  d.fit("fairing slashes", x(12.2), () => {
    // two slanted bars behind the joint, each cut at the fairing's edges
    const rows = [2.875, 2.94, 3.11, 3.25];
    for (const s of [-1, 1]) for (const u of [11.75, 12.4]) for (let i = 0; i + 1 < rows.length; i++) {
      const lean = (y: number): number => (y - rows[0]!) * 1.1;
      const [p, q] = [rows[i]! + 0.002, rows[i + 1]! - 0.002];
      onPiece(c, s, "letter", [[u + 0.42 - lean(p), p], [u + 0.86 - lean(p), p], [u + 0.86 - lean(q), q], [u + 0.42 - lean(q), q]], 0.006);
    }
  });
  d.fit("operator", x(2.5), () => { for (const s of [-1, 1]) sideText(c, s, "letter", "Translink", 2.62, 2.55, 0.12, 0.075, 0.006, 0.16); });
  mirrors(c);
}

/** The Exqui.City 18 on the kit's low floor. */
export function exquiCity18(base: WorldBusSpec): WorldBusSpec {
  const bz = HW - 0.05;
  return {
    ...base,
    height: Y.crown, floor: Y.floor, belt: 1.0, eave: Y.eave, tumble: 0.005, roofEdge: 0.5, wheelRadius: RADIUS,
    axles: [{ at: AXLES[0] }, { at: AXLES[1] }, { at: AXLES[2], drive: true }],
    bodies: [[0, JOINT[0]], [JOINT[1], L]],
    front: { from: 0.9, rake: 0.85, chamfer: [0.7, 0.45] }, rear: { from: 1.6, rake: 0.3, chamfer: [0.4, 0.3] },
    livery: {
      body: "#5a3cc0", band: "#121317", gloss: "#121317", silver: "#c6c9ce", vent: "#432c96", letter: "#eef0f3", red: "#d8291f",
      seam: "#34373d", lampGlass: "#c9d2d8", ecoGreen: "#58a846", bellows: "#a3a8ad",
    },
    paint: [
      [-1, L + 1, Y.skirt, Y.line, "silver"], [-1, L + 1, Y.line, Y.arch[0], "band"], [-1, L + 1, ...Y.arch, "silver"],
    ],
    door: { bottom: 0.3, top: 2.42, leafMat: "frame", panes: [[0.42, 2.34]], leaves: 2 },
    doors: DOORS, windows: [], displays: false, mirrors: "none",
    screen: { y0: 1.36, y1: 2.66, half: 0.95 }, back: { window: [1.6, 2.68, 0.85], lamps: 0.6 },
    bellows: { profile: [[-bz, 0.36], [bz, 0.36], [bz, 2.8], [bz - 0.12, 3.1], [bz - 0.4, 3.31], [-bz + 0.4, 3.31], [-bz + 0.12, 3.1], [-bz, 2.8]], folds: 16, depth: 0.04 },
    wheelCover: (m, s, x) => m.scope("cover", () => dome(m, "body", x, 0.47, 0.25, 0.98, s, HW - 0.03, HW - 0.004)),
    detail: true, faces: { front, rear }, extras,
  };
}
