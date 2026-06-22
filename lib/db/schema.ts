// Canonical schema aligned with diploma outline (no backend; IndexedDB)

export type WordSource = "core" | "user";
export type UserWordStatus = "new" | "learning" | "learned";
export type CardType = "word" | "phrase";

export interface Word {
  id: string;
  lemma: string;
  partOfSpeech?: string;
  translationRu: string;
  frequency?: number;
  tags: string[];
  source: WordSource;
  /** For phrases: the full expression e.g. "look after" */
  expression?: string;
  cardType: CardType;
}

export interface UserWord {
  id?: number;
  userId: string;
  wordId: string;
  status: UserWordStatus;
  nextReviewDate: string; // ISO date YYYY-MM-DD
  intervalDays: number;
  easeFactor: number;
  repetitions: number; // consecutive successes
}

export interface PronunciationAttempt {
  id?: number;
  userId: string;
  wordId: string;
  timestamp: string; // ISO
  accuracyScore: number | null;
  targetText: string;
  recognizedText: string;
  provider?: "browser" | "backend";
  confidence?: number | null;
  primaryIssue?: string | null;
  phonemeScores?: PronunciationPhonemeScore[] | null;
  rawResult?: unknown;
}

export interface PronunciationPhonemeScore {
  phoneme: string;
  score: number;
  predictedClass: string;
  confidence: number;
  startMs: number;
  endMs: number;
}

export interface GeneratedSentence {
  id?: number;
  wordId: string;
  textEn: string;
  translationRu: string;
  difficultyLevel: "A1" | "A2" | "B1";
}

export interface SentencePair {
  english: string;
  russian: string;
}
