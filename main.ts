// make.fun — "One Line: The Funniest Excuse for Being Late to Work"
// Gate: /output/entry.txt, UTF-8, 1..140 characters, not whitespace-only.
// Judge brief, in order (published in the competition's rules):
//   1. one line that gives a funny excuse for being late to work
//   2. clear setup and a punchline that pays off, not a random absurd claim
//   3. original and surprising — an unexpected twist beats a tired cliché
//   4. tight and easy to say out loud, no wasted words
//   5. relatable to anyone who has been late, harmless enough to tell a boss
//
// setup:   "Sorry I'm late" — the apology is the frame, so criterion 1 is explicit.
// hinge:   "I was early" — the flat contradiction buys the reader a half-second.
// punch:   the office moved two years ago; the narrator is proud of being early
//          to a building that is not theirs any more. Harmless, so it can be
//          said to a manager, and nobody has to be blamed for it.
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { join } from "node:path";

const PARTS = {
  setup: "Sorry I'm late. I was early.",
  punch: "At the office we moved out of two years ago.",
} as const;

const LIMIT = 138; // local ceiling, 2 under the 140 gate

function compose(): string {
  // ASCII only: the gate counts bytes, and a dash would split the count.
  return `${PARTS.setup} ${PARTS.punch}`;
}

function chars(s: string): number {
  return [...s].length;
}

function check(text: string): void {
  if (text !== text.trim()) throw new Error("leading or trailing space");
  if (text.includes("\n") || text.includes("\r")) throw new Error("not one line");
  if (/\s{2,}/.test(text)) throw new Error("doubled space");
  if (chars(text) < 1) throw new Error("whitespace only");
  if (chars(text) > LIMIT) throw new Error(`over local ceiling: ${chars(text)}`);
  if (Buffer.byteLength(text, "utf8") !== chars(text)) throw new Error("non-ASCII text");
}

const text = compose();
check(text);

const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
mkdirSync(outDir, { recursive: true });
const target = join(outDir, "entry.txt");
writeFileSync(target, text, "utf8");

const back = readFileSync(target, "utf8");
if (back !== text) throw new Error("bytes on disk differ from the entry text");
console.log(`${chars(text)} chars -> ${target}`);
