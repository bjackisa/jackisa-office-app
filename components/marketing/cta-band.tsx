import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { Reveal } from '@/components/marketing/motion'

export function CtaBand({
  eyebrow = 'Start here',
  title = 'Bring the whole business into one system.',
  copy = 'Start with the books. Stay for payroll, payments and the control layer that holds it together.',
}: {
  eyebrow?: string
  title?: string
  copy?: string
}) {
  return (
    <section data-nav-dark className="relative overflow-hidden mesh-ink px-5 py-20 text-white sm:px-8 sm:py-28">
      <Image src="/images/marketing/hero-team.jpg" alt="" fill sizes="100vw" className="object-cover opacity-20" />
      <div className="pointer-events-none absolute inset-0 bg-[#050914]/75" />
      <div className="pointer-events-none absolute inset-0 hero-grid opacity-50" />
      <div className="relative mx-auto max-w-7xl">
        <Reveal className="max-w-3xl">
          <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-blue-300/80">{eyebrow}</p>
          <h2 className="mt-4 text-[clamp(2.4rem,5vw,4.5rem)] font-semibold leading-[0.96] tracking-[-0.055em]">{title}</h2>
          <p className="mt-5 max-w-xl text-sm leading-7 text-white/45">{copy}</p>
          <div className="mt-8 flex flex-col gap-2.5 sm:flex-row">
            <Link href="/auth/register" className="group inline-flex h-11 items-center justify-center gap-2 rounded-full bg-white px-5 text-[12px] font-semibold text-[#070b14] transition-colors hover:bg-blue-100">
              Start free trial <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
            <Link href="/contact" className="inline-flex h-11 items-center justify-center rounded-full border border-white/15 px-5 text-[12px] font-medium text-white/70 transition-colors hover:bg-white/[0.06] hover:text-white">
              Book a walkthrough
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
