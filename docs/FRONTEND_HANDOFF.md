# JustSay — Frontend Handoff Guide

## 1. Environment & Base Configuration
- **Backend URL:** `http://localhost:5000` (configure `VITE_API_BASE_URL=http://localhost:5000` in frontend `.env`).
- **CORS:** Ensure `server/.env` has `CLIENT_URL=http://localhost:5173` (or your frontend's origin).
- **JSON Headers:** Send `Content-Type: application/json` on all JSON `POST`/`PATCH` requests.
- **Audio Upload:** Send `multipart/form-data` with field name `audio` and a valid extension (`.webm`, `.wav`, `.mp3`, `.m4a`, etc., max 25 MB).

---

## 2. Recommended Integration Sequence
1. **Health Check:** `GET /api/health` on app boot.
2. **Customers:** `GET /api/customers` and `POST /api/customers`.
3. **Voice Recording:** `POST /api/voice` with `Idempotency-Key: crypto.randomUUID()`.
4. **Confirmation UI:** Handle `PENDING` (`confirm`/`cancel`), `CLARIFY` (`/api/voice/correct`), and `NEW_CUSTOMER_DETECTED` (`POST /api/customers` then `POST /api/ledger/prepare`).
5. **Ledger:** `GET /api/ledger` and `GET /api/ledger/:customerId`.
6. **Assistant:** `POST /api/assistant/ask` — display `answerText` and pass `speechText` to browser `speechSynthesis` if desired.
7. **Contact & Consent:** `GET/PATCH /api/customers/:id/contact`.
8. **Reminders & WhatsApp:** `POST /api/reminders/prepare` → `POST /api/reminders/:id/whatsapp-link` → open `data.whatsappUrl` in a new tab (`window.open(url, '_blank')`).

---

## 3. Example `fetch` Calls
```javascript
// Voice Upload with Idempotency
const form = new FormData();
form.append('audio', audioBlob, 'recording.webm');
const res = await fetch(`${BASE_URL}/api/voice`, {
  method: 'POST',
  headers: { 'Idempotency-Key': crypto.randomUUID() },
  body: form
});
const json = await res.json();
```

```javascript
// Confirm Pending Transaction
await fetch(`${BASE_URL}/api/ledger/${transactionId}/confirm`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' }
});
```

```javascript
// Generate WhatsApp Click-to-Chat Link
const waRes = await fetch(`${BASE_URL}/api/reminders/${reminderId}/whatsapp-link`, {
  method: 'POST'
});
const { data } = await waRes.json();
window.open(data.whatsappUrl, '_blank', 'noopener,noreferrer');
```
