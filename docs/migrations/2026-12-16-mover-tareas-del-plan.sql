-- AutoDev mantiene el roadmap al día sola (Manuel, 15/12): mira el repo y la actividad de cada proyecto y mueve las
-- tareas del plan. La llama cb-roadmap de Speed Funnels (rlausjxxgmtapvozrttw) con la service role de esta base, sólo
-- con cambios cuya evidencia ya comprobó clarity-worker. Contrato: docs/decisiones/clarity/roadmap-vivo.md de allá.
--
-- p_cambios: [{id, accion: 'hecha' | 'parte' | 'curso', at}]. `at` es cuándo pasó (la fecha de la evidencia): el inicio de
-- cada etapa sale del último `terminadaAt`, así que poner la de hoy en algo de hace un mes corre las fechas del plan.
--   hecha  termina la tarea, sea de quien sea (la evidencia del lado del cliente la exige el worker).
--   parte  en una de los dos, la parte nuestra (`insightsHechaAt`); en las demás no hace nada.
--   curso  la pone en curso; nunca sobre una bloqueada, que la marcó una persona.
-- Nunca toca una ya hecha ni destacha. El porqué no se guarda acá: published_plans lo lee el cliente.

create or replace function public.clarity_mover_en(p_data jsonb, p_cambios jsonb, p_ahora text)
returns jsonb
language plpgsql
immutable
set search_path = public, pg_temp
as $fn$
declare
  v_weeks   jsonb := '[]'::jsonb;
  v_tasks   jsonb;
  w         jsonb;
  t         jsonb;
  c         jsonb;
  v_at      text;
  v_movidas jsonb := '[]'::jsonb;
begin
  for w in select value from jsonb_array_elements(coalesce(p_data->'weeks', '[]'::jsonb)) loop
    if jsonb_typeof(w->'tasks') <> 'array' then
      v_weeks := v_weeks || jsonb_build_array(w);
      continue;
    end if;
    v_tasks := '[]'::jsonb;
    for t in select value from jsonb_array_elements(w->'tasks') loop
      c := null;
      if jsonb_typeof(t) = 'object' and not coalesce((t->>'done')::boolean, false) then
        select value into c from jsonb_array_elements(p_cambios) where value->>'id' = t->>'id' limit 1;
      end if;
      if c is not null then
        v_at := least(coalesce(nullif(c->>'at', ''), p_ahora), p_ahora);
        if c->>'accion' = 'hecha' then
          t := (t - 'estado' - 'bloqueo') || jsonb_build_object('done', true, 'terminadaAt', v_at);
          v_movidas := v_movidas || jsonb_build_object('id', t->>'id', 'text', t->>'text', 'accion', 'hecha');
        elsif c->>'accion' = 'parte' and t->>'responsable' = 'ambos' and coalesce(t->>'insightsHechaAt', '') = '' then
          t := t || jsonb_build_object('insightsHechaAt', v_at);
          v_movidas := v_movidas || jsonb_build_object('id', t->>'id', 'text', t->>'text', 'accion', 'parte');
        elsif c->>'accion' = 'curso' and coalesce(t->>'estado', 'pendiente') = 'pendiente' then
          t := t || jsonb_build_object('estado', 'curso');
          v_movidas := v_movidas || jsonb_build_object('id', t->>'id', 'text', t->>'text', 'accion', 'curso');
        end if;
      end if;
      v_tasks := v_tasks || jsonb_build_array(t);
    end loop;
    v_weeks := v_weeks || jsonb_build_array(jsonb_set(w, '{tasks}', v_tasks));
  end loop;
  return jsonb_build_object(
    'data', case when jsonb_array_length(v_movidas) > 0
                 then jsonb_set(p_data, '{weeks}', v_weeks) || jsonb_build_object('updatedAt', p_ahora) end,
    'movidas', v_movidas);
end;
$fn$;

create or replace function public.clarity_plan_mover(p_plan text, p_cambios jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
declare
  v_data  jsonb;
  v_pub   jsonb;
  v_slug  text;
  r       jsonb;
  rp      jsonb;
  v_ahora text := to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
begin
  if p_plan is null or jsonb_typeof(p_cambios) is distinct from 'array' or jsonb_array_length(p_cambios) = 0 then
    raise exception 'FALTAN' using errcode = '22023';
  end if;
  if exists (select 1 from jsonb_array_elements(p_cambios) c
              where coalesce(c->>'accion', '') not in ('hecha', 'parte', 'curso') or coalesce(c->>'id', '') = ''
                 or coalesce(c->>'at', '') !~ '^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z)?$') then
    raise exception 'CAMBIO_INVALIDO' using errcode = '22023';
  end if;

  select data into v_data from plans where id = p_plan and deleted_at is null for update;
  if v_data is null then
    return jsonb_build_object('plan', null);
  end if;
  v_slug := nullif(v_data->>'slug', '');

  r := clarity_mover_en(v_data, p_cambios, v_ahora);
  if r->'data' <> 'null'::jsonb then
    update plans set data = r->'data', updated_at = now() where id = p_plan;
  end if;

  -- El publicado se mueve sobre SU data: puede tener otra versión que el borrador.
  if v_slug is not null and coalesce((v_data->>'published')::boolean, false) then
    select data into v_pub from published_plans where slug = v_slug for update;
    if v_pub is not null then
      rp := clarity_mover_en(v_pub, p_cambios, v_ahora);
      if rp->'data' <> 'null'::jsonb then
        update published_plans set data = rp->'data', updated_at = now() where slug = v_slug;
      end if;
    end if;
  end if;

  return (r - 'data') || jsonb_build_object('plan', p_plan, 'slug', v_slug);
end;
$fn$;

revoke all on function public.clarity_mover_en(jsonb, jsonb, text) from public, anon, authenticated;
revoke all on function public.clarity_plan_mover(text, jsonb) from public, anon, authenticated;
grant execute on function public.clarity_plan_mover(text, jsonb) to service_role;
