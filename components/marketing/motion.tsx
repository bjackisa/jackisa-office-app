'use client'

import Image from 'next/image'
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
  image: string
  imageAlt: string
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
      <section ref={ref} data-nav-dark className="relative hidden md:block" style={{ height: `${panels.length * 100}vh` }} aria-label="Product story">
        <div className="sticky top-0 h-[100svh] overflow-hidden bg-[#050914]">
          {panels.map((panel, panelIndex) => (
            <div
              key={panel.eyebrow}
              className={cn(
                'absolute inset-0 transition-[opacity,transform] duration-[1200ms] ease-[cubic-bezier(.2,.8,.2,1)]',
                index === panelIndex ? 'scale-100 opacity-100' : 'scale-[1.045] opacity-0'
              )}
              aria-hidden={index !== panelIndex}
            >
              <Image
                src={panel.image}
                alt={panel.imageAlt}
                fill
                priority={panelIndex === 0}
                sizes="100vw"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(5,9,20,.96)_0%,rgba(5,9,20,.8)_38%,rgba(5,9,20,.2)_72%,rgba(5,9,20,.3)_100%)]" />
              <div className="absolute inset-0 bg-[linear-gradient(0deg,rgba(5,9,20,.92)_0%,transparent_45%)]" />
            </div>
          ))}

          <div className="relative flex h-full items-center">
            <div className="mx-auto w-full max-w-7xl px-6 lg:px-12">
              <div key={index} className="animate-story-in max-w-2xl">
                <p className="flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.24em] text-blue-300/80">
                  <span className="h-px w-8 bg-blue-300/40" />
                  {panels[index].eyebrow}
                </p>
                <h2 className="mt-5 max-w-2xl text-[clamp(2.8rem,6.4vw,6rem)] font-semibold leading-[0.92] tracking-[-0.06em] text-white">
                  {panels[index].title}
                </h2>
                <p className="mt-6 max-w-lg text-[15px] leading-7 text-white/55">{panels[index].body}</p>
                {panels[index].metric ? (
                  <div className="mt-9 inline-flex items-end gap-4 border-l border-white/20 pl-4">
                    <p className="text-2xl font-semibold tracking-tight text-white">{panels[index].metric?.value}</p>
                    <p className="pb-0.5 text-[9px] font-semibold uppercase tracking-[0.18em] text-white/40">{panels[index].metric?.label}</p>
                  </div>
                ) : null}
              </div>
            </div>

            <p className="pointer-events-none absolute bottom-10 right-6 font-mono text-[clamp(5rem,14vw,12rem)] font-semibold leading-none tracking-[-0.08em] text-white/[0.055] lg:right-12" aria-hidden>
              {String(index + 1).padStart(2, '0')}
            </p>
          </div>

          <div className="absolute inset-x-6 bottom-7 lg:inset-x-12">
            <div className="mx-auto flex max-w-7xl items-center gap-4">
              <span className="font-mono text-[10px] text-white/45">{String(index + 1).padStart(2, '0')}</span>
              <div className="h-px flex-1 overflow-hidden rounded-full bg-white/15">
                <div className="h-full bg-white/70 transition-[width] duration-150" style={{ width: `${progress * 100}%` }} />
              </div>
              <span className="font-mono text-[10px] text-white/30">{String(panels.length).padStart(2, '0')}</span>
            </div>
          </div>
        </div>
      </section>

      <div data-nav-dark className="space-y-3 px-5 py-14 md:hidden">
        {panels.map((panel, panelIndex) => (
          <article key={panel.eyebrow} className="relative overflow-hidden rounded-3xl border border-white/10">
            <div className="relative aspect-[4/3]">
              <Image src={panel.image} alt={panel.imageAlt} fill sizes="100vw" className="object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#050914] via-[#050914]/30 to-transparent" />
            </div>
            <div className="absolute inset-x-0 bottom-0 p-5">
              <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-blue-300/80">{panel.eyebrow}</p>
              <h2 className="mt-2 text-2xl font-semibold leading-[1] tracking-[-0.04em] text-white">{panel.title}</h2>
              <p className="mt-2 text-[12px] leading-5 text-white/55">{panel.body}</p>
            </div>
            <span className="absolute right-4 top-4 font-mono text-[10px] text-white/40">{String(panelIndex + 1).padStart(2, '0')}</span>
          </article>
        ))}
      </div>
    </>
  )
}
