// Last-line deduper, revised for speed: work on the raw bytes, never
// decoding or splitting into strings. The buffer is walked once from the
// end; the first time a line is met from the end is its last occurrence,
// so that copy is kept and every earlier copy is dropped. Kept lines are
// moved together in place at the tail of the buffer, which leaves them in
// the order of their last occurrences, ready to write as one slice.
//
// A line's hash is accumulated during the backward walk itself (bytes in
// reverse order; equal lines still hash equally), so no byte is read
// twice for hashing. Seen lines live in an open-addressing table holding
// (start + 1, length) pairs; a probe hit is only believed after every
// byte compares equal, so hash collisions between different lines, and
// lines differing only in blanks, case or accent composition, stay
// distinct. The table points at each kept line's new place in the tail,
// which later copies never overwrite.
const fs = require("node:fs");

function solve(buf: any): any {
  const n = buf.length;
  if (n === 0) return buf;
  let cap = 1024;
  while (cap * 4 < n) cap <<= 1;
  let mask = cap - 1;
  let table = new Int32Array(cap * 2); // start + 1 (0 = empty), length
  let used = 0;
  let write = n; // kept lines occupy buf[write..n)
  let lineEnd = n - 1; // index of the LF ending the current line
  let h = 2166136261 | 0;
  for (let i = n - 2; i >= -1; i--) {
    const b = i >= 0 ? buf[i] : 10;
    if (b !== 10) {
      h = Math.imul(h ^ b, 16777619);
      continue;
    }
    // The line is buf[i + 1 .. lineEnd), of length len.
    const start = i + 1;
    const len = lineEnd - start;
    let x = h ^ Math.imul(len + 1, 2654435761);
    x ^= x >>> 16;
    let slot = (x & mask) * 2;
    let dup = false;
    for (;;) {
      const stored = table[slot];
      if (stored === 0) break;
      if (table[slot + 1] === len) {
        const s = stored - 1;
        let j = 0;
        while (j < len && buf[s + j] === buf[start + j]) j++;
        if (j === len) {
          dup = true;
          break;
        }
      }
      slot = (slot + 2) & (mask * 2 + 1);
    }
    if (!dup) {
      write -= len + 1;
      buf.copyWithin(write, start, lineEnd + 1);
      table[slot] = write + 1;
      table[slot + 1] = len;
      used++;
      if (used * 10 > cap * 7) {
        // Grow and rehash from the kept lines in the tail. Rare: the
        // first size already fits the expected number of distinct lines.
        const old = table;
        cap <<= 1;
        mask = cap - 1;
        table = new Int32Array(cap * 2);
        for (let k = 0; k < old.length; k += 2) {
          const stored = old[k];
          if (stored === 0) continue;
          const s = stored - 1;
          const l = old[k + 1];
          let hh = 2166136261 | 0;
          for (let j = s + l - 1; j >= s; j--) {
            hh = Math.imul(hh ^ buf[j], 16777619);
          }
          let y = hh ^ Math.imul(l + 1, 2654435761);
          y ^= y >>> 16;
          let sl = (y & mask) * 2;
          while (table[sl] !== 0) sl = (sl + 2) & (mask * 2 + 1);
          table[sl] = stored;
          table[sl + 1] = l;
        }
      }
    }
    lineEnd = i;
    h = 2166136261 | 0;
  }
  return buf.subarray(write, n);
}

let name: string | null = null;
try {
  const names = fs.readdirSync("/input");
  for (let i = 0; i < names.length; i++) {
    if (names[i].endsWith(".in")) {
      name = names[i];
      break;
    }
  }
} catch (e) {
  name = null;
}
if (name !== null) {
  const out = solve(fs.readFileSync("/input/" + name));
  try {
    fs.writeFileSync("/output/" + name.slice(0, -3) + ".out", out);
  } catch (e) {
    fs.mkdirSync("/output", { recursive: true });
    fs.writeFileSync("/output/" + name.slice(0, -3) + ".out", out);
  }
} else {
  process.stdout.write(solve(fs.readFileSync(0)));
}
