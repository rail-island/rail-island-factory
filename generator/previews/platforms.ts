// The site previews of the rail platform types (docs/models/platform-types.md): one
// page per type, the platform laid along a gentle curve of track the way the game lays
// it - a one-rail platform with a side platform on each side of its track, or a two-rail
// platform's island between its two tracks. The strips are swept along the curve and the
// items turned to its heading, exactly as the game's platform renderer does.

import { resolveParams, type ParamSpec, type ParamValues } from "../design.ts";
import type { MeshBuilder } from "../meshBuilder.ts";
import * as platform from "../sets/platform.ts";
import type { StationBox } from "../sets/station.ts";
import { drawStationBox } from "./stations.ts";
import { Sketch, type V } from "./sketch.ts";

export const PLATFORM_PARAMS: ParamSpec[] = [
  { name: "rails", title: "Rails", default: "one", preview: true, values: [{ value: "one", title: "One rail" }, { value: "two", title: "Two rails" }] },
];

const LENGTH = 60;
const RADIUS = 140;
/** Points along a platform-long curve: near, and in the far level. */
const STEPS = 24, LOD_STEPS = 12;
const BALLAST: readonly [number, number, number] = [128, 120, 108];
const RAIL: readonly [number, number, number] = [70, 64, 58];

/** A point of the curve at arc length s, offset `lateral` to the right of travel, and its heading. */
function curve(s: number, lateral: number): { p: V; yaw: number } {
  const a = (s - LENGTH / 2) / RADIUS;
  const r = RADIUS - lateral;
  return { p: [Math.sin(a) * r, 0, RADIUS - Math.cos(a) * r], yaw: -a };
}

function path(lateral: number, s0 = 0, s1 = LENGTH, steps = STEPS): V[] {
  const n = Math.max(2, Math.ceil(((s1 - s0) / LENGTH) * steps));
  return Array.from({ length: n + 1 }, (_, i) => curve(s0 + ((s1 - s0) * i) / n, lateral).p);
}

function track(s: Sketch, lateral: number, steps: number): void {
  s.sweep(s.mat("ballast", BALLAST), path(lateral, -10, LENGTH + 10, steps), [[-2.5, 0], [2.5, 0], [2, 0.5], [-2, 0.5]]);
  for (const g of [-0.75, 0.75]) s.sweep(s.mat("rail", RAIL), path(lateral + g, -10, LENGTH + 10, steps), [[-0.1, 0.5], [0.1, 0.5], [0.1, 0.75], [-0.1, 0.75]]);
}

/**
 * An item as a box of the station vocabulary, standing at (s, y, u): x along the platform,
 * z across it. The game turns an item into the same box and has the station set mesh it.
 */
export function platformItemBox(it: platform.PlatformItem): StationBox {
  const at = { cx: it.s, cy: it.y, cz: it.u, color: it.color, material: "steel" as const };
  if (it.shape === "gable") return { ...at, sx: it.su, sy: it.sy, sz: it.ss, rotY: Math.PI / 2, profile: "gable" };
  if (it.shape === "dagger") return { ...at, sx: it.ss, sy: it.sy, sz: it.su, rotX: Math.PI, profile: "gable" };
  return { ...at, sx: it.ss, sy: it.sy, sz: it.su, rotX: it.roll ?? 0, rotZ: it.pitch ?? 0, ...(it.shape && it.shape !== "box" ? { shape: it.shape, sides: it.sides } : {}) };
}

/**
 * One platform's build drawn with its u axis mapped to a lateral offset `toLateral(u)`; on
 * a platform to the left of its track the frame is mirrored, and so is a tilt across it.
 * An item is a box of the station vocabulary, x along the platform and z across it, which
 * the station set meshes: the game draws an item's shapes and tilts the same way.
 */
function draw(s: Sketch, build: platform.PlatformBuild, toLateral: (u: number) => number, lod: boolean): void {
  const mirror = toLateral(1) < toLateral(0) ? -1 : 1;
  const steps = lod ? LOD_STEPS : STEPS;
  for (const st of build.strips) {
    if (lod && st.detail) continue;
    const a = toLateral(st.u0), b = toLateral(st.u1);
    const mid = (a + b) / 2, half = Math.abs(b - a) / 2;
    if (st.slope) {
      // an end ramp: a wedge whose top runs between y0 and y1 along it
      const pts = path(mid, st.s0, st.s1, steps);
      const tops = pts.map((_, i) => {
        const k = i / (pts.length - 1);
        return st.y0 + 0.05 + (st.y1 - st.y0 - 0.05) * (st.slope === 1 ? k : 1 - k);
      });
      s.wall(s.mat(st.material, st.color), pts, -half, half, pts.map(() => st.y0), tops);
      continue;
    }
    // a roof slope stands `rise` higher at u1, which is the -half side of a mirrored deck
    const left = mirror < 0 ? st.rise ?? 0 : 0, right = mirror < 0 ? 0 : st.rise ?? 0;
    s.sweep(s.mat(st.material, st.color), path(mid, st.s0, st.s1, steps), [[-half, st.y0 + left], [half, st.y0 + right], [half, st.y1 + right], [-half, st.y1 + left]]);
  }
  for (const it of build.items) {
    if (lod && it.detail) continue;
    const { p, yaw } = curve(it.s, toLateral(it.u));
    const mat = s.mat(it.material, it.color);
    const b = platformItemBox(it);
    drawStationBox(s, { ...b, cx: p[0], cz: p[2], rotX: (b.rotX ?? 0) * mirror, rotY: (b.rotY ?? 0) + yaw }, mat);
  }
}

function platformSketch(values: ParamValues | undefined, type: string, lod: boolean): Sketch {
  const s = new Sketch(), steps = lod ? LOD_STEPS : STEPS;
  const meta = platform.TYPE_META[platform.resolveType(type)]!;
  if (resolveParams(PLATFORM_PARAMS, values).rails === "two") {
    const half = meta.railDistance / 2;
    track(s, -half, steps);
    track(s, half, steps);
    draw(s, platform.furnish(type, "island", LENGTH, meta.islandWidth), (u) => u, lod);
  } else {
    track(s, 0, steps);
    const build = platform.furnish(type, "side", LENGTH, meta.sideWidth);
    draw(s, build, (u) => meta.edgeOffset + u, lod);
    draw(s, build, (u) => -(meta.edgeOffset + u), lod);
  }
  return s;
}

export function platformPreview(values: ParamValues | undefined, type: string): MeshBuilder { return platformSketch(values, type, false).build("platform"); }
export function platformPreviewLod(values: ParamValues | undefined, type: string): MeshBuilder { return platformSketch(values, type, true).build("platform"); }
