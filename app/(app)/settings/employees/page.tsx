// Employee Management Page
import { createServerClient } from '@/lib/supabase/server'
import { EmployeeTable } from '@/components/settings/employee-table'

export default async function EmployeesPage() {
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: profile } = await supabase
    .from('profiles')
    .select('company_id')
    .eq('id', user!.id)
    .single()

  const { data: employees } = await supabase
    .from('profiles')
    .select('*')
    .eq('company_id', profile!.company_id)
    .order('full_name')

  return <EmployeeTable employees={employees ?? []} companyId={profile!.company_id} />
}
