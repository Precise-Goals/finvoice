/**
 * FinVoice Grounded Financial Advisor Engine (Gemini 3.8 Flash + Function Calling + RAG)
 * Combines live Realtime Database state with exact Cloud Run / isomorphic cash-flow forecasts.
 */
import { callGeminiGenerateContent, getGeminiFlashModel } from "./geminiService.js";
import { computeCashFlowForecast } from "./forecastEngine.js";

const ALL_CATEGORIES = [
  "food",
  "medical",
  "education",
  "travel",
  "shopping",
  "utilities",
  "others",
];

export const formatINR = (amount) => {
  const num = Number(amount || 0);
  return `₹${num.toLocaleString("en-IN")}`;
};

export const buildFinancialKnowledgeBase = (financialData, userProfile = {}) => {
  const {
    totalBalance = 0,
    categoryTotals = {},
    goals = [],
    recentTransactions = [],
    totalIncomeAmount = 0,
    totalSavingsAmount = 0,
    totalExpensesAmount = 0,
    totalSpendingsAmount = 0,
    totalSpendings = 0,
    topExpenseCategory = { category: "others", amount: 0 },
  } = financialData || {};

  const vitalsChunk = `[FINANCIAL VITALS & LIQUIDITY]
- Current Total Account Balance: ${formatINR(totalBalance)}
- Cumulative Income Credited: ${formatINR(totalIncomeAmount)}
- Cumulative Savings Deposited: ${formatINR(totalSavingsAmount)}
- Cumulative Categorized Expenses: ${formatINR(totalExpensesAmount)}
- Cumulative General Spending: ${formatINR(totalSpendingsAmount)}
- Total Outflow: ${formatINR(totalSpendings)}
- Net Financial Health: ${
    totalBalance > 20000
      ? "Healthy liquidity buffer available"
      : totalBalance > 5000
      ? "Moderate liquidity; maintain disciplined budgeting"
      : "Low liquidity; prioritize essential expenses and savings"
  }`;

  const catSum =
    ALL_CATEGORIES.reduce((s, c) => s + Number(categoryTotals[c] || 0), 0) || 1;
  const catLines = ALL_CATEGORIES.map((c) => {
    const val = Number(categoryTotals[c] || 0);
    return `- ${c.charAt(0).toUpperCase() + c.slice(1)}: ${formatINR(val)} (${Math.round((val / catSum) * 100)}%)`;
  }).join("\n");

  const categoryChunk = `[EXPENDITURE BREAKDOWN BY CATEGORY]
${catLines}
- Top Expense Drain: ${(topExpenseCategory.category || "others").toUpperCase()} at ${formatINR(
    topExpenseCategory.amount || 0
  )}`;

  let goalsChunk = `[MILESTONE GOALS] (Total: ${goals.length})\n`;
  if (!goals.length) {
    goalsChunk += "- No active goals configured.";
  } else {
    goals.forEach((g, idx) => {
      goalsChunk += `${idx + 1}. "${g.title}" (${g.type} / ${g.plan}) — Target: ${formatINR(
        g.required
      )}, Progress: ${g.progressPercent}%, Gap: ${formatINR(g.remainingAmount)}, Status: ${
        g.isAchieved ? "ACHIEVED" : "IN PROGRESS"
      }\n`;
    });
  }

  let txChunk = `[RECENT TRANSACTIONS] (Latest ${Math.min(10, recentTransactions.length)})\n`;
  if (!recentTransactions.length) {
    txChunk += "- No transactions recorded yet.";
  } else {
    recentTransactions.slice(0, 10).forEach((tx, idx) => {
      const isInflow =
        tx.direction === "inflow" ||
        tx.type === "income" ||
        tx.type === "savings" ||
        tx.type === "earnings";
      const sign = isInflow ? "+" : "-";
      const dateStr =
        tx.date ||
        (tx.timestamp ? new Date(tx.timestamp).toLocaleDateString("en-IN") : "Recent");
      txChunk += `${idx + 1}. [${dateStr}] ${sign}${formatINR(tx.amount)} | ${String(
        tx.type || "expense"
      ).toUpperCase()} | ${tx.category ? tx.category.toUpperCase() : "GENERAL"} | "${
        tx.description || tx.voiceTranscript || "Transaction"
      }"\n`;
    });
  }

  const profileChunk = `[USER PROFILE]
- Name: ${userProfile.name || "FinVoice Member"}
- Preferred Currency: Indian Rupee (INR ₹)`;

  return { vitalsChunk, categoryChunk, goalsChunk, txChunk, profileChunk };
};

export const detectQueryIntent = (queryText = "") => {
  const q = queryText.toLowerCase();
  if (/forecast|predict|runway|projection|next month|30 days|60 days|90 days|अनुमान|भविष्य/.test(q)) {
    return "FORECAST";
  }
  if (/goal|target|emergency|gold|real estate|stock|achieve|afford|buy|milestone|लक्ष्य|ध्येय|सोने/.test(q)) {
    return "GOALS";
  }
  if (/expense|spend|spent|cost|food|grocery|medical|travel|shopping|utilities|rent|bill|खर्च|खाना|दवा|जेवण/.test(q)) {
    return "EXPENSES";
  }
  if (/balance|saved|saving|income|salary|money|cash|बैलेंस|पैसे|बचत|शिल्लक/.test(q)) {
    return "BALANCE";
  }
  if (/sip|invest|mutual fund|fd|wealth|गुंतवणूक|निवेश/.test(q)) {
    return "INVESTMENT";
  }
  return "GENERAL_ADVISORY";
};

export const retrieveRAGContext = (queryText, financialData, userProfile) => {
  const kb = buildFinancialKnowledgeBase(financialData, userProfile);
  const intent = detectQueryIntent(queryText);

  const ordered =
    intent === "GOALS"
      ? [kb.profileChunk, kb.goalsChunk, kb.vitalsChunk, kb.categoryChunk, kb.txChunk]
      : intent === "EXPENSES"
      ? [kb.profileChunk, kb.categoryChunk, kb.vitalsChunk, kb.txChunk, kb.goalsChunk]
      : [kb.profileChunk, kb.vitalsChunk, kb.goalsChunk, kb.categoryChunk, kb.txChunk];

  return {
    intent,
    contextText: ordered.join("\n\n"),
    groundTruthData: {
      totalBalance: financialData?.totalBalance || 0,
      goalsCount: (financialData?.goals || []).length,
      topExpense: financialData?.topExpenseCategory?.category || "none",
    },
  };
};

// Gemini 3.8 Flash tool declarations for grounded function calling
const ADVISOR_TOOLS = [
  {
    functionDeclarations: [
      {
        name: "getAccountSummary",
        description: "Get the user's live INR balance, total income, savings, and spending.",
        parameters: { type: "OBJECT", properties: {} },
      },
      {
        name: "getCategorySpending",
        description: "Get spending totals for all 7 categories or a specific category.",
        parameters: {
          type: "OBJECT",
          properties: {
            category: {
              type: "STRING",
              enum: ALL_CATEGORIES,
              description: "Optional category name.",
            },
          },
        },
      },
      {
        name: "getGoalsGapAnalysis",
        description: "Get exact progress percentages and remaining INR gaps for all user goals.",
        parameters: { type: "OBJECT", properties: {} },
      },
      {
        name: "getCashFlowForecast",
        description: "Compute exact cash-flow projection (p10/p50/p90), safe daily spend, runway days, and goal ETAs.",
        parameters: {
          type: "OBJECT",
          properties: {
            horizonDays: {
              type: "INTEGER",
              description: "Number of days ahead to forecast (7 to 90). Defaults to 30.",
            },
          },
        },
      },
    ],
  },
];

const executeToolCall = (name, args, financialData) => {
  if (name === "getAccountSummary") {
    return {
      totalBalance: Number(financialData?.totalBalance || 0),
      totalIncome: Number(financialData?.totalIncomeAmount || 0),
      totalSavings: Number(financialData?.totalSavingsAmount || 0),
      totalSpendings: Number(financialData?.totalSpendings || 0),
      transactionCount: (financialData?.transactions || []).length,
    };
  }
  if (name === "getCategorySpending") {
    const totals = financialData?.categoryTotals || {};
    if (args?.category) {
      return {
        category: args.category,
        spentINR: Number(totals[args.category] || 0),
      };
    }
    return {
      categories: totals,
      topCategory: financialData?.topExpenseCategory || { category: "others", amount: 0 },
    };
  }
  if (name === "getGoalsGapAnalysis") {
    return {
      goals: (financialData?.goals || []).map((g) => ({
        title: g.title,
        type: g.type,
        requiredINR: g.required,
        progressPercent: g.progressPercent,
        remainingINR: g.remainingAmount,
        isAchieved: g.isAchieved,
      })),
    };
  }
  if (name === "getCashFlowForecast") {
    const fc = computeCashFlowForecast({
      totalBalance: financialData?.totalBalance || 0,
      transactions: financialData?.transactions || [],
      goals: financialData?.goals || [],
      horizonDays: args?.horizonDays || 30,
    });
    return {
      horizonDays: fc.horizonDays,
      projectedEndBalance: fc.projectedEndBalance,
      projectedP10: fc.projectedP10,
      projectedP90: fc.projectedP90,
      dailyNetVelocity: fc.dailyNetVelocity,
      safeDailySpend: fc.safeDailySpend,
      runwayDays: fc.runwayDays,
      goalProjections: fc.goalProjections,
    };
  }
  return { error: `Unknown tool: ${name}` };
};

export const buildSystemPrompt = (contextText) =>
  `You are FinVoice AI, a grounded personal finance assistant for Indian users powered by Gemini 3.8 Flash.
Always reply in the exact same language as the user's message (English, Hindi, Marathi, Hinglish, Bengali, Tamil, Telugu, etc.).
Use ONLY exact INR figures from the live context below or from tool calls. Never fabricate balances, goals, or forecasts.
Keep replies concise, structured with clean bullet points, and actionable.

${contextText}`;

/**
 * Ask FinVoice Assistant using Gemini 3.8 Flash with live RAG + function calling + optional multimodal attachment.
 */
export const askFinVoiceAssistant = async ({
  query,
  history = [],
  financialData,
  userProfile = {},
  mediaPart = null,
}) => {
  const cleanQuery = (query || "").trim();
  const { intent, contextText, groundTruthData } = retrieveRAGContext(
    cleanQuery,
    financialData,
    userProfile
  );

  const contents = [];
  for (const msg of history.slice(-6)) {
    if (!msg?.text) continue;
    contents.push({
      role: msg.sender === "user" ? "user" : "model",
      parts: [{ text: String(msg.text) }],
    });
  }

  const userParts = [];
  if (mediaPart?.data && mediaPart?.mimeType) {
    userParts.push({
      inlineData: { mimeType: mediaPart.mimeType, data: mediaPart.data },
    });
  }
  userParts.push({
    text: cleanQuery || "Analyze this attached financial document or image in context of my live balance and goals.",
  });
  contents.push({ role: "user", parts: userParts });

  const model = getGeminiFlashModel();
  const systemInstruction = buildSystemPrompt(contextText);
  const toolCallsUsed = [];

  let response = await callGeminiGenerateContent({
    model,
    systemInstruction,
    contents,
    tools: ADVISOR_TOOLS,
  });

  // Handle up to 2 function-calling round trips
  for (let round = 0; round < 2; round += 1) {
    const modelParts = response?.candidates?.[0]?.content?.parts || [];
    const fnCalls = modelParts.filter((p) => p.functionCall);
    if (!fnCalls.length) break;

    contents.push({ role: "model", parts: modelParts });
    const responseParts = fnCalls.map((p) => {
      const { name, args } = p.functionCall;
      toolCallsUsed.push(name);
      const result = executeToolCall(name, args || {}, financialData);
      return {
        functionResponse: {
          name,
          response: { result },
        },
      };
    });
    contents.push({ role: "user", parts: responseParts });

    response = await callGeminiGenerateContent({
      model,
      systemInstruction,
      contents,
      tools: ADVISOR_TOOLS,
    });
  }

  const finalParts = response?.candidates?.[0]?.content?.parts || [];
  const reply = finalParts
    .filter((p) => typeof p.text === "string")
    .map((p) => p.text)
    .join("")
    .trim();

  const sourcesUsed = [
    `Balance: ${formatINR(groundTruthData.totalBalance)}`,
    `Goals: ${groundTruthData.goalsCount}`,
    `Top spend: ${String(groundTruthData.topExpense).toUpperCase()}`,
    ...toolCallsUsed.map((t) => `Tool: ${t}`),
  ];

  return {
    reply: reply || "I checked your live account data but could not generate a summary. Please rephrase your question.",
    intent,
    sourcesUsed,
    toolCallsUsed,
  };
};

export const getDynamicSuggestions = (financialData) => {
  const { totalBalance = 0, goals = [], topExpenseCategory = {} } = financialData || {};
  const suggestions = [];
  if (goals.length > 0) {
    suggestions.push(`Can I afford "${goals[0].title}" soon?`);
  } else {
    suggestions.push("How should I plan a ₹1,00,000 emergency fund?");
  }
  suggestions.push("Forecast my cash flow for the next 30 days");
  if (topExpenseCategory?.amount > 0) {
    suggestions.push(`How can I cut my ${topExpenseCategory.category} spending?`);
  } else {
    suggestions.push("Summarize my income and spending breakdown");
  }
  if (totalBalance > 10000) {
    suggestions.push("Where should I park my spare balance safely?");
  } else {
    suggestions.push("Give me a quick weekly savings plan");
  }
  return suggestions.slice(0, 4);
};

export const generateInstantInsights = (financialData) => {
  const { totalBalance = 0, totalSpendings = 0, goals = [], topExpenseCategory = {} } =
    financialData || {};
  const insights = [];
  if (topExpenseCategory?.amount > 0) {
    insights.push(
      `Highest spend is ${topExpenseCategory.category} (${formatINR(topExpenseCategory.amount)}).`
    );
  }
  if (goals.length > 0) {
    const g = goals[0];
    insights.push(
      `${g.title} is ${g.progressPercent}% funded (${formatINR(g.remainingAmount)} remaining).`
    );
  }
  if (totalSpendings > totalBalance && totalSpendings > 0) {
    insights.push("Outflows currently exceed your remaining balance.");
  }
  return insights;
};
