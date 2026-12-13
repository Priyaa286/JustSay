import { useEffect, useState } from 'react'
import { AlertTriangle, Check, UserPlus, X } from 'lucide-react'
import { customersApi } from '../../api'
import { request } from '../../api/client'
import { invalidate } from '../../hooks/useResource'
import { useToast } from '../../context/ToastContext'
import { Amount, Badge, Button } from '../ui/primitives'
import { formatINR } from '../../utils/format'

const normDigits = (p) => String(p || '').replace(/\D/g, '').slice(-10)

/** Receipt-like confirmation of a parsed voice entry. */
export function HeardCard({ result, onConfirm, onDiscard, busy, done = false }) {
  const toast = useToast()
  const tx = result.transaction
  const c = result.customer
  const isPayment = tx.type === 'payment'
  const currentBal = c?.balance ?? 0
  const expectedBal = isPayment ? currentBal - tx.amount : currentBal + tx.amount
  const maskedMobile = c?.phone ? `******${String(c.phone).slice(-4)}` : 'Mobile number not provided'

  const [creatingNew, setCreatingNew] = useState(false)
  const [allCustomers, setAllCustomers] = useState([])
  const [newName, setNewName] = useState(tx.customerName || '')
  const [newPhone, setNewPhone] = useState('')
  const [newNick, setNewNick] = useState('')
  const [savingNew, setSavingNew] = useState(false)
  const [formErr, setFormErr] = useState('')

  useEffect(() => {
    if (creatingNew && allCustomers.length === 0) {
      customersApi.list().then(setAllCustomers).catch(() => {})
    }
  }, [creatingNew, allCustomers.length])

  const nameMatches = newName.trim().length >= 2
    ? allCustomers.filter((cust) => cust.name.toLowerCase().includes(newName.trim().toLowerCase()))
    : []
  const phoneDigits = normDigits(newPhone)
  const phoneMatch = phoneDigits.length === 10
    ? allCustomers.find((cust) => normDigits(cust.phone) === phoneDigits)
    : null

  const handleCreateAndConfirm = async (e) => {
    e.preventDefault()
    setFormErr('')
    if (!newName.trim()) {
      setFormErr('Full name is required')
      return
    }
    setSavingNew(true)
    try {
      await request('/api/customers/confirm-with-transaction', {
        method: 'POST',
        body: {
          name: newName.trim(),
          nickname: newNick.trim() || undefined,
          phoneNumber: newPhone.trim() || undefined,
          amount: tx.amount,
          type: isPayment ? 'PAYMENT' : 'CREDIT',
          transcript: result.transcript,
        },
      })
      invalidate('customers', 'ledger')
      if (typeof toast === 'function') toast(`Created ${newName.trim()} & confirmed ₹${tx.amount}`)
      else toast?.success?.(`Created ${newName.trim()} & confirmed ₹${tx.amount}`)
      onDiscard()
    } catch (err) {
      setFormErr(err.message || 'Failed to create customer and confirm transaction')
    } finally {
      setSavingNew(false)
    }
  }

  return (
    <div className="paper animate-rise w-full overflow-hidden">
      {result.transcript && (
        <p className="border-b border-dashed border-line px-4 py-3 text-sm leading-relaxed text-ink-2 italic">
          &ldquo;{result.transcript}&rdquo;
        </p>
      )}
      <dl className="flex flex-col gap-2.5 px-4 py-4">
        <div className="flex items-center justify-between gap-3">
          <dt className="text-sm text-ink-2">Customer</dt>
          <dd className="flex items-center gap-2">
            <Badge tone="outline">EXISTING CUSTOMER</Badge>
            <span className="font-serif text-xl font-semibold text-ink">{tx.customerName}</span>
          </dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="text-sm text-ink-2">Mobile</dt>
          <dd className="num text-sm text-ink-2">{maskedMobile}</dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="text-sm text-ink-2">Current outstanding</dt>
          <dd className="num text-sm font-medium text-ink">{formatINR(currentBal)}</dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="text-sm text-ink-2">Entry</dt>
          <dd>
            <Badge tone={isPayment ? 'credit' : 'debit'}>{isPayment ? 'Payment received' : 'Credit given (udhaar)'}</Badge>
          </dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="text-sm text-ink-2">Amount</dt>
          <dd>
            <Amount value={tx.amount} type={tx.type} className="font-serif text-[28px]" />
          </dd>
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-dashed border-line pt-2">
          <dt className="text-sm font-medium text-ink">Expected outstanding</dt>
          <dd className="num text-base font-semibold text-ink">{formatINR(expectedBal)}</dd>
        </div>
      </dl>
      {done ? (
        <p className="flex items-center gap-2 bg-credit-bg px-4 py-3 text-sm font-medium text-credit">
          <Check className="size-4" aria-hidden="true" /> Confirmed in your khata
        </p>
      ) : (
        <div className="flex flex-col gap-2 border-t border-line bg-recess/50 p-3">
          {!creatingNew ? (
            <>
              <p className="text-xs text-ink-2">Is this the correct customer?</p>
              <div className="flex gap-2">
                <Button variant="secondary" className="flex-1" onClick={onDiscard} disabled={busy}>
                  <X className="size-4" aria-hidden="true" /> Discard
                </Button>
                <Button className="flex-[1.4]" onClick={onConfirm} loading={busy}>
                  <Check className="size-4" aria-hidden="true" /> Confirm entry
                </Button>
              </div>
              <Button variant="ghost" className="w-full text-xs" onClick={() => setCreatingNew(true)} disabled={busy}>
                <UserPlus className="size-3.5" aria-hidden="true" /> Create New Customer
              </Button>
            </>
          ) : (
            <form onSubmit={handleCreateAndConfirm} className="flex flex-col gap-2.5">
              <p className="text-xs font-semibold text-ink">Create New Customer & Confirm ₹{tx.amount}</p>
              <input
                className="w-full rounded-paper border border-line bg-card px-3 py-2 text-sm text-ink"
                placeholder="Full name *"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                disabled={savingNew}
              />
              {nameMatches.length > 0 && (
                <div className="rounded-paper border border-primary/40 bg-primary/10 p-2.5 text-xs text-ink">
                  <p className="flex items-center gap-1 font-semibold text-primary">
                    <AlertTriangle className="size-3.5" /> A customer named {nameMatches[0].name} already exists.
                  </p>
                  <ul className="mt-1 flex flex-col gap-1 text-ink-2">
                    {nameMatches.slice(0, 3).map((m) => (
                      <li key={m.id}>
                        {m.name} · {m.phone ? `******${String(m.phone).slice(-4)}` : 'No mobile'} · {formatINR(m.balance)}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <input
                className="w-full rounded-paper border border-line bg-card px-3 py-2 text-sm text-ink"
                placeholder="Mobile number (optional, e.g. 9876543210)"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                disabled={savingNew}
              />
              {phoneMatch && (
                <p className="rounded-paper border border-primary/40 bg-primary/10 p-2 text-xs text-primary">
                  This mobile number is already registered to <b>{phoneMatch.name}</b> ({formatINR(phoneMatch.balance)}).
                </p>
              )}
              <input
                className="w-full rounded-paper border border-line bg-card px-3 py-2 text-sm text-ink"
                placeholder="Nickname (optional)"
                value={newNick}
                onChange={(e) => setNewNick(e.target.value)}
                disabled={savingNew}
              />
              {formErr && <p className="text-xs text-debit">{formErr}</p>}
              <div className="flex gap-2">
                <Button type="button" variant="secondary" className="flex-1" onClick={() => setCreatingNew(false)} disabled={savingNew}>
                  Cancel
                </Button>
                <Button type="submit" className="flex-[1.4]" loading={savingNew}>
                  Create & Confirm
                </Button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  )
}
