import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { setDataMode } from '../api'
import { resetDemoStore } from '../demo/demoServices'
import { loadPrefs, loadSession, savePrefs, saveSession } from '../utils/session'
import { LIVE_BACKEND_CONFIGURED } from '../config'
import { useMediaQuery } from '../hooks/useMedia'

const SessionContext = createContext(null)

function initialSession() {
  const s = loadSession()
  if (s?.mode === 'live' && !LIVE_BACKEND_CONFIGURED) return null
  if (s) setDataMode(s.mode)
  return s
}

export function SessionProvider({ children }) {
  const [session, setSession] = useState(initialSession)
  const [prefs, setPrefsState] = useState(loadPrefs)
  const systemDark = useMediaQuery('(prefers-color-scheme: dark)')

  const dark = prefs.theme === 'dark' || (prefs.theme === 'system' && systemDark)
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#1D1613' : '#F7F1E5')
  }, [dark])

  const enter = useCallback(({ shopName, mobile, mode }) => {
    const next = { shopName: shopName.trim(), mobile, mode, authenticated: false, enteredAt: new Date().toISOString() }
    setDataMode(mode)
    if (mode === 'demo') resetDemoStore()
    saveSession(next)
    setSession(next)
  }, [])

  const updateProfile = useCallback((patch) => {
    setSession((s) => {
      const next = { ...s, ...patch }
      saveSession(next)
      return next
    })
  }, [])

  const logout = useCallback(() => {
    saveSession(null)
    setDataMode('demo')
    setSession(null)
  }, [])

  const setPrefs = useCallback((patch) => {
    setPrefsState((p) => {
      const next = { ...p, ...patch }
      savePrefs(next)
      return next
    })
  }, [])

  const value = useMemo(
    () => ({ session, prefs, dark, enter, logout, updateProfile, setPrefs, isDemo: session?.mode === 'demo' }),
    [session, prefs, dark, enter, logout, updateProfile, setPrefs],
  )
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

export const useSession = () => useContext(SessionContext)
