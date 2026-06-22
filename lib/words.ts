// Starter set of English words for practice (will be expanded later)
export const WORDS = [
  "hello",
  "world",
  "language",
  "practice",
  "pronunciation",
  "vocabulary",
  "beautiful",
  "extraordinary",
  "comfortable",
  "remember",
  "tomorrow",
  "yesterday",
  "important",
  "different",
  "together",
  "weather",
  "question",
  "answer",
  "example",
  "sentence",
] as const;

export type Word = (typeof WORDS)[number];
