// The Budd RDC (docs/models/us-transit.md): the stainless-steel self-propelled railcar of 1949, a cab and an
// engineer at each end. Two Phase I cars are drawn, each after its own photograph: the all-coach RDC-1 as
// Reading 9163 (Philadelphia, 1964) and the RDC-2 with its baggage room as Boston and Maine 6211 (Bedford).
// The ends are in usBuddRdcEnd.ts, the trucks and the underfloor in usBuddRdcUnder.ts; the design is
// registered with the other North American passenger cars (usTransit.ts).
//
// The car is drawn with its A end at +X, p metres from that end's coupling plane, and the RDC-1 is then turned
// about: 9163's photograph shows the B end's face and left side, 6211's the A end's face and right side.
// Lengths come from the works drawing of the Australian CB class, an RDC-1 (48.8 px/m), the RDC-2's baggage
// room from projective fits along the sides of 6211 and Canadian Pacific 9100 (over the common windows, 1 px).

import { MeshBuilder as Builder, ngon, type MaterialSpec, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { enumParam } from "./emuParts.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { exhaust, paint } from "./dieselParts.ts";
import { block, side } from "./vehicleParts.ts";
import { INTERIOR_PALETTE } from "./interior.ts";
import { CARBODY_PALETTE, carbody } from "./carbodyKit.ts";
import { drawShell, sliceCabin, type SliceBody, type SliceDoorway } from "./sliceBody.ts";
import type { Pt } from "./sliceLoft.ts";
import { doorLeaves, openable } from "./doors.ts";
import { line } from "./emdF7Nose.ts";
import { box, discOn, field, grab, lineOn, plateOn, rounded, type Flat } from "./usF40phNose.ts";
import { LOD_GLASS, type LodBand } from "./lodKit.ts";
import { bogieParts, fitUnit, roofPart, turnBody, underPart, type UnitBody } from "./lodUnits.ts";
import { DOME, EAVE, RDC_HALF, ROOF, SIDE, bmMark, drawRdcEnd, facing, plain, roman, skin, solid, type RdcRoad } from "./usBuddRdcEnd.ts";
import { RDC_TRUCK_P, drawRdcTruck, drawRdcUnderfloor } from "./usBuddRdcUnder.ts";

export type RdcType = "rdc1" | "rdc2";
export const RDC_PARAMS: readonly ParamSpec[] = [enumParam("variant", "Type", { rdc1: "RDC-1", rdc2: "RDC-2" })];
export const RDC_LENGTH = 2 * RDC_HALF;

/** The saloon windows' middles from the A end, the same on both sides: five, the wide pier with the engines' pipes in it, six. */
export const RDC_WINDOWS: readonly number[] = [3.675, 5.485, 7.32, 9.16, 10.995, 13.185, 15.005, 16.815, 18.66, 20.47, 22.305];
const WIN_HALF = 0.76, WIN_Y: Pt = [2.1, 2.78];
/** The toilet's window, from the end whose left side it is on; the RDC-2's narrow one behind the baggage room. */
const TOILET: Pt = [1.92, 2.42], NARROW: Pt = [7.47, 8.08];
/** The door at each corner, from its own end; the baggage door from the A end. */
export const RDC_DOOR: Pt = [0.56, 1.42];
const DOOR_Y: Pt = [1.27, 3.22];
export const RDC_BAGGAGE: Pt = [2.2, 3.45];
/** The corrugations under the windows: the first one's foot, their pitch and number, a rib's section [up, out]. */
export const RIBS = { y: 1.145, pitch: 0.1, n: 9 };
const RIB: Pt[] = [[0, 0], [0.02, 0.028], [0.043, 0.038], [0.064, 0.03], [0.076, 0]];
/** The radiators' housing: its flat length, the run of its ramps at the edge and on top, its section [z, y]. */
export const HOUSING = { p: [9.67, 14.53] as const, side: 0.9, top: 1.2 };
const HOUSING_RING: Pt[] = [[1.478, 3.4], [1.44, 3.94], [0.53, 4.445]], HOUSING_END: Pt[] = [[1.0, 3.62], [0.93, 3.79], [0.5, 3.9]];
const RADIATORS: Pt[] = [[9.86, 11.56], [12.48, 14.16]];

// The steel's tones: the plain sheets measure 168 - 175 of 255 in bright light (LV 40, 9163) and 105 - 118 in the
// shade (9163, 6211); the brushed end sheets of 9163 82 - 108, its door leaf 0.85 of them. Drawn between the two.
const COMMON = {
  rdcSteel: paint("#b2b7ba", 0.25), rdcRib: paint("#c8cdd0", 0.2), rdcShade: paint("#7b8287", 0.4), rdcGroove: paint("#42484d", 0.5), rdcRoof: paint("#646b70", 0.45), rdcRoofRib: paint("#b1b6b9", 0.28),
  rdcEnd: paint("#8f9599", 0.28), rdcDome: paint("#aeb4b7", 0.22), rdcJamb: paint("#686f73", 0.45), rdcLeaf: paint("#848b8f", 0.36), rdcSeam: paint("#565c61", 0.6),
  rdcTrim: paint("#cdd1d4", 0.18), rdcRail: paint("#d0d4d6", 0.2), rdcPlate: paint("#b4b9bb", 0.25), rdcTread: paint("#6f757a", 0.7), rdcWiper: paint("#aeb3b6", 0.4), rdcBezel: paint("#1b1d1f", 0.45),
  rdcInk: paint("#17181a", 0.5), rdcWhite: paint("#f1f2f0", 0.45), rdcKnuckle: paint("#4d4a47", 0.75), rdcMesh: paint("#3b4045", 0.7), rdcSlot: paint("#4a5055", 0.7),
  rdcFrost: { color: "#9fabb0", metallic: 0.1, roughness: 0.4, glass: true },
  rdcUnder: paint("#222427", 0.9), rdcDark: paint("#2b2d30", 0.85),
} satisfies Record<string, MaterialSpec>;
/** What the two cars' photographs show differently: the class lamps' unlit lens (clear; the game lights it red at the tail), the running gear's paint, the brow, the sill, the marks. */
const CAR_PAINT: Record<RdcRoad, Record<string, MaterialSpec>> = {
  reading: {
    rdcLens: { ...paint("#3b4742", 0.2), lamp: { role: "tail" } },
    rdcTruck: paint("#7b8185", 0.65), rdcTruckLight: paint("#9aa0a3", 0.6), rdcBox: paint("#8b9195", 0.6), rdcPan: paint("#53585c", 0.75), rdcSpring: paint("#a9aeb1", 0.5),
    rdcBrow: paint("#4a514f", 0.55), rdcSill: paint("#4b4c4b", 0.8), rdcApron: paint("#757b7e", 0.55),
  },
  bm: {
    rdcLens: { ...paint("#4f5b67", 0.2), lamp: { role: "tail" } },
    rdcTruck: paint("#4b4a48", 0.8), rdcTruckLight: paint("#605e5a", 0.75), rdcBox: paint("#575653", 0.8), rdcPan: paint("#3d3c3a", 0.85), rdcSpring: paint("#6b6864", 0.7),
    rdcBrow: paint("#bcc1c3", 0.25), rdcSill: paint("#a5a293", 0.6), rdcApron: paint("#85867f", 0.5),
    rdcChain: paint("#6a5a50", 0.7), rdcBlue: paint("#1767b8", 0.4), rdcGold: paint("#b9b083", 0.5), rdcOutline: paint("#3f4a48", 0.5),
  },
};

const X = (p: number): number => RDC_HALF - p;
/** The plain side on side s in (x, y); its lettering reads along +s. */
const sideFlat = (s: number): Flat => ({ o: [0, 0, s * SIDE], u: [1, 0, 0], v: [0, 1, 0], n: [0, 0, s] });
/** A span of p as model x, low first. */
const xs = (a: number, b: number): Pt => [Math.min(X(a), X(b)), Math.max(X(a), X(b))];

interface Layout { type: RdcType; road: RdcRoad; number: string; windows: Pt[]; ribs: Pt[]; belt: Pt[] }
function layoutOf(type: RdcType): Layout {
  const bag = type === "rdc2", end = RDC_LENGTH - 1.6;
  // the RDC-2 keeps the eight windows behind its baggage room
  const windows = RDC_WINDOWS.slice(bag ? 3 : 0).map((p): Pt => [p - WIN_HALF, p + WIN_HALF]);
  return {
    type, road: bag ? "bm" : "reading", number: bag ? "6211" : "9163", windows,
    ribs: bag ? [[1.62, RDC_BAGGAGE[0] - 0.09], [RDC_BAGGAGE[1] + 0.09, end]] : [[1.62, end]],
    belt: bag ? [[1.6, RDC_BAGGAGE[0] - 0.05], [RDC_BAGGAGE[1] + 0.05, end]] : [[1.6, end]],
  };
}
/** The corner doors as p spans: each side has one at either end. */
const cornerDoors = (): Pt[] => [RDC_DOOR, [RDC_LENGTH - RDC_DOOR[1], RDC_LENGTH - RDC_DOOR[0]]];

/** The section all along the car; `half` the side it is drawn at (the cabin fits inside the doors' leaves). */
function section(half: number): SliceBody {
  return carbody({
    length: RDC_LENGTH, W: half, Y: 1.14, S: EAVE, C: 3.98, lean: 1, arc: ROOF.length - 1, B: 1.0, wl: half - 0.13, A: 1.05, wa: half - 0.03, edges: [], step: 6,
    roofPoints: ROOF.slice(1, -1).map((q): Pt => [Math.min(q[0], half), q[1]]),
  });
}

// --- the shell and the sides ---------------------------------------------------------------------

function shell(m: MeshBuilder, l: Layout): void {
  const b = section(SIDE);
  const doors: SliceDoorway[] = l.type === "rdc2" ? [1, -1].map((s) => ({ s, d0: RDC_BAGGAGE[0], d1: RDC_BAGGAGE[1], y0: DOOR_Y[0], y1: DOOR_Y[1] })) : [];
  // only between the domes: the ends draw their own walls and roof
  const body: SliceBody = { ...b, stations: [DOME, RDC_HALF, RDC_LENGTH - DOME] };
  drawShell(m, body, X, (_d, k) => (k === 0 ? "rdcUnder" : k <= 3 ? "rdcSteel" : "rdcRoof"), () => [], doors);
  for (const e of [1, -1]) for (const s of [1, -1]) {
    const at = (c: number): number => e * (RDC_HALF - c), z = s * SIDE, n: Vec3 = [0, 0, s];
    const wall = (c0: number, c1: number, y0: number, y1: number) => facing(m, "rdcSteel", [[at(c0), y0, z], [at(c1), y0, z], [at(c1), y1, z], [at(c0), y1, z]], n);
    wall(0.5, RDC_DOOR[0], 1.07, EAVE);
    wall(RDC_DOOR[1], DOME, 1.05, EAVE);
    wall(RDC_DOOR[0], RDC_DOOR[1], DOOR_Y[1], EAVE);
  }
  // the vestibules' floors, closing the body underneath
  for (const e of [1, -1]) {
    block(m, "rdcUnder", ...(e > 0 ? [X(DOME), X(0.466)] : [-X(0.466), -X(DOME)]) as Pt, 1.2, 1.255, -1.485, 1.485);
    // down to the end wall's lip in front
    block(m, "rdcUnder", ...(e > 0 ? [X(0.55), X(0.47)] : [-X(0.47), -X(0.55)]) as Pt, 1.075, 1.2, -1.45, 1.45);
    // and the bulkhead from there down to the saloon's lower floor
    facing(m, "rdcUnder", ([[-1.36, 1], [1.36, 1], [1.46, 1.05], [1.49, 1.14], [1.49, 1.23], [-1.49, 1.23], [-1.49, 1.14], [-1.46, 1.05]] as Pt[]).map((q): Vec3 => [e * (RDC_HALF - DOME), q[1], q[0]]), [e, 0, 0]);
  }
}

/** The reveal of a door set `depth` into the side, x0..x1. */
function reveal(m: MeshBuilder, s: number, a: number, b: number, depth: number): void {
  const z = s * SIDE, i = s * (SIDE - depth), [y0, y1] = DOOR_Y;
  facing(m, "rdcJamb", [[a, y0, z], [a, y1, z], [a, y1, i], [a, y0, i]], [1, 0, 0]);
  facing(m, "rdcJamb", [[b, y0, z], [b, y1, z], [b, y1, i], [b, y0, i]], [-1, 0, 0]);
  facing(m, "rdcJamb", [[a, y1, z], [b, y1, z], [b, y1, i], [a, y1, i]], [0, -1, 0]);
  block(m, "rdcTread", a, b, y0 - 0.045, y0, ...side(s, SIDE - depth, SIDE - 0.003));
}

/** The door at a corner: its raised frame, the leaf swinging into the vestibule, the steps under it. */
function cornerDoor(m: MeshBuilder, e: number, s: number): void {
  const at = (c: number): number => e * (RDC_HALF - c), f = sideFlat(s);
  const [a, b]: Pt = [Math.min(at(RDC_DOOR[0]), at(RDC_DOOR[1])), Math.max(at(RDC_DOOR[0]), at(RDC_DOOR[1]))];
  m.scope("frame", () => {
    reveal(m, s, a, b, 0.05);
    for (const q of line([[at(0.526), 2.9], [at(0.526), 3.19], [at(0.61), 3.278], [at(1.47), 3.278], [at(1.555), 3.19], [at(1.555), 1.1]], 0.036)) plateOn(m, "rdcTrim", f, q, -0.01, 0.03);
    // the stops the leaf closes against
    const zs = s * 1.42, stop = (x0: number, x1: number, y0: number, y1: number) => facing(m, "rdcDark", [[x0, y0, zs], [x1, y0, zs], [x1, y1, zs], [x0, y1, zs]], [0, 0, s]);
    stop(a - 0.02, a + 0.025, DOOR_Y[0], DOOR_Y[1]);
    stop(b - 0.025, b + 0.02, DOOR_Y[0], DOOR_Y[1]);
    stop(a + 0.025, b - 0.025, DOOR_Y[1] - 0.025, DOOR_Y[1] + 0.02);
    // the grab irons at both posts
    for (const c of [0.5, 1.49]) grab(m, "rdcRail", [at(c), 1.42, s * SIDE], [at(c), 2.12, s * SIDE], [0, 0, s], 0.055, 0.013);
  });
  // hinged at the post toward the saloon, swinging in
  const leaf = doorLeaves(a + 0.006, b - 0.006, s, { kind: "swing", leaves: 1, from: e > 0 ? "low" : "high" })[0]!;
  const face: Flat = { o: [0, 0, s * (SIDE - 0.04)], u: [1, 0, 0], v: [0, 1, 0], n: [0, 0, s] };
  openable(m, (mm, o) =>
    mm.moved(leaf.move(o, s * (SIDE - 0.055)), () => {
      mm.scope("leaf", () => {
        plateOn(mm, "rdcSteel", face, box(leaf.x0, leaf.x1, DOOR_Y[0] + 0.012, DOOR_Y[1] - 0.008), -0.03, 0);
        lineOn(mm, "rdcSeam", face, [[leaf.x0 + 0.035, 1.33], [leaf.x0 + 0.035, 3.16], [leaf.x1 - 0.035, 3.16], [leaf.x1 - 0.035, 1.33]], 0.014, 0.004);
        discOn(mm, "rdcBezel", face, at(0.67), 2.08, 0.03, 0, 0.02, 8);
      });
      mm.scope("glass", () => {
        const [g0, g1] = [Math.min(at(0.705), at(1.275)), Math.max(at(0.705), at(1.275))];
        field(mm, "rubber", face, rounded(box(g0 - 0.025, g1 + 0.025, 2.35, 3.045), 0.09), 0.007);
        field(mm, "glass", face, rounded(box(g0, g1, 2.375, 3.02), 0.07), 0.011);
      });
    }),
  );
  m.scope("steps", () => {
    const zi = 1.02, zo = 1.47, [x0, x1] = [a, b];
    block(m, "rdcDark", x0, x1, 0.38, 1.2, ...side(s, zi - 0.03, zi));
    for (const y of [0.4, 0.69, 0.98]) block(m, "rdcTread", x0, x1, y, y + 0.03, ...side(s, zi, zo - (y - 0.4) * 0.12));
    // their bright nosings
    for (const y of [0.4, 0.69, 0.98]) { const z = s * (zo - (y - 0.4) * 0.12 + 0.004); facing(m, "rdcTrim", [[x0, y - 0.004, z], [x1, y - 0.004, z], [x1, y + 0.036, z], [x0, y + 0.036, z]], [0, 0, s]); }
    // the cheeks and the side sheet that sweeps up from them to the body's sill
    for (const [x, d] of [[at(RDC_DOOR[0]), 1], [at(RDC_DOOR[1]), -1]] as const) m.slab("rdcJamb", [[x, 0.38, s * zi], [x, 0.38, s * zo], [x, 1.195, s * (SIDE - 0.004)], [x, 1.195, s * zi]], [e * d * 0.02, 0, 0]);
    const sheet = (q: Pt[]) => m.slab("rdcSteel", q.map((t): Vec3 => [at(t[0]), t[1], s * (zo + 0.012)]), [0, 0, -s * 0.03]);
    sheet([[0.42, 1.068], [RDC_DOOR[0] - 0.004, 1.068], [RDC_DOOR[0] - 0.004, 0.375], [0.5, 0.375]]);
    sheet([[RDC_DOOR[1] + 0.004, 1.09], [RDC_DOOR[1] + 0.004, 0.375], [1.5, 0.375], [1.62, 0.76], [1.62, 1.09]]);
    sheet([[1.62, 1.09], [1.62, 0.76], [1.74, 0.82], [1.96, 1.09]]);
    m.facets("rdcDark", Array.from({ length: 6 }, (_, i): Vec3[] => { const g = (k: number): Vec3 => [at(1.55 + 0.035 * Math.cos((k * Math.PI) / 4)), 0.88 + 0.045 * Math.sin((k * Math.PI) / 4), s * (zo + 0.016)]; return [g(0), g(i + 1), g(i + 2)]; }).flat(), [0, 0, s]);
  });
}

/** The baggage door on side s: a wide leaf set into the side, its window at the top. */
function baggageDoor(m: MeshBuilder, s: number): void {
  const [a, b] = xs(RDC_BAGGAGE[0], RDC_BAGGAGE[1]), f = sideFlat(s), d: Flat = { o: [0, 0, s * (SIDE - 0.045)], u: [1, 0, 0], v: [0, 1, 0], n: [0, 0, s] };
  reveal(m, s, a, b, 0.05);
  field(m, "rdcLeaf", d, box(a, b, DOOR_Y[0], DOOR_Y[1]));
  lineOn(m, "rdcSeam", d, [[a + 0.05, DOOR_Y[0]], [a + 0.05, 3.15], [b - 0.05, 3.15], [b - 0.05, DOOR_Y[0]]], 0.014, 0.004);
  field(m, "rubber", d, rounded(box(a + 0.15, b - 0.15, 2.3, 3.06), 0.09), 0.007);
  field(m, "glass", d, rounded(box(a + 0.18, b - 0.18, 2.33, 3.03), 0.07), 0.011);
  for (const q of line([[a - 0.03, 1.1], [a - 0.03, 3.255], [b + 0.03, 3.255], [b + 0.03, 1.1]], 0.05)) plateOn(m, "rdcTrim", f, q, -0.01, 0.028);
  plateOn(m, "rdcTread", f, box(a, b, 1.2, 1.265), -0.01, 0.045);
}

/** The corrugations along p0..p1 on side s: rounded ribs over a dark ground, their ends closed. */
function ribs(m: MeshBuilder, s: number, p0: number, p1: number): void {
  const [a, b] = xs(p0, p1), f = sideFlat(s);
  field(m, "rdcGroove", f, box(a, b, RIBS.y, RIBS.y + RIBS.pitch * RIBS.n), 0.003);
  for (let k = 0; k < RIBS.n; k++) {
    const y = RIBS.y + k * RIBS.pitch, P = (x: number, q: Pt): Vec3 => [x, y + q[0], s * (SIDE + q[1])];
    for (let i = 0; i + 1 < RIB.length; i++) {
      const u = RIB[i]!, v = RIB[i + 1]!;
      facing(m, i === 0 ? "rdcShade" : "rdcRib", [P(a, u), P(b, u), P(b, v), P(a, v)], [0, u[1] - v[1], s * (v[0] - u[0])]);
    }
    for (const x of [a, b]) facing(m, "rdcRib", RIB.map((q) => P(x, q)), [x === a ? -1 : 1, 0, 0]);
  }
}

function sides(m: MeshBuilder, l: Layout): void {
  for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => {
    const f = sideFlat(s);
    const pane = (mat: string, p: Pt, y: Pt, r: number) => {
      const [a, b] = xs(p[0], p[1]);
      field(m, "rubber", f, rounded(box(a, b, y[0], y[1]), r), 0.006);
      field(m, mat, f, rounded(box(a + 0.03, b - 0.03, y[0] + 0.03, y[1] - 0.03), r - 0.02), 0.012);
    };
    m.scope("windows", () => l.windows.forEach((w, i) => m.scope(`window ${i + 1}`, () => pane("glass", w, WIN_Y, 0.1))));
    // the A end's left side is -z, the B end's left +z: each has the toilet's window, the A end only in the coach
    m.scope("small windows", () => {
      if (s > 0) pane("rdcFrost", [RDC_LENGTH - TOILET[1], RDC_LENGTH - TOILET[0]], WIN_Y, 0.09);
      else if (l.type === "rdc1") pane("rdcFrost", TOILET, WIN_Y, 0.09);
      if (l.type === "rdc2") pane("glass", NARROW, WIN_Y, 0.09);
    });
    m.scope("corrugations", () => l.ribs.forEach((r) => ribs(m, s, r[0], r[1])));
    m.scope("mouldings", () => {
      for (const r of l.belt) {
        const [a, b] = xs(r[0], r[1]);
        for (const y of [2.052, 2.915, 2.96]) plateOn(m, "rdcTrim", f, box(a, b, y, y + 0.024), -0.004, 0.017);
        plateOn(m, "rdcTrim", f, box(a, b, EAVE - 0.03, EAVE - 0.004), -0.004, 0.014);
      }
      // the joints of the baggage room's plain sheets
      if (l.type === "rdc2") for (const p of [4.75, 6.05]) field(m, "rdcSeam", f, box(...xs(p, p + 0.01), 2.08, 2.9), 0.003);
    });
    m.scope("sand hatches", () => {
      for (const e of [1, -1]) for (const c of [3.06, 4.82]) {
        // no hatch under the baggage door
        if (l.type === "rdc2" && e > 0 && c < 4) continue;
        const [a, b] = [Math.min(e * (RDC_HALF - c), e * (RDC_HALF - c - 0.38)), Math.max(e * (RDC_HALF - c), e * (RDC_HALF - c - 0.38))];
        plateOn(m, "rdcPlate", f, box(a, b, 1.77, 2.0), 0, 0.05);
      }
    });
    m.scope("lettering", () => {
      const mid = X(12.09), text = l.type === "rdc1" ? "READING COMPANY" : "BOSTON AND MAINE";
      roman(m, "rdcInk", f, text, mid, s, 3.055, 0.185, l.type === "rdc1" ? 0.36 : 0.27, l.type === "rdc1" ? 0.66 : 0.45);
      plateOn(m, "rdcPlate", f, box(mid - 0.36, mid + 0.36, 1.52, 1.68), 0, 0.05);
      plain(m, "rdcInk", f, l.number, mid, s, 1.55, 0.1, 0.075, 0.035, 0.016, 0.054);
      for (const e of [1, -1]) {
        // the lit number by each end; at the baggage end it is on the pier between the doors
        const pier = l.type === "rdc2" && e > 0, x = e * (RDC_HALF - (pier ? 1.86 : 2.65)), y = pier ? 3.1 : 3.11;
        plateOn(m, "rdcTrim", f, rounded(box(x - 0.2, x + 0.2, y - 0.105, y + 0.105), 0.1), 0, 0.014);
        plateOn(m, "rdcBezel", f, rounded(box(x - 0.175, x + 0.175, y - 0.08, y + 0.08), 0.078), 0.005, 0.02);
        plain(m, "rdcWhite", f, l.number, x, s, y - 0.045, 0.09, 0.05, 0.018, 0.012, 0.024);
        if (pier) bmMark(m, f, x, s, 2.48, ["rdcGold", "rdcOutline", "rdcGold"], 0.42, 0.68);
      }
    });
    for (const e of [1, -1]) m.scope(e > 0 ? "A end door" : "B end door", () => cornerDoor(m, e, s));
    if (l.type === "rdc2") m.scope("baggage door", () => baggageDoor(m, s));
  });
}

// --- the roof --------------------------------------------------------------------------------------

/** The roof's outline by arc length from the eave: the point [z, y] and the outward normal there. */
const ARC: number[] = ROOF.reduce((t: number[], q, i) => { t.push(i ? t[i - 1]! + Math.hypot(q[0] - ROOF[i - 1]![0], q[1] - ROOF[i - 1]![1]) : 0); return t; }, []);
function arcAt(u: number): { p: Pt; n: Pt } {
  let i = 0;
  while (i + 2 < ARC.length && u > ARC[i + 1]!) i++;
  const a = ROOF[i]!, b = ROOF[i + 1]!, l = ARC[i + 1]! - ARC[i]!, t = (u - ARC[i]!) / l;
  return { p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], n: [(b[1] - a[1]) / l, (a[0] - b[0]) / l] };
}

function roofRibs(m: MeshBuilder): void {
  const [a, b] = [-(RDC_HALF - DOME - 0.02), RDC_HALF - DOME - 0.02], len = ARC[ARC.length - 1]!, n = 18, pitch = len / n;
  for (const s of [1, -1]) for (let k = 0; k < n; k++) {
    const u = (k + 0.5) * pitch, c = arcAt(u).n, P = (x: number, du: number, h: number): Vec3 => { const q = arcAt(u + du).p; return [x, q[1] + c[1] * h, s * (q[0] + c[0] * h)]; };
    const w = pitch * 0.31, prof: Pt[] = [[-w, -0.002], [-w * 0.55, 0.018], [w * 0.55, 0.018], [w, -0.002]];
    for (let i = 0; i < 3; i++) {
      const p = prof[i]!, q = prof[i + 1]!, lean = i - 1;
      facing(m, "rdcRoofRib", [P(a, p[0], p[1]), P(b, p[0], p[1]), P(b, q[0], q[1]), P(a, q[0], q[1])], [0, c[1] + lean * c[0], s * (c[0] - lean * c[1])]);
    }
  }
}

/** The raised edge where the smooth dome lies over the ribbed roof. */
function collar(m: MeshBuilder, e: number): void {
  const half = (c: number, h: number): Vec3[] => ROOF.map((q, i): Vec3 => {
    const n = i ? arcAt(ARC[i]! - 1e-6).n : arcAt(0).n, o = i + 1 < ROOF.length ? arcAt(ARC[i]! + 1e-6).n : [0, 1] as Pt;
    return [e * (RDC_HALF - c), q[1] + ((n[1] + o[1]) / 2) * h, q[0] + ((n[0] + o[0]) / 2) * h];
  });
  const ring = (c: number, h: number): Vec3[] => { const r = half(c, h); return [...r, ...r.slice(0, -1).reverse().map((p): Vec3 => [p[0], p[1], -p[2]])]; };
  const rows = [ring(DOME - 0.05, -0.01), ring(DOME - 0.035, 0.03), ring(DOME + 0.02, 0.03), ring(DOME + 0.02, -0.01)];
  skin(m, "rdcTrim", rows.slice(0, 3), () => [e * (RDC_HALF - DOME - 0.2), 2.6, 0]);
  const r0 = rows[2]!, r1 = rows[3]!;
  for (let i = 0; i + 1 < r0.length; i++) facing(m, "rdcTrim", [r0[i]!, r0[i + 1]!, r1[i + 1]!, r1[i]!], [-e, 0, 0]);
}

/** The housing of the radiators and fans over the car's middle: the mark of the type. */
function housing(m: MeshBuilder): void {
  const row = (p: number, dir: number, t: number): Vec3[] => {
    const half = HOUSING_RING.map((q, k): Vec3 => {
      const e = HOUSING_END[k]!, run = (k === 2 ? HOUSING.top : HOUSING.side) * t;
      return [X(p + dir * run), q[1] + (e[1] - q[1]) * t ** 1.5, q[0] + (e[0] - q[0]) * t ** 1.8];
    });
    return [half[0]!, half[1]!, half[2]!, [half[2]![0], half[2]![1], -half[2]![2]], [half[1]![0], half[1]![1], -half[1]![2]], [half[0]![0], half[0]![1], -half[0]![2]]];
  };
  const T = [0, 0.2, 0.4, 0.6, 0.8, 1];
  const rows = [...[...T].reverse().map((t) => row(HOUSING.p[0], -1, t)), ...T.map((t) => row(HOUSING.p[1], 1, t))];
  skin(m, "rdcDome", rows, (r) => [(rows[r]![0]![0] + rows[r + 1]![0]![0]) / 2, 3.4, 0]);
  for (const s of [1, -1]) {
    const flat = (k: number): Flat => {
      const a = HOUSING_RING[k]!, b = HOUSING_RING[k + 1]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]), dz = (b[0] - a[0]) / l, dy = (b[1] - a[1]) / l;
      return { o: [0, a[1], s * a[0]], u: [1, 0, 0], v: [0, dy, s * dz], n: [0, -dz, s * dy] };
    };
    const low = flat(0), high = flat(1);
    for (const r of RADIATORS) {
      const [a, b] = xs(r[0], r[1]), mid = (a + b) / 2;
      // the radiator behind its mesh, in two frames
      m.scope("radiator", () => {
        plateOn(m, "rdcTrim", high, box(a - 0.05, b + 0.05, 0.06, 0.95), 0, 0.02);
        for (const [x0, x1] of [[a, mid - 0.02], [mid + 0.02, b]] as const) {
          field(m, "rdcMesh", high, box(x0, x1, 0.1, 0.91), 0.026);
          for (let i = 1; i < 5; i++) field(m, "rdcSlot", high, box(x0, x1, 0.1 + 0.162 * i - 0.012, 0.1 + 0.162 * i + 0.012), 0.029);
        }
      });
      // the louvred plate under it
      m.scope("louvres", () => {
        plateOn(m, "rdcRib", low, box(a - 0.04, b + 0.04, 0.1, 0.5), 0, 0.02);
        for (let i = 0; i < 10; i++) for (let j = 0; j < 4; j++) {
          const x = a + ((b - a) * (i + 0.5)) / 10, y = 0.165 + 0.09 * j;
          field(m, "rdcSlot", low, box(x - 0.055, x + 0.055, y - 0.018, y + 0.018), 0.024);
        }
      });
    }
    // the ribs between the plates, the engines' exhausts over them
    const [c0, c1] = xs(RADIATORS[0]![1] + 0.08, RADIATORS[1]![0] - 0.08);
    for (let i = 0; i < 4; i++) plateOn(m, "rdcRoofRib", low, box(c0, c1, 0.13 + 0.09 * i, 0.18 + 0.09 * i), -0.004, 0.018);
    exhaust(m, X(12.0), s * 0.76, 4.27, 4.49, 0.2, 0.16);
  }
}

/** The ventilators on the roof's shoulder: two at the B end, one at the A end, both sides. */
function vents(m: MeshBuilder): void {
  const a: Pt = [1.478, 3.42], b: Pt = [1.262, 3.69], l = Math.hypot(b[0] - a[0], b[1] - a[1]), dz = (b[0] - a[0]) / l, dy = (b[1] - a[1]) / l;
  for (const s of [1, -1]) {
    const f: Flat = { o: [0, a[1], s * a[0]], u: [1, 0, 0], v: [0, dy, s * dz], n: [0, -dz, s * dy] };
    for (const p of [2.33, RDC_LENGTH - 2.67, RDC_LENGTH - 3.27]) {
      const [x0, x1] = xs(p, p + 0.34);
      plateOn(m, "rdcTrim", f, box(x0, x1, 0, l), -0.06, 0.062);
      field(m, "rdcMesh", f, box(x0 + 0.04, x1 - 0.04, 0.04, l - 0.04), 0.066);
      for (let i = 1; i < 4; i++) field(m, "rdcRoofRib", f, box(x0 + 0.04, x1 - 0.04, 0.04 + ((l - 0.08) * i) / 4 - 0.012, 0.04 + ((l - 0.08) * i) / 4 + 0.012), 0.07);
    }
  }
}

/** Trumpets on the dome, on the engineer's side: one on the Reading's car, a chime of five on the Boston and Maine's. */
function horns(m: MeshBuilder, e: number, road: RdcRoad): void {
  const trumpet = (c: number, z: number, y: number, dir: number, len: number, r: number) => {
    const at = (k: number) => e * (RDC_HALF - c + dir * len * k), ring = (q: number): Pt[] => ngon(8, q, Math.PI / 8, z, y);
    m.sweep("rdcHorn", "x", ring(r * 0.28), at(0), ring(r * 0.42), at(0.65), false);
    m.sweep("rdcHorn", "x", ring(r * 0.42), at(0.65), ring(r), at(1));
    facing(m, "rdcBezel", ring(r * 0.8).map((q): Vec3 => [at(1) + e * dir * 0.005, q[1], q[0]]), [e * dir, 0, 0]);
  };
  if (road === "reading") {
    m.rod("rdcHorn", [e * (RDC_HALF - 1.12), 3.86, e * 0.42], [e * (RDC_HALF - 1.12), 4.1, e * 0.42], 0.025, 6);
    trumpet(1.24, e * 0.42, 4.1, 1, 0.5, 0.085);
    return;
  }
  m.rod("rdcHorn", [e * (RDC_HALF - 1.1), 4.0, e * 0.16], [e * (RDC_HALF - 1.1), 4.0, e * 0.76], 0.03, 6);
  for (const z of [0.26, 0.66]) m.rod("rdcHorn", [e * (RDC_HALF - 1.1), 3.84, e * z], [e * (RDC_HALF - 1.1), 4.0, e * z], 0.022, 5);
  const chime: ReadonlyArray<readonly [number, number, number, number]> = [[0.2, 1, 0.44, 0.1], [0.46, 1, 0.34, 0.085], [0.7, 1, 0.28, 0.075], [0.33, -1, 0.3, 0.08], [0.59, -1, 0.24, 0.07]];
  for (const q of chime) trumpet(1.1 - q[1] * 0.02, e * q[0], 4.06, q[1], q[2], q[3]);
}

function roof(m: MeshBuilder, l: Layout): void {
  m.scope("ribs", () => roofRibs(m));
  for (const e of [1, -1]) m.scope("dome edge", () => collar(m, e));
  m.scope("radiator housing", () => housing(m));
  m.scope("ventilators", () => vents(m));
  for (const e of [1, -1]) m.scope("horn", () => horns(m, e, l.road));
  // the flue both photographs of 6211 show behind the housing, on the right
  if (l.road === "bm") m.scope("flue", () => { solid(m, "rdcTrim", ngon(8, 0.07, 0, X(17.9), 0.95), 3.75, 4.2); solid(m, "rdcTrim", ngon(8, 0.12, 0, X(17.9), 0.95), 4.18, 4.25); });
}

// --- the car ---------------------------------------------------------------------------------------

function draw(m: MeshBuilder, l: Layout): void {
  m.scope("body", () => {
    m.scope("shell", () => shell(m, l));
    sides(m, l);
    const leaves: SliceDoorway[] = [1, -1].flatMap((s) => cornerDoors().map((d) => ({ s, d0: d[0], d1: d[1], y0: DOOR_Y[0], y1: DOOR_Y[1] })));
    const panes: SliceDoorway[] = [1, -1].flatMap((s) => l.windows.map((w) => ({ s, d0: w[0] + 0.03, d1: w[1] - 0.03, y0: WIN_Y[0] + 0.03, y1: WIN_Y[1] - 0.03 })));
    sliceCabin(m, section(SIDE - 0.035), X, 0.46, RDC_LENGTH - 0.46, leaves, panes);
  });
  m.scope("roof", () => roof(m, l));
  for (const e of [1, -1]) m.scope(e > 0 ? "A end" : "B end", () => drawRdcEnd(m, e, l.road));
  m.scope("underfloor", () => drawRdcUnderfloor(m));
  m.scope("running gear", () => {
    for (const e of [1, -1]) m.scope(e > 0 ? "A truck" : "B truck", () => m.bogie(() => drawRdcTruck(m, e * (RDC_HALF - RDC_TRUCK_P))));
  });
}

const typeOf = (params?: ParamValues): RdcType => (resolveParams(RDC_PARAMS, params).variant === "rdc2" ? "rdc2" : "rdc1");

export function buddRdc(params?: ParamValues): MeshBuilder {
  const l = layoutOf(typeOf(params));
  const m = new Builder({ ...INTERIOR_PALETTE, ...CARBODY_PALETTE, ...COMMON, rdcHorn: paint(l.road === "bm" ? "#b9b6ad" : "#6c7174", 0.45), ...CAR_PAINT[l.road] });
  // the photograph of 9163 shows its B end in front
  if (l.type === "rdc1") m.turned(0, () => draw(m, l));
  else draw(m, l);
  return m;
}

export function buddRdcLod(params?: ParamValues): MeshBuilder {
  const l = layoutOf(typeOf(params)), first = l.type === "rdc2" ? NARROW[0] : l.windows[0]![0], last = l.windows[l.windows.length - 1]![1];
  const bands: LodBand[] = [[1.0, 2.05, "rdcLodRib"], [2.05, EAVE, "rdcSteel"], [EAVE, 3.98, "rdcRoofRib"]];
  const end = (e: number) => ({
    tip: [[1.0, e * (RDC_HALF - 0.19)], [3.66, e * (RDC_HALF - 0.19)], [3.98, e * (RDC_HALF - DOME)]] as Array<readonly [number, number]>,
    windows: [{ u: [-1.27, 1.27] as const, y: [2.34, 3.04] as const, mat: LOD_GLASS }],
  });
  const body: UnitBody = {
    y0: 1.0, hw: [[1.0, 1.44], [1.14, SIDE], [EAVE, SIDE], [3.72, 1.2], [3.98, 0.4]], side: bands, roof: "rdcRoofRib", front: end(1), rear: end(-1),
    windows: [{ u: [X(last), X(first)] as const, y: [WIN_Y[0], WIN_Y[1]] as const, mat: LOD_GLASS }],
  };
  const turn = l.type === "rdc1", k = turn ? -1 : 1, h0 = k * X(HOUSING.p[0] - 0.6), h1 = k * X(HOUSING.p[1] + 0.6);
  const parts = [
    ...bogieParts([1, -1].map((e) => [e * (RDC_HALF - RDC_TRUCK_P), 1.72] as const), 1.0),
    roofPart("rdcDome", Math.min(h0, h1), Math.max(h0, h1), 1.42, 0.6, 3.5, 4.445),
    underPart(-6.4, 6.4, 0.4, 1.0, 1.3, 50, undefined, "rdcPan"),
  ];
  return fitUnit({ palette: { ...CARBODY_PALETTE, ...COMMON, ...CAR_PAINT[l.road], rdcLodRib: paint("#8d9498", 0.35) }, bodies: [turn ? turnBody(body, 0) : body], parts }, 100);
}
