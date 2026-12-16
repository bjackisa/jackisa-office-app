import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { Parallax, Reveal } from '@/components/marketing/motion'

export function PageHero({
  eyebrow,
  title,
  description,
  primary,
  secondary,
  meta,
}: {
  eyebrow: string
  title: React.ReactNode
  description: string
  primary?: { label: string; href: string }
  secondary?: { label: string; href: string }
  meta?: React.ReactNode
}) {
  return (
    <section data-nav-dark className="relative isolate overflow-hidden mesh-ink grain text-white">
      <div className="pointer-events-none absolute inset-0 hero-grid opacity-70" />
      <Parallax speed={0.16} className="pointer-events-none absolute -right-28 top-10 h-96 w-96 rounded-full bg-blue-500/20 blur-[100px]" />
      <Parallax speed={-0.1} className="pointer-events-none absolute -left-24 bottom-0 h-80 w-80 rounded-full bg-emerald-400/10 blur-[90px]" />
      <div className="relative mx-auto max-w-7xl px-5 pb-20 pt-20 sm:px-8 sm:pb-24 sm:pt-24">
        <Reveal>
          <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-blue-300/80">{eyebrow}</p>
          <h1 className="mt-5 max-w-4xl text-[clamp(2.8rem,7vw,5.6rem)] font-semibold leading-[0.94] tracking-[-0.06em]">{title}</h1>
          <p className="mt-6 max-w-2xl text-sm leading-7 text-white/50 sm:text-[15px]">{description}</p>
          <div className="mt-8 flex flex-col gap-2.5 sm:flex-row">
            {primary ? (
              <Link href={primary.href} className="group inline-flex h-11 items-center justify-center gap-2 rounded-full bg-white px-5 text-[12px] font-semibold text-[#070b14] transition-colors hover:bg-blue-100">
                {primary.label} <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </Link>
            ) : null}
            {secondary ? (
              <Link href={secondary.href} className="inline-flex h-11 items-center justify-center rounded-full border border-white/15 px-5 text-[12px] font-medium text-white/70 transition-colors hover:bg-white/[0.06] hover:text-white">
                {secondary.label}
              </Link>
            ) : null}
          </div>
          {meta ? <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-[10px] uppercase tracking-[0.14em] text-white/35">{meta}</div> : null}
        </Reveal>
      </div>
    </section>
  )
}
