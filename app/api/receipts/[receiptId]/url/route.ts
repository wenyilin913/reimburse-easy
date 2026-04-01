// Receipt Signed URL API Route
// GET /api/receipts/[receiptId]/url
//
// Generates a temporary signed URL for viewing a receipt file.
// The URL expires after 1 hour. This prevents unauthorized access
// to receipt files — even if someone gets the URL, it stops working
// after an hour.

import { NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ receiptId: string }> }
) {
  try {
    const { receiptId } = await params
    const supabase = await createServerClient()

    // Verify auth
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Fetch receipt record (RLS ensures company isolation)
    const { data: receipt, error } = await supabase
      .from('receipts')
      .select('file_path')
      .eq('id', receiptId)
      .single()

    if (error || !receipt) {
      return NextResponse.json({ error: 'Receipt not found' }, { status: 404 })
    }

    // Generate signed URL (valid for 1 hour)
    const { data: signedUrl, error: urlError } = await supabase.storage
      .from('receipts')
      .createSignedUrl(receipt.file_path, 3600) // 3600 seconds = 1 hour

    if (urlError || !signedUrl) {
      return NextResponse.json({ error: 'Failed to generate URL' }, { status: 500 })
    }

    return NextResponse.json({ url: signedUrl.signedUrl })
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
