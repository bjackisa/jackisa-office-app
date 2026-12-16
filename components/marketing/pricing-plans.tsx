'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Check } from 'lucide-react'
import { PLANS } from '@/lib/marketing/plans'
import { formatMoney } from '@/lib/format'

export function PricingPlans() {
  const [annual, setAnnual] = useState(false)

  return (
    <>
      <div className="flex justify-center">
        <div className="inline-flex items-center rounded-full border border-line bg-surface p-1 shadow-soft">
          <button
            type="button"
            onClick={() => setAnnual(false)}
            className={`rounded-full px-4 py-2 text-[11px] font-semibold transition-colors ${!annual ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground'}`}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setAnnual(true)}
            className={`rounded-full px-4 py-2 text-[11px] font-semibold transition-colors ${annual ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground'}`}
          >
            Annual <span className="ml-1 text-success">−12%</span>
          </button>
        </div>
      </div>

      <div className="mt-10 grid gap-4 lg:grid-cols-3">
        {PLANS.map((plan) => (
          <div key={plan.name} className={`relative flex h-full flex-col rounded-3xl border p-6 sm:p-8 ${plan.featured ? 'border-primary/25 bg-[#070b14] text-white shadow-float' : 'border-line/70 bg-surface shadow-soft'}`}>
            {plan.featured ? <span className="absolute right-6 top-6 rounded-full bg-white/10 px-2.5 py-1 text-[8px] font-semibold uppercase tracking-[0.18em] text-white/60">Most chosen</span> : null}
            <p className={`text-[10px] font-semibold uppercase tracking-[0.18em] ${plan.featured ? 'text-white/40' : 'text-muted-foreground'}`}>{plan.name}</p>
            <p className={`mt-6 text-4xl font-semibold tracking-[-0.05em] ${plan.featured ? 'text-white' : 'text-foreground'}`}>
              {formatMoney(annual ? plan.annual : plan.monthly, 'UGX')}
              <span className={`ml-1 text-[10px] font-medium ${plan.featured ? 'text-white/35' : 'text-muted-foreground'}`}>{annual ? '/ year' : '/ month'}</span>
            </p>
            <p className={`mt-2 text-[12px] ${plan.featured ? 'text-white/45' : 'text-muted-foreground'}`}>{plan.copy}</p>
            <ul className={`mt-7 flex-1 space-y-3 border-t pt-6 ${plan.featured ? 'border-white/10' : 'border-line/70'}`}>
              {plan.features.map((feature) => (
                <li key={feature} className={`flex items-start gap-2.5 text-[12px] leading-5 ${plan.featured ? 'text-white/60' : 'text-muted-foreground'}`}>
                  <Check className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${plan.featured ? 'text-emerald-400' : 'text-success'}`} /> {feature}
                </li>
              ))}
            </ul>
            <Link href={`/auth/register?plan=${annual ? plan.annualCode : plan.code}`} className={`mt-7 inline-flex h-11 items-center justify-center rounded-full text-[11px] font-semibold transition-colors ${plan.featured ? 'bg-white text-[#070b14] hover:bg-blue-100' : 'border border-line hover:border-line-strong'}`}>
              Start free trial
            </Link>
          </div>
        ))}
      </div>
    </>
  )
}
