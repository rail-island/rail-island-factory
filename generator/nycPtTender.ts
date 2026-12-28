// The New York Central's long "PT" tender of 1943 - 1946: a four-wheel truck and five axles in one rigid cast
// bed, fourteen wheels, 46 tons of coal and 18,000 gallons. Built for the Niagaras and the J-3a, it was given to
// some J-1 Hudsons after the war, 5272 among them. The engine is nycHudsonJ1.ts.
// The J-3a's own tender of 1937 has the same tank, upright to its foot, on two six-wheel trucks (`j3TenderSpec`).
//
// Source x in metres from the drawbar face behind the engine. Every length is read from the builder's side
// photograph of Niagara 6008 (36.25 px/m by its 97 ft 2.5 in over all axles; assets/nyc-hudson-j1/SOURCES.md,
// "Measurements"): the tank 12.17 m long, upright from 2.35 to 3.4 m and drawn in below and above; the bunker's
// edge at 4.14 m, the rounded cap behind the coal to 4.46 m, the water deck behind it at 3.5 m. The width is the
// engine's own tender's: no photograph shows it end on.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { LocoSpec } from "./steamLoco.ts";
import { mirrored, type Pt, type Steam } from "./steamParts.ts";
import { steamLocoLod } from "./lodSteam.ts";
import { boss, face, ribbon } from "./upBigBoyParts.ts";
import { knuckleCoupler } from "./usHoodKit.ts";
import { at, pipeRun, sideText, sixWheelTruck } from "./nycHudsonJ1.ts";

export const PT_LENGTH = 13.5;
/** The truck's two axles, then the bed's five, 52 in apart. */
export const PT_AXLES = [1.99, 4.04, 5.58, 6.905, 8.23, 9.555, 10.88] as const;
const WHEEL = 1.041;
const [A, B] = [0.62, 12.79];
/** The bunker's front corner, the front of the cap behind the coal. */
const CORNER = 1.17, CAP = 9.2;
const SIDE = 1.52, DECK = 3.5, EDGE = 4.14, TOP = 4.46;

/** The tank's half section below the shoulder, drawn in over the wheels. */
const LOWER: Pt[] = [[1.18, 1.3], [1.33, 1.5], [1.45, 1.85], [SIDE, 2.35], [SIDE, 3.42]];
const SHOULDER: Pt[] = [[1.48, 3.7], [1.34, 3.95], [1.14, EDGE]];
/** The J-3a tender's, upright down to the sill. */
const UPRIGHT: Pt[] = [[1.42, 1.305], [SIDE, 1.36], [SIDE, 1.85], [SIDE, 2.35], [SIDE, 3.42]];
/** The open bunker: flat over its edges. */
const bunker = (lower: readonly Pt[]): Pt[] => [...lower, ...SHOULDER, [0.8, EDGE], [0.4, EDGE], [0, EDGE]];
/** The closed part behind it, its crown at `top`. */
const closedOn = (lower: readonly Pt[]) => (top: number): Pt[] => [...lower, ...([...SHOULDER, [0.8, 4.33], [0.4, 4.43], [0, TOP]] as Pt[]).map((p): Pt => [p[0], 3.42 + ((p[1] - 3.42) * (top - 3.42)) / (TOP - 3.42)])];
/** The crown behind the coal: level, then rounding down to the water deck. */
export const PT_CROWN: readonly Pt[] = [[CAP, TOP], [10.35, 4.44], [10.75, 4.36], [11.05, 4.2], [11.27, 3.98], [11.42, 3.72], [11.48, DECK], [B, DECK]];

function tank(t: Steam, lower: readonly Pt[]): void {
  const m = t.m;
  const BUNKER = bunker(lower), closed = closedOn(lower);
  m.scope("tank", () => {
    const front = BUNKER.map((p): Pt => [p[0], Math.min(p[1], 3.6)]);
    m.sweep("paint", "x", mirrored(BUNKER), t.X(CORNER), mirrored(front), t.X(A), false);
    m.sweep("paint", "x", mirrored(BUNKER), t.X(CAP), mirrored(BUNKER), t.X(CORNER), false);
    for (let i = 0; i + 1 < PT_CROWN.length; i++) {
      const [a, b] = [PT_CROWN[i]!, PT_CROWN[i + 1]!];
      m.sweep("paint", "x", mirrored(closed(b[1])), t.X(b[0]), mirrored(closed(a[1])), t.X(a[0]), false);
    }
    face(m, "paint", mirrored([...lower, [1.48, 3.6], [0, 3.6]]).map((p): Vec3 => [t.X(A), p[1], p[0]]), [1, 0, 0]);
    face(m, "black", mirrored(closed(TOP)).map((p): Vec3 => [t.X(CAP), p[1], p[0]]), [1, 0, 0]);
    face(m, "paint", mirrored(closed(DECK)).map((p): Vec3 => [t.X(B), p[1], p[0]]), [-1, 0, 0]);
  });
  m.scope("coal", () => {
    const heap = (h: number): Pt[] => [[-1.05, 4.1], [1.05, 4.1], [0.72, 4.1 + h * 0.7], [0.1, 4.1 + h], [-0.42, 4.1 + h * 0.86], [-0.78, 4.1 + h * 0.5]];
    const rows: Pt[] = [[1.5, 0.12], [2.3, 0.26], [3.6, 0.2], [5.0, 0.29], [6.5, 0.22], [7.9, 0.28], [CAP - 0.02, 0.16]];
    for (let i = 0; i + 1 < rows.length; i++) m.sweep("coal", "x", heap(rows[i + 1]![1]), t.X(rows[i + 1]![0]), heap(rows[i]![1]), t.X(rows[i]![0]), i === 0);
    // the gate over the footplate
    t.box("black", 1.2, 1.3, 4.1, 4.3, -1.0, 1.0);
  });
  m.scope("seams", () => {
    for (const s of [-1, 1]) {
      t.sideBox("trim", s, A + 0.02, B - 0.02, 3.36, 3.38, SIDE - 0.01, SIDE + 0.006);
      for (const x of [3.3, 6.0, 8.7, 11.4]) t.sideBox("trim", s, x - 0.008, x + 0.008, 2.36, 3.36, SIDE - 0.01, SIDE + 0.005);
      // the grab irons under the bunker's edge
      for (const x of [2.0, 4.2, 6.4, 8.6]) t.sideBox("handrail", s, x, x + 0.12, 3.84, 3.87, 1.38, 1.46);
      t.sideBox("trim", s, 0.9, 1.35, 3.0, 3.13, SIDE - 0.01, SIDE + 0.008);
    }
  });
  m.scope("lettering", () => { for (const s of [-1, 1]) sideText(t, s, 7.16, 2.6, "NEW YORK CENTRAL", SIDE + 0.011, 0.23, 0.225, 0.11, 0.045); });
  m.scope("water deck", () => {
    for (const s of [-1, 1]) {
      // the hoops at the hatch and over the rear ladder
      pipeRun(t, "handrail", [[11.62, DECK - 0.02, s * 1.3], [11.68, 3.86, s * 1.3], [11.84, 4.0, s * 1.3], [11.88, DECK - 0.02, s * 1.3]], 0.02);
    }
    t.box("black", 11.85, 12.45, DECK - 0.01, DECK + 0.13, -0.5, 0.5);
    t.box("smokebox", CAP + 0.1, CAP + 0.55, TOP - 0.06, TOP + 0.06, -0.5, 0.5);
  });
}

function ends(t: Steam, tucked: boolean): void {
  const m = t.m;
  m.scope("tender front", () => {
    t.box("recess", A - 0.012, A - 0.002, 1.55, 3.4, -0.95, 0.95);
    t.box("black", 0.3, A - 0.02, 1.08, 1.28, -1.3, 1.3);
    t.box("black", 0, 0.5, 0.86, 1.06, -0.15, 0.15);
    for (const s of [-1, 1]) {
      pipeRun(t, "handrail", [[A - 0.06, 1.3, s * 1.42], [A - 0.06, 3.3, s * 1.42]], 0.02);
      for (const x of [0.3, 0.64]) t.sideBox("black", s, x - 0.02, x + 0.02, 0.48, 1.3, 1.34, 1.42);
      for (const y of [0.48, 0.8]) t.sideBox("black", s, 0.3, 0.64, y, y + 0.03, 1.12, 1.44);
    }
  });
  m.scope("tender rear", () => {
    t.box("black", B - 0.3, B + 0.3, 0.98, 1.24, -1.42, 1.42);
    knuckleCoupler(m, -1, PT_LENGTH / 2 - 0.6, PT_LENGTH / 2, 0.88);
    for (const s of [-1, 1]) {
      // the ladders up both corners, their outer rails looping over the deck
      pipeRun(t, "handrail", [[B + 0.27, 1.24, s * 1.46], [B + 0.27, 3.6, s * 1.46], [B + 0.18, 3.9, s * 1.44], [B - 0.06, 4.05, s * 1.4], [B - 0.08, DECK - 0.02, s * 1.4]], 0.022);
      pipeRun(t, "handrail", [[B + 0.27, 1.24, s * 1.02], [B + 0.27, 3.55, s * 1.02], [B - 0.02, 3.6, s * 1.02]], 0.022);
      for (let k = 0; k < 7; k++) t.sideBox("handrail", s, B + 0.255, B + 0.285, 1.52 + k * 0.32, 1.55 + k * 0.32, 1.02, 1.46);
      // the steps under the beam
      for (const x of [B - 0.12, B + 0.24]) t.sideBox("black", s, x - 0.02, x + 0.02, 0.42, 1.0, 1.32, 1.4);
      for (const y of [0.42, 0.7]) t.sideBox("black", s, B - 0.12, B + 0.24, y, y + 0.03, 1.1, 1.42);
    }
    for (const z of [-0.42, 0.42]) pipeRun(t, "pipe", [[B + 0.28, 1.0, z], [B + 0.42, 0.8, z], [B + 0.44, 0.42, z * 0.9]], 0.03);
  });
  m.scope("sill", () => {
    t.box("frame", 0.6, B - 0.2, 1.06, 1.32, -1.1, 1.1);
    // seen only under the drawn-in tank
    if (tucked) for (const s of [-1, 1]) {
      // the ledge under the tank and the pipe along it, the two light lines of the photograph
      t.sideBox("black", s, A + 0.05, B - 0.3, 1.2, 1.26, 1.05, 1.42);
      t.sideBox("cover", s, A + 0.05, B - 0.3, 1.262, 1.285, 1.36, 1.43);
      pipeRun(t, "cover", [[A + 0.1, 1.38, s * 1.44], [1.3, 1.45, s * 1.44], [B - 0.1, 1.45, s * 1.44]], 0.02);
      for (let x = 1.6; x < 12.5; x += 1.55) t.sideBox("black", s, x - 0.03, x + 0.03, 1.26, 1.52, 1.28, 1.42);
    }
  });
}

/** The lead truck's cast sides, and the rigid bed's pedestals over the five axles behind it. */
function truck(t: Steam, b: { x0: number; x1: number; y: number }): void {
  const m = t.m, y = WHEEL / 2;
  const box = (s: number, x: number) => {
    t.sideBox("black", s, x - 0.17, x + 0.17, 0.32, 0.78, 0.9, 1.15);
    boss(m, "cover", s, t.X(x), y, 0.15, 1.14, 1.19, 10);
    boss(m, "pipe", s, t.X(x), y, 0.08, 1.18, 1.23, 8);
  };
  if (b.x0 < 3) {
    const [a, c] = [PT_AXLES[0], PT_AXLES[1]], mid = (a + c) / 2;
    for (const s of [-1, 1]) {
      box(s, a);
      box(s, c);
      ribbon(t, "truck", s, [[a - 0.42, 0.8], [a - 0.2, 0.98], [a + 0.25, 0.98], [mid - 0.3, 0.9], [mid + 0.3, 0.9], [c - 0.25, 0.98], [c + 0.2, 0.98], [c + 0.42, 0.8]], [[a - 0.42, 0.6], [a - 0.2, 0.79], [a + 0.25, 0.79], [mid - 0.3, 0.42], [mid + 0.3, 0.42], [c - 0.25, 0.79], [c + 0.2, 0.79], [c + 0.42, 0.6]], 0.92, 1.1);
      t.cylX("cover", mid - 0.24, mid + 0.24, s * 1.14, 0.7, 0.08, 8);
    }
    t.box("truck", mid - 0.25, mid + 0.25, 0.42, 0.98, -0.92, 0.92);
    return;
  }
  const last = PT_AXLES[6];
  for (const s of [-1, 1]) {
    t.sideBox("truck", s, b.x0 + 0.05, last + 0.6, 0.86, 1.05, 0.92, 1.1);
    for (let i = 2; i < PT_AXLES.length; i++) {
      const x = PT_AXLES[i]!, next = i + 1 < PT_AXLES.length ? PT_AXLES[i + 1]! : last + 1.1;
      box(s, x);
      // the pedestal between this axle and the next, narrow at its foot; the slanted brake hanger over it
      const c = (x + next) / 2, w = (next - x) / 2 - 0.19;
      m.slab("truck", [[c - w, 0.9], [c + w, 0.9], [c + w, 0.62], [c + 0.14, 0.32], [c - 0.14, 0.32], [c - w, 0.62]].map((p): Vec3 => at(t, p[0]!, p[1]!, s * 1.08)), [0, 0, -s * 0.16]);
      boss(m, "pipe", s, t.X(c), 0.52, 0.06, 1.07, 1.12, 8);
      if (i < 6) m.rod("cover", at(t, c - 0.12, 1.1, s * 1.2), at(t, c + 0.12, 0.98, s * 1.2), 0.045, 6);
    }
    const f = PT_AXLES[2];
    m.slab("truck", [[f - 0.62, 0.95], [f - 0.19, 0.95], [f - 0.19, 0.5], [f - 0.3, 0.36]].map((p): Vec3 => at(t, p[0]!, p[1]!, s * 1.08)), [0, 0, -s * 0.16]);
    // the box behind the last wheel
    t.sideBox("black", s, last + 0.85, last + 1.45, 0.4, 1.0, 0.75, 1.2);
  }
}

export function ptTenderSpec(palette: Record<string, MaterialSpec>): LocoSpec {
  return {
    title: "NYC PT tender",
    palette,
    heads: [0, PT_LENGTH],
    beams: { front: false, rear: false },
    bogies: [{ x0: 1.4, x1: 4.6, y: 0.6, own: true }, { x0: 4.95, x1: 11.5, y: 0.6, own: true }],
    drawOnTruckFrame: truck,
    gear: { wheels: PT_AXLES.map((x) => ({ x, d: WHEEL, spokes: 0 })), engines: [], cylinderZ: 1.1, reference: 0, wheelMaterial: "wheel" },
    lamps: { front: [], rear: [[B + 0.02, 3.2, 0]] },
    extras: (t) => { tank(t, LOWER); ends(t, true); },
  };
}

/** The J-3a's own tender: its axles as on the streamlined one's (assets/nyc-hudson/SOURCES.md). */
export const J3_TENDER_AXLES = [1.94, 3.64, 5.34, 8.29, 9.99, 11.69] as const;
export function j3TenderSpec(engine: Record<string, MaterialSpec>): LocoSpec {
  // the plates' seams are painted over, not lined like the engine
  const palette = { ...engine, trim: { color: "#5a5f63", roughness: 0.6 } };
  const [a, , c, d, , f] = J3_TENDER_AXLES;
  return {
    ...ptTenderSpec(palette),
    title: "NYC J-3a tender",
    bogies: [{ x0: a - 0.45, x1: c + 0.45, y: 0.6, own: true }, { x0: d - 0.45, x1: f + 0.45, y: 0.6, own: true }],
    drawOnTruckFrame: sixWheelTruck(J3_TENDER_AXLES),
    gear: { wheels: J3_TENDER_AXLES.map((x) => ({ x, d: 0.914, spokes: 0 })), engines: [], cylinderZ: 1.1, reference: 0, wheelMaterial: "wheel" },
    extras: (t) => {
      tank(t, UPRIGHT);
      ends(t, false);
      t.m.scope("underframe", () => { for (const s of [-1, 1]) t.cylX("cylinder", 5.95, 7.7, s * 0.85, 0.74, 0.2, 12); });
    },
  };
}

/** The distant model: the bunker with its coal, the rounded cap, the lower water deck, the wheels. */
export function ptTenderLod(spec: LocoSpec, budget: number): MeshBuilder {
  return steamLocoLod({
    ...spec,
    prisms: [
      { name: "bunker", x0: A, x1: CAP, half: [[1.2, 1.05], [SIDE, 2.2], [SIDE, 3.5], [1.14, EDGE]] },
      { name: "cap", x0: CAP, x1: 11.2, half: [[1.2, 1.05], [SIDE, 2.2], [SIDE, 3.5], [0.8, 4.4]] },
      { name: "water deck", x0: 11.2, x1: B, half: [[1.2, 1.05], [SIDE, 2.2], [SIDE, DECK]] },
    ],
    coal: { x0: 1.4, x1: CAP, y: 4.1, half: 1.0, rise: 0.24 },
  }, budget);
}
