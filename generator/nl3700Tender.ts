// The three-axle tender of the NS 3700 as 3737 carries it (nl3700.ts): the
// flat-sided tank with chamfered top corners, the coal plates standing inboard with
// their concave ends, the curved black scuttle toward the cab, the plate frames
// outside the wheels with their boxes and leaf springs, the red beam and
// "NS / 3737" on the green back sheet. Measured by camera fits on the museum's
// side view, the rear three-quarter view and 3737 at Roosendaal (HUA 151479).
//
// Lengths are metres from the engine's rear end (18.48 m over the buffers of both
// together); y up from the rail top.

import type { Vec3 } from "./meshCore.ts";
import type { LocoSpec } from "./steamLoco.ts";
import type { Pt, Steam } from "./steamParts.ts";
import { ngon } from "./meshBuilder.ts";
import { arcPts, bandLoop, endText, NUMBER, oilLamp, ovalPlate, PALETTE, rivets, sheet, type Station } from "./nl3700Kit.ts";

/** The tender's rear buffer heads behind the engine's rear end. */
export const T_LENGTH = 6.3;
/** The axles 1.85 m apart, wheels 1.22 m. */
export const T_AXLES = [0.87, 2.72, 4.57];
const TANK = [0.02, 5.45] as const;
const SOLE = [1.2, 1.3] as const;
const HALF = 1.38;
/** The tank's sides, and its top from the chamfers' upper edges. */
const SIDE_TOP = 2.69;
const CROWN = 2.83;
const CROWN_Z = 0.87;
const TANK_HALF: Pt[] = [[HALF, SOLE[1]], [HALF, SIDE_TOP], [CROWN_Z, CROWN]];
/** The coal plates: |z|, top edge, and the x range of that edge. */
const PLATE_Z = 1.02;
const PLATE_TOP = 3.38;
const PLATE_X = [0.85, 4.45] as const;
const COAL = { x0: 0.95, x1: 4.2, y: 3.0, half: 0.96, rise: 0.5 };

/** The coal plates' stations: concave quarter curves down to the tank's top at both ends. */
function coalPlate(): Station[] {
  const foot = 2.76;
  const end = (x: number, dir: number, len: number): Station[] => arcPts(0, 0, 1, 1, 0, 90, 6).map(([c, s]): Station => ({
    x: x + dir * len * (1 - c), lo: foot, hi: PLATE_TOP - (PLATE_TOP - foot - 0.02) * s,
  }));
  return [...end(PLATE_X[0], -1, 0.6).reverse(), ...end(PLATE_X[1], 1, 0.88)];
}

/** One side's plate frame: its lower edge dropped round each axle box. */
function framePlate(): Station[] {
  const [hi, mid, low] = [SOLE[0] + 0.01, 0.82, 0.5];
  const out: Station[] = [{ x: 0.3, lo: mid, hi }];
  for (const x of T_AXLES) {
    out.push({ x: x - 0.44, lo: mid, hi }, { x: x - 0.28, lo: low, hi }, { x: x + 0.28, lo: low, hi }, { x: x + 0.44, lo: mid, hi });
  }
  out.push({ x: 5.4, lo: mid, hi });
  return out;
}

function tenderParts(t: Steam): void {
  const m = t.m;
  m.scope("soleplate", () => t.box("black", 0.0, 5.53, SOLE[0], SOLE[1] - 0.003, -1.41, 1.41));
  m.scope("outside frames", () => {
    for (const s of [-1, 1]) {
      sheet(t, "frame", s, framePlate(), 1.07, 0.04);
      for (const x of T_AXLES) {
        // the box between its horns, its cover, and the leaf spring over it
        t.sideBox("black", s, x - 0.23, x - 0.16, 0.44, 1.0, 1.06, 1.16);
        t.sideBox("black", s, x + 0.16, x + 0.23, 0.44, 1.0, 1.06, 1.16);
        t.sideBox("frame", s, x - 0.155, x + 0.155, 0.43, 0.82, 1.06, 1.25);
        t.sideBox("tyre", s, x - 0.1, x + 0.1, 0.5, 0.68, 1.245, 1.262);
        t.sideBox("black", s, x - 0.04, x + 0.04, 0.82, 1.18, 1.06, 1.21);
        m.slab("tyre", ([[x - 0.5, 1.17], [x + 0.5, 1.17], [x + 0.5, 1.13], [x + 0.2, 1.0], [x - 0.2, 1.0], [x - 0.5, 1.13]] as Pt[]).map(([a, y]): Vec3 => [t.X(a), y, s * 1.19]), [0, 0, -s * 0.11]);
      }
      // the step plates at both ends
      for (const [a, b] of [[0.03, 0.27], [5.1, 5.42]] as const) {
        t.sideBox("black", s, a, b, 0.52, SOLE[0], 1.24, 1.27);
        t.sideBox("tyre", s, a - 0.01, b + 0.01, 0.5, 0.53, 1.14, 1.37);
        t.sideBox("tyre", s, a - 0.01, b + 0.01, 0.85, 0.88, 1.16, 1.37);
      }
      // the brake pull rod along the wheels
      t.cylX("black", 0.4, 5.3, s * 0.94, 0.3, 0.025, 6);
    }
    // the cross stretchers between the frames
    for (const x of [0.32, 1.79, 3.64, 5.34]) t.box("black", x + 0.004, x + 0.064, 0.7, SOLE[0] + 0.01, -1.035, 1.035);
  });
  m.scope("tank edges", () => {
    // the dark angle along the sides' foot and top, the corner angles at the rear
    for (const s of [-1, 1]) {
      t.sideBox("black", s, TANK[0], TANK[1] + 0.02, SOLE[1] - 0.01, SOLE[1] + 0.05, HALF - 0.02, HALF + 0.015);
      t.sideBox("black", s, TANK[0], TANK[1] + 0.02, SIDE_TOP - 0.04, SIDE_TOP + 0.002, HALF - 0.02, HALF + 0.012);
      t.sideBox("black", s, TANK[1] - 0.05, TANK[1] + 0.02, SOLE[1] + 0.05, SIDE_TOP - 0.04, HALF - 0.02, HALF + 0.012);
    }
  });
  m.scope("tank rivets", () => {
    // the sheets' rows: three uprights a side and the angle's row at the foot, the back sheet's tee
    const row = (u0: number, v0: number, u1: number, v1: number, n: number): Pt[] => Array.from({ length: n }, (_, i): Pt => [u0 + ((u1 - u0) * i) / (n - 1), v0 + ((v1 - v0) * i) / (n - 1)]);
    for (const s of [-1, 1]) {
      const pts = [1.35, 2.25, 3.35, 4.3].flatMap((x) => row(x, 1.55, x, 2.5, 8));
      rivets(t, "paint", pts, (u, v, h) => [t.X(u), v, s * (HALF + h)], [0, 0, s]);
      rivets(t, "black", row(0.15, 1.325, 5.35, 1.325, 27), (u, v, h) => [t.X(u), v, s * (HALF + 0.015 + h)], [0, 0, s]);
      rivets(t, "black", row(0.15, SIDE_TOP - 0.02, 5.35, SIDE_TOP - 0.02, 27), (u, v, h) => [t.X(u), v, s * (HALF + 0.012 + h)], [0, 0, s]);
    }
    const back = [...row(-1.15, 2.36, 1.15, 2.36, 15), ...row(0.48, 1.5, 0.48, 2.28, 7), ...row(-0.48, 1.5, -0.48, 2.28, 7)];
    rivets(t, "paint", back, (u, v, h) => [t.X(TANK[1] + h), v, u], [-1, 0, 0]);
  });
  m.scope("bands", () => {
    for (const s of [-1, 1]) {
      const z = s * (HALF + 0.004);
      const loop: Pt[] = [[TANK[0] + 0.12, SOLE[1] + 0.13], [TANK[1] - 0.13, SOLE[1] + 0.13], [TANK[1] - 0.13, SIDE_TOP - 0.11], [TANK[0] + 0.12, SIDE_TOP - 0.11]];
      bandLoop(t, "band", loop, 0.045, (u, v) => [t.X(u), v, z], [0, 0, s]);
    }
    const x = t.X(TANK[1] + 0.004);
    const back: Pt[] = [[-1.27, SOLE[1] + 0.13], [1.27, SOLE[1] + 0.13], [1.27, 2.62], [0.84, 2.735], [-0.84, 2.735], [-1.27, 2.62]];
    bandLoop(t, "band", back, 0.045, (u, v) => [x, v, u], [-1, 0, 0]);
  });
  m.scope("plates", () => {
    for (const s of [-1, 1]) ovalPlate(t, s, 2.79, 1.99, 0.19, 0.12, HALF, "brass", "brass");
  });
  m.scope("coal plates", () => {
    for (const s of [-1, 1]) {
      sheet(t, "paint", s, coalPlate(), PLATE_Z, 0.025);
      // the bead along the top edge
      t.sideBox("black", s, PLATE_X[0] - 0.01, PLATE_X[1] + 0.01, PLATE_TOP - 0.02, PLATE_TOP + 0.018, PLATE_Z - 0.035, PLATE_Z + 0.012);
    }
    // the sloping plate behind the coal
    m.slab("band", ([[4.3, PLATE_TOP - 0.06], [4.95, CROWN - 0.02]] as Pt[]).flatMap(([x, y], i): Vec3[] => {
      const z = PLATE_Z - 0.026;
      return i === 0 ? [[t.X(x), y, -z], [t.X(x), y, z]] : [[t.X(x), y, z], [t.X(x), y, -z]];
    }), [0.02, -0.02, 0]);
  });
  m.scope("scuttle", () => {
    // the black plate curving up from the shovelling opening to the coal plates' top
    const line = arcPts(PLATE_X[0] - 0.75, PLATE_TOP + 0.05, 0.75, 0.66, 0, -90, 6);
    const z = PLATE_Z - 0.027;
    for (let i = 0; i + 1 < line.length; i++) {
      const [a, b] = [line[i]!, line[i + 1]!];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      // 2 cm thick toward the coal and the tank
      const [dx, dy] = [(-(b[1] - a[1]) / l) * 0.02, ((b[0] - a[0]) / l) * 0.02];
      const q = [a, b, [b[0] + dx, b[1] + dy] as Pt, [a[0] + dx, a[1] + dy] as Pt].map(([x, y]): [number, number] => [t.X(Math.max(x, 0.02)), y]);
      m.sweep("black", "z", q, -z, q, z);
    }
  });
  m.scope("coal lumps", () => {
    for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) {
      const x = COAL.x0 + 0.2 + i * 0.44 + (j % 2) * 0.14;
      const z = (j - 1.5) * 0.42 + ((i * 7 + j * 3) % 5 - 2) * 0.03;
      const r = 0.1 + ((i * 3 + j * 5) % 4) * 0.025;
      const a = Math.abs(z) / COAL.half;
      const rise = COAL.rise;
      const h = COAL.y + (a <= 0.3 ? rise : a <= 0.75 ? rise - ((a - 0.3) / 0.45) * 0.4 * rise : 0.6 * rise - ((a - 0.75) / 0.25) * 0.6 * rise);
      m.spire("coalLump", ngon(4, r, (i + j) * 0.7, t.X(x), z), h - 0.06, h + r * 0.55);
    }
  });
  m.scope("front", () => {
    // the coal door, the lockers and the hand brake toward the cab
    t.box("black", TANK[0] - 0.012, TANK[0] + 0.02, 1.62, 2.55, -0.45, 0.45);
    for (const s of [-1, 1]) t.sideBox("band", s, TANK[0] - 0.014, TANK[0] + 0.02, 1.5, 2.5, 0.62, 1.2);
    t.box("black", 0, 0.3, 0.86, 1.18, -0.5, 0.5);
  });
  m.scope("handrails", () => {
    for (const s of [-1, 1]) for (const x of [0.1, 5.36]) {
      const z = s * (HALF + 0.06);
      m.rod("black", [t.X(x), 1.5, z], [t.X(x), 2.58, z], 0.02, 6);
      for (const y of [1.52, 2.55]) m.rod("black", [t.X(x), y, s * (HALF - 0.01)], [t.X(x), y, z], 0.025, 6);
    }
  });
  m.scope("water filler", () => {
    t.cylY("black", 5.12, 0, CROWN - 0.01, CROWN + 0.16, 0.24, 14);
    t.box("black", 4.99, 5.38, CROWN + 0.16, CROWN + 0.19, -0.05, 0.05);
  });
  m.scope("back sheet", () => {
    const x = TANK[1];
    endText(t, "plateText", -1, "NS", x + 0.006, 0, 2.0, 0.14);
    endText(t, "plateText", -1, NUMBER, x + 0.006, 0, 1.82, 0.14);
    // the lamp irons and footsteps
    for (const [y, z] of [[2.5, 0], [1.72, -0.42], [1.72, 0.42], [2.24, 0]] as const) t.box("black", x - 0.01, x + 0.09, y, y + 0.03, z - 0.13, z + 0.13);
    t.box("black", x - 0.01, x + 0.05, 2.53, 2.68, -0.05, 0.05);
    for (const z of [-0.87, 0.87]) t.box("black", x - 0.3, x + 0.07, CROWN - 0.01, CROWN + 0.07, z - 0.045, z + 0.045);
    for (const z of [0.95, -0.95]) {
      t.box("black", x + 0.03, x + 0.33, SOLE[1] + 0.06, SOLE[1] + 0.1, z - 0.17, z + 0.17);
      oilLamp(t, -1, x + 0.33, SOLE[1] + 0.1, z);
    }
  });
  m.scope("rear hoses", () => {
    for (const [z, d] of [[0.34, 1], [-0.34, -1]] as const) {
      m.rod("black", [t.X(5.66), 1.0, z], [t.X(5.8), 0.92, z], 0.03, 6);
      m.rod("black", [t.X(5.8), 0.92, z], [t.X(5.82), 0.62, z + d * 0.05], 0.03, 6);
    }
    for (const s of [-1, 1]) {
      // the shunters' handrails under the buffers, the guard irons
      m.rod("black", [t.X(5.72), 0.84, s * 0.6], [t.X(5.72), 0.84, s * 1.14], 0.014, 5);
      for (const z of [0.6, 1.14]) m.rod("black", [t.X(5.72), 0.835, s * z], [t.X(5.6), 0.95, s * z], 0.014, 5);
      t.sideBox("black", s, 5.3, 5.36, 0.14, 0.72, 0.71, 0.83);
    }
  });
}

export function tenderSpec(): LocoSpec {
  return {
    title: "NS 3700 tender",
    palette: PALETTE,
    heads: [0, T_LENGTH],
    beams: { front: false, y0: 0.8, y1: 1.22, length: [0.3, 0.64], half: 1.32 },
    prisms: [{ name: "tank", x0: TANK[0], x1: TANK[1], half: TANK_HALF }],
    coal: COAL,
    frame: { x0: 0.3, x1: 5.5, top: SOLE[0] - 0.01 },
    gear: { wheels: T_AXLES.map((x) => ({ x, d: 1.22, spokes: 12 })), engines: [], cylinderZ: 1.1, reference: 0, wheelMaterial: "wheel", noBuriedFaces: true },
    extras: tenderParts,
  };
}

/** What the distant model is drawn from: the coal plates as a body on the tank, the coal in its crown. */
export function tenderLodSpec(): LocoSpec {
  return {
    ...tenderSpec(),
    prisms: [
      { name: "tank", x0: TANK[0], x1: TANK[1], half: [[HALF, SOLE[0]], [HALF, SIDE_TOP + 0.05]] },
      { name: "coal plates", x0: PLATE_X[0] - 0.25, x1: PLATE_X[1] + 0.35, half: [[PLATE_Z, SIDE_TOP + 0.05], [PLATE_Z, PLATE_TOP]] },
    ],
    coal: { ...COAL, x0: 0.9, x1: 4.3, y: PLATE_TOP, rise: 0.15 },
  };
}
