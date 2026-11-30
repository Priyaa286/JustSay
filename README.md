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
| `Ravi balance evvalavu?` | Customer balance |
| `Who owes me money?` | All pending balances and total |
| `Remind Ravi tomorrow` | Saved reminder with a WhatsApp message you choose to send |
| `Sugar stock illa, 10 kg order pannu` | Adds to the restock list |
| `What should I order?` | Reads the restock list |
| `Sugar vandhuduchu` | Marks the item restocked |

Reminders are never sent automatically. The restock list holds what you say is needed; it does not count stock from sales.
Without a key, understanding is limited to simple phrases like the ones above and Latin-script spelling for most words.

---

## Project history

The base ledger (voice entry of credit and payments) was first built on 2–4 October 2026 for
Build Fast with AI: AI Build Challenge 2026 (PS-06) by team Creative Compilers.
Added on 30 November 2026: balance queries, payment reminders, restock list, typed commands,
keyless mode, and the one-command Docker setup. The commit history shows each change.

---

## Local development (without Docker)

```bash
(cd ai && npm ci)
(cd server && npm ci && cp .env.example .env && npx prisma migrate deploy && node prisma/seed.js && npm run dev)
(cd client && npm ci && npm run dev)     # second terminal, open http://localhost:5173
(cd server && npm test)                  # command-understanding tests
```

---

## Project Overview

**JustSay** is a voice-first digital ledger designed for street vendors, small shopkeepers, and local businesses who regularly manage credit and payment transactions.

Instead of stopping to type every transaction, users can simply **speak naturally in Tamil or Tanglish**. JustSay processes the voice input, understands the transaction, extracts the relevant information, and updates the customer's ledger.

### Core Interaction

**Speak → Understand → Record**

For example:

> "Ravi bought vegetables for 200 on credit."

JustSay can identify:

```json
{
  "customer": "Ravi",
  "amount": 200,
  "type": "credit",
  "description": "Vegetables"
}
```

The structured transaction is then validated and stored in the customer's ledger.

---

## Why We Created JustSay

Many street vendors and small shopkeepers still manage customer credit and payment records using:

* Memory
* Paper notebooks
* Manual calculations
* Informal verbal records

This can make it difficult to maintain accurate records when there are many customers and frequent transactions.

Traditional digital ledger applications can also require typing and multiple interactions, which may be inconvenient for a vendor who is serving customers at the same time.

**JustSay addresses this by making voice the primary interaction method.**

A vendor can speak a transaction naturally while continuing their work, allowing the system to convert the spoken information into a structured digital record.

The project focuses on making AI-powered digital bookkeeping more accessible through **regional-language voice interaction**, particularly for Tamil-speaking small businesses.

---

## Key Features

### Voice-Based Transaction Entry

Users can record transactions through natural voice input instead of typing.

### Tamil and Tanglish Support

The AI pipeline is designed to handle Tamil and Tanglish-style conversational input.

### AI-Powered Speech Recognition

Voice input is converted into text using **Whisper Large-v3** through Groq.

### Intelligent Transaction Extraction

The language model extracts important transaction fields such as:

* Customer name
* Amount
* Transaction type
* Description
* Relevant transaction details

### Automatic Credit and Payment Classification

The system identifies whether the transaction represents a **Credit** or **Payment**.

### Customer-Wise Ledgers

Each customer has an individual ledger containing their transaction history and current balance.

### Transaction History

Users can review previous transactions associated with each customer.

### Draft Review and Correction

Before final confirmation, extracted transactions can be reviewed and corrected.

### Clarification Handling

If important information is missing or unclear, JustSay can request clarification before recording the transaction.

### Balance Queries, Reminders and Restocking

Ask who owes what, save payment reminders, and keep an order list.

### Voice and Text Feedback

The application provides understandable feedback after processing a transaction.

---

# System Architecture

```text
                    User
                      |
                      v
             React + Vite Client
                  (client/)
                      |
                      | REST API
                      v
             Node.js + Express
                  (server/)
                      |
          +-----------+-----------+
          |                       |
          v                       v
    AI Pipeline              Prisma ORM
       (ai/)                     |
          |                      v
     +----+----+              SQLite
     |         |
     v         v
 Whisper    GPT-OSS
Large-v3     120B
     |         |
     +----+----+
          |
          v
 Structured Transaction
          |
          v
     Zod Validation
          |
          v
     Customer Ledger
```

---

# AI Pipeline

JustSay separates the AI processing pipeline from the main backend.

### 1. Speech-to-Text

The user's voice input is processed using:

**Whisper Large-v3**

The model converts spoken Tamil/Tanglish input into text.

### 2. Language Understanding

The transcript is passed to:

**GPT-OSS 120B (openai/gpt-oss-120b)**

The model interprets the user's intent and extracts the transaction details.

### 3. Structured Extraction

The unstructured conversational input is converted into structured transaction data.

Example:

```json
{
  "customer": "Ravi",
  "amount": 200,
  "type": "credit",
  "description": "Vegetables"
}
```

### 4. Schema Validation

The extracted data is validated using **Zod** before it is passed to the backend.

This helps ensure that the transaction follows the expected structure.

### 5. Database Storage

After validation and confirmation, the transaction is stored using **Prisma ORM** with a **SQLite** database.

---

# Technologies Used

| Layer                  | Technology       |
| ---------------------- | ---------------- |
| Frontend               | React            |
| Build Tool             | Vite             |
| Styling                | CSS              |
| Backend                | Node.js          |
| API Framework          | Express.js       |
| AI Pipeline            | Node.js          |
| Speech Recognition     | Whisper Large-v3 |
| Language Model         | GPT-OSS 120B     |
| AI Inference           | Groq API         |
| Validation             | Zod              |
| ORM                    | Prisma           |
| Database               | SQLite           |
| API Communication      | REST API         |
| Version Control        | Git + GitHub     |
| Frontend Deployment    | Vercel           |
| Application Deployment | Render           |

---

# Project Structure

```text
JustSay/
│
├── ai/                              # AI Pipeline
│   ├── src/
│   │   ├── index.js                 # AI engine entry point
│   │   ├── services/                # Groq Whisper and LLM services
│   │   ├── prompts/                 # Tamil and Tanglish prompts
│   │   ├── schemas/                 # Zod transaction schemas
│   │   └── utils/                   # Audio preprocessing and normalization
│   ├── tests/                       # AI pipeline tests
│   └── package.json                 # AI dependencies
│
├── client/                          # React + Vite Frontend
│   ├── src/
│   │   ├── App.jsx                  # Main application view
│   │   ├── index.css                # Terracotta and cream design system
│   │   ├── main.jsx                 # React entry point
│   │   ├── components/
│   │   │   ├── Header.jsx
│   │   │   ├── VoiceRecorder.jsx
│   │   │   ├── PendingTransactionCard.jsx
│   │   │   ├── ClarifyCard.jsx
│   │   │   ├── CorrectionModal.jsx
│   │   │   ├── NewCustomerCard.jsx
│   │   │   ├── CustomerList.jsx
│   │   │   └── CustomerLedger.jsx
│   │   └── services/
│   │       └── api.js               # Backend API client
│   ├── vercel.json                  # SPA routing configuration
│   └── package.json                 # Frontend dependencies
│
├── server/                          # Node.js + Express Backend
│   ├── prisma/
│   │   ├── schema.prisma            # Database schema
│   │   ├── seed.js                  # Database seeding
│   ├── src/
│   │   ├── server.js                # Server entry point
│   │   ├── app.js                   # Express configuration
│   │   ├── config/                  # Environment configuration
│   │   ├── controllers/             # API handlers
│   │   ├── routes/                  # API routes
│   │   ├── services/                # Business logic
│   │   ├── middleware/              # Upload and error middleware
│   │   ├── utils/                   # API response utilities
│   │   └── validators/               # Input validation
│   └── package.json                 # Backend dependencies
│
└── README.md                        # Project documentation
```

---

# Application Workflow

```text
User speaks
     |
     v
Voice Recorder
     |
     v
Audio sent to Backend
     |
     v
Whisper Large-v3
     |
     v
Tamil/Tanglish Transcript
     |
     v
GPT-OSS 120B
     |
     v
Transaction Extraction
     |
     v
Zod Validation
     |
     v
Draft Transaction
     |
     +-----> Correction / Clarification
     |
     v
User Confirmation
     |
     v
Prisma ORM
     |
     v
SQLite Database
     |
     v
Customer Ledger Updated
```

---

# Example Workflow

### User Input

```text
"Ravi bought vegetables for 200 on credit."
```

### Speech Recognition

```text
Ravi bought vegetables for 200 on credit.
```

### AI Extraction

```json
{
  "customer": "Ravi",
  "amount": 200,
  "type": "credit",
  "description": "Vegetables"
}
```

### Validation

The extracted transaction is checked against the defined Zod schema.

### Confirmation

The user can review the generated transaction before saving it.

### Storage

The confirmed transaction is stored in the customer's ledger.

---

## AI Pipeline

The AI pipeline is integrated with the backend through the project's AI services.

The main entry point is:

```text
ai/src/index.js
```

It exposes the core AI functionality used for speech transcription and transaction extraction.

---

# API Structure

The backend provides REST endpoints for the application's core functionality.

```text
/api/voice
/api/customers
/api/ledger
```

### Voice API

Handles voice transaction processing and communication with the AI pipeline.

### Customers API

Handles customer creation and customer information.

### Ledger API

Handles transaction records and customer ledger information.

---

# Design

JustSay uses a **terracotta and cream** visual design system inspired by the project's focus on accessibility, simplicity, and local business environments.

The interface is designed around a simple interaction model:

```text
Speak
  ↓
Review
  ↓
Confirm
  ↓
Ledger Updated
```

The goal is to minimize typing and unnecessary navigation.

---

# Deployment

The project supports separate deployment of the frontend and backend.

### Frontend

The React + Vite client is deployed as a **Render Static Site** (or Vercel).

### Backend

The Node.js + Express application is deployed as a **Render Web Service**.

### Current Project

**Live Application:**

https://justsay-ledger.onrender.com

**GitHub Repository:**

https://github.com/Priyaa286/JustSay

**Demo Video:**

https://drive.google.com/file/d/1sv4qNjTjuANfdoBKQ9h1FjF-kNTPkCJX/view?usp=sharing

---

# Evaluation Approach

JustSay evaluates the AI pipeline based on its ability to convert natural voice input into structured transaction information.

The key fields include:

| Field       | Purpose                          |
| ----------- | -------------------------------- |
| Customer    | Identifies the customer          |
| Amount      | Extracts the transaction amount  |
| Type        | Identifies Credit or Payment     |
| Description | Captures the transaction context |

The structured output is validated using Zod before being used by the application.

The system is designed to handle natural Tamil and Tanglish-style transaction descriptions rather than requiring users to follow a fixed command format.

---

# Future Scope

Potential extensions include:

* Support for additional Indian languages
* Mobile and Progressive Web App support
* Automatic sending of payment reminders
* Business analytics and dashboards
* Daily and monthly financial reports
* Improved multilingual voice feedback
* Digital payment integration
* Cloud synchronization
* Multi-user business accounts
* Offline-first transaction recording
* Personalized business insights

---

# Vision

> **No typing. No complicated bookkeeping. Just speak.**

JustSay aims to make everyday financial record-keeping simpler by allowing small businesses to interact with their digital ledger using natural voice.
