-- AutoDev tacha en el roadmap la tarea del cliente que alguien del equipo confirmó (Nacho, 03/12: marcó "listo" el
-- logo y el acceso de Meta de Go Group y el plan los seguía mostrando pendientes). La llama cb-roadmap de Speed
-- Funnels (rlausjxxgmtapvozrttw) con la service role de esta base, sólo con tareas cuyo pendiente
-- `avance:cliente:<tarea>` se resolvió como `persona` (panel o Kairo con cita). Contrato:
-- docs/decisiones/clarity/autodidacta.md § Lo del cliente, de speed-funnels.
--
-- Es el espejo de clarity_plan_tachar: aquélla nunca toca una tarea del cliente; ésta sólo toca tareas del cliente
-- (`responsable` cliente, o de los dos con la parte nuestra ya hecha). Nunca destacha y una ya hecha no se toca.
-- published_plans se tacha sobre SU data, igual que allá.

create or replace function public.clarity_tachar_cliente_en(p_data jsonb, p_tareas text[], p_ahora text)
returns jsonb
language plpgsql
immutable
set search_path = public, pg_temp
as $fn$
declare
  v_weeks    jsonb := '[]'::jsonb;
  v_tasks    jsonb;
  w          jsonb;
  t          jsonb;
  v_tachadas jsonb := '[]'::jsonb;
  v_ya       jsonb := '[]'::jsonb;
  v_ajenas   jsonb := '[]'::jsonb;
  v_vistas   text[] := '{}';
begin
  for w in select value from jsonb_array_elements(coalesce(p_data->'weeks', '[]'::jsonb)) loop
    if jsonb_typeof(w->'tasks') <> 'array' then
      v_weeks := v_weeks || jsonb_build_array(w);
      continue;
    end if;
    v_tasks := '[]'::jsonb;
    for t in select value from jsonb_array_elements(w->'tasks') loop
      if jsonb_typeof(t) = 'object' and t->>'id' = any(p_tareas) then
        v_vistas := v_vistas || (t->>'id');
        if coalesce((t->>'done')::boolean, false) then
          v_ya := v_ya || jsonb_build_object('id', t->>'id', 'text', t->>'text');
        elsif coalesce(t->>'responsable', '') = 'cliente'
              or (t->>'responsable' = 'ambos' and coalesce(t->>'insightsHechaAt', '') <> '') then
          t := (t - 'estado' - 'bloqueo') || jsonb_build_object('done', true, 'terminadaAt', p_ahora);
          v_tachadas := v_tachadas || jsonb_build_object('id', t->>'id', 'text', t->>'text', 'semana', w->'n');
        else
          v_ajenas := v_ajenas || jsonb_build_object('id', t->>'id', 'text', t->>'text');
        end if;
      end if;
      v_tasks := v_tasks || jsonb_build_array(t);
    end loop;
    v_weeks := v_weeks || jsonb_build_array(jsonb_set(w, '{tasks}', v_tasks));
  end loop;

  return jsonb_build_object(
    'data', case when jsonb_array_length(v_tachadas) > 0
                 then jsonb_set(p_data, '{weeks}', v_weeks) || jsonb_build_object('updatedAt', p_ahora) end,
    'tachadas', v_tachadas,
    'ya_estaban', v_ya,
    'no_son_del_cliente', v_ajenas,
    'no_estan', to_jsonb(array(select x from unnest(p_tareas) x where x <> all(v_vistas))));
end;
$fn$;

create or replace function public.clarity_plan_tachar_cliente(p_plan text, p_tareas text[])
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
  if p_plan is null or coalesce(array_length(p_tareas, 1), 0) = 0 then
    raise exception 'FALTAN' using errcode = '22023';
  end if;

  select data into v_data from plans where id = p_plan and deleted_at is null for update;
  if v_data is null then
    return jsonb_build_object('plan', null);
  end if;
  v_slug := nullif(v_data->>'slug', '');

  r := clarity_tachar_cliente_en(v_data, p_tareas, v_ahora);
  if r->'data' <> 'null'::jsonb then
    update plans set data = r->'data', updated_at = now() where id = p_plan;
  end if;

  if v_slug is not null and coalesce((v_data->>'published')::boolean, false) then
    select data into v_pub from published_plans where slug = v_slug for update;
    if v_pub is not null then
      rp := clarity_tachar_cliente_en(v_pub, p_tareas, v_ahora);
      if rp->'data' <> 'null'::jsonb then
        update published_plans set data = rp->'data', updated_at = now() where slug = v_slug;
      end if;
    end if;
  end if;

  return (r - 'data') || jsonb_build_object('plan', p_plan, 'slug', v_slug,
                                            'publicado', coalesce(jsonb_array_length(rp->'tachadas'), 0) > 0);
end;
$fn$;

revoke all on function public.clarity_tachar_cliente_en(jsonb, text[], text) from public, anon, authenticated;
revoke all on function public.clarity_plan_tachar_cliente(text, text[]) from public, anon, authenticated;
grant execute on function public.clarity_plan_tachar_cliente(text, text[]) to service_role;
