-- SportApp — schéma initial (V1)
-- À exécuter dans le SQL Editor du projet Supabase (une seule fois).
-- auth.users est géré par Supabase Auth, pas besoin de table "users" séparée.

-- ============================================================
-- 1. sports — catalogue d'activités (seedées + perso par utilisateur)
-- ============================================================
create table if not exists sports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade, -- null = sport globale, visible par tous
  name text not null,
  created_at timestamptz not null default now()
);

alter table sports enable row level security;

create policy "select sports" on sports
  for select using (user_id is null or user_id = auth.uid());

create policy "insert own sports" on sports
  for insert with check (user_id = auth.uid());

create policy "update own sports" on sports
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "delete own sports" on sports
  for delete using (user_id = auth.uid());

-- ============================================================
-- 2. workout_templates — une séance configurée par l'utilisateur
-- ============================================================
create table if not exists workout_templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  sport_id uuid references sports(id) on delete set null,
  name text not null,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table workout_templates enable row level security;

create policy "select own templates" on workout_templates
  for select using (user_id = auth.uid());
create policy "insert own templates" on workout_templates
  for insert with check (user_id = auth.uid());
create policy "update own templates" on workout_templates
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "delete own templates" on workout_templates
  for delete using (user_id = auth.uid());

create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger workout_templates_set_updated_at
  before update on workout_templates
  for each row execute function set_updated_at();

-- ============================================================
-- 3. template_blocks — blocs ordonnés d'un template
-- ============================================================
create table if not exists template_blocks (
  id uuid primary key default gen_random_uuid(),
  template_id uuid not null references workout_templates(id) on delete cascade,
  position integer not null,
  exercise_name text not null,
  rounds integer not null check (rounds > 0),
  work_seconds integer not null check (work_seconds > 0),
  rest_between_rounds_seconds integer not null check (rest_between_rounds_seconds >= 0),
  rest_after_block_seconds integer not null check (rest_after_block_seconds >= 0),
  created_at timestamptz not null default now(),
  unique (template_id, position)
);

alter table template_blocks enable row level security;

create policy "select own blocks" on template_blocks
  for select using (
    exists (select 1 from workout_templates t
            where t.id = template_blocks.template_id and t.user_id = auth.uid())
  );
create policy "insert own blocks" on template_blocks
  for insert with check (
    exists (select 1 from workout_templates t
            where t.id = template_blocks.template_id and t.user_id = auth.uid())
  );
create policy "update own blocks" on template_blocks
  for update using (
    exists (select 1 from workout_templates t
            where t.id = template_blocks.template_id and t.user_id = auth.uid())
  ) with check (
    exists (select 1 from workout_templates t
            where t.id = template_blocks.template_id and t.user_id = auth.uid())
  );
create policy "delete own blocks" on template_blocks
  for delete using (
    exists (select 1 from workout_templates t
            where t.id = template_blocks.template_id and t.user_id = auth.uid())
  );

create index if not exists template_blocks_template_id_position_idx
  on template_blocks (template_id, position);

-- ============================================================
-- 4. workout_sessions — historique, une ligne par exécution
-- ============================================================
create table if not exists workout_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  template_id uuid references workout_templates(id) on delete set null,
  template_name_snapshot text not null,
  sport_id uuid references sports(id) on delete set null,
  started_at timestamptz not null,
  ended_at timestamptz,
  status text not null check (status in ('in_progress', 'completed', 'abandoned')),
  planned_duration_seconds integer,
  total_duration_seconds integer,
  created_at timestamptz not null default now()
);

alter table workout_sessions enable row level security;

create policy "select own sessions" on workout_sessions
  for select using (user_id = auth.uid());
create policy "insert own sessions" on workout_sessions
  for insert with check (user_id = auth.uid());
create policy "update own sessions" on workout_sessions
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "delete own sessions" on workout_sessions
  for delete using (user_id = auth.uid());

create index if not exists workout_sessions_user_started_idx
  on workout_sessions (user_id, started_at desc);

-- ============================================================
-- 5. session_block_results — détail par bloc pour une session (snapshot)
-- ============================================================
create table if not exists session_block_results (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references workout_sessions(id) on delete cascade,
  position integer not null,
  exercise_name text not null,
  rounds_planned integer not null,
  rounds_completed integer not null default 0,
  work_seconds integer not null,
  rest_between_rounds_seconds integer not null,
  rest_after_block_seconds integer not null,
  completed boolean not null default false,
  created_at timestamptz not null default now()
);

alter table session_block_results enable row level security;

create policy "select own session blocks" on session_block_results
  for select using (
    exists (select 1 from workout_sessions s
            where s.id = session_block_results.session_id and s.user_id = auth.uid())
  );
create policy "insert own session blocks" on session_block_results
  for insert with check (
    exists (select 1 from workout_sessions s
            where s.id = session_block_results.session_id and s.user_id = auth.uid())
  );
create policy "update own session blocks" on session_block_results
  for update using (
    exists (select 1 from workout_sessions s
            where s.id = session_block_results.session_id and s.user_id = auth.uid())
  ) with check (
    exists (select 1 from workout_sessions s
            where s.id = session_block_results.session_id and s.user_id = auth.uid())
  );
create policy "delete own session blocks" on session_block_results
  for delete using (
    exists (select 1 from workout_sessions s
            where s.id = session_block_results.session_id and s.user_id = auth.uid())
  );

create index if not exists session_block_results_session_id_position_idx
  on session_block_results (session_id, position);

-- ============================================================
-- 6. Seed des sports globaux
-- ============================================================
insert into sports (user_id, name)
select null, name from (values
  ('Corde à sauter'),
  ('Course à pied'),
  ('Boxe'),
  ('HIIT'),
  ('Vélo'),
  ('Renforcement musculaire'),
  ('Callisthénie'),
  ('Autre')
) as seed(name)
where not exists (
  select 1 from sports s where s.user_id is null and s.name = seed.name
);

-- ============================================================
-- 7. Migration 2026-08-07 — bibliothèque d'exercices Callisthénie
-- ============================================================
-- Référence optionnelle vers un mouvement de src/lib/exercises/exerciseLibrary.ts
-- (gif de démonstration affiché pendant l'édition et l'exécution). Null pour
-- tout bloc en exercice libre (comportement inchangé).
alter table template_blocks add column if not exists exercise_slug text;

-- ============================================================
-- 8. Migration 2026-08-16 — mode "Temps" vs "Répétitions"
-- ============================================================
-- work_seconds reste la source de vérité en mode "duration" ; en mode "reps"
-- il garde une valeur factice (>0 pour satisfaire l'ancienne contrainte) et
-- work_reps devient la vraie donnée. Snapshotté aussi sur session_block_results
-- pour que l'historique reste correct.
alter table template_blocks add column if not exists work_mode text not null default 'duration'
  check (work_mode in ('duration', 'reps'));
alter table template_blocks add column if not exists work_reps integer;

alter table session_block_results add column if not exists work_mode text not null default 'duration'
  check (work_mode in ('duration', 'reps'));
alter table session_block_results add column if not exists work_reps integer;

-- ============================================================
-- 9. Migration 2026-08-17 — run_sessions (course à pied géolocalisée)
-- ============================================================
-- Table dédiée, indépendante du système blocs/rounds/minuteur existant :
-- une sortie course à pied se suit en continu (tracé GPS), pas par intervalles.
-- route est le tracé complet en JSONB : [{ lat, lng, alt, t }], un point
-- toutes les ~3-5s ou 5m parcourus. elevation_gain_meters est null quand
-- l'altitude GPS du téléphone n'était pas exploitable (fréquent sur iOS Safari).
create table if not exists run_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  sport_id uuid references sports(id) on delete set null,
  started_at timestamptz not null,
  ended_at timestamptz,
  status text not null check (status in ('in_progress', 'completed', 'abandoned')),
  distance_meters integer not null default 0,
  duration_seconds integer not null default 0,
  elevation_gain_meters integer,
  route jsonb not null default '[]',
  created_at timestamptz not null default now()
);

alter table run_sessions enable row level security;

create policy "select own runs" on run_sessions
  for select using (user_id = auth.uid());
create policy "insert own runs" on run_sessions
  for insert with check (user_id = auth.uid());
create policy "update own runs" on run_sessions
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "delete own runs" on run_sessions
  for delete using (user_id = auth.uid());

create index if not exists run_sessions_user_started_idx
  on run_sessions (user_id, started_at desc);

-- ============================================================
-- 10. Migration 2026-08-17 (suite) — user_onboarding (verrou anti-doublon)
-- ============================================================
-- Marqueur "les séances d'exemple ont déjà été créées pour cet utilisateur".
-- La contrainte de clé primaire rend l'opération atomique : si deux requêtes
-- dashboard concurrentes (ex: router.push + router.refresh() au signup)
-- tentent toutes les deux d'insérer, une seule réussit — l'autre échoue sur
-- la PK et sait qu'elle ne doit pas (re)créer les séances de démonstration.
create table if not exists user_onboarding (
  user_id uuid primary key references auth.users(id) on delete cascade,
  seeded_at timestamptz not null default now()
);

alter table user_onboarding enable row level security;

create policy "select own onboarding" on user_onboarding
  for select using (user_id = auth.uid());
create policy "insert own onboarding" on user_onboarding
  for insert with check (user_id = auth.uid());

-- ============================================================
-- 11. Migration 2026-08-17 (suite 2) — user_equipment_settings (matériel possédé)
-- ============================================================
-- Une ligne par utilisateur, owned_equipment est un sous-ensemble du type
-- Equipment de src/lib/exercises/exerciseLibrary.ts (ex: 'dumbbell',
-- 'barbell'...). Filtre la bibliothèque d'exercices dans
-- ExercisePickerModal.tsx : seuls les mouvements au poids du corps + ceux du
-- matériel possédé sont proposés.
create table if not exists user_equipment_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  owned_equipment text[] not null default '{}',
  updated_at timestamptz not null default now()
);

alter table user_equipment_settings enable row level security;

create policy "select own equipment" on user_equipment_settings
  for select using (user_id = auth.uid());
create policy "insert own equipment" on user_equipment_settings
  for insert with check (user_id = auth.uid());
create policy "update own equipment" on user_equipment_settings
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
