// Fixtures for the C++ transpiler's module rules (test/cppTranspile.test.ts): the module state
// a build writes, a literal that spreads a record, an optional array converted to another shape.
// Never built; only transpiled.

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
