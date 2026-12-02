// Solaris Urbino 10.5 and Urbino 8.9 LE (docs/models/prague-fleet.md): Prague's (DPP)
// Solaris midibuses, two refined world buses (worldBusKit.ts, `detail: true`) behind one
// parameter, `variant`:
//
// - `urbino105` (default) and `urbino105pid`: the 4th-generation Urbino 10,5, 10.55 m
//   long, 2.55 m wide, wheelbase 4.45 m, overhangs 2.70 / 3.40 m (cs.wikipedia infobox),
//   low floor, three double doors on the right (ahead of the front axle, ahead of the rear
//   axle and behind it). DPP took 20 in 2020 in its red, white and black livery
//   (`urbino105`: 2301-2320) and 20 more from September 2021 in the PID livery
//   (`urbino105pid`: light grey, red blocks; 2321-2340).
// - `urbino89le`: the 3rd-generation Urbino (Alpino) 8,9 LE, 8.95 m long, 2.40 m wide,
//   wheelbase 4.07 m, overhangs 2.08 / 2.80 m, low entry, two doors ahead of the front axle
//   and between the axles, on 17.5" wheels; 40 at DPP 2012-2015 (2031-2070), in DPP's
//   red and white with the dark glazing band.
//
// Both faces measured on head-on photographs (assets/solaris-urbino-10/): the light lower
// face's top edge is lower on the door side (the windscreen reaches deeper there for the
// kerb), the face above it black - the windscreen, its frame and the display's cap. The id
// is stored in the game's saved maps: never rename it, nor a parameter value.

import type { MeshBuilder } from "../meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "../design.ts";
import { endBar, endLamp, endLettering, endSlab, sideSlab } from "../busKit.ts";
import { roofBox, type CityCtx } from "../cityBuses.ts";
import { block } from "../vehicleParts.ts";
import { worldBus, worldBusLod, type Band, type WorldBusSpec } from "../worldBusKit.ts";
import { g, lowFloor, type WorldBus } from "../worldBuses.ts";

export const URBINO10_PARAMS: readonly ParamSpec[] = [
  {
    name: "variant", title: "Variant", default: "urbino105",
    values: [
      { value: "urbino105", title: "Urbino 10.5" },
      { value: "urbino105pid", title: "Urbino 10.5 PID" },
      { value: "urbino89le", title: "Urbino 8.9 LE" },
    ],
  },
];

/** DPP white, DPP red, the black of the glazing band and the face; PID's light grey and red; the pictograms' blue. */
const U10_WHITE = "#f2f3f1";
const U10_RED = "#d2232a";
const U10_BLACK = "#16181b";
const U10_PID_GREY = "#dfe1e3";
const U10_PID_RED = "#e2141c";
const U10_BLUE = "#2f62b4";

/** A variant's measured layout, metres from the nose and above the road. */
interface Urbino10Layout {
  length: number;
  width: number;
  /** The body's crown, and the roof's top over the shroud or the air conditioning. */
  height: number;
  roofTop: number;
  axles: WorldBusSpec["axles"];
  wheelRadius: number;
  doors: Array<[number, number]>;
  /** The red skirt's top along the sides, the face's red bumper's top. */
  skirt: number;
  bumper: number;
  /** The glazing band's foot (the light belt under it) and the panes' head. */
  sill: number;
  head: number;
  /** The light lower face's top: at the door side (+z), at the driver's side (-z), and the curve between (1 straight). */
  faceRight: number;
  faceLeft: number;
  faceCurve: number;
  /** The windscreen's head and the display behind it. */
  screenTop: number;
  sign: [number, number];
  /** The plan's corners: metres back along the side and across. */
  chamfer: [number, number];
  rake: number;
  /** The head lamp clusters' foot. */
  lamps0: number;
}

const URBINO105: Urbino10Layout = {
  // 2.70 + 4.45 + 3.40 m (cs.wikipedia); the doors from a projective fit of the right side
  // of an Urbino IV 10,5 (Goetzis) over the published axles
  length: 10.55, width: 2.55, height: 2.9, roofTop: 3.04, wheelRadius: 0.48,
  axles: [{ at: 2.7 }, { at: 7.15, drive: true }],
  doors: [[0.36, 1.71], [4.82, 6.26], [8.26, 9.65]],
  // the side of 2314 (225 px/m at the panel behind the front wheel): red to 0.8 m, white to 1.22 m
  skirt: 0.8, bumper: 0.6, sill: 1.22, head: 2.6,
  // the head-on photographs of 2308 and 2326 (about 300-325 px/m): the white's top 0.9 m at
  // the door side, 1.12 m at the driver's; the screen to 2.55 m, the display 2.6-2.86 m
  faceRight: 0.9, faceLeft: 1.12, faceCurve: 1,
  screenTop: 2.55, sign: [2.6, 2.84],
  chamfer: [0.5, 0.28], rake: 0.1, lamps0: 0.54,
};

const URBINO89: Urbino10Layout = {
  // 2.08 + 4.07 + 2.80 m (cs.wikipedia); the doors from a projective fit of the side of 2035
  length: 8.95, width: 2.4, height: 2.85, roofTop: 3.05, wheelRadius: 0.4,
  axles: [{ at: 2.08 }, { at: 6.15, drive: true }],
  doors: [[0.12, 1.18], [3.5, 4.9]],
  // the sides of 2035 and 2048 (about 116 px/m): red to 0.8 m, white to the glazing at 1.35 m
  skirt: 0.8, bumper: 0.58, sill: 1.35, head: 2.5,
  // the head-on photograph of 2044 (300 px/m): white to 1.03 m at the door side curving up
  // to 1.27 m on the driver's half; the screen to 2.42 m, the display 2.48-2.8 m
  faceRight: 1.03, faceLeft: 1.27, faceCurve: 2,
  screenTop: 2.42, sign: [2.48, 2.76],
  chamfer: [0.42, 0.24], rake: 0.14, lamps0: 0.64,
};

/** The light lower face's top at z (+z the door side). */
function faceTop(l: Urbino10Layout, z: number): number {
  const t = Math.min(1, Math.max(0, (l.width / 2 - z) / l.width)); // 0 at the door side, 1 at the driver's
  return l.faceLeft - (l.faceLeft - l.faceRight) * (1 - t) ** l.faceCurve;
}

/** The Urbino IV's tail: black above the light lower panel (2302's tail). */
const URBINO105_TAIL = 1.58;

/** PID's red blocks round the wheels on the 10.5 (approx.: the 2021 batch's sides are not photographed). */
const PID_BLOCKS: Array<[number, number]> = [[1.75, 3.6], [6.3, 8.2]];

function urbino10Paint(l: Urbino10Layout, pid: boolean): Band[] {
  const L = l.length;
  const out: Band[] = [];
  if (pid) {
    for (const [u0, u1] of PID_BLOCKS) out.push([u0, u1, 0.2, l.sill - 0.02, "red"], [u0 + 0.1, u1 + 0.1, l.height - 0.23, l.height - 0.12, "red"]);
  } else {
    // the red skirt along the sides, the red bumpers of the face and the tail
    out.push([0.3, L - 0.2, 0.2, l.skirt, "skirt"], [-1, 0.3, 0.2, l.bumper, "skirt"], [L - 0.2, L + 1, 0.2, l.bumper + 0.04, "skirt"]);
  }
  // the glazing band along the sides, behind the nose's rounded corners (the face has its own)
  out.push([l.chamfer[0], L - 0.3, l.sill, l.head + 0.06, "band"]);
  // the Urbino IV's black upper tail over the light lower panel
  if (l === URBINO105) out.push([L - 0.25, L + 1, URBINO105_TAIL, l.height + 0.2, "band"]);
  // the face black from under the light face's lowest point to the roof (extras paint the light face over it)
  // (the flat face from its lowest point, the rounded corners only above the light face's highest:
  // the side's corner ahead of the front door stays light, as on 2314 and 2048)
  out.push([-1, 0.12, l.faceRight - 0.04, l.height + 0.2, "band"], [0.12, l.chamfer[0], l.faceLeft, l.height + 0.2, "band"]);
  return out;
}

export function urbino10Spec(p?: ParamValues): WorldBusSpec {
  const v = resolveParams(URBINO10_PARAMS, p);
  const le = v.variant === "urbino89le";
  const pid = v.variant === "urbino105pid";
  const l = le ? URBINO89 : URBINO105;
  const hw = l.width / 2;
  const base = lowFloor({
    length: l.length, width: l.width, height: l.height, axles: l.axles, doors: l.doors,
    wheelRadius: l.wheelRadius, rake: l.rake,
    livery: pid
      ? { body: U10_PID_GREY, red: U10_PID_RED, skirt: U10_PID_GREY, band: U10_BLACK, pod: U10_PID_GREY, pict: U10_BLUE, slat: "#3a3d42", bumper: U10_PID_GREY }
      : { body: U10_WHITE, red: U10_RED, skirt: U10_RED, band: U10_BLACK, pod: U10_WHITE, pict: U10_BLUE, slat: "#3a3d42", lip: "#b9bdc2", bumper: U10_RED },
    roof: le
      // the air conditioning over the front half (2.94-4.78 m on the side of 2035), the engine's cooling over the tail
      ? [[2.95, 4.75, 0.85, l.roofTop, "pod"], [7.7, 8.6, 0.7, 2.97, "pod"]]
      // the Urbino IV's roof shroud over the whole saloon
      : [[1.25, 10.1, 1.08, l.roofTop, "pod"]],
  });
  const eave = base.eave;
  return {
    ...base,
    front: { ...base.front, chamfer: l.chamfer },
    rear: { ...base.rear, chamfer: [0.3, 0.16] },
    floor: le ? 0.3 : 0.27,
    pane: { glass: [l.sill + 0.04, l.head], inset: 0.02, glassMat: "glassDark" },
    windows: le ? [[0.5, l.length - 0.35]] : [[0.55, l.length - 0.3]],
    pitch: le ? 1.25 : 1.4,
    door: { ...base.door, top: Math.min(eave - 0.1, l.head + 0.02), panes: [[0.42, l.head - 0.06]] },
    paint: urbino10Paint(l, pid),
    // the windscreen from the driver's side's foot (the door side's deeper part is drawn in extras)
    screen: { y0: l.faceLeft + 0.06, y1: l.screenTop, half: hw - 0.1, sign: l.sign },
    lamps: le ? { kind: "corner", y0: l.lamps0, y1: 0.78, w: 0.6 } : { kind: "corner", y0: l.lamps0, y1: 0.68, w: 0.48 },
    grille: undefined,
    back: le
      ? { window: [1.72, eave - 0.1, hw - 0.14], lamps: 0.62, rowLamps: true }
      : { window: [1.72, eave - 0.14, hw - 0.3], lamps: 0.62, rowLamps: true },
    finish: { badge: { y: le ? 0.84 : 0.8, r: le ? 0.065 : 0.085 }, bumper: null, name: le ? { y: 1.5, half: 0.3 } : null },
    mirrors: "ear",
    detail: true,
    extras: (c, s) => urbino10Extras(c, s, l, le, pid),
  };
}

/** The Urbino's own fittings: the light face and the deep windscreen, the face's markings, the tail, the sides, the roof. */
function urbino10Extras(c: CityCtx, s: WorldBusSpec, l: Urbino10Layout, le: boolean, pid: boolean): void {
  const hw = c.hw;
  const eave = s.eave;
  const sc = s.screen;
  c.d.fit("urbino nose", c.nose, () => {
    const m = c.m();
    const f = c.frame;
    // the light lower face over the black: strips stepping up from the door side to the driver's
    const n = 16;
    const zs = Array.from({ length: n + 1 }, (_, i) => -hw + 0.02 + (i * (l.width - 0.04)) / n);
    for (let i = 0; i < n; i++) {
      const zm = (zs[i]! + zs[i + 1]!) / 2;
      endSlab(m, "body", f, 1, zs[i]!, zs[i + 1]!, l.faceRight - 0.06, faceTop(l, zm), 0.004);
      // the windscreen's deeper part on the door side, under the kit's glass
      const foot = faceTop(l, zm) + 0.06;
      const [g0, g1] = [Math.max(zs[i]!, -sc.half), Math.min(zs[i + 1]!, sc.half)];
      if (g1 > g0 && foot < sc.y0 - 0.07) endSlab(m, "glass", f, 1, g0, g1, foot, sc.y0, 0.02);
    }
    if (le) {
      // the 8.9 LE: the chrome strip with the maker's name over the red bumper, the panel seams,
      // a third lens in each cluster
      endSlab(m, "lip", f, 1, -0.5, 0.5, l.bumper, l.bumper + 0.1, 0.008);
      endLettering(m, f, 1, -0.22, 0.22, l.bumper + 0.03, 0.045, 0.014, "frame");
      for (const sd of [-1, 1]) {
        endBar(m, "frame", f, 1, [sd * 0.58, l.bumper + 0.12], [sd * 0.58, faceTop(l, sd * 0.58) - 0.02], 0.01, 0.008);
        endLamp(m, "lampHead", f, 1, sd * 0.86, 0.71, 0.045, 0.03, "chrome", 10);
      }
      // the DPP emblem high in the middle, the fleet number on the driver's side, the pictograms on the door side
      endLamp(m, "red", f, 1, 0, 1.08, 0.06, 0.012, undefined, 12);
      endLamp(m, "body", f, 1, 0, 1.08, 0.04, 0.016, undefined, 12);
      endLettering(m, f, 1, -1.0, -0.72, 1.02, 0.08, 0.012, "frame");
      for (const z of [0.8, 0.66]) endSlab(m, "pict", f, 1, z - 0.055, z + 0.055, 0.9, 1.0, 0.012);
    } else {
      // the 10.5: the dark lamp pods run on down into the red bumper at the corners, their lower
      // part leaning in (2308, 2326): three slats in it and the fog lamp, red under and outside it
      for (const sd of [-1, 1]) {
        const cols = 4;
        for (let i = 0; i < cols; i++) {
          // from the cluster's inner end (0.56 m in) to 0.12 m from the corner; the foot rises outward
          const a = hw - 0.56 + (i * 0.44) / cols;
          const b = hw - 0.56 + ((i + 1) * 0.44) / cols;
          const foot = 0.4 + 0.05 * (i / (cols - 1));
          endSlab(m, "frame", f, 1, sd > 0 ? a : -b, sd > 0 ? b : -a, foot, l.lamps0 - 0.02, 0.006);
        }
        for (const k of [0, 1, 2]) endBar(m, "slat", f, 1, [sd * (hw - 0.52 + k * 0.06), 0.43], [sd * (hw - 0.44 + k * 0.06), l.lamps0 - 0.05], 0.016, 0.012);
        endLamp(m, "lampHead", f, 1, sd * (hw - 0.22), 0.47, 0.035, 0.014, undefined, 10);
      }
      if (pid) {
        // PID's red block on the driver's half, from the bumper's lower part to the light face's top
        const zr0 = -hw + 0.22;
        const zr1 = -0.08;
        const k = 5;
        for (let i = 0; i < k; i++) {
          const a = zr0 + ((zr1 - zr0) * i) / k;
          const b = zr0 + ((zr1 - zr0) * (i + 1)) / k;
          endSlab(m, "red", f, 1, a, b, 0.44, faceTop(l, (a + b) / 2), 0.003);
        }
        // the fleet number and the DPP emblem in white on the red, "pid" in red and the pictograms on the grey
        endLettering(m, f, 1, -0.95, -0.58, 0.8, 0.08, 0.014, "body");
        endLamp(m, "body", f, 1, -0.4, 0.84, 0.05, 0.014, undefined, 12);
        endLettering(m, f, 1, 0.66, 0.96, 0.74, 0.08, 0.012, "red");
        for (const z of [0.52, 0.38, 0.24]) endLamp(m, "pict", f, 1, z, 0.78, 0.05, 0.012, undefined, 10);
      } else {
        // the fleet number on the driver's side, the pictograms on the door side, the DPP emblem under the badge
        endLettering(m, f, 1, -1.0, -0.72, 0.8, 0.08, 0.012, "frame");
        for (const z of [0.92, 0.77, 0.62]) endLamp(m, "pict", f, 1, z, 0.75, 0.05, 0.012, undefined, 10);
        endLamp(m, "red", f, 1, 0, 0.66, 0.035, 0.012, undefined, 10);
      }
    }
  });
  c.d.fit("urbino tail", c.tail, () => {
    const m = c.m();
    const f = c.frame;
    // the lamps in a row low on each corner: tail, brake, indicator, reversing on a dark strip
    const yl = l.bumper + 0.06;
    for (const sd of [-1, 1]) {
      const z0 = sd * (hw - 0.06);
      endSlab(m, "frame", f, -1, Math.min(z0, sd * (hw - 0.6)), Math.max(z0, sd * (hw - 0.6)), yl - 0.06, yl + 0.06, 0.008);
      const mats = ["lampRed", "lampRed", "lampAmber", "lampHead"];
      for (let i = 0; i < 4; i++) endLamp(m, mats[i]!, f, -1, sd * (hw - 0.13 - i * 0.12), yl, 0.038, 0.02, undefined, 10);
      // the red marker lamps high on the corners
      endLamp(m, "lampRed", f, -1, sd * (hw - 0.18), eave - 0.1, 0.035, 0.014, "frame", 8);
    }
    const py = Math.max(s.floor + 0.12, 0.38);
    if (le) {
      // the louvred engine flap on the right of the lower panel, the name under the window
      endSlab(m, "frame", f, -1, 0.2, hw - 0.18, 0.92, 1.5, 0.008);
      for (let y = 0.96; y < 1.44; y += 0.07) endSlab(m, "slat", f, -1, 0.24, hw - 0.22, y, y + 0.035, 0.016);
    } else {
      // the Urbino IV: the model name under the rear window (the kit draws the route number in it)
      endLettering(m, f, -1, 0.3, 0.72, 1.66, 0.05, 0.026, "chrome");
    }
    // the fleet number low on the left
    endLettering(m, f, -1, -0.95, -0.7, py + 0.32, 0.07, 0.01, "frame");
  });
  // the sides: the model name and the DPP emblem behind the front axle, the fleet number at the front
  const un = l.axles[0]!.at + 0.95;
  const xn = c.x(un);
  c.d.fit("names", xn, () => {
    const m = c.m();
    for (const sd of [-1, 1]) {
      sideSlab(m, "chrome", c.frame, sd, xn - 0.3, xn + 0.3, l.sill + 0.12, l.sill + 0.16, 0.026);
      if (!pid) sideSlab(m, "red", c.frame, sd, xn - 0.05, xn + 0.05, (l.skirt + l.sill) / 2 - 0.05, (l.skirt + l.sill) / 2 + 0.05, 0.008);
    }
  });
  // the engine bay's louvre: the 8.9 LE's low on the right behind the rear axle, the 10.5's in the last bay on the left
  if (le) {
    const [x0, x1] = [c.x(8.49), c.x(7.78)];
    c.d.fit("engine louvre", (x0 + x1) / 2, () => {
      const m = c.m();
      sideSlab(m, "frame", c.frame, 1, x0, x1, 0.55, 1.1, 0.008);
      for (let y = 0.59; y < 1.05; y += 0.07) for (const [a, b] of [[x0 + 0.04, (x0 + x1) / 2 - 0.02], [(x0 + x1) / 2 + 0.02, x1 - 0.04]]) sideSlab(m, "slat", c.frame, 1, a!, b!, y, y + 0.035, 0.016);
    });
  } else {
    const [x0, x1] = [c.x(10.3), c.x(9.75)];
    c.d.fit("engine louvre", (x0 + x1) / 2, () => {
      const m = c.m();
      sideSlab(m, "frame", c.frame, -1, x0, x1, l.sill + 0.1, l.head - 0.1, 0.03);
      for (let y = l.sill + 0.16; y < l.head - 0.18; y += 0.07) sideSlab(m, "slat", c.frame, -1, x0 + 0.04, x1 - 0.04, y, y + 0.035, 0.04);
    });
  }
  // roof hatches
  const hatches = le ? [6.0] : [];
  for (const u of hatches) {
    const [x0, x1] = [c.x(u + 0.36), c.x(u - 0.36)];
    roofBox(c, "roof hatches", x0, x1, -0.42, 0.42, s.height + 0.035, "frame", s.height - 0.06);
    c.d.fit("roof hatches", (x0 + x1) / 2, () => block(c.m(), "pod", x0 + 0.04, x1 - 0.04, s.height + 0.03, s.height + 0.065, -0.38, 0.38));
  }
}

export function solarisUrbino10(p?: ParamValues): MeshBuilder { return worldBus(urbino10Spec(p)); }
export function solarisUrbino10Lod(p?: ParamValues): MeshBuilder { return worldBusLod(urbino10Spec(p)); }

export const SOLARIS_URBINO_10: WorldBus = {
  id: "veh-solaris-urbino-10", title: "Solaris Urbino 10.5", spec: urbino10Spec, build: solarisUrbino10, buildLod: solarisUrbino10Lod,
  params: URBINO10_PARAMS,
  // the 10,5: 10.63 t, Cummins B6.7 up to 220 kW (cs.wikipedia); the 8.9 LE 8.1-10.4 t, about 160 kW (approx.)
  game: g(10.6, 220, 80, [{ params: { variant: "urbino89le" }, weight: 9.0, power: 160 }]),
  references: "solaris-urbino-10",
};
