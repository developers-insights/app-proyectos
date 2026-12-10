import { test } from 'node:test'
import assert from 'node:assert/strict'
import { guardarSiNoCambio, huella } from '../src/lib/guardadoCondicional.js'
import { borradorPresentacion, normalizarPresentacion, cambiarNodo, RAIZ } from '../src/lib/presentaciones.js'

/*
 * Una base falsa de una sola tabla que entiende lo que usa guardarSiNoCambio:
 * update().eq().eq().is().select() y select().eq().maybeSingle(). Las filas son { id, data, updated_at, deleted_at }.
 */
function baseFalsa(filas) {
  const rows = new Map(filas.map((r) => [r.id, { deleted_at: null, ...r }]))
  const from = () => {
    const filtros = []
    let cambio = null
    const cumple = (r) => filtros.every(([k, v]) => (v === null ? r[k] == null : r[k] === v))
    const q = {
      update(v) { cambio = v; return q },
      eq(k, v) { filtros.push([k, v]); return q },
      is(k, v) { filtros.push([k, v]); return q },
      select() { return q },
      maybeSingle() { const r = [...rows.values()].find(cumple); return Promise.resolve({ data: r ? { ...r } : null, error: null }) },
      then(ok, ko) {
        const tocadas = [...rows.values()].filter(cumple)
        if (cambio) for (const r of tocadas) Object.assign(r, cambio)
        return Promise.resolve({ data: tocadas.map((r) => ({ id: r.id })), error: null }).then(ok, ko)
      },
    }
    return q
  }
  return { supabase: { from }, rows }
}

const T0 = '2026-12-10T10:00:00.000Z'
const T1 = '2026-12-10T10:05:00.000Z'
const T2 = '2026-12-10T10:06:00.000Z'

test('guarda si la fila sigue en la versión que cargó esta pestaña', async () => {
  const { supabase, rows } = baseFalsa([{ id: 'a', data: { id: 'a', v: 1, updatedAt: T0 }, updated_at: T0 }])
  const r = await guardarSiNoCambio({ supabase, table: 't', item: { id: 'a', v: 2, updatedAt: T1 }, esperado: T0 })
  assert.deepEqual(r, { ok: true })
  assert.equal(rows.get('a').data.v, 2)
  assert.equal(rows.get('a').updated_at, T1)
})

test('dos pestañas: la vieja no pisa lo que guardó la otra y recibe la versión nueva', async () => {
  const { supabase, rows } = baseFalsa([{ id: 'a', data: { id: 'a', v: 1, updatedAt: T0 }, updated_at: T0 }])
  // Pestaña A (al día) guarda sus 9 cambios.
  assert.deepEqual(await guardarSiNoCambio({ supabase, table: 't', item: { id: 'a', v: 'nueve cambios', updatedAt: T1 }, esperado: T0 }), { ok: true })
  // Pestaña B sigue con la copia de T0 y autoguarda: antes pisaba todo.
  const r = await guardarSiNoCambio({ supabase, table: 't', item: { id: 'a', v: 'copia vieja', updatedAt: T2 }, esperado: T0 })
  assert.equal(r.conflicto.v, 'nueve cambios')
  assert.equal(rows.get('a').data.v, 'nueve cambios')
  assert.equal(rows.get('a').updated_at, T1)
})

test('fila vieja con updated_at distinto de data.updatedAt pero sin cambios ajenos: guarda igual', async () => {
  const COL = '2026-12-10T09:59:59.500Z'
  const { supabase, rows } = baseFalsa([{ id: 'a', data: { id: 'a', v: 1, updatedAt: T0 }, updated_at: COL }])
  const r = await guardarSiNoCambio({ supabase, table: 't', item: { id: 'a', v: 2, updatedAt: T1 }, esperado: T0 })
  assert.deepEqual(r, { ok: true })
  assert.equal(rows.get('a').data.v, 2)
})

test('borrada (tombstone) o inexistente: no escribe', async () => {
  const { supabase, rows } = baseFalsa([{ id: 'a', data: { id: 'a', v: 1, updatedAt: T0 }, updated_at: T0, deleted_at: T1 }])
  assert.deepEqual(await guardarSiNoCambio({ supabase, table: 't', item: { id: 'a', v: 2, updatedAt: T2 }, esperado: T0 }), { borrada: true })
  assert.equal(rows.get('a').data.v, 1)
  assert.deepEqual(await guardarSiNoCambio({ supabase, table: 't', item: { id: 'zz', v: 2, updatedAt: T2 }, esperado: T0 }), { borrada: true })
})

test('mirar no es editar: la huella no cambia por sellos ni por un "mover" al mismo lugar', () => {
  const p = normalizarPresentacion(borradorPresentacion({ project: { id: 'p1', name: 'Remo' }, items: [], ronda: 'fase2', conRamas: false, by: 'u1' }))
  assert.ok(p)
  const raiz = p.nodos.find((n) => n.id === RAIZ)
  const igual = normalizarPresentacion({ ...p, ...cambiarNodo({ nodos: p.nodos }, RAIZ, { x: raiz.x, y: raiz.y }), updatedAt: T2, by: 'otro' })
  assert.equal(huella(igual), huella(p))
  const otro = normalizarPresentacion({ ...p, ...cambiarNodo({ nodos: p.nodos }, RAIZ, { titulo: 'Otro objetivo' }) })
  assert.notEqual(huella(otro), huella(p))
})
