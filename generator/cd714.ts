// The CD 714 (CKD, 1992-1997): T 444.1 / 735 hood locomotives rebuilt with two
// Liaz engines and a new cab, in the blue hoods, red cab and red ends with the
// white arrow. Drawn from photographs (assets/cd-714/SOURCES.md): the body
// here, what it stands on in cd714Under.ts. The vlakosimdb drawing the first
// version followed (assets/cd-714/native) has the lengths right and the hood,
// the cab roof and the ends wrong.
//
// What tells it: hoods only 1.76 m wide and 3.07 m high under a cab 3 m wide
// and 4.18 m high; the cab's windows from just over the hood to the roof, wide
// glass over the hood reaching down one side and a door beside the hood on the
// other; a flat red roof whose edges slope down all round as visors; the tall
// black stack before the cab; the red ends with the broad white arrow, on the
// long hood under a wide grille set toward +Z; lamp boxes on the platform edge.
//
// Metres, +X toward the short hood, +Y up, +Z right, the rail top at y = 0. The
// cab is the same at both ends turned about: its door is at +Z toward the long
// hood, at -Z toward the short one.

import { MeshBuilder, ngon, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { ParamValues } from "./design.ts";
import { block, side } from "./vehicleParts.ts";
import { emblem, runningNumber, type Band } from "./cd163.ts";
import { lerpTable, rect, roundRect, shell, surfaceDecal, surfacePanel, type Place } from "./czElectricKit.ts";
import { DIESEL_PALETTE, boxSpec, c, faceAt, numberText, plate, wallAt, type BoxSpec } from "./smallDieselKit.ts";
import { boxLod, cutBox, locoLod, windowBands } from "./lodLocos.ts";
import { BUFFERS, DECK, HEAD, PIVOT, cd714Under } from "./cd714Under.ts";

export { BUFFERS, PIVOT };

/** 714 017-1, photographed in this paint near Praha-Malesice (assets/cd-714/photo-714-017-side.jpg). */
export const CD714_NUMBER = runningNumber("714", "017");

const PALETTE: Record<string, MaterialSpec> = {
  ...DIESEL_PALETTE,
  blue: c("#1f519c"), blueSeam: c("#122f5e"), blueRoof: c("#24456f", 0.7),
  red: c("#dc3a20"), redSeam: c("#8a2113"), redRoof: c("#c23a26", 0.65),
  white: c("#f0efe9"), whiteSeam: c("#8f8f8a"),
  frame: c("#8b8b7f", 0.7), frameSeam: c("#5a5a52", 0.8), frameLight: c("#aaa99c", 0.7), frameText: c("#d9d8cf", 0.7),
  bogieFrame: c("#77736a", 0.8), bogieEdge: c("#928d81", 0.8), bogie: c("#2a2b2c", 0.85), tank: c("#85867f", 0.7),
  plateBlue: c("#1d4f9a"), plateRim: c("#c9ccca"), slot: c("#131416", 0.9), rubberRim: c("#1c1d1f", 0.7), trim: c("#c8c9c4", 0.6),
  stepYellow: c("#e6bf1c", 0.6), bufferWear: c("#33332f", 0.8), buffer: c("#5c5c54", 0.7), rail: c("#a3a294", 0.6),
  deck: c("#55544d", 0.9), hose: c("#1a1b1c", 0.8), cockRed: c("#b52a26"), cockYellow: c("#dfbf22"), steel: c("#505254", 0.6),
  wheel: c("#33322f", 0.85), spring: c("#3a3936", 0.8), exhaust: c("#1d1e20", 0.85), lampPlate: c("#2b1412", 0.8), roofUnit: c("#d5cfb6", 0.7), antenna: c("#2a62ad"),
};

/** The hoods' end |x|, half width and top. */
const HOOD_X = 6.2, HOOD_W = 0.88, HOOD_Y = 3.07;
/** The cab's walls along the locomotive and the height of its walls. */
const CAB_X = [0.87, 2.9] as const, CAB_Y = 3.88;
/** The roof: its flat top's ends, half width and height, and where the slopes end at the walls. */
const ROOF = { x: [0.35, 3.32] as const, w: 1.05, y: 4.18, foot: [0.72, 3.05] as const, footW: 1.36 };

const BLUE: Band[] = [[DECK, HOOD_Y, "blue"]], RED: Band[] = [[1.45, CAB_Y, "red"]];
const HOOD: BoxSpec = { x0: -HOOD_X, x1: HOOD_X, hw: [[DECK, HOOD_W], [HOOD_Y, HOOD_W]], side: BLUE, end: [[DECK, HOOD_Y, "red"]], corner: "end", roof: "blueRoof" };
const cabHw: ReadonlyArray<readonly [number, number]> = [[1.45, 1.505], [2.87, 1.505], [CAB_Y, 1.32]];
const CAB: BoxSpec = { x0: CAB_X[0], x1: CAB_X[1], hw: cabHw, side: RED, end: RED, roof: "red", chamfer: 0.02, bottom: "underframe" };

/** The part of a convex outline inside another convex one, given counter-clockwise. */
function clip(poly: Ring, by: Ring): Ring {
  let out = poly;
  for (let i = 0; i < by.length && out.length; i++) {
    const a = by[i]!, b = by[(i + 1) % by.length]!;
    const f = (p: readonly [number, number]) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
    const next: Ring = [];
    out.forEach((p, k) => {
      const q = out[(k + 1) % out.length]!, fp = f(p), fq = f(q);
      if (fp >= -1e-9) next.push(p);
      if ((fp > 1e-9 && fq < -1e-9) || (fp < -1e-9 && fq > 1e-9)) next.push([p[0] + ((q[0] - p[0]) * fp) / (fp - fq), p[1] + ((q[1] - p[1]) * fp) / (fp - fq)]);
    });
    out = next;
  }
  return out;
}

// --- the hoods -----------------------------------------------------------------------------------

type Slot = readonly [number, number, number, number];
const TALL = (a: number, b: number): Slot[] => [[a, b, 1.73, 2.91]];
const SPLIT = (a: number, b: number): Slot[] => [[a, b, 1.73, 2.42], [a, b, 2.64, 2.91]];
const PAIR = (a: number, b: number): Slot[] => [[a, b, 1.75, 2.19], [a, b, 2.27, 2.7]];
/** The long hood's right side; its left side is the same turned about the hood's middle, x = -3. */
const LOUVRES: readonly Slot[] = [
  ...TALL(-5.94, -5.58), ...SPLIT(-5.42, -5.06), ...TALL(-4.9, -4.55), ...SPLIT(-4.39, -4.03),
  ...PAIR(-3.69, -3.35), ...PAIR(-3.17, -2.83),
  ...TALL(-1.96, -1.59), ...SPLIT(-1.44, -1.1),
];

/** A louvred opening: pressed slats in the panel's paint over the dark. */
function louvre(m: MeshBuilder, at: Place, n: Vec3, [u0, u1, v0, v1]: Slot, pitch = 0.075, mat = "blue"): void {
  surfacePanel(m, "slot", at, n, rect(u0, v0, u1, v1), -0.005, 0.01);
  const slats: Ring[] = [];
  const k = Math.max(2, Math.round((v1 - v0) / pitch)), p = (v1 - v0) / k;
  for (let i = 0; i < k; i++) slats.push(rect(u0 + 0.012, v0 + p * (i + 0.38), u1 - 0.012, v0 + p * (i + 0.94)));
  surfaceDecal(m, mat, at, n, slats, 0.018);
}

const vline = (x: number, y0 = 1.6, y1 = 2.99): Ring => rect(x - 0.007, y0, x + 0.007, y1);
const hline = (x0: number, x1: number, y: number): Ring => rect(x0, y - 0.007, x1, y + 0.007);

function hoodSides(m: MeshBuilder): void {
  for (const s of [-1, 1])
    m.scope(s > 0 ? "hood right" : "hood left", () => {
      const at = wallAt(s, HOOD_W), n: Vec3 = [0, 0, s];
      const X = (x: number) => (s > 0 ? x : -6 - x), XX = (a: number, b: number): [number, number] => (s > 0 ? [a, b] : [-6 - b, -6 - a]);
      m.scope("louvres", () => { for (const [a, b, y0, y1] of LOUVRES) m.scope("louvre", () => louvre(m, at, n, [...XX(a, b), y0, y1])); });
      m.scope("wide louvre", () => { louvre(m, at, n, [...XX(-0.9, -0.07), 1.64, 2.2], 0.09); surfaceDecal(m, "slot", at, n, [rect(XX(-0.51, 0)[0], 2.44, XX(-0.51, 0)[0] + 0.28, 2.6)], 0.006); });
      if (s < 0) m.scope("dark panels", () => surfaceDecal(m, "slot", at, n, [rect(0.27, 1.72, 0.72, 2.18), rect(0.27, 2.24, 0.72, 2.72)], 0.006));
      m.scope("door seams", () => {
        const q = [-5.52, -5.0, -4.47, -3.95, -3.26, -2.74, -2.05, -1.02, -0.98].map((x) => vline(X(x)));
        q.push(...[-3.86, -2.14].map((x) => rect(x - 0.014, 1.52, x + 0.014, 3.05)), rect(0.1, 1.52, 0.125, 3.05));
        q.push(...([[-6.04, -3.95], [-3.77, -2.23], [-2.05, 0.02]] as const).flatMap(([a, b]) => [hline(a, b, 1.6), hline(a, b, 2.99)]), hline(...XX(-0.98, 0.02), 2.36));
        surfaceDecal(m, "blueSeam", at, n, q, 0.004);
      });
      m.scope("door handles", () => {
        for (const x of [-5.24, -4.21, -2.6, -1.27]) handle(m, at, n, X(x), 2.53);
        if (s > 0) handle(m, at, n, 0.27, 2.5);
        handle(m, at, n, 5.9, 2.53);
      });
      m.scope("short hood", () => {
        surfaceDecal(m, "blueSeam", at, n, [...[3.36, 3.82, 4.26, 4.72, 5.5].map((x) => vline(x)), rect(5.57, 1.52, 5.595, 3.05), hline(2.95, 5.5, 1.6), hline(2.95, 5.5, 2.99)], 0.004);
        if (s > 0) m.scope("low grille", () => louvre(m, at, n, [4.77, 5.46, 1.64, 2.15], 0.085, "blueSeam"));
        surfaceDecal(m, "stepYellow", at, n, [3.1, 3.6, 4.04, 4.5].map((x): Ring => [[x - 0.045, 2.74], [x + 0.045, 2.74], [x, 2.83]]), 0.004);
        surfaceDecal(m, "plateRim", at, n, [ngon(14, 0.12, 0, 5.83, 2.78)], 0.006);
        surfaceDecal(m, "redSeam", at, n, [ngon(14, 0.1, 0, 5.83, 2.78), rect(5.68, 1.68, 5.95, 1.82)], 0.009);
        surfaceDecal(m, "plateRim", at, n, [ngon(8, 0.045, 0, 5.83, 2.78)], 0.012);
      });
      m.scope("red edges", () => surfaceDecal(m, "red", at, n, [rect(-HOOD_X + 0.03, DECK + 0.02, -HOOD_X + 0.13, HOOD_Y), rect(HOOD_X - 0.13, DECK + 0.02, HOOD_X - 0.03, HOOD_Y)], 0.005));
      m.scope("roof edge", () => {
        for (const [a, b] of [[-HOOD_X + 0.13, CAB_X[0]], [CAB_X[1], HOOD_X - 0.13]] as const) block(m, "blueRoof", a, b, HOOD_Y - 0.05, HOOD_Y + 0.012, ...side(s, HOOD_W - 0.03, HOOD_W + 0.025));
        const loop = (mat: string, a: number, b: number) => {
          const z = s * 0.83, y = HOOD_Y + 0.12;
          const pts: Vec3[] = [[a, HOOD_Y, z], [a + 0.07, y, z], [b - 0.07, y, z], [b, HOOD_Y, z]];
          for (let i = 1; i < pts.length; i++) m.rod(mat, pts[i - 1]!, pts[i]!, 0.016, 4);
          if (b - a > 1) m.rod(mat, [(a + b) / 2, HOOD_Y, z], [(a + b) / 2, y, z], 0.013, 4);
        };
        for (const [a, b] of [[-6.0, -3.98], [-3.8, -2.2], [-2.05, -0.05], [3.05, 4.45], [5.62, 6.03]] as const) loop("blue", a, b);
      });
      m.scope("door box", () => {
        // the treadplate box under the cab door, beside the hood
        const [a, b] = s > 0 ? [0.4, CAB_X[0]] : [CAB_X[1], 3.37];
        block(m, "tank", a, b, DECK - 0.005, 1.78, ...side(s, HOOD_W - 0.01, 1.38));
      });
    });
}

function handle(m: MeshBuilder, at: Place, n: Vec3, u: number, v: number, mat = "blueSeam"): void {
  surfaceDecal(m, mat, at, n, [rect(u - 0.11, v - 0.05, u + 0.11, v + 0.05)], 0.009);
  surfacePanel(m, "trim", at, n, rect(u - 0.075, v - 0.018, u + 0.075, v + 0.014), 0, 0.028);
}

/** The white arrow's two halves in (z, y), counter-clockwise. */
const ARROW: readonly Ring[] = [
  [[-0.845, 2.06], [0, 1.75], [0, 2.4], [-0.845, 2.7]],
  [[0, 1.75], [0.845, 2.06], [0.845, 2.7], [0, 2.4]],
];

function twinLamps(m: MeshBuilder, e: number, x: number, y: number, dz: number): void {
  for (const z of [-dz, dz]) {
    const sw = (mat: string, r: number, a: number, b: number) => { const q = ngon(14, r, 0, z, y); m.sweep(mat, "x", q, Math.min(e * a, e * b), q, Math.max(e * a, e * b)); };
    sw("trim", 0.09, x - 0.01, x + 0.045);
    sw("lampHead", 0.074, x + 0.04, x + 0.056);
  }
}

function hoodEnds(m: MeshBuilder): void {
  for (const e of [-1, 1])
    m.scope(e > 0 ? "front end" : "rear end", () => {
      const at = faceAt(e, HOOD_X), n: Vec3 = [e, 0, 0];
      m.scope("white v", () => surfaceDecal(m, "white", at, n, ARROW, 0.004));
      // the emblem by the reader's upper left corner
      m.scope("emblem", () => { const y = e < 0 ? 2.815 : 2.69; m.facets("white", emblem(e < 0 ? -0.79 : 0.77, y, 0.185, e > 0).map(([u, v]) => at(u, v, 0.006)), n); });
      m.scope("roof edge", () => {
        block(m, "red", ...(e > 0 ? [HOOD_X - 0.13, HOOD_X + 0.025] : [-HOOD_X - 0.025, -HOOD_X + 0.13]) as [number, number], HOOD_Y - 0.045, HOOD_Y + 0.012, -HOOD_W - 0.025, HOOD_W + 0.025);
        for (const s of [-1, 1]) {
          const x = e * 6.14, y = HOOD_Y + 0.115, pts: Vec3[] = [[x, HOOD_Y, s * 0.82], [x, y, s * 0.76], [x, y, s * 0.4], [x, HOOD_Y, s * 0.34]];
          for (let i = 1; i < pts.length; i++) m.rod("red", pts[i - 1]!, pts[i]!, 0.016, 6);
        }
      });
      if (e < 0) {
        m.scope("lamp recess", () => {
          plate(m, "red", at, n, -0.29, 0.29, 2.79, 3.025, 0.05);
          surfaceDecal(m, "lampPlate", at, n, [rect(-0.265, 2.81, 0.265, 3.025)], 0.054);
          twinLamps(m, e, HOOD_X + 0.05, 2.92, 0.115);
        });
        m.scope("door", () => {
          const q = (r: Ring) => surfaceDecal(m, "redSeam", at, n, [r], 0.0085);
          q(rect(-0.85, 2.76, -0.385, 2.772)); q(rect(-0.85, 1.6, -0.385, 1.612)); q(rect(-0.857, 1.6, -0.845, 2.772));
          surfaceDecal(m, "slot", at, n, [rect(-0.392, 1.6, -0.378, 2.77)], 0.0085);
          surfacePanel(m, "trim", at, n, rect(-0.7, 2.49, -0.55, 2.54), 0, 0.03);
        });
        m.scope("grille", () => {
          const [z0, z1, y0, y1] = [-0.22, 0.755, 1.83, 2.63];
          surfacePanel(m, "slot", at, n, rect(z0, y0, z1, y1), -0.005, 0.012);
          surfaceDecal(m, "redSeam", at, n, [rect(-0.378, 1.775, 0.83, 1.79), rect(-0.378, 2.7, 0.83, 2.712)], 0.0085);
          // eight wide slats; the arrow is painted across them
          const pale: Ring[] = [], own: Ring[] = [], k = 8, p = (y1 - y0) / k;
          for (let i = 0; i < k; i++) {
            const r = rect(z0 + 0.008, y0 + p * (i + 0.3), z1 - 0.008, y0 + p * (i + 0.86));
            own.push(r);
            for (const half of ARROW) { const q = clip(r, half); if (q.length > 2) pale.push(q); }
          }
          m.scope("slats", () => { surfaceDecal(m, "red", at, n, own, 0.03); surfaceDecal(m, "white", at, n, pale, 0.034); });
        });
      } else {
        m.scope("lamp box", () => {
          // stands up over the hood's edge
          block(m, "lampPlate", HOOD_X - 0.32, HOOD_X + 0.04, 2.93, 3.2, -0.27, 0.27);
          twinLamps(m, e, HOOD_X + 0.04, 3.06, 0.14);
        });
        m.scope("door", () => {
          surfaceDecal(m, "redSeam", at, n, [-0.4, 0, 0.4].flatMap((z) => [rect(z - 0.005, 1.61, z + 0.005, 2.88)]).concat([rect(-0.82, 2.88, 0.82, 2.892), rect(-0.82, 1.598, 0.82, 1.61)]), 0.0085);
          for (const z of [-0.24, 0.24]) { surfaceDecal(m, "redSeam", at, n, [rect(z - 0.11, 2.47, z + 0.11, 2.59)], 0.012); surfacePanel(m, "red", at, n, rect(z - 0.085, 2.505, z + 0.085, 2.55), 0, 0.03); }
        });
      }
    });
}

function hoodRoof(m: MeshBuilder): void {
  m.scope("fan housing", () => {
    const q = (a: number, b: number, z0: number, z1: number): Ring => [[b, z1], [b, z0], [a, z0], [a, z1]];
    m.loft("blueRoof", q(4.52, 5.53, -0.12, 0.84), HOOD_Y - 0.01, q(4.57, 5.48, -0.07, 0.79), 3.3, false);
    m.prism("blueRoof", q(4.52, 5.53, -0.11, 0.83), 3.3, 3.34);
    m.cap("blueRoof", q(4.52, 5.53, -0.11, 0.83), 3.3, false);
    for (const z of [0.05, 0.67]) m.rod("steel", [4.8, 3.33, z], [4.8, 3.42, z], 0.018, 5);
  });
  m.scope("roof joints", () => { for (const x of [-3.86, -2.14, 0.11]) m.cap("blueSeam", [[x + 0.014, 0.8], [x + 0.014, -0.8], [x - 0.014, -0.8], [x - 0.014, 0.8]], HOOD_Y + 0.004); });
}

/** The twin exhaust before the cab: one casing round both pipes to the roof, the pipes out of it. */
function exhaust(m: MeshBuilder): void {
  const z = 0.68, casing: Ring = [[0.17, z - 0.09], [0.24, z - 0.165], [0.55, z - 0.165], [0.62, z - 0.09], [0.62, z + 0.09], [0.55, z + 0.165], [0.24, z + 0.165], [0.17, z + 0.09]];
  const ring = [...casing].reverse();
  m.scope("exhaust", () => {
    m.scope("collar", () => block(m, "tank", 0.2, 0.6, HOOD_Y, HOOD_Y + 0.09, z - 0.18, z + 0.18));
    m.prism("exhaust", ring, HOOD_Y, 4.22);
    for (const x of [0.285, 0.505]) { m.prism("exhaust", ngon(12, 0.1, 0, x, z), 4.2, 4.5, false); m.cap("slot", ngon(12, 0.1, 0, x, z), 4.5); }
  });
  m.emit("smoke", [0.395, 4.5, z], 0.14);
}

// --- the cab -------------------------------------------------------------------------------------

function cab(m: MeshBuilder): void {
  m.scope("shell", () => shell(m, boxSpec(CAB)));
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right side" : "left side", () => {
      const at: Place = (x, y, d) => [x, y, s * (lerpTable(cabHw, y) + d)], n: Vec3 = [0, 0, s];
      for (const [i, [a, b]] of ([[1.03, 1.57], [1.63, 2.17], [2.25, 2.79]] as const).entries())
        m.scope(`window ${i + 1}`, () => {
          m.scope("frame", () => surfacePanel(m, "rubberRim", at, n, roundRect(a, b, 3.07, 3.82, 0.07), -0.01, 0.012));
          m.scope("glass", () => surfacePanel(m, "glass", at, n, roundRect(a + 0.028, b - 0.028, 3.098, 3.792, 0.055), -0.005, 0.018));
        });
      // the wind deflectors between the panes
      m.scope("deflectors", () => { for (const x of [1.6, 2.21]) surfacePanel(m, "red", at, n, rect(x - 0.018, 3.02, x + 0.018, 3.84), 0, 0.045); });
      m.scope("ribs", () => {
        const ys = [2.76, 2.625, 2.49, 2.355, 2.22, 2.085, 1.95];
        for (const y of ys) surfacePanel(m, "red", at, n, rect(1.0, y, 2.77, y + 0.035), 0, 0.016);
        surfaceDecal(m, "redSeam", at, n, ys.map((y) => rect(1.0, y - 0.016, 2.77, y - 0.002)), 0.004);
      });
      m.scope("foot", () => {
        surfaceDecal(m, "redSeam", at, n, [rect(CAB_X[0] + 0.03, 1.865, CAB_X[1] - 0.03, 1.9)], 0.005);
        for (const x of [1.345, 1.89, 2.435]) louvre(m, at, n, [x - 0.22, x + 0.22, 1.54, 1.75], 0.052, "red");
      });
      m.scope("number plate", () => {
        plate(m, "plateRim", at, n, 1.46, 2.34, 2.055, 2.265, 0.024);
        plate(m, "plateBlue", at, n, 1.475, 2.325, 2.07, 2.25, 0.03);
        numberText(m, "white", at, n, CD714_NUMBER, 1.9, 2.16, 0.125, 0.034, s < 0);
      });
      m.scope("emblem", () => {
        plate(m, "red", at, n, 1.75, 2.05, 2.37, 2.61, 0.02);
        m.facets("white", emblem(1.9 - s * 0.128, 2.39, 0.2, s < 0).map(([u, v]) => at(u, v, 0.024)), n);
      });
    });
  for (const e of [-1, 1])
    m.scope(e > 0 ? "front windows" : "rear windows", () => {
      // w runs from the walkway side of the wide window to the door: the two ends are turned about
      const door = -e, xw = e > 0 ? CAB_X[1] : -CAB_X[0];
      const face = faceAt(e, xw), at: Place = (w, y, d) => face(door * w, y, d), n: Vec3 = [e, 0, 0];
      m.scope("wide window", () => {
        // the pane over the hood, and its corner reaching down beside it
        m.scope("frame", () => {
          surfacePanel(m, "rubberRim", at, n, [[-1.375, 3.1], [0.84, 3.1], [0.84, 3.8], [0.79, 3.86], [-1.17, 3.86], [-1.225, 3.8]], -0.01, 0.012);
          surfacePanel(m, "rubberRim", at, n, [[-1.4, 2.8], [-1.35, 2.74], [-1.07, 2.74], [-1.02, 2.8], [-1.02, 3.1], [-1.375, 3.1]], -0.01, 0.012);
        });
        m.scope("glass", () => surfaceDecal(m, "glass", at, n, [
          [[-1.342, 3.13], [0.81, 3.13], [0.81, 3.79], [0.775, 3.83], [-1.155, 3.83], [-1.198, 3.79]],
          [[-1.368, 2.81], [-1.335, 2.77], [-1.085, 2.77], [-1.05, 2.81], [-1.05, 3.13], [-1.342, 3.13]],
        ], 0.018));
      });
      m.scope("door window", () => {
        surfacePanel(m, "rubberRim", at, n, [[0.92, 2.86], [0.97, 2.8], [1.34, 2.8], [1.39, 2.86], [1.215, 3.7], [1.17, 3.74], [0.96, 3.74], [0.92, 3.7]], -0.01, 0.012);
        surfacePanel(m, "glass", at, n, [[0.948, 2.87], [0.985, 2.828], [1.325, 2.828], [1.358, 2.87], [1.19, 3.68], [1.155, 3.712], [0.98, 3.712], [0.948, 3.68]], -0.005, 0.018);
      });
      m.scope("door", () => {
        surfaceDecal(m, "redSeam", at, n, [rect(0.892, 1.9, 0.902, 3.78), [[1.43, 1.9], [1.44, 1.9], [1.44, 2.84], [1.43, 2.84]], [[1.43, 2.84], [1.44, 2.84], [1.27, 3.78], [1.26, 3.78]], rect(0.892, 1.86, 1.44, 1.9)], 0.004);
        surfacePanel(m, "trim", at, n, rect(1.2, 2.6, 1.38, 2.63), 0, 0.05);
        surfacePanel(m, "red", at, n, rect(0.96, 3.76, 1.22, 3.865), 0, 0.06);
      });
      m.scope("vents", () => { for (const w of [-1.3, -1.08]) louvre(m, at, n, [w - 0.085, w + 0.085, 2.3, 2.52], 0.055, "red"); });
      m.scope("wipers", () => { for (const w of [-0.85, 0.05]) m.rod("rubberRim", [e * (xw + 0.05), 3.86, door * w], [e * (xw + 0.035), 3.5, door * (w + 0.45)], 0.012, 5); });
    });
  roof(m);
}

function roof(m: MeshBuilder): void {
  const ring = ([a, b]: readonly [number, number], w: number): Ring => [[b, w], [b, -w], [a, -w], [a, w]];
  const foot = ring(ROOF.foot, ROOF.footW), top = ring(ROOF.x, ROOF.w);
  m.scope("roof", () => {
    m.loft("redRoof", foot, CAB_Y, top, ROOF.y);
    m.cap("red", foot, CAB_Y, false);
    // the rain sheets over the side windows
    for (const s of [-1, 1]) {
      const q: Ring = [[s * 1.28, 3.94], [s * 1.47, 3.85], [s * 1.47, 3.825], [s * 1.28, 3.91]];
      m.sweep("redRoof", "x", s > 0 ? [...q].reverse() : q, 0.95, s > 0 ? [...q].reverse() : q, 2.82);
    }
    // the louvre in the middle of each visor
    for (const e of [-1, 1]) {
      const h = ROOF.y - CAB_Y, run = e > 0 ? ROOF.x[1] - ROOF.foot[1] : ROOF.foot[0] - ROOF.x[0], x0 = e > 0 ? ROOF.foot[1] : -ROOF.foot[0];
      const l = Math.hypot(h, run), nx = h / l, ny = -run / l;
      const at: Place = (u, y, d) => [e * (x0 + (run * (y - CAB_Y)) / h + nx * d), y + ny * d, u];
      m.scope("visor louvre", () => louvre(m, at, [e * nx, ny, 0], [-0.27, 0.27, CAB_Y + 0.08, ROOF.y - 0.07], 0.05, "redSeam"));
    }
  });
  m.scope("roof gear", () => {
    m.prism("red", ngon(18, 1).map(([x, z]): [number, number] => [2.1 + 0.46 * x, -0.48 + 0.32 * z]), ROOF.y - 0.005, ROOF.y + 0.2);
    m.prism("roofUnit", ngon(12, 0.24, 0, 1.5, 0.66), ROOF.y - 0.005, ROOF.y + 0.09);
    m.prism("antenna", ngon(8, 0.035, 0, 1.2, -0.19), ROOF.y - 0.005, 4.55);
    for (const [e, x] of [[-1, 0.95], [1, 2.75]] as const) {
      const y = ROOF.y + 0.16, small = ngon(8, 0.025, 0, 0, y), wide = ngon(8, 0.095, 0, 0, y);
      const [a, b] = e > 0 ? [x, x + 0.24] : [x - 0.24, x];
      m.sweep("cockRed", "x", e > 0 ? small : wide, a, e > 0 ? wide : small, b);
      m.rod("steel", [x, ROOF.y - 0.005, 0], [x, y, 0], 0.02, 6);
    }
  });
}

/** CD 714 017-1 with the blue hoods, red cab and the white arrow on red ends. */
export function cd714(): MeshBuilder {
  const m = new MeshBuilder(PALETTE);
  m.scope("body", () => {
    m.scope("hood", () => shell(m, boxSpec(HOOD)));
    hoodSides(m); hoodEnds(m); hoodRoof(m); exhaust(m);
    m.scope("cab", () => cab(m));
  });
  m.scope("underframe", () => cd714Under(m, CD714_NUMBER));
  return m;
}

/** CD 714 017 for distant views (docs/models/lod.md, lodLocos.ts): the low narrow hoods either side of the cab, its overhanging red roof, the stack. */
export function cd714Lod(_params?: ParamValues, budget = 100): MeshBuilder {
  const hood: BoxSpec = { ...HOOD, end: [[DECK, 1.95, "red"], [1.95, 2.5, "white"], [2.5, HOOD_Y, "red"]] };
  // the panes run into the corner posts, which leaves triangles for the arrow and the stack
  const glass = (a: number, b: number, y0: number, y1: number) => ({ u: [a, b] as const, y: [y0, y1] as const, mat: "glass" });
  const [sides, front] = [[glass(0, 4, 3.07, 3.82)], [glass(-2, 2, 3.1, 3.84)]].map((r) => r.flatMap((w) => windowBands([w], 0.1)));
  return locoLod({
    palette: PALETTE,
    shells: [boxLod(cutBox(hood, -HOOD_X, CAB_X[0])), boxLod(cutBox(hood, CAB_X[1], HOOD_X)), boxLod(CAB, { sideWindows: sides, endWindows: front })],
    boxes: [
      { name: "frame", mat: "frame", x: [-HEAD, HEAD], y: [0.98, DECK], w: 1.48 },
      { name: "cab roof", mat: "redRoof", x: [0.42, 3.24], y: [CAB_Y, ROOF.y], w: [ROOF.footW, ROOF.w] },
      { name: "battery box", mat: "frame", x: [-1.5, 1.6], y: [0.4, 0.98], w: 1.3, top: false, optional: 35 },
      { name: "exhaust", mat: "exhaust", x: [0.16, 0.62], y: [HOOD_Y, 4.45], w: 0.17, zc: 0.68 },
    ],
    gear: [-1, 1].map((e) => ({ xc: e * PIVOT, half: 1.75, top: 0.98 })),
  }, budget);
}
