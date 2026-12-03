import { test } from 'node:test'
import assert from 'node:assert/strict'
import { nuevoSeguimiento, nuevoProximo, nuevaPosible, nuevaOportunidad, normalizarEntrada, vistaFase2, esNotaComun, entradasParaPlan } from '../src/lib/fase2.js'
import { tableroFase2, totalesOportunidad, repasoDelDia, repartoComercial, estadoComercial, ultimoContacto, tableroACsv, COLUMNAS_CSV, DIAS_REPASO } from '../src/lib/fase2Tablero.js'

const AHORA = new Date('2026-12-03T12:00:00')
const proy = (id, stage, extra = {}) => ({ id, name: `P-${id}`, clientId: 'c1', stage, ...extra })
const clientes = [{ id: 'c1', name: 'Ana', company: 'Acme' }]
const armar = (proyectos, entradas = [], grupos = {}) => tableroFase2({ proyectos, clientes, entradas, grupos, progresoDe: () => 40, ahora: AHORA })
const seg = (projectId, campos) => nuevoSeguimiento({ projectId, ...campos, now: AHORA })

test('el seguimiento se guarda sin text: no es nota común ni viaja a la IA', () => {
  const e = normalizarEntrada(seg('a', { estado: 'propuesta', hablado: 'Le mandé la propuesta', contactoAt: '2026-12-01' }))
  assert.equal(e.tipo, 'seguimiento')
  assert.equal(e.text, '')
  assert.equal(e.hablado, 'Le mandé la propuesta')
  assert.equal(e.contactoAt, '2026-12-01')
  assert.equal(normalizarEntrada(seg('a', { contactoAt: 'ayer' })).contactoAt, '')
  assert.equal(esNotaComun(e), false)
  assert.equal(entradasParaPlan([e]).length, 0)
  assert.equal(vistaFase2([e], 'a').seguimiento.estado, 'propuesta')
})

test('el motivo sólo queda si el estado es perdido, y tiene que ser de la lista', () => {
  assert.equal(normalizarEntrada(seg('a', { estado: 'perdido', motivo: 'precio', motivoTexto: 'Pedía la mitad' })).motivo, 'precio')
  assert.equal(normalizarEntrada(seg('a', { estado: 'perdido', motivo: 'inventado' })).motivo, '')
  const e = normalizarEntrada(seg('a', { estado: 'seguimiento', motivo: 'precio', motivoTexto: 'x' }))
  assert.equal(e.motivo, '')
  assert.equal(e.motivoTexto, '')
  assert.equal(normalizarEntrada(seg('a', { estado: 'cualquiera' })).estado, '')
})

test('sin marca manual el estado sale de lo que la app ya sabe', () => {
  assert.deepEqual(estadoComercial({ etapa: 'sin_hablar', stage: 'desarrollo' }), { key: 'sin_hablar', manual: false })
  assert.equal(estadoComercial({ etapa: 'plan_armado', stage: 'free' }).key, 'seguimiento')
  assert.equal(estadoComercial({ etapa: 'presentada', stage: 'free' }).key, 'propuesta')
  assert.equal(estadoComercial({ etapa: 'cerrada', stage: 'fase2' }).key, 'ganado')
  assert.equal(estadoComercial({ etapa: 'sin_hablar', stage: 'pausado' }).key, 'pausa')
  assert.equal(estadoComercial({ etapa: 'sin_hablar', stage: 'cancelado' }).key, 'perdido')
  assert.deepEqual(estadoComercial({ etapa: 'sin_hablar', stage: 'pausado', seguimiento: { estado: 'esperando' } }), { key: 'esperando', manual: true })
})

test('último contacto: gana lo más reciente y el texto es lo que anotó la persona', () => {
  const c = ultimoContacto({
    seguimiento: { contactoAt: '2026-11-20', hablado: 'Quiere el bot' }, grupo: { at: '2026-12-01T15:00:00Z' },
    ultimaCall: { at: '2026-11-25T10:00:00Z' }, ahora: AHORA,
  })
  assert.equal(c.fuente, 'whatsapp')
  assert.equal(c.dias, 2)
  assert.equal(c.texto, 'Quiere el bot')
  assert.deepEqual(ultimoContacto({ ahora: AHORA }), { at: null, dias: null, fuente: null, texto: '' })
})

test('todos los proyectos de clientes entran al tablero aunque nadie los haya sumado, y caen en sin asignar', () => {
  const { filas } = armar([proy('a', 'desarrollo'), proy('b', 'free'), proy('i', 'plan', { kind: 'interno' })])
  assert.equal(filas.length, 2)
  assert.ok(filas.every((f) => f.asignadas.length === 0 && f.comercial === 'sin_hablar'))
})

test('se marca para repasar el abierto sin próximo paso, con el paso vencido o sin contacto hace mucho', () => {
  const viejo = new Date(AHORA.getTime() - (DIAS_REPASO + 3) * 86400000).toISOString()
  const { filas } = armar(
    [proy('a', 'free'), proy('b', 'free'), proy('c', 'free'), proy('d', 'pausado')],
    [
      nuevoProximo({ projectId: 'b', texto: 'Llamar', fecha: '2026-12-10', now: AHORA }),
      nuevoProximo({ projectId: 'c', texto: 'Llamar', fecha: '2026-11-30', now: AHORA }),
    ],
    { a: { at: AHORA.toISOString() }, b: { at: viejo }, c: { at: AHORA.toISOString() } },
  )
  const de = (id) => filas.find((f) => f.id === id).atencion
  assert.deepEqual(de('a'), ['sin_proximo'])
  assert.deepEqual(de('b'), ['sin_contacto'])
  assert.deepEqual(de('c'), ['vencido'])
  assert.deepEqual(de('d'), [])
})

test('perdido guarda el motivo y deja de contar como algo para vender', () => {
  const { filas } = armar([proy('a', 'free')], [seg('a', { estado: 'perdido', motivo: 'precio', motivoTexto: 'Pedía la mitad' })])
  assert.equal(filas[0].comercial, 'perdido')
  assert.deepEqual(filas[0].perdida, { motivo: 'precio', label: 'Le pareció caro', texto: 'Pedía la mitad' })
  assert.deepEqual(filas[0].paraVender, [])
  assert.deepEqual(filas[0].atencion, [])
  const csv = tableroACsv(filas)
  assert.equal(csv.split('\r\n')[1].split('","').length, COLUMNAS_CSV.length)
  assert.match(csv, /Perdido/)
  assert.match(csv, /Le pareció caro: Pedía la mitad/)
})

test('repaso del día: primero sin próximo paso, después más días sin contacto, después más plata; los cerrados al final', () => {
  const hace = (d) => new Date(AHORA.getTime() - d * 86400000).toISOString()
  const prox = (id) => nuevoProximo({ projectId: id, texto: 'Llamar', fecha: '2026-12-20', now: AHORA })
  const plata = (id, monto) => [nuevaPosible({ projectId: id, offer: 'fase2', now: AHORA }), nuevaOportunidad({ projectId: id, offer: 'fase2', monto, now: AHORA })]
  const { filas } = armar(
    [proy('a', 'free'), proy('b', 'free'), proy('c', 'free'), proy('d', 'free'), proy('e', 'free'), proy('z', 'cancelado')],
    [prox('a'), prox('b'), prox('d'), prox('e'), ...plata('d', 1000), ...plata('e', 5000)],
    { a: { at: hace(2) }, b: { at: hace(9) }, c: { at: hace(1) }, d: { at: hace(4) }, e: { at: hace(4) } },
  )
  assert.deepEqual(repasoDelDia(filas).map((f) => f.id), ['c', 'b', 'e', 'd', 'a', 'z'])
  const r = repartoComercial(filas)
  assert.equal(r.total, 6)
  assert.equal(r.abiertaUsd, 6000)
  assert.equal(r.porEstado.find((e) => e.key === 'perdido').n, 1)
  assert.equal(r.porEstado.reduce((n, e) => n + e.n, 0), 6)
  assert.equal(r.paraVender, 5)
  assert.equal(r.paraRepasar, 1)
})

test('la plata abierta de un cliente perdido pasa a perdida sin tocar la propuesta', () => {
  const base = [nuevaPosible({ projectId: 'a', offer: 'fase2', now: AHORA }), nuevaOportunidad({ projectId: 'a', offer: 'fase2', monto: 3000, now: AHORA })]
  const abierto = armar([proy('a', 'free')], base).filas
  const perdido = armar([proy('a', 'free')], [...base, seg('a', { estado: 'perdido', motivo: 'momento' })]).filas
  assert.equal(totalesOportunidad(abierto).abierta, 3000)
  assert.equal(totalesOportunidad(perdido).abierta, 0)
  assert.equal(totalesOportunidad(perdido).perdida, 3000)
  assert.equal(perdido[0].abiertaUsd, 0)
  assert.equal(perdido[0].oportunidades.fase2.estado, 'abierta')
})
