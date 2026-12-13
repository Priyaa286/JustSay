import { forwardRef, useId } from 'react'
import { AlertTriangle, Loader2, RefreshCw } from 'lucide-react'
import { cn, formatINR, initials } from '../../utils/format'

const VARIANTS = {
  primary: 'bg-primary text-on-primary hover:bg-primary-strong shadow-[0_2px_0_rgb(0_0_0/0.12)]',
  secondary: 'bg-card text-ink border border-line hover:bg-recess',
  ghost: 'text-ink-2 hover:text-ink hover:bg-recess',
  danger: 'bg-debit-bg text-debit border border-debit/25 hover:border-debit/50',
  success: 'bg-credit text-card hover:opacity-90',
}
const SIZES = {
  sm: 'h-9 px-3 text-sm gap-1.5',
  md: 'h-12 px-5 text-[15px] gap-2',
  lg: 'h-14 px-6 text-base gap-2.5',
  icon: 'size-12 justify-center',
}

export const Button = forwardRef(function Button(
  { variant = 'primary', size = 'md', loading = false, className, children, disabled, type = 'button', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={cn(
        'tactile inline-flex shrink-0 items-center justify-center rounded-lg font-medium whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-55',
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...props}
    >
      {loading && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  )
})

export function Field({ label, hint, error, children, id: idProp }) {
  const autoId = useId()
  const id = idProp || autoId
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-ink">
        {label}
      </label>
      {children(id, error ? `${id}-err` : hint ? `${id}-hint` : undefined)}
      {error ? (
        <p id={`${id}-err`} className="text-sm text-debit">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-sm text-ink-2">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

export const inputClass =
  'h-12 w-full rounded-lg border border-line bg-card px-3.5 text-[15px] text-ink placeholder:text-ink-2/70 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20'

export function Segmented({ options, value, onChange, label, size = 'md' }) {
  return (
    <div role="radiogroup" aria-label={label} className="recessed inline-flex gap-1 p-1">
      {options.map((o) => {
        const active = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={cn(
              'tactile rounded-md px-3 font-medium',
              size === 'sm' ? 'h-8 text-[13px]' : 'h-10 text-sm',
              active ? 'bg-card text-ink shadow-sm' : 'text-ink-2 hover:text-ink',
            )}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

const BADGE_TONES = {
  neutral: 'bg-recess text-ink-2',
  credit: 'bg-credit-bg text-credit',
  debit: 'bg-debit-bg text-debit',
  primary: 'bg-primary/12 text-primary',
  outline: 'border border-line text-ink-2',
}
export function Badge({ tone = 'neutral', children, className }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[12px] font-medium whitespace-nowrap',
        BADGE_TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}

export function StatusBadge({ status }) {
  if (status === 'confirmed') return <Badge tone="outline">Confirmed</Badge>
  if (status === 'cancelled')
    return (
      <Badge tone="neutral" className="line-through decoration-ink-2/50">
        Cancelled
      </Badge>
    )
  return <Badge tone="primary">Pending</Badge>
}

export function Amount({ value, type, className, sign = true }) {
  const positive = type === 'payment'
  return (
    <span className={cn('num font-semibold', positive ? 'text-credit' : 'text-debit', className)}>
      {sign ? (positive ? '+ ' : '− ') : ''}
      {formatINR(value)}
    </span>
  )
}

export function Avatar({ name, size = 'md' }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full border border-line bg-recess font-serif font-semibold text-ink',
        size === 'lg' ? 'size-16 text-2xl' : size === 'sm' ? 'size-9 text-sm' : 'size-11 text-base',
      )}
    >
      {initials(name)}
    </span>
  )
}

export function Skeleton({ className }) {
  return <div className={cn('skeleton rounded-md', className)} aria-hidden="true" />
}

export function SkeletonRows({ rows = 4 }) {
  return (
    <div className="flex flex-col gap-3" role="status" aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-3">
          <Skeleton className="size-11 rounded-full" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-3.5 w-2/5" />
            <Skeleton className="h-3 w-1/4" />
          </div>
          <Skeleton className="h-4 w-16" />
        </div>
      ))}
    </div>
  )
}

export function EmptyState({ icon: Icon, title, children, action }) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-10 text-center">
      {Icon && (
        <span className="recessed inline-flex size-14 items-center justify-center rounded-full">
          <Icon className="size-6 text-ink-2" aria-hidden="true" />
        </span>
      )}
      <p className="font-serif text-2xl font-semibold text-ink text-balance">{title}</p>
      {children && <p className="max-w-sm text-sm leading-relaxed text-ink-2 text-pretty">{children}</p>}
      {action}
    </div>
  )
}

export function ErrorState({ error, onRetry, compact = false }) {
  const unavailable = error?.kind === 'unavailable'
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-start gap-3 rounded-paper border border-debit/25 bg-debit-bg',
        compact ? 'p-3' : 'p-4',
      )}
    >
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="mt-0.5 size-5 shrink-0 text-debit" aria-hidden="true" />
        <div className="flex flex-col gap-0.5">
          <p className="text-sm font-semibold text-ink">{unavailable ? 'Not available' : "Couldn't load this"}</p>
          <p className="text-sm leading-relaxed text-ink-2">{error?.message || 'Something went wrong.'}</p>
        </div>
      </div>
      {onRetry && !unavailable && (
        <Button variant="secondary" size="sm" onClick={() => onRetry()}>
          <RefreshCw className="size-4" aria-hidden="true" /> Try again
        </Button>
      )}
    </div>
  )
}

export function SectionHeader({ title, eyebrow, action, id }) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div className="flex flex-col gap-0.5">
        {eyebrow && <p className="text-[12px] font-semibold tracking-[0.14em] text-ink-2 uppercase">{eyebrow}</p>}
        <h2 id={id} className="font-serif text-[26px] leading-tight font-semibold text-ink text-balance">
          {title}
        </h2>
      </div>
      {action}
    </div>
  )
}

export function Wordmark({ className }) {
  return (
    <span className={cn('font-serif text-[28px] leading-none font-bold tracking-tight text-ink', className)}>
      justsay<span className="text-primary">.</span>
    </span>
  )
}
