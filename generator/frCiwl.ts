// The Compagnie Internationale des Wagons-Lits' steel cars of 1926-29 (the "voitures bleues"): the
// Pullman saloon car of the Fleche d'Or / Cote d'Azur series (4001-4200) and the Lx sleeping car, both
// 23.45 m over the buffers, on the coach kit's car builder (usTransit.ts drawCar) with the car's own
// layout and parts (frCiwlParts.ts), from photographs (assets/ciwl-car/SOURCES.md, docs/models/france-trains.md).
//
// Measured with pinhole cameras fitted to each photograph (d from the end wall on the reader's right, m):
// - Pullman 4141 (Dresden; residuals about 1 px): the vestibule 1.4 m deep and set back 0.12 m under the
//   roof's eave, its door 0.39 - 1.12; oval toilet lights at 2.33 and 19.5; seven windows 1.24 m wide, not
//   evenly spaced (a wide pier amidships where the two saloons meet); sills 2.305, heads 3.31; the gold
//   waist 2.20 - 2.26 with a thin line 0.07 under it, the foot line 1.2, the letterboard over 3.42, eaves
//   3.62; the crest 0.82 m wide at d 11.57, y 1.70, between the fourth and fifth window; boards at 6.17 and 15.9; the
//   door's oval 1.83 - 3.40 high and 0.38 wide, the kick plate 1.30 - 1.56, the rails 1.26 - 2.85, steps
//   at 1.08 and 0.62. The bogie: wheelbase 2.49, axle boxes 0.34 m across, the white swan necks from
//   0.9 m high at the axle to 0.15 - 0.45 m beside the middle, the case over it 0.95 m wide.
// - Sleeping car 3552 (Dresden): the same heights, and the same lettering to the centimetre; on the side
//   read here (+Z) the windows by the end at 2.62 (0.64 wide), 3.71 (0.94), 4.80 (0.64), 5.88 (0.93), 7.19 (0.91)
//   and the next from 7.9 on, each between two gold lines; the rest of that side carries the rhythm on (guessed).
// - Its sister 3555 behind it shows the compartment side (-Z): frosted washroom lights 0.42 m wide every
//   3.5 m, one for two compartments, four narrow windows between them, a second frosted light at one end.
// - One photographed car per unit and livery: Pullman 4141 in cream and blue, Pullman 4164 (voiture-salon-bar,
//   1988) in blue with its plain window lights and grey roof, sleeping car 3552 in blue.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { paint } from "./dieselParts.ts";
import { INTERIOR_PALETTE } from "./interior.ts";
import { CARBODY_PALETTE } from "./carbodyKit.ts";
import { sideDecal, type SliceBody } from "./sliceBody.ts";
import type { Pt } from "./sliceLoft.ts";
import { carLodBody, drawCar, truckSpec, type CarDef } from "./usTransit.ts";
import { bogieParts, fitUnit } from "./lodUnits.ts";
import { windowBands } from "./lodKit.ts";
import type { CoachLivery, WorldCoach } from "./worldCoaches.ts";
import {
  CROWN, DOOR, DOOR_Y, EAVES, FOOT, L, LEAN, VESTIBULE, VESTIBULE_W, W, crest, domeVent, drumVent, endWall, gutter, letterboard, roofEnd, roofHatch, roofPipes, roofSeams, routeBoard, serifText,
  swanNeckBogie, underframe, vestibuleDoor, vestibuleFittings,
} from "./frCiwlParts.ts";

type Band = readonly [number, number, string];
type Span = readonly [number, number];
const c = (hex: string, r = 0.45): MaterialSpec => paint(hex, r);

/** The buffer faces beyond each end wall. */
const GAP = (23.45 - L) / 2;
const X = (d: number) => L / 2 - d;
const mirror = (a: Span): Span => [L - a[1], L - a[0]];
/** The gold line along the foot; the letterboard from LETTER to the eaves. */
const FOOT_LINE: Span = [1.19, 1.21];
const LETTER = 3.42;

const windowAt = (m: number, w: number): Span => [m - w / 2, m + w / 2];

interface Unit {
  /** Sill and head of the side windows. */
  row: Span;
  /** The gold waist band under the sills, the thin line below it. */
  waist: Span;
  thin: Span;
  /** The windows on the +Z side and the -Z side (d spans). */
  right: readonly Span[];
  left: readonly Span[];
  /** The obscured lights: the Pullman's ovals on both sides, the sleeping car's washrooms on the -Z side. */
  small: { spans: readonly Span[]; y: Span; oval: boolean };
  /** The crest's middle and the two route boards' middles on the +Z side. */
  crest: number;
  boards: readonly number[];
  /** The cases under the floor: d0, d1, foot, paint. */
  cases: ReadonlyArray<readonly [number, number, number, string]>;
}

const PULLMAN_W = 1.24;
const pullmanRow: Span[] = [3.92, 5.93, 8.05, 10.56, 12.79, 15.05, 17.28].map((m) => windowAt(m, PULLMAN_W));
/** The sleeping car's corridor side: measured up to 7.19 m, its rhythm carried on beyond. */
const corridorRow: Span[] = ([[2.62, 0.64], [3.71, 0.94], [4.8, 0.64], [5.88, 0.94], [7.19, 0.94], [8.4, 0.94], [9.75, 0.94], [11.1, 0.94], [12.45, 0.94], [13.8, 0.94], [15.01, 0.94], [16.32, 0.94], [17.4, 0.64], [18.49, 0.94], [19.58, 0.64]] as Pt[]).map((q) => windowAt(q[0], q[1]));
/** The compartment side: five pairs of compartments 3.5 m long, the washrooms' frosted light between each pair (d as its reader has it, from their right; mirrored onto the -Z side). */
const WASHROOMS = [19.37, 15.9, 12.43, 8.96, 5.49];
const compartmentRow: Span[] = [...WASHROOMS.slice(1).flatMap((f) => [[f + 2.74, 0.52], [f + 2.05, 0.44], [f + 1.42, 0.44], [f + 0.73, 0.52]] as Pt[]), [4.76, 0.52], [4.07, 0.44], [3.44, 0.44], [2.75, 0.52]].map((q) => windowAt(L - q[0]!, q[1]!));

const UNITS: Record<string, Unit> = {
  pullman: {
    row: [2.305, 3.33], waist: [2.195, 2.26], thin: [2.118, 2.134], right: pullmanRow, left: pullmanRow,
    small: { spans: [windowAt(2.33, 0.48), windowAt(19.5, 0.48)], y: [2.4, 3.26], oval: true },
    crest: 11.57, boards: [6.17, 15.92],
    cases: [[6.1, 7.5, 0.5, "caseG"], [7.75, 9.9, 0.42, "battery"], [10.3, 11.7, 0.55, "caseG"], [12.0, 14.6, 0.42, "caseG"]],
  },
  sleeping: {
    row: [2.325, 3.345], waist: [2.24, 2.305], thin: [2.165, 2.181], right: corridorRow, left: compartmentRow,
    small: { spans: [20.34, ...WASHROOMS].map((m) => windowAt(L - m, 0.42)), y: [2.325, 3.345], oval: false },
    crest: 11.5, boards: [6.29, 15.8],
    cases: [[6.0, 8.3, 0.42, "caseG"], [8.7, 10.1, 0.52, "caseG"], [10.5, 12.3, 0.42, "battery"], [12.7, 14.5, 0.5, "caseG"]],
  },
};

/** What the car's own paint adds to a unit: its name by each end (the reader's left and right) and number. */
interface Car { upper: string; number: string; names: readonly [string, string]; seams: boolean; /** Its roof's own paint, where it is not its livery's. */ roof?: Record<string, MaterialSpec> }
const CARS: Record<string, Car> = {
  pullman_pullman: { upper: "cream", number: "4141", names: ["PULLMAN CAR", "PULLMANWAGEN"], seams: false },
  pullman_ciwlBlue: { upper: "blue", number: "4164", names: ["PULLMAN CAR", "VOITURE-SALON-BAR"], seams: true, roof: { roofG: c("#b4b7ba", 0.55), roofEdge: c("#8b8e91", 0.6) } },
  sleeping_pullman: { upper: "cream", number: "3552", names: ["VOITURE-LITS", "SCHLAFWAGEN"], seams: false },
  sleeping_ciwlBlue: { upper: "blue", number: "3552", names: ["VOITURE-LITS", "SCHLAFWAGEN"], seams: false },
};

const CREAM = c("#ece2c6", 0.4), BRASS: MaterialSpec = { color: "#cda650", metallic: 0.55, roughness: 0.32 };

/** The side's bands: the gold foot, thin, waist and letterboard lines on the blue, the window panel between them. */
function bandsOf(u: Unit, upper: string): Band[] {
  return [
    [0, FOOT_LINE[0], "blue"], [FOOT_LINE[0], FOOT_LINE[1], "gold"], [FOOT_LINE[1], u.thin[0], "blue"], [u.thin[0], u.thin[1], "gold"], [u.thin[1], u.waist[0], "blue"],
    [u.waist[0], u.waist[1], "gold"], [u.waist[1], LETTER - 0.014, upper], [LETTER - 0.014, LETTER, "gold"], [LETTER, 9, "blue"],
  ];
}

export const CIWL: WorldCoach = {
  length: 23.45, W, Y: 1.2, S: EAVES, C: CROWN, B: FOOT, A: 1.15, rows: [UNITS.pullman!.row], doorIn: DOOR[0], doorW: DOOR[1] - DOOR[0], door: DOOR_Y,
  bogieCentres: 15.7, wheelR: 0.5, wheelbase: 2.5, coupler: "buffers", gap: GAP, maxspeed: 140,
  types: {
    pullman: { title: "Pullman car", windows: 7, windowW: PULLMAN_W, number: "4141", weight: 52 },
    sleeping: { title: "Sleeping car", windows: 15, windowW: 0.94, number: "3552", weight: 56 },
  },
  liveries: {
    pullman: { title: "Pullman", palette: { blue: c("#1a284c", 0.35), cream: CREAM, gold: c("#bd9a4c", 0.35), roofG: c("#ebe8dc", 0.55), roofEdge: c("#b9b5a6", 0.6) }, bands: bandsOf(UNITS.pullman!, "cream"), roof: "roofG", skirt: "blue" },
    ciwlBlue: { title: "CIWL blue", palette: { blue: c("#1d2f63", 0.35), gold: c("#d2ab4a", 0.35), roofG: c("#e4e4de", 0.55), roofEdge: c("#aeaeaa", 0.6) }, bands: bandsOf(UNITS.pullman!, "blue"), roof: "roofG", skirt: "blue" },
  },
};

const PALETTE: Record<string, MaterialSpec> = {
  ...INTERIOR_PALETTE, ...CARBODY_PALETTE,
  under: c("#1e1f21", 0.85), brass: BRASS, brassDark: c("#a8843c", 0.45), bronze: c("#4a3626", 0.55), warning: c("#e3c21c", 0.5), frost: { color: "#7f928d", roughness: 0.3, glass: true }, starGlass: { color: "#4b3c33", roughness: 0.25, glass: true }, frostWhite: { color: "#b9ccc6", roughness: 0.35, glass: true }, enamel: c("#f2f0e8", 0.4), ink: c("#20242c", 0.6),
  soffit: c("#34363a", 0.8), joint: c("#0d1222", 0.7), gear: c("#2c2d2f", 0.7), caseG: c("#333436", 0.65), battery: c("#4b4440", 0.75), stepG: c("#4a4c4d", 0.7), springG: c("#515356", 0.6), hub: c("#55585b", 0.45),
  wheelDark: c("#323335", 0.6), tyreWhite: c("#f0f0ec", 0.5), neckWhite: c("#eef0ee", 0.45), bellows: c("#4c4a45", 0.85), bellowsEdge: c("#cfc9b6", 0.7), cockRed: c("#c23a1e", 0.5),
  lampRed: { color: "#a81818", roughness: 0.3 },
};

const BOGIES = [L / 2 - 15.7 / 2, L / 2 + 15.7 / 2];

/** The body: full width between the vestibules; within them the sides set back, the shell's roof kept down inside the overhanging end (roofEnd). */
function ciwlBody(b: SliceBody): SliceBody {
  const inside = (d: number): boolean => Math.min(d, L - d) < VESTIBULE - 5e-4;
  const k = VESTIBULE_W / W;
  const stations = [0, VESTIBULE - 0.001, VESTIBULE, L / 2, L - VESTIBULE, L - VESTIBULE + 0.001, L];
  return { ...b, stations, w: (d) => (inside(d) ? VESTIBULE_W : W), wl: (d) => b.wl(d) * (inside(d) ? k : 1), wa: (d) => b.wa(d) * (inside(d) ? k : 1), C: (d) => (inside(d) ? 4.02 : CROWN) };
}

function ciwlDef(unit: string, key: string, l: CoachLivery, lod: boolean): CarDef {
  const s = CIWL, u = UNITS[unit]!, car = CARS[`${unit}_${key}`]!;
  const small = u.small;
  
  return {
    spec: { length: L, W, Y: s.Y, S: s.S, C: s.C, lean: LEAN, arc: 8, B: FOOT, wl: W * 0.97, A: s.A, wa: W * 0.995, edges: [], step: 6 },
    reshape: ciwlBody,
    bands: bandsOf(u, car.upper), roof: l.roof, skirt: l.skirt, under: "under",
    ends: { d: VESTIBULE, bands: [[0, 9, "blue"]], cap: "blue" },
    windows: [
      { y: u.row, spans: u.right, frame: "brass", onSide: 1 },
      { y: u.row, spans: u.left, frame: small.oval ? "brass" : "brassDark", onSide: -1 },
      // the Pullman's ovals are drawn with their leads (ciwlExtras)
      ...(small.oval ? [] : [{ y: small.y, spans: small.spans, frame: "brassDark", glass: "frostWhite", onSide: -1 }]),
    ],
    doors: { spans: [DOOR, mirror(DOOR)], y: DOOR_Y, glass: [1.84, 3.36], noStep: true },
    drawDoor: (m, b, Xb, sd, d0, d1) => { vestibuleDoor(m, b, Xb, sd, d0, d1); return true; },
    // no cab: this only leaves the kit's couplers to the car's own end
    cabEnds: [1, -1], noCabCoupler: true, diaphragm: null,
    trucks: BOGIES, truck: truckSpec(s.wheelbase, s.wheelR, s.B), drawTruck: (m, xc) => swanNeckBogie(m, xc),
    coupler: "buffers", couplerY: 1.06, gap: [GAP, GAP],
    lettering: [],
    extras: (m, b, Xb) => { if (!lod) ciwlExtras(m, b, Xb, u, car); },
  };
}

const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y0], [d1, y1], [d0, y1]];

/** A ring between two ovals: half axes a, b outside, thinner by k inside. */
function ovalRing(d: number, y: number, a: number, b: number, k: number, n: number): Pt[] {
  const out: Pt[] = [];
  const at = (i: number, q: number): Pt => [d + (a - q) * Math.cos((2 * Math.PI * i) / n), y + (b - q) * Math.sin((2 * Math.PI * i) / n)];
  for (let i = 0; i < n; i++) out.push(at(i, 0), at(i + 1, 0), at(i + 1, k), at(i, 0), at(i + 1, k), at(i, k));
  return out;
}

/** The star's outline in its first quarter as fractions of the oval's half axes, from the side tip to the top tip, bowed toward the middle. */
const STAR: readonly Pt[] = [[1, 0], [0.6, 0.12], [0.36, 0.27], [0.16, 0.58], [0, 1]];

/** A toilet's leaded oval light: the brass rim, the grey-green pane, the brown star in it between its leads, the ring in the middle. */
function leadedOval(m: MeshBuilder, b: SliceBody, Xb: (d: number) => number, sd: number, d: number, y: number, a: number, h: number): void {
  const N = 20, ga = a - 0.035, gh = h - 0.035;
  const pane: Pt[] = [], star: Pt[] = [], leads: Pt[] = ovalRing(d, y, ga * 0.34, gh * 0.19, 0.016, 10);
  const E = (i: number): Pt => [d + ga * Math.cos((2 * Math.PI * i) / N), y + gh * Math.sin((2 * Math.PI * i) / N)];
  for (let i = 1; i + 1 < N; i++) pane.push(E(0), E(i), E(i + 1));
  for (const ex of [1, -1]) for (const ey of [1, -1])
    for (let i = 0; i + 1 < STAR.length; i++) {
      const p = STAR[i]!, q = STAR[i + 1]!, k = 0.014;
      const P = (r: Pt, o: number): Pt => [d + ex * (r[0] * ga * 0.985 + o), y + ey * (r[1] * gh * 0.985 + o)];
      star.push([d, y], P(p, 0), P(q, 0));
      leads.push(P(p, 0), P(q, 0), P(q, k), P(p, 0), P(q, k), P(p, k));
    }
  sideDecal(m, b, Xb, sd, "brass", ovalRing(d, y, a, h, 0.04, N), 0.012);
  sideDecal(m, b, Xb, sd, "frost", pane, 0.008);
  sideDecal(m, b, Xb, sd, "starGlass", star, 0.011);
  sideDecal(m, b, Xb, sd, "brass", leads, 0.014);
}

function ciwlExtras(m: MeshBuilder, b: SliceBody, Xb: (d: number) => number, u: Unit, car: Car): void {
  for (const sd of [1, -1])
    m.scope(sd > 0 ? "right panel" : "left panel", () => {
      // d of a point the reader sees on the +Z side, likewise placed for the reader of the -Z side
      const at = (d: number): number => (sd > 0 ? d : L - d);
      letterboard(m, b, Xb, sd);
      m.scope("gold lines", () => {
        const tris: Pt[] = [];
        for (const d of [VESTIBULE + 0.02, L - VESTIBULE - 0.036]) tris.push(...rect(d, d + 0.016, FOOT_LINE[1], LETTER - 0.014));
        // the blue cars' windows stand between upright lines
        if (car.upper === "blue" && (u.small.oval || sd > 0))
          for (const [a, e] of sd > 0 ? u.right : u.left) for (const d of [a - 0.05, e + 0.036]) tris.push(...rect(d, d + 0.014, u.waist[1], LETTER - 0.014));
        sideDecal(m, b, Xb, sd, "gold", tris, 0.004);
      });
      m.scope("names", () => {
        const right = car.names[1], p = right.length > 12 ? 0.1 : 0.112;
        serifText(m, b, Xb, sd, "brass", right, at(2.21 + (right.length * p) / 2), 1.64, 0.11, p);
        serifText(m, b, Xb, sd, "brass", `N* ${car.number}`, at(2.18), 1.28, 0.11, 0.1);
        const left = car.names[0];
        serifText(m, b, Xb, sd, "brass", left, at(20.0 - (left.length * 0.112) / 2), 1.64, 0.11, 0.112);
        serifText(m, b, Xb, sd, "brass", `N* ${car.number}`, at(20.2), 1.28, 0.11, 0.1);
      });
      crest(m, b, Xb, sd, at(u.crest), 1.7, 0.82);
      for (const d of u.boards) routeBoard(m, b, Xb, sd, at(d), 1.82);
      if (u.small.oval) {
        // the ventilating lights over every other window of the cream car: a transom and two bars; the blue car's are single panes
        if (car.upper !== "blue")
          m.scope("top lights", () => {
            const y = u.row[1] - 0.3, tris: Pt[] = [];
            const row = sd > 0 ? u.right : u.left;
            for (let i = 2; i < row.length; i += 2) {
              const [a, e] = row[sd > 0 ? i : row.length - 1 - i]!;
              tris.push(...rect(a + 0.04, e - 0.04, y - 0.018, y + 0.018));
              for (const k of [1, 2]) tris.push(...rect(a + ((e - a) * k) / 3 - 0.012, a + ((e - a) * k) / 3 + 0.012, y + 0.018, u.row[1] - 0.04));
            }
            sideDecal(m, b, Xb, sd, "brass", tris, 0.016);
          });
        m.scope("leaded ovals", () => {
          for (const [a, e] of u.small.spans) leadedOval(m, b, Xb, sd, (a + e) / 2, (u.small.y[0] + u.small.y[1]) / 2, (e - a) / 2, (u.small.y[1] - u.small.y[0]) / 2);
        });
      }
    });
  m.scope("roof", () => {
    gutter(m, Xb);
    if (car.seams) roofSeams(m, Xb, Array.from({ length: 13 }, (_, i) => 1.9 + i * 1.53));
    if (u.small.oval) for (const d of [4.9, 7.0, 9.1, 11.2, 13.3, 17.6]) domeVent(m, Xb(d));
    else for (let i = 0; i < 10; i++) for (const z of [0.52, -0.52]) drumVent(m, Xb(3.24 + i * 1.745), z);
    if (u.small.oval) roofPipes(m, Xb(2.4), -0.55);
    else roofHatch(m, Xb(2.94), Xb(2.05));
  });
  m.scope("front end", () => { roofEnd(m, Xb); vestibuleFittings(m, Xb); endWall(m, GAP); });
  m.scope("rear end", () => m.turned(0, () => { roofEnd(m, Xb); vestibuleFittings(m, Xb); endWall(m, GAP); }));
  underframe(m, Xb, u.cases);
}

function pick(params: readonly ParamSpec[], v: ParamValues | undefined, lod: boolean): { unit: string; key: string; l: CoachLivery; c: CarDef } {
  const p = resolveParams(params, v);
  const key = p.livery ?? Object.keys(CIWL.liveries)[0]!;
  const l = CIWL.liveries[key]!;
  return { unit: p.unit!, key, l, c: ciwlDef(p.unit!, key, l, lod) };
}

export function ciwlCoach(params: readonly ParamSpec[], v?: ParamValues): MeshBuilder {
  const { unit, key, l, c: def } = pick(params, v, false);
  const m = new MeshBuilder({ ...PALETTE, ...l.palette, ...CARS[`${unit}_${key}`]!.roof });
  drawCar(m, def, X);
  return m;
}

/** The distant model: the body in three colour fields (the gold lines are too thin to see), the blue end walls, the windows as far as they fit, the bogies. */
export function ciwlCoachLod(params: readonly ParamSpec[], v?: ParamValues): MeshBuilder {
  const { unit, key, l, c: def } = pick(params, v, true);
  const u = UNITS[unit]!, car = CARS[`${unit}_${key}`]!, upper = car.upper;
  const waist = u.waist[1];
  const body = carLodBody({ ...def, windows: [], bands: [[0, waist, "blue"], [waist, LETTER, upper], [LETTER, 9, "blue"]] }, X);
  // the Pullman's saloon windows one by one, the sleeping car's compartments as one band; they give way before the colours, the outer ones first
  const rects = u.right.map(([a, e]) => ({ u: [Math.min(X(a), X(e)), Math.max(X(a), X(e))] as const, y: u.row }));
  const endPaint = body.side.map(([a, e, mt]) => [a, e, mt === l.roof ? mt : "blue"] as [number, number, string]);
  return fitUnit({
    palette: { ...CARBODY_PALETTE, under: PALETTE.under!, ...l.palette, ...car.roof },
    bodies: [{
      ...body, front: { tip: [[CIWL.B, X(0)]], paint: endPaint }, rear: { tip: [[CIWL.B, X(L)]], paint: endPaint }, windows: windowBands(rects, unit === "pullman" ? 0.3 : 0.7).map((w, i, all) => ({ ...w, optional: 1 + Math.min(i, all.length - 1 - i) })),
    }],
    parts: [...bogieParts(def.trucks.map((d) => [X(d), def.truck.frameHalf] as const), def.spec.B)],
  }, 100);
}
