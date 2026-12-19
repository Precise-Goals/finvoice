/**
 * Legacy compatibility shim forwarding Sarvam calls to Gemini 3.8 Flash / 4 Live services.
 */
export {
  getGeminiApiKey as getSarvamApiKey,
  transcribeAudioWithGemini as transcribeAudio,
  parseExpenseWithGemini as parseExpenseWithSarvam,
  checkGeminiHealth as checkSarvamHealth,
  callGeminiGenerateContent,
} from "./geminiService.js";
