// The CD Cargo Sggmrss 90': an articulated twin container flat wagon by Tatravagonka
// Poprad - two units of 45 ft loading length on three Y25 bogies, the middle one a
// Jacobs bogie under the articulation - with the number of the wagon photographed at
// Praha-Liben in 2011. Measured on photographs of the type (assets/metrans-sggmrss/SOURCES.md) and the builder's figures.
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
import { Wagon } from "./wagonParts.ts";
import { ringWire, sggmrssBogie, Y25_HALF, Y25_WHEELBASE } from "./metransSggmrssBogie.ts";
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
  wheelbase: Y25_WHEELBASE,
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
 * The side beam's lower edge, (d, y) from the articulation out. Measured on
 * photo-sggmrss-liben-2011-1.jpg with a 1-D projective fit over the six axles (residuals under
 * 0.08 m, which confirms the published 12.025 m pivots and the frame's ends at 14.15-14.26 m):
 * an arch over the Jacobs bogie curving down from 1.1 m to the 0.32 m deep belly at 3.8 m, and
 * from 8.6 m up again to the arch over the outer bogie at 11.3 m; the beam deepens at the headstock.
 */
const BELLY: Array<[number, number]> = [
  [INNER, 0.9], [1.1, 0.9], [1.5, 0.875], [1.9, 0.795], [2.3, 0.68], [2.7, 0.545], [3.1, 0.42], [3.45, 0.345], [3.8, 0.32],
  [8.6, 0.32], [8.95, 0.355], [9.3, 0.455], [9.7, 0.61], [10.1, 0.745], [10.5, 0.84], [10.9, 0.885], [11.3, 0.9],
  [13.5, 0.9], [13.75, 0.81], [BEAM_IN, 0.79],
];
/** The centre of the unit's published loading length, 0.355..14.175 m: where a 45 ft box stands. */
const LOAD_CENTRE = (0.355 + 14.175) / 2;
/** The centre of a 20 ft pair: the photographed pairs stand 1.57-1.62 to 13.76-13.81 m out, 0.43 m off the loading length's middle. */
const PAIR_CENTRE = 7.695;
/** ISO lengths, m. */
const FT20 = 6.058;
const FT40 = 12.192;
const FT45 = 13.716;
/** A 45 ft box is 9 ft 6 in high and stands on castings at the 40 ft positions. */
const HIGH_CUBE = 2.896;
/** The upright yellow spigots for a 45 ft box's 40 ft castings (photo 3: 1.19 and 1.22 m from the articulation). */
const UPRIGHT = [LOAD_CENTRE - FT40 / 2 + 0.09, LOAD_CENTRE + FT40 / 2 - 0.09];
/** The folding spigots at the corners of the 20 ft pair and its middle, and the 30 ft ones. */
const FOLDING = [PAIR_CENTRE - FT40 / 2 + 0.09, 4.62, PAIR_CENTRE - 0.14, PAIR_CENTRE + 0.14, 10.75, 12.72, PAIR_CENTRE + FT40 / 2 - 0.09];
/** The folded box ribs on the web, their centres: photo 1 shows pairs of edges at 3.72/3.99, 6.85/7.09 and 7.74/8.00 m. */
const RIBS = [3.87, 6.99, 7.9];
/** The cross members. */
const CROSS = [1.3, 2.6, 3.87, 4.85, 6.99, 7.9, 9.3, 10.6, 12.72, 13.5];

/**
 * The running number of the wagon photographed at Praha-Liben in 2011 (photo-sggmrss-liben-2011-1
 * and -2.jpg), whose keeper is CD Cargo: no photograph of a Sggmrss with Metrans as its keeper was found.
 */
export const SGGMRSS_NUMBER = "31 54 4961 092-4";
/** The line under it, as photographed (C with a caron). */
export const SGGMRSS_KEEPER = "RIV CZ-\u010CDC Sggmrss";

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
  // the brown red of the photographed wagon
  frame: { color: "#7b4743", roughness: 0.75 },
  frameDark: { color: "#4b2b28", roughness: 0.8 },
  bellows: { color: "#3d2523", roughness: 0.8 },
  spigot: { color: "#d8a51e", roughness: 0.55 },
  pipe: { color: "#2e2f31", roughness: 0.7 },
  hose: { color: "#1b1b1c", roughness: 0.9 },
  handrail: { color: "#d6b04a", roughness: 0.5 },
  handwheel: { color: "#a8392f", roughness: 0.6 },
  sack: { color: "#dfe3ea", roughness: 0.7 },
  buffer: { color: "#3a3838", roughness: 0.6 },
  bufferHead: { color: "#6b6664", roughness: 0.55 },
  // the bogies a brown grey, their edges and covers lit, the springs bare (photo-sggmrss-liben-2011-3.jpg)
  bogie: { color: "#655d5a", roughness: 0.85 },
  bogieEdge: { color: "#7b726f", roughness: 0.8 },
  axlebox: { color: "#8a817e", roughness: 0.75 },
  spring: { color: "#9a918d", roughness: 0.6 },
  springDark: { color: "#211e1d", roughness: 0.9 },
  shoe: { color: "#8b8583", roughness: 0.7 },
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

/** The side beam's lower edge at d. */
function lowerEdge(d: number): number {
  for (let i = 1; i < BELLY.length; i++) {
    const [d0, y0] = BELLY[i - 1]!, [d1, y1] = BELLY[i]!;
    if (d <= d1) return y0 + ((y1 - y0) * (d - d0)) / (d1 - d0);
  }
  return BELLY[BELLY.length - 1]![1];
}

/** The side beams, both sides: the web with its curved lower edge, the flanges and the folded ribs. */
function sideBeams(u: Unit): void {
  const top = BELLY.map(([d]): [number, number] => [d, BEAM_TOP - 0.04]);
  const flange = BELLY.map(([d, y]): [number, number] => [d, y + 0.03]);
  for (const s of [1, -1])
    u.m.scope(sideName(u.side(s)), () => {
      u.m.scope("web", () => u.plate("frame", s, BELLY, top, WEB_IN, WEB_OUT));
      u.m.scope("bottom flange", () => u.plate("frame", s, BELLY, flange, WEB_OUT, FLANGE_OUT - 0.01));
      u.m.scope("top flange", () => u.sideBox("frame", s, INNER, BEAM_IN, BEAM_TOP - 0.04, BEAM_TOP, 1.04, FLANGE_OUT));
      u.m.scope("ribs", () => {
        // the folded box ribs over the full depth of the belly, under the spigot stations
        for (const d of RIBS) {
          u.sideBox("frame", s, d - 0.125, d + 0.125, 0.35, BEAM_TOP - 0.04, WEB_OUT, WEB_OUT + 0.035);
          for (const e of [-0.125, 0.125]) u.sideBox("frameDark", s, d + e - 0.014, d + e + 0.014, 0.352, BEAM_TOP - 0.042, WEB_OUT + 0.01, FLANGE_OUT - 0.015);
        }
        u.sideBox("frameDark", s, 7.43, 7.45, 0.352, BEAM_TOP - 0.042, WEB_OUT - 0.01, FLANGE_OUT - 0.02);
        // the thickened web by the articulation, and the short ribs on the shallow beam over the bogies (photo 3)
        u.sideBox("frame", s, 0.44, 0.68, 0.93, BEAM_TOP - 0.04, WEB_OUT, FLANGE_OUT - 0.025);
        for (const d of [1.05, 1.36, 1.72, 11.75, 12.55, 13.0, 13.5, 13.75]) u.sideBox("frame", s, d - 0.012, d + 0.012, lowerEdge(d) + 0.032, BEAM_TOP - 0.04, WEB_OUT, FLANGE_OUT - 0.02);
      });
    });
}

/** The cross members, the articulation end, the bolster over the outer bogie and the centre sill to the headstock. */
function frameCross(u: Unit): void {
  u.m.scope("cross members", () => {
    for (const d of CROSS) {
      // clear of the bogies' wheels: over a wheel the member stands higher; in the belly it is deep
      const overWheel = [-1, 1].some((k) => Math.abs(d - (SGGMRSS.pivots + (k * SGGMRSS.wheelbase) / 2)) < 0.6) || d < 1.5;
      const y0 = overWheel ? 0.96 : lowerEdge(d) < 0.5 ? 0.56 : 0.87;
      u.box("frameDark", d - 0.07, d + 0.07, y0, BEAM_TOP - 0.045, -WEB_IN + 0.005, WEB_IN - 0.005);
    }
  });
  u.m.scope("articulation end", () => {
    u.box("frame", 0.36, 0.72, 0.9, 1.04, -WEB_IN + 0.004, WEB_IN - 0.004);
    // the deck plate beside the joint, its opening rounded out toward the side beams (photos 3 and 4)
    for (const s of [1, -1]) {
      const edge: Array<[number, number]> = [[INNER + 0.01, 0.52], [0.72, 0.52], [0.95, 0.62], [1.15, 0.78], [1.4, 0.95], [1.75, 1.03]];
      for (let i = 1; i < edge.length; i++) {
        const [d0, z0] = edge[i - 1]!, [d1, z1] = edge[i]!;
        const quad: Ring = [[u.x(d0), u.z(s * z0)], [u.x(d1), u.z(s * z1)], [u.x(d1), u.z(s * 1.045)], [u.x(d0), u.z(s * 1.045)]];
        // on the unit's other side the quad runs the other way round
        const ring: Ring = s < 0 ? quad : [quad[3]!, quad[2]!, quad[1]!, quad[0]!];
        u.m.prism("frame", ring, 1.045, BEAM_TOP - 0.006);
        u.m.cap("frameDark", ring, 1.045, false);
      }
    }
  });
  u.m.scope("bolster", () => u.box("frame", SGGMRSS.pivots - 0.28, SGGMRSS.pivots + 0.28, 0.88, BEAM_TOP - 0.04, -WEB_IN, WEB_IN));
  u.m.scope("centre sill", () => u.box("frame", 10.6, BEAM_IN, 0.88, BEAM_TOP - 0.05, -0.22, 0.22));
}

/** The container spigots: upright yellow ones for a 45 ft box, folding ones on hinge bars, their flaps hanging over the web. */
function spigots(u: Unit): void {
  u.m.scope("spigots", () => {
    for (const s of [1, -1]) {
      for (const d of UPRIGHT) {
        u.sideBox("frame", s, d - 0.17, d + 0.17, BEAM_TOP, 1.125, 1.0, 1.28);
        // a yellow wedge with a bored lug standing on the pad
        u.m.loft("spigot", ngon(4, 0.085, Math.PI / 4, u.x(d), u.z(s * 1.13)), 1.125, ngon(4, 0.04, Math.PI / 4, u.x(d), u.z(s * 1.13)), 1.235);
      }
      for (const d of FOLDING) {
        u.sideBox("frame", s, d - 0.11, d + 0.11, BEAM_TOP, 1.14, 1.0, 1.26);
        // the hinge bar along the flange's edge and the folded flap hanging from it
        u.tubeX("frame", d - 0.19, d + 0.19, s * (FLANGE_OUT + 0.012), 1.105, 0.026, 6);
        const flap: Ring = [[u.x(d) - 0.1, 0.985], [u.x(d) + 0.1, 0.985], [u.x(d) + 0.055, 1.09], [u.x(d) - 0.055, 1.09]];
        const [a, b] = [u.z(s * (FLANGE_OUT + 0.004)), u.z(s * (FLANGE_OUT + 0.034))].sort((p, q) => p - q) as [number, number];
        u.m.sweep("frameDark", "z", flap, a, flap, b);
      }
    }
  });
}

/** The headstock with its base plates and buffers, screw coupling, brake hoses, shunter's steps and handrails. */
function headstock(u: Unit): void {
  const c = u.c, m = u.m;
  m.scope("headstock", () => {
    // a deep box closed by the buffer plate, cheeks running back into the side beams
    u.box("frame", BEAM_IN, BEAM - 0.03, 0.78, BEAM_TOP + 0.01, -1.33, 1.33);
    u.box("frame", BEAM - 0.03, BEAM, 0.74, BEAM_TOP + 0.02, -1.38, 1.38);
    for (const s of [1, -1]) {
      u.sideBox("frame", s, BEAM, BEAM + 0.035, BUFFER_Y - 0.21, BUFFER_Y + 0.15, 0.68, 1.07);
      for (const dz of [-0.15, 0.15]) for (const y of [BUFFER_Y - 0.165, BUFFER_Y + 0.105])
        u.sideBox("buffer", s, BEAM + 0.035, BEAM + 0.055, y - 0.022, y + 0.022, 0.875 + dz - 0.022, 0.875 + dz + 0.022);
      // the stiffeners between the buffer plate and the draw gear
      u.sideBox("frameDark", s, BEAM - 0.006, BEAM + 0.05, 0.78, BEAM_TOP, 0.3, 0.33);
    }
    u.box("frameDark", BEAM - 0.006, BEAM + 0.04, BUFFER_Y - 0.2, BUFFER_Y + 0.055, -0.2, 0.2);
  });
  m.scope("buffers", () => {
    for (const s of [1, -1]) m.scope(s > 0 ? "buffer 1" : "buffer 2", () => {
      const z = s * 0.875;
      // the thick crash buffer: base, collar, plunger and its wide flattened head
      u.tubeX("buffer", BEAM + 0.035, HEAD - 0.3, z, BUFFER_Y, 0.15, 14);
      u.tubeX("buffer", HEAD - 0.3, HEAD - 0.25, z, BUFFER_Y, 0.18, 14);
      u.tubeX("buffer", HEAD - 0.25, HEAD - 0.045, z, BUFFER_Y, 0.125, 12);
      const head: Ring = [];
      for (let k = 0; k < 16; k++) {
        const a = ((k + 0.5) / 16) * Math.PI * 2;
        head.push([u.z(z) + Math.max(-0.225, Math.min(0.225, 0.26 * Math.cos(a))), BUFFER_Y + Math.max(-0.17, Math.min(0.17, 0.21 * Math.sin(a)))]);
      }
      const [a, b] = [u.x(HEAD - 0.045), u.x(HEAD)].sort((p, q) => p - q) as [number, number];
      m.sweep("bufferHead", "x", head, a, head, b);
    });
  });
  m.scope("coupling", () => c.coupling(u.e, u.x(HEAD - 0.06), u.x(BEAM), BUFFER_Y));
  m.scope("brake hoses", () => {
    for (const z of [-0.5, -0.36, 0.36, 0.5]) {
      u.box("pipe", BEAM, BEAM + 0.1, 0.8, 0.86, z - 0.035, z + 0.035);
      const p = (d: number, y: number): Vec3 => [u.x(d), y, u.z(z)];
      m.rod("hose", p(BEAM + 0.08, 0.82), p(BEAM + 0.17, 0.64), 0.024, 6, false);
      m.rod("hose", p(BEAM + 0.17, 0.645), p(BEAM + 0.15, 0.47), 0.024, 6);
    }
  });
  for (const s of [1, -1])
    m.scope(`${sideName(u.side(s))} step`, () => {
      // the wide step board with its yellow edge on a post under the headstock's corner (photo 2, photo 601)
      u.sideBox("frameDark", s, BEAM - 0.095, BEAM - 0.037, 0.34, 0.8, 1.22, 1.3);
      u.sideBox("frameDark", s, BEAM - 0.1, BEAM + 0.2, 0.3, 0.34, 1.02, 1.38);
      u.sideBox("handrail", s, BEAM + 0.2, BEAM + 0.215, 0.295, 0.345, 1.02, 1.38);
      // the shunter's handle under the buffer, and the bent rail above it on the headstock
      const p = (d: number, y: number, z: number): Vec3 => [u.x(d), y, u.z(s * z)];
      const bent = (pts: Vec3[], mat: string) => { for (let i = 1; i < pts.length; i++) m.rod(mat, pts[i - 1]!, pts[i]!, 0.016, 6); };
      bent([p(BEAM - 0.01, 0.8, 0.72), p(BEAM + 0.2, 0.7, 0.76), p(BEAM + 0.2, 0.7, 1.16), p(BEAM - 0.01, 0.8, 1.2)], "handrail");
      bent([p(BEAM - 0.015, 1.11, 0.66), p(BEAM + 0.16, 1.27, 0.72), p(BEAM + 0.16, 1.27, 1.16), p(BEAM - 0.015, 1.11, 1.22)], "handrail");
      // the tail-lamp bracket on the headstock's corner
      u.sideBox("frameDark", s, BEAM, BEAM + 0.05, 0.98, 1.16, 1.28, 1.35);
    });
}

/** The brake gear under the frame: reservoirs, cylinder, distributor, pipe and rods; the handwheels on the front unit. */
function brakeGear(u: Unit, handbrake: boolean): void {
  const m = u.m;
  m.scope("brake gear", () => {
    m.scope("reservoirs", () => {
      u.tubeX("pipe", 5.1, 6.3, -0.55, 0.5, 0.22, 12);
      u.tubeX("pipe", 8.2, 8.9, 0.5, 0.5, 0.18, 12);
      for (const d of [5.35, 6.05]) u.box("frameDark", d - 0.03, d + 0.03, 0.68, BEAM_TOP - 0.058, -0.6, -0.5);
      for (const d of [8.35, 8.75]) u.box("frameDark", d - 0.03, d + 0.03, 0.64, BEAM_TOP - 0.058, 0.45, 0.55);
    });
    m.scope("cylinder", () => {
      u.tubeX("pipe", 5.75, 6.35, 0.45, 0.52, 0.17, 12);
      u.box("frameDark", 5.7, 6.4, 0.66, BEAM_TOP - 0.062, 0.36, 0.54);
    });
    m.scope("distributor", () => u.box("pipe", 7.2, 7.6, 0.58, 0.86, -0.25, 0.1));
    m.scope("rods", () => {
      // the pull rods from the cylinder's lever toward both bogies
      u.box("frameDark", 1.9, 5.75, 0.5, 0.54, 0.43, 0.47);
      u.box("frameDark", 6.35, 8.2, 0.5, 0.54, 0.43, 0.47);
      u.box("frameDark", 8.9, 10.3, 0.5, 0.54, 0.43, 0.47);
    });
    // the centre beam between the two bogies' ends of the belly, seen under the frame
    m.scope("centre beam", () => u.box("frameDark", 3.9, 9.3, 0.84, 1.03, -0.16, 0.16));
    m.scope("brake pipe", () => u.box("pipe", 0.72, BEAM_IN, 0.97, 1.01, 0.88, 0.92));
    if (handbrake)
      for (const s of [1, -1])
        m.scope(`${sideName(u.side(s))} parking brake`, () => {
          // the red three-spoke handwheel on the web, 3.42 m from the articulation (photos 1 and 2)
          const d = 3.3, y = 0.74, R = 0.27, z = u.z(s * 1.355);
          const at = (k: number, r: number): Vec3 => [u.x(d) + r * Math.cos((k / 24) * Math.PI * 2), y + r * Math.sin((k / 24) * Math.PI * 2), z];
          ringWire(m, "handwheel", [u.x(d), y, z], R, 0.02);
          for (const k of [3, 11, 19]) m.rod("handwheel", at(k, 0.02), at(k, R), 0.016, 5);
          const hub = ngon(8, 0.05, 0, u.x(d), y);
          const [a, b] = [u.z(s * WEB_OUT), u.z(s * 1.38)].sort((p, q) => p - q) as [number, number];
          m.sweep("frameDark", "z", hub, a, hub, b);
        });
  });
}

/** The articulation end's yellow hoops over the Jacobs bogie. */
function articulationHandles(u: Unit, d: number): void {
  for (const s of [1, -1])
    u.m.scope(`${sideName(u.side(s))} handle`, () => {
      const p = (y: number, z: number): Vec3 => [u.x(d), y, u.z(s * z)];
      const pts = [p(0.97, FLANGE_OUT - 0.07), p(0.9, 1.4), p(1.14, 1.4), p(1.19, 1.34), p(1.085, FLANGE_OUT - 0.02)];
      for (let i = 1; i < pts.length; i++) u.m.rod("handrail", pts[i - 1]!, pts[i]!, 0.018, 6);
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

/**
 * The markings as photographed (photos 1 and 2): on the unit's number side the number and keeper, the
 * label holder, the load table and the tare; on its other side the data boxes; on both the towing
 * hook with its yellow and black field and the curve radius. CD Cargo's trade mark is left out.
 */
function markings(u: Unit): void {
  const face = WEB_OUT + 0.004;
  for (const s of [1, -1])
    u.m.scope(`${sideName(u.side(s))} markings`, () => {
      const sm = u.side(s);
      const text = (d: number, lines: Array<{ text: string; y: number; h: number }>) => u.c.letters(sm, face + 0.0005, u.x(d), lines);
      if (s < 0) {
        u.m.scope("running number", () => text(9.38, [{ text: SGGMRSS_NUMBER, y: 0.945, h: 0.092 }, { text: SGGMRSS_KEEPER, y: 0.82, h: 0.092 }]));
        u.m.scope("label holder", () => u.sideBox("sack", s, 8.62, 8.9, 0.5, 0.74, WEB_OUT, WEB_OUT + 0.012));
        u.m.scope("data panels", () => {
          outline(u, s, face, 4.85, 5.62, 0.44, 0.74, 3);
          for (const d of [5.04, 5.24, 5.43]) outline(u, s, face, d, d + 0.012, 0.452, 0.728);
          outline(u, s, face, 8.12, 8.5, 0.4, 0.56, 1);
          outline(u, s, face, 6.0, 6.3, 0.72, 0.85);
          text(6.15, [{ text: "20.7T", y: 0.755, h: 0.055 }]);
          text(5.6, [{ text: "A 29.59 M", y: 0.92, h: 0.055 }]);
        });
      } else {
        u.m.scope("data panels", () => {
          outline(u, s, face, 9.35, 9.62, 0.62, 0.95, 3);
          outline(u, s, face, 8.3, 8.75, 0.5, 0.72, 2);
          text(5.8, [{ text: "29.59 M", y: 0.92, h: 0.055 }]);
        });
      }
      u.m.scope("curve radius", () => {
        outline(u, s, face, 11.15, 11.5, 0.945, 1.035);
        text(11.325, [{ text: "R 75M", y: 0.965, h: 0.05 }]);
      });
      u.m.scope("towing hook", () => {
        // the yellow rope hook under the top flange and the striped field beside it
        const d = 12.05;
        u.sideBox("spigot", s, d - 0.09, d + 0.09, 0.98, 1.085, FLANGE_OUT, FLANGE_OUT + 0.03);
        u.sideBox("spigot", s, d - 0.035, d + 0.035, 0.89, 0.98, FLANGE_OUT, FLANGE_OUT + 0.03);
        u.sideBox("spigot", s, d - 0.085, d + 0.085, 0.865, 0.9, FLANGE_OUT + 0.005, FLANGE_OUT + 0.05);
        u.sideBox("hose", s, 12.17, 12.5, 0.95, 1.085, FLANGE_OUT, FLANGE_OUT + 0.012);
        const z = sm * (FLANGE_OUT + 0.014);
        for (let k = 0; k < 3; k++) {
          const a = 12.18 + k * 0.105;
          const q: Vec3[] = [[u.x(a), 0.955, z], [u.x(a + 0.05), 0.955, z], [u.x(a + 0.1), 1.08, z], [u.x(a + 0.05), 1.08, z]];
          u.m.facets("spigot", [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [0, 0, sm]);
        }
      });
    });
}

// --- containers -------------------------------------------------------------------------------

/**
 * An ISO box on the spigots from model x x0 to x1, bottom at y0: corrugated sides between
 * top and bottom rails, corner posts and castings, ribbed front end, the door end's four
 * locking bars at the +x end when `doors` is +1 (or -x when -1).
 */
function container(m: MeshBuilder, mat: string, x0: number, x1: number, y0: number, doors: number, height = 2.591): void {
  const half = 2.438 / 2;
  const y1 = y0 + height;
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
  // a box over 40 ft long stands on posts and castings at the 40 ft positions
  if (x1 - x0 > FT40 + 0.1)
    m.scope("inner posts", () => {
      const mid = (x0 + x1) / 2;
      for (const x of [mid - FT40 / 2, mid + FT40 / 2 - 0.178])
        for (const s of [-1, 1]) {
          const [a, b] = s > 0 ? [half - 0.12, half + 0.003] : [-half - 0.003, -half + 0.12];
          block(m, mat, x, x + 0.178, y0 + 0.12, y1 - 0.1, a!, b!);
          const [p, q] = s > 0 ? [half - 0.16, half + 0.006] : [-half - 0.006, -half + 0.16];
          block(m, "loadDark", x - 0.002, x + 0.18, y0 - 0.006, y0 + 0.13, p!, q!);
        }
    });
  // the forklift pockets of a 20 ft box
  if (x1 - x0 < FT20 + 0.1)
    m.scope("fork pockets", () => {
      const mid = (x0 + x1) / 2;
      for (const d of [-1.02, 1.02])
        for (const s of [-1, 1]) {
          const [a, b] = s > 0 ? [half - 0.02, half + 0.003] : [-half - 0.003, -half + 0.02];
          block(m, "loadDark", mid + d - 0.18, mid + d + 0.18, y0 - 0.003, y0 + 0.112, a!, b!);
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
  const top = y0 + (type.startsWith("L") ? HIGH_CUBE : 2.591);
  const half = 2.438 / 2;
  const back = doors > 0 ? x1 : x0;
  for (const s of [-1, 1]) {
    const x = back - doors * 1.3;
    c.letters(s, half + 0.008, x, [{ text: owner, y: top - 0.39, h: 0.13 }, { text: type, y: top - 0.61, h: 0.11 }]);
  }
}

// --- the wagon --------------------------------------------------------------------------------

const DECK_Y = SGGMRSS.deck + 0.005;

/** The CD Cargo Sggmrss 90': two units on three Y25 bogies, the articulation over the middle (Jacobs) bogie. */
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
    m.scope("articulation", () => articulationHandles(u, front ? 0.5 : 0.16));
    markings(u);
    m.scope("outer bogie", () => sggmrssBogie(c, u.x(SGGMRSS.pivots)));
  };
  articulate({ m }, [
    {
      x0: INNER, x1: HEAD,
      draw: () => m.scope("front unit", () => {
        const u = new Unit(c, 1);
        unit(u, true);
        m.scope("articulation", () => {
          // the joint (photo 4): this unit's rounded tongue with its bolt over the other unit's fork
          m.prism("frame", [[0.72, -0.5], [-0.05, -0.34], [-0.27, -0.16], [-0.27, 0.16], [-0.05, 0.34], [0.72, 0.5]], 1.045, 1.088);
          m.prism("frameDark", ngon(12, 0.1, 0, 0, 0), 1.088, 1.094);
          m.prism("buffer", ngon(6, 0.055, 0, 0, 0), 1.094, 1.12);
          for (const s of [1, -1]) {
            const z = (a: number, b: number) => (s > 0 ? [a, b] : [-b, -a]) as [number, number];
            // the side bearings' wear blocks and the chequer-plate walkway lying over the gap
            block(m, "frameDark", 0.4, 0.64, BEAM_TOP - 0.006, 1.125, ...z(0.36, 0.5));
            block(m, "frameDark", -0.27, 0.34, 1.103, 1.116, ...z(0.56, 1.16));
            // the step hung off this unit's end beside the joint, as on the photographed side
            for (const x of [0.0, 0.43]) block(m, "frame", x - 0.02, x + 0.02, 0.4, x > 0.1 ? 1.03 : 0.74, ...z(1.33, 1.37));
            block(m, "frame", 0.41, 0.45, 0.99, 1.03, ...z(WEB_OUT, 1.34));
            for (const y of [0.4, 0.67]) block(m, "frame", -0.02, 0.45, y, y + 0.05, ...z(1.18, 1.38));
          }
        });
        m.scope("jacobs bogie", () => sggmrssBogie(c, 0, [0, 1]));
        // the load: a 45 ft box on the upright spigots, one unit stepped in two - the box, then its codes
        loadPart(m, CONTAINER_COMMODITIES, [LOAD_CENTRE, DECK_Y, 0], (step) => m.scope("container", () => {
          const [x0, x1] = [LOAD_CENTRE - FT45 / 2, LOAD_CENTRE + FT45 / 2];
          step(0, () => container(m, "loadBoxRed", x0, x1, DECK_Y, 1, HIGH_CUBE));
          step(1, () => m.scope("codes", () => boxCodes(c, x0, x1, DECK_Y, 1, "RIFU 450123 0", "L5G1")));
        }), { steps: 2 });
      }),
    },
    {
      x0: -HEAD, x1: -INNER,
      draw: () => m.scope("rear unit", () => {
        const u = new Unit(c, -1);
        unit(u, false);
        // the load: two 20 ft boxes on the 20 ft spigots, the outer one first
        loadPart(m, CONTAINER_COMMODITIES, [-PAIR_CENTRE, DECK_Y, 0], (step) => m.scope("containers", () => {
          const outer: [number, number] = [-(PAIR_CENTRE + 0.038 + FT20), -(PAIR_CENTRE + 0.038)];
          const inner: [number, number] = [-(PAIR_CENTRE - 0.038), -(PAIR_CENTRE - 0.038 - FT20)];
          step(0, () => m.scope("outer box", () => { container(m, "loadBoxBlue", outer[0], outer[1], DECK_Y, -1); boxCodes(c, outer[0], outer[1], DECK_Y, -1, "RIFU 200456 1", "22G1"); }));
          step(1, () => m.scope("inner box", () => { container(m, "loadBoxGreen", inner[0], inner[1], DECK_Y, 1); boxCodes(c, inner[0], inner[1], DECK_Y, 1, "RIFU 200789 4", "22G1"); }));
        }), { steps: 2 });
      }),
    },
  ], HINGE_Y, { profile: JOINT_PROFILE, folds: 1, depth: 0.004 }, MAX_BEND_DEG, [0]);
  return m;
}

/** The articulation's cover over the gap between the units (the joint the game re-draws as they bend): a low box (z, y). */
const JOINT_PROFILE: Array<[number, number]> = [[-0.34, 0.9], [0.34, 0.9], [0.34, 1.035], [-0.34, 1.035]];
const MAX_BEND_DEG = 12;

// --- the distant model ------------------------------------------------------------------------

/** The belly from afar: its curves as a convex plate. */
const LOD_BELLY: Array<[number, number]> = [[1.9, 0.9], [3.5, 0.32], [8.7, 0.32], [10.3, 0.9]];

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
        for (const s of [-1, 1]) lodSideBox(m, "frame", quad(LOD_BELLY), s > 0 ? WEB_IN : -WEB_OUT, s > 0 ? WEB_OUT : -WEB_IN, false);
      }) },
      { ...sec, draw: (m) => m.scope("headstock", () => rbox(m, "frame", X(BEAM_IN), X(HEAD), 1.38, 0.82, 1.2)) },
      { ...sec, draw: (m) => m.scope("running gear", () => lodBogie(m, X(SGGMRSS.pivots), Y25_HALF, 0.86, 1.1)) },
    ];
  };
  const box = (x0: number, x1: number, mat: string, height = 2.591): LodPart["draw"] => (m) => rbox(m, mat, x0, x1, 1.219, DECK_Y, DECK_Y + height);
  return fitLod({
    palette: PALETTE,
    shells: [],
    parts: [
      ...unitParts(0, 1),
      { section: 0, draw: (m) => m.scope("running gear", () => lodBogie(m, 0, Y25_HALF, 0.86, 1.1)) },
      loadLodPart(CONTAINER_COMMODITIES, DECK_Y, { section: 0, draw: box(LOAD_CENTRE - FT45 / 2, LOAD_CENTRE + FT45 / 2, "loadBoxRed", HIGH_CUBE) }),
      ...unitParts(1, -1),
      loadLodPart(CONTAINER_COMMODITIES, DECK_Y, { section: 1, draw: (m) => {
        box(-(PAIR_CENTRE + 0.038 + FT20), -(PAIR_CENTRE + 0.038), "loadBoxBlue")(m);
        box(-(PAIR_CENTRE - 0.038), -(PAIR_CENTRE - 0.038 - FT20), "loadBoxGreen")(m);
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
  title: "CD Cargo Sggmrss 90'",
  build: metransSggmrss,
  buildLod: metransSggmrssLod,
  game: GAME,
  catalog: WAGON_CATALOG,
  references: "metrans-sggmrss",
};
