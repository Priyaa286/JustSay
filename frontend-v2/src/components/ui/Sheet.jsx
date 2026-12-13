import { useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { cn } from '../../utils/format'

/**
 * Bottom sheet on mobile, centered dialog on desktop. Traps focus, closes on
 * Escape and backdrop click, and restores focus to the opener.
 */
export function Sheet({ open, onClose, title, description, children, footer, size = 'md' }) {
  const panelRef = useRef(null)
  const titleId = useId()
  const descId = useId()

  useEffect(() => {
    if (!open) return
    const previous = document.activeElement
    const panel = panelRef.current
    const focusables = () =>
      panel?.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])') ?? []
    requestAnimationFrame(() => {
      const first = panel?.querySelector('[data-autofocus]') || focusables()[0]
      first?.focus()
    })
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onClose()
      }
      if (e.key === 'Tab') {
        const items = Array.from(focusables()).filter((el) => !el.disabled)
        if (!items.length) return
        const [first, last] = [items[0], items[items.length - 1]]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
      previous?.focus?.()
    }
  }, [open, onClose])

  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-end justify-center lg:items-center lg:p-6">
      <div className="animate-fade-in absolute inset-0 bg-ink/40" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        className={cn(
          'animate-sheet-up lg:animate-rise relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-2xl border border-line bg-card shadow-2xl lg:rounded-2xl',
          size === 'lg' ? 'lg:max-w-2xl' : 'lg:max-w-lg',
        )}
      >
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-line lg:hidden" aria-hidden="true" />
        <div className="flex items-start justify-between gap-4 px-5 pt-4 pb-3 lg:px-6 lg:pt-6">
          <div className="flex flex-col gap-1">
            <h2 id={titleId} className="font-serif text-[26px] leading-tight font-semibold text-ink">
              {title}
            </h2>
            {description && (
              <p id={descId} className="text-sm leading-relaxed text-ink-2">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="tactile -mr-2 inline-flex size-11 shrink-0 items-center justify-center rounded-full text-ink-2 hover:bg-recess hover:text-ink"
            aria-label="Close"
          >
            <X className="size-5" />
          </button>
        </div>
        <div className="perforation mx-5 lg:mx-6" aria-hidden="true" />
        <div className="flex-1 overflow-y-auto px-5 py-5 lg:px-6">{children}</div>
        {footer && (
          <div className="flex flex-col-reverse gap-2 border-t border-line bg-recess/50 px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:flex-row sm:justify-end lg:px-6">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}
