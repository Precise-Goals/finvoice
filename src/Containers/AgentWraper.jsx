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
