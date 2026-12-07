import { test } from 'node:test'
import assert from 'node:assert/strict'
import { nuevaPosible, nuevoProximo, nuevaIdea, nuevaOportunidad, nuevaOferta } from '../src/lib/fase2.js'
import { columnasPorFase, moverDeFase, mesesDisponibles, totalesOportunidad, mesDe, ofertaComoTexto, rellenarOferta, FASES, tableroFase2, filtrarTablero, tableroACsv, grupoDeProyecto, DIAS_FRIO, ofertasDe, proyeccionDesarrollo, fichaProyecto, pedidosDeCalls } from '../src/lib/fase2Tablero.js'

const AHORA = new Date('2026-12-02T12:00:00')
const proy = (id, stage, extra = {}) => ({ id, name: `P-${id}`, clientId: 'c1', stage, ...extra })
const call = (id, projectId, at, extra = {}) => ({
  id, projectId, kind: 'call', at, updatedAt: at, estado: 'lista', link: `https://fathom.video/calls/${id}`,
  analisis: { resumen: 'x', generadaAt: at }, ...extra,
})
const nota = (id, projectId, at) => ({ id, projectId, kind: 'nota', text: 'algo', at, updatedAt: at })
const clientes = [{ id: 'c1', name: 'Ana', company: 'Acme' }]
const armar = (proyectos, entradas = [], progresoDe = () => 40) => tableroFase2({ proyectos, clientes, entradas, progresoDe, ahora: AHORA })

test('grupoDeProyecto: obra → depende, desarrollo terminado → listo, venta nueva → en_fase2', () => {
  assert.equal(grupoDeProyecto('onboarding'), 'depende')
  assert.equal(grupoDeProyecto('desarrollo'), 'depende')
  for (const k of ['free', 'plan', 'finalizado', 'anual', 'partner']) assert.equal(grupoDeProyecto(k), 'listo', k)
  assert.equal(grupoDeProyecto('fase2'), 'en_fase2')
  assert.equal(grupoDeProyecto('nuevo'), 'en_fase2')
  assert.equal(grupoDeProyecto('pausado'), 'cerrado')
  assert.equal(grupoDeProyecto('cancelado'), 'cerrado')
})

test('un proyecto en desarrollo depende de la Fase 1 y dice cuánto falta', () => {
  const { filas } = armar([proy('a', 'desarrollo')], [], () => 70)
  const f = filas[0]
  assert.equal(f.grupo, 'depende')
  assert.equal(f.puedeEntrar, 'al_cerrar')
  assert.equal(f.deQueDepende, 'Terminar el desarrollo (70%)')
  assert.equal(f.queSigue, 'Terminar la Fase 1 antes de ofrecer')
  assert.equal(f.cliente, 'Acme')
})

test('onboarding depende de arrancar; internos y borrados no entran', () => {
  const { filas } = armar([proy('a', 'onboarding'), proy('b', 'plan', { kind: 'interno' }), proy('c', 'plan', { deletedAt: '2026-11-01' })])
  assert.equal(filas.length, 1)
  assert.equal(filas[0].deQueDepende, 'Arrancar el desarrollo')
})

test('la etapa del upsell sale de calls, plan y anotación de upsell', () => {
  const plan = { id: 'pl', projectId: 'b', kind: 'plan', at: '2026-11-20T10:00:00Z', generadoAt: '2026-11-20T10:00:00Z', basadoEn: ['k2'], porQueAhora: 'x' }
  const entradas = [
    call('k1', 'a', '2026-11-25T10:00:00Z'),
    call('k2', 'b', '2026-11-19T10:00:00Z'), plan,
  ]
  const ps = [
    proy('s', 'plan'),
    proy('a', 'plan'),
    proy('b', 'plan'),
    proy('c', 'plan', { upsell: { entries: [{ id: 'u1', offer: 'fase2', status: 'ofrecido', at: '2026-11-28T10:00:00Z' }] } }),
    proy('d', 'plan', { upsell: { entries: [{ id: 'u2', offer: 'fase2', status: 'paga', at: '2026-11-28T10:00:00Z', payDay: '2026-11-30T10:00:00Z' }] } }),
    proy('e', 'plan', { upsell: { entries: [{ id: 'u3', offer: 'fase2', status: 'no_quiere', at: '2026-11-28T10:00:00Z' }] } }),
    proy('f', 'fase2'),
  ]
  const por = Object.fromEntries(armar(ps, entradas).filas.map((f) => [f.id, f]))
  assert.equal(por.s.etapa, 'sin_hablar')
  assert.equal(por.a.etapa, 'indagando')
  assert.equal(por.b.etapa, 'plan_armado')
  assert.equal(por.c.etapa, 'presentada')
  assert.equal(por.d.etapa, 'cerrada')
  assert.equal(por.e.etapa, 'perdida')
  assert.equal(por.f.etapa, 'cerrada')
  assert.equal(por.a.queSigue, 'Armar el plan de Fase 2')
  assert.equal(por.b.queSigue, 'Presentar la oferta al cliente')
  assert.equal(por.a.nCalls, 1)
  assert.equal(por.a.ultimaCall.link, 'https://fathom.video/calls/k1')
})

test('las calls que no están listas o están borradas no cuentan', () => {
  const entradas = [
    call('k1', 'a', '2026-11-25T10:00:00Z', { estado: 'error' }),
    call('k2', 'a', '2026-11-26T10:00:00Z', { deletedAt: '2026-11-27T10:00:00Z' }),
  ]
  const f = armar([proy('a', 'plan')], entradas).filas[0]
  assert.equal(f.nCalls, 0)
  assert.equal(f.etapa, 'sin_hablar')
})

test('una nota sola ya cuenta como indagando', () => {
  const f = armar([proy('a', 'plan')], [nota('n1', 'a', '2026-11-25T10:00:00Z')]).filas[0]
  assert.equal(f.etapa, 'indagando')
  assert.equal(f.nNotas, 1)
})

test('frío: más de 2 meses sin movimiento en un proyecto que puede ofertar y no cerró', () => {
  const viejo = new Date(AHORA.getTime() - (DIAS_FRIO + 5) * 86400000).toISOString()
  const reciente = new Date(AHORA.getTime() - 10 * 86400000).toISOString()
  const { filas, totales } = armar(
    [proy('a', 'plan'), proy('b', 'plan'), proy('c', 'desarrollo')],
    [call('k1', 'a', viejo), call('k2', 'b', reciente), call('k3', 'c', viejo)],
  )
  const por = Object.fromEntries(filas.map((f) => [f.id, f]))
  assert.equal(por.a.frio, true)
  assert.equal(por.b.frio, false)
  assert.equal(por.c.frio, false, 'si todavía depende de la Fase 1 no se puede ofertar: no está frío')
  assert.equal(totales.frios, 1)
})

test('plan desactualizado cambia lo que sigue', () => {
  const plan = { id: 'pl', projectId: 'a', kind: 'plan', at: '2026-11-01T10:00:00Z', generadoAt: '2026-11-01T10:00:00Z', basadoEn: [], porQueAhora: 'x' }
  const f = armar([proy('a', 'plan')], [call('k1', 'a', '2026-11-20T10:00:00Z'), plan]).filas[0]
  assert.equal(f.planDesactualizado, true)
  assert.equal(f.queSigue, 'Rehacer el plan: hay calls o notas nuevas')
})

test('orden: primero los que pueden ofertar ya; entre los que dependen, el más avanzado primero', () => {
  const avance = { a: 20, b: 90, c: 50 }
  const { filas, totales } = armar(
    [proy('a', 'desarrollo'), proy('b', 'desarrollo'), proy('c', 'plan'), proy('d', 'fase2'), proy('e', 'pausado')],
    [], (p) => avance[p.id] ?? 0,
  )
  assert.deepEqual(filas.map((f) => f.id), ['c', 'b', 'a', 'd', 'e'])
  assert.deepEqual(totales, { todos: 5, ahora: 1, dependen: 2, enFase2: 1, frios: 0, vencidos: 0 })
})

test('filtrarTablero por grupo, etapa y texto', () => {
  const { filas } = armar([proy('a', 'desarrollo'), proy('b', 'plan', { name: 'Mi Cupón' })])
  assert.equal(filtrarTablero(filas, { grupo: 'depende' }).length, 1)
  assert.equal(filtrarTablero(filas, { etapa: 'sin_hablar' }).length, 2)
  assert.equal(filtrarTablero(filas, { q: 'cupón' }).map((f) => f.id).join(), 'b')
  assert.equal(filtrarTablero(filas, { q: 'acme' }).length, 2)
})

test('tableroACsv: BOM, comillas escapadas, sin fórmulas y respeta las filas dadas', () => {
  const { filas } = armar([proy('a', 'plan', { name: '=SUMA(1)' }), proy('b', 'plan', { name: 'Con "comillas", y coma' })],
    [call('k1', 'a', '2026-11-25T10:00:00Z')])
  const csv = tableroACsv(filas)
  assert.ok(csv.startsWith('﻿"Proyecto"'))
  assert.ok(csv.includes('"\'=SUMA(1)"'), 'neutraliza fórmulas')
  assert.ok(csv.includes('"Con ""comillas"", y coma"'))
  assert.ok(csv.includes('https://fathom.video/calls/k1'))
  assert.equal(csv.trim().split('\r\n').length, 3)
  assert.equal(tableroACsv([filas[0]]).trim().split('\r\n').length, 2)
})

test('ofertasDe: con la Fase 1 terminada se puede ofrecer Fase 2 y marketing', () => {
  const o = ofertasDe({ grupo: 'listo', stage: 'plan', pct: 100, up: {}, pedidos: 2 })
  assert.equal(o.fase2.estado, 'si')
  assert.equal(o.marketing.estado, 'si')
  assert.equal(o.resumen, 'Se puede ofrecer Fase 2 y plan de marketing')
  assert.match(o.fase2.motivo, /pidió 2 cosas/)
})

test('ofertasDe: en obra, primero termina la Fase 1; cerca del final ya es "pronto"', () => {
  assert.equal(ofertasDe({ grupo: 'depende', stage: 'desarrollo', pct: 30 }).fase2.estado, 'no')
  assert.equal(ofertasDe({ grupo: 'depende', stage: 'desarrollo', pct: 85 }).fase2.estado, 'pronto')
  assert.equal(ofertasDe({ grupo: 'depende', stage: 'desarrollo', pct: 75 }).marketing.estado, 'pronto')
  assert.equal(ofertasDe({ grupo: 'depende', stage: 'desarrollo', pct: 85 }).resumen, 'Pronto: Fase 2 y plan de marketing')
  assert.equal(ofertasDe({ grupo: 'depende', stage: 'desarrollo', pct: 10 }).resumen, 'Todavía no hay nada para ofrecer')
})

test('ofertasDe: lo ya aceptado, lo rechazado y los acuerdos no se vuelven a ofrecer', () => {
  const up = { fase2: { status: 'paga' }, marketing: { status: 'no_quiere' } }
  const o = ofertasDe({ grupo: 'listo', stage: 'plan', pct: 100, up })
  assert.equal(o.fase2.estado, 'hecho')
  assert.equal(o.marketing.estado, 'no')
  assert.equal(ofertasDe({ grupo: 'listo', stage: 'anual', pct: 100 }).marketing.estado, 'hecho')
  assert.equal(ofertasDe({ grupo: 'en_fase2', stage: 'fase2', pct: 10 }).fase2.estado, 'hecho')
  assert.equal(ofertasDe({ grupo: 'cerrado', stage: 'pausado', pct: 50 }).fase2.estado, 'no')
})

test('pedidosDeCalls cuenta implementar + mejorar sin repetir', () => {
  const calls = [
    { analisis: { implementar: [{ texto: 'Bot de WhatsApp' }], mejorar: [{ texto: 'Reportes' }] } },
    { analisis: { implementar: [{ texto: 'bot de whatsapp ' }], mejorar: [] } },
    { analisis: null },
  ]
  assert.equal(pedidosDeCalls(calls), 2)
})

test('proyeccionDesarrollo: a este ritmo, cuándo termina', () => {
  const ahora = new Date('2026-12-02T12:00:00')
  const ini = new Date('2026-10-23T12:00:00').toISOString() // 40 días atrás
  const p = { id: 'a', stage: 'desarrollo', lifecycle: { phase: 1, startedAt: ini } }
  const r = proyeccionDesarrollo(p, 50, ahora)
  assert.equal(r.estado, 'estimado')
  assert.equal(r.diasTranscurridos, 40)
  assert.equal(r.diasRestantes, 40)
  assert.equal(proyeccionDesarrollo(p, 100, ahora).estado, 'terminado')
  assert.equal(proyeccionDesarrollo(p, 2, ahora).estado, 'sin_datos')
  assert.equal(proyeccionDesarrollo({ id: 'b', stage: 'desarrollo' }, 50, ahora).estado, 'sin_datos')
})

test('fichaProyecto: junta calls, pedidos, qué necesita y desarrollo', () => {
  const p = proy('a', 'plan')
  const analisis = { resumen: 'Quiere un bot que responda mensajes', generadaAt: '2026-12-01T10:00:00Z',
    implementar: [{ texto: 'Bot que responda mensajes', cita: 'necesito que conteste solo' }], mejorar: [], cargar: [],
    objeciones: [{ texto: 'Precio', cita: '' }], senales: [{ texto: 'Tiene presupuesto', tipo: 'presupuesto', cita: '' }], pendientes: [] }
  const entradas = [call('k1', 'a', '2026-12-01T10:00:00Z', { titulo: 'Call Doggy', analisis })]
  const llamadas = [{ id: 'x', titulo: 'Vieja', at: '2026-10-01T10:00:00Z' }, { id: 'y', titulo: 'Nueva', at: '2026-12-01T10:00:00Z' }]
  const f = fichaProyecto({ project: p, entradas, llamadas, pct: 100, ahora: AHORA })
  assert.equal(f.grupo, 'listo')
  assert.equal(f.ofertas.fase2.estado, 'si')
  assert.equal(f.busca.implementar[0].texto, 'Bot que responda mensajes')
  assert.equal(f.busca.objeciones.length, 1)
  assert.equal(f.llamadas[0].id, 'y')
  assert.ok(f.necesita.includes('Armar el plan de Fase 2'))
  assert.equal(f.desarrollo.tienePlan, false)
  assert.equal(f.desarrollo.proyeccion.estado, 'terminado')
})

test('fichaProyecto: en obra con roadmap, muestra bloqueos y lo que espera del cliente', () => {
  const plan = { weeks: [{ n: 1, tasks: [
    { id: 't1', text: 'Login', estado: 'terminada' },
    { id: 't2', text: 'Pagos', estado: 'bloqueada', bloqueo: { motivo: 'Falta cuenta de Stripe' } },
    { id: 't3', text: 'Subir logo', responsable: 'cliente' },
  ] }] }
  const f = fichaProyecto({ project: proy('a', 'desarrollo'), plan, pct: 33, ahora: AHORA })
  assert.equal(f.grupo, 'depende')
  assert.equal(f.desarrollo.tareas.total, 3)
  assert.equal(f.desarrollo.tareas.bloqueadas, 1)
  assert.equal(f.desarrollo.pendientesCliente.length, 1)
  assert.ok(f.necesita.some((n) => /tarea bloqueada/.test(n)))
  assert.ok(f.necesita.some((n) => /del cliente/.test(n)))
  assert.ok(f.necesita.includes('Terminar la Fase 1 (33%)'))
  assert.equal(f.ofertas.fase2.estado, 'no')
})

test('lo marcado a mano manda sobre lo calculado, y se puede volver a automático', () => {
  const base = { grupo: 'depende', stage: 'desarrollo', pct: 65 }
  const auto = ofertasDe(base)
  assert.equal(auto.fase2.estado, 'no')
  const si = ofertasDe({ ...base, manual: { fase2: { valor: 'si', motivo: 'ya lo está pensando' }, marketing: { valor: 'si', motivo: '' } } })
  assert.equal(si.fase2.estado, 'si')
  assert.equal(si.fase2.manual, true)
  assert.match(si.fase2.motivo, /posible: ya lo está pensando/)
  assert.equal(si.fase2.auto.estado, 'no')
  assert.equal(si.marketing.estado, 'si')
  assert.equal(si.resumen, 'Se puede ofrecer Fase 2 y plan de marketing')
  const vuelve = ofertasDe({ ...base, manual: { fase2: { valor: 'auto' } } })
  assert.equal(vuelve.fase2.estado, 'no')
  assert.equal(vuelve.fase2.manual, false)
  const no = ofertasDe({ grupo: 'listo', stage: 'plan', pct: 100, manual: { fase2: { valor: 'no', motivo: 'sin presupuesto' } } })
  assert.equal(no.fase2.estado, 'no')
  assert.match(no.fase2.motivo, /no por ahora: sin presupuesto/)
})

test('lo que ya está hecho no se pisa con una marca manual', () => {
  const o = ofertasDe({ grupo: 'en_fase2', stage: 'fase2', pct: 10, manual: { fase2: { valor: 'no' } } })
  assert.equal(o.fase2.estado, 'hecho')
})

test('Fase 3: aparece sólo cuando la Fase 2 ya está en marcha o cerrada', () => {
  assert.equal(ofertasDe({ grupo: 'listo', stage: 'plan', pct: 100 }).fase3, null)
  assert.equal(ofertasDe({ grupo: 'depende', stage: 'desarrollo', pct: 90 }).fase3, null)
  const enObra = ofertasDe({ grupo: 'en_fase2', stage: 'fase2', pct: 40 })
  assert.equal(enObra.fase3.estado, 'no')
  assert.match(enObra.fase3.motivo, /terminar la Fase 2 \(40%\)/)
  assert.equal(ofertasDe({ grupo: 'en_fase2', stage: 'fase2', pct: 85 }).fase3.estado, 'pronto')
  assert.equal(ofertasDe({ grupo: 'en_fase2', stage: 'fase2', pct: 40, manual: { fase3: { valor: 'si', motivo: 'ya pide más' } } }).fase3.estado, 'si')
  const cerradaF2 = ofertasDe({ grupo: 'listo', stage: 'plan', pct: 100, up: { fase2: { status: 'paga' } } })
  assert.equal(cerradaF2.fase3.estado, 'si')
})

test('las marcas manuales viajan por vistaFase2 y no se mezclan con las notas', () => {
  const entradas = [nuevaPosible({ projectId: 'a', offer: 'fase2', valor: 'si', motivo: 'ya lo piensa', now: new Date('2026-12-01T10:00:00Z') })]
  const { filas } = armar([proy('a', 'desarrollo')], entradas, () => 65)
  assert.equal(filas[0].ofertas.fase2.estado, 'si')
  assert.equal(filas[0].ofertas.fase2.manual, true)
  assert.equal(filas[0].nNotas, 0)
  const ficha = fichaProyecto({ project: proy('a', 'desarrollo'), entradas, pct: 65, ahora: AHORA })
  assert.equal(ficha.ofertas.fase2.estado, 'si')
  assert.equal(ficha.posibles.fase2.valor, 'si')
})

test('próximo paso: aparece en la fila, marca vencido y cuenta en el resumen y el CSV', () => {
  const entradas = [
    nuevoProximo({ projectId: 'a', texto: 'Presentar la propuesta', fecha: '2026-12-01', responsable: 'u1', quien: 'Nacho' }),
    nuevoProximo({ projectId: 'b', texto: 'Llamar', fecha: '2026-12-20', quien: 'Fede' }),
  ]
  const { filas, totales } = armar([proy('a', 'plan'), proy('b', 'plan'), proy('c', 'plan')], entradas)
  const por = Object.fromEntries(filas.map((f) => [f.id, f]))
  assert.equal(por.a.proximo.vencido, true)
  assert.equal(por.b.proximo.vencido, false)
  assert.equal(por.c.proximo, null)
  assert.equal(totales.vencidos, 1)
  const csv = tableroACsv(filas)
  assert.ok(csv.includes('Presentar la propuesta') && csv.includes('2026-12-01') && csv.includes('Nacho'))
})

test('Mantenimiento mensual: se ofrece a lo terminado que no lo paga; lo demás no', () => {
  assert.equal(ofertasDe({ grupo: 'listo', stage: 'free', pct: 100 }).mantenimiento.estado, 'si')
  assert.equal(ofertasDe({ grupo: 'listo', stage: 'finalizado', pct: 100 }).mantenimiento.estado, 'si')
  assert.equal(ofertasDe({ grupo: 'listo', stage: 'plan', pct: 100 }).mantenimiento.estado, 'hecho')
  assert.equal(ofertasDe({ grupo: 'listo', stage: 'anual', pct: 100 }).mantenimiento.estado, 'hecho')
  assert.equal(ofertasDe({ grupo: 'depende', stage: 'desarrollo', pct: 95 }).mantenimiento.estado, 'no')
  assert.equal(ofertasDe({ grupo: 'listo', stage: 'free', pct: 100, up: { plan: { status: 'paga' } } }).mantenimiento.estado, 'hecho')
  assert.equal(ofertasDe({ grupo: 'listo', stage: 'free', pct: 100, up: { plan: { status: 'no_quiere' } } }).mantenimiento.estado, 'no')
  const o = ofertasDe({ grupo: 'listo', stage: 'free', pct: 100 })
  assert.equal(o.resumen, 'Se puede ofrecer Fase 2, plan de marketing y mantenimiento mensual')
})

test('las fases elegidas a mano arman las columnas; lo sugerido no entra solo', () => {
  const entradas = [
    nuevaPosible({ projectId: 'a', offer: 'fase2', valor: 'si' }),
    nuevaPosible({ projectId: 'a', offer: 'marketing', valor: 'si' }),
    nuevaPosible({ projectId: 'c', offer: 'fase2', valor: 'auto' }),
  ]
  const { filas } = armar([proy('a', 'free'), proy('b', 'free'), proy('c', 'free')], entradas, () => 100)
  const por = Object.fromEntries(filas.map((f) => [f.id, f]))
  assert.deepEqual(por.a.asignadas, ['fase2', 'marketing'])
  assert.deepEqual(por.b.asignadas, [])
  assert.deepEqual(por.c.asignadas, [], 'un "auto" no cuenta como elegido')
  assert.ok(por.b.sugeridas.includes('fase2') && por.b.sugeridas.includes('mantenimiento'))
  assert.ok(!por.a.sugeridas.includes('fase2'), 'lo ya elegido deja de ser sugerencia')
  const cols = columnasPorFase(filas)
  assert.deepEqual(cols.fase2.map((f) => f.id), ['a'])
  assert.deepEqual(cols.marketing.map((f) => f.id), ['a'])
  assert.deepEqual(cols.sinAsignar.map((f) => f.id).sort(), ['b', 'c'])
  assert.deepEqual(cols.fase3, [])
  assert.deepEqual(cols.pre_fase2, [])
  assert.deepEqual(cols.pre_marketing, [])
  assert.equal(FASES.length, 6)
  const orden = FASES.map((x) => x.key)
  assert.ok(orden.indexOf('pre_fase2') === orden.indexOf('fase2') - 1, 'Pre Fase 2 va justo antes que la Fase 2')
  assert.ok(orden.indexOf('pre_marketing') === orden.indexOf('marketing') - 1, 'Pre marketing va justo antes que el marketing')
})

test('el CSV lleva las fases elegidas', () => {
  const entradas = [nuevaPosible({ projectId: 'a', offer: 'fase2', valor: 'si' }), nuevaPosible({ projectId: 'a', offer: 'mantenimiento', valor: 'si' })]
  const { filas } = armar([proy('a', 'free')], entradas, () => 100)
  assert.ok(tableroACsv(filas).includes('Fase 2 + Mantenimiento mensual'))
})

test('moverDeFase: soltar una tarjeta cambia de fase, copia con Alt y no hace nada en la misma columna', () => {
  assert.deepEqual(moverDeFase('sinAsignar', 'fase2'), { quitar: null, poner: 'fase2' })
  assert.deepEqual(moverDeFase('fase2', 'marketing'), { quitar: 'fase2', poner: 'marketing' })
  assert.deepEqual(moverDeFase('marketing', 'sinAsignar'), { quitar: 'marketing', poner: null })
  assert.deepEqual(moverDeFase('fase2', 'fase3', { copiar: true }), { quitar: null, poner: 'fase3' })
  assert.deepEqual(moverDeFase('fase2', 'fase2'), { quitar: null, poner: null })
  assert.deepEqual(moverDeFase('sinAsignar', 'sinAsignar'), { quitar: null, poner: null })
  assert.deepEqual(moverDeFase(undefined, 'fase2'), { quitar: null, poner: null })
})

test('lo que se presentó cuenta: una idea presentada pasa la etapa del upsell a "presentada"', () => {
  const idea = (estado) => ({ ...nuevaIdea({ projectId: 'a', text: 'Bot de WhatsApp' }), estado })
  const sola = armar([proy('a', 'free')], [idea('pensada')], () => 100).filas[0]
  assert.equal(sola.etapa, 'sin_hablar', 'una idea solo pensada no cuenta como presentada')
  assert.equal(sola.nIdeasPresentadas, 0)
  for (const e of ['presentada', 'si', 'no']) {
    const f = armar([proy('a', 'free')], [idea(e)], () => 100).filas[0]
    assert.equal(f.etapa, 'presentada', e)
    assert.equal(f.nIdeasPresentadas, 1)
  }
  const cerrada = armar([proy('a', 'free', { upsell: { entries: [{ id: 'u', offer: 'fase2', status: 'paga', at: '2026-11-28T10:00:00Z', payDay: '2026-11-30T10:00:00Z' }] } })], [idea('presentada')], () => 100).filas[0]
  assert.equal(cerrada.etapa, 'cerrada', 'lo cerrado manda sobre lo presentado')
})

const opp = (projectId, offer, monto, mes, estado = 'abierta') => nuevaOportunidad({ projectId, offer, monto, mes, estado })
const enFase = (projectId, offer) => nuevaPosible({ projectId, offer, valor: 'si' })

test('oportunidad: se normaliza (monto entero, mes válido, estado) y una por proyecto y fase', async () => {
  const { normalizarEntrada, vistaFase2 } = await import('../src/lib/fase2.js')
  const o = nuevaOportunidad({ projectId: 'p1', offer: 'fase2', monto: 10000.6, mes: '2026-12' })
  assert.equal(o.id, 'oportunidad-p1-fase2')
  const n = normalizarEntrada(o)
  assert.equal(n.monto, 10001)
  assert.equal(n.mes, '2026-12')
  assert.equal(n.estado, 'abierta')
  assert.equal(normalizarEntrada({ ...o, mes: '2026-13' }).mes, '', 'un mes inválido se descarta')
  assert.equal(normalizarEntrada({ ...o, mes: 'diciembre' }).mes, '')
  assert.equal(normalizarEntrada({ ...o, monto: -5 }).monto, 0)
  assert.equal(normalizarEntrada({ ...o, monto: 'mucho' }).monto, 0)
  assert.equal(normalizarEntrada({ ...o, estado: 'quizás' }).estado, 'abierta')
  assert.equal(normalizarEntrada({ ...o, offer: 'otra' }), null)
  const v = vistaFase2([o, opp('p1', 'marketing', 2000, '2026-12')], 'p1')
  assert.equal(v.oportunidades.fase2.monto, 10001)
  assert.equal(v.oportunidades.marketing.monto, 2000)
  assert.equal(v.entradas.length, 0, 'no se mezcla con las notas')
})

test('totales: suman por mes y por estado, sólo en las fases en que está el proyecto', () => {
  const entradas = [
    enFase('a', 'fase2'), opp('a', 'fase2', 10000, '2026-12'),
    enFase('a', 'marketing'), opp('a', 'marketing', 2000, '2027-01'),
    enFase('b', 'fase2'), opp('b', 'fase2', 8000, '2026-12', 'ganada'),
    enFase('c', 'fase2'), opp('c', 'fase2', 5000, '2026-12', 'perdida'),
    opp('d', 'fase2', 99999, '2026-12'), // d no está metido en Fase 2: no cuenta
    enFase('e', 'fase3'), // sin precio
  ]
  const { filas } = armar([proy('a', 'free'), proy('b', 'free'), proy('c', 'free'), proy('d', 'free'), proy('e', 'free')], entradas, () => 100)
  const dic = totalesOportunidad(filas, { mes: '2026-12' })
  assert.equal(dic.abierta, 10000)
  assert.equal(dic.ganada, 8000)
  assert.equal(dic.perdida, 5000)
  assert.equal(dic.propuestas, 3)
  assert.equal(dic.porFase.fase2.abierta, 10000)
  assert.equal(dic.porFase.marketing.abierta, 0)
  const ene = totalesOportunidad(filas, { mes: '2027-01' })
  assert.equal(ene.abierta, 2000)
  assert.equal(ene.porFase.marketing.propuestas, 1)
  const todo = totalesOportunidad(filas)
  assert.equal(todo.abierta, 12000)
  assert.equal(todo.propuestas, 4)
})

test('los proyectos sin mes se cuentan en "sin"', () => {
  const entradas = [enFase('a', 'fase2'), opp('a', 'fase2', 3000, '')]
  const { filas } = armar([proy('a', 'free')], entradas, () => 100)
  assert.equal(totalesOportunidad(filas, { mes: 'sin' }).abierta, 3000)
  assert.equal(totalesOportunidad(filas, { mes: '2026-12' }).abierta, 0)
})

test('columnas con filtro de mes: cada tarjeta aparece en las fases cuyo mes coincide', () => {
  const entradas = [
    enFase('a', 'fase2'), opp('a', 'fase2', 10000, '2026-12'),
    enFase('a', 'marketing'), opp('a', 'marketing', 2000, '2027-01'),
    enFase('b', 'fase2'),
  ]
  const { filas } = armar([proy('a', 'free'), proy('b', 'free'), proy('c', 'free')], entradas, () => 100)
  const todos = columnasPorFase(filas)
  assert.deepEqual(todos.fase2.map((f) => f.id).sort(), ['a', 'b'])
  assert.deepEqual(todos.sinAsignar.map((f) => f.id), ['c'])
  const dic = columnasPorFase(filas, { mes: '2026-12' })
  assert.deepEqual(dic.fase2.map((f) => f.id), ['a'])
  assert.deepEqual(dic.marketing, [])
  assert.deepEqual(dic.sinAsignar, [], 'sin asignar no tiene mes')
  const ene = columnasPorFase(filas, { mes: '2027-01' })
  assert.deepEqual(ene.marketing.map((f) => f.id), ['a'])
  const sin = columnasPorFase(filas, { mes: 'sin' })
  assert.deepEqual(sin.fase2.map((f) => f.id), ['b'])
  assert.deepEqual(sin.sinAsignar.map((f) => f.id), ['c'])
})

test('mesesDisponibles: los que tienen propuesta más el actual y los 5 siguientes, ordenados', () => {
  const entradas = [enFase('a', 'fase2'), opp('a', 'fase2', 1, '2026-09'), enFase('a', 'marketing'), opp('a', 'marketing', 1, '2027-08')]
  const { filas } = armar([proy('a', 'free')], entradas, () => 100)
  const ms = mesesDisponibles(filas, new Date('2026-12-02T12:00:00'))
  assert.equal(mesDe(new Date('2026-12-02T12:00:00')), '2026-12')
  assert.deepEqual(ms, ['2026-09', '2026-12', '2027-01', '2027-02', '2027-03', '2027-04', '2027-05', '2027-08'])
})

test('el CSV trae las oportunidades de las fases elegidas', () => {
  const entradas = [enFase('a', 'fase2'), opp('a', 'fase2', 10000, '2026-12', 'ganada'), opp('a', 'marketing', 500, '2026-12')]
  const { filas } = armar([proy('a', 'free')], entradas, () => 100)
  const csv = tableroACsv(filas)
  assert.ok(csv.includes('Fase 2 USD 10000 · 2026-12 · ganada'))
  assert.ok(!csv.includes('USD 500 '), 'no cuenta la de una fase en la que no está metido')
})

test('oferta escrita: una por proyecto, se normaliza y no se mezcla con las notas', async () => {
  const { normalizarEntrada, vistaFase2 } = await import('../src/lib/fase2.js')
  const o = nuevaOferta({ projectId: 'p1', campos: { necesita: ' Ahorrar tiempo ', oferta: 'Bot de WhatsApp', beneficios: 'Responde solo\nAgenda llamadas' } })
  assert.equal(o.id, 'oferta-p1')
  const n = normalizarEntrada(o)
  assert.equal(n.tipo, 'oferta')
  assert.equal(n.necesita, 'Ahorrar tiempo')
  assert.equal(n.vision, '')
  assert.equal(normalizarEntrada(nuevaOferta({ projectId: 'p1', campos: {} })), null, 'sin nada escrito no existe')
  const v = vistaFase2([o, { id: 'n1', projectId: 'p1', kind: 'nota', text: 'una nota', at: '2026-12-01T10:00:00Z' }], 'p1')
  assert.equal(v.oferta.oferta, 'Bot de WhatsApp')
  assert.equal(v.entradas.length, 1)
})

test('la fila trae la oferta escrita', () => {
  const entradas = [nuevaOferta({ projectId: 'a', campos: { oferta: 'Bot' } }), nuevaPosible({ projectId: 'a', offer: 'fase2', valor: 'si' }), nuevaPosible({ projectId: 'b', offer: 'fase2', valor: 'si' })]
  const { filas } = armar([proy('a', 'desarrollo'), proy('b', 'free'), proy('c', 'desarrollo')], entradas, (p) => (p.id === 'a' ? 94 : 100))
  const por = Object.fromEntries(filas.map((f) => [f.id, f]))
  assert.equal(por.a.miOferta.oferta, 'Bot')
  assert.equal(por.b.miOferta, null)
})

test('ofertaComoTexto arma el texto con beneficios y precios', () => {
  const t = ofertaComoTexto({ necesita: 'Ahorrar tiempo', vision: 'Vender más', oferta: 'Bot de ventas', beneficios: '- Responde solo\n• Agenda llamadas\n\n' }, { cliente: 'Doggy', precios: [{ fase: 'Fase 2', monto: 2500, mes: '2026-12' }, { fase: 'Marketing', monto: 0, mes: '' }] })
  assert.ok(t.startsWith('Oferta para Doggy'))
  assert.ok(t.includes('Su problema:\nAhorrar tiempo'))
  assert.ok(t.includes('- Responde solo\n- Agenda llamadas'))
  assert.ok(t.includes('Precio (Fase 2): USD 2.500 · 2026-12'))
  assert.ok(!t.includes('Marketing'), 'sin monto no se lista')
  assert.equal(ofertaComoTexto(null), '')
})

test('rellenarOferta llena sólo lo vacío y nunca pisa lo que escribió la persona', () => {
  const actual = { necesita: 'Lo escribí yo', vision: '', oferta: '   ', beneficios: '' }
  const borrador = { necesita: 'La IA dice otra cosa', vision: 'Vender más', oferta: 'Bot de ventas', beneficios: 'Responde solo\nAgenda llamadas' }
  const { campos, llenados } = rellenarOferta(actual, borrador)
  assert.equal(campos.necesita, 'Lo escribí yo')
  assert.equal(campos.vision, 'Vender más')
  assert.equal(campos.oferta, 'Bot de ventas', 'un campo con solo espacios cuenta como vacío')
  assert.equal(campos.beneficios, 'Responde solo\nAgenda llamadas')
  assert.deepEqual(llenados, ['vision', 'oferta', 'beneficios'])
  const nada = rellenarOferta({ necesita: 'a', vision: 'b', oferta: 'c', beneficios: 'd' }, borrador)
  assert.deepEqual(nada.llenados, [])
  assert.equal(nada.campos.oferta, 'c')
  assert.deepEqual(rellenarOferta(null, null).campos, { necesita: '', vision: '', oferta: '', beneficios: '' })
})

test('los proyectos en Pre Fase 2 y Pre marketing van a su columna y salen de "Sin asignar"', () => {
  const entradas = [nuevaPosible({ projectId: 'a', offer: 'pre_fase2', valor: 'si' }), nuevaPosible({ projectId: 'b', offer: 'pre_marketing', valor: 'si' })]
  const { filas } = armar([proy('a', 'free'), proy('b', 'free'), proy('c', 'free')], entradas, () => 100)
  const cols = columnasPorFase(filas)
  assert.deepEqual(cols.pre_fase2.map((f) => f.id), ['a'])
  assert.deepEqual(cols.pre_marketing.map((f) => f.id), ['b'])
  assert.deepEqual(cols.sinAsignar.map((f) => f.id), ['c'])
  assert.deepEqual(moverDeFase('pre_fase2', 'fase2'), { quitar: 'pre_fase2', poner: 'fase2' })
  assert.deepEqual(moverDeFase('pre_marketing', 'marketing'), { quitar: 'pre_marketing', poner: 'marketing' })
})
