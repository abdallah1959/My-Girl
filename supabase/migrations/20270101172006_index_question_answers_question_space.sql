-- Support the composite question/space foreign key on question_answers.
-- This index also helps Postgres check dependent rows when a question is deleted or changed.
create index if not exists question_answers_question_space_idx
  on public.question_answers (question_id, space_id);
