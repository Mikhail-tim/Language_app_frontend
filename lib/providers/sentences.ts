/**
 * Sentence provider abstraction.
 * Implementations: static (from DB), AI (DeepSeek with API + cache).
 */

import type { SentencePair } from "@/lib/db/schema";
import { getSentencesForWord } from "@/lib/db/queries";
import { createAISentenceProvider } from "./sentences-ai";

export interface SentenceProvider {
  getSentencesForWord(wordId: string): Promise<SentencePair[]>;
}

/**
 * Static implementation: reads from IndexedDB generated_sentences.
 */
export async function getStaticSentencesForWord(wordId: string): Promise<SentencePair[]> {
  const list = await getSentencesForWord(wordId);
  return list.length > 0 ? list : [{ english: "No examples yet.", russian: "Примеров пока нет." }];
}

export function createStaticSentenceProvider(): SentenceProvider {
  return {
    getSentencesForWord: getStaticSentencesForWord,
  };
}

let defaultProvider: SentenceProvider | null = null;

export function getSentenceProvider(): SentenceProvider {
  if (!defaultProvider) {
    defaultProvider = createAISentenceProvider();
  }
  return defaultProvider;
}

export function setSentenceProvider(provider: SentenceProvider): void {
  defaultProvider = provider;
}
