const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2, minimumFractionDigits: 0 })

export const formatINR = (value) => inr.format(Number(value) || 0)

export function formatDate(iso, { withTime = false } = {}) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  const today = new Date()
  const yesterday = new Date(Date.now() - 86400000)
  const sameDay = (a, b) => a.toDateString() === b.toDateString()
  const time = d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })
  if (sameDay(d, today)) return withTime ? `Today, ${time}` : 'Today'
  if (sameDay(d, yesterday)) return withTime ? `Yesterday, ${time}` : 'Yesterday'
  const date = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
  return withTime ? `${date}, ${time}` : date
}

export const initials = (name = '') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('')

export const isValidIndianMobile = (value) => /^[6-9]\d{9}$/.test(value)

export function cn(...parts) {
  return parts.filter(Boolean).join(' ')
}
