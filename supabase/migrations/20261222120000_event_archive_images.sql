-- Add archive photos array to Event for the Event Archive gallery on event detail pages.
begin;

alter table public."Event"
  add column if not exists "archiveImages" text[] not null default '{}';

commit;
