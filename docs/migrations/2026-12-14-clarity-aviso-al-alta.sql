-- AutoDev: todo proyecto NUEVO avisa a cb-proyectos en el momento (14/12).
--
-- Antes el aviso salía sólo si el proyecto ya nacía en mantenimiento o con data.clarity = true: uno recién
-- creado (el del onboarding nace en 'onboarding') llegaba a Speed Funnels recién con la reconciliación de cada
-- hora. Con el aviso al alta, cb-proyectos escribe cb_app_proyectos en el momento y de ahí sale la semilla del
-- repo: developers-insights/<slug> nace con el proyecto. Del otro lado cb_upsert_project sigue ignorando lo que
-- no es de AutoDev; acá sólo se avisa. El UPDATE queda igual que estaba.
--
-- Base: app-proyectos (yzmtzyuncekspgtsetwk). Espejo en docs/decisiones/clarity/app-proyectos-alta.sql de
-- speed-funnels.

create or replace function public.clarity_aviso_proyecto()
returns trigger
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $fn$
declare
  v_etapas  text[] := array['free', 'plan', 'anual', 'starter', 'kaizen', 'scale'];
  v_fuera   text[] := array['pausado', 'finalizado', 'cancelado'];
  v_stage   text := lower(coalesce(new.data->>'stage', ''));
  v_new_in  boolean := (v_stage = any(v_etapas) or (new.data->>'clarity' = 'true' and not (v_stage = any(v_fuera))))
                       and new.deleted_at is null;
  v_old_in  boolean := false;
  v_url     text;
  v_secret  text;
  v_cliente jsonb;
begin
  if tg_op = 'UPDATE' then
    v_old_in := (lower(coalesce(old.data->>'stage', '')) = any(v_etapas)
                 or (old.data->>'clarity' = 'true' and not (lower(coalesce(old.data->>'stage', '')) = any(v_fuera))))
                and old.deleted_at is null;
    if v_new_in = v_old_in
       and not (v_new_in and v_stage is distinct from lower(coalesce(old.data->>'stage', ''))) then
      return null;
    end if;
  elsif new.deleted_at is not null then
    return null;
  end if;

  begin
    select value into v_url from clarity_config where key = 'url';
    select value into v_secret from clarity_config where key = 'secret';
    if coalesce(v_url, '') = '' or coalesce(v_secret, '') = '' then
      return null;
    end if;
    select c.data into v_cliente from clients c where c.id = new.data->>'clientId';
    perform net.http_post(
      url := v_url,
      body := jsonb_build_object('record', jsonb_build_object(
                'id', new.id, 'data', new.data, 'deleted_at', new.deleted_at, 'client', v_cliente)),
      headers := jsonb_build_object('Content-Type', 'application/json', 'x-cb-secret', v_secret),
      timeout_milliseconds := 15000
    );
  exception when others then
    raise warning 'clarity_aviso_proyecto(%): % %', new.id, sqlstate, sqlerrm;
  end;
  return null;
end;
$fn$;
revoke all on function public.clarity_aviso_proyecto() from public, anon, authenticated;
