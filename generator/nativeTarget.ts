/**
 * The C++ transpiler's switch (docs/guide/cpp-transpiler.md, "JS-only code"):
 * false in TypeScript, true in the transpiled C++. The transpiler keeps only the
 * live branch of `if (NATIVE)` and `if (!NATIVE)`, so a JS-only device - a cache,
 * a recorder, a prototype patch - sits in the `!NATIVE` branch and the plain path
 * the C++ follows in the other. Both branches must give the same model: the
 * C++ comparison (pnpm cpp:transpile --compare) checks it.
 */
export const NATIVE: boolean = false;
