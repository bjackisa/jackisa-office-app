'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { ArrowUpRight, Menu, X } from 'lucide-react'

const LOGO = '/jackisa-mark.png'

const NAV = [
  { label: 'Product', href: '/product' },
  { label: 'Features', href: '/features' },
  { label: 'Solutions', href: '/solutions' },
  { label: 'Pricing', href: '/pricing' },
  { label: 'Security', href: '/security' },
  { label: 'Company', href: '/company' },
]

export function SiteHeader({ theme = 'light' }: { theme?: 'light' | 'dark' | 'auto' }) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [dark, setDark] = useState(theme === 'dark' || theme === 'auto')

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (theme !== 'auto') {
      setDark(theme === 'dark')
      return
    }
    const update = () => {
      const y = 80
      const zones = document.querySelectorAll<HTMLElement>('[data-nav-dark]')
      setDark(Array.from(zones).some((zone) => {
        const rect = zone.getBoundingClientRect()
        return rect.top <= y && rect.bottom >= y
      }))
    }
    let frame = 0
    const schedule = () => {
      if (frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        update()
      })
    }
    update()
    schedule()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [theme, pathname])

  useEffect(() => {
    setOpen(false)
  }, [pathname])

  return (
    <header className={cn('sticky top-0 z-50 transition-all duration-500', dark ? 'glass-nav text-white' : 'glass-nav-light text-foreground', scrolled && 'shadow-[0_12px_40px_rgba(2,6,23,.10)]')}>
      <div className="mx-auto flex h-[4.5rem] max-w-7xl items-center justify-between gap-6 px-5 sm:px-8">
        <Link href="/" className="group flex items-center gap-3" aria-label="Jackisa Office home">
          <span className={cn('relative flex h-10 w-10 items-center justify-center overflow-hidden rounded-[14px] p-2 ring-1 transition-transform duration-500 group-hover:-rotate-3', dark ? 'bg-white/10 ring-white/15' : 'bg-[#070b14] ring-black/10')}>
            <span className="absolute inset-0 bg-gradient-to-br from-blue-500/30 via-transparent to-emerald-400/20" />
            <img src={LOGO} alt="" className="relative h-full w-full object-contain" />
          </span>
          <span className="leading-none">
            <span className={cn('block text-[15px] font-semibold tracking-[-0.03em]', dark ? 'text-white' : 'text-foreground')}>Jackisa Office</span>
            <span className={cn('mt-1 block text-[8px] font-semibold uppercase tracking-[0.24em]', dark ? 'text-white/35' : 'text-muted-foreground')}>Business OS</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
          {NAV.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`)
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'relative rounded-full px-4 py-2 text-[12px] font-medium transition-colors',
                  active
                    ? dark ? 'bg-white/10 text-white' : 'bg-foreground/[0.055] text-foreground'
                    : dark ? 'text-white/55 hover:bg-white/[0.06] hover:text-white' : 'text-muted-foreground hover:bg-foreground/[0.04] hover:text-foreground'
                )}
              >
                {item.label}
              </Link>
            )
          })}
        </nav>

        <div className="hidden items-center gap-2 sm:flex">
          <Link href="/auth/login" className={cn('rounded-full px-4 py-2 text-[12px] font-medium transition-colors', dark ? 'text-white/60 hover:bg-white/[0.06] hover:text-white' : 'text-muted-foreground hover:bg-foreground/[0.04] hover:text-foreground')}>
            Sign in
          </Link>
          <Link
            href="/auth/register"
            className={cn(
              'group inline-flex h-9 items-center gap-2 rounded-full px-4 text-[12px] font-semibold transition-all duration-300',
              dark ? 'bg-white text-[#070b14] hover:bg-blue-100' : 'bg-[#070b14] text-white hover:bg-[#111827]'
            )}
          >
            Start free
            <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className={cn('inline-flex h-10 w-10 items-center justify-center rounded-full lg:hidden', dark ? 'bg-white/10 text-white' : 'bg-foreground/[0.05] text-foreground')}
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
        >
          {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      <div className={cn('overflow-hidden border-t transition-[max-height,opacity] duration-500 lg:hidden', open ? 'max-h-[32rem] opacity-100' : 'max-h-0 opacity-0', dark ? 'border-white/10' : 'border-line/70')}>
        <div className={cn('space-y-1 px-5 pb-6 pt-4', dark ? 'bg-[#070b14]/95' : 'bg-surface/95')}>
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} className={cn('flex items-center justify-between rounded-2xl px-4 py-3 text-sm font-medium', dark ? 'text-white/70 hover:bg-white/[0.06] hover:text-white' : 'text-muted-foreground hover:bg-muted hover:text-foreground')}>
              {item.label}
              <ArrowUpRight className="h-4 w-4 opacity-40" />
            </Link>
          ))}
          <div className={cn('mt-3 grid grid-cols-2 gap-2 border-t pt-4', dark ? 'border-white/10' : 'border-line/70')}>
            <Link href="/auth/login" className={cn('inline-flex h-11 items-center justify-center rounded-full text-xs font-semibold', dark ? 'border border-white/15 text-white' : 'border border-line text-foreground')}>Sign in</Link>
            <Link href="/auth/register" className={cn('inline-flex h-11 items-center justify-center rounded-full text-xs font-semibold', dark ? 'bg-white text-[#070b14]' : 'bg-foreground text-background')}>Start free</Link>
          </div>
        </div>
      </div>
    </header>
  )
}
