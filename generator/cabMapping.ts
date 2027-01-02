// Which cab each vehicle has (docs/models/cabs.md): the driver's cab and the passenger
// interior the game shows round its Driver, Rear and Passenger cameras, each with one of
// the cab's colour schemes. Derived from the model's group, traction, year in service, top
// speed and country; cabTable.ts states the exceptions. The export writes the answer onto
// the vehicle's meta entry as `cab`, so the game holds no rule of its own.

import type { ParamSpec, ParamValues } from "./design.ts";
import { CAB_BY_ID } from "./cabs/index.ts";
import { CAB_TABLE, type DeclaredCab } from "./cabTable.ts";

export interface CabRef {
  id: string;
  scheme: string;
}

/** A vehicle's cabs as exported; null where the game shows its status bar instead. */
export interface CabMapping {
  driver: CabRef | null;
  passenger: CabRef | null;
  /** The selections whose car differs from the default build's: a middle car, a driving trailer. */
  variants?: Array<{ params: ParamValues; driver: CabRef | null; passenger: CabRef | null }>;
}

/** What the rule reads of a model. */
export interface CabFacts {
  id: string;
  category: string;
  group: string;
  traction?: string;
  year?: number;
  country?: string;
  /** km/h. */
  maxspeed?: number | null;
  /** Tonnes. */
  weight?: number | null;
  aircraftKind?: string;
  params?: readonly ParamSpec[];
  /** Whether a selection carries passengers (capacityTable.ts); no values means the default build. */
  seats: (values?: ParamValues) => boolean;
}

/** Values of a `unit` parameter with a driving place, and without one. A value on neither list stops the build. */
const DRIVING = new Set(["endCar", "powerCar", "train", "motorCar", "drivingTrailer", "headCar", "cabCar", "engine", "aUnit", "locomotive", "singleDeckEnd", "bdnrf"]);
const NOT_DRIVING = new Set([
  "middleCar", "trailer", "trailerAx", "trailerBx", "endTrailer", "coach", "observation", "dining", "restaurant", "cafe", "bar", "buffetCar", "firstClass", "businessClass",
  "greenCar", "pantographCar", "singleDeckCar", "car683", "car685", "car686", "bn", "abn", "bikeCar", "couchette", "sleeper", "roomette", "roomette17", "bedroom", "mail", "lounge", "bUnit", "tender",
]);

const NORTH_AMERICA = new Set(["us", "ca"]);
const rail = (f: CabFacts): string => {
  const year = f.year ?? 1970;
  if (f.traction === "steam") return "steam";
  if (f.group === "loco") {
    if (f.traction === "diesel") return NORTH_AMERICA.has(f.country ?? "") ? "diesel-us" : year >= 1996 ? "loco-modern" : "diesel-classic";
    return year >= 1987 ? "loco-modern" : "electric-classic";
  }
  if (f.group === "metro") return "metro";
  if (f.group === "tram") return year >= 1994 ? "tram-modern" : "tram-classic";
  if ((f.maxspeed ?? 0) >= 200) return "highspeed";
  return year >= 1994 ? "unit-modern" : "railcar-classic";
};

/** The driver's cab the rule gives a vehicle with a driving place; undefined when no rule covers it. */
function driverRule(f: CabFacts): string | undefined {
  if (f.traction === "animal") return "coachman";
  switch (f.category) {
    case "Rail vehicles": return rail(f);
    case "Road vehicles":
      if (f.group === "bus") return (f.year ?? 1970) >= 1994 ? "bus-modern" : "bus-classic";
      if (f.group === "truck") return NORTH_AMERICA.has(f.country ?? "") || f.country === "au" ? "truck-us" : "truck-euro";
      return undefined;
    case "Aircraft":
      if (f.aircraftKind === "helicopter") return "helicopter";
      return (f.weight ?? 0) < 9 && (f.maxspeed ?? 0) < 600 ? "plane-small" : "airliner";
    case "Ships": return (f.year ?? 1970) >= 1965 ? "ship-modern" : "ship-historic";
    default: return undefined;
  }
}

/** The parameter that says which car of a train a build is; undefined for a model of one kind of car. */
const carParam = (f: CabFacts): ParamSpec | undefined =>
  (f.params ?? []).find((p) => p.name === "unit") ?? (f.params ?? []).find((p) => p.name === "variant" && p.values.some((x) => x.value === "drivingTrailer"));

function passengerRule(f: CabFacts): string | null {
  if (f.category === "Cable car") return f.group === "cabin" || f.group === "cablecar" ? "cablecar" : null;
  const spec = carParam(f);
  if (!f.seats() && !spec?.values.some((x) => f.seats({ [spec.name]: x.value }))) return null;
  if (f.traction === "animal") return "carriage";
  if (f.category === "Aircraft") return "air-cabin";
  if (f.category === "Ships") return "saloon";
  if (f.group === "metro" || f.group === "tram" || f.group === "bus") return "city-interior";
  return (f.year ?? 1970) >= 1990 ? "coach-modern" : "coach-classic";
}

/** The colours a country's vehicles are known by, first match in the cab's schemes. */
const COUNTRY_SCHEMES: Record<string, readonly string[]> = {
  cz: ["green", "cream", "red", "wood"], sk: ["green", "red"], de: ["grey", "red", "beige"], dd: ["beige", "ochre", "grey"], at: ["beige", "red", "maroon", "tan"], ch: ["green", "red", "grey"],
  fr: ["blue", "navy", "grey"], gb: ["green", "maroon", "burgundy", "grey", "olive"], nl: ["yellow", "grey", "sand", "blue"],
  jp: ["mint", "cream", "blue", "white"], cn: ["blue", "white", "cream", "turquoise"], in: ["blue", "ochre", "cream"], es: ["white", "red", "ochre", "brown"], pt: ["yellow", "ochre", "wood"],
  it: ["beige", "red", "green"], su: ["turquoise", "green", "blue"], ru: ["turquoise", "green", "blue"], hu: ["cream", "yellow", "green"], pl: ["olive", "green", "cream"], hk: ["red", "green", "grey"], se: ["blue", "navy"], no: ["navy", "red"],
};

const hash = (s: string): number => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
  return h;
};

/**
 * One of the cab's schemes: the country's colours where the cab has them, else one that
 * follows from the model's id. Every other model keeps to the id, so a country's
 * vehicles do not all look the same.
 */
export function schemeFor(cab: string, f: Pick<CabFacts, "id" | "country">): string {
  const schemes = CAB_BY_ID.get(cab)!.schemes.map((s) => s.id);
  const h = hash(f.id);
  const known = h % 2 === 0 ? undefined : COUNTRY_SCHEMES[f.country ?? ""]?.find((s) => schemes.includes(s));
  return known ?? schemes[(h >>> 4) % schemes.length]!;
}

const ref = (cab: string, f: CabFacts, scheme: string | undefined): CabRef => ({ id: cab, scheme: scheme ?? schemeFor(cab, f) });

/** Which cars a train's parameter names, and whether each has a driving place. */
function carsOf(f: CabFacts, declared: DeclaredCab): { param: string; fallback: string; drives: Map<string, boolean> } | undefined {
  const spec = carParam(f);
  if (!spec) return undefined;
  const hauled = f.group === "coach" || f.group === "wagon";
  const drives = new Map<string, boolean>();
  for (const { value } of spec.values) {
    const stated = declared.cars?.[value];
    if (stated !== undefined) drives.set(value, stated);
    // of a hauled coach only the driving trailers have a desk: an end car's name tells nothing
    else if (hauled) drives.set(value, value === "drivingTrailer" || (declared.driver !== undefined && DRIVING.has(value)));
    else if (DRIVING.has(value)) drives.set(value, true);
    else if (NOT_DRIVING.has(value)) drives.set(value, false);
    else throw new Error(`${f.id}: does the "${value}" car have a driving place? State it in generator/cabTable.ts (docs/models/cabs.md)`);
  }
  return { param: spec.name, fallback: spec.default, drives };
}

/**
 * A vehicle's cabs. Throws, naming the model, when it has a driving place no rule covers,
 * or when the table names a cab or a scheme that does not exist or does not serve there.
 */
export function cabsFor(f: CabFacts, table: Readonly<Record<string, DeclaredCab>> = CAB_TABLE): CabMapping {
  const declared = table[f.id] ?? {};
  const cars = carsOf(f, declared);
  const check = (cab: string, place: "driver" | "passenger", scheme?: string): void => {
    const c = CAB_BY_ID.get(cab);
    if (!c) throw new Error(`${f.id}: no cab "${cab}" (docs/models/cabs.md)`);
    if (c.kind !== place && c.kind !== "both") throw new Error(`${f.id}: "${cab}" is no ${place}'s place`);
    if (scheme !== undefined && !c.schemes.some((s) => s.id === scheme)) throw new Error(`${f.id}: "${cab}" has no colour scheme "${scheme}"`);
  };

  const passengerId = declared.passenger === undefined ? passengerRule(f) : declared.passenger;
  if (passengerId) check(passengerId, "passenger", declared.passengerScheme);
  const passenger = passengerId ? ref(passengerId, f, declared.passengerScheme) : null;

  // what is only ever hauled, or hangs from a rope, has no driver's cab
  const hauled = (f.group === "coach" || f.group === "wagon") && f.traction !== "animal";
  const driven = f.category !== "Cable car" && (!hauled || (cars ? [...cars.drives.values()].some(Boolean) : declared.driver !== undefined));
  let driver: CabRef | null = null;
  if (driven && declared.driver !== null) {
    const id = declared.driver ?? driverRule(f);
    if (!id) throw new Error(`${f.id}: no driver's cab for a ${f.category} "${f.group}": add a rule in generator/cabMapping.ts or the model to generator/cabTable.ts (docs/models/cabs.md)`);
    check(id, "driver", declared.driverScheme);
    driver = ref(id, f, declared.driverScheme);
  }
  if (!cars) return { driver, passenger };
  const at = (value: string): { driver: CabRef | null; passenger: CabRef | null } => ({
    driver: cars.drives.get(value) ? driver : null,
    passenger: f.seats({ [cars.param]: value }) ? passenger : null,
  });
  const byDefault = at(cars.fallback);
  const variants = [...cars.drives.keys()].flatMap((value) => {
    const own = at(value);
    return own.driver === byDefault.driver && own.passenger === byDefault.passenger ? [] : [{ params: { [cars.param]: value }, ...own }];
  });
  return { ...byDefault, ...(variants.length ? { variants } : {}) };
}

/** The table's ids that name no model (a typo, a retired model). */
export function unknownCabTableIds(ids: Iterable<string>, table: Readonly<Record<string, DeclaredCab>> = CAB_TABLE): string[] {
  const known = new Set(ids);
  return Object.keys(table).filter((id) => !known.has(id));
}
