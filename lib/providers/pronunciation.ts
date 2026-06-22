/**
 * Pronunciation assessment abstraction.
 * Implementations: browser fallback and direct FastAPI backend calls.
 */

export const PRONUNCIATION_PASS_SCORE = 70;

export interface BackendHealthResponse {
  status: string;
  model_ready: boolean;
  runtime_backend: string;
  model_version: string;
  backbone_id: string;
  device: string;
}

export interface BackendAudioQuality {
  status: "ok" | "low_confidence" | "rejected";
  snr_estimate: number;
  duration_ms: number;
  rms: number;
  clipping_ratio: number;
  silence_ratio: number;
  original_duration_ms: number;
  trim_start_ms: number;
  trim_end_ms: number;
  trim_applied: boolean;
}

export interface BackendPhonemeAssessment {
  phoneme: string;
  start_ms: number;
  end_ms: number;
  expected_score: number;
  expected_human_score: number;
  omission_probability: number;
  confidence: number;
  alignment_confidence: number;
  predicted_class: "wrong_or_missed" | "accented" | "correct";
  quality_class_probs: {
    wrong_or_missed: number;
    accented: number;
    correct: number;
  };
}

export interface BackendPronunciationResponse {
  word: string;
  accent_target: "en-US";
  ipa: string;
  overall_score: number;
  confidence: number;
  audio_quality: BackendAudioQuality;
  phonemes: BackendPhonemeAssessment[];
  primary_issue: {
    phoneme: string;
    type: string;
    message: string;
  };
  reference: {
    ipa: string;
    audio_id: string;
    asset_path: string | null;
  };
  model_info: {
    runtime_backend: string;
    model_version: string;
    checkpoint_name: string;
    backbone_id: string;
    device: string;
    class_labels: string[];
  };
}

export interface PronunciationResult {
  recognizedText: string;
  score: number | null;
  accuracy?: number | null;
  fluency?: number | null;
  completeness?: number | null;
  phonemeErrors?: string[] | null;
  provider?: "browser" | "backend";
  backendResult?: BackendPronunciationResponse | null;
}

export interface PronunciationProvider {
  analyzePronunciation(
    expectedText: string,
    onResult: (result: PronunciationResult) => void,
    onError: (message: string) => void
  ): () => void;
}

export interface BackendPronunciationProvider {
  health(): Promise<BackendHealthResponse>;
  loadSupportedWords(): Promise<string[]>;
  scoreWord(
    word: string,
    audioFile: File,
    options?: { speakerId?: string; noTrim?: boolean }
  ): Promise<PronunciationResult>;
}

/**
 * Browser implementation: uses Web Speech Recognition and returns a binary score.
 * This remains the fallback for unsupported backend words.
 */
export function createBrowserPronunciationProvider(): PronunciationProvider {
  return {
    analyzePronunciation(expectedText, onResult, onError) {
      if (
        !("webkitSpeechRecognition" in window) &&
        !("SpeechRecognition" in window)
      ) {
        onError("Speech recognition is not supported in this browser.");
        return () => {};
      }

      const Recognition =
        window.SpeechRecognition ?? window.webkitSpeechRecognition;
      if (!Recognition) {
        onError("Speech recognition is not available.");
        return () => {};
      }

      const recognition = new Recognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = "en-US";

      recognition.onresult = (event: SpeechRecognitionEvent) => {
        const transcript = (event.results[0]?.[0]?.transcript ?? "").trim();
        const normalizedExpected = expectedText.trim().toLowerCase().replace(/\s+/g, " ");
        const normalizedSaid = transcript.toLowerCase().replace(/\s+/g, " ");
        const match = normalizedSaid === normalizedExpected;
        onResult({
          recognizedText: transcript,
          score: match ? 100 : 0,
          accuracy: null,
          fluency: null,
          completeness: null,
          phonemeErrors: null,
          provider: "browser",
          backendResult: null,
        });
      };

      recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
        onError(
          event.error === "not-allowed"
            ? "Microphone access was denied."
            : `Error: ${event.error}`
        );
      };

      try {
        recognition.start();
      } catch {
        onError("Could not start speech recognition.");
      }

      return () => {
        try {
          recognition.abort();
        } catch {
          // ignore
        }
      };
    },
  };
}

export function createBackendPronunciationProvider(
  baseUrl: string
): BackendPronunciationProvider {
  const normalizedBaseUrl = normalizeBackendBaseUrl(baseUrl);

  return {
    health() {
      return fetchJson<BackendHealthResponse>(`${normalizedBaseUrl}/health`);
    },
    async loadSupportedWords() {
      const payload = await fetchJson<{ words: string[] }>(`${normalizedBaseUrl}/v1/words`);
      return Array.isArray(payload.words) ? payload.words : [];
    },
    async scoreWord(word, audioFile, options) {
      const formData = new FormData();
      formData.append("word", word);
      formData.append("audio", audioFile, audioFile.name || "recording.wav");
      if (options?.speakerId) {
        formData.append("speaker_id", options.speakerId);
      }
      if (options?.noTrim) {
        formData.append("noTrim", "true");
      }

      const backendResult = await fetchJson<BackendPronunciationResponse>(
        `${normalizedBaseUrl}/v1/pronunciation/score`,
        { method: "POST", body: formData }
      );

      return {
        recognizedText: "",
        score: backendResult.overall_score,
        accuracy: backendResult.overall_score,
        fluency: null,
        completeness: null,
        phonemeErrors: summarizePhonemeIssues(backendResult),
        provider: "backend",
        backendResult,
      };
    },
  };
}

export function getPronunciationBackendBaseUrl(): string | null {
  const value = process.env.NEXT_PUBLIC_PRONUNCIATION_BACKEND_URL?.trim();
  return value ? normalizeBackendBaseUrl(value) : null;
}

export function isBackendPronunciationConfigured(): boolean {
  return getPronunciationBackendBaseUrl() !== null;
}

const KNOWN_BACKEND_ENDPOINT_SUFFIXES = [
  "/v1/pronunciation/score",
  "/v1/words",
  "/health",
];

function normalizeBackendBaseUrl(value: string): string {
  let normalized = value.trim().replace(/\/+$/, "");
  for (const suffix of KNOWN_BACKEND_ENDPOINT_SUFFIXES) {
    if (normalized.endsWith(suffix)) {
      normalized = normalized.slice(0, -suffix.length).replace(/\/+$/, "");
      break;
    }
  }
  if (!normalized) {
    throw new Error("Pronunciation backend URL is empty.");
  }
  if (!normalized.startsWith("http://") && !normalized.startsWith("https://")) {
    throw new Error("Pronunciation backend URL must start with http:// or https://.");
  }
  return normalized;
}

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  let response: Response;
  const headers = new Headers(init?.headers);
  headers.set("Accept", "application/json");

  try {
    response = await fetch(url, {
      ...init,
      headers,
    });
  } catch (error) {
    throw new Error(
      error instanceof Error
        ? `Unable to reach pronunciation backend: ${error.message}`
        : "Unable to reach pronunciation backend."
    );
  }

  const contentType = response.headers.get("content-type") ?? "";
  const payload = contentType.includes("application/json")
    ? await response.json()
    : { detail: await response.text() };

  if (!response.ok) {
    throw new Error(extractErrorMessage(payload, response.status));
  }

  return payload as T;
}

function extractErrorMessage(payload: unknown, status: number): string {
  if (payload && typeof payload === "object" && "detail" in payload) {
    const detail = (payload as { detail: unknown }).detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail)) return `Pronunciation backend rejected the request (${status}).`;
  }
  return `Pronunciation backend request failed (${status}).`;
}

function summarizePhonemeIssues(result: BackendPronunciationResponse): string[] {
  return result.phonemes
    .filter((phone) => phone.predicted_class !== "correct")
    .sort((a, b) => a.expected_score - b.expected_score)
    .slice(0, 3)
    .map((phone) => `${phone.phoneme}: ${phone.predicted_class}, ${Math.round(phone.expected_score)}%`);
}

let defaultProvider: PronunciationProvider | null = null;

export function getPronunciationProvider(): PronunciationProvider {
  if (!defaultProvider) {
    defaultProvider = createBrowserPronunciationProvider();
  }
  return defaultProvider;
}

export function setPronunciationProvider(provider: PronunciationProvider): void {
  defaultProvider = provider;
}
