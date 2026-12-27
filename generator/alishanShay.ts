// The Alishan Forest Railway's 28-ton Shay No. 25 (Lima, 1914) as it runs at Chiayi: a geared
// steam locomotive for 762 mm track. The boiler lies left of the middle to balance three
// vertical cylinders on the right side ahead of the cab, which turn all eight small wheels
// through a line shaft (alishanShayGear.ts). Its left side shows no machinery at all.
// Measures and sources: alishanShayParts.ts, docs/models/recognisable-steam.md, assets/alishan-shay/.

import type { ProceduralDesign } from "./design.ts";
import type { AnimationTrack, Vec3 } from "./meshCore.ts";
import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import { mirrored, Steam, type Pt } from "./steamParts.ts";
import { STEAM_CATALOG } from "./steamLocos.ts";
import { turned } from "./deSteam01Parts.ts";
import { fitParts, lodBlock, lodNgon, lodPolygon, lodPrism, lodSideBox, LOD_GLASS, type LodPart } from "./lodKit.ts";
import { AXLE_Y, drive, ENGINES, run, SHAFT_Z, truck, TRUCKS } from "./alishanShayGear.ts";
import {
  annulus, BEAM_FOOT, CENTRE, chain, COUPLER, DECK, digits, flankPlate, HALF, peg, pipe, pocket, REAR, roundPlate, SHAY_PALETTE, spun, spunZ, stud, studRing,
} from "./alishanShayParts.ts";

/** The boiler's axis: left of the middle, its height, its radius at the smokebox. */
export const BOILER = { z: -0.2, y: 1.69, r: 0.42 } as const;
const SMOKEBOX = 0.24;
/** The cab's front and rear walls, its half width and eaves; the tank behind it. */
export const CAB = { d0: 4.5, d1: 6.45, half: 0.84, eave: 2.72, notch: 5.12, sill: 1.94 } as const;
const TANK = { d1: 8.08, top: 2.72 } as const;
/** The sheet-iron shelter round the engine: its front, its roof, its back against the boiler. */
const SHELTER = { d0: 3.34, top: 2.1, in: 0.4, out: 1.07 } as const;

// --- deck, beams and draw gear ----------------------------------------------------------------

/** An end beam looking along e (+1 the front), its face at `face`: rivets, the coupler's plate, chains, hose, footboard. */
function beam(t: Steam, e: number, face: number): void {
  const m = t.m;
  const at = (k: number) => face - e * k;
  const n: Vec3 = [e, 0, 0];
  m.scope("beam", () => {
    t.box("paint", face, at(-0.07), BEAM_FOOT, DECK + 0.03, -HALF, HALF);
    for (const z of [-0.93, -0.78, 0.78, 0.93]) for (const y of [0.89, 0.98, 1.07, 1.16]) stud(t, "edge", face, y, z, n, 0.02, 0.014);
    t.box("sheet", at(0.022), at(-0.01), 0.63, 1.0, -0.23, 0.23);
    for (const z of [-0.17, -0.06, 0.06, 0.17]) for (const y of [0.7, 0.78, 0.86, 0.94]) stud(t, "edge", at(0.022), y, z, n, 0.016, 0.012);
    for (const z of [-0.36, 0.36]) for (const y of [0.92, 1.1]) stud(t, "edge", face, y, z, n, 0.018, 0.012);
  });
  pocket(t, e, face);
  m.scope("beam fittings", () => {
    for (const s of [-1, 1]) {
      // the short bracket with its chain, and the long strap down to the footboard
      t.box("black", at(0.035), at(-0.01), 0.74, 1.02, s * 0.52, s * 0.6);
      chain(t, at(0.07), 0.78, s * 0.56, 3);
      t.box("black", at(0.03), at(-0.01), 0.3, 0.94, s * 0.68, s * 0.76);
      t.box("black", at(0.2), at(0.0), 0.262, 0.3, s * 0.69, s * 0.75);
      for (const y of [0.8, 0.97]) stud(t, "edge", at(0.035), y, s * 0.56, n, 0.016, 0.012);
      for (const y of [0.7, 0.8, 0.89]) stud(t, "edge", at(0.03), y, s * 0.72, n, 0.016, 0.012);
    }
    // the slack safety chain from the bracket to the coupler
    pipe(t, "shaft", [[at(0.05), 0.76, e * 0.5], [at(0.1), 0.6, e * 0.38], [at(0.13), 0.5, e * 0.22], [at(0.16), 0.5, e * 0.16]], 0.013, 3);
    t.box("board", at(0.28), at(0.02), 0.3, 0.345, -0.82, 0.82);
    // the brake hose with its red cock, on the left as the engine runs
    const z = -e * 0.33;
    t.box("red", at(0.1), at(0), 0.8, 0.88, z - 0.045, z + 0.045);
    pipe(t, "red", [[at(0.09), 0.87, z], [at(0.13), 0.9, z - e * 0.07], [at(0.13), 0.8, z - e * 0.13]], 0.02, 4);
    pipe(t, "hose", [[at(0.08), 0.82, z], [at(0.2), 0.7, z - e * 0.03], [at(0.24), 0.52, z - e * 0.02], [at(0.18), 0.42, z + e * 0.06]], 0.032, 6);
    t.box("red", at(0.21), at(0.14), 0.37, 0.43, z + e * 0.03, z + e * 0.11);
  });
  m.scope("beam handrail", () => {
    pipe(t, "edge", [[at(0.02), 1.06, -0.72], [at(0.05), 1.14, -0.72], [at(0.05), 1.29, -0.72], [at(0.05), 1.29, 0.72], [at(0.05), 1.14, 0.72], [at(0.02), 1.06, 0.72]], 0.021, 5);
  });
}

function deck(t: Steam): void {
  const m = t.m;
  m.scope("frame", () => {
    // two girders under the boiler, tied between the trucks
    for (const s of [-1, 1]) {
      t.sideBox("dark", s, 0.07, REAR - 0.07, 0.88, 1.17, 0.3, 0.36);
      t.sideBox("dark", s, 2.55, 6.2, 0.62, 0.88, 0.31, 0.35);
    }
    for (const d of [2.3, 3.1, 5.4, 6.5]) t.box("dark", d - 0.04, d + 0.04, 0.9, 1.16, -0.9, d > 2.4 && d < 6 ? 0.42 : 0.9);
  });
  m.scope("deck", () => {
    t.box("black", 0.07, REAR - 0.07, 1.17, DECK, -0.97, 0.42);
    t.box("black", 0.07, 2.27, 1.17, DECK, 0.42, HALF);
    t.box("black", 5.12, REAR - 0.07, 1.17, DECK, 0.42, 0.92);
  });
  m.scope("left girder", () => {
    // the plain riveted channel along the whole left side
    const s = -1;
    t.sideBox("sheet", s, 0.07, REAR - 0.07, 0.84, 1.17, 0.93, 0.958);
    t.sideBox("paint", s, 0.07, REAR - 0.07, 1.17, 1.225, 0.97, HALF + 0.03);
    t.sideBox("paint", s, 0.07, REAR - 0.07, 0.82, 0.845, 0.925, HALF + 0.02);
    const row = (d0: number, d1: number, y: number, step: number) => { for (let d = d0; d < d1; d += step) stud(t, "edge", d, y, s * 0.958, [0, 0, s], 0.018, 0.013); };
    for (const y of [0.93, 1.08]) row(0.2, 8.3, y, 0.42);
    for (const d of [1.7, 6.7]) for (const y of [0.9, 1.0, 1.1]) row(d, d + 0.5, y, 0.15);
    pipe(t, "black", [[1.5, 0.79, -0.9], [6.9, 0.79, -0.9]], 0.022, 5);
  });
  m.scope("lockers", () => {
    // sheet boxes hung under the deck's right edge, two over the front truck, three behind
    for (const [a, b] of [[0.34, 1.18], [1.3, 2.24], [6.2, 6.94], [6.96, 7.68], [7.7, 8.36]] as const) {
      t.box("sheet", a, b, 0.88, 1.17, 0.62, HALF);
      t.box("edge", a + 0.01, b - 0.01, 1.135, 1.15, HALF, HALF + 0.012);
      field(t, "steel", 1, (a + b) / 2 - 0.02, (a + b) / 2 + 0.02, 0.96, 1.04, HALF + 0.006);
    }
    t.box("edge", 6.2, 8.38, DECK - 0.04, DECK + 0.012, 0.92, HALF + 0.02);
  });
}

// --- boiler -----------------------------------------------------------------------------------

function boiler(t: Steam): void {
  const m = t.m;
  const { z, y, r } = BOILER;
  m.scope("smokebox", () => {
    turned(t, "smokebox", [[SMOKEBOX, r], [1.5, r]], z, y, 22, [true, false]);
    turned(t, "door", [[SMOKEBOX - 0.012, r + 0.012], [SMOKEBOX + 0.05, r + 0.012]], z, y, 22);
    turned(t, "edge", [[1.46, r + 0.008], [1.52, r + 0.008]], z, y, 22);
    studRing(t, "edge", SMOKEBOX - 0.012, y, z, r - 0.035, 14, 0.016, 1, 0.1);
    // the saddle on the deck
    t.box("black", 0.45, 1.3, DECK, y - 0.3, z - 0.27, z + 0.27);
  });
  m.scope("barrel", () => {
    turned(t, "paint", [[1.5, r - 0.012], [2.45, r - 0.012], [3.35, r + 0.05], [5.0, r + 0.05]], z, y, 22, [false, true]);
    for (const [d, q] of [[2.45, r], [3.35, r + 0.062]] as const) turned(t, "edge", [[d - 0.02, q], [d + 0.02, q]], z, y, 22);
    for (const d of [2.6, 3.6]) t.box("black", d - 0.1, d + 0.1, DECK, y - 0.3, z - 0.3, z + 0.3);
    for (const [d, a] of [[2.9, 0.15], [3.15, -0.75]] as const) {
      // washout plugs low on the left flank
      const q = r + 0.02;
      const c: Vec3 = [t.X(d), y + q * Math.sin(a), z - q * Math.cos(a)];
      m.rod("edge", c, [c[0], c[1] + 0.05 * Math.sin(a), c[2] - 0.05 * Math.cos(a)], 0.05, 8);
    }
  });
  m.scope("smokebox door", () => {
    // a wide bolted ring, a round-shouldered door in it, the number plate on its crown
    turned(t, "door", [[SMOKEBOX - 0.045, 0.325], [SMOKEBOX - 0.01, 0.345]], z, y, 22, [true, false]);
    turned(t, "smokebox", [[0.06, 0.1], [0.075, 0.19], [0.12, 0.245], [0.16, 0.262], [SMOKEBOX - 0.045, 0.27]], z, y, 22, [true, false]);
    for (let k = 0; k < 6; k++) {
      const a = 0.35 + (k * Math.PI) / 3;
      t.cylX("edge", SMOKEBOX - 0.1, SMOKEBOX - 0.01, z + 0.335 * Math.cos(a), y + 0.335 * Math.sin(a), 0.026, 6);
    }
    for (const dy of [-0.17, 0.17]) {
      t.box("edge", SMOKEBOX - 0.095, SMOKEBOX - 0.04, y + dy - 0.022, y + dy + 0.022, z - 0.4, z - 0.12);
      peg(t, "edge", SMOKEBOX - 0.07, z - 0.4, y + dy - 0.05, y + dy + 0.05, 0.036, 8);
      t.box("edge", SMOKEBOX - 0.07, SMOKEBOX, y + dy - 0.03, y + dy + 0.03, z - 0.415, z - 0.385);
    }
  });
  m.scope("number plate", () => roundPlate(t, 0.044, y, z, 0.19));
  m.scope("headlamp", () => {
    const [ly, lz] = [2.22, z - 0.06];
    t.box("edge", 0.16, SMOKEBOX + 0.02, 2.03, 2.1, z - 0.2, z + 0.14);
    t.box("edge", 0.22, 0.3, 2.1, 2.155, lz - 0.025, lz + 0.025);
    turned(t, "black", [[0.17, 0.076], [0.25, 0.074], [0.31, 0.045]], lz, ly, 10, [false, true]);
    annulus(t, "steel", 0.17, lz, ly, 0.076, 0.062, 10, 1);
    t.cylX("lampHead", 0.174, 0.2, lz, ly, 0.068, 10);
    // its cable looped down the left of the smokebox
    pipe(t, "hose", [[0.28, 2.15, lz - 0.05], [0.3, 2.17, z - 0.2], [0.36, 2.0, z - 0.4], [0.4, 1.7, z - 0.47], [0.4, 1.25, z - 0.44]], 0.017, 3);
  });
}

function chimneyAndDomes(t: Steam): void {
  const m = t.m;
  const { z, y } = BOILER;
  const top = 2.94;
  m.emit("smoke", [t.X(0.72), top, z], 0.29);
  m.scope("chimney", () => {
    spun(t, "smokebox", 0.72, z, [[y + 0.3, 0.33], [y + 0.43, 0.3], [2.2, 0.235]], 20, false);
    spun(t, "smokebox", 0.72, z, [[2.2, 0.225], [top - 0.015, 0.318]], 24, false);
    spun(t, "edge", 0.72, z, [[2.195, 0.24], [2.225, 0.24]], 24);
    // the thin rim, and the bore
    spun(t, "edge", 0.72, z, [[top - 0.022, 0.33], [top, 0.33]], 24, false);
    const P = (r: number, k: number, h: number): Vec3 => { const a = (k * Math.PI) / 12; return [t.X(0.72) + r * Math.cos(a), h, z + r * Math.sin(a)]; };
    const lip: Vec3[] = [], under: Vec3[] = [], floor: Vec3[] = [];
    for (let k = 0; k < 24; k++) {
      lip.push(P(0.33, k, top), P(0.33, k + 1, top), P(0.3, k + 1, top), P(0.33, k, top), P(0.3, k + 1, top), P(0.3, k, top));
      under.push(P(0.33, k, top - 0.022), P(0.33, k + 1, top - 0.022), P(0.31, k + 1, top - 0.022), P(0.33, k, top - 0.022), P(0.31, k + 1, top - 0.022), P(0.31, k, top - 0.022));
      const a = ((k + 0.5) * Math.PI) / 12;
      m.facets("dark", [P(0.3, k, top), P(0.3, k + 1, top), P(0.27, k + 1, top - 0.28), P(0.3, k, top), P(0.27, k + 1, top - 0.28), P(0.27, k, top - 0.28)], [-Math.cos(a), 0, -Math.sin(a)]);
      if (k > 0 && k < 23) floor.push(P(0.27, 0, top - 0.28), P(0.27, k, top - 0.28), P(0.27, k + 1, top - 0.28));
    }
    m.facets("edge", lip, [0, 1, 0]);
    m.facets("edge", under, [0, -1, 0]);
    m.facets("dark", floor, [0, 1, 0]);
  });
  m.scope("domes", () => {
    const dome = (d: number, crown: number, r: number) => {
      spun(t, "paint", d, z, [[y + 0.26, r + 0.07], [y + 0.4, r + 0.055], [y + 0.5, r]], 16, false);
      spun(t, "paint", d, z, [[y + 0.5, r], [crown - r * 0.75, r], [crown - r * 0.42, r * 0.88], [crown - r * 0.13, r * 0.58], [crown, 0.03]], 16);
    };
    dome(2.06, 2.93, 0.276);
    dome(3.0, 2.92, 0.315);
    // the filler on the front one's crown
    spun(t, "edge", 2.06, z, [[2.88, 0.1], [2.96, 0.1], [2.985, 0.06]], 12);
  });
  m.scope("drum", () => {
    // the drum across the boiler behind the chimney: bolted flanges, domed ends, on a saddle
    const [d, dy, r] = [1.14, 2.39, 0.2];
    spunZ(t, "paint", d, dy, [[z - 0.64, r], [z + 0.64, r]], 16, false);
    for (const s of [-1, 1]) {
      spunZ(t, "edge", d, dy, [[z + s * 0.62, r + 0.025], [z + s * 0.665, r + 0.025]], 16, true);
      spunZ(t, "paint", d, dy, [[z + s * 0.665, r - 0.01], [z + s * 0.73, r * 0.82], [z + s * 0.77, r * 0.48], [z + s * 0.785, 0.02]], 16, false);
      for (let k = 0; k < 12; k++) { const a = (k * Math.PI) / 6; stud(t, "steel", d + (r + 0.004) * Math.cos(a), dy + (r + 0.004) * Math.sin(a), z + s * 0.665, [0, 0, s], 0.014, 0.016); }
      t.box("paint", d - 0.13, d + 0.13, 2.0, 2.24, z + s * 0.2 - 0.05, z + s * 0.2 + 0.05);
    }
  });
  m.scope("drum pipes", () => {
    const P = (material: string, pts: ReadonlyArray<readonly [number, number, number]>, r: number) => pipe(t, material, pts, r, 6);
    // over the right end and down ahead of it; on the left two run down to the deck and the boiler
    P("paint", [[1.12, 2.56, 0.42], [1.08, 2.66, 0.42], [0.76, 2.68, 0.42], [0.62, 2.6, 0.42], [0.58, 2.45, 0.42], [0.58, 1.66, 0.42]], 0.042);
    P("edge", [[0.58, 1.9, 0.42], [0.58, 1.84, 0.42]], 0.058);
    P("paint", [[1.12, 2.56, -0.86], [1.1, 2.66, -0.86], [0.98, 2.66, -0.86], [0.94, 2.58, -0.86], [0.94, DECK, -0.86]], 0.042);
    P("paint", [[1.2, 2.24, -0.9], [1.2, 1.62, -0.9], [1.22, 1.53, -0.82], [1.24, 1.53, -0.6]], 0.034);
    P("edge", [[0.94, 1.32, -0.86], [0.94, 1.26, -0.86]], 0.058);
  });
}

// --- along the sides --------------------------------------------------------------------------

function rightFittings(t: Steam): void {
  const m = t.m;
  m.scope("air reservoir", () => {
    const [z, y, r] = [0.735, 1.527, 0.254];
    turned(t, "paint", [[0.36, 0.06], [0.41, 0.17], [0.5, 0.243], [0.5, r], [2.02, r], [2.02, 0.243], [2.1, 0.13]], z, y, 18);
    turned(t, "edge", [[0.49, r + 0.006], [0.52, r + 0.006]], z, y, 18);
    for (const d of [0.92, 1.78]) {
      turned(t, "edge", [[d - 0.03, r + 0.01], [d + 0.03, r + 0.01]], z, y, 18);
      t.box("black", d - 0.05, d + 0.05, DECK, y - 0.12, z - 0.2, z + 0.2);
    }
    // the drain and the valve pipes at its front
    pipe(t, "edge", [[0.4, y, z], [0.31, y, z], [0.29, 1.47, z - 0.02], [0.24, DECK, z - 0.1]], 0.026, 6);
    pipe(t, "edge", [[0.28, 1.42, z - 0.03], [0.3, 1.5, 0.45], [0.42, 1.68, 0.36], [0.66, 1.68, 0.3]], 0.028, 6);
    t.box("edge", 0.25, 0.33, 1.4, 1.48, 0.5, 0.6);
    t.cylY("steel", 0.29, 0.55, 1.48, 1.56, 0.03, 6);
  });
  m.scope("air pump", () => {
    const [d, z] = [2.76, 0.76];
    spun(t, "sheet", d, z, [[1.19, 0.2], [1.225, 0.2], [1.226, 0.185], [1.5, 0.185], [1.501, 0.205], [1.54, 0.205]], 16);
    t.cylY("black", d, z, 0.98, 1.2, 0.09, 10, false);
    // the finned air cylinder below
    spun(t, "black", d, z, [[0.6, 0.12], [0.62, 0.165], [1.0, 0.165]], 14);
    for (let k = 0; k < 5; k++) peg(t, "edge", d, z, 0.64 + k * 0.07, 0.668 + k * 0.07, 0.195, 11);
    m.cap("black", ngon(14, 0.12, 0, t.X(d), z), 0.6, false);
    m.cap("sheet", ngon(16, 0.2, 0, t.X(d), z), 1.19, false);
    t.box("sheet", d - 0.1, d + 0.1, 1.54, 1.63, z - 0.09, z + 0.09);
    t.cylX("sheet", d - 0.13, d + 0.08, z + 0.02, 1.66, 0.065, 10);
    t.cylY("brass", d + 0.15, z + 0.08, 1.54, 1.65, 0.025, 6);
    for (const [k, x] of [[0, 0.2], [1, 0.225]] as const) pipe(t, "copper", [[d + 0.12 - k * 0.24, 1.2, z + 0.16], [d + x - k * 0.42, 1.1, z + 0.19], [d + x - k * 0.42, 0.66, z + 0.19]], 0.013, 3);
    pipe(t, "steel", [[d + 0.02, 1.7, z], [d + 0.05, 1.9, z - 0.06], [d + 0.1, 2.08, z - 0.2], [d + 0.35, 2.1, z - 0.5]], 0.026, 6);
    // its bracket to the frame
    t.box("black", d - 0.12, d + 0.12, 0.93, 1.24, 0.34, z - 0.12);
  });
  m.scope("reach rod", () => {
    pipe(t, "shaft", [[4.5, 2.2, 0.36], [2.15, 2.33, 0.12]], 0.014, 4);
    t.box("edge", 2.1, 2.2, 2.05, 2.36, 0.08, 0.13);
    // the main steam pipe's elbow from the boiler to the engine
    pipe(t, "paint", [[2.86, 1.86, 0.18], [2.9, 1.9, 0.34], [3.05, 1.98, 0.42], [3.42, 1.99, 0.5]], 0.062, 8);
    pipe(t, "edge", [[2.855, 1.855, 0.17], [2.865, 1.865, 0.23]], 0.1, 10);
  });
}

function leftFittings(t: Steam): void {
  const m = t.m;
  m.scope("lubricator", () => {
    const [d, z] = [3.55, -0.84];
    spun(t, "sheet", d, z, [[1.66, 0.04], [1.7, 0.058], [2.1, 0.058], [2.14, 0.03]], 10);
    spun(t, "edge", d, z, [[DECK, 0.05], [1.26, 0.022], [1.66, 0.022]], 8, false);
    m.cap("sheet", ngon(10, 0.04, 0, t.X(d), z), 1.66, false);
    for (const y of [1.4, 1.58]) peg(t, "steel", d, z, y, y + 0.05, 0.036, 7);
    pipe(t, "copper", [[d, 2.13, z], [d - 0.05, 2.24, z + 0.02], [d - 0.2, 2.24, z + 0.1], [d - 0.3, 2.0, z + 0.27]], 0.013, 3);
    pipe(t, "steel", [[d, 1.72, z], [d + 0.95, 1.72, z + 0.14]], 0.016, 3);
  });
  m.scope("left pipes", () => {
    pipe(t, "steel", [[1.5, 1.98, -0.56], [4.5, 2.06, -0.62]], 0.018, 4);
    for (const d of [2.4, 3.5]) t.box("edge", d - 0.012, d + 0.012, 1.98, 2.04, -0.59, -0.4);
    pipe(t, "edge", [[2.0, DECK, -0.8], [2.0, 1.5, -0.8], [2.05, 1.6, -0.74], [2.1, 1.62, -0.56]], 0.026, 5);
    t.cylY("edge", 2.0, -0.8, 1.36, 1.44, 0.045, 8);
  });
}

// --- the engine -------------------------------------------------------------------------------

/** The crankcase's outer or inner wall at z facing k: three arches between four piers. */
function arches(t: Steam, z: number, k: number): void {
  const [y0, spring, y1] = [0.26, 0.5, 0.79];
  const [from, to] = [ENGINES[0] - 0.29, ENGINES[2] + 0.29];
  const P = (d: number, y: number): Vec3 => [t.X(d), y, z];
  const pts: Vec3[] = [];
  const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3) => { pts.push(a, b, c, a, c, d); };
  const r = 0.165, N = 8;
  let edge: number = from;
  for (const d of ENGINES) {
    quad(P(edge, y0), P(d - r, y0), P(d - r, y1), P(edge, y1));
    for (let i = 0; i < N; i++) {
      const [a, b] = [Math.PI - (i * Math.PI) / N, Math.PI - ((i + 1) * Math.PI) / N];
      const [xa, xb] = [d + r * Math.cos(a), d + r * Math.cos(b)];
      quad(P(xa, spring + r * Math.sin(a)), P(xb, spring + r * Math.sin(b)), P(xb, y1), P(xa, y1));
    }
    edge = d + r;
  }
  quad(P(edge, y0), P(to, y0), P(to, y1), P(edge, y1));
  t.m.facets("paint", pts, [0, 0, k]);
}

function engine(t: Steam): void {
  const m = t.m;
  const Z = SHAFT_Z;
  const [from, to] = [ENGINES[0] - 0.29, ENGINES[2] + 0.29];
  m.scope("crankcase", () => {
    const [zi, zo] = [1.16, 1.2];
    arches(t, zo, 1);
    arches(t, zi, -1);
    const r = 0.165, N = 8;
    // the soffits of the arches and the four feet
    for (const d of ENGINES) {
      const line: Pt[] = [[d - r, 0.26]];
      for (let i = 0; i <= N; i++) { const a = Math.PI - (i * Math.PI) / N; line.push([d + r * Math.cos(a), 0.5 + r * Math.sin(a)]); }
      line.push([d + r, 0.26]);
      for (let i = 0; i + 1 < line.length; i++) {
        const [a, b] = [line[i]!, line[i + 1]!];
        const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as const;
        m.facets("edge", [[t.X(a[0]), a[1], zi], [t.X(b[0]), b[1], zi], [t.X(b[0]), b[1], zo], [t.X(a[0]), a[1], zi], [t.X(b[0]), b[1], zo], [t.X(a[0]), a[1], zo]], [mid[0] - d, Math.min(0, 0.5 - mid[1]), 0]);
      }
    }
    for (const [d, e] of [[from, 1], [to, -1]] as const) m.facets("paint", [[t.X(d), 0.26, zi], [t.X(d), 0.26, zo], [t.X(d), 0.79, zo], [t.X(d), 0.26, zi], [t.X(d), 0.79, zo], [t.X(d), 0.79, zi]], [e, 0, 0]);
    let edge: number = from;
    for (const d of [...ENGINES, to + r]) {
      m.facets("paint", [[t.X(edge), 0.26, zi], [t.X(d - r), 0.26, zi], [t.X(d - r), 0.26, zo], [t.X(edge), 0.26, zi], [t.X(d - r), 0.26, zo], [t.X(edge), 0.26, zo]], [0, -1, 0]);
      edge = d + r;
    }
    // the bed on top, open over the cranks, and its back rail to the frame
    t.box("paint", from - 0.02, to + 0.02, 0.79, 0.84, 1.08, 1.215);
    t.box("black", from, to, 0.79, 0.84, 0.42, 0.86);
    t.box("black", from, to, 0.26, 0.79, 0.735, 0.765);
    for (const d of [from, ENGINES[0] + 0.225, ENGINES[1] + 0.225, to - 0.05]) t.box("black", d, d + 0.05, 0.79, 0.835, 0.86, 1.08);
  });
  for (const d of ENGINES)
    m.scope("cylinder", () => {
      // the standard: two tapered legs with the crosshead between them
      for (const e of [-1, 1]) m.slab("sheet", [[t.X(d + e * 0.155), 0.84, Z + 0.1], [t.X(d + e * 0.11), 0.84, Z + 0.1], [t.X(d + e * 0.07), 1.44, Z + 0.1], [t.X(d + e * 0.12), 1.44, Z + 0.1]], [0, 0, -0.2]);
      // the cylinder on it, bolted heads, and the valve chest on its front side
      const [y0, y1] = [1.44, 1.88];
      m.cap("black", ngon(12, 0.148, 0, t.X(d), Z), y0, false);
      spun(t, "chest", d, Z, [[y0, 0.148], [y0 + 0.035, 0.148], [y0 + 0.036, 0.132], [y1 - 0.045, 0.132], [y1 - 0.044, 0.15], [y1, 0.15]], 12);
      for (let k = 0; k < 6; k++) { const a = (k * Math.PI) / 3 + 0.2; stud(t, "edge", d + 0.118 * Math.cos(a), y1, Z + 0.118 * Math.sin(a), [0, 1, 0], 0.014, 0.014); }
      t.box("chest", d - 0.265, d - 0.1, 1.49, 1.8, Z - 0.1, Z + 0.135);
      for (const y of [1.53, 1.76]) for (const x of [-0.245, -0.12]) stud(t, "edge", d + x, y, Z + 0.135, [0, 0, 1], 0.012, 0.01);
      t.cylY("steel", d - 0.18, Z, 1.16, 1.49, 0.016, 5, false);
      // oil boxes and copper pipes
      t.box("brass", d - 0.24, d - 0.1, 1.33, 1.4, Z + 0.1, Z + 0.15);
      t.cylY("brass", d - 0.2, Z + 0.09, 1.8, 1.88, 0.022, 6);
      pipe(t, "copper", [[d + 0.01, 1.86, Z + 0.16], [d + 0.0, 1.5, Z + 0.17], [d + 0.03, 1.42, Z + 0.13], [d + 0.09, 0.86, Z + 0.13]], 0.011, 3);
      pipe(t, "copper", [[d - 0.14, 1.34, Z + 0.13], [d - 0.05, 1.28, Z + 0.14], [d + 0.06, 0.86, Z + 0.14]], 0.011, 3);
      // the link motion ahead of the cylinder: the link and its two rods up from the eccentrics
      t.box("steel", d - 0.2, d - 0.17, 1.0, 1.2, Z - 0.09, Z + 0.06);
    });
  m.scope("engine rods", () => {
    // the oil line across the chests, the reverse shaft on its bearings
    pipe(t, "steel", [[from - 0.04, 1.67, Z + 0.165], [to + 0.05, 1.67, Z + 0.165]], 0.012, 4);
    pipe(t, "shaft", [[from - 0.08, 0.98, Z + 0.17], [to + 0.12, 0.98, Z + 0.17]], 0.028, 6);
    for (const d of ENGINES) t.cylX("shaft", d + 0.05, d + 0.12, Z + 0.17, 0.98, 0.048, 8);
    t.box("brass", ENGINES[2] - 0.09, ENGINES[2] + 0.09, 0.88, 0.95, Z + 0.16, Z + 0.215);
  });
  m.scope("reversing levers", () => {
    // the two long rods crossing ahead of the front cylinder, painted red
    for (const [a, b, z] of [[from - 0.04, from - 0.13, Z + 0.02], [from - 0.02, from + 0.09, Z + 0.06]] as const) sidePlateBar(t, "red", [a, 0.55], [b, 1.18], 0.016, z);
    t.box("red", from - 0.07, from + 0.0, 0.47, 0.57, Z + 0.02, Z + 0.1);
  });
  m.scope("shelter", () => {
    const { d0, top, in: zi, out: zo } = SHELTER;
    const c = 0.13;
    // the roof bent down into the front wall
    const line: Pt[] = [[d0, 1.2], [d0, top - c], [d0 + 0.04, top - 0.04], [d0 + c, top], [CAB.d0, top]];
    const inner: Pt[] = [[d0 + 0.025, 1.2], [d0 + 0.025, top - c], [d0 + 0.058, top - 0.058], [d0 + c, top - 0.025], [CAB.d0, top - 0.025]];
    const V = (p: Pt, z: number): Vec3 => [t.X(p[0]), p[1], z];
    for (let i = 0; i + 1 < line.length; i++) {
      const [a, b, p, q] = [line[i]!, line[i + 1]!, inner[i]!, inner[i + 1]!];
      const n: Vec3 = [b[1] - a[1], b[0] - a[0], 0];
      m.facets("sheet", [V(a, zi), V(b, zi), V(b, zo), V(a, zi), V(b, zo), V(a, zo)], n);
      m.facets("dark", [V(p, zi), V(q, zi), V(q, zo), V(p, zi), V(q, zo), V(p, zo)], [-n[0], -n[1], 0]);
      for (const [z, k] of [[zi, -1], [zo, 1]] as const) m.facets("edge", [V(a, z), V(b, z), V(q, z), V(a, z), V(q, z), V(p, z)], [0, 0, k]);
    }
    m.facets("edge", [V(line[0]!, zi), V(inner[0]!, zi), V(inner[0]!, zo), V(line[0]!, zi), V(inner[0]!, zo), V(line[0]!, zo)], [0, -1, 0]);
    m.facets("edge", [V(line[4]!, 0.8), V(line[4]!, zo), V(inner[4]!, zo), V(line[4]!, 0.8), V(inner[4]!, zo), V(inner[4]!, 0.8)], [-1, 0, 0]);
    // the dark back plate between engine and boiler
    t.box("dark", d0 + 0.026, CAB.notch, 0.845, top - 0.026, 0.405, 0.43);
  });
}

/** A flat bar standing across the engine's side: from a to b in (d, y), w wide each way, 3 cm thick outward from z. */
function sidePlateBar(t: Steam, material: string, a: Pt, b: Pt, w: number, z: number): void {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [nx, ny] = [(-(b[1] - a[1]) / L) * w, ((b[0] - a[0]) / L) * w];
  t.m.slab(material, [[t.X(a[0] + nx), a[1] + ny, z + 0.03], [t.X(a[0] - nx), a[1] - ny, z + 0.03], [t.X(b[0] - nx), b[1] - ny, z + 0.03], [t.X(b[0] + nx), b[1] + ny, z + 0.03]], [0, 0, -0.03]);
}

// --- cab and tank -----------------------------------------------------------------------------

type Hole = readonly [number, number, number, number]; // u0, u1, y0, y1

/** A thin wall over u0..u1, y0..y1 with rectangular holes in it (no two over the same u): boxes through `put`. */
function wall(u0: number, u1: number, y0: number, y1: number, holes: readonly Hole[], put: (a: number, b: number, c: number, d: number) => void): void {
  let u = u0;
  for (const h of holes) {
    if (h[0] > u) put(u, h[0], y0, y1);
    if (h[2] > y0) put(h[0], h[1], y0, h[2]);
    if (h[3] < y1) put(h[0], h[1], h[3], y1);
    u = h[1];
  }
  if (u < u1) put(u, u1, y0, y1);
}

/** A flat rectangle on side s at |z| = z, facing out. */
function field(t: Steam, material: string, s: number, d0: number, d1: number, y0: number, y1: number, z: number): void {
  const P = (d: number, y: number): Vec3 => [t.X(d), y, s * z];
  t.m.facets(material, [P(d0, y0), P(d1, y0), P(d1, y1), P(d0, y0), P(d1, y1), P(d0, y1)], [0, 0, s]);
}

/** The side window's two sashes and the doorway, along d. */
const SASH = { d: [4.74, 5.2, 5.66], y: [2.04, 2.58] } as const;
const DOOR = { d: [5.9, 6.4], y: [DECK + 0.02, 2.56] } as const;
/** The front wall's four windows across z: the outer two hinge up as visors. */
const FRONT_PANES: readonly Hole[] = [[-0.78, -0.45, 2.27, 2.56], [-0.3, -0.05, 2.27, 2.56], [0.1, 0.35, 2.27, 2.56], [0.45, 0.78, 2.27, 2.56]];

function cab(t: Steam): void {
  const m = t.m;
  const { d0, d1, half, eave, notch, sill } = CAB;
  const T = 0.035;
  m.scope("cab sides", () => {
    for (const s of [-1, 1]) {
      const put = (a: number, b: number, c: number, d: number) => t.sideBox("sheet", s, a, b, c, d, half - T, half);
      const holes: Hole[] = [[SASH.d[0], SASH.d[2], SASH.y[0], SASH.y[1]], [DOOR.d[0], DOOR.d[1], DECK, DOOR.y[1]]];
      // on the right the wall ends over the engine, whose rear cylinder stands under the window
      if (s > 0) {
        wall(d0, d1, sill, eave, [holes[0]!, [DOOR.d[0], DOOR.d[1], sill, DOOR.y[1]]], put);
        put(notch, DOOR.d[0], DECK, sill);
        put(DOOR.d[1], d1, DECK, sill);
        t.box("sheet", notch, notch + T, DECK, sill, 0.425, half - T);
        t.box("sheet", d0, notch + T, sill, sill + 0.03, 0.4, half - T);
      } else wall(d0, d1, DECK, eave, holes, put);
      // rails and posts of the framing, and the window's sashes with their bars
      const f = half + 0.012;
      t.sideBox("edge", s, d0 + 0.05, DOOR.d[0] - 0.03, SASH.y[0] - 0.05, SASH.y[0], half, half + 0.03);
      t.sideBox("paint", s, d0, d0 + 0.05, s > 0 ? sill : DECK, eave - 0.04, half, f);
      t.sideBox("paint", s, DOOR.d[0] - 0.05, DOOR.d[0], DECK, eave - 0.04, half, f);
      t.sideBox("paint", s, SASH.d[2] + 0.02, SASH.d[2] + 0.06, SASH.y[0], eave - 0.04, half, f);
      const [w0, w1] = [half - T + 0.005, half - 0.004];
      for (let i = 0; i < 2; i++) {
        const [a, b] = [SASH.d[i]!, SASH.d[i + 1]!];
        const [y0, y1] = SASH.y;
        for (const [p, q, u, v] of [[a, a + 0.035, y0, y1], [b - 0.035, b, y0, y1], [a + 0.035, b - 0.035, y0, y0 + 0.035], [a + 0.035, b - 0.035, y1 - 0.035, y1]] as ReadonlyArray<readonly [number, number, number, number]>) field(t, "paint", s, p, q, u, v, w1);
        t.sideBox("pane", s, a, b, y0, y1, w0, w0 + 0.013);
        const [c, h] = [(a + b) / 2, (y0 + y1) / 2];
        field(t, "paint", s, c - 0.012, c + 0.012, y0 + 0.035, y1 - 0.035, w1 - 0.006);
        for (const [p, q] of [[a + 0.035, c - 0.012], [c + 0.012, b - 0.035]] as ReadonlyArray<readonly [number, number]>) field(t, "paint", s, p, q, h - 0.012, h + 0.012, w1 - 0.006);
      }
      // the panel with the number plate
      t.sideBox("paint", s, s > 0 ? notch + 0.12 : d0 + 0.14, s > 0 ? DOOR.d[0] - 0.12 : 5.2, s > 0 ? 1.36 : 1.24, s > 0 ? 1.86 : 1.7, half, half + 0.008);
      // the plate stands under the window's rear sash on the right, near the front post on the left
      if (s > 0) flankPlate(t, s, 5.46, 1.64, half + 0.008);
      else flankPlate(t, s, 4.88, 1.42, half + 0.008);
      for (const x of [DOOR.d[0] - 0.02, DOOR.d[1] + 0.04]) pipe(t, "shaft", [[x, 1.3, s * (half + 0.01)], [x, 1.33, s * (half + 0.06)], [x, 2.02, s * (half + 0.06)], [x, 2.05, s * (half + 0.01)]], 0.016, 4);
      // the steps under the doorway, clear of the locker behind them
      if (s > 0) {
        t.sideBox("board", s, 5.72, 6.16, 0.93, 0.96, 0.8, 1.02);
        t.sideBox("board", s, 5.72, 6.16, 0.63, 0.66, 0.86, 1.04);
        for (const x of [5.74, 6.12]) t.sideBox("black", s, x, x + 0.025, 0.63, 1.17, 0.86, 0.885);
      }
    }
  });
  m.scope("cab front", () => {
    const put = (a: number, b: number, c: number, d: number) => t.box("sheet", d0, d0 + T, c, d, a, b);
    wall(-half + T, half - T, 2.13, 2.62, FRONT_PANES, put);
    put(-half + T, 0.4, DECK, 2.13);
    t.box("sheet", d0, d0 + T, sill + 0.03, 2.13, 0.4, half - T);
    // the arched board under the roof
    m.sweep("sheet", "x", mirrored([[half - T, 2.62], [half - T, eave - 0.02], [0.6, 2.77], [0.32, 2.815], [0, 2.83]]), t.X(d0 + T), mirrored([[half - T, 2.62], [half - T, eave - 0.02], [0.6, 2.77], [0.32, 2.815], [0, 2.83]]), t.X(d0), true);
    for (const [i, [a, b, y0, y1]] of FRONT_PANES.entries()) {
      const outer = i === 0 || i === 3;
      if (outer) {
        // hinged up as a visor: its frame and pane stand out from the wall's head
        const P = (z: number, k: number, up: number): Vec3 => [t.X(d0 - 0.015 - k * 0.94) + up * 0.33, y1 + 0.01 - k * 0.33 + up * 0.94, z];
        const L = 0.27;
        for (const [p, q, u, v] of [[a, a + 0.03, 0, L], [b - 0.03, b, 0, L], [a + 0.03, b - 0.03, 0, 0.03], [a + 0.03, b - 0.03, L - 0.03, L]] as ReadonlyArray<readonly [number, number, number, number]>) m.slab("paint", [P(p, u, 0.012), P(q, u, 0.012), P(q, v, 0.012), P(p, v, 0.012)], [-0.33 * 0.016, -0.94 * 0.016, 0]);
        m.slab("pane", [P(a + 0.03, 0.03, 0.006), P(b - 0.03, 0.03, 0.006), P(b - 0.03, L - 0.03, 0.006), P(a + 0.03, L - 0.03, 0.006)], [-0.33 * 0.005, -0.94 * 0.005, 0]);
      } else {
        const P = (z: number, y: number): Vec3 => [t.X(d0 - 0.004), y, z];
        const o = [P(a, y0), P(b, y0), P(b, y1), P(a, y1)], q = [P(a + 0.03, y0 + 0.03), P(b - 0.03, y0 + 0.03), P(b - 0.03, y1 - 0.03), P(a + 0.03, y1 - 0.03)];
        m.facets("paint", [0, 1, 2, 3].flatMap((k) => { const n = (k + 1) % 4; return [o[k]!, o[n]!, q[n]!, o[k]!, q[n]!, q[k]!]; }), [1, 0, 0]);
        t.box("pane", d0 + 0.004, d0 + 0.012, y0, y1, a, b);
      }
    }
  });
  m.scope("footplate", () => {
    t.box("board", notch + T, d1 - 0.03, DECK, DECK + 0.02, -half + T, half - T);
    // the boiler's back with its fittings, the seat box
    turned(t, "edge", [[4.99, 0.36], [5.04, 0.34]], BOILER.z, BOILER.y, 16, [false, true]);
    t.box("black", 5.04, 5.1, 1.42, 1.66, BOILER.z - 0.14, BOILER.z + 0.14);
    for (const k of [-0.12, 0.12]) t.cylX("brass", 5.03, 5.08, BOILER.z + k, 1.9, 0.055, 8);
    t.box("wood", 5.45, 5.85, DECK + 0.02, 1.66, 0.4, 0.78);
    // the tank's front, in the dark of the doorways
    t.box("dark", d1 - 0.025, d1 - 0.002, DECK, eave - 0.03, -half + T, half - T);
  });
  m.scope("cab roof", () => {
    archRoof(t, 0.93, 2.735, 0.125, 4.24, 6.5);
    // the raised middle, carried back over the tank
    t.box("paint", 4.42, 7.86, 2.7, 2.89, -0.42, 0.42);
    archRoof(t, 0.55, 2.895, 0.085, 4.2, 8.0);
  });
}

/** An arched roof sheet: half width w, its eaves at y, `rise` up to the crown, from d a to b, 3.5 cm thick. */
function archRoof(t: Steam, w: number, y: number, rise: number, a: number, b: number): void {
  const N = 8, th = 0.035;
  const p = (k: number, off: number): Pt => { const z = -w + (2 * w * k) / N; return [z, y + rise * (1 - (z / w) * (z / w)) + off]; };
  const V = (q: Pt, d: number): Vec3 => [t.X(d), q[1], q[0]];
  const quad = (q0: Vec3, q1: Vec3, q2: Vec3, q3: Vec3, n: Vec3, material = "roof") => t.m.facets(material, [q0, q1, q2, q0, q2, q3], n);
  for (let k = 0; k < N; k++) {
    const [u, v, i, j] = [p(k, 0), p(k + 1, 0), p(k, -th), p(k + 1, -th)];
    quad(V(u, a), V(v, a), V(v, b), V(u, b), [0, 1, 0]);
    quad(V(i, a), V(j, a), V(j, b), V(i, b), [0, -1, 0], "dark");
    quad(V(u, a), V(v, a), V(j, a), V(i, a), [1, 0, 0]);
    quad(V(u, b), V(v, b), V(j, b), V(i, b), [-1, 0, 0]);
  }
  for (const [k, s] of [[0, -1], [N, 1]] as const) quad(V(p(k, 0), a), V(p(k, -th), a), V(p(k, -th), b), V(p(k, 0), b), [0, 0, s]);
}

function tank(t: Steam): void {
  const m = t.m;
  const { half } = CAB;
  const [d0, d1] = [CAB.d1, TANK.d1];
  m.scope("tank", () => {
    // the plain riveted tank with its two round rear corners
    const r = 0.2;
    const ring: Ring = [[t.X(d0), -half], [t.X(d0), half]];
    const corner = (s: number, k: number): [number, number] => { const a = (k * Math.PI) / 8; return [t.X(d1 - r + r * Math.sin(a)), s * (half - r + r * Math.cos(a))]; };
    for (let k = 0; k <= 4; k++) ring.push(corner(1, k));
    for (let k = 4; k >= 0; k--) ring.push(corner(-1, k));
    m.prism("sheet", ring.reverse(), DECK, TANK.top);
    for (const s of [-1, 1]) {
      const n: Vec3 = [0, 0, s];
      const col = (d: number, y0: number, y1: number) => { for (let y = y0; y < y1; y += 0.13) stud(t, "edge", d, y, s * half, n, 0.012, 0.009); };
      const row = (y: number, a: number, b: number) => { for (let d = a; d < b; d += 0.13) stud(t, "edge", d, y, s * half, n, 0.012, 0.009); };
      col(7.84, DECK + 0.05, 2.68);
      row(2.67, 6.52, 7.8);
      t.sideBox("paint", s, 7.5, 7.52, DECK, TANK.top - 0.07, half, half + 0.006);
      t.sideBox("paint", s, 6.98, 7.5, 1.84, 1.855, half, half + 0.006);
      t.sideBox("paint", s, d0, 7.5, DECK, DECK + 0.05, half, half + 0.012);
      pipe(t, "shaft", [[6.52, 1.32, s * (half + 0.005)], [6.52, 1.36, s * (half + 0.05)], [6.52, 1.9, s * (half + 0.05)], [6.52, 1.94, s * (half + 0.005)]], 0.015, 4);
    }
    for (const y of [2.2, 2.67]) for (let z = -0.6; z < 0.61; z += 0.1) stud(t, "edge", d1, y, z, [-1, 0, 0], 0.012, 0.009);
    for (let y = 2.27; y < 2.65; y += 0.13) stud(t, "edge", d1, y, 0, [-1, 0, 0], 0.012, 0.009);
    t.box("edge", 7.93, 7.97, TANK.top, TANK.top + 0.05, -0.32, -0.28);
    t.box("edge", 7.93, 7.97, TANK.top, TANK.top + 0.05, 0.28, 0.32);
    t.box("edge", 7.93, 7.97, TANK.top + 0.05, TANK.top + 0.075, -0.32, 0.32);
  });
  m.scope("oil bunker", () => {
    // the hopper on the tank's back, cut to a gable over the box between its two halves
    const [a, b] = [d1, 8.38];
    const face = (d: number): Vec3[] => {
      const V = (z: number, y: number): Vec3 => [t.X(d), y, z];
      const out: Vec3[] = [];
      for (const s of [-1, 1]) {
        const q = [V(0, 1.86), V(0, 2.13), V(s * 0.64, 2.16), V(s * 0.51, 1.4), V(s * 0.24, 1.4)];
        for (let i = 1; i + 1 < q.length; i++) out.push(q[0]!, q[i]!, q[i + 1]!);
      }
      return out;
    };
    m.facets("hopper", face(b), [-1, 0, 0]);
    const V = (z: number, y: number, d: number): Vec3 => [t.X(d), y, z];
    const strip = (material: string, z0: number, y0: number, z1: number, y1: number, n: Vec3) => m.facets(material, [V(z0, y0, a), V(z1, y1, a), V(z1, y1, b), V(z0, y0, a), V(z1, y1, b), V(z0, y0, b)], n);
    for (const s of [-1, 1]) {
      strip("hopper", 0, 2.13, s * 0.64, 2.16, [0, 1, 0]);
      strip("hopper", s * 0.64, 2.16, s * 0.51, 1.4, [0, 0, s]);
      strip("black", s * 0.51, 1.4, s * 0.24, 1.4, [0, -1, 0]);
      strip("black", s * 0.24, 1.4, 0, 1.86, [0, -1, -s]);
      spun(t, "edge", 8.23, s * 0.42, [[2.13, 0.085], [2.21, 0.085], [2.215, 0.095], [2.235, 0.095], [2.245, 0.02], [2.28, 0.02]], 8);
      t.box("black", 8.28, 8.34, DECK, 1.4, s * 0.4 - 0.03, s * 0.4 + 0.03);
      t.box("black", 8.16, 8.24, 1.96, 2.02, s * 0.6, s * 0.78);
    }
    t.box("paint", d1 + 0.02, 8.3, 1.32, 1.62, -0.17, 0.17);
    t.box("black", d1 + 0.04, 8.28, DECK, 1.32, -0.13, 0.13);
    t.box("edge", b, b + 0.02, 1.84, 1.86, -0.34, 0.34);
    t.box("white", b - 0.004, b + 0.01, 1.9, 2.1, -0.13, 0.13);
    t.box("plate", b, b + 0.014, 1.915, 2.085, -0.115, 0.115);
    digits(t, { end: -1, d: b + 0.018, y: 2.0, z: 0, h: 0.13 });
  });
}

// --- the engine as drawn ----------------------------------------------------------------------

export function alishanShay(): MeshBuilder {
  const t = new Steam(SHAY_PALETTE, CENTRE);
  const m = t.m;
  const tracks: AnimationTrack[] = [];
  m.part("body", [0, 0, 0], () => {
    m.scope("deck", () => deck(t));
    m.scope("front end", () => beam(t, 1, 0));
    m.scope("rear end", () => beam(t, -1, REAR));
    m.scope("boiler", () => boiler(t));
    m.scope("boiler mountings", () => chimneyAndDomes(t));
    m.scope("right side", () => rightFittings(t));
    m.scope("left side", () => leftFittings(t));
    m.scope("engine", () => engine(t));
    m.scope("cab", () => cab(t));
    m.scope("tank and bunker", () => tank(t));
    m.scope("drive", () => drive(t, tracks));
    m.scope("running gear", () => { for (const i of [0, 1]) truck(t, i, tracks); });
  });
  run(m, tracks);
  return m;
}

// --- low level of detail ----------------------------------------------------------------------

/** From afar: the offset boiler with chimney, drum and domes, the reservoir and the engine on the right, cab, tank, two trucks. */
export function alishanShayLod(): MeshBuilder {
  const X = (d: number) => CENTRE - d;
  const { z, y, r } = BOILER;
  const box = (d0: number, d1: number, y0: number, y1: number, z0: number, z1: number, mats: Parameters<typeof lodBlock>[7]) => (m: MeshBuilder) => lodBlock(m, X(d1), X(d0), y0, y1, z0, z1, mats);
  const scoped = (name: string, draw: (m: MeshBuilder) => void, optional?: number): LodPart => ({ ...(optional === undefined ? {} : { optional }), draw: (m) => m.scope(name, () => draw(m)) });
  const barrel = (m: MeshBuilder, material: string, d0: number, d1: number, cz: number, cy: number, q: number, n: number) => {
    const ring = ngon(n, q, Math.PI / n, cz, cy);
    m.sweep(material, "x", ring, X(d1), ring, X(d0), true);
  };
  const parts: LodPart[] = [
    scoped("deck", box(0, REAR, 0.84, DECK, -HALF, HALF, { side: "sheet", bottom: "black" })),
    scoped("boiler", (m) => barrel(m, "paint", 0.12, CAB.d0, z, y, r + 0.02, 8)),
    scoped("number plate", (m) => lodPolygon(m, "plate", lodNgon(6, 0.2, z, y).map(([a, b]): Vec3 => [X(0.1), b, a]), [1, 0, 0]), 90),
    scoped("chimney", (m) => { m.loft("smokebox", ngon(6, 0.23, 0, X(0.72), z), 2.02, ngon(6, 0.33, 0, X(0.72), z), 2.94, true); }),
    scoped("domes", (m) => { for (const [d, q] of [[2.06, 0.27], [3.0, 0.31]] as const) lodPrism(m, "paint", lodNgon(5, q, X(d), z), 2.0, 2.86); }),
    scoped("drum", box(0.98, 1.3, 2.23, 2.55, z - 0.74, z + 0.74, { side: "paint", bottom: "black" })),
    scoped("air reservoir", (m) => barrel(m, "paint", 0.4, 2.08, 0.735, 1.5, 0.26, 6)),
    scoped("engine", box(SHELTER.d0, 4.91, 0.26, SHELTER.top, 0.4, 1.12, { side: "black", top: "sheet" })),
    scoped("air pump", box(2.6, 2.92, 0.62, 1.6, 0.6, 0.94, { side: "black" }), 40),
    scoped("cab", box(CAB.d0, CAB.d1, DECK, CAB.eave, -CAB.half, CAB.half, { side: "sheet", top: "roof" })),
    scoped("cab roof", box(4.24, 8.0, 2.72, 2.95, -0.75, 0.75, { side: "roof", bottom: "dark" })),
    scoped("cab windows", (m) => { for (const s of [-1, 1]) lodPolygon(m, LOD_GLASS, ([[SASH.d[0], SASH.y[0]], [SASH.d[2], SASH.y[0]], [SASH.d[2], SASH.y[1]], [SASH.d[0], SASH.y[1]]] as const).map(([d, h]): Vec3 => [X(d), h, s * (CAB.half + 0.02)]), [0, 0, s]); }, 60),
    scoped("tank", box(CAB.d1, 8.2, DECK, TANK.top, -CAB.half, CAB.half, { side: "sheet" })),
    scoped("running gear", (m) => { for (const [a, b] of TRUCKS) lodSideBox(m, "black", [[X(b + 0.35), 0.06], [X(a - 0.35), 0.06], [X(a - 0.35), 0.84], [X(b + 0.35), 0.84]], -0.86, 1.0); }),
  ];
  return fitParts({ ...SHAY_PALETTE, [LOD_GLASS]: { color: "#6d7c7a", roughness: 0.4 } }, parts, 200);
}

export { AXLE_Y, COUPLER };

/**
 * No. 25: 28 short tons (25.4 t); its power and top speed are not published and stated as
 * estimates (docs/models/recognisable-steam.md).
 */
export const ALISHAN_LOCOS: ProceduralDesign[] = [
  { id: "proc-vehicle-alishan-shay", title: "Alishan Shay", build: alishanShay, buildLod: alishanShayLod, lodTriangles: 200, params: [], game: { weight: 25.4, power: 110, maxspeed: 20, accel: null }, catalog: STEAM_CATALOG, references: "alishan-shay" },
];
