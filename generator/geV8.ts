// The GE 2-C+C-2 "V8" (proc-vehicle-ge-v8): the 3 kV electric locomotives General Electric
// built for Brazil from 1940 on the pattern of the New Haven's EP-4 -- 22 for the Companhia
// Paulista de Estradas de Ferro, later FEPASA's, and 15 for the Central do Brasil, where they
// were nicknamed "Escandalosa"; the last ran in 1998. Published figures: 23.101 m long,
// 3.010 m wide, 4.343 m high, 1,168 mm drivers and 914 mm guiding wheels, 165 t, 3,817 hp,
// 145 km/h.
//
// Drawn from its photographs (assets/ge-v8-paulista): the cab end is geV8Nose.ts; here the
// body between the two ends, the running gear on its two articulated frames and the roof. Both
// ends are alike: one is drawn and turned about for the other. Liveries: `paulista` (the
// default, 371 at the ABPF museum in Sao Paulo) and `fepasa` (6387 at Bauru).
// See docs/models/ge-v8.md.

import { MeshBuilder, ngon, type MaterialSpec } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { resolveParams, type GameProperties, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { ELECTRIC_LOCO_CATALOG, coil } from "./cd163.ts";
import { extrude, horn, paint } from "./dieselParts.ts";
import { block, side } from "./vehicleParts.ts";
import type { Pt } from "./sliceLoft.ts";
import { halfSlice, sideAt, sideDecal, sideLettering, sidePanel, type SliceBody } from "./sliceBody.ts";
import { CARBODY_PALETTE, carbody, carbodyShell, type CarbodySpec } from "./carbodyKit.ts";
import { box, line, type F7Section } from "./emdF7Nose.ts";
import { diamond, singleArm } from "./czElectricKit.ts";
import { enumParam } from "./emuParts.ts";
import { knuckleCoupler } from "./usHoodKit.ts";
import { LOD_GLASS, type LodBand, type LodPart } from "./lodKit.ts";
import { bogieParts, fitUnit, roofPart, type UnitBody } from "./lodUnits.ts";
import { V8_FOOT, V8_JOIN, drawV8Beam, drawV8Nose, onFairing, v8Nose, type V8Bands } from "./geV8Nose.ts";

/** Length over the couplers. */
export const V8_LENGTH = 23.101;
/** The nose's foot behind the coupler's face (measured on a true side view of the end at 153 px/m). */
const REACH = 0.96;
const TIP = V8_LENGTH / 2 - REACH;
const BODY = 2 * TIP;
const MID = BODY / 2;
/** The buffer beam's face. */
const BEAM = V8_LENGTH / 2 - 0.62;
const SHOULDER = 3.95;
const CROWN = 4.3;

/** The body between the two ends. */
const FLAT: Omit<CarbodySpec, "length" | "edges"> = {
  W: 1.5, Y: V8_FOOT + 0.04, S: SHOULDER, C: CROWN, lean: 0.985, arc: 8, roofPower: 2.25, B: V8_FOOT, wl: 1.49, A: V8_FOOT + 0.015, wa: 1.498, step: 4,
};

/** Axles from the locomotive's centre: three drivers on each frame, then the guiding truck's two. */
export const V8_DRIVERS = [1.4, 3.48, 5.56];
export const V8_GUIDES = [7.72, 9.7];
const DRIVER_R = 1.168 / 2;
const GUIDE_R = 0.914 / 2;
/** The pantographs' centres from the locomotive's. */
const PAN_X = 5.95;

// Along the side, d from the nearer end (both ends alike).
const CAB_WINDOW = [2.68, 3.38] as const;
const PLATE = [2.75, 3.35] as const;
const SILL_D = 3.95;
const SMALL_LOUVRE = [5.15, 6.05] as const;
const DOOR = [6.27, 6.92] as const;
const LADDER = [7.03, 7.5] as const;
const LOUVRE_Y = [2.96, 3.84] as const;

interface V8Livery {
  title: string;
  palette: Record<string, MaterialSpec>;
  body: string;
  /** Bands round both noses (and, `through`, the whole side). */
  bands: ReadonlyArray<V8Bands & { through?: boolean }>;
  sill: string;
  /** The slats' paint. */
  slat: string;
  field?: string;
  /** The beam's stripes over its base paint, and what shows between the pilot's bars. */
  beam: readonly [stripe: string, base: string, gap: string];
  number: string;
  style: "cp" | "fepasa";
  pantograph: "diamond" | "singleArm";
  far: readonly LodBand[];
  farCab: readonly LodBand[];
}

export const V8_LIVERIES: Record<string, V8Livery> = {
  paulista: {
    title: "Paulista",
    palette: { v8Blue: paint("#285a78"), v8Stripe: paint("#e3e7e6"), v8Cream: paint("#e6dfb0"), v8Yellow: paint("#e9bd1c") },
    body: "v8Blue", bands: [{ y0: 2.52, y1: 2.69, mat: "v8Stripe", through: true }], sill: "v8Cream", slat: "v8Cream", field: "v8Cream",
    beam: ["black", "v8Yellow", "black"], number: "371", style: "cp", pantograph: "diamond",
    far: [[V8_FOOT, 1.66, "v8Cream"], [1.66, 2.5, "v8Blue"], [2.5, 2.7, "v8Stripe"], [2.7, 3.93, "v8Cream"], [3.93, CROWN, "v8Blue"]],
    farCab: [[V8_FOOT, 2.5, "v8Blue"], [2.5, 2.7, "v8Stripe"], [2.7, CROWN, "v8Blue"]],
  },
  fepasa: {
    title: "FEPASA",
    palette: { v8Red: paint("#c4432b"), v8Stripe: paint("#efe9d2"), v8Black: paint("#26272a", 0.7), pantograph: paint("#c4432b", 0.6) },
    body: "v8Red",
    bands: [
      { y0: V8_FOOT, y1: 1.7, mat: "v8Black", through: true },
      ...[1.7, 1.97, 2.25, 2.53].map((y): V8Bands => ({ y0: y, y1: y + 0.14, mat: "v8Stripe" })),
    ],
    sill: "v8Black", slat: "v8Red", beam: ["v8Stripe", "v8Red", "v8Stripe"], number: "6387", style: "fepasa", pantograph: "singleArm",
    far: [[V8_FOOT, 1.7, "v8Black"], [1.7, CROWN, "v8Red"]],
    farCab: [[V8_FOOT, 1.7, "v8Black"], [1.7, 1.84, "v8Stripe"], [1.84, 2.25, "v8Red"], [2.25, 2.39, "v8Stripe"], [2.39, 2.53, "v8Red"], [2.53, 2.67, "v8Stripe"], [2.67, CROWN, "v8Red"]],
  },
};
export const V8_PARAMS: ParamSpec[] = [enumParam("livery", "Livery", Object.fromEntries(Object.entries(V8_LIVERIES).map(([k, l]) => [k, l.title])))];

/** Outlines in (d, y) on side s, `proud` off the wall. */
function polys(m: MeshBuilder, b: SliceBody, X: (d: number) => number, s: number, mat: string, list: readonly (readonly Pt[])[], proud: number): void {
  const tris: Pt[] = [];
  for (const p of list) for (let i = 1; i + 1 < p.length; i++) tris.push([...p[0]!], [...p[i]!], [...p[i + 1]!]);
  sideDecal(m, b, X, s, mat, tris, proud);
}

/** A louvred panel: the dark opening and the slats across it. */
function louvre(m: MeshBuilder, b: SliceBody, X: (d: number) => number, s: number, slat: string, d0: number, d1: number): void {
  const [y0, y1] = LOUVRE_Y, n = 9, p = (y1 - y0) / n;
  sidePanel(m, b, X, s, "louvre", d0, d1, y0, y1, 0.012, 0.02);
  polys(m, b, X, s, slat, Array.from({ length: n }, (_, k) => box(d0 + 0.04, d1 - 0.04, y0 + p * k + 0.014, y0 + p * k + 0.062)), 0.016);
}

/** FEPASA's mark, two leaning uprights crossed by two bars, as outlines about its centre (u to the reader's right, v up). */
const FEPASA_MARK: Pt[][] = [
  ...[-0.11, 0.11].map((u): Pt[] => [[u - 0.13, -0.38], [u - 0.05, -0.38], [u + 0.13, 0.38], [u + 0.05, 0.38]]),
  ...[-0.13, 0.13].map((v): Pt[] => [[-0.36 + v * 0.25, v - 0.045], [0.32 + v * 0.25, v - 0.045], [0.34 + v * 0.25, v + 0.045], [-0.34 + v * 0.25, v + 0.045]]),
];

function drawSide(m: MeshBuilder, b: SliceBody, X: (d: number) => number, s: number, l: V8Livery): void {
  const ends = (d0: number, d1: number): Array<[number, number]> => [[d0, d1], [BODY - d1, BODY - d0]];
  const J = V8_JOIN;
  m.scope("paint", () => {
    for (const w of l.bands) {
      if (w.through) polys(m, b, X, s, w.mat, [box(J, BODY - J, Math.max(w.y0, FLAT.Y), w.y1)], 0.004);
      // a stripe stops on a slant before the door
      else { const e = (y: number) => 4.75 + (y - 1.7) * 0.5; for (const f of [(d: number) => d, (d: number) => BODY - d]) polys(m, b, X, s, w.mat, [[[f(J), w.y0], [f(e(w.y0)), w.y0], [f(e(w.y1)), w.y1], [f(J), w.y1]]], 0.004); }
    }
    if (l.field) {
      // the light field over the stripe between the cabs, its lower corners rounded
      const [a, y0, y1, r] = [4.05, 2.74, 3.93, 0.75];
      const c = Array.from({ length: 7 }, (_, i): Pt => { const t = ((i / 6) * Math.PI) / 2; return [a + r * (1 - Math.cos(t)), y0 + r * (1 - Math.sin(t))]; });
      polys(m, b, X, s, l.field, [[...c, ...[...c].reverse().map(([d, y]): Pt => [BODY - d, y]), [BODY - a, y1], [a, y1]]], 0.004);
    }
  });
  m.scope("sill", () => block(m, l.sill, X(BODY - SILL_D), X(SILL_D), 1.4, 1.66, ...side(s, 1.4, 1.515)));
  m.scope("cab windows", () => {
    for (const [i, [d0, d1]] of ends(...CAB_WINDOW).entries()) {
      const f = (d: number) => (i ? BODY - d : d);
      const [c0, c1] = CAB_WINDOW, [y0, y1] = [3.3, 3.88];
      const pane = (g: number): Pt[] => [[c0 + g, y0 + g], [c1 - g, y0 + g], [c1 - g, y1 - g], [c0 + 0.17 + g * 0.6, y1 - g], [c0 + 0.05 + g, y1 - 0.14 - g * 0.6]].map(([d, y]): Pt => [f(d!), y!]);
      polys(m, b, X, s, "rubber", [pane(0)], 0.008);
      polys(m, b, X, s, "cabGlass", [pane(0.05)], 0.014);
      sidePanel(m, b, X, s, l.body, d0 - 0.02, d1 + 0.02, y0 - 0.045, y0 - 0.01, 0.03, 0.03);
    }
  });
  m.scope("number plates", () => {
    for (const [d0, d1] of ends(...PLATE)) {
      sidePanel(m, b, X, s, "steel", d0, d1, 1.96, 2.24, 0.014, 0.012);
      sidePanel(m, b, X, s, "black", d0 + 0.03, d1 - 0.03, 1.99, 2.21, 0.02, 0.006);
      sideLettering(m, b, X, s, l.number, (d0 + d1) / 2, 2.03, 0.14, "white", 0.026);
    }
  });
  m.scope("louvres", () => {
    for (const [d0, d1] of ends(...SMALL_LOUVRE)) louvre(m, b, X, s, l.slat, d0, d1);
    const w = (2 * (MID - 7.72)) / 6;
    for (let k = 0; k < 6; k++) louvre(m, b, X, s, l.slat, 7.72 + k * w + 0.04, 7.72 + (k + 1) * w - 0.04);
  });
  m.scope("doors", () => {
    for (const [i, [d0, d1]] of ends(...DOOR).entries()) {
      polys(m, b, X, s, "louvre", line(box(d0, d1, 1.72, 3.86), 0.016, true), 0.018);
      const rail = (d: number, y0: number, y1: number) => {
        const at = (y: number, o: number): Vec3 => [X(d), y, sideAt(b, d, Math.max(V8_FOOT + 0.05, y), s).z + s * o];
        m.rod(l.body, at(y0, 0.032), at(y1, 0.032), 0.015, 5);
        for (const y of [Math.max(1.75, y0), y1 - 0.02]) m.rod(l.body, at(y, -0.01), at(y, 0.032), 0.014, 4);
        return at;
      };
      rail(d0 - 0.05, 0.75, 3.84);
      rail(d1 + 0.05, 0.75, 3.84);
      // the ladder to the roof beside the door, two steps hung under it
      const [a, c] = i ? [BODY - LADDER[1], BODY - LADDER[0]] : LADDER;
      const at = rail(a, 1.85, 3.9);
      rail(c, 1.85, 3.9);
      for (let y = 2.1; y < 3.85; y += 0.32) { const p = at(y, 0.032); m.rod(l.body, [X(a), y, p[2]], [X(c), y, p[2]], 0.013, 4); }
      for (const y of [0.76, 1.1]) block(m, "underframe", X(d1 + 0.05), X(d0 - 0.05), y, y + 0.03, ...side(s, 1.34, 1.545));
    }
  });
  if (l.style === "fepasa") m.scope("lettering", () => {
    // beside the door on the reader's left, the name after the mark
    const u = (c: number, v: number) => c - s * v;
    const left = s > 0 ? BODY - 8.45 : 8.45;
    polys(m, b, X, s, "v8Stripe", FEPASA_MARK.map((p) => p.map(([a, v]): Pt => [u(left, a), 2.27 + v])), 0.018);
    sideLettering(m, b, X, s, "FEPASA", u(left, 1.35), 2.08, 0.36, "v8Stripe", 0.018);
  });
}

/** The Companhia Paulista's monogram on its white diamond, on the nose's door. */
function monogram(m: MeshBuilder, X: (d: number) => number): void {
  const y = 2.6;
  onFairing(m, X, "v8Stripe", [[[-0.36, y], [0, y - 0.3], [0.36, y], [0, y + 0.3]]], 0.016);
  // read from ahead: the reader's right is -z
  const arc = (c: number, r: number, h: number, a0: number, a1: number): Pt[] => Array.from({ length: 9 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / 8; return [-(c + r * Math.cos(a)), y + h + 0.095 * Math.sin(a)]; });
  onFairing(m, X, "v8Blue", [
    ...line(arc(-0.09, 0.12, 0, 0.9, 2 * Math.PI - 0.9), 0.034),
    ...line([[0, y - 0.18], [0, y + 0.16]], 0.04),
    ...line(arc(0.06, 0.13, 0.03, 2.0, -2.0), 0.034),
  ], 0.022);
}

/** A wheelset at x: tyres, wheel centres, axle, and the boxes outside the wheels. */
function wheelset(m: MeshBuilder, x: number, r: number): void {
  m.scope("wheelset", () => {
    const y = r * Math.cos(Math.PI / 24), axle = ngon(8, 0.09, 0, x, y);
    m.sweep("steel", "z", axle, -1.0, axle, 1.0);
    for (const s of [-1, 1]) {
      extrude(m, "steel", "z", ngon(24, r, Math.PI / 24, x, y), side(s, 0.665, 0.8));
      extrude(m, "wheel", "z", ngon(16, r * 0.86, 0, x, y), side(s, 0.8, 0.82));
    }
  });
}

/** One half's running gear toward +x: three drivers in their outside frame, the guiding truck ahead of them, and what hangs between. */
function runningGear(m: MeshBuilder): void {
  const axleBox = (x: number, r: number, z0: number) => {
    for (const s of [-1, 1]) {
      block(m, "bogie", x - 0.19, x + 0.19, r - 0.2, r + 0.2, ...side(s, z0, z0 + 0.14));
      const cap = side(s, z0 + 0.14, z0 + 0.19);
      extrude(m, "spring", "z", ngon(10, 0.13, 0, x, r), cap);
    }
  };
  m.scope("driving frame", () => m.bogie(() => {
    for (const x of V8_DRIVERS) { wheelset(m, x, DRIVER_R); axleBox(x, DRIVER_R, 0.98); }
    const [x0, x1] = [V8_DRIVERS[0]! - 0.95, V8_DRIVERS[2]! + 0.85];
    for (const s of [-1, 1]) {
      block(m, "bogie", x0, x1, 0.86, 1.14, ...side(s, 0.98, 1.1));
      for (const x of V8_DRIVERS) for (const k of [-0.3, 0.3]) block(m, "bogie", x + k - 0.06, x + k + 0.06, 0.4, 0.86, ...side(s, 0.98, 1.1));
      // the springs between the axles and their hangers
      for (const x of [V8_DRIVERS[0]! + 1.04, V8_DRIVERS[1]! + 1.04]) {
        block(m, "spring", x - 0.42, x + 0.42, 0.66, 0.78, ...side(s, 1.006, 1.092));
        block(m, "bogie", x - 0.05, x + 0.05, 0.5, 0.86, ...side(s, 1.0, 1.12));
      }
    }
    block(m, "underframe", x0 + 0.05, x1 - 0.05, 1.18, 1.3, -0.95, 0.95);
  }));
  m.scope("guiding truck", () => m.bogie(() => {
    for (const x of V8_GUIDES) { wheelset(m, x, GUIDE_R); axleBox(x, GUIDE_R, 0.98); }
    const [a, c] = V8_GUIDES as [number, number];
    for (const s of [-1, 1]) {
      // the frame bowed up between the axles, a coil spring on each side of every box
      const z = side(s, 0.99, 1.1);
      extrude(m, "bogie", "z", [[a - 0.6, 0.72], [c + 0.6, 0.72], [c + 0.6, 0.92], [c - 0.35, 0.98], [a + 0.35, 0.98], [a - 0.6, 0.92]], z);
      for (const x of [a, c]) for (const k of [-0.36, 0.36]) coil(m, "spring", x + k, s * 1.05, 0.44, 0.72, 0.075, 1, 6);
      extrude(m, "bogie", "z", [[a - 0.45, 0.38], [c + 0.45, 0.38], [c + 0.45, 0.44], [a - 0.45, 0.44]], side(s, 1.0, 1.1));
    }
    block(m, "underframe", a + 0.55, c - 0.55, 0.6, 1.05, -0.95, 0.95);
  }));
  m.scope("underframe", () => {
    block(m, "underframe", 0, BEAM - 0.55, 1.32, 1.49, -1.0, 1.0);
    for (const s of [-1, 1]) {
      // the air reservoir standing across behind the guiding truck, sand boxes along the sill
      extrude(m, "tank", "z", ngon(16, 0.27, 0, TIP - 3.95, 1.16), side(s, 1.02, 1.44));
      for (const x of [2.44, 4.52]) block(m, "underframe", x - 0.3, x + 0.3, 1.0, 1.4, ...side(s, 1.14, 1.4));
    }
  });
}

export function geV8(params?: ParamValues): MeshBuilder {
  const l = V8_LIVERIES[resolveParams(V8_PARAMS, params).livery!]!;
  const m = new MeshBuilder({ ...CARBODY_PALETTE, ...l.palette });
  const X = (d: number) => TIP - d;
  const J = V8_JOIN;
  const b0 = carbody({ ...FLAT, length: BODY - 2 * J, edges: [] });
  const XJ = (d: number) => X(J + d);
  // the same body addressed by d from the +x nose's tip
  const b: SliceBody = { ...b0, length: BODY, stations: b0.stations.map((d) => d + J) };
  m.scope("body", () => {
    m.scope("shell", () => carbodyShell(m, b0, XJ, (_d, y, region) => (region === "bottom" ? "underframe" : y < FLAT.Y && l.bands[0]!.y0 <= V8_FOOT ? l.bands[0]!.mat : l.body)));
    for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => drawSide(m, b, X, s, l));
  });
  const section: F7Section = {
    sideZ: (y) => Math.abs(sideAt(b0, 1, Math.max(FLAT.Y, Math.min(SHOULDER, y)), 1).z), arc: halfSlice(b0, 1).slice(-(b0.arc + 1)),
  };
  const half = () => {
    drawV8Nose(m, v8Nose(section, X), { body: l.body, bands: l.bands, shade: "louvre", rail: l.body });
    if (l.style === "cp") m.scope("monogram", () => monogram(m, X));
    drawV8Beam(m, X, BEAM, ...l.beam);
    m.scope("coupler", () => knuckleCoupler(m, 1, BEAM - 0.1, V8_LENGTH / 2, 1.02));
    runningGear(m);
  };
  m.scope("front end", half);
  m.scope("rear end", () => m.turned(0, half));
  m.scope("roof", () => {
    for (const e of [1, -1]) m.scope(e > 0 ? "front pantograph" : "rear pantograph", () => {
      if (l.pantograph === "diamond") diamond(m, { xc: e * PAN_X, roofY: 4.24, baseY: 4.42, raised: e < 0, arm: 1.45 });
      else singleArm(m, { xc: e * PAN_X, roofY: 4.22, baseY: 4.3, h: e, raised: e < 0 });
    });
    // the walkway between the pantographs and the resistors' covers
    m.scope("covers", () => { for (const x of [-2.6, 0, 2.6]) block(m, l.body, x - 1.0, x + 1.0, CROWN - 0.06, CROWN + 0.07, -0.55, 0.55); });
    m.scope("horns", () => { for (const e of [1, -1]) horn(m, e, e * (TIP - 3.0), 0.35, CROWN - 0.03); });
  });
  return m;
}

/** The V8 from afar: the long nose rising to the cab, the liveries' bands and the four running gears (no pantograph). */
export function geV8Lod(params?: ParamValues): MeshBuilder {
  const l = V8_LIVERIES[resolveParams(V8_PARAMS, params).livery!]!;
  const HOOD = 3.42, CAB = TIP - 1.95;
  const NOSE: Pt[] = [[V8_FOOT, 0], [3.0, 0.2], [HOOD, 0.8]];
  const setback: Pt[] = [[V8_FOOT, 0.95], [3.0, 0.95], [HOOD, 0.5]];
  const end = (e: 1 | -1) => ({ tip: NOSE.map(([y, d]) => [y, e * (TIP - d)] as const), setback, paint: l.farCab });
  const under = (bands: readonly LodBand[]) => bands.filter(([a]) => a < HOOD).map(([a, c, mat]): LodBand => [a, Math.min(c, HOOD), mat]);
  const body: UnitBody = {
    y0: V8_FOOT, hw: [[V8_FOOT, 1.5], [3.0, 1.49], [HOOD, 1.3]], side: under(l.far), roof: l.body, front: end(1), rear: end(-1),
    cabs: [{ x0: TIP - 4.3, x1: TIP, side: under(l.farCab) }, { x0: -TIP, x1: 4.3 - TIP, side: under(l.farCab) }],
  };
  // the cab and roof over the hoods, the windscreens standing out of its ends
  const parts: LodPart[] = [
    roofPart(l.body, -CAB, CAB, 1.5, 1.15, HOOD - 0.45, CROWN),
    roofPart(LOD_GLASS, -CAB - 0.2, CAB + 0.2, 1.32, 1.12, HOOD - 0.02, 4.04),
    ...bogieParts([[V8_DRIVERS[1]!, 2.8], [-V8_DRIVERS[1]!, 2.8], [8.7, 1.5], [-8.7, 1.5]], V8_FOOT),
  ];
  return fitUnit({ palette: { ...CARBODY_PALETTE, ...l.palette }, bodies: [body], parts }, 100);
}

export const V8_GAME: GameProperties = { weight: 165, power: 2846, maxspeed: 145, accel: null };

export const GE_V8_DESIGNS: ProceduralDesign[] = [
  {
    id: "proc-vehicle-ge-v8", title: "GE 2-C+C-2 V8", build: geV8, buildLod: geV8Lod, params: V8_PARAMS, game: V8_GAME,
    catalog: ELECTRIC_LOCO_CATALOG, references: "ge-v8-paulista",
  },
];
