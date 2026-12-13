import { API_BASE_URL } from '../config'

export class ApiError extends Error {
  constructor(message, { status = 0, data = null, kind = 'http' } = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.data = data
    this.kind = kind
  }
}

/** Raised when a feature is intentionally unavailable (demo limits, missing auth). */
export class UnavailableError extends Error {
  constructor(message) {
    super(message)
    this.name = 'UnavailableError'
    this.kind = 'unavailable'
  }
}

function extractMessage(data, fallback) {
  if (!data) return fallback
  if (typeof data === 'string') return data
  return data.detail?.toString?.() || data.message || data.error || fallback
}

export async function request(path, { method = 'GET', body, query, formData, headers = {}, signal } = {}) {
  if (!API_BASE_URL) {
    throw new UnavailableError('No backend is configured. Set VITE_API_BASE_URL to use live data.')
  }
  const url = new URL(API_BASE_URL + path)
  if (query) {
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, value)
    })
  }

  const init = { method, signal, headers: { Accept: 'application/json', ...headers } }
  if (formData) {
    init.body = formData
  } else if (body !== undefined) {
    init.headers['Content-Type'] = 'application/json'
    init.body = JSON.stringify(body)
  }

  let response
  try {
    response = await fetch(url, init)
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new ApiError('Could not reach the JustSay server. Check your connection and try again.', {
      kind: 'network',
    })
  }

  const text = await response.text()
  let data = null
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = text
    }
  }

  if (!response.ok || (data && data.success === false)) {
    throw new ApiError(extractMessage(data, `Request failed (${response.status})`), {
      status: response.status,
      data,
    })
  }
  return data
}

/** Accepts either a bare array or a `{ items | data | results: [] }` envelope. */
export function unwrapList(data, key) {
  if (Array.isArray(data)) return data
  if (!data || typeof data !== 'object') return []
  return data[key] || data.items || data.data || data.results || []
}

export function unwrapItem(data, key) {
  if (!data || typeof data !== 'object') return data
  return data[key] || data.data || data
}
