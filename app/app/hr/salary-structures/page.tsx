'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { getSessionContext } from '@/lib/company-context'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Wallet, Plus, Search, Pencil, Trash2 } from 'lucide-react'
import { FormDialog, FormGrid, FormSection } from '@/components/product/form-dialog'
import { Field } from '@/components/finance/primitives'

export default function SalaryStructuresPage() {
  const [companyId, setCompanyId] = useState<string | null>(null)
  const [employees, setEmployees] = useState<any[]>([])
  const [structures, setStructures] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [form, setForm] = useState({ employee_id: '', basic_salary: '', housing_allowance: '0', transport_allowance: '0', medical_allowance: '0', effective_from: new Date().toISOString().split('T')[0], nssf_exempt: false, paye_exempt: false })
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<string | null>(null)

  const loadData = async () => {
    setLoading(true)
    const context = await getSessionContext()
    if (!context?.companyId) {
      setLoading(false)
      return
    }
    setCompanyId(context.companyId)

    const [employeesRes, structuresRes] = await Promise.all([
      supabase.from('company_employees').select('id, users(full_name), nssf_exempt, paye_exempt').eq('company_id', context.companyId).eq('status', 'active'),
      supabase.from('salary_structures').select('*, company_employees(users(full_name), nssf_exempt, paye_exempt)').eq('company_id', context.companyId).eq('is_current', true).order('created_at', { ascending: false }),
    ])

    setEmployees(employeesRes.data || [])
    setStructures(structuresRes.data || [])
    setLoading(false)
  }

  useEffect(() => {
    loadData()
  }, [])

  const saveStructure = async () => {
    if (!companyId || !form.employee_id || !form.basic_salary) return

    const base = {
      company_id: companyId,
      employee_id: form.employee_id,
      basic_salary: Number(form.basic_salary),
      housing_allowance: Number(form.housing_allowance || 0),
      transport_allowance: Number(form.transport_allowance || 0),
      medical_allowance: Number(form.medical_allowance || 0),
      effective_from: form.effective_from,
      is_current: true,
    }

    if (editing) {
      // Mark previous structure for this employee as not current
      await supabase
        .from('salary_structures')
        .update({ is_current: false, effective_to: form.effective_from })
        .eq('company_id', companyId)
        .eq('employee_id', form.employee_id)
        .eq('is_current', true)

      await supabase.from('salary_structures').update(base).eq('id', editing).eq('company_id', companyId)
    } else {
      // Mark previous structure for this employee as not current
      await supabase
        .from('salary_structures')
        .update({ is_current: false, effective_to: form.effective_from })
        .eq('company_id', companyId)
        .eq('employee_id', form.employee_id)
        .eq('is_current', true)

      await supabase.from('salary_structures').insert(base)
    }

    // Sync exemptions to the employee record so payroll picks them up.
    const baseSync: Record<string, any> = {}
    if (form.nssf_exempt) baseSync.nssf_exempt = true
    if (form.paye_exempt) baseSync.paye_exempt = true
    if (Object.keys(baseSync).length > 0) {
      await supabase.from('company_employees').update(baseSync)
        .eq('id', form.employee_id).eq('company_id', companyId)
    }

    setEditing(null)
    setForm({ employee_id: '', basic_salary: '', housing_allowance: '0', transport_allowance: '0', medical_allowance: '0', effective_from: new Date().toISOString().split('T')[0], nssf_exempt: false, paye_exempt: false })
    setDialogOpen(false)
    await loadData()
  }

  const filtered = structures.filter((row:any)=>!searchQuery || row.company_employees?.users?.full_name?.toLowerCase().includes(searchQuery.toLowerCase()))

  const total = (row: any) => Number(row.basic_salary || 0) + Number(row.housing_allowance || 0) + Number(row.transport_allowance || 0) + Number(row.medical_allowance || 0)

  const openEdit = (row: any) => {
    setEditing(row.id)
    setDialogOpen(true)
    setForm({
      employee_id: row.employee_id,
      basic_salary: String(row.basic_salary || ''),
      housing_allowance: String(row.housing_allowance || 0),
      transport_allowance: String(row.transport_allowance || 0),
      medical_allowance: String(row.medical_allowance || 0),
      effective_from: row.effective_from || new Date().toISOString().split('T')[0],
      nssf_exempt: row.nssf_exempt || false,
      paye_exempt: row.paye_exempt || false,
    })
  }

  const deleteStructure = async (id: string) => {
    if (!companyId || !window.confirm('Delete this salary structure?')) return
    await supabase.from('salary_structures').delete().eq('id', id).eq('company_id', companyId)
    await loadData()
  }

  return (
    <div className="p-6 lg:p-8 max-w-[1200px] mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight">Salary Structures</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Create and maintain employee salary structures</p>
        </div>
        <Button onClick={() => { setEditing(null); setDialogOpen(true) }}><Plus className="w-4 h-4 mr-2" />New structure</Button>
      </div>

      <FormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title={editing ? 'Edit salary structure' : 'New salary structure'}
        description="Saving a new structure closes the employee's current one and starts the new structure on the effective date."
        wide
        footer={
          <>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={saveStructure} disabled={!form.employee_id || !form.basic_salary}>{editing ? 'Update structure' : 'Save structure'}</Button>
          </>
        }
      >
        <FormSection title="Employee">
          <FormGrid columns={2}>
            <Field label="Employee">
              <select className="form-select" value={form.employee_id} onChange={(e) => {
                const emp = employees.find((e: any) => e.id === e.target.value)
                setForm(prev => ({
                  ...prev,
                  employee_id: e.target.value,
                  nssf_exempt: emp?.nssf_exempt || false,
                  paye_exempt: emp?.paye_exempt || false,
                }))
              }}>
                <option value="">Select employee</option>
                {employees.map((employee: any) => <option key={employee.id} value={employee.id}>{employee.users?.full_name || 'Unnamed'}</option>)}
              </select>
            </Field>
            <Field label="Effective from">
              <Input type="date" value={form.effective_from} onChange={(e) => setForm({ ...form, effective_from: e.target.value })} />
            </Field>
          </FormGrid>
        </FormSection>
        <FormSection title="Salary components">
          <FormGrid columns={2}>
            <Field label="Basic salary">
              <Input type="number" min={0} placeholder="0" value={form.basic_salary} onChange={(e) => setForm({ ...form, basic_salary: e.target.value })} />
            </Field>
            <Field label="Housing allowance">
              <Input type="number" min={0} placeholder="0" value={form.housing_allowance} onChange={(e) => setForm({ ...form, housing_allowance: e.target.value })} />
            </Field>
            <Field label="Transport allowance">
              <Input type="number" min={0} placeholder="0" value={form.transport_allowance} onChange={(e) => setForm({ ...form, transport_allowance: e.target.value })} />
            </Field>
            <Field label="Medical allowance">
              <Input type="number" min={0} placeholder="0" value={form.medical_allowance} onChange={(e) => setForm({ ...form, medical_allowance: e.target.value })} />
            </Field>
          </FormGrid>
        </FormSection>
        <FormSection title="Tax exemptions" description="Set whether this employee is exempt from statutory deductions.">
          <FormGrid columns={2}>
            <Field label="NSSF exempt" className="sm:col-span-2">
              <label className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer select-none">
                <input type="checkbox" className="h-4 w-4 rounded border-line" checked={form.nssf_exempt} onChange={(e) => setForm({ ...form, nssf_exempt: e.target.checked })} />
                Exempt from NSSF (employee contribution)
              </label>
            </Field>
            <Field label="PAYE exempt" className="sm:col-span-2">
              <label className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer select-none">
                <input type="checkbox" className="h-4 w-4 rounded border-line" checked={form.paye_exempt} onChange={(e) => setForm({ ...form, paye_exempt: e.target.checked })} />
                Exempt from PAYE tax
              </label>
            </Field>
          </FormGrid>
        </FormSection>
      </FormDialog>

      <Card className="p-3">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/40" />
          <Input className="pl-10" placeholder="Search employee..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="premium-table">
            <thead><tr><th>Employee</th><th className="text-right">Basic</th><th className="text-right">Allowances</th><th className="text-right">Total</th><th className="text-center">NSSF</th><th className="text-center">PAYE</th><th>Effective</th><th className="text-right">Actions</th></tr></thead>
            <tbody>
              {loading ? <tr><td colSpan={8} className="!py-12 text-center text-muted-foreground/60">Loading...</td></tr> : filtered.length === 0 ? <tr><td colSpan={8} className="!py-12 text-center text-muted-foreground/60">No salary structures found.</td></tr> : filtered.map((row: any) => (
                <tr key={row.id} className="group">
                  <td className="font-medium text-foreground">{row.company_employees?.users?.full_name || 'Unknown'}</td>
                  <td className="text-right font-mono tabular-nums">{Number(row.basic_salary || 0).toLocaleString()}</td>
                  <td className="text-right font-mono tabular-nums text-muted-foreground">{(Number(row.housing_allowance || 0) + Number(row.transport_allowance || 0) + Number(row.medical_allowance || 0)).toLocaleString()}</td>
                  <td className="text-right font-mono font-bold tabular-nums text-foreground">{total(row).toLocaleString()}</td>
                  <td className="text-center">
                    <label className="flex items-center justify-center gap-1 cursor-pointer">
                      <input type="checkbox" className="h-4 w-4 rounded border-line" checked={row.nssf_exempt || false} onChange={(e) => {
                        const checked = e.target.checked
                        setStructures(prev => prev.map((r: any) => r.id === row.id ? { ...r, nssf_exempt: checked } : r))
                        supabase.from('salary_structures').update({ nssf_exempt: checked }).eq('id', row.id).eq('company_id', companyId)
                        // Sync to employee record
                        supabase.from('company_employees').update({ nssf_exempt: checked }).eq('id', row.employee_id).eq('company_id', companyId)
                      }} />
                    </label>
                  </td>
                  <td className="text-center">
                    <label className="flex items-center justify-center gap-1 cursor-pointer">
                      <input type="checkbox" className="h-4 w-4 rounded border-line" checked={row.paye_exempt || false} onChange={(e) => {
                        const checked = e.target.checked
                        setStructures(prev => prev.map((r: any) => r.id === row.id ? { ...r, paye_exempt: checked } : r))
                        supabase.from('salary_structures').update({ paye_exempt: checked }).eq('id', row.id).eq('company_id', companyId)
                        // Sync to employee record
                        supabase.from('company_employees').update({ paye_exempt: checked }).eq('id', row.employee_id).eq('company_id', companyId)
                      }} />
                    </label>
                  </td>
                  <td className="text-xs text-muted-foreground">{row.effective_from}</td>
                  <td className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => openEdit(row)}
                        className="p-1.5 rounded-lg text-primary/70 hover:text-primary hover:bg-primary/10 transition-colors"
                        title="Edit"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => deleteStructure(row.id)}
                        className="p-1.5 rounded-lg text-muted-foreground/40 hover:text-red-500 hover:bg-red-50 transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
