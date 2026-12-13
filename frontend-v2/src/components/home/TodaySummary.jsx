import { CalendarDays, X } from 'lucide-react'
import { ErrorState, Segmented, Skeleton } from '../ui/primitives'
import { PERIODS, periodLabel, todayInputValue } from '../../utils/dates'
import { formatINR } from '../../utils/format'

function Figure({ label, value, tone, sub }) {
  return (
    <div className="flex flex-col gap-1.5 px-1 py-4 sm:px-6 sm:py-1 sm:first:pl-0">
      <dt className="text-sm text-ink-2">{label}</dt>
      <dd className={`num font-serif text-[40px] leading-none font-semibold lg:text-[48px] ${tone}`}>{value}</dd>
      {sub && <dd className="text-[13px] text-ink-2">{sub}</dd>}
    </div>
  )
}

export function TodaySummary({ period, day, onPeriod, onDay, summary }) {
  const { data, error, loading, reload } = summary
  const label = periodLabel(period, day)
  const isToday = !day && period === 'today'
  return (
    <section aria-labelledby="today-title" className="paper ruled flex flex-col gap-5 p-5 sm:p-7">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-0.5">
          <p className="text-[12px] font-semibold tracking-[0.14em] text-ink-2 uppercase">Today at your shop</p>
          <h2 id="today-title" className="font-serif text-[28px] leading-tight font-semibold text-ink">
            {isToday ? 'Today’s khata' : `Khata for ${label}`}
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Segmented
            label="Summary period"
            size="sm"
            value={day ? '' : period}
            onChange={(v) => {
              onDay('')
              onPeriod(v)
            }}
            options={PERIODS}
          />
          <label className="recessed relative flex h-10 items-center gap-2 px-3 text-sm text-ink-2">
            <CalendarDays className="size-4" aria-hidden="true" />
            <span className="sr-only">Pick a specific day</span>
            <input
              type="date"
              value={day}
              max={todayInputValue()}
              onChange={(e) => onDay(e.target.value)}
              className="num w-[8.5rem] bg-transparent text-ink focus:outline-none"
            />
          </label>
          {day && (
            <button type="button" onClick={() => onDay('')} className="inline-flex size-10 items-center justify-center rounded-full text-ink-2 hover:bg-recess" aria-label="Clear date">
              <X className="size-4" />
            </button>
          )}
        </div>
      </div>
      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : loading || !data ? (
        <div className="grid gap-4 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex flex-col gap-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-11 w-40" />
            </div>
          ))}
        </div>
      ) : (
        <dl className="grid divide-y divide-line sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <Figure label="Customers owe you" value={formatINR(data.outstanding)} tone="text-ink"
            sub={data.customersWithBalance != null ? `across ${data.customersWithBalance} customer${data.customersWithBalance === 1 ? '' : 's'} · all time` : 'all time'} />
          <Figure label={isToday ? 'New credit today' : `New credit · ${label}`} value={formatINR(data.creditTotal)} tone="text-debit" sub="confirmed entries" />
          <Figure label={isToday ? 'Payments received today' : `Payments · ${label}`} value={formatINR(data.paymentTotal)} tone="text-credit" sub="confirmed entries" />
        </dl>
      )}
    </section>
  )
}
