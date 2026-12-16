import { ScrollProgress } from '@/components/marketing/motion'
import { SiteHeader } from '@/components/marketing/site-header'
import { SiteFooter } from '@/components/marketing/site-footer'

export function MarketingShell({ children, theme = 'light' }: { children: React.ReactNode; theme?: 'light' | 'dark' | 'auto' }) {
  return (
    <div className="marketing-root min-h-screen bg-background">
      <ScrollProgress />
      <SiteHeader theme={theme} />
      <main>{children}</main>
      <SiteFooter />
    </div>
  )
}
