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
          if (token !== null) mutexRef.current.transition(token, "responding");
          setStatus("responding");
          const rag = await askFinVoiceAssistant({
            query: clean,
            history: [],
            financialData: latestFinRef.current,
            userProfile,
          });
          setAssistantReply(rag.reply);
          showBanner(rag.reply.slice(0, 120), 6500);
        }

        if (token !== null) mutexRef.current.release(token);
        setStatus("idle");
        setActiveSource(null);
      } catch (err) {
        const refCode = `FV-VOICE-${Date.now().toString(36).toUpperCase()}`;
        setErrorMessage("Could not process voice request. Try again.");
        setErrorDetail(JSON.stringify({ ref: refCode, message: err?.message }));
        if (token !== null) mutexRef.current.transition(token, "error");
        setStatus("error");
        setActiveSource(null);
      }
    },
    [processTransaction, userProfile, showBanner]
  );

  const startListening = useCallback(
    async ({ source = "navbar", onTranscript = null } = {}) => {
      // Mobile browsers only show the native "Allow while using this site" mic modal on HTTPS.
      // Redirect to the SAME LAN host over HTTPS :5174 (never localhost) so phones work seamlessly.
      if (
        typeof window !== "undefined" &&
        !window.isSecureContext &&
        /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(window.location.hostname)
      ) {
        showBanner("Opening secure HTTPS on your device for microphone access…", 3500);
        window.location.replace(
          `https://${window.location.hostname}:5174${window.location.pathname}${window.location.search}${window.location.hash}`
        );
        return false;
      }

      const attempt = mutexRef.current.tryAcquire(source);
      if (!attempt.acquired) return false;

      const token = attempt.token;
      const abortController = new AbortController();
      const session = {
        token,
        source,
        abortController,
        startedAt: Date.now(),
        chunks: [],
        stream: null,
        audioCtx: null,
        sourceNode: null,
        mediaRecorder: null,
        recognition: null,
        liveHandle: null,
        durationTimer: null,
        rafId: null,
        hasSpoken: false,
        lastSpeechAt: Date.now(),
        stopping: false,
        cancelled: false,
      };
      sessionRef.current = session;
      liveTranscriptRef.current = "";
      liveLangRef.current = "auto";

      setStatus("requesting_mic");
      setActiveSource(source);
      setErrorMessage("");
      setErrorDetail("");
      setBannerMessage("");
      setInterimTranscript("");
      setRecordDuration(0);

      try {
        const stream = await acquireMicrophoneStream();
        setMicPermission("granted");

        if (session.cancelled || abortController.signal.aborted || session.stopping) {
          stream.getTracks().forEach((t) => t.stop());
          mutexRef.current.release(token);
          if (sessionRef.current?.token === token) sessionRef.current = null;
          setStatus("idle");
          setActiveSource(null);
          showBanner("Hold mic to speak, release to send", 2600);
          return false;
        }

        session.stream = stream;
        mutexRef.current.transition(token, "connecting");
        setStatus("connecting");

        const mimeType = pickSupportedMimeType();
        const mediaRecorder = mimeType
          ? new MediaRecorder(stream, { mimeType })
          : new MediaRecorder(stream);
        session.mediaRecorder = mediaRecorder;

        mediaRecorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) session.chunks.push(e.data);
        };

        mediaRecorder.onstop = async () => {
          const heldMs = Date.now() - session.startedAt;
          const recordedChunks = [...session.chunks];
          const capturedLiveText = liveTranscriptRef.current.trim();
          const capturedLiveLang = liveLangRef.current || "auto";

          if (session.liveHandle && !session.cancelled && heldMs >= MIN_PTT_HOLD_MS) {
            await session.liveHandle.waitForTurnComplete(120);
          }
          const finalLiveText = liveTranscriptRef.current.trim() || capturedLiveText;
          const finalLiveLang = liveLangRef.current || capturedLiveLang;

          releaseHardware(session);
          if (sessionRef.current?.token === token) sessionRef.current = null;

          if (session.cancelled) {
            mutexRef.current.release(token);
            setStatus("idle");
            setActiveSource(null);
            return;
          }

          if (heldMs < MIN_PTT_HOLD_MS) {
            mutexRef.current.release(token);
            setStatus("idle");
            setActiveSource(null);
            showBanner("Hold mic to speak, release to send", 2600);
            return;
          }

          if (finalLiveText) {
            await processTranscriptOutcome(
              finalLiveText,
              finalLiveLang,
              { onTranscript, source: "gemini-4-live" },
              token
            );
            return;
          }

          const blobType = mimeType || recordedChunks[0]?.type || "audio/webm";
          const audioBlob = new Blob(recordedChunks, { type: blobType });
          if (audioBlob.size <= 400) {
            mutexRef.current.release(token);
            setStatus("idle");
            setActiveSource(null);
            showBanner("Hold slightly longer and speak clearly.", 2600);
            return;
          }

          mutexRef.current.transition(token, "processing");
          setStatus("processing");
          try {
            const stt = await transcribeAudioWithGemini(audioBlob);
            setActiveModel("gemini-3.8-flash");
            await processTranscriptOutcome(
              stt.transcript,
              stt.language_code,
              { onTranscript, preParsed: stt.parsed, source: "gemini-3.8-flash" },
              token
            );
          } catch (err) {
            setErrorMessage("Could not transcribe audio. Try again.");
            setErrorDetail(JSON.stringify({ message: err?.message }));
            mutexRef.current.transition(token, "error");
            setStatus("error");
            setActiveSource(null);
          }
        };

        mediaRecorder.start(160);

        // Parallel browser SpeechRecognition booster for <100ms live word transcript
        try {
          const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
          if (SR) {
            const recognition = new SR();
            recognition.continuous = true;
            recognition.interimResults = true;
            recognition.lang = "en-IN";
            recognition.onresult = (evt) => {
              if (session.cancelled) return;
              let combined = "";
              for (let i = 0; i < evt.results.length; i += 1) {
                combined += `${evt.results[i][0]?.transcript || ""} `;
              }
              const trimmed = combined.trim();
              if (trimmed) {
                session.hasSpoken = true;
                session.lastSpeechAt = Date.now();
                liveTranscriptRef.current = trimmed;
                setInterimTranscript(trimmed);
              }
            };
            recognition.onerror = () => {};
            recognition.onend = () => {};
            session.recognition = recognition;
            recognition.start();
          }
        } catch {
          // Graceful fallback to Gemini Live + Flash audio
        }

        try {
          const AudioCtx = window.AudioContext || window.webkitAudioContext;
          if (AudioCtx) {
            const audioCtx = new AudioCtx();
            if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
            const sourceNode = audioCtx.createMediaStreamSource(stream);
            const analyser = audioCtx.createAnalyser();
            analyser.fftSize = 256;
            analyser.smoothingTimeConstant = 0.4;
            sourceNode.connect(analyser);

            session.audioCtx = audioCtx;
            session.sourceNode = sourceNode;

            const timeData = new Float32Array(analyser.fftSize);
            const sampleLoop = () => {
              if (session.stopping || session.cancelled) return;
              analyser.getFloatTimeDomainData(timeData);
              let sumSq = 0;
              for (let i = 0; i < timeData.length; i += 1) {
                sumSq += timeData[i] * timeData[i];
              }
              const rms = Math.sqrt(sumSq / timeData.length);
              setVoiceLevel(Math.min(100, Math.round(rms * 420)));

              if (rms >= SPEECH_RMS_THRESHOLD) {
                session.hasSpoken = true;
                session.lastSpeechAt = Date.now();
              } else if (
                session.hasSpoken &&
                Date.now() - session.lastSpeechAt >= SAFETY_SILENCE_MS
              ) {
                stopListening();
                return;
              }

              if (session.liveHandle) {
                session.liveHandle.sendAudioPcm(timeData, audioCtx.sampleRate);
              }
              session.rafId = requestAnimationFrame(sampleLoop);
            };
            session.rafId = requestAnimationFrame(sampleLoop);
          }
        } catch (audioErr) {
          console.warn("Audio level meter skipped safely:", audioErr);
        }

        mutexRef.current.transition(token, "listening");
        setStatus("listening");

        session.durationTimer = setInterval(() => {
          setRecordDuration((Date.now() - session.startedAt) / 1000);
        }, 100);

        openGeminiLiveSession({
          onInputTranscript: (chunk, lang) => {
            if (session.cancelled) return;
            liveTranscriptRef.current = `${liveTranscriptRef.current} ${chunk}`.trim();
            if (lang) liveLangRef.current = lang;
            setInterimTranscript(liveTranscriptRef.current);
          },
          signal: abortController.signal,
        })
          .then((handle) => {
            if (session.cancelled || session.stopping) {
              handle.close();
              return;
            }
            session.liveHandle = handle;
            setActiveModel(handle.model);
          })
          .catch(() => {
            setActiveModel("gemini-3.8-flash");
          });

        return true;
      } catch (err) {
        releaseHardware(session);
        if (sessionRef.current?.token === token) sessionRef.current = null;
        const name = err?.code || err?.name || "";
        if (
          name === "NotAllowedError" ||
          name === "PermissionDeniedError" ||
          name === "INSECURE_CONTEXT"
        ) {
          setMicPermission(name === "INSECURE_CONTEXT" ? "insecure" : "denied");
          showBanner("Allow microphone access in your browser address bar to use voice.", 4500);
          mutexRef.current.release(token);
          setStatus("idle");
          setActiveSource(null);
          return false;
        } else {
          setErrorMessage("Microphone could not start. Check your audio device.");
          setErrorDetail(JSON.stringify({ name, message: err?.message }));
        }
        mutexRef.current.transition(token, "error");
        setStatus("error");
        setActiveSource(null);
        return false;
      }
    },
    [stopListening, releaseHardware, showBanner, processTranscriptOutcome]
  );

  useEffect(() => {
    return () => {
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
      if (sessionRef.current) {
        sessionRef.current.cancelled = true;
        sessionRef.current.abortController.abort();
        releaseHardware(sessionRef.current);
      }
    };
  }, [releaseHardware]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        if (status === "listening" || status === "connecting" || status === "requesting_mic") {
          cancelListening();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [status, cancelListening]);

  const value = {
    status,
    isActive: status !== "idle" && status !== "error",
    isListening:
      status === "listening" || status === "connecting" || status === "requesting_mic",
    isProcessing: status === "processing" || status === "responding",
    activeSource,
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
    bannerMessage,
    micPermission,
    requestMicrophonePermission,
    startListening,
    stopListening,
    cancelListening,
    clearFeedback,
  };

  return (
    <VoiceSessionContext.Provider value={value}>
      {children}
    </VoiceSessionContext.Provider>
  );
};

export const useVoiceSession = () => {
  const ctx = useContext(VoiceSessionContext);
  if (!ctx) {
    throw new Error("useVoiceSession must be used inside VoiceSessionProvider");
  }
  return ctx;
};
