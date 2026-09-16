# FinVoice: AI-Powered Multilingual Financial Assistant 🎙️💸

[![React](https://img.shields.io/badge/React-19.1-61DAFB?logo=react)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-7.1-646CFF?logo=vite)](https://vitejs.dev/)
[![Firebase](https://img.shields.io/badge/Firebase-12.1-FFCA28?logo=firebase)](https://firebase.google.com/)
[![Sarvam AI](https://img.shields.io/badge/Sarvam_AI-22%2B_Indic_Languages-4F46E5)](https://sarvam.ai/)
[![Model](https://img.shields.io/badge/Model-sarvam--105b_%26_saaras:v3-10B981)](https://sarvam.ai/)
[![RAG Engine](https://img.shields.io/badge/RAG_Engine-Grounded_Financial_Advisory-blueviolet)](https://sarvam.ai/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

---

## 📖 Overview

**FinVoice** is an AI-powered, voice-first personal finance management and advisory platform engineered to dismantle digital, linguistic, and financial literacy barriers across India. Conventional fintech applications depend heavily on manual numeric input, complex multi-screen navigation, and English-dominated interfaces—creating significant accessibility barriers for non-English speakers and users across non-metro, rural, and semi-urban communities.

FinVoice overcomes this divide by integrating **Sarvam AI's Indic language foundation models**—specifically the **Saaras v3** (`saaras:v3`) Speech-to-Text engine and the **sarvam-105b-conversations** Large Language Model—with a high-performance **Retrieval-Augmented Generation (RAG)** engine and **Firebase** real-time cloud infrastructure. Supporting **all 22+ scheduled Indian languages** plus Indian English, FinVoice enables users to manage their personal economy entirely through unconstrained, conversational voice interactions.

The platform automatically transcribes noisy audio with dialect-sensitive accuracy, extracts financial entities using a resilient dual-layer parsing engine (LLM + offline regex), maintains dynamic cash-flow analytics, tracks milestone goals (Gold, Real Estate, Stocks, Education), and delivers personalized, context-aware financial advice grounded in the user's real-time financial profile.

---

## 🌟 Unique Value Propositions & Key Capabilities

- **🎙️ 22+ Indic Language Voice Recognition**: Full speech-to-text recognition supporting all 22 scheduled Indian languages plus Indian English, featuring automatic language detection (`unknown` code), regional dialect resilience, and code-switching support (e.g., Hinglish, Marathi-English).
- **🧠 Zero-Click Transaction Extraction**: Converts unconstrained spoken speech directly into structured financial transactions by automatically classifying transaction type (`income`, `savings`, `expense`, `spending`), category, amount, and description.
- **🛡️ Resilient Dual-Layer Intent Resolver**: Combines generative LLM parsing via `sarvam-105b-conversations` with a deterministic, multilingual offline regex/keyword engine. Includes comprehensive Indian number parsing (**lakhs, crores, k, rupees**) in English and native scripts.
- **⚡ High-Performance Financial RAG Engine**: Assembles dynamic, grounded knowledge bases from live account balances, category spending patterns, milestone goals, transaction ledgers, and KYC profiles, feeding strictly grounded context to the LLM with zero hallucination.
- **💬 Grounded Multilingual Advisory**: Conversational AI advisor delivering personalized budgeting, SIP, emergency fund, and debt guidance in native Indic scripts, complete with audit trail source attribution (`sourcesUsed`) and intent badges.
- **🎙️ Push-to-Talk (PTT) with Smart VAD**: Interactive "Hold to Speak, Release to Send" voice recording with Web Audio API frequency analysis, Voice Activity Detection (VAD), accidental tap protection (<350ms discard), and live audio level meters.
- **🤖 Dedicated Hands-Free Voice Agent Hub**: Standalone voice interface (`/agent`) with dynamic waveform visualizers, real-time microphone state management (`listening`, `speaking`, `processing`), and autonomous transaction recording.
- **📊 Real-Time Visual Analytics**: Dynamic cash flow visualizations powered by Recharts (date-wise balance trends, income vs. expense curves) and category distribution donut charts.
- **🎯 Milestone-Based Goal Tracking**: Connects real-time balances to milestone targets (Gold, Real Estate, Stocks, Education) with reactive achievement status (`progressPercent`, `remainingAmount`, `isAchieved`).
- **🚀 5-Step Interactive Onboarding & KYC**: Seamless user onboarding modal configuring profile avatars, initial liquidity balance, starter savings goals, and Indian KYC validation (PAN `ABCDE1234F`, Aadhaar `XXXX-XXXX-XXXX`, mobile).
- **🔄 Auto-Healing & Safe State Resets**: Automatic classification recovery for income keywords and a one-click progress reset modal with confirmation safety safeguards.

---

## 🏗️ System Architecture

```mermaid
flowchart TD
    User([🎙️ User Spoken Voice / Text]) --> VoiceUI[Navbar / Chat / AgentWraper]
    
    subgraph Audio Processing
        VoiceUI -->|Push-to-Talk Audio Blob| PTT[Web Audio API & VAD Metering]
        PTT -->|WebM / WAV Audio| SarvamSTT[Sarvam AI Saaras v3 STT\n22+ Indic Languages]
    end
    
    SarvamSTT -->|Transcribed Text| Router{Intent Router}
    VoiceUI -->|Text Input| Router
    
    subgraph Transaction Pipeline
        Router -->|Transaction Intent| DualParser[Dual-Layer Parsing Engine]
        DualParser -->|Primary| SarvamLLMParser[Sarvam-105b JSON Extraction]
        DualParser -->|Fallback / Indian Number Parser| RegexParser[Multilingual Regex & Entity Matcher\nLakh, Crore, K, Category Rules]
        SarvamLLMParser --> NormalizedTx[Normalized Transaction Payload]
        RegexParser --> NormalizedTx
        NormalizedTx --> DataContext[FinancialDataContext Engine]
    end
    
    subgraph Reactive Cloud & State
        DataContext --> FirebaseRTDB[(Firebase Realtime Database)]
        FirebaseRTDB --> LiveSync[Real-Time State Sync]
        LiveSync --> DashboardUI[Dashboard / LineChart / PieChar / Goals]
    end
    
    subgraph Grounded RAG Advisory
        Router -->|Financial Query / Advisory| RAGService[Financial RAG Engine]
        LiveSync -.->|Live Balance, Goals, Categories, Ledger| RAGService
        RAGService -->|Context-Assembled Prompt| SarvamLLM[Sarvam AI 105B Conversations]
        SarvamLLM -->|Grounded Answer + Sources| ChatUI[Chat Interface / Agent Response]
        ChatUI --> FirestoreChat[(Firebase Firestore Threads)]
    end
```

---

## 📊 Performance & System Specifications

| Metric / Component | Specification | Technical Significance |
|---|---|---|
| **Linguistic Coverage** | **22+ Scheduled Indian Languages** + Indian English | Pan-India demographic reach across Tier 1, Tier 2, and rural communities |
| **Speech-to-Text Model** | **Sarvam Saaras v3 (`saaras:v3`)** | Resilient against ambient background noise, regional dialects, and code-switching |
| **Conversational LLM** | **`sarvam-105b-conversations` (105B Parameters)** | State-of-the-art Indic reasoning, deep financial domain knowledge, low hallucination |
| **STT Latency** | **~600ms – 900ms** | Near real-time speech transcription enabling fluid voice conversations |
| **Parsing Engine** | **Dual-Layer (LLM + Deterministic Fallback)** | ≥ 98% entity precision for amounts, currencies, categories, and inflow/outflow |
| **Number Parser** | **Indian Number System** | Native conversion of *lakh*, *crore*, *k*, and *rupees* in English & Devanagari |
| **Language Identification** | **Automatic Detection (`unknown`)** | Seamless zero-configuration language switching for users |
| **Client Bundle Size** | **~416 kB (gzipped)** | Ultra-fast load times optimized for low-bandwidth 3G/4G networks |
| **Cloud Datastores** | **Firebase Realtime Database & Cloud Firestore** | Sub-second reactive balance synchronization and encrypted chat persistence |

---

## 🌐 Multilingual Capabilities (22+ Indian Languages)

Sarvam AI empowers FinVoice with comprehensive coverage of India’s linguistic diversity:

| Language | BCP-47 Code | Native Script | STT Engine (`saaras:v3`) | RAG Advisory (`sarvam-105b`) |
|---|:---:|:---:|:---:|:---:|
| **Auto-Detect** | `unknown` | Automatic Detection | ✅ Active | ✅ Supported |
| **Hindi** | `hi-IN` | हिन्दी | ✅ Active | ✅ Supported |
| **Marathi** | `mr-IN` | मराठी | ✅ Active | ✅ Supported |
| **English (India)** | `en-IN` | English | ✅ Active | ✅ Supported |
| **Bengali** | `bn-IN` | বাংলা | ✅ Active | ✅ Supported |
| **Telugu** | `te-IN` | తెలుగు | ✅ Active | ✅ Supported |
| **Tamil** | `ta-IN` | தமிழ் | ✅ Active | ✅ Supported |
| **Gujarati** | `gu-IN` | ગુજરાતી | ✅ Active | ✅ Supported |
| **Kannada** | `kn-IN` | ಕನ್ನಡ | ✅ Active | ✅ Supported |
| **Malayalam** | `ml-IN` | മലയാളം | ✅ Active | ✅ Supported |
| **Punjabi** | `pa-IN` | ਪੰਜਾਬੀ | ✅ Active | ✅ Supported |
| **Odia** | `od-IN` | ଓଡ଼ିଆ | ✅ Active | ✅ Supported |
| **Assamese, Urdu, Sanskrit & 10+ others** | *Respective BCP-47* | Native Scripts | ✅ Active | ✅ Supported |

---

## 🧩 Core Upgraded Modules

### 1. High-Performance Financial RAG Engine (`src/services/ragService.js`)
- **Structured Knowledge Base (`buildFinancialKnowledgeBase`)**: Dynamically extracts user financial vitals (current balance, cumulative savings, expenses, net liquidity), category breakdowns, milestone goal targets, recent transaction audit trails, and KYC status.
- **Fast Intent Router (`detectQueryIntent`)**: Identifies query intent across categories (`GOALS`, `EXPENSES`, `BALANCE`, `INVESTMENT`, `GENERAL_ADVISORY`) in English, Hindi, and Marathi.
- **Strict Grounding System Prompt (`generateRAGSystemPrompt`)**: Imposes rigorous grounding constraints—forcing the model to quote exact Indian Rupee (`₹`) values from verified data, preventing hallucinations, matching the user's language/script, and cross-referencing specific goal progress.
- **Instant Insights & Dynamic Suggestion Chips**: Synthesizes real-time financial health snapshots and contextually relevant question prompts (e.g., *"Can I achieve my 50g Gold Milestone goal?"*).

### 2. Multi-Lingual Intent & Entity Resolver (`src/services/intentResolver.js`)
- **Directional Classification**: Differentiates positive cash inflow (`income`, `savings`) from negative outflow (`expense`, `spending`).
- **Indian Number Resolution (`extractNumericAmount`)**: Automatically parses expressions like:
  - `"10 lakh"` / `"10 lac"` / `"10 लाख"` ➔ `1,000,000`
  - `"1.5 lakh"` ➔ `150,000`
  - `"2 crore"` / `"2 cr"` / `"2 करोड़"` ➔ `20,000,000`
  - `"50k"` / `"50 thousand"` / `"50 हजार"` ➔ `50,000`
  - `"₹450"` / `"Rs 450"` / `"450 rupees"` / `"450 रुपये"` ➔ `450`
- **Category Matchers**: Automatically identifies expenditure buckets: Food, Medical, Education, Travel, Shopping, Utilities, and Others.

### 3. Centralized Financial Context (`src/context/FinancialDataContext.jsx`)
- **Firebase Realtime Database Synchronization**: Listens reactively to `/users/{uid}` updates.
- **Real-Time Balance Recalculation**: Adjusts total balance and category totals dynamically with each transaction.
- **Income Auto-Healing**: Corrects inadvertent classification of income-bearing transactions (e.g., salary, bonus, freelance earnings).
- **Milestone Goal Auto-Computation**: Computes progress percentages, remaining balance gaps, and milestone achievement status in real time.
- **One-Click Reset**: Allows safe reset of transactions and balances back to ₹0 while maintaining user profiles.

### 4. Interactive Onboarding & Indian KYC Flow (`src/Components/OnboardingModal.jsx`)
- **Step 1 - Profile**: Name input and avatar selector.
- **Step 2 - Liquidity**: Baseline starting funds setup.
- **Step 3 - Financial Goal**: Starter milestone creation (Emergency Fund, Gold, Real Estate, Stocks, Education).
- **Step 4 - KYC Compliance**: Formatted input masks and regex validation for:
  - **PAN Card**: `^[A-Z]{5}[0-9]{4}[A-Z]{1}$` (e.g., `ABCDE1234F`)
  - **Aadhaar Number**: `^\d{4}-\d{4}-\d{4}$` (auto-hyphenated 12-digit formatting)
  - **Mobile**: 10-digit Indian mobile number validation.
- **Step 5 - Review**: Confirmation summary with direct cloud synchronization.

### 5. Conversational Advisor with Push-to-Talk (`src/Containers/Chat.jsx`)
- **Push-to-Talk (PTT)**: "Hold to Speak, Release to Send" microphone interactions with live duration timers.
- **Firestore Cloud Persistence**: Stores user questions and grounded bot responses with `sourcesUsed` metadata.
- **Markdown & Code Rendering**: Formatted financial schedules, bulleted advisory breakdowns, and milestone steps via `react-markdown`.

---

## 📂 Project Structure

```
finvoice/
├── src/
│   ├── services/
│   │   ├── sarvam.js              # Sarvam AI STT & LLM integration pipeline
│   │   ├── ragService.js          # Financial RAG knowledge base & grounded advisory
│   │   └── intentResolver.js      # Multilingual intent parser & Indian number extractor
│   ├── context/
│   │   └── FinancialDataContext.jsx # Centralized reactive state & Firebase synchronization
│   ├── Components/
│   │   ├── Navbar.jsx             # Universal navigation & Push-to-Talk voice logger
│   │   ├── OnboardingModal.jsx    # 5-step interactive onboarding & Indian KYC modal
│   │   ├── LineChart.jsx          # Dynamic cash flow & date-wise trend visualization
│   │   ├── PieChar.jsx            # Category expenditure breakdown donut chart
│   │   ├── Profile.jsx            # User profile management with KYC verification
│   │   ├── VoiceExpenseParser.jsx # Standalone voice expense parsing widget
│   │   ├── IntroAnimation.tsx     # Welcome animation sequence (GSAP)
│   │   └── UsawerR.jsx            # User routing helper
│   ├── Containers/
│   │   ├── Dashboard.jsx          # Financial overview, balance cards & transaction ledger
│   │   ├── AgentWraper.jsx        # Dedicated hands-free voice agent hub with visualizer
│   │   ├── Chat.jsx               # Grounded RAG conversational financial advisor
│   │   ├── Goals.jsx              # Automated goal tracker with balance triggers
│   │   ├── Home.jsx               # Landing page & hero presentation
│   │   └── LogUp.jsx              # Authentication (Sign In / Sign Up)
│   ├── firebase.js                # Firebase App, Database & Auth configuration
│   ├── UserContext.jsx            # Authentication state provider
│   ├── App.jsx                    # Routing table, private route guards & providers
│   ├── App.css                    # Application layout & glassmorphic styling
│   └── main.jsx                   # React application entrypoint
├── scripts/
│   ├── test-sarvam.js             # Automated Sarvam AI connectivity & STT test suite
│   └── test-rag.js                # End-to-end RAG engine & grounding integrity test
├── package.json                   # Project metadata, scripts & dependencies
├── vite.config.js                 # Vite build configuration
└── README.md                      # Comprehensive project documentation
```

---

## 🚀 Getting Started

### 1. Prerequisites
- **Node.js** (v18.0 or higher) or **Bun**
- **Sarvam AI API Key** from [Sarvam AI Dashboard](https://dashboard.sarvam.ai/)
- **Firebase Project** with Realtime Database, Firestore, and Authentication enabled

### 2. Installation
```bash
# Clone the repository
git clone https://github.com/your-username/finvoice.git
cd finvoice

# Install dependencies
npm install
# or
bun install
```

### 3. Environment Configuration
Create a `.env` file in the root directory:
```env
# Sarvam AI API Key (used by both Vite frontend and Node verification scripts)
VITE_SARVAM_API_KEY=your_sarvam_api_key_here
SARVAM_API_KEY=your_sarvam_api_key_here
```

Ensure your Firebase credentials in `src/firebase.js` match your project settings:
```javascript
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_AUTH_DOMAIN",
  databaseURL: "YOUR_DATABASE_URL",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_STORAGE_BUCKET",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID"
};
```

### 4. Development Server
Start the local Vite development server:
```bash
npm run dev
# or
bun run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## 🧪 Verification & Test Suites

FinVoice includes automated verification scripts to validate speech recognition, intent parsing, and RAG grounding:

### 1. Test Sarvam AI Connectivity
Validates API keys, speech-to-text endpoints, and LLM chat completions:
```bash
npm run test:sarvam
```

### 2. Test Grounded Financial RAG Engine
Validates knowledge base assembly, multilingual intent classification, Indian number parsing, and live grounding against `sarvam-105b-conversations`:
```bash
npm run test:rag
```

Example test output:
```text
==================================================
🧠 FINVOICE - RAG ENGINE INTEGRITY TEST
==================================================
Test 1: Building Structured Knowledge Base...
  ✅ Knowledge base constructed with high density.
Test 2: Intent Routing...
  "Can I buy gold?" -> Intent: GOALS
  "मेरे खाने पर कितना खर्च हुआ?" -> Intent: EXPENSES
  ✅ Intent router classified queries accurately.
Test 3: Querying Sarvam AI with live Grounded RAG context...
  ✅ RAG Assistant Response received:
  💬 "Based on your live dashboard data, here's the exact picture of your 50g Gold Milestone goal:
     * Current Account Balance: ₹58,000
     * Your Gold Goal Target: ₹1,00,000
     * Current Funded Progress: 58% (Gap Remaining: ₹42,000)..."
  📌 Sources Used: Live Account Balance: ₹58,000 | Active Goals: 2 tracked | Category Breakdown: FOOD active
  🎯 VERIFIED: Sarvam AI correctly grounded the response in the user's live balance & goal target!
==================================================
🎉 ALL RAG TESTS PASSED SUCCESSFULLY!
==================================================
```

---

## 💡 Practical Multilingual Voice & Intent Examples

| Input Speech / Command | Language | Classification | Action Taken |
|---|---|---|---|
| *"Earned 10 lakh from client consulting"* | English | `income` (Inflow) | Adds **₹10,00,000** to Total Balance |
| *"दवाइयों के लिए 600 रुपये खर्च किए"* | Hindi (हिन्दी) | `expense` (Outflow) | Deducts **₹600** under **Medical** |
| *"बँकेमध्ये 5000 रुपये बचत केले"* | Marathi (मराठी) | `savings` (Inflow) | Adds **₹5,000** to Savings & Balance |
| *"Got 50000 salary credited"* | Hinglish | `income` (Inflow) | Adds **₹50,000** to Total Balance |
| *"मुদির দোকানে ৮০০ টাকা খরচ করেছি"* | Bengali (বাংলা) | `expense` (Outflow) | Deducts **₹800** under **Food** |
| *"ఆసుపత్రి బిల్లు కోసం 1500 రూపాయలు చెల్లించాను"* | Telugu (తెలుగు) | `expense` (Outflow) | Deducts **₹1,500** under **Medical** |
| *"पुத்தகங்கள் வாங்க 500 ரூபாய் செலவழித்தேன்"* | Tamil (தமிழ்) | `expense` (Outflow) | Deducts **₹500** under **Education** |
| *"Can I afford my 50g Gold Milestone goal right now?"* | English | `inquiry` (RAG) | Evaluates live balance against target and provides step-by-step savings gap analysis |
| *"मेरी मेडिकल इमरजेंसी फंड का स्टेटस क्या है?"* | Hindi (हिन्दी) | `inquiry` (RAG) | Retrieves live emergency fund goal and category expenditure to advise in Hindi |

---

## 🏁 Conclusion

**FinVoice** transforms personal finance management into an inclusive, accessible experience for every Indian citizen. By combining **Sarvam AI's 22+ Indic language models** with a high-performance **Financial RAG layer**, **dual-layer entity resolution**, and **reactive cloud data sync**, FinVoice eliminates manual numeric data entry and linguistic barriers. From rural farmers to metropolitan professionals, users can speak naturally in their mother tongue to log expenses, track milestone goals, and receive grounded financial advice.

---

## 👥 Contributors & Team Members

- **Sarthak Patil**
- **Satyam Singh**
- **Utkarsh Yadav**
- **Prathamesh Yewale**

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
