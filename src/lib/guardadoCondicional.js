/*
 * Guardado condicional de una fila (concurrencia optimista): escribe sólo si la fila sigue en la versión
 * que tenía esta pestaña (su updated_at). Si otra pestaña o persona la cambió después, NO la pisa y
 * devuelve la versión del server para recargarla. Es el mismo truco que scripts/logos-rellenar.mjs
 * (PATCH con updated_at=eq.<anterior>). updated_at lo manda el navegador; ningún trigger lo toca
 * (el reloj de la base va en sync_at), así que compararlo es exacto.
 *
 * Devuelve uno de:
 *   { ok: true }                      se guardó
 *   { conflicto: data }               el server tiene otra versión (data = su JSON); no se escribió nada
 *   { borrada: true }                 la fila ya no existe o tiene tombstone
 *   { error }                         falló la red o la base; no se escribió nada
 */
export async function guardarSiNoCambio({ supabase, table, item, esperado }) {
  const intentar = (exp) => supabase.from(table)
    .update({ data: item, updated_at: item.updatedAt })
    .eq('id', item.id).eq('updated_at', exp).is('deleted_at', null)
    .select('id')
  const r1 = await intentar(esperado)
  if (r1.error) return { error: r1.error }
  if (r1.data && r1.data.length) return { ok: true }

  const { data: row, error } = await supabase.from(table).select('data, updated_at, deleted_at').eq('id', item.id).maybeSingle()
  if (error) return { error }
  if (!row || row.deleted_at || !row.data) return { borrada: true }
  // Filas viejas: la columna updated_at puede no coincidir con data.updatedAt aunque nadie haya tocado
  // la fila desde que la cargamos. Si el contenido del server no es más nuevo, se reintenta contra la columna.
  const delServer = String(row.data.updatedAt || '')
  if (delServer && esperado && delServer <= String(esperado) && row.updated_at !== esperado) {
    const r2 = await intentar(row.updated_at)
    if (r2.error) return { error: r2.error }
    if (r2.data && r2.data.length) return { ok: true }
  }
  return { conflicto: row.data }
}

/** Huella del contenido de una presentación, sin los sellos (updatedAt, by): si no cambia, no hay nada que guardar. */
export function huella(p) {
  if (!p) return ''
  const { updatedAt: _u, by: _b, ...resto } = p
  return JSON.stringify(resto)
}
