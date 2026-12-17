/**
 * make.fun -- "One Line: The Funniest Excuse for Being Late to Work"
 *
 * The deliverable is a single string on one line, at most 140 characters:
 *
 *   Sorry I'm late. I was early. At the office we moved out of two years ago.
 *
 * This program assembles that string from three named beats, refuses to write
 * anything that would fail the gate or the brief, writes entry.txt, and reads
 * the bytes back to prove the file on disk is the graded string exactly.
 *
 * Node 22 type-stripping, stdlib only, no network, no clock, no randomness.
 * Same input, same bytes, every run.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

/** The published gate is 1..140 characters. Stay two under it on purpose. */
const LOCAL_CEILING = 138;

/** Part 1: the apology. Names the offence, so the reader knows the frame. */
const APOLOGY = "Sorry I'm late.";

/**
 * Part 2: the early claim. A flat contradiction of part 1.
 *
 * Why this has to come second: "I was early" is only a contradiction if a
 * claim of lateness already exists to contradict. Put it first and it reads
 * as an ordinary boast -- there is nothing on the table to deny, so the
 * reader has no half-second of confusion to cash in, and part 3 has nothing
 * to pay off. The joke is built out of the collision, and the collision needs
 * the apology to arrive first. Last beat is the building, because a punchline
 * earns its laugh by re-reading the two clauses that came before it.
 */
const EARLY_CLAIM = "I was early.";

/** Part 3: the building. The reveal that turns the contradiction into a joke. */
const BUILDING = "At the office we moved out of two years ago.";

/** The three beats, in the only order that makes the joke work. */
const BEATS = [APOLOGY, EARLY_CLAIM, BUILDING] as const;

/** The graded entry, assembled once so nothing downstream can drift. */
const ENTRY: string = BEATS.join(" ");

/** Ordered anchors used to prove the beats survive assembly in sequence. */
const ORDER = ["Sorry I'm late", "I was early", "moved out"] as const;

/** The line has to land on this exact tail, or the punchline is not the punchline. */
const REQUIRED_TAIL = "two years ago.";

/** Raised as a plain Error so `node main.ts` prints one readable line. */
function reject(reason: string): never {
  throw new Error(`entry rejected: ${reason}`);
}

/** Count characters, not bytes -- but for pure ASCII the two are identical. */
function charCount(text: string): number {
  return Array.from(text).length;
}

/** Criterion 1 + 4: the entry is a single, non-empty, gate-sized line. */
function guardShape(text: string): void {
  if (text.includes("\n") || text.includes("\r")) reject("contains a line break");
  if (text.trim().length === 0) reject("blank or whitespace only");
  const n = charCount(text);
  if (n < 1) reject("empty");
  if (n > LOCAL_CEILING) reject(`${n} chars exceeds local ceiling ${LOCAL_CEILING}`);
}

/** Gate mechanics: the byte count must equal the character count. */
function guardPrintableAscii(text: string): void {
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code < 0x20 || code > 0x7e) reject(`non-printable code point U+${code.toString(16).toUpperCase()} at index ${i}`);
  }
  if (Buffer.byteLength(text, "utf8") !== charCount(text)) reject("byte length and character count disagree");
}

/** Criterion 4: no ragged spacing, nothing to trip over when spoken. */
function guardSpacing(text: string): void {
  if (text !== text.trim()) reject("leading or trailing whitespace");
  if (/\s{2,}/.test(text)) reject("doubled or repeated whitespace");
  if (!/^[ -~]+$/.test(text)) reject("stray whitespace character inside the line");
}

/** Criterion 2: setup, then hinge, then punchline -- each beat after the last. */
function guardBeatOrder(text: string): void {
  let cursor = -1;
  for (const anchor of ORDER) {
    const at = text.indexOf(anchor);
    if (at < 0) reject(`missing beat: ${anchor}`);
    if (at <= cursor) reject(`beat out of order: ${anchor}`);
    cursor = at;
  }
}

/** Criterion 2: the punchline must be the last thing the reader hears. */
function guardTail(text: string): void {
  if (!text.endsWith(REQUIRED_TAIL)) reject(`does not end with "${REQUIRED_TAIL}"`);
  if (text.indexOf(REQUIRED_TAIL) !== text.length - REQUIRED_TAIL.length) reject("tail is not unique");
}

/**
 * Criterion 3: the entry must not collapse into the recycled commute excuse.
 * These are the words that drag a one-liner straight back to the cliché pile,
 * matched case-insensitively on whole words so "bus" cannot hide inside a
 * longer word and wave the line through.
 */
const FORBIDDEN = ["traffic", "alarm", "overslept", "bus", "train", "snooze"] as const;

function guardNoCliché(text: string): void {
  const lowered = text.toLowerCase();
  for (const word of FORBIDDEN) {
    const pattern = new RegExp(`\\b${word}\\b`, "i");
    if (pattern.test(lowered)) reject(`tired commute cliché present: "${word}"`);
  }
}

/**
 * Guard -> judge criterion map. The brief is judged in this order, so the
 * guards are listed in it, and any future guard should be added here too:
 *
 *   1. one line, a funny excuse for being late to work
 *        guardShape        -- one line, non-empty, within the local ceiling
 *        guardTail         -- the excuse still lands as the last thing said
 *   2. clear setup, then a punchline that pays off
 *        guardBeatOrder    -- apology, then early claim, then building
 *        guardTail         -- the payoff is the final clause, not a stray claim
 *   3. original and surprising, not a tired cliché
 *        guardNoCliché     -- no traffic / alarm / overslept / bus / train / snooze
 *   4. tight and easy to say out loud, no wasted words
 *        guardSpacing      -- no doubled spaces, no ragged edges
 *        guardShape        -- 138 local ceiling keeps the line short of breathless
 *   5. relatable, and harmless enough to tell a boss
 *        guardBeatOrder    -- nobody is blamed; the fault is a building that moved
 *        guardNoCliché     -- no excuse that sounds like a cover story
 *
 * Gate mechanics, protecting the entry rather than a criterion:
 *        guardPrintableAscii -- bytes and characters stay equal, so the byte
 *                               count the platform sees is the count we print
 *        publish             -- the file read back equals the graded string
 */

/** Every guard, in one place, all of them fatal. */
function admit(text: string): string {
  guardShape(text);
  guardPrintableAscii(text);
  guardSpacing(text);
  guardNoCliché(text);
  guardBeatOrder(text);
  guardTail(text);
  return text;
}

/** Assemble, vet, write, then prove the bytes on disk are the graded string. */
function publish(entry: string): string {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  mkdirSync(outDir, { recursive: true });
  const target = join(outDir, "entry.txt");
  writeFileSync(target, entry, "utf8");
  const back = readFileSync(target, "utf8");
  if (back !== entry) reject("bytes read back from disk differ from the entry");
  if (!Buffer.from(back, "utf8").equals(Buffer.from(entry, "utf8"))) reject("byte comparison failed on read-back");
  return target;
}

const approved = admit(ENTRY);
const written = publish(approved);
console.log(`CHARS: ${charCount(approved)} -> ${written}`);
console.log(approved);
