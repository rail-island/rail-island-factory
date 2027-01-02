// Indian Railways' LHB coach (Linke-Hofmann-Busch design, built by RCF, ICF and MCF since 2000): the AC three-tier sleeper
// and the AC chair car. Each livery is one photographed coach or train (assets/ir-lhb-coach/SOURCES.md):
// - rajdhani: the Bhubaneswar Rajdhani's B4, its ends off the red coaches at Tundla and the yard with the diagonal grey panels
// - shatabdi: the chair cars of 12017 Dehradun Shatabdi and 12277
// - humsafar: the Udaipur City - Delhi coach B2, its left end off the one at Tundla
// - tejas: the Mumbai Tejas' 3A, whole side; flush plug doors, no grab rails
//
// Measured (e = metres from the reader's left end, d = metres from the +X end, share = of the side from its foot to the eaves):
// - published: body 23.54 m, 24.0 m over the couplers, 3.24 m wide, crown 4.039 m, pivots 14.9 m, wheelbase 2.56 m
// - side's foot 0.98 over the rail (the 915 mm wheel, Howrah - Barmer), eaves 3.34: 2.3 - 2.4 m of side on the 1.87 m window
//   pitch (Bhubaneswar 267 px/m, August Kranti A-4 head-on); the crease at share 0.10, the grey's top 0.28
// - 3A: nine windows 1.2 m wide at 1.87 m, share 0.39 - 0.73; the toilet's in both end panels, louvred over its top third
// - chair car: eight of 1.38 m at 1.91 m, higher (share 0.435 - 0.84); a shallow light inside each door, a two-pane window in
//   the end panel at the reader's left only (12277 and the CSMT Tejas the left ends, 12017 the right end)
// - doors: the leaf 0.75 m wide at the back of a recess 1.02 m wide, a rail on each sloping jamb
// - roof: smooth haunches, ribbed between 1.1 m either side of the middle; 2.7 m from each end it drops in a dark slope into
//   the well of the air conditioner (the Mumbai Tejas, the Tirupati - Jammu Humsafar)
// The body is 3.23 m wide so that the boards stay in the 3.3 m gauge. See docs/models/india-trains.md.

import { MeshBuilder, ngon, type MaterialSpec } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { paint } from "./dieselParts.ts";
import { block, side } from "./vehicleParts.ts";
import { INTERIOR_PALETTE } from "./interior.ts";
import { CARBODY_PALETTE, type Painter } from "./carbodyKit.ts";
import { halfSlice, sideAt, sideDecal, surfacePoint, type SliceBody } from "./sliceBody.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText } from "./strokeFont.ts";
import { doorLeaves, openable, plugMove } from "./doors.ts";
import { carLodBody, drawCar, roundedOutline, truckSpec, type CarDef } from "./usTransit.ts";
import { bogieParts, fitUnit } from "./lodUnits.ts";
import { fiatBogie, post, upright, WHEELBASE, WHEEL_R, yawBrackets } from "./inLhbBogie.ts";
import { hills, L, marks, read, type At, type Openings, type Side, type Span } from "./inLhbMarks.ts";
import type { CoachLivery, WorldCoach } from "./worldCoaches.ts";

const c = (hex: string, r = 0.45) => paint(hex, r);

/** The side's foot, its crease, the grey band's top, the eaves, the crown, the floor of the air conditioners' wells. */
const FOOT = 0.98, CREASE = 1.216, GREY_TOP = 1.645, EAVES = 3.34, CROWN = 4.035, WELL = 3.785;
const GREY = c("#a7acb0", 0.5), ROOF = c("#b6b8b4", 0.6), FOLD = c("#9fa4a6", 0.6);

/** The Tejas' fade from the eaves' yellow to the foot's red orange: its heights and paints, bottom up. */
const FADE = ["#fc641f", "#fd6f1e", "#fe7f1e", "#ff8e1e", "#ff9c1f", "#ffaa21", "#ffb625", "#ffc12a"] as const;
const FADE_Y = [0, CREASE, 1.42, 1.66, 1.93, 2.22, 2.55, 2.92, 9] as const;

export const IR_LHB: WorldCoach = {
  length: 24.0, W: 1.615, Y: CREASE, S: EAVES, C: CROWN, B: FOOT, A: 1.0, rows: [[1.9, 2.7]], doorIn: 1.6, doorW: 1.02, door: [1.28, 3.24],
  bogieCentres: 14.9, wheelR: WHEEL_R, wheelbase: WHEELBASE, coupler: "knuckle", maxspeed: 160,
  types: {
    ac3: { title: "AC three-tier", windows: 9, windowW: 1.2, number: "211303", weight: 47 },
    chairCar: { title: "AC chair car", windows: 8, windowW: 1.38, number: "211251", weight: 45 },
  },
  liveries: {
    // red over the grey band, the end panels grey below a diagonal, a yellow stripe down every corner
    rajdhani: { title: "Rajdhani", palette: { red: c("#f4482a"), grey: GREY, fold: FOLD, roofG: ROOF }, bands: [[0, CREASE, "fold"], [CREASE, GREY_TOP, "grey"], [GREY_TOP, 9, "red"]], roof: "roofG", skirt: "fold" },
    // the same scheme in the Shatabdi's sky blue, without the yellow
    shatabdi: { title: "Shatabdi", palette: { blue: c("#4a91ee"), grey: GREY, fold: FOLD, roofG: ROOF }, bands: [[0, CREASE, "fold"], [CREASE, GREY_TOP, "grey"], [GREY_TOP, 9, "blue"]], roof: "roofG", skirt: "fold" },
    // turquoise over the orange, yellow and green hills
    humsafar: { title: "Humsafar", palette: { teal: c("#2bd0da"), orange: c("#fb7526"), yellow: c("#ffbf33"), green: c("#a0dc42"), roofG: ROOF }, bands: [[0, 1.226, "orange"], [1.226, 9, "teal"]], roof: "roofG", skirt: "orange" },
    // yellow fading to red orange down the side
    tejas: { title: "Tejas", palette: { ...Object.fromEntries(FADE.map((hex, k) => [`fade${k}`, c(hex)])), roofG: c("#8f8d86", 0.6), ribRoof: c("#9b9992", 0.55), rmpu: c("#94938d", 0.55) }, bands: FADE.map((_, k) => [FADE_Y[k]!, FADE_Y[k + 1]!, `fade${k}`] as const), roof: "roofG", skirt: "fade0" },
  },
};

const GAP = (IR_LHB.length - L) / 2;
const X: At = (d) => L / 2 - d;
const PIVOTS = [L / 2 - IR_LHB.bogieCentres / 2, L / 2 + IR_LHB.bogieCentres / 2] as const;
/** Where the roof falls into the well at each end: from, to, metres from the end. */
const DROP = [2.72, 2.95] as const;
/** The roof's outline over the eaves [half width, y]: the haunch, then the ribbed middle. */
const ROOF_ARC: readonly Pt[] = [[1.59, 3.43], [1.515, 3.56], [1.37, 3.685], [1.16, WELL], [0.6, 3.965]];

const DOOR_Y = [1.28, 3.24] as const;
/** The leaf stands this far in from the recess's edges and this deep. */
const LEAF_IN = 0.125, RECESS = 0.11;

/** What differs between the two types and the liveries' trains. */
interface Plan extends Openings {
  unit: string;
  key: string;
  /** The same doors and windows as spans of d, alike on both sides. */
  doorD: readonly Span[];
  /** Flush plug doors in place of the recessed leaf. */
  plug: boolean;
  /** The two-pane window of an end panel, in e. */
  panel: readonly Span[];
  panelY: Span;
  /** The shallow lights inside the chair car's doors. */
  light: readonly Span[];
}

const mirror = (sp: Span): Span[] => [[sp[0], sp[1]], [L - sp[1], L - sp[0]]];
function planOf(unit: string, key: string): Plan {
  const ac3 = unit === "ac3", plug = key === "tejas", t = IR_LHB.types[unit]!, pitch = ac3 ? 1.87 : 1.91;
  const windows = Array.from({ length: t.windows }, (_, i): Span => { const e = L / 2 + (i - (t.windows - 1) / 2) * pitch; return [e - t.windowW / 2, e + t.windowW / 2]; });
  const from = ac3 ? 1.6 : 1.15, doorD = mirror(plug ? [from + 0.06, from + 0.96] : [from, from + 1.02]);
  const panel: readonly Span[] = ac3 ? mirror([0.55, 1.2]) : [[0.4, 0.88]], panelY: Span = ac3 ? [1.99, 2.92] : [2.04, 2.94];
  const light: readonly Span[] = ac3 ? [] : mirror([2.3, 3.45]);
  return {
    unit, key, windows, sill: ac3 ? 1.9 : 2.01, head: ac3 ? 2.7 : 2.96, doors: doorD, doorD, plug, panel, panelY, light,
    toilets: [...panel.map((p): readonly [Span, Span] => [p, panelY]), ...light.map((p): readonly [Span, Span] => [p, LIGHT_Y])],
  };
}
const LIGHT_Y: Span = [2.56, 2.99];

const PALETTE: Record<string, MaterialSpec> = {
  ...INTERIOR_PALETTE, ...CARBODY_PALETTE,
  under: c("#2b2b2a", 0.85), rim: c("#2a2d30", 0.7), rimLight: c("#9da3a5", 0.4), frost: c("#e2e7e6", 0.35), louvre: c("#3a3d40", 0.7), slat: c("#85898b", 0.6), glassDark: { color: "#3b2f2a", roughness: 0.15, metallic: 0.2, glass: true },
  jamb: c("#3e4347", 0.65), well: c("#6b6f71", 0.75), treadPlate: c("#6f6f6a", 0.6), rail: c("#c3c8ca", 0.3), steps: c("#a7a9a4", 0.55), lip: c("#70757a", 0.6), gutter: c("#4a4e50", 0.7), seam: c("#8a8c88", 0.7), ribRoof: c("#c4c6c2", 0.55),
  endWall: c("#8b8e8c", 0.6), endDoor: c("#5b6064", 0.6), endYellow: c("#f2b01a", 0.45), box: c("#b5b1a6", 0.65), boxGrey: c("#77787a", 0.7), boxDark: c("#45474a", 0.75), tank: c("#8d8a84", 0.55), tankEnd: c("#a8a59e", 0.55), pipe: c("#7c7a74", 0.6), valve: c("#4fae62", 0.5),
  rmpu: c("#a5a8a6", 0.55), fan: c("#2c2e30", 0.8), grille: c("#4a4d4f", 0.75), wellEnd: c("#2e3133", 0.85), tube: c("#1d1e20", 0.85), clamp: c("#9ca1a3", 0.45), cable: c("#1b1c1e", 0.8), coupler: c("#4d4a46", 0.6), couplerFace: c("#6d6760", 0.55), stencil: c("#3a3e41", 0.6),
  bogie: c("#54504a", 0.8), bogieLight: c("#756f66", 0.75), spring: c("#8b8378", 0.65), rubberPad: c("#232323", 0.9), axleCap: c("#8c8579", 0.65), damper: c("#9b9385", 0.55), bracket: c("#87817a", 0.7), wheelRim: c("#7d7872", 0.45), wheelDark: c("#4b4642", 0.75),
  ink: c("#232f63", 0.5), signRed: c("#b5262a", 0.5), board: c("#ecd173", 0.5), boardOrange: c("#f0a02c", 0.5), boardInk: c("#2b2320", 0.6), scene: c("#8b6a4a", 0.6), holder: c("#4a3632", 0.7), plateBlue: c("#5fa6bb", 0.5), plateOrange: c("#f0a021", 0.5), ledCase: c("#2a2220", 0.5), led: c("#ffb02e", 0.3),
  emblemRed: c("#d13a2b", 0.45), emblemPale: c("#dcdad2", 0.5), emblemW: c("#f0dfae", 0.45), emblemInk: c("#4a4438", 0.5), pearl: c("#eef2ee", 0.45), noticeGreen: c("#2f9a57", 0.5), damask: c("#28c2cd", 0.5), plaqueBlue: c("#1f6f86", 0.5), ray: c("#fde08a", 0.45),
};

function lhbDef(p: Plan, l: CoachLivery, lod: boolean): CarDef {
  const s = IR_LHB, corner = { len: 0.08, tip: 0.965, power: 2, C: [] as Pt[], S: [] as Pt[] }, stripe = p.key === "rajdhani";
  /** 0 in the well, 1 where the roof stands at its full height. */
  const rise = (d: number): number => Math.min(1, Math.max(0, (Math.min(d, L - d) - DROP[0]) / (DROP[1] - DROP[0])));
  return {
    spec: {
      length: L, W: s.W, Y: s.Y, S: s.S, C: s.C, lean: 0.99, arc: 6, B: s.B, wl: s.W - 0.13, A: s.A, wa: s.W - 0.12, edges: [], step: 2.4, foldLower: true,
      front: corner, rear: corner,
      stations: [0.03, 0.08, 0.13, ...DROP].flatMap((d) => [d, L - d]),
    },
    ...(lod ? {} : { reshape: (b: SliceBody): SliceBody => ({
      ...b,
      C: (d) => WELL + 0.004 + (CROWN - WELL - 0.004) * rise(d),
      arcProfile: (d) => ROOF_ARC.map(([z, y]): Pt => [Math.min(z, b.w(d) * 0.985), y > WELL ? WELL + 0.002 + (y - WELL - 0.002) * rise(d) : y]),
    }) }),
    bands: l.bands, roof: l.roof, skirt: l.skirt, under: "under", ends: { d: 0, bands: l.bands, cap: "endWall" },
    ...(lod ? {} : { repaint: (base: Painter): Painter => (d, y, r) => {
      const e = Math.min(d, L - d);
      if (r === "arc" && y > WELL - 0.001 && e > DROP[0] && e < DROP[1]) return "wellEnd";
      return stripe && e < 0.13 && (r === "side" || r === "lower") ? "endYellow" : base(d, y, r);
    } }),
    windows: lod ? [{ y: [p.sill, p.head], spans: p.windows, frame: "rim" }] : [],
    doors: { spans: p.doorD, y: DOOR_Y, glass: [2.03, 2.9], noStep: true },
    drawDoor: (m, b, Xb, sd, d0, d1) => { if (!lod) (p.plug ? plugDoor : recessedDoor)(m, b, Xb, sd, d0, d1, p, l); return !lod; },
    // no cab: this only leaves the kit's couplers out
    cabEnds: [1, -1], noCabCoupler: true, diaphragm: null,
    trucks: PIVOTS, truck: truckSpec(WHEELBASE, WHEEL_R, s.B), drawTruck: (m, xc) => fiatBogie(m, xc),
    coupler: "knuckle", couplerY: 1.105, gap: [GAP, GAP],
    extras: (m, b, Xb) => { if (!lod) fittings(m, b, Xb, p, l); },
  };
}

// --- drawing on the side -------------------------------------------------------------------------------------------

/** A convex polygon in (d, y) on the side, `off` its skin (negative: behind it). */
function flat(m: MeshBuilder, b: SliceBody, Xb: At, s: number, mat: string, pts: readonly Pt[], off: number): void {
  const tris: Pt[] = [];
  for (let k = 1; k + 1 < pts.length; k++) tris.push(pts[0]!, pts[k]!, pts[k + 1]!);
  sideDecal(m, b, Xb, s, mat, tris, off);
}
const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
const across = (Xb: At, d0: number, d1: number): [number, number] => [Math.min(Xb(d0), Xb(d1)), Math.max(Xb(d0), Xb(d1))];

/** The roof's outline on side s at d from ya up to yb, `off` its skin: every corner of the haunch between them. */
function roofLine(b: SliceBody, Xb: At, s: number, d: number, ya: number, yb: number, off: number): Vec3[] {
  const ys = [ya, ...halfSlice(b, d).map((p) => p[1]).filter((y) => y > Math.max(ya, b.S(d)) + 0.01 && y < yb - 0.01), yb];
  return ys.map((y) => { const q = surfacePoint(b, d, y, s); return [Xb(d), y + q.n[1] * off, s * q.p[0] + q.n[2] * off]; });
}
/** A strip of the roof between two of its lines. */
function roofStrip(m: MeshBuilder, mat: string, p: readonly Vec3[], q: readonly Vec3[], s: number): void {
  for (let k = 0; k + 1 < p.length; k++) m.facets(mat, [p[k]!, q[k]!, q[k + 1]!, p[k]!, q[k + 1]!, p[k + 1]!], [0, 0.7, s]);
}

// --- windows and doors ---------------------------------------------------------------------------------------------

/** A rounded pane in its rubber, `w` wide, over d0..d1. */
function pane(m: MeshBuilder, b: SliceBody, Xb: At, s: number, d0: number, d1: number, y: Span, r: number, w: number, mat: string, lift = 0): void {
  flat(m, b, Xb, s, "rim", roundedOutline(d0, d1, y[0], y[1], r), lift + 0.01);
  flat(m, b, Xb, s, mat, roundedOutline(d0 + w, d1 - w, y[0] + w, y[1] - w, Math.max(0.02, r - w * 0.7)), lift + 0.0125);
}

function windows(a: Side, p: Plan): void {
  const { m, b, X: Xb, s } = a;
  const spanD = ([e0, e1]: Span): Span => { const [u, v] = [read(s, e0), read(s, e1)]; return [Math.min(u, v), Math.max(u, v)]; };
  p.windows.forEach((w, i) => m.scope(`window ${i + 1}`, () => {
    const [d0, d1] = spanD(w);
    pane(m, b, Xb, s, d0, d1, [p.sill, p.head], 0.14, 0.045, "glass");
    // the bright bead along the pane's foot
    flat(m, b, Xb, s, "rimLight", rect(d0 + 0.14, d1 - 0.14, p.sill + 0.035, p.sill + 0.045), 0.0145);
  }));
  for (const w of p.panel) m.scope("toilet window", () => {
    const [d0, d1] = spanD(w), [y0, y1] = p.panelY, cut = y1 - 0.34;
    pane(m, b, Xb, s, d0, d1, p.panelY, 0.1, 0.035, "frost");
    if (p.unit === "ac3") {
      // louvres over the top third
      flat(m, b, Xb, s, "louvre", rect(d0 + 0.035, d1 - 0.035, cut, y1 - 0.06), 0.0145);
      for (let k = 0; k < 4; k++) { const y = cut + 0.035 + k * 0.064; flat(m, b, Xb, s, "slat", rect(d0 + 0.05, d1 - 0.05, y, y + 0.022), 0.0165); }
    } else flat(m, b, Xb, s, "rim", rect(d0 + 0.02, d1 - 0.02, cut, cut + 0.05), 0.0145);
    if (p.key === "rajdhani" && p.unit === "ac3") flat(m, b, Xb, s, "noticeGreen", rect(d0 + 0.02, d1 - 0.02, y0 - 0.11, y0 - 0.05), 0.0055);
  });
  for (const w of p.light) m.scope("shallow window", () => {
    const [d0, d1] = spanD(w);
    pane(m, b, Xb, s, d0, d1, LIGHT_Y, 0.03, 0.04, "frost");
    flat(m, b, Xb, s, "rim", rect(d0 + 0.03, d1 - 0.03, LIGHT_Y[0] + 0.035, LIGHT_Y[0] + 0.075), 0.0145);
  });
}

/** The paint over a leaf between y0 and y1: the bands, the Humsafar's hills over them. */
function leafPaint(m: MeshBuilder, b: SliceBody, Xb: At, s: number, d0: number, d1: number, y0: number, y1: number, p: Plan, l: CoachLivery, lift: number): void {
  // the red and the blue coaches' leaves carry no grey
  const top = l.bands[l.bands.length - 1]![2], bands = p.plug ? l.bands : [[0, 9, top] as const];
  for (const [q, w, mat] of bands) {
    const [lo, hi] = [Math.max(q, y0), Math.min(w, y1)];
    if (hi > lo + 1e-6) flat(m, b, Xb, s, mat, rect(d0, d1, lo, hi), lift);
  }
  if (p.key === "humsafar") { const [u, v] = [read(s, d0), read(s, d1)]; hills({ m, b, X: Xb, s }, Math.min(u, v), Math.max(u, v), y0, lift + 0.003); }
}

/** The usual door: the leaf at the back of a recess between sloping jambs, hinged toward the car's end; it swings into the vestibule. */
function recessedDoor(m: MeshBuilder, b: SliceBody, Xb: At, s: number, d0: number, d1: number, p: Plan, l: CoachLivery): void {
  const [y0, y1] = [DOOR_Y[0] + 0.02, DOOR_Y[1] - 0.02], [a, e] = [d0 + 0.02, d1 - 0.02], top = l.bands[l.bands.length - 1]![2];
  const pt = (d: number, y: number, off: number): Vec3 => [Xb(d), y, sideAt(b, d, y, s).z + s * off];
  const quad = (mat: string, q: Vec3[], n: Vec3): void => m.facets(mat, [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], n);
  m.scope("doorway", () => {
    const fwd = Math.sign(Xb(0) - Xb(1));
    quad(top, [pt(a, y0, 0), pt(a, y1, 0), pt(a + LEAF_IN, y1, -RECESS), pt(a + LEAF_IN, y0, -RECESS)], [-fwd * 0.6, 0, s]);
    quad(top, [pt(e, y0, 0), pt(e, y1, 0), pt(e - LEAF_IN, y1, -RECESS), pt(e - LEAF_IN, y0, -RECESS)], [fwd * 0.6, 0, s]);
    quad("jamb", [pt(a, y1, 0), pt(e, y1, 0), pt(e - LEAF_IN, y1, -RECESS), pt(a + LEAF_IN, y1, -RECESS)], [0, -1, 0]);
    quad("treadPlate", [pt(a, y0, 0), pt(e, y0, 0), pt(e - LEAF_IN, y0, -RECESS), pt(a + LEAF_IN, y0, -RECESS)], [0, 1, 0]);
    // the step well under the sill, as far as the side's foot
    flat(m, b, Xb, s, "well", rect(a, e, CREASE, y0 - 0.004), 0.005);
    flat(m, b, Xb, s, "jamb", rect(a, e, 1.002, CREASE), 0.005);
  });
  const [u0, u1] = [a + LEAF_IN, e - LEAF_IN], xs = [Xb(u0), Xb(u1)].sort((q, w) => q - w) as [number, number];
  const hinge = (d0 + d1) / 2 < L / 2 ? u0 : u1;
  const leaf = doorLeaves(xs[0], xs[1], s, { kind: "swing", leaves: 1, from: Xb(hinge) === xs[0] ? "low" : "high" })[0]!;
  const hz = sideAt(b, u0, 2, s).z - s * RECESS;
  openable(m, (mm, o) => mm.moved(leaf.move(o, hz), () => {
    mm.scope("leaf", () => {
      leafPaint(mm, b, Xb, s, u0, u1, y0, y1, p, l, -RECESS);
      // its back, seen when it stands open
      const q = [pt(u0, y0, -RECESS - 0.03), pt(u1, y0, -RECESS - 0.03), pt(u1, y1, -RECESS - 0.03), pt(u0, y1, -RECESS - 0.03)] as const;
      mm.facets("jamb", [q[0], q[1], q[2], q[0], q[2], q[3]], [0, 0, -s]);
      const h = hinge === u0 ? u1 - 0.09 : u0 + 0.09;
      flat(mm, b, Xb, s, "rail", rect(h - 0.055, h + 0.055, 1.84, 1.87), -RECESS + 0.014);
      flat(mm, b, Xb, s, "jamb", rect(h - 0.02, h + 0.02, 1.7, 1.76), -RECESS + 0.014);
    });
    const dm = (u0 + u1) / 2;
    mm.scope("glass", () => pane(mm, b, Xb, s, dm - 0.19, dm + 0.19, [2.02, 2.9], 0.12, 0.03, p.key === "humsafar" ? "glassDark" : "glass", -RECESS));
  }));
}

/** The Tejas' power door: flush with the side down to its foot, its dark seams; it steps out and slides toward the car's middle. */
function plugDoor(m: MeshBuilder, b: SliceBody, Xb: At, s: number, d0: number, d1: number, p: Plan, l: CoachLivery): void {
  const y1 = DOOR_Y[1] - 0.02, [a, e] = [d0 + 0.02, d1 - 0.02];
  m.scope("doorway", () => {
    for (const [u, v] of [[d0 - 0.02, a], [e, d1 + 0.02]] as const) { flat(m, b, Xb, s, "rim", rect(u, v, CREASE, y1 + 0.02), 0.004); flat(m, b, Xb, s, "rim", rect(u, v, 1.002, CREASE), 0.004); }
    flat(m, b, Xb, s, "rim", rect(a, e, y1, y1 + 0.02), 0.004);
    // what the leaf's foot covers while it is shut
    flat(m, b, Xb, s, "jamb", rect(a, e, 1.002, CREASE), 0.003);
    flat(m, b, Xb, s, "treadPlate", rect(a, e, CREASE, DOOR_Y[0] + 0.016), 0.003);
  });
  const inward = (d0 + d1) / 2 < L / 2 ? 1 : -1, dx = Xb(d0 + inward * 0.94) - Xb(d0);
  openable(m, (mm, o) => mm.moved(plugMove(o, s, dx), () => {
    mm.scope("leaf", () => {
      leafPaint(mm, b, Xb, s, a - 0.005, e + 0.005, 1.004, y1 + 0.005, p, l, 0.008);
      const pt = (d: number, y: number): Vec3 => [Xb(d), y, sideAt(b, d, y, s).z - s * 0.022], q = [pt(a, DOOR_Y[0] + 0.03), pt(e, DOOR_Y[0] + 0.03), pt(e, y1 - 0.01), pt(a, y1 - 0.01)] as const;
      mm.facets("jamb", [q[0], q[1], q[2], q[0], q[2], q[3]], [0, 0, -s]);
      const h = inward > 0 ? e - 0.09 : a + 0.09;
      flat(mm, b, Xb, s, "rim", rect(h - 0.018, h + 0.018, 1.62, 1.74), 0.014);
    });
    const dm = (d0 + d1) / 2;
    mm.scope("glass", () => pane(mm, b, Xb, s, dm - 0.19, dm + 0.19, [2.06, 2.96], 0.13, 0.03, "glass", 0.004));
  }));
}

// --- the ends ------------------------------------------------------------------------------------------------------

/** One end, drawn at +X: v runs to the right of a reader standing on the track. */
function endWall(m: MeshBuilder): void {
  const x = L / 2;
  const at = (v: number, y: number, out: number): Vec3 => [x + out, y, -v];
  const bar = (mat: string, v0: number, v1: number, y0: number, y1: number, a: number, q: number): void => block(m, mat, x + a, x + q, y0, y1, -v1, -v0);
  const hose = (mat: string, r: number, n: number, pts: readonly Vec3[]): void => { for (let k = 0; k + 1 < pts.length; k++) m.rod(mat, at(...pts[k]!), at(...pts[k + 1]!), r, n, k === 0 || k + 2 === pts.length); };
  m.scope("gangway", () => {
    // the rubber tubes either side and over the doorway, squeezed flat at the coupling plane
    const out = [[-0.02, 0], [0.13, 0], [0.19, 0.03], [GAP, 0.09], [GAP, 0.15], [0.19, 0.21], [0.13, 0.24], [-0.02, 0.24]] as const;
    for (const v of [-1, 1]) {
      upright(m, "tube", out.map(([o, w]): Pt => [x + o, v * (0.5 + w)]), 1.24, 3.4);
      for (const y of [1.36, 2.3, 3.24]) bar("clamp", v > 0 ? 0.74 : -0.83, v > 0 ? 0.83 : -0.74, y - 0.03, y + 0.03, 0, 0.1);
    }
    const over: Pt[] = out.map(([o, w]): Pt => [x + o, 3.4 + w]);
    m.sweep("tube", "z", over, -0.74, over, 0.74);
    // the end door deep between them, the bridge plate at its foot
    bar("rim", -0.5, 0.5, 1.3, 3.4, 0, 0.012);
    bar("endDoor", -0.4, 0.4, 1.32, 3.3, 0.012, 0.03);
    bar("rim", -0.2, 0.2, 2.12, 2.92, 0.03, 0.036);
    bar("glass", -0.165, 0.165, 2.155, 2.885, 0.036, 0.042);
    bar("rail", 0.27, 0.31, 1.9, 2.12, 0.03, 0.07);
    bar("treadPlate", -0.5, 0.5, 1.24, 1.3, 0, GAP - 0.03);
  });
  m.scope("tail lamps", () => {
    for (const v of [-1.06, 1.06]) {
      bar("boxDark", v - 0.1, v + 0.1, 1.5, 1.72, 0, 0.05);
      const drum = (r: number): Pt[] => ngon(12, r, 0, -v, 1.61).map(([z, y]): Pt => [z, y]);
      m.sweep("lampRed", "x", drum(0.08), x + 0.05, drum(0.065), x + 0.075);
    }
  });
  m.scope("cabinets", () => {
    // the 750 V sockets' box by the corner, its cable looping under the coupler; the lamp and alarm boxes over it
    bar("boxGrey", 1.2, 1.5, 1.34, 1.86, 0, 0.15);
    bar("boxDark", 1.25, 1.45, 1.26, 1.34, 0.03, 0.12);
    bar("boxGrey", -1.48, -1.24, 1.92, 2.2, 0, 0.1);
    hose("clamp", 0.016, 5, [[1.35, 1.86, 0.05], [1.35, 3.15, 0.05]]);
    for (const [v, w] of [[1.3, 0.62], [1.4, 0.82], [-1.1, -0.5]] as const) hose("cable", 0.035, 5, [[v, v > 0 ? 1.27 : 1.0, 0.075], [v * 0.98, 0.72, 0.14], [(v + w) / 2, 0.46, 0.15], [w, 0.6, 0.12], [w * 0.96, 0.96, 0.05]]);
  });
  m.scope("data panel", () => {
    // the overhaul tables stencilled on the wall
    for (const y of [2.94, 2.78, 2.62, 2.5, 2.38, 2.26]) bar("stencil", -1.42, -0.92, y, y + 0.012, 0, 0.004);
    for (const v of [-1.42, -1.2, -0.932]) for (const [y0, y1] of [[2.632, 2.78], [2.792, 2.94]] as const) bar("stencil", v, v + 0.012, y0, y1, 0, 0.0035);
    m.facets("stencil", strokeText("LHB", 0.94, 2.84, 0.1, 0.06, 0.02, false, 0.016).map(([v, q]) => at(v, q, 0.004)), [1, 0, 0]);
  });
  m.scope("coupler", () => {
    // the centre buffer coupler: its pocket under the wall, the shank, the tight-lock head with its knuckle and guard arm
    const y = IR_LHB_COUPLER;
    bar("under", -1.38, 1.38, 0.86, 0.98, -0.34, 0.005);
    bar("boxDark", -0.3, 0.3, 0.84, 1.2, 0.005, 0.045);
    bar("coupler", -0.08, 0.08, y - 0.09, y + 0.07, 0.045, GAP - 0.14);
    bar("coupler", -0.19, 0.17, y - 0.17, y + 0.15, GAP - 0.14, GAP - 0.06);
    upright(m, "couplerFace", [[x + GAP - 0.06, 0.19], [x + GAP, 0.15], [x + GAP, 0.05], [x + GAP - 0.06, 0.03]], y - 0.14, y + 0.12);
    bar("couplerFace", 0.05, 0.17, y - 0.17, y + 0.15, GAP - 0.06, GAP - 0.02);
    bar("coupler", 0.17, 0.25, y - 0.11, y + 0.09, GAP - 0.12, GAP - 0.03);
    bar("coupler", -0.26, 0.2, 0.84, 0.87, 0.05, GAP - 0.07);
    hose("clamp", 0.014, 5, [[-0.1, 0.86, 0.1], [-0.55, 0.8, 0.1], [-1.1, 0.8, 0.1]]);
  });
  m.scope("brake hoses", () => {
    for (const v of [-0.44, 0.44]) {
      bar("couplerFace", v - 0.045, v + 0.045, 0.99, 1.09, 0, 0.09);
      hose("cable", 0.03, 5, [[v, 1.02, 0.08], [v, 0.88, 0.17], [v * 0.96, 0.56, 0.18], [v * 0.82, 0.42, 0.13]]);
      bar("clamp", v * 0.82 - 0.03, v * 0.82 + 0.03, 0.37, 0.43, 0.09, 0.17);
    }
  });
  // the upright at each corner
  m.scope("end posts", () => { for (const v of [-1.36, 1.36]) { m.rod("steps", at(v, 0.98, -0.12), at(v, 0.34, -0.12), 0.022, 5); bar("steps", v - 0.1, v + 0.1, 0.34, 0.37, -0.14, -0.1); } });
}
const IR_LHB_COUPLER = 1.105;

// --- the roof and the floor ----------------------------------------------------------------------------------------

function roof(m: MeshBuilder, b: SliceBody, Xb: At, p: Plan): void {
  const s1 = [1, -1];
  m.scope("ribs", () => {
    // the corrugated middle: raised ribs along both facets either side of the crown
    const arc: readonly Pt[] = [[1.16, WELL], [0.6, 3.965], [0, CROWN]];
    const yAt = (z: number): number => { const [q, w] = z > 0.6 ? [arc[0]!, arc[1]!] : [arc[1]!, arc[2]!]; return q[1] + ((w[1] - q[1]) * (z - q[0])) / (w[0] - q[0]); };
    const [x0, x1] = across(Xb, DROP[1] + 0.02, L - DROP[1] - 0.02);
    for (const s of s1) for (const z of [0.08, 0.24, 0.4, 0.53, 0.68, 0.83, 0.98, 1.1]) {
      const [q, t, w] = [z - 0.045, z, z + 0.045].map((u, k): [number, number] => [s * u, yAt(u) + (k === 1 ? 0.02 : -0.002)]) as [[number, number], [number, number], [number, number]];
      for (const [f, g, n] of [[q, t, -s * 0.4], [t, w, s * 0.4]] as const) m.facets("ribRoof", [[x0, f[1], f[0]], [x1, f[1], f[0]], [x1, g[1], g[0]], [x0, f[1], f[0]], [x1, g[1], g[0]], [x0, g[1], g[0]]], [0, 1, n]);
      const tri = (x: number, n: number): void => m.facets("ribRoof", [[x, q[1], q[0]], [x, t[1], t[0]], [x, w[1], w[0]]], [n, 0, 0]);
      tri(x0, -1);
      tri(x1, 1);
    }
  });
  m.scope("seams", () => {
    for (const s of s1) {
      flat(m, b, Xb, s, "gutter", rect(0.08, L - 0.08, EAVES - 0.03, EAVES - 0.0005), 0.005);
      for (const d of [-7.4, -4.44, -1.48, 1.48, 4.44, 7.4]) roofStrip(m, "seam", roofLine(b, Xb, s, L / 2 + d - 0.012, EAVES + 0.01, WELL - 0.02, 0.005), roofLine(b, Xb, s, L / 2 + d + 0.012, EAVES + 0.01, WELL - 0.02, 0.005), s);
    }
  });
  m.scope("door canopies", () => {
    // the drip rail over each door, standing out from the side, and the inspection cover on the haunch over it
    for (const s of s1) for (const [d0, d1] of p.doorD) {
      const z = sideAt(b, d0, 3.28, s).z, [x0, x1] = across(Xb, d0 - 0.06, d1 + 0.06);
      block(m, "lip", x0, x1, 3.262, 3.305, Math.min(z - s * 0.01, z + s * 0.032), Math.max(z - s * 0.01, z + s * 0.032));
      const dm = (d0 + d1) / 2, [ya, yb] = [3.45, 3.69];
      roofStrip(m, "rmpu", roofLine(b, Xb, s, dm - 0.43, ya, yb, 0.014), roofLine(b, Xb, s, dm + 0.43, ya, yb, 0.014), s);
      roofStrip(m, "seam", roofLine(b, Xb, s, dm - 0.47, ya - 0.03, yb + 0.03, 0.006), roofLine(b, Xb, s, dm + 0.47, ya - 0.03, yb + 0.03, 0.006), s);
      if (p.key !== "rajdhani") for (let k = 0; k < 4; k++) roofStrip(m, "grille", roofLine(b, Xb, s, dm - 0.36 + k * 0.19, 3.48, 3.66, 0.02), roofLine(b, Xb, s, dm - 0.22 + k * 0.19, 3.48, 3.66, 0.02), s);
    }
  });
  for (const end of [0, 1]) m.scope(end === 0 ? "front AC package" : "rear AC package", () => {
    const at = (d: number): number => Xb(end === 0 ? d : L - d), lid = WELL + 0.15;
    const sec: Pt[] = [[at(0.34), WELL - 0.01], [at(2.5), WELL - 0.01], [at(2.42), lid], [at(0.42), lid]];
    m.sweep("rmpu", "z", sec, -0.98, sec, 0.98);
    for (const s of s1) { const [x0, x1] = across(at, 1.0, 2.2); block(m, "grille", x0, x1, WELL + 0.03, lid - 0.03, ...side(s, 0.97, 0.986)); }
    // the two condenser fans in the lid, each under its guard
    for (const d of [0.95, 1.85]) { post(m, "grille", at(d), 0, 0.36, lid - 0.01, lid + 0.018, 16); post(m, "fan", at(d), 0, 0.3, lid - 0.005, lid + 0.022, 14); for (const t of [-0.15, 0, 0.15]) block(m, "rmpu", at(d) - 0.3, at(d) + 0.3, lid + 0.02, lid + 0.034, t - 0.012, t + 0.012); }
  });
}

function underfloor(m: MeshBuilder, Xb: At, p: Plan): void {
  const at = (s: number, e0: number, e1: number): [number, number] => across(Xb, read(s, e0), read(s, e1));
  const box = (s: number, mat: string, e0: number, e1: number, y0: number, y1: number, z0: number, z1: number): void => { const [x0, x1] = at(s, e0, e1); block(m, mat, x0, x1, y0, y1, ...side(s, z0, z1)); };
  m.scope("yaw damper brackets", () => yawBrackets(m, PIVOTS.map((d) => Xb(d)), FOOT));
  m.scope("steps", () => {
    for (const [d0, d1] of p.doorD) for (const s of [1, -1]) {
      const [x0, x1] = across(Xb, d0 + (p.plug ? 0.02 : 0.05), d1 - (p.plug ? 0.02 : 0.05));
      for (const x of [x0, x1 - 0.045]) block(m, "steps", x, x + 0.045, 0.34, FOOT, ...side(s, 1.42, 1.48));
      for (const y of [0.34, 0.545, 0.75]) block(m, "steps", x0 + 0.045, x1 - 0.045, y, y + 0.035, ...side(s, 1.34, 1.475));
      block(m, "under", x0 + 0.05, x1 - 0.05, 0.9, FOOT, ...side(s, 1.1, 1.3));
    }
  });
  m.scope("end tanks", () => {
    // the bio-toilet's tank between each step and the end, on two hangers, the small boxes beside it
    for (const [d0] of [p.doorD[0]!]) for (const end of [0, 1]) for (const s of [1, -1]) {
      const q = (d: number): number => (end === 0 ? d : L - d), slab = (mat: string, a: number, e: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, ...across(Xb, q(a), q(e)), y0, y1, ...side(s, z0, z1));
      slab("box", 0.4, d0 - 0.06, 0.43, 0.84, 0.72, 1.4);
      for (const u of [0.55, d0 - 0.3]) slab("steps", u - 0.05, u + 0.05, 0.4, FOOT, 1.4, 1.43);
      slab("boxGrey", 0.2, 0.36, 0.5, 0.92, 1.0, 1.36);
      // the cabinet over the first wheel, beside the step
      slab("box", d0 + 1.08, d0 + 1.3, 0.672, 0.95, 1.18, 1.44);
    }
  });
  m.scope("equipment", () => {
    // the two reservoirs lie right across, seen on both sides
    for (const e of [8.85, 9.62]) {
      const x = Xb(read(1, e)), ring = (r: number): Pt[] => ngon(16, r, Math.PI / 16, x, 0.64);
      m.sweep("tank", "z", ring(0.315), -1.12, ring(0.315), 1.12, false);
      for (const s of [1, -1]) {
        // a domed end: two rings closing on a flat
        for (const [r0, z0, r1, z1, cap] of [[0.315, 1.12, 0.27, 1.22, false], [0.27, 1.22, 0.14, 1.28, true]] as const) {
          const [p0, p1] = [ring(r0), ring(r1)];
          if (s > 0) m.sweep("tankEnd", "z", p0, z0, p1, z1, cap); else m.sweep("tankEnd", "z", p1, -z1, p0, -z0, cap);
        }
        block(m, "steps", x - 0.03, x + 0.03, 0.9, FOOT, ...side(s, 0.9, 1.0));
      }
    }
    // the +Z side (Howrah - Barmer, Bhubaneswar): valves, a cabinet, the long battery box, two smaller ones, a tank toward the left bogie
    for (const e of [10.06, 10.26]) { box(1, "pipe", e - 0.06, e + 0.06, 0.72, FOOT, 1.3, 1.42); box(1, "valve", e - 0.035, e + 0.035, 0.82, 0.89, 1.42, 1.427); }
    box(1, "boxGrey", 10.45, 10.84, 0.5, 0.95, 0.75, 1.38);
    box(1, "boxGrey", 11.25, 13.15, 0.4, 0.95, 0.3, 1.4);
    box(1, "boxDark", 11.25, 13.15, 0.9, 0.925, 1.4, 1.415);
    for (const e of [11.5, 12.2, 12.9]) box(1, "pipe", e - 0.02, e + 0.02, 0.86, 0.96, 1.415, 1.43);
    box(1, "box", 13.8, 14.22, 0.6, 0.95, 0.9, 1.38);
    box(1, "boxDark", 15.35, 16.3, 0.72, FOOT, 0.5, 1.36);
    // the other side (the Mumbai Tejas): cabinets left of the middle
    box(-1, "box", 8.46, 9.26, 0.46, 0.94, 0.5, 1.38);
    box(-1, "boxDark", 8.84, 8.86, 0.48, 0.92, 1.38, 1.39);
    box(-1, "box", 9.82, 10.34, 0.6, 0.94, 0.7, 1.38);
    box(-1, "box", 10.81, 11.72, 0.38, 0.94, 0.3, 1.4);
    box(-1, "boxDark", 11.25, 11.28, 0.4, 0.92, 1.4, 1.41);
    // the brake panels in their open frames, one on each side
    for (const [s, e0, e1] of [[-1, 12.1, 13.45], [-1, 15.6, 16.35], [1, 7.05, 7.9]] as const) {
      for (const e of [e0, e1]) box(s, "steps", e - 0.02, e + 0.02, 0.36, FOOT, 1.34, 1.4);
      box(s, "steps", e0 + 0.02, e1 - 0.02, 0.36, 0.4, 1.34, 1.4);
      box(s, "under", e0 + 0.02, e1 - 0.02, 0.4, FOOT, 0.85, 1.05);
      const n = Math.round((e1 - e0) / 0.3);
      for (let k = 0; k < n; k++) { const e = e0 + ((k + 0.5) * (e1 - e0)) / n; post(m, k % 2 ? "pipe" : "tank", Xb(read(s, e)), s * 1.2, 0.075, 0.44, 0.7 + 0.1 * (k % 2), 8); box(s, "pipe", e - 0.05, e + 0.05, 0.72 + 0.1 * (k % 2), 0.9, 1.1, 1.26); }
    }
    // the hanging round tank by the bogie
    for (const [s, e] of [[-1, 16.8], [1, 6.72]] as const) { const q = ngon(12, 0.22, Math.PI / 12, Xb(read(s, e)), 0.68), [a, w] = side(s, 0.7, 1.34); m.sweep("tank", "z", q, a, q, w); }
    // the pipes along the car and the cross members that carry it all
    for (const s of [1, -1]) m.rod("pipe", [-5.3, 0.88, s * 0.62], [5.3, 0.88, s * 0.62], 0.03, 5);
    for (const u of [-5.2, -4.0, 1.5, 3.2, 4.9]) block(m, "under", u - 0.05, u + 0.05, 0.86, 0.972, -1.42, 1.42);
  });
}

function fittings(m: MeshBuilder, b: SliceBody, Xb: At, p: Plan, l: CoachLivery): void {
  for (const s of [1, -1]) {
    const a: Side = { m, b, X: Xb, s };
    if (l.palette.grey) m.scope("end panels", () => {
      // grey under a diagonal from the recess's edge up to the corner
      const top = p.key === "rajdhani" ? 3.1 : 2.98, from = p.key === "rajdhani" ? 0.13 : 0.08, foot = p.doorD[0]![0];
      for (const end of [0, 1]) { const q = (d: number): number => (end === 0 ? d : L - d); flat(m, b, Xb, s, "grey", [[q(from), GREY_TOP], [q(foot), GREY_TOP], [q(foot), 1.73], [q(from), top]], 0.0035); }
    });
    m.scope(s > 0 ? "right windows" : "left windows", () => windows(a, p));
    m.scope(s > 0 ? "right lettering" : "left lettering", () => marks(a, p.unit, p.key, p));
  }
  if (!p.plug) m.scope("grab rails", () => {
    // on the jambs, standing clear of the leaf
    for (const [d0, d1] of p.doorD) for (const s of [1, -1]) for (const d of [d0 + 0.065, d1 - 0.065]) {
      const at = (y: number, z: number): Vec3 => [Xb(d), y, s * z], w = IR_LHB.W - 0.012;
      m.rod("rail", at(1.5, w), at(2.88, w - 0.012), 0.017, 6, false);
      for (const y of [1.5, 2.88]) m.rod("rail", at(y, w - (y > 2 ? 0.012 : 0)), at(y + (y < 2 ? -0.06 : 0.06), IR_LHB.W - 0.075), 0.016, 5, false);
    }
  });
  m.scope("roof", () => roof(m, b, Xb, p));
  m.scope("underfloor", () => underfloor(m, Xb, p));
  m.scope("front end", () => endWall(m));
  m.scope("rear end", () => m.turned(0, () => endWall(m)));
}

function pick(params: readonly ParamSpec[], v: ParamValues | undefined): { p: Plan; l: CoachLivery } {
  const q = resolveParams(params, v), key = q.livery ?? "rajdhani";
  return { p: planOf(q.unit!, key), l: IR_LHB.liveries[key]! };
}

export function lhbCoach(params: readonly ParamSpec[], v?: ParamValues): MeshBuilder {
  const { p, l } = pick(params, v);
  const m = new MeshBuilder({ ...PALETTE, ...l.palette });
  drawCar(m, lhbDef(p, l, false), X);
  return m;
}

/** The distant model: the body with its bands, the window row, the red and blue coaches' grey corners, the wells' dark slopes left out, the bogies. */
export function lhbCoachLod(params: readonly ParamSpec[], v?: ParamValues): MeshBuilder {
  const { p, l } = pick(params, v), def = lhbDef(p, l, true), top = l.bands[l.bands.length - 1]![2];
  // the fade in three steps, the hills as the height they reach on average
  const far = p.key === "tejas" ? [[0, 1.5, "fade1"], [1.5, 2.3, "fade4"], [2.3, 9, "fade6"]] as const
    : p.key === "humsafar" ? [[0, 1.28, "orange"], [1.28, 1.45, "yellow"], [1.45, 9, "teal"]] as const
    : [[0, GREY_TOP, "grey"], [GREY_TOP, 9, top]] as const;
  const body = carLodBody({ ...def, bands: far }, X), wall = [[FOOT, CROWN, "endWall"]] as const;
  const corner = [[FOOT, 2.4, "grey"], [2.4, EAVES, top]] as const, d = p.doorD[0]![0];
  return fitUnit({
    palette: { ...CARBODY_PALETTE, under: PALETTE.under!, endWall: PALETTE.endWall!, ...l.palette },
    bodies: [{
      ...body, hw: [[FOOT, IR_LHB.W - 0.13], [CREASE, IR_LHB.W], [EAVES, IR_LHB.W * 0.99], [CROWN, 0.55]],
      front: { ...body.front, paint: wall }, rear: { ...body.rear, paint: wall },
      ...(l.palette.grey ? { cabs: [{ x0: X(d), x1: X(0), side: corner }, { x0: X(L), x1: X(L - d), side: corner }] } : {}),
    }],
    parts: [...bogieParts(PIVOTS.map((q) => [X(q), 1.75] as const), FOOT)],
  }, 100);
}
