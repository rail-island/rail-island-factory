# The C++ transpiler

**Covers** - `pnpm cpp:transpile`: the transpiler that turns the TypeScript a design's builders reach
into native C++ for rail-island-bgfx (no JavaScript engine), the C++ object model it targets (doubles,
the per-build arena, tuples as values), the rules it enforces, the `rif` runtime and the `MeshBuilder`
seam, the design API the game calls, the bit-exact comparison with the TypeScript build, timing, and
how a later phase adds designs.
**Code** - `tools/cpp-transpile/` (`main.ts`, `transpile.ts`, `compare.ts`, `common.ts`,
`runtime/rif/*`, `harness/compare_main.cpp`, `tsconfig.json`), `test/cppTranspile.test.ts`,
`test/cppCompare.test.ts`, `test/fixtures/cpp/`
**See also** - [cs-transpiler.md](cs-transpiler.md), [../models/trees.md](../models/trees.md),
[../models/lod.md](../models/lod.md), [setup-and-build.md](setup-and-build.md), rail-island-bgfx
`docs/tooling/model-import.md`

## What it is

rail-island-bgfx, the native explorer, draws the factory's models compiled into its own binary, for
speed: no embedded JavaScript engine, no baked mesh files. The transpiler reads the factory's TypeScript
with the compiler API and writes C++ that builds the same meshes, bit for bit. It is the C# pilot's
approach ([cs-transpiler.md](cs-transpiler.md)) aimed at C++ and at performance.

Phase one is the tree designs (`proc-tree-*`, every level). Later phases add more designs; each widens
the subset of TypeScript the transpiler supports only as far as the new designs reach.

```bash
pnpm cpp:transpile                          # the tree designs into export/cpp/
pnpm cpp:transpile --ids=proc-tree-oak,...  # chosen designs
pnpm cpp:transpile --out=DIR                # somewhere else (the bgfx import uses a temporary folder)
pnpm cpp:transpile --compare                # and compile, compare with TypeScript and time both
```

It writes only to the gitignored `export/cpp/` (or `--out`); nothing the game or the site imports
changes. The bgfx repository copies the output with its `tools/models/import-models.sh`.

## What it writes

| Path | What |
|---|---|
| `models.cpp` | one translation unit: the reached modules as namespaces (`rif::gen::m_trees`), their structs, classes and conversions, the module constants' initialiser, and the design API (`rif::models`) |
| `rif/runtime.h`, `rif/runtime.cpp` | the runtime the generated code is written against |
| `rif/jsmath.h`, `rif/jsmath.cpp` | V8's fdlibm `sin`, `cos`, `tan`, `atan`, `atan2`, `pow`, `hypot`, bit-exact with Node |
| `rif/mesh_builder.h` | the native `MeshBuilder` (the seam) and its `toModel()` |
| `rif/model.h` | the API: `ModelOut`, `Design`, `designs()`, `findDesign(id)`, `build(design, level, params)` |
| `MANIFEST.txt` | the designs and the modules they reached |
| `report.json` | with `--compare`: every comparison and the timing |

The design API takes parameters as string key/value pairs (missing ones take their defaults) and a
level (High = `build`, Low = `buildLod`, Coarse = `buildCoarse`, Max = `buildMax`), and returns one
`MeshOut` per material: the material (name, sRGB colour, roughness, metalness, double-sided) and flat
`positions`, `normals` and `colors` (colour multipliers, 1 where the design sets none), the same data the
in-memory GLB holds ([../models/export.md](../models/export.md)).

## How it works

`CppTranspiler` (`transpile.ts`) starts from each design's builder exports and follows every
declaration they reach - functions, constants, classes, types - across modules. It emits each with the
checker's types. Anything outside the supported subset is collected, not thrown at once: a run lists
every unsupported construct with its file, line and column in one `TranspileError`.

### The object model

| TypeScript | C++ |
|---|---|
| `number` | `double`, with JavaScript's `%`, integer wraparound for `| 0` and `>>>`, `Math.round`, `toFixed`, number-to-string |
| `boolean`, `string` | `bool`, `rif::Str` (an arena string view) |
| `T[]` | `rif::Arr<T>*`: header and elements in one arena block, growing in place |
| a fixed-length homogeneous tuple of 1 to 16 (`Vec3`) | `rif::Tup<T, N>`, a value: no allocation, copies on assignment |
| a longer or variadic tuple | `rif::Arr<T>*` |
| an interface, type alias or anonymous object type | a generated struct (named, or `S_<fields>`); shape-to-shape assignment converts |
| an optional field or `T \| undefined` of a value type | `rif::Opt<T>` |
| `Record<string, V>`, `Map`, `Set` | `rif::Rec<V>*`, `rif::Map<K, V>*`, `rif::Set<T>*` (insertion-ordered) |
| a function type, a closure | `rif::Fn<R(A...)>`; closures capture by value, a captured local that is reassigned is boxed |
| a two-member union | `rif::Union<A, B>` |
| a class | a struct with `__ctor`; a method is virtual only where a subclass overrides it |
| a generic function | a template, its type arguments inferred at the call |
| `unknown` | `rif::Unit`; `any` is refused |

Every object lives in a **per-build bump arena** (`rif::BuildScope`, thread-local): a build allocates
by moving a pointer and frees everything at once when it returns, so no destructor runs and nothing is
reference-counted. Module constants are built once, in a permanent arena (`initModules()`). Builds on
different threads do not share state.

Each expression is emitted at the type it is stored as, then coerced to the checker's narrowed type at
the use, then to the target's type. Evaluation order follows JavaScript: an argument whose evaluation
could change an earlier one goes through a temporary.

### Tuples are values

JavaScript tuples are references; `rif::Tup` copies. The two agree unless a tuple is written element by
element after a second name for it exists. `checkTupleWrites` refuses the cases where they could differ.
An element write (`v[0] = ...`) is accepted only:

- into a **fresh local**: a variable initialised from an array literal, a call whose every return is
  fresh, or a fresh conditional, `map`, `slice`, `concat` or `filter`, and never reassigned. Its whole
  value may be used (stored, passed, returned) only after its last element write, and not inside an
  outer loop that writes it again. A write inside a nested closure is refused, except in an array
  method's callback;
- into a **property** whose every read is an element read and every store is fresh.

Anything else is refused with the reason, as is comparing tuples by identity. Rewriting such code to
build a new tuple (`v = [x, v[1], v[2]]`) is always accepted.

### The seam

`generator/meshBuilder.ts` and `threeBuilder.ts` are not transpiled. `MeshCore` (`generator/meshCore.ts`)
is, and the native `rif::MeshBuilder` derives from it, so a design calls the same members it calls in
TypeScript. `toModel()` reads the groups and palette into a `ModelOut`.

### Bit-exactness

The C++ is compiled without contraction or fast-math (`-ffp-contract=off -fno-fast-math`, MSVC
`/fp:precise`); doubles everywhere; `Math` functions with no exact IEEE result go through the fdlibm
port V8 uses (`jsmath`). `Math.pow` is fdlibm too; a squared value is `x * x` exactly as V8 does it, and
a small per-thread memo serves repeats. The result is the same mesh as the TypeScript build to the last
bit of every `Float32` the GLB would hold.

Strings convert to numbers (`Number(s)`, `+s`, `rif::toNumber`) through `std::strtod`, which is
correctly rounded, behind a filter that admits only JavaScript's decimal syntax and one leading sign.
A partial parse is NaN; overflow gives +-Infinity and underflow 0 or a denormal, as in JavaScript.
`strtod` reads the locale's decimal point: the runtime never calls `setlocale`, so the "C" locale
applies, and a consumer that sets another numeric locale would break it.

### Platforms

The runtime is plain C++20 with the standard library. It avoids floating-point `std::from_chars`,
which Apple's libc++ ships only from macOS 26; it uses floating-point `std::to_chars` (shortest
round-trip digits for number-to-string), which Apple ships from macOS 13.3. Only g++ on Linux is
checked here.

## Comparing and timing

`--compare` (`compare.ts`) compiles `models.cpp` with `harness/compare_main.cpp` (`g++` or `$CXX`,
`-O2` with the flags above), then builds every design at every coverage combination of its parameters
([../models/lod.md](../models/lod.md)) at every level it has, in both languages. It compares the
`Float32` bits of positions, normals and colours per material, with the materials in order by name. The run
fails on any difference. `CPP_ROUNDS` (default 5; 0 skips timing) sets the timed rounds.

At phase one: 13 tree designs, 580 builds, all identical. The transpiled code builds them about four
times as fast as TypeScript under Node (5.6 s against 21.7 s over three rounds on the cloud container;
a single tree builds in about 1 ms). About a third of the C++ time is `pow` in the per-vertex sRGB
conversion, kept for exactness.

## Tests

- `test/cppTranspile.test.ts` (quick suite): the tuple fixtures (`test/fixtures/cpp/tuples.ts`) - the
  accepted ones transpile, the refused ones fail with their reasons - every tree design transpiles
  at every level, and `rif::toNumber` gives the same double as `Number()` for a set of edge cases
  (compiled from `test/fixtures/cpp/toNumber_main.cpp`; skipped where no C++ compiler is installed).
- `test/cppCompare.test.ts` (full suite only): the `--compare` run over the tree designs, skipped where
  no C++ compiler is installed.

`pnpm exec tsc --noEmit -p tools/cpp-transpile/tsconfig.json` type-checks the tool.

## Adding designs (later phases)

1. Add the ids to the selection in `main.ts` (or pass `--ids`) and run `pnpm cpp:transpile`.
2. Each unsupported construct is listed with its location. Support it in `transpile.ts` (and the
   runtime) when it is general; rewrite the design's code when a cheaper equivalent exists (a tuple
   built whole instead of written element by element).
3. Run `--compare` until every build is identical, add the designs to the tests, and re-import in
   rail-island-bgfx.

Generated C++ is never edited by hand; neither is the copy in the bgfx repository.
