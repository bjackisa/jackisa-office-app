'use client'

import * as React from 'react'
import * as RechartsPrimitive from 'recharts'
import { cn } from '@/lib/utils'

export type ChartConfig = Record<
  string,
  { label?: React.ReactNode; color?: string }
>

const ChartContext = React.createContext<{ config: ChartConfig } | null>(null)

function useChart() {
  const context = React.useContext(ChartContext)
  if (!context) throw new Error('useChart must be used within a <ChartContainer />')
  return context
}

const ChartContainer = React.forwardRef<
  HTMLDivElement,
  React.ComponentProps<'div'> & {
    config: ChartConfig
    children: React.ReactElement
  }
>(({ id, className, children, config, ...props }, ref) => {
  const uniqueId = React.useId()
  const chartId = `chart-${id || uniqueId.replace(/:/g, '')}`

  return (
    <ChartContext.Provider value={{ config }}>
      <div
        data-chart={chartId}
        ref={ref}
        className={cn(
          'flex aspect-video justify-center text-xs [&_.recharts-cartesian-axis-tick_text]:fill-muted-foreground [&_.recharts-cartesian-grid_line]:stroke-line [&_.recharts-curve.recharts-tooltip-cursor]:stroke-line [&_.recharts-layer]:outline-none [&_.recharts-surface]:outline-none',
          className,
        )}
        {...props}
      >
        <ChartStyle id={chartId} config={config} />
        <RechartsPrimitive.ResponsiveContainer>
          {children}
        </RechartsPrimitive.ResponsiveContainer>
      </div>
    </ChartContext.Provider>
  )
})
ChartContainer.displayName = 'Chart'

function ChartStyle({ id, config }: { id: string; config: ChartConfig }) {
  const colorConfig = Object.entries(config).filter(([, item]) => item.color)
  if (!colorConfig.length) return null
  return (
    <style
      dangerouslySetInnerHTML={{
        __html: `[data-chart=${id}] {\n${colorConfig
          .map(([key, item]) => `  --color-${key}: ${item.color};`)
          .join('\n')}\n}`,
      }}
    />
  )
}

const ChartTooltip = RechartsPrimitive.Tooltip

function ChartTooltipContent({
  active,
  payload,
  label,
  className,
  hideLabel = false,
  hideIndicator = false,
  indicator = 'dot',
  nameKey,
  labelKey,
}: any) {
  const { config } = useChart()
  if (!active || !payload?.length) return null

  const labelValue = labelKey ? payload[0]?.payload?.[labelKey] : label
  const name = nameKey ? payload[0]?.payload?.[nameKey] : payload[0]?.name

  return (
    <div
      className={cn(
        'min-w-[10rem] rounded-lg border border-line bg-popover px-3 py-2 text-popover-foreground shadow-2',
        className,
      )}
    >
      {!hideLabel && labelValue ? (
        <p className="mb-1.5 text-[11px] font-medium text-muted-foreground">{labelValue}</p>
      ) : null}
      <div className="space-y-1">
        {payload.map((item: any, index: number) => {
          const key = String(item.dataKey ?? item.name ?? name ?? index)
          const color = item.color || config[key]?.color || 'hsl(var(--chart-1))'
          return (
            <div key={key} className="flex items-center justify-between gap-4 text-xs">
              <span className="flex items-center gap-1.5 text-muted-foreground">
                {!hideIndicator ? (
                  <span
                    className={cn(
                      'h-2 w-2 shrink-0 rounded-full',
                      indicator === 'line' && 'h-0.5 w-3 rounded-full',
                      indicator === 'dashed' && 'h-0.5 w-3 rounded-full border-t border-dashed',
                    )}
                    style={{ backgroundColor: indicator === 'dot' ? color : undefined, borderColor: color }}
                  />
                ) : null}
                {config[key]?.label ?? item.name ?? key}
              </span>
              <span className="font-mono font-medium tabular-nums text-foreground">
                {typeof item.value === 'number' ? item.value.toLocaleString() : item.value}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

const ChartLegend = RechartsPrimitive.Legend

function ChartLegendContent({ className, payload, ...props }: any) {
  const { config } = useChart()
  if (!payload?.length) return null
  return (
    <div className={cn('flex flex-wrap items-center justify-center gap-4 pt-3', className)} {...props}>
      {payload.map((item: any, index: number) => {
        const key = String(item.dataKey ?? item.value ?? index)
        return (
          <div key={key} className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: item.color || config[key]?.color }}
            />
            {config[key]?.label ?? item.value}
          </div>
        )
      })}
    </div>
  )
}

export {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
  ChartStyle,
  useChart,
}
