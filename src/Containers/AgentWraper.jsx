import React, { useEffect, useState } from "react";
import { FiMic, FiType } from "react-icons/fi";
import ReactMarkdown from "react-markdown";
import { useVoiceSession } from "../context/VoiceSessionContext";
import { useFinancialData } from "../context/FinancialDataContext";
import { checkGeminiHealth } from "../services/geminiService";
import { formatINR } from "../services/ragService";
import CategoryIcon from "../Components/ui/CategoryIcon";

const AgentWraper = () => {
  const { totalBalance, openIntakeSheet } = useFinancialData();
  const {
    status,
    isListening,
    isProcessing,
    activeModel,
    voiceLevel,
    recordDuration,
    interimTranscript,
    finalTranscript,
    detectedLang,
    assistantReply,
    lastTransaction,
    errorMessage,
    errorDetail,
    startListening,
    stopListening,
  } = useVoiceSession();

  const [apiState, setApiState] = useState("checking");

  useEffect(() => {
    let alive = true;
    checkGeminiHealth().then((res) => {
      if (alive) setApiState(res.success ? "connected" : "error");
    });
    return () => {
      alive = false;
    };
  }, []);

  return (
    <div className="fv-voice-studio fv-enter">
      <div className="fv-page-head">
        <div>
          <h1 className="fv-page-title">Live Voice</h1>
          <p className="fv-page-sub">
            Single-channel listening powered by Gemini 4 Live across 70+ languages.
          </p>
        </div>
        <button
          type="button"
          className="fv-btn fv-btn--secondary"
          onClick={() => openIntakeSheet("text")}
        >
          <FiType size={16} aria-hidden="true" />
          <span>Type instead</span>
        </button>
      </div>

      <section className="fv-panel fv-vault fv-voice-card" aria-label="Voice session control">
        <div className="fv-fm-label" style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
          <span
            className={`fv-live-dot ${isListening || isProcessing ? "is-busy" : ""}`}
            aria-hidden="true"
          />
          <span>
            {apiState === "connected"
              ? `${activeModel} ready`
              : apiState === "error"
              ? "Offline regex fallback"
              : "Checking API…"}
            {detectedLang ? ` · ${detectedLang}` : ""}
          </span>
        </div>

        <button
          type="button"
          className={`fv-big-mic ${isListening ? "is-listening" : ""}`}
          onPointerDown={(e) => {
            e.preventDefault();
            startListening({ source: "agent" });
          }}
          onPointerUp={stopListening}
          onPointerCancel={stopListening}
          aria-pressed={isListening}
          aria-label={isListening ? "Release to send" : "Hold to speak"}
        >
          <FiMic size={34} aria-hidden="true" />
        </button>

        <div className="fv-meter" style={{ background: "var(--surface-l2)" }} aria-hidden="true">
          <div
            className="fv-meter__fill"
            style={{
              background: "var(--system-blue)",
              transform: `scaleX(${isListening ? Math.max(0.05, voiceLevel / 100) : 0})`,
            }}
          />
        </div>

        <div style={{ fontSize: "14px", color: "var(--ink-secondary)" }}>
          {isListening
            ? `Listening… ${recordDuration.toFixed(1)}s (auto-stops after pause)`
            : isProcessing
            ? "Breaking down with Gemini 3.8 Flash…"
            : `Live balance: ${formatINR(totalBalance)} · Tap mic to speak`}
        </div>
      </section>

      {errorMessage && (
        <div className="fv-alert fv-alert--error" role="alert">
          <p>{errorMessage}</p>
          {errorDetail && (
            <button
              type="button"
              className="fv-link-btn"
              onClick={() => navigator.clipboard?.writeText(errorDetail).catch(() => {})}
            >
              Copy error details
            </button>
          )}
        </div>
      )}

      {(interimTranscript || finalTranscript) && (
        <section className="fv-panel fv-card-pad" aria-label="Transcript">
          <span className="fv-meta-label">
            {isListening ? "Live transcript" : `Captured (${status})`}
          </span>
          <p>{interimTranscript || finalTranscript}</p>
        </section>
      )}

      {lastTransaction && (
        <section className="fv-panel fv-card-pad" aria-label="Logged transaction">
          <span className="fv-meta-label">Logged atomically</span>
          <div className="fv-ledger-row" style={{ borderBottom: "none", paddingBottom: 0 }}>
            <CategoryIcon category={lastTransaction.category || "others"} size={18} />
            <div className="fv-ledger-row__main">
              <div className="fv-ledger-row__title">{lastTransaction.description}</div>
              <div className="fv-ledger-row__meta">
                {lastTransaction.type}
                {lastTransaction.category ? ` · ${lastTransaction.category}` : ""}
              </div>
            </div>
            <span
              className={`fv-amount ${
                lastTransaction.direction === "inflow" ? "is-inflow" : "is-outflow"
              }`}
            >
              {lastTransaction.direction === "inflow" ? "+" : "-"}
              {formatINR(lastTransaction.amount)}
            </span>
          </div>
        </section>
      )}

      {assistantReply && (
        <section className="fv-panel fv-card-pad" aria-label="Gemini response">
          <span className="fv-meta-label">FinVoice response</span>
          <ReactMarkdown>{assistantReply}</ReactMarkdown>
        </section>
      )}
    </div>
  );
};

export default AgentWraper;
