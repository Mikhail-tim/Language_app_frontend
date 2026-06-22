export interface RecordedAudio {
  blob: Blob;
  file: File;
  durationMs: number;
  sampleRate: number;
}

export interface ActiveWavRecording {
  startedAt: number;
  stop(): Promise<RecordedAudio>;
  cancel(): void;
}

interface WebkitAudioWindow extends Window {
  webkitAudioContext?: typeof AudioContext;
}

const DEFAULT_MIN_AUDIO_MS = 250;
const DEFAULT_MAX_AUDIO_MS = 4_000;

export async function startWavRecording(options?: {
  fileName?: string;
  minDurationMs?: number;
  maxDurationMs?: number;
}): Promise<ActiveWavRecording> {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error("Microphone capture is not supported in this browser.");
  }

  const AudioContextClass =
    window.AudioContext ??
    (window as WebkitAudioWindow).webkitAudioContext;
  if (!AudioContextClass) {
    throw new Error("Audio recording is not supported in this browser.");
  }

  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const audioContext = new AudioContextClass();
  const source = audioContext.createMediaStreamSource(stream);
  const processor = audioContext.createScriptProcessor(4096, 1, 1);
  const chunks: Float32Array[] = [];
  const startedAt = Date.now();
  let stopped = false;

  processor.onaudioprocess = (event) => {
    if (stopped) return;
    const input = event.inputBuffer.getChannelData(0);
    chunks.push(new Float32Array(input));
  };

  source.connect(processor);
  processor.connect(audioContext.destination);

  function disconnect() {
    stopped = true;
    try {
      processor.disconnect();
    } catch {
      // The node may already be disconnected by the browser.
    }
    try {
      source.disconnect();
    } catch {
      // The node may already be disconnected by the browser.
    }
    stream.getTracks().forEach((track) => track.stop());
  }

  async function closeContext() {
    if (audioContext.state !== "closed") {
      await audioContext.close();
    }
  }

  return {
    startedAt,
    async stop() {
      if (stopped) {
        throw new Error("Recording has already stopped.");
      }

      const sampleRate = audioContext.sampleRate;
      disconnect();
      await closeContext();

      const samples = mergeChunks(chunks);
      const durationMs = Math.round((samples.length / sampleRate) * 1000);
      const minDurationMs = options?.minDurationMs ?? DEFAULT_MIN_AUDIO_MS;
      const maxDurationMs = options?.maxDurationMs ?? DEFAULT_MAX_AUDIO_MS;

      if (durationMs < minDurationMs) {
        throw new Error("Recording is too short. Please hold the microphone a little longer.");
      }
      if (durationMs > maxDurationMs) {
        throw new Error("Recording is too long. Please keep word recordings under 4 seconds.");
      }

      const blob = encodeWav(samples, sampleRate);
      const fileName = options?.fileName ?? "recording.wav";
      return {
        blob,
        file: new File([blob], fileName, { type: "audio/wav" }),
        durationMs,
        sampleRate,
      };
    },
    cancel() {
      if (stopped) return;
      disconnect();
      void closeContext();
    },
  };
}

function mergeChunks(chunks: Float32Array[]): Float32Array {
  const totalLength = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const merged = new Float32Array(totalLength);
  let offset = 0;

  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.length;
  }

  return merged;
}

export function encodeWav(samples: Float32Array, sampleRate: number): Blob {
  const bytesPerSample = 2;
  const buffer = new ArrayBuffer(44 + samples.length * bytesPerSample);
  const view = new DataView(buffer);

  writeAscii(view, 0, "RIFF");
  view.setUint32(4, 36 + samples.length * bytesPerSample, true);
  writeAscii(view, 8, "WAVE");
  writeAscii(view, 12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * bytesPerSample, true);
  view.setUint16(32, bytesPerSample, true);
  view.setUint16(34, 16, true);
  writeAscii(view, 36, "data");
  view.setUint32(40, samples.length * bytesPerSample, true);

  let offset = 44;
  for (let index = 0; index < samples.length; index += 1) {
    const clamped = Math.max(-1, Math.min(1, samples[index]));
    const pcm = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
    view.setInt16(offset, pcm, true);
    offset += bytesPerSample;
  }

  return new Blob([buffer], { type: "audio/wav" });
}

function writeAscii(view: DataView, offset: number, text: string) {
  for (let index = 0; index < text.length; index += 1) {
    view.setUint8(offset + index, text.charCodeAt(index));
  }
}
