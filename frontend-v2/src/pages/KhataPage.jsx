import { useMemo, useState } from 'react'
import { BookOpen, Plus, Search, X } from 'lucide-react'
import { ledgerApi } from '../api'
import { useResource } from '../hooks/useResource'
import { useActions } from '../context/ActionsContext'
import { Page, PageHeader } from '../components/layout/AppShell'
import { Button, EmptyState, ErrorState, Segmented, SkeletonRows, inputClass } from '../components/ui/primitives'
import { TransactionList } from '../components/ledger/TransactionRow'
import { cn, formatINR } from '../utils/format'
import { todayInputValue } from '../utils/dates'

const TYPE_FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'credit', label: 'Credit' },
  { value: 'payment', label: 'Payments' },
]
const STATUS_FILTERS = [
  { value: 'all', label: 'Any status' },
  { value: 'pending', label: 'Pending' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'cancelled', label: 'Cancelled' },
]

export default function KhataPage() {
  const { openTransaction } = useActions()
  const [type, setType] = useState('all')
  const [status, setStatus] = useState('all')
  const [q, setQ] = useState('')
  const [day, setDay] = useState('')
  const { data, error, loading, reload } = useResource(() => ledgerApi.list(), [], { tags: ['ledger'] })

  const items = useMemo(() => {
    const query = q.trim().toLowerCase()
    return (data || []).filter((t) => {
      if (type !== 'all' && t.type !== type) return false
      if (status !== 'all' && t.status !== status) return false
      if (query && !t.customerName.toLowerCase().includes(query) && !t.note.toLowerCase().includes(query)) return false
      if (day && t.createdAt) {
        const d = new Date(t.createdAt)
        const pad = (n) => String(n).padStart(2, '0')
        if (`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` !== day) return false
      }
      return true
    })
  }, [data, type, status, q, day])

  const confirmed = items.filter((t) => t.status === 'confirmed')
  const credit = confirmed.filter((t) => t.type === 'credit').reduce((s, t) => s + t.amount, 0)
  const paid = confirmed.filter((t) => t.type === 'payment').reduce((s, t) => s + t.amount, 0)
  const pending = (data || []).filter((t) => t.status === 'pending').length
  const filtered = type !== 'all' || status !== 'all' || q || day

  return (
    <Page>
      <PageHeader
        title="Khata"
        description="Every credit and payment, newest first. Only confirmed entries count toward balances."
        action={
          <>
            <Button variant="secondary" onClick={() => openTransaction({ type: 'payment' })}>Record payment</Button>
            <Button onClick={() => openTransaction({ type: 'credit' })}><Plus className="size-4" aria-hidden="true" /> Add credit</Button>
          </>
        }
      />

      {pending > 0 && status !== 'pending' && (
        <button type="button" onClick={() => setStatus('pending')}
          className="tactile flex items-center justify-between rounded-paper border border-primary/30 bg-primary/8 px-4 py-3 text-left text-sm text-ink">
          <span><strong className="font-semibold">{pending} entr{pending === 1 ? 'y needs' : 'ies need'} confirmation.</strong> Review them before they count.</span>
          <span className="font-medium text-primary">Show</span>
        </button>
      )}

      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-2" aria-hidden="true" />
            <label htmlFor="khata-search" className="sr-only">Search by customer or note</label>
            <input id="khata-search" type="search" className={cn(inputClass, 'pl-10')} placeholder="Search customer or note" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <label className="flex items-center gap-2">
            <span className="sr-only">Filter by date</span>
            <input type="date" value={day} max={todayInputValue()} onChange={(e) => setDay(e.target.value)} className={cn(inputClass, 'num sm:w-44')} />
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Segmented label="Entry type" size="sm" value={type} onChange={setType} options={TYPE_FILTERS} />
          <Segmented label="Entry status" size="sm" value={status} onChange={setStatus} options={STATUS_FILTERS} />
          {filtered && (
            <Button size="sm" variant="ghost" onClick={() => { setType('all'); setStatus('all'); setQ(''); setDay('') }}>
              <X className="size-3.5" aria-hidden="true" /> Clear filters
            </Button>
          )}
        </div>
      </div>

      {data && items.length > 0 && (
        <dl className="flex flex-wrap gap-x-8 gap-y-2 text-sm">
          <div className="flex gap-2"><dt className="text-ink-2">Showing</dt><dd className="num font-semibold text-ink">{items.length} entries</dd></div>
          <div className="flex gap-2"><dt className="text-ink-2">Confirmed credit</dt><dd className="num font-semibold text-debit">{formatINR(credit)}</dd></div>
          <div className="flex gap-2"><dt className="text-ink-2">Confirmed payments</dt><dd className="num font-semibold text-credit">{formatINR(paid)}</dd></div>
        </dl>
      )}

      <section className="paper px-4 sm:px-6" aria-label="Khata entries">
        {error ? (
          <div className="py-4"><ErrorState error={error} onRetry={reload} /></div>
        ) : loading ? (
          <div className="py-4"><SkeletonRows rows={6} /></div>
        ) : items.length === 0 ? (
          <EmptyState icon={BookOpen} title={filtered ? 'Nothing matches these filters' : 'No entries yet'}>
            {filtered ? 'Try clearing a filter.' : 'Say an entry with the mic, or add one by hand.'}
          </EmptyState>
        ) : (
          <TransactionList items={items} />
        )}
      </section>
    </Page>
  )
}
