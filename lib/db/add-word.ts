import { db } from "./index";
import { getDefaultUserId } from "./seed";
import type { Word } from "./schema";

/**
 * Stub: resolve lemma, translation, and example sentences.
 * Later: call LLM API and return real data.
 */
export async function resolveWordStub(englishInput: string): Promise<{
  lemma: string;
  translationRu: string;
  sentences: { textEn: string; translationRu: string }[];
}> {
  const lemma = englishInput.trim().toLowerCase().replace(/\s+/g, " ");
  return {
    lemma,
    translationRu: "— (добавится с API)",
    sentences: [
      { textEn: `Use "${lemma}" in a sentence.`, translationRu: `Употребите слово в предложении.` },
      { textEn: `I want to learn the word "${lemma}".`, translationRu: `Я хочу выучить это слово.` },
      { textEn: "No examples yet.", translationRu: "Примеров пока нет." },
    ],
  };
}

export async function addUserWord(englishInput: string): Promise<Word> {
  const existing = await db.words.where("lemma").equals(englishInput.trim().toLowerCase()).first();
  if (existing) {
    const userId = getDefaultUserId();
    const hasUserWord = await db.userWords.where({ userId, wordId: existing.id }).first();
    if (!hasUserWord) {
      const today = new Date().toISOString().slice(0, 10);
      await db.userWords.add({
        userId,
        wordId: existing.id,
        status: "new",
        nextReviewDate: today,
        intervalDays: 0,
        easeFactor: 2.5,
        repetitions: 0,
      });
    }
    return existing;
  }

  const resolved = await resolveWordStub(englishInput);
  const id = `user_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;

  await db.transaction("rw", db.words, db.generatedSentences, db.userWords, async () => {
    await db.words.add({
      id,
      lemma: resolved.lemma,
      translationRu: resolved.translationRu,
      tags: ["user"],
      source: "user",
      cardType: "word",
    });
    for (const s of resolved.sentences) {
      await db.generatedSentences.add({
        wordId: id,
        textEn: s.textEn,
        translationRu: s.translationRu,
        difficultyLevel: "A2",
      });
    }
    const today = new Date().toISOString().slice(0, 10);
    await db.userWords.add({
      userId: getDefaultUserId(),
      wordId: id,
      status: "new",
      nextReviewDate: today,
      intervalDays: 0,
      easeFactor: 2.5,
      repetitions: 0,
    });
  });

  const word = await db.words.get(id);
  if (!word) throw new Error("Failed to create word");
  return word;
}
