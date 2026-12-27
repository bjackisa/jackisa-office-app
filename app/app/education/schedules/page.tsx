'use client'

import { useEffect, useState } from 'react'
import { useCompanyScope } from '@/components/company-scope'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Plus, Trash2, CalendarDays } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { PageHeader } from '@/components/product/page-header'
import { DataTable, type DataTableColumn } from '@/components/product/data-table'
import { SearchInput } from '@/components/product/search-input'
import { FilterBar } from '@/components/product/filter-bar'
import { FormDialog, FormGrid, FormSection } from '@/components/product/form-dialog'
import { Field } from '@/components/finance/primitives'

export default function SchedulesPage() {
  const { companyId } = useCompanyScope()
  const [modules, setModules] = useState<any[]>([])
  const [instructors, setInstructors] = useState<any[]>([])
  const [schedules, setSchedules] = useState<any[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [form, setForm] = useState({ module_id: '', instructor_id: '', day_name: 'Monday', start_time: '', end_time: '', room_location: '' })
  const [dialogOpen, setDialogOpen] = useState(false)

  const loadData = async () => {
    if (!companyId) return
    const [mRes, iRes, sRes] = await Promise.all([
      supabase.from('education_modules').select('id, module_code, module_name').eq('company_id', companyId).order('module_code'),
      supabase.from('company_employees').select('id, users(full_name)').eq('company_id', companyId).eq('status', 'active'),
      supabase.from('lecture_schedules').select('*, education_modules(module_code, module_name), company_employees(users(full_name))').eq('company_id', companyId).order('day_name'),
    ])
    setModules(mRes.data || [])
    setInstructors(iRes.data || [])
    setSchedules(sRes.data || [])
  }

  useEffect(() => { loadData() }, [companyId])

  const filtered = schedules.filter((row:any)=>{const q = searchQuery.toLowerCase(); const matchSearch = !searchQuery || JSON.stringify(row).toLowerCase().includes(q); const matchStatus = !statusFilter || row.status===statusFilter || row.day_name===statusFilter; return matchSearch && matchStatus})

  const addSchedule = async () => {
    if (!companyId || !form.module_id || !form.instructor_id || !form.start_time || !form.end_time) return
    await supabase.from('lecture_schedules').insert({ ...form, company_id: companyId, room_location: form.room_location || null })
    setForm({ module_id: '', instructor_id: '', day_name: 'Monday', start_time: '', end_time: '', room_location: '' })
    setDialogOpen(false)
    await loadData()
  }

  const columns: DataTableColumn<any>[] = [
    { key: 'module', header: 'Module', cell: (s) => <span className="font-medium text-foreground">{s.education_modules?.module_code}</span> },
    { key: 'instructor', header: 'Instructor', cell: (s) => <span className="text-[12px] text-muted-foreground">{s.company_employees?.users?.full_name || '-'}</span> },
    { key: 'day', header: 'Day', cell: (s) => <span className="badge badge-info">{s.day_name}</span> },
    { key: 'time', header: 'Time', cell: (s) => <span className="whitespace-nowrap font-mono text-[11px] text-muted-foreground">{s.start_time} - {s.end_time}</span> },
    { key: 'room', header: 'Room', cell: (s) => <span className="text-[12px] text-muted-foreground">{s.room_location || '-'}</span> },
    {
      key: 'actions',
      header: '',
      align: 'right',
      width: '60px',
      cell: (s) => (
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 text-muted-foreground hover:text-danger"
          onClick={async () => { await supabase.from('lecture_schedules').delete().eq('id', s.id); await loadData() }}
          title="Delete"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      ),
    },
  ]

  return (
    <div className="mx-auto max-w-[1200px] p-5 sm:p-6 lg:p-8">
      <PageHeader
        eyebrow="Education"
        title="Lecture Schedules"
        meta={<><span>{schedules.length} schedules</span></>}
        actions={<Button size="sm" className="h-9" onClick={() => setDialogOpen(true)}><Plus className="mr-1.5 h-3.5 w-3.5" /> Add schedule</Button>}
      />

      <DataTable
        data={filtered}
        columns={columns}
        getRowId={(s: any) => s.id}
        density="compact"
        empty={{ title: 'No schedules found', description: 'Add a lecture schedule to get started.', icon: <CalendarDays className="h-5 w-5 text-muted-foreground" />, action: <Button size="sm" onClick={() => setDialogOpen(true)}>Add schedule</Button> }}
        toolbar={
          <FilterBar actions={<span className="text-[11px] text-muted-foreground">{filtered.length} of {schedules.length}</span>}>
            <SearchInput value={searchQuery} onChange={setSearchQuery} placeholder="Search by module, day or instructor" className="w-full sm:w-64" />
            <Input className="w-auto" placeholder="Filter by day" value={statusFilter} onChange={e => setStatusFilter(e.target.value)} />
          </FilterBar>
        }
        mobileCard={(s: any) => (
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-medium text-foreground">{s.education_modules?.module_code}</p>
              <p className="text-[11px] text-muted-foreground">{s.company_employees?.users?.full_name || '-'} · {s.day_name}</p>
              <p className="font-mono text-[11px] text-muted-foreground">{s.start_time} - {s.end_time}</p>
            </div>
            <span className="badge badge-info">{s.day_name}</span>
          </div>
        )}
      />

      <FormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title="Add lecture schedule"
        footer={
          <>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={addSchedule} disabled={!form.module_id || !form.instructor_id || !form.start_time || !form.end_time}>Save schedule</Button>
          </>
        }
      >
        <FormSection title="Schedule">
          <FormGrid columns={2}>
            <Field label="Module">
              <select className="form-select" value={form.module_id} onChange={e => setForm({ ...form, module_id: e.target.value })}>
                <option value="">Select module</option>
                {modules.map((m: any) => <option key={m.id} value={m.id}>{m.module_code} - {m.module_name}</option>)}
              </select>
            </Field>
            <Field label="Instructor">
              <select className="form-select" value={form.instructor_id} onChange={e => setForm({ ...form, instructor_id: e.target.value })}>
                <option value="">Select instructor</option>
                {instructors.map((i: any) => <option key={i.id} value={i.id}>{i.users?.full_name}</option>)}
              </select>
            </Field>
            <Field label="Day">
              <select className="form-select" value={form.day_name} onChange={e => setForm({ ...form, day_name: e.target.value })}>
                {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </Field>
            <Field label="Room">
              <Input placeholder="e.g. Room 4" value={form.room_location} onChange={e => setForm({ ...form, room_location: e.target.value })} />
            </Field>
            <Field label="Starts">
              <Input type="time" value={form.start_time} onChange={e => setForm({ ...form, start_time: e.target.value })} />
            </Field>
            <Field label="Ends">
              <Input type="time" value={form.end_time} onChange={e => setForm({ ...form, end_time: e.target.value })} />
            </Field>
          </FormGrid>
        </FormSection>
      </FormDialog>
    </div>
  )
}
