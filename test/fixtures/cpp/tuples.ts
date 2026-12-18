// Fixture of test/cppTranspile.test.ts: element writes into tuples, which the C++
// transpiler holds as values (docs/guide/cpp-transpiler.md, "Tuples"). Each export is
// transpiled alone; the safe ones transpile, the others must be refused.
export type V3 = [number, number, number];

const SHARED: V3 = [1, 2, 3];

/** Safe: a fresh local, written in a loop, used whole only after the loop. */
export function freshLocal(k: number): V3 {
  const v: V3 = [0, 0, 0];
  for (let i = 0; i < 3; i++) v[i] = i * k;
  return v;
}

/** Safe: a fresh tuple per pass of the loop that declares it. */
export function perPass(n: number): V3[] {
  const out: V3[] = [];
  for (let i = 0; i < n; i++) {
    const v: V3 = [i, 0, 0];
    v[1] = i * 2;
    out.push(v);
  }
  return out;
}

/** Refused: the caller's tuple would change in JavaScript, a copy in C++. */
export function writesParam(v: V3): V3 {
  v[0] = 1;
  return v;
}

/** Refused: the module's tuple is shared. */
export function writesShared(): V3 {
  const v = SHARED;
  v[1] = 5;
  return v;
}

/** Refused: the tuple was stored before it was written. */
export function escapesThenWrites(out: V3[]): void {
  const v: V3 = [0, 0, 0];
  out.push(v);
  v[2] = 1;
}

// a read past the end tested for truthiness: a C++ tuple is never undefined, so refused
export function mergesRuns(runs: V3[]): V3[] {
  const out: V3[] = [];
  for (const r of runs) {
    const last = out[out.length - 1];
    if (last && r[0] <= last[1]) out[out.length - 1] = [last[0], Math.max(last[1], r[1]), 0];
    else out.push([r[0], r[1], 0]);
  }
  return out;
}

// the same with the length tested: accepted
export function mergesRunsByLength(runs: V3[]): V3[] {
  const out: V3[] = [];
  for (const r of runs) {
    const last = out.length ? out[out.length - 1] : undefined;
    if (last && r[0] <= last[1]) out[out.length - 1] = [last[0], Math.max(last[1], r[1]), 0];
    else out.push([r[0], r[1], 0]);
  }
  return out;
}
