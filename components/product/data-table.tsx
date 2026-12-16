'use client'

import { useMemo, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useVirtualizer } from '@tanstack/react-virtual'
import { cn } from '@/lib/utils'
import { Checkbox } from '@/components/ui/checkbox'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { ChevronLeft, ChevronRight, Inbox, TriangleAlert } from 'lucide-react'

export type DataTableColumn<T> = {
  key: string
  header: React.ReactNode
  cell: (row: T) => React.ReactNode
  align?: 'left' | 'right' | 'center'
  width?: string
  className?: string
  sortable?: boolean
}

export type DataTableProps<T> = {
  data: T[]
  columns: DataTableColumn<T>[]
  getRowId: (row: T) => string
  loading?: boolean
  error?: string | null
  empty?: { title: string; description?: string; action?: React.ReactNode; icon?: React.ReactNode }
  rowHref?: (row: T) => string
  onRowClick?: (row: T) => void
  selectable?: boolean
  selectedIds?: string[]
  onSelectedChange?: (ids: string[]) => void
  bulkActions?: React.ReactNode
  pagination?: { page: number; pageSize: number; total: number; onPageChange: (page: number) => void }
  toolbar?: React.ReactNode
  density?: 'comfortable' | 'compact'
  mobileCard?: (row: T) => React.ReactNode
  className?: string
  virtualized?: boolean
  rowHeight?: number
  variant?: 'card' | 'flush'
}

export function DataTable<T>({
  data,
  columns,
  getRowId,
  loading = false,
  error = null,
  empty,
  rowHref,
  onRowClick,
  selectable = false,
  selectedIds = [],
  onSelectedChange,
  bulkActions,
  pagination,
  toolbar,
  density = 'comfortable',
  mobileCard,
  className,
  virtualized = false,
  rowHeight = 52,
  variant = 'card',
}: DataTableProps<T>) {
  const router = useRouter()
  const scrollRef = useRef<HTMLDivElement>(null)
  const selected = useMemo(() => new Set(selectedIds), [selectedIds])
  const allSelected = data.length > 0 && data.every((row) => selected.has(getRowId(row)))
  const someSelected = data.some((row) => selected.has(getRowId(row)))

  const virtualizer = useVirtualizer({
    count: virtualized && !loading && !error ? data.length : 0,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => rowHeight,
    overscan: 10,
  })

  const toggleAll = () => {
    if (!onSelectedChange) return
    onSelectedChange(allSelected ? [] : data.map(getRowId))
  }

  const toggleRow = (id: string) => {
    if (!onSelectedChange) return
    const next = new Set(selected)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    onSelectedChange(Array.from(next))
  }

  const openRow = (row: T) => {
    if (onRowClick) onRowClick(row)
    else if (rowHref) router.push(rowHref(row))
  }

  const colCount = columns.length + (selectable ? 1 : 0)
  const cellPadding = density === 'compact' ? 'px-3 py-2.5' : 'px-4 py-3.5'
  const rows = virtualized ? virtualizer.getVirtualItems() : []
  const paddingTop = virtualized && rows.length ? rows[0].start : 0
  const paddingBottom = virtualized && rows.length ? virtualizer.getTotalSize() - rows[rows.length - 1].end : 0

  return (
    <div className={cn('overflow-hidden', variant === 'card' ? 'rounded-2xl border border-line/60 bg-surface shadow-soft' : 'bg-transparent', className)}>
      {toolbar ? <div className={cn('border-b border-line/60', variant === 'card' ? 'p-3' : 'px-0 py-3')}>{toolbar}</div> : null}

      {selectable && someSelected ? (
        <div className="flex items-center gap-3 border-b border-line bg-accent/60 px-4 py-2.5">
          <p className="text-xs font-medium text-foreground">{selected.size} selected</p>
          <div className="ml-auto flex items-center gap-2">
            {bulkActions}
            <Button variant="ghost" size="sm" className="h-8 text-xs" onClick={() => onSelectedChange?.([])}>Clear</Button>
          </div>
        </div>
      ) : null}

      {error ? (
        <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-danger-soft">
            <TriangleAlert className="h-5 w-5 text-danger" />
          </div>
          <p className="text-sm font-medium">Could not load this table</p>
          <p className="mt-1 max-w-sm text-xs text-muted-foreground">{error}</p>
        </div>
      ) : (
        <>
          <div ref={scrollRef} className={cn('hidden overflow-auto md:block', virtualized && 'max-h-[640px]')}>
            <table className="w-full border-collapse text-left">
              <thead className="sticky top-0 z-10 bg-surface-2">
                <tr>
                  {selectable ? (
                    <th className="w-10 px-4 py-2.5">
                      <Checkbox checked={allSelected} onCheckedChange={toggleAll} aria-label="Select all rows" />
                    </th>
                  ) : null}
                  {columns.map((column) => (
                    <th
                      key={column.key}
                      style={{ width: column.width }}
                      className={cn(
                        'whitespace-nowrap border-b border-line px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-foreground',
                        column.align === 'right' && 'text-right',
                        column.align === 'center' && 'text-center',
                      )}
                    >
                      {column.header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  Array.from({ length: 6 }).map((_, index) => (
                    <tr key={index} className="border-b border-line/70">
                      {selectable ? <td className={cellPadding}><Skeleton className="h-4 w-4" /></td> : null}
                      {columns.map((column) => (
                        <td key={column.key} className={cellPadding}>
                          <Skeleton className={cn('h-3.5', index % 2 ? 'w-2/3' : 'w-1/2')} />
                        </td>
                      ))}
                    </tr>
                  ))
                ) : data.length === 0 ? (
                  <tr>
                    <td colSpan={colCount} className="px-6 py-16">
                      <div className="flex flex-col items-center justify-center text-center">
                        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-muted">
                          {empty?.icon || <Inbox className="h-5 w-5 text-muted-foreground" />}
                        </div>
                        <p className="text-sm font-medium">{empty?.title || 'No records yet.'}</p>
                        {empty?.description ? <p className="mt-1 max-w-sm text-xs text-muted-foreground">{empty.description}</p> : null}
                        {empty?.action ? <div className="mt-4">{empty.action}</div> : null}
                      </div>
                    </td>
                  </tr>
                ) : (
                  <>
                    {virtualized && paddingTop > 0 ? (
                      <tr aria-hidden><td colSpan={colCount} style={{ height: paddingTop }} /></tr>
                    ) : null}
                    {(virtualized ? rows.map((virtualRow) => data[virtualRow.index]) : data).map((row) => {
                      const id = getRowId(row)
                      const isSelected = selected.has(id)
                      return (
                        <tr
                          key={id}
                          onClick={() => openRow(row)}
                          tabIndex={onRowClick || rowHref ? 0 : undefined}
                          onKeyDown={(event) => {
                            if ((event.key === 'Enter' || event.key === ' ') && (onRowClick || rowHref)) {
                              event.preventDefault()
                              openRow(row)
                            }
                          }}
                          className={cn(
                            'border-b border-line/70 transition-colors last:border-0',
                            (onRowClick || rowHref) && 'cursor-pointer hover:bg-surface-2',
                            isSelected && 'bg-accent/50',
                          )}
                        >
                          {selectable ? (
                            <td className={cellPadding} onClick={(event) => event.stopPropagation()}>
                              <Checkbox checked={isSelected} onCheckedChange={() => toggleRow(id)} aria-label="Select row" />
                            </td>
                          ) : null}
                          {columns.map((column) => (
                            <td
                              key={column.key}
                              className={cn(
                                cellPadding,
                                'text-[13px] text-foreground',
                                column.align === 'right' && 'text-right',
                                column.align === 'center' && 'text-center',
                                column.className,
                              )}
                            >
                              {column.cell(row)}
                            </td>
                          ))}
                        </tr>
                      )
                    })}
                    {virtualized && paddingBottom > 0 ? (
                      <tr aria-hidden><td colSpan={colCount} style={{ height: paddingBottom }} /></tr>
                    ) : null}
                  </>
                )}
              </tbody>
            </table>
          </div>

          <div className="divide-y divide-line md:hidden">
            {loading ? (
              Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="space-y-2 p-4">
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              ))
            ) : data.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
                <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-muted">
                  {empty?.icon || <Inbox className="h-5 w-5 text-muted-foreground" />}
                </div>
                <p className="text-sm font-medium">{empty?.title || 'No records yet.'}</p>
                {empty?.action ? <div className="mt-3">{empty.action}</div> : null}
              </div>
            ) : (
              data.map((row) => (
                <button
                  key={getRowId(row)}
                  type="button"
                  onClick={() => openRow(row)}
                  className="block w-full p-4 text-left transition-colors hover:bg-surface-2"
                >
                  {mobileCard ? mobileCard(row) : (
                    <div className="space-y-1">
                      <div className="text-[13px] font-medium">{columns[0]?.cell(row)}</div>
                      <div className="text-xs text-muted-foreground">{columns[1]?.cell(row)}</div>
                    </div>
                  )}
                </button>
              ))
            )}
          </div>
        </>
      )}

      {pagination && pagination.total > pagination.pageSize ? (
        <div className="flex items-center justify-between border-t border-line px-4 py-2.5">
          <p className="text-[11px] text-muted-foreground">
            {(pagination.page - 1) * pagination.pageSize + 1}–{Math.min(pagination.page * pagination.pageSize, pagination.total)} of {pagination.total}
          </p>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" className="h-7 w-7" disabled={pagination.page <= 1} onClick={() => pagination.onPageChange(pagination.page - 1)} aria-label="Previous page">
              <ChevronLeft className="h-3.5 w-3.5" />
            </Button>
            <span className="min-w-8 text-center text-[11px] font-medium tabular-nums">{pagination.page}</span>
            <Button variant="ghost" size="icon" className="h-7 w-7" disabled={pagination.page * pagination.pageSize >= pagination.total} onClick={() => pagination.onPageChange(pagination.page + 1)} aria-label="Next page">
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
