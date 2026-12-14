-- The gallery is ordered by the date of each photo's moment or milestone (the start date
-- of a moment that lasted several days), newest first; inside a date, by when the photo
-- was taken, else when it was added. The upload day is used only when a photo has no
-- entry date. Read as the caller, so RLS applies. Idempotent: safe to run twice.

drop function if exists public.gallery_page(uuid, timestamptz, uuid, int);

-- The old order's index does not match the new one.
drop index if exists public.media_couple_gallery;

create or replace function public.gallery_page(
  target_couple uuid,
  before_on date default null,
  before_at timestamptz default null,
  before_id uuid default null,
  page_size int default 60
)
returns table (
  id uuid,
  moment_id uuid,
  milestone_id uuid,
  storage_key text,
  thumb_key text,
  storage_provider text,
  available boolean,
  width int,
  height int,
  taken_at timestamptz,
  uploaded_by uuid,
  created_at timestamptz,
  sort_on date,
  sort_at timestamptz,
  entry_title text,
  milestone_kind text,
  entry_happened_on date,
  entry_ended_on date
)
language sql
stable
security invoker
set search_path = ''
as $$
  select p.id, p.moment_id, p.milestone_id, p.storage_key, p.thumb_key, p.storage_provider,
    p.available, p.width, p.height, p.taken_at, p.uploaded_by, p.created_at,
    p.sort_on, p.sort_at, p.entry_title, p.milestone_kind, p.entry_happened_on,
    p.entry_ended_on
  from (
    select m.id, m.moment_id, m.milestone_id, m.storage_key, m.thumb_key, m.storage_provider,
      m.storage_provider <> 'gdrive' or coalesce(d.status = 'connected', false) as available,
      m.width, m.height, m.taken_at, m.uploaded_by, m.created_at,
      coalesce(mo.happened_on, mi.happened_on, m.created_at::date) as sort_on,
      coalesce(m.taken_at, m.created_at) as sort_at,
      coalesce(mo.title, mi.title) as entry_title,
      mi.kind as milestone_kind,
      coalesce(mo.happened_on, mi.happened_on) as entry_happened_on,
      mo.ended_on as entry_ended_on
    from public.media m
    left join public.moments mo on mo.id = m.moment_id
    left join public.milestones mi on mi.id = m.milestone_id
    left join public.drive_connections d on d.id = m.drive_connection_id
    where m.couple_id = target_couple
      and m.status = 'ready'
  ) p
  where before_on is null
     or (p.sort_on, p.sort_at, p.id) < (before_on, before_at, before_id)
  order by p.sort_on desc, p.sort_at desc, p.id desc
  limit least(greatest(coalesce(page_size, 60), 1), 100);
$$;

revoke execute on function public.gallery_page(uuid, date, timestamptz, uuid, int) from public, anon;
grant execute on function public.gallery_page(uuid, date, timestamptz, uuid, int) to authenticated;
