import { ArrowDownLeft, ArrowUpRight, MessageCircle, Search } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useActions } from '../../context/ActionsContext'

export function QuickActions({ onFind }) {
  const { openTransaction } = useActions()
  const navigate = useNavigate()
  const tiles = [
    { label: 'Add credit', sub: 'Udhaar given', icon: ArrowUpRight, tone: 'bg-debit-bg text-debit', onClick: () => openTransaction({ type: 'credit' }) },
    { label: 'Record payment', sub: 'Money received', icon: ArrowDownLeft, tone: 'bg-credit-bg text-credit', onClick: () => openTransaction({ type: 'payment' }) },
    { label: 'Find customer', sub: 'Search khata', icon: Search, tone: 'bg-recess text-ink', onClick: onFind },
    { label: 'Ask JustSay', sub: 'Business questions', icon: MessageCircle, tone: 'bg-primary/12 text-primary', onClick: () => navigate('/assistant') },
  ]
  return (
    <section aria-label="Quick shop actions">
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map((t) => (
          <li key={t.label}>
            <button
              type="button"
              onClick={t.onClick}
              className="paper tactile group flex h-full min-h-28 w-full flex-col items-start justify-between gap-4 p-4 text-left hover:border-primary/40"
            >
              <span className={`inline-flex size-11 items-center justify-center rounded-full ${t.tone}`} aria-hidden="true">
                <t.icon className="size-5" />
              </span>
              <span className="flex flex-col">
                <span className="text-[16px] font-semibold text-ink">{t.label}</span>
                <span className="text-[13px] text-ink-2">{t.sub}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
