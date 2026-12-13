/**
 * Map backend payloads into the shapes the UI expects. Keeping this in one
 * place means a field rename on the backend only touches this file.
 */
const num = (value) => {
  const n = typeof value === 'string' ? Number.parseFloat(value) : value
  return Number.isFinite(n) ? n : 0
}

export function normalizeCustomer(raw) {
  if (!raw) return null
  return {
    id: String(raw.id ?? raw.customer_id),
    name: raw.name ?? raw.customer_name ?? 'Unnamed',
    nickname: raw.nickname ?? null,
    phone: raw.phoneNumber ?? raw.phone ?? raw.mobile ?? raw.phone_number ?? '',
    whatsappConsent: raw.whatsappConsentStatus === 'OPTED_IN' || Boolean(raw.whatsapp_consent ?? raw.whatsappConsent ?? false),
    whatsappConsentStatus: raw.whatsappConsentStatus ?? 'NOT_PROVIDED',
    preferredLanguage: raw.preferredLanguage ?? null,
    balance: num(raw.balancePaise ?? raw.balance ?? raw.outstanding ?? raw.outstanding_balance) / 100,
    lastTransactionAt: raw.last_transaction_at ?? raw.lastTransactionAt ?? null,
    createdAt: raw.created_at ?? raw.createdAt ?? null,
  }
}

const TYPE_ALIASES = {
  credit: 'credit',
  udhaar: 'credit',
  debit: 'credit',
  payment: 'payment',
  paid: 'payment',
  repayment: 'payment',
}

export function normalizeTransaction(raw) {
  if (!raw) return null
  const type = TYPE_ALIASES[String(raw.type ?? raw.transaction_type ?? '').toLowerCase()] ?? 'credit'
  return {
    id: String(raw.id ?? raw.transaction_id),
    customerId: raw.customer_id != null ? String(raw.customer_id) : raw.customerId ?? null,
    customerName: raw.customer_name ?? raw.customerName ?? raw.customer?.name ?? 'Unknown customer',
    type,
    amount: num(raw.amount) / 100,
    status: String(raw.status ?? 'pending').toLowerCase(),
    note: raw.note ?? raw.description ?? '',
    source: raw.source ?? 'manual',
    createdAt: raw.created_at ?? raw.createdAt ?? raw.date ?? null,
  }
}

export function normalizeSummary(raw) {
  return {
    outstanding: num(raw?.totalOutstandingPaise ?? raw?.total_outstanding ?? raw?.outstanding) / 100,
    creditTotal: num(raw?.creditAddedPaise ?? raw?.credit_total ?? raw?.total_credit ?? raw?.credit) / 100,
    paymentTotal: num(raw?.paymentsCollectedPaise ?? raw?.payment_total ?? raw?.total_payment ?? raw?.payments) / 100,
    customersWithBalance: raw?.customerCount ?? raw?.customers_with_balance ?? null,
  }
}

export function normalizeReminder(raw) {
  if (!raw) return null
  return {
    id: String(raw.id ?? raw.reminder_id),
    customerId: raw.customerId != null ? String(raw.customerId) : raw.customer_id != null ? String(raw.customer_id) : null,
    customerName: raw.customer_name ?? raw.customer?.name ?? 'Customer',
    phone: raw.customer?.phoneNumber ?? raw.phone ?? raw.customer?.phone ?? '',
    language: raw.language ?? 'en',
    message: raw.messageText ?? raw.message ?? '',
    status: String(raw.status ?? 'draft').toLowerCase(),
    dueAt: raw.dueAt ?? null,
    whatsappUrl: raw.whatsapp_url ?? raw.whatsappUrl ?? null,
    amount: raw.amountPaise != null ? num(raw.amountPaise) / 100 : raw.amount != null ? num(raw.amount) : null,
    createdAt: raw.created_at ?? raw.createdAt ?? null,
  }
}

export function normalizeVoiceResult(raw) {
  const d = raw?.data ?? raw
  const tx = d?.transaction ?? d?.pending_transaction ?? null
  const parsed = d?.extraction ?? d?.parsed ?? d?.intent_data ?? {}
  return {
    status: d?.status ?? (tx ? 'PENDING' : 'CLARIFY'),
    transcript: d?.transcript ?? d?.text ?? '',
    intent: d?.intent ?? (tx ? 'transaction' : d?.answer ? 'query' : 'unknown'),
    transaction: tx ? normalizeTransaction({ ...tx, customerName: d?.customer?.name }) : null,
    customer: d?.customer ? normalizeCustomer(d.customer) : null,
    candidates: Array.isArray(d?.candidates) ? d.candidates : [],
    parsed: {
      customerName: parsed.person ?? parsed.customer_name ?? parsed.customerName ?? d?.customer?.name ?? null,
      type: (parsed.transactionType ?? parsed.type ?? tx?.type ?? 'credit').toLowerCase(),
      amount: parsed.amount != null ? num(parsed.amount) : tx?.amount != null ? num(tx.amount) / 100 : null,
    },
    clarificationReason: d?.clarificationReason ?? null,
    answer: d?.answerText ?? d?.answer ?? d?.response ?? null,
    message: raw?.message ?? null,
  }
}

export function normalizeAnswer(raw) {
  const d = raw?.data ?? raw
  return {
    text: d?.answerText ?? d?.answer ?? d?.response ?? raw?.message ?? '',
    speechText: d?.speechText ?? '',
    language: d?.language ?? 'en',
    intent: d?.intent ?? null,
    figures: Array.isArray(d?.figures) ? d.figures : [],
    customers: Array.isArray(d?.records)
      ? d.records.map((r) =>
          r.customer?.name || r.amount != null
            ? {
                id: String(r.customer?.id ?? r.customerId ?? r.id),
                name: r.customer?.name ?? r.name ?? 'Customer',
                balance: num(r.amount ?? r.amountPaise ?? r.balancePaise ?? r.balance ?? 0) / 100,
              }
            : normalizeCustomer(r),
        )
      : Array.isArray(d?.customers)
        ? d.customers.map(normalizeCustomer)
        : [],
    summary: d?.summary ?? null,
  }
}
