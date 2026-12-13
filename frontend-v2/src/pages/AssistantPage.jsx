import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUp, Mic, Square, Volume2 } from 'lucide-react'
import { assistantApi, voiceApi } from '../api'
import { useRecorder, recordingSupported } from '../hooks/useRecorder'
import { speechSupported, useSpeech } from '../hooks/useSpeech'
import { useSession } from '../context/SessionContext'
import { Page, PageHeader } from '../components/layout/AppShell'
import { Avatar, Button, inputClass } from '../components/ui/primitives'
import { cn, formatINR } from '../utils/format'

const SUGGESTIONS = ['How much is pending today?', 'Who owes me the most?', "Show Kumar's balance.", 'How much did I collect today?']

function Message({ m, onSpeak }) {
  if (m.role === 'user')
    return (
      <li className="flex justify-end">
        <p className="max-w-[85%] rounded-xl rounded-br-sm bg-primary px-4 py-2.5 text-[15px] leading-relaxed text-on-primary">{m.text}</p>
      </li>
    )
  return (
    <li className="flex flex-col gap-2">
      <div className={cn('paper max-w-[92%] px-4 py-3', m.error && 'border-debit/30 bg-debit-bg')}>
        <p className={cn('leading-relaxed text-ink', m.error ? 'text-[15px]' : 'font-serif text-[19px]')}>{m.text}</p>
        {m.customers?.length > 0 && (
          <ul className="mt-3 flex flex-col divide-y divide-line border-t border-line">
            {m.customers.slice(0, 5).map((c) => (
              <li key={c.id}>
                <Link to={`/customers/${c.id}`} className="flex min-h-12 items-center gap-3 py-2 hover:text-primary">
                  <Avatar name={c.name} size="sm" />
                  <span className="flex-1 font-medium">{c.name}</span>
                  <span className="num font-semibold text-debit">{formatINR(c.balance)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
      {!m.error && speechSupported() && (
        <button type="button" onClick={() => onSpeak(m.text, { lang: m.language })} className="inline-flex items-center gap-1.5 self-start text-[13px] text-ink-2 hover:text-ink">
          <Volume2 className="size-3.5" aria-hidden="true" /> Read aloud
        </button>
      )}
    </li>
  )
}

export default function AssistantPage() {
  const { prefs } = useSession()
  const speak = useSpeech()
  const recorder = useRecorder({ maxSeconds: 20 })
  const [messages, setMessages] = useState([])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const endRef = useRef(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, busy])

  const push = (m) => setMessages((list) => [...list, { id: crypto.randomUUID(), ...m }])

  const ask = async (question) => {
    const q = question.trim()
    if (!q || busy) return
    setText('')
    push({ role: 'user', text: q })
    setBusy(true)
    try {
      const res = await assistantApi.ask(q)
      push({ role: 'assistant', text: res.text || 'I don’t have an answer for that.', language: res.language, customers: res.customers })
      if (res.text) speak(res.text, { lang: res.language })
    } catch (err) {
      push({ role: 'assistant', text: err.message, error: true })
    } finally {
      setBusy(false)
    }
  }

  const toggleMic = async () => {
    if (recorder.status !== 'recording') return recorder.start()
    const blob = await recorder.stop()
    if (!blob) return
    setBusy(true)
    try {
      const { transcript } = await voiceApi.transcribeAudio(blob)
      if (!transcript || !transcript.trim()) {
        push({ role: 'assistant', text: "I couldn't hear any speech. Please try again.", error: true })
        return
      }
      setBusy(false)
      await ask(transcript)
    } catch (err) {
      push({ role: 'assistant', text: err.message, error: true })
    } finally {
      setBusy(false)
    }
  }

  const recording = recorder.status === 'recording'

  return (
    <Page className="max-w-3xl">
      <PageHeader title="Ask JustSay" description="Questions about your khata, answered from your own entries." />

      {messages.length === 0 ? (
        <div className="flex flex-col gap-3">
          <p className="text-[12px] font-semibold tracking-[0.14em] text-ink-2 uppercase">Try asking</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {SUGGESTIONS.map((s) => (
              <button key={s} type="button" onClick={() => ask(s)} className="paper tactile min-h-14 px-4 py-3 text-left font-serif text-lg text-ink hover:border-primary/40">
                {s}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <ul className="flex flex-col gap-4" aria-live="polite">
          {messages.map((m) => <Message key={m.id} m={m} onSpeak={speak} />)}
          {busy && (
            <li className="flex items-center gap-1.5 px-1 text-sm text-ink-2" aria-label="Thinking">
              <span className="size-2 animate-pulse rounded-full bg-primary" />
              <span className="size-2 animate-pulse rounded-full bg-primary [animation-delay:150ms]" />
              <span className="size-2 animate-pulse rounded-full bg-primary [animation-delay:300ms]" />
            </li>
          )}
        </ul>
      )}
      <div ref={endRef} />

      <form
        onSubmit={(e) => { e.preventDefault(); ask(text) }}
        className="sticky bottom-24 flex items-center gap-2 rounded-paper border border-line bg-card p-2 shadow-[0_10px_30px_-12px_rgb(var(--shadow)/0.4)] lg:bottom-6"
      >
        {recordingSupported() && (
          <Button type="button" size="icon" variant={recording ? 'danger' : 'secondary'} onClick={toggleMic} disabled={busy}
            aria-label={recording ? 'Stop recording' : 'Ask by voice'} aria-pressed={recording}>
            {recording ? <Square className="size-4" /> : <Mic className="size-5" />}
          </Button>
        )}
        <label htmlFor="ask-input" className="sr-only">Your question</label>
        <input id="ask-input" value={text} onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && (e.nativeEvent.isComposing || e.keyCode === 229)) e.preventDefault() }}
          placeholder={recording ? `Listening… 0:${String(recorder.elapsed).padStart(2, '0')}` : 'Ask about your khata'}
          className={cn(inputClass, 'border-0 bg-transparent focus:ring-0')} autoComplete="off" disabled={recording} />
        <Button type="submit" size="icon" aria-label="Ask" disabled={!text.trim() || busy}>
          <ArrowUp className="size-5" />
        </Button>
      </form>
      {recorder.error && <p role="alert" className="text-sm text-debit">{recorder.error}</p>}
    </Page>
  )
}
