// The BBO 1100.1 / OBB 1189 (proc-vehicle-obb-1189, BBC Vienna and Floridsdorf,
// 1926/27), the "Austrian crocodile": a (1'C)(C1') rod-drive electric for the
// Arlberg and Tauern ramps, measured on the reference photographs
// (assets/obb-1189/SOURCES.md; docs/models/austria-locos.md). This module holds the
// centre body, the liveries and the distant model; the hoods are atObb1189Hood.ts, the
// running gear with its animation atObb1189Gear.ts:
//
// - the centre body on the box locomotive kit (boxLocoKit.ts): 6.84 m long, 2.86 m
//   wide, its cab ends chamfered at the corners (0.45 m along, 0.38 m across, a window on
//   each chamfer), two front windows with the drum headlight between them, the roof running
//   out 0.5 m over each end as a visor; per side the cab doors at the ends, two windows with
//   a grille and a low vent under each, the number plate between them, on the
//   right side the vertical louvre over it; the slatted grille box under the body;
// - two red diamond pantographs over the cab ends (the rear raised) between white insulators;
// - three liveries: OBB fir green (1189.05, 1955-1979), the OBB brown of 1953-55
//   (1189.08) and the blood orange 1189.02 wore from 1971.

import { MeshBuilder, ngon, type MaterialSpec } from "./meshBuilder.ts";
import type { AnimationTrack, Vec3 } from "./meshCore.ts";
import { resolveParams, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { buildBoxLoco, shellOf, type EndItem, type LocoSpec, type SideItem } from "./boxLocoKit.ts";
import { KIT_PALETTE, c, diamond, onSide } from "./czElectricKit.ts";
import { ELECTRIC_LOCO_CATALOG, type Band } from "./cd163.ts";
import { enumParam } from "./emuParts.ts";
import { letters, wordWidth } from "./letters.ts";
import { block, side } from "./vehicleParts.ts";
import { fitLod, lodBogie, lodPolygon, lodRoofBox, lodSideBox, windowBands, type LodPart, type LodShell } from "./lodKit.ts";
import { RUNNING_CLIP } from "./steamGear.ts";
import { ROLLING_SPEED } from "./rolling.ts";
import { RUN_TIMES, driveUnit, ponyUnit, sheet } from "./atObb1189Gear.ts";
import { BEAM, BOARD_W, BOARD_Y, DECK_Y, HALF, HOOD_FRONT, HOOD_W, hood } from "./atObb1189Hood.ts";

type Table = ReadonlyArray<readonly [number, number]>;

// --- the centre body ------------------------------------------------------------------

/** The cab ends' |x|, the body's bottom, the eave, the roof's crown and half width. */
const CAB = 3.42;
const Y0 = 1.64;
const EAVE = 3.66;
const CROWN = 3.9;
const W = 1.43;
/** The corners' chamfer: back along the side and across. */
const CHAMFER = 0.45;
const CHAMFER_Z = 0.38;
/** The end's centre line [y, |x|]: the upright end, the roof's visor 0.5 m ahead of it. */
const TIP: Table = [[Y0, CAB], [EAVE, CAB], [3.69, CAB + 0.5], [3.75, CAB + 0.5], [3.81, CAB + 0.38], [CROWN, CAB + 0.1]];
/** The half width: upright walls, the gutter, the roof's shoulder. */
const HW: Table = [[Y0, W], [EAVE, W], [3.69, W + 0.03], [3.75, W + 0.03], [3.82, W - 0.07], [CROWN, W - 0.36]];
const PLAN = (_y: number, w: number) => [[0, 0], [w - CHAMFER_Z, 0], [w, CHAMFER]] as const;

/** The side's layout (right side, front half; mirrored to the rear). */
const DOOR = [1.99, 2.58] as const;
const DOOR_Y = [Y0 + 0.05, 3.62] as const;
const DOOR_WIN = [2.83, 3.56] as const;
const WINDOW = [0.83, 1.45] as const;
const WIN_Y = [2.95, 3.57] as const;
/** The window on each chamfer, |z|. */
const CORNER = [W - CHAMFER_Z + 0.06, W - 0.06] as const;
/** The blood orange's light line, round the chamfers too. */
const LINE_Y = [2.6, 2.68] as const;
/** The front windows: taller than wide. */
const FRONT_WIN = { z: [0.23, 0.84] as const, y: [2.9, 3.53] as const };
const GRILLE = [0.79, 1.47] as const;
const GRILLE_Y = [2.14, 2.55] as const;
const VENT_Y = [1.7, 1.93] as const;
const PLATE = { x: [-0.32, 0.32] as const, y: [2.1, 2.31] as const };
/** The slatted grille box under the body. */
const UNDER = { x: 1.99, y: [1.3, 1.61] as const, z: 1.49 };
/** The lamp over the front windows: height, the lens's |x| and radius. */
const TOP_LAMP = { y: 3.45, x: CAB + 0.2, r: 0.1 };

/** The diamond pantographs over the cab ends, the roof line's insulators. */
const PANTO_X = 2.95;
const LINE_X = 1.6;

// --- liveries -------------------------------------------------------------------------

interface Livery {
  title: string;
  palette: Record<string, MaterialSpec>;
  number: string;
  /** A light line along the body side under the windows (the blood orange's). */
  line?: string;
  /** The chamfers' windows plated over, as photographed on 1189.02. */
  plainCorners?: boolean;
}

const RUNNING: Record<string, MaterialSpec> = {
  black: c("#1f2022", 0.8), casing: c("#2b2d2f", 0.75), bracket: c("#424446", 0.7), cover: c("#4a4a48", 0.7), wheel: c("#2a2b2d", 0.7), spoke: c("#2f3032", 0.7), weight: c("#26272a", 0.7),
  tyre: c("#544d48", 0.5), rod: c("#4a4744", 0.5), flute: c("#7a2b28", 0.6), strap: c("#55504a", 0.55),
  roof: c("#8a8e8d", 0.75), pantograph: { color: "#a1282a", metallic: 0.2, roughness: 0.6 }, insulator: c("#d9d6cc", 0.5),
  plate: c("#1c1d1f", 0.5), rubber: c("#1a1b1d", 0.8), underframe: c("#1f2022", 0.75), bogie: c("#1f2022", 0.75), bufferHead: c("#3a3937", 0.6),
  silver: c("#d6d6cf", 0.45), handrail: c("#d2d1c8", 0.5), rail: c("#3b3f3d", 0.6), marker: c("#e4e2da", 0.5), hose: c("#dedbd0", 0.7), lampRim: c("#4c4f4e", 0.5),
  // the hoods' two headlights and the cabs' top lights: head lamps the game switches on (docs/models/lamps.md)
  lampHead: { color: "#f4f1e4", metallic: 0.3, roughness: 0.2, lamp: { role: "head" } },
  // the pale core of the headlights lit red at the train's tail: the 1189 had no tail lamps of its own
  lampTail: { color: "#e2dfd2", metallic: 0.3, roughness: 0.2, lamp: { role: "tail" } },
};

/** What a body colour paints: the walls, the grilles' slats, the board's edge, the lamp drums and the joints. */
const painted = (body: string, joint: string): Record<string, MaterialSpec> => ({ paint: c(body), slat: c(body), edge: c(body), lampCase: c(joint, 0.6), seam: c(joint, 0.7) });

const LIVERIES: Record<string, Livery> = {
  // 1189.05 in RAL 6009 fir green (Wien Heiligenstadt 1985, Strasshof); 1189.09 at Ampflwang
  green: { title: "Green", palette: painted("#2f4a37", "#1f3226"), number: "1189.05" },
  // the brown 1189.05 and 08 wore from 1953 to 1955 (the German article; no photograph)
  brown: { title: "Brown", palette: painted("#553722", "#38241a"), number: "1189.08" },
  // 1189.02, painted blood orange in June 1971 (Attnang-Puchheim 1980): the chamfers' windows plated over, marker rods and hoses dark, rails cream
  bloodOrange: { title: "Blood orange", palette: { ...painted("#c4471f", "#5a2a1c"), line: c("#e9dcbc"), handrail: c("#e4d7b4", 0.5), marker: c("#2a2b2d", 0.6), hose: c("#2a2b2d", 0.8), flute: c("#3b2b28", 0.6) }, number: "1189.02", line: "line", plainCorners: true },
};

export const OBB1189_PARAMS: ParamSpec[] = [enumParam("livery", "Livery", Object.fromEntries(Object.entries(LIVERIES).map(([k, v]) => [k, v.title])))];
const liveryOf = (v?: ParamValues): Livery => LIVERIES[resolveParams(OBB1189_PARAMS, v).livery!]!;

const SIDE: readonly Band[] = [[Y0, EAVE, "paint"], [EAVE, 4.1, "roof"]];

function spec(l: Livery): LocoSpec {
  const sideItems: SideItem[] = [
    { kind: "door", name: "cab door", x: DOOR, y: DOOR_Y, win: DOOR_WIN, mirror: true },
    { kind: "window", name: "window", x: WINDOW, y: WIN_Y, mat: "rubber", r: 0.08, mirror: true },
    { kind: "grille", name: "grille", x: GRILLE, y: GRILLE_Y, slats: "v", pitch: 0.1, mat: "cover", mirror: true },
    { kind: "paint", name: "vent", x: GRILLE, y: VENT_Y, mat: "louvre", r: 0.06, mirror: true },
    { kind: "paint", name: "middle vent", x: [-0.42, 0.42], y: VENT_Y, mat: "louvre", r: 0.06 },
    { kind: "grille", name: "louvre", x: [-0.5, 0.5], y: [2.94, 3.5], slats: "v", pitch: 0.12, mat: "slat", sides: [1] },
    { kind: "plate", name: "number plate", x: PLATE.x, y: PLATE.y },
    ...(l.line ? [{ kind: "paint" as const, name: "line", x: [-CAB + CHAMFER + 0.02, CAB - CHAMFER - 0.02] as const, y: LINE_Y, mat: l.line }] : []),
  ];
  const endItems: EndItem[] = [
    { kind: "window", name: "front window left", z: FRONT_WIN.z, y: FRONT_WIN.y, wiper: true },
    { kind: "window", name: "front window right", z: [-FRONT_WIN.z[1], -FRONT_WIN.z[0]], y: FRONT_WIN.y, wiper: true },
    ...(l.plainCorners ? [] : [
      { kind: "window" as const, name: "corner window left", z: CORNER, y: [2.94, 3.5] as const },
      { kind: "window" as const, name: "corner window right", z: [-CORNER[1], -CORNER[0]] as const, y: [2.94, 3.5] as const },
    ]),
    ...(l.line ? [
      { kind: "paint" as const, name: "line left", z: [W - CHAMFER_Z + 0.02, W - 0.01] as const, y: LINE_Y, mat: l.line },
      { kind: "paint" as const, name: "line right", z: [-W + 0.01, -W + CHAMFER_Z - 0.02] as const, y: LINE_Y, mat: l.line },
    ] : []),
  ];
  return {
    palette: { ...RUNNING, ...l.palette },
    y0: Y0,
    tip: TIP,
    hw: HW,
    endPlan: PLAN,
    corner: "end",
    side: SIDE,
    end: SIDE,
    roof: "roof",
    buffers: HALF,
    beam: BEAM,
    bareEnds: true,
    frame: { y0: 1.46, y1: Y0 + 0.02, half: CAB - 0.3, hw: W - 0.005, mat: "black" },
    bogies: [],
    sideItems,
    endItems,
    roofItems: [{ name: "main switch", x: [-0.45, 0.45], w: [0.32, 0.28], y: [CROWN - 0.02, CROWN + 0.18], mat: "roof" }],
    number: l.number,
  };
}

// --- the centre body's extras -------------------------------------------------------------

function bodyExtras(m: MeshBuilder, l: Livery): void {
  const sp = shellOf(spec(l));
  m.scope("handrails", () => {
    for (const sd of [-1, 1])
      for (const e of [-1, 1])
        for (const x of [DOOR[0] - 0.07, DOOR[1] + 0.07]) {
          const z = sd * (W + 0.03);
          m.rod("handrail", [e * x, 1.72, z], [e * x, 3.2, z], 0.018, 6);
          for (const y of [1.78, 3.15]) m.rod("handrail", [e * x, y, sd * (W - 0.01)], [e * x, y, z], 0.013, 4, false);
        }
  });
  m.scope("lettering", () => {
    for (const sd of [-1, 1]) {
      const at = onSide(sp, sd);
      const h = 0.13, w = wordWidth("OBB", h, { weight: 0.14 }), wo = wordWidth("O", h, { weight: 0.14 });
      const u0 = sd > 0 ? -w / 2 : w / 2;
      const tris = letters("OBB", u0, 2.42, h, sd < 0, { weight: 0.14 });
      // the umlaut's two dots over the O
      const oc = u0 + (sd > 0 ? wo / 2 : -wo / 2), dy = 2.42 + h + 0.025, r = 0.012;
      for (const du of [-0.27 * wo, 0.27 * wo]) tris.push([oc + du - r, dy], [oc + du + r, dy], [oc + du + r, dy + 2 * r], [oc + du - r, dy], [oc + du + r, dy + 2 * r], [oc + du - r, dy + 2 * r]);
      m.facets("white", tris.map(([u, v]) => at(u, v, 0.004)), [0, 0, sd]);
    }
  });
  m.scope("end numbers", () => {
    // the ends' numbers on the cab doors: 1 at the front, 2 at the rear
    for (const sd of [-1, 1])
      for (const e of [-1, 1]) {
        const t = e > 0 ? "1" : "2", h = 0.13, w = wordWidth(t, h, { weight: 0.16 }), x = e * (DOOR[0] + DOOR[1]) / 2;
        m.facets("white", letters(t, sd > 0 ? x - w / 2 : x + w / 2, 2.32, h, sd < 0, { weight: 0.16 }).map(([u, v]): Vec3 => [u, v, sd * (W + 0.004)]), [0, 0, sd]);
      }
  });
  m.scope("top headlights", () => {
    for (const e of [-1, 1]) {
      const ring = (r: number) => ngon(12, r, 0, 0, TOP_LAMP.y);
      m.sweep("black", "x", ring(0.075), e * (CAB - 0.01), ring(TOP_LAMP.r + 0.02), e * TOP_LAMP.x);
      sheet(m, "lampHead", ring(TOP_LAMP.r).map(([z, y]): Vec3 => [e * (TOP_LAMP.x + 0.004), y, z]), [e, 0, 0]);
    }
  });
  m.scope("door steps", () => {
    for (const sd of [-1, 1])
      for (const e of [-1, 1]) {
        const [a, b] = e > 0 ? [DOOR[0] + 0.02, DOOR[1] - 0.02] : [-DOOR[1] + 0.02, -DOOR[0] - 0.02];
        block(m, "casing", a, b, 1.33, Y0 - 0.01, ...side(sd, 1.12, W - 0.03));
        for (const x of [a + 0.02, b - 0.02]) block(m, "casing", x - 0.015, x + 0.015, 0.55, 1.34, ...side(sd, 1.3, 1.34));
        for (const y of [0.55, 0.95]) block(m, "casing", a, b, y, y + 0.035, ...side(sd, 1.12, W - 0.02));
      }
  });
  m.scope("grille box", () => {
    for (const sd of [-1, 1]) {
      const [y0, y1] = UNDER.y;
      block(m, "black", -UNDER.x, UNDER.x, y0, y1, ...side(sd, 1.15, UNDER.z - 0.05));
      for (let k = 0; k < 5; k++) {
        const y = y0 + 0.03 + k * 0.058;
        block(m, "silver", -UNDER.x, UNDER.x, y, y + 0.032, ...side(sd, UNDER.z - 0.05, UNDER.z - 0.02));
      }
      for (const x of [-1.85, 1.85]) block(m, "silver", x - 0.025, x + 0.025, y0, y1, ...side(sd, UNDER.z - 0.05, UNDER.z));
      for (const x of [-0.62, 0.62]) {
        // the Y-shaped stay: its stem and two arms
        const z0 = sd * UNDER.z, d: Vec3 = [0, 0, -sd * 0.03];
        const q = (pts: Array<[number, number]>) => m.slab("silver", pts.map(([u, v]): Vec3 => [x + u, v, z0]), d);
        q([[-0.02, y0], [0.02, y0], [0.02, y0 + 0.1], [-0.02, y0 + 0.1]]);
        q([[-0.02, y0 + 0.1], [0.02, y0 + 0.1], [-0.12, y1], [-0.16, y1]]);
        q([[-0.02, y0 + 0.1], [0.02, y0 + 0.1], [0.16, y1], [0.12, y1]]);
      }
    }
  });
}

/** A white insulator lying along x from x0 to x1 (its core and two sheds). */
function lyingInsulator(m: MeshBuilder, x0: number, x1: number, y: number, z: number): void {
  const ring = (r: number) => ngon(6, r, 0, z, y);
  m.sweep("insulator", "x", ring(0.05), x0, ring(0.05), x1, false);
  for (const k of [0.3, 0.7]) { const x = x0 + (x1 - x0) * k; m.sweep("insulator", "x", ring(0.09), x - 0.035, ring(0.09), x + 0.035); }
}

/** The roof: both pantographs (the rear raised), each hung between four big lying insulators on stands at the roof's corners, and the line between them. */
function roof(m: MeshBuilder): void {
  const y = CROWN + 0.24;
  m.scope("pantographs", () => {
    for (const e of [-1, 1])
      m.scope(e > 0 ? "front pantograph" : "rear pantograph", () => {
        diamond(m, { xc: e * PANTO_X, roofY: CROWN, baseY: CROWN + 0.3, raised: e < 0, posts: false });
        m.scope("mounts", () => {
          for (const s of [-1, 1]) {
            const z = s * 0.98, xc = e * PANTO_X;
            for (const d of [-1, 1]) {
              const x = xc + d * 0.94;
              block(m, "roof", x - 0.035, x + 0.035, 3.8, y + 0.05, z - 0.05, z + 0.05);
              lyingInsulator(m, x - d * 0.36, x - d * 0.03, y, z);
              m.rod("pantograph", [xc + d * 0.42, y, z], [xc + d * 0.42, y + 0.01, s * 0.4], 0.03, 6, false);
            }
            m.rod("pantograph", [xc - 0.6, y, z], [xc + 0.6, y, z], 0.04, 6, false);
          }
        });
      });
  });
  m.scope("high voltage line", () => {
    for (const x of [-LINE_X, 0.7, LINE_X]) {
      m.prism("rail", ngon(6, 0.05, 0, x, 0), CROWN - 0.01, y + 0.02);
      m.prism("breaker", ngon(6, 0.085, 0, x, 0), CROWN + 0.09, CROWN + 0.15);
    }
    m.rod("pantograph", [-PANTO_X + 0.6, y, 0], [PANTO_X - 0.6, y, 0], 0.018, 4, false);
  });
}

/** The OBB 1189 in a livery. */
export function obb1189(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v);
  const m = buildBoxLoco(spec(l));
  m.scope("body", () => {
    for (const e of [-1, 1]) m.scope(e > 0 ? "front hood" : "rear hood", () => hood(m, e, l.number));
    bodyExtras(m, l);
  });
  m.scope("roof equipment", () => roof(m));
  const tracks: AnimationTrack[] = [];
  m.scope("running gear", () => {
    for (const e of [-1, 1])
      m.scope(e > 0 ? "front half" : "rear half", () => {
        ponyUnit(m, e, tracks);
        driveUnit(m, e, tracks);
      });
  });
  m.animate({ name: RUNNING_CLIP, times: RUN_TIMES, tracks, drive: { drive: "distance", speed: ROLLING_SPEED } });
  return m;
}

// --- low level of detail ------------------------------------------------------------

/** The distant model: the centre body, both hoods on their boards, the hatch boxes and the running gear (no pantograph). */
export function obb1189Lod(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v);
  const s = spec(l);
  const centre: LodShell = {
    y0: Y0, tip: [[Y0, CAB], [EAVE, CAB], [3.73, CAB + 0.5], [CROWN, CAB + 0.1]], hw: [[Y0, W], [EAVE, W], [3.73, W + 0.03], [CROWN, W - 0.36]],
    setback: [[Y0, CHAMFER], [CROWN, CHAMFER]],
    side: SIDE, end: SIDE, roof: "roof",
    sideWindows: windowBands([{ u: WINDOW, y: WIN_Y }], 0).map((w) => ({ ...w, mirror: true, optional: 2 })),
    endWindows: windowBands([{ u: [-FRONT_WIN.z[1], FRONT_WIN.z[1]], y: FRONT_WIN.y }], 0.4),
  };
  const parts: LodPart[] = [];
  for (const e of [-1, 1])
    parts.push({ draw: (m) => m.scope(e > 0 ? "front hood" : "rear hood", () => {
      const Q: Array<readonly [number, number]> = [[CAB, BOARD_Y], [7.1, BOARD_Y], [7.35, DECK_Y], [HOOD_FRONT, DECK_Y], [HOOD_FRONT, 2.1], [8.45, 2.45], [6.8, 2.6], [CAB, 2.65]];
      const wall = (k: number): Vec3[] => [[e * Q[k]![0], Q[k]![1], -HOOD_W], [e * Q[k]![0], Q[k]![1], HOOD_W], [e * Q[k + 1]![0], Q[k + 1]![1], HOOD_W], [e * Q[k + 1]![0], Q[k + 1]![1], -HOOD_W]];
      for (const z of [-1, 1]) {
        lodPolygon(m, "paint", [Q[0]!, Q[1]!, Q[5]!, Q[6]!, Q[7]!].map(([x, y]): Vec3 => [e * x, y, z * HOOD_W]), [0, 0, z]);
        lodPolygon(m, "paint", [Q[1]!, Q[2]!, Q[3]!, Q[4]!, Q[5]!].map(([x, y]): Vec3 => [e * x, y, z * HOOD_W]), [0, 0, z]);
      }
      lodPolygon(m, "paint", wall(3), [e, 0, 0]);
      lodPolygon(m, "paint", wall(4), [e, 1, 0]);
      lodPolygon(m, "paint", wall(5), [e * 0.1, 1, 0]);
      lodPolygon(m, "paint", wall(6), [0, 1, 0]);
    }) });
  parts.push({ draw: (m) => m.scope("frame", () => {
    lodSideBox(m, "black", [[-7.2, 0.3], [7.2, 0.3], [7.2, BOARD_Y], [-7.2, BOARD_Y]], -BOARD_W, BOARD_W);
    lodSideBox(m, "black", [[-BEAM, 0.8], [BEAM, 0.8], [BEAM, DECK_Y], [-BEAM, DECK_Y]], -BOARD_W + 0.02, BOARD_W - 0.02);
  }) });
  parts.push({ optional: 40, draw: (m) => m.scope("running gear", () => { for (const e of [-1, 1]) lodBogie(m, e * 5.0, 4.4, 0.9); }) });
  parts.push({ optional: 5, draw: (m) => m.scope("main switch", () => lodRoofBox(m, "roof", -0.45, 0.45, 0.32, 0.28, CROWN - 0.02, CROWN + 0.18)) });
  return fitLod({ palette: { ...KIT_PALETTE, ...s.palette }, shells: [centre], parts }, 100);
}

/** The registry entry (generator/atLocos.ts): 116 t, the 1,740 kW continuous rating, 75 km/h (the 1100.1 series). */
export const OBB1189_DESIGN: ProceduralDesign = {
  id: "proc-vehicle-obb-1189", title: "OBB 1189 Krokodil", build: obb1189, buildLod: obb1189Lod, params: OBB1189_PARAMS,
  game: { weight: 116, power: 1740, maxspeed: 75, accel: null }, catalog: ELECTRIC_LOCO_CATALOG, references: "obb-1189",
};
