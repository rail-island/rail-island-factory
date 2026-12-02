// SOR NS 18 / TNS 18 (docs/models/prague-fleet.md): the articulated 18.75 m low-floor
// city bus of SOR Libchavy's NS generation (the NB 18's successor, built since 2018,
// styled by Patrik Kotas) and its trolleybus, the TNS 18 with Cegelec's traction gear
// and 106 kWh of batteries for running off the wires. Prague (DPP) runs fifteen TNS 18s
// (101-115, 2023-2024) on line 58 Palmovka - Miskovice in the PID livery, and since
// January 2026 owns SOR's 2021 NS 18 diesel demonstrator (5998) in DPP's red, white
// and black. A refined world bus (worldBusKit.ts, `detail: true`) at the published size
// (cs.wikipedia "SOR NS 18", "SOR TNS 18"): 18.75 m long, 2.55 m wide; wheelbases
// 5.9 + 6.75 m, overhangs 2.7 / 3.4 m (axles at 2.7, 8.6, 15.35 m); four double doors
// 2-2-2-2; laid out on the photographs in assets/sor-ns18/. The id is stored in the
// game's saved maps: never rename it.
//
// The NS face: a black front from the roof cap down to a silver "smile" that dips to
// the middle between two silver lamp pods (two round lamps each), a light pillar up
// each corner continuing as an arc over the cab roof; below the smile PID's red wedge
// on the left (the right as seen from ahead) or, on the DPP demonstrator, red across.

import type { MeshBuilder, Ring } from "../meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "../design.ts";
import { endBadge, endLamp, endLettering, endShape, endSlab, sideSlab } from "../busKit.ts";
import { type CityCtx } from "../cityBuses.ts";
import { block } from "../vehicleParts.ts";
import { worldBus, worldBusLod, type Band, type WorldBusSpec } from "../worldBusKit.ts";
import { g, lowFloor, type WorldBus } from "../worldBuses.ts";

export const NS18_PARAMS: readonly ParamSpec[] = [
  { name: "variant", title: "Variant", default: "tns18", values: [{ value: "tns18", title: "TNS 18" }, { value: "ns18", title: "NS 18" }] },
];

/** The published size and axles (cs.wikipedia "SOR NS 18" infobox: overhangs 2.7 / 3.4 m, wheelbases 5.9 + 6.75 m). */
const NS18_LENGTH = 18.75;
const NS18_AXLES = [{ at: 2.7 }, { at: 8.6 }, { at: 15.35, drive: true }] as const;
/** The bodies: the front one ends 1.65 m behind the middle axle, the bellows 1.55 m (both side photos, projective fits). */
const NS18_BODIES: Array<[number, number]> = [[0, 10.25], [11.8, NS18_LENGTH]];
/** The four double doors on the right (2-2-2-2), measured on the right-side photo (105). */
const NS18_DOORS: Array<[number, number]> = [[0.5, 1.82], [4.85, 6.17], [12.8, 14.1], [16.35, 17.65]];

/** The shell's crown, the window band's head (the cant), the band's foot. */
const NS18_CROWN = 2.85;
const NS18_EAVE = 2.72;
const NS18_SILL = 1.06;
/** The front body's roof fairing (batteries, traction gear, air conditioning) and the rear body's over the poles' base. */
const NS18_FAIRING = 3.15;
const NS18_POLE_FAIRING = 3.02;
const NS18_FAIRING_HALF = 1.2;
/** The trolley poles' base on the rear body, just behind the joint (photos 112 and 105). */
const NS18_POLES = 12.4;

/** The face: the smile's top edge at the middle and at the pods, the pods' zone (the plan's rounded corners). */
const SMILE_MID = 0.8;
const SMILE_POD = 1.02;
const FACE_FLAT = 1.275 - 0.35;
/** The black bumper's top: the face's foot. */
const FACE_FOOT = 0.38;

/** PID's red blocks low on the sides and on the roof (both sides alike), metres from the nose. */
const PID_SIDE_RED: Array<[number, number]> = [[1.85, 3.66], [6.2, 7.8], [14.2, 16.3]];
const PID_ROOF_RED: Array<[number, number]> = [[1.55, 3.45], [5.75, 7.5]];

interface Ns18Look {
  tns: boolean;
  livery: Record<string, string>;
  paint: Band[];
}

function ns18Look(tns: boolean): Ns18Look {
  const L = NS18_LENGTH;
  // the face black from the smile's corners up and the roof's front over the cab; the tail's upper half
  const black: Band[] = [
    [0.2, L - 0.12, NS18_SILL, NS18_EAVE, "band"],
    [-1, 0.45, 1.05, 9, "band"],
    [0.45, 1.4, NS18_EAVE, 9, "band"],
    [L - 0.12, L + 1, 1.4, 9, "band"],
  ];
  if (tns) {
    return {
      tns,
      // PID: silver grey, red, the black window band; the corner pillars a lighter silver
      livery: { body: "#c3c6c9", silver: "#c3c6c9", red: "#d8262b", band: "#17191c", pod: "#c3c6c9", pillar: "#e3e5e7", bumper: "#1c1e21", numeral: "#f2f2f2", picto: "#2f5fb3" },
      paint: [
        // the cab's side under its window, black down to the silver skirt
        [0.2, 1.84, 0.48, NS18_SILL, "band"],
        ...PID_SIDE_RED.map(([a, b]): Band => [a, b, 0.2, NS18_SILL, "red"]),
        ...black,
        // the shoulder under the roof's red blocks, and the rear body's red stripe on its cant rail
        ...PID_ROOF_RED.map(([a, b]): Band => [a, b, NS18_EAVE, 9, "red"]),
        [14.0, 16.0, NS18_EAVE, NS18_EAVE + 0.09, "red"],
      ],
    };
  }
  return {
    tns,
    // DPP: white, the red skirt, the black window band; the corner pillars and the arc over the cab red
    livery: { body: "#f4f4f1", silver: "#c6c9cc", red: "#d2232a", band: "#17191c", pod: "#f4f4f1", pillar: "#d2232a", bumper: "#1c1e21", numeral: "#f2f2f2", picto: "#2f5fb3" },
    paint: [[-1, L + 1, 0.2, 0.8, "red"], ...black],
  };
}

export function ns18Spec(p?: ParamValues): WorldBusSpec {
  const tns = resolveParams(NS18_PARAMS, p).variant === "tns18";
  const look = ns18Look(tns);
  const base = lowFloor({
    length: NS18_LENGTH, height: NS18_CROWN,
    axles: NS18_AXLES.map((a) => ({ ...a })),
    doors: NS18_DOORS,
    bodies: NS18_BODIES,
    livery: look.livery,
    paint: look.paint,
    // the diesel's air conditioning over the rear body (the front body's fairing is drawn in extras)
    ...(tns ? {} : { roof: [[13.2, 15.2, 0.8, 3.02, "pod"]] as const }),
    ...(tns ? { trolley: NS18_POLES } : {}),
  });
  return {
    ...base,
    eave: NS18_EAVE,
    // the face upright to the smile's corners, then leaning back 0.15 m to the windscreen's head;
    // its plan rounded 0.5 m back along the side and 0.35 m across (the wrapped windscreen)
    front: { from: 1.1, rake: 0.15, chamfer: [0.5, 0.35] },
    rear: { from: NS18_EAVE - 0.2, rake: 0.05, chamfer: [0.3, 0.15] },
    pane: { glass: [NS18_SILL + 0.06, 2.45], inset: 0.02, glassMat: "glass" },
    windows: [[0.5, NS18_BODIES[0]![1] - 0.15], [NS18_BODIES[1]![0] + 0.15, NS18_LENGTH - 0.2]],
    pitch: 1.45,
    // the tall windscreen to the cap, the display behind its top (photo of 112 head-on)
    screen: { y0: 1.28, y1: NS18_EAVE - 0.03, half: 1.145, sign: [2.34, 2.6] },
    // the pods' two round lamps
    lamps: { kind: "corner", y0: 0.66, y1: 0.92, w: 0.42 },
    grille: undefined,
    back: { window: [1.55, 2.62, 0.95], lamps: 0.68 },
    detail: true,
    finish: {
      badge: { y: 0.9, r: 0.045 },
      bumper: null,
      fog: false,
      name: { y: 1.31, half: 0.13 },
      rearPlateOnLid: 0.7,
      lampBezel: "silver",
    },
    extras: (c, s) => ns18Extras(c, s, look.tns),
  };
}

/** A rounded roof section (z, y) from `y0` up to `top`, `half` wide: the fairings' cross-section. */
function fairingSection(half: number, y0: number, top: number): Ring {
  const k = Math.min(1, (top - y0) / 0.45);
  return [[-half, y0], [half, y0], [half, top - 0.15 * k], [half - 0.1, top - 0.03 * k], [half - 0.3, top], [-half + 0.3, top], [-half + 0.1, top - 0.03 * k], [-half, top - 0.15 * k]];
}

/** A fairing piece over u0..u1 (u0 < u1), its section rising from `lowA` at u0 to `top` (or falling to `lowB` at u1). */
function fairingPiece(c: CityCtx, mat: string, u0: number, u1: number, top: number, lowA = top, lowB = top): void {
  const y0 = NS18_EAVE - 0.02;
  const [x0, x1] = [c.x(u1), c.x(u0)];
  c.d.roofItem(x0, x1, -NS18_FAIRING_HALF, NS18_FAIRING_HALF, NS18_CROWN - 0.08, Math.max(lowA, lowB, top) - 0.02, mat);
  c.d.fit("roof fairing", (x0 + x1) / 2, () => c.m().sweep(mat, "x", fairingSection(NS18_FAIRING_HALF, y0, lowB), x0, fairingSection(NS18_FAIRING_HALF, y0, lowA), x1));
}

/** The NS 18's own fittings: the face, the roof fairings, the tail, the trolleybus's hooks, vents. */
function ns18Extras(c: CityCtx, s: WorldBusSpec, tns: boolean): void {
  const hw = c.hw;
  const f = c.frame;
  // ---- the face
  c.d.fit("ns face", c.nose, () => {
    const m = c.m();
    for (const sd of [-1, 1]) {
      const z = (v: number): number => sd * v;
      // the black between the smile's dip and the face's black (4 mm on the shell)
      endShape(m, "band", f, 1, [[0, SMILE_MID], [z(FACE_FLAT), SMILE_POD], [z(FACE_FLAT), 1.05], [0, 1.05]], 0.004);
      // the smile: a silver strip along the dip
      endShape(m, "silver", f, 1, [[0, SMILE_MID - 0.07], [z(FACE_FLAT), SMILE_POD - 0.07], [z(FACE_FLAT), SMILE_POD], [0, SMILE_MID]], 0.004);
      // the pods round the corners, silver from the bumper to the face's black
      endSlab(m, "silver", f, 1, sd > 0 ? FACE_FLAT : -hw + 0.004, sd > 0 ? hw - 0.004 : -FACE_FLAT, FACE_FOOT, 1.05, 0.004);
      // under the smile: PID's red wedge on the left (silver on the right), the demonstrator red across
      if (!tns) endShape(m, "red", f, 1, [[0, SMILE_MID - 0.07], [z(FACE_FLAT), SMILE_POD - 0.07], [z(FACE_FLAT), FACE_FOOT + 0.005], [0, FACE_FOOT + 0.005]], 0.004);
      else if (sd < 0) endShape(m, "red", f, 1, [[-0.06, SMILE_MID - 0.075], [-FACE_FLAT, SMILE_POD - 0.07], [-FACE_FLAT, FACE_FOOT + 0.005], [-0.55, FACE_FOOT + 0.005]], 0.004);
      // the corner pillar up to the roof (wrapping round the plan's corner)
      endSlab(m, "pillar", f, 1, sd > 0 ? 1.185 : -1.255, sd > 0 ? 1.255 : -1.185, 1.05, NS18_EAVE - 0.01, 0.004);
      // the pods' LED rows over the lamps
      for (let i = 0; i < 5; i++) endLamp(m, "lampHead", f, 1, z(0.83 + i * 0.075), 0.965 - i * 0.004, 0.012, 0.02, undefined, 6);
    }
    // the bumper: black across low, a black trapezoid round the plate in the middle
    endSlab(m, "bumper", f, 1, -hw + 0.02, hw - 0.02, 0.28, FACE_FOOT, 0.02);
    if (tns) endShape(m, "bumper", f, 1, [[-0.62, FACE_FOOT], [0.62, FACE_FOOT], [0.5, 0.58], [-0.5, 0.58]], 0.008);
    // the fleet number (white) left of the middle, the accessibility pictograms right, on the black
    endLettering(m, f, 1, -0.74, -0.46, 0.97, 0.075, 0.012, "numeral");
    for (const zc of [0.36, 0.5, 0.64]) endLamp(m, "picto", f, 1, zc, 1.0, 0.045, 0.012, undefined, 8);
    if (tns) {
      // PID: "pid" in red on the silver, the emblem in white on the red
      endLettering(m, f, 1, 0.38, 0.66, 0.56, 0.07, 0.01, "red");
      endBadge(m, f, 1, -0.6, 0.62, 0.05, 0.012);
    }
  });
  // ---- the roof: the front body's fairing, its black cap over the cab, red blocks (PID)
  const roofRed = tns ? PID_ROOF_RED : [];
  const top = NS18_FAIRING;
  const low = NS18_CROWN + 0.01;
  fairingPiece(c, "band", 0.45, 1.0, top, low);
  fairingPiece(c, "band", 1.0, 1.4, top);
  // the fairing behind the cap, cut into the livery's blocks
  const cuts = [1.4, ...roofRed.flat(), 9.95];
  for (let i = 0; i + 1 < cuts.length; i++) {
    const red = roofRed.some(([a]) => a === cuts[i]);
    fairingPiece(c, red ? "red" : "pod", cuts[i]!, cuts[i + 1]!, top);
  }
  fairingPiece(c, "pod", 9.95, 10.15, top, top, low);
  // the pillar's arc over the cab: on each side of the cap, rising back from the windscreen's corner
  const xs = (u: number): number => c.x(u);
  c.d.fit("roof fairing", xs(1.0), () => {
    for (const sd of [-1, 1]) {
      const zz = sd * (NS18_FAIRING_HALF + 0.005);
      const poly = (pts: Array<[number, number]>, mat: string): void =>
        c.m().slab(mat, pts.map(([u, y]) => [xs(u), y, zz]), [0, 0, -sd * 0.025]);
      // the arc (pillar colour), then the fairing's colour behind it to the cap's end
      poly([[0.55, NS18_EAVE - 0.01], [0.72, NS18_EAVE - 0.01], [1.25, top - 0.16], [1.1, top - 0.16]], "pillar");
      poly([[0.72, NS18_EAVE - 0.01], [1.39, NS18_EAVE - 0.01], [1.39, top - 0.16], [1.25, top - 0.16]], "pod");
    }
  });
  if (tns) {
    // the rear body's fairing round the poles' base, ramped at both ends
    fairingPiece(c, "pod", 11.88, 12.15, NS18_POLE_FAIRING, low);
    fairingPiece(c, "pod", 12.15, 13.05, NS18_POLE_FAIRING);
    fairingPiece(c, "pod", 13.05, 13.6, NS18_POLE_FAIRING, NS18_POLE_FAIRING, low);
    // the hooks the lowered poles rest in, near the tail (5.35 m behind the base)
    const xh = c.x(NS18_POLES + 5.35);
    const H = s.height;
    c.d.roofItem(xh - 0.06, xh + 0.06, -0.36, 0.36, H - 0.08, H + 0.38, "frame");
    c.d.fit("pole hooks", xh, () => {
      for (const zp of [-0.3, 0.3]) {
        block(c.m(), "frame", xh - 0.04, xh + 0.04, H - 0.08, H + 0.34, zp - 0.06, zp - 0.045);
        block(c.m(), "frame", xh - 0.04, xh + 0.04, H - 0.08, H + 0.34, zp + 0.045, zp + 0.06);
      }
      block(c.m(), "frame", xh - 0.03, xh + 0.03, H + 0.05, H + 0.09, -0.4, 0.4);
    });
    // the traction gear's vents low on the left behind the rear arch
    const xv = c.x(17.2);
    c.d.fit("vents", xv, () => {
      for (const [a, b] of [[16.9, 17.1], [17.45, 17.6]] as const) sideSlab(c.m(), "grille", f, -1, c.x(b), c.x(a), 0.42, 0.85, 0.01);
    });
  } else {
    // the engine tower's intake in the last bay on the left (diesel)
    const [x0, x1] = [c.x(18.45), c.x(17.95)];
    c.d.fit("engine intake", (x0 + x1) / 2, () => {
      const m = c.m();
      sideSlab(m, "frame", f, -1, x0, x1, 1.2, 2.5, 0.014);
      for (let y = 1.25; y < 2.38; y += 0.07) sideSlab(m, "grille", f, -1, x0 + 0.04, x1 - 0.04, y, y + 0.035, 0.024);
    });
  }
  // ---- the tail
  c.d.fit("ns tail", c.tail, () => {
    const m = c.m();
    if (tns) {
      // PID: the red left half under the black, the corners black low down
      endSlab(m, "red", f, -1, -hw + 0.3, 0.1, 0.3, 1.4, 0.004);
      for (const sd of [-1, 1]) endSlab(m, "bumper", f, -1, sd > 0 ? hw - 0.3 : -hw + 0.004, sd > 0 ? hw - 0.004 : -hw + 0.3, 0.3, 0.62, 0.006);
    } else {
      endSlab(m, "bumper", f, -1, -hw + 0.02, hw - 0.02, 0.3, 0.45, 0.02);
    }
    // the fleet number on the black, left
    endLettering(m, f, -1, -0.72, -0.45, 1.43, 0.075, 0.012, "numeral");
    // the red marker lamps at the roof's corners
    for (const sd of [-1, 1]) endLamp(m, "lampRed", f, -1, sd * 1.08, 2.62, 0.04, 0.03, "frame", 10);
  });
}

export function sorNs18(p?: ParamValues): MeshBuilder { return worldBus(ns18Spec(p)); }
export function sorNs18Lod(p?: ParamValues): MeshBuilder { return worldBusLod(ns18Spec(p)); }

/**
 * The design: the TNS 18 about 19.5 t empty (29 t gross published; approx.), 240 kW,
 * 65 km/h; the NS 18 diesel about 16.5 t (approx.), 243 kW (Iveco Cursor 9), 80 km/h.
 */
export const SOR_NS18: WorldBus = {
  id: "veh-sor-ns18", title: "SOR NS 18", spec: ns18Spec, build: sorNs18, buildLod: sorNs18Lod,
  params: NS18_PARAMS,
  game: g(19.5, 240, 65, [{ params: { variant: "ns18" }, weight: 16.5, power: 243, maxspeed: 80 }]),
  references: "sor-ns18",
};
