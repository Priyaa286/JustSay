import { useEffect, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { useReducedMotion } from '../../hooks/useMedia'
import { cn } from '../../utils/format'

const ROWS = [
  { hand: 'Ravi — 500 udhaar', name: 'Ravi', type: 'Credit', amount: '₹500', tone: 'text-debit' },
  { hand: 'Kumar paid 200', name: 'Kumar', type: 'Payment', amount: '₹200', tone: 'text-credit' },
  { hand: 'Lakshmi — 1,150 baaki', name: 'Lakshmi', type: 'Credit', amount: '₹1,150', tone: 'text-debit' },
]

/** An illustration of the idea (sample lines, not your data): notebook scribble → clean khata row. */
export function LedgerPreview() {
  const reduced = useReducedMotion()
  const [step, setStep] = useState(reduced ? ROWS.length : 0)
  useEffect(() => {
    if (reduced) return setStep(ROWS.length)
    const id = setInterval(() => setStep((s) => (s >= ROWS.length + 1 ? 0 : s + 1)), 1400)
    return () => clearInterval(id)
  }, [reduced])

  return (
    <section aria-labelledby="ledger-preview-title" className="paper flex flex-col gap-4 p-5">
      <div className="flex flex-col gap-0.5">
        <p className="text-[12px] font-semibold tracking-[0.14em] text-ink-2 uppercase">From notebook to khata</p>
        <h2 id="ledger-preview-title" className="font-serif text-2xl font-semibold text-ink">
          Same habit, cleaner pages
        </h2>
      </div>
      <div className="grid grid-cols-[1fr_auto_1fr] items-stretch gap-3" aria-hidden="true">
        <div className="ruled recessed flex flex-col gap-0 rounded-md px-3 py-2">
          {ROWS.map((r) => (
            <p key={r.hand} className="font-serif text-[17px] leading-8 text-ink-2 italic" style={{ transform: 'rotate(-0.6deg)' }}>
              {r.hand}
            </p>
          ))}
        </div>
        <span className="flex items-center text-primary">
          <ArrowRight className="size-5" />
        </span>
        <div className="flex flex-col rounded-md border border-line bg-card px-3 py-2">
          {ROWS.map((r, i) => (
            <div
              key={r.name}
              className={cn(
                'flex h-8 items-center justify-between gap-2 border-b border-dashed border-line text-sm transition-all duration-500 last:border-0',
                i < step ? 'translate-x-0 opacity-100' : 'translate-x-2 opacity-0',
              )}
            >
              <span className="font-medium text-ink">{r.name}</span>
              <span className={cn('num font-semibold', r.tone)}>{r.amount}</span>
            </div>
          ))}
        </div>
      </div>
      <p className="text-[13px] text-ink-2">Illustration with sample lines. Your entries appear in the khata above.</p>
    </section>
  )
}
