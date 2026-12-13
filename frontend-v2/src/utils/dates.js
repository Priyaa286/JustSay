export const PERIODS = [
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'This week' },
  { value: 'month', label: 'This month' },
]

/** Returns ISO `from`/`to` bounds for a named period or a specific YYYY-MM-DD day. */
export function rangeFor(period, day) {
  const now = new Date()
  if (day) {
    const start = new Date(`${day}T00:00:00`)
    const end = new Date(`${day}T23:59:59.999`)
    return { from: start.toISOString(), to: end.toISOString() }
  }
  const start = new Date(now)
  start.setHours(0, 0, 0, 0)
  if (period === 'week') {
    const dow = (start.getDay() + 6) % 7
    start.setDate(start.getDate() - dow)
  } else if (period === 'month') {
    start.setDate(1)
  }
  return { from: start.toISOString(), to: now.toISOString() }
}

export const periodLabel = (period, day) => {
  if (day) return new Date(`${day}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
  return PERIODS.find((p) => p.value === period)?.label.toLowerCase() ?? 'today'
}

export const todayInputValue = () => {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
