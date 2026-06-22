"use client";

import { useCallback, useEffect, useState } from "react";
import { seedDatabase, getDefaultUserId } from "@/lib/db/seed";
import {
  getNextWordFromQueue,
  recordPronunciationAttempt,
  updateUserWordAfterReview,
  type WordEntryLike,
} from "@/lib/db/queries";
import type { PronunciationAttempt } from "@/lib/db/schema";

type PronunciationAttemptMetadata = Partial<
  Pick<
    PronunciationAttempt,
    "provider" | "confidence" | "primaryIssue" | "phonemeScores" | "rawResult"
  >
>;

export function useWordQueue() {
  const [entry, setEntry] = useState<WordEntryLike | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadNext = useCallback(async () => {
    const userId = getDefaultUserId();
    const next = await getNextWordFromQueue(userId);
    setEntry(next);
    return next;
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await seedDatabase();
        if (cancelled) return;
        await loadNext();
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [loadNext]);

  const refreshToNextWord = useCallback(async () => {
    setLoading(true);
    const next = await loadNext();
    setLoading(false);
    return next;
  }, [loadNext]);

  const recordWordAttempt = useCallback(
    async (
      wordId: string,
      targetText: string,
      recognizedText: string,
      success: boolean,
      accuracyScore: number | null = success ? 100 : 0,
      metadata: PronunciationAttemptMetadata = {}
    ) => {
      const userId = getDefaultUserId();
      await recordPronunciationAttempt(userId, wordId, targetText, recognizedText, accuracyScore, metadata);
      await updateUserWordAfterReview(userId, wordId, success);
    },
    []
  );

  return { entry, loading, error, refreshToNextWord, recordWordAttempt };
}
