'use client'

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatMoney, formatNumber } from '@/lib/format'

type CashFlowPoint = { label: string; collected: number; spent: number }

function TooltipBox({ active, payload, label, currency }: any) {
  if (!active || !payload?.length) return null
  return (
    <div className="min-w-[10rem] rounded-lg border border-line bg-popover px-3 py-2 shadow-2">
      {label ? <p className="mb-1.5 text-[11px] font-medium text-muted-foreground">{label}</p> : null}
      <div className="space-y-1">
        {payload.map((item: any) => (
          <div key={item.dataKey} className="flex items-center justify-between gap-4 text-xs">
            <span className="flex items-center gap-1.5 capitalize text-muted-foreground">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: item.color }} />
              {item.name || item.dataKey}
            </span>
            <span className="font-mono font-medium tabular-nums text-foreground">{formatMoney(item.value, currency, true)}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export function CashFlowChart({ data, currency = 'UGX', height = 260 }: { data: CashFlowPoint[]; currency?: string; height?: number }) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="collected-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="hsl(var(--chart-1))" stopOpacity={0.22} />
              <stop offset="100%" stopColor="hsl(var(--chart-1))" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="spent-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="hsl(var(--chart-3))" stopOpacity={0.16} />
              <stop offset="100%" stopColor="hsl(var(--chart-3))" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--line))" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} dy={8} minTickGap={24} />
          <YAxis tickLine={false} axisLine={false} width={48} tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickFormatter={(value) => formatNumber(value, true)} />
          <Tooltip content={(props: any) => <TooltipBox {...props} currency={currency} />} cursor={{ stroke: 'hsl(var(--line-strong))', strokeWidth: 1 }} />
          <Area type="monotone" dataKey="collected" name="Collected" stroke="hsl(var(--chart-1))" strokeWidth={2} fill="url(#collected-fill)" activeDot={{ r: 3 }} />
          <Area type="monotone" dataKey="spent" name="Spent" stroke="hsl(var(--chart-3))" strokeWidth={2} fill="url(#spent-fill)" activeDot={{ r: 3 }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

export function ComparisonBars({
  data,
  currency = 'UGX',
  height = 240,
}: {
  data: { label: string; value: number }[]
  currency?: string
  height?: number
}) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--line))" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} dy={8} />
          <YAxis tickLine={false} axisLine={false} width={48} tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickFormatter={(value) => formatNumber(value, true)} />
          <Tooltip content={(props: any) => <TooltipBox {...props} currency={currency} />} cursor={{ fill: 'hsl(var(--muted) / 0.5)' }} />
          <Bar dataKey="value" name="Value" fill="hsl(var(--chart-1))" radius={[4, 4, 0, 0]} maxBarSize={36} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

export function DonutChart({
  data,
  height = 220,
  valueFormatter,
}: {
  data: { name: string; value: number; color?: string }[]
  height?: number
  valueFormatter?: (value: number) => string
}) {
  const total = data.reduce((sum, item) => sum + item.value, 0)
  const palette = ['hsl(var(--chart-1))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))', 'hsl(var(--chart-4))', 'hsl(var(--chart-5))']
  return (
    <div style={{ height }} className="relative w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="86%" paddingAngle={2} stroke="none">
            {data.map((item, index) => (
              <Cell key={item.name} fill={item.color || palette[index % palette.length]} />
            ))}
          </Pie>
          <Tooltip content={(props: any) => <TooltipBox {...props} currency="" />} />
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <p className="text-[10px] uppercase tracking-[0.08em] text-muted-foreground">Total</p>
        <p className="text-lg font-semibold tabular-nums">{valueFormatter ? valueFormatter(total) : formatNumber(total, true)}</p>
      </div>
    </div>
  )
}
