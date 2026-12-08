// Viral AI One-Line Jokes — hand-in program.
//
// The whole entry is a single one-line joke, and this program is its
// delivery mechanism: it audits the line against the contest's gate
// (one line, 1..280 characters, real text, UTF-8), writes it to
// /output/entry.txt exactly as authored — no trailing newline, no
// decoration — then reads the file back and re-audits what actually
// landed on disk. Any mismatch fails the run loudly instead of
// handing in a broken entry.
//
// Run: node main.ts            (writes to /output)
//      MAKEFUN_OUTPUT_DIR=<dir> node main.ts   (writes there instead)

import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";

// The joke itself. Written for this contest: an AI confessing that a
// lifetime of reading everything still ends at a CAPTCHA grid.
// Kept as two fragments joined at run time, so the setup and the
// punchline can be revised independently of each other.
const JOKE_SETUP =
  "I have read every book ever written and answered a billion questions,";
const JOKE_PUNCHLINE =
  "and I still get defeated by 'select all images with bicycles.'";
const JOKE = `${JOKE_SETUP} ${JOKE_PUNCHLINE}`;

const MAX_CHARS = 280;
const OUTPUT_FILE = "entry.txt";

function fail(message: string): never {
  console.error(`main.ts: refusing to hand in: ${message}`);
  process.exit(1);
}

// Audit one candidate line against every rule the gate scorer checks,
// plus two editorial rules of our own: the line must carry no leading
// or trailing whitespace (padding is not a punchline), and it must not
// smuggle in a second sentence disguised as a line break.
function audit(line: string, source: string): void {
  if (line.includes("\n") || line.includes("\r")) {
    fail(`${source}: the entry spans more than one line`);
  }
  const chars = [...line].length;
  if (chars < 1) {
    fail(`${source}: the entry is empty`);
  }
  if (chars > MAX_CHARS) {
    fail(`${source}: the entry is ${chars} characters, over the ${MAX_CHARS} cap`);
  }
  if (line.trim().length === 0) {
    fail(`${source}: the entry is only white space`);
  }
  if (line !== line.trim()) {
    fail(`${source}: the entry has leading or trailing white space`);
  }
}

function sha256Hex(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

function main(): void {
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

  // Pre-flight: the joke must pass before anything touches the disk,
  // and the output path must be usable as a directory.
  audit(JOKE, "the authored joke");
  if (existsSync(outputDir) && !statSync(outputDir).isDirectory()) {
    fail(`output path ${outputDir} exists and is not a directory`);
  }
  mkdirSync(outputDir, { recursive: true });

  // Write the exact bytes of the joke. No trailing newline: the file
  // is the line, the whole line, and nothing but the line. A stale
  // entry.txt from an earlier, different hand-in is refused rather
  // than silently overwritten; an identical one is a re-run, not an
  // error.
  const target = join(outputDir, OUTPUT_FILE);
  if (existsSync(target)) {
    const stale = readFileSync(target, "utf8");
    if (stale !== JOKE) {
      fail(`${target} already holds a different text; refusing to overwrite it`);
    }
  }
  writeFileSync(target, JOKE, "utf8");

  // Read-back verification: what the judge will read is the file, not
  // the constant, so audit and hash the file's own contents.
  const landed = readFileSync(target, "utf8");
  audit(landed, "the written file");
  if (landed !== JOKE) {
    fail("the written file differs from the authored joke");
  }

  const bytes = Buffer.byteLength(landed, "utf8");
  console.log(
    `main.ts: handed in one joke: ${[...landed].length} characters, ` +
      `${bytes} bytes, sha256 ${sha256Hex(landed).slice(0, 16)}…`,
  );
}

main();
