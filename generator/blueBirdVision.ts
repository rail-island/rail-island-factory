// The Blue Bird Vision school bus (docs/models/recognisable-buses.md): the second generation (2008
// on) with the silver grille and the round badge, as the two 2020 buses in assets/blue-bird-vision/
// show it, painted as Randolph Township's no. 74. The kit's shell ends upright at the bulkhead;
// ahead of it stand two faces (busFace.ts): the cowl with the wide windscreen under the black and
// yellow lamp cap, and the hood with its wings in one piece, low and blunt. The tail is a third,
// with the emergency door.
//
// u is metres from the nose, y above the road. On the front lat = -z, on the tail lat = +z.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { CabNose, Pt } from "./cabNose.ts";
import { drawFaceOn, type BusFace } from "./busFace.ts";
import { box, disc, flat, laid, rect } from "./bristolLodekka.ts";
import { halfWidth } from "./busBody.ts";
import { AXLE_FACTOR, sidePoint } from "./busKit.ts";
import type { CityCtx } from "./cityBuses.ts";
import { axleHousing, cornered, mirrored, sideMark } from "./oldBusParts.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { cap, glazed, moulding } from "./usBusParts.ts";
import { arc, block, plate } from "./vehicleParts.ts";
import type { WorldBusSpec } from "./worldBusKit.ts";

/** Metres from the nose: the bulkhead, the cowl's front, the hood's nose panel's back; heights: the four rails, the side glass, the lamp cap. */
export const VISION = {
  bulkhead: 1.6, cowl: 1.22, panel: 0.2, wing: 1.17,
  rails: [[0.7, 0.8], [1.22, 1.33], [1.53, 1.64], [1.87, 1.98]], glass: [2.04, 2.71], cap: [2.58, 3.02],
  eave: 2.86, roof: 3.2,
} as const;

const LIVERY = {
  body: "#f2a705", black: "#17191c", rub: "#17191c", bumper: "#1b1d20", silver: "#b9bec3", slat: "#cfd3d7", grille: "#22252a",
  white: "#f4f5f4", roof: "#f1f2ef", badge: "#1f6f9f", logo: "#2a86c4", sash: "#a9aeb2", doorFrame: "#b8bcc0", warnAmber: "#ff9a1f", warnRed: "#d0202a",
  stop: "#cf2027", rim: "#2a2c2f", hub: "#1d1f22", nut: "#6d7176", archTrim: "#17191c", marker: "#eb9a1e",
};

const [C0, C1] = VISION.cap;

/** Lettering as triangles, its middle at t = 0 and its foot at y0. */
function words(text: string, y0: number, h: number, w: number, gap: number, stroke: number): Pt[] {
  return strokeText(text, -strokeWidth(text, w, gap) / 2, y0, h, w, gap, false, stroke);
}

/** The lamp cap of either end: black panels with the red and amber warning lamps in their hoods, SCHOOL BUS between them, clearance lamps on the brow. */
function lampCap(m: MeshBuilder, n: CabNose, clearance: string): void {
  m.scope("lamp cap", () => {
    const right = cornered([[0.5, C0, 0.01], [1.14, C0, 0.05], [1.09, C1 - 0.03, 0.2], [0.5, C1, 0.01]], 2);
    for (const p of [right, mirrored(right)]) laid(m, n, "black", p, 0.004);
    n.decal("black", words("SCHOOL BUS", C0 + 0.1, 0.24, 0.068, 0.031, 0.026), 0.004);
    for (const s of [-1, 1]) for (const [l, mat] of [[0.67, "warnAmber"], [0.93, "warnRed"]] as const) {
      cap(m, n, "rub", s * l, C0 + 0.21, disc(0.115, 0.115, 10), 0.03);
      cap(m, n, mat, s * l, C0 + 0.21, disc(0.092, 0.092, 10), 0.036, true, -0.03);
    }
    for (const l of [-0.17, 0, 0.17]) cap(m, n, clearance, l, 3.09, rect(0.09, 0.035), 0.02);
    for (const s of [-1, 1]) cap(m, n, clearance, s * 0.92, 3.075, rect(0.09, 0.035), 0.02);
  });
}

// ---------------------------------------------------------------------------
// the cowl: the windscreen and the cap over it

const COWL: BusFace = {
  bands: [[VISION.wing, VISION.roof, "body"]], roof: "body",
  face: {
    dJoin: VISION.bulkhead - VISION.cowl, dSide: 0.3,
    profile: [[VISION.wing, 0.02], [1.74, 0.02], [2.5, 0.09], [C0, 0.03], [2.95, 0.03], [3.08, 0.08], [3.15, 0.18], [VISION.roof, 0.37]],
    corner: [[VISION.wing, 0.3], [2.5, 0.3], [C0, 0.3], [VISION.roof, 0.4]], cornerDepth: [[VISION.wing, 0.24], [2.5, 0.22], [2.95, 0.24], [3.08, 0.22], [VISION.roof, 0]],
    bulge: 0.05, cols: [2, 3, 1, 1], tolerance: 0.05,
    rows: [1.74, 2.5, C0, C1 - 0.07, 3.08, 3.15], roofFrom: VISION.roof - 0.001,
    panes: [],
    fittings: (m, n) => {
      m.scope("windscreen", () => {
        const right = cornered([[0.018, 1.79, 0.01], [1.16, 1.78, 0.07], [1.14, 2.5, 0.07], [0.018, 2.51, 0.01]], 2);
        for (const p of [right, mirrored(right)]) glazed(m, n, p, 0.03, "glassDark", true);
        for (const s of [-1, 1]) {
          const p = ([lat, y]: Pt): Vec3 => { const f = n.frameAt(lat, y); return [f.p[0] + 0.03, f.p[1], f.p[2]]; };
          m.rod("black", p([s * 0.62, 1.72]), p([s * 0.1, 1.83]), 0.012, 4);
        }
      });
      lampCap(m, n, "marker");
    },
  },
};

// ---------------------------------------------------------------------------
// the hood

/** The hood's cross-section, half width by height: upright wings, broad shoulders, the engine's crown. */
const HOOD_HALF: Array<[number, number]> = [[1.18, 0.4], [1.18, 1.2], [1.12, 1.31], [0.95, 1.41], [0.72, 1.53], [0.45, 1.63], [0, 1.67]];
const HOOD: Array<[number, number]> = [...HOOD_HALF, ...HOOD_HALF.slice(0, -1).map(([z, y]): [number, number] => [-z, y]).reverse()];

const BONNET: BusFace = {
  bands: [[0.4, 0.75, "bumper"], [0.75, 1.67, "body"]], roof: "body",
  face: {
    dJoin: VISION.bulkhead + 0.02, dSide: 0.2,
    joinBack: [[0.4, VISION.panel], [VISION.wing - 0.02, VISION.panel], [VISION.wing, VISION.bulkhead + 0.02], [1.67, VISION.bulkhead + 0.02]],
    profile: [[0.4, 0.06], [0.46, 0.03], [0.72, 0.02], [0.75, 0.01], [0.95, 0], [1.15, 0.03], [1.27, 0.1], [1.35, 0.22], [1.44, 0.46], [1.55, 0.86], [1.63, 1.2], [1.67, 1.6]],
    corner: [[0.4, 0.4], [1.12, 0.42], [1.35, 0.6], [1.67, 0.5]], cornerDepth: [[0.4, 0.13], [0.75, 0.17], [1.12, 0.16], [1.27, 0.42], [1.4, 0.6], [1.55, 0.5], [1.67, 0]],
    bulge: 0.03, cols: [3, 4, 1, 1], tolerance: 0.04,
    rows: [0.75, 0.95, 1.1, 1.2, 1.27, 1.35, 1.44, 1.55, 1.63], roofFrom: 1.7, panes: [],
    fittings: (m, n) => hoodFittings(m, n),
  },
};

function hoodFittings(m: MeshBuilder, n: CabNose): void {
  // the trapezoid: a broad silver frame, the dark opening, five slats, the blue disc on its head
  m.scope("grille", () => {
    const at = ([lat, y]: Pt, out: number): Vec3 => { const f = n.frameAt(lat, y); return [f.p[0] + f.n[0] * out, f.p[1] + f.n[1] * out, f.p[2] + f.n[2] * out]; };
    const outer = cornered([[-0.41, 0.76, 0.06], [0.41, 0.76, 0.06], [0.53, 1.27, 0.09], [-0.53, 1.27, 0.09]], 2);
    laid(m, n, "silver", outer, 0.02, true);
    laid(m, n, "grille", [[-0.36, 0.82], [0.36, 0.82], [0.47, 1.21], [-0.47, 1.21]], 0.0215);
    for (let i = 0; i < 5; i++) {
      const y = 0.865 + i * 0.075;
      const l = 0.36 + ((y - 0.82) / 0.39) * 0.11;
      for (const [a, b] of [[-l, 0], [0, l]] as const) flat(m, "slat", [at([a, y - 0.014], 0.025), at([b, y - 0.014], 0.025), at([b, y + 0.014], 0.025), at([a, y + 0.014], 0.025)], [1, 0, 0]);
    }
    cap(m, n, "silver", 0, 1.235, disc(0.125, 0.088, 14), 0.036);
    cap(m, n, "badge", 0, 1.235, disc(0.11, 0.074, 14), 0.04, false);
    for (const p of [[[-0.07, 0.03], [0.07, 0.012], [0.03, -0.004], [-0.03, 0.005]], [[-0.05, -0.015], [0.03, -0.006], [0.07, -0.03], [0.01, -0.036]]] as Pt[][]) cap(m, n, "white", 0, 1.235, p, 0.044, false);
  });
  m.scope("lamps", () => {
    for (const s of [-1, 1]) {
      const q = (pts: Pt[]): Pt[] => (s > 0 ? pts : mirrored(pts));
      laid(m, n, "silver", q([[0.6, 0.845], [1.145, 0.86], [1.145, 1.045], [0.7, 1.01]]), 0.004);
      laid(m, n, "lampHead", q([[0.63, 0.86], [1.0, 0.868], [1.0, 1.02], [0.72, 0.995]]), 0.008);
      laid(m, n, "lampAmber", q([[1.015, 0.87], [1.13, 0.875], [1.13, 1.03], [1.015, 1.022]]), 0.008);
    }
  });
  m.scope("bumper", () => {
    moulding(m, n, [[0.44, -0.03], [0.43, 0.02], [0.7, 0.03], [0.745, -0.01]], ["bumper", "bumper", "bumper"], [-1.97, -1.67, -1.33, -1, 0, 1, 1.33, 1.67, 1.97], 1.2);
    for (const s of [-1, 1]) cap(m, n, "rub", s * 0.75, 0.6, rect(0.12, 0.07), 0.034, false);
    cap(m, n, "plate", -0.12, 0.6, rect(0.31, 0.155), 0.04);
  });
}

// ---------------------------------------------------------------------------
// the tail

const REAR: BusFace = {
  bands: [[0.7, VISION.roof, "body"]], roof: "body",
  face: {
    dJoin: 0.4, dSide: 0.2,
    joinBack: [[0.7, 0.2], [2.95, 0.22], [VISION.roof, 0.4]],
    profile: [[0.7, 0], [2.0, 0.005], [2.5, 0.03], [C0, 0.01], [2.95, 0.02], [3.08, 0.08], [3.15, 0.17], [VISION.roof, 0.38]],
    corner: [[0.7, 0.18], [2.95, 0.2], [VISION.roof, 0.4]], cornerDepth: [[0.7, 0.15], [2.95, 0.16], [3.08, 0.16], [VISION.roof, 0]],
    bulge: 0.02, cols: [2, 3, 1, 1], tolerance: 0.05,
    rows: [2.0, 2.5, C0, 2.95, 3.08, 3.15], roofFrom: VISION.roof - 0.001,
    panes: [],
    fittings: (m, n) => rearFittings(m, n),
  },
};

function rearFittings(m: MeshBuilder, n: CabNose): void {
  lampCap(m, n, "reflector");
  m.scope("emergency door", () => {
    for (const s of [-1, 1]) laid(m, n, "rub", box(s * 0.475 - 0.008, s * 0.475 + 0.008, 0.86, 2.55), 0.003);
    for (const y of [0.86, 2.534]) laid(m, n, "rub", box(-0.467, 0.467, y, y + 0.016), 0.003);
    glazed(m, n, cornered([[-0.4, 1.86, 0.1], [0.4, 1.86, 0.1], [0.38, 2.46, 0.1], [-0.38, 2.46, 0.1]], 2), 0.03, "glassDark");
    glazed(m, n, cornered([[-0.36, 1.03, 0.1], [0.36, 1.03, 0.1], [0.36, 1.48, 0.1], [-0.36, 1.48, 0.1]], 2), 0.03, "glassDark");
    cap(m, n, "rub", -0.33, 1.67, [[-0.05, -0.09], [0.0, -0.1], [0.045, 0.06], [0, 0.1], [-0.05, 0.08]], 0.03);
  });
  const side = cornered([[0.53, 1.86, 0.08], [1.08, 1.86, 0.08], [1.05, 2.46, 0.14], [0.53, 2.46, 0.08]], 2);
  for (const p of [side, mirrored(side)]) glazed(m, n, p, 0.03, "glassDark");
  m.scope("lamps", () => {
    for (const s of [-1, 1]) {
      // three in a row over the rail, amber, red and clear from the corner in; one red under it
      for (const [l, y, r, mat] of [[1.0, 1.755, 0.09, "lampAmber"], [0.8, 1.755, 0.09, "lampRed"], [0.615, 1.755, 0.062, "lampHead"], [0.78, 1.4, 0.072, "lampRed"]] as const) {
        cap(m, n, "rub", s * l, y, disc(r + 0.014, r + 0.014, 10), 0.014);
        cap(m, n, mat, s * l, y, disc(r, r, 10), 0.02, true, -0.014);
      }
      cap(m, n, "reflector", s * 0.98, 1.43, disc(0.03, 0.045, 6), 0.01);
    }
    cap(m, n, "plate", -0.78, 1.12, rect(0.31, 0.155), 0.01);
  });
  m.scope("rails", () => {
    // the third rail runs on to the door, the others end round the corner
    VISION.rails.slice(1).forEach(([a, b], i) => {
      const u = i === 1 ? 0.62 : 1.33;
      const us = i === 1 ? [u, 1, 1.33, 1.67, 2] : [u, 1.67, 2];
      for (const s of [-1, 1]) moulding(m, n, [[a, -0.004], [a + 0.012, 0.012], [b - 0.012, 0.012], [b, -0.004]], ["rub", "rub", "rub"], s > 0 ? us : us.map((v) => -v).reverse());
    });
  });
}

// ---------------------------------------------------------------------------
// the sides, the wings, the mirrors, the arms

/** A black rail pressed out of side `sd`. */
function railOn(c: CityCtx, sd: number, u0: number, u1: number, [y0, y1]: readonly [number, number]): void {
  const m = c.m();
  const p = (u: number, y: number, out: number): Vec3 => sidePoint(c.frame, sd, c.x(u), y, out);
  const row = (a: Pt, b: Pt, ny: number): void => flat(m, "rub", [p(u0, a[0], a[1]), p(u1, a[0], a[1]), p(u1, b[0], b[1]), p(u0, b[0], b[1])], [0, ny, sd]);
  row([y0, 0], [y0 + 0.012, 0.012], -1);
  row([y0 + 0.012, 0.012], [y1 - 0.012, 0.012], 0);
  row([y1 - 0.012, 0.012], [y1, 0], 1);
  for (const [u, k] of [[u0, 1], [u1, -1]] as const) flat(m, "rub", [p(u, y0, 0), p(u, y0 + 0.012, 0.012), p(u, y1 - 0.012, 0.012), p(u, y1, 0)], [k, 0, 0]);
}

/** One sash window: the pale frame, the two panes. */
function sash(c: CityCtx, sd: number, u0: number, u1: number, low = VISION.glass[0] as number): void {
  const mid = (low + VISION.glass[1]) / 2 + 0.02;
  sideMark(c, sd, u0, u1, low, VISION.glass[1], "sash", 0.004);
  sideMark(c, sd, u0 + 0.022, u1 - 0.022, low + 0.022, mid - 0.014, "glassDark", 0.006);
  sideMark(c, sd, u0 + 0.022, u1 - 0.022, mid + 0.014, VISION.glass[1] - 0.022, "glassDark", 0.006);
}

/** The passenger windows: the first one's front edge, the pitch, how many. */
export const WINDOWS = { from: 2.62, pitch: 0.7, count: 11 } as const;

function sides(c: CityCtx, s: WorldBusSpec): void {
  const L = s.length;
  const back = L - 0.2;
  const d1 = s.doors[0]![1];
  const end = WINDOWS.from + WINDOWS.count * WINDOWS.pitch;
  for (const sd of [-1, 1]) {
    c.d.fit("windows", c.x(6), () => {
      sideMark(c, sd, WINDOWS.from - 0.03, end + 0.01, VISION.glass[0] - 0.02, VISION.glass[1] + 0.02, "black", 0.002);
      for (let i = 0; i < WINDOWS.count; i++) sash(c, sd, WINDOWS.from + i * WINDOWS.pitch, WINDOWS.from + (i + 1) * WINDOWS.pitch - 0.045);
      if (sd < 0) {
        sideMark(c, sd, 1.7, 2.36, 1.83, VISION.glass[1] + 0.02, "black", 0.002);
        sash(c, sd, 1.73, 2.33, 1.86);
      }
    });
    c.d.lod.glass.push({ s: sd, x: [c.x(end), c.x(sd < 0 ? 1.73 : WINDOWS.from)], y: [VISION.glass[0], VISION.glass[1]] });
    c.d.fit("rub rails", c.x(6), () => {
      const a = s.axles[1]!.at;
      const from = sd > 0 ? d1 + 0.06 : 2.46;
      VISION.rails.forEach((r, i) => {
        const runs: Array<[number, number]> = i ? [[from, back]] : [[sd > 0 ? d1 + 0.6 : from, a - 0.68], [a + 0.68, back]];
        for (const [u0, u1] of runs) railOn(c, sd, u0, u1, r);
      });
    });
    c.d.fit("lettering", c.x(5), () => {
      const m = c.m();
      const put = (u: number, mat: string, tris: readonly Pt[], out = 0.004): void => m.facets(mat, tris.map(([t, y]) => sidePoint(c.frame, sd, c.x(u) + sd * t, y, out)), [0, 0, sd]);
      put(5.9, "black", words("RANDOLPH TOWNSHIP BOARD OF EDUCATION", 1.705, 0.105, 0.05, 0.024, 0.014));
      if (sd < 0) put(1.84, "black", words("74", 1.58, 0.13, 0.07, 0.035, 0.02));
      // the bird on the cap's end, flying forward
      for (const p of [[[1.78, 2.98], [1.98, 2.9], [2.2, 2.93], [2.02, 2.985]], [[1.84, 2.79], [2.0, 2.895], [2.26, 2.85], [2.06, 2.86]]] as Pt[][]) flat(m, "logo", p.map(([u, y]) => sidePoint(c.frame, sd, c.x(u), y, 0.012)), [0, 0.3, sd]);
    });
    c.d.fit("side lamps", c.x(3), () => {
      for (const [u, y, mat] of [[1.75, 2.8, "marker"], [L - 0.5, 2.8, "reflector"], [3.2, 1.755, "marker"], [L - 0.5, 1.12, "reflector"]] as const) sideMark(c, sd, u - 0.05, u + 0.05, y - 0.02, y + 0.02, mat, 0.012);
      // on the wing's shoulder: the turn lamp over the wheel, the black vent at the hood's foot
      const on = (mat: string, pts: Pt[], out: number): void => flat(c.m(), mat, pts.map(([u, y]): Vec3 => [c.x(u), y, sd * (halfWidth(HOOD, y) + out)]), [0, 0.5, sd]);
      on("rub", [[0.93, 1.21], [1.07, 1.21], [1.07, 1.3], [0.93, 1.3]], 0.006);
      on("lampAmber", [[0.945, 1.22], [1.055, 1.22], [1.055, 1.29], [0.945, 1.29]], 0.01);
      on("rub", [[1.26, 1.22], [1.4, 1.205], [1.4, 1.3], [1.2, 1.305]], 0.006);
    });
  }
  // the service panels behind the hood on the driver's side
  c.d.fit("panel joints", c.x(2), () => {
    for (const [u0, u1, y0, y1] of [[1.66, 1.67, 0.75, 1.75], [2.4, 2.41, 0.75, 1.8], [1.67, 2.4, 1.3, 1.31], [1.67, 2.4, 1.74, 1.75]] as const) sideMark(c, -1, u0, u1, y0, y1, "archTrim", 0.004);
    for (let i = 0; i < 5; i++) sideMark(c, -1, 1.72, 1.92, 1.36 + i * 0.05, 1.38 + i * 0.05, "archTrim", 0.004);
  });
}

/** The octagon folded against the left side, its hinge box ahead of it. */
function stopArm(c: CityCtx): void {
  c.d.fit("stop arm", c.x(2.8), () => {
    const m = c.m();
    const [u, y, z] = [2.84, 1.72, -(c.hw + 0.02)];
    const oct = (r: number): Pt[] => Array.from({ length: 8 }, (_, i): Pt => [r * Math.cos(((i + 0.5) * Math.PI) / 4), r * Math.sin(((i + 0.5) * Math.PI) / 4)]);
    m.slab("white", oct(0.25).map(([a, b]): Vec3 => [c.x(u) + a, y + b, z]), [0, 0, 0.012]);
    flat(m, "stop", oct(0.228).map(([a, b]): Vec3 => [c.x(u) + a, y + b, z - 0.003]), [0, 0, -1]);
    m.facets("white", words("STOP", y - 0.065, 0.13, 0.062, 0.026, 0.022).map(([t, yy]): Vec3 => [c.x(u) - t, yy, z - 0.006]), [0, 0, -1]);
    for (const dy of [-0.155, 0.155]) flat(m, "warnRed", disc(0.035, 0.035, 8).map(([a, b]): Vec3 => [c.x(u) + a, y + dy + b, z - 0.006]), [0, 0, -1]);
    block(m, "black", c.x(2.6), c.x(2.47), 1.6, 1.84, -c.hw - 0.032, -c.hw + 0.02);
  });
}

function wings(c: CityCtx, s: WorldBusSpec): void {
  const [xa, xb, xp] = [c.x(s.axles[0]!.at), c.x(VISION.bulkhead), c.nose + VISION.bulkhead - VISION.panel];
  const ay = s.wheelRadius * AXLE_FACTOR;
  const lid = VISION.wing - 0.002;
  c.d.fit("wings", xa, () => {
    const m = c.m();
    // the nose panel's back, the hood's underside, the engine between the wheels
    flat(m, "under", [[xp, 0.4, -1.18], [xp, 0.4, 1.18], [xp, lid, 1.18], [xp, lid, -1.18]], [-1, 0, 0]);
    flat(m, "under", [[xp, lid, -1.18], [xp, lid, 1.18], [xb - 0.02, lid, 1.18], [xb - 0.02, lid, -1.18]], [0, -1, 0]);
    block(m, "under", xb - 0.02, xp + 0.02, 0.42, lid + 0.01, -0.42, 0.42);
    for (const sd of [-1, 1]) {
      const [za, zb] = sd > 0 ? [0.86, 1.178] : [-1.178, -0.86];
      // the round opening: the wing filled in from the hood's edge down to an arc clear of the tyre at any lock
      const r = 0.69;
      const arch = arc(xa, ay, r, 0.32, Math.PI - 0.33, 8).map(([x, y]): [number, number] => [x, Math.min(y, lid - 0.004)]);
      plate(m, "body", arch.map(([x]): [number, number] => [x, lid]), arch, za, zb);
      const [a, b] = [arch[0]!, arch[arch.length - 1]!];
      block(m, "body", a[0], xp + 0.002, a[1], lid, za, zb);
      block(m, "body", xb - 0.01, b[0], b[1], lid, za, zb);
    }
  });
}

/** The crossover mirrors on their tripods over the wings, the pairs of mirrors on the cowl's corners, the turn lamps. */
function mirrors(c: CityCtx): void {
  c.d.fit("mirrors", c.x(0.7), () => {
    const m = c.m();
    const head = (u: number, y: number, z: number, rz: number, ry: number): void => {
      const ring = (k: number, x: number): Vec3[] => disc(rz * k, ry * k, 10).map(([a, b]): Vec3 => [x, y + b, z + a]);
      m.slab("frame", ring(1, c.x(u)), [0.03, 0, 0]);
      m.slab("frame", ring(0.7, c.x(u) + 0.025), [0.04, 0, 0]);
          };
    for (const sd of [-1, 1]) {
      const tip: Vec3 = [c.x(0.27), 1.68, sd * 1.12];
      for (const [u, y, z] of [[0.62, 1.2, 1.06], [0.86, 1.3, 1.06], [0.74, 1.36, 0.84]] as const) m.rod("frame", [c.x(u), y, sd * z], tip, 0.013, 4);
      head(0.3, 1.72, sd * 1.14, 0.15, 0.105);
      // the arm out of the pillar, two heads one over the other
      m.rod("frame", [c.x(1.42), 2.52, sd * 1.17], [c.x(1.2), 2.5, sd * 1.27], 0.013, 4);
      m.rod("frame", [c.x(1.2), 2.5, sd * 1.27], [c.x(1.2), 1.86, sd * 1.27], 0.013, 4);
      m.rod("frame", [c.x(1.2), 1.86, sd * 1.27], [c.x(1.44), 1.84, sd * 1.19], 0.013, 4);
      for (const [y0, y1] of [[2.12, 2.44], [1.88, 2.08]] as const) {
        block(m, "frame", c.x(1.23), c.x(1.16), y0, y1, sd > 0 ? 1.195 : -1.345, sd > 0 ? 1.345 : -1.195);
        flat(m, "glass", [[c.x(1.233), y0 + 0.02, sd * 1.21], [c.x(1.233), y1 - 0.02, sd * 1.21], [c.x(1.233), y1 - 0.02, sd * 1.33], [c.x(1.233), y0 + 0.02, sd * 1.33]], [-1, 0, 0]);
      }
    }
  });
  // the crossing arm folded along the bumper, its base on the right
  c.d.fit("crossing arm", c.x(0), () => {
    const m = c.m();
    m.rod("marker", [c.x(-0.06), 0.455, 0.78], [c.x(-0.06), 0.455, -0.78], 0.022, 6);
    block(m, "frame", c.x(0.06), c.x(-0.09), 0.42, 0.6, 0.76, 0.92);
  });
}

/** What the kit does not draw. */
function extras(c: CityCtx, s: WorldBusSpec): void {
  const from = VISION.wing;
  c.d.fit("cowl", c.nose + 0.2, () => {
    const half = c.frame.section.filter(([z, y]) => z >= 0 && y > from + 1e-6);
    const w = halfWidth(c.frame.section, from);
    drawFaceOn(c.m(), COWL, 1, c.x(VISION.cowl), [[-w, from], [w, from], ...half, ...half.filter(([z]) => z > 0).map(([z, y]): [number, number] => [-z, y]).reverse()]);
  });
  c.d.fit("hood", c.x(0.8), () => drawFaceOn(c.m(), BONNET, 1, c.x(0), HOOD));
  wings(c, s);
  mirrors(c);
  sides(c, s);
  stopArm(c);
  // the rear bumper, deep and black, hung under the floor
  c.d.fit("rear bumper", c.tail, () => {
    const p: Pt[] = [[-0.06, 1.04], [0.03, 1.21], [0.32, 1.21]];
    const ring = [...p, ...p.map(([x, z]): Pt => [x, -z]).reverse()];
    c.m().slab("bumper", ring.map(([x, z]): Vec3 => [c.tail + x, 0.4, z]), [0, 0.38, 0]);
  });
  // the stepwell under the service door, below the body's underside: the dark steps behind the
  // leaves, the panel behind the door down to the steps' foot, a dark box under the floor
  const [d0, d1] = s.doors[0]!;
  c.d.fit("stepwell", c.x((d0 + d1) / 2), () => {
    const m = c.m();
    const y0 = s.door.bottom + 0.02;
    const top = s.floor + 0.01;
    block(m, "black", c.x(d1) + 0.02, c.x(d0) - 0.02, y0, top, c.hw - 0.7, c.hw - 0.03);
    block(m, "body", c.x(d1 + 0.55), c.x(d1), y0, top, c.hw - 0.7, c.hw - 0.004);
    block(m, "black", c.x(d1 + 0.55) + 0.015, c.x(d0) - 0.02, y0 + 0.04, top - 0.005, -c.hw + 0.25, c.hw - 0.69);
  });
  axleHousing(c, s.axles[1]!.at, 0.6, 0.72, 1.1);
  // from afar: the hood in two steps, the rails, the black lamp cap
  c.d.roofItem(c.x(VISION.bulkhead) - 0.02, c.x(0), -1.15, 1.15, 0.45, 1.28, "body");
  c.d.roofItem(c.x(VISION.bulkhead) - 0.02, c.x(0.45), -0.8, 0.8, 1.26, 1.58, "body");
  for (const sd of [-1, 1]) for (const [a, b] of VISION.rails.slice(1)) c.d.sidePaint(sd, "rub", [c.tail, c.x(sd > 0 ? d1 : VISION.bulkhead)], [a, b]);
  for (const end of [-1, 1]) c.d.endPaint(end, C0, C1 - 0.12, "black");
}

/** The bus: the figures of worldBuses3.ts's design with its own ends, windows and livery. */
export function vision(s: WorldBusSpec): WorldBusSpec {
  return {
    ...s, belt: 2.0, eave: VISION.eave, roofEdge: 0.36, tumble: 0.02,
    livery: LIVERY, paint: [[-1, 12, 3.09, 3.4, "roof"]], windows: [],
    door: { ...s.door, bottom: 0.36, top: 2.68, leafMat: "doorFrame", surround: "doorFrame", panes: [[1.62, 2.58], [0.52, 1.5]], leaves: 2, swing: "out" },
    screen: { y0: 1.74, y1: 2.5, half: 1.1 }, back: { window: [1.8, 2.44, 0.35], lamps: 1.3 }, grille: undefined, mirrors: "none",
    faces: { rear: REAR }, displays: false, detail: true, extras,
  };
}
