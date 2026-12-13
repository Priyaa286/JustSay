import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { Bell, BookOpen, Home, MessageCircle, Mic, Settings, Users } from 'lucide-react'
import { useSession } from '../../context/SessionContext'
import { useActions } from '../../context/ActionsContext'
import { Wordmark } from '../ui/primitives'
import { cn } from '../../utils/format'
import { useEffect } from 'react'
import { useTranslation } from '../../i18n/useTranslation'

export const NAV = [
  { to: '/', key: 'home', label: 'Home', icon: Home, end: true },
  { to: '/customers', key: 'customers', label: 'Customers', icon: Users },
  { to: '/khata', key: 'khata', label: 'Khata', icon: BookOpen },
  { to: '/assistant', key: 'assistant', label: 'Assistant', icon: MessageCircle },
  { to: '/reminders', key: 'reminders', label: 'Reminders', icon: Bell },
  { to: '/settings', key: 'settings', label: 'Settings', icon: Settings },
]

function ModeBadge() {
  const { isDemo } = useSession()
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold',
        isDemo ? 'bg-primary/12 text-primary' : 'bg-credit-bg text-credit',
      )}
      title={isDemo ? 'Sample shop data — nothing is sent to a backend' : 'Connected to the JustSay backend'}
    >
      <span className={cn('size-1.5 rounded-full', isDemo ? 'bg-primary' : 'bg-credit')} aria-hidden="true" />
      {isDemo ? 'Demo mode' : 'Live backend'}
    </span>
  )
}

function Sidebar() {
  const { session } = useSession()
  const { openVoice } = useActions()
  return (
    <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-line bg-card/60 px-4 py-6 lg:flex">
      <div className="flex flex-col gap-2 px-2">
        <Wordmark />
        <p className="truncate text-sm text-ink-2">{session?.shopName}</p>
      </div>
      <nav aria-label="Main" className="mt-8 flex flex-col gap-1">
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              cn(
                'tactile flex h-12 items-center gap-3 rounded-lg px-3 text-[15px] font-medium',
                isActive ? 'bg-recess text-ink' : 'text-ink-2 hover:bg-recess/60 hover:text-ink',
              )
            }
          >
            {({ isActive }) => (
              <>
                <Icon className={cn('size-5', isActive && 'text-primary')} aria-hidden="true" />
                {label}
              </>
            )}
          </NavLink>
        ))}
      </nav>
      <div className="mt-auto flex flex-col gap-4">
        <button
          type="button"
          onClick={() => openVoice()}
          className="tactile flex h-14 items-center justify-center gap-2 rounded-lg bg-primary font-medium text-on-primary hover:bg-primary-strong"
        >
          <Mic className="size-5" aria-hidden="true" /> Just say it
        </button>
        <div className="px-1">
          <ModeBadge />
        </div>
      </div>
    </aside>
  )
}

function MobileHeader() {
  const { session } = useSession()
  return (
    <header className="sticky top-0 z-40 flex h-16 items-center justify-between gap-3 border-b border-line bg-bg/95 px-4 backdrop-blur-sm lg:hidden">
      <div className="flex min-w-0 flex-col">
        <Wordmark className="text-[24px]" />
        <span className="truncate text-[12px] text-ink-2">{session?.shopName}</span>
      </div>
      <div className="flex items-center gap-1">
        <ModeBadge />
        <NavLink to="/reminders" aria-label="Reminders" className="inline-flex size-11 items-center justify-center rounded-full text-ink-2 hover:bg-recess hover:text-ink">
          <Bell className="size-5" />
        </NavLink>
        <NavLink to="/settings" aria-label="Settings" className="inline-flex size-11 items-center justify-center rounded-full text-ink-2 hover:bg-recess hover:text-ink">
          <Settings className="size-5" />
        </NavLink>
      </div>
    </header>
  )
}

function BottomNav() {
  const { openVoice } = useActions()
  const items = [NAV[0], NAV[1], null, NAV[2], NAV[3]]
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-card/97 pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <ul className="mx-auto flex h-18 max-w-lg items-end justify-around px-2">
        {items.map((item) =>
          item ? (
            <li key={item.to} className="flex-1">
              <NavLink
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn('flex h-16 flex-col items-center justify-center gap-1 text-[12px] font-medium', isActive ? 'text-primary' : 'text-ink-2')
                }
              >
                <item.icon className="size-5.5" aria-hidden="true" />
                {item.label}
              </NavLink>
            </li>
          ) : (
            <li key="voice" className="flex flex-1 justify-center">
              <button
                type="button"
                onClick={() => openVoice()}
                aria-label="Just say it — record a voice entry"
                className="tactile -mt-6 mb-2 flex size-16 items-center justify-center rounded-full bg-primary text-on-primary shadow-[0_10px_24px_-8px_rgb(var(--shadow)/0.6)] ring-4 ring-bg"
              >
                <Mic className="size-7" aria-hidden="true" />
              </button>
            </li>
          ),
        )}
      </ul>
    </nav>
  )
}

export function AppShell() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return (
    <div className="flex min-h-dvh bg-bg">
      <a href="#main" className="sr-only z-[90] rounded bg-card px-4 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
        Skip to content
      </a>
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <MobileHeader />
        <main id="main" className="flex-1 pb-28 lg:pb-12">
          <Outlet />
        </main>
      </div>
      <BottomNav />
    </div>
  )
}

export function PageHeader({ title, description, action }) {
  return (
    <div className="flex flex-col gap-4 border-b border-line pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex flex-col gap-1">
        <h1 className="font-serif text-[38px] leading-none font-semibold text-ink text-balance lg:text-[46px]">{title}</h1>
        {description && <p className="max-w-xl text-[15px] leading-relaxed text-ink-2 text-pretty">{description}</p>}
      </div>
      {action && <div className="flex flex-wrap gap-2">{action}</div>}
    </div>
  )
}

export function Page({ children, className }) {
  return <div className={cn('mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-10 lg:py-10', className)}>{children}</div>
}
