import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { VoiceSheet } from '../components/voice/VoiceSheet'
import { TransactionSheet } from '../components/ledger/TransactionSheet'
import { ReminderSheet } from '../components/reminders/ReminderSheet'
import { CustomerSheet } from '../components/customers/CustomerSheet'

const ActionsContext = createContext(null)

/** Global workflows (voice, add credit/payment, reminders, customer form) reachable from any screen. */
export function ActionsProvider({ children }) {
  const [voice, setVoice] = useState(null)
  const [tx, setTx] = useState(null)
  const [reminder, setReminder] = useState(null)
  const [customer, setCustomer] = useState(null)

  const openVoice = useCallback((opts = {}) => setVoice({ initialText: '', ...opts, key: Date.now() }), [])
  const openTransaction = useCallback((opts = {}) => setTx({ type: 'credit', ...opts, key: Date.now() }), [])
  const openReminder = useCallback((opts = {}) => setReminder({ ...opts, key: Date.now() }), [])
  const openCustomerForm = useCallback((opts = {}) => setCustomer({ ...opts, key: Date.now() }), [])

  const value = useMemo(
    () => ({ openVoice, openTransaction, openReminder, openCustomerForm }),
    [openVoice, openTransaction, openReminder, openCustomerForm],
  )

  return (
    <ActionsContext.Provider value={value}>
      {children}
      {voice && <VoiceSheet key={voice.key} {...voice} onClose={() => setVoice(null)} />}
      {tx && <TransactionSheet key={tx.key} {...tx} onClose={() => setTx(null)} />}
      {reminder && <ReminderSheet key={reminder.key} {...reminder} onClose={() => setReminder(null)} />}
      {customer && <CustomerSheet key={customer.key} {...customer} onClose={() => setCustomer(null)} />}
    </ActionsContext.Provider>
  )
}

export const useActions = () => useContext(ActionsContext)
