// CD Cargo's Eanos high-sided open wagon (UIC 5377, Tatravagonka Poprad, 1999), the
// four-axle open wagon of today's CD Cargo coal and timber trains, measured from the
// photographs in assets/cd-cargo-eanos/ (SOURCES.md) and the published figures: 15.74 m over
// the buffers, bogie pivots 10.70 m apart (painted "10.70m" on the wagon), loading length
// 14.49 m, loading width 2.72 m, side height 2.10 m, floor 1.24 m and top 3.34 m over the
// rail, two 1.80 m by 1.80 m double doors a side, Y25 bogies with 920 mm wheels.
//
// The side (laid out in u, along the side as seen from outside it, left to right, so the
// two sides are alike turned end for end - the doors diagonally opposite, as on the real
// wagon): the left end bay, the first door, a narrow bay, five hat-section stanchions 1.35 m
// apart, the second door and the wide right end bay; the box-section top chord over them,
// the sill along the foot, lashing rings, the yellow hand brake wheel under the sill and the
// yellow grab handle at the right-hand corner. The ends: plated walls with two vertical
// stanchions, a horizontal rib and the corner posts. The underframe: the centre sill, the
// body bolsters, cross bearers, the brake cylinder, the reservoir and the brake rigging.
//
// CD Cargo's red-brown with white lettering: the number block "31 RIV / 54 CZ-CDC / 5377
// 100-0 / Eanos" in the left end bay, the load grid above it, the "CD Cargo" logo the
// repainted wagons carry, the "UIC St." patch and the bogie pitch "10.70m".
//
// Its loads (docs/models/loads.md): a heap each of coal, iron ore, grain, stone and sand,
// and sixteen bundles of logs laid across it, a bundle a step.
//
// Metres, +X forward, +Y up, +Z right; the wagon centred on x = 0 between its buffer heads.
// See docs/models/cd-cargo-eanos.md.

import { MeshBuilder, ngon, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { GameProperties, ProceduralDesign } from "./design.ts";
import { block, side } from "./vehicleParts.ts";
import { Wagon } from "./wagonParts.ts";
import { WAGON_CATALOG } from "./wagons.ts";
import { BULK_LOOKS, LOAD_PALETTE, bulkLoads, itemLoadPart, loadLodPart } from "./loadKit.ts";
import type { LodBand, LodPart } from "./lodKit.ts";
import { lodRoofBox } from "./lodKit.ts";
import { bogieParts, fitUnit, underPart, type UnitBody } from "./lodUnits.ts";

// ---------------------------------------------------------------------------
// Measures

export const EANOS = {
  /** Half the length over the buffer heads (15.74 m) and the buffer beams' faces. */
  head: 15.74 / 2,
  beam: 7.32,
  /** The body: half length over the end posts (14.84 m), the end walls' inner faces (14.49 m inside). */
  body: 7.42,
  inner: 14.49 / 2,
  /** Half widths: inside (2.72 m), the side sheet's outer face, the stanchions' faces, the top chord's. */
  hwIn: 1.36,
  hw: 1.385,
  postHw: 1.465,
  chordHw: 1.495,
  /** Heights: the side's foot, the floor (1.24 m), the chord's foot and the top (3.34 m). */
  foot: 0.98,
  floor: 1.24,
  chord: 3.19,
  top: 3.34,
  /** The bogie pivots (10.70 m) and the Y25's wheelbase (1.80 m), 920 mm wheels. */
  centre: 10.7 / 2,
  wb: 1.8,
  wheelR: 0.46,
  /** The buffers' centre height. */
  bufferY: 1.06,
  /** The stanchions along the side (u), and the doors: [jamb post, frame start, frame end, jamb post]. */
  posts: [-2.7, -1.35, 0, 1.35],
  doors: [[-5.85, -5.8, -3.95, -3.9], [2.7, 2.79, 4.66, 4.75]] as ReadonlyArray<readonly [number, number, number, number]>,
};

/** The running number of the photographed unit's neighbour, legible on photo-eanos-plzen1.jpg. */
export const EANOS_NUMBER = "31 54 5377 100-0";

/** Whether a 12-digit UIC wagon number's check digit verifies (weights 2, 1, ... from the left over 11 digits). */
export function uicCheckDigitOk(n: string): boolean {
  const d = n.replace(/\D/g, "").split("").map(Number);
  if (d.length !== 12) return false;
  let sum = 0;
  for (let i = 0; i < 11; i++) {
    const p = d[i]! * (i % 2 === 0 ? 2 : 1);
    sum += Math.floor(p / 10) + (p % 10);
  }
  return (10 - (sum % 10)) % 10 === d[11];
}

const PALETTE: Record<string, MaterialSpec> = {
  ...LOAD_PALETTE,
  // CD Cargo's red-brown, the edges that catch the light a little lighter, the inside rusty
  body: { color: "#6b2b28", roughness: 0.75 },
  bodyEdge: { color: "#7a3430", roughness: 0.7 },
  inside: { color: "#4a2c22", roughness: 0.9 },
  patch: { color: "#84403a", roughness: 0.75 },
  y25: { color: "#3a302b", roughness: 0.85 },
  underframe: { color: "#2a2422", roughness: 0.85 },
  hose: { color: "#1b1b1c", roughness: 0.9 },
  yellow: { color: "#e0b52a", roughness: 0.5 },
  // the wheels, axles and buffers dark and worn, as on the photographs
  steel: { color: "#5d5955", metallic: 0.3, roughness: 0.55 },
  wheel: { color: "#3e3a37", metallic: 0.2, roughness: 0.7 },
};

export const EANOS_GAME: GameProperties = { weight: 24, power: 0, maxspeed: 100, accel: null };

// ---------------------------------------------------------------------------
// The Y25 bogie

/**
 * A Y25 bogie at xc, measured on photo-eanos-plzen3.jpg (326 px/m over the 920 mm wheel):
 * the welded side frame's top chord 0.82-0.92 m over the rail, its ends turned down, the
 * fish-bellied middle down to 0.46 m with two lightening holes; under the chord at each
 * axle the box (0.30-0.70 m) on its wings, a coil spring each side of it from 0.34 to
 * 0.58 m under the frame's spring caps, the slanted Lenoir link; block brakes inside.
 */
function y25(c: Wagon, xc: number): void {
  const m = c.m;
  const E = EANOS;
  const r = E.wheelR;
  const wb = E.wb / 2;
  m.bogie(() => {
    for (const dx of [-wb, wb]) m.scope("wheelset", () => c.wheelset(xc + dx, r));
    m.scope("side frames", () => {
      for (const s of [-1, 1]) {
        const piece = (q: Ring, mat = "y25", [z0, z1]: [number, number] = side(s, 0.96, 1.08)) => {
          const ring = q.map(([x, y]) => [xc + x, y] as [number, number]);
          m.sweep(mat, "z", ring, z0, ring, z1);
        };
        // the top chord, its ends turned down to the frame's end horns
        piece([[-1.25, 0.82], [1.25, 0.82], [1.25, 0.93], [-1.25, 0.93]]);
        piece([[1.24, 0.82], [1.5, 0.6], [1.56, 0.66], [1.56, 0.8], [1.24, 0.93]]);
        piece([[-1.56, 0.8], [-1.56, 0.66], [-1.5, 0.6], [-1.24, 0.82], [-1.24, 0.93]]);
        // the fish-bellied middle: its web set back, the flanges round its lower edge and the two
        // lightening holes, the holes dark
        piece([[-0.3, 0.47], [0.3, 0.47], [0.62, 0.64], [0.62, 0.825], [-0.62, 0.825], [-0.62, 0.64]], "y25", side(s, 1.005, 1.045));
        piece([[-0.3, 0.46], [0.3, 0.46], [0.3, 0.52], [-0.3, 0.52]]);
        piece([[0.28, 0.46], [0.34, 0.46], [0.66, 0.63], [0.6, 0.69]]);
        piece([[-0.34, 0.46], [-0.28, 0.46], [-0.6, 0.69], [-0.66, 0.63]]);
        for (const u of [-0.52, -0.16, 0.16, 0.52]) piece([[u - 0.035, 0.6], [u + 0.035, 0.6], [u + 0.035, 0.825], [u - 0.035, 0.825]]);
        piece([[-0.52, 0.65], [0.52, 0.65], [0.52, 0.69], [-0.52, 0.69]]);
        for (const e of [-1, 1]) piece(e > 0 ? [[0.19, 0.7], [0.49, 0.7], [0.49, 0.8], [0.19, 0.8]] : [[-0.49, 0.7], [-0.19, 0.7], [-0.19, 0.8], [-0.49, 0.8]], "underframe", side(s, 1.002, 1.05));
        for (const dx of [-wb, wb]) {
          const x = xc + dx;
          // the spring caps under the chord, the axle box with its bearing cover on its wide wings, the
          // two double coil springs on the wings, the Lenoir link from the frame down to the box
          piece([[dx - 0.44, 0.58], [dx + 0.44, 0.58], [dx + 0.44, 0.825], [dx - 0.44, 0.825]], "y25", side(s, 1.0, 1.1));
          block(m, "y25", x - 0.17, x + 0.17, 0.34, 0.7, ...side(s, 0.86, 1.12));
          m.sweep("y25", "z", ngon(12, 0.12, 0, x, 0.47), s * 1.119, ngon(12, 0.12, 0, x, 0.47), s * 1.17);
          block(m, "y25", x - 0.48, x + 0.48, 0.28, 0.34, ...side(s, 0.96, 1.15));
          for (const d of [-0.32, 0.32]) {
            for (let k = 0; k < 4; k++) m.prism("spring", ngon(10, 0.11, Math.PI / 10, x + d, s * 1.06), 0.345 + k * 0.06, 0.385 + k * 0.06);
            m.prism("spring", ngon(8, 0.075, 0, x + d, s * 1.06), 0.335, 0.585);
          }
          m.rod("y25", [x + 0.1, 0.8, s * 1.15], [x + 0.2, 0.5, s * 1.17], 0.03, 5);
          // the brake block on the tread, toward the bogie's centre
          const xb = x - Math.sign(dx) * (r + 0.04);
          block(m, "underframe", xb - 0.04, xb + 0.04, 0.3, 0.62, ...side(s, 0.68, 0.8));
        }
      }
    });
    m.scope("transom", () => {
      block(m, "y25", xc - 0.24, xc + 0.24, 0.6, 0.82, -0.97, 0.97);
      // the centre pivot and the side bearers
      m.prism("y25", ngon(10, 0.17, 0, xc, 0), 0.82, 0.93);
      for (const s of [-1, 1]) block(m, "y25", xc - 0.12, xc + 0.12, 0.82, 0.93, ...side(s, 0.7, 0.86));
    });
    m.scope("brake beams", () => {
      for (const dx of [-wb, wb]) {
        const xb = xc + dx - Math.sign(dx) * (r + 0.04);
        block(m, "underframe", xb - 0.03, xb + 0.03, 0.42, 0.5, -0.7, 0.7);
      }
      block(m, "underframe", xc - 0.45, xc + 0.45, 0.48, 0.53, -0.05, 0.05);
    });
  });
}

// ---------------------------------------------------------------------------
// The body

/** A block on side s over u0..u1 (x = s * u), z from a to b out from the centre line. */
function sideBlock(m: MeshBuilder, mat: string, s: number, u0: number, u1: number, y0: number, y1: number, a: number, b: number): void {
  block(m, mat, Math.min(s * u0, s * u1), Math.max(s * u0, s * u1), y0, y1, ...side(s, a, b));
}

/** A hat-section stanchion on side s at u: its flanges on the sheet, its face narrower and proud. */
function stanchion(m: MeshBuilder, s: number, u: number, y0: number, y1: number): void {
  const E = EANOS;
  const x = s * u;
  const q: Ring = [[x - 0.085, s * (E.hw - 0.005)], [x + 0.085, s * (E.hw - 0.005)], [x + 0.05, s * E.postHw], [x - 0.05, s * E.postHw]];
  // prism rings wind negatively in (x, z), as rect() does
  let area = 0;
  for (let i = 0; i < q.length; i++) area += q[i]![0] * q[(i + 1) % q.length]![1] - q[(i + 1) % q.length]![0] * q[i]![1];
  m.prism("bodyEdge", area > 0 ? [...q].reverse() : q, y0, y1);
}

/** White lettering on side s, each line centred at u with its foot at y. */
function sideLetters(c: Wagon, s: number, u: number, lines: Array<{ text: string; y: number; h: number }>, face = EANOS.hw + 0.004): void {
  c.letters(s, face, s * u, lines);
}

/** A white outline rectangle (a painted box of the load grid or a data panel) on side s. */
function outline(m: MeshBuilder, s: number, u0: number, u1: number, y0: number, y1: number, t = 0.018, z = EANOS.hw + 0.003): void {
  const pts: Vec3[] = [];
  const P = (u: number, y: number): Vec3 => [s * u, y, s * z];
  const quad = (a: number, b: number, c: number, d: number) => pts.push(P(a, c), P(b, c), P(b, d), P(a, c), P(b, d), P(a, d));
  quad(u0, u1, y0, y0 + t);
  quad(u0, u1, y1 - t, y1);
  quad(u0, u0 + t, y0 + t, y1 - t);
  quad(u1 - t, u1, y0 + t, y1 - t);
  m.facets("letter", pts, [0, 0, s]);
}

/** The CD Cargo logo on side s centred at (u, y): the white CD frame with its letters, and "Cargo". */
function cargoLogo(c: Wagon, s: number, u: number, y: number): void {
  const m = c.m;
  const h = 0.17;
  const u0 = u - 0.4;
  outline(m, s, u0, u0 + 0.26, y - h / 2, y + h / 2, 0.028);
  sideLetters(c, s, u0 + 0.13, [{ text: "\u010cD", y: y - 0.05, h: 0.09 }]);
  sideLetters(c, s, u + 0.17, [{ text: "Cargo", y: y - 0.06, h: 0.15 }]);
}

function eanosSide(c: Wagon, s: number): void {
  const m = c.m;
  const E = EANOS;
  m.scope("sheet", () => sideBlock(m, "body", s, -E.body + 0.1, E.body - 0.1, E.foot, E.chord + 0.02, E.hwIn, E.hw));
  m.scope("top chord", () => {
    // a box section flared out over the stanchions, its top falling a little to the outside
    const q: Ring = [[s * (E.hwIn - 0.03), E.chord - 0.02], [s * E.chordHw, E.chord + 0.01], [s * E.chordHw, E.top - 0.03], [s * (E.hwIn - 0.03), E.top]];
    const ring = s > 0 ? q : [...q].reverse();
    m.sweep("bodyEdge", "x", ring, -E.body, ring, E.body);
  });
  m.scope("sill", () => {
    sideBlock(m, "body", s, -E.body + 0.12, E.body - 0.12, E.foot - 0.02, E.foot + 0.12, E.hw - 0.01, E.hw + 0.025);
    // the floor's line along the sheet
    sideBlock(m, "bodyEdge", s, -E.body + 0.12, E.body - 0.12, E.floor + 0.01, E.floor + 0.04, E.hw - 0.01, E.hw + 0.01);
    // the pressed rib low along the panels (the drawing's line at 1.64 m)
    sideBlock(m, "bodyEdge", s, -E.body + 0.12, E.body - 0.12, 1.62, 1.645, E.hw - 0.01, E.hw + 0.008);
  });
  m.scope("stanchions", () => {
    for (const u of [...E.posts, ...E.doors.flatMap((d) => [d[0], d[3]])]) stanchion(m, s, u, E.foot - 0.06, E.chord + 0.01);
  });
  m.scope("doors", () => {
    for (const [, a, b] of E.doors) {
      const y0 = E.foot + 0.13, y1 = E.chord - 0.06;
      const mid = (a + b) / 2;
      // the frame round the opening, and the two leaves with their pressed panels
      sideBlock(m, "bodyEdge", s, a, b, y0, y1, E.hw - 0.01, E.hw + 0.03);
      for (const [p, q] of [[a + 0.02, mid - 0.012], [mid + 0.012, b - 0.02]] as const) {
        sideBlock(m, "body", s, p, q, y0 + 0.04, y1 - 0.04, E.hw + 0.02, E.hw + 0.045);
        sideBlock(m, "bodyEdge", s, p + 0.1, q - 0.1, y0 + 0.18, y1 - 0.16, E.hw + 0.04, E.hw + 0.055);
      }
      // the hinges on the jambs
      for (const u of [a + 0.01, b - 0.01])
        for (const y of [y0 + 0.3, (y0 + y1) / 2, y1 - 0.3]) sideBlock(m, "underframe", s, u - 0.045, u + 0.045, y - 0.04, y + 0.04, E.hw + 0.025, E.hw + 0.07);
      // the locking bars at the leaves' meeting edges, their handles and the latch at the foot
      for (const d of [-0.07, 0.07]) m.rod("underframe", [s * (mid + d), y0 + 0.1, s * (E.hw + 0.07)], [s * (mid + d), y1 - 0.12, s * (E.hw + 0.07)], 0.018, 6);
      for (const y of [y0 + 0.35, y1 - 0.6]) sideBlock(m, "underframe", s, mid - 0.13, mid + 0.13, y - 0.025, y + 0.025, E.hw + 0.05, E.hw + 0.095);
      sideBlock(m, "yellow", s, mid + 0.1, mid + 0.22, y0 + 0.16, y0 + 0.2, E.hw + 0.05, E.hw + 0.09);
    }
  });
  m.scope("lashing rings", () => {
    const bays: number[] = [-6.6, -3.3, -2.0, -0.68, 0.68, 2.0, 5.3, 6.6];
    for (const u of bays) m.rod("underframe", [s * (u - 0.06), E.floor + 0.08, s * (E.hw + 0.03)], [s * (u + 0.06), E.floor + 0.08, s * (E.hw + 0.03)], 0.016, 5);
  });
  m.scope("grab handle", () => {
    const u = E.body - 0.32, z = s * (E.hw + 0.11);
    m.rod("yellow", [s * u, 1.95, s * (E.hw + 0.01)], [s * u, 1.95, z], 0.018, 6);
    m.rod("yellow", [s * u, 1.95, z], [s * u, 2.85, z], 0.018, 6);
    m.rod("yellow", [s * u, 2.85, z], [s * u, 2.85, s * (E.hw + 0.01)], 0.018, 6);
  });
  m.scope("hand brake", () => {
    // the yellow wheel under the sill beside the first door, facing out
    const u = -3.5, y = 0.74, z0 = E.hw - 0.02, z1 = E.hw + 0.02;
    const zw = s * (E.hw + 0.06);
    m.tube("yellow", "z", s * u, y, 0.2, 0.17, Math.min(zw - 0.015, zw + 0.015), Math.max(zw - 0.015, zw + 0.015), 14);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + Math.PI / 2;
      m.rod("yellow", [s * u, y, zw], [s * u + Math.cos(a) * 0.17, y + Math.sin(a) * 0.17, zw], 0.014, 5);
    }
    m.rod("underframe", [s * u, y, zw], [s * u, y, s * (E.hw - 0.3)], 0.025, 6);
    sideBlock(m, "underframe", s, u - 0.1, u + 0.1, y + 0.08, E.foot - 0.01, z0 - 0.15, z1 - 0.02);
  });
  m.scope("lifting brackets", () => {
    for (const u of [-6.3, 6.3]) sideBlock(m, "yellow", s, u - 0.09, u + 0.09, E.foot - 0.16, E.foot + 0.02, E.hw - 0.1, E.hw + 0.05);
  });
  m.scope("lettering", () => {
    // the number block in the left end bay, the load grid above it
    sideLetters(c, s, -6.65, [
      { text: "31 RIV", y: 2.3, h: 0.085 },
      { text: "54 CZ-\u010cDC", y: 2.17, h: 0.085 },
      { text: EANOS_NUMBER.slice(6), y: 2.04, h: 0.085 },
      { text: "Eanos", y: 1.91, h: 0.085 },
    ]);
    outline(m, s, -7.0, -6.3, 2.47, 2.72);
    for (const u of [-6.825, -6.65, -6.475]) outline(m, s, u - 0.004, u + 0.004, 2.48, 2.71, 0.008);
    outline(m, s, -7.1, -6.86, 1.55, 1.71);
    sideLetters(c, s, -6.45, [{ text: "100", y: 1.58, h: 0.07 }]);
    // the square mark in the bay left of the middle, the logo in the bay right of it
    outline(m, s, -0.82, -0.56, 2.15, 2.41, 0.02);
    outline(m, s, -0.77, -0.61, 2.2, 2.36, 0.012);
    cargoLogo(c, s, 0.75, 2.75);
    // the lighter "UIC St." patch in the wide right end bay, the bogie pitch and revision box below it
    sideBlock(m, "patch", s, 6.35, 7.05, 2.38, 2.56, E.hw - 0.01, E.hw + 0.002);
    sideLetters(c, s, 6.7, [{ text: "UIC St", y: 2.42, h: 0.09 }], E.hw + 0.006);
    sideLetters(c, s, 6.0, [{ text: "10.70m", y: 1.12, h: 0.07 }]);
    outline(m, s, 5.0, 5.75, 1.1, 1.21, 0.012);
  });
}

function eanosEnd(m: MeshBuilder, e: number): void {
  const E = EANOS;
  const along = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
  m.scope(e > 0 ? "front end" : "rear end", () => {
    m.scope("wall", () => block(m, "body", ...along(E.inner, E.inner + 0.05), E.floor - 0.06, E.chord + 0.025, -(E.hwIn + 0.012), E.hwIn + 0.012));
    m.scope("top chord", () => {
      const q: Ring = [[E.inner - 0.03, E.chord - 0.015], [E.body + 0.005, E.chord + 0.015], [E.body + 0.005, E.top - 0.035], [E.inner - 0.03, E.top - 0.005]];
      const ring = e > 0 ? q : q.map(([x, y]) => [-x, y] as [number, number]).reverse();
      m.sweep("bodyEdge", "z", ring, -(E.chordHw - 0.012), ring, E.chordHw - 0.012);
    });
    m.scope("corner posts", () => {
      for (const s of [-1, 1]) {
        // the side's end post, and its flange round the corner onto the end
        block(m, "bodyEdge", ...along(E.body - 0.14, E.body), E.foot - 0.06, E.chord + 0.012, ...side(s, E.hw - 0.008, E.postHw));
        block(m, "bodyEdge", ...along(E.inner + 0.03, E.body - 0.02), E.foot - 0.03, E.chord + 0.008, ...side(s, E.hwIn - 0.1, E.hw + 0.004));
      }
    });
    m.scope("stanchions", () => {
      for (const z of [-0.6, 0.6]) block(m, "bodyEdge", ...along(E.inner + 0.04, E.body - 0.04), E.floor - 0.05, E.chord + 0.005, z - 0.07, z + 0.07);
      // the horizontal rib between them and the corners
      for (const y of [1.62, 2.06]) block(m, "bodyEdge", ...along(E.inner + 0.04, E.body - 0.07), y - 0.04, y + 0.04, -(E.hwIn - 0.09), E.hwIn - 0.09);
    });
    m.scope("headstock", () => block(m, "body", ...along(E.beam - 0.12, E.beam), 0.79, E.floor - 0.045, -1.3, 1.3));
  });
}

function eanosUnderframe(c: Wagon): void {
  const m = c.m;
  const E = EANOS;
  m.scope("underframe", () => {
    // the floor on the centre sill, body bolsters and cross bearers
    m.scope("floor", () => block(m, "inside", -(E.inner + 0.012), E.inner + 0.012, E.floor - 0.05, E.floor, -(E.hwIn + 0.01), E.hwIn + 0.01));
    block(m, "underframe", -E.beam + 0.1, E.beam - 0.1, 0.8, E.floor - 0.04, -0.2, 0.2);
    for (const e of [-1, 1]) block(m, "underframe", e * E.centre - 0.26, e * E.centre + 0.26, 0.94, E.floor - 0.035, -1.3, 1.3);
    for (const x of [-3.0, -1.0, 1.0, 3.0]) block(m, "underframe", x - 0.08, x + 0.08, 0.95, E.floor - 0.03, -1.3, 1.3);
    // the brake cylinder and distributor on one side of the centre sill, the reservoir on the other
    m.scope("brake", () => {
      c.logX("underframe", -1.6, -0.9, -0.55, 0.78, 0.16, 10);
      block(m, "underframe", -0.55, -0.15, 0.62, 0.9, -0.75, -0.4);
      // the reservoir hangs low near the side, left of the middle as seen (photo-eanos-plzen1.jpg)
      c.logX("underframe", -0.55, 0.85, 0.85, 0.72, 0.24, 12);
      for (const x of [-0.35, 0.65]) block(m, "underframe", x - 0.04, x + 0.04, 0.9, 1.2, 0.75, 0.95);
      // the brake pipe along the sill, the rods to the bogies and the load lever's hanging bow
      m.rod("spring", [-E.beam + 0.15, 0.86, 0.26], [E.beam - 0.15, 0.86, 0.26], 0.022, 6);
      m.rod("underframe", [-4.3, 0.7, -0.1], [4.3, 0.7, -0.1], 0.025, 6);
      for (const s of [-1, 1]) {
        const u = 2.2;
        m.rod("underframe", [s * u, 0.97, s * 1.2], [s * (u + 0.3), 0.62, s * 1.2], 0.028, 6);
        m.rod("underframe", [s * (u + 0.3), 0.62, s * 1.2], [s * (u + 1.1), 0.62, s * 1.2], 0.028, 6);
        m.rod("underframe", [s * (u + 1.1), 0.62, s * 1.2], [s * (u + 1.45), 0.97, s * 1.2], 0.028, 6);
      }
    });
  });
}

/** The buffers, screw coupling and brake hoses on end e. */
function eanosGear(c: Wagon, e: number): void {
  const m = c.m;
  const E = EANOS;
  m.scope(e > 0 ? "front gear" : "rear gear", () => {
    // UIC 526-1 category A buffers: rectangular 450 by 340 mm heads (the drawing's end view), 1.75 m apart
    m.scope("buffers", () => {
      for (const [i, z] of [-0.875, 0.875].entries())
        m.scope(`buffer ${i + 1}`, () => {
          const y = E.bufferY;
          block(m, "steel", ...(e > 0 ? [E.head - 0.05, E.head] as const : [-E.head, -E.head + 0.05] as const), y - 0.17, y + 0.17, z - 0.225, z + 0.225);
          const plunger = ngon(10, 0.09, 0, z, y);
          m.sweep("steel", "x", plunger, e * (E.head - 0.05), plunger, e * (E.head - 0.22));
          const stock = ngon(10, 0.14, Math.PI / 10, z, y);
          m.sweep("underframe", "x", stock, e * (E.head - 0.22), stock, e * (E.beam - 0.01));
        });
    });
    m.scope("coupling", () => c.coupling(e, e * (E.head - 0.02), e * E.beam, E.bufferY));
    m.scope("brake hoses", () => {
      for (const z of [-0.35, 0.35]) {
        m.rod("hose", [e * E.beam, 0.9, z], [e * (E.beam + 0.25), 0.72, z * 1.1], 0.03, 6);
        m.rod("steel", [e * (E.beam + 0.25), 0.72, z * 1.1], [e * (E.beam + 0.3), 0.7, z * 1.1], 0.035, 6);
      }
    });
  });
}

// ---------------------------------------------------------------------------
// The loads

function eanosLoads(c: Wagon): void {
  const m = c.m;
  const E = EANOS;
  const floor: Vec3 = [0, E.floor, 0];
  const L = E.inner - 0.01, half = E.hwIn - 0.01;
  // a bulk heap a look: level at the chord's foot along the walls, ridged 0.3 m over the top along the middle
  bulkLoads(m, floor, (mat) =>
    m.scope("heap", () =>
      c.heap(mat, -L, L, half, 24, 8, (x, z) => {
        const across = 1 - (z / half) ** 2;
        const along = Math.min(1, (L - Math.abs(x)) / 1.2);
        const mounds = 0.1 * Math.cos((x / L) * Math.PI * 3);
        return E.chord - 0.05 + (0.42 + mounds) * across * along;
      }),
    ),
  );
  // sixteen bundles of logs laid across the wagon, a bundle a step from the -x end: each the
  // pile's hidden body under the walls' top, and the two layers of logs that show over it
  itemLoadPart(m, ["wood"], floor, 16, (item) =>
    m.scope("logs", () => {
      const pitch = (2 * L) / 16;
      for (let i = 0; i < 16; i++)
        item(i, () =>
          m.scope(`bundle ${i + 1}`, () => {
            const x0 = -L + pitch * i;
            const x = x0 + pitch / 2;
            const r = 0.15;
            const lift = [0, 0.03, 0.01, 0.05][i % 4]!;
            const z = half - 0.03 - (i % 3) * 0.01;
            block(m, "loadBarkDark", x0 + 0.02, x0 + pitch - 0.02, E.floor + 0.01, E.chord - 0.1 + lift, -z + 0.02, z - 0.02);
            for (let k = 0; k < 3; k++) c.logZ(k % 2 ? "loadBark" : "loadBarkDark", x + (k - 1) * pitch * 0.33, E.chord + 0.05 + lift, -z + (k % 2) * 0.02, z - (k % 2) * 0.02, r, 6, "loadLogEnd");
            for (let k = 0; k < 2; k++) c.logZ(k % 2 ? "loadBarkDark" : "loadBark", x + (k - 0.5) * pitch * 0.33, E.chord + 0.05 + r * 1.72 + lift, -z + 0.03 + k * 0.02, z - 0.03 - k * 0.01, r, 6, "loadLogEnd");
          }),
        );
    }),
  );
}

// ---------------------------------------------------------------------------
// The builders

export function cdCargoEanos(): MeshBuilder {
  const c = new Wagon(PALETTE, 0);
  const m = c.m;
  m.scope("body", () => {
    for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => eanosSide(c, s));
    for (const e of [1, -1]) eanosEnd(m, e);
  });
  eanosUnderframe(c);
  for (const e of [1, -1]) eanosGear(c, e);
  m.scope("running gear", () => {
    m.scope("front bogie", () => y25(c, EANOS.centre));
    m.scope("rear bogie", () => y25(c, -EANOS.centre));
  });
  eanosLoads(c);
  return m;
}

export function cdCargoEanosLod(): MeshBuilder {
  const E = EANOS;
  const y0 = E.foot - 0.02;
  const side: LodBand[] = [[y0, E.top, "body"]];
  // the open box closed at the top chord in the dark of its inside; the heaps over it as hidden load parts
  const body: UnitBody = { y0, hw: [[y0, E.postHw], [E.top, E.postHw]], side, roof: "inside", front: { tip: [[y0, E.body]] }, rear: { tip: [[y0, -E.body]] } };
  const parts: LodPart[] = [...bogieParts([[E.centre, 1.3], [-E.centre, 1.3]], y0), underPart(-E.centre + 1.4, E.centre - 1.4, 0.62, y0, 0.3)];
  for (const look of BULK_LOOKS) parts.push(loadLodPart(look.commodities, E.floor, { draw: (m) => m.scope("heap", () => lodRoofBox(m, look.mat, -E.inner, E.inner, E.hwIn - 0.05, 0.5, E.top, E.top + 0.2)) }));
  parts.push(loadLodPart(["wood"], E.floor, { draw: (m) => m.scope("logs", () => lodRoofBox(m, "loadBark", -E.inner, E.inner, E.hwIn - 0.05, E.hwIn - 0.2, E.top, E.top + 0.15)) }));
  return fitUnit({ palette: PALETTE, bodies: [body], parts }, 100);
}

export const CD_CARGO_EANOS: ProceduralDesign = {
  id: "proc-vehicle-cd-cargo-eanos",
  title: "CD Cargo Eanos",
  build: cdCargoEanos,
  buildLod: cdCargoEanosLod,
  game: EANOS_GAME,
  catalog: WAGON_CATALOG,
  references: "cd-cargo-eanos",
};
