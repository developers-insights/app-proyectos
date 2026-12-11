-- El interruptor AutoDev pasa a ser de todo el equipo (11/12, Manuel). Quién puede editar un proyecto
-- lo sigue decidiendo RLS. El candado del número que contesta (clarity_candado en wa_groups) queda.
drop trigger if exists clarity_candado on public.projects;
drop function if exists public.clarity_candado_proyecto();
