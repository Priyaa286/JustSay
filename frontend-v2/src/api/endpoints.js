/**
 * Single source of truth for every backend route the frontend calls.
 * Aligned with docs/FRONTEND_API_INTEGRATION.md and server/src/app.js.
 */
export const ENDPOINTS = {
  health: () => '/api/health',
  customers: {
    list: () => '/api/customers',
    create: () => '/api/customers',
    detail: (id) => `/api/customers/${encodeURIComponent(id)}`,
    resolve: () => '/api/customers/resolve',
    contact: (id) => `/api/customers/${encodeURIComponent(id)}/contact`,
    update: (id) => `/api/customers/${encodeURIComponent(id)}/contact`,
  },
  ledger: {
    list: () => '/api/ledger',
    customer: (id) => `/api/ledger/${encodeURIComponent(id)}`,
    create: () => '/api/ledger/prepare',
    confirm: (id) => `/api/ledger/${encodeURIComponent(id)}/confirm`,
    cancel: (id) => `/api/ledger/${encodeURIComponent(id)}/cancel`,
  },
  voice: {
    upload: () => '/api/voice',
    correct: () => '/api/voice/correct',
    transcribe: () => '/api/transcribe',
    extract: () => '/api/extract',
  },
  assistant: {
    query: () => '/api/assistant/ask',
  },
  reminders: {
    list: () => '/api/reminders',
    due: () => '/api/reminders/due',
    detail: (id) => `/api/reminders/${encodeURIComponent(id)}`,
    create: () => '/api/reminders/prepare',
    update: (id) => `/api/reminders/${encodeURIComponent(id)}`,
    whatsappLink: (id) => `/api/reminders/${encodeURIComponent(id)}/whatsapp-link`,
    cancel: (id) => `/api/reminders/${encodeURIComponent(id)}/cancel`,
  },
  notifications: {
    list: () => '/api/notifications',
    byCustomer: (id) => `/api/notifications/customer/${encodeURIComponent(id)}`,
    detail: (id) => `/api/notifications/${encodeURIComponent(id)}`,
  },
}
