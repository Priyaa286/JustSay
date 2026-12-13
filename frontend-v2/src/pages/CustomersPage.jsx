import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, Search, UserPlus, Users } from 'lucide-react'
import { customersApi } from '../api'
import { useResource } from '../hooks/useResource'
import { useActions } from '../context/ActionsContext'
import { Page, PageHeader } from '../components/layout/AppShell'
import { Avatar, Badge, Button, EmptyState, ErrorState, Segmented, SkeletonRows, inputClass } from '../components/ui/primitives'
import { cn, formatDate, formatINR } from '../utils/format'

const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'owes', label: 'Owes you' },
  { value: 'settled', label: 'Settled' },
]

export default function CustomersPage() {
  const { openCustomerForm } = useActions()
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState('all')
  const { data, error, loading, reload } = useResource(() => customersApi.list(), [], { tags: ['customers'] })

  const query = q.trim().toLowerCase()
  const list = (data || [])
    .filter((c) => (filter === 'owes' ? c.balance > 0 : filter === 'settled' ? c.balance <= 0 : true))
    .filter((c) => !query || c.name.toLowerCase().includes(query) || c.phone.includes(query))
    .sort((a, b) => b.balance - a.balance || a.name.localeCompare(b.name))
  const total = (data || []).reduce((s, c) => s + Math.max(0, c.balance), 0)

  return (
    <Page>
      <PageHeader
        title="Customers"
        description={data ? `${data.length} customers · ${formatINR(total)} outstanding in total` : 'Everyone in your khata.'}
        action={
          <Button onClick={() => openCustomerForm()}>
            <UserPlus className="size-4" aria-hidden="true" /> New customer
          </Button>
        }
      />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-2" aria-hidden="true" />
          <label htmlFor="cust-search" className="sr-only">Search customers</label>
          <input id="cust-search" type="search" className={cn(inputClass, 'pl-10')} placeholder="Search by name or number" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <Segmented label="Filter customers" value={filter} onChange={setFilter} options={FILTERS} />
      </div>

      <section className="paper px-4 sm:px-6" aria-label="Customer list">
        {error ? (
          <div className="py-4"><ErrorState error={error} onRetry={reload} /></div>
        ) : loading ? (
          <div className="py-4"><SkeletonRows rows={5} /></div>
        ) : list.length === 0 ? (
          <EmptyState icon={Users} title={data?.length ? 'No customers match' : 'No customers yet'}
            action={!data?.length && <Button onClick={() => openCustomerForm()}>Add your first customer</Button>}>
            {data?.length ? 'Try a different name or filter.' : 'Customers you speak about are added automatically, or add one here.'}
          </EmptyState>
        ) : (
          <ul className="flex flex-col divide-y divide-line">
            {list.map((c) => (
              <li key={c.id}>
                <Link to={`/customers/${c.id}`} className="group flex min-h-18 items-center gap-3 py-3">
                  <Avatar name={c.name} />
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="truncate font-serif text-xl leading-tight font-semibold text-ink group-hover:text-primary">{c.name}</span>
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-ink-2">
                      <span className="num">{c.phone ? `+91 ${c.phone}` : 'No number'}</span>
                      {c.whatsappConsent && <Badge tone="credit">WhatsApp ok</Badge>}
                      {c.lastTransactionAt && <span className="hidden sm:inline">· Last entry {formatDate(c.lastTransactionAt)}</span>}
                    </span>
                  </span>
                  <span className="flex flex-col items-end">
                    <span className={cn('num font-serif text-xl font-semibold', c.balance > 0 ? 'text-debit' : 'text-ink-2')}>
                      {c.balance > 0 ? formatINR(c.balance) : c.balance < 0 ? `${formatINR(-c.balance)} advance` : 'Settled'}
                    </span>
                    {c.balance > 0 && <span className="text-[12px] text-ink-2">owes you</span>}
                  </span>
                  <ChevronRight className="size-4 text-ink-2" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </Page>
  )
}
