-- Base des demandes de diagnostic (formulaire du site).
-- Les visiteurs peuvent seulement AJOUTER une demande et déposer des fichiers ; personne ne peut les lire sans être connecté au tableau Supabase.

create table if not exists public.diagnostics (
  id uuid primary key,
  created_at timestamptz not null default now(),
  entreprise text not null check (char_length(entreprise) between 1 and 200),
  metier text check (char_length(metier) <= 100),
  ville text check (char_length(ville) <= 200),
  nom text not null check (char_length(nom) between 1 and 200),
  telephone text not null check (char_length(telephone) between 4 and 40),
  email text not null check (char_length(email) between 3 and 200),
  techniciens int check (techniciens between 0 and 500),
  bureau int check (bureau between 0 and 500),
  volume text check (char_length(volume) <= 50),
  outils text[] default '{}',
  probleme text check (char_length(probleme) <= 4000),
  modules text[] default '{}',
  fichiers text[] default '{}',
  statut text not null default 'nouveau'
);

alter table public.diagnostics enable row level security;

drop policy if exists "visiteurs peuvent envoyer" on public.diagnostics;
create policy "visiteurs peuvent envoyer" on public.diagnostics
  for insert to anon with check (statut = 'nouveau' and cardinality(fichiers) <= 10);

-- Fichiers (photos des outils actuels), dossier privé
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('diagnostics', 'diagnostics', false, 10485760, array['image/png','image/jpeg','image/webp','image/heic','image/heif','image/gif','application/pdf'])
on conflict (id) do nothing;

drop policy if exists "visiteurs peuvent deposer" on storage.objects;
create policy "visiteurs peuvent deposer" on storage.objects
  for insert to anon with check (bucket_id = 'diagnostics');
