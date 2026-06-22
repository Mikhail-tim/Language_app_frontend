"use client";

import { db } from "@/lib/db/index";
import type { SentencePair } from "@/lib/db/schema";
import type { SentenceProvider } from "./sentences";

const FALLBACK_NO_SENTENCES: SentencePair[] = [
  { english: "No examples yet.", russian: "Примеров пока нет." },
];

/**
 * AI sentence provider: uses cached sentences from DB when available,
 * otherwise calls the API to generate 3 sentences and saves them to DB.
 */
export async function getAISentencesForWord(wordId: string): Promise<SentencePair[]> {
  const fromDb = await db.generatedSentences.where("wordId").equals(wordId).toArray();
  const list: SentencePair[] = fromDb.map((r) => ({ english: r.textEn, russian: r.translationRu }));

  if (list.length >= 3) return list;

  const word = await db.words.get(wordId);
  if (!word) {
    return list.length > 0 ? list : FALLBACK_NO_SENTENCES;
  }

  try {
    const res = await fetch("/api/sentences/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        wordId,
        lemma: word.lemma,
        translationRu: word.translationRu,
      }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      console.warn("[sentences-ai] API error:", res.status, err);
      return list.length > 0 ? list : FALLBACK_NO_SENTENCES;
    }

    const data = (await res.json()) as { sentences?: Array<{ english: string; russian: string }> };
    if (Array.isArray(data.sentences) && data.sentences.length > 0) {
      for (const s of data.sentences) {
        await db.generatedSentences.add({
          wordId,
          textEn: s.english,
          translationRu: s.russian,
          difficultyLevel: "A2",
        });
      }
      return data.sentences;
    }
  } catch (e) {
    console.warn("[sentences-ai] Fetch failed:", e);
  }

  return list.length > 0 ? list : FALLBACK_NO_SENTENCES;
}

export function createAISentenceProvider(): SentenceProvider {
  return { getSentencesForWord: getAISentencesForWord };
}
