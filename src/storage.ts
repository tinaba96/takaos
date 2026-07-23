import fs from "node:fs";
import path from "node:path";
import type { VocabEntry, OpEntry } from "./types.js";

const DATA_DIR =
  process.env.TAKAOS_DATA_DIR ||
  path.join(process.env.HOME || "~", ".takaos");
const VOCAB_FILE = path.join(DATA_DIR, "vocab.jsonl");
const LOCK_FILE = path.join(DATA_DIR, "vocab.lock");
const COMPACT_RATIO = 2;

function ensureDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readLines(): string[] {
  if (!fs.existsSync(VOCAB_FILE)) return [];
  const content = fs.readFileSync(VOCAB_FILE, "utf-8").trim();
  if (!content) return [];
  return content.split("\n").filter(Boolean);
}

function replay(lines: string[]): Map<string, VocabEntry> {
  const entries = new Map<string, VocabEntry>();

  for (const line of lines) {
    const parsed = JSON.parse(line);

    // backwards compat: lines without "op" are treated as "add"
    const op: string = parsed.op ?? "add";
    const key = parsed.term.toLowerCase();

    if (op === "add") {
      const { op: _, ...entry } = parsed;
      entries.set(key, entry as VocabEntry);
    } else if (op === "update") {
      const existing = entries.get(key);
      if (existing) {
        const { op: _, term: __, ...fields } = parsed;
        Object.assign(existing, fields);
      }
    } else if (op === "remove") {
      entries.delete(key);
    }
  }

  return entries;
}

function appendOp(op: OpEntry): void {
  ensureDir();
  fs.appendFileSync(VOCAB_FILE, JSON.stringify(op) + "\n");
}

function tryCompact(): void {
  const lines = readLines();
  const entries = replay(lines);

  // compact when log lines exceed entries * ratio
  if (lines.length <= entries.size * COMPACT_RATIO) return;

  // lock to prevent concurrent compaction
  try {
    fs.writeFileSync(LOCK_FILE, String(process.pid), { flag: "wx" });
  } catch {
    return; // another process is compacting, skip
  }

  try {
    const compacted = Array.from(entries.values())
      .map((e) => JSON.stringify({ op: "add", ...e }))
      .join("\n") + (entries.size > 0 ? "\n" : "");
    fs.writeFileSync(VOCAB_FILE, compacted);
  } finally {
    fs.unlinkSync(LOCK_FILE);
  }
}

export function loadAll(): VocabEntry[] {
  ensureDir();
  const lines = readLines();
  const entries = replay(lines);
  return Array.from(entries.values());
}

export function findByTerm(term: string): VocabEntry | undefined {
  return loadAll().find(
    (e) => e.term.toLowerCase() === term.toLowerCase()
  );
}

export function save(entry: VocabEntry): void {
  appendOp({ op: "add", ...entry });
  tryCompact();
}

export function getDueEntries(limit: number): VocabEntry[] {
  const today = new Date().toISOString().slice(0, 10);
  return loadAll()
    .filter((e) => e.next_review <= today)
    .sort((a, b) => b.score - a.score || a.next_review.localeCompare(b.next_review))
    .slice(0, limit);
}

export function remove(term: string): boolean {
  const entry = findByTerm(term);
  if (!entry) return false;
  appendOp({ op: "remove", term: entry.term, updated_at: new Date().toISOString() });
  tryCompact();
  return true;
}

export function getStats(): { total: number; due: number; mastered: number } {
  const all = loadAll();
  const today = new Date().toISOString().slice(0, 10);
  return {
    total: all.length,
    due: all.filter((e) => e.next_review <= today).length,
    mastered: all.filter((e) => e.repetitions >= 5).length,
  };
}
