// The CD Cargo Habbillns(s): the bogie covered wagon with two aluminium sliding walls
// a side that OOS Ostrava and Tatravagonka Poprad built for CD in 2002 (type 9-135.0,
// 31 54 2780 0xx) and 2006 (9-135.1), on Bombardier DWA Niesky drawings, and that CD
// Cargo has run since 2007. Measured on Commons photographs (assets/cd-cargo-habbillns/)
// and the published figures: 23.264 m over buffers, 3.038 m wide, 4.27 m high, the
// floor at 1.202 m, Y25 bogies 1.8 m wheelbase with 920 mm wheels.
//
// Model x runs along the wagon from its centre (+x forward), y up from the rail, +z
// right. The wagon is turned symmetric about its centre: the label boards are at the
// -x end of the +z side and the +x end of the -z side, as on the photographs.
// See docs/models/cd-cargo-habbillns.md.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { ParamSpec, ParamValues, ProceduralDesign } from "./design.ts";
import { resolveParams } from "./design.ts";
import { WAGON_CATALOG } from "./wagons.ts";
import { WAGON_PALETTE, Wagon } from "./wagonParts.ts";
import { boldText, type Pt } from "./freightWagonParts.ts";
import { drawGearLod, freightWagonLod, platesPart, roofBoxPart, wagonBogies, wagonBox } from "./lodSteam.ts";

export const HABBILLNS_PARAMS: readonly ParamSpec[] = [
  {
    name: "livery", title: "Livery", default: "cdCargo",
    values: [{ value: "cdCargo", title: "CD Cargo" }, { value: "cd", title: "CD (2002)" }],
  },
];

/** The running number: 31 54 2780 112-3, legible on Commons photograph photo-cd-hbbillnss.jpg (Szolnok, 2007). */
export const HABBILLNS_NUMBER = { type: "2780", serial: "112-3", full: "31 54 2780 112-3" } as const;

// --- dimensions (m) ----------------------------------------------------------------

/** Buffer heads, buffer beam face (620 mm buffers) and the inner face of the beam. */
const HEAD = 11.632;
const BEAM = 11.012;
const BEAM_IN = 10.76;
/** Bogie centres (measured on photo-cd-hbbillnss.jpg: 17.1 m apart) and wheelbase. */
const BOGIE = 8.55;
const WB = 1.8;
/** The body: wall face half width, the walls' foot, the spring line where the roof arcs begin, the crown. */
const W = 1.495;
const FOOT = 1.2;
const SPRING = 3.42;
const CROWN = 4.2;
const CROWN_HALF = 0.62;
/** The sliding walls along x: from the centre portal to the end walls. */
const WALL_IN = 0.08;
const WALL_OUT = 10.88;
/** Where the shells end and the end hood (0.4 m deep, its plate at the back) begins. */
const HOOD = 10.55;
/** Each wall's bays between its profile posts: 9 over 10.8 m (photo: 1.15 to 1.2 m). */
const BAYS = 9;

/** The roof arc on the +z side, from the spring line to the crown: a quarter ellipse in 6 steps. */
function arc(w = W, spring = SPRING, crown = CROWN, half = CROWN_HALF): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i <= 6; i++) {
    const t = (i / 6) * (Math.PI / 2);
    out.push([half + (w - half) * Math.cos(t), spring + (crown - spring) * Math.sin(t)]);
  }
  return out;
}

/** The closed body section (z, y), convex: the floor, both walls, the arcs and the crown. */
function section(w = W, foot = FOOT, spring = SPRING, crown = CROWN, half = CROWN_HALF): Pt[] {
  const a = arc(w, spring, crown, half);
  return [[-w, foot], [w, foot], ...a, ...a.slice().reverse().map(([z, y]): Pt => [-z, y])];
}

/** The posts' x along one wall from a to b (both ends included). */
const posts = (a: number, b: number): number[] => Array.from({ length: BAYS + 1 }, (_, k) => a + ((b - a) * k) / BAYS);

// --- paint ---------------------------------------------------------------------------

const BASE: Record<string, MaterialSpec> = {
  ...WAGON_PALETTE,
  alu: { color: "#c4c7c6", metallic: 0.35, roughness: 0.45 },
  aluRib: { color: "#d3d6d5", metallic: 0.35, roughness: 0.42 },
  aluShade: { color: "#a9acab", metallic: 0.35, roughness: 0.5 },
  frame: { color: "#5e2525", roughness: 0.7 },
  frameDark: { color: "#3f1c1b", roughness: 0.75 },
  endWall: { color: "#4a2321", roughness: 0.75 },
  board: { color: "#6e2a2c", roughness: 0.6 },
  white: { color: "#ecebe6", roughness: 0.55 },
  signRed: { color: "#c3262b", roughness: 0.5 },
  yellow: { color: "#e2b51c", roughness: 0.5 },
  handbrake: { color: "#b52a24", roughness: 0.55 },
  logo: { color: "#2a46a8", roughness: 0.5 },
  ink: { color: "#151515", roughness: 0.6 },
};

/** The keeper marking each livery carries: CZ-CD until 2007, CZ-CDC since (the Habbins 2770 photograph). */
const KEEPER: Record<string, string> = { cdCargo: "CZ-\u010cDC", cd: "CZ-\u010cD" };

const sideName = (s: number) => (s > 0 ? "right side" : "left side");
const endName = (e: number) => (e > 0 ? "front end" : "rear end");

// --- the full model -------------------------------------------------------------------

/** The CD Cargo Habbillns, `livery` cdCargo (default) or cd (as delivered). */
export function cdCargoHabbillns(params?: ParamValues): MeshBuilder {
  const { livery } = resolveParams(HABBILLNS_PARAMS, params);
  const c = new Wagon(BASE, 0);
  const m = c.m;
  const a = arc();

  m.scope("body", () => {
    // the two sliding walls of each side are one shell each with their roof halves: the walls
    // run into the red-brown centre portal and up to the end walls
    for (const [i, [x0, x1]] of ([[-WALL_OUT, -WALL_IN], [WALL_IN, WALL_OUT]] as Pt[]).entries())
      m.scope(`sliding walls ${i + 1}`, () => m.sweep("alu", "x", section(), Math.max(x0, -HOOD), section(), Math.min(x1, HOOD)));
    m.scope("centre portal", () => m.sweep("frame", "x", section(W + 0.03, FOOT - 0.02, SPRING, CROWN + 0.03, CROWN_HALF), -0.12, section(W + 0.03, FOOT - 0.02, SPRING, CROWN + 0.03, CROWN_HALF), 0.12));
    m.scope("roof beam", () => c.box("aluShade", -10.9, 10.9, CROWN - 0.02, 4.27, -CROWN_HALF - 0.02, CROWN_HALF + 0.02));
    m.scope("floor", () => c.box("frameDark", -10.9, 10.9, 1.165, FOOT + 0.005, -1.42, 1.42));
    for (const s of [1, -1])
      m.scope(sideName(s), () => {
        for (const [i, [x0, x1]] of ([[-WALL_OUT, -WALL_IN], [WALL_IN, WALL_OUT]] as Pt[]).entries())
          m.scope(`wall ${i + 1}`, () => slidingWall(c, s, x0, x1, a));
        m.scope("markings", () => markings(c, s, livery));
      });
    for (const e of [-1, 1]) m.scope(`${endName(e)} wall`, () => endWall(c, e));
  });

  m.scope("underframe", () => underframe(c));
  for (const e of [-1, 1])
    m.scope(endName(e), () => (e < 0 ? c.drawGear(-1, -HEAD, -BEAM, -BEAM_IN, 0.84, 1.17, 1.45, "frame") : c.drawGear(1, HEAD, BEAM, BEAM_IN, 0.84, 1.17, 1.45, "frame")));
  m.scope("running gear", () => {
    m.scope("bogie 1", () => c.freightBogie(-BOGIE, WB));
    m.scope("bogie 2", () => c.freightBogie(BOGIE, WB));
  });
  return m;
}

/** A slab laid on the roof arc of side s: from arc point i to i+1, `off` proud, over x0..x1. */
function arcStrip(c: Wagon, mat: string, s: number, a: Pt[], x0: number, x1: number, off: number, from = 0, to = a.length - 1, depth = off + 0.01): void {
  for (let i = from; i < to; i++) {
    const [p, q] = [a[i]!, a[i + 1]!];
    // the outward normal of the segment
    const [dz, dy] = [q[0] - p[0], q[1] - p[1]];
    const l = Math.hypot(dz, dy);
    const [nz, ny] = [dy / l, -dz / l];
    const P = (pt: Pt, x: number): Vec3 => [x, pt[1] + ny * off, s * (pt[0] + nz * off)];
    c.m.slab(mat, [P(p, x0), P(q, x0), P(q, x1), P(p, x1)], [0, -ny * depth, -s * nz * depth]);
  }
}

/** One sliding wall on side s over x0..x1 (|x| increasing either way): posts, rails, fluting and roof ribs. */
function slidingWall(c: Wagon, s: number, x0: number, x1: number, a: Pt[]): void {
  const m = c.m;
  const [lo, hi] = [Math.min(x0, x1), Math.max(x0, x1)];
  m.scope("bottom rail", () => c.sideBox("aluRib", s, lo + 0.003, hi - 0.003, 1.195, 1.34, W - 0.006, W + 0.02));
  m.scope("top rail", () => c.sideBox("aluRib", s, lo + 0.003, hi - 0.003, 3.32, SPRING + 0.02, W - 0.004, W + 0.027));
  // the horizontal flutes of the profiled sheet: four between the rails
  m.scope("fluting", () => {
    for (let k = 1; k <= 4; k++) {
      const y = 1.34 + ((3.32 - 1.34) * k) / 5;
      c.sideBox("aluShade", s, lo + 0.003, hi - 0.003, y - 0.014, y + 0.014, W - 0.01, W + 0.007);
    }
  });
  m.scope("posts", () => {
    for (const [k, x] of posts(lo, hi).entries()) {
      const end = k === 0 || k === BAYS;
      const hw = end ? 0.06 : 0.04;
      const [p0, p1] = [Math.max(lo + 0.005, x - hw), Math.min(hi - 0.005, x + hw)];
      c.sideBox("aluRib", s, p0, p1, 1.34, 3.32, W - 0.008, W + 0.024);
      // the rib over the roof arc above each post
      arcStrip(c, "aluRib", s, a, p0, p1, 0.02);
    }
  });
  // the wall's locking handle at its outer end and the roller brackets under its foot
  const outer = Math.abs(x0) > Math.abs(x1) ? x0 : x1;
  const e = Math.sign(outer);
  m.scope("handle", () => {
    const x = outer - e * 0.03;
    m.rod("steel", [x, 1.62, s * (W + 0.03)], [x, 2.42, s * (W + 0.03)], 0.018, 6);
    for (const y of [1.62, 2.42]) c.sideBox("steel", s, x - 0.02, x + 0.02, y - 0.02, y + 0.02, W + 0.01, W + 0.05);
  });
  m.scope("roller brackets", () => {
    for (let k = 0; k < 4; k++) {
      const x = lo + 0.9 + ((hi - lo - 1.8) * k) / 3;
      c.sideBox("frame", s, x - 0.09, x + 0.09, 1.1, 1.2, W - 0.02, W + 0.04);
    }
  });
}

/** The label boards, numbers, signs and the logo of side s. */
function markings(c: Wagon, s: number, livery: string): void {
  const m = c.m;
  const face = W + 0.014;
  // the boards fill the first two bays at the -x end of the +z side (the +x end of the -z side)
  const p = posts(-WALL_OUT, -WALL_IN);
  const X = (x: number) => (s > 0 ? x : -x);
  const bay = (k: number): Pt => [p[k]! + 0.06, p[k + 1]! - 0.05];
  m.scope("label boards", () => {
    for (const k of [0, 1]) {
      const [b0, b1] = bay(k);
      c.sideBox("board", s, X(b0), X(b1), 1.36, 3.3, W - 0.003, face);
    }
  });
  const [b0, b1] = bay(0);
  const xm = X((b0 + b1) / 2);
  m.scope("running number", () => {
    const lines = [
      { text: "31 RIV", y: 2.26, h: 0.085 },
      { text: `54 ${KEEPER[livery]!}`, y: 2.12, h: 0.085 },
      { text: `${HABBILLNS_NUMBER.type} ${HABBILLNS_NUMBER.serial}`, y: 1.98, h: 0.085 },
      { text: "Habbillnss", y: 1.84, h: 0.085 },
    ];
    c.letters(s, face + 0.004, xm, lines, "white", 0.55);
  });
  // the no-hump-shunting sign over the number, and again at the other end of the side
  m.scope("signs", () => {
    for (const [x, y] of [[xm, 2.92], [X(10.25), 2.62]] as Pt[]) {
      const disc = (r: number, n = 16): Pt[] => Array.from({ length: n }, (_, i) => [x + r * Math.cos((i / n) * 2 * Math.PI), y + r * Math.sin((i / n) * 2 * Math.PI)]);
      const z = s * (x === xm ? face : W + 0.024);
      const dz = s * 0.004;
      m.slab("signRed", disc(0.17).map(([u, v]): Vec3 => [u, v, z + dz]), [0, 0, -dz]);
      m.slab("white", disc(0.14).map(([u, v]): Vec3 => [u, v, z + 2 * dz]), [0, 0, -dz]);
      // the bar across
      m.slab("signRed", [[x - 0.11, y + 0.09, z + 3 * dz], [x - 0.08, y + 0.11, z + 3 * dz], [x + 0.11, y - 0.09, z + 3 * dz], [x + 0.08, y - 0.11, z + 3 * dz]], [0, 0, -dz]);
    }
  });
  // the data tables on the second board: white frames and lines
  m.scope("data tables", () => {
    const [d0, d1] = bay(1);
    const [u0, u1] = [X(d0 + 0.1), X(d1 - 0.1)].sort((q, r) => q - r) as Pt;
    c.sideBox("white", s, u0, u1, 3.0, 3.16, face, face + 0.004);
    for (const y of [2.55, 2.75, 2.2, 2.4]) c.sideBox("white", s, u0, u0 + (u1 - u0) * 0.55, y, y + 0.05, face, face + 0.004);
    c.sideBox("white", s, u0 + (u1 - u0) * 0.2, u0 + (u1 - u0) * 0.55, 1.5, 1.68, face, face + 0.004);
  });
  // the CD logo on the other wall: the bold CD with the caron, at x 2.9..5.2 (photo), and the
  // CARGO lettering of the CD Cargo livery beside it
  m.scope("logo", () => {
    const lf = W + 0.012;
    cdLogo(c, s, lf, X(4.05), 1.64, 1.48);
    if (livery === "cdCargo") boldText(c, "logo", s, lf, X(6.35), 1.7, "Cargo", 0.56, 0.36, 0.09, 0.09);
  });
  // the yellow signal brackets at the sill's ends
  m.scope("signal brackets", () => {
    for (const x of [-10.45, 10.45]) c.sideBox("yellow", s, x - 0.07, x + 0.07, 1.02, 1.16, 1.46, 1.537);
  });
  // the small white panels on the sill: the number again and the brake data
  m.scope("sill markings", () => {
    c.sideBox("white", s, X(-5.3), X(-4.5), 0.96, 1.02, 1.46, 1.464);
    c.sideBox("white", s, X(3.9), X(4.35), 0.92, 1.06, 1.46, 1.464);
  });
}

/**
 * The CD logo (1994): the outer and the inner rounded band round both letters, open at the top
 * between the C and the D, the caron bar over the C and the D's slanted stem; centre lines and
 * widths in units of the logo's height, traced on photo-cd-hbbillnss.jpg (about 1.47 m high).
 */
const CD_LOGO: ReadonlyArray<{ w: number; pts: Pt[] }> = (() => {
  const P = (x: number, y: number): Pt => [(x - 25) / 350, (375 - y) / 350];
  const line = (w: number, ...xy: number[]) => ({ w: w / 350, pts: Array.from({ length: xy.length / 2 }, (_, i) => P(xy[2 * i]!, xy[2 * i + 1]!)) });
  return [
    // the caron bar over the C
    line(40, 112, 45, 280, 45),
    // the outer band: the C's top, round the left, along the foot, up the right, back over the D's top
    line(42, 275, 110, 150, 110, 98, 124, 62, 158, 50, 200, 50, 282, 64, 322, 100, 346, 150, 353, 440, 353, 490, 340, 522, 306, 533, 260, 533, 130, 521, 86, 490, 56, 440, 45, 300, 45),
    // the inner band
    line(26, 265, 166, 166, 166, 132, 180, 118, 210, 118, 254, 132, 280, 166, 292, 420, 292, 455, 280, 470, 250, 470, 140, 458, 110, 430, 96, 345, 96),
    // the D's stem, leaning like the caron's stroke
    line(40, 320, 62, 284, 250),
  ];
})();

/** The CD logo on side s at |z| = face: its centre at x, its foot at y, h high, reading from outside. */
function cdLogo(c: Wagon, s: number, face: number, x: number, y: number, h: number): void {
  const width = (555 - 25) / 350;
  const pts: Vec3[] = [];
  for (const { w, pts: line } of CD_LOGO) {
    const t = w * h * 1.2;
    for (let j = 1; j < line.length; j++) {
      const [ax, ay] = [line[j - 1]![0] * h, line[j - 1]![1] * h];
      const [bx, by] = [line[j]![0] * h, line[j]![1] * h];
      const len = Math.hypot(bx - ax, by - ay) || 1;
      const [dx, dy] = [((bx - ax) / len) * (t / 2), ((by - ay) / len) * (t / 2)];
      const [nx, ny] = [-dy, dx];
      const q: Pt[] = [[ax - dx + nx, ay - dy + ny], [ax - dx - nx, ay - dy - ny], [bx + dx - nx, by + dy - ny], [bx + dx + nx, by + dy + ny]];
      // read from outside: toward +x on the +z side, toward -x on the -z side
      for (const k of [0, 1, 2, 0, 2, 3]) {
        const [u, v] = q[k]!;
        const ux = u - (width * h) / 2;
        pts.push([x + (s > 0 ? ux : -ux), y + v, s * face]);
      }
    }
  }
  c.m.facets("logo", pts, [0, 0, s]);
}

/** The end wall at end e: the plate, its frame, the posts, beams and diagonal stays, the roof hood, handrails. */
function endWall(c: Wagon, e: number): void {
  const m = c.m;
  const X = (x: number) => e * x;
  const span = (a: number, b: number): Pt => [X(a), X(b)].sort((p, q) => p - q) as Pt;
  // the walls' ends form a deep hood: the end plate stands 0.4 m back inside it (photo-w2780000)
  m.scope("hood", () => {
    const [h0, h1] = span(10.51, 10.91);
    const [l0, l1] = span(10.9, 10.98);
    for (const s of [1, -1]) {
      c.sideBox("alu", s, h0, h1, FOOT, SPRING, W - 0.1, W - 0.002);
      arcStrip(c, "alu", s, arc(W - 0.002, SPRING, CROWN - 0.002, CROWN_HALF), h0, h1, 0, 0, 6, 0.1);
      // the red-brown lip round the opening
      c.sideBox("frame", s, l0, l1, FOOT - 0.02, SPRING, W - 0.12, W + 0.01);
      arcStrip(c, "frame", s, arc(W + 0.01, SPRING, CROWN + 0.01, CROWN_HALF), l0, l1, 0, 0, 6, 0.13);
    }
  });
  const sec = section(W - 0.09, FOOT + 0.01, SPRING, CROWN - 0.06, CROWN_HALF - 0.06);
  m.scope("plate", () => m.sweep("endWall", "x", sec, X(10.5), sec, X(10.58)));
  m.scope("threshold", () => c.box("frame", ...span(10.88, 11.0), 1.14, FOOT + 0.06, -1.44, 1.44));
  m.scope("posts", () => {
    for (const z of [-0.55, 0.55]) c.box("frameDark", ...span(10.56, 10.74), FOOT + 0.06, 3.98, z - 0.07, z + 0.07);
  });
  m.scope("beams", () => {
    for (const y of [2.03, 2.72, 3.12]) c.box("frameDark", ...span(10.56, 10.68), y - 0.05, y + 0.05, -1.4, 1.4);
  });
  m.scope("stays", () => {
    for (const s of [1, -1]) m.rod("frame", [X(10.8), 3.92, s * 0.24], [X(10.8), 2.2, s * 0.88], 0.04, 8);
  });
  m.scope("roof hood", () => c.box("frameDark", ...span(10.52, 11.04), 3.96, 4.285, -0.66, 0.66));
  m.scope("handrails", () => {
    for (const s of [1, -1]) {
      const z = s * 1.27;
      m.rod("yellow", [X(11.06), 1.45, z], [X(11.06), 2.3, z], 0.018, 6);
      for (const y of [1.45, 2.3]) m.rod("yellow", [X(10.97), y, z], [X(11.07), y, z], 0.014, 6);
    }
  });
  // the shunter's steps under the corners
  m.scope("steps", () => {
    for (const s of [1, -1]) {
      c.sideBox("frameDark", s, X(10.45), X(10.95), 0.42, 0.46, 1.12, 1.42);
      for (const x of [10.48, 10.92]) c.sideBox("frameDark", s, X(x - 0.025), X(x + 0.025), 0.46, 0.86, 1.36, 1.42);
    }
  });
}

/** The underframe: sills with the fishbelly, centre sill, bolsters, brake gear, the handbrake wheels. */
function underframe(c: Wagon): void {
  const m = c.m;
  m.scope("centre sill", () => c.box("frameDark", -BEAM_IN - 0.02, BEAM_IN + 0.02, 0.78, 1.15, -0.18, 0.18));
  m.scope("bolsters", () => {
    for (const x of [-BOGIE, BOGIE]) c.box("frameDark", x - 0.22, x + 0.22, 0.8, 1.16, -1.34, 1.34);
  });
  m.scope("cross members", () => {
    for (const x of [-5.6, -2.8, 0, 2.8, 5.6]) c.box("frameDark", x - 0.06, x + 0.06, 0.82, 1.15, -1.34, 1.34);
  });
  for (const s of [1, -1])
    m.scope(sideName(s), () => {
      m.scope("sole bar", () => c.sideBox("frame", s, -BEAM_IN - 0.04, BEAM_IN + 0.04, 0.86, 1.17, 1.34, 1.46));
      // the fishbelly between the bogies: deep to 0.45 m over 13.2 m, tapering over 0.8 m (photos)
      m.scope("fishbelly", () => c.sideSweep("frame", [[-7.4, 0.9], [-6.6, 0.45], [6.6, 0.45], [7.4, 0.9]], ...(s > 0 ? [1.36, 1.45] : [-1.45, -1.36]) as [number, number]));
      m.scope("bottom flange", () => c.sideBox("frameDark", s, -6.6, 6.6, 0.43, 0.47, 1.3, 1.47));
      // the walls' running rail along the sole bar
      m.scope("wall rail", () => c.sideBox("steel", s, -WALL_OUT, WALL_OUT, 1.12, 1.19, 1.44, 1.53));
      // the handbrake wheel on the fishbelly (both sides, turned symmetric: +2.7 m on the +z side)
      m.scope("handbrake", () => {
        const x = s * 2.7;
        const [z0, z1] = s > 0 ? [1.46, 1.49] : [-1.49, -1.46];
        m.tube("handbrake", "z", x, 0.72, 0.2, 0.165, z0, z1, 14);
        for (const ang of [0, Math.PI / 3, (2 * Math.PI) / 3]) {
          const [dx, dy] = [Math.cos(ang) * 0.18, Math.sin(ang) * 0.18];
          m.rod("handbrake", [x - dx, 0.72 - dy, (z0 + z1) / 2], [x + dx, 0.72 + dy, (z0 + z1) / 2], 0.012, 4);
        }
      });
    });
  m.scope("brake gear", () => {
    // two 16 in. brake cylinders, the distributor and the load sensor, the reservoir and the brake pipe
    for (const z of [-0.55, 0.55]) c.logX("underframe", -1.6, -0.9, z, 0.66, 0.2, 10);
    c.box("underframe", 0.6, 1.2, 0.5, 0.78, 0.3, 0.7);
    c.box("underframe", 1.5, 1.8, 0.58, 0.78, -0.8, -0.5);
    c.logX("underframe", 2.0, 3.6, -0.75, 0.6, 0.22, 10);
    c.logX("steel", -10.7, 10.7, 0.32, 0.74, 0.035, 6);
    for (const z of [-0.3, 0.3]) c.box("underframe", -7.5, 7.5, 0.7, 0.74, z - 0.02, z + 0.02);
  });
}

// --- the distant model -----------------------------------------------------------------

/** The Habbillns from afar: the aluminium shell with its arcs over the red-brown frame, boards, logo, bogies. */
export function cdCargoHabbillnsLod(params?: ParamValues): MeshBuilder {
  const { livery } = resolveParams(HABBILLNS_PARAMS, params);
  const a = arc();
  const hw: Array<readonly [number, number]> = [[0.86, 1.46], [1.17, 1.46], [FOOT, W], ...a.map(([z, y]) => [y, z] as const).slice(0, -1), [CROWN + 0.07, CROWN_HALF]];
  const side: Array<[number, number, string]> = [[0.86, 1.17, "frame"], [1.17, SPRING, "alu"], [SPRING, CROWN + 0.07, "aluRib"]];
  const p = posts(-WALL_OUT, -WALL_IN);
  const board = (s: number) => ({ u: (s > 0 ? [p[0]!, p[2]!] : [-p[2]!, -p[0]!]) as readonly [number, number], y: [1.36, 3.3] as const, mat: "board", sides: [s], optional: 30 });
  const logo = (s: number) => ({ u: (s > 0 ? [3.0, 5.1] : [-5.1, -3.0]) as readonly [number, number], y: [1.7, 3.0] as const, mat: "emblem", sides: [s], optional: 20 });
  void livery;
  return freightWagonLod({
    palette: { ...BASE, emblem: BASE.logo! },
    shells: [wagonBox(0, -WALL_OUT, WALL_OUT, hw, side, { end: [[0.86, 1.17, "frame"], [1.17, CROWN + 0.07, "endWall"]], roof: "aluRib", sideWindows: [board(1), board(-1), logo(1), logo(-1)] })],
    parts: [
      platesPart(0, "frame", [[-7.4, 0.86], [-6.6, 0.45], [6.6, 0.45], [7.4, 0.86]], 1.41),
      wagonBogies(0, [[-BOGIE, WB], [BOGIE, WB]], 0.86),
      drawGearLod(0, [[-BEAM, -BEAM_IN], [BEAM_IN, BEAM]], 0.84, 1.17, 1.45, "frame"),
      roofBoxPart(0, "frame", -0.12, 0.12, W + 0.03, W + 0.03, 1.17, SPRING, 40),
    ],
  });
}

/** The design (a draft until the user confirms it: not in catalogModels.json). */
export const CD_CARGO_HABBILLNS: ProceduralDesign = {
  id: "proc-vehicle-cd-cargo-habbillns",
  title: "CD Cargo Habbillns",
  build: cdCargoHabbillns,
  buildLod: cdCargoHabbillnsLod,
  params: HABBILLNS_PARAMS,
  // tare 29.84 t (the load adds in the game); 120 km/h empty, 100 km/h at 22.5 t axle load
  game: { weight: 30, power: 0, maxspeed: 120, accel: null },
  catalog: WAGON_CATALOG,
  references: "cd-cargo-habbillns",
};
