import { Link } from 'react-router-dom'
import { BellRing, ExternalLink, HeartHandshake } from 'lucide-react'
import { useActions } from '../../context/ActionsContext'
import { Avatar, Badge, Button, EmptyState, ErrorState, SectionHeader, SkeletonRows } from '../ui/primitives'
import { formatDate, formatINR } from '../../utils/format'

export function NeedsAttention({ customers, reminders }) {
  const { openReminder } = useActions()
  const owing = (customers.data || []).filter((c) => c.balance > 0).sort((a, b) => b.balance - a.balance).slice(0, 5)
  const reminderFor = (id) => (reminders.data || []).find((r) => r.customerId === id && r.status !== 'cancelled')

  return (
    <section aria-labelledby="attention-title" className="paper flex flex-col gap-4 p-5 sm:p-6">
      <SectionHeader
        id="attention-title"
        eyebrow="Customer follow-up"
        title="Needs your attention"
        action={
          <Link to="/customers" className="text-sm font-medium text-primary hover:underline">
            All customers
          </Link>
        }
      />
      {customers.error ? (
        <ErrorState error={customers.error} onRetry={customers.reload} />
      ) : customers.loading ? (
        <SkeletonRows rows={3} />
      ) : owing.length === 0 ? (
        <EmptyState icon={HeartHandshake} title="Everyone is settled">
          No customer has an outstanding balance right now.
        </EmptyState>
      ) : (
        <ul className="flex flex-col divide-y divide-line">
          {owing.map((c) => {
            const r = reminderFor(c.id)
            const canRemind = !!c.phone && c.whatsappConsent
            return (
              <li key={c.id} className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center">
                <Link to={`/customers/${c.id}`} className="group flex flex-1 items-center gap-3">
                  <Avatar name={c.name} />
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate font-serif text-xl leading-tight font-semibold text-ink group-hover:text-primary">{c.name}</span>
                    <span className="text-[13px] text-ink-2">
                      {c.lastTransactionAt ? `Last entry ${formatDate(c.lastTransactionAt)}` : 'No entries yet'}
                    </span>
                  </span>
                  <span className="num ml-auto font-serif text-xl font-semibold text-debit">{formatINR(c.balance)}</span>
                </Link>
                <div className="flex items-center gap-2 sm:w-56 sm:justify-end">
                  {r ? (
                    r.whatsappUrl ? (
                      <a href={r.whatsappUrl} target="_blank" rel="noopener noreferrer"
                        className="tactile inline-flex h-9 items-center gap-1.5 rounded-lg border border-credit/30 bg-credit-bg px-3 text-sm font-medium text-credit">
                        Open WhatsApp <ExternalLink className="size-3.5" aria-hidden="true" />
                      </a>
                    ) : (
                      <Button size="sm" variant="secondary" onClick={() => openReminder({ reminder: r })}>
                        <Badge tone="primary">Draft</Badge> Open reminder
                      </Button>
                    )
                  ) : canRemind ? (
                    <Button size="sm" variant="secondary" onClick={() => openReminder({ customerId: c.id })}>
                      <BellRing className="size-4" aria-hidden="true" /> Prepare reminder
                    </Button>
                  ) : (
                    <span className="text-[13px] text-ink-2">{c.phone ? 'No WhatsApp consent' : 'No mobile number'}</span>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}
      <p className="text-[12px] text-ink-2">Sorted by balance. JustSay doesn&apos;t mark anyone overdue — there are no due dates in your khata.</p>
    </section>
  )
}
