// One Pan, One Perfect Omelette — locked-entry writer.
// Node 22, standard library only. Deterministic: the recipe below is a
// fixed constant, there is no network access and no randomness involved.
// The runner only decides where entry.txt goes, then writes it verbatim.

import { mkdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

// Folder holding this script; the repository itself is read-only at
// grade time, so the output must never land inside it.
const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const ENTRY_NAME = "entry.txt";
const DEFAULT_TARGET = "/output/entry.txt";

// The locked entry, one paragraph per array element. Em-dashes are
// written as \u2014 escapes so the emitted UTF-8 bytes are exact.
const PARAGRAPHS: readonly string[] = [
  "THE GOLDEN 3-EGG OMELETTE \u2014 one pan, 10 minutes.",
  "Whisk 3 large eggs, 1 tbsp cold water and a pinch of salt for 20 seconds, just until combined. Melt 1 tbsp butter in a 20 cm non-stick pan over medium heat until it foams but does not brown. Pour in the eggs, stir gently with a spatula for 20 seconds, then leave them to set for 30 seconds. Scatter 2 tbsp grated Gruyere and 1 tbsp chopped chives over one half, fold, and slide onto a warm plate. Rest 1 minute \u2014 the centre stays creamy and the outside turns golden.",
  "VARIATIONS: 1) Mushroom and thyme \u2014 saute 4 sliced mushrooms in the butter for 2 minutes before the eggs go in. 2) Smoked salmon and dill \u2014 add 2 tbsp flaked salmon with the cheese and skip the extra salt.",
  "TIPS: 1) Preheat the pan first; cold butter in a cold pan makes rubber. 2) Take the eggs off the heat while they still look slightly wet \u2014 they finish on the plate. 3) Salt the eggs before whisking, never the pan, so the curds stay tender.",
];

// Join with single newlines and nothing after the last paragraph:
// the entry is 961 characters with no trailing newline.
function buildEntry(): string {
  return PARAGRAPHS.join("\n");
}

// Absolute inputs are taken exactly as given; relative inputs resolve
// against the current working directory, never against SCRIPT_DIR.
function absolutise(raw: string): string {
  return isAbsolute(raw) ? resolve(raw) : resolve(process.cwd(), raw);
}

function insideDirectory(dirRaw: string): string {
  return join(absolutise(dirRaw), ENTRY_NAME);
}

// An argv value naming an existing directory gets entry.txt appended;
// a value ending in .txt is a file path; anything else is treated as
// a directory that may not exist yet.
function classifyArg(raw: string): string {
  const candidate = absolutise(raw);
  try {
    if (statSync(candidate).isDirectory()) {
      return join(candidate, ENTRY_NAME);
    }
  } catch {
    // Not present on disk yet — fall through to the suffix check.
  }
  if (candidate.endsWith(".txt")) {
    return candidate;
  }
  return join(candidate, ENTRY_NAME);
}

function pickTarget(): string {
  const dirEnv = process.env.MAKEFUN_OUTPUT_DIR;
  if (dirEnv) {
    return insideDirectory(dirEnv);
  }
  const pathEnv = process.env.OUTPUT_PATH;
  if (pathEnv) {
    return absolutise(pathEnv);
  }
  const arg = process.argv[2];
  if (arg) {
    return classifyArg(arg);
  }
  return DEFAULT_TARGET;
}

function refuseRepoWrites(target: string): void {
  const repoRoot = resolve(SCRIPT_DIR);
  if (target === repoRoot || target.startsWith(repoRoot + sep)) {
    throw new Error("refusing to write inside the repository directory");
  }
}

const target = pickTarget();
refuseRepoWrites(target);
mkdirSync(dirname(target), { recursive: true });
writeFileSync(target, buildEntry(), "utf8");
