-- Editing moments (change moment-editing).
-- Members update only the six editable fields of their couple's moments. The couple, author
-- and creation time have no update grant. The moments_before_write trigger (insert or update)
-- already trims and validates, and moments_set_updated_at keeps updated_at.

grant update (title, happened_on, ended_on, place, description, language)
  on public.moments to authenticated;

drop policy if exists moments_update_member on public.moments;
create policy moments_update_member on public.moments
  for update to authenticated
  using (public.is_couple_member(couple_id))
  with check (public.is_couple_member(couple_id));
