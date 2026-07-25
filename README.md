# takaos — Memory OS for Claude Code

**Turn Claude Code into your personal tutor with a long-term memory.**

Anki makes you write your own flashcards and grades nothing. ChatGPT explains things beautifully, then forgets you ever asked. **takaos combines the two**: Claude Code teaches, quizzes, and grades you in natural conversation, while a tiny local CLI remembers everything with a spaced-repetition engine — so what you learn actually sticks.

```
You  ←→  Claude Code   (explains, quizzes, grades — in any language)
              ↓
         vocab CLI      (persists your knowledge)
              ↓
   ~/.takaos/vocab.jsonl   (your data, on your machine, plain text)
              ↓
      SM-2 scheduler    (resurfaces items right before you forget)
```

## Why takaos?

- 🌍 **Any language.** Learning English, Spanish, Japanese, Mandarin? The data layer makes zero assumptions about language — and Claude speaks yours.
- 🧠 **Not just languages — anything memorizable.** History dates, chemical formulas, medical terms, legal articles, CS trivia. If it fits on a flashcard, it fits here. `term` is the question, `meaning` is the answer.
- 💬 **Learn by conversation, not card-grinding.** Ask "what's the nuance of *flinch* vs *wince*?" — discuss until it clicks — then Claude saves it for you. No manual card authoring, ever.
- 📈 **Real forgetting-curve science.** The battle-tested SM-2 algorithm (the one behind Anki) schedules reviews at the moment you're about to forget.
- 🤖 **AI-graded reviews.** Say "quiz me" and Claude picks what's due, asks in varied formats (meaning, fill-in-the-blank, usage), grades your answers with explanations, and updates your scores — automatically.
- 🔒 **Local-first, zero lock-in.** Your knowledge lives in one human-readable JSONL file in your home directory. No account, no cloud, no subscription. `grep` it, back it up, take it anywhere.

## Quick Start

**Prerequisites:** [Node.js](https://nodejs.org/) ≥ 18 and [Claude Code](https://claude.com/claude-code)

```bash
git clone https://github.com/tinaba96/takaos.git
cd takaos
npm install
npm run build
npm link          # registers the global `vocab` command
```

Verify it works:

```bash
vocab status
# => {"total":0,"due":0,"mastered":0}
```

Then just launch Claude Code inside the repo:

```bash
claude
```

The repo's `CLAUDE.md` is the playbook — Claude Code reads it automatically and knows how to teach, save, quiz, and grade. No configuration needed.

## How You Use It

### Learn

Ask Claude about anything you want to remember:

> *"What does 'flinch' mean, and how is it different from 'wince'?"*
> *"Explain the difference between 委托 and 委派"*
> *"What year was the Treaty of Westphalia, and why does it matter?"*

Discuss until you get it. When you say "got it", Claude proposes an importance score and saves the item — with meaning, nuance, examples, and synonyms — via the CLI.

### Review

> *"Quiz me"*

Claude pulls what's due from the SM-2 scheduler, mixes question formats, grades each answer on the 0–5 SM-2 quality scale, explains your mistakes, and updates the schedule. Fully mastered items get retired automatically.

### Inspect your data

```bash
vocab list                    # all items, as a table
vocab list -s next_review     # sorted by next review date
vocab status                  # stats
vocab show <term>             # one item, in full
vocab due                     # what's due today (JSON)
```

## CLI Reference

| Command | Description |
|---------|-------------|
| `vocab add <term> -m <meaning> [-s score] [-e examples] [-n nuance] [-y synonyms]` | Add or update an item |
| `vocab show <term>` | Show one item in full |
| `vocab due [-n limit]` | Items due for review (JSON) |
| `vocab update <term> -q <quality>` | Record a review result (SM-2 quality 0–5) |
| `vocab update <term> -s <score>` | Change importance (1–5) |
| `vocab remove <term>` | Retire a mastered item |
| `vocab list [-s field] [--json]` | List everything |
| `vocab status` | Stats |

### SM-2 quality scale (`-q`)

| Value | Meaning |
|-------|---------|
| 0 | Complete blackout |
| 1 | Wrong, but recognized the answer |
| 2 | Wrong, but it was on the tip of your tongue |
| 3 | Correct, with difficulty |
| 4 | Correct, after hesitation |
| 5 | Perfect, instant recall |

## Data Format

Everything is stored in `~/.takaos/vocab.jsonl` as an append-only operation log — one JSON object per line:

```jsonl
{"op":"add","term":"flinch","meaning":"to make a quick nervous movement","score":4,...}
{"op":"update","term":"flinch","score":5,"updated_at":"..."}
{"op":"remove","term":"flinch","updated_at":"..."}
```

- **Writes** are single-line appends (atomic at the OS level) — safe across parallel sessions
- **Reads** replay the log to build the latest state
- **Compaction** runs automatically when the log grows past 2× the entry count (with lockfile-based mutual exclusion)
- **Your data stays yours** — it never leaves your machine and never enters this repo

## Tech Stack

- TypeScript / Node.js — a deliberately tiny CLI (~4 source files)
- JSONL append-only log (event sourcing)
- SM-2 spaced-repetition algorithm
- Claude Code as the brain — zero API keys, zero extra cost beyond your Claude subscription

## Uninstall

```bash
npm unlink -g takaos    # remove the `vocab` command
rm -rf ~/.takaos        # remove your data too, if you want
```

## License

ISC
