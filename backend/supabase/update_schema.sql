-- Додаємо нові поля до profiles
alter table public.profiles
add column if not exists phone text,
add column if not exists email text,
add column if not exists birth_date date;

-- Створюємо таблицю compatibility_settings, якщо її немає
create table if not exists public.compatibility_settings (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  schedule int default 50 check (schedule between 1 and 100),
  cleanliness int default 50 check (cleanliness between 1 and 100),
  noise int default 50 check (noise between 1 and 100),
  social int default 50 check (social between 1 and 100)
);

alter table public.compatibility_settings enable row level security;

drop policy if exists "Users can view own compatibility settings" on public.compatibility_settings;
drop policy if exists "Users can manage own compatibility settings" on public.compatibility_settings;

create policy "Users can view own compatibility settings"
on public.compatibility_settings
for select
to authenticated
using (auth.uid() = profile_id);

create policy "Users can manage own compatibility settings"
on public.compatibility_settings
for all
to authenticated
using (auth.uid() = profile_id)
with check (auth.uid() = profile_id);