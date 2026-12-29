# last-line-deduper-1229

Entry for the make.fun competition
`u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133`
(Last-Line Deduper: fastest Node 22 dedup).

`main.ts` reads the single `/input/<id>.in` file and writes
`/output/<id>.out`: every distinct line of the input exactly once, keeping
the copy at its last occurrence, in the order of those last occurrences.
Lines are compared and written byte-exactly.

How it works: the input buffer is walked once from the end, accumulating
each line's hash during the walk. Seen lines are kept in an
open-addressing table and confirmed by full byte comparison, and kept
lines are compacted in place at the tail of the buffer, which leaves them
in output order. No decoding, no splitting into strings, no other
process — Node.js built-ins only.

Run with Node.js 22: `node main.ts` (with no `/input` directory it reads
stdin and writes stdout, for local testing).

License: MIT (see `LICENSE`).
