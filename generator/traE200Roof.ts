// The roof of Taiwan Railway's E200, E300 and E400 (traE200.ts): an open well between the gutters with the
// two single-arm pantographs, the high-voltage gear and the inclined grilles, and on each cab roof the air
// conditioner, the pair of horns and the two small gratings with an aerial.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { rect, singleArm, surfaceDecal, type Place } from "./czElectricKit.ts";
import { block, side } from "./vehicleParts.ts";
import { along, CROWN, fan, GUTTER, HUMP, PANTO, quad } from "./traE200Shape.ts";

const DECK = GUTTER.deck;

/** A white shedded post insulator: `sheds` wide skirts on a core. */
function sheds(m: MeshBuilder, x: number, z: number, y0: number, y1: number, r: number, n: number, mat = "porcelain"): void {
  const p = (y1 - y0) / n, core = ngon(6, r * 0.42, 0, x, z), rim = ngon(6, r, 0, x, z);
  for (let i = 0; i < n; i++) {
    const y = y0 + p * i;
    m.loft(mat, core, y, rim, y + p * 0.42, false);
    m.loft(mat, rim, y + p * 0.42, core, y + p, i === n - 1);
  }
}

function pantographs(m: MeshBuilder): void {
  // the front one folded, the rear one raised; each knee points to the middle of the roof
  for (const e of [1, -1]) m.scope(e > 0 ? "front pantograph" : "rear pantograph", () => {
    m.scope("feet", () => { for (const dx of [-0.5, 0.5]) for (const z of [-0.45, 0.45]) sheds(m, e * PANTO.x + dx, z, DECK, PANTO.base, 0.14, 1); });
    singleArm(m, { xc: e * PANTO.x, roofY: DECK, baseY: PANTO.base, h: e, raised: e < 0, lower: PANTO.lower, upper: PANTO.upper, ownInsulators: true });
  });
}

/** The inclined grille on side s: a wedge open to the middle, its three slatted panels, the triangular ends. */
function hump(m: MeshBuilder, s: number): void {
  const [x0, x1] = HUMP.x, [fz, fy] = HUMP.foot, [hz, hy] = HUMP.head, [bz, by] = HUMP.back;
  const P = (x: number, z: number, y: number): Vec3 => [x, y, s * z];
  const n: Vec3 = [0, fz - hz, s * (hy - fy)];
  m.facets("creamDark", quad(P(x0, fz, fy), P(x1, fz, fy), P(x1, hz, hy), P(x0, hz, hy)), n);
  m.facets("creamDark", quad(P(x0, hz, hy), P(x1, hz, hy), P(x1, bz, by), P(x0, bz, by)), [0, 1, -s]);
  m.facets("creamDark", quad(P(x0, bz, by), P(x1, bz, by), P(x1, bz, DECK), P(x0, bz, DECK)), [0, 0, -s]);
  for (const [x, d] of [[x0, -1], [x1, 1]] as const) m.facets("creamDark", fan([P(x, fz, DECK), P(x, fz, fy), P(x, hz, hy), P(x, bz, by), P(x, bz, DECK)]), [d, 0, 0]);
  const len = Math.hypot(fz - hz, hy - fy), nz = (hy - fy) / len, ny = (fz - hz) / len;
  // t up the slope, 0 at the gutter
  const on: Place = (x, t, d) => P(x, fz + (hz - fz) * t + nz * d, fy + (hy - fy) * t + ny * d);
  const w = (x1 - x0) / 3;
  for (let i = 0; i < 3; i++) {
    const a = x0 + i * w + 0.035, b = x0 + (i + 1) * w - 0.035;
    m.scope(`grille ${i + 1}`, () => {
      surfaceDecal(m, "louvre", on, n, [rect(a, 0.07, b, 0.93)], 0.004);
      surfaceDecal(m, "slat", on, n, Array.from({ length: 7 }, (_, k) => rect(a, 0.13 + k * 0.115, b, 0.16 + k * 0.115)), 0.012);
    });
  }
}

function highVoltage(m: MeshBuilder): void {
  m.scope("insulators", () => {
    // the breaker's row, a low pair, the bushing with its red cap and the tall arrester
    for (const [x, z, h, r, n] of [[0.25, 0.62, 0.3, 0.13, 2], [0.62, 0.62, 0.3, 0.15, 2], [1.0, 0.62, 0.3, 0.13, 2], [1.43, 0.62, 0.26, 0.15, 1], [2.1, 0.55, 0.26, 0.17, 1], [0.4, -0.35, 0.34, 0.15, 2], [1.2, -0.35, 0.34, 0.15, 2]] as const) sheds(m, x, z, DECK, DECK + h, r, n);
    sheds(m, 2.62, 0.62, DECK, 3.78, 0.13, 3);
    m.prism("capRed", ngon(10, 0.085, 0, 2.62, 0.62), 3.78, 3.83);
    sheds(m, 2.93, 0.62, DECK, 3.86, 0.1, 4, "porcelainPale");
  });
  m.scope("breaker", () => {
    m.rod("iron", [0.25, 3.73, 0.62], [1.0, 3.73, 0.62], 0.05, 6);
    m.rod("iron", [0.62, 3.74, 0.62], [0.4, 3.76, -0.35], 0.018, 5);
    m.rod("iron", [0.4, 3.77, -0.35], [1.2, 3.77, -0.35], 0.045, 6);
    block(m, "iron", 1.34, 1.52, 3.66, 3.72, 0.54, 0.7);
    m.rod("iron", [1.0, 3.73, 0.62], [2.62, 3.85, 0.62], 0.014, 5);
    m.rod("iron", [2.62, 3.85, 0.62], [2.93, 3.87, 0.62], 0.014, 5);
  });
  // the long busbar tubes, painted like the body, from the pantographs to the breaker
  m.scope("busbars", () => {
    m.rod("busbar", [-3.0, 3.99, 0.1], [-0.12, 3.99, 0.1], 0.033, 6);
    m.rod("busbar", [0.1, 3.99, 0.1], [2.95, 3.99, 0.1], 0.033, 6);
    m.rod("iron", [-0.12, 3.99, 0.1], [0.1, 3.99, 0.1], 0.015, 5);
    for (const x of [-2.6, -0.4, 0.4, 2.6]) sheds(m, x, 0.1, DECK, 3.955, 0.12, 1);
    m.rod("iron", [2.93, 3.87, 0.62], [2.9, 3.98, 0.12], 0.012, 5);
    for (const e of [-1, 1]) m.rod("iron", [e * 2.95, 3.98, 0.1], [e * 3.16, PANTO.base + 0.03, 0.3], 0.014, 5);
  });
  // the filter case on the left side of the front half, the blowers' covers over the machine room
  m.scope("cases", () => {
    const q: Ring = [[1.75, -0.68], [2.75, -0.68], [2.75, -1.2], [1.75, -1.2]], t: Ring = [[1.82, -0.74], [2.68, -0.74], [2.68, -1.14], [1.82, -1.14]];
    m.prism("cream", q, DECK, 3.74, false);
    m.loft("creamDark", q, 3.74, t, 3.79);
    block(m, "roofTan", -4.95, -4.6, DECK, 3.62, -1.1, 1.1);
    block(m, "roofTan", 4.6, 4.95, DECK, 3.62, -1.1, 1.1);
  });
}

function cabRoof(m: MeshBuilder, e: number): void {
  const X = (a: number, b: number): [number, number] => along(e, a, b);
  // the air conditioner, a barred intake at either side
  m.scope("air conditioner", () => {
    block(m, "caseCream", ...X(5.735, 6.385), 3.76, 4.075, -0.58, 0.58);
    for (const s of [-1, 1]) {
      const n: Vec3 = [0, 0, s], on: Place = (x, y, d) => [x, y, s * (0.58 + d)], [a, b] = X(5.78, 6.34);
      surfaceDecal(m, "louvre", on, n, [rect(a, 3.86, b, 4.05)], 0.004);
      surfaceDecal(m, "creamDark", on, n, [...[1, 2, 3, 4, 5, 6].map((k) => rect(a + k * 0.08 - 0.004, 3.86, a + k * 0.08 + 0.004, 4.05)), ...[3.922, 3.985].map((y) => rect(a, y - 0.004, b, y + 0.004))], 0.008);
    }
  });
  m.scope("horns", () => {
    for (const [l, r, len] of [[-0.16, 0.112, 0.48], [0.1, 0.076, 0.4]] as const) {
      const z = -e * l * -1, y = 4.0, q = (k: number): Ring => ngon(8, k, 0, z, y), f = 7.05;
      const part = (r0: number, x0: number, r1: number, x1: number): void => { if (e > 0) m.sweep("hornTan", "x", q(r0), x0, q(r1), x1, false); else m.sweep("hornTan", "x", q(r1), -x1, q(r0), -x0, false); };
      part(0.03, f - len, 0.045, f - 0.16); part(0.045, f - 0.16, r, f);
      m.facets("hornTan", fan(ngon(8, 0.03, 0, z, y)).map(([a, b]): Vec3 => [e * (f - len), b, a]), [-e, 0, 0]);
      // the dark throat, and the mouth's inner flare
      m.facets("louvre", fan(ngon(8, r * 0.5, 0, z, y)).map(([a, b]): Vec3 => [e * (f - 0.06), b, a]), [e, 0, 0]);
      const o = ngon(8, r, 0, z, y), i = ngon(8, r * 0.5, 0, z, y);
      const ring: Vec3[] = [];
      for (let k = 0; k < 8; k++) { const j = (k + 1) % 8; ring.push(...quad([e * f, o[k]![1], o[k]![0]], [e * f, o[j]![1], o[j]![0]], [e * (f - 0.06), i[j]![1], i[j]![0]], [e * (f - 0.06), i[k]![1], i[k]![0]])); }
      m.scope("mouth", () => m.facets("hornTan", ring, [e, 0, 0]));
      block(m, "hornTan", ...X(f - len + 0.05, f - len + 0.12), CROWN - 0.03, y - 0.02, z - 0.025, z + 0.025);
    }
  });
  // a small grating on four legs either side, one with a round aerial
  m.scope("gratings", () => {
    for (const s of [-1, 1]) {
      const [z0, z1] = side(s, 0.42, 0.82), y = 3.9;
      block(m, "ironDark", ...X(6.52, 6.98), y, y + 0.018, z0, z1);
      for (const x of [6.55, 6.95]) block(m, "caseCream", ...X(x - 0.015, x + 0.015), 3.72, y, ...side(s, 0.46, 0.79));
      m.prism("caseCream", ngon(8, s * e > 0 ? 0.07 : 0.095, 0, e * 6.75, s * 0.62), y + 0.018, y + (s * e > 0 ? 0.05 : 0.12));
    }
  });
}

export function traE200Roof(m: MeshBuilder): void {
  pantographs(m);
  m.scope("grilles", () => { for (const s of [-1, 1]) m.scope(s > 0 ? "right" : "left", () => hump(m, s)); });
  m.scope("high voltage", () => highVoltage(m));
  for (const e of [1, -1]) m.scope(e > 0 ? "front cab roof" : "rear cab roof", () => cabRoof(m, e));
}
