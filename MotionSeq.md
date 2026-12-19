# FinVoice. — 2K Motion Graphics Production Script & Data Flow (`MotionSeq.md`)

> **Master Spec**: `36.0s` (`2,160 frames @ 60 fps`) · **2K QHD 16:9 (`2560 × 1440`)** · H.264 (`crf: 18`, `yuv420p`) + Synthesized Tactile Stereo Soundtrack  
> **Visual Identity**: Grok + Apple Light Editorial Minimalism accented by authentic **Google Gemini & Firebase** engineering branding.

---

## 1. Project Description

### What FinVoice Is
**FinVoice.** is a multilingual, voice-first and text-first personal finance application built for Indian Rupee (`INR ₹`) expense tracking, instant structured breakdown, deterministic cash-flow forecasting, and milestone goal planning. Users hold the protruding center microphone orb in the floating Dynamic Island bottom dock (or press `Ctrl+K` for a 1-step text entry popup), speak naturally in English, Hindi, Marathi, Hinglish, or 70+ languages, and watch live balances, category totals, ledgers, forecasts, and goal ETAs synchronize atomically across every view in under one frame (`<16ms` optimistic UI + Firebase Realtime Database atomic transactions).

### Core Technology Stack (Powered by Google Technologies)

| Layer | Implementation in Codebase | Role in Product |
| --- | --- | --- |
| **Multilingual Speech Input** | **Google Gemini 4 Live** (`gemini-4-live` via `v1beta` `BidiGenerateContent` WebSocket; fallback `gemini-3.8-live` → `gemini-live-1` → `gemini-3.8-flash` multimodal audio) + parallel Web Speech live captions (`src/services/geminiLive.js`, `src/context/VoiceSessionContext.jsx`) | Atomic mutex-guarded (`src/services/voiceMutex.js`) Push-to-Talk capture with `1.35s` automatic silence pause detection (`SAFETY_SILENCE_MS = 1350`) and native browser microphone permission |
| **Structured Breakdown & Grounded Advisor** | **Google Gemini 3.8 Flash** (`gemini-3.8-flash` structured JSON + function calling) + deterministic INR regex engine (`src/services/geminiService.js`, `src/services/ragService.js`, `src/services/intentResolver.js`) | Classifies inflow/outflow/savings across 7 unified categories (`food`, `medical`, `education`, `travel`, `shopping`, `utilities`, `others`), parses Indian units (`k`, `lakh`, `crore`, Devanagari), and grounds `/chat` financial advice via live tool calls |
| **Exact Cash-Flow Forecasting** | Pure client-side isomorphic engine (`src/services/forecastEngine.js`, rendered in `src/Components/LineChart.jsx`) | Detects 25–35 day recurring inflows/bills, computes EWMA daily net velocity, projects `30D / 60D / 90D` `p10 / p50 / p90` quantile cones, safe daily spend, runway days, and live Goal ETAs |
| **Persistence & Security** | **Google Firebase** (`finvoice-f12cb` — `src/firebase.js`, `src/context/FinancialDataContext.jsx`) | Persistent `browserLocalPersistence` Auth, RTDB `runTransaction` atomic ledger commits, instant `localStorage` cache hydration, Firestore chat threads, and password re-authenticated dashboard reset (`reauthenticateWithCredential`) |
| **UI & 60fps Motion Engine** | React 19, Vite 7, Recharts 3, Framer Motion 15 (`LazyMotion` + `domMax`, GPU `transform`/`opacity` only), Vercel CI/CD (`vercel.json`) | Odometer digit-wheel tickers (`AnimatedNumber.jsx`), `layoutId` pill morphing (`Navbar.jsx`, `LogUp.jsx`, `LineChart.jsx`), magnetic spring triggers (`MagneticButton.jsx`), and centered `createPortal` modals |

### Real Attached Project Screenshots & Framing Spec

| Asset File | Native Size | Real On-Screen Data Captured | Studio Phone Bezel Crop Spec |
| --- | --- | --- | --- |
| `home.png` | `391 × 849` | `FinVoice.` TopBar, *"Speak once. Every rupee structured."*, Live balance **`₹4,000`**, `↗ Open vault`, portrait illustration + orbital rings & `#0071E3` curve, Dynamic Island dock (`Home` active) | Clean capture (zero browser bar) → `topCrop: 0%` |
| `dash.jpeg` | `657 × 4160` | Full scrolling Dashboard: `Total balance ₹4,000` (`In ₹7,000 · Saved ₹0`), `Total outflow ₹3,000`, `Entries 2`, `Balance trajectory` (`Projected 30D ₹16,343`, `Safe daily ₹400`, `Net velocity +₹411`, `Runway Stable`), `Category mix` Donut (`Food : ₹3,000`, `100%`), 7 Expense categories, `Search ledger` (`Earned 7000 +₹7,000`, `Monthly mess food expense -₹3,000`) | Crop top `5.2%` (`~216px` Android status + Chrome URL bar hidden) + smooth vertical scroll inside bezel (`FinVoice.` flush at top) |
| `chatbox.jpeg` | `720 × 1600` | `Advisor` (`₹4,000`), spending cap tips (`under ₹150–₹200/day`), student prompt (*"intern for 50k per month for 1 year how can I tackle my goal"*), grounded Gemini 3.8 Flash breakdown (**`BMW 1000RR (Superbike)`**, `Target ₹70,00,000 (70 Lakhs)`, `Remaining Gap ₹70,01,485`), fixed bottom composer | Crop top `13.2%` (`~211px` Android + Chrome bar hidden) & bottom `2.2%` gesture bar so `FinVoice.` sits flush at top |
| `goals.jpeg` | `720 × 1600` | `"You have 1 long-term goals"`, `+ Add goal` pill, **`Bmw 1000rr`** milestone card (`Leisure • Individual • Est. 2073-07-10`, `Current: ₹4,000 / Target: ₹70,00,000`, `0% Funded`), Dynamic Island dock (`Goals` active) | Crop top `13.2%` (`~211px` Android + Chrome bar hidden) & bottom `2.2%` gesture bar so `FinVoice.` sits flush at top |

### Design System, Google Branding & Remotion Motion Tokens

| Token | Value | Motion / Visual Role |
| --- | --- | --- |
| **Cupertino Canvas** | `#F5F5F7` | Full-frame 2K studio background with subtle `#FFFFFF` radial studio light & `1px` architectural grid hairlines |
| **Optical White Surface** | `#FFFFFF` | Continuous `24px` squircle cards, frosted badges, studio phone highlight, data-flow nodes |
| **Grok Stone** | `#EBEBED` | Segmented tracks, user chat bubbles, secondary chrome |
| **Space Black** | `#111113` / `#1D1D1F` | `FinVoice.` wordmark, primary display ink, CTA pills, inverted active Dynamic Island icon, History chart line |
| **Apple Secondary / Meta** | `#6E6E73` / `#86868B` | Subtitles, ledger metadata, axis ticks |
| **Apple / Google System Blue** | `#0071E3` / `#4285F4` | Active listening mic orb pulse, Forecast `p50` line + `p10–p90` confidence cone, Gemini sparkle accent |
| **Google 4-Color Micro Accent** | `#4285F4` · `#EA4335` · `#FBBC05` · `#34A853` | Restrained editorial accent dots/sparkle strictly inside `"Powered by Google Gemini & Firebase"` lockups |
| **Semantic Inflow / Outflow** | `#15803D` (`+₹7,000`) / `#DC2626` (`-₹3,000`) | Income deltas and expense/outflow amounts |
| **Typography** | `SF Pro Display` / `Plus Jakarta Sans` / `Inter` | Tight-tracked display (`-0.04em` at 2K), `tabular-nums` rolling odometer digits, formal sentence-case labels |
| **Remotion Determinism** | `useCurrentFrame()` + `spring()` + clamped `interpolate()` | Zero CSS transitions or `@keyframes`; 100% frame-exact deterministic 60fps rendering |

---

## 2. End-to-End Application & Data Flow

### 2.1 Master Route & Surface Pipeline

```mermaid
flowchart LR
    Home["/ Home (home.png · ₹4,000 Live Balance)"] --> Auth["/logup Firebase Auth (browserLocalPersistence)"]
    Auth --> Gate{"onboardingCompleted?"}
    Gate -- "No" --> Onboard["/onboarding (3-Step Zero-Dummy Setup)"]
    Onboard --> Dash["/dashboard (dash.jpeg · KPIs, Forecast & Ledger)"]
    Gate -- "Yes" --> Dash
    Dash <--> Dock["Floating Dynamic Island Dock (Inverted Active Pill + Center PTT Orb)"]
    Dock <--> Chat["/chat Grounded Gemini 3.8 Flash Advisor (chatbox.jpeg)"]
    Dock <--> Goals["/goals Milestone Tracker & Portal Modal (goals.jpeg)"]
    Dock <--> Profile["/profile Avatar Pencil Badge, Edit Details & Log Out"]
```

### 2.2 Core Data Flow — Atomic Push-to-Talk Voice to Live Ledger

```mermaid
sequenceDiagram
    actor User
    participant Dock as Dynamic Island Mic Orb
    participant Mutex as voiceMutex.js
    participant Live as Google Gemini 4 Live (v1beta WS)
    participant Parser as intentResolver.js + Gemini 3.8 Flash
    participant State as FinancialDataContext (<16ms Optimistic)
    participant RTDB as Google Firebase RTDB (runTransaction)
    participant UI as Dashboard Odometer, Donut & Ledger

    User->>Dock: Pointer down (Hold to speak)
    Dock->>Mutex: tryAcquire("navbar") -> token
    Dock->>User: Native getUserMedia() mic stream
    User->>Live: Speaks ("Earned 7000, paid 3000 monthly mess food")
    Live-->>UI: Live interim caption pill + 24-bar audio level
    Live->>Dock: 1.35s silence auto-pause (SAFETY_SILENCE_MS)
    Dock->>Parser: Transcript (+ multimodal audio fallback)
    Parser-->>State: Structured JSON [{+7000 Income}, {-3000 Food}]
    State-->>UI: <16ms optimistic state + localStorage cache
    UI-->>User: Balance rolls ₹0 -> ₹7,000 -> ₹4,000; Food Donut 100%
    State->>RTDB: Atomic runTransaction(users/{uid})
    RTDB-->>State: Confirmed live snapshot across Dashboard, Chat & Goals
    State->>Mutex: release(token) -> status "idle"
```

### 2.3 Module Data Contracts
1. **Voice & 1-Step Text Intake (`VoiceSessionContext.jsx` + `QuickCommandSheet.jsx`)**:
   - Single active hardware lock via `voiceMutex.js` (`idle → requesting_mic → connecting → listening → processing → responding → idle`).
   - Fast-path local `resolveIntent()` (`<1ms`, `confidence >= 0.9`, Indian units `k / lakh / crore`, English/Hindi/Marathi) + `gemini-3.8-flash` structured JSON fallback.
   - Normalized entries commit optimistically in `<16ms`, followed by Firebase RTDB `runTransaction` on `users/{uid}` (`totalBalance`, `categoryTotals`, `transactions[]`).
2. **Deterministic Cash-Flow Forecasting (`forecastEngine.js` → `LineChart.jsx`)**:
   - Inputs: `totalBalance (₹4,000)`, `transactions[] (+₹7,000, -₹3,000)`, `goals[] (BMW 1000RR ₹70,00,000)`, `horizonDays (30|60|90)`, `dailyAdjustment (-₹2,000..+₹2,000)`.
   - Outputs: 25–35d recurring detector + EWMA daily velocity (`+₹411/day`), `Projected 30D ₹16,343`, `Safe daily ₹400`, `Runway: Stable`, and `p10 / p50 / p90` (`p50 ± 1.2816·σ·√t`) quantile bands rendered as an `#0071E3` shaded cone.
3. **Grounded Gemini 3.8 Flash Advisor (`ragService.js` → `geminiService.js` → `Chat.jsx`)**:
   - Tool calls executed against live `FinancialDataContext`: `getAccountSummary()`, `getCategorySpending(category)`, `getGoalsGapAnalysis()`, `getCashFlowForecast(horizonDays)`.
   - Answers real user questions (e.g., student `₹50k/month` internship vs **`BMW 1000RR ₹70,00,000`** target) with zero hallucination and Firestore thread sync.
4. **Goals, Profile & Security (`Goals.jsx`, `Profile.jsx`, `PasswordResetDialog.jsx`)**:
   - Centered `createPortal` modals (`backdrop-filter: blur(8px)`), instant avatar sync via bottom-right pencil badge (`updateProfileData({ avatar })`), top-right `Edit details`, bottom `Log out`, and Firebase `reauthenticateWithCredential` password-protected dashboard reset.

---

## 3. Master 2K Motion Graphics Scene Script (`36.0s` / `2,160 Frames @ 60 fps`)

### Timeline Overview (`FinVoiceShowcase2K` · `2560 × 1440` · `60 fps`)

| Scene | Timecode | Frames | Asset / Visual Focus | Story Beat & Google Branding |
| --- | --- | --- | --- | --- |
| **01** | `00:00.0 – 00:05.0` | `0 – 300` | `home.png` | Kinetic `FinVoice.` opener + `"Powered by Google Gemini & Firebase"` pill + split editorial hero (`₹4,000` odometer) |
| **02** | `00:05.0 – 00:11.5` | `300 – 690` | Programmatic 2K Vector X-Ray | Hold-to-Speak Mic Orb (`#0071E3` sonic pulse, 24-bar EQ, `1.35s` auto-pause) + animated 4-node **Gemini 4 Live → Gemini 3.8 Flash → Firebase RTDB** data flow |
| **03** | `00:11.5 – 00:18.0` | `690 – 1080` | `dash.jpeg` (cropped + live scroll) | Silky vertical scroll through real Dashboard (`₹4,000`, `Food ₹3,000`, `Earned 7000`, `Monthly mess food`) + synchronized 2K odometer & SVG donut bento cards |
| **04** | `00:18.0 – 00:24.0` | `1080 – 1440` | Programmatic 2K Forecast Stage | `History → Forecast` morph, `30D → 90D` `#0071E3` `p10–p90` confidence cone & live Daily adjustment slider (`₹0 → +₹500/day`) |
| **05** | `00:24.0 – 00:29.5` | `1440 – 1770` | `chatbox.jpeg` (cropped) | Grounded **Gemini 3.8 Flash** Advisor with animated live tool-call cards resolving student `₹50k/mo` internship → `BMW 1000RR (₹70,00,000)` |
| **06** | `00:29.5 – 00:33.0` | `1770 – 1980` | `goals.jpeg` (cropped) | Long-term Goals Vault (`Bmw 1000rr`), centered `createPortal` modal highlight & **Firebase Auth / RTDB / Password Reset** trust strip |
| **07** | `00:33.0 – 00:36.0` | `1980 – 2160` | All 4 cropped screens + End Lockup | 2.5D 4-screen parallax gallery converging into **`FinVoice.`** + **Powered by Google Gemini 4 Live · Gemini 3.8 Flash · Firebase** end card |

### Audio / Sound Design (`public/assets/soundtrack.wav` — Procedural `44.1kHz` Stereo)
- Warm minimalist Apple-keynote ambient harmonic bed (`Fmaj9 → Cmaj9 → G6`, `-22 dBFS`, soft stereo width, zero distortion).
- Frame-exact subtle tactile UI ticks and ascending crystalline chimes aligned with scene transitions (`f0`, `f300`, `f690`, `f1080`, `f1440`, `f1770`, `f1980`) and clean fade-out to silence at `f2160`.

---

## 4. Remotion Timing Manifest (`FinVoiceShowcase2K`)

```json
{
  "compositionId": "FinVoiceShowcase2K",
  "projectName": "FinVoice.",
  "width": 2560,
  "height": 1440,
  "fps": 60,
  "durationInFrames": 2160,
  "durationSeconds": 36,
  "branding": {
    "poweredBy": "Google Gemini & Firebase",
    "models": ["Gemini 4 Live", "Gemini 3.8 Flash"],
    "infrastructure": ["Firebase Auth", "Firebase Realtime Database", "Cloud Firestore"]
  },
  "scenes": [
    { "id": "01-hero", "asset": "home.png", "from": 0, "durationInFrames": 300, "title": "FinVoice. Editorial Reveal" },
    { "id": "02-voice-xray", "asset": "programmatic", "from": 300, "durationInFrames": 390, "title": "Gemini 4 Live PTT & Data Flow X-Ray" },
    { "id": "03-dashboard-scroll", "asset": "dash.jpeg", "from": 690, "durationInFrames": 390, "title": "Live Dashboard Scroll & Odometer Sync" },
    { "id": "04-forecast-cone", "asset": "programmatic", "from": 1080, "durationInFrames": 360, "title": "Interactive 90D Cash-Flow Forecast" },
    { "id": "05-grounded-advisor", "asset": "chatbox.jpeg", "from": 1440, "durationInFrames": 330, "title": "Grounded Gemini 3.8 Flash Advisor" },
    { "id": "06-goals-security", "asset": "goals.jpeg", "from": 1770, "durationInFrames": 210, "title": "Goals Vault & Firebase Security" },
    { "id": "07-gallery-endcard", "asset": "all", "from": 1980, "durationInFrames": 180, "title": "Multi-Screen Gallery & Google Gemini Lockup" }
  ]
}
```
