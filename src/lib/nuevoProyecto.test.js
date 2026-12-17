import test from 'node:test'
import assert from 'node:assert/strict'
import { buildNewProject } from './nuevoProyecto.js'
import { projectStage } from './stages.js'

test('sin nombre no arma nada', () => {
  assert.ok(buildNewProject({ name: '  ' }).error)
})

test('proyecto de cliente existente arranca en Desarrollo y no crea cliente', () => {
  const { project, client } = buildNewProject({ name: ' Web nueva ', clientId: 'c1', pmId: 'u1' })
  assert.equal(client, null)
  assert.equal(project.name, 'Web nueva')
  assert.equal(project.clientId, 'c1')
  assert.equal(projectStage(project), 'desarrollo')
  assert.equal(project.assignments.pm.userId, 'u1')
  assert.equal(project.assignments.dev, null)
})

test('cliente escrito a mano se crea y queda enlazado', () => {
  const { project, client } = buildNewProject({ name: 'App', client: 'Acme' })
  assert.equal(client.company, 'Acme')
  assert.equal(project.clientId, client.id)
})

test('interno no lleva cliente', () => {
  const { project, client } = buildNewProject({ name: 'Herramienta', kind: 'interno', client: 'Acme' })
  assert.equal(client, null)
  assert.equal(project.kind, 'interno')
  assert.equal(project.clientId, '')
})

test('una etapa fuera de la lista cae en Desarrollo', () => {
  assert.equal(projectStage(buildNewProject({ name: 'X', stage: 'plan' }).project), 'desarrollo')
  assert.equal(projectStage(buildNewProject({ name: 'X', stage: 'onboarding' }).project), 'onboarding')
})
