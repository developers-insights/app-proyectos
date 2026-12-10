import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { RAIZ, RONDAS_PRESENTACION, hijosDe, layoutArbol, piezasArbol, pasosPresentacion, camara, curva } from '../lib/presentaciones.js'
import { Tarjeta, CSS_TARJETA, SF, AZUL, TINTA } from './Tarjeta.jsx'
import Pieza, { CuadroPieza } from './Pieza.jsx'
import { useImagen } from './imagenes.js'

/*
 * Modo presentación: pantalla completa en blanco (marca Insights, tema claro, logo del cliente arriba a la
 * derecha). La cámara viaja de cuadro en cuadro con el guion de pasosPresentacion(); cada cuadro entra con
 * su efecto, los que tienen reverso se dan vuelta y los que tienen demo abren la página en vivo en una
 * ventana de navegador. → / espacio / clic avanza, ← vuelve, Esc sale.
 */

const ease = [0.65, 0, 0.35, 1]
const dos = (n) => String(n + 1).padStart(2, '0')
const rondaLabel = (k) => (RONDAS_PRESENTACION.find((r) => r.key === k) || {}).label || ''

const CSS = `
.pzs{position:fixed;inset:0;z-index:10000;background:#fff;color:${TINTA};font-family:${SF};overflow:hidden;cursor:default;user-select:none;-webkit-font-smoothing:antialiased}
.pzs *{box-sizing:border-box}
.pzs-mundo{position:absolute;left:0;top:0;transform-origin:0 0;will-change:transform}
.pzs-svg{position:absolute;left:0;top:0;overflow:visible;width:1px;height:1px}
.pzs-n{position:absolute;transition:opacity .6s ease,filter .6s ease}
.pzs-n.apagado{opacity:.2;filter:saturate(.4)}
.pzs-halo{position:absolute;inset:-14px;border-radius:34px;border:1.5px solid ${AZUL};opacity:0;pointer-events:none}
.pzs-grilla{position:absolute;inset:-50%;background-image:radial-gradient(#d9d9e0 1.1px,transparent 1.2px);background-size:34px 34px;opacity:.7;pointer-events:none}
.pzs-capa{position:absolute;inset:0;display:grid;place-items:center;pointer-events:none;padding:6vh 6vw}
.pzs-lbl{font-size:12px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:${AZUL}}
.pzs-portada{text-align:center;max-width:1100px}
.pzs-portada .pzs-lbl{font-size:13px}
.pzs-portada h1{margin:18px 0 0;font-size:clamp(44px,7vw,96px);line-height:1;font-weight:650;letter-spacing:-.04em}
.pzs-portada p{margin:22px auto 0;font-size:clamp(18px,1.8vw,26px);line-height:1.4;color:#6e6e73;max-width:780px}
.pzs-portada p b{color:${TINTA};font-weight:600}
.pzs-duo{display:flex;align-items:center;justify-content:center;gap:18px;margin-bottom:26px}
.pzs-duo img{width:72px;height:72px;border-radius:20px;object-fit:cover;box-shadow:0 0 0 1px #e4e4e9,0 14px 34px -18px rgba(0,0,0,.4)}
.pzs-duo .x{font-size:22px;color:#b0b0b8;font-weight:300}
.pzs-duo .mk{font:700 34px/1 ${SF};letter-spacing:-.045em}
.pzs-duo .mk i{font-style:normal;color:${AZUL}}
.pzs-hoy{max-width:900px}
.pzs-hoy h2{margin:16px 0 0;font-size:clamp(30px,4vw,56px);line-height:1.1;font-weight:600;letter-spacing:-.03em}
.pzs-cap{position:absolute;left:clamp(20px,4vw,56px);bottom:clamp(54px,8vh,90px);max-width:min(560px,36vw);pointer-events:none;z-index:4;padding:16px 22px 18px;margin:-16px -22px -18px;border-radius:22px;background:rgba(255,255,255,.82);backdrop-filter:blur(14px) saturate(1.4);-webkit-backdrop-filter:blur(14px) saturate(1.4)}
.pzs-cap .pzs-lbl{display:block;margin-bottom:8px}
.pzs-cap h2{margin:0;font-size:clamp(22px,2.3vw,34px);line-height:1.12;font-weight:650;letter-spacing:-.03em}
.pzs-lista{margin:14px 0 0;padding:0;list-style:none;display:grid;gap:8px}
.pzs-lista li{position:relative;padding-left:20px;font-size:16px;line-height:1.35;color:#3a3a3f}
.pzs-lista li::before{content:'';position:absolute;left:2px;top:.5em;width:7px;height:7px;border-radius:50%;background:${AZUL}}
.pzs-cap p{margin:8px 0 0;font-size:15px;line-height:1.45;color:#6e6e73;white-space:pre-line}
.pzs-valor{width:min(1120px,92vw);padding:clamp(26px,4vh,44px);border-radius:32px;background:rgba(255,255,255,.92);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);box-shadow:0 0 0 1px #e4e4e9,0 40px 120px -40px rgba(0,0,0,.35);pointer-events:auto}
.pzs-valor h2{margin:8px 0 0;font-size:clamp(28px,3.4vw,48px);line-height:1.05;font-weight:650;letter-spacing:-.035em}
.pzs-ec{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px;margin-top:26px}
.pzs-pal{display:grid;gap:10px;padding:18px 20px;border-radius:20px;background:#F5F5F7}
.pzs-pal-h{display:flex;align-items:center;justify-content:space-between;gap:10px}
.pzs-pal-h b{font-size:15px;font-weight:650}
.pzs-pal-h span{font-size:12px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:${AZUL}}
.pzs-pal p{margin:0;font-size:16px;line-height:1.4;color:#3a3a3f}
.pzs-barra{height:8px;border-radius:99px;background:#e4e4e9;overflow:hidden}
.pzs-barra i{display:block;height:100%;border-radius:99px;background:${AZUL}}
.pzs-formula{display:flex;align-items:center;justify-content:center;gap:clamp(10px,2vw,22px);margin-top:24px;flex-wrap:wrap;font-size:clamp(15px,1.4vw,19px);font-weight:600}
.pzs-frac{display:inline-grid;text-align:center;gap:6px}
.pzs-frac>span:first-child{padding-bottom:6px;border-bottom:2px solid ${TINTA}}
.pzs-frac small{font-size:inherit;color:${AZUL}}
.pzs-cierre{margin:22px 0 0;text-align:center;font-size:clamp(17px,1.6vw,22px);line-height:1.4;color:#3a3a3f}
.pzs-cierre b{color:${TINTA}}
.pzs-ui{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;justify-content:space-between;padding:20px clamp(20px,3vw,40px);pointer-events:none;z-index:4}
.pzs-marca{font:700 22px/1 ${SF};letter-spacing:-.045em;color:${TINTA}}
.pzs-marca i{font-style:normal;color:${AZUL}}
.pzs-cliente{display:flex;align-items:center;gap:10px;font-size:13px;font-weight:600;color:#6e6e73}
.pzs-cliente img{width:30px;height:30px;border-radius:9px;object-fit:cover;box-shadow:0 0 0 1px #e4e4e9}
.pzs-ctl{position:absolute;right:clamp(16px,3vw,36px);bottom:22px;display:flex;align-items:center;gap:8px;z-index:5}
.pzs-ctl button{display:grid;place-items:center;width:40px;height:40px;border-radius:12px;background:#F5F5F7;color:${TINTA};border:0;cursor:pointer;transition:background .2s,transform .16s}
.pzs-ctl button:hover{background:#EDEDF0}
.pzs-ctl button:active{transform:scale(.95)}
.pzs-ctl button svg{width:18px;height:18px}
.pzs-ctl span{font:600 12px/1 ${SF};color:#6e6e73;min-width:52px;text-align:center;font-variant-numeric:tabular-nums}
.pzs-prog{position:absolute;left:0;bottom:0;height:3px;background:${AZUL};z-index:5}
.pzs-tecla{position:absolute;left:50%;bottom:28px;transform:translateX(-50%);font-size:12.5px;color:#8e8e93}
.pzs-tecla kbd{display:inline-block;padding:2px 7px;margin:0 2px;border-radius:6px;background:#F5F5F7;font:600 11px/1.4 ${SF};color:${TINTA}}
.pzs-nav{position:absolute;inset:9vh 5vw 11vh;display:flex;flex-direction:column;border-radius:18px;overflow:hidden;background:#fff;pointer-events:auto;cursor:auto;z-index:3;
  box-shadow:0 0 0 1px #dcdce2,0 50px 140px -40px rgba(0,0,0,.45)}
.pzs-nav-bar{flex:none;display:flex;align-items:center;gap:14px;height:46px;padding:0 14px;background:#F5F5F7;border-bottom:1px solid #e4e4e9}
.pzs-nav-dots{display:flex;gap:7px}
.pzs-nav-dots i{width:12px;height:12px;border-radius:50%;background:#ff5f57}
.pzs-nav-dots i:nth-child(2){background:#febc2e}
.pzs-nav-dots i:nth-child(3){background:#28c840}
.pzs-nav-url{flex:1;display:flex;align-items:center;justify-content:center;gap:7px;height:30px;max-width:560px;margin:0 auto;border-radius:9px;background:#fff;font-size:13px;color:#3a3a3f;box-shadow:0 0 0 1px #e4e4e9;overflow:hidden;white-space:nowrap;padding:0 12px}
.pzs-nav-url b{font-weight:600;color:${TINTA}}
.pzs-nav-abrir{flex:none;height:30px;padding:0 12px;border-radius:9px;border:0;background:${AZUL};color:#fff;font:600 12.5px/1 ${SF};cursor:pointer;text-decoration:none;display:inline-flex;align-items:center}
.pzs-nav iframe{flex:1;width:100%;border:0;background:#fff}
.pzs-pz{position:absolute;inset:7vh 5vw 10vh;display:grid;grid-template:minmax(0,1fr)/minmax(0,1fr);z-index:3;pointer-events:auto;cursor:auto}
@keyframes pzs-flujo{to{stroke-dashoffset:-40}}
.pzs-flujo{animation:pzs-flujo 1.2s linear infinite}
@media (prefers-reduced-motion:reduce){.pzs-flujo{animation:none}}
@media (max-width:760px){.pzs-ec{grid-template-columns:1fr}.pzs-cap{max-width:none;right:20px;bottom:80px}}
`

/* Cómo entra cada cuadro (el `efecto` que se elige en el editor). */
const ENTRADA = {
  aparecer: { initial: { opacity: 0, scale: 0.6, y: 14 }, transition: { duration: 0.7, ease } },
  zoom: { initial: { opacity: 0, scale: 2.4, filter: 'blur(10px)' }, transition: { duration: 0.9, ease } },
  girar: { initial: { opacity: 0, rotateY: -110, scale: 0.9 }, transition: { duration: 1, ease } },
  caer: { initial: { opacity: 0, y: -280, rotate: -7 }, transition: { type: 'spring', stiffness: 120, damping: 11, mass: 0.9 } },
  desenfoque: { initial: { opacity: 0, scale: 1.06, filter: 'blur(18px)' }, transition: { duration: 1.1, ease } },
}

export function Arbol({ nodos, visibles, marca, girados = [], animar = true, piezas = [], marcaCliente = null, logo = '', abrir = null }) {
  const porId = useMemo(() => new Map(nodos.map((n) => [n.id, n])), [nodos])
  const ver = visibles ? new Set(visibles) : null
  const visible = (id) => !ver || ver.has(id)
  const enc = useMemo(() => {
    // Con un cuadro marcado quedan encendidos él, su camino hasta la raíz y sus hijos.
    if (!marca || marca === RAIZ) return null
    const s = new Set([marca])
    let n = porId.get(marca)
    while (n && n.padre) { s.add(n.padre); n = porId.get(n.padre) }
    for (const h of nodos) if (h.padre === marca) s.add(h.id)
    return s
  }, [marca, nodos, porId])
  const encendido = (n) => !enc || enc.has(n.id)
  const reducir = useReducedMotion() || !animar
  const lineas = nodos.filter((n) => n.padre && visible(n.id) && porId.get(n.padre))
  const numero = (n) => (n.padre ? hijosDe(nodos, n.padre).findIndex((x) => x.id === n.id) : 0)
  return (
    <>
      <svg className="pzs-svg" aria-hidden="true">
        {lineas.map((n) => {
          const a = porId.get(n.padre)
          const d = curva({ x: a.cx, y: a.cy }, { x: n.cx, y: n.cy })
          const activa = !reducir && marca && marca !== RAIZ && (n.id === marca || n.padre === marca)
          const fuerte = n.nivel === 1
          return (
            <g key={`l-${n.id}`} style={{ opacity: encendido(n) ? 1 : 0.16, transition: 'opacity .6s' }}>
              <motion.path d={d} fill="none" stroke={fuerte ? AZUL : '#b9cff5'} strokeWidth={fuerte ? 3 : 2} strokeLinecap="round"
                initial={reducir ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.9, ease, delay: 0.15 }} />
              {activa ? <path className="pzs-flujo" d={d} fill="none" stroke="#fff" strokeWidth={fuerte ? 3 : 2} strokeDasharray="4 16" strokeLinecap="round" opacity=".9" /> : null}
            </g>
          )
        })}
        {piezas.filter((s) => visible(s.de) && porId.get(s.de)).map((s) => {
          const a = porId.get(s.de)
          return <path key={`l-${s.id}`} d={curva({ x: a.cx, y: a.cy }, { x: s.cx, y: s.cy })} fill="none" stroke="#8fb3f0" strokeWidth="2" strokeDasharray="2 8" strokeLinecap="round" style={{ opacity: !enc || enc.has(s.de) ? 1 : 0.16, transition: 'opacity .6s' }} />
        })}
      </svg>
      <AnimatePresence initial={!reducir}>
        {marcaCliente ? piezas.filter((s) => visible(s.de)).map((s) => (
          <motion.div key={s.id} className={`pzs-n pzs-cpz${!enc || enc.has(s.de) ? '' : ' apagado'}`} style={{ left: s.x, top: s.y, width: s.w, height: s.h }}
            initial={reducir ? false : { opacity: 0, scale: 0.8, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.85 }}
            transition={{ duration: 0.8, ease, delay: 0.6 }}>
            <CuadroPieza pieza={s.pieza} titulo={s.titulo} marca={marcaCliente} logo={logo} onAbrir={abrir ? (e) => { e.stopPropagation(); abrir(s.de) } : undefined} />
          </motion.div>
        )) : null}
        {nodos.filter((n) => visible(n.id)).map((n) => {
          const e = ENTRADA[n.efecto] || ENTRADA.aparecer
          return (
            <motion.div key={n.id} className={`pzs-n${encendido(n) ? '' : ' apagado'}`} style={{ left: n.x, top: n.y, width: n.w, height: n.h, transformPerspective: 1200 }}
              initial={reducir ? false : e.initial} animate={{ opacity: 1, scale: 1, x: 0, y: 0, rotate: 0, rotateY: 0, filter: 'blur(0px)' }} exit={{ opacity: 0, scale: 0.85 }}
              transition={{ ...e.transition, delay: n.id === RAIZ ? 0 : 0.35 + Math.min(numero(n), 6) * 0.1 }}>
              {n.id === RAIZ && !reducir ? [0, 1].map((k) => (
                <motion.span key={k} className="pzs-halo" animate={{ opacity: [0.5, 0], scale: [1, 1.2] }} transition={{ duration: 2.8, repeat: Infinity, delay: k * 1.4, ease: 'easeOut' }} />
              )) : null}
              <Tarjeta nodo={n} num={numero(n)} girado={girados.includes(n.id)} marca={marca === n.id && n.id !== RAIZ} />
            </motion.div>
          )
        })}
      </AnimatePresence>
    </>
  )
}

export function useTamano(ref) {
  const [t, setT] = useState({ w: 0, h: 0 })
  useEffect(() => {
    const el = ref.current
    if (!el) return undefined
    const medir = () => setT({ w: el.clientWidth, h: el.clientHeight })
    medir()
    const ro = new ResizeObserver(medir)
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref])
  return t
}

/** El árbol entero quieto, encuadrado en su caja (tarjetas de la lista). */
export function Vista({ p, margen = 30 }) {
  const ref = useRef(null)
  const { w, h } = useTamano(ref)
  const nodos = useMemo(() => layoutArbol(p), [p])
  const c = camara(nodos, null, w, h, { margen, max: 1 })
  return (
    <div ref={ref} style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: '#fff' }} aria-hidden="true">
      <style>{CSS + CSS_TARJETA}</style>
      {w ? (
        <div className="pzs-mundo" style={{ transform: `translate(${c.x}px,${c.y}px) scale(${c.s})` }}>
          <Arbol nodos={nodos} visibles={null} marca={null} animar={false} />
        </div>
      ) : null}
    </div>
  )
}

const Flecha = ({ izq }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d={izq ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} />
  </svg>
)

function Leyenda({ paso, nodos }) {
  const porId = new Map(nodos.map((n) => [n.id, n]))
  const n = porId.get(paso.nodo)
  const padre = n && porId.get(n.padre)
  let lbl = ''
  let tit = ''
  let sub = ''
  let lista = null
  if (paso.tipo === 'objetivo') { lbl = 'A dónde vamos'; tit = n.titulo; sub = n.detalle || 'Todo lo que sigue existe para llegar acá.' }
  else if (paso.tipo === 'nodo' && n.nivel === 1) {
    const ramas = hijosDe(nodos, RAIZ)
    lbl = `Para llegar · ${dos(ramas.findIndex((x) => x.id === n.id))} de ${dos(ramas.length - 1)}`; tit = n.titulo; sub = n.detalle
  } else if (paso.tipo === 'nodo') { lbl = padre ? `${padre.titulo} · cómo` : 'Cómo'; tit = n.titulo; sub = n.detalle }
  else if (paso.tipo === 'grupo') { lbl = n.nivel === 1 ? 'Qué incluye' : `${padre ? padre.titulo : ''} · qué incluye`; tit = n.titulo; lista = hijosDe(nodos, n.id).map((h) => h.titulo) }
  else if (paso.tipo === 'girar') { lbl = 'Lo que hay detrás'; tit = n.reverso }
  else if (paso.tipo === 'mapa') {
    const k = nodos.length - 1
    const r = hijosDe(nodos, RAIZ).length
    lbl = 'El mapa completo'; tit = `${r} ${r === 1 ? 'rama' : 'ramas'}, ${k} ${k === 1 ? 'paso' : 'pasos'}, un solo objetivo.`
  }
  if (!tit) return null
  return (
    <motion.div className="pzs-cap" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10, transition: { duration: 0.2 } }} transition={{ duration: 0.5, ease, delay: 0.25 }}>
      <span className="pzs-lbl">{lbl}</span>
      <h2>{tit}</h2>
      {sub ? <p>{sub}</p> : null}
      {lista ? <ul className="pzs-lista">{lista.map((t, i) => <li key={i}>{t}</li>)}</ul> : null}
    </motion.div>
  )
}

function Palanca({ nombre, texto, i }) {
  if (!texto) return null
  return (
    <motion.div className="pzs-pal" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease, delay: 0.25 + i * 0.12 }}>
      <div className="pzs-pal-h"><span>{nombre}</span></div>
      <p>{texto}</p>
    </motion.div>
  )
}

function Valor({ p }) {
  const v = p.valor
  return (
    <motion.div className="pzs-valor" initial={{ opacity: 0, scale: 0.96, y: 24 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.98 }} transition={{ duration: 0.7, ease }}>
      <span className="pzs-lbl">En resumen</span>
      <h2>{v.resultado || p.objetivo}</h2>
      <div className="pzs-ec">
        <Palanca i={0} nombre="Por qué va a funcionar" texto={v.certeza} />
        <Palanca i={1} nombre="En cuánto tiempo" texto={v.tiempo} />
        <Palanca i={2} nombre="Qué tenés que hacer vos" texto={v.esfuerzo} />
      </div>
      {p.cierre ? (
        <motion.p className="pzs-cierre" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9, duration: 0.6 }}>
          <b>{p.cierre}</b>
        </motion.p>
      ) : null}
    </motion.div>
  )
}

function Demo({ nodo }) {
  let host = nodo.demo
  try { host = new URL(nodo.demo).host } catch { /* queda el link */ }
  return (
    <motion.div className="pzs-nav" onClick={(e) => e.stopPropagation()}
      initial={{ opacity: 0, scale: 0.6, y: 120, rotateX: 18 }} animate={{ opacity: 1, scale: 1, y: 0, rotateX: 0 }} exit={{ opacity: 0, scale: 0.9, y: 60 }}
      transition={{ type: 'spring', stiffness: 90, damping: 16 }} style={{ transformPerspective: 1400 }}>
      <div className="pzs-nav-bar">
        <span className="pzs-nav-dots"><i /><i /><i /></span>
        <span className="pzs-nav-url">🔒 <b>{host}</b></span>
        <a className="pzs-nav-abrir" href={nodo.demo} target="_blank" rel="noopener noreferrer">Abrir ↗</a>
      </div>
      <iframe title={nodo.titulo} src={nodo.demo} sandbox="allow-scripts allow-same-origin allow-forms allow-popups" referrerPolicy="no-referrer" />
    </motion.div>
  )
}

/* La pieza del cuadro (landing, app, dashboard, mail, WhatsApp) con la marca del cliente, para usarla en vivo. */
function PiezaEnVivo({ nodo, marca, logo }) {
  return (
    <motion.div className="pzs-pz" onClick={(e) => e.stopPropagation()}
      initial={{ opacity: 0, scale: 0.6, y: 120, rotateX: 18 }} animate={{ opacity: 1, scale: 1, y: 0, rotateX: 0 }} exit={{ opacity: 0, scale: 0.9, y: 60 }}
      transition={{ type: 'spring', stiffness: 90, damping: 16 }} style={{ transformPerspective: 1400 }}>
      <Pieza pieza={nodo.pieza} marca={marca} logo={logo} />
    </motion.div>
  )
}

export default function Presentador({ p, cliente, logo, marca, onSalir }) {
  const ref = useRef(null)
  const { w, h } = useTamano(ref)
  const nodos = useMemo(() => layoutArbol(p), [p])
  const piezas = useMemo(() => piezasArbol(nodos), [nodos])
  const todos = useMemo(() => [...nodos, ...piezas], [nodos, piezas])
  const [abierta, setAbierta] = useState(null) // la pieza que se abrió tocando su cuadro
  const pasos = useMemo(() => pasosPresentacion(p), [p])
  const [i, setI] = useState(0)
  const reducir = useReducedMotion()
  const logoUrl = useImagen(logo)
  const paso = pasos[Math.min(i, pasos.length - 1)]
  const ir = useCallback((d) => { setAbierta(null); setI((x) => Math.max(0, Math.min(pasos.length - 1, x + d))) }, [pasos.length])
  const salir = useRef(onSalir)
  salir.current = onSalir

  useEffect(() => {
    const el = ref.current
    let entro = false
    if (el && el.requestFullscreen && !document.fullscreenElement) el.requestFullscreen().then(() => { entro = true }).catch(() => {})
    const tecla = (e) => {
      if (e.target.closest && e.target.closest('input,textarea,select,[contenteditable]')) return
      if (['ArrowRight', ' ', 'PageDown', 'Enter'].includes(e.key)) { e.preventDefault(); ir(1) }
      else if (['ArrowLeft', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); ir(-1) }
      else if (e.key === 'Home') setI(0)
      else if (e.key === 'End') setI(pasos.length - 1)
      else if (e.key === 'Escape') salir.current()
    }
    const fuera = () => { if (entro && !document.fullscreenElement) salir.current() }
    window.addEventListener('keydown', tecla)
    document.addEventListener('fullscreenchange', fuera)
    return () => {
      window.removeEventListener('keydown', tecla)
      document.removeEventListener('fullscreenchange', fuera)
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
    }
  }, [ir, pasos.length])

  const conLeyenda = ['objetivo', 'nodo', 'grupo', 'girar', 'mapa'].includes(paso.tipo)
  const correr = conLeyenda && w > 900
  const portada = paso.tipo === 'portada' || paso.tipo === 'hoy'
  // Con leyenda (abajo a la izquierda) se encuadra en la parte de arriba: las ramas de los dos lados quedan centradas.
  const c = camara(todos, paso.foco, w, correr ? h * 0.72 : h, { margen: 100, max: paso.tipo === 'objetivo' ? 1.45 : 1.2 })
  const cam = portada ? { x: c.x, y: c.y + h * 0.12, s: c.s * 0.7 } : c
  const tapado = paso.tipo === 'valor' || paso.tipo === 'demo' || paso.tipo === 'pieza' || !!abierta
  const nodoPieza = abierta ? nodos.find((n) => n.id === abierta && n.pieza) : paso.tipo === 'pieza' ? nodos.find((n) => n.id === paso.nodo && n.pieza) : null
  const nodoDemo = paso.tipo === 'demo' ? nodos.find((n) => n.id === paso.nodo) : null

  return (
    <div ref={ref} className="pzs" role="dialog" aria-label={`Presentación: ${p.titulo}`} onClick={(e) => { if (abierta && !e.target.closest('.pzs-pz')) { setAbierta(null); return } if (!e.target.closest('button,a,.pzs-nav,.pzs-pz,.pzs-valor,.cpz')) ir(1) }}>
      <style>{CSS + CSS_TARJETA}</style>
      <motion.div className="pzs-grilla" animate={{ x: (cam.x % 34) - 17, y: (cam.y % 34) - 17 }} transition={{ duration: reducir ? 0 : 1.3, ease }} />
      {w ? (
        <motion.div className="pzs-mundo" initial={false}
          animate={{ x: cam.x, y: cam.y, scale: cam.s, opacity: portada ? 0 : tapado ? 0.3 : 1, filter: tapado ? 'blur(4px)' : 'blur(0px)' }}
          transition={{ duration: reducir ? 0 : 1.3, ease }}>
          <Arbol nodos={nodos} visibles={paso.visibles} marca={paso.marca} girados={paso.girados} piezas={piezas} marcaCliente={marca} logo={logo} abrir={setAbierta} />
        </motion.div>
      ) : null}

      <div className="pzs-capa">
        <AnimatePresence mode="wait">
          {paso.tipo === 'portada' ? (
            <motion.div key="portada" className="pzs-portada" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -24, filter: 'blur(6px)' }} transition={{ duration: 0.8, ease }}>
              <div className="pzs-duo">
                <span className="mk">insights<i>.</i></span>
                {logoUrl ? <><span className="x">×</span><img src={logoUrl} alt={cliente} /></> : null}
              </div>
              <span className="pzs-lbl">{cliente} · {rondaLabel(p.ronda)}</span>
              <h1>El camino a<br />tu próximo nivel.</h1>
              <p>No es una lista de tareas. Es un mapa: empieza en <b>lo que querés lograr</b> y baja, rama por rama, a <b>cómo lo vamos a hacer</b>.</p>
            </motion.div>
          ) : paso.tipo === 'hoy' ? (
            <motion.div key="hoy" className="pzs-portada pzs-hoy" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.94, filter: 'blur(6px)' }} transition={{ duration: 0.8, ease }}>
              <span className="pzs-lbl">Dónde estamos hoy</span>
              <h2>{p.hoy}</h2>
            </motion.div>
          ) : paso.tipo === 'valor' ? <Valor key="valor" p={p} /> : null}
        </AnimatePresence>
      </div>

      <AnimatePresence>{nodoDemo ? <Demo key={`demo-${nodoDemo.id}`} nodo={nodoDemo} /> : null}</AnimatePresence>
      <AnimatePresence>{nodoPieza ? <PiezaEnVivo key={`pieza-${nodoPieza.id}`} nodo={nodoPieza} marca={marca} logo={logo} /> : null}</AnimatePresence>
      <AnimatePresence>{conLeyenda ? <Leyenda key={i} paso={paso} nodos={nodos} /> : null}</AnimatePresence>

      <div className="pzs-ui">
        <span className="pzs-marca">insights<i>.</i></span>
        <span className="pzs-cliente">{logoUrl ? <img src={logoUrl} alt="" /> : null}{cliente}</span>
      </div>
      {i === 0 ? <div className="pzs-tecla">Tocá la pantalla o <kbd>→</kbd> para avanzar · <kbd>Esc</kbd> para salir</div> : null}
      <div className="pzs-ctl">
        <button type="button" aria-label="Anterior" onClick={() => ir(-1)}><Flecha izq /></button>
        <span>{i + 1} / {pasos.length}</span>
        <button type="button" aria-label="Siguiente" onClick={() => ir(1)}><Flecha /></button>
        <button type="button" aria-label="Salir" onClick={() => salir.current()}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
      </div>
      <motion.div className="pzs-prog" animate={{ width: `${((i + 1) / pasos.length) * 100}%` }} transition={{ duration: 0.6, ease }} />
    </div>
  )
}
