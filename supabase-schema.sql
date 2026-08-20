-- ============================================================================
-- CRM Estudio de Interiores — esquema para Supabase
-- ============================================================================
-- Cómo usarlo:
-- 1. Entra a tu proyecto en https://supabase.com
-- 2. Ve a "SQL Editor" (en el menú lateral) → "New query"
-- 3. Pega todo este archivo y dale a "Run"
-- ============================================================================

create table if not exists clients (
  id text primary key,
  name text not null,
  email text,
  phone text,
  address text,
  status text not null default 'Prospecto',
  source text,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists projects (
  id text primary key,
  code text not null,
  title text not null,
  client_id text references clients(id) on delete set null,
  type text not null default 'Residencial',
  phase text not null default 'Consulta',
  priority text not null default 'Media',
  budget numeric not null default 0,
  spent numeric not null default 0,
  start_date date,
  end_date date,
  address text,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists quote_items (
  id text primary key,
  project_id text not null references projects(id) on delete cascade,
  category text not null,
  description text not null,
  quantity numeric not null default 0,
  unit text,
  unit_cost numeric not null default 0,
  date date,
  provider text,
  notes text,
  created_at timestamptz not null default now()
);

-- ── Seguridad a nivel de fila (RLS) ────────────────────────────────────────
-- Se habilita RLS y se crean políticas abiertas: cualquiera que tenga la URL
-- y la "anon key" de tu proyecto (las que usa tu app) puede leer y escribir.
-- Esto es razonable para un CRM interno de un equipo pequeño donde todos son
-- de confianza. Si más adelante quieres pedir inicio de sesión antes de
-- entrar al CRM, se puede agregar — solo pídemelo.

alter table clients enable row level security;
alter table projects enable row level security;
alter table quote_items enable row level security;

create policy "public read clients" on clients for select using (true);
create policy "public insert clients" on clients for insert with check (true);
create policy "public update clients" on clients for update using (true);
create policy "public delete clients" on clients for delete using (true);

create policy "public read projects" on projects for select using (true);
create policy "public insert projects" on projects for insert with check (true);
create policy "public update projects" on projects for update using (true);
create policy "public delete projects" on projects for delete using (true);

create policy "public read quote_items" on quote_items for select using (true);
create policy "public insert quote_items" on quote_items for insert with check (true);
create policy "public update quote_items" on quote_items for update using (true);
create policy "public delete quote_items" on quote_items for delete using (true);

-- ── Tiempo real ─────────────────────────────────────────────────────────
-- Permite que todos los usuarios vean los cambios de los demás al instante,
-- sin recargar la página.

alter publication supabase_realtime add table clients;
alter publication supabase_realtime add table projects;
alter publication supabase_realtime add table quote_items;

-- ============================================================================
-- Datos de ejemplo (OPCIONAL)
-- Quita las marcas /* y */ de abajo si quieres partir con datos de muestra.
-- Si prefieres empezar con el CRM vacío, deja este bloque comentado tal cual.
-- ============================================================================

/*
insert into clients (id, name, email, phone, address, status, source, notes) values
  ('c1','María Fernanda Solís','mfsolis@gmail.com','+51 987 654 321','Calle Los Alisos 240, San Isidro','Activo','Referido','Prefiere paletas cálidas y materiales naturales.'),
  ('c2','Carlos Mendoza','c.mendoza@outlook.com','+51 998 112 004','Av. Primavera 1180, Surco','Activo','Instagram','Departamento nuevo, busca estilo minimalista japandi.'),
  ('c3','Estudio Lúmina SAC','contacto@lumina.pe','+51 940 221 887','Jr. Coronel Andrade 350, Miraflores','Prospecto','Feria / evento','Oficina co-working, requiere propuesta para 3 ambientes.'),
  ('c4','Sofía Ramírez','sofia.ramirez@yahoo.com','+51 976 340 552','Calle Las Camelias 88, La Molina','Pasado','Web','Proyecto de sala y comedor entregado en 2025.');

insert into projects (id, code, title, client_id, type, phase, priority, budget, spent, start_date, end_date, address, notes) values
  ('p1','PY-2026-001','Remodelación integral departamento','c1','Residencial','Ejecución','Alta',68000,41200,'2026-03-01','2026-09-10','Calle Los Alisos 240, San Isidro','En obra: cocina y living.'),
  ('p2','PY-2026-002','Dormitorio principal + walk-in closet','c1','Residencial','Diseño','Media',22000,3500,'2026-06-15','2026-10-20','Calle Los Alisos 240, San Isidro','Definiendo moodboard final.'),
  ('p3','PY-2026-003','Departamento estilo Japandi','c2','Residencial','Aprobación','Alta',45000,6000,'2026-05-20','2026-08-30','Av. Primavera 1180, Surco','Propuesta enviada.'),
  ('p4','PY-2026-004','Rediseño de oficina co-working','c3','Oficina','Consulta','Media',90000,0,'2026-08-25','2027-01-15','Jr. Coronel Andrade 350, Miraflores','Reunión de levantamiento programada.'),
  ('p5','PY-2025-011','Sala y comedor','c4','Residencial','Completado','Baja',31000,30400,'2025-05-01','2025-08-28','Calle Las Camelias 88, La Molina','Entregado con éxito.'),
  ('p6','PY-2026-005','Terraza y zona de parrilla','c2','Residencial','Ejecución','Baja',15000,9800,'2026-04-10','2026-08-22','Av. Primavera 1180, Surco','Falta instalación de deck.');

insert into quote_items (id, project_id, category, description, quantity, unit, unit_cost, date, provider, notes) values
  ('q1','p1','Materiales','Porcelanato para cocina y living',85,'m²',145,'2026-04-02','Cerámica del Sur',''),
  ('q2','p1','Materiales','Muebles de cocina a medida',1,'proyecto',18500,'2026-04-18','Carpintería Maderus','Incluye instalación'),
  ('q3','p1','Mano de obra','Cuadrilla de acabados (3 semanas)',3,'semana',2800,'2026-05-05','Cuadrilla J. Ramos',''),
  ('q4','p1','Transporte','Flete de materiales y mobiliario',4,'viaje',250,'2026-05-10','Transportes Vega',''),
  ('q5','p1','Otros','Permisos y trámites municipales',1,'trámite',1200,'2026-03-15','',''),
  ('q6','p3','Materiales','Muestras de tela y maderas para propuesta',1,'set',6000,'2026-06-01','Showroom Nordic','');
*/
