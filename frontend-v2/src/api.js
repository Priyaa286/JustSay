// Centralised API layer. Endpoints follow FRONTEND_API_INTEGRATION.md only.
const BASE = import.meta.env.VITE_API_BASE_URL || '';
async function req(path, opts = {}) {
  const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), 45000);
  try {
    const r = await fetch(BASE + path, { ...opts, signal: ctl.signal });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || j.success === false) throw Object.assign(new Error(j.message || 'Request failed'), { code: j.errorCode, status: r.status });
    return j;
  } catch (e) {
    if (e.name === 'AbortError') throw new Error('The server took too long. Try again.');
    if (!e.status) throw new Error('Cannot reach the server. Check that the backend is running.');
    throw e;
  } finally { clearTimeout(timer); }
}
const json = (method, body) => ({ method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
export const api = {
  customers: () => req('/api/customers'),
  customer: (id) => req(`/api/customers/${id}`),
  customerContact: (id) => req(`/api/customers/${id}/contact`),
  updateCustomerContact: (id, b) => req(`/api/customers/${id}/contact`, json('PATCH', b)),
  ledger: () => req('/api/ledger'),
  customerLedger: (id) => req(`/api/ledger/${id}`),
  createCustomer: (name, nickname) => req('/api/customers', json('POST', { name, ...(nickname ? { nickname } : {}) })),
  voice(blob, key) {
    const ext = blob.type.includes('mp4') ? 'm4a' : blob.type.includes('ogg') ? 'ogg' : 'webm';
    const f = new FormData(); f.append('audio', blob, `recording.${ext}`);
    return req('/api/voice', { method: 'POST', headers: { 'Idempotency-Key': key }, body: f });
  },
  prepare: (b) => req('/api/ledger/prepare', json('POST', b)),
  confirm: (id) => req(`/api/ledger/${id}/confirm`, { method: 'POST' }),
  cancel: (id) => req(`/api/ledger/${id}/cancel`, { method: 'POST' }),
};
// Backend stores paise; show rupees.
export const paiseToRupees = (p) => Math.round(p || 0) / 100;
export const rupeesToPaise = (r) => Math.round(Number(r || 0) * 100);
export const rupees = (p) => '₹' + Math.abs(paiseToRupees(p)).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 });

export * from './api/index.js';
