// The SBB Re 4/4 II (later Re 420), Bo'Bo' of 1964 to 1985 by SLM, BBC, MFO and SAAS,
// measured on photographs (assets/sbb-re420/SOURCES.md, docs/models/recognisable-locos.md).
// Two photographed units: 11173 in the delivered green, restored with its round lamps
// and pale roof, and 11267 in red with rectangular lamps and the cab cooling unit. The
// face, the ends, the side fittings and the bogies are sbbBoFace.ts, shared with the
// Re 6/6; this file holds the liveries, the side's layout, the roof and the distant model.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { resolveParams, type ParamValues } from "./design.ts";
import { enumParam } from "./emuParts.ts";
import { ngon, type Ring } from "./meshBuilder.ts";
import { block, side } from "./vehicleParts.ts";
import { c, rect, singleArm, surfaceDecal, surfacePanel } from "./czElectricKit.ts";
import { locoLod } from "./lodLocos.ts";
import {
  CORNER_PANE, CROWN, EAVE, FOOT, HALF, LINE, SBB_PALETTE, SCREEN, SILL, drawSbbBeam, drawSbbFace, drawSbbSill, drawSbbWalls,
  onWall, sbbBogie, sbbCabDoor, sbbCabWindow, sbbLetters, sbbRoofGrille, sbbSideNumber, sbbWindow,
} from "./sbbBoFace.ts";

/** |x| of the buffer heads (15.41 m over them), the faces' foot and the bogie pivots (7.90 m apart, 2.80 m wheelbase). */
export const BUFFERS = 7.705, TIP = 7.06, PIVOT = 3.95;
/** The three machine-room windows in the reader's u, and their sill and head. */
export const WINDOWS = { x: [[-3.735, -2.35], [-0.69, 0.69], [2.35, 3.735]], y: [2.52, 3.242] } as const;
/** The roof grilles' ends and the light panel between them. */
const GRILLES = [[-5.05, -1.8], [1.84, 5.08]] as const, LIGHT = [-0.33, 0.42] as const;

interface Livery { title: string; number: string; lamps: "round" | "rect"; rebuilt: boolean; palette: Record<string, MaterialSpec> }
const LIVERIES: Record<string, Livery> = {
  green: {
    title: "SBB green", number: "11173", lamps: "round", rebuilt: false,
    palette: {
      paint: c("#263a33", 0.45), paintDark: c("#141f1c", 0.7), sill: c("#4a4c51", 0.65), roof: c("#b9bdc1", 0.6), rib: c("#c3c7ca", 0.55), ribGap: c("#8f9498", 0.8),
      trim: { color: "#d4d7d8", metallic: 0.35, roughness: 0.35 }, cornerRim: c("#17191a", 0.8), rail: { color: "#d4d7d8", metallic: 0.35, roughness: 0.35 }, clamp: c("#3d4145", 0.7), light: c("#d6d9db", 0.6), roofBox: c("#a9adb1", 0.6),
    },
  },
  red: {
    title: "SBB red", number: "11267", lamps: "rect", rebuilt: true,
    palette: {
      paint: c("#d2262b", 0.45), paintDark: c("#7c1519", 0.7), sill: c("#6a6358", 0.7), roof: c("#77716a", 0.75), rib: c("#6d5b4e", 0.75), ribGap: c("#46392f", 0.85),
      trim: { color: "#c9c9c4", metallic: 0.3, roughness: 0.4 }, cornerRim: c("#2a2626", 0.8), rail: { color: "#c9c9c4", metallic: 0.3, roughness: 0.4 }, clamp: c("#cfcac0", 0.6), light: c("#e6e4dc", 0.6), roofBox: c("#5c5853", 0.75),
      // brake dust on everything below
      bogie: c("#443e37", 0.8), bogieLight: c("#575047", 0.8), spring: c("#5a5248", 0.8), sillDark: c("#2b2824", 0.85),
    },
  },
};
export const RE420_PARAMS = [enumParam("livery", "Livery", Object.fromEntries(Object.entries(LIVERIES).map(([k, l]) => [k, l.title])))];
/** The running number a livery's unit carries. */
export const re420Number = (livery: string): string => LIVERIES[livery]!.number;
const liveryOf = (v?: ParamValues): Livery => LIVERIES[resolveParams(RE420_PARAMS, v).livery!]!;

function bodySide(m: MeshBuilder, s: number, l: Livery): void {
  const at = onWall(s), n: Vec3 = [0, 0, s];
  m.scope("machine room", () => WINDOWS.x.forEach((x, i) => m.scope(`window ${i + 1}`, () => sbbWindow(m, s, x, WINDOWS.y))));
  m.scope("cab door", () => sbbCabDoor(m, s, TIP));
  m.scope("cab", () => sbbCabWindow(m, s, TIP, l.rebuilt));
  m.scope("lettering", () => {
    m.scope("SBB", () => sbbLetters(m, s, "SBB", -3.94, 1.895));
    m.scope("CFF", () => sbbLetters(m, s, "CFF", 2.165, 1.895));
    m.scope("number", () => sbbSideNumber(m, s, l.number, 0, 2.04));
  });
  m.scope("roof edge", () => {
    GRILLES.forEach(([a, b], i) => m.scope(i ? "front grilles" : "rear grilles", () => sbbRoofGrille(m, s, a, b)));
    m.scope("light panel", () => sbbRoofGrille(m, s, LIGHT[0], LIGHT[1], 1, ["light", "light"]));
  });
  m.scope("sill fittings", () => {
    surfacePanel(m, "sillDark", at, n, rect(-0.36, 1.104, 0.36, 1.335), -0.005, 0.008);
    // the lifting eyes' covers over the pivots, the jacking flaps by the cabs
    for (const u of [-PIVOT - 0.2, PIVOT - 0.7]) for (const d of [0, 0.09]) m.rod("sill", at(u + d + 0.07, 1.06, 0.02), at(u + d, 0.87, 0.035), 0.022, 5);
    for (const u of [5.88, -6.13]) surfaceDecal(m, "sillDark", at, n, [rect(u, 1.15, u + 0.25, 1.162), rect(u, 1.162, u + 0.012, 1.36), rect(u + 0.238, 1.162, u + 0.25, 1.36)], 0.004);
  });
}

function underframe(m: MeshBuilder): void {
  m.scope("battery box", () => {
    for (const s of [-1, 1]) {
      const [a, b] = s > 0 ? [-0.64, 0.74] : [-0.74, 0.64];
      const q = (d: number, z: number): Ring => [[a + d, s * z], [b - d, s * z], [b - d, s * 0.7], [a + d, s * 0.7]].slice().sort(() => 0) as Ring;
      const ring = (d: number, z: number): Ring => (s > 0 ? q(d, z) : [...q(d, z)].reverse());
      m.loft("bogie", ring(0.05, 1.3), 0.42, ring(0, 1.42), SILL + 0.01, false);
      m.cap("bogie", ring(0.05, 1.3), 0.42, false);
      for (const d of [0.4, 0.95]) block(m, "bogieLight", a + d, a + d + 0.04, 0.6, 0.72, ...side(s, 1.36, 1.41));
    }
  });
  // the oil pumps' pots at the reader's right of the box, the air tank at the left
  m.scope("tanks", () => {
    for (const s of [-1, 1]) {
      for (const u of [0.98, 1.25]) m.prism("bogie", ngon(10, 0.115, 0, s * u, s * 1.2), 0.42, SILL + 0.01), m.cap("bogie", ngon(10, 0.115, 0, s * u, s * 1.2), 0.42, false);
      const q = ngon(12, 0.17, 0, s * 1.15, 0.64), [x0, x1] = s > 0 ? [-1.75, -1.05] : [1.05, 1.75];
      m.sweep("bogie", "x", q, x0, q, x1);
    }
    block(m, "sillDark", -1.7, 1.7, 0.6, SILL + 0.01, -0.69, 0.69);
  });
}

/** A squat ribbed post insulator: two bells on a stem. */
function post(m: MeshBuilder, x: number, z: number, y0: number, y1: number): void {
  const r = (k: number): Ring => ngon(6, k, 0, x, z), h = (y1 - y0) / 2;
  for (const i of [0, 1]) m.loft("insulator", r(0.085), y0 + i * h, r(0.045), y0 + (i + 1) * h, i === 1);
  m.cap("insulator", r(0.085), y0 + h, false);
}

function roof(m: MeshBuilder): void {
  m.scope("pantographs", () => {
    for (const e of [-1, 1])
      m.scope(e > 0 ? "front pantograph" : "rear pantograph", () => {
        singleArm(m, { xc: e * 4.85, roofY: CROWN, baseY: 4.13, h: -e, raised: e < 0, lower: 1.5, upper: 1.9 });
        // the lower arm's spring drum on the base
        m.scope("drive", () => { const q = ngon(8, 0.075, 0, 0.2, 4.24), a = e * 4.5; m.sweep("pantograph", "x", q, Math.min(a, a + e * 0.75), q, Math.max(a, a + e * 0.75)); });
      });
  });
  // low ventilated covers with sloping ends, one toward each pantograph
  m.scope("covers", () => {
    const cover = (x0: number, x1: number, w: number): void => {
      const ring = (d: number, z: number): Ring => [[x1 - d, z], [x1 - d, -z], [x0 + d, -z], [x0 + d, z]];
      m.loft("roofBox", ring(0, w), CROWN - 0.01, ring(0.16, w - 0.12), 4.075);
      for (const s of [-1, 1]) for (const f of [0.3, 0.62]) { const u = x0 + (x1 - x0) * f; m.slab("ribGap", ([[u, 3.92, w - 0.018], [u + 0.36, 3.92, w - 0.018], [u + 0.36, 4.03, w - 0.086], [u, 4.03, w - 0.086]] as Vec3[]).map(([x, y, z]): Vec3 => [x, y, s * z]), [0, -0.01, -s * 0.02]); }
    };
    cover(-3.4, -1.75, 0.62);
    cover(-1.6, -0.55, 0.62);
    cover(1.95, 3.35, 0.62);
  });
  // on each side a bar along the roof's edge on ribbed posts, the main switch between two of them
  m.scope("high voltage line", () => {
    for (const s of [-1, 1]) {
      for (const u of [-1.95, -1.25, 0.05, 1.38, 1.95, 3.6]) post(m, s * u, s * 0.8, 3.83, 4.13);
      m.rod("pantograph", [-s * 1.95, 4.14, s * 0.8], [s * 3.6, 4.14, s * 0.8], 0.016, 5);
      m.rod("pantograph", [s * 3.6, 4.14, s * 0.8], [s * 4.35, 4.13, s * 0.45], 0.016, 5);
      m.rod("pantograph", [-s * 1.95, 4.14, s * 0.8], [-s * 4.35, 4.13, s * 0.45], 0.016, 5);
    }
  });
  // the main switch and the earthing switch, low dark drums on two feet
  m.scope("main switch", () => {
    for (const x of [-0.35, 1.55]) {
      for (const d of [-0.2, 0.2]) block(m, "bogieLight", x + d - 0.03, x + d + 0.03, CROWN - 0.01, 4.05, -0.08, 0.08);
      const q = ngon(8, 0.075, 0, 0, 4.09);
      m.sweep("insulator", "x", q, x - 0.28, q, x + 0.28);
      m.rod("pantograph", [x - 0.2, 4.13, 0.05], [x - 0.35, 4.14, 0.8], 0.014, 4);
    }
  });
}

export function sbbRe420(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v), m = new MeshBuilder({ ...SBB_PALETTE, ...l.palette });
  m.scope("body", () => {
    m.scope("shell", () => { drawSbbWalls(m, TIP); drawSbbSill(m, TIP); });
    for (const e of [1, -1])
      m.scope(e > 0 ? "front end" : "rear end", () => {
        drawSbbFace(m, { tip: TIP, number: { text: l.number, y: 1.575, h: 0.105 }, lamps: l.lamps, handrail: l.rebuilt }, e);
        drawSbbBeam(m, e, TIP, BUFFERS, l.rebuilt);
      });
    for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => bodySide(m, s, l));
    m.scope("underframe", () => underframe(m));
  });
  m.scope("bogies", () => { for (const e of [-1, 1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => sbbBogie(m, e * PIVOT)); });
  m.scope("roof equipment", () => roof(m));
  return m;
}

/** For distant views (docs/models/lod.md): the leaning vee of a face, the line over the sill, the pale or dark roof, the panes. */
export function sbbRe420Lod(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v);
  const win = { y: WINDOWS.y, mat: "lodGlass" };
  return locoLod({
    palette: { ...SBB_PALETTE, ...l.palette },
    shells: [{
      y0: SILL, hw: [[SILL, HALF], [EAVE, HALF], [CROWN, 1.0]],
      tip: [[SILL, TIP], [FOOT, TIP], [EAVE, TIP - 0.23], [CROWN, TIP - 1.1]],
      setback: [[SILL, 0.6], [FOOT, 0.6], [EAVE, 0.6], [CROWN, 0.3]],
      side: [[SILL, FOOT, "sill"], [FOOT, LINE, "line"], [LINE, EAVE, "paint"], [EAVE, CROWN, "roof"]],
      roof: "roof",
      endWindows: [{ u: [-SCREEN.lat[1], SCREEN.lat[1]], y: SCREEN.y, mat: "lodGlass" }],
      sideWindows: [
        { u: [-6.22, -5.29], y: CORNER_PANE.y, mat: "lodGlass", mirror: true },
        ...WINDOWS.x.map((u) => ({ ...win, u, optional: 1 })),
      ],
    }],
    boxes: [{ name: "beams", mat: "bogie", x: [-7.6, 7.6], y: [0.85, 1.2], w: 1.05, optional: 20 }, { name: "battery box", mat: "bogie", x: [-0.7, 0.7], y: [0.42, SILL], w: 1.4, top: false, optional: 10 }],
    gear: [-1, 1].map((e) => ({ xc: e * PIVOT, half: 2.0, top: SILL })),
  });
}
