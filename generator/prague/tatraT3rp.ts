// The Tatra T3R.P and T3R.PLF (docs/models/prague-fleet.md): Prague's most numerous
// tram, the Tatra T3 rebuilt by CKD / Pragoimex from 1999 with new electrics
// (TV Progress), a new front mask - one large windscreen round the corners under
// an LED destination display, two round head lamps in the red apron - and the
// T3R.PLF's low-floor middle section, whose windows either side of the middle door
// run down lower. On the world tram kit (worldTramKit.ts), modelled on the
// photographs in assets/tatra-t3r-p/ (SOURCES.md gives the measurements). The id
// and the parameter values are stored in the game's saved maps: never rename one.

import type { MeshBuilder } from "../meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "../design.ts";
import { worldTram, worldTramLod, tramLodBudget, type EndShape, type NoseDress, type WorldTramSpec } from "../worldTramKit.ts";
import { bogies, classic, diamond, g, type WorldTram } from "../worldTramShapes.ts";

export const T3RP_PARAMS: readonly ParamSpec[] = [{
  name: "variant", title: "Variant", default: "t3rp",
  values: [{ value: "t3rp", title: "T3R.P" }, { value: "t3rplf", title: "T3R.PLF" }],
}];

/**
 * The T3's round front as rebuilt: the round plan of the T3 and K2, the screen leaning
 * back a little (0.2 m from its foot to the display's head), the dome over the display
 * box, the cream skirt set back under the bumper.
 */
const T3RP_NOSE: EndShape = {
  plan: [[0, 0.52], [0.06, 0.66], [0.18, 0.8], [0.38, 0.9], [0.62, 0.96], [0.9, 1]],
  upper: [[0, 0.58], [0.08, 0.7], [0.22, 0.81], [0.42, 0.9], [0.66, 0.96], [0.9, 1]],
  top: [[0, 0.02], [0.08, 0.55], [0.2, 0.9], [0.4, 0.975], [0.75, 1]],
  apron: [[0, 0.74], [0.16, -1]],
};

/** Prague's red and cream (the photographed 8218 and 8754): the cream skirt, the red belt, cream window band and dome. */
const COLORS = { skirt: "#ece4cc", body: "#d01f26", upper: "#ece4cc", bumper: "#3a2a24", gold: "#f0b81c", bumperChrome: "#b9bcbf", postSilver: "#c9c8c2", roofBox: "#55585b" };

/** The face's dress both variants share: lamps, the screen's corner posts, wipers, mirrors, the display box. */
function dress(plf: boolean): NoseDress {
  return {
    heads: [[1.05, 0.66, 0.095]], tails: [[0.98, 0.5, 0.045], [0.98, 0.86, 0.045]], housing: "body", tailsRearOnly: true,
    pillars: [0.74], pillarPaint: "postSilver",
    wipers: [0.36, -0.34], wiperLength: 0.68, mirrors: "arm", mirrorY: 2.15,
    // the LED destination display in its black box on the dome over the screen
    panes: [{ y: [2.58, 2.78], z: [-0.64, 0.64], mat: "display" }], screenBand: true, display: 0, panesCabOnly: true,
    route: plf ? "2" : "18",
    number: plf ? ["8754", 0, 1.05, 0.15, "gold"] : ["8218", 0, 1.05, 0.15, "gold"],
    indicators: [[1.2, 1.02]],
    // T3R.P: the dark bumper strip; T3R.PLF: a chrome strip
    bumper: plf ? [0.76, 0.84, "bumperChrome", 0.06] : [0.72, 0.84, "bumper", 0.06],
    // T3R.PLF: the cream vee coming down over the red apron to the middle, above the lamps
    ...(plf ? { faceFields: [{ mat: "upper", lo: [[0, 1.16], [0.25, 1.2], [0.5, 1.29], [0.8, 1.4], [1.1, 1.48], [1.3, 1.5]], hi: [[0, 1.61], [1.3, 1.61]] }] } : {}),
  };
}

export function tatraT3rpSpec(p?: ParamValues): WorldTramSpec {
  const plf = resolveParams(T3RP_PARAMS, p).variant === "t3rplf";
  return classic({
    sections: [14.0], width: 2.5, height: 3.05,
    // the right side, measured on the Bulovka photograph: a four-leaf folding door behind
    // the cab, one behind the middle, one at the rear end
    doors: [[1.05, 2.33], [7.42, 8.72], [11.68, 12.92]],
    trucks: bogies(1.9, 3.8, 10.2),
    collector: diamond(4.0),
    colors: COLORS,
    // a thin cream skirt, the red belt to the windows' sill, cream above (8446: rail 0, skirt
    // 0.27, red 0.62-1.57, windows 1.6-2.5, the cream up to the roof's shoulder)
    paint: [[0.62, "skirt"], [1.57, "body"], [3.5, "upper"]],
    // T3R.PLF: the driver's air conditioning on the cab roof (cream over a red foot)
    roofBoxes: [
      [8.4, 12.6, 0.72, 0.28, "roofBox", 0.35], [2.3, 2.9, 0.35, 0.12, "roofBox"],
      ...(plf ? [[0.3, 1.55, 0.62, 0.32, "upper", 0.12] as const, [0.28, 1.57, 0.64, 0.1, "body"] as const] : []),
    ],
    over: {
      frontShape: T3RP_NOSE, cabRoof: "upper", doorPaint: "upper", screen: [1.66, 2.56], sign: 0, windows: [1.63, 2.52], eave: 2.7, floor: 0.3,
      // the face: red apron from the bumper to a cream band under the screen
      cabPaint: [[0.72, "skirt"], [plf ? 1.5 : 1.46, "body"], [3.5, "upper"]],
      nose: dress(plf),
      // T3R.PLF: the low-floor middle section's windows either side of the middle door run down lower
      ...(plf ? { lowSills: [[5.9, 7.4, 1.15], [9.0, 10.6, 1.15]] as const } : {}),
    },
  });
}

const lod = (s: WorldTramSpec): MeshBuilder => worldTramLod(s, tramLodBudget(s));
export function tatraT3rp(p?: ParamValues): MeshBuilder { return worldTram(tatraT3rpSpec(p)); }
export function tatraT3rpLod(p?: ParamValues): MeshBuilder { return lod(tatraT3rpSpec(p)); }

export const TATRA_T3RP: WorldTram = {
  id: "veh-tatra-t3r-p", title: "Tatra T3R.P", spec: tatraT3rpSpec, build: tatraT3rp, buildLod: tatraT3rpLod,
  params: T3RP_PARAMS, references: "tatra-t3r-p",
  // DPP: 16.9 t, 4 x 45 kW, 65 km/h; the T3R.PLF about 18 t (approx.)
  game: g(16.9, 180, 65, [{ params: { variant: "t3rplf" }, weight: 18.0 }]),
};
