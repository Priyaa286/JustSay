import { forwardRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, Search } from 'lucide-react'
import { Avatar, ErrorState, inputClass } from '../ui/primitives'
import { cn, formatINR } from '../../utils/format'

export const CustomerLookup = forwardRef(function CustomerLookup({ customers }, ref) {
  const [q, setQ] = useState('')
  const query = q.trim().toLowerCase()
  const matches = query ? (customers.data || []).filter((c) => c.name.toLowerCase().includes(query) || c.phone.includes(query)).slice(0, 5) : []

  return (
    <section aria-labelledby="lookup-title" className="flex flex-col gap-2">
      <h2 id="lookup-title" className="sr-only">
        Quick customer lookup
      </h2>
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink-2" aria-hidden="true" />
        <label htmlFor="home-lookup" className="sr-only">
          Find a customer
        </label>
        <input
          ref={ref}
          id="home-lookup"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Find a customer..."
          autoComplete="off"
          className={cn(inputClass, 'h-14 rounded-paper bg-card pl-12 font-serif text-xl')}
        />
      </div>
      {query && (
        <div className="paper animate-rise overflow-hidden" aria-live="polite">
          {customers.error ? (
            <div className="p-3">
              <ErrorState error={customers.error} onRetry={customers.reload} compact />
            </div>
          ) : matches.length === 0 ? (
            <p className="px-4 py-4 text-sm text-ink-2">No customer called &ldquo;{q}&rdquo; yet.</p>
          ) : (
            <ul className="divide-y divide-line">
              {matches.map((c) => (
                <li key={c.id}>
                  <Link to={`/customers/${c.id}`} className="flex min-h-14 items-center gap-3 px-4 py-2.5 hover:bg-recess/60">
                    <Avatar name={c.name} size="sm" />
                    <span className="flex-1 font-serif text-lg font-semibold text-ink">{c.name}</span>
                    <span className={cn('num text-sm font-semibold', c.balance > 0 ? 'text-debit' : 'text-ink-2')}>
                      {c.balance > 0 ? formatINR(c.balance) : 'Settled'}
                    </span>
                    <ChevronRight className="size-4 text-ink-2" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  )
})
