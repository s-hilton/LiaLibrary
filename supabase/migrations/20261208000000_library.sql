-- Lia Library: one library (with its design) per account, books, and user-defined tags.
-- Every row belongs to the signed-in user and is locked to them with Row Level Security.

create type public.book_status as enum ('tbr', 'reading', 'read', 'dnf', 'custom');

-- Books --------------------------------------------------------------------

create table public.books (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 300),
  author text not null default '' check (char_length(author) <= 200),
  status public.book_status not null default 'tbr',
  spice smallint check (spice between 0 and 5),
  owned boolean not null default false,
  finished_on date,
  total_pages integer check (total_pages > 0),
  progress_page integer check (progress_page >= 0),
  progress_percent numeric(5, 2) check (progress_percent between 0 and 100),
  progress_updated_at timestamptz,
  cover_url text,
  source_key text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id)
);

create index books_user_status_idx on public.books (user_id, status);
create index books_user_finished_idx on public.books (user_id, finished_on);

-- Library (name, generated username, design) -------------------------------

create table public.libraries (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 60),
  username text not null unique check (username ~ '^[a-z0-9_]{3,40}$'),
  design jsonb not null default '{}'::jsonb,
  custom_shelf_name text check (char_length(trim(custom_shelf_name)) between 1 and 20),
  current_book_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- The podium can only hold one of your own books.
  foreign key (current_book_id, user_id) references public.books (id, user_id)
    on delete set null (current_book_id)
);

-- Tags ---------------------------------------------------------------------

create table public.tags (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 40),
  created_at timestamptz not null default now(),
  unique (id, user_id)
);

create unique index tags_user_name_idx on public.tags (user_id, lower(name));

create table public.book_tags (
  book_id uuid not null,
  tag_id uuid not null,
  user_id uuid not null default auth.uid(),
  primary key (book_id, tag_id),
  foreign key (book_id, user_id) references public.books (id, user_id) on delete cascade,
  foreign key (tag_id, user_id) references public.tags (id, user_id) on delete cascade
);

create index book_tags_tag_idx on public.book_tags (tag_id);
create index book_tags_user_idx on public.book_tags (user_id);

-- updated_at ---------------------------------------------------------------

create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger books_set_updated_at before update on public.books
  for each row execute function public.set_updated_at();
create trigger libraries_set_updated_at before update on public.libraries
  for each row execute function public.set_updated_at();

-- Row Level Security: each user sees and changes only their own rows ---------

alter table public.libraries enable row level security;
alter table public.books enable row level security;
alter table public.tags enable row level security;
alter table public.book_tags enable row level security;

create policy "Own library" on public.libraries for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Own books" on public.books for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Own tags" on public.tags for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Own book tags" on public.book_tags for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Create a library and generate a unique username from its name -------------
-- "The Midnight Stacks!" -> "the_midnight_stacks", or "the_midnight_stacks_4821" if taken.

create function public.create_library(p_name text, p_design jsonb default '{}'::jsonb)
returns public.libraries
language plpgsql security invoker set search_path = '' as $$
declare
  base text;
  candidate text;
  attempts integer := 0;
  created public.libraries;
begin
  if auth.uid() is null then
    raise exception 'You must be signed in to create a library';
  end if;

  base := trim(both '_' from regexp_replace(lower(trim(p_name)), '[^a-z0-9]+', '_', 'g'));
  base := trim(both '_' from left(base, 30));
  if char_length(base) < 3 then
    base := trim(both '_' from 'library_' || base);
  end if;
  candidate := base;

  loop
    begin
      insert into public.libraries (user_id, name, username, design)
      values (auth.uid(), trim(p_name), candidate, coalesce(p_design, '{}'::jsonb))
      returning * into created;
      return created;
    exception when unique_violation then
      if exists (select 1 from public.libraries where user_id = auth.uid()) then
        raise exception 'This account already has a library';
      end if;
      attempts := attempts + 1;
      if attempts > 25 then
        raise exception 'Could not find a free username for "%"', p_name;
      end if;
      candidate := base || '_' || (1000 + floor(random() * 9000))::integer;
    end;
  end loop;
end;
$$;

revoke execute on function public.create_library(text, jsonb) from public, anon;
grant execute on function public.create_library(text, jsonb) to authenticated;
