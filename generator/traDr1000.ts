// The Taiwan Railway DR1000 (45DRC1001-1035, Nippon Sharyo and Tang Eng, 1998), the diesel railcar of the
// Pingxi, Jiji and Neiwan branches: one car with a cab at each end, drawn as 45DRC1030 in the class's own
// colours. The ends are in traDr1000Cab.ts, the roof in traDr1000Roof.ts, the bogies and what hangs
// between them in traDr1000Under.ts, the sides here.
//
// Drawn from photographs (assets/tra-dr1000/SOURCES.md) measured through their solved cameras. s is the
// distance in metres behind the +X end face, y the height over the rail; both sides alike but for the
// windows ahead of door 1:
//   doors s 4.42..5.63 and 13.38..14.59, hung down to y 0.86; windows y 2.003..2.76 at s 5.99..7.49,
//   7.95..9.45, 10.56..12.03, 12.40..13.0, 14.86..16.27, 16.64..17.32 (a split pane); left side
//   2.37..3.08, right side 1.75..2.45 and 3.35..4.15; cab windows 0.70..1.18 from either end, a black
//   screen 1.21..1.68 standing off the side behind them
//   orange belt y 1.79..1.965, yellow line 2.79..2.857, ribs at 1.02, 1.19, 1.37, 1.55, 2.945 and 3.075
// Published: 19.774 m over the couplers, 2.69 m wide, 3.89 m high, 1,067 mm gauge; like every factory
// vehicle it stands on standard-gauge wheelsets. See docs/models/tra-dr1000.md.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { sectionHalf, type Box, type Pt, type Volume } from "./csdCoachParts.ts";
import type { ProceduralDesign } from "./design.ts";
import { block, side } from "./vehicleParts.ts";
import { Car, DMU_CATALOG, DMU_PALETTE, type CarFrame, type PxBox } from "./dmuKit.ts";
import { DR1000_BELT, DR1000_CAB_PALETTE, DR1000_CROWN, DR1000_EAVE, DR1000_FOOT, DR1000_HALF, DR1000_JOIN, DR1000_TIP, dr1000End, dr1000Nose } from "./traDr1000Cab.ts";
import { DR1000_LENGTH, DR1000_ROOF_PALETTE, dr1000Roof } from "./traDr1000Roof.ts";
import { DR1000_UNDER_PALETTE, dr1000Bogie, dr1000Machinery } from "./traDr1000Under.ts";
import { LOD_GLASS, lodRoofBox, lodSideBox } from "./lodKit.ts";
import { bogieParts, coachBody, fitUnit, noseEnd, sideGlass, underPart } from "./lodUnits.ts";

export const DR1000_OVER_COUPLERS = 19.774;
/** Bogie centres behind the +X end face, wheelbase and wheel radius. */
export const DR1000_BOGIES = [2.8, 16.45] as const;
export const DR1000_WHEELBASE = 2.45;
export const DR1000_WHEEL_R = 0.43;

const PALETTE: Record<string, MaterialSpec> = {
  inox: { color: "#a6a5a0", metallic: 0.25, roughness: 0.45 },
  steel: { color: "#77736e", metallic: 0.3, roughness: 0.6 },
  steelBand: { color: "#a09f9a", metallic: 0.2, roughness: 0.5 },
  steelLight: { color: "#d3d2cd", metallic: 0.2, roughness: 0.4 },
  steelShade: { color: "#565654", roughness: 0.7 },
  doorSteel: { color: "#85837d", metallic: 0.25, roughness: 0.5 },
  lineYellow: { color: "#e6cf62", roughness: 0.5 },
  emblemBlue: { color: "#3f86bd", roughness: 0.5 },
  seam: { color: "#3b3b39", roughness: 0.9 },
  roof: { color: "#b4b5b2", metallic: 0.1, roughness: 0.6 },
  wheel: { color: "#54504c", roughness: 0.7 },
};
const LINE = [2.79, 2.857] as const;
const [SILL, HEAD] = [2.003, 2.76];
type Span = readonly [number, number];
/** Windows both sides have, and those ahead of door 1 on the left (-1) and the right (1). */
export const DR1000_ROW: readonly Span[] = [[5.99, 7.49], [7.95, 9.45], [10.56, 12.03], [12.4, 13.0], [14.86, 16.27], [16.64, 17.32]];
export const DR1000_OWN: Record<1 | -1, readonly Span[]> = { [-1]: [[2.37, 3.08]], 1: [[1.75, 2.45], [3.35, 4.15]] };
const DOORS: ReadonlyArray<{ s: Span; pane: Span }> = [{ s: [4.42, 5.63], pane: [4.84, 5.37] }, { s: [13.38, 14.59], pane: [13.58, 14.09] }];
const [DOOR_FOOT, DOOR_HEAD, DOOR_HEM] = [0.985, 3.04, 0.862];
const CAB_WINDOW: Span = [0.7, 1.18], SCREEN: Span = [1.21, 1.68], FIELD = 1.72;

const FRAME: CarFrame = { kx: 1, ky: 1, kz: 1, centre: DR1000_TIP, sideH: 4, frontH: 4 };
const X = (s: number): number => DR1000_TIP - s;
/** A side box from s0 to s1 and y0 to y1, in the builder's x (from the -X end). */
const sb = (s0: number, s1: number, y0: number, y1: number): Box => ({ x0: DR1000_LENGTH - s1, x1: DR1000_LENGTH - s0, y0, y1 });
const px = (b: Box): PxBox => [b.x0 * 10, 40 - b.y1 * 10, b.x1 * 10, 40 - b.y0 * 10];

/** The body between the cabs (`whole`: to the end faces, for the distant model). */
function volume(whole = false): Volume {
  const [a, b] = whole ? [0, DR1000_LENGTH] : [DR1000_JOIN, DR1000_LENGTH - DR1000_JOIN];
  return {
    name: "body",
    section: [...DR1000_HALF.map(([y, z]): Pt => [z, y]), ...[...DR1000_HALF].reverse().map(([y, z]): Pt => [-z, y])],
    plan: [[a, 1.345], [b, 1.345]],
    bands: [[DR1000_FOOT, DR1000_BELT[0], "inox"], [DR1000_BELT[0], DR1000_BELT[1], "orange"], [DR1000_BELT[1], LINE[0], "steelBand"], [LINE[0], LINE[1], "lineYellow"], [LINE[1], DR1000_EAVE, "inox"], [DR1000_EAVE, DR1000_CROWN, "roof"]],
  };
}

export function traDr1000(): MeshBuilder {
  const car = new Car({ ...DR1000_CAB_PALETTE, ...DR1000_UNDER_PALETTE, ...DR1000_ROOF_PALETTE, ...PALETTE }, FRAME);
  const m = car.m;
  const body = car.volume(volume(), car.doorways(DOORS.map((d) => px(sb(d.s[0], d.s[1], DOOR_FOOT, DOOR_HEAD))), 0.018));
  m.scope("body", () => {
    for (const s of [1, -1] as const)
      m.scope(s > 0 ? "right side" : "left side", () => {
        m.scope("cab side", () => { for (const e of [1, -1]) cabSide(car, body, s, e); });
        m.scope("windows", () => windows(car, body, s));
        m.scope("doors", () => doors(car, body, s));
        m.scope("trim", () => trim(car, body, s));
      });
  });
  m.scope("roof equipment", () => dr1000Roof(m));
  for (const e of [1, -1]) m.scope(e > 0 ? "front end" : "rear end", () => dr1000End(m, e, DR1000_OVER_COUPLERS / 2));
  m.scope("running gear", () => {
    DR1000_BOGIES.forEach((s, i) => m.scope(`bogie ${i + 1}`, () => m.bogie(() => dr1000Bogie(car.c, X(s), DR1000_WHEELBASE, DR1000_WHEEL_R))));
  });
  m.scope("underframe", () => dr1000Machinery(m));
  return m;
}

/** Offsets from end e as a side box. */
const from = (e: number, d0: number, d1: number, y0: number, y1: number): Box => (e > 0 ? sb(d0, d1, y0, y1) : sb(DR1000_LENGTH - d1, DR1000_LENGTH - d0, y0, y1));

/** A flat mark on side s from s0 to s1, its upper and lower edge on the skin. */
function mark(m: MeshBuilder, v: Volume, mat: string, s: number, s0: number, s1: number, y0: number, y1: number, out: number): void {
  const z = (y: number): number => s * (sectionHalf(v.section, y) + out);
  const p: Vec3[] = [[X(s1), y0, z(y0)], [X(s0), y0, z(y0)], [X(s0), y1, z(y1)], [X(s1), y1, z(y1)]];
  m.facets(mat, [p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!], [0, 0, s]);
}

/** The yellow field behind the cab, its window and the black screen standing off the side. */
function cabSide(car: Car, v: Volume, s: 1 | -1, e: number): void {
  const m = car.m;
  const S = (a: number, b: number): Span => (e > 0 ? [a, b] : [DR1000_LENGTH - b, DR1000_LENGTH - a]);
  const field = S(DR1000_JOIN, FIELD);
  m.scope("yellow field", () => mark(m, v, "yellow", s, field[0], field[1], DR1000_BELT[1], LINE[1], 0.004));
  m.scope("cab window", () => {
    const b = from(e, CAB_WINDOW[0], CAB_WINDOW[1], 1.992, 2.756);
    car.c.roundPanel(v, "gasket", s, b, 0.09, 0.008, 0, 3, true);
    car.c.roundPanel(v, "glass", s, { x0: b.x0 + 0.024, x1: b.x1 - 0.024, y0: b.y0 + 0.024, y1: b.y1 - 0.024 }, 0.068, 0.012, 0, 3, true);
  });
  m.scope("screen", () => {
    const q = S(SCREEN[0], SCREEN[1]), [a, b] = [X(q[1]), X(q[0])];
    block(m, "gasket", a, b, 1.853, 2.527, ...side(s, 1.352, 1.415));
    block(m, "grille", a + 0.025, b - 0.025, 1.878, 2.502, ...side(s, 1.4, 1.42));
  });
}

function windows(car: Car, v: Volume, s: 1 | -1): void {
  const m = car.m;
  for (const [i, [a, b]] of [...DR1000_OWN[s], ...DR1000_ROW].entries())
    m.scope(`window ${i + 1}`, () => {
      car.c.window(v, s, sb(a, b, SILL, HEAD), { frame: "gasket", fw: 0.022, round: 0.09, thin: true });
      // the last pane's upper part tilts in
      if (a > 16.5) m.scope("sash", () => mark(m, v, "steelLight", s, a + 0.03, b - 0.03, 2.5, 2.525, 0.012));
    });
}

function doors(car: Car, v: Volume, s: 1 | -1): void {
  const m = car.m;
  DOORS.forEach((d, i) => {
    const [a, b] = d.s;
    m.scope(`door ${i + 1}`, () => {
      car.c.door(v, s, sb(a, b, DOOR_FOOT, DOOR_HEAD), "bands", {
        seam: 0.018, opens: { kind: "pocket", leaves: 1, toward: i === 0 ? "high" : "low" },
        leafPaint: (bb) => {
          for (const [y0, y1, mat] of [[bb.y0, DR1000_BELT[0], "doorSteel"], [DR1000_BELT[0], DR1000_BELT[1], "orange"], [DR1000_BELT[1], LINE[0], "doorSteel"], [LINE[0], LINE[1], "lineYellow"], [LINE[1], bb.y1, "doorSteel"]] as const)
            car.c.sidePanel(v, mat, s, { ...bb, y0, y1 }, 0.01, 0.003);
        },
        leafWork: (clip) => {
          const g = clip(sb(d.pane[0], d.pane[1], 2.02, 2.77));
          if (g) m.scope("glass", () => car.c.window(v, s, g, { frame: "steelLight", fw: 0.018, round: 0.08, thin: true }));
        },
      });
    });
    // the door's foot hangs below the hem, on a sill along the side
    m.scope("door foot", () => {
      block(m, "doorSteel", X(b) + 0.018, X(a) - 0.018, DOOR_HEM, DR1000_FOOT + 0.021, ...side(s, 1.25, 1.349));
      block(m, "steelLight", X(b) - 0.02, X(a) + (i === 0 ? 0.55 : 0.02), DOOR_HEM - 0.03, DOOR_HEM, ...side(s, 1.2, 1.36));
    });
  });
}

/** The railway's round emblem as loose triangles: a ring parted at both sides about the bar, the wheel over it and the rail under it. */
function emblem(): Pt[] {
  const arc = (a0: number, a1: number): Pt[] => Array.from({ length: 8 }, (_, i): Pt => { const t = a0 + ((a1 - a0) * i) / 7; return [0.18 * Math.cos(t), 0.18 * Math.sin(t)]; });
  const lines: Pt[][] = [arc(0.2, Math.PI - 0.2), arc(Math.PI + 0.2, 2 * Math.PI - 0.2), [[-0.18, 0], [0.18, 0]], [[-0.105, 0.07], [0.105, 0.07]], [[0, 0.018], [0, 0.164]], [[-0.1, -0.082], [0.1, -0.082]], [[0, -0.164], [0, -0.018]]];
  const out: Pt[] = [];
  for (const line of lines)
    for (let k = 0; k + 1 < line.length; k++) {
      const a = line[k]!, b = line[k + 1]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (-(b[1] - a[1]) / l) * 0.017, ny = ((b[0] - a[0]) / l) * 0.017;
      const q: Pt[] = [[a[0] + nx, a[1] + ny], [a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny]];
      out.push(q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!);
    }
  return out;
}

/** The pressed ribs, the gutter, the destination box, the emblem and the number, the fittings by door 2. */
function trim(car: Car, v: Volume, s: 1 | -1): void {
  const m = car.m;
  const spans: readonly Span[] = [[DR1000_JOIN + 0.005, DOORS[0]!.s[0] - 0.02], [DOORS[0]!.s[1] + 0.02, DOORS[1]!.s[0] - 0.02], [DOORS[1]!.s[1] + 0.02, DR1000_LENGTH - DR1000_JOIN - 0.005]];
  m.scope("ribs", () => {
    for (const y of [1.02, 1.192, 1.37, 1.551, 2.945, 3.075])
      for (const [a, b] of spans) {
        mark(m, v, "steelLight", s, a, b, y, y + 0.02, 0.004);
        mark(m, v, "steelShade", s, a, b, y - 0.013, y, 0.004);
      }
    for (const [a, b] of spans) mark(m, v, "steelShade", s, a, b, DR1000_BELT[0] - 0.01, DR1000_BELT[0], 0.004);
  });
  m.scope("gutter", () => block(m, "steelLight", X(12.72), X(6.67), 3.172, 3.19, ...side(s, 1.3, 1.345)));
  m.scope("destination box", () => { mark(m, v, "mask", s, 8.69, 9.33, 2.972, 3.066, 0.008); mark(m, v, "plateWhite", s, 8.72, 8.9, 2.985, 3.053, 0.012); });
  m.scope("emblem", () => m.facets("emblemBlue", emblem().map(([x, y]): Vec3 => [X(9.96) + s * x, 1.575 + y, s * 1.3505]), [0, 0, s]));
  m.scope("number", () => car.c.inscription(v, s, DR1000_LENGTH - 9.96, [{ text: "45DR1030", y: 1.262, h: 0.07 }], 0.0055, "emblemBlue"));
  m.scope("door fittings", () => {
    for (const y of [2.94, 2.14, 1.72, 1.31]) block(m, "steelShade", X(13.2), X(13.13), y - 0.035, y + 0.035, ...side(s, 1.33, 1.372));
  });
  m.scope("small marks", () => { for (const a of [8.0, 9.35, 10.6]) mark(m, v, "plateWhite", s, a, a + 0.12, 1.06, 1.095, 0.006); });
}

/**
 * The DR1000 for distant views (lodUnits.ts): the painted faces with their dark windscreens, the belt
 * along the side, the window band, the chain of roof hoods, the ploughs, bogies and machinery.
 */
export function traDr1000Lod(): MeshBuilder {
  const coarse: Pt[] = [[DR1000_FOOT, 1.345], [3.12, 1.345], [DR1000_CROWN, 0.8]];
  const nose = (e: number) => noseEnd({
    ...dr1000Nose(e), profile: [[DR1000_FOOT, 0], [3.12, 0], [DR1000_CROWN, 0.3]], half: coarse, rows: [DR1000_FOOT, DR1000_CROWN],
  }, [[DR1000_FOOT, DR1000_BELT[1], "orange"], [DR1000_BELT[1], 3.12, "yellow"], [3.12, DR1000_CROWN, "orange"]], [{ u: [-1.2, -0.42], y: [1.97, 3.12], mat: LOD_GLASS }, { u: [0.42, 1.2], y: [1.97, 3.12], mat: LOD_GLASS }]);
  const v: Volume = { ...volume(true), section: [...coarse.map(([y, z]): Pt => [z, y]), ...[...coarse].reverse().map(([y, z]): Pt => [-z, y])], bands: [[DR1000_FOOT, DR1000_BELT[0], "inox"], [DR1000_BELT[0], DR1000_BELT[1], "orange"], [DR1000_BELT[1], 3.12, "inox"], [3.12, DR1000_CROWN, "roof"]] };
  const glass = DR1000_ROW.map(([a, b]) => ({ x0: X(b), x1: X(a), y0: SILL, y1: HEAD }));
  const body = coachBody([{ v, X: (x) => x - DR1000_TIP }], { y0: DR1000_FOOT, front: nose(1), rear: nose(-1), windows: sideGlass(glass, 1.2) });
  const bogies = DR1000_BOGIES.map((s) => [X(s), DR1000_WHEELBASE / 2 + DR1000_WHEEL_R + 0.2] as const);
  return fitUnit({
    palette: { ...DMU_PALETTE, ...DR1000_CAB_PALETTE, ...DR1000_UNDER_PALETTE, ...DR1000_ROOF_PALETTE, ...PALETTE },
    bodies: [body],
    parts: [
      ...bogieParts(bogies, DR1000_FOOT),
      underPart(X(13.98), X(4.9), 0.33, DR1000_FOOT, 1.15),
      { optional: 60, draw: (m: MeshBuilder) => m.scope("roof", () => lodRoofBox(m, "hoodTop", X(18.35), X(0.9), 0.95, 0.55, 3.35, 3.85)) },
      ...[1, -1].map((e) => ({ optional: 30, draw: (m: MeshBuilder) => m.scope("plough", () => {
        const [a, b] = [e * 8.88, e * 9.54].sort((p, q) => p - q) as [number, number];
        lodSideBox(m, "yellow", [[a, 0.12], [b, 0.12], [b, 0.5], [a, 0.5]], -1.15, 1.15);
      }) })),
    ],
  }, 100);
}

export const TRA_DR1000_DESIGNS: ProceduralDesign[] = [
  // 45 t; one Cummins NTA855-R1 of 385 hp; 110 km/h
  { id: "proc-vehicle-tra-dr1000", game: { weight: 45, power: 287, maxspeed: 110, accel: null }, title: "TRA DR1000", build: traDr1000, buildLod: traDr1000Lod, catalog: DMU_CATALOG, references: "tra-dr1000" },
];
