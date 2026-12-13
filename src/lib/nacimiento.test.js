import test from 'node:test'
import assert from 'node:assert/strict'
import { fechaDeNacimiento } from './nacimiento.js'

const project = { onboardingAnswers: [{ label: 'Fecha de nacimiento, para crear tu cuenta de Google', value: ' 03/04/1990 ' }] }

test('toma la respuesta del formulario tal cual', () => {
  assert.equal(fechaDeNacimiento({}, project), '03/04/1990')
})

test('lo cargado a mano en el cliente gana', () => {
  assert.equal(fechaDeNacimiento({ birthDate: '4/3/1990' }, project), '4/3/1990')
})

test('sin dato queda vacío', () => {
  assert.equal(fechaDeNacimiento({}, {}), '')
  assert.equal(fechaDeNacimiento(undefined, undefined), '')
})
