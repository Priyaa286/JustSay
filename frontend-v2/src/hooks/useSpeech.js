import { useCallback } from 'react'
import { useSession } from '../context/SessionContext'

export const speechSupported = () => typeof window !== 'undefined' && 'speechSynthesis' in window

const BCP47 = {
  te: 'te-IN',
  telugu: 'te-IN',
  ta: 'ta-IN',
  tamil: 'ta-IN',
  hi: 'hi-IN',
  hindi: 'hi-IN',
  en: 'en-IN',
  english: 'en-IN',
  tanglish: 'en-IN',
}

/** Speaks text aloud only when the shopkeeper enabled it and the browser supports it. */
export function useSpeech() {
  const { prefs } = useSession()
  return useCallback(
    (text, opts = {}) => {
      if (!prefs.speakResponses || !speechSupported() || !text) return
      window.speechSynthesis.cancel()
      const utterance = new SpeechSynthesisUtterance(text)
      const langKey = String(opts.lang || prefs.language || '').toLowerCase()
      utterance.lang = BCP47[langKey] || (prefs.voiceLanguage === 'hi-IN' ? 'hi-IN' : 'en-IN')
      window.speechSynthesis.speak(utterance)
    },
    [prefs.speakResponses, prefs.voiceLanguage, prefs.language],
  )
}
