import { Facebook, Linkedin, MessageCircle, Youtube } from 'lucide-react'
import { cn } from '@/lib/utils'

function XIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={className}>
      <path d="M18.9 2H22l-6.8 7.8L23 22h-6.3l-4.9-6.4L6.1 22H3l7.3-8.3L2.5 2h6.4l4.4 5.8L18.9 2Zm-1.1 18h1.7L7.1 3.9H5.3L17.8 20Z" />
    </svg>
  )
}

function BlueskyIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={className}>
      <path d="M12 10.8C10.9 8.6 8 4.5 5.2 2.7 2.6 1 1.7 1.4 1.2 1.7c-.5.3-.7.8-.7 1.7 0 .9.4 7.3.7 8.4.9 3.2 4.1 4.3 7 3.9-4.4.7-8.2 2.2-3.1 7.6 5.4 5.6 7.4-1.2 6.9-5.4 1 4.2 2.9 11 6.9 5.4 5.1-5.4 1.3-6.9-3.1-7.6 2.9.4 6.1-.7 7-3.9.3-1.1.7-7.5.7-8.4 0-.9-.2-1.4-.7-1.7-.5-.3-1.4-.7-4 1C8 4.5 13.1 8.6 12 10.8Z" />
    </svg>
  )
}

const SOCIALS = [
  { label: 'X', href: 'https://x.com/bjackisa', icon: XIcon },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/bjackisa', icon: Linkedin },
  { label: 'Bluesky', href: 'https://bsky.app/profile/jackisa.com', icon: BlueskyIcon },
  { label: 'Facebook', href: 'https://facebook.com/bjackisa', icon: Facebook },
  { label: 'YouTube', href: 'https://youtube.com/@jackisacom', icon: Youtube },
  { label: 'WhatsApp', href: 'https://wa.me/256702860347', icon: MessageCircle },
]

export function SocialLinks({ className, tone = 'light' }: { className?: string; tone?: 'light' | 'dark' }) {
  return (
    <div className={cn('flex flex-wrap items-center gap-1.5', className)}>
      {SOCIALS.map((social) => (
        <a
          key={social.label}
          href={social.href}
          target="_blank"
          rel="noreferrer"
          aria-label={social.label}
          title={social.label}
          className={cn(
            'inline-flex h-9 w-9 items-center justify-center rounded-full border transition-colors',
            tone === 'dark'
              ? 'border-white/12 text-white/55 hover:border-white/25 hover:bg-white/[0.07] hover:text-white'
              : 'border-line bg-surface text-muted-foreground hover:border-line-strong hover:text-foreground'
          )}
        >
          <social.icon className="h-4 w-4" />
        </a>
      ))}
    </div>
  )
}
