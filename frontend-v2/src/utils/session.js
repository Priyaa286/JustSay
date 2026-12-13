/**
 * Local preferences only (shop name, mode, theme). This is NOT authentication:
 * nothing stored here grants access to backend data.
 */
const KEY = 'justsay.session.v1'
const PREFS_KEY = 'justsay.prefs.v1'

export function loadSession() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || null
  } catch {
    return null
  }
}
export function saveSession(session) {
  if (session) localStorage.setItem(KEY, JSON.stringify(session))
  else localStorage.removeItem(KEY)
}
export const getShopName = () => loadSession()?.shopName || ''

export const DEFAULT_PREFS = { theme: 'light', language: 'tanglish', speakResponses: false, voiceLanguage: 'ta-IN' }

export function loadPrefs() {
  try {
    return { ...DEFAULT_PREFS, ...(JSON.parse(localStorage.getItem(PREFS_KEY)) || {}) }
  } catch {
    return { ...DEFAULT_PREFS }
  }
}
export const savePrefs = (prefs) => localStorage.setItem(PREFS_KEY, JSON.stringify(prefs))
