/**
 * In-memory Idempotency-Key store with TTL and in-flight deduplication.
 * Prevents accidental duplicate voice transactions on retries or double-taps
 * while allowing legitimate repeated transactions without a shared key.
 */
const DEFAULT_TTL_MS = 5 * 60 * 1000; // 5 minutes

const store = new Map();

const cleanupExpired = () => {
  const now = Date.now();
  for (const [key, entry] of store.entries()) {
    if (entry.expiresAt && entry.expiresAt <= now) {
      store.delete(key);
    }
  }
};

/**
 * Extracts idempotency key from request headers or body.
 */
const getIdempotencyKey = (req) => {
  const headerKey = req.get('Idempotency-Key') || req.get('X-Idempotency-Key');
  const bodyKey = req.body && typeof req.body.idempotencyKey === 'string' ? req.body.idempotencyKey : null;
  const raw = headerKey || bodyKey;
  return raw && raw.trim().length > 0 ? raw.trim() : null;
};

const getEntry = (key) => {
  cleanupExpired();
  return store.get(key) || null;
};

const setInFlight = (key, promise) => {
  cleanupExpired();
  store.set(key, { status: 'IN_FLIGHT', promise, expiresAt: Date.now() + DEFAULT_TTL_MS });
};

const setCompleted = (key, statusCode, body) => {
  store.set(key, {
    status: 'COMPLETED',
    statusCode,
    body,
    expiresAt: Date.now() + DEFAULT_TTL_MS
  });
};

const clearKey = (key) => {
  store.delete(key);
};

module.exports = {
  getIdempotencyKey,
  getEntry,
  setInFlight,
  setCompleted,
  clearKey
};
