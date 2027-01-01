-- Daftarna live schema reference snapshot.\n-- Captured from the Supabase project on 2027-01-01.\n-- NOT a replacement for the original migration history.\n-- Auth/Storage internals, grants, extensions, publication membership and service settings require separate restoration.\nCREATE SCHEMA IF NOT EXISTS private;\n\nCREATE TABLE IF NOT EXISTS public.albums (  id uuid DEFAULT gen_random_uuid() NOT NULL,
  space_id uuid NOT NULL,
  title text NOT NULL,
  description text DEFAULT ''::text NOT NULL,
  created_by uuid DEFAULT auth.uid() NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL);

CREATE TABLE IF NOT EXISTS public.capsules (  id uuid DEFAULT gen_random_uuid() NOT NULL,
  space_id uuid NOT NULL,
  title text NOT NULL,
  encrypted_body text NOT NULL,
  release_at timestamp with time zone NOT NULL,
  created_by uuid DEFAULT auth.uid() NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL);

CREATE TABLE IF NOT EXISTS public.love_notes (  id uuid DEFAULT gen_random_uuid() NOT NULL,
  space_id uuid NOT NULL,
  body text NOT NULL,
  created_by uuid DEFAULT auth.uid() NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL);

CREATE TABLE IF NOT EXISTS public.media_items (  id uuid DEFAULT gen_random_uuid() NOT NULL,
  space_id uuid NOT NULL,
  album_id uuid,
  object_key text NOT NULL,
  media_type text NOT NULL,
  title text DEFAULT ''::text NOT NULL,
  description text DEFAULT ''::text NOT NULL,
  mime_type text NOT NULL,
  size_bytes bigint NOT NULL,
  duration_seconds integer,
  created_by uuid DEFAULT auth.uid() NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL);

CREATE TABLE IF NOT EXISTS public.memories (  id uuid DEFAULT gen_random_uuid() NOT NULL,
  space_id uuid NOT NULL,
  title text NOT NULL,
  body text DEFAULT ''::text NOT NULL,
  happened_at timestamp with time zone,
  created_by uuid DEFAULT auth.uid() NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL);

CREATE TABLE IF NOT EXISTS public.messages (  id uuid DEFAULT gen_random_uuid() NOT NULL,
  space_id uuid NOT NULL,
  sender_id uuid DEFAULT auth.uid() NOT NULL,
  body text NOT NULL,
  read_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now() NOT NULL);

CREATE TABLE IF NOT EXISTS public.profiles (  user_id uuid NOT NULL,
  display_name text NOT NULL,
  avatar_key text,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL);

CREATE TABLE IF NOT EXISTS public.promises (  id uuid DEFAULT gen_random_uuid() NOT NULL,
  space_id uuid NOT NULL,
  title text NOT NULL,
  body text DEFAULT ''::text NOT NULL,
  created_by uuid DEFAULT auth.uid() NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL);

CREATE TABLE IF NOT EXISTS public.question_answers (  id uuid DEFAULT gen_random_uuid() NOT NULL,
  space_id uuid NOT NULL,
  question_id uuid NOT NULL,
  user_id uuid DEFAULT auth.uid() NOT NULL,
  answer jsonb NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL);

CREATE TABLE IF NOT EXISTS public.questions (  id uuid DEFAULT gen_random_uuid() NOT NULL,
  space_id uuid NOT NULL,
  prompt text NOT NULL,
  options jsonb DEFAULT '[]'::jsonb NOT NULL,
  created_by uuid DEFAULT auth.uid() NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL);

CREATE TABLE IF NOT EXISTS public.space_members (  space_id uuid NOT NULL,
  user_id uuid NOT NULL,
  role text DEFAULT 'member'::text NOT NULL,
  joined_at timestamp with time zone DEFAULT now() NOT NULL);

CREATE TABLE IF NOT EXISTS public.spaces (  id uuid DEFAULT gen_random_uuid() NOT NULL,
  name text DEFAULT 'دفترنا'::text NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL);

CREATE TABLE IF NOT EXISTS public.special_dates (  id uuid DEFAULT gen_random_uuid() NOT NULL,
  space_id uuid NOT NULL,
  title text NOT NULL,
  event_date date NOT NULL,
  notes text DEFAULT ''::text NOT NULL,
  created_by uuid DEFAULT auth.uid() NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL);

CREATE TABLE IF NOT EXISTS public.wishes (  id uuid DEFAULT gen_random_uuid() NOT NULL,
  space_id uuid NOT NULL,
  body text NOT NULL,
  created_by uuid DEFAULT auth.uid() NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL);

ALTER TABLE public.albums ADD CONSTRAINT albums_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id);
ALTER TABLE public.albums ADD CONSTRAINT albums_pkey PRIMARY KEY (id);
ALTER TABLE public.albums ADD CONSTRAINT albums_space_id_fkey FOREIGN KEY (space_id) REFERENCES spaces(id) ON DELETE CASCADE;
ALTER TABLE public.capsules ADD CONSTRAINT capsules_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id);
ALTER TABLE public.capsules ADD CONSTRAINT capsules_pkey PRIMARY KEY (id);
ALTER TABLE public.capsules ADD CONSTRAINT capsules_space_id_fkey FOREIGN KEY (space_id) REFERENCES spaces(id) ON DELETE CASCADE;
ALTER TABLE public.love_notes ADD CONSTRAINT love_notes_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id);
ALTER TABLE public.love_notes ADD CONSTRAINT love_notes_pkey PRIMARY KEY (id);
ALTER TABLE public.love_notes ADD CONSTRAINT love_notes_space_id_fkey FOREIGN KEY (space_id) REFERENCES spaces(id) ON DELETE CASCADE;
ALTER TABLE public.media_items ADD CONSTRAINT media_items_album_id_fkey FOREIGN KEY (album_id) REFERENCES albums(id) ON DELETE SET NULL;
ALTER TABLE public.media_items ADD CONSTRAINT media_items_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id);
ALTER TABLE public.media_items ADD CONSTRAINT media_items_media_type_check CHECK ((media_type = ANY (ARRAY['image'::text, 'video'::text])));
ALTER TABLE public.media_items ADD CONSTRAINT media_items_object_key_key UNIQUE (object_key);
ALTER TABLE public.media_items ADD CONSTRAINT media_items_pkey PRIMARY KEY (id);
ALTER TABLE public.media_items ADD CONSTRAINT media_items_size_bytes_check CHECK ((size_bytes > 0));
ALTER TABLE public.media_items ADD CONSTRAINT media_items_space_id_fkey FOREIGN KEY (space_id) REFERENCES spaces(id) ON DELETE CASCADE;
ALTER TABLE public.media_items ADD CONSTRAINT video_max_250mb CHECK (((media_type <> 'video'::text) OR (size_bytes <= 262144000)));
ALTER TABLE public.memories ADD CONSTRAINT memories_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id);
ALTER TABLE public.memories ADD CONSTRAINT memories_pkey PRIMARY KEY (id);
ALTER TABLE public.memories ADD CONSTRAINT memories_space_id_fkey FOREIGN KEY (space_id) REFERENCES spaces(id) ON DELETE CASCADE;
ALTER TABLE public.messages ADD CONSTRAINT messages_pkey PRIMARY KEY (id);
ALTER TABLE public.messages ADD CONSTRAINT messages_sender_id_fkey FOREIGN KEY (sender_id) REFERENCES auth.users(id);
ALTER TABLE public.messages ADD CONSTRAINT messages_space_id_fkey FOREIGN KEY (space_id) REFERENCES spaces(id) ON DELETE CASCADE;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_pkey PRIMARY KEY (user_id);
ALTER TABLE public.profiles ADD CONSTRAINT profiles_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.promises ADD CONSTRAINT promises_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id);
ALTER TABLE public.promises ADD CONSTRAINT promises_pkey PRIMARY KEY (id);
ALTER TABLE public.promises ADD CONSTRAINT promises_space_id_fkey FOREIGN KEY (space_id) REFERENCES spaces(id) ON DELETE CASCADE;
ALTER TABLE public.question_answers ADD CONSTRAINT question_answers_pkey PRIMARY KEY (id);
ALTER TABLE public.question_answers ADD CONSTRAINT question_answers_question_id_user_id_key UNIQUE (question_id, user_id);
ALTER TABLE public.question_answers ADD CONSTRAINT question_answers_question_space_fkey FOREIGN KEY (question_id, space_id) REFERENCES questions(id, space_id) ON DELETE CASCADE;
ALTER TABLE public.question_answers ADD CONSTRAINT question_answers_space_id_fkey FOREIGN KEY (space_id) REFERENCES spaces(id) ON DELETE CASCADE;
ALTER TABLE public.question_answers ADD CONSTRAINT question_answers_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id);
ALTER TABLE public.questions ADD CONSTRAINT questions_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id);
ALTER TABLE public.questions ADD CONSTRAINT questions_id_space_id_key UNIQUE (id, space_id);
ALTER TABLE public.questions ADD CONSTRAINT questions_pkey PRIMARY KEY (id);
ALTER TABLE public.questions ADD CONSTRAINT questions_space_id_fkey FOREIGN KEY (space_id) REFERENCES spaces(id) ON DELETE CASCADE;
ALTER TABLE public.space_members ADD CONSTRAINT space_members_pkey PRIMARY KEY (space_id, user_id);
ALTER TABLE public.space_members ADD CONSTRAINT space_members_role_check CHECK ((role = ANY (ARRAY['member'::text, 'admin'::text])));
ALTER TABLE public.space_members ADD CONSTRAINT space_members_space_id_fkey FOREIGN KEY (space_id) REFERENCES spaces(id) ON DELETE CASCADE;
ALTER TABLE public.space_members ADD CONSTRAINT space_members_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.space_members ADD CONSTRAINT space_members_user_id_key UNIQUE (user_id);
ALTER TABLE public.spaces ADD CONSTRAINT spaces_pkey PRIMARY KEY (id);
ALTER TABLE public.special_dates ADD CONSTRAINT special_dates_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id);
ALTER TABLE public.special_dates ADD CONSTRAINT special_dates_pkey PRIMARY KEY (id);
ALTER TABLE public.special_dates ADD CONSTRAINT special_dates_space_id_fkey FOREIGN KEY (space_id) REFERENCES spaces(id) ON DELETE CASCADE;
ALTER TABLE public.wishes ADD CONSTRAINT wishes_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id);
ALTER TABLE public.wishes ADD CONSTRAINT wishes_pkey PRIMARY KEY (id);
ALTER TABLE public.wishes ADD CONSTRAINT wishes_space_id_fkey FOREIGN KEY (space_id) REFERENCES spaces(id) ON DELETE CASCADE;

CREATE INDEX albums_created_by_idx ON public.albums USING btree (created_by);
CREATE INDEX albums_space_id_idx ON public.albums USING btree (space_id);
CREATE INDEX capsules_created_by_idx ON public.capsules USING btree (created_by);
CREATE INDEX capsules_release_idx ON public.capsules USING btree (space_id, release_at);
CREATE INDEX love_notes_created_by_idx ON public.love_notes USING btree (created_by);
CREATE INDEX love_notes_space_id_idx ON public.love_notes USING btree (space_id);
CREATE INDEX media_items_album_id_idx ON public.media_items USING btree (album_id);
CREATE INDEX media_items_created_by_idx ON public.media_items USING btree (created_by);
CREATE INDEX media_space_created_idx ON public.media_items USING btree (space_id, created_at DESC);
CREATE INDEX memories_created_by_idx ON public.memories USING btree (created_by);
CREATE INDEX memories_space_date_idx ON public.memories USING btree (space_id, happened_at DESC);
CREATE INDEX messages_sender_id_idx ON public.messages USING btree (sender_id);
CREATE INDEX messages_space_created_idx ON public.messages USING btree (space_id, created_at DESC);
CREATE INDEX promises_created_by_idx ON public.promises USING btree (created_by);
CREATE INDEX promises_space_id_idx ON public.promises USING btree (space_id);
CREATE INDEX question_answers_space_id_idx ON public.question_answers USING btree (space_id);
CREATE INDEX question_answers_user_id_idx ON public.question_answers USING btree (user_id);
CREATE INDEX question_answers_user_idx ON public.question_answers USING btree (question_id, user_id);
CREATE INDEX question_answers_question_space_idx ON public.question_answers USING btree (question_id, space_id);
CREATE INDEX questions_created_by_idx ON public.questions USING btree (created_by);
CREATE INDEX questions_space_id_idx ON public.questions USING btree (space_id);
CREATE INDEX special_dates_created_by_idx ON public.special_dates USING btree (created_by);
CREATE INDEX special_dates_space_id_idx ON public.special_dates USING btree (space_id);
CREATE INDEX wishes_created_by_idx ON public.wishes USING btree (created_by);
CREATE INDEX wishes_space_id_idx ON public.wishes USING btree (space_id);

CREATE OR REPLACE FUNCTION private.enforce_two_members_per_space()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  member_count integer;
begin
  -- Serialize membership changes for the destination space. This prevents
  -- two concurrent inserts from both observing a count of one and admitting
  -- a third member.
  perform 1
  from public.spaces
  where id = new.space_id
  for update;

  if tg_op = 'UPDATE' then
    select count(*) into member_count
    from public.space_members
    where space_id = new.space_id
      and user_id <> old.user_id;
  else
    select count(*) into member_count
    from public.space_members
    where space_id = new.space_id;
  end if;

  if member_count >= 2 then
    raise exception 'This private space is limited to two members'
      using errcode = '23514';
  end if;

  return new;
end;
$function$


CREATE OR REPLACE FUNCTION private.is_space_admin(target_space uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select exists (
    select 1
    from public.space_members sm
    where sm.space_id = target_space
      and sm.user_id = (select auth.uid())
      and sm.role = 'admin'
  );
$function$


CREATE OR REPLACE FUNCTION private.is_space_member(target_space uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select exists (
    select 1 from public.space_members sm
    where sm.space_id = target_space and sm.user_id = (select auth.uid())
  );
$function$



REVOKE ALL ON FUNCTION private.enforce_two_members_per_space() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.is_space_member(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.is_space_member(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION private.is_space_admin(uuid) TO PUBLIC;

DROP TRIGGER IF EXISTS enforce_two_members_per_space ON space_members;\nCREATE TRIGGER enforce_two_members_per_space BEFORE INSERT OR UPDATE OF space_id, user_id ON public.space_members FOR EACH ROW EXECUTE FUNCTION private.enforce_two_members_per_space();

ALTER TABLE public.albums ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.capsules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.love_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.memories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promises ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.question_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.space_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.spaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.special_dates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "members can create own albums" ON public.albums FOR INSERT TO authenticated WITH CHECK ((private.is_space_member(space_id) AND (created_by = ( SELECT auth.uid() AS uid))));
CREATE POLICY "members can read albums" ON public.albums FOR SELECT TO authenticated USING (private.is_space_member(space_id));
CREATE POLICY "owners or admins can delete albums" ON public.albums FOR DELETE TO authenticated USING ((private.is_space_member(space_id) AND ((created_by = ( SELECT auth.uid() AS uid)) OR private.is_space_admin(space_id))));
CREATE POLICY "owners or admins can update albums" ON public.albums FOR UPDATE TO authenticated USING ((private.is_space_member(space_id) AND ((created_by = ( SELECT auth.uid() AS uid)) OR private.is_space_admin(space_id)))) WITH CHECK ((private.is_space_member(space_id) AND ((created_by = ( SELECT auth.uid() AS uid)) OR private.is_space_admin(space_id))));
CREATE POLICY "members can create capsules" ON public.capsules FOR INSERT TO authenticated WITH CHECK ((private.is_space_member(space_id) AND (created_by = ( SELECT auth.uid() AS uid))));
CREATE POLICY "members can read released capsules" ON public.capsules FOR SELECT TO authenticated USING ((private.is_space_member(space_id) AND (release_at <= now())));
CREATE POLICY "owners or admins can delete capsules" ON public.capsules FOR DELETE TO authenticated USING ((private.is_space_member(space_id) AND ((created_by = ( SELECT auth.uid() AS uid)) OR private.is_space_admin(space_id))));
CREATE POLICY "owners or admins can update capsules" ON public.capsules FOR UPDATE TO authenticated USING ((private.is_space_member(space_id) AND ((created_by = ( SELECT auth.uid() AS uid)) OR private.is_space_admin(space_id)))) WITH CHECK ((private.is_space_member(space_id) AND ((created_by = ( SELECT auth.uid() AS uid)) OR private.is_space_admin(space_id))));
CREATE POLICY "members can create own love notes" ON public.love_notes FOR INSERT TO authenticated WITH CHECK ((private.is_space_member(space_id) AND (created_by = ( SELECT auth.uid() AS uid))));
CREATE POLICY "members can read love notes" ON public.love_notes FOR SELECT TO authenticated USING (private.is_space_member(space_id));
CREATE POLICY "owners or admins can delete love notes" ON public.love_notes FOR DELETE TO authenticated USING ((private.is_space_member(space_id) AND ((created_by = ( SELECT auth.uid() AS uid)) OR private.is_space_admin(space_id))));
CREATE POLICY "owners or admins can update love notes" ON public.love_notes FOR UPDATE TO authenticated USING ((private.is_space_member(space_id) AND ((created_by = ( SELECT auth.uid() AS uid)) OR private.is_space_admin(space_id)))) WITH CHECK ((private.is_space_member(space_id) AND ((created_by = ( SELECT auth.uid() AS uid)) OR private.is_space_admin(space_id))));
CREATE POLICY "owners or admins can delete media metadata" ON public.media_items FOR DELETE TO authenticated USING ((private.is_space_member(space_id) AND ((created_by = ( SELECT auth.uid() AS uid)) OR private.is_space_admin(space_id))));
CREATE POLICY "owners or admins can update media metadata" ON public.media_items FOR UPDATE TO authenticated USING ((private.is_space_member(space_id) AND ((created_by = ( SELECT auth.uid() AS uid)) OR private.is_space_admin(space_id)))) WITH CHECK ((private.is_space_member(space_id) AND ((created_by = ( SELECT auth.uid() AS uid)) OR private.is_space_admin(space_id))));
CREATE POLICY "space members can add media metadata" ON public.media_items FOR INSERT TO authenticated WITH CHECK ((private.is_space_member(space_id) AND (created_by = ( SELECT auth.uid() AS uid))));
CREATE POLICY "space members can read media metadata" ON public.media_items FOR SELECT TO authenticated USING (private.is_space_member(space_id));
CREATE POLICY "owners or admins can delete memories" ON public.memories FOR DELETE TO authenticated USING ((private.is_space_member(space_id) AND ((created_by = ( SELECT auth.uid() AS uid)) OR private.is_space_admin(space_id))));
CREATE POLICY "owners or admins can update memories" ON public.memories FOR UPDATE TO authenticated USING ((private.is_space_member(space_id) AND ((created_by = ( SELECT auth.uid() AS uid)) OR private.is_space_admin(space_id)))) WITH CHECK ((private.is_space_member(space_id) AND ((created_by = ( SELECT auth.uid() AS uid)) OR private.is_space_admin(space_id))));
CREATE POLICY "space members can add memories" ON public.memories FOR INSERT TO authenticated WITH CHECK ((private.is_space_member(space_id) AND (created_by = ( SELECT auth.uid() AS uid))));
CREATE POLICY "space members can read memories" ON public.memories FOR SELECT TO authenticated USING (private.is_space_member(space_id));
CREATE POLICY "members can send as themselves" ON public.messages FOR INSERT TO authenticated WITH CHECK ((private.is_space_member(space_id) AND (sender_id = ( SELECT auth.uid() AS uid))));
CREATE POLICY "senders can delete their messages" ON public.messages FOR DELETE TO authenticated USING ((private.is_space_member(space_id) AND (sender_id = ( SELECT auth.uid() AS uid))));
CREATE POLICY "senders can update their messages" ON public.messages FOR UPDATE TO authenticated USING ((private.is_space_member(space_id) AND (sender_id = ( SELECT auth.uid() AS uid)))) WITH CHECK ((private.is_space_member(space_id) AND (sender_id = ( SELECT auth.uid() AS uid))));
CREATE POLICY "space members can read messages" ON public.messages FOR SELECT TO authenticated USING (private.is_space_member(space_id));
CREATE POLICY "members can read profiles in their space" ON public.profiles FOR SELECT TO authenticated USING ((EXISTS ( SELECT 1
   FROM (space_members mine
     JOIN space_members theirs ON ((theirs.space_id = mine.space_id)))
  WHERE ((mine.user_id = ( SELECT auth.uid() AS uid)) AND (theirs.user_id = profiles.user_id)))));
CREATE POLICY "users can insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK ((user_id = ( SELECT auth.uid() AS uid)));
CREATE POLICY "users can update own profile" ON public.profiles FOR UPDATE TO authenticated USING ((user_id = ( SELECT auth.uid() AS uid))) WITH CHECK ((user_id = ( SELECT auth.uid() AS uid)));
CREATE POLICY "members can create own promises" ON public.promises FOR INSERT TO authenticated WITH CHECK ((private.is_space_member(space_id) AND (created_by = ( SELECT auth.uid() AS uid))));
CREATE POLICY "members can read promises" ON public.promises FOR SELECT TO authenticated USING (private.is_space_member(space_id));
CREATE POLICY "owners or admins can delete promises" ON public.promises FOR DELETE TO authenticated USING ((private.is_space_member(space_id) AND ((created_by = ( SELECT auth.uid() AS uid)) OR private.is_space_admin(space_id))));
CREATE POLICY "owners or admins can update promises" ON public.promises FOR UPDATE TO authenticated USING ((private.is_space_member(space_id) AND ((created_by = ( SELECT auth.uid() AS uid)) OR private.is_space_admin(space_id)))) WITH CHECK ((private.is_space_member(space_id) AND ((created_by = ( SELECT auth.uid() AS uid)) OR private.is_space_admin(space_id))));
CREATE POLICY "members can delete own answers" ON public.question_answers FOR DELETE TO authenticated USING ((private.is_space_member(space_id) AND (user_id = ( SELECT auth.uid() AS uid))));
CREATE POLICY "members can insert own answers" ON public.question_answers FOR INSERT TO authenticated WITH CHECK ((private.is_space_member(space_id) AND (user_id = ( SELECT auth.uid() AS uid))));
CREATE POLICY "members can update own answers" ON public.question_answers FOR UPDATE TO authenticated USING ((private.is_space_member(space_id) AND (user_id = ( SELECT auth.uid() AS uid)))) WITH CHECK ((private.is_space_member(space_id) AND (user_id = ( SELECT auth.uid() AS uid))));
CREATE POLICY "users can read their own question answers" ON public.question_answers FOR SELECT TO authenticated USING ((private.is_space_member(space_id) AND (user_id = ( SELECT auth.uid() AS uid))));
CREATE POLICY "members can create own questions" ON public.questions FOR INSERT TO authenticated WITH CHECK ((private.is_space_member(space_id) AND (created_by = ( SELECT auth.uid() AS uid))));
CREATE POLICY "members can read questions" ON public.questions FOR SELECT TO authenticated USING (private.is_space_member(space_id));
CREATE POLICY "owners or admins can delete questions" ON public.questions FOR DELETE TO authenticated USING ((private.is_space_member(space_id) AND ((created_by = ( SELECT auth.uid() AS uid)) OR private.is_space_admin(space_id))));
CREATE POLICY "owners or admins can update questions" ON public.questions FOR UPDATE TO authenticated USING ((private.is_space_member(space_id) AND ((created_by = ( SELECT auth.uid() AS uid)) OR private.is_space_admin(space_id)))) WITH CHECK ((private.is_space_member(space_id) AND ((created_by = ( SELECT auth.uid() AS uid)) OR private.is_space_admin(space_id))));
CREATE POLICY "members can read membership" ON public.space_members FOR SELECT TO authenticated USING (private.is_space_member(space_id));
CREATE POLICY "members can read their spaces" ON public.spaces FOR SELECT TO authenticated USING (private.is_space_member(id));
CREATE POLICY "members can create own special dates" ON public.special_dates FOR INSERT TO authenticated WITH CHECK ((private.is_space_member(space_id) AND (created_by = ( SELECT auth.uid() AS uid))));
CREATE POLICY "members can read special dates" ON public.special_dates FOR SELECT TO authenticated USING (private.is_space_member(space_id));
CREATE POLICY "owners or admins can delete special dates" ON public.special_dates FOR DELETE TO authenticated USING ((private.is_space_member(space_id) AND ((created_by = ( SELECT auth.uid() AS uid)) OR private.is_space_admin(space_id))));
CREATE POLICY "owners or admins can update special dates" ON public.special_dates FOR UPDATE TO authenticated USING ((private.is_space_member(space_id) AND ((created_by = ( SELECT auth.uid() AS uid)) OR private.is_space_admin(space_id)))) WITH CHECK ((private.is_space_member(space_id) AND ((created_by = ( SELECT auth.uid() AS uid)) OR private.is_space_admin(space_id))));
CREATE POLICY "members can create own wishes" ON public.wishes FOR INSERT TO authenticated WITH CHECK ((private.is_space_member(space_id) AND (created_by = ( SELECT auth.uid() AS uid))));
CREATE POLICY "members can read wishes" ON public.wishes FOR SELECT TO authenticated USING (private.is_space_member(space_id));
CREATE POLICY "owners or admins can delete wishes" ON public.wishes FOR DELETE TO authenticated USING ((private.is_space_member(space_id) AND ((created_by = ( SELECT auth.uid() AS uid)) OR private.is_space_admin(space_id))));
CREATE POLICY "owners or admins can update wishes" ON public.wishes FOR UPDATE TO authenticated USING ((private.is_space_member(space_id) AND ((created_by = ( SELECT auth.uid() AS uid)) OR private.is_space_admin(space_id)))) WITH CHECK ((private.is_space_member(space_id) AND ((created_by = ( SELECT auth.uid() AS uid)) OR private.is_space_admin(space_id))));

-- One administrator maximum per space.
CREATE UNIQUE INDEX IF NOT EXISTS space_members_one_admin_per_space ON public.space_members USING btree (space_id) WHERE (role = 'admin');
