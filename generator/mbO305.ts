// The Mercedes-Benz O 305 with the body of the first German standard city bus (VOEV-I): its curved
// ends, side glazing, paint and roof (docs/models/recognisable-buses.md), measured on the photographs in
// assets/mb-o305/. Heights are metres above the road, u metres from the nose, d metres back from an
// end's tip, lat metres off the centre line, the viewer's right positive.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { CabNose, Pt } from "./cabNose.ts";
import type { PaneStyle } from "./busAssembly.ts";
import type { BusFace } from "./busFace.ts";
import type { CityCtx } from "./cityBuses.ts";
import type { WorldBusSpec } from "./worldBusKit.ts";
import { disc, letter, patch, rail, rounded } from "./facePatch.ts";
import { block } from "./vehicleParts.ts";
import { bar, lay, rect, roundLamp, seam, sideText, sideWindow, strip, wrap } from "./busTrim.ts";

/** The body's lines: the floor, the red band, the rub strip, the windows, the gutter, the visor's foot. */
const L = { floor: 0.27, red: [0.42, 0.72], rub: 0.955, sill: 1.6, head: 2.58, gutter: 2.65, visor: 2.45, crown: 2.94 } as const;

/** The school bus HP-WM 110 at Heppenheim: ivory, the skirt band, the bumper, the visor and the roof dark red. */
const LIVERY = {
  body: "#efe5bd", red: "#7f1f30", seam: "#8d8566", rub: "#3d3e40", mesh: "#6d6750", star: "#80868b", chrome: "#a3a9ae", blind: "#d9552c", blindInk: "#2a1a16",
  glassSign: "#b9c6cf", ink: "#35503f", rim: "#7a2833", hub: "#5c1f29", archTrim: "#26272a",
};

const front: BusFace = {
  bands: [[L.floor, L.red[0], "body"], [L.red[0], L.red[1], "red"], [L.red[1], L.visor, "body"], [L.visor, 2.74, "red"]], roof: "red",
  face: {
    dJoin: 0.85, joinBack: [[L.floor, 0.29], [2.74, 0.29], [2.85, 0.4], [L.crown, 0.85]], dSide: 0.27,
    // upright below, the windscreen leaning back under the visor, which stands out over it
    profile: [[L.floor, 0.05], [0.42, 0], [0.72, 0], [0.735, 0.022], [1.36, 0.035], [2.385, 0.125], [2.45, 0.03], [2.74, 0.04], [2.85, 0.07], [L.crown, 0.78]],
    corner: [[L.floor, 0.2], [2.74, 0.2], [L.crown, 0.3]], cornerDepth: [[L.floor, 0.18], [1.36, 0.17], [2.385, 0.1], [2.45, 0.18], [2.74, 0.18], [L.crown, 0.06]],
    bulge: 0.055, cols: [2, 3, 1, 1], tolerance: 0.03, roofFrom: 2.74,
    rows: [0.42, 0.72, 0.735, 1.36, 2.385, 2.45, 2.85],
    panes: [],
    layers: [
      { name: "door header", mat: "body", where: { side: true, y: [L.visor, L.gutter] }, inside: (q) => q.side && q.y >= L.visor && q.y <= L.gutter },
    ],
  },
};

const mirrored = (pts: readonly Pt[], s: number): Pt[] => (s > 0 ? [...pts] : pts.map(([a, y]): Pt => [-a, y]).reverse());

/** The star in its ring. */
function star(m: MeshBuilder, n: CabNose, y: number, r: number): void {
  m.scope("star", () => {
    n.plate("star", 0, y, disc(r, 14), 0.02, 0.05);
    n.plate("body", 0, y, disc(r * 0.86, 14), 0.024, 0.02);
    for (const deg of [90, 210, 330]) {
      const [c, s] = [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];
      const at = (t: number, w: number): Pt => [(c * t - s * w) * r, (s * t + c * w) * r];
      n.plate("star", 0, y, [at(-0.08, 0), at(0.12, -0.13), at(0.9, -0.02), at(0.9, 0.02), at(0.12, 0.13)], 0.03, 0.012);
    }
  });
}

/** A windscreen wiper, foot to blade. */
function wiper(m: MeshBuilder, n: CabNose, foot: Pt, joint: Pt, blade: readonly [Pt, Pt]): void {
  const off = ([lat, y]: Pt, k: number): Vec3 => { const f = n.frameAt(lat, y); return [f.p[0] + f.n[0] * k, f.p[1] + f.n[1] * k, f.p[2] + f.n[2] * k]; };
  m.rod("black", off(foot, 0.03), off(joint, 0.045), 0.013, 4);
  m.rod("rubber", off(blade[0], 0.022), off(blade[1], 0.022), 0.012, 4);
}

function frontFittings(m: MeshBuilder, n: CabNose): void {
  m.scope("display", () => {
    lay(m, n, "black", rounded([-0.56, 0.56], [2.475, 2.8], 0.06, 0.06), 0.012);
    lay(m, n, "blind", rounded([-0.51, 0.51], [2.515, 2.76], 0.02, 0.02, 1), 0.018);
    letter(m, n, "blindInk", "Schulbus", 0.12, 2.58, 0.118, 0.022);
    // the two children of the school bus sign
    for (const [l, h] of [[-0.44, 0.12], [-0.35, 0.09]] as const) {
      lay(m, n, "blindInk", [[l - 0.045, 2.56], [l + 0.045, 2.56], [l, 2.56 + h]], 0.021);
      lay(m, n, "blindInk", rounded([l - 0.026, l + 0.026], [2.555 + h, 2.6 + h], 0.018, 0.018, 1), 0.021);
    }
  });
  m.scope("windscreen", () => {
    lay(m, n, "black", rounded([-1.09, 1.09], [1.395, 2.38], [0.13, 0.13, 0.38, 0.38], [0.13, 0.13, 0.32, 0.32], 4), 0.005);
    for (const s of [-1, 1]) lay(m, n, "glass", mirrored(rounded([0.03, 1.06], [1.425, 2.355], [0.02, 0.1, 0.35, 0.02], [0.02, 0.1, 0.29, 0.02], 2), s), 0.009);
  });
  // the chrome moulding under the windscreen
  m.scope("moulding", () => rail(m, n, "chrome", [[1.35, -0.004], [1.355, 0.014], [1.38, 0.014], [1.385, -0.004]], 2));
  m.scope("air slots", () => { for (const l of [-0.62, 0.62]) bar(m, n, "black", [l - 0.17, l + 0.17], [2.405, 2.43], 0.012); });
  n.plate("black", 0, 1.245, disc(0.04, 10), 0.014, 0.04);
  m.scope("slats", () => {
    for (let i = 0; i < 4; i++) bar(m, n, "seam", [-0.25, 0.25], [1.012 + i * 0.045, 1.026 + i * 0.045], 0.004);
    for (const l of [-0.255, 0.255]) bar(m, n, "seam", [l - 0.005, l + 0.005], [1.0, 1.17], 0.004);
  });
  star(m, n, 0.845, 0.13);
  m.scope("plate", () => {
    n.plate("plate", -0.41, 0.83, rect(0.46, 0.105), 0.016, 0.04);
    letter(m, n, "black", "HP WM110", -0.41, 0.796, 0.066, 0.02);
  });
  seam(m, n, [[-1.05, 0.97], [1.05, 0.97]], 0.008);
  for (const s of [-1, 1]) m.scope(s > 0 ? "left lamps" : "right lamps", () => {
    roundLamp(n, s * 0.93, 0.86, 0.118, "lampHead", "chrome", 14, 0.03);
    // the fog lamp in its round recess in the bumper, the bumper's opening beside the coupling
    n.plate("black", s * 0.93, 0.565, disc(0.098, 12), 0.008, 0.04);
    roundLamp(n, s * 0.93, 0.565, 0.074, "lampHead", "chrome", 10, 0.014);
    lay(m, n, "black", mirrored([[0.26, 0.5], [0.54, 0.5], [0.57, 0.53], [0.57, 0.62], [0.26, 0.62]], s), 0.006);
    // the indicator on the corner, in a black housing
    const u = (a: number, b: number, y0: number, y1: number): Pt[] => (s > 0 ? [[a, y0], [b, y0], [b, y1], [a, y1]] : [[-b, y0], [-a, y0], [-a, y1], [-b, y1]]);
    patch(m, n, "black", u(1.42, 1.94, 1.05, 1.275), 0.014);
    patch(m, n, "lampAmber", u(1.47, 1.9, 1.07, 1.255), 0.028);
  });
  m.scope("tow coupling", () => {
    lay(m, n, "black", [[-0.13, 0.43], [0.13, 0.43], [0.13, 0.7], [-0.13, 0.7]], 0.006);
    n.plate("under", 0, 0.55, disc(0.055, 8), 0.03, 0.04);
    n.plate("under", 0, 0.62, rect(0.16, 0.05), 0.022, 0.04);
  });
  m.scope("wipers", () => {
    wiper(m, n, [-0.56, 1.375], [-0.17, 1.87], [[-0.2, 1.52], [-0.1, 2.2]]);
    wiper(m, n, [0.56, 1.375], [0.15, 1.87], [[0.16, 1.52], [0.09, 2.2]]);
  });
}

const rear: BusFace = {
  bands: [[L.floor, L.red[0], "body"], [L.red[0], L.red[1], "red"], [L.red[1], L.gutter, "body"], [L.gutter, 2.74, "red"]], roof: "red",
  face: {
    dJoin: 1.0, joinBack: [[L.floor, 0.6], [2.74, 0.6], [2.86, 0.69], [L.crown, 1.0]], dSide: 0.58,
    profile: [[L.floor, 0.04], [0.42, 0], [1.24, 0], [1.3, 0.012], [1.68, 0.02], [2.6, 0.075], [2.74, 0.09], [2.86, 0.13], [L.crown, 0.93]],
    corner: [[L.floor, 0.3], [2.74, 0.3], [L.crown, 0.36]], cornerDepth: [[L.floor, 0.3], [2.6, 0.28], [2.74, 0.26], [L.crown, 0.06]],
    bulge: 0.03, cols: [2, 4, 1, 1], tolerance: 0.03, roofFrom: 2.74,
    rows: [1.24, 1.3, 1.68, 2.6, 2.86],
    // the corner panels under the windows stand out over the flap
    reshape: (lat, y, d) => (lat > 0.86 && y < 1.27 ? Math.max(0, d - 0.03) : d),
    panes: [],
  },
};

function rearFittings(m: MeshBuilder, n: CabNose): void {
  // a wide middle window, and one round either corner
  m.scope("rear windows", () => {
    const pane = (a: number, b: number, s: number): void => {
      for (const [mat, g, r, proud] of [["black", 0, 0.12, 0.005], ["glass", 0.03, 0.09, 0.009]] as const) wrap(m, n, mat, mirrored(rounded([a + g, b - g], [1.7 + g, 2.6 - g], r, r, 2), s), proud);
    };
    pane(-0.81, 0.81, 1);
    for (const s of [-1, 1]) pane(0.88, 1.5, s);
  });
  m.scope("gutters", () => { for (const s of [-1, 1]) patch(m, n, "rub", mirrored([[2, 2.638], [4, 2.638], [4, 2.67], [2, 2.67]], s), 0.016); });
  m.scope("route number", () => {
    lay(m, n, "black", rounded([-0.15, 0.15], [2.635, 2.84], 0.06, 0.06), 0.012);
    lay(m, n, "glassSign", rounded([-0.12, 0.12], [2.662, 2.813], 0.045, 0.045), 0.018);
  });
  m.scope("engine flap", () => {
    for (const s of [-1, 1]) {
      bar(m, n, "rubber", [s * 0.825 - 0.014, s * 0.825 + 0.014], [0.3, 1.67], 0.012);
      for (let i = 0; i < 3; i++) bar(m, n, "seam", [s * 0.65 - 0.12, s * 0.65 + 0.12], [1.47 + i * 0.045, 1.488 + i * 0.045], 0.004);
    }
    seam(m, n, [[-0.8, 1.345], [0.8, 1.345]], 0.012);
    n.plate("black", 0, 0.605, rect(0.28, 0.06), 0.03, 0.06);
  });
  n.plate("plate", 0, 0.505, rect(0.52, 0.11), 0.018, 0.04);
  letter(m, n, "black", "HP WM110", 0, 0.47, 0.07, 0.022);
  for (const s of [-1, 1]) m.scope(s > 0 ? "right lamps" : "left lamps", () => {
    const l = s * 0.93;
    n.plate("black", l, 1.13, rect(0.095, 0.22), 0.012, 0.05);
    n.plate("lampAmber", l, 1.13, rect(0.072, 0.195), 0.022, 0.03);
    for (const [y, mat] of [[0.94, "lampRed"], [0.785, "lampRed"], ...(s < 0 ? [[0.63, "lampHead"] as const] : []), [0.45, "lampRed"]] as Array<[number, string]>) roundLamp(n, l, y, 0.064, mat);
  });
}

const PANE: PaneStyle = { glass: [L.sill + 0.03, L.head - 0.03], surround: [L.sill, L.head], inset: 0.03, round: 0.1, surroundMat: "rubber" };

/** The windows, the mouldings, the flaps, the route box and hatches on the roof, the mirrors. */
function details(c: CityCtx, s: WorldBusSpec): void {
  // the driver's window; then alike on both sides, the door side's row broken by the middle door
  const right: ReadonlyArray<readonly [number, number]> = [[1.74, 3.2], [3.27, 4.66], [4.73, 6.06], [7.55, 8.95], [9.03, 10.33]];
  const left: ReadonlyArray<readonly [number, number]> = [[0.34, 1.68], [1.76, 3.2], [3.27, 4.66], [4.73, 6.06], [6.13, 7.48], [7.55, 8.95], [9.03, 10.33]];
  for (const sd of [-1, 1]) {
    for (const [a, b] of sd > 0 ? right : left) sideWindow(c, sd, [a + 0.03, b - 0.03], [L.sill + 0.03, L.head - 0.03], [0.1, 0.1, 0.1, 0.1], [0.1, 0.1, 0.1, 0.1], 0.03, 2);
    strip(c, "window vents", "chrome", sd, [9.07, 10.29], [2.34, 2.37], 0.03);
    // the gutter and the rub strip with its bright line, clear of the doors and the arches
    strip(c, "gutters", "rub", sd, [0.31, 10.4], [L.gutter - 0.012, L.gutter + 0.02], 0.016);
    strip(c, "gutters", "chrome", sd, [0.31, 10.4], [L.gutter - 0.001, L.gutter + 0.011], 0.022);
    for (const [a, b] of sd > 0 ? [[1.72, 1.99], [3.21, 6.09], [8.81, 10.4]] as const : [[1.72, 1.99], [3.21, 7.59], [8.81, 10.4]] as const) {
      strip(c, "rub strips", "rub", sd, [a, b], [L.rub, L.rub + 0.04], 0.014);
      strip(c, "rub strips", "chrome", sd, [a, b], [L.rub + 0.013, L.rub + 0.027], 0.02);
    }
    strip(c, "panel joints", "rubber", sd, [10.37, 10.385], [L.rub + 0.05, 1.57], 0.008);
    for (const u of [3.95, 9.35]) strip(c, "side lamps", "marker", sd, [u, u + 0.09], [0.76, 0.8], 0.016);
  }
  // the driver's side: the rubbers either side of the cab's panel and its flap
  for (const u of [0.31, 1.695]) strip(c, "panel joints", "rubber", -1, [u, u + 0.016], [0.29, 1.56], 0.008);
  for (const [a, b, y0, y1] of [[0.72, 1.62, 1.36, 1.372], [0.72, 0.732, 0.75, 1.36], [1.608, 1.62, 0.75, 1.36]] as const) strip(c, "cab flap", "seam", -1, [a, b], [y0, y1], 0.006);
  strip(c, "cab flap", "chrome", -1, [1.18, 1.32], [0.77, 0.8], 0.016);
  for (const [a, b] of [[3.7, 4.2]] as const) for (const [u0, u1, y0, y1] of [[a, b, 0.74, 0.748], [a, b, 0.935, 0.943], [a, a + 0.008, 0.748, 0.935], [b - 0.008, b, 0.748, 0.935]] as const) strip(c, "flaps", "seam", -1, [u0, u1], [y0, y1], 0.005);
  // the door side: the red strips and words over the doors, the engine's grille
  for (const [i, [a, b]] of s.doors.entries()) {
    strip(c, "door headers", "red", 1, [Math.max(a, 0.31), b], [2.475, 2.5], 0.008);
    sideText(c, "ink", i ? "AUSSTIEG" : "EINSTIEG", 1, (a + b) / 2, 2.53, 0.085, 0.005);
  }
  strip(c, "engine grille", "mesh", 1, [9.84, 10.38], [0.4, 0.82], 0.01);
  c.d.sidePaint(1, "mesh", [c.x(10.38), c.x(9.84)], [0.4, 0.82]);

  // the route box on the roof's edge over the second window, a wedge running out into the crown
  const [ua, ub, foot, top] = [3.35, 4.75, 2.72, 3.07];
  c.d.roofItem(c.x(ub), c.x(ua), 0.55, 1.12, foot, top, "red");
  c.d.fit("route box", c.x((ua + ub) / 2), () => {
    const m = c.m();
    const [x0, x1] = [c.x(ub), c.x(ua)];
    const ring = (g: number): Array<[number, number]> => [[1.13, foot], [1.09, top - g], [0.98, top - g], [0.2, 2.9], [0.2, foot]];
    m.sweep("red", "x", ring(0.05), x0, ring(0), x0 + 0.08);
    m.sweep("red", "x", ring(0), x0 + 0.08, ring(0), x1 - 0.08);
    m.sweep("red", "x", ring(0), x1 - 0.08, ring(0.05), x1);
    const face = (mat: string, a: number, b: number, y0: number, y1: number, k: number): void => {
      const at = (x: number, y: number): Vec3 => [x, y, 1.13 - ((y - foot) / (top - foot)) * 0.04 + k];
      m.slab(mat, rounded([a, b], [y0, y1], 0.05, 0.05, 2).map(([x, y]) => at(x, y)), [0, 0, -0.03 - 2 * k]);
    };
    face("black", x0 + 0.1, x1 - 0.1, 2.77, 3.035, 0.008);
    face("glassSign", x0 + 0.14, x1 - 0.14, 2.8, 3.005, 0.014);
  });
  for (const u of [5.9, 8.4]) {
    c.d.roofItem(c.x(u + 0.45), c.x(u - 0.45), -0.42, 0.42, L.crown - 0.06, L.crown + 0.05, "red");
    c.d.fit("roof hatches", c.x(u), () => block(c.m(), "red", c.x(u + 0.45), c.x(u - 0.45), L.crown - 0.06, L.crown + 0.05, -0.42, 0.42));
  }
  // tall mirrors on brackets at the front corners
  c.d.fit("mirrors", c.nose, () => {
    const m = c.m();
    for (const sd of [-1, 1]) m.scope(sd > 0 ? "right" : "left", () => {
      const z = (a: number, b: number): [number, number] => (sd > 0 ? [a, b] : [-b, -a]);
      const x = c.nose - 0.06;
      for (const y of [1.78, 2.36]) m.rod("frame", [c.nose - 0.24, y, sd * 1.19], [x + 0.03, y, sd * 1.3], 0.014, 5);
      m.rod("frame", [x + 0.03, 1.77, sd * 1.3], [x + 0.03, 2.37, sd * 1.3], 0.014, 5);
      block(m, "frame", x, x + 0.09, 1.88, 2.32, ...z(1.165, 1.343));
      block(m, "glass", x - 0.012, x + 0.01, 1.9, 2.3, ...z(1.18, 1.328));
    });
  });
}

const withFittings = (f: BusFace, fittings: (m: MeshBuilder, n: CabNose) => void): BusFace => ({ ...f, face: { ...f.face, fittings } });
const FACES = { front: withFittings(front, frontFittings), rear: withFittings(rear, rearFittings) };

export function o305Spec(): WorldBusSpec {
  return {
    kind: "city", length: 11, width: 2.5, height: L.crown, floor: L.floor, belt: 1.5, eave: 2.7, tumble: 0.035, roofEdge: 0.55,
    front: { from: 1.36, rake: 0.1, chamfer: [0.2, 0.18] }, rear: { from: 1.6, rake: 0.09, chamfer: [0.3, 0.28] },
    axles: [{ at: 2.6 }, { at: 8.2, drive: true }], wheelRadius: 0.5,
    livery: LIVERY,
    paint: [[-1, 12, L.red[0], L.red[1], "red"], [-1, 12, L.gutter, L.crown, "red"], [-1, 0.2, L.visor, L.gutter, "red"]],
    pane: PANE, windows: [], pitch: 1.4,
    door: { bottom: 0.33, top: 2.42, leafMat: "body", surround: "frame", panes: [[1.06, 2.32]], leaves: 2, bands: [[L.red[0], L.red[1], "red"]], rubber: { mat: "rubber", w: 0.14 }, lights: { inset: 0.09, round: 0.09 } },
    // two double doors, as the photographed buses
    doors: [[0.31, 1.67], [6.12, 7.48]],
    screen: { y0: 1.42, y1: 2.39, half: 1.07 }, lamps: { kind: "round", y0: 0.75, y1: 0.97 },
    back: { window: [1.73, 2.57, 1.15], lamps: 0.45 },
    mirrors: "none", detail: true, displays: false, faces: FACES, extras: details,
  };
}
