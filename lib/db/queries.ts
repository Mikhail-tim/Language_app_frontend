import { db } from "./index";
import type { PronunciationAttempt, SentencePair } from "./schema";
import { getDefaultUserId } from "./seed";
import { getDailyNewWordsCap } from "./settings";
import { sm2OnSuccess, sm2OnFail, type SM2Params } from "@/lib/scheduler/sm2";
import { getSentenceProvider } from "@/lib/providers/sentences";

export interface WordEntryLike {
  id: string;
  english: string;
  russian: string;
  sentences: SentencePair[];
}

/** Get sentences for a word from generated_sentences (english -> textEn, russian -> translationRu) */
export async function getSentencesForWord(wordId: string): Promise<SentencePair[]> {
  const rows = await db.generatedSentences.where("wordId").equals(wordId).toArray();
  return rows.map((r) => ({ english: r.textEn, russian: r.translationRu }));
}

/** Get next word for the user: Priority 1 = overdue (review due), Priority 2 = new words (capped per day). */
export async function getNextWordFromQueue(
  userId: string = getDefaultUserId()
): Promise<WordEntryLike | null> {
  const today = new Date().toISOString().slice(0, 10);

  const userWords = await db.userWords
    .where("[userId+nextReviewDate]")
    .between([userId, "1970-01-01"], [userId, today], true, true)
    .toArray();

  const due = userWords.filter((uw) => uw.nextReviewDate <= today);
  const overdue = due.filter((uw) => uw.nextReviewDate < today && uw.status !== "new");
  const dueTodayNew = due.filter((uw) => uw.status === "new");

  const cap = typeof getDailyNewWordsCap === "function" ? getDailyNewWordsCap() : 10;
  const newToShow = dueTodayNew.slice(0, cap);
  const candidates = [...overdue, ...newToShow];
  const ordered = candidates.sort((a, b) => {
    if (a.nextReviewDate !== b.nextReviewDate) return a.nextReviewDate.localeCompare(b.nextReviewDate);
    return a.status === "new" ? -1 : 1;
  });

  if (ordered.length === 0) return null;

  const uw = ordered[0];
  const word = await db.words.get(uw.wordId);
  if (!word) return null;

  const sentences = await getSentenceProvider().getSentencesForWord(word.id);
  const english = word.cardType === "phrase" && word.expression ? word.expression : word.lemma;
  return {
    id: word.id,
    english,
    russian: word.translationRu,
    sentences:
      sentences.length > 0 ? sentences : [{ english: "No examples yet.", russian: "Примеров пока нет." }],
  };
}

export async function recordPronunciationAttempt(
  userId: string,
  wordId: string,
  targetText: string,
  recognizedText: string,
  accuracyScore: number | null = null,
  metadata: Partial<
    Pick<
      PronunciationAttempt,
      "provider" | "confidence" | "primaryIssue" | "phonemeScores" | "rawResult"
    >
  > = {}
): Promise<void> {
  await db.pronunciationAttempts.add({
    userId,
    wordId,
    timestamp: new Date().toISOString(),
    accuracyScore,
    targetText,
    recognizedText,
    ...metadata,
  });
}

export async function getUserWord(userId: string, wordId: string) {
  return db.userWords.where({ userId, wordId }).first();
}

/** Update user word after review using SM-2. */
export async function updateUserWordAfterReview(
  userId: string,
  wordId: string,
  success: boolean
): Promise<void> {
  const uw = await db.userWords.where({ userId, wordId }).first();
  if (!uw) return;

  const today = new Date().toISOString().slice(0, 10);
  const params: SM2Params = {
    intervalDays: uw.intervalDays,
    easeFactor: uw.easeFactor,
    repetitions: uw.repetitions,
  };

  const result = success ? sm2OnSuccess(params, today) : sm2OnFail(today);

  await db.userWords.update(uw.id!, {
    nextReviewDate: result.nextReviewDate,
    intervalDays: result.intervalDays,
    easeFactor: result.easeFactor,
    repetitions: result.repetitions,
    status: result.status,
  });
}
