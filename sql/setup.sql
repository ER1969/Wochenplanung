-- ============================================================
-- Wochenplanung Jannick – Supabase-Setup
-- Idempotent: kann mehrfach ausgeführt werden.
-- Ausführen im Supabase SQL Editor.
-- ============================================================

ALTER TABLE daily_plan_items ADD COLUMN IF NOT EXISTS shifted_to date;
ALTER TABLE daily_plan_items ADD COLUMN IF NOT EXISTS hidden_by_betreuer boolean DEFAULT false;

ALTER TABLE goals ADD COLUMN IF NOT EXISTS progress integer DEFAULT 0;
ALTER TABLE goals ADD COLUMN IF NOT EXISTS combines jsonb;
ALTER TABLE goals ADD COLUMN IF NOT EXISTS approved_at timestamptz;
ALTER TABLE goals ADD COLUMN IF NOT EXISTS reached_at timestamptz;

DO $$
BEGIN
  BEGIN
    ALTER TABLE goals DROP CONSTRAINT IF EXISTS goals_status_check;
    ALTER TABLE goals ADD CONSTRAINT goals_status_check
      CHECK (status IN ('aktiv', 'erreicht', 'vertieft'));
  EXCEPTION WHEN others THEN
    NULL;
  END;
END $$;

ALTER TABLE monthly_budget ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_plan_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE shopping_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE private_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE calendar_events ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION is_betreuer()
RETURNS boolean
LANGUAGE sql
STABLE
AS $$
  SELECT COALESCE(
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'betreuer',
    false
  );
$$;

DROP POLICY IF EXISTS "budget_own" ON monthly_budget;
CREATE POLICY "budget_own" ON monthly_budget
  FOR ALL USING (user_id = auth.uid() OR is_betreuer())
  WITH CHECK (user_id = auth.uid() OR is_betreuer());

DROP POLICY IF EXISTS "plan_own" ON daily_plan_items;
CREATE POLICY "plan_own" ON daily_plan_items
  FOR ALL USING (user_id = auth.uid() OR is_betreuer())
  WITH CHECK (user_id = auth.uid() OR is_betreuer());

DROP POLICY IF EXISTS "shop_own" ON shopping_items;
CREATE POLICY "shop_own" ON shopping_items
  FOR ALL USING (user_id = auth.uid() OR is_betreuer())
  WITH CHECK (user_id = auth.uid() OR is_betreuer());

DROP POLICY IF EXISTS "notes_read" ON public_notes;
CREATE POLICY "notes_read" ON public_notes
  FOR SELECT USING (true);
DROP POLICY IF EXISTS "notes_write" ON public_notes;
CREATE POLICY "notes_write" ON public_notes
  FOR INSERT WITH CHECK (user_id = auth.uid() OR is_betreuer());
DROP POLICY IF EXISTS "notes_update" ON public_notes;
CREATE POLICY "notes_update" ON public_notes
  FOR UPDATE USING (user_id = auth.uid() OR is_betreuer());
DROP POLICY IF EXISTS "notes_delete" ON public_notes;
CREATE POLICY "notes_delete" ON public_notes
  FOR DELETE USING (user_id = auth.uid() OR is_betreuer());

DROP POLICY IF EXISTS "private_notes_betreuer" ON private_notes;
CREATE POLICY "private_notes_betreuer" ON private_notes
  FOR ALL USING (is_betreuer())
  WITH CHECK (is_betreuer());

DROP POLICY IF EXISTS "goals_own" ON goals;
CREATE POLICY "goals_own" ON goals
  FOR ALL USING (user_id = auth.uid() OR is_betreuer())
  WITH CHECK (user_id = auth.uid() OR is_betreuer());

DROP POLICY IF EXISTS "calendar_own" ON calendar_events;
CREATE POLICY "calendar_own" ON calendar_events
  FOR ALL USING (user_id = auth.uid() OR is_betreuer())
  WITH CHECK (user_id = auth.uid() OR is_betreuer());

CREATE TABLE IF NOT EXISTS audit_log (
  id bigserial PRIMARY KEY,
  table_name text NOT NULL,
  row_id uuid,
  action text NOT NULL,
  old_value jsonb,
  new_value jsonb,
  changed_by uuid,
  changed_at timestamptz DEFAULT now()
);
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "audit_betreuer_read" ON audit_log;
CREATE POLICY "audit_betreuer_read" ON audit_log
  FOR SELECT USING (is_betreuer());
DROP POLICY IF EXISTS "audit_insert" ON audit_log;
CREATE POLICY "audit_insert" ON audit_log
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);