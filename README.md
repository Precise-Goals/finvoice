# FinVoice — Multilingual Voice & Text AI Finance

FinVoice is a minimalistic, voice-first personal finance assistant built with React 19, Vite 7, Recharts, Firebase, Gemini 4 Live, and Gemini 3.8 Flash—deployed seamlessly through the existing GitHub + Vercel pipeline (`vercel.json`).

## Architecture

| Layer | Technology | Role |
| --- | --- | --- |
| **Speech Input** | **Gemini 4 Live** (`gemini-4-live`, fallback `gemini-3.8-live` → `gemini-3.8-flash` → Web Speech) | Real-time 70+ language streaming audio (`BidiGenerateContent` on `v1beta`) behind a single atomic mutex state machine & universal bottom scanner orb |
| **Parsing & Advice** | **Gemini 3.8 Flash** + `intentResolver.js` regex | Pure **Speak or Text** structured JSON breakdown across 7 categories, grounded function calling, and deterministic INR unit safeguard (`k`, `lakh`, `crore`, Devanagari) |
| **Data & Auth** | **Firebase** (existing `finvoice-f12cb` project) | Auth → automatic Onboarding check → Realtime Database atomic `runTransaction` ledger & Firestore chat threads |
| **Forecasting** | **Exact Client-Side Engine** (`src/services/forecastEngine.js`) | Pure in-browser EWMA net velocity, recurring inflow/bill detection, p10/p50/p90 confidence bands, safe daily spend, runway days, and goal ETAs |
| **Interface & Hosting** | React 19, Vite 7, Recharts on **Vercel** (`vercel.json`) | Existing GitHub → Vercel CI/CD pipeline preserved untouched |

## Application Pipeline

1. **Non-Scrollable Dynamic Bento Home (`/`)** — Compact `100dvh` 12-column overview with zero wasted whitespace.
2. **Authentication (`/logup`)** — Email/Password Sign in, Create account, or 1-Click Demo (`demo@finvoice.com`).
3. **Automatic Onboarding Gate (`/onboarding`)** — Checks `onboardingCompleted` right after login and runs the 3-step setup (`Profile → Starting Balance → First Goal`) before opening `/dashboard`.
4. **Universal Bottom Voice Scanner** — Protruding center **Speak** orb across every authenticated page opens a popup equalizer card with click-to-talk, auto-pause, live transcript, and integrated text command bar.

## Local Development

```bash
bun install
cp .env.example .env   # set VITE_GEMINI_API_KEY
bun run dev -- --host 0.0.0.0 --port 5173
```

Open `http://localhost:5173` in your browser (required for browser microphone permissions).

## Vercel Environment Variables

Add `VITE_GEMINI_API_KEY` in your Vercel project settings. Existing `vercel.json` and GitHub deployment triggers remain untouched.

## Verification

```bash
bun run lint
bun run build
node scripts/test-forecast.mjs
node scripts/test-gemini-suite.mjs
```

## License

MIT License — see [LICENSE](LICENSE).
