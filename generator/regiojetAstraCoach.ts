// RegioJet's Astra coach: the 26.4 m air-conditioned open second class coach (Bmpz 61 81
// 20-90) that Astra Vagoane Calatori of Arad built for RegioJet from 2014 (2+2 seats, 80 of
// them, a screen at every seat), in RegioJet's yellow: yellow to the window band at 1.99 m, the
// anthracite window band to 3.21 m, the yellow eave with its two grooves to 3.72 m, the dark
// roof with a light grey roof panel behind each end's hood, the anthracite skirt between the
// bogies, anthracite ends with yellow end doors. One plug door near each end of each side, its
// leaf grey over the window band and below the yellow, yellow across it.
//
// Measured on the Commons photographs of A-RJ 61 81 20-90 013-8 (assets/regiojet-astra-coach/):
// the side by a projective fit of the three-quarter view over the body ends and the stencilled
// bogie centres (19.00 m), heights at 320 px/m on the bogie close-up (the stencilled 2.56 m
// wheelbase), the end on the head-on view. The right side is the photographed one (the A end,
// x = 0, at the reader's left); the left side follows the other side of a sister coach at
// Brno-Zidenice. The builder is the data-driven livery coach of the Czech coaches
// (liveryCoach.ts); this module adds the eave grooves, the light roof panels, the displays'
// frames and the wordmark. See docs/models/regiojet-astra-coach.md.

import { ngon, type MaterialSpec, type MeshBuilder } from "./meshBuilder.ts";
import { block, side as zs } from "./vehicleParts.ts";
import type { Vec3 } from "./meshCore.ts";
import type { GameProperties, ProceduralDesign } from "./design.ts";
import type { PxBox } from "./csdCoaches.ts";
import { COACH_CATALOG } from "./csdCoaches.ts";
import { Coach, type Pt, type Volume } from "./csdCoachParts.ts";
import { buildLiveryCoach, skinDecal, type BodyGeo, type DoorSpec, type LiveryCoachSpec, type LiverySide, type Paint, type Win } from "./liveryCoach.ts";
import { liveryCoachLod } from "./lodTrams.ts";
import { wordmarkAt } from "./letters.ts";

/** Length over buffers (stencilled 26.40 m), m. */
export const RJ_ASTRA_LENGTH = 26.4;
/** The photographed coach's running number (photo ...-06.jpg: A-RJ 61 81 20-90 013-8 Bmpz). */
export const RJ_ASTRA_NUMBER = "61 81 20-90 013-8";

/** The side and end canvases' height, m: native boxes are 0.1 m a pixel, v down from here. */
const H = 4.2;
/** A box in metres (x along the coach from the A end, y up) as native pixels. */
const M = (x0: number, y0: number, x1: number, y1: number): PxBox => [x0 * 10, (H - y1) * 10, x1 * 10, (H - y0) * 10];
/** An end box in metres (z across, y up) as native end pixels (the end canvas starts at z = -1.5). */
const E = (z0: number, y0: number, z1: number, y1: number): PxBox => [(z0 + 1.5) * 10, (H - y1) * 10, (z1 + 1.5) * 10, (H - y0) * 10];

/** The paint heights, m (bogie close-up at 320 px/m; the door's band at 255 px/m). */
export const RJ_ASTRA_BANDS = { skirtTop: 0.95, band: 1.99, bandTop: 3.21, eave: 3.72 } as const;

/** The body: 2.88 m wide, 4.03 m high, the corners and the roof's ends rounded (the head-on view). */
function body(): BodyGeo {
  const L = RJ_ASTRA_LENGTH;
  const [a, b] = [0.2, L - 0.2];
  return {
    length: L,
    section: [[1.44, 0.9], [-1.44, 0.9], [-1.44, 3.3], [-1.42, 3.5], [-1.36, 3.68], [-1.24, 3.84], [-1.0, 3.96], [-0.7, 4.01], [-0.35, 4.03], [0.35, 4.03], [0.7, 4.01], [1.0, 3.96], [1.24, 3.84], [1.36, 3.68], [1.42, 3.5], [1.44, 3.3]],
    plan: [[a, 1.28], [a + 0.1, 1.38], [a + 0.3, 1.44], [b - 0.3, 1.44], [b - 0.1, 1.38], [b, 1.28]],
    top: [[a, 3.8], [a + 0.25, 4.03], [b - 0.25, 4.03], [b, 3.8]],
    // the bogie centres stencilled 19.00 m apart
    bogies: [3.7, 22.7],
    canvas: H,
  };
}

/** The end (photo ...-02.jpg): the UIC gangway, the yellow double end door with two tall windows, the lamps at 1.95 m. */
const END = {
  gangway: E(-0.8, 1.1, 0.8, 3.45),
  door: E(-0.58, 1.15, 0.58, 3.25),
  doorWindows: [E(-0.45, 2.05, -0.1, 3.08), E(0.1, 2.05, 0.45, 3.08)],
  lampY: 1.95,
  lampZ: 1.07,
};

const PALETTE: Record<string, MaterialSpec> = {
  // the yellow of the RegioJet UIC-Z coaches (uicZCoach.ts), between the 162's and the Vectron's
  rjYellow: { color: "#f0b21c", roughness: 0.5 },
  rjGroove: { color: "#c98f12", roughness: 0.6 },
  grey: { color: "#3e4246", roughness: 0.55 },
  doorGrey: { color: "#8e9398", metallic: 0.15, roughness: 0.45 },
  roof: { color: "#4a5058", roughness: 0.7 },
  roofLight: { color: "#b4b8bc", metallic: 0.15, roughness: 0.5 },
  skirt: { color: "#3b3e42", roughness: 0.8 },
  frame: { color: "#2a2c2e", roughness: 0.6 },
  marking: { color: "#8c9095", roughness: 0.5 },
  white: { color: "#f2f2f2", roughness: 0.5 },
  rjRed: { color: "#d2202a", roughness: 0.5 },
  rjNavy: { color: "#243a8c", roughness: 0.5 },
};

/** A side's layout as distances d from the reader's left end, m. */
interface SideLayout {
  /** Window spans [d0, d1] on the band, 2.05 to 3.02 m. */
  windows: Array<[number, number]>;
  /** The destination display's span [d0, d1] (1.42 to 1.86 m, in the lower yellow). */
  display: [number, number];
  /** The class numeral's span (a white "2" at the band's top). */
  sign: [number, number];
}

/** The big windows: nine, 1.40 m wide at a 1.92 m pitch (the seat rows' pair). */
const big = (d0: number): Array<[number, number]> => Array.from({ length: 9 }, (_, k): [number, number] => [d0 + 1.92 * k, d0 + 1.92 * k + 1.4]);

/**
 * The photographed side (photo ...-01.jpg; the right side): the A end's door, a blank wall
 * (the toilet), a narrow window, the "2", nine big windows, a narrow window, the display
 * beside the B end's door.
 */
export const RIGHT_LAYOUT: SideLayout = {
  windows: [[3.85, 4.6], ...big(5.1), [22.35, 23.1]],
  display: [23.35, 23.95],
  sign: [4.68, 4.98],
};

/**
 * The other side (photo-brno-zidenice-30-nov-2019-a.jpg, a sister coach): the door, a narrow
 * window right after it, the "2", the big windows; the far end is not on the photograph: drawn
 * as the photographed side's A end turned round (a blank wall for the second toilet), then a
 * narrow window and the display beside the door, as on the photographed side.
 */
export const LEFT_LAYOUT: SideLayout = {
  windows: [[1.8, 2.55], ...big(3.15), [22.35, 23.1]],
  display: [23.35, 23.95],
  sign: [2.62, 2.92],
};

/** The doors' spans from either end, m (the plug doors' leaves, 0.96 m wide). */
const DOOR: [number, number] = [0.72, 1.68];

/** An entrance door's plug leaf, stepping out and sliding toward the coach's nearer end (doors.ts). */
const plug = (x0: number): DoorSpec["opens"] => ({ kind: "plug", leaves: 1, toward: x0 < RJ_ASTRA_LENGTH / 2 ? "low" : "high" });

/** A door: grey over the window band and at the foot, yellow across the lower band (photo ...-01.jpg). */
function door(x0: number, x1: number): DoorSpec {
  const w = x1 - x0;
  return {
    box: M(x0, 0.55, x1, 3.22),
    glass: [M(x0 + w * 0.17, 2.03, x1 - w * 0.17, 2.97)],
    paint: [[0.55, RJ_ASTRA_BANDS.skirtTop, "doorGrey"], [RJ_ASTRA_BANDS.skirtTop, RJ_ASTRA_BANDS.band, "rjYellow"], [RJ_ASTRA_BANDS.band, 3.22, "doorGrey"]],
    opens: plug(x0),
  };
}

/** Source x of distance d from the reader's left on side s (the right side reads from the A end). */
const xOf = (s: number, d: number): number => (s > 0 ? d : RJ_ASTRA_LENGTH - d);
const span = (s: number, [d0, d1]: [number, number]): [number, number] => {
  const [a, b] = [xOf(s, d0), xOf(s, d1)];
  return a < b ? [a, b] : [b, a];
};

/** The grille in the lower yellow under the sixth big window (photo ...-07.jpg), d. */
const GRILLE: [number, number] = [12.8, 13.95];
/** The wordmark's centre, d, and its cap height, foot (photo ...-09.jpg). */
export const RJ_ASTRA_WORDMARK = { d: 19.1, h: 0.22, y: 1.56 } as const;
/** The running number's centre, d (photo ...-01.jpg, on the strip under the lower seam). */
const NUMBER_D = 10.4;

function side(s: number): LiverySide {
  const lay = s > 0 ? RIGHT_LAYOUT : LEFT_LAYOUT;
  const windows: Win[] = lay.windows.map((w) => {
    const [a, b] = span(s, w);
    return M(a, 2.05, b, 3.02);
  });
  const [da, db] = span(s, lay.display);
  // the display: a dark screen in a frame, read as a small window (photo ...-10.jpg)
  windows.push(M(da, 1.42, db, 1.86));
  const doors = [door(DOOR[0], DOOR[1]), door(RJ_ASTRA_LENGTH - DOOR[1], RJ_ASTRA_LENGTH - DOOR[0])];
  const [ga, gb] = span(s, GRILLE);
  const paint: Paint[] = [
    // the corner beyond each door: the lower yellow stops at 1.45 m, anthracite under it (photo ...-01.jpg)
    { box: M(0.2, 0.9, DOOR[0] - 0.03, 1.45), mat: "grey" },
    { box: M(RJ_ASTRA_LENGTH - DOOR[0] + 0.03, 0.9, RJ_ASTRA_LENGTH - 0.2, 1.45), mat: "grey" },
    // the grille, painted body colour with darker slats: its frame
    { box: M(ga, 1.33, gb, 1.72), mat: "rjGroove" },
    // the seam over the number strip, 1.12 m
    { box: M(DOOR[1] + 0.05, 1.115, RJ_ASTRA_LENGTH - DOOR[1] - 0.05, 1.125), mat: "rjGroove" },
  ];
  // the grille's slats
  for (let k = 0; k < 7; k++) {
    const y = 1.37 + k * 0.05;
    paint.push({ box: M(ga + 0.05, y, gb - 0.05, y + 0.022), mat: "rjYellow", layer: 1 });
  }
  const [sa, sb] = span(s, lay.sign);
  return {
    windows,
    doors,
    paint,
    signs: [{ box: M(sa, 2.62, sb, 2.98), text: "2", mat: "white" }],
    numberAt: xOf(s, NUMBER_D) * 10,
  };
}

/** The Astra bogie's wheelbase (stencilled 2.56 m) and wheel radius (920 mm wheels), m. */
export const RJ_ASTRA_BOGIE = { wb: 2.56, r: 0.46 } as const;

/**
 * The Astra air-sprung bogie (photos ...-04.jpg, ...-01.jpg): the side frame's arms rising from
 * the axle boxes over the wheels and dipping to the transom, the air spring's bellows on the
 * transom up to the body, coil springs over the axle boxes, the yaw damper along the frame,
 * the vertical damper, the brake discs on the axles.
 */
function astraBogie(c: Coach, xc: number): void {
  const m = c.m;
  const { wb, r } = RJ_ASTRA_BOGIE;
  const ay = r * Math.cos(Math.PI / 24);
  const x = c.X(xc);
  m.bogie(() => {
    for (const dx of [-wb / 2, wb / 2]) m.scope("wheelset", () => c.wheelset(x + dx, r));
    m.scope("frame", () => {
      for (const s of [-1, 1]) {
        // the arms: from beyond each axle box up over the wheel, down to the transom
        for (const d of [-1, 1]) {
          const arm: Pt[] = [[d * 0.3, 0.4], [d * 1.6, 0.52], [d * 1.6, 0.7], [d * 1.05, 0.84], [d * 0.3, 0.66]];
          const poly = (d > 0 ? arm : [...arm].reverse()).map(([u, y]): [number, number] => [x + u, y]);
          const [z0, z1] = zs(s, 0.94, 1.07);
          m.sweep("bogie", "z", poly, z0, poly, z1);
        }
        for (const dx of [-wb / 2, wb / 2]) {
          // the axle box, its cover and the coil springs over it
          block(m, "bogie", x + dx - 0.17, x + dx + 0.17, ay - 0.14, ay + 0.14, ...zs(s, 0.88, 1.1));
          const cover = ngon(10, 0.1, 0, x + dx, ay);
          const [c0, c1] = zs(s, 1.1, 1.13);
          m.sweep("steel", "z", cover, c0, cover, c1);
          for (const q of [-0.24, 0.24]) m.prism("spring", ngon(8, 0.075, 0, x + dx + q, s * 1.0), ay + 0.14, ay + 0.3);
          // the brake disc on the axle
          const disc = ngon(16, 0.32, 0, x + dx, ay);
          const [d0, d1] = zs(s, 0.36, 0.42);
          m.sweep("steel", "z", disc, d0, disc, d1);
        }
        // the air spring's bellows on the transom, up to the body
        m.prism("rubber", ngon(14, 0.24, 0, x, s * 0.98), 0.62, 0.89);
        // the yaw damper along the frame, from the transom to the arm's end
        const damper = ngon(8, 0.055, 0, s * 1.16, 0.62);
        m.sweep("underframe", "x", damper, x + 0.25, damper, x + 1.45);
        block(m, "underframe", x + 1.4, x + 1.5, 0.55, 0.8, ...zs(s, 1.08, 1.2));
        // the vertical damper beside the air spring
        block(m, "underframe", x - 0.42, x - 0.34, 0.45, 0.85, ...zs(s, 1.08, 1.16));
      }
      // the transom and the bolster
      block(m, "bogie", x - 0.34, x + 0.34, 0.42, 0.62, -0.94, 0.94);
      block(m, "bogie", x - 0.25, x + 0.25, 0.62, 0.86, -0.7, 0.7);
    });
  });
}

/** The coach as a livery-coach spec (liveryCoach.ts). */
export function regiojetAstraSpec(): LiveryCoachSpec {
  return {
    body: body(),
    palette: PALETTE,
    bands: [[0.9, RJ_ASTRA_BANDS.skirtTop, "grey"], [RJ_ASTRA_BANDS.skirtTop, RJ_ASTRA_BANDS.band, "rjYellow"], [RJ_ASTRA_BANDS.band, RJ_ASTRA_BANDS.bandTop, "grey"], [RJ_ASTRA_BANDS.bandTop, RJ_ASTRA_BANDS.eave, "rjYellow"], [RJ_ASTRA_BANDS.eave, 4.1, "roof"]],
    endPaint: "grey",
    endDoor: "rjYellow",
    end: END,
    number: RJ_ASTRA_NUMBER,
    numberMat: "marking",
    numberY: 0.98,
    vents: [],
    ventMat: "steel",
    underframe: [],
    // the anthracite skirt between the bogies, from beside one bogie's inner wheel to the other's
    skirt: { x0: 5.5, x1: 20.9, mat: "skirt" },
    steps: "plug",
    entrances: { rear: true, front: true },
    handrails: [],
    bogie: astraBogie,
    right: side(1),
    left: side(-1),
  };
}

/** The same body as liveryCoach.ts draws it, for the overlays laid on it. */
function bodyVolume(spec: LiveryCoachSpec): Volume {
  const g = spec.body;
  return { name: "body", section: g.section, plan: g.plan, top: g.top, ...(g.bottom ? { bottom: g.bottom } : {}), bands: spec.bands };
}

/** The coach's extras over the livery coach: eave grooves, light roof panels, wordmark. */
function extras(m: MeshBuilder, spec: LiveryCoachSpec): void {
  const L = RJ_ASTRA_LENGTH;
  const c = new Coach(spec.palette, L / 2, m);
  const v = bodyVolume(spec);
  m.scope("body", () => {
    // two grooves along the yellow eave (photo ...-01.jpg), from door to door
    m.scope("eave grooves", () => {
      for (const s of [1, -1])
        for (const y of [3.33, 3.5]) {
          const poly: Pt[] = [[DOOR[1] + 0.1, y], [L - DOOR[1] - 0.1, y], [L - DOOR[1] - 0.1, y + 0.025], [DOOR[1] + 0.1, y + 0.025]];
          skinDecal(c, v, "rjGroove", s, poly, 0.0012);
        }
    });
  });
  // the anthracite valance under each corner beyond the doors, down to 0.6 m (photo ...-01.jpg)
  m.scope("valances", () => {
    const section: Pt[] = [[1.3, 0.6], [-1.3, 0.6], [-1.42, 0.7], [-1.42, 0.915], [1.42, 0.915], [1.42, 0.7]];
    for (const [a, b, ha, hb] of [[0.24, 0.68, 1.3, 1.42], [L - 0.68, L - 0.24, 1.42, 1.3]] as const)
      c.volume({ name: "valance", section, plan: [[a, ha], [b, hb]], bands: [[0.6, 0.915, "skirt"]] });
  });
  // the end door's two leaves: the seam between them (photo ...-02.jpg), over the leaf (1 cm proud)
  for (const e of [-1, 1])
    m.scope(e > 0 ? "front end" : "rear end", () =>
      m.scope("end door seam", () => c.endPanel(v, "seam", e, { x0: -0.012, y0: 1.2, x1: 0.012, y1: 3.2 }, 0.014, 0.006)),
    );
  // the light grey roof panel behind each end's dark hood (photo ...-01.jpg), 3 mm over the roof
  m.scope("roof equipment", () =>
    m.scope("roof panels", () => {
      // the body's section grown 4 mm a metre about its foot's centre, so the panel stands clear of the roof
      const k = 1.004;
      const section = spec.body.section.map(([z, y]): Pt => [z * k, 0.9 + (y - 0.9) * k]);
      for (const [a, b] of [[0.55, 2.1], [L - 2.1, L - 0.55]] as const)
        c.volume({ name: "roof panel", section, plan: [[a, 1.44 * k], [b, 1.44 * k]], top: [[a, 4.05], [b, 4.05]], bands: [[RJ_ASTRA_BANDS.eave + 0.02, 4.1, "roofLight"]] });
    }),
  );
  // "|| REGIO" red and "JET" navy on the lower yellow (photo ...-09.jpg)
  const runs = [["|| REGIO", "rjRed"], ["JET", "rjNavy"]] as const;
  const style = { width: 0.75, weight: 0.2, slant: 0.2, gap: 0.14 };
  const w = RJ_ASTRA_WORDMARK;
  m.scope("wordmark", () => {
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right" : "left", () => {
        // the reader's right is +x on the right side (+z), -x on the left
        for (const r of wordmarkAt(runs, c.X(xOf(s, w.d)), w.y, w.h, s < 0, style, "centre"))
          m.facets(r.mat, r.tris.map(([x, y]): Vec3 => [x, y, s * 1.4485]), [0, 0, s]);
      });
  });
}

/** RegioJet's Astra coach. */
export function regiojetAstraCoach(): MeshBuilder {
  const spec = regiojetAstraSpec();
  const m = buildLiveryCoach(spec);
  extras(m, spec);
  return m;
}

/** The coach from afar (docs/models/lod.md): the livery coach adapter of lodTrams.ts. */
export function regiojetAstraCoachLod(): MeshBuilder {
  return liveryCoachLod(regiojetAstraSpec());
}

/** The stencilled figures (photos ...-07.jpg, ...-08.jpg): 46 t empty, 200 km/h. */
const GAME: GameProperties = { weight: 46, power: 0, maxspeed: 200, accel: null };

export const REGIOJET_ASTRA_COACH: ProceduralDesign = {
  id: "proc-vehicle-regiojet-astra-coach",
  title: "RegioJet Astra Coach",
  build: regiojetAstraCoach,
  buildLod: regiojetAstraCoachLod,
  game: GAME,
  catalog: COACH_CATALOG,
  references: "regiojet-astra-coach",
};
