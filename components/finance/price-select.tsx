'use client'

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { cn } from '@/lib/utils'
import { formatMoney } from '@/lib/finance/money'

export interface PriceOption {
  value: string
  label: string
  price?: number | null
  hint?: string
}

export function PriceSelect({
  value,
  onChange,
  placeholder,
  options,
  currency,
  className,
}: {
  value: string
  onChange: (value: string) => void
  placeholder: string
  options: PriceOption[]
  currency: string
  className?: string
}) {
  const selected = options.find((option) => option.value === value)

  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className={cn('h-10 rounded-xl', className)}>
        <SelectValue placeholder={placeholder}>{selected ? selected.label : undefined}</SelectValue>
      </SelectTrigger>
      <SelectContent className="min-w-[var(--radix-select-trigger-width)] rounded-xl">
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value} className="[&>span]:w-full">
            <span className="flex w-full min-w-[18rem] items-center justify-between gap-6">
              <span className="min-w-0">
                <span className="block truncate font-medium">{option.label}</span>
                {option.hint ? <span className="block truncate text-[11px] text-muted-foreground">{option.hint}</span> : null}
              </span>
              {option.price != null ? (
                <span className="shrink-0 tabular-nums text-muted-foreground">{formatMoney(option.price, currency)}</span>
              ) : null}
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
