# C++ transpiler, phase one: the trees

Spec: none (the user's request: transpile the models into C++ so they compile natively in
rail-island-bgfx, for maximum performance, no embedded JavaScript engine; start with the trees)
Date: 2026-12-18
Status: implemented
Area: tools/cpp-transpile (new), package.json (`cpp:transpile`), test/cppTranspile.test.ts,
test/cppCompare.test.ts (full suite), test/fixtures/cpp/, vite.config.ts, docs/guide/cpp-transpiler.md,
docs/guide/setup-and-build.md, docs/README.md; rail-island-bgfx (its own change)

## What was done

`pnpm cpp:transpile` turns the 13 tree designs (every level) into one C++ translation unit with a
runtime and a design API. The reference is [../guide/cpp-transpiler.md](../guide/cpp-transpiler.md).

- **Transpiler** (`tools/cpp-transpile/transpile.ts`, about 3,000 lines), modelled on the C# pilot:
  reach per declaration from the builders, types from the checker, every unsupported construct listed
  at once. Phase one reaches 10 modules: 121 functions, 2 classes, 51 structs, 3 shape conversions,
  about 3,100 lines of C++.
- **Object model for speed**: a per-build bump arena instead of reference counting; arrays as one
  arena block; fixed-length tuples (`Vec3`, `Vec2`) as stack values (`rif::Tup`), with a static rule
  (`checkTupleWrites`) refusing element writes where a copy would change the result; classes without
  virtual calls unless overridden; closures as `rif::Fn`.
- **Exactness**: doubles, JavaScript `%`, integer wraparound and number formatting, V8's fdlibm `Math`
  (`jsmath`), no contraction. `pow(x, 2)` is `x * x` as in V8; a small per-thread memo serves the
  sRGB conversion's repeats.
- **Compare** (`--compare`): 580 builds (every coverage combination of every tree design at every
  level), all bit-identical; C++ about 3.8 to 4.3 times as fast as Node over the same builds.
- **rail-island-bgfx**: `tools/models/import-models.sh` copies the output to `src/models/`, built as
  `ri_models`; the explorer's placeholder trees are replaced by the factory's species, five shapes each
  at three levels, planted with the factory's woods mixes (its `docs/rendering/trees.md`).

## How it was tested

`pnpm typecheck`, `pnpm exec tsc --noEmit -p tools/cpp-transpile/tsconfig.json` and `pnpm test` pass;
`pnpm test test/cppCompare.test.ts` passes (580 of 580 identical). The generated C++ compiles under
`g++ -Wall -Wextra` without warnings.

## What is missing

- Only the trees. A later phase adds designs and the constructs they need (parts and rigs, LOD kits
  beyond the trees', string-heavy code).
- MSVC and Clang are not checked here; only g++ on Linux.
- The orchard's planting in rows is not ported to the explorer.
