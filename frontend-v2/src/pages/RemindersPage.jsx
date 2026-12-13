import { useState } from 'react'
import { BellRing, ChevronRight, Info, MessageSquareText, Plus } from 'lucide-react'
import { remindersApi } from '../api'
import { liveNotifications } from '../api/live'
import { useResource } from '../hooks/useResource'
import { useActions } from '../context/ActionsContext'
import { LANGUAGES } from '../config'
import { Page, PageHeader } from '../components/layout/AppShell'
import { Avatar, Badge, Button, EmptyState, ErrorState, Segmented, SkeletonRows } from '../components/ui/primitives'
import { REMINDER_STATUS } from '../components/reminders/ReminderSheet'
import { formatDate, formatINR } from '../utils/format'

const FILTERS = [
  { value: 'active', label: 'Active' },
  { value: 'cancelled', label: 'Cancelled' },
]

export default function RemindersPage() {
  const { openReminder } = useActions()
  const [filter, setFilter] = useState('active')
  const [smsFilter, setSmsFilter] = useState('ALL')
  const { data, error, loading, reload } = useResource(() => remindersApi.list(), [], { tags: ['reminders'] })
  const notifs = useResource(() => liveNotifications.list(), [], { tags: ['ledger'] })
  const list = (data || []).filter((r) => (filter === 'cancelled' ? r.status === 'cancelled' : r.status !== 'cancelled'))
  const smsList = (notifs.data || []).filter((n) => smsFilter === 'ALL' || n.type === smsFilter)

  return (
    <Page>
      <PageHeader
        title="Reminders"
        description="Polite WhatsApp messages you prepare and send yourself."
        action={<Button onClick={() => openReminder()}><Plus className="size-4" aria-hidden="true" /> New reminder</Button>}
      />
      <p className="flex items-start gap-2 rounded-paper bg-recess p-3.5 text-[13px] leading-relaxed text-ink-2">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        &ldquo;Link ready&rdquo; means a WhatsApp link was created. JustSay can&apos;t see whether you sent the message or whether it was read.
      </p>
      <Segmented label="Reminder filter" value={filter} onChange={setFilter} options={FILTERS} />
      <section className="paper px-4 sm:px-6" aria-label="Reminders">
        {error ? (
          <div className="py-4"><ErrorState error={error} onRetry={reload} /></div>
        ) : loading ? (
          <div className="py-4"><SkeletonRows rows={3} /></div>
        ) : list.length === 0 ? (
          <EmptyState icon={BellRing} title={filter === 'cancelled' ? 'No cancelled reminders' : 'No reminders yet'}
            action={filter === 'active' && <Button variant="secondary" onClick={() => openReminder()}>Prepare one</Button>}>
            {filter === 'active' && 'Prepare a reminder for a customer who has a balance.'}
          </EmptyState>
        ) : (
          <ul className="flex flex-col divide-y divide-line">
            {list.map((r) => {
              const s = REMINDER_STATUS[r.status] || REMINDER_STATUS.draft
              return (
                <li key={r.id}>
                  <button type="button" onClick={() => openReminder({ reminder: r })} className="group flex min-h-18 w-full items-center gap-3 py-3 text-left">
                    <Avatar name={r.customerName} />
                    <span className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="font-serif text-xl leading-tight font-semibold text-ink group-hover:text-primary">{r.customerName}</span>
                        <Badge tone={s.tone}>{s.label}</Badge>
                      </span>
                      <span className="line-clamp-1 text-sm text-ink-2">{r.message}</span>
                      <span className="text-[12px] text-ink-2">
                        {LANGUAGES.find((l) => l.value === r.language)?.label || r.language}
                        {r.createdAt && ` · ${formatDate(r.createdAt)}`}
                        {r.amount != null && ` · ${formatINR(r.amount)}`}
                      </span>
                    </span>
                    <ChevronRight className="size-4 text-ink-2" aria-hidden="true" />
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section className="mt-4 flex flex-col gap-3" aria-labelledby="sms-inbox-title">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="sms-inbox-title" className="font-serif text-2xl font-semibold text-ink">SMS Trust Notifications</h2>
            <p className="text-sm text-ink-2">Simulated SMS receipts generated on transaction confirmation (not sent to real phones).</p>
          </div>
          <Segmented
            value={smsFilter}
            onChange={setSmsFilter}
            options={[
              { value: 'ALL', label: 'All' },
              { value: 'CREDIT', label: 'Credit' },
              { value: 'PAYMENT', label: 'Payment' },
            ]}
          />
        </div>
        {notifs.error ? (
          <ErrorState error={notifs.error} onRetry={notifs.reload} />
        ) : notifs.loading ? (
          <SkeletonRows rows={3} />
        ) : !smsList.length ? (
          <EmptyState icon={MessageSquareText} title="No simulated SMS yet">
            Confirm a credit or payment transaction to generate a simulated SMS receipt.
          </EmptyState>
        ) : (
          <ul className="flex flex-col gap-2.5">
            {smsList.map((n) => (
              <li key={n.id} className="paper flex flex-col gap-2 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-ink">{n.customer?.name || 'Customer'}</span>
                    <Badge tone={n.type === 'PAYMENT' ? 'credit' : 'debit'}>{n.type}</Badge>
                    <Badge tone="outline">{n.status}</Badge>
                  </div>
                  <span className="num font-semibold text-ink">{formatINR((n.amountPaise || 0) / 100)}</span>
                </div>
                <p className="text-xs text-ink-2">
                  Previous: {formatINR((n.previousBalancePaise || 0) / 100)} → Updated: {formatINR((n.newBalancePaise || 0) / 100)} · {formatDate(n.createdAt)}
                </p>
                <pre className="whitespace-pre-wrap rounded-paper bg-recess p-3 font-sans text-xs text-ink">{n.messageText}</pre>
              </li>
            ))}
          </ul>
        )}
      </section>
    </Page>
  )
}
