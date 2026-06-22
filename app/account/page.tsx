"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  getDisplayName,
  setDisplayName,
  getDailyNewWordsCap,
  setDailyNewWordsCap,
} from "@/lib/db/settings";

const CAP_OPTIONS = [5, 10, 15, 20, 25, 30];

export default function AccountPage() {
  const [name, setName] = useState("");
  const [cap, setCap] = useState(10);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setMounted(true);
      setName(getDisplayName());
      setCap(getDailyNewWordsCap());
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const handleSaveName = useCallback(() => {
    setDisplayName(name);
  }, [name]);

  const handleCapChange = useCallback((value: number) => {
    setDailyNewWordsCap(value);
    setCap(value);
  }, []);

  if (!mounted) {
    return (
      <main className="flex min-h-full flex-col items-center justify-center bg-background p-8">
        <p className="text-zinc-500 dark:text-zinc-400">Loading…</p>
      </main>
    );
  }

  return (
    <main className="flex min-h-full flex-col bg-background p-6">
      <div className="mx-auto w-full max-w-md">
        <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">
          Account
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          (Local only; sync later)
        </p>

        <div className="mt-6">
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
            Display name
          </label>
          <div className="mt-1 flex gap-2">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onBlur={handleSaveName}
              placeholder="Your name"
              className="flex-1 rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-100"
            />
            <button
              type="button"
              onClick={handleSaveName}
              className="rounded-lg bg-zinc-900 px-4 py-2 text-sm text-white dark:bg-zinc-100 dark:text-zinc-900"
            >
              Save
            </button>
          </div>
        </div>

        <div className="mt-6">
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
            New words per day
          </label>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
            Maximum new words introduced per day in practice.
          </p>
          <select
            value={cap}
            onChange={(e) => handleCapChange(Number(e.target.value))}
            className="mt-2 rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-100"
          >
            {CAP_OPTIONS.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </div>

        <p className="mt-8 text-sm text-zinc-500 dark:text-zinc-400">
          <Link href="/" className="underline">
            Back to practice
          </Link>
        </p>
      </div>
    </main>
  );
}
