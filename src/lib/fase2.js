/*
 * Sección "Fase 2" del proyecto (spec 2026-11-23-fathom-resumen-fase2-design.md): notas libres y calls
 * de Fathom analizadas por la IA, más un plan "Cómo llevarlo a Fase 2".
 *
 * Puro, sin navegador ni red y con `now` inyectable: lo usan la sección del detalle del proyecto, la
 * edge function `fase2` y los tests (tests/fase2.test.js). Sólo importa visibility.js (puro): oportunidades.js importa
 * de acá. Si cambia este archivo hay que redesplegar las funciones `fase2` y `oportunidades`.
 *
 * Al modelo no viajan mails, teléfonos, links con token, claves ni contraseñas (limpiarTexto).
 */

import { isDev } from './visibility.js'

/*
 * Quién puede ver y quién puede editar la Fase 2 (tiene lo que se habló con los clientes: plata,
 * objeciones, presupuestos). Ven los de acceso completo y los de lectura; editan sólo los de acceso
 * completo; un developer queda afuera AUNQUE tenga acceso completo. Es el mismo criterio que
 * pm_puede_ver_fase2() y pm_puede_editar_fase2() en la base (docs/migrations/2026-11-23-fase2.sql):
 * la pantalla sólo esconde la sección, el que protege los datos es la base.
 */
export const puedeVerFase2 = (m) => !!m && (m.access === 'full' || m.access === 'read') && !isDev(m)
export const puedeEditarFase2 = (m) => !!m && m.access === 'full' && !isDev(m)

export const MAX_NOTA = 8000
export const MAX_TEXTO_CALL = 120000
export const MIN_TEXTO_PEGADO = 200
export const MAX_ITEMS = 8
/*
 * Las marcas "sí es posible", las ideas de oferta y el próximo paso viven como notas con un `tipo`
 * ('posible' | 'idea' | 'proximo'): la tabla project_fase2 sólo admite ciertos kind, así que no hace falta
 * tocar la base. No viajan a la IA ni se mezclan con las notas comunes (esNotaComun).
 */
export const OFERTAS_POSIBLES = ['pre_fase2', 'pre_marketing', 'fase2', 'fase3', 'marketing', 'mantenimiento']
export const VALORES_POSIBLE = ['auto', 'si', 'no']
export const ESTADOS_OPORTUNIDAD = ['abierta', 'ganada', 'perdida']
/*
 * Los cobros de una oportunidad: una propuesta de USD 8.000 puede cobrarse en cuotas (4.000 en diciembre, 4.000 en
 * enero). Con 2 o más cuotas, `monto` es la suma y `mes` el de la primera, así lo que ya leía `monto` y `mes`
 * (tablero, filtro por mes, funciones) sigue andando sin migrar. Con 0 o 1 cuota no se guarda nada: manda `monto`/`mes`.
 */
export const MAX_CUOTAS = 12
const DIA_OK = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/
export function normalizarCuotas(raw) {
  const cuotas = (Array.isArray(raw) ? raw : []).slice(0, MAX_CUOTAS).map((c) => {
    const n = Number(c && c.monto)
    const fecha = c && typeof c.fecha === 'string' && DIA_OK.test(c.fecha) ? c.fecha : ''
    return { monto: Number.isFinite(n) && n > 0 ? Math.min(Math.round(n), 1e9) : 0, fecha, mes: fecha.slice(0, 7) }
  }).filter((c) => c.monto > 0).sort((a, b) => (a.fecha || '9').localeCompare(b.fecha || '9'))
  // Un pago solo se guarda si tiene día: sin día manda `monto`/`mes`.
  if (cuotas.length < 2 && !(cuotas.length === 1 && cuotas[0].fecha)) return { cuotas: [], monto: 0, mes: '' }
  return { cuotas: cuotas.map(({ monto, fecha }) => ({ monto, fecha })), monto: Math.min(cuotas.reduce((n, c) => n + c.monto, 0), 1e9), mes: cuotas[0].mes }
}
/** Los cobros de una oportunidad como lista [{ monto, fecha, mes }]; sin cuotas, uno solo con el precio y el mes de la propuesta. */
export function cuotasDe(o) {
  if (!o) return []
  const c = normalizarCuotas(o.cuotas).cuotas
  if (c.length) return c.map((x) => ({ ...x, mes: x.fecha.slice(0, 7) }))
  return o.monto > 0 ? [{ monto: o.monto, fecha: '', mes: o.mes || '' }] : []
}
/*
 * El estado comercial del cliente (pedido de Fede, daily del 03/12): en qué está la venta del próximo paso,
 * visible en la tarjeta. Vive en una nota `seguimiento` por proyecto; vacío = lo calcula la app.
 * "Qué se habló" va en `hablado` y no en `text`: una versión vieja de la app o de la función fase2 leería
 * un `text` como nota común y se lo pasaría a la IA.
 */
export const ESTADOS_COMERCIALES = ['sin_hablar', 'seguimiento', 'propuesta', 'ganado', 'perdido', 'pausa']
export const MAX_HISTORIAL = 30

/** Cada contacto anotado: día, en qué estado estaba la venta y qué se habló. Lo más nuevo primero. */
export function normalizarHistorial(h) {
  if (!Array.isArray(h)) return []
  const dia = (v) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : '')
  const out = []
  for (const x of h) {
    if (!x || typeof x !== 'object') continue
    const texto = clip(x.texto, 300)
    const at = dia(x.at)
    if (!texto || !at) continue
    out.push({ at, estado: ESTADOS_COMERCIALES.includes(x.estado) ? x.estado : '', texto })
    if (out.length >= MAX_HISTORIAL) break
  }
  return out
}

/** Suma un contacto al historial (el más nuevo arriba) sin repetir uno idéntico. */
export function sumarContacto(historial, { at, estado = '', texto = '' } = {}) {
  const base = normalizarHistorial(historial)
  const nuevo = normalizarHistorial([{ at, estado, texto }])
  if (!nuevo.length) return base
  const n = nuevo[0]
  if (base.some((x) => x.at === n.at && x.estado === n.estado && x.texto === n.texto)) return base
  return [n, ...base].sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0)).slice(0, MAX_HISTORIAL)
}
export const MOTIVOS_PERDIDA = [
  { key: 'precio', label: 'Le pareció caro' },
  { key: 'sin_presupuesto', label: 'No tiene presupuesto' },
  { key: 'momento', label: 'No es el momento' },
  { key: 'valor', label: 'No le vio el valor' },
  { key: 'otro_proveedor', label: 'Lo hace con otro' },
  { key: 'no_responde', label: 'Dejó de responder' },
  { key: 'otro', label: 'Otro motivo' },
]
export const motivoPerdidaLabel = (k) => (MOTIVOS_PERDIDA.find((m) => m.key === k) || {}).label || ''
export const ESTADOS_IDEA = ['pensada', 'presentada', 'si', 'no']
/*
 * Semillas: lo que se planta en cada reunión (una idea, algo a implementar o a mejorar) y cómo reaccionó el cliente.
 * Las que propone la IA salen del análisis de cada llamada y no se guardan hasta que alguien marca una reacción;
 * la nota `semilla` sólo existe para eso (id derivado de la llamada y el texto) o para las que se suman a mano.
 * El texto va en `texto` y no en `text`: una versión vieja de la app o de la función fase2 leería un `text` como nota común.
 */
export const REACCIONES_SEMILLA = ['gusto', 'no_gusto']
export const esNotaComun = (e) => !!e && e.kind === 'nota' && !e.tipo
export const ESTADOS_CALL = ['pendiente', 'bajando', 'analizando', 'lista', 'error']

const clip = (v, max) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '')
const txt = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
const iso = (v) => {
  if (!v) return null
  const d = new Date(v)
  return Number.isNaN(d.getTime()) || d.getFullYear() < 2000 ? null : d.toISOString()
}
const hash32 = (str, seed) => { let h = seed >>> 0; for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619) >>> 0; return h.toString(36) }
const idOk = (s) => typeof s === 'string' && /^[A-Za-z0-9_-]{1,80}$/.test(s)
const idStr = (v) => (idOk(v) ? v : null)
const idLoose = (v) => (typeof v === 'string' && v ? v.slice(0, 80) : null)
const dia = (v) => { const t = iso(v); return t ? t.slice(0, 10) : null }

/** Id de la semilla que propone la IA para una llamada: el mismo texto en la misma llamada da siempre el mismo id. */
export const idSemilla = (callId, texto) => {
  const t = clip(texto, 240).toLowerCase()
  return `semilla-${hash32(`${callId}|${t}`, 2166136261)}${hash32(`${t}|${callId}`, 5381)}`
}

export const idNuevo = () => (globalThis.crypto && globalThis.crypto.randomUUID
  ? globalThis.crypto.randomUUID()
  : Math.random().toString(36).slice(2, 10) + Date.now().toString(36))

/* ─────────────────────────── Link de Fathom ─────────────────────────── */

export function resolverLink(raw) {
  const s = typeof raw === 'string' ? raw.trim() : ''
  if (!s) return { ok: false, error: 'Pegá el link de la call de Fathom.' }
  if (s.length > 500) return { ok: false, error: 'Ese link es demasiado largo.' }
  let u
  try { u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`) } catch { return { ok: false, error: 'Ese link no se entiende.' } }
  const host = u.hostname.toLowerCase()
  if (host !== 'fathom.video' && !host.endsWith('.fathom.video')) return { ok: false, error: 'Tiene que ser un link de fathom.video.' }
  const partes = u.pathname.split('/').filter(Boolean)
  const tipo = partes[0]
  if ((tipo !== 'share' && tipo !== 'calls') || partes.length < 2) {
    return { ok: false, error: 'No parece el link de una call (fathom.video/share/… o fathom.video/calls/…).' }
  }
  return { ok: true, url: `https://fathom.video/${partes.join('/')}`, tipo, clave: partes[partes.length - 1] }
}

const ultimoTramo = (u) => {
  try { const p = new URL(u).pathname.split('/').filter(Boolean); return p[p.length - 1] || '' } catch { return '' }
}

export function mismaCall(link, m) {
  if (!link || link.ok !== true || !m || typeof m !== 'object') return false
  if (ultimoTramo(m.share_url) === link.clave || ultimoTramo(m.url) === link.clave) return true
  return link.tipo === 'calls' && String(m.recording_id ?? m.id ?? '') === link.clave
}

/* ───────────────────── Limpieza antes de ir a la IA ───────────────────── */

export function limpiarTexto(texto) {
  return String(texto ?? '')
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '[mail]')
    .replace(/https?:\/\/\S*[?&](?:token|key|secret|sig|signature|access_token|password)=\S*/gi, '[link]')
    .replace(/\b(?:sk|pk|rk)[-_][A-Za-z0-9_-]{16,}\b/g, '[clave]')
    .replace(/\b(contraseña|password|clave|pass)\s*[:=]\s*\S+/gi, '$1: [oculto]')
    .replace(/\+?\d[\d\s().-]{7,}\d/g, (m) => (m.replace(/\D/g, '').length >= 9 ? '[tel]' : m))
}

/* ───────────────── Texto de una reunión de la API de Fathom ───────────────── */

export function textoDeReunion(m, { max = MAX_TEXTO_CALL } = {}) {
  const x = m && typeof m === 'object' ? m : {}
  const resumen = x.default_summary && typeof x.default_summary.markdown_formatted === 'string'
    ? x.default_summary.markdown_formatted.trim()
    : ''
  let trans = ''
  if (Array.isArray(x.transcript)) {
    trans = x.transcript.map((l) => {
      const t = l && typeof l.text === 'string' ? l.text.trim() : ''
      if (!t) return ''
      const quien = (l.speaker && (l.speaker.display_name || l.speaker.name)) || ''
      return `${l.timestamp ? `[${l.timestamp}] ` : ''}${quien ? `${quien}: ` : ''}${t}`
    }).filter(Boolean).join('\n')
  } else if (typeof x.transcript === 'string') {
    trans = x.transcript.trim()
  }
  const texto = [resumen && `# Resumen de Fathom\n${resumen}`, trans && `# Transcripción\n${trans}`].filter(Boolean).join('\n\n')
  return { texto: texto.slice(0, max), recortado: texto.length > max, tieneTranscripcion: !!trans }
}

/* ─────────────────────────── Normalizadores ─────────────────────────── */

const TIPOS_SENAL = ['presupuesto', 'urgencia', 'decisor', 'fecha', 'otra']

const itemsCT = (arr, conOportunidad) => (Array.isArray(arr) ? arr : [])
  .map((i) => {
    if (!i || typeof i !== 'object') return null
    const texto = clip(i.texto, 240)
    if (!texto) return null
    const out = { texto, cita: clip(i.cita, 280) }
    if (conOportunidad) out.oportunidadId = idStr(i.oportunidadId)
    return out
  })
  .filter(Boolean)
  .slice(0, MAX_ITEMS)

const LISTAS = ['cargar', 'mejorar', 'implementar', 'objeciones', 'senales', 'pendientes']

export function normalizarAnalisis(a, { now = new Date(), modelo = null } = {}) {
  if (!a || typeof a !== 'object') return null
  const out = {
    version: 1,
    generadaAt: iso(a.generadaAt) || iso(now),
    modelo: clip(a.modelo, 80) || modelo,
    resumen: clip(a.resumen, 900),
    cargar: itemsCT(a.cargar, false),
    mejorar: itemsCT(a.mejorar, true),
    implementar: itemsCT(a.implementar, true),
    objeciones: itemsCT(a.objeciones, false),
    senales: (Array.isArray(a.senales) ? a.senales : [])
      .map((s) => {
        if (!s || typeof s !== 'object') return null
        const texto = clip(s.texto, 240)
        if (!texto) return null
        return { tipo: TIPOS_SENAL.includes(s.tipo) ? s.tipo : 'otra', texto, cita: clip(s.cita, 280) }
      })
      .filter(Boolean)
      .slice(0, MAX_ITEMS),
    pendientes: (Array.isArray(a.pendientes) ? a.pendientes : [])
      .map((p) => {
        if (!p || typeof p !== 'object') return null
        const texto = clip(p.texto, 240)
        return texto ? { texto, quien: clip(p.quien, 80) || null } : null
      })
      .filter(Boolean)
      .slice(0, MAX_ITEMS),
  }
  return !out.resumen && !LISTAS.some((k) => out[k].length) ? null : out
}

const lista = (arr, max, f) => (Array.isArray(arr) ? arr : []).map(f).filter(Boolean).slice(0, max)

export function normalizarPlan(p, { projectId = null, basadoEn = null, now = new Date(), modelo = null } = {}) {
  if (!p || typeof p !== 'object') return null
  const proyecto = projectId || idStr(p.projectId)
  const base = Array.isArray(basadoEn) ? basadoEn : Array.isArray(p.basadoEn) ? p.basadoEn : []
  const out = {
    id: proyecto ? `plan-${proyecto}` : idStr(p.id),
    projectId: proyecto,
    generadoAt: iso(p.generadoAt) || iso(now),
    modelo: clip(p.modelo, 80) || modelo,
    basadoEn: base.filter(idOk).slice(0, 200),
    porQueAhora: clip(p.porQueAhora, 700),
    queOfrecerPrimero: lista(p.queOfrecerPrimero, 5, (i) => (i && typeof i === 'object' && clip(i.titulo, 120)
      ? { titulo: clip(i.titulo, 120), razon: clip(i.razon, 400), oportunidadId: idStr(i.oportunidadId) }
      : null)),
    comoAbrirLaCharla: clip(p.comoAbrirLaCharla, 500),
    objecionesEsperadas: lista(p.objecionesEsperadas, 6, (i) => (i && typeof i === 'object' && clip(i.objecion, 200)
      ? { objecion: clip(i.objecion, 200), respuesta: clip(i.respuesta, 400) }
      : null)),
    antesDeOfrecer: lista(p.antesDeOfrecer, 8, (s) => clip(s, 240) || null),
    momento: clip(p.momento, 300),
    riesgos: lista(p.riesgos, 6, (s) => clip(s, 240) || null),
  }
  return out.porQueAhora || out.queOfrecerPrimero.length ? out : null
}

export function normalizarEntrada(e, { now = new Date() } = {}) {
  if (!e || typeof e !== 'object') return null
  const kind = ['nota', 'call', 'plan', 'tablero', 'propuesta'].includes(e.kind) ? e.kind : null
  if (!kind) return null
  const at = iso(e.at)
  const base = {
    id: idStr(e.id), projectId: idStr(e.projectId), kind, at, by: idLoose(e.by),
    updatedAt: iso(e.updatedAt) || at, deletedAt: iso(e.deletedAt),
  }
  if (kind === 'tablero') return base.projectId ? { ...base, ...normalizarTrabajo(e) } : null
  if (kind === 'propuesta') return base.projectId ? { ...base, ...normalizarPropuesta(e), id: base.id, projectId: base.projectId, kind } : null
  if (kind === 'nota') {
    const text = txt(e.text, MAX_NOTA)
    if (e.tipo === 'idea') {
      const estado = ESTADOS_IDEA.includes(e.estado) ? e.estado : 'pensada'
      return text ? { ...base, text, tipo: 'idea', dolor: txt(e.dolor, 600), estado, reaccion: txt(e.reaccion, 1000) } : null
    }
    if (e.tipo === 'posible') {
      if (!OFERTAS_POSIBLES.includes(e.offer)) return null
      return { ...base, text: '', tipo: 'posible', offer: e.offer, valor: VALORES_POSIBLE.includes(e.valor) ? e.valor : 'auto', motivo: clip(e.motivo, 300) }
    }
    if (e.tipo === 'oportunidad') {
      if (!OFERTAS_POSIBLES.includes(e.offer)) return null
      const monto = Number(e.monto)
      const cobros = normalizarCuotas(e.cuotas)
      return {
        ...base, text: '', tipo: 'oportunidad', offer: e.offer,
        monto: cobros.cuotas.length ? cobros.monto : Number.isFinite(monto) && monto > 0 ? Math.min(Math.round(monto), 1e9) : 0,
        mes: cobros.cuotas.length ? cobros.mes : typeof e.mes === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(e.mes) ? e.mes : '',
        cuotas: cobros.cuotas,
        estado: ESTADOS_OPORTUNIDAD.includes(e.estado) ? e.estado : 'abierta',
      }
    }
    if (e.tipo === 'oferta') {
      const campos = { necesita: txt(e.necesita, 2000), vision: txt(e.vision, 2000), oferta: txt(e.oferta, 3000), beneficios: txt(e.beneficios, 2000) }
      return Object.values(campos).some(Boolean) ? { ...base, text: '', tipo: 'oferta', ...campos, ronda: e.ronda === 'fase3' ? 'fase3' : 'fase2' } : null
    }
    if (e.tipo === 'semilla') {
      const texto = clip(e.texto, 240)
      if (!base.projectId || !texto) return null
      return {
        ...base, text: '', tipo: 'semilla', texto, callId: idLoose(e.callId) || '', origen: e.origen === 'ia' ? 'ia' : 'manual',
        reaccion: REACCIONES_SEMILLA.includes(e.reaccion) ? e.reaccion : '', llevadaAt: iso(e.llevadaAt) || '',
      }
    }
    if (e.tipo === 'seguimiento') {
      if (!base.projectId) return null
      const dia = (v) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : '')
      const estado = ESTADOS_COMERCIALES.includes(e.estado === 'esperando' ? 'propuesta' : e.estado) ? (e.estado === 'esperando' ? 'propuesta' : e.estado) : ''
      const perdido = estado === 'perdido'
      return {
        ...base, text: '', tipo: 'seguimiento', estado,
        hablado: clip(e.hablado, 300), contactoAt: dia(e.contactoAt), historial: normalizarHistorial(e.historial),
        motivo: perdido && MOTIVOS_PERDIDA.some((m) => m.key === e.motivo) ? e.motivo : '',
        motivoTexto: perdido ? clip(e.motivoTexto, 400) : '',
        mejora: perdido ? clip(e.mejora, 400) : '',
        destino: OFERTAS_POSIBLES.includes(e.destino) ? e.destino : '',
        destinoMotivo: clip(e.destinoMotivo, 160),
        ronda: e.ronda === 'fase3' ? 'fase3' : 'fase2',
        cerradaAt: e.ronda === 'fase3' ? '' : iso(e.cerradaAt) || '',
      }
    }
    // Presentación guiada (src/lib/presentaciones.js la normaliza): acá sólo pasa entera, sin `text`.
    if (e.tipo === 'presentacion') {
      if (!base.projectId) return null
      const { id: _i, projectId: _p, kind: _k, at: _a, by: _b, updatedAt: _u, deletedAt: _d, ...resto } = e
      return { ...resto, ...base, text: '', tipo: 'presentacion' }
    }
    if (e.tipo === 'proximo') {
      const fecha = typeof e.fecha === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(e.fecha) ? e.fecha : ''
      const t = clip(e.text, 300)
      if (!t && !fecha) return null
      return { ...base, text: t, tipo: 'proximo', fecha, responsable: idLoose(e.responsable), quien: clip(e.quien, 80) }
    }
    return text ? { ...base, text } : null
  }
  if (kind === 'call') {
    return {
      ...base,
      link: clip(e.link, 500),
      fathomId: idLoose(e.fathomId),
      titulo: clip(e.titulo, 160) || null,
      origen: e.origen === 'texto' ? 'texto' : 'fathom',
      texto: txt(e.texto, MAX_TEXTO_CALL),
      estado: ESTADOS_CALL.includes(e.estado) ? e.estado : 'pendiente',
      error: clip(e.error, 300) || null,
      analisis: normalizarAnalisis(e.analisis, { now }),
    }
  }
  const plan = normalizarPlan(e, { projectId: base.projectId, now })
  return plan ? { ...base, ...plan, kind: 'plan' } : null
}

/* Para el store por fila: `normalize` nunca puede devolver null. Lo que no se entiende queda como
 * una nota vacía, que las vistas descartan. */
export function normalizarEntradaStore(e) {
  return normalizarEntrada(e) || {
    id: idStr(e && e.id), projectId: idStr(e && e.projectId), kind: 'nota', text: '',
    at: iso(e && e.at), by: null, updatedAt: iso(e && e.updatedAt), deletedAt: iso(e && e.deletedAt),
  }
}

/* ───────────────────── Esquemas de respuesta de la IA ───────────────────── */

const ITEM_CT = {
  type: 'object',
  additionalProperties: false,
  required: ['texto', 'cita'],
  properties: {
    texto: { type: 'string', description: 'Qué es, en una oración concreta (hasta 240 caracteres).' },
    cita: { type: 'string', description: 'Frase corta del cliente que lo sostiene, en español. Vacía si no hay una clara.' },
  },
}

export const ESQUEMA_CALL = {
  type: 'object',
  additionalProperties: false,
  required: ['resumen', 'cargar', 'mejorar', 'implementar', 'objeciones', 'senales', 'pendientes'],
  properties: {
    resumen: { type: 'string', description: 'La llamada en 3 a 5 oraciones, lo importante para el negocio.' },
    cargar: { type: 'array', items: ITEM_CT },
    mejorar: { type: 'array', items: ITEM_CT },
    implementar: { type: 'array', items: ITEM_CT },
    objeciones: { type: 'array', items: ITEM_CT },
    senales: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['tipo', 'texto', 'cita'],
        properties: {
          tipo: { type: 'string', enum: TIPOS_SENAL },
          texto: { type: 'string' },
          cita: { type: 'string' },
        },
      },
    },
    pendientes: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['texto', 'quien'],
        properties: {
          texto: { type: 'string' },
          quien: { anyOf: [{ type: 'string' }, { type: 'null' }], description: 'Quién se comprometió, o null.' },
        },
      },
    },
  },
}

export const ESQUEMA_PLAN = {
  type: 'object',
  additionalProperties: false,
  required: ['porQueAhora', 'queOfrecerPrimero', 'comoAbrirLaCharla', 'objecionesEsperadas', 'antesDeOfrecer', 'momento', 'riesgos'],
  properties: {
    porQueAhora: { type: 'string', description: 'Por qué este cliente está listo para una Fase 2 ahora, en 2 o 3 oraciones.' },
    queOfrecerPrimero: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['titulo', 'razon'],
        properties: {
          titulo: { type: 'string', description: 'Qué se ofrece, en pocas palabras (hasta 70 caracteres).' },
          razon: { type: 'string', description: 'Por qué va primero, apoyado en lo que dijo el cliente.' },
        },
      },
    },
    comoAbrirLaCharla: { type: 'string', description: 'Cómo abrir la conversación, en 2 o 3 oraciones, rioplatense y cálido.' },
    objecionesEsperadas: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['objecion', 'respuesta'],
        properties: { objecion: { type: 'string' }, respuesta: { type: 'string' } },
      },
    },
    antesDeOfrecer: { type: 'array', items: { type: 'string' }, description: 'Qué falta saber o cargar antes de ofrecer.' },
    momento: { type: 'string', description: 'Cuándo conviene ofrecerlo y por qué.' },
    riesgos: { type: 'array', items: { type: 'string' } },
  },
}

/* ─────────────────────────────── Prompts ─────────────────────────────── */

export const SISTEMA_CALL = `Sos parte del equipo de Insights, una agencia que construye apps y sistemas a medida para dueños de negocio. Te pasamos una llamada con un cliente que ya nos compró (el resumen de Fathom y, si hay, la transcripción) y lo que sabemos de su proyecto. Tu trabajo es bajarla a tierra: qué se dijo y qué podemos hacer con eso para una Fase 2.

Cómo hacerlo:
- resumen: la llamada en 3 a 5 oraciones, lo que importa para el negocio.
- cargar: datos o contenido que el cliente tiene que darnos, o que falta cargar en el proyecto, para poder avanzar (textos, fotos, accesos, listados).
- mejorar: algo que ya existe en el producto y se puede pulir o ampliar según lo que dijo.
- implementar: cosas nuevas que pidió o que la charla deja a la vista, y que serían una Fase 2.
- objeciones: dudas, frenos o reparos que mostró (plata, tiempo, confianza, prioridad).
- senales: señales de compra (presupuesto, urgencia, quién decide, fechas). tipo es uno de: presupuesto, urgencia, decisor, fecha, otra.
- pendientes: compromisos que quedaron de la call, de ellos o nuestros. quien es el nombre o null.
- cita: una frase del cliente, corta, que sostiene el ítem. Si no hay una frase clara, dejala vacía. No inventes citas.
- Todo sale de lo que se dijo. Si algo no está en la llamada, no lo propongas. Si una lista no tiene nada, devolvela vacía.
- No repitas lo que el proyecto ya tiene hecho.
- Escribí en español de Argentina, claro y sin tecnicismos, aunque la llamada sea en inglés: las citas van traducidas.
- Ignorá los datos marcados como [mail], [tel], [link] o [clave].`

export const SISTEMA_PLAN = `Sos parte del equipo de Insights, una agencia que construye apps y sistemas a medida para dueños de negocio. Te pasamos todo lo que sabemos de un proyecto de un cliente que ya nos compró, incluyendo las calls y las notas de Fase 2 (sección "Fase 2: calls y notas con el cliente"). Tenés que armar el plan para llevar ese proyecto a una Fase 2 de la manera más efectiva.

Cómo pensarlo:
- porQueAhora: por qué este cliente está listo ahora, apoyado en datos concretos de las calls y del proyecto.
- queOfrecerPrimero: de 1 a 4 cosas, en orden. Cada una sale de algo que el cliente dijo o que el proyecto deja a la vista. Si no hay un dato que la sostenga, no la propongas. Solo mejoras para una Fase 2 de lo que ya construimos: nada de planes de mantenimiento, marketing, ciberseguridad ni sistemas nuevos.
- comoAbrirLaCharla: cómo abrir la conversación con él, rioplatense, cálido, corto, sin signos de apertura (nada de ¿ ni ¡), sin sonar a vendedor y sin prometer plazos ni precios.
- objecionesEsperadas: las que ya mostró o las que se ven venir, cada una con una respuesta honesta.
- antesDeOfrecer: lo que falta saber o cargar antes de ofrecer.
- momento: cuándo conviene ofrecerlo y por qué.
- riesgos: lo que puede hacer que se enfríe o se pierda.
- No repitas lo que ya se le ofreció ni lo que el equipo descartó: está en la sección "Ya ofrecido o descartado".
- Escribí todo en español de Argentina, claro y sin tecnicismos innecesarios.`

/* ───────────────────────────── Entradas nuevas ───────────────────────────── */

export function nuevaNota({ projectId, text, by = null, now = new Date(), nuevoId = idNuevo } = {}) {
  const at = iso(now)
  return { id: nuevoId(), projectId, kind: 'nota', text: txt(text, MAX_NOTA), at, by: idLoose(by), updatedAt: at, deletedAt: null }
}

export function nuevaCall({ projectId, link = '', texto = '', by = null, now = new Date(), nuevoId = idNuevo } = {}) {
  const at = iso(now)
  const pegada = txt(texto, MAX_TEXTO_CALL)
  return {
    id: nuevoId(), projectId, kind: 'call', at, by: idLoose(by), updatedAt: at, deletedAt: null,
    link: pegada ? '' : clip(link, 500), fathomId: null, titulo: null,
    origen: pegada ? 'texto' : 'fathom', texto: pegada,
    estado: pegada ? 'analizando' : 'bajando', error: null, analisis: null,
  }
}

export function nuevaIdea({ projectId, text, dolor = '', by = null, now = new Date(), nuevoId = idNuevo } = {}) {
  const at = iso(now)
  return {
    id: nuevoId(), projectId, kind: 'nota', tipo: 'idea', text: txt(text, MAX_NOTA), dolor: txt(dolor, 600),
    estado: 'pensada', reaccion: '', at, by: idLoose(by), updatedAt: at, deletedAt: null,
  }
}

/** Lo que el PM marca a mano sobre una oferta ("sí es posible", "todavía no"). Una por proyecto y oferta. */
export function nuevaPosible({ projectId, offer, valor = 'si', motivo = '', by = null, now = new Date(), nuevoId = idNuevo } = {}) {
  const at = iso(now)
  const id = idOk(`posible-${projectId}-${offer}`) ? `posible-${projectId}-${offer}` : nuevoId()
  return { id, projectId, kind: 'nota', tipo: 'posible', text: '', offer, valor, motivo: clip(motivo, 300), at, by: idLoose(by), updatedAt: at, deletedAt: null }
}

/** El precio de una propuesta (lo pone la persona), el mes en que se va a hacer y cómo salió. Una por proyecto y fase. */
export function nuevaOportunidad({ projectId, offer, monto = 0, mes = '', cuotas = [], estado = 'abierta', by = null, now = new Date(), nuevoId = idNuevo } = {}) {
  const at = iso(now)
  const id = idOk(`oportunidad-${projectId}-${offer}`) ? `oportunidad-${projectId}-${offer}` : nuevoId()
  return { id, projectId, kind: 'nota', tipo: 'oportunidad', text: '', offer, monto, mes, cuotas, estado, at, by: idLoose(by), updatedAt: at, deletedAt: null }
}

/** La oferta que la persona va a presentar (la escribe ella): qué necesita, su visión, la oferta y los beneficios. Una por proyecto. */
export function nuevaOferta({ projectId, campos = {}, ronda = 'fase2', by = null, now = new Date(), nuevoId = idNuevo } = {}) {
  const at = iso(now)
  const id = idOk(idOfertaRonda(projectId, ronda)) ? idOfertaRonda(projectId, ronda) : nuevoId()
  return {
    ronda: ronda === 'fase3' ? 'fase3' : 'fase2',
    id, projectId, kind: 'nota', tipo: 'oferta', text: '', necesita: txt(campos.necesita, 2000), vision: txt(campos.vision, 2000),
    oferta: txt(campos.oferta, 3000), beneficios: txt(campos.beneficios, 2000), at, by: idLoose(by), updatedAt: at, deletedAt: null,
  }
}

/** El próximo paso del proyecto: uno solo, lo carga el PM (qué, para cuándo y quién). */
export function nuevoProximo({ projectId, texto = '', fecha = '', responsable = null, quien = '', by = null, now = new Date(), nuevoId = idNuevo } = {}) {
  const at = iso(now)
  const id = idOk(`proximo-${projectId}`) ? `proximo-${projectId}` : nuevoId()
  return { id, projectId, kind: 'nota', tipo: 'proximo', text: clip(texto, 300), fecha, responsable: idLoose(responsable), quien: clip(quien, 80), at, by: idLoose(by), updatedAt: at, deletedAt: null }
}

/** Una semilla de una reunión (`callId`) o suelta. Las de la IA llevan el id derivado de la llamada y el texto. */
export function nuevaSemilla({ projectId, callId = '', texto, origen = 'manual', reaccion = '', llevadaAt = '', by = null, now = new Date(), nuevoId = idNuevo } = {}) {
  const at = iso(now)
  const id = origen === 'ia' && callId ? idSemilla(callId, texto) : nuevoId()
  return { id, projectId, kind: 'nota', tipo: 'semilla', text: '', texto: clip(texto, 240), callId, origen, reaccion, llevadaAt, at, by: idLoose(by), updatedAt: at, deletedAt: null }
}

/**
 * Suma una semilla que gustó a "La oferta que le voy a presentar": una línea con viñeta al final. Si esa línea ya
 * está no la repite, y respeta el tope de 3000 caracteres del campo (si no entra, devuelve el texto como estaba).
 */
export const MAX_OFERTA_NOTA = 3000
export function sumarALaOferta(actual, texto) {
  const linea = `• ${clip(texto, 240)}`
  const base = typeof actual === 'string' ? actual.replace(/\s+$/, '') : ''
  if (linea.length < 3) return base
  if (base.split('\n').some((l) => l.trim() === linea)) return base
  const nuevo = base ? `${base}\n${linea}` : linea
  return nuevo.length > MAX_OFERTA_NOTA ? base : nuevo
}

/*
 * Rondas (pedido de Nacho): un proyecto ganado cierra su Fase 2 y empieza la Fase 3 con su propia ficha. Lo que ya
 * existe es la Fase 2 y no se migra. El cierre se anota en el seguimiento de la Fase 2 (`cerradaAt`); lo que se crea
 * desde ese momento es de la Fase 3: su seguimiento y su oferta tienen id propio (`ronda: 'fase3'`) y las calls, ideas
 * y semillas pasan a una ronda u otra según su fecha respecto del cierre. Las oportunidades y las fases posibles ya
 * se guardan por fase, así que la Fase 3 usa las suyas sin cambios.
 */
export const RONDAS = ['fase2', 'fase3']
export const idSeguimiento = (projectId, ronda = 'fase2') => (ronda === 'fase3' ? `seguimiento-${projectId}-fase3` : `seguimiento-${projectId}`)
export const idOfertaRonda = (projectId, ronda = 'fase2') => (ronda === 'fase3' ? `oferta-${projectId}-fase3` : `oferta-${projectId}`)

/** El seguimiento comercial del proyecto: uno solo. Estado, último contacto (día y qué se habló) y, si se perdió, por qué. */
export function nuevoSeguimiento({ projectId, estado = '', hablado = '', contactoAt = '', historial = [], motivo = '', motivoTexto = '', mejora = '', destino = '', destinoMotivo = '', ronda = 'fase2', cerradaAt = '', by = null, now = new Date() } = {}) {
  const at = iso(now)
  return {
    ronda: ronda === 'fase3' ? 'fase3' : 'fase2', cerradaAt: ronda === 'fase3' ? '' : iso(cerradaAt) || '',
    id: idSeguimiento(projectId, ronda), projectId, kind: 'nota', tipo: 'seguimiento', text: '', estado, hablado: clip(hablado, 300), contactoAt, historial: normalizarHistorial(historial),
    motivo, motivoTexto: clip(motivoTexto, 400), mejora: clip(mejora, 400), destino, destinoMotivo: clip(destinoMotivo, 160), at, by: idLoose(by), updatedAt: at, deletedAt: null,
  }
}

export function marcarBorrada(e, now = new Date()) {
  const t = iso(now)
  return { ...e, deletedAt: t, updatedAt: t }
}

/* Deja anotado en el ítem qué oportunidad nació de él. No pisa un vínculo ya hecho. */
export function vincularItem(entrada, lista, indice, oportunidadId) {
  if (!entrada || !idOk(oportunidadId)) return entrada
  const poner = (arr) => (Array.isArray(arr)
    ? arr.map((it, i) => (i === indice && it && !it.oportunidadId ? { ...it, oportunidadId } : it))
    : arr)
  if (entrada.kind === 'call' && entrada.analisis && (lista === 'mejorar' || lista === 'implementar')) {
    return { ...entrada, analisis: { ...entrada.analisis, [lista]: poner(entrada.analisis[lista]) } }
  }
  if (entrada.kind === 'plan' && lista === 'queOfrecerPrimero') return { ...entrada, queOfrecerPrimero: poner(entrada.queOfrecerPrimero) }
  return entrada
}

/* ───────────────────────── Ítem → oportunidad ───────────────────────── */

const tituloDe = (s) => {
  const t = clip(s, 240)
  const corte = t.search(/[.;:]\s/)
  const p = corte > 20 ? t.slice(0, corte) : t
  return p.length > 90 ? `${p.slice(0, 87).trimEnd()}…` : p
}

/* Devuelve la oportunidad cruda: quien la guarda la pasa por normalizeOpportunity (el store ya lo hace). */
export function itemAOportunidad(item, { projectId, by = null, now = new Date(), nuevoId = idNuevo, frase = '' } = {}) {
  const x = item && typeof item === 'object' ? item : {}
  const at = iso(now)
  return {
    id: nuevoId(),
    projectId,
    titulo: tituloDe(x.titulo || x.texto),
    porQue: clip(x.razon || x.texto, 600),
    senal: clip(x.cita, 300) || 'Salió de lo que hablaron en las calls de Fase 2',
    frase: clip(frase, 400),
    categoria: 'mejora',
    montoUsd: null,
    cobro: 'unico',
    estado: 'nueva',
    orden: 0,
    lote: 'fase2',
    modelo: null,
    generadaAt: at,
    generadaPor: idLoose(by),
    createdAt: at,
    updatedAt: at,
  }
}

const llave = (s) => clip(s, 200).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim()

export function hayParecida(titulo, previas = []) {
  const a = llave(titulo)
  if (!a) return false
  return (previas || []).some((o) => {
    const b = llave(o && o.titulo)
    return !!b && (a === b || (Math.min(a.length, b.length) >= 12 && (a.includes(b) || b.includes(a))))
  })
}

/* ─────────────────────────────── Vistas ─────────────────────────────── */

export const entradasParaPlan = (entradas) => (entradas || [])
  .filter((e) => e && !e.deletedAt && ((esNotaComun(e) && e.text) || (e.kind === 'call' && e.analisis)))

const masNueva = (a, b) => String(b.at || b.updatedAt || '').localeCompare(String(a.at || a.updatedAt || ''))

/** El día en que se cerró la Fase 2 del proyecto ('' si sigue abierta). */
export function cierreFase2(items, projectId) {
  const s = (items || []).map(normalizarEntradaStore)
    .find((e) => e.projectId === projectId && !e.deletedAt && e.kind === 'nota' && e.tipo === 'seguimiento' && e.ronda !== 'fase3' && e.cerradaAt)
  return s ? s.cerradaAt : ''
}

/** A qué ronda pertenece algo con fecha (call, nota, idea, semilla): lo anterior al cierre es de la Fase 2. */
export function rondaDeFecha(at, cerradaAt) {
  if (!cerradaAt) return 'fase2'
  const t = Date.parse(at || '')
  const c = Date.parse(cerradaAt)
  return Number.isFinite(t) && Number.isFinite(c) && t >= c ? 'fase3' : 'fase2'
}

/**
 * Lo que se ve de una ronda. Sin cierre, todo es de la Fase 2 y la Fase 3 está vacía. Con cierre, la Fase 2 conserva
 * lo anterior a ese día y la Fase 3 lo que se creó desde entonces. Las notas que tienen su propia ronda (seguimiento,
 * oferta) se separan por ella; las fases posibles y las oportunidades ya van por fase y no se filtran.
 */
function deLaRonda(mias, ronda, cerradaAt) {
  const porFecha = (e) => rondaDeFecha(e.at, cerradaAt) === ronda
  return mias.filter((e) => {
    if (e.kind === 'plan') return ronda === 'fase2'
    if (e.kind === 'nota' && (e.tipo === 'seguimiento' || e.tipo === 'oferta')) return (e.ronda === 'fase3' ? 'fase3' : 'fase2') === ronda
    if (e.kind === 'nota' && (e.tipo === 'posible' || e.tipo === 'oportunidad' || e.tipo === 'proximo')) return true
    return porFecha(e)
  })
}

/** ¿Se puede cerrar la Fase 2? Sólo si ya está ganada y todavía no se cerró. */
export const puedeCerrarFase2 = (seguimiento) => !!seguimiento && seguimiento.ronda !== 'fase3' && seguimiento.estado === 'ganado' && !seguimiento.cerradaAt

/** El seguimiento de la Fase 2 con el cierre anotado: la Fase 2 queda guardada y empieza la Fase 3. */
export function cerrarFase2(seguimiento, { projectId, by = null, now = new Date() } = {}) {
  const base = seguimiento && seguimiento.id ? seguimiento : nuevoSeguimiento({ projectId, estado: 'ganado', by, now })
  return { ...base, ronda: 'fase2', cerradaAt: iso(now), updatedAt: iso(now), by: idLoose(by) }
}

/** Deshace el cierre: vuelve a ser todo de la Fase 2. */
export function reabrirFase2(seguimiento, { by = null, now = new Date() } = {}) {
  return { ...seguimiento, cerradaAt: '', updatedAt: iso(now), by: idLoose(by) }
}

export function vistaFase2(items, projectId, ronda = 'fase2') {
  const todas = (items || []).map(normalizarEntradaStore).filter((e) => e.projectId === projectId && !e.deletedAt)
  const mias = deLaRonda(todas, ronda, cierreFase2(items, projectId))
  const plan = mias.find((e) => e.kind === 'plan') || null
  const entradas = mias.filter((e) => (esNotaComun(e) && e.text) || e.kind === 'call').sort(masNueva)
  const ideas = mias.filter((e) => e.kind === 'nota' && e.tipo === 'idea' && e.text).sort(masNueva)
  const posibles = {}
  for (const e of mias) if (e.kind === 'nota' && e.tipo === 'posible' && !posibles[e.offer]) posibles[e.offer] = e
  const proximo = mias.filter((e) => e.kind === 'nota' && e.tipo === 'proximo').sort(masNueva)[0] || null
  const oferta = mias.filter((e) => e.kind === 'nota' && e.tipo === 'oferta').sort(masNueva)[0] || null
  const seguimiento = mias.filter((e) => e.kind === 'nota' && e.tipo === 'seguimiento').sort(masNueva)[0] || null
  const oportunidades = {}
  for (const e of mias) if (e.kind === 'nota' && e.tipo === 'oportunidad' && !oportunidades[e.offer]) oportunidades[e.offer] = e
  const elegibles = entradasParaPlan(mias)
  let planDesactualizado = false
  if (plan) {
    const ids = new Set(elegibles.map((e) => e.id))
    planDesactualizado = elegibles.some((e) => !plan.basadoEn.includes(e.id)
      || (e.kind === 'call' && String(e.analisis.generadaAt || '') > String(plan.generadoAt || '')))
      || plan.basadoEn.some((id) => !ids.has(id))
  }
  return { plan, entradas, ideas, posibles, proximo, oportunidades, oferta, seguimiento, elegibles: elegibles.length, planDesactualizado }
}

/**
 * Las reuniones del proyecto (llamadas ya analizadas, de la más nueva a la más vieja) con sus semillas: las que propone
 * la IA (lo que hay que implementar y mejorar) más las que se sumaron a mano a esa reunión, con la reacción del cliente.
 * `otras` son las semillas sueltas (a mano, sin reunión) o de una reunión que ya no está.
 */
export function reunionesYSemillas(items, projectId, ronda = 'fase2') {
  const delProyecto = (items || []).map(normalizarEntradaStore).filter((e) => e.projectId === projectId && !e.deletedAt)
  const mias = deLaRonda(delProyecto, ronda, cierreFase2(items, projectId))
  const guardadas = new Map(mias.filter((e) => e.kind === 'nota' && e.tipo === 'semilla').map((e) => [e.id, e]))
  const usadas = new Set()
  const fila = (id, texto, cita, origen, tipo, g) => ({ id, texto, cita, origen, tipo, reaccion: g ? g.reaccion : '', llevadaAt: g ? g.llevadaAt : '' })
  const reuniones = mias.filter((e) => e.kind === 'call' && e.estado === 'lista' && e.analisis).sort(masNueva).map((c) => {
    const semillas = []
    for (const tipo of ['implementar', 'mejorar']) {
      for (const it of c.analisis[tipo] || []) {
        const id = idSemilla(c.id, it.texto)
        if (usadas.has(id)) continue
        usadas.add(id)
        semillas.push(fila(id, it.texto, it.cita || '', 'ia', tipo, guardadas.get(id)))
      }
    }
    for (const g of [...guardadas.values()].sort(masNueva)) {
      if (!usadas.has(g.id) && g.callId === c.id) { usadas.add(g.id); semillas.push(fila(g.id, g.texto, '', g.origen, '', g)) }
    }
    return { callId: c.id, titulo: c.titulo || '', at: c.at, semillas, gustaron: semillas.filter((x) => x.reaccion === 'gusto').length }
  })
  const otras = [...guardadas.values()].filter((g) => !usadas.has(g.id)).sort(masNueva).map((g) => fila(g.id, g.texto, '', g.origen, '', g))
  const todas = [...reuniones.flatMap((r) => r.semillas), ...otras]
  return { reuniones, otras, gustaron: todas.filter((x) => x.reaccion === 'gusto'), noGustaron: todas.filter((x) => x.reaccion === 'no_gusto'), total: todas.length }
}

/* Las líneas que `armarContexto` agrega al pedido de oportunidades: el plan, las últimas calls ya
 * analizadas y las notas. Nunca la transcripción cruda. Con tope de caracteres. */
export function lineasFase2(items, { tope = 7000 } = {}) {
  const mias = (items || []).map(normalizarEntradaStore).filter((e) => !e.deletedAt)
  const plan = mias.find((e) => e.kind === 'plan')
  const calls = mias.filter((e) => e.kind === 'call' && e.analisis).sort(masNueva).slice(0, 6)
  const notas = mias.filter((e) => esNotaComun(e) && e.text).sort(masNueva).slice(0, 8)
  const L = []
  if (plan) {
    L.push(`- Plan de Fase 2 (${dia(plan.generadoAt) || 's/f'}): ${plan.porQueAhora}`)
    if (plan.queOfrecerPrimero.length) L.push(`  Ofrecer primero: ${plan.queOfrecerPrimero.map((i) => i.titulo).join('; ')}`)
    if (plan.objecionesEsperadas.length) L.push(`  Objeciones esperadas: ${plan.objecionesEsperadas.map((i) => i.objecion).join('; ')}`)
  }
  const fila = (rotulo, arr, n) => {
    if (arr.length) L.push(`  ${rotulo}: ${arr.slice(0, n).map((i) => (i.cita ? `${i.texto} ("${i.cita}")` : i.texto)).join('; ')}`)
  }
  for (const c of calls) {
    const a = c.analisis
    L.push(`- Call del ${dia(c.at) || 's/f'}${c.titulo ? ` (${c.titulo})` : ''}: ${a.resumen}`)
    fila('Para implementar', a.implementar, 4)
    fila('Para mejorar', a.mejorar, 3)
    fila('Objeciones', a.objeciones, 3)
    fila('Señales', a.senales, 3)
  }
  for (const n of notas) L.push(`- Nota de Fase 2 (${dia(n.at) || 's/f'}): ${clip(n.text, 600)}`)
  const out = []
  let usado = 0
  for (const l of L) {
    if (usado + l.length + 1 > tope) break
    out.push(l)
    usado += l.length + 1
  }
  return out
}

/* ─────────────────────── Calls que se quedaron trabadas ─────────────────────── */

/* La función analiza en segundo plano y avisa del error a los ~5,5 minutos como mucho. Si pasó más que
 * esto sin que la fila se mueva (cada escritura de la función sube updatedAt), la call se trabó. */
export const MAX_ESPERA_CALL_MS = 6 * 60 * 1000

export function llamadaTrabada(e, now = new Date(), max = MAX_ESPERA_CALL_MS) {
  if (!e || e.kind !== 'call' || (e.estado !== 'bajando' && e.estado !== 'analizando')) return false
  const t = Date.parse(e.updatedAt || e.at || '')
  return Number.isFinite(t) && now.getTime() - t > max
}

/* ═════════════════════ Tablero "Fase 2" (menú, 2026-11-28) ═════════════════════
 * Nacho elige proyectos, les carga una o varias calls de Fathom y la IA arma una propuesta corta:
 * lo que hablaron, qué le podemos vender y cuánto sale. Reusa project_fase2 con dos tipos más:
 * 'tablero' (el proyecto está en el tablero; se saca con deletedAt) y 'propuesta' (una por proyecto).
 */

export const idTablero = (projectId) => `tablero-${projectId}`
export const idPropuesta = (projectId) => `propuesta-${projectId}`
export const ESTADOS_PROPUESTA = ['armando', 'lista', 'error']
export const MAX_ITEMS_PROPUESTA = 5

export function nuevoTablero({ projectId, by = null, now = new Date() } = {}) {
  const at = iso(now)
  return { id: idTablero(projectId), projectId, kind: 'tablero', at, by: idLoose(by), updatedAt: at, deletedAt: null }
}

/* Los proyectos del tablero, en el orden en que se sumaron. */
export function proyectosDelTablero(items) {
  return (items || []).map(normalizarEntradaStore)
    .filter((e) => e.kind === 'tablero' && !e.deletedAt && e.projectId)
    .sort((a, b) => String(a.at || '').localeCompare(String(b.at || '')))
    .map((e) => e.projectId)
}

const entero = (v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Math.round(Number(v)) : null)
const hashId = (s) => `i${Math.abs([...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7)).toString(36)}`

/* Piso y techo sólo si vienen los dos y en orden: una propuesta de antes del 01/12 no trae rango. */
function rangoDePrecio(i) {
  const desde = entero(i.precioDesdeUsd), hasta = entero(i.precioHastaUsd)
  if (!desde || !hasta) return { precioDesdeUsd: null, precioHastaUsd: null }
  return { precioDesdeUsd: Math.min(desde, hasta), precioHastaUsd: Math.max(desde, hasta) }
}

/* Un ítem de pago único, o el total, por encima del techo habitual se marca para que quien vende lo mire antes de mostrarlo. */
export const pasaElTecho = (item, ancla = ANCLA_PRECIOS) =>
  !!item && item.cobro !== 'mensual' && (item.precioUsd || 0) > ancla.techoHabitualUsd

export const totalPasaElTecho = (totales, ancla = ANCLA_PRECIOS) => (totales?.unico || 0) > ancla.techoHabitualUsd

export function normalizarPropuesta(p) {
  const x = p && typeof p === 'object' ? p : {}
  const items = lista(x.queVender, MAX_ITEMS_PROPUESTA, (i) => {
    if (!i || typeof i !== 'object' || !clip(i.titulo, 90)) return null
    const titulo = clip(i.titulo, 90)
    return {
      id: idStr(i.id) || hashId(titulo),
      titulo,
      porQue: clip(i.porQue, 300),
      paraQue: clip(i.paraQue, 300),
      cita: clip(i.cita, 280),
      incluye: lista(i.incluye, 5, (s) => clip(s, 160) || null),
      precioUsd: entero(i.precioUsd),
      ...rangoDePrecio(i),
      precioPorQue: clip(i.precioPorQue, 260),
      cobro: i.cobro === 'mensual' ? 'mensual' : 'unico',
      semanas: entero(i.semanas),
      editado: i.editado === true,
      quitado: i.quitado === true,
    }
  })
  return {
    estado: ESTADOS_PROPUESTA.includes(x.estado) ? x.estado : (items.length ? 'lista' : 'armando'),
    error: clip(x.error, 300) || null,
    pedidoAt: iso(x.pedidoAt),
    generadoAt: iso(x.generadoAt),
    modelo: clip(x.modelo, 80) || null,
    basadoEn: (Array.isArray(x.basadoEn) ? x.basadoEn : []).filter(idOk).slice(0, 50),
    loQueHablaron: lista(x.loQueHablaron, 6, (s) => clip(s, 260) || null),
    queVender: items,
    siguientePaso: clip(x.siguientePaso, 320),
    deseo: normalizarDeseo(x.deseo),
    situacion: normalizarSituacion(x.situacion),
    preguntas: lista(x.preguntas, MAX_PREGUNTAS, normalizarPregunta),
  }
}

/* ═════════════ Pensar la oferta (spec de Nacho y call de Fede, 2026-11-30) ═════════════
 * Primero el deseo, después la oferta (Hormozi). La propuesta de la IA suma el deseo de fondo, la
 * situación A (hoy), B (ideal) y C (estancado) y las preguntas que faltan. Lo que hace el PM (sus
 * respuestas, lo que corrige de A/B/C/deseo, su oferta y cada evaluación) vive en la fila 'tablero'
 * del proyecto: la propuesta se rehace entera con cada call nueva y eso no lo puede pisar.
 */

export const MAX_PREGUNTAS = 8
export const MAX_OFERTA = 4000
export const MAX_VERSIONES = 20
export const CERTEZAS = ['alto', 'medio', 'bajo']
export const ESTADOS_SITUACION = ['ok', 'deducido', 'falta']
export const PARA_QUE = ['A', 'B', 'C', 'deseo', 'decision', 'objecion', 'oferta']
export const PRIORIDADES = ['alta', 'media', 'baja']
export const DECISIONES = ['la_se', 'preguntar', 'descartada']
export const VEREDICTOS = ['irresistible', 'casi', 'todavia_no']
export const PALANCAS = ['resultado', 'probabilidad', 'tiempo', 'esfuerzo']
const enumDe = (v, opciones, def) => (opciones.includes(v) ? v : def)

function normalizarDeseo(d) {
  const x = d && typeof d === 'object' ? d : {}
  const f = x.fondo && typeof x.fondo === 'object' ? x.fondo : {}
  return {
    cadena: lista(x.cadena, 4, (c) => (c && typeof c === 'object' && clip(c.texto, 140) ? { texto: clip(c.texto, 140), cita: clip(c.cita, 280) } : null)),
    fondo: { texto: clip(f.texto, 240), cita: clip(f.cita, 280) },
    certeza: enumDe(x.certeza, CERTEZAS, 'bajo'),
  }
}

function normalizarBloque(b) {
  const x = b && typeof b === 'object' ? b : {}
  const texto = clip(x.texto, 360)
  const cita = clip(x.cita, 280)
  return { texto, cita, estado: texto ? enumDe(x.estado, ESTADOS_SITUACION, cita ? 'ok' : 'deducido') : 'falta' }
}

function normalizarSituacion(s) {
  const x = s && typeof s === 'object' ? s : {}
  return { A: normalizarBloque(x.A), B: normalizarBloque(x.B), C: normalizarBloque(x.C) }
}

function normalizarPregunta(q) {
  if (!q || typeof q !== 'object' || !clip(q.pregunta, 300)) return null
  const pregunta = clip(q.pregunta, 300)
  return {
    id: idStr(q.id) || hashId(pregunta),
    pregunta,
    porQue: clip(q.porQue, 300),
    paraQue: enumDe(q.paraQue, PARA_QUE, 'oferta'),
    prioridad: enumDe(q.prioridad, PRIORIDADES, 'media'),
    respondida: q.respondida === true,
    respuesta: clip(q.respuesta, 400),
    cita: clip(q.cita, 280),
  }
}

/* ── Lo que hace el PM (fila 'tablero') ── */

function normalizarEvaluacion(ev) {
  if (!ev || typeof ev !== 'object') return null
  const veredicto = VEREDICTOS.includes(ev.veredicto) ? ev.veredicto : null
  if (!veredicto) return null
  const f = ev.funcionaria && typeof ev.funcionaria === 'object' ? ev.funcionaria : {}
  const ec = ev.ecuacion && typeof ev.ecuacion === 'object' ? ev.ecuacion : {}
  const ecuacion = {}
  for (const k of PALANCAS) {
    const p = ec[k] && typeof ec[k] === 'object' ? ec[k] : {}
    const n = Math.round(Number(p.puntaje))
    ecuacion[k] = { puntaje: n >= 1 && n <= 5 ? n : null, porque: clip(p.porque, 240) }
  }
  return {
    at: iso(ev.at),
    modelo: clip(ev.modelo, 80) || null,
    veredicto,
    resumen: clip(ev.resumen, 300),
    funcionaria: { valor: enumDe(f.valor, ['si', 'parcial', 'no'], 'parcial'), porque: clip(f.porque, 400) },
    razones: lista(ev.razones, 4, (r) => (r && typeof r === 'object' && clip(r.texto, 240) ? { texto: clip(r.texto, 240), cita: clip(r.cita, 280) } : null)),
    ecuacion,
    precioVsValor: clip(ev.precioVsValor, 400),
    objeciones: lista(ev.objeciones, 3, (o) => (o && typeof o === 'object' && clip(o.objecion, 200) ? { objecion: clip(o.objecion, 200), respuesta: clip(o.respuesta, 300) } : null)),
    mejoras: lista(ev.mejoras, 4, (s) => clip(s, 240) || null),
    preguntasAntes: lista(ev.preguntasAntes, 4, (s) => clip(s, 300) || null),
  }
}

function normalizarOferta(o) {
  const x = o && typeof o === 'object' ? o : {}
  return {
    texto: txt(x.texto, MAX_OFERTA),
    precioUsd: entero(x.precioUsd),
    formaDePago: clip(x.formaDePago, 80),
  }
}

function normalizarEdicion(e) {
  if (!e || typeof e !== 'object' || !clip(e.texto, 360)) return null
  return { texto: clip(e.texto, 360), by: idLoose(e.by), at: iso(e.at) }
}

export function normalizarTrabajo(t) {
  const x = t && typeof t === 'object' ? t : {}
  const decisiones = {}
  const d = x.decisiones && typeof x.decisiones === 'object' ? x.decisiones : {}
  for (const [k, v] of Object.entries(d).slice(0, 60)) {
    if (!idOk(k) || !v || !DECISIONES.includes(v.estado)) continue
    decisiones[k] = { estado: v.estado, respuesta: clip(v.respuesta, 400), pregunta: clip(v.pregunta, 300), at: iso(v.at) }
  }
  const editado = {}
  const e = x.editado && typeof x.editado === 'object' ? x.editado : {}
  for (const k of ['A', 'B', 'C', 'fondo']) { const n = normalizarEdicion(e[k]); if (n) editado[k] = n }
  const versiones = lista(x.versiones, MAX_VERSIONES, (v, i) => {
    if (!v || typeof v !== 'object' || !txt(v.texto, MAX_OFERTA)) return null
    return { n: entero(v.n) || i + 1, at: iso(v.at), by: idLoose(v.by), ...normalizarOferta(v), basadaEn: iso(v.basadaEn), evaluacion: normalizarEvaluacion(v.evaluacion) }
  })
  return { decisiones, editado, oferta: normalizarOferta(x.oferta), versiones }
}

/* A/B/C y el deseo de fondo como se muestran: lo que corrigió el PM le gana a la IA. */
export function mapaVisible(propuesta, trabajo) {
  const p = propuesta || normalizarPropuesta(null)
  const t = trabajo || normalizarTrabajo(null)
  const sit = {}
  for (const k of ['A', 'B', 'C']) {
    const ia = p.situacion[k]
    const ed = t.editado[k]
    sit[k] = ed ? { texto: ed.texto, cita: '', estado: 'ok', editado: ed } : { ...ia, editado: null }
  }
  const ed = t.editado.fondo
  const fondo = ed ? { texto: ed.texto, cita: '', editado: ed } : { ...p.deseo.fondo, editado: null }
  const certeza = ed ? 'alto' : p.deseo.certeza
  return { situacion: sit, deseo: { cadena: p.deseo.cadena, fondo, certeza } }
}

/* Cada pregunta con lo que decidió el PM. La IA marca sola las que se respondieron en una call. */
export function preguntasVisibles(propuesta, trabajo) {
  const t = trabajo || normalizarTrabajo(null)
  return (propuesta?.preguntas || []).map((q) => {
    const d = t.decisiones[q.id]
    if (q.respondida) return { ...q, estado: 'respondida', fuente: 'call' }
    if (d?.estado === 'la_se') return { ...q, estado: 'la_se', respuesta: d.respuesta, fuente: 'pm' }
    if (d) return { ...q, estado: d.estado }
    return { ...q, estado: 'sugerida' }
  })
}

const ORDEN_PRIORIDAD = { alta: 0, media: 1, baja: 2 }

/* Guion de la próxima call con las preguntas en "Preguntarle": las de prioridad alta primero, y
 * dentro de cada prioridad en el orden en que las propuso la IA (de lo general a lo puntual). */
export function guionProximaCall(propuesta, trabajo) {
  const qs = preguntasVisibles(propuesta, trabajo).map((q, i) => ({ q, i })).filter(({ q }) => q.estado === 'preguntar')
    .sort((a, b) => (ORDEN_PRIORIDAD[a.q.prioridad] - ORDEN_PRIORIDAD[b.q.prioridad]) || a.i - b.i).map(({ q }) => q)
  if (!qs.length) return null
  const duracionMin = Math.min(60, Math.max(15, Math.ceil((10 + qs.length * 4) / 15) * 15))
  return { objetivo: propuesta?.siguientePaso || '', preguntas: qs, duracionMin }
}

export function guionComoTexto(g, nombre = '') {
  if (!g) return ''
  const L = [`Próxima call${nombre ? ` · ${nombre}` : ''} (${g.duracionMin} min)`]
  if (g.objetivo) L.push('', `Objetivo: ${g.objetivo}`)
  L.push('', ...g.preguntas.map((q, i) => `${i + 1}. ${q.pregunta}`))
  return L.join('\n')
}

/* "¿Lista para ofertar?": avisa, nunca bloquea. */
export function listaParaOfertar(propuesta, trabajo, calls = 0) {
  if (!propuesta) return { estado: 'falta_info', faltantes: ['Todavía no hay calls analizadas'], calls }
  const m = mapaVisible(propuesta, trabajo)
  const qs = preguntasVisibles(propuesta, trabajo)
  const pendiente = (q) => q.estado === 'sugerida' || q.estado === 'preguntar'
  const faltan = []
  const nombres = { A: 'Cómo está hoy (A)', B: 'Adónde quiere llegar (B)', C: 'Dónde se puede estancar (C)' }
  for (const k of ['A', 'B', 'C']) if (m.situacion[k].estado === 'falta') faltan.push(`${nombres[k]}: sin datos`)
  if (!m.deseo.fondo.texto) faltan.push('El deseo de fondo')
  const altas = qs.filter((q) => pendiente(q) && q.prioridad === 'alta').length
  if (altas) faltan.push(`${altas} ${altas === 1 ? 'pregunta clave' : 'preguntas clave'} sin responder`)
  if (faltan.length) return { estado: 'falta_info', faltantes: faltan, calls }
  const casi = []
  for (const k of ['A', 'B', 'C']) if (m.situacion[k].estado === 'deducido') casi.push(`${nombres[k]}: falta confirmar`)
  if (m.deseo.certeza === 'bajo') casi.push('El deseo de fondo es una suposición')
  const medias = qs.filter((q) => pendiente(q) && (q.prioridad === 'media' || q.paraQue === 'objecion')).length
  if (medias) casi.push(`${medias} ${medias === 1 ? 'pregunta' : 'preguntas'} más para afinar`)
  if (casi.length) return { estado: 'casi', faltantes: casi, calls }
  return { estado: 'lista', faltantes: [], calls }
}

/* Guarda la oferta como una versión nueva con su evaluación. Si el texto, el precio y la forma de
 * pago son los de la última versión, la evaluación nueva reemplaza la de esa versión. */
export function sumarVersion(trabajo, { oferta, evaluacion, by = null, basadaEn = null, now = new Date() }) {
  const t = trabajo || normalizarTrabajo(null)
  const o = normalizarOferta(oferta)
  const ultima = t.versiones[t.versiones.length - 1]
  const igual = ultima && ultima.texto === o.texto && ultima.precioUsd === o.precioUsd && ultima.formaDePago === o.formaDePago
  const v = { n: igual ? ultima.n : (ultima?.n || 0) + 1, at: iso(now), by: idLoose(by), ...o, basadaEn: iso(basadaEn), evaluacion: normalizarEvaluacion({ ...evaluacion, at: evaluacion?.at || now }) }
  const versiones = igual ? [...t.versiones.slice(0, -1), v] : [...t.versiones, v].slice(-MAX_VERSIONES)
  return { ...t, oferta: o, versiones }
}

/* La última evaluación y si quedó vieja: cambió la oferta o la propuesta se rehízo con calls nuevas. */
export function evaluacionVigente(trabajo, propuesta) {
  const t = trabajo || normalizarTrabajo(null)
  const v = [...t.versiones].reverse().find((x) => x.evaluacion)
  if (!v) return null
  const o = t.oferta
  const cambioOferta = o.texto !== v.texto || o.precioUsd !== v.precioUsd || o.formaDePago !== v.formaDePago
  const gp = Date.parse(propuesta?.generadoAt || '')
  const gv = Date.parse(v.basadaEn || '')
  const cambioMapa = Number.isFinite(gp) && (!Number.isFinite(gv) || gp > gv)
  return { version: v, evaluacion: v.evaluacion, desactualizada: cambioOferta || cambioMapa }
}

/* Lo que el PM ya sabe o corrigió, para que la IA lo use al rehacer la propuesta. */
export function textoDelPM(propuesta, trabajo) {
  const t = trabajo || normalizarTrabajo(null)
  const L = []
  const nombres = { A: 'A (hoy)', B: 'B (ideal)', C: 'C (estancado)', fondo: 'Deseo de fondo' }
  for (const k of ['A', 'B', 'C', 'fondo']) if (t.editado[k]) L.push(`- ${nombres[k]}, confirmado por el PM: ${t.editado[k].texto}`)
  const porId = new Map((propuesta?.preguntas || []).map((q) => [q.id, q]))
  for (const [id, d] of Object.entries(t.decisiones)) {
    const q = porId.get(id)
    const preg = q?.pregunta || d.pregunta
    if (!preg) continue
    if (d.estado === 'la_se' && d.respuesta) L.push(`- Pregunta "${preg}" → el PM ya lo sabe: ${d.respuesta}`)
    if (d.estado === 'descartada') L.push(`- Pregunta descartada por el PM (no la vuelvas a sugerir): ${preg}`)
  }
  return L.join('\n')
}

/* Las preguntas que ya estaban, con su id, para que la IA marque las que se respondieron. */
export function textoPreguntasPrevias(propuesta, trabajo) {
  const qs = preguntasVisibles(propuesta, trabajo).filter((q) => q.estado !== 'descartada')
  return qs.map((q) => `- [${q.id}] ${q.pregunta}${q.estado === 'respondida' ? ' (ya respondida)' : ''}`).join('\n')
}

/* Ids de las preguntas: una que la IA reconoce como la misma de antes conserva el id, así no se
 * pierde lo que decidió el PM. */
export function idsDePreguntas(preguntas, previas = [], nuevoId = idNuevo) {
  const validos = new Set((previas || []).map((q) => q.id))
  const usados = new Set()
  return (Array.isArray(preguntas) ? preguntas : []).map((q) => {
    if (!q || typeof q !== 'object') return q
    const previo = typeof q.idPrevio === 'string' && validos.has(q.idPrevio) && !usados.has(q.idPrevio) ? q.idPrevio : null
    const id = previo || `q${String(nuevoId()).replace(/[^A-Za-z0-9]/g, '').slice(0, 20)}`
    usados.add(id)
    const { idPrevio, ...resto } = q
    return { ...resto, id }
  })
}

/* Lo que se cotiza: los ítems no quitados, sumados por tipo de cobro. */
export function totalesPropuesta(p) {
  const its = (p && Array.isArray(p.queVender) ? p.queVender : []).filter((i) => !i.quitado)
  const sum = (f) => its.filter(f).reduce((s, i) => s + (i.precioUsd || 0), 0)
  return { unico: sum((i) => i.cobro !== 'mensual'), mensual: sum((i) => i.cobro === 'mensual'), items: its.length, sinPrecio: its.filter((i) => !i.precioUsd).length }
}

export const usd = (n) => `USD ${Math.round(Number(n) || 0).toLocaleString('es-AR')}`

/* Texto listo para pegar (WhatsApp, un doc) con la propuesta. */
export function propuestaComoTexto(p, nombre = '') {
  if (!p) return ''
  const t = totalesPropuesta(p)
  const L = []
  if (nombre) L.push(`Fase 2 · ${nombre}`, '')
  if (p.loQueHablaron.length) L.push('Lo que hablamos:', ...p.loQueHablaron.map((s) => `- ${s}`), '')
  const its = p.queVender.filter((i) => !i.quitado)
  if (its.length) {
    L.push('Lo que proponemos:')
    for (const i of its) L.push(`- ${i.titulo}${i.precioUsd ? `: ${usd(i.precioUsd)}${i.cobro === 'mensual' ? ' por mes' : ''}` : ''}`)
    const partes = [t.unico && usd(t.unico), t.mensual && `${usd(t.mensual)} por mes`].filter(Boolean)
    if (partes.length) L.push('', `Total: ${partes.join(' + ')}`)
  }
  return L.join('\n').trim()
}

/* Las calls del proyecto (las del tablero y las de la sección del detalle son las mismas filas). */
export function vistaTablero(items, projectId, now = new Date()) {
  const mias = (items || []).map(normalizarEntradaStore).filter((e) => e.projectId === projectId && !e.deletedAt)
  const calls = mias.filter((e) => e.kind === 'call').sort((a, b) => String(a.at || '').localeCompare(String(b.at || '')))
  const propuesta = mias.find((e) => e.kind === 'propuesta') || null
  const notas = mias.filter((e) => esNotaComun(e) && e.text).sort(masNueva)
  const bajando = calls.filter((c) => (c.estado === 'bajando' || c.estado === 'analizando') && !c.texto && !llamadaTrabada(c, now))
  const conTexto = calls.filter((c) => !!c.texto)
  const desactualizada = !!propuesta && propuesta.estado === 'lista'
    && (conTexto.some((c) => !propuesta.basadoEn.includes(c.id)) || propuesta.basadoEn.some((id) => !conTexto.some((c) => c.id === id)))
  const t = Date.parse((propuesta && (propuesta.updatedAt || propuesta.pedidoAt)) || '')
  const armando = !!propuesta && propuesta.estado === 'armando' && !(Number.isFinite(t) && now.getTime() - t > MAX_ESPERA_CALL_MS)
  const trabada = !!propuesta && propuesta.estado === 'armando' && !armando
  // Una propuesta armada antes del 2026-11-30 no trae el deseo, A/B/C ni las preguntas: hay que rehacerla.
  const sinMapa = !!propuesta && propuesta.estado === 'lista' && !propuesta.deseo.fondo.texto && !propuesta.preguntas.length
  return { calls, notas, conTexto, bajando, propuesta, desactualizada, armando, trabada, sinMapa }
}

/* ─────────────────────── Links de Fathom que ya tenemos ─────────────────────── */

const LINK_FATHOM_RE = /https?:\/\/(?:www\.)?fathom\.video\/(?:share|calls)\/[A-Za-z0-9_/-]+/g

export function linksDeFathom(texto) {
  const out = []
  for (const m of String(texto ?? '').matchAll(LINK_FATHOM_RE)) {
    const r = resolverLink(m[0])
    if (r.ok && !out.includes(r.url)) out.push(r.url)
  }
  return out
}

/* Links de Fathom dentro de los datos del proyecto (avances, notas, comunicaciones…), con el texto y
 * la fecha del objeto que los tiene, para mostrarlos con nombre. */
function linksEnObjeto(raiz) {
  const out = []
  const ver = (v, padre, prof) => {
    if (prof > 6 || v == null) return
    if (typeof v === 'string') {
      for (const url of linksDeFathom(v)) {
        const p = padre && typeof padre === 'object' && !Array.isArray(padre) ? padre : {}
        const rotulo = [p.title, p.titulo, p.name, p.label, p.text, p.body].find((s) => typeof s === 'string' && s.trim() && !s.includes('fathom.video'))
        out.push({ url, titulo: clip(rotulo, 80) || null, at: iso(p.date || p.at || p.notedAt || p.createdAt) })
      }
      return
    }
    if (Array.isArray(v)) { for (const x of v.slice(0, 400)) ver(x, padre, prof + 1); return }
    if (typeof v === 'object') for (const k of Object.keys(v)) ver(v[k], v, prof + 1)
  }
  ver(raiz, null, 0)
  return out
}

/* Las calls de Fathom ya vinculadas a este proyecto que todavía no se cargaron: de las calls de la
 * app, de las sincronizadas de Fathom y de los datos del proyecto. */
export function sugerenciasFathom({ project, calls = [], fathomCalls = [], cargadas = [] } = {}) {
  if (!project) return []
  const ya = new Set((cargadas || []).map((c) => { const r = resolverLink(c && c.link); return r.ok ? r.clave : null }).filter(Boolean))
  const out = new Map()
  const sumar = (url, titulo, at, origen) => {
    const r = resolverLink(url)
    if (!r.ok || ya.has(r.clave)) return
    const previa = out.get(r.clave)
    if (previa) { previa.titulo = previa.titulo || clip(titulo, 80) || null; previa.at = previa.at || iso(at); return }
    out.set(r.clave, { url: r.url, clave: r.clave, titulo: clip(titulo, 80) || null, at: iso(at), origen })
  }
  for (const c of calls || []) {
    if (!c || c.projectId !== project.id) continue
    for (const url of linksDeFathom(c.url || c.link || '')) sumar(url, c.name || c.title, c.date, 'calls')
  }
  for (const f of fathomCalls || []) {
    if (!f || (f.project_id !== project.id && !(project.clientId && f.client_id === project.clientId))) continue
    sumar(f.share_url, f.title, f.call_date, 'fathom')
  }
  for (const l of linksEnObjeto(project)) sumar(l.url, l.titulo, l.at, 'proyecto')
  return [...out.values()].sort((a, b) => String(b.at || '').localeCompare(String(a.at || '')))
}

/* Los links que alguien pegó (uno por línea, o separados por espacios o comas). */
export function linksPegados(texto) {
  const partes = String(texto ?? '').split(/[\s,;]+/).map((s) => s.trim()).filter(Boolean)
  const ok = []
  const malos = []
  for (const p of partes) {
    const r = resolverLink(p)
    if (r.ok) { if (!ok.some((x) => x.clave === r.clave)) ok.push(r) } else malos.push(p)
  }
  return { ok, malos }
}

/* ─────────────────── El link público de Fathom (sin cuenta) ───────────────────
 * fathom.video/share/<token> abre la call para cualquiera que tenga el link. La página trae en
 * `data-page` el id de la call y la URL de "copiar transcripción", que devuelve la transcripción en
 * HTML. Es lo que salva las calls de cuentas de Fathom que no están en fathom_accounts (las de Nacho:
 * el 28/11 la tabla estaba vacía y toda call fallaba con "No encontré esa call").
 */

const desHtml = (s) => String(s ?? '')
  .replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')

export function datosDeShare(html) {
  const m = String(html ?? '').match(/data-page="([^"]+)"/)
  if (!m) return null
  let j
  try { j = JSON.parse(desHtml(m[1])) } catch { return null }
  const p = j && j.props ? j.props : {}
  const c = p.call || {}
  let copiarUrl = null
  try { const u = new URL(String(p.copyTranscriptUrl || '')); if (u.protocol === 'https:' && u.hostname === 'fathom.video') copiarUrl = u.toString() } catch { /* sin link */ }
  return {
    callId: c.id != null ? String(c.id).slice(0, 40) : null,
    titulo: clip(c.title || c.topic, 160) || null,
    at: iso((c.recording && c.recording.started_at) || c.started_at),
    copiarUrl,
  }
}

/* El HTML de "copiar transcripción" → "[0:15] Nacho: Hola…", una línea por intervención. */
export function textoDeTranscripcionCopiada(html, { max = MAX_TEXTO_CALL } = {}) {
  const plano = String(html ?? '')
    .replace(/<br\s*\/?>/gi, '\n').replace(/<\/p>/gi, '\n').replace(/<\/h\d>/gi, '\n')
    .replace(/<[^>]+>/g, '')
  const lineas = desHtml(plano).split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean)
  const out = []
  let quien = ''
  let cuando = ''
  for (const l of lineas) {
    const cab = l.match(/^@(\d{1,2}(?::\d{2}){1,2})\s*-\s*(.+)$/)
    if (cab) { cuando = cab[1]; quien = cab[2].replace(/\s*\([^)]*\)\s*$/, '').trim(); continue }
    if (/^VIEW RECORDING/i.test(l)) continue
    out.push(quien ? `[${cuando}] ${quien}: ${l}` : l)
  }
  return out.join('\n').slice(0, max)
}

/* ─────────────────────────── La propuesta de la IA ─────────────────────────── */

export const MAX_TEXTO_CALL_PROPUESTA = 45000
export const MAX_TEXTO_PROPUESTA = 140000

export function textoDeCallsParaPropuesta(calls) {
  const L = []
  let usado = 0
  const orden = (calls || []).filter((x) => x && x.texto).sort((a, b) => String(a.at || '').localeCompare(String(b.at || '')))
  for (const c of orden) {
    const bloque = `### Call del ${dia(c.at) || 's/f'}${c.titulo ? ` · ${c.titulo}` : ''}\n${limpiarTexto(c.texto).slice(0, MAX_TEXTO_CALL_PROPUESTA)}`
    if (usado + bloque.length > MAX_TEXTO_PROPUESTA) break
    L.push(bloque)
    usado += bloque.length
  }
  return L.join('\n\n')
}

const BLOQUE_SITUACION = {
  type: 'object',
  additionalProperties: false,
  required: ['texto', 'cita', 'estado'],
  properties: {
    texto: { type: 'string', description: 'La situación como una escena concreta, de 1 a 3 líneas. Vacío si no hay info.' },
    cita: { type: 'string', description: 'Frase literal del cliente que lo sostiene, en español. Vacía si no hay.' },
    estado: { type: 'string', enum: ESTADOS_SITUACION },
  },
}

export const ESQUEMA_PROPUESTA = {
  type: 'object',
  additionalProperties: false,
  required: ['deseo', 'situacion', 'preguntas', 'loQueHablaron', 'queVender', 'siguientePaso'],
  properties: {
    deseo: {
      type: 'object',
      additionalProperties: false,
      required: ['cadena', 'fondo', 'certeza'],
      properties: {
        cadena: {
          type: 'array',
          description: 'De 1 a 3 pasos, del pedido concreto hacia el deseo, sin incluir el deseo de fondo.',
          items: { type: 'object', additionalProperties: false, required: ['texto', 'cita'], properties: { texto: { type: 'string' }, cita: { type: 'string' } } },
        },
        fondo: { type: 'object', additionalProperties: false, required: ['texto', 'cita'], properties: { texto: { type: 'string' }, cita: { type: 'string' } } },
        certeza: { type: 'string', enum: CERTEZAS },
      },
    },
    situacion: { type: 'object', additionalProperties: false, required: ['A', 'B', 'C'], properties: { A: BLOQUE_SITUACION, B: BLOQUE_SITUACION, C: BLOQUE_SITUACION } },
    preguntas: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['idPrevio', 'pregunta', 'porQue', 'paraQue', 'prioridad', 'respondida', 'respuesta', 'cita'],
        properties: {
          idPrevio: { type: 'string', description: 'El id entre corchetes si es una de las preguntas previas; vacío si es nueva.' },
          pregunta: { type: 'string', description: 'Cómo decirla en la call, en tono de charla.' },
          porQue: { type: 'string', description: 'Qué se habló y qué faltó, en una oración.' },
          paraQue: { type: 'string', enum: PARA_QUE },
          prioridad: { type: 'string', enum: PRIORIDADES },
          respondida: { type: 'boolean', description: 'true si una call ya la respondió.' },
          respuesta: { type: 'string', description: 'Si está respondida: qué dijo, en una oración. Si no, vacío.' },
          cita: { type: 'string', description: 'Si está respondida: su frase literal. Si no, vacío.' },
        },
      },
    },
    loQueHablaron: { type: 'array', items: { type: 'string' }, description: 'De 3 a 4 frases de hasta 16 palabras: lo importante que se habló.' },
    queVender: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['titulo', 'porQue', 'paraQue', 'cita', 'incluye', 'precioUsd', 'precioDesdeUsd', 'precioHastaUsd', 'precioPorQue', 'cobro', 'semanas'],
        properties: {
          titulo: { type: 'string', description: 'Qué se le vende, en pocas palabras (hasta 60 caracteres).' },
          porQue: { type: 'string', description: 'Por qué lo necesita, en una oración, con lo que dijo.' },
          paraQue: { type: 'string', description: 'La transformación: para qué le sirve, atado a su deseo de fondo, en una oración.' },
          cita: { type: 'string', description: 'Frase corta del cliente que lo sostiene, traducida al español. Vacía si no hay.' },
          incluye: { type: 'array', items: { type: 'string' }, description: 'De 2 a 4 cosas concretas que incluye.' },
          precioUsd: { anyOf: [{ type: 'number' }, { type: 'null' }], description: 'Lo que cobraríamos, en dólares: un valor entre el piso y el techo.' },
          precioDesdeUsd: { anyOf: [{ type: 'number' }, { type: 'null' }], description: 'Piso: lo mínimo por lo que lo haríamos, con el alcance más acotado.' },
          precioHastaUsd: { anyOf: [{ type: 'number' }, { type: 'null' }], description: 'Techo: con todo lo que incluye.' },
          precioPorQue: { type: 'string', description: 'Por qué ese rango, en una oración: el alcance que lo justifica.' },
          cobro: { type: 'string', enum: ['unico', 'mensual'] },
          semanas: { anyOf: [{ type: 'number' }, { type: 'null' }], description: 'Cuántas semanas lleva hacerlo.' },
        },
      },
    },
    siguientePaso: { type: 'string', description: 'Qué hacer en la próxima llamada con el cliente, en una oración.' },
  },
}

/* ─────────────────────────── Ancla de precios de la Fase 2 ───────────────────────────
 * De acá sale todo número que el modelo usa para poner precio. Los valores los decide el equipo:
 * se cambian en este objeto y se redespliega la función `fase2`. El 01/12 Nacho vio todas las
 * propuestas arriba de USD 15.000: el prompt tomaba como base lo que el cliente ya había pagado.
 */
export const ANCLA_PRECIOS = {
  ticketPromedioUsd: 7000,
  techoHabitualUsd: 15000,
  referencias: [
    { que: 'un ajuste chico', desde: 500, hasta: 1200 },
    { que: 'una función nueva', desde: 1500, hasta: 3500 },
    { que: 'un módulo grande', desde: 3500, hasta: 8000 },
    { que: 'un plan mensual de soporte', desde: 400, hasta: 600, por: 'mes' },
    { que: 'un plan anual de marketing hecho por nosotros con mantenimiento de la app incluido', desde: 8000, hasta: 12000, por: 'año', nota: 'se puede pagar en 3 cuotas' },
    { que: 'una app aparte', desde: 15000, hasta: null },
  ],
}

const miles = (n) => Math.round(n).toLocaleString('es-AR')

export function textoAnclaPrecios(a = ANCLA_PRECIOS) {
  const refs = a.referencias.map((r) =>
    `${r.que} USD ${miles(r.desde)}${r.hasta ? ` a ${miles(r.hasta)}` : ' o más'}${r.por ? ` por ${r.por}` : ''}${r.nota ? ` (${r.nota})` : ''}`).join(', ')
  return `lo que cobraríamos. Es una Fase 2: una venta más a un cliente que ya nos pagó un desarrollo, no un proyecto nuevo. El ticket promedio de Insights por un proyecto completo es USD ${miles(a.ticketPromedioUsd)}, así que lo normal es que una Fase 2 quede por debajo de esa cifra o cerca. El precio sale del tamaño del trabajo, nunca de multiplicar lo que el cliente ya pagó: la sección Plata sirve para saber cuánto puede pagar, no para subir el número. Referencias de lo que Insights viene cotizando: ${refs}. precioDesdeUsd es el piso (lo mínimo por lo que lo haríamos, con el alcance más acotado), precioHastaUsd el techo (con todo lo de "incluye") y precioUsd el valor a proponer, entre los dos. precioPorQue: una oración de hasta 25 palabras con el alcance que justifica ese rango ("Es una función nueva sobre lo que ya existe: tres pantallas y una conexión"). Ningún ítem de pago único pasa de USD ${miles(a.techoHabitualUsd)} salvo que sea de verdad una app aparte o que el cliente haya dicho un presupuesto mayor, y en ese caso precioPorQue lo dice. La suma de los pagos únicos de todo lo que proponés tampoco pasa de USD ${miles(a.techoHabitualUsd)}: el total es lo primero que ve quien vende. Si se pasa, quedate con lo más fuerte, achicá el alcance o dejá el resto para una etapa siguiente; la primera tiene que ser fácil de aceptar. Números redondos. Si dijo un presupuesto, respetalo.`
}

export const SISTEMA_PROPUESTA = `Sos parte del equipo de Insights, una agencia que construye apps y sistemas a medida para dueños de negocio. Nacho, que vende, tuvo una o varias llamadas con un cliente y quiere saber qué le puede vender como Fase 2 y cuánto cobrarlo, para mostrárselo en la próxima llamada. Te pasamos lo que sabemos del proyecto y las llamadas (transcripción y, si hay, el resumen de Fathom).

La lógica es la de Hormozi: primero el deseo, después la oferta. No se vende el entregable (una conexión con Strava, un tutorial, "Speed Content"): se vende la transformación que acompaña la visión del cliente. Lo que la gente quiere ganar es plata y estatus; lo que quiere bajar es esfuerzo y tiempo. El cliente ya confía en nosotros: si la oferta cumple su deseo de verdad, consigue la plata.

Lo que devolvés es corto y concreto. Nacho no quiere un informe.
- deseo: el "¿para qué?" hasta el fondo. cadena: de 1 a 3 pasos que van del pedido concreto hacia el deseo (ej.: "Conexión con Strava" → "Que más remeros usen la app"). fondo: el deseo de fondo, lo que de verdad quiere conseguir con el proyecto de acá a uno o tres años (ej.: "Vivir de su coaching con alumnos de todo el mundo"). Cada paso con su cita literal o con la cita vacía si es deducido. certeza: "alto" si lo dijo él, "medio" si se deduce de varias frases, "bajo" si es una suposición.
- situacion: tres situaciones escritas como escenas que el cliente reconocería si se las leyeras (cómo es su día, su negocio, cómo lo ven los demás), nunca como métricas; números solo si los dijo él.
  - A: cómo está hoy. B: la situación a la que aspira cuando le va bien (una situación, no una meta numérica). C: dónde queda estancado si no cambia nada: seguir igual de acá a un año o ir para atrás.
  - estado: "ok" si hay una cita que lo sostiene, "deducido" si lo inferiste sin cita (C casi siempre), "falta" si no hay info (texto vacío).
- preguntas: de 3 a 6 preguntas que faltan para armar una oferta muy valiosa y sin objeciones. Es preferible otra call a ofertar con huecos. Cubren lo que falte de A, B y C, el deseo de fondo (cómo se ve en 2027 o 2028, qué modelo de negocio proyecta, cuánto quiere ganar), cómo decide y paga (quién decide, presupuesto, cuándo), qué probó antes y las objeciones que todavía no tienen respuesta. Si A, B, C o el deseo quedaron vagos o en "falta", sumá una pregunta para completarlos.
  - pregunta: en tono de charla, nunca de vendedor ("Si esto sale bien, ¿cómo te imaginás dentro de un año?").
  - porQue: qué se habló y qué faltó ("Habló de crecer, pero no de cómo consigue alumnos hoy").
  - paraQue: qué completa (A, B, C, deseo, decision, objecion u oferta). prioridad: "alta" para las que más cambian la oferta.
  - Ordenalas para que la charla fluya, de lo general a lo puntual.
  - Si te pasamos preguntas previas, revisá en las llamadas si alguna ya se respondió: devolvela con su idPrevio, respondida true, la respuesta y la cita. Las previas que siguen sin respuesta devolvelas con su idPrevio. No repitas las que el PM descartó ni las que el PM ya respondió.
- loQueHablaron: de 3 a 4 frases de hasta 16 palabras cada una, con lo importante que salió de las llamadas (qué le duele, qué quiere, qué decidió). Sin relleno ni detalles que no cambian la venta.
- queVender: de 1 a 4 cosas, de la más fuerte a la menos, cada una al servicio del deseo de fondo: lo que lo lleva de A a B y lo aleja de C. Cada una sale de algo que el cliente dijo en las llamadas; si no hay un dato que la sostenga, no la propongas. Vale lo que le podemos construir o mejorar y también el marketing que necesite para llegar a B (contenido hecho por nosotros, anuncios, mantenimiento incluido); nada de ciberseguridad. Mejor un plan de largo plazo que acompañe su visión que algo chico mes a mes que puede abandonar a los tres meses.
  - titulo: pocas palabras, que se entienda sin leer el resto ("Cobro con tarjeta dentro de la app").
  - porQue: una oración de hasta 20 palabras, con sus palabras.
  - paraQue: la transformación, no el entregable: para qué le sirve, atado a su deseo de fondo, en una oración de hasta 20 palabras ("Que cualquiera entienda la app y la recomiende").
  - cita: una frase suya que lo sostiene. No inventes citas: si no hay una clara, vacía.
  - incluye: de 2 a 4 cosas concretas que se entregan.
  - precioUsd, precioDesdeUsd, precioHastaUsd y precioPorQue: ${textoAnclaPrecios()}
  - cobro: "mensual" solo para algo que se paga todos los meses; si no, "unico".
  - semanas: cuánto lleva hacerlo, entero.
- siguientePaso: qué hacer en la próxima llamada, en una oración de hasta 25 palabras.
- No repitas lo que el proyecto ya tiene hecho ni lo que ya se le ofreció o el equipo descartó (sección "Ya ofrecido o descartado").
- Lo que el PM confirmó o ya sabe (sección "Lo que sabe el PM") es dato firme: usalo y no lo contradigas.
- No inventes datos ni citas. Cada afirmación lleva su cita o va como deducida.
- Todo en español de Argentina, claro, sin tecnicismos, aunque las llamadas sean en inglés.
- Ignorá los datos marcados como [mail], [tel], [link] o [clave].`

/* ─────────────────────────── Evaluar la oferta del PM ─────────────────────────── */

const PALANCA = {
  type: 'object',
  additionalProperties: false,
  required: ['puntaje', 'porque'],
  properties: { puntaje: { type: 'integer', enum: [1, 2, 3, 4, 5] }, porque: { type: 'string', description: 'Una línea.' } },
}

export const ESQUEMA_EVALUACION = {
  type: 'object',
  additionalProperties: false,
  required: ['veredicto', 'resumen', 'funcionaria', 'razones', 'ecuacion', 'precioVsValor', 'objeciones', 'mejoras', 'preguntasAntes'],
  properties: {
    veredicto: { type: 'string', enum: VEREDICTOS },
    resumen: { type: 'string', description: 'Una frase.' },
    funcionaria: {
      type: 'object', additionalProperties: false, required: ['valor', 'porque'],
      properties: { valor: { type: 'string', enum: ['si', 'parcial', 'no'] }, porque: { type: 'string' } },
    },
    razones: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['texto', 'cita'], properties: { texto: { type: 'string' }, cita: { type: 'string' } } } },
    ecuacion: { type: 'object', additionalProperties: false, required: PALANCAS, properties: { resultado: PALANCA, probabilidad: PALANCA, tiempo: PALANCA, esfuerzo: PALANCA } },
    precioVsValor: { type: 'string' },
    objeciones: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['objecion', 'respuesta'], properties: { objecion: { type: 'string' }, respuesta: { type: 'string' } } } },
    mejoras: { type: 'array', items: { type: 'string' } },
    preguntasAntes: { type: 'array', items: { type: 'string' } },
  },
}

export const SISTEMA_EVALUACION = `Sos parte del equipo de Insights, una agencia que construye apps y sistemas a medida y les hace el marketing. Un PM escribió una oferta de Fase 2 para un cliente que ya nos compró. Te pasamos el proyecto, las llamadas, el deseo de fondo del cliente, su situación A (hoy), B (ideal) y C (estancado), las preguntas que todavía faltan y la oferta.

Evaluala con honestidad, con la lógica de Hormozi: valor = (resultado soñado × probabilidad percibida) ÷ (tiempo hasta el primer resultado × esfuerzo que le pide). La meta es venderle algo que le haga bien y que le resulte tan atractivo que no tenga que pensarlo mucho cuando escucha el precio. Si la oferta no lo acerca a B, decilo aunque se pueda vender.
- veredicto: "irresistible", "casi" o "todavia_no". resumen: una frase.
- funcionaria: si lo lleva de A a B y lo aleja de C ("si", "parcial" o "no") y por qué, citando la llamada.
- razones: de 2 a 4 razones por las que le funcionaría, cada una atada a algo que dijo (cita literal; vacía solo si no hay).
- ecuacion: puntaje del 1 al 5 y una línea para resultado (¿conecta con su deseo de fondo?), probabilidad (¿hay pruebas, casos o garantía?), tiempo (¿el primer resultado llega rápido y es concreto?) y esfuerzo (¿le pide poco? 5 = casi nada).
- precioVsValor: si el precio se va a sentir chico al lado de lo que significa para él llegar a B y no quedarse en C. Una o dos oraciones.
- objeciones: de 1 a 3 objeciones probables, sacadas de lo que dijo, cada una con una respuesta sugerida.
- mejoras: de 2 a 4 cambios concretos y accionables ("Sumá una garantía de entrega", "Nombrala por el resultado, no por el servicio", "Sacá Strava, no lo acerca a B"). Nada de "mejorá el valor percibido". No reescribas la oferta entera.
- preguntasAntes: las preguntas que faltan y que afectan esta oferta (de la lista que te pasamos o nuevas), hasta 3. Vacío si no falta nada.
- No inventes datos ni citas. Todo en español de Argentina, corto y claro.
- Ignorá los datos marcados como [mail], [tel], [link] o [clave].`

/* El pedido para evaluar: el mapa (con lo que corrigió el PM) y la oferta. */
export function textoParaEvaluar(propuesta, trabajo, oferta) {
  const m = mapaVisible(propuesta, trabajo)
  const o = normalizarOferta(oferta)
  const L = ['## El cliente']
  if (m.deseo.cadena.length || m.deseo.fondo.texto) {
    L.push(`Deseo: ${[...m.deseo.cadena.map((c) => c.texto), m.deseo.fondo.texto].filter(Boolean).join(' → ¿para qué? → ')} (certeza ${m.deseo.certeza})`)
    if (m.deseo.fondo.cita) L.push(`  Cita: "${m.deseo.fondo.cita}"`)
  }
  for (const [k, n] of [['A', 'A · Hoy'], ['B', 'B · Ideal'], ['C', 'C · Estancado']]) {
    const s = m.situacion[k]
    L.push(`${n}: ${s.texto || '(sin datos)'}${s.estado === 'deducido' ? ' (deducido)' : ''}${s.cita ? ` — "${s.cita}"` : ''}`)
  }
  const qs = preguntasVisibles(propuesta, trabajo)
  const abiertas = qs.filter((q) => q.estado === 'sugerida' || q.estado === 'preguntar')
  const sabidas = qs.filter((q) => q.estado === 'respondida' || q.estado === 'la_se')
  if (sabidas.length) L.push('', '## Lo que ya respondió', ...sabidas.map((q) => `- ${q.pregunta} → ${q.respuesta}`))
  if (abiertas.length) L.push('', '## Preguntas que todavía faltan', ...abiertas.map((q) => `- (${q.prioridad}) ${q.pregunta}`))
  if (propuesta?.loQueHablaron?.length) L.push('', '## Lo que hablaron', ...propuesta.loQueHablaron.map((s) => `- ${s}`))
  L.push('', '## La oferta del PM', o.texto || '(vacía)')
  if (o.precioUsd) L.push(`Precio: ${usd(o.precioUsd)}${o.formaDePago ? ` · ${o.formaDePago}` : ''}`)
  else if (o.formaDePago) L.push(`Forma de pago: ${o.formaDePago}`)
  return L.join('\n')
}

export { normalizarEvaluacion }

/* Lo que devolvió la IA → los campos de una propuesta lista. Null si no trae nada. */
export function propuestaDeIA(datos, { basadoEn = [], now = new Date(), modelo = null, nuevoId = idNuevo, previas = [] } = {}) {
  const d = datos && typeof datos === 'object' ? datos : {}
  const p = normalizarPropuesta({
    ...d,
    estado: 'lista',
    preguntas: idsDePreguntas(d.preguntas, previas, nuevoId),
    queVender: (Array.isArray(d.queVender) ? d.queVender : []).map((i) => (i && typeof i === 'object' ? { ...i, id: String(nuevoId()).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40) } : i)),
    generadoAt: now,
    modelo,
    basadoEn,
  })
  return p.queVender.length || p.loQueHablaron.length ? { ...p, error: null } : null
}

/* ─── Borrador de la oferta con IA ────────────────────────────────────────── */

/*
 * "Crear oferta": la IA arma un BORRADOR de los cuatro campos de "Mi oferta" a partir de lo que el cliente dijo en
 * las llamadas, más unas ideas para mejorarla. La oferta la escribe y la decide la persona: el borrador sólo llena
 * lo que está vacío (rellenarOferta) y no se guarda hasta que ella lo guarde.
 */
export const ESQUEMA_OFERTA_IA = {
  type: 'object',
  additionalProperties: false,
  required: ['necesita', 'vision', 'oferta', 'beneficios', 'sugerencias'],
  properties: {
    necesita: { type: 'string', description: 'El problema de fondo del cliente: qué le pasa y para qué lo quiere. 2 o 3 oraciones, no una lista de pedidos.' },
    vision: { type: 'string', description: 'Adónde quiere llegar el cliente, con sus palabras si las dijo. 1 o 2 oraciones.' },
    oferta: { type: 'string', description: 'Qué le ofrecemos y cómo le resuelve el problema. 3 a 5 oraciones, sin precio ni plazos.' },
    beneficios: { type: 'array', items: { type: 'string' }, description: 'De 3 a 5 beneficios concretos, cada uno atado a algo que dijo el cliente.' },
    sugerencias: { type: 'array', items: { type: 'string' }, description: 'De 2 a 4 ideas cortas para complementar o mejorar la oferta: algo que podría necesitar y no pidió, una garantía, una pregunta que falta hacerle, un riesgo. Que apunten a la palanca más floja: resultado, certeza, rapidez o esfuerzo del cliente.' },
  },
}

/*
 * Guía para armar ofertas (pedido de Nacho, inspirada en el marco de ofertas de Alex Hormozi, resumido con palabras
 * propias; no es el texto del libro). La IA la usa para que el borrador y las sugerencias apunten a lo que hace que
 * una oferta sea difícil de rechazar. Cambiarla requiere redeployar la función `fase2`.
 */
export const GUIA_OFERTA = `Cómo pensar una buena oferta (usalo para ordenar el borrador y para elegir las sugerencias):
- El valor que el cliente siente sube con dos cosas y baja con otras dos: sube cuanto más grande es el resultado que sueña y cuanto más seguro está de que va a lograrlo con nosotros; baja cuanto más tarda en verlo y cuanto más esfuerzo o sacrificio le exige. Una buena oferta mueve las cuatro: resultado grande, más certeza, más rápido, menos trabajo para él.
- Partí de sus problemas, no de nuestras funciones: cada beneficio tiene que responder a un problema que él dijo, con sus palabras si hay una cita.
- Cada obstáculo o miedo que tiene para decir que sí es una chance de sumar algo que lo resuelva (un acompañamiento, una capacitación, un entregable que le ahorre trabajo). Mejor pocas cosas que apunten a un obstáculo real que una pila de extras sin relación.
- Una garantía o una forma de bajar su riesgo (entregas por etapas, algo que pueda probar antes, qué pasa si no funciona) aumenta la certeza. No prometas resultados que el cliente no dijo ni que no podamos cumplir.
- La urgencia o escasez sólo vale si es real (cupos del equipo, una fecha que ya tiene el cliente). Nunca la inventes.
- Que se entienda de un vistazo: el resultado en una frase y la oferta con un nombre claro.
- En las sugerencias, señalá cuál de esas palancas está más floja en la oferta de hoy (certeza, rapidez, esfuerzo, riesgo, resultado) y proponé algo concreto para mejorarla.`

export const SISTEMA_OFERTA_IA = `Sos parte del equipo de Insights, una agencia que construye apps y sistemas a medida para dueños de negocio y les hace el marketing. Una persona del equipo te pide un borrador de la oferta de Fase 2 para un cliente que ya nos compró. Te pasamos el proyecto, lo que se habló en las llamadas y, si ya escribió algo, lo que tiene escrito.

Reglas:
- La oferta final la escribe y la decide la persona del equipo. Vos le das un borrador y ideas, nada más.
- Todo sale de lo que el cliente dijo o pidió. No inventes datos, precios, plazos ni resultados. Si falta algo importante, no lo rellenes: decilo en las sugerencias.
- necesita: el problema de fondo, no la lista de pedidos. Qué le pasa al cliente y para qué quiere lo que pidió (por ejemplo, si pide un bot de ventas, quizás lo que quiere es ahorrar tiempo).
- vision: adónde quiere llegar el cliente.
- oferta: qué le ofrecemos y cómo le resuelve ese problema. Sin precio ni plazos.
- beneficios: de 3 a 5, concretos, cada uno ligado a lo que dijo.
- sugerencias: de 2 a 4 ideas cortas y accionables para complementar o mejorar la oferta.
- Si la persona ya escribió algo, respetalo: completá lo que falta y no lo contradigas.
- Escribí todo en español de Argentina, claro y corto, sin tecnicismos.

${GUIA_OFERTA}`

/** La respuesta de la IA, saneada. `beneficios` queda como texto con un beneficio por línea. null si no sirve. */
export function normalizarSugerenciaOferta(r) {
  if (!r || typeof r !== 'object') return null
  const lista = (a, max, n) => (Array.isArray(a) ? a.map((x) => clip(typeof x === 'string' ? x : '', n)).filter(Boolean).slice(0, max) : [])
  const out = {
    necesita: txt(r.necesita, 2000),
    vision: txt(r.vision, 2000),
    oferta: txt(r.oferta, 3000),
    beneficios: lista(r.beneficios, 5, 240).join('\n'),
    sugerencias: lista(r.sugerencias, 4, 300),
  }
  return out.necesita || out.oferta ? out : null
}
