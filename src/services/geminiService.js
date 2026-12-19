/**
 * FinVoice Gemini 3.8 Flash Service
 * Multimodal receipt/UPI image scan, PDF/CSV statement extraction,
 * audio note parsing, and structured JSON output guarded by intentResolver.
 */
import { resolveIntent } from "./intentResolver.js";

const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta";

export const EXPENSE_CATEGORY_ENUM = [
  "food",
  "medical",
  "education",
  "travel",
  "shopping",
  "utilities",
  "others",
];

export const getGeminiApiKey = () => {
  if (typeof import.meta !== "undefined" && import.meta.env) {
    const key = import.meta.env.VITE_GEMINI_API_KEY;
    if (key) return key;
  }
  const nodeEnv = globalThis.process?.env;
  if (nodeEnv) {
    return nodeEnv.VITE_GEMINI_API_KEY || nodeEnv.GEMINI_API_KEY || "";
  }
  return "";
};

export const getGeminiFlashModel = () => {
  if (typeof import.meta !== "undefined" && import.meta.env?.VITE_GEMINI_FLASH_MODEL) {
    return import.meta.env.VITE_GEMINI_FLASH_MODEL;
  }
  return globalThis.process?.env?.VITE_GEMINI_FLASH_MODEL || "gemini-3.8-flash";
};

export const getGeminiLiveModels = () => {
  const primary =
    (typeof import.meta !== "undefined" && import.meta.env?.VITE_GEMINI_LIVE_MODEL) ||
    globalThis.process?.env?.VITE_GEMINI_LIVE_MODEL ||
    "gemini-4-live";
  const fallback =
    (typeof import.meta !== "undefined" && import.meta.env?.VITE_GEMINI_LIVE_FALLBACK) ||
    globalThis.process?.env?.VITE_GEMINI_LIVE_FALLBACK ||
    "gemini-3.8-live";
  return [...new Set([primary, fallback, "gemini-live-1"].filter(Boolean))];
};

export const blobToBase64 = (blob) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = String(reader.result || "");
      const idx = result.indexOf(",");
      resolve(idx >= 0 ? result.slice(idx + 1) : result);
    };
    reader.onerror = () => reject(new Error("Could not read file contents."));
    reader.readAsDataURL(blob);
  });

const STRUCTURED_PARSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    isTransaction: { type: "BOOLEAN" },
    summary: { type: "STRING" },
    transcript: { type: "STRING" },
    detectedLanguage: { type: "STRING" },
    transactions: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          type: { type: "STRING", enum: ["income", "savings", "expense", "spending"] },
          direction: { type: "STRING", enum: ["inflow", "outflow"] },
          category: { type: "STRING", enum: EXPENSE_CATEGORY_ENUM },
          amount: { type: "NUMBER" },
          merchant: { type: "STRING" },
          date: { type: "STRING" },
          description: { type: "STRING" },
          confidence: { type: "NUMBER" },
        },
        required: ["type", "direction", "amount", "description"],
      },
    },
  },
  required: ["isTransaction", "summary", "transactions"],
};

const PARSE_SYSTEM_PROMPT = `You are FinVoice, a multilingual Indian & global personal finance extractor.
Analyze the provided text, audio note, receipt/UPI screenshot, or bank statement PDF/CSV.
Extract all real financial transactions accurately in Indian Rupees (INR).

Rules:
1. "type" & "direction":
   - "income" / "inflow": salary, earned, credited, refund, cashback, freelance, bonus, profit, कमाए, पगार, जमा हुए.
   - "savings" / "inflow": saved, deposited, FD, RD, SIP, mutual fund, invested, बचत, निवेश, गुंतवणूक.
   - "expense" / "outflow": categorized spend (food, medical, education, travel, shopping, utilities).
   - "spending" / "outflow": general spend without a clear category.
2. "category" (required for expense, pick closest):
   food | medical | education | travel | shopping | utilities | others.
3. Convert Indian numbering units strictly: "1 lakh" = 100000, "10 lakh" = 1000000, "1 crore" = 10000000, "50k" = 50000.
4. For audio, transcribe faithfully in "transcript" and set "detectedLanguage".
5. For receipts/UPI images, extract the final paid total (not subtotal or tax rows separately unless itemized bills make sense).
6. For non-transaction questions (e.g. "How much did I spend on food?"), return isTransaction: false and transactions: [].
7. Always respond strictly conforming to the JSON schema.`;

export const callGeminiGenerateContent = async ({
  model = getGeminiFlashModel(),
  contents,
  systemInstruction,
  generationConfig,
  tools,
  timeoutMs = 25000,
}) => {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new Error(
      "Gemini API key is missing. Add VITE_GEMINI_API_KEY to your .env file."
    );
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const body = { contents };
  if (systemInstruction) {
    body.systemInstruction =
      typeof systemInstruction === "string"
        ? { parts: [{ text: systemInstruction }] }
        : systemInstruction;
  }
  if (generationConfig) body.generationConfig = generationConfig;
  if (tools) body.tools = tools;

  const url = `${GEMINI_API_BASE}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  try {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
          signal: controller.signal,
        });

        if ((res.status === 429 || res.status === 503) && attempt === 0) {
          await new Promise((r) => setTimeout(r, 450));
          continue;
        }

        if (!res.ok) {
          const errJson = await res.json().catch(() => ({}));
          const msg =
            errJson?.error?.message ||
            `Gemini API request failed (HTTP ${res.status})`;
          throw new Error(msg);
        }

        return await res.json();
      } catch (err) {
        const isTransient =
          attempt === 0 &&
          err?.name !== "AbortError" &&
          /fetch|network|timeout/i.test(String(err?.message || ""));
        if (isTransient) {
          await new Promise((r) => setTimeout(r, 450));
          continue;
        }
        throw err;
      }
    }
  } finally {
    clearTimeout(timer);
  }
};

const applyRegexGuard = (tx, rawText) => {
  const local = resolveIntent(rawText || tx?.description || "");
  let type = tx.type || "expense";
  let direction =
    tx.direction || (type === "income" || type === "savings" ? "inflow" : "outflow");
  let amount = Math.abs(Number(tx.amount || 0));

  if (local.intent === "income") {
    type = "income";
    direction = "inflow";
  } else if (local.intent === "savings") {
    type = "savings";
    direction = "inflow";
  }

  if (local.amount && local.amount > amount && local.amount >= 1000) {
    amount = local.amount;
  }

  const rawCat = String(tx.category || local.category || "others").toLowerCase();
  const category =
    type === "income" || type === "savings"
      ? null
      : EXPENSE_CATEGORY_ENUM.includes(rawCat)
      ? rawCat
      : "others";

  return {
    type,
    direction,
    category,
    amount: Math.round(amount * 100) / 100,
    merchant: tx.merchant || "",
    date: tx.date || new Date().toISOString().slice(0, 10),
    description: tx.description || rawText || "Transaction",
    confidence: Number(tx.confidence || 0.95),
  };
};

/**
 * Multimodal financial parser: supports text, image receipts/UPI screenshots,
 * PDF/CSV statements, and audio recordings via Gemini 3.8 Flash.
 */
export const parseFinancialInput = async ({
  text = "",
  mediaPart = null, // { data: base64, mimeType }
  fileName = "",
  source = "voice",
} = {}) => {
  const hasText = Boolean(text && text.trim());
  const hasMedia = Boolean(mediaPart?.data && mediaPart?.mimeType);
  if (!hasText && !hasMedia) {
    return { isTransaction: false, summary: "", transcript: "", detectedLanguage: "en", transactions: [] };
  }

  const parts = [];
  if (hasMedia) {
    parts.push({
      inlineData: {
        mimeType: mediaPart.mimeType,
        data: mediaPart.data,
      },
    });
  }

  const instructionLine = hasText
    ? text.trim()
    : `Extract all financial transactions from this uploaded file${fileName ? ` (${fileName})` : ""}.`;
  parts.push({ text: instructionLine });

  try {
    const response = await callGeminiGenerateContent({
      model: getGeminiFlashModel(),
      systemInstruction: PARSE_SYSTEM_PROMPT,
      contents: [{ role: "user", parts }],
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: STRUCTURED_PARSE_SCHEMA,
      },
    });

    const responseParts = response?.candidates?.[0]?.content?.parts || [];
    const rawText = responseParts
      .map((p) => p.text || "")
      .join("")
      .trim()
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "");
    const parsed = JSON.parse(rawText || "{}");
    const joinedAudioTranscript = responseParts
      .map((p) => p.audioTranscription?.text || "")
      .filter(Boolean)
      .join(" ")
      .trim();
    const resolvedTranscript =
      parsed.transcript || joinedAudioTranscript || (hasText ? text.trim() : "");
    const guardSourceText = hasText ? text.trim() : resolvedTranscript;
    const isSingleTextParse = !hasMedia || mediaPart?.mimeType?.startsWith("audio/");

    const transactions = Array.isArray(parsed.transactions)
      ? parsed.transactions
          .filter((t) => Number(t?.amount) > 0)
          .map((t) => ({
            ...(isSingleTextParse && parsed.transactions.length === 1
              ? applyRegexGuard(t, guardSourceText)
              : {
                  ...t,
                  amount: Math.abs(Number(t.amount || 0)),
                  category:
                    t.type === "income" || t.type === "savings"
                      ? null
                      : EXPENSE_CATEGORY_ENUM.includes(String(t.category || "").toLowerCase())
                      ? String(t.category).toLowerCase()
                      : "others",
                }),
            source,
          }))
      : [];

    return {
      isTransaction: Boolean(parsed.isTransaction && transactions.length > 0),
      summary: parsed.summary || "",
      transcript: resolvedTranscript,
      detectedLanguage: parsed.detectedLanguage || "auto",
      transactions,
    };
  } catch (err) {
    console.warn("Gemini structured parse fallback to regex:", err);
    if (hasText) {
      const local = resolveIntent(text.trim());
      if (local.isTransaction && local.amount > 0) {
        return {
          isTransaction: true,
          summary: `Offline fallback: ${local.type} of ₹${local.amount}`,
          transcript: text.trim(),
          detectedLanguage: "auto",
          transactions: [
            {
              type: local.type,
              direction: local.direction,
              category: local.category,
              amount: local.amount,
              merchant: "",
              date: new Date().toISOString().slice(0, 10),
              description: local.description || text.trim(),
              confidence: local.confidence || 0.85,
              source: `${source}-offline`,
            },
          ],
        };
      }
    }
    throw err;
  }
};

/**
 * Convenience single-transaction parser matching legacy signature.
 */
export const parseExpenseWithGemini = async (text) => {
  const result = await parseFinancialInput({ text, source: "voice" });
  return result.isTransaction && result.transactions.length
    ? result.transactions[0]
    : null;
};

/**
 * Transcribe an audio Blob using Gemini 3.8 Flash multimodal audio understanding
 * (used as reliable fallback when Live WebSocket disconnects or returns empty speech).
 */
export const transcribeAudioWithGemini = async (audioBlob) => {
  const base64 = await blobToBase64(audioBlob);
  const mimeType = audioBlob.type || "audio/webm";
  const result = await parseFinancialInput({
    text: "Transcribe this spoken audio accurately in its original language, and extract any financial transaction if present.",
    mediaPart: { data: base64, mimeType },
    source: "voice-fallback",
  });
  return {
    transcript: (result.transcript || "").trim(),
    language_code: result.detectedLanguage || "auto",
    parsed: result,
  };
};

/**
 * Lightweight health check confirming live API access for gemini-4-live and gemini-3.8-flash.
 */
export const checkGeminiHealth = async () => {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    return { success: false, error: "VITE_GEMINI_API_KEY is not configured." };
  }
  const [liveModel] = getGeminiLiveModels();
  const flashModel = getGeminiFlashModel();
  try {
    const res = await fetch(
      `${GEMINI_API_BASE}/models/${encodeURIComponent(liveModel)}?key=${encodeURIComponent(apiKey)}`
    );
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return {
      success: true,
      liveModel,
      flashModel,
    };
  } catch (err) {
    return {
      success: false,
      liveModel,
      flashModel,
      error: err.message,
    };
  }
};
