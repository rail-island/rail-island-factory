// The covered freight wagon, three real wagons in one design: the parameter `body` picks CD Cargo's
// two-axle Gbgkks ("Z", coveredWagonZ.ts), the refrigerated Ibbhps of Interfrigo ("Lp",
// coveredWagonLp.ts) or the sliding-roof Taes ("Zaz", coveredWagonZaz.ts). The references and what
// each was measured on are in assets/legacy-covered-wagon/SOURCES.md. Registered by wagonExtras.ts.
// See docs/models/wagons.md.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import { resolveParams, type GameProperties, type ParamSpec, type ParamValues } from "./design.ts";
import { Wagon } from "./wagonParts.ts";
import { OPEN_WAGON_PALETTE } from "./openWagonKit.ts";
import { COVERED_GEAR_PALETTE } from "./coveredWagonGear.ts";
import { drawZ, Z_PALETTE } from "./coveredWagonZ.ts";
import { drawLp, LP_PALETTE } from "./coveredWagonLp.ts";
import { drawZaz, ZAZ_PALETTE } from "./coveredWagonZaz.ts";
import { coveredLod } from "./coveredWagonLod.ts";

/** The three bodies. */
export const COVERED_WAGON_PARAMS: ParamSpec[] = [
  { name: "body", title: "Body", default: "box", values: [{ value: "box", title: "Z" }, { value: "beer", title: "Lp" }, { value: "sliding", title: "Zaz" }] },
];

const paint = (body: string): Record<string, MaterialSpec> => ({
  ...OPEN_WAGON_PALETTE, ...COVERED_GEAR_PALETTE, ...(body === "beer" ? LP_PALETTE : body === "sliding" ? ZAZ_PALETTE : Z_PALETTE),
});

/** The covered wagon with the body `params.body` picks. */
export function coveredWagon(params?: ParamValues): MeshBuilder {
  const body = String(resolveParams(COVERED_WAGON_PARAMS, params).body);
  const m = new Wagon(paint(body), 0).m;
  if (body === "beer") drawLp(m);
  else if (body === "sliding") drawZaz(m);
  else drawZ(m);
  return m;
}

/** The covered wagon from afar. */
export function coveredWagonLod(params?: ParamValues): MeshBuilder {
  const body = String(resolveParams(COVERED_WAGON_PARAMS, params).body);
  return coveredLod(body, paint(body));
}

/** What the game needs of it beyond its geometry (design.ts GameProperties). */
export const LEGACY_COVERED_WAGON_GAME: GameProperties = {
  weight: 30,
  power: 0,
  maxspeed: 120,
  accel: null,
  variants: [
    { params: { body: "beer" }, maxspeed: 90 },
    { params: { body: "sliding" }, weight: 40 },
  ],
};
