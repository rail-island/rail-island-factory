// The site previews of the metro station types (docs/models/metro-stations.md): one page
// per type, a straight station cut open towards the viewer - its near wall and half its
// ceiling left out, as a tunnel hides the rest - the whole hall for the view from its
// platform, or its entrance on the street. The game draws the same strips and items along
// the tunnel's own line.

import { resolveParams, type ParamSpec, type ParamValues } from "../design.ts";
import type { MeshBuilder } from "../meshBuilder.ts";
import { setPassenger } from "../passengerHints.ts";
import * as metro from "../sets/metroStation.ts";
import { platformItemBox } from "./platforms.ts";
import type { StationBox } from "../sets/station.ts";
import { drawStationBox } from "./stations.ts";
import { Sketch, type V } from "./sketch.ts";

const LENGTH = 60;
const BALLAST: readonly [number, number, number] = [84, 82, 80];
const RAIL: readonly [number, number, number] = [120, 116, 110];
const PAVEMENT: readonly [number, number, number] = [150, 148, 144];

/** The hall as the game bores it: wall to wall round the platforms, 11.7 to the ceiling. */
export function metroSite(type: string, rails: string, length: number): metro.MetroHallSite {
  const m = metro.TYPE_META[metro.resolveType(type)]!;
  if (rails === "two") {
    const t = m.railDistance / 2;
    return { length, halfWidth: t + 4, ceiling: metro.HALL_CEILING, tracks: [-t, t], platforms: [[-m.islandWidth / 2, m.islandWidth / 2]] };
  }
  const far = m.edgeOffset + m.sideWidth;
  return { length, halfWidth: far, ceiling: metro.HALL_CEILING, tracks: [0], platforms: [[-far, -m.edgeOffset], [m.edgeOffset, far]] };
}

export function metroStationParams(type: string): ParamSpec[] {
  return [
    ...(metro.TYPE_PARAMS[type] ?? []).map((p) => ({ name: p.name, title: p.title, default: p.default, values: p.values.map((v) => ({ value: v.value, title: v.title })) })),
    { name: "rails", title: "Rails", default: "two", preview: true, values: [{ value: "one", title: "One rail" }, { value: "two", title: "Two rails" }] },
    { name: "view", title: "View", default: "cutaway", preview: true, values: [{ value: "cutaway", title: "Cut open" }, { value: "whole", title: "Whole hall" }, { value: "entrance", title: "Entrance" }] },
  ];
}

type Build = { strips: readonly metro.MetroStrip[]; items: readonly metro.MetroItem[] };

/** A build drawn with s along x and u along z, `flip` mirrored across. */
function draw(s: Sketch, build: Build, toZ: (u: number) => number, lod: boolean): void {
  const mirror = toZ(1) < toZ(0) ? -1 : 1;
  const x = (at: number): number => at - LENGTH / 2;
  const mat = (kind: string, color: metro.Rgb): string => s.mat(kind === "light" ? "lamp" : kind === "metal" ? "steel" : kind, color);
  for (const st of build.strips) {
    if (lod && st.detail) continue;
    const a = toZ(st.u0), b = toZ(st.u1), mid = (a + b) / 2, half = Math.abs(b - a) / 2;
    const ends: V[] = [[x(st.s0), 0, mid], [x(st.s1), 0, mid]];
    if (st.slope) {
      const tops = st.slope === 1 ? [st.y0 + 0.05, st.y1] : [st.y1, st.y0 + 0.05];
      s.wall(mat(st.material, st.color), ends, -half, half, [st.y0, st.y0], tops);
      continue;
    }
    const left = mirror < 0 ? st.rise ?? 0 : 0, right = mirror < 0 ? 0 : st.rise ?? 0;
    s.sweep(mat(st.material, st.color), ends, [[-half, st.y0 + left], [half, st.y0 + right], [half, st.y1 + right], [-half, st.y1 + left]]);
  }
  for (const it of build.items) {
    if (lod && it.detail) continue;
    const b = platformItemBox(it as Parameters<typeof platformItemBox>[0]);
    drawStationBox(s, { ...b, cx: x(it.s), cz: toZ(it.u), rotX: (b.rotX ?? 0) * mirror }, mat(it.material, it.color));
  }
}

/** What is left of a hall cut open towards +u: no near wall, no ceiling over the near half. */
function cutOpen(build: metro.MetroBuild<metro.MetroHallMaterial>, w: number): Build {
  const near = w - 1.4, high = 8.6;
  return {
    strips: build.strips.flatMap((st) => {
      if (st.u0 >= near) return [];
      if (st.y0 < high || st.u1 <= 0) return [st];
      if (st.u0 >= 0 || st.rise) return [];
      return [{ ...st, u1: 0 }];
    }),
    items: build.items.flatMap((it) => {
      if (it.u >= near) return [];
      const a = it.u - it.su / 2;
      if (it.y < high || it.u + it.su / 2 <= 0.01) return [it];
      if (it.u > 0.01) return [];
      return it.shape || it.label ? [it] : [{ ...it, u: a / 2, su: -a }];
    }),
  };
}

function metroSketch(values: ParamValues | undefined, type: string, lod: boolean): { s: Sketch; site: metro.MetroHallSite; view: string } {
  const s = new Sketch();
  const p = resolveParams(metroStationParams(type), values);
  const rails = String(p.rails), view = String(p.view);
  const params = Object.fromEntries(Object.entries(p).map(([k, v]) => [k, String(v)]));
  const site = metroSite(type, rails, LENGTH);
  if (view === "entrance") {
    s.box(s.mat("platform", PAVEMENT), { cx: 0, cy: -0.6, cz: 0, sx: 12, sy: 1.2, sz: 16 });
    for (const b of metro.entrance(type, metro.ENTRANCE.full, params)) drawStationBox(s, b as StationBox);
    return { s, site, view };
  }
  for (const t of site.tracks) {
    s.box(s.mat("ballast", BALLAST), { cx: 0, cy: 0.25, cz: t, sx: LENGTH, sy: 0.5, sz: 5 });
    for (const g of [-0.75, 0.75]) s.box(s.mat("rail", RAIL), { cx: 0, cy: 0.62, cz: t + g, sx: LENGTH, sy: 0.25, sz: 0.2 });
  }
  s.box(s.mat("platform", BALLAST), { cx: 0, cy: -0.3, cz: 0, sx: LENGTH, sy: 0.6, sz: 2 * site.halfWidth });
  const m = metro.TYPE_META[metro.resolveType(type)]!;
  if (rails === "two") draw(s, metro.furnish(type, "island", LENGTH, m.islandWidth, params), (u) => u, lod);
  else {
    const side = metro.furnish(type, "side", LENGTH, m.sideWidth, params);
    for (const k of [-1, 1]) draw(s, side, (u) => k * (m.edgeOffset + u), lod);
  }
  const hall = metro.hall(type, site, params);
  draw(s, view === "whole" ? hall : cutOpen(hall, site.halfWidth), (u) => u, lod);
  return { s, site, view };
}

/** The passenger's view stands on a platform of the hall, its trains on the tracks. */
function withPassenger(m: MeshBuilder, site: metro.MetroHallSite, view: string): MeshBuilder {
  // the viewer's tracks run along z; this hall's along x, so it gets the eye height alone
  if (view !== "entrance" && site.platforms.length) setPassenger(m, { eye: 2.55, tracks: [] });
  return m;
}

export function metroStationPreview(values: ParamValues | undefined, type: string): MeshBuilder {
  const { s, site, view } = metroSketch(values, type, false);
  return withPassenger(s.build("metro"), site, view);
}
export function metroStationPreviewLod(values: ParamValues | undefined, type: string): MeshBuilder { return metroSketch(values, type, true).s.build("metro"); }
