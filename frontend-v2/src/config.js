const rawBase = (import.meta.env.VITE_API_BASE_URL || '').trim()

export const API_BASE_URL = rawBase.replace(/\/+$/, '')
export const LIVE_BACKEND_CONFIGURED = API_BASE_URL.length > 0

export const LANGUAGES = [
  { value: 'tamil', label: 'Tamil', native: 'தமிழ்' },
  { value: 'tanglish', label: 'Tanglish', native: 'Tanglish' },
  { value: 'english', label: 'English', native: 'English' },
  { value: 'hindi', label: 'Hindi', native: 'हिन्दी' },
  { value: 'telugu', label: 'Telugu', native: 'తెలుగు' },
]
