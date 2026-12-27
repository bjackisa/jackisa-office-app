'use client'

import { useState } from 'react'
import { FormDialog } from '@/components/product/form-dialog'
import { Field } from '@/components/finance/primitives'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { calcPAYE } from '@/lib/payroll'

export function PayeCalculatorDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [gross, setGross] = useState('')
  const value = Number(gross || 0)
  const { nssf, paye, net } = calcPAYE(value)
  const fmt = (n: number) => `UGX ${Math.round(n).toLocaleString()}`

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="PAYE calculator"
      footer={<Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>}
    >
      <Field label="Gross salary">
        <Input type="number" value={gross} onChange={(e) => setGross(e.target.value)} placeholder="0" />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-line/70 bg-surface-2/60 p-3">
          <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">NSSF (5%)</p>
          <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-foreground">{fmt(nssf)}</p>
        </div>
        <div className="rounded-xl border border-line/70 bg-surface-2/60 p-3">
          <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">PAYE</p>
          <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-foreground">{fmt(paye)}</p>
        </div>
        <div className="col-span-2 rounded-xl border border-line/70 bg-surface-2/60 p-3">
          <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Net pay</p>
          <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-success">{fmt(net)}</p>
        </div>
      </div>
    </FormDialog>
  )
}
