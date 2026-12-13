import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Info, Server, Sparkles } from 'lucide-react'
import { useSession } from '../context/SessionContext'
import { LIVE_BACKEND_CONFIGURED } from '../config'
import { Button, Field, Wordmark, inputClass } from '../components/ui/primitives'
import { cn, isValidIndianMobile } from '../utils/format'

export default function WelcomePage() {
  const { enter } = useSession()
  const navigate = useNavigate()
  const [shopName, setShopName] = useState('')
  const [mobile, setMobile] = useState('')
  const [errors, setErrors] = useState({})

  const validate = ({ needMobile }) => {
    const next = {}
    if (shopName.trim().length < 2) next.shopName = 'Enter your shop name.'
    if (needMobile && !isValidIndianMobile(mobile)) next.mobile = 'Enter a valid 10-digit mobile number.'
    else if (mobile && !isValidIndianMobile(mobile)) next.mobile = 'Enter a valid 10-digit mobile number.'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const requestOtp = (e) => {
    e.preventDefault()
    if (!validate({ needMobile: true })) return
    navigate('/verify', { state: { shopName: shopName.trim(), mobile } })
  }

  const go = (mode) => {
    if (!validate({ needMobile: false })) return
    enter({ shopName, mobile, mode })
    navigate('/', { replace: true })
  }

  return (
    <div className="flex min-h-dvh flex-col bg-bg lg:flex-row">
      <div className="relative h-56 shrink-0 sm:h-72 lg:h-auto lg:w-1/2">
        <img src="/images/hero-shopkeeper.png" alt="" className="absolute inset-0 size-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/10 to-transparent lg:bg-gradient-to-r lg:from-transparent lg:via-transparent lg:to-bg/40" aria-hidden="true" />
        <p className="absolute bottom-6 left-6 hidden max-w-sm font-serif text-4xl leading-tight font-semibold text-card text-balance lg:block">
          Every udhaar remembered. Every payment counted.
        </p>
      </div>

      <main className="flex flex-1 items-start justify-center px-5 pt-2 pb-10 lg:items-center lg:px-12">
        <div className="flex w-full max-w-md flex-col gap-7">
          <div className="flex flex-col gap-3">
            <Wordmark className="text-[40px]" />
            <h1 className="font-serif text-[30px] leading-tight font-semibold text-ink text-balance">Your shop&apos;s khata, kept by voice.</h1>
            <p className="text-[15px] leading-relaxed text-ink-2">Speak your credits and payments in Tamil, Tanglish, English or Hindi.</p>
          </div>

          <form onSubmit={requestOtp} className="flex flex-col gap-4" noValidate>
            <Field label="Shop name" error={errors.shopName}>
              {(id, d) => (
                <input id={id} aria-describedby={d} aria-invalid={!!errors.shopName} className={inputClass} value={shopName}
                  onChange={(e) => setShopName(e.target.value)} placeholder="Sri Murugan Stores" maxLength={60} autoComplete="organization" />
              )}
            </Field>
            <Field label="Mobile number" error={errors.mobile}>
              {(id, d) => (
                <div className="flex gap-2">
                  <span className="recessed inline-flex h-12 items-center px-3.5 text-ink-2">+91</span>
                  <input id={id} aria-describedby={d} aria-invalid={!!errors.mobile} inputMode="numeric" autoComplete="tel-national"
                    className={cn(inputClass, 'num')} value={mobile} placeholder="98765 43210"
                    onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))} />
                </div>
              )}
            </Field>
            <Button type="submit" size="lg">
              Continue with OTP
            </Button>
          </form>

          <div className="flex items-center gap-3 text-[13px] text-ink-2">
            <span className="h-px flex-1 bg-line" /> or explore without signing in <span className="h-px flex-1 bg-line" />
          </div>

          <div className="flex flex-col gap-2.5">
            <Button variant="secondary" size="lg" onClick={() => go('demo')}>
              <Sparkles className="size-5" aria-hidden="true" /> Try demo mode
            </Button>
            {LIVE_BACKEND_CONFIGURED && (
              <Button variant="ghost" onClick={() => go('live')}>
                <Server className="size-4" aria-hidden="true" /> Connect to backend (no sign-in)
              </Button>
            )}
          </div>

          <p className="flex items-start gap-2 rounded-paper bg-recess p-3.5 text-[13px] leading-relaxed text-ink-2">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            Demo mode uses a sample shop stored only in this browser tab. OTP sign-in needs backend support that isn&apos;t available yet.
          </p>
        </div>
      </main>
    </div>
  )
}
