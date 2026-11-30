import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  normalizarPropuesta, normalizarTrabajo, mapaVisible, preguntasVisibles, guionProximaCall, guionComoTexto,
  listaParaOfertar, sumarVersion, evaluacionVigente, idsDePreguntas, propuestaDeIA, textoDelPM, textoParaEvaluar,
  normalizarEntrada,
  vistaTablero,
} from '../src/lib/fase2.js'

const irowing = () => normalizarPropuesta({
  estado: 'lista',
  generadoAt: '2026-11-30T15:00:00Z',
  deseo: { cadena: [{ texto: 'Conexión con Strava', cita: 'quiere conectarla con Strava' }, { texto: 'Que más remeros usen la app', cita: '' }], fondo: { texto: 'Vivir de su coaching con alumnos de todo el mundo', cita: 'llegar a la mayor cantidad de personas' }, certeza: 'medio' },
  situacion: {
    A: { texto: 'Entrena solo en persona, a unos 20 chicos', cita: 'tengo 20 chicos', estado: 'ok' },
    B: { texto: 'Da clases online a remeros de otros lugares', cita: 'gente de todo el mundo', estado: 'ok' },
    C: { texto: 'Sigue con los mismos 20 chicos', cita: '', estado: 'deducido' },
  },
  preguntas: [
    { id: 'q1', pregunta: 'Si esto sale bien, ¿cómo te imaginás en un año?', porQue: 'Habló de crecer pero no de cómo se ve', paraQue: 'B', prioridad: 'alta' },
    { id: 'q2', pregunta: '¿Quién decide la inversión?', porQue: 'No sabemos', paraQue: 'decision', prioridad: 'media' },
    { id: 'q3', pregunta: '¿Qué probaste antes?', porQue: 'No lo contó', paraQue: 'objecion', prioridad: 'baja' },
  ],
  queVender: [{ id: 'x', titulo: 'Plan anual de marketing', paraQue: 'Que lo conozcan remeros de todo el mundo', precioUsd: 10000 }],
})

test('la propuesta normaliza deseo, A/B/C y preguntas con valores inválidos', () => {
  const p = normalizarPropuesta({ deseo: { certeza: 'altisimo', fondo: 'texto suelto' }, situacion: { A: { texto: 'Hoy algo', estado: 'raro' }, B: null }, preguntas: [{ pregunta: '' }, { pregunta: 'Una', prioridad: 'urgente', paraQue: 'x' }] })
  assert.equal(p.deseo.certeza, 'bajo')
  assert.equal(p.deseo.fondo.texto, '')
  assert.equal(p.situacion.A.estado, 'deducido')
  assert.equal(p.situacion.B.estado, 'falta')
  assert.equal(p.preguntas.length, 1)
  assert.equal(p.preguntas[0].prioridad, 'media')
  assert.equal(p.preguntas[0].paraQue, 'oferta')
  assert.equal(normalizarPropuesta(null).preguntas.length, 0)
  assert.equal(irowing().queVender[0].paraQue, 'Que lo conozcan remeros de todo el mundo')
})

test('lo que corrigió el PM le gana a la IA y sobrevive al store', () => {
  const fila = normalizarEntrada({ id: 'tablero-p1', projectId: 'p1', kind: 'tablero', editado: { B: { texto: 'Es reconocido en el mundo del remo', by: 'u1' }, A: { texto: '' } }, decisiones: { q1: { estado: 'la_se', respuesta: 'Mil alumnos' }, 'mal id!': { estado: 'la_se' }, q2: { estado: 'cualquiera' } } })
  assert.equal(fila.kind, 'tablero')
  assert.deepEqual(Object.keys(fila.editado), ['B'])
  assert.deepEqual(Object.keys(fila.decisiones), ['q1'])
  const m = mapaVisible(irowing(), fila)
  assert.equal(m.situacion.B.texto, 'Es reconocido en el mundo del remo')
  assert.equal(m.situacion.B.editado.by, 'u1')
  assert.equal(m.situacion.A.texto, 'Entrena solo en persona, a unos 20 chicos')
  assert.match(textoDelPM(irowing(), fila), /confirmado por el PM: Es reconocido/)
  assert.match(textoDelPM(irowing(), fila), /ya lo sabe: Mil alumnos/)
})

test('preguntas: decisiones del PM, guion y respondidas por una call', () => {
  const p = irowing()
  p.preguntas[2] = { ...p.preguntas[2], respondida: true, respuesta: 'Probó con Instagram', cita: 'probé Instagram' }
  const t = normalizarTrabajo({ decisiones: { q1: { estado: 'preguntar' }, q2: { estado: 'preguntar' } } })
  assert.deepEqual(preguntasVisibles(p, t).map((q) => q.estado), ['preguntar', 'preguntar', 'respondida'])
  const g = guionProximaCall({ ...p, siguientePaso: 'Entender su visión' }, normalizarTrabajo({ decisiones: { q2: { estado: 'preguntar' }, q1: { estado: 'preguntar' } } }))
  assert.deepEqual(g.preguntas.map((q) => q.id), ['q1', 'q2'])
  assert.equal(g.duracionMin, 30)
  assert.match(guionComoTexto(g, 'iRowing'), /Objetivo: Entender su visión\n\n1\. Si esto sale bien/)
  assert.equal(guionProximaCall(p, normalizarTrabajo(null)), null)
})

test('¿lista para ofertar? avisa qué falta sin bloquear', () => {
  const p = irowing()
  assert.equal(listaParaOfertar(null).estado, 'falta_info')
  const v = listaParaOfertar(p, normalizarTrabajo(null), 2)
  assert.equal(v.estado, 'falta_info')
  assert.equal(v.calls, 2)
  assert.match(v.faltantes.join(), /1 pregunta clave/)
  const t = normalizarTrabajo({ decisiones: { q1: { estado: 'la_se', respuesta: 'x' } } })
  assert.equal(listaParaOfertar(p, t).estado, 'casi')
  const todo = normalizarTrabajo({ editado: { C: { texto: 'Sigue igual' }, fondo: { texto: 'Vivir del coaching' } }, decisiones: { q1: { estado: 'la_se', respuesta: 'x' }, q2: { estado: 'descartada' }, q3: { estado: 'descartada' } } })
  assert.equal(listaParaOfertar(p, todo).estado, 'lista')
})

test('cada evaluación queda con su versión y se marca vieja si cambia la oferta o el mapa', () => {
  const p = irowing()
  const ev = { veredicto: 'casi', resumen: 'Bien', ecuacion: { resultado: { puntaje: 4, porque: 'a' }, tiempo: { puntaje: 9 } } }
  let t = normalizarTrabajo({ oferta: { texto: 'Plan anual', precioUsd: 10000, formaDePago: '3 cuotas' } })
  t = sumarVersion(t, { oferta: t.oferta, evaluacion: ev, basadaEn: p.generadoAt, now: new Date('2026-11-30T16:00:00Z') })
  t = sumarVersion(t, { oferta: t.oferta, evaluacion: { ...ev, veredicto: 'irresistible' }, basadaEn: p.generadoAt })
  assert.equal(t.versiones.length, 1)
  assert.equal(t.versiones[0].evaluacion.veredicto, 'irresistible')
  assert.equal(t.versiones[0].evaluacion.ecuacion.tiempo.puntaje, null)
  assert.equal(evaluacionVigente(t, p).desactualizada, false)
  const otra = { ...t, oferta: { ...t.oferta, precioUsd: 8000 } }
  assert.equal(evaluacionVigente(otra, p).desactualizada, true)
  assert.equal(evaluacionVigente(t, { ...p, generadoAt: '2026-12-02T10:00:00Z' }).desactualizada, true)
  const t2 = sumarVersion(otra, { oferta: otra.oferta, evaluacion: ev, basadaEn: p.generadoAt })
  assert.equal(t2.versiones.length, 2)
  assert.equal(t2.versiones[1].n, 2)
  assert.equal(normalizarTrabajo(JSON.parse(JSON.stringify(t2))).versiones.length, 2)
  assert.equal(normalizarTrabajo({ versiones: [{ texto: '' }, { texto: 'x', evaluacion: { veredicto: 'nope' } }] }).versiones[0].evaluacion, null)
})

test('las preguntas que la IA reconoce conservan su id y lo decidido', () => {
  let n = 0
  const ids = idsDePreguntas([{ idPrevio: 'q1', pregunta: 'a' }, { idPrevio: 'q1', pregunta: 'b' }, { idPrevio: 'inventado', pregunta: 'c' }], [{ id: 'q1' }], () => `nuevo-${++n}`)
  assert.equal(ids[0].id, 'q1')
  assert.notEqual(ids[1].id, 'q1')
  assert.ok(!('idPrevio' in ids[0]))
  const p = propuestaDeIA({ queVender: [{ titulo: 'Algo' }], preguntas: [{ idPrevio: 'q1', pregunta: 'Sigue', respondida: true, respuesta: 'Sí' }] }, { previas: [{ id: 'q1' }], nuevoId: () => 'abc' })
  assert.equal(p.preguntas[0].id, 'q1')
  assert.equal(p.preguntas[0].respondida, true)
})

test('el pedido para evaluar lleva el mapa, lo que falta y la oferta', () => {
  const t = normalizarTrabajo({ editado: { A: { texto: 'Hoy da clases en el club' } } })
  const s = textoParaEvaluar(irowing(), t, { texto: 'Plan anual de contenido', precioUsd: 10000, formaDePago: '3 cuotas' })
  assert.match(s, /Conexión con Strava → ¿para qué\? → Que más remeros usen la app → ¿para qué\? → Vivir de su coaching/)
  assert.match(s, /A · Hoy: Hoy da clases en el club/)
  assert.match(s, /C · Estancado: Sigue con los mismos 20 chicos \(deducido\)/)
  assert.match(s, /\(alta\) Si esto sale bien/)
  assert.match(s, /USD 10\.000 · 3 cuotas/)
})

test('una propuesta de antes, sin deseo ni preguntas, pide actualizarse', () => {
  const vieja = { id: 'propuesta-p1', projectId: 'p1', kind: 'propuesta', estado: 'lista', queVender: [{ titulo: 'Algo' }] }
  assert.equal(vistaTablero([vieja], 'p1').sinMapa, true)
  assert.equal(vistaTablero([{ ...irowing(), id: 'propuesta-p1', projectId: 'p1', kind: 'propuesta' }], 'p1').sinMapa, false)
})
