import { UnavailableError } from '../api/client'
import { createDemoSeed, REMINDER_TEMPLATES } from './demoData'
import { formatINR } from '../utils/format'
import { getShopName } from '../utils/session'

/** In-memory demo implementation of the same service interface as api/live.js. */
let store = createDemoSeed()
let counter = 100

export function resetDemoStore() {
  store = createDemoSeed()
}

const wait = (ms = 260) => new Promise((resolve) => setTimeout(resolve, ms))
const nextId = (prefix) => `${prefix}${++counter}`

function balanceOf(customerId) {
  return store.transactions
    .filter((t) => t.customerId === customerId && t.status === 'confirmed')
    .reduce((sum, t) => sum + (t.type === 'credit' ? t.amount : -t.amount), 0)
}

function withBalance(customer) {
  const txs = store.transactions
    .filter((t) => t.customerId === customer.id && t.status !== 'cancelled')
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  return { ...customer, balance: balanceOf(customer.id), lastTransactionAt: txs[0]?.createdAt ?? null }
}

const inRange = (iso, from, to) => {
  const t = new Date(iso).getTime()
  if (from && t < new Date(from).getTime()) return false
  if (to && t > new Date(to).getTime()) return false
  return true
}

export const demoCustomers = {
  async list({ search } = {}) {
    await wait()
    const q = (search || '').toLowerCase().trim()
    return store.customers
      .filter((c) => !q || c.name.toLowerCase().includes(q) || c.phone.includes(q))
      .map(withBalance)
  },
  async get(id) {
    await wait(180)
    const c = store.customers.find((x) => x.id === id)
    if (!c) throw new Error('Customer not found.')
    return withBalance(c)
  },
  async create(input) {
    await wait()
    const customer = {
      id: nextId('c'),
      name: input.name.trim(),
      phone: input.phone || '',
      whatsappConsent: Boolean(input.whatsappConsent),
      createdAt: new Date().toISOString(),
    }
    store.customers.push(customer)
    return withBalance(customer)
  },
  async update(id, input) {
    await wait()
    const c = store.customers.find((x) => x.id === id)
    if (!c) throw new Error('Customer not found.')
    Object.assign(c, { name: input.name.trim(), phone: input.phone || '', whatsappConsent: Boolean(input.whatsappConsent) })
    store.transactions.forEach((t) => {
      if (t.customerId === id) t.customerName = c.name
    })
    return withBalance(c)
  },
}

export const demoLedger = {
  async list({ customerId, type, status, from, to } = {}) {
    await wait()
    return store.transactions
      .filter((t) => (!customerId || t.customerId === customerId) && (!type || t.type === type))
      .filter((t) => (!status || t.status === status) && inRange(t.createdAt, from, to))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((t) => ({ ...t }))
  },
  async create({ customerId, type, amount, note, status = 'confirmed', source = 'manual' }) {
    await wait()
    const c = store.customers.find((x) => x.id === customerId)
    if (!c) throw new Error('Choose a customer first.')
    if (!(amount > 0)) throw new Error('Amount must be greater than zero.')
    const tx = {
      id: nextId('t'),
      customerId,
      customerName: c.name,
      type,
      amount,
      status,
      note: note || '',
      source,
      createdAt: new Date().toISOString(),
    }
    store.transactions.push(tx)
    return { ...tx }
  },
  async confirm(id) {
    await wait()
    const tx = store.transactions.find((t) => t.id === id)
    if (!tx) throw new Error('Transaction not found.')
    if (tx.status !== 'pending') throw new Error(`This entry is already ${tx.status}.`)
    tx.status = 'confirmed'
    return { ...tx }
  },
  async cancel(id) {
    await wait()
    const tx = store.transactions.find((t) => t.id === id)
    if (!tx) throw new Error('Transaction not found.')
    if (tx.status === 'cancelled') throw new Error('This entry is already cancelled.')
    tx.status = 'cancelled'
    return { ...tx }
  },
  async summary({ from, to } = {}) {
    await wait()
    const confirmed = store.transactions.filter((t) => t.status === 'confirmed')
    const ranged = confirmed.filter((t) => inRange(t.createdAt, from, to))
    const outstanding = store.customers.reduce((s, c) => s + Math.max(0, balanceOf(c.id)), 0)
    return {
      outstanding,
      creditTotal: ranged.filter((t) => t.type === 'credit').reduce((s, t) => s + t.amount, 0),
      paymentTotal: ranged.filter((t) => t.type === 'payment').reduce((s, t) => s + t.amount, 0),
      customersWithBalance: store.customers.filter((c) => balanceOf(c.id) > 0).length,
    }
  },
}

const PAYMENT_WORDS = /\b(paid|pay|payment|gave|kuduthan|kuduthaan|koduthan|kuduthar|vaangiten|received|jama|diya)\b/i
const CREDIT_WORDS = /\b(credit|udhaar|udhar|kadan|kadana|kadanu|ezhuthikko|ezhudhu|baaki|baki|likh|write)\b/i
const QUESTION_WORDS = /\b(how much|pending|balance|who owes|show|kitna|evlo|evvalavu|collect)\b/i

function matchCustomer(text) {
  const lower = text.toLowerCase()
  return (
    store.customers.find((c) => lower.includes(c.name.toLowerCase())) ||
    store.customers.find((c) => lower.includes(c.name.split(' ')[0].toLowerCase()))
  )
}

export const demoVoice = {
  async uploadAudio() {
    await wait(500)
    throw new UnavailableError(
      'Your recording worked, but turning speech into text needs the JustSay backend. In demo mode, type what you said instead.',
    )
  },
  async processText(text) {
    await wait(600)
    const amountMatch = text.replace(/,/g, '').match(/(\d+(?:\.\d+)?)/)
    const customer = matchCustomer(text)
    const isPayment = PAYMENT_WORDS.test(text)
    const isCredit = CREDIT_WORDS.test(text)

    if (amountMatch && customer && (isPayment || isCredit)) {
      const tx = await demoLedger.create({
        customerId: customer.id,
        type: isPayment ? 'payment' : 'credit',
        amount: Number(amountMatch[1]),
        note: 'From voice (demo)',
        status: 'pending',
        source: 'voice',
      })
      return {
        transcript: text,
        intent: 'transaction',
        transaction: tx,
        parsed: { customerName: customer.name, type: tx.type, amount: tx.amount },
        answer: null,
        message: null,
      }
    }
    if (QUESTION_WORDS.test(text)) {
      const answer = await demoAssistant.ask(text)
      return { transcript: text, intent: 'query', transaction: null, parsed: {}, answer: answer.text, message: null }
    }
    return {
      transcript: text,
      intent: 'unknown',
      transaction: null,
      parsed: { customerName: customer?.name ?? null, type: null, amount: amountMatch ? Number(amountMatch[1]) : null },
      answer: null,
      message: customer
        ? `I heard ${customer.name}, but not whether this is credit or a payment, or how much.`
        : "I couldn't match a customer name from your khata.",
    }
  },
}

export const demoAssistant = {
  async ask(question) {
    await wait(500)
    const q = question.toLowerCase()
    const customers = store.customers.map(withBalance)
    const owing = customers.filter((c) => c.balance > 0).sort((a, b) => b.balance - a.balance)
    const customer = matchCustomer(question)

    if (customer && /balance|owe|pending|baaki|evlo/.test(q)) {
      const c = withBalance(customer)
      return {
        text: c.balance > 0 ? `${c.name} owes you ${formatINR(c.balance)}.` : `${c.name} has no pending balance.`,
        figures: [{ label: `${c.name}'s balance`, value: c.balance }],
        customers: [c],
      }
    }
    if (/most|highest|top/.test(q)) {
      const top = owing[0]
      return top
        ? { text: `${top.name} owes you the most: ${formatINR(top.balance)}.`, figures: [], customers: owing.slice(0, 3) }
        : { text: 'Nobody owes you money right now.', figures: [], customers: [] }
    }
    if (/collect|received|today/.test(q)) {
      const start = new Date()
      start.setHours(0, 0, 0, 0)
      const s = await demoLedger.summary({ from: start.toISOString() })
      return {
        text: `Today you collected ${formatINR(s.paymentTotal)} and gave ${formatINR(s.creditTotal)} on credit.`,
        figures: [
          { label: 'Collected today', value: s.paymentTotal },
          { label: 'New credit today', value: s.creditTotal },
        ],
        customers: [],
      }
    }
    if (/follow|remind|attention/.test(q)) {
      return {
        text: owing.length
          ? `${owing.length} customers have an outstanding balance. Start with the highest ones.`
          : 'No customers need follow-up right now.',
        figures: [],
        customers: owing.slice(0, 5),
      }
    }
    if (/pending|outstanding|total|owe/.test(q)) {
      const total = owing.reduce((s, c) => s + c.balance, 0)
      return {
        text: `Customers owe you ${formatINR(total)} in total, across ${owing.length} customers.`,
        figures: [{ label: 'Total outstanding', value: total }],
        customers: owing.slice(0, 3),
      }
    }
    return {
      text: 'In demo mode I can answer questions about balances, collections, and who needs follow-up. Try one of the suggestions.',
      figures: [],
      customers: [],
    }
  },
}

function buildMessage(reminder) {
  const tpl = REMINDER_TEMPLATES[reminder.language] || REMINDER_TEMPLATES.english
  return tpl(reminder.customerName.split(' ')[0], reminder.amount, getShopName() || 'our shop')
}

export const demoReminders = {
  async list() {
    await wait()
    return store.reminders
      .map((r) => ({ ...r, message: r.message || buildMessage(r) }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  },
  async create({ customerId, language }) {
    await wait()
    const c = store.customers.find((x) => x.id === customerId)
    if (!c) throw new Error('Customer not found.')
    if (!c.phone) throw new Error(`${c.name} has no mobile number. Add one before preparing a reminder.`)
    if (!c.whatsappConsent) throw new Error(`${c.name} hasn't agreed to WhatsApp reminders yet.`)
    const amount = balanceOf(c.id)
    if (amount <= 0) throw new Error(`${c.name} has no pending balance.`)
    const r = {
      id: nextId('r'),
      customerId,
      customerName: c.name,
      phone: c.phone,
      language,
      amount,
      status: 'draft',
      whatsappUrl: null,
      createdAt: new Date().toISOString(),
    }
    r.message = buildMessage(r)
    store.reminders.push(r)
    return { ...r }
  },
  async update(id, { message, language }) {
    await wait()
    const r = store.reminders.find((x) => x.id === id)
    if (!r) throw new Error('Reminder not found.')
    if (language && language !== r.language) {
      r.language = language
      r.message = message ?? buildMessage(r)
    } else if (message !== undefined) {
      r.message = message
    }
    r.whatsappUrl = null
    if (r.status === 'link_generated') r.status = 'draft'
    return { ...r }
  },
  async generateLink(id) {
    await wait()
    const r = store.reminders.find((x) => x.id === id)
    if (!r) throw new Error('Reminder not found.')
    if (r.status === 'cancelled') throw new Error('This reminder was cancelled.')
    const message = r.message || buildMessage(r)
    r.whatsappUrl = `https://wa.me/91${r.phone}?text=${encodeURIComponent(message)}`
    r.status = 'link_generated'
    return { ...r, message }
  },
  async cancel(id) {
    await wait()
    const r = store.reminders.find((x) => x.id === id)
    if (!r) throw new Error('Reminder not found.')
    r.status = 'cancelled'
    r.whatsappUrl = null
    return { ...r }
  },
}
