import { BookOpen, Mic } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useActions } from '../../context/ActionsContext'
import { Button } from '../ui/primitives'

export function Hero({ shopName }) {
  const navigate = useNavigate()
  const { openVoice } = useActions()
  return (
    <section aria-labelledby="hero-title" className="paper relative overflow-hidden">
      <div className="grid lg:grid-cols-[1.05fr_1fr]">
        <div className="relative order-2 flex flex-col justify-between gap-8 p-6 sm:p-8 lg:order-1 lg:p-10">
          <div className="flex flex-col gap-5">
            <p className="text-[12px] font-semibold tracking-[0.18em] text-primary uppercase">
              {shopName ? `Namaste, ${shopName}` : 'Namaste'}
            </p>
            <h1 id="hero-title" className="font-serif text-[42px] leading-[1.02] font-semibold text-ink text-balance sm:text-[54px] xl:text-[62px]">
              Your shop runs on trust. <span className="text-primary italic">Your khata should too.</span>
            </h1>
            <p className="max-w-md text-[17px] leading-relaxed text-ink-2 text-pretty">
              Just speak. We&apos;ll remember every udhaar and every payment.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button size="lg" onClick={() => openVoice()}>
              <Mic className="size-5" aria-hidden="true" /> Start speaking
            </Button>
            <Button size="lg" variant="secondary" onClick={() => navigate('/khata')}>
              <BookOpen className="size-5" aria-hidden="true" /> Explore your khata
            </Button>
          </div>
        </div>
        <figure className="relative order-1 min-h-64 lg:order-2 lg:min-h-full">
          <img
            src="/images/hero-shopkeeper.png"
            alt="A kirana shopkeeper behind his grocery counter, speaking into his phone to record a customer's credit"
            className="absolute inset-0 size-full object-cover"
            fetchPriority="high"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-ink/35 via-transparent to-transparent lg:bg-gradient-to-r lg:from-card lg:via-transparent" aria-hidden="true" />
          <figcaption className="absolute right-4 bottom-4 left-4 lg:left-auto">
            <span className="inline-flex rounded-full bg-card/92 px-3 py-1.5 font-serif text-[15px] text-ink italic shadow-sm">
              &ldquo;Ravi ku 500 rupees kadana ezhuthikko.&rdquo;
            </span>
          </figcaption>
        </figure>
      </div>
    </section>
  )
}
