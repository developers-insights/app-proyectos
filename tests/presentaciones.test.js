import { test } from 'node:test'
import assert from 'node:assert/strict'
import { normalizarEntradaStore, esNotaComun } from '../src/lib/fase2.js'
import {
  RAIZ, borradorPresentacion, normalizarPresentacion, presentaciones, layoutArbol, pasosPresentacion, camara,
  agregarHijo, borrarNodo, moverNodo, reordenar, cambiarNodo, sugerenciasPresentacion, imagenValida, demoValida, hijosDe,
} from '../src/lib/presentaciones.js'

const AHORA = new Date('2026-12-03T12:00:00Z')
const proyecto = { id: 'p1', name: 'App Evoria', client: 'Evoria' }
const propuesta = {
  id: 'p1', projectId: 'p1', kind: 'propuesta', estado: 'lista',
  deseo: { fondo: { texto: 'Duplicar las ventas sin sumar gente' } },
  situacion: { A: { texto: 'Todo a mano en planillas' }, B: { texto: 'Ventas automáticas' } },
  queVender: [
    { titulo: 'Cobros online', porQue: 'Pierde ventas', incluye: ['Checkout', 'Recordatorios'] },
    { titulo: 'Panel de métricas', incluye: ['Tablero diario'] },
    { titulo: 'Sacado', quitado: true },
  ],
  siguientePaso: 'Arrancamos el lunes',
}

test('una presentación nueva arranca sólo con el objetivo (el deseo de fondo) y lo de hoy', () => {
  const p = borradorPresentacion({ project: proyecto, items: [propuesta], now: AHORA })
  assert.equal(p.tipo, 'presentacion')
  assert.equal(p.text, '')
  assert.equal(p.titulo, 'Evoria · Fase 2')
  assert.equal(p.objetivo, 'Duplicar las ventas sin sumar gente')
  assert.equal(p.hoy, 'Todo a mano en planillas')
  assert.equal(p.nodos.length, 1)
  assert.equal(p.cierre, 'Arrancamos el lunes')
})

test('armada con la Fase 2: cada cosa a vender es una rama y lo que incluye cuelga de ella', () => {
  const p = borradorPresentacion({ project: proyecto, items: [propuesta], conRamas: true, now: AHORA })
  const ramas = hijosDe(p.nodos, RAIZ)
  assert.deepEqual(ramas.map((r) => r.titulo), ['Cobros online', 'Panel de métricas'])
  assert.deepEqual(hijosDe(p.nodos, ramas[0].id).map((c) => c.titulo), ['Checkout', 'Recordatorios'])
  assert.ok(p.nodos.every((n) => Number.isFinite(n.x) && Number.isFinite(n.y)))
})

test('la versión vieja (ramas con cómo) se lee como árbol', () => {
  const p = normalizarPresentacion({ id: 'x', projectId: 'p1', objetivo: 'Crecer', ramas: [{ id: 'r1', titulo: 'Ventas', comos: [{ id: 'c1', titulo: 'Checkout' }] }] })
  assert.equal(p.objetivo, 'Crecer')
  assert.equal(p.nodos.find((n) => n.id === 'c1').padre, 'r1')
  assert.equal(p.nodos.find((n) => n.id === 'r1').padre, RAIZ)
})

test('sobrevive al store de Fase 2, no es nota común y lo borrado no se lista', () => {
  const p = borradorPresentacion({ project: proyecto, items: [propuesta], conRamas: true, now: AHORA })
  const guardada = normalizarEntradaStore(JSON.parse(JSON.stringify(p)))
  assert.equal(esNotaComun(guardada), false)
  const [vuelta] = presentaciones([guardada])
  assert.deepEqual(vuelta.nodos, p.nodos)
  assert.equal(presentaciones([{ ...guardada, deletedAt: AHORA.toISOString() }]).length, 0)
})

test('editar el árbol: sumar, mover, reordenar, borrar con sus hijos; sin ciclos ni huérfanos', () => {
  let a = { nodos: borradorPresentacion({ project: proyecto, now: AHORA }).nodos }
  a = agregarHijo(a, RAIZ, { id: 'a', titulo: 'A' })
  a = agregarHijo(a, RAIZ, { id: 'b', titulo: 'B' })
  a = agregarHijo(a, 'a', { id: 'a1', titulo: 'A1' })
  assert.deepEqual(hijosDe(a.nodos, RAIZ).map((n) => n.id), ['a', 'b'])
  a = reordenar(a, 'b', -1)
  assert.deepEqual(hijosDe(a.nodos, RAIZ).map((n) => n.id), ['b', 'a'])
  assert.equal(moverNodo(a, 'a', 'a1'), a, 'no se cuelga de un descendiente')
  a = moverNodo(a, 'a1', 'b')
  assert.equal(a.nodos.find((n) => n.id === 'a1').padre, 'b')
  a = borrarNodo(a, 'b')
  assert.deepEqual(a.nodos.map((n) => n.id).sort(), ['a', RAIZ].sort())
  assert.equal(borrarNodo(a, RAIZ), a)
  const p = normalizarPresentacion({ projectId: 'p1', nodos: [...a.nodos, { id: 'h', padre: 'nadie', titulo: 'Huérfano', x: 0, y: 0 }] })
  assert.equal(p.nodos.some((n) => n.id === 'h'), false)
  const c = cambiarNodo(a, 'a', { titulo: 'Nuevo', padre: 'x' })
  assert.equal(c.nodos.find((n) => n.id === 'a').padre, RAIZ)
})

test('imágenes y demos: sólo rutas del bucket, https, data chicas y links http(s)', () => {
  assert.equal(imagenValida('p1/abc.webp'), 'p1/abc.webp')
  assert.equal(imagenValida('https://x.com/a.png'), 'https://x.com/a.png')
  assert.equal(imagenValida('javascript:alert(1)'), '')
  assert.equal(demoValida('javascript:alert(1)'), '')
  assert.equal(demoValida('https://irowing.app'), 'https://irowing.app/')
})

test('el guion: objetivo, cada rama, hojas juntas, reverso y demo suman pasos; cierra con mapa y valor', () => {
  let a = { nodos: borradorPresentacion({ project: proyecto, now: AHORA }).nodos }
  a = agregarHijo(a, RAIZ, { id: 'r1', titulo: 'Ventas' })
  a = agregarHijo(a, 'r1', { id: 'h1', titulo: 'Checkout' })
  a = agregarHijo(a, 'r1', { id: 'h2', titulo: 'Recordatorios' })
  a = agregarHijo(a, RAIZ, { id: 'r2', titulo: 'Landing', reverso: 'La sorpresa', demo: 'https://demo.insights.app' })
  const p = normalizarPresentacion({ projectId: 'p1', hoy: 'Hoy', nodos: a.nodos })
  const pasos = pasosPresentacion(p)
  assert.deepEqual(pasos.map((x) => x.tipo), ['portada', 'hoy', 'objetivo', 'nodo', 'grupo', 'nodo', 'girar', 'demo', 'mapa', 'valor'])
  assert.deepEqual(pasos.at(-1).girados, ['r2'])
  const c = camara(layoutArbol(p), null, 1600, 900)
  assert.ok(c.s > 0 && c.s < 1.2)
})

test('sugerencias: objetivo, calls (sin las que no gustaron), ideas, lo que se propuso vender y demos', () => {
  const reuniones = [{ callId: 'c1', titulo: 'Kickoff', at: '', semillas: [
    { id: 's1', texto: 'Cobrar online', cita: 'perdemos ventas', reaccion: '' },
    { id: 's2', texto: 'App de remo', cita: '', reaccion: 'gusto' },
    { id: 's3', texto: 'No va', cita: '', reaccion: 'no_gusto' },
  ] }]
  const s = sugerenciasPresentacion({ items: [propuesta, { id: 'i1', projectId: 'p1', kind: 'nota', tipo: 'idea', text: 'Ranking de remeros', estado: 'pensada' }], projectId: 'p1', reuniones, demos: [{ titulo: 'Landing', url: 'https://x.app' }, { url: 'javascript:1' }] })
  assert.deepEqual(s.objetivos, ['Duplicar las ventas sin sumar gente', 'Ventas automáticas'])
  assert.deepEqual(s.calls[0].items.map((x) => x.texto), ['App de remo', 'Cobrar online'])
  assert.deepEqual(s.ideas.map((x) => x.texto), ['Ranking de remeros'])
  assert.deepEqual(s.vender.map((x) => x.texto), ['Cobros online', 'Panel de métricas'])
  assert.deepEqual(s.demos.map((x) => x.url), ['https://x.app/'])
})

test('el cuadro crece con el texto: nunca se corta', async () => {
  const { tamano, sePisan } = await import('../src/lib/presentaciones.js')
  const corto = tamano({ titulo: 'Hola' }, 1)
  const largo = tamano({ titulo: 'Un asistente que contesta y agenda en WhatsApp e Instagram', detalle: 'Como lo haría Karol, a cualquier hora, en WhatsApp e Instagram. Que les lleguen los links y las fotos al instante.' }, 1)
  assert.equal(corto.h, 150)
  assert.ok(largo.h > corto.h + 40, `alto ${largo.h}`)
  const reverso = tamano({ titulo: 'x', reverso: 'a '.repeat(140) }, 2)
  assert.ok(reverso.h > 200, `alto con reverso ${reverso.h}`)
  const a = { id: 'raiz', padre: null, titulo: 'Objetivo', x: 0, y: 0 }
  assert.equal(sePisan([a, { id: 'b', padre: 'raiz', titulo: 'b', x: 1000, y: 0 }]), false)
  assert.equal(sePisan([a, { id: 'b', padre: 'raiz', titulo: 'b', x: 100, y: 100 }]), true)
})
