import React, { useEffect, useRef, useState, useCallback, useMemo } from "react";
import {
  collection,
  addDoc,
  deleteDoc,
  getDocs,
  query,
  orderBy,
  onSnapshot,
  limitToLast,
  serverTimestamp,
} from "firebase/firestore";
import { FiMic, FiSend, FiMessageSquare, FiTrash2 } from "react-icons/fi";
import ReactMarkdown from "react-markdown";
import { firestoreDb } from "../firebase";
import { useUser } from "../UserContext";
import { useFinancialData } from "../context/FinancialDataContext";
import { useVoiceSession } from "../context/VoiceSessionContext";
import { askFinVoiceAssistant, formatINR } from "../services/ragService";
import { parseFinancialInput } from "../services/geminiService";
import { resolveIntent } from "../services/intentResolver";
import IconButton from "../Components/ui/IconButton";
import ConfirmDialog from "../Components/ui/ConfirmDialog";
import AnimatedNumber from "../Components/ui/AnimatedNumber";

const isQuestionText = (txt) =>
  /\?$/.test(txt) ||
  /^(can|how|what|why|when|where|should|show|tell|give|forecast|predict|summarize|break)/i.test(
    txt
  );

const Chat = () => {
  const { user } = useUser();
  const financialData = useFinancialData();
  const { userProfile, totalBalance, processTransaction } = financialData;
  const { isListening, interimTranscript, startListening, stopListening } =
    useVoiceSession();

  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([]);
  const [localFallbackMsgs, setLocalFallbackMsgs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [errorDetail, setErrorDetail] = useState("");
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [clearing, setClearing] = useState(false);

  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (!user?.uid) return;
    const q = query(
      collection(firestoreDb, "chats", user.uid, "threads"),
      orderBy("createdAt", "asc"),
      limitToLast(60)
    );
    const unsub = onSnapshot(q, (snapshot) => {
      const remote = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      setMessages(remote);
      setLocalFallbackMsgs((prev) =>
        prev.filter((local) => !remote.some((r) => r.sender === local.sender && r.text === local.text))
      );
    });
    return () => unsub();
  }, [user]);

  const visibleMessages = useMemo(
    () => [...messages, ...localFallbackMsgs],
    [messages, localFallbackMsgs]
  );

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [visibleMessages.length, loading]);

  const appendChatMessage = useCallback(
    async (payload) => {
      const optimisticId = `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setLocalFallbackMsgs((prev) => [...prev, { id: optimisticId, ...payload }]);
      try {
        await addDoc(collection(firestoreDb, "chats", user.uid, "threads"), {
          ...payload,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        console.warn("Chat sync skipped, keeping local turn:", err);
      }
    },
    [user]
  );

  const executeSend = useCallback(
    async (textOverride) => {
      const cleanText = (textOverride ?? input).trim();
      if (!cleanText || !user?.uid || loading) return;

      setLoading(true);
      setErrorMsg("");
      setErrorDetail("");
      setInput("");

      await appendChatMessage({ sender: "user", text: cleanText });

      try {
        const local = resolveIntent(cleanText);
        if (!isQuestionText(cleanText) && local.isTransaction && local.amount > 0) {
          const parsed = await parseFinancialInput({ text: cleanText, source: "chat" });
          if (parsed?.isTransaction && parsed.transactions?.length > 0) {
            const tx = parsed.transactions[0];
            const saved = await processTransaction(
              tx,
              cleanText,
              parsed.detectedLanguage || "auto",
              "chat"
            );
            if (saved) {
              const isInflow =
                tx.direction === "inflow" ||
                tx.type === "income" ||
                tx.type === "savings";
              const nextBal = totalBalance + (isInflow ? tx.amount : -tx.amount);
              const verb =
                tx.type === "income"
                  ? "Credited"
                  : tx.type === "savings"
                  ? "Saved"
                  : "Logged";
              await appendChatMessage({
                sender: "bot",
                text: `${verb} **${formatINR(tx.amount)}**${
                  tx.category ? ` · **${tx.category}**` : ""
                } — Balance **${formatINR(nextBal)}**.`,
                intent: "LOG_TRANSACTION",
              });
              setLoading(false);
              return;
            }
          }
        }

        const res = await askFinVoiceAssistant({
          query: cleanText,
          history: visibleMessages.slice(-8),
          financialData,
          userProfile,
        });

        await appendChatMessage({
          sender: "bot",
          text: res.reply,
          intent: res.intent || "GENERAL_ADVISORY",
        });
      } catch (err) {
        setErrorMsg("Advisor could not reply right now. Check your connection and try again.");
        setErrorDetail(JSON.stringify({ message: err?.message, at: new Date().toISOString() }));
      } finally {
        setLoading(false);
      }
    },
    [input, user, loading, visibleMessages, financialData, userProfile, processTransaction, totalBalance, appendChatMessage]
  );

  const handleClearChat = async () => {
    if (!user?.uid) return;
    setClearing(true);
    try {
      const snap = await getDocs(collection(firestoreDb, "chats", user.uid, "threads"));
      await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
      setLocalFallbackMsgs([]);
    } finally {
      setClearing(false);
      setShowClearConfirm(false);
    }
  };

  const handleMicDown = (e) => {
    e.preventDefault();
    startListening({
      source: "chat",
      onTranscript: async (spoken) => {
        setInput(spoken);
        await executeSend(spoken);
      },
    });
  };

  return (
    <div className="fv-chat-minimal fv-enter">
      <header className="fv-chat-min-head">
        <h1 className="fv-chat-min-title">Advisor</h1>
        <div style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
          <span className="fv-chat-bal">
            <AnimatedNumber value={totalBalance} format="inr" />
          </span>
          {visibleMessages.length > 0 && (
            <IconButton
              icon={<FiTrash2 size={17} />}
              label="Clear chat history"
              variant="ghost"
              onClick={() => setShowClearConfirm(true)}
            />
          )}
        </div>
      </header>

      {errorMsg && (
        <div className="fv-alert fv-alert--error" role="alert">
          <p>{errorMsg}</p>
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

      <div className="fv-chat-stream" aria-live="polite">
        {visibleMessages.length === 0 ? (
          <div className="fv-chat-empty">
            <span className="fv-chat-empty__icon" aria-hidden="true">
              <FiMessageSquare size={22} />
            </span>
            <h2>Ask or log anything</h2>
            <p>Ask about your spending or type an entry to update your balance.</p>
          </div>
        ) : (
          visibleMessages.map((msg, idx) => (
            <article
              key={msg.id || idx}
              className={`fv-bubble fv-stagger ${
                msg.sender === "user" ? "fv-bubble--user" : "fv-bubble--bot"
              }`}
              style={{ "--i": Math.min(idx % 6, 4) }}
            >
              {msg.sender === "user" ? (
                <p>{msg.text}</p>
              ) : (
                <ReactMarkdown>{msg.text}</ReactMarkdown>
              )}
            </article>
          ))
        )}
        {loading && (
          <div className="fv-inline-status" style={{ paddingLeft: "4px" }}>
            <span className="fv-spinner" aria-hidden="true" />
            <span>Thinking…</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <form
        className="fv-chat-composer-bar"
        onSubmit={(e) => {
          e.preventDefault();
          executeSend();
        }}
      >
        <label htmlFor="chat-input" className="fv-sr-only">
          Message Advisor
        </label>
        <input
          id="chat-input"
          type="text"
          className="fv-chat-pill-input"
          placeholder={
            isListening
              ? interimTranscript || "Listening… release to send"
              : "Ask Advisor or log an entry…"
          }
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
        <button
          type="button"
          className={`fv-chat-mic ${isListening ? "is-listening" : ""}`}
          aria-label={isListening ? "Release to send" : "Hold to speak"}
          aria-pressed={isListening}
          onPointerDown={handleMicDown}
          onPointerUp={stopListening}
          onPointerCancel={stopListening}
        >
          <FiMic size={17} aria-hidden="true" />
        </button>
        <button type="submit" className="fv-chat-send" aria-label="Send message">
          <FiSend size={16} aria-hidden="true" />
        </button>
      </form>

      <ConfirmDialog
        open={showClearConfirm}
        title="Clear Advisor chat history?"
        description="This deletes your saved conversation messages. Your balance, transactions, and goals stay intact."
        confirmLabel="Clear chat"
        busy={clearing}
        onConfirm={handleClearChat}
        onCancel={() => setShowClearConfirm(false)}
      />
    </div>
  );
};

export default Chat;
