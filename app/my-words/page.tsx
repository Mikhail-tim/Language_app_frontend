"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { db } from "@/lib/db/index";
import { getDefaultUserId } from "@/lib/db/seed";
import type { Word } from "@/lib/db/schema";
import type { UserWord } from "@/lib/db/schema";
import { addUserWord } from "@/lib/db/add-word";

type Tab = "learning" | "learned";

interface UserWordWithWord extends UserWord {
  word: Word | undefined;
}

export default function MyWordsPage() {
  const [tab, setTab] = useState<Tab>("learning");
  const [items, setItems] = useState<UserWordWithWord[]>([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [addInput, setAddInput] = useState("");
  const [addSubmitting, setAddSubmitting] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const userId = getDefaultUserId();
    const list = await db.userWords.where("userId").equals(userId).toArray();
    const withWords: UserWordWithWord[] = await Promise.all(
      list.map(async (uw) => ({
        ...uw,
        word: await db.words.get(uw.wordId),
      }))
    );
    setItems(withWords.filter((x) => x.word));
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      await load();
      if (!cancelled) setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [load]);

  const filtered =
    tab === "learning"
      ? items.filter((i) => i.status === "new" || i.status === "learning")
      : items.filter((i) => i.status === "learned");

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = addInput.trim();
    if (!text) return;
    setAddSubmitting(true);
    setAddError(null);
    try {
      await addUserWord(text);
      setAddInput("");
      setAddOpen(false);
      await load();
    } catch (err) {
      setAddError(err instanceof Error ? err.message : "Failed to add word");
    } finally {
      setAddSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-full flex-col bg-background p-6">
      <div className="mx-auto w-full max-w-2xl">
        <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">
          My words
        </h1>

        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={() => setTab("learning")}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${
              tab === "learning"
                ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                : "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
            }`}
          >
            Learning
          </button>
          <button
            type="button"
            onClick={() => setTab("learned")}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${
              tab === "learned"
                ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                : "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
            }`}
          >
            Learned
          </button>
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={() => setAddOpen((o) => !o)}
            className="rounded-xl bg-zinc-900 px-4 py-2 text-sm text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            Add word
          </button>
        </div>

        {addOpen && (
          <form onSubmit={handleAdd} className="mt-4 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-800/50">
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
              English word or phrase
            </label>
            <input
              type="text"
              value={addInput}
              onChange={(e) => setAddInput(e.target.value)}
              placeholder="e.g. apple"
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-100"
              autoFocus
            />
            {addError && (
              <p className="mt-2 text-sm text-red-600 dark:text-red-400">{addError}</p>
            )}
            <div className="mt-3 flex gap-2">
              <button
                type="submit"
                disabled={addSubmitting || !addInput.trim()}
                className="rounded-lg bg-zinc-900 px-4 py-2 text-sm text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
              >
                {addSubmitting ? "Adding…" : "Add"}
              </button>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="rounded-lg border border-zinc-300 px-4 py-2 text-sm dark:border-zinc-600 dark:text-zinc-300"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <p className="mt-6 text-zinc-500 dark:text-zinc-400">Loading…</p>
        ) : filtered.length === 0 ? (
          <p className="mt-6 text-zinc-500 dark:text-zinc-400">
            {tab === "learning"
              ? "No words in learning. Add words or practice on the main page."
              : "No learned words yet."}
          </p>
        ) : (
          <ul className="mt-6 space-y-2">
            {filtered.map((item) => (
              <li
                key={item.wordId}
                className="flex items-center justify-between rounded-xl border border-zinc-200 bg-white p-3 dark:border-zinc-700 dark:bg-zinc-800/50"
              >
                <div>
                  <p className="font-medium text-zinc-900 dark:text-zinc-100">
                    {item.word?.lemma} — {item.word?.translationRu}
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Next review: {item.nextReviewDate} · {item.status}
                  </p>
                </div>
                <Link
                  href="/"
                  className="text-sm text-zinc-600 underline hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                >
                  Practice
                </Link>
              </li>
            ))}
          </ul>
        )}

        <p className="mt-6 text-sm text-zinc-500 dark:text-zinc-400">
          <Link href="/" className="underline">
            Back to practice
          </Link>
        </p>
      </div>
    </main>
  );
}
