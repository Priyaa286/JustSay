import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { LogOut } from 'lucide-react'
import { useSession } from '../context/SessionContext'
import { useToast } from '../context/ToastContext'
import { API_BASE_URL, LANGUAGES } from '../config'
import { speechSupported } from '../hooks/useSpeech'
import { Page, PageHeader } from '../components/layout/AppShell'
import { Button, Field, Segmented, inputClass } from '../components/ui/primitives'
import { isValidIndianMobile } from '../utils/format'

function Card({ title, description, children }) {
  return (
    <section className="paper flex flex-col gap-4 p-5 sm:p-6">
      <div className="flex flex-col gap-0.5">
        <h2 className="font-serif text-2xl font-semibold text-ink">{title}</h2>
        {description && <p className="text-sm leading-relaxed text-ink-2">{description}</p>}
      </div>
      {children}
    </section>
  )
}

export default function SettingsPage() {
  const { session, prefs, setPrefs, updateProfile, logout, isDemo } = useSession()
  const toast = useToast()
  const navigate = useNavigate()
  const [shopName, setShopName] = useState(session?.shopName || '')
  const [mobile, setMobile] = useState(session?.mobile || '')
  const [errors, setErrors] = useState({})

  const saveProfile = (e) => {
    e.preventDefault()
    const next = {}
    if (shopName.trim().length < 2) next.shopName = 'Enter your shop name.'
    if (mobile && !isValidIndianMobile(mobile)) next.mobile = 'Enter a valid 10-digit mobile number.'
    setErrors(next)
    if (Object.keys(next).length) return
    updateProfile({ shopName: shopName.trim(), mobile })
    toast('Shop profile saved on this device.', { tone: 'success' })
  }

  return (
    <Page className="max-w-3xl">
      <PageHeader title="Settings" />

      <Card title="Shop profile" description="Saved on this device only. The backend doesn't store shop profiles yet.">
        <form onSubmit={saveProfile} className="flex flex-col gap-4" noValidate>
          <Field label="Shop name" error={errors.shopName}>
            {(id, d) => <input id={id} aria-describedby={d} className={inputClass} value={shopName} onChange={(e) => setShopName(e.target.value)} maxLength={60} />}
          </Field>
          <Field label="Mobile number" error={errors.mobile}>
            {(id, d) => (
              <input id={id} aria-describedby={d} inputMode="numeric" className={`${inputClass} num`} value={mobile}
                onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))} />
            )}
          </Field>
          <Button type="submit" className="self-start">Save profile</Button>
        </form>
      </Card>

      <Card title="Language" description="Used for voice understanding and new reminder messages.">
        <div className="overflow-x-auto">
          <Segmented label="Preferred language" value={prefs.language} onChange={(language) => setPrefs({ language })}
            options={LANGUAGES.map((l) => ({ value: l.value, label: l.native }))} />
        </div>
      </Card>

      <Card title="Voice" description="JustSay can read answers aloud using your device's voice.">
        <label className="recessed flex min-h-14 cursor-pointer items-center justify-between gap-4 p-3.5">
          <span className="flex flex-col">
            <span className="text-sm font-medium text-ink">Speak answers aloud</span>
            <span className="text-[13px] text-ink-2">{speechSupported() ? 'Off by default.' : 'Not supported in this browser.'}</span>
          </span>
          <input type="checkbox" role="switch" className="size-5 accent-[var(--primary)]" disabled={!speechSupported()}
            checked={prefs.speakResponses} onChange={(e) => setPrefs({ speakResponses: e.target.checked })} />
        </label>
        <Field label="Spoken voice language">
          {(id) => (
            <select id={id} className={inputClass} value={prefs.voiceLanguage} onChange={(e) => setPrefs({ voiceLanguage: e.target.value })} disabled={!prefs.speakResponses}>
              <option value="ta-IN">Tamil (India)</option>
              <option value="en-IN">English (India)</option>
              <option value="hi-IN">Hindi (India)</option>
            </select>
          )}
        </Field>
      </Card>

      <Card title="Appearance">
        <Segmented label="Theme" value={prefs.theme} onChange={(theme) => setPrefs({ theme })}
          options={[{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }, { value: 'system', label: 'System' }]} />
      </Card>

      <Card title="Data" description={isDemo
        ? 'You are using demo mode: a sample shop kept in memory. Refreshing resets it. Nothing is sent to a server.'
        : `Connected to ${API_BASE_URL}. The backend has no sign-in yet, so anyone with this address shares the same khata.`}>
        <Button variant="danger" className="self-start" onClick={() => { logout(); navigate('/welcome', { replace: true }) }}>
          <LogOut className="size-4" aria-hidden="true" /> {isDemo ? 'Leave demo' : 'Disconnect'}
        </Button>
      </Card>
    </Page>
  )
}
