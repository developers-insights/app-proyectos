/*
 * Presentaciones guiadas (pedido de Nacho, 03/12): en vez de slides, un árbol. En el centro el objetivo del
 * cliente; de ahí salen las ramas ("para llegar ahí hay que…") y de cada rama sus cuadros, tan hondo como
 * haga falta. Se edita como un Miro (src/presentaciones/Lienzo.jsx) y se presenta paso a paso: la cámara viaja
 * de cuadro en cuadro, los cuadros con "reverso" se dan vuelta, y cierra con el mapa entero y la ecuación de
 * valor (Hormozi): mucho resultado y certeza, poco tiempo y cero esfuerzo para el cliente (done for you).
 *
 * Vive en project_fase2 como una nota con tipo 'presentacion' (sin `text`, así no viaja a la IA ni se
 * mezcla con las notas comunes): no hace falta tocar la base. Puro y sin React: lo usan la pantalla
 * Presentaciones y tests/presentaciones.test.js.
 *
 * El árbol es una lista plana `nodos` ({ id, padre, titulo, detalle, imagen, reverso, demo, pieza, efecto, estilo, x, y });
 * `pieza` es la landing / app / dashboard / mail / WhatsApp que se muestra en vivo (src/lib/piezas.js).
 * la raíz tiene id 'raiz' y es el objetivo. x/y es la esquina de arriba a la izquierda del cuadro, en px del
 * lienzo. Las presentaciones de la primera versión (ramas[].comos[]) se pasan a nodos al leerlas.
 */

import { idNuevo, mapaVisible, normalizarPropuesta, normalizarTrabajo } from './fase2.js'
import { normalizarPieza } from './piezas.js'

export const RONDAS_PRESENTACION = [
  { key: 'fase2', label: 'Fase 2' },
  { key: 'fase3', label: 'Fase 3' },
  { key: 'otra', label: 'Otra' },
]
export const EFECTOS = [
  { key: 'aparecer', label: 'Aparecer' },
  { key: 'zoom', label: 'Zoom' },
  { key: 'girar', label: 'Girar' },
  { key: 'caer', label: 'Caer' },
  { key: 'desenfoque', label: 'Desenfoque' },
]
export const ESTILOS = ['normal', 'destacado', 'suave']
export const MAX_NODOS = 60
export const MAX_NIVEL = 5
export const ESFUERZO_DFY = 'Cero. Lo hacemos nosotros: done for you.'
export const RAIZ = 'raiz'

const clip = (s, n) => (typeof s === 'string' ? s.replace(/\s+/g, ' ').trim().slice(0, n) : '')
const largo = (s, n) => (typeof s === 'string' ? s.replace(/\r/g, '').trim().slice(0, n) : '')
const iso = (v) => { const t = Date.parse(v || ''); return Number.isFinite(t) ? new Date(t).toISOString() : '' }
const ID_OK = /^[A-Za-z0-9_-]{1,80}$/
const idDe = (v) => (typeof v === 'string' && ID_OK.test(v) ? v : idNuevo())
const num = (v) => (Number.isFinite(Number(v)) && v !== null && v !== '' ? Math.round(Number(v)) : null)

/** Una imagen es la ruta en el bucket de logos (proyecto/archivo.webp), un https o, sin base, un data: chico. */
export function imagenValida(v) {
  if (typeof v !== 'string' || !v) return ''
  if (/^[A-Za-z0-9_-]{1,80}\/[A-Za-z0-9_.-]{1,120}$/.test(v)) return v
  if (/^https:\/\/[^\s"'<>]{1,1500}$/.test(v)) return v
  if (/^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(v) && v.length < 700000) return v
  return ''
}

/** Una demo en vivo (la landing o el MVP que se ofrece): sólo http(s). */
export function demoValida(v) {
  if (typeof v !== 'string' || !v.trim()) return ''
  try {
    const u = new URL(v.trim())
    return (u.protocol === 'https:' || u.protocol === 'http:') && u.href.length <= 1500 ? u.href : ''
  } catch { return '' }
}

/* ───────────────────────── Tamaños: fijos, así la cámara y las líneas cuadran ───────────────────────── */

export function nivelDe(nodos, id) {
  const porId = new Map(nodos.map((n) => [n.id, n]))
  let n = porId.get(id)
  let k = 0
  while (n && n.padre && k < 20) { n = porId.get(n.padre); k++ }
  return k
}

/*
 * Pedido de Nacho (15/12): ningún cuadro puede cortar su texto. El alto ya no es fijo: sale de medir el
 * título, el detalle y el reverso con las mismas letras que usa Tarjeta.jsx (CSS_TARJETA), y el cuadro crece
 * lo que haga falta. En el navegador se mide de verdad (canvas); en node (tests) se estima de más.
 * Mantener en sintonía con CSS_TARJETA: anchos, paddings, tamaños de letra e interlineados.
 */
const SF_MEDIR = `-apple-system,BlinkMacSystemFont,'SF Pro Display','SF Pro Text','Helvetica Neue',Arial,sans-serif`
const MEDIDAS = [
  // w: ancho del cuadro · px/py: padding del texto · t/d: título y detalle (letra, peso, interlineado) · arriba: etiqueta "Objetivo" / número
  { w: 440, px: 26, py: 20, gap: 6, arriba: 14, t: [28, 650, 1.15], d: [14, 400, 1.4], minH: 212, img: 170 },
  { w: 320, px: 18, py: 16, gap: 6, arriba: 12, t: [20, 650, 1.15], d: [13, 400, 1.4], minH: 150, img: 150 },
  { w: 280, px: 15, py: 13, gap: 5, arriba: 0, t: [16, 650, 1.18], d: [12.5, 400, 1.4], minH: 104, img: 130 },
]
const REVERSO = { px: 22, py: 20, lbl: 14, gap: 8, letra: [19, 600, 1.3], letra0: [24, 600, 1.3] }

let ctxMedir
function anchoTexto(texto, [px, peso]) {
  if (ctxMedir === undefined) {
    try { ctxMedir = typeof document !== 'undefined' ? document.createElement('canvas').getContext('2d') : null } catch { ctxMedir = null }
  }
  if (ctxMedir) { ctxMedir.font = `${peso} ${px}px ${SF_MEDIR}`; return ctxMedir.measureText(texto).width }
  return texto.length * px * (peso >= 600 ? 0.6 : 0.55) // de más, para no quedarse corto
}

/** Cuántos renglones ocupa `texto` en `ancho` px, cortando por palabras como el navegador. */
export function renglones(texto, ancho, letra) {
  let total = 0
  for (const par of String(texto || '').split('\n')) {
    const palabras = par.split(/\s+/).filter(Boolean)
    if (!palabras.length) { total += 1; continue }
    let n = 1
    let linea = ''
    for (const w of palabras) {
      const prueba = linea ? `${linea} ${w}` : w
      if (!linea || anchoTexto(prueba, letra) <= ancho) { linea = prueba; continue }
      n += 1
      linea = w
    }
    // Una palabra más ancha que el renglón se parte (word-break): suma lo que desborda.
    const largo = anchoTexto(linea, letra)
    if (largo > ancho) n += Math.ceil(largo / ancho) - 1
    total += n
  }
  return total
}

const cacheTam = new Map()
export function tamano(nodo, nivel) {
  const k = Math.min(Math.max(nivel ?? 2, 0), 2)
  const m = MEDIDAS[k]
  const clave = `${k}|${nodo.titulo}|${nodo.detalle}|${nodo.reverso}|${!!nodo.imagen}|${!!nodo.demo}`
  const hit = cacheTam.get(clave)
  if (hit) return hit
  const dentro = m.w - m.px * 2 - 4 // 4px de margen por el letter-spacing y el redondeo
  const partes = []
  if (m.arriba) partes.push(m.arriba)
  partes.push(renglones(nodo.titulo || ' ', dentro, m.t) * m.t[0] * m.t[2])
  if (nodo.detalle) partes.push(renglones(nodo.detalle, dentro, m.d) * m.d[0] * m.d[2])
  if (nodo.demo) partes.push(21)
  const frente = Math.ceil(m.py * 2 + partes.reduce((a, b) => a + b, 0) + m.gap * (partes.length - 1) + 6)
  const L = k === 0 ? REVERSO.letra0 : REVERSO.letra
  const atras = nodo.reverso
    ? Math.ceil(REVERSO.py * 2 + REVERSO.lbl + REVERSO.gap + renglones(nodo.reverso, m.w - REVERSO.px * 2 - 4, L) * L[0] * L[2] + 6)
    : 0
  const img = nodo.imagen ? m.img : 0
  const t = { w: m.w, h: Math.max(m.minH + img, frente + img, atras) }
  if (cacheTam.size > 2000) cacheTam.clear()
  cacheTam.set(clave, t)
  return t
}

/* ───────────────────────── Normalizar ───────────────────────── */

function normalizarNodo(n) {
  if (!n || typeof n !== 'object') return null
  const id = n.id === RAIZ ? RAIZ : idDe(n.id)
  return {
    id,
    padre: id === RAIZ ? null : (typeof n.padre === 'string' && (n.padre === RAIZ || ID_OK.test(n.padre)) ? n.padre : RAIZ),
    titulo: clip(n.titulo, 120),
    detalle: largo(n.detalle, 400),
    imagen: imagenValida(n.imagen),
    reverso: largo(n.reverso, 280),
    demo: demoValida(n.demo),
    pieza: normalizarPieza(n.pieza),
    efecto: EFECTOS.some((e) => e.key === n.efecto) ? n.efecto : 'aparecer',
    estilo: ESTILOS.includes(n.estilo) ? n.estilo : 'normal',
    x: num(n.x),
    y: num(n.y),
    // Dónde va el cuadro de su pieza en el lienzo (null: al costado, solo).
    px: n.pieza ? num(n.px) : null,
    py: n.pieza ? num(n.py) : null,
  }
}

/** Sólo quedan los nodos que cuelgan de la raíz (sin ciclos, sin huérfanos) y hasta MAX_NIVEL de hondo. */
function podar(nodos) {
  const hijos = new Map()
  for (const n of nodos) if (n.padre) hijos.set(n.padre, [...(hijos.get(n.padre) || []), n])
  const out = []
  const visitar = (n, nivel) => {
    if (out.length >= MAX_NODOS) return
    out.push(n)
    if (nivel >= MAX_NIVEL) return
    for (const h of hijos.get(n.id) || []) visitar(h, nivel + 1)
  }
  const raiz = nodos.find((n) => n.id === RAIZ)
  if (raiz) visitar(raiz, 0)
  // Orden original del array (es el orden de las ramas al presentar).
  const ok = new Set(out.map((n) => n.id))
  return nodos.filter((n) => ok.has(n.id))
}

/** La primera versión guardaba ramas[].comos[]: se pasan a nodos con lugar automático. */
function desdeRamas(p) {
  let arbol = { nodos: [normalizarNodo({ id: RAIZ, titulo: p.objetivo, detalle: p.objetivoDetalle, x: null, y: null })] }
  arbol.nodos[0] = { ...arbol.nodos[0], ...posRaiz() }
  for (const r of Array.isArray(p.ramas) ? p.ramas : []) {
    if (!r || !clip(r.titulo, 120)) continue
    const extra = [r.resultado ? `→ ${clip(r.resultado, 160)}` : '', r.semanas ? `${r.semanas} semanas` : ''].filter(Boolean).join(' · ')
    const rama = { id: idDe(r.id), titulo: r.titulo, detalle: [largo(r.porQue, 280), extra].filter(Boolean).join('\n') }
    arbol = agregarHijo(arbol, RAIZ, rama)
    for (const c of Array.isArray(r.comos) ? r.comos : []) {
      if (c && clip(c.titulo, 120)) arbol = agregarHijo(arbol, rama.id, { id: idDe(c.id), titulo: c.titulo, detalle: c.detalle })
    }
  }
  return arbol.nodos
}

const posRaiz = () => ({ x: -210, y: -106 })

/** La presentación como se guarda y se muestra. Sin proyecto o sin objetivo no hay presentación (null). */
export function normalizarPresentacion(p) {
  if (!p || typeof p !== 'object' || !p.projectId) return null
  let nodos = Array.isArray(p.nodos) && p.nodos.length
    ? p.nodos.map(normalizarNodo).filter(Boolean)
    : (clip(p.objetivo, 120) ? desdeRamas(p) : [])
  // Un id repetido (o una segunda raíz) se queda con el primero.
  const vistos = new Set()
  nodos = nodos.filter((n) => (vistos.has(n.id) ? false : (vistos.add(n.id), true)))
  nodos = podar(nodos).filter((n) => n.id === RAIZ || n.titulo || n.imagen)
  nodos = podar(nodos)
  const raiz = nodos.find((n) => n.id === RAIZ)
  if (!raiz || !raiz.titulo) return null
  if (raiz.x === null || raiz.y === null) Object.assign(raiz, posRaiz())
  const v = p.valor && typeof p.valor === 'object' ? p.valor : {}
  return {
    id: idDe(p.id), projectId: String(p.projectId), kind: 'nota', tipo: 'presentacion', text: '',
    titulo: clip(p.titulo, 90) || 'Presentación',
    ronda: RONDAS_PRESENTACION.some((r) => r.key === p.ronda) ? p.ronda : 'fase2',
    objetivo: raiz.titulo,
    hoy: largo(p.hoy, 280),
    nodos: ubicarFaltantes(nodos),
    valor: {
      resultado: clip(v.resultado, 160), certeza: clip(v.certeza, 160), tiempo: clip(v.tiempo, 120),
      esfuerzo: clip(v.esfuerzo, 160) || ESFUERZO_DFY,
    },
    cierre: clip(p.cierre, 160),
    at: iso(p.at), by: p.by ?? null, updatedAt: iso(p.updatedAt) || iso(p.at), deletedAt: iso(p.deletedAt) || null,
  }
}

/** Las presentaciones vivas, la más nueva primero. */
export function presentaciones(items = []) {
  return (items || [])
    .filter((e) => e && e.kind === 'nota' && e.tipo === 'presentacion' && !e.deletedAt)
    .map(normalizarPresentacion).filter(Boolean)
    .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))
}

/* ───────────────────────── Editar el árbol (puro: devuelve un árbol nuevo) ───────────────────────── */

export const hijosDe = (nodos, id) => nodos.filter((n) => n.padre === id)
const centro = (n, nodos) => { const t = tamano(n, nivelDe(nodos, n.id)); return { x: n.x + t.w / 2, y: n.y + t.h / 2 } }

function choca(nodos, caja) {
  return nodos.some((n) => {
    if (n.x === null) return false
    const t = tamano(n, nivelDe(nodos, n.id))
    return caja.x < n.x + t.w + 24 && caja.x + caja.w + 24 > n.x && caja.y < n.y + t.h + 24 && caja.y + caja.h + 24 > n.y
  })
}

/** Dónde poner un hijo nuevo: hacia afuera del centro, en el primer hueco libre alrededor de su padre. */
export function lugarParaHijo(nodos, padreId, nodo = {}) {
  const padre = nodos.find((n) => n.id === padreId)
  if (!padre || padre.x === null) return { x: 0, y: 0 }
  const nivel = nivelDe(nodos, padreId) + 1
  const t = tamano(nodo, nivel)
  const c = centro(padre, nodos)
  const hermanos = hijosDe(nodos, padreId).filter((h) => h.x !== null).map((h) => {
    const ch = centro(h, nodos)
    return Math.atan2(ch.y - c.y, ch.x - c.x)
  })
  let base
  if (padreId === RAIZ) base = -Math.PI / 2
  else {
    const abuelo = nodos.find((n) => n.id === padre.padre)
    const ca = abuelo ? centro(abuelo, nodos) : { x: 0, y: 0 }
    base = Math.atan2(c.y - ca.y, c.x - ca.x)
  }
  // Del objetivo salen como un mapa mental: derecha, izquierda y después las diagonales (no todas para arriba).
  const P = Math.PI
  const angulos = padreId === RAIZ
    ? [0, P, -0.62, P + 0.62, 0.62, P - 0.62, -P / 2, P / 2]
    : [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2.1, -2.1].map((d) => base + d)
  const lejos = padreId === RAIZ ? 470 : 360
  const libre = (a) => hermanos.every((h) => Math.abs(Math.atan2(Math.sin(a - h), Math.cos(a - h))) > 0.32)
  const a = angulos.find(libre) ?? angulos[hermanos.length % angulos.length]
  for (let r = lejos; r < lejos + 900; r += 110) {
    const cx = c.x + Math.cos(a) * r * 1.15
    const cy = c.y + Math.sin(a) * r * 0.78
    const caja = { x: Math.round(cx - t.w / 2), y: Math.round(cy - t.h / 2), w: t.w, h: t.h }
    if (!choca(nodos, caja)) return { x: caja.x, y: caja.y }
  }
  const cx = c.x + Math.cos(a) * lejos * 1.15
  const cy = c.y + Math.sin(a) * lejos * 0.78
  return { x: Math.round(cx - t.w / 2), y: Math.round(cy - t.h / 2) }
}

function ubicarFaltantes(nodos) {
  if (nodos.every((n) => n.x !== null && n.y !== null)) return nodos
  let out = nodos.map((n) => (n.x !== null && n.y !== null ? n : { ...n, x: null, y: null }))
  for (const n of out) {
    if (n.x !== null) continue
    const pos = lugarParaHijo(out, n.padre, n)
    out = out.map((m) => (m.id === n.id ? { ...m, ...pos } : m))
  }
  return out
}

/** Suma un cuadro colgando de `padreId` (si no se pasa x/y, va al primer hueco). Respeta los topes. */
export function agregarHijo(arbol, padreId, datos = {}) {
  const nodos = arbol.nodos || []
  if (nodos.length >= MAX_NODOS || !nodos.some((n) => n.id === padreId) || nivelDe(nodos, padreId) + 1 > MAX_NIVEL) return arbol
  const base = normalizarNodo({ ...datos, id: datos.id || idNuevo(), padre: padreId })
  const pos = datos.x != null && datos.y != null ? { x: Math.round(datos.x), y: Math.round(datos.y) } : lugarParaHijo(nodos, padreId, base)
  return { ...arbol, nodos: [...nodos, { ...base, ...pos }] }
}

export function cambiarNodo(arbol, id, cambios) {
  return { ...arbol, nodos: arbol.nodos.map((n) => (n.id === id ? { ...n, ...cambios, id: n.id, padre: n.padre } : n)) }
}

/** Borra el cuadro y todo lo que cuelga de él. La raíz no se borra. */
export function borrarNodo(arbol, id) {
  if (id === RAIZ) return arbol
  const fuera = new Set([id])
  let crecio = true
  while (crecio) {
    crecio = false
    for (const n of arbol.nodos) if (n.padre && fuera.has(n.padre) && !fuera.has(n.id)) { fuera.add(n.id); crecio = true }
  }
  return { ...arbol, nodos: arbol.nodos.filter((n) => !fuera.has(n.id)) }
}

/** Cuelga un cuadro (con todo lo suyo) de otro padre. No deja colgarlo de sí mismo ni de un descendiente. */
export function moverNodo(arbol, id, nuevoPadre) {
  if (id === RAIZ || id === nuevoPadre) return arbol
  let n = arbol.nodos.find((x) => x.id === nuevoPadre)
  while (n) { if (n.id === id) return arbol; n = arbol.nodos.find((x) => x.id === n.padre) }
  return { ...arbol, nodos: arbol.nodos.map((x) => (x.id === id ? { ...x, padre: nuevoPadre } : x)) }
}

/*
 * El árbol ordenado como un mapa mental (pedido de Nacho, 07/12): el objetivo en el centro, las ramas a los
 * dos lados (repartidas para que pesen parecido) y cada rama con sus subramas en columnas hacia afuera, una
 * debajo de la otra en el orden en que se presentan. La pieza de un cuadro (su landing, su app) va como una
 * subrama más, al final. Nada se pisa y se lee de adentro hacia afuera.
 */
const COL_GAP = 120 // entre columnas
const RAIZ_GAP = 150 // del objetivo a la primera columna
const HERMANOS_GAP = 28 // entre cuadros de una misma rama
const RAMAS_GAP = 64 // entre ramas principales

export function ordenarArbol(arbol) {
  const nodos = arbol.nodos || []
  const raiz = nodos.find((n) => n.id === RAIZ)
  if (!raiz) return arbol
  const nivel = new Map(nodos.map((n) => [n.id, nivelDe(nodos, n.id)]))
  const t = new Map(nodos.map((n) => [n.id, tamano(n, nivel.get(n.id))]))
  // Lo que cuelga de un cuadro, en orden: sus hijos y, al final, su pieza.
  const colgados = (n) => [...hijosDe(nodos, n.id).map((h) => ({ n: h })), ...(n.pieza && n.id !== RAIZ ? [{ pz: n }] : [])]
  const ancho = (it) => (it.pz ? PIEZA_W : t.get(it.n.id).w)
  const altoPropio = (it) => (it.pz ? PIEZA_H : t.get(it.n.id).h)
  const memo = new Map()
  const alto = (it) => {
    if (it.pz) return PIEZA_H
    if (memo.has(it.n.id)) return memo.get(it.n.id)
    const ks = colgados(it.n)
    const dentro = ks.reduce((a, k) => a + alto(k), 0) + HERMANOS_GAP * Math.max(0, ks.length - 1)
    const v = Math.max(altoPropio(it), dentro)
    memo.set(it.n.id, v)
    return v
  }
  // Ancho de cada columna (profundidad 1, 2, 3…): el del cuadro más ancho que cae en ella.
  const anchoCol = []
  const medir = (it, d) => { anchoCol[d] = Math.max(anchoCol[d] || 0, ancho(it)); if (it.n) for (const k of colgados(it.n)) medir(k, d + 1) }
  const ramas = hijosDe(nodos, RAIZ).map((h) => ({ n: h }))
  for (const r of ramas) medir(r, 1)
  const rt = t.get(RAIZ)
  const inicioCol = [0, rt.w / 2 + RAIZ_GAP]
  for (let d = 2; d < anchoCol.length + 1; d++) inicioCol[d] = inicioCol[d - 1] + (anchoCol[d - 1] || 0) + COL_GAP
  // Las ramas se reparten a derecha e izquierda (en orden) para que los dos lados pesen parecido.
  const altos = ramas.map(alto)
  const total = altos.reduce((a, b) => a + b, 0)
  let corte = ramas.length
  if (ramas.length > 1) {
    let mejor = Infinity
    let acc = 0
    for (let k = 1; k < ramas.length; k++) {
      acc += altos[k - 1]
      const dif = Math.abs(acc - (total - acc))
      if (dif < mejor) { mejor = dif; corte = k }
    }
  }
  const pos = new Map()
  const piezas = new Map()
  const ubicar = (it, d, arriba, lado) => {
    const h = alto(it)
    const cy = arriba + h / 2
    const w = ancho(it)
    const x = lado > 0 ? inicioCol[d] : -inicioCol[d] - w
    const y = Math.round(cy - altoPropio(it) / 2)
    if (it.pz) { piezas.set(it.pz.id, { px: Math.round(x), py: y }); return }
    pos.set(it.n.id, { x: Math.round(x), y })
    const ks = colgados(it.n)
    const dentro = ks.reduce((a, k) => a + alto(k), 0) + HERMANOS_GAP * Math.max(0, ks.length - 1)
    let yk = cy - dentro / 2
    for (const k of ks) { ubicar(k, d + 1, yk, lado); yk += alto(k) + HERMANOS_GAP }
  }
  const lado = (lista, sentido) => {
    const h = lista.reduce((a, r) => a + alto(r), 0) + RAMAS_GAP * Math.max(0, lista.length - 1)
    let y = -h / 2
    for (const r of lista) { ubicar(r, 1, y, sentido); y += alto(r) + RAMAS_GAP }
  }
  lado(ramas.slice(0, corte), 1)
  lado(ramas.slice(corte), -1)
  pos.set(RAIZ, { x: Math.round(-rt.w / 2), y: Math.round(-rt.h / 2) })
  if (raiz.pieza) piezas.set(RAIZ, { px: Math.round(-PIEZA_W / 2), py: Math.round(rt.h / 2 + 80) })
  return {
    ...arbol,
    nodos: nodos.map((n) => ({ ...n, ...(pos.get(n.id) || {}), ...(n.pieza ? piezas.get(n.id) || {} : { px: null, py: null }) })),
  }
}

/** Sube o baja un cuadro entre sus hermanos (el orden es el orden en que aparece al presentar). */
export function reordenar(arbol, id, d) {
  const n = arbol.nodos.find((x) => x.id === id)
  if (!n || !n.padre) return arbol
  const hermanos = arbol.nodos.filter((x) => x.padre === n.padre)
  const i = hermanos.findIndex((x) => x.id === id)
  const otro = hermanos[i + d]
  if (!otro) return arbol
  const a = arbol.nodos.indexOf(n)
  const b = arbol.nodos.indexOf(otro)
  const nodos = [...arbol.nodos]
  ;[nodos[a], nodos[b]] = [nodos[b], nodos[a]]
  return { ...arbol, nodos }
}

/* ───────────────────────── Sugerencias para armarlo ───────────────────────── */

/**
 * Lo que ya sabemos del cliente para colgar del árbol: el deseo de fondo (para el objetivo), lo que se habló
 * en cada call (lo que pidió implementar y mejorar, con las que gustaron primero), las ideas, lo que la IA
 * propuso vender (con lo que incluye) y las objeciones. Todo con `texto` y, si hay, `detalle` e `hijos`.
 */
export function sugerenciasPresentacion({ items = [], projectId, reuniones = [], demos = [] } = {}) {
  const mias = (items || []).filter((e) => e && e.projectId === projectId && !e.deletedAt)
  const prop = normalizarPropuesta(mias.find((e) => e.kind === 'propuesta'))
  const mapa = mapaVisible(prop, normalizarTrabajo(mias.find((e) => e.kind === 'tablero')))
  const objetivos = [mapa.deseo.fondo.texto, mapa.situacion.B.texto].map((s) => clip(s, 120)).filter(Boolean)
  const hoy = clip(mapa.situacion.A.texto, 280)
  const calls = reuniones.map((r) => ({
    id: r.callId, titulo: r.titulo || 'Call', at: r.at,
    items: [...r.semillas].filter((s) => s.reaccion !== 'no_gusto')
      .sort((a, b) => (b.reaccion === 'gusto') - (a.reaccion === 'gusto'))
      .map((s) => ({ id: `s-${s.id}`, texto: clip(s.texto, 120), detalle: clip(s.cita, 280), gusto: s.reaccion === 'gusto', tipo: s.tipo })),
  })).filter((c) => c.items.length)
  const objeciones = mias.filter((e) => e.kind === 'call' && e.analisis).flatMap((c) => (c.analisis.objeciones || []))
    .map((o, i) => ({ id: `o-${i}`, texto: clip(o.texto, 120), detalle: clip(o.cita, 280) })).filter((o) => o.texto)
  const ideas = mias.filter((e) => e.kind === 'nota' && e.tipo === 'idea' && e.estado !== 'no' && e.text)
    .map((e) => ({ id: `i-${e.id}`, texto: clip(e.text, 120), detalle: clip(e.dolor, 280) }))
  const vender = prop.queVender.filter((i) => !i.quitado).map((i) => ({
    id: `v-${i.id}`, texto: clip(i.titulo, 120), detalle: clip(i.porQue || i.paraQue, 280),
    hijos: i.incluye.map((s, k) => ({ id: `v-${i.id}-${k}`, texto: clip(s, 120) })),
  }))
  const links = []
  for (const d of demos || []) {
    const url = demoValida(d && d.url)
    if (url && !links.some((x) => x.url === url)) links.push({ id: `d-${links.length}`, texto: clip(d.titulo, 120) || new URL(url).hostname, url })
  }
  return { objetivos, hoy, calls, ideas, vender, objeciones, demos: links, siguientePaso: clip(prop.siguientePaso, 160) }
}

/* ───────────────────────── Borrador ───────────────────────── */

/**
 * Presentación nueva. `conRamas` = false (lo normal) arranca sólo con el objetivo, para armarla con las
 * sugerencias; true cuelga de entrada lo que la IA propuso vender, con lo que incluye cada cosa.
 */
export function borradorPresentacion({ project, items = [], ronda = 'fase2', conRamas = false, by = null, now = new Date() } = {}) {
  const pid = project && project.id
  const sug = sugerenciasPresentacion({ items, projectId: pid })
  const objetivo = sug.objetivos[0] || 'El objetivo del cliente, en una frase'
  let arbol = { nodos: [{ ...normalizarNodo({ id: RAIZ, titulo: objetivo, detalle: sug.objetivos[1] && sug.objetivos[1] !== objetivo ? sug.objetivos[1] : '' }), ...posRaiz() }] }
  if (conRamas) {
    for (const v of sug.vender.slice(0, 6)) {
      const id = idNuevo()
      arbol = agregarHijo(arbol, RAIZ, { id, titulo: v.texto, detalle: v.detalle })
      for (const h of v.hijos.slice(0, 5)) arbol = agregarHijo(arbol, id, { titulo: h.texto })
    }
  }
  const at = iso(now)
  const quien = (project && (project.client || project.name)) || 'Cliente'
  return normalizarPresentacion({
    id: idNuevo(), projectId: pid, ronda,
    titulo: `${quien} · ${(RONDAS_PRESENTACION.find((r) => r.key === ronda) || {}).label || ''}`,
    hoy: sug.hoy,
    nodos: ordenarArbol(arbol).nodos,
    valor: {
      resultado: objetivo === 'El objetivo del cliente, en una frase' ? '' : objetivo,
      certeza: 'Ya lo construimos juntos en la etapa anterior: mismo equipo, mismo sistema.',
      tiempo: '',
      esfuerzo: ESFUERZO_DFY,
    },
    cierre: sug.siguientePaso,
    at, by, updatedAt: at,
  })
}

/* ───────────────────────── Para presentar ───────────────────────── */

/** Los cuadros con su tamaño y su centro, listos para dibujar. */
/*
 * La pieza de un cuadro (landing, app…) se ve como un cuadro propio colgado de él, con la miniatura en vivo
 * (pedido de Nacho, 07/12): al tocarlo se abre completa. Va donde se lo dejó (px, py) o en el primer lugar
 * libre alrededor de su cuadro (sin pisar otros cuadros ni otras piezas), primero hacia afuera del árbol.
 */
export const PIEZA_W = 340
export const PIEZA_H = 276
export function piezasArbol(layout) {
  const raiz = layout.find((n) => n.id === RAIZ)
  const M = 28 // aire mínimo entre cuadros
  const ocupados = layout.map((n) => ({ x: n.x, y: n.y, w: n.w, h: n.h }))
  const choca = (r) => ocupados.some((o) => r.x < o.x + o.w + M && r.x + PIEZA_W + M > o.x && r.y < o.y + o.h + M && r.y + PIEZA_H + M > o.y)
  // Lugares posibles alrededor del cuadro, del más cercano y hacia afuera del árbol al más lejano.
  const lugares = (n) => {
    const der = !raiz || n.cx >= raiz.cx
    const out = []
    for (let k = 0; k < 12; k++) {
      const d = 70 + k * 110
      const lado = (dr) => (dr ? n.x + n.w + d : n.x - PIEZA_W - d)
      const ys = [n.cy - PIEZA_H / 2, n.y - PIEZA_H - 20 - k * 40, n.y + n.h + 20 + k * 40]
      for (const y of ys) out.push({ x: lado(der), y })
      out.push({ x: n.cx - PIEZA_W / 2, y: n.y + n.h + d }, { x: n.cx - PIEZA_W / 2, y: n.y - PIEZA_H - d })
      for (const y of ys) out.push({ x: lado(!der), y })
    }
    return out
  }
  return layout.filter((n) => n.pieza).map((n) => {
    let r
    if (n.px != null && n.py != null) r = { x: n.px, y: n.py }
    else r = lugares(n).find((c) => !choca(c)) || lugares(n)[0]
    ocupados.push({ x: r.x, y: r.y, w: PIEZA_W, h: PIEZA_H })
    return { id: `pz-${n.id}`, de: n.id, pieza: n.pieza, titulo: n.titulo, nivel: n.nivel + 1, x: r.x, y: r.y, w: PIEZA_W, h: PIEZA_H, cx: r.x + PIEZA_W / 2, cy: r.y + PIEZA_H / 2 }
  })
}

/** ¿Algún cuadro tapa a otro? (con sus tamaños de verdad, que crecen con el texto). */
export function sePisan(nodos, margen = 8) {
  const cajas = nodos.filter((n) => n.x !== null && n.y !== null).map((n) => ({ ...tamano(n, nivelDe(nodos, n.id)), x: n.x, y: n.y }))
  for (let i = 0; i < cajas.length; i++) {
    for (let j = i + 1; j < cajas.length; j++) {
      const a = cajas[i]
      const b = cajas[j]
      if (a.x < b.x + b.w + margen && a.x + a.w + margen > b.x && a.y < b.y + b.h + margen && a.y + a.h + margen > b.y) return true
    }
  }
  return false
}

/**
 * Los cuadros con su nivel, tamaño y centro. Con `sinPisar` (presentar y sólo lectura), si hay cuadros
 * encimados se muestran ordenados, así nunca queda uno tapado.
 */
export function layoutArbol(p, { sinPisar = true } = {}) {
  const nodos = sinPisar && sePisan(p.nodos) ? ordenarArbol({ nodos: p.nodos }).nodos : p.nodos
  return nodos.map((n) => {
    const nivel = nivelDe(nodos, n.id)
    const t = tamano(n, nivel)
    return { ...n, nivel, ...t, cx: n.x + t.w / 2, cy: n.y + t.h / 2 }
  })
}

/**
 * El guion. Cada paso tiene `visibles` (los ids que ya aparecieron), `foco` (los cuadros a encuadrar; null =
 * todo), `marca` (el que se resalta), `girados` (los que ya se dieron vuelta) y `nodo` (de quién habla).
 * De la raíz para afuera y en orden: un cuadro con hijos aparece solo y después sus hijos; los hermanos que
 * son hojas (sin reverso ni demo) aparecen juntos; un cuadro con reverso suma un paso para darse vuelta y
 * uno con demo, un paso que abre la demo en vivo en una ventana de navegador; uno con pieza, un paso que la
 * muestra (con la marca del cliente) para usarla en vivo.
 */
export function pasosPresentacion(p) {
  const nodos = p.nodos
  const pasos = [{ tipo: 'portada', visibles: [], foco: [RAIZ], marca: null, girados: [] }]
  const vistos = [RAIZ]
  const girados = []
  const empuje = (x) => pasos.push({ ...x, visibles: [...vistos], girados: [...girados] })
  if (p.hoy) pasos.push({ tipo: 'hoy', visibles: [], foco: [RAIZ], marca: null, girados: [] })
  empuje({ tipo: 'objetivo', foco: [RAIZ], marca: RAIZ, nodo: RAIZ })
  const raiz = nodos.find((n) => n.id === RAIZ)
  if (raiz.reverso) { girados.push(RAIZ); empuje({ tipo: 'girar', foco: [RAIZ], marca: RAIZ, nodo: RAIZ }) }
  if (raiz.pieza) empuje({ tipo: 'pieza', foco: [RAIZ, `pz-${RAIZ}`], marca: RAIZ, nodo: RAIZ })
  if (raiz.demo) empuje({ tipo: 'demo', foco: [RAIZ], marca: RAIZ, nodo: RAIZ })
  const recorrer = (padre) => {
    const hijos = hijosDe(nodos, padre.id)
    if (!hijos.length) return
    const juntos = hijos.length > 1 && padre.id !== RAIZ && hijos.every((h) => !hijosDe(nodos, h.id).length && !h.reverso && !h.demo && !h.pieza)
    if (juntos) {
      vistos.push(...hijos.map((h) => h.id))
      empuje({ tipo: 'grupo', foco: [padre.id, ...hijos.map((h) => h.id)], marca: padre.id, nodo: padre.id })
      return
    }
    for (const h of hijos) {
      vistos.push(h.id)
      empuje({ tipo: 'nodo', foco: [padre.id, h.id], marca: h.id, nodo: h.id })
      if (h.reverso) { girados.push(h.id); empuje({ tipo: 'girar', foco: [padre.id, h.id], marca: h.id, nodo: h.id }) }
      if (h.pieza) empuje({ tipo: 'pieza', foco: [h.id, `pz-${h.id}`], marca: h.id, nodo: h.id })
      if (h.demo) empuje({ tipo: 'demo', foco: [padre.id, h.id], marca: h.id, nodo: h.id })
      recorrer(h)
    }
  }
  recorrer(raiz)
  empuje({ tipo: 'mapa', foco: null, marca: null })
  empuje({ tipo: 'valor', foco: null, marca: null })
  return pasos
}

/** Escala y desplazamiento para encuadrar unos cuadros (de layoutArbol) en una pantalla de `ancho` x `alto`. */
export function camara(nodos, ids, ancho, alto, { margen = 90, max = 1.15 } = {}) {
  const sel = ids ? nodos.filter((n) => ids.includes(n.id)) : nodos
  if (!sel.length || !ancho || !alto) return { x: ancho / 2, y: alto / 2, s: 1 }
  const x0 = Math.min(...sel.map((n) => n.x))
  const x1 = Math.max(...sel.map((n) => n.x + n.w))
  const y0 = Math.min(...sel.map((n) => n.y))
  const y1 = Math.max(...sel.map((n) => n.y + n.h))
  const s = Math.max(0.05, Math.min(max, (ancho - margen * 2) / Math.max(x1 - x0, 1), (alto - margen * 2) / Math.max(y1 - y0, 1)))
  return { x: ancho / 2 - ((x0 + x1) / 2) * s, y: alto / 2 - ((y0 + y1) / 2) * s, s }
}

/** Curva suave entre dos puntos {x, y}, para el `d` de un <path>. */
export function curva(a, b) {
  const mx = (a.x + b.x) / 2
  const my = (a.y + b.y) / 2
  const k = 0.16
  const cx = mx - (b.y - a.y) * k
  const cy = my + (b.x - a.x) * k
  return `M ${a.x.toFixed(1)} ${a.y.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`
}
