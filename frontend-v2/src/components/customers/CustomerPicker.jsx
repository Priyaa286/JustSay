import { useState } from 'react'
import { Check, Search } from 'lucide-react'
import { customersApi } from '../../api'
import { useResource } from '../../hooks/useResource'
import { Avatar, ErrorState, Skeleton, inputClass } from '../ui/primitives'
import { cn, formatINR } from '../../utils/format'

export function CustomerPicker({ value, onChange, filter, emptyText = 'No customers match.' }) {
  const [search, setSearch] = useState('')
  const { data, error, loading, reload } = useResource(() => customersApi.list(), [], { tags: ['customers'] })
  const q = search.toLowerCase().trim()
  const list = (data || []).filter((c) => (!filter || filter(c)) && (!q || c.name.toLowerCase().includes(q) || c.phone.includes(q)))

  return (
    <div className="flex flex-col gap-2">
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-2" aria-hidden="true" />
        <label htmlFor="picker-search" className="sr-only">
          Search customers
        </label>
        <input
          id="picker-search"
          className={cn(inputClass, 'pl-10')}
          placeholder="Search customer by name or number"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          autoComplete="off"
        />
      </div>
      {error ? (
        <ErrorState error={error} onRetry={reload} compact />
      ) : loading ? (
        <div className="flex flex-col gap-2">
          <Skeleton className="h-14" />
          <Skeleton className="h-14" />
        </div>
      ) : list.length === 0 ? (
        <p className="px-1 py-3 text-sm text-ink-2">{emptyText}</p>
      ) : (
        <ul role="listbox" aria-label="Customers" className="recessed flex max-h-56 flex-col gap-1 overflow-y-auto p-1">
          {list.map((c) => {
            const selected = c.id === value
            return (
              <li key={c.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => onChange(c)}
                  className={cn(
                    'tactile flex min-h-14 w-full items-center gap-3 rounded-md px-2.5 py-2 text-left',
                    selected ? 'bg-card shadow-sm ring-1 ring-primary/40' : 'hover:bg-card/70',
                  )}
                >
                  <Avatar name={c.name} size="sm" />
                  <span className="flex flex-1 flex-col">
                    <span className="font-medium text-ink">{c.name}</span>
                    <span className="num text-[13px] text-ink-2">
                      {c.balance > 0 ? `Owes ${formatINR(c.balance)}` : 'No balance'}
                    </span>
                  </span>
                  {selected && <Check className="size-5 text-primary" aria-hidden="true" />}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
