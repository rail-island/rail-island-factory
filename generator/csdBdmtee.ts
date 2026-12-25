// The CSD Bdmtee (Waggonbau Bautzen): the 26.4 m commuter coach with two double doors a side, in
// CSD's plain green with yellow lettering. The Y-family body (cdYCoachBody.ts) with the fittings
// CD's repainted coaches of the type share (cdGreenWhiteParts.ts); every photograph shows one of
// those, none the green. See docs/models/csd-coaches.md.
//
// Measured on assets/csd-bdmtee's photographs through fitted cameras (source metres from the
// coupling plane, metres over the rail; photo-bdmtee-side-brno-2010 / three-quarter-praha-2014):
//   window frames 1.88 to 3.06, 5.5 cm wide with round corners, the bar of the opening light at
//   half height; panes 2, 7 and 13 undivided; the narrow window 5.45..6.05 beside each door
//   door panes 0.55..0.57 m wide, 1.92 to 3.02, 0.17..0.2 m from the joint and as far from the jamb
//   handle plates 0.25 m, 1.44 to 1.68, against the 8 cm rubber along the joint; doors down to 0.6
//   tabs under the side at 3.84..4.1 (to 0.66), 5.48..5.66 and 8.93..9.13 (to 0.76), a bar from
//   each of the last two to the door; the class sign amid the gap at 5.13

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import { block, side } from "./vehicleParts.ts";
import type { Box, Coach, Pt, Volume } from "./csdCoachParts.ts";
import { CSD, RUNNING_NUMBERS, type PxBox } from "./csdCoaches.ts";
import type { DoorSpec, LiveryCoachSpec, LiverySide, Win } from "./liveryCoach.ts";
import { liveryCoachLod } from "./lodTrams.ts";
import { archSection, boxPoly, buildYCoach, decal, inset, rounded, type UnderItem, type YDetails } from "./cdYCoachBody.ts";
import { armBogie, classNumerals, classSign, cornerRecess, label } from "./cdGreenWhiteParts.ts";

const L = 26.4;
/** The roof: full shoulders, a flat crown. */
const ARCH: Pt[] = [[1.482, 3.32], [1.47, 3.409], [1.38, 3.574], [1.22, 3.724], [0.98, 3.852], [0.68, 3.941], [0.34, 3.988], [0, 4]];
/** The two double doors' low edges. */
const DOORS = [6.3, 18.1];

const PALETTE: Record<string, MaterialSpec> = {
  green: { color: "#21562d", roughness: 0.55 },
  crease: { color: "#17411f", roughness: 0.7 },
  roof: { color: "#7f7f80", roughness: 0.75 },
  roofSeam: { color: "#68696b", roughness: 0.8 },
  vent: { color: "#8c9198", metallic: 0.3, roughness: 0.45 },
  frame: { color: "#d3d7d7", metallic: 0.2, roughness: 0.4 },
  rail: { color: "#d4d6d6", metallic: 0.2, roughness: 0.4 },
  handle: { color: "#cfd2d1", metallic: 0.2, roughness: 0.45 },
  tread: { color: "#8c9198", metallic: 0.3, roughness: 0.5 },
  rubber: { color: "#1f2021", roughness: 0.8 },
  plate: { color: "#2b2c2c", roughness: 0.7 },
  reflector: { color: "#7a221c", roughness: 0.4 },
  table: { color: "#d8c24a", roughness: 0.6 },
  equipment: { color: "#3a3936", roughness: 0.8 },
  lampCock: { color: "#c22a24", roughness: 0.5 },
  bogie: { color: "#33312e", roughness: 0.8 },
  spring: { color: "#66635d", metallic: 0.1, roughness: 0.6 },
  damper: { color: "#565550", roughness: 0.6 },
  steel: { color: "#4e5051", metallic: 0.25, roughness: 0.6 },
  wheel: { color: "#302f2c", roughness: 0.85 },
};

const UNDER: UnderItem[] = [
  { kind: "box", x0: 9.2, x1: 11, y0: 0.38 },
  { kind: "tank", x0: 11.3, x1: 13.1, y0: 0.44 },
  { kind: "battery", x0: 13.4, x1: 15.5, y0: 0.36 },
  { kind: "box", x0: 15.8, x1: 17.4, y0: 0.38 },
];

const row = (n: number, x0: number, step: number): PxBox[] => Array.from({ length: n }, (_, k): PxBox => [x0 + step * k, 19.4, x0 + step * k + 12, 31.2]);
/** A double door; its panes stand near the joint. */
const double = (x0: number): DoorSpec => ({ box: [x0, 18.3, x0 + 20, 44], glass: [[x0 + 2.4, 19.8, x0 + 8.1, 30.8], [x0 + 11.9, 19.8, x0 + 17.6, 30.8]], paint: "green", opens: { kind: "swing", leaves: 2 } });

/** A door leaf's light: the pane in its rubber, laid on the leaf. */
function doorPane(c: Coach, v: Volume, s: number, b: Box): void {
  c.m.scope("frame", () => decal(c, v, "rubber", s, rounded(b, 0.14), 0.013));
  c.m.scope("glass", () => decal(c, v, "glass", s, rounded(inset(b, 0.045), 0.1), 0.016));
}

/** Beside the joint of a double door's leaves: the broad rubber, and each leaf's bright plate with its sunk handle. */
function doorHandle(c: Coach, v: Volume, s: number, leaf: Box, door: Box): void {
  // the leaf's edge at the joint, and the way from it into the leaf
  const low = (leaf.x0 + leaf.x1) / 2 < (door.x0 + door.x1) / 2;
  const edge = low ? leaf.x1 : leaf.x0;
  const at = (a: number, b: number, y0: number, y1: number): Box => ({ x0: low ? edge - b : edge + a, x1: low ? edge - a : edge + b, y0, y1 });
  c.sidePanel(v, "seam", s, at(0.001, 0.036, leaf.y0 + 0.02, leaf.y1 - 0.02), 0.0135, 0.003);
  c.sidePanel(v, "handle", s, at(0.044, 0.29, 1.44, 1.68), 0.016, 0.005);
  // the grip: a clasp open toward the hinge, and the lock's slot beyond it
  for (const q of [at(0.064, 0.094, 1.47, 1.65), at(0.094, 0.15, 1.625, 1.65), at(0.094, 0.15, 1.47, 1.495), at(0.235, 0.25, 1.475, 1.645)]) decal(c, v, "seam", s, boxPoly(q), 0.019);
}

/** What hangs below the side: the tabs by the bogies and doors, a bar from tab to door, the wells and steps under the doors. */
function belowSide(c: Coach, s: number): void {
  const m = c.m;
  /** The stretch a..b from each end of the coach. */
  const both = (a: number, b: number, draw: (x0: number, x1: number) => void) => {
    draw(c.X(a), c.X(b));
    draw(c.X(L - b), c.X(L - a));
  };
  m.scope("foot tabs", () => {
    for (const [a, b, y] of [[3.84, 4.1, 0.66], [5.48, 5.66, 0.76], [8.93, 9.13, 0.76]] as const) both(a, b, (x0, x1) => block(m, "green", x0, x1, y, 0.915, ...side(s, 1.41, 1.45)));
  });
  m.scope("tab bars", () => {
    for (const [a, b] of [[5.5, 6.28], [8.32, 9.11]] as const) both(a, b, (x0, x1) => m.rod("rail", [x0, 0.7, s * 1.43], [x1, 0.7, s * 1.43], 0.02, 6));
  });
  m.scope("centre steps", () => {
    for (const a of DOORS) {
      const b = a + 2;
      block(m, "underframe", c.X(a + 0.06), c.X(b - 0.06), 0.62, 0.92, ...side(s, 1.0, 1.4));
      block(m, "underframe", c.X(a + 0.02), c.X(b - 0.02), 0.48, 0.53, ...side(s, 1.12, 1.48));
      block(m, "tread", c.X(a + 0.02), c.X(b - 0.02), 0.475, 0.535, ...side(s, 1.48, 1.51));
      for (const x of [a + 0.06, b - 0.1]) block(m, "underframe", c.X(x), c.X(x + 0.04), 0.51, 0.66, ...side(s, 1.41, 1.46));
    }
  });
}

/** The type's bogie, the space behind its spring closed by the frame's inner cheeks, as the photographs show it dark. */
function bogie(c: Coach, xc: number): void {
  armBogie(c, xc, xc < L / 2 ? 1 : -1, (x) => {
    for (const s of [-1, 1]) block(c.m, "bogie", x - 0.68, x + 0.68, 0.27, 0.7, ...side(s, 0.8, 0.87));
  });
}

/** The ramp angle and the curve radius in their boxes near the reader's right end, and lines of small writing amid the foot. */
function footSigns(c: Coach, v: Volume, s: number): void {
  const X = (d: number) => (s > 0 ? d : L - d);
  const patch = (mat: string, x: number, w: number, y0: number, y1: number, proud: number) => decal(c, v, mat, s, boxPoly({ x0: x - w / 2, x1: x + w / 2, y0, y1 }), proud);
  c.m.scope("foot signs", () => {
    for (const [d, w, text] of [[24.7, 0.28, "2 30"], [25.03, 0.3, "R 150"]] as const) {
      patch("marking", X(d), w, 0.955, 1.075, 0.0035);
      patch("green", X(d), w - 0.02, 0.965, 1.065, 0.0045);
      label(c, v, s, "marking", text, X(d), 0.982, 0.066, 0.0055, w - 0.08);
    }
    for (const [d, w] of [[9.4, 0.4], [10.3, 0.7], [11.8, 0.5], [13.6, 0.4], [14.6, 0.55]] as const) patch("marking", X(d), w, 0.985, 1.012, 0.004);
  });
}

function sideMarks(c: Coach, v: Volume, s: number): void {
  const signs = [[5.13, "2"], [L - 5.13, "2"]] as const;
  classNumerals(c, v, s, signs, "marking");
  for (const [x, numeral] of signs) classSign(c, v, s, x, numeral, undefined, false, "marking");
  footSigns(c, v, s);
  c.m.scope("foot crease", () => decal(c, v, "crease", s, boxPoly({ x0: 1.62, x1: L - 1.62, y0: 1.093, y1: 1.099 }), 0.004));
  for (const e of [-1, 1]) cornerRecess(c, v, s, e < 0 ? 0.43 : L - 0.43, e);
  belowSide(c, s);
}

function bdmteeSpec(): { spec: LiveryCoachSpec; details: YDetails } {
  const plan: Pt[] = [[0.2, 1.4], [0.3, 1.5]];
  // both sides alike: the guard's room behind the frosted window beside the far door (the native BMPs)
  const windows: Win[] = [...row(3, 6, 15), [54.4, 19.4, 60.5, 31.2], ...row(6, 86, 16), [[203.5, 19.4, 209.6, 31.2], "frosted"], ...row(3, 216, 15)];
  const at: LiverySide = { windows, doors: DOORS.map((x) => double(x * 10)), numberAt: 128 };
  const number = RUNNING_NUMBERS.bdmtee.number;
  return {
    spec: {
      body: {
        length: L,
        section: archSection([[1.46, 0.9], [1.5, 1.1], [1.5, 3.2]], ARCH),
        plan: [...plan, ...plan.map(([x, z]): Pt => [L - x, z]).reverse()],
        top: [[0.2, 4], [L - 0.2, 4]],
        bottom: [[0.2, 1.04], [1.1, 1.04], [1.11, 0.9], [L - 1.11, 0.9], [L - 1.1, 1.04], [L - 0.2, 1.04]],
        bogies: [3.7, 22.7],
        canvas: 5,
      },
      palette: PALETTE,
      bands: [[0.9, 3.2, "green"], [3.2, 4.3, "roof"]],
      endPaint: "green",
      endDoor: "green",
      // one leaf with one light (photo-cermna-nad-orlici in assets/cd-green-white)
      end: { gangway: [7, 17, 23, 37], door: [10.4, 19, 19.6, 37], doorWindows: [[12.2, 20.2, 17.8, 29]], lampY: 2.7, lampZ: 1.03 },
      number,
      numberMat: "marking",
      numberY: 1.38,
      vents: [],
      ventMat: "vent",
      underframe: UNDER.map((i): Pt[] => [[i.x0, i.y0], [i.x1, i.y0], [i.x1, 0.9], [i.x0, 0.9]]),
      steps: "y",
      entrances: { rear: false, front: false },
      handrails: [],
      bogie,
      right: at,
      left: at,
    },
    details: {
      endBands: [[0.9, 4.3, "green"]],
      type: "",
      drip: "green",
      dripY: 3.11,
      torpedoes: [[5.7, 1.16], [16.9, 1.16], [9.4, -1.16], [20.6, -1.16]],
      under: UNDER,
      stepEdge: "tread",
      crown: 0.16,
      corner: 3,
      oneLeaf: true,
      leafFittings: doorHandle,
      doorPane,
      fixed: [2, 7, 13],
      barAt: 0.5,
      lettering: (c, v, s) =>
        c.m.scope("running number", () => {
          const h = 0.11;
          c.inscription(v, s, 12.8, [{ text: CSD, y: 1.38 + h * 1.55, h: h * 1.4 }, { text: number, y: 1.38, h }]);
        }),
      sideExtras: sideMarks,
    },
  };
}

/** The CSD Bdmtee (vlakosimdb csd_bdmtee). */
export function csdBdmtee(): MeshBuilder {
  const { spec, details } = bdmteeSpec();
  return buildYCoach(spec, details);
}

/** The same coach from afar (docs/models/lod.md): no step cut, three facets to each side of the roof. */
export function csdBdmteeFar(): MeshBuilder {
  const { spec } = bdmteeSpec();
  const { bottom: _, ...body } = spec.body;
  return liveryCoachLod({ ...spec, body: { ...body, section: archSection([[1.5, 0.9], [1.5, 3.2]], [ARCH[1]!, ARCH[3]!, ARCH[7]!]) } });
}
