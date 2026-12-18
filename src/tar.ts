// A ustar (POSIX tar) writer: the files as they are, every date 0 and every owner
// root, so the same files always make the same bytes. OpenTTD reads GRFs straight
// from a .tar in its newgrf folder; a set on several id pages downloads as one
// (exportRun.ts). Pure; no DOM.

const BLOCK = 512;

/** The bytes of a tar archive holding `files` in order. Names must be unique ASCII of at most 100 bytes. */
export function tarStore(files: ReadonlyArray<{ name: string; data: Uint8Array }>): Uint8Array<ArrayBuffer> {
  const names = new Set<string>();
  const size = files.reduce((n, f) => n + BLOCK + Math.ceil(f.data.length / BLOCK) * BLOCK, 2 * BLOCK);
  const out = new Uint8Array(size);
  let p = 0;
  for (const f of files) {
    if (!/^[\x20-\x7e]{1,100}$/.test(f.name)) throw new Error(`a tar file name is 1..100 ASCII characters: ${f.name}`);
    if (names.has(f.name)) throw new Error(`duplicate file name in tar: ${f.name}`);
    names.add(f.name);
    const h = out.subarray(p, p + BLOCK);
    const put = (at: number, text: string) => { for (let i = 0; i < text.length; i++) h[at + i] = text.charCodeAt(i); };
    const octal = (at: number, width: number, v: number) => put(at, `${v.toString(8).padStart(width - 1, "0")}\0`);
    put(0, f.name);
    octal(100, 8, 0o644); // mode
    octal(108, 8, 0); // uid
    octal(116, 8, 0); // gid
    octal(124, 12, f.data.length);
    octal(136, 12, 0); // mtime
    put(148, "        "); // checksum, counted as spaces
    put(156, "0"); // a regular file
    put(257, "ustar\0");
    put(263, "00");
    const sum = h.reduce((n, b) => n + b, 0);
    put(148, `${sum.toString(8).padStart(6, "0")}\0 `);
    p += BLOCK;
    out.set(f.data, p);
    p += Math.ceil(f.data.length / BLOCK) * BLOCK;
  }
  return out;
}
