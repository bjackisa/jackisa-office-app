import type { SupabaseClient } from '@supabase/supabase-js'

const MODULE_PREFIX = 'MOD'
const STUDENT_PREFIX = 'STU'

function maxSequence(codes: (string | null | undefined)[], prefix: string) {
  return codes.reduce((max, code) => {
    if (!code?.startsWith(prefix)) return max
    const suffix = code.slice(prefix.length)
    if (!/^\d+$/.test(suffix)) return max
    return Math.max(max, Number(suffix))
  }, 0)
}

export function formatModuleCode(year: number, sequence: number) {
  return `${MODULE_PREFIX}-${year}-${String(sequence).padStart(4, '0')}`
}

export function formatStudentNumber(year: number, sequence: number) {
  return `${STUDENT_PREFIX}-${year}-${String(sequence).padStart(5, '0')}`
}

export async function nextModuleCode(
  db: SupabaseClient,
  companyId: string,
  year = new Date().getFullYear(),
) {
  const prefix = `${MODULE_PREFIX}-${year}-`
  const { data, error } = await db
    .from('education_modules')
    .select('module_code')
    .eq('company_id', companyId)
    .like('module_code', `${prefix}%`)

  if (error) throw new Error(error.message)
  const sequence = maxSequence((data || []).map((row: any) => row.module_code), prefix) + 1
  return formatModuleCode(year, sequence)
}

export async function nextStudentNumber(
  db: SupabaseClient,
  companyId: string,
  year = new Date().getFullYear(),
) {
  const prefix = `${STUDENT_PREFIX}-${year}-`
  const { data, error } = await db
    .from('students')
    .select('student_id')
    .eq('company_id', companyId)
    .like('student_id', `${prefix}%`)

  if (error) throw new Error(error.message)
  const sequence = maxSequence((data || []).map((row: any) => row.student_id), prefix) + 1
  return formatStudentNumber(year, sequence)
}
