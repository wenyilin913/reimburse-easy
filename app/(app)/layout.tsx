// App Layout (Server Component)
// This wraps every page inside the main app (dashboard, folders, etc.)
// It fetches the user's profile and company from Supabase,
// then renders the sidebar and topbar.
//
// If the user is not logged in or has no profile, they're redirected to login.

import { redirect } from 'next/navigation'
import { createServerClient } from '@/lib/supabase/server'
import { Sidebar } from '@/components/layout/sidebar'
import { Topbar } from '@/components/layout/topbar'
import type { UserRole } from '@/lib/types/database'

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createServerClient()

  // Check if user is authenticated
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    redirect('/login')
  }

  // Fetch the user's profile (includes company_id and role)
  const { data: profile } = await supabase
    .from('profiles')
    .select('*, company:companies(*)')
    .eq('id', user.id)
    .single()

  if (!profile) {
    // Profile not found — this shouldn't happen, but handle gracefully
    redirect('/login')
  }

  // Extract company info from the joined query
  const company = profile.company as { name: string } | null

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Left sidebar */}
      <Sidebar
        userRole={profile.role as UserRole}
        companyName={company?.name ?? 'My Company'}
        userName={profile.full_name}
      />

      {/* Main content area */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Top bar */}
        <Topbar userId={user.id} />

        {/* Page content (scrollable) */}
        <main className="flex-1 overflow-y-auto bg-slate-50 p-6">
          {children}
        </main>
      </div>
    </div>
  )
}
