/*
 * Piezas visuales de una presentación (pedido de Nacho, 06/12): en vez de contar "en la Fase 2 te hacemos una
 * landing", se MUESTRA la landing, armada con la marca del cliente (src/lib/marca.js), y se usa en vivo al
 * presentar. Se edita con un clic sobre la misma vista previa (src/presentaciones/Estudio.jsx).
 *
 * Una pieza va dentro de un cuadro del árbol (`nodo.pieza`) y es una lista de secciones con la misma forma
 * para todos los tipos: { id, tipo, titulo, texto, boton, imagen, items: [{ id, titulo, texto, valor }] }.
 * Cada tipo de pieza dibuja sus secciones a su manera (src/presentaciones/Pieza.jsx).
 *
 * Puro y sin React: lo usan src/lib/presentaciones.js, src/presentaciones/* y tests/piezas.test.js.
 */

import { idNuevo } from './fase2.js'

export const TIPOS_PIEZA = [
  { key: 'landing', label: 'Landing page', corto: 'Landing', icono: '▤', marco: 'navegador' },
  { key: 'app', label: 'Pantallas de app', corto: 'App', icono: '▯', marco: 'celular' },
  { key: 'dashboard', label: 'Dashboard', corto: 'Dashboard', icono: '▥', marco: 'navegador' },
  { key: 'email', label: 'Email', corto: 'Email', icono: '✉', marco: 'correo' },
  { key: 'whatsapp', label: 'WhatsApp', corto: 'WhatsApp', icono: '◍', marco: 'celular' },
]

export const SECCIONES = {
  landing: [
    { key: 'hero', label: 'Portada' },
    { key: 'logos', label: 'Confían en nosotros' },
    { key: 'numeros', label: 'Números' },
    { key: 'beneficios', label: 'Beneficios' },
    { key: 'destacado', label: 'Imagen y texto' },
    { key: 'pasos', label: 'Cómo funciona' },
    { key: 'texto', label: 'Texto / Sobre nosotros' },
    { key: 'testimonio', label: 'Testimonio' },
    { key: 'precios', label: 'Precios' },
    { key: 'faq', label: 'Preguntas frecuentes' },
    { key: 'contacto', label: 'Contacto' },
    { key: 'cta', label: 'Llamado final' },
  ],
  app: [{ key: 'pantalla', label: 'Pantalla' }],
  dashboard: [
    { key: 'kpis', label: 'Números clave' },
    { key: 'grafico', label: 'Gráfico' },
    { key: 'tabla', label: 'Tabla' },
  ],
  email: [
    { key: 'encabezado', label: 'Encabezado' },
    { key: 'parrafo', label: 'Párrafo' },
    { key: 'lista', label: 'Lista' },
    { key: 'boton', label: 'Botón' },
  ],
  whatsapp: [
    { key: 'negocio', label: 'Mensaje del negocio' },
    { key: 'cliente', label: 'Mensaje del cliente' },
  ],
}

/*
 * Diseños de cada sección de la landing (pedido de Nacho, 07/12: "siempre minimalista, que se vea linda y que
 * se puedan agregar las secciones que el cliente quiera"). El primero es el de arranque. Las demás piezas no
 * tienen variantes: su sección guarda variante ''.
 */
export const VARIANTES = {
  'landing:hero': [{ key: 'centrado', label: 'Centrado' }, { key: 'partido', label: 'Con imagen al costado' }, { key: 'foto', label: 'Foto de fondo' }, { key: 'poster', label: 'Póster' }, { key: 'atleta', label: 'Persona recortada' }],
  'landing:beneficios': [{ key: 'columnas', label: 'Columnas' }, { key: 'tarjetas', label: 'Tarjetas' }, { key: 'lista', label: 'Lista' }],
  'landing:pasos': [{ key: 'linea', label: 'En línea' }, { key: 'tarjetas', label: 'Tarjetas' }],
  'landing:destacado': [{ key: 'izquierda', label: 'Imagen a la izquierda' }, { key: 'derecha', label: 'Imagen a la derecha' }],
  'landing:testimonio': [{ key: 'simple', label: 'Simple' }, { key: 'color', label: 'Con color' }],
  'landing:cta': [{ key: 'simple', label: 'Simple' }, { key: 'caja', label: 'Caja de color' }, { key: 'app', label: 'Descargar la app' }],
  'landing:numeros': [{ key: 'fila', label: 'En fila' }, { key: 'tarjetas', label: 'Tarjetas' }],
  'app:pantalla': [{ key: 'lista', label: 'Lista' }, { key: 'metricas', label: 'Métricas' }, { key: 'grafico', label: 'Gráfico' }, { key: 'personas', label: 'Personas' }, { key: 'videos', label: 'Videos' }],
}
export const variantesDe = (tipoPieza, tipoSec) => VARIANTES[`${tipoPieza}:${tipoSec}`] || []

export const MAX_SECCIONES = 20
export const MAX_ITEMS = 8

const clip = (s, n) => (typeof s === 'string' ? s.replace(/[ \t]+/g, ' ').replace(/\r/g, '').trim().slice(0, n) : '')
const ID_OK = /^[A-Za-z0-9_-]{1,80}$/
const idDe = (v) => (typeof v === 'string' && ID_OK.test(v) ? v : idNuevo())
const imagenOk = (v) => {
  if (typeof v !== 'string' || !v) return ''
  if (/^[A-Za-z0-9_-]{1,80}\/[A-Za-z0-9_.-]{1,120}$/.test(v)) return v
  if (/^https:\/\/[^\s"'<>]{1,1500}$/.test(v)) return v
  if (/^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(v) && v.length < 400000) return v
  return ''
}

export const tipoPieza = (k) => TIPOS_PIEZA.find((t) => t.key === k) || null
export const seccionesDe = (tipo) => SECCIONES[tipo] || []
export const labelSeccion = (tipo, sec) => (seccionesDe(tipo).find((s) => s.key === sec) || {}).label || 'Sección'

function normalizarItem(it) {
  if (!it || typeof it !== 'object') return null
  const imagen = imagenOk(it.imagen)
  return { id: idDe(it.id), titulo: clip(it.titulo, 100), texto: clip(it.texto, 300), valor: clip(it.valor, 40), ...(imagen ? { imagen } : {}) }
}

function normalizarSeccion(s, tipoPieza) {
  if (!s || typeof s !== 'object' || !seccionesDe(tipoPieza).some((x) => x.key === s.tipo)) return null
  const vs = variantesDe(tipoPieza, s.tipo)
  return {
    id: idDe(s.id),
    tipo: s.tipo,
    variante: vs.some((v) => v.key === s.variante) ? s.variante : (vs[0] ? vs[0].key : ''),
    etiqueta: clip(s.etiqueta, 40),
    titulo: clip(s.titulo, 140),
    texto: clip(s.texto, 700),
    boton: clip(s.boton, 40),
    imagen: imagenOk(s.imagen),
    ...(imagenOk(s.fondo) ? { fondo: imagenOk(s.fondo) } : {}),
    items: (Array.isArray(s.items) ? s.items : []).map(normalizarItem).filter(Boolean).slice(0, MAX_ITEMS),
  }
}

/** La pieza como se guarda en el cuadro; null si no hay (o no se entiende). */
export function normalizarPieza(p) {
  if (!p || typeof p !== 'object' || !tipoPieza(p.tipo)) return null
  const vistos = new Set()
  const secciones = (Array.isArray(p.secciones) ? p.secciones : [])
    .map((s) => normalizarSeccion(s, p.tipo)).filter(Boolean)
    .filter((s) => (vistos.has(s.id) ? false : (vistos.add(s.id), true)))
    .slice(0, MAX_SECCIONES)
  return { tipo: p.tipo, titulo: clip(p.titulo, 120), secciones }
}

/* ───────────────────────── Contenido de arranque ───────────────────────── */

const it = (titulo, texto = '', valor = '') => ({ titulo, texto, valor })

/** Sección nueva con texto de ejemplo, para que nunca arranque vacía. `c` = { titulo, detalle, nombre }. */
export function seccionNueva(tipoPieza, tipo, c = {}) {
  const nombre = c.nombre || 'Tu marca'
  const titulo = c.titulo || ''
  const detalle = c.detalle || ''
  const s = (x) => normalizarSeccion({ items: [], titulo: '', texto: '', boton: '', imagen: '', ...x, tipo }, tipoPieza)
  switch (`${tipoPieza}:${tipo}`) {
    case 'landing:hero': return s({ etiqueta: nombre, titulo: titulo || `Todo lo que ${nombre} necesita, en un solo lugar`, texto: detalle || 'Contá en una línea qué gana tu cliente. Clic para editar.', boton: 'Quiero empezar' })
    case 'landing:logos': return s({ titulo: 'Confían en nosotros', items: [it('Northwind'), it('Acme'), it('Globex'), it('Initech'), it('Umbrella')] })
    case 'landing:numeros': return s({ items: [it('clientes activos', '', '+500'), it('de satisfacción', '', '98%'), it('de respuesta promedio', '', '2 min'), it('años de experiencia', '', '10')] })
    case 'landing:beneficios': return s({ etiqueta: 'Beneficios', titulo: 'Por qué elegirnos', items: [it('Más rápido', 'Lo que hoy lleva horas, en minutos.'), it('Todo ordenado', 'Un solo lugar para ver todo.'), it('Sin errores', 'Se acabaron las planillas a mano.')] })
    case 'landing:destacado': return s({ etiqueta: 'Cómo te ayuda', titulo: 'Todo en un solo lugar', texto: 'Contá acá lo más importante del producto, con una imagen que lo muestre.', boton: 'Ver más', items: [it('Fácil de usar desde el primer día'), it('Funciona en el celular y la compu'), it('Soporte cuando lo necesites')] })
    case 'landing:pasos': return s({ etiqueta: 'Cómo funciona', titulo: 'Empezar es simple', items: [it('Elegís', 'Lo que necesitás, en dos clics.'), it('Confirmás', 'Pagás online, seguro.'), it('Listo', 'Te llega todo al instante.')] })
    case 'landing:texto': return s({ etiqueta: 'Sobre nosotros', titulo: `En ${nombre} creemos que las cosas simples son las que mejor funcionan.`, texto: 'Contá la historia, la misión o lo que hace distinto al negocio, en dos o tres líneas.' })
    case 'landing:testimonio': return s({ texto: '“Desde que lo usamos, no volvimos a perder un cliente por demorar en responder.”', titulo: 'María G.', boton: 'Cliente desde 2025' })
    case 'landing:precios': return s({ etiqueta: 'Precios', titulo: 'Planes', items: [it('Básico', 'Para arrancar', '$29'), it('Pro', 'El más elegido', '$59'), it('Empresa', 'Todo incluido', '$99')], boton: 'Elegir plan' })
    case 'landing:faq': return s({ etiqueta: 'FAQ', titulo: 'Preguntas frecuentes', items: [it('¿Cuánto tarda?', 'Lo tenés funcionando en pocos días.'), it('¿Necesito saber de tecnología?', 'No. Está pensado para usarlo sin ayuda.'), it('¿Puedo cancelar?', 'Cuando quieras, sin letra chica.')] })
    case 'landing:contacto': return s({ etiqueta: 'Contacto', titulo: 'Hablemos', texto: 'Escribinos y te respondemos en el día.', boton: 'Enviar', items: [it('WhatsApp', '+54 9 11 0000-0000'), it('Email', 'hola@tumarca.com'), it('Dirección', 'Buenos Aires, Argentina')] })
    case 'landing:cta': return s({ titulo: '¿Arrancamos?', texto: 'Dejá tus datos y te escribimos hoy mismo.', boton: 'Hablar con nosotros' })
    case 'app:pantalla': return s({ titulo: titulo || 'Inicio', texto: detalle || `Hola 👋 Esto es lo de hoy en ${nombre}`, boton: 'Nuevo', items: [it('Pedido #1042', 'Juan Pérez · hace 5 min', '$12.400'), it('Pedido #1041', 'Ana López · hace 20 min', '$8.900'), it('Pedido #1040', 'Carlos Ruiz · hace 1 h', '$21.000')] })
    case 'dashboard:kpis': return s({ titulo: 'Este mes', items: [it('Ventas', '+18% vs. mes pasado', '$4,2M'), it('Pedidos', '+9%', '312'), it('Ticket promedio', '+6%', '$13.460'), it('Clientes nuevos', '+24%', '58')] })
    case 'dashboard:grafico': return s({ titulo: 'Ventas por semana', items: [it('S1', '', '42'), it('S2', '', '55'), it('S3', '', '48'), it('S4', '', '71'), it('S5', '', '66'), it('S6', '', '84')] })
    case 'dashboard:tabla': return s({ titulo: 'Lo más vendido', items: [it('Producto A', '124 unidades', '$1,1M'), it('Producto B', '98 unidades', '$860K'), it('Producto C', '61 unidades', '$540K')] })
    case 'email:encabezado': return s({ titulo: titulo || `¡Gracias por elegir ${nombre}!`, texto: '' })
    case 'email:parrafo': return s({ texto: detalle || 'Hola {nombre}, te escribimos para contarte que tu pedido ya está en camino. Abajo tenés el detalle.' })
    case 'email:lista': return s({ titulo: 'Tu pedido', items: [it('Producto A', '', '$12.400'), it('Envío', '', 'Gratis')] })
    case 'email:boton': return s({ boton: 'Ver mi pedido', texto: '¿Dudas? Respondé este mail y te ayudamos.' })
    case 'whatsapp:negocio': return s({ texto: detalle || `¡Hola! 👋 Soy el asistente de ${nombre}. ¿En qué te ayudo?` })
    case 'whatsapp:cliente': return s({ texto: 'Quiero saber el estado de mi pedido' })
    default: return s({ titulo: 'Nueva sección' })
  }
}

const ARRANQUE = {
  landing: ['hero', 'logos', 'beneficios', 'destacado', 'pasos', 'testimonio', 'precios', 'cta'],
  app: ['pantalla'],
  dashboard: ['kpis', 'grafico', 'tabla'],
  email: ['encabezado', 'parrafo', 'lista', 'boton'],
  whatsapp: ['negocio', 'cliente', 'negocio'],
}

/** Pieza nueva de un tipo, armada con el título y el detalle del cuadro. `c` = { titulo, detalle, nombre }. */
export function piezaNueva(tipo, c = {}) {
  if (!tipoPieza(tipo)) return null
  const secciones = ARRANQUE[tipo].map((k) => seccionNueva(tipo, k, c))
  if (tipo === 'app') {
    secciones.push(normalizarSeccion({ tipo: 'pantalla', titulo: 'Clientes', texto: 'Todos tus clientes, a mano', boton: 'Agregar', items: [it('Juan Pérez', '3 compras', 'VIP'), it('Ana López', '1 compra', 'Nueva')] }, 'app'))
    secciones.push(normalizarSeccion({ tipo: 'pantalla', titulo: 'Ajustes', texto: 'Tu cuenta', items: [it('Notificaciones', 'Activadas'), it('Medios de pago', '2 conectados')] }, 'app'))
  }
  if (tipo === 'whatsapp') {
    secciones[2] = { ...secciones[2], texto: 'Tu pedido #1042 salió hoy 🚚 Llega mañana entre 9 y 13 h.', boton: 'Ver seguimiento' }
  }
  const titulo = { dashboard: c.titulo || 'Panel de control', email: c.titulo || 'Tu pedido está en camino', whatsapp: c.nombre || 'Tu marca', app: c.nombre || 'Tu app', landing: c.nombre || '' }[tipo]
  return normalizarPieza({ tipo, titulo, secciones })
}

/* ───────────────────────── Editar (puro: devuelve una pieza nueva) ───────────────────────── */

const conSecciones = (p, f) => normalizarPieza({ ...p, secciones: f(p.secciones) })

export const cambiarPieza = (p, cambios) => normalizarPieza({ ...p, ...cambios, tipo: p.tipo, secciones: p.secciones })

export const cambiarSeccion = (p, sid, cambios) => conSecciones(p, (ss) => ss.map((s) => (s.id === sid ? { ...s, ...cambios, id: s.id, tipo: s.tipo } : s)))

export const cambiarItem = (p, sid, iid, cambios) => conSecciones(p, (ss) => ss.map((s) => (s.id === sid
  ? { ...s, items: s.items.map((x) => (x.id === iid ? { ...x, ...cambios, id: x.id } : x)) }
  : s)))

export function agregarSeccion(p, tipo, despuesDe = null, c = {}) {
  if (p.secciones.length >= MAX_SECCIONES) return p
  const nueva = seccionNueva(p.tipo, tipo, c)
  if (!nueva) return p
  return conSecciones(p, (ss) => {
    const i = despuesDe ? ss.findIndex((s) => s.id === despuesDe) : -1
    return i < 0 ? [...ss, nueva] : [...ss.slice(0, i + 1), nueva, ...ss.slice(i + 1)]
  })
}

export function duplicarSeccion(p, sid) {
  if (p.secciones.length >= MAX_SECCIONES) return p
  return conSecciones(p, (ss) => ss.flatMap((s) => (s.id === sid
    ? [s, { ...s, id: idNuevo(), items: s.items.map((x) => ({ ...x, id: idNuevo() })) }]
    : [s])))
}

export const borrarSeccion = (p, sid) => conSecciones(p, (ss) => ss.filter((s) => s.id !== sid))

export function moverSeccion(p, sid, d) {
  return conSecciones(p, (ss) => {
    const i = ss.findIndex((s) => s.id === sid)
    const j = i + d
    if (i < 0 || j < 0 || j >= ss.length) return ss
    const out = [...ss]
    ;[out[i], out[j]] = [out[j], out[i]]
    return out
  })
}

export function agregarItem(p, sid) {
  return conSecciones(p, (ss) => ss.map((s) => {
    if (s.id !== sid || s.items.length >= MAX_ITEMS) return s
    const ult = s.items[s.items.length - 1]
    return { ...s, items: [...s.items, { id: idNuevo(), titulo: 'Nuevo', texto: ult && ult.texto ? 'Detalle' : '', valor: ult && ult.valor ? ult.valor : '' }] }
  }))
}

export const borrarItem = (p, sid, iid) => conSecciones(p, (ss) => ss.map((s) => (s.id === sid ? { ...s, items: s.items.filter((x) => x.id !== iid) } : s)))

/** El número de un valor escrito a mano ("$4,2M", "84", "71%") para dibujar barras. */
export function numeroDe(v) {
  const m = String(v || '').replace(/\./g, '').replace(',', '.').match(/-?\d+(\.\d+)?/)
  return m ? Number(m[0]) : 0
}
