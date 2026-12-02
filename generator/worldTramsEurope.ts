// The world trams of Europe (docs/models/world-trams.md): each a WorldTramSpec on
// the world tram kit (worldTramKit.ts) at its real size, from the shapes of
// worldTramShapes.ts, modelled on the photographs in assets/<references>/ and the
// published figures in each folder's SOURCES.md. The ids are stored in the game's
// saved maps: never rename one.

import type { MeshBuilder } from "./meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { worldTram, worldTramLod, tramLodBudget, type EndShape, type TramCtx, type WorldTramSpec } from "./worldTramKit.ts";
import type { Ring } from "./meshBuilder.ts";
import { block, side } from "./vehicleParts.ts";
import {
  arm, bogies, classic, diamond, doorsAt, g, jacobs, lay, liveryParam, lowFloor, lrv, NO_COLLECTOR, pole, portals, pusherPlate, secDoors, tramDesign, guided, truck, vintage, doubleDeck,
  type WorldTram,
} from "./worldTramShapes.ts";

const lod = (s: WorldTramSpec): MeshBuilder => worldTramLod(s, tramLodBudget(s));

/** A unit parameter: the motor car (default) or its trailer. */
const unitParam = (trailerTitle: string): ParamSpec => ({
  name: "unit", title: "Unit", default: "motorCar",
  values: [{ value: "motorCar", title: "Motor car" }, { value: "trailer", title: trailerTitle }],
});
/** A trailer of a motor car's spec: no collector, no head lamps. */
const trailerOf = (s: WorldTramSpec): WorldTramSpec => ({ ...s, collector: NO_COLLECTOR, trailer: true, roofBoxes: [] });

// ---------------------------------------------------------------------------
// Czech and Slovak

export const T1_PARAMS: readonly ParamSpec[] = [{
  name: "collector", title: "Current collector", default: "pantograph",
  values: [{ value: "pantograph", title: "Pantograph" }, { value: "pole", title: "Trolley pole" }],
}];

/**
 * The Tatra T1's front ("the flat iron"): a round plan tapering to a face a little
 * narrower than the body, the upright screen's corners leaning in under the domed
 * roof end, the route box over the screen, the apron upright to the skirt.
 */
const T1_NOSE: EndShape = {
  plan: [[0, 0.56], [0.15, 0.76], [0.35, 0.89], [0.65, 0.97], [1.0, 1]],
  upper: [[0, 0.48], [0.18, 0.7], [0.45, 0.87], [0.8, 0.97], [1.15, 1]],
  top: [[0, 0.78], [0.1, 0.88], [0.3, 0.96], [0.7, 1]],
  apron: [[0, 0.4], [0.15, -1]],
};

/** A polyline's value at x (clamped to its ends). */
const t1Lerp = (pts: ReadonlyArray<readonly [number, number]>, x: number): number => {
  if (x <= pts[0]![0]) return pts[0]![1];
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1]!, pts[i]!];
    if (x <= b[0]) return a[1] + ((x - a[0]) / (b[0] - a[0])) * (b[1] - a[1]);
  }
  return pts[pts.length - 1]![1];
};

/**
 * The T1's screen fittings the kit's dress cannot say: the two wipers hanging from
 * the screen's head (their arms leaning toward the kerb side, the blades on their
 * lower half) and the round mirrors on short brackets ahead of the cab's top corners.
 */
function t1ScreenFittings(k: TramCtx): void {
  const { m, s, L } = k;
  const hw = s.width / 2;
  const [foot, eave] = [s.screen[0], s.eave];
  // the end surface's x at height y, |z| (the plan narrowing to `upper` from the screen's foot up)
  const surf = (y: number, z: number): number => {
    const t = Math.min(1, Math.max(0, (y - foot) / (eave - foot)));
    for (let b = 0; b < 1.2; b += 0.0025) {
      const f = t1Lerp(T1_NOSE.plan, b) + (t1Lerp(T1_NOSE.upper!, b) - t1Lerp(T1_NOSE.plan, b)) * t;
      if (f * hw >= Math.abs(z)) return L / 2 - b;
    }
    return L / 2 - 1.2;
  };
  m.scope("wipers", () => {
    for (const z of [0.5, -0.25]) {
      const top: [number, number, number] = [surf(2.52, z) + 0.03, 2.52, z];
      const bot: [number, number, number] = [surf(1.98, z - 0.28) + 0.03, 1.98, z - 0.28];
      m.rod("pole", top, bot, 0.011, 5);
      const mid: [number, number, number] = [top[0] + (bot[0] - top[0]) * 0.4, top[1] + (bot[1] - top[1]) * 0.4, top[2] + (bot[2] - top[2]) * 0.4];
      m.rod("pole", [mid[0] - 0.012, mid[1], mid[2]], [bot[0] - 0.012, bot[1], bot[2]], 0.016, 5);
    }
  });
  m.scope("mirrors", () => {
    for (const sd of [-1, 1]) {
      // within the body's width: the disc stands ahead of the corner pane
      const xb = surf(2.46, hw - 0.1);
      m.rod("frame", [xb - 0.01, 2.46, sd * (hw - 0.1)], [xb + 0.17, 2.5, sd * (hw - 0.1)], 0.015, 5);
      m.rod("upper", [xb + 0.17, 2.5, sd * (hw - 0.1)], [xb + 0.2, 2.5, sd * (hw - 0.1)], 0.09, 12);
    }
  });
}

/**
 * The Tatra T1 (1951-1958), as Prague's preserved cars: 5002 with its later diamond
 * pantograph and silver mouldings (the default), 5001 restored to 1951 with the
 * trolley pole and brown mouldings. 13.3 m over the body; on the right the
 * entrance and exit pair behind the cab and the rear door over the rear bogie
 * (here just ahead of it: the kit keeps doors off the trucks).
 */
export function tatraT1Spec(p?: ParamValues): WorldTramSpec {
  const pole1951 = resolveParams(T1_PARAMS, p).collector === "pole";
  return classic({
    sections: [13.3], width: 2.4, height: 3.05, pitch: 1.4,
    doors: [[2.45, 3.45], [3.55, 4.55], [9.3, 10.25]],
    trucks: bogies(1.9, 6.05, 11.75),
    collector: pole1951 ? pole(9.2, 4.6) : diamond(4.8),
    colors: {
      skirt: "#efe6c6", body: "#d0242a", upper: "#efe6c6", trim: pole1951 ? "#5a2c1e" : "#b9bcbf",
      gold: "#c9a23a", roof: "#d3d3cd", ...(pole1951 ? {} : { pantograph: "#d8b524" }),
    },
    // cream skirt, the moulding, red to the sills, the cream window band (the photographed 5001, 5002, 528)
    paint: [[0.8, "skirt"], [0.86, "trim"], [1.72, "body"], [3.5, "upper"]],
    roofBoxes: [[11.7, 12.3, 0.3, 0.12, "roof", 0.2]],
    over: {
      // the skirt straight over the bogies, the wheels showing under it
      windows: [1.83, 2.68], skirted: true,
      // the screen round the corners, the route box laid on the cream over it
      frontShape: T1_NOSE, screen: [1.88, 2.55], sign: 0, doorPaint: "upper", extra: t1ScreenFittings,
      cabPaint: [[0.8, "skirt"], [0.86, "trim"], [1.72, "body"], [3.5, "upper"]],
      nose: {
        // one head lamp in the red dash, the fleet number in brass under it
        heads: [[1.27, 0, 0.115]], tails: [[1.42, 0.9, 0.035]], housing: "steel",
        // the screen's corner pillars in the cream frame
        pillars: [0.8], pillarPaint: "upper",
        bumper: [0.78, 0.86, "trim", 0.05],
        screenBand: true, panes: [{ y: [2.59, 2.73], z: [-0.62, 0.62], mat: "display" }],
        route: pole1951 ? "17" : "41", display: 0, ledPaint: "lettering",
        number: [pole1951 ? "5001" : "5002", 0, 1.03, 0.11, "gold"],
      },
    },
  });
}

/**
 * The Tatra T2's front (Frantisek Kardaus's PCC-derived end): a broad face whose corners round
 * back to the sides over 1.2 m, the screen leaning back from 1.68 m to the cream dome that
 * carries the destination box and rounds over to the roof; the head of the screen a little
 * narrower than its foot. Measured on Prague's T2R 6003 head-on (129 px/m) and the Plzen and
 * Brno cars from the side (assets/tatra-t2/).
 */
const TATRA_T2_NOSE: EndShape = {
  plan: [[0, 0.56], [0.12, 0.74], [0.3, 0.87], [0.55, 0.95], [0.85, 0.99], [1.2, 1]],
  upper: [[0, 0.52], [0.15, 0.72], [0.35, 0.86], [0.6, 0.94], [0.9, 0.985], [1.2, 1]],
  top: [[0, 0.03], [0.17, 0.5], [0.3, 0.75], [0.5, 0.9], [0.85, 1]],
  apron: [[0, 0.46], [0.16, -1]],
};

/** The T2's rear: a rounder, shorter end under the same dome, the rear door close behind its corner. */
const TATRA_T2_TAIL: EndShape = {
  plan: [[0, 0.7], [0.12, 0.86], [0.27, 0.95], [0.45, 1]],
  top: [[0, 0.03], [0.12, 0.45], [0.25, 0.75], [0.45, 0.93], [0.8, 1]],
  apron: [[0, 0.46], [0.14, -1]],
};

/** The T2's head lamp wing (the chrome arrow either side of the single lamp) and the rear's tail lamps. */
function tatraT2Wing(k: TramCtx): void {
  const { m, L, X } = k;
  const x = L / 2;
  // the chrome strip along the foot of the red, on the straight sides, broken by the right's doors
  m.scope("chrome strip", () => {
    const runs: Record<number, Array<readonly [number, number]>> = { [-1]: [[1.3, 13.45]], [1]: [[2.55, 7.9], [8.95, 12.45]] };
    for (const sd of [1, -1]) for (const [u0, u1] of runs[sd]!) block(m, "steel", X(u1), X(u0), 0.775, 0.81, ...side(sd, 1.246, 1.258));
  });
  m.scope("lamp wing", () => {
    for (const sd of [1, -1]) {
      const ring = (d: number): Ring => [[sd * 0.1, 1.118 + d], [sd * 0.66, 1.142], [sd * 0.66, 1.152], [sd * 0.1, 1.19 - d]];
      m.sweep("steel", "x", ring(0), x - 0.01, ring(0.008), x + 0.022);
    }
  });
  // on the flat of the rear face, either side of the rear window's foot
  m.scope("tail lamps", () => {
    for (const sd of [1, -1]) {
      m.rod("underframe", [-x + 0.01, 1.1, sd * 0.74], [-x - 0.025, 1.1, sd * 0.74], 0.07, 12);
      m.rod("lampRed", [-x - 0.02, 1.1, sd * 0.74], [-x - 0.035, 1.1, sd * 0.74], 0.055, 12);
    }
  });
}

export function tatraT2Spec(): WorldTramSpec {
  // Prague's T2R 6003 on the retro line 23: red with a cream window band, dome and skirt, a chrome
  // strip along the foot of the red, the dark bumper rail at the front
  return classic({
    sections: [14.0], width: 2.5, height: 3.05, front: "pcc",
    // the folding doors on the right: the four-leaf front door behind the cab, the two-leaf middle
    // and rear doors (the rear one close behind the rear corner)
    doors: [[1.3, 2.5], [7.95, 8.9], [12.5, 13.45]],
    trucks: bogies(1.9, 3.97, 10.37),
    collector: diamond(3.1),
    colors: { skirt: "#ece3c6", body: "#cf1f26", upper: "#ece3c6", bumper: "#2e2422", roof: "#8d9193", pantograph: "#d4432e" },
    paint: [[0.79, "skirt"], [1.6, "body"], [3.5, "upper"]],
    roofBoxes: [[2.35, 3.85, 0.42, 0.1, "roofBox"]],
    over: {
      frontShape: TATRA_T2_NOSE, rearShape: TATRA_T2_TAIL,
      eave: 2.62, windows: [1.65, 2.5], pitch: 1.6, screen: [1.68, 2.38], sign: 0,
      doorTop: 2.52, doorPaint: "upper",
      // the left side: seven windows from the cab back, and a short one before the rear corner
      paneBreaks: [[12.66, 12.66]],
      cabPaint: [[0.7, "skirt"], [0.8, "bumper"], [1.6, "body"], [3.5, "upper"]],
      cabCap: [2.9, "upper"],
      nose: {
        heads: [[1.15, 0, 0.1]], housing: "steel",
        // the two centre panes (the corner panes are the screen band wrapping round), the
        // destination box in the dome, the dark recess between the skirt's corner pods
        panes: [
          { y: [1.71, 2.34], z: [0.06, 0.64] }, { y: [1.71, 2.34], z: [-0.64, -0.06] },
          { y: [2.5, 2.77], z: [-0.58, 0.58], mat: "display" },
          { y: [0.38, 0.66], z: [-0.55, 0.55], mat: "underframe" },
        ],
        screenBand: true, noGasket: true, pillars: [0.7], pillarPaint: "upper",
        wipers: [0.32, -0.32], wiperLength: 0.5, mirrors: "arm", mirrorY: 2.3,
        bumper: [0.7, 0.8, "bumper", 0.05],
        route: "23", display: 2, ledPaint: "lettering",
        number: ["6003", 0, 0.91, 0.13, "upper"],
      },
      extra: tatraT2Wing, extraFeatures: ["lamp-wing"],
    },
  });
}

export const T4_PARAMS: readonly ParamSpec[] = [unitParam("Trailer B4D")];

/**
 * The T4D's front, scaled to its 2.2 m body (the T3's rounded plan and upright screen): the
 * corners round back over 0.7 m, the face rises upright past the screen to the display under
 * the cap and rounds over into the roof.
 */
const TATRA_T4_NOSE: EndShape = {
  plan: [[0, 0.7], [0.1, 0.82], [0.25, 0.91], [0.45, 0.97], [0.7, 1]],
  top: [[0, 0.93], [0.07, 0.975], [0.22, 1]],
};

export function tatraT4Spec(p?: ParamValues): WorldTramSpec {
  const s = classic({
    sections: [14.0], width: 2.2, height: 3.06,
    // the right side: a four-leaf door behind the cab, three windows, the middle door, two windows, the
    // rear door at the end (the photographed 2103; the T3's layout); the left side's eight windows
    doors: [[1.0, 2.3], [6.85, 8.2], [11.7, 13.0]],
    trucks: bogies(1.9, 3.8, 10.2),
    collector: diamond(4.5),
    // Leipzig (LVB, the modernised T4D-M and B4D-M, as photographed): yellow, a blue skirt, blue
    // window surrounds and doors, a grey roof, the yellow cap over the screen
    colors: { skirt: "#1f55a8", body: "#f4bc0a", band: "#1f55a8", box: "#4a4e53" },
    paint: [[0.58, "skirt"], [1.57, "body"], [3.5, "band"]],
    // the converter box behind the pantograph
    roofBoxes: [[7.4, 10.9, 0.55, 0.34, "box", 0.25]],
    over: {
      // the blue skirt hangs lower than the classic car's
      floor: 0.28,
      frontShape: TATRA_T4_NOSE, screen: [1.6, 2.56], sign: 0, doorPaint: "band",
      cabPaint: [[0.56, "skirt"], [1.57, "body"], [2.6, "band"], [3.5, "body"]], cabRoofPaint: "body",
      nose: {
        heads: [[0.95, 0.6, 0.115]], tails: [[1.1, 0.84, 0.04]], housing: "steel",
        screenBand: true, pillarPaint: "rubber",
        // the cab's wide display under the cap; a rear end's small route box over its window
        panes: [{ y: [2.68, 2.93], z: [-0.6, 0.6], mat: "display" }], display: 0, route: "8", ledPaint: "lettering",
        endPanes: [{ y: [2.68, 2.92], z: [-0.17, 0.17], mat: "display" }],
        wipers: [0.6, 0.02], wiperLength: 0.75, mirrors: "arm", mirrorY: 2.35,
        bumper: [0.56, 0.74, "body", 0.07],
        number: ["2103", 0, 1.0, 0.12, "band"],
      },
    },
  });
  return resolveParams(T4_PARAMS, p).unit === "trailer" ? trailerOf(s) : s;
}

export const K2_PARAMS: readonly ParamSpec[] = [liveryParam(["classic", "Classic"], ["modern", "Modern"])];

/** The Tatra T3 and K2 front: a round plan, an upright screen, the roof domed over it. */
const TATRA_K_NOSE: EndShape = {
  plan: [[0, 0.72], [0.15, 0.84], [0.35, 0.93], [0.65, 0.98], [0.9, 1]],
  upper: [[0, 0.66], [0.2, 0.8], [0.45, 0.91], [0.75, 0.98], [0.9, 1]],
  top: [[0, 0.68], [0.1, 0.84], [0.3, 0.95], [0.7, 1]],
  apron: [[0, 0.55], [0.12, -1]],
};

export function tatraK2Spec(p?: ParamValues): WorldTramSpec {
  const modern = resolveParams(K2_PARAMS, p).livery === "modern";
  return classic({
    sections: [9.95, 9.95], gap: 0.5, width: 2.5, height: 3.15,
    doors: [[1.05, 2.2], [6.0, 7.4], [12.9, 14.3], [18.2, 19.35]],
    trucks: [...bogies(1.9, 3.7, 16.7), ...jacobs(1.9, 10.2)],
    collector: diamond(4.3),
    colors: modern
      ? { skirt: "#c9242b", body: "#f2f2ee", upper: "#f2f2ee", band: "#5d6266", bumper: "#3b3d40", gold: "#3b3d40" }
      : { skirt: "#c9242b", body: "#c9242b", upper: "#efe7cf", band: "#efe7cf", bumper: "#7a3b1e", gold: "#c9a23a" },
    paint: [[1.0, "skirt"], [1.12, "upper"], [1.55, "body"], [2.8, "band"], [3.5, "upper"]],
    // the route number box on the cab roof
    roofBoxes: [[0.25, 0.95, 0.36, 0.3, "upper"]],
    over: {
      // the round front: the wide screen in a cream frame, its side panes round the corners, the big
      // head lamps in the red apron, the bumper rail over the cream skirt
      frontShape: TATRA_K_NOSE, screen: [1.66, 2.64], sign: 0,
      cabPaint: [[0.62, "upper"], [1.58, "body"], [3.5, "upper"]],
      nose: {
        heads: [[0.9, 0.74, 0.1]], tails: [[0.9, 1.0, 0.035]], housing: "steel",
        panes: [{ y: [1.66, 2.64], z: [-0.72, 0.72] }, { y: [1.66, 2.64], z: [0.8, 1.18] }, { y: [1.66, 2.64], z: [-1.18, -0.8] }],
        wipers: [0.25, -0.45], wiperLength: 0.7, mirrors: "arm", mirrorY: 2.35,
        bumper: [0.55, 0.68, "bumper", 0.07],
        number: ["1123", -0.3, 1.06, 0.12, "gold"], indicators: [[1.25, 1.0]],
      },
    },
  });
}

/**
 * The T5C5's angular cab (assets/tatra-t5c5/): a flat face 1.85 m wide whose sides
 * run back in a long taper (the cab side window on it) to the full width 1.5 m behind it, the
 * screen raked 0.2 m back up to the white roof cap.
 */
const T5C5_NOSE: EndShape = {
  plan: [[0, 0.74], [0.05, 0.78], [1.5, 1]],
  // one straight rake from the screen's foot (1.74 m) to its head (2.98 m); the stations at the
  // display's foot and head (2.66, 2.95) keep each paint band on the rake
  top: [[0, 0.03], [0.1492, 0.6644], [0.1959, 0.863], [0.2, 0.88], [0.3, 0.97], [0.42, 1]],
  apron: [[0, 0.42], [0.1, -1]],
};
/** Its rear end: flat, the corners just rounded, the rear door close to it. */
const T5C5_REAR: EndShape = {
  plan: [[0, 0.9], [0.12, 1]],
  top: [[0, 0.93], [0.1, 1]],
  apron: [[0, 0.42], [0.08, -1]],
};

export function tatraT5c5Spec(): WorldTramSpec {
  return classic({
    sections: [14.7], width: 2.5, height: 3.15, front: "angular",
    // measured on the side photograph of 4240 (a projective fit over the 1.7 m windows):
    // a four-leaf door behind the cab, a four-leaf door mid car, a two-leaf door at the rear
    doors: [[2.1, 3.65], [7.85, 9.35], [13.4, 14.45]],
    trucks: bogies(1.9, 5.2, 11.35),
    collector: diamond(4.3),
    // Budapest's classic BKV livery (car 4000): yellow below the red-brown belt line, white above
    colors: {
      skirt: "#f0a30a", body: "#f0a30a", stripe: "#a9503a", upper: "#f1f1ec", roof: "#cfd1ce",
      bumper: "#a9503a", signBox: "#ecc52a", doorWhite: "#ecece7", resistor: "#a7aaa8",
    },
    paint: [[1.41, "body"], [1.47, "stripe"], [3.5, "upper"]],
    // the box behind the cab, the resistor grids along the roof behind the pantograph
    roofBoxes: [[2.0, 3.1, 0.35, 0.16, "roofBox"], [5.7, 12.9, 0.85, 0.2, "resistor"]],
    pitch: 2.4,
    over: {
      eave: 2.95, roof: "flat", floor: 0.33, windows: [1.65, 2.8], doorSill: 0.36, doorTop: 2.55, doorPaint: "doorWhite",
      // each leaf's upper and lower light
      doorLeafLights: [[0.66, 1.48], [1.6, 2.43]],
      // the black cover over the coupler, in every Budapest photograph
      extra: ({ m, X }) => m.scope("coupler cover", () => block(m, "rubber", X(0) - 0.06, X(0) + 0.17, 0.37, 0.71, -0.25, 0.25)),
      // doors on both sides (the cars run back to back): on the left a four-leaf door behind the cab
      // and a two-leaf door mid car
      leftSideDoors: [[2.1, 3.65], [8.1, 9.1]],
      frontShape: T5C5_NOSE, rearShape: T5C5_REAR, screen: [1.74, 2.66], sign: 0,
      // white under the screen, the yellow route boxes over the cab's side panes
      cabPaint: [[1.41, "body"], [1.47, "stripe"], [2.66, "upper"], [3.5, "signBox"]],
      nose: {
        heads: [[1.05, 0.65, 0.105]], housing: "body",
        pillars: [0.9], pillarPaint: "rubber",
        wipers: [0.42, -0.36], wiperLength: 0.75, mirrors: "arm", mirrorY: 2.35,
        bumper: [0.72, 0.84, "bumper", 0.07],
        // the black display over the screen (a route blind), the red lamps over the head lamps
        panes: [
          { y: [2.7, 2.95], z: [-0.84, 0.84], mat: "display" },
          { y: [1.24, 1.33], z: [0.44, 0.8], mat: "lampRed" },
          { y: [1.24, 1.33], z: [-0.8, -0.44], mat: "lampRed" },
        ],
        screenBand: true, display: 0, route: "47", ledPaint: "lettering",
        number: ["4000", 0, 1.12, 0.11, "stripe"],
        badges: [[1.15, 1.03, 0.065, "upper"], [1.15, -1.03, 0.065, "upper"]],
      },
    },
  });
}

export const SKODA_14T_PARAMS: readonly ParamSpec[] = [liveryParam(["modern", "Modern"], ["original", "Original"])];

/**
 * The 14T's Porsche Design rear (and front, the same shape): a wide face,
 * gently bowed, upright from the bumper to the screen's foot at 1.45 m, the big
 * screen raked back half a metre to its head under a rounded roof end, the
 * corners leaning in over the screen.
 */
const SKODA_14T_REAR: EndShape = {
  plan: [[0, 0.66], [0.08, 0.8], [0.2, 0.88], [0.4, 0.95], [0.65, 0.99], [0.9, 1]],
  upper: [[0.12, 0.6], [0.3, 0.76], [0.6, 0.9], [0.9, 0.97], [1.3, 1]],
  top: [[0, 0], [0.14, 0.04], [0.78, 0.71], [1.0, 0.86], [1.3, 0.96], [1.6, 1]],
  apron: [[0, 0.28], [0.1, -1]],
};
/** The front: the same, its cab (paint and side glass) carried back to the driver's door. */
const SKODA_14T_NOSE: EndShape = { ...SKODA_14T_REAR, plan: [...SKODA_14T_REAR.plan, [2.3, 1]] };

/**
 * The two liveries on one paint layout (a finish parameter): the modernised cars' red skirt,
 * silver, black window band and red cant stripe, the red stripe down the A-pillars and the
 * black strip over the red bumper; the delivery livery's red sides (to the cant, the stripe
 * red too) under the silver roof, with silver ends.
 */
const SKODA_14T_COLORS: Record<string, Record<string, string>> = {
  modern: {
    skirt: "#d2232a", lower: "#b9bcbf", body: "#1c1d20", top: "#d2232a", cant: "#b9bcbf",
    face: "#c9cccf", cabSkirt: "#d2232a", strip: "#1c1d20", pillar: "#d2232a", frame2: "#1c1d20",
  },
  original: {
    skirt: "#c9232b", lower: "#c9232b", body: "#c9232b", top: "#c9232b", cant: "#b5b8bb",
    face: "#c3c6c9", cabSkirt: "#c3c6c9", strip: "#b5b8bb", pillar: "#1d1e21", frame2: "#1d1e21",
  },
};

/** The 14T's sections (metres) between 0.6 m joints: 31.36 m over the bodies. */
const SKODA_14T_SECTIONS = [8.23, 4.7, 3.1, 4.7, 8.23];

export function skoda14tSpec(p?: ParamValues): WorldTramSpec {
  const livery = SKODA_14T_COLORS[resolveParams(SKODA_14T_PARAMS, p).livery!]!;
  const l = lay(SKODA_14T_SECTIONS, 0.6);
  return lowFloor({
    sections: SKODA_14T_SECTIONS, gap: 0.6, width: 2.46, height: 3.46, front: "bulb", doubleEnded: false,
    // one-way, doors on the right only: the driver's door behind the cab, two double doors in
    // each suspended section (2 and 4), a single door at the end of section 5
    doors: [[2.5, 3.35], ...secDoors(l, 1.3, [1, 0.3], [1, 3.1], [3, 0.3], [3, 3.1]), [l.at(4, 5.4), l.at(4, 6.35)]],
    // bogies under the odd sections (1, 3, 5), behind the skirts; 2 and 4 hang between them
    trucks: bogies(1.8, l.at(0, 5.6), l.mid(2), l.at(4, 2.6)),
    // the single arm over section 1, just behind the cab
    collector: arm(3.8),
    pitch: 2.1,
    // silver doors, roof and joint covers, the roof equipment dark grey
    colors: { ...livery, lamp: "#b9bcbf", doorLeaf: "#a9acaf", roof: "#a9acaf", equip: "#45484c", bellows: "#8d9094" },
    paint: [[0.62, "skirt"], [1.22, "lower"], [2.7, "body"], [2.9, "top"], [3.6, "cant"]],
    // the roof equipment under low dark covers along every section, the air conditioning behind the cab
    roofBoxes: [
      [1.2, 2.5, 0.55, 0.3, "equip", 0.35], [5.0, 7.9, 0.62, 0.22, "equip", 0.2],
      [l.at(1, 0.4), l.at(1, 4.3), 0.6, 0.2, "equip", 0.2], [l.at(2, 0.3), l.at(2, 2.8), 0.6, 0.24, "equip", 0.2],
      [l.at(3, 0.4), l.at(3, 4.3), 0.6, 0.2, "equip", 0.2], [l.at(4, 0.4), l.at(4, 4.4), 0.62, 0.24, "equip", 0.2],
    ],
    over: {
      skirted: true, windows: [1.28, 2.62],
      frontShape: SKODA_14T_NOSE, rearShape: SKODA_14T_REAR, screen: [1.45, 2.86], sign: 0.3,
      cabPaint: [[0.6, "cabSkirt"], [1.4, "face"], [1.45, "frame2"], [3.6, "face"]],
      nose: {
        // three lamps stacked in a housing at each corner, the strip over the bumper, the A-pillars
        heads: [[1.2, 0.84, 0.055], [1.06, 0.84, 0.055]], tails: [[0.92, 0.84, 0.05]], housing: "lamp",
        bumper: [0.6, 0.78, "strip", 0.03], pillars: [1.0], pillarPaint: "pillar",
        wipers: [0.2], wiperLength: 1.05, mirrors: "arm", mirrorY: 2.4,
        route: "1", number: ["9132", 0, 1.03, 0.13, "frame2"], badges: [[1.25, 0, 0.055, "frame2"]],
      },
    },
  });
}

export const SKODA_15T_PARAMS: readonly ParamSpec[] = [liveryParam(["prague", "Prague"], ["riga", "Riga"])];

/**
 * The ForCity's nose (the Porsche-designed front): an almost upright screen
 * whose corners lean in under a rounded hood, a silver lamp band under it and
 * the red bumper below.
 */
const FORCITY_NOSE: EndShape = {
  plan: [[0, 0.74], [0.15, 0.87], [0.4, 0.95], [0.75, 1]],
  upper: [[0, 0.56], [0.35, 0.77], [0.75, 0.91], [1.1, 1]],
  top: [[0, 0.05], [0.3, 0.76], [0.6, 0.93], [0.95, 1]],
  apron: [[0, 0.45], [0.12, -1]],
};

export function skoda15tSpec(p?: ParamValues): WorldTramSpec {
  const riga = resolveParams(SKODA_15T_PARAMS, p).livery === "riga";
  const l = lay([7.6, 7.6, 7.6, 7.6], 0.4);
  return lowFloor({
    sections: [7.6, 7.6, 7.6, 7.6], width: 2.46, height: 3.5, front: "pointed",
    doors: [[1.95, 3.15], ...secDoors(l, 1.3, [1, 0.3], [1, 5.35], [2, 0.3], [2, 5.35]), [l.at(3, 4.6), l.at(3, 5.8)]],
    trucks: bogies(1.8, l.at(0, 4.6), l.mid(1), l.mid(2), l.at(3, 3.0)),
    collector: arm(l.mid(1) + 1.6),
    // Prague: red below, a silver band, the black window band, a red cant rail (the photographed 9203); Riga white
    colors: riga
      ? { skirt: "#d1222b", body: "#f2f2ef", band: "#1d1f22", top: "#d1222b", frame2: "#1d1f22" }
      : { skirt: "#d2232a", band: "#b9bcbf", body: "#1c1d20", top: "#d2232a", frame2: "#1c1d20" },
    paint: [[0.9, "skirt"], [1.18, "band"], [3.12, "body"], [3.6, "top"]],
    roofBoxes: [[0.8, 6.8, 0.95, 0.38, "body", 0.9], [24.8, 30.6, 0.95, 0.38, "body", 0.9]],
    over: {
      frontShape: FORCITY_NOSE, screen: [1.32, 3.2], sign: 0.3,
      cabPaint: [[0.62, "skirt"], [0.68, "frame2"], [0.98, "skirt"], [1.24, "band"], [1.32, "frame2"], [3.6, "top"]],
      nose: {
        heads: [[1.1, 0.74, 0.07], [1.1, 0.56, 0.05]], tails: [[0.8, 0.86, 0.035]],
        wipers: [0.3], wiperLength: 1.05, mirrors: "arm", mirrorY: 2.85,
        route: "18", number: ["9203", 0.4, 1.28, 0.075], badges: [[1.1, 0, 0.065, "frame2"]], indicators: [[1.1, 0.92]],
        grille: [0.74, 0.86, 0.6, 2, "frame2"],
      },
    },
  });
}

export const SKODA_13T_PARAMS: readonly ParamSpec[] = [liveryParam(["modern", "Modern"], ["original", "Original"])];

/**
 * The 13T's two Brno liveries (a shape parameter: their paint layouts differ). `modern`, the "drak" scheme
 * the cars get at their overhaul from 2021 (car 1902): white, the red skirt, the red cant over
 * the windows and the red section ends, the face white over a deep red bumper with the red
 * A-pillars. `original` (2008-): silver, the white panel under the windows with the red band
 * through it, silver doors; the face silver with the red stripe under the screen and the red
 * bumper band, the A-pillars black.
 */
const SKODA_13T_LIVERIES: Record<string, { colors: Record<string, string>; paint: WorldTramSpec["paint"]; ends: WorldTramSpec["paint"]; cab: WorldTramSpec["paint"] }> = {
  modern: {
    colors: {
      skirt: "#d5222b", body: "#f4f4f2", top: "#d5222b", face: "#f4f4f2", cabSkirt: "#d5222b", strip: "#d5222b",
      pillar: "#d5222b", frame2: "#d5222b", lamp: "#e4e5e6", doorLeaf: "#eeeeec", roof: "#dfe1e2",
    },
    paint: [[0.6, "skirt"], [2.72, "body"], [3.6, "top"]],
    ends: [[3.6, "top"]],
    cab: [[0.8, "cabSkirt"], [3.6, "face"]],
  },
  original: {
    colors: {
      skirt: "#b5b8bb", white: "#f2f2f0", red: "#d3222b", body: "#b9bcbf", face: "#bcbfc2", cabSkirt: "#d3222b", strip: "#d3222b",
      pillar: "#1d1e21", frame2: "#d3222b", lamp: "#b9bcbf", doorLeaf: "#a9acaf", roof: "#b2b5b8",
    },
    paint: [[0.45, "skirt"], [0.62, "white"], [1.12, "red"], [1.26, "white"], [3.6, "body"]],
    ends: [[3.6, "body"]],
    cab: [[0.6, "face"], [0.76, "cabSkirt"], [1.31, "face"], [1.42, "strip"], [3.6, "face"]],
  },
};

/**
 * The Skoda 13T, Brno's "Elektra" (Czech Wikipedia "Skoda 13T"): the 14T's body for Brno, the same
 * Porsche Design ends, sections, doors and running gear (SKODA_14T_NOSE and SKODA_14T_REAR); only the
 * first door leads into the saloon instead of the cab, and the liveries are Brno's.
 */
export function skoda13tSpec(p?: ParamValues): WorldTramSpec {
  const v = SKODA_13T_LIVERIES[resolveParams(SKODA_13T_PARAMS, p).livery!]!;
  const modern = v === SKODA_13T_LIVERIES.modern;
  const l = lay(SKODA_14T_SECTIONS, 0.6);
  return lowFloor({
    sections: SKODA_14T_SECTIONS, gap: 0.6, width: 2.46, height: 3.46, front: "bulb", doubleEnded: false,
    // one-way, six doors on the right only (photo of 1928): a single door behind the cab, two double
    // doors in each suspended section (2 and 4), a single door at the end of section 5
    doors: [[2.5, 3.35], ...secDoors(l, 1.3, [1, 0.3], [1, 3.1], [3, 0.3], [3, 3.1]), [l.at(4, 5.4), l.at(4, 6.35)]],
    // fixed powered bogies under the odd sections (1, 3, 5), behind the skirts
    trucks: bogies(1.8, l.at(0, 5.6), l.mid(2), l.at(4, 2.6)),
    // the single arm over section 1 just behind the cab (photos of 1901, 1913, 1928)
    collector: arm(3.8),
    // two long panes a side in the end sections (the left side's blank panel opposite the first door not drawn),
    // three short ones in sections 2 and 4 and two in section 3 on the left (photos of 1902 and 1913)
    pitch: 2.1,
    colors: { ...v.colors, equip: "#5b5f63", bellows: "#8d9094" },
    paint: v.paint,
    roofBoxes: [
      [1.2, 2.5, 0.55, 0.3, "equip", 0.35], [5.0, 7.9, 0.62, 0.22, "equip", 0.2],
      [l.at(1, 0.4), l.at(1, 4.3), 0.6, 0.2, "equip", 0.2], [l.at(2, 0.3), l.at(2, 2.8), 0.6, 0.24, "equip", 0.2],
      [l.at(3, 0.4), l.at(3, 4.3), 0.6, 0.2, "equip", 0.2], [l.at(4, 0.4), l.at(4, 4.4), 0.62, 0.24, "equip", 0.2],
    ],
    over: {
      skirted: true, windows: [1.28, 2.62], sectionPitch: [2.1, 1.45, 1.45, 1.45, 2.1],
      // the section ends at the joints: red in the drak scheme, the silver strip behind the white panel in the original
      jointEndPaint: { width: modern ? 0.2 : 0.12, stack: v.ends },
      frontShape: SKODA_14T_NOSE, rearShape: SKODA_14T_REAR, screen: [1.45, 2.86], sign: 0.3,
      cabPaint: v.cab,
      nose: {
        // three lamps stacked in a housing at each corner, the bumper rail, the A-pillars
        heads: [[1.2, 0.84, 0.055], [1.06, 0.84, 0.055]], tails: [[0.92, 0.84, 0.05]], housing: "lamp",
        bumper: modern ? [0.62, 0.8, "strip", 0.03] : [0.6, 0.76, "strip", 0.03], pillars: [1.0], pillarPaint: "pillar",
        // the drak scheme's red line from the bumper's corner up the A-pillar to the roof
        ...(modern ? { pillarFoot: [0.82, 0.93] as const, pillarHead: 2.84 } : {}),
        wipers: [0.2], wiperLength: 1.05, mirrors: "arm", mirrorY: 2.4,
        route: modern ? "9" : "2",
        number: modern ? ["1902", 0.45, 1.05, 0.12, "frame2"] : ["1928", -0.32, 0.95, 0.12, "frame2"],
        ...(modern ? {} : { badges: [[1.17, 0, 0.07, "pillar"]] as const }),
      },
    },
  });
}

/**
 * The ForCity Plus face of the Bratislava 29T (and 30T), the same at both ends: a bulky
 * bumper standing half a metre proud of the screen's foot, a silver strip with the Skoda
 * badge along its top edge, a silver lamp pod at each corner, the wide screen raked back
 * 0.85 m to a black visor, its corners leaning in toward the roof (measured on 7409 side-on
 * and on 7404 and 7405 head-on).
 */
const SKODA_29T_NOSE: EndShape = {
  plan: [[0, 0.8], [0.08, 0.89], [0.2, 0.95], [0.4, 0.99], [0.6, 1]],
  upper: [[0, 0.7], [0.8, 0.76], [1.25, 0.8], [1.6, 0.9], [2.0, 0.98], [2.2, 1]],
  top: [[0, -0.18], [0.06, -0.157], [0.25, -0.111], [0.42, -0.014], [0.5, 0.032], [0.62, 0.217], [0.76, 0.452], [0.94, 0.691], [1.12, 0.843], [1.25, 0.926], [1.42, 0.986], [1.65, 1]],
  apron: [[0, 0.36], [0.12, -1]],
};

/** The 29T's sections (metres) between 0.6 m joints: 32.495 m over the ends (measured on 7409). */
const SKODA_29T_SECTIONS = [10.28, 4.03, 4.24, 3.72, 7.82];

export function skoda29tSpec(): WorldTramSpec {
  const l = lay(SKODA_29T_SECTIONS, 0.6);
  return lowFloor({
    sections: SKODA_29T_SECTIONS, gap: 0.6, width: 2.48, height: 3.56, front: "pointed", doubleEnded: false,
    // one-way, five double doors on the right only: two in each end section between its bogie and
    // the joint, one in the suspended middle section toward section 2 (Stadtverkehr 1-2/2021)
    doors: [[6.0, 7.45], [8.6, 10.05], ...secDoors(l, 1.45, [2, 0.3], [4, 0.3], [4, 3.03])],
    // Bo'2'Bo'Bo': a turning motor bogie under each end section (the front one 2.35 m behind the
    // nose, the rear one 1.5 m before the tail), the carrying and motor running gear of sections 2
    // and 4; section 3 hangs between them
    trucks: bogies(1.8, 2.35, l.mid(1), l.mid(3), l.at(4, 6.32)),
    // the single arm over section 2, its knee pointing forward
    collector: { kind: "single", at: 13.8, kneeAhead: true },
    gauge: 1000, wheelRadius: 0.31, pitch: 1.9,
    // DPB red all over (the roof's fairings too), the black window band flush with the glass, the
    // dark roof equipment in the well between the fairings
    colors: {
      body: "#d42a26", band: "#17181a", frame: "#17181a", doorLeaf: "#1e1f21", roof: "#d42a26", equip: "#4a4d51",
      bellows: "#9a9da1", visor: "#141517", ledGreen: "#c8e63c", frame2: "#1d1e21", lens: "#dfe2e4",
    },
    paint: [[1.38, "body"], [3.02, "band"], [3.6, "body"]],
    roofBoxes: [
      [1.9, 6.0, 0.85, 0.08, "equip", 0.25], [6.3, 10.0, 0.85, 0.04, "equip", 0.2], [l.at(1, 0.2), l.at(1, 3.8), 0.85, 0.03, "equip", 0.15],
      [l.at(2, 0.2), l.at(2, 4.0), 0.85, 0.04, "equip", 0.2], [l.at(3, 0.2), l.at(3, 3.5), 0.85, 0.05, "equip", 0.2], [l.at(4, 0.3), l.at(4, 5.9), 0.85, 0.05, "equip", 0.25],
    ],
    over: {
      eave: 3.46, windows: [1.42, 2.98], doorTop: 3.0, skirted: true,
      frontShape: SKODA_29T_NOSE, screen: [1.44, 3.22], sign: 0.33, cabPaint: [[3.6, "body"]],
      nose: {
        // two lamps in each silver pod: white at the front; at the rear the inner one is the red tail
        heads: [[1.27, 0.74, 0.055], [1.3, 0.92, 0.04], [0.5, 1.0, 0.03]], tails: [], housing: "steel",
        rearFace: [[1.27, 0.74, 0.055, "lampRed"], [1.3, 0.92, 0.04, "lens"], [0.5, 1.0, 0.03, "lens"]],
        // the silver lamp pods under the screen's corners and the black visor over it, each framed
        // red; the red A-pillars
        panes: [
          { y: [1.19, 1.38], z: [0.56, 1.1], mat: "steel" }, { y: [1.19, 1.38], z: [-1.1, -0.56], mat: "steel" },
          { y: [3.25, 3.45], z: [-1.0, 1.0], mat: "visor" },
        ],
        screenBand: true, pillars: [0.98, 1.03], pillarPaint: "body", route: "9", ledPaint: "ledGreen",
        wipers: [-0.3], wiperLength: 1.1, mirrors: "arm", mirrorY: 2.65,
        number: ["7418", 0, 1.335, 0.1], badges: [[1.16, 0, 0.065, "frame2"]],
        grille: [1.12, 1.2, 0.6, 4, "steel"],
      },
    },
  });
}

export const SKODA_10T_PARAMS: readonly ParamSpec[] = [liveryParam(["portland", "Portland"], ["tacoma", "Tacoma"])];

/**
 * The 10T's nose (Skoda/Inekon, 2001): a broad, nearly flat face with rounded corners,
 * the big windscreen raked a little back from its foot at 1.2 m, a domed cap over it
 * (the fleet number, the marker lamps), the corners leaning in slightly toward the roof;
 * the cab's side glass carried back to the single door.
 */
const SKODA_10T_NOSE: EndShape = {
  plan: [[0, 0.84], [0.1, 0.93], [0.25, 0.98], [0.45, 1], [1.0, 1]],
  upper: [[0.12, 0.8], [0.3, 0.9], [0.55, 0.97], [0.85, 1]],
  top: [[0, 0.58], [0.14, 0.84], [0.32, 0.95], [0.6, 1]],
  apron: [[0, 0.3], [0.1, -1]],
};

/**
 * The two liveries: Portland's (the photographed red car 004: red all over, a white bumper
 * wrapped round the corners to the cab door, the light blue stripe along the sides, the black
 * screen surround) and Tacoma Link's (white over Sound Transit's navy, teal and aqua; the navy
 * face to the lamps).
 */
const SKODA_10T_COLORS: Record<string, Record<string, string>> = {
  portland: {
    skirt: "#c9232b", body: "#c9232b", stripe: "#58b4e4", teal: "#c9232b", aqua: "#c9232b", bumper: "#eeeeea", face: "#c9232b",
    badge: "#f2f2ef", numberInk: "#f2f2ef", roof: "#c9232b", doorLeaf: "#c9232b", frame2: "#16181a", pod: "#25282b", equip: "#9ea2a6", frame: "#232527", bellows: "#a9adb0",
  },
  tacoma: {
    skirt: "#1f2f7a", body: "#f3f4f2", stripe: "#1f2f7a", teal: "#1f8f8c", aqua: "#3cc3d6", bumper: "#1f2f7a", face: "#1f2f7a",
    badge: "#1f2f7a", numberInk: "#f3f4f2", roof: "#f3f4f2", doorLeaf: "#f3f4f2", frame2: "#16181a", pod: "#25282b", equip: "#c9ccce", frame: "#232527", bellows: "#a9adb0",
  },
};

/** The 10T's sections between 0.7 m joints: 20.13 m over the bodies. */
const SKODA_10T_SECTIONS = [5.9, 6.93, 5.9];

export function skoda10tSpec(p?: ParamValues): WorldTramSpec {
  // a finish parameter: the liveries differ in their colours alone (one paint layout)
  const colors = SKODA_10T_COLORS[resolveParams(SKODA_10T_PARAMS, p).livery!]!;
  const l = lay(SKODA_10T_SECTIONS, 0.7);
  return lowFloor({
    sections: SKODA_10T_SECTIONS, gap: 0.7, width: 2.46, height: 3.5,
    // the right side: the single door behind the cab, the middle section's two double doors
    // at its ends; the left side the same turned end for end (doorsTurned)
    doors: [[1.42, 2.27], [l.at(1, 0.3), l.at(1, 1.6)], [l.at(1, 5.33), l.at(1, 6.63)]],
    // the two motor bogies under the end sections; the middle section hangs between them
    trucks: bogies(1.8, 4.1, l.L - 4.1),
    // the single arm over the first end section's bogie, behind its converter box
    collector: arm(4.3),
    pitch: 1.55,
    colors,
    // Portland's light blue stripe at the bumper's height; Tacoma's navy to it, then the teal and aqua waves
    // (drawn as straight bands)
    paint: [[0.52, "skirt"], [0.76, "stripe"], [0.98, "teal"], [1.1, "aqua"], [3.6, "body"]],
    // the air conditioning over each cab (Thermo King), a low converter box behind it
    roofBoxes: [
      [0.75, 2.05, 0.75, 0.3, "equip", 0.25], [l.L - 2.05, l.L - 0.75, 0.75, 0.3, "equip", 0.25],
      [2.3, 3.4, 0.5, 0.2, "equip", 0.12], [l.L - 3.4, l.L - 2.3, 0.5, 0.2, "equip", 0.12],
    ],
    over: {
      // the high-floor end sections over the bogies have their windows set higher than the middle
      windows: [1.25, 2.6], windowsBySection: [[1.55, 2.78], undefined, [1.55, 2.78]],
      doorTop: 2.86, doorsTurned: true,
      frontShape: SKODA_10T_NOSE, screen: [1.2, 3.08], sign: 0.36,
      cabPaint: [[0.52, "skirt"], [0.76, "bumper"], [1.18, "face"], [3.6, "body"]],
      nose: {
        // the lamp pods at the corners: the head lamp inboard, the tail and indicator outboard
        panes: [{ y: [0.9, 1.13], z: [-1.0, -0.6], mat: "pod" }, { y: [0.9, 1.13], z: [0.6, 1.0], mat: "pod" }],
        screenBand: true, pillarPaint: "face", pillars: [1.0],
        heads: [[1.015, 0.71, 0.06]], tails: [[1.015, 0.9, 0.04]], housing: "pod",
        bumper: [0.52, 0.76, "bumper", 0.05],
        wipers: [-0.1], wiperLength: 1.15, mirrors: "arm", mirrorY: 2.55,
        // the fleet number on the cab's roof cap (Portland's; white on Tacoma's white cap)
        route: "", number: ["004", 0, 3.17, 0.1, "numberInk"],
        badges: [[1.0, -0.38, 0.065, "badge"], [1.0, 0.3, 0.065, "badge"]],
      },
    },
  });
}

/**
 * The Vario LF's Pragoimex front (assets/vario-lf/, Brno's VarioLFR.E 1551): a flat face with
 * round corners, upright from the white bumper to the screen's foot, the big screen raked 0.2 m
 * back to its head under the grey roof cap, its corners leaning in a little.
 */
const VARIO_LF_NOSE: EndShape = {
  plan: [[0, 0.86], [0.08, 0.93], [0.2, 0.975], [0.4, 1]],
  upper: [[0, 0.8], [0.12, 0.89], [0.3, 0.96], [0.55, 1]],
  top: [[0, 0.03], [0.2, 0.86], [0.35, 0.94], [0.6, 1]],
  apron: [[0, 0.3], [0.05, -1]],
};
/** Its rear: tighter round corners (the rear door close behind them), the rear window upright under the cap. */
const VARIO_LF_REAR: EndShape = {
  plan: [[0, 0.88], [0.06, 0.95], [0.15, 1]],
  top: [[0, 0.03], [0.1, 0.88], [0.3, 0.96], [0.5, 1]],
  apron: [[0, 0.3], [0.05, -1]],
};

/**
 * The Vario LF (Pragoimex / KOS Krnov / VKV Praha, 2004-2020): a single-ended T3 successor with a
 * low-floor middle between its bogies, as Brno's VarioLFR.E 1551 (DPMB): white, the red belt
 * dropping round the low-floor middle with the window band, a dark window band, a grey roof.
 * 15.1 m x 2.48 m, 3.06 m to the roof. Measured on the side photographs of 1551 (a projective fit
 * over the car's length, SOURCES.md): on the right a four-leaf door behind the cab, two windows,
 * the low middle (a low window, the four-leaf middle door, a low window), two windows and the
 * two-leaf rear door; on the left three long windows, three low ones, three short ones.
 */
export function varioLfSpec(): WorldTramSpec {
  return classic({
    sections: [15.1], width: 2.48, height: 3.06,
    doors: [[1.85, 3.2], [9.0, 10.35], [14.0, 14.8]],
    trucks: bogies(1.9, 4.8, 12.5),
    collector: arm(3.4),
    colors: {
      skirt: "#f3f3f1", band: "#d5161f", body: "#f3f3f1", frame: "#1f2124", roof: "#b7bbbe",
      doorGrey: "#c4c7ca", equip: "#9ea2a5", acWhite: "#ecedeb", pantograph: "#e7b21c", led: "#d4e83a",
    },
    // white skirt, the red belt, a white stripe under the dark window band
    paint: [[0.74, "skirt"], [1.16, "band"], [1.38, "body"], [3.5, "frame"]],
    // the driver's air conditioning on the cab roof, the equipment boxes behind the pantograph
    roofBoxes: [[0.35, 1.35, 0.42, 0.2, "acWhite", 0.12], [5.6, 7.1, 0.65, 0.22, "equip", 0.1], [7.3, 10.1, 0.75, 0.32, "equip", 0.12]],
    over: {
      eave: 2.64, floor: 0.28, skirted: true, windows: [1.45, 2.56], doorSill: 0.32, doorTop: 2.58, doorPaint: "doorGrey",
      // each leaf's upper and lower light
      doorLeafLights: [[0.72, 1.6], [1.69, 2.46]],
      sidePaneSpans: {
        right: [[0.3, 1.72], [3.35, 5.35], [5.45, 7.35], [7.55, 8.85], [10.5, 11.55], [11.75, 12.8], [12.9, 13.8]],
        left: [[0.3, 1.72], [1.88, 3.95], [4.05, 5.75], [5.85, 7.35], [7.55, 8.75], [8.85, 10.4], [10.5, 11.55], [11.75, 12.95], [13.05, 14.2], [14.3, 14.85]],
      },
      // the low-floor middle: its windows run down to 1.1 m, the window band, the white stripe and
      // the red belt drop with them on parallel slants
      lowSills: [[7.45, 11.6, 1.1]], farNoSidePanes: true,
      sideFields: [
        { u: [7.564, 11.476], uTop: [7.42, 11.62], y: [1.06, 1.38], mat: "frame" },
        { u: [7.543, 11.497], uTop: [7.435, 11.605], y: [0.82, 1.06], mat: "body", farSkip: true },
        { u: [7.435, 7.564], uTop: [7.39, 7.519], y: [1.06, 1.16], mat: "body", farSkip: true },
        { u: [11.476, 11.605], uTop: [11.521, 11.65], y: [1.06, 1.16], mat: "body", farSkip: true },
        { u: [7.15, 11.9], uTop: [6.9, 12.15], y: [0.43, 0.77], mat: "band" },
      ],
      sideLabels: [["1551", 6.1, 1.22, 0.13, "band"]],
      frontShape: VARIO_LF_NOSE, rearShape: VARIO_LF_REAR, screen: [1.45, 2.86], sign: 0.42,
      // the face: the white bumper, the red belt, the white lamp band, the dark frame round the screen up to the cap
      cabPaint: [[0.76, "skirt"], [1.16, "band"], [1.38, "body"], [3.5, "frame"]],
      cabCap: [2.9, "frame"],
      nose: {
        // two round lamps either side in the white lamp panel, the amber indicators over the outer ones
        heads: [[1.15, 0.52, 0.058], [1.15, 0.72, 0.05]], tails: [[1.15, 0.72, 0.055]], housing: "body", tailsRearOnly: true,
        indicators: [[1.28, 0.82]],
        // the white lamp panel let down into the red, its lower corners rounded
        faceFields: [{ mat: "body", lo: [[0, 1.04], [0.86, 1.04], [0.94, 1.07], [0.99, 1.13]], hi: [[0, 1.23], [0.99, 1.23]] }],
        // the dark recess in the white bumper round the coupler
        panes: [{ y: [0.4, 0.6], z: [-0.85, 0.85], mat: "underframe" }], screenBand: true, panesCabOnly: true,
        pillarPaint: "frame",
        wipers: [-0.05], wiperLength: 1.05, wiperAngle: 55, mirrors: "arm", mirrorY: 2.3,
        route: "4", ledPaint: "led",
        number: ["1551", 0, 1.13, 0.12, "band"], numberLift: 0.018,
      },
    },
  });
}

export function ganzCsmgSpec(): WorldTramSpec {
  return classic({
    sections: [13.2, 13.2], gap: 0.5, width: 2.35, height: 3.2, front: "angular", doubleEnded: false,
    doors: [[0.55, 1.95], [6.9, 8.3], [15.0, 16.4], [19.3, 20.7], [25.0, 26.4]],
    trucks: [...bogies(1.9, 4.0, 22.9), ...jacobs(1.9, 13.45)],
    collector: diamond(4.6),
    colors: { skirt: "#f2c200", body: "#f2c200", upper: "#f2c200", band: "#efe9d6" },
    paint: [[1.5, "body"], [1.6, "band"], [3.5, "upper"]],
  });
}

// ---------------------------------------------------------------------------
// German, Austrian, Swiss

export const COMBINO_PARAMS: readonly ParamSpec[] = [
  { name: "length", title: "Length", default: "5", values: [{ value: "3", title: "3 sections" }, { value: "5", title: "5 sections" }, { value: "7", title: "7 sections" }] },
  liveryParam(["basel", "Basel"], ["amsterdam", "Amsterdam"], ["freiburg", "Freiburg"]),
];

/** The Combino's paint: a skirt, a stripe over it, the body, a band along the cant rail. */
const COMBINO_STACK: WorldTramSpec["paint"] = [[0.62, "skirt"], [0.78, "band"], [2.95, "body"], [3.6, "top"]];

const COMBINO_COLORS: Record<string, { colors: Record<string, string>; paint: WorldTramSpec["paint"] }> = {
  // BVB green with a white stripe (the photographed car)
  basel: { colors: { skirt: "#4cb04a", band: "#f2f2ee", body: "#4cb04a", top: "#4cb04a", badge: "#f2c300" }, paint: COMBINO_STACK },
  amsterdam: { colors: { skirt: "#1e3f8c", band: "#d3242c", body: "#f2f2ee", top: "#f2f2ee", badge: "#1e3f8c" }, paint: COMBINO_STACK },
  freiburg: { colors: { skirt: "#d3242c", band: "#d3242c", body: "#f2f2ee", top: "#f2f2ee", badge: "#d3242c" }, paint: COMBINO_STACK },
};

/** The Combino's front: almost flat and upright, round corners, the screen's corners leaning in a little. */
const COMBINO_NOSE: EndShape = {
  plan: [[0, 0.86], [0.2, 0.95], [0.4, 1]],
  upper: [[0, 0.8], [0.3, 0.93], [0.55, 1]],
  top: [[0, 0.86], [0.15, 0.95], [0.4, 1]],
  apron: [[0, 0.4], [0.1, -1]],
};

export function siemensCombinoSpec(p?: ParamValues): WorldTramSpec {
  const v = resolveParams(COMBINO_PARAMS, p);
  const n = Number(v.length);
  // a cab module and a short bogie module at each end of the line, long floating modules between
  const sections = n === 3 ? [6.4, 6.6, 6.4] : n === 5 ? [6.4, 6.6, 3.9, 6.6, 6.4] : [6.4, 6.6, 3.9, 6.6, 3.9, 6.6, 6.4];
  const l = lay(sections, 0.4);
  const carried = sections.map((_, i) => i).filter((i) => i % 2 === 0);
  const end = sections.length - 1;
  const trucks = carried.map((i) => ({ at: i === 0 ? l.at(0, 3.9) : i === end ? l.at(end, 2.5) : l.mid(i), kind: "bogie" as const, wb: 1.8 }));
  const floating = sections.map((_, i) => i).filter((i) => i % 2 === 1);
  const L = COMBINO_COLORS[v.livery!]!;
  return lowFloor({
    sections, width: 2.3, height: 3.4, front: "flat",
    doors: [[0.75, 2.05], ...floating.flatMap((i) => secDoors(l, 1.3, [i, 0.5], [i, 4.8])), [l.at(end, 4.35), l.at(end, 5.65)]],
    trucks,
    collector: arm(l.mid(Math.floor(sections.length / 2)) + (n === 3 ? 1.4 : 0.6)),
    colors: L.colors, paint: L.paint,
    roofBoxes: [[0.8, 5.9, 0.95, 0.36, "body", 0.5], [l.at(end, 0.5), l.at(end, 5.6), 0.95, 0.36, "body", 0.5]],
    over: {
      // the upright front: a tall screen from 1.25 m, the display in a black band over it,
      // the big round head lamps in the body colour below, a black coupler cover
      frontShape: COMBINO_NOSE, screen: [1.25, 3.12], sign: 0.3,
      cabPaint: [[0.62, "skirt"], [3.6, "body"]],
      nose: {
        heads: [[0.98, 0.78, 0.075]], tails: [[0.74, 0.8, 0.04]], housing: "steel",
        wipers: [0.35], wiperLength: 1.0, mirrors: "arm", mirrorY: 2.8,
        route: "8", number: ["326", -0.45, 1.12, 0.12], badges: [[1.1, 0.42, 0.11, "badge"]], indicators: [[0.98, 0.98]],
        bumper: [0.62, 0.82, "underframe", 0.04],
      },
    },
  });
}

export function combinoSupraSpec(): WorldTramSpec {
  const sections = [6.6, 6.6, 3.9, 6.6, 3.9, 6.6, 3.9, 6.6, 6.6];
  const l = lay(sections, 0.4);
  const end = sections.length - 1;
  return lowFloor({
    sections, width: 2.4, height: 3.5, front: "flat",
    doors: [[0.75, 2.05], ...[1, 3, 5, 7].flatMap((i) => secDoors(l, 1.3, [i, 0.5], [i, 4.8])), [l.at(end, 4.55), l.at(end, 5.85)]],
    trucks: [...bogies(1.8, l.at(0, 3.9), l.mid(2), l.mid(4), l.mid(6), l.at(end, 2.7))],
    collector: arm(l.mid(4) + 0.6),
    colors: { skirt: "#f2c300", body: "#f2c300", band: "#ffffff" },
    paint: [[3.6, "body"]],
    roofBoxes: [[0.8, 6.0, 0.95, 0.36, "body"], [l.at(end, 0.6), l.at(end, 5.8), 0.95, 0.36, "body"]],
  });
}

export const AVENIO_PARAMS: readonly ParamSpec[] = [liveryParam(["munich", "Munich"], ["hague", "The Hague"])];

export function siemensAvenioSpec(p?: ParamValues): WorldTramSpec {
  const hague = resolveParams(AVENIO_PARAMS, p).livery === "hague";
  const sections = [9.2, 9.2, 9.2, 9.2];
  const l = lay(sections, 0.45);
  return lowFloor({
    sections, gap: 0.45, width: 2.4, height: 3.55, front: "pointed",
    doors: [[1.85, 3.15], ...[1, 2].flatMap((i) => secDoors(l, 1.3, [i, 1.0], [i, 6.9])), [l.at(3, 5.9), l.at(3, 7.2)]],
    trucks: bogies(1.8, l.at(0, 5.4), l.mid(1), l.mid(2), l.at(3, 3.8)),
    collector: arm(l.mid(1) + 1.5),
    colors: hague ? { skirt: "#c8102e", body: "#f0ece2", band: "#c8102e" } : { skirt: "#1d5fae", body: "#f3f3f1", band: "#1d5fae" },
    paint: [[0.62, "skirt"], [0.95, "band"], [3.6, "body"]],
    roofBoxes: [[0.6, 7.8, 0.95, 0.35, "body"], [l.at(3, 1.4), l.at(3, 8.6), 0.95, 0.35, "body"]],
  });
}

export const ULF_PARAMS: readonly ParamSpec[] = [{ name: "length", title: "Length", default: "a", values: [{ value: "a", title: "ULF A" }, { value: "b", title: "ULF B" }] }];

/** The ULF's box front: flat and upright, tight round corners. */
const ULF_NOSE: EndShape = {
  plan: [[0, 0.9], [0.15, 0.97], [0.3, 1]],
  upper: [[0, 0.87], [0.2, 0.96], [0.35, 1]],
  top: [[0, 0.9], [0.1, 0.97], [0.3, 1]],
  apron: [[0, 0.3], [0.05, -1]],
};

export function viennaUlfSpec(p?: ParamValues): WorldTramSpec {
  const b = resolveParams(ULF_PARAMS, p).length === "b";
  // the portals stand under the joints; every section hangs between them
  const sections = b ? [4.2, 5.3, 5.3, 5.3, 5.3, 5.3, 4.2] : [4.2, 5.3, 5.3, 5.3, 4.2];
  const l = lay(sections, 0.5);
  const n = sections.length;
  return lowFloor({
    sections, gap: 0.5, width: 2.4, height: 3.3, front: "flat",
    doors: [[1.0, 2.3], ...Array.from({ length: n - 2 }, (_, k) => k + 1).filter((i) => i % 2 === 1).flatMap((i) => secDoors(l, 1.3, [i, 2.0])), [l.at(n - 1, 1.9), l.at(n - 1, 3.2)]],
    trucks: portals(...Array.from({ length: n - 1 }, (_, i) => l.joint(i))),
    collector: arm(l.mid(Math.floor(n / 2))),
    // Wiener Linien: a dark grey skirt, the red band, white above (the photographed A on the Ring)
    colors: { skirt: "#3d4044", body: "#f0f0ed", band: "#d3242c", trim: "#1d1f21" },
    paint: [[0.6, "skirt"], [1.0, "band"], [3.6, "body"]],
    over: {
      floor: 0.18, doorSill: 0.22, wheelRadius: 0.3, maxBendDeg: 25,
      // the box front: an upright screen in a black frame, the lamps in black recesses in the white panel
      frontShape: ULF_NOSE, screen: [1.5, 3.02], sign: 0.3,
      cabPaint: [[0.6, "skirt"], [0.92, "band"], [1.42, "body"], [1.5, "trim"], [3.6, "body"]],
      nose: {
        heads: [[1.13, 0.8, 0.065]], tails: [[1.13, 0.98, 0.035]], housing: "trim",
        pillars: [1.06], pillarPaint: "trim", wipers: [0.3], wiperLength: 0.95, mirrors: "arm", mirrorY: 2.75,
        bumper: [0.24, 0.6, "skirt", 0.05],
        route: "J", number: ["25", 0, 0.73, 0.14], badges: [[1.18, 0, 0.07, "band"]], indicators: [[1.32, 0.95]],
        grille: [0.38, 0.5, 0.3, 3, "trim"],
      },
    },
    roofBoxes: [[0.6, 3.6, 0.95, 0.36, "body", 0.3], [l.at(n - 1, 0.6), l.at(n - 1, 3.6), 0.95, 0.36, "body", 0.3]],
  });
}

export const E1_PARAMS: readonly ParamSpec[] = [unitParam("Trailer c4")];

const VIENNA = { skirt: "#d3242c", body: "#d3242c", upper: "#f2efe6" };

export function viennaE1Spec(p?: ParamValues): WorldTramSpec {
  if (resolveParams(E1_PARAMS, p).unit === "trailer")
    // the c4: a rigid four-axle trailer
    return trailerOf(classic({
      sections: [14.6], width: 2.2, height: 3.05, front: "duewag",
      doors: [[0.95, 2.15], [6.7, 8.0], [12.45, 13.65]],
      trucks: bogies(1.8, 3.6, 11.0),
      collector: NO_COLLECTOR,
      colors: VIENNA, paint: [[1.55, "body"], [3.5, "upper"]],
    }));
  return classic({
    sections: [9.6, 9.6], gap: 0.45, width: 2.2, height: 3.1, front: "duewag",
    doors: [[1.0, 2.3], [7.1, 8.4], [11.3, 12.6], [17.3, 18.6]],
    trucks: [...bogies(1.8, 4.6, 15.05), ...jacobs(1.8, 9.82)],
    collector: arm(4.0),
    colors: VIENNA, paint: [[1.55, "body"], [3.5, "upper"]],
    roofBoxes: [[13.0, 15.5, 0.6, 0.3, "roofBox"]],
  });
}

export function viennaFlexitySpec(): WorldTramSpec {
  const sections = [7.0, 6.4, 6.4, 6.4, 7.0];
  const l = lay(sections, 0.4);
  return lowFloor({
    sections, width: 2.4, height: 3.4, front: "modern", doubleEnded: false,
    doors: [[2.15, 3.45], ...secDoors(l, 1.3, [1, 0.3], [1, 4.8], [3, 0.3], [3, 4.8]), [l.at(4, 3.6), l.at(4, 4.9)]],
    trucks: bogies(1.8, l.at(0, 5.0), l.mid(2) - 1.3, l.mid(2) + 1.3, l.at(4, 2.0)),
    collector: arm(l.mid(1) + 1.2),
    colors: { skirt: "#d3242c", body: "#f2f2ee", band: "#d3242c" },
    paint: [[0.62, "skirt"], [2.95, "body"], [3.6, "band"]],
    roofBoxes: [[0.8, 6.4, 0.95, 0.36, "body"], [l.at(4, 0.6), l.at(4, 6.2), 0.95, 0.36, "body"]],
  });
}

export const GT8_PARAMS: readonly ParamSpec[] = [liveryParam(["rheinbahn", "Rheinbahn"], ["heidelberg", "Heidelberg"])];

export function duewagGt8Spec(p?: ParamValues): WorldTramSpec {
  const hd = resolveParams(GT8_PARAMS, p).livery === "heidelberg";
  return classic({
    sections: [10.1, 5.6, 10.1], gap: 0.45, width: 2.35, height: 3.2, front: "duewag",
    doors: [[1.0, 2.3], [6.6, 7.9], [11.8, 13.1], [18.6, 19.9], [24.3, 25.6]],
    trucks: [...bogies(1.8, 4.3, 22.5), ...jacobs(1.8, 10.32, 16.38)],
    collector: diamond(4.2),
    colors: hd ? { skirt: "#2d4f9c", body: "#f2efe2", upper: "#f2efe2" } : { skirt: "#c9242b", body: "#f2ead2", upper: "#f2ead2" },
    paint: [[1.0, "skirt"], [3.5, "body"]],
  });
}

export const U2_PARAMS: readonly ParamSpec[] = [liveryParam(["frankfurt", "Frankfurt"], ["edmonton", "Edmonton"], ["calgary", "Calgary"])];

export function duewagU2Spec(p?: ParamValues): WorldTramSpec {
  const v = resolveParams(U2_PARAMS, p).livery;
  return lrv({
    sections: [11.1, 11.1], gap: 0.5, width: 2.65, height: 3.7,
    doors: [[1.0, 2.3], [7.5, 8.8], [13.9, 15.2], [20.4, 21.7]],
    trucks: [...bogies(1.8, 4.5, 18.2), ...jacobs(1.8, 11.35)],
    collector: arm(4.9),
    colors: v === "edmonton" ? { skirt: "#1d4f9c", body: "#f2f2ee" } : v === "calgary" ? { skirt: "#c8102e", body: "#f2f2ee" } : { skirt: "#c8102e", body: "#f2ead2" },
    paint: [[1.4, "skirt"], [3.9, "body"]],
  });
}

export function duewagB80Spec(): WorldTramSpec {
  return lrv({
    sections: [13.8, 13.8], gap: 0.55, width: 2.65, height: 3.5,
    doors: [[1.0, 2.3], [8.4, 9.7], [18.6, 19.9], [25.9, 27.2]],
    trucks: [...bogies(2.1, 5.2, 22.95), ...jacobs(2.1, 14.07)],
    collector: arm(4.6),
    colors: { skirt: "#d3242c", body: "#f2f2ee", band: "#d3242c" },
    paint: [[1.15, "skirt"], [3.0, "body"], [3.9, "band"]],
  });
}

export const GOTHA_PARAMS: readonly ParamSpec[] = [unitParam("Trailer B2-62")];

export function gothaT262Spec(p?: ParamValues): WorldTramSpec {
  const s = classic({
    sections: [10.9], width: 2.2, height: 3.1, front: "retro", gauge: 1000,
    doors: doorsAt(1.2, 0.75, 9.0),
    trucks: truck(3.0, 5.45),
    collector: diamond(5.0, 1.05),
    colors: { skirt: "#e8d8a8", body: "#c7232a", upper: "#efe4c4" },
    paint: [[0.95, "skirt"], [1.55, "body"], [3.5, "upper"]],
  });
  return resolveParams(GOTHA_PARAMS, p).unit === "trailer" ? trailerOf(s) : s;
}

export const BERLIN_FLEXITY_PARAMS: readonly ParamSpec[] = [{ name: "length", title: "Length", default: "short", values: [{ value: "short", title: "Short" }, { value: "long", title: "Long" }] }];

export function berlinFlexitySpec(p?: ParamValues): WorldTramSpec {
  const long = resolveParams(BERLIN_FLEXITY_PARAMS, p).length === "long";
  const sections = long ? [7.0, 4.2, 6.0, 4.2, 6.0, 4.2, 7.0] : [7.0, 4.2, 6.0, 4.2, 7.0];
  const l = lay(sections, 0.4);
  const end = sections.length - 1;
  const carried = sections.map((_, i) => i).filter((i) => i % 2 === 0);
  return lowFloor({
    sections, width: 2.4, height: 3.6, front: "modern",
    doors: [[2.15, 3.45], ...sections.map((_, i) => i).filter((i) => i % 2 === 1).flatMap((i) => secDoors(l, 1.3, [i, 1.45])), [l.at(end, 3.55), l.at(end, 4.85)]],
    trucks: carried.map((i) => ({ at: i === 0 ? l.at(0, 4.9) : i === end ? l.at(end, 2.1) : l.mid(i), kind: "bogie" as const, wb: 1.8 })),
    collector: arm(l.mid(2) + 1.2),
    colors: { skirt: "#f0c300", body: "#f0c300", band: "#ffffff" },
    paint: [[3.6, "body"]],
    roofBoxes: [[0.8, 6.4, 0.95, 0.36, "body"], [l.at(end, 0.6), l.at(end, 6.2), 0.95, 0.36, "body"]],
  });
}

export const VARIOBAHN_PARAMS: readonly ParamSpec[] = [liveryParam(["munich", "Munich"], ["graz", "Graz"])];

export function stadlerVariobahnSpec(p?: ParamValues): WorldTramSpec {
  const graz = resolveParams(VARIOBAHN_PARAMS, p).livery === "graz";
  const sections = [6.8, 6.2, 4.2, 6.2, 6.8];
  const l = lay(sections, 0.4);
  return lowFloor({
    sections, width: 2.3, height: 3.4, front: "flat",
    doors: [[0.75, 2.05], ...secDoors(l, 1.3, [1, 0.4], [1, 4.5], [3, 0.4], [3, 4.5]), [l.at(4, 4.75), l.at(4, 6.05)]],
    trucks: bogies(1.6, l.at(0, 4.0), l.mid(2), l.at(4, 2.8)),
    collector: arm(l.mid(2) + 0.5),
    colors: graz ? { skirt: "#d3242c", body: "#f2f2ee", band: "#d3242c" } : { skirt: "#1d5fae", body: "#f2f2ee", band: "#1d5fae" },
    paint: [[0.62, "skirt"], [0.95, "band"], [3.6, "body"]],
    roofBoxes: [[0.8, 6.2, 0.95, 0.36, "body"], [l.at(4, 0.6), l.at(4, 6.0), 0.95, 0.36, "body"]],
  });
}

export const TANGO_PARAMS: readonly ParamSpec[] = [liveryParam(["geneva", "Geneva"], ["basel", "Basel"])];

export function stadlerTangoSpec(p?: ParamValues): WorldTramSpec {
  const basel = resolveParams(TANGO_PARAMS, p).livery === "basel";
  const sections = [10.6, 10.6, 10.6, 10.6];
  const l = lay(sections, 0.45);
  return lowFloor({
    sections, gap: 0.45, width: 2.3, height: 3.5, front: "pointed",
    doors: [[1.85, 3.15], [l.at(0, 7.6), l.at(0, 8.9)], ...[1, 2].flatMap((i) => secDoors(l, 1.3, [i, 0.6], [i, 8.7])), [l.at(3, 1.7), l.at(3, 3.0)], [l.at(3, 7.45), l.at(3, 8.75)]],
    trucks: bogies(1.8, l.at(0, 5.3), l.mid(1), l.mid(2), l.at(3, 5.3)),
    collector: arm(l.mid(1) + 1.6),
    colors: basel ? { skirt: "#1c7a3e", band: "#1c7a3e", body: "#1c7a3e", top: "#f2f2ee" } : { skirt: "#c8102e", band: "#6f7377", body: "#f2f2ee", top: "#f2f2ee" },
    paint: [[0.62, "skirt"], [0.98, "band"], [2.95, "body"], [3.6, "top"]],
    roofBoxes: [[0.6, 9.6, 0.95, 0.36, "body"], [l.at(3, 1.0), l.at(3, 10.0), 0.95, 0.36, "body"]],
  });
}

const ZURICH = { skirt: "#0a58a6", body: "#f2f2ee", band: "#0a58a6" };

/** The Cobra's nose: a long pointed jaw, the screen leaning back over it, the A-pillars leaning in. */
const COBRA_NOSE: EndShape = {
  plan: [[0, 0.56], [0.4, 0.79], [0.9, 0.93], [1.45, 1]],
  upper: [[0, 0.46], [0.55, 0.72], [1.15, 0.91], [1.65, 1]],
  top: [[0, 0.0], [0.55, 0.55], [1.0, 0.85], [1.35, 0.97], [1.65, 1]],
  apron: [[0, 0.6], [0.35, -1]],
};

export function zurichCobraSpec(): WorldTramSpec {
  const sections = [7.4, 7.0, 6.6, 7.0, 7.4];
  const l = lay(sections, 0.4);
  return lowFloor({
    sections, width: 2.4, height: 3.6, front: "pointed", doubleEnded: false, gauge: 1000,
    doors: [[1.85, 3.15], ...secDoors(l, 1.3, [1, 0.5], [1, 5.2], [3, 0.5], [3, 5.2]), [l.at(4, 4.3), l.at(4, 5.6)]],
    trucks: bogies(1.8, l.at(0, 4.9), l.mid(2), l.at(4, 2.5)),
    collector: arm(l.mid(2) + 0.5),
    colors: { ...ZURICH, lampBand: "#1b1c1f" },
    // VBZ: blue below the windows and a blue stripe over them, white between and on the roof
    paint: [[1.0, "band"], [2.82, "body"], [3.05, "band"], [3.6, "body"]],
    roofBoxes: [[1.7, 6.8, 0.9, 0.38, "body", 0.8], [l.at(4, 0.6), l.at(4, 5.7), 0.9, 0.38, "body", 0.8]],
    over: {
      // the pointed nose: a blue jaw thrust forward, a black lamp band, the screen leaning far back
      // under a blue cap with the display
      frontShape: COBRA_NOSE, screen: [1.45, 3.3], sign: 0.3,
      cabPaint: [[0.95, "band"], [1.05, "body"], [1.45, "lampBand"], [3.6, "band"]],
      nose: {
        heads: [[1.2, 0.68, 0.055], [1.2, 0.54, 0.04]], tails: [[1.2, 0.84, 0.03]],
        wipers: [0.3], wiperLength: 1.0, mirrors: "arm", mirrorY: 2.95,
        route: "9", number: ["3002", 0.62, 0.32, 0.1], badges: [[1.24, 0, 0.06, "body"]], indicators: [[1.33, 0.78]],
        grille: [0.4, 0.52, 0.24, 4, "lampBand"],
        bumper: [0.62, 0.72, "lampBand", 0.03],
      },
    },
  });
}

export function zurichTram2000Spec(): WorldTramSpec {
  return classic({
    sections: [10.6, 10.6], gap: 0.45, width: 2.2, height: 3.3, front: "angular", gauge: 1000,
    doors: [[0.55, 1.85], [6.6, 7.9], [13.0, 14.3], [19.6, 20.9]],
    trucks: [...bogies(1.8, 3.6, 18.1), ...jacobs(1.8, 10.82)],
    collector: arm(4.4),
    colors: ZURICH,
    paint: [[0.9, "band"], [3.5, "body"]],
    over: { pitch: 1.8, windows: [1.5, 2.85], screen: [1.45, 2.95] },
  });
}

export function swissStandardTramSpec(): WorldTramSpec {
  return classic({
    sections: [13.75], width: 2.2, height: 3.1, front: "pcc", doubleEnded: true, gauge: 1000,
    doors: doorsAt(1.2, 1.4, 11.15),
    trucks: bogies(1.8, 4.3, 9.45),
    collector: diamond(6.9, 1.05),
    colors: ZURICH,
    paint: [[1.55, "band"], [3.5, "body"]],
    over: { pitch: 1.1 },
  });
}

// ---------------------------------------------------------------------------
// Benelux, Iberia, Italy, France

export function brusselsPccSpec(): WorldTramSpec {
  return classic({
    sections: [9.6, 7.6, 9.6], gap: 0.5, width: 2.2, height: 3.2, front: "pcc", doubleEnded: true,
    doors: [[1.4, 2.7], [11.3, 12.6], [15.0, 16.3], [24.6, 25.9]],
    trucks: [...bogies(1.8, 4.3, 23.0), ...jacobs(1.8, 9.85, 17.95)],
    collector: arm(4.9),
    colors: { skirt: "#f2c300", body: "#f2c300", upper: "#f2e9c8" },
    paint: [[1.55, "body"], [3.5, "upper"]],
  });
}
/** A three-section layout. */
function l3(a: number, b: number, gap: number): ReturnType<typeof lay> { return lay([a, b, a], gap); }

export function amsterdam9gSpec(): WorldTramSpec {
  return classic({
    sections: [10.1, 10.1], gap: 0.45, width: 2.35, height: 3.25, front: "duewag",
    doors: [[1.0, 2.3], [6.6, 7.9], [12.6, 13.9], [18.3, 19.6]],
    trucks: [...bogies(1.8, 4.3, 16.35), ...jacobs(1.8, 10.32)],
    collector: arm(4.0),
    colors: { skirt: "#1e3f8c", body: "#f2f2ee", upper: "#f2f2ee", band: "#d3242c" },
    paint: [[0.95, "skirt"], [1.1, "band"], [3.5, "body"]],
  });
}

export function hagueGtl8Spec(): WorldTramSpec {
  return classic({
    sections: [10.4, 7.0, 10.4], gap: 0.45, width: 2.35, height: 3.3, front: "duewag",
    doors: [[1.0, 2.3], [6.9, 8.2], [12.1, 13.4], [15.0, 16.3], [19.6, 20.9], [25.5, 26.8]],
    trucks: [...bogies(1.8, 4.2, 23.9), ...jacobs(1.8, 10.62, 18.08)],
    collector: arm(4.9),
    colors: { skirt: "#c8102e", body: "#c8102e", upper: "#efe6cf" },
    paint: [[1.55, "skirt"], [3.5, "upper"]],
  });
}

export function lisbonRemodeladoSpec(): WorldTramSpec {
  return vintage({
    sections: [8.4], width: 2.3, height: 3.25, gauge: 900,
    doors: doorsAt(0.8, 0.75, 6.85),
    trucks: truck(2.5, 4.2),
    collector: pole(3.0, 4.6),
    colors: { body: "#f2c317", upper: "#f2e6c8" },
    paint: [[1.5, "body"], [3.5, "upper"]],
  });
}

export function milanVentottoSpec(): WorldTramSpec {
  return vintage({
    sections: [13.6], width: 2.35, height: 3.35, front: "retro", doubleEnded: false, gauge: 1445,
    // the Peter Witt plan: board at the front door, pay at the middle, leave there
    doors: doorsAt(1.0, 0.75, 6.2, 11.7),
    trucks: bogies(1.6, 3.3, 10.3),
    collector: diamond(6.8, 1.05),
    colors: { body: "#ee8a1d", upper: "#efe2c2" },
    paint: [[1.5, "body"], [3.5, "upper"]],
    over: { pitch: 1.05 },
  });
}

export const SIRIO_PARAMS: readonly ParamSpec[] = [liveryParam(["florence", "Florence"], ["milan", "Milan"], ["gothenburg", "Gothenburg"])];

export function florenceSirioSpec(p?: ParamValues): WorldTramSpec {
  const v = resolveParams(SIRIO_PARAMS, p).livery;
  const sections = [7.4, 4.4, 7.2, 4.4, 7.4];
  const l = lay(sections, 0.4);
  return lowFloor({
    sections, width: 2.4, height: 3.4, front: "modern",
    doors: [[2.15, 3.45], ...secDoors(l, 1.3, [1, 1.55], [2, 0.25], [2, 5.65], [3, 1.55]), [l.at(4, 4.0), l.at(4, 5.3)]],
    trucks: bogies(1.8, l.at(0, 5.0), l.mid(2), l.at(4, 2.4)),
    collector: arm(l.mid(2) + 0.5),
    colors: v === "milan" ? { skirt: "#ee8a1d", body: "#ee8a1d", band: "#f2f2ee" } : v === "gothenburg" ? { skirt: "#1d5fae", body: "#f2f2ee", band: "#1d5fae" } : { skirt: "#5c6064", body: "#f2f2ee", band: "#c8102e" },
    paint: [[0.62, "skirt"], [0.85, "band"], [3.6, "body"]],
    roofBoxes: [[0.8, 6.8, 0.95, 0.36, "body"], [l.at(4, 0.6), l.at(4, 6.6), 0.95, 0.36, "body"]],
  });
}

export const CITADIS_PARAMS: readonly ParamSpec[] = [liveryParam(["bordeaux", "Bordeaux"], ["dublin", "Dublin"], ["dubai", "Dubai"])];

/** The Citadis nose: a rounded bumper, the screen raked back from it, its corners leaning in under a hood. */
const CITADIS_NOSE: EndShape = {
  plan: [[0, 0.58], [0.3, 0.79], [0.7, 0.92], [1.2, 0.98], [1.7, 1]],
  upper: [[0, 0.44], [0.5, 0.68], [1.0, 0.86], [1.5, 0.96], [1.95, 1]],
  top: [[0, 0.0], [0.35, 0.45], [0.75, 0.78], [1.1, 0.93], [1.5, 1]],
  apron: [[0, 0.5], [0.25, -1]],
};

/** The Citadis 402: seven sections, bogies under the cab sections and the third and fifth. */
export function citadis402(colors: Record<string, string>, paint: WorldTramSpec["paint"], o: { width?: number; collector?: WorldTramSpec["collector"] } = {}): WorldTramSpec {
  const sections = [7.5, 4.6, 6.4, 4.6, 6.4, 4.6, 7.5];
  const l = lay(sections, 0.4);
  return lowFloor({
    sections, width: o.width ?? 2.4, height: 3.3, front: "modern",
    doors: [[2.15, 3.45], ...[1, 3, 5].flatMap((i) => secDoors(l, 1.3, [i, 1.65])), [l.at(6, 4.1), l.at(6, 5.4)]],
    trucks: bogies(1.8, l.at(0, 5.0), l.mid(2), l.mid(4), l.at(6, 2.5)),
    collector: o.collector ?? arm(l.mid(3)),
    colors: { lampBand: "#1b1c1f", ...colors }, paint,
    roofBoxes: [[1.7, 6.9, 0.9, 0.36, "body", 0.8], [l.at(2, 0.4), l.at(2, 6.0), 0.9, 0.36, "body", 0.5], [l.at(6, 0.6), l.at(6, 5.6), 0.9, 0.36, "body", 0.8]],
    over: {
      // the round nose: the bumper bulging ahead of a raked screen whose corners lean in under
      // the hood, the lamps in a black band at its foot
      frontShape: CITADIS_NOSE, screen: [1.2, 3.02], sign: 0.3,
      cabPaint: [[0.62, "skirt"], [0.92, "body"], [1.2, "lampBand"], [3.6, "body"]],
      nose: {
        heads: [[1.06, 0.82, 0.065], [1.06, 0.68, 0.05]], tails: [[1.06, 0.55, 0.04]],
        wipers: [0.4], wiperLength: 1.05, mirrors: "arm", mirrorY: 2.65,
        route: "1", number: ["1806", 0.55, 0.8, 0.1, "lampBand"], badges: [[1.06, 0, 0.06, "skirt"]], indicators: [[1.06, 0.95]],
        grille: [0.68, 0.8, 0.3, 2, "lampBand"],
      },
    },
  });
}

export function alstomCitadisSpec(p?: ParamValues): WorldTramSpec {
  const v = resolveParams(CITADIS_PARAMS, p).livery;
  if (v === "dublin") return citadis402({ skirt: "#5c6064", body: "#d9dcde", band: "#6d2077" }, [[0.62, "skirt"], [0.82, "band"], [3.6, "body"]]);
  if (v === "dubai") return citadis402({ skirt: "#5c6064", body: "#e9ecef", band: "#1d5fae" }, [[0.62, "skirt"], [0.82, "band"], [3.6, "body"]], { width: 2.65 });
  return citadis402({ skirt: "#4a4d51", body: "#d9dcde", band: "#a7aaad" }, [[0.62, "skirt"], [2.95, "body"], [3.6, "band"]]);
}

export const CITADIS_X05_PARAMS: readonly ParamSpec[] = [liveryParam(["sydney", "Sydney"], ["nice", "Nice"])];

export function citadisX05Spec(p?: ParamValues): WorldTramSpec {
  const nice = resolveParams(CITADIS_X05_PARAMS, p).livery === "nice";
  const sections = [7.4, 5.4, 6.4, 5.4, 7.4];
  const l = lay(sections, 0.4);
  return lowFloor({
    sections, width: 2.65, height: 3.3, front: "modern",
    doors: [[2.15, 3.45], ...secDoors(l, 1.4, [1, 0.3], [1, 3.7], [3, 0.3], [3, 3.7]), [l.at(4, 3.9), l.at(4, 5.3)]],
    trucks: bogies(1.8, l.at(0, 5.1), l.mid(2), l.at(4, 2.3)),
    collector: arm(l.mid(2) + 0.6),
    colors: nice ? { skirt: "#5c6064", body: "#e9ecef", band: "#1d5fae" } : { skirt: "#c8102e", body: "#dcdee0", band: "#c8102e" },
    paint: [[0.62, "skirt"], [0.85, "band"], [3.6, "body"]],
    roofBoxes: [[0.8, 6.8, 0.95, 0.36, "body"], [l.at(4, 0.6), l.at(4, 6.6), 0.95, 0.36, "body"]],
  });
}

export function alstomTfsSpec(): WorldTramSpec {
  const l = lay([12.0, 5.3, 12.0], 0.5);
  return lrv({
    sections: [12.0, 5.3, 12.0], width: 2.3, height: 3.3, front: "modern",
    doors: [[2.2, 3.5], [7.6, 8.9], ...secDoors(l, 1.3, [1, 2.0]), [l.at(2, 2.9), l.at(2, 4.2)], [l.at(2, 8.5), l.at(2, 9.8)]],
    trucks: bogies(1.8, 5.6, l.at(0, 10.6), l.at(2, 1.4), l.at(2, 6.4)),
    collector: arm(5.1),
    colors: { skirt: "#5c6064", body: "#f2f2ee", band: "#2b8a3e" },
    paint: [[0.95, "skirt"], [1.1, "band"], [3.9, "body"]],
    over: { floor: 0.36, doorSill: 0.4, windows: [1.45, 2.8], screen: [1.1, 2.9] },
  });
}

export function translohrSpec(): WorldTramSpec {
  const sections = [6.6, 4.4, 6.4, 4.4, 6.6];
  const l = lay(sections, 0.35);
  return lowFloor({
    sections, gap: 0.35, width: 2.2, height: 2.89, front: "pointed",
    doors: [[1.85, 3.05], ...secDoors(l, 1.2, [1, 0.25], [2, 2.6], [3, 0.25]), [l.at(4, 3.55), l.at(4, 4.75)]],
    trucks: guided(l.at(0, 4.6), l.mid(1), l.mid(3), l.at(4, 2.0)),
    collector: arm(l.mid(2) + 1.0),
    colors: { skirt: "#5c6064", body: "#f2f2ee", band: "#c8102e" },
    paint: [[0.62, "skirt"], [0.85, "band"], [3.6, "body"]],
    over: { floor: 0.25, doorSill: 0.3, wheelRadius: 0.36 },
  });
}

export const URBOS_PARAMS: readonly ParamSpec[] = [liveryParam(["edinburgh", "Edinburgh"], ["belgrade", "Belgrade"], ["kaohsiung", "Kaohsiung"])];

export function cafUrbosSpec(p?: ParamValues): WorldTramSpec {
  const v = resolveParams(URBOS_PARAMS, p).livery;
  const sections = [7.6, 4.4, 6.8, 4.4, 6.8, 4.4, 7.6];
  const l = lay(sections, 0.4);
  return lowFloor({
    sections, width: 2.65, height: 3.4, front: "pointed",
    doors: [[1.85, 3.15], ...[1, 3, 5].flatMap((i) => secDoors(l, 1.3, [i, 1.55])), [l.at(6, 4.5), l.at(6, 5.8)]],
    trucks: bogies(1.8, l.at(0, 5.0), l.mid(2), l.mid(4), l.at(6, 2.6)),
    collector: v === "kaohsiung" ? NO_COLLECTOR : arm(l.mid(3)),
    colors: v === "belgrade" ? { skirt: "#c8102e", body: "#f2f2ee", band: "#c8102e" } : v === "kaohsiung" ? { skirt: "#2b8a3e", body: "#f2f2ee", band: "#2b8a3e" } : { skirt: "#1d1f22", body: "#f2f2ee", band: "#b5121b" },
    paint: [[0.62, "skirt"], [0.85, "band"], [3.6, "body"]],
    roofBoxes: [[0.8, 7.0, 0.95, 0.36, "body"], [l.at(2, 0.4), l.at(2, 6.4), 0.95, 0.38, "body"], [l.at(6, 0.6), l.at(6, 6.8), 0.95, 0.36, "body"]],
  });
}

// ---------------------------------------------------------------------------
// Bombardier and British

export const FLEXITY_OUTLOOK_PARAMS: readonly ParamSpec[] = [liveryParam(["brussels", "Brussels"], ["marseille", "Marseille"], ["innsbruck", "Innsbruck"])];

export function flexityOutlookSpec(p?: ParamValues): WorldTramSpec {
  const v = resolveParams(FLEXITY_OUTLOOK_PARAMS, p).livery;
  const sections = [7.0, 5.6, 6.0, 5.6, 7.0];
  const l = lay(sections, 0.4);
  return lowFloor({
    sections, width: 2.3, height: 3.45, front: "modern",
    doors: [[2.15, 3.45], ...secDoors(l, 1.3, [1, 0.3], [1, 4.0], [3, 0.3], [3, 4.0]), [l.at(4, 3.6), l.at(4, 4.9)]],
    trucks: bogies(1.8, l.at(0, 5.0), l.mid(2), l.at(4, 2.0)),
    collector: arm(l.mid(2) + 0.6),
    colors: v === "marseille" ? { skirt: "#1d1f22", body: "#c9ccce", band: "#1d1f22" } : v === "innsbruck" ? { skirt: "#c8102e", body: "#f2f2ee", band: "#c8102e" } : { skirt: "#5c6064", body: "#f2f2ee", band: "#f2c300" },
    paint: [[0.62, "skirt"], [0.85, "band"], [3.6, "body"]],
    roofBoxes: [[0.8, 6.4, 0.95, 0.36, "body"], [l.at(4, 0.6), l.at(4, 6.2), 0.95, 0.36, "body"]],
  });
}

export function croydonCr4000Spec(): WorldTramSpec {
  const l = lay([12.6, 4.2, 12.6], 0.4);
  return lrv({
    sections: [12.6, 4.2, 12.6], gap: 0.4, width: 2.65, height: 3.5, front: "duewag",
    doors: [[1.0, 2.3], [7.0, 8.3], [l.at(2, 4.3), l.at(2, 5.6)], [l.at(2, 10.3), l.at(2, 11.6)]],
    trucks: bogies(1.8, 4.6, l.mid(1), l.at(2, 8.0)),
    collector: arm(9.6),
    colors: { skirt: "#5c6064", body: "#f2f2ee", band: "#2b8a3e" },
    paint: [[1.0, "skirt"], [1.2, "band"], [3.9, "body"]],
  });
}

/** The Balloon's end: a round plan, upright to the top deck, the roof rounding over its front windows. */
const BALLOON_NOSE: EndShape = {
  plan: [[0, 0.56], [0.3, 0.78], [0.7, 0.92], [1.2, 0.99], [1.6, 1]],
  top: [[0, 0.83], [0.3, 0.93], [0.7, 0.99], [1.1, 1]],
  apron: [[0, 0.5], [0.15, -1]],
};

export function blackpoolBalloonSpec(): WorldTramSpec {
  return doubleDeck({
    sections: [12.8], width: 2.29, height: 4.75, front: "pcc", doubleEnded: true,
    doors: doorsAt(1.1, 5.85),
    trucks: bogies(1.5, 3.3, 9.5),
    collector: pole(6.4, 4.6),
    colors: { skirt: "#1f6b3a", body: "#efe6c8", upper: "#efe6c8" },
    paint: [[1.25, "skirt"], [2.25, "body"], [2.9, "skirt"], [4.6, "upper"]],
    over: {
      pitch: 1.1,
      // the streamlined end: three driver's windows, the indicator box between the decks,
      // the two big curved windows of the upper deck's front
      frontShape: BALLOON_NOSE, screen: [1.55, 2.22], sign: 0,
      nose: {
        heads: [[1.05, 0.72, 0.08]], tails: [[0.82, 0.72, 0.05]],
        // the driver's screen round the corners in three lights, the upper windows and the box laid on
        screenBand: true, pillars: [0.36], pillarPaint: "body",
        panes: [
          { y: [2.5, 2.82], z: [-0.55, 0.55], mat: "display" },
          { y: [3.15, 4.2], z: [0.06, 1.0] }, { y: [3.15, 4.2], z: [-1.0, -0.06] },
        ],
        wipers: [0.2], wiperLength: 0.5,
        bumper: [0.5, 0.66, "underframe", 0.08],
        route: "", display: 0, number: ["726", 0, 1.4, 0.13, "skirt"], indicators: [[1.32, 0.78]],
      },
    },
  });
}

export function blackpoolFlexitySpec(): WorldTramSpec {
  const sections = [7.4, 5.0, 6.6, 5.0, 7.4];
  const l = lay(sections, 0.4);
  return lowFloor({
    sections, width: 2.65, height: 3.4, front: "modern",
    doors: [[2.15, 3.45], ...secDoors(l, 1.3, [1, 0.3], [1, 3.4], [3, 0.3], [3, 3.4]), [l.at(4, 4.0), l.at(4, 5.3)]],
    trucks: bogies(1.8, l.at(0, 5.0), l.mid(2), l.at(4, 2.4)),
    collector: arm(l.mid(2) + 0.6),
    colors: { skirt: "#4b2a7b", body: "#f2f2ee", band: "#4b2a7b" },
    paint: [[0.62, "skirt"], [0.85, "band"], [3.6, "body"]],
    roofBoxes: [[0.8, 6.8, 0.95, 0.36, "body"], [l.at(4, 0.6), l.at(4, 6.8), 0.95, 0.36, "body"]],
  });
}

export function sheffieldSupertramSpec(): WorldTramSpec {
  return lrv({
    sections: [12.4, 9.0, 12.4], gap: 0.5, width: 2.65, height: 3.6, front: "duewag",
    doors: [[1.0, 2.3], [7.2, 8.5], [l3(12.4, 9.0, 0.5).at(1, 3.85), l3(12.4, 9.0, 0.5).at(1, 5.15)], [l3(12.4, 9.0, 0.5).at(2, 3.9), l3(12.4, 9.0, 0.5).at(2, 5.2)], [l3(12.4, 9.0, 0.5).at(2, 10.1), l3(12.4, 9.0, 0.5).at(2, 11.4)]],
    trucks: [...bogies(1.8, 4.7, 30.1), ...jacobs(1.8, 12.65, 22.15)],
    collector: arm(l3(12.4, 9.0, 0.5).mid(1)),
    colors: { skirt: "#1f3f8f", body: "#f2f2ee", band: "#e8551e" },
    paint: [[1.0, "skirt"], [1.2, "band"], [3.9, "body"]],
  });
}

export function nottinghamIncentroSpec(): WorldTramSpec {
  const sections = [7.4, 5.2, 6.6, 5.2, 7.4];
  const l = lay(sections, 0.4);
  return lowFloor({
    sections, width: 2.4, height: 3.4, front: "modern",
    doors: [[2.15, 3.45], ...secDoors(l, 1.3, [1, 0.3], [1, 3.6], [3, 0.3], [3, 3.6]), [l.at(4, 4.0), l.at(4, 5.3)]],
    trucks: bogies(1.8, l.at(0, 5.0), l.mid(2), l.at(4, 2.4)),
    collector: arm(l.mid(2) + 0.6),
    colors: { skirt: "#1d1f22", body: "#c9ccce", band: "#2b8a3e" },
    paint: [[0.62, "skirt"], [0.85, "band"], [3.6, "body"]],
    roofBoxes: [[0.8, 6.8, 0.95, 0.36, "body"], [l.at(4, 0.6), l.at(4, 6.8), 0.95, 0.36, "body"]],
  });
}

// ---------------------------------------------------------------------------
// Poland, the Soviet Union and its successors, Romania, Croatia, Turkey

export function konstal105nSpec(): WorldTramSpec {
  return classic({
    sections: [13.5], width: 2.4, height: 3.1, front: "angular",
    doors: doorsAt(1.25, 0.5, 4.95, 7.3, 11.75),
    trucks: bogies(1.8, 3.35, 10.15),
    collector: diamond(4.5),
    colors: { skirt: "#c8102e", body: "#f2c300", upper: "#f2c300" },
    paint: [[0.95, "skirt"], [3.5, "body"]],
    over: { pitch: 1.4 },
  });
}

export const SWING_PARAMS: readonly ParamSpec[] = [liveryParam(["warsaw", "Warsaw"], ["krakow", "Krakow"])];

export function pesaSwingSpec(p?: ParamValues): WorldTramSpec {
  const krakow = resolveParams(SWING_PARAMS, p).livery === "krakow";
  const sections = [7.4, 5.2, 6.6, 5.2, 7.4];
  const l = lay(sections, 0.4);
  return lowFloor({
    sections, width: 2.4, height: 3.5, front: "pointed", doubleEnded: false,
    doors: [[1.85, 3.15], ...secDoors(l, 1.3, [1, 0.3], [1, 3.6], [3, 0.3], [3, 3.6]), [l.at(4, 4.3), l.at(4, 5.6)]],
    trucks: bogies(1.8, l.at(0, 4.8), l.mid(2), l.at(4, 2.6)),
    collector: arm(l.mid(2) + 0.6),
    colors: krakow ? { skirt: "#1d2f6e", body: "#f2f2ee", band: "#1d2f6e" } : { skirt: "#c8102e", body: "#f2c300", band: "#c8102e" },
    paint: [[0.62, "skirt"], [0.95, "band"], [3.6, "body"]],
    roofBoxes: [[0.8, 6.8, 0.95, 0.36, "body"], [l.at(4, 0.6), l.at(4, 6.8), 0.95, 0.36, "body"]],
  });
}

export const TRAMINO_PARAMS: readonly ParamSpec[] = [liveryParam(["poznan", "Poznan"], ["jena", "Jena"])];

export function solarisTraminoSpec(p?: ParamValues): WorldTramSpec {
  const jena = resolveParams(TRAMINO_PARAMS, p).livery === "jena";
  const sections = [7.4, 5.2, 6.6, 5.2, 7.4];
  const l = lay(sections, 0.4);
  return lowFloor({
    sections, width: 2.4, height: 3.4, front: "modern",
    doors: [[2.15, 3.45], ...secDoors(l, 1.3, [1, 0.3], [1, 3.6], [3, 0.3], [3, 3.6]), [l.at(4, 4.0), l.at(4, 5.3)]],
    trucks: bogies(1.8, l.at(0, 5.0), l.mid(2), l.at(4, 2.4)),
    collector: arm(l.mid(2) + 0.6),
    colors: jena ? { skirt: "#c8102e", body: "#f2f2ee", band: "#c8102e" } : { skirt: "#2b8a3e", body: "#f2f2ee", band: "#f2c300" },
    paint: [[0.62, "skirt"], [0.85, "band"], [3.6, "body"]],
    roofBoxes: [[0.8, 6.8, 0.95, 0.36, "body"], [l.at(4, 0.6), l.at(4, 6.8), 0.95, 0.36, "body"]],
  });
}

const SOVIET = { skirt: "#c8102e", body: "#c8102e", upper: "#efe6cf" };

export function ktm5Spec(): WorldTramSpec {
  return classic({
    sections: [15.0], width: 2.6, height: 3.05, front: "angular",
    doors: doorsAt(1.4, 0.55, 6.8, 13.05),
    trucks: bogies(1.94, 3.9, 11.1),
    collector: diamond(4.6),
    colors: SOVIET,
    paint: [[1.55, "body"], [3.5, "upper"]],
    over: { pitch: 1.55 },
  });
}

export function lm68Spec(): WorldTramSpec {
  return classic({
    sections: [15.0], width: 2.55, height: 3.2, front: "duewag",
    doors: doorsAt(1.4, 1.0, 6.8, 12.6),
    trucks: bogies(1.94, 3.95, 11.05),
    collector: diamond(4.6),
    colors: SOVIET,
    paint: [[1.55, "body"], [3.5, "upper"]],
  });
}

export function vityazMSpec(): WorldTramSpec {
  const sections = [10.0, 6.0, 10.0];
  const l = lay(sections, 0.4);
  return lowFloor({
    sections, width: 2.5, height: 3.45, front: "pointed", doubleEnded: false,
    doors: [[1.85, 3.15], [l.at(0, 7.5), l.at(0, 8.8)], ...secDoors(l, 1.3, [1, 0.25]), [l.at(1, 4.45), l.at(1, 5.75)], [l.at(2, 1.0), l.at(2, 2.3)], [l.at(2, 6.75), l.at(2, 8.05)]],
    trucks: bogies(1.8, l.at(0, 5.0), l.mid(1), l.at(2, 4.5)),
    collector: arm(l.mid(1) + 1.5),
    colors: { skirt: "#1d4f9c", body: "#f2f2ee", band: "#1d4f9c" },
    paint: [[0.62, "skirt"], [0.85, "band"], [3.6, "body"]],
    roofBoxes: [[0.8, 9.4, 0.95, 0.36, "body"], [l.at(2, 0.6), l.at(2, 9.2), 0.95, 0.36, "body"]],
  });
}

export function electronT5l64Spec(): WorldTramSpec {
  const sections = [6.6, 3.6, 4.4, 3.6, 6.6];
  const l = lay(sections, 0.4);
  return lowFloor({
    sections, width: 2.5, height: 3.5, front: "modern", doubleEnded: false,
    doors: [[2.15, 3.45], ...secDoors(l, 1.3, [1, 1.15], [3, 1.15]), [l.at(4, 3.2), l.at(4, 4.5)]],
    trucks: bogies(1.8, l.at(0, 5.0), l.mid(2), l.at(4, 1.6)),
    collector: arm(l.mid(2) + 0.4),
    colors: { skirt: "#c8102e", body: "#f2f2ee", band: "#c8102e" },
    paint: [[0.62, "skirt"], [0.85, "band"], [3.6, "body"]],
  });
}

export function bucharestV3aSpec(): WorldTramSpec {
  return classic({
    sections: [10.6, 4.8, 10.6], gap: 0.45, width: 2.4, height: 3.2, front: "angular",
    doors: [[0.55, 1.95], [6.6, 8.0], [12.3, 13.7], [17.55, 18.95], [24.5, 25.9]],
    trucks: [...bogies(1.8, 3.7, 23.0), ...jacobs(1.8, 10.82, 16.07)],
    collector: diamond(4.8),
    colors: { skirt: "#c8102e", body: "#c8102e", upper: "#f2d000" },
    paint: [[1.55, "body"], [3.5, "upper"]],
  });
}

export function koncarTmk2200Spec(): WorldTramSpec {
  const sections = [7.4, 5.2, 6.6, 5.2, 7.4];
  const l = lay(sections, 0.4);
  return lowFloor({
    sections, width: 2.3, height: 3.4, front: "pointed", doubleEnded: false, gauge: 1000,
    doors: [[1.85, 3.15], ...secDoors(l, 1.3, [1, 0.3], [1, 3.6], [3, 0.3], [3, 3.6]), [l.at(4, 4.3), l.at(4, 5.6)]],
    trucks: bogies(1.8, l.at(0, 4.8), l.mid(2), l.at(4, 2.6)),
    collector: arm(l.mid(2) + 0.6),
    colors: { skirt: "#1d4f9c", body: "#1d4f9c", band: "#f2f2ee" },
    paint: [[0.95, "skirt"], [1.05, "band"], [3.6, "body"]],
    roofBoxes: [[0.8, 6.8, 0.95, 0.36, "body"], [l.at(4, 0.6), l.at(4, 6.8), 0.95, 0.36, "body"]],
  });
}

export function durmazlarSilkwormSpec(): WorldTramSpec {
  const sections = [7.4, 5.2, 6.6, 5.2, 7.4];
  const l = lay(sections, 0.4);
  return lowFloor({
    sections, width: 2.65, height: 3.45, front: "bulb",
    doors: [[2.25, 3.55], ...secDoors(l, 1.3, [1, 0.3], [1, 3.6], [3, 0.3], [3, 3.6]), [l.at(4, 3.85), l.at(4, 5.15)]],
    trucks: bogies(1.8, l.at(0, 5.1), l.mid(2), l.at(4, 2.3)),
    collector: arm(l.mid(2) + 0.6),
    colors: { skirt: "#2b8a3e", body: "#f2f2ee", band: "#2b8a3e" },
    paint: [[0.62, "skirt"], [0.85, "band"], [3.6, "body"]],
    roofBoxes: [[0.8, 6.8, 0.95, 0.36, "body"], [l.at(4, 0.6), l.at(4, 6.8), 0.95, 0.36, "body"]],
  });
}

// ---------------------------------------------------------------------------
// the Nordic countries

const HELSINKI = { skirt: "#00754a", body: "#00754a", upper: "#f2c300", band: "#f2f2ee" };

export function helsinkiArticSpec(): WorldTramSpec {
  const sections = [9.4, 8.0, 9.4];
  const l = lay(sections, 0.4);
  return lowFloor({
    sections, width: 2.4, height: 3.6, front: "pointed", doubleEnded: false, gauge: 1000,
    doors: [[1.85, 3.15], [l.at(0, 7.4), l.at(0, 8.7)], ...secDoors(l, 1.3, [1, 0.3], [1, 6.4]), [l.at(2, 0.4), l.at(2, 1.7)], [l.at(2, 6.3), l.at(2, 7.6)]],
    trucks: bogies(1.8, l.at(0, 5.0), l.mid(1), l.at(2, 4.0)),
    collector: arm(l.mid(1) + 1.4),
    colors: HELSINKI,
    paint: [[0.95, "skirt"], [3.6, "band"]],
    over: { colors: { ...HELSINKI, doorLeaf: "#00754a" } },
    roofBoxes: [[0.8, 8.8, 0.95, 0.36, "body"], [l.at(2, 0.6), l.at(2, 8.8), 0.95, 0.36, "body"]],
  });
}

export function helsinkiValmetSpec(): WorldTramSpec {
  return classic({
    sections: [9.8, 9.8], gap: 0.45, width: 2.3, height: 3.3, front: "angular", gauge: 1000,
    doors: [[0.55, 1.85], [6.3, 7.6], [12.0, 13.3], [18.15, 19.45]],
    trucks: [...bogies(1.8, 3.5, 16.55), ...jacobs(1.8, 10.02)],
    collector: arm(4.4),
    colors: HELSINKI,
    paint: [[1.55, "body"], [3.5, "upper"]],
  });
}

export function osloSl79Spec(): WorldTramSpec {
  return classic({
    sections: [10.6, 10.6], gap: 0.45, width: 2.5, height: 3.3, front: "duewag",
    doors: [[1.0, 2.3], [6.9, 8.2], [12.9, 14.2], [19.0, 20.3]],
    trucks: [...bogies(1.8, 4.2, 17.45), ...jacobs(1.8, 10.82)],
    collector: arm(4.6),
    colors: { skirt: "#1d4f9c", body: "#1d4f9c", upper: "#efe6cf" },
    paint: [[1.55, "body"], [3.5, "upper"]],
  });
}

export function gothenburgM29Spec(): WorldTramSpec {
  return classic({
    sections: [15.0], width: 2.65, height: 3.3, front: "duewag",
    doors: doorsAt(1.3, 1.0, 6.9, 12.7),
    trucks: bogies(1.8, 3.95, 11.05),
    collector: arm(4.6),
    colors: { skirt: "#1d5fae", body: "#1d5fae", upper: "#f2f2ee" },
    paint: [[1.55, "body"], [3.5, "upper"]],
  });
}

// ---------------------------------------------------------------------------
// historic and later European

export function istanbulNostalgicSpec(): WorldTramSpec {
  return vintage({
    sections: [8.8], width: 2.2, height: 3.3,
    doors: doorsAt(0.8, 0.75, 7.25),
    trucks: truck(2.8, 4.4),
    collector: pole(3.2, 4.6),
    colors: { body: "#a8202a", upper: "#efe2c2" },
    paint: [[1.5, "body"], [3.5, "upper"]],
  });
}

export function triesteOpicinaSpec(): WorldTramSpec {
  return vintage({
    sections: [11.0], width: 2.2, height: 3.3, gauge: 1000,
    doors: doorsAt(0.8, 0.75, 9.45),
    trucks: bogies(1.6, 3.0, 8.0),
    collector: diamond(5.5, 1.05),
    colors: { body: "#1d4f9c", upper: "#efe6cf" },
    paint: [[1.5, "body"], [3.5, "upper"]],
    over: { extra: pusherPlate(10.82) },
  });
}

export function budapestGanzUvSpec(): WorldTramSpec {
  return classic({
    sections: [14.4], width: 2.3, height: 3.15, front: "duewag",
    doors: doorsAt(1.2, 1.0, 6.6, 12.2),
    trucks: bogies(1.9, 3.9, 10.5),
    collector: diamond(4.6),
    colors: { skirt: "#f2c200", body: "#f2c200", upper: "#f2c200" },
    paint: [[3.5, "body"]],
  });
}

export const SKODA_16T_PARAMS: readonly ParamSpec[] = [liveryParam(["modern", "Modern"], ["original", "Original"])];

/**
 * The 16T's sections (metres) between 0.7 m joints: 30.25 m over the bodies (Skoda's published length).
 * Not the 14T's: short end sections on the bogies and long suspended sections 2 and 4 carry more low
 * floor (65 %), measured on the side-on photo of 3011 (Szewska, 74 px/m) and the left side of 3001.
 */
const SKODA_16T_SECTIONS = [6.15, 5.75, 3.65, 5.75, 6.15];

/** The 16T's ends: the 14T's Porsche Design face (SKODA_14T_REAR), its cab carried back to the first door at 1.62 m. */
const SKODA_16T_NOSE: EndShape = { ...SKODA_14T_REAR, plan: [...SKODA_14T_REAR.plan, [1.62, 1]] };

/**
 * Wroclaw's two liveries (a shape parameter: their paint layouts differ). `modern`, the SAATZ rebuild
 * of 2021-2022 (3009, 3014): all blue, a black window band under a white cant line, the face black from
 * the bumper to the roof cap over a white line that rises back across the cab side. `original` (2006-):
 * blue to over the window heads, a white stripe at the floor, silver above; the face silver with a blue
 * bumper and a blue band under the screen, the cab side silver forward of a blue swoosh (3001, 3002).
 */
const SKODA_16T_LIVERIES: Record<string, {
  colors: Record<string, string>; paint: WorldTramSpec["paint"]; cab: WorldTramSpec["paint"]; fields: NonNullable<WorldTramSpec["sideFields"]>;
}> = {
  modern: {
    colors: {
      skirt: "#1f5fc4", body: "#1f5fc4", band: "#15171a", line: "#eef0f0", face: "#15171a", roof: "#1f5fc4",
      lamp: "#15171a", doorLeaf: "#1b1d20", digits: "#f0c43a", arms: "#c8202f", equip: "#5d6166", bellows: "#b4b7ba",
    },
    paint: [[1.33, "skirt"], [2.74, "band"], [2.8, "line"], [3.6, "body"]],
    cab: [[0.62, "skirt"], [0.7, "line"], [3.08, "face"], [3.6, "body"]],
    fields: [
      // the blue under the end sections' higher windows (sill 1.62)
      { u: [1.62, 6.15], y: [1.33, 1.62], mat: "skirt" },
      { u: [24.1, 28.63], y: [1.33, 1.62], mat: "skirt" },
      // the blue wedge behind the white line rising from the bumper's corner to the cab window's foot
      { u: [0.35, 1.75], uTop: [1.45, 1.75], y: [0.7, 1.42], mat: "skirt", taper: true, taperLean: true },
      { u: [0.23, 0.35], uTop: [1.33, 1.45], y: [0.7, 1.42], mat: "line", taper: true, taperLean: true },
      { u: [28.5, 29.9], uTop: [28.5, 28.8], y: [0.7, 1.42], mat: "skirt", taper: true, taperLean: true },
      { u: [29.9, 30.02], uTop: [28.8, 28.92], y: [0.7, 1.42], mat: "line", taper: true, taperLean: true },
    ],
  },
  original: {
    colors: {
      skirt: "#2b6fc6", body: "#2b6fc6", white: "#f1f2ef", top: "#b9bcbf", face: "#c3c6c9", roof: "#b2b5b8",
      lamp: "#c3c6c9", doorLeaf: "#a9acaf", digits: "#e7c02c", arms: "#c8202f", led: "#b6e05a", equip: "#8c9094", bellows: "#3e4145",
    },
    paint: [[0.68, "skirt"], [0.91, "white"], [2.91, "body"], [3.6, "top"]],
    cab: [[0.62, "skirt"], [1.44, "face"], [1.56, "skirt"], [3.6, "face"]],
    fields: [
      // the swoosh: blue behind a line from under the screen's corner down to the bumper behind the corner
      { u: [1.5, 1.75], uTop: [0.55, 1.75], y: [0.62, 1.56], mat: "skirt", taper: true, taperLean: true },
      { u: [28.5, 28.75], uTop: [28.5, 29.7], y: [0.62, 1.56], mat: "skirt", taper: true, taperLean: true },
    ],
  },
};

/**
 * The Skoda 16T "Elektra" for Wroclaw (17 cars, 3001-3017, 2006-2007; Skoda's reference sheet, Polish and
 * Czech Wikipedia): the 14T's Porsche Design ends on its own, shorter body. One-way, six doors on the
 * right only - a single door behind the cab and before the rear end, two double doors in each suspended
 * section (2 and 4) - three rigid bogies under sections 1, 3 and 5, one single arm over section 1.
 */
export function skoda16tSpec(p?: ParamValues): WorldTramSpec {
  const v = SKODA_16T_LIVERIES[resolveParams(SKODA_16T_PARAMS, p).livery!]!;
  const modern = v === SKODA_16T_LIVERIES.modern;
  const l = lay(SKODA_16T_SECTIONS, 0.7);
  return lowFloor({
    sections: SKODA_16T_SECTIONS, gap: 0.7, width: 2.46, height: 3.4, front: "bulb", doubleEnded: false,
    // the single doors 1.72-2.52 m from either end (measured 1.68-2.5, kept clear of the cab's taper), the double doors 0.5 m in from the ends of sections 2 and 4
    doors: [
      [1.72, 2.52], ...secDoors(l, 1.3, [1, 0.5], [1, 3.95], [3, 0.5], [3, 3.95]), [l.at(4, 3.63), l.at(4, 4.43)],
    ],
    // the bogies under sections 1 and 5 4.35 m from the ends (the photo's wheels), the trailing one mid-section 3
    trucks: bogies(1.8, 4.35, l.mid(2), l.at(4, 6.15 - 4.35)),
    // the single arm over section 1, its foot 3.2 m behind the nose
    collector: arm(3.6),
    pitch: 1.42,
    colors: v.colors,
    paint: v.paint,
    roofBoxes: [
      [0.9, 2.4, 0.55, 0.3, "equip", 0.35], [4.4, 5.9, 0.62, 0.24, "equip", 0.2],
      [l.at(1, 0.5), l.at(1, 3.2), 0.6, 0.24, "equip", 0.2], [l.at(2, 0.4), l.at(2, 3.2), 0.6, 0.26, "equip", 0.2],
      [l.at(3, 2.5), l.at(3, 5.2), 0.6, 0.24, "equip", 0.2], [l.at(4, 0.3), l.at(4, 2.6), 0.62, 0.24, "equip", 0.2],
    ],
    over: {
      skirted: true, doorTop: 2.66,
      // the end sections' windows over the raised floor on the bogies; the low sections' (2-4) 0.28 m lower
      windows: [1.62, 2.72], lowSills: [[l.at(1, 0), l.at(3, 5.75), 1.33, 2.48]],
      sectionPitch: [1.42, 1.62, 1.5, 1.62, 1.42],
      // the blank panel opposite the single doors on the left, the end sections' two panes clear of it
      paneBreaks: [[1.55, 2.75], [27.5, 28.7]],
      sideFields: v.fields,
      // the screen from 1.58 m (the lamp panel under it) to the display under the roof cap (3001's side, 3014 head-on)
      frontShape: SKODA_16T_NOSE, rearShape: SKODA_16T_NOSE, screen: [1.58, 2.94], sign: 0.3,
      cabPaint: v.cab,
      nose: modern
        ? {
          // the rebuild's two lamps in a black housing at each corner, the white line over the blue bumper
          heads: [[1.2, 0.8, 0.07], [1.02, 0.8, 0.07]], tails: [[0.88, 0.8, 0.04]], housing: "lamp",
          bumper: [0.62, 0.7, "line", 0.03],
          wipers: [0.2], wiperLength: 1.05, mirrors: "arm", mirrorY: 2.6,
          route: "33", number: ["3009", 0.38, 0.98, 0.13, "digits"], badges: [[1.4, 0.38, 0.075, "arms"]],
        }
        : {
          // three lamps stacked in the silver at each corner, the Skoda badge and Wroclaw's arms in the middle
          heads: [[1.28, 0.82, 0.055], [1.14, 0.82, 0.055]], tails: [[1.0, 0.82, 0.05]], housing: "lamp",
          bumper: [0.6, 0.66, "face", 0.03], pillars: [1.0], pillarPaint: "face",
          wipers: [0.2], wiperLength: 1.05, mirrors: "arm", mirrorY: 2.6,
          route: "7", ledPaint: "led", number: ["3002", 0.5, 0.42, 0.13, "digits"],
          badges: [[1.3, 0, 0.055, "skirt"], [1.1, 0, 0.07, "arms"]],
        },
    },
  });
}

/** The Eurotram's bubble: a round low nose, the glass dome sweeping back and in to the roof. */
const EUROTRAM_NOSE: EndShape = {
  plan: [[0, 0.46], [0.25, 0.7], [0.6, 0.87], [1.1, 0.97], [1.6, 1]],
  upper: [[0, 0.28], [0.5, 0.56], [1.1, 0.8], [1.7, 0.95], [2.3, 1]],
  top: [[0, 0.0], [0.3, 0.3], [0.7, 0.6], [1.2, 0.84], [1.7, 0.96], [2.2, 1]],
  apron: [[0, 0.55], [0.3, -1]],
};

export function strasbourgEurotramSpec(): WorldTramSpec {
  const sections = [6.0, 3.9, 5.2, 3.9, 5.2, 3.9, 6.0];
  const l = lay(sections, 0.4);
  return lowFloor({
    sections, width: 2.4, height: 3.4, front: "bulb",
    doors: [...[1, 3, 5].flatMap((i) => secDoors(l, 1.3, [i, 1.3]))],
    trucks: bogies(1.8, l.at(0, 3.6), l.mid(2), l.mid(4), l.at(6, 2.4)),
    collector: arm(l.mid(3)),
    // CTS: a dark green skirt, a white band, the champagne-silver body (the photographed 1003)
    colors: { skirt: "#1f5a4c", body: "#bdb7ad", band: "#f2f2ee" },
    paint: [[0.55, "skirt"], [0.85, "band"], [3.6, "body"]],
    over: {
      // the bay windows: glazing almost to the floor
      windows: [0.9, 3.0], pitch: 2.0,
      // the glass bubble: the screen from the green lamp panel up into the roof, a white rim round the nose
      frontShape: EUROTRAM_NOSE, screen: [1.32, 3.14], sign: 0.14,
      cabPaint: [[0.55, "skirt"], [0.9, "band"], [1.32, "skirt"], [3.6, "body"]],
      nose: {
        heads: [[1.12, 0.62, 0.055]], tails: [[1.12, 0.44, 0.03]],
        wipers: [0.25], wiperLength: 0.9, mirrors: "camera", mirrorY: 2.5,
        route: "A", number: ["1003", 0, 0.8, 0.1, "skirt"], badges: [[1.12, 0, 0.05, "band"]], indicators: [[1.12, 0.32]],
        bumper: [0.72, 0.88, "band", 0.05],
      },
    },
  });
}

export const MONTPELLIER_PARAMS: readonly ParamSpec[] = [liveryParam(["line1", "Swallows"], ["line2", "Flowers"])];

export function montpellierCitadisSpec(p?: ParamValues): WorldTramSpec {
  const flowers = resolveParams(MONTPELLIER_PARAMS, p).livery === "line2";
  const sections = [7.6, 4.6, 6.6, 4.6, 7.6];
  const l = lay(sections, 0.4);
  return lowFloor({
    sections, width: 2.65, height: 3.3, front: "modern",
    doors: [[2.15, 3.45], ...secDoors(l, 1.3, [1, 1.65], [3, 1.65]), [l.at(4, 4.2), l.at(4, 5.5)]],
    trucks: bogies(1.8, l.at(0, 5.0), l.mid(2), l.at(4, 2.6)),
    collector: arm(l.mid(2) + 0.6),
    colors: flowers ? { skirt: "#f2f2ee", body: "#f2f2ee", band: "#e8551e" } : { skirt: "#1d4f9c", body: "#1d4f9c", band: "#f2f2ee" },
    paint: [[0.85, "skirt"], [0.98, "band"], [3.6, "body"]],
    roofBoxes: [[0.8, 7.0, 0.95, 0.36, "body"], [l.at(4, 0.6), l.at(4, 7.0), 0.95, 0.36, "body"]],
  });
}

export function gmundenVarioSpec(): WorldTramSpec {
  const sections = [11.2, 8.6, 11.2];
  const l = lay(sections, 0.45);
  return lowFloor({
    sections, gap: 0.45, width: 2.4, height: 3.4, front: "flat", gauge: 1000,
    doors: [[0.75, 2.05], [l.at(0, 7.6), l.at(0, 8.9)], ...secDoors(l, 1.3, [1, 0.4], [1, 6.9]), [l.at(2, 2.3), l.at(2, 3.6)], [l.at(2, 9.15), l.at(2, 10.45)]],
    trucks: bogies(1.8, l.at(0, 4.8), l.mid(1), l.at(2, 6.4)),
    collector: arm(l.mid(1) + 2.0),
    colors: { skirt: "#c8102e", body: "#f2f2ee", band: "#c8102e" },
    paint: [[0.62, "skirt"], [0.85, "band"], [3.6, "body"]],
  });
}

/**
 * The K2's round front (TATRA_K_NOSE) with the face carried up upright over the screen to the
 * route display (2.68-2.87 m, 1.05 m wide in 289's face), the dome rounding back to the roof only above it.
 */
const K2YU_NOSE: EndShape = { ...TATRA_K_NOSE, top: [[0, 0.9], [0.1, 0.96], [0.3, 1]] };

/**
 * The Tatra K2YU (assets/sarajevo-k2yu/): the K2 built for Sarajevo, 1973-1983 (GRAS 201-290), the
 * K2's body on the K2's round T3 front. Sarajevo's GRAS livery as photographed on 231 and 289
 * (2005-2011): yellow, a blue belt under the window sills that dips into a vee under the screen,
 * a blue bumper, a yellow dome over the cab with the route display set in it, a grey roof; the
 * K2's ribbed lower panels kept. Three four-leaf doors on the right (the windows on the left are
 * wide opposite them); the pantograph on the front section (the first deliveries had it on the rear).
 */
export function tatraK2yuSpec(): WorldTramSpec {
  // the ribs of the lower panels: a darker line every 9 cm from under the belt to over the skirt
  const ribs = Array.from({ length: 9 }, (_, i) => ({ u: [0, 20.4] as const, y: [0.6 + i * 0.09, 0.625 + i * 0.09] as const, mat: "rib" }));
  return classic({
    sections: [9.95, 9.95], gap: 0.5, width: 2.5, height: 3.05,
    // the right side as measured on 289 (a projective fit between the cab, the joint and the
    // rear end): a door behind the cab, one a window short of the joint either side of it; the
    // first door and the front bogie each 5 cm apart from the fit, to keep the door clear of the
    // bogie's wheels (checkSpec)
    doors: [[1.0, 2.28], [6.42, 7.84], [12.5, 13.9]],
    trucks: [...bogies(1.9, 3.75, 16.7), ...jacobs(1.9, 10.2)],
    collector: diamond(3.5),
    colors: { skirt: "#efc21a", body: "#efc21a", stripe: "#1f47a6", rib: "#d8a90f", roof: "#a3a6a5", numeral: "#3a3324" },
    paint: [[1.42, "body"], [1.55, "stripe"], [3.5, "body"]],
    over: {
      floor: 0.37, windows: [1.62, 2.63], doorSill: 0.4, doorTop: 2.6, doorPaint: "body",
      // each leaf's long upper and lower light
      doorLeafLights: [[0.74, 1.58], [1.7, 2.5]],
      paneSpans: {
        // the right: three panes between the doors, one before and one after the joint, three behind the last door
        right: [[2.48, 3.68], [3.8, 5.0], [5.12, 6.28], [7.98, 9.34], [11.08, 12.36], [14.04, 15.8], [15.92, 17.7], [17.82, 19.62]],
        // the left (the 2005 side photograph): six panes a section, the fifth and the eighth wide opposite the doors
        left: [[1.34, 2.4], [2.52, 3.6], [3.72, 4.82], [4.94, 6.1], [6.22, 7.86], [7.98, 9.32], [11.08, 12.28], [12.4, 13.98], [14.1, 15.38], [15.5, 16.78], [16.9, 18.2], [18.32, 19.62]],
      },
      sideFields: ribs,
      frontShape: K2YU_NOSE, rearShape: TATRA_K_NOSE, screen: [1.66, 2.6], sign: 0, cabRoofPaint: "body",
      // the blue belt across the face under the screen, the bumper below it
      cabPaint: [[1.42, "body"], [1.55, "stripe"], [3.5, "body"]],
      nose: {
        heads: [[0.95, 0.74, 0.11]], tails: [[1.0, 0.9, 0.05]], tailsRearOnly: true, housing: "body",
        // the screen round the corners (a post each side), the route display set in the dome over it
        pillars: [0.8], pillarPaint: "rubber",
        panes: [{ y: [2.68, 2.87], z: [-0.52, 0.52], mat: "display" }],
        screenBand: true, noGasket: true, display: 0, route: "3", panesCabOnly: true,
        wipers: [0.45, -0.55], wiperLength: 0.7, mirrors: "arm", mirrorY: 2.0,
        bumper: [0.52, 0.68, "stripe", 0.07],
        number: ["289", 0, 1.08, 0.11, "numeral"], indicators: [[1.33, 1.1]],
        // the vee: the belt's upper edge dips to a point under the middle of the screen
        faceFields: [
          { mat: "body", lo: [[0, 1.35], [0.08, 1.39], [0.18, 1.43], [0.32, 1.485], [0.46, 1.53], [0.6, 1.551]], hi: [[0, 1.552], [0.6, 1.552]] },
          { mat: "stripe", lo: [[0, 1.31], [0.2, 1.42]], hi: [[0, 1.345], [0.08, 1.385], [0.18, 1.425], [0.2, 1.425]] },
        ],
      },
    },
  });
}

export function turin2800Spec(): WorldTramSpec {
  return classic({
    sections: [10.0, 10.0], gap: 0.45, width: 2.3, height: 3.3, front: "duewag",
    doors: [[1.0, 2.3], [6.3, 7.6], [12.9, 14.2], [18.1, 19.4]],
    trucks: [...bogies(1.8, 4.3, 16.15), ...jacobs(1.8, 10.22)],
    collector: diamond(4.0),
    colors: { skirt: "#ee8a1d", body: "#ee8a1d", upper: "#ee8a1d" },
    paint: [[3.5, "body"]],
  });
}

// ---------------------------------------------------------------------------
// the build functions, exported under their own names: the JS model imports a
// design's builders by name from this module (jsModel.ts)

export function tatraT1(p?: ParamValues): MeshBuilder { return worldTram(tatraT1Spec(p)); }
export function tatraT1Lod(p?: ParamValues): MeshBuilder { return lod(tatraT1Spec(p)); }
export function tatraT2(): MeshBuilder { return worldTram(tatraT2Spec()); }
/**
 * The T2 from afar: its ends on fewer stations (the same outline), so the distant budget keeps
 * the cream window band and skirt over the red.
 */
export function tatraT2Lod(): MeshBuilder {
  return lod({
    ...tatraT2Spec(),
    frontShape: { plan: [[0, 0.6], [0.35, 0.9], [1.2, 1]], top: [[0, 0.03], [0.3, 0.75], [0.85, 1]] },
    rearShape: { plan: [[0, 0.72], [0.45, 1]], top: [[0, 0.03], [0.25, 0.75], [0.8, 1]] },
  });
}
export function tatraT4(p?: ParamValues): MeshBuilder { return worldTram(tatraT4Spec(p)); }
export function tatraT4Lod(p?: ParamValues): MeshBuilder { return lod(tatraT4Spec(p)); }
export function tatraK2(p?: ParamValues): MeshBuilder { return worldTram(tatraK2Spec(p)); }
export function tatraK2Lod(p?: ParamValues): MeshBuilder { return lod(tatraK2Spec(p)); }
export function tatraT5c5(): MeshBuilder { return worldTram(tatraT5c5Spec()); }
export function tatraT5c5Lod(): MeshBuilder { return lod(tatraT5c5Spec()); }
export function skoda14t(p?: ParamValues): MeshBuilder { return worldTram(skoda14tSpec(p)); }
export function skoda14tLod(p?: ParamValues): MeshBuilder { return lod(skoda14tSpec(p)); }
export function skoda15t(p?: ParamValues): MeshBuilder { return worldTram(skoda15tSpec(p)); }
export function skoda15tLod(p?: ParamValues): MeshBuilder { return lod(skoda15tSpec(p)); }
export function skoda13t(p?: ParamValues): MeshBuilder { return worldTram(skoda13tSpec(p)); }
export function skoda13tLod(p?: ParamValues): MeshBuilder { return lod(skoda13tSpec(p)); }
export function skoda29t(): MeshBuilder { return worldTram(skoda29tSpec()); }
export function skoda29tLod(): MeshBuilder { return lod(skoda29tSpec()); }
export function skoda10t(p?: ParamValues): MeshBuilder { return worldTram(skoda10tSpec(p)); }
export function skoda10tLod(p?: ParamValues): MeshBuilder { return lod(skoda10tSpec(p)); }
export function varioLf(): MeshBuilder { return worldTram(varioLfSpec()); }
export function varioLfLod(): MeshBuilder { return lod(varioLfSpec()); }
export function ganzCsmg(): MeshBuilder { return worldTram(ganzCsmgSpec()); }
export function ganzCsmgLod(): MeshBuilder { return lod(ganzCsmgSpec()); }
export function siemensCombino(p?: ParamValues): MeshBuilder { return worldTram(siemensCombinoSpec(p)); }
export function siemensCombinoLod(p?: ParamValues): MeshBuilder { return lod(siemensCombinoSpec(p)); }
export function combinoSupra(): MeshBuilder { return worldTram(combinoSupraSpec()); }
export function combinoSupraLod(): MeshBuilder { return lod(combinoSupraSpec()); }
export function siemensAvenio(p?: ParamValues): MeshBuilder { return worldTram(siemensAvenioSpec(p)); }
export function siemensAvenioLod(p?: ParamValues): MeshBuilder { return lod(siemensAvenioSpec(p)); }
export function viennaUlf(p?: ParamValues): MeshBuilder { return worldTram(viennaUlfSpec(p)); }
export function viennaUlfLod(p?: ParamValues): MeshBuilder { return lod(viennaUlfSpec(p)); }
export function viennaE1(p?: ParamValues): MeshBuilder { return worldTram(viennaE1Spec(p)); }
export function viennaE1Lod(p?: ParamValues): MeshBuilder { return lod(viennaE1Spec(p)); }
export function viennaFlexity(): MeshBuilder { return worldTram(viennaFlexitySpec()); }
export function viennaFlexityLod(): MeshBuilder { return lod(viennaFlexitySpec()); }
export function duewagGt8(p?: ParamValues): MeshBuilder { return worldTram(duewagGt8Spec(p)); }
export function duewagGt8Lod(p?: ParamValues): MeshBuilder { return lod(duewagGt8Spec(p)); }
export function duewagU2(p?: ParamValues): MeshBuilder { return worldTram(duewagU2Spec(p)); }
export function duewagU2Lod(p?: ParamValues): MeshBuilder { return lod(duewagU2Spec(p)); }
export function duewagB80(): MeshBuilder { return worldTram(duewagB80Spec()); }
export function duewagB80Lod(): MeshBuilder { return lod(duewagB80Spec()); }
export function gothaT262(p?: ParamValues): MeshBuilder { return worldTram(gothaT262Spec(p)); }
export function gothaT262Lod(p?: ParamValues): MeshBuilder { return lod(gothaT262Spec(p)); }
export function berlinFlexity(p?: ParamValues): MeshBuilder { return worldTram(berlinFlexitySpec(p)); }
export function berlinFlexityLod(p?: ParamValues): MeshBuilder { return lod(berlinFlexitySpec(p)); }
export function stadlerVariobahn(p?: ParamValues): MeshBuilder { return worldTram(stadlerVariobahnSpec(p)); }
export function stadlerVariobahnLod(p?: ParamValues): MeshBuilder { return lod(stadlerVariobahnSpec(p)); }
export function stadlerTango(p?: ParamValues): MeshBuilder { return worldTram(stadlerTangoSpec(p)); }
export function stadlerTangoLod(p?: ParamValues): MeshBuilder { return lod(stadlerTangoSpec(p)); }
export function zurichCobra(): MeshBuilder { return worldTram(zurichCobraSpec()); }
export function zurichCobraLod(): MeshBuilder { return lod(zurichCobraSpec()); }
export function zurichTram2000(): MeshBuilder { return worldTram(zurichTram2000Spec()); }
export function zurichTram2000Lod(): MeshBuilder { return lod(zurichTram2000Spec()); }
export function swissStandardTram(): MeshBuilder { return worldTram(swissStandardTramSpec()); }
export function swissStandardTramLod(): MeshBuilder { return lod(swissStandardTramSpec()); }
export function brusselsPcc(): MeshBuilder { return worldTram(brusselsPccSpec()); }
export function brusselsPccLod(): MeshBuilder { return lod(brusselsPccSpec()); }
export function amsterdam9g(): MeshBuilder { return worldTram(amsterdam9gSpec()); }
export function amsterdam9gLod(): MeshBuilder { return lod(amsterdam9gSpec()); }
export function hagueGtl8(): MeshBuilder { return worldTram(hagueGtl8Spec()); }
export function hagueGtl8Lod(): MeshBuilder { return lod(hagueGtl8Spec()); }
export function lisbonRemodelado(): MeshBuilder { return worldTram(lisbonRemodeladoSpec()); }
export function lisbonRemodeladoLod(): MeshBuilder { return lod(lisbonRemodeladoSpec()); }
export function milanVentotto(): MeshBuilder { return worldTram(milanVentottoSpec()); }
export function milanVentottoLod(): MeshBuilder { return lod(milanVentottoSpec()); }
export function florenceSirio(p?: ParamValues): MeshBuilder { return worldTram(florenceSirioSpec(p)); }
export function florenceSirioLod(p?: ParamValues): MeshBuilder { return lod(florenceSirioSpec(p)); }
export function alstomCitadis(p?: ParamValues): MeshBuilder { return worldTram(alstomCitadisSpec(p)); }
export function alstomCitadisLod(p?: ParamValues): MeshBuilder { return lod(alstomCitadisSpec(p)); }
export function citadisX05(p?: ParamValues): MeshBuilder { return worldTram(citadisX05Spec(p)); }
export function citadisX05Lod(p?: ParamValues): MeshBuilder { return lod(citadisX05Spec(p)); }
export function alstomTfs(): MeshBuilder { return worldTram(alstomTfsSpec()); }
export function alstomTfsLod(): MeshBuilder { return lod(alstomTfsSpec()); }
export function translohr(): MeshBuilder { return worldTram(translohrSpec()); }
export function translohrLod(): MeshBuilder { return lod(translohrSpec()); }
export function cafUrbos(p?: ParamValues): MeshBuilder { return worldTram(cafUrbosSpec(p)); }
export function cafUrbosLod(p?: ParamValues): MeshBuilder { return lod(cafUrbosSpec(p)); }
export function flexityOutlook(p?: ParamValues): MeshBuilder { return worldTram(flexityOutlookSpec(p)); }
export function flexityOutlookLod(p?: ParamValues): MeshBuilder { return lod(flexityOutlookSpec(p)); }
export function croydonCr4000(): MeshBuilder { return worldTram(croydonCr4000Spec()); }
export function croydonCr4000Lod(): MeshBuilder { return lod(croydonCr4000Spec()); }
export function blackpoolBalloon(): MeshBuilder { return worldTram(blackpoolBalloonSpec()); }
export function blackpoolBalloonLod(): MeshBuilder { return lod(blackpoolBalloonSpec()); }
export function blackpoolFlexity(): MeshBuilder { return worldTram(blackpoolFlexitySpec()); }
export function blackpoolFlexityLod(): MeshBuilder { return lod(blackpoolFlexitySpec()); }
export function sheffieldSupertram(): MeshBuilder { return worldTram(sheffieldSupertramSpec()); }
export function sheffieldSupertramLod(): MeshBuilder { return lod(sheffieldSupertramSpec()); }
export function nottinghamIncentro(): MeshBuilder { return worldTram(nottinghamIncentroSpec()); }
export function nottinghamIncentroLod(): MeshBuilder { return lod(nottinghamIncentroSpec()); }
export function konstal105n(): MeshBuilder { return worldTram(konstal105nSpec()); }
export function konstal105nLod(): MeshBuilder { return lod(konstal105nSpec()); }
export function pesaSwing(p?: ParamValues): MeshBuilder { return worldTram(pesaSwingSpec(p)); }
export function pesaSwingLod(p?: ParamValues): MeshBuilder { return lod(pesaSwingSpec(p)); }
export function solarisTramino(p?: ParamValues): MeshBuilder { return worldTram(solarisTraminoSpec(p)); }
export function solarisTraminoLod(p?: ParamValues): MeshBuilder { return lod(solarisTraminoSpec(p)); }
export function ktm5(): MeshBuilder { return worldTram(ktm5Spec()); }
export function ktm5Lod(): MeshBuilder { return lod(ktm5Spec()); }
export function lm68(): MeshBuilder { return worldTram(lm68Spec()); }
export function lm68Lod(): MeshBuilder { return lod(lm68Spec()); }
export function vityazM(): MeshBuilder { return worldTram(vityazMSpec()); }
export function vityazMLod(): MeshBuilder { return lod(vityazMSpec()); }
export function electronT5l64(): MeshBuilder { return worldTram(electronT5l64Spec()); }
export function electronT5l64Lod(): MeshBuilder { return lod(electronT5l64Spec()); }
export function bucharestV3a(): MeshBuilder { return worldTram(bucharestV3aSpec()); }
export function bucharestV3aLod(): MeshBuilder { return lod(bucharestV3aSpec()); }
export function koncarTmk2200(): MeshBuilder { return worldTram(koncarTmk2200Spec()); }
export function koncarTmk2200Lod(): MeshBuilder { return lod(koncarTmk2200Spec()); }
export function durmazlarSilkworm(): MeshBuilder { return worldTram(durmazlarSilkwormSpec()); }
export function durmazlarSilkwormLod(): MeshBuilder { return lod(durmazlarSilkwormSpec()); }
export function helsinkiArtic(): MeshBuilder { return worldTram(helsinkiArticSpec()); }
export function helsinkiArticLod(): MeshBuilder { return lod(helsinkiArticSpec()); }
export function helsinkiValmet(): MeshBuilder { return worldTram(helsinkiValmetSpec()); }
export function helsinkiValmetLod(): MeshBuilder { return lod(helsinkiValmetSpec()); }
export function osloSl79(): MeshBuilder { return worldTram(osloSl79Spec()); }
export function osloSl79Lod(): MeshBuilder { return lod(osloSl79Spec()); }
export function gothenburgM29(): MeshBuilder { return worldTram(gothenburgM29Spec()); }
export function gothenburgM29Lod(): MeshBuilder { return lod(gothenburgM29Spec()); }
export function istanbulNostalgic(): MeshBuilder { return worldTram(istanbulNostalgicSpec()); }
export function istanbulNostalgicLod(): MeshBuilder { return lod(istanbulNostalgicSpec()); }
export function triesteOpicina(): MeshBuilder { return worldTram(triesteOpicinaSpec()); }
export function triesteOpicinaLod(): MeshBuilder { return lod(triesteOpicinaSpec()); }
export function budapestGanzUv(): MeshBuilder { return worldTram(budapestGanzUvSpec()); }
export function budapestGanzUvLod(): MeshBuilder { return lod(budapestGanzUvSpec()); }
export function skoda16t(p?: ParamValues): MeshBuilder { return worldTram(skoda16tSpec(p)); }
export function skoda16tLod(p?: ParamValues): MeshBuilder { return lod(skoda16tSpec(p)); }
export function strasbourgEurotram(): MeshBuilder { return worldTram(strasbourgEurotramSpec()); }
export function strasbourgEurotramLod(): MeshBuilder { return lod(strasbourgEurotramSpec()); }
export function montpellierCitadis(p?: ParamValues): MeshBuilder { return worldTram(montpellierCitadisSpec(p)); }
export function montpellierCitadisLod(p?: ParamValues): MeshBuilder { return lod(montpellierCitadisSpec(p)); }
export function gmundenVario(): MeshBuilder { return worldTram(gmundenVarioSpec()); }
export function gmundenVarioLod(): MeshBuilder { return lod(gmundenVarioSpec()); }
export function tatraK2yu(): MeshBuilder { return worldTram(tatraK2yuSpec()); }
export function tatraK2yuLod(): MeshBuilder { return lod(tatraK2yuSpec()); }
export function turin2800(): MeshBuilder { return worldTram(turin2800Spec()); }
export function turin2800Lod(): MeshBuilder { return lod(turin2800Spec()); }

// ---------------------------------------------------------------------------
// the designs, in the list's order (docs/specs/2026-11-05-world-vehicle-fleet-list.md)

const T = (id: string, title: string, spec: WorldTram["spec"], build: WorldTram["build"], buildLod: WorldTram["buildLod"], game: WorldTram["game"], extra: Partial<WorldTram> = {}): WorldTram =>
  ({ id: `veh-${id}`, title, spec, build, buildLod, game, references: id, ...extra });

export const EUROPE_TRAM_SPECS: readonly WorldTram[] = [
  T("tatra-t1", "Tatra T1", tatraT1Spec, tatraT1, tatraT1Lod, g(16.6, 160, 60), { params: T1_PARAMS }),
  T("tatra-t2", "Tatra T2", tatraT2Spec, tatraT2, tatraT2Lod, g(18.1, 160, 65)),
  T("tatra-t4", "Tatra T4D", tatraT4Spec, tatraT4, tatraT4Lod, g(16.0, 176, 55, [{ params: { unit: "trailer" }, weight: 10.5, power: 0 }]), { params: T4_PARAMS }),
  T("tatra-k2", "Tatra K2", tatraK2Spec, tatraK2, tatraK2Lod, g(22.0, 160, 65), { params: K2_PARAMS, finishParams: ["livery"] }),
  T("tatra-t5c5", "Tatra T5C5", tatraT5c5Spec, tatraT5c5, tatraT5c5Lod, g(18.0, 176, 65)),
  T("skoda-14t", "Skoda 14T", skoda14tSpec, skoda14t, skoda14tLod, g(39.0, 540, 60), { params: SKODA_14T_PARAMS, finishParams: ["livery"] }),
  T("skoda-15t", "Skoda 15T ForCity", skoda15tSpec, skoda15t, skoda15tLod, g(41.0, 600, 60), { params: SKODA_15T_PARAMS, finishParams: ["livery"] }),
  T("skoda-13t", "Skoda 13T", skoda13tSpec, skoda13t, skoda13tLod, g(39.0, 540, 70), { params: SKODA_13T_PARAMS }),
  T("skoda-29t", "Skoda 29T", skoda29tSpec, skoda29t, skoda29tLod, g(47.4, 600, 65)),
  T("skoda-10t", "Skoda 10T", skoda10tSpec, skoda10t, skoda10tLod, g(28.8, 360, 70), { params: SKODA_10T_PARAMS, finishParams: ["livery"] }),
  T("vario-lf", "Vario LF", varioLfSpec, varioLf, varioLfLod, g(21.2, 360, 65)),
  T("ganz-csmg", "Ganz CSMG", ganzCsmgSpec, ganzCsmg, ganzCsmgLod, g(29.0, 260, 60)),
  T("siemens-combino", "Siemens Combino", siemensCombinoSpec, siemensCombino, siemensCombinoLod, g(32.0, 400, 70, [{ params: { length: "3" }, weight: 20.0, power: 200 }, { params: { length: "7" }, weight: 45.0, power: 600 }]), { params: COMBINO_PARAMS, finishParams: ["livery"] }),
  T("siemens-combino-supra", "Siemens Combino Supra", combinoSupraSpec, combinoSupra, combinoSupraLod, g(64.0, 800, 70)),
  T("siemens-avenio", "Siemens Avenio", siemensAvenioSpec, siemensAvenio, siemensAvenioLod, g(42.0, 560, 80), { params: AVENIO_PARAMS, finishParams: ["livery"] }),
  T("siemens-ulf", "Vienna ULF", viennaUlfSpec, viennaUlf, viennaUlfLod, g(29.0, 320, 70, [{ params: { length: "b" }, weight: 42.0, power: 480 }]), { params: ULF_PARAMS }),
  T("vienna-e1", "Vienna Type E1", viennaE1Spec, viennaE1, viennaE1Lod, g(21.0, 300, 70, [{ params: { unit: "trailer" }, weight: 10.5, power: 0 }]), { params: E1_PARAMS }),
  T("vienna-flexity", "Vienna Flexity", viennaFlexitySpec, viennaFlexity, viennaFlexityLod, g(43.0, 560, 70)),
  T("duewag-gt8", "Duewag GT8", duewagGt8Spec, duewagGt8, duewagGt8Lod, g(31.0, 300, 70), { params: GT8_PARAMS, finishParams: ["livery"] }),
  T("duewag-u2", "Duewag U2", duewagU2Spec, duewagU2, duewagU2Lod, g(31.5, 300, 80), { params: U2_PARAMS, finishParams: ["livery"] }),
  T("duewag-b80", "Stadtbahnwagen B", duewagB80Spec, duewagB80, duewagB80Lod, g(39.0, 470, 100)),
  T("gotha-t2-62", "Gothawagen T2-62", gothaT262Spec, gothaT262, gothaT262Lod, g(12.5, 120, 55, [{ params: { unit: "trailer" }, weight: 8.0, power: 0 }]), { params: GOTHA_PARAMS }),
  T("berlin-flexity", "Berlin Flexity", berlinFlexitySpec, berlinFlexity, berlinFlexityLod, g(39.0, 360, 70, [{ params: { length: "long" }, weight: 50.0, power: 480 }]), { params: BERLIN_FLEXITY_PARAMS }),
  T("stadler-variobahn", "Stadler Variobahn", stadlerVariobahnSpec, stadlerVariobahn, stadlerVariobahnLod, g(39.0, 480, 70), { params: VARIOBAHN_PARAMS, finishParams: ["livery"] }),
  T("stadler-tango", "Stadler Tango", stadlerTangoSpec, stadlerTango, stadlerTangoLod, g(60.0, 1000, 70), { params: TANGO_PARAMS, finishParams: ["livery"] }),
  T("zurich-cobra", "Zurich Cobra Be 5/6", zurichCobraSpec, zurichCobra, zurichCobraLod, g(39.0, 600, 65)),
  T("zurich-tram-2000", "Zurich Tram 2000", zurichTram2000Spec, zurichTram2000, zurichTram2000Lod, g(26.0, 300, 65)),
  T("swiss-standard-tram", "Swiss Standard Tram", swissStandardTramSpec, swissStandardTram, swissStandardTramLod, g(17.0, 240, 50)),
  T("brussels-pcc", "Brussels PCC 7900", brusselsPccSpec, brusselsPcc, brusselsPccLod, g(29.0, 300, 65)),
  T("amsterdam-9g", "Amsterdam 9G", amsterdam9gSpec, amsterdam9g, amsterdam9gLod, g(21.0, 200, 60)),
  T("hague-gtl8", "HTM GTL8", hagueGtl8Spec, hagueGtl8, hagueGtl8Lod, g(31.5, 300, 70)),
  T("lisbon-remodelado", "Lisbon Remodelado", lisbonRemodeladoSpec, lisbonRemodelado, lisbonRemodeladoLod, g(10.5, 70, 50)),
  T("milan-ventotto", "Milan Ventotto", milanVentottoSpec, milanVentotto, milanVentottoLod, g(16.5, 160, 50)),
  T("florence-sirio", "AnsaldoBreda Sirio", florenceSirioSpec, florenceSirio, florenceSirioLod, g(40.0, 520, 70), { params: SIRIO_PARAMS, finishParams: ["livery"] }),
  T("alstom-citadis", "Alstom Citadis 402", alstomCitadisSpec, alstomCitadis, alstomCitadisLod, g(56.0, 720, 70), { params: CITADIS_PARAMS }),
  T("alstom-citadis-x05", "Alstom Citadis X05", citadisX05Spec, citadisX05, citadisX05Lod, g(44.0, 540, 70), { params: CITADIS_X05_PARAMS, finishParams: ["livery"] }),
  T("alstom-tfs", "Alstom TFS", alstomTfsSpec, alstomTfs, alstomTfsLod, g(44.0, 550, 70)),
  T("translohr", "Translohr STE3", translohrSpec, translohr, translohrLod, g(23.0, 250, 70)),
  T("caf-urbos", "CAF Urbos 3", cafUrbosSpec, cafUrbos, cafUrbosLod, g(56.0, 720, 70), { params: URBOS_PARAMS }),
  T("flexity-outlook", "Bombardier Flexity Outlook", flexityOutlookSpec, flexityOutlook, flexityOutlookLod, g(40.0, 480, 70), { params: FLEXITY_OUTLOOK_PARAMS, finishParams: ["livery"] }),
  T("croydon-cr4000", "Croydon CR4000", croydonCr4000Spec, croydonCr4000, croydonCr4000Lod, g(36.3, 480, 80)),
  T("blackpool-balloon", "Blackpool Balloon", blackpoolBalloonSpec, blackpoolBalloon, blackpoolBalloonLod, g(19.0, 160, 55)),
  T("blackpool-flexity", "Blackpool Flexity 2", blackpoolFlexitySpec, blackpoolFlexity, blackpoolFlexityLod, g(40.9, 480, 70)),
  T("sheffield-supertram", "Sheffield Supertram", sheffieldSupertramSpec, sheffieldSupertram, sheffieldSupertramLod, g(46.5, 554, 80)),
  T("nottingham-incentro", "Nottingham Incentro", nottinghamIncentroSpec, nottinghamIncentro, nottinghamIncentroLod, g(36.7, 480, 80)),
  T("konstal-105n", "Konstal 105N", konstal105nSpec, konstal105n, konstal105nLod, g(16.5, 166, 70)),
  T("pesa-swing", "Pesa Swing", pesaSwingSpec, pesaSwing, pesaSwingLod, g(41.0, 400, 70), { params: SWING_PARAMS, finishParams: ["livery"] }),
  T("solaris-tramino", "Solaris Tramino", solarisTraminoSpec, solarisTramino, solarisTraminoLod, g(41.0, 480, 70), { params: TRAMINO_PARAMS, finishParams: ["livery"] }),
  T("ktm-5", "KTM-5", ktm5Spec, ktm5, ktm5Lod, g(20.0, 180, 75)),
  T("lm-68", "LM-68", lm68Spec, lm68, lm68Lod, g(19.0, 180, 65)),
  T("vityaz-m", "71-931M Vityaz-M", vityazMSpec, vityazM, vityazMLod, g(37.0, 576, 75)),
  T("electron-t5l64", "Electron T5L64", electronT5l64Spec, electronT5l64, electronT5l64Lod, g(30.0, 360, 65)),
  T("bucharest-v3a", "Bucharest V3A", bucharestV3aSpec, bucharestV3a, bucharestV3aLod, g(30.0, 250, 60)),
  T("koncar-tmk2200", "Koncar TMK 2200", koncarTmk2200Spec, koncarTmk2200, koncarTmk2200Lod, g(42.0, 520, 70)),
  T("durmazlar-silkworm", "Durmazlar Silkworm", durmazlarSilkwormSpec, durmazlarSilkworm, durmazlarSilkwormLod, g(40.0, 520, 70)),
  T("helsinki-artic", "Transtech Artic", helsinkiArticSpec, helsinkiArtic, helsinkiArticLod, g(41.0, 520, 80)),
  T("helsinki-valmet", "Valmet Nr I", helsinkiValmetSpec, helsinkiValmet, helsinkiValmetLod, g(25.0, 260, 60)),
  T("oslo-sl79", "Oslo SL79", osloSl79Spec, osloSl79, osloSl79Lod, g(29.0, 300, 70)),
  T("gothenburg-m29", "Gothenburg M29", gothenburgM29Spec, gothenburgM29, gothenburgM29Lod, g(20.0, 200, 60)),
  T("istanbul-nostalgic", "Istanbul Nostalgic Tram", istanbulNostalgicSpec, istanbulNostalgic, istanbulNostalgicLod, g(10.0, 60, 30)),
  T("trieste-opicina", "Trieste Opicina Tram", triesteOpicinaSpec, triesteOpicina, triesteOpicinaLod, g(16.0, 160, 40)),
  T("budapest-ganz-uv", "Ganz UV", budapestGanzUvSpec, budapestGanzUv, budapestGanzUvLod, g(18.0, 200, 55)),
  T("wroclaw-skoda-16t", "Skoda 16T", skoda16tSpec, skoda16t, skoda16tLod, g(37.4, 380, 70), { params: SKODA_16T_PARAMS }),
  T("strasbourg-eurotram", "Strasbourg Eurotram", strasbourgEurotramSpec, strasbourgEurotram, strasbourgEurotramLod, g(40.0, 600, 70)),
  T("montpellier-citadis", "Montpellier Citadis 302", montpellierCitadisSpec, montpellierCitadis, montpellierCitadisLod, g(40.0, 520, 70), { params: MONTPELLIER_PARAMS, finishParams: ["livery"] }),
  T("gmunden-vario", "Gmunden Traunseetram", gmundenVarioSpec, gmundenVario, gmundenVarioLod, g(42.0, 480, 70)),
  T("sarajevo-k2yu", "Tatra K2YU", tatraK2yuSpec, tatraK2yu, tatraK2yuLod, g(21.9, 160, 60)),
  T("turin-2800", "Turin Series 2800", turin2800Spec, turin2800, turin2800Lod, g(25.0, 200, 60)),
];

export const EUROPE_TRAMS = EUROPE_TRAM_SPECS.map(tramDesign);

void lrv; void vintage; void doubleDeck; void portals; void guided; void pole;
