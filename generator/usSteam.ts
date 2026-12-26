// North American steam: the Union Pacific Big Boy 4-8-8-4 (1941), the
// Pennsylvania Railroad K4s 4-6-2 (1914), the New York Central's Dreyfuss
// streamlined J-3a Hudson 4-6-4 (1938) and a Golden Spike 4-4-0 American (1869:
// the Central Pacific's Jupiter and Union Pacific No. 119). Drawn by the steam
// kit (steamLoco.ts, steamGear.ts) from specs in source x (0 at the front
// coupler face, growing toward the rear), each a locomotive and a tender (the
// `unit` parameter), at their real size on the US loading gauge. Pilots and
// knuckle couplers replace the European buffer beams. See docs/models/us-steam.md.

import { ngon, type MaterialSpec, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { resolveParams, type GameProperties, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { buildLoco, type LocoSpec } from "./steamLoco.ts";
import { type Steam } from "./steamParts.ts";
import { STEAM_CATALOG, UNIT_PARAM } from "./steamLocos.ts";
import { steamLocoLod, steamLodSpec, octagon, hexagon } from "./lodSteam.ts";
import { LOD_GLASS, fitLod, lodSideBox, lodPolygon, lodShell } from "./lodKit.ts";
import { hudsonLod, hudsonSpec, hudsonTenderSpec } from "./nycHudson.ts";
import { HUDSON_J1_PALETTES, hasPtTender, hudsonJ1Lod, hudsonJ1Spec, hudsonJ1TenderSpec, type HudsonJ1Version } from "./nycHudsonJ1.ts";
import { j3TenderSpec, ptTenderLod, ptTenderSpec } from "./nycPtTender.ts";
import { block, side } from "./vehicleParts.ts";
import type { Pt } from "./sliceLoft.ts";
import { bigBoyLod, bigBoyUnit } from "./upBigBoy.ts";
import { k4sLod, k4sSpec, k4sTenderSpec } from "./usK4s.ts";

type Spec = () => LocoSpec;
const ft = (feet: number, inches = 0) => Math.round((feet * 0.3048 + inches * 0.0254) * 1000) / 1000;
const COUPLER_Y = 0.88;

const US_STEAM_PALETTE: Record<string, MaterialSpec> = {
  knuckle: { color: "#3a3b3d", roughness: 0.7 },
  handrail: { color: "#c9ccce", roughness: 0.5, metallic: 0.2 },
  graphite: { color: "#55585b", roughness: 0.7, metallic: 0.2 },
  wood: { color: "#7a5532", roughness: 0.9 },
  silver: { color: "#c4c8cc", roughness: 0.35, metallic: 0.3 },
  cream: { color: "#ded6bf", roughness: 0.5 },
};

// ---------------------------------------------------------------------------
// The Golden Spike 4-4-0 American: Central Pacific Jupiter and Union Pacific No. 119
//
// Measured on the National Park Service's operating replicas at Promontory Summit
// (assets/american-440/SOURCES.md, "Measurements"), scaled by the 60 in drivers: a low
// boiler (centre 2.0 m) under a tall stack, the cab roof at 3.3 m, the 30 in truck at
// the front with the cylinders between its wheels, the long cowcatcher, the headlamp box
// on its bracket ahead of the stack; the sand dome mid-boiler and the brass steam dome
// just ahead of the wooden cab.

export type AmericanLivery = "jupiter" | "no119";
const AMERICAN_PARAMS: ParamSpec[] = [
  UNIT_PARAM,
  { name: "livery", title: "Livery", default: "jupiter", values: [{ value: "jupiter", title: "Jupiter" }, { value: "no119", title: "UP No. 119" }] },
];

/** A 4-4-0 livery: its palette (the materials below) and what differs in shape. */
interface AmericanLook {
  palette: Record<string, MaterialSpec>;
  balloon: boolean;
  number: string;
  /** The name on the cab's board (Jupiter), else the number. */
  name: string;
  road: string;
  /** Source x of the sand dome and the bell; the boiler bands. */
  sand: number;
  bell: number;
  bands: number[];
}

const gold = (color = "#d6ae55"): MaterialSpec => ({ color, metallic: 0.5, roughness: 0.35 });
// paint: the Russian iron jacket; smokebox: black; cabPaint: the cab's sides; trim: window
// frames and posts; domeBase, sand, sandTop: the domes' paint; lampBox, lampPanel, bracket:
// the headlamp; pilot, pilotLine: the cowcatcher; tank, coping, sill, truck: the tender
const AMERICAN_LIVERIES: Record<AmericanLivery, AmericanLook> = {
  // Jupiter: blue cab, tender, domes, headlamp and pilot with red panels and gold leaf; red wheels;
  // the boiler's dark Russian iron with brass bands; the balloon (funnel) stack of a wood-burner
  jupiter: {
    palette: {
      paint: { color: "#3c4350", metallic: 0.35, roughness: 0.4 }, smokebox: { color: "#1d1e21", roughness: 0.7 },
      cabPaint: { color: "#1f4fb4", roughness: 0.4 }, trim: { color: "#c22a24", roughness: 0.45 }, roof: { color: "#b3241f", roughness: 0.55 },
      wheel: { color: "#c81f24", roughness: 0.5 }, tyre: { color: "#3e4044", metallic: 0.35, roughness: 0.45 }, frame: { color: "#1c1d1f", roughness: 0.65 }, lining: gold(), brass: { color: "#c9a046", metallic: 0.55, roughness: 0.3 },
      plate: { color: "#1f4fb4", roughness: 0.4 }, plateText: gold(), domeBase: { color: "#1f4fb4", roughness: 0.4 }, sand: { color: "#1f4fb4", roughness: 0.4 }, sandTop: { color: "#1f4fb4", roughness: 0.4 },
      lampBox: { color: "#1f4fb4", roughness: 0.4 }, lampPanel: { color: "#c22a24", roughness: 0.45 }, bracket: { color: "#1f4fb4", roughness: 0.45 },
      pilot: { color: "#1f4fb4", roughness: 0.45 }, pilotLine: gold(), cabInside: { color: "#2a2622", roughness: 0.9 }, numCentre: { color: "#1f4fb4", roughness: 0.4 },
      tank: { color: "#1f4fb4", roughness: 0.4 }, coping: { color: "#c22a24", roughness: 0.45 }, panel: { color: "#c22a24", roughness: 0.45 }, sill: { color: "#1f4fb4", roughness: 0.45 }, truck: { color: "#1f4fb4", roughness: 0.5 },
    },
    balloon: true, number: "60", name: "JUPITER", road: "C.P.R.R.", sand: 5.1, bell: 3.5, bands: [3.2, 3.85, 4.5, 5.75, 6.4, 7.8],
  },
  // No. 119: the same Russian iron jacket; a varnished wooden cab; maroon headlamp, domes and pilot
  // (red stripes); a red tender with gold lining; red wheels with white tyres; a straight stack
  no119: {
    palette: {
      paint: { color: "#4b535f", metallic: 0.35, roughness: 0.4 }, smokebox: { color: "#1d1e21", roughness: 0.7 },
      cabPaint: { color: "#8c5a2a", roughness: 0.45 }, trim: { color: "#4e2d17", roughness: 0.5 }, roof: { color: "#5c3519", roughness: 0.6 },
      wheel: { color: "#c8202a", roughness: 0.5 }, tyre: { color: "#e4e0d8", roughness: 0.5 }, frame: { color: "#1c1d1f", roughness: 0.65 }, lining: gold(), brass: { color: "#c9a046", metallic: 0.55, roughness: 0.3 },
      plate: { color: "#8c1f24", roughness: 0.45 }, plateText: gold(), domeBase: { color: "#6e1b22", roughness: 0.45 }, sand: { color: "#6e1b22", roughness: 0.45 }, sandTop: { color: "#c3322b", roughness: 0.45 },
      lampBox: { color: "#6e1b22", roughness: 0.45 }, lampPanel: { color: "#6e1b22", roughness: 0.45 }, bracket: { color: "#c9a046", metallic: 0.55, roughness: 0.3 },
      pilot: { color: "#6a1a20", roughness: 0.5 }, pilotLine: { color: "#d8402e", roughness: 0.5 }, cabInside: { color: "#2a2622", roughness: 0.9 }, numCentre: { color: "#1d1e21", roughness: 0.7 },
      tank: { color: "#b8262a", roughness: 0.45 }, coping: { color: "#5c3519", roughness: 0.55 }, panel: { color: "#b8262a", roughness: 0.45 }, sill: { color: "#6e1b22", roughness: 0.5 }, truck: { color: "#1c1d1f", roughness: 0.65 },
    },
    balloon: false, number: "119", name: "119", road: "UNION PACIFIC R.R.", sand: 5.9, bell: 4.0, bands: [3.2, 3.85, 4.5, 5.15, 6.55, 7.8],
  },
};

const AM = {
  boilerY: 2.0, boilerR: 0.58, smokebox: 2.0, cabX: [8.0, 10.25] as const, cabHalf: 1.2, cabFloor: 1.75, eave: 3.0,
  board: 1.78, lampX: [1.28, 1.98] as const, lampY: [2.78, 3.62] as const, stackX: 2.7, steamDome: 7.2,
};

/** A body of revolution about the vertical at source x: [y, r, material] stations bottom to top, the last capped. */
function lathe(t: Steam, x: number, prof: Array<[number, number, string]>, n = 16, z = 0): void {
  for (let i = 0; i + 1 < prof.length; i++) {
    const [ya, ra] = prof[i]!;
    const [yb, rb, mat] = prof[i + 1]!;
    t.m.loft(mat, ngon(n, ra, 0, t.X(x), z), ya, ngon(n, rb, 0, t.X(x), z), yb, false);
  }
  const [y, r, mat] = prof[prof.length - 1]!;
  if (r > 1e-3) t.m.cap(mat, ngon(n, r, 0, t.X(x), z), y);
}

/** A flat convex shape on a side face at |z| = face (s +1 right), outline in source (x, y), `proud` off it, 1.5 cm deep. */
function sideShape(t: Steam, mat: string, s: number, face: number, pts: Pt[], proud = 0.006): void {
  t.m.slab(mat, pts.map(([x, y]): Vec3 => [t.X(x), y, s * (face + proud)]), [0, 0, -s * 0.015]);
}

/** A flat convex shape on a face looking forward (e +1) at source x: outline in (z, y). */
function endShape(t: Steam, mat: string, e: number, x: number, pts: Pt[], proud = 0.006): void {
  t.m.slab(mat, pts.map(([z, y]): Vec3 => [t.X(x) + e * proud, y, z]), [-e * 0.015, 0, 0]);
}

/** An octagon "oval" about (u, v), half sizes a and b. */
const oval = (u: number, v: number, a: number, b: number): Pt[] =>
  [0, 1, 2, 3, 4, 5, 6, 7].map((k): Pt => [u + a * Math.cos(((k + 0.5) * Math.PI) / 4), v + b * Math.sin(((k + 0.5) * Math.PI) / 4)]);

/** A rectangle's outline. */
const rectPts = (u0: number, u1: number, v0: number, v1: number): Pt[] => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];

/** A round-topped (arched) opening's outline: x0..x1, from y0 up to the springing y1 and its semicircle. */
const arch = (x0: number, x1: number, y0: number, y1: number): Pt[] => {
  const r = (x1 - x0) / 2;
  const top: Pt[] = [];
  for (let k = 0; k <= 6; k++) top.push([x0 + r - r * Math.cos((k * Math.PI) / 6), y1 + r * Math.sin((k * Math.PI) / 6)]);
  return [[x0, y0], [x1, y0], ...top.reverse()];
};

/** Gold lettering on a side face at |z| = face, centred at source x, foot at y, `h` tall. */
function sideText(t: Steam, s: number, x: number, y: number, text: string, face: number, h: number, mat = "plateText"): void {
  const w = h * 0.58, gap = h * 0.2;
  const width = strokeWidth(text, w, gap);
  const u0 = t.X(x) + (s > 0 ? -width / 2 : width / 2);
  t.m.facets(mat, strokeText(text, u0, y, h, w, gap, s < 0, h * 0.13).map(([u, v]): Vec3 => [u, v, s * face]), [0, 0, s]);
}

/** Gold lettering on a face looking forward (e +1) at source x, centred on z = 0. */
function endText(t: Steam, e: number, x: number, y: number, text: string, h: number, mat = "plateText"): void {
  const w = h * 0.58, gap = h * 0.2;
  const width = strokeWidth(text, w, gap);
  const u0 = e > 0 ? width / 2 : -width / 2;
  t.m.facets(mat, strokeText(text, u0, y, h, w, gap, e > 0, h * 0.13).map(([u, v]): Vec3 => [t.X(x), v, u]), [e, 0, 0]);
}

/** A knuckle coupler's head and shank at the front (e +1) or rear, its face at model X `face` (usHoodKit's, without the cut lever). */
function amCoupler(t: Steam, e: number, face: number, shank: number): void {
  const m = t.m;
  const y = COUPLER_Y;
  const along = (a: number, b: number): [number, number] => (e > 0 ? [face - e * b, face - e * a] : [face - e * a, face - e * b]);
  m.scope("coupler", () => {
    block(m, "knuckle", ...along(0.3, shank), y - 0.08, y + 0.08, -0.09, 0.09);
    block(m, "knuckle", ...along(0, 0.3), y - 0.2, y + 0.16, -0.17, 0.13);
    block(m, "knuckle", ...along(0.02, 0.27), y - 0.14, y + 0.1, 0.13, 0.25);
  });
}

/** The cowcatcher: a beam over slats raked from it to a V-shaped foot whose prow nearly meets the rail. */
function amPilot(t: Steam): void {
  const m = t.m;
  const [bx0, bx1, by0, by1, half] = [1.42, 1.7, 1.0, 1.22, 1.25];
  m.scope("front pilot", () => {
    m.scope("beam", () => {
      t.box("pilot", bx0, bx1, by0, by1, -half, half);
      // the gold line along its face, and its top's edge
      t.box("pilotLine", bx0 - 0.006, bx0 + 0.02, by0 + 0.09, by0 + 0.12, -half + 0.08, half - 0.08);
    });
    // the slats from the beam's foot down to the foot of the vee: the prow at the rail, the outer ends raised
    const P = (x: number, y: number, z: number): Vec3 => [t.X(x), y, z];
    const tip: Pt = [0.22, 0.09];
    const outer: [number, number, number] = [1.3, 0.42, half - 0.05];
    const n = 11;
    m.scope("slats", () => {
      for (const s of [-1, 1]) for (let k = 0; k <= n; k++) {
        if (s < 0 && k === 0) continue;
        const f = k / n;
        const top = P(bx0 + 0.02, by0 + 0.02, s * f * (half - 0.08));
        const foot = P(tip[0] + (outer[0] - tip[0]) * f, tip[1] + (outer[1] - tip[1]) * f, s * f * outer[2]);
        m.rod("pilot", top, foot, k === 0 ? 0.06 : 0.045, 4);
        // the painted line down each slat's face (Jupiter's gold, No. 119's red)
        if (k > 0 && k < n) m.rod("pilotLine", [top[0] + 0.02, top[1] + 0.02, top[2]], [foot[0] + 0.02, foot[1] + 0.02, foot[2]], 0.012, 3);
      }
      // the foot: a flat bar along the vee's lower edge on each side
      for (const s of [-1, 1]) m.rod("pilot", P(tip[0], tip[1], 0), P(outer[0], outer[1], s * outer[2]), 0.045, 4);
    });
    // the braces from the smokebox's sides down to the beam's ends
    m.scope("braces", () => { for (const s of [-1, 1]) m.rod("black", P(2.25, 1.95, s * 0.5), P(bx1 - 0.05, by1, s * (half - 0.2)), 0.025, 6); });
    // the coupler's head at the front, its bar down to the beam over the prow
    amCoupler(t, 1, t.X(0), 0.35);
    m.scope("coupler", () => m.rod("knuckle", P(0.3, COUPLER_Y, 0), P(bx0 + 0.02, by0 + 0.06, 0), 0.06, 6));
  });
}

/** The headlamp: its box on a bracket ahead of the stack, the lens forward, panels on its sides. */
function amHeadlamp(t: Steam, l: AmericanLook): void {
  const m = t.m;
  const [x0, x1] = AM.lampX;
  const [y0, y1] = AM.lampY;
  const hz = 0.3;
  m.scope("headlamp", () => {
    m.scope("bracket", () => {
      t.box("bracket", x0 - 0.08, AM.smokebox + 0.3, y0 - 0.07, y0, -hz - 0.06, hz + 0.06);
      t.box("bracket", AM.smokebox + 0.05, AM.smokebox + 0.3, 2.5, y0 - 0.07, -0.2, 0.2);
      for (const s of [-1, 1]) {
        const z = s * 0.26;
        m.slab("bracket", [[t.X(x0), y0 - 0.07, z], [t.X(AM.smokebox - 0.05), y0 - 0.07, z], [t.X(AM.smokebox - 0.05), 2.2, z]], [0, 0, 0.04 * s]);
      }
    });
    m.scope("box", () => {
      t.box("lampBox", x0, x1, y0, y1, -hz, hz);
      t.box(l.balloon ? "lining" : "brass", x0 - 0.03, x1 + 0.03, y1, y1 + 0.05, -hz - 0.03, hz + 0.03);
      // the lens in its brass ring
      t.cylX("brass", x0 - 0.05, x0 + 0.02, 0, (y0 + y1) / 2, 0.29, 16);
      t.cylX("lampHead", x0 - 0.06, x0 - 0.045, 0, (y0 + y1) / 2, 0.24, 16);
      // the painted panels on its sides: Jupiter's red oval in gold, No. 119's gold-lined panel
      for (const s of [-1, 1]) {
        const [xc, yc] = [(x0 + x1) / 2, (y0 + y1) / 2];
        if (l.balloon) {
          sideShape(t, "lining", s, hz, oval(xc, yc, 0.21, 0.29), 0.003);
          sideShape(t, "lampPanel", s, hz, oval(xc, yc, 0.17, 0.25), 0.007);
        } else {
          sideShape(t, "lining", s, hz, rectPts(xc - 0.2, xc + 0.2, yc - 0.26, yc + 0.26), 0.003);
          sideShape(t, "lampPanel", s, hz, rectPts(xc - 0.17, xc + 0.17, yc - 0.23, yc + 0.23), 0.007);
        }
      }
    });
    m.scope("top", () => {
      const xc = (x0 + x1) / 2;
      if (l.balloon) {
        // a blue chimney under a domed cap and the brass bail
        lathe(t, xc + 0.05, [[y1 + 0.05, 0.13, "lampBox"], [y1 + 0.3, 0.13, "lampBox"], [y1 + 0.3, 0.17, "lampBox"], [y1 + 0.36, 0.17, "lampBox"], [y1 + 0.44, 0.09, "lampBox"], [y1 + 0.5, 0.03, "brass"]], 8);
        m.rod("brass", [t.X(xc - 0.12), y1 + 0.3, 0], [t.X(xc - 0.12), y1 + 0.52, 0], 0.015, 4);
        m.rod("brass", [t.X(xc - 0.12), y1 + 0.52, 0], [t.X(xc + 0.2), y1 + 0.52, 0], 0.015, 4);
      } else {
        // the hooded top along the box and the finials on the front corners
        t.cylX("lampBox", x0 + 0.05, x1 - 0.02, 0, y1 + 0.05, 0.17, 10);
        for (const s of [-1, 1]) lathe(t, x0 + 0.03, [[y1 + 0.05, 0.03, "brass"], [y1 + 0.13, 0.03, "brass"], [y1 + 0.16, 0.05, "brass"], [y1 + 0.2, 0.01, "brass"]], 6, s * 0.26);
      }
    });
  });
}

/** Jupiter's balloon stack: the funnel over the kit's straight pipe; No. 119's cap on its straight stack. */
function amStack(t: Steam, l: AmericanLook): void {
  t.m.scope(l.balloon ? "balloon stack" : "stack cap", () => {
    if (l.balloon) lathe(t, AM.stackX, [[3.28, 0.27, "smokebox"], [3.3, 0.33, "smokebox"], [3.38, 0.33, "smokebox"], [3.42, 0.3, "smokebox"], [4.45, 0.74, "smokebox"], [4.5, 0.79, "smokebox"], [4.66, 0.79, "smokebox"], [4.7, 0.75, "smokebox"], [4.72, 0.72, "coal"]], 20);
    else lathe(t, AM.stackX, [[3.8, 0.215, "smokebox"], [3.82, 0.245, "smokebox"], [4.1, 0.245, "smokebox"], [4.14, 0.27, "smokebox"]], 14);
    if (l.balloon) t.m.cap("smokebox", ngon(20, 0.27, 0, t.X(AM.stackX), 0), 3.28, false);
  });
}

/** The domes: the sand dome mid-boiler and the brass steam dome with its whistle ahead of the cab. */
function amDomes(t: Steam, l: AmericanLook): void {
  const m = t.m;
  m.scope("sand dome", () => {
    if (l.balloon) lathe(t, l.sand, [[2.2, 0.46, "sand"], [2.62, 0.46, "sand"], [2.66, 0.44, "lining"], [2.66, 0.33, "sand"], [2.98, 0.33, "sand"], [3.0, 0.35, "lining"], [3.05, 0.35, "lining"], [3.06, 0.38, "sand"], [3.1, 0.38, "sand"], [3.18, 0.3, "sand"], [3.24, 0.16, "sand"], [3.26, 0.05, "sand"], [3.27, 0.05, "brass"], [3.36, 0.04, "brass"]]);
    else lathe(t, l.sand, [[2.2, 0.44, "sand"], [2.6, 0.44, "sand"], [2.64, 0.42, "lining"], [2.64, 0.32, "sand"], [3.08, 0.32, "sand"], [3.1, 0.36, "lining"], [3.15, 0.36, "sandTop"], [3.25, 0.3, "sandTop"], [3.33, 0.2, "sandTop"], [3.37, 0.07, "sandTop"], [3.38, 0.05, "brass"], [3.5, 0.04, "brass"]]);
    // the running number (Jupiter) or the painted medallion on the dome's sides
    for (const s of [-1, 1]) {
      if (l.balloon) {
        sideShape(t, "lining", s, 0.33, rectPts(l.sand - 0.13, l.sand + 0.13, 2.7, 2.94), -0.006);
        sideShape(t, "numCentre", s, 0.33, rectPts(l.sand - 0.11, l.sand + 0.11, 2.72, 2.92), 0.002);
        sideText(t, s, l.sand, 2.75, l.number, 0.336, 0.14);
      } else {
        sideShape(t, "lining", s, 0.32, oval(l.sand, 2.86, 0.13, 0.15), -0.006);
        sideShape(t, "white", s, 0.32, oval(l.sand, 2.86, 0.1, 0.12), 0.002);
      }
    }
  });
  m.scope("steam dome", () => {
    const x = AM.steamDome;
    if (l.balloon) lathe(t, x, [[2.2, 0.5, "domeBase"], [2.64, 0.48, "domeBase"], [2.68, 0.46, "lining"], [2.68, 0.37, "brass"], [3.1, 0.37, "brass"], [3.14, 0.4, "brass"], [3.2, 0.4, "brass"], [3.24, 0.36, "brass"], [3.33, 0.29, "brass"], [3.39, 0.18, "brass"], [3.41, 0.06, "brass"], [3.48, 0.05, "brass"], [3.52, 0.07, "brass"], [3.64, 0.07, "brass"], [3.68, 0.04, "brass"], [3.76, 0.04, "brass"], [3.8, 0.02, "brass"]]);
    else lathe(t, x, [[2.2, 0.5, "domeBase"], [2.64, 0.48, "domeBase"], [2.68, 0.46, "lining"], [2.68, 0.38, "brass"], [3.12, 0.38, "brass"], [3.16, 0.44, "brass"], [3.24, 0.44, "brass"], [3.27, 0.4, "brass"], [3.38, 0.33, "brass"], [3.46, 0.2, "brass"], [3.49, 0.06, "brass"], [3.72, 0.05, "brass"], [3.74, 0.07, "black"], [3.9, 0.07, "black"], [3.93, 0.03, "brass"], [3.98, 0.03, "brass"]]);
    // the dome base's painted panel (No. 119's red lining on maroon, Jupiter's gold on blue)
  });
}

/** The bell on its yoke between the stack and the sand dome. */
function amBell(t: Steam, l: AmericanLook): void {
  const x = l.bell;
  const base = AM.boilerY + AM.boilerR - 0.02;
  t.m.scope("bell", () => {
    const yoke = l.balloon ? "brass" : "trimRed";
    for (const s of [-1, 1]) t.m.rod(yoke, [t.X(x), base, s * 0.28], [t.X(x), base + 0.72, s * 0.28], 0.03, 6);
    t.m.rod(yoke, [t.X(x), base + 0.72, -0.31], [t.X(x), base + 0.72, 0.31], 0.03, 6);
    // No. 119's yoke is a red casting of scrolls: two braces each side
    if (!l.balloon) for (const s of [-1, 1]) t.m.rod(yoke, [t.X(x), base + 0.72, s * 0.28], [t.X(x), base + 0.3, s * 0.45], 0.03, 5);
    lathe(t, x, [[base + 0.16, 0.25, "brass"], [base + 0.22, 0.23, "brass"], [base + 0.38, 0.16, "brass"], [base + 0.52, 0.14, "brass"], [base + 0.57, 0.08, "brass"], [base + 0.72, 0.03, "brass"]], 14);
    t.m.cap("brass", ngon(14, 0.25, 0, t.X(x), 0), base + 0.16, false);
  });
}

/** The cab's dressing: frames round its windows and doorway, the name or number board, posts, steps. */
function amCab(t: Steam, l: AmericanLook): void {
  const m = t.m;
  const [c0, c1] = AM.cabX;
  const face = AM.cabHalf;
  m.scope("cab dressing", () => {
    for (const s of [-1, 1]) {
      // the doorway ahead, open to the cab's dark inside
      if (l.balloon) {
        sideShape(t, "trim", s, face, rectPts(8.12, 9.03, 2.2, 2.97), 0.002);
        sideShape(t, "cabInside", s, face, rectPts(8.17, 8.98, 2.25, 2.93), 0.006);
        // the window's red sash frame behind the glass, the corner posts' red edges
        sideShape(t, "lining", s, face, rectPts(9.11, 10.14, 2.19, 2.98), 0.002);
        sideShape(t, "trim", s, face, rectPts(9.125, 10.125, 2.205, 2.965), 0.003);
        sideShape(t, "trim", s, face, rectPts(9.585, 9.655, 2.27, 2.9), 0.008);
        // the name board under the window: gold-lined red with the blue centre
        sideShape(t, "trim", s, face, rectPts(9.12, 10.13, 1.87, 2.15), 0.002);
        t.sidePlate(s, 9.625, 1.945, l.name, face + 0.002, 0.13);
      } else {
        // the arched doorway and the two arched windows, framed in dark wood
        sideShape(t, "trim", s, face, arch(8.1, 9.05, 2.2, 2.5), 0.002);
        sideShape(t, "cabInside", s, face, arch(8.16, 8.99, 2.25, 2.52), 0.006);
        for (const [a, b] of [[9.15, 9.6], [9.7, 10.15]] as const) {
          sideShape(t, "trim", s, face, arch(a - 0.04, b + 0.04, 2.24, 2.72), 0.002);
          sideShape(t, "glass", s, face, arch(a, b, 2.7, 2.74), 0.007);
        }
        // the panel under the windows: a red oval under the doorway, the number plate under the windows
        sideShape(t, "trim", s, face, rectPts(8.1, 10.17, 1.8, 2.18), 0.002);
        sideShape(t, "lining", s, face, oval(8.58, 2.0, 0.34, 0.11), 0.004);
        sideShape(t, "plate", s, face, oval(8.58, 2.0, 0.3, 0.085), 0.007);
        t.sidePlate(s, 9.65, 1.93, l.number, face + 0.002, 0.13);
        // the corner posts
        sideShape(t, "trim", s, face, rectPts(c0 + 0.005, c0 + 0.08, 1.76, 2.99), 0.004);
        sideShape(t, "trim", s, face, rectPts(c1 - 0.08, c1 - 0.005, 1.76, 2.99), 0.004);
      }
      // the cab's skirt down to the steps at its rear corners
      t.sideBox("cabPaint", s, 9.95, c1 - 0.01, 1.3, AM.cabFloor + 0.01, face - 0.05, face - 0.01);
      // the steps behind the rear driver, up to the cab's floor
      m.scope("steps", () => {
        for (const x of [9.68, 10.12]) t.sideBox("black", s, x - 0.02, x + 0.02, 0.95, 1.74, 1.1, 1.14);
        t.sideBox("black", s, 9.64, 10.16, 0.95, 0.99, 1.06, 1.18);
        t.sideBox("black", s, 9.64, 10.16, 1.33, 1.37, 1.06, 1.18);
      });
    }
    // the roof: a shallow arch overhanging the sides and both ends (No. 119's deep cornice)
    m.scope("roof", () => {
      const e = l.balloon ? 0 : 0.08;
      const sec: Pt[] = [[-1.45, 2.97], [1.45, 2.97], [1.45, 3.04 + e], [1.0, 3.17 + e], [0, 3.22 + e], [-1.0, 3.17 + e], [-1.45, 3.04 + e]];
      t.section("roof", c0 - 0.22, c1 + 0.22, sec);
      // its edge: Jupiter's red fascia carries a gold line
      if (l.balloon) for (const s of [-1, 1]) t.sideBox("lining", s, c0 - 0.2, c1 + 0.2, 2.99, 3.01, 1.45, 1.455);
    });
  });
}

/** The cylinders' brass lagging and front covers, the steam chests on them and the saddle reaching them (steamGear's cylinderDressing, model coordinates). */
function amCylinders(l: AmericanLook) {
  return (m: MeshBuilder, s: number, c: { x0: number; x1: number; y: number; z: number; r: number }): void => {
    const zs = (a: number, b: number): [number, number] => [Math.min(c.z + s * a, c.z + s * b), Math.max(c.z + s * a, c.z + s * b)];
    const ring = (r: number) => ngon(16, r, Math.PI / 16, c.z, c.y);
    m.sweep("brass", "x", ring(c.r + 0.02), c.x0 + 0.07, ring(c.r + 0.02), c.x1 - 0.07, false);
    m.sweep("brass", "x", ring(c.r + 0.045), c.x1 - 0.065, ring(c.r + 0.045), c.x1 + 0.005);
    // the chest: a brass box over a band (Jupiter's blue with its gold line, No. 119's brass)
    block(m, "brass", c.x0 + 0.04, c.x1 - 0.04, c.y + c.r + 0.15, c.y + c.r + 0.35, ...zs(-0.21, 0.21));
    block(m, l.balloon ? "sand" : "brass", c.x0 + 0.065, c.x1 - 0.065, c.y + c.r - 0.02, c.y + c.r + 0.151, ...zs(-0.2, 0.2));
    if (l.balloon) {
      const zf = c.z + s * 0.202;
      m.slab("lining", [[c.x0 + 0.12, c.y + c.r + 0.02, zf], [c.x1 - 0.12, c.y + c.r + 0.02, zf], [c.x1 - 0.12, c.y + c.r + 0.13, zf], [c.x0 + 0.12, c.y + c.r + 0.13, zf]], [0, 0, -s * 0.01]);
    }
    // the saddle's side reaching the cylinder under the smokebox
    block(m, "smokebox", c.x0 + 0.12, c.x1 - 0.12, c.y - 0.13, c.y + c.r + 0.32, ...side(s, 0.4, Math.abs(c.z) - c.r + 0.03));
  };
}

function americanSpec(livery: AmericanLivery): LocoSpec {
  const l = AMERICAN_LIVERIES[livery];
  const cylinder = { x0: 2.5, x1: 3.5, y: 0.88, r: 0.27 };
  const cylinderZ = 1.05;
  const [c0, c1] = AM.cabX;
  return {
    title: "Golden Spike 4-4-0",
    palette: { ...US_STEAM_PALETTE, trimRed: { color: "#a3201f", roughness: 0.5 }, ...l.palette },
    heads: [0, 10.7],
    beams: { front: false, rear: false },
    boiler: { x0: AM.smokebox, x1: c0, y: AM.boilerY, r: AM.boilerR, smokebox: 1.2, bands: l.bands, band: "brass", n: 24 },
    // the kit's straight stack: Jupiter's pipe under its funnel, No. 119's whole stack
    chimney: { x: AM.stackX, top: l.balloon ? 4.6 : 4.25, r: l.balloon ? 0.23 : 0.21 },
    runningBoard: { profile: [[3.55, AM.board], [c0 + 0.1, AM.board]], half: 1.25, valance: 0.05, valanceMat: "brass" },
    frame: { x0: 1.66, x1: 10.2, top: 1.45 },
    cab: {
      x0: c0, x1: c1, half: [[AM.cabHalf, AM.cabFloor], [AM.cabHalf, AM.eave], [0.9, 3.08], [0, 3.12]], roofY: AM.eave, mat: "cabPaint",
      windows: l.balloon ? [{ x0: 9.17, x1: 10.08, y0: 2.27, y1: 2.9 }] : [{ x0: 9.15, x1: 9.6, y0: 2.27, y1: 2.72 }, { x0: 9.7, x1: 10.15, y0: 2.27, y1: 2.72 }],
      front: [{ z0: 0.62, z1: 1.05, y0: 2.35, y1: 2.85 }, { z0: -1.05, z1: -0.62, y0: 2.35, y1: 2.85 }],
      rearWindows: [{ z0: 0.35, z1: 0.95, y0: 2.3, y1: 2.85 }, { z0: -0.95, z1: -0.35, y0: 2.3, y1: 2.85 }],
    },
    prisms: [{ name: "firebox", x0: c0, x1: 9.9, half: [[0.5, 0.95], [0.5, AM.cabFloor]], mat: "black" }],
    bogies: [{ x0: 1.6, x1: 4.3, y: 0.55 }],
    gear: {
      wheels: [
        { x: 2.0, d: ft(0, 30), spokes: 0, outsideBoxes: true },
        { x: 3.9, d: ft(0, 30), spokes: 0, outsideBoxes: true },
        { x: 6.6, d: ft(0, 60), spokes: 16 },
        { x: 8.75, d: ft(0, 60), spokes: 16 },
      ],
      engines: [{ coupled: [2, 3], main: 2, cylinder, crank: 0.305, phase: 0.5 }],
      cylinderZ, reference: 2, wheelMaterial: "wheel", cylinderDressing: amCylinders(l),
    },
    extras: (t) => {
      amPilot(t);
      amHeadlamp(t, l);
      amStack(t, l);
      amDomes(t, l);
      amBell(t, l);
      amCab(t, l);
      // the number plate on the smokebox door: a brass ring round a painted centre
      t.m.scope("number plate", () => {
        t.cylX("brass", AM.smokebox - 0.095, AM.smokebox - 0.065, 0, AM.boilerY, 0.19, 16);
        t.cylX("numCentre", AM.smokebox - 0.116, AM.smokebox - 0.102, 0, AM.boilerY, 0.155, 16);
        endText(t, 1, AM.smokebox - 0.12, AM.boilerY - 0.06, l.number, 0.12);
      });
      // the brass handrails along the boiler's shoulders on their stanchions
      t.m.scope("handrails", () => {
        for (const s of [-1, 1]) {
          t.cylX("brass", AM.smokebox + 0.4, c0 - 0.05, s * 0.4, 2.6, 0.018, 6);
          for (const x of [2.6, 4.2, 5.5, 6.6]) t.m.rod("brass", [t.X(x), 2.4, s * 0.4], [t.X(x), 2.6, s * 0.4], 0.012, 4);
        }
      });
      // No. 119's flag staffs on the pilot beam, Jupiter's on the headlamp bracket
      t.m.scope("flag staffs", () => {
        for (const s of [-1, 1]) {
          if (l.balloon) t.m.rod("brass", [t.X(AM.lampX[0] - 0.05), AM.lampY[0], s * 0.36], [t.X(AM.lampX[0] - 0.05), AM.lampY[0] + 0.75, s * 0.36], 0.015, 6);
          else {
            t.m.rod("wood", [t.X(1.55), 1.22, s * 1.12], [t.X(1.55), 2.2, s * 1.12], 0.03, 6);
            t.m.rod("brass", [t.X(1.55), 2.2, s * 1.12], [t.X(1.55), 2.75, s * 1.12], 0.018, 6);
          }
        }
      });
      // the drawbar to the tender and the deck plate over it
      t.m.scope("drawbar", () => {
        t.box("black", c1 - 0.05, 10.7, 0.82, 0.98, -0.12, 0.12);
        t.box("black", c1, 10.55, 1.5, 1.55, -0.7, 0.7);
      });
    },
  };
}

function americanTenderSpec(livery: AmericanLivery): LocoSpec {
  const l = AMERICAN_LIVERIES[livery];
  const half = 1.3;
  const [t0, t1] = [0.25, 6.5];
  const front = 1.55;
  return {
    title: "Golden Spike 4-4-0 tender",
    palette: { ...US_STEAM_PALETTE, woodEnd: { color: "#9c7246", roughness: 0.9 }, ...l.palette },
    heads: [0, 6.8],
    beams: { front: false, rear: false },
    frame: { x0: 0.3, x1: 6.45, top: 0.95 },
    prisms: [
      { name: "sill", x0: 0.2, x1: 6.55, half: [[half + 0.02, 0.92], [half + 0.02, 1.15]], mat: "sill" },
      { name: "tank", x0: front, x1: t1, half: [[half, 1.15], [half, 2.38]], mat: "tank" },
      { name: "front", x0: t0, x1: front, half: [[half, 1.15], [half, 2.2]], mat: "tank" },
    ],
    ...(l.balloon ? {} : { coal: { x0: 0.35, x1: 3.0, y: 2.18, half: 1.15, rise: 0.38 } }),
    bogies: [{ x0: 0.45, x1: 2.6, y: 0.55 }, { x0: 4.15, x1: 6.3, y: 0.55 }],
    gear: { wheels: [0.85, 2.2, 4.55, 5.9].map((x) => ({ x, d: ft(0, 33), spokes: 0 })), engines: [], cylinderZ: 1.0, reference: 0, wheelMaterial: "wheel" },
    lamps: { front: [], rear: [[t1 - 0.05, 2.38, 0.85]] },
    extras: (t) => {
      const m = t.m;
      // the coping round the tank's top: upright plates with a lip, the name of the road on them
      m.scope("coping", () => {
        for (const s of [-1, 1]) {
          t.sideBox("coping", s, front + 0.005, t1 + 0.035, 2.3, 2.66, half - 0.04, half + 0.035);
          t.sideBox("lining", s, front, t1, 2.66, 2.7, half - 0.04, half + 0.07);
          t.sideBox("lining", s, front + 0.02, t1 - 0.02, 2.31, 2.33, half + 0.03, half + 0.04);
        }
        t.box("coping", t1 - 0.075, t1 + 0.035, 2.3, 2.66, -half + 0.04, half - 0.04);
        t.box("lining", t1 - 0.075, t1 + 0.07, 2.66, 2.7, -half + 0.04, half - 0.04);
        for (const s of [-1, 1]) sideText(t, s, (front + t1) / 2, 2.4, l.road, half + 0.04, l.balloon ? 0.18 : 0.13);
      });
      // the tank's black top behind the fuel and its water hatch
      m.scope("tank top", () => {
        t.box("black", 3.05, t1 - 0.08, 2.37, 2.39, -half + 0.05, half - 0.05);
        t.cylY("black", 5.2, 0, 2.38, 2.5, 0.3, 12);
        t.cylY("steel", 5.2, 0, 2.5, 2.53, 0.33, 12);
      });
      m.scope("panels", () => {
        for (const s of [-1, 1]) {
          if (l.balloon) {
            // the red panel with JUPITER in gold, framed in gold, and gold scrolls at its ends
            sideShape(t, "lining", s, half, rectPts(2.1, 5.7, 1.45, 2.18), 0.003);
            sideShape(t, "panel", s, half, rectPts(2.14, 5.66, 1.49, 2.14), 0.006);
            sideText(t, s, 3.9, 1.6, l.name, half + 0.008, 0.38);
            for (const x of [1.8, 6.05]) sideShape(t, "lining", s, half, oval(x, 1.8, 0.11, 0.3), 0.004);
            // the front well's panel with its red oval
            sideShape(t, "lining", s, half, oval(0.9, 1.68, 0.36, 0.36), 0.003);
            sideShape(t, "panel", s, half, oval(0.9, 1.68, 0.32, 0.32), 0.006);
            // red panels along the sill
            for (const [a, b] of [[0.4, 1.9], [2.1, 3.6], [3.8, 5.3], [5.5, 6.4]]) sideShape(t, "panel", s, half + 0.02, rectPts(a!, b!, 0.97, 1.1), 0.004);
          } else {
            // gold lining round the side, the oval with the number in its middle
            sideShape(t, "lining", s, half, rectPts(front + 0.15, t1 - 0.15, 1.35, 2.25), 0.003);
            sideShape(t, "tank", s, half, rectPts(front + 0.19, t1 - 0.19, 1.39, 2.21), 0.006);
            sideShape(t, "lining", s, half, oval(3.0, 1.8, 0.38, 0.38), 0.008);
            sideShape(t, "numCentre", s, half, oval(3.0, 1.8, 0.33, 0.33), 0.011);
            sideText(t, s, 3.0, 1.69, l.number, half + 0.013, 0.22);
            sideShape(t, "lining", s, half, oval(5.95, 1.8, 0.22, 0.32), 0.008);
            sideShape(t, "white", s, half, oval(5.95, 1.8, 0.18, 0.28), 0.011);
            sideShape(t, "lining", s, half, rectPts(t0 + 0.12, front - 0.12, 1.35, 2.08), 0.003);
            sideShape(t, "tank", s, half, rectPts(t0 + 0.16, front - 0.16, 1.39, 2.04), 0.006);
            sideShape(t, "lining", s, half + 0.02, rectPts(0.3, 6.45, 1.02, 1.05), 0.004);
          }
        }
        // the rear: the number in gold
        endShape(t, "lining", -1, t1, rectPts(-0.75, 0.75, 1.4, 2.2), 0.003);
        endShape(t, "tank", -1, t1, rectPts(-0.71, 0.71, 1.44, 2.16), 0.006);
        endText(t, -1, t1 + 0.008, 1.62, l.number, 0.36);
      });
      // Jupiter's cordwood stacked in the well and over the tank's front
      if (l.balloon) {
        m.scope("wood", () => {
          t.box("wood", 0.4, 3.0, 2.15, 2.6, -1.12, 1.12);
          // split logs across the tender in two courses, their ends a little ragged
          for (let row = 0; row < 2; row++) for (let i = 0; i < 12 - row; i++) {
            const x = 0.52 + i * 0.22 + row * 0.11;
            const y = 2.66 + row * 0.15 + ((i * 7) % 3) * 0.012;
            const r = 0.075 + ((i * 5) % 3) * 0.008;
            t.m.sweep(row ? "wood" : "woodEnd", "z", ngon(6, r, i * 0.3, t.X(x), y), -1.1 + ((i * 3) % 4) * 0.03, ngon(6, r, i * 0.3, t.X(x), y), 1.08 - ((i * 7) % 4) * 0.04);
          }
        });
      }
      // the trucks' journal boxes and bolsters in the trucks' paint
      m.scope("truck boxes", () => {
        for (const [a, b] of [[0.45, 2.6], [4.15, 6.3]] as const) for (const s of [-1, 1]) {
          for (const x of [a + 0.4, b - 0.4]) {
            t.sideBox("truck", s, x - 0.16, x + 0.16, 0.28, 0.6, 0.98, 1.1);
            if (l.balloon) sideShape(t, "white", s, 1.1, rectPts(x - 0.08, x + 0.08, 0.36, 0.52), 0.003);
          }
          t.sideBox("truck", s, a + 0.2, b - 0.2, 0.6, 0.68, 0.97, 1.09);
        }
      });
      // the rear beam and coupler, the front drawbar
      m.scope("rear beam", () => {
        t.box("sill", t1 + 0.04, 6.62, 0.75, 1.15, -half, half);
        amCoupler(t, -1, t.X(6.8), 0.7);
      });
      m.scope("drawbar", () => t.box("black", 0, 0.3, 0.82, 0.98, -0.12, 0.12));
    },
  };
}

// ---------------------------------------------------------------------------
// Builders, distant models, designs

const unitOf = (params?: ParamValues) => resolveParams([UNIT_PARAM], params).unit;
const pair = (loco: Spec, tender: Spec) => (params?: ParamValues): LocoSpec => (unitOf(params) === "tender" ? tender() : loco());

const bigBoy = (params?: ParamValues): LocoSpec => bigBoyUnit(unitOf(params));
const k4s = pair(k4sSpec, k4sTenderSpec);
const hudson = pair(hudsonSpec, hudsonTenderSpec);
const HUDSON_J1_PARAMS: ParamSpec[] = [UNIT_PARAM, {
  name: "version", title: "Version", default: "j1b",
  values: [{ value: "j1b", title: "J-1b 5249" }, { value: "j1d", title: "J-1d 5296" }, { value: "j1c", title: "Long tender" }, { value: "commodore", title: "Commodore 5344" }, { value: "j1e", title: "J-1e 5344" }, { value: "j3a", title: "J-3a 5405" }, { value: "j3late", title: "J-3a 5444" }],
}];
const hudsonJ1 = (params?: ParamValues): LocoSpec => {
  const p = resolveParams(HUDSON_J1_PARAMS, params);
  const v = p.version as HudsonJ1Version;
  if (p.unit !== "tender") return hudsonJ1Spec(v);
  if (v === "j3a") return j3TenderSpec(HUDSON_J1_PALETTES[v]);
  return hasPtTender(v) ? ptTenderSpec(HUDSON_J1_PALETTES[v]) : hudsonJ1TenderSpec(v);
};
const american = (params?: ParamValues): LocoSpec => {
  const p = resolveParams(AMERICAN_PARAMS, params);
  const livery = p.livery as AmericanLivery;
  return p.unit === "tender" ? americanTenderSpec(livery) : americanSpec(livery);
};

export function upBigBoy(params?: ParamValues): MeshBuilder { return buildLoco(bigBoy(params)); }
export function upBigBoyLod(params?: ParamValues): MeshBuilder { return bigBoyLod(unitOf(params), 200); }
export function prrK4s(params?: ParamValues): MeshBuilder { return buildLoco(k4s(params)); }
export function prrK4sLod(params?: ParamValues): MeshBuilder {
  return k4sLod(unitOf(params) === "tender", 200);
}
export function nycHudson(params?: ParamValues): MeshBuilder { return buildLoco(hudson(params)); }
export function nycHudsonLod(params?: ParamValues): MeshBuilder { return hudsonLod(unitOf(params) === "tender", 200); }
export function nycHudsonJ1(params?: ParamValues): MeshBuilder { return buildLoco(hudsonJ1(params)); }
export function nycHudsonJ1Lod(params?: ParamValues): MeshBuilder {
  const p = resolveParams(HUDSON_J1_PARAMS, params);
  const v = p.version as HudsonJ1Version;
  if (p.unit === "tender" && (hasPtTender(v) || v === "j3a")) return ptTenderLod(hudsonJ1(params), 200);
  return hudsonJ1Lod(v, p.unit === "tender", 200);
}
export function american440(params?: ParamValues): MeshBuilder { return buildLoco(american(params)); }
/**
 * The 4-4-0 from afar: the kit's model of its spec (Jupiter's stack its pipe only, the
 * cylinders left to it here) with what makes the engine: Jupiter's funnel, the headlamp
 * box, the cowcatcher and the brass cylinders.
 */
export function american440Lod(params?: ParamValues): MeshBuilder {
  const p = resolveParams(AMERICAN_PARAMS, params);
  const spec = american(params);
  if (p.unit === "tender") return steamLocoLod(spec, 200);
  const l = AMERICAN_LIVERIES[p.livery as AmericanLivery];
  const X = (x: number) => (spec.heads[0] + spec.heads[1]) / 2 - x;
  const base: LocoSpec = {
    ...spec, chimney: l.balloon ? { ...spec.chimney!, top: 3.32 } : spec.chimney, gear: { ...spec.gear, engines: [] },
    domes: [{ x: l.sand, top: 3.3, r: 0.38, mat: "sand" }, { x: AM.steamDome, top: 3.45, r: 0.42, mat: "brass" }],
  };
  const lod = (ring: typeof octagon) => {
    const s = steamLodSpec(base, ring);
    if (l.balloon) {
      const [y0, y1, r0, r1] = [3.3, 4.7, 0.3, 0.78];
      s.parts.push({ draw: (m) => m.scope("funnel", () => lodShell(m, { y0, tip: [[y0, r0], [y1, r1]], hw: [[y0, r0], [y1, r1]], xc: X(AM.stackX), side: [[y0, y1, "smokebox"]], end: [[y0, y1, "smokebox"]], roof: "smokebox" })) });
    }
    const [x0, x1] = AM.lampX;
    const [ly0, ly1] = AM.lampY;
    s.parts.push({ draw: (m) => m.scope("headlamp", () => {
      lodSideBox(m, "pilot", [[X(x1), ly0], [X(x0), ly0], [X(x0), ly1], [X(x1), ly1]], -0.3, 0.3);
      lodPolygon(m, LOD_GLASS, [[X(x0) + 0.01, ly0 + 0.18, -0.2], [X(x0) + 0.01, ly0 + 0.18, 0.2], [X(x0) + 0.01, ly1 - 0.18, 0.2], [X(x0) + 0.01, ly1 - 0.18, -0.2]], [1, 0, 0]);
    }) });
    s.parts.push({ draw: (m) => m.scope("pilot", () => {
      const tip: Vec3 = [X(0.22), 0.09, 0];
      for (const z of [-1.25, 1.25]) {
        const top: Vec3 = [X(1.42), 1.22, z], ridge: Vec3 = [X(1.42), 1.22, 0], foot: Vec3 = [X(1.3), 0.42, z * 0.96];
        lodPolygon(m, "pilot", [tip, top, ridge], [1, 0.6, Math.sign(z) * 0.3]);
        lodPolygon(m, "pilot", [tip, foot, top], [1, 0.2, Math.sign(z)]);
      }
    }) });
    const c = spec.gear.engines[0]!.cylinder;
    const z = spec.gear.cylinderZ + c.r;
    s.parts.push({ optional: 20, draw: (m) => m.scope("cylinders", () => lodSideBox(m, "brass", [[X(c.x1), c.y - c.r], [X(c.x0), c.y - c.r], [X(c.x0), c.y + c.r + 0.35], [X(c.x1), c.y + c.r + 0.35]], -z, z)) });
    return s;
  };
  try {
    return fitLod(lod(octagon), 200);
  } catch {
    return fitLod(lod(hexagon), 200);
  }
}

/** The spec a US steam design builds (the tests read it). */
export function usSteamSpec(id: string, params?: ParamValues): LocoSpec {
  switch (id) {
    case "proc-vehicle-up-big-boy": return bigBoy(params);
    case "proc-vehicle-prr-k4s": return k4s(params);
    case "proc-vehicle-nyc-hudson": return hudson(params);
    case "proc-vehicle-nyc-hudson-j1": return hudsonJ1(params);
    case "proc-vehicle-american-440": return american(params);
    default: throw new Error(`no US steam design ${id}`);
  }
}

const withTender = (weight: number, power: number, maxspeed: number, tender: number): GameProperties => ({
  weight, power, maxspeed, accel: null, variants: [{ params: { unit: "tender" }, weight: tender, power: 0 }],
});

/** A J-1: 343,000 lb, 3,900 hp at the cylinders; its loaded 12-wheel tender, the PT tender at 420,000 lb. The J-3a as the streamlined one. */
const HUDSON_J1_GAME: GameProperties = {
  weight: 156, power: 2910, maxspeed: 145, accel: null,
  variants: [{ params: { unit: "tender" }, weight: 118, power: 0 }, ...["j1d", "commodore"].map((version) => ({ params: { unit: "tender", version }, weight: 118, power: 0 })), ...["j1c", "j1e", "j3late"].map((version) => ({ params: { unit: "tender", version }, weight: 190, power: 0 })), { params: { unit: "tender", version: "j3a" }, weight: 130, power: 0 }, ...["j3a", "j3late"].map((version) => ({ params: { version }, weight: 163, power: 3500, maxspeed: 161 }))],
};

const AMERICAN_GAME: GameProperties = {
  weight: 40, power: 370, maxspeed: 80, accel: null,
  variants: [{ params: { unit: "tender" }, weight: 20, power: 0 }, { params: { unit: "tender", livery: "no119" }, weight: 20, power: 0 }],
};

export const US_STEAM: ProceduralDesign[] = [
  { id: "proc-vehicle-up-big-boy", title: "UP Big Boy", build: upBigBoy, buildLod: upBigBoyLod, params: [UNIT_PARAM], game: withTender(345, 4690, 129, 155), lodTriangles: 200, catalog: STEAM_CATALOG, loadingGauge: "us", references: "up-big-boy" },
  { id: "proc-vehicle-prr-k4s", title: "PRR K4s", build: prrK4s, buildLod: prrK4sLod, params: [UNIT_PARAM], game: withTender(141, 2400, 161, 95), lodTriangles: 200, catalog: STEAM_CATALOG, loadingGauge: "us", references: "prr-k4s" },
  { id: "proc-vehicle-nyc-hudson", title: "NYC J-3a Hudson", build: nycHudson, buildLod: nycHudsonLod, params: [UNIT_PARAM], game: withTender(163, 3500, 161, 130), lodTriangles: 200, catalog: STEAM_CATALOG, loadingGauge: "us", references: "nyc-hudson" },
  { id: "proc-vehicle-american-440", title: "Golden Spike 4-4-0", build: american440, buildLod: american440Lod, params: AMERICAN_PARAMS, game: AMERICAN_GAME, lodTriangles: 200, catalog: STEAM_CATALOG, loadingGauge: "us", references: "american-440" },
  { id: "proc-vehicle-nyc-hudson-j1", title: "NYC J-1 / J-3a Hudson", build: nycHudsonJ1, buildLod: nycHudsonJ1Lod, params: HUDSON_J1_PARAMS, game: HUDSON_J1_GAME, lodTriangles: 200, catalog: STEAM_CATALOG, loadingGauge: "us", references: "nyc-hudson-j1" },
];
