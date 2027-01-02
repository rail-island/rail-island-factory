// What was done to each model (docs/site/model-history.md): when, by which AI model
// (with its version) and what was asked for, briefly. Keyed by the exported model id
// (`proc-...`), oldest entry first. The site shows it on the model page's History tab;
// it is not part of the game's meta. `pnpm models:older-than <version>` reads it.
//
// Recorded from 2026-12-22 on, never backfilled: a model without an entry was made
// before that. Every change of a model appends an entry in the same change.
//
// Kept apart from the designs on purpose, like linkTable.ts: it re-keys no model.
// No `node:` imports.

/**
 * - created: the model is new.
 * - rebuilt: its shape was made again as a whole; older work no longer shows.
 * - changed: a part was fixed or added; the rest is still the earlier entries' work.
 */
export type HistoryKind = "created" | "rebuilt" | "changed";

/** One modification of a model. */
export interface HistoryEntry {
  /** The day it was made, `YYYY-MM-DD`. */
  date: string;
  kind: HistoryKind;
  /** Who made it: the AI model's name and version ("Claude Opus 5.6"), or "manual" for a person's own edit. */
  by: string;
  /** What was asked for, reworded briefly by the agent. Public on the site: no names, addresses or secrets. */
  prompt: string;
  /**
   * The full-detail triangle budget the model was made to: the cap its default build had
   * to keep (a bus's by its length, 16,000 for a rail car), not the count it came out at.
   * Required where the whole model was made (created, rebuilt) from HISTORY_BUDGET_FROM on;
   * a `changed` entry states it when the change was made to another budget.
   */
  budget?: number;
}

/** The first day a created or rebuilt entry must state its budget; older entries are not backfilled. */
export const HISTORY_BUDGET_FROM = "2027-01-03";

/** The longest `prompt`, characters. */
export const HISTORY_PROMPT_MAX = 240;

export const MODEL_HISTORY: Readonly<Record<string, readonly HistoryEntry[]>> = {
  "proc-preview-platform-canopy": [
    { date: "2026-12-24", kind: "changed", by: "Claude Opus 5.6", prompt: "Fix the review's defects and bring the rail platforms up to the stations' level: a sloped glazed roof on beams instead of a flat slab, bracket lamps, slatted benches, a clock and machines." },
  ],
  "proc-preview-platform-concrete": [
    { date: "2026-12-24", kind: "changed", by: "Claude Opus 5.6", prompt: "Fix the review's defects and bring the rail platforms up to the stations' level: no lamp through a bench, paving joints, bracket lamps, slatted benches, a back railing and machines." },
  ],
  "proc-preview-platform-glass-shelters": [
    { date: "2026-12-24", kind: "changed", by: "Claude Opus 5.6", prompt: "Fix the review's defects and bring the rail platforms up to the stations' level: roofs on every shelter, no lamp through a shelter, bracket lamps, slatted benches and machines." },
  ],
  "proc-preview-platform-heritage": [
    { date: "2026-12-24", kind: "changed", by: "Claude Opus 5.6", prompt: "Fix the review's defects and bring the rail platforms up to the stations' level: a gabled timber roof with dagger boards and brackets, lanterns hung from its beams, slatted benches and a clock." },
  ],
  "proc-preview-station-arch-shed": [
    { date: "2026-12-24", kind: "changed", by: "Claude Opus 5.6", prompt: "Fix the downpipe standing in front of the end pier and give the platforms better clocks, benches and machines." },
  ],
  "proc-preview-station-cantilever-wings": [
    { date: "2026-12-24", kind: "changed", by: "Claude Opus 5.6", prompt: "Give the wings tapering arms on their masts, and the platforms better clocks, benches and machines." },
  ],
  "proc-preview-station-concourse": [
    { date: "2026-12-24", kind: "changed", by: "Claude Opus 5.6", prompt: "Show the stairs clearly in the glass towers, and give the platforms better clocks, benches and machines." },
  ],
  "proc-preview-station-grand-terminus": [
    { date: "2026-12-24", kind: "changed", by: "Claude Opus 5.6", prompt: "Curve the stone gable instead of stepping it, add arches between the pilasters and a proper crown ornament instead of a cross." },
  ],
  "proc-preview-station-heritage-canopy": [
    { date: "2026-12-24", kind: "changed", by: "Claude Opus 5.6", prompt: "Give the platforms better clocks, benches and machines." },
  ],
  "proc-preview-station-platforms-only": [
    { date: "2026-12-24", kind: "changed", by: "Claude Opus 5.6", prompt: "Replace the oversize boards on one post by boards between two posts, and add a railing along the open back edges." },
  ],
  "proc-preview-station-platforms-shared": [
    { date: "2026-12-24", kind: "changed", by: "Claude Opus 5.6", prompt: "Give the platforms better clocks, benches and machines." },
  ],
  "proc-preview-station-village-depot": [
    { date: "2026-12-24", kind: "changed", by: "Claude Opus 5.6", prompt: "Fix the blank windows and the awning brackets short of the wall, and furnish the bare platform past the buildings with a water tower, barrows, flower beds, a fence and lamps." },
  ],
  "proc-tree-aspen": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest trees should look better: rebuild it with crown in a pointed spindle fully covered in leaves, grey-green bark with dark knots." },
    { date: "2026-12-26", kind: "changed", by: "Claude Opus 5.6", prompt: "Draw its foliage also as textured leaf cards, an experimental level beside the solid ones." },
    { date: "2026-12-26", kind: "changed", by: "Claude Opus 5.6", prompt: "Make the leaf cards its full detail; remove the solid leaves and the Max level." },
  ],
  "proc-tree-birch": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest trees should look better: rebuild it with whiter bark with black marks, leaves over every clump and hanging twig tips." },
    { date: "2026-12-26", kind: "changed", by: "Claude Opus 5.6", prompt: "Draw its foliage also as textured leaf cards, an experimental level beside the solid ones." },
    { date: "2026-12-26", kind: "changed", by: "Claude Opus 5.6", prompt: "Make the leaf cards its full detail; remove the solid leaves and the Max level." },
  ],
  "proc-tree-bush": [
    { date: "2026-12-26", kind: "changed", by: "Claude Opus 5.6", prompt: "Draw its foliage also as textured leaf cards, an experimental level beside the solid ones." },
    { date: "2026-12-26", kind: "changed", by: "Claude Opus 5.6", prompt: "Make the leaf cards its full detail; remove the solid leaves and the Max level." },
  ],
  "proc-tree-deadtree": [
    { date: "2026-12-26", kind: "changed", by: "Claude Opus 5.6", prompt: "Remove its Max level; full detail stays as it is." },
  ],
  "proc-tree-hazel": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest trees should look better: rebuild it with many slender stems straight from the ground under a crown fully covered in leaves." },
    { date: "2026-12-26", kind: "changed", by: "Claude Opus 5.6", prompt: "Draw its foliage also as textured leaf cards, an experimental level beside the solid ones." },
    { date: "2026-12-26", kind: "changed", by: "Claude Opus 5.6", prompt: "Make the leaf cards its full detail; remove the solid leaves and the Max level." },
  ],
  "proc-tree-larch": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest trees should look better: rebuild it with a light cone of drooping feathery branches in place of a bare pole with chips." },
    { date: "2026-12-26", kind: "changed", by: "Claude Opus 5.6", prompt: "Draw its foliage also as textured leaf cards, an experimental level beside the solid ones." },
    { date: "2026-12-26", kind: "changed", by: "Claude Opus 5.6", prompt: "Make the leaf cards its full detail; remove the solid leaves and the Max level." },
  ],
  "proc-tree-oak": [
    { date: "2026-12-26", kind: "changed", by: "Claude Opus 5.6", prompt: "Draw its foliage also as textured leaf cards, an experimental level beside the solid ones." },
    { date: "2026-12-26", kind: "changed", by: "Claude Opus 5.6", prompt: "Make the leaf cards its full detail; remove the solid leaves and the Max level." },
  ],
  "proc-tree-orchard": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest trees should look better: rebuild it with a full leafy crown with a choice of ripe apples, spring blossom or leaves only." },
    { date: "2026-12-26", kind: "changed", by: "Claude Opus 5.6", prompt: "Draw its foliage also as textured leaf cards, an experimental level beside the solid ones." },
    { date: "2026-12-26", kind: "changed", by: "Claude Opus 5.6", prompt: "Make the leaf cards its full detail; remove the solid leaves and the Max level." },
  ],
  "proc-tree-palm": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The five palms look almost the same: give each seed a growth habit of its own, a layered crown and visible coconuts." },
    { date: "2026-12-26", kind: "changed", by: "Claude Opus 5.6", prompt: "Draw its foliage also as textured leaf cards, an experimental level beside the solid ones." },
    { date: "2026-12-26", kind: "changed", by: "Claude Opus 5.6", prompt: "Make the leaf cards its full detail; remove the solid leaves and the Max level." },
  ],
  "proc-tree-pine": [
    { date: "2026-12-26", kind: "changed", by: "Claude Opus 5.6", prompt: "Draw its foliage also as textured leaf cards, an experimental level beside the solid ones." },
    { date: "2026-12-26", kind: "changed", by: "Claude Opus 5.6", prompt: "Make the leaf cards its full detail; remove the solid leaves and the Max level." },
    { date: "2026-12-26", kind: "changed", by: "Claude Opus 5.6", prompt: "Improve the pine: more and smaller needles." },
    { date: "2026-12-26", kind: "changed", by: "Claude Opus 5.6", prompt: "Refine the trunk and the branches: a slimmer trunk, lower branches less bare." },
  ],
  "proc-tree-scotspine": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest trees should look better: rebuild it with rounder needle clumps and a slimmer trunk, grey-brown at the foot and orange above." },
    { date: "2026-12-26", kind: "changed", by: "Claude Opus 5.6", prompt: "Draw its foliage also as textured leaf cards, an experimental level beside the solid ones." },
    { date: "2026-12-26", kind: "changed", by: "Claude Opus 5.6", prompt: "Make the leaf cards its full detail; remove the solid leaves and the Max level." },
  ],
  "proc-tree-spruce": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest trees should look better: rebuild it with a full crown up to the tip, a smaller leader with its own skirt." },
    { date: "2026-12-26", kind: "changed", by: "Claude Opus 5.6", prompt: "Draw its foliage also as textured leaf cards, an experimental level beside the solid ones." },
    { date: "2026-12-26", kind: "changed", by: "Claude Opus 5.6", prompt: "Make the leaf cards its full detail; remove the solid leaves and the Max level." },
  ],
  "proc-tree-willow": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Bare facets show under the crown: rebuild it with leaves over every clump and slender leaves in its hanging curtains." },
    { date: "2026-12-26", kind: "changed", by: "Claude Opus 5.6", prompt: "Draw its foliage also as textured leaf cards, an experimental level beside the solid ones." },
    { date: "2026-12-26", kind: "changed", by: "Claude Opus 5.6", prompt: "Make the leaf cards its full detail; remove the solid leaves and the Max level." },
  ],
  "proc-vehicle-adl-enviro400": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Buses look too generic: rebuild it with its own front, side and rear shapes (smile-shaped windscreen foot, curved upper windscreen, branch guards, shield-shaped rear window)." },
    { date: "2026-12-22", kind: "changed", by: "Claude Opus 5.6", prompt: "Correct the length to the photographed 10.1 m bus: the added bay taken out." },
  ],
  "proc-vehicle-aero-a10": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it from its works drawing and photographs." },
  ],
  "proc-vehicle-airbus-a380": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its tall forehead, low cockpit, long swept fin, gull-bent wing and 22-wheel gear." },
  ],
  "proc-vehicle-airbus-beluga": [
    { date: "2027-01-02", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the cargo bulge, lowered cockpit, upward cargo door, wingtip fences, end-plate fins and titles measured from a three-view and photographs.", budget: 10_000 },
  ],
  "proc-vehicle-airbus-h145": [
    { date: "2027-01-02", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it as the five-blade version with its cabin glazing, shrouded tail rotor, skids, and ambulance and police liveries measured from photographs.", budget: 10_000 },
  ],
  "proc-vehicle-alstom-citadis": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Trams look too generic: rebuild it as Bordeaux's Citadis with its own front, side and rear shapes (egg-shaped nose, single lamp, slate arch)." },
    { date: "2027-01-02", kind: "rebuilt", by: "Claude Opus 5.6", budget: 37_000, prompt: "Redraw the weakest rebuilt tram to the new length-based budget: skirts to the street, a detailed roof and sides, and Dublin's and Dubai's own noses." },
  ],
  "proc-vehicle-american-440": [
    { date: "2027-01-01", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild Jupiter and No. 119 from their own photographs, with open cabs, lamp brackets, cowcatchers, new running gear and tenders." },
  ],
  "proc-vehicle-american-truck": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild a streamlined high-roof sleeper, narrow grille in a rounded chrome shell, clear doors, chrome guards, deep rims and a new van." },
  ],
  "proc-vehicle-amtrak-acela": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild a steeper windscreen, the bulging nose cover over a hidden coupler, the teal leaf shapes, and detailed cars." },
  ],
  "proc-vehicle-amtrak-superliner": [
    { date: "2027-01-02", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with a detailed car end, real trucks, steps, fluting and grilles, and each side's own doors, for the coach and the sleeper.", budget: 16_000 },
  ],
  "proc-vehicle-animal-bus-knifeboard-omnibus": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Buses look too generic: rebuild its body with curved front quarters and rockers, street names on its boards, the rear door with iron rungs, the driver's apron." },
    { date: "2026-12-24", kind: "changed", by: "Claude Opus 5.6", prompt: "From afar the windows should be drawn in the plain dark glass every distant model uses." },
  ],
  "proc-vehicle-animal-bus-paris-omnibus": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Buses look too generic: rebuild its body with the bellied side, the rail sweeping up to the rear, the curving stair and the real route boards." },
    { date: "2026-12-24", kind: "changed", by: "Claude Opus 5.6", prompt: "From afar the windows should be drawn in the plain dark glass every distant model uses." },
  ],
  "proc-vehicle-animal-bus-stagecoach": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Buses look too generic: rebuild it as the egg-shaped Concord coach, slung on leather braces, with curved boots, gold scrolls and roll-up curtains." },
  ],
  "proc-vehicle-animal-bus-wagonette": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Buses look too generic: rebuild its body with waisted seat ends stepping up to the rear, a thin fringed canopy, big lamps and an upswept dash." },
  ],
  "proc-vehicle-animal-rail-budweis-coach": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild the Hannibal coach with flared leather hoods, sagging aprons, heavy C-springs and a round belly." },
  ],
  "proc-vehicle-animal-rail-budweis-wagon": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with low staked sides leaning outward, open ends, close-set wheels and timber beams under the deck." },
    { date: "2026-12-23", kind: "changed", by: "Claude Opus 5.6", prompt: "Widen the wheel treads so the whole rail head lies under them." },
  ],
  "proc-vehicle-animal-rail-mine-tub": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild the tub with its rounded bottom, riveted frame, humped ends and ribbed wheels." },
    { date: "2026-12-23", kind: "changed", by: "Claude Opus 5.6", prompt: "Widen the wheel treads so the whole rail head lies under them." },
  ],
  "proc-vehicle-animal-rail-trolley": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its thin sheet platform in a steel edge, black frame bars and eight-hole wheels." },
    { date: "2026-12-23", kind: "changed", by: "Claude Opus 5.6", prompt: "Widen the wheel treads so the whole rail head lies under them." },
  ],
  "proc-vehicle-animal-tram-bobtail": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Trams look too generic: redraw it as Manchester's 1877 horsecar with its round yellow dash, curved lettered lower panel, red panels and hooded roof." },
  ],
  "proc-vehicle-animal-tram-closed": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Trams look too generic: redraw it as Doebeln's museum car 1 with its round claret dash and gold 1, three wide windows, crest, lettering and bowed roof." },
    { date: "2026-12-24", kind: "changed", by: "Claude Opus 5.6", prompt: "From afar the windows should be drawn in the plain dark glass every distant model uses." },
  ],
  "proc-vehicle-animal-tram-double-deck": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Trams look too generic: redraw it as Victor Harbor's car 4 with its emblem, the stair across the front, yellow rails, eight windows and decency boards." },
  ],
  "proc-vehicle-animal-tram-toastrack": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Trams look too generic: redraw it as Douglas car 45 with its numbered red dash, scalloped canopy, curved posts, slatted benches and grey skirt." },
  ],
  "proc-vehicle-bbo-214": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild 12.10 with deflectors ahead of the smokebox, a stepped apron with hooded lamps, heavy red rods and a riveted tender." },
  ],
  "proc-vehicle-bell-206": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it from its photographs and three-view drawing." },
  ],
  "proc-vehicle-blackpool-balloon": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Trams look too generic: rebuild it with its own front, side and rear shapes (streamlined ends, curved corner glasses, roof windows, centre door)." },
  ],
  "proc-vehicle-blue-bird-vision": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Buses look too generic: rebuild it with its own front, side and rear shapes (low hood with a silver grille, lamp caps, crossover mirrors, stop arm, emergency door)." },
    { date: "2026-12-22", kind: "changed", by: "Claude Opus 5.6", prompt: "Correct the length to the photographed bus with twelve windows (11.3 m)." },
  ],
  "proc-vehicle-blue-train-24": [
    { date: "2027-01-02", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with recessed folding doors, air conditioners on the roof's curve, the kitchen's flush door, real end walls and a clearer blue." },
  ],
  "proc-vehicle-bmo-double-deck-coach": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild it with a smoothly curved roof, heavy sprung bogies, light blue paint and photographed ends." },
  ],
  "proc-vehicle-boeing-737": [
    { date: "2027-01-02", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the nose, cockpit windows, doors, engines, wings, gear and airline liveries measured from photographs.", budget: 10_000 },
  ],
  "proc-vehicle-boeing-747": [
    { date: "2027-01-02", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the upper deck, cockpit panes, both window rows, cranked wing, winglets, engines and airline liveries measured from a three-view and photographs.", budget: 10_000 },
  ],
  "proc-vehicle-br-9f": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The confirmed models drawn without reference photographs should look like the real ones: redraw it from photographs as 92203 and 92220 with their tenders." },
  ],
  "proc-vehicle-br-class-142": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild the black visor over three framed panes, wide lamp housings, no buffers, glazed folding doors, sprung axles and six paints." },
  ],
  "proc-vehicle-br-class-158": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild the deep black gangway, rectangular lamp units, one-piece valance, oval door windows, full underfloor and both paints." },
  ],
  "proc-vehicle-br-class-37": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The confirmed models drawn without reference photographs should look like the real ones: redraw it from photographs as D6712, 37 263 and 37 019, with its bonnet noses and bogies." },
  ],
  "proc-vehicle-br-class-378": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest trains should look like their photographs: rebuild it with its black glass front with the emergency door, angular lamps, windows and doors." },
  ],
  "proc-vehicle-br-class-390": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild the short, steep, domed cab with teardrop lamps, each livery's own paint, and its own skirts, roof, doors and tilting bogies." },
  ],
  "proc-vehicle-br-class-47": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The confirmed models drawn without reference photographs should look like the real ones: redraw it from photographs as D1705, 47 401 and 47 828, with its own front, roof and bogies." },
  ],
  "proc-vehicle-br-class-55": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The confirmed models drawn without reference photographs should look like the real ones: redraw the Deltic from photographs as D9009 and 55 019, with its high bonnet noses and bogies." },
  ],
  "proc-vehicle-br-class-66": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The confirmed models drawn without reference photographs should look like the real ones: redraw it from photographs as 66001, 66501 and 66701, with its own front, ribbed sides and bogies." },
  ],
  "proc-vehicle-br-class-800": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its blunt tall nose, slanted lamp units, small cab window and both liveries' sweeps." },
  ],
  "proc-vehicle-br-class-86": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The confirmed models drawn without reference photographs should look like the real ones: redraw it from photographs as 86 261 and 86228, with its domed cab roofs, one pantograph and spring bogies." },
  ],
  "proc-vehicle-br-hst": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest trains should look like their photographs: rebuild it with the short wedge nose, the photographed paints and the Mark 3 coaches." },
  ],
  "proc-vehicle-br-ic225": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest trains should look like their photographs: rebuild it with the raked wedge and blunt end of the Class 91, the Mark 4 coach and the driving van trailer." },
  ],
  "proc-vehicle-br-mk1-coach": [
    { date: "2027-01-02", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the curved sides, sliding window lights, gangway ends, roof ventilators, bogies and each coach's own door layout measured from photographs.", budget: 16_000 },
  ],
  "proc-vehicle-bristol-lodekka": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Buses look too generic: rebuild it with its own front, side and rear shapes (half cab, bonnet, open rear platform)." },
    { date: "2026-12-24", kind: "changed", by: "Claude Opus 5.6", prompt: "From afar the windows should be drawn in the plain dark glass every distant model uses." },
  ],
  "proc-vehicle-budd-rdc": [
    { date: "2026-12-31", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild the RDC-1 and RDC-2 with recessed end doors, deep steel ribs, the roof radiator housing and photographed road names." },
  ],
  "proc-vehicle-bus-1": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Buses look too generic: rebuild it after its own drawing (dropped driver's window, unequal windows, one diagonal between blue and mint, stepped tail)." },
  ],
  "proc-vehicle-bussing-d2u": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Buses look too generic: rebuild it with its own front, side and rear shapes (visor over the windscreen, chrome grille bars, three-leaf rear door)." },
    { date: "2026-12-24", kind: "changed", by: "Claude Opus 5.6", prompt: "From afar the windows should be drawn in the plain dark glass every distant model uses." },
  ],
  "proc-vehicle-cabin-classic": [
    { date: "2027-01-02", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it as the twelve-sided red and ivory cabin of 1928 with its roof, hanger and eight-wheel carriage measured from photographs.", budget: 8_000 },
  ],
  "proc-vehicle-cablecar-cabin": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it as the Ulriken car, with a short rounded body, red hoops and a cranked hanger arm." },
  ],
  "proc-vehicle-cd-110": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild louvred door panels, upright or stacked lamps, the cream band on the hoods only, recessed cab doors, rails, and DC and AC roofs." },
  ],
  "proc-vehicle-cd-130": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild it with a raised lamp moulding, hooded headlamp, light framed windscreens, square buffers and separate 123 and 130 bodies." },
  ],
  "proc-vehicle-cd-140": [
    { date: "2027-01-02", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it as the photographed E 499.004 with its curved silver whiskers, wrapped windscreens, slotted plough, red pantographs and full bogies.", budget: 16_000 },
  ],
  "proc-vehicle-cd-150": [
    { date: "2026-12-24", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild the 150 and 151 with the real nose, bogies and roof, each livery painted and numbered after its own photograph." },
  ],
  "proc-vehicle-cd-163": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the model from the photographs with the current rules, and add a much more detailed max level of detail above it as a proof of concept." },
  ],
  "proc-vehicle-cd-169": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild the trapezoid cab windows, one full-width framed windscreen, arched skirt, ribbed lamp band, roof grilles and lettering." },
  ],
  "proc-vehicle-cd-180": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild the 180's silver panoramic cab and three bars, the 181/182's large roof lamp and lamp bar, sprung bogies, and a joined plough." },
    { date: "2026-12-23", kind: "changed", by: "Claude Opus 5.6", prompt: "Paint the CD 182 in the photographed two greens of 182 168-5 instead of the native drawing's yellow." },
  ],
  "proc-vehicle-cd-230": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild it with panoramic wraparound windscreens, fine side louvres, insulators and switchgear on the roof, and give the 242 its own steel body." },
  ],
  "proc-vehicle-cd-263": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the body it shares with the CD 163 from the photographs: skirt, roof, cabs, doors, underframe and pantographs." },
  ],
  "proc-vehicle-cd-380": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Trains look too generic: rebuild it from photographs with its own front, side and rear shapes (split black mask, stepped cheeks, sloped roof edges)." },
    { date: "2026-12-22", kind: "changed", by: "Claude Opus 5.6", prompt: "Mark its windscreen and door windows as glass, so that they reflect the sky." },
  ],
  "proc-vehicle-cd-451": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its rounded screens, tear-drop lamps, light blue paint and each side's own doors, windows and louvres." },
  ],
  "proc-vehicle-cd-460": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it from photographs of the sets in its paints." },
  ],
  "proc-vehicle-cd-470": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its stacked round lamps, plough, roof louvres and trailer." },
  ],
  "proc-vehicle-cd-471": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its single tall windscreen, separate round lamps, smooth dome and each car's own layout; the blue paint gets the later face." },
  ],
  "proc-vehicle-cd-640": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with curved white wings beside a parallel windscreen, flush lamps, a slanted cab window, low roof units and the lettering and windows of each class." },
  ],
  "proc-vehicle-cd-680": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its rounded nose, almond lamps, curved skirts and the photographed cars." },
  ],
  "proc-vehicle-cd-704": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with square louvred hoods, a cab under a wide sheet roof, stepped end plates and full running gear." },
  ],
  "proc-vehicle-cd-710": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with tall louvred hoods, a leaning cab window band under a thin visor roof and three open sprung axles." },
  ],
  "proc-vehicle-cd-714": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its low narrow hoods, wide tall cab, flat red roof and broad white arrow." },
  ],
  "proc-vehicle-cd-742": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest trains should look like their photographs: rebuild it with its tall chamfered hoods, short cab with three windows, side doors and end boxes." },
    { date: "2026-12-23", kind: "changed", by: "Claude Opus 5.6", prompt: "The red tail lamps should light in the game again." },
    { date: "2026-12-24", kind: "changed", by: "Claude Opus 5.6", prompt: "The CD 743's exhaust smoke should leave its chimney, not a point in the air above it." },
  ],
  "proc-vehicle-cd-749": [
    { date: "2026-12-24", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild the 749 with the curved brow, the ribbed sides, the slotted plough and three photographed engines." },
  ],
  "proc-vehicle-cd-750": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild it with a wrapped windscreen frame, a free top lamp, six portholes, ribbed sides and each version's own exhausts." },
    { date: "2026-12-24", kind: "changed", by: "Claude Opus 5.6", prompt: "The exhaust smoke lost in the redraw should come back: give it off from the exhausts again." },
  ],
  "proc-vehicle-cd-771": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its tall narrow end louvres, separate side grilles, rounded cab roof and bogies." },
  ],
  "proc-vehicle-cd-781": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild each side's own large windows, the tall three-panel radiator shutter, wide pillars round the windscreens and deep grey sprung bogies." },
  ],
  "proc-vehicle-cd-810": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Trains look too generic: rebuild it from photographs with its own front, side and rear shapes (flat riveted face, lamp boxes, folding doors, roof ventilators)." },
  ],
  "proc-vehicle-cd-812": [
    { date: "2027-01-02", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the windscreen down to the silver mask, correct lamps, an open underframe and the control trailer's own windows and doors." },
  ],
  "proc-vehicle-cd-814": [
    { date: "2026-12-31", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it from both ends of 814 060 with the green hump and yellow bowl, narrow cab windows, bulged apron and set-back front panel." },
  ],
  "proc-vehicle-cd-841": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with a nose leaning back over a rounded bulge, a skirt wrapped round the coupling recess, roof fairings growing out of the roof, and new doors and bogies." },
  ],
  "proc-vehicle-cd-842": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with larger windscreens close to the door, a domed cab with the lamp faired in, a curved snowplough, plate buffers and a ribbed roof with exhaust smoke." },
  ],
  "proc-vehicle-cd-843": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its two windscreens, round lamps, bogies and its driving trailer's own cab." },
  ],
  "proc-vehicle-cd-844": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its egg-round nose, almond lamps, ribbed bumpers beside an open coupler bay and the real lettering." },
  ],
  "proc-vehicle-cd-847": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with a taller rounded face, swept lamp units round the corners, a white side at the front bogie and separate tanks, pipes and aerials on the roof." },
  ],
  "proc-vehicle-cd-cargo-744": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with bevelled hood ends, a curved dark plough, slim lamp wedges, coil-sprung bogies, one glazed cab band and guard plates on the walkway." },
  ],
  "proc-vehicle-cd-cargo-habbillns": [
    { date: "2027-01-02", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the sliding walls, ribbed ends, locking gear, roof, sole bars, bogies and lettering measured from photographs.", budget: 16_000 },
  ],
  "proc-vehicle-cd-comfortjet": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its upright two-pane front, a V-shaped grille, a small cab window, separate buffers and hoses, a slatted roof and its coach layouts." },
  ],
  "proc-vehicle-cd-green-white-coach": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild the green-white coaches with slim rounded windows, sprung bogies, black gangways and the photographed lettering." },
  ],
  "proc-vehicle-cd-y-coach": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Trains look too generic: rebuild it from photographs with its own front, side and rear shapes (rubber gangway rollers, high roof arch, framed windows, folding doors)." },
  ],
  "proc-vehicle-chairlift-chair": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild a holed plate beam, a sweeping hanger arm, a frame bent in large curves, and a see-through bubble closing to the seat edge." },
  ],
  "proc-vehicle-cistern-semi-truck": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it as the photographed 2020 MAN TGS with a polished five-dome tank trailer; the year follows the cab." },
  ],
  "proc-vehicle-citroen-h-van": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild it with a wedge nose, ribbed panels, round wings, taller rubber-framed windows and small round tail lamps." },
  ],
  "proc-vehicle-ciwl-car": [
    { date: "2027-01-02", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with vestibules set back under the roof, oval door windows, serif brass lettering, a new crest and swan-neck bogies." },
  ],
  "proc-vehicle-concorde": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "A player asked for Concorde: rebuild the draft from photographs with the ogee wing, paired box nacelles, the visor over a drooping nose, the filleted fin and the British Airways and Air France liveries." },
    { date: "2026-12-29", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Rebuild Concorde with the newest skills: a visor that sinks into the drooping nose, the upright windscreen, a cambered wing, open intakes, detailed landing gear and the British Airways livery of 1984." },
  ],
  "proc-vehicle-cp-2240": [
    { date: "2026-12-23", kind: "created", by: "Claude Opus 5.6", prompt: "Add the CP 2240 three-car regional electric unit of Portugal." },
  ],
  "proc-vehicle-cp-2300": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its raked face in a thick red frame, a cab door behind the front and two-leaf doors with tall windows." },
  ],
  "proc-vehicle-cp-2500": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Rebuild the inbox models with the updated skills: its own bowed face, wrapped stripes, paired lamps, grilles, bogies and roof, measured on photographs." },
    { date: "2026-12-22", kind: "changed", by: "Claude Opus 5.6", prompt: "Stand the wheels on the rail: their treads reached 1 cm below it." },
  ],
  "proc-vehicle-cp-3400": [
    { date: "2026-12-22", kind: "created", by: "Claude Opus 5.6", prompt: "Add the CP 3400 electric unit of the Porto suburban lines." },
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Rebuild the inbox models with the updated skills: its own moulded face, coupler, cab window, side details, roof units and gangway ends, measured on photographs." },
  ],
  "proc-vehicle-cp-3500": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its sloping face, its own bogies and each car's own doors, windows and roof." },
  ],
  "proc-vehicle-cr-25t-coach": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with low rounded air-conditioning units let into an arched roof, a deep skirt with slanted ends, tall end doors and each side's own window layout." },
  ],
  "proc-vehicle-cr-blue-arrow": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with upright rounded windscreens in a deep grey canopy, a broad navy band, the large Guangshen lettering, long window bands on the coaches, and new roofs, skirts and bogies." },
  ],
  "proc-vehicle-cr-c70-wagon": [
    { date: "2027-01-01", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild the C70 and P70 with pressed wall panels, framed hatches, sunken doors, whole lettering, new bogies and brake gear." },
  ],
  "proc-vehicle-cr-china-star": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with one windscreen in a wide grey surround, clear almond lamps, a smooth blue bowl over a rounded bill, the real emblem and a black window ribbon." },
  ],
  "proc-vehicle-cr-cr200j": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it as two real versions, green and white, each with its own nose, lamps, bands, roof and cars." },
  ],
  "proc-vehicle-cr-cr300af": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its long rounded nose, slanted lamps, curved bands and each car's own doors and windows." },
  ],
  "proc-vehicle-cr-cr300bf": [
    { date: "2026-12-31", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it as set 5038 with its wide, low windscreen, drop-shaped cab window in a slim gold wing, slanted lamps and grey plough." },
  ],
  "proc-vehicle-cr-cr400af": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with a large high windscreen, a thin red line round the grey panel, a round cap, one tapering red wedge, a repainted ribbon livery, and new skirts, roof and bogies." },
  ],
  "proc-vehicle-cr-cr400bf": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with a blunt upright nose hatch, a drop-shaped cab window in the golden wing, deep skirts open only at the bogies, and new windows, doors, lettering, roof and pantographs." },
  ],
  "proc-vehicle-cr-cr450af": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild its folded nose with the arrow and lamp panel under one red line, the tapering canopy, and its own skirts, doors, roof and bogies." },
  ],
  "proc-vehicle-cr-cr450bf": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its bounded windscreen canopy, large headlamps, forward window wedge and deep skirts." },
  ],
  "proc-vehicle-cr-crh1a": [
    { date: "2026-12-31", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with its steep, blunt nose, lamps in the dark mask, low plough apron and the pantographs on the second car from each end." },
  ],
  "proc-vehicle-cr-crh1e": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild the short blunt nose with a split coupler cover, slanted lamp units, the CRH swirl, an unbroken window band and a smooth roof." },
  ],
  "proc-vehicle-cr-crh2a": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild a shorter, steeper nose blending into the body, the deep blue crescent under the glass, the CRH mark and lettering, and new cars." },
  ],
  "proc-vehicle-cr-crh2e": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with a raised cab over hollowed flanks, a wide coupler cap, a flared skirt, the CRH mark and lettering, and each car's own windows and doors." },
  ],
  "proc-vehicle-cr-crh2g": [
    { date: "2027-01-02", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the long nose, grey mask, lamp units, paint strokes, framed doors, roof units and skirts measured from photographs.", budget: 16_000 },
  ],
  "proc-vehicle-cr-crh380a": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest trains should look like their photographs: rebuild it with the round bullet nose, oval windscreen, silver field and deep skirts." },
  ],
  "proc-vehicle-cr-crh380am": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its full rounded nose in place of the flat panels, an oval windscreen and each car's own sides." },
  ],
  "proc-vehicle-cr-crh380b": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with a compact oval windscreen, slanted lamp units, a tapering front side window, a round coupler cover over a white lip, deep skirts and the CRH lettering." },
  ],
  "proc-vehicle-cr-crh380cl": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with a blunter nose, a flared skirt, oval door windows and the dome on its roof." },
  ],
  "proc-vehicle-cr-crh380d": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with a fuller, rounder nose, long slanted lamp units in the dark cab window field, a white arch beside the windscreen, the CRH mark and deep skirts." },
  ],
  "proc-vehicle-cr-crh3a": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its bulbous coupler cover, small windscreen, flared skirt and each car's own doors and windows." },
  ],
  "proc-vehicle-cr-crh3c": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with a smaller oval windscreen with a clear lower pane, slanted lamp units with louvres, a tapering cab side window, and new doors, skirts, lettering and roof." },
  ],
  "proc-vehicle-cr-crh5a": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with a nose flush with the body, a blunt split coupler cover, short curved lamps, the leading bogie uncovered, and the roof fairings with their grilles." },
  ],
  "proc-vehicle-cr-crh5g": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with a compact windscreen, tall dark lamps, the Hexie name between them, a smooth lower body, photographed doors and windows, and a new roof and bogies." },
  ],
  "proc-vehicle-cr-crh6a": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with a flatter nose cap with a smooth rounded joint, a slanted cab side window, a low skirt with a front plough, and new windows, doors, roof and bogies." },
  ],
  "proc-vehicle-cr-crh6f": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with a long sloping nose with an upright egg-shaped cover, a flared skirt, a tall cab door, the blue and orange swoosh, louvred skirts and a long roof fairing." },
    { date: "2026-12-25", kind: "changed", by: "Claude Opus 5.6", prompt: "Make the small speed and length inscription read in the right order on both sides." },
  ],
  "proc-vehicle-cr-df11": [
    { date: "2027-01-02", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the raked face, lamps, paint bands, side grilles, roof fans and exhausts, and six-wheel bogies measured from photographs.", budget: 16_000 },
  ],
  "proc-vehicle-cr-df12": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild it with open V stripes and Dongfeng script, the cab close behind the front, tall radiator shutters and full bogies." },
    { date: "2026-12-24", kind: "changed", by: "Claude Opus 5.6", prompt: "The exhaust smoke lost in the redraw should come back: give it off from the exhausts again." },
  ],
  "proc-vehicle-cr-df4": [
    { date: "2026-12-24", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild the DF4 as the photographed DF4B 2480 and 1787, with the bulging cab, the wrapped windows and the curved yellow band." },
  ],
  "proc-vehicle-cr-df8b": [
    { date: "2026-12-31", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it as 5620 with tall louvres through the cream band, the arched roof hood, a headlamp set in the dome and lower side walls." },
  ],
  "proc-vehicle-cr-hxd1": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild it as HXD1 0151 with a folded cab, open lower front, chevron plough, large silver side panels and deep bogies." },
  ],
  "proc-vehicle-cr-hxd2": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild HXD2 0021 with slanted roof grilles, headlights sunk in the brow, a curved lamp panel, an open front beam and wider bogie spacing." },
  ],
  "proc-vehicle-cr-hxd3c": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild the HXD3C with the raked flat windscreen, tall edge lamps, scoop plough and detailed bogies of engine 0736." },
  ],
  "proc-vehicle-cr-hxd3d": [
    { date: "2026-12-31", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it as 0080 with red roof louvres and insulators, a raised headlamp housing, the large emblem panel and measured bogies." },
  ],
  "proc-vehicle-cr-hxn5": [
    { date: "2027-01-01", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the wide gabled radiator, lamps set into the sloped brow, deep sprung bogies, air tanks and corrected bogie spacing." },
  ],
  "proc-vehicle-cr-js": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild the JS as engine 6500 with its bolted smokebox, spreading pilot, boiler pipes, firebox sides and a new tender." },
  ],
  "proc-vehicle-cr-qj": [
    { date: "2026-12-24", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild the QJ with the open deflectors, the set-back smokebox, the slotted pilot and full running gear, as QJ 7161." },
  ],
  "proc-vehicle-cr-ss1": [
    { date: "2027-01-02", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the leaning face, arched emblem, full number plates, louvred roof hoods, raised bands, red pilot and sprung bogies.", budget: 16_000 },
  ],
  "proc-vehicle-cr-ss4": [
    { date: "2027-01-02", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the creased leaning face, railway emblem, open red pilot, raised skirt, full roof equipment and bogies.", budget: 16_000 },
  ],
  "proc-vehicle-cr-ss8": [
    { date: "2027-01-01", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the creased, undercut face, a sloping skirt joined to the plough, dark roof panels and the real roof equipment." },
  ],
  "proc-vehicle-cr-sy": [
    { date: "2027-01-01", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild the engine and tender from measured photographs, with its own boiler, cab, smokebox front, running gear and number." },
  ],
  "proc-vehicle-cruise-ferry": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it as M/S Amorella, with one raked front, a full-width bridge, grouped windows and a raked funnel." },
  ],
  "proc-vehicle-csd-386": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The confirmed models drawn without reference photographs should look like the real ones: redraw the one-off streamliner 386.001 from its side drawing and period photographs, with its arrow stripes, open motion and tender." },
  ],
  "proc-vehicle-csd-433-0": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The confirmed models drawn without reference photographs should look like the real ones: redraw it from photographs as 433.049 and 433.001." },
  ],
  "proc-vehicle-csd-456-0": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The confirmed models drawn without reference photographs should look like the real ones: redraw it from a dimensioned drawing and period photographs of 456.025; correct its size, weight, power, speed and year." },
  ],
  "proc-vehicle-csd-475-1": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The confirmed models drawn without reference photographs should look like the real ones: redraw it from photographs as 475.179 with its tender, at its real length." },
  ],
  "proc-vehicle-csd-477-0": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The confirmed models drawn without reference photographs should look like the real ones: redraw it from photographs as 477.043, at its real length." },
  ],
  "proc-vehicle-csd-498-1": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The confirmed models drawn without reference photographs should look like the real ones: redraw it from photographs as 498.106 with its tender." },
  ],
  "proc-vehicle-csd-556-0": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The confirmed models drawn without reference photographs should look like the real ones: redraw it from photographs as 556.0506 with its tender, at their real lengths." },
  ],
  "proc-vehicle-csd-636": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The confirmed models drawn without reference photographs should look like the real ones: redraw the Mallet from photographs of its Hungarian and Yugoslav sisters, with its four cylinders and tender; correct its weight." },
  ],
  "proc-vehicle-csd-balm": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it as a short bogie trailer with its own ends, doors, windows and paint, 18.5 m long." },
  ],
  "proc-vehicle-csd-bam": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild its broadly rounded ends, domed roof, grey apron, larger frameless windows, gangway plates and photographed lettering." },
    { date: "2026-12-23", kind: "changed", by: "Claude Opus 5.6", prompt: "Give the Bam the 88 seats painted on its side instead of the estimated 60." },
  ],
  "proc-vehicle-csd-bdmtee": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild the Bdmtee with rounded bright-framed windows, tall door panes by the joint and deep sprung bogies." },
  ],
  "proc-vehicle-csd-classic-green-coach": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild it with rounded bright window frames, full bogies, domed green ends, a rubber gangway, yellow steps and photographed lettering." },
  ],
  "proc-vehicle-csd-dsk": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it from photographs of its own type, with its duckets, end platform, railings and stove chimney." },
  ],
  "proc-vehicle-csd-m112": [
    { date: "2027-01-02", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the tall chimney, domed boiler, open cab, boarded luggage room, footboards and moving valve gear measured from photographs.", budget: 16_000 },
  ],
  "proc-vehicle-csd-m131": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with flat ends, chrome lamps, a drum headlamp, a clean roof, new windows and full running gear." },
  ],
  "proc-vehicle-csd-m240": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its rounded ends, wrapping windscreens, domed lamps, ivory and red paint and new bogies." },
  ],
  "proc-vehicle-csd-m296": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild two different ends as on the real cars, the big round roof lamp, paired lower lamps, slatted intakes, roof gear and bogies." },
  ],
  "proc-vehicle-csd-t499": [
    { date: "2026-12-31", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild the Kyklop with its arched roof, tall windscreens, single large headlamp, yellow louvres, ribbed blue sides and grey bogies." },
  ],
  "proc-vehicle-csd-t679-0": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it as T 679.019, with its rounded nose, wrap-round cab windows, cream cab, curved point and brown band." },
    { date: "2026-12-23", kind: "changed", by: "Claude Opus 5.6", prompt: "The red tail lamps should light in the game again." },
  ],
  "proc-vehicle-cta-5000": [
    { date: "2027-01-02", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the swept front, recessed end door, wide windscreens, brushed steel sides, red-framed trucks and underfloor boxes measured from photographs.", budget: 16_000 },
  ],
  "proc-vehicle-curitiba-biarticulado": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Buses look too generic: rebuild it with its own front, side and rear shapes (black hood and triangular lamps, slanted cab window, five high doors, rounded rear window)." },
  ],
  "proc-vehicle-db-101": [
    { date: "2027-01-02", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the flat raked face, two-pane windscreen, corner panels, open headstock, roof slopes and bogies measured from photographs.", budget: 16_000 },
  ],
  "proc-vehicle-db-103": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild it with an egg-shaped nose, a wrapped windscreen, two louvre rows and 103 237-4, 228-3 and 233-3 each in its own state." },
  ],
  "proc-vehicle-db-111": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its wide flat face, third lamp and lettered badge below the windscreen, and short two-panel grilles." },
  ],
  "proc-vehicle-db-120": [
    { date: "2027-01-02", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the kinked face, tight brow, chamfered upper sides, filter bays, rail guards and sprung bogies measured from photographs.", budget: 16_000 },
  ],
  "proc-vehicle-db-212": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its nearly full-width hoods, louvred doors, thin arched cab roof and new bogies." },
    { date: "2026-12-23", kind: "changed", by: "Claude Opus 5.6", prompt: "The red tail lamps should light in the game again." },
  ],
  "proc-vehicle-db-218": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild it with a free-standing top lamp, a lettered DB emblem, one flush window band, a creased face and each engine's own exhausts." },
    { date: "2026-12-24", kind: "changed", by: "Claude Opus 5.6", prompt: "The exhaust smoke lost in the redraw should come back: give it off from the exhausts again." },
  ],
  "proc-vehicle-db-423": [
    { date: "2026-12-31", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with its sunk grey mask, oval corner lamps, open coupler recess, three wide double doors a side and S-Bahn Rhein-Main lettering." },
  ],
  "proc-vehicle-db-470": [
    { date: "2026-12-28", kind: "created", by: "Claude Opus 5.6", prompt: "Add the DB class 470, the three-car electric unit of the Hamburg S-Bahn." },
    { date: "2027-01-01", kind: "changed", by: "Claude Opus 5.6", prompt: "It starts too slowly and struggles on gentle hills: let the game work out its acceleration from its power and weight." },
  ],
  "proc-vehicle-db-472": [
    { date: "2027-01-01", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the sharp-edged face, large third lamp, cut-out coupler bay, framed windows and new bogies with collector shoes." },
  ],
  "proc-vehicle-db-474": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild the sloping silver apron, the red hump with the DB logo rising into the windscreen, a round top headlight, and new sides and roof." },
    { date: "2027-01-01", kind: "changed", by: "Claude Opus 5.6", prompt: "It starts too slowly and struggles on gentle hills: let the game work out its acceleration from its power and weight." },
  ],
  "proc-vehicle-db-628": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Trains look too generic: rebuild it from photographs with its own front, side and rear shapes (raked one-piece windscreen, lamp band, low skirt, wide doors)." },
  ],
  "proc-vehicle-db-642": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with an arched cab side window, a deep grey dome over a wide windscreen, slim red pillars, new lamps and an open coupler." },
  ],
  "proc-vehicle-db-650": [
    { date: "2027-01-02", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with clear slanted window posts, wide shrouded buffers, an open coupler bay, double lamps and both paints from photographed cars." },
  ],
  "proc-vehicle-db-dosto": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest trains should look like their photographs: rebuild the double-deck coach and its driving trailer with the real section, window rows, doors and cab." },
  ],
  "proc-vehicle-db-e10": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild the blunt front with rounded panes and three round lamps, slatted ventilators on both sides, and a real roof, foot and bogies." },
  ],
  "proc-vehicle-db-ice4": [
    { date: "2026-12-31", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with its blunt nose, framed lamp panels with slats, arched bogie fairings, stepped roof and photographed sets 9026 and 9034." },
  ],
  "proc-vehicle-db-silberling": [
    { date: "2026-12-27", kind: "created", by: "Claude Opus 5.6", prompt: "Add the Silberling, the silver commuter coach once seen all over Germany." },
    { date: "2026-12-27", kind: "changed", by: "Claude Opus 5.6", prompt: "Offer the Silberling in mint green and in traffic red too." },
  ],
  "proc-vehicle-db-ic-coach": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with a dark grey end wall between white corners, rubber gangway tubes, square buffers, each type's own windows, doors and steps, and real MD 36 bogies." },
  ],
  "proc-vehicle-db-ice-t": [
    { date: "2026-12-24", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with a short egg-shaped nose with a raised brow, a compact oval windscreen, an unbroken red band, a tall coupler hatch, and new doors, roof, skirts and bogies." },
    { date: "2026-12-25", kind: "changed", by: "Claude Opus 5.6", prompt: "Nothing should show through or flicker at the open doors: give the door leaves an inner face." },
  ],
  "proc-vehicle-db-ice2": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with the real rounded head on power car and driving trailer, and each car's own window band and doors." },
  ],
  "proc-vehicle-db-ice3": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with a rounder nose with an oval windscreen, a curved cab window, narrow lamp units, oval door windows, a split coupler cover, skirts and roof units." },
  ],
  "proc-vehicle-db-v200": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild the V 200 with two windscreens, grilled ovals over the lamps, a blue-grey skirt and the lettering of V 200 007." },
    { date: "2026-12-25", kind: "changed", by: "Claude Opus 5.6", prompt: "Paint the orient red engine's upper sides and roof silver white, as on its photograph." },
  ],
  "proc-vehicle-db-vt98": [
    { date: "2027-01-02", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with flattened buffers, the drum roof lamp, an overhanging domed roof, folding doors, class figures and its running gear." },
  ],
  "proc-vehicle-dhr-b-class": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild now No. 788, with inclined cylinders and full valve gear, a bulging saddle tank, the open cab and a rounded rear with railings." },
  ],
  "proc-vehicle-dmrc-rs1": [
    { date: "2027-01-02", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the curled front door over a real coupler, outside-hung doors, a ribbed roof with louvred units and new bogies." },
  ],
  "proc-vehicle-dnt-184-5": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild it with its upright face and overhanging brow, paired lamps, louvred roof, sprung bogies and the photographed green livery." },
  ],
  "proc-vehicle-doppelmayr-omega": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its barrel shell, one pane an end, two-leaf doors and bent hanger arm." },
  ],
  "proc-vehicle-dr-243": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild it with big round lamps in the band, one frame round both windscreens, open buffer beam, spring bogies and roof insulators." },
  ],
  "proc-vehicle-dr-52": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild the domed smokebox door, preheater box, bowed smoke deflectors, tall cylinder blocks, pipes and pumps, and the tub tender's bogies." },
  ],
  "proc-vehicle-dr-sbahn-berlin": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild it with two rounded windscreens, a red gable with its centre lamp, a rounded cream roof end and full bogies." },
  ],
  "proc-vehicle-dr-vt1816": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Trains look too generic: rebuild it from photographs with its own front, side and rear shapes (round dome nose, tapered cockpit, winged emblem, portholes)." },
  ],
  "proc-vehicle-drg-01": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild it with its shaped rods, plate frames, full pipework and boiler fittings, photographed deflectors and a riveted tender." },
  ],
  "proc-vehicle-drg-e18": [
    { date: "2027-01-02", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with semicircular cab ends, a projecting roof rim, white-rimmed buffers, the real roof equipment and sprung plate frames." },
  ],
  "proc-vehicle-drg-e94": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild it as E 94 192 with tall louvres, a pierced frame, heavy covered bogies and a deep roof visor." },
  ],
  "proc-vehicle-drg-svt877": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with a rounded nose with three panes, the violet band dipping behind them, oval lamps, bumper horns, and fewer, wider windows between cream panels." },
  ],
  "proc-vehicle-eas-open-wagon": [
    { date: "2027-01-02", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the ribbed sides, doors, end walls, sole bars, bogies, brake gear and lettering measured from photographs.", budget: 16_000 },
  ],
  "proc-vehicle-eir-fairy-queen": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild it with its slim copper-topped chimney, copper dome, big round cylinder drums, starred canopy and lettered splasher." },
  ],
  "proc-vehicle-emd-f40ph": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild the vee nose and two-pane cab front, number boards, wordmark, cab steps, four roof fans, rear platform and Blomberg trucks." },
    { date: "2026-12-24", kind: "changed", by: "Claude Opus 5.6", prompt: "The exhaust smoke lost in the redraw should come back: give it off from the exhausts again." },
    { date: "2026-12-24", kind: "changed", by: "Claude Opus 5.6", prompt: "From afar the cab windows should be plain, without the sky's reflection, and still show on the black cab." },
  ],
  "proc-vehicle-emd-f7": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest trains should look like their photographs: rebuild it with the bulldog nose, its side grilles, portholes and bogies." },
  ],
  "proc-vehicle-emd-gp9": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild the locomotive with faceted narrow hoods, swept number boards, cabinets, roof intakes and Blomberg trucks." },
  ],
  "proc-vehicle-emd-sd40-2": [
    { date: "2026-12-24", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild the SD40-2 with the real cab, hood, fans, trucks and railings, and the correct railway emblems." },
  ],
  "proc-vehicle-emd-sd70ace": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild the SD70ACe with its blunt humped nose, angled windscreens, heavy lettering and real trucks in all three paints." },
  ],
  "proc-vehicle-eurostar-373": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its short tall nose, bulging coupler hatch, slanted lamps, dark oval cap and both liveries." },
  ],
  "proc-vehicle-faccs-hopper-wagon": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its hopper on cut-out end plates, open discharge bays, railings, ladders and bogies." },
  ],
  "proc-vehicle-falls-hopper-wagon": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its folded hopper, open ends, platform and ladder, and each paint's own markings and number." },
  ],
  "proc-vehicle-ford-transit-mk1": [
    { date: "2026-12-24", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild the Transit with the rounded bonnet, the leaning sides and the short rear windows of the 1965 van." },
  ],
  "proc-vehicle-ge-es44ac": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild BNSF 5824, UP 5304 and CSX 795 with a curved plough, open steps, a deep tank with two reservoirs and solid CSX letters." },
  ],
  "proc-vehicle-ge-p42dc": [
    { date: "2027-01-02", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the faceted nose, curved stripes, readable lettering, a deep front skirt, both sides' grilles and real trucks." },
  ],
  "proc-vehicle-ge-v8": [
    { date: "2026-12-26", kind: "created", by: "Claude Opus 5.6", prompt: "Add the GE 2-C+C-2 V8 electric locomotive of Brazil." },
    { date: "2026-12-26", kind: "changed", by: "Claude Opus 5.6", prompt: "Add more liveries to the GE 2-C+C-2 V8." },
    { date: "2026-12-26", kind: "changed", by: "Claude Opus 5.6", prompt: "Add the red RFFSA livery and the Central do Brasil's blue and yellow Papo Amarelo to the GE 2-C+C-2 V8." },
  ],
  "proc-vehicle-glacier-express": [
    { date: "2026-12-24", kind: "changed", by: "Claude Opus 5.6", prompt: "From afar the panorama roof should be plain blue, without the sky's reflection." },
    { date: "2026-12-31", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with glass running from side into roof, the half Swiss cross, sloped roof edges and the real end wall and gangway." },
  ],
  "proc-vehicle-gm-scenicruiser": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Buses look too generic: rebuild it with its own front, side and rear shapes (raised deck with its own windscreen, fluted sides, tandem axles, greyhounds)." },
    { date: "2026-12-24", kind: "changed", by: "Claude Opus 5.6", prompt: "From afar the windows should be drawn in the plain dark glass every distant model uses." },
  ],
  "proc-vehicle-gondola-cabin": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild see-through glass over benches, a low red roof rim with a grey cap, a bent arm with rungs, a perforated floor and a working-looking grip." },
  ],
  "proc-vehicle-gwr-castle": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest trains should look like their photographs: rebuild it with the tapered Belpaire boiler, copper-capped chimney, splashers and tender of 4079 Pendennis Castle." },
  ],
  "proc-vehicle-habis-sliding-wall-wagon": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild three framed sliding walls with locking bars, set-back ends behind leaning posts, leaf-spring bogies and lettering." },
  ],
  "proc-vehicle-hadgs-hopper-wagon": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild its framed panels, X-braced hatches, single diagonals, curved roof, chutes, brake gear and full lettering." },
  ],
  "proc-vehicle-akn-vta": [
    { date: "2026-12-28", kind: "created", by: "Claude Opus 5.6", prompt: "Add the AKN VTA, the two-part diesel unit of the railway north of Hamburg." },
  ],
  "proc-vehicle-hankyu-9000": [
    { date: "2027-01-02", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the stepped roof edge over the face, square lamps in a grey panel, a tapered skirt and the real dark maroon." },
  ],
  "proc-vehicle-hha-dt1": [
    { date: "2026-12-28", kind: "created", by: "Claude Opus 5.6", prompt: "Add the two-car DT1 of the Hamburg U-Bahn." },
  ],
  "proc-vehicle-hha-dt2": [
    { date: "2026-12-27", kind: "created", by: "Claude Opus 5.6", prompt: "Add the two-car DT2 of the Hamburg U-Bahn, which looks much like the DT3." },
    { date: "2026-12-28", kind: "changed", by: "Claude Opus 5.6", prompt: "Add the version of the 1960s as well: the DT2 with the front it was built with." },
  ],
  "proc-vehicle-hha-dt3": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with both fronts redrawn with their signs, lamps, emblems and ribbed bumpers, corner windows, ribbed steel sides, roof ventilators and four bogies under the unit." },
  ],
  "proc-vehicle-hha-dt4": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with a raked cab with full-width glass, the wide red diagonal over a grey field, a tall crew window, lit signs, and new doors, windows and bogies." },
  ],
  "proc-vehicle-hong-kong-tram": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Trams look too generic: rebuild it with its own front, side and rear shapes (three-window bowed ends, teak sashes, route box, platform gates)." },
    { date: "2026-12-22", kind: "changed", by: "Claude Opus 5.6", prompt: "Correct the length and the wheelbase to the published figures (9 m, 2.6 m)." },
  ],
  "proc-vehicle-hydrofoil-ferry": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it as a Kometa hydrofoil." },
  ],
  "proc-vehicle-ice-1": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest trains should look like their photographs: rebuild it with its rounded nose, dipping red stripe, triangular cab window and the raised restaurant car." },
  ],
  "proc-vehicle-ikarus-260": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Buses look too generic: rebuild it with its own front, side and rear shapes (divided windscreen, black lamp panel, folding doors, full-width rear window)." },
  ],
  "proc-vehicle-ikarus-280": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Buses look too generic: rebuild it with its own front, side and rear shapes (divided windscreen, black lamp panel, four folding doors, black bellows)." },
  ],
  "proc-vehicle-ir-boxn-wagon": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild the BOXN and covered wagons with full doors and hinge beams, a rounded roof, wrapped stripes and cast bogies." },
  ],
  "proc-vehicle-ir-icf-coach": [
    { date: "2027-01-01", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the photographed sleeper, general and maroon coaches' own windows, doors and lettering, coil-spring bogies and real ends." },
  ],
  "proc-vehicle-ir-lhb-coach": [
    { date: "2027-01-02", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with each livery's real pattern and lettering, recessed doors with steps, FIAT bogies and the equipment under the floor." },
  ],
  "proc-vehicle-ir-memu": [
    { date: "2027-01-01", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with a steep V front, standing window cages, a cattle guard, recessed doorways with ladders and sprung bogies." },
  ],
  "proc-vehicle-ir-mumbai-emu": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with broad rounded white corners, single oval lamps far out, two panes round a wide pillar, a deep slatted guard and a second front for the newer train." },
  ],
  "proc-vehicle-ir-vande-bharat": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its long nose, black forehead, pointed lamps and each car's own windows and doors." },
  ],
  "proc-vehicle-ir-wag12b": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild the WAG-12B with the bright blue sides, upright plough, full lettering and detailed bogies of engine 60051." },
  ],
  "proc-vehicle-ir-wam4": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild the WAM-4 with the hooded twin headlight, rounded cab, wide louvres and deep bogies, as 21219 and 21206." },
  ],
  "proc-vehicle-ir-wap4": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild it as 22829 and 22726 with a raked barred face over a ledge, full lightning bolts, the crest, six side windows and eleven louvres." },
  ],
  "proc-vehicle-ir-wap5": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild it as 30164 with guarded rounded windscreens, Hindi side lettering between two louvres, white chin and full width cattle guards." },
  ],
  "proc-vehicle-ir-wap7": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild 39342 and 31014 with caged windscreens, a leaning face, a raked cab window and a deep cattle guard." },
    { date: "2026-12-24", kind: "changed", by: "Claude Opus 5.6", prompt: "The wheels should stand on the game's rails: draw them on the standard-gauge wheelset." },
  ],
  "proc-vehicle-ir-wdg4g": [
    { date: "2027-01-01", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with wide barred windscreens, tall radiator openings, leaning filter walls, deep sprung bogies and Hindi and English lettering." },
  ],
  "proc-vehicle-ir-wdm2": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild 16090 and 17182 with a rounded hood, a winged crest, a louvred grille, hooped corner rails and heavy three-axle bogies." },
  ],
  "proc-vehicle-ir-wdp4d": [
    { date: "2027-01-01", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the raked brow and peaked roof, two different cabs, flared radiators, deep bogies and a round-bellied tank." },
  ],
  "proc-vehicle-ir-wg": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild it as 10491 with a bolted silver smokebox front, stepped name board plates, a thicker boiler, tall maroon cylinder casings and full valve gear." },
  ],
  "proc-vehicle-ir-wp": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild a deep rounded nose with its star and sunken headlamp, narrow falling valances, tall cylinders with full Walschaerts gear and a new tender." },
  ],
  "proc-vehicle-irisbus-citelis": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Buses look too generic: rebuild it with its own front, side and rear shapes (one black screen field, leaf-shaped silver lamp housings, slanted tail louvres, round tail lamps)." },
  ],
  "proc-vehicle-irisbus-crossway-le": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Rebuild the inbox models with the updated skills: the Irisbus-era front, side, tail and doors from photographs, in photographed liveries where one exists." },
  ],
  "proc-vehicle-iryo-s109": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest trains should look like their photographs: rebuild it with its long pointed nose, dark windscreen and red paint." },
  ],
  "proc-vehicle-iveco-daily": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild it with a honeycomb grille joining both lamps, a dropped cab window and tall corner tail lamps." },
  ],
  "proc-vehicle-iveco-s-way": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild its cab with the deep windscreen, wrapped visor, swept-back lamps and five-bar grille, and new running gear on tractor and trailer." },
  ],
  "proc-vehicle-jnr-103": [
    { date: "2027-01-01", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with a photographed train per livery, the sunken windscreen, coupler and hoses, tall rounded door windows and sprung bogies." },
  ],
  "proc-vehicle-jnr-485": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with a round overhanging bonnet, the Hibari headboard, an upright winged emblem, a rounded lamp pod, new bogies and the full Red Express lettering." },
  ],
  "proc-vehicle-jnr-c57": [
    { date: "2026-12-27", kind: "created", by: "Claude Opus 5.6", prompt: "A player asked for the JNR C57, Japan's express Pacific; build it with its tender as C57 180 and C57 1." },
  ],
  "proc-vehicle-jnr-dd51": [
    { date: "2027-01-01", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with corrected hood and cab proportions, lamps in square housings, fitted end beams and frames and tanks below the walkway." },
  ],
  "proc-vehicle-jnr-ef66": [
    { date: "2027-01-02", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the keeled nose, hood and lamp housings measured from four locomotives, its three own bogies and crossed-arm pantographs." },
  ],
  "proc-vehicle-jnr-ohafu33": [
    { date: "2026-12-29", kind: "created", by: "Claude Opus 5.6", prompt: "Add the JNR OHaFu 33, Japan's steel passenger coach with a guard's compartment." },
  ],
  "proc-vehicle-jnr-c62": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild smoke deflectors that slope down to the beam, big open cylinders with full Walschaerts gear, dark Boxpok wheels and new pipework." },
  ],
  "proc-vehicle-jnr-d51": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild D51 51 with its long dome casing, pierced disc drivers, small deflectors and full pipework." },
  ],
  "proc-vehicle-alishan-shay": [
    { date: "2026-12-27", kind: "created", by: "Claude Opus 5.6", prompt: "Build the most iconic trains of Taiwan from photographs: the Alishan Forest Railway's geared Shay No. 25, with its three upright cylinders and moving line shaft on the right side." },
  ],
  "proc-vehicle-jr-e235": [
    { date: "2027-01-01", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the recessed panel in a round-cornered frame, the dotted fade, line signs and a different train for each livery." },
  ],
  "proc-vehicle-kintetsu-hinotori": [
    { date: "2027-01-01", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with a near-vertical chamfered nose, a wide coupler recess, the raised premium car, wine red paint and separate underfloor cases." },
  ],
  "proc-vehicle-legacy-covered-wagon": [
    { date: "2027-01-02", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild its three bodies (covered, refrigerated, sliding roof) with their doors, roofs, running gear and lettering measured from photographs.", budget: 16_000 },
  ],
  "proc-vehicle-legacy-heavy-wagon": [
    { date: "2027-01-02", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it as the ten-axle low loader with curved goosenecks, well deck, five-axle bogies and two booths measured from photographs.", budget: 16_000 },
  ],
  "proc-vehicle-lisbon-metro-ml95": [
    { date: "2027-01-02", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the wide windscreen, three-ledge bumpers, ribbed sides, bent door leaves, the tall cab door window and new bogies." },
  ],
  "proc-vehicle-metrans-sggmrss": [
    { date: "2027-01-01", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with curved sills, sprung bogies, a real middle joint, crash buffers and a 45 ft container." },
    { date: "2027-01-01", kind: "changed", by: "Claude Opus 5.6", prompt: "Retitle the wagon from Metrans to CD Cargo, whose photographed wagon and number it carries." },
  ],
  "proc-vehicle-ns-1300": [
    { date: "2027-01-02", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the shallow V face, wide cut-cornered buffers, curved skirt, full bogies and each livery's own lamps and pantographs.", budget: 16_000 },
  ],
  "proc-vehicle-ns-1700": [
    { date: "2027-01-02", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the folded nose, lipped screens, roof housings, heavy headstock and sprung bogies measured from photographs.", budget: 16_000 },
  ],
  "proc-vehicle-ns-3700": [
    { date: "2027-01-01", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild 3737 with the flared copper-capped chimney, swept smokebox sides, pumps and reversing rod, fluted rods and its own tender." },
  ],
  "proc-vehicle-ns-ddz": [
    { date: "2027-01-01", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the domed angular front, open coupler bay, stepped blue field, curved upper windows and a DD-AR front in yellow and grey." },
  ],
  "proc-vehicle-ns-icr-coach": [
    { date: "2027-01-02", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the doors and roof grille at their true ends, ribbed roof, folding steps, bogies and coach ends measured from photographs.", budget: 16_000 },
  ],
  "proc-vehicle-ns-mat54": [
    { date: "2027-01-01", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the blunt dog-head nose, wrapped windscreens, framed windows, two pantographs a cab car and each car's own layout." },
  ],
  "proc-vehicle-ns-sgm": [
    { date: "2027-01-01", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the curved face, the open coupler bay, the blue sweep to the roof and the photographed doors and windows." },
  ],
  "proc-vehicle-nyc-r160": [
    { date: "2027-01-02", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the cab face, lamps, destination signs, door and window rhythm, roof units and trucks measured from photographs.", budget: 16_000 },
  ],
  "proc-vehicle-obb-1099": [
    { date: "2027-01-01", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the riveted truss frame, rounded light-framed windscreens, drum headlamps, the lamp on the roof edge and a braced pantograph." },
  ],
  "proc-vehicle-obb-1110": [
    { date: "2027-01-02", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the folded face, ringed lamps, rimmed roof with its sloped hood, six-wheel bogies, and each livery's own pantographs and plough.", budget: 16_000 },
  ],
  "proc-vehicle-obb-2016": [
    { date: "2027-01-02", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the creased face, a deep plough under the buffers, large lettering, different grilles on each side and full bogies." },
  ],
  "proc-vehicle-obb-2043": [
    { date: "2027-01-02", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the nose, lamps, grilles, lettering, roof equipment and bogies measured from photographs.", budget: 16_000 },
  ],
  "proc-vehicle-obb-4010": [
    { date: "2027-01-01", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with a rounded face, slim lamp rims, deep plough, open roof frames and its own sides for each car in both liveries." },
  ],
  "proc-vehicle-obb-4020": [
    { date: "2027-01-01", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with open mesh roof cages, the lower edge stepping round the doors, and each livery's own photographed face and numbers." },
    { date: "2027-01-01", kind: "changed", by: "Claude Opus 5.6", prompt: "It starts too slowly and struggles on gentle hills: let the game work out its acceleration from its power and weight." },
  ],
  "proc-vehicle-obb-cityshuttle-dd": [
    { date: "2026-12-31", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild the driving trailer's CityShuttle and cityjet fronts, both window rows, the doors, bogies and the weasel lettering." },
  ],
  "proc-vehicle-odakyu-gse": [
    { date: "2027-01-01", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the arched cab on the roof, the orange front panel, the real window rows and the real order of the cars." },
  ],
  "proc-vehicle-prague-metro-81-71m": [
    { date: "2027-01-02", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the rounded face, bowed mask, paired square lamps, a lit destination display, photographed doors and full bogies." },
  ],
  "proc-vehicle-prr-gg1": [
    { date: "2026-12-31", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the narrow hood inside a bulging body, five separate stripes to the point, cast truck frames and spoked drivers." },
  ],
  "proc-vehicle-renfe-269": [
    { date: "2027-01-01", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the jumper cable, wide low plough, sprung bogies in their measured place and a different locomotive for each livery." },
  ],
  "proc-vehicle-renfe-319": [
    { date: "2027-01-01", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the framed twin headlight, the broken Renfe arrow, a cab face overhanging the apron, a peaked plough and heavy bogies." },
  ],
  "proc-vehicle-renfe-440": [
    { date: "2027-01-02", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the gangway door recessed between two cab halves, square bumpers, a stepped skirt, roof cowls and its own bogies." },
  ],
  "proc-vehicle-sbb-ew4-coach": [
    { date: "2027-01-01", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with tall door windows, the grille inside the end window, a ribbed roof with its intake and a photographed coach per livery and class." },
  ],
  "proc-vehicle-sbb-fv-dosto": [
    { date: "2026-12-31", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it from solved photographs with its raked nose, slanted lamps, rounded upper windows, doors by car side and new bogies." },
  ],
  "proc-vehicle-sbb-ic2000": [
    { date: "2027-01-02", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the curved upper deck, rounded windows, service panels and grilles, gangway ends and bogies measured from photographs.", budget: 16_000 },
  ],
  "proc-vehicle-sbb-rae-tee": [
    { date: "2026-12-31", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the round top lamp, three windscreens, lamp pods, drum coupler cover and the machine car with four pantographs." },
  ],
  "proc-vehicle-sbb-roter-pfeil": [
    { date: "2027-01-02", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the blunt full-width bonnet, torpedo lamps, faired buffers and the deep skirt over the bogies." },
  ],
  "proc-vehicle-shinkansen-100": [
    { date: "2027-01-01", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the long rounded nose, slanted lamps, narrower skirt, the production trains' wide windows and new bogies." },
  ],
  "proc-vehicle-shinkansen-n700s": [
    { date: "2026-12-31", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the ridged, blunt nose, twin-lamp units, rounded windows and the photographed J30 and Kamome Y4 liveries." },
  ],
  "proc-vehicle-ship-cutty-sark": [
    { date: "2027-01-01", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild her with the round overhanging stern, full-height rudder, gilded carving, white figurehead and billowing sails." },
  ],
  "proc-vehicle-ship-lng-moss": [
    { date: "2027-01-02", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it after Gulf Energy with a slim white tower, a midship manifold and crane, ribbed tank covers, the pipe rack and her real size." },
  ],
  "proc-vehicle-siemens-alc42": [
    { date: "2026-12-31", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with a smooth cab, slanted lamp housings, its sprung trucks and the separate long-distance and Midwest fronts." },
  ],
  "proc-vehicle-sncf-bb27000": [
    { date: "2027-01-01", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the bulging nose and its ledge, an open buffer beam, fine lamp grilles, the real roof equipment and a corrected height." },
  ],
  "proc-vehicle-sncf-bb67400": [
    { date: "2027-01-01", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the roof rim standing out over the windscreens, a skirt cut up over the bogies and a photographed locomotive per livery." },
  ],
  "proc-vehicle-sncf-cc40100": [
    { date: "2027-01-01", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the creased nose, wide windscreens, ribbed silver sides, coil-spring bogies and four pantographs." },
  ],
  "proc-vehicle-sncf-cc7100": [
    { date: "2027-01-01", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with ringed lamps, the brow round the cab, a skirt ending at the buffer beam, full bogie frames and the real roof." },
  ],
  "proc-vehicle-sncf-cc72000": [
    { date: "2027-01-01", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the faceted nose, large windscreens under a visor, petrol blue paint, deep sprung bogies and a full-width tank." },
  ],
  "proc-vehicle-sncf-corail-coach": [
    { date: "2027-01-01", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the right body length, recessed doors over their step wells, close rubber gangways, Y 32 bogies and a photographed coach per class and livery." },
  ],
  "proc-vehicle-sncf-grand-confort": [
    { date: "2027-01-01", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with a smooth roof to the red end wall, taller windows, raised TRANS EUROP EXPRESS letters and new bogies." },
  ],
  "proc-vehicle-sncf-x3800": [
    { date: "2027-01-01", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the cupola flush with its side, two different ends, lamps in red fairings and a measured window and door layout." },
  ],
  "proc-vehicle-sncf-x73500": [
    { date: "2026-12-31", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with its curved cab, wide lamp panel, dark glazed bands, bogie fairings and open coupler recess." },
  ],
  "proc-vehicle-talgo-iii": [
    { date: "2026-12-31", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the deep domed tail drum, centred red door, Talgo script, coupler and bent buffers, and ribs all round the cars." },
  ],
  "proc-vehicle-thsr-700t": [
    { date: "2026-12-27", kind: "created", by: "Claude Opus 5.6", prompt: "Build the most iconic trains of Taiwan from photographs: the high-speed 700T in white and orange, with its own nose, four kinds of car and trains of three to eight cars." },
    { date: "2027-01-01", kind: "changed", by: "Claude Opus 5.6", prompt: "It starts too slowly and struggles on gentle hills: let the game work out its acceleration from its power and weight." },
  ],
  "proc-vehicle-tra-dt650": [
    { date: "2026-12-27", kind: "created", by: "Claude Opus 5.6", prompt: "Build the most iconic trains of Taiwan from photographs: DT668, the preserved DT650 steam locomotive, with its red plates, white-edged deflectors and tender." },
  ],
  "proc-vehicle-tra-emu500": [
    { date: "2026-12-27", kind: "created", by: "Claude Opus 5.6", prompt: "Build more iconic trains of Taiwan from photographs: the stainless EMU500 commuter train with its blue gangway front, three kinds of car and trains of three or four cars." },
    { date: "2027-01-01", kind: "changed", by: "Claude Opus 5.6", prompt: "It starts too slowly and struggles on gentle hills: let the game work out its acceleration from its power and weight." },
  ],
  "proc-vehicle-fs-etr300": [
    { date: "2026-12-29", kind: "created", by: "Claude Opus 5.6", prompt: "Add the Italian FS ETR 300 Settebello, the luxury train with a lounge at its front." },
  ],
  "proc-vehicle-fs-e656": [
    { date: "2026-12-28", kind: "created", by: "Claude Opus 5.6", prompt: "Add the Italian FS E.656 Caimano, the articulated electric locomotive." },
  ],
  "proc-vehicle-tra-e200": [
    { date: "2026-12-27", kind: "created", by: "Claude Opus 5.6", prompt: "Build more iconic trains of Taiwan from photographs: the orange and cream GE electric locomotives E200, E300 and E400, each with a photographed engine's number and details." },
  ],
  "proc-vehicle-tra-blue-coach": [
    { date: "2026-12-27", kind: "created", by: "Claude Opus 5.6", prompt: "Build more iconic trains of Taiwan from photographs: the blue ordinary coaches with opening windows, as repainted for the Breezy Blue tourist train, in two kinds of car." },
  ],
  "proc-vehicle-tra-dr1000": [
    { date: "2026-12-27", kind: "created", by: "Claude Opus 5.6", prompt: "Build more iconic trains of Taiwan from photographs: the DR1000 diesel railcar of the branch lines, with its orange and yellow face at both ends." },
  ],
  "proc-vehicle-tra-emu900": [
    { date: "2026-12-27", kind: "created", by: "Claude Opus 5.6", prompt: "Build more iconic trains of Taiwan from photographs: the silver EMU900 commuter train with its green stripe and black face, three kinds of car and trains of three to eight cars." },
    { date: "2027-01-01", kind: "changed", by: "Claude Opus 5.6", prompt: "It starts too slowly and struggles on gentle hills: let the game work out its acceleration from its power and weight." },
  ],
  "proc-vehicle-tra-emu800": [
    { date: "2026-12-27", kind: "created", by: "Claude Opus 5.6", prompt: "Build more iconic trains of Taiwan from photographs: the EMU800 commuter train with its blue face and yellow smile, three kinds of car and trains of three to eight cars." },
    { date: "2027-01-01", kind: "changed", by: "Claude Opus 5.6", prompt: "It starts too slowly and struggles on gentle hills: let the game work out its acceleration from its power and weight." },
  ],
  "proc-vehicle-tra-chu-kuang": [
    { date: "2026-12-27", kind: "created", by: "Claude Opus 5.6", prompt: "Build more iconic trains of Taiwan from photographs: the orange and cream Chu-Kuang express coaches: the automatic-door coach, the folding-door coach and the generator van." },
  ],
  "proc-vehicle-taipei-c301": [
    { date: "2026-12-27", kind: "created", by: "Claude Opus 5.6", prompt: "Build more iconic trains of Taiwan from photographs: the Taipei Metro C301 of the Tamsui line, with its dark arched face, three kinds of car and trains of three to six cars." },
    { date: "2027-01-01", kind: "changed", by: "Claude Opus 5.6", prompt: "It starts too slowly and struggles on gentle hills: let the game work out its acceleration from its power and weight." },
  ],
  "proc-vehicle-tra-ct270": [
    { date: "2026-12-27", kind: "created", by: "Claude Opus 5.6", prompt: "Build more iconic trains of Taiwan from photographs: the preserved steam locomotive CT273 with its red plates, white-edged running board and tender." },
  ],
  "proc-vehicle-tra-dr2700": [
    { date: "2026-12-27", kind: "created", by: "Claude Opus 5.6", prompt: "Build more iconic trains of Taiwan from photographs: the stainless DR2700 diesel railcar with its yellow front, fluted sides and radiator hump, its trailer and trains of two or three cars." },
  ],
  "proc-vehicle-tra-e1000": [
    { date: "2026-12-27", kind: "created", by: "Claude Opus 5.6", prompt: "Build more iconic trains of Taiwan from photographs: the E1000 push-pull express with its sloping silver and orange power car, its coach and trains of three to eight cars." },
    { date: "2027-01-01", kind: "changed", by: "Claude Opus 5.6", prompt: "It starts too slowly and struggles on gentle hills: let the game work out its acceleration from its power and weight." },
  ],
  "proc-vehicle-tra-emu100": [
    { date: "2026-12-27", kind: "created", by: "Claude Opus 5.6", prompt: "Build more iconic trains of Taiwan from photographs: the British-built EMU100 express in cream and caramel with its orange and yellow front, four kinds of car and trains of three to five cars." },
    { date: "2027-01-01", kind: "changed", by: "Claude Opus 5.6", prompt: "It starts too slowly and struggles on gentle hills: let the game work out its acceleration from its power and weight." },
  ],
  "proc-vehicle-tra-emu3000": [
    { date: "2026-12-27", kind: "created", by: "Claude Opus 5.6", prompt: "Build the most iconic trains of Taiwan from photographs: the EMU3000 intercity train, with its black canopy, four kinds of car, two strip colours and trains of three to eight cars." },
    { date: "2027-01-01", kind: "changed", by: "Claude Opus 5.6", prompt: "It starts too slowly and struggles on gentle hills: let the game work out its acceleration from its power and weight." },
  ],
  "proc-vehicle-tra-r100": [
    { date: "2026-12-27", kind: "created", by: "Claude Opus 5.6", prompt: "Build more iconic trains of Taiwan from photographs: the orange R100 diesel locomotive with its low pointed nose and white V." },
  ],
  "proc-vehicle-tra-r20": [
    { date: "2026-12-27", kind: "created", by: "Claude Opus 5.6", prompt: "Build more iconic trains of Taiwan from photographs: the orange R20 diesel locomotive with its full-height short hood and white V." },
  ],
  "proc-vehicle-tra-temu1000": [
    { date: "2026-12-27", kind: "created", by: "Claude Opus 5.6", prompt: "Build more iconic trains of Taiwan from photographs: the tilting Taroko express with its rounded white nose and curving orange stripe, three kinds of car and trains of three to eight cars." },
    { date: "2027-01-01", kind: "changed", by: "Claude Opus 5.6", prompt: "It starts too slowly and struggles on gentle hills: let the game work out its acceleration from its power and weight." },
  ],
  "proc-vehicle-tra-temu2000": [
    { date: "2026-12-27", kind: "created", by: "Claude Opus 5.6", prompt: "Build the most iconic trains of Taiwan from photographs: the tilting Puyuma express with its red face, brush script and stripes, three kinds of car and trains of three to eight cars." },
    { date: "2027-01-01", kind: "changed", by: "Claude Opus 5.6", prompt: "It starts too slowly and struggles on gentle hills: let the game work out its acceleration from its power and weight." },
  ],
  "proc-vehicle-jr-e259": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its domed cab, arched side windows, five-sided lamps, own layout for each car, and the 2009 and 2023 paints kept apart." },
  ],
  "proc-vehicle-jr-kiha40": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its forehead lamps, wrap-round windscreens, measured windows, sliding doors, and the red and cream the right way round." },
  ],
  "proc-vehicle-karosa-long": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Buses look too generic: rebuild it with its own front, side and rear shapes (the 700 and 900 series' faces, window rhythm, tails)." },
  ],
  "proc-vehicle-karosa-renault-citybus-12m": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Buses look too generic: rebuild it with its own front, side and rear shapes (black destination hood, bowed screen, bumper in three parts, white corner modules)." },
  ],
  "proc-vehicle-karosa-renault-citybus-18m": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Buses look too generic: rebuild it with its own front, side and rear shapes (black destination hood, bowed screen, bumper in three parts, hood rising to the joint)." },
  ],
  "proc-vehicle-karosa-short": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Buses look too generic: rebuild it with its own front, side and rear shapes (the flat 700 and wrapped 900 faces, window rhythm, tails)." },
  ],
  "proc-vehicle-karosa-sm11": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Buses look too generic: rebuild it with its own front, side and rear shapes (split wrapped panes at both ends, chrome grille, roof lights, folding doors)." },
  ],
  "proc-vehicle-kenworth-c500-log": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild a deep hood behind a wide chrome radiator, angular fenders, a lower cab, and the photographed blue and yellow paint." },
  ],
  "proc-vehicle-kenworth-w900": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild it as the black no. 106 with a deep chrome grille frame, a long level bonnet and ten-hole wheels." },
  ],
  "proc-vehicle-kpev-p8": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild the P 8 with the domed smokebox door, lanterns, tall cylinders and open tender, as 2455 Posen and 38 2267." },
  ],
  "proc-vehicle-kvag-gt4": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Trams look too generic: rebuild it with its own front, side and rear shapes (narrow tapering ends, two lamps one over the other, route number box on the roof)." },
  ],
  "proc-vehicle-leo-express-480": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with a windscreen tapering to a V, smooth roof fairings, slanted lettering and different end cars." },
  ],
  "proc-vehicle-leyland-national": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Buses look too generic: rebuild it with its own front, side and rear shapes (curved windscreen, three-pane dome, roof pod)." },
  ],
  "proc-vehicle-liaz-677": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Buses look too generic: rebuild it with its own front, side and rear shapes (raked windscreen under a capped roof, mesh cheeks, tail glazed round its corners)." },
  ],
  "proc-vehicle-light-jet": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it as a Learjet 45 with a wraparound windscreen, drooping nose, port door, eight windows, striped winglets and low gear." },
  ],
  "proc-vehicle-lisbon-articulado": [
    { date: "2026-12-24", kind: "created", by: "Claude Opus 5.6", prompt: "Add the tram of Lisbon's route 15E." },
  ],
  "proc-vehicle-lms-black-five": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its tapered boiler, Belpaire firebox, steam pipes, side-window cab and turned-in tender." },
  ],
  "proc-vehicle-lms-coronation": [
    { date: "2026-12-26", kind: "created", by: "Claude Opus 5.6", prompt: "Add the LMS Coronation class, Stanier's streamlined express locomotive." },
    { date: "2026-12-26", kind: "changed", by: "Claude Opus 5.6", prompt: "More versions of the LMS Coronation: add the engine without its casing in crimson, blue and green, and the streamlined one in wartime black." },
    { date: "2026-12-26", kind: "changed", by: "Claude Opus 5.6", prompt: "More liveries for the LMS Coronation: British Railways maroon, the LMS's lined black and blue-grey of 1946, and the streamlined engine in works grey." },
  ],
  "proc-vehicle-gnr-a1": [
    { date: "2026-12-28", kind: "created", by: "Claude Opus 5.6", prompt: "Add Gresley's first A1 Pacific of the Great Northern Railway as it looked in 1922, such as No. 1470 Great Northern." },
    { date: "2026-12-28", kind: "changed", by: "Claude Opus 5.6", prompt: "Show No. 1470 Great Northern in the three stages of its life: Great Northern Railway, LNER and the Thompson rebuild." },
  ],
  "proc-vehicle-lner-a2-raven": [
    { date: "2026-12-29", kind: "created", by: "Claude Opus 5.6", prompt: "Add the Raven Class, the LNER's Pacific designed by Vincent Raven." },
    { date: "2027-01-02", kind: "changed", by: "Claude Opus 5.6", prompt: "Add more of its historical liveries: works grey and the North Eastern Railway's Saxony green." },
  ],
  "proc-vehicle-lner-a3": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest trains should look like their photographs: rebuild it with its own boiler, cab, running gear and tender." },
    { date: "2026-12-27", kind: "changed", by: "Claude Opus 5.6", prompt: "Add more liveries of Flying Scotsman, a choice of tenders and a feature of its own such as the train headboard." },
  ],
  "proc-vehicle-lner-a4": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest trains should look like their photographs: rebuild it with the streamlined wedge casing, its valances and the right tender of each engine." },
  ],
  "proc-vehicle-lu-1938-stock": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with a bowed face with arched windows, a domed roof with its slatted vent, doorways cut into the roof, the coupler and new window groups." },
  ],
  "proc-vehicle-mack-granite-dump": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild a hood falling to wide rounded fenders, the waved chrome grille surround, wraparound lamps, and a new cab and body." },
  ],
  "proc-vehicle-mav-mdmot": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its vee front, two tall panes, round lamp pairs, high dome and each car's own windows and doors." },
  ],
  "proc-vehicle-mb-citaro": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Buses look too generic: rebuild it with its own front, side and rear shapes (W-footed windscreen, drawn-out lamps, dropped driver's window, Arriva cream and aquamarine)." },
  ],
  "proc-vehicle-mb-citaro-blue": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Buses look too generic: rebuild it with its own front, side and rear shapes (W-footed windscreen, drawn-out lamps, dropped driver's window, dark blue with a long roof cover)." },
  ],
  "proc-vehicle-mb-o305": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Buses look too generic: rebuild it with its own front, side and rear shapes (two-pane arched windscreen under a red visor, round lamps, rear window in three round its corners)." },
  ],
  "proc-vehicle-mb-o345-g": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Buses look too generic: rebuild it with its own front, side and rear shapes (wrapped one-piece windscreen, bumper with a hanging panel, sliding windows, yellow and red)." },
  ],
  "proc-vehicle-medellin-metrocable": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its tapered cabin, undivided panes, ribbed panels, colour lines and curved arm." },
  ],
  "proc-vehicle-metro-81-71": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with the masks, lamps, emblems, mirrors and numbers of the Prague and Budapest cars kept apart." },
  ],
  "proc-vehicle-mgb-hge442": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild the HGe 4/4 II with rectangular lamps, front cables, a deep grey plough and the large number 105." },
  ],
  "proc-vehicle-mil-mi8": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its blunt framed nose, deep cabin with clamshell doors, stepped engine housing and five-blade head." },
  ],
  "proc-vehicle-mixer-truck": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it as the photographed MAN TGS 32.430, with its raked cab, blunt drum, water tank, hopper and chute." },
  ],
  "proc-vehicle-mtr-airport-express": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild the dark mask with a taller centre pane, wide lamps, slanted side windows, the fan of white rays and a blank-sided luggage car." },
  ],
  "proc-vehicle-mtr-m-train": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild the wide dark mask, the 1979 front's stripes, the Disneyland front with its navy ribbon sides, folded sides and new roofs." },
    { date: "2027-01-01", kind: "changed", by: "Claude Opus 5.6", prompt: "It starts too slowly and struggles on gentle hills: let the game work out its acceleration from its power and weight." },
  ],
  "proc-vehicle-muv-69": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it after a photographed trolley, with its crane and its own cab, deck and running gear." },
    { date: "2026-12-23", kind: "changed", by: "Claude Opus 5.6", prompt: "Give it its real weight, power and top speed: 8.5 t, 81 kW and 40 km/h." },
  ],
  "proc-vehicle-ncrtc-namo-bharat": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its narrow coupler cover, slanted lamps, open red arrow and photographed doors, windows and roof." },
  ],
  "proc-vehicle-neoplan-skyliner": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Buses look too generic: rebuild it with its own front, side and rear shapes (raked upper windscreen, diagonal side ribbons)." },
    { date: "2026-12-24", kind: "changed", by: "Claude Opus 5.6", prompt: "From afar the windows should be drawn in the plain dark glass every distant model uses." },
  ],
  "proc-vehicle-new-routemaster": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Buses look too generic: rebuild it with its own front, side and rear shapes (diagonal glazing, domed tail)." },
  ],
  "proc-vehicle-ngong-ping-crystal": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its barrel sides, bowed corner posts, glass floor and cranked arm." },
    { date: "2026-12-24", kind: "changed", by: "Claude Opus 5.6", prompt: "The door frames should not flicker where two edges shared a plane." },
  ],
  "proc-vehicle-noevog-himmelstreppe": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with the brush script name, an octagonal windscreen in a gold frame, a wide slanted cab window with its mirror, low ribbed crash boxes and the coupler." },
    { date: "2027-01-01", kind: "changed", by: "Claude Opus 5.6", prompt: "It starts too slowly and struggles on gentle hills: let the game work out its acceleration from its power and weight." },
  ],
  "proc-vehicle-ns-1100": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild the NS 1100 with the creased bevelled nose, deep ringed headlamps, open NS arrows and sprung bogies." },
  ],
  "proc-vehicle-ns-1200": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild the NS 1200 with the vee nose, large lamps, slanted cab window, open NS arrows and cast bogies with coil springs." },
  ],
  "proc-vehicle-ns-2200": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild the locomotive with drum headlamps, curved cream wings, a framed yellow front, lockers and heavy sprung bogies." },
  ],
  "proc-vehicle-ns-de1": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with the streamlined cab at both ends, rounded white-framed windows, the winged emblem, a domed roof, a bulging skirt, and open bogies." },
  ],
  "proc-vehicle-ns-flirt": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild the V-shaped lower windscreen edge, slanted lamp units, the bowed yellow front, ribbed absorbers round an open coupler and the NS logo." },
  ],
  "proc-vehicle-ns-icm": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its wide raked cab windscreen on a high hood, a scooped skirt round an open coupler, taller windows and two different fronts." },
  ],
  "proc-vehicle-ns-icng": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with large black lamp housings round the nose corners, a deep black surround under the windscreen, a wide coupler bay, open bogies and a detailed roof." },
  ],
  "proc-vehicle-ns-mat46": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with a high domed roof with faired humps under the pantograph, narrower cab panes with slanted posts, a curved silver skirt and a red coupler." },
  ],
  "proc-vehicle-ns-plan-v": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with three smaller windscreens with rounded quarter windows beside them, the open NS arrow emblem, wide slanted blue stripes, a shorter lamp band and new bogies." },
  ],
  "proc-vehicle-ns-slt": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with one rounded dark bowl round an open coupler, a grey roof with the blue only round the cab, a long pointed side panel and the whole NS arrow." },
  ],
  "proc-vehicle-ns-sng": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its white band round a pointed cab window, tall wedge lamps, open coupler bay and white strip over the yellow." },
  ],
  "proc-vehicle-ns-v250": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild the upright windscreen over a long bonnet, lens-shaped cab window, lamp pods over an open coupler bay, and each car's own paint and doors." },
  ],
  "proc-vehicle-ns-virm": [
    { date: "2026-12-24", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with a broad rounded face with a wide windscreen, two-leaf doors with narrow rounded windows, low roof fairings, and new paint, bogies, coupler and roof." },
  ],
  "proc-vehicle-nyc-hudson": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild it with a round boiler and piping, a tall nose fin with its grille, a narrow shroud with ladders and stacked cylinder covers." },
  ],
  "proc-vehicle-nyc-hudson-j1": [
    { date: "2026-12-26", kind: "created", by: "Claude Opus 5.6", prompt: "More versions of the New York Central Hudson, with and without streamlining: add the J-1 as delivered, as it ran after the war, and as the streamlined Commodore Vanderbilt." },
    { date: "2026-12-26", kind: "changed", by: "Claude Opus 5.6", prompt: "Add the Hudson with the long tender: 5272 with the fourteen-wheeled PT tender it ran with after the war." },
    { date: "2026-12-26", kind: "changed", by: "Claude Opus 5.6", prompt: "Remake 5344, the Commodore Vanderbilt, without its streamlining: add it as it ran after 1945, on disc drivers with the long tender." },
    { date: "2026-12-26", kind: "changed", by: "Claude Opus 5.6", prompt: "Add the J-3a Hudson without streamlining: 5405 as delivered in 1937 and 5444 as it ran after the war." },
  ],
  "proc-vehicle-obb-1012": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its blunt nose, low windscreen under a dark brow, small lamps, slatted sides and deep skirt." },
    { date: "2026-12-23", kind: "changed", by: "Claude Opus 5.6", prompt: "The red tail lamps should light in the game again." },
  ],
  "proc-vehicle-obb-1040": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its creased rounded face, low windscreens, round lamps and open bogies, with its real weight, power and speed." },
  ],
  "proc-vehicle-obb-1116": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild the broad rounded head over a full-width beam and plough, tall lamp units, the arched cab window, and the Railjet swoosh and outlined word." },
  ],
  "proc-vehicle-obb-1142": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild the 1142 with large rimmed headlamps, the top lamp between wide windscreens and an arched skirt over full bogies." },
    { date: "2026-12-25", kind: "changed", by: "Claude Opus 5.6", prompt: "Paint the blood orange engine's roof cream, as on its photograph." },
  ],
  "proc-vehicle-obb-1144": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild the locomotive with a raked shell, large windscreens, a roof-edge headlamp, corrugated roof flanks and new running gear." },
  ],
  "proc-vehicle-obb-1189": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild the crocodile with narrower stepped hoods, drum lamps, white hoses and a heavy frame with jackshaft and rods." },
  ],
  "proc-vehicle-obb-4024": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its U-shaped mask, triangular side window, tall slotted hood and each car's own layout." },
  ],
  "proc-vehicle-obb-4744": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with a steep round nose, a tall screen between parallel red strips, a flush roof cowl, long dark window strips and the real lettering." },
    { date: "2026-12-25", kind: "changed", by: "Claude Opus 5.6", prompt: "Nothing should show through or flicker at the open doors: clear the floor pan's end from the cabin wall." },
  ],
  "proc-vehicle-obb-5022": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its own cab, a red arch over one dark side window, a continuous window band, glazed lamps and an open coupler." },
  ],
  "proc-vehicle-obb-5047": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with one entrance door behind each cab window, a large brow headlight, raked smaller panes and close tall windows." },
  ],
  "proc-vehicle-obb-nightjet": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild the flat angular face, the red sweep with its grey wedge, the dark ribbed roof, and each car's own doors, windows and ends." },
  ],
  "proc-vehicle-obb-railjet": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its steep face, curved cab window, large buffers and each livery's own paint, windows and coaches." },
  ],
  "proc-vehicle-pao-flat-wagon": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild its flanged fishbelly sills with openings and lettering, plate buffers, pressed bogies, brown planks and stakes with chains." },
  ],
  "proc-vehicle-passenger-ferry": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it as a Lake Constance boat with a low glazed saloon, upper deck and raked windscreen." },
  ],
  "proc-vehicle-pcc-streamliner": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Trams look too generic: rebuild it with its own front, side and rear shapes (hooded split screen, standee windows, sweeping paint)." },
  ],
  "proc-vehicle-peak-2-peak": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild its cabin, windows, doors and hanger." },
  ],
  "proc-vehicle-peterbilt-379": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild the truck with a mesh grille in a chrome shell, round fenders, lamp pods, a long bonnet and a raised sleeper." },
  ],
  "proc-vehicle-pioneer-zephyr": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with a round nose with upright panes, mesh grilles and a big headlamp, corrugations along the whole train and a rounder tail with tall wraparound glass." },
  ],
  "proc-vehicle-poma-funitel": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with one pane an end, blue corner bumpers, white lower panel and two side legs up to a high beam." },
  ],
  "proc-vehicle-porto-eurotram": [
    { date: "2026-12-22", kind: "created", by: "Claude Opus 5.6", prompt: "Add the Porto Metro tram MP 026 (Eurotram)." },
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Rebuild the inbox models with the updated skills: its own bowed screen under a silver hood, yellow arch, projecting bumper, vents and ribbed joints." },
  ],
  "proc-vehicle-prague-metro-m1": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with a black glazed cab side, wide dark doors, flush slanted lamps, the winged M, mirrors, a real coupler, new bogies and end windows." },
  ],
  "proc-vehicle-prr-k4s": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild it with a square-shouldered firebox, a small smokebox door with its rivet ring, a large cylinder block and a framed trailing truck." },
  ],
  "proc-vehicle-rah-tank-wagon": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Trains look too generic: rebuild it from photographs with its own front, side and rear shapes (round vessel with sunshade, valve dome, cranked ladder, leaf-sprung bogies)." },
    { date: "2026-12-22", kind: "changed", by: "Claude Opus 5.6", prompt: "Match the real liquefied gas wagon: fuel first with oil still allowed, a 48 t load, a 33 t empty weight." },
  ],
  "proc-vehicle-ratp-mi09": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with a face with a sharp crease and cut-back cheeks, an open coupler with buffer blocks, large door windows, a deep grey band and real roof cases." },
  ],
  "proc-vehicle-reefer-semi-truck": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild a white MAN TGA cab with its slatted grille, stepped bumper and visor, and a detailed refrigerated trailer." },
  ],
  "proc-vehicle-regiojet-astra-coach": [
    { date: "2026-12-24", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with a high round roof end, tall round-ended gangway door panes, thick rubber tubes with a bridge plate, wide rectangular buffers, and new windows, lettering and bogies." },
  ],
  "proc-vehicle-renfe-141f": [
    { date: "2026-12-24", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild the 141F as the preserved 2413, with thin deflectors, tall cylinders, red rods and the real tender." },
  ],
  "proc-vehicle-renfe-242f": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild it with its stepped red footplate, domed smokebox door, cased cylinders, inward deflectors, cast trucks and stepped tender." },
  ],
  "proc-vehicle-renfe-252": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild the locomotive with its forward-leaning face, ribbed lamp boxes, an open buffer beam, coil springs and dampers." },
  ],
  "proc-vehicle-renfe-277": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild the Renfe 277 with the short tall bonnet, round-cornered windscreens, large headlamp and spoked bogies." },
    { date: "2026-12-25", kind: "changed", by: "Claude Opus 5.6", prompt: "Replace the blue paint, which no photograph shows, with the light green of engine 7702." },
    { date: "2026-12-25", kind: "changed", by: "Claude Opus 5.6", prompt: "Move the wheels in to the standard gauge, so that they stand on the game's rails." },
  ],
  "proc-vehicle-renfe-333": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild the locomotive with its creased narrowing face, clear oblong buffers, a ribbed hood, coil springs and deep tanks." },
  ],
  "proc-vehicle-renfe-354": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild 354-001-0 with its swept face, five rounded panes, stepped bumper and level roof spine with twin headlight." },
  ],
  "proc-vehicle-renfe-446": [
    { date: "2026-12-24", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with an angular face leaning back over a white wedge, black glass round its corners, the renfe marks, a slanted cab side field, and new doors, bogies, skirts and roof." },
    { date: "2026-12-25", kind: "changed", by: "Claude Opus 5.6", prompt: "Nothing should show through or flicker at the open doors: give the door leaves an inner face and clear a wheel from the cabin floor." },
  ],
  "proc-vehicle-renfe-592": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with the original flat front with a gangway door and the rebuilt raked front under a hood, one per livery, with a plough, coupler and boxy roof units." },
    { date: "2026-12-25", kind: "changed", by: "Claude Opus 5.6", prompt: "Nothing should show through or flicker at the open doors: give the door leaves an inner face." },
  ],
  "proc-vehicle-renfe-civia": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its oval front with almond lamps, a narrow crew door, one dark glass band, the low-floor middle car with both pantographs, and a new roof and bogies." },
  ],
  "proc-vehicle-renfe-s100": [
    { date: "2026-12-24", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with a blunt high nose with a full coupler cover, deep tapering lamp glasses beside a punched panel, one small quarter pane, and new doors, trailers, roof and bogies." },
  ],
  "proc-vehicle-renfe-s102": [
    { date: "2026-12-24", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with a broad blunt bill with a deep coupler cover, renfe once between the lamps, long triangular side windows, plain crew doors, and new Avlo ribbons, coaches and bogies." },
  ],
  "proc-vehicle-renfe-s103": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with long slanted lamp clusters beside louvres, a side window tapering to a point under an arched edge, a flared apron, skirts and a grey roof." },
  ],
  "proc-vehicle-renfe-s106": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild one smooth tapering nose, the small windscreen high in a dark hood, bands over the cab shoulder, and low coaches on single axles." },
  ],
  "proc-vehicle-renfe-s120": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with a rounded coupler cover, a grey hood, a white crew door and the two different noses of its types." },
  ],
  "proc-vehicle-renfe-s130": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its rounded hatch flush under the lamps, one-piece grey hood and each car's own sides and roof." },
  ],
  "proc-vehicle-rhb-allegra": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its full-width windscreen, pillars sweeping up from the lamps, tall silver hood and each car's own layout." },
  ],
  "proc-vehicle-rhb-ge443": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The confirmed models drawn without reference photographs should look like the real ones: redraw it from photographs as 647, with its own sloping front, roof and bogies." },
  ],
  "proc-vehicle-rhb-ge66": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The confirmed models drawn without reference photographs should look like the real ones: redraw the metre gauge Krokodil from photographs as 414, with its bonnets, rods and roof gear." },
    { date: "2026-12-24", kind: "changed", by: "Claude Opus 5.6", prompt: "From afar the windows should be drawn in the plain dark glass every distant model uses." },
  ],
  "proc-vehicle-rocket": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild a slim white chimney down to a low black smokebox, no plank in front, wooden wheels, a riveted firebox, and the rebuilt engine as in the museum." },
  ],
  "proc-vehicle-roosevelt-island-tram": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its leaning ends, lettering, two A-frames with ladders and the split carriage." },
  ],
  "proc-vehicle-sbb-ae66": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The confirmed models drawn without reference photographs should look like the real ones: redraw it from photographs as 11411 (green) and 11470 (red), with its own front, chrome trim, roof and bogies." },
  ],
  "proc-vehicle-sbb-ae814": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The confirmed models drawn without reference photographs should look like the real ones: redraw it from the type sheet and photographs of 11852, as two hinged halves with its bowed front and real wheels." },
  ],
  "proc-vehicle-sbb-ce68": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The confirmed models drawn without reference photographs should look like the real ones: redraw the Krokodil from photographs as 14253 (brown) and 14282 (green), with its long bonnets, rods and roof gear." },
  ],
  "proc-vehicle-sbb-flirt": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its short domed cab, red band sweeping to the roof, pointed side window and each car's own layout." },
  ],
  "proc-vehicle-sbb-giruno": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its evenly sloping nose with a tall coupler cover, compact slanted lamps, own windows and doors on each car, the red restaurant car, and a new roof and bogies." },
  ],
  "proc-vehicle-sbb-icn": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with an even red band beside the black mask, a slim triangular cab window and wide red fields at the doors." },
  ],
  "proc-vehicle-sbb-kiss": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with an upright windscreen under a grey dome, an open coupler and each car's own two window rows." },
  ],
  "proc-vehicle-sbb-re420": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The confirmed models drawn without reference photographs should look like the real ones: redraw it from photographs as 11173 (green) and 11267 (red), with its own front, roof and bogies." },
  ],
  "proc-vehicle-sbb-re460": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild it with a nearly full height side emblem, a black band round the cab windows, SBB CFF FFS lettering and a raked single windscreen." },
  ],
  "proc-vehicle-sbb-re620": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The confirmed models drawn without reference photographs should look like the real ones: redraw it from photographs as 11646 (green) and 11611 (red), with its own front, roof and three bogies." },
  ],
  "proc-vehicle-sf-cable-car": [
    { date: "2026-12-22", kind: "changed", by: "Claude Opus 5.6", prompt: "Trams look too generic: correct its bowed three-sided ends, arched end windows, saloon window band and hooded clerestory." },
    { date: "2027-01-02", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the Powell roof hoods, close wood-framed windows, slatted benches, grip levers, grab poles and painted scrolls of the two lines.", budget: 10_000 },
  ],
  "proc-vehicle-shinkansen-0": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its round bullet nose, framed cab, plough, an own layout for every car, and each paint on the build photographed." },
  ],
  "proc-vehicle-shinkansen-500": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its long round nose, slanted lamp units, side ledge, flared skirt, bogie fairings and slanted first door." },
  ],
  "proc-vehicle-shinkansen-700": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild the wide duck-bill nose with pinched flanks, three-part windscreen, glazed lamps, small rounded windows and the 923's own cars." },
  ],
  "proc-vehicle-shinkansen-e4": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with almond lamps on a smooth nose, a higher windscreen, a full-width wall round the canopy, different middle cars, both logos, and new doors, skirts and pantographs." },
  ],
  "proc-vehicle-shinkansen-e5": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild the deep round nose with hollow flanks, the short round canopy, skirts near the rail, and each version's own stripe and emblem." },
  ],
  "proc-vehicle-shinkansen-e6": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with a round nose with its full hatch seam, a smooth canopy flowing into the red roof, rounded windows, louvred skirts and new pantograph housings." },
  ],
  "proc-vehicle-ship-bateau-mouche": [
    { date: "2026-12-24", kind: "changed", by: "Claude Opus 5.6", prompt: "From afar the windows should be drawn in the plain dark glass every distant model uses." },
  ],
  "proc-vehicle-ship-cable-layer": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it after the Cable Innovator: long low house, bridges fore and aft, three stern chutes and cable gear." },
  ],
  "proc-vehicle-ship-crane-vessel": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild two cranes with leaning A-frames and two-legged booms, the nine-deck house, the helideck and eight shaped columns." },
  ],
  "proc-vehicle-ship-elbe-paddle": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild its tall white paddle boxes over open wheels, large hull windows, saloons behind open side decks and the funnel high above the awning." },
  ],
  "proc-vehicle-ship-feeder-container": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it after the Vega Scorpio: a narrow tower, full-width bridge, open stairs, new bow, stern and cranes." },
  ],
  "proc-vehicle-ship-harbour-tug": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild the eight-sided wheelhouse with leaning windows, the tower mast, bent exhausts, rounded fendered stern and towing gear." },
    { date: "2026-12-24", kind: "changed", by: "Claude Opus 5.6", prompt: "From afar the windows should be drawn in the plain dark glass every distant model uses." },
  ],
  "proc-vehicle-ship-icon": [
    { date: "2026-12-24", kind: "changed", by: "Claude Opus 5.6", prompt: "From afar the windows should be drawn in the plain dark glass every distant model uses." },
  ],
  "proc-vehicle-ship-olympic": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild her with three clear deck tiers, a white band to the stem, broad black-topped funnels, a counter stern and three propellers." },
  ],
  "proc-vehicle-ship-product-tanker": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with an upright stem, a tall narrow white house, long open bridge wings and a piped deck." },
  ],
  "proc-vehicle-ship-riva-aquarama": [
    { date: "2026-12-24", kind: "changed", by: "Claude Opus 5.6", prompt: "From afar the windows should be drawn in the plain dark glass every distant model uses." },
  ],
  "proc-vehicle-ship-sailing-yacht": [
    { date: "2026-12-24", kind: "changed", by: "Claude Opus 5.6", prompt: "From afar the windows should be drawn in the plain dark glass every distant model uses." },
  ],
  "proc-vehicle-ship-ss-great-britain": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild her as the museum ship with her lion figurehead, gilded stern gallery, six-bladed screw, black funnel and white banded second mast." },
    { date: "2026-12-24", kind: "changed", by: "Claude Opus 5.6", prompt: "The funnel smoke lost in the redraw should come back: give it off from the funnel again." },
  ],
  "proc-vehicle-ship-swiss-paddle": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild it as the Lake Lucerne steamer with raked funnel, arched paddle boxes, round wheelhouse, red benches, awning and gold bow scrolls." },
  ],
  "proc-vehicle-ship-thames-barge": [
    { date: "2026-12-24", kind: "changed", by: "Claude Opus 5.6", prompt: "From afar the windows should be drawn in the plain dark glass every distant model uses." },
  ],
  "proc-vehicle-siemens-combino": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Trams look too generic: rebuild it with its own front, side and rear shapes (raked one-piece screen under a black display box, leaning quarter windows, Basel's green)." },
  ],
  "proc-vehicle-siemens-ulf": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Trams look too generic: rebuild it with its own front, side and rear shapes (narrow face with a tall bowed screen, full-height grey portals at the joints, skirt close to the rail)." },
    { date: "2026-12-22", kind: "changed", by: "Claude Opus 5.6", prompt: "Correct the length and the power to the maker's published figures (24.2 and 35.5 m, 480 and 640 kW)." },
  ],
  "proc-vehicle-sikorsky-s92": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its separate windscreens, deep sponsons, tail ramp, low domed rotor head and canted tail rotor." },
  ],
  "proc-vehicle-skoda-14tr": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Buses look too generic: rebuild it with its own front, side and rear shapes (two-pane windscreen, folded lamp panel, roof boxes, rope retrievers)." },
  ],
  "proc-vehicle-skoda-15t": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Trams look too generic: rebuild it with its own front, side and rear shapes (tall framed windscreen, black glass ribbon, turning bogie covers)." },
  ],
  "proc-vehicle-skoda-15tr": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Buses look too generic: rebuild it with its own front, side and rear shapes (two-pane windscreen, folded lamp panel, grey bellows, rope retrievers)." },
  ],
  "proc-vehicle-skoda-24tr": [
    { date: "2026-12-23", kind: "created", by: "Claude Opus 5.6", prompt: "A player asked for the Skoda 24Tr trolleybus with the Citybus body." },
  ],
  "proc-vehicle-skoda-24tr-citelis": [
    { date: "2027-01-02", kind: "created", by: "Claude Opus 5.6", prompt: "A player asked for the Skoda 24Tr trolleybus with the Citelis body, versions 1A and 1B, in the livery of Zlin and another city." },
  ],
  "proc-vehicle-skoda-25tr": [
    { date: "2027-01-01", kind: "created", by: "Claude Opus 5.6", prompt: "A player asked for the Skoda 25Tr trolleybus in the liveries of Zlin, Brno and Plzen." },
  ],
  "proc-vehicle-skoda-30tr": [
    { date: "2027-01-02", kind: "created", by: "Claude Opus 5.6", prompt: "A player asked for the Skoda 30Tr trolleybus in the livery of Zlin and another city." },
  ],
  "proc-vehicle-skoda-706-rto": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Buses look too generic: rebuild it with its own front, side and rear shapes (rounded nose, split windscreen, chrome grille)." },
  ],
  "proc-vehicle-sntf-flirt": [
    { date: "2027-01-02", kind: "created", by: "Claude Opus 5.6", prompt: "Add the Stadler FLIRT of the Algerian railway SNTF." },
  ],
  "proc-vehicle-sncf-141r": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild 141 R 1199 with short folded deflectors, a domed bolted door, pierced disc drivers, large cylinders and full pipework." },
  ],
  "proc-vehicle-sncf-241p": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its smoke deflectors, pipework, cylinders and tender 34 P 325." },
  ],
  "proc-vehicle-sncf-bb22200": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild the broken-nose cab with its crease, big windscreens, paired round lamps, a full roof and new running gear." },
  ],
  "proc-vehicle-sncf-bb9200": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild the locomotive with its curved ribbon and round disc, thin window posts, the Capitole's corner glass and red skirt." },
  ],
  "proc-vehicle-sncf-cc6500": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild the locomotive with its broad broken nose, corner windscreens, close lamp pairs, a deeper sill and new bogies." },
  ],
  "proc-vehicle-sncf-regio2n": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild a smooth nose with a dark windscreen surround, almond lamps and open coupler, clean paint blocks and both window decks." },
  ],
  "proc-vehicle-sncf-regiolis": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its dome above the windscreen, corner lamps, open coupler front and each car's own layout." },
  ],
  "proc-vehicle-sncf-tgv-m": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its deep blunt nose, lamps inside the black mask, arched grey skirt and each car's own doors, windows and roof." },
  ],
  "proc-vehicle-sncf-z20500": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild a flat leaning face with bevelled corners and housed lamps, each door's fruit on its white pear, a slanted leaf and front numbers." },
  ],
  "proc-vehicle-solaris-urbino-15": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Buses look too generic: rebuild it with its own front, side and rear shapes (windscreen dropping to the kerb, silver lamp strip, dark display cap)." },
    { date: "2026-12-24", kind: "changed", by: "Claude Opus 5.6", prompt: "The display and the rear window should reflect the sky like the other windows." },
  ],
  "proc-vehicle-solaris-urbino-iv": [
    { date: "2026-12-23", kind: "created", by: "Claude Opus 5.6", prompt: "A player asked for the fourth-generation Solaris Urbino 12 and 18 with the diesel, CNG and electric drives." },
  ],
  "proc-vehicle-sor-cn12": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Buses look too generic: rebuild it with its own front, side and rear shapes (raked windscreen, U-shaped bonnet lid, windows climbing to the raised rear)." },
    { date: "2026-12-22", kind: "changed", by: "Claude Opus 5.6", prompt: "Correct the power, the weight and the wheelbase to the published figures (194 kW, 9.7 t, 6.18 m)." },
    { date: "2026-12-22", kind: "changed", by: "Claude Opus 5.6", prompt: "Correct the length and width, and the BN 12's axles, doors and weights, to the published figures (11.79 x 2.525 m)." },
  ],
  "proc-vehicle-sor-cn85": [
    { date: "2026-12-24", kind: "created", by: "Claude Opus 5.6", prompt: "Add the SOR CN 8.5 midibus in the Liberec region's IDOL paint and another livery or two." },
  ],
  "proc-vehicle-sor-ns": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Buses look too generic: rebuild it with its own front, side and rear shapes (V across the nose, coloured hoop round the windscreen, louvred black rear window)." },
    { date: "2026-12-22", kind: "changed", by: "Claude Opus 5.6", prompt: "Correct the NS 12's power to the published figures (210 kW, on CNG 213 kW)." },
    { date: "2026-12-22", kind: "changed", by: "Claude Opus 5.6", prompt: "Correct the axles' places and the NS 18's power (243 kW) to the published figures." },
  ],
  "proc-vehicle-sqns-container-wagon": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild it with a ribbed frame, sprung bogies, hinged container mounts and a corrugated box in bold lettering." },
  ],
  "proc-vehicle-stanserhorn-cabrio": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its two-deck glass cabin, open upper deck and white yoke between the ropes." },
  ],
  "proc-vehicle-strasbourg-eurotram": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Trams look too generic: rebuild it with its own front, side and rear shapes (one great domed glass over a green lamp panel, wide one-leaf doors, long and short modules)." },
    { date: "2026-12-22", kind: "changed", by: "Claude Opus 5.6", prompt: "Correct the size and power to the published figures (33.1 x 3.0 m, 324 kW)." },
  ],
  "proc-vehicle-sugarloaf-bondinho": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its bulging glazed ends, white hull, two black A-frames and red wheels." },
  ],
  "proc-vehicle-tatra-500-hb": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Buses look too generic: rebuild it with its own front, side and rear shapes (rounded split windscreen, three axles, sloped tail with engine vents)." },
  ],
  "proc-vehicle-tatra-k2": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Trams look too generic: rebuild it with its own front, side and rear shapes (wraparound screen, round lamps, four-leaf doors)." },
  ],
  "proc-vehicle-tatra-kt4": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Trams look too generic: rebuild it with its own front, side and rear shapes (raked one-piece screen under a visor, red belt with round lamps, four-leaf doors)." },
  ],
  "proc-vehicle-tatra-kt8": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Trams look too generic: rebuild it with its own front, side and rear shapes (flat raked windscreen with corner posts, route boxes, stacked door lights, ribbed roof cover)." },
  ],
  "proc-vehicle-tatra-t2": [
    { date: "2026-12-23", kind: "created", by: "Claude Opus 5.6", prompt: "Add the modernised Tatra T2R tram as it ran in Liberec until 2018." },
    { date: "2026-12-29", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Join the Tatra T2 and T2R into one model with variants and redraw it from photographs, with its real corner, tail and side lamps." },
  ],
  "proc-vehicle-tatra-t3": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Trams look too generic: rebuild it with its own front, side and rear shapes (bowed windscreen, roof dome with the route plate, round lamps in the red belt)." },
  ],
  "proc-vehicle-tatra-t6": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Trams look too generic: rebuild it with its own front, side and rear shapes (flat raked windscreen with corner posts, tall slot lights in the plug doors, six windows on the left)." },
    { date: "2026-12-24", kind: "changed", by: "Claude Opus 5.6", prompt: "The destination display's glass should reflect the sky like the other windows." },
  ],
  "proc-vehicle-tedom-c12": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Buses look too generic: rebuild it with its own front, side and rear shapes (lamps in a white lid, two-stepped roof hood, louvred tail)." },
  ],
  "proc-vehicle-tedom-kronos-123": [
    { date: "2026-12-23", kind: "created", by: "Claude Opus 5.6", prompt: "A player asked for the TEDOM Kronos 123 G in the colours of Liberec and of the other places it ran." },
  ],
  "proc-vehicle-tgv": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Trains look too generic: rebuild it from photographs with its own front, side and rear shapes (creased wedge nose, wrapped lamp panels, coupler cover, roof hood)." },
  ],
  "proc-vehicle-tgv-duplex": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Trains look too generic: rebuild it from photographs with its own front, side and rear shapes (blunt beak, slanted lamp glasses, two window decks, coloured door fields)." },
  ],
  "proc-vehicle-titlis-rotair": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild the straight mast with its ladder, the open carriage, bent guard tubes, the measured 4.3 m cabin and the blue and white paint." },
  ],
  "proc-vehicle-uic-z-coach": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild a round ribbed roof to a flat end wall, rubber gangway tubes, rectangular corner lamps, new windows, doors, bogies and lettering." },
  ],
  "proc-vehicle-up-big-boy": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild 4014 as restored, with massive cylinder castings, a sloping pilot, side pipework, detailed motion, cab and tender." },
    { date: "2026-12-23", kind: "changed", by: "Claude Opus 5.6", prompt: "Move every axle of the Big Boy and its tender to the places in the published drawing and photographs, with the cylinders and rods." },
    { date: "2026-12-24", kind: "changed", by: "Claude Opus 5.6", prompt: "The tender's wheels should stand on the rail: they reached a few millimetres into it." },
  ],
  "proc-vehicle-up-fef-3": [
    { date: "2027-01-01", kind: "created", by: "Claude Opus 5.6", prompt: "Add the Union Pacific FEF-3, the big American express steam locomotive." },
    { date: "2027-01-02", kind: "changed", by: "Claude Opus 5.6", prompt: "Add real and fantasy liveries and more road numbers: black 8444, 837 and 839, two-tone grey 844, 8444 and 843, a maroon 842 and a yellow and brown 838." },
  ],
  "proc-vehicle-us-boxcar": [
    { date: "2027-01-02", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the photographed lettering, bare metal roof, stepped side sill, detailed ends with the hand brake, and real trucks in both liveries.", budget: 16_000 },
  ],
  "proc-vehicle-us-caboose": [
    { date: "2027-01-02", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with open steps, tall ladder hoops, arched and gabled cupola roofs, railway heralds and sprung trucks." },
  ],
  "proc-vehicle-us-well-car": [
    { date: "2027-01-02", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Redraw the older vehicles with the newest skills: rebuild it with the creased side plates, open braced well, low end platforms, trucks, markings and containers measured from photographs.", budget: 16_000 },
  ],
  "proc-vehicle-van-hool-exquicity": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Buses look too generic: rebuild it with its own front, side and rear shapes (raked tram nose between silver lines, covered wheels, roof fairing, tapering rear window)." },
  ],
  "proc-vehicle-vectron": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Trains look too generic: rebuild it from photographs with its own front, side and rear shapes (faceted black front, slanted lamps, ribbed sides, four pantographs)." },
  ],
  "proc-vehicle-volvo-fh16": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its honeycomb grille, lamps, mirrors, low loader and curtain trailer." },
  ],
  "proc-vehicle-volvo-fmx-tipper": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its L-shaped lamps, stepped grille, hooped bumper and tall ribbed bin." },
  ],
  "proc-vehicle-wap-hopper-wagon": [
    { date: "2026-12-25", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild the Wap hopper wagon with real bogies, hinged side flaps, a seamed hopper, ladder and platform, in its old paint." },
  ],
  "proc-vehicle-westbahn-kiss": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weakest models should look like their photographs: rebuild it with its upright domed face, white pillars, sweeping blue bands and each car's own doors and windows." },
  ],
  "proc-vehicle-western-star-4900": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild it as the maroon no. 102 with slotted stacks, canister air cleaners, twin lamps and ten-hole wheels." },
  ],
  "proc-vehicle-zsr-coach": [
    { date: "2026-12-23", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "The weaker models should look like their photographs: rebuild all variants with a domed roof end, rubber gangway, rounded windows, photographed layouts and sprung bogies." },
  ],
  "proc-vehicle-zurich-cobra": [
    { date: "2026-12-22", kind: "rebuilt", by: "Claude Opus 5.6", prompt: "Trams look too generic: rebuild it with its own front, side and rear shapes (slanted screen over a black hood, white and blue sweeps, doors on one side, single axles)." },
    { date: "2026-12-22", kind: "changed", by: "Claude Opus 5.6", prompt: "Correct the length and the figures to the published ones (36 m, 39.2 t, 625 kW, 70 km/h)." },
  ],
  "proc-vehicle-yutong-u10": [
    { date: "2026-12-25", kind: "created", by: "Claude Opus 5.6", prompt: "Add the Yutong U10 bus in the liveries of MobiCascais, Carris and Monbus." },
  ],
  "proc-woods-hazel-woodland-edge": [
    { date: "2026-12-26", kind: "changed", by: "Claude Opus 5.6", prompt: "Fit its trees' solid crowns to the new leafy ones: a few percent smaller or larger." },
  ],
  "proc-woods-high-mountain-forest": [
    { date: "2026-12-26", kind: "changed", by: "Claude Opus 5.6", prompt: "Fit its trees' solid crowns to the new leafy ones: a few percent smaller or larger." },
  ],
  "proc-woods-larch-woodland": [
    { date: "2026-12-26", kind: "changed", by: "Claude Opus 5.6", prompt: "Fit its trees' solid crowns to the new leafy ones: a few percent smaller or larger." },
  ],
  "proc-woods-mixed-woods": [
    { date: "2026-12-26", kind: "changed", by: "Claude Opus 5.6", prompt: "Fit its trees' solid crowns to the new leafy ones: a few percent smaller or larger." },
  ],
  "proc-woods-oak-woods": [
    { date: "2026-12-26", kind: "changed", by: "Claude Opus 5.6", prompt: "Fit its trees' solid crowns to the new leafy ones: a few percent smaller or larger." },
  ],
  "proc-woods-palms": [
    { date: "2026-12-26", kind: "changed", by: "Claude Opus 5.6", prompt: "Fit its trees' solid crowns to the new leafy ones: a few percent smaller or larger." },
  ],
  "proc-woods-park": [
    { date: "2026-12-26", kind: "changed", by: "Claude Opus 5.6", prompt: "Fit its trees' solid crowns to the new leafy ones: a few percent smaller or larger." },
  ],
  "proc-woods-pine-forest": [
    { date: "2026-12-26", kind: "changed", by: "Claude Opus 5.6", prompt: "Fit its trees' solid crowns to the new leafy ones: a few percent smaller or larger." },
  ],
  "proc-woods-scots-pine-woodland": [
    { date: "2026-12-26", kind: "changed", by: "Claude Opus 5.6", prompt: "Fit its trees' solid crowns to the new leafy ones: a few percent smaller or larger." },
  ],
  "proc-woods-scrub": [
    { date: "2026-12-26", kind: "changed", by: "Claude Opus 5.6", prompt: "Fit its trees' solid crowns to the new leafy ones: a few percent smaller or larger." },
  ],
  "proc-woods-tropical-forest": [
    { date: "2026-12-26", kind: "changed", by: "Claude Opus 5.6", prompt: "Fit its trees' solid crowns to the new leafy ones: a few percent smaller or larger." },
  ],
  "proc-woods-village-orchard": [
    { date: "2026-12-26", kind: "changed", by: "Claude Opus 5.6", prompt: "Fit its trees' solid crowns to the new leafy ones: a few percent smaller or larger." },
  ],
};

type HistoryTable = Readonly<Record<string, readonly HistoryEntry[]>>;

/** A model's history, oldest first; empty when none is recorded. */
export function historyOf(id: string, table: HistoryTable = MODEL_HISTORY): readonly HistoryEntry[] {
  return Object.prototype.hasOwnProperty.call(table, id) ? table[id]! : [];
}

/** The version a maker's name ends with ("Claude Opus 5.6" -> [5, 6]); null for a person or a name without one. */
export function makerVersion(by: string): [number, number] | null {
  const m = /^[A-Z][A-Za-z -]* (\d+)(?:\.(\d+))?$/.exec(by);
  return m ? [Number(m[1]), Number(m[2] ?? 0)] : null;
}

/** What is wrong with the table, one line per problem. */
export function historyTableProblems(ids: Iterable<string>, table: HistoryTable = MODEL_HISTORY): string[] {
  const known = new Set(ids);
  const out: string[] = [];
  for (const [id, entries] of Object.entries(table)) {
    if (!known.has(id)) out.push(`${id}: no such model`);
    if (!entries.length) out.push(`${id}: an empty history`);
    entries.forEach((e, i) => {
      const at = `${id} ${e.date}`;
      const day = new Date(`${e.date}T00:00:00Z`);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(e.date) || Number.isNaN(day.getTime()) || day.toISOString().slice(0, 10) !== e.date) out.push(`${at}: not a YYYY-MM-DD date`);
      if (i > 0 && e.date < entries[i - 1]!.date) out.push(`${at}: older than the entry before it`);
      if (i > 0 && e.kind === "created") out.push(`${at}: created after an earlier entry`);
      if (e.by !== "manual" && !makerVersion(e.by)) out.push(`${at}: "${e.by}" is not a model name with its version, nor "manual"`);
      if (!e.prompt.trim()) out.push(`${at}: no prompt`);
      if (e.prompt.length > HISTORY_PROMPT_MAX) out.push(`${at}: a prompt over ${HISTORY_PROMPT_MAX} characters`);
      if (e.budget === undefined) {
        if (e.kind !== "changed" && e.date >= HISTORY_BUDGET_FROM) out.push(`${at}: no triangle budget`);
      } else if (!Number.isInteger(e.budget) || e.budget <= 0) out.push(`${at}: the triangle budget is not a positive whole number`);
    });
  }
  return out;
}

/** Which of `ids` were last made as a whole by a model older than `version`. */
export interface OlderModels {
  /** Last created or rebuilt by an older version. */
  older: string[];
  /** No creation or rebuild recorded: made before the history was kept. */
  unrecorded: string[];
}

/** Compares version numbers alone, whatever the model's name; a `changed` entry does not make a model newer. */
export function modelsOlderThan(ids: Iterable<string>, version: readonly [number, number], table: HistoryTable = MODEL_HISTORY): OlderModels {
  const out: OlderModels = { older: [], unrecorded: [] };
  for (const id of ids) {
    const made = historyOf(id, table).filter((e) => e.kind !== "changed").at(-1);
    const v = made && makerVersion(made.by);
    if (!made) out.unrecorded.push(id);
    else if (v && (v[0] < version[0] || (v[0] === version[0] && v[1] < version[1]))) out.older.push(id);
  }
  return out;
}
