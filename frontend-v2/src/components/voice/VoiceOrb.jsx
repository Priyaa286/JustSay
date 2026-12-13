import { AlertCircle, Check, Loader2, Mic, Square } from 'lucide-react'
import { cn } from '../../utils/format'

export const ORB_COPY = {
  idle: 'Tap and tell me...',
  recording: "I'm listening...",
  processing: 'Understanding your words...',
  ready: "Here's what I heard.",
  answer: "Here's what I found.",
  success: 'Saved to your khata.',
  error: "Let's try that again.",
}

/** Presentational orb. State drives visuals; the parent owns real recording. */
export function VoiceOrb({ state = 'idle', levels = [], onPress, size = 'lg', disabled = false, label }) {
  const big = size === 'lg'
  const recording = state === 'recording'
  const processing = state === 'processing'
  const Icon =
    state === 'success' ? Check : state === 'error' ? AlertCircle : recording ? Square : processing ? Loader2 : Mic
  const ariaLabel =
    label || (recording ? 'Stop recording' : processing ? 'Processing your recording' : 'Start recording a voice entry')

  return (
    <div className={cn('relative flex items-center justify-center', big ? 'size-52 sm:size-60' : 'size-36')}>
      {recording && (
        <div className="absolute inset-0 flex items-center justify-center gap-[3px]" aria-hidden="true">
          {levels.map((l, i) => {
            const angle = (i / levels.length) * 360
            return (
              <span
                key={i}
                className="absolute left-1/2 top-1/2 w-[3px] origin-bottom rounded-full bg-primary/55"
                style={{
                  height: `${(big ? 16 : 10) + l * (big ? 34 : 20)}px`,
                  transform: `translate(-50%, -100%) rotate(${angle}deg) translateY(-${big ? 74 : 50}px)`,
                  transition: 'height 80ms linear',
                }}
              />
            )
          })}
        </div>
      )}
      {processing && (
        <span
          className={cn(
            'animate-spin-slow absolute rounded-full border-2 border-dashed border-primary/45',
            big ? 'inset-3' : 'inset-1',
          )}
          aria-hidden="true"
        />
      )}
      <button
        type="button"
        onClick={onPress}
        disabled={disabled || processing}
        aria-label={ariaLabel}
        aria-pressed={recording}
        className={cn(
          'tactile relative flex items-center justify-center rounded-full text-on-primary disabled:cursor-wait',
          big ? 'size-36 sm:size-40' : 'size-24',
          state === 'success' ? 'bg-credit' : state === 'error' ? 'bg-debit' : 'bg-primary hover:bg-primary-strong',
          state === 'idle' && 'animate-breathe',
        )}
        style={{
          boxShadow:
            'inset 0 -10px 24px rgb(0 0 0 / 0.18), inset 0 8px 18px rgb(255 255 255 / 0.18), 0 14px 30px -12px rgb(var(--shadow) / 0.55)',
        }}
      >
        <Icon className={cn(big ? 'size-12' : 'size-9', processing && 'animate-spin')} strokeWidth={1.75} aria-hidden="true" />
      </button>
    </div>
  )
}
