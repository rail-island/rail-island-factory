// The front of the JNR C62 (jnrC62.ts): the smokebox with its plain domed door, brass handle and number plate, the
// two headlamps, the chimney, the smoke deflectors whose foot follows the running board down to the beam, the silver
// swallow of C62 2, and the front deck with the feedwater heater, drums, rail, marker lamps, steps and coupler.

import type { Vec3 } from "./meshCore.ts";
import { ngon } from "./meshBuilder.ts";
import { across } from "./inDhrBParts.ts";
import { C62, mark, onSide, pad, pipe, ribbon, seam, sheet, strap, turned } from "./jnrC62Parts.ts";
import type { Pt, Steam } from "./steamParts.ts";

const B = C62.boiler;
const Z = C62.deflector;

/** C62 2's stainless swallow, traced from the photograph of its right deflector: (rearward, up) from its middle in metres, one convex piece a line. */
const SWALLOW: ReadonlyArray<ReadonlyArray<Pt>> = [
  // the head and breast
  [[-0.31, 0.075], [-0.33, 0.045], [-0.25, 0.0], [-0.2, 0.0], [-0.2, 0.05], [-0.28, 0.085]],
  [[-0.2, 0.05], [-0.2, 0.0], [-0.23, -0.03], [-0.13, -0.07], [-0.02, 0.01], [-0.04, 0.05]],
  // the upper wing: two feathers swept back
  [[-0.2, 0.05], [-0.2, 0.115], [-0.13, 0.125], [-0.04, 0.05]],
  [[-0.2, 0.115], [-0.13, 0.125], [0.2, 0.085], [0.24, 0.06], [-0.02, 0.09]],
  // the tail's long streamers
  [[-0.04, 0.05], [-0.02, 0.025], [0.3, 0.005], [0.2, 0.03]],
  [[-0.02, 0.022], [-0.06, -0.02], [0.31, -0.075], [0.18, -0.03]],
  // the lower wing curling forward and back
  [[-0.23, -0.03], [-0.255, -0.06], [-0.19, -0.105], [-0.13, -0.07]],
  [[-0.19, -0.105], [-0.13, -0.07], [-0.03, -0.108], [0.2, -0.12], [-0.05, -0.135]],
];

function swallow(t: Steam, s: number): void {
  for (const piece of SWALLOW) {
    const pts: Vec3[] = [];
    for (let i = 1; i + 1 < piece.length; i++) for (const p of [piece[0]!, piece[i]!, piece[i + 1]!]) pts.push([t.X(1.33 + p[0]), 2.93 + p[1] * 1.08, s * (Z + 0.012)]);
    t.m.facets("stainless", pts, [0, 0, s]);
  }
}

function deflectors(t: Steam): void {
  // the board's slope is the plate's foot
  const outline: Pt[] = [[0.66, 1.2], [0.66, 3.06], [1.05, 3.5], [2.66, 3.54], [2.76, 3.44], [2.76, 2.28], [1.68, 2.28], [0.86, 1.2]];
  const hole: Pt[] = [[1.8, 2.41], [2.71, 2.41], [2.71, 2.81], [1.8, 2.81]];
  const pieces: Pt[][] = [
    [[0.66, 1.2], [0.66, 2.28], [1.68, 2.28], [0.86, 1.2]],
    [[0.66, 2.28], [0.66, 3.06], [1.05, 3.5], [1.8, 3.519], [1.8, 2.28]],
    [[1.8, 2.28], [1.8, 2.41], [2.71, 2.41], [2.71, 2.28]],
    [[1.8, 2.81], [1.8, 3.519], [2.66, 3.54], [2.71, 3.49], [2.71, 2.81]],
    [[2.71, 2.28], [2.71, 3.49], [2.76, 3.44], [2.76, 2.28]],
  ];
  for (const s of [-1, 1]) {
    t.m.scope("smoke deflectors", () => {
      sheet(t, "sheet", s, pieces, [outline, hole], Z - 0.016, Z);
      // its frame round the opening, the welded seams
      for (const [a, b] of [[[1.77, 2.395], [2.74, 2.395]], [[1.77, 2.825], [2.74, 2.825]], [[1.785, 2.41], [1.785, 2.81]]] as Array<[Pt, Pt]>) seam(t, "seam", s, a, b, Z + 0.003, 0.02);
      seam(t, "seam", s, [0.67, 2.86], [1.77, 2.86], Z + 0.003, 0.012);
      seam(t, "seam", s, [0.67, 1.86], [1.02, 1.5], Z + 0.003, 0.012);
      // stays to the smokebox at the top and the middle
      for (const [x, y, z] of [[1.25, 3.33, 0.6], [2.5, 3.33, 0.6], [1.3, 2.62, 0.88]] as Vec3[]) t.m.rod("cast", [t.X(x), y, s * z], [t.X(x), y, s * (Z - 0.012)], 0.02, 4, false);
      // shade in the opening, with the pipe that crosses it
      mark(t, "shade", s, [[1.72, 2.3], [2.92, 2.3], [2.92, 2.92], [1.72, 2.92]], 0.93);
      t.cylX("castLight", 1.7, 2.9, s * 0.98, 2.62, 0.035, 5, false);
      // the upright rail on its front edge
      pipe(t, "handrail", onSide(s, [[0.665, 1.3, Z + 0.004], [0.58, 1.33, Z + 0.004], [0.58, 2.2, Z + 0.004], [0.665, 2.23, Z + 0.004]]), 0.016, 4);
    });
    t.m.scope("swallow", () => swallow(t, s));
  }
}

function smokebox(t: Steam): void {
  const m = t.m;
  m.scope("smokebox", () => {
    // rolled over at the front to the door's seat, the rivet ring where it joins the boiler
    turned(t, "smokebox", 0, B.y, [[1.09, 0.78], [1.1, 0.845], [1.16, B.r], [B.joint, B.r]], 28, 0);
    strap(t, "castLight", 0, B.y, B.joint - 0.03, 0.06, B.r + 0.01, 28);
  });
  m.scope("smokebox door", () => {
    turned(t, "door", 0, B.y, [[0.968, 0.2], [0.995, 0.5], [1.035, 0.68], [1.06, 0.745]], 22, 1);
    turned(t, "castLight", 0, B.y, [[1.06, 0.745], [1.062, 0.77], [1.095, 0.785]], 22, 0);
    // the hinges on the engine's left, their straps reaching over the door
    for (const y of [3.05, 2.42]) {
      pad(t, "castLight", -1, 0.975, 1.06, y - 0.028, y + 0.028, 0.48, 0.8);
      pad(t, "castLight", -1, 0.99, 1.14, y - 0.06, y + 0.06, 0.79, 0.85);
    }
  });
  m.scope("door handle", () => {
    // the brass wheel with its four spokes and the drop arm under it
    const [y, X] = [2.68, t.X(0.925)];
    t.cylX("brass", 0.9, 0.97, 0, y, 0.035, 6);
    m.tube("brass", "x", 0, y, 0.09, 0.064, X, X + 0.012, 10);
    for (const [a, r] of [[0.7, 0.2], [2.44, 0.2], [3.84, 0.2], [5.58, 0.2], [4.71, 0.28]] as Pt[]) {
      m.rod("brass", [X + 0.006, y, 0], [X + 0.006, y + r * Math.sin(a), r * Math.cos(a)], a === 4.71 ? 0.02 : 0.015, 4, false);
    }
  });
  m.scope("front number plate", () => {
    t.box("brass", 0.965, 1.03, 2.97, 3.23, -0.345, 0.345);
    t.endPlate(1, 0.965, 3.03, C62.number, 0.14);
  });
  m.scope("saddle", () => {
    // the smokebox's flared foot over the deck, and the dark casting carrying it between the cylinders
    const foot: Pt[] = [[-0.92, 1.72], [0.92, 1.72], [0.66, 2.16], [-0.66, 2.16]];
    across(t, "sheet", foot, 1.13, 1.17);
    t.box("frame", 1.17, 2.9, 1.3, 2.05, -0.62, 0.62);
  });
  m.scope("headlamps", () => {
    // the big lamp on its bracket, C62 2's smaller one beside it on the right
    t.box("cast", 1.12, 1.36, 3.5, 3.66, -0.09, 0.09);
    turned(t, "lampBody", 0, 3.79, [[0.945, 0.2], [0.99, 0.205], [1.36, 0.185], [1.42, 0.12]], 14, -1);
    turned(t, "lampRim", 0, 3.79, [[0.944, 0.168], [0.945, 0.2]], 14, 0);
    lens(t, 0, 3.79, 0.95, 0.17, 14);
    t.box("cast", 0.95, 1.12, 3.5, 3.6, 0.28, 0.36);
    turned(t, "lampBody", 0.33, 3.7, [[0.832, 0.125], [0.87, 0.125], [1.02, 0.11], [1.09, 0.06]], 10, -1);
    lens(t, 0.33, 3.7, 0.832, 0.105, 10);
    turned(t, "lampRim", 0.33, 3.7, [[0.831, 0.105], [0.832, 0.125]], 10, 0);
    // the conduits over the smokebox's rim
    for (const s of [-1, 1]) {
      const arc: Vec3[] = [];
      for (let k = 0; k <= 3; k++) {
        const a = Math.PI / 2 - 0.12 - k * 0.34;
        arc.push([1.22, B.y + 0.93 * Math.sin(a), s * 0.93 * Math.cos(a)]);
      }
      pipe(t, "castLight", arc, 0.02, 4);
    }
  });
}

/** A lamp's lens: a shallow dome in its rim. */
function lens(t: Steam, z: number, y: number, x: number, r: number, n: number): void {
  turned(t, "lampHead", z, y, [[x - 0.012, r * 0.5], [x, r]], n, 1);
}

function chimney(t: Steam): void {
  const m = t.m;
  const [x, top] = [2.24, 3.98];
  m.emit("smoke", [t.X(x), top, 0], 0.27);
  m.scope("chimney", () => {
    const ring = (r: number) => ngon(16, r, 0, t.X(x), 0);
    m.loft("smokebox", ring(0.36), 3.48, ring(0.3), 3.66, false);
    m.loft("smokebox", ring(0.3), 3.66, ring(0.315), 3.86, false);
    m.loft("smokebox", ring(0.315), 3.86, ring(0.36), 3.9, false);
    m.prism("smokebox", ring(0.36), 3.9, top, false);
    // the open mouth
    m.loft("smokebox", ring(0.36), top, ring(0.27), top - 0.012, false);
    m.cap("shade", ring(0.27), top - 0.012);
  });
}

function deck(t: Steam): void {
  const m = t.m;
  m.scope("front beam", () => {
    // deeper between the rails, where the coupler hangs
    t.box("beam", 0.3, 0.42, 0.95, 1.13, -1.4, 1.4);
    t.box("beam", 0.27, 0.44, 0.66, 0.95, -0.62, 0.62);
    t.box("frame", 0.44, 1.8, 0.95, 1.12, -0.56, 0.56);
    t.box("board", 0.28, 1.0, 1.12, 1.18, -1.36, 1.36);
    for (const s of [-1, 1]) {
      // the red marker lamps let into the beam
      turned(t, "castLight", s * 1.05, 1.03, [[0.24, 0.066], [0.24, 0.1], [0.3, 0.1]], 8, 0);
      turned(t, "marker", s * 1.05, 1.03, [[0.215, 0.035], [0.241, 0.066]], 8, 1);
      // the steps under the beam's ends
      t.sideBox("cast", s, 0.42, 0.46, 0.38, 0.95, 1.18, 1.22);
      for (const y of [0.74, 0.38]) t.sideBox("cast", s, 0.36, 0.66, y - 0.025, y, 1.12, 1.4);
    }
  });
  m.scope("coupler", () => {
    // the automatic coupler: head and turned-over jaw, its lifting bar and the two brake hoses
    const y = C62.coupler;
    t.box("knuckle", 0.18, 0.4, y - 0.09, y + 0.09, -0.12, 0.12);
    t.box("knuckle", 0.0, 0.18, y - 0.17, y + 0.17, -0.2, 0.06);
    t.box("knuckle", 0.02, 0.13, y - 0.13, y + 0.13, 0.06, 0.2);
    pipe(t, "handrail", [[0.25, 1.05, -1.22], [0.2, 1.07, -1.12], [0.2, 1.07, 0.0], [0.17, 1.02, 0.06]], 0.013, 4);
    pipe(t, "hose", [[0.27, 1.02, 0.36], [0.16, 1.0, 0.36], [0.13, 0.74, 0.35], [0.17, 0.5, 0.31]], 0.034, 5);
    pipe(t, "hose", [[0.27, 0.92, -0.42], [0.18, 0.9, -0.42], [0.15, 0.62, -0.4], [0.19, 0.42, -0.35]], 0.026, 4);
  });
  m.scope("deck rail", () => {
    for (const s of [-1, 1]) {
      pipe(t, "handrail", onSide(s, [[0.32, 1.18, 0.32], [0.32, 1.4, 0.34], [0.32, 1.4, 0.98]]), 0.016, 4);
      pipe(t, "handrail", onSide(s, [[0.3, 1.0, 1.42], [0.24, 1.08, 1.42], [0.24, 1.42, 1.4], [0.3, 1.46, 1.3], [0.31, 1.4, 0.95]]), 0.016, 4);
      pad(t, "handrail", s, 0.31, 0.335, 1.18, 1.39, 0.92, 0.945);
    }
  });
  m.scope("feedwater heater", () => {
    // the heater's long box across the deck, a drum behind its ends on each side
    t.box("sheet", 0.52, 1.06, 1.18, 1.73, -0.74, 0.74);
    m.facets("seam", [[t.X(0.516), 1.64, -0.73], [t.X(0.516), 1.64, 0.73], [t.X(0.516), 1.66, 0.73], [t.X(0.516), 1.64, -0.73], [t.X(0.516), 1.66, 0.73], [t.X(0.516), 1.66, -0.73]], [1, 0, 0]);
    for (const s of [-1, 1]) {
      turned(t, "castGloss", s * 1.03, 1.55, [[0.78, 0.17], [0.85, 0.245], [1.24, 0.245]], 12);
      pipe(t, "cast", onSide(s, [[1.2, 1.6, 1.02], [1.5, 1.75, 0.98], [1.62, 2.1, 0.92]]), 0.05, 5);
      pad(t, "cast", s, 0.5, 0.52, 1.36, 1.58, 0.3, 0.36);
    }
  });
}

/** The board's foot at the front: the slope under each deflector and the white edge that runs down it to the beam. */
function slope(t: Steam): void {
  t.m.scope("running board front", () => {
    for (const s of [-1, 1]) {
      const [a, b] = s > 0 ? [0.98, 1.36] : [-1.36, -0.98];
      ribbon(t, "board", [[1.0, 1.36], [1.7, 2.262]], 0.04, a!, b!);
      // on C62 2 the white edge turns down the beam's end
      pad(t, "lining", s, 0.28, 0.345, 0.95, 1.139, 1.38, C62.board.half);
    }
  });
}

/** Everything ahead of the boiler. */
export function drawC62Front(t: Steam): void {
  smokebox(t);
  chimney(t);
  deflectors(t);
  deck(t);
  slope(t);
}
