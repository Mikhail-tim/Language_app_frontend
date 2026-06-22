import { db } from "./index";
import type { UserWord } from "./schema";
import { FULL_SEED, wordsToDbWords, wordsToSentences } from "@/data/seed-words";
import { phrasesToDbWords, phrasesToSentences } from "@/data/seed-phrases";

const DEFAULT_USER_ID = "default";

export async function isSeeded(): Promise<boolean> {
  const count = await db.words.count();
  return count > 0;
}

export async function seedDatabase(): Promise<void> {
  const already = await isSeeded();
  if (already) return;

  const words = wordsToDbWords(FULL_SEED);
  const sentences = wordsToSentences(FULL_SEED);
  const phraseWords = phrasesToDbWords();
  const phraseSentences = phrasesToSentences();

  await db.transaction("rw", db.words, db.generatedSentences, db.userWords, async () => {
    await db.words.bulkAdd(words);
    await db.generatedSentences.bulkAdd(sentences);
    await db.words.bulkAdd(phraseWords);
    await db.generatedSentences.bulkAdd(phraseSentences);

    const today = new Date().toISOString().slice(0, 10);
    const userWords: Omit<UserWord, "id">[] = [
      ...words.map((w) => ({
        userId: DEFAULT_USER_ID,
        wordId: w.id,
        status: "new" as const,
        nextReviewDate: today,
        intervalDays: 0,
        easeFactor: 2.5,
        repetitions: 0,
      })),
      ...phraseWords.map((w) => ({
        userId: DEFAULT_USER_ID,
        wordId: w.id,
        status: "new" as const,
        nextReviewDate: today,
        intervalDays: 0,
        easeFactor: 2.5,
        repetitions: 0,
      })),
    ];
    await db.userWords.bulkAdd(userWords);
  });
}

export function getDefaultUserId(): string {
  return DEFAULT_USER_ID;
}
