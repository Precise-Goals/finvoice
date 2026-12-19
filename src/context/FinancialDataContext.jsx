import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from "react";
import {
  ref,
  onValue,
  update,
  push,
  remove,
  runTransaction,
} from "firebase/database";
import { rtdb } from "../firebase";
import { useUser } from "../UserContext";

export const EXPENSE_CATEGORIES = [
  "food",
  "medical",
  "education",
  "travel",
  "shopping",
  "utilities",
  "others",
];

export const DEFAULT_CATEGORY_TOTALS = {
  food: 0,
  medical: 0,
  education: 0,
  travel: 0,
  shopping: 0,
  utilities: 0,
  others: 0,
};

const cacheKeyFor = (uid) => `finvoice:ledger:${uid}`;

const normalizeCategoryTotals = (raw = {}) => {
  const next = { ...DEFAULT_CATEGORY_TOTALS };
  for (const cat of EXPENSE_CATEGORIES) {
    next[cat] = Number(raw?.[cat] || 0);
  }
  return next;
};

// Reconcile category sums directly from the transaction ledger so Dashboard, PieChart, and Advisor always match
const reconcileCategoryTotals = (txList = [], fallbackRaw = {}) => {
  if (!txList.length) return normalizeCategoryTotals(fallbackRaw);
  const derived = { ...DEFAULT_CATEGORY_TOTALS };
  for (const tx of txList) {
    if (tx.type === "expense" && tx.category) {
      const cat = String(tx.category).toLowerCase();
      const key = EXPENSE_CATEGORIES.includes(cat) ? cat : "others";
      derived[key] += Math.abs(Number(tx.amount || 0));
    }
  }
  return derived;
};

const normalizeTxDirection = (val) => {
  let type = val?.type || "expense";
  let direction = val?.direction;

  const desc = (val?.description || val?.voiceTranscript || "").toLowerCase();
  const isEarnedPattern =
    /\b(earn|earned|salary|credited|income|bonus|profit)\b|(कमाए|कमाया|मिले|पगार)/i.test(
      desc
    );
  if (isEarnedPattern && (type === "spending" || type === "expense")) {
    type = "income";
    direction = "inflow";
  }

  if (!direction) {
    direction =
      type === "savings" || type === "income" || type === "earnings"
        ? "inflow"
        : "outflow";
  }
  return { type, direction };
};

const isInflowItem = (item) =>
  item?.type === "income" ||
  item?.type === "savings" ||
  item?.type === "earnings" ||
  item?.direction === "inflow";

const buildTxPayload = (analysis, originalText = "", language = "en", source = "voice") => {
  const amount = Math.abs(Number(analysis?.amount || 0));
  const isPositive = isInflowItem(analysis);
  const finalType = analysis?.type || (isPositive ? "income" : "expense");
  const finalDirection = isPositive ? "inflow" : "outflow";
  const rawCat = (analysis?.category || "others").toLowerCase();
  const safeCategory =
    finalType === "expense"
      ? EXPENSE_CATEGORIES.includes(rawCat)
        ? rawCat
        : "others"
      : null;

  const nowIso = analysis?.date
    ? new Date(analysis.date).toString() !== "Invalid Date"
      ? new Date(analysis.date).toISOString()
      : new Date().toISOString()
    : new Date().toISOString();

  return {
    type: finalType,
    direction: finalDirection,
    category: safeCategory,
    amount,
    merchant: analysis?.merchant || "",
    description:
      analysis?.description ||
      originalText ||
      (isPositive ? "Income Transaction" : "Expense Transaction"),
    voiceTranscript: originalText || "",
    languageDetected: language || "en",
    source: analysis?.source || source,
    timestamp: nowIso,
    date: new Date(nowIso).toLocaleDateString("en-IN"),
    confidence: Number(analysis?.confidence || 0.96),
  };
};

export const FinancialDataContext = createContext(null);

export const FinancialDataProvider = ({ children }) => {
  const { user } = useUser();
  const [totalBalance, setTotalBalance] = useState(0);
  const [categoryTotals, setCategoryTotals] = useState(DEFAULT_CATEGORY_TOTALS);
  const [transactions, setTransactions] = useState([]);
  const [goals, setGoals] = useState([]);
  const [userProfile, setUserProfile] = useState({
    name: "FinVoice User",
    email: "",
    aadhaar: "",
    panCard: "",
    mobile: "",
    avatar: 1,
    onboardingCompleted: false,
    initialBalance: 0,
  });
  const [loading, setLoading] = useState(true);
  const [isSynced, setIsSynced] = useState(false);

  const [isAssistantOpen, setIsAssistantOpen] = useState(false);
  const [assistantPreloadQuery, setAssistantPreloadQuery] = useState("");
  const [isOnboardingOpen, setIsOnboardingOpen] = useState(false);
  const [isIntakeOpen, setIsIntakeOpen] = useState(false);
  const [intakeDefaultTab, setIntakeDefaultTab] = useState("text");

  // Hydrate immediately from localStorage cache, then attach authoritative live Firebase RTDB listener
  useEffect(() => {
    if (!user?.uid) {
      setTotalBalance(0);
      setCategoryTotals(DEFAULT_CATEGORY_TOTALS);
      setTransactions([]);
      setGoals([]);
      setIsSynced(false);
      setLoading(false);
      return;
    }

    try {
      const cached = localStorage.getItem(cacheKeyFor(user.uid));
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed && typeof parsed.totalBalance === "number") {
          setTotalBalance(parsed.totalBalance);
          setCategoryTotals(normalizeCategoryTotals(parsed.categoryTotals));
          setTransactions(Array.isArray(parsed.transactions) ? parsed.transactions : []);
          setGoals(Array.isArray(parsed.goals) ? parsed.goals : []);
          if (parsed.userProfile) setUserProfile(parsed.userProfile);
        }
      }
    } catch {
      // ignore corrupted cache
    }

    setLoading(true);
    const userRef = ref(rtdb, `users/${user.uid}`);
    const unsubscribe = onValue(
      userRef,
      (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.val();
          const currentBal = Number(data.totalBalance ?? 0);

          let txList = [];
          if (data.transactions) {
            txList = Object.entries(data.transactions).map(([id, val]) => {
              const { type, direction } = normalizeTxDirection(val);
              return {
                id,
                ...val,
                amount: Number(val?.amount || 0),
                type,
                direction,
              };
            });
            txList.sort(
              (a, b) =>
                new Date(b.timestamp || b.date || 0) -
                new Date(a.timestamp || a.date || 0)
            );
          }

          const reconciledCats = reconcileCategoryTotals(txList, data.categoryTotals);

          let goalsList = [];
          if (data.goals) {
            goalsList = Object.entries(data.goals).map(([id, val]) => {
              const req = Math.max(1, Number(val?.required || 1));
              const progressPercent = Math.min(
                100,
                Math.max(0, Math.round((currentBal / req) * 100))
              );
              return {
                id,
                title: val?.title || "Goal",
                type: val?.type || "Others",
                plan: val?.plan || "Individual",
                required: req,
                progressPercent,
                remainingAmount: Math.max(0, req - currentBal),
                isAchieved: currentBal >= req,
              };
            });
          }

          const nextProfile = {
            name: data.name || user.displayName || "FinVoice User",
            email: data.email || user.email || "",
            aadhaar: data.aadhaar || "",
            panCard: data.panCard || "",
            mobile: data.mobile || "",
            avatar: data.avatar || 1,
            onboardingCompleted: Boolean(data.onboardingCompleted),
            initialBalance: Number(data.initialBalance || 0),
          };

          setTotalBalance(currentBal);
          setTransactions(txList);
          setCategoryTotals(reconciledCats);
          setGoals(goalsList);
          setUserProfile(nextProfile);

          try {
            localStorage.setItem(
              cacheKeyFor(user.uid),
              JSON.stringify({
                totalBalance: currentBal,
                categoryTotals: reconciledCats,
                transactions: txList,
                goals: goalsList,
                userProfile: nextProfile,
                syncedAt: Date.now(),
              })
            );
          } catch {
            // ignore quota errors
          }
        } else {
          update(ref(rtdb, `users/${user.uid}`), {
            totalBalance: 0,
            initialBalance: 0,
            onboardingCompleted: false,
            categoryTotals: DEFAULT_CATEGORY_TOTALS,
          }).catch((err) =>
            console.error("Error setting initial user data:", err)
          );
        }
        setIsSynced(true);
        setLoading(false);
      },
      (error) => {
        console.error("Error listening to user financial data:", error);
        setIsSynced(false);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user]);

  const incomeTransactions = useMemo(
    () =>
      transactions.filter(
        (t) =>
          t.type === "income" ||
          t.type === "earnings" ||
          (t.direction === "inflow" && t.type !== "savings")
      ),
    [transactions]
  );
  const savingsTransactions = useMemo(
    () => transactions.filter((t) => t.type === "savings"),
    [transactions]
  );
  const expenseTransactions = useMemo(
    () => transactions.filter((t) => t.type === "expense"),
    [transactions]
  );
  const spendingTransactions = useMemo(
    () => transactions.filter((t) => t.type === "spending"),
    [transactions]
  );

  const totalIncomeAmount = useMemo(
    () => incomeTransactions.reduce((acc, t) => acc + Number(t.amount || 0), 0),
    [incomeTransactions]
  );
  const totalSavingsAmount = useMemo(
    () => savingsTransactions.reduce((acc, t) => acc + Number(t.amount || 0), 0),
    [savingsTransactions]
  );
  const totalExpensesAmount = useMemo(
    () => expenseTransactions.reduce((acc, t) => acc + Number(t.amount || 0), 0),
    [expenseTransactions]
  );
  const totalSpendingsAmount = useMemo(
    () => spendingTransactions.reduce((acc, t) => acc + Number(t.amount || 0), 0),
    [spendingTransactions]
  );
  const totalSpendings = totalExpensesAmount + totalSpendingsAmount;

  const topExpenseCategory = useMemo(() => {
    let maxCat = "others";
    let maxVal = -1;
    for (const [cat, val] of Object.entries(categoryTotals)) {
      if (val > maxVal) {
        maxVal = val;
        maxCat = cat;
      }
    }
    return { category: maxCat, amount: Math.max(0, maxVal) };
  }, [categoryTotals]);

  const commitTransactionsAtomic = useCallback(
    async (payloads) => {
      if (!user?.uid || !payloads.length) return false;
      const userRef = ref(rtdb, `users/${user.uid}`);
      const nowIso = new Date().toISOString();

      // Snapshot for rollback and apply optimistic state immediately (<16ms odometer response)
      const prevBal = totalBalance;
      const prevCats = categoryTotals;
      const prevTx = transactions;

      const optimisticAdded = payloads.map((tx, idx) => ({
        id: `opt-${Date.now()}-${idx}`,
        ...tx,
      }));
      let deltaBal = 0;
      const nextCats = { ...categoryTotals };
      for (const tx of payloads) {
        deltaBal += tx.direction === "inflow" ? tx.amount : -tx.amount;
        if (tx.type === "expense" && tx.category) {
          nextCats[tx.category] = Number(nextCats[tx.category] || 0) + tx.amount;
        }
      }
      setTotalBalance(Math.round((prevBal + deltaBal) * 100) / 100);
      setCategoryTotals(nextCats);
      setTransactions([...optimisticAdded, ...prevTx]);

      try {
        await runTransaction(userRef, (current) => {
          const next = current ? { ...current } : {};
          const txMap = next.transactions ? { ...next.transactions } : {};
          const cats = normalizeCategoryTotals(next.categoryTotals);
          let balance = Number(next.totalBalance || 0);

          for (const tx of payloads) {
            const key = push(ref(rtdb, `users/${user.uid}/transactions`)).key;
            if (!key) continue;
            txMap[key] = tx;
            balance += tx.direction === "inflow" ? tx.amount : -tx.amount;
            if (tx.type === "expense" && tx.category) {
              cats[tx.category] = Number(cats[tx.category] || 0) + tx.amount;
            }
          }

          next.transactions = txMap;
          next.categoryTotals = cats;
          next.totalBalance = Math.round(balance * 100) / 100;
          next.lastUpdated = nowIso;
          return next;
        });
        return true;
      } catch (err) {
        console.error("Atomic transaction commit failed, rolling back:", err);
        setTotalBalance(prevBal);
        setCategoryTotals(prevCats);
        setTransactions(prevTx);
        return false;
      }
    },
    [user, totalBalance, categoryTotals, transactions]
  );

  const processTransaction = useCallback(
    async (analysis, originalText = "", language = "en", source = "voice") => {
      if (!user?.uid || !analysis || !(Number(analysis.amount) > 0)) return false;
      const tx = buildTxPayload(analysis, originalText, language, source);
      return commitTransactionsAtomic([tx]);
    },
    [user, commitTransactionsAtomic]
  );

  const processBatchTransactions = useCallback(
    async (items = [], sourceLabel = "text") => {
      if (!user?.uid || !Array.isArray(items) || !items.length) return false;
      const payloads = items
        .filter((it) => Number(it?.amount) > 0)
        .map((it) =>
          buildTxPayload(
            it,
            it.rawText || it.description || "",
            it.languageDetected || "en",
            it.source || sourceLabel
          )
        );
      if (!payloads.length) return false;
      return commitTransactionsAtomic(payloads);
    },
    [user, commitTransactionsAtomic]
  );

  const addGoal = useCallback(
    async ({ title, type, plan, required }) => {
      if (!user?.uid) return false;
      try {
        await push(ref(rtdb, `users/${user.uid}/goals`), {
          title: String(title || "").trim(),
          type: type || "Others",
          plan: plan || "Individual",
          required: Math.max(1, parseFloat(required)),
          createdAt: new Date().toISOString(),
        });
        return true;
      } catch (err) {
        console.error("Failed to add goal:", err);
        return false;
      }
    },
    [user]
  );

  const updateGoal = useCallback(
    async (goalId, patch = {}) => {
      if (!user?.uid || !goalId) return false;
      try {
        const cleanPatch = {};
        if (typeof patch.title === "string" && patch.title.trim()) {
          cleanPatch.title = patch.title.trim();
        }
        if (patch.required !== undefined && Number(patch.required) > 0) {
          cleanPatch.required = Number(patch.required);
        }
        if (patch.type) cleanPatch.type = patch.type;
        if (patch.plan) cleanPatch.plan = patch.plan;
        cleanPatch.updatedAt = new Date().toISOString();
        await update(ref(rtdb, `users/${user.uid}/goals/${goalId}`), cleanPatch);
        return true;
      } catch (err) {
        console.error("Failed to update goal:", err);
        return false;
      }
    },
    [user]
  );

  const removeGoal = useCallback(
    async (goalId) => {
      if (!user?.uid || !goalId) return false;
      try {
        await remove(ref(rtdb, `users/${user.uid}/goals/${goalId}`));
        return true;
      } catch (err) {
        console.error("Failed to remove goal:", err);
        return false;
      }
    },
    [user]
  );

  const resetFinancialData = useCallback(async () => {
    if (!user?.uid) return false;
    try {
      await update(ref(rtdb, `users/${user.uid}`), {
        totalBalance: 0,
        initialBalance: 0,
        categoryTotals: DEFAULT_CATEGORY_TOTALS,
        transactions: null,
        lastUpdated: new Date().toISOString(),
      });
      setTotalBalance(0);
      setCategoryTotals(DEFAULT_CATEGORY_TOTALS);
      setTransactions([]);
      try {
        localStorage.removeItem(cacheKeyFor(user.uid));
      } catch {
        // ignore storage errors
      }
      return true;
    } catch (err) {
      console.error("Failed to reset financial data:", err);
      return false;
    }
  }, [user]);

  const updateProfileData = useCallback(
    async (details) => {
      if (!user?.uid) return false;
      try {
        await update(ref(rtdb, `users/${user.uid}`), {
          ...details,
          updatedAt: new Date().toISOString(),
        });
        setUserProfile((prev) => ({ ...prev, ...details }));
        return true;
      } catch (err) {
        console.error("Failed to update profile data:", err);
        return false;
      }
    },
    [user]
  );

  const saveOnboardingDetails = useCallback(
    async ({ name, avatar, initialBalance, goal, mobile, panCard, aadhaar, contact }) => {
      if (!user?.uid) return false;
      try {
        const parsedBalance = Number(initialBalance) || 0;
        const updates = {
          name: name || userProfile.name || "FinVoice User",
          avatar: avatar || userProfile.avatar || 1,
          totalBalance: parsedBalance,
          initialBalance: parsedBalance,
          onboardingCompleted: true,
          updatedAt: new Date().toISOString(),
        };

        if (contact) updates.contact = contact;
        if (mobile) updates.mobile = mobile;
        if (panCard) updates.panCard = panCard;
        if (aadhaar) updates.aadhaar = aadhaar;

        await update(ref(rtdb, `users/${user.uid}`), updates);

        setTotalBalance(parsedBalance);
        setUserProfile((prev) => ({
          ...prev,
          name: updates.name,
          avatar: updates.avatar,
          mobile: updates.mobile || prev.mobile,
          panCard: updates.panCard || prev.panCard,
          aadhaar: updates.aadhaar || prev.aadhaar,
          onboardingCompleted: true,
          initialBalance: parsedBalance,
        }));

        if (goal?.title && Number(goal?.required) > 0) {
          await push(ref(rtdb, `users/${user.uid}/goals`), {
            title: goal.title,
            type: goal.type || "Others",
            plan: goal.plan || "Individual",
            required: parseFloat(goal.required),
            createdAt: new Date().toISOString(),
          });
        }

        return true;
      } catch (err) {
        console.error("Failed to save onboarding details:", err);
        return false;
      }
    },
    [user, userProfile]
  );

  const openAssistantWithQuery = useCallback((query) => {
    setAssistantPreloadQuery(query);
    setIsAssistantOpen(true);
  }, []);

  const openIntakeSheet = useCallback((tab = "text") => {
    setIntakeDefaultTab(tab);
    setIsIntakeOpen(true);
  }, []);

  const value = {
    loading,
    isSynced,
    totalBalance,
    categoryTotals,
    transactions,
    recentTransactions: transactions.slice(0, 25),
    incomeTransactions,
    totalIncomeAmount,
    goals,
    userProfile,
    totalSavingsAmount,
    totalExpensesAmount,
    totalSpendingsAmount,
    totalSpendings,
    topExpenseCategory,
    processTransaction,
    processBatchTransactions,
    addGoal,
    updateGoal,
    removeGoal,
    resetFinancialData,
    updateProfileData,
    saveOnboardingDetails,
    isOnboardingOpen,
    setIsOnboardingOpen,
    isIntakeOpen,
    setIsIntakeOpen,
    intakeDefaultTab,
    setIntakeDefaultTab,
    openIntakeSheet,
    isAssistantOpen,
    setIsAssistantOpen,
    assistantPreloadQuery,
    setAssistantPreloadQuery,
    openAssistantWithQuery,
  };

  return (
    <FinancialDataContext.Provider value={value}>
      {children}
    </FinancialDataContext.Provider>
  );
};

export const useFinancialData = () => {
  const context = useContext(FinancialDataContext);
  if (!context) {
    throw new Error(
      "useFinancialData must be used within a FinancialDataProvider"
    );
  }
  return context;
};
