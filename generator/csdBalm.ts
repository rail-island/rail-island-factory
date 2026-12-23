// The CSD Balm (later Bix, CD 020), the trailer Vagonka Tatra Studenka built for its M 240.0 railcar
// (dmuM240.ts): the railcar's own body with a passenger window round every corner in place of the cabs.
//
// Drawn from photographs of 28-05 676-0 in the first cream and red (assets/csd-balm/SOURCES.md): a camera
// was solved for each side view (12 or 8 windows, the moulding, the red's foot; 0.8 px rms on side B, about
// 1 px on side A), the heights from the M 240.0. Real metres, the middle of the car at 0:
//   saloon windows 0.24..1.32 and 1.79..2.87 each way, then 4.38..5.49 and 5.92..7.03; y 1.97..2.89
//   side A's toilet window 4.30..5.09; the narrow end window 7.37..7.89; the corner pane from 8.02
//   door lights 3.36..3.91, step wells 3.24..4.01, handrails y 1.20..2.43, rain strips 3.11..4.13
//   red from 0.91 to the moulding (1.737..1.80); the skirt's foot 0.47; the bogies' arches 4.7..8.08
//   ten roof vents about 0.62 long, crown 3.70; pivots 12.63 m (lettered on the car), wheelbase 2.30 m
//     (lettered on the bogie), wheels 0.84 m
// The model keeps the length it shipped with, 19.10 m over the buffers, where the real car's body is that
// of the 18.50 m railcar: `ax` spreads the 0.6 m evenly over the ends beyond the doors (5 %).

import { ngon, type MaterialSpec, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { Coach, type Box, type Opening, type Pt, type Volume } from "./csdCoachParts.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";
import { CORNER, FOOT, GUTTER, HALF, PROFILE, RED0 } from "./m240Cab.ts";
import { PIVOT, bogie, grille, onSkirt, panel } from "./m240Under.ts";
import { ARCH_TOP, CHROME0, CORNER_DEPTH, CREAM0, CROWN, DOME_JOIN, DOME_PROFILE, FACE_JOIN, GREY0, ROOF_HALF, TIP, balmArch, balmEnd } from "./csdBalmEnd.ts";
import { LOD_GLASS, lodSideBox } from "./lodKit.ts";
import { bogieParts, coachBody, fitUnit, noseEnd, sideGlass } from "./lodUnits.ts";

export const BALM_NUMBER = {
  number: "70 54 28-05 676-0",
  source: "legible on photo-praha-hostivar-vuz-balm-oznaceni.jpg and three more photographs of the car in this paint",
} as const;

const c = (color: string, roughness = 0.5): MaterialSpec => ({ color, roughness });
const PALETTE: Record<string, MaterialSpec> = {
  cream: c("#ece3bd", 0.45),
  red: c("#b01228", 0.4),
  moulding: c("#85868a", 0.5),
  chrome: { color: "#d5dae0", metallic: 0.3, roughness: 0.3 },
  wellRed: c("#8a0f20", 0.6),
  creamDark: c("#cbbf98", 0.6),
  creamSeam: c("#a2966f", 0.7),
  seam: c("#3a332c", 0.8),
  black: c("#1a1b1c", 0.9),
  glass: { color: "#303d49", metallic: 0.2, roughness: 0.15, glass: true },
  toiletGlass: { color: "#6f8797", roughness: 0.4, glass: true },
  sashGrey: c("#a3a8aa", 0.45),
  marking: c("#e2b02c"),
  numeral: { color: "#c3c8cd", metallic: 0.2, roughness: 0.4 },
  lampRim: { color: "#e6e7e6", roughness: 0.4 },
  lampRed: { color: "#7c1a20", roughness: 0.25, lamp: { role: "tail" } },
  rail: { color: "#b9bdc0", metallic: 0.4, roughness: 0.35 },
  steel: { color: "#74777a", metallic: 0.3, roughness: 0.55 },
  bufferBlack: c("#2b2d2f", 0.65),
  steelDark: { color: "#4b4e51", metallic: 0.2, roughness: 0.6 },
  hose: c("#2b2c2e", 0.9),
  bogieFrame: c("#3b3d3d", 0.8),
  axleBox: c("#55585a", 0.7),
  wheel: c("#4a4643", 0.8),
  tank: c("#4d5052", 0.6),
  grille: c("#4a463a", 0.9),
  grilleBar: c("#d8cda4", 0.7),
};

/** The model's x of a real one, metres from the middle of the car (see the head of the file). */
const ax = (u: number): number => (Math.abs(u) <= 4 ? u : Math.sign(u) * (4 + (Math.abs(u) - 4) * 1.05));
/** The source frame's middle (vlakosimdb x 0..19.1 over the buffers). */
const C = 9.55;
const SIDE_END = TIP - FACE_JOIN;
const ROOF_END = TIP - DOME_JOIN;
/** A side box from real x and heights in the coach builder's x. */
const bx = (u0: number, u1: number, y0: number, y1: number): Box => ({ x0: ax(u0) + C, x1: ax(u1) + C, y0, y1 });

const BODY: Volume = {
  name: "body",
  section: [[-1.5, RED0], [1.5, RED0], [1.5, GUTTER], [-1.5, GUTTER]],
  plan: [[C - SIDE_END, 1.5], [C + SIDE_END, 1.5]],
  bands: [[RED0, GREY0, "red"], [GREY0, CHROME0, "moulding"], [CHROME0, CREAM0, "chrome"], [CREAM0, GUTTER, "cream"]],
};
const ROOF: Volume = {
  name: "roof",
  section: [...ROOF_HALF.map(([y, z]): Pt => [z, y]), ...[...ROOF_HALF].reverse().map(([y, z]): Pt => [-z, y])],
  plan: [[C - ROOF_END, 1.5], [C + ROOF_END, 1.5]],
  bands: [[GUTTER, CROWN, "cream"]],
};

const [SILL, HEAD, BAR] = [1.965, 2.892, 2.43];
/** The windows along the car, real x; the narrow ones at the ends without a sash bar. */
const WINDOWS: Array<[number, number]> = [[-7.89, -7.367], [-7.03, -5.92], [-5.49, -4.38], [-2.87, -1.79], [-1.32, -0.237], [0.237, 1.32], [1.79, 2.87], [4.38, 5.49], [5.92, 7.03], [7.367, 7.89]];
/** The toilet's window, on the +Z side in the third one's place. */
const TOILET: [number, number] = [-5.09, -4.3];
const DOORS: Array<{ x: [number, number]; light: [number, number]; from: "low" | "high" }> = [{ x: [-4.0, -3.25], light: [-3.91, -3.36], from: "low" }, { x: [3.25, 4.0], light: [3.36, 3.91], from: "high" }];
const DOOR_Y: [number, number] = [1.155, 2.99];
const LIGHT_Y: [number, number] = [1.975, 2.885];
const WELLS: Array<[number, number]> = [[-4.02, -3.23], [3.23, 4.02]];
const SEAM = 0.02;
/** The skirt's foot and rows, and the inner edge of the bogies' arches: |x| by height. */
const SKIRT = 0.47;
const ROWS = [SKIRT, FOOT, 0.62, 0.69, 0.73, ARCH_TOP, RED0];
const INNER: Record<number, number> = { [SKIRT]: 4.62, [FOOT]: 4.68, 0.62: 4.735, 0.69: 4.8, 0.73: 4.87, [ARCH_TOP]: 5.0, [RED0]: 5.0 };

/** Lettering in the paint's yellow on side s, its middle at u metres to the reader's right of the car's middle. */
function letters(k: Coach, s: number, text: string, u: number, y: number, h: number, wide = 0.5): void {
  const w = h * wide, gap = h * 0.15;
  const width = strokeWidth(text, w, gap);
  k.m.facets("marking", strokeText(text, s * (ax(u) - width / 2), y, h, w, gap, s < 0, h * 0.14).map(([x, v]): Vec3 => [x, v, s * 1.505]), [0, 0, s]);
}
/** A flat bar of paint on side s, u0..u1 to the reader's right. */
function bar(k: Coach, s: number, u0: number, u1: number, y0: number, y1: number, out = 1.505): void {
  const p = (u: number, y: number): Vec3 => [s * ax(u), y, s * out];
  k.m.facets("marking", [p(u0, y0), p(u1, y0), p(u1, y1), p(u0, y0), p(u1, y1), p(u0, y1)], [0, 0, s]);
}
/** Print too small to read, as a bar a word long: `text` at letters `h` high, its middle at u. */
function print(k: Coach, s: number, text: string, u: number, y: number, h: number, wide = 0.4): void {
  const step = h * (wide + 0.15);
  let at = u - (text.length * step) / 2;
  for (const word of text.split(" ")) {
    bar(k, s, at, at + word.length * step - h * 0.15, y + h * 0.2, y + h * 0.8);
    at += (word.length + 1) * step;
  }
}
function frame(k: Coach, s: number, u0: number, u1: number, y0: number, y1: number, w = 0.008): void {
  bar(k, s, u0, u1, y0, y0 + w); bar(k, s, u0, u1, y1 - w, y1);
  bar(k, s, u0, u0 + w, y0 + w, y1 - w); bar(k, s, u1 - w, u1, y0 + w, y1 - w);
}

function lettering(k: Coach, s: number): void {
  const m = k.m;
  m.scope("running number", () => {
    k.inscription(BODY, s, C + s * 0.08, [{ text: "\u010cSD", y: 1.545, h: 0.165 }], 0.005);
    k.inscription(BODY, s, C - s * 0.02, [{ text: BALM_NUMBER.number, y: 1.345, h: 0.114 }], 0.005);
  });
  m.scope("class", () => {
    bar(k, s, -0.2, 0.42, 1.318, 1.329);
    letters(k, s, "Balm", -0.04, 1.185, 0.11, 0.56);
  });
  m.scope("class marks", () => { for (const u of [-2.37, 2.42]) k.numeral(BODY, s, "2", C + s * u, 1.185, 0.25, 0.005, "numeral"); });
  m.scope("small lettering", () => {
    letters(k, s, "NAJIZDEJTE ZVLAST OPATRNE", -7.6, 1.19, 0.05, 0.36);
    // the axle load in its box over the brake weight, the seats and the depot, before the left door
    frame(k, s, -5.55, -5.38, 1.375, 1.475);
    letters(k, s, "23t", -5.465, 1.395, 0.06);
    letters(k, s, "Br.v. 25 t", -5.36, 1.27, 0.065);
    print(k, s, "SEDADEL 68", -5.41, 1.165, 0.045);
    print(k, s, "VOZ. DEPO DKV LUZNA", -5.28, 1.07, 0.04, 0.4);
    print(k, s, "DOM. ST. LUZNA U RAK.", -5.27, 0.98, 0.04, 0.4);
    frame(k, s, -1.86, -1.67, 0.95, 1.08);
    letters(k, s, "90", -1.765, 0.975, 0.078);
    print(k, s, "12.63 m", -1.2, 0.95, 0.055, 0.5);
    print(k, s, "NAFT. TEPLOVZDUS. TOPENI", 0.12, 0.95, 0.04, 0.4);
    print(k, s, "NAFTA 45 L", 0.78, 0.95, 0.04, 0.4);
    // the lubrication table and the inspection boxes behind the right door
    print(k, s, "MAZANI", 5.78, 1.165, 0.035, 0.45);
    for (const y of [0.955, 1.025, 1.08, 1.142]) bar(k, s, 5.55, 6.02, y, y + 0.006);
    for (let i = 0; i <= 6; i++) bar(k, s, 5.55 + i * 0.0773, 5.556 + i * 0.0773, 0.961, 1.142, 1.507);
    frame(k, s, 4.86, 5.19, 1.0, 1.055, 0.007);
    print(k, s, "PPR.NY 31.05.12", 5.025, 1.01, 0.033, 0.36);
    print(k, s, "BUD.PR.", 4.95, 0.945, 0.035, 0.4);
    frame(k, s, 6.64, 6.98, 1.0, 1.06, 0.007);
    print(k, s, "REV.NY 21.09.12", 6.81, 1.012, 0.034, 0.36);
    print(k, s, "BUD.PR.", 6.73, 0.945, 0.035, 0.4);
    frame(k, s, 6.84, 6.98, 0.935, 0.99, 0.007);
    for (const u of [-6.55, 6.33]) { bar(k, s, u - 0.06, u + 0.06, 1.0, 1.01); bar(k, s, u - 0.012, u + 0.012, 0.965, 1.0); }
  });
}

function sideOf(k: Coach, body: Volume, s: number): void {
  const m = k.m;
  WINDOWS.forEach((w, i) => m.scope(`window ${i + 1}`, () => {
    const toilet = s > 0 && i === 2;
    const [u0, u1] = toilet ? TOILET : w;
    const b = bx(u0, u1, SILL, HEAD);
    k.window(body, s, b, { frame: "rubber", fw: 0.034, thin: true, round: 0.1, ...(toilet ? { glass: "toiletGlass" } : {}) });
    const y = toilet ? 2.765 : u1 - u0 > 0.6 ? BAR : undefined;
    if (y !== undefined) m.scope("sash", () => k.sidePanel(body, "sashGrey", s, { x0: b.x0 + 0.03, x1: b.x1 - 0.03, y0: y - 0.018, y1: y + 0.018 }, 0.03, 0.009));
  }));
  DOORS.forEach((d, i) => m.scope(`door ${i + 1}`, () =>
    k.door(body, s, bx(d.x[0], d.x[1], ...DOOR_Y), "bands", {
      seam: SEAM,
      opens: { kind: "swing", leaves: 1, from: d.from },
      leafWork: (clip) => {
        const w = clip(bx(d.light[0], d.light[1], ...LIGHT_Y));
        if (w) m.scope("window 1", () => k.window(body, s, w, { frame: "rubber", fw: 0.028, round: 0.1, thin: true }));
      },
    })));
  m.scope("door fittings", () => {
    // the riser with its lock under each door, over the step well, and the rain strip over it
    WELLS.forEach(([a, b], i) => m.scope(`riser ${i + 1}`, () => {
      k.sidePanel(body, "wellRed", s, bx(a + 0.02, b - 0.02, RED0 + 0.01, 1.145), 0.005, 0.003);
      const ring = ngon(10, 0.035, 0, (a + b) / 2, 1.03);
      m.facets("black", ring.slice(1, -1).flatMap(([x, y], j): Vec3[] => [[ring[0]![0], ring[0]![1], s * 1.509], [x, y, s * 1.509], [ring[j + 2]![0], ring[j + 2]![1], s * 1.509]]), [0, 0, s]);
    }));
    for (const d of DOORS) block(m, "creamDark", d.x[0] - 0.13, d.x[1] + 0.13, 3.075, 3.105, ...side(s, 1.45, 1.547));
    const rail = (x: number) => {
      m.rod("rail", [x, 1.23, s * 1.534], [x, 2.4, s * 1.534], 0.0155, 5);
      for (const [y, dy] of [[1.2, 0.03], [2.43, -0.03]] as const) m.rod("rail", [x, y, s * 1.49], [x, y + dy, s * 1.534], 0.0155, 5);
    };
    for (const d of DOORS) for (const x of [d.x[0] - 0.025, d.x[1] + 0.03]) rail(x);
    // the handle and the lock, on the edge the leaf opens at: the car's middle
    for (const x of [-3.33, 3.33]) for (const y of [1.6, 1.71]) block(m, "rail", x - 0.05, x + 0.05, y, y + 0.02, ...side(s, 1.5, 1.542));
  });
  lettering(k, s);
}

/** The cream skirts between and over the bogies, tucked in to their foot, with the doors' open step wells. */
function skirts(m: MeshBuilder): void {
  const inner = (y: number): number => INNER[y]!;
  const [[a0, a1], [b0, b1]] = WELLS as [[number, number], [number, number]];
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right skirt" : "left skirt", () => {
      m.scope("panels", () => {
        panel(m, s, () => a1, () => b0, ROWS);
        panel(m, s, (y) => -inner(y), () => a0, ROWS);
        panel(m, s, () => b1, inner, ROWS);
        // the strip over each bogie, out to the end's skin, and the start of the arch's outer curve in it
        for (const e of [-1, 1]) {
          const strip = (from: (y: number) => number, ys: number[]) => (e > 0 ? panel(m, s, from, () => SIDE_END, ys) : panel(m, s, () => -SIDE_END, (y) => -from(y), ys));
          strip(() => 5.0, [ARCH_TOP, RED0]);
          strip((y) => Math.min(balmArch(y), SIDE_END - 0.002), [0.695, 0.73, ARCH_TOP]);
        }
      });
      m.scope("step wells", () => {
        for (const [x0, x1] of WELLS) {
          block(m, "black", x0 + 0.03, x1 - 0.03, SKIRT + 0.04, RED0 - 0.008, ...side(s, 1.02, 1.06));
          for (const x of [x0, x1 - 0.03]) {
            const ring = ([[1.05, SKIRT], [1.29, SKIRT], [1.4, 0.62], [1.47, 0.76], [1.485, 0.9], [1.05, 0.9]] as Pt[]).map(([z, y]): [number, number] => [s * z, y]);
            m.sweep("black", "x", ring, x, ring, x + 0.03);
          }
          block(m, "steel", x0 + 0.035, x1 - 0.035, 0.725, 0.755, ...side(s, 1.055, 1.36));
          block(m, "steel", x0 - 0.02, x1 + 0.02, 0.445, 0.485, ...side(s, 1.09, 1.5));
        }
      });
      m.scope("hatches", () => {
        // seams of the hinged covers, and the hinges along their heads
        for (const u of [-1.59, 0.55, 1.69]) onSkirt(m, "creamSeam", s, s * u - 0.007, s * u + 0.007, SKIRT + 0.02, 0.875, 0.004);
        onSkirt(m, "creamSeam", s, -3.18, 3.18, 0.868, 0.88, 0.0045);
        for (const u of [-1.45, -0.95, -0.4, 0.7, 1.1, 1.55]) onSkirt(m, "sashGrey", s, s * u - 0.035, s * u + 0.035, 0.884, 0.9, 0.008);
        // the heater's louvre, on the toilet's side only
        if (s > 0) grille(m, s, -0.22, 0.38, 0.56, 0.85);
        // the filler's round recess by the door at the reader's right on the other side, at the left on this one
        const x = s > 0 ? -2.95 : -2.67, y = 0.7;
        const zAt = (v: number) => 1.44 + (v - 0.65) * 0.42;
        const disc = (mat: string, r: number, proud: number) => {
          const ring = ngon(12, r, 0, x, y);
          m.facets(mat, ring.flatMap((p, i) => { const q = ring[(i + 1) % ring.length]!; return ([[x, y], p, q] as Pt[]).map(([a, b]): Vec3 => [a, b, s * (zAt(b) + proud)]); }), [0, -0.4, s]);
        };
        disc("creamSeam", 0.085, 0.012); disc("black", 0.066, 0.015); disc("creamDark", 0.028, 0.018);
      });
    });
}

/** What hangs between the skirts: the floor, the oil heater, the air tanks, the batteries. */
function underfloor(m: MeshBuilder): void {
  m.scope("floor", () => block(m, "underframe", -8.05, 8.05, 0.83, 0.895, -1.42, 1.42));
  m.scope("frame", () => {
    for (const z of [-0.72, 0.62]) block(m, "underframe", -4.55, 4.55, 0.66, 0.835, z, z + 0.1);
    for (const x of [-4.5, -2.6, 1.1, 2.9, 4.4]) block(m, "underframe", x, x + 0.1, 0.7, 0.832, -1.3, 1.3);
  });
  m.scope("heater", () => block(m, "tank", -0.35, 0.75, 0.4, 0.8, 0.2, 1.2));
  m.scope("boxes", () => {
    block(m, "underframe", -2.4, -1.0, 0.37, 0.8, 0.45, 1.2);
    block(m, "underframe", 1.3, 2.7, 0.37, 0.8, -1.2, -0.45);
    block(m, "underframe", -1.9, -0.6, 0.42, 0.8, -1.2, -0.5);
  });
  m.scope("air tanks", () => { for (const [z, x0, x1] of [[0.75, 1.4, 2.8], [-0.8, -0.3, 1.0]] as const) { const r = ngon(12, 0.17, 0, z, 0.56); m.sweep("tank", "x", r, x0, r, x1); } });
  m.scope("end wall", () => { for (const e of [-1, 1]) block(m, "underframe", e > 0 ? 4.52 : -4.58, e > 0 ? 4.58 : -4.52, SKIRT + 0.03, 0.835, -1.25, 1.25); });
}

/** The roof's ten flat vents, real x of each one's ends. */
const VENTS: Array<[number, number]> = [[-6.79, -6.18], [-5.21, -4.6], [-3.91, -3.29], [-2.65, -2.0], [-1.1, -0.5], [0.46, 1.08], [2.02, 2.64], [3.27, 3.9], [4.68, 5.28], [6.17, 6.78]];

export function csdBalm(): MeshBuilder {
  const k = new Coach(PALETTE, C);
  const m = k.m;
  // the four passenger doors swing inward through doorways; the end doors stay shut (doors.ts)
  const openings: Opening[] = [1, -1].flatMap((s) => DOORS.map((d) => k.doorOpening(s, bx(d.x[0], d.x[1], ...DOOR_Y), SEAM)));
  const body: Volume = { ...BODY, openings };
  m.scope("body", () => {
    k.volume(body);
    m.scope("roof", () => k.volume(ROOF));
    for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => sideOf(k, body, s));
  });
  for (const e of [1, -1]) m.scope(e > 0 ? "front end" : "rear end", () => balmEnd(m, e));
  m.scope("skirts", () => skirts(m));
  m.scope("underframe", () => underfloor(m));
  m.scope("running gear", () => {
    for (const [i, x] of [-PIVOT, PIVOT].entries())
      m.scope(`bogie ${i + 1}`, () => m.bogie(() => {
        bogie(k, x, false, 0.42);
        // the light cylinder beside the bolster, on the side away from the toilet only
        m.scope("cylinder", () => { const r = ngon(10, 0.085, 0, -1.15, 0.5); const [a, b] = x > 0 ? [x + 0.12, x + 0.56] : [x - 0.56, x - 0.12]; m.sweep("axleBox", "x", r, a, r, b); });
      }));
  });
  m.scope("roof vents", () => VENTS.forEach(([u0, u1], i) => m.scope(`vent ${i + 1}`, () => {
    const [a, b] = [ax(u0), ax(u1)];
    const q = (g: number, z: number): Array<[number, number]> => [[a + g, z - g], [b - g, z - g], [b - g, -z + g], [a + g, -z + g]];
    m.loft("creamDark", q(0.05, 0.13), 3.67, q(0.05, 0.13), 3.72);
    m.loft("creamDark", q(0.05, 0.13), 3.72, q(0, 0.17), 3.725, false);
    m.loft("cream", q(0, 0.17), 3.725, q(0.04, 0.17), 3.765);
  })));
  return m;
}

/**
 * The Balm for distant views (lodUnits.ts): body, moulding and roof with both rounded ends under their
 * domes, the corner panes and the side window band, the cream skirts as one block, and the bogies.
 */
export function csdBalmLod(): MeshBuilder {
  const half = [...HALF.filter(([y]) => y >= RED0), ...ROOF_HALF.slice(3)];
  const profile = [...PROFILE.filter(([y]) => y >= RED0 && y < GUTTER), ...DOME_PROFILE.filter(([y]) => y !== 3.1)];
  const nose = (e: number) => noseEnd(
    { e, xTip: TIP, profile, half, corner: [...CORNER, [CROWN, 0.6]], cornerDepth: [...CORNER_DEPTH, [CROWN, 0.1]], rows: [RED0, CROWN] },
    [[RED0, CHROME0, "red"], [CHROME0, CROWN, "cream"]],
    [{ u: [-1.4, 1.4], y: [2.0, 2.87], mat: LOD_GLASS }],
  );
  const whole: Volume = {
    name: "body",
    section: [...half.map(([y, z]): Pt => [z, y]), ...[...half].reverse().map(([y, z]): Pt => [-z, y])],
    plan: [[C - TIP, 1.5], [C + TIP, 1.5]],
    bands: [[RED0, CHROME0, "red"], [CHROME0, CROWN, "cream"]],
  };
  const glass = WINDOWS.map(([u0, u1]) => ({ x0: ax(u0), x1: ax(u1), y0: SILL, y1: HEAD }));
  const body = coachBody([{ v: whole, X: (x) => x - C }], { y0: RED0, front: nose(1), rear: nose(-1), windows: sideGlass(glass, 2.4) });
  return fitUnit({
    palette: PALETTE,
    bodies: [body],
    parts: [
      ...bogieParts([[-PIVOT, 1.5], [PIVOT, 1.5]], RED0),
      { draw: (m) => m.scope("skirt", () => lodSideBox(m, "cream", [[-4.95, RED0], [-4.65, SKIRT], [4.65, SKIRT], [4.95, RED0]], -1.42, 1.42, false)) },
      ...[1, -1].map((e) => ({ optional: 20, draw: (m: MeshBuilder) => m.scope("apron", () => lodSideBox(m, "red", e > 0 ? [[8.3, FOOT], [8.68, FOOT], [8.82, RED0], [8.05, RED0]] : [[-8.68, FOOT], [-8.3, FOOT], [-8.05, RED0], [-8.82, RED0]], -1.2, 1.2, false)) })),
    ],
  }, 100);
}
