import { useCallback, useEffect, useRef, useState } from 'react'

const PREFERRED_TYPES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus']

export const recordingSupported = () =>
  typeof window !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof window.MediaRecorder !== 'undefined'

/**
 * Real microphone recording with MediaRecorder. Recording only starts from an
 * explicit user action (start()). Live input levels drive the waveform.
 */
export function useRecorder({ maxSeconds = 30 } = {}) {
  const [status, setStatus] = useState('idle')
  const [levels, setLevels] = useState(() => Array(24).fill(0))
  const [elapsed, setElapsed] = useState(0)
  const [error, setError] = useState(null)
  const recorderRef = useRef(null)
  const streamRef = useRef(null)
  const chunksRef = useRef([])
  const rafRef = useRef(0)
  const audioCtxRef = useRef(null)
  const timerRef = useRef(0)
  const resolveRef = useRef(null)

  const cleanup = useCallback(() => {
    cancelAnimationFrame(rafRef.current)
    clearInterval(timerRef.current)
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    audioCtxRef.current?.close().catch(() => {})
    audioCtxRef.current = null
    setLevels(Array(24).fill(0))
  }, [])

  useEffect(() => cleanup, [cleanup])

  const stop = useCallback(() => {
    return new Promise((resolve) => {
      const rec = recorderRef.current
      if (!rec || rec.state === 'inactive') return resolve(null)
      resolveRef.current = resolve
      rec.stop()
    })
  }, [])

  const start = useCallback(async () => {
    setError(null)
    if (!recordingSupported()) {
      setError('This browser cannot record audio. Type your entry instead.')
      setStatus('error')
      return false
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
      streamRef.current = stream
      const mimeType = PREFERRED_TYPES.find((t) => MediaRecorder.isTypeSupported?.(t))
      const rec = new MediaRecorder(stream, mimeType ? { mimeType } : undefined)
      chunksRef.current = []
      rec.ondataavailable = (e) => e.data.size && chunksRef.current.push(e.data)
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || 'audio/webm' })
        cleanup()
        setStatus('stopped')
        resolveRef.current?.(blob.size ? blob : null)
        resolveRef.current = null
      }
      recorderRef.current = rec

      const AudioCtx = window.AudioContext || window.webkitAudioContext
      if (AudioCtx) {
        const ctx = new AudioCtx()
        audioCtxRef.current = ctx
        const analyser = ctx.createAnalyser()
        analyser.fftSize = 64
        ctx.createMediaStreamSource(stream).connect(analyser)
        const buf = new Uint8Array(analyser.frequencyBinCount)
        const tick = () => {
          analyser.getByteFrequencyData(buf)
          setLevels(Array.from({ length: 24 }, (_, i) => (buf[i + 2] || 0) / 255))
          rafRef.current = requestAnimationFrame(tick)
        }
        tick()
      }

      rec.start(250)
      setElapsed(0)
      const startedAt = Date.now()
      timerRef.current = setInterval(() => {
        const secs = Math.floor((Date.now() - startedAt) / 1000)
        setElapsed(secs)
        if (secs >= maxSeconds) rec.state !== 'inactive' && rec.stop()
      }, 250)
      setStatus('recording')
      return true
    } catch (err) {
      cleanup()
      const denied = err?.name === 'NotAllowedError' || err?.name === 'SecurityError'
      setError(
        denied
          ? 'Microphone access was blocked. Allow it in your browser settings, or type your entry instead.'
          : 'Could not start the microphone. Check that one is connected.',
      )
      setStatus('error')
      return false
    }
  }, [cleanup, maxSeconds])

  const reset = useCallback(() => {
    if (recorderRef.current?.state === 'recording') {
      resolveRef.current = null
      recorderRef.current.onstop = null
      recorderRef.current.stop()
    }
    cleanup()
    setStatus('idle')
    setError(null)
    setElapsed(0)
  }, [cleanup])

  return { status, levels, elapsed, error, start, stop, reset }
}
