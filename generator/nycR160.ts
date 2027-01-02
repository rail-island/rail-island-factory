// The New York subway's R160 (docs/models/us-transit.md), Kawasaki and Alstom, 2005 - 2010: the cab car as 9183 and
// the car inside the set as 9184, neighbours on one photograph. This module draws the sides and the roof and puts
// the car together; the measures and the section are in nycR160Body.ts, the ends in nycR160Ends.ts, the running gear
// in nycR160Under.ts. The design is registered with the other North American cars (usTransit.ts).

import { MeshBuilder as Builder, ngon, type MeshBuilder } from "./meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { enumParam } from "./emuParts.ts";
import { INTERIOR_PALETTE } from "./interior.ts";
import { CARBODY_PALETTE } from "./carbodyKit.ts";
import { drawShell, sidePanel, sliceCabin, type SliceBody, type SliceDoorway } from "./sliceBody.ts";
import type { Pt } from "./sliceLoft.ts";
import { openable, plugMove } from "./doors.ts";
import { box, field, grab, on, plateOn, rounded } from "./usF40phNose.ts";
import { LOD_GLASS, type LodBand } from "./lodKit.ts";
import { bogieParts, fitUnit, underPart, type UnitBody } from "./lodUnits.ts";
import { CAP, R160_BELT, R160_BODY, R160_CROWN, R160_EAVE, R160_LENGTH, R160_PAL, R160_X, figurePieces, letterWidth, lettering, onRoof, r160Section, sideFlat } from "./nycR160Body.ts";
import { CAB_SCREEN, flag, r160CabEnd, r160InnerEnd, roundel } from "./nycR160Ends.ts";
import { R160_TRUCK_D, r160Truck, r160Underfloor } from "./nycR160Under.ts";

export { R160_LENGTH };
export type R160Car = "cabCar" | "trailer";
export const R160_PARAMS: readonly ParamSpec[] = [enumParam("unit", "Car", { cabCar: "Cab car", trailer: "Trailer" })];
/** Both stand coupled on the photograph of 9184: 9183 leads its set of five (8713 and every fifth car after it), 9184 follows it. */
export const R160_NUMBER: Record<R160Car, string> = { cabCar: "9183", trailer: "9184" };

/** The double doors' middles from the car's: a 50 in opening, its frame, the leaf's window (half width, foot, head). */
export const R160_DOOR = { c: [-7.01, -2.34, 2.34, 7.01], half: 0.635, y: [1.14, 3.135] as const, frame: 0.12, head: 3.165, pane: { half: 0.175, y: [2.13, 2.99] as const, r: 0.15 } };
/** The windows halfway between the doors: the pane, the rail across it, the frame round it. */
const WIN = { c: [-4.67, 0, 4.67], half: 0.625, y: [2.14, 3.0] as const, rail: [2.66, 2.732] as const, rim: 0.075, r: 0.1 };
/** The full-width cab's drop window on either side, behind the corner post. */
const CAB_SIDE = { d: [0.3, 0.62] as const, y: [2.02, 3.0] as const, rail: 2.5 };
/** The air conditioner over each end: the fan's hatch, the plain hatch behind it, the half width of both and of the flaps beside them. */
const AC = { d: [0.68, 2.35, 4.35] as const, half: 1.02, flap: 1.26 };

const L = R160_BODY;
const doorSpans = (): Pt[] => R160_DOOR.c.map((c): Pt => [L / 2 + c - R160_DOOR.half, L / 2 + c + R160_DOOR.half]);

// --- the doors -----------------------------------------------------------------------------------

/** A panel on the side, in two where it crosses the belt. */
function panel(m: MeshBuilder, b: SliceBody, s: number, mat: string, d0: number, d1: number, y0: number, y1: number, proud: number, depth: number): void {
  if (y0 < R160_BELT - 1e-6 && y1 > R160_BELT + 1e-6) {
    sidePanel(m, b, R160_X, s, mat, d0, d1, y0, R160_BELT, proud, depth);
    sidePanel(m, b, R160_X, s, mat, d0, d1, R160_BELT, y1, proud, depth);
  } else sidePanel(m, b, R160_X, s, mat, d0, d1, y0, y1, proud, depth);
}

/** A double door: the plain steel frame with its round upper corners, the sill plate, the leaves set back in it that slide into the wall. */
function door(m: MeshBuilder, b: SliceBody, s: number, d0: number, d1: number): void {
  const { y: [y0, y1], frame: f, head, pane } = R160_DOOR, U = sideFlat(s);
  m.scope("frame", () => {
    for (const [a, c] of [[d0 - f, d0], [d1, d1 + f]] as const) panel(m, b, s, "ssFrame", a, c, 0.97, head, 0.008, 0.03);
    panel(m, b, s, "ssFrame", d0, d1, y1, head, 0.008, 0.03);
    panel(m, b, s, "ssFrame", d0, d1, 0.97, y0 - 0.02, 0.008, 0.03);
    // the corners' fillets
    const r = 0.11;
    for (const [c, k] of [[d0, 1], [d1, -1]] as const) {
      const arc = Array.from({ length: 5 }, (_, i): Pt => { const t = (i * Math.PI) / 8; return [c + k * (r - r * Math.cos(t)), y1 - r + r * Math.sin(t)]; });
      for (let i = 0; i < 4; i++) plateOn(m, "ssFrame", U, [[c, y1], arc[i]!, arc[i + 1]!], -0.022, 0.008);
    }
    // the joint round the frame and the bolts at its feet
    for (const [a, c] of [[d0 - f - 0.008, d0 - f], [d1 + f, d1 + f + 0.008]] as const) for (const [p, q] of [[0.97, R160_BELT], [R160_BELT, head]] as const) field(m, "r160Seam", sideFlat(s, q <= R160_BELT), box(a, c, p, q), 0.004);
    for (const c of [d0 - f / 2, d1 + f / 2]) for (const k of [-0.032, 0, 0.032]) field(m, "r160Seam", sideFlat(s, true), box(c + k - 0.008, c + k + 0.008, 1.0, 1.016), 0.0115);
  });
  m.scope("sill plate", () => plateOn(m, "ssBright", sideFlat(s, true), box(d0 - 0.02, d1 + 0.02, 1.095, 1.128), -0.01, 0.05));
  const dm = (d0 + d1) / 2, w = (d1 - d0) / 2;
  openable(m, (mm, o) => {
    for (const k of [-1, 1]) {
      const [a, c] = k < 0 ? [d0, dm - 0.003] : [dm + 0.003, d1];
      mm.moved(plugMove(o, s, R160_X(k * w) - R160_X(0), -0.03), () => {
        mm.scope("leaf", () => {
          panel(mm, b, s, "ssLeaf", a, c, y0, y1, -0.02, 0.018);
          // the rubber of the meeting edge; the first leaf's runs on behind the gap
          const [p, q] = k < 0 ? [dm - 0.018, dm - 0.003] : [dm + 0.003, dm + 0.018];
          for (const [u, v] of [[y0 + 0.004, R160_BELT], [R160_BELT, y1 - 0.004]] as const) field(mm, "rubber", sideFlat(s, v <= R160_BELT), box(p, q, u, v), -0.0165);
          if (k < 0) for (const [u, v] of [[y0 + 0.004, R160_BELT], [R160_BELT, y1 - 0.004]] as const) field(mm, "rubber", sideFlat(s, v <= R160_BELT), box(dm - 0.003, dm + 0.01, u, v), -0.026);
        });
        mm.scope("glass", () => {
          const g = k < 0 ? dm - 0.315 : dm + 0.315, q = (r: number) => rounded(box(g - pane.half - r, g + pane.half + r, pane.y[0] - r, pane.y[1] + r), pane.r + r, 3);
          field(mm, "ssBright", U, q(0.045), -0.0145);
          field(mm, "r160Gasket", U, q(0.012), -0.0115);
          field(mm, "glass", U, q(0), -0.0085);
        });
      });
    }
  });
}

// --- the sides -----------------------------------------------------------------------------------

function sides(m: MeshBuilder, b: SliceBody, u: R160Car): void {
  const spans = doorSpans(), f = R160_DOOR.frame + 0.008;
  for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => {
    const U = sideFlat(s), D = sideFlat(s, true), cab = u === "cabCar";
    // between the caps, broken over the door frames
    const runs: Pt[] = [];
    let from = CAP + 0.012;
    for (const [a, c] of spans) { runs.push([from, a - f]); from = c + f; }
    runs.push([from, L - CAP - 0.012]);
    m.scope("doors", () => spans.forEach(([a, c], i) => m.scope(`door ${i + 1}`, () => door(m, b, s, a, c))));
    m.scope("sheets", () => {
      for (const [a, c] of runs) {
        // the belt's bead, the seam over the side sheet, the darker sill under it
        plateOn(m, "ssBright", U, box(a, c, R160_BELT + 0.005, R160_BELT + 0.026), -0.006, 0.006);
        field(m, "r160Seam", U, box(a, c, R160_BELT + 0.026, R160_BELT + 0.033), 0.003);
        plateOn(m, "ssDark", D, box(a, c, 0.93, 1.05), -0.01, 0.004);
      }
      field(m, "r160Seam", U, box(CAP + 0.012, L - CAP - 0.012, 3.166, 3.174), 0.0095);
      // the gutter along the eave
      plateOn(m, "ss", U, box(CAP + 0.012, L - CAP - 0.012, 3.19, 3.212), -0.01, 0.022);
      // the joint between the body and each cap
      for (const d of [CAP, L - CAP - 0.012]) { field(m, "r160Seam", U, box(d, d + 0.012, R160_BELT, R160_EAVE), 0.004); field(m, "r160Seam", D, box(d, d + 0.012, 1.0, R160_BELT), 0.004); }
    });
    WIN.c.forEach((c, i) => m.scope(`window ${i + 1}`, () => {
      const d = L / 2 + c, [y0, y1] = WIN.y, q = (k: number) => rounded(box(d - WIN.half - k, d + WIN.half + k, y0 - k, y1 + k), WIN.r + k * 0.8, 3);
      field(m, "r160Seam", U, q(WIN.rim + 0.008), 0.003);
      plateOn(m, "frameSilver", U, q(WIN.rim), -0.004, 0.008);
      field(m, "r160Gasket", U, q(0.01), 0.0105);
      field(m, "glass", U, q(0), 0.013);
      // the lit destination sign behind the upper light of the window at the reader's left
      if (i === (s < 0 ? 0 : 2)) m.scope("destination sign", () => {
        field(m, "display", U, rounded(box(d - WIN.half + 0.03, d + WIN.half - 0.03, WIN.rail[1] + 0.02, y1 - 0.025), 0.05), 0.016);
        lettering(m, "led", U, "F", d + s * 0.5, -s, 2.78, 0.155, 0.1, 0, 0.022, 0.019);
        const t = "JAMAICA 179 ST", w = letterWidth(t, 0.045, 0.012);
        lettering(m, "led", U, t, d + s * (w / 2 - 0.1), -s, 2.825, 0.07, 0.045, 0.012, 0.011, 0.019);
      });
      plateOn(m, "ssBright", U, box(d - WIN.half - 0.005, d + WIN.half + 0.005, WIN.rail[0], WIN.rail[1]), 0.008, 0.021);
      // the round cover in the panel below
      const round = (k: number, n: number) => ngon(n, k, 0, d, 1.5).map((q): Pt => [q[0], q[1]]);
      field(m, "r160Seam", D, round(0.082, 14), 0.004);
      field(m, "ssBright", D, round(0.072, 14), 0.007);
    }));
    // the flag by the same window, the stars at the reader's left on either side; lower where the cab car's number stands over it
    m.scope("flag", () => { const low = u === "cabCar" && s < 0; flag(m, U, s < 0 ? 2.79 : L - 2.79, -s, 0.585, low ? 2.35 : 2.775, 0.315); });
    const number = (d: number) => {
      const w = 0.235, n = R160_NUMBER[u];
      plateOn(m, "mask", U, box(d - w, d + w, 2.695, 2.905), -0.004, 0.006);
      const g = figurePieces(n, 0.145, 0.094, 0.01, 0.029);
      for (const q of g.pieces) field(m, "numberWhite", U, q.map((p): Pt => [d + s * (g.width / 2 - p[0]), 2.728 + p[1]]), 0.009);
    };
    const plate = (d: number, e: number) => {
      number(d);
      roundel(m, U, e > 0 ? d + 0.04 : d - 0.06, 2.41, 0.2, -s, false);
    };
    const lampAndCall = (d: number) => {
      // the door lamp under its hood, the crew's intercom
      plateOn(m, "ss", U, box(d - 0.055, d + 0.055, 2.99, 3.045), -0.004, 0.035);
      field(m, "r160Marker", U, box(d - 0.04, d + 0.04, 2.998, 3.025), 0.038);
      plateOn(m, "ssBright", U, rounded(box(d - 0.062, d + 0.062, 2.545, 2.69), 0.015, 1), -0.004, 0.02);
    };
    if (cab) m.scope("cab window", () => {
      const [d0, d1] = CAB_SIDE.d, [y0, y1] = CAB_SIDE.y;
      plateOn(m, "frameSilver", U, rounded(box(d0 - 0.04, d1 + 0.04, y0 - 0.04, y1 + 0.04), 0.05, 2), -0.004, 0.012);
      field(m, "r160Gasket", U, box(d0 - 0.01, d1 + 0.01, y0 - 0.01, y1 + 0.01), 0.0145);
      field(m, "r160Pane", U, box(d0, d1, y0, y1), 0.0175);
      plateOn(m, "ssBright", U, box(d0 - 0.005, d1 + 0.005, CAB_SIDE.rail - 0.025, CAB_SIDE.rail + 0.025), 0.01, 0.03);
      plateOn(m, "ssBright", U, box(d1 - 0.03, d1 + 0.012, y0, y1), 0.01, 0.027);
      number(3.0);
      // behind the window the roundel, the grab iron and the door lamp
      roundel(m, U, 0.88, 2.35, 0.19, -s, false);
      grab(m, "ssBright", on(U, 0.84, 2.6), on(U, 0.84, 2.78), U.n, 0.045, 0.011);
      plateOn(m, "ss", U, box(0.79, 0.9, 2.99, 3.045), -0.004, 0.035);
      field(m, "r160Marker", U, box(0.805, 0.885, 2.998, 3.025), 0.038);
    });
    else m.scope("front number and logo", () => plate(0.475, 1));
    m.scope("rear number and logo", () => plate(L - 0.51, -1));
    m.scope("door lamp", () => lampAndCall(L - 0.965));
    // the end's own number low by each corner: 1 in front, 2 behind
    m.scope("end numbers", () => {
      for (const [d, t] of [[0.3, "1"], [L - 0.3, "2"]] as const) {
        plateOn(m, "mask", D, box(d - 0.036, d + 0.036, 1.18, 1.275), -0.004, 0.005);
        lettering(m, "numberWhite", D, t, d + s * 0.022, -s, 1.198, 0.058, 0.044, 0, 0.011, 0.008);
      }
    });
  });
}

// --- the roof ------------------------------------------------------------------------------------

/** The ribbed roof, flush with it the two air conditioners' hatches, and the car's number in front of the first. */
function roof(m: MeshBuilder, number: string): void {
  const q = (mat: string, d0: number, d1: number, z0: number, z1: number, p: number) => onRoof(m, mat, box(d0, d1, z0, z1), p);
  const span = (e: number, a: number, c: number): Pt => (e > 0 ? [a, c] : [L - c, L - a]);
  m.scope("ribs", () => {
    for (let i = 0; i < 17; i++) {
      const z = 0.045 + i * 0.082, over = z < AC.flap + 0.03;
      const [a, c] = over ? [AC.d[2] + 0.03, L - AC.d[2] - 0.03] : [0.66, L - 0.66];
      for (const s of [1, -1]) q("r160Rib", a, c, Math.min(s * z, s * (z + 0.02)), Math.max(s * z, s * (z + 0.02)), 0.004);
    }
  });
  m.scope("joints", () => { for (const d of [CAP, L - CAP - 0.014, 0.64, L - 0.654]) q("r160Seam", d, d + 0.014, -1.42, 1.42, 0.005); });
  for (const e of [1, -1]) m.scope("air conditioner", () => {
    const on1 = (mat: string, a: number, c: number, z0: number, z1: number, p: number) => { const [d0, d1] = span(e, a, c); q(mat, d0, d1, z0, z1, p); };
    const both = (mat: string, a: number, c: number, z0: number, z1: number, p: number) => { on1(mat, a, c, z0, z1, p); on1(mat, a, c, -z1, -z0, p); };
    const [a, mid, c] = AC.d;
    on1("r160Plate", a, c, -AC.flap, AC.flap, 0.006);
    // the seams: round the hatches, between them, along the flaps
    both("r160Seam", a, c, AC.flap, AC.flap + 0.02, 0.008);
    both("r160Seam", a, c, AC.half, AC.half + 0.014, 0.009);
    for (const d of [a, mid, 3.42, c]) on1(d === 3.42 ? "ssDark" : "r160Seam", d, d + 0.016, -AC.flap, AC.flap, 0.0095);
    // the walkway's dark matting: along the middle, and round the fan
    on1("r160Tread", 1.93, c - 0.05, -0.14, 0.14, 0.012);
    both("r160Tread", 0.8, 1.93, 0.5, 0.63, 0.012);
    on1("r160Tread", 1.82, 1.93, -0.5, 0.5, 0.012);
    m.scope("fan", () => {
      const [d0, d1] = span(e, 0.9, 1.74);
      onRoof(m, "ssDark", rounded(box(d0 - 0.02, d1 + 0.02, -0.44, 0.44), 0.3, 4), 0.012);
      onRoof(m, "r160Mesh", rounded(box(d0, d1, -0.42, 0.42), 0.29, 4), 0.015);
      both("r160Crate", 0.95, 1.69, 0.13, 0.15, 0.018);
      for (const d of [1.1, 1.31, 1.52]) on1("r160Crate", d, d + 0.018, -0.13, 0.13, 0.018);
    });
    // four rows of long louvres on either side, the punched flaps outside them
    m.scope("louvres", () => {
      for (let g = 0; g < 4; g++) {
        const d = 0.82 + g * 0.37;
        for (let i = 0; i < 5; i++) both("r160Slot", d, d + 0.31, 0.68 + i * 0.066, 0.716 + i * 0.066, 0.0095);
        for (let i = 0; i < 2; i++) for (let k = 0; k < 2; k++) both("r160Slot", d + 0.02 + k * 0.15 + i * 0.05, d + 0.11 + k * 0.15 + i * 0.05, 1.13 + i * 0.06, 1.155 + i * 0.06, 0.0095);
      }
      // the latches along the plain hatch
      for (const d of [2.6, 2.95, 3.2, 3.75, 4.05]) both("r160Slot", d, d + 0.1, 1.07, 1.12, 0.0095);
    });
    m.scope("markings", () => {
      both("r160Hazard", 0.72, 0.755, 0.17, 0.48, 0.012);
      both("r160Hazard", 0.72, 0.755, 0.65, 0.98, 0.012);
      for (let i = 0; i < 4; i++) { both("mask", 0.72, 0.755, 0.2 + i * 0.075, 0.235 + i * 0.075, 0.015); both("mask", 0.72, 0.755, 0.68 + i * 0.075, 0.715 + i * 0.075, 0.015); }
    });
  });
  m.scope("roof number", () => {
    // read by someone standing ahead of the car: the figures' feet towards the front
    const g = figurePieces(number, 0.27, 0.19, 0.028, 0.056);
    for (const q of g.pieces) onRoof(m, "r160Seam", q.map((p): Pt => [0.3 + p[1], g.width / 2 - p[0]]), 0.005);
  });
}

// --- the car -------------------------------------------------------------------------------------

export function nycR160(params?: ParamValues): MeshBuilder {
  const u = resolveParams(R160_PARAMS, params).unit as R160Car;
  const m = new Builder({ ...INTERIOR_PALETTE, ...CARBODY_PALETTE, ...R160_PAL });
  const b = r160Section(), leaves: SliceDoorway[] = [1, -1].flatMap((s) => doorSpans().map(([d0, d1]) => ({ s, d0, d1, y0: R160_DOOR.y[0], y1: R160_DOOR.y[1] })));
  m.scope("body", () => {
    m.scope("shell", () => drawShell(m, b, R160_X, (_d, k) => (k === 0 ? "under" : k < 4 ? "ss" : "r160Roof"), () => [], leaves));
    sides(m, b, u);
    m.scope("roof", () => roof(m, R160_NUMBER[u]));
    const panes: SliceDoorway[] = [1, -1].flatMap((s) => WIN.c.map((c) => ({ s, d0: L / 2 + c - WIN.half, d1: L / 2 + c + WIN.half, y0: WIN.y[0], y1: WIN.y[1] })));
    sliceCabin(m, b, R160_X, 0.5, L - 0.5, leaves, panes);
  });
  m.scope("front end", () => (u === "cabCar" ? r160CabEnd(m, 1) : r160InnerEnd(m, 1)));
  m.scope("rear end", () => r160InnerEnd(m, -1));
  m.scope("underfloor", () => r160Underfloor(m));
  m.scope("running gear", () => R160_TRUCK_D.forEach((d, i) => m.scope(`truck ${i + 1}`, () => m.bogie(() => r160Truck(m, R160_X(d), i === 0 ? 1 : -1)))));
  return m;
}

/** The distant model: the section with its belt, the cab end's black field and windscreen, the three windows, the trucks and the boxes between them. */
export function nycR160Lod(params?: ParamValues): MeshBuilder {
  const cab = (resolveParams(R160_PARAMS, params).unit as R160Car) === "cabCar";
  const end = (x: number) => ({ tip: [[0.92, x]] as Array<readonly [number, number]> });
  const face = (mat: string): LodBand[] => [[0.92, R160_CROWN, mat]];
  const body: UnitBody = {
    y0: 0.92, hw: [[0.92, 1.48], [R160_BELT, 1.51], [R160_EAVE, 1.43], [3.41, 1.12], [R160_CROWN, 0.3]],
    side: [[0.92, R160_EAVE, "ss"], [R160_EAVE, R160_CROWN, "r160Roof"]], roof: "r160Roof",
    front: cab
      ? { ...end(R160_X(0)), paint: [[0.92, 1.38, "r160Cab"], [1.38, R160_CROWN, "mask"]], windows: [{ u: [CAB_SCREEN[0]![0], CAB_SCREEN[2]![0]], y: [CAB_SCREEN[0]![1], CAB_SCREEN[2]![1]], mat: LOD_GLASS }] }
      : { ...end(R160_X(0)), paint: face("r160End") },
    rear: { ...end(R160_X(L)), paint: face("r160End") },
    windows: WIN.c.map((c) => ({ u: [R160_X(L / 2 + c + WIN.half), R160_X(L / 2 + c - WIN.half)] as const, y: [WIN.y[0], WIN.y[1]] as const, mat: LOD_GLASS })),
  };
  const parts = [...bogieParts(R160_TRUCK_D.map((d) => [R160_X(d), 1.45] as const), 0.92), underPart(R160_X(3.68), R160_X(L - 3.68), 0.45, 0.92, 1.24)];
  return fitUnit({ palette: { ...CARBODY_PALETTE, ...R160_PAL }, bodies: [body], parts }, 100);
}
