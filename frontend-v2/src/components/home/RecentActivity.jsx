import { Link } from 'react-router-dom'
import { BookOpen } from 'lucide-react'
import { EmptyState, ErrorState, SectionHeader, SkeletonRows } from '../ui/primitives'
import { TransactionList } from '../ledger/TransactionRow'

export function RecentActivity({ ledger }) {
  const items = (ledger.data || []).slice(0, 6)
  return (
    <section aria-labelledby="recent-title" className="paper flex flex-col gap-2 p-5 sm:p-6">
      <SectionHeader
        id="recent-title"
        eyebrow="Latest entries"
        title="Recent khata activity"
        action={
          <Link to="/khata" className="text-sm font-medium text-primary hover:underline">
            View all
          </Link>
        }
      />
      {ledger.error ? (
        <ErrorState error={ledger.error} onRetry={ledger.reload} />
      ) : ledger.loading ? (
        <SkeletonRows rows={4} />
      ) : items.length === 0 ? (
        <EmptyState icon={BookOpen} title="Your khata is empty">
          Tap the orb and say your first entry.
        </EmptyState>
      ) : (
        <TransactionList items={items} />
      )}
    </section>
  )
}
