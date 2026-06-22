"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { startWavRecording, type ActiveWavRecording } from "@/lib/audio/recording";
import type { PronunciationPhonemeScore, SentencePair } from "@/lib/db/schema";
import { useWordQueue } from "@/app/hooks/useWordQueue";
import {
  createBackendPronunciationProvider,
  getPronunciationBackendBaseUrl,
  PRONUNCIATION_PASS_SCORE,
  type BackendPronunciationProvider,
  type BackendPronunciationResponse,
  type PronunciationResult,
} from "@/lib/providers/pronunciation";

type Phase = "word" | "word-success" | "word-fail" | "sentences";

type SentenceStatus = "pending" | "success" | "fail";

type WordBusyState = "recording" | "scoring" | null;

interface ConfiguredBackend {
  baseUrl: string;
  provider: BackendPronunciationProvider;
}

function normalizeForCompare(text: string): string {
  return text.trim().toLowerCase().replace(/\s+/g, " ");
}

function createConfiguredBackend(): ConfiguredBackend | null {
  try {
    const baseUrl = getPronunciationBackendBaseUrl();
    return baseUrl
      ? { baseUrl, provider: createBackendPronunciationProvider(baseUrl) }
      : null;
  } catch {
    return null;
  }
}

function backendAttemptMetadata(result: BackendPronunciationResponse) {
  return {
    provider: "backend" as const,
    confidence: result.confidence,
    primaryIssue: result.primary_issue.message,
    phonemeScores: result.phonemes.map<PronunciationPhonemeScore>((phone) => ({
      phoneme: phone.phoneme,
      score: phone.expected_score,
      predictedClass: phone.predicted_class,
      confidence: phone.confidence,
      startMs: phone.start_ms,
      endMs: phone.end_ms,
    })),
    rawResult: result,
  };
}

function formatScore(value: number | null | undefined): string {
  return typeof value === "number" ? value.toFixed(1) : "—";
}

function formatPercent(value: number | null | undefined): string {
  return typeof value === "number" ? `${Math.round(value * 100)}%` : "—";
}

function useSpeechRecognition() {
  const [isListening, setIsListening] = useState(false);

  const listen = useCallback(
    (options: {
      onResult: (transcript: string) => void;
      onError: (message: string) => void;
    }) => {
      if (
        !("webkitSpeechRecognition" in window) &&
        !("SpeechRecognition" in window)
      ) {
        options.onError("Speech recognition is not supported in this browser.");
        return () => {};
      }

      const Recognition =
        window.SpeechRecognition ?? window.webkitSpeechRecognition;
      if (!Recognition) {
        options.onError("Speech recognition is not available.");
        return () => {};
      }

      const recognition = new Recognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = "en-US";

      recognition.onstart = () => setIsListening(true);
      recognition.onend = () => setIsListening(false);
      recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
        setIsListening(false);
        options.onError(
          event.error === "not-allowed"
            ? "Microphone access was denied."
            : `Error: ${event.error}`
        );
      };
      recognition.onresult = (event: SpeechRecognitionEvent) => {
        const transcript = (
          event.results[0]?.[0]?.transcript ?? ""
        ).trim();
        options.onResult(transcript);
      };

      try {
        recognition.start();
      } catch {
        options.onError("Could not start speech recognition.");
      }

      return () => {
        try {
          recognition.abort();
        } catch {
          // ignore
        }
      };
    },
    []
  );

  return { isListening, listen };
}

export function WordPractice() {
  const { entry: currentEntry, loading, error, refreshToNextWord, recordWordAttempt } = useWordQueue();
  const [backendConfig] = useState(() => createConfiguredBackend());
  const backendProvider = backendConfig?.provider ?? null;
  const backendBaseUrl = backendConfig?.baseUrl ?? null;
  const [supportedBackendWords, setSupportedBackendWords] = useState<Set<string> | null>(null);
  const [backendStatusMessage, setBackendStatusMessage] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>("word");
  const [wordBusy, setWordBusy] = useState<WordBusyState>(null);
  const [wordAssessment, setWordAssessment] = useState<PronunciationResult | null>(null);
  const [backendError, setBackendError] = useState<string | null>(null);
  const [sentenceStatuses, setSentenceStatuses] = useState<
    Record<number, SentenceStatus>
  >({ 0: "pending", 1: "pending", 2: "pending" });
  const [sentenceTranslationVisible, setSentenceTranslationVisible] = useState<
    Record<number, boolean>
  >({ 0: false, 1: false, 2: false });
  /** Which sentence mic is currently listening (null = none). Only that button shows listening state. */
  const [listeningSentenceIndex, setListeningSentenceIndex] = useState<number | null>(null);
  /** Inline fail message per sentence (shown below the sentence on the same screen). */
  const [sentenceFailMessage, setSentenceFailMessage] = useState<
    Record<number, { said: string; expected: string } | null>
  >({ 0: null, 1: null, 2: null });
  const [failContext, setFailContext] = useState<{
    type: "word";
    expected: string;
    said: string;
    score?: number | null;
  } | null>(null);

  const { isListening, listen } = useSpeechRecognition();
  const recordingRef = useRef<ActiveWavRecording | null>(null);
  const autoStopRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!backendProvider) {
      setBackendStatusMessage("Backend pronunciation is not configured.");
      setSupportedBackendWords(new Set());
      return;
    }

    let cancelled = false;
    setBackendStatusMessage(`Checking pronunciation backend at ${backendBaseUrl}...`);

    (async () => {
      try {
        const health = await backendProvider.health();
        if (cancelled) return;

        if (!health.model_ready) {
          setSupportedBackendWords(new Set());
          setBackendStatusMessage(
            `Backend at ${backendBaseUrl} responded, but the pronunciation model is not ready.`
          );
          return;
        }

        setBackendStatusMessage(
          `Backend at ${backendBaseUrl} is healthy (${health.runtime_backend}, ${health.device}). Loading words...`
        );

        const words = await backendProvider.loadSupportedWords();
        if (cancelled) return;
        setSupportedBackendWords(new Set(words.map(normalizeForCompare)));
        setBackendStatusMessage(
          `Backend at ${backendBaseUrl} is ready: ${words.length} supported words (${health.runtime_backend}, ${health.device}).`
        );
      } catch (loadError) {
        if (cancelled) return;
        setSupportedBackendWords(new Set());
        setBackendStatusMessage(
          loadError instanceof Error
            ? `Backend at ${backendBaseUrl} is unreachable or blocked by CORS: ${loadError.message}`
            : `Backend at ${backendBaseUrl} is unavailable.`
        );
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [backendBaseUrl, backendProvider]);

  const clearAutoStop = useCallback(() => {
    if (autoStopRef.current) {
      clearTimeout(autoStopRef.current);
      autoStopRef.current = null;
    }
  }, []);

  const cancelActiveRecording = useCallback(() => {
    clearAutoStop();
    recordingRef.current?.cancel();
    recordingRef.current = null;
    setWordBusy(null);
  }, [clearAutoStop]);

  useEffect(() => {
    if (!isListening) setListeningSentenceIndex(null);
  }, [isListening]);

  useEffect(() => {
    if (currentEntry) {
      setPhase("word");
      setSentenceStatuses({ 0: "pending", 1: "pending", 2: "pending" });
      setSentenceTranslationVisible({ 0: false, 1: false, 2: false });
      setSentenceFailMessage({ 0: null, 1: null, 2: null });
      setListeningSentenceIndex(null);
      setFailContext(null);
      setWordAssessment(null);
      setBackendError(null);
      cancelActiveRecording();
    }
  }, [cancelActiveRecording, currentEntry]);

  useEffect(() => {
    return () => cancelActiveRecording();
  }, [cancelActiveRecording]);

  const goToNextWord = useCallback(async () => {
    await refreshToNextWord();
    setPhase("word");
    setSentenceStatuses({ 0: "pending", 1: "pending", 2: "pending" });
    setSentenceTranslationVisible({ 0: false, 1: false, 2: false });
    setSentenceFailMessage({ 0: null, 1: null, 2: null });
    setListeningSentenceIndex(null);
    setFailContext(null);
    setWordAssessment(null);
    setBackendError(null);
    cancelActiveRecording();
  }, [cancelActiveRecording, refreshToNextWord]);

  const finishBackendWordRecording = useCallback(
    async (entry = currentEntry, activeRecording = recordingRef.current) => {
      if (!entry || !backendProvider || !activeRecording) return;

      clearAutoStop();
      recordingRef.current = null;
      setWordBusy("scoring");
      setBackendError(null);

      try {
        const recordedAudio = await activeRecording.stop();
        const result = await backendProvider.scoreWord(entry.english, recordedAudio.file);
        const score = result.score ?? 0;
        const success = score >= PRONUNCIATION_PASS_SCORE;
        const backendResult = result.backendResult;

        setWordAssessment(result);
        await recordWordAttempt(
          entry.id,
          entry.english,
          "",
          success,
          result.score,
          backendResult ? backendAttemptMetadata(backendResult) : { provider: "backend" }
        );

        if (success) {
          setPhase("word-success");
        } else {
          setFailContext({
            type: "word",
            expected: entry.english,
            said: "",
            score,
          });
          setPhase("word-fail");
        }
      } catch (recordingError) {
        setBackendError(
          recordingError instanceof Error
            ? recordingError.message
            : "Pronunciation scoring failed."
        );
      } finally {
        setWordBusy(null);
      }
    },
    [backendProvider, clearAutoStop, currentEntry, recordWordAttempt]
  );

  const startBackendWordRecording = useCallback(
    async () => {
      if (!currentEntry || !backendProvider) return;

      setBackendError(null);
      setWordAssessment(null);

      try {
        const safeWord = currentEntry.english.toLowerCase().replace(/[^a-z0-9]+/g, "-");
        const activeRecording = await startWavRecording({
          fileName: `${safeWord || "word"}-pronunciation.wav`,
          maxDurationMs: 4_000,
        });
        recordingRef.current = activeRecording;
        setWordBusy("recording");
        autoStopRef.current = setTimeout(() => {
          void finishBackendWordRecording(currentEntry, activeRecording);
        }, 3_800);
      } catch (recordingError) {
        setBackendError(
          recordingError instanceof Error
            ? recordingError.message
            : "Could not start microphone recording."
        );
        setWordBusy(null);
      }
    },
    [backendProvider, currentEntry, finishBackendWordRecording]
  );

  const tryWord = useCallback(() => {
    if (!currentEntry) return;
    const entry = currentEntry;
    const backendSupported =
      Boolean(backendProvider) &&
      Boolean(supportedBackendWords?.has(normalizeForCompare(entry.english)));

    if (backendSupported) {
      if (wordBusy === "recording") {
        void finishBackendWordRecording(entry);
        return;
      }
      if (wordBusy === null) {
        void startBackendWordRecording();
      }
      return;
    }

    listen({
      onResult: async (transcript) => {
        const said = normalizeForCompare(transcript);
        const expected = normalizeForCompare(entry.english);
        if (said === expected) {
          await recordWordAttempt(entry.id, entry.english, transcript.trim(), true, 100, { provider: "browser" });
          setPhase("word-success");
        } else {
          await recordWordAttempt(entry.id, entry.english, transcript.trim(), false, 0, { provider: "browser" });
          setFailContext({
            type: "word",
            expected: entry.english,
            said: transcript.trim(),
          });
          setPhase("word-fail");
        }
      },
      onError: async () => {
        await recordWordAttempt(entry.id, entry.english, "", false, 0, { provider: "browser" });
        setFailContext({
          type: "word",
          expected: entry.english,
          said: "",
        });
        setPhase("word-fail");
      },
    });
  }, [
    backendProvider,
    finishBackendWordRecording,
    listen,
    currentEntry,
    recordWordAttempt,
    startBackendWordRecording,
    supportedBackendWords,
    wordBusy,
  ]);

  const trySentence = useCallback(
    (index: number, sentence: SentencePair) => {
      if (!currentEntry) return;
      const entry = currentEntry;
      setListeningSentenceIndex(index);
      listen({
        onResult: async (transcript) => {
          const said = normalizeForCompare(transcript);
          const expected = normalizeForCompare(sentence.english);
          setListeningSentenceIndex(null);
          if (said === expected) {
            setSentenceStatuses((prev) => ({ ...prev, [index]: "success" }));
            setSentenceFailMessage((prev) => ({ ...prev, [index]: null }));
          } else {
            await recordWordAttempt(entry.id, sentence.english, transcript.trim(), false);
            setSentenceStatuses((prev) => ({ ...prev, [index]: "fail" }));
            setSentenceFailMessage((prev) => ({
              ...prev,
              [index]: { said: transcript.trim(), expected: sentence.english },
            }));
          }
        },
        onError: async () => {
          setListeningSentenceIndex(null);
          await recordWordAttempt(entry.id, sentence.english, "", false);
          setSentenceStatuses((prev) => ({ ...prev, [index]: "fail" }));
          setSentenceFailMessage((prev) => ({
            ...prev,
            [index]: { said: "", expected: sentence.english },
          }));
        },
      });
    },
    [listen, currentEntry, recordWordAttempt]
  );

  const clearSentenceFail = useCallback((index: number) => {
    setSentenceStatuses((prev) => ({ ...prev, [index]: "pending" }));
    setSentenceFailMessage((prev) => ({ ...prev, [index]: null }));
  }, []);

  const continueAfterWordSuccess = useCallback(() => {
    setPhase("sentences");
  }, []);

  const retryAfterWordFail = useCallback(() => {
    setFailContext(null);
    setPhase("word");
  }, []);

  const toggleSentenceTranslation = useCallback((index: number) => {
    setSentenceTranslationVisible((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 px-4">
        <p className="text-zinc-500 dark:text-zinc-400">Loading…</p>
      </div>
    );
  }
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 px-4">
        <p className="text-red-600 dark:text-red-400">{error}</p>
      </div>
    );
  }
  if (!currentEntry) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 px-4">
        <p className="text-center text-zinc-600 dark:text-zinc-400">
          No words to review right now. Come back later or add more words.
        </p>
      </div>
    );
  }

  // Word phase: show Russian, say in English
  if (phase === "word") {
    const backendChecking = Boolean(backendProvider && supportedBackendWords === null);
    const backendSupported =
      Boolean(backendProvider) &&
      Boolean(supportedBackendWords?.has(normalizeForCompare(currentEntry.english)));
    const micBusy = isListening || wordBusy !== null;
    const micActive = isListening || wordBusy === "recording";
    const micLabel =
      wordBusy === "recording"
        ? "Stop and score"
        : wordBusy === "scoring"
          ? "Scoring..."
          : "Say the word";

    return (
      <div className="flex flex-col items-center justify-center gap-8 px-4">
        <p className="text-center text-sm text-zinc-500 dark:text-zinc-400">
          Say this word in English
        </p>
        <p className="text-center text-4xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 sm:text-5xl">
          {currentEntry.russian}
        </p>
        <button
          type="button"
          onClick={tryWord}
          disabled={backendChecking || wordBusy === "scoring" || (!backendSupported && isListening)}
          className={`flex h-16 w-16 items-center justify-center rounded-full border-2 transition-all focus:outline-none focus:ring-2 focus:ring-offset-2 dark:focus:ring-offset-zinc-900 ${
            micActive
              ? "border-red-500 bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-400"
              : "border-zinc-300 bg-white text-zinc-700 hover:border-zinc-400 hover:bg-zinc-50 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:border-zinc-500 dark:hover:bg-zinc-700"
          }`}
          aria-label={micBusy ? micLabel : "Say the word in English"}
          title={micLabel}
        >
          <MicIcon />
        </button>
        <div className="max-w-sm text-center text-xs text-zinc-500 dark:text-zinc-400">
          {backendSupported ? (
            <p>
              Backend scoring is enabled via {backendBaseUrl}. Tap once to record, then tap again to score
              or wait for auto-stop.
            </p>
          ) : (
            <p>
              {backendStatusMessage}
              {backendProvider && supportedBackendWords
                ? " Detailed scoring is not available for this word yet, so basic recognition will be used."
                : null}
            </p>
          )}
          {backendError ? (
            <p className="mt-2 text-red-600 dark:text-red-400">{backendError}</p>
          ) : null}
        </div>
      </div>
    );
  }

  // Word success: full success screen, then Continue → sentences
  if (phase === "word-success") {
    return (
      <div className="flex flex-col items-center justify-center gap-6 px-4">
        <div className="rounded-2xl border border-green-200 bg-green-50 p-6 dark:border-green-800 dark:bg-green-950/40">
          <p className="text-center text-lg font-medium text-green-800 dark:text-green-200">
            Correct!
          </p>
          <p className="mt-1 text-center text-zinc-600 dark:text-zinc-400">
            {currentEntry.russian} → {currentEntry.english}
          </p>
          <p className="mt-2 text-center text-sm text-zinc-500 dark:text-zinc-400">
            {wordAssessment?.backendResult
              ? "Backend pronunciation analysis"
              : "Basic speech recognition result"}
          </p>
          <PronunciationAssessmentSummary result={wordAssessment} />
        </div>
        <button
          type="button"
          onClick={continueAfterWordSuccess}
          className="rounded-xl bg-zinc-900 px-6 py-3 text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          Continue
        </button>
      </div>
    );
  }

  // Sentences phase: 3 sentences, translate + mic each, Next word at bottom
  if (phase === "sentences") {
    return (
      <div className="flex w-full max-w-xl flex-col gap-8 px-4 pb-8">
        <div className="text-center">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Practice the word in sentences
          </p>
          <p className="mt-1 text-lg font-medium text-zinc-900 dark:text-zinc-100">
            {currentEntry.english}
          </p>
        </div>

        <ul className="flex flex-col gap-6">
          {currentEntry.sentences.map((sentence, index) => (
            <li
              key={index}
              className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-800/50"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-zinc-900 dark:text-zinc-100">
                    {sentence.english}
                  </p>
                  {sentenceTranslationVisible[index] && (
                    <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                      {sentence.russian}
                    </p>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleSentenceTranslation(index)}
                    className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm text-zinc-600 hover:bg-zinc-50 dark:border-zinc-600 dark:text-zinc-400 dark:hover:bg-zinc-700"
                    title="Translate to Russian"
                  >
                    RU
                  </button>
                  <button
                    type="button"
                    onClick={() => trySentence(index, sentence)}
                    disabled={listeningSentenceIndex !== null && listeningSentenceIndex !== index}
                    className={`flex h-10 w-10 items-center justify-center rounded-full border-2 transition-all ${
                      listeningSentenceIndex === index
                        ? "border-red-500 bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-400"
                        : "border-zinc-300 bg-white text-zinc-700 hover:border-zinc-400 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:border-zinc-500 disabled:opacity-50"
                    }`}
                    aria-label={listeningSentenceIndex === index ? "Listening…" : `Say sentence ${index + 1}`}
                    title={listeningSentenceIndex === index ? "Listening…" : "Say the sentence"}
                  >
                    <MicIcon className="h-5 w-5" />
                  </button>
                </div>
              </div>
              {sentenceStatuses[index] === "success" && (
                <p className="mt-3 text-sm font-medium text-green-600 dark:text-green-400" role="status">
                  ✓ Correct (pronunciation analysis later)
                </p>
              )}
              {sentenceStatuses[index] === "fail" && sentenceFailMessage[index] && (
                <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 dark:border-red-800 dark:bg-red-950/40">
                  <p className="text-sm font-medium text-red-800 dark:text-red-200">Incorrect</p>
                  {sentenceFailMessage[index]!.said ? (
                    <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                      You said: &quot;{sentenceFailMessage[index]!.said}&quot;
                    </p>
                  ) : (
                    <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                      Recognition failed or was denied.
                    </p>
                  )}
                  <p className="mt-0.5 text-sm text-zinc-600 dark:text-zinc-400">
                    Expected: &quot;{sentenceFailMessage[index]!.expected}&quot;
                  </p>
                  <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                    (Pronunciation assessment will be added with Azure Speech API)
                  </p>
                  <button
                    type="button"
                    onClick={() => clearSentenceFail(index)}
                    className="mt-2 text-sm font-medium text-zinc-700 underline hover:no-underline dark:text-zinc-300"
                  >
                    Try again
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>

        <button
          type="button"
          onClick={goToNextWord}
          className="rounded-xl bg-zinc-900 py-3 text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          Next word
        </button>
      </div>
    );
  }

  // Word fail only: full fail screen (sentence fail is shown inline on the sentences screen)
  if (phase === "word-fail") {
    const ctx = failContext!;
    return (
      <div className="flex flex-col items-center justify-center gap-6 px-4">
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 dark:border-red-900/50 dark:bg-red-950/40">
          <p className="text-center text-lg font-medium text-red-800 dark:text-red-200">
            Incorrect
          </p>
          {ctx.said ? (
            <p className="mt-2 text-center text-zinc-600 dark:text-zinc-400">
              You said: &quot;{ctx.said}&quot;
            </p>
          ) : null}
          <p className="mt-1 text-center text-zinc-600 dark:text-zinc-400">
            Expected: &quot;{ctx.expected}&quot;
          </p>
          {typeof ctx.score === "number" ? (
            <p className="mt-1 text-center text-zinc-600 dark:text-zinc-400">
              Score: {formatScore(ctx.score)} / 100
            </p>
          ) : null}
          <p className="mt-2 text-center text-sm text-zinc-500 dark:text-zinc-400">
            {wordAssessment?.backendResult
              ? `Pass threshold: ${PRONUNCIATION_PASS_SCORE} / 100`
              : "Basic speech recognition result"}
          </p>
          <PronunciationAssessmentSummary result={wordAssessment} />
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={retryAfterWordFail}
            className="rounded-xl border border-zinc-300 bg-white px-5 py-2.5 text-zinc-700 hover:bg-zinc-50 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
          >
            Try again
          </button>
          <button
            type="button"
            onClick={goToNextWord}
            className="rounded-xl bg-zinc-900 px-5 py-2.5 text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            Next word
          </button>
        </div>
      </div>
    );
  }

  return null;
}

function PronunciationAssessmentSummary({ result }: { result: PronunciationResult | null }) {
  const backendResult = result?.backendResult;
  if (!backendResult) return null;

  const weakestPhones = [...backendResult.phonemes]
    .sort((a, b) => a.expected_score - b.expected_score)
    .slice(0, 3);

  return (
    <div className="mt-4 rounded-xl border border-zinc-200 bg-white/70 p-4 text-left text-sm dark:border-zinc-700 dark:bg-zinc-900/50">
      <div className="grid gap-2 text-zinc-700 dark:text-zinc-300">
        <p>
          <span className="font-medium">Score:</span> {formatScore(backendResult.overall_score)} / 100
        </p>
        <p>
          <span className="font-medium">Confidence:</span> {formatPercent(backendResult.confidence)}
        </p>
        <p>
          <span className="font-medium">IPA:</span> {backendResult.ipa}
        </p>
        <p>
          <span className="font-medium">Audio:</span> {backendResult.audio_quality.status},{" "}
          {backendResult.audio_quality.duration_ms} ms
        </p>
        <p>
          <span className="font-medium">Main issue:</span>{" "}
          {backendResult.primary_issue.message}
        </p>
      </div>
      {weakestPhones.length > 0 ? (
        <div className="mt-3">
          <p className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
            Lowest phoneme scores
          </p>
          <ul className="mt-2 grid gap-1 text-xs text-zinc-600 dark:text-zinc-400">
            {weakestPhones.map((phone) => (
              <li key={`${phone.phoneme}-${phone.start_ms}-${phone.end_ms}`}>
                {phone.phoneme}: {formatScore(phone.expected_score)} / 100,{" "}
                {phone.predicted_class}, confidence {formatPercent(phone.confidence)}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

function MicIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="28"
      height="28"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      <path d="M12 2a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V5a3 3 0 0 1 3-3Z" />
      <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
      <line x1="12" x2="12" y1="19" y2="22" />
    </svg>
  );
}
