// The parameters a design's low level of detail depends on (docs/models/lod.md,
// "Shared LODs"). Two variants that differ only in other parameters draw the
// same distant model, so the game builds that model once: it resets every other
// parameter to its default before it asks for the LOD.
//
// The lists are stated per design in lodParams.json, never on the design: design.ts
// is bundled into every model's JS module, so a field there would rewrite them all.
// `pnpm lod:params` works the lists out (deriveLodParams) and writes the file;
// test/lodParams.test.ts holds each list to the LOD it describes.

import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { coverageCombinations, paramCombinations, resolveParams, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";

/** The committed table: design id (without the `proc-` prefix) -> its LOD parameters, in `params` order. */
export const LOD_PARAMS_FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), "lodParams.json");

let table: Record<string, string[]> | null = null;

/** The committed table (lodParams.json). */
export function lodParamsTable(): Readonly<Record<string, readonly string[]>> {
  if (!table) table = fs.existsSync(LOD_PARAMS_FILE) ? (JSON.parse(fs.readFileSync(LOD_PARAMS_FILE, "utf8")) as Record<string, string[]>) : {};
  return table;
}

/**
 * A design's LOD parameters as stated in the table; [] for a design without
 * parameters. Throws for a parametric design the table does not list, or a list
 * naming a parameter the design lacks: every design states its own.
 */
export function lodParamsOf(design: ProceduralDesign): string[] {
  const specs = design.params ?? [];
  if (!specs.length) return [];
  const listed = lodParamsTable()[design.id];
  if (!listed) throw new Error(`${design.id}: no LOD parameters stated in generator/lodParams.json - run pnpm lod:params`);
  for (const name of listed) if (!specs.some((s) => s.name === name)) throw new Error(`${design.id}: LOD parameter "${name}" is not a parameter of the design - run pnpm lod:params`);
  return specs.map((s) => s.name).filter((n) => listed.includes(n));
}

/**
 * The selection the LOD is built for: `values` resolved, every parameter not in
 * `lodParams` back at its default (a parameter that no longer applies dropped).
 * The game does the same with the exported list (src/models in the webapp).
 */
export function lodSelection(specs: readonly ParamSpec[], values: ParamValues, lodParams: readonly string[]): ParamValues {
  const full = resolveParams(specs, values);
  const kept: ParamValues = {};
  for (const name of lodParams) if (full[name] !== undefined) kept[name] = full[name]!;
  return resolveParams(specs, kept);
}

/** A design's LOD as the bytes of its in-memory GLB, hashed: equal hashes, equal distant models. */
export function lodFingerprint(design: ProceduralDesign, values: ParamValues): string {
  const glb = design.buildLod(values).toGlb(`lod ${design.id}`, "lod");
  return createHash("sha1").update(glb).digest("hex");
}

/** How many combinations a check samples at most, beyond each value of each parameter alone. */
export const LOD_SAMPLE_CAP = 48;

/**
 * The combinations a LOD-parameter check builds: the defaults, each other value of
 * each parameter alone, and an even, deterministic sample of the design's coverage
 * combinations (coverageCombinations) of at most `cap`.
 */
export function lodSample(design: ProceduralDesign, cap = LOD_SAMPLE_CAP): ParamValues[] {
  const specs = design.params ?? [];
  const defaults = resolveParams(specs);
  const out = new Map<string, ParamValues>();
  const add = (v: ParamValues): void => {
    let resolved: ParamValues;
    try {
      resolved = resolveParams(specs, v);
    } catch {
      return; // a value offered only beside another one
    }
    out.set(JSON.stringify(specs.map((s) => resolved[s.name] ?? null)), resolved);
  };
  add(defaults);
  for (const s of specs) for (const v of s.values) add({ ...defaults, [s.name]: v.value });
  const all = specs.length <= 6 ? paramCombinations(specs) : coverageCombinations(specs, design.finishParams ?? []);
  const step = Math.max(1, Math.ceil(all.length / cap));
  for (let i = 0; i < all.length; i += step) add(all[i]!);
  return [...out.values()];
}

/**
 * The first sampled combination whose LOD differs from the LOD of its reduced
 * selection, or null when the list holds over the whole sample.
 */
export function lodParamsMismatch(
  design: ProceduralDesign,
  lodParams: readonly string[],
  sample: readonly ParamValues[] = lodSample(design),
  fingerprint: (values: ParamValues) => string = memoFingerprint(design),
): ParamValues | null {
  const specs = design.params ?? [];
  for (const values of sample) {
    if (fingerprint(values) !== fingerprint(lodSelection(specs, values, lodParams))) return values;
  }
  return null;
}

/** lodFingerprint of one design, memoized by selection. */
export function memoFingerprint(design: ProceduralDesign): (values: ParamValues) => string {
  const memo = new Map<string, string>();
  const specs = design.params ?? [];
  return (values) => {
    const resolved = resolveParams(specs, values);
    const key = JSON.stringify(specs.map((s) => resolved[s.name] ?? null));
    let fp = memo.get(key);
    if (fp === undefined) {
      fp = lodFingerprint(design, resolved);
      memo.set(key, fp);
    }
    return fp;
  };
}

/**
 * Works a design's LOD parameters out: every parameter at first, then each one
 * left out in turn while the LOD of every sampled combination still equals the LOD
 * of its reduced selection. The finish (colour) parameters always stay: the far
 * band's reading of a building or a train is its colour.
 */
export function deriveLodParams(design: ProceduralDesign, sample: readonly ParamValues[] = lodSample(design)): string[] {
  const specs = design.params ?? [];
  const finish = new Set(design.finishParams ?? []);
  const fingerprint = memoFingerprint(design);
  let kept = specs.map((s) => s.name);
  for (const s of specs) {
    if (finish.has(s.name)) continue;
    const without = kept.filter((n) => n !== s.name);
    if (!lodParamsMismatch(design, without, sample, fingerprint)) kept = without;
  }
  return kept;
}
