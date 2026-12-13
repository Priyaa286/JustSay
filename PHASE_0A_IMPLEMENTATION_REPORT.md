# PHASE 0A IMPLEMENTATION REPORT – VOICE PIPELINE RELIABILITY

**Date:** 2026-12-10  
**Scope:** Backend (`server/`), AI Engine (`ai/`), and Backend Tests (`server/tests/`).  
**Frontend (`client/`):** **Zero modifications** made by this task.

---

## 1. Summary of Changes

### 1.1 LLM Model Configuration Alignment
- **File:** [server/src/config/env.js](file:///c:/Projects/III%20Yr/JustSay/JustSay/server/src/config/env.js)
- **Change:** Updated `GROQ_LLAMA_MODEL` default from `'openai/gpt-oss-120b'` to `'llama-3.3-70b-versatile'` to match `ai/src/services/groqService.js`, `server/.env.example`, `ai/.env.example`, and `README.md`.
- **Startup Safety:** `GROQ_API_KEY` remains optional at startup so the server boots cleanly even when credentials are absent; missing keys are caught at request time by `ai.service.js`.

### 1.2 Conservative Fuzzy Customer Name Resolution
- **File:** [server/src/services/customer.service.js](file:///c:/Projects/III%20Yr/JustSay/JustSay/server/src/services/customer.service.js)
- **Change:** Added a two-tier resolution strategy in `resolveCustomerByName(person)`:
  1. **Tier 1 (Exact Normalized Match):** Case-insensitive, whitespace-normalized match against `name` and `nickname`.
  2. **Tier 2 (Conservative Fuzzy Match):** Matches repeated-character elongations (e.g., `Raavi` → `Ravi`, `Kumaar` → `Kumar`) and small Levenshtein distances (`<= 1` for 4–5 char names, `<= 2` for `>= 6` char names).
  3. **Ambiguity & Unknowns:** Multiple fuzzy matches throw `CUSTOMER_AMBIGUOUS` (`409`), which `voice.controller.js` maps to `status: 'CLARIFY'`. Zero matches throw `CUSTOMER_NOT_FOUND` (`404`), which maps to `status: 'NEW_CUSTOMER_DETECTED'`. Never auto-creates customers.

### 1.3 Duplicate Voice Submission Protection (Idempotency)
- **New File:** [server/src/utils/idempotency.js](file:///c:/Projects/III%20Yr/JustSay/JustSay/server/src/utils/idempotency.js)
- **Updated File:** [server/src/controllers/voice.controller.js](file:///c:/Projects/III%20Yr/JustSay/JustSay/server/src/controllers/voice.controller.js)
- **Mechanism:** Supports an explicit `Idempotency-Key` (or `X-Idempotency-Key` header / `idempotencyKey` body field) with a 5-minute in-memory TTL:
  - Concurrent requests with the same key await the single in-flight pipeline promise.
  - Repeated requests with the same key return the cached `{ statusCode, body }` without creating a second `PENDING` transaction.
  - Requests without an `Idempotency-Key` proceed normally, so legitimate repeated transactions with identical amounts/customers are never blocked.
- **Limitation:** In-memory store is per-process and resets on server restart.
- **Frontend Integration Requirement:** The replacement frontend should generate a UUID per recording attempt and send it as `Idempotency-Key: <uuid>` on `POST /api/voice`.

### 1.4 Audio Hardening & Stage Timing
- **File:** [server/src/controllers/voice.controller.js](file:///c:/Projects/III%20Yr/JustSay/JustSay/server/src/controllers/voice.controller.js)
- **Changes:**
  - Added `AUDIO_EMPTY` (`400`) validation when `req.file.size === 0`, with guaranteed `fs.unlinkSync` cleanup in `finally`.
  - Added per-stage latency tracking (`timings: { whisperMs, extractionMs, customerResolutionMs, dbCreateMs, totalMs }`) in `POST /api/voice` responses.

---

## 2. Changed & Added Files

### Backend & Tests Modified/Created
- `server/src/config/env.js` (modified)
- `server/src/services/customer.service.js` (modified)
- `server/src/controllers/voice.controller.js` (modified)
- `server/src/utils/idempotency.js` (created)
- `server/package.json` (modified `"test"` script)
- `server/tests/customer.test.js` (created)
- `server/tests/ledger.test.js` (created)
- `server/tests/voice.test.js` (created)
- `server/tests/live.integration.test.js` (created)

### Frontend (`client/`)
- **Unchanged** by this task (any pre-existing working-tree changes in `client/` were untouched).

---

## 3. Test Execution Results

### 3.1 AI Engine Unit Tests (`cd ai && npm test`)
- **Result:** **14/14 passed** (0 failed)
  - `ai/tests/extraction.test.js`: 10/10 passed
  - `ai/tests/transcription.test.js`: 4/4 passed

### 3.2 Server Unit & Mocked Integration Tests (`cd server && npm test`)
- **Result:** **12/12 unit & mocked tests passed**; **1 live integration test failed due to sandbox network isolation** (`Connection error` when reaching Groq API).
  - `server/tests/customer.test.js`: 5/5 passed (exact, nickname, fuzzy `Raavi`/`Kumaar`, ambiguous `409`, unknown `404`)
  - `server/tests/ledger.test.js`: 3/3 passed (`PENDING` creation, atomic `confirmTransaction` + idempotency, `cancelTransaction` + `CONFIRMED -> CANCELLED` rejection)
  - `server/tests/voice.test.js`: 4/4 passed (`AUDIO_MISSING`, `AUDIO_EMPTY`, `AUDIO_UPLOAD_FAILED`, `Idempotency-Key` concurrent & repeated deduplication)
  - `server/tests/live.integration.test.js`: Failed in sandbox (`TRANSCRIPTION_FAILED` / `Connection error` — no outbound network in sandbox).

---

## 4. Remaining Limitations & Risks
1. **Live Groq Integration:** Needs to be executed outside the network-isolated sandbox with a valid `GROQ_API_KEY` and real Tamil/Tanglish/English audio samples.
2. **In-Memory Idempotency:** Resets on server restart and does not share state across multiple server instances.
3. **In-Memory Customer Scan:** `customerService.resolveCustomerByName` still loads all customers into JS memory; adequate for small kirana datasets, not large multi-tenant scale.
