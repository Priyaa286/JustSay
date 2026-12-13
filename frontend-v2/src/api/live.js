import { request, unwrapItem, unwrapList } from './client'
import { ENDPOINTS } from './endpoints'
import {
  normalizeAnswer,
  normalizeCustomer,
  normalizeReminder,
  normalizeSummary,
  normalizeTransaction,
  normalizeVoiceResult,
} from './normalize'

export const liveCustomers = {
  async list({ search } = {}) {
    const data = await request(ENDPOINTS.customers.list(), { query: { search } })
    return unwrapList(data, 'customers').map(normalizeCustomer)
  },
  async get(id) {
    return normalizeCustomer(unwrapItem(await request(ENDPOINTS.customers.detail(id)), 'customer'))
  },
  async create(input) {
    const data = await request(ENDPOINTS.customers.create(), {
      method: 'POST',
      body: { name: input.name, ...(input.nickname ? { nickname: input.nickname } : {}) },
    })
    const created = normalizeCustomer(unwrapItem(data, 'customer'))
    if (created?.id && input.phone) {
      await request(ENDPOINTS.customers.update(created.id), {
        method: 'PATCH',
        body: {
          phoneNumber: input.phone,
          whatsappConsentStatus: input.whatsappConsent ? 'OPTED_IN' : 'NOT_OPTED_IN',
          ...(input.preferredLanguage ? { preferredLanguage: input.preferredLanguage } : {}),
        },
      })
    }
    return created
  },
  async update(id, input) {
    const data = await request(ENDPOINTS.customers.update(id), {
      method: 'PATCH',
      body: {
        phoneNumber: input.phone || null,
        whatsappConsentStatus: input.whatsappConsentStatus || (input.whatsappConsent ? 'OPTED_IN' : 'NOT_OPTED_IN'),
        ...(input.preferredLanguage !== undefined ? { preferredLanguage: input.preferredLanguage || null } : {}),
      },
    })
    return normalizeCustomer(unwrapItem(data, 'customer'))
  },
}

export const liveLedger = {
  async list({ customerId, type, status, from, to } = {}) {
    if (customerId) {
      const data = await request(ENDPOINTS.ledger.customer(customerId))
      const txs = data?.data?.transactions ?? data?.transactions ?? []
      return txs.map(normalizeTransaction)
    }
    const data = await request(ENDPOINTS.ledger.list(), {
      query: { type, status: status ? String(status).toUpperCase() : 'ALL', from, to },
    })
    return unwrapList(data, 'transactions').map(normalizeTransaction)
  },
  async create({ customerId, type, amount, note }) {
    const data = await request(ENDPOINTS.ledger.create(), {
      method: 'POST',
      body: { customerId, type: String(type || 'CREDIT').toUpperCase(), amount: Number(amount), ...(note ? { item: note } : {}) },
    })
    return normalizeTransaction(unwrapItem(data, 'transaction'))
  },
  async confirm(id) {
    return normalizeTransaction(unwrapItem(await request(ENDPOINTS.ledger.confirm(id), { method: 'POST' }), 'transaction'))
  },
  async cancel(id) {
    return normalizeTransaction(unwrapItem(await request(ENDPOINTS.ledger.cancel(id), { method: 'POST' }), 'transaction'))
  },
  async summary({ from, to } = {}) {
    const [custData, txData] = await Promise.all([
      request(ENDPOINTS.customers.list()),
      request(ENDPOINTS.ledger.list()),
    ])
    const customers = unwrapList(custData, 'customers')
    const allTxs = unwrapList(txData, 'transactions')
    const fromMs = from ? new Date(from).getTime() : 0
    const toMs = to ? new Date(to).getTime() : Infinity
    const confirmed = allTxs.filter((t) => {
      if (t.status && t.status !== 'CONFIRMED') return false
      const ts = new Date(t.createdAt).getTime()
      return ts >= fromMs && ts <= toMs
    })
    const totalOutstandingPaise = customers.reduce((sum, c) => sum + Math.max(c.balance ?? c.balancePaise ?? 0, 0), 0)
    const creditAddedPaise = confirmed.filter((t) => t.type === 'CREDIT').reduce((sum, t) => sum + (t.amount || 0), 0)
    const paymentsCollectedPaise = confirmed.filter((t) => t.type === 'PAYMENT').reduce((sum, t) => sum + (t.amount || 0), 0)
    return normalizeSummary({
      totalOutstandingPaise,
      creditAddedPaise,
      paymentsCollectedPaise,
      netChangePaise: creditAddedPaise - paymentsCollectedPaise,
      customerCount: customers.filter((c) => (c.balance ?? c.balancePaise ?? 0) > 0).length,
    })
  },
}

export const liveVoice = {
  async uploadAudio(blob, { language } = {}) {
    const formData = new FormData()
    const ext = blob.type.includes('mp4') ? 'm4a' : blob.type.includes('ogg') ? 'ogg' : 'webm'
    formData.append('audio', blob, `recording.${ext}`)
    if (language) formData.append('language', language)
    const headers = typeof crypto !== 'undefined' && crypto.randomUUID ? { 'Idempotency-Key': crypto.randomUUID() } : {}
    return normalizeVoiceResult(await request(ENDPOINTS.voice.upload(), { method: 'POST', formData, headers }))
  },
  async transcribeAudio(blob) {
    const formData = new FormData()
    const ext = blob.type.includes('mp4') ? 'm4a' : blob.type.includes('ogg') ? 'ogg' : 'webm'
    formData.append('audio', blob, `recording.${ext}`)
    const res = await request(ENDPOINTS.voice.transcribe(), { method: 'POST', formData })
    const d = res?.data ?? res
    return { transcript: d?.normalizedTranscript || d?.transcript || '' }
  },
  async processText(text) {
    const trimmed = String(text || '').trim()
    const isQuestion = /\?$/.test(trimmed) || /\b(how much|who|what|which|evlo|kitna|kitne|entha)\b/i.test(trimmed) || /(எவ்வளவு|कितना|कितने|ఎంత|ఎవరు)/.test(trimmed)
    if (isQuestion) {
      const ans = normalizeAnswer(await request(ENDPOINTS.assistant.query(), { method: 'POST', body: { question: trimmed } }))
      return {
        status: 'ANSWER',
        transcript: trimmed,
        intent: 'query',
        transaction: null,
        parsed: { customerName: null, type: null, amount: null },
        answer: ans.text,
        message: ans.text,
      }
    }
    const raw = await request(ENDPOINTS.voice.extract(), { method: 'POST', body: { transcript: trimmed } })
    const ext = raw?.data ?? raw
    if (ext?.needsClarification || !ext?.person || !ext?.amount || !ext?.transactionType) {
      const reason = ext?.clarificationReason || 'Transaction details are incomplete or ambiguous.'
      return {
        status: 'CLARIFY',
        transcript: trimmed,
        intent: 'transaction',
        transaction: null,
        parsed: {
          customerName: ext?.person ?? null,
          type: ext?.transactionType ? ext.transactionType.toLowerCase() : null,
          amount: ext?.amount ?? null,
        },
        clarificationReason: reason,
        message: reason,
      }
    }

    let customerRaw
    try {
      const resolveRes = await request(ENDPOINTS.customers.resolve(), { query: { person: ext.person } })
      customerRaw = unwrapItem(resolveRes, 'customer')
    } catch (err) {
      if (err.status === 404) {
        return {
          status: 'NEW_CUSTOMER_DETECTED',
          transcript: trimmed,
          intent: 'transaction',
          transaction: null,
          parsed: {
            customerName: ext.person,
            type: ext.transactionType.toLowerCase(),
            amount: ext.amount,
          },
          message: `New customer detected: ${ext.person}`,
        }
      }
      return {
        status: 'CLARIFY',
        transcript: trimmed,
        intent: 'transaction',
        transaction: null,
        parsed: {
          customerName: ext.person,
          type: ext.transactionType.toLowerCase(),
          amount: ext.amount,
        },
        clarificationReason: err.message,
        message: err.message,
      }
    }

    const prepRes = await request(ENDPOINTS.ledger.create(), {
      method: 'POST',
      body: {
        customerId: customerRaw.id,
        type: ext.transactionType,
        amount: ext.amount,
        ...(ext.item ? { item: ext.item } : {}),
        ...(ext.quantity ? { quantity: ext.quantity } : {}),
        transcript: trimmed,
      },
    })
    const txRaw = unwrapItem(prepRes, 'transaction')
    return {
      status: 'PENDING',
      transcript: trimmed,
      intent: 'transaction',
      transaction: normalizeTransaction({
        ...txRaw,
        customerName: customerRaw.name,
      }),
      customer: normalizeCustomer(customerRaw),
      parsed: {
        customerName: customerRaw.name,
        type: ext.transactionType.toLowerCase(),
        amount: ext.amount,
      },
      message: prepRes?.message || 'Pending transaction prepared',
    }
  },
}

export const liveAssistant = {
  async ask(question) {
    return normalizeAnswer(await request(ENDPOINTS.assistant.query(), { method: 'POST', body: { question } }))
  },
}

export const liveReminders = {
  async list() {
    return unwrapList(await request(ENDPOINTS.reminders.list()), 'reminders').map(normalizeReminder)
  },
  async create({ customerId, language, dueAt }) {
    const langMap = { tamil: 'ta', tanglish: 'tanglish', english: 'en', hindi: 'hi', telugu: 'te' }
    const mappedLang = langMap[String(language || '').toLowerCase()] || language || 'en'
    const data = await request(ENDPOINTS.reminders.create(), {
      method: 'POST',
      body: { customerId, language: mappedLang, ...(dueAt ? { dueAt } : {}) },
    })
    return normalizeReminder(unwrapItem(data, 'reminder'))
  },
  async update(id, { message, language }) {
    const langMap = { tamil: 'ta', tanglish: 'tanglish', english: 'en', hindi: 'hi', telugu: 'te' }
    const mappedLang = language ? (langMap[String(language).toLowerCase()] || language) : undefined
    const data = await request(ENDPOINTS.reminders.update(id), {
      method: 'PATCH',
      body: {
        ...(message !== undefined ? { messageText: message } : {}),
        ...(mappedLang ? { language: mappedLang } : {}),
      },
    })
    return normalizeReminder(unwrapItem(data, 'reminder'))
  },
  async generateLink(id) {
    const data = await request(ENDPOINTS.reminders.whatsappLink(id), { method: 'POST' })
    const reminder = normalizeReminder(unwrapItem(data, 'reminder'))
    const url = data?.whatsapp_url ?? data?.url ?? reminder?.whatsappUrl
    if (!url) throw new Error('The server did not return a WhatsApp link.')
    return { ...reminder, whatsappUrl: url }
  },
  async cancel(id) {
    return normalizeReminder(unwrapItem(await request(ENDPOINTS.reminders.cancel(id), { method: 'POST' }), 'reminder'))
  },
}

export const liveNotifications = {
  async list() {
    return unwrapList(await request(ENDPOINTS.notifications.list()), 'notifications')
  },
  async byCustomer(customerId) {
    return unwrapList(await request(ENDPOINTS.notifications.byCustomer(customerId)), 'notifications')
  },
}
