// The Metrans Sggmrss 90': an articulated twin container flat wagon by Tatravagonka
// Poprad - two units of 45 ft loading length on three Y25 bogies, the middle one a
// Jacobs bogie under the articulation - in Metrans (CZ-MT) markings. Measured on
// photographs of the type (assets/metrans-sggmrss/SOURCES.md) and the builder's figures.
//
// Model frame: x = 0 at the articulation, +x the front unit (section 0), -x the rear unit
// (section 1, the same unit turned end for end), y up from the rail, +z right.
// Each unit is drawn in its own distance d from the articulation; `U.x(d)` and `U.z(z)`
// turn it for the rear unit (x and z both mirrored: a rotation about y).
// See docs/models/metrans-sggmrss.md.

import { MeshBuilder, ngon, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { GameProperties, ProceduralDesign } from "./design.ts";
import { WAGON_CATALOG } from "./wagons.ts";
import { Wagon, WAGON_WHEEL_R } from "./wagonParts.ts";
import { block, plate } from "./vehicleParts.ts";
import { articulate } from "./tramKit.ts";
import { CONTAINER_COMMODITIES, LOAD_PALETTE, loadLodPart } from "./loadKit.ts";
import { loadPart } from "./loadPart.ts";
import { fitLod, lodBogie, lodRoofBox, lodSideBox, type LodPart } from "./lodKit.ts";

// --- figures ----------------------------------------------------------------------------------

/** Published figures (Tatravagonka type sheet; VTG, Duro Dakovic sheets of the same type). */
export const SGGMRSS = {
  /** Length over buffers, m. */
  overBuffers: 29.59,
  /** Bogie pivot distance within a unit, m (articulation to outer bogie). */
  pivots: 12.025,
  /** Bogie wheelbase, m (Y25Lsd1-K). */
  wheelbase: 1.8,
  /** Loading plane over the rail, m. */
  deck: 1.155,
  /** Loading length of each unit, m. */
  loadingLength: 13.82,
};

/** Half the length over buffers: the buffer heads' d. */
const HEAD = SGGMRSS.overBuffers / 2;
/** The headstock's outer face (standard 620 mm buffers) and its inner face. */
const BEAM = HEAD - 0.62;
const BEAM_IN = BEAM - 0.175;
/** The unit's inner end, clear of the other unit's by the articulation's gap. */
const INNER = 0.12;
/** The articulation's hinge height (the centre bowl on the Jacobs bogie). */
const HINGE_Y = 0.78;
/** Buffer and coupling height. */
const BUFFER_Y = 1.04;
/** The side beam: top of its top flange, the web's faces, the flanges' outer edge. */
const BEAM_TOP = 1.1;
const WEB_IN = 1.2;
const WEB_OUT = 1.24;
const FLANGE_OUT = 1.31;
/**
 * The side beam's lower edge, (d, y) from the articulation out: shallow over the Jacobs
 * bogie, the fishbelly down to 0.36 m between the bogies, shallow again over the outer
 * bogie to the headstock (measured on photo-sggmrss-liben-2011-1.jpg at 34-37 px/m).
 */
const BELLY: Array<[number, number]> = [[INNER, 0.9], [1.8, 0.9], [3.4, 0.36], [9.5, 0.36], [10.6, 0.9], [BEAM_IN, 0.9]];
/** The centre of the unit's loading length (its 40 ft and 45 ft spigots are symmetric about it). */
const LOAD_CENTRE = (0.355 + 14.175) / 2;
/** ISO lengths, m. */
const FT20 = 6.058;
const FT40 = 12.192;
/** The spigot stations, d: 45 ft, 40 ft, 30 ft, the 20 ft pair's middle, and back out; folding ones are yellow. */
const SPIGOTS: Array<{ d: number; folding: boolean; double?: boolean }> = [
  { d: LOAD_CENTRE - 6.858, folding: true },
  { d: LOAD_CENTRE - FT40 / 2, folding: false },
  { d: LOAD_CENTRE - 4.56, folding: true },
  { d: LOAD_CENTRE, folding: true, double: true },
  { d: LOAD_CENTRE + 4.56, folding: true },
  { d: LOAD_CENTRE + FT40 / 2, folding: false },
  { d: LOAD_CENTRE + 6.858, folding: true },
];
/** The cross members: at the spigot stations and two between them in the fishbelly. */
const CROSS = [...SPIGOTS.map((s) => s.d), 4.88, 9.44].sort((a, b) => a - b);

/**
 * The running number: an illustrative Metrans (keeper CZ-MT) number in the Czech Sggmrss
 * series 4961 (ČD Cargo's are 31 54 4961 0xx), 33 for a TEN wagon with fixed gauge;
 * its check digit by the UIC rule (assets/metrans-sggmrss/SOURCES.md).
 */
export const SGGMRSS_NUMBER = "33 54 4961 105-2";

/** The UIC check digit over the first eleven digits of a wagon number. */
export function uicCheckDigit(digits: string): number {
  const d = digits.replace(/\D/g, "").slice(0, 11).split("").map(Number);
  let sum = 0;
  d.forEach((v, i) => {
    const p = v * (i % 2 === 0 ? 2 : 1);
    sum += Math.floor(p / 10) + (p % 10);
  });
  return (10 - (sum % 10)) % 10;
}

// --- palette ----------------------------------------------------------------------------------

const PALETTE: Record<string, MaterialSpec> = {
  ...LOAD_PALETTE,
  // Metrans' oxide red frame (RAL 3009 as photographed on its Sggnss and Sggmrss)
  frame: { color: "#723629", roughness: 0.75 },
  frameDark: { color: "#4c231d", roughness: 0.8 },
  bellows: { color: "#5a2a23", roughness: 0.8 },
  spigot: { color: "#d8a51e", roughness: 0.55 },
  pipe: { color: "#2e2f31", roughness: 0.7 },
  hose: { color: "#1b1b1c", roughness: 0.9 },
  handrail: { color: "#d8c24a", roughness: 0.5 },
  // the bogies painted with the frame, darker with brake dust (photo-sggmrss-liben-2011-3.jpg)
  bogie: { color: "#45302b", roughness: 0.85 },
  spring: { color: "#3a2d2a", roughness: 0.7 },
};

// --- one unit ---------------------------------------------------------------------------------

/** A unit's drawing frame: e = +1 for the front unit, -1 for the rear one (turned). */
class Unit {
  constructor(readonly c: Wagon, readonly e: number) {}
  get m(): MeshBuilder { return this.c.m; }
  x(d: number): number { return this.e * d; }
  z(z: number): number { return this.e * z; }
  /** A box over d0..d1, y0..y1, z0..z1 in the unit's frame. */
  box(mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void {
    const [a, b] = [this.x(d0), this.x(d1)].sort((p, q) => p - q) as [number, number];
    const [p, q] = [this.z(z0), this.z(z1)].sort((u, v) => u - v) as [number, number];
    block(this.m, mat, a, b, y0, y1, p, q);
  }
  /** The same box on side s (+1 the unit's right): z from a to b, both >= 0. */
  sideBox(mat: string, s: number, d0: number, d1: number, y0: number, y1: number, a: number, b: number): void {
    this.box(mat, d0, d1, y0, y1, s * a, s * b);
  }
  /** A bent plate (d, y) polylines swept across the unit's z a..b on side s. */
  plate(mat: string, s: number, outer: Array<[number, number]>, inner: Array<[number, number]>, a: number, b: number): void {
    const map = (pts: Array<[number, number]>): Ring => pts.map(([d, y]) => [this.x(d), y]);
    const [p, q] = [this.z(s * a), this.z(s * b)].sort((u, v) => u - v) as [number, number];
    plate(this.m, mat, map(outer), map(inner), p, q);
  }
  /** A cylinder along x, centre (z, y), from d0 to d1. */
  tubeX(mat: string, d0: number, d1: number, z: number, y: number, r: number, n = 10): void {
    const ring = ngon(n, r, Math.PI / n, this.z(z), y);
    const [a, b] = [this.x(d0), this.x(d1)].sort((p, q) => p - q) as [number, number];
    this.m.sweep(mat, "x", ring, a, ring, b);
  }
  /** Which model side the unit's side s is (for lettering that reads from outside). */
  side(s: number): number { return this.e * s; }
}

const sideName = (s: number) => (s > 0 ? "right side" : "left side");

/** The side beams, both sides: web, flanges and stiffeners. */
function sideBeams(u: Unit): void {
  const top = BELLY.map(([d]): [number, number] => [d, BEAM_TOP - 0.04]);
  const flange = BELLY.map(([d, y]): [number, number] => [d, y + 0.04]);
  for (const s of [1, -1])
    u.m.scope(sideName(u.side(s)), () => {
      u.m.scope("web", () => u.plate("frame", s, BELLY, top, WEB_IN, WEB_OUT));
      u.m.scope("bottom flange", () => u.plate("frame", s, BELLY, flange, WEB_OUT, FLANGE_OUT - 0.01));
      u.m.scope("top flange", () => u.sideBox("frame", s, INNER, BEAM_IN, BEAM_TOP - 0.04, BEAM_TOP, 1.04, FLANGE_OUT));
      // vertical stiffeners on the web at the cross members (the photos' dark lines on the fishbelly)
      u.m.scope("stiffeners", () => {
        for (const d of CROSS) {
          const y0 = lowerEdge(d) + 0.04;
          if (BEAM_TOP - 0.04 - y0 > 0.12) u.sideBox("frame", s, d - 0.03, d + 0.03, y0, BEAM_TOP - 0.04, WEB_OUT, FLANGE_OUT - 0.02);
        }
      });
    });
}

/** The side beam's lower edge at d. */
function lowerEdge(d: number): number {
  for (let i = 1; i < BELLY.length; i++) {
    const [d0, y0] = BELLY[i - 1]!, [d1, y1] = BELLY[i]!;
    if (d <= d1) return y0 + ((y1 - y0) * (d - d0)) / (d1 - d0);
  }
  return BELLY[BELLY.length - 1]![1];
}

/** The cross members, the articulation end, the bolster over the outer bogie and the centre sill to the headstock. */
function frameCross(u: Unit): void {
  u.m.scope("cross members", () => {
    for (const d of CROSS) {
      // the bolster stands in for the member over the outer bogie
      if (Math.abs(d - SGGMRSS.pivots) < 0.45) continue;
      // clear of the bogies' wheels: over a wheel the member stands higher
      const nearWheel = Math.abs(d - SGGMRSS.wheelbase / 2) < 0.6 || Math.abs(d - (SGGMRSS.pivots - SGGMRSS.wheelbase / 2)) < 0.6 || Math.abs(d - (SGGMRSS.pivots + SGGMRSS.wheelbase / 2)) < 0.6;
      u.box("frameDark", d - 0.08, d + 0.08, nearWheel ? 0.96 : 0.87, BEAM_TOP - 0.045, -WEB_IN + 0.005, WEB_IN - 0.005);
    }
  });
  u.m.scope("articulation end", () => {
    u.box("frame", INNER, 0.4, 0.92, BEAM_TOP, -WEB_IN, WEB_IN);
    // the chequer-plate walkway over the articulation (photo-sggmrss-liben-2011-4.jpg)
    u.box("frameDark", INNER, 0.4, BEAM_TOP, BEAM_TOP + 0.012, -0.55, 0.55);
  });
  u.m.scope("bolster", () => u.box("frame", SGGMRSS.pivots - 0.28, SGGMRSS.pivots + 0.28, 0.88, BEAM_TOP - 0.04, -WEB_IN, WEB_IN));
  u.m.scope("centre sill", () => u.box("frame", 10.6, BEAM_IN, 0.86, BEAM_TOP - 0.04, -0.2, 0.2));
}

/** The container spigots on both side beams: a pad and its locating cone. */
function spigots(u: Unit): void {
  u.m.scope("spigots", () => {
    for (const sp of SPIGOTS)
      for (const s of [1, -1]) {
        const mat = sp.folding ? "spigot" : "frame";
        const half = sp.double ? 0.2 : 0.13;
        u.sideBox(mat, s, sp.d - half, sp.d + half, BEAM_TOP, 1.14, 1.0, 1.27);
        // a folding spigot's housing hangs over the side beam's outer face (Metrans' yellow brackets)
        if (sp.folding) u.sideBox(mat, s, sp.d - half + 0.03, sp.d + half - 0.03, 0.98, 1.14, FLANGE_OUT + 0.005, FLANGE_OUT + 0.05);
        // the cones on the container's corner castings' centres (2.259 m apart)
        const cones = sp.double ? [sp.d - 0.1, sp.d + 0.1] : [sp.d];
        for (const d of cones) {
          const lower = ngon(4, 0.06, Math.PI / 4, u.x(d), u.z(s * 1.13));
          const upper = ngon(4, 0.035, Math.PI / 4, u.x(d), u.z(s * 1.13));
          u.m.loft(mat, lower, 1.14, upper, 1.2);
        }
      }
  });
}

/** The headstock, buffers, screw coupling, brake hoses, shunter's steps and handles, lamp brackets. */
function headstock(u: Unit): void {
  const c = u.c, e = u.e;
  u.m.scope("headstock", () => u.box("frame", BEAM_IN, BEAM, 0.82, BEAM_TOP, -1.38, 1.38));
  u.m.scope("buffers", () => c.buffers(e, u.x(HEAD), u.x(BEAM), BUFFER_Y));
  u.m.scope("coupling", () => c.coupling(e, u.x(HEAD - 0.02), u.x(BEAM), BUFFER_Y));
  u.m.scope("brake hoses", () => {
    for (const z of [-0.4, 0.4]) {
      u.box("pipe", BEAM, BEAM + 0.08, 0.86, 0.92, z - 0.04, z + 0.04);
      u.box("hose", BEAM + 0.05, BEAM + 0.1, 0.5, 0.86, z - 0.025, z + 0.025);
    }
  });
  for (const s of [1, -1])
    u.m.scope(`${sideName(u.side(s))} step`, () => {
      // the UIC shunter's step under the buffer and the handle on the headstock's face
      u.sideBox("frameDark", s, BEAM - 0.3, BEAM - 0.02, 0.4, 0.43, 1.02, 1.4);
      for (const z of [1.04, 1.36]) u.sideBox("frameDark", s, BEAM - 0.06, BEAM - 0.02, 0.43, 0.82, z - 0.02, z + 0.02);
      u.sideBox("handrail", s, BEAM + 0.04, BEAM + 0.065, 0.66, 0.69, 0.98, 1.32);
      for (const z of [1.0, 1.3]) u.sideBox("handrail", s, BEAM, BEAM + 0.04, 0.66, 0.69, z - 0.015, z + 0.015);
      // the tail-lamp bracket on the headstock's top corner
      u.sideBox("frameDark", s, BEAM - 0.04, BEAM + 0.03, BEAM_TOP, BEAM_TOP + 0.09, 1.29, 1.37);
    });
}

/** The brake gear under the frame: reservoir, cylinder, distributor, pipe and rods; the parking brake on the front unit. */
function brakeGear(u: Unit, handbrake: boolean): void {
  u.m.scope("brake gear", () => {
    u.m.scope("reservoir", () => {
      u.tubeX("pipe", 5.0, 6.2, -0.55, 0.66, 0.24, 12);
      for (const d of [5.2, 6.0]) u.box("frameDark", d - 0.03, d + 0.03, 0.88, BEAM_TOP - 0.04, -0.6, -0.5);
      u.box("frameDark", 4.95, 6.25, 0.88, 0.92, -0.62, -0.48);
    });
    u.m.scope("cylinder", () => {
      u.tubeX("pipe", 6.4, 6.95, 0.45, 0.7, 0.17, 12);
      u.box("frameDark", 6.35, 7.0, 0.86, 0.88, 0.3, 0.6);
    });
    u.m.scope("distributor", () => u.box("pipe", 7.35, 7.7, 0.62, 0.86, -0.25, 0.1));
    u.m.scope("rods", () => {
      // the pull rods from the cylinder's lever toward both bogies
      u.box("frameDark", 2.2, 6.4, 0.68, 0.72, 0.43, 0.47);
      u.box("frameDark", 6.95, 10.9, 0.68, 0.72, 0.43, 0.47);
      for (const d of [3.3, 9.0]) u.box("frameDark", d - 0.03, d + 0.03, 0.72, 0.88, 0.42, 0.48);
    });
    u.m.scope("brake pipe", () => u.box("pipe", 0.4, BEAM_IN, 0.9, 0.94, 0.88, 0.92));
    if (handbrake)
      for (const s of [1, -1])
        u.m.scope(`${sideName(u.side(s))} parking brake`, () => {
          // the handwheel on the side under the frame near the headstock, its spindle box behind
          const d = 13.35, y = 0.62;
          u.sideBox("frameDark", s, d - 0.06, d + 0.06, y - 0.06, 0.9, 1.12, FLANGE_OUT - 0.01);
          const rim = ngon(12, 0.17, 0, u.x(d), y);
          const [a, b] = [u.z(s * FLANGE_OUT), u.z(s * (FLANGE_OUT + 0.03))].sort((p, q) => p - q) as [number, number];
          u.m.sweep("frameDark", "z", rim, a, rim, b);
        });
  });
}

/** The articulation end's grab handles over the Jacobs bogie. */
function articulationHandles(u: Unit): void {
  for (const s of [1, -1])
    u.m.scope(`${sideName(u.side(s))} handle`, () => {
      u.sideBox("handrail", s, 0.5, 0.53, 0.86, 1.2, 1.36, 1.39);
      for (const y of [0.92, 1.17]) u.sideBox("handrail", s, 0.5, 0.53, y, y + 0.03, FLANGE_OUT, 1.36);
    });
}

/** A thin white outline rectangle on side face |z| = face of side s (a data panel). */
function outline(u: Unit, s: number, face: number, d0: number, d1: number, y0: number, y1: number, rows = 0): void {
  const t = 0.012;
  const sm = u.side(s);
  const quad = (a: number, b: number, p: number, q: number): Vec3[] => {
    const [x0, x1] = [u.x(a), u.x(b)];
    const z = sm * face;
    return [[x0, p, z], [x1, p, z], [x1, q, z], [x0, p, z], [x1, q, z], [x0, q, z]];
  };
  const pts: Vec3[] = [...quad(d0, d1, y0, y0 + t), ...quad(d0, d1, y1 - t, y1), ...quad(d0, d0 + t, y0 + t, y1 - t), ...quad(d1 - t, d1, y0 + t, y1 - t)];
  for (let k = 1; k <= rows; k++) {
    const y = y0 + ((y1 - y0) * k) / (rows + 1);
    pts.push(...quad(d0 + t, d1 - t, y - t / 2, y + t / 2));
  }
  u.m.facets("letter", pts, [0, 0, sm]);
}

/** The Metrans markings on both sides: number and keeper, the data panels, the loading-height mark. */
function markings(u: Unit): void {
  const face = WEB_OUT + 0.004;
  for (const s of [1, -1])
    u.m.scope(`${sideName(u.side(s))} markings`, () => {
      const sm = u.side(s);
      // the number and keeper over the fishbelly toward the articulation end, as on Metrans' wagons
      const at = 5.9;
      u.m.scope("running number", () => u.c.letters(sm, face, u.x(at), [
        { text: SGGMRSS_NUMBER, y: 0.9, h: 0.1 },
        { text: "TEN CZ-MT Sggmrss", y: 0.75, h: 0.08 },
        { text: "PRAHA-UHRINEVES", y: 0.63, h: 0.05 },
      ]));
      // the loading table (load grid) and the brake and tare panel
      u.m.scope("data panels", () => {
        outline(u, s, face, 8.15, 8.95, 0.48, 0.86, 3);
        outline(u, s, face, 7.4, 7.95, 0.62, 0.86, 1);
        outline(u, s, face, 6.65, 6.9, 0.7, 0.86);
        u.c.letters(sm, face + 0.0005, u.x(6.775), [{ text: "GE", y: 0.735, h: 0.07 }]);
      });
      // the loading height mark near the headstock
      u.m.scope("loading height", () => u.c.letters(sm, face, u.x(11.0), [{ text: "1155", y: 0.97, h: 0.06 }]));
    });
}

/** A Y25 bogie (Y25Lsd1-K) at model x xc: wheelsets, side frames with their drop, axle boxes, double coil nests, brake gear. */
function y25(c: Wagon, xc: number, sections?: number[]): void {
  const m = c.m;
  const r = WAGON_WHEEL_R;
  const ay = r * Math.cos(Math.PI / 24);
  const half = SGGMRSS.wheelbase / 2;
  const sb = (mat: string, s: number, x0: number, x1: number, y0: number, y1: number, a: number, b: number) => c.sideBox(mat, s, xc + x0, xc + x1, y0, y1, a, b);
  m.bogie(() => {
    for (const dx of [-half, half]) m.scope("wheelset", () => c.wheelset(xc + dx, r));
    m.scope("frame", () => {
      for (const s of [-1, 1]) {
        // the top chord over both axle boxes, dropping at its ends
        sb("bogie", s, -1.18, 1.18, 0.74, 0.86, 0.96, 1.08);
        for (const g of [-1, 1]) c.sideSweep("bogie", g > 0 ? [[xc + 1.18, 0.74], [xc + 1.36, 0.66], [xc + 1.36, 0.8], [xc + 1.18, 0.86]] : [[xc - 1.36, 0.66], [xc - 1.18, 0.74], [xc - 1.18, 0.86], [xc - 1.36, 0.8]], ...(s > 0 ? [0.97, 1.07] : [-1.07, -0.97]) as [number, number]);
        // the middle of the side frame dropping under the bolster (the Y25's deep centre)
        // as two struts and a lower chord round the Y25's oval window (photo-sggmrss-liben-2011-3.jpg)
        const zf = (s > 0 ? [0.975, 1.065] : [-1.065, -0.975]) as [number, number];
        c.sideSweep("bogie", [[xc - 0.42, 0.45], [xc - 0.28, 0.56], [xc - 0.54, 0.74], [xc - 0.72, 0.74]], ...zf);
        c.sideSweep("bogie", [[xc + 0.28, 0.56], [xc + 0.42, 0.45], [xc + 0.72, 0.74], [xc + 0.54, 0.74]], ...zf);
        sb("bogie", s, -0.42, 0.42, 0.45, 0.56, 0.975, 1.065);
        for (const dx of [-half, half]) {
          // the axle box, its double coil nests either side on top, the Lenoir link outside
          sb("bogie", s, dx - 0.13, dx + 0.13, ay - 0.13, ay + 0.12, 0.84, 1.12);
          for (const d of [-0.11, 0.11]) m.prism("spring", ngon(8, 0.065, 0, xc + dx + d, s * 1.0), ay + 0.12, 0.74);
          const lx = dx - Math.sign(dx) * 0.2;
          sb("bogie", s, lx - 0.025, lx + 0.025, ay - 0.02, 0.74, 1.08, 1.12);
          // the brake block on the wheel tread toward the bogie centre, its hanger
          const xb = dx - Math.sign(dx) * (r + 0.035);
          sb("underframe", s, xb - 0.035, xb + 0.035, ay - 0.16, ay + 0.16, 0.68, 0.79);
          sb("underframe", s, xb - 0.02, xb + 0.02, ay + 0.16, 0.74, 0.72, 0.76);
        }
        // the side bearer on the bolster
        sb("bogie", s, -0.12, 0.12, 0.74, 0.8, 0.78, 0.92);
      }
      // the bolster across, the brake beams between the wheelsets, the brake lever
      c.box("bogie", xc - 0.2, xc + 0.2, 0.5, 0.74, -0.975, 0.975);
      for (const dx of [-half, half]) {
        const xb = dx - Math.sign(dx) * (r + 0.035);
        c.box("underframe", xc + xb - 0.03, xc + xb + 0.03, ay - 0.04, ay + 0.04, -0.68, 0.68);
      }
      c.box("underframe", xc - 0.38, xc + 0.38, ay + 0.02, ay + 0.06, 0.1, 0.16);
    });
  }, sections ? { sections } : {});
}

// --- containers -------------------------------------------------------------------------------

/**
 * An ISO box on the spigots from model x x0 to x1, bottom at y0: corrugated sides between
 * top and bottom rails, corner posts and castings, ribbed front end, the door end's four
 * locking bars at the +x end when `doors` is +1 (or -x when -1).
 */
function container(m: MeshBuilder, mat: string, x0: number, x1: number, y0: number, doors: number): void {
  const half = 2.438 / 2;
  const y1 = y0 + 2.591;
  m.scope("box", () => block(m, mat, x0 + 0.005, x1 - 0.005, y0 + 0.005, y1 - 0.005, -half + 0.04, half - 0.04));
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const z: [number, number] = s > 0 ? [half - 0.045, half] : [-half, -half + 0.045];
      block(m, mat, x0, x1, y0, y0 + 0.12, ...z);
      block(m, mat, x0, x1, y1 - 0.1, y1, ...z);
      for (const [a, b] of [[x0, x0 + 0.15], [x1 - 0.15, x1]] as Array<[number, number]>) block(m, mat, a, b, y0, y1, ...(s > 0 ? [half - 0.15, half + 0.004] : [-half - 0.004, -half + 0.15]) as [number, number]);
      for (const x of [x0 - 0.004, x1 - 0.174]) block(m, "loadDark", x, x + 0.178, y0 - 0.006, y0 + 0.118, ...(s > 0 ? [half - 0.16, half + 0.006] : [-half - 0.006, -half + 0.16]) as [number, number]);
    }
  });
  m.scope("side ribs", () => {
    const n = Math.round((x1 - x0 - 0.4) / 0.28);
    const pitch = (x1 - x0 - 0.4) / n;
    for (const s of [-1, 1])
      for (let k = 0; k < n; k++) {
        const x = x0 + 0.2 + (k + 0.5) * pitch;
        block(m, mat, x - 0.055, x + 0.055, y0 + 0.12, y1 - 0.1, ...(s > 0 ? [half - 0.05, half - 0.012] : [-half + 0.012, -half + 0.05]) as [number, number]);
      }
  });
  const [front, back] = doors > 0 ? [x0, x1] : [x1, x0];
  const out = doors > 0 ? 1 : -1;
  m.scope("front end", () => {
    for (let k = 0; k < 6; k++) {
      const z = -half + 0.27 + k * ((2 * half - 0.54) / 5);
      const [a, b] = [front - out * 0.012, front + out * 0.01].sort((p, q) => p - q) as [number, number];
      block(m, mat, a, b, y0 + 0.15, y1 - 0.12, z - 0.07, z + 0.07);
    }
  });
  m.scope("doors", () => {
    const [a, b] = [back + out * 0.004, back + out * 0.012].sort((p, q) => p - q) as [number, number];
    block(m, "loadDark", a, b, y0 + 0.15, y1 - 0.12, -0.01, 0.01);
    for (const z of [-0.82, -0.42, 0.42, 0.82]) {
      const [c0, c1] = [back + out * 0.012, back + out * 0.05].sort((p, q) => p - q) as [number, number];
      block(m, "loadSteel", c0, c1, y0 + 0.16, y1 - 0.13, z - 0.02, z + 0.02);
      const [h0, h1] = [back + out * 0.05, back + out * 0.08].sort((p, q) => p - q) as [number, number];
      block(m, "loadSteel", h0, h1, y0 + 1.0, y0 + 1.07, z - 0.02, z + 0.16);
    }
  });
}

/** A box's owner code and size-type code on both sides, near its door end. */
function boxCodes(c: Wagon, x0: number, x1: number, y0: number, doors: number, owner: string, type: string): void {
  const half = 2.438 / 2;
  const back = doors > 0 ? x1 : x0;
  for (const s of [-1, 1]) {
    const x = back - doors * 1.3;
    c.letters(s, half + 0.008, x, [{ text: owner, y: y0 + 2.2, h: 0.13 }, { text: type, y: y0 + 1.98, h: 0.11 }]);
  }
}

// --- the wagon --------------------------------------------------------------------------------

const DECK_Y = SGGMRSS.deck + 0.005;

/** The Metrans Sggmrss 90': two units on three Y25 bogies, the articulation over the middle (Jacobs) bogie. */
export function metransSggmrss(): MeshBuilder {
  const c = new Wagon(PALETTE, 0);
  const m = c.m;
  const unit = (u: Unit, front: boolean) => {
    m.scope("frame", () => {
      sideBeams(u);
      frameCross(u);
      spigots(u);
    });
    m.scope(front ? "front end" : "rear end", () => headstock(u));
    brakeGear(u, front);
    m.scope("articulation", () => articulationHandles(u));
    markings(u);
    m.scope("outer bogie", () => y25(c, u.x(SGGMRSS.pivots)));
  };
  articulate({ m }, [
    {
      x0: INNER, x1: HEAD,
      draw: () => m.scope("front unit", () => {
        const u = new Unit(c, 1);
        unit(u, true);
        m.scope("articulation", () => {
          // the articulation's housing on the Jacobs bogie's centre bowl, and the step hung under it
          block(m, "frameDark", -0.3, INNER, HINGE_Y, 0.9, -0.36, 0.36);
          for (const s of [1, -1]) {
            const z = (a: number, b: number) => (s > 0 ? [a, b] : [-b, -a]) as [number, number];
            for (const x of [-0.3, 0.3]) block(m, "frameDark", x - 0.02, x + 0.02, 0.44, 0.92, ...z(1.33, 1.37));
            block(m, "frameDark", -0.32, 0.32, 0.44, 0.47, ...z(1.16, 1.4));
            block(m, "frameDark", -0.32, 0.32, 0.68, 0.71, ...z(1.16, 1.4));
          }
        });
        m.scope("jacobs bogie", () => y25(c, 0, [0, 1]));
        // the load: a 40 ft box on the 40 ft spigots, one unit stepped in two - the box, then its codes
        loadPart(m, CONTAINER_COMMODITIES, [LOAD_CENTRE, DECK_Y, 0], (step) => m.scope("container", () => {
          const [x0, x1] = [LOAD_CENTRE - FT40 / 2, LOAD_CENTRE + FT40 / 2];
          step(0, () => container(m, "loadBoxRed", x0, x1, DECK_Y, 1));
          step(1, () => m.scope("codes", () => boxCodes(c, x0, x1, DECK_Y, 1, "RIFU 400123 0", "42G1")));
        }), { steps: 2 });
      }),
    },
    {
      x0: -HEAD, x1: -INNER,
      draw: () => m.scope("rear unit", () => {
        const u = new Unit(c, -1);
        unit(u, false);
        // the load: two 20 ft boxes on the 20 ft spigots, the outer one first
        loadPart(m, CONTAINER_COMMODITIES, [-LOAD_CENTRE, DECK_Y, 0], (step) => m.scope("containers", () => {
          const outer: [number, number] = [-(LOAD_CENTRE + 0.038 + FT20), -(LOAD_CENTRE + 0.038)];
          const inner: [number, number] = [-(LOAD_CENTRE - 0.038), -(LOAD_CENTRE - 0.038 - FT20)];
          step(0, () => m.scope("outer box", () => { container(m, "loadBoxBlue", outer[0], outer[1], DECK_Y, -1); boxCodes(c, outer[0], outer[1], DECK_Y, -1, "RIFU 200456 1", "22G1"); }));
          step(1, () => m.scope("inner box", () => { container(m, "loadBoxGreen", inner[0], inner[1], DECK_Y, 1); boxCodes(c, inner[0], inner[1], DECK_Y, 1, "RIFU 200789 4", "22G1"); }));
        }), { steps: 2 });
      }),
    },
  ], HINGE_Y, { profile: JOINT_PROFILE, folds: 1, depth: 0.004 }, MAX_BEND_DEG, [0]);
  return m;
}

/** The articulation's cover over the gap between the units (the joint the game re-draws as they bend): a low box (z, y). */
const JOINT_PROFILE: Array<[number, number]> = [[-0.3, 0.92], [0.3, 0.92], [0.3, 1.06], [-0.3, 1.06]];
const MAX_BEND_DEG = 12;

// --- the distant model ------------------------------------------------------------------------

/** From afar: per unit the side beams with the fishbelly, the headstock and buffers, its outer bogie; the Jacobs bogie; the boxes. */
export function metransSggmrssLod(): MeshBuilder {
  const rbox = (m: MeshBuilder, mat: string, xa: number, xb: number, half: number, y0: number, y1: number) => lodRoofBox(m, mat, Math.min(xa, xb), Math.max(xa, xb), half, half, y0, y1);
  const unitParts = (section: number, e: number): LodPart[] => {
    const X = (d: number) => e * d;
    const sec = { section };
    const quad = (pts: Array<[number, number]>) => pts.map(([d, y]) => [X(d), y] as [number, number]);
    return [
      { ...sec, draw: (m) => m.scope("frame", () => {
        // the frame over the bogies as one deck (no bottom: seen from above and the side), the fishbelly plates below it
        rbox(m, "frame", X(INNER), X(BEAM_IN), FLANGE_OUT, 0.9, BEAM_TOP);
        for (const s of [-1, 1]) lodSideBox(m, "frame", quad(BELLY.slice(1, 5)), s > 0 ? WEB_IN : -WEB_OUT, s > 0 ? WEB_OUT : -WEB_IN, false);
      }) },
      { ...sec, draw: (m) => m.scope("headstock", () => rbox(m, "frame", X(BEAM_IN), X(HEAD), 1.38, 0.82, 1.2)) },
      { ...sec, draw: (m) => m.scope("running gear", () => lodBogie(m, X(SGGMRSS.pivots), 1.36, 0.86, 1.08)) },
    ];
  };
  const box = (x0: number, x1: number, mat: string): LodPart["draw"] => (m) => rbox(m, mat, x0, x1, 1.219, DECK_Y, DECK_Y + 2.591);
  return fitLod({
    palette: PALETTE,
    shells: [],
    parts: [
      ...unitParts(0, 1),
      { section: 0, draw: (m) => m.scope("running gear", () => lodBogie(m, 0, 1.36, 0.86, 1.08)) },
      loadLodPart(CONTAINER_COMMODITIES, DECK_Y, { section: 0, draw: box(LOAD_CENTRE - FT40 / 2, LOAD_CENTRE + FT40 / 2, "loadBoxRed") }),
      ...unitParts(1, -1),
      loadLodPart(CONTAINER_COMMODITIES, DECK_Y, { section: 1, draw: (m) => {
        box(-(LOAD_CENTRE + 0.038 + FT20), -(LOAD_CENTRE + 0.038), "loadBoxBlue")(m);
        box(-(LOAD_CENTRE - 0.038), -(LOAD_CENTRE - 0.038 - FT20), "loadBoxGreen")(m);
      } }),
    ],
    sections: {
      pivots: [[0, 0, 0], [0, HINGE_Y, 0]],
      joints: [{ sections: [0, 1], front: INNER, rear: -INNER, profile: JOINT_PROFILE }],
      maxBendDeg: MAX_BEND_DEG,
    },
  }, 200);
}

// --- the design -------------------------------------------------------------------------------

/** Tare 29.5 t (Tatravagonka), 120 km/h empty (100 km/h at 22.5 t axle load); the boxes' tonnes add in the game. */
const GAME: GameProperties = { weight: 29.5, power: 0, maxspeed: 120, accel: null };

export const METRANS_SGGMRSS: ProceduralDesign = {
  id: "proc-vehicle-metrans-sggmrss",
  title: "Metrans Sggmrss 90'",
  build: metransSggmrss,
  buildLod: metransSggmrssLod,
  game: GAME,
  catalog: WAGON_CATALOG,
  references: "metrans-sggmrss",
};
