import { Lightbulb } from 'lucide-react'
import { formatINR } from '../../utils/format'
import { periodLabel } from '../../utils/dates'

/** Every sentence here is computed from loaded data; nothing is estimated. */
export function Insights({ summary, customers, ledger, period, day }) {
  const lines = []
  const label = periodLabel(period, day)
  const when = !day && period === 'today' ? 'today' : day ? `on ${label}` : label
  if (summary.data) {
    if (summary.data.paymentTotal > 0) lines.push(`You collected ${formatINR(summary.data.paymentTotal)} ${when}.`)
    else lines.push(`No payments recorded ${when} yet.`)
  }
  if (customers.data) {
    const owing = customers.data.filter((c) => c.balance > 0).sort((a, b) => b.balance - a.balance)
    if (owing.length) {
      lines.push(`${owing.length} customer${owing.length === 1 ? ' has' : 's have'} outstanding balances.`)
      lines.push(`${owing[0].name.split(' ')[0]}'s balance is ${formatINR(owing[0].balance)} — the highest in your khata.`)
    }
  }
  if (ledger.data) {
    const pending = ledger.data.filter((t) => t.status === 'pending').length
    if (pending) lines.push(`${pending} entr${pending === 1 ? 'y is' : 'ies are'} waiting for your confirmation.`)
  }
  const unavailable = summary.error || customers.error || ledger.error

  if (!lines.length && !unavailable) return null
  return (
    <section aria-labelledby="insights-title" className="recessed flex flex-col gap-3 p-5">
      <h2 id="insights-title" className="flex items-center gap-2 text-[12px] font-semibold tracking-[0.14em] text-ink-2 uppercase">
        <Lightbulb className="size-4 text-primary" aria-hidden="true" /> Shopkeeper insights
      </h2>
      <ul className="flex flex-col gap-2.5">
        {lines.map((l) => (
          <li key={l} className="font-serif text-[19px] leading-snug text-ink">
            {l}
          </li>
        ))}
      </ul>
      {unavailable && <p className="text-[13px] text-ink-2">Some insights are hidden because part of your data couldn&apos;t be loaded.</p>}
    </section>
  )
}
