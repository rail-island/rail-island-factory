// The Tatra 500 HB (docs/models/recognisable-buses.md): Karosa's three-axle mountain bus as
// CSAD's restored one shows it in assets/tatra-500-hb/. Its ends are bus faces (busFace.ts):
// a domed brow over a divided windscreen, the engine lid with three slats a side and the T
// badge; a tail sloping down from a scoop on the roof to a swollen engine cover.
//
// u is metres from the nose, y above the road, read at 207 px/m off the side-on photograph
// of the rear half (tyre 1.08 m) and 150 px/m off the front; the windows' equal pitch, 1.255 m,
// places the front half: every axle stands under the middle of a window. On the front lat = -z.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { CabNose, Pt } from "./cabNose.ts";
import type { BusFace } from "./busFace.ts";
import { box, disc, flat, laid, shapedPane } from "./bristolLodekka.ts";
import { wiperOn } from "./bussingD2u.ts";
import { sidePoint, sideSlab } from "./busKit.ts";
import type { CityCtx } from "./cityBuses.ts";
import { axleHousing, barOn, cornered, foldingDoor, mirrored, pane, rail, sideMark, ventBar } from "./oldBusParts.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block } from "./vehicleParts.ts";
import type { WorldBusSpec } from "./worldBusKit.ts";

/** Metres from the nose: the axles, the door, the first window and their pitch; heights: the grey's edge, the ribbed band, the eave. */
export const TATRA_500 = {
  axles: [2.71, 6.47, 7.72], door: [0.86, 1.98], first: 0.86, pitch: 1.255,
  edge: 1.62, band: [1.575, 1.73], eave: 2.57,
} as const;

const GLASS = [1.835, 2.53] as const;
/** The bow of the lower tail over the engine: its top step. */
const STEP = 1.83;

// the bumper takes the first 6 cm of the length
const FRONT: BusFace = {
  bands: [[0.4, TATRA_500.edge, "body"], [TATRA_500.edge, TATRA_500.eave, "cream"]], roof: "cream",
  face: {
    dJoin: 1.5, dSide: 0.7,
    joinBack: [[0.4, 0.78], [TATRA_500.eave, 0.78], [2.75, 1.02], [2.9, 1.5]],
    profile: [[0.4, 0.14], [0.6, 0.08], [0.85, 0.06], [1.3, 0.065], [1.62, 0.095], [1.74, 0.12], [2.56, 0.275], [2.6, 0.26], [2.68, 0.295], [2.77, 0.39], [2.84, 0.55], [2.88, 0.76], [2.9, 1.11]],
    corner: [[0.4, 0.55], [1.7, 0.55], [2.57, 0.5], [2.9, 0.5]],
    cornerDepth: [[0.4, 0.5], [1.7, 0.52], [2.57, 0.45], [2.9, 0.3]],
    bulge: 0.06, cols: [3, 4, 1, 1], tolerance: 0.035,
    rows: [0.6, 0.85, 1.3, 1.62, 1.74, 2.56, 2.6, 2.68, 2.77, 2.84, 2.88], roofFrom: TATRA_500.eave,
    panes: [],
    fittings: (m, n) => frontFittings(m, n),
  },
};

const rect = (w: number, h: number): Pt[] => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];

function frontFittings(m: MeshBuilder, n: CabNose): void {
  m.scope("windscreen", () => {
    // each half far rounder at its outer corners than beside the post
    const right = cornered([[0.036, 1.785, 0.05], [1.165, 1.785, 0.16], [1.13, 2.535, 0.34], [0.036, 2.545, 0.05]], 3);
    for (const p of [right, mirrored(right)]) pane(m, n, p, 0.024, "glass", true);
    wiperOn(m, n, [[-0.62, 1.78], [-0.66, 2.3]], "black");
    wiperOn(m, n, [[0.6, 1.78], [0.4, 2.28]], "black");
  });
  m.scope("lid seams", () => {
    for (const s of [-1, 1]) laid(m, n, "seam", box(s * 0.57 - 0.006, s * 0.57 + 0.006, 0.58, 1.615), 0.002);
  });
  m.scope("slats", () => {
    for (const s of [-1, 1]) for (const y of [0.975, 0.877, 0.778]) barOn(m, n, "cream", s > 0 ? 0.075 : -0.54, s > 0 ? 0.54 : -0.075, y, 0.046, 0.035, 2);
    n.plate("cream", 0, 0.88, disc(0.028, 0.15, 10), 0.04, 0.06);
  });
  // Karosa's T: a pair of wings on a stem, red shields on both
  m.scope("badge", () => {
    n.plate("cream", 0, 1.455, [[-0.09, -0.03], [0.09, -0.03], [0.29, 0.012], [0.28, 0.034], [0.1, 0.04], [-0.1, 0.04], [-0.28, 0.034], [-0.29, 0.012]], 0.03, 0.06);
    n.plate("cream", 0, 1.33, [[0, -0.115], [0.045, -0.095], [0.045, 0.097], [-0.045, 0.097], [-0.045, -0.095]], 0.026, 0.06);
    n.plate("red", 0, 1.458, rect(0.17, 0.045), 0.036, 0.012);
    n.plate("red", 0, 1.32, rect(0.05, 0.14), 0.032, 0.012);
  });
  for (const s of [-1, 1]) {
    m.scope("head lamp", () => {
      n.plate("chrome", s * 0.81, 0.89, disc(0.125, 0.125, 14), 0.035, 0.09);
      n.plate("lampHead", s * 0.81, 0.89, disc(0.098, 0.098, 12), 0.045, 0.02);
    });
    m.scope("side lamp", () => {
      n.plate("chrome", s * 1.06, 1.205, disc(0.045, 0.045, 8), 0.03, 0.06);
      n.plate("lampHead", s * 1.06, 1.205, disc(0.034, 0.034, 8), 0.045, 0.02);
    });
  }
  m.scope("fog lamp", () => {
    n.plate("chrome", -0.66, 0.68, disc(0.09, 0.09, 10), 0.1, 0.12);
    n.plate("fog", -0.66, 0.68, disc(0.072, 0.072, 10), 0.108, 0.02);
  });
  m.scope("bumper", () => {
    rail(m, n, [[0.41, -0.012], [0.345, 0.06], [0.435, 0.08], [0.48, 0.08], [0.55, 0.07], [0.57, -0.012]], ["bumper", "bumper", "orange", "bumper", "bumper"], 3.6);
    n.plate("plate", -0.36, 0.46, rect(0.5, 0.11), 0.11, 0.05);
    n.plate("under", -0.32, 0.31, rect(0.16, 0.07), 0.07, 0.3);
  });
}

const REAR: BusFace = {
  bands: FRONT.bands, roof: "cream",
  face: {
    dJoin: 1.6, dSide: 0.5,
    joinBack: [[0.4, 0.54], [1.75, 0.54], [TATRA_500.eave, 0.72], [2.75, 0.98], [2.9, 1.6]],
    profile: [[0.4, 0.17], [0.47, 0.07], [0.6, 0.015], [0.8, 0], [1.2, 0.01], [1.62, 0.045], [1.8, 0.085], [STEP + 0.02, 0.15], [2.1, 0.215], [2.35, 0.3], [2.57, 0.41], [2.69, 0.52], [2.78, 0.68], [2.85, 0.88], [2.9, 1.2]],
    corner: [[0.4, 0.42], [1.8, 0.45], [2.57, 0.55], [2.9, 0.5]],
    cornerDepth: [[0.4, 0.34], [1.8, 0.36], [1.85, 0.33], [2.57, 0.27], [2.9, 0.25]],
    bulge: 0.04, cols: [3, 4, 1, 1], tolerance: 0.035,
    rows: [0.47, 0.6, 0.8, 1.2, 1.62, 1.8, STEP + 0.02, 2.1, 2.57, 2.69, 2.78, 2.85], roofFrom: TATRA_500.eave,
    panes: [],
    fittings: (m, n) => rearFittings(m, n),
  },
};

function rearFittings(m: MeshBuilder, n: CabNose): void {
  m.scope("rear window", () => {
    // half a disc cut by a post, the vents' mesh under it in a sunk frame
    for (const s of [-1, 1]) laid(m, n, "seam", box(s * 0.85 - 0.007, s * 0.85 + 0.007, 1.9, 2.24), 0.002);
    laid(m, n, "seam", box(-0.843, 0.843, 1.893, 1.907), 0.002);
    const right = cornered([[0.03, 2.27, 0.03], [0.83, 2.27, 0.05], [0.8, 2.6, 0.3], [0.03, 2.615, 0.03]]);
    for (const p of [right, mirrored(right)]) pane(m, n, p, 0.024, "glass", true);
    for (const s of [-1, 1]) {
      const [a, b] = s > 0 ? [0.045, 0.67] : [-0.67, -0.045];
      laid(m, n, "mesh", box(a, b, 1.935, 2.215), 0.006, true);
      for (let i = 0; i < 6; i++) laid(m, n, "grille", box(a + 0.02, b - 0.02, 1.955 + i * 0.044, 1.972 + i * 0.044), 0.0075);
    }
  });
  m.scope("engine cover", () => {
    for (const s of [-1, 1]) laid(m, n, "seam", box(s * 0.78 - 0.007, s * 0.78 + 0.007, 0.45, 1.8), 0.002);
    laid(m, n, "seam", box(-0.773, 0.773, 0.625, 0.639), 0.002);
    for (const s of [-1, 1]) n.plate("chrome", s * 0.55, 1.79, rect(0.05, 0.08), 0.02, 0.04);
    n.plate("chrome", 0.12, 0.74, rect(0.035, 0.09), 0.02, 0.04);
  });
  m.scope("lamps", () => {
    for (const s of [-1, 1]) {
      n.plate("chrome", s * 1.08, 1.3, disc(0.05, 0.05, 8), 0.02, 0.05);
      n.plate("lampRed", s * 1.08, 1.3, disc(0.04, 0.04, 8), 0.045, 0.03);
      n.plate("lampRed", s * 0.98, 1.03, disc(0.075, 0.052, 8), 0.07, 0.09);
      n.plate("reflector", s * 0.97, 0.7, disc(0.034, 0.034, 6), 0.02, 0.05);
    }
    n.plate("band", -0.97, 0.865, rect(0.3, 0.2), 0.03, 0.06);
    n.plate("chrome", -0.9, 0.54, disc(0.09, 0.09, 10), 0.03, 0.08);
    n.plate("lampHead", -0.9, 0.54, disc(0.072, 0.072, 10), 0.038, 0.02);
  });
}

export const TATRA_500_FACES = { front: FRONT, rear: REAR };

/** The sides: the round-cornered windows, the ribbed band, flaps, the operator's sign, the air scoops; the roof. */
export function tatra500Extras(c: CityCtx, s: WorldBusSpec): void {
  const T = TATRA_500;
  const [y0, y1] = GLASS;
  for (const sd of [-1, 1]) {
    // seven windows on the left, the first of them the driver's; the door in its place on the right
    for (let i = sd < 0 ? 0 : 1; i < 7; i++) {
      const [a, b] = [T.first + 0.03 + i * T.pitch, T.first + 1.14 + i * T.pitch];
      const last = i === 6;
      shapedPane(c, sd, last ? [[a, y0], [9.4, y0], [9.24, y1], [a, y1]] : [[a, y0], [b, y0], [b, y1], [a, y1]], 0.1, last ? 0 : 2.32);
      ventBar(c, sd, a, last ? 9.28 : b, 2.335);
    }
    ribbedBand(c, sd, sd < 0 ? 0.8 : T.door[1] + 0.06, 9.445);
    flaps(c, sd);
    sign(c, sd);
    scoop(c, sd);
  }
  foldingDoor(c, 0, s.doors[0]!, [0.44, 2.48], { leaves: [1, 1], mat: "body", upper: [T.edge, "cream"], margin: 0.075, panes: [[1.79, 2.42]] });
  c.d.fit("door handles", c.x(1.4), () => {
    for (const u of [1.0, 1.6]) sideSlab(c.m(), "chrome", c.frame, 1, c.x(u + 0.16), c.x(u), 1.5, 1.53, 0.029);
  });
  for (const u of T.axles) axleHousing(c, u, 0.58, 0.62, 1.05);
  mirrors(c);
  roof(c, s);
  // from afar the door is only its panes in the window band
  c.d.lod.doors.length = 0;
  c.d.lod.glass.push({ s: 1, x: [c.x(1.93), c.x(0.92)], y: [y0, y1] });
}

function ribbedBand(c: CityCtx, sd: number, u0: number, u1: number): void {
  const [b0, b1] = TATRA_500.band;
  c.d.sidePaint(sd, "orange", [c.x(u1), c.x(u0)], [b0, b1]);
  c.d.fit("ribbed band", c.x((u0 + u1) / 2), () => {
    sideSlab(c.m(), "orange", c.frame, sd, c.x(u1), c.x(u0), b0, b1, 0.014);
    for (let i = 0; i < 3; i++) sideMark(c, sd, u0 + 0.01, u1 - 0.01, b0 + 0.028 + i * 0.042, b0 + 0.038 + i * 0.042, "orangeDark", 0.018);
  });
}

/** The riveted joints under the windows and the lockers' lids along the skirt. */
function flaps(c: CityCtx, sd: number): void {
  c.d.fit("panel joints", c.x(4.5), () => {
    const up = (u: number, a = 0.42, b = 1.57): void => sideMark(c, sd, u - 0.006, u + 0.006, a, b, "seam");
    const across = (a: number, b: number, y: number): void => sideMark(c, sd, a + 0.006, b - 0.006, y - 0.006, y + 0.006, "seam");
    for (const u of [3.4, 4.6, 5.76]) up(u);
    up(7.09, 1.25);
    for (const u of [8.43, 9.14]) up(u);
    for (const [a, b] of [[3.4, 4.6], [4.6, 5.76]] as const) across(a, b, 0.87);
    across(8.43, 9.14, 1.02);
    if (sd < 0) {
      // the locker under the driver's window
      up(0.9);
      up(2.02);
      for (let i = 0; i < 5; i++) sideMark(c, sd, 3.55, 3.95, 0.6 + i * 0.045, 0.625 + i * 0.045, "seam");
    } else sideSlab(c.m(), "body", c.frame, sd, c.x(2.95), c.x(2.5), 1.46, 1.49, 0.028);
  });
}

/** CSAD's winged wheel in blue, flying forward on both sides, and its red letters. */
function sign(c: CityCtx, sd: number): void {
  c.d.fit("operator's sign", c.x(5.1), () => {
    const m = c.m();
    // t runs to the reader's right
    const at = (t: number, y: number, out: number): Vec3 => sidePoint(c.frame, sd, c.x(5.16) + sd * t, y, out);
    const lay = (mat: string, pts: readonly Pt[], out: number): void => flat(m, mat, pts.map(([t, y]) => at(-sd * t, y, out)), [0, 0, sd]);
    lay("blue", [[-0.42, 1.49], [-0.36, 1.44], [0.2, 1.465], [0.43, 1.49]], 0.004);
    lay("blue", [[-0.4, 1.43], [-0.35, 1.385], [-0.15, 1.385], [-0.15, 1.43]], 0.004);
    lay("blue", disc(0.095, 0.095, 12).map(([a, b]): Pt => [a - 0.29, b + 1.29]), 0.004);
    lay("body", disc(0.05, 0.05, 10).map(([a, b]): Pt => [a - 0.29, b + 1.29]), 0.007);
    const h = 0.15;
    const [w, gap] = [h * 0.7, h * 0.22];
    const tris = strokeText("\u010cSAD", -strokeWidth("\u010cSAD", w, gap) / 2 - sd * 0.02, 1.27, h, w, gap, false, h * 0.24);
    // leaning forward
    m.facets("red", tris.map(([t, y]) => at(t + (y - 1.27) * 0.25, y, 0.011)), [0, 0, sd]);
  });
}

/** The engine's air scoop behind the bogie: a shallow box open to the front, on its hinged flap. */
function scoop(c: CityCtx, sd: number): void {
  c.d.fit("air scoops", c.x(9.4), () => {
    const m = c.m();
    const [xa, xb] = [c.x(9.45), c.x(9.18)];
    sideSlab(m, "body", c.frame, sd, xa, xb, 1.07, 1.4, 0.029);
    sideSlab(m, "seam", c.frame, sd, xa - 0.005, xb + 0.005, 1.05, 1.07, 0.02);
    const z = (o: number): number => sd * (c.hw + o);
    flat(m, "grille", [[xb + 0.004, 1.09, z(-0.002)], [xb + 0.004, 1.38, z(-0.002)], [xb + 0.004, 1.38, z(0.026)], [xb + 0.004, 1.09, z(0.026)]], [1, 0, 0]);
    sideMark(c, sd, 9.155, 9.18, 1.08, 1.39, "grille", 0.006);
  });
}

/** Two cream discs on a crossed stalk at the left pillar, one at the right. */
function mirrors(c: CityCtx): void {
  c.d.fit("mirrors", c.x(0.3), () => {
    const m = c.m();
    for (const [z, u, y] of [[-1.2, 0.03, 2.2], [-1.2, 0.38, 2.23], [1.2, 0.03, 1.87]] as const) {
      const x = c.x(u);
      m.rod("cream", [c.x(0.42), y - 0.02, Math.sign(z) * 1.12], [x, y, z], 0.011, 5);
      m.slab("cream", disc(0.078, 0.078, 10).map(([a, b]): Vec3 => [x + 0.015, y + b, z + a]), [-0.022, 0, 0]);
      m.slab("glass", disc(0.066, 0.066, 8).map(([a, b]): Vec3 => [x - 0.012, y + b, z + a]), [0.008, 0, 0]);
    }
  });
}

/** The two low ventilators and the wide scoop over the engine, its mouth to the front. */
function roof(c: CityCtx, s: WorldBusSpec): void {
  for (const u of [4.72, 7.2]) c.d.fit("roof vents", c.x(u), () => {
    block(c.m(), "cream", c.x(u + 0.14), c.x(u - 0.14), s.height - 0.03, s.height + 0.035, -0.28, 0.28);
  });
  const [xm, xe] = [c.x(8.42), c.x(9.25)];
  c.d.roofItem(c.x(8.95), xm, -0.5, 0.5, s.height - 0.04, s.height + 0.1, "cream");
  c.d.fit("roof scoop", (xm + xe) / 2, () => {
    const m = c.m();
    const N = 6;
    // half an ellipse over the roof at each station, its lip leaning back over the mouth
    const st: ReadonlyArray<readonly [number, number, number, number]> = [[xm, 0.58, 2.84, 2.98], [xm - 0.12, 0.57, 2.84, 3.015], [xm - 0.45, 0.52, 2.82, 2.985], [xe, 0.4, 2.76, 2.8]];
    const p = ([x, w, b, t]: readonly [number, number, number, number], i: number): Vec3 => {
      const a = (Math.PI * i) / N;
      return [x, b + (t - b) * Math.sin(a) ** 0.7, -w * Math.cos(a)];
    };
    for (let k = 0; k + 1 < st.length; k++) for (let i = 0; i < N; i++) {
      const [a, b, d, e] = [p(st[k]!, i), p(st[k]!, i + 1), p(st[k + 1]!, i + 1), p(st[k + 1]!, i)];
      const am = (Math.PI * (i + 0.5)) / N;
      flat(m, "cream", [a, b, d], [0.1, Math.sin(am), -Math.cos(am)]);
      flat(m, "cream", [a, d, e], [0.1, Math.sin(am), -Math.cos(am)]);
    }
    // the mouth: a dark face within the lip
    const lip = Array.from({ length: N + 1 }, (_, i) => p(st[0]!, i));
    flat(m, "cream", lip, [1, 0, 0]);
    flat(m, "grille", lip.map(([x, y, z]): Vec3 => [x + 0.006, 2.9 + (y - 2.9) * 0.72, z * 0.93]), [1, 0, 0]);
  });
}
