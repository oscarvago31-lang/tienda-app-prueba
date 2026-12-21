-- =========================================================
--  MI TIENDA · Script de instalación para Supabase
--  Pégalo completo en: SQL Editor → New query → Run
--  Se puede volver a correr sin problema.
-- =========================================================

-- 1) PRODUCTOS
create table if not exists public.productos (
  id          uuid primary key default gen_random_uuid(),
  nombre      text not null,
  precio      numeric(10,2) not null default 0 check (precio >= 0),
  precio_descuento numeric(10,2) check (precio_descuento is null or (precio_descuento >= 0 and precio_descuento < precio)),
  categoria   text not null check (categoria in ('belleza','bolsos','relojes','plata','audio','ropa')),
  descripcion text not null default '',
  foto        text,                          -- ruta de la foto principal dentro del bucket "fotos"
  fotos       text[] not null default '{}',  -- todas las fotos del producto (la principal primero)
  disponible  boolean not null default true,
  creado      timestamptz not null default now()
);

-- 1b) CAMPOS AGREGADOS PARA TIENDAS CREADAS ANTES DE ESTOS CAMBIOS
alter table public.productos add column if not exists precio_descuento numeric(10,2);
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'productos_precio_descuento_check'
      and conrelid = 'public.productos'::regclass
  ) then
    alter table public.productos
      add constraint productos_precio_descuento_check
      check (precio_descuento is null or (precio_descuento >= 0 and precio_descuento < precio));
  end;
end $$;

alter table public.productos add column if not exists fotos text[] not null default '{}';
update public.productos set fotos = array[foto]
  where foto is not null and cardinality(fotos) = 0;

-- 2) DATOS DE LA TIENDA (una sola fila)
create table if not exists public.config (
  id        int primary key default 1 check (id = 1),
  nombre    text not null default 'Mi tienda',
  whatsapp  text not null default '',
  zona      text not null default ''
);
insert into public.config (id) values (1) on conflict (id) do nothing;

-- 3) ADMINISTRADORES (solo los usuarios de esta lista pueden modificar)
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

create or replace function public.es_admin()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- 4) SEGURIDAD: todos pueden VER, solo el admin puede MODIFICAR
alter table public.productos enable row level security;
alter table public.config    enable row level security;
alter table public.admins    enable row level security;

drop policy if exists "Todos ven productos"      on public.productos;
drop policy if exists "Admin modifica productos" on public.productos;
drop policy if exists "Todos ven config"         on public.config;
drop policy if exists "Admin modifica config"    on public.config;
drop policy if exists "Admin se ve a si mismo"   on public.admins;

create policy "Todos ven productos" on public.productos
  for select to anon, authenticated using (true);
create policy "Admin modifica productos" on public.productos
  for all to authenticated using (public.es_admin()) with check (public.es_admin());

create policy "Todos ven config" on public.config
  for select to anon, authenticated using (true);
create policy "Admin modifica config" on public.config
  for update to authenticated using (public.es_admin()) with check (public.es_admin());

create policy "Admin se ve a si mismo" on public.admins
  for select to authenticated using (user_id = auth.uid());

grant usage on schema public to anon, authenticated;
grant select on public.productos, public.config to anon, authenticated;
grant insert, update, delete on public.productos to authenticated;
grant update on public.config to authenticated;
grant select on public.admins to authenticated;
grant execute on function public.es_admin() to anon, authenticated;

-- 5) FOTOS (bucket público: cualquiera ve, solo el admin sube o borra)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true;

drop policy if exists "Fotos publicas"     on storage.objects;
drop policy if exists "Admin sube fotos"   on storage.objects;
drop policy if exists "Admin cambia fotos" on storage.objects;
drop policy if exists "Admin borra fotos"  on storage.objects;

create policy "Fotos publicas" on storage.objects
  for select using (bucket_id = 'fotos');
create policy "Admin sube fotos" on storage.objects
  for insert to authenticated with check (bucket_id = 'fotos' and public.es_admin());
create policy "Admin cambia fotos" on storage.objects
  for update to authenticated using (bucket_id = 'fotos' and public.es_admin());
create policy "Admin borra fotos" on storage.objects
  for delete to authenticated using (bucket_id = 'fotos' and public.es_admin());


-- =========================================================
--  PASO FINAL (córrelo DESPUÉS de crear tu usuario en
--  Authentication → Users → Add user).
--  Cambia el correo por el tuyo y ejecuta solo estas líneas:
-- =========================================================
-- insert into public.admins (user_id)
-- select id from auth.users where email = 'TU_CORREO@ejemplo.com'
-- on conflict do nothing;
