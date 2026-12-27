// The tender of the Taiwan Railway DT668 (traDt650.ts), after its close-up from the side and the
// photographs from behind and beside the cab. It is the D51's 8-20 in size, but its coal sides
// stand 0.6 m over the low corners and run nearly to its end, the tank's foot and corners are
// rounded on a deep channel sill, an octagonal ribbed cover sits high at each front corner, and
// long leaf springs lie over the plate frames. Lengths are metres from the drawbar rearward.

import type { LocoSpec } from "./steamLoco.ts";
import { mirrored, type Pt, type Steam } from "./steamParts.ts";
import type { Vec3 } from "./meshCore.ts";
import { ngon } from "./meshBuilder.ts";
import { disc, pipe, sidePlate, turned } from "./deSteam01Parts.ts";
import { ENGINE, coupler, endRail, headlamp } from "./jnrD51Parts.ts";
import { closedRail, dtPalette, endPlate, leaves, rearWarning } from "./traDt650Parts.ts";

const L = 19.73 - ENGINE;
const AXLES = [1.25, 2.75, 4.65, 6.15];
const TANK = [0.52, 6.82] as const;
const FOOT = 1.2, LOW = 2.76, TOP = 3.38, HALF = 1.4;
/** The coal sides' upper edge from the front's low corner to the rear's: an S at either end. */
const RISE: Pt[] = [[0.84, LOW], [1.02, LOW + 0.05], [1.11, LOW + 0.15], [1.22, TOP - 0.12], [1.29, TOP - 0.03], [1.43, TOP]];
const FALL: Pt[] = [[6.42, TOP], [6.51, TOP - 0.03], [6.56, TOP - 0.12], [6.62, LOW + 0.13], [6.67, LOW + 0.03], [6.74, LOW]];

function body(t: Steam): void {
  const m = t.m;
  m.scope("tank", () => {
    // the foot rolled under, the upright corners rounded at the back
    const sec = (d: number) => mirrored([[HALF - 0.16 - d, FOOT], [HALF - 0.05 - d, FOOT + 0.05], [HALF - d, FOOT + 0.17], [HALF - d, LOW]]);
    t.section("paint", TANK[0], TANK[1] - 0.09, sec(0));
    m.sweep("paint", "x", sec(0.1), t.X(TANK[1]), sec(0.028), t.X(TANK[1] - 0.03));
    m.sweep("paint", "x", sec(0.028), t.X(TANK[1] - 0.03), sec(0), t.X(TANK[1] - 0.09), false);
    for (const s of [-1, 1]) {
      const pts = [...RISE, ...FALL];
      // the coal side in upright slices between the matching points of its two ends
      for (let i = 0; i < 5; i++) sidePlate(t, "paint", s, [pts[i]!, pts[11 - i]!, pts[10 - i]!, pts[i + 1]!], HALF - 0.04, HALF);
      t.sideBox("seam", s, TANK[0] + 0.02, TANK[1] - 0.1, FOOT + 0.175, FOOT + 0.187, HALF - 0.01, HALF + 0.004);
      // the ribbed cover with its cut corners
      const [a, b, c, d, q] = [0.66, 1.28, 2.05, 2.7, 0.08];
      sidePlate(t, "fitting", s, [[a, c + q], [a + q, c], [b - q, c], [b, c + q], [b, d - q], [b - q, d], [a + q, d], [a, d - q]], HALF - 0.01, HALF + 0.05);
      for (let i = 0; i < 7; i++) t.sideBox(i % 2 ? "black" : "seam", s, a + 0.055 + i * 0.075, a + 0.115 + i * 0.075, c + (i % 6 ? 0.05 : 0.12), d - (i % 6 ? 0.05 : 0.12), HALF + 0.045, HALF + 0.066);
    }
  });
  m.scope("white edges", () => {
    for (const s of [-1, 1]) {
      const o: Pt[] = [[TANK[0], LOW], ...RISE, ...FALL, [TANK[1] - 0.02, LOW]];
      for (let i = 0; i + 1 < o.length; i++) m.rod("lining", [t.X(o[i]![0]), o[i]![1], s * (HALF - 0.008)], [t.X(o[i + 1]![0]), o[i + 1]![1], s * (HALF - 0.008)], 0.021, 5);
    }
    m.rod("lining", [t.X(TANK[1]), LOW, -HALF + 0.03], [t.X(TANK[1]), LOW, HALF - 0.03], 0.022, 5);
  });
  m.scope("coal", () => {
    const w = HALF - 0.04;
    // the bunker's back board right at the tender's end, ribbed outside
    t.box("paint", 6.5, 6.54, LOW - 0.01, TOP - 0.02, -w, w);
    for (const z of [-0.95, -0.32, 0.32, 0.95]) t.box("fitting", 6.54, 6.58, LOW, TOP - 0.04, z - 0.025, z + 0.025);
    const st: Array<[number, number, number]> = [[1.36, 3.14, 0.12], [1.8, 3.26, 0.24], [2.8, 3.28, 0.3], [4.2, 3.26, 0.26], [5.6, 3.22, 0.2], [6.5, 3.1, 0.12]];
    const ring = (i: number): Pt[] => { const [, y, h] = st[i]!; const j = i % 2 ? 0.1 : -0.08; return [[-w, LOW - 0.02], [w, LOW - 0.02], [w, y], [w * 0.55, y + h * (0.8 + j)], [j, y + h], [-w * 0.55, y + h * (0.8 - j)], [-w, y]]; };
    for (let i = 0; i + 1 < st.length; i++) m.sweep("coal", "x", ring(i), t.X(st[i]![0]), ring(i + 1), t.X(st[i + 1]![0]), i === 0 || i + 2 === st.length);
    t.box("fitting", 1.3, 1.34, LOW, TOP - 0.03, -w, w);
  });
  m.scope("tender front", () => {
    t.box("fitting", TANK[0] - 0.05, TANK[0] + 0.01, 1.3, 2.5, -0.55, 0.55);
    t.box("dark", TANK[0] - 0.056, TANK[0] - 0.04, 1.4, 1.95, -0.32, 0.32);
    t.box("black", 0.03, TANK[0], 1.13, 1.2, -1.2, 1.2);
    t.box("black", 0.008, 0.6, 0.82, 0.98, -0.14, 0.14);
    for (const s of [-1, 1]) {
      // the tall hooked grab rail, the steps below the sill
      closedRail(t, "handrail", [[0.62, 2.74, s * 1.37], [0.62, 2.9, s * 1.4], [0.585, 2.965, s * 1.415], [0.515, 2.965, s * 1.42], [0.48, 2.9, s * 1.43], [0.48, 1.28, s * 1.43], [0.48, 1.12, s * 1.36]], 0.02, 6);
      for (const y of [0.4, 0.74]) t.sideBox("fitting", s, 0.46, 0.84, y, y + 0.03, 1.12, 1.38);
      t.sideBox("fitting", s, 0.6, 0.66, 0.42, 1.02, 1.18, 1.3);
    }
  });
}

function frame(t: Steam): void {
  t.m.scope("underframe", () => {
    // the channel sill as wide as the tank, dark between its flanges
    t.box("black", 0.34, TANK[1] + 0.06, 1.0, 1.185, -1.31, 1.31);
    for (const s of [-1, 1]) {
      t.sideBox("fitting", s, 0.3, TANK[1] + 0.08, 0.985, 1.17, 1.3, 1.385);
      t.sideBox("edge", s, 0.3, TANK[1] + 0.08, 1.17, 1.186, 1.3, 1.395);
      t.sideBox("frame", s, 0.5, 6.75, 0.84, 1.0, 0.42, 0.5);
    }
    turned(t, "black", [[3.4, 0.17], [3.95, 0.17], [4.02, 0.08]], 0.5, 0.78, 10);
    for (const s of [-1, 1]) t.sideBox("black", s, 3.5, 3.92, 0.7, 0.99, 0.9, 1.2);
  });
}

/** The tender's length, for a tender that ends in the same beam (the CT270's). */
export const DT_TENDER = L;

/** The rear beam with its steps and guard plate, the shunter's rail, the brake hose and the coupler; `brackets` false where the truck's springs reach under the beam. */
export function rearBeam(t: Steam, brackets = true): void {
  const m = t.m;
  const X1 = TANK[1];
  m.scope("rear beam", () => {
    const o: Array<[number, number]> = [[-1.36, 1.14], [-1.36, 0.92], [-0.8, 0.84], [-0.5, 0.7], [0.5, 0.7], [0.8, 0.84], [1.36, 0.92], [1.36, 1.14]];
    m.slab("beam", o.map(([z, y]): Vec3 => [t.X(L - 0.33), y, z]), [0.1, 0, 0]);
    t.box("plateTread", X1 - 0.02, L - 0.32, 1.187, 1.2, -1.37, 1.37);
    for (const s of [-1, 1]) {
      // the raking guard iron and the step post at the corner
      sidePlate(t, "fitting", s, [[L - 0.86, 0.16], [L - 0.79, 0.16], [L - 0.62, 0.98], [L - 0.69, 0.98]], 1.12, 1.18);
      t.sideBox("fitting", s, L - 0.46, L - 0.42, 0.34, 0.95, 1.2, 1.28);
      t.sideBox("fitting", s, L - 0.56, L - 0.27, 0.34, 0.37, 1.08, 1.38);
    }
    // the guard plate low behind the coupler with its oval holes
    m.slab("frame", ([[-1.09, 0.5], [-1.02, 0.3], [-0.88, 0.2], [0.88, 0.2], [1.02, 0.3], [1.09, 0.5]] as const).map(([z, y]): Vec3 => [t.X(L - 0.4), y, z]), [0.05, 0, 0]);
    for (const z of [-0.72, -0.26, 0.26, 0.72]) {
      const e = ngon(10, 1, 0, 0, 0).map(([a, b]): Vec3 => [t.X(L - 0.394), 0.36 + b! * 0.062, z + a! * 0.13]);
      m.facets("dark", e.slice(1, -1).flatMap((p, i): Vec3[] => [e[0]!, p, e[i + 2]!]), [-1, 0, 0]);
    }
    if (brackets) for (const s of [-1, 1]) t.sideBox("frame", s, L - 0.45, L - 0.36, 0.45, 0.95, 0.98, 1.08);
  });
  endRail(t, L - 0.2, 1.46, 1.2, 1.06);
  m.scope("brake hose", () => {
    pipe(t, "hoseRed", [[L - 0.3, 1.0, 0.42], [L - 0.2, 1.02, 0.42], [L - 0.15, 0.93, 0.42]], 0.04, 7);
    pipe(t, "black", [[L - 0.15, 0.93, 0.42], [L - 0.12, 0.74, 0.36], [L - 0.12, 0.62, 0.16], [L - 0.14, 0.58, -0.06]], 0.033, 7);
    pipe(t, "hoseRed", [[L - 0.14, 0.58, -0.06], [L - 0.14, 0.57, -0.18]], 0.04, 7);
  });
  coupler(t, -1, L, L - 0.33, false);
}

function rear(t: Steam): void {
  const m = t.m;
  const X1 = TANK[1];
  rearBeam(t);
  m.scope("rear lamp", () => {
    // standing on the white edge under its hood, the cable running down the plate
    const [y, r] = [2.93, 0.15];
    headlamp(t, -1, X1 + 0.2, y, 0, r, 0.24);
    const arc = [10, 50, 90, 130, 170].map((a): Pt => [(r + 0.05) * Math.cos((a * Math.PI) / 180), y + (r + 0.05) * Math.sin((a * Math.PI) / 180)]);
    for (let i = 0; i + 1 < arc.length; i++) m.slab("black", [[t.X(X1 - 0.1), arc[i]![1], arc[i]![0]], [t.X(X1 + 0.27), arc[i]![1], arc[i]![0]], [t.X(X1 + 0.27), arc[i + 1]![1], arc[i + 1]![0]], [t.X(X1 - 0.1), arc[i + 1]![1], arc[i + 1]![0]]], [0, -0.018, 0]);
    t.box("black", X1 - 0.02, X1 + 0.24, 2.7, 2.735, -0.2, 0.2);
    closedRail(t, "handrail", [[X1 + 0.025, 2.66, -0.68], [X1 + 0.05, 2.62, -0.68], [X1 + 0.05, 1.75, -0.68], [X1, 1.72, -0.68]], 0.018, 5);
  });
  endPlate(t, -1, X1, 2.24);
  rearWarning(t, X1 + 0.006, -0.85, 2.3);
  m.scope("tail discs", () => {
    for (const s of [-1, 1]) {
      t.box("fitting", X1 - 0.01, X1 + 0.05, 1.68, 1.76, s * 1.16 - 0.03, s * 1.16 + 0.03);
      turned(t, "fitting", [[X1 + 0.05, 0.13], [X1 + 0.075, 0.13]], s * 1.16, 1.72, 14, [true, false]);
      disc(t, "marker", X1 + 0.0755, s * 1.16, 1.72, 0.13, 14, -1);
    }
  });
  m.scope("rear fittings", () => {
    for (const s of [-1, 1]) closedRail(t, "handrail", [[X1, 1.62, s * 0.98], [X1 + 0.07, 1.62, s * 0.98], [X1 + 0.07, 1.3, s * 0.98], [X1, 1.3, s * 0.98]], 0.018, 5);
    for (const y of [1.98, 2.24, 2.5]) closedRail(t, "handrail", [[X1 - 0.01, y, 0.96], [X1 + 0.07, y, 0.96], [X1 + 0.07, y, 1.22], [X1 - 0.01, y, 1.22]], 0.018, 4);
  });
}

/** A truck: a deep plate frame arched between its axles, bolted horns round each box, and a long leaf spring over it. */
export function truck(t: Steam, b: { x0: number; x1: number }, all: readonly number[] = AXLES): void {
  const mid = (b.x0 + b.x1) / 2;
  const axles = all.filter((x) => x > b.x0 && x < b.x1);
  for (const s of [-1, 1]) {
    const P = (o: readonly Pt[], mt = "fitting", a = 0.92, c = 0.98) => sidePlate(t, mt, s, o, a, c);
    P([[b.x0, 0.5], [b.x1, 0.5], [b.x1, 0.8], [b.x0, 0.8]]);
    P([[b.x0, 0.32], [axles[0]! + 0.32, 0.32], [axles[0]! + 0.44, 0.5], [b.x0, 0.5]]);
    P([[axles[1]! - 0.32, 0.32], [b.x1, 0.32], [b.x1, 0.5], [axles[1]! - 0.44, 0.5]]);
    // two rows of rivets either side of the bolster
    for (const q of [-0.26, -0.16, 0.16, 0.26]) for (const y of [0.56, 0.65, 0.74]) t.sideBox("edge", s, mid + q - 0.014, mid + q + 0.014, y - 0.014, y + 0.014, 0.975, 0.99);
    for (const x of axles) {
      t.sideBox("seam", s, x - 0.27, x + 0.27, 0.24, 0.6, 0.975, 1.0);
      t.sideBox("fitting", s, x - 0.14, x + 0.14, 0.27, 0.62, 0.9, 1.08);
      t.sideBox("rail", s, x - 0.11, x + 0.11, 0.32, 0.58, 1.08, 1.1);
      leaves(t, s, x, 0.955, 0.6, 8, 0.99, 1.09);
      t.sideBox("fitting", s, x - 0.055, x + 0.055, 0.6, 0.975, 0.985, 1.11);
      for (const q of [-0.58, 0.58]) {
        t.sideBox("fitting", s, x + q - 0.02, x + q + 0.02, 0.5, 0.99, 1.02, 1.06);
        t.sideBox("seam", s, x + q - 0.07, x + q + 0.07, 0.42, 0.56, 0.98, 1.05);
      }
    }
  }
  t.box("frame", mid - 0.18, mid + 0.18, 0.4, 0.74, -0.92, 0.92);
}

const GEAR: LocoSpec["gear"] = { wheels: AXLES.map((x) => ({ x, d: 0.86, spokes: 8 })), engines: [], cylinderZ: 1.0, reference: 0, wheelMaterial: "wheel", outerFacesOnly: true, treadMat: "tread" };
/** The tender's wheels carry no white. */
const palette = () => ({ ...dtPalette(), tyre: { color: "#3f3b37", roughness: 0.55 } });

export function dt668Tender(): LocoSpec {
  return {
    title: "TRA DT650 tender", palette: palette(), heads: [0, L],
    beams: { front: false, rear: false },
    bogies: [{ x0: 0.66, x1: 3.34, y: 0.55 }, { x0: 4.06, x1: 6.74, y: 0.55 }],
    ownTruckFrames: true, drawOnTruckFrame: (t, b) => truck(t, b), gear: GEAR,
    extras: (t) => { body(t); frame(t); rear(t); },
  };
}

/** The tender as the distant model's adapter (lodSteam.ts) reads it. */
export function dt668TenderLod(): LocoSpec {
  return {
    title: "TRA DT650 tender", palette: palette(), heads: [0, L],
    beams: { front: false, rear: false },
    frame: { x0: 0.3, x1: 6.88, top: 1.18 },
    prisms: [
      { name: "tank", x0: TANK[0], x1: TANK[1], half: [[HALF, FOOT - 0.03], [HALF, LOW]] },
      { name: "coal sides", x0: 1.14, x1: 6.58, half: [[HALF, LOW], [HALF, TOP]] },
    ],
    coal: { x0: 1.3, x1: 6.4, y: TOP - 0.02, half: 1.2, rise: 0.2 },
    gear: { ...GEAR, wheels: AXLES.map((x) => ({ x, d: 0.86, spokes: 0 })) },
  };
}
