// The EMD GP9 (1954), drawn on its own from photographs whose cameras were solved together (usGp9Parts.ts has the
// measures; assets/emd-gp9/): two narrow hoods whose ends are three upright planes, the outer two swept back with a
// number board in each and the twin headlights on the narrow middle one; the cab standing out over them on cabinets as
// wide as itself that run on beside the short hood; the short dynamic brake hatch with its overhanging intakes on the
// roads that ordered it; the side sill deepening between the trucks, single-rail walkways, stairs behind full-width end
// plates, and the Blomberg B trucks with their swing hangers. usDiesels.ts registers the design and keeps its builder
// names; the hood unit kit (usHoodKit.ts) lends its decals and coupler. See docs/models/us-diesels.md.

import { MeshBuilder, ngon } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Band } from "./cd163.ts";
import { block, exhaust, extrude, horn, paint, side } from "./dieselParts.ts";
import { polygon } from "./geEs44Parts.ts";
import { lodBands, type LodShell } from "./lodKit.ts";
import { locoLod, sideWindows, type LocoBox } from "./lodLocos.ts";
import { US_PALETTE, decalX, decalZ, knuckleCoupler, paintedSweep, type UsLivery } from "./usHoodKit.ts";
import { rounded, upShield, wallPoly } from "./usSd40Parts.ts";
import {
  AXLE, BOX, CAB, D, DECK_HALF, END, ENDS, FACET, HATCH, HOOD, LENGTH, SILL, TRUCK_CENTRE, WELL,
  blombergTruck, brakeHatch, facetNormal, facetPoint, facetPoly, fan, hoodShell, letters, louvres, matAt, numberBoard,
  onWall, rail, santaFeCross, santaFeName, screen, type UV,
} from "./usGp9Parts.ts";

const sides = [-1, 1] as const;

// ---------------------------------------------------------------------------
// Paint: each railroad's scheme with the number of a photographed unit (assets/emd-gp9/SOURCES.md)

export interface Gp9Livery extends UsLivery {
  /** The dynamic brake hatch over the engine. */
  dynamicBrake: boolean;
  /** The number boards' face and figures. */
  board: string;
  boardText: string;
  /** The stairs' handrails and the treads' edges (often in safety paint). */
  endRails: string;
  /** The rails' posts and the end railings. Default the rails'. */
  posts?: string;
  /** The end plates over the couplers. */
  endPlate: string;
  /** A bright line across the end plates under the walkway. */
  endStripe?: string;
  /** The side sills' own paint, deeper part included. Default the frame's. */
  sill?: string;
  /** Louvres in the cabinets under and beside the cab: x spans. */
  boxLouvres: ReadonlyArray<readonly [number, number]>;
  /** The railroad's name, number and emblems on the sides. */
  decorate: (m: MeshBuilder, number: string) => void;
  /** An emblem on the short hood's middle plane. */
  noseEmblem?: (m: MeshBuilder) => void;
}

const C = {
  upYellow: paint("#f4b92a"), upGrey: paint("#9fa2a3"), upRed: paint("#b5202b"), upTruck: paint("#7d8082", 0.8), upWhite: paint("#f1f0ea"), upBlue: paint("#24407c"),
  prrGreen: paint("#1e2d24"), prrBuff: paint("#d6b768"), prrSafety: paint("#e2b833"),
  atsfBlue: paint("#1f3d7a"), atsfYellow: paint("#f1c21c"),
  truckBlack: paint("#2b2c2f", 0.85), boardDark: paint("#1d1e20", 0.5),
};
const pick = (...names: Array<keyof typeof C>) => Object.fromEntries(names.map((n) => [n, C[n]]));

/** Union Pacific 211: armour yellow to the red stripe 1.9 m over the deck, harbour mist grey above, grey frame; the name spaced wide along the hood, the number under it and on the cabinet, the shield on the cab. */
function unionPacific(): Gp9Livery {
  const bands: Band[] = [[0, 3.45, "upYellow"], [3.45, 3.52, "upRed"], [3.52, 9, "upGrey"]];
  return {
    title: "Union Pacific", railroad: "UNION PACIFIC", letterH: 0.27, letterY: 1.29, number: "211",
    palette: { ...pick("upYellow", "upGrey", "upRed", "upTruck", "upWhite", "upBlue"), seam: paint("#8d6d22") },
    body: bands, cab: bands, ends: bands, roof: "upGrey",
    frame: "upGrey", sillStripe: [0.03, 0.13, "upRed"], trucks: "upTruck", pilot: "upGrey", endPlate: "upGrey",
    letter: "upRed", numberMat: "upRed", rails: "upYellow",
    dynamicBrake: false, board: "numberBoard", boardText: "black", endRails: "upYellow", boxLouvres: [[5.14, 5.56]],
    decorate: (m, number) => {
      m.scope("name", () => { for (const s of sides) onWall(m, "upRed", s, HOOD.half + 0.012, -3.725, 2.84, letters("UNION PACIFIC", 0.27, 0.235, 0.165, 0.052)); });
      m.scope("number", () => {
        for (const s of sides) {
          onWall(m, "upRed", s, HOOD.half + 0.012, -3.785, 2.2, letters(number, 0.26, 0.17, 0.055, 0.045));
          onWall(m, "upRed", s, CAB.half + 0.008, 3.69, 1.68, letters(number, 0.26, 0.17, 0.055, 0.045));
        }
      });
      m.scope("shields", () => { for (const s of sides) upShield((mat, pts, layer) => wallPoly(m, mat, s, CAB.half + 0.006 + layer * 0.004, pts.map(([u, v]): [number, number] => [3.74 + s * u, 2.32 + v])), 0.57); });
    },
  };
}

/** Pennsylvania 7006 (and 7000): Brunswick green all over, the name in buff roman letters spaced wide over the louvres, the number on the cab, safety-yellow stairs. */
function pennsylvania(): Gp9Livery {
  return {
    title: "Pennsylvania", railroad: "PENNSYLVANIA", letterH: 0.21, letterY: 1.43, number: "7006",
    palette: { ...pick("prrGreen", "prrBuff", "prrSafety", "truckBlack", "boardDark"), seam: paint("#101a14") },
    body: [[0, 9, "prrGreen"]], roof: "prrGreen", frame: "prrGreen",
    trucks: "truckBlack", pilot: "prrGreen", endPlate: "prrGreen", letter: "prrBuff", numberMat: "prrBuff", rails: "prrGreen",
    dynamicBrake: true, board: "boardDark", boardText: "white", endRails: "prrSafety", endStripe: "prrSafety", boxLouvres: [[5.13, 5.52]],
    decorate: (m, number) => {
      m.scope("name", () => { for (const s of sides) onWall(m, "prrBuff", s, HOOD.half + 0.012, -1.63, 2.97, letters("PENNSYLVANIA", 0.21, 0.2, 0.27, 0.042, 0.1)); });
      m.scope("number", () => { for (const s of sides) onWall(m, "prrBuff", s, CAB.half + 0.008, 3.76, 2.58, letters(number, 0.18, 0.165, 0.085, 0.036, 0.08)); });
    },
  };
}

/** Santa Fe's 1960s freight scheme as on 2879: blue, yellow hood ends, a yellow stripe along the hoods and 0.5 m lower across the cab, yellow sill; the great name, the cross on the short hood. */
function santaFe(): Gp9Livery {
  const bands: Band[] = [[0, 3.45, "atsfBlue"], [3.45, 3.52, "atsfYellow"], [3.52, 9, "atsfBlue"]];
  return {
    title: "Santa Fe", railroad: "SANTA FE", letterH: 1.3, letterY: 0.36, number: "2879",
    palette: { ...pick("atsfBlue", "atsfYellow", "truckBlack", "boardDark"), seam: paint("#142a56") },
    body: bands, cab: [[0, 2.99, "atsfBlue"], [2.99, 3.045, "atsfYellow"], [3.045, 9, "atsfBlue"]], ends: [[0, 9, "atsfYellow"]], roof: "atsfBlue",
    frame: "truckBlack", sill: "atsfYellow", trucks: "truckBlack", pilot: "truckBlack", endPlate: "truckBlack",
    letter: "atsfYellow", numberMat: "atsfYellow", rails: "atsfYellow", posts: "truckBlack",
    dynamicBrake: true, board: "boardDark", boardText: "white", endRails: "atsfYellow", endStripe: "atsfYellow", boxLouvres: [[3.07, 3.49], [3.94, 4.38], [5.11, 5.52]],
    decorate: (m, number) => {
      m.scope("name", () => { for (const s of sides) onWall(m, "atsfYellow", s, HOOD.half + 0.012, -2.485, 1.92, santaFeName()); });
      m.scope("number", () => { for (const s of sides) onWall(m, "atsfYellow", s, CAB.half + 0.008, 3.71, 2.5, letters(number, 0.31, 0.27, 0.075, 0.05, 0.1)); });
    },
    noseEmblem: (m) => santaFeCross(m, 1, ENDS.front, 3.11, 0.42, "boardDark", "atsfYellow"),
  };
}

export const GP9_PAINT: Record<string, Gp9Livery> = {
  unionPacific: unionPacific(),
  pennsylvania: pennsylvania(),
  santaFe: santaFe(),
};

// ---------------------------------------------------------------------------
// The design

export function buildGp9(l: Gp9Livery): MeshBuilder {
  const m = new MeshBuilder({
    ...US_PALETTE, ...l.palette,
    classLamp: { ...paint("#e6dccb", 0.3), lamp: { role: "tail" } },
  });
  m.scope("frame", () => frame(m, l));
  m.scope("long hood", () => longHood(m, l));
  m.scope("front", () => shortHood(m, l));
  m.scope("cab", () => cab(m, l));
  m.scope("cabinets", () => cabinets(m, l));
  m.scope("walkways", () => walkways(m, l));
  m.scope("trucks", () => {
    m.scope("front truck", () => m.bogie(() => blombergTruck(m, l.trucks, 1)));
    m.scope("rear truck", () => m.bogie(() => blombergTruck(m, l.trucks, -1)));
  });
  m.scope("underframe", () => underframe(m));
  return m;
}

const span = (e: number, a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);

function frame(m: MeshBuilder, l: Gp9Livery): void {
  const sill = l.sill ?? l.frame, w = WELL.x;
  m.scope("deck", () => {
    // its edge in the sill's paint, the tread plates on top
    block(m, sill, -w, w, D - 0.04, D - 0.004, -DECK_HALF, DECK_HALF);
    block(m, "walk", -w + 0.002, w - 0.002, D - 0.02, D, -DECK_HALF + 0.03, DECK_HALF - 0.03);
    for (const e of sides) block(m, "walk", ...span(e, w, END), D - 0.04, D, -WELL.z, WELL.z);
    // the draft gear's pockets, dark behind the stairs
    for (const e of sides) block(m, "underframe", ...span(e, 7.06, END - 0.01), 0.62, SILL.foot - 0.1, -0.92, 0.92);
    block(m, l.frame, -END, END, SILL.foot - 0.1, D - 0.04, -WELL.z + 0.02, WELL.z - 0.02);
  });
  // the side sill: 0.25 m deep at the ends, 0.6 m between the trucks, sloping between
  m.scope("side sills", () => {
    const foot = SILL.foot, top = D - 0.04;
    for (const s of sides) {
      const z = s * SILL.z, back = s * (SILL.z - 0.05);
      const outline: UV[] = [[-w, foot], [-2.84, foot], [-2.19, SILL.drop], [2.27, SILL.drop], [2.88, foot], [w, foot], [w, top], [-w, top]];
      polygon(m, sill, outline.map(([x, y]): Vec3 => [x, y, z]), [0, 0, s]);
      polygon(m, l.frame, outline.map(([x, y]): Vec3 => [x, y, back]), [0, 0, -s]);
      for (let i = 0; i < 5; i++) {
        const a = outline[i]!, b = outline[i + 1]!;
        const q: Vec3[] = [[a[0], a[1], z], [b[0], b[1], z], [b[0], b[1], back], [a[0], a[1], back]];
        m.facets(sill, [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [b[1] - a[1], -(b[0] - a[0]), 0]);
      }
      // the four hand slots in the deep part, the refuelling point behind them
      for (let i = 0; i < 4; i++) wallPoly(m, "black", s, SILL.z + 0.004, rounded(-0.36 + i * 0.59, 0.08 + i * 0.59, 0.985, 1.075, 0.04, 2));
      polygon(m, "black", ngon(10, 0.085, 0, -0.72, 1.33).map(([x, y]): Vec3 => [x, y, s * (SILL.z + 0.004)]), [0, 0, s]);
      polygon(m, "hose", ngon(8, 0.05, 0, -0.72, 1.33).map(([x, y]): Vec3 => [x, y, s * (SILL.z + 0.008)]), [0, 0, s]);
    }
  });
  if (l.sillStripe)
    m.scope("sill stripe", () => {
      const [a, b, mat] = l.sillStripe!;
      for (const s of sides) decalZ(m, mat, s * (SILL.z + 0.004), s, -w, w, D - b, D - a);
    });
  for (const e of [1, -1])
    m.scope(e > 0 ? "front end" : "rear end", () => {
      // the end plate from the rail clearance to a kerb over the deck, its lower corners cut back
      m.scope("pilot", () => {
        const pts: UV[] = [[-1.2, 0.2], [1.2, 0.2], [1.4, 0.42], [1.4, 1.58], [1.34, 1.64], [-1.34, 1.64], [-1.4, 1.58], [-1.4, 0.42]];
        m.slab(l.endPlate, pts.map(([z, y]): Vec3 => [e * (END + 0.03), y, z]), [-e * 0.06, 0, 0]);
        // the footboards' brackets under the coupler
        for (const s of sides) block(m, l.pilot, ...span(e, END - 0.02, END + 0.2), 0.3, 0.35, ...side(s, 0.55, 1.25));
        block(m, "black", ...span(e, END + 0.03, END + 0.036), 0.58, 1.12, -0.3, 0.3);
        if (l.endStripe) decalX(m, l.endStripe, e * (END + 0.034), e, -1.4, 1.4, 1.36, 1.41);
      });
      m.scope("coupler", () => knuckleCoupler(m, e, END, LENGTH / 2, 0.88));
      m.scope("hoses", () => {
        // the train line beside the coupler and three multiple-unit hoses hanging from each side of the plate
        for (const s of sides) {
          rail(m, "rubber", [[e * (END + 0.03), 0.72, s * 0.42], [e * (END + 0.13), 0.66, s * 0.42], [e * (END + 0.17), 0.4, s * 0.4]], 0.028);
          for (let i = 0; i < 3; i++) rail(m, "rubber", [[e * (END + 0.03), 1.23, s * (0.8 + i * 0.09)], [e * (END + 0.12), 1.13, s * (0.8 + i * 0.09)], [e * (END + 0.1), 0.72, s * (0.76 + i * 0.08)]], 0.018);
          block(m, "black", ...span(e, END + 0.03, END + 0.07), 1.2, 1.28, ...side(s, 0.75, 1.05));
        }
        block(m, "black", ...span(e, END + 0.03, END + 0.1), 1.47, 1.6, -0.08, 0.08);
      });
      // the stairs in each well: four treads climbing inward behind the end plate, a plate against the truck
      m.scope("steps", () => {
        for (const s of sides) {
          for (const [y, z] of [[0.48, 1.5], [0.84, 1.41], [1.19, 1.32]] as const) {
            block(m, "walk", ...span(e, w + 0.03, END - 0.03), y, y + 0.03, ...side(s, WELL.z - 0.02, z));
            decalZ(m, l.endRails, s * (z + 0.004), s, ...span(e, w + 0.03, END - 0.03), y - 0.012, y + 0.042);
          }
          decalZ(m, l.endRails, s * (WELL.z + 0.004), s, ...span(e, w + 0.03, END - 0.03), D - 0.05, D - 0.002);
          m.slab(l.frame, ([[WELL.z - 0.02, 0.36], [1.52, 0.36], [1.52, D - 0.042], [WELL.z - 0.02, D - 0.042]] as UV[]).map(([z, y]): Vec3 => [e * (w + 0.03), y, s * z]), [-e * 0.03, 0, 0]);
          // the outer stringer: from the bottom tread up to the deck, following the climb
          m.slab(l.frame, ([[WELL.z - 0.02, 0.44], [1.52, 0.44], [1.52, 0.56], [1.36, 1.24], [1.2, D - 0.042], [WELL.z - 0.02, D - 0.042]] as UV[]).map(([z, y]): Vec3 => [e * (END - 0.034), y, s * z]), [-e * 0.03, 0, 0]);
        }
      });
    });
}

/** An end of either hood, facing e: twin headlights down the middle plane, a number board and a class light on each swept plane, the ladder of grab irons on the right-hand one. */
function hoodEnd(m: MeshBuilder, l: Gp9Livery, e: number): void {
  const xf = e > 0 ? ENDS.front : -ENDS.rear;
  const paintOf = (y: number) => matAt(l.ends ?? l.cab ?? l.body, y);
  m.scope("lamps", () => {
    for (const y of [4.0, 3.75]) {
      extrude(m, paintOf(y), "x", ngon(12, 0.128, 0, 0, y), span(e, xf - 0.03, xf + 0.07));
      extrude(m, "black", "x", ngon(12, 0.112, 0, 0, y), span(e, xf + 0.07, xf + 0.09));
      extrude(m, "lampHead", "x", ngon(12, 0.09, 0, 0, y), span(e, xf + 0.09, xf + 0.1));
    }
  });
  m.scope("number boards", () => { for (const s of sides) numberBoard(m, e, s, paintOf(3.7), l.board, l.boardText, l.number); });
  m.scope("class lights", () => {
    for (const s of sides) {
      // a teardrop housing drawn back toward the middle, the lens at its outer end
      const tc = 0.715, y = 4.055, shell: UV[] = [];
      for (let i = 0; i <= 6; i++) {
        const a = -Math.PI / 2 + (Math.PI * i) / 6;
        shell.push([0.08 * Math.cos(a), y + 0.08 * Math.sin(a)]);
      }
      shell.push([-0.17, y + 0.045], [-0.17, y - 0.045]);
      const n = facetNormal(e, s), put = (u: number, v: number, off: number) => facetPoint(e, s, tc + u, v, off);
      m.slab(paintOf(4.05), shell.map(([u, v]) => put(u, v, 0.055)), n.map((v) => -0.07 * v) as Vec3);
      polygon(m, "classLamp", ngon(8, 0.05, 0, 0, 0).map(([u, v]) => put(u, y + v, 0.06)), n);
    }
  });
  m.scope("ladder", () => {
    // the rungs' ends bent up and bolted to the plane
    for (const y of [4.03, 3.5, 3.05, 2.59, 2.13]) {
      const p = (t: number, dy: number, off: number) => facetPoint(e, e, t, y + dy, off);
      rail(m, l.rails, [p(0.1, 0.07, 0.0), p(0.1, 0.07, 0.07), p(0.12, 0, 0.09), p(0.53, 0, 0.09), p(0.55, 0.07, 0.07), p(0.55, 0.07, 0.0)], 0.014);
    }
  });
  m.scope("seams", () => {
    // the joint over the lower part
    for (const s of sides) facetPoly(m, "seam", e, s, 0, [[0, 2.336], [-e * s * FACET, 2.336], [-e * s * FACET, 2.35], [0, 2.35]], 0.004);
    decalX(m, "seam", e * (xf + 0.004), e, -ENDS.mid, ENDS.mid, 2.336, 2.35);
  });
  m.scope("roof grabs", () => {
    for (const s of sides) rail(m, l.rails, [[e * (xf - 0.56), HOOD.top - 0.03, s * 0.66], [e * (xf - 0.55), HOOD.top + 0.09, s * 0.62], [e * (xf - 0.19), HOOD.top + 0.09, s * 0.17], [e * (xf - 0.18), HOOD.top - 0.03, s * 0.15]], 0.014);
  });
}

function longHood(m: MeshBuilder, l: Gp9Livery): void {
  const zw = HOOD.half, top = HOOD.top;
  m.scope("hood", () => hoodShell(m, CAB.x0, -1, l.body, l.ends ?? l.body, l.roof));
  const frameMat = matAt(l.body, 4.0);
  m.scope("radiator screens", () => {
    // three screens high at the rear under the two roof fans
    for (const s of sides) for (const [x0, x1] of [[-6.41, -5.67], [-5.59, -4.86], [-4.78, -4.04]] as const) screen(m, frameMat, s, zw, x0, x1, 3.61, 4.05, 12);
  });
  m.scope("air intakes", () => {
    for (const s of sides) for (const [x0, x1] of [[0.83, 1.46], [1.53, 2.16]] as const) screen(m, frameMat, s, zw, x0, x1, 3.61, 4.05, 10);
  });
  const columns: ReadonlyArray<readonly [number, number, number, number]> = [
    [-6.68, -6.22, 2.65, 3.09], // the vent by the rear corner
    [-1.31, -0.81, 2.46, 2.96], [-1.31, -0.81, 3.02, 3.42], [-0.71, -0.21, 2.46, 2.96], [-0.71, -0.21, 3.02, 3.42], [-0.05, 0.45, 2.46, 2.96], [-0.05, 0.45, 3.02, 3.42], // the engine room's
    [0.94, 1.36, 2.1, 2.58], [0.94, 1.36, 2.64, 3.09], [1.5, 1.92, 2.1, 2.58], [1.5, 1.92, 2.64, 3.09], // the generator's
  ];
  m.scope("louvres", () => { for (const s of sides) for (const [a, b, c, d] of columns) louvres(m, l.body, s, zw, a, b, c, d); });
  m.scope("doors", () => {
    const seams = [-6.16, -5.41, -4.86, -3.8, -3.21, -2.66, -2.08, -1.9, -1.36, -0.76, -0.16, 0.5, 0.88, 1.43, 1.98];
    for (const s of sides) {
      const z = s * (zw + 0.004);
      for (const x of seams) decalZ(m, "seam", z, s, x - 0.007, x + 0.007, D + 0.1, x > -4 && x < 0.6 ? 3.78 : 3.52);
      decalZ(m, "seam", z, s, -3.8, 0.6, 3.773, 3.787);
      for (const x of [-3.86, 0.66]) decalZ(m, "seam", z, s, x - 0.007, x + 0.007, 3.52, 4.1);
      for (const x of [-5.8, -5.1, -3.5, -2.9, -2.4, -1.6, -0.5, 0.15, 1.7]) {
        block(m, "black", x - 0.03, x + 0.03, 3.6 - (x > -4 && x < 0.6 ? 0 : 0.2), 3.68 - (x > -4 && x < 0.6 ? 0 : 0.2), ...side(s, zw - 0.01, zw + 0.015));
        block(m, "black", x - 0.03, x + 0.03, 1.82, 1.9, ...side(s, zw - 0.01, zw + 0.015));
      }
    }
  });
  m.scope("fans", () => { for (const x of [-5.95, -4.55]) fan(m, l.roof, x, top - 0.02, 0.13, 0.62); });
  if (l.dynamicBrake)
    m.scope("dynamic brake", () => {
      brakeHatch(m, l.roof, l.body, "louvre");
      fan(m, l.roof, (HATCH.x0 + HATCH.x1) / 2, HATCH.top - 0.03, 0.08, 0.62);
    });
  m.scope("exhausts", () => {
    // the two stacks fore and aft of the engine's middle
    const y = top - 0.02, h = l.dynamicBrake ? 0.27 : 0.17;
    exhaust(m, l.dynamicBrake ? -0.5 : -0.93, 0, y, y + h, 0.24, 0.5);
    const rear = l.dynamicBrake ? -3.5 : -3.2;
    block(m, "exhaust", rear - 0.12, rear + 0.12, y, y + h, -0.25, 0.25);
  });
  m.scope("lifting eyes", () => {
    for (const x of [-6.6, 0.55]) for (const s of sides) m.tube("black", "x", s * 0.6, top + 0.02, 0.05, 0.03, x - 0.012, x + 0.012, 8);
  });
  m.scope("horn", () => {
    block(m, "horn", 1.05, 1.15, top - 0.02, top + 0.14, -0.3, 0.3);
    for (const z of [-0.22, 0, 0.22]) horn(m, z === 0 ? -1 : 1, 1.1, z, top + 0.2);
  });
  m.scope("lettering", () => l.decorate(m, l.number));
  m.scope("rear headlight", () => hoodEnd(m, l, -1));
}

function shortHood(m: MeshBuilder, l: Gp9Livery): void {
  m.scope("short hood", () => hoodShell(m, CAB.x1, 1, l.body, l.ends ?? l.body, l.roof));
  m.scope("doors", () => {
    for (const s of sides) {
      const z = s * (HOOD.half + 0.004);
      decalZ(m, "seam", z, s, 5.99, 6.004, BOX.top + 0.02, 3.42);
      for (const x of [5.62, 6.3]) block(m, "black", x - 0.045, x + 0.045, 2.96, 3.03, ...side(s, HOOD.half - 0.01, HOOD.half + 0.015));
    }
  });
  m.scope("headlight", () => hoodEnd(m, l, 1));
  if (l.noseEmblem) m.scope("emblem", () => l.noseEmblem!(m));
}

/** The cab's roof from one eave over the crown to the other: (z, y), right half first. */
const ROOF: readonly UV[] = [[1.53, CAB.eave], [1.5, 3.96], [1.41, 4.06], [1.2, 4.185], [0.85, 4.32], [0.42, 4.42], [0, CAB.top]];

function cab(m: MeshBuilder, l: Gp9Livery): void {
  const bands = l.cab ?? l.body, roofMat = l.cabRoof ?? l.roof;
  m.scope("shell", () => {
    const right = ROOF.map((p): [number, number] => [p[0], p[1]]), left = ROOF.slice(0, -1).map((p): [number, number] => [-p[0], p[1]]);
    const sec: Array<[number, number]> = [[-CAB.half, D], [CAB.half, D], ...right];
    for (let i = left.length - 1; i >= 0; i--) sec.push(left[i]!);
    // the roof bends down to the eaves in the roof's paint
    paintedSweep(m, "x", sec, CAB.x0, CAB.x1, { bands, ends: bands, roofFrom: CAB.eave + 0.01, roof: roofMat });
  });
  m.scope("eaves", () => { for (const s of sides) block(m, roofMat, CAB.x0 - 0.02, CAB.x1 + 0.02, CAB.eave + 0.01, CAB.eave + 0.04, ...side(s, CAB.half - 0.02, CAB.half + 0.03)); });
  // tall round-cornered windows either side of both hoods, louvres under them
  const pane = (scope: string, x: number, e: number, y0: number, y1: number) => m.scope(scope, () => {
    for (const s of sides) {
      const ring = (inset: number, r: number, off: number): Vec3[] => rounded(1.0 + inset, 1.42 - inset, y0 + inset, y1 - inset, r).map(([z, y]): Vec3 => [x + e * off, y, s * z]);
      polygon(m, "rubber", ring(0, 0.09, 0.006), [e, 0, 0]);
      polygon(m, "glass", ring(0.03, 0.065, 0.01), [e, 0, 0]);
      for (let i = 0; i < 4; i++) decalX(m, "louvre", x + e * 0.006, e, ...side(s, 1.05, 1.32), y0 - 0.36 + i * 0.07, y0 - 0.33 + i * 0.07);
      if (e > 0) m.rod("black", [x + 0.03, y1 + 0.02, s * 1.24], [x + 0.03, y1 - 0.42, s * 1.12], 0.009, 4);
    }
  });
  pane("windscreen", CAB.x1, 1, 3.12, 3.86);
  pane("rear windows", CAB.x0, -1, 3.2, 3.9);
  m.scope("side windows", () => {
    const xa = 3.25, xb = 4.17, xm = (xa + xb) / 2, y0 = 3.04, y1 = 3.81;
    for (const s of sides) {
      const z = CAB.half + 0.004;
      decalZ(m, "steel", s * z, s, xa, xb, y0, y1);
      decalZ(m, "glass", s * (z + 0.004), s, xa + 0.035, xm - 0.02, y0 + 0.035, y1 - 0.035);
      decalZ(m, "glass", s * (z + 0.004), s, xm + 0.02, xb - 0.035, y0 + 0.035, y1 - 0.035);
      block(m, matAt(bands, 3.4), xa - 0.05, xb + 0.05, y0 - 0.035, y0, ...side(s, CAB.half - 0.01, CAB.half + 0.03));
    }
  });
  m.scope("seams", () => {
    for (const s of sides) {
      decalZ(m, "seam", s * (CAB.half + 0.004), s, CAB.x0, CAB.x1, BOX.top - 0.007, BOX.top + 0.007);
      for (const x of [CAB.x0 + 0.02, CAB.x1 - 0.02]) decalZ(m, "seam", s * (CAB.half + 0.004), s, x - 0.006, x + 0.006, D + 0.02, BOX.top - 0.007);
    }
  });
}

/** The cabinets level with the cab: beside the short hood to the front stairs, a short piece behind the cab, with steps up to its rear door on the left. */
function cabinets(m: MeshBuilder, l: Gp9Livery): void {
  const mat = matAt(l.cab ?? l.body, 2), top = BOX.top, zi = HOOD.half - 0.03, zo = CAB.half;
  const f = BOX.front;
  // the side plates, their free corners cut and rounded
  const plateOf = (pts: readonly UV[], s: number) => m.slab(mat, pts.map(([x, y]): Vec3 => [x, y, s * zo]), [0, 0, -s * 0.03]);
  m.scope("beside the short hood", () => {
    for (const s of sides) {
      plateOf([[CAB.x1, D], [f, D], [f, 2.0], [f - 0.05, 2.12], [f - 0.14, 2.235], [f - 0.22, top], [CAB.x1, top]], s);
      // the walkway on the cabinet and the two steps down from it, inside the plate
      block(m, "walk", CAB.x1, 6.62, D, top - 0.004, ...side(s, zi, zo - 0.03));
      block(m, "walk", 6.62, 6.98, D, 1.92, ...side(s, 0.4, zo - 0.03));
      for (const [x, y] of [[6.62, top - 0.004], [6.98, 1.92]] as const) decalX(m, l.endRails, x + 0.004, 1, ...side(s, x > 6.9 ? 0.72 : HOOD.half, zo - 0.03), y - 0.045, y - 0.002);
    }
  });
  m.scope("behind the cab", () => {
    for (const s of sides) {
      const r = s > 0 ? BOX.rearRight : BOX.rearLeft;
      plateOf([[CAB.x0, D], [CAB.x0, top], [r + 0.14, top], [r + 0.03, 2.13], [r, 1.98], [r, D]], s);
      if (s > 0) block(m, mat, r + 0.12, CAB.x0, D, top - 0.004, ...side(s, zi, zo - 0.03));
      else {
        block(m, "walk", r + 0.36, CAB.x0, D, top - 0.004, ...side(s, zi, zo - 0.03));
        block(m, "walk", r + 0.03, r + 0.36, D, 1.92, ...side(s, zi, zo - 0.03));
        for (const [x, y] of [[r + 0.36, top - 0.004], [r + 0.03, 1.92]] as const) decalX(m, l.endRails, x - 0.004, -1, ...side(s, HOOD.half, zo - 0.03), y - 0.045, y - 0.002);
      }
    }
  });
  m.scope("doors", () => {
    for (const s of sides) {
      const z = s * (zo + 0.004);
      for (const x of [5.99, 6.66]) decalZ(m, "seam", z, s, x - 0.006, x + 0.006, D + 0.02, top - 0.03);
      for (const x of [2.86, 3.76, 4.6, 4.88, 5.88, 6.33]) block(m, "black", x - 0.03, x + 0.03, 2.08, 2.18, ...side(s, zo - 0.01, zo + 0.014));
      for (const [a, b] of l.boxLouvres) louvres(m, l.cab ?? l.body, s, zo, a, b, 1.64, 2.12, 0.07);
    }
  });
}

function walkways(m: MeshBuilder, l: Gp9Livery): void {
  const posted = l.posts ?? l.rails;
  const y = 2.55, yc = 3.23, z = DECK_HALF - 0.005;
  const posts = [-6.89, -5.64, -4.43, -3.2, -1.96, -0.72];
  for (const s of sides)
    m.scope(s > 0 ? "right rail" : "left rail", () => {
      const p = (x: number, h: number): Vec3 => [x, h, s * z];
      // along the long hood, rising to the cab's rear corner: over the cabinet on the right, further back up the steps on the left
      const up: Vec3[] = s > 0 ? [p(-6.89, y), p(2.23, y), p(2.52, yc - 0.03), p(2.62, yc), p(2.8, yc), [2.8, yc, s * (CAB.half - 0.01)]] : [p(-6.89, y), p(1.02, y), p(1.4, yc - 0.03), p(1.5, yc), p(2.8, yc), [2.8, yc, s * (CAB.half - 0.01)]];
      rail(m, l.rails, up);
      for (const x of [...posts, ...(s > 0 ? [0.46, 1.68] : [0.4])]) post(m, posted, x, s, 1.36, y);
      if (s < 0) post(m, posted, 1.5, s, 2.06, yc);
      // beside the short hood on two posts from the cabinet's plate
      rail(m, l.rails, [[4.62, yc, s * (CAB.half - 0.01)], p(4.62, yc), p(6.72, yc)]);
      for (const x of [5.98, 6.66]) post(m, posted, x, s, 2.06, yc);
    });
  m.scope("stair rails", () => {
    for (const s of sides) {
      const p = (x: number, h: number): Vec3 => [x, h, s * z];
      rail(m, l.endRails, [p(6.72, yc), p(6.86, yc - 0.03), p(7.32, 2.46), p(7.33, 1.06), [7.36, 1.0, s * 1.5]], 0.021);
      rail(m, l.endRails, [p(-6.89, y), p(-7.27, y), p(-7.33, y - 0.06), p(-7.33, 1.0), [-7.36, 0.95, s * 1.5]], 0.021);
      for (const e of sides) rail(m, l.endRails, [[e * (END - 0.04), y, s * 1.02], [e * (END - 0.04), y - 0.05, s * 1.13], [e * (END - 0.02), 1.78, s * 1.52], [e * (END - 0.02), 0.82, s * 1.52], [e * (END - 0.03), 0.76, s * 1.44]], 0.021);
    }
  });
  m.scope("end rails", () => {
    for (const e of sides)
      for (const s of sides) {
        const x = e * (END - 0.04);
        rail(m, posted, [[x, y, s * 0.36], [x, y, s * 1.02]]);
        for (const v of [0.38, 1.0]) m.prism(posted, ngon(4, 0.034, Math.PI / 4, x, s * v), D, y);
      }
    // between the middle posts the drop plate to the next unit, folded up, and the chain
    for (const e of sides) {
      const x = e * (END - 0.06), arch: UV[] = [[-0.32, 1.7], [0.32, 1.7], [0.32, 2.14], [0.2, 2.2], [0, 2.22], [-0.2, 2.2], [-0.32, 2.14]];
      m.slab(l.endPlate, arch.map(([z, v]): Vec3 => [x, v, z]), [-e * 0.03, 0, 0]);
      rail(m, "black", ([[-0.36, 2.48], [-0.2, 2.36], [0, 2.32], [0.2, 2.36], [0.36, 2.48]] as UV[]).map(([z, v]): Vec3 => [e * (END - 0.04), v, z]), 0.012);
    }
  });
}

/** A flat walkway post on side s at x, its foot bolted to the sill's or the cabinet's face at y0. */
function post(m: MeshBuilder, mat: string, x: number, s: number, y0: number, y1: number): void {
  block(m, mat, x - 0.028, x + 0.028, y0, y1, ...side(s, DECK_HALF + 0.001, DECK_HALF + 0.027));
}

function underframe(m: MeshBuilder): void {
  m.scope("fuel tank", () => {
    const x0 = -1.62, x1 = 2.45, half: UV[] = [[0, 0.27], [0.75, 0.28], [1.05, 0.34], [1.24, 0.47], [1.31, 0.64], [1.28, 0.82], [1.16, 0.98], [1.0, 1.06], [0, 1.06]];
    const ring: Array<[number, number]> = half.map((p): [number, number] => [p[0], p[1]]);
    for (let i = half.length - 2; i >= 1; i--) ring.push([-half[i]![0], half[i]![1]]);
    m.sweep("tank", "x", ring, x0, ring, x1);
    // the bands round it, the filler and the gauge
    for (const x of [-1.2, 0.4, 2.0]) m.sweep("underframe", "x", ring.map(([z, y]): [number, number] => [z * 1.012, 0.66 + (y - 0.66) * 1.02]), x - 0.03, ring.map(([z, y]): [number, number] => [z * 1.012, 0.66 + (y - 0.66) * 1.02]), x + 0.03);
    for (const s of sides) {
      block(m, "steel", -0.5, -0.38, 0.68, 0.8, ...side(s, 1.27, 1.335));
    }
  });
  m.scope("air reservoirs", () => {
    for (const s of sides)
      for (const z of [0.5, 1.02]) {
        const q = ngon(12, 0.23, Math.PI / 12, s * z, 0.66);
        m.sweep("tank", "x", q, -2.4, q, -1.72);
      }
    block(m, "underframe", -2.3, -1.8, 0.88, 1.3, -1.2, 1.2);
  });
  m.scope("frame between the trucks", () => {
    // the dark well between the sills that the tank hangs in
    block(m, "underframe", -2.6, 2.6, 1.0, SILL.foot - 0.1, -1.3, 1.3);
  });
}

// ---------------------------------------------------------------------------
// The distant model

export function gp9Lod(l: Gp9Livery, budget = 100): MeshBuilder {
  const top = HOOD.top - 0.02, ends = l.ends ?? l.body, cabPaint = l.cab ?? l.body;
  const unstriped = (src: readonly Band[]): Band[] => src.filter((b) => b[1] - b[0] > 0.1).map((b, i, all): Band => [b[0], i + 1 < all.length ? all[i + 1]![0] : b[1], b[2]]);
  const hood = (x0: number, x1: number, e: number): LodShell => ({
    y0: D, xc: (x0 + x1) / 2, tip: [[D, (x1 - x0) / 2], [top, (x1 - x0) / 2]], hw: [[D, HOOD.half], [top, HOOD.half]],
    side: lodBands(e < 0 ? l.body : unstriped(l.body), D, top), end: lodBands(unstriped(ends), D, top), roof: l.roof, ends: [e],
  });
  const roofMat = l.cabRoof ?? l.roof;
  // the cab a plain box to the middle of its roof's curve, the stripe (7 cm) left to the long hood
  // a paint edge across the side window moves up to its top, which saves the tank's triangles
  const edge = (y: number) => (y > 3.04 && y < 3.81 ? 3.81 : y);
  const cabSide = unstriped(cabPaint).map((b): Band => [edge(b[0]), edge(b[1]), b[2]]);
  const crown = CAB.top - 0.12;
  const box: LodShell = {
    y0: D, xc: (CAB.x0 + CAB.x1) / 2, tip: [[D, (CAB.x1 - CAB.x0) / 2], [crown, (CAB.x1 - CAB.x0) / 2]],
    hw: [[D, CAB.half], [crown, CAB.half]],
    side: lodBands(cabSide, D, crown), end: [[D, crown, matAt(cabPaint, 2)]], roof: roofMat,
    sideWindows: sideWindows([{ u: [3.25, 4.17], y: [3.04, 3.81] }]).map((w) => ({ ...w, optional: 90 })),
  };
  const boxes: LocoBox[] = [
    { name: "frame", mat: l.sill ?? l.frame, x: [-END, END], y: [1.2, D], w: SILL.z, top: l.frame },
    { name: "cabinets", mat: matAt(cabPaint, 2), x: [CAB.x1, BOX.front - 0.05], y: [D, BOX.top], w: CAB.half, optional: 70 },
    { name: "fuel tank", mat: "tank", x: [-2.4, 2.45], y: [0.35, 1.2], w: 1.3, top: false, optional: 80 },
    ...sides.map((e): LocoBox => ({ name: "pilot", mat: l.endPlate, x: span(e, END - 0.1, END), y: [0.2, 1.2], w: 1.4, top: false, optional: 30 })),
    ...(l.dynamicBrake ? [{ name: "dynamic brake", mat: l.roof, x: [-3.4, -0.6] as const, y: [top, HATCH.top] as const, w: [1.0, 0.6] as const, optional: 40 }] : []),
  ];
  return locoLod({
    palette: { ...US_PALETTE, ...l.palette },
    shells: [hood(ENDS.rear + 0.2, CAB.x0, -1), hood(CAB.x1, ENDS.front - 0.2, 1), box],
    boxes,
    gear: sides.map((e) => ({ xc: e * TRUCK_CENTRE, half: AXLE + 0.65, top: 1.2 })),
  }, budget);
}
