import { useEffect, useRef, useState } from 'react'
import { ArrowUp, Info, RotateCcw } from 'lucide-react'
import { ledgerApi, voiceApi } from '../../api'
import { invalidate } from '../../hooks/useResource'
import { recordingSupported, useRecorder } from '../../hooks/useRecorder'
import { useSpeech } from '../../hooks/useSpeech'
import { useToast } from '../../context/ToastContext'
import { useSession } from '../../context/SessionContext'
import { Button, inputClass } from '../ui/primitives'
import { ORB_COPY, VoiceOrb } from './VoiceOrb'
import { HeardCard } from './HeardCard'
import { cn } from '../../utils/format'

export const SAMPLE_COMMANDS = [
  'Ravi ku 500 rupees kadana ezhuthikko.',
  'Ravi paid 200 rupees.',
  'How much is pending today?',
  "Show Kumar's balance.",
]

/**
 * The full speak → understand → confirm flow. Used on Home and in the global
 * voice sheet. Nothing is saved until the shopkeeper presses Confirm.
 */
export function VoicePanel({ initialText = '', size = 'lg', showSamples = true, externalText }) {
  const recorder = useRecorder({ maxSeconds: 30 })
  const { prefs } = useSession()
  const speak = useSpeech()
  const toast = useToast()
  const [phase, setPhase] = useState('idle')
  const [text, setText] = useState(initialText)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const inputRef = useRef(null)

  useEffect(() => {
    if (externalText?.value) {
      setText(externalText.value)
      inputRef.current?.focus()
    }
  }, [externalText])

  const orbState = recorder.status === 'recording' ? 'recording' : phase

  const handleResult = (res) => {
    setResult(res)
    if (res.transaction) {
      setPhase(res.transaction.status === 'confirmed' ? 'success' : 'ready')
      invalidate('ledger')
    } else if (res.answer) {
      setPhase('answer')
      speak(res.answer)
    } else {
      setPhase('error')
      setError(res.message || "I couldn't understand that as a credit, payment or question.")
    }
  }

  const fail = (err) => {
    setPhase('error')
    setError(err?.message || 'Something went wrong.')
  }

  const onOrb = async () => {
    if (recorder.status === 'recording') {
      const blob = await recorder.stop()
      if (!blob) return fail(new Error('Nothing was recorded. Hold the phone closer and try again.'))
      setPhase('processing')
      try {
        handleResult(await voiceApi.uploadAudio(blob, { language: prefs.language }))
      } catch (err) {
        fail(err)
      }
      return
    }
    if (['ready'].includes(phase)) return
    setResult(null)
    setError(null)
    setPhase('idle')
    const ok = await recorder.start()
    if (!ok) setPhase('error')
  }

  const submitText = async (e) => {
    e?.preventDefault()
    const value = text.trim()
    if (!value || phase === 'processing') return
    setError(null)
    setResult(null)
    setPhase('processing')
    try {
      handleResult(await voiceApi.processText(value, { language: prefs.language }))
    } catch (err) {
      fail(err)
    }
  }

  const confirm = async () => {
    setBusy(true)
    try {
      const tx = await ledgerApi.confirm(result.transaction.id)
      setResult((r) => ({ ...r, transaction: tx }))
      setPhase('success')
      setText('')
      invalidate('ledger', 'customers', 'summary')
      toast('Entry confirmed and saved to the khata.', { tone: 'success' })
    } catch (err) {
      toast(err.message, { tone: 'error' })
    } finally {
      setBusy(false)
    }
  }

  const discard = async () => {
    setBusy(true)
    try {
      await ledgerApi.cancel(result.transaction.id)
      invalidate('ledger')
      toast('Entry discarded. Nothing was added.', { tone: 'info' })
      reset()
    } catch (err) {
      toast(err.message, { tone: 'error' })
    } finally {
      setBusy(false)
    }
  }

  const reset = () => {
    recorder.reset()
    setPhase('idle')
    setResult(null)
    setError(null)
  }

  const status =
    orbState === 'error' ? recorder.error || ORB_COPY.error : ORB_COPY[orbState] || ORB_COPY.idle

  return (
    <div className="flex w-full flex-col items-center gap-5">
      <VoiceOrb state={orbState} levels={recorder.levels} onPress={onOrb} size={size} disabled={busy} />

      <div className="flex flex-col items-center gap-1 text-center" aria-live="polite">
        <p className="font-serif text-[26px] leading-tight font-semibold text-ink italic">{status}</p>
        {orbState === 'recording' && (
          <p className="num text-sm text-ink-2">
            0:{String(recorder.elapsed).padStart(2, '0')} · tap again to stop
          </p>
        )}
        {orbState === 'idle' && !recordingSupported() && (
          <p className="text-sm text-ink-2">Voice recording isn&apos;t supported here — type below.</p>
        )}
      </div>

      {phase === 'ready' && result?.transaction && (
        <HeardCard result={result} onConfirm={confirm} onDiscard={discard} busy={busy} />
      )}

      {phase === 'success' && result?.transaction && (
        <div className="flex w-full flex-col items-center gap-3">
          <HeardCard result={result} done />
          <Button variant="secondary" onClick={reset}>
            Record another
          </Button>
        </div>
      )}

      {phase === 'answer' && result?.answer && (
        <div className="paper animate-rise flex w-full flex-col gap-2 p-4">
          {result.transcript && <p className="text-sm text-ink-2">&ldquo;{result.transcript}&rdquo;</p>}
          <p className="font-serif text-xl leading-snug font-semibold text-ink">{result.answer}</p>
          <Button variant="ghost" size="sm" className="self-start" onClick={reset}>
            <RotateCcw className="size-4" aria-hidden="true" /> Ask something else
          </Button>
        </div>
      )}

      {phase === 'error' && error && (
        <div role="alert" className="flex w-full items-start gap-2.5 rounded-paper border border-debit/25 bg-debit-bg p-3.5">
          <Info className="mt-0.5 size-4 shrink-0 text-debit" aria-hidden="true" />
          <div className="flex flex-1 flex-col gap-2">
            <p className="text-sm leading-relaxed text-ink">{error}</p>
            {result?.transcript && <p className="text-sm text-ink-2">Heard: &ldquo;{result.transcript}&rdquo;</p>}
          </div>
          <button type="button" onClick={reset} className="text-sm font-medium text-primary hover:underline">
            Reset
          </button>
        </div>
      )}

      <form onSubmit={submitText} className="flex w-full items-center gap-2">
        <label htmlFor="voice-text" className="sr-only">
          Or type what you want to say
        </label>
        <input
          ref={inputRef}
          id="voice-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Or type it: Ravi paid 200 rupees"
          className={inputClass}
          autoComplete="off"
          disabled={phase === 'ready'}
        />
        <Button
          type="submit"
          size="icon"
          aria-label="Send"
          disabled={!text.trim() || phase === 'processing' || phase === 'ready'}
        >
          <ArrowUp className="size-5" aria-hidden="true" />
        </Button>
      </form>

      {showSamples && (
        <div className="flex w-full flex-col gap-2">
          <p className="text-[12px] font-semibold tracking-[0.14em] text-ink-2 uppercase">Try saying</p>
          <div className="flex flex-wrap gap-2">
            {SAMPLE_COMMANDS.map((s) => (
              <button
                key={s}
                type="button"
                disabled={phase === 'ready'}
                onClick={() => {
                  setText(s)
                  inputRef.current?.focus()
                }}
                className={cn(
                  'tactile min-h-10 rounded-full border border-line bg-card px-3.5 py-1.5 text-left text-sm text-ink hover:border-primary/50 disabled:opacity-50',
                )}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
