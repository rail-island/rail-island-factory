// The Skoda 24Tr (docs/models/recognisable-buses.md): the trolleybus Skoda Electric built on the
// Irisbus Citybus 12M's body (citybus.ts) in 2003-2005, before the Citelis took over. The Citybus's
// ends, windows and doors; its own are the Skoda badge on a bare bumper, the traction container's
// bevelled hood over the front half of the roof with its raised lid, the two side boards over the
// rear half with the brake resistors between them, the poles standing in the gap, and louvres down
// both rear corners. Measured on the photographs in assets/skoda-24tr/. Heights are metres above the
// road, u metres from the nose, lat metres off an end's centre line.

import type { MeshBuilder, Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { CabNose, Pt } from "./cabNose.ts";
import type { CityCtx } from "./cityBuses.ts";
import type { WorldBusSpec } from "./worldBusKit.ts";
import { halfWidth } from "./busBody.ts";
import { stalkMirrors } from "./busFace.ts";
import { sideText } from "./busSideText.ts";
import { BAND, DOORS_12, DOOR_TOP, EAVE, FLOOR, MODULE, PANE, RED, ROOF, SILL, front, onSide, panel, rear, rectangle, roofHood, sides, type Citybus } from "./citybus.ts";
import { disc, letter } from "./facePatch.ts";
import { block } from "./vehicleParts.ts";

const LENGTH = 11.99;
/** The axles, 2.71 + 6.12 + 3.16 m (Czech Wikipedia). */
const AXLES = [2.71, 8.83] as const;

/** Where the poles turn: metres from the nose, and above the road. */
export const POLES = { at: 5.4, hinge: 3.42 } as const;

// --- the liveries ----------------------------------------------------------------------

interface Livery {
  colours: Record<string, string>;
  route: string;
  /** The running number: black or blue on the paint, or on a yellow plate; where on the front, if there. */
  number: string;
  ink: "ink" | "plateYellow";
  front?: number;
  mark?: "zlin" | "skoda";
}

/** Common to every livery. */
const COMMON = { band: "#1f2326", bumper: "#26282b", black: "#1c1e20", ventBar: "#4b5056", housing: "#aeb4b9", white: "#f6f6f3", signBlue: "#1d63b5", pole: "#8b949c", tip: "#d9c23c", gear: "#33363a", resistor: "#6b5a4a", ac: "#eef0ee" };

const LIVERIES: Record<string, Livery> = {
  // No. 203 and 205
  zlin: { colours: { body: "#f4ab17", red: "#1f5cb0", redDark: "#17427f", rail: "#f4ab17", line: "#c3d3e8", pod: "#f4ab17", module: "#f4ab17", seam: "#b57d0f", ink: "#1c2f63" }, route: "13 ZLIN", number: "203", ink: "ink", front: 0.86, mark: "zlin" },
  // No. 503
  plzen: { colours: { body: "#eff0ec", red: "#0f4a3a", redDark: "#0a3328", rail: "#3a9a45", line: "#dfe6e0", pod: "#eff0ec", module: "#eff0ec", seam: "#b9bbb9", ink: "#17181a" }, route: "11 BORY", number: "503", ink: "plateYellow", front: -0.58 },
  // No. 52
  marienbad: { colours: { body: "#e8931f", red: "#2a5db4", redDark: "#1d4283", rail: "#e8931f", line: "#b9c8e0", pod: "#f1f2f0", module: "#f1f2f0", seam: "#b9bbb9", ink: "#1c2f63" }, route: "3 CENTRUM", number: "52", ink: "ink" },
  // No. 51, the prototype, as it ran in Marianske Lazne
  prototype: { colours: { body: "#f1f1ec", red: "#f1f1ec", redDark: "#c9cac6", rail: "#f1f1ec", line: "#c9cac6", pod: "#f1f1ec", module: "#f1f1ec", seam: "#b9bbb9", ink: "#24549b" }, route: "5 PANSKA POLE", number: "51", ink: "plateYellow", front: 0.7, mark: "skoda" },
};

export const SKODA24_LIVERIES: ReadonlyArray<[string, string]> = [["zlin", "DSZO Zl\u00edn"], ["plzen", "PMDP Plze\u0148"], ["marienbad", "MDML 52"], ["prototype", "MDML 51"]];

// --- the marks -------------------------------------------------------------------------

/** The Zlin operator's mark, 0.36 m wide: two hooked arrows turning round a ring; as lines, one upper half and its half turn. */
const ZLIN_HALF: readonly Pt[] = [[-0.105, 0.052], [-0.18, 0.052], [-0.135, 0.115], [0.01, 0.115], [0.075, 0.09], [0.11, 0.03], [0.11, -0.052]];
export const ZLIN_MARK: ReadonlyArray<readonly Pt[]> = [
  ZLIN_HALF, ZLIN_HALF.map(([a, y]): Pt => [-a, -y]),
  [...disc(0.05, 10), disc(0.05, 10)[0]!],
];

/** The bars of `lines`, each a convex quad [a, y] about the origin, `w` wide, meeting at their joints without overlap in depth. */
export function bars(lines: ReadonlyArray<readonly Pt[]>, w: number, k = 1): Pt[][] {
  return lines.flatMap((line) => line.slice(1).map((q, i): Pt[] => {
    const p = line[i]!;
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const [dx, dy] = [((q[0] - p[0]) / l) * (w / 2), ((q[1] - p[1]) / l) * (w / 2)];
    const [x0, y0, x1, y1] = [p[0] * k - dx * 0.8, p[1] * k - dy * 0.8, q[0] * k + dx * 0.8, q[1] * k + dy * 0.8];
    return [[x0 + dy, y0 - dx], [x1 + dy, y1 - dx], [x1 - dy, y1 + dx], [x0 - dy, y0 + dx]];
  }));
}

export const fan = (ring: readonly Pt[]): Pt[] => ring.slice(1, -1).flatMap((p, i) => [ring[0]!, p, ring[i + 2]!]);

/** The winged arrow of the Skoda badge in a disc of radius 1: the arrow's shaft and head, three feathers. */
const ARROW: ReadonlyArray<Pt[]> = [
  [[-0.62, -0.5], [0.62, -0.5], [0.62, -0.28], [-0.62, -0.28]],
  [[-0.36, -0.28], [0.1, -0.28], [0.16, 0.16], [-0.1, 0.62]],
  [[-0.1, 0.62], [0.16, 0.16], [0.42, 0.34], [0.2, 0.68]],
  [[0.1, -0.28], [0.34, -0.28], [0.42, 0.34], [0.16, 0.16]],
];

export function badge(n: CabNose, r: number, y = 0.735, proud = 0): void {
  n.plate("chrome", 0, y, disc(r, 12), 0.032 + proud, 0.03);
  n.plate("frame", 0, y, disc(r * 0.8, 10), 0.036 + proud, 0.02);
  for (const p of ARROW) n.plate("chrome", 0, y, p.map(([a, y]): Pt => [a * r * 0.78, y * r * 0.78]), 0.04 + proud, 0.02);
}

// --- the ends --------------------------------------------------------------------------

function frontMarks(m: MeshBuilder, n: CabNose, l: Livery): void {
  m.scope("badge", () => badge(n, 0.078));
  // the plate's bare recess and the two towing covers beside it
  m.scope("plate recess", () => {
    n.plate("redDark", 0, 0.46, rectangle(0.62, 0.16), 0.02, 0.03);
    n.plate("red", 0, 0.46, rectangle(0.59, 0.13), 0.024, 0.02);
    for (const s of [-1, 1]) n.plate("housing", s * 0.4, 0.485, rectangle(0.05, 0.06), 0.024, 0.03);
  });
  m.scope("fog lamps", () => { for (const s of [-1, 1]) n.plate("lampHead", s * 0.86, 0.47, rectangle(0.14, 0.055), 0.026, 0.03); });
  if (l.mark === "zlin") m.scope("mark", () => n.decal("ink", bars(ZLIN_MARK, 0.014).flatMap(fan).map(([a, y]): Pt => [a - 0.02, y + 1.0]), 0.006));
  const at = l.front;
  if (at !== undefined) m.scope("number", () => {
    if (l.ink === "ink") return letter(m, n, "ink", l.number, at - 0.22, 0.95, 0.12, 0.006);
    panel(m, n, "plateYellow", at - 0.055 * l.number.length - 0.02, at + 0.055 * l.number.length + 0.02, 0.93, 1.08, 0.006);
    letter(m, n, "ink", l.number, at, 0.955, 0.1, 0.012);
  });
}

function rearMarks(m: MeshBuilder, n: CabNose, l: Livery): void {
  m.scope("number", () => letter(m, n, "ink", l.number, -0.62, 2.06, 0.11, 0.006));
}

/** Convex outlines [u, y] painted on side `sd`, `proud` off it, each within one straight piece of the section. */
export function paintSide(c: CityCtx, sd: number, mat: string, shapes: ReadonlyArray<readonly Pt[]>, proud: number): void {
  c.m().facets(mat, shapes.flatMap((p) => fan(p)).map(([u, y]): Vec3 => [c.x(u), y, sd * (halfWidth(c.frame.section, y) + proud)]), [0, 0, sd]);
}

// --- the sides -------------------------------------------------------------------------

function sideMarks(c: CityCtx, sd: number, l: Livery): void {
  // the corner's louvres: short level ones under the roof, long ones leaning up to the tail under them
  for (let i = 0; i < 4; i++) onSide(c, "louvres", "grille", sd, LENGTH - 0.7, LENGTH - 0.5, 2.38 + i * 0.075, 2.42 + i * 0.075, 0.01);
  c.d.fit("louvres", c.x(LENGTH - 0.58), () => paintSide(c, sd, "grille", Array.from({ length: 9 }, (_, i): Pt[] => {
    const y = 1.02 + i * 0.108;
    return [[LENGTH - 0.74, y], [LENGTH - 0.38, y + 0.13], [LENGTH - 0.38, y + 0.18], [LENGTH - 0.74, y + 0.05]];
  }), 0.003));
  if (l.mark === "zlin") c.d.fit("side mark", c.x(sd > 0 ? 4.1 : 5.7), () => {
    const u = sd > 0 ? 4.1 : 5.7;
    paintSide(c, sd, "ink", bars(ZLIN_MARK, 0.017, 1.1).map((q) => q.map(([a, y]): Pt => [u - sd * a, y + 1.05])), 0.006);
  });
  if (l.mark === "skoda") c.d.fit("side mark", c.x(sd > 0 ? 4.1 : 4.3), () => {
    const u = sd > 0 ? 4.1 : 4.3;
    paintSide(c, sd, "ink", [disc(0.13, 14).map(([a, y]): Pt => [u - sd * (a - 0.42), y + 1.06])], 0.006);
    paintSide(c, sd, "white", ARROW.map((p) => p.map(([a, y]): Pt => [u - sd * (a * 0.12 - 0.42), y * 0.12 + 1.06])), 0.011);
    sideText(c, sd, "ink", "SKODA", u - sd * 0.12, 0.97, 0.17, 0.12, 0.007);
  });
  const at = sd > 0 ? 2.12 : 0.92;
  c.d.fit("side number", c.x(at), () => sideText(c, sd, "ink", l.number, at, sd > 0 ? 1.12 : 1.05, 0.1, 0.06, 0.007));
}

// --- the roof --------------------------------------------------------------------------

/** A hood's outline [z, y]: upright-ish sides leaning in from `foot` to `top` with a bevelled shoulder. */
const hoodRing = (half: number, foot: number, top: number, lean: number): Ring => [[-half, foot], [half, foot], [half - lean, top - 0.05], [half - lean - 0.06, top], [-half + lean + 0.06, top], [-half + lean, top - 0.05]];

/** The roof; `acLift` raises the air conditioner for a body whose roof is higher (skoda24trCitelis.ts). */
export function roof(c: CityCtx, acLift = 0): void {
  const foot = 2.87;
  const TOP = 3.32;
  roofHood(c, "air conditioning", "ac", foot, [[0.66, 0.34, 2.97 + acLift], [0.78, 0.4, 3.04 + acLift], [1.12, 0.4, 3.05 + acLift], [1.22, 0.36, 2.98 + acLift]], [0.7, 1.2]);
  // the traction container's hood, its front sloping back, and the lid on it
  c.d.roofItem(c.x(5.0), c.x(1.35), -1.12, 1.12, foot, TOP, "pod");
  c.d.fit("traction container", c.x(3.2), () => {
    const m = c.m();
    m.sweep("pod", "x", hoodRing(1.14, foot, TOP, 0.08), c.x(5.0), hoodRing(1.14, foot, TOP, 0.08), c.x(1.6));
    m.sweep("pod", "x", hoodRing(1.14, foot, TOP, 0.08), c.x(1.61), hoodRing(0.94, foot, 3.02, 0.02), c.x(1.27));
    m.sweep("pod", "x", hoodRing(0.8, TOP - 0.02, TOP + 0.09, 0.04), c.x(4.94), hoodRing(0.8, TOP - 0.02, TOP + 0.09, 0.04), c.x(2.0));
    m.sweep("pod", "x", hoodRing(0.8, TOP - 0.02, TOP + 0.09, 0.04), c.x(2.01), hoodRing(0.7, TOP - 0.02, TOP + 0.03, 0.005), c.x(1.8));
  });
  // the side boards: beside the poles, and after a gap over the rear half, open between
  const board = (u0: number, u1: number, top: number): void => {
    for (const s of [-1, 1]) {
      c.d.roofItem(c.x(u1), c.x(u0), s > 0 ? 1.0 : -1.12, s > 0 ? 1.12 : -1.0, foot, top, "pod");
      c.d.fit("roof boards", c.x((u0 + u1) / 2), () => {
        const ring: Ring = ([[1.14, foot], [1.07, top - 0.03], [1.04, top], [0.98, top], [0.98, foot]] as Ring).map(([z, y]) => [s * z, y]);
        c.m().sweep("pod", "x", ring, c.x(u1), ring, c.x(u0));
      });
    }
  };
  board(4.99, 5.98, TOP);
  board(6.56, 11.0, 3.24);
  // the resistors and a converter between the boards
  const box = (group: string, mat: string, u0: number, u1: number, half: number, top: number): void => c.d.fit(group, c.x((u0 + u1) / 2), () => block(c.m(), mat, c.x(u1), c.x(u0), foot, top, -half, half));
  box("brake resistors", "resistor", 6.35, 7.55, 0.5, 3.14);
  c.d.fit("brake resistors", c.x(6.95), () => { for (let i = 0; i < 6; i++) block(c.m(), "gear", c.x(6.5 + i * 0.18) - 0.03, c.x(6.5 + i * 0.18) + 0.03, 3.1, 3.155, -0.46, 0.46); });
  box("converter", "ac", 8.3, 9.9, 0.55, 3.1);
}

/** The poles' gear in the gap: a dark base, and for each pole its turntable, the pair of springs and the cable loop; the hooks they are tied under. */
export function poleGear(c: CityCtx): void {
  const { at, hinge } = POLES;
  c.d.fit("pole base", c.x(at), () => {
    const m = c.m();
    const x = c.x(at);
    block(m, "gear", x - 0.4, x + 0.32, 2.87, 3.12, -0.6, 0.6);
    for (const s of [-1, 1]) {
      const z = s * 0.3;
      block(m, "gear", x - 0.1, x + 0.1, 3.1, hinge - 0.045, z - 0.09, z + 0.09);
      block(m, "resistor", x + 0.08, x + 0.26, 3.09, 3.36, z - 0.07, z + 0.07);
      for (const k of [-1, 1]) m.rod("gear", [x + 0.2, hinge - 0.09, z + k * 0.13], [x - 0.62, hinge - 0.01, z + k * 0.13], 0.03, 4);
      m.rod("gear", [x - 0.6, hinge - 0.012, z - 0.16], [x - 0.6, hinge - 0.012, z + 0.16], 0.022, 4);
      const loop: Pt[] = [[0.2, 3.34], [0.37, 3.42], [0.38, 3.18], [0.24, 3.0]];
      for (let i = 0; i + 1 < loop.length; i++) m.rod("rubber", [x + loop[i]![0], loop[i]![1], z], [x + loop[i + 1]![0], loop[i + 1]![1], z], 0.016, 4);
    }
  });
  const xh = c.x(10.6);
  c.d.fit("pole hooks", xh, () => {
    for (const s of [-1, 1]) {
      const pts: Pt[] = [[0.42, 2.87], [0.42, 3.6], [0.2, 3.64]];
      for (let i = 0; i + 1 < pts.length; i++) c.m().rod("frameSilver", [xh, pts[i]![1], s * pts[i]![0]], [xh, pts[i + 1]![1], s * pts[i + 1]![0]], 0.016, 4);
    }
  });
}

// --- the whole -------------------------------------------------------------------------

/** What the 24Tr sets over the low-floor city bus (worldBuses2.ts skoda24trSpec). */
export function skoda24trShape(livery: string): Partial<WorldBusSpec> {
  const l = LIVERIES[livery]!;
  const v: Citybus = { long: false, route: l.route, number: l.number, plate: "plate", own: {
    front: (m, n) => frontMarks(m, n, l), rear: (m, n) => rearMarks(m, n, l), side: (c, sd) => sideMarks(c, sd, l),
  } };
  const [f, r] = [front(v), rear(v)];
  return {
    length: LENGTH, width: 2.5, height: ROOF, floor: FLOOR, belt: 1.25, eave: EAVE, tumble: 0.05, roofEdge: 0.12,
    axles: [{ at: AXLES[0] }, { at: AXLES[1], drive: true }], wheelRadius: 0.48,
    front: { from: 1.0, rake: 0.12, chamfer: [0.28, 0.28] }, rear: { from: 2.25, rake: 0.13, chamfer: [0.28, 0.28] },
    livery: { ...COMMON, ...l.colours },
    paint: [
      [-1, LENGTH + 1, FLOOR, RED, "red"], [0.3, LENGTH - MODULE, SILL, BAND, "band"],
      [LENGTH - MODULE, LENGTH + 1, 0.89, 2.22, "module"],
    ],
    pane: PANE, windows: [], door: { bottom: 0.3, top: DOOR_TOP, leafMat: "frame", panes: [[0.42, 2.44]], leaves: 2 },
    doors: DOORS_12.map(([a, b]) => [a, b] as const),
    screen: { y0: 1.3, y1: 2.42, half: 1.15 }, back: { window: [2.27, 2.85, 1.0], lamps: 0.7 },
    trolley: { ...POLES, tip: "tip" },
    detail: true, displays: false, mirrors: "none",
    // every livery paints the same bands (finishParams), so the module is one even in the body's colour; the corner modules' paint carried across the tail between them
    faces: { front: f, rear: { ...r, bands: [[FLOOR, 0.66, "red"], [0.66, 0.89, "band"], [0.89, 2.22, "module"], [2.22, 2.9, "body"]] } },
    extras: (c, s) => {
      // the distant model's ends
      c.d.endPaint(1, 1.235, ROOF, "band");
      c.d.endPaint(-1, 0.66, 0.89, "band");
      sides(c, { length: LENGTH, doors: s.doors, axles: AXLES, bodies: [[0, LENGTH]] }, v);
      roof(c);
      poleGear(c);
      stalkMirrors(c, { back: 0.28, y: 2.5, head: 2.24, fwd: 0.34, w: 0.19, h: 0.44, mat: "frame" });
    },
  };
}
