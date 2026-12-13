import { useState } from 'react'
import { ExternalLink, Info, Link2, Pencil } from 'lucide-react'
import { remindersApi } from '../../api'
import { invalidate } from '../../hooks/useResource'
import { useToast } from '../../context/ToastContext'
import { useSession } from '../../context/SessionContext'
import { LANGUAGES } from '../../config'
import { Sheet } from '../ui/Sheet'
import { Badge, Button, Segmented } from '../ui/primitives'
import { CustomerPicker } from '../customers/CustomerPicker'
import { formatINR } from '../../utils/format'

export const REMINDER_STATUS = {
  draft: { label: 'Draft', tone: 'neutral' },
  link_generated: { label: 'Link ready', tone: 'primary' },
  cancelled: { label: 'Cancelled', tone: 'outline' },
}

const canRemind = (c) => c.balance > 0 && !!c.phone && c.whatsappConsent

export function ReminderSheet({ onClose, customerId, reminder: initialReminder }) {
  const toast = useToast()
  const { prefs } = useSession()
  const [reminder, setReminder] = useState(initialReminder || null)
  const [customer, setCustomer] = useState(customerId ? { id: customerId } : null)
  const [language, setLanguage] = useState(initialReminder?.language || prefs.language)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(initialReminder?.message || '')
  const [busy, setBusy] = useState(null)

  const run = async (kind, fn) => {
    setBusy(kind)
    try {
      const r = await fn()
      setReminder(r)
      setDraft(r.message)
      invalidate('reminders')
      return r
    } catch (err) {
      toast(err.message, { tone: 'error' })
      return null
    } finally {
      setBusy(null)
    }
  }

  const prepare = () => customer && run('create', () => remindersApi.create({ customerId: customer.id, language }))
  const changeLanguage = (lang) => {
    setLanguage(lang)
    if (reminder) run('lang', () => remindersApi.update(reminder.id, { language: lang }))
  }
  const saveEdit = async () => {
    const r = await run('save', () => remindersApi.update(reminder.id, { message: draft.trim() }))
    if (r) setEditing(false)
  }
  const generate = () =>
    run('link', () => remindersApi.generateLink(reminder.id)).then((r) => r && toast('WhatsApp link ready.', { tone: 'success' }))
  const cancel = () =>
    run('cancel', () => remindersApi.cancel(reminder.id)).then((r) => {
      if (r) {
        toast('Reminder cancelled.', { tone: 'info' })
        onClose()
      }
    })

  const status = reminder ? REMINDER_STATUS[reminder.status] || REMINDER_STATUS.draft : null
  const cancelled = reminder?.status === 'cancelled'

  return (
    <Sheet
      open
      onClose={onClose}
      size="lg"
      title={reminder ? `Reminder for ${reminder.customerName}` : 'Prepare a reminder'}
      description="Messages are opened in WhatsApp on your phone. You send them yourself."
      footer={
        reminder ? (
          <>
            {!cancelled && (
              <Button variant="ghost" onClick={cancel} loading={busy === 'cancel'} disabled={!!busy}>
                Cancel reminder
              </Button>
            )}
            {reminder.whatsappUrl && !cancelled ? (
              <a
                href={reminder.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="tactile inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-credit px-5 font-medium text-card hover:opacity-90"
              >
                Open WhatsApp <ExternalLink className="size-4" aria-hidden="true" />
              </a>
            ) : (
              !cancelled && (
                <Button onClick={generate} loading={busy === 'link'} disabled={!!busy || editing}>
                  <Link2 className="size-4" aria-hidden="true" /> Generate WhatsApp link
                </Button>
              )
            )}
          </>
        ) : (
          <>
            <Button variant="secondary" onClick={onClose}>
              Close
            </Button>
            <Button onClick={prepare} loading={busy === 'create'} disabled={!customer}>
              Prepare message
            </Button>
          </>
        )
      }
    >
      <div className="flex flex-col gap-5">
        {!reminder && (
          <div className="flex flex-col gap-1.5">
            <p className="text-sm font-medium text-ink">Customer</p>
            <CustomerPicker
              value={customer?.id}
              onChange={setCustomer}
              filter={customerId ? undefined : canRemind}
              emptyText="No customers have a balance, a mobile number and WhatsApp consent."
            />
            <p className="text-[13px] text-ink-2">Only customers with a balance, a mobile number and consent can be reminded.</p>
          </div>
        )}

        <div className="flex flex-col gap-1.5">
          <p className="text-sm font-medium text-ink" id="lang-label">
            Message language
          </p>
          <div className="overflow-x-auto">
            <Segmented
              label="Message language"
              value={language}
              onChange={changeLanguage}
              options={LANGUAGES.map((l) => ({ value: l.value, label: l.native }))}
              size="sm"
            />
          </div>
        </div>

        {reminder && (
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <p className="text-sm font-medium text-ink">Message preview</p>
                <Badge tone={status.tone}>{status.label}</Badge>
              </div>
              {!editing && !cancelled && (
                <Button size="sm" variant="ghost" onClick={() => setEditing(true)}>
                  <Pencil className="size-3.5" aria-hidden="true" /> Edit
                </Button>
              )}
            </div>
            {editing ? (
              <div className="flex flex-col gap-2">
                <label htmlFor="reminder-msg" className="sr-only">
                  Reminder message
                </label>
                <textarea
                  id="reminder-msg"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  rows={5}
                  maxLength={600}
                  className="w-full rounded-lg border border-line bg-card p-3.5 text-[15px] leading-relaxed text-ink focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                />
                <div className="flex justify-end gap-2">
                  <Button size="sm" variant="secondary" onClick={() => { setDraft(reminder.message); setEditing(false) }}>
                    Discard
                  </Button>
                  <Button size="sm" onClick={saveEdit} loading={busy === 'save'} disabled={draft.trim().length < 5}>
                    Save message
                  </Button>
                </div>
              </div>
            ) : (
              <div className="rounded-xl rounded-tl-sm bg-credit-bg p-4 text-[15px] leading-relaxed whitespace-pre-wrap text-ink">
                {reminder.message}
              </div>
            )}
            <p className="num text-[13px] text-ink-2">
              To +91 {reminder.phone}
              {reminder.amount != null && ` · balance ${formatINR(reminder.amount)}`}
            </p>
          </div>
        )}

        <p className="flex items-start gap-2 text-[13px] leading-relaxed text-ink-2">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          A WhatsApp link only opens the chat with this message. It does not mean the message was sent or read.
        </p>
      </div>
    </Sheet>
  )
}
