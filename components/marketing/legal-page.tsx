import Link from 'next/link'
import { ArrowUpRight, Mail, MessageCircle, Phone } from 'lucide-react'
import { MarketingShell } from '@/components/marketing/marketing-shell'
import { Reveal } from '@/components/marketing/motion'

export type LegalSection = {
  id: string
  title: string
  body: string[]
  bullets?: string[]
}

export function LegalPage({
  eyebrow,
  title,
  updated,
  intro,
  sections,
}: {
  eyebrow: string
  title: string
  updated: string
  intro: string
  sections: LegalSection[]
}) {
  return (
    <MarketingShell>
      <section className="relative overflow-hidden border-b border-line/70 bg-surface-2/50 px-5 pb-14 pt-20 sm:px-8 sm:pb-20 sm:pt-24">
        <div className="pointer-events-none absolute inset-0 hero-grid-dark opacity-50" />
        <div className="relative mx-auto max-w-5xl">
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-primary">{eyebrow}</p>
          <h1 className="mt-4 text-[clamp(2.8rem,6vw,5rem)] font-semibold leading-[0.94] tracking-[-0.06em]">{title}</h1>
          <p className="mt-5 max-w-2xl text-sm leading-7 text-muted-foreground">{intro}</p>
          <p className="mt-6 text-[11px] uppercase tracking-[0.16em] text-faint">Last updated {updated}</p>
        </div>
      </section>

      <section className="px-5 py-16 sm:px-8 sm:py-20">
        <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-[220px_1fr] lg:items-start">
          <aside className="hidden lg:block">
            <div className="sticky top-24">
              <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-faint">On this page</p>
              <nav className="mt-4 space-y-1.5" aria-label="Legal sections">
                {sections.map((section, index) => (
                  <a key={section.id} href={`#${section.id}`} className="flex gap-2 text-[11px] leading-5 text-muted-foreground transition-colors hover:text-foreground">
                    <span className="font-mono text-[9px] text-faint">{String(index + 1).padStart(2, '0')}</span>
                    <span>{section.title}</span>
                  </a>
                ))}
              </nav>
            </div>
          </aside>

          <div className="min-w-0">
            <div className="space-y-10">
              {sections.map((section, index) => (
                <Reveal key={section.id} as="section" className="scroll-mt-28 border-t border-line/70 pt-8" delay={0}>
                  <div id={section.id}>
                    <p className="font-mono text-[10px] text-faint">{String(index + 1).padStart(2, '0')}</p>
                    <h2 className="mt-2 text-xl font-semibold tracking-[-0.025em]">{section.title}</h2>
                    <div className="mt-3 space-y-3">
                      {section.body.map((paragraph) => (
                        <p key={paragraph} className="text-[13px] leading-7 text-muted-foreground">{paragraph}</p>
                      ))}
                    </div>
                    {section.bullets?.length ? (
                      <ul className="mt-4 space-y-2 rounded-2xl border border-line/70 bg-surface p-4 shadow-soft">
                        {section.bullets.map((bullet) => (
                          <li key={bullet} className="flex gap-2.5 text-[12px] leading-6 text-muted-foreground">
                            <span className="mt-2.5 h-1 w-1 shrink-0 rounded-full bg-primary" />
                            {bullet}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                </Reveal>
              ))}
            </div>

            <div className="mt-12 rounded-3xl border border-line/70 bg-surface p-6 shadow-soft sm:p-8">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-primary">Contact</p>
              <h2 className="mt-3 text-xl font-semibold tracking-[-0.025em]">Questions about this document?</h2>
              <p className="mt-2 max-w-xl text-[12px] leading-6 text-muted-foreground">
                Write to Jackisa Technologies SMC Limited. We aim to respond within five working days.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                <a href="mailto:info@jackisa.com" className="inline-flex h-10 items-center gap-2 rounded-full bg-foreground px-4 text-[11px] font-semibold text-background transition-opacity hover:opacity-90">
                  <Mail className="h-3.5 w-3.5" /> info@jackisa.com
                </a>
                <a href="tel:+256702860347" className="inline-flex h-10 items-center gap-2 rounded-full border border-line px-4 text-[11px] font-medium transition-colors hover:border-line-strong">
                  <Phone className="h-3.5 w-3.5" /> +256 702 860347
                </a>
                <a href="https://wa.me/256702860347" target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-2 rounded-full border border-line px-4 text-[11px] font-medium transition-colors hover:border-line-strong">
                  <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                </a>
                <Link href="/contact" className="inline-flex h-10 items-center gap-2 rounded-full border border-line px-4 text-[11px] font-medium transition-colors hover:border-line-strong">
                  Contact page <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </MarketingShell>
  )
}
