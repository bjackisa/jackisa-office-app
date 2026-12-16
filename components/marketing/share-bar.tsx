'use client'

import { useEffect, useState } from 'react'
import { Check, Link2, Linkedin, MessageCircle, Twitter } from 'lucide-react'
import { cn } from '@/lib/utils'

export function ShareBar({ path, title, description, variant = 'light' }: { path: string; title: string; description: string; variant?: 'light' | 'dark' }) {
  const [url, setUrl] = useState(`https://office.jackisa.com${path}`)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    setUrl(window.location.href)
  }, [])

  const encodedUrl = encodeURIComponent(url)
  const encodedText = encodeURIComponent(`${title} — ${description}`)
  const links = [
    { label: 'Share on X', href: `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`, icon: Twitter },
    { label: 'Share on LinkedIn', href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`, icon: Linkedin },
    { label: 'Share on WhatsApp', href: `https://wa.me/?text=${encodedText}%20${encodedUrl}`, icon: MessageCircle },
  ]

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className={cn('mr-1 text-[9px] font-semibold uppercase tracking-[0.18em]', variant === 'dark' ? 'text-white/35' : 'text-muted-foreground')}>Share</span>
      {links.map((link) => (
        <a
          key={link.label}
          href={link.href}
          target="_blank"
          rel="noreferrer"
          aria-label={link.label}
          className={cn(
            'inline-flex h-8 w-8 items-center justify-center rounded-full border transition-colors',
            variant === 'dark' ? 'border-white/12 text-white/55 hover:bg-white/[0.07] hover:text-white' : 'border-line text-muted-foreground hover:border-line-strong hover:text-foreground'
          )}
        >
          <link.icon className="h-3.5 w-3.5" />
        </a>
      ))}
      <button
        type="button"
        onClick={async () => {
          await navigator.clipboard.writeText(url)
          setCopied(true)
          window.setTimeout(() => setCopied(false), 1800)
        }}
        className={cn(
          'inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[10px] font-medium transition-colors',
          variant === 'dark' ? 'border-white/12 text-white/55 hover:bg-white/[0.07] hover:text-white' : 'border-line text-muted-foreground hover:border-line-strong hover:text-foreground'
        )}
      >
        {copied ? <Check className="h-3 w-3 text-success" /> : <Link2 className="h-3 w-3" />}
        {copied ? 'Copied' : 'Copy link'}
      </button>
    </div>
  )
}
