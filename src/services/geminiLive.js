/**
 * Gemini 4 Live WebSocket Client (BidiGenerateContent, v1beta)
 * Primary: gemini-4-live (70+ languages) | Fallback: gemini-3.8-live
 *
 * Rules enforced per gemini-live-api-dev skill:
 * - Always pin v1beta endpoint
 * - thinkingConfig.thinkingLevel MUST be UPPERCASE ("MINIMAL") on BidiGenerateContent
 * - Never pass thinkingBudget or XHIGH
 * - Stream 16 kHz little-endian 16-bit mono PCM via realtimeInput.audio
 */
import { getGeminiApiKey, getGeminiLiveModels } from "./geminiService.js";

const LIVE_WS_ENDPOINT =
  "wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent";

const float32ToPcm16Base64 = (float32, inputSampleRate) => {
  const targetRate = 16000;
  let pcmFloat = float32;

  if (inputSampleRate !== targetRate && inputSampleRate > 0) {
    const ratio = inputSampleRate / targetRate;
    const outLen = Math.max(1, Math.round(float32.length / ratio));
    pcmFloat = new Float32Array(outLen);
    for (let i = 0; i < outLen; i += 1) {
      pcmFloat[i] = float32[Math.min(float32.length - 1, Math.floor(i * ratio))];
    }
  }

  const buffer = new ArrayBuffer(pcmFloat.length * 2);
  const view = new DataView(buffer);
  for (let i = 0; i < pcmFloat.length; i += 1) {
    const s = Math.max(-1, Math.min(1, pcmFloat[i]));
    view.setInt16(i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }

  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
};

export { float32ToPcm16Base64 };

/**
 * Connect to Gemini Live BidiGenerateContent with automatic fallback across models.
 * Returns a session handle `{ model, sendAudioPcm, endAudioStream, close }`.
 */
export const openGeminiLiveSession = async ({
  systemInstruction = "You are FinVoice Live, a concise multilingual personal finance listener. Listen carefully to the user speaking in any of 70+ languages.",
  onInputTranscript,
  onOutputTranscript,
  onError,
  onClose,
  signal,
} = {}) => {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new Error("Gemini API key is missing.");
  }

  const models = getGeminiLiveModels();
  let lastError = null;

  for (const modelName of models) {
    if (signal?.aborted) throw new Error("Voice session aborted.");
    try {
      const handle = await connectSingleModel({
        apiKey,
        modelName,
        systemInstruction,
        onInputTranscript,
        onOutputTranscript,
        onError,
        onClose,
        signal,
      });
      return handle;
    } catch (err) {
      lastError = err;
      console.warn(`Live model ${modelName} failed, trying fallback:`, err?.message || err);
    }
  }

  throw lastError || new Error("Unable to connect to Gemini Live.");
};

const connectSingleModel = ({
  apiKey,
  modelName,
  systemInstruction,
  onInputTranscript,
  onOutputTranscript,
  onError,
  onClose,
  signal,
}) =>
  new Promise((resolve, reject) => {
    let settled = false;
    let closed = false;
    let turnDone = false;
    let turnWaiters = [];
    const flushTurnWaiters = () => {
      turnDone = true;
      const pending = turnWaiters;
      turnWaiters = [];
      pending.forEach((fn) => fn());
    };
    const ws = new WebSocket(`${LIVE_WS_ENDPOINT}?key=${encodeURIComponent(apiKey)}`);

    const finishReject = (err) => {
      if (!settled) {
        settled = true;
        try {
          ws.close();
        } catch {
          // ignore
        }
        reject(err);
      }
    };

    const connectTimer = setTimeout(() => {
      finishReject(new Error(`Timeout connecting to ${modelName}`));
    }, 5500);

    const onAbort = () => {
      clearTimeout(connectTimer);
      closed = true;
