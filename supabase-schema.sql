-- Execute este SQL no SQL Editor do Supabase.
-- Cria tabela, buckets e políticas básicas para envio anônimo em análise.

create extension if not exists pgcrypto;

create table if not exists public.photos (
  id uuid primary key default gen_random_uuid(),
  storage_path text not null,
  challenge_number integer not null check (challenge_number between 1 and 13),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);

alter table public.photos enable row level security;

-- Participantes podem enviar registros pendentes sem fornecer identificação.
create policy "anonymous can submit pending photo metadata"
on public.photos for insert to anon
with check (status = 'pending' and challenge_number between 1 and 13);

-- Galeria pública lê apenas fotos aprovadas.
create policy "public can view approved photos"
on public.photos for select to anon, authenticated
using (status = 'approved');

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('pending-photos','pending-photos',false,10485760,array['image/jpeg','image/png','image/webp']),
  ('approved-photos','approved-photos',true,10485760,array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

-- Upload anônimo somente no bucket privado de pendências.
create policy "anonymous upload to pending bucket"
on storage.objects for insert to anon
with check (bucket_id = 'pending-photos');

-- Observação: a administração/aprovação deve ser ativada com autenticação e política
-- restrita a usuários administradores. Não torne UPDATE/DELETE público.
