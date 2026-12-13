import { liveAssistant, liveCustomers, liveLedger, liveReminders, liveVoice } from './live'
import { demoAssistant, demoCustomers, demoLedger, demoReminders, demoVoice } from '../demo/demoServices'

/**
 * The app talks to one of two implementations of the same interface:
 * - live: the JustSay backend at VITE_API_BASE_URL
 * - demo: an in-memory sample shop, always labelled in the UI
 * Errors from the live backend are surfaced as-is and never replaced with demo data.
 */
let mode = 'demo'

export function setDataMode(next) {
  mode = next === 'live' ? 'live' : 'demo'
}
export const getDataMode = () => mode

const pick = (live, demo) =>
  new Proxy(
    {},
    {
      get: (_, key) => (mode === 'live' ? live : demo)[key],
    },
  )

export const customersApi = pick(liveCustomers, demoCustomers)
export const ledgerApi = pick(liveLedger, demoLedger)
export const voiceApi = pick(liveVoice, demoVoice)
export const assistantApi = pick(liveAssistant, demoAssistant)
export const remindersApi = pick(liveReminders, demoReminders)

export { authApi } from './auth'
export { ApiError, UnavailableError } from './client'
