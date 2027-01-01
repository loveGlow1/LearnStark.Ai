-- WhatsApp assistant: every incoming message (de-duplicated by Meta's message id) and which ones asked for a person.
create table if not exists public.academy_wa_messages (
  id uuid primary key default gen_random_uuid(),
  wa_message_id text not null unique,
  phone text not null,
  body text not null default '',
  needs_human boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.academy_wa_messages enable row level security;
-- only the server (service role) and admins read it; nobody else can see phone numbers
create policy "admins read whatsapp messages" on public.academy_wa_messages for select to authenticated using ((select public.academy_is_admin()));
create index if not exists academy_wa_human_idx on public.academy_wa_messages (needs_human, created_at desc);
