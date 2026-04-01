// Admin Supabase client (bypasses Row Level Security)
// ONLY used server-side for operations that need elevated privileges,
// such as the signup trigger or admin-only bulk operations.
//
// WARNING: This client can read/write ANY data in the database.
// Never import this in client-side code.

import { createClient } from '@supabase/supabase-js'
import type { Database } from '@/lib/types/database'

export function createAdminClient() {
  return createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}
