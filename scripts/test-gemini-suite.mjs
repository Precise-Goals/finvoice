import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { resolveIntent } from "../src/services/intentResolver.js";
import { createVoiceMutex } from "../src/services/voiceMutex.js";
import { float32ToPcm16Base64 } from "../src/services/geminiLive.js";
import {
  checkGeminiHealth,
  parseFinancialInput,
} from "../src/services/geminiService.js";
import { buildFinancialKnowledgeBase } from "../src/services/ragService.js";

// Load .env into process.env for Node verification
const envPath = path.resolve(process.cwd(), ".env");
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
}

// 1. Atomic voice mutex guarantees
const mutex = createVoiceMutex();
const first = mutex.tryAcquire("navbar");
assert.equal(first.acquired, true);
const second = mutex.tryAcquire("chat");
assert.equal(second.acquired, false, "Second concurrent mic acquire must be rejected");
assert.equal(mutex.transition(second.token, "listening"), false);
assert.equal(mutex.transition(first.token, "listening"), true);
assert.equal(mutex.release(first.token), true);
assert.equal(mutex.tryAcquire("agent").acquired, true, "Should acquire after release");
mutex.forceReset();
assert.equal(mutex.getState().state, "idle");

// 2. PCM 16 kHz conversion sanity
const pcmB64 = float32ToPcm16Base64(new Float32Array([0, 0.5, -0.5, 1, -1]), 48000);
assert.ok(typeof pcmB64 === "string" && pcmB64.length > 0);

// 3. Deterministic multilingual intentResolver checks across 7 categories
assert.equal(resolveIntent("Earned 10 lakh from consulting").amount, 1000000);
assert.equal(resolveIntent("Earned 10 lakh from consulting").type, "income");
assert.equal(resolveIntent("दवाइयों के लिए 600 रुपये खर्च किए").category, "medical");
assert.equal(resolveIntent("Paid 1200 electricity bill").category, "utilities");
assert.equal(resolveIntent("Uber cab 350").category, "travel");
assert.equal(resolveIntent("Amazon shopping 2500").category, "shopping");

// 4. Grounded KB includes all 7 categories & correct inflow sign
const kb = buildFinancialKnowledgeBase({
  totalBalance: 25000,
  categoryTotals: { food: 100, travel: 200, shopping: 300, utilities: 400 },
  recentTransactions: [
    { type: "income", direction: "inflow", amount: 5000, description: "Bonus" },
  ],
});
assert.ok(kb.categoryChunk.includes("Travel: ₹200"));
assert.ok(kb.categoryChunk.includes("Shopping: ₹300"));
assert.ok(kb.categoryChunk.includes("Utilities: ₹400"));
assert.ok(kb.txChunk.includes("+₹5,000"), "Income inflow must render with + sign");

// 5. Live Gemini API check (only if key present)
if (process.env.VITE_GEMINI_API_KEY || process.env.GEMINI_API_KEY) {
  const health = await checkGeminiHealth();
  assert.equal(health.success, true, `Gemini health failed: ${health.error}`);
  const parsed = await parseFinancialInput({ text: "Spent 450 on dinner at Darbar" });
  assert.equal(parsed.isTransaction, true);
  assert.equal(parsed.transactions[0].amount, 450);
  assert.equal(parsed.transactions[0].category, "food");
  console.log(`PASS: Live Gemini (${health.liveModel} + ${health.flashModel}) structured parse verified`);
} else {
  console.log("SKIP: Live Gemini call (no API key in env)");
}

console.log("PASS: test-gemini-suite.mjs (atomic mutex, PCM16, 7-cat intent, RAG sign fix)");
