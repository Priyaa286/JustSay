import { useState } from 'react'
import { ledgerApi } from '../../api'
import { invalidate } from '../../hooks/useResource'
import { useToast } from '../../context/ToastContext'
import { Sheet } from '../ui/Sheet'
import { Button, Field, Segmented, inputClass } from '../ui/primitives'
import { CustomerPicker } from '../customers/CustomerPicker'
import { cn, formatINR } from '../../utils/format'

export function TransactionSheet({ onClose, type: initialType = 'credit', customerId: initialCustomer }) {
  const toast = useToast()
  const [type, setType] = useState(initialType)
  const [customer, setCustomer] = useState(initialCustomer ? { id: initialCustomer } : null)
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    const value = Number(amount)
    const next = {}
    if (!customer) next.customer = 'Choose a customer.'
    if (!amount || !Number.isFinite(value) || value <= 0) next.amount = 'Enter an amount greater than ₹0.'
    else if (value > 10000000) next.amount = 'That amount looks too large.'
    setErrors(next)
    if (Object.keys(next).length) return
    setSaving(true)
    try {
      const tx = await ledgerApi.create({ customerId: customer.id, type, amount: Math.round(value * 100) / 100, note: note.trim() })
      invalidate('ledger', 'customers', 'summary')
      toast(
        `${type === 'payment' ? 'Payment' : 'Credit'} of ${formatINR(tx.amount)} ${tx.status === 'pending' ? 'added — confirm it in the khata' : 'saved'} for ${tx.customerName}.`,
        { tone: 'success' },
      )
      onClose()
    } catch (err) {
      toast(err.message, { tone: 'error' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Sheet
      open
      onClose={onClose}
      title={type === 'payment' ? 'Record payment' : 'Add credit'}
      description={type === 'payment' ? 'Money the customer paid back to you.' : 'Goods given now, to be paid later (udhaar).'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="tx-form" loading={saving} variant={type === 'payment' ? 'success' : 'primary'}>
            {type === 'payment' ? 'Save payment' : 'Save credit'}
          </Button>
        </>
      }
    >
      <form id="tx-form" onSubmit={submit} className="flex flex-col gap-5" noValidate>
        <Segmented
          label="Entry type"
          value={type}
          onChange={setType}
          options={[
            { value: 'credit', label: 'Credit (udhaar)' },
            { value: 'payment', label: 'Payment received' },
          ]}
        />
        <div className="flex flex-col gap-1.5">
          <p className="text-sm font-medium text-ink">Customer</p>
          <CustomerPicker value={customer?.id} onChange={setCustomer} />
          {errors.customer && <p className="text-sm text-debit">{errors.customer}</p>}
        </div>
        <Field label="Amount" error={errors.amount}>
          {(id, describedBy) => (
            <div className="relative">
              <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 font-serif text-2xl text-ink-2">₹</span>
              <input
                id={id}
                aria-describedby={describedBy}
                aria-invalid={!!errors.amount}
                inputMode="decimal"
                className={cn(inputClass, 'num h-14 pl-9 font-serif text-2xl font-semibold')}
                placeholder="0"
                value={amount}
                onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))}
              />
            </div>
          )}
        </Field>
        <Field label="Note (optional)" hint="For example: rice 5kg, oil">
          {(id, describedBy) => (
            <input id={id} aria-describedby={describedBy} className={inputClass} value={note} maxLength={140} onChange={(e) => setNote(e.target.value)} />
          )}
        </Field>
      </form>
    </Sheet>
  )
}
