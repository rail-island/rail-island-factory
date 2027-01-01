// The Golden Spike 4-4-0s' tenders (american440.ts): a wooden frame with a brass-edged deck
// wider than the tank, a low tank under a coping that flares outward, and two trucks with their
// beams and axle boxes outside the wheels. Jupiter's carries cordwood and a slatted locker behind
// red panels lettered JUPITER and C.P.R.R.; No. 119's coal, its lockers in wood, a maroon tank
// with gold lines, the numbered medallion and the vignettes at the rear corners.
// Measured as the engines (assets/american-440/SOURCES.md); the length is the published one the
// game already uses, longer than the photographs show. See docs/models/us-steam.md.

import { ngon } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { lodPolygon, lodRoofBox, type LodPart } from "./lodKit.ts";
import type { LocoSpec } from "./steamLoco.ts";
import type { Pt, Steam } from "./steamParts.ts";
import { AMERICAN_PALETTE, americanWheel, at, cutRect, endFace, hexa, letter, outline, oval, paint, rectPts, sideFace, turnX, type AmericanLivery, type Face } from "./american440Parts.ts";

const HEADS: [number, number] = [0, 6.8];
const AXLES = [0.95, 2.25, 4.55, 5.85];
/** The deck's ends, height and half width; the tank's ends, half width and top; the coping's top and half width there. */
const DECK = { x0: 0.12, x1: 6.5, y0: 0.94, y1: 1.14, half: 1.33 };
const TANK = { x0: 0.25, x1: 6.28, half: 1.17, top: 1.93 };
/** The coping stands on the tank behind the front well, leaning out. */
const COPING = { x0: 1.5, top: 2.3, out: 0.13 };

/** The coping's plates: both sides and the rear leaning out from the tank, with their painted boards. */
function coping(t: Steam, jupiter: boolean): void {
  const m = t.m;
  const { half, x1, top } = TANK;
  const { x0, top: y1, out } = COPING;
  const y0 = top - 0.01;
  m.scope("coping", () => {
    for (const s of [-1, 1]) {
      hexa(m, "coping", [at(t, x0, y0, s * half), at(t, x1, y0, s * half), at(t, x1 + out, y1, s * (half + out)), at(t, x0, y1, s * (half + out))],
        [at(t, x0, y0, s * (half - 0.03)), at(t, x1, y0, s * (half - 0.03)), at(t, x1 + out, y1, s * (half + out - 0.03)), at(t, x0, y1, s * (half + out - 0.03))]);
      // the board's own slanting face: v runs up it
      const l = Math.hypot(out, y1 - y0);
      const [ny, nz] = [-out / l, (y1 - y0) / l];
      const f: Face = { at: (u, v, off) => [t.X(u), y0 + ((y1 - y0) * v) / l + ny * off, s * (half + (out * v) / l + nz * off)], n: [0, ny, s * nz], reads: -s };
      const mid = (x0 + x1) / 2;
      if (jupiter) {
        outline(m, "panel", f, cutRect(x0 + 0.08, x1 - 0.05, 0.03, l - 0.03, 0.06), 0.014, 0.004);
        paint(m, "lining", f, cutRect(x0 + 0.16, x1 - 0.13, 0.065, l - 0.065, 0.12), 0.004);
        paint(m, "panel", f, cutRect(x0 + 0.175, x1 - 0.145, 0.08, l - 0.08, 0.11), 0.008);
        ["C", "P", "R", "R"].forEach((c, i) => letter(m, f, mid + (i - 1.5) * 0.4 * f.reads, l / 2 - 0.07, c, 0.14, 0.012, "plateText", 0.65, 0.15));
      } else letter(m, f, mid, l / 2 - 0.085, "UNION PACIFIC R.R.", 0.17, 0.005, "plateText", 0.72, 0.15);
      // its beading
      m.rod(jupiter ? "lining" : "brass", at(t, x0, y1, s * (half + out - 0.015)), at(t, x1 + out, y1, s * (half + out - 0.015)), 0.018, 5);
    }
    // the rear plate, in No. 119's case in the tank's maroon with a lined panel
    hexa(m, jupiter ? "coping" : "tank", [at(t, x1, y0, -half + 0.03), at(t, x1, y0, half - 0.03), at(t, x1 + out, y1, half + out - 0.03), at(t, x1 + out, y1, -half - out + 0.03)],
      [at(t, x1 - 0.03, y0, -half + 0.03), at(t, x1 - 0.03, y0, half - 0.03), at(t, x1 + out - 0.03, y1, half + out - 0.03), at(t, x1 + out - 0.03, y1, -half - out + 0.03)]);
    m.rod(jupiter ? "lining" : "brass", at(t, x1 + out - 0.015, y1, -half - out + 0.02), at(t, x1 + out - 0.015, y1, half + out - 0.02), 0.018, 5);
    if (!jupiter) {
      const l = Math.hypot(out, y1 - y0);
      const [nx, ny] = [-(y1 - y0) / l, -out / l];
      const r: Face = { at: (u, v, off) => [t.X(x1 + (out * v) / l) + nx * off, y0 + ((y1 - y0) * v) / l + ny * off, u], n: [nx, ny, 0], reads: 1 };
      outline(m, "pilotLine", r, cutRect(-half + 0.25, half - 0.25, 0.1, l - 0.1, 0.06), 0.014, 0.004);
    }
    // the plate across the front of the tank's top
    t.box("coping", x0, x0 + 0.03, y0, y1 - 0.03, -half + 0.04, half - 0.04);
    t.box("black", x0 + 0.03, x1 - 0.02, top - 0.03, top + 0.06, -half + 0.03, half - 0.03);
  });
}

/** Acanthus scrollwork on a side face about u between v0 and v1: leaves curling off a stem. */
function scrolls(t: Steam, f: Face, u: number, v0: number, v1: number, mirror: number): void {
  const h = v1 - v0;
  for (const [du, dv, a, b, turn, off] of [
    [0.03, 0.5, 0.045, 0.2, 0, 0.004], [-0.04, 0.33, 0.035, 0.13, 0.5, 0.007], [-0.04, 0.67, 0.035, 0.13, -0.5, 0.007],
    [0, 0.14, 0.045, 0.16, -0.95, 0.004], [0, 0.86, 0.045, 0.16, 0.95, 0.004], [-0.085, 0.5, 0.022, 0.07, 0, 0.004],
  ] as const) {
    const [c, d] = [Math.cos(turn), Math.sin(turn)];
    paint(t.m, "scroll", f, oval(0, 0, a, b * h / 0.66, 8).map(([p, q]): Pt => [u + mirror * (du + p * c - q * d), v0 + h * dv + p * d + q * c]), off);
  }
}

/** The painted sides and rear. */
function panels(t: Steam, jupiter: boolean): void {
  const m = t.m;
  const { x0, x1, half, top } = TANK;
  const b = DECK.y1;
  const lobed = (u0: number, u1: number, v0: number, v1: number, c: number): Pt[] => [[u0 + c, v0], [u1 - c, v0], [u1 - c * 0.85, v0 + c * 0.7], [u1, (v0 + v1) / 2 - c * 0.5], [u1, (v0 + v1) / 2 + c * 0.5], [u1 - c * 0.85, v1 - c * 0.7], [u1 - c, v1], [u0 + c, v1], [u0 + c * 0.85, v1 - c * 0.7], [u0, (v0 + v1) / 2 + c * 0.5], [u0, (v0 + v1) / 2 - c * 0.5], [u0 + c * 0.85, v0 + c * 0.7]];
  m.scope("panels", () => {
    for (const s of [-1, 1]) {
      const f = sideFace(t, s, half);
      const d = sideFace(t, s, DECK.half);
      if (jupiter) {
        for (const v of [b + 0.06, top - 0.07]) paint(m, "lining", f, rectPts(1.9, x1 - 0.42, v, v + 0.018), 0.004);
        paint(m, "lining", f, lobed(2.02, x1 - 0.5, b + 0.11, top - 0.11, 0.17), 0.004);
        paint(m, "panel", f, lobed(2.04, x1 - 0.52, b + 0.127, top - 0.127, 0.165), 0.008);
        letter(m, f, (1.52 + x1) / 2, b + 0.22, "JUPITER", 0.35, 0.012, "plateText", 0.95, 0.17);
        scrolls(t, f, 1.73, b + 0.08, top - 0.08, 1);
        scrolls(t, f, x1 - 0.22, b + 0.08, top - 0.08, -1);
        // the well's side: the red shield running under the gold line
        outline(m, "lining", f, cutRect(x0 + 0.05, 1.47, b + 0.05, top - 0.05, 0.05), 0.016, 0.004);
        paint(m, "lining", f, lobed(x0 + 0.15, 1.37, b + 0.1, top - 0.1, 0.16), 0.004);
        paint(m, "panel", f, lobed(x0 + 0.17, 1.35, b + 0.117, top - 0.117, 0.155), 0.008);
        const n = 5, w = (DECK.x1 - DECK.x0) / n;
        for (let k = 0; k < n; k++) paint(m, "panel", d, cutRect(DECK.x0 + k * w + 0.05, DECK.x0 + (k + 1) * w - 0.05, DECK.y0 + 0.045, DECK.y1 - 0.055, 0.02), 0.004);
      } else {
        const mid = (x0 + x1) / 2;
        // the vermilion panel in gold lines, its medallion between scrolls
        outline(m, "lining", f, cutRect(x0 + 0.07, x1 - 0.06, b + 0.07, top - 0.06, 0.07), 0.014, 0.004);
        paint(m, "lining", f, cutRect(x0 + 0.17, x1 - 0.16, b + 0.14, top - 0.13, 0.09), 0.004);
        paint(m, "panel", f, cutRect(x0 + 0.185, x1 - 0.175, b + 0.155, top - 0.145, 0.085), 0.008);
        for (const k of [-1, 1]) { paint(m, "lining", f, [[mid + k * 0.27, b + 0.24], [mid + k * 0.66, b + 0.32], [mid + k * 0.5, b + 0.4], [mid + k * 0.27, b + 0.38]], 0.012); paint(m, "lining", f, [[mid + k * 0.27, b + 0.54], [mid + k * 0.66, b + 0.47], [mid + k * 0.5, b + 0.4], [mid + k * 0.27, b + 0.42]], 0.012); }
        paint(m, "lining", f, oval(mid, b + 0.39, 0.34, 0.27, 12), 0.016);
        paint(m, "plate", f, oval(mid, b + 0.39, 0.315, 0.245, 12), 0.02);
        letter(m, f, mid, b + 0.275, "119", 0.23, 0.024, "plateText", 0.68, 0.18);
        // the rear corner's landscape vignette
        paint(m, "lining", f, oval(x1 - 0.42, b + 0.39, 0.2, 0.23, 10), 0.012);
        paint(m, "tyreFace", f, oval(x1 - 0.42, b + 0.39, 0.175, 0.205, 10), 0.016);
        paint(m, "sash", f, [[x1 - 0.57, b + 0.37], [x1 - 0.53, b + 0.25], [x1 - 0.31, b + 0.25], [x1 - 0.27, b + 0.37], [x1 - 0.4, b + 0.49]], 0.02);
        for (const v of [DECK.y0 + 0.05, DECK.y1 - 0.075]) paint(m, "pilotLine", d, rectPts(DECK.x0 + 0.06, DECK.x1 - 0.06, v, v + 0.012), 0.004);
        for (let k = 0; k < 6; k++) paint(m, "pilotLine", d, [[0.7 + k * 1.05, 1.03], [0.78 + k * 1.05, 1.0], [0.86 + k * 1.05, 1.03], [0.78 + k * 1.05, 1.06]], 0.004);
      }
    }
    // the rear: the number large on a red field
    const r = endFace(t, -1, x1);
    if (jupiter) {
      outline(m, "lining", r, cutRect(-half + 0.08, half - 0.08, b + 0.06, top - 0.07, 0.06), 0.014, 0.004);
      paint(m, "lining", r, lobed(-0.7, 0.7, b + 0.12, top - 0.12, 0.16), 0.004);
      paint(m, "panel", r, lobed(-0.68, 0.68, b + 0.137, top - 0.137, 0.155), 0.008);
      letter(m, r, 0, b + 0.225, "60", 0.34, 0.012, "plateText", 0.75, 0.17);
    } else {
      paint(m, "lining", r, cutRect(-half + 0.07, half - 0.07, b + 0.08, top - 0.07, 0.1), 0.004);
      paint(m, "panel", r, cutRect(-half + 0.088, half - 0.088, b + 0.098, top - 0.088, 0.095), 0.008);
      for (const k of [-1, 1]) { paint(m, "lining", r, oval(k * 0.83, b + 0.39, 0.16, 0.22, 10), 0.012); paint(m, "plate", r, oval(k * 0.83, b + 0.39, 0.14, 0.2, 10), 0.016); }
      letter(m, r, 0, b + 0.21, "119", 0.37, 0.012, "plateText", 0.72, 0.18);
    }
  });
}

/** A locker with a lid sloping from its middle, slatted across. */
function locker(t: Steam, x0: number, x1: number, y0: number, y1: number, half: number, slats: number): void {
  const m = t.m;
  t.section("crate", x0, x1, [[-half, y0], [half, y0], [half, y1], [0, y1 + 0.1], [-half, y1]]);
  for (const s of [-1, 1]) for (let k = 0; k < slats; k++) {
    const x = x0 + ((k + 0.5) * (x1 - x0)) / slats;
    const [a, b] = [x - 0.03, x + 0.03];
    hexa(m, "crate", [at(t, a, y1 - 0.005, s * (half + 0.03)), at(t, b, y1 - 0.005, s * (half + 0.03)), at(t, b, y1 + 0.1, s * 0.01), at(t, a, y1 + 0.1, s * 0.01)],
      [at(t, a, y1 + 0.025, s * (half + 0.03)), at(t, b, y1 + 0.025, s * (half + 0.03)), at(t, b, y1 + 0.13, s * 0.01), at(t, a, y1 + 0.13, s * 0.01)]);
  }
}

/** Fuel and lockers on top: cordwood stacked lengthwise either side of the slatted locker, or the coal before the tool box. */
function load(t: Steam, jupiter: boolean): void {
  const m = t.m;
  if (jupiter) {
    m.scope("wood", () => {
      t.box("wood", 0.42, 3.9, TANK.top + 0.05, 2.12, -1.06, 1.06);
      for (const s of [-1, 1]) for (let row = 0; row < 1; row++) for (let j = 0; j < 4; j++) for (let i = 0; i < 4 - row; i++) {
        const r = 0.078 + ((i * 5 + j) % 3) * 0.008;
        const z = s * (0.58 + i * 0.155 + row * 0.08), y = 2.18 + row * 0.13 + ((i * 7 + j * 3) % 3) * 0.01;
        const x = 0.46 + j * 0.86 + ((i * 3 + row + j) % 4) * 0.02;
        const ring = ngon(6, r, (i + j) * 0.3, z, y);
        m.sweep((i + j + row) % 2 ? "wood" : "woodEnd", "x", ring, t.X(x + 0.82), ring, t.X(x));
      }
    });
    m.scope("locker", () => locker(t, 0.7, 3.3, TANK.top + 0.04, 2.42, 0.46, 8));
  } else {
    // the lockers: a low one at the front, the full-width tool box across the rear
    m.scope("locker", () => { locker(t, 0.32, 0.92, TANK.top - 0.02, 2.2, 0.85, 3); });
    m.scope("tool box", () => { locker(t, 4.75, 6.1, TANK.top + 0.05, 2.42, 1.1, 5); });
  }
  m.scope("water hatch", () => {
    const x = jupiter ? 5.3 : 4.35;
    t.cylY("black", x, 0, TANK.top + 0.05, jupiter ? 2.34 : 2.3, 0.27, 10);
  });
}

/** One truck: the beam outside its wheels from axle box to axle box, deep in the middle, the bolster and springs; drawn with its turning unit. */
function truck(t: Steam, b: { x0: number; x1: number }, jupiter: boolean): void {
  const m = t.m;
  const [a0, a1] = AXLES.filter((x) => x > b.x0 && x < b.x1) as [number, number];
  const mid = (a0 + a1) / 2;
  for (const s of [-1, 1]) {
    const beam: Pt[] = [[a0 - 0.1, 0.48], [a0 + 0.22, 0.34], [a1 - 0.22, 0.34], [a1 + 0.1, 0.48], [a1 + 0.1, 0.62], [a0 - 0.1, 0.62]];
    m.slab("truck", beam.map(([x, y]) => at(t, x, y, s * 1.02)), [0, 0, -s * 0.09]);
    const f = sideFace(t, s, 1.02);
    outline(m, jupiter ? "white" : "steel", f, rectPts(mid - 0.14, mid + 0.14, 0.38, 0.58), 0.014, 0.004);
    for (const x of [a0, a1]) {
      // the axle box, its lid sloping out at the foot
      hexa(m, "truck", [at(t, x - 0.1, 0.3, s * 1.015), at(t, x + 0.1, 0.3, s * 1.015), at(t, x + 0.1, 0.57, s * 1.015), at(t, x - 0.1, 0.57, s * 1.015)],
        [at(t, x - 0.09, 0.32, s * 1.19), at(t, x + 0.09, 0.32, s * 1.19), at(t, x + 0.09, 0.53, s * 1.13), at(t, x - 0.09, 0.53, s * 1.13)]);
      const lid = (u: number, v: number): Vec3 => at(t, x + u, 0.32 + v, s * (1.195 - (v / 0.21) * 0.06));
      if (jupiter) m.facets("white", [lid(-0.05, 0.05), lid(0.05, 0.05), lid(0.05, 0.16), lid(-0.05, 0.05), lid(0.05, 0.16), lid(-0.05, 0.16)], [0, 0.2, s]);
    }
    // the spring under the bolster's end
    for (const x of [mid - 0.1, mid + 0.1]) t.cylY("steel", x, s * 0.965, 0.6, 0.86, 0.055, 7, false);
    t.sideBox("truck", s, mid - 0.22, mid + 0.22, 0.84, 0.93, 0.55, 1.06);
  }
  t.box("truck", mid - 0.16, mid + 0.16, 0.5, 0.72, -0.95, 0.95);
}

/** What the distant tender adds to the kit's tank, deck and trucks: the flared coping, the painted side panels and the load over them. */
export function tenderLodParts(livery: AmericanLivery, X: (x: number) => number): LodPart[] {
  const jupiter = livery === "jupiter";
  const { half, x1, top } = TANK;
  const [h, xe] = [half + COPING.out, x1 + COPING.out];
  return [
    { draw: (m) => m.scope("coping", () => {
      for (const s of [-1, 1]) lodPolygon(m, "coping", [[X(COPING.x0), top, s * half], [X(x1), top, s * half], [X(xe), COPING.top, s * h], [X(COPING.x0), COPING.top, s * h]], [0, -0.3, s]);
      lodPolygon(m, jupiter ? "coping" : "tank", [[X(x1), top, -half], [X(x1), top, half], [X(xe), COPING.top, h], [X(xe), COPING.top, -h]], [-1, -0.3, 0]);
      lodPolygon(m, "coping", [[X(COPING.x0), top, -half], [X(COPING.x0), top, half], [X(COPING.x0), COPING.top, h], [X(COPING.x0), COPING.top, -h]], [1, 0, 0]);
      lodPolygon(m, "black", [[X(COPING.x0), COPING.top - 0.02, -h], [X(COPING.x0), COPING.top - 0.02, h], [X(xe), COPING.top - 0.02, h], [X(xe), COPING.top - 0.02, -h]], [0, 1, 0]);
    }) },
    { draw: (m) => m.scope("panels", () => {
      const [a, b] = jupiter ? [2.1, x1 - 0.55] : [TANK.x0 + 0.2, x1 - 0.2];
      for (const s of [-1, 1]) lodPolygon(m, "panel", [[X(a), 1.28, s * (half + 0.015)], [X(b), 1.28, s * (half + 0.015)], [X(b), 1.8, s * (half + 0.015)], [X(a), 1.8, s * (half + 0.015)]], [0, 0, s]);
    }) },
    { draw: (m) => m.scope("locker", () => lodRoofBox(m, "crate", X(jupiter ? 3.3 : 6.1), X(jupiter ? 0.7 : 4.75), jupiter ? 0.5 : 1.1, 0.25, top, 2.52)) },
  ];
}

export function american440TenderSpec(livery: AmericanLivery): LocoSpec {
  const jupiter = livery === "jupiter";
  return {
    title: "Golden Spike 4-4-0 tender",
    palette: AMERICAN_PALETTE[livery],
    heads: HEADS,
    beams: { front: false, rear: false },
    prisms: [
      { name: "deck", x0: DECK.x0, x1: DECK.x1, half: [[DECK.half, DECK.y0], [DECK.half, DECK.y1]], mat: "sill" },
      { name: "tank", x0: TANK.x0, x1: TANK.x1, half: [[TANK.half, DECK.y1 - 0.01], [TANK.half, TANK.top]], mat: "tank" },
    ],
    ...(jupiter ? {} : { coal: { x0: 1.0, x1: 4.7, y: TANK.top - 0.02, half: 1.1, rise: 0.5 } }),
    bogies: [{ x0: 0.5, x1: 2.7, y: 0.5, own: true }, { x0: 4.1, x1: 6.3, y: 0.5, own: true }],
    drawOnTruckFrame: (t, b) => truck(t, b, jupiter),
    gear: { wheels: AXLES.map((x) => ({ x, d: 0.838, spokes: 0 })), engines: [], cylinderZ: 1.0, reference: 0, wheelMaterial: "wheel", ownWheel: americanWheel(livery, () => 0) },
    lamps: { front: [], rear: [[TANK.x1 - 0.12, COPING.top - 0.04, 0.8]] },
    extras: (t) => {
      const m = t.m;
      panels(t, jupiter);
      coping(t, jupiter);
      load(t, jupiter);
      // the deck's boards and brass edge, and the timbers under it
      m.scope("deck edge", () => {
        for (const s of [-1, 1]) {
          t.sideBox("brass", s, DECK.x0 - 0.012, DECK.x1 + 0.012, DECK.y1 - 0.035, DECK.y1 + 0.016, DECK.half - 0.03, DECK.half + 0.014);
          t.sideBox("wood", s, DECK.x0 + 0.02, DECK.x1 - 0.02, DECK.y1 - 0.004, DECK.y1 + 0.01, TANK.half - 0.02, DECK.half - 0.03);
          t.sideBox("frame", s, 0.3, 6.4, 0.76, DECK.y0 + 0.004, 0.36, 0.5);
        }
        t.box("black", 2.95, 3.75, 0.5, DECK.y0 + 0.008, -0.62, 0.62);
      });
      // grab irons and steps at the corners
      m.scope("steps", () => {
        for (const s of [-1, 1]) {
          m.rod("smokebox", at(t, TANK.x0 - 0.03, 1.3, s * 1.1), at(t, TANK.x0 - 0.03, 1.85, s * 1.1), 0.014, 5);
          for (const x of [6.36]) {
            for (const u of [x - 0.13, x + 0.1]) t.sideBox("smokebox", s, u, u + 0.03, 0.44, DECK.y0 + 0.004, 1.24, 1.27);
            t.sideBox("wood", s, x - 0.14, x + 0.14, 0.42, 0.45, 1.13, 1.3);
          }
        }
      });
      // the low step across the rear between the corner irons (No. 119), red
      if (!jupiter) t.box("panel", 6.46, 6.52, 0.36, 0.456, -1.28, 1.28);
      // the rear sill with its link-and-pin drawhead and chains, the front drawbar
      m.scope("rear beam", () => {
        t.box("sill", DECK.x1 - 0.02, DECK.x1 + 0.1, 0.78, DECK.y1 - 0.01, -DECK.half + 0.02, DECK.half - 0.02);
        t.box("knuckle", DECK.x1 + 0.09, 6.74, 0.76, 1.0, -0.13, 0.13);
        t.box("knuckle", 6.7, 6.8, 0.73, 1.03, -0.17, 0.17);
        t.cylY("steel", 6.72, 0, 1.0, 1.12, 0.025, 6);
        const slot = endFace(t, -1, 6.8);
        paint(m, "soot", slot, rectPts(-0.1, 0.1, 0.83, 0.93), 0.004);
        for (const s of [-1, 1]) turnX(t, s * 0.55, 0.9, [[6.72, 0, "steel"], [6.72, 0.035, "steel"], [6.58, 0.035, "steel"]], 6);
      });
      m.scope("drawbar", () => t.box("black", 0, 0.32, 0.82, 0.935, -0.12, 0.12));
    },
  };
}
