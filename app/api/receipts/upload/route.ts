// Receipt Upload API Route
// POST /api/receipts/upload
//
// Accepts a file upload via FormData, validates it, stores it in
// Supabase Storage, and creates a metadata record in the receipts table.
//
// Why server-side? We validate file type and size on the server
// (browser validation can be bypassed by a malicious user).

import { NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'
import { ALLOWED_FILE_TYPES, MAX_FILE_SIZE } from '@/lib/constants'

export async function POST(request: Request) {
  try {
    const supabase = await createServerClient()

    // Verify auth
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get user's company_id
    const { data: profile } = await supabase
      .from('profiles')
      .select('company_id')
      .eq('id', user.id)
      .single()

    if (!profile) {
      return NextResponse.json({ error: 'Profile not found' }, { status: 404 })
    }

    // Parse the form data
    const formData = await request.formData()
    const file = formData.get('file') as File | null
    const folderId = formData.get('folderId') as string | null

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    }

    // Validate file type
    if (!ALLOWED_FILE_TYPES.includes(file.type)) {
      return NextResponse.json(
        { error: 'Invalid file type. Allowed: JPEG, PNG, WebP, PDF' },
        { status: 400 }
      )
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: 'File too large. Maximum size: 10MB' },
        { status: 400 }
      )
    }

    // Generate unique file path: {company_id}/{folder_id}/{uuid}.{ext}
    const ext = file.name.split('.').pop() || 'bin'
    const uuid = crypto.randomUUID()
    const filePath = folderId
      ? `${profile.company_id}/${folderId}/${uuid}.${ext}`
      : `${profile.company_id}/unassigned/${uuid}.${ext}`

    // Upload to Supabase Storage
    const { error: uploadError } = await supabase.storage
      .from('receipts')
      .upload(filePath, file, {
        contentType: file.type,
        upsert: false,
      })

    if (uploadError) {
      return NextResponse.json({ error: uploadError.message }, { status: 500 })
    }

    // Create receipt metadata record
    const { data: receipt, error: dbError } = await supabase
      .from('receipts')
      .insert({
        company_id: profile.company_id,
        folder_id: folderId || null,
        uploaded_by: user.id,
        file_name: file.name,
        file_path: filePath,
        file_size: file.size,
        mime_type: file.type,
      })
      .select()
      .single()

    if (dbError) {
      return NextResponse.json({ error: dbError.message }, { status: 500 })
    }

    return NextResponse.json({ receipt })
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
