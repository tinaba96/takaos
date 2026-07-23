#!/usr/bin/env node
import { Command } from "commander";
import { save, findByTerm, getDueEntries, getStats, loadAll, remove } from "./storage.js";
import { updateSM2 } from "./sm2.js";
import type { VocabEntry } from "./types.js";

const program = new Command();

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

program
  .name("vocab")
  .description("Vocabulary Learning OS - data layer")
  .version("0.1.0");

// --- add ---
program
  .command("add <term>")
  .description("Add or update a word")
  .requiredOption("-m, --meaning <meaning>", "meaning")
  .option("-s, --score <score>", "importance 1-5", "3")
  .option("-e, --examples <examples>", "examples (comma-separated)", "")
  .option("-n, --nuance <nuance>", "nuance/notes", "")
  .option("-y, --synonyms <synonyms>", "synonyms (comma-separated)", "")
  .action((term: string, opts) => {
    const score = Math.max(1, Math.min(5, parseInt(opts.score, 10) || 3));
    const existing = findByTerm(term);

    const entry: VocabEntry = {
      term,
      meaning: opts.meaning,
      examples: opts.examples ? opts.examples.split(",").map((s: string) => s.trim()) : [],
      nuance: opts.nuance,
      synonyms: opts.synonyms ? opts.synonyms.split(",").map((s: string) => s.trim()) : [],
      score,
      ease: existing?.ease ?? 2.5,
      interval: existing?.interval ?? 1,
      repetitions: existing?.repetitions ?? 0,
      next_review: existing?.next_review ?? today(),
      created_at: existing?.created_at ?? new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    save(entry);
    console.log(JSON.stringify({ saved: true, term, meaning: opts.meaning, score }));
  });

// --- due ---
program
  .command("due")
  .description("Get words due for review (JSON)")
  .option("-n, --limit <number>", "max words", "10")
  .action((opts) => {
    const limit = parseInt(opts.limit, 10);
    const due = getDueEntries(limit);
    console.log(JSON.stringify(due, null, 2));
  });

// --- update ---
program
  .command("update <term>")
  .description("Update SM-2 score after review")
  .option("-q, --quality <quality>", "SM-2 quality 0-5")
  .option("-s, --score <score>", "importance 1-5")
  .action((term: string, opts) => {
    const entry = findByTerm(term);
    if (!entry) {
      console.log(JSON.stringify({ error: `"${term}" not found` }));
      process.exit(1);
    }
    if (!opts.quality && !opts.score) {
      console.log(JSON.stringify({ error: "provide -q (quality) or -s (score)" }));
      process.exit(1);
    }
    let updated = { ...entry };
    if (opts.score) {
      updated.score = Math.max(1, Math.min(5, parseInt(opts.score, 10) || 3));
    }
    if (opts.quality) {
      const quality = Math.max(0, Math.min(5, parseInt(opts.quality, 10) || 0));
      updated = updateSM2(updated, quality);
    }
    updated.updated_at = new Date().toISOString();
    save(updated);
    console.log(JSON.stringify({
      term: updated.term,
      score: updated.score,
      next_review: updated.next_review,
      interval: updated.interval,
      ease: updated.ease,
      repetitions: updated.repetitions,
    }));
  });

// --- show ---
program
  .command("show <term>")
  .description("Show a single word entry")
  .action((term: string) => {
    const entry = findByTerm(term);
    if (!entry) {
      console.log(JSON.stringify({ error: `"${term}" not found` }));
      process.exit(1);
    }
    console.log(JSON.stringify(entry, null, 2));
  });

// --- list ---
program
  .command("list")
  .description("List all vocabulary")
  .option("-s, --sort <field>", "sort by: term, score, next_review", "term")
  .option("--json", "output as JSON")
  .action((opts) => {
    const all = loadAll();
    if (opts.json) {
      console.log(JSON.stringify(all, null, 2));
      return;
    }
    if (all.length === 0) {
      console.log("No words yet.");
      return;
    }
    const sorted = all.sort((a, b) => {
      const field = opts.sort as keyof VocabEntry;
      const av = a[field], bv = b[field];
      if (typeof av === "string" && typeof bv === "string") return av.localeCompare(bv);
      if (typeof av === "number" && typeof bv === "number") return bv - av;
      return 0;
    });
    console.log(`${"Term".padEnd(20)} ${"Meaning".padEnd(20)} ${"Score".padEnd(6)} ${"Next Review"}`);
    console.log("-".repeat(65));
    sorted.forEach((e) => {
      console.log(`${e.term.padEnd(20)} ${e.meaning.padEnd(20)} ${String(e.score).padEnd(6)} ${e.next_review}`);
    });
    console.log(`\nTotal: ${all.length}`);
  });

// --- remove ---
program
  .command("remove <term>")
  .description("Remove a mastered word")
  .action((term: string) => {
    const entry = findByTerm(term);
    if (!entry) {
      console.log(JSON.stringify({ error: `"${term}" not found` }));
      process.exit(1);
    }
    remove(term);
    console.log(JSON.stringify({ removed: true, term }));
  });

// --- status ---
program
  .command("status")
  .description("Show stats")
  .action(() => {
    const stats = getStats();
    console.log(JSON.stringify(stats));
  });

program.parse();
