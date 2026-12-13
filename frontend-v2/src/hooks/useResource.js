import { useCallback, useEffect, useRef, useState } from 'react'

const listeners = new Set()

/** Ask every mounted resource with a matching tag to refetch. */
export function invalidate(...tags) {
  listeners.forEach((listener) => listener(tags))
}

/**
 * Small fetch-state hook: { data, error, loading, reload }.
 * Errors are kept and shown — they are never swapped for placeholder data.
 */
export function useResource(fetcher, deps = [], { tags = [], enabled = true } = {}) {
  const [state, setState] = useState({ data: undefined, error: null, loading: enabled })
  const fetcherRef = useRef(fetcher)
  fetcherRef.current = fetcher
  const runId = useRef(0)

  const run = useCallback(
    async ({ silent = false } = {}) => {
      if (!enabled) return
      const id = ++runId.current
      setState((s) => ({ ...s, loading: !silent || s.data === undefined, error: silent ? s.error : null }))
      try {
        const data = await fetcherRef.current()
        if (id === runId.current) setState({ data, error: null, loading: false })
      } catch (error) {
        if (id === runId.current) setState((s) => ({ data: s.data, error, loading: false }))
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [enabled, ...deps],
  )

  useEffect(() => {
    run()
  }, [run])

  const tagKey = tags.join('|')
  useEffect(() => {
    const listener = (changed) => {
      if (!tagKey || changed.some((t) => tagKey.split('|').includes(t))) run({ silent: true })
    }
    listeners.add(listener)
    return () => listeners.delete(listener)
  }, [run, tagKey])

  return { ...state, reload: run }
}
