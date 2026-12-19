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

