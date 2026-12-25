// Fixtures for the C++ transpiler's module rules (test/cppTranspile.test.ts): the module state
// a build writes, a literal that spreads a record, an optional array converted to another shape.
// Never built; only transpiled.
import { NATIVE } from "../../../generator/nativeTarget.ts";

interface Spec {
  color: string;
  roughness?: number;
}
const BASE: Record<string, Spec> = { stone: { color: "#aaaaaa" } };
// TypeScript types this by `plaster` alone; it holds `stone` too
const palette = { ...BASE, plaster: { color: "#dfcba4" } };
export function paletteSize(): number {
  return Object.keys(palette).length;
}

const CACHE = new Map<string, number[]>();
const SEEN = new WeakMap<object, number>();
const TABLE = new Map<string, number>([["a", 1]]);
let calls = 0;
export function cached(k: string): number {
  calls++;
  SEEN.set(CACHE, calls);
  const hit = CACHE.get(k);
  if (hit) return hit[0]!;
  CACHE.set(k, [TABLE.get(k) ?? 0]);
  CACHE.get(k)!.push(calls);
  return CACHE.get(k)![0]!;
}

interface Wide {
  x: number;
  tag: string;
}
interface Narrow {
  x: number;
}
interface Holder {
  list?: Wide[];
}
interface View {
  list?: Narrow[];
}
export function view(h: Holder): View {
  return h;
}

// `this` cast to a structural type: C++ would copy the object, so the swap is refused
class Holds {
  readonly m: number = 1;
  swap(v: number): number {
    const self = this as { m: number };
    const old = self.m;
    self.m = v;
    return old;
  }
}

export function castsThis(): number {
  return new Holds().swap(2);
}

// a spread of a Partial of the same shape: its absent fields keep the literal's
export interface Livery { name: string; colour: Spec; size?: number }
export function withLivery(colour: Spec, o: Partial<Livery> = {}): Livery {
  return { name: "base", colour, size: 1, ...o };
}

// an optional chain stops at its first nullish link, the links after it included
export interface Trailer { body: { kind: string }; kind: string }
export function firstTrailerKind(trailers?: Trailer[]): boolean {
  return trailers?.[0]?.body.kind === "logs";
}

// a Set of a union of object types: one merged struct in C++, each element a copy, so refused
export interface Piece { draw: number; rank?: number }
export interface Pane { u: number; rank?: number }
export function dropsBoth(p: Piece, w: Pane): boolean {
  const gone = new Set<Piece | Pane>([p, w]);
  return gone.has(p);
}

// identities from a merged union: the array literal joins {key: Wing} and {key: Fin} into one
// struct whose key is a copy, so a Set of the keys would never find the original; refused
export interface Wing { span: number; optional?: number }
export interface Fin { height: number; optional?: number }
type Keyed = { rank: number; key: object };
export function keysOf(ws: Wing[], fs: Fin[]): boolean {
  const all: Keyed[] = [...ws.map((w) => ({ rank: 1, key: w })), ...fs.map((f) => ({ rank: 2, key: f }))].sort((a, b) => a.rank - b.rank);
  return new Set(all.map((k) => k.key)).has(ws[0]!);
}

// typeof on a three-way union: the test goes into the inner union
export function wallKind(wall: string | readonly number[] | ((u: number) => string)): number {
  return typeof wall === "object" ? wall.length : typeof wall === "function" ? 1 : 0;
}
export function wallBands(wall: string | readonly number[] | ((u: number) => string)): number {
  return Array.isArray(wall) ? 1 : 0;
}

// a palette per livery, the literals merged into one struct: a livery's record has only its own keys
export const LIVERIES = {
  red: { palette: { body: { color: "#ff0000" }, cream: { color: "#eeeecc" } } },
  blue: { palette: { body: { color: "#0000ff" }, roof: { color: "#333333" } } },
};
interface Liv { palette: Record<string, Spec> }
export function liveryPalette(key: "red" | "blue"): number {
  const l: Liv = LIVERIES[key];
  const p: Record<string, Spec> = { ...BASE, ...l.palette };
  return Object.keys(p).length;
}

// bands of two lengths in one table: each converts to the 4-tuple by its own kind
export type Band4 = readonly [y0: number, y1: number, mat: string, rib?: string];
export const BANDS = {
  plain: { hood: [[0, 1, "body"], [1, 2, "cream"]] },
  ribbed: { hood: [[0, 1, "body", "rib"], [1, 2, "cream"]] },
} as const satisfies Record<string, { hood: readonly Band4[] }>;
export function hoodMat(key: "plain" | "ribbed"): string {
  const hood: readonly Band4[] = BANDS[key].hood;
  return hood[0]![2];
}

// object rest of a record: the named keys left out
export function withoutSystem(v?: Record<string, string>): number {
  const { system: _s, ...rest } = v ?? {};
  return Object.keys(rest).length;
}

// for-of over a string walks its code points
export function letterCount(text: string): number {
  let n = 0;
  for (const ch of text) if (ch !== " ") n++;
  return n;
}

// top-level statements run when the module loads: a loop filling a table, an assignment into one
const STEPS: number[] = [];
for (let i = 0; i < 3; i++) STEPS.push(i * 0.5);
const NAMED: Record<string, number> = { a: 1 };
NAMED["b"] = 2;
export function stepsAndNames(): number {
  return STEPS.length + Object.keys(NAMED).length;
}

/** A load's own parts, typed apart from the core's: reading them into the core's type converts. */
interface LoadInside {
  parts: Array<{ name: string; pivot: number }>;
}
interface CoreParts {
  parts: Array<{ name: string; pivot: number; bogie?: boolean }>;
}

/** Writes through a converted array: C++ made `parts` a copy, so the push would be lost. */
export function pushesIntoCopy(inside: LoadInside, core: CoreParts): number {
  const parts: CoreParts["parts"] = inside.parts;
  parts.push({ name: "step", pivot: 0 });
  return parts.length + core.parts.length;
}

/** Cuts a converted array: the original would keep its length. */
export function cutsCopy(inside: LoadInside): number {
  const parts: CoreParts["parts"] = inside.parts;
  parts.length = 0;
  return inside.parts.length;
}

/** A face's material, `null` for none and absent for the default: C++ cannot tell them apart. */
export function blockFaces(mats: { side?: string | null; top?: string | null }): number {
  const { side = null, top = side } = mats;
  return (side ? 1 : 0) + (top ? 1 : 0);
}

/** The same with `false` for none: a value C++ keeps apart from an absent one. */
export function blockFacesFalse(mats: { side?: string | false; top?: string | false }): number {
  const { side = false, top = side } = mats;
  return (side ? 1 : 0) + (top ? 1 : 0);
}

/** A null kept apart from an absent bumper by a strict test. */
export function bumperOrDefault(fin: { bumper?: number | null }): number {
  if (fin.bumper === null) return -1;
  return fin.bumper ?? 0.22;
}

const EMBED: Record<string, number> = { glass: 0.01, trim: 0.02 };

/** A record's missing key read as undefined, though TypeScript types the read as a number. */
export function embedOf(mat: string, list: number[], i: number): number {
  const known = EMBED[mat] === undefined ? 0 : 1;
  return (EMBED[mat] ?? 0) + (list[i] ?? -1) + known;
}

/** A null hidden by `!`: TypeScript types `a` as a number, so C++ makes it one and the test is constant. */
export function cellEdge(bounds: Array<number | null>, i: number): number {
  const a = bounds[i]!;
  return a === null ? -1 : a;
}

/** Two optional numbers compared: an absent door is not door 0. */
export function sameDoor(cells: Array<{ door?: number }>, door: number | undefined): boolean {
  const last = cells.length ? cells[cells.length - 1] : undefined;
  return !!last && last.door === door;
}

export interface Nose { len: number; tip: number }

/** One object at both ends, told apart by identity: a wider literal converted to Nose twice. */
export function endFlips(): number[] {
  const hood = { len: 0.05, tip: 0.98, power: 2 };
  const ends: { front?: Nose; rear?: Nose } = { front: hood, rear: hood };
  return [ends.front, ends.rear].map((n) => (n === ends.rear ? 1 : 0));
}

export type Verdict = boolean | { skipTo: number; party?: boolean };

function walkRun(n: number, tryPlace: (at: number) => Verdict): number {
  let placed = 0;
  for (let i = 0; i < n; i++) {
    const v = tryPlace(i);
    if (v === true) placed++;
    else if (v !== false) placed += 100;
  }
  return placed;
}

/** A callback whose literal result converts to the declared union: its booleans kept. */
export function placedCount(): number {
  return walkRun(4, (at) => {
    if (at % 2) return true;
    return at > 2 ? { skipTo: at + 1, party: at > 3 } : false;
  });
}

/** A pattern element past a shorter tuple's end: undefined there, not a number. */
export function sidesOf(spans: ReadonlyArray<readonly [number, number] | readonly [number, number, number]>, sd: number): number {
  let n = 0;
  for (const [d0, d1, side] of spans) {
    if (side !== undefined && side !== sd) continue;
    n += d1 - d0;
  }
  return n;
}

export interface EndShape { tip: number; paint?: string; windows?: number[] }

function plainEnd(): { tip: number } {
  return { tip: 1 };
}

/** A spread of `a ?? b`, typed as the narrower b: a's own fields are copied all the same. */
export function endOf(given: EndShape | undefined): EndShape {
  return { ...(given ?? plainEnd()), paint: given?.paint ?? "grey" };
}

export interface Series { len: number; pan?: boolean | "lead" }

/** A spread of a Partial without the union field: the base's value stays. */
export function leadOf(s: Series, lead?: Partial<Series>): Series {
  return lead ? { ...s, ...lead } : s;
}

/** An element past the array's end compared with a value: undefined is not false. */
export function keptTrucks(all: number[], trucks: readonly boolean[]): number[] {
  return all.filter((_, i) => trucks[i] !== false);
}

/** Kept alive by a bare `void` at module level, as worldTramsEurope.ts does with its imports. */
function keptShape(w: number): number[] {
  return [w];
}
function keptPole(a: number, b: number): number {
  return a + b;
}
void keptShape; void keptPole;
export function keptAlive(x: number): number {
  void x;
  void undefined;
  return keptPole(x, 1);
}

/** A surface's depths by row, kept from build to build (`DEPTH`, cnCrh380am.ts). */
const DEPTHS = new Map<number, Map<number, number>>();
export function depthAt(x: number, y: number): number {
  let row = DEPTHS.get(y);
  if (!row) DEPTHS.set(y, (row = new Map()));
  let v = row.get(x);
  if (v === undefined) { v = Math.sqrt(x * x + y * y); row.set(x, v); }
  return v;
}

/** Rows made elsewhere than where they are stored: not kept, but reset by every build. */
const LOOSE = new Map<number, Map<number, number>>();
export function looseAt(x: number, y: number): number {
  const row = LOOSE.get(y) ?? new Map<number, number>();
  LOOSE.set(y, row);
  row.set(x, x + y);
  return row.size;
}

/** An array cut back to a length it had (sets/busStop.ts `level`). */
export function cutBack(a: number[], add: () => void): number {
  const n = a.length;
  add();
  a.length = n;
  return a.length;
}

/** `x!` of a type parameter is `T & {}` (oldTownHouses.ts `thin`). */
function everyOther<T>(all: readonly T[]): T[] {
  return Array.from({ length: Math.ceil(all.length / 2) }, (_, k) => all[k * 2]!);
}
export function halfOf(ring: Array<[number, number]>): Array<[number, number]> {
  return everyOther(ring);
}

/** A tuple taken apart into an object's fields (previews/blockKit.ts `layout`). */
function windowOf(n: number): [number, number] {
  return [n, n + 1];
}
export function heights(n: number): { min?: number; max?: number } {
  const o: { min?: number; max?: number } = {};
  [o.min, o.max] = windowOf(n);
  return o;
}

/** A spread call after another call: evaluated in order (westernStar4900.ts). */
let steps = 0;
const step = (by: number): number => (steps += by);
const pairOf = (n: number): [number, number] => [step(n), step(n)];
function four(a: number, b: number, c: number, d: number): number {
  return a * 1000 + b * 100 + c * 10 + d;
}
export function inOrder(): number {
  return four(step(1), 0, ...pairOf(1));
}

/** Short arrays of numbers only read by index (MeshCore.tri), and ones used otherwise. */
export function crossX(a: number[], b: number[]): number {
  const u = [a[0]! + 1, a[1]!, a[2]!];
  const v = [b[0]!, b[1]!, b[2]!];
  const written = [1, 2];
  written[0] = 5;
  const whole = [3, 4];
  const list: number[][] = [whole];
  return u[1]! * v[2]! - u[2]! * v[1]! + written[0]! + list.length;
}

/** A type guard on `unknown` (sets/blockType.ts `rollBlockParams`). */
export function heightOr(o: { min?: number }, other: number): number {
  const ok = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n) && n >= 0;
  return ok(o.min) ? o.min : other;
}

/** A new object passed as a narrower shape (CabNose.atSlice's query), and one that is held. */
interface Asked { u: number }
function asked(u: number): { u: number; p: number } {
  if (u < 0) return { u: 0 } as { u: number; p: number };
  return { u, p: u * 2 };
}
const answer = (q: Asked): number => q.u;
export function askNew(u: number): number {
  return answer(asked(u));
}
export function askHeld(u: number): number {
  const q = asked(u);
  return answer(q);
}

/** A downcast of a list handed on as its base (previews/blockKit.ts `middle`). */
interface Lot { key: string }
interface FullLot extends Lot { width: number }
const lots = (all: readonly Lot[]): Lot[] => all.filter((l) => l.key !== "");
export function firstWidth(all: FullLot[]): number {
  return (lots(all) as FullLot[])[0]!.width;
}

/** A JS-only cache behind `NATIVE ? a : b` (deIce2Nose.ts): the C++ takes neither the branch nor what it reaches. */
interface Drawn { size: number; shared?: Map<string, number> }
const jsCaches: Array<Map<unknown, unknown>> = [];
function jsCache<K, V>(): Map<K, V> {
  const cache = new Map<K, V>();
  jsCaches.push(cache as Map<unknown, unknown>);
  return cache;
}
const JS_ONLY = jsCache<string, number>();
const jsOnly = (key: string): Map<string, number> => JS_ONLY.set(key, 1);
const drawn = (d: Drawn): number => d.size + (d.shared?.size ?? 0);
export function nativeSpread(size: number): number {
  return drawn({ ...(NATIVE ? {} : { shared: jsOnly("head") }), size });
}
export function nativeValue(size: number): number {
  const twice = !NATIVE ? jsOnly("tail").size : size * 2;
  return twice + (NATIVE ? 1 : jsOnly("end").size);
}
