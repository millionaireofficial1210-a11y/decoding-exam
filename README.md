# Decoding Exam AI — Telegram Bot (Vercel Deploy Guide)

Netlify ka token khatam ho gaya, isliye yeh same bot ab **Vercel** ke liye convert kar diya hai. Vercel ka free tier alag account/limits use karta hai.

## STEP 1 — Naya Telegram Bot banao (agar pehle se nahi hai)

1. Telegram pe **@BotFather** search karo
2. `/newbot` bhejo, naam aur username do (username `Bot` se end hona chahiye)
3. Token milega jaisa: `123456789:ABCdefGHIjklMNOpqrSTUvwxYZ` — save kar lo

## STEP 2 — Anthropic API Key

1. console.anthropic.com pe login/signup
2. **API Keys → Create Key** — key copy kar lo

## STEP 3 — Vercel pe Deploy karo

1. **vercel.com** pe jao, account banao (GitHub se signup karna sabse easy hai)
2. Dashboard mein **"Add New" → "Project"**
3. Agar GitHub connected hai: yeh folder GitHub repo mein upload karo, fir Vercel se wahi repo import karo
4. Agar GitHub nahi use karna: Vercel CLI bhi available hai, lekin mobile pe GitHub method easiest hai

### Mobile-friendly tarika (GitHub ke through):
1. GitHub app/website pe naya repo banao (e.g. `decoding-exam-bot`)
2. Is folder ki saari files us repo mein upload karo (GitHub website pe "Add file → Upload files" se directly ho jaata hai, drag-drop se)
3. Vercel dashboard mein "Add New Project" → apna GitHub account connect karo → wahi repo select karo → "Deploy"
4. 1-2 minute mein deploy ho jaayega, URL milega: `https://decoding-exam-bot.vercel.app`

## STEP 4 — Environment Variables add karo

Vercel dashboard → tumhara project → **Settings → Environment Variables**

Add karo:
| Key | Value |
|---|---|
| `TELEGRAM_BOT_TOKEN` | BotFather wala token |
| `ANTHROPIC_API_KEY` | Anthropic wali key |

Save karne ke baad **Deployments tab → latest deployment → "..." menu → Redeploy** zaroor karo.

## STEP 5 — Webhook set karo (sabse zaroori step)

Phone browser mein yeh URL kholo (apni values daal kar):

```
https://api.telegram.org/bot<TELEGRAM_TOKEN>/setWebhook?url=https://<YOUR_VERCEL_SITE>.vercel.app/api/telegram-webhook
```

Example:
```
https://api.telegram.org/bot123456789:ABCdef.../setWebhook?url=https://decoding-exam-bot.vercel.app/api/telegram-webhook
```

`"ok":true` aana chahiye response mein. ✅

### Webhook verify karne ke liye:
```
https://api.telegram.org/bot<TELEGRAM_TOKEN>/getWebhookInfo
```

## STEP 6 — Test karo

1. Apne bot ko Telegram pe search karo
2. `/start` bhejo
3. `/quiz` bhejo
4. Koi doubt type karo

## Netlify vs Vercel — kya farak hai code mein

- Netlify: function `netlify/functions/` folder mein, `exports.handler` format
- Vercel: function `api/` folder mein, `module.exports = async function handler(req, res)` format
- File ka naam hi route ban jaata hai Vercel mein: `api/telegram-webhook.js` → `/api/telegram-webhook`

## Troubleshooting

- **"Network error" phir se aaye** → Step 5 (webhook) dobara karo, URL mein typo check karo
- **Function logs dekhne ke liye** → Vercel dashboard → project → "Logs" tab (realtime errors yahan dikhte hain)
- **Env vars kaam nahi kar rahe** → Redeploy zaroor karo, bina redeploy ke naye env vars apply nahi hote
