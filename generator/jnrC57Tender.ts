// The C57's 12-17 tender: a flat-sided tank with rounded upper corners over a deep sill, the coal
// heaped inside its sides, on the D51 tender's plate-framed trucks and with its rear end
// (jnrD51Tender.ts). Lengths are metres from the drawbar rearward, y up from the rail top.

import type { LocoSpec } from "./steamLoco.ts";
import { mirrored, type Pt, type Steam } from "./steamParts.ts";
import { pipe, sidePlate, turned } from "./deSteam01Parts.ts";
import { shifted } from "./jnrD51Parts.ts";
import { L as D51_TENDER, rear, truck } from "./jnrD51Tender.ts";
import { C57_ENGINE, C57_LENGTH, C57_NUMBERS, c57Palette, type C57Variant } from "./jnrC57Parts.ts";

const L = C57_LENGTH - C57_ENGINE;
const AXLES = [1.2, 2.7, 4.7, 6.2];
const TANK = [0.62, 6.65] as const;
const FOOT = 1.2, TOP = 3.11, HALF = 1.4;
/** The water deck behind the coal, the tank's height between its raised sides. */
const DECK = 2.88, BACK = 5.2;

function body(t: Steam): void {
  const m = t.m;
  m.scope("tank", () => {
    t.section("paint", TANK[0], TANK[1], mirrored([[HALF, FOOT], [HALF, DECK]]));
    for (const s of [-1, 1]) {
      sidePlate(t, "paint", s, [[TANK[0], DECK], [TANK[1], DECK], [TANK[1], TOP - 0.17], [TANK[1] - 0.05, TOP - 0.05], [TANK[1] - 0.17, TOP], [TANK[0] + 0.2, TOP], [TANK[0] + 0.06, TOP - 0.05], [TANK[0], TOP - 0.17]], HALF - 0.04, HALF);
      t.sideBox("seam", s, TANK[0], TANK[1] + 0.012, FOOT - 0.02, FOOT + 0.025, HALF - 0.01, HALF + 0.014);
      for (const x of [2.45, 4.5]) t.sideBox("seam", s, x, x + 0.012, FOOT + 0.04, TOP - 0.02, HALF - 0.01, HALF + 0.003);
    }
  });
  m.scope("coal", () => {
    t.box("paint", BACK, BACK + 0.05, DECK, TOP + 0.1, -HALF + 0.05, HALF - 0.05);
    const w = HALF - 0.05;
    const st: Array<[number, number, number]> = [[0.95, 2.98, 0.08], [1.5, 3.04, 0.3], [2.6, 3.06, 0.34], [3.8, 3.04, 0.26], [BACK, 2.98, 0.12]];
    const ring = (i: number): Pt[] => { const [, y, h] = st[i]!; const j = i % 2 ? 0.1 : -0.08; return [[-w, DECK - 0.02], [w, DECK - 0.02], [w, y], [w * 0.55, y + h * (0.8 + j)], [j, y + h], [-w * 0.55, y + h * (0.8 - j)], [-w, y]]; };
    for (let i = 0; i + 1 < st.length; i++) m.sweep("coal", "x", ring(i), t.X(st[i]![0]), ring(i + 1), t.X(st[i + 1]![0]), i === 0 || i + 2 === st.length);
    t.box("fitting", 0.88, 0.92, DECK, TOP + 0.06, -w, w);
  });
  m.scope("water hatches", () => {
    t.box("fitting", 5.65, 6.3, DECK, DECK + 0.1, -0.75, 0.75);
    for (const z of [-0.36, 0.36]) t.box("seam", 5.7, 6.25, DECK + 0.1, DECK + 0.13, z - 0.33, z + 0.33);
  });
  m.scope("tender front", () => {
    t.box("fitting", TANK[0] - 0.05, TANK[0] + 0.01, 1.3, 2.5, -0.55, 0.55);
    t.box("dark", TANK[0] - 0.056, TANK[0] - 0.04, 1.4, 1.95, -0.32, 0.32);
    t.box("black", 0.03, TANK[0], 1.13, 1.2, -1.2, 1.2);
    t.box("black", 0.008, 0.6, 0.82, 0.98, -0.14, 0.14);
    for (const s of [-1, 1]) {
      pipe(t, "rail", [[0.72, 2.75, s * 1.39], [0.72, 2.75, s * 1.44], [0.72, 1.4, s * 1.44], [0.72, 1.4, s * 1.39]], 0.018, 5);
      for (const y of [0.42, 0.76]) t.sideBox("fitting", s, 0.4, 0.74, y, y + 0.03, 1.1, 1.34);
      for (const x of [0.4, 0.71]) t.sideBox("fitting", s, x, x + 0.03, 0.42, 1.1, 1.18, 1.22);
    }
  });
  m.scope("underframe", () => {
    // the deep channel sill, the pipe along it
    t.box("black", 0.3, TANK[1] + 0.04, 0.98, FOOT - 0.02, -1.34, 1.34);
    for (const s of [-1, 1]) {
      t.sideBox("fitting", s, 0.3, TANK[1] + 0.03, 0.96, 0.985, 1.3, 1.38);
      t.sideBox("frame", s, 0.5, 6.6, 0.78, 0.98, 0.42, 0.5);
      pipe(t, "rail", [[0.7, 0.92, s * 1.3], [6.4, 0.92, s * 1.3]], 0.022, 5);
    }
    turned(t, "black", [[3.25, 0.17], [3.85, 0.17], [3.92, 0.08]], 0.5, 0.74, 10);
  });
}

const GEAR: LocoSpec["gear"] = { wheels: AXLES.map((x) => ({ x, d: 0.86, spokes: 8 })), engines: [], cylinderZ: 1.0, reference: 0, wheelMaterial: "wheel", outerFacesOnly: true, treadMat: "tread" };

export function c57Tender(v: C57Variant): LocoSpec {
  return {
    title: "JNR C57 tender", palette: c57Palette(v), heads: [0, L],
    beams: { front: false, rear: false },
    bogies: [{ x0: 0.67, x1: 3.23, y: 0.55 }, { x0: 4.17, x1: 6.73, y: 0.55 }],
    ownTruckFrames: true, drawOnTruckFrame: (t, b) => truck(t, b, AXLES), gear: GEAR,
    extras: (t) => { body(t); rear(shifted(t, L - D51_TENDER), C57_NUMBERS[v]); },
  };
}

/** The tender as the distant model's adapter (lodSteam.ts) reads it. */
export function c57TenderLod(v: C57Variant): LocoSpec {
  return {
    title: "JNR C57 tender", palette: c57Palette(v), heads: [0, L],
    beams: { front: false, rear: false },
    frame: { x0: 0.3, x1: 6.7, top: 1.2 },
    prisms: [{ name: "tank", x0: TANK[0], x1: TANK[1], half: [[HALF, FOOT - 0.2], [HALF, TOP]] }],
    coal: { x0: 0.95, x1: BACK, y: TOP - 0.03, half: 1.25, rise: 0.2 },
    gear: { ...GEAR, wheels: AXLES.map((x) => ({ x, d: 0.86, spokes: 0 })) },
  };
}
