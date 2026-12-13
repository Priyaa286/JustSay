import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDownLeft, ArrowUpRight, Mic } from 'lucide-react'
import { ledgerApi } from '../../api'
import { invalidate } from '../../hooks/useResource'
import { useToast } from '../../context/ToastContext'
import { Amount, Button, StatusBadge } from '../ui/primitives'
import { cn, formatDate } from '../../utils/format'

export function TransactionRow({ tx, showCustomer = true, actions = true }) {
  const toast = useToast()
  const [busy, setBusy] = useState(null)
  const isPayment = tx.type === 'payment'
  const Icon = isPayment ? ArrowDownLeft : ArrowUpRight

  const act = async (kind) => {
    setBusy(kind)
    try {
      await (kind === 'confirm' ? ledgerApi.confirm(tx.id) : ledgerApi.cancel(tx.id))
      invalidate('ledger', 'customers', 'summary')
      toast(kind === 'confirm' ? 'Entry confirmed.' : 'Entry cancelled. It no longer counts toward the balance.', {
        tone: kind === 'confirm' ? 'success' : 'info',
      })
    } catch (err) {
      toast(err.message, { tone: 'error' })
    } finally {
      setBusy(null)
    }
  }

  return (
    <li className={cn('flex flex-col gap-2 py-3.5', tx.status === 'cancelled' && 'opacity-60')}>
      <div className="flex items-center gap-3">
        <span
          className={cn(
            'inline-flex size-10 shrink-0 items-center justify-center rounded-full',
            isPayment ? 'bg-credit-bg text-credit' : 'bg-debit-bg text-debit',
          )}
          aria-hidden="true"
        >
          <Icon className="size-4.5" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col">
          {showCustomer && tx.customerId ? (
            <Link to={`/customers/${tx.customerId}`} className="truncate font-serif text-lg leading-tight font-semibold text-ink hover:text-primary">
              {tx.customerName}
            </Link>
          ) : (
            <span className="truncate text-[15px] font-medium text-ink">{isPayment ? 'Payment received' : 'Credit given'}</span>
          )}
          <span className="flex flex-wrap items-center gap-x-1.5 text-[13px] text-ink-2">
            {showCustomer && <span>{isPayment ? 'Payment' : 'Credit'}</span>}
            {showCustomer && <span aria-hidden="true">·</span>}
            <span>{formatDate(tx.createdAt, { withTime: true })}</span>
            {tx.source === 'voice' && (
              <span className="inline-flex items-center gap-0.5">
                <span aria-hidden="true">·</span>
                <Mic className="size-3" aria-hidden="true" /> voice
              </span>
            )}
          </span>
          {tx.note && <span className="truncate text-[13px] text-ink-2 italic">{tx.note}</span>}
        </div>
        <div className="flex flex-col items-end gap-1">
          <Amount value={tx.amount} type={tx.type} className={cn('text-[15px]', tx.status === 'cancelled' && 'line-through')} />
          <StatusBadge status={tx.status} />
        </div>
      </div>
      {actions && tx.status === 'pending' && (
        <div className="flex justify-end gap-2 pl-13">
          <Button size="sm" variant="ghost" onClick={() => act('cancel')} loading={busy === 'cancel'} disabled={!!busy}>
            Cancel
          </Button>
          <Button size="sm" onClick={() => act('confirm')} loading={busy === 'confirm'} disabled={!!busy}>
            Confirm
          </Button>
        </div>
      )}
    </li>
  )
}

export function TransactionList({ items, ...rest }) {
  return (
    <ul className="flex flex-col divide-y divide-line">
      {items.map((tx) => (
        <TransactionRow key={tx.id} tx={tx} {...rest} />
      ))}
    </ul>
  )
}
