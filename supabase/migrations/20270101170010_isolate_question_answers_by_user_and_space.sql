alter table public.questions
  add constraint questions_id_space_id_key unique (id, space_id);

alter table public.question_answers
  drop constraint question_answers_question_id_fkey;

alter table public.question_answers
  add constraint question_answers_question_space_fkey
  foreign key (question_id, space_id)
  references public.questions (id, space_id)
  on delete cascade;

drop policy if exists "members can read question answers" on public.question_answers;

create policy "users can read their own question answers"
on public.question_answers
for select
to authenticated
using (
  private.is_space_member(space_id)
  and user_id = (select auth.uid())
);
