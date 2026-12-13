import { Link, useParams } from 'react-router-dom'
import { ArrowDownLeft, ArrowLeft, ArrowUpRight, BellRing, BookOpen, Pencil, Phone } from 'lucide-react'
import { customersApi, ledgerApi } from '../api'
import { useResource } from '../hooks/useResource'
import { useActions } from '../context/ActionsContext'
import { Page } from '../components/layout/AppShell'
import { Avatar, Badge, Button, EmptyState, ErrorState, Skeleton, SkeletonRows } from '../components/ui/primitives'
import { TransactionList } from '../components/ledger/TransactionRow'
import { formatINR } from '../utils/format'

export default function CustomerDetailPage() {
  const { id } = useParams()
  const { openTransaction, openReminder, openCustomerForm } = useActions()
  const customer = useResource(() => customersApi.get(id), [id], { tags: ['customers'] })
  const history = useResource(() => ledgerApi.list({ customerId: id }), [id], { tags: ['ledger'] })
  const c = customer.data
  const canRemind = c && c.balance > 0 && c.phone && c.whatsappConsent

  return (
    <Page>
      <Link to="/customers" className="inline-flex items-center gap-1.5 self-start text-sm font-medium text-ink-2 hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden="true" /> Customers
      </Link>

      {customer.error ? (
        <ErrorState error={customer.error} onRetry={customer.reload} />
      ) : !c ? (
        <div className="paper flex flex-col gap-4 p-6">
          <Skeleton className="h-10 w-56" />
          <Skeleton className="h-14 w-40" />
        </div>
      ) : (
        <section className="paper flex flex-col gap-6 p-5 sm:p-7" aria-labelledby="cust-name">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-center gap-4">
              <Avatar name={c.name} size="lg" />
              <div className="flex flex-col gap-1">
                <h1 id="cust-name" className="font-serif text-[36px] leading-none font-semibold text-ink">{c.name}</h1>
                <div className="flex flex-wrap items-center gap-2 text-sm text-ink-2">
                  {c.phone ? (
                    <a href={`tel:+91${c.phone}`} className="num inline-flex items-center gap-1 hover:text-ink">
                      <Phone className="size-3.5" aria-hidden="true" /> +91 {c.phone}
                    </a>
                  ) : (
                    <span>No mobile number added</span>
                  )}
                  <Badge tone={c.whatsappConsent ? 'credit' : 'outline'}>{c.whatsappConsent ? 'WhatsApp consent' : 'No WhatsApp consent'}</Badge>
                </div>
              </div>
            </div>
            <div className="flex flex-col sm:items-end">
              <p className="text-sm text-ink-2">{c.balance > 0 ? 'Owes you' : c.balance < 0 ? 'Paid in advance' : 'Balance'}</p>
              <p className={`num font-serif text-[48px] leading-none font-semibold ${c.balance > 0 ? 'text-debit' : 'text-ink'}`}>
                {c.balance === 0 ? 'Settled' : formatINR(Math.abs(c.balance))}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            <Button variant="secondary" disabled={!canRemind} onClick={() => openReminder({ customerId: c.id })}
              title={canRemind ? undefined : 'Needs a balance, a mobile number and WhatsApp consent'}>
              <BellRing className="size-4" aria-hidden="true" /> Prepare reminder
            </Button>
            <Button variant="ghost" onClick={() => openCustomerForm({ customer: c })}>
              <Pencil className="size-4" aria-hidden="true" /> {c.phone ? 'Edit contact' : 'Add mobile / WhatsApp number'}
            </Button>
          </div>
          {!canRemind && c.balance > 0 && (
            <p className="text-[13px] text-ink-2">
              To prepare a WhatsApp reminder, {c.phone ? 'record that the customer agreed to WhatsApp messages' : 'add their mobile number and consent'} in Edit contact.
            </p>
          )}
        </section>
      )}

      <section className="paper flex flex-col px-5 pt-5 sm:px-6" aria-labelledby="history-title">
        <h2 id="history-title" className="font-serif text-2xl font-semibold text-ink">Khata history</h2>
        {history.error ? (
          <div className="py-4"><ErrorState error={history.error} onRetry={history.reload} /></div>
        ) : history.loading ? (
          <div className="py-4"><SkeletonRows rows={4} /></div>
        ) : !history.data?.length ? (
          <EmptyState icon={BookOpen} title="No entries yet">Credits and payments for this customer will appear here.</EmptyState>
        ) : (
          <div className="pb-2"><TransactionList items={history.data} showCustomer={false} /></div>
        )}
      </section>
    </Page>
  )
}
