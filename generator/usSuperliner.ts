// The Amtrak Superliner (1979), the bi-level long-distance car, as coach 34515 and sleeper 32011 in
// Phase IVb paint: the shell and layout in usSuperlinerShell.ts, the end walls in
// usSuperlinerEnd.ts, trucks and steps in usSuperlinerUnder.ts, letters in usSuperlinerPaint.ts.
// See docs/models/us-carbodies.md.

import { MeshBuilder as Builder, type MeshBuilder } from "./meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { block } from "./vehicleParts.ts";
import { sliceCabin, type SliceDoorway } from "./sliceBody.ts";
import { openable, plugMove } from "./doors.ts";
import { INTERIOR_PALETTE } from "./interior.ts";
import { CARBODY_PALETTE } from "./carbodyKit.ts";
import { enumParam } from "./emuParts.ts";
import { LOD_GLASS, type LodBand, type LodPart } from "./lodKit.ts";
import { bogieParts, fitUnit, type UnitBody } from "./lodUnits.ts";
import {
  SL_END, SL_FLOOR, SL_LEAF, SL_LEAF_Y, SL_LOW, SL_LOWER, SL_PAL, SL_SHOULDER, SL_TOP, SL_TRUCK, SL_UPPER, SL_WELL,
  slAt, slBody, slField, slPanel, slRoofFlutes, slRounded, slShape, slShell, slSide, slSideFlute, slSkin, slUpperWindows,
  type SlSide, type Span, type SuperlinerUnit,
} from "./usSuperlinerShell.ts";
import { slEndWall } from "./usSuperlinerEnd.ts";
import { slUnder } from "./usSuperlinerUnder.ts";
import { slLetters } from "./usSuperlinerPaint.ts";

export const SUPERLINER_PARAMS: readonly ParamSpec[] = [enumParam("unit", "Car", { coach: "Coach", sleeper: "Sleeper" })];

/** The photographed cars' numbers (assets/amtrak-superliner/SOURCES.md). */
export const SUPERLINER_NUMBERS: Record<SuperlinerUnit, string> = { coach: "34515", sleeper: "32011" };

/** A window with round corners in its dark gasket; a wide one split by a mullion. */
function window(m: MeshBuilder, s: number, [u0, u1]: Span, [y0, y1]: Span): void {
  slShape(m, "slFrame", s, slRounded(u0, u1, y0, y1, 0.09), 0.007);
  slShape(m, "glass", s, slRounded(u0 + 0.036, u1 - 0.036, y0 + 0.036, y1 - 0.036, 0.06), 0.011);
  if (u1 - u0 > 1.2) {
    const c = (u0 + u1) / 2;
    slField(m, "slLine", s, c - 0.022, c + 0.022, y0 + 0.036, y1 - 0.036, 0.015);
  }
}

/** A joint round a panel: four hairlines in a darker shade of the steel. */
function joint(m: MeshBuilder, s: number, u0: number, u1: number, y0: number, y1: number, t = 0.011): void {
  slField(m, "slLine", s, u0, u1, y0, y0 + t);
  slField(m, "slLine", s, u0, u1, y1 - t, y1);
  slField(m, "slLine", s, u0, u0 + t, y0 + t, y1 - t);
  slField(m, "slLine", s, u1 - t, u1, y0 + t, y1 - t);
}

/** The plug door: the leaf folding in with the side below the red line, its tall window, the rails in their slots beside it. */
function door(m: MeshBuilder, s: number): void {
  const [u0, u1] = SL_LEAF;
  const [y0, y1] = SL_LEAF_Y;
  const c = (u0 + u1) / 2;
  m.scope("frame", () => {
    // a dark joint round the leaf, the field's edges, the corner bolts
    slField(m, "slFrame", s, u0 - 0.022, u0 - 0.002, 1.19, y1 + 0.02, 0.005);
    slField(m, "slFrame", s, u0 - 0.022, u0 - 0.002, y0, 1.19, 0.005);
    slField(m, "slFrame", s, u1 + 0.002, u1 + 0.022, 1.19, y1 + 0.02, 0.005);
    slField(m, "slFrame", s, u1 + 0.002, u1 + 0.022, y0, 1.19, 0.005);
    slField(m, "slFrame", s, u0 - 0.002, u1 + 0.002, y1 + 0.002, y1 + 0.02, 0.005);
    for (const u of [1.225, 2.555]) { slField(m, "slLine", s, u, u + 0.01, 1.19, 2.5, 0.004); slField(m, "slLine", s, u, u + 0.01, 0.42, 1.19, 0.004); }
    slField(m, "slLine", s, 1.235, 2.555, 2.49, 2.5, 0.004);
    for (const u of [1.335, 2.395]) slShape(m, "slBright", s, slRounded(u - 0.03, u + 0.03, 1.0, 1.1, 0.025), 0.006);
  });
  m.scope("leaf", () => {
    // it slides toward -X on both sides, clear of the signal box
    openable(m, (mm, o) =>
      mm.moved(plugMove(o, s, -(u1 - u0 + 0.03)), () => {
        slPanel(mm, "slSilver", s, u0 + 0.002, u1 - 0.002, y0 + 0.002, 1.19, 0.01);
        slPanel(mm, "slSilver", s, u0 + 0.002, u1 - 0.002, 1.19, y1 - 0.002, 0.01);
        mm.scope("pane", () => {
          slShape(mm, "slBright", s, slRounded(c - 0.235, c + 0.235, 1.46, 2.33, 0.13), 0.015);
          slShape(mm, "slFrame", s, slRounded(c - 0.195, c + 0.195, 1.5, 2.29, 0.1), 0.019);
          slShape(mm, "glass", s, slRounded(c - 0.17, c + 0.17, 1.525, 2.265, 0.08), 0.023);
        });
        mm.scope("handle", () => { slPanel(mm, "slSteel", s, u0 + 0.03, u0 + 0.16, 1.285, 1.315, 0.035, 0.005); slPanel(mm, "slSteel", s, u0 + 0.06, u0 + 0.09, 1.25, 1.35, 0.03, 0.002); });
      }),
    );
  });
  m.scope("hand rails", () => {
    for (const u of [1.315, 2.415]) {
      slShape(m, "slFrame", s, slRounded(u - 0.045, u + 0.045, 1.42, 2.36, 0.035), 0.005);
      m.rod("slBright", slAt(s, u, 1.45, 0.022), slAt(s, u, 2.33, 0.022), 0.014, 6);
    }
  });
  m.scope("sill", () => { slField(m, "slLine", s, u0, u1, y0 - 0.03, y0 - 0.01, 0.005); });
  // the signal lamp beside the door, toward +X
  m.scope("signal", () => { slPanel(m, "slBright", s, 2.66, 2.8, 1.84, 2.04, 0.02); slPanel(m, "slDark", s, 2.685, 2.775, 1.87, 1.99, 0.075, 0.01); });
}

/** The big air-conditioning grille: its frame, the dark opening and fifteen blades held by two uprights. */
function grille(m: MeshBuilder, s: number, [u0, u1]: Span): void {
  const [a, b, c, d] = [u0 + 0.075, u1 - 0.1, 1.345, 2.45];
  slPanel(m, "slPanel", s, u0, u1, 1.235, c, 0.016);
  slPanel(m, "slPanel", s, u0, u1, d, 2.535, 0.016);
  slPanel(m, "slPanel", s, u0, a, c, d, 0.016);
  slPanel(m, "slPanel", s, b, u1, c, d, 0.016);
  slField(m, "slDark", s, a, b, c, d, 0.003);
  const n = 15, t = (d - c) / n;
  for (let i = 0; i < n; i++) {
    // a blade hanging out and down from its upper edge
    const y = c + i * t;
    const [p, q, r, v] = [slAt(s, a, y + 0.014, 0.022), slAt(s, b, y + 0.014, 0.022), slAt(s, b, y + 0.05, 0.007), slAt(s, a, y + 0.05, 0.007)];
    m.facets("slSilver", [p, q, r, p, r, v], [0, 1, s]);
  }
  for (const k of [1, 2]) slField(m, "slLine", s, a + ((b - a) * k) / 3 - 0.008, a + ((b - a) * k) / 3 + 0.008, c, d, 0.0235);
}

/** The narrow louvre: five fields of upright slots one over another. */
function louvre(m: MeshBuilder, s: number, [u0, u1]: Span): void {
  slPanel(m, "slPanel", s, u0, u1, 1.235, 2.475, 0.012);
  for (let k = 0; k < 5; k++)
    for (let i = 0; i < 5; i++) {
      const u = u0 + 0.03 + (i * (u1 - u0 - 0.06)) / 5 + 0.006, y = 1.265 + k * 0.242;
      slField(m, "slDark", s, u, u + 0.02, y, y + 0.205, 0.015);
    }
}

/** An equipment door: its joint, the vents head and foot, the recessed handle. */
function locker(m: MeshBuilder, s: number, l: SlSide["lockers"][number]): void {
  const [u0, u1] = l.u;
  joint(m, s, u0, u1, 1.24, 2.475);
  if (l.vents) {
    const c = (u0 + u1) / 2, w = Math.min(0.2, (u1 - u0) / 2 - 0.13);
    for (const y of [1.31, 2.22]) { slField(m, "slLine", s, c - w, c + w, y, y + 0.1, 0.004); for (let i = 0; i < 3; i++) slField(m, "slDark", s, c - w + 0.015, c + w - 0.015, y + 0.015 + i * 0.028, y + 0.03 + i * 0.028, 0.006); }
  }
  if (l.handle !== 0) { slShape(m, "slLine", s, slRounded(l.handle - 0.032, l.handle + 0.032, 1.58, 1.83, 0.03), 0.006); slPanel(m, "slBright", s, l.handle - 0.012, l.handle + 0.012, 1.6, 1.8, 0.022); }
}

/** One side's windows, doors, grilles, fluting and letters. */
function flank(m: MeshBuilder, unit: SuperlinerUnit, s: number): void {
  const l = slSide(unit, s);
  m.scope("upper windows", () => slUpperWindows().forEach((w, i) => m.scope(`window ${i + 1}`, () => window(m, s, w, SL_UPPER))));
  m.scope("lower windows", () => l.lower.forEach((w, i) => m.scope(`window ${i + 1}`, () => window(m, s, w, SL_LOWER))));
  m.scope("door", () => door(m, s));
  m.scope("grille", () => grille(m, s, l.grille));
  m.scope("louvre", () => louvre(m, s, l.louvre));
  m.scope("equipment doors", () => l.lockers.forEach((d) => locker(m, s, d)));
  m.scope("fluting", () => {
    for (const [a, b] of l.flutes) for (let i = 0; i < 6; i++) slSideFlute(m, s, a, b, 2.066 + i * 0.082);
    // the low floor's, its ends following the slanted ends
    for (let i = 0; i < 8; i++) {
      const y = 0.49 + i * 0.079, k = (SL_FLOOR - y) / (SL_FLOOR - SL_LOW);
      slSideFlute(m, s, SL_WELL.top[0] + 0.05 + k * 0.14, 1.215, y);
      slSideFlute(m, s, 2.575, SL_WELL.top[1] - 0.09 - k * 0.14, y);
    }
  });
  m.scope("seams", () => {
    slField(m, "slLine", s, -SL_END + 0.03, SL_END - 0.03, 3.33, 3.339, 0.003);
    slField(m, "slLine", s, -SL_END + 0.03, SL_END - 0.03, 2.525, 2.534, 0.003);
    // the steel's corner angle, rising from the very corner so that no gap shows from the end
    for (const e of [-1, 1]) {
      const [a, b] = [e * (SL_END - 0.028), e * SL_END];
      const [p, q, r, v] = [slAt(s, a, 1.24, 0.003), slAt(s, b, 1.24, 0), slAt(s, b, 2.57, 0), slAt(s, a, 2.57, 0.003)];
      m.facets("slBright", [p, q, r, p, r, v], [0, 0, s]);
      const [c, d] = [slAt(s, a, 1.24, -0.002), slAt(s, a, 2.57, -0.002)];
      m.facets("slBright", [c, p, v, c, v, d], [-e, 0, 0]);
    }
  });
  m.scope("fittings", () => {
    // at each corner a plate with two hand irons over the steps
    for (const e of [-1, 1]) {
      const [a, b] = [Math.min(e * 12.06, e * 12.44), Math.max(e * 12.06, e * 12.44)];
      joint(m, s, a, b, 1.37, 2.0);
      for (const y of [1.57, 1.985]) {
        m.rod("slBright", slAt(s, a - 0.03, y, 0.055), slAt(s, b + 0.03, y, 0.055), 0.013, 6);
        for (const u of [a - 0.03, b + 0.03]) slPanel(m, "slBright", s, u - 0.022, u + 0.022, y - 0.022, y + 0.03, 0.06);
      }
    }
    joint(m, s, l.hatch[0], l.hatch[1], 1.285, 1.68);
    slPanel(m, "slLine", s, l.hatch[0], l.hatch[1], 1.68, 1.7, 0.014);
    slShape(m, "slLine", s, slRounded(l.vent - 0.15, l.vent + 0.15, 1.53, 1.68, 0.06), 0.005);
    slShape(m, "slDark", s, slRounded(l.vent - 0.11, l.vent + 0.11, 1.56, 1.65, 0.035), 0.009);
    slPanel(m, "slLine", s, 6.62, 6.86, 1.33, 1.42, 0.012);
  });
}

export function amtrakSuperliner(params?: ParamValues): MeshBuilder {
  const unit = resolveParams(SUPERLINER_PARAMS, params).unit as SuperlinerUnit;
  const m = new Builder({ ...INTERIOR_PALETTE, ...CARBODY_PALETTE, ...SL_PAL });
  const b = slBody();
  const X = (d: number): number => SL_END - d;
  const k = 0.002;
  const leaves: SliceDoorway[] = [1, -1].map((s) => ({ s, d0: SL_END - SL_LEAF[1] + k, d1: SL_END - SL_LEAF[0] - k, y0: SL_LEAF_Y[0] + k, y1: SL_LEAF_Y[1] - k }));
  m.scope("body", () => {
    m.scope("shell", () => slShell(m));
    m.scope("roof fluting", () => slRoofFlutes(m));
    for (const s of [1, -1])
      m.scope(s > 0 ? "right side" : "left side", () => {
        flank(m, unit, s);
        m.scope("letters", () => slLetters(m, s, SUPERLINER_NUMBERS[unit], slSide(unit, s).mark, unit === "coach" ? "Coach" : "Sleeping Car"));
      });
    // the cabin behind the doors: the lower deck over the low floor, with its windows
    const [c0, c1] = [SL_END - SL_WELL.foot[1] + 0.2, SL_END - SL_WELL.foot[0] - 0.2];
    const panes = [1, -1].flatMap((s) => slSide(unit, s).lower.map(([a, e]): SliceDoorway => ({ s, d0: SL_END - e + 0.05, d1: SL_END - a - 0.05, y0: SL_LOWER[0] + 0.05, y1: SL_LOWER[1] - 0.05 })));
    sliceCabin(m, b, X, c0, c1, leaves, panes);
  });
  for (const e of [1, -1]) m.scope(e > 0 ? "front end" : "rear end", () => slEndWall(m, e));
  m.scope("running gear", () => slUnder(m));
  return m;
}

export function amtrakSuperlinerLod(params?: ParamValues): MeshBuilder {
  const unit = resolveParams(SUPERLINER_PARAMS, params).unit as SuperlinerUnit;
  // from afar the pinstripes over the blue band are one pale red line
  const side1: LodBand[] = [[SL_FLOOR, 1.19, "slSilver"], [1.19, 1.25, "slRed"], [1.25, 2.577, "slSilver"], [2.577, 2.785, "slBlue"], [2.785, 2.915, "slRed"], [2.915, SL_TOP, "slSilver"]];
  const up = slUpperWindows(), down = slSide(unit, 1).lower;
  const body: UnitBody = {
    y0: SL_FLOOR, hw: [[SL_FLOOR, slSkin(SL_FLOOR).z], [1.19, 1.55], [SL_SHOULDER, slSkin(SL_SHOULDER).z], [4.55, 1.47], [4.85, 1.1], [SL_TOP, 0.5]], side: side1, roof: "slRoof",
    front: { tip: [[SL_FLOOR, SL_END]] }, rear: { tip: [[SL_FLOOR, -SL_END]] },
    windows: [{ u: [up[0]![0], up[10]![1]] as const, y: SL_UPPER, mat: LOD_GLASS }, { u: [down[0]![0], down[2]![1]] as const, y: SL_LOWER, mat: LOD_GLASS }],
  };
  const low: LodPart = { draw: (mm) => mm.scope("low floor", () => block(mm, "slShade", SL_WELL.foot[0], SL_WELL.foot[1], SL_LOW, SL_FLOOR + 0.02, -1.5, 1.5)) };
  const ends: LodPart = { optional: 40, draw: (mm) => mm.scope("diaphragms", () => { for (const e of [-1, 1]) block(mm, "slCurtain", Math.min(e * SL_END, e * (SL_END + 0.33)), Math.max(e * SL_END, e * (SL_END + 0.33)), 2.5, 4.8, -0.63, 0.63); }) };
  return fitUnit({ palette: { ...CARBODY_PALETTE, ...SL_PAL }, bodies: [body], parts: [...bogieParts([[SL_TRUCK, 1.75], [-SL_TRUCK, 1.75]], SL_FLOOR), low, ends] }, 100);
}
