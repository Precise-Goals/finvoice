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
