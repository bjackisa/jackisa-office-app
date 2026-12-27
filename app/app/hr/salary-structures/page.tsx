'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { getSessionContext } from '@/lib/company-context'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { PageHeader } from '@/components/product/page-header'
import { DataTable, type DataTableColumn } from '@/components/product/data-table'
import { SearchInput } from '@/components/product/search-input'
import { FilterBar } from '@/components/product/filter-bar'
import { StatusBadge } from '@/components/product/status-badge'
import { DateCell, MoneyCell, UserCell } from '@/components/product/cells'
import { Wallet, Plus, Pencil, Trash2 } from 'lucide-react'
import { FormDialog, FormGrid, FormSection } from '@/components/product/form-dialog'
import { Field } from '@/components/finance/primitives'

export default function SalaryStructuresPage() {
  const [companyId, setCompanyId] = useState<string | null>(null)
  const [employees, setEmployees] = useState<any[]>([])
  const [structures, setStructures] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [form, setForm] = useState({ employee_id: '', basic_salary: '', housing_allowance: '0', transport_allowance: '0', medical_allowance: '0', effective_from: new Date().toISOString().split('T')[0] })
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

    setEditing(null)
    setForm({ employee_id: '', basic_salary: '', housing_allowance: '0', transport_allowance: '0', medical_allowance: '0', effective_from: new Date().toISOString().split('T')[0] })
    setDialogOpen(false)
    await loadData()
  }

  const filtered = structures.filter((row:any)=>!searchQuery || row.company_employees?.users?.full_name?.toLowerCase().includes(searchQuery.toLowerCase()))

  const total = (row: any) => Number(row.basic_salary || 0) + Number(row.housing_allowance || 0) + Number(row.transport_allowance || 0) + Number(row.medical_allowance || 0)
  const allowances = (row: any) => Number(row.housing_allowance || 0) + Number(row.transport_allowance || 0) + Number(row.medical_allowance || 0)

  const openNew = () => { setEditing(null); setDialogOpen(true) }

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
    })
  }

  const deleteStructure = async (id: string) => {
    if (!companyId || !window.confirm('Delete this salary structure?')) return
    await supabase.from('salary_structures').delete().eq('id', id).eq('company_id', companyId)
    await loadData()
  }

  const columns: DataTableColumn<any>[] = [
    { key: 'employee', header: 'Employee', cell: (row) => <UserCell name={row.company_employees?.users?.full_name || 'Unknown'} /> },
    { key: 'basic', header: 'Basic', align: 'right', cell: (row) => <MoneyCell value={row.basic_salary} /> },
    { key: 'allowances', header: 'Allowances', align: 'right', cell: (row) => <MoneyCell value={allowances(row)} /> },
    { key: 'total', header: 'Total', align: 'right', cell: (row) => <MoneyCell value={total(row)} /> },
    { key: 'nssf', header: 'NSSF', align: 'center', cell: (row) => <StatusBadge status={row.company_employees?.nssf_exempt ? 'active' : 'inactive'} label={row.company_employees?.nssf_exempt ? 'Exempt' : 'No'} /> },
    { key: 'paye', header: 'PAYE', align: 'center', cell: (row) => <StatusBadge status={row.company_employees?.paye_exempt ? 'active' : 'inactive'} label={row.company_employees?.paye_exempt ? 'Exempt' : 'No'} /> },
    { key: 'effective', header: 'Effective', cell: (row) => <DateCell value={row.effective_from} /> },
    {
      key: 'actions',
      header: '',
      align: 'right',
      width: '80px',
      cell: (row) => (
        <div className="flex items-center justify-end gap-0.5">
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(row)} title="Edit"><Pencil className="h-3.5 w-3.5" /></Button>
          <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-danger" onClick={() => deleteStructure(row.id)} title="Delete"><Trash2 className="h-3.5 w-3.5" /></Button>
        </div>
      ),
    },
  ]

  return (
    <div className="mx-auto max-w-[1200px] p-5 sm:p-6 lg:p-8">
      <PageHeader
        eyebrow="HR"
        title="Salary Structures"
        meta={<><span>{structures.length} structures</span><span className="h-1 w-1 rounded-full bg-faint" /><span>{employees.length} employees</span></>}
        actions={<Button size="sm" className="h-9" onClick={openNew}><Plus className="mr-1.5 h-3.5 w-3.5" /> New structure</Button>}
      />

      <DataTable
        data={filtered}
        columns={columns}
        getRowId={(row: any) => row.id}
        loading={loading}
        density="compact"
        empty={{ title: 'No salary structures', description: 'Create a salary structure to get started.', icon: <Wallet className="h-5 w-5 text-muted-foreground" />, action: <Button size="sm" onClick={openNew}>New structure</Button> }}
        toolbar={
          <FilterBar actions={<span className="text-[11px] text-muted-foreground">{filtered.length} of {structures.length}</span>}>
            <SearchInput value={searchQuery} onChange={setSearchQuery} placeholder="Search employee" className="w-full sm:w-64" />
          </FilterBar>
        }
        mobileCard={(row: any) => (
          <div className="flex items-start justify-between gap-3">
            <UserCell name={row.company_employees?.users?.full_name || 'Unknown'} secondary={row.effective_from} />
            <MoneyCell value={total(row)} />
          </div>
        )}
      />

      <FormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title={editing ? 'Edit salary structure' : 'New salary structure'}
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
                setForm(prev => ({ ...prev, employee_id: e.target.value }))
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
      </FormDialog>
    </div>
  )
}
