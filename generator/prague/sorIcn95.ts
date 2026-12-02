// SOR ICN 9,5 (docs/models/prague-fleet.md): the 9.55 m low-entry midibus SOR Libchavy
// has built since 2023 (prototype 2022) on its ICN intercity body - low floor (360 mm)
// from the front door to the middle door, raised (800 mm) behind it over the engine;
// two doors on the right, the single-leaf front door (800 mm) ahead of the front axle
// and the double middle door (1,200 mm) between the axles. Prague (DPP) bought 20 in
// 2023 (2081-2100, replacing the SOR BN 8,5 midibuses) in the PID livery: light grey,
// red blocks round the wheels from the skirt to the glazing with red stripes on the
// cant panel over them, a dark rubbing strip through them at 1.0 m, the glazing in a
// black band; the face black from the windscreen down to a grey lip that sweeps up
// into the lamp pods at the corners, PID's red on the left half of the lower face
// under the lip; the tail's red on its left half.
//
// A refined world bus (worldBusKit.ts, `detail: true`) at SOR's published size (data
// sheet: 9.55 m long, 2.525 m wide, 3.12 m high over the air conditioning, 285/70 R
// 19.5 tyres). The data sheet gives a 4.30 m wheelbase; two near-orthographic side
// photographs (DPP 2087, DPMB 7531, assets/sor-icn95/) agree on 4.46 m between the
// hubs over a 9.55 m body, so the photos' axle positions are used (front overhang
// 2.42 m, rear 2.67 m). The side positions come from 1-D projective fits of the photos.
// The id is stored in the game's saved maps: never rename it.

import type { MeshBuilder } from "../meshBuilder.ts";
import { endLamp, endLettering, endSlab, sideSlab } from "../busKit.ts";
import { roofBox, type CityCtx } from "../cityBuses.ts";
import { block } from "../vehicleParts.ts";
import { worldBus, worldBusLod, type Band, type WorldBusSpec } from "../worldBusKit.ts";
import { lowFloor, g, type WorldBus } from "../worldBuses.ts";

/** PID light grey, PID red, the black of the glazing band and the face, PID's pictogram blue, the lip and lamp pods' lighter grey. */
const ICN_WHITE = "#dfe1e3";
const ICN_RED = "#e2141c";
const ICN_BLACK = "#1b1d21";
const ICN_BLUE = "#2f62b4";
const ICN_LIP = "#eef0f1";

const ICN_LENGTH = 9.55;
const ICN_WIDTH = 2.525;
/** The body's crown (the air conditioning stands to the published 3.12 m). */
const ICN_ROOF = 2.93;
const ICN_AC = 3.12;
/** The eave: the side stands nearly to the crown, the cant panel 0.22 m tall over the glazing. */
const ICN_EAVE = 2.86;
/** The glazing band's foot (the red blocks' top) and head (the cant panel over it to the eave). */
const ICN_SILL = 1.36;
const ICN_HEAD = 2.64;
/** The face: the black from the windscreen down to the lip, the lip, the windscreen's foot. */
const ICN_MASK = 1.12;
const ICN_LIP_FOOT = 0.92;
const ICN_SCREEN = 1.4;
/** The dark rubbing strip along both sides. */
const ICN_RUB: [number, number] = [0.985, 1.025];

/** The red blocks round the wheels on both sides (metres from the nose); each side's own ends are drawn in extras. */
const BLOCKS: Array<[number, number]> = [[1.5, 2.9], [5.4, 7.0]];
/** Where each side's blocks really end: the right's start earlier (1.25, 5.14), the left's run on (3.13, 7.21); each patch laps 5 cm onto the shared block. */
const RIGHT_EXTRA: Array<[number, number]> = [[1.25, 1.55], [5.14, 5.45]];
const LEFT_EXTRA: Array<[number, number]> = [[2.85, 3.13], [6.95, 7.21]];

function icnPaint(eave: number): Band[] {
  const out: Band[] = [];
  for (const [u0, u1] of BLOCKS) out.push([u0, u1, 0.2, ICN_SILL, "red"], [u0, u1, ICN_HEAD, eave + 0.005, "red"]);
  // the glazing band along the sides, behind the nose's rounded corners; its rear end
  // follows the last window's raked edge (from 9.03 m at the foot to 9.5 m at the head)
  out.push([0.32, 9.03, ICN_SILL, ICN_HEAD, "band"]);
  for (const [u0, u1, y0] of [[9.03, 9.15, 1.5], [9.15, 9.27, 1.72], [9.27, 9.37, 1.96], [9.37, 9.46, 2.22]] as const) out.push([u0, u1, y0, ICN_HEAD, "band"]);
  // the face: black from the lip up round the windscreen to the roof's edge
  out.push([-1, 0.3, ICN_MASK, eave + 0.05, "band"]);
  // the rubbing strip through the blocks and the grey
  out.push([0.3, ICN_LENGTH - 0.15, ICN_RUB[0], ICN_RUB[1], "rub"]);
  return out;
}

export function icn95Spec(): WorldBusSpec {
  const base = lowFloor({
    length: ICN_LENGTH, height: ICN_ROOF, width: ICN_WIDTH, rake: 0.18, wheelRadius: 0.447,
    axles: [{ at: 2.42 }, { at: 6.88, drive: true }],
    // the single-leaf front door ahead of the front axle, the double door between the axles
    doors: [[0.26, 1.25], [3.74, 5.13]],
    livery: { body: ICN_WHITE, red: ICN_RED, skirt: ICN_WHITE, band: ICN_BLACK, pod: "#eceeef", mask: ICN_BLACK, pict: ICN_BLUE, lip: ICN_LIP, lampPod: "#a9aeb4", rub: "#3a3d42", mesh: "#2c2f34", slat: "#b4b8bc", bumper: ICN_WHITE },
    // the air conditioning over the low-floor saloon's rear half
    roof: [[5.4, 8.0, 0.85, ICN_AC, "pod"]],
  });
  const eave = ICN_EAVE;
  return {
    ...base,
    eave,
    // the face's corners round back 0.42 m along the side and 0.26 m across
    front: { ...base.front, from: 1.0, chamfer: [0.42, 0.26] },
    rear: { ...base.rear, from: eave - 0.2, chamfer: [0.3, 0.16] },
    floor: 0.28,
    door: { ...base.door, top: ICN_HEAD - 0.02, panes: [[0.42, ICN_HEAD - 0.09]], leafWidth: 1.0 },
    pane: { glass: [ICN_SILL + 0.04, ICN_HEAD - 0.04], inset: 0.02, glassMat: "glassDark" },
    // the panes between the pillars of the left side (1.5, 3.05, 4.0, 5.25, 6.8, 8.35 m);
    // the right's front door and middle door cut theirs
    windows: [[0.32, 1.5], [1.5, 3.05], [3.05, 4.0], [4.0, 5.25], [5.25, 6.82], [6.82, 8.37], [8.37, 9.03]],
    pitch: 1.6,
    paint: icnPaint(eave),
    // the tall windscreen nearly as wide as the face, the display behind its top
    screen: { y0: ICN_SCREEN, y1: eave - 0.02, half: ICN_WIDTH / 2 - 0.1, sign: [eave - 0.24, eave - 0.05] },
    // the lamp clusters in the pods at the corners
    lamps: { kind: "corner", y0: 0.74, y1: 0.92, w: 0.44 },
    grille: undefined,
    // the rear window, the louvre band under it, the lamp columns up the corners from 0.9 m
    back: { window: [1.95, 2.66, ICN_WIDTH / 2 - 0.24], lamps: 0.9, grille: [1.56, 1.84] },
    // the rear plate high on the engine lid (DPP 2087: about 1 m up)
    finish: { badge: null, bumper: null, name: null, rearPlateOnLid: 1.0 },
    mirrors: "ear",
    detail: true,
    extras: icnExtras,
  };
}

/** The ICN's own fittings: the PID face and tail, each side's block ends, the louvres, a hatch. */
function icnExtras(c: CityCtx, s: WorldBusSpec): void {
  const hw = c.hw;
  c.d.fit("icn nose", c.nose, () => {
    const m = c.m();
    const f = c.frame;
    // the grey lip under the black: flat across the middle, sweeping up over the lamp pods
    const zl = hw - 0.55;
    endSlab(m, "lip", f, 1, -zl, zl, ICN_LIP_FOOT, ICN_MASK, 0.01);
    // the dark seam under the lip
    endSlab(m, "frame", f, 1, -(hw - 0.64), hw - 0.64, ICN_LIP_FOOT - 0.025, ICN_LIP_FOOT, 0.006);
    for (const sd of [-1, 1]) {
      // (slabs, which wrap round the plan's rounded corners; a shape must stay on the flat)
      const span = (a: number, b: number): [number, number] => (sd > 0 ? [a, b] : [-b, -a]);
      // over the pods the lip rises in two steps to the corner
      endSlab(m, "lip", f, 1, ...span(zl, hw - 0.3), ICN_LIP_FOOT + 0.06, ICN_MASK + 0.02, 0.01);
      endSlab(m, "lip", f, 1, ...span(hw - 0.3, hw - 0.03), ICN_LIP_FOOT + 0.12, ICN_MASK + 0.05, 0.01);
      // the lamp pod: a light housing round the cluster, stepping up to its outer end
      endSlab(m, "lampPod", f, 1, ...span(hw - 0.64, hw - 0.3), 0.64, ICN_LIP_FOOT + 0.06, 0.006);
      endSlab(m, "lampPod", f, 1, ...span(hw - 0.3, hw - 0.03), 0.69, ICN_LIP_FOOT + 0.12, 0.006);
      // the fog lamp low in the corner
      endLamp(m, "lampHead", f, 1, sd * (hw - 0.22), 0.4, 0.04, 0.012, "frame", 10);
    }
    // PID's red on the left half of the lower face, from the lip down to the foot
    endSlab(m, "red", f, 1, -hw + 0.4, 0.15, 0.3, ICN_LIP_FOOT - 0.005, 0.003);
    // the DPP emblem on the red, PID's name in red on the grey, SOR's badge by the red's edge
    endLamp(m, "body", f, 1, -0.33, 0.78, 0.065, 0.008, undefined, 12);
    endLettering(m, f, 1, 0.3, 0.58, 0.8, 0.1, 0.008, "red");
    endLamp(m, "chrome", f, 1, 0.12, 0.82, 0.035, 0.008, undefined, 10);
    // on the black under the windscreen: the fleet number (white) and PID's blue pictograms
    endLettering(m, f, 1, -0.6, -0.22, 1.2, 0.09, 0.01, "chrome");
    for (const z of [0.82, 0.68, 0.54]) endLamp(m, "pict", f, 1, z, 1.22, 0.05, 0.01, undefined, 10);
  });
  c.d.fit("icn tail", c.tail, () => {
    const m = c.m();
    const f = c.frame;
    // PID's red on the left half, from the foot to under the louvre band
    endSlab(m, "red", f, -1, -hw + 0.03, 0.0, 0.3, 1.45, 0.003);
    endLettering(m, f, -1, -0.95, -0.6, 1.28, 0.07, 0.008, "body");
    // the marker lamps at the roof's corners
    for (const sd of [-1, 1]) endLamp(m, "lampHead", f, -1, sd * (hw - 0.17), s.eave - 0.05, 0.035, 0.014, "frame", 8);
  });
  // each side's own block ends (the right's blocks start earlier, the left's run on)
  for (const [sd, extra] of [[1, RIGHT_EXTRA], [-1, LEFT_EXTRA]] as Array<[number, Array<[number, number]>]>) {
    for (const [u0, u1] of extra) {
      const [x0, x1] = [c.x(u1), c.x(u0)];
      c.d.fit("pid block ends", (x0 + x1) / 2, () => {
        const m = c.m();
        sideSlab(m, "red", c.frame, sd, x0, x1, 0.32, ICN_RUB[0], 0.003);
        sideSlab(m, "red", c.frame, sd, x0, x1, ICN_RUB[1], ICN_SILL, 0.003);
        sideSlab(m, "red", c.frame, sd, x0, x1, ICN_HEAD, s.eave - 0.005, 0.003);
      });
    }
  }
  // the engine's louvre low on the right behind the rear arch, a service flap ahead of it
  const [l0, l1] = [c.x(9.33), c.x(8.84)];
  c.d.fit("engine louvre", (l0 + l1) / 2, () => {
    const m = c.m();
    sideSlab(m, "slat", c.frame, 1, l0, l1, 0.45, 1.2, 0.006);
    for (let y = 0.5; y < 1.16; y += 0.05) sideSlab(m, "mesh", c.frame, 1, l0 + 0.03, l1 - 0.03, y, y + 0.022, 0.012);
    // the flap's seam
    for (const [a, b, y0, y1] of [[8.8, 8.52, 0.95, 0.965], [8.8, 8.52, 1.185, 1.2], [8.8, 8.785, 0.95, 1.2], [8.535, 8.52, 0.95, 1.2]] as const) sideSlab(m, "frame", c.frame, 1, c.x(a), c.x(b), y0, y1, 0.006);
  });
  // the left's cooling louvre over the rubbing strip, and the vents at the rear corner
  const [v0, v1] = [c.x(9.27), c.x(8.45)];
  c.d.fit("left louvre", (v0 + v1) / 2, () => {
    const m = c.m();
    sideSlab(m, "slat", c.frame, -1, v0, v1, 1.04, 1.16, 0.006);
    for (const y of [1.06, 1.1]) sideSlab(m, "mesh", c.frame, -1, v0 + 0.03, v1 - 0.03, y, y + 0.025, 0.016);
    for (const y of [1.6, 1.7, 1.8]) sideSlab(m, "frame", c.frame, -1, c.x(9.48), c.x(9.42), y, y + 0.06, 0.008);
  });
  // the model name on the cant panel behind the front door (both sides)
  const xn = c.x(0.9);
  c.d.fit("names", xn, () => {
    for (const sd of [-1, 1]) sideSlab(c.m(), "chrome", c.frame, sd, xn - 0.25, xn + 0.25, ICN_HEAD + 0.06, ICN_HEAD + 0.1, 0.012);
  });
  // a roof hatch ahead of the air conditioning
  const [h0, h1] = [c.x(4.3 + 0.34), c.x(4.3 - 0.34)];
  roofBox(c, "roof hatches", h0, h1, -0.4, 0.4, s.height + 0.035, "frame", s.height - 0.06);
  c.d.fit("roof hatches", (h0 + h1) / 2, () => block(c.m(), "pod", h0 + 0.04, h1 - 0.04, s.height + 0.03, s.height + 0.065, -0.36, 0.36));
}

export function sorIcn95(): MeshBuilder { return worldBus(icn95Spec()); }
export function sorIcn95Lod(): MeshBuilder { return worldBusLod(icn95Spec()); }

/** The design: 9.2 t empty, FPT NEF 6.7 of 184 kW, 100 km/h (SOR's data sheet). */
export const SOR_ICN95: WorldBus = {
  id: "veh-sor-icn95", title: "SOR ICN 9.5", spec: icn95Spec, build: sorIcn95, buildLod: sorIcn95Lod,
  game: g(9.2, 184, 100), references: "sor-icn95",
};
