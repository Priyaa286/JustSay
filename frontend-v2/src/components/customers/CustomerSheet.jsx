import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { customersApi } from '../../api'
import { invalidate } from '../../hooks/useResource'
import { useToast } from '../../context/ToastContext'
import { Sheet } from '../ui/Sheet'
import { Button, Field, inputClass } from '../ui/primitives'
import { cn, isValidIndianMobile } from '../../utils/format'

export function CustomerSheet({ onClose, customer }) {
  const editing = !!customer
  const toast = useToast()
  const navigate = useNavigate()
  const [name, setName] = useState(customer?.name || '')
  const [phone, setPhone] = useState(customer?.phone || '')
  const [consent, setConsent] = useState(customer?.whatsappConsent || false)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [allCustomers, setAllCustomers] = useState([])

  useEffect(() => {
    customersApi.list().then(setAllCustomers).catch(() => {})
  }, [])

  const norm10 = (p) => String(p || '').replace(/\D/g, '').slice(-10)

  const submit = async (e) => {
    e.preventDefault()
    const next = {}
    if (name.trim().length < 2) next.name = 'Enter the customer’s name.'
    if (phone && !isValidIndianMobile(phone)) next.phone = 'Enter a valid 10-digit Indian mobile number.'
    if (consent && !phone) next.phone = 'A mobile number is needed for WhatsApp reminders.'
    if (phone && isValidIndianMobile(phone)) {
      const target10 = norm10(phone)
      const dup = allCustomers.find((c) => c.id !== customer?.id && norm10(c.phone) === target10)
      if (dup) next.phone = `This mobile number is already registered to ${dup.name}.`
    }
    setErrors(next)
    if (Object.keys(next).length) return
    setSaving(true)
    try {
      const input = { name: name.trim(), phone, whatsappConsent: consent && !!phone }
      const saved = editing ? await customersApi.update(customer.id, input) : await customersApi.create(input)
      invalidate('customers', 'ledger')
      toast(editing ? 'Contact updated.' : `${saved.name} added to your khata.`, { tone: 'success' })
      onClose()
      if (!editing) navigate(`/customers/${saved.id}`)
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
      title={editing ? 'Edit contact' : 'New customer'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="customer-form" loading={saving}>
            {editing ? 'Save changes' : 'Add customer'}
          </Button>
        </>
      }
    >
      <form id="customer-form" onSubmit={submit} className="flex flex-col gap-5" noValidate>
        <Field label="Name" error={errors.name}>
          {(id, d) => (
            <input id={id} data-autofocus aria-describedby={d} aria-invalid={!!errors.name} className={inputClass} value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
          )}
        </Field>
        <Field label="Mobile number (optional)" error={errors.phone} hint="Used only for WhatsApp reminders you prepare.">
          {(id, d) => (
            <div className="flex gap-2">
              <span className="recessed inline-flex h-12 items-center px-3 text-ink-2">+91</span>
              <input
                id={id}
                aria-describedby={d}
                aria-invalid={!!errors.phone}
                inputMode="numeric"
                className={cn(inputClass, 'num')}
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
              />
            </div>
          )}
        </Field>
        <label className="recessed flex min-h-14 cursor-pointer items-start gap-3 p-3.5">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="mt-0.5 size-5 shrink-0 accent-[var(--primary)]"
          />
          <span className="flex flex-col gap-0.5">
            <span className="text-sm font-medium text-ink">Customer agreed to WhatsApp reminders</span>
            <span className="text-[13px] leading-relaxed text-ink-2">Only tick this if they told you it&apos;s okay to message them.</span>
          </span>
        </label>
      </form>
    </Sheet>
  )
}
