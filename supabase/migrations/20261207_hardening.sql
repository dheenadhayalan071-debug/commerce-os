-- 20261207_hardening
-- Purpose: close a content-tampering hole, scope owner policies correctly, and
-- index the three query paths the app actually uses.
-- Safety: additive indexes + policy tightening only. No table, column or row is
-- dropped or rewritten. Wrapped in a single transaction; see ROLLBACK block.
--
-- Audit evidence this responds to:
--   * pg_policies showed "Authenticated update lessons" (UPDATE, using true,
--     with check true) -> any signed-in student could edit curriculum lessons.
--   * flashcards / lesson_state / notes / question_attempts policies were granted
--     to PUBLIC rather than AUTHENTICATED.
--   * store.tsx runs .eq("user_id", …).order("created_at"|"scheduled_date"|"started_at")
--     on study_sessions, study_tasks and exam_attempts with no matching index.

begin;

-- 1. Only the service role should mutate curriculum content.
drop policy if exists "Authenticated update lessons" on public.lessons;

-- 2. Owner policies apply to signed-in users only.
alter policy flashcards_owner on public.flashcards to authenticated;
alter policy lesson_state_owner on public.lesson_state to authenticated;
alter policy notes_owner on public.notes to authenticated;
alter policy question_attempts_owner on public.question_attempts to authenticated;

-- 3. Cover the real access paths.
create index if not exists idx_study_sessions_user_created
  on public.study_sessions (user_id, created_at desc);
create index if not exists idx_study_tasks_user_date
  on public.study_tasks (user_id, scheduled_date);
create index if not exists idx_exam_attempts_user_started
  on public.exam_attempts (user_id, started_at desc);

commit;

-- ROLLBACK (run manually; restores the previous state exactly)
-- begin;
--   create policy "Authenticated update lessons" on public.lessons
--     for update to authenticated using (true) with check (true);
--   alter policy flashcards_owner on public.flashcards to public;
--   alter policy lesson_state_owner on public.lesson_state to public;
--   alter policy notes_owner on public.notes to public;
--   alter policy question_attempts_owner on public.question_attempts to public;
--   drop index if exists public.idx_study_sessions_user_created;
--   drop index if exists public.idx_study_tasks_user_date;
--   drop index if exists public.idx_exam_attempts_user_started;
-- commit;
