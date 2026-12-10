import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useImagen } from './imagenes.js'
import { varsMarca, fuentesGoogle } from '../lib/marca.js'
import { tipoPieza, labelSeccion, variantesDe, numeroDe, MAX_ITEMS } from '../lib/piezas.js'

/*
 * Dibuja una pieza (landing, app, dashboard, mail o WhatsApp) con la marca del cliente, dentro de su marco
 * (navegador, celular o ventana de mail). La misma pieza sirve para dos cosas:
 *   - en el Estudio (edicion != null): cada texto se edita con un clic, las imágenes se cambian tocándolas y
 *     cada sección tiene su barrita para moverla, duplicarla o borrarla;
 *   - al presentar: se usa en vivo (la landing scrollea y sus botones llevan a las secciones, la app cambia
 *     de pantalla, el dashboard anima sus barras, el WhatsApp escribe solo).
 * Los colores, las fuentes y las esquinas salen de las variables de src/lib/marca.js (varsMarca).
 */

const Ed = createContext(null)
const useEd = () => useContext(Ed) || { editar: false }

/* ───────────────────────── Fuentes de la marca ───────────────────────── */

const cargadas = new Set()
export function useFuentes(marca) {
  const familias = fuentesGoogle(marca).join('|')
  useEffect(() => {
    for (const f of familias ? familias.split('|') : []) {
      if (cargadas.has(f)) continue
      cargadas.add(f)
      const l = document.createElement('link')
      l.rel = 'stylesheet'
      l.href = `https://fonts.googleapis.com/css2?family=${f}&display=swap`
      document.head.appendChild(l)
    }
  }, [familias])
}

/** Lleva una sección a la vista moviendo sólo el marco de la pieza (scrollIntoView movía también la presentación). */
export function scrollDentro(el, margen = 64) {
  const sc = el && el.closest('.pc-nav-in, .pc-app-pant')
  if (!sc) return
  const top = el.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop - margen
  sc.scrollTo({ top: Math.max(0, top), behavior: 'smooth' })
}

/* ───────────────────────── Piezas chicas: texto e imagen editables ───────────────────────── */

/** Un texto: en el Estudio se edita en el lugar (Enter confirma; en los largos, Shift+Enter baja de línea). */
function T({ v, on, as: Tag = 'span', className = '', ph = 'Escribí acá', multi = false }) {
  const ed = useEd()
  if (!ed.editar || !on) return v ? <Tag className={className}>{v}</Tag> : null
  return (
    <Tag key={v} className={`${className} pc-ed`} contentEditable="plaintext-only" suppressContentEditableWarning data-ph={ph} spellCheck
      onKeyDown={(e) => {
        e.stopPropagation()
        if (e.key === 'Enter' && (!multi || !e.shiftKey)) { e.preventDefault(); e.currentTarget.blur() }
        if (e.key === 'Escape') { e.currentTarget.textContent = v; e.currentTarget.blur() }
      }}
      onClick={(e) => e.stopPropagation()}
      onBlur={(e) => {
        // innerText respeta text-transform: sin esto, una etiqueta que se ve en MAYÚSCULAS se guardaba así.
        const el = e.currentTarget
        el.style.textTransform = 'none'
        const t = el.innerText.replace(/\n{3,}/g, '\n\n').trim()
        el.style.textTransform = ''
        if (t !== v) on(t)
      }}>{v}</Tag>
  )
}

function Img({ s, className = '', vacio = true }) {
  const ed = useEd()
  const url = useImagen(s.imagen)
  const ref = useRef(null)
  if (!ed.editar) return url ? <div className={`pc-img ${className}`} style={{ backgroundImage: `url("${url}")` }} /> : null
  if (!url && !vacio) return null
  return (
    <div className={`pc-img ${className}${url ? '' : ' pc-img-vacia'}`} style={url ? { backgroundImage: `url("${url}")` } : undefined}
      role="button" tabIndex={0} title={url ? 'Cambiar la imagen' : 'Poner una imagen'} onClick={(e) => { e.stopPropagation(); ref.current?.click() }}>
      {url ? null : <span>＋ Imagen</span>}
      {url ? <button type="button" className="pc-img-x" onClick={(e) => { e.stopPropagation(); ed.seccion(s.id, { imagen: '' }) }} aria-label="Sacar la imagen">✕</button> : null}
      <input ref={ref} type="file" hidden accept="image/png,image/jpeg,image/webp,image/gif"
        onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) ed.subirImagen(s.id, f) }} />
    </div>
  )
}

/** Un item de una lista, con su ✕ en el Estudio. */
function Item({ s, x, className = '', children, onClick }) {
  const ed = useEd()
  return (
    <div className={`${className} pc-item`} onClick={onClick}>
      {children}
      {ed.editar && s.items.length > 1 ? <button type="button" className="pc-item-x" onClick={(e) => { e.stopPropagation(); ed.borrarItem(s.id, x.id) }} aria-label="Sacar">✕</button> : null}
    </div>
  )
}
function MasItem({ s, texto = '＋ Agregar' }) {
  const ed = useEd()
  if (!ed.editar || s.items.length >= MAX_ITEMS) return null
  return <button type="button" className="pc-mas" onClick={(e) => { e.stopPropagation(); ed.agregarItem(s.id) }}>{texto}</button>
}

/** Cada sección: en el Estudio se marca al pasar y trae su barra (mover, duplicar, borrar). */
function Sec({ s, tipo, className = '', children }) {
  const ed = useEd()
  if (!ed.editar) return <section className={className} data-sec={s.id} data-tipo={s.tipo}>{children}</section>
  const sel = ed.sel === s.id
  const vs = variantesDe(tipo, s.tipo)
  const iv = Math.max(0, vs.findIndex((v) => v.key === s.variante))
  return (
    <section className={`${className} pc-sec${sel ? ' sel' : ''}`} data-sec={s.id} data-tipo={s.tipo} onClick={() => ed.setSel(s.id)}>
      <div className="pc-sec-barra" onClick={(e) => e.stopPropagation()}>
        <b>{labelSeccion(tipo, s.tipo)}</b>
        {vs.length > 1 ? <button type="button" className="pc-var" onClick={() => ed.seccion(s.id, { variante: vs[(iv + 1) % vs.length].key })} title="Cambiar el diseño de esta sección">◐ {vs[iv].label}</button> : null}
        <button type="button" onClick={() => ed.mover(s.id, -1)} title="Subir">↑</button>
        <button type="button" onClick={() => ed.mover(s.id, 1)} title="Bajar">↓</button>
        <button type="button" onClick={() => ed.duplicar(s.id)} title="Duplicar">⧉</button>
        <button type="button" onClick={() => ed.borrar(s.id)} title="Borrar la sección" className="dan">🗑</button>
      </div>
      {children}
    </section>
  )
}

function Logo({ logo, nombre, className = '' }) {
  const url = useImagen(logo)
  return url ? <img className={`pc-logo ${className}`} src={url} alt={nombre || ''} /> : <b className={`pc-logo-t ${className}`}>{nombre || 'Tu marca'}</b>
}

/* Avisito que aparece al tocar un botón al presentar ("así funcionaría"). */
function useToque() {
  const [t, setT] = useState('')
  useEffect(() => { if (!t) return undefined; const k = setTimeout(() => setT(''), 1800); return () => clearTimeout(k) }, [t])
  return [t ? <div className="pc-toque" key={t}>{t}</div> : null, setT]
}

/* ───────────────────────── Landing ───────────────────────── */

/*
 * Siempre minimalista (pedido de Nacho, 07/12): mucho aire, tipografía grande, líneas finas en vez de cajas y
 * un solo color de acento. Cada sección tiene 1 a 3 diseños (piezas.js VARIANTES) que se cambian desde su barra.
 */

/** La etiqueta chiquita arriba del título ("BENEFICIOS"): en el Estudio aparece al elegir la sección. */
function Eti({ s, set }) {
  const ed = useEd()
  if (!s.etiqueta && !(ed.editar && ed.sel === s.id)) return null
  return <T as="span" className="pc-l-eti" v={s.etiqueta} on={(v) => set({ etiqueta: v })} ph="Etiqueta (opcional)" />
}

/** Título + bajada de una sección. */
function Cabeza({ s, set, ph = 'Título de la sección', className = '' }) {
  const ed = useEd()
  return (
    <div className={`pc-l-cab ${className}`}>
      <Eti s={s} set={set} />
      <T as="h2" v={s.titulo} on={(v) => set({ titulo: v })} ph={ph} multi />
      {s.texto || (ed.editar && ed.sel === s.id) ? <T as="p" className="pc-l-sub" v={s.texto} on={(v) => set({ texto: v })} ph="Bajada (opcional)" multi /> : null}
    </div>
  )
}

/** Foto de fondo de la portada (en el Estudio, una miniatura para cambiarla). */
function Fondo({ s }) {
  const url = useImagen(s.imagen)
  return url ? <div className="pc-l-fondo" style={{ backgroundImage: `url("${url}")` }} /> : <div className="pc-l-fondo vacio" />
}

/* Al presentar, cada sección aparece suave cuando entra en pantalla. */
function useAparecer(ref, activo) {
  useEffect(() => {
    const raiz = ref.current
    if (!activo || !raiz || typeof IntersectionObserver === 'undefined') return undefined
    const sc = raiz.closest('.pc-nav-in')
    const obs = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('visto'); obs.unobserve(e.target) } }),
      { root: sc, threshold: 0.12 })
    raiz.classList.add('anima')
    raiz.querySelectorAll('section').forEach((el) => obs.observe(el))
    return () => { obs.disconnect(); raiz.classList.remove('anima'); raiz.querySelectorAll('section.visto').forEach((el) => el.classList.remove('visto')) }
  }, [ref, activo])
}

/*
 * Portada "póster" (pedido de Nacho, 07/12, para iRowing): foto a pantalla completa, una fila de datos chicos
 * arriba, una palabra chica sobre un título enorme y abajo una barra con flechas y el número de cada sección.
 * La parte de abajo de la foto ondula como agua y se va diluyendo en la página a medida que se baja.
 * Los datos de arriba son los items de la sección (si no hay, salen solos: fecha, marca y "Bajá").
 */
const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']

function Poster({ s, set, setI, p, marca, ir, boton, app }) {
  const ed = useEd()
  const ref = useRef(null)
  const fil = useRef(null)
  const url = useImagen(s.imagen)
  const fid = `pc-agua-${s.id}`
  // Cuánto se bajó (0 arriba, 1 cuando la portada ya pasó): diluye el agua y aleja el título.
  useEffect(() => {
    const el = ref.current
    const sc = el && el.closest('.pc-nav-in')
    if (!sc) return undefined
    let raf = 0
    const medir = () => {
      raf = 0
      const k = Math.max(0, Math.min(1, sc.scrollTop / Math.max(1, el.offsetHeight * 0.85)))
      el.style.setProperty('--dil', k.toFixed(3))
      fil.current?.setAttribute('scale', String(Math.round(10 + k * 46)))
    }
    const alMover = () => { if (!raf) raf = requestAnimationFrame(medir) }
    // La portada ocupa justo lo que se ve del marco (debajo de la barra de la landing), como un póster.
    const alto = () => {
      const nav = sc.querySelector('.pc-l-nav')
      el.style.setProperty('--alto', `${Math.max(480, sc.clientHeight - (nav ? nav.offsetHeight : 0))}px`)
      medir()
    }
    alto()
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(alto) : null
    ro?.observe(sc)
    sc.addEventListener('scroll', alMover, { passive: true })
    return () => { sc.removeEventListener('scroll', alMover); ro?.disconnect(); if (raf) cancelAnimationFrame(raf) }
  }, [])
  const hoy = new Date()
  const meta = s.items.length ? null : [`${MESES[hoy.getMonth()]} ©${hoy.getFullYear()}`, marca.nombre || 'Tu marca', 'Bajá ↓']
  const resto = p.secciones.filter((x) => x.id !== s.id).slice(0, 8)
  const a = (x) => (ed.editar ? undefined : () => scrollDentro(document.querySelector(`[data-sec="${x.id}"]`), 50))
  const quieto = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  return (
    <Sec s={s} tipo="landing" className="pc-l-hero v-poster">
      <div className="pc-l-poster" ref={ref}>
        <svg className="pc-l-svg" aria-hidden="true" width="0" height="0">
          <filter id={fid} x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.006 0.09" numOctaves="2" seed="4">
              {quieto ? null : <animate attributeName="baseFrequency" dur="16s" values="0.006 0.09;0.009 0.12;0.006 0.09" repeatCount="indefinite" />}
            </feTurbulence>
            <feDisplacementMap ref={fil} in="SourceGraphic" scale="10" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </svg>
        <div className="pc-l-cielo" style={url ? { backgroundImage: `url("${url}")` } : undefined} />
        <div className="pc-l-agua" style={{ ...(url ? { backgroundImage: `url("${url}")` } : {}), filter: `url(#${fid})` }} />
        <div className="pc-l-bruma" />
        <div className="pc-l-meta">
          {meta
            ? meta.map((t, i) => <span key={i}>{t}</span>)
            : s.items.slice(0, 3).map((x) => <Item key={x.id} s={s} x={x}><T v={x.titulo} on={(t) => setI(x)({ titulo: t })} ph="Dato" /></Item>)}
          {ed.editar && ed.sel === s.id && s.items.length < 3 ? <MasItem s={s} texto={s.items.length ? '＋' : '＋ Editar estos datos'} /> : null}
        </div>
        <div className={`pc-l-poster-txt${app ? ' con-app' : ''}`}>
          <T as="span" className="pc-l-chico" v={s.etiqueta} on={(t) => set({ etiqueta: t })} ph="palabra chica" />
          <T as="h1" v={s.titulo} on={(t) => set({ titulo: t })} ph="TÍTULO" multi />
          <T as="p" v={s.texto} on={(t) => set({ texto: t })} ph="Bajada corta" multi />
          {s.boton || (ed.editar && ed.sel === s.id) ? <button type="button" className="pc-btn grande pc-l-poster-btn" onClick={boton('cta', 'precios', 'contacto')}><T v={s.boton} on={(t) => set({ boton: t })} ph="Botón (opcional)" /></button> : null}
          {app ? (
            <div className="pc-l-poster-app">
              <Tiendas onClick={boton('cta')} />
              <small>Gratis en iPhone y Android</small>
            </div>
          ) : null}
        </div>
        <nav className="pc-l-barra">
          <div className="pc-l-flecha"><i /></div>
          <button type="button" onClick={ed.editar ? undefined : () => { const sc = ref.current?.closest('.pc-nav-in'); sc && sc.scrollTo({ top: 0, behavior: 'smooth' }) }}>Back</button>
          <span className="pc-l-nums-p">
            {resto.map((x, i) => <button type="button" key={x.id} onClick={a(x)} title={x.etiqueta || x.titulo || labelSeccion('landing', x.tipo)}>{String(i + 1).padStart(2, '0')}</button>)}
          </span>
          <button type="button" onClick={resto[0] ? a(resto[0]) : undefined}>Next</button>
        </nav>
        {ed.editar ? <Img s={s} className="pc-l-foto-mini" /> : null}
      </div>
    </Sec>
  )
}

/*
 * Portada "atleta" (pedido de Nacho, 09/12, referencia Volta): fondo del color de la marca, un título enorme y
 * finito detrás, la persona recortada adelante (PNG sin fondo) y hasta tres datos chicos flotando. Abajo, la
 * bajada y los botones de las tiendas si la landing es de una app.
 */
/* Un celular acostado con una captura real de la app (la imagen de un dato). En el Estudio, tocarlo la cambia. */
function CelFoto({ s, x, className }) {
  const ed = useEd()
  const url = useImagen(x.imagen)
  const ref = useRef(null)
  if (!url) return null
  return (
    <div className={`pc-l-cel acostado ${className}`} aria-hidden={ed.editar ? undefined : 'true'}
      onClick={ed.editar ? (e) => { e.stopPropagation(); ref.current?.click() } : undefined} title={ed.editar ? 'Cambiar la captura' : undefined}>
      <div className="pc-l-cel-pant foto" style={{ backgroundImage: `url("${url}")` }} />
      {ed.editar ? <>
        <button type="button" className="pc-img-x" onClick={(e) => { e.stopPropagation(); ed.item(s.id, x.id, { imagen: '' }) }} aria-label="Sacar la captura">✕</button>
        <input ref={ref} type="file" hidden accept="image/png,image/jpeg,image/webp" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) ed.subirImagen(s.id, f, x.id) }} />
      </> : null}
    </div>
  )
}

/*
 * Un celular acostado con la pantalla de la app en vivo (como la app real de remo): cada palada baja los
 * metros, cambia el ritmo y lo marca. El ciclo dura lo mismo que una remada de la animación (1,87 s).
 */
const PALADA_MS = 1867
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
function EnVivo() {
  const [n, setN] = useState(0)
  const [seg, setSeg] = useState(13)
  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined
    const a = setInterval(() => setN((x) => x + 1), PALADA_MS)
    const b = setInterval(() => setSeg((x) => x + 1), 1000)
    return () => { clearInterval(a); clearInterval(b) }
  }, [])
  const ritmos = [116, 115, 116, 117, 115, 114, 116, 115]
  const r = ritmos[n % ritmos.length]
  const metros = 500 - ((n * 9) % 500)
  const adelante = (2.5 + (n % 12) * 0.2).toFixed(1).replace('.', ',')
  const prom = 115 + ((n * 3) % 7) / 10
  return (
    <div className="pc-l-cel acostado pc-l-cel-der pc-l-vivo-cel" aria-hidden="true">
      <div className="pc-l-cel-pant pc-l-vivo">
        <div className="pc-l-vivo-top"><b>▲ {adelante} s adelante</b><span>vs. tu mejor remada</span><i>● En vivo</i></div>
        <div className="pc-l-vivo-grid">
          <div className="pc-l-vivo-c"><strong key={`m${n}`} className="tic">{metros}</strong><small>metros</small></div>
          <div className="pc-l-vivo-c grande"><em>▲ MÁS RÁPIDO</em><strong key={`r${n}`} className="late">{mmss(r)}</strong>
            <div className="pc-l-vivo-pie"><span><b>{mmss(prom)}.{Math.round((prom % 1) * 10) % 10}</b><small>prom. /500 m</small></span><span><b>{mmss(seg)}</b><small>tiempo</small></span></div></div>
          <div className="pc-l-vivo-c"><strong>{n % 5 === 4 ? 21 : 20}</strong><small>paladas/min</small></div>
          <div className="pc-l-vivo-c"><strong>{mmss(r)}.{n % 10}</strong><small>ritmo</small></div>
          <div className="pc-l-vivo-c"><strong>117</strong><small>resistencia</small></div>
        </div>
      </div>
    </div>
  )
}

/* Botón del Estudio para poner o sacar la foto de fondo de la portada (un gimnasio, una casa...). */
function SubirFondo({ s }) {
  const ed = useEd()
  const ref = useRef(null)
  if (!ed.editar || ed.sel !== s.id) return null
  return (
    <>
      <button type="button" className="pc-mas" onClick={(e) => { e.stopPropagation(); ref.current?.click() }}>🖼 {s.fondo ? 'Cambiar fondo' : 'Foto de fondo'}</button>
      {s.fondo ? <button type="button" className="pc-mas" onClick={(e) => { e.stopPropagation(); ed.seccion(s.id, { fondo: '' }) }}>Sacar fondo</button> : null}
      <input ref={ref} type="file" hidden accept="image/png,image/jpeg,image/webp" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) ed.subirImagen(s.id, f, 'fondo') }} />
    </>
  )
}

/* Botón del Estudio para subir una captura de la app: queda en el primer dato que no tiene. */
function SubirCaptura({ s }) {
  const ed = useEd()
  const ref = useRef(null)
  const libre = s.items.find((x) => !x.imagen)
  if (!ed.editar || ed.sel !== s.id || !libre) return null
  return (
    <>
      <button type="button" className="pc-mas" onClick={(e) => { e.stopPropagation(); ref.current?.click() }}>📱 Subir captura de la app</button>
      <input ref={ref} type="file" hidden accept="image/png,image/jpeg,image/webp" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) ed.subirImagen(s.id, f, libre.id) }} />
    </>
  )
}

function Atleta({ s, set, setI, boton, app, marca }) {
  const ed = useEd()
  const ref = useRef(null)
  const url = useImagen(s.imagen)
  const fotos = s.items.filter((x) => x.imagen)
  const fondo = useImagen(s.fondo)
  useEffect(() => {
    const el = ref.current
    const sc = el && el.closest('.pc-nav-in')
    if (!sc) return undefined
    const alto = () => {
      const nav = sc.querySelector('.pc-l-nav')
      el.style.setProperty('--alto', `${Math.max(520, sc.clientHeight - (nav ? nav.offsetHeight : 0))}px`)
    }
    alto()
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(alto) : null
    ro?.observe(sc)
    return () => ro?.disconnect()
  }, [])
  return (
    <Sec s={s} tipo="landing" className="pc-l-hero v-atleta">
      <div className="pc-l-atleta" ref={ref}>
        {fondo ? <div className="pc-l-atleta-fondo" style={{ backgroundImage: `url("${fondo}")` }} aria-hidden="true" /> : null}
        {url ? <><div className="pc-l-atleta-piso" aria-hidden="true" /><img className="pc-l-atleta-img" src={url} alt="" /><div className="pc-l-atleta-luz" aria-hidden="true" /></> : null}
        {fotos.length ? <>
          {fotos[1] ? <CelFoto s={s} x={fotos[1]} className="pc-l-cel-izq" /> : null}
          <CelFoto s={s} x={fotos[0]} className="pc-l-cel-der" />
        </> : <>
        <EnVivo />
        </>}
        {ed.editar && ed.sel === s.id ? <div className="pc-l-atleta-mas">{fotos.length < 2 ? <SubirCaptura s={s} /> : null}<SubirFondo s={s} /></div> : null}
        <div className="pc-l-atleta-txt">
          <T as="span" className="pc-l-atleta-eti" v={s.etiqueta} on={(t) => set({ etiqueta: t })} ph="Palabras chicas" />
          <T as="h1" className="pc-l-atleta-tit" v={s.titulo} on={(t) => set({ titulo: t })} ph="Título" />
          <T as="p" v={s.texto} on={(t) => set({ texto: t })} ph="Bajada corta" multi />
          {app
            ? <Tiendas onClick={boton('cta')} className="claras" />
            : (s.boton || (ed.editar && ed.sel === s.id) ? <button type="button" className="pc-btn grande" onClick={boton('cta', 'precios', 'contacto')}><T v={s.boton} on={(t) => set({ boton: t })} ph="Botón (opcional)" /></button> : null)}
        </div>
        {ed.editar ? <Img s={s} className="pc-l-foto-mini" /> : null}
      </div>
    </Sec>
  )
}

/* Los botones de App Store y Google Play (landings de una app). */
const LOGO_APPLE = 'M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701'
function Tiendas({ onClick, className = '' }) {
  return (
    <div className={`pc-l-tiendas ${className}`}>
      <button type="button" className="pc-l-tienda" onClick={onClick}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={LOGO_APPLE} fill="currentColor" /></svg><span><small>Descargalo en</small>App Store</span></button>
      <button type="button" className="pc-l-tienda" onClick={onClick}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.6 1.8C3.2 2.1 3 2.5 3 3v17.9c0 .5.2.9.6 1.1l9.9-10.1z" fill="#4285F4" /><path d="M3.6 1.8l9.9 10.1 3.1-3.1L5 2.1c-.5-.3-1-.4-1.4-.3z" fill="#34A853" /><path d="M3.6 22l9.9-10.1 3.1 3.1L5 21.7c-.5.3-1 .4-1.4.3z" fill="#EA4335" /><path d="M16.6 8.8l-3.1 3.1 3.1 3.1 3.6-2.1c1-.6 1-1.4 0-2z" fill="#FBBC04" /></svg><span><small>Disponible en</small>Google Play</span></button>
    </div>
  )
}

/* El acceso a la web con la misma cuenta de la app: lo que se hace en la app se ve también acá. */
function Entrar({ marca, cerrar, tocar }) {
  const ok = () => { cerrar(); tocar('✓ Adentro: ya ves tus remadas de la app') }
  return (
    <div className="pc-l-entrar" onClick={(e) => e.stopPropagation()}>
      <b>Entrá con tu cuenta de {marca.nombre || 'la app'}</b>
      <small>La misma de la app: tus estadísticas, tu historial y tu gente, también en la web.</small>
      <button type="button" className="pc-l-entrar-b negro" onClick={ok}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={LOGO_APPLE} fill="currentColor" /></svg>Continuar con Apple</button>
      <button type="button" className="pc-l-entrar-b" onClick={ok}><b className="pc-l-g">G</b>Continuar con Google</button>
      <span className="pc-l-entrar-o">o</span>
      <span className="pc-l-input">tu@email.com</span>
      <button type="button" className="pc-btn" onClick={ok}>Entrar</button>
    </div>
  )
}

function Landing({ p, marca, logo }) {
  const ed = useEd()
  const ref = useRef(null)
  const [abierta, setAbierta] = useState(null)
  const [aviso, tocar] = useToque()
  const [entrar, setEntrar] = useState(false)
  const esApp = p.secciones.some((s) => s.tipo === 'cta' && s.variante === 'app')
  useAparecer(ref, !ed.editar)
  const ir = (...tipos) => {
    const el = tipos.map((t) => ref.current?.querySelector(`[data-tipo="${t}"]`)).find(Boolean)
    scrollDentro(el)
  }
  const boton = (...destino) => (ed.editar ? undefined : () => (destino.length ? ir(...destino) : tocar('✓ ¡Listo! Te escribimos hoy')))
  const links = p.secciones.filter((s) => ['beneficios', 'destacado', 'pasos', 'precios', 'faq', 'contacto'].includes(s.tipo)).slice(0, 4)
  const elegida = (s) => ed.editar && ed.sel === s.id
  return (
    <div className="pc-landing" ref={ref}>
      <header className="pc-l-nav">
        <span className="pc-l-marca"><Logo logo={logo} nombre={marca.nombre} />{logo && marca.nombre ? <b>{marca.nombre}</b> : null}</span>
        <nav>{links.map((s) => <a key={s.id} onClick={() => !ed.editar && scrollDentro(ref.current?.querySelector(`[data-sec="${s.id}"]`))}>{s.etiqueta || s.titulo || labelSeccion('landing', s.tipo)}</a>)}</nav>
        {esApp ? <button type="button" className="pc-l-login" onClick={ed.editar ? undefined : () => setEntrar((x) => !x)}>Entrar</button> : null}
        <button type="button" className="pc-btn chico" onClick={boton('cta', 'contacto', 'precios')}>{(() => { const c = p.secciones.find((s) => s.tipo === 'cta') || {}; return c.variante === 'app' ? 'Descargar la app' : c.boton || 'Empezar' })()}</button>
        {entrar && !ed.editar ? <Entrar marca={marca} cerrar={() => setEntrar(false)} tocar={tocar} /> : null}
      </header>
      {p.secciones.map((s) => {
        const set = (c) => ed.seccion(s.id, c)
        const setI = (x) => (c) => ed.item(s.id, x.id, c)
        const v = s.variante
        const cls = (base) => `${base} v-${v || 'base'}`
        switch (s.tipo) {
          case 'hero': {
            if (v === 'poster') return <Poster key={s.id} s={s} set={set} setI={setI} p={p} marca={marca} ir={ir} boton={boton} app={esApp} />
            if (v === 'atleta') return <Atleta key={s.id} s={s} set={set} setI={setI} boton={boton} app={esApp} marca={marca} />
            const segundo = p.secciones.find((x) => ['beneficios', 'destacado', 'pasos'].includes(x.tipo))
            return (
              <Sec key={s.id} s={s} tipo="landing" className={cls('pc-l-hero')}>
                {v === 'foto' ? <Fondo s={s} /> : null}
                <div className="pc-l-hero-txt">
                  <Eti s={s} set={set} />
                  <T as="h1" v={s.titulo} on={(x) => set({ titulo: x })} ph="El título grande" multi />
                  <T as="p" v={s.texto} on={(x) => set({ texto: x })} ph="Una línea que explica qué gana el cliente" multi />
                  <div className="pc-l-acciones">
                    {s.boton || ed.editar ? <button type="button" className="pc-btn grande" onClick={boton('precios', 'cta', 'contacto')}><T v={s.boton} on={(x) => set({ boton: x })} ph="Texto del botón" /></button> : null}
                    {segundo ? <button type="button" className="pc-link" onClick={boton(segundo.tipo)}>Ver más <span>→</span></button> : null}
                  </div>
                </div>
                {v === 'foto'
                  ? (ed.editar ? <Img s={s} className="pc-l-foto-mini" /> : null)
                  : <Img s={s} className="pc-l-hero-img" vacio={v === 'partido' || elegida(s)} />}
              </Sec>
            )
          }
          case 'logos':
            return (
              <Sec key={s.id} s={s} tipo="landing" className="pc-l-logos">
                <T as="span" className="pc-l-logos-t" v={s.titulo} on={(x) => set({ titulo: x })} ph="Confían en nosotros" />
                <div className="pc-l-logos-fila">
                  {s.items.map((x) => <Item key={x.id} s={s} x={x} className="pc-l-marca"><T v={x.titulo} on={(t) => setI(x)({ titulo: t })} ph="Marca" /></Item>)}
                  <MasItem s={s} texto="＋" />
                </div>
              </Sec>
            )
          case 'numeros':
            return (
              <Sec key={s.id} s={s} tipo="landing" className={cls('pc-l-bloque pc-l-numeros')}>
                {s.titulo || s.etiqueta || elegida(s) ? <Cabeza s={s} set={set} className="centro" ph="Título (opcional)" /> : null}
                <div className="pc-l-nums">
                  {s.items.map((x) => (
                    <Item key={x.id} s={s} x={x} className="pc-l-num-it">
                      <T as="strong" v={x.valor} on={(t) => setI(x)({ valor: t })} ph="+100" />
                      <T as="span" v={x.titulo} on={(t) => setI(x)({ titulo: t })} ph="de qué" />
                    </Item>
                  ))}
                  <MasItem s={s} />
                </div>
              </Sec>
            )
          case 'beneficios':
            return (
              <Sec key={s.id} s={s} tipo="landing" className={cls('pc-l-bloque pc-l-benef')}>
                <Cabeza s={s} set={set} />
                <div className="pc-l-grid">
                  {s.items.map((x, i) => (
                    <Item key={x.id} s={s} x={x} className="pc-l-card">
                      {v === 'lista' ? <span className="pc-l-check">✓</span> : <span className="pc-l-ico">{String(i + 1).padStart(2, '0')}</span>}
                      <div>
                        <T as="h3" v={x.titulo} on={(t) => setI(x)({ titulo: t })} ph="Título" />
                        <T as="p" v={x.texto} on={(t) => setI(x)({ texto: t })} ph="Detalle" multi />
                      </div>
                    </Item>
                  ))}
                  <MasItem s={s} />
                </div>
                <Img s={s} className="pc-l-banda" vacio={false} />
              </Sec>
            )
          case 'destacado':
            return (
              <Sec key={s.id} s={s} tipo="landing" className={cls('pc-l-bloque pc-l-dest')}>
                <Img s={s} className="pc-l-dest-img" />
                <div className="pc-l-dest-txt">
                  <Eti s={s} set={set} />
                  <T as="h2" v={s.titulo} on={(t) => set({ titulo: t })} ph="Título" multi />
                  <T as="p" className="pc-l-sub" v={s.texto} on={(t) => set({ texto: t })} ph="Texto" multi />
                  {s.items.length ? (
                    <ul className="pc-l-puntos">
                      {s.items.map((x) => <Item key={x.id} s={s} x={x} className="pc-l-punto"><span>✓</span><T v={x.titulo} on={(t) => setI(x)({ titulo: t })} ph="Un punto" /></Item>)}
                    </ul>
                  ) : null}
                  <MasItem s={s} texto="＋ Punto" />
                  {s.boton || ed.editar ? <button type="button" className="pc-link" onClick={boton('precios', 'cta', 'contacto')}><T v={s.boton} on={(t) => set({ boton: t })} ph="Link (opcional)" /> <span>→</span></button> : null}
                </div>
              </Sec>
            )
          case 'pasos':
            return (
              <Sec key={s.id} s={s} tipo="landing" className={cls('pc-l-bloque pc-l-pasos')}>
                <Cabeza s={s} set={set} />
                <div className="pc-l-grid">
                  {s.items.map((x, i) => (
                    <Item key={x.id} s={s} x={x} className="pc-l-card">
                      <span className="pc-l-paso">{i + 1}</span>
                      <div>
                        <T as="h3" v={x.titulo} on={(t) => setI(x)({ titulo: t })} ph="Paso" />
                        <T as="p" v={x.texto} on={(t) => setI(x)({ texto: t })} ph="Detalle" multi />
                      </div>
                    </Item>
                  ))}
                  <MasItem s={s} texto="＋ Paso" />
                </div>
              </Sec>
            )
          case 'texto':
            return (
              <Sec key={s.id} s={s} tipo="landing" className="pc-l-bloque pc-l-texto">
                <Eti s={s} set={set} />
                <T as="h2" v={s.titulo} on={(t) => set({ titulo: t })} ph="Una frase que diga quiénes son" multi />
                <T as="p" className="pc-l-sub" v={s.texto} on={(t) => set({ texto: t })} ph="Dos o tres líneas más (opcional)" multi />
                <Img s={s} className="pc-l-banda" vacio={elegida(s)} />
              </Sec>
            )
          case 'testimonio':
            return (
              <Sec key={s.id} s={s} tipo="landing" className={cls('pc-l-testi')}>
                <span className="pc-l-comillas">“</span>
                <T as="blockquote" v={s.texto.replace(/^[“"]|[”"]$/g, '')} on={(t) => set({ texto: t })} ph="Lo que dijo el cliente" multi />
                <div className="pc-l-autor">
                  <Img s={s} className="pc-l-avatar" />
                  <span><T as="b" v={s.titulo} on={(t) => set({ titulo: t })} ph="Nombre" /><T as="small" v={s.boton} on={(t) => set({ boton: t })} ph="Cargo o empresa" /></span>
                </div>
              </Sec>
            )
          case 'precios': {
            const medio = Math.floor((s.items.length - 1) / 2)
            return (
              <Sec key={s.id} s={s} tipo="landing" className="pc-l-bloque pc-l-precios">
                <Cabeza s={s} set={set} className="centro" ph="Planes" />
                <div className="pc-l-grid">
                  {s.items.map((x, i) => {
                    const top = i === medio && s.items.length > 2
                    return (
                      <Item key={x.id} s={s} x={x} className={`pc-l-plan${top ? ' top' : ''}`}>
                        <T as="h3" v={x.titulo} on={(t) => setI(x)({ titulo: t })} ph="Plan" />
                        <T as="strong" v={x.valor} on={(t) => setI(x)({ valor: t })} ph="$0" />
                        <T as="p" v={x.texto} on={(t) => setI(x)({ texto: t })} ph="Para quién es" multi />
                        {s.boton || ed.editar ? <button type="button" className={`pc-btn${top ? '' : ' borde'}`} onClick={boton()}>{ed.editar && i === 0 ? <T v={s.boton} on={(t) => set({ boton: t })} ph="Botón" /> : s.boton}</button> : null}
                      </Item>
                    )
                  })}
                  <MasItem s={s} texto="＋ Plan" />
                </div>
              </Sec>
            )
          }
          case 'faq':
            return (
              <Sec key={s.id} s={s} tipo="landing" className="pc-l-bloque pc-l-faq">
                <Cabeza s={s} set={set} ph="Preguntas frecuentes" />
                <div className="pc-l-qs">
                  {s.items.map((x) => {
                    const open = ed.editar || abierta === x.id
                    return (
                      <Item key={x.id} s={s} x={x} className={`pc-l-q${open ? ' open' : ''}`} onClick={() => !ed.editar && setAbierta(open ? null : x.id)}>
                        <div className="pc-l-q-h"><T as="b" v={x.titulo} on={(t) => setI(x)({ titulo: t })} ph="Pregunta" /><span>+</span></div>
                        {open ? <T as="p" v={x.texto} on={(t) => setI(x)({ texto: t })} ph="Respuesta" multi /> : null}
                      </Item>
                    )
                  })}
                  <MasItem s={s} texto="＋ Pregunta" />
                </div>
              </Sec>
            )
          case 'contacto':
            return (
              <Sec key={s.id} s={s} tipo="landing" className="pc-l-bloque pc-l-contacto">
                <div>
                  <Cabeza s={s} set={set} ph="Hablemos" />
                  <dl className="pc-l-datos">
                    {s.items.map((x) => (
                      <Item key={x.id} s={s} x={x} className="pc-l-dato">
                        <T as="dt" v={x.titulo} on={(t) => setI(x)({ titulo: t })} ph="Dato" />
                        <T as="dd" v={x.texto} on={(t) => setI(x)({ texto: t })} ph="Valor" />
                      </Item>
                    ))}
                    <MasItem s={s} texto="＋ Dato" />
                  </dl>
                </div>
                <div className="pc-l-form2">
                  <span className="pc-l-campo">Nombre</span>
                  <span className="pc-l-campo">Email</span>
                  <span className="pc-l-campo alto">Mensaje</span>
                  <button type="button" className="pc-btn" onClick={boton()}><T v={s.boton} on={(t) => set({ boton: t })} ph="Enviar" /></button>
                </div>
              </Sec>
            )
          case 'cta':
            return (
              <Sec key={s.id} s={s} tipo="landing" className={cls('pc-l-cta')}>
                <Eti s={s} set={set} />
                <T as="h2" v={s.titulo} on={(t) => set({ titulo: t })} ph="¿Arrancamos?" multi />
                <T as="p" v={s.texto} on={(t) => set({ texto: t })} ph="Una línea para empujar" multi />
                {v === 'app' ? (
                  <Tiendas onClick={boton()} />
                ) : (
                <div className="pc-l-form">
                  <span className="pc-l-input">tu@email.com</span>
                  <button type="button" className={`pc-btn${v === 'caja' ? ' invertido' : ''}`} onClick={boton()}><T v={s.boton} on={(t) => set({ boton: t })} ph="Botón" /></button>
                </div>
                )}
              </Sec>
            )
          default:
            return null
        }
      })}
      <footer className="pc-l-pie"><Logo logo={logo} nombre={marca.nombre} /><small>© {new Date().getFullYear()} {marca.nombre}</small></footer>
      {aviso}
    </div>
  )
}

/* ───────────────────────── App (celular) ───────────────────────── */

/* Íconos de la barra de la app: salen del nombre de cada pantalla (si no se reconoce, uno genérico). */
const ICONOS = [
  [/inicio|home|hoy/i, 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z'],
  [/remeros|comunidad|clientes|personas|equipo|amigos|social/i, 'M16 19v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1M9 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM22 19v-1a4 4 0 0 0-3-3.9M16 4.1a3 3 0 0 1 0 5.8'],
  [/rem|entren|sesi|correr|ejerc/i, 'M4 20L20 4M14 4h6v6M7 13l4 4M3 17l4 4'],
  [/log|estad|m[eé]tric|progreso|historial|datos/i, 'M4 20V10M10 20V4M16 20v-7M22 20H2'],
  [/leo|video|aprend|curso|clase|tutorial/i, 'M5 4l14 8-14 8z'],
  [/plan|pago|suscrip|precio|cuenta/i, 'M3 6h18v12H3zM3 10h18M7 15h3'],
  [/ajuste|config|perfil/i, 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z'],
  [/pedido|venta|tienda|compra/i, 'M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4zM3 6h18M16 10a4 4 0 0 1-8 0'],
  [/chat|mensaje/i, 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z'],
]
const GENERICOS = ['M3 11l9-7 9 7v9H3z', 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M4 20V10M10 20V4M16 20v-7', 'M12 2l3 7h7l-5.5 4 2 7L12 16l-6.5 4 2-7L2 9h7z', 'M4 6h16M4 12h16M4 18h16']
function Icono({ titulo, k }) {
  const d = (ICONOS.find(([re]) => re.test(titulo || '')) || [null, GENERICOS[k % GENERICOS.length]])[1]
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" /></svg>
}

/* Barras de la semana del diseño "Gráfico": alturas fijas por pantalla (salen del id), para que no salten. */
function barras(id, n = 7) {
  let h = 0
  for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return Array.from({ length: n }, (_, i) => { h = (h * 1103515245 + 12345) >>> 0; return 30 + ((h >>> 16) % 60) + (i === n - 2 ? 25 : 0) })
}

/** El cuerpo de una pantalla según su diseño (piezas.js VARIANTES 'app:pantalla'). */
function CuerpoApp({ s, toca, setToca }) {
  const ed = useEd()
  const ti = (x) => (v) => ed.item(s.id, x.id, v)
  const v = s.variante
  const sinNum = (t) => !/\d/.test(t || '')
  if (v === 'metricas') {
    const [a, ...resto] = s.items
    return (
      <div className="pc-app-met">
        {a ? (
          <Item s={s} x={a} className="pc-app-met-a">
            <svg className="pc-app-ola" viewBox="0 0 200 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 20 Q 25 2 50 20 T 100 20 T 150 20 T 200 20" /></svg>
            <T as="small" v={a.titulo} on={(t) => ti(a)({ titulo: t })} ph="Métrica" />
            <T as="strong" v={a.valor} on={(t) => ti(a)({ valor: t })} ph="0" />
            <T as="span" v={a.texto} on={(t) => ti(a)({ texto: t })} ph="Detalle" />
          </Item>
        ) : null}
        <div className="pc-app-met-g">
          {resto.map((x) => (
            <Item key={x.id} s={s} x={x} className="pc-app-met-c">
              <T as="small" v={x.titulo} on={(t) => ti(x)({ titulo: t })} ph="Métrica" />
              <T as="strong" v={x.valor} on={(t) => ti(x)({ valor: t })} ph="0" />
              <T as="span" v={x.texto} on={(t) => ti(x)({ texto: t })} ph="Detalle" />
            </Item>
          ))}
        </div>
        <MasItem s={s} />
      </div>
    )
  }
  if (v === 'personas') {
    return (
      <div className="pc-app-per">
        {s.items.map((x, k) => (
          <Item key={x.id} s={s} x={x} className="pc-app-per-c">
            <span className="pc-app-per-av" style={{ '--h': `${(k * 67) % 360}deg` }}>{(x.titulo || '?').trim().charAt(0).toUpperCase()}<i /></span>
            <span className="pc-app-fila-t"><T as="b" v={x.titulo} on={(t) => ti(x)({ titulo: t })} ph="Nombre" /><T as="small" v={x.texto} on={(t) => ti(x)({ texto: t })} ph="De dónde es" /></span>
            <button type="button" className={`pc-app-pill${toca === x.id ? ' on' : ''}`} onClick={(e) => { if (ed.editar) return; e.stopPropagation(); setToca(toca === x.id ? null : x.id) }}>
              {toca === x.id && !ed.editar ? '✓ Enviado' : <T v={x.valor} on={(t) => ti(x)({ valor: t })} ph="Acción" />}
            </button>
          </Item>
        ))}
        <MasItem s={s} />
      </div>
    )
  }
  if (v === 'videos') {
    return (
      <div className="pc-app-vid">
        {s.items.map((x, k) => (
          <Item key={x.id} s={s} x={x} className="pc-app-vid-c" onClick={() => !ed.editar && setToca(toca === x.id ? null : x.id)}>
            <span className={`pc-app-vid-m${toca === x.id ? ' on' : ''}`} style={{ '--k': k }}><i /></span>
            <span className="pc-app-fila-t"><T as="b" v={x.titulo} on={(t) => ti(x)({ titulo: t })} ph="Título" /><T as="small" v={x.texto} on={(t) => ti(x)({ texto: t })} ph="Duración" /></span>
            <T as="em" className={sinNum(x.valor) ? 'pill' : ''} v={x.valor} on={(t) => ti(x)({ valor: t })} ph="Precio" />
          </Item>
        ))}
        <MasItem s={s} />
      </div>
    )
  }
  const lista = (
    <div className="pc-app-lista">
      {s.items.map((x) => (
        <Item key={x.id} s={s} x={x} className={`pc-app-fila${toca === x.id ? ' on' : ''}`} onClick={() => !ed.editar && setToca(toca === x.id ? null : x.id)}>
          <span className="pc-app-av">{(x.titulo || '?').trim().charAt(0).toUpperCase()}</span>
          <span className="pc-app-fila-t"><T as="b" v={x.titulo} on={(t) => ti(x)({ titulo: t })} ph="Título" /><T as="small" v={x.texto} on={(t) => ti(x)({ texto: t })} ph="Detalle" /></span>
          <T as="em" className={sinNum(x.valor) ? 'pill' : ''} v={x.valor} on={(t) => ti(x)({ valor: t })} ph="Valor" />
        </Item>
      ))}
      <MasItem s={s} />
    </div>
  )
  if (v === 'grafico') {
    const b = barras(s.id)
    const max = Math.max(...b)
    return (
      <>
        <div className="pc-app-graf">
          <div className="pc-app-graf-b">
            {b.map((h, k) => <span key={k} className={k === b.length - 2 ? 'hoy' : ''} style={{ '--h': `${(h / max) * 100}%`, '--k': k }}><b><i /></b><small>{'LMMJVSD'[k]}</small></span>)}
          </div>
        </div>
        {lista}
      </>
    )
  }
  return lista
}

function App({ p, marca, logo }) {
  const ed = useEd()
  const [i, setI] = useState(0)
  const [toca, setToca] = useState(null)
  const [aviso, tocar] = useToque()
  const pantallas = p.secciones
  // En el Estudio, la pantalla que se ve es la elegida en el panel.
  useEffect(() => { if (ed.editar && ed.sel) { const k = pantallas.findIndex((s) => s.id === ed.sel); if (k >= 0) setI(k) } }, [ed.editar, ed.sel, pantallas])
  const s = pantallas[Math.min(i, pantallas.length - 1)]
  if (!s) return <div className="pc-app"><p className="pc-nada">Sin pantallas</p></div>
  const set = (c) => ed.seccion(s.id, c)
  return (
    <div className="pc-app">
      <div className="pc-app-top">
        <Logo logo={logo} nombre={(p.titulo || marca.nombre || '?').charAt(0)} className="chico" />
        <T as="b" v={p.titulo} on={ed.editar ? (v) => ed.pieza({ titulo: v }) : null} ph="Nombre de la app" />
      </div>
      <Sec key={s.id} s={s} tipo="app" className={`pc-app-pant v-${s.variante || 'lista'}`}>
        <T as="h1" v={s.titulo} on={(v) => set({ titulo: v })} ph="Pantalla" />
        <T as="p" className="pc-app-sub" v={s.texto} on={(v) => set({ texto: v })} ph="Bajada" multi />
        <Img s={s} className="pc-app-img" vacio={false} />
        <CuerpoApp s={s} toca={toca} setToca={setToca} />
      </Sec>
      {s.boton || ed.editar ? <button type="button" className="pc-app-fab" onClick={ed.editar ? undefined : () => tocar('✓ Listo')}>＋ <T v={s.boton} on={(v) => set({ boton: v })} ph="Acción" /></button> : null}
      <nav className="pc-app-tabs">
        {pantallas.slice(0, 5).map((x, k) => (
          <button type="button" key={x.id} className={k === i ? 'on' : ''} onClick={(e) => { e.stopPropagation(); setI(k); if (ed.editar) ed.setSel(x.id) }}>
            <Icono titulo={x.titulo} k={k} />{x.titulo || 'Pantalla'}
          </button>
        ))}
      </nav>
      {aviso}
    </div>
  )
}

/* ───────────────────────── Dashboard ───────────────────────── */

function Dashboard({ p, marca, logo }) {
  const ed = useEd()
  const [listo, setListo] = useState(ed.editar)
  const [menu, setMenu] = useState(0)
  useEffect(() => { const t = setTimeout(() => setListo(true), 250); return () => clearTimeout(t) }, [])
  return (
    <div className="pc-dash">
      <aside className="pc-d-side">
        <Logo logo={logo} nombre={marca.nombre} />
        {['Resumen', 'Ventas', 'Clientes', 'Reportes'].map((m, k) => <button type="button" key={m} className={k === menu ? 'on' : ''} onClick={() => setMenu(k)}>{m}</button>)}
      </aside>
      <main className="pc-d-main">
        <header className="pc-d-top">
          <T as="h1" v={p.titulo} on={ed.editar ? (v) => ed.pieza({ titulo: v }) : null} ph="Título del panel" />
          <span className="pc-d-chip">Últimos 30 días ▾</span>
        </header>
        {p.secciones.map((s) => {
          const set = (c) => ed.seccion(s.id, c)
          const setI = (x) => (c) => ed.item(s.id, x.id, c)
          if (s.tipo === 'kpis') {
            return (
              <Sec key={s.id} s={s} tipo="dashboard" className="pc-d-bloque">
                <T as="h2" v={s.titulo} on={(v) => set({ titulo: v })} ph="Título" />
                <div className="pc-d-kpis">
                  {s.items.map((x) => (
                    <Item key={x.id} s={s} x={x} className="pc-d-kpi">
                      <T as="small" v={x.titulo} on={(v) => setI(x)({ titulo: v })} ph="Métrica" />
                      <T as="strong" v={x.valor} on={(v) => setI(x)({ valor: v })} ph="0" />
                      <T as="em" className={/^-/.test(x.texto) ? 'baja' : ''} v={x.texto} on={(v) => setI(x)({ texto: v })} ph="+0%" />
                    </Item>
                  ))}
                  <MasItem s={s} />
                </div>
              </Sec>
            )
          }
          if (s.tipo === 'grafico') {
            const max = Math.max(1, ...s.items.map((x) => numeroDe(x.valor)))
            return (
              <Sec key={s.id} s={s} tipo="dashboard" className="pc-d-bloque pc-d-card">
                <T as="h2" v={s.titulo} on={(v) => set({ titulo: v })} ph="Título del gráfico" />
                <div className="pc-d-barras">
                  {s.items.map((x) => (
                    <Item key={x.id} s={s} x={x} className="pc-d-barra">
                      <span className="pc-d-val"><T v={x.valor} on={(v) => setI(x)({ valor: v })} ph="0" /></span>
                      <i style={{ height: listo ? `${Math.max(4, (numeroDe(x.valor) / max) * 100)}%` : '4%' }} />
                      <T as="small" v={x.titulo} on={(v) => setI(x)({ titulo: v })} ph="Eje" />
                    </Item>
                  ))}
                  <MasItem s={s} texto="＋" />
                </div>
              </Sec>
            )
          }
          if (s.tipo === 'tabla') {
            return (
              <Sec key={s.id} s={s} tipo="dashboard" className="pc-d-bloque pc-d-card">
                <T as="h2" v={s.titulo} on={(v) => set({ titulo: v })} ph="Título de la tabla" />
                <div className="pc-d-tabla">
                  {s.items.map((x) => (
                    <Item key={x.id} s={s} x={x} className="pc-d-fila">
                      <T as="b" v={x.titulo} on={(v) => setI(x)({ titulo: v })} ph="Nombre" />
                      <T as="span" v={x.texto} on={(v) => setI(x)({ texto: v })} ph="Detalle" />
                      <T as="strong" v={x.valor} on={(v) => setI(x)({ valor: v })} ph="Valor" />
                    </Item>
                  ))}
                  <MasItem s={s} texto="＋ Fila" />
                </div>
              </Sec>
            )
          }
          return null
        })}
      </main>
    </div>
  )
}

/* ───────────────────────── Email ───────────────────────── */

function Email({ p, marca, logo }) {
  const ed = useEd()
  const [aviso, tocar] = useToque()
  return (
    <div className="pc-mail">
      <div className="pc-mail-h">
        <T as="h1" v={p.titulo} on={ed.editar ? (v) => ed.pieza({ titulo: v }) : null} ph="Asunto del mail" />
        <span className="pc-mail-de"><Logo logo={logo} nombre={(marca.nombre || '?').charAt(0)} className="chico" /><span><b>{marca.nombre || 'Tu marca'}</b><small>para mí · 10:42</small></span></span>
      </div>
      <div className="pc-mail-cuerpo">
        <div className="pc-mail-carta">
          <div className="pc-mail-marca"><Logo logo={logo} nombre={marca.nombre} /></div>
          {p.secciones.map((s) => {
            const set = (c) => ed.seccion(s.id, c)
            if (s.tipo === 'encabezado') return <Sec key={s.id} s={s} tipo="email" className="pc-mail-enc"><Img s={s} className="pc-mail-img" vacio={false} /><T as="h2" v={s.titulo} on={(v) => set({ titulo: v })} ph="Título" multi /></Sec>
            if (s.tipo === 'parrafo') return <Sec key={s.id} s={s} tipo="email"><T as="p" className="pc-mail-p" v={s.texto} on={(v) => set({ texto: v })} ph="Texto del mail" multi /></Sec>
            if (s.tipo === 'lista') {
              return (
                <Sec key={s.id} s={s} tipo="email" className="pc-mail-lista">
                  <T as="h3" v={s.titulo} on={(v) => set({ titulo: v })} ph="Título" />
                  {s.items.map((x) => (
                    <Item key={x.id} s={s} x={x} className="pc-mail-fila">
                      <T as="span" v={x.titulo} on={(v) => ed.item(s.id, x.id, { titulo: v })} ph="Ítem" />
                      <T as="b" v={x.valor} on={(v) => ed.item(s.id, x.id, { valor: v })} ph="Valor" />
                    </Item>
                  ))}
                  <MasItem s={s} />
                </Sec>
              )
            }
            if (s.tipo === 'boton') {
              return (
                <Sec key={s.id} s={s} tipo="email" className="pc-mail-cta">
                  <button type="button" className="pc-btn grande" onClick={ed.editar ? undefined : () => tocar('✓ Se abre la página')}><T v={s.boton} on={(v) => set({ boton: v })} ph="Botón" /></button>
                  <T as="small" v={s.texto} on={(v) => set({ texto: v })} ph="Nota (opcional)" multi />
                </Sec>
              )
            }
            return null
          })}
          <small className="pc-mail-pie">{marca.nombre} · Te llegó este mail porque sos cliente.</small>
        </div>
      </div>
      {aviso}
    </div>
  )
}

/* ───────────────────────── WhatsApp ───────────────────────── */

function Whatsapp({ p, marca, logo }) {
  const ed = useEd()
  const total = p.secciones.length
  const [vistos, setVistos] = useState(ed.editar ? total : 0)
  const [aviso, tocar] = useToque()
  const chat = useRef(null)
  useEffect(() => {
    if (ed.editar) { setVistos(total); return undefined }
    if (vistos >= total) return undefined
    const t = setTimeout(() => setVistos((v) => v + 1), vistos === 0 ? 500 : 1400)
    return () => clearTimeout(t)
  }, [vistos, total, ed.editar])
  useEffect(() => { const el = chat.current; if (el && !ed.editar) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' }) }, [vistos, ed.editar])
  const escribiendo = !ed.editar && vistos < total && p.secciones[vistos]?.tipo === 'negocio'
  return (
    <div className="pc-wa">
      <div className="pc-wa-top">
        <span className="pc-wa-av"><Logo logo={logo} nombre={(marca.nombre || '?').charAt(0)} className="chico" /></span>
        <span><T as="b" v={p.titulo} on={ed.editar ? (v) => ed.pieza({ titulo: v }) : null} ph="Nombre del contacto" /><small>{escribiendo ? 'escribiendo…' : 'en línea'}</small></span>
      </div>
      <div className="pc-wa-chat" ref={chat}>
        {p.secciones.slice(0, vistos).map((s, k) => {
          const mio = s.tipo === 'cliente'
          return (
            <Sec key={s.id} s={s} tipo="whatsapp" className={`pc-wa-fila${mio ? ' mio' : ''}`}>
              <div className="pc-wa-burbuja">
                <Img s={s} className="pc-wa-img" vacio={false} />
                <T as="p" v={s.texto} on={(v) => ed.seccion(s.id, { texto: v })} ph="Mensaje" multi />
                <small>10:{String(40 + k).slice(-2)}{mio ? ' ✓✓' : ''}</small>
              </div>
              {!mio && (s.boton || ed.editar) ? (
                <button type="button" className="pc-wa-rapida" onClick={ed.editar ? undefined : () => tocar('✓ Respuesta enviada')}><T v={s.boton} on={(v) => ed.seccion(s.id, { boton: v })} ph="＋ Botón de respuesta (opcional)" /></button>
              ) : null}
            </Sec>
          )
        })}
        {escribiendo ? <div className="pc-wa-fila"><div className="pc-wa-burbuja pc-wa-tipeo"><i /><i /><i /></div></div> : null}
      </div>
      <div className="pc-wa-pie"><span>Escribí un mensaje</span><b>➤</b></div>
      {aviso}
    </div>
  )
}

/* ───────────────────────── Marcos ───────────────────────── */

function Marco({ tipo, marca, children }) {
  const m = (tipoPieza(tipo) || {}).marco
  const dominio = `${String(marca.nombre || '').toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '') || 'tumarca'}.com`
  if (m === 'celular') {
    return (
      <div className="pc-cel">
        <div className="pc-cel-pantalla">
          <div className="pc-cel-estado"><b>9:41</b><span className="pc-cel-isla" /><span>▮▮▮ ◔</span></div>
          <div className="pc-cel-in">{children}</div>
        </div>
      </div>
    )
  }
  return (
    <div className="pc-nav">
      <div className="pc-nav-bar">
        <span className="pc-nav-dots"><i /><i /><i /></span>
        <span className="pc-nav-url">{m === 'correo' ? '✉ Bandeja de entrada' : <>🔒 <b>{tipo === 'dashboard' ? `app.${dominio}` : dominio}</b></>}</span>
      </div>
      <div className="pc-nav-in">{children}</div>
    </div>
  )
}

/* ───────────────────────── La pieza ───────────────────────── */

const DIBUJO = { landing: Landing, app: App, dashboard: Dashboard, email: Email, whatsapp: Whatsapp }

/**
 * `edicion` (sólo en el Estudio): { sel, setSel, pieza(c), seccion(id, c), item(sid, iid, c), agregarItem,
 * borrarItem, mover, duplicar, borrar, subirImagen(sid, file) }.
 */
export default function Pieza({ pieza, marca, logo, edicion = null }) {
  useFuentes(marca)
  const vars = useMemo(() => varsMarca(marca), [marca])
  const ctx = useMemo(() => (edicion ? { editar: true, ...edicion } : { editar: false }), [edicion])
  const Dibujo = pieza && DIBUJO[pieza.tipo]
  if (!Dibujo) return null
  return (
    <Ed.Provider value={ctx}>
      <style>{CSS_PIEZA}</style>
      <div className={`pc${edicion ? ' editando' : ''}`} style={vars}>
        <Marco tipo={pieza.tipo} marca={marca}><Dibujo p={pieza} marca={marca} logo={logo} /></Marco>
      </div>
    </Ed.Provider>
  )
}

export const CSS_PIEZA = `
.pc{--r:var(--m-radio);width:100%;height:100%;min-height:0;display:grid;grid-template:minmax(0,1fr)/minmax(0,1fr);place-items:center;font-family:var(--m-fuente);color:var(--m-texto);-webkit-font-smoothing:antialiased;user-select:text;text-align:left}
.pc *{box-sizing:border-box}
.pc h1,.pc h2,.pc h3,.pc blockquote{font-family:var(--m-fuente-t);margin:0}
.pc p{margin:0}
.pc button{font:inherit;cursor:pointer;border:0}
.pc-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:38px;padding:0 18px;border-radius:var(--r);background:var(--m-pri);color:var(--m-pri-txt);font-weight:650;font-size:14px;transition:transform .15s,filter .2s;white-space:nowrap}
.pc-btn:hover{filter:brightness(1.07)}
.pc-btn:active{transform:scale(.97)}
.pc-btn.grande{height:48px;padding:0 26px;font-size:16px}
.pc-btn.invertido{background:var(--m-pri-txt);color:var(--m-pri)}
.pc-img{background:var(--m-suave) center/cover no-repeat;position:relative}
.pc-img-vacia{display:grid;place-items:center;border:2px dashed var(--m-linea);color:var(--m-tenue);font-size:13px;font-weight:600;cursor:pointer;min-height:90px}
.pc-img-x{position:absolute;top:8px;right:8px;width:26px;height:26px;border-radius:8px;background:rgba(0,0,0,.6)!important;color:#fff;font-size:12px}
.editando .pc-img{cursor:pointer}
.pc-logo{max-height:30px;max-width:130px;object-fit:contain;display:block}
.pc-logo.chico{max-height:26px;max-width:26px;border-radius:7px}
.pc-logo-t{font-family:var(--m-fuente-t);font-size:18px;letter-spacing:-.02em;color:var(--m-texto)}
.pc-logo-t.chico{display:grid;place-items:center;width:26px;height:26px;border-radius:8px;background:var(--m-pri);color:var(--m-pri-txt);font-size:13px;overflow:hidden}
.pc-toque{position:absolute;left:50%;bottom:24px;transform:translateX(-50%);padding:10px 16px;border-radius:999px;background:var(--m-texto);color:var(--m-fondo);font-size:13px;font-weight:600;z-index:20;animation:pc-sube .3s ease;white-space:nowrap;box-shadow:0 12px 30px -10px rgba(0,0,0,.4)}
@keyframes pc-sube{from{opacity:0;transform:translate(-50%,10px)}}
.pc-nada{padding:30px;text-align:center;color:var(--m-tenue)}

.pc-ed{outline:none;border-radius:4px;cursor:text;min-width:1ch;transition:box-shadow .15s,background .15s}
.pc-ed:hover{box-shadow:0 0 0 1.5px color-mix(in srgb,var(--m-pri) 45%,transparent);background:color-mix(in srgb,var(--m-pri) 6%,transparent)}
.pc-ed:focus{box-shadow:0 0 0 2px var(--m-pri);background:color-mix(in srgb,var(--m-pri) 8%,transparent)}
.pc-ed:empty::before{content:attr(data-ph);opacity:.45;pointer-events:none}
.pc-btn .pc-ed:hover,.pc-btn .pc-ed:focus,.pc-l-testi .pc-ed:focus,.pc-l-cta .pc-ed:focus,.pc-wa-top .pc-ed:focus{background:rgba(255,255,255,.18);box-shadow:0 0 0 1.5px currentColor}
.pc-sec{position:relative;outline:1.5px dashed transparent;outline-offset:-3px;transition:outline-color .2s}
.pc-sec:hover{outline-color:color-mix(in srgb,var(--m-pri) 40%,transparent)}
.pc-sec.sel{outline:2px solid var(--m-pri)}
.pc-sec-barra{position:absolute;top:6px;right:6px;z-index:6;display:none;align-items:center;gap:2px;padding:3px;border-radius:10px;background:#1d1d1f;color:#fff;font:600 11.5px/1 -apple-system,BlinkMacSystemFont,'SF Pro Text',sans-serif;box-shadow:0 8px 20px -8px rgba(0,0,0,.5)}
.pc-sec:hover>.pc-sec-barra,.pc-sec.sel>.pc-sec-barra{display:flex}
.pc-sec-barra b{padding:0 8px;font-weight:650;opacity:.8;white-space:nowrap}
.pc-sec-barra button{width:26px;height:24px;border-radius:7px;background:transparent;color:#fff;font-size:12px}
.pc-sec-barra button:hover{background:rgba(255,255,255,.15)}
.pc-sec-barra .pc-var{width:auto;padding:0 9px;background:rgba(255,255,255,.12);white-space:nowrap}
.pc-sec-barra .dan:hover{background:rgba(255,69,58,.35)}
.pc-item{position:relative}
.pc-item-x{position:absolute;top:-8px;right:-8px;width:22px;height:22px;border-radius:50%;background:#1d1d1f!important;color:#fff!important;font-size:10px;display:none;z-index:4}
.pc-item:hover>.pc-item-x{display:grid;place-items:center}
.pc-mas{align-self:center;justify-self:start;height:32px;padding:0 12px;border-radius:var(--r);background:transparent;border:1.5px dashed var(--m-linea)!important;color:var(--m-tenue);font-size:12.5px;font-weight:600}
.pc-mas:hover{color:var(--m-pri);border-color:var(--m-pri)!important}

.pc-nav{width:100%;height:100%;min-height:0;display:flex;flex-direction:column;border-radius:16px;overflow:hidden;background:var(--m-fondo);box-shadow:0 0 0 1px rgba(0,0,0,.1),0 40px 120px -40px rgba(0,0,0,.45)}
.pc-nav-bar{flex:none;display:flex;align-items:center;gap:14px;height:42px;padding:0 14px;background:#F5F5F7;border-bottom:1px solid #e4e4e9;font-family:-apple-system,BlinkMacSystemFont,'SF Pro Text',sans-serif}
.pc-nav-dots{display:flex;gap:7px}
.pc-nav-dots i{width:11px;height:11px;border-radius:50%;background:#ff5f57}
.pc-nav-dots i:nth-child(2){background:#febc2e}
.pc-nav-dots i:nth-child(3){background:#28c840}
.pc-nav-url{flex:1;max-width:460px;margin:0 auto;display:flex;align-items:center;justify-content:center;gap:6px;height:27px;border-radius:8px;background:#fff;font-size:12.5px;color:#6e6e73;box-shadow:0 0 0 1px #e4e4e9}
.pc-nav-url b{color:#1d1d1f;font-weight:600}
.pc-nav-in{flex:1;min-height:0;overflow:auto;position:relative;background:var(--m-fondo)}
.pc-cel{height:100%;max-height:820px;max-width:100%;aspect-ratio:390/800;padding:12px;border-radius:54px;background:#111;box-shadow:inset 0 0 0 2px #333,0 40px 120px -40px rgba(0,0,0,.55)}
.pc-cel-pantalla{width:100%;height:100%;border-radius:43px;overflow:hidden;display:flex;flex-direction:column;background:var(--m-fondo);position:relative}
.pc-cel-estado{flex:none;height:44px;display:flex;align-items:center;justify-content:space-between;padding:0 26px;font:600 14px/1 -apple-system,BlinkMacSystemFont,sans-serif;color:var(--m-texto)}
.pc-cel-isla{width:96px;height:28px;border-radius:20px;background:#111}
.pc-cel-estado span:last-child{font-size:10px;letter-spacing:1px}
.pc-cel-in{flex:1;min-height:0;position:relative;display:flex;flex-direction:column}

.pc-landing{min-height:100%;background:var(--m-fondo);--pad:max(clamp(20px,6vw,80px),calc((100% - 1100px) / 2))}
.pc-l-nav{position:sticky;top:0;z-index:5;display:flex;align-items:center;gap:24px;padding:14px var(--pad);background:color-mix(in srgb,var(--m-fondo) 82%,transparent);backdrop-filter:saturate(1.6) blur(14px);border-bottom:1px solid color-mix(in srgb,var(--m-linea) 70%,transparent)}
.pc-l-marca{display:inline-flex;align-items:center;gap:10px}
.pc-l-marca>b{font:800 19px/1 var(--m-fuente-t);letter-spacing:-.02em;color:var(--m-texto)}
.pc-l-nav nav{flex:1;display:flex;gap:26px;justify-content:center}
.pc-l-nav nav a{font-size:13.5px;color:var(--m-tenue);cursor:pointer;transition:color .2s}
.pc-l-nav nav a:hover{color:var(--m-texto)}
.pc-btn.chico{height:34px;padding:0 15px;font-size:13px}
.pc-btn.borde{background:transparent;color:var(--m-texto);box-shadow:inset 0 0 0 1px var(--m-linea)}
.pc-btn.borde:hover{box-shadow:inset 0 0 0 1px var(--m-texto);filter:none}
.pc-link{display:inline-flex;align-items:center;gap:6px;background:transparent;color:var(--m-texto);font-weight:600;font-size:15px;padding:0}
.pc-link span{transition:transform .2s;color:var(--m-pri)}
.pc-link:hover span{transform:translateX(3px)}
.pc-l-eti{display:inline-block;font-family:var(--m-fuente);font-size:12px;font-weight:650;letter-spacing:.14em;text-transform:uppercase;color:var(--m-pri)}
.pc-l-cab{display:grid;gap:14px;justify-items:start;max-width:720px}
.pc-l-cab.centro{justify-items:center;text-align:center;margin:0 auto}
.pc-l-bloque{padding:clamp(56px,8vw,112px) var(--pad);display:grid;gap:clamp(28px,4vw,48px)}
.pc-l-bloque h2,.pc-l-dest h2,.pc-l-cta h2{font-size:clamp(28px,3.4vw,46px);line-height:1.08;letter-spacing:-.035em;font-weight:650}
.pc-l-sub{color:var(--m-tenue);font-size:clamp(15.5px,1.3vw,18px);line-height:1.55;max-width:600px}
.pc-l-hero{position:relative;overflow:hidden;display:grid;gap:clamp(36px,5vw,64px);align-items:center;padding:clamp(72px,11vw,150px) var(--pad) clamp(56px,8vw,110px)}
.pc-l-hero.v-centrado{justify-items:center;text-align:center;background:radial-gradient(55% 60% at 50% 0%,color-mix(in srgb,var(--m-acento) 70%,transparent) 0%,transparent 100%),var(--m-fondo)}
.pc-l-hero.v-centrado .pc-l-hero-txt{justify-items:center;max-width:880px}
.pc-l-hero.v-centrado .pc-l-hero-img{width:100%;aspect-ratio:16/8}
.pc-l-hero.v-partido{grid-template-columns:1.05fr .95fr}
.pc-l-hero-txt{position:relative;z-index:1;display:grid;gap:22px;justify-items:start}
.pc-l-hero h1{font-size:clamp(38px,5.6vw,80px);line-height:1;letter-spacing:-.05em;font-weight:680;text-wrap:balance}
.pc-l-hero p{font-size:clamp(16.5px,1.5vw,20px);line-height:1.5;color:var(--m-tenue);max-width:560px;text-wrap:pretty}
.pc-l-acciones{display:flex;align-items:center;gap:22px;flex-wrap:wrap;margin-top:6px}
.pc-l-hero-img{aspect-ratio:4/3.6;border-radius:calc(var(--r) * 1.6);box-shadow:0 1px 0 var(--m-linea),0 40px 80px -40px rgba(0,0,0,.35)}
.pc-l-hero.v-foto{min-height:min(620px,92vh);align-content:end;color:#fff;padding-top:clamp(120px,16vw,200px)}
.pc-l-hero.v-foto p{color:rgba(255,255,255,.82)}
.pc-l-hero.v-foto .pc-l-eti{color:#fff;opacity:.85}
.pc-l-hero.v-foto .pc-link{color:#fff}
.pc-l-hero.v-foto .pc-link span{color:#fff}
.pc-l-hero.v-foto .pc-btn{background:#fff;color:#111}
.pc-l-fondo{position:absolute;inset:0;background:var(--m-pri) center/cover no-repeat}
.pc-l-fondo::after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.05) 0%,rgba(0,0,0,.25) 45%,rgba(0,0,0,.7) 100%)}
.pc-l-fondo.vacio{background:linear-gradient(135deg,var(--m-pri),color-mix(in srgb,var(--m-pri) 55%,#000))}
.pc-l-foto-mini{position:absolute!important;left:var(--pad);top:24px;z-index:2;width:120px;height:72px;min-height:0!important;border-radius:10px;border-color:rgba(255,255,255,.6)!important;color:#fff!important;font-size:11px!important;box-shadow:0 0 0 2px rgba(255,255,255,.7)}
.pc-l-hero.v-poster{display:block;padding:0;overflow:visible}
.pc-l-poster{--dil:0;position:relative;min-height:var(--alto,600px);display:grid;grid-template-rows:auto 1fr auto;padding:28px var(--pad) 30px;color:#fff;overflow:hidden;isolation:isolate}
.pc-l-svg{position:absolute;width:0;height:0}
.pc-l-cielo,.pc-l-agua{position:absolute;inset:0;z-index:-3;background:linear-gradient(180deg,#071a33 0%,color-mix(in srgb,var(--m-pri) 70%,#071a33) 55%,color-mix(in srgb,var(--m-pri) 55%,#04101f) 100%) center 78%/cover no-repeat;transform:translateY(calc(var(--dil) * 70px)) scale(calc(1 + var(--dil) * .06));will-change:transform}
.pc-l-cielo{-webkit-mask-image:linear-gradient(180deg,#000 0,#000 calc(64% - var(--dil) * 30%),transparent calc(80% - var(--dil) * 30%));mask-image:linear-gradient(180deg,#000 0,#000 calc(64% - var(--dil) * 30%),transparent calc(80% - var(--dil) * 30%))}
.pc-l-agua{z-index:-2;-webkit-mask-image:linear-gradient(180deg,transparent calc(58% - var(--dil) * 30%),#000 calc(72% - var(--dil) * 30%),#000 calc(80% - var(--dil) * 40%),transparent calc(100% - var(--dil) * 45%));mask-image:linear-gradient(180deg,transparent calc(58% - var(--dil) * 30%),#000 calc(72% - var(--dil) * 30%),#000 calc(80% - var(--dil) * 40%),transparent calc(100% - var(--dil) * 45%))}
.pc-l-bruma{position:absolute;inset:auto 0 0;height:46%;z-index:-1;pointer-events:none;background:linear-gradient(180deg,transparent 0%,color-mix(in srgb,var(--m-fondo) calc(var(--dil) * 60%),transparent) 45%,var(--m-fondo) 100%)}
.pc-l-poster::before{content:'';position:absolute;inset:0;z-index:-2;pointer-events:none;background:radial-gradient(70% 45% at 50% 34%,rgba(3,12,26,.38) 0%,transparent 100%),linear-gradient(180deg,rgba(3,12,26,.72) 0%,rgba(3,12,26,.48) 40%,rgba(3,12,26,.22) 66%,transparent 84%)}
.pc-l-meta{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:16px;font:500 12px/1.2 var(--m-fuente);letter-spacing:.06em;text-transform:uppercase}
.pc-l-meta>*:nth-child(2){text-align:center}
.pc-l-meta>*:nth-child(3){text-align:right}
.pc-l-meta .pc-mas{position:absolute;top:58px;left:50%;transform:translateX(-50%);color:#fff;border-color:rgba(255,255,255,.5)!important}
.pc-l-poster-txt{align-self:start;margin-top:clamp(16px,4vh,56px);display:grid;justify-items:center;text-align:center;gap:clamp(4px,1vw,12px);opacity:calc(1 - var(--dil) * 1.15);transform:translateY(calc(var(--dil) * -60px))}
.pc-l-chico{font:500 clamp(28px,4vw,56px)/1 var(--m-fuente);letter-spacing:-.04em}
.pc-l-poster h1{font-family:var(--m-fuente-t);font-size:clamp(72px,14vw,210px);line-height:.86;letter-spacing:-.04em;font-weight:800;text-transform:uppercase;text-shadow:0 2px 6px rgba(0,0,0,.18),0 18px 60px rgba(0,0,0,.35)}
.pc-l-poster-btn{margin-top:clamp(10px,2vh,22px);background:#fff;color:#0b1a2e}
.pc-l-poster p{font:650 clamp(18px,2vw,30px)/1.2 var(--m-fuente);letter-spacing:-.02em;color:#fff;max-width:760px;margin-top:6px}
.pc-l-barra{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:10px 24px;color:var(--m-texto);opacity:calc(.55 + var(--dil) * .45)}
.pc-l-flecha{grid-column:1/-1;position:relative;height:12px}
.pc-l-flecha i{position:absolute;left:0;right:0;top:50%;height:1px;background:currentColor}
.pc-l-flecha::before,.pc-l-flecha::after{content:'';position:absolute;top:50%;width:9px;height:9px;border:solid currentColor;border-width:0 0 1px 1px}
.pc-l-flecha::before{left:0;transform:translateY(-50%) rotate(45deg)}
.pc-l-flecha::after{right:0;transform:translateY(-50%) rotate(-135deg)}
.pc-l-barra button{background:transparent;color:inherit;font:500 13px/1 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.04em;text-transform:uppercase;padding:4px 2px}
.pc-l-nums-p{display:flex;justify-content:center;gap:clamp(14px,3vw,42px)}
.pc-l-nums-p button:hover,.pc-l-barra>button:hover{color:var(--m-pri)}
.v-poster .pc-l-foto-mini{top:auto;bottom:90px}
.pc-l-hero.v-atleta{display:block;padding:0}
.pc-l-atleta{position:relative;min-height:var(--alto,620px);display:flex;align-items:center;padding:40px var(--pad) 48px;color:#fff;overflow:hidden;isolation:isolate;background:radial-gradient(80% 60% at 60% 40%,color-mix(in srgb,var(--m-pri) 70%,#000) 0%,color-mix(in srgb,var(--m-pri) 35%,#05080f) 100%)}
.pc-l-atleta-fondo{position:absolute;inset:0;z-index:-1;background:center/cover no-repeat;pointer-events:none}
.pc-l-atleta-fondo::after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,rgba(4,9,20,.9) 0%,rgba(4,9,20,.65) 38%,rgba(4,9,20,.15) 70%,rgba(4,9,20,.35) 100%),linear-gradient(180deg,color-mix(in srgb,var(--m-pri) 25%,transparent) 0%,transparent 40%,rgba(0,0,0,.55) 100%)}
.pc-l-atleta-eti{display:flex;align-items:center;gap:14px;font:700 clamp(11px,.9vw,13px)/1 var(--m-fuente);letter-spacing:.24em;text-transform:uppercase;color:rgba(255,255,255,.88)}
.pc-l-atleta-eti::before{content:'';width:40px;height:3px;border-radius:2px;background:var(--m-pri)}
.pc-l-atleta-txt{position:relative;z-index:3;display:flex;flex-direction:column;align-items:flex-start;gap:clamp(14px,2vh,22px);max-width:min(560px,46%)}
.pc-l-atleta .pc-l-atleta-tit{margin:0;font-family:var(--m-fuente-t);font-size:clamp(44px,6vw,92px);line-height:.98;font-weight:800;letter-spacing:-.035em;background:linear-gradient(180deg,#fff 45%,color-mix(in srgb,var(--m-pri) 45%,#fff) 100%);-webkit-background-clip:text;background-clip:text;color:transparent}
.pc-l-atleta .pc-l-atleta-txt p{margin:0;max-width:470px;font:500 clamp(16px,1.35vw,20px)/1.45 var(--m-fuente);color:rgba(255,255,255,.85)}
.pc-l-atleta-txt .pc-btn{background:#fff;color:#0b1a2e}
.pc-l-atleta-img{position:absolute;z-index:1;right:-2%;bottom:0;width:min(1000px,66%);height:auto;max-height:86%;object-fit:contain;object-position:right bottom;filter:brightness(.78) contrast(1.08) saturate(.85) drop-shadow(0 18px 22px rgba(0,0,0,.6));pointer-events:none}
.pc-l-atleta-piso{position:absolute;z-index:1;right:4%;bottom:2%;width:min(820px,56%);height:70px;border-radius:50%;background:radial-gradient(closest-side,rgba(0,0,0,.65),rgba(0,0,0,0));pointer-events:none}
.pc-l-atleta-luz{position:absolute;inset:0;z-index:2;pointer-events:none;background:linear-gradient(180deg,transparent 55%,rgba(4,9,20,.45) 100%),linear-gradient(90deg,transparent 40%,color-mix(in srgb,var(--m-pri) 22%,transparent) 100%);mix-blend-mode:multiply}
.pc-l-cel{position:absolute;z-index:2;width:clamp(120px,13vw,190px);aspect-ratio:9/19;padding:7px;border-radius:30px;background:#0b0b0f;box-shadow:inset 0 0 0 1.5px #3a3a44,0 40px 70px -24px rgba(0,0,20,.6)}
.pc-l-cel-pant{height:100%;border-radius:24px;overflow:hidden;display:flex;flex-direction:column;gap:10px;padding:10px 12px 12px;background:linear-gradient(180deg,#fff,#f1f3f8);color:#0b0b0f}
.pc-l-cel-top{display:flex;justify-content:space-between;align-items:center;font:600 9px/1 var(--m-fuente);color:#6e6e73}
.pc-l-cel-top b{font-weight:700;color:var(--m-pri)}
.pc-l-cel-eti{display:flex;align-items:center;gap:6px;margin-top:4px;font:700 10px/1 var(--m-fuente);letter-spacing:.08em;text-transform:uppercase;color:#6e6e73}
.pc-l-cel-eti em{width:7px;height:7px;border-radius:50%;background:#ff3b30;animation:pc-late 1.4s ease-in-out infinite}
.pc-l-cel-dato{display:grid;gap:2px;padding:8px 10px;border-radius:12px;background:#fff;box-shadow:0 0 0 1px #e6e8ef}
.pc-l-cel-dato strong{font:700 clamp(16px,1.6vw,22px)/1 var(--m-fuente-t);letter-spacing:-.03em;color:#0b0b0f}
.pc-l-cel-dato.grande strong{font-size:clamp(26px,2.8vw,40px);color:var(--m-pri)}
.pc-l-cel-dato small{font:600 9.5px/1.2 var(--m-fuente);color:#6e6e73}
.pc-l-barras{margin-top:auto;height:24%;display:flex;align-items:flex-end;gap:3px}
.pc-l-barras i{flex:1;border-radius:3px 3px 1px 1px;background:color-mix(in srgb,var(--m-pri) 75%,#fff);transform-origin:bottom;animation:pc-barra 1.6s ease-in-out infinite alternate}
.pc-l-carriles{display:grid;gap:9px;margin:4px 0 auto}
.pc-l-carriles i{position:relative;height:16px;border-radius:99px;background:#e6e8ef;overflow:hidden}
.pc-l-carriles b{position:absolute;inset:0 auto 0 0;width:calc(var(--k) * 100%);border-radius:99px;background:linear-gradient(90deg,color-mix(in srgb,var(--m-pri) 25%,#fff),var(--m-pri));animation:pc-carril 3.2s ease-in-out var(--d) infinite alternate}
.pc-l-carriles i:nth-child(3) b{background:linear-gradient(90deg,#ffd60a55,#ff9f0a)}
.pc-l-cel-izq{left:calc(var(--pad) + 10px);top:24%;transform:rotate(-8deg)}
.pc-l-vivo-cel.pc-l-cel.acostado{width:clamp(260px,26vw,390px);aspect-ratio:2.05;top:12%;right:calc(var(--pad) + 10px);transform:rotate(3deg);z-index:3}
.pc-l-vivo{display:flex;flex-direction:column;gap:5px;padding:7px 8px!important;border-radius:19px;background:linear-gradient(180deg,#eef2f7,#dfe6ee)!important;color:#0f1b2d;font-family:'SF Mono',ui-monospace,Menlo,Consolas,monospace}
.pc-l-vivo-top{display:flex;align-items:center;gap:6px;font:600 clamp(7px,.62vw,9.5px)/1 var(--m-fuente);color:#55657a}
.pc-l-vivo-top b{padding:3px 7px;border-radius:99px;background:#3ee66b;color:#06210f;font-weight:800}
.pc-l-vivo-top i{margin-left:auto;font-style:normal;color:#e5484d;animation:pc-late 1.4s ease-in-out infinite}
.pc-l-vivo-grid{flex:1;display:grid;grid-template-columns:1fr 1.7fr 1fr;grid-template-rows:1fr 1fr;gap:5px}
.pc-l-vivo-c{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;border-radius:9px;background:rgba(255,255,255,.55);box-shadow:inset 0 0 0 1px rgba(15,27,45,.08)}
.pc-l-vivo-c strong{font-size:clamp(12px,1.3vw,19px);font-weight:700;letter-spacing:-.02em;line-height:1}
.pc-l-vivo-c small{font:500 clamp(6px,.55vw,8.5px)/1 var(--m-fuente);color:#6b7a8d}
.pc-l-vivo-c.grande{grid-column:2;grid-row:1 / span 2;justify-content:space-between;padding:6px 6px 5px}
.pc-l-vivo-c.grande>strong{font-size:clamp(30px,3.5vw,52px);color:#3ee66b;-webkit-text-stroke:1.5px #0d3a1c;letter-spacing:-.04em}
.pc-l-vivo-c.grande>em{font:800 clamp(6px,.55vw,8px)/1 var(--m-fuente);font-style:normal;padding:3px 6px;border-radius:99px;background:#3ee66b;color:#06210f}
.pc-l-vivo-pie{display:grid;grid-template-columns:1fr 1fr;width:100%;border-top:1px solid rgba(15,27,45,.1);padding-top:4px}
.pc-l-vivo-pie span{display:flex;flex-direction:column;align-items:center;gap:2px}
.pc-l-vivo-pie span+span{border-left:1px solid rgba(15,27,45,.1)}
.pc-l-vivo-pie b{font-size:clamp(10px,1vw,15px)}
.pc-l-vivo-pie small{font:500 clamp(6px,.5vw,8px)/1 var(--m-fuente);color:#6b7a8d}
.pc-l-vivo .late{animation:pc-palada .5s ease-out}
.pc-l-vivo .tic{animation:pc-tic .4s ease-out}
@keyframes pc-palada{0%{transform:scale(1.12)}100%{transform:scale(1)}}
@keyframes pc-tic{0%{color:#1a7f3c}100%{color:inherit}}
@media (prefers-reduced-motion:reduce){.pc-l-vivo .late,.pc-l-vivo .tic,.pc-l-vivo-top i{animation:none}}
.pc-l-cel.acostado{width:clamp(200px,20vw,320px);aspect-ratio:1248/576;padding:6px;border-radius:24px}
.pc-l-cel.acostado .pc-l-cel-pant.foto{padding:0;border-radius:19px;background:#e9eef4 center/cover no-repeat}
.pc-l-cel.acostado.pc-l-cel-izq{left:calc(var(--pad) - 24px);top:auto;bottom:clamp(150px,24%,230px);transform:rotate(-5deg)}
.pc-l-cel.acostado.pc-l-cel-der{top:14%;transform:rotate(4deg)}
.pc-l-cel.acostado .pc-img-x{position:absolute;top:-8px;right:-8px}
.pc-ed-on .pc-l-cel.acostado{cursor:pointer}
.pc-l-cel-der{right:calc(var(--pad) + 10px);top:16%;transform:rotate(7deg)}
.pc-l-atleta-mas{position:absolute;z-index:4;right:var(--pad);bottom:110px;display:flex;gap:8px}
@keyframes pc-barra{from{transform:scaleY(.55)}to{transform:scaleY(1)}}
@keyframes pc-carril{from{transform:translateX(-14%)}to{transform:translateX(0)}}
@keyframes pc-late{50%{opacity:.25}}
@media (prefers-reduced-motion:reduce){.pc-l-barras i,.pc-l-carriles b,.pc-l-cel-eti em{animation:none}}
.v-atleta .pc-l-foto-mini{top:auto;bottom:110px}
@media (max-width:640px){.pc-l-atleta{flex-direction:column;align-items:flex-start;justify-content:flex-start}.pc-l-atleta-txt{max-width:100%}.pc-l-atleta-img{width:110%;right:-20%;max-height:46%}.pc-l-vivo-cel.pc-l-cel.acostado{top:auto;bottom:40%;width:220px}.pc-l-cel-izq{display:none}.pc-l-cel-der{width:110px;top:10%}.pc-l-cel.acostado.pc-l-cel-der{width:200px}.pc-l-atleta-img{width:96%}}
.pc-l-logos{padding:clamp(28px,4vw,44px) var(--pad);display:grid;gap:18px;justify-items:center;border-block:1px solid var(--m-linea)}
.pc-l-logos-t{font-size:12px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:var(--m-tenue)}
.pc-l-logos-fila{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:clamp(24px,5vw,64px)}
.pc-l-marca{font-family:var(--m-fuente-t);font-size:clamp(17px,1.8vw,22px);font-weight:700;letter-spacing:-.03em;color:var(--m-texto);opacity:.42;transition:opacity .2s}
.pc-l-marca:hover{opacity:.8}
.pc-l-nums{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr))}
.pc-l-num-it{display:grid;gap:6px;padding:8px clamp(16px,2.4vw,32px);border-left:1px solid var(--m-linea)}
.pc-l-num-it:first-child{border-left:0}
.pc-l-num-it strong{font-family:var(--m-fuente-t);font-size:clamp(32px,3.8vw,54px);line-height:1;letter-spacing:-.045em;font-weight:650;white-space:nowrap}
.pc-l-nums>.pc-mas,.pc-l-grid>.pc-mas{grid-column:1/-1;margin-top:4px}
.pc-l-num-it span{color:var(--m-tenue);font-size:14.5px}
.pc-l-numeros.v-tarjetas .pc-l-nums{gap:14px}
.pc-l-numeros.v-tarjetas .pc-l-num-it{border:0;padding:28px;border-radius:calc(var(--r) * 1.3);background:var(--m-suave)}
.pc-l-numeros.v-fila{padding-block:clamp(40px,6vw,72px)}
.pc-l-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:clamp(20px,3vw,40px)}
.pc-l-card{display:grid;gap:14px;align-content:start}
.pc-l-card h3{font-size:18px;letter-spacing:-.02em;font-weight:620;margin-bottom:6px}
.pc-l-card p{font-size:15px;line-height:1.55;color:var(--m-tenue)}
.pc-l-ico{font-size:12.5px;font-weight:600;letter-spacing:.06em;color:var(--m-pri);padding-top:14px;border-top:1px solid var(--m-texto);width:100%;opacity:.9}
.v-tarjetas .pc-l-grid{gap:14px}
.v-tarjetas .pc-l-card{padding:28px;border-radius:calc(var(--r) * 1.3);background:var(--m-suave)}
.v-tarjetas .pc-l-ico{border:0;padding:0}
.pc-l-benef.v-lista .pc-l-grid{grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:0 48px}
.pc-l-benef.v-lista .pc-l-card{grid-template-columns:auto 1fr;gap:16px;padding:22px 0;border-bottom:1px solid var(--m-linea)}
.pc-l-check{display:grid;place-items:center;width:26px;height:26px;border-radius:50%;background:color-mix(in srgb,var(--m-pri) 12%,transparent);color:var(--m-pri);font-size:13px;font-weight:700}
.pc-l-banda{height:clamp(220px,30vw,380px);border-radius:calc(var(--r) * 1.4)}
.pc-l-dest{grid-template-columns:1fr 1fr;align-items:center;gap:clamp(32px,6vw,88px)}
.pc-l-dest.v-derecha .pc-l-dest-img{order:2}
.pc-l-dest-img{aspect-ratio:4/3.4;border-radius:calc(var(--r) * 1.4);min-height:200px}
.pc-l-dest-txt{display:grid;gap:18px;justify-items:start;align-content:center}
.pc-l-puntos{list-style:none;margin:4px 0 0;padding:0;display:grid;gap:12px;width:100%}
.pc-l-punto{display:flex;align-items:center;gap:12px;font-size:15.5px}
.pc-l-punto>span:first-child{color:var(--m-pri);font-weight:700}
.pc-l-pasos.v-linea .pc-l-card{grid-template-columns:1fr;position:relative}
.pc-l-paso{display:grid;place-items:center;width:40px;height:40px;border-radius:50%;box-shadow:inset 0 0 0 1px var(--m-linea);background:var(--m-fondo);color:var(--m-pri);font-weight:650;font-size:15px;position:relative;z-index:1}
.pc-l-pasos.v-linea .pc-l-card::before{content:'';position:absolute;top:20px;left:40px;right:calc(-1 * clamp(20px,3vw,40px));height:1px;background:var(--m-linea)}
.pc-l-pasos.v-linea .pc-l-card:last-of-type::before{display:none}
.pc-l-pasos.v-tarjetas .pc-l-paso{background:var(--m-pri);color:var(--m-pri-txt);box-shadow:none}
.pc-l-texto{justify-items:center;text-align:center}
.pc-l-texto h2{font-weight:520;max-width:900px;letter-spacing:-.03em;line-height:1.18;text-wrap:balance}
.pc-l-texto .pc-l-sub{margin:0 auto}
.pc-l-texto .pc-l-banda{width:100%}
.pc-l-testi{padding:clamp(64px,9vw,128px) var(--pad);text-align:center;display:grid;gap:26px;justify-items:center}
.pc-l-comillas{font-family:Georgia,serif;font-size:72px;line-height:.5;height:30px;color:var(--m-pri)}
.pc-l-testi blockquote{font-size:clamp(22px,2.8vw,36px);line-height:1.28;letter-spacing:-.025em;font-weight:520;max-width:880px;text-wrap:balance}
.pc-l-testi.v-color{background:var(--m-pri);color:var(--m-pri-txt)}
.pc-l-testi.v-color .pc-l-comillas{color:inherit;opacity:.6}
.pc-l-autor{display:flex;align-items:center;gap:12px;text-align:left}
.pc-l-autor span{display:grid;gap:2px}
.pc-l-autor b{font-weight:620;font-size:15px}
.pc-l-autor small{opacity:.65;font-size:13px}
.pc-l-avatar{width:44px;height:44px;border-radius:50%;min-height:0!important;font-size:0!important;border-width:1.5px!important}
.pc-l-precios .pc-l-grid{gap:16px;align-items:stretch}
.pc-l-plan{display:grid;gap:12px;align-content:start;justify-items:start;padding:30px;border-radius:calc(var(--r) * 1.3);box-shadow:inset 0 0 0 1px var(--m-linea)}
.pc-l-plan.top{box-shadow:inset 0 0 0 1.5px var(--m-pri),0 30px 60px -36px color-mix(in srgb,var(--m-pri) 60%,transparent)}
.pc-l-plan h3{font-size:14px;color:var(--m-tenue);font-weight:600;letter-spacing:.02em}
.pc-l-plan strong{font-family:var(--m-fuente-t);font-size:44px;line-height:1;letter-spacing:-.04em;font-weight:650}
.pc-l-plan p{font-size:14.5px;color:var(--m-tenue);line-height:1.5}
.pc-l-plan .pc-btn{width:100%;margin-top:10px}
.pc-l-faq{grid-template-columns:minmax(0,.8fr) minmax(0,1.2fr);align-items:start}
.pc-l-qs{display:grid;border-top:1px solid var(--m-linea)}
.pc-l-q{padding:20px 2px;border-bottom:1px solid var(--m-linea);cursor:pointer;display:grid;gap:10px}
.pc-l-q-h{display:flex;justify-content:space-between;align-items:center;gap:16px;font-size:16.5px}
.pc-l-q-h b{font-weight:600}
.pc-l-q-h span{color:var(--m-tenue);font-size:22px;font-weight:300;line-height:1;transition:transform .25s}
.pc-l-q.open .pc-l-q-h span{transform:rotate(45deg)}
.editando .pc-l-q-h span{opacity:0}
.pc-l-q p{color:var(--m-tenue);font-size:15px;line-height:1.6;max-width:600px}
.pc-l-contacto{grid-template-columns:1fr 1fr;align-items:start;gap:clamp(32px,6vw,88px)}
.pc-l-datos{display:grid;gap:0;margin:28px 0 0}
.pc-l-dato{display:grid;grid-template-columns:110px 1fr;gap:12px;padding:14px 0;border-bottom:1px solid var(--m-linea)}
.pc-l-dato dt{color:var(--m-tenue);font-size:13.5px}
.pc-l-dato dd{margin:0;font-weight:560;font-size:15px}
.pc-l-form2{display:grid;gap:10px;padding:clamp(20px,3vw,32px);border-radius:calc(var(--r) * 1.3);background:var(--m-suave)}
.pc-l-campo{display:flex;align-items:center;height:46px;padding:0 14px;border-radius:var(--r);background:var(--m-fondo);box-shadow:inset 0 0 0 1px var(--m-linea);color:var(--m-tenue);font-size:14px}
.pc-l-campo.alto{height:104px;align-items:flex-start;padding-top:13px}
.pc-l-form2 .pc-btn{height:46px;margin-top:4px}
.pc-l-cta{padding:clamp(64px,9vw,128px) var(--pad);display:grid;gap:16px;justify-items:center;text-align:center;border-top:1px solid var(--m-linea)}
.pc-l-cta p{color:var(--m-tenue);font-size:17px}
.pc-l-cta.v-caja{margin:clamp(16px,3vw,40px) var(--pad);padding:clamp(48px,7vw,88px) clamp(24px,5vw,64px);border:0;border-radius:calc(var(--r) * 2);background:var(--m-pri);color:var(--m-pri-txt)}
.pc-l-cta.v-caja p{color:inherit;opacity:.82}
.pc-l-cta.v-caja .pc-l-eti{color:inherit;opacity:.8}
.pc-l-form{display:flex;gap:8px;margin-top:14px;padding:6px;border-radius:calc(var(--r) + 6px);box-shadow:inset 0 0 0 1px var(--m-linea);background:var(--m-fondo)}
.pc-l-cta.v-caja .pc-l-form{background:rgba(255,255,255,.14);box-shadow:none}
.pc-l-input{display:flex;align-items:center;min-width:220px;padding:0 14px;opacity:.6;font-size:14px}
.pc-l-tiendas{display:flex;flex-wrap:wrap;justify-content:center;gap:12px;margin-top:14px}
.pc-l-tienda{display:inline-flex;align-items:center;gap:10px;height:54px;padding:0 20px 0 16px;border-radius:14px;background:#0b0b0d;color:#fff;text-align:left;transition:transform .15s}
.pc-l-poster-txt.con-app{align-self:stretch;display:flex;flex-direction:column;align-items:center}
.pc-l-poster-app{margin-top:auto;padding-top:28px;padding-bottom:clamp(8px,3vh,36px);display:grid;justify-items:center;gap:10px}
.pc-l-poster-app .pc-l-tiendas{margin-top:0}
.pc-l-poster>.pc-l-meta{grid-row:1}
.pc-l-poster>.pc-l-poster-txt{grid-row:2;grid-column:1}
.pc-l-poster>.pc-l-barra{grid-row:3}
.pc-l-poster-app .pc-l-tienda{box-shadow:0 14px 34px -14px rgba(3,12,26,.55)}
.pc-l-poster-app small{font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--m-tenue)}
.pc-l-nav{position:sticky}
.pc-l-nav .pc-l-login{height:36px;padding:0 16px;border-radius:999px;background:transparent;color:var(--m-texto);font:600 13.5px var(--m-fuente);box-shadow:inset 0 0 0 1px var(--m-linea);transition:background .2s}
.pc-l-nav .pc-l-login:hover{background:var(--m-suave)}
.pc-l-entrar{position:absolute;top:calc(100% + 10px);right:var(--pad);width:320px;display:grid;gap:10px;padding:22px;border-radius:calc(var(--r) * 1.2);background:var(--m-fondo);color:var(--m-texto);box-shadow:0 24px 60px -20px rgba(3,12,26,.35),0 0 0 1px var(--m-linea);animation:pc-sube .25s ease;z-index:6}
.pc-l-entrar>b{font-family:var(--m-fuente-t);font-size:18px;letter-spacing:-.02em}
.pc-l-entrar>small{font-size:12.5px;color:var(--m-tenue);line-height:1.45;margin-bottom:4px}
.pc-l-entrar .pc-l-entrar-b{display:flex;align-items:center;justify-content:center;gap:8px;height:42px;border-radius:999px;box-shadow:inset 0 0 0 1px var(--m-linea);background:var(--m-fondo);color:var(--m-texto);font:600 13.5px var(--m-fuente)}
.pc-l-entrar .pc-l-entrar-b.negro{background:#0b0b0d;color:#fff;box-shadow:none}
.pc-l-entrar-b svg{width:17px;height:17px}
.pc-l-g{font-weight:800;color:#4285f4}
.pc-l-entrar-o{text-align:center;font-size:11.5px;color:var(--m-tenue)}
.pc-l-entrar .pc-l-input{display:flex;height:42px;min-width:0;border-radius:999px;box-shadow:inset 0 0 0 1px var(--m-linea);opacity:1;color:var(--m-tenue);font-size:13.5px}
.pc-l-entrar .pc-btn{height:42px;justify-content:center}
.pc-l-tienda:hover{transform:translateY(-1px)}
.pc-l-tienda svg{width:24px;height:24px}
.pc-l-tienda span{display:grid;font-size:17px;font-weight:620;letter-spacing:-.01em;line-height:1.1}
.pc-l-tiendas.claras{justify-content:flex-start;margin-top:6px}
.pc-l-tiendas.claras .pc-l-tienda{background:#fff;color:#0b0b0d;box-shadow:0 10px 30px -12px rgba(0,0,0,.6)}
.pc-l-tienda small{font-size:10.5px;font-weight:500;opacity:.8;letter-spacing:.01em}
.pc-l-cta.v-app{background:linear-gradient(180deg,var(--m-fondo),color-mix(in srgb,var(--m-pri) 9%,var(--m-fondo)))}
.pc-l-pie{display:flex;justify-content:space-between;align-items:center;padding:32px var(--pad);border-top:1px solid var(--m-linea);color:var(--m-tenue);font-size:13px}
.pc-landing.anima section{opacity:0;transform:translateY(18px);transition:opacity .8s cubic-bezier(.2,.7,.2,1),transform .8s cubic-bezier(.2,.7,.2,1)}
.pc-landing.anima section.visto,.pc-landing.anima section.pc-l-hero{opacity:1;transform:none}

.pc-app{flex:1;min-height:0;display:flex;flex-direction:column;background:var(--m-suave);position:relative}
.pc-app-top{flex:none;display:flex;align-items:center;gap:9px;padding:6px 20px 10px;font-size:15px}
.pc-app-pant{flex:1;min-height:0;overflow:auto;padding:6px 18px 150px;display:flex;flex-direction:column;gap:10px}
.pc-app-pant h1{font-size:30px;letter-spacing:-.03em;font-weight:760}
.pc-app-sub{color:var(--m-tenue);font-size:14.5px;line-height:1.4}
.pc-app-img{height:140px;border-radius:calc(var(--r) * 1.4);flex:none}
.pc-app-lista{display:grid;gap:8px;margin-top:6px}
.pc-app-fila{display:flex;align-items:center;gap:12px;padding:12px;border-radius:calc(var(--r) * 1.2);background:var(--m-fondo);box-shadow:0 1px 2px rgba(0,0,0,.05);transition:transform .15s,box-shadow .2s;cursor:pointer}
.pc-app-fila.on{box-shadow:0 0 0 2px var(--m-pri);transform:scale(.99)}
.pc-app-av{flex:none;display:grid;place-items:center;width:38px;height:38px;border-radius:50%;background:var(--m-acento);color:var(--m-acento-txt);font-weight:700}
.pc-app-fila-t{flex:1;min-width:0;display:grid;gap:2px}
.pc-app-fila-t b{font-size:14.5px}
.pc-app-fila-t small{font-size:12.5px;color:var(--m-tenue)}
.pc-app-fila em{font-style:normal;font-weight:700;font-size:14px;color:var(--m-pri)}
.pc-app-fab{position:absolute;right:18px;bottom:84px;height:50px;padding:0 20px;border-radius:999px;background:var(--m-pri);color:var(--m-pri-txt);font-weight:700;font-size:15px;box-shadow:0 14px 30px -10px color-mix(in srgb,var(--m-pri) 80%,transparent);z-index:3}
.pc-app-tabs{position:absolute;left:0;right:0;bottom:0;display:flex;padding:8px 8px 22px;background:color-mix(in srgb,var(--m-fondo) 92%,transparent);backdrop-filter:blur(14px);border-top:1px solid var(--m-linea);z-index:4}
.pc-app-tabs button{flex:1;display:grid;justify-items:center;gap:2px;background:transparent;color:var(--m-tenue);font-size:10.5px;font-weight:600;padding:4px 0}
.pc-app-tabs button{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pc-app-tabs button svg{width:22px;height:22px;margin-bottom:1px}
.pc-app-pant{animation:pcAppIn .35s cubic-bezier(.2,.7,.2,1)}
@keyframes pcAppIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
.pc-app em.pill,.pc-app-fila em.pill{padding:6px 11px;border-radius:999px;background:color-mix(in srgb,var(--m-pri) 12%,transparent);font-size:12px}
.pc-app-met{display:grid;gap:10px;margin-top:6px}
.pc-app-met-a{position:relative;overflow:hidden;display:grid;gap:2px;padding:20px 18px 18px;border-radius:calc(var(--r) * 1.4);background:linear-gradient(150deg,color-mix(in srgb,var(--m-pri) 85%,#06101f),color-mix(in srgb,var(--m-pri) 45%,#06101f));color:#fff;box-shadow:0 18px 40px -18px color-mix(in srgb,var(--m-pri) 80%,transparent)}
.pc-app-met-a small{font-size:12px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;opacity:.8}
.pc-app-met-a *{color:inherit}
.pc-app-met-a strong{white-space:nowrap;font-family:var(--m-fuente-t);font-size:46px;line-height:1;letter-spacing:-.04em;font-weight:760}
.pc-app-met-a span{font-size:13px;opacity:.8}
.pc-app-ola{position:absolute;left:0;right:0;bottom:-2px;width:200%;height:46px;opacity:.28;animation:pcOla 3.2s linear infinite}
.pc-app-ola path{fill:none;stroke:currentColor;stroke-width:2.5}
@keyframes pcOla{to{transform:translateX(-50%)}}
.pc-app-met-g{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.pc-app-met-c{display:grid;gap:2px;padding:14px;border-radius:calc(var(--r) * 1.2);background:var(--m-fondo);box-shadow:0 1px 2px rgba(0,0,0,.05)}
.pc-app-met-c small{font-size:11.5px;font-weight:600;color:var(--m-tenue);text-transform:uppercase;letter-spacing:.05em}
.pc-app-met-c strong{white-space:nowrap;font-family:var(--m-fuente-t);font-size:26px;letter-spacing:-.03em;font-weight:720;color:var(--m-texto)}
.pc-app-met-c span{font-size:11.5px;color:var(--m-tenue)}
.pc-app-graf{padding:16px 14px 10px;border-radius:calc(var(--r) * 1.4);background:var(--m-fondo);box-shadow:0 1px 2px rgba(0,0,0,.05);margin-top:4px}
.pc-app-graf-b{display:flex;align-items:flex-end;gap:8px;height:110px}
.pc-app-graf-b span{flex:1;height:100%;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:6px}
.pc-app-graf-b b{flex:1;width:100%;display:flex;align-items:flex-end}
.pc-app-graf-b i{width:100%;height:var(--h);border-radius:8px;background:color-mix(in srgb,var(--m-pri) 22%,transparent);transform-origin:bottom;animation:pcBarra .7s cubic-bezier(.2,.7,.2,1) both;animation-delay:calc(var(--k) * 60ms)}
.pc-app-graf-b .hoy i{background:var(--m-pri)}
.pc-app-graf-b small{font-size:10px;color:var(--m-tenue);font-weight:600}
@keyframes pcBarra{from{transform:scaleY(0)}}
.pc-app-per{display:grid;gap:8px;margin-top:6px}
.pc-app-per-c{display:flex;align-items:center;gap:12px;padding:12px;border-radius:calc(var(--r) * 1.2);background:var(--m-fondo);box-shadow:0 1px 2px rgba(0,0,0,.05)}
.pc-app-per-av{position:relative;flex:none;display:grid;place-items:center;width:46px;height:46px;border-radius:50%;color:#fff;font-weight:700;font-size:17px;background:linear-gradient(140deg,hsl(calc(205deg + var(--h)) 80% 60%),hsl(calc(185deg + var(--h)) 70% 45%))}
.pc-app-per-av i{position:absolute;right:0;bottom:1px;width:12px;height:12px;border-radius:50%;background:#34c759;box-shadow:0 0 0 2px var(--m-fondo)}
.pc-app-per-c .pc-app-fila-t{min-width:0;flex:1}
.pc-app-pill{flex:none;height:30px;padding:0 12px;border-radius:999px;background:var(--m-pri);color:var(--m-pri-txt);font-size:12.5px;font-weight:700;transition:transform .15s}
.pc-app-pill.on{background:#34c759;color:#fff}
.pc-app-pill:active{transform:scale(.95)}
.pc-app-vid{display:grid;gap:10px;margin-top:6px}
.pc-app-vid-c{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:10px 12px;padding:8px 8px 12px;border-radius:calc(var(--r) * 1.2);background:var(--m-fondo);box-shadow:0 1px 2px rgba(0,0,0,.05);cursor:pointer}
.pc-app-vid-c .pc-app-fila-t{padding-left:6px;min-width:0}
.pc-app-vid-c em{margin-right:6px}
.pc-app-vid-m{grid-column:1/-1;position:relative;display:grid;place-items:center;aspect-ratio:16/8;border-radius:calc(var(--r) * .8);background:linear-gradient(calc(120deg + var(--k) * 40deg),var(--m-pri),color-mix(in srgb,var(--m-acento) 80%,var(--m-pri)))}
.pc-app-vid-m i{width:44px;height:44px;box-shadow:0 6px 18px rgba(0,0,0,.2);border-radius:50%;background:rgba(255,255,255,.92);position:relative;transition:transform .2s}
.pc-app-vid-m i::after{content:'';position:absolute;left:17px;top:14px;border:8px solid transparent;border-left:12px solid var(--m-pri);border-right:0}
.pc-app-vid-m.on i{transform:scale(1.15)}
.pc-app-vid-c em{font-style:normal;font-weight:700;font-size:13px;color:var(--m-pri)}
.pc-app-tabs button.on{color:var(--m-pri)}

.pc-dash{min-height:100%;display:grid;grid-template-columns:200px minmax(0,1fr);background:var(--m-suave)}
.pc-d-side{display:flex;flex-direction:column;gap:4px;padding:18px 12px;background:var(--m-fondo);border-right:1px solid var(--m-linea)}
.pc-d-side>:first-child{margin:0 8px 18px}
.pc-d-side button{text-align:left;height:36px;padding:0 12px;border-radius:var(--r);background:transparent;color:var(--m-tenue);font-size:14px;font-weight:550}
.pc-d-side button.on{background:var(--m-acento);color:var(--m-acento-txt);font-weight:650}
.pc-d-main{padding:24px clamp(16px,3vw,36px) 40px;display:grid;gap:18px;align-content:start}
.pc-d-top{display:flex;justify-content:space-between;align-items:center;gap:14px}
.pc-d-top h1{font-size:26px;letter-spacing:-.025em;font-weight:720}
.pc-d-chip{padding:8px 12px;border-radius:var(--r);background:var(--m-fondo);box-shadow:0 0 0 1px var(--m-linea);font-size:13px;color:var(--m-tenue);white-space:nowrap}
.pc-d-bloque{display:grid;gap:12px}
.pc-d-bloque h2{font-size:15px;font-weight:650;color:var(--m-tenue)}
.pc-d-card{padding:20px;border-radius:calc(var(--r) * 1.3);background:var(--m-fondo);box-shadow:0 0 0 1px var(--m-linea)}
.pc-d-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px}
.pc-d-kpi{display:grid;gap:6px;padding:18px;border-radius:calc(var(--r) * 1.3);background:var(--m-fondo);box-shadow:0 0 0 1px var(--m-linea)}
.pc-d-kpi small{font-size:13px;color:var(--m-tenue)}
.pc-d-kpi strong{font-family:var(--m-fuente-t);font-size:30px;letter-spacing:-.03em;font-weight:740}
.pc-d-kpi em{font-style:normal;font-size:12.5px;font-weight:650;color:#1a9e55}
.pc-d-kpi em.baja{color:#d93025}
.pc-d-barras{display:flex;align-items:flex-end;gap:14px;height:230px;padding-top:24px}
.pc-d-barra{flex:1;height:100%;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:8px}
.pc-d-barra i{width:100%;max-width:64px;border-radius:calc(var(--r) * .7) calc(var(--r) * .7) 4px 4px;background:linear-gradient(var(--m-pri),color-mix(in srgb,var(--m-pri) 65%,var(--m-fondo)));transition:height 1.1s cubic-bezier(.2,.8,.2,1),filter .2s}
.pc-d-barra:hover i{filter:brightness(1.12)}
.pc-d-barra small{font-size:12px;color:var(--m-tenue)}
.pc-d-val{font-size:12px;font-weight:700;opacity:0;transition:opacity .2s}
.pc-d-barra:hover .pc-d-val,.editando .pc-d-val{opacity:1}
.pc-d-tabla{display:grid}
.pc-d-fila{display:grid;grid-template-columns:1.2fr 1fr auto;gap:12px;align-items:center;padding:12px 4px;border-top:1px solid var(--m-linea);font-size:14px}
.pc-d-fila span{color:var(--m-tenue)}

.pc-mail{min-height:100%;background:#fff;color:#1d1d1f;display:flex;flex-direction:column}
.pc-mail-h{padding:18px 26px;border-bottom:1px solid #ececf0;display:grid;gap:12px;font-family:-apple-system,BlinkMacSystemFont,'SF Pro Text',sans-serif}
.pc-mail-h h1{font-family:inherit;font-size:21px;font-weight:650;letter-spacing:-.015em}
.pc-mail-de{display:flex;align-items:center;gap:10px;font-size:14px}
.pc-mail-de>span{display:grid}
.pc-mail-de small{color:#86868b;font-size:12px}
.pc-mail-cuerpo{flex:1;padding:28px 16px 40px;background:#F5F5F7}
.pc-mail-carta{max-width:600px;margin:0 auto;background:var(--m-fondo);color:var(--m-texto);border-radius:calc(var(--r) * 1.2);padding:34px clamp(20px,4vw,44px);display:grid;gap:18px;box-shadow:0 1px 3px rgba(0,0,0,.06)}
.pc-mail-marca{display:flex;justify-content:center;padding-bottom:14px;border-bottom:3px solid var(--m-pri)}
.pc-mail-enc{display:grid;gap:14px}
.pc-mail-enc h2{font-size:28px;letter-spacing:-.025em;line-height:1.15;font-weight:740}
.pc-mail-img{height:200px;border-radius:var(--r)}
.pc-mail-p{font-size:15.5px;line-height:1.6;white-space:pre-line}
.pc-mail-lista{display:grid;gap:2px;padding:16px;border-radius:var(--r);background:var(--m-suave)}
.pc-mail-lista h3{font-size:13px;text-transform:uppercase;letter-spacing:.1em;color:var(--m-tenue);margin-bottom:6px}
.pc-mail-fila{display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid var(--m-linea);font-size:15px}
.pc-mail-cta{display:grid;gap:10px;justify-items:center;text-align:center;padding:8px 0}
.pc-mail-cta small{color:var(--m-tenue);font-size:13px}
.pc-mail-pie{text-align:center;color:var(--m-tenue);font-size:11.5px;padding-top:12px;border-top:1px solid var(--m-linea)}

.pc-wa{flex:1;min-height:0;display:flex;flex-direction:column;background:#efeae2;position:relative;font-family:-apple-system,BlinkMacSystemFont,'SF Pro Text',sans-serif}
.pc-wa-top{flex:none;display:flex;align-items:center;gap:10px;padding:8px 14px 10px;background:var(--m-pri);color:var(--m-pri-txt)}
.pc-wa-top b{display:block;font-size:15.5px}
.pc-wa-top small{font-size:12px;opacity:.8}
.pc-wa-av{width:38px;height:38px;border-radius:50%;background:var(--m-fondo);display:grid;place-items:center;overflow:hidden;flex:none}
.pc-wa-av .pc-logo{max-width:30px;max-height:30px}
.pc-wa-chat{flex:1;min-height:0;overflow:auto;padding:14px 12px 10px;display:flex;flex-direction:column;gap:8px;background-image:radial-gradient(rgba(0,0,0,.045) 1px,transparent 1px);background-size:16px 16px}
.pc-wa-fila{display:flex;flex-direction:column;align-items:flex-start;gap:4px;animation:pc-sube2 .35s ease}
@keyframes pc-sube2{from{opacity:0;transform:translateY(8px)}}
.pc-wa-fila.mio{align-items:flex-end}
.pc-wa-burbuja{max-width:82%;padding:8px 10px 6px;border-radius:12px 12px 12px 3px;background:#fff;color:#111;font-size:14.5px;line-height:1.38;box-shadow:0 1px .5px rgba(0,0,0,.13);display:grid;gap:3px}
.pc-wa-fila.mio .pc-wa-burbuja{border-radius:12px 12px 3px 12px;background:#d9fdd3}
.pc-wa-burbuja p{white-space:pre-line}
.pc-wa-burbuja small{justify-self:end;font-size:10.5px;color:#667781}
.pc-wa-img{height:150px;border-radius:8px;margin:-2px -4px 2px}
.pc-wa-rapida{max-width:82%;min-width:160px;height:36px;padding:0 12px;border-radius:10px;background:#fff;color:var(--m-pri);font-weight:600;font-size:14px;box-shadow:0 1px .5px rgba(0,0,0,.13)}
.pc-wa-tipeo{display:flex;gap:4px;padding:12px 14px}
.pc-wa-tipeo i{width:7px;height:7px;border-radius:50%;background:#9aa4a9;animation:pc-tipeo 1s infinite}
.pc-wa-tipeo i:nth-child(2){animation-delay:.15s}
.pc-wa-tipeo i:nth-child(3){animation-delay:.3s}
@keyframes pc-tipeo{50%{transform:translateY(-4px);opacity:.5}}
.pc-wa-pie{flex:none;display:flex;align-items:center;gap:10px;padding:8px 10px 26px;background:#f0f2f5}
.pc-wa-pie span{flex:1;height:38px;display:flex;align-items:center;padding:0 14px;border-radius:20px;background:#fff;color:#8696a0;font-size:14px}
.pc-wa-pie b{width:38px;height:38px;border-radius:50%;display:grid;place-items:center;background:var(--m-pri);color:var(--m-pri-txt);font-size:14px}

@media (max-width:760px){.pc-l-hero.v-partido,.pc-l-dest,.pc-l-faq,.pc-l-contacto{grid-template-columns:1fr}.pc-l-dest.v-derecha .pc-l-dest-img{order:0}.pc-l-num-it{border-left:0}.pc-l-nav nav{display:none}.pc-dash{grid-template-columns:1fr}.pc-d-side{display:none}}
@media (prefers-reduced-motion:reduce){.pc *{animation:none!important;transition:none!important}}
`

/*
 * El cuadro de una pieza en el lienzo y en la presentación (pedido de Nacho, 07/12): la miniatura en vivo de
 * la landing, la app, etc., como un cuadro propio colgado del suyo. Al tocarlo se abre completa.
 */
const MINI_W = 1200
const MINI_H = 720
export function CuadroPieza({ pieza, titulo, marca, logo, onAbrir, sel = false }) {
  const t = tipoPieza(pieza.tipo) || {}
  const ancho = 316
  // El celular es angosto: se dibuja en un lienzo más chico para que se vea más grande en la miniatura.
  const [W, H] = t.marco === 'celular' ? [600, 360] : [MINI_W, MINI_H]
  return (
    <div className={`cpz${sel ? ' sel' : ''}`} onClick={onAbrir} role="button" tabIndex={-1} title="Tocá para verla completa">
      <style>{CSS_CPZ}</style>
      <div className="cpz-cab"><span className="cpz-ic">{t.icono}</span><b>{t.label}</b><span className="cpz-t">{titulo}</span></div>
      <div className="cpz-vista" style={{ height: (H * ancho) / W }} inert="">
        <div className="cpz-in" style={{ width: W, height: H, transform: `scale(${ancho / W})` }}>
          <Pieza pieza={pieza} marca={marca} logo={logo} />
        </div>
      </div>
      <div className="cpz-pie">Tocá para verla completa <span>↗</span></div>
    </div>
  )
}
const CSS_CPZ = `
.cpz{width:340px;padding:12px;border-radius:22px;background:#fff;box-shadow:0 0 0 1px #e6e6ec,0 22px 50px -26px rgba(10,40,90,.35);font-family:-apple-system,BlinkMacSystemFont,'SF Pro Display',sans-serif;cursor:pointer;transition:transform .25s cubic-bezier(.2,.7,.2,1),box-shadow .25s}
.cpz:hover{transform:translateY(-3px);box-shadow:0 0 0 1px #d5d9e3,0 30px 60px -24px rgba(10,60,140,.4)}
.cpz.sel{box-shadow:0 0 0 2.5px #0a63e8,0 26px 60px -26px rgba(10,99,232,.5)}
.cpz-cab{display:flex;align-items:center;gap:7px;padding:2px 4px 10px;min-width:0}
.cpz-ic{display:grid;place-items:center;width:22px;height:22px;border-radius:7px;background:#eef3fd;color:#0a63e8;font-size:12px}
.cpz-cab b{font-size:12.5px;font-weight:650;color:#1d1d1f;white-space:nowrap}
.cpz-t{font-size:12px;color:#8e8e93;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cpz-vista{position:relative;overflow:hidden;border-radius:14px;background:#f2f4f8;pointer-events:none}
.cpz-in{position:absolute;left:0;top:0;transform-origin:0 0}
.cpz-pie{display:flex;justify-content:space-between;padding:10px 4px 0;font-size:11.5px;font-weight:600;color:#0a63e8}
`
