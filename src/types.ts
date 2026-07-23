export interface VocabEntry {
  term: string;
  meaning: string;
  examples: string[];
  nuance: string;
  synonyms: string[];
  score: number; // 1-5 importance
  // SM-2 fields
  ease: number; // easiness factor (default 2.5)
  interval: number; // days until next review
  repetitions: number; // consecutive correct answers
  next_review: string; // ISO date string
  created_at: string;
  updated_at: string;
}

export interface ReviewResult {
  term: string;
  quality: number; // 0-5 (SM-2 quality rating)
  correct: boolean;
  feedback: string;
}

export interface Config {
  data_dir: string;
  daily_review_limit: number;
  language: string; // target language for explanations
}

export type OpEntry =
  | ({ op: "add" } & VocabEntry)
  | ({ op: "update"; term: string; updated_at: string } & Partial<VocabEntry>)
  | { op: "remove"; term: string; updated_at: string };
