import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizeTask } from '../src/plan/planModel.js'

test('editar el plan no borra la parte nuestra ya hecha de una tarea de los dos', () => {
  const t = { id: 'a1', text: 'Prueba final', done: false, responsable: 'ambos', insightsHechaAt: '2026-12-01T10:00:00.000Z' }
  assert.equal(normalizeTask(t).insightsHechaAt, '2026-12-01T10:00:00.000Z')
  assert.equal('insightsHechaAt' in normalizeTask({ id: 'a2', text: 'Otra', done: false }), false)
})
