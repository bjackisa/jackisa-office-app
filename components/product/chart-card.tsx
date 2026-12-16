import { cn } from '@/lib/utils'
import { SectionCard } from '@/components/product/section-card'
import { EmptyState } from '@/components/product/empty-state'
import { BarChart3 } from 'lucide-react'

export function ChartCard({
  title,
  description,
  action,
  children,
  empty,
  className,
}: {
  title: string
  description?: string
  action?: React.ReactNode
  children: React.ReactNode
  empty?: boolean
  className?: string
}) {
  return (
    <SectionCard title={title} description={description} action={action} className={className} bodyClassName="p-4">
      {empty ? (
        <EmptyState compact title="No data in this period." icon={<BarChart3 className="h-4 w-4" />} />
      ) : (
        <div className={cn('w-full')}>{children}</div>
      )}
    </SectionCard>
  )
}
