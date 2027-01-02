// The roof equipment of one SS4G section (cnSs4.ts), placed through the cameras solved for cnSs4Body.ts: SS4 1081,
// 0844 and 0849 show the left side of their near sections, SS4 1072 and the far section of 1081 the right side.
// x ahead of the coupler plane between the sections:
//
// - on the cab's roof the air conditioner (13.92 - 14.64 m), two horns and an aerial ahead of it;
// - the single-arm pantograph, hinged at 11.5 m, its knee reaching forward over the cab's rear edge (13.3 m);
// - two louvred resistor hoods, each over one half of the roof: left 9.61 - 10.54 m, right 5.87 - 6.75 m, 0.65 m high;
// - a low louvred box behind the left one, a shorter one on the right;
// - the 25 kV line on red-brown post insulators along the left, the voltage transformer's tall insulator, the
//   main breaker and the arrester along the right, grey covers between them.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { singleArm } from "./czElectricKit.ts";
import { CROWN, EDGE } from "./cnSs4Body.ts";
import { fan, inset, pipe, ringOn } from "./cnSs4Kit.ts";
import { block } from "./vehicleParts.ts";

const DECK = EDGE - 0.02;
/** The pantograph's base: its middle and the height of its frame. */
export const PANTO_X = 12;
const PANTO_Y = 4.45;
/** The resistor hoods: [x0, x1], and the side they stand on. */
export const HOODS = { left: [9.61, 10.54], right: [5.87, 6.75], top: 4.72 } as const;

/** A post insulator: sheds on a core, a steel cap. */
function post(m: MeshBuilder, x: number, z: number, y1: number, r = 0.045, sheds = 3, y0 = DECK): void {
  m.prism("insulator", ngon(4, r, 0, x, z), y0, y1, false);
  const step = (y1 - y0 - 0.06) / sheds;
  for (let i = 0; i < sheds; i++) {
    const y = y0 + 0.05 + step * i;
    m.loft("insulator", ngon(6, r * 1.9, 0, x, z), y, ngon(6, r * 1.1, 0, x, z), y + step * 0.5, false);
    m.cap("insulator", ngon(6, r * 1.9, 0, x, z), y, false);
  }
  m.prism("steel", ngon(6, r * 0.8, 0, x, z), y1 - 0.005, y1 + 0.035);
}

/** A louvred opening in a face at z, looking out over side s: the dark field and its slats, in a frame. */
function louvres(m: MeshBuilder, s: number, z: number, x0: number, x1: number, y0: number, y1: number, n: number): void {
  const out: Vec3 = [0, 0, s];
  const quad = (mat: string, xa: number, xb: number, ya: number, da: number, yb: number, db: number): void =>
    fan(m, mat, [[xa, ya, s * (z + da)], [xb, ya, s * (z + da)], [xb, yb, s * (z + db)], [xa, yb, s * (z + db)]], out);
  quad("louvre", x0, x1, y0, 0.004, y1, 0.004);
  const p = (y1 - y0) / n;
  for (let i = 0; i < n; i++) quad("slat", x0 + 0.03, x1 - 0.03, y0 + p * (i + 0.12), 0.035, y0 + p * (i + 0.62), 0.01);
  const o: Ring = [[x0 - 0.018, y0 - 0.018], [x1 + 0.018, y0 - 0.018], [x1 + 0.018, y1 + 0.018], [x0 - 0.018, y1 + 0.018]];
  ringOn(m, "slat", (x, y, d) => [x, y, s * (z + d)], out, o, inset(o, 0.036), 0, 0.04, true, true);
}

function cabRoof(m: MeshBuilder): void {
  m.scope("air conditioner", () => {
    const x0 = 13.92, x1 = 14.64, z = 0.56, y = 4.5;
    m.scope("casing", () => {
      block(m, "hood", x0, x1, DECK, y - 0.03, -z, z);
      block(m, "hoodTop", x0 - 0.02, x1 + 0.02, y - 0.035, y, -z - 0.02, z + 0.02);
    });
    for (const s of [-1, 1]) m.scope(s > 0 ? "right louvres" : "left louvres", () => louvres(m, s, z, x0 + 0.08, x1 - 0.06, 4.14, 4.42, 6));
    m.scope("front slots", () => { for (const s of [-1, 1]) fan(m, "louvre", [[x1 + 0.004, 4.2, s * 0.08], [x1 + 0.004, 4.2, s * 0.48], [x1 + 0.004, 4.37, s * 0.48], [x1 + 0.004, 4.37, s * 0.08]], [1, 0, 0]); });
  });
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right horn" : "left horn", () => {
      const z = s * 0.77, y = 4.19;
      const r = (q: number): Ring => ngon(10, q, 0, z, y);
      block(m, "hood", 14.98, 15.08, DECK, y, z - 0.04, z + 0.04);
      m.sweep("hornGreen", "x", r(0.05), 14.9, r(0.07), 15.1);
      m.sweep("brass", "x", r(0.05), 15.1, r(0.092), 15.27, false);
      fan(m, "lampDark", r(0.092).map(([a, b]): Vec3 => [15.27, b, a]), [1, 0, 0]);
    });
  m.scope("aerial", () => {
    block(m, "hood", 15.02, 15.18, DECK, 4.2, -0.42, -0.26);
    m.prism("housing", ngon(8, 0.04, 0, 15.1, -0.34), 4.19, 4.52);
    m.prism("louvre", ngon(8, 0.062, 0, 15.1, -0.34), 4.4, 4.47);
    m.cap("louvre", ngon(8, 0.062, 0, 15.1, -0.34), 4.4, false);
  });
  // the pantograph's two air hoses arch over from the cab's roof
  m.scope("air hoses", () => {
    for (const [x, z] of [[13.72, -0.62], [13.05, -0.66]] as const) pipe(m, "housing", [[x, DECK, z], [x, 4.27, z], [x - 0.07, 4.38, z + 0.03], [x - 0.2, 4.42, z + 0.07], [x - 0.42, 4.36, z + 0.12]], 0.016, 5);
  });
}

function hood(m: MeshBuilder, s: number, x0: number, x1: number): void {
  const a = s * 0.04, b = s * 1.0, y = HOODS.top;
  const z0 = Math.min(a, b), z1 = Math.max(a, b);
  block(m, "hood", x0, x1, DECK, y - 0.03, z0, z1);
  block(m, "hoodTop", x0 - 0.02, x1 + 0.02, y - 0.035, y, z0 - 0.02, z1 + 0.02);
  louvres(m, s, 1.0, x0 + 0.07, x1 - 0.07, 4.15, 4.64, 8);
  // the eyes it is lifted by
  for (const x of [x0 + 0.06, x1 - 0.06]) block(m, "housing", x - 0.02, x + 0.02, y - 0.005, y + 0.05, s * 0.9 - 0.015, s * 0.9 + 0.015);
}

function lowBox(m: MeshBuilder, s: number, x0: number, x1: number, bays: number): void {
  const a = 0, b = s * 0.72;
  block(m, "hoodPale", x0, x1, DECK, 4.5, Math.min(a, b), Math.max(a, b));
  const w = (x1 - x0) / bays;
  for (let i = 0; i < bays; i++) louvres(m, s, 0.72, x0 + i * w + 0.06, x0 + (i + 1) * w - 0.06, 4.14, 4.44, 5);
}

function leftLine(m: MeshBuilder): void {
  const posts: ReadonlyArray<readonly [number, number, number]> = [[8.6, -0.84, 4.72], [7.34, -0.87, 4.58], [6.25, -0.6, 4.76], [4.9, -0.5, 4.67], [3.2, -0.55, 4.45], [1.9, -0.58, 4.44], [0.3, -0.58, 4.38]];
  m.scope("posts", () => { for (const [x, z, y] of posts) post(m, x, z, y); });
  m.scope("busbar", () => {
    pipe(m, "cable", [[11.5, 4.5, -0.45], [10.9, 4.62, -0.5], [10.7, 4.79, -0.6], [9.5, 4.79, -0.75], [8.6, 4.755, -0.84], [7.34, 4.61, -0.87], [6.6, 4.63, -0.66], [6.45, 4.77, -0.62], [6.25, 4.79, -0.6], [5.7, 4.78, -0.56], [4.9, 4.7, -0.5], [4.55, 4.66, -0.5], [4.4, 4.5, -0.52]], 0.018, 5);
    pipe(m, "cable", [[3.7, 4.49, -0.55], [3.2, 4.48, -0.55], [1.9, 4.47, -0.58], [1.45, 4.56, -0.5]], 0.018, 5);
    pipe(m, "cable", [[0.65, 4.56, -0.5], [0.3, 4.41, -0.58], [0.2, 4.4, -0.58]], 0.018, 5);
  });
  m.scope("disconnector", () => {
    // two fat insulators under a grey head, where the line can be parted
    for (const x of [4.25, 3.75]) post(m, x, -0.55, 4.4, 0.1, 3);
    block(m, "hood", 3.62, 4.4, 4.43, 4.5, -0.63, -0.47);
  });
  m.scope("main switch", () => {
    // the blower drive's switch: a dark head on three short insulators, its arms standing up
    for (const x of [0.75, 1.05, 1.35]) post(m, x, -0.5, 4.36, 0.07, 3);
    block(m, "hood", 0.6, 1.5, 4.39, 4.5, -0.62, -0.36);
    for (const [x, t] of [[0.72, 4.62], [1.02, 4.66], [1.36, 4.6]] as const) { m.rod("louvre", [x, 4.48, -0.5], [x + 0.05, t, -0.44], 0.035, 6); m.rod("housing", [x + 0.05, t, -0.56], [x + 0.05, t, -0.34], 0.028, 6); }
  });
  m.scope("covers", () => {
    block(m, "hoodPale", 4.95, 6.05, DECK, 4.28, -1.1, -0.72);
    block(m, "roofCover", 1.95, 2.85, DECK, 4.22, -1.05, -0.5);
    block(m, "hoodPale", 0.6, 1.75, DECK, 4.25, -1.05, -0.68);
  });
}

function rightLine(m: MeshBuilder): void {
  m.scope("voltage transformer", () => {
    // the tall red insulator with its square head
    post(m, 9.95, 0.55, 4.66, 0.13, 6);
    block(m, "breaker", 9.79, 10.11, 4.64, 4.72, 0.4, 0.7);
  });
  m.scope("posts", () => { for (const [x, z, y] of [[8.75, 0.55, 4.62], [2.95, 0.55, 4.58]] as const) post(m, x, z, y); for (const x of [2.3, 1.85]) post(m, x, 0.5, 4.42, 0.1, 3); });
  m.scope("high voltage cable", () => {
    pipe(m, "cable", [[11.5, 4.5, 0.45], [11.1, 4.62, 0.5], [10.7, 4.56, 0.52], [10.4, 4.74, 0.54], [9.95, 4.76, 0.55], [9.5, 4.74, 0.55], [8.75, 4.655, 0.55], [8.3, 4.6, 0.5], [7.0, 4.6, 0.02], [5.75, 4.66, 0.02], [5.45, 4.64, 0.4]], 0.018, 5);
    pipe(m, "cable", [[4.75, 4.62, 0.5], [3.9, 4.5, 0.52], [2.95, 4.61, 0.55], [2.3, 4.47, 0.5], [1.5, 4.46, 0.5]], 0.018, 5);
  });
  m.scope("main breaker", () => {
    // a grey tank with two round heads on its frame, the arrester lying toward it
    block(m, "hood", 4.85, 5.65, DECK, 4.34, 0.2, 0.8);
    for (const x of [5.05, 5.45]) { m.rod("housing", [x, 4.44, 0.22], [x, 4.44, 0.78], 0.11, 8); m.prism("louvre", ngon(6, 0.05, 0, x, 0.5), 4.5, 4.64); }
    m.rod("insulator", [4.75, 4.5, 0.5], [3.55, 4.2, 0.5], 0.05, 6);
    for (let i = 0; i < 7; i++) { const t = 0.08 + i * 0.13; m.rod("insulator", [4.75 - 1.2 * t, 4.5 - 0.3 * t, 0.5], [4.75 - 1.2 * t - 0.045, 4.5 - 0.3 * t - 0.011, 0.5], 0.09, 7); }
  });
  m.scope("covers", () => { block(m, "hoodPale", 3.3, 4.4, DECK, 4.2, 0.72, 1.1); block(m, "roofCover", 0.6, 1.5, DECK, 4.24, 0.3, 1.0); });
}

export function roofEquipment(m: MeshBuilder, raised: boolean): void {
  m.scope("roof equipment", () => {
    m.scope("cab roof", () => cabRoof(m));
    m.scope("pantograph", () => {
      for (const dx of [-0.5, 0.5]) for (const z of [-0.45, 0.45]) post(m, PANTO_X + dx, z, PANTO_Y, 0.065, 3);
      singleArm(m, { xc: PANTO_X, roofY: CROWN, baseY: PANTO_Y, h: -1, raised, lower: 1.8, upper: 1.75, ownInsulators: true });
    });
    m.scope("left resistor hood", () => hood(m, -1, HOODS.left[0], HOODS.left[1]));
    m.scope("right resistor hood", () => hood(m, 1, HOODS.right[0], HOODS.right[1]));
    m.scope("left low box", () => lowBox(m, -1, 6.5, 8.35, 2));
    m.scope("right low box", () => lowBox(m, 1, 7.15, 8.35, 1));
    m.scope("left line", () => leftLine(m));
    m.scope("right line", () => rightLine(m));
  });
}
