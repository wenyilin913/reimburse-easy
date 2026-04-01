// Notifications Page (Server Component)
// Shows all notifications for the current user.
// Will be fully built in Phase 8.

import { createServerClient } from '@/lib/supabase/server'
import { formatDateTime } from '@/lib/utils'

export default async function NotificationsPage() {
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: notifications } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', user!.id)
    .order('created_at', { ascending: false })
    .limit(50)

  // Mark all as read
  if (notifications && notifications.length > 0) {
    const unreadIds = notifications.filter(n => !n.is_read).map(n => n.id)
    if (unreadIds.length > 0) {
      await supabase
        .from('notifications')
        .update({ is_read: true })
        .in('id', unreadIds)
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-800">Notifications</h1>

      {(!notifications || notifications.length === 0) ? (
        <div className="rounded-xl bg-white p-12 text-center shadow-sm">
          <p className="text-sm text-slate-400">No notifications yet</p>
        </div>
      ) : (
        <div className="space-y-2">
          {notifications.map(notif => (
            <div
              key={notif.id}
              className={`rounded-lg bg-white p-4 shadow-sm ring-1 ring-slate-200 ${
                !notif.is_read ? 'border-l-4 border-blue-500' : ''
              }`}
            >
              <p className="text-sm font-medium text-slate-800">{notif.title}</p>
              {notif.message && (
                <p className="mt-1 text-xs text-slate-500">{notif.message}</p>
              )}
              <p className="mt-2 text-xs text-slate-400">
                {formatDateTime(notif.created_at)}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
