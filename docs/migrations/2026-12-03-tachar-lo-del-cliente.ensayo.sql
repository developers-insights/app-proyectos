-- Ensayo de 2026-12-03-tachar-lo-del-cliente.sql: se pega después de la migración dentro de un begin … rollback.
-- Verde = una fila "ok"; rojo = una excepción "FALLO …".
do $$
declare
  v_plan jsonb := '{"slug": "prueba", "weeks": [{"n": 1, "tasks": [
      {"id": "c1", "text": "Mandar el logo", "responsable": "cliente", "estado": "bloqueada", "bloqueo": "espera"},
      {"id": "i1", "text": "Armar el login", "responsable": "insights"},
      {"id": "a1", "text": "Prueba final", "responsable": "ambos"},
      {"id": "a2", "text": "Dar el ok", "responsable": "ambos", "insightsHechaAt": "2026-12-01T00:00:00.000Z"},
      {"id": "c2", "text": "Ya hecha", "responsable": "cliente", "done": true, "terminadaAt": "2026-11-01T00:00:00.000Z"},
      {"id": "c3", "text": "Sin pedir", "responsable": "cliente"}]}]}'::jsonb;
  r jsonb;
  t jsonb;
begin
  r := clarity_tachar_cliente_en(v_plan, array['c1', 'i1', 'a1', 'a2', 'c2', 'zz'], '2026-12-03T00:00:00.000Z');
  if (select jsonb_agg(x->>'id' order by x->>'id') from jsonb_array_elements(r->'tachadas') x) <> '["a2", "c1"]'::jsonb then
    raise exception 'FALLO 1: tachó otra cosa: %', r->'tachadas';
  end if;
  if (select jsonb_agg(x->>'id' order by x->>'id') from jsonb_array_elements(r->'no_son_del_cliente') x) <> '["a1", "i1"]'::jsonb
     or r->'ya_estaban'->0->>'id' <> 'c2' or r->'no_estan' <> '["zz"]'::jsonb then
    raise exception 'FALLO 2: mal clasificadas: %', r - 'data';
  end if;
  for t in select value from jsonb_array_elements(r->'data'->'weeks'->0->'tasks') loop
    if t->>'id' in ('c1', 'a2') and (not (t->>'done')::boolean or t->>'terminadaAt' <> '2026-12-03T00:00:00.000Z' or t ? 'estado' or t ? 'bloqueo') then
      raise exception 'FALLO 3: la tarea del cliente no quedó hecha y limpia: %', t;
    end if;
    if t->>'id' in ('i1', 'a1', 'c3') and coalesce((t->>'done')::boolean, false) then
      raise exception 'FALLO 4: se tachó una tarea que no es del cliente o que nadie pidió: %', t;
    end if;
    if t->>'id' = 'c2' and t->>'terminadaAt' <> '2026-11-01T00:00:00.000Z' then
      raise exception 'FALLO 5: se tocó una tarea ya hecha: %', t;
    end if;
  end loop;
  if r->'data'->>'updatedAt' <> '2026-12-03T00:00:00.000Z' then
    raise exception 'FALLO 6: updatedAt no avanzó';
  end if;
  if clarity_tachar_cliente_en(v_plan, array['i1', 'zz'], '2026-12-03T00:00:00.000Z')->'data' <> 'null'::jsonb then
    raise exception 'FALLO 7: sin nada para tachar igual cambió el plan';
  end if;
end $$;
select 'ok' as ensayo;
