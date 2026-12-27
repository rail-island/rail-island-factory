// The three-axle Solaris Urbino 15 of the third generation (docs/models/recognisable-buses.md),
// measured on the photographs in assets/solaris-urbino-15/: the windscreen whose lower edge hangs
// low at the kerb and sweeps up to the driver's side, the driver's window carrying the line on; a
// silver strip across the front that widens into an almond cluster of round lamps at each corner;
// the display in a dark cap over the roof's edge; a tail with one black rounded window from side to
// side over a silver lamp strip. PMDP Plzen's white and red. Heights are metres above the road, u
// metres from the nose.

import type { BusFace } from "./busFace.ts";
import type { CityCtx } from "./cityBuses.ts";
import type { CabNose, Pt } from "./cabNose.ts";
import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { DoorStyle, PaneStyle } from "./busAssembly.ts";
import { halfWidth } from "./busBody.ts";
import { edgeAt } from "./seriesCab.ts";
import { archBand, between, boxAt, displayOn, hatchLine, hungMirror, lensOn, lineOn, louvres, parkedWiper, rectOn, roundTop, sidePaint, sidePanel, writeOn } from "./busInk.ts";
import { worldBus, worldBusLod, type WorldBusSpec } from "./worldBusKit.ts";

const LENGTH = 14.59;
const FLOOR = 0.27;
const ROOF = 2.85;
/** The red skirt's edge, the window band. */
const SKIRT = 0.8;
const SILL = 1.28;
const HEAD = 2.43;

// --- the front ----------------------------------------------------------------------------

/** The windscreen's surround at its foot: low from the kerb corner to the lid's seam, an arch up over the lid, then level to the driver's corner. */
const foot = (lat: number): number => (lat <= -0.72 ? 0.99 : lat >= 0.2 ? 1.2 : 0.99 + 0.21 * Math.sin(((lat + 0.72) / 0.92) * (Math.PI / 2)));
/** The silver strip, by |lat|: its foot (the bumper's head) and its head; from 0.62 m out it is the lamp cluster, closing to a point at the corner. */
const STRIP_FOOT: Pt[] = [[0, 0.525], [0.62, 0.57], [0.95, 0.615], [1.12, 0.69], [1.24, 0.79]];
const STRIP_HEAD: Pt[] = [[0, 0.615], [0.6, 0.65], [0.64, 0.715], [0.95, 0.775], [1.24, 0.815]];
const stripFoot = (lat: number): number => edgeAt(STRIP_FOOT, Math.abs(lat));
const stripHead = (lat: number): number => edgeAt(STRIP_HEAD, Math.abs(lat));

/** The maker's sign: an S lying in an ellipse, each arm run into the middle. */
export function makersSign(n: CabNose, mat: string, lat: number, y: number, w: number, h: number, proud = 0.006): void {
  const half: Pt[] = [[0.42, 0.2], [0.22, 0.44], [-0.14, 0.5], [-0.42, 0.3], [-0.46, 0.06], [-0.3, -0.1], [0.12, -0.1]];
  for (const s of [1, -1]) for (let i = 0; i + 1 < half.length; i++) {
    const [a, b] = [half[i]!, half[i + 1]!].map(([p, q]): Pt => [lat + s * p * w, y + s * q * h]) as [Pt, Pt];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [ox, oy] = [(-(b[1] - a[1]) / l) * 0.011, ((b[0] - a[0]) / l) * 0.011];
    n.decal(mat, [[a[0] + ox, a[1] + oy], [a[0] - ox, a[1] - oy], [b[0] - ox, b[1] - oy], [a[0] + ox, a[1] + oy], [b[0] - ox, b[1] - oy], [b[0] + ox, b[1] + oy]], proud);
  }
}

function frontFittings(m: MeshBuilder, n: CabNose): void {
  m.scope("seams", () => {
    lineOn(n, "seam", [[-0.7, 0.71], [-0.72, 0.985]], 0.011, 0.005);
    lineOn(n, "seam", [[0.6, 0.66], [0.62, 1.195]], 0.011, 0.005);
  });
  m.scope("lettering", () => {
    writeOn(n, "ink", "SOLARIS", 0, 0.545, 0.05, 0.055, 0.005, 0.011, true);
    makersSign(n, "ink", 0, 0.8, 0.25, 0.14);
    writeOn(n, "ink", "501", -0.97, 0.87, 0.08, 0.048, 0.016, 0.016);
  });
  m.scope("fleet number", () => rectOn(n, "numberPlate", -1.08, -0.86, 0.85, 0.965, 0.006, 2));
  // four round lamps in each cluster, the indicator low beside the position lamp at the corner
  for (const s of [-1, 1]) m.scope(s > 0 ? "left lamps" : "right lamps", () => {
    for (const [lat, y, r, mat] of [[0.71, 0.64, 0.042, "lampHead"], [0.83, 0.655, 0.05, "lampHead"], [0.955, 0.69, 0.056, "lampHead"], [1.065, 0.695, 0.036, "lampAmber"], [1.1, 0.755, 0.03, "lampHead"]] as const) lensOn(n, mat, s * lat, y, r, "lampRim", 8);
  });
  m.scope("plate", () => {
    n.plate("black", 0, 0.385, boxAt(0.56, 0.15), 0.014, 0.05);
    n.plate("plate", 0, 0.385, boxAt(0.52, 0.11), 0.021, 0.03);
  });
  m.scope("display", () => displayOn(n, -0.2, 2.545, 1.4, 0.22, [["41", -0.52, -0.07, 0.14, 0.085], ["HUSOVA", 0.12, -0.07, 0.14, 0.085]], 0.012, "displayGrey"));
  for (const s of [-1, 1]) m.scope("roof lamps", () => { n.plate("lampRim", s * 1.05, 2.66, boxAt(0.06, 0.04), 0.012, 0.04); });
  m.scope("wipers", () => {
    parkedWiper(m, n, [-0.8, 1.04], [-0.86, 1.12], [-0.22, 1.86]);
    parkedWiper(m, n, [0.55, 1.24], [0.62, 1.3], [-0.02, 1.86]);
  });
}

const FRONT: BusFace = {
  bands: [[FLOOR, SKIRT, "red"], [SKIRT, 0.99, "body"], [0.99, HEAD - 0.05, "band"], [HEAD - 0.05, 2.7, "cap"]],
  roof: "cap",
  face: {
    dJoin: 0.9, dSide: 0.38, joinBack: [[FLOOR, 0.47], [2.6, 0.47], [2.82, 0.62], [ROOF, 0.9]],
    profile: [[FLOOR, 0.06], [0.36, 0.01], [0.46, 0], [1.0, 0.025], [2.38, 0.13], [2.62, 0.155], [2.74, 0.21], [2.82, 0.33], [ROOF, 0.62]],
    corner: [[FLOOR, 0.36], [2.62, 0.32], [ROOF, 0.4]],
    cornerDepth: [[FLOOR, 0.27], [1.2, 0.27], [2.38, 0.2], [2.82, 0.18], [ROOF, 0.14]],
    bulge: 0.1, cols: [3, 4, 1, 1], tolerance: 0.035,
    rows: [0.46, 0.99, 1.7, 2.38, 2.7], roofFrom: 2.7,
    panes: [],
    layers: [
      between("body", "panels", [0.52, 1.21], stripFoot, foot),
      between("silver", "lamp strip", [0.52, 0.82], stripFoot, stripHead, 2),
      between("glass", "windscreen", [1.04, 2.34], (l) => foot(l) + 0.06, () => 2.34, 1.75),
      between("displayGlass", "display glass", [2.41, 2.7], (l) => 2.41 + Math.max(0, Math.abs(l) - 1.0) * 0.4, roundTop(2.69, 1.1, 0.12), 2),
    ],
    fittings: frontFittings,
  },
};

// --- the tail ---------------------------------------------------------------------------------

function rearFittings(m: MeshBuilder, n: CabNose): void {
  m.scope("window seam", () => lineOn(n, "frameGrey", [[-0.72, 1.32], [-0.72, 1.95], [-0.72, 2.58], [-0.72, 2.7]], 0.02, 0.009));
  m.scope("rear route display", () => displayOn(n, -0.08, 2.5, 0.36, 0.22, [["41", 0, -0.07, 0.14, 0.09]], 0.012, "displayGrey"));
  m.scope("lettering", () => {
    writeOn(n, "ink", "SOLARIS", 0, 0.645, 0.045, 0.05, 0.005, 0.011);
    writeOn(n, "ink", "URBINO 15", 0.84, 1.21, 0.045, 0.045, 0.005, 0.008);
  });
  m.scope("plate", () => {
    n.plate("black", 0, 0.45, boxAt(0.6, 0.17), 0.014, 0.05);
    n.plate("plate", 0, 0.45, boxAt(0.52, 0.11), 0.021, 0.03);
  });
  for (const s of [-1, 1]) m.scope(s > 0 ? "right lamps" : "left lamps", () => {
    lensOn(n, "lampAmber", s * 1.07, 0.69, 0.06, "lampRim", 10);
    for (const [lat, mat] of [[0.86, "lampRed"], [0.74, "lampHead"], [0.62, "lampRed"]] as const) lensOn(n, mat, s * lat, 0.67, 0.044, "lampRim", 8);
    lensOn(n, "lampRed", s * 1.03, 2.61, 0.06, "black", 8);
    lensOn(n, "lampAmber", s * 1.04, 2.46, 0.06, "black", 8);
    rectOn(n, "reflector", s * 1.09 - 0.035, s * 1.09 + 0.035, 0.36, 0.43, 0.006);
  });
}

const REAR: BusFace = {
  bands: [[FLOOR, 2.7, "red"]],
  roof: "roof",
  face: {
    dJoin: 0.6, dSide: 0.18, joinBack: [[FLOOR, 0.2], [2.6, 0.2], [2.82, 0.34], [ROOF, 0.6]],
    profile: [[FLOOR, 0.05], [0.4, 0], [0.61, 0], [2.6, 0.04], [2.72, 0.07], [2.82, 0.15], [ROOF, 0.38]],
    corner: [[FLOOR, 0.14], [2.6, 0.14], [ROOF, 0.24]], cornerDepth: [[FLOOR, 0.1], [2.6, 0.1], [ROOF, 0.12]],
    bulge: 0.03, cols: [2, 2, 1, 1], tolerance: 0.05,
    rows: [0.4, 0.61, 1.3, 2.6, 2.76], roofFrom: 2.76,
    panes: [],
    layers: [
      between("body", "engine lid", [0.7, 1.3], () => 0.7, () => 1.3, 1.25),
      between("silver", "lamp strip", [0.61, 0.78], () => 0.61, (l) => (Math.abs(l) > 0.96 ? 0.77 : 0.72), 1.25),
      between("rearGlass", "rear window", [1.3, 2.75], () => 1.3, roundTop(2.74, 1.18, 0.16), 1.25),
    ],
    fittings: rearFittings,
  },
};

// --- the sides and the roof ---------------------------------------------------------------------

const PANE: PaneStyle = { glass: [SILL + 0.05, HEAD - 0.05], inset: 0.015, glassMat: "glass" };
const DOOR: DoorStyle = { bottom: 0.32, top: 2.37, leafMat: "frame", panes: [[0.44, 2.3]], leaves: 2 };
/** The windows as photographed, those with a vent's rail marked. */
const LEFT: ReadonlyArray<readonly [number, number, boolean?]> = [[2.02, 3.36], [3.41, 4.42, true], [4.47, 5.68, true], [5.73, 7.09], [7.14, 8.53, true], [8.58, 9.72, true], [9.77, 11.17], [11.22, 12.9, true]];
const RIGHT: ReadonlyArray<readonly [number, number, boolean?]> = [[1.95, 3.41], [3.46, 4.56, true], [4.61, 5.66, true], [7.2, 8.69], [8.74, 9.76, true], [9.82, 11.15], [11.2, 12.24, true], [13.78, 14.33]];

function sides(c: CityCtx, s: WorldBusSpec): void {
  for (const sd of [-1, 1]) {
    for (const [a, b, vent] of sd > 0 ? RIGHT : LEFT) {
      c.d.pane(sd, c.x(b), c.x(a), PANE);
      if (vent) sidePaint(c, "vent rails", "frameGrey", sd, a + 0.04, b - 0.04, 2.08, 2.1, 0.03);
    }
    sidePaint(c, "gutters", "seam", sd, 0.5, LENGTH - 0.25, HEAD + 0.002, HEAD + 0.016);
  }
  // the red carried round each wheel arch
  for (const a of s.axles) archBand(c, "red", a.at, s.wheelRadius, 0.12);
  // the driver's window deeper than the rest, its sill climbing to the others' line: the front's sweep carried on
  c.d.pane(-1, c.x(1.97), c.x(0.5), { ...PANE, glass: [1.36, HEAD - 0.05] });
  c.d.fit("driver's window", c.x(1.2), () => {
    const at = (proud: number) => ([u, y]: readonly [number, number]): Vec3 => [c.x(u), y, -(halfWidth(c.frame.section, y) + proud)];
    c.m().facets("band", ([[0.47, 1.205], [1.62, SILL + 0.004], [0.47, SILL + 0.004]] as const).map(at(0.005)), [0, 0, -1]);
    c.m().slab("glass", ([[0.515, 1.262], [1.55, 1.332], [1.55, 1.352], [0.515, 1.352]] as const).map(at(0.0185)), [0, 0, 0.0385]);
  });
  sidePanel(c, "driver's window", "frame", -1, 1.1, 1.13, 1.55, 2.2, 0.032);
  sidePanel(c, "driver's window", "frame", -1, 1.1, 1.56, 2.2, 2.23, 0.032);
  hatchLine(c, -1, 0.52, 1.9, 0.36, 1.13);
  sidePaint(c, "front post", "band", 1, 0.47, 0.505, 0.99, SILL + 0.01);
  // the engine's tower in the left rear corner: louvres as tall as the windows
  louvres(c, -1, "grille", "slat", 12.98, 14.33, SILL + 0.05, HEAD - 0.05, 14);
  hatchLine(c, -1, 13.0, 14.3, 0.84, 1.18);
  hatchLine(c, -1, 1.55, 2.05, HEAD + 0.03, 2.59);
  // a repeater behind the front wheel arch
  for (const sd of [-1, 1]) sidePanel(c, "repeaters", "marker", sd, 2.02, 2.1, 1.12, 1.17, 0.02);
}

/** The air conditioner just behind the front: a rounded white housing, its front in slotted slopes. */
function conditioner(c: CityCtx): void {
  const [xb, xa] = [c.x(0.62), c.x(2.75)];
  c.d.roofItem(xa, xb - 0.2, -0.78, 0.78, ROOF - 0.1, 3.1, "roof");
  c.d.fit("air conditioning", (xa + xb) / 2, () => {
    const m = c.m();
    const sect = (h: number, w: number): Array<[number, number]> => [[-w, ROOF - 0.14], [w, ROOF - 0.14], [w, ROOF + h * 0.55], [w - 0.12, ROOF + h * 0.9], [w * 0.5, ROOF + h], [-w * 0.5, ROOF + h], [-w + 0.12, ROOF + h * 0.9], [-w, ROOF + h * 0.55]];
    m.sweep("roof", "x", sect(0.25, 0.8), xa + 0.1, sect(0.25, 0.8), xb - 0.5);
    m.sweep("roof", "x", sect(0.25, 0.8), xb - 0.5, sect(0.02, 0.72), xb);
    m.sweep("roof", "x", sect(0.16, 0.74), xa, sect(0.25, 0.8), xa + 0.1);
    // the black slots in its sloping front
    const at = (t: number, z: number): Vec3 => [xb - 0.5 + 0.5 * t, ROOF + 0.25 - 0.23 * t + 0.005, z];
    for (const s of [-1, 1]) for (const [z0, z1] of [[0.03, 0.17], [0.21, 0.37]] as const) m.facets("black", [at(0.12, s * z0), at(0.62, s * z0), at(0.62, s * z1), at(0.12, s * z0), at(0.62, s * z1), at(0.12, s * z1)], [0.4, 1, 0]);
    for (const s of [-1, 1]) {
      const p = (u: number, y: number): Vec3 => [xb - u, ROOF + y, s * 0.804];
      m.facets("black", [p(1, 0.06), p(0.62, 0.06), p(0.72, 0.12), p(1, 0.06), p(0.72, 0.12), p(1, 0.12)], [0, 0, s]);
    }
  });
}

export function urbino15Spec(): WorldBusSpec {
  return {
    kind: "city", length: LENGTH, width: 2.55, height: ROOF, floor: FLOOR, belt: 1.05, eave: 2.6, tumble: 0.03, roofEdge: 0.24,
    front: { from: 1.0, rake: 0.13, chamfer: [0.37, 0.34] }, rear: { from: 2.55, rake: 0.04, chamfer: [0.1, 0.14] },
    // 2.70 + 6.80 + 1.69 + 3.40 m (cs.wikipedia); the third axle trails on single tyres
    axles: [{ at: 2.7 }, { at: 9.5, dual: true, drive: true }, { at: 11.19, dual: false }], wheelRadius: 0.48,
    livery: {
      body: "#efefeb", red: "#c4262e", roof: "#f5f5f2", band: "#17191c", cap: "#2f3337", displayGlass: "#14171b", displayGrey: "#3d444a", rearGlass: "#15181c",
      silver: "#a9aeb3", lampRim: "#d5d9dc", seam: "#73777b", ink: "#1f2226", numberPlate: "#e9c62e", frameGrey: "#4a4f54", slat: "#6b7076", signText: "#bfd63a",
    },
    paint: [
      [-1, LENGTH + 1, FLOOR, SKIRT, "red"], [-1, LENGTH + 1, SILL, HEAD, "band"], [-1, LENGTH + 1, HEAD, 2.64, "red"], [-1, LENGTH + 1, 2.64, 3, "roof"],
    ],
    pane: PANE, windows: [], pitch: 1.4,
    door: DOOR, doors: [[0.5, 1.85], [5.73, 7.13], [12.31, 13.72]],
    screen: { y0: 1.1, y1: 2.36, half: 1.2 }, lamps: { kind: "corner", y0: 0.6, y1: 0.75 }, back: { window: [1.32, 2.7, 1.13], lamps: 0.62 },
    mirrors: "none", displays: false, detail: true,
    faces: { front: FRONT, rear: REAR },
    extras: (c, s) => {
      c.d.endPaint(1, SKIRT, 1.05, "body");
      c.d.endPaint(1, HEAD - 0.05, ROOF, "cap");
      c.d.endPaint(-1, 0.62, 1.3, "body");
      sides(c, s);
      sidePanel(c, "side route display", "displayGrey", 1, 2.02, 2.95, 2.13, 2.34, 0.034);
      sidePanel(c, "side route display", "signText", 1, 2.1, 2.87, 2.2, 2.27, 0.038);
      conditioner(c);
      hungMirror(c, 1, { y: 2.6, from: 0.56, fwd: 0.16, w: 0.2, h: 0.5, r: 0.08 });
      hungMirror(c, -1, { y: 2.5, from: 0.56, fwd: 0.05, w: 0.2, h: 0.5, r: 0.08 });
    },
  };
}

export function solarisUrbino15(): MeshBuilder { return worldBus(urbino15Spec()); }
export function solarisUrbino15Lod(): MeshBuilder { return worldBusLod(urbino15Spec()); }
