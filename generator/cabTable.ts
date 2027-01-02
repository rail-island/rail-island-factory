// The cabs stated by hand (docs/models/cabs.md): every model whose driver's cab or
// passenger interior is not the one its group, traction, year and speed give
// (cabMapping.ts), and every `unit` value that has a driving place or none against the
// rule. Keyed by the exported model id.
//
// Kept apart from the designs on purpose, like soundTable.ts: a design module is bundled
// into each of its models' JS files, so a cab stated there would rewrite them all. Read by
// the export only.

export interface DeclaredCab {
  /** The driver's cab, or null for a model that has none. */
  driver?: string | null;
  /** The passenger interior, or null for a model shown with the status bar. */
  passenger?: string | null;
  /** The colour schemes, where the country's do not suit. */
  driverScheme?: string;
  passengerScheme?: string;
  /** Values of `unit` (or `variant`) whose car has a driving place although its name says otherwise, or none. */
  cars?: Record<string, boolean>;
}

const v = (id: string): string => `proc-vehicle-${id}`;

export const CAB_TABLE: Readonly<Record<string, DeclaredCab>> = {
  // Older types that entered service late, or were rebuilt: still their first desk.
  [v("cd-704")]: { driver: "diesel-classic" },
  [v("cd-714")]: { driver: "diesel-classic" },
  [v("cd-749")]: { driver: "diesel-classic" },
  [v("cd-750")]: { driver: "diesel-classic" },
  [v("cr-df8b")]: { driver: "diesel-classic" },
  [v("cr-df12")]: { driver: "diesel-classic" },
  [v("cd-169")]: { driver: "electric-classic" },
  [v("dnt-184-5")]: { driver: "electric-classic" },
  [v("cr-ss4")]: { driver: "electric-classic" },
  [v("ir-wap4")]: { driver: "electric-classic" },
  [v("cd-842")]: { driver: "railcar-classic" },
  [v("cd-843")]: { driver: "railcar-classic" },
  [v("ir-memu")]: { driver: "railcar-classic" },
  // American builders' locomotives elsewhere, with the American control stand.
  [v("ir-wdm2")]: { driver: "diesel-us", driverScheme: "tan" },
  // A generation ahead of their year.
  [v("db-120")]: { driver: "loco-modern", driverScheme: "grey" },
  // The driving trailers of locomotive-hauled trains share the locomotive's desk.
  [v("obb-railjet")]: { driver: "loco-modern", driverScheme: "anthracite" },
  [v("obb-nightjet")]: { driver: "loco-modern", driverScheme: "blue" },
  [v("cd-comfortjet")]: { driver: "loco-modern", driverScheme: "blue" },
  // High-speed trains under 200 km/h on paper, and trains of 200 km/h that are not.
  [v("ir-vande-bharat")]: { driver: "highspeed", driverScheme: "white" },
  [v("westbahn-kiss")]: { driver: "unit-modern", driverScheme: "green" },
  [v("sbb-fv-dosto")]: { driver: "unit-modern", driverScheme: "red" },
  [v("cr-crh6a")]: { driver: "unit-modern", driverScheme: "blue" },
  // Cars named against the rule.
  [v("shinkansen-0")]: { cars: { motorCar: false } },
  [v("mtr-m-train")]: { cars: { aCar: true, bCar: false, cCar: false, dCar: false } },
  [v("tgv")]: { cars: { set: false } },
  [v("fs-etr300")]: { cars: { kitchenCar: false } },
  [v("fs-treno-azzurro")]: { driver: "electric-classic" }, // a locomotive in the unit group, with its coaches
  [v("talgo-iii")]: { cars: { endCar: false, train: false } },
  [v("dr-sbahn-berlin")]: { cars: { drivingTrailer: true } },
  [v("db-dosto")]: { cars: { drivingTrailer: true } },
  // Trams and buses.
  [v("sf-cable-car")]: { passengerScheme: "wood", driverScheme: "wood" },
  [v("hong-kong-tram")]: { passengerScheme: "wood", driverScheme: "wood" },
  // Working boats whose wheel is still a wooden one, whatever their year.
  [v("ship-sternwheeler")]: { driver: "ship-historic", driverScheme: "white" },
  [v("ship-nile-cruiser")]: { driver: "ship-historic", driverScheme: "teak" },
  [v("ship-amazon-riverboat")]: { driver: "ship-historic", driverScheme: "white" },
  [v("ship-kettuvallam")]: { driver: "ship-historic", driverScheme: "teak" },
  [v("ship-voyaging-canoe")]: { driver: "ship-historic", driverScheme: "teak" },
  [v("steam-tram")]: { driver: "steam", passengerScheme: "wood" },
  [v("gm-scenicruiser")]: { passenger: "coach-classic" },
  [v("neoplan-skyliner")]: { passenger: "coach-modern" },
  // Aircraft: a small cabin or a big one against its weight.
  [v("zeppelin-nt")]: { driver: "plane-small" },
  [v("ford-trimotor")]: { driver: "plane-small", driverScheme: "leather" },
  [v("dh-dragon-rapide")]: { driver: "plane-small", driverScheme: "leather" },
  [v("aero-a10")]: { driver: "plane-small", driverScheme: "leather" },
  // An open chair has no cabin round it.
  [v("chairlift-chair")]: { passenger: null },
};
