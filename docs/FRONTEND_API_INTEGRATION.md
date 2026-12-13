# JustSay — Frontend API Integration Contract

**Base URL:** `http://localhost:5000` (configured via `PORT` in `server/.env`)  
**CORS Origin:** Configured via `CLIENT_URL` in `server/.env` (default `http://localhost:5173`)  
**Standard Response Envelope:**
- **Success:** `{ "success": true, "message": "...", "data": { ... } }`
- **Error:** `{ "success": false, "message": "...", "errorCode": "..." }`

---

## Core Business Rules
- **Amounts:** Stored in integer **paise** (`100 paise = ₹1`). API inputs for `amount` are in **rupees** (`> 0`).
- **Transaction States:** `PENDING` (no balance impact) → `CONFIRMED` (atomic balance update) or `CANCELLED` (no balance impact).
- **Credit vs Payment:** `CREDIT` increases `Customer.balance` (customer owes more); `PAYMENT` decreases `Customer.balance`.
- **Idempotency:** Send `Idempotency-Key: <uuid>` on `POST /api/voice` to prevent duplicate `PENDING` transactions on retries/double-taps.
- **WhatsApp Consent:** `NOT_PROVIDED` | `NOT_OPTED_IN` | `OPTED_IN` | `OPTED_OUT`. Links are only generated for `OPTED_IN` customers and set reminder status to `LINK_GENERATED` (never `SENT`).

---

## 1. Health
### `GET /api/health`
- **Response (`200`):** `{ "success": true, "message": "JustSay backend is running", "data": null }`

---

## 2. Voice Pipeline
### `POST /api/voice` (alias: `POST /api/voice/process`)
- **Headers:** `Content-Type: multipart/form-data`, optional `Idempotency-Key: <uuid>`
- **Body:** FormData field `audio` (`.webm`, `.wav`, `.mp3`, `.m4a`, `.mp4`, `.mpeg`, `.mpga`, `.ogg`, `.flac`, max 25 MB)
- **Responses:**
  - `201` (`status: "PENDING"`): `{ transactionId, transcript, extraction, customer, transaction, timings }`
  - `200` (`status: "CLARIFY"`): `{ status: "CLARIFY", transcript, extraction, clarificationReason, timings }`
  - `200` (`status: "NEW_CUSTOMER_DETECTED"`): `{ status: "NEW_CUSTOMER_DETECTED", transcript, extraction, customer: { name }, timings }`
- **Errors:** `400 AUDIO_MISSING`, `400 AUDIO_EMPTY`, `400 AUDIO_UPLOAD_FAILED`, `400 AUDIO_TOO_LARGE`, `429 AI_RATE_LIMITED`, `500 TRANSCRIPTION_FAILED`

### `POST /api/voice/correct`
- **Body:** `{ "currentDraft": { ... }, "correctionTranscript": "No 500 illa, 50" }`
- **Response (`200`):** `{ status: "DRAFT" | "CLARIFY", correctedDraft, needsClarification, clarificationReason }`

### `POST /api/transcribe`
- **Body:** `multipart/form-data` (`audio` file)
- **Response (`200`):** `{ transcript, rawTranscript, normalizedTranscript, language, duration }`

### `POST /api/extract`
- **Body:** `{ "transcript": "Ravi ku 50 rupees add pannu", "context": null }`
- **Response (`200`):** Validated `TransactionSchema` object.

---

## 3. Customers & Contacts
- `GET /api/customers` → `200` array of customers ordered by `name`.
- `GET /api/customers/resolve?person=Ravi` → `200` customer, `404 CUSTOMER_NOT_FOUND`, or `409 CUSTOMER_AMBIGUOUS`.
- `GET /api/customers/:id` → `200` customer or `404`.
- `POST /api/customers` → Body: `{ "name": "Ravi", "nickname": "Tea Ravi" }` → `201` customer or `409` duplicate.
- `GET /api/customers/:id/contact` → `200` `{ id, name, phoneNumber, normalizedPhoneNumber, whatsappConsentStatus, whatsappConsentAt, whatsappConsentSource, whatsappOptedOutAt, preferredLanguage }`.
- `PATCH /api/customers/:id/contact` → Body: `{ "phoneNumber": "9876543210", "whatsappConsentStatus": "OPTED_IN", "preferredLanguage": "ta" }` → `200` updated contact; `400 INVALID_PHONE_NUMBER` / `PHONE_REQUIRED_FOR_OPT_IN`; `409 PHONE_ALREADY_IN_USE`.

---

## 4. Ledger
- `GET /api/ledger` → `200` all `CONFIRMED` transactions with `customer`.
- `GET /api/ledger/:customerId` → `200` `{ customer, transactions }` (`CONFIRMED` only).
- `POST /api/ledger/prepare` → Body: `{ "customerId": "...", "amount": 50, "type": "CREDIT", "item": "tea", "quantity": 1 }` → `201` `PENDING` transaction.
- `POST /api/ledger/:transactionId/confirm` → `200` `{ alreadyConfirmed, transaction, customer }` (idempotent).
- `POST /api/ledger/:transactionId/cancel` → `200` `{ cancelled: true, message }` or `400` if already `CONFIRMED`.

---

## 5. Business Assistant
### `POST /api/assistant/ask`
- **Body:** `{ "question": "Who owes me the most?", "language": "auto" }`
- **Response (`200`):** `{ intent, language, answerText, speechText, currency: "INR", records, summary }`
- **Supported Intents:** `TOTAL_OUTSTANDING`, `TOP_CUSTOMER_DUES`, `CUSTOMER_BALANCE`, `CUSTOMER_HISTORY`, `OVERDUE_CUSTOMERS`, `COLLECTIONS_SUMMARY`, `LEDGER_ENTRIES`, `DAY_END_SUMMARY`, `PREPARE_REMINDER`, `DUE_REMINDERS`, `CANCEL_REMINDER`, `UNSUPPORTED`.
- **Untracked Modules:** `cashSales`, `expenses`, and `inventory` are returned as `'UNAVAILABLE_NOT_TRACKED'`.

---

## 6. Reminders & WhatsApp Click-to-Chat
- `POST /api/reminders/prepare` → Body: `{ "customerId" | "customerName", "language"?, "dueAt"? }` → `201` `{ reminder, contactStatus }`. Errors: `400 NO_OUTSTANDING_BALANCE`, `409 DUPLICATE_REMINDER`.
- `GET /api/reminders` → `200` all reminders.
- `GET /api/reminders/due` → `200` due `SCHEDULED` / `READY_TO_SEND` reminders.
- `GET /api/reminders/:id` → `200` reminder.
- `PATCH /api/reminders/:id` → Body: `{ "messageText"?, "dueAt"? }` → `200` updated reminder.
- `POST /api/reminders/:id/whatsapp-link` → `200` `{ reminder, whatsappUrl, status: "LINK_GENERATED" }`. Errors: `400 PHONE_MISSING`, `403 WHATSAPP_CONSENT_REQUIRED`, `403 WHATSAPP_OPTED_OUT`, `400 NO_OUTSTANDING_BALANCE`.
- `POST /api/reminders/:id/cancel` → `200` cancelled reminder.
