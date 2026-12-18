import Link from 'next/link'
import { ArrowUpRight, Mail, MapPin, MessageCircle, Phone } from 'lucide-react'
import { SocialLinks } from '@/components/marketing/social-links'

const LOGO = '/jackisa-mark.png'

const COLUMNS = [
  {
    title: 'Platform',
    links: [
      ['Product', '/product'],
      ['Solutions', '/solutions'],
      ['Pricing', '/pricing'],
      ['Security', '/security'],
    ],
  },
  {
    title: 'Company',
    links: [
      ['About', '/company'],
      ['Contact', '/contact'],
      ['Trust', '/security'],
    ],
  },
  {
    title: 'Resources',
    links: [
      ['Getting started', '/auth/register'],
      ['Sign in', '/auth/login'],
      ['Privacy', '/legal/privacy'],
      ['Terms', '/legal/terms'],
    ],
  },
]

export function SiteFooter() {
  return (
    <footer data-nav-dark className="relative overflow-hidden mesh-ink text-white">
      <div className="pointer-events-none absolute inset-0 hero-grid opacity-40" />
      <div className="relative mx-auto max-w-7xl px-5 pb-8 pt-20 sm:px-8">
        <div className="grid gap-12 border-b border-white/10 pb-14 lg:grid-cols-[1.35fr_1fr]">
          <div>
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-white/10 p-1.5 ring-1 ring-white/15">
                <img src={LOGO} alt="Jackisa Office" className="h-full w-full object-contain" />
              </span>
              <span className="text-[15px] font-semibold tracking-[-0.03em]">Jackisa Office</span>
            </div>
            <p className="mt-6 max-w-md text-4xl font-semibold leading-[1.02] tracking-[-0.05em] sm:text-5xl">
              The business <span className="font-editorial italic text-gradient">operating system.</span>
            </p>
            <p className="mt-5 max-w-sm text-sm leading-6 text-white/45">
              One calm system for finance, people, commerce, education and control. Built for companies that intend to last.
            </p>
            <div className="mt-7 flex flex-wrap gap-2">
              <Link href="/contact" className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-4 text-[11px] font-semibold text-[#070b14] transition-colors hover:bg-blue-100">
                Talk to the team <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
              <a href="mailto:info@jackisa.com" className="inline-flex h-10 items-center gap-2 rounded-full border border-white/15 px-4 text-[11px] font-medium text-white/70 transition-colors hover:bg-white/[0.06] hover:text-white">
                <Mail className="h-3.5 w-3.5" /> info@jackisa.com
              </a>
              <a href="tel:+256702860347" className="inline-flex h-10 items-center gap-2 rounded-full border border-white/15 px-4 text-[11px] font-medium text-white/70 transition-colors hover:bg-white/[0.06] hover:text-white">
                <Phone className="h-3.5 w-3.5" /> +256 702 860347
              </a>
              <a href="https://wa.me/256702860347" target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-2 rounded-full border border-white/15 px-4 text-[11px] font-medium text-white/70 transition-colors hover:bg-white/[0.06] hover:text-white">
                <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
              </a>
            </div>
            <SocialLinks tone="dark" className="mt-6" />
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            {COLUMNS.map((column) => (
              <div key={column.title}>
                <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-white/35">{column.title}</p>
                <ul className="mt-4 space-y-2.5">
                  {column.links.map(([label, href]) => (
                    <li key={label}>
                      <Link href={href} className="text-[12px] text-white/55 transition-colors hover:text-white">{label}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-4 pt-6 text-[10px] text-white/35 sm:flex-row sm:items-center sm:justify-between">
          <p>
            &copy; {new Date().getFullYear()} a{' '}
            <a href="https://office.jackisa.com" className="transition-colors hover:text-white">Jackisa Office</a>{' '}
            product, Licensed to Jackisa Office. All Rights Reserved.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <span className="flex items-center gap-1.5"><MapPin className="h-3 w-3" /> Kampala, Uganda</span>
            <Link href="/legal/privacy" className="transition-colors hover:text-white">Privacy</Link>
            <Link href="/legal/terms" className="transition-colors hover:text-white">Terms</Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
