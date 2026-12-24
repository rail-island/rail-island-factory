// The Darjeeling Himalayan Railway B class (0-4-0ST, Sharp Stewart 1889 -, North British, Baldwin and Tindharia; 34
// built), drawn as 788 "Tusker" in the NF Railway's blue: the bowed red beam with the sanders' plank and hoops, the
// barred headlamp ahead of the capped chimney, the saddle tank bulging past the boiler, a steel dome, the coal over
// the firebox between side sheets whose beaded edge falls in one S curve to the open cab, a roof on poles over the
// rounded footplate with its low curved panel, deep outside frames, big bolted cylinder blocks and dark motion.
// Drawn by its own modules on the steam kit (steamLoco.ts, steamGear.ts): inDhrBParts.ts (measures, tools),
// inDhrBFront.ts, inDhrBCab.ts, inDhrBMotion.ts. See docs/models/india-trains.md, assets/dhr-b-class/SOURCES.md.
//
// The 610 mm gauge engine rides the game's standard wheelsets, so its frames, motion and footplate stand 0.1 m
// further out than the real ones; everything else has its real size.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { LocoSpec } from "./steamLoco.ts";
import { boxShell, octagon, steamLodSpec } from "./lodSteam.ts";
import { fitLod, lodPolygon, lodShell } from "./lodKit.ts";
import type { Vec3 } from "./meshCore.ts";
import { drawCab } from "./inDhrBCab.ts";
import { drawFront } from "./inDhrBFront.ts";
import { dhrBGear, underframe } from "./inDhrBMotion.ts";
import { DHRB } from "./inDhrBParts.ts";
import type { Pt } from "./steamParts.ts";

/** The engine drawn: 788, photographed from its left front, its left rear and in the shed. */
export const DHRB_NUMBER = "788";

const mat = (hex: string, r: number): MaterialSpec => ({ color: hex, roughness: r });
const metal = (hex: string, metallic: number, r: number): MaterialSpec => ({ color: hex, metallic, roughness: r });

function palette(): Record<string, MaterialSpec> {
  return {
    paint: mat("#3a6fae", 0.5),
    bead: mat("#2f5f9a", 0.5),
    frame: mat("#2a2a2c", 0.75),
    wheel: mat("#242426", 0.75),
    tyre: metal("#6f7276", 0.35, 0.5),
    weight: mat("#722d27", 0.65),
    beam: mat("#972e2c", 0.6),
    redPart: mat("#9a342f", 0.55),
    smokebox: mat("#28282a", 0.85),
    barrel: mat("#2f2f31", 0.75),
    domeSteel: metal("#58616a", 0.4, 0.45),
    clad: mat("#b3a98c", 0.6),
    ring: mat("#cfd2d2", 0.55),
    strap: mat("#3b3b3d", 0.7),
    bandBrass: metal("#c79a45", 0.45, 0.4),
    capBrass: metal("#7d6a4b", 0.35, 0.55),
    brassDull: metal("#957640", 0.45, 0.45),
    copper: metal("#985a45", 0.4, 0.45),
    rust: mat("#46302c", 0.8),
    rod: metal("#4b4d50", 0.4, 0.45),
    steel: metal("#676a6e", 0.35, 0.45),
    steelDark: metal("#46494c", 0.3, 0.6),
    chain: metal("#6a3a35", 0.2, 0.7),
    flute: mat("#3c3e41", 0.7),
    hoop: metal("#4d5358", 0.3, 0.5),
    pole: metal("#87857c", 0.35, 0.5),
    handle: mat("#c79a35", 0.5),
    figures: mat("#ece9e0", 0.6),
    lining: mat("#eeece6", 0.5),
    plate: mat("#b03530", 0.5),
    plateText: metal("#d8b768", 0.4, 0.4),
    // the headlamp's case, and the same from afar
    lampBody: metal("#3a3d40", 0.3, 0.55), lantern: metal("#3a3d40", 0.3, 0.55),
    chrome: metal("#b9bdc0", 0.5, 0.35),
    grille: metal("#6c7074", 0.4, 0.45),
    gaugeTube: metal("#b8c4c2", 0.1, 0.3),
    cabBlack: mat("#2b2928", 0.85),
    cabFloor: mat("#3d3a36", 0.9),
    roof: mat("#343537", 0.85),
    canvas: mat("#4a4640", 0.95),
    wood: mat("#75695a", 0.85),
    woodDark: mat("#4a4138", 0.9),
    coal: mat("#1b1b1d", 0.95),
  };
}

/** The engine's spec (the B class has no tender: both values of `unit` draw it). The body is drawn by its own modules, the kit moves the gear. */
export function dhrBSpec(number = DHRB_NUMBER): LocoSpec {
  return {
    title: "DHR B class",
    palette: palette(),
    heads: [0, DHRB.length],
    beams: { front: false, rear: false },
    gear: dhrBGear(),
    extras: (t) => {
      underframe(t);
      drawFront(t);
      drawCab(t, number);
    },
  };
}

/** The distant model: boiler, bulging tank, dome, chimney, wheels, the stepped side sheet under its coal, the open cab under its roof, the lamp. */
export function dhrBLod(): MeshBuilder {
  const B = DHRB.boiler, T = DHRB.tank, S = DHRB.sheet, R = DHRB.roof, D = DHRB.deck;
  const far: LocoSpec = {
    ...dhrBSpec(),
    boiler: { x0: DHRB.smokebox.x0, x1: S.x0, y: B.y, r: B.r, smokebox: T.x0 - DHRB.smokebox.x0, paint: "smokebox" },
    chimney: { x: DHRB.chimney.x, top: DHRB.chimney.top, r: DHRB.chimney.r },
    domes: [{ x: DHRB.dome.x, top: DHRB.dome.top, r: DHRB.dome.r, mat: "domeSteel" }],
  };
  const lod = steamLodSpec(far, octagon);
  const X = (x: number) => DHRB.length / 2 - x;
  const band = (y0: number, y1: number, m: string): Array<[number, number, string]> => [[y0, y1, m]];
  // the tank: its widest line at the boiler's height, one slope up to a flat crown
  lod.shells.push({ ...boxShell(X(T.x1), X(T.x0), [[T.foot, 0.72], [1.3, T.half], [T.top, 0.42]], band(T.foot, T.top, "paint")), ends: [1, -1] });
  lod.parts.push({ draw: (m) => m.scope("side sheets", () => {
    // the bunker over the motion, the sheet down to the footplate, the coal rails with the coal between them
    lodShell(m, { ...boxShell(X(S.step), X(S.x0), [[S.high, S.half], [DHRB.rails.top, 1.0]], band(S.high, DHRB.rails.top, "paint"), { roof: "coal" }), ends: [1] });
    for (const s of [-1, 1]) {
      const side = (pts: Pt[], mat: string, z: number, e: number) => lodPolygon(m, mat, pts.map(([x, y]): Vec3 => [X(x), y, s * z]), [0, 0, s * e]);
      side([[S.step, D.y0], [5.6, D.y0], [5.6, DHRB.panelTop], [S.step, DHRB.panelTop]], "paint", S.half, 1);
      side([[S.step, DHRB.panelTop], [S.x1, DHRB.panelTop], [S.x1, S.waist], [4.76, S.top], [S.step, S.top]], "paint", S.half, 1);
      side([[S.step, S.top], [4.76, S.top], [4.76, DHRB.front.wingTop], [4.5, DHRB.front.wingTop]], "paint", 1.02, 1);
    }
  }) });
  lod.parts.push({ draw: (m) => m.scope("cab", () => {
    lodPolygon(m, "paint", [[X(4.76), S.top, -1.02], [X(4.76), S.top, 1.02], [X(4.76), R.eaves, 1.02], [X(4.76), R.eaves, -1.02]], [1, 0, 0]);
    lodPolygon(m, "cabBlack", [[X(5.2), D.y1, -S.half], [X(5.2), D.y1, S.half], [X(4.8), R.eaves, 1.02], [X(4.8), R.eaves, -1.02]], [-1, 0, 0]);
    lodPolygon(m, "beam", [[X(5.6), 0.42, -S.half], [X(5.6), 0.42, S.half], [X(5.6), DHRB.panelTop, S.half], [X(5.6), DHRB.panelTop, -S.half]], [-1, 0, 0]);
    lodShell(m, { ...boxShell(X(R.x1), X(R.x0), [[R.eaves - 0.04, R.half], [R.crown, 0.5]], band(R.eaves - 0.04, R.crown, "roof")), ends: [1, -1] });
  }) });
  lod.parts.push({ draw: (m) => m.scope("headlamp", () => {
    lodPolygon(m, "lantern", [[X(0.1), 1.9, -0.21], [X(0.1), 1.9, 0.21], [X(0.1), 2.34, 0.21], [X(0.1), 2.34, -0.21]], [1, 0, 0]);
    for (const s of [-1, 1]) lodPolygon(m, "lantern", [[X(0.42), 1.9, s * 0.21], [X(0.1), 1.9, s * 0.21], [X(0.1), 2.34, s * 0.21], [X(0.42), 2.34, s * 0.21]], [0, 0, s]);
  }) });
  lod.parts.push({ draw: (m) => m.scope("frames", () => {
    for (const s of [-1, 1]) lodPolygon(m, "frame", [[X(5.4), 0.3, s * 0.82], [X(0.2), 0.3, s * 0.82], [X(0.7), 0.95, s * 0.82], [X(5.4), 0.68, s * 0.82]], [0, 0, s]);
    lodPolygon(m, "beam", [[X(0.2), 0.24, -0.82], [X(0.2), 0.24, 0.82], [X(0.2), 0.68, 0.82], [X(0.2), 0.68, -0.82]], [1, 0, 0]);
  }) });
  return fitLod(lod, 100);
}
