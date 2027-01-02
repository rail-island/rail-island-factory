// The SBB IC 2000 (1997), the Swiss double-deck InterCity coach: what each value of `unit` is, its paints
// and its distant model. The body and its measures are in sbbIc2000Shell.ts, what the sides carry in
// sbbIc2000Side.ts, the ends and the running gear in sbbIc2000End.ts and sbbIc2000Under.ts, the photographs
// in assets/sbb-ic2000. Each class is one photographed coach: A 50 85 16-94 055-0 (Bossiere, 2011; it
// carries advertising there on a test run, which is left out) and B 50 85 26-94 068-1 (Chur, 2015).
// See docs/models/switzerland-trains.md.

import type { WorldCoach } from "./worldCoaches.ts";
import { MeshBuilder as Builder, type MaterialSpec, type MeshBuilder } from "./meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { paint } from "./dieselParts.ts";
import { sliceCabin, type SliceDoorway } from "./sliceBody.ts";
import { INTERIOR_PALETTE } from "./interior.ts";
import { CARBODY_PALETTE } from "./carbodyKit.ts";
import { LOD_GLASS, LOD_PALETTE, lodBogie, lodPolygon, lodSideBox } from "./lodKit.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import {
  IC_END, IC_FLOOR, IC_FOOT, IC_LEAF, IC_LEAF_Y, IC_LENGTH, IC_LINE, IC_LOW, IC_LOWER, IC_STRIP, IC_TOP, IC_UPPER, IC_WELL, IC_WHITE,
  ic2000Side, icBody, icShell, type Ic2000Unit,
} from "./sbbIc2000Shell.ts";
import { icSide } from "./sbbIc2000Side.ts";
import { icEnd } from "./sbbIc2000End.ts";
import { IC_BOGIE, icUnder } from "./sbbIc2000Under.ts";

export const IC2000_NUMBERS: Record<Ic2000Unit, string> = { a: "A 50 85 16-94 055-0", b: "B 50 85 26-94 068-1" };

const PALETTE: Record<string, MaterialSpec> = {
  icWhite: paint("#e9e7e1", 0.4), icDark: paint("#4a535b", 0.5), icLine: paint("#434c54", 0.5), icRoof: paint("#74787d", 0.6), icGrime: paint("#55544f", 0.8),
  icRed: paint("#d8281f", 0.42), icBlue: paint("#2746a4", 0.45), icYellow: paint("#e9b40c", 0.45),
  icLetter: paint("#f3f2ed", 0.5), icInk: paint("#1d1f22", 0.5), icSeam: paint("#a9aaa7", 0.6), icSeamDark: paint("#4d5054", 0.6),
  icRubber: paint("#37373a", 0.75), icBead: paint("#8d9093", 0.4), icFrame: paint("#a79f96", 0.55), icFrameDark: paint("#6b6761", 0.6), icSlot: paint("#26272a", 0.85), icDusk: paint("#17191c", 0.25),
  icEdge: paint("#bfc0bd", 0.45), icEdgeDark: paint("#5c6166", 0.5), icEndWall: paint("#34383c", 0.75), icEndPanel: paint("#4a4f54", 0.7), icEndDoor: paint("#8c8b86", 0.65), icRoll: paint("#54525a", 0.6), icRollDark: paint("#1f2023", 0.8),
  icUnder: paint("#292b2d", 0.85), icGear: paint("#45464a", 0.8), icTrough: paint("#504e4b", 0.8), icDamper: paint("#6a6d70", 0.6), icWheel: paint("#4c4946", 0.7), icTyre: paint("#726e69", 0.5), icDisc: paint("#5e4f47", 0.7),
  icSteel: paint("#a0a4a7", 0.4), icSteelDark: paint("#55585b", 0.55), icBuffer: paint("#36393c", 0.6), icGrease: paint("#74777a", 0.4),
  icBox: paint("#c9c3b4", 0.6), icGreen: paint("#2f7a4a", 0.6),
  // the lens that shines red (docs/models/lamps.md)
  icTail: { color: "#8a1b1f", roughness: 0.25, lamp: { role: "tail" } },
};

export function ic2000Model(params: readonly ParamSpec[], v?: ParamValues): MeshBuilder {
  const unit = resolveParams(params, v).unit as Ic2000Unit;
  const m = new Builder({ ...INTERIOR_PALETTE, ...CARBODY_PALETTE, ...PALETTE });
  const X = (d: number): number => IC_END - d;
  // a doorway or pane of side s between the reader's u0 and u1, in the slice kit's d
  const hole = (s: number, u0: number, u1: number, y0: number, y1: number): SliceDoorway => ({ s, d0: IC_END - Math.max(s * u0, s * u1), d1: IC_END - Math.min(s * u0, s * u1), y0, y1 });
  m.scope("body", () => {
    m.scope("shell", () => icShell(m));
    for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => icSide(m, unit, s, IC2000_NUMBERS[unit]));
    const k = 0.002;
    const doors = [1, -1].flatMap((s) => [1, -1].map((e) => hole(s, e * (IC_LEAF[0] + k), e * (IC_LEAF[1] - k), IC_LEAF_Y[0] + k, IC_LEAF_Y[1] - k)));
    const panes = [1, -1].flatMap((s) => ic2000Side(unit).lower.map(([a, b]) => hole(s, a + 0.06, b - 0.06, IC_LOWER[0] + 0.06, IC_LOWER[1] - 0.06)));
    sliceCabin(m, icBody(), X, IC_END - IC_WELL + 0.05, IC_END + IC_WELL - 0.05, doors, panes);
  });
  for (const e of [1, -1]) m.scope(e > 0 ? "front end" : "rear end", () => icEnd(m, e));
  m.scope("running gear", () => icUnder(m));
  return m;
}

/** The half section from afar: where the side leans in, the brow, the crown. */
const FAR: readonly Pt[] = [[1.4, IC_FLOOR], [1.4, IC_FOOT], [1.341, IC_WHITE], [1.005, 4.19], [0, IC_TOP]];

/**
 * The coach from afar (docs/models/lod.md), drawn outright: the fitter would give up the brow. The sides in
 * their paint, the line between the decks, both decks' windows, the door strips, the well: one body for both classes.
 */
export function ic2000Far(): MeshBuilder {
  const m = new Builder({ ...LOD_PALETTE, ...PALETTE });
  const z = (y: number): number => {
    const k = Math.max(1, FAR.findIndex((p) => p[1] >= y));
    const [a, b] = [FAR[k - 1]!, FAR[k]!];
    return a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]);
  };
  // a panel `p` off the side between two heights, whole between two kinks of the section
  const panel = (mat: string, s: number, u0: number, u1: number, y0: number, y1: number, p: number): void => {
    const [z0, z1] = [s * (z(y0) + p), s * (z(y1) + p)];
    lodPolygon(m, mat, [[u0, y0, z0], [u1, y0, z0], [u1, y1, z1], [u0, y1, z1]], [0, 0.1, s]);
  };
  m.scope("body", () => {
    for (const s of [1, -1]) {
      for (let k = 0; k < 4; k++) {
        const mat = k === 1 ? "icWhite" : k === 3 ? "icRoof" : "icDark";
        const [a, b] = [FAR[k]!, FAR[k + 1]!];
        lodPolygon(m, mat, [[-IC_END, a[1], s * a[0]], [IC_END, a[1], s * a[0]], [IC_END, b[1], s * b[0]], [-IC_END, b[1], s * b[0]]], [0, 1, s]);
      }
      panel("icLine", s, -IC_END, IC_END, IC_LINE[0], IC_LINE[1], 0.012);
      panel(LOD_GLASS, s, -4.75, 4.35, IC_LOWER[0], IC_FOOT, 0.012);
      panel(LOD_GLASS, s, -4.75, 4.35, IC_FOOT, IC_LOWER[1], 0.012);
      panel(LOD_GLASS, s, -12.2, 12.2, IC_UPPER[0], IC_WHITE, 0.012);
      panel(LOD_GLASS, s, -12.2, 12.2, IC_WHITE, IC_UPPER[1], 0.012);
      for (const e of [1, -1]) {
        const [a, b] = [e * IC_STRIP[0], e * IC_STRIP[1]];
        lodPolygon(m, "icRed", [[a, 0.62, s * 1.42], [b, 0.62, s * 1.42], [b, IC_FOOT, s * 1.42], [a, IC_FOOT, s * 1.42]], [0, 0, s]);
        panel("icRed", s, a, b, IC_FOOT, IC_UPPER[0], 0.024);
      }
    }
    for (const e of [1, -1]) lodPolygon(m, "icEndWall", [...FAR.map((p): Vec3 => [e * IC_END, p[1], p[0]]), ...FAR.filter((p) => p[0] > 0).map((p): Vec3 => [e * IC_END, p[1], -p[0]]).reverse()], [e, 0, 0]);
  });
  m.scope("low floor", () => lodSideBox(m, "icDark", [[-IC_WELL, IC_LOW], [IC_WELL, IC_LOW], [IC_WELL, IC_FLOOR], [-IC_WELL, IC_FLOOR]], -1.36, 1.36));
  m.scope("running gear", () => { for (const x of [IC_BOGIE, -IC_BOGIE]) lodBogie(m, x, 1.8, IC_FLOOR, 1.12, "icUnder"); });
  return m;
}

/** What the coach family's registry reads (parameters, weights, speed): the drawing is this module's own. */
export const SBB_IC2000: WorldCoach = {
  length: IC_LENGTH, W: 1.4, Y: 1.07, S: 2.95, C: IC_TOP, B: IC_LOW, A: IC_FLOOR, rows: [IC_LOWER, IC_UPPER], doorIn: IC_END - IC_LEAF[1], doorW: IC_LEAF[1] - IC_LEAF[0], door: IC_LEAF_Y,
  bogieCentres: 2 * IC_BOGIE, wheelR: 0.46, wheelbase: 2.5, coupler: "buffers", maxspeed: 200,
  types: {
    a: { title: "First class", windows: 13, windowW: 1.29, number: IC2000_NUMBERS.a, weight: 50, first: true },
    b: { title: "Second class", windows: 14, windowW: 1.27, number: IC2000_NUMBERS.b, weight: 49 },
  },
  liveries: {
    sbb: { title: "SBB", palette: PALETTE, bands: [[IC_FLOOR, IC_FOOT, "icDark"], [IC_FOOT, IC_LINE[0], "icWhite"], [IC_LINE[0], IC_LINE[1], "icLine"], [IC_LINE[1], IC_WHITE, "icWhite"], [IC_WHITE, IC_TOP, "icDark"]], roof: "icRoof", skirt: "icDark" },
  },
};
