import { useRef, useState } from 'react'
import { customersApi, ledgerApi, remindersApi } from '../api'
import { useResource } from '../hooks/useResource'
import { useSession } from '../context/SessionContext'
import { rangeFor } from '../utils/dates'
import { Hero } from '../components/home/Hero'
import { TodaySummary } from '../components/home/TodaySummary'
import { QuickActions } from '../components/home/QuickActions'
import { CustomerLookup } from '../components/home/CustomerLookup'
import { NeedsAttention } from '../components/home/NeedsAttention'
import { RecentActivity } from '../components/home/RecentActivity'
import { Insights } from '../components/home/Insights'
import { LedgerPreview } from '../components/home/LedgerPreview'
import { VoicePanel } from '../components/voice/VoicePanel'
import { Page } from '../components/layout/AppShell'

export default function HomePage() {
  const { session } = useSession()
  const [period, setPeriod] = useState('today')
  const [day, setDay] = useState('')
  const lookupRef = useRef(null)

  const summary = useResource(() => ledgerApi.summary(rangeFor(period, day)), [period, day], { tags: ['summary', 'ledger'] })
  const customers = useResource(() => customersApi.list(), [], { tags: ['customers'] })
  const ledger = useResource(() => ledgerApi.list(), [], { tags: ['ledger'] })
  const reminders = useResource(() => remindersApi.list(), [], { tags: ['reminders'] })

  const focusLookup = () => {
    lookupRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    lookupRef.current?.focus({ preventScroll: true })
  }

  return (
    <Page className="gap-5 lg:gap-6">
      <Hero shopName={session?.shopName} />

      <div className="grid gap-5 lg:grid-cols-[1fr_400px] lg:gap-6">
        <div className="flex min-w-0 flex-col gap-5 lg:gap-6">
          <TodaySummary period={period} day={day} onPeriod={setPeriod} onDay={setDay} summary={summary} />
          <QuickActions onFind={focusLookup} />
          <CustomerLookup ref={lookupRef} customers={customers} />
          <NeedsAttention customers={customers} reminders={reminders} />
          <RecentActivity ledger={ledger} />
        </div>
        <aside className="flex flex-col gap-5 lg:sticky lg:top-6 lg:self-start lg:gap-6" aria-label="Voice and insights">
          <section aria-labelledby="orb-title" className="paper flex flex-col gap-2 p-5 sm:p-6">
            <h2 id="orb-title" className="sr-only">
              Voice entry
            </h2>
            <VoicePanel size="lg" />
          </section>
          <Insights summary={summary} customers={customers} ledger={ledger} period={period} day={day} />
          <LedgerPreview />
        </aside>
      </div>
    </Page>
  )
}
