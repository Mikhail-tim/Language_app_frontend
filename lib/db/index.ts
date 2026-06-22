import Dexie, { type Table } from "dexie";
import type { Word, UserWord, PronunciationAttempt, GeneratedSentence } from "./schema";

export class AppDatabase extends Dexie {
  words!: Table<Word, string>;
  userWords!: Table<UserWord, number>;
  pronunciationAttempts!: Table<PronunciationAttempt, number>;
  generatedSentences!: Table<GeneratedSentence, number>;

  constructor() {
    super("LanguageAppDB");
    this.version(1).stores({
      words: "id, source, cardType",
      userWords: "++id, userId, wordId, [userId+nextReviewDate], [userId+status]",
      pronunciationAttempts: "++id, userId, wordId, timestamp",
      generatedSentences: "++id, wordId",
    });
    this.version(2).stores({
      words: "id, source, cardType",
      userWords: "++id, userId, wordId, [userId+nextReviewDate], [userId+status]",
      pronunciationAttempts: "++id, userId, wordId, timestamp",
      generatedSentences: "++id, wordId",
    });
  }
}

export const db = new AppDatabase();
