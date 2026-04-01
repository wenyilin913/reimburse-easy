// Employee Invite API Route
// POST /api/employees
// Uses the admin client to create a new auth user and profile.
// Only admins can call this.

import { NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function POST(request: Request) {
  try {
    const supabase = await createServerClient()

    // Verify caller is admin
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { data: callerProfile } = await supabase
      .from('profiles')
      .select('company_id, role')
      .eq('id', user.id)
      .single()

    if (!callerProfile || callerProfile.role !== 'admin') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
    }

    const body = await request.json()
    const { full_name, email, role, department, bank_name, bank_account_no, bank_routing_no } = body

    if (!full_name || !email || !role) {
      return NextResponse.json({ error: 'Name, email, and role are required' }, { status: 400 })
    }

    // Use admin client to create the auth user (sends invite email)
    const admin = createAdminClient()
    const { data: newUser, error: authError } = await admin.auth.admin.createUser({
      email,
      email_confirm: false, // User will confirm via email
      user_metadata: {
        full_name,
        company_name: '__existing__', // Signal that this user should join existing company
      },
    })

    if (authError) {
      return NextResponse.json({ error: authError.message }, { status: 400 })
    }

    // The auth trigger creates a new company, but we want this user in the existing company.
    // Override: update the profile to point to the caller's company
    if (newUser.user) {
      await admin.from('profiles')
        .update({
          company_id: callerProfile.company_id,
          full_name,
          role,
          department: department || null,
          bank_name: bank_name || null,
          bank_account_no: bank_account_no || null,
          bank_routing_no: bank_routing_no || null,
        })
        .eq('id', newUser.user.id)

      // Delete the auto-created company (from the trigger) if it's different
      // The trigger creates a company with name '__existing__', clean it up
      const { data: autoCompany } = await admin
        .from('companies')
        .select('id')
        .eq('name', '__existing__')
        .single()

      if (autoCompany && autoCompany.id !== callerProfile.company_id) {
        await admin.from('companies').delete().eq('id', autoCompany.id)
      }
    }

    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
