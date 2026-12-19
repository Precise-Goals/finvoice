# FinVoice Product Specification

## What FinVoice Is
FinVoice is a multilingual, voice-first and text-first personal finance workspace built for Indian Rupee (`INR ₹`) tracking, exact cash-flow projection, and milestone goal planning.

## Core Capabilities
- **Push-to-Talk Voice (`gemini-4-live` with `gemini-live-1` & `gemini-3.8-live` fallback)**: Atomic mutex-guarded microphone capture triggered directly by the protruding center orb in the bottom dock across 70+ languages using the browser's native microphone permission dialog.
- **Structured Parsing (`gemini-3.8-flash` + regex INR guard)**: Converts everyday speech or typed commands into structured transactions across 7 unified categories (`food`, `medical`, `education`, `travel`, `shopping`, `utilities`, `others`) plus `income`, `savings`, and general `spending`, handling Indian units (`k`, `lakh`, `crore`) and Devanagari keywords.
- **Grounded Financial Advisor (`/chat`)**: Single-line fixed composer backed by `gemini-3.8-flash` function calling (`getAccountSummary`, `getCategorySpending`, `getGoalsGapAnalysis`, `getCashFlowForecast`) and bidirectional ledger sync.
- **Exact Client-Side Cash-Flow Forecasting**: Isomorphic EWMA + recurring-entry detection engine computing `30/60/90`-day `p10/p50/p90` projections, safe daily spend, runway days, and goal ETAs.
- **Firebase Auth & Atomic Realtime Ledger**: Persistent `browserLocalPersistence` login, RTDB `runTransaction` atomic writes, `localStorage` instant hydration, and password-verified dashboard reset (`reauthenticateWithCredential`).

## Surface Modes
- `/` (`Persuade` + `Operate` hybrid): Non-scrollable dynamic Bento overview grounded in real user data when signed in and clean zero-dummy-data overview when signed out.
- `/logup` (`Operate`): Email/password authentication with blur-first validation.
- `/onboarding` (`Operate`): 3-step baseline setup (profile, starting balance, first goal) starting with empty fields and no dummy defaults.
- `/dashboard` (`Operate`): Live KPIs, interactive history/forecast chart, category mix donut, 7-category tiles, searchable ledger, and password-verified progress reset.
- `/chat` (`Operate`): Decluttered Advisor stream with fixed bottom composer (text + PTT mic + send).
- `/goals` (`Operate`): Editorial long-term goal tracker with live progress bars, inline rename, and named destructive confirmation.
- `/profile` (`Operate`): Live-synced identity preferences and avatar selector.
