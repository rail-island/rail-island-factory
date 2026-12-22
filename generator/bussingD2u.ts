// The Bussing D2U of the Berlin BVG (docs/models/recognisable-buses.md): the 1964 series
// as bus 1629 shows it in assets/bussing-d2u/. Its ends are bus faces (busFace.ts): the
// upper deck stands forward over a set-back divided windscreen like a visor, the chrome
// bars spread from a dark grille far across the nose, the bumper wears three chrome rails.
//
// u is metres from the nose, y above the road, measured by projective fits over the equal
// upper windows (pitch 1.07 m) of both sides; on the front lat = -z, on the tail lat = +z.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { CabNose, Pt } from "./cabNose.ts";
import type { BusFace } from "./busFace.ts";
import { box, disc, laid, lettered, rounded, shapedPane } from "./bristolLodekka.ts";
import { sidePoint, sideSlab } from "./busKit.ts";
import type { CityCtx } from "./cityBuses.ts";
import { axleHousing, barOn, cornered, flatRail, foldingDoor, mirrored, pane, rail, sideMark, ventBar } from "./oldBusParts.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import type { WorldBusSpec } from "./worldBusKit.ts";

/** Metres from the nose: the axles, the doorways; heights: the two black mouldings, the crease under the upper windows. */
export const D2U = {
  axles: [1.82, 6.47], doors: [[0.34, 1.16], [8.0, 9.42]],
  low: 1.76, mid: 2.83, crease: 3.5, eave: 4.03,
} as const;

/** The upper deck's windows and the lower deck's, by height. */
const UPPER = [3.58, 4.0] as const;
const LOWER: [number, number] = [1.86, 2.41];

const RAIL = 0.045;
/** The black mouldings between the decks and under the lower windows. */
const moulding = (m: MeshBuilder, n: CabNose, y: number, to: number, from?: number): void =>
  rail(m, n, flatRail(y, RAIL, 0.014), ["black", "black", "black"], to, from === undefined ? {} : { from });

const FRONT: BusFace = {
  bands: [[0.42, D2U.eave, "body"]], roof: "body",
  face: {
    dJoin: 1.3, dSide: 0.26,
    joinBack: [[0.42, 0.3], [2.43, 0.3], [D2U.crease, 0.46], [D2U.eave, 0.6], [4.15, 0.85], [4.25, 1.3]],
    profile: [[0.42, 0.05], [0.8, 0.01], [1.2, 0], [1.58, 0.02], [1.66, 0.05], [1.71, 0.115], [2.38, 0.15], [2.42, 0.02], [2.83, 0.045], [3.5, 0.15], [4.03, 0.28], [4.13, 0.36], [4.2, 0.52], [4.25, 1.0]],
    corner: [[0.42, 0.3], [2.43, 0.28], [4.03, 0.25], [4.25, 0.3]],
    cornerDepth: [[0.42, 0.22], [1.58, 0.22], [1.71, 0.12], [2.38, 0.11], [2.43, 0.2], [4.03, 0.22], [4.25, 0.2]],
    bulge: 0.05, cols: [2, 4, 1, 1], tolerance: 0.03,
    rows: [0.8, 1.58, 1.66, 1.71, 2.38, 2.42, 2.83, 3.5, 4.03, 4.13, 4.2], roofFrom: D2U.eave,
    panes: [],
    fittings: (m, n) => frontFittings(m, n),
  },
};

/** The chrome bars, top down: [y, half length]; every second one is longer. */
const BARS: Pt[] = [[1.435, 0.62], [1.36, 0.8], [1.285, 0.59], [1.21, 0.69], [1.13, 0.51], [1.05, 0.55], [0.97, 0.38], [0.885, 0.26]];

function frontFittings(m: MeshBuilder, n: CabNose): void {
  m.scope("windscreen", () => {
    const right = cornered([[0.045, 1.755, 0.1], [1.17, 1.755, 0.14], [1.15, 2.345, 0.1], [0.045, 2.345, 0.1]], 3);
    for (const p of [right, mirrored(right)]) pane(m, n, p, 0.024);
  });
  m.scope("upper windows", () => {
    const right = cornered([[0.045, 3.57, 0.07], [1.12, 3.57, 0.08], [1.08, 3.98, 0.1], [0.045, 3.98, 0.07]], 2);
    for (const p of [right, mirrored(right)]) pane(m, n, p, 0.022);
  });
  m.scope("mouldings", () => {
    moulding(m, n, D2U.mid, 4);
    rail(m, n, flatRail(D2U.crease, 0.02, 0.008), ["seam", "seam", "seam"], 4);
  });
  // the route number over the nearside, the destination in the visor
  m.scope("blinds", () => {
    pane(m, n, rounded(box(-1.0, -0.5, 2.99, 3.31), 0.07, 2), 0.022, "blind");
    lettered(m, n, "E", -0.75, 3.05, 0.2, "black");
    pane(m, n, rounded(box(-0.7, 0.6, 2.52, 2.72), 0.08, 2), 0.022, "blind");
    lettered(m, n, "E", -0.5, 2.565, 0.11, "black");
    lettered(m, n, "TREBBINER STR", 0.08, 2.58, 0.075, "black");
  });
  m.scope("grille", () => {
    laid(m, n, "grille", cornered([[-0.41, 1.49, 0], [-0.41, 1.0, 0.1], [-0.22, 0.86, 0.06], [0.22, 0.86, 0.06], [0.41, 1.0, 0.1], [0.41, 1.49, 0]], 2), 0.006);
    // the heavy top bar runs into the shield; the others cross under the spine
    for (const s of [-1, 1]) barOn(m, n, "chrome", s > 0 ? 0.06 : -0.86, s > 0 ? 0.86 : -0.06, 1.525, 0.056, 0.055, 3);
    for (const [y, w] of BARS) barOn(m, n, "chrome", -w, w, y, 0.034, 0.04, w > 0.6 ? 4 : 2);
    n.plate("chrome", 0, 1.18, [[-0.022, -0.35], [0.022, -0.35], [0.03, 0.33], [-0.03, 0.33]], 0.055, 0.05);
    n.plate("chrome", 0, 1.56, [[0, -0.12], [0.075, -0.05], [0.11, 0.075], [-0.11, 0.075], [-0.075, -0.05]], 0.06, 0.09);
    n.plate("frame", 0, 1.57, [[-0.045, -0.045], [0.045, -0.045], [0.06, 0.05], [-0.06, 0.05]], 0.066, 0.012);
  });
  for (const s of [-1, 1]) {
    m.scope("head lamp", () => {
      n.plate("chrome", s * 0.92, 1.02, disc(0.145, 0.145, 14), 0.045, 0.08);
      n.plate("lampHead", s * 0.92, 1.02, disc(0.112, 0.112, 12), 0.055, 0.02);
    });
    m.scope("indicator", () => {
      n.plate("chrome", s * 1.02, 1.5, disc(0.07, 0.07, 8), 0.03, 0.06);
      n.plate("lampAmber", s * 1.02, 1.5, disc(0.052, 0.052, 8), 0.045, 0.02);
    });
    m.scope("wiper", () => wiperOn(m, n, [[s * 0.62, 1.74], [s * 0.2, 2.13]]));
  }
  // the flag holder on the visor
  m.scope("flag holder", () => {
    const at = (y: number, out: number): [number, number, number] => { const f = n.frameAt(0.8, y); return [f.p[0] + f.n[0] * out, y, f.p[2]]; };
    m.rod("chrome", at(2.62, 0.05), at(3.1, 0.05), 0.02, 6);
    m.rod("chrome", at(2.66, -0.01), at(2.66, 0.06), 0.03, 6);
  });
  m.scope("bumper", () => {
    rail(m, n, [[0.45, -0.03], [0.39, 0.07], [0.6, 0.09], [0.78, 0.08], [0.8, -0.012]], ["bumper", "bumper", "bumper", "bumper"], 3.4, { z: 1.268 });
    for (const [y, out] of [[0.745, 0.082], [0.595, 0.09], [0.44, 0.073]] as const) {
      rail(m, n, [[y - 0.026, out - 0.07], [y - 0.026, out + 0.004], [y - 0.014, out + 0.02], [y + 0.02, out + 0.02], [y + 0.026, out - 0.07]], ["rubber", "rubber", "chrome", "chrome"], 3.38, { z: 1.279 });
    }
    n.plate("plate", -0.05, 0.6, [[-0.26, -0.057], [0.26, -0.057], [0.26, 0.057], [-0.26, 0.057]], 0.125, 0.04);
    const h = 0.075, w = 0.036, gap = 0.014, f = n.frameAt(-0.05, 0.6);
    const tris = strokeText("B ZU629H", -strokeWidth("B ZU629H", w, gap) / 2 - 0.05, 0.5625, h, w, gap, false, 0.011);
    const at = ([lat, y]: Pt, k: number): number => f.p[k]! + f.n[k]! * 0.13 + f.t[k]! * (lat + 0.05) + f.b[k]! * (y - 0.6);
    m.facets("frame", tris.map((q) => [at(q, 0), at(q, 1), at(q, 2)]), f.n);
  });
}

/** A chrome wiper lying off the skin from its pivot to its tip. */
export function wiperOn(m: MeshBuilder, n: CabNose, [a, b]: readonly [Pt, Pt], mat = "chrome"): void {
  const p = ([lat, y]: Pt): [number, number, number] => { const f = n.frameAt(lat, y); return [f.p[0] + f.n[0] * 0.035, f.p[1] + f.n[1] * 0.035, f.p[2] + f.n[2] * 0.035]; };
  const mid: Pt = [a[0] + (b[0] - a[0]) * 0.35, a[1] + (b[1] - a[1]) * 0.35];
  m.rod(mat, p(a), p(mid), 0.014, 5);
  m.rod(mat, p(mid), p(b), 0.009, 4);
}

const REAR: BusFace = {
  bands: [[0.42, D2U.eave, "body"]], roof: "body",
  face: {
    dJoin: 1.2, dSide: 0.33,
    joinBack: [[0.42, 0.37], [2.9, 0.37], [D2U.crease, 0.43], [D2U.eave, 0.55], [4.15, 0.8], [4.25, 1.2]],
    profile: [[0.42, 0.03], [0.6, 0], [2.0, 0.005], [2.83, 0.02], [3.5, 0.08], [4.03, 0.18], [4.13, 0.25], [4.2, 0.4], [4.25, 0.9]],
    corner: [[0.42, 0.32], [4.03, 0.3], [4.25, 0.3]], cornerDepth: [[0.42, 0.3], [4.03, 0.29], [4.25, 0.2]],
    bulge: 0.03, cols: [2, 4, 1, 1], tolerance: 0.03,
    rows: [0.6, 2.0, 2.83, 3.5, 4.03, 4.13, 4.2], roofFrom: D2U.eave,
    panes: [],
    fittings: (m, n) => rearFittings(m, n),
  },
};

function rearFittings(m: MeshBuilder, n: CabNose): void {
  m.scope("rear windows", () => {
    for (const [w, y0, y1] of [[0.85, 1.88, 2.42], [0.86, 3.58, 3.99]] as const) {
      const right = rounded(box(0.05, w, y0, y1), 0.09, 2);
      for (const p of [right, mirrored(right)]) pane(m, n, p, 0.024, "glass", true);
    }
  });
  m.scope("mouldings", () => {
    moulding(m, n, D2U.mid, 4);
    // it stops short of the door's corner on the right
    moulding(m, n, D2U.low, 1.35, -4);
    rail(m, n, flatRail(D2U.crease, 0.02, 0.008), ["seam", "seam", "seam"], 4);
    for (const lat of [-0.02, 0.82, -0.82]) laid(m, n, "seam", box(lat - 0.006, lat + 0.006, 2.88, 3.47), 0.004, true);
    laid(m, n, "seam", box(-0.026, -0.014, 0.45, 1.71), 0.004, true);
  });
  m.scope("route number", () => {
    pane(m, n, rounded(box(0.54, 0.82, 2.53, 2.77), 0.07, 2), 0.026, "blind");
    lettered(m, n, "E", 0.68, 2.57, 0.16, "black");
  });
  for (const s of [-1, 1]) m.scope("tail lamps", () => {
    for (const [y, mat] of [[1.47, "lampAmber"], [0.98, "lampRed"]] as const) {
      n.plate("chrome", s * 1.03, y, disc(0.08, 0.08, 8), 0.028, 0.06);
      n.plate(mat, s * 1.03, y, disc(0.06, 0.06, 8), 0.045, 0.03);
    }
    n.plate("reflector", s * 1.03, 0.54, disc(0.035, 0.035, 6), 0.02, 0.05);
  });
  m.scope("plate", () => {
    pane(m, n, rounded(box(-0.88, -0.54, 0.83, 1.09), 0.05, 2), 0.022, "plate");
    lettered(m, n, "ZU629", -0.71, 0.87, 0.085, "black");
    lettered(m, n, "B", -0.71, 0.985, 0.075, "black");
  });
  m.scope("number", () => lettered(m, n, "1629", 0.98, 1.585, 0.1, "black"));
}

export const D2U_FACES = { front: FRONT, rear: REAR };

/** The sides: windows, mouldings, panel joints, the doors' round-ended panes, the mirrors. */
export function d2uExtras(c: CityCtx, s: WorldBusSpec): void {
  const win = (sd: number, a: number, b: number, [y0, y1]: readonly [number, number], hopper: boolean, slant = 0): void => {
    shapedPane(c, sd, [[a, y0], [b, y0], [b, y1], [a + slant, y1]], 0.05, hopper ? y1 - 0.13 : 0);
    if (hopper) ventBar(c, sd, a, b, y1 - 0.115);
  };
  for (const sd of [-1, 1]) {
    // above: the corner window, six with hoppers, the long last one
    win(sd, 0.56, 1.43, UPPER, false, 0.07);
    for (let i = 0; i < 6; i++) win(sd, 1.5 + i * 1.07, 2.5 + i * 1.07, UPPER, true);
    win(sd, 7.95, 9.2, UPPER, false, 0);
    // below
    if (sd < 0) {
      win(sd, 0.44, 1.02, [1.8, 2.42], false);
      for (let i = 0; i < 6; i++) win(sd, 1.5 + i * 1.07, 2.5 + i * 1.07, LOWER, true);
      win(sd, 8.12, 9.0, LOWER, false);
    } else for (let i = 0; i < 6; i++) win(sd, 1.4 + i * 1.047, 2.38 + i * 1.047, LOWER, true);
    c.d.fit("mouldings", c.x(5), () => {
      const strip = (y: number, u0: number, u1: number, h: number, mat: string, proud: number): void => sideSlab(c.m(), mat, c.frame, sd, c.x(u1), c.x(u0), y - h / 2, y + h / 2, proud);
      strip(D2U.mid, 0.3, 9.43, RAIL, "black", 0.014);
      strip(D2U.low, sd < 0 ? 0.42 : 1.3, sd < 0 ? 9.43 : 7.9, RAIL, "black", 0.014);
      strip(D2U.crease + 0.012, 0.46, 9.37, 0.02, "seam", 0.008);
    });
    c.d.fit("panel joints", c.x(5), () => {
      for (let i = 0; i < 7; i++) sideMark(c, sd, 1.464 + i * 1.07, 1.474 + i * 1.07, 2.86, 3.49, "seam");
      for (const u of [2.75, 3.8, 4.85]) sideMark(c, sd, u, u + 0.01, 0.45, 1.73, "seam");
      if (sd < 0) for (const u of [7.4, 8.4]) sideMark(c, sd, u, u + 0.01, 0.45, 1.73, "seam");
    });
  }
  for (const k of [0, 1]) foldingDoor(c, k, s.doors[k]!, [0.45, 2.48], {
    leaves: k ? [0.5, 0.36, 0.5] : [1, 1], mat: "body", margin: 0.075,
    panes: [[0.78, 1.45], [1.74, 2.38]],
  });
  c.d.fit("door rails", c.x(7.93), () => c.m().rod("black", [c.x(7.93), 1.05, 1.262], [c.x(7.93), 2.1, 1.262], 0.014, 5));
  // the fleet number under the driver's window
  c.d.fit("fleet number", c.x(0.7), () => {
    const h = 0.09, w = 0.055, gap = 0.022;
    const tris = strokeText("1629", -strokeWidth("1629", w, gap) / 2, 1.53, h, w, gap, false, 0.016);
    c.m().facets("black", tris.map(([t, y]) => sidePoint(c.frame, -1, c.x(0.72) - t, y, 0.005)), [0, 0, -1]);
  });
  for (const u of D2U.axles) axleHousing(c, u, 0.6, 0.62, 1.07);
  mirrors(c);
  // from afar: the doors are body-coloured with panes, the lower deck a second window band
  c.d.lod.doors.length = 0;
  for (const sd of [-1, 1]) c.d.sidePaint(sd, "glass", [c.x(sd < 0 ? 9.0 : 9.3), c.x(0.44)], LOWER);
  c.d.glaze(-1, -0.85, 0.85, 1.88, 2.42);
}

/** Upright grey capsules on arms from the windscreen's head. */
function mirrors(c: CityCtx): void {
  c.d.fit("mirrors", c.nose, () => {
    const m = c.m();
    for (const s of [-1, 1]) m.scope(s > 0 ? "right" : "left", () => {
      const [x, z] = [c.nose, s * 1.2];
      m.rod("frame", [c.nose - 0.16, 2.4, s * 1.15], [x, 2.37, z], 0.014, 5);
      const ring = cornered([[-0.075, 2.0, 0.07], [0.075, 2.0, 0.07], [0.075, 2.34, 0.07], [-0.075, 2.34, 0.07]], 3);
      m.slab("frameSilver", ring.map(([dz, y]) => [x + 0.025, y, z + dz]), [-0.04, 0, 0]);
      m.slab("glass", ring.map(([dz, y]) => [x - 0.02, 2.17 + (y - 2.17) * 0.88, z + dz * 0.8]), [0.01, 0, 0]);
    });
  });
}
