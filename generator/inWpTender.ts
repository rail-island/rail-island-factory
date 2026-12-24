// The bogie tender of the WP class (inWp.ts): the slab side with its rivetted seams, stepped down in a curve at
// the rear, the roof that carries the cab's on and falls to the coal, the shutter at the crew's end, the ladder,
// lamps and pipes on the rear wall, the running pipes along the frame and the cast bogies with their equalisers.
// Measured on 3024 (Fablok, 1959, the side), 7200 at Delhi and 7200's rear at Rewari; inWpParts.ts.

import { ngon } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { LocoSpec } from "./steamLoco.ts";
import type { Pt, Steam } from "./steamParts.ts";
import { onSide, pipe, plate, sideRivets } from "./inDhrBParts.ts";
import { WP, roof, roofY, sideText, wpPalette, type WpLivery } from "./inWpParts.ts";
import { axleBox } from "./inWpMotion.ts";
import { drawGear } from "./inWpNose.ts";
import { shutter } from "./inWpBody.ts";

const T = WP.tender;
const H = T.half;
/** The tank's front wall behind the crew's opening; the roof's level end and where it meets the coal. */
const TANK0 = 1.15;
const ROOF1 = 1.7;
const COAL0 = 3.4;
const COAL1 = 7.8;
/** The side's top edge at the rear: level, then down in a curve to the low rear. */
const STEP: Pt[] = [[7.95, T.top], [8.12, 3.52], [8.25, 3.45], [8.36, 3.34], [8.5, 3.28], [8.66, T.low]];

function tank(t: Steam, l: WpLivery): void {
  const m = t.m;
  m.scope("tender sides", () => {
    for (const s of [1, -1]) {
      plate(t, "paint", s, [[TANK0, T.foot, T.top], [STEP[0]![0], T.foot, T.top], ...STEP.slice(1).map(([x, y]): [number, number, number] => [x, T.foot, y]), [T.x1, T.foot, T.low]], H - 0.04, H, "smokebox");
      // beside the crew: the sheet under the opening, the strip over it, the shutter
      plate(t, "paint", s, [[T.x0, T.foot, 2.62], [TANK0, T.foot, 2.62]], H - 0.04, H, "smokebox");
      plate(t, "paint", s, [[T.x0, 3.4, WP.cab.eaves - 0.035], [TANK0, 3.4, WP.cab.eaves - 0.035]], H - 0.04, H, "smokebox");
      shutter(t, l, s, 0.74, 1.2, 2.6, 3.42, H + 0.002);
      m.rod("chrome", [t.X(T.x0 + 0.03), 1.4, s * (H + 0.02)], [t.X(T.x0 + 0.03), 3.42, s * (H + 0.02)], 0.018, 6);
      // the seams: a lap along the middle, rivet lines up the sheets
      t.sideBox("paint", s, 1.25, T.x1 - 0.12, 2.68, 2.705, H - 0.004, H + 0.006);
      for (const x of [2.2, 3.35, 4.5, 5.65, 6.8, 7.95]) sideRivets(t, "paint", s, [x, 1.5], [x, x > 7.9 ? 3.1 : 3.4], H, 0.19, 0.012);
      sideRivets(t, "paint", s, [T.x1 - 0.06, 1.45], [T.x1 - 0.06, 3.18], H, 0.145, 0.012);
      sideRivets(t, "paint", s, [1.35, 1.92], [T.x1 - 0.2, 1.92], H, 0.24, 0.012);
      // a rounded bead along the top edge
      pipe(t, "paint", [[1.25, T.top, s * (H - 0.02)], ...STEP.map(([x, y]): Vec3 => [x, y, s * (H - 0.02)]), [T.x1, T.low, s * (H - 0.02)]], 0.028, 6);
    }
  });
  m.scope("tender ends", () => {
    t.box("paint", T.x1 - 0.04, T.x1, T.foot, T.low, -H + 0.04, H - 0.04);
    for (const s of [1, -1]) for (let k = 0; k < 13; k++) {
      // rivets up the rear corners
      const y = 1.45 + k * 0.145, X = t.X(T.x1), z = s * (H - 0.07);
      m.facets("paint", [[X, y - 0.013, z], [X, y, z + 0.013], [X - 0.01, y, z], [X, y, z + 0.013], [X, y + 0.013, z], [X - 0.01, y, z], [X, y + 0.013, z], [X, y, z - 0.013], [X - 0.01, y, z], [X, y, z - 0.013], [X, y - 0.013, z], [X - 0.01, y, z]], [-1, 0, 0]);
    }
    // the bulkhead behind the crew with the coal door, the floor it stands on
    t.box("smokebox", TANK0, TANK0 + 0.05, T.foot, 3.5, -H + 0.04, H - 0.04);
    m.sweep("smokebox", "x", [[-H + 0.04, 3.5], [H - 0.04, 3.5], [1.1, roofY(1.1) - 0.04], [0.38, roofY(0.38) - 0.04], [-0.38, roofY(0.38) - 0.04], [-1.1, roofY(1.1) - 0.04]] as Pt[], t.X(TANK0 + 0.05), [[-H + 0.04, 3.5], [H - 0.04, 3.5], [1.1, roofY(1.1) - 0.04], [0.38, roofY(0.38) - 0.04], [-0.38, roofY(0.38) - 0.04], [-1.1, roofY(1.1) - 0.04]] as Pt[], t.X(TANK0));
    t.box("coal", TANK0 - 0.02, TANK0, 1.7, 2.5, -0.45, 0.45);
    t.box("smokebox", T.x0, TANK0, 1.6, 1.68, -H + 0.04, H - 0.04);
  });
  m.scope("tender deck", () => {
    // the water space's top behind the coal, with its filler and vents
    t.box("paint", COAL1, T.x1 - 0.04, T.low - 0.1, T.low - 0.05, -H + 0.04, H - 0.04);
    t.box("paint", COAL1 - 0.04, COAL1, T.low - 0.1, T.top - 0.02, -H + 0.04, H - 0.04);
    t.cylY("frame", 8.45, 0.1, T.low - 0.05, T.low + 0.27, 0.36, 16);
    t.cylY("smokebox", 8.45, 0.1, T.low + 0.27, T.low + 0.32, 0.39, 16);
    t.cylY("smokebox", 8.55, 0.72, T.low - 0.05, T.low + 0.2, 0.12, 10);
  });
  m.scope("tender roof", () => {
    // the cab roof carried on over the crew, then falling to the coal
    const rise = WP.cab.crown - WP.cab.eaves;
    roof(t, "casing", [{ side: T.x0 - 0.05, mid: T.x0 - 0.05, rise }, { side: TANK0, mid: TANK0, rise, bare: true }, { side: ROOF1, mid: ROOF1, rise: rise - 0.02, bare: true }, { side: 2.5, mid: 2.5, rise: rise * 0.62, bare: true }, { side: COAL0, mid: COAL0, rise: 0.12 }], "smokebox");
    for (const x of [0.36, 1.66]) for (let k = -4; k <= 4; k++) t.box("casing", x, x + 0.03, roofY(k * 0.33) - 0.01, roofY(k * 0.33) + 0.014, k * 0.33 - 0.02, k * 0.33 + 0.02);
  });
  m.scope("coal", () => coal(t));
}

/** The coal heaped in its space: a lumpy cone toward the rear, low behind the roof. */
function coal(t: Steam): void {
  const m = t.m, nx = 13, nz = 9, half = H - 0.04;
  const y = (i: number, j: number): number => {
    const u = i / nx, v = (j / nz) * 2 - 1;
    const heap = 3.36 + 0.52 * Math.max(0, 1 - Math.abs(u - 0.62) / 0.5) * (1 - 0.75 * v * v);
    const edge = i === 0 || j === 0 || i === nx || j === nz;
    return heap + (edge ? -0.06 : 0.1 * Math.sin(i * 12.9 + j * 78.2) * Math.cos(i * 39.4 + j * 11.1));
  };
  const P = (i: number, j: number): Vec3 => {
    const inner = i > 0 && j > 0 && i < nx && j < nz;
    const dx = inner ? 0.09 * Math.sin(i * 7.7 + j * 3.1) : 0, dz = inner ? 0.09 * Math.cos(i * 5.3 + j * 9.7) : 0;
    return [t.X(COAL0 - 0.35 + ((COAL1 - COAL0 + 0.33) * i) / nx + dx), y(i, j), -half + (2 * half * j) / nz + dz];
  };
  const pts: Vec3[] = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const [a, b, c, d] = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)];
    if ((i + j) % 2 === 0) pts.push(a, b, c, a, c, d);
    else pts.push(a, b, d, b, c, d);
  }
  m.facets("coal", pts, [0, 1, 0]);
}

/** The paint on the sides: 7200's yellow line that drops at the rear, 7161's yellow border. */
function lining(t: Steam, l: WpLivery): void {
  const m = t.m, z = H + 0.004;
  m.scope("tender lining", () => {
    for (const s of [1, -1]) {
      const strip = (a: Pt, b: Pt, c: Pt, d: Pt): void => {
        const P = (p: Pt): Vec3 => [t.X(p[0]), p[1], s * z];
        m.facets("lining", [P(a), P(b), P(c), P(a), P(c), P(d)], [0, 0, s]);
      };
      if (l.prototype) {
        strip([0.45, 2.27], [6.75, 2.27], [6.8, 2.335], [0.45, 2.335]);
        strip([6.75, 2.27], [7.68, 1.4], [7.75, 1.4], [6.8, 2.335]);
        continue;
      }
      const [x0, x1, y0, w] = [1.3, T.x1 - 0.12, T.foot + 0.06, 0.06];
      strip([x0, y0], [x1, y0], [x1, y0 + w], [x0, y0 + w]);
      strip([x1 - w, y0 + w], [x1, y0 + w], [x1, T.low - 0.05], [x1 - w, T.low - 0.05 - w]);
      const edge: Pt[] = [[x0, T.top - 0.05], [7.93, T.top - 0.05], [8.09, 3.47], [8.21, 3.4], [8.32, 3.29], [8.48, T.low - 0.04], [x1, T.low - 0.05]];
      for (let i = 0; i + 1 < edge.length; i++) {
        const [a, b] = [edge[i]!, edge[i + 1]!];
        strip([a[0], a[1] - w], [b[0] - (i + 2 === edge.length ? w : 0), b[1] - w], b, a);
      }
      strip([x0, y0 + w], [x0 + w, y0 + w], [x0 + w, T.top - 0.05 - w], [x0, T.top - 0.05 - w]);
      sideText(t, "lining", s, l.number, 4.6, 1.66, 0.26, H + 0.008, 0.04);
    }
  });
}

/** The rear wall's fittings: the ladder, the headlamp on its bracket, the pipes at the corners, marker lamps. */
function rear(t: Steam): void {
  const m = t.m, x = T.x1;
  m.scope("rear ladder", () => {
    for (const z of [-0.98, -0.6]) pipe(t, "chrome", [[x, 1.44, z], [x + 0.1, 1.5, z], [x + 0.1, T.low + 0.1, z], [x - 0.05, T.low + 0.12, z]], 0.018, 5);
    for (let i = 0; i < 6; i++) m.rod("chrome", [t.X(x + 0.1), 1.62 + i * 0.29, -0.98], [t.X(x + 0.1), 1.62 + i * 0.29, -0.6], 0.013, 5);
  });
  m.scope("tender headlamp", () => {
    t.box("smokebox", x - 0.25, x + 0.22, T.low + 0.02, T.low + 0.06, -0.5, -0.02);
    t.box("smokebox", x + 0.0, x + 0.06, T.low + 0.05, T.low + 0.12, -0.36, -0.16);
    const y = T.low + 0.3, z = -0.26;
    t.cylX("chromeShade", x - 0.12, x + 0.16, z, y, 0.2, 16);
    m.tube("chrome", "x", z, y, 0.215, 0.16, t.X(x + 0.2), t.X(x + 0.15), 16, Math.PI / 16);
    const lens = ngon(16, 0.165, Math.PI / 16, z, y);
    m.sweep("lampHead", "x", lens, t.X(x + 0.17), lens, t.X(x + 0.15));
  });
  m.scope("rear marker lamps", () => {
    for (const z of [-0.78, 0.78]) {
      t.box("beam", x + 0.01, x + 0.15, 1.45, 1.67, z - 0.1, z + 0.1);
      const ring = (r: number) => ngon(12, r, Math.PI / 12, z, 1.565);
      m.sweep("chrome", "x", ring(0.085), t.X(x + 0.165), ring(0.085), t.X(x + 0.14));
      m.sweep("lampTail", "x", ring(0.062), t.X(x + 0.172), ring(0.062), t.X(x + 0.15));
    }
  });
  m.scope("corner pipes", () => {
    for (const s of [1, -1]) pipe(t, "cream", onSide(s, [[x - 0.1, T.low + 0.03, 1.38], [x + 0.05, T.low + 0.03, 1.38], [x + 0.05, 1.45, 1.38], [x + 0.05, 1.2, 1.44], [x - 0.02, 1.16, H + 0.03]]), 0.03, 6);
    pipe(t, "duct", [[x + 0.02, T.low + 0.1, 0.42], [x + 0.03, 1.4, 0.42]], 0.02, 5);
    t.box("paint", x, x + 0.09, 2.2, 2.22, 0.05, 0.4);
    t.box("paint", x, x + 0.09, 2.95, 2.97, -0.2, 0.1);
  });
}

/** The frame under the tank with its bright edges, the pipes along it, the steps at the rear corners. */
function underframe(t: Steam, l: WpLivery): void {
  const m = t.m;
  m.scope("tender frame", () => {
    t.box("frame", 0.32, 9.1, 1.06, 1.33, -1.42, 1.42);
    for (const s of [1, -1]) {
      t.sideBox("frame", s, 0.32, 9.16, 1.31, 1.345, 1.42, H + 0.02);
      t.sideBox("steel", s, 0.32, 9.1, 1.055, 1.08, 1.42, 1.47);
      // the brake, steam and vacuum pipes clipped to its side
      const run = (name: string, y: number, z: number): void => m.rod(name, [t.X(0.5), y, s * z], [t.X(9.15), y, s * z], 0.026, 6);
      run("pipe", 1.28, 1.5);
      run("cream", 1.21, 1.505);
      run("duct", 1.135, 1.52);
      for (const x of [1.2, 2.6, 4.1, 5.6, 7.1, 8.6]) t.sideBox("frame", s, x - 0.02, x + 0.02, 1.09, 1.32, 1.42, 1.555);
      // steps: two at the rear corner, two under the crew's doorway
      t.sideBox("frame", s, 9.2, 9.24, 0.42, 1.06, 1.14, 1.4);
      for (const y of [0.45, 0.86]) t.sideBox("chromeShade", s, 8.98, 9.26, y - 0.02, y + 0.006, 1.12, 1.48);
      t.sideBox("frame", s, 0.36, 0.4, 0.57, 1.06, 1.2, 1.44);
      t.sideBox("chromeShade", s, 0.32, 0.6, 0.55, 0.576, 1.18, 1.5);
    }
    t.box("frame", 2.05, 2.35, 0.7, 1.06, -0.45, 0.45);
    t.box("frame", 7.5, 7.8, 0.7, 1.06, -0.45, 0.45);
    // between the bogies: the brake cylinder and its reservoir
    m.rod("frame", [t.X(4.25), 0.82, -0.55], [t.X(5.6), 0.82, -0.55], 0.2, 12);
    m.rod("frame", [t.X(4.4), 0.8, 0.6], [t.X(5.1), 0.8, 0.6], 0.23, 12);
    m.rod("steel", [t.X(5.1), 0.8, 0.6], [t.X(5.75), 0.8, 0.6], 0.03, 6);
    // the drag beam and draw bar at the engine's end
    t.box("frame", 0.3, 0.34, 0.92, 1.33, -1.3, 1.3);
    t.box("frame", 0, 0.32, 0.98, 1.12, -0.2, 0.2);
  });
  drawGear(t, -1, WP.tenderEnd - 0.62, WP.tenderEnd, l);
}

/** One side of a tender bogie: the deep cast frame arched over both boxes, the swan-necked equaliser before it, coil springs between. */
export function tenderBogie(t: Steam, frame: { x0: number; x1: number; y: number }): void {
  const m = t.m;
  const near = T.axles.filter((x) => x > frame.x0 && x < frame.x1);
  const [a, b] = [near[0]!, near[1]!], c = (a + b) / 2, y = T.wheel / 2;
  for (const s of [1, -1]) {
    plate(t, "frame", s, [
      [a - 0.42, 0.62, 0.86], [a - 0.2, 0.34, 0.98], [a - 0.15, 0.34, 1.0], [a - 0.15, 0.7, 1.0], [a + 0.15, 0.7, 1.0], [a + 0.15, 0.34, 1.0], [a + 0.24, 0.34, 1.0], [a + 0.36, 0.62, 1.0],
      [b - 0.36, 0.62, 1.0], [b - 0.24, 0.34, 1.0], [b - 0.15, 0.34, 1.0], [b - 0.15, 0.7, 1.0], [b + 0.15, 0.7, 1.0], [b + 0.15, 0.34, 1.0], [b + 0.2, 0.34, 0.98], [b + 0.42, 0.62, 0.86],
    ], 0.98, 1.06);
    for (const x of [a, b]) axleBox(t, s, x, y, 0.9, 1.15, "cream");
    // the equaliser: over the boxes, down in a swan's neck, level between
    plate(t, "castEdge", s, [
      [a - 0.14, 0.7, 0.8], [a + 0.12, 0.7, 0.83], [a + 0.24, 0.58, 0.82], [a + 0.34, 0.42, 0.74], [a + 0.44, 0.34, 0.58], [a + 0.54, 0.32, 0.5],
      [b - 0.54, 0.32, 0.5], [b - 0.44, 0.34, 0.58], [b - 0.34, 0.42, 0.74], [b - 0.24, 0.58, 0.82], [b - 0.12, 0.7, 0.83], [b + 0.14, 0.7, 0.8],
    ], 1.09, 1.15);
    for (const x of [c - 0.17, c + 0.17]) for (let k = 0; k < 3; k++) t.cylY("duct", x, s * 1.09, 0.5 + k * 0.08, 0.545 + k * 0.08, 0.085, 8);
    t.sideBox("frame", s, c - 0.3, c + 0.3, 0.74, 0.8, 1.0, 1.16);
    for (const x of [a + 0.44, b - 0.44]) m.rod("duct", [t.X(x), 0.46, s * 1.14], [t.X(x), 0.46, s * 1.18], 0.045, 8);
    t.sideBox("castEdge", s, c - 0.03, c + 0.03, 0.24, 0.55, 1.15, 1.17);
    // brake blocks between the wheels
    for (const x of [a + 0.52, b - 0.52]) t.sideBox("smokebox", s, x - 0.03, x + 0.03, 0.26, 0.66, 0.69, 0.79);
  }
  // the bolster across and the end stretchers
  t.box("frame", c - 0.22, c + 0.22, 0.5, 0.72, -0.98, 0.98);
  for (const x of [a - 0.4, b + 0.36]) t.box("frame", x, x + 0.04, 0.66, 0.82, -0.98, 0.98);
}

export function wpTender(l: WpLivery): LocoSpec {
  return {
    title: "IR WP tender",
    palette: wpPalette(l),
    heads: [0, WP.tenderEnd],
    beams: { front: false, rear: false },
    bogies: [{ x0: T.axles[0]! - 0.6, x1: T.axles[1]! + 0.6, y: 0.6 }, { x0: T.axles[2]! - 0.6, x1: T.axles[3]! + 0.6, y: 0.6 }],
    ownTruckFrames: true,
    drawOnTruckFrame: tenderBogie,
    gear: { wheels: T.axles.map((x) => ({ x, d: T.wheel, spokes: 12 })), engines: [], cylinderZ: 1.1, reference: 0, wheelMaterial: "wheel", noBuriedFaces: true },
    extras: (t) => {
      tank(t, l);
      lining(t, l);
      rear(t);
      underframe(t, l);
    },
  };
}
