create table "public"."follows" (
    "follower_id" uuid not null,
    "followee_id" uuid not null,
    "created_at" timestamp with time zone not null default now()
);


alter table "public"."follows" enable row level security;

create table "public"."startup_access" (
    "startup_id" uuid not null,
    "user_id" uuid not null,
    "role" text not null
);


alter table "public"."startup_access" enable row level security;

create table "public"."startup_comments" (
    "id" uuid not null default gen_random_uuid(),
    "startup_id" uuid not null,
    "user_id" uuid not null,
    "content" text not null,
    "created_at" timestamp with time zone not null default now()
);


alter table "public"."startup_comments" enable row level security;

create table "public"."startup_engagements" (
    "id" uuid not null default gen_random_uuid(),
    "user_id" uuid not null,
    "startup_id" uuid not null,
    "type" text not null,
    "comment" text,
    "created_at" timestamp with time zone not null default now()
);


alter table "public"."startup_engagements" enable row level security;

create table "public"."startup_ratings" (
    "id" uuid not null default gen_random_uuid(),
    "user_id" uuid not null,
    "startup_id" uuid not null,
    "dimension" text not null,
    "score" integer not null,
    "comment" text,
    "created_at" timestamp with time zone not null default now(),
    "visibility" text not null default 'public'::text,
    "most_recent_from_user" boolean default true
);


alter table "public"."startup_ratings" enable row level security;

create table "public"."startup_updates" (
    "name" text not null,
    "status" text,
    "asks_and_opportunities" text
);


create table "public"."startups" (
    "id" uuid not null default gen_random_uuid(),
    "user_id" uuid not null,
    "name" text not null,
    "description" text,
    "tags" text[],
    "logo_url" text,
    "visibility" text not null default 'invite-only'::text,
    "created_at" timestamp with time zone not null default now(),
    "status" text,
    "asks_and_opportunities" text,
    "website_url" text,
    "updated_at" timestamp with time zone,
    "summary" text,
    "your_involvement" text,
    "status_number" integer generated always as (
CASE
    WHEN (status = 'Active'::text) THEN 1
    WHEN (status = 'Discovery'::text) THEN 2
    WHEN (status = 'Back Burner'::text) THEN 3
    WHEN (status = 'Exited'::text) THEN 4
    WHEN (status = 'Not Pursuing'::text) THEN 5
    WHEN (status = 'Archived'::text) THEN 6
    ELSE 99
END) stored,
    "status_priority_number" integer generated always as (
CASE
    WHEN (status = 'Discoverability'::text) THEN 0
    WHEN (status = 'Active'::text) THEN 1
    WHEN (status = 'Exited'::text) THEN 2
    WHEN (status = 'Not Pursuing'::text) THEN 3
    WHEN (status = 'Back Burner'::text) THEN 4
    WHEN (status = 'Archived'::text) THEN 5
    ELSE 99
END) stored
);


alter table "public"."startups" enable row level security;

create table "public"."users" (
    "id" uuid not null,
    "name" text,
    "profile_pic_url" text,
    "created_at" timestamp with time zone default now()
);


alter table "public"."users" enable row level security;

CREATE UNIQUE INDEX follows_pkey ON public.follows USING btree (follower_id, followee_id);

CREATE UNIQUE INDEX startup_access_pkey ON public.startup_access USING btree (startup_id, user_id);

CREATE UNIQUE INDEX startup_comments_pkey ON public.startup_comments USING btree (id);

CREATE UNIQUE INDEX startup_engagements_pkey ON public.startup_engagements USING btree (id);

CREATE UNIQUE INDEX startup_ratings_pkey ON public.startup_ratings USING btree (id);

CREATE UNIQUE INDEX startup_updates_pkey ON public.startup_updates USING btree (name);

CREATE UNIQUE INDEX startups_pkey ON public.startups USING btree (id);

CREATE UNIQUE INDEX unique_latest_rating_per_user_dimension ON public.startup_ratings USING btree (user_id, startup_id, dimension) WHERE (most_recent_from_user = true);

CREATE UNIQUE INDEX users_pkey ON public.users USING btree (id);

alter table "public"."follows" add constraint "follows_pkey" PRIMARY KEY using index "follows_pkey";

alter table "public"."startup_access" add constraint "startup_access_pkey" PRIMARY KEY using index "startup_access_pkey";

alter table "public"."startup_comments" add constraint "startup_comments_pkey" PRIMARY KEY using index "startup_comments_pkey";

alter table "public"."startup_engagements" add constraint "startup_engagements_pkey" PRIMARY KEY using index "startup_engagements_pkey";

alter table "public"."startup_ratings" add constraint "startup_ratings_pkey" PRIMARY KEY using index "startup_ratings_pkey";

alter table "public"."startup_updates" add constraint "startup_updates_pkey" PRIMARY KEY using index "startup_updates_pkey";

alter table "public"."startups" add constraint "startups_pkey" PRIMARY KEY using index "startups_pkey";

alter table "public"."users" add constraint "users_pkey" PRIMARY KEY using index "users_pkey";

alter table "public"."follows" add constraint "follows_followee_id_fkey" FOREIGN KEY (followee_id) REFERENCES auth.users(id) not valid;

alter table "public"."follows" validate constraint "follows_followee_id_fkey";

alter table "public"."follows" add constraint "follows_follower_id_fkey" FOREIGN KEY (follower_id) REFERENCES auth.users(id) not valid;

alter table "public"."follows" validate constraint "follows_follower_id_fkey";

alter table "public"."startup_access" add constraint "startup_access_role_check" CHECK ((role = ANY (ARRAY['viewer'::text, 'commenter'::text, 'editor'::text]))) not valid;

alter table "public"."startup_access" validate constraint "startup_access_role_check";

alter table "public"."startup_access" add constraint "startup_access_startup_id_fkey" FOREIGN KEY (startup_id) REFERENCES startups(id) ON DELETE CASCADE not valid;

alter table "public"."startup_access" validate constraint "startup_access_startup_id_fkey";

alter table "public"."startup_access" add constraint "startup_access_user_id_fkey" FOREIGN KEY (user_id) REFERENCES auth.users(id) not valid;

alter table "public"."startup_access" validate constraint "startup_access_user_id_fkey";

alter table "public"."startup_comments" add constraint "startup_comments_startup_id_fkey" FOREIGN KEY (startup_id) REFERENCES startups(id) ON DELETE CASCADE not valid;

alter table "public"."startup_comments" validate constraint "startup_comments_startup_id_fkey";

alter table "public"."startup_engagements" add constraint "startup_engagements_startup_id_fkey" FOREIGN KEY (startup_id) REFERENCES startups(id) ON DELETE CASCADE not valid;

alter table "public"."startup_engagements" validate constraint "startup_engagements_startup_id_fkey";

alter table "public"."startup_engagements" add constraint "startup_engagements_user_id_fkey" FOREIGN KEY (user_id) REFERENCES auth.users(id) not valid;

alter table "public"."startup_engagements" validate constraint "startup_engagements_user_id_fkey";

alter table "public"."startup_ratings" add constraint "startup_ratings_score_check" CHECK (((score >= 1) AND (score <= 5))) not valid;

alter table "public"."startup_ratings" validate constraint "startup_ratings_score_check";

alter table "public"."startup_ratings" add constraint "startup_ratings_startup_id_fkey" FOREIGN KEY (startup_id) REFERENCES startups(id) ON DELETE CASCADE not valid;

alter table "public"."startup_ratings" validate constraint "startup_ratings_startup_id_fkey";

alter table "public"."startup_ratings" add constraint "startup_ratings_user_id_fkey" FOREIGN KEY (user_id) REFERENCES auth.users(id) not valid;

alter table "public"."startup_ratings" validate constraint "startup_ratings_user_id_fkey";

alter table "public"."startup_ratings" add constraint "valid_rating_visibility" CHECK ((visibility = ANY (ARRAY['public'::text, 'private'::text, 'inner-circle'::text]))) not valid;

alter table "public"."startup_ratings" validate constraint "valid_rating_visibility";

alter table "public"."startups" add constraint "startups_user_id_fkey" FOREIGN KEY (user_id) REFERENCES auth.users(id) not valid;

alter table "public"."startups" validate constraint "startups_user_id_fkey";

alter table "public"."users" add constraint "users_auth_fk" FOREIGN KEY (id) REFERENCES auth.users(id) not valid;

alter table "public"."users" validate constraint "users_auth_fk";

alter table "public"."users" add constraint "users_id_fkey" FOREIGN KEY (id) REFERENCES auth.users(id) not valid;

alter table "public"."users" validate constraint "users_id_fkey";

grant delete on table "public"."follows" to "anon";

grant insert on table "public"."follows" to "anon";

grant references on table "public"."follows" to "anon";

grant select on table "public"."follows" to "anon";

grant trigger on table "public"."follows" to "anon";

grant truncate on table "public"."follows" to "anon";

grant update on table "public"."follows" to "anon";

grant delete on table "public"."follows" to "authenticated";

grant insert on table "public"."follows" to "authenticated";

grant references on table "public"."follows" to "authenticated";

grant select on table "public"."follows" to "authenticated";

grant trigger on table "public"."follows" to "authenticated";

grant truncate on table "public"."follows" to "authenticated";

grant update on table "public"."follows" to "authenticated";

grant delete on table "public"."follows" to "service_role";

grant insert on table "public"."follows" to "service_role";

grant references on table "public"."follows" to "service_role";

grant select on table "public"."follows" to "service_role";

grant trigger on table "public"."follows" to "service_role";

grant truncate on table "public"."follows" to "service_role";

grant update on table "public"."follows" to "service_role";

grant delete on table "public"."startup_access" to "anon";

grant insert on table "public"."startup_access" to "anon";

grant references on table "public"."startup_access" to "anon";

grant select on table "public"."startup_access" to "anon";

grant trigger on table "public"."startup_access" to "anon";

grant truncate on table "public"."startup_access" to "anon";

grant update on table "public"."startup_access" to "anon";

grant delete on table "public"."startup_access" to "authenticated";

grant insert on table "public"."startup_access" to "authenticated";

grant references on table "public"."startup_access" to "authenticated";

grant select on table "public"."startup_access" to "authenticated";

grant trigger on table "public"."startup_access" to "authenticated";

grant truncate on table "public"."startup_access" to "authenticated";

grant update on table "public"."startup_access" to "authenticated";

grant delete on table "public"."startup_access" to "service_role";

grant insert on table "public"."startup_access" to "service_role";

grant references on table "public"."startup_access" to "service_role";

grant select on table "public"."startup_access" to "service_role";

grant trigger on table "public"."startup_access" to "service_role";

grant truncate on table "public"."startup_access" to "service_role";

grant update on table "public"."startup_access" to "service_role";

grant delete on table "public"."startup_comments" to "anon";

grant insert on table "public"."startup_comments" to "anon";

grant references on table "public"."startup_comments" to "anon";

grant select on table "public"."startup_comments" to "anon";

grant trigger on table "public"."startup_comments" to "anon";

grant truncate on table "public"."startup_comments" to "anon";

grant update on table "public"."startup_comments" to "anon";

grant delete on table "public"."startup_comments" to "authenticated";

grant insert on table "public"."startup_comments" to "authenticated";

grant references on table "public"."startup_comments" to "authenticated";

grant select on table "public"."startup_comments" to "authenticated";

grant trigger on table "public"."startup_comments" to "authenticated";

grant truncate on table "public"."startup_comments" to "authenticated";

grant update on table "public"."startup_comments" to "authenticated";

grant delete on table "public"."startup_comments" to "service_role";

grant insert on table "public"."startup_comments" to "service_role";

grant references on table "public"."startup_comments" to "service_role";

grant select on table "public"."startup_comments" to "service_role";

grant trigger on table "public"."startup_comments" to "service_role";

grant truncate on table "public"."startup_comments" to "service_role";

grant update on table "public"."startup_comments" to "service_role";

grant delete on table "public"."startup_engagements" to "anon";

grant insert on table "public"."startup_engagements" to "anon";

grant references on table "public"."startup_engagements" to "anon";

grant select on table "public"."startup_engagements" to "anon";

grant trigger on table "public"."startup_engagements" to "anon";

grant truncate on table "public"."startup_engagements" to "anon";

grant update on table "public"."startup_engagements" to "anon";

grant delete on table "public"."startup_engagements" to "authenticated";

grant insert on table "public"."startup_engagements" to "authenticated";

grant references on table "public"."startup_engagements" to "authenticated";

grant select on table "public"."startup_engagements" to "authenticated";

grant trigger on table "public"."startup_engagements" to "authenticated";

grant truncate on table "public"."startup_engagements" to "authenticated";

grant update on table "public"."startup_engagements" to "authenticated";

grant delete on table "public"."startup_engagements" to "service_role";

grant insert on table "public"."startup_engagements" to "service_role";

grant references on table "public"."startup_engagements" to "service_role";

grant select on table "public"."startup_engagements" to "service_role";

grant trigger on table "public"."startup_engagements" to "service_role";

grant truncate on table "public"."startup_engagements" to "service_role";

grant update on table "public"."startup_engagements" to "service_role";

grant delete on table "public"."startup_ratings" to "anon";

grant insert on table "public"."startup_ratings" to "anon";

grant references on table "public"."startup_ratings" to "anon";

grant select on table "public"."startup_ratings" to "anon";

grant trigger on table "public"."startup_ratings" to "anon";

grant truncate on table "public"."startup_ratings" to "anon";

grant update on table "public"."startup_ratings" to "anon";

grant delete on table "public"."startup_ratings" to "authenticated";

grant insert on table "public"."startup_ratings" to "authenticated";

grant references on table "public"."startup_ratings" to "authenticated";

grant select on table "public"."startup_ratings" to "authenticated";

grant trigger on table "public"."startup_ratings" to "authenticated";

grant truncate on table "public"."startup_ratings" to "authenticated";

grant update on table "public"."startup_ratings" to "authenticated";

grant delete on table "public"."startup_ratings" to "service_role";

grant insert on table "public"."startup_ratings" to "service_role";

grant references on table "public"."startup_ratings" to "service_role";

grant select on table "public"."startup_ratings" to "service_role";

grant trigger on table "public"."startup_ratings" to "service_role";

grant truncate on table "public"."startup_ratings" to "service_role";

grant update on table "public"."startup_ratings" to "service_role";

grant delete on table "public"."startup_updates" to "anon";

grant insert on table "public"."startup_updates" to "anon";

grant references on table "public"."startup_updates" to "anon";

grant select on table "public"."startup_updates" to "anon";

grant trigger on table "public"."startup_updates" to "anon";

grant truncate on table "public"."startup_updates" to "anon";

grant update on table "public"."startup_updates" to "anon";

grant delete on table "public"."startup_updates" to "authenticated";

grant insert on table "public"."startup_updates" to "authenticated";

grant references on table "public"."startup_updates" to "authenticated";

grant select on table "public"."startup_updates" to "authenticated";

grant trigger on table "public"."startup_updates" to "authenticated";

grant truncate on table "public"."startup_updates" to "authenticated";

grant update on table "public"."startup_updates" to "authenticated";

grant delete on table "public"."startup_updates" to "service_role";

grant insert on table "public"."startup_updates" to "service_role";

grant references on table "public"."startup_updates" to "service_role";

grant select on table "public"."startup_updates" to "service_role";

grant trigger on table "public"."startup_updates" to "service_role";

grant truncate on table "public"."startup_updates" to "service_role";

grant update on table "public"."startup_updates" to "service_role";

grant delete on table "public"."startups" to "anon";

grant insert on table "public"."startups" to "anon";

grant references on table "public"."startups" to "anon";

grant select on table "public"."startups" to "anon";

grant trigger on table "public"."startups" to "anon";

grant truncate on table "public"."startups" to "anon";

grant update on table "public"."startups" to "anon";

grant delete on table "public"."startups" to "authenticated";

grant insert on table "public"."startups" to "authenticated";

grant references on table "public"."startups" to "authenticated";

grant select on table "public"."startups" to "authenticated";

grant trigger on table "public"."startups" to "authenticated";

grant truncate on table "public"."startups" to "authenticated";

grant update on table "public"."startups" to "authenticated";

grant delete on table "public"."startups" to "service_role";

grant insert on table "public"."startups" to "service_role";

grant references on table "public"."startups" to "service_role";

grant select on table "public"."startups" to "service_role";

grant trigger on table "public"."startups" to "service_role";

grant truncate on table "public"."startups" to "service_role";

grant update on table "public"."startups" to "service_role";

grant delete on table "public"."users" to "anon";

grant insert on table "public"."users" to "anon";

grant references on table "public"."users" to "anon";

grant select on table "public"."users" to "anon";

grant trigger on table "public"."users" to "anon";

grant truncate on table "public"."users" to "anon";

grant update on table "public"."users" to "anon";

grant delete on table "public"."users" to "authenticated";

grant insert on table "public"."users" to "authenticated";

grant references on table "public"."users" to "authenticated";

grant select on table "public"."users" to "authenticated";

grant trigger on table "public"."users" to "authenticated";

grant truncate on table "public"."users" to "authenticated";

grant update on table "public"."users" to "authenticated";

grant delete on table "public"."users" to "service_role";

grant insert on table "public"."users" to "service_role";

grant references on table "public"."users" to "service_role";

grant select on table "public"."users" to "service_role";

grant trigger on table "public"."users" to "service_role";

grant truncate on table "public"."users" to "service_role";

grant update on table "public"."users" to "service_role";

create policy "follows_user"
on "public"."follows"
as permissive
for all
to public
using ((follower_id = auth.uid()));


create policy "access_select"
on "public"."startup_access"
as permissive
for select
to public
using (true);


create policy "delete_own_comment"
on "public"."startup_comments"
as permissive
for delete
to public
using ((user_id = auth.uid()));


create policy "insert_own_comment"
on "public"."startup_comments"
as permissive
for insert
to public
with check ((user_id = auth.uid()));


create policy "select_public_comments"
on "public"."startup_comments"
as permissive
for select
to public
using ((EXISTS ( SELECT 1
   FROM startups
  WHERE ((startups.id = startup_comments.startup_id) AND (startups.visibility = 'public'::text)))));


create policy "update_own_comment"
on "public"."startup_comments"
as permissive
for update
to public
using ((user_id = auth.uid()));


create policy "engagements_user"
on "public"."startup_engagements"
as permissive
for all
to public
using ((user_id = auth.uid()));


create policy "ratings_insert"
on "public"."startup_ratings"
as permissive
for insert
to public
with check ((user_id = auth.uid()));


create policy "ratings_update"
on "public"."startup_ratings"
as permissive
for update
to public
using ((user_id = auth.uid()));


create policy "ratings_user"
on "public"."startup_ratings"
as permissive
for select
to public
using (((visibility = 'public'::text) OR (user_id = auth.uid()) OR ((visibility = 'inner-circle'::text) AND (EXISTS ( SELECT 1
   FROM startup_access sa
  WHERE ((sa.startup_id = startup_ratings.startup_id) AND (sa.user_id = auth.uid())))))));


create policy "Public or Owned Startups"
on "public"."startups"
as permissive
for select
to public
using (((visibility = 'public'::text) OR (user_id = auth.uid()) OR (EXISTS ( SELECT 1
   FROM startup_access sa
  WHERE ((sa.startup_id = startups.id) AND (sa.user_id = auth.uid()))))));


create policy "startups_delete"
on "public"."startups"
as permissive
for delete
to public
using ((user_id = auth.uid()));


create policy "startups_insert"
on "public"."startups"
as permissive
for insert
to public
with check ((user_id = auth.uid()));


create policy "startups_update"
on "public"."startups"
as permissive
for update
to public
using ((user_id = auth.uid()));


create policy "Users can insert their own profile"
on "public"."users"
as permissive
for insert
to public
with check ((id = auth.uid()));


create policy "Users can update their own profile"
on "public"."users"
as permissive
for update
to public
using ((id = auth.uid()));


create policy "Users can view their own profile"
on "public"."users"
as permissive
for select
to public
using ((id = auth.uid()));



