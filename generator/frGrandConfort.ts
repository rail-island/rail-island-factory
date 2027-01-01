// The SNCF Grand Confort coaches (De Dietrich, 1969 - 1974; the Capitole, Aquitaine, Etendard,
// Kleber, Stanislas and Jules Verne TEE) on the coach kit (worldCoaches.ts): the A8u
// first-class compartment coach (`a8u`) and the A3rtu bar car (`a7d`, the key kept from the
// first draft). 25.5 m over the buffers (fr.wikipedia "Voiture Grand Confort"), Y 28 F bogies,
// 200 km/h; Paul Arzens's livery. Ends, TEE board, steps, boxes and bogies are in
// frGrandConfortParts.ts. See assets/sncf-grand-confort/SOURCES.md and docs/models/france-trains.md.
//
// Measured (the body 24.2 m between the end walls):
// - A3rtu (Cite du Train, original "Grand Confort" paint), a pinhole camera fitted to the car's ends,
//   the eight equal windows and the paint edges (residuals about 1 px): windows 1.53 m wide on a
//   2.055 m pitch, their frames filling the red band but for 6 cm under and over them (the band 1.955 -
//   3.15 m, the frames 2.02 - 3.08 m); the door 2.05 - 3.08 m from the end, outside it a stack of two
//   small windows (0.75 - 1.62 m; the upper 2.56 - 2.94 m, the lower frosted one 2.08 - 2.47 m), at
//   the other end one tall window in its place. The heights hang on the buffers (1.06 m; 187 px/m at
//   the end wall): the grey 1.15 - 1.855 m, the red foot's fold 0.9 m, the apron to 0.75 m, its ends
//   cut at a slope (1.40 - 1.63 m and 5.15 - 5.35 m from the end wall).
// - The end wall: flat and red under the full roof section, its corners rounded only 0.2 m; the grey
//   corner cut away below 1.7 m over 0.28 m (buffers, the jumper cable); the tail lamp 1.07 m from the
//   middle and 2.46 m up; the gangway's rolls about 0.25 m thick, the red wall clear beside them.
// - A8u 61 87 18-99 037-6 (Le Capitole, Limoges 1988, TEE "bande jaune" paint; equal pitch fitted, 0.6
//   px): the same windows (0.70 of the pitch) on a 2.19 m pitch, eight of them about the car's middle;
//   the door and the window stack by the end as on the A3rtu; the TRANS EUROP EXPRESS board 8.16 m
//   long over the yellow line, its letters 0.28 m wide and half as high; the framed SNCF logo mid-car
//   on the lower grey, the number under it.
// - The section (fr.wikipedia): the upper body leans in (it was drawn for tilting), an ovoid
//   section close to a trapezium: here the side leans 7% from the grey's foot to the shoulder.
import type { WorldCoach, CoachLivery } from "./worldCoaches.ts";
import type { CarDef, LeafShape } from "./usTransit.ts";
import type { MeshBuilder, MaterialSpec } from "./meshBuilder.ts";
import type { Painter } from "./carbodyKit.ts";
import { paint } from "./dieselParts.ts";
import { block } from "./vehicleParts.ts";
import { crownPoint, sidePanel, type SliceBody } from "./sliceBody.ts";
import { LOD_GLASS, lodSideBox, type LodPart } from "./lodKit.ts";
import { NOTCH, TEE_BOARD, coachEnd, doorSteps, intake, lowerText, ricBoards, roofHatches, surfaceStrip, teeBoard, underfloor, wideLettering, y28Bogie } from "./frGrandConfortParts.ts";

const c = (hex: string, r = 0.45): MaterialSpec => paint(hex, r);

/** Body length between the end walls (25.5 m over the buffers, the coupling planes 0.65 m beyond them). */
const GAP = 0.65;
const L = 25.5 - 2 * GAP;
const W = 1.43;
/** Heights: the apron's bottom, the red foot's fold, its top (the belly, where the side starts to lean). */
const APRON = 0.75;
const FOOT = 0.9;
const RED_TOP = 1.15;
/** The lower orange line, the window band (red), the upper line (orange, or yellow in TEE first class). */
const LOW_LINE: readonly [number, number] = [1.855, 1.955];
const UP_LINE: readonly [number, number] = [3.15, 3.25];
/** The shoulder, where the roof's arc of eight facets starts, and the crown; the grey covers the arc's two lowest facets, the slate roof the rest. */
const SHOULDER = 3.4;
const CROWN = 4.08;
const ARC = 8;
const arcY = (k: number): number => SHOULDER + (CROWN - SHOULDER) * Math.sin(((k / ARC) * Math.PI) / 2);
const ROOF_FROM = arcY(2);
const LEAN = 0.93;
/** The door (d from each end), its leaf (bottom, top) and its narrow window. */
const DOOR: readonly [number, number] = [2.05, 3.08];
const DOOR_Y: readonly [number, number] = [FOOT + 0.02, 3.1];
const DOOR_PANE: readonly [number, number] = [2.03, 2.92];
/** The main windows: their width, sill and head. */
const WIN_W = 1.53;
const WIN_Y: readonly [number, number] = [2.02, 3.08];
/** The stack by the door: the upper clear window, the lower frosted one; the tall window in its place at the bar car's far end (d0, d1, y0, y1). */
const STACK_UP: readonly [number, number, number, number] = [0.75, 1.62, 2.56, 2.94];
const STACK_LOW: readonly [number, number, number, number] = [0.87, 1.6, 2.08, 2.47];
const TALL: readonly [number, number, number, number] = [0.8, 1.62, 2.04, 3.0];
/** The apron between its slopes (d from each end): from the notch, round the bogie, to the car's middle. */
const APRON_END: readonly [number, number] = [1.4, 1.63];
const APRON_MID: readonly [number, number] = [5.15, 5.35];
/** The end's corners in plan: a 0.2 m round. */
const CORNER = 0.2;

const centred = (n: number, pitch: number, w: number): Array<[number, number]> => Array.from({ length: n }, (_, i): [number, number] => { const d = (L - ((n - 1) * pitch + w)) / 2 + i * pitch; return [d, d + w]; });
const back = (d: number): number => L - d;

interface Unit {
  /** The main windows' pitch. */
  pitch: number;
  /** The far (-X) end has the tall window and a roof ventilator in place of the stack and the intakes. */
  bar: boolean;
  /** The roof's intakes: d0 from the +X end, and from the -X end. */
  intakes: readonly [readonly number[], readonly number[]];
  number: string;
}

const UNITS: Record<string, Unit> = {
  // A8u: eight compartments, 48 seats
  a8u: { pitch: 2.19, bar: false, intakes: [[1.95, 2.8], [1.95]], number: "61 87 18-99 037-6" },
  // A3rtu: the bar car
  a7d: { pitch: 2.055, bar: true, intakes: [[1.02, 1.92, 2.8], []], number: "61 87 84-99 003-7" },
};

/** A livery with gris beton paint and the SNCF logo (TEE, 1988). */
const isTee = (c0: CarDef): boolean => c0.bands.some(([, , mt]) => mt === "concrete");
/** The yellow first-class line: the A8u in TEE paint, which carries the board too. */
const isFirst = (c0: CarDef): boolean => c0.bands.some(([, , mt]) => mt === "yellow");

/** The body's own ends over the kit's straight one: corners and roof edge rounded 0.2 m, the corner cut away below the notch, the apron's sloped cuts round the bogies. */
function gcBody(b: SliceBody): SliceBody {
  const near = (d: number): number => Math.min(d, back(d));
  const round = (d: number): number => { const t = Math.min(1, near(d) / CORNER); return 1 - Math.sqrt(Math.max(0, 1 - (1 - t) * (1 - t))); };
  const w = (d: number): number => W - 0.2 * round(d);
  const notch = (d: number): boolean => near(d) < NOTCH.d - 1e-6;
  const A = (d: number): number => (notch(d) ? NOTCH.y + 0.02 : FOOT);
  const B = (d: number): number => {
    const n = near(d);
    if (notch(d)) return NOTCH.y;
    const [a, e] = APRON_END, [f, g] = APRON_MID;
    const cut = n <= a || n >= g ? 0 : n < e ? (n - a) / (e - a) : n > f ? (g - n) / (g - f) : 1;
    return APRON + (FOOT - 0.005 - APRON) * cut;
  };
  const ends = [0, 0.02, 0.06, 0.12, CORNER, NOTCH.d - 0.001, NOTCH.d, APRON_END[0], APRON_END[1], APRON_MID[0], APRON_MID[1]];
  const stations = [...new Set([...b.stations.filter((d) => near(d) > 0.5), ...ends, ...ends.map(back)].map((d) => Math.round(d * 1000) / 1000))].sort((p, q) => p - q);
  return {
    ...b, w, A, B, stations,
    wl: (d) => Math.min(w(d) * 0.995, notch(d) ? 9 : 1.31), wa: (d) => Math.min(w(d) * 0.998, notch(d) ? 9 : 1.405),
    Y: (d) => (notch(d) ? NOTCH.y + 0.03 : RED_TOP),
    C: (d) => CROWN - 0.1 * round(d),
  };
}

const leaf = (mat: string, u0: number, u1: number, y0: number, y1: number, proud: number): LeafShape => ({ mat, inner: true, pts: [[u0, y0], [u1, y0], [u1, y1], [u0, y1]], proud });

function gcLayout(c0: CarDef, unit: string, s: WorldCoach): CarDef {
  const u = UNITS[unit]!;
  const grey = isTee(c0) ? "concrete" : "inox";
  const near = [0, 1];
  const ends = u.bar ? [0] : near;
  const at = (e: number, d0: number, d1: number): [number, number] => (e === 0 ? [d0, d1] : [L - d1, L - d0]);
  const windows: CarDef["windows"][number][] = [
    { y: WIN_Y, spans: centred(8, u.pitch, WIN_W), frame: "rubber", cornerR: 0.09 },
    { y: [STACK_UP[2], STACK_UP[3]], spans: ends.map((e) => at(e, STACK_UP[0], STACK_UP[1])), frame: "rubber", cornerR: 0.07 },
    { y: [STACK_LOW[2], STACK_LOW[3]], spans: ends.map((e) => at(e, STACK_LOW[0], STACK_LOW[1])), frame: "rubber", cornerR: 0.07, glass: "frosted" },
  ];
  if (u.bar) windows.push({ y: [TALL[2], TALL[3]], spans: [at(1, TALL[0], TALL[1])], frame: "rubber", cornerR: 0.07 });
  // the grey runs up the roof's slope to ROOF_FROM, the slate roof above; round the notch its own corner grey
  const repaint = (base: Painter): Painter => (d, y, r) => {
    const n = Math.min(d, back(d));
    if (n > NOTCH.d - 0.001 && n < NOTCH.d && y < NOTCH.y + 0.05) return "under";
    if (r === "arc" && y < ROOF_FROM) return grey;
    if (r === "skirt" && n < NOTCH.d) return grey;
    return base(d, y, r);
  };
  // the recessed handle on the leaf's outer half; the class figure in the first-class car's door window (the A8tu photograph)
  const w = DOOR[1] - DOOR[0];
  const shapes: LeafShape[] = [leaf("chrome", 0.2, 0.37, 1.32, 1.74, 0.0112), leaf("rubber", 0.24, 0.33, 1.36, 1.7, 0.0135), leaf("chrome", 0.27, 0.3, 1.39, 1.67, 0.016)];
  if (!u.bar) shapes.push(leaf("white", w / 2 - 0.03, w / 2 + 0.03, 2.5, 2.8, 0.016));
  return {
    ...c0,
    spec: { length: L, W, Y: RED_TOP, S: SHOULDER, C: CROWN, lean: LEAN, arc: ARC, B: APRON, wl: 1.31, A: FOOT, wa: 1.405, edges: [], step: 3.4 },
    reshape: gcBody,
    windows,
    doors: { spans: [at(0, DOOR[0], DOOR[1]), at(1, DOOR[0], DOOR[1])], y: DOOR_Y, glass: DOOR_PANE, glassW: 0.62, glassCornerR: 0.11, noStep: true, leafShapes: shapes },
    // the ends draw their own buffers (coachEnd): no coupler of the kit's on either
    cabEnds: [1, -1], noCabCoupler: true,
    diaphragm: null,
    drawTruck: (m, xc) => y28Bogie(m, xc, s.wheelR, s.wheelbase / 2, FOOT - 0.01),
    repaint,
    lettering: [],
    extras: (m, b, X) => gcExtras(m, b, X, u, isTee(c0), isFirst(c0)),
  };
}

/** The lettering's reading on side s: the number with its narrow figures. */
const numberLine = (m: MeshBuilder, b: SliceBody, X: (d: number) => number, s: number, mat: string, text: string, d: number, y: number): void =>
  wideLettering(m, b, X, s, mat, text, d, y, 0.08, 0.034, 0.014, 0.011, 0.006);

function gcExtras(m: MeshBuilder, b: SliceBody, X: (d: number) => number, u: Unit, tee: boolean, first: boolean): void {
  for (const s of [1, -1])
    m.scope(s > 0 ? "right side" : "left side", () => {
      if (first) teeBoard(m, b, X, s, L / 2);
      if (tee)
        m.scope("logo", () => {
          // SNCF in its frame on the lower grey, the running number under it
          const [y0, y1] = [1.48, 1.72], d = L / 2, hw = 0.32, k = 0.016;
          for (const [d0, d1, ya, yb] of [[d - hw, d + hw, y0, y0 + k], [d - hw, d + hw, y1 - k, y1], [d - hw, d - hw + k, y0 + k, y1 - k], [d + hw - k, d + hw, y0 + k, y1 - k]] as const)
            sidePanel(m, b, X, s, "lettering", d0, d1, ya, yb, 0.006, 0.002);
          wideLettering(m, b, X, s, "lettering", "SNCF", d, y0 + 0.055, 0.13, 0.105, 0.025, 0.032, 0.007);
          numberLine(m, b, X, s, "lettering", u.number, d, 1.24);
        });
      else
        m.scope("number", () => {
          // white on the red foot: the number mid-car, SNCF by the far end
          lowText(m, X, s, u.number, L / 2, 0.06, 0.04, 0.016);
          lowText(m, X, s, "SNCF", back(0.95), 0.13, 0.1, 0.025);
        });
      if (u.bar)
        m.scope("bar plates", () => {
          for (const d of [4.55, back(3.6)]) {
            sidePanel(m, b, X, s, "gold", d - 0.215, d + 0.215, 1.49, 1.73, 0.006, 0.003);
            sidePanel(m, b, X, s, "barRed", d - 0.2, d + 0.2, 1.505, 1.715, 0.008, 0.003);
            wideLettering(m, b, X, s, "gold", "BAR", d, 1.55, 0.12, 0.085, 0.025, 0.018, 0.011);
          }
        });
      m.scope("fittings", () => {
        for (const e of [0, 1]) {
          const p = (d: number): number => (e === 0 ? d : back(d));
          const panel = (mat: string, d0: number, d1: number, y0: number, y1: number, proud: number) => sidePanel(m, b, X, s, mat, Math.min(p(d0), p(d1)), Math.max(p(d0), p(d1)), y0, y1, proud, 0.002);
          // the seams of the door pocket's panel, the slots under the orange line, the socket's lid by the corner
          panel("seam", 4.12, 4.13, FOOT + 0.27, LOW_LINE[0], 0.002);
          for (const y of [1.7, 1.77]) panel("louvre", 3.16, 3.5, y, y + 0.018, 0.003);
          panel("chrome", 1.64, 1.8, 1.69, 1.81, 0.004);
          panel("louvre", 1.655, 1.785, 1.745, 1.755, 0.006);
          panel("seam", 0.55, 0.68, 1.4, 1.72, 0.002);
          panel("white", 0.6, 0.63, 1.5, 1.64, 0.004);
          // the gutter over the door
          panel("seam", DOOR[0] - 0.15, DOOR[1] + 0.15, 3.335, 3.352, 0.016);
          doorSteps(m, X, s, p, DOOR[0], DOOR[1], FOOT);
        }
      });
      m.scope("roof intakes", () => {
        for (const d of u.intakes[0]) intake(m, b, X, s, d, d + 0.42, [arcY(1), arcY(2), arcY(3)]);
        for (const d of u.intakes[1]) intake(m, b, X, s, back(d + 0.42), back(d), [arcY(1), arcY(2), arcY(3)]);
      });
      m.scope("roof hatches", () => {
        const ds = [0.95, 1.75, 2.45, 2.65, 3.45, 4.15], ys = [4, 6, 8].map(arcY);
        roofHatches(m, b, X, s, ds, ys);
        if (!u.bar) roofHatches(m, b, X, s, ds.map(back).reverse(), ys);
      });
      if (first) ricBoards(m, X, s, L / 2, APRON);
    });
  if (u.bar)
    m.scope("roof ventilator", () => {
      // over the bar's kitchen: a flat cowl on its seat, and the roof's seam beside it (the far end of the A3rtu)
      const d = back(6.9), y = crownPoint(b, d, 0.45)[1];
      const [x0, x1] = [X(d + 0.55), X(d - 0.55)];
      block(m, "roofG", x0 + 0.08, x1 - 0.08, y - 0.03, CROWN + 0.05, -0.36, 0.36);
      block(m, "slate", x0, x1, CROWN + 0.05, CROWN + 0.1, -0.44, 0.44);
      for (const s of [1, -1]) for (let k = 0; k < ARC - 1; k++) surfaceStrip(m, b, X, s, "seam", back(6.16), back(6.14), arcY(k) + 0.0005, arcY(k + 1) - 0.0005, 0.003, 0.01);
    });
  underfloor(m, X, L, APRON, u.bar);
  m.scope("front end", () => coachEnd(m, X, 1, 0, GAP));
  m.scope("rear end", () => coachEnd(m, X, -1, L, GAP));
}

/** White letters on the red foot, which folds in below the belly: a thin plane standing just off it. */
function lowText(m: MeshBuilder, X: (d: number) => number, s: number, text: string, d: number, h: number, w: number, gap: number): void {
  lowerText(m, X, s, "white", text, d, 1.0 - h / 2, h, w, gap, [[FOOT, 1.405], [RED_TOP, W]], 0.004);
}

const EXTRA: Record<string, MaterialSpec> = {
  frosted: { color: "#dfe5e6", metallic: 0.1, roughness: 0.35 }, gold: c("#d8b06a", 0.35), barRed: c("#b3242c", 0.4), teeRed: c("#8f1a22", 0.45), teeShade: c("#3c1014", 0.6),
  seam: c("#63686d", 0.6), chrome: c("#d3d6d8", 0.25), white: c("#f4f4f2", 0.4), louvre: c("#1d1f21", 0.8), louvreSlat: c("#55595d", 0.6), endDoor: c("#54595e", 0.6),
  rubberRoll: c("#2b2d2f", 0.75), redDark: c("#6f1219", 0.5), slate: c("#7b898c", 0.6), buffer: c("#515c5f", 0.6), boxRim: c("#4a4f52", 0.75),
  bogieG: c("#41484c", 0.7), hose: c("#2a2c2e", 0.8), hub: c("#6c7579", 0.5), coilG: c("#5a6266", 0.55),
};
/** Rouge Capitole 602, the orange lines, gris ardoise 807 (roof and bogies). */
const RED = c("#b8202a", 0.4);
const ROOF = c("#626c70", 0.65);

/** The paint by height: the red foot, the lower grey, the orange line, the red window band, the upper line, the grey up to the shoulder. */
const gcBands = (grey: string, line: string): CoachLivery["bands"] => [
  [0, RED_TOP, "red"], [RED_TOP, LOW_LINE[0], grey], [LOW_LINE[0], LOW_LINE[1], "orange"], [LOW_LINE[1], UP_LINE[0], "red"],
  [UP_LINE[0], UP_LINE[1], line], [UP_LINE[1], 9, grey],
];

/** The distant model: the grey up the roof's slope, the slate above, the board over the windows; the bogies in the apron's gaps. */
const gcLod: NonNullable<WorldCoach["lod"]> = (body, c0, X) => {
  const grey = isTee(c0) ? "concrete" : "inox";
  const w = W * LEAN;
  const parts: LodPart[] = isFirst(c0)
    ? [{ draw: (m) => m.scope("TEE board", () => lodSideBox(m, "teeRed", [[X(L / 2 + TEE_BOARD.half), 3.2], [X(L / 2 - TEE_BOARD.half), 3.2], [X(L / 2 - TEE_BOARD.half), 3.38], [X(L / 2 + TEE_BOARD.half), 3.38]], -w - 0.04, w + 0.04, false)) }]
    : [];
  return {
    body: {
      ...body, y0: FOOT - 0.1,
      hw: [[FOOT - 0.1, 1.36], [RED_TOP, W], [SHOULDER, w], [ROOF_FROM, w * 0.924], [CROWN, 0.45]],
      front: { tip: [[FOOT - 0.1, X(0)]] }, rear: { tip: [[FOOT - 0.1, X(L)]] },
      side: [[FOOT - 0.1, RED_TOP, "red"], ...body.side.filter(([a]) => a >= RED_TOP - 1e-6 && a < SHOULDER - 1e-6).map(([a, e, mt]): [number, number, string] => [a, e >= SHOULDER - 1e-6 ? ROOF_FROM : e, mt === "yellow" || mt === "orange" || mt === "red" ? mt : grey]), [ROOF_FROM, CROWN, "roofG"]],
      windows: body.windows!.map((r) => ({ ...r, mat: LOD_GLASS })),
    },
    bogieTop: FOOT - 0.1,
    parts,
  };
};

export const SNCF_GRAND_CONFORT: WorldCoach = {
  length: 25.5, W, Y: RED_TOP, S: SHOULDER, C: CROWN, B: APRON, A: FOOT, rows: [WIN_Y], doorIn: DOOR[0], doorW: DOOR[1] - DOOR[0], door: DOOR_Y,
  bogieCentres: 18.2, wheelR: 0.46, wheelbase: 2.5, coupler: "buffers", maxspeed: 200,
  types: {
    a8u: { title: "Compartments", windows: 8, windowW: WIN_W, number: UNITS.a8u!.number, weight: 46, first: true },
    a7d: { title: "Bar car", windows: 8, windowW: WIN_W, number: UNITS.a7d!.number, weight: 48 },
  },
  liveries: {
    // the original "Grand Confort" paint (the Capitole, 1970): metallic stainless grey, rouge Capitole, an orange line on each side of the window band
    capitole: {
      title: "Capitole", palette: { ...EXTRA, red: RED, inox: c("#b9bdc1", 0.3), orange: c("#ee7a1e", 0.45), roofG: ROOF, skirtG: RED, jumper: c("#4fae3a", 0.5) },
      bands: gcBands("inox", "orange"), roof: "roofG", skirt: "skirtG", ends: { bands: gcBands("inox", "orange"), cap: "red" },
    },
    // TEE (Le Capitole, 1988): gris beton for the inox, the yellow first-class line on top and TRANS EUROP EXPRESS over the windows
    // of the compartment car; the bar car keeps its orange line (fr.wikipedia, "livree TEE bande jaune")
    tee: {
      title: "TEE", palette: { ...EXTRA, red: RED, concrete: c("#cfd1cf", 0.5), orange: c("#ee7a1e", 0.45), yellow: c("#f0c419", 0.45), roofG: ROOF, skirtG: RED, jumper: c("#5b6468", 0.6) },
      bands: gcBands("concrete", "orange"), firstBands: gcBands("concrete", "yellow"), roof: "roofG", skirt: "skirtG",
      ends: { bands: gcBands("concrete", "orange"), firstBands: gcBands("concrete", "yellow"), cap: "red" },
    },
  },
  lod: gcLod,
  layout: (c0, unit) => gcLayout(c0, unit, SNCF_GRAND_CONFORT),
};
