import type { Metadata } from 'next'
import Image from 'next/image'
import { Clock, Mail, MapPin, MessageCircle, Phone, Users } from 'lucide-react'
import { MarketingShell } from '@/components/marketing/marketing-shell'
import { PageHero } from '@/components/marketing/page-hero'
import { CtaBand } from '@/components/marketing/cta-band'
import { ContactForm } from '@/components/marketing/contact-form'
import { JsonLd } from '@/components/marketing/json-ld'
import { Reveal } from '@/components/marketing/motion'
import { breadcrumbSchema, marketingMetadata } from '@/lib/seo'

export const metadata: Metadata = marketingMetadata({
  title: 'Contact',
  description: 'Talk to the Jackisa Office team about a walkthrough, a security review or bringing your company onto one operating system.',
  path: '/contact',
  keywords: ['contact Jackisa Office', 'book demo business software Uganda', 'sales Jackisa Office'],
})

const CHANNELS = [
  { icon: Mail, label: 'Email', value: 'info@jackisa.com', href: 'mailto:info@jackisa.com' },
  { icon: Phone, label: 'Phone', value: '+256 702 860347', href: 'tel:+256702860347' },
  { icon: MessageCircle, label: 'WhatsApp', value: '+256 702 860347', href: 'https://wa.me/256702860347' },
  { icon: MapPin, label: 'Office', value: 'Kampala, Uganda', href: 'https://www.google.com/maps/place/Kampala,+Uganda' },
  { icon: Clock, label: 'Hours', value: 'Mon–Fri, 08:00–18:00 EAT', href: undefined },
]

export default function ContactPage() {
  return (
    <MarketingShell theme="auto">
      <JsonLd data={breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Contact', path: '/contact' }])} />
      <PageHero
        eyebrow="Contact"
        title={<>Let's put the business <span className="font-editorial italic text-white/50">on one system.</span></>}
        description="Tell us how the company runs today. We will show you where Jackisa Office fits, what it replaces and what it changes."
        primary={{ label: 'Start free trial', href: '/auth/register' }}
        secondary={{ label: 'See pricing', href: '/pricing' }}
        meta={<><span>Walkthroughs</span><span>Security reviews</span><span>Partnerships</span></>}
      />

      <section className="relative -mt-10 px-5 sm:px-8">
        <div className="mx-auto grid max-w-7xl grid-cols-3 gap-3">
          {[
            ['/images/marketing/hero-team.jpg', 'The team in a working session'],
            ['/images/marketing/community-meeting.jpg', 'A community meeting in Uganda'],
            ['/images/marketing/hospitality-reception.jpg', 'A front desk team at work'],
          ].map(([src, alt], index) => (
            <Reveal key={src} delay={index * 60}>
              <div className={`relative overflow-hidden rounded-3xl border border-line/70 shadow-soft ${index === 1 ? 'aspect-[4/5] md:-mt-8' : 'aspect-[4/5]'}`}>
                <Image src={src} alt={alt} fill sizes="33vw" className="object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#050914]/45 to-transparent" />
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="px-5 py-20 sm:px-8 sm:py-28">
        <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[0.85fr_1.15fr]">
          <Reveal>
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-primary">Talk to a person</p>
            <h2 className="mt-4 text-[clamp(2rem,4vw,3.2rem)] font-semibold leading-[0.98] tracking-[-0.05em]">A real conversation, not a funnel.</h2>
            <p className="mt-4 max-w-md text-sm leading-7 text-muted-foreground">We will ask about the business, the team and the workflow that hurts. Then we will show you the part of the system that changes it.</p>
            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              {CHANNELS.map((channel) => {
                const content = (
                  <>
                    <channel.icon className="h-4 w-4 text-primary" />
                    <p className="mt-4 text-[9px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">{channel.label}</p>
                    <p className="mt-1 text-[12px] font-medium">{channel.value}</p>
                  </>
                )
                return channel.href ? (
                  <a key={channel.label} href={channel.href} className="group rounded-2xl border border-line/70 bg-surface p-4 shadow-soft transition-colors hover:border-line-strong">{content}</a>
                ) : (
                  <div key={channel.label} className="rounded-2xl border border-line/70 bg-surface p-4 shadow-soft">{content}</div>
                )
              })}
            </div>
            <div className="mt-8 flex items-start gap-3 rounded-2xl border border-line/70 bg-surface-2/60 p-4">
              <Users className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <p className="text-[11px] leading-5 text-muted-foreground">For support with an existing workspace, sign in and use the help desk so the request carries your company context.</p>
            </div>
          </Reveal>

          <Reveal delay={100}>
            <ContactForm />
          </Reveal>
        </div>
      </section>

      <section className="bg-surface-2/60 px-5 py-16 sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <MessageCircle className="h-5 w-5 text-primary" />
            <p className="text-[12px] text-muted-foreground">Prefer a structured walkthrough? Ask for a 30-minute operating review.</p>
          </div>
          <a href="mailto:info@jackisa.com?subject=Operating%20review" className="inline-flex h-10 items-center gap-2 rounded-full bg-foreground px-4 text-[11px] font-semibold text-background transition-opacity hover:opacity-90">
            Request a review
          </a>
        </div>
      </section>

      <CtaBand eyebrow="Start now" title="The trial is the fastest way to see it." copy="Create a workspace, add the first invoice, and see the operating picture take shape." />
    </MarketingShell>
  )
}
