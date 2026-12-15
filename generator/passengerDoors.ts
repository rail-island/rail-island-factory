// How many passenger doors a vehicle has on each side (docs/models/passenger-doors.md),
// measured on its built GLB: every leaf that a `door` clip of that side moves, placed
// in the model's frame, grouped along the body - leaves closer than DOOR_GAP metres to
// the next are one door (a double door's two leaves, a plug door's leaf and its
// frame). The game times a stop's dwell by it: the riders getting off and on pass
// through these doors (rail-island-webapp docs/gameplay/traffic.md).
// No `node:` imports.

import { parseGlb } from "./glbParse.ts";

/** Leaves further apart than this along the body (metres) are two doors. */
export const DOOR_GAP = 1.5;

type M4 = number[];

interface DoorGltf {
  scenes?: Array<{ nodes: number[]; extras?: { clipDrives?: Record<string, { drive: string; side?: string }> } }>;
  scene?: number;
  nodes: Array<{ children?: number[]; mesh?: number; translation?: number[]; rotation?: number[]; scale?: number[]; matrix?: number[] }>;
  meshes?: Array<{ primitives: Array<{ attributes: Record<string, number> }> }>;
  accessors: Array<{ min?: number[]; max?: number[] }>;
  animations?: Array<{ name?: string; channels: Array<{ target: { node: number } }> }>;
}

const IDENTITY: M4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

function mul(a: M4, b: M4): M4 {
  const o = new Array<number>(16).fill(0);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r]! += a[k * 4 + r]! * b[c * 4 + k]!;
  return o;
}

/** A node's local matrix (column-major), from its matrix or its translation, rotation and scale. */
function local(n: DoorGltf["nodes"][number]): M4 {
  if (n.matrix) return n.matrix;
  const [x, y, z, w] = n.rotation ?? [0, 0, 0, 1];
  const [sx, sy, sz] = n.scale ?? [1, 1, 1];
  const [tx, ty, tz] = n.translation ?? [0, 0, 0];
  return [
    (1 - 2 * (y! * y! + z! * z!)) * sx!, 2 * (x! * y! + z! * w!) * sx!, 2 * (x! * z! - y! * w!) * sx!, 0,
    2 * (x! * y! - z! * w!) * sy!, (1 - 2 * (x! * x! + z! * z!)) * sy!, 2 * (y! * z! + x! * w!) * sy!, 0,
    2 * (x! * z! + y! * w!) * sz!, 2 * (y! * z! - x! * w!) * sz!, (1 - 2 * (x! * x! + y! * y!)) * sz!, 0,
    tx!, ty!, tz!, 1,
  ];
}

const apply = (m: M4, p: number[]): number[] => [
  m[0]! * p[0]! + m[4]! * p[1]! + m[8]! * p[2]! + m[12]!,
  m[1]! * p[0]! + m[5]! * p[1]! + m[9]! * p[2]! + m[13]!,
  m[2]! * p[0]! + m[6]! * p[1]! + m[10]! * p[2]! + m[14]!,
];

/** Leaves along x grouped into doors: how many groups. */
export function countDoors(xs: readonly number[], gap = DOOR_GAP): number {
  const sorted = [...xs].sort((a, b) => a - b);
  let doors = 0;
  let last = -Infinity;
  for (const x of sorted) {
    if (x - last > gap) doors++;
    last = x;
  }
  return doors;
}

/**
 * The passenger doors on each side of a built model: `{ left, right }`, 0 on a side
 * no door clip opens (a model without opening doors has none).
 */
export function passengerDoors(glb: Uint8Array): { left: number; right: number } {
  const g = parseGlb(glb).json as unknown as DoorGltf;
  const scene = g.scenes?.[g.scene ?? 0];
  const drives = scene?.extras?.clipDrives ?? {};
  // every node's world matrix and its parent chain, from the scene's roots down
  const world = new Map<number, M4>();
  const walk = (i: number, parent: M4): void => {
    const m = mul(parent, local(g.nodes[i]!));
    world.set(i, m);
    for (const c of g.nodes[i]!.children ?? []) walk(c, m);
  };
  for (const root of scene?.nodes ?? []) walk(root, IDENTITY);
  /** The middle of every mesh at or under node `i`, along the body (model x). */
  const leafXs = (i: number, out: number[]): void => {
    const n = g.nodes[i]!;
    if (n.mesh !== undefined) {
      for (const prim of g.meshes?.[n.mesh]?.primitives ?? []) {
        const acc = g.accessors[prim.attributes.POSITION!];
        if (!acc?.min || !acc.max) continue;
        const mid = [0, 1, 2].map((k) => (acc.min![k]! + acc.max![k]!) / 2);
        out.push(apply(world.get(i) ?? IDENTITY, mid)[0]!);
      }
    }
    for (const c of n.children ?? []) leafXs(c, out);
  };
  const xs: Record<"left" | "right", number[]> = { left: [], right: [] };
  for (const a of g.animations ?? []) {
    const drive = drives[a.name ?? ""];
    if (drive?.drive !== "door" || (drive.side !== "left" && drive.side !== "right")) continue;
    const nodes = new Set(a.channels.map((c) => c.target.node));
    for (const node of nodes) leafXs(node, xs[drive.side]);
  }
  return { left: countDoors(xs.left), right: countDoors(xs.right) };
}

/** A variant's doors: the parameters it matches (the game resolves them in listed order, later winning) and its count. */
export interface PassengerDoorsVariant {
  params: Record<string, string>;
  left: number;
  right: number;
}

/** A vehicle's exported doors: its default's count per side, and the variants whose count differs. */
export interface PassengerDoors {
  left: number;
  right: number;
  variants?: PassengerDoorsVariant[];
}
