-- gender-color-theme: optional profile gender, used only to pick the app colors.
-- Idempotent: safe to run more than once.

alter table public.profiles add column if not exists gender text;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'profiles_gender_check' and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_gender_check check (gender in ('male', 'female', 'other'));
  end if;
end;
$$;

comment on column public.profiles.gender is
  'Optional: male, female or other; null when not chosen. Only selects the app color palette.';

-- Existing RLS (owner update, owner and partner read) already covers the column.
grant update (gender) on public.profiles to authenticated;
