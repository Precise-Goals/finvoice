import React, {
  createContext,
  useContext,
  useState,
  useRef,
  useCallback,
  useEffect,
} from "react";
import { openGeminiLiveSession } from "../services/geminiLive";
import {
  parseFinancialInput,
  transcribeAudioWithGemini,
} from "../services/geminiService";
import { askFinVoiceAssistant, formatINR } from "../services/ragService";
import { resolveIntent } from "../services/intentResolver";
import { useFinancialData } from "./FinancialDataContext";
import { createVoiceMutex } from "../services/voiceMutex";

const VoiceSessionContext = createContext(null);

const SPEECH_RMS_THRESHOLD = 0.024;
const SAFETY_SILENCE_MS = 1350;
const MIN_PTT_HOLD_MS = 200;

const pickSupportedMimeType = () => {
  if (typeof MediaRecorder === "undefined" || !MediaRecorder.isTypeSupported) {
    return "";
  }
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/ogg;codecs=opus",
    "audio/ogg",
    "audio/mp4",
  ];
  for (const type of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(type)) return type;
    } catch {
      // continue checking
    }
  }
  return "";
};

const acquireMicrophoneStream = async () => {
  if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
    const err = new Error(
      typeof window !== "undefined" && !window.isSecureContext
        ? "INSECURE_CONTEXT"
        : "MEDIA_DEVICES_UNAVAILABLE"
    );
    err.code = err.message;
    throw err;
  }
  try {
    return await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });
  } catch (constraintErr) {
    if (
      constraintErr?.name === "OverconstrainedError" ||
      constraintErr?.name === "TypeError" ||
      constraintErr?.name === "NotReadableError"
    ) {
      return navigator.mediaDevices.getUserMedia({ audio: true });
    }
    throw constraintErr;
  }
};

export const VoiceSessionProvider = ({ children }) => {
  const financialData = useFinancialData();
  const { processTransaction, userProfile } = financialData;

  const [status, setStatus] = useState("idle");
  const [activeSource, setActiveSource] = useState(null);
  const [activeModel, setActiveModel] = useState("gemini-4-live");
  const [voiceLevel, setVoiceLevel] = useState(0);
  const [recordDuration, setRecordDuration] = useState(0);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [finalTranscript, setFinalTranscript] = useState("");
  const [detectedLang, setDetectedLang] = useState("");
  const [assistantReply, setAssistantReply] = useState("");
  const [lastTransaction, setLastTransaction] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [errorDetail, setErrorDetail] = useState("");
  const [bannerMessage, setBannerMessage] = useState("");

  // Native microphone permission status
  const [micPermission, setMicPermission] = useState("unknown"); // unknown | prompt | granted | denied | insecure

  const mutexRef = useRef(createVoiceMutex());
  const sessionRef = useRef(null);
  const bannerTimerRef = useRef(null);
  const liveTranscriptRef = useRef("");
  const liveLangRef = useRef("auto");
  const latestFinRef = useRef(financialData);
  latestFinRef.current = financialData;

  // Query microphone permission status cleanly
  useEffect(() => {
    if (typeof window !== "undefined" && !window.isSecureContext) {
      setMicPermission("insecure");
      return;
    }
    if (!navigator.permissions?.query) {
      setMicPermission("prompt");
      return;
    }
    let permObj = null;
    navigator.permissions
      .query({ name: "microphone" })
      .then((res) => {
        permObj = res;
        setMicPermission(res.state);
        res.onchange = () => setMicPermission(res.state);
      })
      .catch(() => setMicPermission("prompt"));

    return () => {
      if (permObj) permObj.onchange = null;
    };
  }, []);

  const requestMicrophonePermission = useCallback(async () => {
    try {
      const stream = await acquireMicrophoneStream();
      stream.getTracks().forEach((t) => t.stop());
      setMicPermission("granted");
      setErrorMessage("");
      setErrorDetail("");
      return { ok: true, state: "granted" };
    } catch (err) {
      const code = err?.code || err?.name || "";
      if (code === "INSECURE_CONTEXT") {
        setMicPermission("insecure");
        return { ok: false, state: "insecure" };
      }
      setMicPermission("denied");
      return { ok: false, state: "denied", error: err?.message };
    }
  }, []);

  const showBanner = useCallback((msg, durationMs = 3800) => {
    setBannerMessage(msg);
    if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    if (durationMs > 0) {
      bannerTimerRef.current = setTimeout(() => setBannerMessage(""), durationMs);
    }
  }, []);

  const clearFeedback = useCallback(() => {
    setBannerMessage("");
    setErrorMessage("");
    setErrorDetail("");
  }, []);

  const releaseHardware = useCallback((session) => {
    if (!session) return;
    if (session.durationTimer) {
      clearInterval(session.durationTimer);
      session.durationTimer = null;
    }
    if (session.rafId) {
      cancelAnimationFrame(session.rafId);
      session.rafId = null;
    }
    if (session.recognition) {
      try {
        session.recognition.onresult = null;
        session.recognition.onerror = null;
        session.recognition.onend = null;
        session.recognition.stop();
      } catch {
        // ignore
      }
      session.recognition = null;
    }
    if (session.sourceNode) {
      try {
        session.sourceNode.disconnect();
      } catch {
        // ignore
      }
      session.sourceNode = null;
    }
    if (session.mediaRecorder && session.mediaRecorder.state !== "inactive") {
      try {
        session.mediaRecorder.stop();
      } catch {
        // ignore
      }
    }
    if (session.stream) {
      session.stream.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch {
          // ignore
        }
      });
      session.stream = null;
    }
    if (session.audioCtx && session.audioCtx.state !== "closed") {
      session.audioCtx.close().catch(() => {});
      session.audioCtx = null;
    }
    if (session.liveHandle) {
      try {
        session.liveHandle.close();
      } catch {
        // ignore
      }
      session.liveHandle = null;
    }
    setVoiceLevel(0);
  }, []);

  const cancelListening = useCallback(() => {
    const active = sessionRef.current;
    if (active) {
      active.cancelled = true;
      active.abortController.abort();
      releaseHardware(active);
      sessionRef.current = null;
    }
    mutexRef.current.forceReset();
    setStatus("idle");
    setActiveSource(null);
    setRecordDuration(0);
    setVoiceLevel(0);
  }, [releaseHardware]);

  const stopListening = useCallback(() => {
    const active = sessionRef.current;
    if (!active || active.stopping) return;
    active.stopping = true;

    if (active.durationTimer) {
      clearInterval(active.durationTimer);
      active.durationTimer = null;
    }
    if (active.liveHandle) {
      try {
        active.liveHandle.endAudioStream();
      } catch {
        // ignore
      }
    }
    if (active.recognition) {
      try {
        active.recognition.stop();
      } catch {
        // ignore
      }
    }
    if (active.mediaRecorder && active.mediaRecorder.state !== "inactive") {
      try {
        active.mediaRecorder.stop();
      } catch {
        // ignore
      }
    } else if (!active.recognition) {
      releaseHardware(active);
      mutexRef.current.release(active.token);
      sessionRef.current = null;
      setStatus("idle");
      setActiveSource(null);
    }
  }, [releaseHardware]);

  // Global pointerup / blur safety so releasing mouse outside PTT button always stops cleanly
  useEffect(() => {
    const onGlobalRelease = () => {
      if (sessionRef.current && !sessionRef.current.stopping) {
        stopListening();
      }
    };
    window.addEventListener("pointerup", onGlobalRelease);
    window.addEventListener("pointercancel", onGlobalRelease);
    window.addEventListener("blur", onGlobalRelease);
    return () => {
      window.removeEventListener("pointerup", onGlobalRelease);
      window.removeEventListener("pointercancel", onGlobalRelease);
      window.removeEventListener("blur", onGlobalRelease);
    };
  }, [stopListening]);

  const processTranscriptOutcome = useCallback(
    async (transcript, language, options, token) => {
      const clean = (transcript || "").trim();
      if (!clean) {
        if (token !== null) mutexRef.current.release(token);
        setStatus("idle");
        setActiveSource(null);
        showBanner("No speech detected. Hold mic to speak.");
        return;
      }

      setFinalTranscript(clean);
      setInterimTranscript("");
      setDetectedLang(language || "auto");

      if (typeof options.onTranscript === "function") {
        if (token !== null) mutexRef.current.transition(token, "responding");
        setStatus("responding");
        try {
          await options.onTranscript(clean, language || "auto");
        } finally {
          if (token !== null) mutexRef.current.release(token);
          setStatus("idle");
          setActiveSource(null);
        }
        return;
      }

      if (token !== null) mutexRef.current.transition(token, "processing");
      setStatus("processing");
      setAssistantReply("");
      setLastTransaction(null);

      try {
        // Fast-path unambiguous transactions immediately (<16ms optimistic save)
        const quickLocal = resolveIntent(clean);
        const fastTx =
          options.preParsed && options.preParsed.isTransaction
            ? options.preParsed.transactions?.[0]
            : quickLocal?.isTransaction &&
              quickLocal.amount > 0 &&
              (quickLocal.confidence ?? 0) >= 0.9
            ? {
                type: quickLocal.type,
                direction: quickLocal.direction,
                category: quickLocal.category,
                amount: quickLocal.amount,
                description: quickLocal.description || clean,
                confidence: quickLocal.confidence,
              }
            : null;

        let txToSave = fastTx;
        let detectedLanguage = language || options.preParsed?.detectedLanguage || "auto";

        if (!txToSave) {
          const parsed = await parseFinancialInput({
            text: clean,
            source: options.source || "ptt-voice",
          });
          if (parsed?.isTransaction && parsed.transactions?.length > 0) {
            txToSave = parsed.transactions[0];
            detectedLanguage = language || parsed.detectedLanguage || "auto";
          }
        }

        if (txToSave) {
          const saved = await processTransaction(
            txToSave,
            clean,
            detectedLanguage,
            options.source || "ptt-voice"
          );
          if (saved) {
            setLastTransaction(txToSave);
            const cat = txToSave.category
              ? txToSave.category.charAt(0).toUpperCase() + txToSave.category.slice(1)
              : txToSave.type.charAt(0).toUpperCase() + txToSave.type.slice(1);
            const msg = `Saved ${formatINR(txToSave.amount)} · ${cat}`;
            setAssistantReply(msg);
            showBanner(msg, 2800);
          } else {
            showBanner("Sign in to save transactions.");
          }
        } else {
