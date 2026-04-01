-- NOTIFICATIONS TABLE
-- In-app notifications for the approval workflow.
-- "Your March expenses have been approved by Sarah"
-- "Jamie submitted expenses for your review"
--
-- The notification bell in the top bar shows unread count.
-- Clicking opens the notifications page.

CREATE TABLE notifications (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id  UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  user_id     UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type        TEXT NOT NULL,                     -- 'approval_request', 'approved', 'rejected', 'paid'
  title       TEXT NOT NULL,
  message     TEXT,
  entity_type TEXT,                              -- 'folder', 'expense'
  entity_id   UUID,
  is_read     BOOLEAN NOT NULL DEFAULT false,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_notif_user ON notifications(user_id, is_read, created_at DESC);
