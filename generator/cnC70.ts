// China Railway's C70 open wagon and P70 covered wagon (the 70 t freight wagons of 2006): the C70's
// body, the palette and both wagons' builders and distant models. The P70's body is cnP70.ts, the
// bogies, couplers, ladders and brake gear cnC70Parts.ts, the lettering cnC70Marks.ts.
//
// The C70 (unit `open`, drawn as C70 1658252), measured through a camera fitted to its photograph
// (19 points, 1.8 px rms; bogie centres 9.21 m and the 1.83 m wheelbase give the scale), and the published figures:
// 13.976 m over the couplers, 13.0 m inside, 3.242 m wide, 3.143 m high, 23.6 t tare, 70 t, 77 m3.
// - Seven bays between slim hat-section posts at +-0.93, +-2.79 and +-4.64 m, the corners at 6.62 m.
// - Every bay but the middle one has a bottom door 1.30 m wide, 1.05 - 2.05 m up: a raised rim with cut
//   corners, the panel sunk in it and a smaller one sunk in that, two straps on lugs over the top edge,
//   a bar across their feet and the latches on the sill. The end bays' doors stand 0.21 m inwards.
// - Two braces over each door lean to a gap under the top chord; the outer one reaches 0.15 m lower.
// - The middle bay: a wide door leaf and a narrow one, the locking post between them, two strap hinges
//   on each outer edge, the number on the sill under them.
// - Each end three deep ribs at 1.39, 1.92 and 2.44 m between the corner posts (the next wagon in P70
//   0201654's photograph shows a whole end), a plain sheet under them.
// - A ladder of five rungs at each side's right-hand end, over the sill; a step of its own under the sill.
// No photograph shows the hand brake's end: the wheel stands where the P70 has it.
//
// Metres, +X forward, +Y up, +Z right; sides and ends are drawn as cnC70Parts.ts describes.

import { MeshBuilder, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import { resolveParams, type ParamValues } from "./design.ts";
import { paint } from "./dieselParts.ts";
import { block } from "./vehicleParts.ts";
import { US_PALETTE } from "./usHoodKit.ts";
import { WAGON_PARAMS, type WagonUnit } from "./worldWagons.ts";
import { lodRoofBox, type LodBand, type LodPart } from "./lodKit.ts";
import { bogieParts, fitUnit, underPart, type UnitBody } from "./lodUnits.ts";
import { BULK_LOOKS, LOAD_PALETTE, bulkLoads, loadLodPart } from "./loadKit.ts";
import { brace, brakeWheel, endBlock, endGear, hatPost, k6Bogie, ladder, nest, sideBlock, sillStep, underframe, upright } from "./cnC70Parts.ts";
import { emblem, loadMarks, ringMark, sideWall, stencil } from "./cnC70Marks.ts";
import { P70, buildP70 } from "./cnP70.ts";

/** The C70: half lengths over the couplers and the body, the side sheet's outer face, heights. */
export const C70 = {
  face: 13.976 / 2, body: 6.62, hw: 1.46, sill: 0.82, sillTop: 1.02, floor: 1.09, chord: 3.02, top: 3.143,
  /** Over the top chord (3.242 m) and the posts. */
  chordHw: 1.621, postHw: 1.56,
  /** The posts between the bays (u); the middle bay holds the side doors. */
  posts: [-4.64, -2.79, -0.93, 0.93, 2.79, 4.64],
  /** The bottom doors' centres (u). */
  doors: [-5.42, -3.69, -1.85, 1.85, 3.69, 5.42],
  centre: 9.21 / 2,
  number: "1658252",
};

const INK = "#e8e4d8";

function palette(unit: WagonUnit): Record<string, MaterialSpec> {
  const open = unit === "open";
  return {
    ...US_PALETTE,
    wgBody: paint(open ? "#524d4a" : "#2b2b2d", 0.8),
    wgInk: paint(INK, 0.6),
    ...(open ? LOAD_PALETTE : {}),
    wgShade: paint(open ? "#443f3c" : "#232325", 0.85),
    wgDark: paint(open ? "#2f2b29" : "#19191a", 0.9),
    // posts and braces, and the edges whose paint is rubbed or dusty: lighter in the photographs
    wgEdge: paint(open ? "#5f5955" : "#343437", 0.75),
    wgWorn: paint(open ? "#756e68" : "#4b4946", 0.8),
    // the upper slopes of the P70's pressings, where the dust lies
    wgDust: paint("#45423f", 0.85),
    wgHatch: paint("#403e3b", 0.8),
    // the P70's roof, paler than its sides
    wgRoof: paint("#3a3a3c", 0.8),
    // the number under the C70's doors, yellowed with the sill's rust
    wgInkOld: paint("#b5a98b", 0.8),
    underframe: paint("#2b2827", 0.9),
    wheel: paint("#4a4440", 0.7),
    steel: paint("#8a837a", 0.5),
    knuckle: paint("#3d3835", 0.75),
    spring: paint("#564f4a", 0.7),
    k6: paint("#3f3835", 0.85),
    k6Edge: paint("#544c46", 0.8),
    brake: paint("#2f2c2a", 0.85),
    coupler: paint("#4a4340", 0.7),
    rail: paint(open ? "#5f5955" : "#3b3b3e", 0.7),
    tread: paint("#85807a", 0.45),
  };
}

// ---------------------------------------------------------------------------
// The C70 open wagon

function buildC70(m: MeshBuilder): void {
  const c = C70;
  const L = c.body;
  underframe(m, L - 0.02, c.hw, c.floor, c.centre, c.sill, c.sill + 0.01);
  m.scope("body", () => {
    m.scope("floor", () => block(m, "wgBody", -L + 0.04, L - 0.04, c.floor - 0.05, c.floor, -c.hw + 0.03, c.hw - 0.03));
    for (const e of [-1, 1]) m.scope(e > 0 ? "front end" : "rear end", () => c70End(m, e));
    brakeWheel(m, 1, L + 0.09, -0.62, 2.62, 0.95);
    for (const s of [-1, 1]) m.scope(s > 0 ? "right side" : "left side", () => c70Side(m, s));
  });
  // the loads on the floor (docs/models/loads.md): coal, iron ore, grain, stone or sand heaped to a ridge over the top chord
  bulkLoads(m, [0, c.floor, 0], (mat) => m.scope("heap", () => {
    const q: Ring = [[-c.hw + 0.04, c.floor], [c.hw - 0.04, c.floor], [c.hw - 0.04, c.top - 0.06], [0.5, c.top + 0.22], [-0.5, c.top + 0.22], [-c.hw + 0.04, c.top - 0.06]];
    m.sweep(mat, "x", q, -L + 0.05, q, L - 0.05);
  }));
  m.scope("trucks", () => {
    m.scope("front truck", () => k6Bogie(m, c.centre));
    m.scope("rear truck", () => k6Bogie(m, -c.centre));
  });
  for (const e of [1, -1]) endGear(m, e, L, c.face, c.sill);
}

function c70End(m: MeshBuilder, e: number): void {
  const c = C70;
  const L = c.body;
  endBlock(m, "wgBody", e, L - 0.04, L, c.sill, c.chord, -c.hw + 0.03, c.hw - 0.03);
  // three deep ribs, worn along their upper slope
  const w = c.hw - 0.05;
  const rib = (x0: number, y0: number, x1: number, y1: number, mat: string): void => {
    m.quad(mat, [e * (L + x0), y0, e * w], [e * (L + x0), y0, -e * w], [e * (L + x1), y1, -e * w], [e * (L + x1), y1, e * w]);
  };
  for (const y of [1.39, 1.92, 2.44]) {
    rib(0, y - 0.1, 0.085, y - 0.05, "wgDark");
    rib(0.085, y - 0.05, 0.085, y + 0.05, "wgBody");
    rib(0.085, y + 0.05, 0, y + 0.1, "wgWorn");
  }
  // the end sill's sheet, its foot turned out under the coupler
  endBlock(m, "wgEdge", e, L, L + 0.03, c.sill + 0.01, 1.03, -c.hw + 0.05, c.hw - 0.05);
  endBlock(m, "wgEdge", e, L, L + 0.08, 1.03, 1.05, -c.hw + 0.05, c.hw - 0.05);
  // the corner posts and the top chord between the sides' chords
  for (const u of [-c.hw - 0.01, c.hw - 0.05]) endBlock(m, "wgEdge", e, L - 0.05, L + 0.095, c.sill + 0.005, c.chord - 0.002, u, u + 0.06);
  endBlock(m, "wgEdge", e, L - 0.06, L + 0.06, c.chord, c.top, -c.hw + 0.05, c.hw - 0.05);
}

function c70Side(m: MeshBuilder, s: number): void {
  const c = C70;
  const L = c.body;
  sideBlock(m, "wgBody", s, -L, L, c.sill, c.chord, c.hw - 0.03, c.hw);
  m.scope("top chord", () => {
    sideBlock(m, "wgEdge", s, -L - 0.06, L + 0.06, c.chord, c.top, c.hw - 0.05, c.chordHw);
    sideBlock(m, "wgBody", s, -L + 0.06, L - 0.06, c.chord - 0.045, c.chord, c.hw, c.postHw + 0.015);
    // the hooks for the load's ropes
    for (let i = 0; i < 12; i++) {
      const u = -L + 0.44 + (i * (2 * L - 0.88)) / 11;
      sideBlock(m, "wgShade", s, u - 0.02, u + 0.02, c.chord - 0.13, c.chord - 0.04, c.hw - 0.005, c.hw + 0.07);
    }
  });
  m.scope("side sill", () => sideBlock(m, "wgBody", s, -L, L, c.sill, c.sillTop, c.hw, c.hw + 0.018));
  m.scope("posts", () => {
    for (const u of c.posts) {
      hatPost(m, "wgEdge", s, u, 0.13, c.sill + 0.005, c.chord - 0.045, c.hw - 0.01, c.postHw);
      sideBlock(m, "wgWorn", s, u - 0.02, u + 0.02, c.sill + 0.03, c.chord - 0.06, c.postHw - 0.005, c.postHw + 0.008);
    }
  });
  m.scope("bottom doors", () => c.doors.forEach((u) => bottomDoor(m, s, u)));
  m.scope("side doors", () => c70Doors(m, s));
  ladder(m, s, 6.2, 6.57, 1.1, 2.74, 5, c.hw, c.hw + 0.12, [1.16, 1.93, 2.7]);
  sillStep(m, s, 6.27, 6.57, 0.4, c.sill, c.hw + 0.018);
  m.scope("lettering", () => c70Marks(m, s));
}

/** A bottom door about u on side s: the nested pressing, its straps on their lugs, and the latches on the sill. */
function bottomDoor(m: MeshBuilder, s: number, u: number): void {
  const c = C70;
  const hw = c.hw, yc = 1.56;
  nest(m, s, u, yc, [
    [0.65, 0.49, 0.06, hw, "wgBody"],
    [0.64, 0.48, 0.06, hw + 0.05, "wgEdge"],
    [0.585, 0.425, 0.08, hw + 0.055, "wgEdge"],
    [0.545, 0.385, 0.08, hw + 0.022, "sunk"],
    [0.385, 0.3, 0.05, hw + 0.026, "wgBody"],
    [0.35, 0.255, 0.05, hw + 0.004, "sunk"],
    [0.345, 0.25, 0.05, hw + 0.004, "wgBody"],
  ]);
  for (const d of [-0.455, 0.455]) {
    sideBlock(m, "wgEdge", s, u + d - 0.026, u + d + 0.026, 1.06, 2.12, hw + 0.05, hw + 0.085);
    // the lug over the top edge with its pin, and the strap's foot
    sideBlock(m, "wgEdge", s, u + d - 0.05, u + d + 0.05, 2.085, 2.16, hw, hw + 0.1);
    m.rod("wgEdge", [s * (u + d - 0.085), 2.122, s * (hw + 0.065)], [s * (u + d + 0.085), 2.122, s * (hw + 0.065)], 0.028, 6);
    sideBlock(m, "wgEdge", s, u + d - 0.045, u + d + 0.045, 1.14, 1.21, hw + 0.06, hw + 0.1);
    // the latch on the sill: its plate, the bolt across and the handle
    sideBlock(m, "wgEdge", s, u + d - 0.085, u + d + 0.085, 0.925, 0.985, hw + 0.01, hw + 0.06);
    sideBlock(m, "wgEdge", s, u + d - 0.02, u + d + 0.02, 0.875, 1.03, hw + 0.03, hw + 0.08);
  }
  sideBlock(m, "wgEdge", s, u - 0.41, u + 0.41, 1.155, 1.195, hw + 0.03, hw + 0.072);
  sideBlock(m, "wgEdge", s, u + 0.1, u + 0.2, 0.93, 0.975, hw + 0.01, hw + 0.05);
  // the two braces over the door, the outer one reaching lower
  const out = u < 0 ? -1 : 1;
  const a = hw - 0.01, b = hw + 0.06;
  brace(m, s, u + out * 0.8, 1.92, u + out * 0.15, c.chord - 0.05, 0.07, a, b);
  brace(m, s, u - out * 0.62, 2.07, u - out * 0.08, c.chord - 0.05, 0.07, a, b);
}

/** The middle bay's two door leaves on side s: the wide one left of the locking post, the narrow one right of it. */
function c70Doors(m: MeshBuilder, s: number): void {
  const c = C70;
  const hw = c.hw, yc = 2.03, hh = 0.935;
  const leaf = (u0: number, u1: number): void => {
    const u = (u0 + u1) / 2, w = (u1 - u0) / 2;
    nest(m, s, u, yc, [
      [w, hh, 0.07, hw, "wgBody"],
      [w - 0.01, hh - 0.01, 0.07, hw + 0.045, "wgEdge"],
      [w - 0.06, hh - 0.06, 0.08, hw + 0.05, "wgEdge"],
      [w - 0.09, hh - 0.09, 0.08, hw + 0.022, "sunk"],
      [w - 0.14, hh - 0.18, 0.05, hw + 0.024, "wgBody"],
      [w - 0.17, hh - 0.22, 0.05, hw + 0.004, "sunk"],
      [w - 0.175, hh - 0.225, 0.05, hw + 0.004, "wgBody"],
    ]);
  };
  leaf(-0.845, 0.02);
  leaf(0.205, 0.845);
  // the locking post between the leaves, its two catches and the handle at its foot
  sideBlock(m, "wgEdge", s, 0.045, 0.18, 1.06, c.chord - 0.05, hw - 0.01, hw + 0.085);
  for (const y of [1.5, 2.42]) sideBlock(m, "wgDark", s, 0.0, 0.05, y - 0.05, y + 0.05, hw + 0.03, hw + 0.1);
  m.rod("wgDark", [s * 0.1, 1.1, s * (hw + 0.105)], [s * 0.52, 1.1, s * (hw + 0.085)], 0.02, 6);
  sideBlock(m, "wgDark", s, 0.085, 0.14, 0.86, 1.16, hw + 0.085, hw + 0.11);
  // the strap hinges on the outer edges
  for (const e of [-1, 1])
    for (const y of [1.43, 2.62]) {
      sideBlock(m, "wgEdge", s, e > 0 ? 0.62 : -0.86, e > 0 ? 0.86 : -0.62, y - 0.035, y + 0.035, hw + 0.03, hw + 0.08);
      upright(m, "wgDark", [[s * e * 0.845, s * (hw + 0.02)], [s * e * 0.9, s * (hw + 0.02)], [s * e * 0.9, s * (hw + 0.094)], [s * e * 0.845, s * (hw + 0.094)]], y - 0.08, y + 0.08);
    }
}

function c70Marks(m: MeshBuilder, s: number): void {
  const c = C70;
  const w = sideWall(s, c.hw + 0.004);
  stencil(m, "wgInk", w, "C", -6.47, 2.57, 0.22, 0.14, 0, 0.042);
  stencil(m, "wgInk", w, "70", -6.3, 2.57, 0.13, 0.08, 0.024, 0.027);
  // the number, split by the brace
  stencil(m, "wgInk", w, c.number.slice(0, 2), -6.47, 2.225, 0.215, 0.125, 0.0);
  stencil(m, "wgInk", w, c.number.slice(2), -5.87, 2.225, 0.215, 0.125, 0.034);
  emblem(m, "wgInk", w, -5.53, 2.665, 0.135);
  // the load marks: load, tare, volume, the inside measures, length factor
  loadMarks(m, [w, w, w, w, w], 5.2, [2.575, 2.475, 2.375, 2.275, 2.175], 0.07, ["70t", "23.6t", "77m", "13x2.9x2", "1.3"]);
  ringMark(m, "wgInk", w, 5.67, 2.205, 0.05, 0.038, 10);
  // the number again on the sill, either side of the locking post's foot
  const low = sideWall(s, c.hw + 0.022);
  stencil(m, "wgInkOld", low, "C", -0.72, 0.85, 0.13, 0.08, 0, 0.024);
  stencil(m, "wgInkOld", low, "70", -0.62, 0.85, 0.08, 0.05, 0.016, 0.017);
  stencil(m, "wgInkOld", low, c.number.slice(0, 3), -0.47, 0.85, 0.13, 0.08, 0.022, 0.024);
  stencil(m, "wgInkOld", low, c.number.slice(3), 0.27, 0.85, 0.13, 0.08, 0.022, 0.024);
  // the end numbers: 1 at the hand brake's end (+X), 2 at the other, and the ring under each
  const end2 = s > 0 ? "2" : "1", end1 = s > 0 ? "1" : "2";
  stencil(m, "wgInk", w, end2, -6.46, 1.24, 0.09, 0.055, 0, 0.018);
  ringMark(m, "wgInk", w, -6.43, 1.15, 0.045, 0.03, 10);
  stencil(m, "wgInk", w, end1, 6.36, 1.28, 0.09, 0.055, 0, 0.018);
  ringMark(m, "wgInk", w, 6.39, 1.2, 0.045, 0.03, 10);
}

// ---------------------------------------------------------------------------
// The design's builders

export function buildCnC70(v?: ParamValues): MeshBuilder {
  const unit = resolveParams(WAGON_PARAMS, v).unit as WagonUnit;
  const m = new MeshBuilder(palette(unit));
  if (unit === "open") buildC70(m);
  else buildP70(m);
  return m;
}

export function buildCnC70Lod(v?: ParamValues): MeshBuilder {
  const unit = resolveParams(WAGON_PARAMS, v).unit as WagonUnit;
  const open = unit === "open";
  const L = open ? C70.body : P70.body;
  const y0 = open ? C70.sill : P70.sill;
  const hw = open ? C70.hw + 0.06 : P70.hw + 0.06;
  const crown = P70.eaves + P70.rise + 0.03;
  // the open wagon: its box closed at the top chord in the dark of its inside, the loads heaped
  // to a ridge over it hidden load parts on its floor (docs/models/loads.md)
  const side: LodBand[] = open ? [[y0, C70.top, "wgBody"]] : [[y0, crown, "wgBody"]];
  const body: UnitBody = open
    ? { y0, hw: [[y0, hw], [C70.top, hw]], side, roof: "wgDark", front: { tip: [[y0, L]] }, rear: { tip: [[y0, -L]] } }
    : { y0, hw: [[y0, hw], [P70.eaves, hw], [P70.eaves + 0.42, 1.05], [crown, 0.3]], side, roof: "wgBody", front: { tip: [[y0, L]] }, rear: { tip: [[y0, -L]] } };
  const centre = open ? C70.centre : P70.centre;
  const parts: LodPart[] = [...bogieParts([[centre, 1.15], [-centre, 1.15]], y0), underPart(-centre + 1.2, centre - 1.2, 0.72, y0, 0.3)];
  if (open) for (const look of BULK_LOOKS) parts.push(loadLodPart(look.commodities, C70.floor, { draw: (m) => m.scope("heap", () => lodRoofBox(m, look.mat, -L + 0.05, L - 0.05, C70.hw - 0.04, 0.5, C70.top, C70.top + 0.22)) }));
  return fitUnit({ palette: palette(unit), bodies: [body], parts }, 100);
}
