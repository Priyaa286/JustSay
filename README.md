# JustSay

### A Voice-First Digital Ledger for Small Businesses

[![React](https://img.shields.io/badge/Frontend-React-61DAFB?logo=react\&logoColor=white)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Build-Vite-646CFF?logo=vite\&logoColor=white)](https://vite.dev/)
[![Node.js](https://img.shields.io/badge/Backend-Node.js-339933?logo=node.js\&logoColor=white)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/API-Express-000000?logo=express\&logoColor=white)](https://expressjs.com/)
[![SQLite](https://img.shields.io/badge/Database-SQLite-003B57?logo=sqlite\&logoColor=white)](https://www.sqlite.org/)
[![Prisma](https://img.shields.io/badge/ORM-Prisma-2D3748?logo=prisma\&logoColor=white)](https://www.prisma.io/)
[![Groq](https://img.shields.io/badge/AI-Groq-orange)](https://groq.com/)
[![GitHub](https://img.shields.io/badge/Code-GitHub-181717?logo=github\&logoColor=white)](https://github.com/)

---

## Run it (one command)

```bash
docker compose up --build
```

Open **http://localhost:3000**. No `.env` file or API key is needed.

| | Without a key | With `GROQ_API_KEY` |
|---|---|---|
| Typed commands | Yes (built-in rules) | Yes (balance, reminder, restock by rules; ledger entries by GPT-OSS 120B) |
| Microphone | Shows "Voice key not set" and uses the browser's speech recognition (Chrome or Edge, needs internet; audio goes to the browser vendor's service) | Yes (Whisper Large-v3) |

To use Whisper for voice, copy `.env.example` to `.env`, set `GROQ_API_KEY`, and run the command again.
Browsers allow the microphone only on `localhost` or `https`.
`docker compose down -v` resets the data.

### Try these

| Command | Result |
|---|---|
| `Ravi ku 50 rupees paal packet add pannu` | Credit entry, waits for Confirm |
| `Mani 100 rupees kuduthutaan` | Payment entry, waits for Confirm |
