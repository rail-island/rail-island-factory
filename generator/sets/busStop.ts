// The bus and tram stop types (docs/models/sets.md): what stands on ONE side of the
// road at a stop -- a pole with a flag sign at the kerb and, where the road's edge has
// the room, a shelter against its outer edge. The ground is not part of a stop: it
// stands on the strip the road owns, its sidewalk or its gravel edge. The game binds a
// stop to a road segment, finds its pose and grade, decides the FIT and builds this
// side twice, once on each kerb, so the signs face approaching traffic.
//
// The side's frame: x runs along the direction a bus travels past this kerb, z outward
// from the road's centreline, y up from the TOP OF THE STRIP; x = 0 is the stop's own
// point, where the pole stands, and the shelter is behind it. Everything stays inside
// the strip but the flag, which hangs a little over the roadway, above a bus's mirrors
// and clear of its side. A box's axes are the side's (x along, z outward).
//
// Tags the game resolves against the road: every box follows the road's grade, except
// each `level` group -- furniture (a bench, a bin, a stack of crates) the game lifts
// level above the highest point of its footprint, its `supports` stretched down to the
// strip.
//
// Pure data, no imports: bundled into export/sets/busStop.js for the game.

/** What a box is made of. "pavement" is only the game's: the islands of its road stations. */
export type BusStopMaterial = "column" | "sign" | "frame" | "glass" | "roof" | "bench" | "pavement";
export type Rgb = [number, number, number];

/** One part of a stop side: a box, or a round post. */
export interface SideBox {
  x: number; y: number; z: number;
  sx: number; sy: number; sz: number;
  color: Rgb;
  material: BusStopMaterial;
  /** An upright cylinder, `sx` across. */
  round?: true;
  /** Radians the box is turned about the direction of travel (an arched roof's panes): its outer edge goes down. */
  roll?: number;
  /** Near-only detail the far level drops; false marks a part of the silhouette. */
  detail?: boolean;
}

/** A furniture group the game sets level: indices into `boxes`. */
export interface SideLevel { parts: number[]; supports: number[] }

export interface SideBuild { boxes: SideBox[]; level: SideLevel[] }

/** How much of a stop the strip has room for: the pole alone, a slim shelter, or one of full depth. */
export type StopFit = "pole" | "slim" | "full";
export const FITS: readonly StopFit[] = ["pole", "slim", "full"];
/** The narrowest raised sidewalk each shelter stands on, in studs. */
export const MIN_STRIP: Record<"slim" | "full", number> = { slim: 3.4, full: 5.4 };
/** Depth of each shelter, roof included. */
export const SHELTER_DEPTH: Record<"slim" | "full", number> = { slim: 1.8, full: 3 };
/** Where a shelter stands along the road and how long the longest is: on a bend the game turns the whole shelter to the road there. */
export const SHELTER: { x: number; length: number } = { x: -5.6, length: 7.8 };
/** The stretch of road a stop takes, from the pole: back past the shelter, and ahead. */
export const REACH: { behind: number; ahead: number } = { behind: 9.6, ahead: 0.6 };

/** Where a side is built. */
export interface StopSite {
  fit: StopFit;
  /** The strip's edges, studs from the road's centreline: the roadway's edge and the deck's. */
  inner: number;
  outer: number;
  /** What the sign shows: a tram where the road carries tram track. */
  sign: "bus" | "tram";
}

/** The types, in picker order. */
export const TYPES: readonly string[] = ["shelter", "canopy", "historic", "walled", "cargo", "pole"];

/** The types that are closed toward the road: passengers wait in front of them, not under them. */
export const CLOSED_FRONT: readonly string[] = ["walled"];

/** How see-through the shelter glass is. */
export const GLASS_TRANSPARENCY = 0.55;

// --- dimensions (studs) ---
/** Posts reach this far under the strip's top, so none floats over a sloping gravel edge. */
const SINK = 0.25;
/** The pole, from the roadway's edge: past a kerb stone, with its timetable inside a gravel edge. */
const POLE_Z = 0.75;
const POLE_D = 0.17;
const POLE_H = 5;
const PLATE_W = 1;
const PLATE_H = 1.15;
const PLATE_Y = 4.2;
/** Between a shelter's back and the deck's edge. */
const BACK_GAP = 0.15;
/** The middle of every shelter, behind the pole. */
const CX = SHELTER.x;
const BENCH_Y = 0.78;

// --- colours (RGB 0-255) ---
const STEEL: Rgb = [178, 184, 188];
const DARK: Rgb = [56, 62, 68];
const GLASS: Rgb = [180, 205, 225];
const ROOF: Rgb = [48, 54, 60];
const TIMBER: Rgb = [156, 108, 62];
const PALE_TIMBER: Rgb = [186, 148, 98];
const IRON: Rgb = [28, 74, 54];
const WHITE: Rgb = [240, 243, 240];
const CREAM: Rgb = [240, 232, 206];
const LAMP: Rgb = [250, 237, 190];
const BLUE: Rgb = [38, 92, 176];
const TEAL: Rgb = [30, 124, 120];
const AMBER: Rgb = [232, 158, 44];
const LIME: Rgb = [240, 240, 235];
const BLACK: Rgb = [34, 36, 38];

/** How each design's pole is painted, its sign plate, and whether it carries a cast ball on top. */
const POLES: Record<string, { pole: Rgb; plate: Rgb; ball?: true }> = {
  shelter: { pole: STEEL, plate: BLUE },
  canopy: { pole: DARK, plate: TEAL },
  historic: { pole: IRON, plate: IRON, ball: true },
  walled: { pole: DARK, plate: [150, 96, 56] },
  cargo: { pole: DARK, plate: AMBER },
  pole: { pole: STEEL, plate: BLUE },
};

type Out = { boxes: SideBox[]; level: SideLevel[] };
type Size = [number, number, number];
/** The shelter's room: its back line, its depth, and the row its length runs along. */
interface Room { back: number; front: number; depth: number; full: boolean }

const range = (from: number, to: number): number[] => Array.from({ length: to - from }, (_, i) => from + i);
const spread = (n: number, from: number, to: number): number[] => Array.from({ length: n }, (_, i) => (n === 1 ? (from + to) / 2 : from + ((to - from) * i) / (n - 1)));

function put(o: Out, at: Size, size: Size, material: BusStopMaterial, color: Rgb, detail = true): void {
  o.boxes.push({ x: at[0], y: at[1], z: at[2], sx: size[0], sy: size[1], sz: size[2], color, material, detail });
}
/** A round upright from y0 to y1. */
function post(o: Out, x: number, z: number, y0: number, y1: number, d: number, material: BusStopMaterial, color: Rgb, detail = true): void {
  o.boxes.push({ x, y: (y0 + y1) / 2, z, sx: d, sy: y1 - y0, sz: d, color, material, round: true, detail });
}
/** Everything `build` adds stands level, on the parts it says are supports; a group within belongs to it. */
function level(o: Out, build: () => void, supports: () => void): void {
  const start = o.boxes.length, groups = o.level.length;
  build();
  o.level.length = groups;
  const feet = o.boxes.length;
  supports();
  o.level.push({ parts: range(start, o.boxes.length), supports: range(feet, o.boxes.length) });
}

// a slatted bench against the back: three slats, a backrest, two steel frames
function bench(o: Out, x: number, length: number, back: number, wood: Rgb, legs: Rgb): void {
  level(o, () => {
    for (const k of [0, 1, 2]) put(o, [x, BENCH_Y, back - 0.24 - k * 0.24], [length, 0.09, 0.19], "bench", wood);
    for (const y of [1.18, 1.46]) put(o, [x, y, back - 0.1], [length, 0.2, 0.07], "bench", wood);
    for (const s of [-1, 1]) put(o, [x + s * (length / 2 - 0.35), 1.15, back - 0.04], [0.09, 0.85, 0.05], "frame", legs);
  }, () => {
    const h = BENCH_Y - 0.045;
    for (const s of [-1, 1]) for (const z of [0.2, 0.74]) put(o, [x + s * (length / 2 - 0.35), h / 2, back - z], [0.09, h, 0.09], "frame", legs);
  });
}
function bin(o: Out, x: number, z: number, body: Rgb, lid: Rgb): void {
  level(o, () => post(o, x, z, 1.05, 1.15, 0.6, "roof", lid), () => post(o, x, z, 0, 1.05, 0.52, "frame", body));
}

// the pole at the kerb, its flag toward the road and a timetable at eye level on the
// side away from the oncoming bus. Nothing runs through anything else: the plate hangs
// between two arms beside the pole, the case is strapped to its face.
function buildPole(o: Out, type: string, site: StopSite): void {
  const style = POLES[type]!, z = site.inner + POLE_Z, r = POLE_D / 2;
  post(o, 0, z, -SINK, POLE_H, POLE_D, "column", style.pole, false);
  post(o, 0, z, 0, 0.12, 0.36, "column", style.pole);
  if (style.ball) {
    post(o, 0, z, POLE_H, POLE_H + 0.1, 0.12, "column", style.pole);
    post(o, 0, z, POLE_H + 0.1, POLE_H + 0.34, 0.26, "column", style.pole);
    for (const y of [1.1, 3.3]) post(o, 0, z, y, y + 0.1, 0.26, "column", style.pole);
  } else post(o, 0, z, POLE_H, POLE_H + 0.05, 0.22, "column", style.pole);
  const edge = z - r - 0.08, middle = edge - PLATE_W / 2;
  for (const s of [-1, 1]) put(o, [0, PLATE_Y + s * (PLATE_H / 2 + 0.035), z - r - (PLATE_W + 0.08) / 2], [0.07, 0.07, PLATE_W + 0.08], "column", style.pole);
  put(o, [0, PLATE_Y, middle], [0.07, PLATE_H, PLATE_W], "sign", style.plate, false);
  for (const s of [-1, 1]) {
    // thin layers on the face, each on top of the one under it
    const on = (layer: number, y: number, dz: number, h: number, w: number, color: Rgb): void =>
      put(o, [s * (0.045 + layer * 0.02), PLATE_Y + y, middle + dz], [0.02, h, w], "sign", color);
    if (site.sign === "tram") {
      on(0, -0.06, 0, 0.66, 0.5, WHITE);
      on(0, 0.33, 0, 0.12, 0.05, WHITE);
      on(0, 0.42, 0, 0.05, 0.44, WHITE);
      on(0, -0.47, 0, 0.05, 0.72, WHITE);
      on(1, 0.06, 0, 0.24, 0.38, style.plate);
      for (const dz of [-0.15, 0.15]) on(1, -0.27, dz, 0.07, 0.09, style.plate);
    } else {
      on(0, 0.04, 0, 0.66, 0.62, WHITE);
      for (const dz of [-0.22, 0.22]) on(0, -0.35, dz, 0.12, 0.13, WHITE);
      for (const dz of [-0.37, 0.37]) on(0, 0.12, dz, 0.2, 0.06, WHITE);
      on(1, 0.11, 0, 0.26, 0.5, style.plate);
      for (const dz of [-0.21, 0.21]) on(1, -0.19, dz, 0.07, 0.1, style.plate);
    }
  }
  const x = r + 0.05;
  put(o, [x, 2.25, z], [0.1, 1.05, 0.66], "frame", style.pole);
  put(o, [x + 0.06, 2.18, z], [0.02, 0.8, 0.54], "sign", CREAM);
  put(o, [x + 0.06, 2.67, z], [0.02, 0.12, 0.54], "sign", style.plate);
  for (const y of [2.45, 2.32, 2.19, 2.06, 1.93]) put(o, [x + 0.075, y, z], [0.01, 0.03, 0.42], "sign", DARK);
}

// steel and glass: panes between slender round posts, a flat roof with a coloured edge
function buildGlass(o: Out, m: Room): void {
  const L = 6, h = 3.95, x0 = CX - L / 2, x1 = CX + L / 2, back = m.back - 0.1;
  // the slim one leaves its front row out: the roof hangs from the back
  const rows = m.full ? [back, m.front + 0.35] : [back];
  for (const x of [x0, x1]) for (const z of rows) post(o, x, z, -SINK, h, 0.18, "frame", DARK, false);
  const paneL = L / 3;
  for (const k of [0, 1, 2]) put(o, [x0 + paneL * (k + 0.5), 2, back], [paneL - 0.14, 3.2, 0.06], "glass", GLASS, false);
  for (const x of [x0 + paneL, x1 - paneL]) put(o, [x, h / 2, back], [0.08, h, 0.1], "frame", DARK);
  for (const y of [0.32, 3.68]) put(o, [CX, y, back], [L, 0.08, 0.1], "frame", DARK);
  put(o, [CX, 2.05, back - 0.05], [L - 0.3, 0.07, 0.02], "sign", WHITE);
  const side = m.full ? m.depth * 0.7 : m.depth * 0.6;
  for (const x of [x0, x1]) {
    put(o, [x, 2, back - 0.12 - side / 2], [0.06, 3.2, side], "glass", GLASS, false);
    put(o, [x, 2.05, back - 0.12 - side / 2], [0.09, 0.07, side - 0.2], "sign", WHITE);
  }
  const depth = m.back - m.front;
  put(o, [CX, h + 0.08, (m.back + m.front) / 2], [L + 0.36, 0.16, depth], "roof", ROOF, false);
  put(o, [CX, h + 0.1, m.front - 0.04], [L + 0.36, 0.3, 0.08], "roof", BLUE, false);
  put(o, [CX, h - 0.03, m.front + depth / 2], [L * 0.6, 0.06, 0.18], "sign", LAMP);
  bench(o, CX - 0.6, 3.8, back - 0.1, TIMBER, DARK);
}

// a long canopy reaching out from a timber back wall, two benches and a departure board
function buildCanopy(o: Out, m: Room): void {
  const L = 7.6, h = 4.35, x0 = CX - L / 2, x1 = CX + L / 2, back = m.back - 0.12;
  const xs = [x0 + 0.5, CX, x1 - 0.5];
  for (const x of xs) put(o, [x, (h - SINK) / 2, back], [0.24, h + SINK, 0.22], "frame", DARK, false);
  // the arms the roof rests on, and the roof: a thin dark sheet over a timber soffit
  const depth = m.back - m.front;
  for (const x of xs) put(o, [x, h + 0.05, (m.back + m.front) / 2 + 0.1], [0.16, 0.18, depth - 0.3], "frame", DARK);
  put(o, [CX, h + 0.2, (m.back + m.front) / 2], [L, 0.12, depth - 0.1], "bench", TIMBER, false);
  put(o, [CX, h + 0.33, (m.back + m.front) / 2], [L + 0.2, 0.14, depth], "roof", ROOF, false);
  put(o, [CX, h + 0.27, m.front - 0.04], [L + 0.2, 0.3, 0.08], "roof", TEAL, false);
  put(o, [CX, 1.75, back - 0.02], [L - 0.7, 2.9, 0.1], "bench", TIMBER, false);
  for (const y of spread(9, 0.6, 2.95)) put(o, [CX, y, back - 0.08], [L - 0.7, 0.035, 0.03], "frame", [104, 70, 40]);
  for (const s of [-1, 1]) bench(o, CX + s * 1.85, 2.7, back - 0.1, PALE_TIMBER, DARK);
  // the board hangs across the sidewalk, read from both ends
  const bw = Math.min(1.5, depth - 0.5), bz = (m.back + m.front) / 2;
  for (const s of [-1, 1]) put(o, [x1 - 1.1, h - 0.1, bz + s * bw * 0.35], [0.06, 0.4, 0.06], "frame", DARK);
  put(o, [x1 - 1.1, h - 0.6, bz], [0.16, 0.66, bw], "frame", BLACK);
  for (const s of [-1, 1]) for (const k of [0, 1, 2]) {
    put(o, [x1 - 1.1 + s * 0.09, h - 0.42 - k * 0.18, bz - bw * 0.12], [0.02, 0.08, bw * 0.5], "sign", AMBER);
    put(o, [x1 - 1.1 + s * 0.09, h - 0.42 - k * 0.18, bz + bw * 0.33], [0.02, 0.08, bw * 0.16], "sign", AMBER);
  }
  put(o, [CX - 1, h + 0.11, bz], [3, 0.05, 0.18], "sign", LAMP);
}

// cast iron: moulded round posts, a fretted beam, a glass barrel roof between iron ribs
function buildHistoric(o: Out, m: Room): void {
  const L = 6.4, h = 3.55, x0 = CX - L / 2, x1 = CX + L / 2, back = m.back - 0.2, front = m.front + 0.2;
  const rows = [back, front];
  for (const x of [x0 + 0.15, x1 - 0.15]) for (const z of rows) {
    post(o, x, z, -SINK, h, 0.17, "column", IRON, false);
    post(o, x, z, 0, 0.42, 0.34, "column", IRON);
    for (const [y, d] of [[0.42, 0.26], [2.75, 0.25], [h - 0.2, 0.3]] as const) post(o, x, z, y, y + 0.1, d, "column", IRON);
  }
  for (const z of rows) put(o, [CX, h + 0.1, z], [L, 0.2, 0.14], "column", IRON, z === back);
  // the fretwork under the front beam: drops of two lengths
  spread(17, x0 + 0.4, x1 - 0.4).forEach((x, i) => put(o, [x, h - (i % 2 ? 0.08 : 0.13), front], [0.09, i % 2 ? 0.16 : 0.26, 0.06], "column", IRON));
  // the barrel: chords of an arc over the depth, a pane and the ribs on each
  const mid = (m.back + m.front) / 2, half = (m.back - m.front) / 2 - 0.05, rise = half * 0.55;
  const R = (half * half + rise * rise) / (2 * rise), a0 = Math.asin(half / R), N = 6;
  const point = (k: number): [number, number] => { const a = -a0 + (2 * a0 * k) / N; return [mid + R * Math.sin(a), h + 0.2 + rise - R + R * Math.cos(a)]; };
  for (let k = 0; k < N; k++) {
    const [z0, y0] = point(k), [z1, y1] = point(k + 1), len = Math.hypot(z1 - z0, y1 - y0), roll = Math.atan2(y0 - y1, z1 - z0);
    const chord = (x: number, sx: number, sy: number, material: BusStopMaterial, color: Rgb, detail: boolean): void => {
      o.boxes.push({ x, y: (y0 + y1) / 2, z: (z0 + z1) / 2, sx, sy, sz: len + (material === "glass" ? 0 : 0.03), color, material, roll, detail });
    };
    chord(CX, L, 0.05, "glass", [196, 220, 212], false);
    for (const x of spread(5, x0 + 0.05, x1 - 0.05)) chord(x, 0.1, 0.12, "column", IRON, true);
  }
  put(o, [CX, h + 0.24 + rise, mid], [L + 0.1, 0.1, 0.12], "column", IRON);
  // an iron dado along the back with panes over it; in the deep one it turns the corners
  put(o, [CX, 0.72, back], [L - 0.4, 0.95, 0.07], "column", IRON, false);
  put(o, [CX, 2.35, back], [L - 0.4, 2.15, 0.05], "glass", GLASS, false);
  for (const x of spread(5, x0 + 0.15, x1 - 0.15).slice(1, -1)) put(o, [x, 2.35, back], [0.08, 2.2, 0.1], "column", IRON);
  for (const y of [1.24, 2.9]) put(o, [CX, y, back], [L - 0.3, 0.09, 0.11], "column", IRON);
  if (m.full) for (const x of [x0 + 0.15, x1 - 0.15]) {
    put(o, [x, 0.72, back - 0.7], [0.07, 0.95, 1.2], "column", IRON, false);
    put(o, [x, 2.05, back - 0.7], [0.05, 1.55, 1.2], "glass", GLASS, false);
    put(o, [x, 1.24, back - 0.7], [0.11, 0.09, 1.25], "column", IRON);
  }
  bench(o, CX, 4.2, back - 0.12, [134, 82, 44], IRON);
}

// a small whitewashed waiting room, as beside a village road: a doorway and a window to
// sit in facing the road, both framed in stone, a papered back wall with a bench, and a
// tiled gable roof on dark timber, its eaves out over the front
function walledRoom(o: Out, m: Room): void {
  const L = 6.6, T = 0.18, x0 = CX - L / 2, x1 = CX + L / 2, STONE: Rgb = [150, 150, 146], BEAM: Rgb = [66, 48, 38];
  const eave = m.full ? 0.7 : 0.4, front = m.front + eave, back = m.back - 0.15, H = 3.6;
  // the roof: the ridge over the middle of the room and its eaves, the same fall both ways
  const zf = m.front, zb = m.back, ridge = (zf + zb) / 2, fall = m.full ? 0.62 : 0.75, eaveY = H - eave * fall;
  /** The underside of the roof over the strip at z. */
  const under = (z: number): number => eaveY + ((zb - zf) / 2 - Math.abs(z - ridge)) * fall;
  const wall = (from: number, to: number, y0: number, y1: number): void =>
    put(o, [(from + to) / 2, (y0 + y1) / 2, front + T / 2], [to - from, y1 - y0, T], "bench", LIME, false);
  // the front, from the pole's end: a pier, the doorway, a pier, the window, a pier
  const door = [x1 - 2.75, x1 - 1.05] as const, sill = 0.92, head = 2.5, pane = [x0 + 1, x0 + 2.75] as const;
  wall(door[1], x1, -SINK, H);
  wall(pane[1], door[0], -SINK, H);
  wall(x0, pane[0], -SINK, H);
  wall(pane[0], pane[1], -SINK, sill);
  wall(pane[0], pane[1], head, H);
  wall(door[0], door[1], head, H);
  // the ends: a wall up to the eaves behind, courses under the gable above
  const low = under(back) - 0.02, peak = under(ridge), z0 = front + T;
  for (const x of [x0 + T / 2, x1 - T / 2]) {
    put(o, [x, (low - SINK) / 2, (z0 + back) / 2], [T, low + SINK, back - z0], "bench", LIME, false);
    const N = 9;
    for (let k = 0; k < N; k++) {
      const y = low + ((peak - low) * (k + 0.5)) / N, half = (peak - y) / fall;
      const za = Math.max(front, ridge - half), ze = Math.min(back, ridge + half);
      if (ze > za) put(o, [x, y, (za + ze) / 2], [T, (peak - low) / N + 0.005, ze - za], "bench", LIME, k % 4 !== 1);
    }
  }
  put(o, [CX, (low - SINK) / 2, back - T / 2], [L - 2 * T, low + SINK, T], "bench", LIME, false);
  // the paper: a small repeated figure behind the openings
  const paper = back - T - 0.02;
  put(o, [CX, 1.45, paper], [L - 2 * T, 2.6, 0.03], "sign", [206, 206, 198]);
  for (const [k, y] of spread(7, 0.65, 2.55).entries()) for (const x of spread(19, x0 + 0.45, x1 - 0.45)) put(o, [x + (k % 2) * 0.14, y, paper - 0.02], [0.1, 0.16, 0.01], "sign", [128, 132, 132]);
  // stone round both openings, block by block
  const block = (x: number, y: number, w: number, h: number, k: number): void =>
    put(o, [x, y, front - 0.03], [w, h, 0.1], "bench", k % 2 ? STONE : [168, 167, 161]);
  for (const [[a, b], foot] of [[door, 0], [pane, sill]] as const) {
    const n = Math.round((head - foot) / 0.36), h = (head - foot) / n;
    for (let k = 0; k < n; k++) for (const x of [a - 0.09, b + 0.09]) block(x, foot + h * (k + 0.5), k % 2 ? 0.2 : 0.26, h - 0.03, k);
    for (const [k, x] of spread(5, a, b).entries()) block(x, head + 0.12, (b - a) / 4 - 0.03, 0.24, k);
  }
  // the timber seat in the window, with a pot of flowers on it
  put(o, [(pane[0] + pane[1]) / 2, sill + 0.05, front + T / 2 - 0.1], [pane[1] - pane[0] + 0.3, 0.1, T + 0.4], "bench", TIMBER);
  post(o, pane[1] - 0.3, front + T / 2, sill + 0.1, sill + 0.36, 0.24, "bench", [176, 92, 60]);
  post(o, pane[1] - 0.3, front + T / 2, sill + 0.36, sill + 0.62, 0.34, "bench", [92, 140, 58]);
  // the roof, each slope: boards on rafters, rows of tiles from the eave to the ridge
  const pitch = Math.atan(fall), c = Math.cos(pitch), W = L + 2 * 0.4, half = (zb - zf) / 2;
  const TILES: Rgb[] = [[158, 78, 56], [142, 66, 48]];
  for (const side of [-1, 1]) {
    // a part of the slope `d` studs from the ridge, turned with it, `lift` over the walls
    const on = (d: number, x: number, sx: number, sy: number, sz: number, lift: number, color: Rgb, detail: boolean, tilt = 0): void => {
      o.boxes.push({ x, y: under(ridge + d) + lift, z: ridge + side * d, sx, sy, sz, color, material: "bench", roll: side * (pitch + tilt), detail });
    };
    on(half / 2, CX, W, 0.16, half / c, 0.09, BEAM, true);
    on(half / 2, CX, W, 0.05, half / c, 0.2, TILES[0]!, false);
    const rows = Math.max(3, Math.round(half / 0.34)), step = half / rows;
    for (let k = 0; k < rows; k++) on(step * (k + 0.5), CX, W + 0.06, 0.08, step / c + 0.06, 0.23, TILES[k % 2]!, true, -0.1);
    // the rolls of the tiles down the slope, a barge board at each end
    for (const x of spread(22, CX - W / 2 + 0.12, CX + W / 2 - 0.12)) on(half / 2, x, 0.1, 0.05, half / c, 0.29, [172, 90, 64], true);
    for (const s2 of [-1, 1]) on(half / 2, CX + s2 * (W / 2 + 0.03), 0.07, 0.3, half / c, 0.1, BEAM, true);
  }
  for (const x of spread(9, CX - W / 2 + 0.2, CX + W / 2 - 0.2)) o.boxes.push({ x, y: under(zf + eave / 2) - 0.04, z: zf + eave / 2 + 0.04, sx: 0.12, sy: 0.14, sz: eave / c, color: BEAM, material: "bench", roll: -pitch, detail: true });
  put(o, [CX, under(ridge) + 0.33, ridge], [W + 0.1, 0.14, 0.24], "bench", [130, 60, 44], true);
  // the name board on the wall over the openings: two words in a fine hand
  const by = 3, bz = front - 0.04;
  put(o, [CX, by, bz], [3.5, 0.36, 0.07], "bench", [196, 140, 92]);
  for (const [from, n] of [[1.35, 12], [-0.45, 9]] as const) for (let k = 0; k < n; k++) {
    const tall = k === 0 || k % 4 === 3;
    put(o, [CX + from - k * 0.105, by + (tall ? 0.035 : 0), bz - 0.04], [0.065, tall ? 0.2 : 0.11, 0.015], "sign", BLACK);
  }
  bench(o, CX + 0.6, 4, back - T - 0.04, TIMBER, DARK);
}

// a house does not lean with the street: the whole room stands level, on a stone plinth
// that reaches down to the sidewalk wherever that falls away
function buildWalled(o: Out, m: Room): void {
  const front = m.front + (m.full ? 0.7 : 0.4) - 0.08, back = m.back - 0.07;
  level(o, () => walledRoom(o, m), () => put(o, [CX, 0.05, (front + back) / 2], [6.76, 0.1, back - front], "bench", [140, 139, 133], false));
}

// a loading stop: crates on pallets under a ribbed steel roof, striped bollards at the kerb side
function buildCargo(o: Out, m: Room): void {
  const L = 7, h = 4.3, x0 = CX - L / 2, x1 = CX + L / 2, back = m.back - 0.15, depth = m.back - m.front, mid = (m.back + m.front) / 2;
  const rows = m.full ? [back, m.front + 0.3] : [back];
  for (const x of [x0 + 0.2, x1 - 0.2]) for (const z of rows) put(o, [x, (h - SINK) / 2, z], [0.24, h + SINK, 0.24], "frame", DARK, false);
  for (const z of rows) put(o, [CX, h + 0.08, z], [L, 0.2, 0.18], "frame", DARK, false);
  put(o, [CX, h + 0.24, mid], [L + 0.2, 0.12, depth], "roof", [112, 122, 130], false);
  for (const x of spread(15, x0, x1)) put(o, [x, h + 0.33, mid], [0.14, 0.07, depth], "roof", [130, 140, 148]);
  put(o, [CX, h + 0.2, m.front - 0.04], [L + 0.2, 0.3, 0.08], "sign", AMBER, false);
  for (const y of [1.3, 2.6]) put(o, [CX, y, back], [L - 0.4, 0.14, 0.08], "frame", DARK);
  const d = m.full ? 1.6 : 1, cz = back - 0.2 - d / 2;
  const stack = (x: number, w: number, crates: readonly { dx: number; y: number; w: number; h: number; color: Rgb }[]): void => level(o, () => {
    put(o, [x, 0.3, cz], [w, 0.08, d], "bench", PALE_TIMBER);
    for (const c of crates) {
      put(o, [x + c.dx, 0.34 + c.y + c.h / 2, cz], [c.w, c.h, d - 0.12], "bench", c.color, false);
      for (const s of [-1, 1]) put(o, [x + c.dx + s * (c.w / 2 - 0.1), 0.34 + c.y + c.h / 2, cz - d / 2 + 0.04], [0.12, c.h, 0.05], "bench", [112, 78, 46]);
      put(o, [x + c.dx, 0.34 + c.y + c.h / 2, cz - d / 2 + 0.05], [c.w - 0.3, 0.14, 0.04], "bench", [112, 78, 46]);
    }
  }, () => { for (const s of [-1, 0, 1]) put(o, [x + s * (w / 2 - 0.12), 0.13, cz], [0.18, 0.26, d], "bench", [132, 100, 62]); });
  stack(CX - 1.7, 2.1, [{ dx: 0, y: 0, w: 1.9, h: 1.3, color: [184, 142, 91] }, { dx: -0.3, y: 1.3, w: 1.2, h: 0.9, color: [166, 122, 72] }]);
  stack(CX + 1.1, 1.9, [{ dx: 0, y: 0, w: 1.7, h: 1.05, color: [172, 130, 80] }]);
  // the bollards stand in line with the shelter's front, the way past them left free
  for (const x of [x0 + 0.2, CX, x1 - 0.2]) {
    const z = m.front + (m.full ? 0.75 : 0.2);
    post(o, x, z, -SINK, 1.2, 0.28, "column", AMBER);
    for (const y of [0.45, 0.85]) post(o, x, z, y, y + 0.16, 0.3, "column", BLACK);
  }
}

const SHELTERS: Record<string, (o: Out, m: Room) => void> = {
  shelter: buildGlass, canopy: buildCanopy, historic: buildHistoric, walled: buildWalled, cargo: buildCargo,
};

/**
 * Everything one side of a stop of `type` is built from on its strip: the shelter the
 * site has room for (none for "pole", and none in the pole-only type), then the pole and
 * its sign. An unknown type builds as the glass shelter.
 */
export function buildSide(type: string, site: StopSite): SideBuild {
  const t = TYPES.includes(type) ? type : "shelter";
  const o: Out = { boxes: [], level: [] };
  const build = SHELTERS[t];
  if (build && site.fit !== "pole") {
    const back = site.outer - BACK_GAP, depth = SHELTER_DEPTH[site.fit];
    build(o, { back, front: back - depth, depth, full: site.fit === "full" });
    if (t !== "cargo" && t !== "walled") bin(o, -1.1, back - 0.35, t === "historic" ? IRON : DARK, t === "historic" ? IRON : POLES[t]!.plate);
  }
  buildPole(o, t, site);
  return o;
}
