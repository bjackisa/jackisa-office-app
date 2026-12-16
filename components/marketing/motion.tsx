'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

export function ScrollProgress() {
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    let frame = 0
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight
      setProgress(max > 0 ? Math.min(1, window.scrollY / max) : 0)
      frame = 0
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <div className="fixed inset-x-0 top-0 z-[70] h-[2px] bg-transparent" aria-hidden>
      <div className="h-full origin-left bg-gradient-to-r from-blue-500 via-cyan-400 to-emerald-400 transition-[width] duration-150" style={{ width: `${progress * 100}%` }} />
    </div>
  )
}

export function Reveal({ children, className, delay = 0, as: Tag = 'div' }: { children: ReactNode; className?: string; delay?: number; as?: 'div' | 'section' | 'li' | 'article' }) {
  const ref = useRef<HTMLElement | null>(null)

  useEffect(() => {
    const node = ref.current
    if (!node) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      node.classList.add('is-visible')
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            node.classList.add('is-visible')
            observer.unobserve(node)
          }
        }
      },
      { rootMargin: '0px 0px -12% 0px', threshold: 0.12 }
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  return (
    <Tag ref={ref as never} className={cn('reveal', className)} style={{ '--reveal-delay': `${delay}ms` } as React.CSSProperties}>
      {children}
    </Tag>
  )
}

export function Parallax({ children, className, speed = 0.12 }: { children?: ReactNode; className?: string; speed?: number }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const node = ref.current
    if (!node) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let frame = 0
    const update = () => {
      const rect = node.getBoundingClientRect()
      const offset = (rect.top + rect.height / 2 - window.innerHeight / 2) * -speed
      node.style.setProperty('--parallax-y', `${offset.toFixed(1)}px`)
      frame = 0
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [speed])

  return (
    <div ref={ref} className={cn('will-change-transform', className)} style={{ transform: 'translate3d(0, var(--parallax-y, 0px), 0)' }}>
      {children}
    </div>
  )
}

export function Spotlight({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)

  return (
    <div
      ref={ref}
      className={cn('spotlight relative', className)}
      onMouseMove={(event) => {
        const node = ref.current
        if (!node) return
        const rect = node.getBoundingClientRect()
        node.style.setProperty('--spot-x', `${event.clientX - rect.left}px`)
        node.style.setProperty('--spot-y', `${event.clientY - rect.top}px`)
      }}
    >
      {children}
    </div>
  )
}

export type StoryPanel = {
  eyebrow: string
  title: string
  body: string
  points: string[]
  metric?: { value: string; label: string }
}

export function ScrollStory({ panels }: { panels: StoryPanel[] }) {
  const ref = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(0)
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    const node = ref.current
    if (!node) return
    let frame = 0
    const update = () => {
      const rect = node.getBoundingClientRect()
      const total = node.offsetHeight - window.innerHeight
      const next = total > 0 ? Math.min(1, Math.max(0, -rect.top / total)) : 0
      setProgress(next)
      setIndex(Math.min(panels.length - 1, Math.floor(next * panels.length)))
      frame = 0
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [panels.length])

  return (
    <>
      <section ref={ref} className="relative hidden md:block" style={{ height: `${panels.length * 92}vh` }} aria-label="Product story">
        <div className="sticky top-0 flex h-screen items-center overflow-hidden">
          <div
            className="flex h-full w-full transition-transform duration-700 ease-[cubic-bezier(.2,.8,.2,1)]"
            style={{ transform: `translate3d(-${index * 100}%, 0, 0)` }}
          >
            {panels.map((panel, panelIndex) => (
              <article key={panel.eyebrow} className="flex h-full w-screen shrink-0 items-center px-6 lg:px-12">
                <div className="mx-auto grid w-full max-w-7xl gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-blue-300/80">{panel.eyebrow}</p>
                    <h2 className="mt-4 max-w-xl text-5xl font-semibold leading-[0.98] tracking-[-0.055em] text-white xl:text-6xl">
                      {panel.title}
                    </h2>
                    <p className="mt-5 max-w-md text-sm leading-7 text-white/50">{panel.body}</p>
                  </div>
                  <div className="glass-panel rounded-[1.75rem] p-6 lg:p-8">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/40">Chapter {String(panelIndex + 1).padStart(2, '0')}</span>
                      <span className="font-mono text-[10px] text-white/35">{String(panelIndex + 1).padStart(2, '0')} / {String(panels.length).padStart(2, '0')}</span>
                    </div>
                    <div className="mt-6 space-y-3">
                      {panel.points.map((point) => (
                        <div key={point} className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.045] p-4">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                          <p className="text-[13px] leading-6 text-white/70">{point}</p>
                        </div>
                      ))}
                    </div>
                    {panel.metric ? (
                      <div className="mt-6 flex items-end justify-between border-t border-white/10 pt-5">
                        <p className="text-[10px] uppercase tracking-[0.18em] text-white/35">{panel.metric.label}</p>
                        <p className="text-2xl font-semibold tracking-tight text-white">{panel.metric.value}</p>
                      </div>
                    ) : null}
                  </div>
                </div>
              </article>
            ))}
          </div>

          <div className="absolute inset-x-6 bottom-8 lg:inset-x-12">
            <div className="mx-auto flex max-w-7xl items-center gap-4">
              <span className="font-mono text-[10px] text-white/35">{String(index + 1).padStart(2, '0')}</span>
              <div className="h-px flex-1 overflow-hidden rounded-full bg-white/10">
                <div className="h-full bg-white/60" style={{ width: `${progress * 100}%` }} />
              </div>
              <span className="font-mono text-[10px] text-white/35">{String(panels.length).padStart(2, '0')}</span>
            </div>
          </div>
        </div>
      </section>

      <div data-nav-dark className="space-y-4 px-5 py-16 md:hidden">
        {panels.map((panel) => (
          <article key={panel.eyebrow} className="rounded-3xl border border-white/10 bg-white/[0.04] p-6">
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-blue-300/80">{panel.eyebrow}</p>
            <h2 className="mt-3 text-3xl font-semibold leading-[1.02] tracking-[-0.04em] text-white">{panel.title}</h2>
            <p className="mt-3 text-sm leading-6 text-white/50">{panel.body}</p>
            <div className="mt-5 space-y-2.5">
              {panel.points.map((point) => (
                <div key={point} className="flex items-start gap-2.5 text-[12px] leading-5 text-white/65">
                  <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-emerald-400" /> {point}
                </div>
              ))}
            </div>
          </article>
        ))}
      </div>
    </>
  )
}
