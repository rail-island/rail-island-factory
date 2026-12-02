// SOR NS 12 (docs/models/prague-fleet.md): the low-floor city bus SOR Libchavy has
// built since 2016 (designed by Patrik Kotas), the NB 12's successor, here in its two
// electric forms in Prague (DPP) in the current PID livery: the battery-electric ENS 12
// (the NS 12 electric, renamed in 2025; 18 delivered in 2025 with Skoda Electric
// traction gear) and the TNS 12 trolleybus on the same body (four built in 2023 for
// Zlin, taken by DPP from December 2025, fleet numbers 511-514). A refined world bus
// (worldBusKit.ts, `detail: true`) at SOR's published size: 12.0 m long, 2.55 m wide,
// 3.2 m high over the roof's battery fairing, wheelbase 5.9 m, three double doors 1.2 m
// wide (the floor plan of SOR's NS 12 electric brochure), modelled on the photographs in
// assets/sor-ns12/. The id is stored in the game's saved maps: never rename it.
//
// The look: a deep windscreen under a dark roof cap, framed by light grey pillars that
// run down the corners into the lamp pods; under the screen a black panel, the grey
// "smile" across the face between the pods (its left half red with the dpp emblem in
// the PID livery, "pid" on the right half), a black bumper. PID's sides: light silver
// grey, the windows in a black band, red blocks low round the wheels and red panels on
// the roof fairing's side over them; the tail black above the engine lid, the lid and
// bumper grey with a red left half, three round lamps in a grey column each side.

import type { MeshBuilder } from "../meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "../design.ts";
import { endLamp, endLettering, endShape, endSlab, sidePoint, sideSlab, type BusFrame } from "../busKit.ts";
import { roofBox, type CityCtx } from "../cityBuses.ts";
import { block } from "../vehicleParts.ts";
import { worldBus, worldBusLod, type Band, type WorldBusSpec } from "../worldBusKit.ts";
import { g, lowFloor, type WorldBus } from "../worldBuses.ts";

export const NS12_PARAMS: readonly ParamSpec[] = [
  { name: "variant", title: "Variant", default: "ens12", values: [{ value: "ens12", title: "ENS 12" }, { value: "tns12", title: "TNS 12" }] },
];

/** SOR's figures (NS 12 electric brochure): 12.0 m, wheelbase 5.9 m, 3.2 m over the battery fairing; wheels 275/70 R 22.5. */
const NS12_LENGTH = 12.0;
const NS12_HEIGHT = 3.2;
/** The front axle 2.55 m behind the nose (a projective fit of the side photo of 3068 through the doors and the tail). */
const NS12_AXLES = [{ at: 2.55 }, { at: 8.45, drive: true }] as const;
/** The three double doors on the right, 1.2 m wide, from the brochure's floor plan (74 px/m). */
const NS12_DOORS: Array<[number, number]> = [[0.4, 1.62], [4.71, 5.95], [9.61, 10.81]];

/** PID's colours on the NS 12: silver grey, the fairing a lighter silver, red, black, the dark roof cap. */
const NS12_LIVERY = {
  body: "#c6c9cc", pod: "#d3d5d8", red: "#d81f2a", band: "#141619", cap: "#2a2c30",
  bumper: "#141619", mesh: "#9a9ea3", pict: "#2f63b4",
  // the pillars, lamp pods and smile: a light grey (the kit's chrome made matt)
  chrome: "#bfc2c6",
};

/** The window band (glass 1.15-2.45 m) and the fairing's red panels' height on the side. */
const NS12_BAND: readonly [number, number] = [1.08, 2.52];
const NS12_GLASS: readonly [number, number] = [1.15, 2.45];
/** The eave: the fairing's side rounds over into its top above it (0.28 m). */
const NS12_EAVE = 2.92;
const NS12_PANEL: readonly [number, number] = [2.56, NS12_EAVE - 0.03];
/** PID's red blocks low on the sides round the wheels (u, metres from the nose). */
const NS12_RED_LOW: ReadonlyArray<readonly [number, number]> = [[1.62, 3.75], [7.7, 9.45]];
/** The red panels on the fairing over them: the bottom edge's span, the top 0.15 m further forward. */
const NS12_RED_HIGH: ReadonlyArray<readonly [number, number]> = [[1.85, 3.55], [7.85, 9.3]];
/** The lid's top at the tail, under the black upper tail. */
const NS12_LID = 1.57;

function ns12Paint(): Band[] {
  const L = NS12_LENGTH;
  return [
    // the face black from the bumper to the cap, the dark lower front of both sides behind the pillars
    [-1, 0.3, 0.27, 2.98, "band"],
    [0.2, NS12_DOORS[0]![1], 0.27, NS12_BAND[0], "band"],
    ...NS12_RED_LOW.map(([a, b]): Band => [a, b, 0.27, NS12_BAND[0], "red"]),
    // the window band, the black upper tail and its corners
    [0.2, L - 0.1, NS12_BAND[0], NS12_BAND[1], "band"],
    [L - 0.12, L + 1, NS12_LID, 3.4, "band"],
    // the dark roof cap over the windscreen and back over the roof's front
    [-1, 0.95, 2.98, 3.4, "cap"],
    [0.2, 1.1, NS12_BAND[1], 2.98, "cap"],
  ];
}

export function ns12Spec(p?: ParamValues): WorldBusSpec {
  const tns = resolveParams(NS12_PARAMS, p).variant === "tns12";
  const base = lowFloor({
    length: NS12_LENGTH, height: NS12_HEIGHT,
    axles: NS12_AXLES.map((a) => ({ ...a })),
    doors: NS12_DOORS,
    livery: NS12_LIVERY,
    rake: 0.28,
    paint: ns12Paint(),
    // the low box at the rear of the fairing (the rear photo of 3021)
    roof: [[10.8, 11.65, 0.75, NS12_HEIGHT + 0.08, "cap"]],
    ...(tns ? { trolley: 5.0 } : {}),
  });
  const hw = 2.55 / 2;
  return {
    ...base,
    eave: NS12_EAVE,
    // the face's corners round back 0.5 m along the side and 0.32 m across
    front: { ...base.front, from: 1.0, chamfer: [0.5, 0.32] },
    rear: { from: NS12_EAVE - 0.25, rake: 0.05, chamfer: [0.3, 0.14] },
    pane: { glass: [NS12_GLASS[0], NS12_GLASS[1]], inset: 0.02, glassMat: "glassDark" },
    windows: [[0.45, NS12_LENGTH - 0.25]],
    pitch: 1.5,
    door: { bottom: 0.3, top: NS12_BAND[1] - 0.04, leafMat: "frame", panes: [[0.42, NS12_BAND[1] - 0.12]], leaves: 2 },
    // the deep windscreen from 1.0 m, the display behind its top (amber dot-matrix)
    screen: { y0: 1.0, y1: 2.84, half: hw - 0.17, sign: [2.42, 2.66] },
    // the kit's clusters sit under the grey lamp pods the extras draw over them
    lamps: { kind: "corner", y0: 0.6, y1: 0.8, w: 0.3 },
    grille: undefined,
    back: { window: [1.75, 2.68, hw - 0.3], lamps: 0.84 },
    detail: true,
    finish: {
      badge: { y: 0.98, r: 0.055 },
      // no bumper of the kit's: the face is black to the road, the tail drawn by the extras
      bumper: null,
      name: { y: 1.66, half: 0.13 },
      rearPlateOnLid: 0.95,
    },
    extras: (c, s) => ns12Extras(c, s, tns),
  };
}

/** A flat convex outline (u, y points) on side `sd`, `proud` out of the shell; within one piece of the section. */
function sidePolyU(c: CityCtx, mat: string, sd: number, pts: Array<[number, number]>, proud: number): void {
  c.m().slab(mat, pts.map(([u, y]) => sidePoint(c.frame, sd, c.x(u), y, proud)), [0, 0, -sd * (2 * proud + 0.02)]);
}

/**
 * A round lamp on an end: its lens and a dark or chrome ring round it, both sunk only a few
 * millimetres (endShape's depth), so their backs never meet the kit's lamps' backs under them.
 */
function roundLamp(m: MeshBuilder, f: BusFrame, end: 1 | -1, mat: string, ring: string, z: number, y: number, r: number, proud: number): void {
  const pts = (rr: number): Array<[number, number]> => Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2;
    return [z + rr * Math.cos(a), y + rr * Math.sin(a)];
  });
  endShape(m, ring, f, end, pts(r + 0.022), proud - 0.008, 0.02 - proud);
  endShape(m, mat, f, end, pts(r), proud, 0.01 - proud);
}

/** A grey lamp pod on the nose's corner `sd`: the LED arc over two round lenses, the fog lamp under them. */
function lampPod(m: MeshBuilder, f: BusFrame, hw: number, sd: number): void {
  const z0 = sd > 0 ? hw - 0.42 : -hw + 0.02;
  const z1 = sd > 0 ? hw - 0.02 : -hw + 0.42;
  endSlab(m, "chrome", f, 1, z0, z1, 0.47, 1.02, 0.036);
  // the daytime LED arc: seven dots over the lenses, rising outward
  for (let i = 0; i < 7; i++) {
    const t = i / 6;
    endLamp(m, "lampHead", f, 1, sd * (hw - 0.4 + 0.3 * t), 0.86 + 0.1 * t * t, 0.018, 0.046, undefined, 6);
  }
  // the head lamps: the outer one higher (the photos of 3017, 3023), dark rings round them
  roundLamp(m, f, 1, "lampHead", "frame", sd * (hw - 0.14), 0.74, 0.05, 0.05);
  roundLamp(m, f, 1, "lampHead", "frame", sd * (hw - 0.3), 0.66, 0.045, 0.05);
  // the indicator at the pod's top outer corner, the fog lamp low in it
  endSlab(m, "lampAmber", f, 1, sd > 0 ? hw - 0.12 : -hw + 0.04, sd > 0 ? hw - 0.04 : -hw + 0.12, 0.9, 0.98, 0.046);
  roundLamp(m, f, 1, "lampHead", "frame", sd * (hw - 0.22), 0.53, 0.035, 0.05);
}

/** The NS 12's own fittings: the face's pillars, pods and smile, the tail, the fairing's panels and names, the roof gear. */
function ns12Extras(c: CityCtx, s: WorldBusSpec, tns: boolean): void {
  const hw = c.hw;
  const H = s.height;
  c.d.fit("ns12 nose", c.nose, () => {
    const m = c.m();
    const f = c.frame;
    // the light grey pillars up the corners from the pods to the cap
    for (const sd of [-1, 1]) {
      const [z0, z1] = sd > 0 ? [hw - 0.24, hw - 0.03] : [-hw + 0.03, -hw + 0.24];
      endSlab(m, "chrome", f, 1, z0, z1, 1.02, 2.96, 0.024);
      lampPod(m, f, hw, sd);
    }
    // the grey smile across the face between the pods, dipping to the middle; its left half red (PID)
    const smile = (z0: number, z1: number, mat: string): void => {
      const lo = (z: number): number => 0.545 + 0.12 * (z / 0.86) ** 2;
      const hi = (z: number): number => 0.75 + 0.19 * (z / 0.86) ** 2;
      const n = 3;
      for (let i = 0; i < n; i++) {
        const a = z0 + ((z1 - z0) * i) / n;
        const b = z0 + ((z1 - z0) * (i + 1)) / n;
        const [za, zb] = a < b ? [a, b] : [b, a];
        endShape(m, mat, f, 1, [[za, lo(za)], [zb, lo(zb)], [zb, hi(zb)], [za, hi(za)]], 0.012);
      }
    };
    smile(0, 0.86, "chrome");
    smile(-0.86, 0, "red");
    // "pid" in red on the grey half, the dpp emblem and name in white on the red
    endLettering(m, f, 1, 0.3, 0.6, 0.6, 0.08, 0.016, "red");
    endLamp(m, "body", f, 1, -0.38, 0.66, 0.035, 0.016, undefined, 8);
    endLettering(m, f, 1, -0.33, -0.12, 0.64, 0.06, 0.016, "body");
    // the fleet number in white on the black panel, right of the badge (the bus's left)
    endLettering(m, f, 1, -0.62, -0.3, 1.05, 0.08, 0.026, "body");
    // the accessibility pictograms on the glass's foot, the bus's right
    for (const z of [0.28, 0.42, 0.56]) endLamp(m, "pict", f, 1, z, 1.08, 0.045, 0.026, undefined, 10);
  });
  c.d.fit("ns12 tail", c.tail, () => {
    const m = c.m();
    const f = c.frame;
    // PID's red left half on the lid and the bumper
    endSlab(m, "red", f, -1, -hw + 0.27, -0.1, 0.79, NS12_LID - 0.02, 0.006);
    // the tall bumper under the lid (grey, its left half red), black at its corners
    endSlab(m, "red", f, -1, -hw + 0.25, -0.1, 0.3, 0.76, 0.006);
    for (const sd of [-1, 1]) endSlab(m, "band", f, -1, sd > 0 ? hw - 0.2 : -hw + 0.01, sd > 0 ? hw - 0.01 : -hw + 0.2, 0.28, 0.76, 0.006);
    // the lamp columns: a grey pillar each side over the kit's, three round lamps in it
    for (const sd of [-1, 1]) {
      const zc = sd * (hw - 0.15);
      endSlab(m, "chrome", f, -1, zc - 0.13, zc + 0.13, 0.78, NS12_LID - 0.03, 0.04);
      for (const [y, mat] of [[0.92, "lampRed"], [1.14, "lampRed"], [1.36, "lampRed"]] as const) {
        roundLamp(m, f, -1, mat, "frame", zc, y, 0.06, 0.054);
      }
      // the red marker lamps at the roof's corners
      endLamp(m, sd > 0 ? "lampRed" : "lampAmber", f, -1, sd * (hw - 0.24), 2.86, 0.045, 0.02, "frame", 10);
    }
    // the fleet number left on the black over the lid, "pid" on the grey lid's right half
    endLettering(m, f, -1, -0.95, -0.62, 1.7, 0.09, 0.012, "body");
    endLettering(m, f, -1, 0.1, 0.45, 1.3, 0.1, 0.012, "red");
  });
  // the fairing's red panels on both sides, their edges leaning forward
  for (const [u0, u1] of NS12_RED_HIGH) {
    c.d.fit("fairing panels", c.x((u0 + u1) / 2), () => {
      for (const sd of [-1, 1]) {
        sidePolyU(c, "red", sd, [[u1, NS12_PANEL[0]], [u0, NS12_PANEL[0]], [u0 - 0.15, NS12_PANEL[1]], [u1 - 0.15, NS12_PANEL[1]]], 0.004);
      }
    });
  }
  // the silver swoosh from the pillar's top back up over the cap's edge, both sides
  c.d.fit("fairing panels", c.x(0.9), () => {
    for (const sd of [-1, 1]) sidePolyU(c, "chrome", sd, [[1.5, NS12_PANEL[1]], [1.2, NS12_PANEL[1]], [0.3, NS12_BAND[1] + 0.02], [0.62, NS12_BAND[1] + 0.02]], 0.004);
  });
  // "pid" in red on the silver behind the front block, both sides; the PID name on the fairing
  const xp = c.x(4.15);
  c.d.fit("names", xp, () => {
    const m = c.m();
    for (const sd of [-1, 1]) {
      for (let i = 0; i < 3; i++) sideSlab(m, "red", c.frame, sd, xp - 0.2 + i * 0.14, xp - 0.1 + i * 0.14, 0.55, 0.78, 0.008);
      sideSlab(m, "body", c.frame, sd, c.x(6.2), c.x(4.6), NS12_BAND[1] + 0.12, NS12_BAND[1] + 0.17, 0.008);
    }
  });
  // the fleet number over the front wheel's red block, the operator's name on the black band's foot
  const xn = c.x(2.3);
  c.d.fit("numbers", xn, () => {
    for (const sd of [-1, 1]) sideSlab(c.m(), "body", c.frame, sd, xn - 0.18, xn + 0.18, NS12_BAND[0] + 0.08, NS12_BAND[0] + 0.17, 0.008);
  });
  // the roof: a hatch over the saloon, and for the trolleybus the poles' hooks over the rear
  for (const u of [6.6]) {
    const [x0, x1] = [c.x(u + 0.36), c.x(u - 0.36)];
    roofBox(c, "roof hatches", x0, x1, -0.42, 0.42, H + 0.035, "frame", H - 0.06);
    c.d.fit("roof hatches", (x0 + x1) / 2, () => block(c.m(), "pod", x0 + 0.04, x1 - 0.04, H + 0.03, H + 0.065, -0.38, 0.38));
  }
  if (tns) {
    // the hooks the lowered poles rest in
    const xh = c.x(10.3);
    c.d.roofItem(xh - 0.06, xh + 0.06, -0.36, 0.36, H - 0.08, H + 0.38, "frame");
    c.d.fit("pole hooks", xh, () => {
      for (const z of [-0.3, 0.3]) {
        block(c.m(), "frame", xh - 0.04, xh + 0.04, H - 0.08, H + 0.34, z - 0.06, z - 0.045);
        block(c.m(), "frame", xh - 0.04, xh + 0.04, H - 0.08, H + 0.34, z + 0.045, z + 0.06);
      }
    });
  }
}

export function sorNs12(p?: ParamValues): MeshBuilder { return worldBus(ns12Spec(p)); }
export function sorNs12Lod(p?: ParamValues): MeshBuilder { return worldBusLod(ns12Spec(p)); }

/**
 * The design. ENS 12: about 13.5 t empty with the 308 kWh roof batteries (approx.; SOR
 * gives 20 t gross), 160 kW (the brochure's traction motor), 80 km/h. TNS 12: the
 * trolleybus with its smaller traction battery, about 13 t, the same 160 kW (approx.),
 * 80 km/h; its poles and roof gear.
 */
export const SOR_NS12: WorldBus = {
  id: "veh-sor-ns12", title: "SOR NS 12", spec: ns12Spec, build: sorNs12, buildLod: sorNs12Lod,
  params: NS12_PARAMS,
  game: g(13.5, 160, 80, [{ params: { variant: "tns12" }, weight: 13.0 }]),
  references: "sor-ns12",
};
