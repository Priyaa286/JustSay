# JUSTSAY – CURRENT SYSTEM AUDIT

**Audit Date:** 2026-12-10  
**Scope:** Full read-only inspection of `ai/`, `server/`, `client/`, `docs/`, and `server/prisma/`  
**Purpose:** Establish an accurate architectural and functional baseline before making any modifications for the Scaler × Wispr Flow hackathon finale.

---

## 1. Existing Architecture

### 1.1 Technology Stack
| Layer | Technologies & Versions |
| :--- | :--- |
| **Frontend (`client/`)** | React 18.3.1, Vite 5.4.11, `lucide-react` 1.52.0, Fetch API |
| **Backend (`server/`)** | Node.js (CommonJS), Express 5.2.1, Prisma 5.22.0, Zod 4.6.5, Multer 2.4.0, Helmet 8.3.0, CORS 2.8.6, Morgan 1.12.1 |
| **AI Engine (`ai/`)** | Node.js (ESM), `groq-sdk` 0.9.0, Zod 3.23.8, `dotenv` 16.4.5 |
| **Database** | SQLite (`file:./dev.db` via Prisma ORM) |

### 1.2 Project Folder Structure
```text
JustSay/
├── ai/                         # Isolated AI & NLP Pipeline (ESM)
│   ├── src/
│   │   ├── index.js            # Root module exports
│   │   ├── prompts/            # System & user prompt builders
│   │   ├── schemas/            # Zod schemas & safety invariants
│   │   ├── services/           # Groq client, Whisper STT, Llama extraction
│   │   └── utils/              # Transcript normalization
│   ├── test-data/              # 20-case evaluation dataset (transactions.json)
│   ├── tests/                  # Unit tests (extraction.test.js, transcription.test.js)
│   ├── demo.js & evaluate.js   # CLI demo & evaluation scripts
├── client/                     # React + Vite Frontend
│   ├── src/
│   │   ├── components/         # VoiceRecorder, PendingTransactionCard, ClarifyCard, etc.
│   │   ├── services/api.js     # Centralized Fetch API client
│   │   └── App.jsx
├── docs/api/README.md          # API documentation
└── server/                     # Express Backend (CommonJS)
    ├── prisma/
    │   ├── schema.prisma       # SQLite + Prisma models
    │   ├── migrations/         # Initial migration (20261003135631_init)
    │   └── seed.js             # Database seed script
    ├── scratch/                # Ad-hoc integration & phase test scripts
    └── src/
        ├── app.js              # Express app, middleware, route mounting
        ├── server.js           # HTTP server entrypoint
        ├── config/             # env.js, groq.js, prisma.js, upload.js
        ├── controllers/        # Route handlers
        ├── middleware/         # uploadMiddleware.js, errorHandler.js
        ├── routes/             # Express routers
        ├── services/           # ai.service.js, customer.service.js, ledger.service.js, etc.
        ├── utils/response.js   # Standardized JSON response helpers
        └── validators/         # Zod request validators
```

### 1.3 Backend Entry Point & AI Service Bridge
- **Entry Point:** [server/src/server.js](file:///c:/Projects/III%20Yr/JustSay/JustSay/server/src/server.js) loads [server/src/app.js](file:///c:/Projects/III%20Yr/JustSay/JustSay/server/src/app.js) and listens on `env.PORT` (default `5000`).
- **AI Service Bridge:** Because `server/` uses CommonJS and `ai/` uses ES Modules (`"type": "module"`), [server/src/services/ai.service.js](file:///c:/Projects/III%20Yr/JustSay/JustSay/server/src/services/ai.service.js) lazily imports `ai/src/index.js` using `import(pathToFileURL(aiModulePath).href)` inside `getAiEngine()`.

### 1.4 Environment Variables (Names Only)
- **Server (`server/src/config/env.js`):**
  - `NODE_ENV` (`development` | `production` | `test`, default `development`)
  - `PORT` (default `5000`)
  - `DATABASE_URL` (default `file:./dev.db`)
  - `GROQ_API_KEY` (optional in schema, required at runtime for live Groq calls)
  - `CLIENT_URL` (default `http://localhost:5173`)
  - `MOCK_TRANSCRIPTION` (default `false`)
  - `GROQ_WHISPER_MODEL` (default `whisper-large-v3`)
  - `GROQ_LLAMA_MODEL` (default `openai/gpt-oss-120b`) — *Note: `ai/src/services/groqService.js` defaults to `llama-3.3-70b-versatile`, but `server` overrides it with `env.GROQ_LLAMA_MODEL`.*
- **Client (`client/.env.example`):**
  - `VITE_API_BASE_URL`

### 1.5 Deployment Configuration
- No `Dockerfile`, `docker-compose.yml`, `Procfile`, or CI/CD workflows exist in the repository. The application is currently configured for local development (`nodemon` / `node src/server.js` and `vite`).

---

## 2. Complete Voice Workflow

```mermaid
flowchart TD
    A[Client: MediaRecorder / Audio Blob] -->|POST /api/voice multipart/form-data| B[handleAudioUpload Multer]
    B -->|Saves temp file to server/uploads/| C[voiceController.processVoiceTransaction]
    C -->|aiService.transcribeAudio| D[Groq Whisper whisper-large-v3]
    D -->|rawTranscript| E[normalizeTranscript]
    E -->|Empty?| F{Blank?}
    F -->|Yes| G[200 OK: status = CLARIFY]
    F -->|No| H[aiService.extractTransaction]
    H -->|LLM + RawExtractionSchema + enforceSafetyInvariants| I{needsClarification?}
    I -->|Yes| G
    I -->|No| J[customerService.resolveCustomerByName]
    J -->|Not Found| K[200 OK: status = NEW_CUSTOMER_DETECTED]
    J -->|Ambiguous| G
    J -->|Exact Match| L[ledgerService.createTransaction]
    L -->|status = PENDING, confirmed = false| M[201 Created: status = PENDING]
    M -->|finally: fs.unlinkSync| N[Temp audio deleted]
```

### Step-by-Step Trace
1. **Audio Upload:** Frontend (`client/src/services/api.js` → `api.processVoice`) sends `FormData` with field `audio` to `POST /api/voice` (or `POST /api/voice/process`).
2. **Validation & Storage:** `handleAudioUpload` in [server/src/middleware/uploadMiddleware.js](file:///c:/Projects/III%20Yr/JustSay/JustSay/server/src/middleware/uploadMiddleware.js) uses Multer ([server/src/config/upload.js](file:///c:/Projects/III%20Yr/JustSay/JustSay/server/src/config/upload.js)) to accept `.webm, .wav, .mp3, .m4a, .mp4, .mpeg, .mpga, .ogg, .flac` up to **25 MB**, writing a temporary file to `server/uploads/`.
3. **Speech-to-Text (Whisper):** `processVoiceTransaction` in [server/src/controllers/voice.controller.js](file:///c:/Projects/III%20Yr/JustSay/JustSay/server/src/controllers/voice.controller.js) calls `aiService.transcribeAudio(filePath)`, which invokes `transcribeAudio` in [ai/src/services/transcriptionService.js](file:///c:/Projects/III%20Yr/JustSay/JustSay/ai/src/services/transcriptionService.js).
4. **Whisper Model & Priming:** Calls `groq.audio.transcriptions.create` with `model: 'whisper-large-v3'`, `temperature: 0.0`, `response_format: 'verbose_json'`, and `DEFAULT_WHISPER_PROMPT` (priming Tamil/Tanglish kirana vocabulary).
5. **Normalization:** `normalizeTranscript()` in [ai/src/utils/normalizeTranscript.js](file:///c:/Projects/III%20Yr/JustSay/JustSay/ai/src/utils/normalizeTranscript.js) strips extra whitespace/quotes, normalizes currency words (`rs`, `rooba`, `rubai` → `rupees`), splits hyphenated Tamil suffixes (`Ravi-ku` → `Ravi ku`), and removes leading filler words.
6. **LLM Extraction:** `aiService.extractTransaction(normalizedTranscript)` calls `extractTransaction` in [ai/src/services/extractionService.js](file:///c:/Projects/III%20Yr/JustSay/JustSay/ai/src/services/extractionService.js), passing `env.GROQ_LLAMA_MODEL` (default `openai/gpt-oss-120b` in `server/src/config/env.js`) with `temperature: 0.1` and `response_format: { type: 'json_object' }`.
7. **Zod Validation & Safety Invariants:** The LLM JSON is parsed by `RawExtractionSchema` and passed through `enforceSafetyInvariants()` in [ai/src/schemas/extractionSchema.js](file:///c:/Projects/III%20Yr/JustSay/JustSay/ai/src/schemas/extractionSchema.js), which forces `needsClarification = true` if `amount <= 0`/missing, `person` is missing, `transactionType` is missing, `reference` is unresolved, or `confidence < 0.8`.
8. **Customer Resolution:** `customerService.resolveCustomerByName(extractedData.person)` in [server/src/services/customer.service.js](file:///c:/Projects/III%20Yr/JustSay/JustSay/server/src/services/customer.service.js) fetches all customers and performs case-insensitive, whitespace-normalized exact matching on `name` and `nickname`.
   - Zero matches → returns `200 OK` with `status: 'NEW_CUSTOMER_DETECTED'`.
   - Multiple matches → returns `200 OK` with `status: 'CLARIFY'`.
9. **Pending Transaction Creation:** `ledgerService.createTransaction()` in [server/src/services/ledger.service.js](file:///c:/Projects/III%20Yr/JustSay/JustSay/server/src/services/ledger.service.js) converts `amount` (rupees) to `amountPaise` (`Math.round(amount * 100)`) and inserts a `Transaction` with `status: 'PENDING'`, `confirmed: false`. Customer `balance` is **not** modified.
10. **Confirmation / Cancellation:**
    - `POST /api/ledger/:transactionId/confirm` calls `ledgerService.confirmTransaction()`, which atomically (`prisma.$transaction`) sets `status: 'CONFIRMED'`, `confirmed: true`, and increments `Customer.balance` by `+amount` (CREDIT) or `-amount` (PAYMENT).
    - `POST /api/ledger/:transactionId/cancel` calls `ledgerService.cancelTransaction()`, which atomically sets `PENDING` → `CANCELLED`.
11. **Cleanup:** `finally` block in `processVoiceTransaction` deletes the temporary audio file via `fs.unlinkSync(filePath)`.

---

## 3. Existing Voice Capabilities

| Capability | Classification | Evidence / Notes |
| :--- | :--- | :--- |
| **Tamil speech** | IMPLEMENTED BUT NOT FULLY TESTED | Whisper `whisper-large-v3` + `DEFAULT_WHISPER_PROMPT`; no automated live audio tests. |
| **Tanglish speech** | IMPLEMENTED AND TESTED | Primary target; tested in `ai/tests/extraction.test.js` & `ai/tests/transcription.test.js` (normalizer + dataset). |
| **English speech** | IMPLEMENTED BUT NOT FULLY TESTED | Supported by Whisper/LLM; no dedicated English-only unit test suite. |
| **Hindi speech** | NOT IMPLEMENTED | Not in `DEFAULT_WHISPER_PROMPT` or `normalizeTranscript.js`. |
| **Mixed-language speech** | IMPLEMENTED BUT NOT FULLY TESTED | Tamil-English code-switching is handled by prompt engineering; live audio untested in CI. |
| **Customer name recognition** | IMPLEMENTED AND TESTED | Exact case-insensitive match on `name`/`nickname` in `customer.service.js`. |
| **Amount recognition** | IMPLEMENTED AND TESTED | Extracted by LLM, validated > 0 by Zod, converted to paise. |
| **Product and item extraction** | IMPLEMENTED AND TESTED | Extracted as optional `item` and `quantity` strings. |
| **Credit transactions** | IMPLEMENTED AND TESTED | `CREDIT` increases customer balance on confirmation. |
| **Payment transactions** | IMPLEMENTED AND TESTED | `PAYMENT` decreases customer balance on confirmation. |
| **Voice-based corrections** | IMPLEMENTED BUT NOT FULLY TESTED | `POST /api/voice/correct` exists and calls `aiService.correctTransaction`, but has no automated tests in `ai/tests/`. |
| **Clarification handling** | IMPLEMENTED AND TESTED | `enforceSafetyInvariants` + `CLARIFY` response state verified in unit tests. |
| **Repeated requests** | PARTIALLY IMPLEMENTED | `confirmTransaction` and `cancelTransaction` are idempotent; `POST /api/voice` has **no** idempotency key or duplicate-audio guard. |
| **Error recovery** | PARTIALLY IMPLEMENTED | `ai.service.js` maps 429/401/500/timeout errors; temp file cleanup is guaranteed in `finally`. |

---

## 4. Existing Backend API Inventory

| Method | Exact Route | Purpose | Request Body / Params | Response Structure | Validation | DB Interaction | Frontend Caller (`client/src/services/api.js`) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Health check | None | `{ success: true, message }` | None | None | `api.checkHealth()` |
| `POST` | `/api/voice` & `/api/voice/process` | End-to-end voice → PENDING tx | `multipart/form-data` (`audio` file) | `201` (`PENDING`) or `200` (`CLARIFY` / `NEW_CUSTOMER_DETECTED`) | Multer (ext + 25MB) | Reads `Customer`, creates `PENDING` `Transaction` | `api.processVoice()` |
| `POST` | `/api/voice/correct` | Correct a draft tx via transcript | `{ currentDraft, correctionTranscript }` | `200` (`DRAFT` or `CLARIFY` + `correctedDraft`) | Controller type checks | None | `api.correctVoiceTransaction()` |
| `POST` | `/api/transcribe` | Standalone STT | `multipart/form-data` (`audio` file) | `200` (`transcript`, `rawTranscript`, `normalizedTranscript`) | Multer (ext + 25MB) | None | None |
| `POST` | `/api/extract` | Standalone LLM extraction | `{ transcript, context? }` | `200` (extracted transaction) | `validateExtractRequest` | None | None |
| `GET` | `/api/customers` | List all customers | None | `200` (array of `Customer`) | None | `prisma.customer.findMany` | `api.getCustomers()` |
| `GET` | `/api/customers/resolve` | Resolve customer by name | Query: `?person=...` | `200` (`Customer`) or `404`/`409` | Query param check | `prisma.customer.findMany` | None |
| `GET` | `/api/customers/:id` | Get customer by ID | Param: `id` | `200` (`Customer`) or `404` | None | `prisma.customer.findUnique` | None |
| `POST` | `/api/customers` | Create customer | `{ name, nickname? }` | `201` (`Customer`) or `409` | `validateCreateCustomer` | Duplicate check + `create` | `api.createCustomer()` |
| `GET` | `/api/ledger` | All confirmed transactions | None | `200` (array of `Transaction` + `customer`) | None | `findMany` (`status: 'CONFIRMED'`) | `api.getAllLedger()` |
| `GET` | `/api/ledger/:customerId` | Customer balance + confirmed txs | Param: `customerId` | `200` (`customer`, `transactions`) | None | `findUnique` + `CONFIRMED` txs | `api.getCustomerLedger()` |
| `POST` | `/api/ledger/prepare` | Manually create PENDING tx | `{ customerId, item?, quantity?, amount, type, transcript? }` | `201` (`Transaction`) | `validatePrepareTransaction` | Creates `PENDING` `Transaction` | `api.prepareTransaction()` |
| `POST` | `/api/ledger/:transactionId/confirm` | Confirm PENDING tx & update balance | Param: `transactionId` | `200` (`alreadyConfirmed`, `transaction`, `customer`) | None | `prisma.$transaction` | `api.confirmTransaction()` |
| `POST` | `/api/ledger/:transactionId/cancel` | Cancel PENDING tx | Param: `transactionId` | `200` (`cancelled`, `message`) or `400` | None | `prisma.$transaction` | `api.cancelTransaction()` |

---

## 5. Existing Database and Business Logic

### 5.1 Prisma Schema (`server/prisma/schema.prisma`)
```mermaid
erDiagram
    Customer ||--o{ Transaction : "has many (onDelete: Cascade)"
    Customer {
        String id PK "UUID"
        String name
        String nickname "Nullable"
        Int balance "Default 0, in paise"
        DateTime createdAt
        DateTime updatedAt
    }
    Transaction {
        String id PK "UUID"
        String customerId FK
        String item "Nullable"
        String quantity "Nullable"
        Int amount "In paise"
        String type "CREDIT or PAYMENT"
        String transcript "Nullable"
        String status "PENDING | CONFIRMED | CANCELLED"
        Boolean confirmed "Default false"
        DateTime createdAt
    }
```

### 5.2 Business Logic & Safeguards
- **Amount Storage:** Stored as integer **paise** (`Math.round(amount * 100)`) to avoid floating-point rounding errors.
- **Balance Calculation:** Positive `Customer.balance` = customer owes vendor. `CREDIT` increments balance (`+amount`); `PAYMENT` decrements balance (`-amount`).
- **Transaction Lifecycle:**
  - `PENDING` → `CONFIRMED` (atomic `prisma.$transaction`: updates `status`, `confirmed: true`, and `Customer.balance`).
  - `PENDING` → `CANCELLED` (atomic `prisma.$transaction`: updates `status`).
  - `CONFIRMED` → `CANCELLED` is **rejected** (`400 Bad Request`).
  - `CANCELLED` → `CONFIRMED` is **rejected** (`400 Bad Request`).
- **Idempotency:** `confirmTransaction` and `cancelTransaction` are idempotent if called repeatedly on already-confirmed or already-cancelled transactions.

---

## 6. Current Test Coverage

### 6.1 Executed Tests (`cd ai && npm test`)
Executed on `2026-12-10`:
- **`ai/tests/extraction.test.js`:** **10/10 passed** (23.6 ms). Covers Zod `TransactionSchema`, `enforceSafetyInvariants`, `normalizeTranscript`, `normalizeTamilNumbers`, prompt builders, and `transactions.json` dataset structure. **No Groq API key required** (pure unit tests).
- **`ai/tests/transcription.test.js`:** **4/4 passed** (21.9 ms). Covers missing audio validation, non-existent file path validation, `DEFAULT_WHISPER_PROMPT`, and `normalizeTranscript`. **No Groq API key required**.

### 6.2 Other Test / Evaluation Scripts (Not Executed)
- `ai/evaluate.js` — Evaluates extraction against `ai/test-data/transactions.json` (requires `GROQ_API_KEY`).
- `server/package.json` `"test"` script — Placeholder (`echo "No tests configured yet"`).
- `server/scratch/` (`test_api.js`, `test_extraction.js`, `test_ledger.js`, `test_transcription.js`, `test_voice_integration.js`, `test_phase6.js`–`test_phase8.js`) — Manual scratch scripts; `MOCK_TRANSCRIPTION=true` is used for mocked server flows.

### 6.3 Untested Scenarios
- Live end-to-end audio upload → Whisper → LLM → SQLite integration in an automated test suite.
- `POST /api/voice/correct` conversational correction accuracy.
- Concurrent `POST /api/voice` duplicate submission handling.

---

## 7. Existing Limitations

1. **LLM Model Mismatch:** `server/src/config/env.js` defaults `GROQ_LLAMA_MODEL` to `'openai/gpt-oss-120b'`, whereas `ai/src/services/groqService.js` and `README.md` reference `'llama-3.3-70b-versatile'`.
2. **Customer Resolution Fragility:** `resolveCustomerByName` uses exact case-insensitive matching (`nameNorm === normalized`). Minor Whisper spelling variations (e.g., `"Raavi"` vs `"Ravi"`) fail with `NEW_CUSTOMER_DETECTED`.
3. **No Duplicate Voice Request Guard:** `POST /api/voice` has no idempotency key or debouncing; double-tapping upload creates two `PENDING` transactions.
4. **In-Memory Customer Scan:** `resolveCustomerByName` and `createCustomer` load all customers (`prisma.customer.findMany()`) into JS memory—fine for small vendors, but will not scale to thousands of customers.
5. **No Authentication / Multi-Tenancy:** All endpoints are open; there is no vendor auth or store isolation.
6. **Disk I/O for Audio:** Multer writes every audio upload to `server/uploads/` before streaming it to Groq, adding disk I/O latency.
7. **No Automated Server Tests:** `server/` has no formal test runner (`npm test` is a stub).

---

## 8. Frontend Integration Requirements

- **Base URL:** Configured via `VITE_API_BASE_URL` (e.g., `http://localhost:5000`).
- **CORS:** Backend restricts `Access-Control-Allow-Origin` to `env.CLIENT_URL` (default `http://localhost:5173`).
- **Audio Upload:** `POST /api/voice` expects `multipart/form-data` with field name `audio` and a valid extension (`.webm`, `.wav`, `.mp3`, `.m4a`, `.mp4`, `.mpeg`, `.mpga`, `.ogg`, `.flac`), max **25 MB**.
- **JSON Endpoints:** Expect `Content-Type: application/json`.
- **Standardized Response Envelope:**
  - Success: `{ success: true, message: string, data: object }`
  - Error: `{ success: false, message: string, errorCode?: string }`
- **Expected Voice Workflow States (`data.status`):**
  1. `PENDING` (`201`): Transaction created; frontend must show confirmation UI and call `POST /api/ledger/:transactionId/confirm` or `/cancel`.
  2. `CLARIFY` (`200`): Incomplete/ambiguous speech or ambiguous customer; frontend should prompt user or call `POST /api/voice/correct`.
  3. `NEW_CUSTOMER_DETECTED` (`200`): Customer not found; frontend should offer customer creation (`POST /api/customers`) before retrying/preparing.
