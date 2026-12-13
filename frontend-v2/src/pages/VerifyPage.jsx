import { useEffect, useRef, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, Info } from 'lucide-react'
import { authApi } from '../api'
import { useSession } from '../context/SessionContext'
import { Button, Wordmark } from '../components/ui/primitives'

const LENGTH = 6

export default function VerifyPage() {
  const { state } = useLocation()
  const navigate = useNavigate()
  const { enter } = useSession()
  const [digits, setDigits] = useState(Array(LENGTH).fill(''))
  const [notice, setNotice] = useState(null)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const [cooldown, setCooldown] = useState(0)
  const refs = useRef([])

  const send = async () => {
    setNotice(null)
    try {
      await authApi.requestOtp({ mobile: state.mobile })
      setNotice({ tone: 'ok', text: `Code sent to +91 ${state.mobile}.` })
    } catch (err) {
      setNotice({ tone: 'warn', text: err.message })
    }
    setCooldown(30)
  }

  useEffect(() => {
    if (state?.mobile) send()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!cooldown) return
    const id = setTimeout(() => setCooldown((c) => c - 1), 1000)
    return () => clearTimeout(id)
  }, [cooldown])

  if (!state?.mobile) return <Navigate to="/welcome" replace />

  const setAt = (i, v) => {
    const clean = v.replace(/\D/g, '')
    if (clean.length > 1) {
      const next = clean.slice(0, LENGTH).split('')
      setDigits([...next, ...Array(LENGTH - next.length).fill('')])
      refs.current[Math.min(next.length, LENGTH - 1)]?.focus()
      return
    }
    const next = [...digits]
    next[i] = clean
    setDigits(next)
    if (clean && i < LENGTH - 1) refs.current[i + 1]?.focus()
  }

  const verify = async (e) => {
    e.preventDefault()
    const code = digits.join('')
    if (code.length !== LENGTH) return setError('Enter all 6 digits.')
    setError(null)
    setBusy(true)
    try {
      await authApi.verifyOtp({ mobile: state.mobile, code })
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-bg px-5 py-10">
      <div className="paper flex w-full max-w-md flex-col gap-6 p-6 sm:p-8">
        <button type="button" onClick={() => navigate('/welcome')} className="inline-flex items-center gap-1.5 self-start text-sm font-medium text-ink-2 hover:text-ink">
          <ArrowLeft className="size-4" aria-hidden="true" /> Change number
        </button>
        <div className="flex flex-col gap-2">
          <Wordmark />
          <h1 className="font-serif text-[30px] leading-tight font-semibold text-ink">Enter the 6-digit code</h1>
          <p className="num text-[15px] text-ink-2">For +91 {state.mobile}</p>
        </div>

        {notice && (
          <p role="status" className={`flex items-start gap-2 rounded-paper p-3.5 text-sm leading-relaxed ${notice.tone === 'ok' ? 'bg-credit-bg text-credit' : 'bg-recess text-ink'}`}>
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> {notice.text}
          </p>
        )}

        <form onSubmit={verify} className="flex flex-col gap-4" noValidate>
          <fieldset className="flex justify-between gap-2">
            <legend className="sr-only">One-time code</legend>
            {digits.map((d, i) => (
              <input
                key={i}
                ref={(el) => (refs.current[i] = el)}
                aria-label={`Digit ${i + 1}`}
                inputMode="numeric"
                autoComplete={i === 0 ? 'one-time-code' : 'off'}
                value={d}
                onChange={(e) => setAt(i, e.target.value)}
                onKeyDown={(e) => e.key === 'Backspace' && !d && i > 0 && refs.current[i - 1]?.focus()}
                className="num h-14 w-full min-w-0 rounded-lg border border-line bg-card text-center font-serif text-2xl font-semibold text-ink focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              />
            ))}
          </fieldset>
          {error && (
            <p role="alert" className="text-sm leading-relaxed text-debit">
              {error}
            </p>
          )}
          <Button type="submit" size="lg" loading={busy}>
            Verify and continue
          </Button>
        </form>

        <div className="flex items-center justify-between text-sm">
          <button type="button" disabled={cooldown > 0} onClick={send} className="font-medium text-primary disabled:text-ink-2">
            {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend code'}
          </button>
          <button
            type="button"
            onClick={() => {
              enter({ shopName: state.shopName, mobile: state.mobile, mode: 'demo' })
              navigate('/', { replace: true })
            }}
            className="font-medium text-ink hover:underline"
          >
            Continue in demo mode
          </button>
        </div>
      </div>
    </main>
  )
}
