// The fixed inputs every landed set module is pinned with (docs/models/sets.md):
// test/setPins.test.ts hashes what each case builds (pinHash.ts, the hash the game
// shares) against test/fixtures/set-pins.json, and the export writes the same
// hashes to export/sets/pins.json so the game's import names every case a factory
// change redraws. Node-only; never bundled.

import * as blockType from "./blockType.ts";
import * as cityStyle from "./cityStyle.ts";
import * as busStop from "./busStop.ts";
import * as cableCarStation from "./cableCarStation.ts";
import * as port from "./port.ts";
import * as airport from "./airport.ts";
import { AIRFIELD_FIXTURES } from "./airfieldFixtures.ts";
import * as decoration from "./decoration.ts";
import * as tunnelPortal from "./tunnelPortal.ts";
import * as railType from "./railType.ts";
import * as roadType from "./roadType.ts";
import * as dam from "./dam.ts";
import * as station from "./station.ts";
import * as roadStation from "./roadStation.ts";
import * as bridge from "./bridge.ts";
import * as catenaryStyle from "./catenaryStyle.ts";
import * as platform from "./platform.ts";
import * as metroStation from "./metroStation.ts";
import * as cityWall from "./cityWall.ts";
import { pinHash } from "./pinHash.ts";

/** A fixed solved road station: three islands either side of two stands, two mount points. */
const ROAD_STATION_SITE: roadStation.DressSite = {
  islands: [-12, 0, 12].map((cx) => ({ cx, cz: 0, dirX: 0, dirZ: 1, width: 5, length: 34 })),
  stands: 2,
  mps: [{ x: -20, z: -24, outX: -1, outZ: 0 }, { x: 20, z: 24, outX: 1, outZ: 0 }],
  layout: "drive_through",
  standLength: 30,
  islandTop: 1.27,
  clearance: 9.5,
};

/** A fixed crossing of a valley: 240 studs of straight path 10 studs over the lowest ground. */
const BRIDGE_PATH = bridge.pathFromPoints([{ x: -60, y: 10, z: 0 }, { x: 60, y: 11, z: 10 }, { x: 180, y: 12, z: 0 }], 9, 0, 0.67, 9.9)!;
const BRIDGE_VALLEY = (x: number, z: number): number => 4 - 14 * Math.exp(-(((x - 60) / 34) ** 2)) + 0.02 * z;
// a river in the valley's floor, its surface at 1 stud (the piers' waterline footings)
const BRIDGE_RIVER = (x: number, z: number): number | undefined => (BRIDGE_VALLEY(x, z) < 1 ? 1 : undefined);

/** Everything one decoration module draws, recorded call by call. */
function recordPiece(kind: string, side: decoration.DecorationSide, detail: string, style?: string): unknown[] {
  const calls: unknown[] = [];
  const a = { x: 0, y: 10, z: 0, tx: 0.98, tz: 0.2 }, b = { x: 3.92, y: 10.3, z: 0.8, tx: 0.98, tz: 0.2 };
  decoration.buildPiece(kind, { a, b, left: 7, right: -7, leftVisible: true, rightVisible: side !== "left", side },
    { heightAt: (x, z) => 10 + x * 0.02 + z * 0.03, detail, shoulderY: 0.92, ...(style ? { style } : {}) }, {
      sweep: (...args) => calls.push(["sweep", ...args]),
      box: (...args) => calls.push(["box", ...args]),
      tree: (...args) => calls.push(["tree", ...args]),
    });
  return calls;
}

/** A fixed sequence of draws for the fill's pins. */
function pinRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** One street frontage filled with a fixed pool of candidates at `spacing`: what the fill stands, where. */
function recordFill(spacing: string): unknown {
  const colours = [{ name: "walls", values: [{ value: "rose", palettes: ["pastel", "warm"] }, { value: "charcoal", palettes: ["stone"] }, { value: "plain", palettes: [] }] }];
  const list: blockType.FillCandidate[] = [
    { key: "narrow", model: "shop-a", use: "shop", style: "modern", w: 8.1, d: 8, height: 6, party: ["left", "right", "back"], colours },
    { key: "narrow-3", model: "shop-a", use: "shop", style: "modern", w: 8.1, d: 8, height: 9, party: ["left", "right", "back"], colours },
    { key: "wide", model: "shop-b", use: "shop", style: "modern", w: 13.5, d: 9, height: 11, party: ["left", "right"], colours },
    { key: "tall", model: "town-c", use: "shop", style: "classic", w: 10.55, d: 9.6, height: 15, colours },
  ];
  return blockType.fillRun({ length: 96, depthLimit: 24 }, {
    typeId: "street", params: { spacing, palette: "pastel", heightMin: 5, heightMax: 16 }, candidates: list, density: 0.8, random: pinRandom(11), retryStep: 4,
    keyOf: (c, v) => `${c.key}|${v.walls ?? ""}`,
  }, (at) => (at > 40 && at < 44 ? { skipTo: 46, party: true } : at < 70 || at > 80)).map((p) => ({ at: p.at, key: p.key }));
}

/** A fixed curtain stretch: 60 studs bending gently over rolling ground, sampled every 2 studs. */
const WALL_RUN: cityWall.WallStation[] = Array.from({ length: 31 }, (_, i) => {
  const h = 0.3 + i * 0.015, d = i * 2;
  const g = 6 + 1.8 * Math.sin(d / 9) + 0.04 * d;
  return { x: 10 + 30 * Math.sin(h), z: -5 + d * Math.cos(h * 0.5), ground: g, low: g - 0.35 };
});
const METRO_SITE: metroStation.MetroHallSite = { length: 60, halfWidth: 13, ceiling: 11.7, tracks: [-9, 9], platforms: [[-5, 5]] };
const WALL_SITE: cityWall.WallSite = { x: 14, z: -6, ground: 7, low: 6.2, yaw: 0.9 };

export type PinCase = { name: string; build: () => unknown };

export function setPinCases(): Record<string, PinCase[]> {
  const pads: Array<[string, airport.TerminalPad]> = [["small", { cx: 0, cz: 0, w: 26, d: 90 }], ["big", { cx: 30, cz: -12, w: 48, d: 180 }]];
  return {
    blockType: [
      { name: "types", build: () => blockType.TYPE_META },
      { name: "params", build: () => Object.keys(blockType.TYPE_META).map((id) => blockType.rollBlockParams(id, pinRandom(7), { palettes: ["brick"] })) },
      ...Object.keys(blockType.SPACINGS).map((spacing) => ({ name: `fill.${spacing}`, build: () => recordFill(spacing) })),
      { name: "party", build: () => blockType.touchingSides([
        { x: 0, z: 0, rot: 0, w: 10, d: 8 }, { x: 10, z: 0, rot: 0, w: 10, d: 8 }, { x: -1, z: -9, rot: 270, w: 10, d: 8 }, { x: 30, z: 0, rot: 90, w: 6, d: 6 },
      ]) },
    ],
    busStop: busStop.TYPES.flatMap((t) => busStop.FITS.map((fit) => ({
      name: `${t}.${fit}`, build: () => busStop.buildSide(t, { fit, inner: 6.6, outer: 6.6 + (fit === "full" ? 5.4 : fit === "slim" ? 3.4 : 1.4), sign: fit === "slim" ? "tram" : "bus" }),
    }))),
    cableCarStation: [
      { name: "types", build: () => cableCarStation.TYPE_META },
      ...Object.keys(cableCarStation.TYPE_META).flatMap((t) => [false, true].map((circulating) => ({
        name: `${t}.${circulating ? "ring" : "shuttle"}`, build: () => cableCarStation.buildStation(t, { ...cableCarStation.DEFAULT_VIEW, circulating }),
      }))),
      ...[12, 31.5, 60].map((h) => ({ name: `pylon.${h}`, build: () => cableCarStation.buildPylon(h) })),
      // a cabin's own view: a funitel's two haul ropes (two rims), a small cabin's high deck
      // (stairs from the front), a big aerial tram stopped ahead of the wheel on two track ropes
      ...Object.keys(cableCarStation.TYPE_META).flatMap((t) => [
        { name: `${t}.funitel`, build: () => cableCarStation.buildStation(t, { circulating: true, sillDrop: 4.7, halfWidth: 2.72, drop: 5.3, halfLength: 2.07, ropes: [{ kind: "haul", z: -2.4, dy: 0 }, { kind: "haul", z: 2.4, dy: 0 }] }) },
        { name: `${t}.tram`, build: () => cableCarStation.buildStation(t, { circulating: false, sillDrop: 13.7, halfWidth: 3.54, drop: 14.4, halfLength: 6.95, ropes: [{ kind: "track", z: -0.9, dy: 0 }, { kind: "track", z: 0.9, dy: 0 }, { kind: "haul", z: 0, dy: -0.45 }] }) },
      ]),
      { name: "pylon.funitel", build: () => cableCarStation.buildPylon(31.5, [{ kind: "haul", z: -2.4, dy: 0 }, { kind: "haul", z: 2.4, dy: 0 }]) },
      { name: "pylon.tram", build: () => cableCarStation.buildPylon(31.5, [{ kind: "track", z: -0.9, dy: 0 }, { kind: "track", z: 0.9, dy: 0 }, { kind: "haul", z: 0, dy: -0.45 }]) },
    ],
    port: [{ name: "types", build: () => ({ types: port.TYPE_META, props: port.PROPS }) }],
    decoration: [
      { name: "types", build: () => decoration.TYPE_META },
      ...["trees", "wall", "fence", "guardrail", "gallery", "street_lamp", "street_tree"].flatMap((kind) => (kind === "gallery" ? ["both", "left", "none"] as const : ["both"] as const)
        .flatMap((side) => ["high", "low"].map((detail) => ({ name: `${kind}.${side}.${detail}`, build: () => recordPiece(kind, side, detail) })))),
      ...Object.keys(decoration.LAMP_BY_STYLE).map((style) => ({ name: `street_lamp.${style}`, build: () => recordPiece("street_lamp", "both", "high", style) })),
    ],
    tunnelPortal: [
      { name: "types", build: () => tunnelPortal.TYPE_META },
      ...[3.5, 9, 12].map((half) => ({ name: `stone.${half}`, build: () => tunnelPortal.buildPortal("stone", half, {
        centerY: 4.85, verticalRadius: 6.85, floorDrop: 2, clearHeight: 11.7, bedY: 0.46, bedThickness: 0.42, segments: 18, wingReach: 5,
      }) })),
    ],
    station: [
      { name: "types", build: () => station.TYPE_META },
      // the default layout and every type's row signatures: a placed default station
      // stores no layout, and a stored one renders only while its signature matches
      ...Object.keys(station.TYPE_META).flatMap((type) => [1, 2, 3, 4, 5, 6].map((tracks) => ({ name: `${type}.layout.${tracks}`, build: () => station.buildLayout(type, tracks) }))),
      ...Object.keys(station.TYPE_META).flatMap((type) => [1, 4].map((tracks) => ({ name: `${type}.${tracks}x120`, build: () => station.furnish(type, 120, station.buildLayout(type, tracks)) }))),
      ...Object.keys(station.TYPE_META).flatMap((type) => [1, 4].map((tracks) => ({ name: `${type}.exits.${tracks}x120`, build: () => station.stationExits(type, 120, station.buildLayout(type, tracks)) }))),
      ...Object.keys(station.TYPE_META).flatMap((type) => [1, 4].map((tracks) => ({ name: `${type}.walkways.${tracks}x120`, build: () => station.stationWalkways(type, 120, station.buildLayout(type, tracks)) }))),
    ],
    roadStation: [
      { name: "types", build: () => roadStation.TYPE_META },
      ...Object.keys(roadStation.TYPE_META).map((type) => ({ name: `${type}.site`, build: () => roadStation.dress(type, ROAD_STATION_SITE) })),
    ],
    bridge: [
      { name: "types", build: () => bridge.TYPE_META },
      // what a player picks per type, and what each retired id reads as: both stored in saved maps
      { name: "params", build: () => bridge.TYPE_PARAMS },
      { name: "retired", build: () => bridge.RETIRED_TYPES },
      ...Object.keys(bridge.TYPE_META).flatMap((type) => [
        { name: `${type}.overhead`, build: () => [40, 150, 300].map((l) => bridge.overheadMembers(type, l, 9, 9.9)) },
        { name: `${type}.valley`, build: () => bridge.buildBridge(type, BRIDGE_PATH, BRIDGE_VALLEY) },
        { name: `${type}.river`, build: () => bridge.buildBridge(type, BRIDGE_PATH, BRIDGE_VALLEY, BRIDGE_RIVER) },
      ]),
    ],
    catenaryStyle: [
      { name: "types", build: () => catenaryStyle.TYPE_META },
      ...([["trackside", [4], [0, -8], false], ["portal", [-4, 12], [0, 8], false], ["deck", [3.4], [0], true]] as const).map(([name, uprights, drops, deck]) => ({
        name: `rail_mast.${name}`,
        build: () => catenaryStyle.mast("rail_mast", { uprights: [...uprights], drops: [...drops], deck, groundY: 10, railTop: 1.56, contact: 6.2, messenger: 7.5, deckRise: 0.67, deckFootingWidth: 1.1, wire: 0.08 }),
      })),
      ...([["single", 5, [0], false], ["double", -7.6, [-4, 4], false], ["deck", 6.2, [-4, 4], true]] as const).map(([name, offset, offsets, deck]) => ({
        name: `tram_pole.${name}`,
        build: () => catenaryStyle.pole("tram_pole", { offset, offsets: [...offsets], groundY: 10, trackYs: offsets.map((o) => 10.2 + o * 0.01), wireLift: 7.7, deck, deckRise: 0.67, wire: 0.08 }),
      })),
    ],
    cityStyle: [
      { name: "types", build: () => cityStyle.TYPE_META },
      { name: "scales", build: () => Object.keys(cityStyle.TYPE_META).map((id) => ["village", "town", "city"].map((size) => [cityStyle.heightScale(id, size, 0.5), cityStyle.densityOffset(id, size, -0.5), cityStyle.eraOf(id, 0.3)])) },
    ],
    cityWall: [
      { name: "types", build: () => cityWall.TYPE_META },
      // what a player picks per type: stored per wall segment in saved maps
      { name: "params", build: () => cityWall.TYPE_PARAMS },
      { name: "rules", build: () => Object.keys(cityWall.TYPE_META).map((t) => ["dense", "normal", "sparse", "none"].flatMap((towerSpacing) => ["yes", "no"].map((endTowers) => cityWall.towerRules(t, { towerSpacing, endTowers })))) },
      ...Object.keys(cityWall.TYPE_META).flatMap((t) => (["high", "low"] as const).flatMap((detail) => [
        { name: `${t}.curtain.${detail}`, build: () => cityWall.buildCurtain(t, {}, WALL_RUN, { start: true, end: false }, detail) },
        { name: `${t}.tower.${detail}`, build: () => ["end", "junction"].map((role) => cityWall.buildTower(t, {}, WALL_SITE, role as cityWall.TowerRole, detail)) },
        { name: `${t}.gate.${detail}`, build: () => [[10, 9], [18, 15]].map(([width, clearance]) => cityWall.buildGate(t, {}, WALL_SITE, { width: width!, clearance: clearance! }, detail)) },
      ])),
      // every look parameter's other values
      { name: "looks", build: () => [
        cityWall.buildTower("stone_medieval", { towerShape: "round", stone: "granite" }, WALL_SITE, "corner", "high"),
        cityWall.buildGate("stone_medieval", { towerShape: "round", stone: "limestone" }, WALL_SITE, { width: 34, clearance: 15 }, "high"),
        cityWall.buildCurtain("brick_town", { brick: "yellow" }, WALL_RUN, { start: false, end: true }, "high"),
        cityWall.buildCurtain("palisade", { timber: "dark" }, WALL_RUN, { start: true, end: true }, "high"),
        cityWall.buildCurtain("garden_wall", { finish: "plaster" }, WALL_RUN, { start: true, end: true }, "high"),
      ] },
    ],
    railType: [{ name: "types", build: () => railType.TYPE_META }],
    roadType: [
      { name: "types", build: () => roadType.TYPE_META },
      { name: "kinds", build: () => roadType.KINDS },
      ...roadType.allSpecs().map((s) => ({ name: `${s.kind}.${s.width}.${s.sidewalk ? `${s.sidewalk}.` : ""}${s.surface}${s.tram ? ".tram" : ""}`, build: () => roadType.crossSection(s) })),
    ],
    dam: [
      { name: "types", build: () => ({ types: dam.TYPE_META, colors: dam.COLORS }) },
      ...[false, true].map((simplified) => ({ name: `gravity.${simplified ? "far" : "near"}`, build: () => dam.gravityParts({ left: -20, right: 18, halfWidth: 3, base: -2, top: 12, height: 14, batter: 3.3 }, simplified) })),
      ...[false, true].map((simplified) => ({ name: `lock.${simplified ? "far" : "near"}`, build: () => dam.lockParts({ left: -9.5, right: 9.5, centre: 0, upstream: 30, downstream: -30 }, dam.TYPE_META["weir-lock"]!.lock!, 4, 13.5, -3, simplified) })),
      ...[false, true].map((simplified) => ({ name: `arcade.${simplified ? "far" : "near"}`, build: () => dam.arcadeParts({ left: -40, right: 44, halfWidth: 3, base: -2, wingTop: 11.5, simplified }) })),
    ],
    airport: [
      { name: "types", build: () => airport.TYPE_META },
      ...Object.keys(airport.TYPE_META).flatMap((t) => pads.map(([n, pad]) => ({
        name: `${t}.${n}`, build: () => ({ terminal: airport.terminal(pad, t), furniture: airport.furniture(pad, t) }),
      }))),
      ...(["small", "large"] as const).map((c) => ({ name: `helipad.${c}`, build: () => ({ side: airport.HELIPAD_SIDE[c], boxes: airport.helipad({ cx: 12, cz: -30, pad: c }, "heliport") }) })),
      // the whole field on the saved layouts (airfieldFixtures.ts), at a heading that is not 0
      ...Object.entries(AIRFIELD_FIXTURES).map(([name, layout]) => ({
        name: `airfield.${name}`,
        build: () => {
          const type = name.split(".")[0]!;
          const field = airport.airfield(layout, type, 20);
          return { ...field, low: airport.airfieldLowDetail(field.boxes, field.bridges) };
        },
      })),
    ],
    platform: [
      { name: "types", build: () => platform.TYPE_META },
      ...platform.TYPES.flatMap((type) => (["side", "island"] as const).flatMap((kind) => [40, 120].map((length) => ({
        name: `${type}.${kind}.${length}`,
        build: () => {
          const width = platform.platformWidth(type, kind);
          return { build: platform.furnish(type, kind, length, width), walkways: platform.walkways(type, kind, length, width), exits: platform.exits(type, kind, length, width) };
        },
      })))),
    ],
    metroStation: [
      { name: "types", build: () => [metroStation.TYPE_META, metroStation.TYPE_PARAMS] },
      ...metroStation.TYPES.flatMap((type) => [
        ...(["side", "island"] as const).map((kind) => ({
          name: `${type}.${kind}`,
          build: () => {
            const width = metroStation.platformWidth(type, kind);
            return [40, 120].map((length) => ({ build: metroStation.furnish(type, kind, length, width), walkways: metroStation.walkways(type, kind, length, width), exits: metroStation.exits(type, kind, length, width) }));
          },
        })),
        { name: `${type}.hall`, build: () => metroStation.hall(type, METRO_SITE) },
        { name: `${type}.entrance`, build: () => [metroStation.ENTRANCE.slim, metroStation.ENTRANCE.full].map((w) => metroStation.entrance(type, w)) },
        // every other value of every parameter
        { name: `${type}.params`, build: () => metroStation.TYPE_PARAMS[type]!.flatMap((p) => p.values.map((v) => {
          const params = { [p.name]: v.value };
          return [metroStation.furnish(type, "island", 40, 10, params), metroStation.hall(type, METRO_SITE, params), metroStation.entrance(type, metroStation.ENTRANCE.full, params)];
        })) },
      ]),
    ],
  };
}

/** Every case's hash, by set: what export/sets/pins.json holds. */
export function setPins(): Record<string, Record<string, string>> {
  return Object.fromEntries(Object.entries(setPinCases()).map(([set, cases]) => [set, Object.fromEntries(cases.map((c) => [c.name, pinHash(c.build())]))]));
}
