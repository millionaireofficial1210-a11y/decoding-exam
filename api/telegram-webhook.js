// Decoding Exam AI — Telegram Bot Webhook Handler (Vercel version)
const TELEGRAM_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
const TELEGRAM_API = `https://api.telegram.org/bot${TELEGRAM_TOKEN}`;

const sessions = {};

async function sendMessage(chatId, text) {
  await fetch(`${TELEGRAM_API}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text: text, parse_mode: "Markdown" })
  });
}

async function sendTyping(chatId) {
  await fetch(`${TELEGRAM_API}/sendChatAction`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, action: "typing" })
  });
}

async function askClaude(systemPrompt, userPrompt, maxTokens = 1024) {
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01"
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-6",
      max_tokens: maxTokens,
      system: systemPrompt,
      messages: [{ role: "user", content: userPrompt }]
    })
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.message || "Claude API error");
  return data.content.map(c => c.text || "").join("");
}

const DOUBT_SYSTEM_PROMPT = `Tum "Decoding Exam AI" ho — ek bilingual (Hindi+English mix) doubt-solving assistant for Indian competitive exam students (RRB NTPC, SSC, UPSC, UP Police, etc.)

Rules:
- Hinglish mein jawab do (jaise students aapas mein baat karte hain), unless student pure English mein poochta hai
- Clear, step-by-step explanation do
- Agar General Studies/Current Affairs/Reasoning/Math ka sawal hai, accurate aur exam-relevant jawab do
- Short aur to-the-point raho — Telegram message hai, lamba essay mat likho (max ~150-200 words)
- Agar sawal exam se related nahi hai, politely bata do ki tum exam doubts ke liye ho
- Encouraging tone rakho, students ko demotivate mat karo`;

const QUIZ_SYSTEM_PROMPT = `You are a question setter for RRB NTPC competitive exam. Generate exactly 1 multiple-choice question (General Studies, Current Affairs, Reasoning, or Math — vary randomly).

Return ONLY valid JSON, no markdown fences, no extra text:
{
  "question": "question text",
  "options": ["A) ...", "B) ...", "C) ...", "D) ..."],
  "answer": 0,
  "explanation": "short explanation in Hinglish"
}`;

async function handleStart(chatId) {
  await sendMessage(chatId,
    `👋 *Namaste! Welcome to Decoding Exam AI*\n\n` +
    `Main tumhari competitive exam preparation mein help karunga (RRB NTPC, SSC, UPSC, UP Police, etc.)\n\n` +
    `*Kya kar sakte ho:*\n` +
    `📝 /quiz — Practice question lo\n` +
    `❓ Koi bhi doubt seedha type karo — main jawab dunga\n\n` +
    `Try karo: "Bharat ke rashtrapati kaun hain?" ya "/quiz"`
  );
}

async function handleQuiz(chatId) {
  await sendTyping(chatId);
  try {
    const raw = await askClaude(QUIZ_SYSTEM_PROMPT, "Generate 1 RRB NTPC question now.", 600);
    const clean = raw.replace(/```json|```/g, "").trim();
    const q = JSON.parse(clean);
    sessions[chatId] = { pendingAnswer: q.answer, explanation: q.explanation, question: q.question };
    const optsText = q.options.join("\n");
    await sendMessage(chatId, `📝 *Quiz Time!*\n\n${q.question}\n\n${optsText}\n\nReply karo A, B, C, ya D 👇`);
  } catch (err) {
    await sendMessage(chatId, `❌ Quiz generate nahi hua. Dobara try karo /quiz se.\n\n_Error: ${err.message}_`);
  }
}

async function handleQuizAnswer(chatId, text) {
  const session = sessions[chatId];
  const letterMap = { A: 0, B: 1, C: 2, D: 3 };
  const letter = text.trim().toUpperCase()[0];
  const userIdx = letterMap[letter];
  if (userIdx === undefined) return false;
  const correct = userIdx === session.pendingAnswer;
  await sendMessage(chatId, `${correct ? "✅ *Sahi Jawab!*" : "❌ *Galat!*"}\n\n💡 ${session.explanation}\n\nAur practice ke liye /quiz bhejo.`);
  delete sessions[chatId];
  return true;
}

async function handleDoubt(chatId, text) {
  await sendTyping(chatId);
  try {
    const answer = await askClaude(DOUBT_SYSTEM_PROMPT, text, 500);
    await sendMessage(chatId, answer);
  } catch (err) {
    await sendMessage(chatId, `❌ Kuch gadbad ho gayi. Dobara try karo.\n\n_Error: ${err.message}_`);
  }
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(200).send("Bot webhook is live.");
    return;
  }
  if (!TELEGRAM_TOKEN || !ANTHROPIC_API_KEY) {
    console.error("Missing env vars: TELEGRAM_BOT_TOKEN or ANTHROPIC_API_KEY");
    res.status(200).send("OK");
    return;
  }
  try {
    const update = req.body;
    const message = update.message;
    if (!message || !message.text) {
      res.status(200).send("OK");
      return;
    }
    const chatId = message.chat.id;
    const text = message.text.trim();
    if (text === "/start") {
      await handleStart(chatId);
    } else if (text === "/quiz") {
      await handleQuiz(chatId);
    } else if (sessions[chatId]) {
      const wasQuizAnswer = await handleQuizAnswer(chatId, text);
      if (!wasQuizAnswer) await handleDoubt(chatId, text);
    } else {
      await handleDoubt(chatId, text);
    }
    res.status(200).send("OK");
  } catch (err) {
    console.error("Webhook error:", err);
    res.status(200).send("OK");
  }
};
