// What the C++ transpiler's driver (main.ts) and its comparison (compare.ts) share.

import path from "node:path";
import { fileURLToPath } from "node:url";

export const HERE = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(HERE, "../..");
/** Where the transpiler writes: the gitignored export folder. */
export const OUT_DIR = path.join(ROOT, "export", "cpp");
/** A design's builders, in the order of rif::models::Level. */
export const LEVELS = ["build", "buildLod", "buildCoarse", "buildMax"] as const;
