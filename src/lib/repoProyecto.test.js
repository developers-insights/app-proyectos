import { test } from 'node:test'
import assert from 'node:assert/strict'
import { repoProyectoUrl } from './repoProyecto.js'

test('el repo org/nombre arma el link a GitHub', () => {
  assert.equal(repoProyectoUrl('developers-insights/mi-app'), 'https://github.com/developers-insights/mi-app')
  assert.equal(repoProyectoUrl('  Cliente/App.web_2 '), 'https://github.com/Cliente/App.web_2')
})

test('lo que no es un repo no da link', () => {
  for (const v of ['', null, undefined, 'sin-barra', 'a/b/c', 'javascript:alert(1)', 'https://github.com/a/b', 'a/b c', '../x']) {
    assert.equal(repoProyectoUrl(v), '', String(v))
  }
})
