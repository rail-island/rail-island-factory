// The GE P42DC Genesis (1996), Amtrak's and VIA Rail's low monocoque diesel, in Phase V,
// the 40th anniversary's Phase III and VIA paint (docs/models/us-carbodies.md): the sides'
// openings, the roof and the rear, and the distant model. The shell's plates are in
// usP42dcShell.ts, the paint and lettering in usP42dcPaint.ts, the cab end in usP42dcNose.ts,
// the trucks in usP42dcUnder.ts. Registered with the other North American carbodies
// (usCarbodies.ts). Positions along the side were read on Amtrak 167's square-on photograph.

import { MeshBuilder as Builder, ngon, type MaterialSpec, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { exhaust, horn, paint } from "./dieselParts.ts";
import { block, side } from "./vehicleParts.ts";
import { CARBODY_PALETTE } from "./carbodyKit.ts";
import { LOD_GLASS, LOD_PALETTE } from "./lodKit.ts";
import { type Pt } from "./sliceLoft.ts";
import { box, discOn, f40Coupler, field, grab, laid, lineOn, on, plateOn, rounded, type Flat } from "./usF40phNose.ts";
import {
  P42_CHEEK, P42_CORNER, P42_CREASE, P42_EAVE, P42_FOOT, P42_LENGTH, P42_REAR, P42_W,
  bandFlat, cheekFlat, cutPaint, drawShell, opening, p42Shell, p42X, rearFlat, roofY, sideFlat, type Patch,
} from "./usP42dcShell.ts";
import { P42_LIVERIES, P42_PAL, drawLettering, paintLines, paintOf, rearNumber, type P42Livery } from "./usP42dcPaint.ts";
import { drawP42Nose, noseOpenings } from "./usP42dcNose.ts";
import { P42_TRUCKS, drawP42Under } from "./usP42dcUnder.ts";

const X = p42X;
const PAL = {
  ...P42_PAL,
  letterBlack: paint("#1f2022", 0.5), seamGrey: paint("#7b8085", 0.6), seamDark: paint("#2e4352", 0.6), seamLight: paint("#4a4d51", 0.6),
  recessDark: paint("#1b1d1f", 0.8), channel: paint("#3a3e42", 0.7), gasket: paint("#17181a", 0.75), wiper: paint("#26282a", 0.6), bezel: paint("#b4b8bb", 0.3),
  rail: paint("#e6e8e8", 0.35), railDark: paint("#3a4044", 0.5), sash: paint("#cfd3d5", 0.35), mirrorWhite: paint("#dfe3e4", 0.25), rodWhite: paint("#e4e4de", 0.45),
  boardBlack: paint("#22303c", 0.35), boardWhite: paint("#e9ebe6", 0.4), figurePale: paint("#d9e6ea", 0.4),
  plugBlue: paint("#2f78b8", 0.5), plugDark: paint("#3d4043", 0.7), warning: paint("#c8302a", 0.5), brass: paint("#a8803a", 0.5), hoseRubber: paint("#17181a", 0.8), couplerIron: paint("#443933", 0.8),
  ploughGrey: paint("#55585a", 0.7), ploughBlack: paint("#26282a", 0.7), louvreDark: paint("#1d1f21", 0.8), slatDark: paint("#3c4043", 0.6), slatPale: paint("#aeb4b9", 0.45),
  truckGrey: paint("#454b50", 0.7), truckBox: paint("#585f64", 0.65), truckDark: paint("#25282b", 0.85), wheelRim: paint("#64686b", 0.5), springSteel: paint("#4f5458", 0.6), tankGrey: paint("#4a5054", 0.6),
  ladder: paint("#565c60", 0.6), treadPale: paint("#c9cccb", 0.5), roofGrey: paint("#3a3e42", 0.7), doorPane: { color: "#26323b", metallic: 0.2, roughness: 0.12, glass: true },
} satisfies Record<string, MaterialSpec>;

// --- the sides ---------------------------------------------------------------------------------

/** The step wells under the cab door, and the sill's foothold: [front, rear, foot, top]. */
const WELLS: ReadonlyArray<readonly [number, number, number, number]> = [[3.15, 3.6, 1.59, 2.15], [3.19, 3.51, 1.28, 1.45], [19.47, 19.81, 1.28, 1.45]];
function sideOpenings(shell: Patch[]): Patch[] {
  let ps = shell;
  for (const s of [1, -1]) for (const [d0, d1, y0, y1] of WELLS) ps = opening(ps, ["side"], "d", box(d0, d1, y0, y1), s);
  return ps;
}
/** The inside of an opening in the side wall, `deep` behind it. */
function well(m: MeshBuilder, mat: string, s: number, d0: number, d1: number, y0: number, y1: number, deep: number): void {
  const a = s * P42_W, b = s * (P42_W - deep), x0 = X(d1), x1 = X(d0);
  const quad = (p: Vec3, q: Vec3, r: Vec3, t: Vec3, n: Vec3) => m.facets(mat, [p, q, r, p, r, t], n);
  quad([x0, y0, b], [x1, y0, b], [x1, y1, b], [x0, y1, b], [0, 0, s]);
  quad([x0, y0, a], [x1, y0, a], [x1, y0, b], [x0, y0, b], [0, 1, 0]);
  quad([x0, y1, a], [x1, y1, a], [x1, y1, b], [x0, y1, b], [0, -1, 0]);
  quad([x0, y0, a], [x0, y1, a], [x0, y1, b], [x0, y0, b], [1, 0, 0]);
  quad([x1, y0, a], [x1, y1, a], [x1, y1, b], [x1, y0, b], [-1, 0, 0]);
}
/** A louvred opening: its dark field and the slats before it. */
function louvre(m: MeshBuilder, f: Flat, d0: number, d1: number, y0: number, y1: number, slat: string, pitch: number, frame = ""): void {
  if (frame !== "") lineOn(m, frame, f, box(d0 - 0.014, d1 + 0.014, y0 - 0.014, y1 + 0.014), 0.028, 0.012, true);
  field(m, "louvreDark", f, box(d0, d1, y0, y1), 0.004);
  const n = Math.round((y1 - y0) / pitch), h = (y1 - y0) / n, tris: Vec3[] = [];
  for (let i = 0; i < n; i++) {
    const a = y0 + i * h + h * 0.16, b = a + h * 0.56;
    const p = on(f, d0 + 0.01, a, 0.014), q = on(f, d1 - 0.01, a, 0.014), r = on(f, d1 - 0.01, b, 0.014), t = on(f, d0 + 0.01, b, 0.014);
    tris.push(p, q, r, p, r, t);
  }
  m.facets(slat, tris, f.n);
}

function cabSide(m: MeshBuilder, l: P42Livery, s: number): void {
  const f = sideFlat(s), b = bandFlat(s), c = cheekFlat(s);
  m.scope("cab window", () => {
    plateOn(m, l.id === "phaseV" ? "amBlue" : "gasket", b, box(1.746, 2.85, 3.43, 3.905), -0.01, 0.014);
    for (const [d0, d1] of [[1.79, 2.262], [2.306, 2.806]] as Pt[]) field(m, "cabGlass", b, rounded(box(d0, d1, 3.47, 3.868), 0.025, 2), 0.018);
    lineOn(m, "sash", b, [[1.74, 3.424], [2.86, 3.424]], 0.014, 0.02);
    // the drip rail over the window and the door
    const r0 = on(b, 1.72, 3.965, 0.012), r1 = on(b, 4.15, 3.965, 0.012);
    m.rod(l.id === "phaseV" ? "amBlue" : l.id === "via" ? "teal" : "roofBlack", r0, r1, 0.014, 5);
  });
  m.scope("mirror", () => {
    const q: Pt[] = [[1.375, 3.95], [1.555, 3.95], [1.638, 3.4], [1.545, 3.4]];
    m.slab("mirrorWhite", q.map(([z, y]): Vec3 => [X(1.69), y, s * z]), [-0.05, 0, 0]);
    for (const y of [3.985, 3.365]) m.rod("gasket", [X(1.715), y, s * (y > 3.7 ? 1.31 : 1.5)], [X(1.715), y, s * (y > 3.7 ? 1.55 : 1.64)], 0.012, 5);
  });
  m.scope("cheek hatch", () => {
    lineOn(m, l.seam, c, box(0.66, 1.11, 1.56, 2.04), 0.009, 0.004, true);
    discOn(m, "sash", c, 0.877, 1.765, 0.05, 0, 0.008, 10);
    discOn(m, "gasket", c, 0.877, 1.765, 0.034, 0.008, 0.016, 8);
  });
  m.scope("cabinet", () => {
    lineOn(m, l.seam, f, box(1.625, 2.9, 1.555, 2.26), 0.009, 0.004, true);
    for (const d of [1.72, 2.74]) { discOn(m, "sash", f, d, 2.16, 0.042, 0, 0.007, 10); discOn(m, "gasket", f, d, 2.16, 0.028, 0.007, 0.014, 8); }
    // the louvre, its upper rear corner cut out round the latch
    const slat = l.id === "via" ? "slatDark" : "slatPale";
    louvre(m, f, 2.116, 2.836, 1.627, 2.0, slat, 0.053);
    louvre(m, f, 2.116, 2.6, 2.0, 2.155, slat, 0.052);
    const slots: Pt[] = [];
    for (let i = 0; i < 8; i++) { const y = 1.64 + i * 0.047; slots.push([1.815, y], [1.9, y], [1.9, y + 0.022], [1.815, y], [1.9, y + 0.022], [1.815, y + 0.022]); }
    laid(m, "louvreDark", f, slots, 0.005);
  });
  m.scope("cab door", () => {
    for (const d of [3.004, 3.77]) {
      field(m, "channel", f, box(d - 0.055, d + 0.055, 1.6, P42_CREASE), 0.004);
      field(m, "channel", b, box(d - 0.055, d + 0.055, P42_CREASE, 3.56), 0.004);
      const foot = on(f, d, 1.66, 0.03), knee = on(f, d, 3.34, 0.03), top = on(b, d, 3.52, 0.024);
      m.rod(l.rail, foot, knee, 0.02, 6);
      m.rod(l.rail, knee, top, 0.02, 6);
    }
    lineOn(m, l.seam, f, [[3.086, P42_CREASE], [3.086, 2.34], [3.677, 2.34], [3.677, P42_CREASE]], 0.011, 0.004);
    lineOn(m, l.seam, b, [[3.086, P42_CREASE], [3.086, 3.93], [3.677, 3.93], [3.677, P42_CREASE]], 0.011, 0.004);
    for (const y of [2.47, 3.13]) field(m, "gasket", f, box(3.53, 3.64, y, y + 0.14), 0.005);
    if (l.id === "via") { field(m, "viaRed", f, rounded(box(3.25, 3.47, 2.98, 3.27), 0.07, 2), 0.005); field(m, "white", f, box(3.335, 3.385, 3.05, 3.2), 0.008); }
    else field(m, "warning", f, box(3.97, 4.1, 2.93, 2.97), 0.005);
    const [d0, d1, y0, y1] = WELLS[0]!;
    well(m, l.id === "phaseIII" ? "sillGrey" : "channel", s, d0, d1, y0, y1, 0.24);
    for (const y of [1.66, 2.02]) { block(m, "channel", X(d1), X(d0), y - 0.05, y, ...side(s, P42_W - 0.23, P42_W - 0.01)); block(m, "treadPale", X(d1) + 0.01, X(d0) - 0.01, y - 0.03, y + 0.005, ...side(s, P42_W - 0.03, P42_W + 0.005)); }
  });
  m.scope("sill plate", () => {
    plateOn(m, "sash", f, box(2.1, 2.46, 1.275, 1.49), 0, 0.006);
    discOn(m, "letterBlack", f, 2.37, 1.35, 0.05, 0.006, 0.009, 10);
    lineOn(m, "sash", f, Array.from({ length: 9 }, (_, i): Pt => [2.37 + 0.034 * Math.cos((Math.PI * i) / 4), 1.35 + 0.034 * Math.sin((Math.PI * i) / 4)]), 0.008, 0.011);
  });
}

function flank(m: MeshBuilder, l: P42Livery, s: number): void {
  const f = sideFlat(s), b = bandFlat(s);
  const [y0, y1] = [3.395, 3.93];
  m.scope("air intakes", () => {
    if (s < 0) {
      // the left side's two inertial filters between bright bolted posts
      plateOn(m, l.post, b, box(4.358, 6.39, y0 - 0.015, y1 + 0.02), -0.01, 0.012);
      const dots: Pt[] = [];
      for (const d of [4.4, 4.52, 5.3, 5.46, 6.24, 6.35]) for (const y of [3.45, 3.58, 3.74, 3.87]) dots.push([d - 0.01, y - 0.01], [d + 0.01, y - 0.01], [d + 0.01, y + 0.01], [d - 0.01, y - 0.01], [d + 0.01, y + 0.01], [d - 0.01, y + 0.01]);
      laid(m, "gasket", b, dots, 0.015);
      for (const [d0, d1] of [[4.565, 5.26], [5.5, 6.197]] as Pt[]) {
        const q: Flat = { o: on(b, 0, 0, 0.011), u: b.u, v: b.v, n: b.n };
        louvre(m, q, d0, d1, y0 + 0.01, y1 - 0.005, "slatDark", 0.1);
      }
    } else louvre(m, b, 4.36, 6.39, y0, y1, l.id === "phaseV" ? "slatPale" : l.id === "via" ? "teal" : "slatDark", 0.056, l.id === "phaseV" ? "sash" : "");
    const frame = l.id === "phaseV" ? "sash" : l.id === "via" ? "seamDark" : "slatDark";
    for (const [d0, d1] of [[6.52, 7.19], [7.222, 7.9], [8.065, 9.035], [14.42, 15.34]] as Pt[]) louvre(m, b, d0, d1, y0, y1, "slatDark", 0.062, frame);
  });
  m.scope("radiators", () => { for (const [d0, d1] of [[15.51, 16.35], [16.39, 17.225], [17.37, 18.23], [18.27, 19.1]] as Pt[]) louvre(m, f, d0, d1, 1.563, 2.346, "slatDark", 0.06); });
  m.scope("fuel cutoff", () => {
    field(m, "recessDark", f, rounded(box(10.17, 10.52, 1.56, 1.85), 0.03, 2), 0.005);
    discOn(m, "warning", f, 10.34, 1.66, 0.055, 0.005, 0.03, 10);
    field(m, "sash", f, box(10.3, 10.42, 1.76, 1.79), 0.009);
  });
  m.scope("hatches", () => {
    lineOn(m, l.seam, f, box(13.17, 13.76, 1.555, 3.255), 0.009, 0.004, true);
    if (l.id === "phaseV") field(m, "yellow", f, box(13.22, 13.27, 2.55, 2.9), 0.005);
    lineOn(m, l.seam, f, box(5.43, 5.73, 1.57, 1.78), 0.008, 0.004, true);
    lineOn(m, l.seam, b, [[13.0, P42_CREASE + 0.01], [13.0, P42_EAVE - 0.01]], 0.008, 0.004);
    const tris: Pt[] = [];
    for (const d of [7.9, 9.3, 12.3, 13.95]) tris.push([d - 0.018, 1.36], [d + 0.018, 1.36], [d + 0.018, 1.396], [d - 0.018, 1.36], [d + 0.018, 1.396], [d - 0.018, 1.396]);
    laid(m, "gasket", f, tris, 0.005);
  });
  m.scope("rear door", () => {
    for (const d of [19.21, 20.09]) { field(m, "channel", f, box(d - 0.05, d + 0.05, 1.58, 2.97), 0.004); m.rod(l.rail, on(f, d, 1.64, 0.03), on(f, d, 2.91, 0.03), 0.019, 6); }
    lineOn(m, l.rail, f, [[19.35, 1.565], [19.35, 3.27], [19.95, 3.27], [19.95, 1.565]], 0.02, 0.005);
    plateOn(m, "gasket", f, rounded(box(19.43, 19.87, 2.67, 3.22), 0.07, 2), -0.01, 0.008);
    field(m, "doorPane", f, rounded(box(19.46, 19.84, 2.7, 3.19), 0.055, 2), 0.012);
    field(m, "gasket", f, box(19.47, 19.55, 2.5, 2.6), 0.005);
    if (l.id === "via") { field(m, "viaRed", f, rounded(box(19.54, 19.76, 2.2, 2.5), 0.07, 2), 0.005); field(m, "white", f, box(19.625, 19.675, 2.27, 2.43), 0.008); }
  });
  for (const i of [1, 2]) {
    const [d0, d1, a, t] = WELLS[i]!;
    m.scope("foothold", () => { well(m, "recessDark", s, d0, d1, a, t, 0.16); block(m, "treadPale", X(d1) + 0.01, X(d0) - 0.01, a + 0.004, a + 0.03, ...side(s, P42_W - 0.03, P42_W + 0.006)); });
  }
}

// --- the roof and the rear -------------------------------------------------------------------------

/** A raised hatch following the roof, `w` half wide. */
function hatch(m: MeshBuilder, mat: string, d0: number, d1: number, w: number, up: number): void {
  const zs = [-w, -0.7, -0.35, 0, 0.35, 0.7, w];
  const top = zs.map((z): Pt => [z, roofY(z) + up]), low: Pt[] = [[w, roofY(w) - 0.02 - up], [-w, roofY(w) - 0.02 - up]];
  const q: Pt[] = [...low, ...top];
  // counter-clockwise in (z, y): the foot from left to right, the top back
  const ring: Pt[] = [q[1]!, q[0]!, ...top.slice().reverse()];
  m.sweep(mat, "x", ring, X(d1), ring, X(d0));
}
function roof(m: MeshBuilder, l: P42Livery): void {
  m.scope("hatches", () => {
    for (const [d0, d1] of [[9.56, 11.28], [11.31, 12.97], [13.0, 15.38], [15.41, 16.5]] as Pt[]) hatch(m, l.roof, d0, d1, 0.98, 0.035);
    for (const d of [4.95, 7.2]) hatch(m, "seamDark", d, d + 0.025, 1.2, 0.006);
  });
  m.scope("radiator fan", () => {
    // the long guarded opening over the radiators
    hatch(m, "louvreDark", 16.66, 18.74, 0.95, 0.012);
    for (let i = 0; i <= 5; i++) hatch(m, "slatDark", 16.68 + i * 0.404, 16.71 + i * 0.404, 0.95, 0.03);
    for (const z of [-0.95, 0.95]) m.rod(l.roof, [X(18.76), roofY(z) + 0.02, z], [X(16.64), roofY(z) + 0.02, z], 0.03, 6);
    m.prism("louvreDark", ngon(18, 0.72, 0, X(17.7), 0), 4.2, 4.405);
    m.prism("slatDark", ngon(10, 0.2, 0, X(17.7), 0), 4.405, 4.42);
  });
  exhaust(m, X(13.6), 0, 4.34, 4.44, 0.95, 0.36);
  // the slot's open mouth inside its rim: where the smoke rises from
  m.scope("exhaust", () => block(m, "slatDark", X(13.6) - 0.4, X(13.6) + 0.4, 4.42, 4.446, -0.12, 0.12));
  m.scope("horns", () => {
    block(m, "roofGrey", X(9.3), X(8.95), roofY(0.3) - 0.05, roofY(0.3) + 0.035, 0.1, 0.62);
    for (const [z, e] of [[0.2, 1], [0.36, 1], [0.52, -1]] as Pt[]) horn(m, e, X(9.12), z, 4.435);
  });
  m.scope("aerials", () => {
    // the cab roof's low aerial boxes, domes and lamps
    for (const [d, z] of [[2.1, 0.62], [3.05, -0.12], [3.95, 0.66]] as Pt[]) {
      const y = roofY(Math.abs(z) + 0.1);
      const q: Pt[] = [[X(d + 0.25), y - 0.04], [X(d - 0.25), y - 0.04], [X(d - 0.14), y + 0.07], [X(d + 0.24), y + 0.07]];
      m.sweep("roofGrey", "z", q, z - 0.06, q, z + 0.06);
    }
    for (const [d, z, r] of [[1.95, 0.1, 0.05], [2.5, -0.35, 0.07], [3.0, 0.72, 0.09], [2.3, -0.75, 0.05]] as Array<[number, number, number]>) {
      const y = roofY(z), q = ngon(8, r, 0, X(d), z);
      m.prism("sash", ngon(8, r * 1.25, 0, X(d), z), y - 0.03, y + 0.02);
      m.loft("roofGrey", q, y + 0.02, ngon(8, r * 0.5, 0, X(d), z), y + 0.07);
      m.cap("roofGrey", ngon(8, r * 0.5, 0, X(d), z), y + 0.07);
    }
  });
}

function rear(m: MeshBuilder, l: P42Livery): void {
  const f = rearFlat();
  m.scope("gangway", () => {
    // the door left of the centre line as seen from behind, the grilles and the lamps over it
    plateOn(m, l.seam, f, box(-0.99, -0.23, 1.55, 3.35), -0.02, 0.012);
    field(m, "recessDark", f, box(-0.94, -0.28, 1.58, 3.3), 0.016);
    plateOn(m, "channel", f, box(-0.88, -0.34, 1.62, 3.26), 0, 0.03);
    plateOn(m, "gasket", f, rounded(box(-0.78, -0.44, 2.62, 3.14), 0.05, 2), 0.02, 0.036);
    field(m, "doorPane", f, rounded(box(-0.75, -0.47, 2.65, 3.11), 0.04, 2), 0.04);
    louvre(m, f, -1.05, -0.17, 3.42, 3.68, "slatDark", 0.06);
    louvre(m, f, -0.95, -0.25, 4.03, 4.15, "slatDark", 0.06);
    block(m, "treadPale", X(P42_REAR) - 0.12, X(P42_REAR), 1.5, 1.545, -1.02, -0.2);
  });
  m.scope("rear lamps", () => {
    plateOn(m, "recessDark", f, box(-0.86, -0.34, 3.73, 3.97), 0, 0.02);
    for (const z of [-0.72, -0.48]) { discOn(m, "bezel", f, z, 3.85, 0.1, 0.02, 0.035, 10); discOn(m, "ditch", f, z, 3.85, 0.078, 0.035, 0.042, 10); }
    for (const z of [0.66, -1.16]) { plateOn(m, "recessDark", f, box(z - 0.11, z + 0.11, 3.73, 3.95), 0, 0.02); discOn(m, "lampRed", f, z, 3.84, 0.075, 0.02, 0.05, 10); }
  });
  m.scope("sockets", () => {
    for (const z of [0.86, -1.2]) { field(m, "recessDark", f, rounded(box(z - 0.14, z + 0.14, 2.9, 3.33), 0.03, 2), 0.006); discOn(m, "plugDark", f, z, 3.16, 0.07, 0.006, 0.05, 8); discOn(m, "plugBlue", f, z, 3.0, 0.05, 0.006, 0.05, 8); }
    rearNumber(m, l, f);
    for (const [z0, z1] of [[-0.95, -0.35], [0.3, 0.9]] as Pt[]) field(m, "recessDark", f, box(z0, z1, 1.24, 1.5), 0.006);
    for (const [z, out] of [[0.42, 0.14], [0.58, 0.17], [0.74, 0.14], [-0.8, 0.14], [-0.52, 0.16]] as Pt[]) {
      const x = X(P42_REAR), pts: Vec3[] = [[x, 1.36, z], [x - out, 1.25, z * 0.98], [x - out - 0.03, 0.72, z * 0.94], [x - 0.02, 0.62, z * 0.9]];
      for (let i = 0; i + 1 < pts.length; i++) m.rod("hoseRubber", pts[i]!, pts[i + 1]!, 0.026, 5, i === 2);
    }
  });
  m.scope("grab irons", () => { for (const z of [-1.1, -0.12]) grab(m, l.rail, on(f, z, 1.7), on(f, z, 2.9), f.n, 0.06, 0.014); });
  m.scope("coupler", () => f40Coupler(m, -1, -X(P42_REAR) - 0.1, P42_LENGTH / 2));
  for (const s of [1, -1]) { block(m, "truckDark", X(20.3), X(20.22), 0.6, P42_FOOT, ...side(s, 1.1, 1.3)); m.rod("rodWhite", [X(P42_REAR) - 0.05, 1.08, s * 0.5], [X(P42_REAR) - 0.05, 1.08, s * 1.2], 0.014, 5); }
}

// --- the whole -----------------------------------------------------------------------------------------

function build(l: P42Livery): MeshBuilder {
  const m = new Builder({ ...CARBODY_PALETTE, ...PAL });
  m.scope("body", () => {
    let shell = sideOpenings(noseOpenings(p42Shell()));
    for (const k of paintLines(l)) shell = cutPaint(shell, k);
    drawShell(m, shell, (p, mid) => paintOf(l, p, mid));
  });
  m.scope("cab end", () => drawP42Nose(m, l));
  for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => { cabSide(m, l, s); flank(m, l, s); });
  m.scope("lettering", () => drawLettering(m, l));
  m.scope("roof", () => roof(m, l));
  m.scope("rear end", () => rear(m, l));
  m.scope("underframe", () => drawP42Under(m));
  return m;
}

export const P42_PARAMS: readonly ParamSpec[] = [
  { name: "livery", title: "Livery", default: "phaseV", values: Object.entries(P42_LIVERIES).map(([value, l]) => ({ value, title: l.title })) },
];
const pick = (params?: ParamValues): P42Livery => P42_LIVERIES[resolveParams(P42_PARAMS, params).livery!]!;

export function geP42dc(params?: ParamValues): MeshBuilder { return build(pick(params)); }

/** From afar, in under 100 triangles: the lower plate, the raked face, the long cheeks, the leaning band, every stripe, the cab's panes. */
export function geP42dcLod(params?: ParamValues): MeshBuilder {
  const l = pick(params), m = new Builder({ ...CARBODY_PALETTE, ...PAL, ...LOD_PALETTE });
  const face = (mat: string, pts: Vec3[], n: Vec3) => {
    const tris: Vec3[] = [];
    for (let i = 1; i + 1 < pts.length; i++) tris.push(pts[0]!, pts[i]!, pts[i + 1]!);
    m.facets(mat, tris, n);
  };
  const W = P42_W, band = W - 0.194, back = X(P42_REAR), K = X(P42_CHEEK), c = X(P42_CORNER.d), zn = P42_CORNER.z;
  const top = X(1.6), ridge = 4.37, [cheek, high, front] = l.farNose;
  m.scope("body", () => {
    for (const s of [1, -1]) {
      for (const [y0, y1, mat] of l.far) face(mat, [[K, y0, s * W], [back, y0, s * W], [back, y1, s * W], [K, y1, s * W]], [0, 0, s]);
      const n: Vec3 = [0.3, 0.1, s];
      // the nose's plates from the foot up: [centre line, corner, cheek's rear edge, paint of the face, of the cheek]
      let below: readonly [number, number, number] = [P42_FOOT, P42_FOOT, P42_FOOT];
      for (const [a, b, e, onFace, onCheek] of l.farStripes.concat([[2.2, 2.37, l.farRise, front, cheek]])) {
        face(onFace, [[X(0), below[0], 0], [c, below[1], s * zn], [c, b, s * zn], [X(0), a, 0]], [1, 0, 0]);
        face(onCheek, [[c, below[1], s * zn], [K, below[2], s * W], [K, e, s * W], [c, b, s * zn]], n);
        below = [a, b, e];
      }
      face(high, [[X(0), 2.2, 0], [c, 2.37, s * zn], [top, 4.1, s * 1.2], [top, ridge, 0]], [1, 0.7, 0]);
      face(high, [[c, 2.37, s * zn], [K, l.farRise, s * W], [K, P42_CREASE, s * W], [K, P42_EAVE, s * band], [top, 4.1, s * 1.2]], n);
      // the leaning band in the cab's paint, the sides' and, behind, the roof's
      let d = K;
      for (const [to, mat] of l.farBand) {
        const x = to > 20 ? back : X(to);
        face(mat, [[d, P42_CREASE, s * W], [x, P42_CREASE, s * W], [x, P42_EAVE, s * band], [d, P42_EAVE, s * band]], [0, 0.3, s]);
        d = x;
      }
      face(l.roof, [[top, 4.1, s * 1.2], [K, P42_EAVE, s * band], [back, P42_EAVE, s * band], [back, ridge, 0], [top, ridge, 0]], [0, 1, 0.1 * s]);
      // the tank between the trucks, flush with the side
      face(l.skirt, [[X(6.24), P42_FOOT, s * W], [X(7.28), 0.786, s * W], [X(13.52), 0.786, s * W], [X(14.53), P42_FOOT, s * W]], [0, 0, s]);
      // the cab's side pane and the windscreen's half, a little before their plates
      face(LOD_GLASS, [[X(1.79), 3.47, s * 1.505], [X(2.81), 3.47, s * 1.505], [X(2.81), 3.87, s * 1.39], [X(1.79), 3.87, s * 1.39]], [0, 0.3, s]);
      const pane = (y: number, z: number): Vec3 => [X(0.737 * (y - 2.2) + 0.166 * z) + 0.05, y, s * z];
      face(LOD_GLASS, [pane(3.42, 0.14), pane(3.42, 1.08), pane(3.83, 1.0), pane(3.83, 0.14)], [1, 0.7, 0]);
    }
    face(l.rearWall, [[back, P42_FOOT, -W], [back, P42_FOOT, W], [back, P42_CREASE, W], [back, P42_EAVE, band], [back, ridge, 0], [back, P42_EAVE, -band], [back, P42_CREASE, -W]], [-1, 0, 0]);
  });
  // the skirt with the front truck, the tank and the rear truck as open-topped boxes under the floor
  m.scope("running gear", () => {
    const under = (x0: number, x1: number, y: number, w: number) => {
      for (const s of [1, -1]) face("truckDark", [[x0, y, s * w], [x1, y, s * w], [x1, P42_FOOT, s * w], [x0, P42_FOOT, s * w]], [0, 0, s]);
      for (const [x, n] of [[x0, -1], [x1, 1]] as Array<[number, number]>) face("truckDark", [[x, y, -w], [x, y, w], [x, P42_FOOT, w], [x, P42_FOOT, -w]], [n, 0, 0]);
    };
    for (const d of P42_TRUCKS) under(X(d + 1.9), X(d - 1.9), 0.02, 1.1);
  });
  return m;
}
